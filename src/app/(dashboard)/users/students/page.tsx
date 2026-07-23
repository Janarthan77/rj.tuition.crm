"use client";

import React, { useState } from 'react';
import RoleGate from '@/components/RoleGate';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  Search, 
  Plus, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  Eye,
  GraduationCap,
  FileText,
  UserCheck,
  RefreshCw,
  Upload,
  X,
  Phone,
  Mail,
  MapPin,
  Calendar,
  ShieldAlert
} from 'lucide-react';

import { api } from '@/lib/api';
export default function StudentManagementPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'view'>('add');
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const fetchStudents = async () => {
      try {
        setLoading(true);
        const res = await api.getStudents();
        const studentUsers = (res.users || []).filter((u: any) => u.role === 'student');
        setStudents(studentUsers);
      } catch (err) {
        console.error("Failed to fetch students", err);
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, []);

  const openStudentModal = (mode: 'add' | 'view', student: any = null) => {
    setModalMode(mode);
    setSelectedStudent(student);
    setIsEditMode(mode === 'add');
    setActiveTab('profile');
    setIsModalOpen(true);
  };

  const getStatusBadge = (status: string) => {
    if (status === 'Active') return 'bg-emerald-50 text-emerald-600 border-emerald-200';
    if (status === 'Inactive') return 'bg-rose-50 text-rose-600 border-rose-200';
    return 'bg-amber-50 text-amber-600 border-amber-200';
  };

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Student Management</h1>
          <p className="text-slate-500 mt-1">Manage student profiles, assign batches, and handle documents.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search students..." 
              className="pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-64 shadow-sm"
            />
          </div>
          <RoleGate permission="students:create">
            <button 
              onClick={() => openStudentModal('add')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-200 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Student
            </button>
          </RoleGate>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-slate-500 text-sm">
                <th className="py-4 px-6 font-medium">Student Info</th>
                <th className="py-4 px-6 font-medium">Student ID</th>
                <th className="py-4 px-6 font-medium">Batch</th>
                <th className="py-4 px-6 font-medium">Parent Contact</th>
                <th className="py-4 px-6 font-medium">Status</th>
                <th className="py-4 px-6 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="text-center py-8">Loading...</td></tr>
              ) : students.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-slate-500">No students found.</td></tr>
              ) : students.map((student, i) => (
                <motion.tr 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={student.id} 
                  className="hover:bg-slate-50 transition-colors group"
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                        {student.name?.charAt(0) || 'U'}
                      </div>
                      <span className="font-bold text-slate-800">{student.name}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-slate-500 font-medium text-sm">{student.id}</td>
                  <td className="py-4 px-6">
                    <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-sm font-medium border border-slate-200">
                      N/A
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <p className="text-sm font-medium text-slate-800">N/A</p>
                    <p className="text-xs text-slate-500">{student.mobile || 'No Phone'}</p>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadge(student.isActive ? 'Active' : 'Inactive')}`}>
                      {student.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => openStudentModal('view', student)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="View Profile"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <RoleGate permission="students:edit">
                        <button 
                          onClick={() => { openStudentModal('view', student); setIsEditMode(true); }}
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Edit Student"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </RoleGate>
                      <RoleGate permission="students:delete">
                        <button className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors" title="Delete Student">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </RoleGate>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Pagination mock */}
        <div className="p-4 border-t border-slate-100 flex justify-between items-center text-sm text-slate-500 bg-slate-50/30">
          <span>Showing 1 to 4 of 4 entries</span>
          <div className="flex gap-1">
            <button className="px-3 py-1 border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-50">Prev</button>
            <button className="px-3 py-1 bg-indigo-600 text-white rounded-md">1</button>
            <button className="px-3 py-1 border border-slate-200 rounded-md hover:bg-slate-100 disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>

      {/* Student Profile / Edit Modal */}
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
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-200 bg-white flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-2xl shadow-inner">
                    {selectedStudent ? selectedStudent.name.charAt(0) : <Users className="w-8 h-8" />}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">
                      {modalMode === 'add' ? 'New Student Registration' : selectedStudent?.name}
                    </h2>
                    <p className="text-slate-500 font-medium">{modalMode === 'add' ? 'Fill out the details below' : selectedStudent?.id}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {modalMode === 'view' && !isEditMode && (
                    <button 
                      onClick={() => setIsEditMode(true)}
                      className="p-2 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-full transition-colors flex items-center gap-2 px-4 font-medium text-sm"
                    >
                      <Edit2 className="w-4 h-4" /> Edit Profile
                    </button>
                  )}
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="flex border-b border-slate-200 bg-white px-6">
                {[
                  { id: 'profile', label: 'Profile Info', icon: Users },
                  { id: 'parents', label: 'Parent Details', icon: ShieldAlert },
                  { id: 'batch', label: 'Batch & Academics', icon: GraduationCap },
                  { id: 'docs', label: 'Documents', icon: FileText }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-5 py-4 text-sm font-bold border-b-2 transition-colors ${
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
                            <input disabled={!isEditMode} type="text" defaultValue={selectedStudent?.name} placeholder="e.g. John Doe" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Date of Birth</label>
                            <input disabled={!isEditMode} type="date" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all text-slate-600" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Residential Address</label>
                          <textarea disabled={!isEditMode} rows={2} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all resize-none"></textarea>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Student Phone (Optional)</label>
                            <input disabled={!isEditMode} type="text" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Student Email (Optional)</label>
                            <input disabled={!isEditMode} type="email" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* PARENT DETAILS TAB */}
                  {activeTab === 'parents' && (
                    <motion.div key="parents" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Primary Guardian</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Parent/Guardian Name</label>
                            <input disabled={!isEditMode} type="text" defaultValue={selectedStudent?.parent} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Relationship</label>
                            <select disabled={!isEditMode} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all text-slate-600">
                              <option>Father</option>
                              <option>Mother</option>
                              <option>Guardian</option>
                            </select>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1 flex items-center gap-2"><Phone className="w-3 h-3"/> Phone Number</label>
                            <input disabled={!isEditMode} type="text" defaultValue={selectedStudent?.phone} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1 flex items-center gap-2"><Mail className="w-3 h-3"/> Email Address</label>
                            <input disabled={!isEditMode} type="email" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* BATCH & ACADEMICS TAB */}
                  {activeTab === 'batch' && (
                    <motion.div key="batch" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Batch Assignment</h3>
                        
                        {selectedStudent?.batch && selectedStudent.batch !== 'Not Assigned' ? (
                          <div className="mb-6 p-4 bg-indigo-50 border border-indigo-100 rounded-xl flex justify-between items-center">
                            <div>
                              <p className="text-sm font-medium text-indigo-900 mb-1">Current Batch</p>
                              <h4 className="text-xl font-bold text-indigo-700 flex items-center gap-2">
                                <GraduationCap className="w-5 h-5"/> {selectedStudent.batch}
                              </h4>
                            </div>
                            {isEditMode && (
                              <button className="bg-white text-indigo-600 px-4 py-2 rounded-lg text-sm font-bold shadow-sm border border-indigo-200 hover:bg-indigo-100 transition-colors">
                                Transfer Batch
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="mb-6 p-6 border-2 border-dashed border-slate-200 rounded-xl text-center">
                            <p className="text-slate-500 font-medium mb-3">Student is not assigned to any batch.</p>
                            {isEditMode && (
                              <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl text-sm font-bold transition-colors shadow-sm flex items-center gap-2 mx-auto">
                                <UserCheck className="w-4 h-4" /> Assign Batch
                              </button>
                            )}
                          </div>
                        )}
                        
                        {isEditMode && (
                          <div className="space-y-4 pt-4 border-t border-slate-100">
                            <div>
                              <label className="block text-sm font-bold text-slate-700 mb-2">Assign / Transfer to New Batch</label>
                              <select className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-600">
                                <option value="">Select a batch...</option>
                                <option>Grade 10 - Alpha</option>
                                <option>Grade 10 - Beta</option>
                                <option>Grade 11 - Sci</option>
                              </select>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {/* DOCUMENTS TAB */}
                  {activeTab === 'docs' && (
                    <motion.div key="docs" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-2 mb-4">
                          <h3 className="font-bold text-slate-800">Student Documents</h3>
                          {isEditMode && (
                            <button className="text-indigo-600 hover:text-indigo-800 text-sm font-bold flex items-center gap-1">
                              <Upload className="w-4 h-4"/> Upload New
                            </button>
                          )}
                        </div>
                        
                        <div className="space-y-3">
                          {[
                            { name: 'Identity Proof (Aadhaar/Passport)', date: 'Oct 1, 2026', size: '1.2 MB' },
                            { name: 'Previous Academic Transcript', date: 'Oct 1, 2026', size: '3.4 MB' },
                            { name: 'Registration Form (Signed)', date: 'Oct 2, 2026', size: '500 KB' },
                          ].map((doc, i) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-indigo-100 transition-colors group">
                              <div className="flex items-center gap-4">
                                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                                  <FileText className="w-5 h-5"/>
                                </div>
                                <div>
                                  <h4 className="font-bold text-slate-700 group-hover:text-indigo-600 transition-colors">{doc.name}</h4>
                                  <p className="text-xs text-slate-500 font-medium">Uploaded on {doc.date} • {doc.size}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <button className="text-indigo-600 font-medium text-sm hover:underline">View</button>
                                {isEditMode && <button className="text-rose-500 p-2 hover:bg-rose-50 rounded-lg"><Trash2 className="w-4 h-4"/></button>}
                              </div>
                            </div>
                          ))}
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
                    onClick={() => {
                      if(modalMode === 'view') setIsEditMode(false);
                      else setIsModalOpen(false);
                    }}
                    className="px-5 py-2.5 rounded-xl text-slate-600 font-medium hover:bg-slate-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-colors shadow-md shadow-indigo-200 flex items-center gap-2">
                    {modalMode === 'add' ? 'Create Student Profile' : 'Save Changes'}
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
