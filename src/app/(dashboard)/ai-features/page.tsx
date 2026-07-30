"use client";

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  BrainCircuit, 
  FileSignature, 
  LineChart, 
  Banknote,
  ChevronRight,
  X,
  Bot,
  Zap,
  CheckCircle2,
  AlertCircle,
  TrendingUp
} from 'lucide-react';

export default function AIFeaturesPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['admin', 'superadmin'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
    }, 2000);
  };

  const AI_MODULES = [
    {
      id: 'performance',
      title: 'Student Performance Analysis',
      description: 'Predictive analytics on student grades, identifying at-risk students and recommending personalized learning paths.',
      icon: BrainCircuit,
      color: 'from-blue-500 to-indigo-600',
      bgLight: 'bg-blue-50 text-blue-600'
    },
    {
      id: 'paper',
      title: 'AI Question Paper Generator',
      description: 'Instantly generate balanced question papers based on curriculum, difficulty levels, and past exam patterns.',
      icon: FileSignature,
      color: 'from-fuchsia-500 to-purple-600',
      bgLight: 'bg-fuchsia-50 text-fuchsia-600'
    },
    {
      id: 'reports',
      title: 'AI Insights & Reports',
      description: 'Automated natural language summaries of your tuition center\'s overall health, attendance trends, and growth.',
      icon: LineChart,
      color: 'from-emerald-400 to-teal-500',
      bgLight: 'bg-teal-50 text-teal-600'
    },
    {
      id: 'fees',
      title: 'AI Fee Prediction',
      description: 'Forecast upcoming cash flows, detect potential defaulters early, and optimize fee collection strategies.',
      icon: Banknote,
      color: 'from-amber-400 to-orange-500',
      bgLight: 'bg-orange-50 text-orange-600'
    }
  ];

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Hero Header */}
      <div className="mb-10 relative overflow-hidden rounded-3xl bg-slate-900 p-10 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
        
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-indigo-500/20 rounded-lg backdrop-blur-sm border border-indigo-500/30">
              <Sparkles className="w-6 h-6 text-indigo-400" />
            </div>
            <span className="text-indigo-400 font-bold tracking-wider uppercase text-sm">Artificial Intelligence Hub</span>
          </div>
          <h1 className="text-4xl font-black text-white mb-4 tracking-tight">Supercharge Your Tuition Center with AI</h1>
          <p className="text-slate-300 text-lg leading-relaxed">
            Automate routine tasks, gain predictive insights, and offer personalized education experiences using our cutting-edge AI models trained specifically for educational institutes.
          </p>
        </div>
      </div>

      {/* Modules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {AI_MODULES.map((module, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={module.id}
            onClick={() => setActiveModal(module.id)}
            className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all cursor-pointer group flex flex-col h-full relative overflow-hidden"
          >
            <div className={`absolute top-0 right-0 w-32 h-32 rounded-bl-full -mr-8 -mt-8 opacity-10 group-hover:scale-125 transition-transform duration-500 bg-gradient-to-br ${module.color}`}></div>
            
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 shadow-sm border border-white/50 bg-gradient-to-br ${module.color}`}>
              <module.icon className="w-7 h-7 text-white" />
            </div>
            
            <h3 className="text-xl font-bold text-slate-800 mb-3 group-hover:text-indigo-600 transition-colors">
              {module.title}
            </h3>
            
            <p className="text-slate-500 flex-1 leading-relaxed">
              {module.description}
            </p>
            
            <div className="mt-6 flex items-center text-sm font-bold text-indigo-600 opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
              Launch Module <ChevronRight className="w-4 h-4 ml-1" />
            </div>
          </motion.div>
        ))}
      </div>

      {/* AI Modals */}
      <AnimatePresence>
        {activeModal && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setActiveModal(null)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-[5%] left-[5%] right-[5%] bottom-[5%] md:top-[10%] md:left-[15%] md:right-[15%] md:bottom-[10%] bg-white rounded-3xl z-50 shadow-2xl flex flex-col overflow-hidden border border-slate-100"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      {AI_MODULES.find(m => m.id === activeModal)?.title}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">AI-Powered Assistant</p>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveModal(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                
                {/* 1. PAPER GENERATOR */}
                {activeModal === 'paper' && (
                  <div className="max-w-3xl mx-auto space-y-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Zap className="w-4 h-4 text-amber-500"/> Configure Parameters</h3>
                      <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Subject</label>
                          <select className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-600">
                            <option>Mathematics</option>
                            <option>Physics</option>
                            <option>Chemistry</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Grade Level</label>
                          <select className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-600">
                            <option>Grade 10</option>
                            <option>Grade 11</option>
                            <option>Grade 12</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 mb-6">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Difficulty</label>
                          <select className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-600">
                            <option>Balanced (Default)</option>
                            <option>Easy</option>
                            <option>Hard</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">Total Marks</label>
                          <input type="number" defaultValue={50} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-600" />
                        </div>
                      </div>
                      <button 
                        onClick={handleGenerate}
                        disabled={isGenerating}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-bold shadow-md shadow-indigo-200 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                      >
                        {isGenerating ? (
                          <><Sparkles className="w-5 h-5 animate-spin" /> Generating Paper...</>
                        ) : (
                          <><Sparkles className="w-5 h-5" /> Generate Exam Paper</>
                        )}
                      </button>
                    </div>

                    <AnimatePresence>
                      {!isGenerating && activeModal === 'paper' && (
                        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm font-serif">
                          <div className="text-center mb-8 border-b-2 border-slate-800 pb-4">
                            <h1 className="text-2xl font-bold uppercase tracking-wider mb-2">Alpha Tuition Center</h1>
                            <h2 className="text-lg font-semibold text-slate-600">Mid-Term Examination: Mathematics</h2>
                            <p className="text-sm text-slate-500 mt-2">Time: 2 Hours | Max Marks: 50</p>
                          </div>
                          
                          <div className="space-y-6 text-slate-800">
                            <div>
                              <h3 className="font-bold text-lg mb-3 underline">Section A: Objective (10 Marks)</h3>
                              <p className="mb-2">1. If the roots of the quadratic equation \(ax^2+bx+c=0\) are equal, what is the discriminant? (1m)</p>
                              <p className="mb-2">2. Find the 10th term of the AP: 2, 7, 12, ... (1m)</p>
                              <p className="italic text-slate-400 text-sm mt-2">[AI generated 8 more questions...]</p>
                            </div>
                            
                            <div>
                              <h3 className="font-bold text-lg mb-3 underline">Section B: Short Answer (20 Marks)</h3>
                              <p className="mb-2">11. Prove that \(\sqrt{2}\) is an irrational number. (3m)</p>
                              <p className="mb-2">12. A tangent PQ at a point P of a circle of radius 5 cm meets a line through the centre O at a point Q so that OQ = 12 cm. Find length PQ. (3m)</p>
                              <p className="italic text-slate-400 text-sm mt-2">[AI generated 5 more questions...]</p>
                            </div>
                          </div>
                          
                          <div className="mt-8 pt-4 border-t border-slate-100 flex justify-end gap-3 font-sans">
                            <button className="px-4 py-2 text-indigo-600 font-bold hover:bg-indigo-50 rounded-lg transition-colors">Edit Manually</button>
                            <button className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-colors shadow-sm">Export to PDF</button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* 2. PERFORMANCE ANALYSIS */}
                {activeModal === 'performance' && (
                  <div className="max-w-4xl mx-auto space-y-6">
                    <div className="bg-indigo-900 text-white p-8 rounded-3xl relative overflow-hidden shadow-lg">
                      <div className="absolute right-0 top-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl"></div>
                      <h3 className="text-2xl font-black mb-2">Class Overview: Grade 10 Alpha</h3>
                      <p className="text-indigo-200 w-2/3">AI Analysis indicates a 15% improvement in Mathematics over the last month, but a slight dip in Physics scores. 4 students have been flagged as "At-Risk" and require immediate intervention.</p>
                      <button className="mt-6 bg-white text-indigo-900 px-5 py-2.5 rounded-xl font-bold text-sm shadow-md hover:bg-indigo-50 transition-colors">
                        Generate Intervention Plan
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-500"/> Top Improvers</h4>
                        <ul className="space-y-4">
                          {[
                            { name: 'Michael Brown', subject: 'Math', growth: '+22%' },
                            { name: 'Sarah Connor', subject: 'Physics', growth: '+18%' },
                            { name: 'David Chen', subject: 'Biology', growth: '+15%' }
                          ].map((s, i) => (
                            <li key={i} className="flex justify-between items-center p-3 bg-emerald-50/50 rounded-lg border border-emerald-100">
                              <span className="font-bold text-slate-700">{s.name} <span className="text-xs font-normal text-slate-500 ml-1">in {s.subject}</span></span>
                              <span className="text-emerald-600 font-black">{s.growth}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><AlertCircle className="w-4 h-4 text-rose-500"/> At-Risk Students</h4>
                        <ul className="space-y-4">
                          {[
                            { name: 'Alex Johnson', issue: 'Consistent drop in Physics', score: '-12%' },
                            { name: 'Emily Chen', issue: 'Low attendance & missed HW', score: 'Warning' }
                          ].map((s, i) => (
                            <li key={i} className="flex justify-between items-center p-3 bg-rose-50/50 rounded-lg border border-rose-100">
                              <div>
                                <span className="font-bold text-slate-700 block">{s.name}</span>
                                <span className="text-xs font-medium text-rose-500">{s.issue}</span>
                              </div>
                              <span className="text-rose-600 font-black bg-white px-2 py-1 rounded text-xs border border-rose-200">{s.score}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. AI REPORTS */}
                {activeModal === 'reports' && (
                  <div className="max-w-3xl mx-auto space-y-6">
                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
                      <div className="w-16 h-16 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <LineChart className="w-8 h-8" />
                      </div>
                      <h3 className="text-xl font-bold text-slate-800">Monthly Center Health Report</h3>
                      <p className="text-slate-500 text-sm mt-2 mb-6">AI generated executive summary for October 2026</p>
                      
                      <div className="text-left bg-slate-50 p-6 rounded-xl border border-slate-100 text-slate-700 leading-relaxed space-y-4">
                        <p><strong>Overview:</strong> The center has seen a healthy <span className="text-emerald-600 font-bold">12% growth in student enrollment</span> compared to last month. Overall attendance remains high at 94%.</p>
                        <p><strong>Academic Insights:</strong> Across all subjects, Mathematics shows the highest average score (82%). However, Grade 11 Physics scores have plummeted by 8% globally. <span className="text-indigo-600 font-medium">Recommendation: Arrange remedial classes or adjust the teaching pace for G11 Physics.</span></p>
                        <p><strong>Operational Efficiency:</strong> Teacher attendance is impeccable (99%). However, 15% of homework assignments in Biology are being submitted late, indicating potential curriculum overload.</p>
                      </div>
                      
                      <button className="mt-6 bg-teal-600 hover:bg-teal-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-md shadow-teal-200 flex items-center gap-2 mx-auto">
                        <Sparkles className="w-4 h-4"/> Generate New Report
                      </button>
                    </div>
                  </div>
                )}

                {/* 4. FEE PREDICTION */}
                {activeModal === 'fees' && (
                  <div className="max-w-4xl mx-auto space-y-6">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Predicted Cashflow (Nov)</p>
                        <h3 className="text-3xl font-black text-slate-800">$18,450</h3>
                        <p className="text-xs text-emerald-500 font-bold mt-2 flex items-center justify-center gap-1"><TrendingUp className="w-3 h-3"/> +5% vs Oct</p>
                      </div>
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Expected Defaulters</p>
                        <h3 className="text-3xl font-black text-rose-600">8</h3>
                        <p className="text-xs text-rose-500 font-bold mt-2">High probability of delay</p>
                      </div>
                      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-center">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Suggested Discount Strategy</p>
                        <h3 className="text-xl font-black text-indigo-600 mt-2">5% Early Bird</h3>
                        <p className="text-xs text-slate-500 mt-2">Can boost on-time payment by 20%</p>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                      <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><AlertCircle className="w-4 h-4 text-amber-500"/> AI Payment Risk Radar</h3>
                      <table className="w-full text-left">
                        <thead>
                          <tr className="text-xs font-bold text-slate-400 uppercase border-b border-slate-100">
                            <th className="pb-3">Parent Name</th>
                            <th className="pb-3">Due Amount</th>
                            <th className="pb-3">Risk Level</th>
                            <th className="pb-3 text-right">Suggested Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {[
                            { name: 'David Chen', amount: '$850', risk: 'High (85%)', action: 'Send SMS Reminder Now' },
                            { name: 'Sarah Johnson', amount: '$420', risk: 'Medium (45%)', action: 'Schedule Email for 28th' }
                          ].map((r, i) => (
                            <tr key={i}>
                              <td className="py-4 font-bold text-slate-700">{r.name}</td>
                              <td className="py-4 text-slate-600 font-medium">{r.amount}</td>
                              <td className="py-4">
                                <span className={`px-2 py-1 rounded text-xs font-bold ${r.risk.includes('High') ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'}`}>{r.risk}</span>
                              </td>
                              <td className="py-4 text-right">
                                <button className="text-indigo-600 text-sm font-bold hover:underline">{r.action}</button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
                
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
