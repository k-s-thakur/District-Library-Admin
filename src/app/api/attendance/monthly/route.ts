import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getCurrentMonthString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (!["SUPER_ADMIN", "LIBRARIAN"].includes(session.role)) {
      return NextResponse.json({ error: "Staff access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month") || getCurrentMonthString();

    const rows = await prisma.attendanceLog.findMany({
      where: { date: { startsWith: month } },
      orderBy: { date: "desc" },
    });

    const nowMs = Date.now();
    const normalized = rows.map((row) => {
      const minutes =
        row.status === "IN"
          ? Math.max(row.durationMinutes, Math.round((nowMs - row.entryAt.getTime()) / 60000))
          : row.durationMinutes;
      return { ...row, durationMinutes: minutes };
    });

    const uniqueStudents = new Set(normalized.map((r) => r.studentId)).size;
    const activeDays = new Set(normalized.map((r) => r.date)).size;
    const totalMinutes = normalized.reduce((acc, r) => acc + r.durationMinutes, 0);
    const avgDaily = activeDays > 0 ? (normalized.length / activeDays).toFixed(1) : "0";

    const studentMap = new Map<
      string,
      {
        studentId: string;
        studentName: string;
        dates: Set<string>;
        visits: number;
        totalMinutes: number;
        lastVisit: string;
      }
    >();

    const dayMap = new Map<
      string,
      { date: string; total: number; inCount: number; outCount: number; totalMinutes: number }
    >();

    for (const rec of normalized) {
      const s = studentMap.get(rec.studentId);
      if (s) {
        s.dates.add(rec.date);
        s.visits += 1;
        s.totalMinutes += rec.durationMinutes;
        if (rec.date > s.lastVisit) s.lastVisit = rec.date;
      } else {
        studentMap.set(rec.studentId, {
          studentId: rec.studentId,
          studentName: rec.studentName,
          dates: new Set([rec.date]),
          visits: 1,
          totalMinutes: rec.durationMinutes,
          lastVisit: rec.date,
        });
      }

      const d = dayMap.get(rec.date);
      if (d) {
        d.total += 1;
        if (rec.status === "IN") d.inCount += 1;
        else d.outCount += 1;
        d.totalMinutes += rec.durationMinutes;
      } else {
        dayMap.set(rec.date, {
          date: rec.date,
          total: 1,
          inCount: rec.status === "IN" ? 1 : 0,
          outCount: rec.status === "OUT" ? 1 : 0,
          totalMinutes: rec.durationMinutes,
        });
      }
    }

    const students = Array.from(studentMap.values())
      .map((s) => ({
        studentId: s.studentId,
        studentName: s.studentName,
        daysPresent: s.dates.size,
        visits: s.visits,
        totalMinutes: s.totalMinutes,
        totalHours: formatDuration(s.totalMinutes),
        avgHours: formatDuration(Math.round(s.totalMinutes / s.visits)),
        lastVisit: s.lastVisit,
      }))
      .sort((a, b) => b.totalMinutes - a.totalMinutes);

    const days = Array.from(dayMap.values())
      .map((d) => ({
        ...d,
        totalHours: formatDuration(d.totalMinutes),
      }))
      .sort((a, b) => b.date.localeCompare(a.date));

    return NextResponse.json({
      month,
      stats: {
        totalVisits: normalized.length,
        uniqueStudents,
        activeDays,
        avgDaily,
        totalMinutes,
        totalHours: formatDuration(totalMinutes),
      },
      students,
      days,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load monthly report";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
