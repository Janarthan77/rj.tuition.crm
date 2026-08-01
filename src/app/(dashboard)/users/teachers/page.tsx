"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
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
  CheckCircle2,
  Loader2,
  Lock,
  Check,
  Users
} from 'lucide-react';

import { api } from '@/lib/api';

export default function TeacherManagementPage() {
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

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'view'>('add');
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedTeacher, setSelectedTeacher] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const [teachers, setTeachers] = useState<any[]>([]);
  const [allSubjects, setAllSubjects] = useState<any[]>([]);
  const [allBatches, setAllBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile Form State
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('Teacher@123');
  const [qualificationInput, setQualificationInput] = useState('M.Sc / B.Ed');
  const [addressInput, setAddressInput] = useState('');

  // Subjects & Batches Form State
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);

  // Salary Form State
  const [baseSalaryInput, setBaseSalaryInput] = useState('25000');
  const [allowanceInput, setAllowanceInput] = useState('2000');
  const [paymentMode, setPaymentMode] = useState('Bank Transfer');

  // Performance Form State
  const [performanceNotesInput, setPerformanceNotesInput] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [teacherRes, subjectRes, batchRes] = await Promise.all([
        api.getTeachers(),
        api.getSubjects().catch(() => ({ subjects: [] })),
        api.getBatches().catch(() => ({ batches: [] }))
      ]);
      const teacherUsers = (teacherRes.users || []).filter((u: any) => u.role === 'teacher');
      setTeachers(teacherUsers);
      setAllSubjects(subjectRes.subjects || []);
      setAllBatches(batchRes.batches || []);
    } catch (err) {
      console.error("Failed to fetch teacher data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const openTeacherModal = (mode: 'add' | 'view', teacher: any = null) => {
    setModalMode(mode);
    setSelectedTeacher(teacher);
    setIsEditMode(mode === 'add');
    setActiveTab('profile');

    if (mode === 'add') {
      setNameInput('');
      setEmailInput('');
      setMobileInput('');
      setPasswordInput('Teacher@123');
      setQualificationInput('M.Sc / B.Ed');
      setAddressInput('');
      setSelectedSubjectIds(allSubjects.length > 0 ? [allSubjects[0].id] : []);
      setSelectedBatchIds([]);
      setBaseSalaryInput('25000');
      setAllowanceInput('2000');
      setPaymentMode('Bank Transfer');
      setPerformanceNotesInput('Teacher meets curriculum standards with strong academic performance.');
    } else if (teacher) {
      setNameInput(teacher.name || '');
      setEmailInput(teacher.email || '');
      setMobileInput(teacher.mobile || '');
      setQualificationInput(teacher.qualification || 'M.Sc / B.Ed');
      setAddressInput(teacher.address || '');
      setSelectedSubjectIds([]);
      setSelectedBatchIds(teacher.Batches?.map((b: any) => b.id) || []);
      setBaseSalaryInput(teacher.baseSalary !== undefined && teacher.baseSalary !== null ? String(teacher.baseSalary) : '25000');
      setAllowanceInput(teacher.allowance !== undefined && teacher.allowance !== null ? String(teacher.allowance) : '2000');
      setPaymentMode(teacher.paymentMode || 'Bank Transfer');
      setPerformanceNotesInput(teacher.performanceNotes || 'Teacher meets curriculum standards with strong academic performance.');
    }

    setIsModalOpen(true);
  };

  const toggleSubjectSelect = (id: string) => {
    if (!isEditMode) return;
    setSelectedSubjectIds(prev =>
      prev.includes(id) ? prev.filter(sId => sId !== id) : [...prev, id]
    );
  };

  const toggleBatchSelect = (id: string) => {
    if (!isEditMode) return;
    setSelectedBatchIds(prev =>
      prev.includes(id) ? prev.filter(bId => bId !== id) : [...prev, id]
    );
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !emailInput.trim() || !mobileInput.trim()) {
      return alert('Please fill in Full Name, Email Address, and Phone Number.');
    }

    setSubmitting(true);
    try {
      const teacherPayload = {
        name: nameInput,
        email: emailInput,
        mobile: mobileInput,
        qualification: qualificationInput,
        address: addressInput,
        baseSalary: parseFloat(baseSalaryInput) || 25000,
        allowance: parseFloat(allowanceInput) || 2000,
        paymentMode: paymentMode,
        performanceNotes: performanceNotesInput,
        batchIds: selectedBatchIds,
      };

      if (modalMode === 'add') {
        await api.createUser({
          ...teacherPayload,
          password: passwordInput || 'Teacher@123',
          role: 'teacher',
          plan: 'Pro Plan'
        });
      } else if (selectedTeacher?.id) {
        await api.updateUser(selectedTeacher.id, teacherPayload);
      }

      setIsModalOpen(false);
      fetchInitialData();
    } catch (err: any) {
      alert(err.message || 'Failed to save teacher profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacher = async () => {
    if (!selectedTeacher?.id) return;
    if (!confirm(`Are you sure you want to delete teacher ${selectedTeacher.name}?`)) return;

    setDeleting(true);
    try {
      await api.deleteUser(selectedTeacher.id);
      setIsModalOpen(false);
      fetchInitialData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete teacher');
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'Active') return 'bg-emerald-50 text-emerald-600 border-emerald-200';
    if (status === 'On Leave') return 'bg-amber-50 text-amber-600 border-amber-200';
    return 'bg-slate-50 text-slate-600 border-slate-200';
  };

  const filteredTeachers = teachers.filter(t =>
    t.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.mobile?.includes(searchTerm)
  );

  return (
    <div className="p-4 md:p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">Teacher Management</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Manage teaching staff, subjects, batches, and payroll.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search teachers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-full shadow-sm text-slate-800"
            />
          </div>
          <RoleGate permission="teachers:create">
            <button
              onClick={() => openTeacherModal('add')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-200 flex items-center justify-center gap-2 shrink-0"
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
          <div className="col-span-full text-center py-8 text-slate-500">Loading teachers...</div>
        ) : filteredTeachers.length === 0 ? (
          <div className="col-span-full text-center py-8 text-slate-500">No teachers found.</div>
        ) : filteredTeachers.map((teacher, i) => (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            key={teacher.id}
            className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all group relative overflow-hidden"
          >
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
                {teacher.name?.charAt(0) || 'T'}
              </div>
              <h3 className="font-bold text-slate-800 text-lg text-center">{teacher.name}</h3>
              <p className="text-slate-500 text-sm font-medium">{teacher.email}</p>
            </div>

            <div className="space-y-3 mb-6 relative z-10 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-3 text-slate-600 text-sm">
                <BookOpen className="w-4 h-4 text-indigo-500" />
                <span className="font-medium">{teacher.qualification || 'Faculty Member'}</span>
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

      {/* Teacher Profile / Registration Modal */}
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
              <form onSubmit={handleSaveTeacher} className="flex flex-col h-full">
                {/* Modal Header */}
                <div className="p-4 sm:p-6 border-b border-slate-200 bg-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="absolute top-4 right-4 sm:static p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors order-first sm:order-last"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="flex items-center gap-3 sm:gap-4 pr-8 sm:pr-0">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xl sm:text-2xl shadow-inner border border-indigo-200 shrink-0">
                      {selectedTeacher && modalMode === 'view' ? selectedTeacher.name.charAt(0) : <UsersRound className="w-6 h-6 sm:w-7 sm:h-7" />}
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-2xl font-extrabold text-slate-800 tracking-tight">
                        {modalMode === 'add' ? 'New Teacher Registration' : selectedTeacher?.name}
                      </h2>
                      <p className="text-slate-500 text-xs sm:text-sm font-medium">{modalMode === 'add' ? 'Fill out the details below' : selectedTeacher?.email}</p>
                    </div>
                  </div>

                  {modalMode === 'view' && (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      {!isEditMode && (
                        <button
                          type="button"
                          onClick={() => setIsEditMode(true)}
                          className="flex-1 sm:flex-initial px-3.5 py-1.5 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors flex items-center justify-center gap-1.5 font-bold text-xs border border-indigo-100"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleDeleteTeacher}
                        disabled={deleting}
                        className="flex-1 sm:flex-initial px-3.5 py-1.5 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors flex items-center justify-center gap-1.5 font-bold text-xs border border-rose-100 disabled:opacity-50"
                      >
                        {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />} Delete
                      </button>
                    </div>
                  )}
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
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2 px-5 py-4 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id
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
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
                              <input
                                disabled={!isEditMode}
                                type="text"
                                required
                                value={nameInput}
                                onChange={(e) => setNameInput(e.target.value)}
                                placeholder="e.g. Dr. Alan Grant"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Qualification</label>
                              <input
                                disabled={!isEditMode}
                                type="text"
                                value={qualificationInput}
                                onChange={(e) => setQualificationInput(e.target.value)}
                                placeholder="e.g. Ph.D Biology"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Residential Address</label>
                            <textarea
                              disabled={!isEditMode}
                              rows={2}
                              value={addressInput}
                              onChange={(e) => setAddressInput(e.target.value)}
                              placeholder="Address details..."
                              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all resize-none text-slate-800"
                            ></textarea>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Phone Number</label>
                              <input
                                disabled={!isEditMode}
                                type="text"
                                required
                                value={mobileInput}
                                onChange={(e) => setMobileInput(e.target.value)}
                                placeholder="+91 9876543210"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Email Address</label>
                              <input
                                disabled={!isEditMode}
                                type="email"
                                required
                                value={emailInput}
                                onChange={(e) => setEmailInput(e.target.value)}
                                placeholder="teacher@tuition.com"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                          </div>

                          {modalMode === 'add' && (
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Password</label>
                              <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                <input
                                  type="text"
                                  required
                                  value={passwordInput}
                                  onChange={(e) => setPasswordInput(e.target.value)}
                                  placeholder="Default password"
                                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {/* ACADEMICS (SUBJECTS & BATCHES) TAB */}
                    {activeTab === 'academics' && (
                      <motion.div key="academics" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                        {/* Subjects Assignment */}
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                          <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Assigned Subjects</h3>
                          <div className="flex flex-wrap gap-3">
                            {allSubjects.length === 0 ? (
                              <span className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-sm font-bold border border-indigo-100 flex items-center gap-2">
                                <BookOpen className="w-4 h-4" /> Mathematics / Science
                              </span>
                            ) : allSubjects.map((subject) => {
                              const isSelected = selectedSubjectIds.includes(subject.id);
                              return (
                                <button
                                  key={subject.id}
                                  type="button"
                                  onClick={() => toggleSubjectSelect(subject.id)}
                                  className={`px-4 py-2.5 rounded-xl text-sm font-bold border transition-all flex items-center gap-2 cursor-pointer ${isSelected
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 shadow-sm'
                                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                  {isSelected ? <Check className="w-4 h-4 text-indigo-600" /> : <BookOpen className="w-4 h-4 text-slate-400" />}
                                  {subject.name}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Batches Assignment */}
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                          <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Assigned Batches</h3>
                          <div className="space-y-3">
                            {allBatches.length === 0 ? (
                              <p className="text-slate-400 text-sm">No active batches created yet.</p>
                            ) : allBatches.map((batch) => {
                              const isSelected = selectedBatchIds.includes(batch.id);
                              return (
                                <div
                                  key={batch.id}
                                  onClick={() => toggleBatchSelect(batch.id)}
                                  className={`flex justify-between items-center p-4 rounded-xl border transition-all cursor-pointer ${isSelected ? 'bg-indigo-50/70 border-indigo-200 shadow-sm' : 'bg-slate-50 border-slate-100 hover:bg-slate-100'
                                    }`}
                                >
                                  <div>
                                    <h4 className="font-bold text-slate-700">{batch.name}</h4>
                                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                                      <CalendarDays className="w-3 h-3" /> {batch.timings} • {batch.Subject?.name || 'Subject'}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                                      {isSelected ? 'Assigned' : 'Select'}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* SALARY TAB */}
                    {activeTab === 'salary' && (
                      <motion.div key="salary" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                        <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl border border-slate-800 relative overflow-hidden">
                          <p className="text-slate-300 font-bold text-xs uppercase tracking-wider mb-1">Monthly Base Salary</p>
                          <h2 className="text-4xl font-black mb-6 tracking-tight text-white" style={{ color: '#ffffff' }}>₹{(parseFloat(baseSalaryInput) || 25000).toLocaleString('en-IN')}.00</h2>

                          <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-4">
                            <div>
                              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Base Salary</p>
                              <p className="font-extrabold text-lg text-white">₹{(parseFloat(baseSalaryInput) || 25000).toLocaleString('en-IN')}</p>
                            </div>
                            <div>
                              <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Allowances</p>
                              <p className="font-extrabold text-lg text-emerald-400">+₹{(parseFloat(allowanceInput) || 2000).toLocaleString('en-IN')}</p>
                            </div>
                          </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                          <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Configure Salary Details</h3>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Base Salary (₹)</label>
                              <input
                                disabled={!isEditMode}
                                type="number"
                                value={baseSalaryInput}
                                onChange={(e) => setBaseSalaryInput(e.target.value)}
                                placeholder="25000"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Allowances (₹)</label>
                              <input
                                disabled={!isEditMode}
                                type="number"
                                value={allowanceInput}
                                onChange={(e) => setAllowanceInput(e.target.value)}
                                placeholder="2000"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Payment Mode</label>
                            <select
                              disabled={!isEditMode}
                              value={paymentMode}
                              onChange={(e) => setPaymentMode(e.target.value)}
                              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                            >
                              <option value="Bank Transfer">Bank Transfer</option>
                              <option value="Cash">Cash</option>
                              <option value="Cheque">Cheque</option>
                            </select>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* PERFORMANCE TAB */}
                    {activeTab === 'performance' && (
                      <motion.div key="performance" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                            <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-2">
                              <BookOpen className="w-6 h-6" />
                            </div>
                            <p className="text-sm text-slate-500 font-medium mb-1">Assigned Batches</p>
                            <h3 className="text-2xl font-black text-slate-800">
                              {selectedTeacher?.Batches?.length || selectedBatchIds.length || 0} <span className="text-sm text-slate-400 font-normal">Active</span>
                            </h3>
                          </div>

                          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto mb-2">
                              <Users className="w-6 h-6" />
                            </div>
                            <p className="text-sm text-slate-500 font-medium mb-1">Students Taught</p>
                            <h3 className="text-2xl font-black text-slate-800">
                              {selectedTeacher?.students?.length || 0} <span className="text-sm text-slate-400 font-normal">Enrolled</span>
                            </h3>
                          </div>
                        </div>

                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                          <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-2">Performance Summary & Feedback</h3>
                          {isEditMode ? (
                            <textarea
                              rows={3}
                              value={performanceNotesInput}
                              onChange={(e) => setPerformanceNotesInput(e.target.value)}
                              placeholder="Enter performance evaluation notes..."
                              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 resize-none"
                            ></textarea>
                          ) : (
                            <p className="text-slate-600 text-sm leading-relaxed">
                              {performanceNotesInput || `${selectedTeacher?.name || 'Teacher'} teaches ${selectedTeacher?.Batches?.length || 0} active batches with ${selectedTeacher?.students?.length || 0} enrolled students.`}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Modal Footer */}
                {isEditMode && (
                  <div className="p-6 border-t border-slate-200 bg-white flex justify-end gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] relative z-10">
                    <button
                      type="button"
                      onClick={() => {
                        if (modalMode === 'view') setIsEditMode(false);
                        else setIsModalOpen(false);
                      }}
                      className="px-5 py-2.5 rounded-xl text-slate-600 font-medium hover:bg-slate-100 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-colors shadow-md shadow-indigo-200 flex items-center gap-2 disabled:opacity-50"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      {modalMode === 'add' ? 'Create Teacher Profile' : 'Save Changes'}
                    </button>
                  </div>
                )}
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
