'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Search, UserCircle, Plus, ChevronRight, ChevronsUpDown, ChevronUp, ChevronDown, Eye, EyeOff, Trash2, ChevronLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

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
  isActive?: boolean;
  features: UserFeature[];
};

export default function UsersList() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 5;
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const router = useRouter();

  // Sorting State
  const [sortField, setSortField] = useState<keyof User | ''>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Add User Form State
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserMobile, setNewUserMobile] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState('owner');
  const [newUserPlan, setNewUserPlan] = useState('Pro Plan');
  const [showPassword, setShowPassword] = useState(false);
  const [addingUser, setAddingUser] = useState(false);
  const [userToDelete, setUserToDelete] = useState<{ id: string, name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');

      if (!res.ok) throw new Error('Failed to fetch users');

      const data = await res.json();
      setUsers(data.users || []);
    } catch (err: any) {
      console.error('Failed to fetch users:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingUser(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
          mobile: newUserMobile,
          password: newUserPassword,
          role: newUserRole,
          plan: newUserPlan
        })
      });

      if (res.ok) {
        setIsAddModalOpen(false);
        setNewUserName('');
        setNewUserEmail('');
        setNewUserMobile('');
        setNewUserPassword('');
        setNewUserRole('teacher');
        setNewUserPlan('Pro Plan');
        fetchUsers();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to add user');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setAddingUser(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/users/${userToDelete.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setUserToDelete(null);
        fetchUsers();
      } else {
        alert('Failed to delete user');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSort = (field: keyof User) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const filteredUsers = users.filter(user =>
    user.role.toLowerCase() !== 'superadmin' && (
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
    )
  ).sort((a, b) => {
    if (!sortField) return 0;

    let aVal: any = a[sortField];
    let bVal: any = b[sortField];

    if (sortField === 'isActive') {
      aVal = a.isActive ? 1 : 0;
      bVal = b.isActive ? 1 : 0;
    } else {
      aVal = String(aVal || '').toLowerCase();
      bVal = String(bVal || '').toLowerCase();
    }

    if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const getSortIcon = (field: keyof User) => {
    if (sortField !== field) return <ChevronsUpDown className="w-3.5 h-3.5 text-gray-400" />;
    return sortOrder === 'asc' ? <ChevronUp className="w-3.5 h-3.5 text-blue-500" /> : <ChevronDown className="w-3.5 h-3.5 text-blue-500" />;
  };

  const indexOfLastUser = currentPage * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  const getPlanByRole = (role: string) => {
    switch (role.toLowerCase()) {
      case 'student': return 'Starter Plan';
      case 'parent': return 'Family Plan';
      case 'teacher': return 'Pro Plan';
      case 'admin': return 'Enterprise Plan';
      default: return 'Basic Plan';
    }
  };

  return (
    <div className="p-6 bg-[#f9fafb] min-h-[calc(100vh-72px)] w-full space-y-6 overflow-hidden">

      {/* Header section with search and add button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-gray-800">User list</h2>
          <div className="text-xs text-gray-400 mt-1 flex items-center gap-2">
            <span>Authentication</span>
            <span className="text-gray-300">/</span>
            <span>Pages</span>
            <span className="text-gray-300">/</span>
            <span className="text-gray-500 font-medium">User list</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <div className="relative w-full sm:w-auto">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="bg-gray-50 border border-border rounded-full py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary w-full sm:w-64 transition-all text-foreground"
            />
          </div>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="w-full sm:w-auto bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-full text-sm font-medium transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Loader2 className="w-8 h-8 animate-spin mb-4" />
          <p>Loading user database...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-6 py-4 text-sm font-semibold text-gray-800 cursor-pointer hover:bg-gray-50/50" onClick={() => handleSort('name')}>
                    <div className="flex items-center gap-2 select-none">User {getSortIcon('name')}</div>
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-800 cursor-pointer hover:bg-gray-50/50" onClick={() => handleSort('role')}>
                    <div className="flex items-center gap-2 select-none">Role {getSortIcon('role')}</div>
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-800 cursor-pointer hover:bg-gray-50/50" onClick={() => handleSort('plan')}>
                    <div className="flex items-center gap-2 select-none">Plan {getSortIcon('plan')}</div>
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-800 cursor-pointer hover:bg-gray-50/50" onClick={() => handleSort('isActive')}>
                    <div className="flex items-center gap-2 select-none">Status {getSortIcon('isActive')}</div>
                  </th>
                  <th className="px-6 py-4 text-sm font-semibold text-gray-800 text-right"></th>
                </tr>
              </thead>
              <tbody>
                {currentUsers.map((user, index) => {
                  const isActive = user.isActive;
                  return (
                    <tr key={user.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold shrink-0">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-semibold text-gray-800">{user.name}</span>
                            <span className="text-sm text-gray-400">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-600 capitalize">{user.role}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-600">{user.plan || 'Pro Plan'}</span>
                      </td>
                      <td className="px-6 py-4">
                        {isActive ? (
                          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md border border-green-200 bg-green-50/50 text-green-600 text-xs font-medium min-w-[70px]">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md border border-red-200 bg-red-50/50 text-red-500 text-xs font-medium min-w-[70px]">
                            Blocked
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => router.push(`/users/${user.id}`)}
                            className="p-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors shadow-sm"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setUserToDelete({ id: user.id, name: user.name })}
                            className="p-1.5 bg-white border border-red-200 hover:bg-red-50 text-red-500 rounded transition-colors shadow-sm"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      <UserCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p>No users found</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between bg-white">
              <span className="text-sm text-gray-500">
                Showing {indexOfFirstUser + 1} to {Math.min(indexOfLastUser, filteredUsers.length)} of {filteredUsers.length} entries
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => (
                    <button
                      key={i + 1}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`w-8 h-8 rounded text-sm font-medium transition-colors ${currentPage === i + 1 ? 'bg-blue-500 text-white' : 'text-gray-600 hover:bg-gray-100'
                        }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add User Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border rounded-2xl p-6 w-full max-w-md shadow-2xl relative max-h-[90vh] overflow-y-auto"
            >
              <h2 className="text-xl font-semibold mb-6 text-heading">Add New User</h2>
              <form onSubmit={handleAddUser} className="space-y-4">
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">Full Name</label>
                  <input type="text" value={newUserName} onChange={e => setNewUserName(e.target.value)} required className="w-full bg-white border border-border rounded-xl py-2 px-3 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">Email</label>
                  <input type="email" value={newUserEmail} onChange={e => setNewUserEmail(e.target.value)} required className="w-full bg-white border border-border rounded-xl py-2 px-3 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">Mobile</label>
                  <input type="text" value={newUserMobile} onChange={e => setNewUserMobile(e.target.value)} required className="w-full bg-white border border-border rounded-xl py-2 px-3 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newUserPassword}
                      onChange={e => setNewUserPassword(e.target.value)}
                      required
                      className="w-full bg-white border border-border rounded-xl py-2 pl-3 pr-10 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">Role</label>
                    <input
                      value={newUserRole}
                      className="w-full bg-white border border-border rounded-xl py-2 px-3 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary capitalize"
                      disabled
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 uppercase tracking-wider mb-1 block">Plan</label>
                    <select value={newUserPlan} onChange={e => setNewUserPlan(e.target.value)} className="w-full bg-white border border-border rounded-xl py-2 px-3 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary">
                      <option value="Starter Plan">Starter Plan</option>
                      <option value="Family Plan">Family Plan</option>
                      <option value="Pro Plan">Pro Plan</option>
                      <option value="Enterprise Plan">Enterprise Plan</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-8">
                  <button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl py-2.5 transition-colors font-medium">Cancel</button>
                  <button type="submit" disabled={addingUser} className="flex-1 bg-primary hover:bg-primary-hover text-white rounded-xl py-2.5 transition-colors font-medium flex items-center justify-center">
                    {addingUser ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create User'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {userToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm shadow-2xl relative"
            >
              <h2 className="text-xl font-semibold mb-2 text-heading">Delete User</h2>
              <p className="text-gray-500 mb-6 text-sm">Are you sure you want to delete <strong>{userToDelete.name}</strong>? This action cannot be undone.</p>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setUserToDelete(null)}
                  disabled={isDeleting}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl py-2.5 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteConfirm}
                  disabled={isDeleting}
                  className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-xl py-2.5 transition-colors font-medium flex items-center justify-center gap-2"
                >
                  {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
