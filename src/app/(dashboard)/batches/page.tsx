"use client";

import React, { useState, useEffect } from 'react';
import RoleGate from '@/components/RoleGate';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  GraduationCap, 
  Clock, 
  BookOpen, 
  Plus, 
  Search, 
  Edit2, 
  MoreVertical,
  X,
  CheckCircle,
  CalendarDays,
  UserPlus,
  Settings
} from 'lucide-react';

import { api } from '@/lib/api';

export default function BatchesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [activeTab, setActiveTab] = useState('general');
  const [batches, setBatches] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const fetchBatches = async () => {
      try {
        setLoading(true);
        const [batchRes, subjectRes, teacherRes] = await Promise.all([
          api.getBatches(),
          api.getSubjects().catch(() => ({ subjects: [] })),
          api.getTeachers().catch(() => ({ users: [] })),
        ]);
        setBatches(batchRes.batches || []);
        setSubjects(subjectRes.subjects || []);
        setTeachers(teacherRes.users || []);
      } catch (err) {
        console.error("Failed to fetch batches", err);
      } finally {
        setLoading(false);
      }
    };
    fetchBatches();
  }, []);

  const openModal = (mode: 'create' | 'edit') => {
    setModalMode(mode);
    setIsModalOpen(true);
    setActiveTab('general');
  };

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Batch Management</h1>
          <p className="text-slate-500 mt-1">Organize classes, assign teachers, and manage student capacity.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search batches..." 
              className="pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-64 shadow-sm"
            />
          </div>
          <RoleGate permission="batches:create">
            <button 
              onClick={() => openModal('create')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-200 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create Batch
            </button>
          </RoleGate>
        </div>
      </div>

      {/* Batches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-8">Loading...</div>
        ) : batches.length === 0 ? (
          <div className="col-span-full text-center py-8 text-slate-500">No batches found.</div>
        ) : batches.map((batch, i) => {
          const enrolled = batch._count?.Students || 0;
          const capacity = batch.capacity || 30;
          const occupancyPercentage = (enrolled / capacity) * 100;
          let occupancyColor = 'bg-emerald-500';
          if (occupancyPercentage > 85) occupancyColor = 'bg-rose-500';
          else if (occupancyPercentage > 60) occupancyColor = 'bg-amber-500';

          let status = 'Active';
          if (enrolled === 0) status = 'Forming';
          if (enrolled >= capacity) status = 'Full';

          return (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              key={batch.id}
              className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all group"
            >
              <div className="flex justify-between items-start mb-5">
                <div className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  status === 'Full' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                  status === 'Forming' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                  'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}>
                  {status}
                </div>
                <div className="flex items-center gap-1">
                  <RoleGate permission="batches:edit">
                    <button onClick={() => openModal('edit')} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </RoleGate>
                  <button className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-xl font-bold text-slate-800 mb-1">{batch.name}</h3>
              <p className="text-indigo-600 font-medium text-sm mb-6 flex items-center gap-2">
                <BookOpen className="w-4 h-4" /> {batch.Subject?.name || 'No Subject'}
              </p>

              <div className="space-y-4 mb-6">
                <div className="flex items-center gap-3 text-slate-600 text-sm">
                  <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-4 h-4 text-slate-400" />
                  </div>
                  <span className={!batch.Teacher ? 'text-rose-500 italic font-medium' : 'font-medium'}>
                    {batch.Teacher?.name || 'Not Assigned'}
                  </span>
                </div>
                
                <div className="flex items-center gap-3 text-slate-600 text-sm">
                  <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                    <CalendarDays className="w-4 h-4 text-slate-400" />
                  </div>
                  <span>{batch.timings}</span>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100">
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-slate-500 flex items-center gap-1.5"><Users className="w-4 h-4" /> Capacity</span>
                  <span className="font-bold text-slate-800">{enrolled} <span className="text-slate-400 font-normal">/ {capacity}</span></span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${occupancyPercentage}%` }}
                    transition={{ duration: 1, delay: 0.2 + (i * 0.1) }}
                    className={`h-full rounded-full ${occupancyColor}`}
                  />
                </div>
                {status === 'Full' && (
                  <p className="text-xs text-rose-500 mt-2 font-medium flex items-center gap-1">
                    <Settings className="w-3 h-3" /> Batch is at maximum capacity
                  </p>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Create / Edit Batch Modal */}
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
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white rounded-3xl z-50 shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 capitalize">{modalMode} Batch</h2>
                  <p className="text-slate-500 text-sm mt-1">Configure batch details, assign staff, and set limits.</p>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors bg-white shadow-sm"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex border-b border-slate-100 px-6 bg-slate-50/30 pt-4">
                {[
                  { id: 'general', label: 'General Info' },
                  { id: 'schedule', label: 'Timings & Capacity' },
                  { id: 'people', label: 'Assign People' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-5 py-3 text-sm font-bold border-b-2 transition-colors ${
                      activeTab === tab.id 
                        ? 'border-indigo-600 text-indigo-600' 
                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="p-6 overflow-y-auto flex-1 min-h-[300px]">
                {activeTab === 'general' && (
                  <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Batch Name</label>
                      <input type="text" placeholder="e.g. Grade 10 - Alpha" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-slate-50" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Subject / Course</label>
                      <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all bg-slate-50 text-slate-600">
                        <option value="">Select a subject...</option>
                        {subjects.map((s: any) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Description (Optional)</label>
                      <textarea rows={3} placeholder="Brief description of this batch..." className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none bg-slate-50"></textarea>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'schedule' && (
                  <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                    <div className="grid grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Days of Week</label>
                        <select multiple className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all bg-slate-50 text-slate-600 h-32">
                          <option>Monday</option>
                          <option>Tuesday</option>
                          <option>Wednesday</option>
                          <option>Thursday</option>
                          <option>Friday</option>
                          <option>Saturday</option>
                          <option>Sunday</option>
                        </select>
                        <p className="text-xs text-slate-400 mt-1">Hold Ctrl/Cmd to select multiple</p>
                      </div>
                      <div className="space-y-5">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">Time Slot</label>
                          <input type="time" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all bg-slate-50 text-slate-600" />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2 flex justify-between">
                            Maximum Capacity
                            <span className="text-indigo-600 font-normal">Max 100</span>
                          </label>
                          <input type="number" placeholder="30" min="1" max="100" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all bg-slate-50" />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'people' && (
                  <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                    <div className="bg-indigo-50 p-5 rounded-2xl border border-indigo-100">
                      <label className="block text-sm font-bold text-indigo-900 mb-3 flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-indigo-600" /> Assign Primary Teacher
                      </label>
                      <select className="w-full px-4 py-3 rounded-xl border border-indigo-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 bg-white text-slate-700">
                        <option value="">Select a Teacher...</option>
                        {teachers.map((t: any) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                      <label className="block text-sm font-bold text-slate-800 mb-3 flex items-center justify-between">
                        <span className="flex items-center gap-2"><Users className="w-5 h-5 text-slate-500" /> Enroll Students</span>
                        <span className="text-xs font-normal text-slate-500">0 / 30 Enrolled</span>
                      </label>
                      
                      <div className="relative mb-4">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                        <input 
                          type="text" 
                          placeholder="Search students to add..." 
                          className="pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 w-full text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
                        />
                      </div>
                      
                      <div className="h-32 border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center text-slate-400 bg-white hover:bg-slate-50 transition-colors cursor-pointer">
                        <UserPlus className="w-6 h-6 mb-2" />
                        <p className="text-sm font-medium">Click to browse student directory</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-600 font-medium hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-colors shadow-md shadow-indigo-200 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" /> Save Batch Info
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
