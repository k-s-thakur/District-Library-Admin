import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (!["SUPER_ADMIN", "LIBRARIAN"].includes(session.role)) {
      return NextResponse.json({ error: "Staff access required" }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.attendanceLog.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Attendance record not found" }, { status: 404 });
    }
    if (existing.status === "OUT") {
      return NextResponse.json({ error: "Student is already checked OUT" }, { status: 400 });
    }

    const exitAt = new Date();
    const durationMinutes = Math.max(
      1,
      Math.round((exitAt.getTime() - existing.entryAt.getTime()) / 60000)
    );

    const updated = await prisma.attendanceLog.update({
      where: { id },
      data: {
        exitAt,
        exitTime: formatTime12h(exitAt),
        durationMinutes,
        status: "OUT",
      },
    });

    return NextResponse.json({
      record: {
        ...updated,
        duration: formatDuration(updated.durationMinutes),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to mark exit";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    if (!["SUPER_ADMIN", "LIBRARIAN"].includes(session.role)) {
      return NextResponse.json({ error: "Staff access required" }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.attendanceLog.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Attendance record not found" }, { status: 404 });
    }

    await prisma.attendanceLog.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete attendance record";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
