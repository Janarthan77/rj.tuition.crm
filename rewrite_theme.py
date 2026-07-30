import os
import re

def process_file(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Colors
    content = content.replace('bg-[#080c17]', 'bg-white')
    content = content.replace('bg-[#0d1526]', 'bg-[#f8faff]')
    content = content.replace('bg-[#111827]', 'bg-white')
    content = content.replace('bg-[#1a2236]', 'bg-slate-50')
    content = content.replace('bg-[#1e2a40]', 'bg-slate-50')
    
    # Text
    content = content.replace('text-slate-100', 'text-slate-800')
    content = content.replace('text-slate-200', 'text-slate-800')
    content = content.replace('text-slate-300', 'text-slate-600')
    content = content.replace('text-slate-400', 'text-slate-500')
    
    # Borders
    content = content.replace('border-white/[0.08]', 'border-slate-100')
    content = content.replace('border-white/[0.06]', 'border-slate-100')
    content = content.replace('border-white/10', 'border-slate-200')
    content = content.replace('border-white/20', 'border-slate-200')
    
    # Indigo to Blue
    content = content.replace('bg-indigo-500/10', 'bg-blue-50')
    content = content.replace('bg-indigo-500/15', 'bg-blue-50')
    content = content.replace('bg-indigo-500/20', 'bg-blue-50')
    content = content.replace('bg-indigo-500/5', 'bg-blue-50')
    
    content = content.replace('text-indigo-300', 'text-blue-700')
    content = content.replace('text-indigo-400', 'text-blue-700')
    
    content = content.replace('border-indigo-500/25', 'border-blue-100')
    content = content.replace('border-indigo-500/30', 'border-blue-100')
    content = content.replace('border-indigo-500/20', 'border-blue-100')
    content = content.replace('border-indigo-500', 'border-blue-600')
    
    content = content.replace('from-indigo-500 to-violet-600', 'from-blue-600 to-indigo-600')
    
    content = content.replace('shadow-indigo-500/30', 'shadow-blue-500/25')
    content = content.replace('shadow-indigo-500/40', 'shadow-blue-500/25')
    content = content.replace('shadow-indigo-500/50', 'shadow-blue-200')
    content = content.replace('shadow-indigo-500/20', 'shadow-blue-200')
    
    # Emerald
    content = content.replace('bg-emerald-500/10', 'bg-emerald-50')
    content = content.replace('bg-emerald-500/20', 'bg-emerald-50')
    content = content.replace('text-emerald-300', 'text-emerald-700')
    content = content.replace('text-emerald-400', 'text-emerald-700')
    content = content.replace('border-emerald-500/25', 'border-emerald-100')
    content = content.replace('border-emerald-500/20', 'border-emerald-100')
    
    # Rose
    content = content.replace('bg-rose-500/10', 'bg-rose-50')
    content = content.replace('bg-rose-500/20', 'bg-rose-50')
    content = content.replace('text-rose-300', 'text-rose-600')
    content = content.replace('text-rose-400', 'text-rose-600')
    content = content.replace('border-rose-500/25', 'border-rose-100')
    
    # Amber/Orange
    content = content.replace('bg-amber-500/10', 'bg-amber-50')
    content = content.replace('bg-amber-500/20', 'bg-amber-50')
    content = content.replace('text-amber-300', 'text-amber-700')
    content = content.replace('text-amber-400', 'text-amber-700')
    content = content.replace('border-amber-500/20', 'border-amber-100')
    content = content.replace('border-amber-500/25', 'border-amber-100')
    
    content = content.replace('bg-orange-500/10', 'bg-amber-50')
    content = content.replace('text-orange-400', 'text-amber-700')
    content = content.replace('border-orange-500/25', 'border-amber-100')
    content = content.replace('fill-orange-400', 'fill-amber-400')
    
    # Purple -> Blue
    content = content.replace('bg-purple-500/10', 'bg-blue-50')
    content = content.replace('text-purple-300', 'text-blue-700')
    content = content.replace('border-purple-500/25', 'border-blue-100')
    
    # Misc
    content = content.replace('hover:bg-white/[0.03]', 'hover:bg-blue-50/40')
    content = content.replace('hover:bg-white/[0.04]', 'hover:bg-blue-50/40')
    content = content.replace('bg-white/10', 'bg-slate-50')
    content = content.replace('bg-white/5', 'bg-white')
    content = content.replace('hover:bg-white/10', 'hover:bg-slate-100')
    content = content.replace('hover:bg-white/20', 'hover:bg-slate-100')
    content = content.replace('bg-black/70 backdrop-blur-md', 'bg-slate-900/40 backdrop-blur-sm')
    content = content.replace(' [color-scheme:dark]', '')
    content = content.replace('[color-scheme:dark]', '')
    content = content.replace('shadow-black/30', 'shadow-slate-200')
    content = content.replace('shadow-black/40', 'shadow-slate-200')
    content = content.replace('shadow-black/50', 'shadow-slate-200')
    
    # Recharts specific
    content = re.sub(r'stroke="#(10b981|f43f5e|2563eb)"', 'stroke="#2563eb"', content)
    content = re.sub(r'stopColor="#(10b981|f43f5e|2563eb)"', 'stopColor="#2563eb"', content)
    content = content.replace('stroke="rgba(255,255,255,0.06)"', 'stroke="#f1f5f9"')
    content = content.replace("fill: '#64748b'", "fill: '#94a3b8'")
    content = content.replace("backgroundColor: '#111827'", "backgroundColor: '#ffffff'")
    content = content.replace("borderColor: 'rgba(255,255,255,0.08)'", "borderColor: '#f1f5f9'")
    content = content.replace("color: '#f1f5f9'", "color: '#1e293b'")

    # Specific fixes
    content = content.replace("fill-slate-300 text-slate-300", "fill-slate-400 text-slate-500")
    content = content.replace("border-t border-white/[0.08]", "border-t border-slate-100")
    content = content.replace("border-b border-white/[0.08]", "border-b border-slate-100")
    content = content.replace("border-l border-white/[0.08]", "border-l border-slate-100")
    content = content.replace("divide-white/[0.06]", "divide-slate-50")
    content = content.replace("divide-white/[0.08]", "divide-slate-50")
    
    # Tab specific logic in Exams
    content = content.replace("bg-indigo-500/5 text-indigo-400 border border-indigo-500", "bg-blue-50/30 text-blue-600 border-b-2 border-b-blue-600 border-transparent")

    # Text body
    content = content.replace("text-slate-500 placeholder-slate-500", "text-slate-800 placeholder-slate-400")
    content = content.replace("placeholder-slate-500", "placeholder-slate-400")
    content = content.replace("placeholder:text-slate-500", "placeholder:text-slate-400")
    
    # Add colored top border-t-2 per exam (border-t-blue-500)
    content = content.replace("bg-[#111827] rounded-3xl p-6 border border-white/[0.08] shadow-black/30 hover:shadow-lg hover:shadow-black/40 hover:border-indigo-500/30 transition-all group relative flex flex-col justify-between overflow-hidden", "bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-lg hover:border-blue-100 border-t-2 border-t-blue-500 transition-all group relative flex flex-col justify-between overflow-hidden")
    content = content.replace("bg-white rounded-3xl p-6 border border-slate-100 shadow-slate-200 hover:shadow-lg hover:shadow-slate-200 hover:border-blue-100 transition-all group relative flex flex-col justify-between overflow-hidden", "bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-lg hover:border-blue-100 border-t-2 border-t-blue-500 transition-all group relative flex flex-col justify-between overflow-hidden")

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

process_file(r'c:\Users\Admin\Documents\GitHub\rj.tuition.crm\src\app\(dashboard)\exams\page.tsx')
process_file(r'c:\Users\Admin\Documents\GitHub\rj.tuition.crm\src\app\(dashboard)\finance\page.tsx')
print('Replacement complete.')
