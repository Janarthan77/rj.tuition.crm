import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';
import { sendWhatsAppMessage } from '@/lib/whatsapp';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    const ownerId = resolveOwnerId(decoded);
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');
    const batchIdParam = searchParams.get('batchId');

    const where: any = {};

    if (dateParam) {
      where.date = dateParam;
    }
    if (batchIdParam) {
      where.batchId = batchIdParam;
    }

    if (role === 'student') {
      // Students can only see their own attendance
      const student = await prisma.student.findFirst({ where: { userId: decoded.id as string } });
      if (!student) return NextResponse.json({ attendance: [] });
      where.student_id = student.id;
    } else if (role === 'parent') {
      // Parents can see their children's attendance
      const parent = await prisma.parent.findFirst({
        where: {
          OR: [
            { userId: decoded.id as string },
            { id: decoded.id as string },
            { User: { id: decoded.id as string } }
          ]
        },
        include: { students: { select: { id: true } } }
      });
      if (!parent || !parent.students.length) return NextResponse.json({ attendance: [] });
      where.student_id = { in: parent.students.map((s: any) => s.id) };
    } else if (role === 'teacher') {
      // Teachers see attendance of students in their batches
      const batches = await prisma.batch.findMany({ where: { teacherId: decoded.id as string }, include: { Students: { select: { id: true } } } });
      const studentIds = batches.flatMap(b => b.Students.map(s => s.id));
      where.student_id = { in: studentIds };
    } else if (role === 'admin' && ownerId) {
      where.Student = {
        User: {
          OR: [
            { ownerId: ownerId },
            { ownerId: null }
          ]
        }
      };
    }

    const attendance = await prisma.attendance.findMany({
      where,
      include: { Student: { include: { Parent: true } }, AuditLogs: { orderBy: { changedAt: 'desc' }, take: 5 } },
      orderBy: { date: 'desc' },
      take: 500
    });

    return NextResponse.json({ attendance });
  } catch (error) {
    console.error('Error fetching attendance:', error);
    return NextResponse.json({ error: 'Failed to fetch attendance' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'teacher', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins and teachers can mark attendance.' }, { status: 403 });
    }

    const body = await request.json();
    const items = Array.isArray(body) ? body : (body.items ? body.items : [body]);

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No attendance records provided' }, { status: 400 });
    }

    const savedRecords = [];

    for (const item of items) {
      const { date, student_id, status, batchId } = item;
      if (!date || !student_id || !status) continue;

      const existing = await prisma.attendance.findFirst({
        where: { date, student_id }
      });

      let attendance;
      if (existing) {
        attendance = await prisma.attendance.update({
          where: { id: existing.id },
          data: { status, batchId: batchId || existing.batchId },
          include: { Student: { include: { Parent: true } } }
        });
      } else {
        attendance = await prisma.attendance.create({
          data: { date, student_id, status, batchId: batchId || null },
          include: { Student: { include: { Parent: true } } }
        });
      }

      if (status.toLowerCase() === 'absent' && attendance.Student?.Parent?.mobile) {
        const message = `Vanakkam. Your ward ${attendance.Student.student_name} is marked ABSENT today (${date}). Please contact the tuition center for more details.`;
        sendWhatsAppMessage(attendance.Student.Parent.mobile, message).catch(console.error);
      }

      savedRecords.push(attendance);
    }

    return NextResponse.json({ attendance: savedRecords, success: true }, { status: 201 });
  } catch (error) {
    console.error('Error creating attendance:', error);
    return NextResponse.json({ error: 'Failed to create attendance' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden: Only admins can edit attendance records.' }, { status: 403 });
    }

    const body = await request.json();
    const { id, status, reason } = body;
    if (!id || !status || !reason) {
      return NextResponse.json({ error: 'Missing id, status, or reason' }, { status: 400 });
    }

    const existing = await prisma.attendance.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Attendance record not found' }, { status: 404 });

    const [updated] = await prisma.$transaction([
      prisma.attendance.update({ where: { id }, data: { status } }),
      prisma.attendanceAuditLog.create({
        data: {
          attendanceId: id,
          changedBy: decoded.id as string,
          oldStatus: existing.status,
          newStatus: status,
          reason
        }
      })
    ]);

    return NextResponse.json({ attendance: updated });
  } catch (error) {
    console.error('Error updating attendance:', error);
    return NextResponse.json({ error: 'Failed to update attendance' }, { status: 500 });
  }
}
