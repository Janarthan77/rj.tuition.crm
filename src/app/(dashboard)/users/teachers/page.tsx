"use client";

import React, { useState } from 'react';
import RoleGate from '@/components/RoleGate';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  UsersRound, 
  Search, 
  Plus, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Eye,
  BookOpen,
  CalendarDays,
  DollarSign,
  TrendingUp,
  X,
  Phone,
  Mail,
  GraduationCap,
  Award,
  Download,
  CheckCircle2
} from 'lucide-react';

import { api } from '@/lib/api';

export default function TeacherManagementPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'view'>('add');
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const fetchTeachers = async () => {
      try {
        setLoading(true);
        const res = await api.getTeachers();
        const teacherUsers = (res.users || []).filter((u: any) => u.role === 'teacher');
        setTeachers(teacherUsers);
      } catch (err) {
        console.error("Failed to fetch teachers", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTeachers();
  }, []);

  const openTeacherModal = (mode: 'add' | 'view', teacher: any = null) => {
    setModalMode(mode);
    setSelectedTeacher(teacher);
    setIsEditMode(mode === 'add');
    setActiveTab('profile');
    setIsModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    if (status === 'Active') return 'bg-emerald-50 text-emerald-600 border-emerald-200';
    if (status === 'On Leave') return 'bg-amber-50 text-amber-600 border-amber-200';
    return 'bg-slate-50 text-slate-600 border-slate-200';
  };

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Teacher Management</h1>
          <p className="text-slate-500 mt-1">Manage teaching staff, subjects, batches, and payroll.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search teachers..." 
              className="pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-64 shadow-sm"
            />
          </div>
          <RoleGate permission="teachers:create">
            <button 
              onClick={() => openTeacherModal('add')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-200 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Teacher
            </button>
          </RoleGate>
        </div>
      </div>

      {/* Teachers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-8">Loading...</div>
        ) : teachers.length === 0 ? (
          <div className="col-span-full text-center py-8 text-slate-500">No teachers found.</div>
        ) : teachers.map((teacher, i) => (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            key={teacher.id}
            className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all group relative overflow-hidden"
          >
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-full -mr-4 -mt-4 opacity-50 group-hover:scale-110 transition-transform"></div>
            
            <div className="flex justify-between items-start mb-4 relative z-10">
              <span className={`text-xs font-bold px-3 py-1 rounded-full border ${getStatusBadge(teacher.isActive ? 'Active' : 'On Leave')}`}>
                {teacher.isActive ? 'Active' : 'On Leave'}
              </span>
              <button className="text-slate-400 hover:text-indigo-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <MoreVertical className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex flex-col items-center mb-6 relative z-10">
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-100 to-blue-50 text-indigo-700 flex items-center justify-center font-bold text-2xl shadow-inner mb-3 border-4 border-white">
                {teacher.name?.charAt(0) || 'U'}
              </div>
              <h3 className="font-bold text-slate-800 text-lg text-center">{teacher.name}</h3>
              <p className="text-slate-500 text-sm font-medium">{teacher.id}</p>
            </div>

            <div className="space-y-3 mb-6 relative z-10 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-3 text-slate-600 text-sm">
                <BookOpen className="w-4 h-4 text-indigo-500" />
                <span className="font-medium">N/A</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600 text-sm">
                <CalendarDays className="w-4 h-4 text-emerald-500" />
                <span className="font-medium">N/A</span>
              </div>
              <div className="flex items-center gap-3 text-slate-600 text-sm">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{teacher.mobile || 'No Phone'}</span>
              </div>
            </div>

            <div className="pt-2 relative z-10 flex gap-2">
              <button 
                onClick={() => openTeacherModal('view', teacher)}
                className="flex-1 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 text-slate-600 py-2 rounded-xl text-sm font-bold transition-colors flex justify-center items-center gap-2 shadow-sm"
              >
                <Eye className="w-4 h-4" /> View Profile
              </button>
              <button 
                onClick={() => { openTeacherModal('view', teacher); setIsEditMode(true); }}
                className="w-10 bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 flex items-center justify-center rounded-xl transition-colors"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Teacher Profile / Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, x: '100%' }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-3xl bg-slate-50 z-50 shadow-2xl flex flex-col"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-200 bg-white flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-2xl shadow-inner border border-indigo-200">
                    {selectedTeacher ? selectedTeacher.name.charAt(0) : <UsersRound className="w-8 h-8" />}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">
                      {modalMode === 'add' ? 'New Teacher Registration' : selectedTeacher?.name}
                    </h2>
                    <p className="text-slate-500 font-medium">{modalMode === 'add' ? 'Fill out the details below' : selectedTeacher?.id}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {modalMode === 'view' && !isEditMode && (
                    <button 
                      onClick={() => setIsEditMode(true)}
                      className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-full transition-colors flex items-center gap-2 px-4 font-medium text-sm border border-indigo-100"
                    >
                      <Edit2 className="w-4 h-4" /> Edit Profile
                    </button>
                  )}
                  <RoleGate permission="teachers:delete">
                    {modalMode === 'view' && isEditMode && (
                      <button 
                        className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-full transition-colors flex items-center gap-2 px-4 font-medium text-sm border border-rose-100"
                      >
                        <Trash2 className="w-4 h-4" /> Delete Profile
                      </button>
                    )}
                  </RoleGate>
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex border-b border-slate-200 bg-white px-6 overflow-x-auto custom-scrollbar shrink-0">
                {[
                  { id: 'profile', label: 'Profile Info', icon: UsersRound },
                  { id: 'academics', label: 'Subjects & Batches', icon: BookOpen },
                  { id: 'salary', label: 'Salary Management', icon: DollarSign },
                  { id: 'performance', label: 'Performance Report', icon: TrendingUp }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-5 py-4 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                      activeTab === tab.id 
                        ? 'border-indigo-600 text-indigo-600' 
                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <tab.icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Modal Body */}
              <div className="p-6 flex-1 overflow-y-auto">
                <AnimatePresence mode="wait">
                  {/* PROFILE TAB */}
                  {activeTab === 'profile' && (
                    <motion.div key="profile" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Personal Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
                            <input disabled={!isEditMode} type="text" defaultValue={selectedTeacher?.name} placeholder="e.g. Dr. Alan Grant" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Qualification</label>
                            <input disabled={!isEditMode} type="text" defaultValue="Ph.D Biology" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all text-slate-600" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Residential Address</label>
                          <textarea disabled={!isEditMode} rows={2} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all resize-none"></textarea>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Phone Number</label>
                            <input disabled={!isEditMode} type="text" defaultValue={selectedTeacher?.phone} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Email Address</label>
                            <input disabled={!isEditMode} type="email" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* ACADEMICS (SUBJECTS & BATCHES) TAB */}
                  {activeTab === 'academics' && (
                    <motion.div key="academics" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      {/* Subjects */}
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4 flex items-center justify-between">
                          <span>Assigned Subjects</span>
                          {isEditMode && <button className="text-indigo-600 text-sm hover:underline">Manage</button>}
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          <span className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-bold border border-indigo-100 flex items-center gap-2">
                            <BookOpen className="w-4 h-4"/> Biology
                          </span>
                          <span className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-bold border border-indigo-100 flex items-center gap-2">
                            <BookOpen className="w-4 h-4"/> Environmental Science
                          </span>
                          {isEditMode && (
                            <button className="px-4 py-2 border-2 border-dashed border-slate-200 text-slate-400 hover:text-indigo-500 hover:border-indigo-300 hover:bg-indigo-50 rounded-lg text-sm font-bold transition-colors flex items-center gap-1">
                              <Plus className="w-4 h-4"/> Add Subject
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Batches */}
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4 flex items-center justify-between">
                          <span>Assigned Batches ({selectedTeacher?.batches || 0})</span>
                          {isEditMode && <button className="text-indigo-600 text-sm hover:underline">Assign New Batch</button>}
                        </h3>
                        <div className="space-y-3">
                          {[
                            { name: 'Grade 10 - Alpha', time: 'Mon, Wed, Fri • 4:00 PM' },
                            { name: 'Grade 11 - Science', time: 'Tue, Thu • 5:30 PM' },
                            { name: 'Crash Course 2026', time: 'Daily • 6:00 PM' },
                          ].map((b, i) => (
                            <div key={i} className="flex justify-between items-center p-4 bg-slate-50 border border-slate-100 rounded-xl hover:border-indigo-100 transition-colors">
                              <div>
                                <h4 className="font-bold text-slate-700">{b.name}</h4>
                                <p className="text-xs text-slate-500 flex items-center gap-1 mt-1"><CalendarDays className="w-3 h-3"/> {b.time}</p>
                              </div>
                              <div className="flex gap-2">
                                <button className="text-indigo-600 text-sm font-bold hover:underline">View Batch</button>
                                {isEditMode && <button className="text-rose-500 text-sm font-bold hover:underline ml-2">Remove</button>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* SALARY TAB */}
                  {activeTab === 'salary' && (
                    <motion.div key="salary" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 rounded-3xl text-white shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-bl-full -mr-10 -mt-10"></div>
                        <p className="text-slate-400 font-medium mb-1">Current Monthly Salary</p>
                        <h2 className="text-4xl font-black mb-6">$4,250.00</h2>
                        
                        <div className="grid grid-cols-2 gap-4 border-t border-slate-700 pt-4">
                          <div>
                            <p className="text-slate-400 text-sm">Basic Pay</p>
                            <p className="font-bold text-lg">$3,800</p>
                          </div>
                          <div>
                            <p className="text-slate-400 text-sm">Allowances</p>
                            <p className="font-bold text-lg text-emerald-400">+$450</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Salary Actions</h3>
                        {isEditMode ? (
                          <div className="space-y-4">
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Update Base Salary</label>
                              <div className="relative">
                                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                <input type="number" defaultValue={3800} className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all" />
                              </div>
                            </div>
                            <button className="bg-slate-800 hover:bg-slate-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-md">
                              Save Salary Configuration
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <button className="w-full flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><Download className="w-5 h-5"/></div>
                                <div className="text-left">
                                  <h4 className="font-bold text-slate-700">Generate Salary Slip</h4>
                                  <p className="text-xs text-slate-500">Download slip for current month</p>
                                </div>
                              </div>
                            </button>
                            <button className="w-full flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg"><CheckCircle2 className="w-5 h-5"/></div>
                                <div className="text-left">
                                  <h4 className="font-bold text-slate-700">Mark Paid</h4>
                                  <p className="text-xs text-slate-500">Record payment for Oct 2026</p>
                                </div>
                              </div>
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {/* PERFORMANCE TAB */}
                  {activeTab === 'performance' && (
                    <motion.div key="performance" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-2">
                            <Award className="w-6 h-6" />
                          </div>
                          <p className="text-sm text-slate-500 font-medium">Student Rating</p>
                          <h3 className="text-2xl font-black text-slate-800">4.8 <span className="text-sm text-slate-400 font-normal">/ 5.0</span></h3>
                        </div>
                        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto mb-2">
                            <CheckCircle2 className="w-6 h-6" />
                          </div>
                          <p className="text-sm text-slate-500 font-medium">Attendance</p>
                          <h3 className="text-2xl font-black text-slate-800">98%</h3>
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Recent Feedback</h3>
                        <div className="space-y-4">
                          {[
                            { text: "Great explanations in Biology class. Very helpful.", date: "Oct 5, 2026" },
                            { text: "Always on time and manages the batch perfectly.", date: "Sep 28, 2026" }
                          ].map((f, i) => (
                            <div key={i} className="bg-slate-50 p-4 rounded-xl border border-slate-100 relative">
                              <div className="absolute top-4 left-0 w-1 h-10 bg-indigo-500 rounded-r-md"></div>
                              <p className="text-slate-700 italic text-sm pl-2">"{f.text}"</p>
                              <p className="text-xs text-slate-400 text-right mt-2">{f.date}</p>
                            </div>
                          ))}
                        </div>
                        <button className="w-full mt-4 border border-slate-200 text-slate-600 hover:bg-slate-50 py-2.5 rounded-xl text-sm font-bold transition-colors">
                          Download Full Report
                        </button>
                      </div>
                    </motion.div>
                  )}

                </AnimatePresence>
              </div>

              {/* Modal Footer */}
              {isEditMode && (
                <div className="p-6 border-t border-slate-200 bg-white flex justify-end gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] relative z-10">
                  <button 
                    onClick={() => {
                      if(modalMode === 'view') setIsEditMode(false);
                      else setIsModalOpen(false);
                    }}
                    className="px-5 py-2.5 rounded-xl text-slate-600 font-medium hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-colors shadow-md shadow-indigo-200 flex items-center gap-2">
                    {modalMode === 'add' ? 'Create Teacher Profile' : 'Save Changes'}
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
