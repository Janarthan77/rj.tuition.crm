'use client';
import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { MessageCircle, Mail, Megaphone, Send, Users, FileText, History, CheckCircle2 } from 'lucide-react';

const tabs = [
  { id: 'whatsapp', label: 'WhatsApp Broadcast', icon: MessageCircle },
  { id: 'email', label: 'Email Notifications', icon: Mail },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
];

export default function CommunicationsPage() {
  const [activeTab, setActiveTab] = useState('whatsapp');
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
    fetchCommunications();
  }, []);

  return (
    <div className="bg-white flex-1 w-full p-6 md:p-8 flex flex-col">
      <div className="mb-6 border-b border-gray-100 pb-6">
        <h1 className="text-3xl font-bold text-gray-800 tracking-tight">Communications</h1>
        <p className="text-gray-500 mt-2">Send updates, broadcasts, and announcements to your center.</p>
      </div>

      <div className="flex flex-col xl:flex-row gap-8 flex-1">
        {/* Sidebar Tabs */}
        <div className="w-full xl:w-64 shrink-0">
          <nav className="flex flex-row xl:flex-col space-x-2 xl:space-x-0 xl:space-y-1 overflow-x-auto pb-2 xl:pb-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-600 shadow-sm'
                    : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-blue-600' : 'text-gray-400'}`} />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="mt-8 p-4 rounded-xl border border-blue-100 bg-blue-50/50 hidden xl:block">
            <h4 className="text-sm font-semibold text-blue-800 flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4" /> Message Tips
            </h4>
            <p className="text-xs text-blue-600/80 leading-relaxed">
              Use clear and concise language. For urgent updates, prefer WhatsApp over email. Ensure your recipient lists are up-to-date before sending out broadcasts.
            </p>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-[500px]">
          {activeTab === 'whatsapp' && (
            <div className="animate-in fade-in duration-300">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-green-100 text-green-600 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-800">New WhatsApp Broadcast</h3>
                  <p className="text-sm text-gray-500">Send an instant message to selected groups.</p>
                </div>
              </div>
              
              <div className="bg-white border border-gray-100 rounded-2xl p-6 md:p-8 space-y-6 shadow-sm">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-400" /> Select Audience
                  </label>
                  <select className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all text-gray-700 bg-white">
                    <option value="">Choose recipient group...</option>
                    <option value="all_parents">All Parents</option>
                    <option value="all_students">All Students</option>
                    <option value="all_teachers">All Teachers</option>
                    <option value="batch_10a">Class 10 - Batch A</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-gray-400" /> Message Template (Optional)
                  </label>
                  <select className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all text-gray-700 bg-white">
                    <option value="">Custom Message</option>
                    <option value="fee_reminder">Fee Reminder</option>
                    <option value="holiday_alert">Holiday Alert</option>
                    <option value="exam_schedule">Exam Schedule</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 flex justify-between">
                    <span>Message Body</span>
                    <span className="text-gray-400 font-normal">0/1000</span>
                  </label>
                  <textarea 
                    rows={6}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all text-gray-700 resize-none"
                    placeholder="Type your WhatsApp message here..."
                  ></textarea>
                </div>

                <div className="pt-4 flex justify-end">
                  <button className="flex items-center gap-2 px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-medium transition-all shadow-sm hover:shadow-md active:scale-95">
                    <Send className="w-4 h-4" /> Send Broadcast
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'email' && (
            <div className="animate-in fade-in duration-300">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-800">Compose Email</h3>
                  <p className="text-sm text-gray-500">Send detailed newsletters and reports via email.</p>
                </div>
              </div>
              
              <div className="bg-white border border-gray-100 rounded-2xl p-6 md:p-8 space-y-6 shadow-sm">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">To</label>
                  <select className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-gray-700 bg-white">
                    <option value="">Select recipient group...</option>
                    <option value="all_parents">All Parents</option>
                    <option value="all_students">All Students</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Subject</label>
                  <input 
                    type="text"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-gray-700"
                    placeholder="Email subject line..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Message Body</label>
                  <div className="border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all">
                    <div className="bg-gray-50 border-b border-gray-200 px-4 py-2 flex gap-2">
                      <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 font-bold">B</button>
                      <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 italic">I</button>
                      <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 underline">U</button>
                    </div>
                    <textarea 
                      rows={8}
                      className="w-full px-4 py-3 focus:outline-none text-gray-700 resize-none border-0"
                      placeholder="Type your email content here..."
                    ></textarea>
                  </div>
                </div>

                <div className="pt-4 flex justify-between items-center">
                  <button className="text-gray-500 hover:text-gray-700 text-sm font-medium px-4 py-2">
                    Save Draft
                  </button>
                  <button className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all shadow-sm hover:shadow-md active:scale-95">
                    <Send className="w-4 h-4" /> Send Email
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'announcements' && (
            <div className="animate-in fade-in duration-300">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center shrink-0">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">Notice Board</h3>
                    <p className="text-sm text-gray-500">Post announcements to student and parent dashboards.</p>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <div className="lg:col-span-3 bg-white border border-gray-100 rounded-2xl p-6 space-y-6 shadow-sm h-fit">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Announcement Title</label>
                    <input 
                      type="text"
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all text-gray-700"
                      placeholder="e.g. Center closed tomorrow due to heavy rain"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700">Details</label>
                    <textarea 
                      rows={4}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all text-gray-700 resize-none"
                      placeholder="Provide additional details..."
                    ></textarea>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button className="flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-medium transition-all shadow-sm hover:shadow-md active:scale-95">
                      <Megaphone className="w-4 h-4" /> Publish Notice
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-2 space-y-4">
                  <h4 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                    <History className="w-4 h-4" /> Recent Announcements
                  </h4>
                  <div className="space-y-3">
                    {announcements.map((a: any, i: number) => (
                      <div key={a.id || i} className="p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-white hover:shadow-sm transition-all cursor-pointer">
                        <div className="flex justify-between items-start mb-2">
                          <h5 className="font-semibold text-gray-800 text-sm">{a.title}</h5>
                          <span className="text-xs text-gray-400">{new Date(a.created_at || Date.now()).toLocaleDateString()}</span>
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-2">{a.details}</p>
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
