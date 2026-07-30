import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyAuth, resolveOwnerId } from '@/lib/auth';

export async function GET(request: Request) {
  try {
    let decoded;
    try { decoded = await verifyAuth(request); } catch (e) { return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }

    const role = decoded.role as string;
    if (!['admin', 'superadmin', 'teacher'].includes(role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const ownerId = resolveOwnerId(decoded);

    // 1. Student Analytics from DB
    const studentFilter = ownerId ? {
      OR: [
        { User: { id: ownerId } },
        { User: { ownerId: ownerId } }
      ]
    } : {};

    const allStudents = await prisma.student.findMany({
      where: studentFilter,
      include: { User: { select: { isActive: true } } }
    });

    const totalActiveStudents = allStudents.filter(s => s.User?.isActive !== false).length;
    const dropouts = allStudents.filter(s => s.User?.isActive === false).length;

    const currentYearMonth = new Date().toISOString().slice(0, 7);
    const newEnrollments = allStudents.filter(s => s.admission_date && s.admission_date.startsWith(currentYearMonth)).length;

    // Aggregate monthly student signup counts directly from DB admission_date
    const studentsByMonth: { [month: string]: number } = {};
    allStudents.forEach(s => {
      if (s.admission_date) {
        const m = s.admission_date.slice(0, 7);
        studentsByMonth[m] = (studentsByMonth[m] || 0) + 1;
      }
    });

    const enrollmentTrends = Object.entries(studentsByMonth)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([m, count]) => ({
        name: m,
        count
      }));

    // 2. Attendance Analytics from DB
    const attendanceRecords = await prisma.attendance.findMany({
      take: 100,
      orderBy: { date: 'desc' }
    });

    const dailyAttendanceMap: { [date: string]: { present: number; total: number } } = {};
    attendanceRecords.forEach(a => {
      if (!dailyAttendanceMap[a.date]) {
        dailyAttendanceMap[a.date] = { present: 0, total: 0 };
      }
      dailyAttendanceMap[a.date].total += 1;
      if (a.status === 'Present') dailyAttendanceMap[a.date].present += 1;
    });

    const attendanceTrends = Object.entries(dailyAttendanceMap).map(([date, data]) => ({
      date: date,
      rate: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0
    })).reverse();

    // 3. Fee Analytics from DB
    const feeFilter = ownerId ? {
      Student: {
        OR: [
          { User: { id: ownerId } },
          { User: { ownerId: ownerId } }
        ]
      }
    } : {};

    const allFees = await prisma.fee.findMany({
      where: feeFilter,
      include: { Student: { select: { student_name: true, class_name: true } } }
    });

    const totalCollected = allFees.reduce((sum, f) => sum + (Number(f.paid_amount) || 0), 0);
    const totalPending = allFees.reduce((sum, f) => sum + (Number(f.due_amount) || 0), 0);
    const defaulters = allFees.filter(f => (Number(f.due_amount) || 0) > 0);

    // 4. Exams Analytics from DB
    const exams = await prisma.exam.findMany({
      include: { Subject: { select: { name: true } } }
    });

    return NextResponse.json({
      students: {
        totalActive: totalActiveStudents,
        newEnrollments,
        dropouts,
        trends: enrollmentTrends
      },
      attendance: {
        recordsCount: attendanceRecords.length,
        trends: attendanceTrends
      },
      fees: {
        totalCollected,
        totalPending,
        defaulters
      },
      exams
    });
  } catch (error: any) {
    console.error('Error generating reports:', error);
    return NextResponse.json({ error: error.message || 'Failed to generate reports' }, { status: 500 });
  }
}
