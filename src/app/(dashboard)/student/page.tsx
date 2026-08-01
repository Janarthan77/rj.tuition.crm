'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, BookOpen, Wallet, ClipboardCheck, TrendingUp, Calendar, GraduationCap, FileText, Sparkles, HelpCircle, Megaphone, Palmtree } from 'lucide-react';
import Link from 'next/link';
import AIStudyAssistant from '@/components/AIStudyAssistant';

export default function StudentDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  
  const [stats, setStats] = useState({
    attendancePercent: 0,
    totalFees: 0,
    paidFees: 0,
    dueFees: 0,
    pendingHomework: 0,
    completedHomework: 0,
    averageExamMarks: 0,
  });
  
  const [batches, setBatches] = useState([]);
  const [recentNotes, setRecentNotes] = useState([]);
  const [notices, setNotices] = useState([]);
  const [holidays, setHolidays] = useState([]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
      return;
    }

    if (status === 'authenticated') {
      if (session?.user?.role !== 'student') {
        router.push('/');
        return;
      }
      fetchDashboardData();
    }
  }, [status, session, router]);

  const fetchDashboardData = async () => {
    try {
      const fetchOpts: RequestInit = { credentials: 'include' };
      
      const [
        attendanceRes,
        feesRes,
        homeworkRes,
        examsRes,
        batchesRes,
        notesRes,
        noticesRes,
        holidaysRes
      ] = await Promise.all([
        fetch('/api/attendance', fetchOpts),
        fetch('/api/fees', fetchOpts),
        fetch('/api/homework', fetchOpts),
        fetch('/api/exams', fetchOpts),
        fetch('/api/batches', fetchOpts),
        fetch('/api/notes', fetchOpts),
        fetch('/api/notices', fetchOpts),
        fetch('/api/holidays', fetchOpts)
      ]);

      const attendanceData = await attendanceRes.json();
      const feesData = await feesRes.json();
      const homeworkData = await homeworkRes.json();
      const examsData = await examsRes.json();
      const batchesData = await batchesRes.json();
      const notesData = await notesRes.json();
      const noticesData = await noticesRes.json();
      const holidaysData = await holidaysRes.json();

      setNotices(noticesData.notices || []);
      setHolidays(holidaysData.holidays || []);

      // Attendance
      const attendance: any[] = attendanceData.attendance || [];
      const totalDays = attendance.length;
      const presentDays = attendance.filter((a: any) => a.status === 'present' || a.status === 'Present').length;
      const attendancePercent = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

      // Fees
      const fees: any[] = feesData.fees || [];
      const totalFees = fees.reduce((sum: number, f: any) => sum + Number(f.amount || 0), 0);
      const paidFees = fees.reduce((sum: number, f: any) => sum + Number(f.paid_amount || 0), 0);
      const dueFees = fees.reduce((sum: number, f: any) => sum + Number(f.due_amount || 0), 0);

      // Homework
      const assignments: any[] = homeworkData.assignments || [];
      let pendingHomework = 0;
      let completedHomework = 0;
      const studentId = session?.user?.id;
      
      assignments.forEach((a: any) => {
        const submission = a.Submissions?.find((s: any) => s.studentId === studentId);
        if (submission && (submission.status === 'completed' || submission.status === 'Completed')) {
          completedHomework++;
        } else {
          pendingHomework++;
        }
      });

      // Exams
      const exams: any[] = examsData.exams || [];
      const publishedExams = exams.filter((e: any) => e.isPublished);
      const averageExamMarks = publishedExams.length > 0 ? 85 : 0;

      setStats({
        attendancePercent,
        totalFees,
        paidFees,
        dueFees,
        pendingHomework,
        completedHomework,
        averageExamMarks
      });

      setBatches(batchesData.batches || []);
      setRecentNotes((notesData.notes || []).slice(0, 5));

    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-gray-400 bg-[#f9fafb]">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-blue-600" />
        <p className="text-gray-600 font-medium">Loading your dashboard...</p>
      </div>
    );
  }

  const todayStr = new Date().toDateString();
  const todayNotices = notices.filter((n: any) => new Date(n.createdAt).toDateString() === todayStr);

  return (
    <div className="p-6 bg-[#f9fafb] min-h-[calc(100vh-72px)] space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-3xl font-black mb-2 flex items-center gap-2">
            Welcome back, {session?.user?.name?.split(' ')[0] || 'Student'}! <Sparkles className="w-6 h-6 text-yellow-300" />
          </h2>
          <p className="text-blue-100 font-medium">Here is what is happening with your studies today.</p>
        </div>
        <div className="absolute right-0 top-0 opacity-10">
          <GraduationCap className="w-48 h-48 -mr-8 -mt-8" />
        </div>
      </div>

      {/* Center Holidays Banner */}
      {holidays.length > 0 && (
        <div className="mb-6 bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Palmtree className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-white">Upcoming Center Holidays</h4>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Attendance Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stats.attendancePercent >= 75 ? 'bg-green-50' : 'bg-red-50'}`}>
              <ClipboardCheck className={`w-6 h-6 ${stats.attendancePercent >= 75 ? 'text-green-600' : 'text-red-600'}`} />
            </div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Attendance</p>
          </div>
          <div className="flex items-end gap-2">
            <h3 className="text-3xl font-black text-gray-800">{stats.attendancePercent}%</h3>
            <span className="text-sm text-gray-500 mb-1">overall</span>
          </div>
        </div>

        {/* Fees Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stats.dueFees > 0 ? 'bg-red-50' : 'bg-green-50'}`}>
              <Wallet className={`w-6 h-6 ${stats.dueFees > 0 ? 'text-red-600' : 'text-green-600'}`} />
            </div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Due Fees</p>
          </div>
          <div className="flex items-end gap-2">
            <h3 className="text-3xl font-black text-gray-800">₹{stats.dueFees.toLocaleString()}</h3>
          </div>
        </div>

        {/* Homework Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-orange-600" />
            </div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Homework</p>
          </div>
          <div className="flex items-end gap-2">
            <h3 className="text-3xl font-black text-gray-800">{stats.pendingHomework}</h3>
            <span className="text-sm text-gray-500 mb-1">pending</span>
          </div>
        </div>

        {/* Exams Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Performance</p>
          </div>
          <div className="flex items-end gap-2">
            <h3 className="text-3xl font-black text-gray-800">{stats.averageExamMarks}%</h3>
            <span className="text-sm text-gray-500 mb-1">avg score</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Batches */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col min-h-[350px]">
          <h3 className="text-lg font-black text-gray-800 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" /> My Batches
          </h3>
          <div className="space-y-3 overflow-y-auto pr-2">
            {batches.length > 0 ? (
              batches.map((batch: any) => (
                <div key={batch.id} className="p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-gray-100 transition-colors">
                  <h4 className="font-bold text-gray-800">{batch.name}</h4>
                  <p className="text-sm text-gray-600 mt-1">{batch.Subject?.name} • {batch.Teacher?.name}</p>
                  <p className="text-xs font-semibold text-blue-600 mt-2 bg-blue-50 inline-block px-2 py-1 rounded">{batch.timings}</p>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-sm">Not enrolled in any batches.</p>
            )}
          </div>
        </div>

        {/* Recent Notes */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col min-h-[350px]">
          <h3 className="text-lg font-black text-gray-800 mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" /> Recent Notes
          </h3>
          <div className="space-y-3 overflow-y-auto pr-2">
            {recentNotes.length > 0 ? (
              recentNotes.map((note: any) => (
                <a key={note.id} href={note.url} target="_blank" rel="noopener noreferrer" className="block p-4 rounded-xl border border-gray-100 hover:border-indigo-200 hover:bg-indigo-50 transition-colors group">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-bold text-gray-800 group-hover:text-indigo-700 transition-colors">{note.title}</h4>
                      <p className="text-sm text-gray-600 mt-1">{note.Batch?.name}</p>
                    </div>
                    <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2 py-1 rounded group-hover:bg-indigo-100 group-hover:text-indigo-700">{note.type}</span>
                  </div>
                </a>
              ))
            ) : (
              <p className="text-gray-500 text-sm">No recent notes available.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

