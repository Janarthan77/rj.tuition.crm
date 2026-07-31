export interface FeeCalculationResult {
  studentId: string;
  studentName: string;
  className: string;
  monthlyFee: number;
  monthsElapsed: number;
  totalExpectedFee: number;
  totalPaid: number;
  outstandingDue: number;
  dueDateStr: string;
  isOverdue: boolean;
  statusText: string;
}

export function calculateStudentFeeStatus(
  student: any,
  fees: any[],
  currentDate: Date = new Date()
): FeeCalculationResult {
  const sId = student.studentProfile?.id || student.id;
  const sName = student.name || student.studentProfile?.student_name || 'Student';
  const className = student.studentProfile?.class_name || student.Batches?.[0]?.name || 'Standard 10';
  const monthlyFee = Number(student.studentProfile?.Batches?.[0]?.fee || student.Batches?.[0]?.fee || 1500);

  // Parse admission date
  let admDate = new Date();
  const rawAdmDate = student.studentProfile?.admission_date || student.admission_date;
  if (rawAdmDate) {
    const parsed = new Date(rawAdmDate);
    if (!isNaN(parsed.getTime())) {
      admDate = parsed;
    }
  }

  // Calculate total paid by student
  const studentFees = (fees || []).filter(f => f.student_id === sId || f.Student?.id === sId);
  const totalPaid = studentFees.reduce((sum, f) => sum + (Number(f.paid_amount) || 0), 0);

  // Month difference
  const yearDiff = currentDate.getFullYear() - admDate.getFullYear();
  const monthDiff = currentDate.getMonth() - admDate.getMonth();
  const totalMonthsElapsed = Math.max(0, yearDiff * 12 + monthDiff);

  // Days since admission
  const daysSinceAdm = Math.floor((currentDate.getTime() - admDate.getTime()) / (1000 * 60 * 60 * 24));

  // Determine how many months of fee are expected
  const expectedMonths = totalMonthsElapsed + 1; // At least initial month

  // Determine current due date
  let dueDateObj = new Date(admDate);
  dueDateObj.setDate(dueDateObj.getDate() + 5); // 5 days after admission

  if (totalMonthsElapsed > 0) {
    // Current month 5th
    dueDateObj = new Date(currentDate.getFullYear(), currentDate.getMonth(), 5);
  }

  const isCurrentMonthPast5th = currentDate.getDate() > 5;
  const isInitialGraceExpired = daysSinceAdm > 5;

  let isOverdue = false;
  let statusText = 'Cleared';

  if (totalMonthsElapsed === 0 && !isInitialGraceExpired) {
    statusText = `Grace Period (Due by ${dueDateObj.toLocaleDateString()})`;
    isOverdue = false;
  } else if (totalMonthsElapsed > 0 && !isCurrentMonthPast5th) {
    statusText = `Due by 5th of ${currentDate.toLocaleString('default', { month: 'short' })}`;
    isOverdue = false;
  } else {
    statusText = 'Overdue';
    isOverdue = true;
  }

  const totalExpectedFee = expectedMonths * monthlyFee;
  const outstandingDue = Math.max(0, totalExpectedFee - totalPaid);

  if (outstandingDue === 0) {
    statusText = 'Cleared';
    isOverdue = false;
  }

  return {
    studentId: sId,
    studentName: sName,
    className,
    monthlyFee,
    monthsElapsed: expectedMonths,
    totalExpectedFee,
    totalPaid,
    outstandingDue,
    dueDateStr: dueDateObj.toISOString().split('T')[0],
    isOverdue: isOverdue && outstandingDue > 0,
    statusText
  };
}
