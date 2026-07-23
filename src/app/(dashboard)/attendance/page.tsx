"use client";

import React, { useState } from 'react';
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
  X
} from 'lucide-react';

import { api } from '@/lib/api';

export default function AttendancePage() {
  const [activeTab, setActiveTab] = useState('students');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<any>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().split('T')[0];

  React.useEffect(() => {
    const fetchAttendance = async () => {
      try {
        setLoading(true);
        const [attRes, batchRes] = await Promise.all([
          api.getAttendance(),
          api.getBatches().catch(() => ({ batches: [] })),
        ]);
        setAttendanceRecords(attRes.attendance || []);
        setBatches(batchRes.batches || []);
      } catch (err) {
        console.error("Failed to fetch attendance", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAttendance();
  }, []);

  const openEditModal = (person: any) => {
    setSelectedPerson(person);
    setIsEditModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'present': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      case 'absent': return 'text-rose-600 bg-rose-50 border-rose-200';
      case 'late': return 'text-amber-600 bg-amber-50 border-amber-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const renderAttendanceTable = (people: any[], type: 'student' | 'teacher') => (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50/50">
        <div className="flex gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder={`Search ${type}s...`} 
              className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 w-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
            />
          </div>
          {type === 'student' && (
            <select className="px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white text-slate-700 font-medium">
              <option value="">All Batches</option>
              {batches.map((b: any) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}
        </div>
        <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl text-sm font-medium transition-colors shadow-sm flex items-center gap-2">
          <Save className="w-4 h-4" /> Save Attendance
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400 text-sm bg-white">
              <th className="py-4 px-6 font-medium">Name</th>
              <th className="py-4 px-6 font-medium">{type === 'student' ? 'Roll No / Batch' : 'Subject'}</th>
              <th className="py-4 px-6 font-medium text-center">Status</th>
              <th className="py-4 px-6 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading ? (
              <tr><td colSpan={4} className="text-center py-8">Loading...</td></tr>
            ) : people.length === 0 ? (
              <tr><td colSpan={4} className="text-center py-8 text-slate-500">No records found.</td></tr>
            ) : people.map((person, i) => {
              const name = person.Student?.student_name || 'Unknown';
              const detail = person.Student?.class_name || 'N/A';
              const statusValue = person.status?.toLowerCase() || 'absent';
              return (
              <motion.tr 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={person.id} 
                className="hover:bg-slate-50/50 transition-colors group bg-white"
              >
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                      {name.charAt(0)}
                    </div>
                    <span className="font-bold text-slate-700">{name}</span>
                  </div>
                </td>
                <td className="py-4 px-6 text-slate-500 text-sm font-medium">
                  {detail}
                </td>
                <td className="py-4 px-6">
                  <div className="flex items-center justify-center gap-2">
                    {['present', 'absent', 'late'].map((statusOption) => (
                      <button
                        key={statusOption}
                        className={`p-2 rounded-lg border transition-all ${
                          statusValue === statusOption 
                            ? getStatusColor(statusOption) 
                            : 'border-slate-200 text-slate-400 hover:bg-slate-50'
                        }`}
                        title={`Mark ${statusOption}`}
                      >
                        {statusOption === 'present' && <CheckCircle2 className="w-5 h-5" />}
                        {statusOption === 'absent' && <XCircle className="w-5 h-5" />}
                        {statusOption === 'late' && <Clock className="w-5 h-5" />}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="py-4 px-6 text-right">
                  <button 
                    onClick={() => openEditModal(person)}
                    className="text-slate-400 hover:text-indigo-600 flex items-center gap-1 text-sm font-medium ml-auto px-3 py-1.5 rounded-lg hover:bg-indigo-50 transition-colors"
                  >
                    <History className="w-4 h-4" /> Edit / Log
                  </button>
                </td>
              </motion.tr>
            )})}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Attendance Tracking</h1>
          <p className="text-slate-500 mt-1">Manage daily attendance for students and staff.</p>
        </div>
        
        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <CalendarIcon className="w-5 h-5 text-indigo-500 ml-2" />
          <input 
            type="date" 
            defaultValue={today}
            className="border-none focus:ring-0 text-slate-700 font-bold bg-transparent outline-none cursor-pointer"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {[
          { id: 'students', label: 'Student Attendance', icon: GraduationCap },
          { id: 'reports', label: 'Attendance Reports', icon: FileBarChart }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === tab.id 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                : 'bg-white text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 shadow-sm'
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
            {renderAttendanceTable(attendanceRecords, 'student')}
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
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <Filter className="w-5 h-5 text-indigo-500" /> Report Filters
                </h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Report Type</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-600">
                      <option>Monthly Overview</option>
                      <option>Defaulters List (&lt; 75%)</option>
                      <option>Custom Date Range</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Target Group</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-600">
                      <option>All Students</option>
                      <option>Grade 10 Only</option>
                      <option>Teachers</option>
                    </select>
                  </div>
                  <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition-colors shadow-md mt-4">
                    Generate Report
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-3xl p-8 border border-slate-100 shadow-sm flex flex-col justify-center items-center relative overflow-hidden h-96">
              <div className="absolute inset-0 bg-slate-50/50"></div>
              <div className="relative z-10 text-center">
                <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-600">
                  <FileBarChart className="w-10 h-10" />
                </div>
                <h2 className="text-xl font-bold text-slate-800 mb-2">Monthly Overview Ready</h2>
                <p className="text-slate-500 mb-6 max-w-sm mx-auto">The attendance report for October 2026 has been generated successfully and is ready for download.</p>
                <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-md shadow-emerald-200 flex items-center gap-2 mx-auto">
                  <Download className="w-5 h-5" /> Download CSV
                </button>
              </div>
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
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">Edit Attendance</h2>
                  <p className="text-slate-500 text-sm mt-1">{selectedPerson?.Student?.student_name} • {selectedPerson?.date}</p>
                </div>
                <button 
                  onClick={() => setIsEditModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors bg-white shadow-sm"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto flex-1">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3 mb-8">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-amber-800 text-sm mb-1">Manual Override</h4>
                    <p className="text-amber-700 text-sm">You are about to manually edit an attendance record. This action requires a valid reason and will be logged for administrative review.</p>
                  </div>
                </div>

                <div className="space-y-5 mb-8">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-3">Change Status To:</label>
                    <div className="flex gap-4">
                      {['Present', 'Absent', 'Late'].map(status => (
                        <label key={status} className="flex-1">
                          <input type="radio" name="status" className="peer sr-only" defaultChecked={status.toLowerCase() === selectedPerson?.status} />
                          <div className={`text-center py-3 rounded-xl border-2 cursor-pointer font-bold transition-all ${
                            status === 'Present' ? 'peer-checked:border-emerald-500 peer-checked:bg-emerald-50 peer-checked:text-emerald-700 text-slate-400 border-slate-200' :
                            status === 'Absent' ? 'peer-checked:border-rose-500 peer-checked:bg-rose-50 peer-checked:text-rose-700 text-slate-400 border-slate-200' :
                            'peer-checked:border-amber-500 peer-checked:bg-amber-50 peer-checked:text-amber-700 text-slate-400 border-slate-200'
                          }`}>
                            {status}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">Reason for Change (Required)</label>
                    <textarea 
                      rows={3} 
                      placeholder="Explain why this record is being modified..." 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none bg-slate-50"
                    ></textarea>
                  </div>
                  <div className="flex justify-end">
                    <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-colors shadow-md">
                      Confirm Change
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-t border-slate-100 pt-6">
                    <History className="w-5 h-5 text-indigo-500" /> Audit Log History
                  </h3>
                  <div className="space-y-4">
                    {(selectedPerson?.AuditLogs || []).map((log: any) => (
                      <div key={log.id} className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-slate-700 text-sm">User {log.changedBy}</span>
                          <span className="text-xs text-slate-400 font-medium">{new Date(log.changedAt).toLocaleString()}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-800 mb-1">Changed status from {log.oldStatus} to {log.newStatus}</p>
                        <p className="text-sm text-slate-500 italic">" {log.reason} "</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
