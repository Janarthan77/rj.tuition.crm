'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  MessageCircle,
  Mail,
  Megaphone,
  Clock,
  ShieldCheck,
  Zap,
  ArrowRight,
  Plus,
  Trash2,
  Filter,
  BellRing,
  Tag,
  Users,
  Loader2,
  X,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CommunicationsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;
  const isAdmin = ['admin', 'superadmin', 'teacher'].includes(userRole || '');

  useEffect(() => {
    if (userRole && !['admin', 'superadmin', 'teacher', 'student', 'parent'].includes(userRole)) {
      router.replace('/');
    }
  }, [userRole, router]);

  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Notice Form State
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [target, setTarget] = useState('All');

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notices');
      const data = await res.json();
      setNotices(data.notices || []);
    } catch (err) {
      console.error('Error loading notices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return alert('Please enter notice title and content.');
    setSubmitting(true);
    try {
      const res = await fetch('/api/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, category, target })
      });
      if (res.ok) {
        setTitle('');
        setContent('');
        setCategory('General');
        setTarget('All');
        setIsModalOpen(false);
        fetchNotices();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to publish notice.');
      }
    } catch (err) {
      console.error('Error posting notice:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    if (!confirm('Are you sure you want to delete this notice?')) return;
    try {
      const res = await fetch(`/api/notices?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setNotices(prev => prev.filter(n => n.id !== id));
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to delete notice.');
      }
    } catch (err) {
      console.error('Error deleting notice:', err);
    }
  };

  const filteredNotices = notices.filter(n => {
    if (selectedCategory !== 'All' && n.category !== selectedCategory) return false;
    return true;
  });

  const previewFeatures = [
    {
      icon: MessageCircle,
      title: 'WhatsApp Broadcast Engine',
      desc: 'Broadcast class schedules, exam alerts, and holiday notifications directly to parent and student WhatsApp numbers with delivery status.',
      gradient: 'from-emerald-500 via-teal-500 to-emerald-700',
      tag: 'WhatsApp API Integration',
      status: 'Coming Soon'
    },
    {
      icon: Mail,
      title: 'Automated Email Engine',
      desc: 'Send rich HTML newsletters, monthly academic progress reports, and fee payment receipts automatically with 1-click bulk delivery.',
      gradient: 'from-blue-600 via-indigo-600 to-purple-600',
      tag: 'SMTP & Cloud Mailer',
      status: 'Coming Soon'
    }
  ];

  return (
    <div className="min-h-screen w-full p-4 md:p-8 flex flex-col space-y-8" style={{ background: "var(--background)" }}>
      {/* Top Hero Container */}
      <div className="w-full rounded-3xl bg-slate-900 text-white p-8 md:p-12 shadow-2xl relative overflow-hidden border border-slate-800 space-y-6">
        <div className="absolute top-0 right-0 -mr-24 -mt-24 w-[400px] h-[400px] bg-blue-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -ml-24 -mb-24 w-[400px] h-[400px] bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800/80 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500/20 rounded-2xl border border-blue-400/30 backdrop-blur-md">
              <Megaphone className="w-6 h-6 text-blue-400 animate-pulse" />
            </div>
            <div>
              <span className="text-blue-400 font-extrabold text-xs uppercase tracking-widest block">System Communications</span>
              <span className="text-white font-extrabold text-sm">Center Notice Board & Announcements</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            <span className="inline-flex items-center justify-center gap-2 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-extrabold px-4 py-2 rounded-full uppercase tracking-wider whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Digital Notice Board Active
            </span>
            {isAdmin && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full sm:w-auto justify-center flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-5 py-2.5 rounded-full text-xs font-extrabold shadow-lg shadow-blue-500/25 transition-all whitespace-nowrap"
              >
                <Plus className="w-4 h-4" /> Post New Announcement
              </button>
            )}
          </div>
        </div>

        <div className="relative z-10 space-y-4 max-w-3xl">
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white" style={{ color: '#ffffff' }}>
            Center Digital Notice Board
          </h1>
          <p className="text-slate-300 text-sm md:text-base font-medium leading-relaxed">
            Real-time digital announcement feed for parents and students. Stay updated on center holidays, exam time tables, fee reminders, and general notices.
          </p>
        </div>
      </div>

      {/* Notice Board Feed Section */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-xl font-extrabold text-slate-800 flex items-center gap-2">
            <BellRing className="w-5 h-5 text-blue-600" /> Active Announcements ({filteredNotices.length})
          </h2>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar no-scrollbar flex-nowrap max-w-full pb-1 shrink-0">
            {['All', 'General', 'Urgent', 'Exams', 'Holidays'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all border shrink-0 whitespace-nowrap ${selectedCategory === cat
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Notices Grid */}
        {loading ? (
          <div className="flex justify-center items-center py-16 text-slate-400 font-medium">
            <Loader2 className="w-6 h-6 animate-spin mr-2 text-blue-600" /> Loading notice board...
          </div>
        ) : filteredNotices.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center space-y-3 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto font-black">
              <Megaphone className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-slate-800 text-base">No announcements posted yet</h3>
            <p className="text-slate-500 text-xs max-w-md mx-auto">
              No notices match your filter. Admin and teachers can click "Post New Announcement" to publish updates for parents and students.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredNotices.map((notice) => {
              const categoryColors: { [key: string]: string } = {
                Urgent: 'bg-rose-50 text-rose-600 border-rose-200',
                Exams: 'bg-purple-50 text-purple-600 border-purple-200',
                Holidays: 'bg-emerald-50 text-emerald-600 border-emerald-200',
                General: 'bg-blue-50 text-blue-600 border-blue-200'
              };

              return (
                <div
                  key={notice.id}
                  className="bg-white border border-slate-100 rounded-3xl p-6 shadow-slate-200 hover:shadow-xl transition-all flex flex-col justify-between space-y-4 relative group"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-black px-3 py-1 rounded-full border uppercase tracking-wider ${categoryColors[notice.category] || categoryColors.General}`}>
                          {notice.category}
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full flex items-center gap-1">
                          <Users className="w-3 h-3" /> Target: {notice.target}
                        </span>
                      </div>
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteNotice(notice.id)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-full hover:bg-rose-50 transition-colors"
                          title="Delete Notice"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <h3 className="font-extrabold text-slate-800 text-lg leading-snug">{notice.title}</h3>
                    <p className="text-slate-600 text-xs font-medium leading-relaxed whitespace-pre-wrap">{notice.content}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-[11px] text-slate-400 font-medium">
                    <span>Posted by <strong className="text-slate-700">{notice.author || 'Admin'}</strong></span>
                    <span>{new Date(notice.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upcoming Modules (Coming Soon) */}
      <div className="pt-6 space-y-4">
        <h2 className="text-lg font-extrabold text-slate-800">Additional Messaging Channels (Coming Soon)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {previewFeatures.map((feat, i) => (
            <div
              key={i}
              className="bg-slate-900 text-white border border-slate-800 rounded-3xl p-6 flex flex-col justify-between space-y-4 shadow-xl"
            >
              <div>
                <div className="flex justify-between items-center mb-4">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${feat.gradient} text-white flex items-center justify-center shadow-lg`}>
                    <feat.icon className="w-6 h-6" />
                  </div>
                  <span className="bg-white/10 text-slate-300 border border-white/10 text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider">
                    {feat.status}
                  </span>
                </div>
                <h3 className="font-extrabold text-white text-lg mb-2" style={{ color: '#ffffff' }}>{feat.title}</h3>
                <p className="text-slate-300 text-xs font-medium leading-relaxed">{feat.desc}</p>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-blue-400">
                <span className="text-[11px] text-slate-400 font-mono">{feat.tag}</span>
                <span className="flex items-center gap-1">
                  In Active R&D <Clock className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Post Notice Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg bg-white rounded-3xl z-50 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex justify-between items-center p-6 bg-slate-50 border-b border-slate-100">
                <h2 className="md:text-xl text-lg font-extrabold text-slate-800 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-blue-600" /> Post New Announcement
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateNotice} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Notice Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Independence Day Holiday Announcement"
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 text-sm font-bold bg-slate-50 focus:bg-white transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 text-xs font-bold bg-slate-50 focus:bg-white transition-all"
                    >
                      <option value="General">📢 General</option>
                      <option value="Urgent">⚡ Urgent</option>
                      <option value="Exams">📚 Exams</option>
                      <option value="Holidays">🌴 Holidays</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Target Audience</label>
                    <select
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 text-xs font-bold bg-slate-50 focus:bg-white transition-all"
                    >
                      <option value="All">All (Everyone - Students, Parents & Teachers)</option>
                      <option value="Teachers">Teachers Only</option>
                      <option value="Students & Parents">Students & Parents</option>
                      <option value="Students">Students Only</option>
                      <option value="Parents">Parents Only</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1">Notice Description</label>
                  <textarea
                    required
                    rows={4}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write detailed announcement message here..."
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 text-xs font-medium bg-slate-50 focus:bg-white transition-all resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 text-xs transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-extrabold text-xs shadow-lg shadow-blue-500/25 transition-all flex items-center gap-2"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Publish Announcement
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
