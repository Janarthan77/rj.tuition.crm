"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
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
  Settings,
  Loader2
} from 'lucide-react';

import { api } from '@/lib/api';

export default function BatchesPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['admin', 'teacher', 'student', 'superadmin'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('general');
  const [batches, setBatches] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [batchName, setBatchName] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [description, setDescription] = useState('');
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>(['Monday', 'Wednesday']);
  const [timeSlot, setTimeSlot] = useState('16:00');
  const [capacity, setCapacity] = useState('30');
  const [teacherId, setTeacherId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchBatchesData = async () => {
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

  useEffect(() => {
    fetchBatchesData();
  }, []);

  const openModal = (mode: 'create' | 'edit', batch?: any) => {
    setModalMode(mode);
    setActiveTab('general');
    const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    if (mode === 'edit' && batch) {
      setEditingBatchId(batch.id);
      setBatchName(batch.name || '');
      setSubjectId(batch.subjectId || '');
      setCapacity(String(batch.capacity || 30));
      setTeacherId(batch.teacherId || '');

      const matchedDays = ALL_DAYS.filter(day => batch.timings?.includes(day));
      if (matchedDays.length > 0) {
        setDaysOfWeek(matchedDays);
        let slot = batch.timings || '';
        matchedDays.forEach(day => {
          slot = slot.replace(day, '').replace(/,/g, '').trim();
        });
        setTimeSlot(slot || '16:00');
      } else {
        setDaysOfWeek([]);
        setTimeSlot(batch.timings || '16:00');
      }
    } else {
      setEditingBatchId(null);
      setBatchName('');
      setSubjectId('');
      setDaysOfWeek(['Monday', 'Wednesday']);
      setTimeSlot('16:00');
      setCapacity('30');
      setTeacherId('');
    }
    setIsModalOpen(true);
  };

  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchName.trim()) return alert('Please enter a batch name');

    setSubmitting(true);
    try {
      const formattedDays = daysOfWeek.length > 0 ? daysOfWeek.join(', ') : '';
      const combinedTimings = formattedDays
        ? (timeSlot ? `${formattedDays} ${timeSlot}` : formattedDays)
        : (timeSlot || '09:00 AM');

      const payload = {
        id: editingBatchId,
        name: batchName,
        subjectId: subjectId || null,
        timings: combinedTimings,
        capacity: parseInt(capacity) || 30,
        teacherId: teacherId || null
      };

      if (modalMode === 'edit') {
        await api.updateBatch(payload);
      } else {
        await api.createBatch(payload);
      }
      setIsModalOpen(false);
      fetchBatchesData();
    } catch (err: any) {
      alert(err.message || 'Failed to save batch');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredBatches = batches.filter(b => 
    b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.Subject?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 min-h-screen" style={{ background: 'var(--background)' }}>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-800 tracking-tight">Batch Management</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">Organize classes, assign teachers, and manage student capacity.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search batches..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all w-full shadow-sm text-slate-800 placeholder:text-slate-400"
            />
          </div>
          <RoleGate permission="batches:create">
            <button 
              onClick={() => openModal('create')}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white font-bold px-5 py-2.5 rounded-full text-sm shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 transition-all shrink-0"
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
          <div className="col-span-full text-center py-8 text-slate-500">Loading batches...</div>
        ) : filteredBatches.length === 0 ? (
          <div className="col-span-full text-center py-8 text-slate-500">No batches found.</div>
        ) : filteredBatches.map((batch, i) => {
          const enrolled = batch._count?.Students || 0;
          const capacityVal = batch.capacity || 30;
          const occupancyPercentage = (enrolled / capacityVal) * 100;
          let occupancyColor = 'bg-emerald-500';
          if (occupancyPercentage > 85) occupancyColor = 'bg-rose-500';
          else if (occupancyPercentage > 60) occupancyColor = 'bg-amber-500';

          let status = 'Active';
          if (enrolled === 0) status = 'Forming';
          if (enrolled >= capacityVal) status = 'Full';

          return (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              key={batch.id}
              className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-lg hover:border-blue-100 transition-all group relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-blue-600 to-indigo-600" />
              <div className="flex justify-between items-start mb-5">
                <div className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                  status === 'Full' ? 'bg-rose-50 text-rose-600 border-rose-100' :
                  status === 'Forming' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                  'bg-emerald-50 text-emerald-700 border-emerald-100'
                }`}>
                  {status}
                </div>
                <div className="flex items-center gap-1">
                  <RoleGate permission="batches:edit">
                    <button onClick={() => openModal('edit', batch)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </RoleGate>
                  <button className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-lg transition-colors">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-xl font-bold text-slate-800 mb-1">{batch.name}</h3>
              <p className="text-blue-600 font-medium text-sm mb-6 flex items-center gap-2">
                <BookOpen className="w-4 h-4" /> {batch.Subject?.name || 'No Subject'}
              </p>

              <div className="space-y-4 mb-6">
                <div className="flex items-center gap-3 text-slate-600 text-sm">
                  <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-4 h-4 text-slate-500" />
                  </div>
                  <span className={!batch.Teacher ? 'text-rose-500 italic font-medium' : 'font-medium'}>
                    {batch.Teacher?.name || 'Not Assigned'}
                  </span>
                </div>
                
                <div className="flex items-center gap-3 text-slate-600 text-sm">
                  <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                    <CalendarDays className="w-4 h-4 text-slate-500" />
                  </div>
                  <span>{batch.timings}</span>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100">
                <div className="flex justify-between text-sm mb-2">
                  <span className="font-medium text-slate-500 flex items-center gap-1.5"><Users className="w-4 h-4" /> Capacity</span>
                  <span className="font-bold text-slate-800">{enrolled} <span className="text-slate-400 font-normal">/ {capacityVal}</span></span>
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
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-0 sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 w-full sm:w-[calc(100%-24px)] sm:max-w-2xl h-full sm:h-auto sm:max-h-[90vh] bg-white rounded-none sm:rounded-3xl z-50 shadow-2xl border-0 sm:border sm:border-slate-100 overflow-hidden flex flex-col"
            >
              <form onSubmit={handleSaveBatch} className="flex flex-col h-full">
                <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 shrink-0">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 capitalize">{modalMode} Batch</h2>
                    <p className="text-slate-500 text-xs sm:text-sm mt-0.5 font-medium">Configure batch details, assign staff, and set limits.</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors bg-transparent shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex border-b border-slate-100 px-4 sm:px-6 bg-slate-50/50 pt-2 sm:pt-4 overflow-x-auto custom-scrollbar shrink-0 whitespace-nowrap">
                  {[
                    { id: 'general', label: 'General Info' },
                    { id: 'schedule', label: 'Timings & Capacity' },
                    { id: 'people', label: 'Assign People' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-4 sm:px-5 py-3 text-xs font-bold border-b-2 transition-all ${
                        activeTab === tab.id 
                          ? 'border-blue-600 text-blue-600 bg-blue-50/30' 
                          : 'border-transparent text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-50/20">
                  {activeTab === 'general' && (
                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Batch Name *</label>
                        <input 
                          type="text" 
                          required
                          value={batchName}
                          onChange={(e) => setBatchName(e.target.value)}
                          placeholder="e.g. Grade 10 - Alpha" 
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all" 
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Subject / Course</label>
                        <select 
                          value={subjectId}
                          onChange={(e) => setSubjectId(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white disabled:bg-slate-50 disabled:text-slate-400 transition-all"
                        >
                          <option value="">Select a subject...</option>
                          {subjects.map((s: any) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Description (Optional)</label>
                        <textarea 
                          rows={3} 
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Brief description of this batch..." 
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white resize-none transition-all"
                        ></textarea>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'schedule' && (
                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                        <div>
                          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Days of Week</label>
                          <select 
                            multiple 
                            value={daysOfWeek}
                            onChange={(e) => setDaysOfWeek(Array.from(e.target.selectedOptions, option => option.value))}
                            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white h-32 transition-all"
                          >
                            <option value="Monday">Monday</option>
                            <option value="Tuesday">Tuesday</option>
                            <option value="Wednesday">Wednesday</option>
                            <option value="Thursday">Thursday</option>
                            <option value="Friday">Friday</option>
                            <option value="Saturday">Saturday</option>
                            <option value="Sunday">Sunday</option>
                          </select>
                          <p className="text-[11px] text-slate-500 mt-1">Hold Ctrl/Cmd to select multiple</p>
                        </div>
                        <div className="space-y-4 sm:space-y-5">
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">Time Slot / Schedule</label>
                            <input 
                              type="text" 
                              value={timeSlot}
                              onChange={(e) => setTimeSlot(e.target.value)}
                              placeholder="e.g. Mon-Wed 4:00 PM"
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white transition-all" 
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5 flex justify-between">
                              Maximum Capacity
                              <span className="text-blue-600 font-normal">Max 100</span>
                            </label>
                            <input 
                              type="number" 
                              value={capacity}
                              onChange={(e) => setCapacity(e.target.value)}
                              placeholder="30" 
                              min="1" 
                              max="100" 
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white transition-all" 
                            />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === 'people' && (
                    <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                      <div className="bg-blue-50 p-4 sm:p-6 rounded-2xl border border-blue-100 shadow-sm">
                        <label className="block text-xs font-extrabold text-blue-800 uppercase tracking-wider mb-3 flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-blue-600" /> Assign Primary Teacher
                        </label>
                        <select 
                          value={teacherId}
                          onChange={(e) => setTeacherId(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 text-slate-800 font-medium text-sm bg-white transition-all"
                        >
                          <option value="">Select a Teacher...</option>
                          {teachers.map((t: any) => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                          ))}
                        </select>
                      </div>
                    </motion.div>
                  )}
                </div>

                <div className="p-4 sm:p-6 border-t border-slate-100 bg-white flex flex-col-reverse sm:flex-row justify-end gap-3 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="w-full sm:w-auto px-5 py-3 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition-colors text-center text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-md shadow-blue-500/25 flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />} Save Batch Info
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
