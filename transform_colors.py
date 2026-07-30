import os
import re

files = [
  r'c:\Users\Admin\Documents\GitHub\rj.tuition.crm\src\app\(dashboard)\notes\page.tsx',
  r'c:\Users\Admin\Documents\GitHub\rj.tuition.crm\src\app\(dashboard)\communications\page.tsx',
  r'c:\Users\Admin\Documents\GitHub\rj.tuition.crm\src\app\(dashboard)\reports\page.tsx',
  r'c:\Users\Admin\Documents\GitHub\rj.tuition.crm\src\app\(dashboard)\settings\page.tsx',
]

for file_path in files:
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # Replacements
    content = content.replace('bg-[#080c17]', 'bg-slate-50')
    content = content.replace('bg-[#0d1526]', 'bg-[#f0f4ff]')
    content = content.replace('bg-[#111827]', 'bg-white')
    content = content.replace('bg-[#1a2236]', 'bg-white')
    content = content.replace('text-slate-100', 'text-slate-800')
    content = content.replace('text-slate-200', 'text-slate-800')
    content = content.replace('text-slate-300', 'text-slate-600')
    content = content.replace('text-slate-400', 'text-slate-500')
    content = content.replace('border-white/[0.08]', 'border-slate-100')
    content = content.replace('border-white/[0.06]', 'border-slate-100')
    content = content.replace('border-white/10', 'border-slate-200')
    
    content = content.replace('bg-indigo-500/10', 'bg-blue-50')
    content = content.replace('bg-indigo-500/15', 'bg-blue-50')
    content = content.replace('text-indigo-300', 'text-blue-700')
    content = content.replace('text-indigo-400', 'text-blue-700')
    content = content.replace('border-indigo-500/25', 'border-blue-100')
    content = content.replace('border-indigo-500/30', 'border-blue-100')
    content = content.replace('from-indigo-500 to-violet-600', 'from-blue-600 to-indigo-600')
    content = content.replace('shadow-indigo-500/30', 'shadow-blue-500/25')
    content = content.replace('shadow-indigo-500/40', 'shadow-blue-200')
    
    content = content.replace('bg-emerald-500/10', 'bg-emerald-50')
    content = content.replace('text-emerald-300', 'text-emerald-700')
    content = content.replace('text-emerald-400', 'text-emerald-700')
    content = content.replace('border-emerald-500/25', 'border-emerald-100')
    
    content = content.replace('bg-rose-500/10', 'bg-rose-50')
    content = content.replace('text-rose-300', 'text-rose-600')
    content = content.replace('text-rose-400', 'text-rose-600')
    content = content.replace('border-rose-500/25', 'border-rose-100')
    
    content = content.replace('bg-amber-500/10', 'bg-amber-50')
    content = content.replace('text-amber-300', 'text-amber-700')
    content = content.replace('text-amber-400', 'text-amber-700')
    content = content.replace('border-amber-500/25', 'border-amber-100')
    
    content = content.replace('hover:bg-white/[0.03]', 'hover:bg-blue-50/40')
    content = content.replace('hover:bg-white/[0.04]', 'hover:bg-blue-50/40')
    content = content.replace('hover:bg-white/5', 'hover:bg-slate-50')
    
    content = content.replace('bg-black/70 backdrop-blur-md', 'bg-slate-900/40 backdrop-blur-sm')
    content = content.replace('[color-scheme:dark]', '')
    content = content.replace('shadow-black/30', 'shadow-slate-200')
    content = content.replace('shadow-black/50', 'shadow-slate-200')

    # Page backgrounds
    content = content.replace('className="p-8 h-full bg-[#f0f4ff] min-h-screen"', 'className="p-8 h-full min-h-screen" style={{ background: "var(--background)" }}')
    content = content.replace('className="bg-[#f0f4ff] min-h-screen flex-1 w-full p-6 md:p-8 flex flex-col"', 'className="min-h-screen flex-1 w-full p-6 md:p-8 flex flex-col" style={{ background: "var(--background)" }}')
    content = content.replace('className="bg-[#f0f4ff] flex-1 w-full p-6 md:p-8 flex flex-col min-h-screen"', 'className="flex-1 w-full p-6 md:p-8 flex flex-col min-h-screen" style={{ background: "var(--background)" }}')
    
    # Reports Specific
    content = content.replace("COLORS = ['#6366f1', '#f43f5e']", "COLORS = ['#2563eb', '#ef4444']")
    content = content.replace('stroke="rgba(255,255,255,0.06)"', 'stroke="#f1f5f9"')
    content = content.replace('stroke="#6366f1"', 'stroke="#2563eb"')
    
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
        
print('Done processing first 4 files.')
