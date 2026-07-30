'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CreditCard, 
  Download, 
  Search, 
  Filter, 
  Plus, 
  ArrowUpRight, 
  ArrowDownRight, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  X,
  Printer,
  Receipt,
  Edit,
  Edit2,
  BookOpen
} from 'lucide-react';

export default function FeesPage() {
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

  const [activeTab, setActiveTab] = useState('overview');
  const [isAddFeeModalOpen, setIsAddFeeModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Edit Fee Payment State
  const [editingFee, setEditingFee] = useState<any>(null);
  const [isEditFeeModalOpen, setIsEditFeeModalOpen] = useState(false);
  const [editTotalAmount, setEditTotalAmount] = useState('');
  const [editPaidAmount, setEditPaidAmount] = useState('');
  const [editPaymentDate, setEditPaymentDate] = useState('');

  // Edit Fee Structure State
  const [editingBatch, setEditingBatch] = useState<any>(null);
  const [isEditBatchFeeModalOpen, setIsEditBatchFeeModalOpen] = useState(false);
  const [batchFeeInput, setBatchFeeInput] = useState('');

  const [fees, setFees] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Collect Fee Form State
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [paymentDateInput, setPaymentDateInput] = useState(new Date().toISOString().split('T')[0]);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [remarksInput, setRemarksInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const fetchFeeData = async () => {
    setLoading(true);
    try {
      const [feeRes, studentRes, batchRes] = await Promise.all([
        api.getFees().catch(() => ({ fees: [] })),
        api.getStudents().catch(() => ({ users: [] })),
        api.getBatches().catch(() => ({ batches: [] }))
      ]);

      const loadedFees = Array.isArray(feeRes) ? feeRes : (feeRes.fees || []);
      const loadedStudents = (studentRes.users || []).filter((u: any) => u.role === 'student');
      const loadedBatches = Array.isArray(batchRes) ? batchRes : (batchRes.batches || []);

      setFees(loadedFees);
      setStudents(loadedStudents);
      setBatches(loadedBatches);
    } catch (err) {
      console.error('Error fetching fees:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeeData();
  }, []);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return alert('Please select a student');
    if (!amountInput || Number(amountInput) <= 0) return alert('Please enter a valid total fee amount');
    if (paidAmountInput === '' || Number(paidAmountInput) < 0) return alert('Please enter paid amount');

    setSubmitting(true);
    try {
      const totalAmount = Number(amountInput);
      const paidAmount = Number(paidAmountInput);
      const calculatedDue = Math.max(0, totalAmount - paidAmount);

      await api.createFee({
        student_id: selectedStudentId,
        amount: totalAmount,
        paid_amount: paidAmount,
        due_amount: calculatedDue,
        payment_date: paymentDateInput
      });

      setIsAddFeeModalOpen(false);
      setSelectedStudentId('');
      setAmountInput('');
      setPaidAmountInput('');
      setRemarksInput('');
      fetchFeeData();
    } catch (err: any) {
      alert(err.message || 'Failed to record fee payment');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditFeeModal = (fee: any) => {
    setEditingFee(fee);
    setEditTotalAmount(String(fee.amount || 0));
    setEditPaidAmount(String(fee.paid_amount || 0));
    setEditPaymentDate(fee.payment_date || new Date().toISOString().split('T')[0]);
    setIsEditFeeModalOpen(true);
  };

  const handleSaveEditedFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFee) return;

    setSubmitting(true);
    try {
      const total = Number(editTotalAmount);
      const paid = Number(editPaidAmount);
      const due = Math.max(0, total - paid);

      await api.updateFee({
        id: editingFee.id,
        amount: total,
        paid_amount: paid,
        due_amount: due,
        payment_date: editPaymentDate
      });

      setIsEditFeeModalOpen(false);
      fetchFeeData();
    } catch (err: any) {
      alert(err.message || 'Failed to update fee record');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditBatchFeeModal = (batch: any) => {
    setEditingBatch(batch);
    setBatchFeeInput(String(batch.fee || '1500'));
    setIsEditBatchFeeModalOpen(true);
  };

  const handleSaveBatchFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBatch) return;

    setSubmitting(true);
    try {
      await api.updateBatch({
        id: editingBatch.id,
        fee: batchFeeInput
      });

      setIsEditBatchFeeModalOpen(false);
      fetchFeeData();
    } catch (err: any) {
      alert(err.message || 'Failed to update batch fee structure');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    if (fees.length === 0) return alert('No fee transactions to export.');
    const headers = ['Receipt No', 'Student Name', 'Batch/Class', 'Payment Date', 'Total Amount', 'Paid Amount', 'Due Amount', 'Status'];
    const rows = fees.map(f => [
      `REC-${f.id?.slice(0, 6)}`,
      f.Student?.student_name || 'N/A',
      f.Student?.class_name || 'Standard 10',
      f.payment_date || 'N/A',
      f.amount || 0,
      f.paid_amount || 0,
      f.due_amount || 0,
      f.due_amount > 0 ? 'Pending' : 'Paid'
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Fee_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Dynamic Statistics Calculations
  const safeFees = Array.isArray(fees) ? fees : [];
  const totalCollected = safeFees.reduce((sum, f) => sum + (Number(f.paid_amount) || 0), 0);
  const totalOutstanding = safeFees.reduce((sum, f) => sum + (Number(f.due_amount) || 0), 0);
  const pendingInvoicesCount = safeFees.filter(f => (Number(f.due_amount) || 0) > 0).length;
  const activeFeeStructuresCount = Math.max(batches.length, 1);

  const filteredFees = safeFees.filter(f => {
    const sName = (f.Student?.student_name || '').toLowerCase();
    const searchMatch = sName.includes(searchTerm.toLowerCase()) || (f.id || '').includes(searchTerm);
    if (activeTab === 'dues') return searchMatch && (Number(f.due_amount) || 0) > 0;
    return searchMatch;
  });

  return (
    <div className="p-8 h-full  min-h-screen" style={{ background: "var(--background)" }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Fee Management</h1>
          <p className="text-slate-500 mt-1">Manage student fees, track outstanding dues, and edit fee structures.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-full hover:bg-slate-50 transition-all text-xs font-bold shadow-sm"
          >
            <Download className="w-4 h-4" /> Export Report
          </button>
          {['admin', 'superadmin'].includes(userRole || '') && (
            <button 
              onClick={() => setIsAddFeeModalOpen(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white rounded-full text-xs font-bold transition-all shadow-lg shadow-blue-500/25 hover:shadow-indigo-500/50"
            >
              <Plus className="w-4 h-4" /> Collect Fee
            </button>
          )}
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl border border-slate-100 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100">
          <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mb-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700" />
          </div>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Total Collected</h3>
          <p className="text-3xl font-black text-slate-800 mt-1">₹{totalCollected.toLocaleString()}</p>
          <span className="inline-flex items-center gap-1 mt-2 text-emerald-700 text-xs font-bold">
            <ArrowUpRight className="w-3.5 h-3.5" /> 100% Verified Payments
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-white p-6 rounded-2xl border border-slate-100 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100">
          <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center mb-3">
            <AlertCircle className="w-6 h-6 text-rose-600" />
          </div>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Outstanding Dues</h3>
          <p className="text-3xl font-black text-slate-800 mt-1">₹{totalOutstanding.toLocaleString()}</p>
          <span className="inline-flex items-center gap-1 mt-2 text-rose-600 text-xs font-bold">
            <ArrowDownRight className="w-3.5 h-3.5" /> Pending Balance Dues
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-6 rounded-2xl border border-slate-100 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100">
          <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center mb-3">
            <Clock className="w-6 h-6 text-amber-700" />
          </div>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Pending Invoices</h3>
          <p className="text-3xl font-black text-slate-800 mt-1">{pendingInvoicesCount}</p>
          <span className="inline-flex items-center gap-1 mt-2 text-amber-700 text-xs font-bold">
            Action Required
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white p-6 rounded-2xl border border-slate-100 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100">
          <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-3">
            <CreditCard className="w-6 h-6 text-blue-400" />
          </div>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Active Fee Structures</h3>
          <p className="text-3xl font-black text-slate-800 mt-1">{activeFeeStructuresCount}</p>
          <span className="inline-flex items-center gap-1 mt-2 text-blue-400 text-xs font-bold">
            Configured Plans
          </span>
        </motion.div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm flex-1 flex flex-col">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-100 mb-6">
          {[
            { id: 'overview', label: 'Recent Transactions' },
            { id: 'dues', label: 'Outstanding Dues' },
            { id: 'structures', label: 'Fee Structures' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-4 px-5 text-xs font-extrabold transition-all border-b-2 ${
                activeTab === tab.id 
                  ? 'border-blue-600 text-blue-700 bg-blue-50/30' 
                  : 'border-transparent text-slate-500 hover:text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search student name, ID or receipt..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-xs font-bold text-slate-800 placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Tab View Content */}
        {activeTab === 'structures' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-4">
            {batches.map(b => (
              <div key={b.id} className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4 hover:border-blue-100 transition-all">
                <div className="flex justify-between items-center">
                  <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-700" /> {b.name}
                  </h3>
                  <span className="bg-blue-50 text-blue-700 border border-blue-100 text-xs font-extrabold px-2.5 py-1 rounded-md">Monthly</span>
                </div>
                <p className="text-xs text-slate-500 font-medium">Class Timing: {b.timings}</p>
                <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
                  <div>
                    <span className="text-[11px] text-slate-500 font-extrabold uppercase block">Monthly Fee</span>
                    <span className="text-lg font-black text-slate-800">₹{Number(b.fee || 1500).toLocaleString()} / mo</span>
                  </div>
                  {['admin', 'superadmin'].includes(userRole || '') && (
                    <button
                      onClick={() => openEditBatchFeeModal(b)}
                      className="bg-white hover:bg-slate-50 text-blue-700 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1"
                    >
                      <Edit className="w-3.5 h-3.5" /> Edit Fee
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                  <th className="py-3.5 px-4">Student Details</th>
                  <th className="py-3.5 px-4">Batch / Class</th>
                  <th className="py-3.5 px-4">Receipt No.</th>
                  <th className="py-3.5 px-4">Payment Date</th>
                  <th className="py-3.5 px-4">Paid Amount</th>
                  <th className="py-3.5 px-4">Due Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <tr><td colSpan={8} className="text-center py-12 text-slate-500 font-medium"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />Loading fee records...</td></tr>
                ) : filteredFees.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-12 text-slate-500 font-medium">No fee transactions found. Click "Collect Fee" to record one!</td></tr>
                ) : (
                  filteredFees.map((f, i) => {
                    const studentName = f.Student?.student_name || 'Student';
                    const className = f.Student?.class_name || f.Student?.Batches?.[0]?.name || 'Standard 10';
                    const isFullyPaid = (Number(f.due_amount) || 0) <= 0;

                    return (
                      <tr key={f.id || i} className="hover:bg-blue-50/40 transition-colors group">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-xs shrink-0 shadow-sm">
                              {studentName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-extrabold text-slate-800 text-sm block">{studentName}</span>
                              <span className="text-[11px] text-slate-500 font-medium">ID: {f.student_id?.slice(0,8)}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="bg-slate-50 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold border border-slate-200">
                            {className}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-600">
                          REC-{f.id?.slice(0, 6).toUpperCase()}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-slate-500">
                          {f.payment_date || 'N/A'}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-black text-emerald-700">
                          ₹{Number(f.paid_amount || 0).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-black text-rose-600">
                          ₹{Number(f.due_amount || 0).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${
                            isFullyPaid ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-100'
                          }`}>
                            {isFullyPaid ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" /> : <Clock className="w-3.5 h-3.5 text-amber-700" />}
                            {isFullyPaid ? 'Paid' : 'Pending Due'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {['admin', 'superadmin'].includes(userRole || '') && (
                              <button 
                                onClick={() => openEditFeeModal(f)}
                                className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-xl transition-colors"
                                title="Edit Fee Payment / Update Due"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            )}
                            <button 
                              onClick={() => {
                                setSelectedReceipt(f);
                                setIsReceiptModalOpen(true);
                              }}
                              className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-100 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all shadow-sm flex items-center gap-1.5"
                            >
                              <Receipt className="w-3.5 h-3.5" /> View Receipt
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Collect Fee Modal */}
      <AnimatePresence>
        {isAddFeeModalOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsAddFeeModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white rounded-2xl p-8 z-50 shadow-2xl border border-slate-100"
            >
              <form onSubmit={handleRecordPayment}>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-extrabold text-slate-800">Collect Fee Payment</h2>
                  <button 
                    type="button"
                    onClick={() => setIsAddFeeModalOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Select Student *</label>
                    <select
                      required
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-sm bg-slate-50"
                    >
                      <option value="">-- Choose a Student --</option>
                      {students.map(st => {
                        const sId = st.studentProfile?.id || st.id;
                        const sName = st.name || st.studentProfile?.student_name || 'Student';
                        return (
                          <option key={sId} value={sId}>
                            {sName} ({st.mobile || st.email || 'Student'})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Total Fee Amount (₹) *</label>
                      <input 
                        type="number" 
                        required
                        min="1"
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        placeholder="e.g. 2000" 
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500 font-bold text-sm" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Paid Amount (₹) *</label>
                      <input 
                        type="number" 
                        required
                        min="0"
                        value={paidAmountInput}
                        onChange={(e) => setPaidAmountInput(e.target.value)}
                        placeholder="e.g. 2000" 
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500 font-bold text-sm" 
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Payment Date</label>
                      <input 
                        type="date" 
                        required
                        value={paymentDateInput}
                        onChange={(e) => setPaymentDateInput(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-sm" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Payment Mode</label>
                      <select 
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-sm"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI / Online Transfer">UPI / GPay</option>
                        <option value="Credit / Debit Card">Credit / Debit Card</option>
                        <option value="Bank Cheque">Bank Cheque</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Remarks / Month (Optional)</label>
                    <input 
                      type="text" 
                      value={remarksInput}
                      onChange={(e) => setRemarksInput(e.target.value)}
                      placeholder="e.g. July Tuition Fee" 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500 text-xs font-medium" 
                    />
                  </div>
                </div>

                <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsAddFeeModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-white transition-colors text-xs"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 text-xs disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null} Record Payment
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Edit Fee Payment Modal */}
      <AnimatePresence>
        {isEditFeeModalOpen && editingFee && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsEditFeeModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white rounded-2xl p-8 z-50 shadow-2xl border border-slate-100"
            >
              <form onSubmit={handleSaveEditedFee}>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800">Edit Fee Payment Record</h2>
                    <p className="text-slate-500 text-xs font-mono mt-0.5">REC-{editingFee.id?.slice(0,6).toUpperCase()} • {editingFee.Student?.student_name}</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsEditFeeModalOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Total Fee Amount (₹)</label>
                      <input 
                        type="number" 
                        required
                        min="1"
                        value={editTotalAmount}
                        onChange={(e) => setEditTotalAmount(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-sm" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Paid Amount (₹)</label>
                      <input 
                        type="number" 
                        required
                        min="0"
                        value={editPaidAmount}
                        onChange={(e) => setEditPaidAmount(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-sm" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Payment Date</label>
                    <input 
                      type="date" 
                      required
                      value={editPaymentDate}
                      onChange={(e) => setEditPaymentDate(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-sm" 
                    />
                  </div>
                </div>

                <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsEditFeeModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-white transition-colors text-xs"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 text-xs disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null} Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Edit Batch Fee Structure Modal */}
      <AnimatePresence>
        {isEditBatchFeeModalOpen && editingBatch && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsEditBatchFeeModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-2xl p-8 z-50 shadow-2xl border border-slate-100"
            >
              <form onSubmit={handleSaveBatchFee}>
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-800">Edit Fee Structure</h2>
                    <p className="text-slate-500 text-xs font-bold mt-0.5">{editingBatch.name} • {editingBatch.timings}</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsEditBatchFeeModalOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Monthly Tuition Fee Amount (₹) *</label>
                    <input 
                      type="number" 
                      required
                      min="0"
                      value={batchFeeInput}
                      onChange={(e) => setBatchFeeInput(e.target.value)}
                      placeholder="e.g. 1500" 
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-base placeholder:text-slate-500" 
                    />
                  </div>
                </div>

                <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsEditBatchFeeModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-white transition-colors text-xs"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 text-xs disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null} Save Fee Structure
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* View Printable Receipt Modal */}
      <AnimatePresence>
        {isReceiptModalOpen && selectedReceipt && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsReceiptModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-2xl p-8 z-50 shadow-2xl border border-slate-100 print:shadow-none print:bg-white"
            >
              <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">FEE RECEIPT</h2>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">REC-{selectedReceipt.id?.slice(0,6).toUpperCase()}</p>
                </div>
                <button 
                  onClick={() => setIsReceiptModalOpen(false)}
                  className="p-2 text-slate-500 hover:text-slate-600 rounded-full hover:bg-slate-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-100 border-dashed">
                  <span className="font-bold text-slate-500">Student Name:</span>
                  <span className="font-extrabold text-slate-800">{selectedReceipt.Student?.student_name || 'Student'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 border-dashed">
                  <span className="font-bold text-slate-500">Class / Batch:</span>
                  <span className="font-bold text-slate-800">{selectedReceipt.Student?.class_name || 'Standard 10'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 border-dashed">
                  <span className="font-bold text-slate-500">Payment Date:</span>
                  <span className="font-bold text-slate-800">{selectedReceipt.payment_date || 'N/A'}</span>
                </div>

                <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-2 mt-4">
                  <div className="flex justify-between text-slate-600 font-bold">
                    <span>Total Fee Amount:</span>
                    <span>₹{Number(selectedReceipt.amount || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-extrabold text-sm">
                    <span>Paid Amount:</span>
                    <span>₹{Number(selectedReceipt.paid_amount || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-rose-600 font-extrabold pt-2 border-t border-slate-100">
                    <span>Remaining Due:</span>
                    <span>₹{Number(selectedReceipt.due_amount || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-between items-center">
                <button 
                  onClick={() => window.print()}
                  className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 px-5 py-2.5 rounded-xl font-bold transition-all shadow-sm text-xs flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" /> Print Receipt
                </button>
                <button 
                  onClick={() => setIsReceiptModalOpen(false)}
                  className="px-5 py-2.5 text-slate-600 font-bold hover:bg-white rounded-xl text-xs"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
