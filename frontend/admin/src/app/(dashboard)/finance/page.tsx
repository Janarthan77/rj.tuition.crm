'use client';
import { useState, useEffect } from 'react';
import { IndianRupee, TrendingDown, Users, PieChart as PieChartIcon, FileText, Plus, Download, Filter } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import { api } from '@/lib/api';

const tabs = [
  { id: 'income', label: 'Income', icon: IndianRupee },
  { id: 'expenses', label: 'Expenses', icon: TrendingDown },
  { id: 'salary', label: 'Teacher Salary', icon: Users },
  { id: 'profit-loss', label: 'Profit / Loss', icon: PieChartIcon },
  { id: 'monthly', label: 'Monthly Reports', icon: FileText },
];

export default function FinancePage() {
  const [activeTab, setActiveTab] = useState('income');
  const [isAddRecordModalOpen, setIsAddRecordModalOpen] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [recordType, setRecordType] = useState('income');
  
  const [fees, setFees] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [salaries, setSalaries] = useState<any[]>([]);
  const [profitLoss, setProfitLoss] = useState<any>(null);
  const [monthlyReports, setMonthlyReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFinance = async () => {
      setLoading(true);
      try {
        const [feeRes, expRes, salRes, plRes, mrRes] = await Promise.all([
          api.getFees().catch(() => ({ fees: [] })),
          api.getExpenses().catch(() => ({ expenses: [] })),
          api.getSalary().catch(() => ({ salary: [] })),
          api.getProfitLoss().catch(() => null),
          api.getMonthlyReports().catch(() => ({ reports: [] }))
        ]);
        setFees(feeRes.fees || feeRes || []);
        setExpenses(expRes.expenses || expRes || []);
        setSalaries(salRes.salary || salRes || []);
        setProfitLoss(plRes || null);
        setMonthlyReports(mrRes.reports || mrRes || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchFinance();
  }, []);

  // Compute Income
  let totalIncome = 0;
  fees.forEach(f => {
    totalIncome += (f.paid_amount || 0);
  });

  const chartDataArea = profitLoss?.chartData || [
    { name: 'Jan', income: totalIncome * 0.2, expense: 24000 },
    { name: 'Feb', income: totalIncome * 0.3, expense: 13980 },
    { name: 'Mar', income: totalIncome * 0.4, expense: 9800 },
    { name: 'Apr', income: totalIncome * 0.1, expense: 39080 },
    { name: 'May', income: totalIncome * 0.5, expense: 4800 },
    { name: 'Jun', income: totalIncome * 0.6, expense: 3800 },
    { name: 'Jul', income: totalIncome, expense: 4300 },  ];

  return (
    <div className="bg-white flex-1 w-full p-6 md:p-8 flex flex-col">
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Finance Management</h1>
          <p className="text-gray-500 mt-2">Track your tuition center's income, expenses, and overall profitability.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsFilterModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            <Filter className="w-4 h-4" /> Filter
          </button>
          <button 
            onClick={() => setIsAddRecordModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm hover:shadow-md active:scale-95"
          >
            <Plus className="w-4 h-4" /> Add Record
          </button>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-8 flex-1">
        {/* Sidebar Tabs */}
        <div className="w-full xl:w-64 shrink-0">
          <nav className="flex flex-row xl:flex-col space-x-2 xl:space-x-0 xl:space-y-1 overflow-x-auto pb-2 xl:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-600 shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'}`} />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-[500px]">
          {loading ? (
            <div className="flex justify-center items-center h-full text-gray-500">Loading finance data...</div>
          ) : (
            <>
          {activeTab === 'income' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Income Overview</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-5 border border-gray-100 rounded-2xl bg-emerald-50/50">
                  <p className="text-sm font-medium text-emerald-600">Total Income (This Month)</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">₹{totalIncome}</p>
                  <p className="text-xs text-emerald-600 font-medium mt-1">+8% from last month</p>
                </div>
                <div className="p-5 border border-gray-100 rounded-2xl bg-blue-50/50">
                  <p className="text-sm font-medium text-blue-600">Fee Collections</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">₹{totalIncome}</p>
                  <p className="text-xs text-blue-600 font-medium mt-1">100% of total income</p>
                </div>
                <div className="p-5 border border-gray-100 rounded-2xl bg-violet-50/50">
                  <p className="text-sm font-medium text-violet-600">Other Income</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">₹0</p>
                  <p className="text-xs text-violet-600 font-medium mt-1">Study materials, etc.</p>
                </div>
              </div>
              
              <div className="border border-gray-100 rounded-2xl overflow-hidden mt-6 shadow-sm">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                  <h4 className="font-semibold text-gray-700">Recent Income Records</h4>
                </div>
                <table className="w-full text-left">
                  <thead className="bg-white border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Source</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Reference</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {fees.slice(0,5).map((f, i) => (
                      <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 text-sm text-gray-500">{f.payment_date || 'N/A'}</td>
                        <td className="px-6 py-4 font-medium text-gray-800">Student Fee ({f.Student?.student_name || 'N/A'})</td>
                        <td className="px-6 py-4 text-sm text-gray-500">INV-{f.id?.slice(0,6) || '---'}</td>
                        <td className="px-6 py-4 text-right font-medium text-emerald-600">+₹{f.paid_amount || 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'expenses' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Expense Tracking</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-5 border border-gray-100 rounded-2xl bg-rose-50/50">
                  <p className="text-sm font-medium text-rose-600">Total Expenses (This Month)</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">₹{profitLoss?.total_expenses || 0}</p>
                  <p className="text-xs text-rose-600 font-medium mt-1">-5% from last month</p>
                </div>
                <div className="p-5 border border-gray-100 rounded-2xl bg-orange-50/50">
                  <p className="text-sm font-medium text-orange-600">Operations / Rent</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">₹{profitLoss?.operations_expense || 0}</p>
                </div>
                <div className="p-5 border border-gray-100 rounded-2xl bg-sky-50/50">
                  <p className="text-sm font-medium text-sky-600">Utilities / Misc</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">₹{profitLoss?.utilities_expense || 0}</p>
                </div>
              </div>
              
              <div className="border border-gray-100 rounded-2xl overflow-hidden mt-6 shadow-sm">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                  <h4 className="font-semibold text-gray-700">Recent Expenses</h4>
                </div>
                <table className="w-full text-left">
                  <thead className="bg-white border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Description</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {expenses.map((e, i) => (
                      <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 text-sm text-gray-500">{new Date(e.date || Date.now()).toLocaleDateString()}</td>
                        <td className="px-6 py-4 font-medium text-gray-800">{e.category}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">{e.description}</td>
                        <td className="px-6 py-4 text-right font-medium text-rose-500">-₹{e.amount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'salary' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Teacher Salary Management</h3>
              <div className="border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
                <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                  <h4 className="font-semibold text-gray-700">June 2026 Payroll</h4>
                  <button className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-2">
                    <Download className="w-4 h-4" /> Export Payroll
                  </button>
                </div>
                <table className="w-full text-left">
                  <thead className="bg-white border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Teacher Name</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Subject</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Classes Taken</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Salary</th>
                      <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {salaries.map((s, i) => (
                      <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-800">{s.teacher_name}</td>
                        <td className="px-6 py-4 text-sm text-gray-500">{s.subject}</td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-700">{s.classes_taken}</td>
                        <td className="px-6 py-4 font-medium text-gray-800">₹{s.total_salary}</td>
                        <td className="px-6 py-4 text-right">
                          {s.status === 'Pending' ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">Pending</span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Paid</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'profit-loss' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Profit & Loss Analysis</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                 <div className="p-5 border border-gray-100 rounded-2xl bg-white shadow-sm">
                  <p className="text-sm font-medium text-gray-500">Gross Income</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">₹{profitLoss?.gross_income || 0}</p>
                </div>
                 <div className="p-5 border border-gray-100 rounded-2xl bg-white shadow-sm">
                  <p className="text-sm font-medium text-gray-500">Total Expenses</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">₹{profitLoss?.total_expenses || 0}</p>
                </div>
                 <div className="p-5 border border-gray-100 rounded-2xl bg-white shadow-sm">
                  <p className="text-sm font-medium text-gray-500">Teacher Salaries</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">₹{profitLoss?.teacher_salaries || 0}</p>
                </div>
                 <div className="p-5 border-2 border-emerald-100 rounded-2xl bg-emerald-50 shadow-sm relative overflow-hidden">
                  <p className="text-sm font-medium text-emerald-700">Net Profit</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">₹{profitLoss?.net_profit || 0}</p>
                  <div className="absolute right-0 bottom-0 opacity-10">
                    <PieChartIcon className="w-24 h-24" />
                  </div>
                </div>
              </div>

              <div className="h-[400px] border border-gray-100 rounded-2xl p-6 shadow-sm">
                <h4 className="font-semibold text-gray-700 mb-6">Income vs Expenses (YTD)</h4>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartDataArea}>
                    <defs>
                      <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#888', fontSize: 12}} dx={-10} />
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <Area type="monotone" dataKey="income" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorIncome)" />
                    <Area type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorExpense)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activeTab === 'monthly' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h3 className="text-xl font-bold text-gray-800">Monthly Reports</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {monthlyReports.map((report, idx) => (
                  <div key={idx} className="border border-gray-100 bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow group cursor-pointer relative overflow-hidden">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-bold text-gray-800">{report.month}</h4>
                      <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">{report.status || 'Finalized'}</span>
                    </div>
                    <div className="space-y-2 mb-6">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Income:</span>
                        <span className="font-medium text-gray-800">₹{report.income}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">Expense:</span>
                        <span className="font-medium text-gray-800">₹{report.expense}</span>
                      </div>
                      <div className="flex justify-between text-sm pt-2 border-t border-gray-50">
                        <span className="text-gray-600 font-medium">Net Profit:</span>
                        <span className="font-bold text-emerald-600">₹{report.profit}</span>
                      </div>
                    </div>
                    <button className="w-full py-2 bg-gray-50 text-gray-600 rounded-lg text-sm font-medium group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors flex items-center justify-center gap-2">
                      <Download className="w-4 h-4" /> Download PDF
                    </button>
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
      {isAddRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800">Add Financial Record</h3>
              <button 
                onClick={() => setIsAddRecordModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Type Toggle */}
              <div className="flex p-1 bg-gray-100 rounded-xl">
                <button 
                  onClick={() => setRecordType('income')}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${recordType === 'income' ? 'bg-white text-emerald-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Income
                </button>
                <button 
                  onClick={() => setRecordType('expense')}
                  className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${recordType === 'expense' ? 'bg-white text-rose-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  Expense
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Amount (₹)</label>
                  <input 
                    type="number" 
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" 
                    placeholder="e.g. 5000" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Date</label>
                  <input 
                    type="date" 
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" 
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Category / Source</label>
                <select className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white text-gray-700">
                  {recordType === 'income' ? (
                    <>
                      <option>Student Fee</option>
                      <option>Study Material Sale</option>
                      <option>Other Income</option>
                    </>
                  ) : (
                    <>
                      <option>Rent</option>
                      <option>Utilities & Bills</option>
                      <option>Office Supplies</option>
                      <option>Marketing</option>
                      <option>Other Expense</option>
                    </>
                  )}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Reference / Description</label>
                <input 
                  type="text" 
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" 
                  placeholder="Optional details..." 
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
              <button 
                onClick={() => setIsAddRecordModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => setIsAddRecordModalOpen(false)}
                className={`px-6 py-2 text-white text-sm font-medium rounded-lg transition-colors ${recordType === 'income' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}
              >
                Save Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Modal */}
      {isFilterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-500" /> Filter Records
              </h3>
              <button 
                onClick={() => setIsFilterModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Time Period</label>
                <select className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white text-gray-700">
                  <option>This Month</option>
                  <option>Last Month</option>
                  <option>This Quarter</option>
                  <option>This Year</option>
                  <option>Custom Range...</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-gray-700">Record Type</label>
                <select className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all bg-white text-gray-700">
                  <option>All Records</option>
                  <option>Income Only</option>
                  <option>Expenses Only</option>
                </select>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
              <button 
                onClick={() => setIsFilterModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors"
              >
                Reset
              </button>
              <button 
                onClick={() => setIsFilterModalOpen(false)}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
