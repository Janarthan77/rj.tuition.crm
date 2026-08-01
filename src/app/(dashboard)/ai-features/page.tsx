"use client";

import React, { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { 
  Sparkles, 
  BrainCircuit, 
  FileSignature, 
  LineChart, 
  Banknote,
  Clock,
  Zap,
  Bot,
  ArrowRight,
  Cpu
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

  const AI_MODULES = [
    {
      id: 'performance',
      title: 'Student Performance AI',
      description: 'Predictive analytics on student grades, identifying at-risk students early and generating tailored learning paths.',
      icon: BrainCircuit,
      color: 'from-blue-500 to-indigo-600',
      tag: 'Predictive Analytics',
      status: 'Coming Soon'
    },
    {
      id: 'paper',
      title: 'AI Question Paper Generator',
      description: 'Instantly generate balanced exam question papers based on curriculum, difficulty levels, and past exam patterns.',
      icon: FileSignature,
      color: 'from-fuchsia-500 to-purple-600',
      tag: 'Exam Automation',
      status: 'Coming Soon'
    },
    {
      id: 'reports',
      title: 'AI Center Insights & Reports',
      description: 'Automated natural language summaries of your tuition center\'s overall academic health, attendance trends, and growth.',
      icon: LineChart,
      color: 'from-emerald-400 to-teal-500',
      tag: 'NLP Executive Reports',
      status: 'Coming Soon'
    },
    {
      id: 'fees',
      title: 'AI Fee Cashflow Predictor',
      description: 'Forecast upcoming cash flows, detect potential fee defaulters early, and optimize tuition fee collection strategies.',
      icon: Banknote,
      color: 'from-amber-400 to-orange-500',
      tag: 'Cashflow Radar',
      status: 'Coming Soon'
    }
  ];

  return (
    <div className="min-h-[calc(100vh-68px)] w-full p-4 md:p-8 flex flex-col justify-between" style={{ background: "var(--background)" }}>
      {/* Full-Width Hero Container */}
      <div className="w-full flex-1 flex flex-col justify-between rounded-3xl bg-slate-950 text-white p-5 sm:p-8 md:p-12 shadow-2xl relative overflow-hidden border border-slate-800 space-y-8">
        
        {/* Animated Mesh Backdrops */}
        <div className="absolute top-0 right-0 -mr-24 -mt-24 w-[500px] h-[500px] bg-indigo-600/25 rounded-full blur-3xl pointer-events-none animate-pulse"></div>
        <div className="absolute bottom-0 left-0 -ml-24 -mb-24 w-[500px] h-[500px] bg-purple-600/25 rounded-full blur-3xl pointer-events-none"></div>

        {/* Top Header */}
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/80 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-500/20 rounded-2xl border border-indigo-400/30 backdrop-blur-md shrink-0">
              <Cpu className="w-6 h-6 text-indigo-400 animate-pulse" />
            </div>
            <div>
              <span className="text-indigo-400 font-extrabold text-xs uppercase tracking-widest block">Artificial Intelligence Hub</span>
              <span className="text-white font-extrabold text-sm">Smart Education & Operational Intelligence</span>
            </div>
          </div>
          <div className="inline-flex items-center gap-2 bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-extrabold px-4 py-2 rounded-full uppercase tracking-wider shadow-inner shrink-0 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
            Coming Soon • Active R&D
          </div>
        </div>

        {/* Center Content */}
        <div className="relative z-10 space-y-6 max-w-4xl">
          <h1 className="text-2xl sm:text-4xl md:text-6xl font-black tracking-tight text-white leading-tight" style={{ color: '#ffffff' }}>
            AI Assistant & Academic Hub <br className="hidden md:block" />
            <span className="text-indigo-400">In Active Development</span>
          </h1>

          <p className="text-slate-300 text-base md:text-lg font-medium leading-relaxed max-w-3xl">
            We are engineering next-gen artificial intelligence tools designed specifically for tuition center growth. Automated exam paper creation, student risk prediction, and automated executive reports are coming soon!
          </p>

          <div className="pt-4 flex flex-wrap items-center gap-3 text-xs font-extrabold text-slate-300">
            <span className="flex items-center gap-2 bg-white/10 px-4 py-2.5 rounded-2xl backdrop-blur-md border border-white/10">
              <Bot className="w-4 h-4 text-indigo-400" /> Automated Exam Generator
            </span>
            <span className="flex items-center gap-2 bg-white/10 px-4 py-2.5 rounded-2xl backdrop-blur-md border border-white/10">
              <Zap className="w-4 h-4 text-amber-400" /> Predictive Learning Analytics
            </span>
            <span className="flex items-center gap-2 bg-white/10 px-4 py-2.5 rounded-2xl backdrop-blur-md border border-white/10">
              <Sparkles className="w-4 h-4 text-purple-400" /> Smart Fee Risk Radar
            </span>
          </div>
        </div>

        {/* Full-Width AI Modules Grid */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
          {AI_MODULES.map((module) => (
            <div 
              key={module.id}
              className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 hover:border-indigo-500/50 hover:bg-slate-900 transition-all flex flex-col justify-between space-y-4 group shadow-xl"
            >
              <div>
                <div className="flex justify-between items-center mb-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg bg-gradient-to-br ${module.color}`}>
                    <module.icon className="w-6 h-6 text-white" />
                  </div>
                  <span className="bg-white/10 text-slate-300 border border-white/10 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider">
                    {module.status}
                  </span>
                </div>
                
                <h3 className="text-lg font-extrabold text-white mb-2" style={{ color: '#ffffff' }}>
                  {module.title}
                </h3>
                
                <p className="text-slate-300 text-xs font-medium leading-relaxed">
                  {module.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-indigo-400">
                <span className="text-[11px] text-slate-400 font-mono">{module.tag}</span>
                <span className="flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Preview <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
