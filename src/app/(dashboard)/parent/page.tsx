'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Users, BookOpen, Wallet, ClipboardCheck, TrendingUp, Calendar, CheckCircle2, XCircle, Clock, Megaphone, Palmtree } from 'lucide-react';
import Link from 'next/link';

export default function ParentDashboard() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;
  
  // Role guard
  useEffect(() => {
    if (userRole && userRole !== 'parent') {
      router.replace('/');
    }
  }, [userRole, router]);

  // State for API data
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [homework, setHomework] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [linkedStudents, setLinkedStudents] = useState<any[]>([]);
  const [notices, setNotices] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);

  useEffect(() => {
    // Fetch all data
    const opts: RequestInit = { credentials: 'include' };
    Promise.all([
      fetch('/api/attendance', opts).then(r => r.json()),
      fetch('/api/fees', opts).then(r => r.json()),
      fetch('/api/homework', opts).then(r => r.json()),
      fetch('/api/exams', opts).then(r => r.json()),
      fetch('/api/users?role=student', opts).then(r => r.json()),
      fetch('/api/notices', opts).then(r => r.json()),
      fetch('/api/holidays', opts).then(r => r.json()),
    ]).then(([attData, feeData, hwData, examData, studentData, noticeData, holidayData]) => {
      setAttendance(attData.attendance || []);
      setFees(feeData.fees || []);
      setHomework(hwData.assignments || []);
      setExams(examData.exams || []);
      setLinkedStudents(studentData.users || []);
      setNotices(noticeData.notices || []);
      setHolidays(holidayData.holidays || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f9fafb]">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
      </div>
    );
  }

  // Calculate attendance %
  const totalAttendance = attendance.length;
  const presentCount = attendance.filter(a => a.status === 'Present' || a.status === 'present').length;
  const attendancePercentage = totalAttendance === 0 ? 0 : Math.round((presentCount / totalAttendance) * 100);

  // Calculate fees
  const totalFees = fees.reduce((sum, fee) => sum + (Number(fee.amount) || 0), 0);
  const totalPaid = fees.reduce((sum, fee) => sum + (Number(fee.paid_amount) || 0), 0);
  const totalDue = fees.reduce((sum, fee) => sum + (Number(fee.due_amount) || 0), 0);

  // Calculate homework
  let completedHw = 0;
  let pendingHw = 0;
  homework.forEach(hw => {
    const hasStudentSub = hw.Submissions?.some((s: any) => s.status === 'Completed' || s.status === 'Graded' || s.status === 'completed');
    if (hasStudentSub) {
      completedHw++;
    } else {
      pendingHw++;
    }
  });

  const todayStr = new Date().toDateString();
  const todayNotices = notices.filter(n => new Date(n.createdAt).toDateString() === todayStr);

  return (
    <div className="min-h-screen bg-[#f9fafb] p-6 lg:p-8">
      {/* Header Banner */}
      <div className="mb-8 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-white shadow-lg">
        <h1 className="text-3xl font-black mb-2">Parent Dashboard</h1>
        <p className="text-blue-100 text-base">
          Track your child's academic progress, attendance records, fee status, and homework assignments in real time.
        </p>
      </div>

      {/* Center Holidays Banner */}
      {holidays.length > 0 && (
        <div className="mb-6 bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Palmtree className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-white">Upcoming Tuition Holidays</h4>
              <p className="text-xs text-emerald-100 font-medium mt-0.5">
                {holidays.map((h: any) => `${h.name} (${new Date(h.date).toLocaleDateString()})`).join(' • ')}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-extrabold bg-white/20 px-3 py-1 rounded-full uppercase tracking-wider shrink-0">
            {holidays.length} Holiday(s)
          </span>
        </div>
      )}

      {/* Center Notice Board Today's Announcements Banner */}
      {todayNotices.length > 0 && (
        <div className="mb-6 bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
          <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-blue-400 animate-pulse" />
              <h3 className="font-extrabold text-sm text-white" style={{ color: '#ffffff' }}>Today's Center Announcements</h3>
            </div>
            <span className="text-[10px] font-extrabold bg-blue-500/20 border border-blue-400/30 text-blue-300 px-3 py-1 rounded-full uppercase tracking-wider">
              {todayNotices.length} Active Notice(s)
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {todayNotices.slice(0, 2).map((notice: any) => (
              <div key={notice.id} className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 uppercase tracking-wider">
                    {notice.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Today
                  </span>
                </div>
                <h4 className="font-bold text-sm text-white" style={{ color: '#ffffff' }}>{notice.title}</h4>
                <p className="text-xs text-slate-300 line-clamp-2">{notice.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        {/* Attendance Card */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-emerald-100 rounded-xl text-emerald-600">
              <Calendar className="w-6 h-6" />
            </div>
            <span className={`text-sm font-bold px-2 py-1 rounded-full ${attendancePercentage >= 75 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
              {attendancePercentage}%
            </span>
          </div>
          <h3 className="text-slate-500 font-medium text-sm">Attendance</h3>
          <p className="text-2xl font-black text-slate-800 mt-1">{presentCount} <span className="text-sm font-medium text-slate-500">/ {totalAttendance} Days</span></p>
        </div>

        {/* Fees Card */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-rose-100 rounded-xl text-rose-600">
              <Wallet className="w-6 h-6" />
            </div>
            <span className={`text-sm font-bold px-2 py-1 rounded-full ${totalDue === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
              ₹{totalDue.toLocaleString()} Due
            </span>
          </div>
          <h3 className="text-slate-500 font-medium text-sm">Fee Paid</h3>
          <p className="text-2xl font-black text-slate-800 mt-1">₹{totalPaid.toLocaleString()} <span className="text-sm font-medium text-slate-500">/ ₹{totalFees.toLocaleString()}</span></p>
        </div>

        {/* Homework Card */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
              <BookOpen className="w-6 h-6" />
            </div>
          </div>
          <h3 className="text-slate-500 font-medium text-sm">Homework Pending</h3>
          <p className="text-2xl font-black text-slate-800 mt-1">{pendingHw} <span className="text-sm font-medium text-slate-500">Assignments</span></p>
        </div>

        {/* Exams Card */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 flex flex-col transition-all hover:shadow-md">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <h3 className="text-slate-500 font-medium text-sm">Recent Exams</h3>
          <p className="text-2xl font-black text-slate-800 mt-1">{exams.length} <span className="text-sm font-medium text-slate-500">Conducted</span></p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Recent Attendance */}
        <div className="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-blue-600" />
              Recent Attendance
            </h2>
          </div>
          <div className="p-0">
            {attendance.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {attendance.slice(0, 5).map((record) => (
                  <li key={record.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div>
                      <p className="font-semibold text-slate-800">{new Date(record.date).toLocaleDateString()}</p>
                      <p className="text-sm text-slate-500">{record.Student?.student_name || 'Student'}</p>
                    </div>
                    <div>
                      {record.status?.toLowerCase() === 'present' ? (
                        <span className="flex items-center gap-1 text-sm font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md">
                          <CheckCircle2 className="w-4 h-4" /> Present
                        </span>
                      ) : record.status?.toLowerCase() === 'late' ? (
                        <span className="flex items-center gap-1 text-sm font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-md">
                          <Clock className="w-4 h-4" /> Late
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-sm font-medium text-rose-600 bg-rose-50 px-2 py-1 rounded-md">
                          <XCircle className="w-4 h-4" /> Absent
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-8 text-center text-slate-500">No attendance records found.</div>
            )}
          </div>
        </div>

        {/* Fee Records */}
        <div className="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-rose-600" />
              Fee Records
            </h2>
          </div>
          <div className="p-0">
            {fees.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {fees.slice(0, 5).map((fee) => (
                  <li key={fee.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div>
                      <p className="font-semibold text-slate-800">
                        {fee.payment_date ? new Date(fee.payment_date).toLocaleDateString() : 'N/A'}
                      </p>
                      <p className="text-sm text-slate-500">{fee.Student?.student_name || 'Student'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-800">₹{fee.amount}</p>
                      <p className="text-xs font-medium text-rose-500">Due: ₹{fee.due_amount}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-8 text-center text-slate-500">No fee records found.</div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
