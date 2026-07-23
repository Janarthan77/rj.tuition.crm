'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState, useMemo } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

type User = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: string;
  isActive?: boolean;
  planStartDate?: string;
  features: { isEnabled: boolean }[];
};

export default function Dashboard() {
  const { data: session } = useSession();
  const userRole = session?.user?.role;
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const users = useMemo(() => {
    if (userRole === 'teacher') {
      return allUsers.filter(u => u.role === 'student' || u.role === 'parent');
    }
    return allUsers;
  }, [allUsers, userRole]);

  const chartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentYear = new Date().getFullYear();

    return months.map((month, index) => {
      const usersInMonth = users.filter(u => {
        if (!u.planStartDate) return false;
        const d = new Date(u.planStartDate);
        return d.getMonth() === index && d.getFullYear() === currentYear;
      }).length;

      return {
        name: month,
        users: usersInMonth
      };
    });
  }, [users]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      setAllUsers(data.users || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const recentUsers = users.slice(0, 5); // Take up to 5 users

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-gray-400 bg-[#f9fafb]">
        <Loader2 className="w-8 h-8 animate-spin mb-4" />
        <p>Loading dashboard data...</p>
      </div>
    );
  }

  return (
    <div className="p-6 bg-[#f9fafb] min-h-screen">
      <div className="flex flex-col xl:flex-row gap-6 max-w-[1600px] mx-auto">
        {/* Left Column */}
        <div className="flex-1 space-y-6">

          {/* Top Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Total Users */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-gray-500 font-semibold mb-4">Total Users</h3>
              <div className="flex items-end gap-3 mb-1">
                <h2 className="text-3xl font-bold text-gray-800">{users.length}</h2>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center text-sm">
                <span className="text-gray-400 text-xs tracking-wider">Total members registered</span>
              </div>
            </div>

            {/* Active Users */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-gray-500 font-semibold mb-4">Active Users</h3>
              <div className="flex items-end gap-3 mb-1">
                <h2 className="text-3xl font-bold text-gray-800">{users.filter(u => u.isActive).length}</h2>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center text-sm">
                <span className="text-gray-400 text-xs tracking-wider">Currently active accounts</span>
              </div>
            </div>
          </div>

          {/* Monthly Trends Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
              <h3 className="font-bold text-gray-800">Monthly User Trends</h3>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span><span className="text-gray-500 font-medium">New Users</span></div>
              </div>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} allowDecimals={false} />
                  <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} cursor={{ stroke: '#f3f4f6', strokeWidth: 2, fill: 'transparent' }} />
                  <Line type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={3} dot={false} activeDot={{ r: 6 }} name="New Users" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Bottom Widget: New Join Member Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 w-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-gray-800">New Join Member</h3>
              <Link href="/users" className="text-sm font-medium text-blue-500 hover:text-blue-600 transition-colors bg-blue-50 px-3 py-1.5 rounded-md">
                View All
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[500px]">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                    <th className="pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
                    <th className="pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUsers.map((user, idx) => (
                    <tr key={user.id} className={`hover:bg-gray-50/50 transition-colors ${idx !== recentUsers.length - 1 ? 'border-b border-gray-50' : ''}`}>
                      <td className="py-3 px-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold shrink-0 text-xs">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-semibold text-sm text-gray-800">{user.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <span className="text-xs font-medium text-gray-600 capitalize px-2.5 py-1 bg-gray-100 rounded-full">{user.role}</span>
                      </td>
                      <td className="py-3 px-2">
                        <span className="text-xs text-gray-500">{user.email}</span>
                      </td>
                      <td className="py-3 px-2 text-right">
                        <button className="inline-flex items-center justify-center w-7 h-7 rounded border border-gray-200 text-gray-400 hover:text-blue-500 hover:bg-blue-50 hover:border-blue-200 transition-colors">
                          <UserPlus className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {recentUsers.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-gray-400 text-sm">No new members</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
