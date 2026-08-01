"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Search,
  Plus,
  Edit2,
  Trash2,
  Eye,
  MessageSquare,
  Phone,
  Mail,
  GraduationCap,
  Wallet,
  ShieldAlert,
  X,
  Link as LinkIcon,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  Send
} from 'lucide-react';
import { api } from '@/lib/api';

export default function ParentManagementPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['admin', 'superadmin', 'teacher'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'view'>('add');
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedParent, setSelectedParent] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const [parents, setParents] = useState<any[]>([]);
  const [allStudents, setAllStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile State
  const [nameInput, setNameInput] = useState('');
  const [relationshipInput, setRelationshipInput] = useState('Father');
  const [addressInput, setAddressInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('Parent@123');

  // Linked Students State
  const [linkedStudentIds, setLinkedStudentIds] = useState<string[]>([]);
  const [showLinkStudentModal, setShowLinkStudentModal] = useState(false);

  // Communications State
  const [showNewMsgModal, setShowNewMsgModal] = useState(false);
  const [newMsgText, setNewMsgText] = useState('');
  const [messagesList, setMessagesList] = useState<any[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [parentRes, studentRes, batchRes] = await Promise.all([
        api.getParents(),
        api.getStudents().catch(() => ({ users: [] })),
        api.getBatches().catch(() => ({ batches: [] }))
      ]);
      const parentUsers = (parentRes.users || []).filter((u: any) => u.role === 'parent');
      const studentUsers = (studentRes.users || []).filter((u: any) => u.role === 'student');
      setParents(parentUsers);
      setAllStudents(studentUsers);
      setBatches(batchRes.batches || []);
    } catch (err) {
      console.error("Failed to fetch data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const openParentModal = (mode: 'add' | 'view', parent: any = null) => {
    setModalMode(mode);
    setSelectedParent(parent);
    setIsEditMode(mode === 'add');
    setActiveTab('profile');

    if (mode === 'add') {
      setNameInput('');
      setRelationshipInput('Father');
      setAddressInput('');
      setPhoneInput('');
      setEmailInput('');
      setPasswordInput('Parent@123');
      setLinkedStudentIds([]);
    } else if (parent) {
      setNameInput(parent.name || '');
      setRelationshipInput(parent.relationship || 'Father');
      setAddressInput(parent.address || '');
      setPhoneInput(parent.mobile || parent.phone || '');
      setEmailInput(parent.email || '');
      setPasswordInput('');

      const parentStudentIds = parent.parentProfile?.students?.map((s: any) => s.id) || [];
      setLinkedStudentIds(parentStudentIds);
    }

    setIsModalOpen(true);
  };

  const handleSaveParent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return alert('Please enter Parent/Guardian Full Name');

    setSubmitting(true);
    try {
      const generatedEmail = emailInput.trim() || `${nameInput.toLowerCase().replace(/\s+/g, '')}@parent.com`;
      const generatedPhone = phoneInput.trim() || '9876543210';

      const payload = {
        name: nameInput,
        email: generatedEmail,
        mobile: generatedPhone,
        password: passwordInput || 'Parent@123',
        role: 'parent',
        relationship: relationshipInput,
        address: addressInput,
        studentIds: linkedStudentIds
      };

      if (modalMode === 'add') {
        await api.createUser(payload);
      } else if (selectedParent?.id) {
        await api.updateUser(selectedParent.id, payload);
      }

      setIsModalOpen(false);
      fetchInitialData();
    } catch (err: any) {
      alert(err.message || 'Failed to save parent profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteParent = async (id: string) => {
    if (!confirm('Are you sure you want to delete this parent profile?')) return;
    setDeleting(true);
    try {
      await api.deleteUser(id);
      setIsModalOpen(false);
      fetchInitialData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete parent');
    } finally {
      setDeleting(false);
    }
  };

  const handleSendMessage = () => {
    if (!newMsgText.trim()) return;
    setMessagesList(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        sender: 'You (Admin)',
        time: new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
        text: newMsgText.trim(),
        isSystem: false
      }
    ]);
    setNewMsgText('');
    setShowNewMsgModal(false);
  };

  const getFeeStatusBadge = (status: string) => {
    if (status === 'Paid') return 'bg-emerald-50 text-emerald-600 border-emerald-200';
    if (status === 'Pending') return 'bg-amber-50 text-amber-600 border-amber-200';
    if (status === 'Overdue') return 'bg-rose-50 text-rose-600 border-rose-200';
    return 'bg-emerald-50 text-emerald-600 border-emerald-200';
  };

  const filteredParents = React.useMemo(() => {
    let list = parents;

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

      const assignedStudents = allStudents.filter((st: any) => {
        if (st.studentProfile?.teacherId === teacherUserId || st.teacherId === teacherUserId) return true;
        if (st.id && studentIdsInBatches.has(st.id)) return true;
        if (st.studentProfile?.id && studentIdsInBatches.has(st.studentProfile.id)) return true;
        const sBatches = st.studentProfile?.Batches || st.Batches || [];
        if (sBatches.some((sb: any) => assignedBatchIds.has(sb.id) || sb.teacherId === teacherUserId)) {
          return true;
        }
        return false;
      });

      const assignedStudentIdentifiers = new Set<string>();
      assignedStudents.forEach((st: any) => {
        if (st.id) assignedStudentIdentifiers.add(st.id);
        if (st.studentProfile?.id) assignedStudentIdentifiers.add(st.studentProfile.id);
        const pId = st.studentProfile?.parentId || st.parentId;
        if (pId) assignedStudentIdentifiers.add(pId);
      });

      list = list.filter((p: any) => {
        const parentStudents = p.parentProfile?.students || p.students || [];
        if (parentStudents.some((ps: any) => assignedStudentIdentifiers.has(ps.id) || assignedStudentIdentifiers.has(ps.userId))) {
          return true;
        }
        if (p.id && assignedStudentIdentifiers.has(p.id)) return true;
        if (p.parentProfile?.id && assignedStudentIdentifiers.has(p.parentProfile.id)) return true;
        return false;
      });
    }

    return list.filter(p =>
      p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.mobile?.includes(searchTerm)
    );
  }, [parents, allStudents, batches, userRole, session?.user?.id, searchTerm]);

  const getLinkedStudentObjects = () => {
    return allStudents.filter(s => {
      const studentProfileId = s.studentProfile?.id || s.id;
      return linkedStudentIds.includes(studentProfileId) || linkedStudentIds.includes(s.id);
    });
  };

  return (
    <div className="p-4 md:p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">Parent Management</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Manage parent profiles, linked students, fees, and communications.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search parents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-full shadow-sm text-slate-800"
            />
          </div>
          <button
            onClick={() => openParentModal('add')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-200 flex items-center justify-center gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Parent
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-slate-500 font-medium">Loading parents...</div>
        ) : filteredParents.length === 0 ? (
          <div className="py-12 text-center text-slate-500 font-medium px-4">No parents found.</div>
        ) : (
          <>
            {/* MOBILE CARDS VIEW (< md) */}
            <div className="block md:hidden divide-y divide-slate-100">
              {filteredParents.map((parent, i) => (
                <div key={parent.id || i} className="p-4 space-y-3 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0">
                        {parent.name?.charAt(0) || 'P'}
                      </div>
                      <div>
                        <span className="font-extrabold text-slate-800 text-sm block">{parent.name}</span>
                        <span className="text-xs text-slate-500 font-medium">Parent / Guardian</span>
                      </div>
                    </div>
                    <button
                      onClick={() => openParentModal('view', parent)}
                      className="bg-white hover:bg-slate-50 text-indigo-600 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm"
                    >
                      <Eye className="w-3.5 h-3.5" /> Profile
                    </button>
                  </div>

                  <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-1">
                    <div className="flex items-center gap-2 font-semibold text-slate-700">
                      <Phone className="w-3.5 h-3.5 text-slate-400" /> {parent.mobile || 'No Mobile'}
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <Mail className="w-3.5 h-3.5 text-slate-400" /> {parent.email}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Children:</span>
                      {(parent.parentProfile?.students || []).length > 0 ? (
                        parent.parentProfile.students.map((child: any, idx: number) => (
                          <span key={idx} className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-lg text-xs font-bold border border-indigo-100">
                            {child.student_name}
                          </span>
                        ))
                      ) : (
                        <span className="text-slate-400 text-xs italic">No students linked</span>
                      )}
                    </div>
                    <button
                      onClick={() => { openParentModal('view', parent); setActiveTab('comms'); }}
                      className="p-1.5 text-emerald-600 bg-emerald-50 rounded-lg border border-emerald-100 text-xs font-bold flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP TABLE VIEW (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 text-sm">
                    <th className="py-4 px-6 font-medium">Parent Info</th>
                    <th className="py-4 px-6 font-medium">Contact Details</th>
                    <th className="py-4 px-6 font-medium">Linked Students</th>
                    <th className="py-4 px-6 font-medium">Fee Status</th>
                    <th className="py-4 px-6 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredParents.map((parent, i) => (
                    <motion.tr
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      key={parent.id}
                      className="hover:bg-slate-50 transition-colors group bg-white"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                            {parent.name?.charAt(0) || 'P'}
                          </div>
                          <div>
                            <span className="font-bold text-slate-800 block">{parent.name}</span>
                            <span className="text-xs text-slate-500 font-medium">Parent</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-slate-700 flex items-center gap-2"><Phone className="w-3 h-3 text-slate-400" /> {parent.mobile || 'No Phone'}</p>
                          <p className="text-xs text-slate-500 flex items-center gap-2"><Mail className="w-3 h-3 text-slate-400" /> {parent.email}</p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex flex-wrap gap-1">
                          {(parent.parentProfile?.students || []).length > 0 ? (
                            parent.parentProfile.students.map((child: any, idx: number) => (
                              <span key={idx} className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md text-xs font-bold border border-indigo-100">
                                {child.student_name}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 text-xs italic">No students linked</span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1 w-max ${getFeeStatusBadge('Paid')}`}>
                          <CheckCircle2 className="w-3 h-3" />
                          Paid
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => { openParentModal('view', parent); setActiveTab('comms'); }}
                            className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Message Parent"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openParentModal('view', parent)}
                            className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="View Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => { openParentModal('view', parent); setIsEditMode(true); }}
                            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Edit Parent"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteParent(parent.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Delete Parent"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Parent Profile / Edit Modal */}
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
              className="fixed top-0 right-0 h-full w-full max-w-2xl bg-slate-50 z-50 shadow-2xl flex flex-col"
            >
              <form onSubmit={handleSaveParent} className="flex flex-col h-full">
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
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xl sm:text-2xl shadow-inner border border-blue-200 shrink-0">
                      {selectedParent && modalMode === 'view' ? selectedParent.name.charAt(0) : <Users className="w-6 h-6 sm:w-7 sm:h-7" />}
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-2xl font-extrabold text-slate-800 tracking-tight">
                        {modalMode === 'add' ? 'New Parent Registration' : selectedParent?.name}
                      </h2>
                      <p className="text-slate-500 text-xs sm:text-sm font-medium">{modalMode === 'add' ? 'Fill out the details below' : selectedParent?.email}</p>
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
                        onClick={() => handleDeleteParent(selectedParent.id)}
                        className="flex-1 sm:flex-initial px-3.5 py-1.5 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-xl transition-colors flex items-center justify-center gap-1.5 font-bold text-xs border border-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  )}
                </div>

                {/* Navigation Tabs */}
                <div className="flex border-b border-slate-200 bg-white px-6 overflow-x-auto custom-scrollbar shrink-0">
                  {[
                    { id: 'profile', label: 'Profile Details', icon: Users },
                    { id: 'students', label: 'Linked Students', icon: GraduationCap },
                    { id: 'finance', label: 'Financials', icon: Wallet },
                    { id: 'comms', label: 'Communications', icon: MessageSquare }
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
                    {/* PROFILE DETAILS TAB */}
                    {activeTab === 'profile' && (
                      <motion.div key="profile" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                          <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Guardian Information</h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
                              <input
                                disabled={!isEditMode}
                                type="text"
                                required
                                value={nameInput}
                                onChange={(e) => setNameInput(e.target.value)}
                                placeholder="e.g. John Doe"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Relationship</label>
                              <select
                                disabled={!isEditMode}
                                value={relationshipInput}
                                onChange={(e) => setRelationshipInput(e.target.value)}
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              >
                                <option value="Father">Father</option>
                                <option value="Mother">Mother</option>
                                <option value="Guardian">Guardian</option>
                              </select>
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
                              <label className="block text-sm font-bold text-slate-700 mb-1">Primary Phone</label>
                              <input
                                disabled={!isEditMode}
                                type="text"
                                value={phoneInput}
                                onChange={(e) => setPhoneInput(e.target.value)}
                                placeholder="+91 9876543210"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Email Address</label>
                              <input
                                disabled={!isEditMode}
                                type="email"
                                value={emailInput}
                                onChange={(e) => setEmailInput(e.target.value)}
                                placeholder="parent@email.com"
                                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-80 transition-all text-slate-800"
                              />
                            </div>
                          </div>

                          {modalMode === 'add' && (
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-1">Login Password</label>
                              <div className="relative">
                                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                <input
                                  type="text"
                                  required
                                  value={passwordInput}
                                  onChange={(e) => setPasswordInput(e.target.value)}
                                  placeholder="Parent@123"
                                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-800"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {/* LINKED STUDENTS TAB */}
                    {activeTab === 'students' && (
                      <motion.div key="students" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                          <div className="flex justify-between items-center border-b border-slate-100 pb-2 mb-4">
                            <h3 className="font-bold text-slate-800">Children Enrolled</h3>
                            {isEditMode && (
                              <button
                                type="button"
                                onClick={() => setShowLinkStudentModal(true)}
                                className="text-indigo-600 hover:text-indigo-800 text-sm font-bold flex items-center gap-1.5 transition-colors"
                              >
                                <LinkIcon className="w-4 h-4" /> Link Student
                              </button>
                            )}
                          </div>

                          {getLinkedStudentObjects().length > 0 ? (
                            <div className="space-y-3">
                              {getLinkedStudentObjects().map((child: any, i: number) => {
                                const studentProfileId = child.studentProfile?.id || child.id;
                                return (
                                  <div key={i} className="flex justify-between items-center p-4 bg-slate-50 border border-slate-100 rounded-xl hover:border-indigo-100 transition-colors">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                                        {child.name?.charAt(0) || 'S'}
                                      </div>
                                      <div>
                                        <h4 className="font-bold text-slate-700">{child.name}</h4>
                                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                          <GraduationCap className="w-3 h-3" /> {child.email || child.studentProfile?.class_name || 'Standard 10'}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex gap-2 items-center">
                                      <button
                                        type="button"
                                        onClick={() => router.push('/users/students')}
                                        className="text-indigo-600 text-sm font-bold hover:underline"
                                      >
                                        View Profile
                                      </button>
                                      {isEditMode && (
                                        <button
                                          type="button"
                                          onClick={() => setLinkedStudentIds(prev => prev.filter(id => id !== studentProfileId && id !== child.id))}
                                          className="text-rose-500 text-sm font-bold hover:underline ml-2"
                                        >
                                          Unlink
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="p-8 border-2 border-dashed border-slate-200 rounded-xl text-center">
                              <p className="text-slate-500 font-medium mb-1">No students linked to this parent yet.</p>
                              {isEditMode && (
                                <button
                                  type="button"
                                  onClick={() => setShowLinkStudentModal(true)}
                                  className="text-indigo-600 hover:underline font-bold text-sm mt-2 inline-flex items-center gap-1"
                                >
                                  <Plus className="w-4 h-4" /> Click here to link a student
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {/* FINANCIALS TAB */}
                    {activeTab === 'finance' && (
                      <motion.div key="finance" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                        {(() => {
                          const linked = getLinkedStudentObjects();
                          let totalPaid = 0;
                          let pendingDues = 0;
                          const invoices: any[] = [];

                          linked.forEach((child: any) => {
                            const fees = child.Fee || child.studentProfile?.Fee || [];
                            fees.forEach((fee: any) => {
                              const paid = Number(fee.paid_amount) || 0;
                              const due = Number(fee.due_amount) || 0;
                              const amt = Number(fee.amount) || (paid + due);
                              totalPaid += paid;
                              pendingDues += due;
                              invoices.push({
                                id: `INV-${(fee.id || '000000').slice(-6).toUpperCase()}`,
                                amount: `₹${amt.toLocaleString()}`,
                                date: fee.payment_date || 'N/A',
                                status: (due === 0 || paid >= amt) ? 'Paid' : 'Pending',
                                studentName: child.name || child.student_name
                              });
                            });
                          });

                          return (
                            <>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="bg-indigo-600 p-5 rounded-2xl shadow-sm text-white">
                                  <p className="text-indigo-200 text-sm font-medium">Total Fees Paid (YTD)</p>
                                  <h3 className="text-2xl font-black mt-1">₹{totalPaid.toLocaleString()}</h3>
                                </div>
                                <div className="p-5 rounded-2xl shadow-sm border bg-white border-slate-100">
                                  <p className="text-sm font-medium text-slate-500">Pending Dues</p>
                                  <h3 className="text-2xl font-black mt-1 text-slate-800">₹{pendingDues.toLocaleString()}</h3>
                                </div>
                              </div>

                              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                                <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Recent Invoices</h3>
                                {invoices.length > 0 ? (
                                  <div className="space-y-3">
                                    {invoices.map((inv, i) => (
                                      <div key={i} className="flex justify-between items-center p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
                                        <div>
                                          <div className="flex items-center gap-2">
                                            <h4 className="font-bold text-slate-700">{inv.id}</h4>
                                            <span className="text-xs text-slate-400">({inv.studentName})</span>
                                          </div>
                                          <p className="text-xs text-slate-500">Billed on {inv.date}</p>
                                        </div>
                                        <div className="flex items-center gap-4">
                                          <span className="font-black text-slate-800">{inv.amount}</span>
                                          <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${getFeeStatusBadge(inv.status)}`}>
                                            {inv.status}
                                          </span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-center py-8 text-slate-400 text-sm font-medium">
                                    No fee records found for linked students.
                                  </div>
                                )}
                                <button
                                  type="button"
                                  onClick={() => router.push('/finance/fees')}
                                  className="w-full mt-4 text-indigo-600 text-sm font-bold hover:underline text-center block"
                                >
                                  View All Transactions
                                </button>
                              </div>
                            </>
                          );
                        })()}
                      </motion.div>
                    )}

                    {/* COMMUNICATIONS TAB */}
                    {activeTab === 'comms' && (
                      <motion.div key="comms" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col h-[400px]">
                          <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
                            <h3 className="font-bold text-slate-800">Message History</h3>
                            <button
                              type="button"
                              onClick={() => setShowNewMsgModal(true)}
                              className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors flex items-center gap-2"
                            >
                              <MessageSquare className="w-4 h-4" /> New Message
                            </button>
                          </div>

                          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                            {messagesList.length > 0 ? (
                              messagesList.map((msg) => (
                                <div key={msg.id} className={`p-4 rounded-xl border ${msg.isSystem ? 'bg-slate-50 border-slate-100 rounded-tl-none' : 'bg-indigo-50 border-indigo-100 rounded-tr-none ml-8'}`}>
                                  <div className="flex justify-between mb-2">
                                    <span className={`text-xs font-bold ${msg.isSystem ? 'text-indigo-600' : 'text-indigo-800'}`}>{msg.sender}</span>
                                    <span className="text-xs text-slate-400">{msg.time}</span>
                                  </div>
                                  <p className={`text-sm ${msg.isSystem ? 'text-slate-700' : 'text-indigo-900'}`}>{msg.text}</p>
                                </div>
                              ))
                            ) : (
                              <div className="text-center py-16 text-slate-400 text-sm font-medium space-y-2">
                                <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
                                <p>No message history available for this parent yet.</p>
                                <p className="text-xs text-slate-400">Click "New Message" above to send a direct notification.</p>
                              </div>
                            )}
                          </div>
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
                      {modalMode === 'add' ? 'Register Parent' : 'Save Changes'}
                    </button>
                  </div>
                )}
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Link Student Selection Modal */}
      <AnimatePresence>
        {showLinkStudentModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-lg font-bold text-slate-800">Select Student to Link</h3>
                <button type="button" onClick={() => setShowLinkStudentModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              <div className="max-h-60 overflow-y-auto space-y-2">
                {allStudents.length === 0 ? (
                  <p className="text-slate-400 text-sm py-4 text-center">No students available in system.</p>
                ) : allStudents.map(student => {
                  const studentProfileId = student.studentProfile?.id || student.id;
                  const isAlreadyLinked = linkedStudentIds.includes(studentProfileId) || linkedStudentIds.includes(student.id);
                  return (
                    <div
                      key={student.id}
                      onClick={() => {
                        if (isAlreadyLinked) {
                          setLinkedStudentIds(prev => prev.filter(id => id !== studentProfileId && id !== student.id));
                        } else {
                          setLinkedStudentIds(prev => [...prev, studentProfileId]);
                        }
                      }}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-colors ${isAlreadyLinked ? 'bg-indigo-50 border-indigo-300' : 'bg-slate-50 border-slate-100 hover:bg-slate-100'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                          {student.name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-slate-800">{student.name}</p>
                          <p className="text-xs text-slate-500">{student.email}</p>
                        </div>
                      </div>
                      {isAlreadyLinked ? <CheckCircle2 className="w-5 h-5 text-indigo-600" /> : <Plus className="w-5 h-5 text-slate-400" />}
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowLinkStudentModal(false)}
                  className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-bold text-sm hover:bg-indigo-700"
                >
                  Done
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* New Message Modal */}
      <AnimatePresence>
        {showNewMsgModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h3 className="text-lg font-bold text-slate-800">Send Message to Parent</h3>
                <button type="button" onClick={() => setShowNewMsgModal(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Message Content</label>
                <textarea
                  rows={4}
                  value={newMsgText}
                  onChange={(e) => setNewMsgText(e.target.value)}
                  placeholder="Type message here..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-800 text-sm resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewMsgModal(false)} className="px-4 py-2 rounded-xl text-slate-600 text-sm hover:bg-slate-100">Cancel</button>
                <button
                  type="button"
                  onClick={handleSendMessage}
                  className="bg-indigo-600 text-white px-5 py-2 rounded-xl font-bold text-sm hover:bg-indigo-700 flex items-center gap-1.5"
                >
                  <Send className="w-4 h-4" /> Send
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
