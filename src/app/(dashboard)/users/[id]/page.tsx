'use client';

import { useEffect, useState } from 'react';
import { Loader2, ArrowLeft, ShieldAlert } from 'lucide-react';
import Cookies from 'js-cookie';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import Link from 'next/link';

type UserFeature = {
  id: string;
  featureName: string;
  isEnabled: boolean;
};

type User = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: string;
  plan?: string;
  planStartDate?: string;
  planEndDate?: string;
  _count?: {
    students: number;
    teachers?: number;
  };
  features: UserFeature[];
  isActive?: boolean;
};

export default function UserDetail() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['superadmin'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const params = useParams();

  useEffect(() => {
    fetchUser();
  }, []);

  const fetchUser = async () => {
    try {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      const foundUser = data.users.find((u: User) => u.id === params.id);
      if (foundUser && foundUser.role.toLowerCase() !== 'superadmin') {
        foundUser.isActive = true; // Default to active if undefined
        setUser(foundUser);
      } else {
        setUser(null);
      }
    } catch (error) {
      console.error('Failed to fetch user:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-gray-400">
        <Loader2 className="w-8 h-8 animate-spin mb-4" />
        <p>Loading user details...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8 max-w-4xl mx-auto w-full text-center">
        <ShieldAlert className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-2xl font-semibold text-heading">User Not Found</h2>
        <p className="text-gray-500 mt-2 mb-6">The user you are looking for does not exist or has been removed.</p>
        <Link href="/users" className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-full font-medium hover:bg-primary-hover transition-colors">
          <ArrowLeft className="w-4 h-4" />
          Back to Users
        </Link>
      </div>
    );
  }

  const DEFAULT_FEATURES = [
    'Attendance',
    'Fee Management',
    'WhatsApp Notifications',
    'Student & Parent Login',
    'AI Doubt Assistant'
  ];

  const PLAN_FEATURES: Record<string, string[]> = {
    'Starter Plan': ['Attendance', 'Fee Management'],
    'Plus Plan': ['Attendance', 'Fee Management', 'Student & Parent Login'],
    'Pro Plan': ['Attendance', 'Fee Management', 'WhatsApp Notifications', 'Student & Parent Login'],
    'Enterprise Plan': ['Attendance', 'Fee Management', 'WhatsApp Notifications', 'Student & Parent Login', 'AI Doubt Assistant']
  };

  const activeFeatures = user?.plan ? PLAN_FEATURES[user.plan] || PLAN_FEATURES['Pro Plan'] : [];

  const displayFeatures = DEFAULT_FEATURES.map((featName, index) => {
    return {
      id: `feat-${index}`,
      featureName: featName,
      isEnabled: activeFeatures.includes(featName)
    };
  });

  const handlePlanChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (user) {
      setUser({ ...user, plan: e.target.value });
    }
  };

  const toggleUserStatus = () => {
    if (user) {
      setUser({ ...user, isActive: !user.isActive });
    }
  };

  // Read-only count derived from relation
  const assignedStudentsCount = user?._count?.students || 0;
  const assignedTeachersCount = user?._count?.teachers || 0;

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  };

  const isExpiringSoon = user?.planEndDate ? (new Date(user.planEndDate).getTime() - Date.now()) <= 7 * 24 * 60 * 60 * 1000 : false;

  const handleSendEmail = async () => {
    if (!user) return;
    setSendingEmail(true);
    try {
      const res = await fetch(`/api/users/${user.id}/send-email`, {
        method: 'POST',
      });
      if (res.ok) {
        alert('Expiry reminder email sent successfully!');
      } else {
        alert('Failed to send email.');
      }
    } catch (error) {
      console.error(error);
      alert('Error sending email.');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleMobileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (user) {
      setUser({ ...user, mobile: e.target.value });
    }
  };

  const handleUpdate = async () => {
    if (!user) return;
    setIsUpdating(true);
    try {
      // Update role & status
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          role: user.role,
          isActive: user.isActive,
          plan: user.plan,
          mobile: user.mobile
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          // Maintain _count relation when updating state
          setUser({ ...user, ...data.user, _count: user._count });
        }
      }

      alert('Settings updated successfully!');
    } catch (error) {
      console.error('Failed to update:', error);
      alert('Failed to update settings');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="p-4 bg-[#f9fafb] min-h-[calc(100vh-72px)] w-full space-y-4 overflow-hidden">
      <Link href="/users" className="inline-flex items-center gap-2 text-gray-500 hover:text-primary transition-colors font-medium text-sm">
        <ArrowLeft className="w-4 h-4" />
        Back to Users List
      </Link>

      <div className="bg-card border border-border rounded-xl shadow-sm p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-center gap-4 sm:gap-6 border-b border-border pb-4 mb-4 text-center sm:text-left">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-heading">{user.name}</h1>
            <p className="text-gray-500 text-base break-all">{user.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Account Information</h3>
            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-500 mb-1">Role</p>
                <select
                  value={user.role.toLowerCase() === 'admin' ? 'admin' : user.role.toLowerCase()}
                  onChange={(e) => setUser({ ...user, role: e.target.value })}
                  className="bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm font-medium text-heading focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent w-40 capitalize"
                >
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Plan</p>
                <select
                  value={user.plan || 'Pro Plan'}
                  onChange={handlePlanChange}
                  className="bg-white border border-gray-200 rounded-lg px-3 py-1.5 text-sm font-medium text-heading focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent w-40"
                >
                  <option value="Starter Plan">Starter Plan</option>
                  <option value="Plus Plan">Plus Plan</option>
                  <option value="Pro Plan">Pro Plan</option>
                  <option value="Enterprise Plan">Enterprise Plan</option>
                </select>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Status</p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={toggleUserStatus}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${user.isActive ? 'bg-green-500' : 'bg-red-500'
                      }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${user.isActive ? 'translate-x-5' : 'translate-x-0'
                        }`}
                    />
                  </button>
                  <span className={`text-sm font-semibold ${user.isActive ? 'text-green-600' : 'text-red-600'}`}>
                    {user.isActive ? 'Active' : 'Blocked'}
                  </span>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-500 mb-1">Mobile</p>
                <input
                  type="text"
                  value={user.mobile || ''}
                  onChange={handleMobileChange}
                  className="font-medium text-heading bg-white border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent w-40"
                  placeholder="Enter mobile number"
                />
              </div>
              <div>
                <p className="text-sm text-gray-500">
                  {user?.role === 'Admin' ? 'Assigned Teachers' : 'Assigned Students'}
                </p>
                <p className="font-medium text-heading">
                  {user?.role === 'Admin' ? assignedTeachersCount : assignedStudentsCount}
                </p>
              </div>
              <div className="col-span-1 md:col-span-2 mt-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-semibold text-blue-900 mb-2">Plan Validity</h4>
                    <div className="flex items-center gap-6">
                      <div>
                        <p className="text-xs text-blue-600/80 mb-0.5">Started on</p>
                        <p className="text-sm font-medium text-blue-800">{formatDate(user?.planStartDate)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-blue-600/80 mb-0.5">Expires on</p>
                        <p className="text-sm font-medium text-blue-800">{formatDate(user?.planEndDate)}</p>
                      </div>
                    </div>
                  </div>
                  {isExpiringSoon && (
                    <button
                      onClick={handleSendEmail}
                      disabled={sendingEmail}
                      className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      {sendingEmail ? 'Sending...' : 'Send Expiry Reminder'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Features Access</h3>
            <div className="space-y-2">
              {displayFeatures.length > 0 ? (
                displayFeatures.map(feature => (
                  <div key={feature.id} className="flex items-center justify-between px-4 py-2.5 bg-white rounded-xl border border-gray-100 shadow-sm">
                    <span className="font-medium text-gray-700 capitalize">{feature.featureName}</span>
                    <button
                      type="button"
                      disabled
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-not-allowed opacity-80 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${feature.isEnabled ? 'bg-green-500' : 'bg-gray-200'
                        }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${feature.isEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                      />
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 italic">No special features assigned.</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
          <button
            onClick={handleUpdate}
            disabled={isUpdating}
            className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white px-8 py-2.5 rounded-full font-medium transition-colors disabled:opacity-70 shadow-sm"
          >
            {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
            {isUpdating ? 'Updating...' : 'Update Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
