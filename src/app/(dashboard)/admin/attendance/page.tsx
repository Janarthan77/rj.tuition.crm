'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Loader2, CheckCircle2, XCircle, Search, Calendar } from 'lucide-react';
import Cookies from 'js-cookie';
import { api } from '@/lib/api';

export default function AttendancePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['admin', 'superadmin'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [students, setStudents] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    api.getStudents()
      .then(res => setStudents((res.users || []).filter((u: any) => u.role === 'student')))
      .catch(console.error)
      .finally(() => setLoadingData(false));
  }, []);

  const markAttendance = async (studentId: string, status: string) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api.markAttendance({
        date,
        student_id: studentId,
        status
      });
      
      setSuccessMsg(`Attendance marked as ${status} for student.`);
      
      // Auto dismiss success message
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-[#f9fafb] min-h-[calc(100vh-72px)] space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-2xl font-bold tracking-tight text-gray-800">Daily Attendance</h2>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Calendar className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input 
                type="date" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <span className="text-sm text-gray-500 font-medium">Select Date</span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search students..." 
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 text-red-600 border border-red-100 rounded-lg text-sm">
            {errorMsg}
          </div>
        )}
        
        {successMsg && (
          <div className="mb-4 p-3 bg-green-50 text-green-600 border border-green-100 rounded-lg text-sm">
            {successMsg}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Student Name</th>
                <th className="pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Batch/Class</th>
                <th className="pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Quick Mark</th>
              </tr>
            </thead>
            <tbody>
              {loadingData ? (
                <tr><td colSpan={3} className="py-4 text-center">Loading...</td></tr>
              ) : students.map((student) => (
                <tr key={student.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="py-4">
                    <div className="font-semibold text-gray-800 text-sm">{student.name}</div>
                  </td>
                  <td className="py-4">
                    <span className="px-2.5 py-1 bg-gray-100 text-gray-600 text-xs rounded-md font-medium">N/A</span>
                  </td>
                  <td className="py-4">
                    <div className="flex justify-end gap-2">
                      <button 
                        onClick={() => markAttendance(student.id, 'Present')}
                        disabled={loading}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-600 hover:bg-green-100 border border-green-200 rounded-lg text-xs font-medium transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Present
                      </button>
                      <button 
                        onClick={() => markAttendance(student.id, 'Absent')}
                        disabled={loading}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 rounded-lg text-xs font-medium transition-colors"
                      >
                        <XCircle className="w-4 h-4" /> Absent
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
