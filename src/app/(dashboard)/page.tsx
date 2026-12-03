'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Loader2, GraduationCap, UsersRound, CalendarDays,
  ClipboardCheck, ArrowRight, BookOpen, PenTool,
  TrendingUp, Users, Wallet, FileText, Sparkles, Megaphone, Palmtree
} from 'lucide-react';
import Link from 'next/link';

type User = {
  id: string;
  name: string;
  email: string;
  mobile: string;
  role: string;
  isActive?: boolean;
};

export default function Dashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;
  const userId = session?.user?.id;
  const userName = session?.user?.name || 'User';
  const [users, setUsers] = useState<User[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [finTransactions, setFinTransactions] = useState<any[]>([]);
  const [notices, setNotices] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
      return;
    }
    if (userRole === 'parent') {
      router.replace('/parent');
      return;
    }
    if (userRole === 'student') {
      router.replace('/student');
      return;
    }
    if (status === 'authenticated') {
      fetchDashboardData();
    }
  }, [status, userRole, router]);

  const fetchDashboardData = async () => {
    try {
      const [usersRes, batchesRes, finRes, noticeRes, holidayRes] = await Promise.all([
        fetch('/api/users').then(r => r.json()).catch(() => ({ users: [] })),
        fetch('/api/batches').then(r => r.json()).catch(() => ({ batches: [] })),
        fetch('/api/finance').then(r => r.json()).catch(() => ({ transactions: [] })),
        fetch('/api/notices').then(r => r.json()).catch(() => ({ notices: [] })),
        fetch('/api/holidays').then(r => r.json()).catch(() => ({ holidays: [] })),
      ]);
      setUsers(usersRes.users || []);
      setBatches(batchesRes.batches || []);
      setFinTransactions(finRes.transactions || []);
      setNotices(noticeRes.notices || []);
      setHolidays(holidayRes.holidays || []);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const isTeacher = userRole === 'teacher';

  // 1. Assigned Batches for Teacher
  const assignedBatches = useMemo(() => {
    if (!isTeacher) return batches;
    return batches.filter((b: any) => b.teacherId === userId || b.Teacher?.id === userId);
  }, [batches, isTeacher, userId]);

  // 2. Assigned Students for Teacher
  const assignedStudents = useMemo(() => {
    const allStudents = users.filter(u => u.role === 'student');
    if (!isTeacher) return allStudents;

    const assignedBatchIds = new Set(assignedBatches.map((b: any) => b.id));
    const assignedStudentIdsFromBatches = new Set<string>();

    assignedBatches.forEach((b: any) => {
      if (Array.isArray(b.Students)) {
        b.Students.forEach((st: any) => {
          if (st.id) assignedStudentIdsFromBatches.add(st.id);
        });
      }
    });

    return allStudents.filter((st: any) => {
      if (st.studentProfile?.teacherId === userId || (st as any).teacherId === userId) return true;
      if (st.id && assignedStudentIdsFromBatches.has(st.id)) return true;
      if (st.studentProfile?.id && assignedStudentIdsFromBatches.has(st.studentProfile.id)) return true;

      const studentBatches = st.studentProfile?.Batches || (st as any).Batches || [];
      if (studentBatches.some((sb: any) => assignedBatchIds.has(sb.id) || sb.teacherId === userId)) {
        return true;
      }

      return false;
    });
  }, [users, assignedBatches, isTeacher, userId]);

  // 3. Assigned Parents for Teacher
  const assignedParents = useMemo(() => {
    const allParents = users.filter(u => u.role === 'parent');
    if (!isTeacher) return allParents;

    const parentIdentifiers = new Set<string>();

    assignedStudents.forEach((st: any) => {
      const pId = st.studentProfile?.parentId || (st as any).parentId;
      if (pId) parentIdentifiers.add(pId);

      const pUserId = st.studentProfile?.Parent?.userId || st.studentProfile?.Parent?.User?.id;
      if (pUserId) parentIdentifiers.add(pUserId);

      const pName = st.studentProfile?.Parent?.name;
      if (pName) parentIdentifiers.add(pName);
    });

    return allParents.filter((p: any) => {
      if (p.id && parentIdentifiers.has(p.id)) return true;
      if ((p as any).parentProfile?.id && parentIdentifiers.has((p as any).parentProfile.id)) return true;
      if (p.name && parentIdentifiers.has(p.name)) return true;

      const parentStudents = (p as any).parentProfile?.students || [];
      if (parentStudents.some((ps: any) => assignedStudents.some((as: any) => as.id === ps.userId || as.studentProfile?.id === ps.id || as.id === ps.id))) {
        return true;
      }

      return false;
    });
  }, [users, assignedStudents, isTeacher]);

  const teachers = useMemo(() => users.filter(u => u.role === 'teacher'), [users]);

  // Month-End Salary Alert Intimation Logic for Admin Dashboard
  const today = useMemo(() => new Date(), []);
  const currentMonthName = useMemo(() => today.toLocaleString('default', { month: 'long' }), [today]);
  const daysInMonth = useMemo(() => new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate(), [today]);
  const isEndOfMonth = today.getDate() >= Math.max(1, daysInMonth - 5);

  const pendingSalaryTeachers = useMemo(() => {
    if (['teacher', 'parent', 'student'].includes(userRole || '')) return [];
    return teachers.filter(t => {
      const isPaid = finTransactions.some((tx: any) => {
        if (tx.type !== 'Salary') return false;
        const d = new Date(tx.date);
        return d.getFullYear() === today.getFullYear() && 
               d.getMonth() === today.getMonth() &&
               (tx.description?.toLowerCase().includes(t.name.toLowerCase()) || tx.description?.includes(t.id));
      });
      return !isPaid;
    });
  }, [teachers, finTransactions, userRole, today]);

  const showSalaryAlert = isEndOfMonth && pendingSalaryTeachers.length > 0;

  const todayNotices = useMemo(() => {
    const todayStr = new Date().toDateString();
    return notices.filter((n: any) => new Date(n.createdAt).toDateString() === todayStr);
  }, [notices]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', background: 'var(--background)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '18px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(99,102,241,0.5)',
          }}>
            <Loader2 style={{ width: '26px', height: '26px', color: '#fff' }} className="animate-spin" />
          </div>
          <p style={{ fontWeight: 500, color: 'var(--foreground-muted)', fontSize: '14px' }}>Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  const statCards = isTeacher
    ? [
        {
          label: 'Assigned Students',
          value: assignedStudents.length,
          sub: 'Assigned Enrolled Students',
          icon: GraduationCap,
          gradient: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
          glow: 'rgba(99, 102, 241, 0.4)',
          borderTop: '#6366f1',
        },
        {
          label: 'Assigned Batches',
          value: assignedBatches.length,
          sub: 'Active Assigned Batches',
          icon: CalendarDays,
          gradient: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
          glow: 'rgba(16, 185, 129, 0.4)',
          borderTop: '#10b981',
        },
        {
          label: 'Assigned Parents',
          value: assignedParents.length,
          sub: 'Parent Contacts of Students',
          icon: Users,
          gradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
          glow: 'rgba(245, 158, 11, 0.4)',
          borderTop: '#f59e0b',
        },
        {
          label: 'Academics',
          value: null,
          sub: 'Schedules & Classes',
          icon: BookOpen,
          gradient: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)',
          glow: 'rgba(139, 92, 246, 0.4)',
          borderTop: '#8b5cf6',
          link: { href: '/batches', label: 'View Batches' },
        },
      ]
    : [
        {
          label: 'Total Students',
          value: users.filter(u => u.role === 'student').length,
          sub: 'Active Enrolled Students',
          icon: GraduationCap,
          gradient: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
          glow: 'rgba(99, 102, 241, 0.4)',
          borderTop: '#6366f1',
        },
        {
          label: 'Teachers',
          value: teachers.length,
          sub: 'Faculty Members',
          icon: UsersRound,
          gradient: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
          glow: 'rgba(16, 185, 129, 0.4)',
          borderTop: '#10b981',
        },
        {
          label: 'Parents',
          value: users.filter(u => u.role === 'parent').length,
          sub: 'Parent Contacts',
          icon: Users,
          gradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
          glow: 'rgba(245, 158, 11, 0.4)',
          borderTop: '#f59e0b',
        },
        {
          label: 'Academics',
          value: null,
          sub: 'Schedules & Classes',
          icon: CalendarDays,
          gradient: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)',
          glow: 'rgba(139, 92, 246, 0.4)',
          borderTop: '#8b5cf6',
          link: { href: '/batches', label: 'View Batches' },
        },
      ];

  const quickActions = [
    {
      href: '/attendance',
      icon: ClipboardCheck,
      gradient: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
      glow: 'rgba(99,102,241,0.3)',
      label: 'Mark Attendance',
      desc: 'Record daily student & teacher attendance',
    },
    {
      href: '/exams',
      icon: BookOpen,
      gradient: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
      glow: 'rgba(16,185,129,0.3)',
      label: 'Manage Exams',
      desc: 'Create test schedules & post results',
    },
    {
      href: '/homework',
      icon: PenTool,
      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)',
      glow: 'rgba(139,92,246,0.3)',
      label: 'Assign Homework',
      desc: 'Upload assignments & track submissions',
    },
    {
      href: '/finance/fees',
      icon: Wallet,
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
      glow: 'rgba(245,158,11,0.3)',
      label: 'Manage Fees',
      desc: 'Track fee payments & outstanding dues',
    },
    {
      href: '/reports',
      icon: FileText,
      gradient: 'linear-gradient(135deg, #06b6d4 0%, #22d3ee 100%)',
      glow: 'rgba(6,182,212,0.3)',
      label: 'View Reports',
      desc: 'Analytics & performance reports',
    },
    {
      href: '/notes',
      icon: TrendingUp,
      gradient: 'linear-gradient(135deg, #f43f5e 0%, #fb7185 100%)',
      glow: 'rgba(244,63,94,0.3)',
      label: 'Study Notes',
      desc: 'Upload & share study materials',
    },
  ];

  return (
    <div className="p-4 sm:p-8 min-h-[calc(100vh-68px)]" style={{ background: 'var(--background)', fontFamily: 'var(--font-poppins), Poppins, sans-serif' }}>

      {/* Month-End Salary Reminder Alert Banner */}
      {showSalaryAlert && (
        <div className="mb-6 bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 text-white p-5 rounded-2xl shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-in slide-in-from-top duration-300 border border-white/20">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-md shrink-0">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-extrabold text-base flex items-center gap-2">
                📢 Month-End Teacher Salary Reminder ({currentMonthName} {today.getFullYear()})
              </h3>
              <p className="text-xs text-amber-50 font-medium mt-0.5">
                Today is month-end period ({today.getDate()}/{today.getMonth() + 1}/{today.getFullYear()}). Salary is pending for {pendingSalaryTeachers.length} teacher(s): <span className="font-bold underline">{pendingSalaryTeachers.map(t => t.name).join(', ')}</span>.
              </p>
            </div>
          </div>
          <Link
            href="/finance"
            className="bg-white text-slate-800 hover:bg-slate-50 px-5 py-2.5 rounded-xl text-xs font-black transition-all shadow-lg hover:shadow-xl shrink-0"
          >
            Pay Salary Now
          </Link>
        </div>
      )}

      {/* Center Holidays Banner */}
      {holidays.length > 0 && (
        <div className="mb-6 bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Palmtree className="w-5 h-5 text-white" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm text-white">Declared Tuition Center Holidays</h4>
              <p className="text-xs text-emerald-100 font-medium mt-0.5">
                {holidays.map((h: any) => `${h.name} (${new Date(h.date).toLocaleDateString()})`).join(' • ')}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-extrabold bg-white/20 px-3 py-1 rounded-full uppercase tracking-wider shrink-0 whitespace-nowrap">
            {holidays.length} Declared Holiday(s)
          </span>
        </div>
      )}

      {/* Center Notice Board Today's Announcements Banner */}
      {todayNotices.length > 0 && (
        <div className="mb-6 bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 text-white shadow-xl relative overflow-hidden">
          <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-blue-400 animate-pulse" />
              <h3 className="font-extrabold text-sm text-white" style={{ color: '#ffffff' }}>Today's Center Announcements</h3>
            </div>
            {(userRole === 'admin' || userRole === 'superadmin') && (
              <Link href="/communications" className="text-xs font-bold text-blue-400 hover:underline">
                Manage Notices ({notices.length}) →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {todayNotices.slice(0, 2).map((notice: any) => (
              <div key={notice.id} className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700/80 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 uppercase tracking-wider">
                    {notice.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Today
                  </span>
                </div>
                <h4 className="font-bold text-sm text-white" style={{ color: '#ffffff' }}>{notice.title}</h4>
                <p className="text-xs text-slate-300 line-clamp-2">{notice.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================
          WELCOME HERO BANNER
          ======================== */}
      <div
        className="p-5 sm:p-8 md:p-10 rounded-3xl mb-7 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #0f0c29 0%, #1a1060 40%, #24243e 100%)',
          border: '1px solid rgba(99,102,241,0.2)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
        }}
      >
        {/* Animated Mesh Orbs */}
        <div style={{
          position: 'absolute', top: '-80px', right: '-60px',
          width: '300px', height: '300px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} className="mesh-orb" />
        <div style={{
          position: 'absolute', bottom: '-80px', left: '200px',
          width: '240px', height: '240px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)',
          pointerEvents: 'none', animationDelay: '4s',
        }} className="mesh-orb" />
        <div style={{
          position: 'absolute', top: '30px', right: '250px',
          width: '120px', height: '120px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, transparent 70%)',
          pointerEvents: 'none', animationDelay: '8s',
        }} className="mesh-orb" />

        {/* Grid pattern overlay */}
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.04,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
        }} />

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ marginBottom: '12px' }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                background: 'rgba(99,102,241,0.2)',
                border: '1px solid rgba(99,102,241,0.4)',
                color: '#a5b4fc',
                fontSize: '11px', fontWeight: 700, padding: '5px 14px',
                borderRadius: '20px', letterSpacing: '0.1em', textTransform: 'uppercase',
              }}>
                <Sparkles style={{ width: '11px', height: '11px' }} />
                Tuition Center Portal
              </span>
            </div>
            <h1 style={{ fontSize: '32px', fontWeight: 800, color: '#fff', letterSpacing: '-0.02em', margin: '0 0 10px 0', lineHeight: 1.2 }}>
              Welcome Back, <span style={{ background: 'linear-gradient(90deg, #818cf8, #a78bfa, #c4b5fd)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{userName}!</span> 👋
            </h1>
            <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.55)', maxWidth: '500px', lineHeight: 1.7, margin: 0, fontWeight: 400 }}>
              Manage your tuition center operations seamlessly. Track student enrollments, teacher assignments, batches, exams, and attendance in real time.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>
            <Link
              href="/users/students"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '8px',
                background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                color: '#fff',
                fontWeight: 700, fontSize: '13px', padding: '12px 24px',
                borderRadius: '12px', textDecoration: 'none',
                boxShadow: '0 8px 24px rgba(99,102,241,0.5)',
                transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                position: 'relative', overflow: 'hidden',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
                (e.currentTarget as HTMLElement).style.boxShadow = '0 12px 32px rgba(99,102,241,0.6)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
                (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 24px rgba(99,102,241,0.5)';
              }}
            >
              <GraduationCap style={{ width: '16px', height: '16px' }} />
              Manage Students
            </Link>
          </div>
        </div>
      </div>

      {/* ========================
          STAT CARDS
          ======================== */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        {statCards.map((card) => (
          <div
            key={card.label}
            style={{
              background: 'var(--card)',
              border: '1px solid var(--border)',
              borderRadius: '18px',
              padding: '24px',
              position: 'relative',
              overflow: 'hidden',
              transition: 'box-shadow 0.25s ease, border-color 0.25s ease, transform 0.25s ease',
              cursor: card.link ? 'pointer' : 'default',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.boxShadow = `0 12px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(99,102,241,0.3)`;
              (e.currentTarget as HTMLElement).style.transform = 'translateY(-3px)';
              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.25)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.boxShadow = 'none';
              (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
            }}
          >
            {/* Top gradient accent bar */}
            <div style={{
              position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
              background: card.gradient,
              boxShadow: `0 0 12px ${card.glow}`,
            }} />

            {/* Subtle background glow */}
            <div style={{
              position: 'absolute', top: '-20px', right: '-20px',
              width: '100px', height: '100px', borderRadius: '50%',
              background: `radial-gradient(circle, ${card.glow.replace('0.4', '0.08')} 0%, transparent 70%)`,
              pointerEvents: 'none',
            }} />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--foreground-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                {card.label}
              </span>
              <div style={{
                width: '38px', height: '38px', borderRadius: '12px',
                background: card.gradient,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 4px 16px ${card.glow}`,
              }}>
                <card.icon style={{ width: '18px', height: '18px', color: '#fff' }} />
              </div>
            </div>

            {card.value !== null ? (
              <p style={{
                fontSize: '38px', fontWeight: 800, color: 'var(--heading)', margin: '0 0 4px 0', lineHeight: 1,
                background: card.gradient, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>
                {card.value}
              </p>
            ) : card.link ? (
              <Link
                href={card.link.href}
                style={{
                  fontSize: '13px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px',
                  textDecoration: 'none', margin: '0 0 4px 0',
                  background: card.gradient, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                }}
              >
                {card.link.label} <ArrowRight style={{ width: '13px', height: '13px', color: '#8b5cf6' }} />
              </Link>
            ) : null}
            <p style={{ fontSize: '12px', color: 'var(--foreground-muted)', margin: 0, fontWeight: 400 }}>
              {card.sub}
            </p>
          </div>
        ))}
      </div>

      {/* ========================
          QUICK ACTIONS
          ======================== */}
      <div
        style={{
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: '22px',
          padding: '26px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Section header glow */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.5), rgba(139,92,246,0.5), transparent)',
        }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h3 style={{
              fontSize: '17px', fontWeight: 700, margin: 0,
              background: 'linear-gradient(90deg, #e2e8f0, #a5b4fc)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
            }}>
              Quick Management Actions
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--foreground-muted)', margin: '3px 0 0 0', fontWeight: 400 }}>
              Frequently used tools for daily operations
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              style={{
                display: 'flex', alignItems: 'center', gap: '14px',
                padding: '16px 18px', borderRadius: '14px',
                border: '1px solid var(--border)',
                textDecoration: 'none',
                transition: 'all 0.2s ease',
                background: 'var(--surface-2)',
                position: 'relative', overflow: 'hidden',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'rgba(99,102,241,0.35)';
                (e.currentTarget as HTMLElement).style.background = 'var(--surface-3)';
                (e.currentTarget as HTMLElement).style.boxShadow = `0 8px 24px rgba(0,0,0,0.3), 0 0 0 1px rgba(99,102,241,0.2)`;
                (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)';
                (e.currentTarget as HTMLElement).style.background = 'var(--surface-2)';
                (e.currentTarget as HTMLElement).style.boxShadow = 'none';
                (e.currentTarget as HTMLElement).style.transform = 'translateY(0)';
              }}
            >
              <div style={{
                width: '44px', height: '44px', borderRadius: '13px',
                background: action.gradient,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
                boxShadow: `0 6px 18px ${action.glow}`,
              }}>
                <action.icon style={{ width: '20px', height: '20px', color: '#fff' }} />
              </div>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--heading)', margin: 0 }}>{action.label}</p>
                <p style={{ fontSize: '11.5px', color: 'var(--foreground-muted)', margin: '2px 0 0 0', fontWeight: 400 }}>{action.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

