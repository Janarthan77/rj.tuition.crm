'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Loader2, DollarSign, Search, Plus, AlertCircle } from 'lucide-react';
import Cookies from 'js-cookie';
import { api } from '@/lib/api';

export default function FeesPage() {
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

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [fees, setFees] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    api.getFees()
      .then(res => setFees(res.fees || []))
      .catch(console.error)
      .finally(() => setLoadingData(false));
  }, []);

  const totalExpected = fees.reduce((acc, curr) => acc + (curr.amount || 0), 0);
  const totalCollected = fees.reduce((acc, curr) => acc + (curr.paid_amount || 0), 0);
  const outstandingDue = fees.reduce((acc, curr) => acc + (curr.due_amount || 0), 0);

  const recordPayment = async (studentId: string) => {
    setLoading(true);
    try {
      // Mock API call to simulate fee payment & WhatsApp trigger
      const res = await fetch('/api/fees', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          student_id: studentId,
          amount: 5000,
          paid_amount: 5000,
          due_amount: 0,
          payment_date: new Date().toISOString()
        })
      });

      if (!res.ok) throw new Error('Failed to record payment');
      
      setSuccessMsg('Payment recorded successfully! WhatsApp receipt sent.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-[#f9fafb] min-h-[calc(100vh-72px)] space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-2xl font-bold tracking-tight text-gray-800">Smart Fee Management</h2>
        <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> Generate Invoice
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-gray-500 font-semibold mb-2">Total Expected</h3>
          <h2 className="text-3xl font-bold text-gray-800">₹{totalExpected.toLocaleString()}</h2>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-gray-500 font-semibold mb-2">Collected</h3>
          <h2 className="text-3xl font-bold text-green-600">₹{totalCollected.toLocaleString()}</h2>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-gray-500 font-semibold mb-2">Outstanding Due</h3>
          <h2 className="text-3xl font-bold text-red-600">₹{outstandingDue.toLocaleString()}</h2>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-gray-800">Fee Records</h3>
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search students..." 
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 text-red-600 border border-red-100 rounded-lg text-sm">
            {errorMsg}
          </div>
        )}
        
        {successMsg && (
          <div className="mb-4 p-3 bg-green-50 text-green-600 border border-green-100 rounded-lg text-sm">
            {successMsg}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Student Name</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Fee</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Paid</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Due</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loadingData ? (
                <tr><td colSpan={6} className="py-4 text-center text-gray-500">Loading fees...</td></tr>
              ) : fees.length === 0 ? (
                <tr><td colSpan={6} className="py-4 text-center text-gray-500">No fee records found.</td></tr>
              ) : fees.map((fee) => (
                <tr key={fee.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="py-4 px-4 font-semibold text-gray-800 text-sm">{fee.Student?.student_name || 'Unknown'}</td>
                  <td className="py-4 px-4 text-gray-600 text-sm">₹{fee.amount}</td>
                  <td className="py-4 px-4 text-green-600 font-medium text-sm">₹{fee.paid_amount}</td>
                  <td className="py-4 px-4 text-red-600 font-medium text-sm">₹{fee.due_amount}</td>
                  <td className="py-4 px-4">
                    {fee.due_amount === 0 ? (
                      <span className="px-2.5 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">Paid</span>
                    ) : (
                      <span className="px-2.5 py-1 bg-red-100 text-red-700 text-xs rounded-full font-medium flex items-center w-fit gap-1">
                        <AlertCircle className="w-3 h-3" /> Pending
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-4 text-right">
                    {fee.due_amount > 0 && (
                      <button 
                        onClick={() => recordPayment(fee.student_id)}
                        disabled={loading}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors"
                      >
                        Record Payment
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
