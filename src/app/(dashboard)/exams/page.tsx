"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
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
  Loader2,
  Edit3,
  Trash2,
  Printer,
  Globe,
  Star
} from 'lucide-react';
import { api } from '@/lib/api';

export default function ExamsPage() {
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

  const [activeTab, setActiveTab] = useState('exams');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isMarksModalOpen, setIsMarksModalOpen] = useState(false);
  const [selectedExamForMarks, setSelectedExamForMarks] = useState<any>(null);
  
  const [exams, setExams] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Exam Form State
  const [examTitle, setExamTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [testDate, setTestDate] = useState('');
  const [totalMarks, setTotalMarks] = useState('100');
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Enter Marks Form State
  const [studentMarksMap, setStudentMarksMap] = useState<Record<string, string>>({});
  const [savingMarks, setSavingMarks] = useState(false);

  // Leaderboard / Rank List State
  const [selectedRankExamId, setSelectedRankExamId] = useState('');

  // Report Card State
  const [reportBatchId, setReportBatchId] = useState('');
  const [reportStudentId, setReportStudentId] = useState('');

  const fetchExams = async () => {
    try {
      setLoading(true);
      const [examRes, batchRes, subjectRes, studentRes] = await Promise.all([
        api.getExams().catch(() => ({ exams: [] })),
        api.getBatches().catch(() => ({ batches: [] })),
        api.getSubjects().catch(() => ({ subjects: [] })),
        api.getStudents().catch(() => ({ users: [] })),
      ]);

      const loadedExams = Array.isArray(examRes) ? examRes : (examRes.exams || []);
      const dbBatches = Array.isArray(batchRes) ? batchRes : (batchRes.batches || []);
      const dbSubjects = Array.isArray(subjectRes) ? subjectRes : (subjectRes.subjects || []);
      const dbStudents = Array.isArray(studentRes) ? studentRes : (studentRes.users || studentRes.students || []);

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

      setExams(loadedExams);
      setBatches(dbBatches);
      setSubjects(dbSubjects.length > 0 ? dbSubjects : fallbackSubjects);
      setStudents(dbStudents);

      if (loadedExams.length > 0 && !selectedRankExamId) {
        setSelectedRankExamId(loadedExams[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch exam dependencies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !testDate) return alert('Please enter exam title and test date');

    setSubmitting(true);
    try {
      await api.createExam({
        title: examTitle,
        subjectId: subjectId || null,
        batchId: batchId || null,
        test_date: testDate,
        total_marks: parseFloat(totalMarks) || 100,
        isPublished: false
      });

      setIsCreateModalOpen(false);
      setExamTitle('');
      setSubjectId('');
      setBatchId('');
      setTestDate('');
      setTotalMarks('100');
      fetchExams();
    } catch (err: any) {
      alert(err.message || 'Failed to create exam');
    } finally {
      setSubmitting(false);
    }
  };

  const openEnterMarksModal = (exam: any) => {
    setSelectedExamForMarks(exam);
    const marksMap: Record<string, string> = {};
    (exam.TestResult || []).forEach((resItem: any) => {
      if (resItem.student_id) {
        marksMap[resItem.student_id] = String(resItem.marks);
      }
    });
    setStudentMarksMap(marksMap);
    setIsMarksModalOpen(true);
  };

  const handleSaveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamForMarks) return;

    setSavingMarks(true);
    try {
      const resultsArray = Object.entries(studentMarksMap).map(([sId, val]) => ({
        student_id: sId,
        marks: parseFloat(val) || 0
      }));

      await api.updateExam({
        id: selectedExamForMarks.id,
        results: resultsArray
      });

      setIsMarksModalOpen(false);
      fetchExams();
    } catch (err: any) {
      alert(err.message || 'Failed to save marks');
    } finally {
      setSavingMarks(false);
    }
  };

  const handleTogglePublish = async (exam: any) => {
    try {
      await api.updateExam({
        id: exam.id,
        isPublished: !exam.isPublished
      });
      fetchExams();
    } catch (err: any) {
      alert(err.message || 'Failed to update exam status');
    }
  };

  const handleDeleteExam = async (id: string) => {
    if (!confirm('Are you sure you want to delete this exam and its test results?')) return;
    try {
      await api.deleteExam(id);
      fetchExams();
    } catch (err: any) {
      alert(err.message || 'Failed to delete exam');
    }
  };

  const getGrade = (percentage: number) => {
    if (percentage >= 90) return { grade: 'A+', color: 'text-emerald-700 bg-emerald-50' };
    if (percentage >= 80) return { grade: 'A', color: 'text-blue-300 bg-blue-500/10' };
    if (percentage >= 70) return { grade: 'B', color: 'text-blue-700 bg-blue-50' };
    if (percentage >= 60) return { grade: 'C', color: 'text-amber-700 bg-amber-50' };
    if (percentage >= 50) return { grade: 'D', color: 'text-amber-700 bg-amber-50' };
    return { grade: 'F', color: 'text-rose-600 bg-rose-50' };
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Results Published': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Scheduled': return 'bg-blue-50 text-blue-700 border-blue-100';
      default: return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  const filteredExams = exams.filter(e => 
    e.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.Subject?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Leaderboard Calculation
  const selectedRankExam = exams.find(e => e.id === selectedRankExamId);
  const examResultsList = (selectedRankExam?.TestResult || [])
    .map((resItem: any) => {
      const studentObj = students.find(s => (s.studentProfile?.id || s.id) === resItem.student_id) || resItem.Student;
      const studentName = studentObj?.student_name || studentObj?.name || 'Student';
      const className = studentObj?.class_name || studentObj?.studentProfile?.class_name || 'Standard 10';
      const marks = Number(resItem.marks || 0);
      const total = Number(selectedRankExam?.total_marks || 100);
      const percentage = Math.round((marks / total) * 100);
      return {
        id: resItem.id,
        studentName,
        className,
        marks,
        total,
        percentage
      };
    })
    .sort((a: any, b: any) => b.marks - a.marks);

  // Report Card Student Selection
  const reportCardStudents = students.filter(st => {
    if (!reportBatchId) return true;
    const stBatches = st.studentProfile?.Batches || st.Batches || [];
    return stBatches.some((b: any) => b.id === reportBatchId);
  });

  const selectedReportStudent = students.find(s => (s.studentProfile?.id || s.id) === reportStudentId);

  // Calculate Student's overall exam results for report card
  const studentExamsList = selectedReportStudent ? exams.filter(e => {
    const sId = selectedReportStudent.studentProfile?.id || selectedReportStudent.id;
    return (e.TestResult || []).some((tr: any) => tr.student_id === sId);
  }).map(e => {
    const sId = selectedReportStudent.studentProfile?.id || selectedReportStudent.id;
    const tr = (e.TestResult || []).find((r: any) => r.student_id === sId);
    const marks = tr?.marks || 0;
    const total = e.total_marks || 100;
    const pct = Math.round((marks / total) * 100);
    return {
      examTitle: e.title,
      subjectName: e.Subject?.name || 'General',
      date: e.test_date,
      marks,
      total,
      pct,
      gradeObj: getGrade(pct)
    };
  }) : [];

  const totalStudentMarks = studentExamsList.reduce((acc, curr) => acc + curr.marks, 0);
  const totalStudentMax = studentExamsList.reduce((acc, curr) => acc + curr.total, 0);
  const overallPct = totalStudentMax > 0 ? Math.round((totalStudentMarks / totalStudentMax) * 100) : 0;

  return (
    <div className="p-4 md:p-8 h-full min-h-screen" style={{ background: 'var(--background)' }}>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Exam Management</h1>
          <p className="text-slate-500 mt-1">Create exams, publish results, and generate report cards.</p>
        </div>
        
        <div className="flex bg-white p-1.5 rounded-2xl sm:rounded-full border border-slate-100 shadow-sm max-w-full overflow-x-auto custom-scrollbar shrink-0 whitespace-nowrap">
          {[
            { id: 'exams', label: 'Exams', icon: FileText },
            { id: 'rank', label: 'Rank List', icon: Trophy },
            { id: 'reports', label: 'Report Cards', icon: Award }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-5 py-2 rounded-xl sm:rounded-full text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 ${
                activeTab === tab.id 
                  ? 'bg-blue-50 text-blue-700 border border-blue-600' 
                  : 'text-slate-500 hover:text-slate-600 border border-transparent'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
                <input 
                  type="text" 
                  placeholder="Search exams..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2.5 rounded-full border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all w-full sm:w-72 text-slate-800 placeholder-slate-400"
                />
              </div>
              {['admin', 'teacher', 'superadmin'].includes(userRole || '') && (
                <button 
                  onClick={() => setIsCreateModalOpen(true)}
                  className="w-full sm:w-auto justify-center bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-md shadow-blue-500/25 hover:opacity-90 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Create Exam
                </button>
              )}
            </div>

            {loading ? (
              <div className="text-slate-500 text-center py-12 font-medium"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />Loading exams...</div>
            ) : filteredExams.length === 0 ? (
              <div className="text-slate-500 text-center py-12 font-medium">No exams found. Click "Create Exam" to schedule your first exam!</div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredExams.map((exam, i) => {
                const batchObj = batches.find(b => b.id === exam.batchId);
                const batchName = batchObj ? batchObj.name : 'All Batches';

                return (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: Math.min(i * 0.05, 0.3) }}
                    key={exam.id}
                    className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-lg hover:border-blue-100 border-t-2 border-t-blue-500 transition-all group relative flex flex-col justify-between overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-blue-600 to-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <span className={`text-xs font-extrabold px-3 py-1 rounded-full border ${getStatusColor(exam.isPublished ? 'Results Published' : 'Scheduled')}`}>
                          {exam.isPublished ? 'Published' : 'Scheduled'}
                        </span>
                        {['admin', 'superadmin'].includes(userRole || '') && (
                          <button 
                            onClick={() => handleDeleteExam(exam.id)}
                            className="text-slate-500 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                            title="Delete Exam"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      
                      <h3 className="font-bold text-slate-800 text-xl mb-1">{exam.title}</h3>
                      <div className="flex items-center gap-2 text-blue-700 text-sm font-bold mb-6">
                        <BookOpen className="w-4 h-4" /> {exam.Subject?.name || 'General Subject'}
                      </div>

                      <div className="space-y-3 mb-6">
                        <div className="flex items-center gap-3 text-slate-500 text-sm">
                          <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4 text-slate-500" />
                          </div>
                          <span className="font-bold text-slate-800">{batchName}</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-500 text-sm">
                          <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                            <Calendar className="w-4 h-4 text-slate-500" />
                          </div>
                          <span className="font-medium text-slate-600">{exam.test_date}</span>
                        </div>
                        <div className="flex items-center gap-3 text-slate-500 text-sm">
                          <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center shrink-0">
                            <Clock className="w-4 h-4 text-slate-500" />
                          </div>
                          <span className="font-bold text-slate-800">{exam.total_marks ? `${exam.total_marks} Marks` : '100 Marks'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                      {['admin', 'teacher', 'superadmin'].includes(userRole || '') && (
                        <>
                          <button 
                            onClick={() => openEnterMarksModal(exam)}
                            className="flex-1 bg-blue-50 hover:bg-blue-50 text-blue-700 border border-blue-100 font-bold py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Enter Marks
                          </button>
                          <button 
                            onClick={() => handleTogglePublish(exam)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                              exam.isPublished 
                                ? 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-100' 
                                : 'bg-emerald-50 hover:bg-emerald-50 text-emerald-700 border-emerald-100'
                            }`}
                            title={exam.isPublished ? 'Unpublish Results' : 'Publish Results'}
                          >
                            {exam.isPublished ? 'Unpublish' : 'Publish'}
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })}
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
            className="space-y-6"
          >
            <div className="bg-white rounded-3xl p-4 sm:p-8 border border-slate-100 shadow-slate-200">
              <div className="flex flex-col md:flex-row justify-between md:items-center mb-8 gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3.5 bg-amber-50 text-amber-700 border border-amber-100 rounded-2xl shadow-inner">
                    <Trophy className="w-7 h-7" />
                  </div>
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800">Exam Leaderboard</h2>
                    <p className="text-slate-500 text-sm">Select an exam to view the rank list</p>
                  </div>
                </div>
                <select 
                  value={selectedRankExamId}
                  onChange={(e) => setSelectedRankExamId(e.target.value)}
                  className="px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 font-bold text-sm min-w-[240px]"
                >
                  <option value="">Select an exam...</option>
                  {exams.map((e: any) => (
                    <option key={e.id} value={e.id}>{e.title}</option>
                  ))}
                </select>
              </div>

              {!selectedRankExam ? (
                <div className="text-center py-12 text-slate-500 font-medium">Please select an exam from the dropdown above to view its leaderboard.</div>
              ) : examResultsList.length === 0 ? (
                <div className="text-center py-12 text-slate-500 font-medium">No student marks entered for this exam yet. Click "Enter Marks" in the Exams tab to add scores!</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-500 text-xs uppercase font-extrabold bg-slate-50">
                        <th className="py-4 px-6">Rank</th>
                        <th className="py-4 px-6">Student Name</th>
                        <th className="py-4 px-6">Class / Batch</th>
                        <th className="py-4 px-6 text-center">Score</th>
                        <th className="py-4 px-6 text-right">Percentage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {examResultsList.map((row: any, idx: number) => {
                        const rankNum = idx + 1;
                        let rankBadge = null;
                        if (rankNum === 1) rankBadge = <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-extrabold"><Star className="w-3.5 h-3.5 fill-amber-400 text-amber-700" /> 1st Rank</span>;
                        else if (rankNum === 2) rankBadge = <span className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 text-slate-800 px-3 py-1 rounded-full text-xs font-extrabold"><Star className="w-3.5 h-3.5 fill-slate-300 text-slate-600" /> 2nd Rank</span>;
                        else if (rankNum === 3) rankBadge = <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-extrabold"><Star className="w-3.5 h-3.5 fill-amber-400 text-amber-700" /> 3rd Rank</span>;
                        else rankBadge = <span className="text-slate-500 font-bold text-sm">#{rankNum}</span>;

                        return (
                          <tr key={row.id} className="hover:bg-blue-50/40 transition-colors">
                            <td className="py-4 px-6">{rankBadge}</td>
                            <td className="py-4 px-6 font-bold text-slate-800 text-sm">{row.studentName}</td>
                            <td className="py-4 px-6 text-slate-500 text-xs font-medium">{row.className}</td>
                            <td className="py-4 px-6 text-center font-extrabold text-slate-800 text-sm">{row.marks} <span className="text-slate-500 font-normal text-xs">/ {row.total}</span></td>
                            <td className="py-4 px-6 text-right">
                              <span className="bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 rounded-lg text-xs font-extrabold">
                                {row.percentage}%
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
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
            <div className="w-full lg:w-1/3 space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-slate-200">
                <h3 className="font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <Search className="w-5 h-5 text-blue-700" /> Generate Report Card
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-2">Select Batch</label>
                    <select 
                      value={reportBatchId}
                      onChange={(e) => {
                        setReportBatchId(e.target.value);
                        setReportStudentId('');
                      }}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 transition-all font-bold text-sm"
                    >
                      <option value="">All Batches</option>
                      {batches.map((b: any) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-slate-800 mb-2">Select Student</label>
                    <select 
                      value={reportStudentId}
                      onChange={(e) => setReportStudentId(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 transition-all font-bold text-sm"
                    >
                      <option value="">-- Choose a Student --</option>
                      {reportCardStudents.map((st: any) => {
                        const sId = st.studentProfile?.id || st.id;
                        const sName = st.name || st.studentProfile?.student_name || 'Student';
                        return (
                          <option key={sId} value={sId}>{sName}</option>
                        );
                      })}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="w-full lg:w-2/3 bg-[#f8faff] rounded-3xl p-8 flex items-center justify-center border border-slate-100 border-dashed relative overflow-hidden min-h-[450px]">
              {!selectedReportStudent ? (
                <div className="bg-white w-full max-w-lg rounded-3xl shadow-xl p-8 relative z-10 text-center py-12 border border-slate-100">
                  <div className="w-16 h-16 bg-blue-50 rounded-full mx-auto flex items-center justify-center mb-4 border border-blue-100">
                    <Award className="w-8 h-8 text-blue-700" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800 mb-2">Report Card Preview</h2>
                  <p className="text-slate-500 text-sm">Select a student from the filters on the left to generate and print their report card.</p>
                </div>
              ) : (
                <div className="bg-white w-full rounded-3xl shadow-2xl p-8 relative z-10 border border-slate-100 space-y-6">
                  {/* Official Header */}
                  <div className="flex justify-between items-start border-b border-slate-100 pb-6">
                    <div>
                      <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">ACADEMIC REPORT CARD</h2>
                      <p className="text-slate-500 text-xs font-medium mt-1">Official Student Assessment Record</p>
                    </div>
                    <button 
                      onClick={() => window.print()}
                      className="bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-slate-200 flex items-center gap-1.5"
                    >
                      <Printer className="w-4 h-4" /> Print / Save PDF
                    </button>
                  </div>

                  {/* Student Details Grid */}
                  <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-sm">
                    <div>
                      <span className="text-slate-500 text-xs font-bold uppercase block">Student Name</span>
                      <span className="font-extrabold text-slate-800 text-base">{selectedReportStudent.name || 'Student Name'}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 text-xs font-bold uppercase block">Class / Batch</span>
                      <span className="font-extrabold text-slate-800 text-base">{selectedReportStudent.studentProfile?.class_name || selectedReportStudent.Batches?.[0]?.name || 'Standard 10'}</span>
                    </div>
                  </div>

                  {/* Marks Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-500 text-xs uppercase font-extrabold bg-slate-50">
                          <th className="py-3 px-4">Subject</th>
                          <th className="py-3 px-4">Exam Title</th>
                          <th className="py-3 px-4 text-center">Marks</th>
                          <th className="py-3 px-4 text-right">Grade</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {studentExamsList.length === 0 ? (
                          <tr><td colSpan={4} className="text-center py-8 text-slate-500 font-medium">No exam scores logged for this student yet.</td></tr>
                        ) : (
                          studentExamsList.map((item, idx) => (
                            <tr key={idx} className="hover:bg-blue-50/40">
                              <td className="py-3 px-4 font-bold text-slate-800">{item.subjectName}</td>
                              <td className="py-3 px-4 text-slate-600 font-medium text-xs">{item.examTitle} ({item.date})</td>
                              <td className="py-3 px-4 text-center font-extrabold text-slate-800">{item.marks} / {item.total}</td>
                              <td className="py-3 px-4 text-right">
                                <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border ${item.gradeObj.color}`}>
                                  {item.gradeObj.grade}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary Footer */}
                  {studentExamsList.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 flex justify-between items-center bg-blue-50 p-4 rounded-2xl border border-blue-100">
                      <div>
                        <span className="text-xs font-bold text-blue-700 uppercase block">Overall Percentage</span>
                        <span className="text-2xl font-extrabold text-blue-700">{overallPct}%</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-blue-700 uppercase block">Overall Grade</span>
                        <span className={`px-4 py-1.5 rounded-xl text-base font-black inline-block mt-1 border ${getGrade(overallPct).color}`}>
                          {getGrade(overallPct).grade}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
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
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40"
              onClick={() => setIsCreateModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg bg-white rounded-3xl p-5 sm:p-8 z-50 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <form onSubmit={handleCreateExam}>
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 flex-shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-extrabold text-slate-800">Create New Exam</h2>
                      <p className="text-xs text-slate-500 font-medium">Schedule an examination for students</p>
                    </div>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Exam Title</label>
                    <input 
                      type="text" 
                      required
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      placeholder="e.g. Mid-Term Mathematics" 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all text-slate-800 placeholder-slate-400 text-sm font-medium" 
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Subject</label>
                      <select 
                        value={subjectId}
                        onChange={(e) => setSubjectId(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all text-slate-800 text-sm font-medium"
                      >
                        <option value="">Select a subject...</option>
                        {subjects.map((s: any) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Target Batch</label>
                      <select 
                        value={batchId}
                        onChange={(e) => setBatchId(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all text-slate-800 text-sm font-medium"
                      >
                        <option value="">All Batches</option>
                        {batches.map((b: any) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Test Date</label>
                      <input 
                        type="date" 
                        required
                        value={testDate}
                        onChange={(e) => setTestDate(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all text-slate-800 text-sm font-medium" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Total Marks</label>
                      <input 
                        type="number" 
                        value={totalMarks}
                        onChange={(e) => setTotalMarks(e.target.value)}
                        placeholder="100"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all text-slate-800 placeholder-slate-400 text-sm font-medium" 
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex flex-col-reverse sm:flex-row justify-end gap-3 border-t border-slate-100 pt-5">
                  <button 
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-slate-600 font-semibold hover:bg-slate-100 transition-colors text-sm text-center"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:opacity-95 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />} Save Exam
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Enter Marks Modal */}
      <AnimatePresence>
        {isMarksModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsMarksModalOpen(false)}
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 right-0 w-full max-w-xl bg-[#f8faff] z-50 shadow-2xl border-l border-slate-100 overflow-hidden flex flex-col"
            >
              <form onSubmit={handleSaveMarks} className="flex flex-col h-full">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
                  <div>
                    <h2 className="text-xl font-bold text-slate-800">Enter Exam Marks</h2>
                    <p className="text-slate-500 text-sm mt-1">{selectedExamForMarks?.title} • Total Marks: {selectedExamForMarks?.total_marks || 100}</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsMarksModalOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1">
                  {(() => {
                    const examBatchId = selectedExamForMarks?.batchId;
                    const targetBatchObj = batches.find(b => b.id === examBatchId);
                    const targetBatchName = targetBatchObj ? targetBatchObj.name.toLowerCase() : (examBatchId ? String(examBatchId).toLowerCase() : '');

                    const modalStudents = students.filter(st => {
                      if (!examBatchId) return true; // All Batches
                      const sBatches = st.studentProfile?.Batches || st.Batches || [];
                      const inBatchId = sBatches.some((b: any) => b.id === examBatchId || b.name === examBatchId);
                      const inClassName = targetBatchName ? (st.studentProfile?.class_name || '').toLowerCase() === targetBatchName : false;
                      return inBatchId || inClassName;
                    });

                    if (modalStudents.length === 0) {
                      return (
                        <div className="text-center py-8 text-slate-500 font-medium">
                          No students found enrolled in {targetBatchObj?.name || 'this batch'}.
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-4 divide-y divide-slate-50">
                        {modalStudents.map((st: any) => {
                          const sId = st.studentProfile?.id || st.id;
                          const sName = st.name || st.studentProfile?.student_name || 'Student';
                          const sBatches = st.studentProfile?.Batches || st.Batches || [];
                          const className = sBatches.length > 0 ? sBatches[0].name : (targetBatchObj?.name || 'Grade 10');

                          return (
                            <div key={sId} className="pt-3 flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50 border border-slate-100">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs">
                                  {sName.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <h4 className="font-bold text-slate-800 text-sm">{sName}</h4>
                                  <span className="text-xs text-slate-500 font-medium">{className}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <input 
                                  type="number" 
                                  min="0"
                                  max={selectedExamForMarks?.total_marks || 100}
                                  value={studentMarksMap[sId] || ''}
                                  onChange={(e) => setStudentMarksMap(prev => ({ ...prev, [sId]: e.target.value }))}
                                  placeholder="0"
                                  className="w-24 px-3 py-2 rounded-xl border border-slate-200 bg-white text-right font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 text-slate-800 placeholder-slate-400"
                                />
                                <span className="text-xs text-slate-500 font-bold">/ {selectedExamForMarks?.total_marks || 100}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                <div className="p-6 border-t border-slate-100 bg-white flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsMarksModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-slate-600 font-medium hover:bg-slate-50 transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={savingMarks}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold transition-colors shadow-lg shadow-blue-500/25 hover:shadow-blue-200 hover:opacity-90 flex items-center gap-2 text-sm disabled:opacity-50"
                  >
                    {savingMarks ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />} Save Marks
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
