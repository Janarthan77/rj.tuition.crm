"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  CalendarCheck, 
  IndianRupee, 
  GraduationCap, 
  ClipboardList, 
  Download, 
  Filter, 
  Loader2,
  X
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

const tabs = [
  { id: 'student', label: 'Student Reports', icon: Users },
  { id: 'attendance', label: 'Attendance Reports', icon: CalendarCheck },
  { id: 'fees', label: 'Fee Reports', icon: IndianRupee },
  { id: 'teacher', label: 'Teacher Reports', icon: GraduationCap },
  { id: 'exam', label: 'Exam Reports', icon: ClipboardList },
];

const COLORS = ['#2563eb', '#ef4444'];

export default function ReportsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['admin', 'teacher', 'superadmin'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const [activeTab, setActiveTab] = useState('student');
  const [reportData, setReportData] = useState<any>(null);
  const [teachersList, setTeachersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState('month');

  const fetchReports = async () => {
    setLoading(true);
    try {
      const [reportsRes, teachersRes] = await Promise.all([
        fetch('/api/reports').then(r => r.json()),
        fetch('/api/users?role=teacher').then(r => r.json()).catch(() => ({ users: [] }))
      ]);

      setReportData(reportsRes);
      setTeachersList(teachersRes.users || []);
    } catch (err) {
      console.error('Error fetching reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleExportReport = () => {
    if (!reportData) return alert('No report data available to export.');

    const headers = ['Category', 'Metric / Title', 'Value'];
    const rows = [
      ['Student Reports', 'Total Active Students', reportData.students?.totalActive || 0],
      ['Student Reports', 'New Enrollments', reportData.students?.newEnrollments || 0],
      ['Student Reports', 'Dropouts', reportData.students?.dropouts || 0],
      ['Fee Reports', 'Total Collected (₹)', reportData.fees?.totalCollected || 0],
      ['Fee Reports', 'Total Pending (₹)', reportData.fees?.totalPending || 0],
      ['Fee Reports', 'Total Defaulters Count', reportData.fees?.defaulters?.length || 0],
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Tuition_CRM_Analytics_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const displayedTeachers = React.useMemo(() => {
    if (userRole === 'teacher') {
      return teachersList.filter((t: any) => t.id === session?.user?.id);
    }
    return teachersList;
  }, [teachersList, userRole, session?.user?.id]);

  const studentStats = reportData?.students || { totalActive: 0, newEnrollments: 0, dropouts: 0, trends: [] };
  const studentChartData = studentStats.trends || [];

  const attendanceTrends = reportData?.attendance?.trends || [];

  const feeStats = reportData?.fees || { totalCollected: 0, totalPending: 0, defaulters: [] };
  const feeChartData = [
    { name: 'Collected', value: feeStats.totalCollected || 0 },
    { name: 'Pending', value: feeStats.totalPending || 0 },
  ];
  const hasFeeData = (feeStats.totalCollected || 0) > 0 || (feeStats.totalPending || 0) > 0;

  const examsList = reportData?.exams || [];
  const examChartData = examsList.map((e: any) => ({
    name: e.title || 'Exam',
    value: Number(e.total_marks || 0)
  }));

  return (
    <div className="flex-1 w-full p-4 md:p-8 flex flex-col min-h-screen" style={{ background: "var(--background)" }}>
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Reports & Analytics</h1>
          <p className="text-slate-500 mt-1">Generate, visualize, and export real database performance reports.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsFilterModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-slate-200 text-slate-600 rounded-full hover:bg-white/10 transition-all text-xs font-bold shadow-sm"
          >
            <Filter className="w-4 h-4" /> Filter
          </button>
          <button 
            onClick={handleExportReport}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white rounded-full text-xs font-bold transition-all shadow-lg shadow-blue-500/25"
          >
            <Download className="w-4 h-4" /> Export Report
          </button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-8 flex-1">
        {/* Sidebar Navigation Tabs */}
        <div className="w-full xl:w-64 shrink-0">
          <nav className="flex flex-row xl:flex-col space-x-2 xl:space-x-0 xl:space-y-1.5 overflow-x-auto pb-2 xl:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 text-xs font-bold rounded-2xl transition-all whitespace-nowrap border ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-700 border-blue-100 shadow-sm'
                    : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-blue-700' : 'text-slate-500'}`} />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content View */}
        <div className="flex-1 min-h-[500px]">
          {loading ? (
            <div className="flex justify-center items-center h-64 text-slate-500 font-medium">
              <Loader2 className="w-6 h-6 animate-spin mr-2 text-indigo-500" /> Generating analytics from database...
            </div>
          ) : (
            <>
              {/* --- STUDENT REPORTS TAB --- */}
              {activeTab === 'student' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  <h3 className="text-xl font-extrabold text-slate-800">Student Enrollment Trends</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="p-6 border border-blue-500/25 rounded-3xl bg-blue-500/10">
                      <p className="text-xs font-extrabold text-blue-400 uppercase tracking-wider">Total Active Students</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">{studentStats.totalActive}</p>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="p-6 border border-amber-100 rounded-3xl bg-amber-50">
                      <p className="text-xs font-extrabold text-amber-700 uppercase tracking-wider">New Enrollments (This Month)</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">{studentStats.newEnrollments}</p>
                    </motion.div>
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="p-6 border border-rose-100 rounded-3xl bg-rose-50">
                      <p className="text-xs font-extrabold text-rose-600 uppercase tracking-wider">Dropouts / Inactive</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">{studentStats.dropouts}</p>
                    </motion.div>
                  </div>

                  {/* Chart */}
                  <div className="h-[360px] border border-slate-100 rounded-3xl p-6 shadow-slate-200 bg-white flex flex-col">
                    <h4 className="font-extrabold text-slate-800 text-sm mb-6">Monthly Student Signup Growth</h4>
                    {studentChartData.length === 0 ? (
                      <div className="flex-1 flex justify-center items-center text-xs text-slate-500 font-medium">
                        No enrollment records available in database.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="85%">
                        <BarChart data={studentChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dx={-10} allowDecimals={false} />
                          <Tooltip cursor={{fill: 'rgba(255,255,255,0.04)'}} contentStyle={{backgroundColor: '#1a2236', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', color: '#f1f5f9'}} />
                          <Bar dataKey="count" fill="#4f46e5" radius={[8, 8, 0, 0]} maxBarSize={48} name="Enrolled Students" />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  {/* Detailed Table */}
                  <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-slate-200 bg-white space-y-4 p-6">
                    <h4 className="font-extrabold text-slate-800 text-base">Student Roster & Enrollments</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-4">Student Name</th>
                            <th className="py-3.5 px-4">Class / Batch</th>
                            <th className="py-3.5 px-4">Admission Date</th>
                            <th className="py-3.5 px-4">Mobile</th>
                            <th className="py-3.5 px-4 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(!reportData?.students?.list || reportData.students.list.length === 0) ? (
                            <tr><td colSpan={5} className="text-center py-8 text-slate-400 text-xs">No student records found in database.</td></tr>
                          ) : (
                            reportData.students.list.map((s: any, idx: number) => (
                              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3.5 px-4 font-bold text-slate-800 text-xs">{s.name}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-600 font-medium">{s.class_name}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-500 font-mono">{s.admission_date}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-500">{s.mobile}</td>
                                <td className="py-3.5 px-4 text-right">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                    s.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'
                                  }`}>
                                    {s.isActive ? 'Active' : 'Inactive'}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --- ATTENDANCE REPORTS TAB --- */}
              {activeTab === 'attendance' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  <h3 className="text-xl font-extrabold text-slate-800">Attendance Overview & Trends</h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 border border-blue-100 rounded-3xl bg-blue-50">
                      <p className="text-xs font-extrabold text-blue-700 uppercase tracking-wider">Total Attendance Logs</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">{reportData?.attendance?.recordsCount || 0}</p>
                    </div>
                    <div className="p-6 border border-emerald-100 rounded-3xl bg-emerald-50">
                      <p className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">Average Attendance Rate</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">
                        {attendanceTrends.length > 0
                          ? Math.round(attendanceTrends.reduce((a: number, b: any) => a + b.rate, 0) / attendanceTrends.length)
                          : 0}%
                      </p>
                    </div>
                    <div className="p-6 border border-indigo-100 rounded-3xl bg-indigo-50">
                      <p className="text-xs font-extrabold text-indigo-700 uppercase tracking-wider">Total Marked Present</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">
                        {attendanceTrends.reduce((a: number, b: any) => a + (b.present || 0), 0)}
                      </p>
                    </div>
                  </div>

                  {/* Chart */}
                  <div className="h-[360px] border border-slate-100 rounded-3xl p-6 shadow-slate-200 bg-white flex flex-col">
                    <h4 className="font-extrabold text-slate-800 text-sm mb-6">Daily Student Attendance Rate (%)</h4>
                    {attendanceTrends.length === 0 ? (
                      <div className="flex-1 flex justify-center items-center text-xs text-slate-500 font-medium">
                        No attendance records marked in database yet.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="85%">
                        <LineChart data={attendanceTrends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dx={-10} domain={[0, 100]} />
                          <Tooltip cursor={{fill: 'rgba(255,255,255,0.04)'}} contentStyle={{backgroundColor: '#1a2236', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', color: '#f1f5f9'}} />
                          <Line type="monotone" dataKey="rate" stroke="#2563eb" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#111827'}} activeDot={{r: 6}} name="Attendance Rate %" />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  {/* Detailed Table */}
                  <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-slate-200 bg-white space-y-4 p-6">
                    <h4 className="font-extrabold text-slate-800 text-base">Recent Attendance Logs</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-4">Date</th>
                            <th className="py-3.5 px-4">Student Name</th>
                            <th className="py-3.5 px-4">Batch</th>
                            <th className="py-3.5 px-4 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(!reportData?.attendance?.recentRecords || reportData.attendance.recentRecords.length === 0) ? (
                            <tr><td colSpan={4} className="text-center py-8 text-slate-400 text-xs">No recent attendance records found.</td></tr>
                          ) : (
                            reportData.attendance.recentRecords.map((a: any, idx: number) => (
                              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3.5 px-4 text-xs font-mono text-slate-500">{a.date}</td>
                                <td className="py-3.5 px-4 font-bold text-slate-800 text-xs">{a.studentName}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-600 font-medium">{a.batchName}</td>
                                <td className="py-3.5 px-4 text-right">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                    a.status?.toLowerCase() === 'present' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'
                                  }`}>
                                    {a.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --- FEE REPORTS TAB --- */}
              {activeTab === 'fees' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  <h3 className="text-xl font-extrabold text-slate-800">Fee Collection & Dues Reports</h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 border border-emerald-100 rounded-3xl bg-emerald-50">
                      <p className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">Total Fees Collected</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">₹{Number(feeStats.totalCollected || 0).toLocaleString('en-IN')}</p>
                    </div>
                    <div className="p-6 border border-rose-100 rounded-3xl bg-rose-50">
                      <p className="text-xs font-extrabold text-rose-700 uppercase tracking-wider">Total Outstanding Dues</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">₹{Number(feeStats.totalPending || 0).toLocaleString('en-IN')}</p>
                    </div>
                    <div className="p-6 border border-amber-100 rounded-3xl bg-amber-50">
                      <p className="text-xs font-extrabold text-amber-700 uppercase tracking-wider">Total Fee Defaulters</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">{feeStats.defaulters?.length || 0}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="h-[360px] border border-slate-100 rounded-3xl p-6 flex flex-col items-center bg-white shadow-slate-200">
                      <h4 className="font-extrabold text-slate-800 text-sm mb-2 self-start">Fee Collection Breakdown</h4>
                      {!hasFeeData ? (
                        <div className="flex-1 flex justify-center items-center text-xs text-slate-500 font-medium">
                          No fee transactions recorded in database yet.
                        </div>
                      ) : (
                        <>
                          <ResponsiveContainer width="100%" height="75%">
                            <PieChart>
                              <Pie
                                data={feeChartData}
                                innerRadius={70}
                                outerRadius={100}
                                paddingAngle={5}
                                dataKey="value"
                                stroke="none"
                              >
                                {feeChartData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Pie>
                              <Tooltip contentStyle={{backgroundColor: '#1a2236', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', color: '#f1f5f9'}} />
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="flex gap-6 mt-2">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-blue-600"></div>
                              <span className="text-xs font-bold text-slate-600">Collected (₹{Number(feeStats.totalCollected || 0).toLocaleString('en-IN')})</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                              <span className="text-xs font-bold text-slate-600">Pending (₹{Number(feeStats.totalPending || 0).toLocaleString('en-IN')})</span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="border border-slate-100 rounded-3xl p-6 bg-white shadow-slate-200 overflow-hidden flex flex-col h-[360px]">
                      <h4 className="font-extrabold text-slate-800 text-sm mb-4">Students with Outstanding Dues</h4>
                      <div className="space-y-2.5 flex-1 overflow-y-auto pr-1">
                        {feeStats.defaulters?.length === 0 ? (
                          <div className="text-center py-12 text-slate-500 font-medium text-xs">
                            No students with outstanding dues! All fees paid up to date.
                          </div>
                        ) : (
                          feeStats.defaulters?.map((f: any, i: number) => (
                            <div key={i} className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-100 bg-white hover:border-rose-500/30 hover:bg-rose-50 transition-all">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center font-extrabold text-xs">
                                  {f.Student?.student_name?.[0] || 'S'}
                                </div>
                                <div>
                                  <p className="font-extrabold text-slate-800 text-xs">{f.Student?.student_name || 'Student'}</p>
                                  <p className="text-[11px] text-slate-500 font-medium">{f.Student?.class_name || 'Batch'}</p>
                                </div>
                              </div>
                              <p className="font-black text-rose-600 text-xs">₹{Number(f.due_amount).toLocaleString('en-IN')} due</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Detailed Table */}
                  <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-slate-200 bg-white space-y-4 p-6">
                    <h4 className="font-extrabold text-slate-800 text-base">All Fee Records & History</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-4">Receipt Ref</th>
                            <th className="py-3.5 px-4">Student Name</th>
                            <th className="py-3.5 px-4">Payment Date</th>
                            <th className="py-3.5 px-4">Paid Amount</th>
                            <th className="py-3.5 px-4">Due Amount</th>
                            <th className="py-3.5 px-4 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(!reportData?.fees?.allFees || reportData.fees.allFees.length === 0) ? (
                            <tr><td colSpan={6} className="text-center py-8 text-slate-400 text-xs">No fee records found in database.</td></tr>
                          ) : (
                            reportData.fees.allFees.map((f: any, idx: number) => (
                              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3.5 px-4 font-mono text-slate-500 text-xs">REC-{f.id.slice(-6).toUpperCase()}</td>
                                <td className="py-3.5 px-4 font-bold text-slate-800 text-xs">{f.Student?.student_name || 'Student'}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-500 font-mono">{f.payment_date ? f.payment_date.slice(0, 10) : 'Pending'}</td>
                                <td className="py-3.5 px-4 text-xs font-extrabold text-emerald-600">₹{Number(f.paid_amount || 0).toLocaleString('en-IN')}</td>
                                <td className="py-3.5 px-4 text-xs font-extrabold text-rose-600">₹{Number(f.due_amount || 0).toLocaleString('en-IN')}</td>
                                <td className="py-3.5 px-4 text-right">
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                    f.status?.toLowerCase() === 'paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'
                                  }`}>
                                    {f.status || 'Pending'}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --- TEACHER REPORTS TAB --- */}
              {activeTab === 'teacher' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  <h3 className="text-xl font-extrabold text-slate-800">Teacher Performance & Activity</h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 border border-blue-100 rounded-3xl bg-blue-50">
                      <p className="text-xs font-extrabold text-blue-700 uppercase tracking-wider">Total Active Teachers</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">{displayedTeachers.length}</p>
                    </div>
                    <div className="p-6 border border-indigo-100 rounded-3xl bg-indigo-50">
                      <p className="text-xs font-extrabold text-indigo-700 uppercase tracking-wider">Monthly Base Salary Roll</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">
                        ₹{displayedTeachers.reduce((sum: number, t: any) => sum + (Number(t.baseSalary) || 25000), 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="p-6 border border-purple-100 rounded-3xl bg-purple-50">
                      <p className="text-xs font-extrabold text-purple-700 uppercase tracking-wider">Salaries Paid This Month</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">
                        {reportData?.teachers ? reportData.teachers.filter((t: any) => t.salaryPaidThisMonth).length : 0} / {displayedTeachers.length}
                      </p>
                    </div>
                  </div>

                  <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-slate-200 bg-white space-y-4 p-6">
                    <h4 className="font-extrabold text-slate-800 text-base">Teacher Roster & Salary Status</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-4">Teacher Name</th>
                            <th className="py-3.5 px-4">Mobile</th>
                            <th className="py-3.5 px-4">Qualification</th>
                            <th className="py-3.5 px-4">Assigned Batches</th>
                            <th className="py-3.5 px-4">Base Salary</th>
                            <th className="py-3.5 px-4 text-right">Current Month Salary</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {displayedTeachers.length === 0 ? (
                            <tr><td colSpan={6} className="text-center py-8 text-slate-400 text-xs">No teacher records found in database.</td></tr>
                          ) : (
                            displayedTeachers.map((teacher, i) => {
                              const tReport = reportData?.teachers?.find((t: any) => t.id === teacher.id);
                              const isPaid = tReport?.salaryPaidThisMonth;
                              return (
                                <tr key={i} className="hover:bg-slate-50 transition-colors">
                                  <td className="py-3.5 px-4 font-bold text-slate-800 text-xs">{teacher.name}</td>
                                  <td className="py-3.5 px-4 text-xs text-slate-500 font-mono">{teacher.mobile || 'N/A'}</td>
                                  <td className="py-3.5 px-4 text-xs text-slate-500 font-medium">{teacher.qualification || 'Faculty'}</td>
                                  <td className="py-3.5 px-4 text-xs text-slate-600 font-bold">
                                    {teacher.Batches?.map((b: any) => b.name).join(', ') || 'N/A'}
                                  </td>
                                  <td className="py-3.5 px-4 text-xs font-extrabold text-slate-800">
                                    ₹{Number(teacher.baseSalary || 25000).toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-3.5 px-4 text-right">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                      isPaid ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'
                                    }`}>
                                      {isPaid ? '✓ Paid' : '⚠️ Pending'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --- EXAM REPORTS TAB --- */}
              {activeTab === 'exam' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  <h3 className="text-xl font-extrabold text-slate-800">Exam Results & Marks Overview</h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 border border-purple-100 rounded-3xl bg-purple-50">
                      <p className="text-xs font-extrabold text-purple-700 uppercase tracking-wider">Total Scheduled Exams</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">{examsList.length}</p>
                    </div>
                    <div className="p-6 border border-indigo-100 rounded-3xl bg-indigo-50">
                      <p className="text-xs font-extrabold text-indigo-700 uppercase tracking-wider">Subjects Covered</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">
                        {new Set(examsList.map((e: any) => e.Subject?.name).filter(Boolean)).size}
                      </p>
                    </div>
                  </div>

                  <div className="h-[360px] border border-slate-100 rounded-3xl p-6 shadow-slate-200 bg-white flex flex-col">
                    <h4 className="font-extrabold text-slate-800 text-sm mb-6">Maximum Marks by Scheduled Exam</h4>
                    {examChartData.length === 0 ? (
                      <div className="flex-1 flex justify-center items-center text-xs text-slate-500 font-medium">
                        No exam records found in database.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="85%">
                        <BarChart data={examChartData} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                          <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                          <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} width={140} />
                          <Tooltip cursor={{fill: 'rgba(255,255,255,0.04)'}} contentStyle={{backgroundColor: '#1a2236', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', color: '#f1f5f9'}} />
                          <Bar dataKey="value" fill="#8b5cf6" radius={[0, 8, 8, 0]} maxBarSize={32} name="Total Marks" />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  {/* Detailed Table */}
                  <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-slate-200 bg-white space-y-4 p-6">
                    <h4 className="font-extrabold text-slate-800 text-base">Scheduled Exams Breakdown</h4>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-4">Exam Title</th>
                            <th className="py-3.5 px-4">Subject</th>
                            <th className="py-3.5 px-4">Batch</th>
                            <th className="py-3.5 px-4">Exam Date</th>
                            <th className="py-3.5 px-4 text-right">Total Marks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {examsList.length === 0 ? (
                            <tr><td colSpan={5} className="text-center py-8 text-slate-400 text-xs">No scheduled exams found in database.</td></tr>
                          ) : (
                            examsList.map((exam: any, idx: number) => (
                              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3.5 px-4 font-bold text-slate-800 text-xs">{exam.title}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-600 font-medium">{exam.Subject?.name || 'General'}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-500 font-medium">{exam.Batch?.name || 'All Batches'}</td>
                                <td className="py-3.5 px-4 text-xs text-slate-500 font-mono">{exam.test_date ? exam.test_date.slice(0, 10) : 'N/A'}</td>
                                <td className="py-3.5 px-4 text-right font-black text-indigo-600 text-xs">{exam.total_marks || 100} Marks</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Filter Modal */}
      <AnimatePresence>
        {isFilterModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsFilterModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-2xl z-50 shadow-2xl border border-slate-100 overflow-hidden"
            >
              <div className="flex justify-between items-center p-6 bg-slate-50 border-b border-slate-100">
                <h2 className="text-xl font-extrabold text-slate-800">Filter Reports</h2>
                <button 
                  onClick={() => setIsFilterModalOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Date Range</label>
                  <select 
                    value={selectedDateRange}
                    onChange={(e) => setSelectedDateRange(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-sm bg-white"
                  >
                    <option value="month">This Month</option>
                    <option value="quarter">Last 3 Months</option>
                    <option value="year">This Year</option>
                  </select>
                </div>
              </div>

              <div className="p-6 bg-slate-50 flex justify-end gap-3 border-t border-slate-100">
                <button 
                  onClick={() => setIsFilterModalOpen(false)}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 text-xs"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
