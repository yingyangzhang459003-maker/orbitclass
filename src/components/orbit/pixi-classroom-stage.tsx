"use client";

import { memo, useEffect, useRef, useState } from "react";
import type { TodayStudent } from "@/lib/client-api";
import { STARTER_ACCESSORY_MAP } from "@/lib/edition";
import {
  ASK_TEACHER_SPOTS,
  RECITE_SPOTS,
  SEAT_POSITION_MAP,
  STAGE_H,
  STAGE_SCALE,
  STAGE_W,
} from "./seat-layout";

type RigPartSpec = {
  url: string;
  width: number;
  height: number;
  pivotX: number;
  pivotY: number;
  x: number;
  y: number;
  zIndex: number;
};

type RigSpec = {
  species: string;
  parts: Record<string, RigPartSpec>;
};

type ManifestAsset = {
  url: string;
  width: number;
  height: number;
};

type RigManifest = {
  version: number;
  edition: string;
  rigs: Record<string, RigSpec>;
  props: Record<string, ManifestAsset>;
  actionProps: Record<string, ManifestAsset>;
  teacherGear: Record<string, ManifestAsset>;
  studentCosmetics: Record<string, ManifestAsset>;
};

export type PixiStageProps = {
  students: TodayStudent[];
  mode: "self_study" | "focus" | "dictation" | "break";
  reducedMotion: boolean;
  onReadyChange?: (ready: boolean) => void;
};

type SeatRenderItem = {
  studentId: string;
  x: number;
  y: number;
  species: "cat" | "pony" | "monkey";
  deskLevel: number;
  equippedItems: string[];
  arrived: boolean;
  awayMode: "none" | "recite" | "ask_teacher";
  awaySpot?: { x: number; y: number };
  allTasksDone: boolean;
  seed: number;
};

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function buildSeatItems(students: TodayStudent[]): SeatRenderItem[] {
  let reciteIdx = 0;
  let askIdx = 0;
  const items: SeatRenderItem[] = [];

  for (const stu of students) {
    if (stu.hideOnDisplay) continue;
    const pos = SEAT_POSITION_MAP.get(stu.seatLabel);
    if (!pos) continue;

    let awaySpot: { x: number; y: number } | undefined;
    if (stu.attendance === "arrived" && stu.awayMode === "recite") {
      awaySpot = RECITE_SPOTS[reciteIdx % RECITE_SPOTS.length];
      reciteIdx += 1;
    } else if (stu.attendance === "arrived" && stu.awayMode === "ask_teacher") {
      awaySpot = ASK_TEACHER_SPOTS[askIdx % ASK_TEACHER_SPOTS.length];
      askIdx += 1;
    }

    items.push({
      studentId: stu.studentId,
      x: pos.x,
      y: pos.y,
      species: stu.species,
      deskLevel: Math.min(2, Math.max(1, stu.deskLevel)),
      equippedItems: stu.equippedItems,
      arrived: stu.attendance === "arrived",
      awayMode: stu.awayMode,
      awaySpot,
      allTasksDone: stu.allTasksDone,
      seed: hashSeed(stu.studentId),
    });
  }
  return items;
}

/**
 * PixiJS 8 WebGL skeletal classroom renderer with 30fps cap and incremental diffing.
 * Falls back cleanly to static PNG sprites if WebGL is unavailable in the browser.
 */
