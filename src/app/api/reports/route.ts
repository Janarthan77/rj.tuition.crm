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

    let teacherBatchIds: string[] = [];
    if (role === 'teacher') {
      const teacherBatches = await prisma.batch.findMany({
        where: { teacherId: decoded.id as string },
        select: { id: true }
      });
      teacherBatchIds = teacherBatches.map(b => b.id);
    }

    // 1. Student Analytics from DB
    let studentFilter: any = {};
    if (role === 'teacher') {
      studentFilter = {
        OR: [
          { teacherId: decoded.id as string },
          { Batches: { some: { OR: [{ teacherId: decoded.id as string }, { id: { in: teacherBatchIds } }] } } }
        ]
      };
    } else if (ownerId) {
      studentFilter = {
        OR: [
          { User: { id: ownerId } },
          { User: { ownerId: ownerId } }
        ]
      };
    }

    const allStudents = await prisma.student.findMany({
      where: studentFilter,
      include: {
        User: { select: { id: true, isActive: true, mobile: true, email: true } },
        Batches: { select: { id: true, name: true } }
      },
      orderBy: { id: 'desc' }
    });

    const totalActiveStudents = allStudents.filter(s => s.User?.isActive !== false).length;
    const dropouts = allStudents.filter(s => s.User?.isActive === false).length;

    const currentYearMonth = new Date().toISOString().slice(0, 7);
    const newEnrollments = allStudents.filter(s => s.admission_date && s.admission_date.startsWith(currentYearMonth)).length;

    // Aggregate monthly student signup counts directly from DB admission_date
    const studentsByMonth: { [month: string]: number } = {};
    allStudents.forEach(s => {
      const dateStr = s.admission_date;
      if (dateStr) {
        const m = dateStr.slice(0, 7);
        studentsByMonth[m] = (studentsByMonth[m] || 0) + 1;
      }
    });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const enrollmentTrends = Object.entries(studentsByMonth)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([m, count]) => {
        const [yr, mo] = m.split('-');
        const monthName = monthNames[parseInt(mo, 10) - 1] || m;
        return {
          name: `${monthName} ${yr}`,
          count
        };
      });

    // 2. Attendance Analytics from DB
    let attendanceFilter: any = {};
    if (role === 'teacher') {
      attendanceFilter = {
        OR: [
          { batchId: { in: teacherBatchIds } },
          { Student: { OR: [{ teacherId: decoded.id as string }, { Batches: { some: { id: { in: teacherBatchIds } } } }] } }
        ]
      };
    }

    const attendanceRecords = await prisma.attendance.findMany({
      where: attendanceFilter,
      include: {
        Student: { select: { student_name: true, class_name: true } }
      },
      take: 200,
      orderBy: { date: 'desc' }
    });

    const dailyAttendanceMap: { [date: string]: { present: number; total: number } } = {};
    attendanceRecords.forEach(a => {
      if (!dailyAttendanceMap[a.date]) {
        dailyAttendanceMap[a.date] = { present: 0, total: 0 };
      }
      dailyAttendanceMap[a.date].total += 1;
      if (a.status?.toLowerCase() === 'present') dailyAttendanceMap[a.date].present += 1;
    });

    const attendanceTrends = Object.entries(dailyAttendanceMap).map(([date, data]) => ({
      date: date,
      rate: data.total > 0 ? Math.round((data.present / data.total) * 100) : 0,
      present: data.present,
      total: data.total
    })).reverse();

    // 3. Fee Analytics from DB
    let feeFilter: any = {};
    if (role === 'teacher') {
      feeFilter = {
        Student: {
          OR: [
            { teacherId: decoded.id as string },
            { Batches: { some: { OR: [{ teacherId: decoded.id as string }, { id: { in: teacherBatchIds } }] } } }
          ]
        }
      };
    } else if (ownerId) {
      feeFilter = {
        Student: {
          OR: [
            { User: { id: ownerId } },
            { User: { ownerId: ownerId } }
          ]
        }
      };
    }

    const allFees = await prisma.fee.findMany({
      where: feeFilter,
      include: { Student: { select: { student_name: true, class_name: true } } },
      orderBy: { payment_date: 'desc' }
    });

    const totalCollected = allFees.reduce((sum, f) => sum + (Number(f.paid_amount) || 0), 0);
    const totalPending = allFees.reduce((sum, f) => sum + (Number(f.due_amount) || 0), 0);
    const defaulters = allFees.filter(f => (Number(f.due_amount) || 0) > 0);

    // 4. Teachers Analytics from DB
    const allTeachers = await prisma.user.findMany({
      where: { role: 'teacher' },
      select: {
        id: true,
        name: true,
        email: true,
        mobile: true,
        qualification: true,
        baseSalary: true,
        isActive: true,
        Batches: { select: { id: true, name: true } }
      }
    });

    // Also fetch transactions to compute teacher current month salary status
    const finTransactions = await prisma.transaction.findMany({
      where: { type: 'Salary' }
    });

    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();

    const teachersWithSalaryStatus = allTeachers.map(t => {
      const isPaid = finTransactions.some(tx => {
        const d = new Date(tx.date);
        return d.getFullYear() === currentYear &&
               d.getMonth() === currentMonth &&
               (tx.description?.toLowerCase().includes(t.name.toLowerCase()) || tx.description?.includes(t.id));
      });
      return {
        ...t,
        salaryPaidThisMonth: isPaid
      };
    });

    // 5. Exams Analytics from DB
    let examFilter: any = {};
    if (role === 'teacher') {
      examFilter = {
        OR: [
          { batchId: { in: teacherBatchIds } },
          { Subject: { Batches: { some: { id: { in: teacherBatchIds } } } } }
        ]
      };
    }

    const exams = await prisma.exam.findMany({
      where: examFilter,
      include: {
        Subject: { select: { name: true } }
      },
      orderBy: { test_date: 'desc' }
    });

    return NextResponse.json({
      students: {
        totalActive: totalActiveStudents,
        newEnrollments,
        dropouts,
        trends: enrollmentTrends,
        list: allStudents.map(s => ({
          id: s.id,
          name: s.student_name,
          class_name: s.class_name || s.Batches?.[0]?.name || 'Standard 10',
          admission_date: s.admission_date || 'N/A',
          mobile: s.User?.mobile || 'N/A',
          isActive: s.User?.isActive !== false
        }))
      },
      attendance: {
        recordsCount: attendanceRecords.length,
        trends: attendanceTrends,
        recentRecords: attendanceRecords.slice(0, 30).map(a => ({
          id: a.id,
          date: a.date,
          status: a.status,
          studentName: a.Student?.student_name || 'Student',
          batchName: a.Student?.class_name || 'General Batch'
        }))
      },
      fees: {
        totalCollected,
        totalPending,
        defaulters,
        allFees
      },
      teachers: teachersWithSalaryStatus,
      exams
    });
  } catch (error: any) {
    console.error('Error generating reports:', error);
    return NextResponse.json({ error: error.message || 'Failed to generate reports' }, { status: 500 });
  }
}
