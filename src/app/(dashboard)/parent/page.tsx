'use client';

import { useEffect, useState } from 'react';
import { Loader2, TrendingUp, BookOpen, Clock, Calendar, MessageSquare } from 'lucide-react';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';

export default function ParentDashboard() {
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Auth is handled by NextAuth middleware
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-gray-400 bg-[#f9fafb]">
        <Loader2 className="w-8 h-8 animate-spin mb-4" />
        <p>Loading parent dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-6 bg-[#f9fafb] min-h-[calc(100vh-72px)] space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-2xl font-bold tracking-tight text-gray-800">Parent Live Progress Dashboard</h2>
        <button className="flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-full text-sm font-medium transition-colors">
          <MessageSquare className="w-4 h-4" />
          WhatsApp Alerts Active
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Attendance */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4">
            <span className="text-xs font-bold text-green-500 bg-green-50 px-2 py-1 rounded-md flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> +5%
            </span>
          </div>
          <h3 className="text-gray-500 font-medium mb-4 text-sm uppercase tracking-wider">Attendance</h3>
          <h2 className="text-4xl font-bold text-gray-800">92%</h2>
          <p className="text-xs text-gray-400 mt-2">This month</p>
        </div>

        {/* Homework */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 relative overflow-hidden">
          <h3 className="text-gray-500 font-medium mb-4 text-sm uppercase tracking-wider">Homework</h3>
          <h2 className="text-4xl font-bold text-gray-800">18<span className="text-xl text-gray-400 font-medium">/20</span></h2>
          <p className="text-xs text-orange-500 mt-2 font-medium">2 pending assignments</p>
        </div>

        {/* Avg Marks */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4">
            <span className="text-xs font-bold text-green-500 bg-green-50 px-2 py-1 rounded-md flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> +8%
            </span>
          </div>
          <h3 className="text-gray-500 font-medium mb-4 text-sm uppercase tracking-wider">Avg Marks</h3>
          <h2 className="text-4xl font-bold text-gray-800">84%</h2>
          <p className="text-xs text-gray-400 mt-2">Across all subjects</p>
        </div>

        {/* Study Time */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 relative overflow-hidden">
          <h3 className="text-gray-500 font-medium mb-4 text-sm uppercase tracking-wider">Study Time</h3>
          <h2 className="text-4xl font-bold text-gray-800">11h</h2>
          <p className="text-xs text-gray-400 mt-2">This week</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Notifications Log */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-800 mb-6">Recent WhatsApp Summaries</h3>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex gap-4 p-4 border border-gray-100 rounded-lg bg-gray-50">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-gray-800 text-sm">Today Report</h4>
                    <span className="text-xs text-gray-500 font-medium">6:30 PM</span>
                  </div>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li className="flex items-center gap-2">✓ Attendance: Present</li>
                    <li className="flex items-center gap-2">✓ Homework: Completed</li>
                    <li className="flex items-center gap-2">✓ Test Mark: 18/20</li>
                    <li className="flex items-center gap-2">✓ Next Class: 5 PM Tomorrow</li>
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Fees / Actions */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-800 mb-6">Fee Status & Actions</h3>
          <div className="p-4 border border-red-100 bg-red-50 rounded-lg mb-4 flex items-center justify-between">
            <div>
              <h4 className="font-bold text-red-600">Pending Term Fee</h4>
              <p className="text-sm text-red-500 mt-1">Due Date: 10th Aug</p>
            </div>
            <h2 className="text-2xl font-bold text-red-600">₹4,500</h2>
          </div>
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors">
            Pay Now Securely
          </button>
        </div>
      </div>
    </div>
  );
}
