'use client';

import { useState, useEffect } from 'react';
import {
  LogOut, LayoutDashboard, Users, Menu, X, GraduationCap,
  UsersRound, CalendarDays, Wallet, ClipboardCheck, BookOpen,
  PenTool, PieChart, FileText, MessageSquare, Settings, Sparkles,
  ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut, useSession, SessionProvider } from 'next-auth/react';
import { useTuitionSettings } from '@/lib/hooks/useTuitionSettings';
import { getDefaultDashboardForRole } from '@/lib/auth-routes';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  matchFn?: (pathname: string) => boolean;
}

interface NavSection {
  title: string;
  items: NavItem[];
  roles: string[];
  highlight?: boolean;
}

function DashboardContent({ children }: { children: React.ReactNode }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, status } = useSession();
  const userRole = (session?.user?.role || '').toLowerCase();
  const { settings: tuitionSettings, loading: settingsLoading } = useTuitionSettings();
  const centerName = tuitionSettings?.name || 'RJ Tuition';
  const logoUrl = tuitionSettings?.logoUrl || null;

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [status, router]);

  const handleLogout = () => signOut({ callbackUrl: '/login' });

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--background)' }}>
        <div className="flex flex-col items-center gap-4">
          <div style={{
            width: '52px', height: '52px', borderRadius: '16px',
            background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(37,99,235,0.3)',
          }}>
            <GraduationCap style={{ width: '26px', height: '26px', color: '#fff' }} />
          </div>
          <p style={{ fontWeight: 500, color: 'var(--foreground-muted)', fontSize: '14px' }}>Loading CRM...</p>
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return null;
  }

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/finance') return pathname === '/finance';
    return pathname?.startsWith(href) ?? false;
  };

  const navSections: NavSection[] = [
    {
      title: 'PEOPLE',
      roles: ['superadmin', 'admin', 'teacher'],
      items: [
        { href: '/users/students', label: 'Students', icon: GraduationCap },
        { href: '/users/teachers', label: 'Teachers', icon: UsersRound, matchFn: (p) => p?.includes('/users/teachers') },
        { href: '/users/parents', label: 'Parents', icon: Users, matchFn: (p) => p?.includes('/users/parents') },
      ],
    },
    {
      title: 'ACADEMICS',
      roles: ['superadmin', 'admin', 'teacher', 'student', 'parent'],
      items: [
        { href: '/batches', label: 'Batches', icon: CalendarDays },
        { href: '/attendance', label: 'Attendance', icon: ClipboardCheck },
        { href: '/exams', label: 'Exams', icon: BookOpen },
        { href: '/homework', label: 'Homework', icon: PenTool },
        { href: '/notes', label: 'Notes', icon: FileText },
      ],
    },
    {
      title: 'FINANCE',
      roles: ['superadmin', 'admin', 'teacher', 'student', 'parent'],
      items: [
        { href: '/finance/fees', label: 'Fees', icon: Wallet },
        { href: '/finance', label: 'Income / Expenses', icon: PieChart },
      ],
    },
    {
      title: 'SYSTEM',
      roles: ['superadmin', 'admin', 'teacher', 'student', 'parent'],
      items: [
        { href: '/communications', label: 'Communications', icon: MessageSquare },
        { href: '/reports', label: 'Reports', icon: FileText },
        { href: '/settings', label: 'Settings', icon: Settings },
      ],
    },
    {
      title: 'AI TOOLS',
      roles: ['superadmin', 'admin', 'teacher', 'student'],
      highlight: true,
      items: [
        { href: '/ai-features', label: 'AI Assistant', icon: Sparkles },
      ],
    },
  ];

  const dashboardHref = getDefaultDashboardForRole(userRole);

  return (
    <div style={{ height: '100vh', overflow: 'hidden', display: 'flex', background: 'var(--background)', fontFamily: 'var(--font-poppins), Poppins, sans-serif' }}>
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* ======================== SIDEBAR ======================== */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col shrink-0 transform transition-transform duration-200 ease-in-out md:relative md:transform-none ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
        style={{ width: '240px', background: 'var(--sidebar-bg)', borderRight: '1px solid var(--sidebar-border)', boxShadow: '2px 0 16px rgba(37,99,235,0.06)' }}
      >
        {/* Brand Logo */}
        <div style={{ height: '68px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', borderBottom: '1px solid var(--sidebar-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {logoUrl ? (
              <img src={logoUrl} alt={centerName} style={{ width: '36px', height: '36px', borderRadius: '10px', objectFit: 'cover', border: '1px solid var(--border)' }} />
            ) : (
              <div style={{
                width: '36px', height: '36px', borderRadius: '10px',
                background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(37,99,235,0.3)', flexShrink: 0,
              }}>
                <GraduationCap style={{ width: '19px', height: '19px', color: '#fff' }} />
              </div>
            )}
            <div>
              <span style={{ fontWeight: 700, fontSize: '14px', color: 'var(--heading)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }}>
                {settingsLoading ? '···' : centerName}
              </span>
              <span style={{ fontSize: '10px', fontWeight: 600, color: 'var(--foreground-muted)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>CRM Platform</span>
            </div>
          </div>
          <button className="md:hidden" onClick={() => setIsMobileMenuOpen(false)} style={{ padding: '6px', borderRadius: '8px', color: 'var(--foreground-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
            <X style={{ width: '18px', height: '18px' }} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 custom-scrollbar" style={{ overflowY: 'auto', padding: '14px 10px 8px' }}>
          {(['superadmin', 'admin', 'teacher', 'parent', 'student'].includes(userRole)) && (
            <Link
              href={dashboardHref}
              onClick={() => setIsMobileMenuOpen(false)}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '9px 12px', borderRadius: '10px',
                fontSize: '13.5px', fontWeight: isActive(dashboardHref) ? 600 : 500,
                color: isActive(dashboardHref) ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
                background: isActive(dashboardHref) ? 'var(--sidebar-active-bg)' : 'transparent',
                textDecoration: 'none', transition: 'all 0.15s ease',
                position: 'relative', marginBottom: '4px',
              }}
            >
              {isActive(dashboardHref) && (
                <span style={{ position: 'absolute', left: 0, top: '20%', bottom: '20%', width: '3px', background: 'linear-gradient(to bottom, #2563eb, #4f46e5)', borderRadius: '0 3px 3px 0', boxShadow: '0 0 6px rgba(37,99,235,0.4)' }} />
              )}
              <LayoutDashboard style={{ width: '16px', height: '16px', flexShrink: 0 }} />
              Dashboard
            </Link>
          )}

          {navSections.map((section) => {
            if (!section.roles.includes(userRole)) return null;
            const isAdminOrSuper = userRole === 'admin' || userRole === 'superadmin';
            const filteredItems = section.items.filter((item) => {
              if (item.href === '/users/teachers' || item.href === '/finance' || item.href === '/communications' || item.href === '/settings') return isAdminOrSuper;
              if (item.href === '/users/students' || item.href === '/users/parents') return isAdminOrSuper || userRole === 'teacher';
              if (item.href === '/batches') return isAdminOrSuper || userRole === 'teacher' || userRole === 'student';
              if (item.href === '/reports') return isAdminOrSuper || userRole === 'teacher';
              if (item.href === '/ai-features') return isAdminOrSuper;
              return true;
            });
            if (!filteredItems.length) return null;

            return (
              <div key={section.title} style={{ marginTop: '20px' }}>
                <div style={{
                  fontSize: '10px', fontWeight: 700,
                  padding: '0 12px', marginBottom: '6px', letterSpacing: '0.1em', textTransform: 'uppercase',
                  ...(section.highlight
                    ? { background: 'linear-gradient(90deg, #2563eb, #4f46e5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }
                    : { color: 'var(--sidebar-section)' }),
                }}>
                  {section.title}
                </div>
                {filteredItems.map((item) => {
                  const active = item.matchFn ? item.matchFn(pathname) : isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '10px',
                        padding: '9px 12px', borderRadius: '10px',
                        fontSize: '13.5px', fontWeight: active ? 600 : 500,
                        color: active ? 'var(--sidebar-active-text)' : 'var(--sidebar-text)',
                        background: active ? 'var(--sidebar-active-bg)' : 'transparent',
                        textDecoration: 'none', transition: 'all 0.15s ease',
                        position: 'relative', marginBottom: '2px',
                      }}
                      onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'var(--sidebar-hover-bg)'; (e.currentTarget as HTMLElement).style.color = '#1e293b'; } }}
                      onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--sidebar-text)'; } }}
                    >
                      {active && (
                        <span style={{ position: 'absolute', left: 0, top: '20%', bottom: '20%', width: '3px', background: 'linear-gradient(to bottom, #2563eb, #4f46e5)', borderRadius: '0 3px 3px 0', boxShadow: '0 0 6px rgba(37,99,235,0.4)' }} />
                      )}
                      <item.icon style={{ width: '16px', height: '16px', flexShrink: 0 }} />
                      <span className="flex-1">{item.label}</span>
                      {item.href === '/ai-features' && (
                        <span className="text-[10px] font-black bg-blue-50 text-blue-600 border border-blue-100 px-2 py-0.5 rounded-full uppercase tracking-wider">
                          Soon
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* User & Logout Footer */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--sidebar-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 12px', borderRadius: '12px', background: 'var(--surface-2)', border: '1px solid var(--border)', marginBottom: '8px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 10px rgba(37,99,235,0.25)' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                {session?.user?.name ? session.user.name.charAt(0).toUpperCase() : 'A'}
              </span>
            </div>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--heading)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', margin: 0 }}>{session?.user?.name || 'User'}</p>
              <p style={{ fontSize: '11px', color: 'var(--foreground-muted)', margin: 0, textTransform: 'capitalize', fontWeight: 500 }}>{userRole}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', padding: '9px 12px', borderRadius: '10px', border: 'none', cursor: 'pointer', background: 'transparent', color: 'var(--foreground-muted)', fontSize: '13.5px', fontWeight: 500, transition: 'background 0.15s ease, color 0.15s ease' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = '#fef2f2'; (e.currentTarget as HTMLElement).style.color = '#ef4444'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'transparent'; (e.currentTarget as HTMLElement).style.color = 'var(--foreground-muted)'; }}
          >
            <LogOut style={{ width: '16px', height: '16px', flexShrink: 0 }} />
            Logout
          </button>
        </div>
      </aside>

      {/* ======================== MAIN CONTENT ======================== */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto custom-scrollbar">
        {/* Top Navigation Bar */}
        <header style={{
          height: '68px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 24px', background: '#fff', borderBottom: '1px solid var(--border)',
          boxShadow: '0 1px 8px rgba(37,99,235,0.06)', position: 'sticky', top: 0, zIndex: 30, flexShrink: 0,
        }}>
          <button className="md:hidden" onClick={() => setIsMobileMenuOpen(true)} style={{ padding: '8px', borderRadius: '10px', color: 'var(--foreground-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}>
            <Menu style={{ width: '22px', height: '22px' }} />
          </button>
          <div className="hidden md:flex items-center gap-2">
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--foreground-muted)' }}>{centerName}</span>
            <ChevronRight style={{ width: '14px', height: '14px', color: '#cbd5e1' }} />
            <span style={{ fontSize: '13px', fontWeight: 700, background: 'linear-gradient(90deg, #2563eb, #4f46e5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              {pathname === '/' ? 'Dashboard' : pathname?.split('/').filter(Boolean).map((p: string) => p.charAt(0).toUpperCase() + p.slice(1)).join(' / ')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="hidden md:block" style={{ textAlign: 'right' }}>
              <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--heading)', margin: 0 }}>{session?.user?.name || 'User'}</p>
              <p style={{ fontSize: '11px', color: 'var(--foreground-muted)', margin: 0, textTransform: 'capitalize', fontWeight: 500 }}>{userRole ? userRole.charAt(0).toUpperCase() + userRole.slice(1) : 'User'}</p>
            </div>
            <div style={{
              width: '38px', height: '38px', borderRadius: '12px',
              background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
              border: '2px solid #bfdbfe',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              overflow: 'hidden', cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(37,99,235,0.25)',
            }}>
              {session?.user?.image ? (
                <img src={session.user.image} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>
                  {session?.user?.name ? session.user.name.charAt(0).toUpperCase() : 'A'}
                </span>
              )}
            </div>
          </div>
        </header>
        <main style={{ flex: 1 }}>{children}</main>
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
