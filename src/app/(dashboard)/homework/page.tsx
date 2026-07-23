"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BookOpen, 
  CheckCircle, 
  Clock, 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical,
  X,
  Calendar,
  Users,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { api } from '@/lib/api';

export default function HomeworkPage() {
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  
  const [homeworks, setHomeworks] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHomework = async () => {
    try {
      setLoading(true);
      const [hwRes, batchRes, subjectRes] = await Promise.all([
        api.getHomework(),
        api.getBatches().catch(() => ({ batches: [] })),
        api.getSubjects().catch(() => ({ subjects: [] })),
      ]);
      setHomeworks(hwRes.homework || hwRes || []);
      setBatches(batchRes.batches || []);
      setSubjects(subjectRes.subjects || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHomework();
  }, []);

  // Compute stats from fetched data
  const activeCount = homeworks.filter(h => h.status?.toLowerCase() === 'active').length;
  const completedCount = homeworks.filter(h => h.status?.toLowerCase() === 'completed').length;
  const avgCompletion = homeworks.length > 0
    ? Math.round(homeworks.reduce((sum, h) => sum + (h.completion || 0), 0) / homeworks.length)
    : 0;
  const pendingCount = homeworks.filter(h => h.status?.toLowerCase() !== 'completed').length;

  const STATS = [
    { label: 'Active Assignments', value: String(activeCount), icon: BookOpen, color: 'text-blue-600', bgColor: 'bg-blue-100' },
    { label: 'Avg. Completion', value: `${avgCompletion}%`, icon: CheckCircle, color: 'text-emerald-600', bgColor: 'bg-emerald-100' },
    { label: 'Pending Review', value: String(pendingCount), icon: Clock, color: 'text-amber-600', bgColor: 'bg-amber-100' },
  ];

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Homework Management</h1>
          <p className="text-slate-500 mt-1">Assign tasks, track progress, and evaluate submissions.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search assignments..." 
              className="pl-9 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-64 shadow-sm"
            />
          </div>
          <button 
            onClick={() => setIsAssignModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-200 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Assign Homework
          </button>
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
            className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm flex items-center gap-5"
          >
            <div className={`w-14 h-14 rounded-2xl ${stat.bgColor} flex items-center justify-center`}>
              <stat.icon className={`w-7 h-7 ${stat.color}`} />
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">{stat.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <h2 className="text-xl font-bold text-slate-800">Recent Assignments</h2>
          
          <div className="flex items-center gap-3">
            <div className="flex bg-slate-100 p-1 rounded-full">
              {['all', 'active', 'completed'].map(filter => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-all ${activeFilter === filter ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {filter}
                </button>
              ))}
            </div>
            <button className="p-2 border border-slate-200 rounded-full text-slate-500 hover:bg-slate-50 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-10 text-slate-500">Loading homework assignments...</div>
        ) : (
        <div className="space-y-4">
          {homeworks.filter(h => activeFilter === 'all' || h.status?.toLowerCase() === activeFilter).map((hw, i) => (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              key={hw.id}
              className="group border border-slate-100 rounded-2xl p-5 hover:border-indigo-100 hover:shadow-md transition-all bg-white"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                
                {/* Info Section */}
                <div className="flex items-start gap-4 flex-1">
                  <div className={`p-3 rounded-xl mt-1 ${
                    hw.status?.toLowerCase() === 'completed' ? 'bg-emerald-50 text-emerald-600' : 
                    hw.status?.toLowerCase() === 'upcoming' ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'
                  }`}>
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-slate-800 text-lg group-hover:text-indigo-600 transition-colors">{hw.title}</h3>
                      {hw.dueDate?.includes('Today') && (
                        <span className="flex items-center gap-1 text-xs font-semibold bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full">
                          <AlertCircle className="w-3 h-3" /> Due Soon
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <span className="flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> {hw.subject}</span>
                      <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /> {hw.batchId || hw.batch || 'All Batches'}</span>
                      <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4" /> {hw.dueDate}</span>
                    </div>
                  </div>
                </div>

                {/* Progress Section */}
                <div className="w-full md:w-64 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium text-slate-700">Completion</span>
                    <span className="font-bold text-indigo-600">{hw.completion || 0}%</span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${hw.completion || 0}%` }}
                      transition={{ duration: 1, delay: 0.2 + (i * 0.1) }}
                      className={`h-full rounded-full ${
                        (hw.completion || 0) === 100 ? 'bg-emerald-500' : 
                        (hw.completion || 0) < 30 ? 'bg-amber-500' : 'bg-indigo-500'
                      }`}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pl-4 border-l border-slate-100">
                  <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors" title="View Details">
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </div>

              </div>
            </motion.div>
          ))}
        </div>
        )}
      </div>

      {/* Assign Homework Modal */}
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
              initial={{ opacity: 0, scale: 0.95, x: '100%' }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95, x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md bg-white z-50 shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h2 className="text-xl font-bold text-slate-800">Assign New Homework</h2>
                <button 
                  onClick={() => setIsAssignModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 flex-1 overflow-y-auto space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Assignment Title</label>
                  <input type="text" placeholder="e.g. Chapter 4 Exercises" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                   <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Subject</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-600 bg-white">
                      <option value="">Select a subject...</option>
                      {subjects.map((s: any) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Target Batch</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-600 bg-white">
                      <option value="">All Batches</option>
                      {batches.map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Due Date & Time</label>
                  <input type="datetime-local" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-600" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Description / Instructions</label>
                  <textarea rows={4} placeholder="Add instructions for students..." className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none"></textarea>
                </div>

                <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer group">
                  <Plus className="w-6 h-6 text-slate-400 group-hover:text-indigo-500 mb-2 transition-colors" />
                  <span className="text-sm font-medium text-slate-600">Attach Resources (Optional)</span>
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-3">
                <button 
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-600 font-medium hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors shadow-md shadow-indigo-200">
                  Assign to Students
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
