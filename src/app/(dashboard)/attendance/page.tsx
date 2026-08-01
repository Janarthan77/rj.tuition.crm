"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  GraduationCap, 
  Calendar as CalendarIcon, 
  FileBarChart, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  History,
  AlertCircle,
  Download,
  Filter,
  Save,
  X,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Edit,
  Palmtree
} from 'lucide-react';

import { api } from '@/lib/api';

export default function AttendancePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['admin', 'teacher', 'parent', 'student', 'superadmin'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [activeTab, setActiveTab] = useState('students');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<any>(null);
  
  const [students, setStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [allTimeAttendance, setAllTimeAttendance] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [markedStatus, setMarkedStatus] = useState<Record<string, string>>({});
  
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Edit / Override Modal state
  const [overrideStatus, setOverrideStatus] = useState('present');
  const [overrideReason, setOverrideReason] = useState('');
  const [updatingOverride, setUpdatingOverride] = useState(false);

  // Report Filter States
  const [reportType, setReportType] = useState<'overview' | 'defaulters' | 'custom'>('overview');
  const [reportTargetBatch, setReportTargetBatch] = useState('');
  const [customStartDate, setCustomStartDate] = useState(todayStr);
  const [customEndDate, setCustomEndDate] = useState(todayStr);

  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      const [studentRes, batchRes, attRes, allAttRes, holidayRes] = await Promise.all([
        api.getStudents().catch(() => ({ users: [] })),
        api.getBatches().catch(() => ({ batches: [] })),
        api.getAttendance(`date=${selectedDate}`).catch(() => ({ attendance: [] })),
        api.getAttendance().catch(() => ({ attendance: [] })),
        api.getHolidays().catch(() => ({ holidays: [] }))
      ]);

      const loadedStudents = studentRes.users || [];
      const loadedBatches = batchRes.batches || [];
      const loadedAttendance = attRes.attendance || [];
      const loadedAllAttendance = allAttRes.attendance || [];
      const loadedHolidays = holidayRes.holidays || [];

      setStudents(loadedStudents);
      setBatches(loadedBatches);
      setAttendanceRecords(loadedAttendance);
      setAllTimeAttendance(loadedAllAttendance);
      setHolidays(loadedHolidays);

      // Pre-fill markedStatus map
      const statusMap: Record<string, string> = {};
      
      // Default existing saved attendance first
      loadedAttendance.forEach((att: any) => {
        if (att.student_id) {
          statusMap[att.student_id] = att.status.toLowerCase();
        }
      });

      // Default un-marked students to 'present'
      loadedStudents.forEach((st: any) => {
        const sId = st.studentProfile?.id || st.id;
        if (!statusMap[sId]) {
          statusMap[sId] = 'present';
        }
      });

      setMarkedStatus(statusMap);
    } catch (err) {
      console.error("Failed to fetch attendance data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceData();
  }, [selectedDate]);

  const handleStatusChange = (studentId: string, status: string) => {
    setMarkedStatus(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleMarkAllPresent = () => {
    const updated = { ...markedStatus };
    filteredStudents.forEach(st => {
      const sId = st.studentProfile?.id || st.id;
      updated[sId] = 'present';
    });
    setMarkedStatus(updated);
  };

  const handleSaveAttendance = async () => {
    if (filteredStudents.length === 0) return alert('No students available to mark attendance.');

    setSaving(true);
    setSaveSuccessMsg(null);
    try {
      const payload = filteredStudents.map(st => {
        const sId = st.studentProfile?.id || st.id;
        const currentBatch = st.studentProfile?.Batches?.[0]?.id || st.Batches?.[0]?.id || null;
        return {
          date: selectedDate,
          student_id: sId,
          status: (markedStatus[sId] || 'present').toLowerCase(),
          batchId: selectedBatchId || currentBatch
        };
      });

      await api.markAttendance(payload);
      setSaveSuccessMsg(`Attendance saved successfully for ${selectedDate}!`);
      setTimeout(() => setSaveSuccessMsg(null), 4000);
      fetchAttendanceData();
    } catch (err: any) {
      alert(err.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (person: any) => {
    setSelectedPerson(person);
    setOverrideStatus(person.status?.toLowerCase() || 'present');
    setOverrideReason('');
    setIsEditModalOpen(true);
  };

  const handleConfirmOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideReason.trim()) return alert('Please enter a reason for this change.');

    setUpdatingOverride(true);
    try {
      await api.editAttendance({
        id: selectedPerson.id,
        status: overrideStatus,
        reason: overrideReason.trim()
      });
      setIsEditModalOpen(false);
      fetchAttendanceData();
    } catch (err: any) {
      alert(err.message || 'Failed to update attendance record');
    } finally {
      setUpdatingOverride(false);
    }
  };

  // Defaulters calculation (< 75%)
  const calculateDefaulters = () => {
    return students
      .filter(st => {
        if (!reportTargetBatch) return true;
        const sBatches = st.studentProfile?.Batches || st.Batches || [];
        return sBatches.some((b: any) => b.id === reportTargetBatch);
      })
      .map(st => {
        const sId = st.studentProfile?.id || st.id;
        const studentRecords = allTimeAttendance.filter(r => r.student_id === sId);
        const totalSessions = studentRecords.length;
        const presentCount = studentRecords.filter(r => r.status?.toLowerCase() === 'present' || r.status?.toLowerCase() === 'late').length;
        const percentage = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 100;
        
        return {
          id: sId,
          name: st.name || st.studentProfile?.student_name || 'Student',
          className: st.studentProfile?.class_name || st.Batches?.[0]?.name || 'Standard 10',
          totalSessions,
          presentCount,
          percentage
        };
      })
      .filter(st => st.percentage < 75 || st.totalSessions === 0);
  };

  const defaultersList = calculateDefaulters();

  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = `Attendance_Report_${selectedDate}.csv`;

    if (reportType === 'defaulters') {
      filename = `Defaulters_List_75_Percent_${selectedDate}.csv`;
      headers = ['Student Name', 'Class / Batch', 'Total Sessions', 'Present Count', 'Attendance Percentage'];
      rows = defaultersList.map(d => [
        `"${d.name}"`,
        `"${d.className}"`,
        `"${d.totalSessions}"`,
        `"${d.presentCount}"`,
        `"${d.percentage}%"`
      ]);
    } else if (reportType === 'custom') {
      filename = `Custom_Attendance_Report_${customStartDate}_to_${customEndDate}.csv`;
      headers = ['Student Name', 'Date', 'Status', 'Class/Batch'];
      const filtered = allTimeAttendance.filter(rec => rec.date >= customStartDate && rec.date <= customEndDate);
      rows = filtered.map(rec => [
        `"${rec.Student?.student_name || 'N/A'}"`,
        `"${rec.date}"`,
        `"${rec.status}"`,
        `"${rec.Student?.class_name || 'N/A'}"`
      ]);
    } else {
      headers = ['Student Name', 'Date', 'Status', 'Class/Batch'];
      rows = attendanceRecords.map(rec => [
        `"${rec.Student?.student_name || 'N/A'}"`,
        `"${rec.date}"`,
        `"${rec.status}"`,
        `"${rec.Student?.class_name || 'N/A'}"`
      ]);
    }

    if (rows.length === 0) {
      rows.push(['No data available for the selected filter criteria']);
    }

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusColor = (status: string) => {
    switch(status.toLowerCase()) {
      case 'present': return 'text-emerald-700 bg-emerald-50 border-emerald-200 ring-2 ring-emerald-500/20 hover:bg-emerald-100';
      case 'absent': return 'text-rose-600 bg-rose-50 border-rose-200 ring-2 ring-rose-500/20 hover:bg-rose-100';
      case 'late': return 'text-amber-700 bg-amber-50 border-amber-200 ring-2 ring-amber-500/20 hover:bg-amber-100';
      default: return 'text-slate-400 bg-white border-slate-200';
    }
  };

  // Filter students by selectedBatchId and searchTerm
  const filteredStudents = students.filter(st => {
    if (userRole === 'student') {
      const studentUserId = session?.user?.id;
      const isSelf = st.id === studentUserId || st.userId === studentUserId || st.studentProfile?.userId === studentUserId || st.studentProfile?.id === studentUserId;
      if (!isSelf) return false;
    }
    const studentName = st.name || st.studentProfile?.student_name || '';
    const matchesSearch = studentName.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (!selectedBatchId) return matchesSearch;

    const studentBatches = st.studentProfile?.Batches || st.Batches || [];
    const inBatch = studentBatches.some((b: any) => b.id === selectedBatchId);
    return matchesSearch && inBatch;
  });

  return (
    <div className="p-8 h-full min-h-screen" style={{ background: 'var(--background)' }}>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Attendance Tracking</h1>
          <p className="text-slate-500 mt-1">Manage daily attendance for students and staff.</p>
        </div>
        
        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <CalendarIcon className="w-5 h-5 text-blue-600 ml-2" />
          <input 
            type="date" 
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border-none focus:ring-0 text-slate-800 font-bold bg-transparent outline-none cursor-pointer text-sm"
          />
        </div>
      </div>

      {/* Declared Holiday Notice Banner */}
      {(() => {
        const activeHoliday = holidays.find((h: any) => h.date === selectedDate);
        if (!activeHoliday) return null;
        return (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-amber-800 font-bold text-sm shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                <Palmtree className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h4 className="font-extrabold text-amber-900 text-sm">Declared Center Holiday: {activeHoliday.name}</h4>
                <p className="text-xs text-amber-700 font-medium">This date ({activeHoliday.date}) is a declared tuition holiday. No classes are scheduled.</p>
              </div>
            </div>
            <span className="bg-amber-200/80 text-amber-900 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider shrink-0">
              Center Holiday
            </span>
          </div>
        );
      })()}


      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-slate-100 overflow-x-auto custom-scrollbar shrink-0 whitespace-nowrap">
        {[
          { id: 'students', label: 'Student Attendance', icon: GraduationCap },
          { id: 'reports', label: 'Attendance Reports', icon: FileBarChart }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 sm:px-6 py-3 text-xs sm:text-sm font-bold transition-all border-b-2 whitespace-nowrap shrink-0 ${
              activeTab === tab.id 
                ? 'border-blue-600 text-blue-600 bg-blue-50/30' 
                : 'bg-white text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* STUDENTS TAB */}
        {activeTab === 'students' && (
          <motion.div 
            key="students"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50">
                <div className="flex flex-col sm:flex-row flex-wrap gap-3 w-full md:w-auto flex-1">
                  <div className="relative flex-1 w-full md:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input 
                      type="text" 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search students..." 
                      className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 w-full text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white text-slate-800 placeholder:text-slate-400 shadow-sm"
                    />
                  </div>
                  <select 
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white text-slate-800 font-medium shadow-sm w-full sm:w-auto"
                  >
                    <option value="">All Batches</option>
                    {batches.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
                  {['admin', 'teacher', 'superadmin'].includes(userRole || '') && (
                    <>
                      <button 
                        type="button"
                        onClick={handleMarkAllPresent}
                        className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors bg-white shadow-sm flex items-center gap-1.5"
                      >
                        Mark All Present
                      </button>
                      <button 
                        onClick={handleSaveAttendance}
                        disabled={saving}
                        className="w-full sm:w-auto justify-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors shadow-md shadow-blue-500/25 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Attendance
                      </button>
                    </>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="text-center py-12 text-slate-500 font-medium">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />Loading attendance...
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="text-center py-12 text-slate-500 font-medium px-4">
                  No students found for this filter.
                </div>
              ) : (
                <>
                  {/* MOBILE CARDS VIEW (< md) */}
                  <div className="block md:hidden divide-y divide-slate-100">
                    {filteredStudents.map((student, i) => {
                      const sId = student.studentProfile?.id || student.id;
                      const name = student.name || 'Unknown Student';
                      const className = student.studentProfile?.class_name || student.Batches?.[0]?.name || 'Standard 10';
                      const currentStatus = markedStatus[sId] || 'present';
                      const existingRecord = attendanceRecords.find((r: any) => r.student_id === sId);
                      const canEdit = ['admin', 'teacher', 'superadmin'].includes(userRole || '');

                      return (
                        <div key={sId || i} className="p-4 space-y-3 hover:bg-blue-50/20 transition-colors">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0">
                                {name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-extrabold text-slate-800 text-sm block">{name}</span>
                                <span className="text-xs text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded border border-slate-200 inline-block mt-0.5">{className}</span>
                              </div>
                            </div>
                            {canEdit && existingRecord && (
                              <button 
                                type="button"
                                onClick={() => openEditModal(existingRecord)}
                                className="text-blue-600 bg-blue-50 hover:bg-blue-100 p-2 rounded-xl text-xs font-bold transition-colors border border-blue-200"
                                title="Edit / Log"
                              >
                                <History className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {/* Attendance Status Buttons */}
                          {canEdit ? (
                            <div className="grid grid-cols-3 gap-2 pt-1">
                              {[
                                { id: 'present', label: 'Present', short: 'P', icon: CheckCircle2 },
                                { id: 'absent', label: 'Absent', short: 'A', icon: XCircle },
                                { id: 'late', label: 'Late', short: 'L', icon: Clock }
                              ].map((option) => (
                                <button
                                  key={option.id}
                                  type="button"
                                  onClick={() => handleStatusChange(sId, option.id)}
                                  className={`py-2 px-2 rounded-xl border transition-all flex items-center justify-center gap-1.5 font-extrabold text-xs ${
                                    currentStatus === option.id 
                                      ? getStatusColor(option.id) 
                                      : 'border-slate-200 text-slate-400 bg-white hover:bg-slate-50'
                                  }`}
                                >
                                  <option.icon className="w-3.5 h-3.5" />
                                  <span>{option.label}</span>
                                </button>
                              ))}
                            </div>
                          ) : (
                            <div className="pt-1">
                              <span className={`px-4 py-2 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 capitalize ${getStatusColor(currentStatus)}`}>
                                {currentStatus === 'present' && <CheckCircle2 className="w-4 h-4" />}
                                {currentStatus === 'absent' && <XCircle className="w-4 h-4" />}
                                {currentStatus === 'late' && <Clock className="w-4 h-4" />}
                                <span className="capitalize">{currentStatus}</span>
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* DESKTOP TABLE VIEW (>= md) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 uppercase text-xs bg-slate-50">
                          <th className="py-4 px-6 font-extrabold tracking-wider">Name</th>
                          <th className="py-4 px-6 font-extrabold tracking-wider">Roll No / Batch</th>
                          <th className="py-4 px-6 font-extrabold tracking-wider text-center">Status</th>
                          <th className="py-4 px-6 font-extrabold tracking-wider text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {filteredStudents.map((student, i) => {
                          const sId = student.studentProfile?.id || student.id;
                          const name = student.name || 'Unknown Student';
                          const className = student.studentProfile?.class_name || student.Batches?.[0]?.name || 'Standard 10';
                          const currentStatus = markedStatus[sId] || 'present';
                          const existingRecord = attendanceRecords.find((r: any) => r.student_id === sId);
                          const canEdit = ['admin', 'teacher', 'superadmin'].includes(userRole || '');

                          return (
                            <motion.tr 
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: Math.min(i * 0.03, 0.3) }}
                              key={sId} 
                              className="hover:bg-blue-50/40 transition-colors group bg-white border-b border-slate-50"
                            >
                              <td className="py-4 px-6">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shadow-sm">
                                    {name.charAt(0).toUpperCase()}
                                  </div>
                                  <div>
                                    <span className="font-bold text-slate-800 text-sm block">{name}</span>
                                    <span className="text-xs text-slate-500 font-medium">{student.mobile || student.email || 'Student'}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-6 text-slate-600 text-sm font-medium">
                                <span className="bg-slate-50 px-3 py-1 rounded-lg text-slate-600 border border-slate-200 text-xs font-bold shadow-sm">
                                  {className}
                                </span>
                              </td>
                              <td className="py-4 px-6">
                                {!canEdit ? (
                                  <div className="flex justify-center">
                                    <span className={`px-4 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 capitalize ${getStatusColor(currentStatus)}`}>
                                      {currentStatus === 'present' && <CheckCircle2 className="w-4 h-4" />}
                                      {currentStatus === 'absent' && <XCircle className="w-4 h-4" />}
                                      {currentStatus === 'late' && <Clock className="w-4 h-4" />}
                                      <span className="capitalize">{currentStatus}</span>
                                    </span>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-center gap-2">
                                    {[
                                      { id: 'present', label: 'Present', icon: CheckCircle2 },
                                      { id: 'absent', label: 'Absent', icon: XCircle },
                                      { id: 'late', label: 'Late', icon: Clock }
                                    ].map((option) => (
                                      <button
                                        key={option.id}
                                        type="button"
                                        onClick={() => handleStatusChange(sId, option.id)}
                                        className={`p-2.5 rounded-xl border transition-all flex items-center gap-1.5 font-bold text-xs ${
                                          currentStatus === option.id 
                                            ? getStatusColor(option.id) 
                                            : 'border-slate-200 text-slate-400 bg-white hover:bg-slate-50 hover:text-slate-600'
                                        }`}
                                        title={`Mark ${option.label}`}
                                      >
                                        <option.icon className="w-4 h-4" />
                                        <span className="capitalize">{option.label}</span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="py-4 px-6 text-right">
                                {canEdit && existingRecord ? (
                                  <button 
                                    type="button"
                                    onClick={() => openEditModal(existingRecord)}
                                    className="text-blue-600 bg-blue-50 hover:bg-blue-100 flex items-center gap-1 text-xs font-bold ml-auto px-3 py-1.5 rounded-lg transition-colors border border-blue-200"
                                  >
                                    <History className="w-3.5 h-3.5" /> Edit / Log
                                  </button>
                                ) : (
                                  <span className="text-slate-400 text-xs font-medium italic">
                                    {!canEdit ? 'Read-only' : 'Pending save'}
                                  </span>
                                )}
                              </td>
                            </motion.tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}

        {/* REPORTS TAB */}
        {activeTab === 'reports' && (
          <motion.div 
            key="reports"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Filter Form Controls */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <Filter className="w-5 h-5 text-blue-600" /> Report Filters
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Report Type</label>
                    <select 
                      value={reportType}
                      onChange={(e) => setReportType(e.target.value as any)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-bold text-sm shadow-sm"
                    >
                      <option value="overview">Daily / Monthly Overview</option>
                      <option value="defaulters">Defaulters List (&lt; 75%)</option>
                      <option value="custom">Custom Date Range</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-2">Target Group</label>
                    <select 
                      value={reportTargetBatch}
                      onChange={(e) => setReportTargetBatch(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-bold text-sm shadow-sm"
                    >
                      <option value="">All Students</option>
                      {batches.map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  {reportType === 'custom' && (
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">Start Date</label>
                        <input 
                          type="date" 
                          value={customStartDate}
                          onChange={(e) => setCustomStartDate(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-bold text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">End Date</label>
                        <input 
                          type="date" 
                          value={customEndDate}
                          onChange={(e) => setCustomEndDate(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800 font-bold text-xs shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                        />
                      </div>
                    </div>
                  )}

                  <button 
                    onClick={handleExportCSV}
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white py-3 rounded-xl font-bold transition-all shadow-md shadow-blue-500/25 mt-4 flex items-center justify-center gap-2 text-sm"
                  >
                    <Download className="w-4 h-4" /> Export CSV Report
                  </button>
                </div>
              </div>
            </div>

            {/* Filtered Report Output Panel */}
            <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col justify-between relative overflow-hidden min-h-[400px]">
              {reportType === 'defaulters' ? (
                <div className="w-full">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-rose-500" /> Defaulters List (&lt; 75% Attendance)
                      </h3>
                      <p className="text-slate-500 text-xs mt-1">Students needing attendance intervention across all sessions.</p>
                    </div>
                    <button 
                      onClick={handleExportCSV}
                      className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2 rounded-xl font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" /> CSV Export
                    </button>
                  </div>

                  <div className="overflow-x-auto max-h-[320px]">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 text-xs bg-slate-50">
                          <th className="py-3 px-4 font-extrabold uppercase tracking-wider">Student Name</th>
                          <th className="py-3 px-4 font-extrabold uppercase tracking-wider">Batch / Class</th>
                          <th className="py-3 px-4 font-extrabold uppercase tracking-wider text-center">Attended / Total</th>
                          <th className="py-3 px-4 font-extrabold uppercase tracking-wider text-right">Attendance %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {defaultersList.length === 0 ? (
                          <tr><td colSpan={4} className="text-center py-10 text-slate-500 text-xs">No students with &lt;75% attendance found. Great job!</td></tr>
                        ) : (
                          defaultersList.map(defaulter => (
                            <tr key={defaulter.id} className="hover:bg-blue-50/40 transition-colors">
                              <td className="py-3 px-4 font-bold text-slate-800 text-sm">{defaulter.name}</td>
                              <td className="py-3 px-4 text-slate-600 text-xs font-medium">{defaulter.className}</td>
                              <td className="py-3 px-4 text-center font-bold text-slate-600 text-xs">{defaulter.presentCount} / {defaulter.totalSessions}</td>
                              <td className="py-3 px-4 text-right">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-extrabold bg-rose-50 text-rose-600 border border-rose-200">
                                  {defaulter.percentage}%
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="w-full flex flex-col justify-center items-center h-full my-auto text-center py-8">
                  <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-blue-600 shadow-sm border border-blue-100">
                    <FileBarChart className="w-10 h-10" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">
                    {reportType === 'custom' ? `Custom Range (${customStartDate} to ${customEndDate})` : `Attendance Overview (${selectedDate})`}
                  </h2>
                  <p className="text-slate-500 mb-6 max-w-sm mx-auto text-sm">
                    {reportType === 'custom'
                      ? `Filter applied from ${customStartDate} to ${customEndDate}.`
                      : `The attendance report for ${selectedDate} has been calculated and is ready for export.`
                    }
                  </p>
                  <button 
                    onClick={handleExportCSV}
                    className="bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 px-6 py-3 rounded-xl font-bold transition-colors shadow-sm flex items-center gap-2 mx-auto text-sm"
                  >
                    <Download className="w-5 h-5" /> Download CSV Report
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit & Audit Log Modal */}
      <AnimatePresence>
        {isEditModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsEditModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white rounded-3xl z-50 shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]"
            >
              <form onSubmit={handleConfirmOverride} className="flex flex-col h-full">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Edit Attendance Record</h2>
                    <p className="text-slate-500 text-sm mt-1">{selectedPerson?.Student?.student_name} • {selectedPerson?.date}</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors bg-transparent shadow-sm"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 space-y-6 bg-slate-50/20">
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 shadow-sm">
                    <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-amber-700 text-sm mb-1">Manual Override</h4>
                      <p className="text-amber-700 text-xs leading-relaxed">You are about to manually edit an attendance record. This action requires a valid reason and will be logged into the audit log for administrative review.</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3">Change Status To:</label>
                    <div className="flex gap-4">
                      {['present', 'absent', 'late'].map(statusOption => (
                        <label key={statusOption} className="flex-1">
                          <input 
                            type="radio" 
                            name="overrideStatus" 
                            value={statusOption}
                            checked={overrideStatus === statusOption}
                            onChange={() => setOverrideStatus(statusOption)}
                            className="peer sr-only" 
                          />
                          <div className={`text-center py-3 rounded-xl border cursor-pointer font-bold capitalize text-sm transition-all shadow-sm ${
                            overrideStatus === statusOption && statusOption === 'present' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' :
                            overrideStatus === statusOption && statusOption === 'absent' ? 'border-rose-200 bg-rose-50 text-rose-600' :
                            overrideStatus === statusOption && statusOption === 'late' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                            'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}>
                            {statusOption}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Reason for Change (Required)</label>
                    <textarea 
                      rows={3} 
                      required
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="Explain why this record is being modified..." 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all resize-none bg-white text-slate-800 text-sm placeholder:text-slate-400 shadow-sm"
                    ></textarea>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-t border-slate-100 pt-6">
                      <History className="w-5 h-5 text-blue-600" /> Audit Log History
                    </h3>
                    <div className="space-y-3">
                      {(selectedPerson?.AuditLogs || []).length === 0 ? (
                        <p className="text-xs text-slate-500 italic">No previous modifications logged for this record.</p>
                      ) : (
                        (selectedPerson?.AuditLogs || []).map((log: any) => (
                          <div key={log.id} className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
                            <div className="flex justify-between items-start mb-1.5">
                              <span className="font-bold text-slate-700 text-xs">User ID: {log.changedBy}</span>
                              <span className="text-[11px] text-slate-500 font-medium">{new Date(log.changedAt).toLocaleString()}</span>
                            </div>
                            <p className="text-xs font-bold text-slate-800 mb-1">Changed status from <span className="capitalize text-slate-500">{log.oldStatus}</span> to <span className="capitalize text-blue-600">{log.newStatus}</span></p>
                            <p className="text-xs text-slate-500 italic">"{log.reason}"</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition-colors text-sm shadow-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={updatingOverride}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold transition-colors shadow-md shadow-blue-500/25 text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {updatingOverride ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Confirm Change
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
