"use client";

import { useState, useEffect } from 'react';
import { Users, CalendarCheck, IndianRupee, GraduationCap, ClipboardList, Download, Filter } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { api } from '@/lib/api';

const tabs = [
  { id: 'student', label: 'Student Reports', icon: Users },
  { id: 'attendance', label: 'Attendance Reports', icon: CalendarCheck },
  { id: 'fees', label: 'Fee Reports', icon: IndianRupee },
  { id: 'teacher', label: 'Teacher Reports', icon: GraduationCap },
  { id: 'exam', label: 'Exam Reports', icon: ClipboardList },
];

const COLORS = ['#3b82f6', '#f43f5e'];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('student');

  const [students, setStudents] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [studRes, feeRes, teachRes, examRes] = await Promise.all([
          api.getStudents().catch(() => ({ users: [] })),
          api.getFees().catch(() => ({ fees: [] })),
          api.getTeachers().catch(() => ({ users: [] })),
          api.getExams().catch(() => ({ exams: [] })),
        ]);
        setStudents(studRes.users || studRes || []);
        setFees(feeRes.fees || feeRes || []);
        setTeachers(teachRes.users || teachRes || []);
        setExams(examRes.exams || examRes || []);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Aggregations
  // Students by month
  const studentsByMonth = students.reduce((acc: any, student: any) => {
    if (!student.createdAt && !student.admission_date) return acc;
    const date = new Date(student.admission_date || student.createdAt);
    const month = date.toLocaleString('default', { month: 'short' });
    acc[month] = (acc[month] || 0) + 1;
    return acc;
  }, {});
  const studentChartData = Object.keys(studentsByMonth).map(month => ({
    name: month,
    value: studentsByMonth[month],
  }));

  // Fees Data
  let collected = 0;
  let pending = 0;
  fees.forEach(fee => {
    collected += fee.paid_amount || 0;
    pending += fee.due_amount || 0;
  });
  const feeChartData = [
    { name: 'Collected', value: collected },
    { name: 'Pending', value: pending },
  ];

  // Exams Data
  const examsData = exams.slice(0, 5).map(e => ({
    name: e.title || 'Exam',
    value: e.total_marks || 100,
  }));

  // Dummy Fallbacks if empty
  const fallbackBar = [{ name: 'N/A', value: 0 }];
  const fallbackPie = [{ name: 'Collected', value: 0 }, { name: 'Pending', value: 0 }];

  return (
    <div className="bg-white flex-1 w-full p-6 md:p-8 flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Reports & Analytics</h1>
          <p className="text-gray-500 mt-2">Generate and download comprehensive performance reports.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium">
            <Filter className="w-4 h-4" /> Filter
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
            <Download className="w-4 h-4" /> Export Report
          </button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-8 flex-1">
        {/* Sidebar Tabs */}
        <div className="w-full xl:w-64 shrink-0">
          <nav className="flex flex-row xl:flex-col space-x-2 xl:space-x-0 xl:space-y-1 overflow-x-auto pb-2 xl:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-600 shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'}`} />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-[500px]">
          {loading ? (
             <div className="flex justify-center items-center h-full text-gray-500">Loading reports data...</div>
          ) : (
            <>
          {activeTab === 'student' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Student Enrollment Trends</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-5 border border-gray-100 rounded-2xl bg-blue-50/50">
                  <p className="text-sm font-medium text-blue-600">Total Active Students</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{students.length}</p>
                </div>
                <div className="p-5 border border-gray-100 rounded-2xl bg-orange-50/50">
                  <p className="text-sm font-medium text-orange-600">New Enrollments</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{studentChartData.length > 0 ? studentChartData[studentChartData.length - 1].value : 0}</p>
                </div>
                <div className="p-5 border border-gray-100 rounded-2xl bg-rose-50/50">
                  <p className="text-sm font-medium text-rose-600">Dropouts</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">0</p>
                </div>
              </div>
              <div className="h-[400px] border border-gray-100 rounded-2xl p-6">
                <h4 className="font-semibold text-gray-700 mb-6">Monthly Enrollments</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={studentChartData.length ? studentChartData : fallbackBar}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} dx={-10} />
                    <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Attendance Overview</h3>
              <div className="h-[400px] border border-gray-100 rounded-2xl p-6">
                <h4 className="font-semibold text-gray-700 mb-6">Daily Attendance Rate</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={fallbackBar}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} dx={-10} />
                    <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'fees' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Fee Collection Reports</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-[350px] border border-gray-100 rounded-2xl p-6 flex flex-col items-center">
                  <h4 className="font-semibold text-gray-700 mb-2 self-start">Collection Status</h4>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={feeChartData[0].value > 0 || feeChartData[1].value > 0 ? feeChartData : fallbackPie}
                        innerRadius={80}
                        outerRadius={110}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {feeChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex gap-6 mt-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                      <span className="text-sm font-medium text-gray-600">Collected (₹{collected})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                      <span className="text-sm font-medium text-gray-600">Pending (₹{pending})</span>
                    </div>
                  </div>
                </div>
                <div className="border border-gray-100 rounded-2xl p-6 overflow-hidden">
                  <h4 className="font-semibold text-gray-700 mb-4">Recent Defaulters</h4>
                  <div className="space-y-2 h-[230px] overflow-y-auto custom-scrollbar pr-2">
                    {fees.filter(f => f.due_amount > 0).map((f, i) => (
                      <div key={i} className="flex items-center justify-between p-3 rounded-xl border border-gray-50 hover:border-rose-100 hover:bg-rose-50/30 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 font-medium">{f.Student?.student_name?.[0] || 'S'}</div>
                          <div>
                            <p className="font-medium text-gray-800">{f.Student?.student_name || 'Student'}</p>
                            <p className="text-xs text-gray-500">{f.Student?.class_name || 'Batch'}</p>
                          </div>
                        </div>
                        <p className="font-semibold text-rose-500">₹{f.due_amount}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'teacher' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Teacher Performance</h3>
              <div className="border border-gray-100 rounded-2xl overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Teacher Name</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {teachers.map((teacher, i) => (
                      <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-800">{teacher.name}</td>
                        <td className="px-6 py-4 text-left">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${teacher.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{teacher.isActive ? 'Active' : 'Inactive'}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'exam' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Exam Results Overview</h3>
              <div className="h-[400px] border border-gray-100 rounded-2xl p-6">
                <h4 className="font-semibold text-gray-700 mb-6">Average Scores by Subject</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={examsData.length ? examsData : fallbackBar} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} width={100} />
                    <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <Bar dataKey="value" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
          </>
          )}
        </div>
      </div>
    </div>
  );
}
