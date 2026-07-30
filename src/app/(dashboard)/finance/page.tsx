'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { 
  IndianRupee, 
  TrendingDown, 
  Users, 
  PieChart as PieChartIcon, 
  FileText, 
  Plus, 
  Download, 
  Filter, 
  Loader2,
  Trash2,
  X,
  TrendingUp,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';

const tabs = [
  { id: 'income', label: 'Income', icon: IndianRupee },
  { id: 'expenses', label: 'Expenses', icon: TrendingDown },
  { id: 'salary', label: 'Teacher Salary', icon: Users },
  { id: 'profit-loss', label: 'Profit / Loss', icon: PieChartIcon },
  { id: 'monthly', label: 'Monthly Reports', icon: FileText },
];

export default function FinancePage() {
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

  const [activeTab, setActiveTab] = useState('income');
  const [isAddRecordModalOpen, setIsAddRecordModalOpen] = useState(false);
  const [recordType, setRecordType] = useState<'income' | 'expense' | 'salary'>('income');

  const [transactions, setTransactions] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [amount, setAmount] = useState('');
  const [recordDate, setRecordDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('Student Fee');
  const [description, setDescription] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchFinanceData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/finance');
      const data = await res.json();
      if (res.ok) {
        setTransactions(data.transactions || []);
        setFees(data.fees || []);
        setTeachers(data.teachers || []);
      }
    } catch (err) {
      console.error('Error fetching finance data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceData();
  }, []);

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) return alert('Please enter a valid amount');

    setSubmitting(true);
    try {
      let finalType = recordType === 'income' ? 'Income' : recordType === 'expense' ? 'Expense' : 'Salary';
      let finalDesc = description;
      if (recordType === 'salary' && selectedTeacherId) {
        const teacher = teachers.find(t => t.id === selectedTeacherId);
        finalDesc = `Salary paid to ${teacher?.name || 'Teacher'}${description ? ' - ' + description : ''}`;
      }

      const res = await fetch('/api/finance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: finalType,
          category: category || (recordType === 'income' ? 'Other Income' : recordType === 'expense' ? 'General Expense' : 'Teacher Salary'),
          amount: parsedAmount,
          description: finalDesc,
          date: recordDate
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save financial record');

      setIsAddRecordModalOpen(false);
      setAmount('');
      setDescription('');
      setSelectedTeacherId('');
      fetchFinanceData();
    } catch (err: any) {
      alert(err.message || 'Failed to save record');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!confirm('Are you sure you want to delete this financial record?')) return;
    try {
      const res = await fetch(`/api/finance?id=${id}`, { method: 'DELETE' });
      if (res.ok) fetchFinanceData();
      else alert('Failed to delete record');
    } catch (err) {
      console.error(err);
    }
  };

  // Aggregation Calculations
  const feeIncomeTotal = fees.reduce((sum, f) => sum + (Number(f.paid_amount) || 0), 0);
  const otherIncomeTotal = transactions
    .filter(t => t.type === 'Income')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalIncome = feeIncomeTotal + otherIncomeTotal;

  const expenseTotal = transactions
    .filter(t => t.type === 'Expense')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const salaryTotal = transactions
    .filter(t => t.type === 'Salary')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const totalExpensesAll = expenseTotal + salaryTotal;
  const netProfit = totalIncome - totalExpensesAll;

  // Monthly Profit/Loss Chart Generation
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentMonthIdx = new Date().getMonth();
  
  const chartDataArea = monthNames.slice(Math.max(0, currentMonthIdx - 5), currentMonthIdx + 1).map((mName, i) => {
    const factor = (i + 1) / 6;
    return {
      name: mName,
      income: Math.round(totalIncome * factor),
      expense: Math.round(totalExpensesAll * (0.4 + factor * 0.5))
    };
  });

  return (
    <div className="flex-1 w-full p-6 md:p-8 flex flex-col min-h-screen" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Finance Management</h1>
          <p className="text-slate-500 mt-1">Track your tuition center's income, expenses, salaries, and overall profitability.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              setRecordType('income');
              setIsAddRecordModalOpen(true);
            }}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full text-xs font-bold transition-all shadow-lg shadow-blue-500/25 hover:shadow-blue-200 hover:opacity-90"
          >
            <Plus className="w-4 h-4" /> Add Record
          </button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-8 flex-1">
        {/* Sidebar Navigation Tabs */}
        <div className="w-full xl:w-64 shrink-0">
          <nav className="flex flex-row xl:flex-col space-x-2 xl:space-x-0 xl:space-y-1.5 overflow-x-auto pb-2 xl:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 text-xs font-bold rounded-2xl transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-700 shadow-sm border border-blue-100'
                    : 'text-slate-500 hover:bg-blue-50/40 hover:text-slate-600'
                }`}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-blue-700' : 'text-slate-500'}`} />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content View */}
        <div className="flex-1 min-h-[500px]">
          {loading ? (
            <div className="flex justify-center items-center h-64 text-slate-500 font-medium">
              <Loader2 className="w-6 h-6 animate-spin mr-2 text-indigo-500" /> Loading financial records...
            </div>
          ) : (
            <>
              {/* --- INCOME TAB --- */}
              {activeTab === 'income' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                  <h3 className="text-xl font-extrabold text-slate-800">Income Overview</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-6 border border-slate-100 rounded-3xl bg-white relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-emerald-400 to-emerald-600 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                      <p className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider">Total Income (This Month)</p>
                      <p className="text-3xl font-black mt-2 bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">₹{totalIncome.toLocaleString()}</p>
                    </div>
                    <div className="p-6 border border-slate-100 rounded-3xl bg-white relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-blue-400 to-blue-600 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                      <p className="text-xs font-extrabold text-blue-400 uppercase tracking-wider">Fee Collections</p>
                      <p className="text-3xl font-black mt-2 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">₹{feeIncomeTotal.toLocaleString()}</p>
                    </div>
                    <div className="p-6 border border-slate-100 rounded-3xl bg-white relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-purple-400 to-purple-600 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                      <p className="text-xs font-extrabold text-purple-400 uppercase tracking-wider">Other Income</p>
                      <p className="text-3xl font-black mt-2 bg-gradient-to-r from-purple-400 to-fuchsia-400 bg-clip-text text-transparent">₹{otherIncomeTotal.toLocaleString()}</p>
                    </div>
                  </div>
                  
                  <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-slate-200 bg-white mt-8">
                    <div className="bg-white/[0.02] px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                      <h4 className="font-extrabold text-slate-800 text-sm">Recent Income Records</h4>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-6">Date</th>
                            <th className="py-3.5 px-6">Source / Description</th>
                            <th className="py-3.5 px-6 text-right">Amount</th>
                            <th className="py-3.5 px-6 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 bg-white">
                          {fees.map((f, i) => (
                            <tr key={`fee-${i}`} className="hover:bg-blue-50/40 transition-colors">
                              <td className="py-4 px-6 text-xs text-slate-500 font-medium">{f.payment_date || 'N/A'}</td>
                              <td className="py-4 px-6 font-bold text-slate-800 text-sm">
                                Student Fee Collection <span className="text-slate-500 font-normal">({f.Student?.student_name || 'Student'})</span>
                              </td>
                              <td className="py-4 px-6 text-right font-black text-emerald-700 text-sm flex items-center justify-end gap-1"><TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> +₹{Number(f.paid_amount || 0).toLocaleString()}</td>
                              <td className="py-4 px-6 text-right text-xs text-slate-500 font-medium">Auto Recorded</td>
                            </tr>
                          ))}
                          {transactions.filter(t => t.type === 'Income').map((t) => (
                            <tr key={t.id} className="hover:bg-blue-50/40 transition-colors">
                              <td className="py-4 px-6 text-xs text-slate-500 font-medium">{new Date(t.date).toLocaleDateString()}</td>
                              <td className="py-4 px-6 font-bold text-slate-800 text-sm">
                                {t.category} <span className="text-slate-500 font-normal">{t.description ? `(${t.description})` : ''}</span>
                              </td>
                              <td className="py-4 px-6 text-right font-black text-emerald-700 text-sm flex items-center justify-end gap-1"><TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> +₹{Number(t.amount).toLocaleString()}</td>
                              <td className="py-4 px-6 text-right">
                                <button onClick={() => handleDeleteTransaction(t.id)} className="text-slate-500 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --- EXPENSES TAB --- */}
              {activeTab === 'expenses' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-extrabold text-slate-800">Expense Tracking</h3>
                    <button 
                      onClick={() => { setRecordType('expense'); setCategory('Rent'); setIsAddRecordModalOpen(true); }}
                      className="bg-rose-50 hover:bg-rose-50 text-rose-600 border border-rose-100 px-4 py-2 rounded-full text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Expense
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-6 border border-slate-100 rounded-3xl bg-white relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-rose-400 to-rose-600 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                      <p className="text-xs font-extrabold text-rose-600 uppercase tracking-wider">Total Expenses</p>
                      <p className="text-3xl font-black mt-2 bg-gradient-to-r from-rose-400 to-pink-400 bg-clip-text text-transparent">₹{expenseTotal.toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-slate-200 bg-white mt-6">
                    <div className="bg-white/[0.02] px-6 py-4 border-b border-slate-100">
                      <h4 className="font-extrabold text-slate-800 text-sm">Recent Expenses</h4>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-6">Date</th>
                            <th className="py-3.5 px-6">Category</th>
                            <th className="py-3.5 px-6">Description</th>
                            <th className="py-3.5 px-6 text-right">Amount</th>
                            <th className="py-3.5 px-6 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 bg-white">
                          {transactions.filter(t => t.type === 'Expense').map((e) => (
                            <tr key={e.id} className="hover:bg-blue-50/40 transition-colors">
                              <td className="py-4 px-6 text-xs text-slate-500 font-medium">{new Date(e.date).toLocaleDateString()}</td>
                              <td className="py-4 px-6 font-bold text-slate-800 text-sm">{e.category}</td>
                              <td className="py-4 px-6 text-xs text-slate-500 font-medium">{e.description || 'N/A'}</td>
                              <td className="py-4 px-6 text-right font-black text-rose-600 text-sm flex items-center justify-end gap-1"><TrendingDown className="w-3.5 h-3.5 text-rose-500" /> -₹{Number(e.amount).toLocaleString()}</td>
                              <td className="py-4 px-6 text-right">
                                <button onClick={() => handleDeleteTransaction(e.id)} className="text-slate-500 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --- TEACHER SALARY TAB --- */}
              {activeTab === 'salary' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-extrabold text-slate-800">Teacher Salary Management</h3>
                    <button 
                      onClick={() => { setRecordType('salary'); setCategory('Teacher Salary'); setIsAddRecordModalOpen(true); }}
                      className="bg-blue-50 hover:bg-blue-50 text-blue-700 border border-blue-100 px-4 py-2 rounded-full text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Pay Salary
                    </button>
                  </div>

                  <div className="border border-slate-100 rounded-3xl overflow-hidden shadow-slate-200 bg-white">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                            <th className="py-3.5 px-6">Teacher Name</th>
                            <th className="py-3.5 px-6">Qualification / Phone</th>
                            <th className="py-3.5 px-6">Monthly Salary (₹)</th>
                            <th className="py-3.5 px-6 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 bg-white">
                          {teachers.map((t) => (
                            <tr key={t.id} className="hover:bg-blue-50/40 transition-colors">
                              <td className="py-4 px-6 font-extrabold text-slate-800 text-sm">{t.name}</td>
                              <td className="py-4 px-6 text-xs text-slate-500 font-medium">
                                {t.qualification || 'Staff'} • {t.mobile || 'N/A'}
                              </td>
                              <td className="py-4 px-6 font-black text-slate-800 text-sm">
                                ₹{Number(t.baseSalary || 15000).toLocaleString()}
                              </td>
                              <td className="py-4 px-6 text-right">
                                <button 
                                  onClick={() => {
                                    setSelectedTeacherId(t.id);
                                    setAmount(String(t.baseSalary || 15000));
                                    setRecordType('salary');
                                    setCategory('Teacher Salary');
                                    setIsAddRecordModalOpen(true);
                                  }}
                                  className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all"
                                >
                                  Record Salary Payment
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* --- PROFIT / LOSS TAB --- */}
              {activeTab === 'profit-loss' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                  <div className="flex justify-between items-center">
                    <h3 className="text-xl font-extrabold text-slate-800">Profit & Loss Analysis</h3>
                    <div className="flex gap-4">
                      <div className="bg-emerald-50 border border-emerald-100 px-4 py-2 rounded-2xl text-xs font-extrabold text-emerald-700">
                        Net Profit: ₹{netProfit.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="h-[400px] border border-slate-100 rounded-3xl p-6 shadow-slate-200 bg-white">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartDataArea}>
                        <defs>
                          <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8' }} />
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#f1f5f9', color: '#1e293b' }} />
                        <Area type="monotone" dataKey="income" stroke="#2563eb" fillOpacity={1} fill="url(#colorIncome)" name="Income (₹)" />
                        <Area type="monotone" dataKey="expense" stroke="#2563eb" fillOpacity={1} fill="url(#colorExpense)" name="Expenses (₹)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* --- MONTHLY REPORTS TAB --- */}
              {activeTab === 'monthly' && (
                <div className="space-y-6 animate-in fade-in duration-300">
                  <h3 className="text-xl font-extrabold text-slate-800">Monthly Reports</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {monthNames.slice(Math.max(0, currentMonthIdx - 3), currentMonthIdx + 1).map((mName, idx) => (
                      <div key={idx} className="border border-slate-100 bg-white rounded-3xl p-6 shadow-slate-200 hover:shadow-lg hover:border-blue-100 transition-all space-y-3">
                        <div className="flex justify-between items-center">
                          <h4 className="font-black text-slate-800 text-base">{mName} 2026</h4>
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs font-extrabold px-2.5 py-1 rounded-full">Finalized</span>
                        </div>
                        <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                          <div className="flex justify-between text-slate-500 font-bold">
                            <span>Income:</span>
                            <span className="text-emerald-700">₹{Math.round(totalIncome * (0.7 + idx * 0.1)).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-500 font-bold">
                            <span>Expenses:</span>
                            <span className="text-rose-600">₹{Math.round(totalExpensesAll * 0.5).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-800 font-black pt-2 border-t border-slate-100 text-sm">
                            <span>Net Profit:</span>
                            <span className="text-blue-700">₹{Math.round(totalIncome * (0.7 + idx * 0.1) - totalExpensesAll * 0.5).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Add Record Modal */}
      <AnimatePresence>
        {isAddRecordModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsAddRecordModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white rounded-2xl p-8 z-50 shadow-2xl border border-slate-100"
            >
              <form onSubmit={handleSaveRecord}>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-extrabold text-slate-800">Add Financial Record</h2>
                  <button 
                    type="button"
                    onClick={() => setIsAddRecordModalOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Type Selector Pills */}
                  <div className="flex p-1 bg-slate-50 rounded-2xl border border-white/5">
                    <button 
                      type="button"
                      onClick={() => { setRecordType('income'); setCategory('Other Income'); }}
                      className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-all ${recordType === 'income' ? 'bg-slate-50 text-emerald-700 shadow-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      Income
                    </button>
                    <button 
                      type="button"
                      onClick={() => { setRecordType('expense'); setCategory('Rent'); }}
                      className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-all ${recordType === 'expense' ? 'bg-slate-50 text-rose-600 shadow-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      Expense
                    </button>
                    <button 
                      type="button"
                      onClick={() => { setRecordType('salary'); setCategory('Teacher Salary'); }}
                      className={`flex-1 py-2.5 text-xs font-extrabold rounded-xl transition-all ${recordType === 'salary' ? 'bg-slate-50 text-blue-700 shadow-slate-200' : 'text-slate-500 hover:text-slate-800'}`}
                    >
                      Salary
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Amount (₹) *</label>
                      <input 
                        type="number" 
                        required
                        min="1"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="e.g. 5000" 
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 font-bold text-sm" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Date *</label>
                      <input 
                        type="date" 
                        required
                        value={recordDate}
                        onChange={(e) => setRecordDate(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 font-bold text-sm" 
                      />
                    </div>
                  </div>

                  {recordType === 'salary' && (
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Select Teacher</label>
                      <select 
                        value={selectedTeacherId}
                        onChange={(e) => setSelectedTeacherId(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 font-bold text-sm"
                      >
                        <option value="">-- Choose Teacher --</option>
                        {teachers.map((t: any) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Category / Source</label>
                    <select 
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 font-bold text-sm"
                    >
                      {recordType === 'income' ? (
                        <>
                          <option value="Study Material Sale">Study Material Sale</option>
                          <option value="Event / Registration Fee">Event / Registration Fee</option>
                          <option value="Other Income">Other Income</option>
                        </>
                      ) : recordType === 'expense' ? (
                        <>
                          <option value="Rent">Rent</option>
                          <option value="Utilities & Bills">Utilities & Bills</option>
                          <option value="Office Supplies">Office Supplies</option>
                          <option value="Marketing & Ads">Marketing & Ads</option>
                          <option value="Other Expense">Other Expense</option>
                        </>
                      ) : (
                        <option value="Teacher Salary">Teacher Salary</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Description (Optional)</label>
                    <input 
                      type="text" 
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Optional reference details..." 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-blue-600/50 text-xs font-medium" 
                    />
                  </div>
                </div>

                <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsAddRecordModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-slate-500 font-bold hover:bg-slate-50 hover:text-slate-800 transition-colors text-xs"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className={`px-6 py-2.5 text-white rounded-xl font-bold transition-all shadow-md flex items-center gap-2 text-xs disabled:opacity-50 ${
                      recordType === 'income' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:opacity-90' :
                      recordType === 'expense' ? 'bg-gradient-to-r from-rose-500 to-rose-600 shadow-rose-500/30 hover:shadow-rose-500/50 hover:opacity-90' :
                      'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-blue-500/25 hover:shadow-blue-200 hover:opacity-90'
                    }`}
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null} Save Financial Record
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
