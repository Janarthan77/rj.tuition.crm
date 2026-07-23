"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, 
  Plus, 
  Search, 
  Trophy, 
  Award,
  Calendar,
  Users,
  MoreVertical,
  CheckCircle,
  X,
  Clock,
  BookOpen,
  Download,
  Share2
} from 'lucide-react';
import { api } from '@/lib/api';


export default function ExamsPage() {
  const [activeTab, setActiveTab] = useState('exams');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
  
  const [exams, setExams] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchExams = async () => {
    try {
      setLoading(true);
      const [examRes, batchRes, subjectRes] = await Promise.all([
        api.getExams(),
        api.getBatches().catch(() => ({ batches: [] })),
        api.getSubjects().catch(() => ({ subjects: [] })),
      ]);
      setExams(examRes.exams || examRes || []);
      setBatches(batchRes.batches || []);
      setSubjects(subjectRes.subjects || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Results Published': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Completed': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Scheduled': return 'bg-purple-100 text-purple-700 border-purple-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Exam Management</h1>
          <p className="text-slate-500 mt-1">Create exams, publish results, and generate report cards.</p>
        </div>
        
        <div className="flex bg-white p-1.5 rounded-full border border-slate-200 shadow-sm">
          {[
            { id: 'exams', label: 'Exams', icon: FileText },
            { id: 'rank', label: 'Rank List', icon: Trophy },
            { id: 'reports', label: 'Report Cards', icon: Award }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2 rounded-full text-sm font-medium transition-all ${
                activeTab === tab.id 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* EXAMS TAB */}
        {activeTab === 'exams' && (
          <motion.div 
            key="exams"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text" 
                  placeholder="Search exams..." 
                  className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-72"
                />
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-xl text-sm font-medium transition-colors shadow-sm flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create Exam
              </button>
            </div>

            {loading ? (
              <div className="text-slate-500 text-center py-10">Loading exams...</div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {exams.map((exam, i) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}
                  key={exam.id}
                  className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-lg hover:border-indigo-100 transition-all group relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-bl-full -mr-4 -mt-4 opacity-50 group-hover:scale-110 transition-transform"></div>
                  
                  <div className="flex justify-between items-start mb-4 relative z-10">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full border ${getStatusColor(exam.isPublished ? 'Results Published' : 'Scheduled')}`}>
                      {exam.isPublished ? 'Published' : 'Scheduled'}
                    </span>
                    <button className="text-slate-400 hover:text-slate-600 p-1">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </div>
                  
                  <h3 className="font-bold text-slate-800 text-xl mb-1 relative z-10">{exam.title}</h3>
                  <div className="flex items-center gap-2 text-indigo-600 text-sm font-medium mb-6 relative z-10">
                    <BookOpen className="w-4 h-4" /> {exam.Subject?.name || exam.subject || 'Subject'}
                  </div>

                  <div className="space-y-3 mb-6 relative z-10">
                    <div className="flex items-center gap-3 text-slate-500 text-sm">
                      <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center">
                        <Users className="w-4 h-4 text-slate-400" />
                      </div>
                      <span className="font-medium text-slate-700">{exam.batchId || exam.batch || 'All Batches'}</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-500 text-sm">
                      <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center">
                        <Calendar className="w-4 h-4 text-slate-400" />
                      </div>
                      <span>{exam.test_date}</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-500 text-sm">
                      <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center">
                        <Clock className="w-4 h-4 text-slate-400" />
                      </div>
                      <span>{exam.total_marks ? `${exam.total_marks} Marks` : 'N/A'}</span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 relative z-10 flex gap-2">
                    {!exam.isPublished && (
                      <button className="flex-1 bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 text-slate-600 py-2 rounded-xl text-sm font-medium transition-colors">
                        Manage
                      </button>
                    )}
                    {exam.isPublished && (
                      <button className="flex-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 py-2 rounded-xl text-sm font-medium transition-colors flex justify-center items-center gap-2">
                        View Analytics
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
            )}
          </motion.div>
        )}

        {/* RANK LIST TAB */}
        {activeTab === 'rank' && (
          <motion.div 
            key="rank"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
              <div className="flex flex-col md:flex-row justify-between md:items-center mb-8 gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-amber-100 text-amber-600 rounded-2xl">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Exam Leaderboard</h2>
                    <p className="text-slate-500 text-sm">Select an exam to view the rank list</p>
                  </div>
                </div>
                <select className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium w-64">
                  <option value="">Select an exam...</option>
                  {exams.filter(e => e.isPublished).map((e: any) => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-2 border-slate-100 text-slate-400 text-sm">
                      <th className="pb-4 font-medium pl-4 w-20">Rank</th>
                      <th className="pb-4 font-medium">Student Name</th>
                      <th className="pb-4 font-medium">Marks Obtained</th>
                      <th className="pb-4 font-medium">Grade</th>
                      <th className="pb-4 font-medium text-right pr-4">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Placeholder for real rank list data */}
                    {[].map((student: any, i) => (
                      <motion.tr 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        key={student.rank} 
                        className="border-b border-slate-50 hover:bg-slate-50 transition-colors group"
                      >
                        <td className="py-5 pl-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                            student.rank === 1 ? 'bg-amber-100 text-amber-600' :
                            student.rank === 2 ? 'bg-slate-200 text-slate-600' :
                            student.rank === 3 ? 'bg-orange-100 text-orange-800' : 'bg-slate-50 text-slate-500'
                          }`}>
                            {student.rank}
                          </div>
                        </td>
                        <td className="py-5 font-bold text-slate-700">{student.name}</td>
                        <td className="py-5 text-slate-600 font-medium">{student.marks}</td>
                        <td className="py-5">
                          <span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-sm font-bold border border-emerald-100">
                            {student.grade}
                          </span>
                        </td>
                        <td className="py-5 pr-4 text-right">
                          <button className="text-indigo-600 hover:text-indigo-800 text-sm font-medium hover:underline">
                            View Paper
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* REPORT CARDS TAB */}
        {activeTab === 'reports' && (
          <motion.div 
            key="reports"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col lg:flex-row gap-6"
          >
            {/* Filter Section */}
            <div className="w-full lg:w-1/3 space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <Search className="w-5 h-5 text-indigo-500" /> Generate Report Card
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Select Batch</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-600">
                      <option value="">All Batches</option>
                      {batches.map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Select Student</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-600">
                      <option value="">Select batch first...</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">Term / Semester</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all text-slate-600">
                      <option>First Term 2026</option>
                      <option>Mid-Term 2026</option>
                    </select>
                  </div>
                  <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium transition-colors mt-2 shadow-md shadow-indigo-200">
                    Generate Report
                  </button>
                </div>
              </div>
            </div>

            {/* Preview Section */}
            <div className="w-full lg:w-2/3 bg-slate-200/50 rounded-3xl p-8 flex items-center justify-center border border-slate-200 border-dashed relative overflow-hidden">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
              
              <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl p-8 relative z-10">
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-indigo-100 rounded-full mx-auto flex items-center justify-center mb-4">
                    <Award className="w-8 h-8 text-indigo-600" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Report Card Preview</h2>
                  <p className="text-slate-500 text-sm">Select a student from the filters and click Generate Report to preview the report card here.</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Exam Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsCreateModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white rounded-3xl p-8 z-50 shadow-2xl border border-slate-100"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-800">Create New Exam</h2>
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Exam Title</label>
                  <input type="text" placeholder="e.g. Mid-Term Mathematics" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-600 bg-white">
                      <option value="">Select a subject...</option>
                      {subjects.map((s: any) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Target Batch</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-600 bg-white">
                      <option value="">All Batches</option>
                      {batches.map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                    <input type="date" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Duration</label>
                    <select className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-600 bg-white">
                      <option>1 Hour</option>
                      <option>1.5 Hours</option>
                      <option>2 Hours</option>
                      <option>3 Hours</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-3">
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-600 font-medium hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors shadow-md shadow-indigo-200 flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" /> Save Exam
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
