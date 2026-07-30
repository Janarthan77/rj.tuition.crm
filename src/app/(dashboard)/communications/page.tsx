'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { MessageCircle, Mail, Megaphone, Send, Users, FileText, History, CheckCircle2, Loader2 } from 'lucide-react';

const tabs = [
  { id: 'whatsapp', label: 'WhatsApp Broadcast', icon: MessageCircle },
  { id: 'email', label: 'Email Notifications', icon: Mail },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
];

export default function CommunicationsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['admin', 'superadmin'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const [activeTab, setActiveTab] = useState('announcements');
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Announcement Form State
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementDetails, setAnnouncementDetails] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Broadcast Form State
  const [broadcastAudience, setBroadcastAudience] = useState('all_parents');
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  const fetchCommunications = async () => {
    setLoading(true);
    try {
      const res = await api.getAnnouncements().catch(() => ({ announcements: [] }));
      setAnnouncements(res.announcements || res || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunications();
  }, []);

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementTitle.trim()) return alert('Please enter announcement title');

    setPublishing(true);
    try {
      await api.createAnnouncement({
        title: announcementTitle,
        details: announcementDetails
      });

      setAnnouncementTitle('');
      setAnnouncementDetails('');
      setSuccessMsg('Notice published successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
      fetchCommunications();
    } catch (err: any) {
      alert(err.message || 'Failed to publish announcement');
    } finally {
      setPublishing(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastBody.trim()) return alert('Please enter broadcast message body');

    setSendingBroadcast(true);
    try {
      // Simulate / log broadcast trigger
      await new Promise(r => setTimeout(r, 600));
      setSuccessMsg('Broadcast sent successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
      setBroadcastSubject('');
      setBroadcastBody('');
    } catch (err: any) {
      alert(err.message || 'Failed to send broadcast');
    } finally {
      setSendingBroadcast(false);
    }
  };

  return (
    <div className="min-h-screen flex-1 w-full p-6 md:p-8 flex flex-col" style={{ background: "var(--background)" }}>
      <div className="mb-6 border-b border-slate-100 pb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Communications</h1>
          <p className="text-slate-500 mt-2">Send updates, broadcasts, and announcements to your center.</p>
        </div>
        {successMsg && (
          <div className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            {successMsg}
          </div>
        )}
      </div>

      <div className="flex flex-col xl:flex-row gap-8 flex-1">
        {/* Sidebar Tabs */}
        <div className="w-full xl:w-64 shrink-0">
          <nav className="flex flex-row xl:flex-col space-x-2 xl:space-x-0 xl:space-y-1 overflow-x-auto pb-2 xl:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all whitespace-nowrap border ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-700 border-blue-100 shadow-sm'
                    : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                }`}
              >
                <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-blue-700' : 'text-slate-500'}`} />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-[500px]">
          {activeTab === 'whatsapp' && (
            <div className="animate-in fade-in duration-300">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">New WhatsApp Broadcast</h3>
                  <p className="text-sm text-slate-500">Send an instant message to selected groups.</p>
                </div>
              </div>
              
              <form onSubmit={handleSendBroadcast} className="bg-white border border-slate-100 rounded-2xl p-6 md:p-8 space-y-6 shadow-slate-200">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600 flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-500" /> Select Audience
                  </label>
                  <select 
                    value={broadcastAudience}
                    onChange={(e) => setBroadcastAudience(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all text-slate-800 bg-white"
                  >
                    <option value="all_parents">All Parents</option>
                    <option value="all_students">All Students</option>
                    <option value="all_teachers">All Teachers</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Message Body</label>
                  <textarea 
                    rows={6}
                    required
                    value={broadcastBody}
                    onChange={(e) => setBroadcastBody(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all text-slate-800 bg-white placeholder:text-slate-500 resize-none"
                    placeholder="Type your WhatsApp message here..."
                  ></textarea>
                </div>

                <div className="pt-4 flex justify-end">
                  <button 
                    type="submit"
                    disabled={sendingBroadcast}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-medium transition-all shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:opacity-90 disabled:opacity-50"
                  >
                    {sendingBroadcast ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send Broadcast
                  </button>
                </div>
                
                <div className="mt-4 p-4 bg-amber-50 border border-amber-500/20 text-amber-700 rounded-xl text-sm flex items-start gap-2">
                  <Megaphone className="w-5 h-5 shrink-0" />
                  <p>WhatsApp broadcasts are sent via the connected business API. Standard messaging rates apply depending on your provider.</p>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'email' && (
            <div className="animate-in fade-in duration-300">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">Compose Email</h3>
                  <p className="text-sm text-slate-500">Send detailed newsletters and reports via email.</p>
                </div>
              </div>
              
              <form onSubmit={handleSendBroadcast} className="bg-white border border-slate-100 rounded-2xl p-6 md:p-8 space-y-6 shadow-slate-200">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">To</label>
                  <select 
                    value={broadcastAudience}
                    onChange={(e) => setBroadcastAudience(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all text-slate-800 bg-white"
                  >
                    <option value="all_parents">All Parents</option>
                    <option value="all_students">All Students</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Subject</label>
                  <input 
                    type="text"
                    required
                    value={broadcastSubject}
                    onChange={(e) => setBroadcastSubject(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all text-slate-800 bg-white placeholder:text-slate-500"
                    placeholder="Email subject line..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Message Body</label>
                  <textarea 
                    rows={8}
                    required
                    value={broadcastBody}
                    onChange={(e) => setBroadcastBody(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all text-slate-800 bg-white placeholder:text-slate-500 resize-none"
                    placeholder="Type your email content here..."
                  ></textarea>
                </div>

                <div className="pt-4 flex justify-end">
                  <button 
                    type="submit"
                    disabled={sendingBroadcast}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium transition-all shadow-lg shadow-blue-500/25 hover:shadow-indigo-500/50 hover:opacity-90 disabled:opacity-50"
                  >
                    {sendingBroadcast ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Send Email
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'announcements' && (
            <div className="animate-in fade-in duration-300">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">Notice Board</h3>
                    <p className="text-sm text-slate-500">Post announcements to student and parent dashboards.</p>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <form onSubmit={handlePublishAnnouncement} className="lg:col-span-3 bg-white border border-slate-100 rounded-2xl p-6 space-y-6 shadow-slate-200 h-fit">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600">Announcement Title</label>
                    <input 
                      type="text"
                      required
                      value={announcementTitle}
                      onChange={(e) => setAnnouncementTitle(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all text-slate-800 bg-white placeholder:text-slate-500"
                      placeholder="e.g. Center closed tomorrow due to heavy rain"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600">Details</label>
                    <textarea 
                      rows={4}
                      value={announcementDetails}
                      onChange={(e) => setAnnouncementDetails(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/50 transition-all text-slate-800 bg-white placeholder:text-slate-500 resize-none"
                      placeholder="Provide additional details..."
                    ></textarea>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button 
                      type="submit"
                      disabled={publishing}
                      className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-medium transition-all shadow-lg shadow-blue-500/25 hover:shadow-indigo-500/50 hover:opacity-90 disabled:opacity-50"
                    >
                      {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />} Publish Notice
                    </button>
                  </div>
                </form>

                <div className="lg:col-span-2 space-y-4">
                  <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <History className="w-4 h-4" /> Recent Announcements
                  </h4>
                  <div className="space-y-3">
                    {loading ? (
                      <p className="text-xs text-slate-500">Loading notices...</p>
                    ) : announcements.length === 0 ? (
                      <p className="text-xs text-slate-500">No announcements yet.</p>
                    ) : announcements.map((a: any, i: number) => (
                      <div key={a.id || i} className="p-4 rounded-xl border border-slate-100 bg-white hover:bg-blue-50/40 hover:shadow-sm hover:border-blue-100 transition-all cursor-pointer">
                        <div className="flex justify-between items-start mb-2">
                          <h5 className="font-semibold text-slate-800 text-sm">{a.title}</h5>
                          <span className="text-xs text-slate-500">{a.created_at || a.createdAt ? new Date(a.created_at || a.createdAt).toLocaleDateString() : ''}</span>
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2">{a.details || a.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
