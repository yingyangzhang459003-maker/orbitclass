import { z } from "zod";
import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  DESK_TIERS,
  STARTER_ACCESSORY_MAP,
  STARTER_SPECIES_MAP,
} from "@/lib/edition";
import { emitRealtimeRefresh } from "@/lib/realtime";

export const runtime = "nodejs";

const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("award"),
    studentId: z.string().min(1),
    delta: z.number().int().min(-500).max(500).refine((n) => n !== 0),
    reason: z.string().min(1).max(120),
  }),
  z.object({
    action: z.literal("buy_or_equip_species"),
    studentId: z.string().min(1),
    species: z.enum(["cat", "pony", "monkey"]),
  }),
  z.object({
    action: z.literal("buy_or_toggle_accessory"),
    studentId: z.string().min(1),
    accessoryId: z.string().min(1),
  }),
  z.object({
    action: z.literal("buy_or_equip_desk"),
    studentId: z.string().min(1),
    deskLevel: z.number().int().min(1).max(2),
  }),
]);

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return unauthorizedResponse();

  try {
    const body = schema.parse(await request.json());
    const db = getDb();

    const student = await db.student.findFirst({
      where: { id: body.studentId, institutionId: session.institutionId, active: true },
      include: { avatar: true, unlocks: true },
    });
    if (!student) return jsonNoStore({ error: "Student not found." }, 404);

    if (body.action === "award") {
      const result = await db.$transaction(async (tx) => {
        const current = await tx.student.findFirstOrThrow({
          where: { id: student.id, institutionId: session.institutionId },
        });
        const nextBalance = Math.max(0, current.pointsBalance + body.delta);
        const appliedDelta = nextBalance - current.pointsBalance;
        const updated = await tx.student.update({
          where: { id: student.id },
          data: {
            pointsBalance: nextBalance,
            ...(body.delta > 0 ? { totalPointsEarned: { increment: body.delta } } : {}),
          },
        });
        await tx.pointLedger.create({
          data: {
            institutionId: session.institutionId,
            studentId: student.id,
            delta: appliedDelta,
            reason: body.reason.trim(),
            category: body.delta > 0 ? "reward" : "adjustment",
            actorUserId: session.userId,
          },
        });
        return updated;
      });
      emitRealtimeRefresh(session.institutionId, { kind: "points", studentId: student.id });
      return jsonNoStore({ ok: true, pointsBalance: result.pointsBalance });
    }

    if (body.action === "buy_or_equip_species") {
      const spec = STARTER_SPECIES_MAP.get(body.species);
      if (!spec) return jsonNoStore({ error: "Species not available in Community Edition." }, 400);

      const outcome = await db.$transaction(async (tx) => {
        const unlocked = await tx.avatarItemUnlock.findUnique({
          where: {
            studentId_itemType_itemKey: {
              studentId: student.id,
              itemType: "species",
              itemKey: spec.id,
            },
          },
        });
        if (!unlocked && spec.costPoints > 0) {
          const debited = await tx.student.updateMany({
            where: {
              id: student.id,
              institutionId: session.institutionId,
              pointsBalance: { gte: spec.costPoints },
            },
            data: { pointsBalance: { decrement: spec.costPoints } },
          });
          if (debited.count === 0) {
            return { error: `Requires ${spec.costPoints} pts to unlock ${spec.name}.` };
          }
          await tx.avatarItemUnlock.create({
            data: {
              institutionId: session.institutionId,
              studentId: student.id,
              itemType: "species",
              itemKey: spec.id,
              costPoints: spec.costPoints,
            },
          });
          await tx.pointLedger.create({
            data: {
              institutionId: session.institutionId,
              studentId: student.id,
              delta: -spec.costPoints,
              reason: `Unlocked companion: ${spec.name}`,
              category: "spend",
              actorUserId: session.userId,
            },
          });
        } else if (!unlocked) {
          await tx.avatarItemUnlock.create({
            data: {
              institutionId: session.institutionId,
              studentId: student.id,
              itemType: "species",
              itemKey: spec.id,
              costPoints: 0,
            },
          });
        }

        await tx.studentAvatar.upsert({
          where: { studentId: student.id },
          create: {
            institutionId: session.institutionId,
            studentId: student.id,
            species: spec.id,
            deskLevel: 1,
            equippedItemsJson: "[]",
          },
          update: { species: spec.id },
        });
        return { ok: true };
      });

      if ("error" in outcome) return jsonNoStore(outcome, 400);
      emitRealtimeRefresh(session.institutionId, { kind: "points", studentId: student.id });
      return jsonNoStore({ ok: true });
    }

    if (body.action === "buy_or_toggle_accessory") {
      const spec = STARTER_ACCESSORY_MAP.get(body.accessoryId);
      if (!spec) {
        return jsonNoStore({ error: "Accessory is reserved for OrbitClass Cloud." }, 400);
      }

      const outcome = await db.$transaction(async (tx) => {
        const unlocked = await tx.avatarItemUnlock.findUnique({
          where: {
            studentId_itemType_itemKey: {
              studentId: student.id,
              itemType: "accessory",
              itemKey: spec.id,
            },
          },
        });
        if (!unlocked && spec.costPoints > 0) {
          const debited = await tx.student.updateMany({
            where: {
              id: student.id,
              institutionId: session.institutionId,
              pointsBalance: { gte: spec.costPoints },
            },
            data: { pointsBalance: { decrement: spec.costPoints } },
          });
          if (debited.count === 0) {
            return { error: `Requires ${spec.costPoints} pts to redeem ${spec.name}.` };
          }
          await tx.avatarItemUnlock.create({
            data: {
              institutionId: session.institutionId,
              studentId: student.id,
              itemType: "accessory",
              itemKey: spec.id,
              costPoints: spec.costPoints,
            },
          });
          await tx.pointLedger.create({
            data: {
              institutionId: session.institutionId,
              studentId: student.id,
              delta: -spec.costPoints,
              reason: `Redeemed item: ${spec.name}`,
              category: "spend",
              actorUserId: session.userId,
            },
          });
        }

        const existingAvatar = await tx.studentAvatar.findUnique({ where: { studentId: student.id } });
        let equipped: string[] = [];
        try {
          equipped = existingAvatar ? (JSON.parse(existingAvatar.equippedItemsJson) as string[]) : [];
        } catch {
          equipped = [];
        }

        if (equipped.includes(spec.id)) {
          equipped = equipped.filter((id) => id !== spec.id);
        } else {
          // One item per slot
          equipped = equipped.filter((id) => STARTER_ACCESSORY_MAP.get(id)?.slot !== spec.slot);
          equipped.push(spec.id);
        }

        await tx.studentAvatar.upsert({
          where: { studentId: student.id },
          create: {
            institutionId: session.institutionId,
            studentId: student.id,
            species: "cat",
            deskLevel: 1,
            equippedItemsJson: JSON.stringify(equipped),
          },
          update: { equippedItemsJson: JSON.stringify(equipped) },
        });

        return { ok: true, equipped };
      });

      if ("error" in outcome) return jsonNoStore(outcome, 400);
      emitRealtimeRefresh(session.institutionId, { kind: "points", studentId: student.id });
      return jsonNoStore(outcome);
    }

    // buy_or_equip_desk
    const tier = DESK_TIERS.find((t) => t.level === body.deskLevel && !t.cloudOnly);
    if (!tier) {
      return jsonNoStore({ error: "Desk levels 3-5 are available in OrbitClass Cloud." }, 400);
    }
    const deskKey = `desk_lv${tier.level}`;
    const deskOutcome = await db.$transaction(async (tx) => {
      const unlocked = await tx.avatarItemUnlock.findUnique({
        where: {
          studentId_itemType_itemKey: {
            studentId: student.id,
            itemType: "desk",
            itemKey: deskKey,
          },
        },
      });
      if (!unlocked && tier.costPoints > 0) {
        const debited = await tx.student.updateMany({
          where: {
            id: student.id,
            institutionId: session.institutionId,
            pointsBalance: { gte: tier.costPoints },
          },
          data: { pointsBalance: { decrement: tier.costPoints } },
        });
        if (debited.count === 0) {
          return { error: `Requires ${tier.costPoints} pts to upgrade to ${tier.name}.` };
        }
        await tx.avatarItemUnlock.create({
          data: {
            institutionId: session.institutionId,
            studentId: student.id,
            itemType: "desk",
            itemKey: deskKey,
            costPoints: tier.costPoints,
          },
        });
        await tx.pointLedger.create({
          data: {
            institutionId: session.institutionId,
            studentId: student.id,
            delta: -tier.costPoints,
            reason: `Upgraded desk: ${tier.name}`,
            category: "spend",
            actorUserId: session.userId,
          },
        });
      }
      await tx.studentAvatar.upsert({
        where: { studentId: student.id },
        create: {
          institutionId: session.institutionId,
          studentId: student.id,
          species: "cat",
          deskLevel: tier.level,
          equippedItemsJson: "[]",
        },
        update: { deskLevel: tier.level },
      });
      return { ok: true };
    });

    if ("error" in deskOutcome) return jsonNoStore(deskOutcome, 400);
    emitRealtimeRefresh(session.institutionId, { kind: "points", studentId: student.id });
    return jsonNoStore({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonNoStore({ error: err.issues[0]?.message || "Invalid points request." }, 400);
    }
    return jsonNoStore({ error: "Failed to process points action." }, 500);
  }
}
