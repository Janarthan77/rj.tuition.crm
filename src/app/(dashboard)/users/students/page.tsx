"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  GraduationCap,
  Search,
  Plus,
  MoreVertical,
  FileText,
  Download,
  Trash2,
  Edit,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CheckCircle,
  X,
  Upload,
  UserCheck,
  ShieldAlert,
  Loader2,
  BookOpen,
  UserPlus,
  Lock,
  EyeOff
} from 'lucide-react';
import { api } from '@/lib/api';

export default function StudentsPage() {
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

  const [activeTab, setActiveTab] = useState('profile');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'view'>('add');
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const [students, setStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile Form State
  const [nameInput, setNameInput] = useState('');
  const [dobInput, setDobInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [mobileInput, setMobileInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('Student@123');
  const [showPassword, setShowPassword] = useState(false);

  // Parent Details State
  const [allParents, setAllParents] = useState<any[]>([]);
  const [existingParentId, setExistingParentId] = useState('');
  const [parentNameInput, setParentNameInput] = useState('');
  const [relationshipInput, setRelationshipInput] = useState('Father');
  const [parentPhoneInput, setParentPhoneInput] = useState('');
  const [parentEmailInput, setParentEmailInput] = useState('');
  const [isLinkParentModalOpen, setIsLinkParentModalOpen] = useState(false);
  const [parentSearchTerm, setParentSearchTerm] = useState('');

  // Batch & Academics Multi-Batch State
  const [selectedBatchIds, setSelectedBatchIds] = useState<string[]>([]);

  // Documents State
  const [documents, setDocuments] = useState<any[]>([]);
  const docFileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [studentRes, batchRes, parentRes] = await Promise.all([
        api.getStudents(),
        api.getBatches().catch(() => ({ batches: [] })),
        api.getParents().catch(() => ({ users: [] }))
      ]);
      const studentUsers = (studentRes.users || []).filter((u: any) => u.role === 'student');
      const parentUsers = (parentRes.users || []).filter((u: any) => u.role === 'parent');
      setStudents(studentUsers);
      setBatches(batchRes.batches || []);
      setAllParents(parentUsers);
    } catch (err) {
      console.error("Failed to fetch student data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const openStudentModal = (mode: 'add' | 'view', student: any = null) => {
    setModalMode(mode);
    setSelectedStudent(student);
    setIsEditMode(mode === 'add');
    setActiveTab('profile');

    if (mode === 'add') {
      setNameInput('');
      setDobInput('');
      setAddressInput('');
      setMobileInput('');
      setEmailInput('');
      setPasswordInput('Student@123');
      setExistingParentId('');
      setParentNameInput('');
      setRelationshipInput('Father');
      setParentPhoneInput('');
      setParentEmailInput('');
      setSelectedBatchIds(batches.length > 0 ? [batches[0].id] : []);
      setDocuments([]);
    } else if (student) {
      setNameInput(student.name || '');
      setDobInput(student.studentProfile?.admission_date || '');
      setAddressInput(student.studentProfile?.class_name || student.address || '');
      setMobileInput(student.mobile || '');
      setEmailInput(student.email || '');
      const pProfile = student.studentProfile?.Parent;
      setExistingParentId(pProfile?.id || '');
      setParentNameInput(pProfile?.name || '');
      setRelationshipInput('Father');
      setParentPhoneInput(pProfile?.mobile || student.mobile || '');

      const pUserEmail = pProfile?.User?.email ||
        allParents.find((p: any) => p.parentProfile?.id === pProfile?.id || p.id === pProfile?.userId || (pProfile?.name && p.name === pProfile?.name))?.email ||
        '';
      setParentEmailInput(pUserEmail);

      const sBatches = student.studentProfile?.Batches || student.Batches || [];
      setSelectedBatchIds(sBatches.map((b: any) => b.id));

      setDocuments(student.studentProfile?.Documents?.map((d: any) => ({
        id: d.id,
        name: d.title,
        url: d.url,
        type: d.type,
        date: 'Uploaded',
        size: 'PDF / Image'
      })) || []);
    }

    setIsModalOpen(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return alert('Please enter Student Full Name');

    setSubmitting(true);
    try {
      const generatedEmail = emailInput.trim() || `${nameInput.toLowerCase().replace(/\\s+/g, '')}@student.com`;
      const generatedMobile = mobileInput.trim() || parentPhoneInput.trim() || '9876543210';

      const payload = {
        name: nameInput,
        email: generatedEmail,
        mobile: generatedMobile,
        password: passwordInput || 'Student@123',
        role: 'student',
        plan: 'Starter Plan',
        dob: dobInput,
        address: addressInput,
        existingParentId: existingParentId,
        parentName: parentNameInput,
        parentPhone: parentPhoneInput,
        parentEmail: parentEmailInput,
        parentRelationship: relationshipInput,
        batchIds: selectedBatchIds,
        batchId: selectedBatchIds[0] || null,
        documents: documents
      };

      if (modalMode === 'add') {
        await api.createUser(payload);
      } else if (selectedStudent?.id) {
        await api.updateUser(selectedStudent.id, payload);
      }

      setIsModalOpen(false);
      fetchInitialData();
    } catch (err: any) {
      alert(err.message || 'Failed to save student profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (!confirm('Are you sure you want to delete this student profile?')) return;
    setDeleting(true);
    try {
      await api.deleteUser(id);
      setIsModalOpen(false);
      fetchInitialData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete student');
    } finally {
      setDeleting(false);
    }
  };

  const handleDocFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.url) {
        setDocuments(prev => [
          ...prev,
          { id: Date.now().toString(), name: file.name, date: new Date().toLocaleDateString(), size: `${(file.size / 1024).toFixed(1)} KB`, url: data.url }
        ]);
      }
    } catch (err) {
      console.error('Error uploading document:', err);
    } finally {
      setUploadingDoc(false);
    }
  };

  const filteredStudents = React.useMemo(() => {
    let list = students;

    if (userRole === 'teacher') {
      const teacherUserId = session?.user?.id;
      const assignedBatchIds = new Set((batches || []).map((b: any) => b.id));
      const studentIdsInBatches = new Set<string>();

      (batches || []).forEach((b: any) => {
        if (Array.isArray(b.Students)) {
          b.Students.forEach((st: any) => {
            if (st.id) studentIdsInBatches.add(st.id);
          });
        }
      });

      list = list.filter((st: any) => {
        if (st.studentProfile?.teacherId === teacherUserId || st.teacherId === teacherUserId) return true;
        if (st.id && studentIdsInBatches.has(st.id)) return true;
        if (st.studentProfile?.id && studentIdsInBatches.has(st.studentProfile.id)) return true;

        const sBatches = st.studentProfile?.Batches || st.Batches || [];
        if (sBatches.some((sb: any) => assignedBatchIds.has(sb.id) || sb.teacherId === teacherUserId)) {
          return true;
        }

        return false;
      });
    }

    return list.filter(s =>
      s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.mobile?.includes(searchTerm)
    );
  }, [students, batches, userRole, session?.user?.id, searchTerm]);

  return (
    <div className="p-4 md:p-8 min-h-screen" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">Student Management</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">View, enroll, and manage student profiles and multi-batch assignments.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search students..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 shadow-sm w-full transition-all"
            />
          </div>
          {['admin', 'teacher', 'superadmin'].includes(userRole || '') && (
            <button
              onClick={() => openStudentModal('add')}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white font-bold px-5 py-2.5 rounded-full text-sm shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 transition-all shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              Add Student
            </button>
          )}
        </div>
      </div>

      {/* Student List Container */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-slate-500 font-medium">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
            Loading students...
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="text-center py-12 text-slate-500 font-medium px-4">
            No students registered yet. Click "Add Student" to create one!
          </div>
        ) : (
          <>
            {/* MOBILE CARD VIEW (< md) */}
            <div className="block md:hidden divide-y divide-slate-100">
              {filteredStudents.map((st, i) => {
                const sBatches = st.studentProfile?.Batches || st.Batches || [];
                return (
                  <div key={st.id || i} className="p-4 space-y-3 hover:bg-blue-50/20 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0">
                          {(st.name || 'S').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-extrabold text-slate-800 text-sm block">{st.name}</span>
                          <span className="text-xs text-slate-500 font-medium">DOB: {st.studentProfile?.admission_date || 'N/A'}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => openStudentModal('view', st)}
                        className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm"
                      >
                        <Edit className="w-3.5 h-3.5 text-blue-600" /> Edit
                      </button>
                    </div>

                    <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 flex justify-between items-center">
                      <div>
                        <span className="font-semibold text-slate-700 block">{st.mobile || 'No Mobile'}</span>
                        <span className="text-slate-500 text-[11px] block">{st.email}</span>
                      </div>
                      {st.studentProfile?.parent_name && (
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block uppercase font-extrabold">Guardian</span>
                          <span className="font-bold text-slate-700">{st.studentProfile.parent_name}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Batches:</span>
                      {sBatches.length === 0 ? (
                        <span className="text-slate-400 text-xs italic">No batch assigned</span>
                      ) : (
                        sBatches.map((b: any) => (
                          <span key={b.id} className="bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-0.5 rounded-lg text-xs font-bold">
                            {b.name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* DESKTOP TABLE VIEW (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-400 text-xs uppercase font-extrabold tracking-wider">
                    <th className="py-4 px-6">Student Name</th>
                    <th className="py-4 px-6">Contact / Email</th>
                    <th className="py-4 px-6">Enrolled Batches</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredStudents.map((st, i) => {
                    const sBatches = st.studentProfile?.Batches || st.Batches || [];
                    return (
                      <motion.tr
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.03, 0.3) }}
                        key={st.id}
                        className="border-b border-slate-50 hover:bg-blue-50/40 transition-colors group"
                      >
                        <td className="py-4 px-6 text-sm">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0">
                              {(st.name || 'S').charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-extrabold text-slate-800 text-sm block">{st.name}</span>
                              <span className="text-xs text-slate-500 font-medium">DOB: {st.studentProfile?.admission_date || 'N/A'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-xs text-slate-600 font-medium">
                          <div className="text-slate-800">{st.mobile || 'No mobile'}</div>
                          <div className="text-slate-500">{st.email}</div>
                        </td>
                        <td className="py-4 px-6 text-sm">
                          {sBatches.length === 0 ? (
                            <span className="text-slate-400 text-xs italic">No batch assigned</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {sBatches.map((b: any) => (
                                <span key={b.id} className="bg-blue-50 text-blue-700 border border-blue-100 px-2.5 py-1 rounded-lg text-xs font-bold">
                                  {b.name}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => openStudentModal('view', st)}
                            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ml-auto shadow-sm"
                          >
                            <Edit className="w-3.5 h-3.5 text-blue-600" /> View / Edit
                          </button>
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

      {/* View / Edit Student Modal */}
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
              className="fixed top-0 right-0 h-full w-full max-w-2xl bg-white z-50 shadow-2xl flex flex-col overflow-hidden"
            >
              <form onSubmit={handleSaveStudent} className="flex flex-col h-full">
                {/* Modal Header */}
                <div className="p-4 sm:p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="absolute top-4 right-4 sm:static p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors bg-transparent order-first sm:order-last"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="flex items-center gap-3 sm:gap-4 pr-8 sm:pr-0">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-xl sm:text-2xl shadow-inner shrink-0">
                      {(nameInput || 'S').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-2xl font-extrabold text-slate-800 tracking-tight">
                        {modalMode === 'add' ? 'Register New Student' : nameInput}
                      </h2>
                      <p className="text-slate-500 text-xs sm:text-sm font-medium">{emailInput || 'Student Profile Management'}</p>
                    </div>
                  </div>

                  {modalMode === 'view' && !isEditMode && (
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setIsEditMode(true)}
                        className="flex-1 sm:flex-initial bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border border-slate-200 flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Edit className="w-3.5 h-3.5 text-blue-600" /> Edit Profile
                      </button>
                    </div>
                  )}
                </div>

                {/* Sub Navigation Tabs */}
                <div className="flex border-b border-slate-100 bg-white px-4 sm:px-6 overflow-x-auto custom-scrollbar shrink-0">
                  {[
                    { id: 'profile', label: 'Profile Info', icon: Users },
                    { id: 'parent', label: 'Parent Details', icon: GraduationCap },
                    { id: 'batch', label: 'Batch & Academics', icon: BookOpen },
                    { id: 'docs', label: 'Documents', icon: FileText }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2 px-4 sm:px-5 py-3.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap ${activeTab === tab.id
                          ? 'border-blue-600 text-blue-600 bg-blue-50/30'
                          : 'border-transparent text-slate-400 hover:text-slate-600'
                        }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Modal Body */}
                <div className="p-4 sm:p-6 flex-1 overflow-y-auto space-y-6 bg-slate-50/20">
                  {/* PROFILE TAB */}
                  {activeTab === 'profile' && (
                    <motion.div key="profile" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Full Name *</label>
                        <input
                          type="text"
                          required
                          disabled={!isEditMode}
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder="e.g. Ramesh Kumar"
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Mobile Number</label>
                          <input
                            type="text"
                            disabled={!isEditMode}
                            value={mobileInput}
                            onChange={(e) => setMobileInput(e.target.value)}
                            placeholder="e.g. 9876543210"
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Email Address</label>
                          <input
                            type="email"
                            disabled={!isEditMode}
                            value={emailInput}
                            onChange={(e) => setEmailInput(e.target.value)}
                            placeholder="e.g. ramesh@student.com"
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Admission / DOB</label>
                          <input
                            type="date"
                            disabled={!isEditMode}
                            value={dobInput}
                            onChange={(e) => setDobInput(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Address / Class</label>
                          <input
                            type="text"
                            disabled={!isEditMode}
                            value={addressInput}
                            onChange={(e) => setAddressInput(e.target.value)}
                            placeholder="e.g. Grade 10 / Street Address"
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5 flex justify-between items-center">
                          <span>Login Password {modalMode === 'add' ? '*' : '(Leave blank to keep unchanged)'}</span>
                          <span className="text-[11px] text-blue-600 font-bold lowercase">default: Student@123</span>
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                          <input
                            type={showPassword ? "text" : "password"}
                            disabled={!isEditMode}
                            value={passwordInput}
                            onChange={(e) => setPasswordInput(e.target.value)}
                            placeholder={modalMode === 'add' ? "Student@123" : "Type new password to update..."}
                            className="w-full pl-10 pr-12 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-blue-600 p-1 transition-colors"
                            title={showPassword ? "Hide password" : "Show password"}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* PARENT TAB */}
                  {activeTab === 'parent' && (
                    <motion.div key="parent" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                          <div>
                            <h3 className="font-extrabold text-slate-800">Parent / Guardian Link</h3>
                            <p className="text-xs text-slate-500">Link an existing parent profile or enter guardian details</p>
                          </div>
                          {existingParentId && (
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Account Linked
                            </span>
                          )}
                        </div>

                        {/* Link Existing Registered Parent Dropdown */}
                        {isEditMode && (
                          <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-2">
                            <label className="block text-xs font-extrabold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-blue-600" /> Link Registered Parent Account
                            </label>
                            <select
                              value={existingParentId}
                              onChange={(e) => {
                                const selectedId = e.target.value;
                                setExistingParentId(selectedId);
                                if (selectedId) {
                                  const p = allParents.find((item: any) => item.id === selectedId || item.parentProfile?.id === selectedId);
                                  if (p) {
                                    setParentNameInput(p.name || '');
                                    setParentPhoneInput(p.mobile || p.phone || '');
                                    setParentEmailInput(p.email || '');
                                  }
                                } else {
                                  setParentNameInput('');
                                  setParentPhoneInput('');
                                  setParentEmailInput('');
                                }
                              }}
                              className="w-full px-4 py-2.5 rounded-xl border border-blue-200 bg-white text-slate-800 font-medium text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all"
                            >
                              <option value="">-- Create New Parent Account / Manual Entry --</option>
                              {allParents.map((parent: any) => (
                                <option key={parent.id} value={parent.id}>
                                  {parent.name} ({parent.mobile || parent.email || 'No Mobile'})
                                </option>
                              ))}
                            </select>
                            <p className="text-[11px] text-blue-700/80">
                              {existingParentId
                                ? '✓ Student will be linked to this parent account'
                                : 'Selecting an existing parent will auto-fill guardian info, or type details below to create a new parent'}
                            </p>
                          </div>
                        )}
                        {/* 
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Parent Full Name *</label>
                          <input 
                            type="text" 
                            disabled={!isEditMode}
                            value={parentNameInput}
                            onChange={(e) => setParentNameInput(e.target.value)}
                            placeholder="e.g. Suresh Kumar" 
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Parent Mobile Number</label>
                            <input 
                              type="text" 
                              disabled={!isEditMode}
                              value={parentPhoneInput}
                              onChange={(e) => setParentPhoneInput(e.target.value)}
                              placeholder="e.g. 9876543210" 
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Parent Email Address</label>
                            <input 
                              type="email" 
                              disabled={!isEditMode}
                              value={parentEmailInput}
                              onChange={(e) => setParentEmailInput(e.target.value)}
                              placeholder="e.g. parent@gmail.com" 
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Relationship</label>
                          <select
                            disabled={!isEditMode}
                            value={relationshipInput}
                            onChange={(e) => setRelationshipInput(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                          >
                            <option value="Father">Father</option>
                            <option value="Mother">Mother</option>
                            <option value="Guardian">Guardian</option>
                            <option value="Other">Other</option>
                          </select>
                        </div> */}
                      </div>
                    </motion.div>
                  )}

                  {/* BATCH & ACADEMICS MULTI-BATCH TAB */}
                  {activeTab === 'batch' && (
                    <motion.div key="batch" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-5">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                          <div>
                            <h3 className="font-extrabold text-slate-800">Batch Assignment (Multi-Batch Enrolled)</h3>
                            <p className="text-slate-500 text-xs mt-0.5 font-medium">Assign one or multiple batches to this student.</p>
                          </div>
                          <span className="bg-blue-50 text-blue-700 text-xs font-extrabold px-3 py-1 rounded-full border border-blue-100">
                            {selectedBatchIds.length} Batches Enrolled
                          </span>
                        </div>

                        {/* Currently Assigned Batches (Chips/Badges) */}
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2">Enrolled Batches</label>
                          {selectedBatchIds.length === 0 ? (
                            <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500 font-medium">
                              No batches assigned yet. Select a batch below to enroll this student.
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {selectedBatchIds.map((bId) => {
                                const bObj = batches.find((b: any) => b.id === bId);
                                return (
                                  <div key={bId} className="flex items-center gap-2 bg-blue-50 border border-blue-100 text-blue-700 px-3.5 py-2 rounded-xl text-xs font-bold shadow-sm">
                                    <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                                    <span>{bObj ? `${bObj.name} (${bObj.timings})` : bId}</span>
                                    {isEditMode && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedBatchIds(prev => prev.filter(id => id !== bId))}
                                        className="text-slate-400 hover:text-rose-500 p-0.5 rounded-full hover:bg-white/50 transition-colors"
                                        title="Remove from batch"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Add Batch Selector Dropdown */}
                        {isEditMode && (
                          <div className="pt-2 border-t border-slate-100">
                            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-2">Add Additional Batch</label>
                            <select
                              value=""
                              onChange={(e) => {
                                const newId = e.target.value;
                                if (newId && !selectedBatchIds.includes(newId)) {
                                  setSelectedBatchIds(prev => [...prev, newId]);
                                }
                              }}
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                            >
                              <option value="">-- Choose a batch to add --</option>
                              {batches
                                .filter((b: any) => !selectedBatchIds.includes(b.id))
                                .map((b: any) => (
                                  <option key={b.id} value={b.id}>{b.name} ({b.timings})</option>
                                ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {/* DOCUMENTS TAB */}
                  {activeTab === 'docs' && (
                    <motion.div key="docs" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-2 mb-4">
                          <h3 className="font-bold text-slate-800">Student Documents</h3>
                          {isEditMode && (
                            <>
                              <input type="file" ref={docFileInputRef} onChange={handleDocFileUpload} className="hidden" />
                              <button
                                type="button"
                                onClick={() => docFileInputRef.current?.click()}
                                disabled={uploadingDoc}
                                className="text-blue-600 hover:text-blue-700 text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                              >
                                {uploadingDoc ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Upload New
                              </button>
                            </>
                          )}
                        </div>

                        <div className="space-y-3">
                          {documents.length === 0 ? (
                            <p className="text-slate-500 text-sm py-6 text-center italic">No documents uploaded yet. Click "Upload New" to add student certificates or ID proofs.</p>
                          ) : documents.map((doc) => (
                            <div key={doc.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-blue-200 transition-colors">
                              <div className="flex items-center gap-3">
                                <FileText className="w-5 h-5 text-blue-600 shrink-0" />
                                <div>
                                  <a href={doc.url} target="_blank" rel="noreferrer" className="text-xs font-bold text-slate-700 hover:text-blue-600 block">{doc.name}</a>
                                  <span className="text-[10px] text-slate-500 font-medium">{doc.size}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <a
                                  href={doc.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors text-xs font-bold flex items-center gap-1"
                                >
                                  <Download className="w-3.5 h-3.5" /> View
                                </a>
                                {isEditMode && (
                                  <button
                                    type="button"
                                    onClick={() => setDocuments(prev => prev.filter(d => d.id !== doc.id))}
                                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                    title="Remove document"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Footer Buttons */}
                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
                  {selectedStudent && modalMode === 'view' ? (
                    <button
                      type="button"
                      onClick={() => handleDeleteStudent(selectedStudent.id)}
                      disabled={deleting}
                      className="text-rose-500 hover:text-rose-700 font-bold text-xs flex items-center gap-1 disabled:opacity-50"
                    >
                      {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />} Delete Profile
                    </button>
                  ) : <div />}

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-5 py-2.5 rounded-xl text-slate-500 font-bold hover:bg-slate-100 transition-colors text-xs"
                    >
                      Cancel
                    </button>
                    {isEditMode && (
                      <button
                        type="submit"
                        disabled={submitting}
                        className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white font-bold px-6 py-2.5 rounded-full text-xs shadow-md shadow-blue-500/25 flex items-center gap-2 transition-all disabled:opacity-50"
                      >
                        {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />} Save Changes
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
