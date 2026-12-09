import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getTodayDateString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatTime12h(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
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
    const date = searchParams.get("date") || getTodayDateString();
    const status = searchParams.get("status");
    const search = searchParams.get("search")?.trim();

    const where: Record<string, unknown> = { date };
    if (status && ["IN", "OUT"].includes(status)) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { studentId: { contains: search, mode: "insensitive" } },
        { studentName: { contains: search, mode: "insensitive" } },
      ];
    }

    const rows = await prisma.attendanceLog.findMany({
      where,
      orderBy: { entryAt: "desc" },
    });

    const nowMs = Date.now();
    const records = rows.map((row) => {
      const liveMinutes =
        row.status === "IN"
          ? Math.max(row.durationMinutes, Math.round((nowMs - row.entryAt.getTime()) / 60000))
          : row.durationMinutes;

      return {
        ...row,
        entryTime: row.entryAt ? formatTime12h(row.entryAt) : row.entryTime,
        exitTime: row.exitAt ? formatTime12h(row.exitAt) : row.exitTime,
        durationMinutes: liveMinutes,
        duration: formatDuration(liveMinutes),
      };
    });

    const allForDate =
      status || search
        ? await prisma.attendanceLog.findMany({ where: { date }, select: { status: true } })
        : rows;

    const inCount = allForDate.filter((r) => r.status === "IN").length;
    const outCount = allForDate.filter((r) => r.status === "OUT").length;

    return NextResponse.json({
      date,
      records,
      summary: {
        inCount,
        outCount,
        total: allForDate.length,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load attendance";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (!["SUPER_ADMIN", "LIBRARIAN"].includes(session.role)) {
      return NextResponse.json({ error: "Staff access required" }, { status: 403 });
    }

    const body = await req.json();
    let studentId = String(body?.studentId || "").trim().toUpperCase();
    let studentName = String(body?.studentName || "").trim();
    const date = String(body?.date || getTodayDateString()).trim();

    if (!studentId && !studentName) {
      return NextResponse.json(
        { error: "Please enter Student ID or Student Name" },
        { status: 400 }
      );
    }

    if (!studentName && studentId) {
      const member = await prisma.member.findFirst({
        where: { memberNo: { equals: studentId, mode: "insensitive" } },
        select: { memberNo: true, fullName: true },
      });
      if (!member) {
        return NextResponse.json(
          { error: `No member found with ID "${studentId}"` },
          { status: 404 }
        );
      }
      studentId = member.memberNo;
      studentName = member.fullName;
    } else if (!studentId && studentName) {
      const member = await prisma.member.findFirst({
        where: { fullName: { contains: studentName, mode: "insensitive" } },
        select: { memberNo: true, fullName: true },
      });
      if (!member) {
        return NextResponse.json(
          { error: `No member found matching "${studentName}"` },
          { status: 404 }
        );
      }
      studentId = member.memberNo;
      studentName = member.fullName;
    }

    const existingActive = await prisma.attendanceLog.findFirst({
      where: { date, studentId, status: "IN" },
    });
    if (existingActive) {
      return NextResponse.json(
        { error: `${studentId} is already checked IN for ${date}` },
        { status: 409 }
      );
    }

    const now = new Date();
    const record = await prisma.attendanceLog.create({
      data: {
        date,
        studentId,
        studentName,
        entryAt: now,
        entryTime: formatTime12h(now),
        exitTime: "-",
        durationMinutes: 0,
        status: "IN",
        recordedBy: session.userId,
      },
    });

    return NextResponse.json(
      { record: { ...record, duration: "0m" } },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to mark entry";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
