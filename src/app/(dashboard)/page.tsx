'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState, useMemo } from 'react';
import {
  Loader2, GraduationCap, UsersRound, CalendarDays,
  ClipboardCheck, ArrowRight, BookOpen, PenTool,
  TrendingUp, Users, Wallet, FileText, Sparkles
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
  const { data: session } = useSession();
  const userRole = session?.user?.role;
  const userName = session?.user?.name || 'Admin';
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      setUsers(data.users || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const students = useMemo(() => users.filter(u => u.role === 'student'), [users]);
  const teachers = useMemo(() => users.filter(u => u.role === 'teacher'), [users]);
  const parents = useMemo(() => users.filter(u => u.role === 'parent'), [users]);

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

  const statCards = [
    {
      label: 'Total Students',
      value: students.length,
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
      value: parents.length,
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
    <div style={{ padding: '28px', background: 'var(--background)', minHeight: 'calc(100vh - 68px)', fontFamily: 'var(--font-poppins), Poppins, sans-serif' }}>

      {/* ========================
          WELCOME HERO BANNER
          ======================== */}
      <div
        style={{
          borderRadius: '24px',
          padding: '40px 44px',
          marginBottom: '28px',
          position: 'relative',
          overflow: 'hidden',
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
