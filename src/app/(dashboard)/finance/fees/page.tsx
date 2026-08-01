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

import { calculateStudentFeeStatus } from '@/lib/feeCalculator';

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

  // Dynamic Statistics Calculations
  const isStudent = userRole === 'student';
  const isParent = userRole === 'parent';
  const isReadOnly = isStudent || isParent;

  const safeFees = Array.isArray(fees) ? fees : [];

  const studentFeeStatuses = React.useMemo(() => {
    return students.map(st => calculateStudentFeeStatus(st, safeFees));
  }, [students, safeFees]);

  const totalCollected = safeFees.reduce((sum, f) => sum + (Number(f.paid_amount) || 0), 0);
  const totalOutstanding = studentFeeStatuses.reduce((sum, s) => sum + s.outstandingDue, 0);
  const pendingInvoicesCount = studentFeeStatuses.filter(s => s.outstandingDue > 0).length;
  const activeFeeStructuresCount = Math.max(batches.length, 1);

  const handleGenerateBulkInvoices = async () => {
    if (!students.length) return alert('No students found to generate invoices.');
    if (!confirm(`Generate monthly fee invoices in Database for ${students.length} student(s)?`)) return;

    setLoading(true);
    try {
      const invoices = students.map((st: any) => {
        const sId = st.studentProfile?.id || st.id;
        const monthlyFee = Number(st.studentProfile?.Batches?.[0]?.fee || st.Batches?.[0]?.fee || 1500);
        return {
          student_id: sId,
          amount: monthlyFee,
          paid_amount: 0,
          due_amount: monthlyFee,
          payment_date: new Date().toISOString().split('T')[0]
        };
      });

      const res = await fetch('/api/fees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bulk: true, invoices })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate invoices');

      alert(`Successfully created ${data.count} fee invoices in Database!`);
      fetchFeeData();
    } catch (err: any) {
      alert(err.message || 'Failed to generate invoices');
    } finally {
      setLoading(false);
    }
  };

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


  const studentBatchIds = React.useMemo(() => {
    if (isStudent && session?.user?.id) {
      const studentObj = students.find((s: any) => s.id === session.user.id || s.userId === session.user.id || s.studentProfile?.userId === session.user.id);
      const sBatches = studentObj?.studentProfile?.Batches || studentObj?.Batches || [];
      return new Set(sBatches.map((b: any) => b.id));
    }
    return null;
  }, [students, isStudent, session?.user?.id]);

  const displayedBatches = React.useMemo(() => {
    if (isStudent && studentBatchIds && studentBatchIds.size > 0) {
      return batches.filter((b: any) => studentBatchIds.has(b.id));
    }
    return batches;
  }, [batches, isStudent, studentBatchIds]);

  const filteredDues = React.useMemo(() => {
    return studentFeeStatuses.filter(s => {
      const searchMatch = s.studentName.toLowerCase().includes(searchTerm.toLowerCase());
      return s.outstandingDue > 0 && searchMatch;
    });
  }, [studentFeeStatuses, searchTerm]);

  const filteredFees = safeFees.filter(f => {
    const sName = (f.Student?.student_name || '').toLowerCase();
    const searchMatch = sName.includes(searchTerm.toLowerCase()) || (f.id || '').includes(searchTerm);
    return searchMatch;
  });

  return (
    <div className="p-4 md:p-8 h-full min-h-screen" style={{ background: "var(--background)" }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Fee Management</h1>
          <p className="text-slate-500 mt-1">
            {isStudent ? 'View your fee payments, due status, and enrolled fee structure.' : 'Manage student fees, track outstanding dues, and edit fee structures.'}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
          <button 
            onClick={handleExportCSV}
            className="w-full sm:w-auto justify-center flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 text-slate-600 rounded-full hover:bg-slate-50 transition-all text-xs font-bold shadow-sm whitespace-nowrap"
          >
            <Download className="w-4 h-4" /> Export Report
          </button>
          {['admin', 'superadmin'].includes(userRole || '') && (
            <>
              <button 
                onClick={handleGenerateBulkInvoices}
                className="w-full sm:w-auto justify-center flex items-center gap-2 px-4 py-2.5 bg-blue-50 text-blue-700 border border-blue-100 rounded-full hover:bg-blue-100 transition-all text-xs font-bold shadow-sm whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" /> Generate Invoices in DB
              </button>
              <button 
                onClick={() => setIsAddFeeModalOpen(true)}
                className="w-full sm:w-auto justify-center flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white rounded-full text-xs font-bold transition-all shadow-lg shadow-blue-500/25 hover:shadow-indigo-500/50 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" /> Collect Fee
              </button>
            </>
          )}
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="bg-white p-6 rounded-2xl border border-slate-100 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100">
          <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center mb-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-700" />
          </div>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">{isStudent ? 'Total Paid' : 'Total Collected'}</h3>
          <p className="text-3xl font-black text-slate-800 mt-1">₹{totalCollected.toLocaleString()}</p>
          <span className="inline-flex items-center gap-1 mt-2 text-emerald-700 text-xs font-bold">
            <ArrowUpRight className="w-3.5 h-3.5" /> {isStudent ? 'Verified Payments' : '100% Verified Payments'}
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-white p-6 rounded-2xl border border-slate-100 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100">
          <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center mb-3">
            <AlertCircle className="w-6 h-6 text-rose-600" />
          </div>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">{isStudent ? 'My Balance Due' : 'Outstanding Dues'}</h3>
          <p className="text-3xl font-black text-slate-800 mt-1">₹{totalOutstanding.toLocaleString()}</p>
          <span className="inline-flex items-center gap-1 mt-2 text-rose-600 text-xs font-bold">
            <ArrowDownRight className="w-3.5 h-3.5" /> Pending Balance Dues
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white p-6 rounded-2xl border border-slate-100 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100">
          <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center mb-3">
            <Clock className="w-6 h-6 text-amber-700" />
          </div>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">{isStudent ? 'Payment Status' : 'Pending Invoices'}</h3>
          <p className="text-3xl font-black text-slate-800 mt-1">{isStudent ? (totalOutstanding > 0 ? 'Pending' : 'Cleared') : pendingInvoicesCount}</p>
          <span className="inline-flex items-center gap-1 mt-2 text-amber-700 text-xs font-bold">
            {isStudent ? (totalOutstanding > 0 ? 'Due Pending' : 'All Settled') : 'Action Required'}
          </span>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="bg-white p-6 rounded-2xl border border-slate-100 border-t-2 border-t-emerald-500 shadow-sm relative overflow-hidden hover:border-blue-100 hover:shadow-lg hover:shadow-blue-100">
          <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-3">
            <CreditCard className="w-6 h-6 text-blue-400" />
          </div>
          <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">{isStudent ? 'Monthly Fee Plan' : 'Active Fee Structures'}</h3>
          <p className="text-3xl font-black text-slate-800 mt-1">
            {isStudent ? `₹${Number(displayedBatches[0]?.fee || 1500).toLocaleString()}` : activeFeeStructuresCount}
          </p>
          <span className="inline-flex items-center gap-1 mt-2 text-blue-400 text-xs font-bold">
            {isStudent ? 'Enrolled Batch Fee' : 'Configured Plans'}
          </span>
        </motion.div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-3xl p-4 sm:p-8 border border-slate-100 shadow-sm flex-1 flex flex-col min-w-0">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-100 mb-6 overflow-x-auto custom-scrollbar no-scrollbar flex-nowrap shrink-0 whitespace-nowrap max-w-full">
          {[
            { id: 'overview', label: 'Recent Transactions' },
            { id: 'dues', label: 'Outstanding Dues' },
            { id: 'structures', label: 'Fee Structures' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-4 px-4 sm:px-5 text-xs font-extrabold transition-all border-b-2 shrink-0 whitespace-nowrap ${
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
            {displayedBatches.map(b => (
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
        ) : activeTab === 'dues' ? (
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-slate-50">
                  <th className="py-3.5 px-4">Student Details</th>
                  <th className="py-3.5 px-4">Batch / Class</th>
                  <th className="py-3.5 px-4">Total Expected</th>
                  <th className="py-3.5 px-4">Paid Amount</th>
                  <th className="py-3.5 px-4">Outstanding Due</th>
                  <th className="py-3.5 px-4">Rule Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-12 text-slate-500 font-medium"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />Loading fee dues...</td></tr>
                ) : filteredDues.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-slate-500 font-medium">No outstanding fee dues found. All student fees are up to date!</td></tr>
                ) : (
                  filteredDues.map((dueItem, i) => (
                    <tr key={dueItem.studentId || i} className="hover:bg-blue-50/40 transition-colors group">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-extrabold text-xs shrink-0 shadow-sm">
                            {dueItem.studentName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-extrabold text-slate-800 text-sm block">{dueItem.studentName}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="bg-slate-50 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold border border-slate-200">
                          {dueItem.className}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-bold text-slate-700">
                        ₹{dueItem.totalExpectedFee.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-bold text-emerald-700">
                        ₹{dueItem.totalPaid.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-black text-rose-600">
                        ₹{dueItem.outstandingDue.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold border ${
                          dueItem.isOverdue ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-amber-50 text-amber-700 border-amber-100'
                        }`}>
                          <Clock className="w-3.5 h-3.5" />
                          {dueItem.statusText}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {['admin', 'superadmin'].includes(userRole || '') && (
                          <button
                            onClick={() => {
                              setSelectedStudentId(dueItem.studentId);
                              setAmountInput(String(dueItem.monthlyFee));
                              setPaidAmountInput(String(dueItem.outstandingDue));
                              setIsAddFeeModalOpen(true);
                            }}
                            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-extrabold shadow-sm hover:opacity-90 transition-all"
                          >
                            Collect Fee
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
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
                  <tr><td colSpan={8} className="text-center py-12 text-slate-500 font-medium">
                    {isStudent ? 'No fee records found for your account.' : 'No fee transactions found. Click "Collect Fee" to record one!'}
                  </td></tr>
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
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg bg-white rounded-3xl p-5 sm:p-8 z-50 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto custom-scrollbar"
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg bg-white rounded-3xl p-5 sm:p-8 z-50 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto custom-scrollbar"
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 print:hidden"
              onClick={() => setIsReceiptModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-xl bg-white rounded-3xl p-8 z-50 shadow-2xl border border-slate-100 print:static print:transform-none print:w-full print:max-w-none print:shadow-none print:border-none print:p-0 print:m-0"
            >
              {/* Printable Receipt Card */}
              <div className="printable-receipt-card bg-white p-6 rounded-2xl border border-slate-200 print:border-none print:p-0">
                {/* Printable Header Branding */}
                <div className="flex justify-between items-start border-b border-slate-200 pb-6 mb-6">
                  <div>
                    <h1 className="text-2xl font-black text-slate-800 tracking-tight">Janarthanan's Tuition Center</h1>
                    <p className="text-xs text-blue-700 font-bold mt-1">Premium Tuition & Academic Excellence</p>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">7/81, KS Shanmugavel Nadar Street, VVR Nagar, Sayalgudi</p>
                  </div>
                  <div className="text-right">
                    <span className="inline-block bg-blue-50 text-blue-700 border border-blue-100 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-wider mb-2">
                      OFFICIAL FEE RECEIPT
                    </span>
                    <p className="text-xs font-mono font-bold text-slate-700">NO: REC-{selectedReceipt.id?.slice(0, 8).toUpperCase()}</p>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">Date: {selectedReceipt.payment_date || new Date().toISOString().split('T')[0]}</p>
                  </div>
                  <button 
                    onClick={() => setIsReceiptModalOpen(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-50 print:hidden absolute top-4 right-4"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Student Details Grid */}
                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6 text-xs">
                  <div>
                    <span className="text-slate-500 font-bold uppercase tracking-wider block text-[10px]">Student Name</span>
                    <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">{selectedReceipt.Student?.student_name || 'Student'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-bold uppercase tracking-wider block text-[10px]">Class / Batch</span>
                    <span className="font-bold text-slate-700 text-xs mt-0.5 block">{selectedReceipt.Student?.class_name || selectedReceipt.Student?.Batches?.[0]?.name || 'Standard 10'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-bold uppercase tracking-wider block text-[10px]">Student ID</span>
                    <span className="font-mono text-slate-600 mt-0.5 block">{selectedReceipt.student_id?.slice(0,10)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-bold uppercase tracking-wider block text-[10px]">Payment Status</span>
                    <span className={`inline-block font-extrabold mt-0.5 text-xs ${
                      Number(selectedReceipt.due_amount || 0) <= 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}>
                      {Number(selectedReceipt.due_amount || 0) <= 0 ? '✓ FULLY PAID' : '⚠️ PARTIAL PAYMENT'}
                    </span>
                  </div>
                </div>

                {/* Fee Particulars Table */}
                <div className="mb-6 overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-extrabold border-b border-slate-200">
                        <th className="p-3">Particulars / Fee Description</th>
                        <th className="p-3 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      <tr>
                        <td className="p-3 font-bold text-slate-800">Monthly Tuition Fee Payment</td>
                        <td className="p-3 text-right font-bold text-slate-800">₹{Number(selectedReceipt.amount || 0).toLocaleString()}</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 border-t border-slate-200">
                        <td className="p-3 font-extrabold text-slate-700">Total Billed Fee:</td>
                        <td className="p-3 text-right font-extrabold text-slate-800">₹{Number(selectedReceipt.amount || 0).toLocaleString()}</td>
                      </tr>
                      <tr className="bg-emerald-50/50">
                        <td className="p-3 font-extrabold text-emerald-800">Amount Paid:</td>
                        <td className="p-3 text-right font-black text-emerald-700 text-sm">₹{Number(selectedReceipt.paid_amount || 0).toLocaleString()}</td>
                      </tr>
                      <tr className="bg-rose-50/30">
                        <td className="p-3 font-bold text-rose-700">Remaining Balance Due:</td>
                        <td className="p-3 text-right font-bold text-rose-600">₹{Number(selectedReceipt.due_amount || 0).toLocaleString()}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Official Stamp & Sign Footer */}
                <div className="pt-6 border-t border-slate-200 flex justify-between items-end text-xs">
                  <div>
                    <p className="text-slate-600 font-medium italic">Thank you for your payment!</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Computer-generated official tuition fee receipt.</p>
                  </div>
                  <div className="text-right">
                    <div className="h-10 border-b border-slate-400 w-36 mb-1 ml-auto"></div>
                    <p className="text-[11px] font-extrabold text-slate-700 uppercase">Authorized Signature</p>
                  </div>
                </div>
              </div>

              {/* Action Buttons (Hidden when printing) */}
              <div className="mt-6 flex justify-between items-center print:hidden border-t border-slate-100 pt-4">
                <button 
                  onClick={() => window.print()}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2.5 rounded-xl font-extrabold transition-all shadow-md shadow-blue-500/20 hover:opacity-90 text-xs flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" /> Print / Save as PDF
                </button>
                <button 
                  onClick={() => setIsReceiptModalOpen(false)}
                  className="px-5 py-2.5 text-slate-600 font-bold hover:bg-slate-50 rounded-xl text-xs border border-slate-200"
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
