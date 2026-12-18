import { getSession, jsonNoStore, unauthorizedResponse } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvCell(value: string | number | boolean): string {
  const str = String(value);
  // Mitigate CSV formula injection in spreadsheet apps
  const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorizedResponse();
  if (session.role !== "admin") {
    return jsonNoStore({ error: "Administrator access required." }, 403);
  }

  const db = getDb();
  const students = await db.student.findMany({
    where: { institutionId: session.institutionId, active: true },
    include: {
      avatar: true,
      enrollments: { include: { classroom: true } },
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });

  const header = [
    "Student ID",
    "First Name",
    "Last Name",
    "Grade",
    "Classrooms",
    "Seat",
    "Points Balance",
    "Total Points Earned",
    "Companion",
    "Desk Level",
    "Hidden on Display",
    "Notes",
  ].join(",");

  const rows = students.map((s) =>
    [
      csvCell(s.id),
      csvCell(s.firstName),
      csvCell(s.lastName),
      csvCell(s.grade),
      csvCell(s.enrollments.map((e) => e.classroom.name).join(" | ")),
      csvCell(s.enrollments.map((e) => e.seatLabel).filter(Boolean).join(" | ")),
      csvCell(s.pointsBalance),
      csvCell(s.totalPointsEarned),
      csvCell(s.avatar?.species || "cat"),
      csvCell(s.avatar?.deskLevel || 1),
      csvCell(s.avatar?.hideOnDisplay ? "Yes" : "No"),
      csvCell(s.notes),
    ].join(","),
  );

  const csv = [header, ...rows].join("\r\n") + "\r\n";
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="orbitclass-students-export.csv"',
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
