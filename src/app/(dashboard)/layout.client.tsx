'use client';

import { useState } from 'react';
import { ShieldAlert, UserCircle, LogOut, LayoutDashboard, Users, Menu, X, GraduationCap, UsersRound, CalendarDays, Wallet, ClipboardCheck, BookOpen, PenTool, PieChart, FileText, MessageSquare, Settings, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession, SessionProvider } from 'next-auth/react';
import { useTuitionSettings } from '@/lib/hooks/useTuitionSettings';

function DashboardContent({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { data: session, status } = useSession();

  const userRole = session?.user?.role || '';

  const { settings: tuitionSettings, loading: settingsLoading } = useTuitionSettings();
  const centerName = tuitionSettings?.name || 'RJ Tuition crm';
  const logoUrl = tuitionSettings?.logoUrl || null;

  const handleLogout = () => {
    signOut({ callbackUrl: '/login' });
  };

  if (status === 'loading') {
    return <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>;
  }

  return (
    <div className="h-screen overflow-hidden flex bg-background text-foreground">
      {/* Sidebar Overlay for Mobile */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col shrink-0 transform transition-transform duration-200 ease-in-out md:relative md:transform-none ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}>
        {/* Logo */}
        <div className="h-[72px] flex items-center justify-between px-6 border-b border-border">
          <div className="flex items-center">
            {logoUrl ? (
              <img src={logoUrl} alt={centerName} className="w-8 h-8 rounded-lg object-cover mr-3 border border-border" />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mr-3 shadow-md shadow-indigo-200">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
            )}
            <span className="font-bold text-xl text-heading tracking-tight truncate max-w-[120px]">
              {settingsLoading ? '...' : centerName}
            </span>
          </div>
          <button
            className="md:hidden text-gray-500 hover:bg-gray-100 p-1.5 rounded-lg"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu */}
        <div className="flex-1 py-6 px-4 flex flex-col gap-2 overflow-y-auto overflow-x-hidden custom-scrollbar">
          {(userRole === 'admin' || userRole === 'owner' || userRole === 'teacher' || userRole === 'parent' || userRole === 'student') && (
            <Link
              href={userRole === 'parent' ? '/parent' : userRole === 'student' ? '/student' : '/'}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${(pathname === '/' || pathname === '/parent' || pathname === '/student')
                ? 'bg-primary/10 text-primary'
                : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
                }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              Dashboard
            </Link>
          )}

          {(userRole === 'owner' || userRole === 'teacher' || userRole === 'admin') && (
            <>
              <div className="text-xs font-semibold text-gray-400 mt-4 mb-2 px-2 tracking-wider">PEOPLE</div>
              {(userRole === 'owner' || userRole === 'teacher') && (
                <Link href="/users/students" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/users/students') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><GraduationCap className="w-5 h-5" />Students</Link>
              )}
              {userRole === 'owner' && (
                <Link href="/users/teachers" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/users/teachers') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><UsersRound className="w-5 h-5" />Teachers</Link>
              )}
              {userRole === 'owner' && (
                <Link href="/users/parents" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/users/parents') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><Users className="w-5 h-5" />Parents</Link>
              )}
              {userRole === 'admin' && (
                <Link href="/users" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/users/parents') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><Users className="w-5 h-5" />Users</Link>
              )}
            </>
          )}

          {(userRole === 'owner' || userRole === 'teacher' || userRole === 'student' || userRole === 'parent') && (
            <>
              <div className="text-xs font-semibold text-gray-400 mt-4 mb-2 px-2 tracking-wider">ACADEMICS</div>
              {(userRole === 'owner' || userRole === 'teacher' || userRole === 'student') && (
                <Link href="/batches" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/batches') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><CalendarDays className="w-5 h-5" />Batches</Link>
              )}
              <Link href="/attendance" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/attendance') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><ClipboardCheck className="w-5 h-5" />Attendance</Link>
              <Link href="/exams" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/exams') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><BookOpen className="w-5 h-5" />Exams</Link>
              <Link href="/homework" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/homework') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><PenTool className="w-5 h-5" />Homework</Link>
              <Link href="/notes" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/notes') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><FileText className="w-5 h-5" />Notes</Link>
            </>
          )}

          {(userRole === 'owner' || userRole === 'teacher' || userRole === 'student' || userRole === 'parent') && (
            <>
              <div className="text-xs font-semibold text-gray-400 mt-4 mb-2 px-2 tracking-wider">FINANCE</div>
              <Link href="/finance/fees" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/finance/fees') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><Wallet className="w-5 h-5" />Fees</Link>
              {userRole === 'owner' && (
                <Link href="/finance" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname === '/finance' ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><PieChart className="w-5 h-5" />Income / Expenses</Link>
              )}
            </>
          )}

          {(userRole === 'owner' || userRole === 'teacher' || userRole === 'student' || userRole === 'parent') && (
            <>
              <div className="text-xs font-semibold text-gray-400 mt-4 mb-2 px-2 tracking-wider">SYSTEM</div>
              {userRole === 'owner' && (
                <Link href="/communications" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/communications') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><MessageSquare className="w-5 h-5" />Communications</Link>
              )}
              <Link href="/reports" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/reports') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><FileText className="w-5 h-5" />Reports</Link>
              {userRole === 'owner' && (
                <Link href="/settings" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/settings') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><Settings className="w-5 h-5" />Settings</Link>
              )}
            </>
          )}

          {(userRole === 'owner' || userRole === 'teacher' || userRole === 'student') && (
            <>
              <div className="text-xs font-semibold text-primary mt-4 mb-2 px-2 tracking-wider">AI TOOLS</div>
              <Link href="/ai-features" className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${pathname?.includes('/ai-features') ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-100'}`}><Sparkles className="w-5 h-5 text-primary" />AI Assistant</Link>
            </>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-border">
          <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-2.5 text-gray-500 hover:text-danger hover:bg-red-50 rounded-lg font-medium transition-colors w-full">
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        <div className="sticky top-0 z-30 bg-card/90 backdrop-blur-xl border-b border-border px-4 md:px-8 h-[72px] flex items-center justify-between md:justify-end shadow-sm shrink-0">
          <button
            className="md:hidden p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-lg"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end mr-2 hidden md:flex">
              <span className="text-sm font-bold text-slate-800">{session?.user?.name || 'Admin User'}</span>
              <span className="text-xs text-slate-500 font-medium capitalize">{userRole || 'Administrator'}</span>
            </div>
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-100 to-indigo-50 flex items-center justify-center border-2 border-white shadow-sm overflow-hidden cursor-pointer">
              {session?.user?.image ? (
                <img src={session.user.image} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <span className="text-indigo-700 font-bold text-lg">
                  {session?.user?.name ? session.user.name.charAt(0).toUpperCase() : 'A'}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Page Content */}
        {children}
      </div>
    </div>
  );
}

export default function DashboardLayout({ children, session }: { children: React.ReactNode, session: any }) {
  return (
    <SessionProvider session={session}>
      <DashboardContent>{children}</DashboardContent>
    </SessionProvider>
  );
}
