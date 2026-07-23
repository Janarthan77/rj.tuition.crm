'use client';

import { useEffect, useState } from 'react';
import { Loader2, BookOpen, Clock, Calendar, CheckCircle, HelpCircle } from 'lucide-react';
import Cookies from 'js-cookie';
import { useRouter } from 'next/navigation';
import AIStudyAssistant from '@/components/AIStudyAssistant';

export default function StudentDashboard() {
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
        <p>Loading student dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-6 bg-[#f9fafb] min-h-[calc(100vh-72px)] space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-2xl font-bold tracking-tight text-gray-800">Student Dashboard</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Stat Cards */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
            <CheckCircle className="w-6 h-6 text-blue-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Attendance</p>
            <h3 className="text-2xl font-bold text-gray-800">92%</h3>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-purple-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Homework Completed</p>
            <h3 className="text-2xl font-bold text-gray-800">18 / 20</h3>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center">
            <Calendar className="w-6 h-6 text-green-500" />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Next Class</p>
            <h3 className="text-xl font-bold text-gray-800">Today, 5:00 PM</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[500px]">
        {/* Left Column: Recent Activity */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
          <h3 className="font-bold text-gray-800 mb-6">Recent Assignments</h3>
          <div className="space-y-4 overflow-y-auto flex-1">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-4 border border-gray-100 rounded-lg">
                <div>
                  <h4 className="font-medium text-gray-800">Algebra Practice Set</h4>
                  <p className="text-xs text-gray-500 mt-1">Due: Tomorrow</p>
                </div>
                <span className="px-3 py-1 bg-yellow-50 text-yellow-600 text-xs font-medium rounded-full">Pending</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: AI Assistant */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 flex flex-col h-full overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
            <HelpCircle className="w-5 h-5" />
            <h3 className="font-bold">AI Study Assistant</h3>
          </div>
          <div className="flex-1 overflow-hidden relative">
            <AIStudyAssistant />
          </div>
        </div>
      </div>
    </div>
  );
}
