"use client";

import React, { useState } from 'react';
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
  AlertCircle
} from 'lucide-react';
import { api } from '@/lib/api';

export default function ParentManagementPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'view'>('add');
  const [activeTab, setActiveTab] = useState('profile');
  const [selectedParent, setSelectedParent] = useState<any>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [parents, setParents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const fetchParents = async () => {
      try {
        setLoading(true);
        const res = await api.getParents();
        const parentUsers = (res.users || []).filter((u: any) => u.role === 'parent');
        setParents(parentUsers);
      } catch (err) {
        console.error("Failed to fetch parents", err);
      } finally {
        setLoading(false);
      }
    };
    fetchParents();
  }, []);

  const openParentModal = (mode: 'add' | 'view', parent: any = null) => {
    setModalMode(mode);
    setSelectedParent(parent);
    setIsEditMode(mode === 'add');
    setActiveTab('profile');
    setIsModalOpen(true);
  };

  const getFeeStatusBadge = (status: string) => {
    if (status === 'Paid') return 'bg-emerald-50 text-emerald-600 border-emerald-200';
    if (status === 'Pending') return 'bg-amber-50 text-amber-600 border-amber-200';
    if (status === 'Overdue') return 'bg-rose-50 text-rose-600 border-rose-200';
    return 'bg-slate-50 text-slate-600 border-slate-200';
  };

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Parent Management</h1>
          <p className="text-slate-500 mt-1">Manage parent profiles, linked students, fees, and communications.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search parents..." 
              className="pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-64 shadow-sm"
            />
          </div>
          <button 
            onClick={() => openParentModal('add')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-200 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Parent
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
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
              {loading ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-500">Loading parents...</td></tr>
              ) : parents.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-500">No parents found.</td></tr>
              ) : parents.map((parent, i) => (
                <motion.tr 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={parent.id} 
                  className="hover:bg-slate-50 transition-colors group"
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                        {parent.name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 block">{parent.name}</span>
                        <span className="text-xs text-slate-500 font-medium">{parent.relation} • {parent.id}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-700 flex items-center gap-2"><Phone className="w-3 h-3 text-slate-400"/> {parent.phone}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-2"><Mail className="w-3 h-3 text-slate-400"/> {parent.email}</p>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex flex-wrap gap-1">
                      {(parent.children || []).map((child: any, idx: number) => (
                        <span key={idx} className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md text-xs font-bold border border-indigo-100">
                          {child.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1 w-max ${getFeeStatusBadge(parent.feeStatus)}`}>
                      {parent.feeStatus === 'Paid' && <CheckCircle2 className="w-3 h-3" />}
                      {parent.feeStatus === 'Pending' && <ShieldAlert className="w-3 h-3" />}
                      {parent.feeStatus === 'Overdue' && <AlertCircle className="w-3 h-3" />}
                      {parent.feeStatus}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors" title="Message Parent">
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
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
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
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-200 bg-white flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-2xl shadow-inner border border-blue-200">
                    {selectedParent ? selectedParent.name.charAt(0) : <Users className="w-8 h-8" />}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">
                      {modalMode === 'add' ? 'New Parent Registration' : selectedParent?.name}
                    </h2>
                    <p className="text-slate-500 font-medium">{modalMode === 'add' ? 'Fill out the details below' : selectedParent?.id}</p>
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
                  {modalMode === 'view' && isEditMode && (
                    <button 
                      className="p-2 text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-full transition-colors flex items-center gap-2 px-4 font-medium text-sm"
                    >
                      <Trash2 className="w-4 h-4" /> Delete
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
              <div className="flex border-b border-slate-200 bg-white px-6 overflow-x-auto custom-scrollbar shrink-0">
                {[
                  { id: 'profile', label: 'Profile Details', icon: Users },
                  { id: 'students', label: 'Linked Students', icon: GraduationCap },
                  { id: 'finance', label: 'Financials', icon: Wallet },
                  { id: 'comms', label: 'Communications', icon: MessageSquare }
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
                  {/* PROFILE DETAILS TAB */}
                  {activeTab === 'profile' && (
                    <motion.div key="profile" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Guardian Information</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Full Name</label>
                            <input disabled={!isEditMode} type="text" defaultValue={selectedParent?.name} placeholder="e.g. John Doe" className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Relationship</label>
                            <select disabled={!isEditMode} defaultValue={selectedParent?.relation} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all text-slate-600">
                              <option>Father</option>
                              <option>Mother</option>
                              <option>Guardian</option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Residential Address</label>
                          <textarea disabled={!isEditMode} rows={2} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all resize-none"></textarea>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Primary Phone</label>
                            <input disabled={!isEditMode} type="text" defaultValue={selectedParent?.phone} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Email Address</label>
                            <input disabled={!isEditMode} type="email" defaultValue={selectedParent?.email} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 transition-all" />
                          </div>
                        </div>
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
                            <button className="text-indigo-600 hover:text-indigo-800 text-sm font-bold flex items-center gap-1">
                              <LinkIcon className="w-4 h-4"/> Link Student
                            </button>
                          )}
                        </div>
                        
                        {selectedParent?.children ? (
                          <div className="space-y-3">
                            {selectedParent.children.map((child: any, i: number) => (
                              <div key={i} className="flex justify-between items-center p-4 bg-slate-50 border border-slate-100 rounded-xl hover:border-indigo-100 transition-colors">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                                    {child.name.charAt(0)}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-slate-700">{child.name}</h4>
                                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                      <GraduationCap className="w-3 h-3"/> {child.batch}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex gap-2">
                                  <button className="text-indigo-600 text-sm font-bold hover:underline">View Progress</button>
                                  {isEditMode && <button className="text-rose-500 text-sm font-bold hover:underline ml-2">Unlink</button>}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-6 border-2 border-dashed border-slate-200 rounded-xl text-center">
                            <p className="text-slate-500 font-medium mb-3">No students linked to this parent yet.</p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {/* FINANCIALS TAB */}
                  {activeTab === 'finance' && (
                    <motion.div key="finance" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-indigo-600 p-5 rounded-2xl shadow-sm text-white">
                          <p className="text-indigo-200 text-sm font-medium">Total Fees Paid (YTD)</p>
                          <h3 className="text-2xl font-black mt-1">$4,250</h3>
                        </div>
                        <div className={`p-5 rounded-2xl shadow-sm border ${selectedParent?.feeStatus === 'Overdue' ? 'bg-rose-50 border-rose-100' : 'bg-white border-slate-100'}`}>
                          <p className={`text-sm font-medium ${selectedParent?.feeStatus === 'Overdue' ? 'text-rose-600' : 'text-slate-500'}`}>Pending Dues</p>
                          <h3 className={`text-2xl font-black mt-1 ${selectedParent?.feeStatus === 'Overdue' ? 'text-rose-700' : 'text-slate-800'}`}>
                            {selectedParent?.feeStatus === 'Overdue' ? '$850' : '$0'}
                          </h3>
                        </div>
                      </div>

                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                        <h3 className="font-bold text-slate-800 border-b border-slate-100 pb-2 mb-4">Recent Invoices</h3>
                        <div className="space-y-3">
                          {[
                            { id: 'INV-2026-101', amount: '$850', date: 'Oct 1, 2026', status: selectedParent?.feeStatus },
                            { id: 'INV-2026-091', amount: '$850', date: 'Sep 1, 2026', status: 'Paid' }
                          ].map((inv, i) => (
                            <div key={i} className="flex justify-between items-center p-4 border border-slate-100 rounded-xl hover:bg-slate-50 transition-colors">
                              <div>
                                <h4 className="font-bold text-slate-700">{inv.id}</h4>
                                <p className="text-xs text-slate-500">Billed on {inv.date}</p>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="font-black text-slate-800">{inv.amount}</span>
                                <span className={`px-2 py-1 rounded-md text-xs font-bold ${getFeeStatusBadge(inv.status || 'Paid')}`}>
                                  {inv.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <button className="w-full mt-4 text-indigo-600 text-sm font-bold hover:underline text-center">View All Transactions</button>
                      </div>
                    </motion.div>
                  )}

                  {/* COMMUNICATIONS TAB */}
                  {activeTab === 'comms' && (
                    <motion.div key="comms" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col h-[400px]">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
                          <h3 className="font-bold text-slate-800">Message History</h3>
                          <button className="bg-indigo-50 text-indigo-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors flex items-center gap-2">
                            <MessageSquare className="w-4 h-4"/> New Message
                          </button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 rounded-tl-none">
                            <div className="flex justify-between mb-2">
                              <span className="text-xs font-bold text-indigo-600">Automated System</span>
                              <span className="text-xs text-slate-400">Oct 1, 2026 • 10:00 AM</span>
                            </div>
                            <p className="text-sm text-slate-700">Dear Parent, this is a reminder that the tuition fee for October is due.</p>
                          </div>
                          
                          <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 rounded-tr-none ml-8">
                            <div className="flex justify-between mb-2">
                              <span className="text-xs font-bold text-indigo-800">You (Admin)</span>
                              <span className="text-xs text-indigo-400">Sep 15, 2026 • 2:30 PM</span>
                            </div>
                            <p className="text-sm text-indigo-900">Just wanted to share that Sarah did exceptionally well in her recent Mathematics assessment.</p>
                          </div>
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
                    {modalMode === 'add' ? 'Register Parent' : 'Save Changes'}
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