export const PixiClassroomStage = memo(function PixiClassroomStage({
  students,
  mode,
  reducedMotion,
  onReadyChange,
}: PixiStageProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [pixiReady, setPixiReady] = useState(false);

  const itemsRef = useRef<SeatRenderItem[]>([]);
  const modeRef = useRef(mode);
  const reducedRef = useRef(reducedMotion);
  const syncFnRef = useRef<(() => void) | null>(null);

  itemsRef.current = buildSeatItems(students);
  modeRef.current = mode;
  reducedRef.current = reducedMotion;

  useEffect(() => {
    syncFnRef.current?.();
  }, [students, mode, reducedMotion]);

  useEffect(() => {
    let disposed = false;
    let appInstance: import("pixi.js").Application | null = null;

    async function mountPixi() {
      const host = hostRef.current;
      if (!host) return;

      try {
        const [PIXI, manifestRes] = await Promise.all([
          import("pixi.js"),
          fetch("/assets/classroom/rigs/rig-manifest.json", { cache: "force-cache" }),
        ]);
        if (disposed || !manifestRes.ok) return;
        const manifest = (await manifestRes.json()) as RigManifest;

        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const app = new PIXI.Application();
        await app.init({
          width: STAGE_W,
          height: STAGE_H,
          backgroundAlpha: 0,
          antialias: true,
          resolution: dpr,
          autoDensity: false,
          powerPreference: "high-performance",
        });

        if (disposed) {
          app.destroy(true);
          return;
        }
        appInstance = app;
        app.ticker.maxFPS = 30;
        app.canvas.style.width = "100%";
        app.canvas.style.height = "100%";
        app.canvas.style.display = "block";
        host.innerHTML = "";
        host.appendChild(app.canvas);

        // Preload textures used in Community Edition (3 animals + teacher owl + desks + 5 accessories)
        const urls = new Set<string>();
        for (const rig of Object.values(manifest.rigs)) {
          for (const part of Object.values(rig.parts)) urls.add(part.url);
        }
        for (const asset of Object.values(manifest.props)) urls.add(asset.url);
        for (const asset of Object.values(manifest.actionProps)) urls.add(asset.url);
        for (const asset of Object.values(manifest.teacherGear)) urls.add(asset.url);
        for (const asset of Object.values(manifest.studentCosmetics)) urls.add(asset.url);

        const texMap = new Map<string, import("pixi.js").Texture>();
        await Promise.all(
          Array.from(urls).map(async (url) => {
            try {
              const tex = await PIXI.Assets.load<import("pixi.js").Texture>(url);
              if (tex) texMap.set(url, tex);
            } catch {
              // Individual optional texture miss should not break the stage
            }
          }),
        );
        if (disposed) return;

        const root = new PIXI.Container();
        root.sortableChildren = true;
        app.stage.addChild(root);

        // --- Teacher Owl Podium at (456, 318) ---
        const teacherLayer = new PIXI.Container();
        teacherLayer.position.set(456, 318);
        teacherLayer.zIndex = 240;
        root.addChild(teacherLayer);

        const teacherBody = new PIXI.Container();
        teacherBody.sortableChildren = true;
        const teacherRig = manifest.rigs.teacher_owl;
        let teacherHead: import("pixi.js").Sprite | null = null;
        let teacherWingR: import("pixi.js").Sprite | null = null;

        if (teacherRig) {
          const makePart = (key: string) => {
            const p = teacherRig.parts[key];
            if (!p) return null;
            const tex = texMap.get(p.url);
            if (!tex) return null;
            const sp = new PIXI.Sprite(tex);
            sp.anchor.set(p.pivotX, p.pivotY);
            sp.position.set(p.x, p.y);
            sp.width = p.width;
            sp.height = p.height;
            sp.zIndex = p.zIndex;
            return sp;
          };

          const torso = makePart("torso");
          const wingL = makePart("wing_l");
          teacherWingR = makePart("wing_pointer_r");
          teacherHead = makePart("head_neutral");
          const scarfBack = makePart("scarf_back");
          const scarfFront = makePart("scarf_front");

          for (const sp of [torso, scarfBack, wingL, teacherWingR, teacherHead, scarfFront]) {
            if (sp) teacherBody.addChild(sp);
          }

          // Default round teacher glasses
          const glassesAsset = manifest.teacherGear.teacher_eyewear_round;
          if (glassesAsset && teacherHead) {
            const gTex = texMap.get(glassesAsset.url);
            if (gTex) {
              const gSp = new PIXI.Sprite(gTex);
              gSp.anchor.set(0.5, 0.5);
              gSp.position.set(0, -142);
              gSp.width = 76;
              gSp.height = 30;
              gSp.zIndex = 24;
              teacherBody.addChild(gSp);
            }
          }
        }
        teacherBody.scale.set(0.76);
        teacherBody.position.set(0, 2);
        teacherLayer.addChild(teacherBody);

        const podiumAsset = manifest.props.teacher_podium;
        if (podiumAsset) {
          const pTex = texMap.get(podiumAsset.url);
          if (pTex) {
            const pSp = new PIXI.Sprite(pTex);
            pSp.anchor.set(0.5, 0.92);
            pSp.position.set(0, 68);
            pSp.scale.set(0.66);
            pSp.zIndex = 30;
            teacherLayer.addChild(pSp);
          }
        }

        // --- Dynamic Student Nodes (Incremental Diff by studentId + signature) ---
        type StudentNode = {
          sig: string;
          seatContainer: import("pixi.js").Container;
          actorContainer: import("pixi.js").Container;
          headNeutral: import("pixi.js").Sprite | null;
          headBlink: import("pixi.js").Sprite | null;
          armR: import("pixi.js").Sprite | null;
          tail: import("pixi.js").Sprite | null;
          seed: number;
          baseActorY: number;
          arrived: boolean;
        };

        const nodes = new Map<string, StudentNode>();

        const buildStudentNode = (item: SeatRenderItem): StudentNode => {
          const seatContainer = new PIXI.Container();
          seatContainer.position.set(item.x, item.y);
          seatContainer.scale.set(STAGE_SCALE);
          seatContainer.sortableChildren = true;
          seatContainer.zIndex = Math.round(item.y);

          // Chair back behind student
          const chairTex = manifest.props.chair_back
            ? texMap.get(manifest.props.chair_back.url)
            : undefined;
          if (chairTex) {
            const chair = new PIXI.Sprite(chairTex);
            chair.anchor.set(0.5, 0.9);
            chair.position.set(0, -4);
            chair.scale.set(0.68);
            chair.zIndex = 4;
            seatContainer.addChild(chair);
          }

          // Desk foreground (Lv1 or Lv2)
          const deskKey = item.deskLevel >= 2 ? "desk_lv2" : "desk_lv1";
          const deskAsset = manifest.props[deskKey] ?? manifest.props.desk_lv1;
          const deskTex = deskAsset ? texMap.get(deskAsset.url) : undefined;
          if (deskTex) {
            const desk = new PIXI.Sprite(deskTex);
            desk.anchor.set(0.5, 0.84);
            desk.position.set(0, 32);
            desk.scale.set(0.76);
            desk.zIndex = 40;
            seatContainer.addChild(desk);
          }

          // Action prop on desk when arrived
          if (item.arrived && item.awayMode === "none") {
            const propKey = item.allTasksDone
              ? "desk_prop_done_stack"
              : modeRef.current === "dictation"
                ? "desk_prop_dictation"
                : modeRef.current === "break"
                  ? "desk_prop_break_book"
                  : "desk_prop_homework";
            const propAsset = manifest.actionProps[propKey];
            const propTex = propAsset ? texMap.get(propAsset.url) : undefined;
            if (propTex) {
              const propSp = new PIXI.Sprite(propTex);
              propSp.anchor.set(0.5, 0.88);
              propSp.position.set(14, -4);
              propSp.scale.set(0.54);
              propSp.zIndex = 46;
              seatContainer.addChild(propSp);
            }
          }

          // Actor container (sits at desk or walks to awaySpot)
          const actorContainer = new PIXI.Container();
          actorContainer.sortableChildren = true;
          const isAway = Boolean(item.awaySpot && item.arrived);
          const rig = manifest.rigs[item.species] ?? manifest.rigs.cat;

          let headNeutral: import("pixi.js").Sprite | null = null;
          let headBlink: import("pixi.js").Sprite | null = null;
          let armR: import("pixi.js").Sprite | null = null;
          let tail: import("pixi.js").Sprite | null = null;

          if (item.arrived && rig) {
            const addPart = (key: string, zOverride?: number) => {
              const p = rig.parts[key];
              if (!p) return null;
              const tex = texMap.get(p.url);
              if (!tex) return null;
              const sp = new PIXI.Sprite(tex);
              sp.anchor.set(p.pivotX, p.pivotY);
              sp.position.set(p.x, p.y);
              sp.width = p.width;
              sp.height = p.height;
              sp.zIndex = zOverride ?? p.zIndex;
              actorContainer.addChild(sp);
              return sp;
            };

            // Back cosmetics (aura / back ribbon / scarf back)
            for (const accId of item.equippedItems) {
              const spec = STARTER_ACCESSORY_MAP.get(accId);
              if (!spec) continue;
              if (spec.backAssetKey && manifest.studentCosmetics[spec.backAssetKey]) {
                const tex = texMap.get(manifest.studentCosmetics[spec.backAssetKey].url);
                if (tex) {
                  const sp = new PIXI.Sprite(tex);
                  sp.anchor.set(0.5, 0.55);
                  sp.position.set(0, spec.slot === "aura" ? -96 : -84);
                  sp.scale.set(spec.slot === "aura" ? 0.56 : 0.72);
                  sp.zIndex = 1;
                  actorContainer.addChild(sp);
                }
              } else if (spec.slot === "back" && manifest.studentCosmetics[spec.assetKey]) {
                const tex = texMap.get(manifest.studentCosmetics[spec.assetKey].url);
                if (tex) {
                  const sp = new PIXI.Sprite(tex);
                  sp.anchor.set(0.5, 0.55);
                  sp.position.set(0, -82);
                  sp.scale.set(0.5);
                  sp.zIndex = 3;
                  actorContainer.addChild(sp);
                }
              }
            }

            tail = addPart("tail", 2);
            addPart("torso", 10);
            addPart("arm_l", 14);
            armR = addPart(isAway ? "arm_up_r" : "arm_r_pen", 15);
            const headKey = isAway
              ? item.awayMode === "recite"
                ? "head_recite"
                : "head_think"
              : modeRef.current === "focus"
                ? "head_focus_down"
                : "head_neutral";
            headNeutral = addPart(rig.parts[headKey] ? headKey : "head_neutral", 18);
            headBlink = addPart("head_blink", 19);
            if (headBlink) headBlink.visible = false;

            // Front cosmetics (glasses, neck scarf, hand compass, aura front)
            for (const accId of item.equippedItems) {
              const spec = STARTER_ACCESSORY_MAP.get(accId);
              if (!spec || spec.slot === "back") continue;
              const asset = manifest.studentCosmetics[spec.assetKey];
              if (!asset) continue;
              const tex = texMap.get(asset.url);
              if (!tex) continue;
              const sp = new PIXI.Sprite(tex);
              sp.anchor.set(0.5, 0.5);
              if (spec.slot === "head") {
                sp.position.set(0, -138);
                sp.scale.set(0.76);
                sp.zIndex = 24;
              } else if (spec.slot === "neck") {
                sp.position.set(0, -82);
                sp.scale.set(0.7);
                sp.zIndex = 23;
              } else if (spec.slot === "hand") {
                sp.position.set(-46, -54);
                sp.scale.set(0.42);
                sp.zIndex = 25;
              } else if (spec.slot === "aura") {
                sp.position.set(0, -96);
                sp.scale.set(0.56);
                sp.zIndex = 26;
              }
              actorContainer.addChild(sp);
            }
          }

          let baseActorY = -12;
          if (isAway && item.awaySpot) {
            actorContainer.position.set(item.awaySpot.x, item.awaySpot.y);
            actorContainer.scale.set(STAGE_SCALE * 0.72);
            actorContainer.zIndex = Math.round(item.awaySpot.y) + 10;
            baseActorY = item.awaySpot.y;
            root.addChild(actorContainer);
          } else {
            actorContainer.position.set(0, -12);
            actorContainer.scale.set(0.74);
            actorContainer.zIndex = 20;
            seatContainer.addChild(actorContainer);
          }

          root.addChild(seatContainer);

          return {
            sig: JSON.stringify([
              item.x,
              item.y,
              item.species,
              item.deskLevel,
              item.equippedItems,
              item.arrived,
              item.awayMode,
              item.awaySpot?.x ?? 0,
              item.awaySpot?.y ?? 0,
              item.allTasksDone,
              modeRef.current,
            ]),
            seatContainer,
            actorContainer,
            headNeutral,
            headBlink,
            armR,
            tail,
            seed: item.seed,
            baseActorY,
            arrived: item.arrived,
          };
        };

        const syncScene = () => {
          if (disposed) return;
          const nextIds = new Set<string>();
          for (const item of itemsRef.current) {
            nextIds.add(item.studentId);
            const sig = JSON.stringify([
              item.x,
              item.y,
              item.species,
              item.deskLevel,
              item.equippedItems,
              item.arrived,
              item.awayMode,
              item.awaySpot?.x ?? 0,
              item.awaySpot?.y ?? 0,
              item.allTasksDone,
              modeRef.current,
            ]);
            const existing = nodes.get(item.studentId);
            if (existing && existing.sig === sig) continue;
            if (existing) {
              existing.seatContainer.destroy({ children: true });
              if (!existing.actorContainer.destroyed) {
                existing.actorContainer.destroy({ children: true });
              }
              nodes.delete(item.studentId);
            }
            nodes.set(item.studentId, buildStudentNode(item));
          }
          for (const [sid, node] of nodes.entries()) {
            if (!nextIds.has(sid)) {
              node.seatContainer.destroy({ children: true });
              if (!node.actorContainer.destroyed) {
                node.actorContainer.destroy({ children: true });
              }
              nodes.delete(sid);
            }
          }
          root.sortChildren();
        };

        syncFnRef.current = syncScene;
        syncScene();
        setPixiReady(true);
        onReadyChange?.(true);

        let elapsed = 0;
        app.ticker.add((ticker) => {
          if (reducedRef.current) return;
          elapsed += ticker.deltaMS / 1000;

          // Subtle teacher owl breathing & wing sway
          if (teacherHead) {
            teacherHead.rotation = Math.sin(elapsed * 1.1) * 0.035;
          }
          if (teacherWingR) {
            teacherWingR.rotation = Math.sin(elapsed * 1.8) * 0.05;
          }

          // Student breathing, writing hand wiggle, tail wag, and periodic blink
          for (const node of nodes.values()) {
            if (!node.arrived) continue;
            const phase = elapsed * 2.1 + node.seed * 12;
            node.actorContainer.y = node.baseActorY + Math.sin(phase) * 1.4;
            if (node.armR) {
              node.armR.rotation = Math.sin(elapsed * 5.2 + node.seed * 8) * 0.065;
            }
            if (node.tail) {
              node.tail.rotation = Math.sin(elapsed * 2.6 + node.seed * 10) * 0.1;
            }
            if (node.headNeutral && node.headBlink) {
              const cycle = (elapsed + node.seed * 7.3) % 4.6;
              const blinking = cycle > 4.44;
              node.headNeutral.visible = !blinking;
              node.headBlink.visible = blinking;
            }
          }
        });
      } catch {
        if (!disposed) {
          setFallbackMode(true);
          setPixiReady(true);
          onReadyChange?.(false);
        }
      }
    }

    mountPixi();

    return () => {
      disposed = true;
      syncFnRef.current = null;
      if (appInstance) {
        try {
          appInstance.destroy(true, { children: true });
        } catch {
          // Ignore teardown race
        }
      }
    };
  }, [onReadyChange]);

  const items = buildSeatItems(students);

  return (
    <div
      className="absolute inset-0 pointer-events-none select-none"
      data-pixi-stage={fallbackMode ? "fallback" : "webgl"}
      data-pixi-ready={pixiReady ? "1" : "0"}
    >
      <div ref={hostRef} className="w-full h-full" />
      {fallbackMode && (
        <svg
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <image
            href="/assets/classroom/rigs/props/teacher_podium.png"
            x={396}
            y={254}
            width={120}
            height={132}
          />
          {items.map((item) => (
            <g key={item.studentId} transform={`translate(${item.x} ${item.y}) scale(${STAGE_SCALE})`}>
              {item.arrived && (
                <image
                  href={`/assets/classroom/animals/${item.species}-desk.png`}
                  x={-84}
                  y={-154}
                  width={168}
                  height={168}
                />
              )}
              <image
                href={`/assets/classroom/rigs/props/desk_lv${item.deskLevel}.png`}
                x={-96}
                y={-114}
                width={192}
                height={152}
              />
            </g>
          ))}
        </svg>
      )}
    </div>
  );
});
