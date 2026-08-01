"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, 
  Plus, 
  Search, 
  FileText, 
  Calendar,
  Users,
  CheckCircle,
  Clock,
  X,
  Loader2,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { api } from '@/lib/api';

export default function HomeworkPage() {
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

  const [activeFilter, setActiveFilter] = useState('all');
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedHomeworkForEval, setSelectedHomeworkForEval] = useState<any>(null);
  const [isEvalModalOpen, setIsEvalModalOpen] = useState(false);
  
  const [homeworks, setHomeworks] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [batchId, setBatchId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [evalSearchTerm, setEvalSearchTerm] = useState('');
  const [togglingStudentId, setTogglingStudentId] = useState<string | null>(null);

  const fetchHomework = async () => {
    try {
      setLoading(true);
      const [hwRes, batchRes, subjectRes, studentRes] = await Promise.all([
        api.getHomework().catch(() => ({ assignments: [] })),
        api.getBatches().catch(() => ({ batches: [] })),
        api.getSubjects().catch(() => ({ subjects: [] })),
        api.getStudents().catch(() => ({ users: [] }))
      ]);

      const loadedHomeworks = Array.isArray(hwRes) 
        ? hwRes 
        : (hwRes.assignments || hwRes.homework || hwRes.homeworks || []);

      const dbBatches = Array.isArray(batchRes) ? batchRes : (batchRes.batches || []);
      const dbSubjects = Array.isArray(subjectRes) ? subjectRes : (subjectRes.subjects || []);
      const dbStudents = Array.isArray(studentRes) ? studentRes : (studentRes.users || []);

      const fallbackSubjects = [
        { id: 'sub_math', name: 'Mathematics' },
        { id: 'sub_sci', name: 'Science' },
        { id: 'sub_eng', name: 'English' },
        { id: 'sub_tam', name: 'Tamil' },
        { id: 'sub_soc', name: 'Social Science' },
        { id: 'sub_phy', name: 'Physics' },
        { id: 'sub_chem', name: 'Chemistry' },
        { id: 'sub_bio', name: 'Biology' },
        { id: 'sub_cs', name: 'Computer Science' }
      ];

      const fallbackBatches = [
        { id: 'batch_g10', name: 'Grade 10' },
        { id: 'batch_g9', name: 'Grade 9' },
        { id: 'batch_g8', name: 'Grade 8' },
        { id: 'batch_g11', name: 'Grade 11' },
        { id: 'batch_g12', name: 'Grade 12' }
      ];

      setHomeworks(Array.isArray(loadedHomeworks) ? loadedHomeworks : []);
      setBatches(dbBatches);
      setSubjects(dbSubjects.length > 0 ? dbSubjects : fallbackSubjects);
      setStudents(dbStudents);

      // Keep selected homework updated if evaluation modal is open
      if (selectedHomeworkForEval) {
        const updatedHw = (Array.isArray(loadedHomeworks) ? loadedHomeworks : []).find((h: any) => h.id === selectedHomeworkForEval.id);
        if (updatedHw) setSelectedHomeworkForEval(updatedHw);
      }
    } catch (err) {
      console.error('Error fetching homework data:', err);
      setHomeworks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomework();
  }, []);

  const handleAssignHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !dueDate) return alert('Please enter assignment title and due date');

    setSubmitting(true);
    try {
      await api.createHomework({
        title,
        subject: subject || 'General',
        batchId: batchId || null,
        dueDate,
        instructions
      });

      setIsAssignModalOpen(false);
      setTitle('');
      setSubject('');
      setBatchId('');
      setDueDate('');
      setInstructions('');
      fetchHomework();
    } catch (err: any) {
      alert(err.message || 'Failed to assign homework');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteHomework = async (id: string) => {
    if (!confirm('Are you sure you want to delete this homework assignment?')) return;
    try {
      await api.deleteHomework(id);
      fetchHomework();
    } catch (err: any) {
      alert(err.message || 'Failed to delete homework');
    }
  };

  const openEvalModal = (hw: any) => {
    setSelectedHomeworkForEval(hw);
    setEvalSearchTerm('');
    setIsEvalModalOpen(true);
  };

  const handleToggleStudentCompletion = async (studentId: string, currentStatus: string) => {
    if (!selectedHomeworkForEval) return;
    const newStatus = currentStatus === 'Completed' ? 'Pending' : 'Completed';

    setTogglingStudentId(studentId);
    try {
      await api.submitHomework({
        assignmentId: selectedHomeworkForEval.id,
        studentId,
        status: newStatus
      });
      await fetchHomework();
    } catch (err: any) {
      alert(err.message || 'Failed to update student completion status');
    } finally {
      setTogglingStudentId(null);
    }
  };

  const safeHomeworkList = Array.isArray(homeworks) ? homeworks : [];
  const activeCount = safeHomeworkList.filter(h => h.status?.toLowerCase() === 'active' || !h.status || h.status?.toLowerCase() === 'pending').length;

  // Compute accurate batch-aware completion stats for each homework
  const homeworkStats = safeHomeworkList.map(h => {
    const batchObj = batches.find(b => b.id === h.batchId);
    const targetBatchName = batchObj ? batchObj.name.toLowerCase() : '';

    const targetStudents = students.filter(st => {
      if (!h.batchId) return true; // All Batches
      const sBatches = st.studentProfile?.Batches || st.Batches || [];
      const inBatchId = sBatches.some((b: any) => b.id === h.batchId || b.name === h.batchId);
      const inClassName = targetBatchName ? (st.studentProfile?.class_name || '').toLowerCase() === targetBatchName : false;
      return inBatchId || inClassName;
    });

    const enrolledCount = targetStudents.length > 0 ? targetStudents.length : 1;
    const completedCount = (h.Submissions || []).filter((s: any) => 
      (s.status === 'Completed' || s.status === 'Submitted') &&
      (targetStudents.length === 0 || targetStudents.some(st => (st.studentProfile?.id || st.id) === s.studentId))
    ).length;

    const pct = Math.min(100, Math.round((completedCount / enrolledCount) * 100));
    const isPending = completedCount < enrolledCount;

    return { enrolledCount, completedCount, pct, isPending };
  });

  const totalEnrolledAcrossAll = homeworkStats.reduce((acc, hs) => acc + hs.enrolledCount, 0);
  const totalCompletedAcrossAll = homeworkStats.reduce((acc, hs) => acc + hs.completedCount, 0);

  const avgCompletion = totalEnrolledAcrossAll > 0 
    ? Math.min(100, Math.round((totalCompletedAcrossAll / totalEnrolledAcrossAll) * 100)) 
    : 0;

  const pendingCount = homeworkStats.filter(hs => hs.isPending).length;

  const STATS = [
    { label: 'Active Assignments', value: String(activeCount), icon: BookOpen, color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
    { label: 'Avg. Completion', value: `${avgCompletion}%`, icon: CheckCircle, color: 'text-emerald-700', bgColor: 'bg-emerald-50' },
    { label: 'Pending Review', value: String(pendingCount), icon: Clock, color: 'text-amber-700', bgColor: 'bg-amber-50' },
  ];

  const filteredHomeworks = safeHomeworkList.filter(h => 
    (h.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (h.subject || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-4 md:p-8 h-full min-h-screen" style={{ background: "var(--background)" }}>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Homework Management</h1>
          <p className="text-slate-500 mt-1">Assign tasks, track progress, and evaluate submissions.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search assignments..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all shadow-sm text-slate-800 placeholder:text-slate-500"
            />
          </div>
          {['admin', 'teacher', 'superadmin'].includes(userRole || '') && (
            <button 
              onClick={() => setIsAssignModalOpen(true)}
              className="w-full sm:w-auto justify-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-5 py-2.5 rounded-full text-sm font-bold transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Assign Homework
            </button>
          )}
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {STATS.map((stat, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={stat.label}
            className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex items-center gap-5 hover:border-blue-100 transition-colors"
          >
            <div className={`w-14 h-14 rounded-2xl ${stat.bgColor} flex items-center justify-center shrink-0`}>
              <stat.icon className={`w-7 h-7 ${stat.color}`} />
            </div>
            <div>
              <p className="text-slate-500 text-sm font-bold">{stat.label}</p>
              <h3 className="text-2xl font-extrabold text-slate-800 mt-1">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-3xl p-4 sm:p-8 border border-slate-100 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <h2 className="text-xl font-extrabold text-slate-800">Recent Assignments</h2>
          
          <div className="flex items-center gap-3">
            <div className="flex bg-slate-50 border border-slate-200 p-1 rounded-full">
              {['all', 'active', 'completed'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                    activeFilter === filter 
                      ? 'bg-blue-50 border border-blue-100 text-blue-700 shadow-sm' 
                      : 'bg-transparent border border-transparent text-slate-500 hover:text-slate-600'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-500 font-medium"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />Loading homework assignments...</div>
        ) : filteredHomeworks.length === 0 ? (
          <div className="text-center py-12 text-slate-500 font-medium">No homework assignments found. Click "Assign Homework" to create one!</div>
        ) : (
        <div className="space-y-4">
          {filteredHomeworks.filter(h => activeFilter === 'all' || h.status?.toLowerCase() === activeFilter).map((hw, i) => {
            const batchObj = batches.find(b => b.id === hw.batchId);
            const batchName = hw.Batch?.name || batchObj?.name || 'All Batches';
            const targetBatchName = batchObj ? batchObj.name.toLowerCase() : '';
            
            // Calculate completion rate based on students in batch
            const targetStudents = students.filter(st => {
              if (!hw.batchId) return true;
              const sBatches = st.studentProfile?.Batches || st.Batches || [];
              const inBatchId = sBatches.some((b: any) => b.id === hw.batchId || b.name === hw.batchId);
              const inClassName = targetBatchName ? (st.studentProfile?.class_name || '').toLowerCase() === targetBatchName : false;
              return inBatchId || inClassName;
            });
            const totalEnrolled = targetStudents.length;
            const completedCount = (hw.Submissions || []).filter((s: any) => 
              (s.status === 'Completed' || s.status === 'Submitted') &&
              targetStudents.some(st => (st.studentProfile?.id || st.id) === s.studentId)
            ).length;
            const completionPct = totalEnrolled > 0 ? Math.min(100, Math.round((completedCount / totalEnrolled) * 100)) : 0;

            // Status border accent
            const isFullyCompleted = completionPct === 100;
            const isStarted = completedCount > 0;
            const statusColor = isFullyCompleted ? 'border-l-emerald-400' : isStarted ? 'border-l-indigo-500' : 'border-l-amber-400';

            return (
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(i * 0.05, 0.3) }}
                key={hw.id}
                className={`group border border-slate-100 rounded-2xl p-5 hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100 transition-all bg-white flex flex-col md:flex-row md:items-center justify-between gap-6 border-l-4 ${statusColor}`}
              >
                <div className="flex items-start gap-4 flex-1">
                  <div className="p-3 rounded-xl bg-blue-50 text-blue-700 mt-1 shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-slate-800 text-lg group-hover:text-blue-700 transition-colors">{hw.title}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-medium">
                      <span className="flex items-center gap-1 text-blue-700 font-bold bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-lg"><BookOpen className="w-3.5 h-3.5" /> {hw.subject}</span>
                      <span className="flex items-center gap-1 bg-slate-50 border border-slate-200 px-2.5 py-0.5 rounded-lg text-slate-600 font-bold"><Users className="w-3.5 h-3.5 text-slate-500" /> {batchName}</span>
                      <span className="flex items-center gap-1 text-slate-500"><Calendar className="w-3.5 h-3.5 text-slate-500" /> Due: {hw.dueDate}</span>
                    </div>
                    {hw.instructions && (
                      <p className="text-xs text-slate-500 mt-2 line-clamp-2 italic">"{hw.instructions}"</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-6 shrink-0">
                  <div className="w-36 space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-slate-500">Progress</span>
                      <span className="text-blue-700">{completedCount}/{totalEnrolled} ({completionPct}%)</span>
                    </div>
                    <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                      <div 
                        style={{ width: `${completionPct}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${
                          completionPct === 100 ? 'bg-emerald-400' : 
                          completionPct < 40 ? 'bg-amber-400' : 'bg-indigo-500'
                        }`}
                      />
                    </div>
                  </div>

                  <button 
                    onClick={() => openEvalModal(hw)}
                    className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-100 px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <Eye className="w-4 h-4" /> View Submissions
                  </button>

                  {['admin', 'superadmin'].includes(userRole || '') && (
                    <button 
                      onClick={() => handleDeleteHomework(hw.id)}
                      className="p-2 text-slate-500 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors"
                      title="Delete Homework"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
        )}
      </div>

      {/* Assign Homework Slide-over Drawer */}
      <AnimatePresence>
        {isAssignModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsAssignModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, x: '100%' }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md  z-50 shadow-2xl flex flex-col border-l border-slate-100" style={{ background: "var(--background)" }}
            >
              <form onSubmit={handleAssignHomework} className="flex flex-col h-full">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <h2 className="text-xl font-bold text-slate-800">Assign New Homework</h2>
                  <button 
                    type="button"
                    onClick={() => setIsAssignModalOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 flex-1 overflow-y-auto space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1.5">Assignment Title</label>
                    <input 
                      type="text" 
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Chapter 4 Exercises" 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all text-slate-800 placeholder:text-slate-500 font-medium text-sm" 
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1.5">Subject</label>
                      <select 
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all text-slate-800 font-bold text-sm"
                      >
                        <option value="">Select subject...</option>
                        {subjects.map((s: any) => (
                          <option key={s.id} value={s.name}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-800 mb-1.5">Target Batch</label>
                      <select 
                        value={batchId}
                        onChange={(e) => setBatchId(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all text-slate-800 font-bold text-sm"
                      >
                        <option value="">All Batches</option>
                        {batches.map((b: any) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1.5">Due Date & Time</label>
                    <input 
                      type="datetime-local" 
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all text-slate-800 font-bold text-sm" 
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-1.5">Description / Instructions</label>
                    <textarea 
                      rows={4} 
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Add instructions for students..." 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all resize-none text-slate-800 placeholder:text-slate-500 text-sm"
                    ></textarea>
                  </div>
                </div>

                <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsAssignModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-slate-50 transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 text-sm disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Assign to Students
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Submissions & Evaluation Modal */}
      <AnimatePresence>
        {isEvalModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsEvalModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-3xl bg-white rounded-3xl z-50 shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-800">Evaluate Homework & Track Submissions</h2>
                  <div className="flex items-center gap-2 text-slate-500 text-xs mt-1.5 font-bold">
                    <span className="text-blue-700 font-extrabold bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">{selectedHomeworkForEval?.subject || 'General'}</span>
                    <span>•</span>
                    <span className="text-slate-600">{selectedHomeworkForEval?.title}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Calendar className="w-3.5 h-3.5" /> Due: {selectedHomeworkForEval?.dueDate ? selectedHomeworkForEval.dueDate.replace('T', ' ') : 'N/A'}
                    </span>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsEvalModalOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors bg-white shadow-sm"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 border-b border-slate-100 bg-white flex justify-between items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                  <input 
                    type="text" 
                    placeholder="Search student by name..." 
                    value={evalSearchTerm}
                    onChange={(e) => setEvalSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 w-full text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500 bg-slate-50"
                  />
                </div>
              </div>

              <div className="p-6 overflow-y-auto flex-1 max-h-[450px]">
                {(() => {
                  const hwBatchId = selectedHomeworkForEval?.batchId;
                  const targetBatchObj = batches.find(b => b.id === hwBatchId);
                  const targetBatchName = targetBatchObj ? targetBatchObj.name : (selectedHomeworkForEval?.Batch?.name || 'All Batches');

                  const modalStudents = students.filter(st => {
                    const matchesSearch = (st.name || st.studentProfile?.student_name || '').toLowerCase().includes(evalSearchTerm.toLowerCase());
                    if (!hwBatchId) return matchesSearch; // All Batches
                    const sBatches = st.studentProfile?.Batches || st.Batches || [];
                    const inBatchId = sBatches.some((b: any) => b.id === hwBatchId || b.name === hwBatchId);
                    const inClassName = targetBatchObj ? (st.studentProfile?.class_name || '').toLowerCase() === targetBatchObj.name.toLowerCase() : false;
                    return matchesSearch && (inBatchId || inClassName);
                  });

                  if (modalStudents.length === 0) {
                    return (
                      <p className="text-center py-10 text-slate-500 text-sm font-medium">
                        No enrolled students found in {targetBatchName}.
                      </p>
                    );
                  }

                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-4">Student Name</th>
                            <th className="py-3.5 px-4">Batch / Class</th>
                            <th className="py-3.5 px-4 text-center">Status</th>
                            <th className="py-3.5 px-4 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.06]">
                          {modalStudents.map(st => {
                            const sId = st.studentProfile?.id || st.id;
                            const name = st.name || st.studentProfile?.student_name || 'Student';
                            const sBatches = st.studentProfile?.Batches || st.Batches || [];
                            const displayClassName = sBatches.length > 0 ? sBatches[0].name : (targetBatchName !== 'All Batches' ? targetBatchName : 'Grade 10');
                            
                            const subObj = (selectedHomeworkForEval?.Submissions || []).find((sub: any) => sub.studentId === sId);
                            const currentStatus = subObj?.status || 'Pending';
                            const isCompleted = currentStatus === 'Completed' || currentStatus === 'Submitted';
                            const isToggling = togglingStudentId === sId;

                            return (
                              <tr key={sId} className={`hover:bg-blue-50/40 transition-colors ${isCompleted ? 'bg-emerald-50/50' : 'bg-rose-50/30'}`}>
                                <td className="py-3.5 px-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-xs shrink-0 shadow-sm">
                                      {name.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      <span className="font-bold text-slate-800 text-sm block">{name}</span>
                                      <span className="text-[11px] text-slate-500 font-medium">{st.mobile || st.email || 'Student'}</span>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className="bg-slate-50 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold border border-slate-200">
                                    {displayClassName}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-center">
                                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${
                                    isCompleted 
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-100 shadow-sm' 
                                      : 'bg-rose-50 text-rose-600 border-rose-100'
                                  }`}>
                                    {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> : <Clock className="w-3.5 h-3.5 text-rose-600" />}
                                    {isCompleted ? 'Completed' : 'Pending'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  {userRole !== 'parent' ? (
                                    <button
                                      onClick={() => handleToggleStudentCompletion(sId, currentStatus)}
                                      disabled={isToggling}
                                      className={`whitespace-nowrap px-4 py-2 rounded-xl text-xs font-extrabold transition-all border shadow-sm flex items-center gap-1.5 ml-auto disabled:opacity-50 ${
                                        isCompleted 
                                          ? 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200' 
                                          : 'bg-emerald-50 hover:bg-emerald-400/30 text-emerald-700 border-emerald-100'
                                      }`}
                                    >
                                      {isToggling ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : isCompleted ? (
                                        <>Mark Pending</>
                                      ) : (
                                        <><CheckCircle2 className="w-3.5 h-3.5" /> Mark Completed</>
                                      )}
                                    </button>
                                  ) : (
                                    <span className="text-slate-400 text-xs font-medium italic">Read-only</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

              <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
                {(() => {
                  const hwBatchId = selectedHomeworkForEval?.batchId;
                  const targetBatchObj = batches.find(b => b.id === hwBatchId);

                  const modalStudents = students.filter(st => {
                    if (!hwBatchId) return true; // All Batches
                    const sBatches = st.studentProfile?.Batches || st.Batches || [];
                    const inBatchId = sBatches.some((b: any) => b.id === hwBatchId || b.name === hwBatchId);
                    const inClassName = targetBatchObj ? (st.studentProfile?.class_name || '').toLowerCase() === targetBatchObj.name.toLowerCase() : false;
                    return inBatchId || inClassName;
                  });

                  const modalCompletedCount = (selectedHomeworkForEval?.Submissions || []).filter((s: any) => 
                    (s.status === 'Completed' || s.status === 'Submitted') &&
                    modalStudents.some(st => (st.studentProfile?.id || st.id) === s.studentId)
                  ).length;
                  const modalTotalEnrolled = modalStudents.length;

                  return (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
                        Total Completed: {modalCompletedCount} / {modalTotalEnrolled}
                      </span>
                    </div>
                  );
                })()}
                <button 
                  type="button"
                  onClick={() => setIsEvalModalOpen(false)}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 text-sm"
                >
                  Done & Refresh
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
