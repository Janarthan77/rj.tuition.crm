'use client';
import { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { Building2, Image as ImageIcon, Clock, Calendar, BookOpen, Palmtree, Save, Plus, Loader2, Trash2, CheckCircle2 } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

const tabs = [
  { id: 'details', label: 'Tuition Details', icon: Building2 },
  { id: 'logo', label: 'Logo', icon: ImageIcon },
  { id: 'timetable', label: 'Timetable', icon: Clock },
  { id: 'academic', label: 'Academic Year', icon: Calendar },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'holidays', label: 'Holidays', icon: Palmtree },
];

export default function SettingsPage() {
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

  const [activeTab, setActiveTab] = useState('academic');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Settings State
  const [tuitionName, setTuitionName] = useState('My Tuition Center');
  const [academicYearName, setAcademicYearName] = useState('2026-2027');
  const [termStartDate, setTermStartDate] = useState('2026-07-01');
  const [termEndDate, setTermEndDate] = useState('2026-12-31');
  const [classDuration, setClassDuration] = useState('60');
  const [operatingStart, setOperatingStart] = useState('08:00');
  const [operatingEnd, setOperatingEnd] = useState('20:00');

  const [savingSettings, setSavingSettings] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Modal States
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<{ id?: string; name: string; code: string } | null>(null);
  const [subjectNameInput, setSubjectNameInput] = useState('');
  const [subjectCodeInput, setSubjectCodeInput] = useState('');
  const [savingSubject, setSavingSubject] = useState(false);

  const [isHolidayModalOpen, setIsHolidayModalOpen] = useState(false);
  const [holidayNameInput, setHolidayNameInput] = useState('');
  const [holidayDateInput, setHolidayDateInput] = useState('');
  const [savingHoliday, setSavingHoliday] = useState(false);

  const [subjects, setSubjects] = useState<any[]>([]);
  const [holidays, setHolidays] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.settings) {
          if (data.settings.logoUrl) setLogoUrl(data.settings.logoUrl);
          if (data.settings.name) setTuitionName(data.settings.name);
          if (data.settings.academicYear) setAcademicYearName(data.settings.academicYear);
          if (data.settings.termStartDate) setTermStartDate(data.settings.termStartDate);
          if (data.settings.termEndDate) setTermEndDate(data.settings.termEndDate);
          if (data.settings.classDuration) setClassDuration(data.settings.classDuration);
          if (data.settings.operatingHours) {
            const parts = data.settings.operatingHours.split('-');
            if (parts[0]) setOperatingStart(parts[0]);
            if (parts[1]) setOperatingEnd(parts[1]);
          }
        }
      })
      .catch(err => console.error('Error fetching settings:', err));

    refreshSubjects();
    refreshHolidays();
  }, []);

  const refreshSubjects = () => {
    api.getSubjects().then(res => setSubjects(res.subjects || [])).catch(() => { });
  };

  const refreshHolidays = () => {
    api.getHolidays().then(res => setHolidays(res.holidays || [])).catch(() => { });
  };

  const handleSaveSettings = async (fieldData: Record<string, any>, successMessage = 'Settings updated successfully!') => {
    setSavingSettings(true);
    setSaveSuccessMsg(null);
    try {
      await api.updateSettings(fieldData);
      window.dispatchEvent(new Event('tuition-settings-updated'));
      setSaveSuccessMsg(successMessage);
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (data.url) {
        setLogoUrl(data.url);
        await api.updateSettings({ logoUrl: data.url });
        window.dispatchEvent(new Event('tuition-settings-updated'));
        setSaveSuccessMsg('Logo updated successfully!');
        setTimeout(() => setSaveSuccessMsg(null), 3000);
      }
    } catch (error) {
      console.error('Error uploading logo:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectNameInput.trim()) return;

    setSavingSubject(true);
    try {
      if (editingSubject?.id) {
        await api.updateSubject({ id: editingSubject.id, name: subjectNameInput, description: subjectCodeInput });
      } else {
        await api.createSubject({ name: subjectNameInput, description: subjectCodeInput });
      }
      setIsSubjectModalOpen(false);
      refreshSubjects();
    } catch (err: any) {
      alert(err.message || 'Failed to save subject');
    } finally {
      setSavingSubject(false);
    }
  };

  const handleDeleteSubject = async (id: string) => {
    if (!confirm('Are you sure you want to delete this subject?')) return;
    try {
      await api.deleteSubject(id);
      refreshSubjects();
    } catch (err: any) {
      alert(err.message || 'Failed to delete subject');
    }
  };

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayNameInput.trim() || !holidayDateInput) return;

    setSavingHoliday(true);
    try {
      await api.createHoliday({ name: holidayNameInput, date: holidayDateInput });
      setIsHolidayModalOpen(false);
      setHolidayNameInput('');
      setHolidayDateInput('');
      refreshHolidays();
    } catch (err: any) {
      alert(err.message || 'Failed to add holiday');
    } finally {
      setSavingHoliday(false);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    try {
      await api.deleteHoliday(id);
      refreshHolidays();
    } catch (err: any) {
      alert(err.message || 'Failed to delete holiday');
    }
  };

  return (
    <div className="flex-1 w-full p-4 md:p-8 flex flex-col min-h-screen" style={{ background: "var(--background)" }}>
      <div className="mb-8 border-b border-slate-100 pb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Settings</h1>
          <p className="text-slate-500 mt-2">Manage your tuition center's core configurations.</p>
        </div>
        {saveSuccessMsg && (
          <div className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            {saveSuccessMsg}
          </div>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-8 flex-1">
        {/* Sidebar Tabs */}
        <div className="w-full md:w-64 shrink-0 bg-white md:bg-transparent rounded-2xl md:rounded-none p-2 md:p-0 border border-slate-100 md:border-none">
          <nav className="flex flex-col space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all ${activeTab === tab.id
                  ? 'bg-blue-50 text-blue-700 border-r-2 border-indigo-500'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                  }`}
              >
                <tab.icon className={`w-5 h-5 ${activeTab === tab.id ? 'text-blue-700' : 'text-slate-500'}`} />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-0 md:p-4">
          {activeTab === 'details' && (
            <div className="space-y-6 bg-white border border-slate-100 rounded-2xl p-6 md:p-8 shadow-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Tuition Details</h3>
                <p className="text-sm text-slate-500 mt-1">Basic information about your tuition center.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Tuition Name</label>
                  <input
                    type="text"
                    value={tuitionName}
                    onChange={(e) => setTuitionName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500"
                    placeholder="e.g. Excellence Academy"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Contact Email</label>
                  <input
                    type="email"
                    value={session?.user.email || ""}
                    disabled
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-500 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
              <div className="pt-6 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => handleSaveSettings({ name: tuitionName })}
                  disabled={savingSettings}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
                >
                  {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Changes
                </button>
              </div>
            </div>
          )}

          {activeTab === 'logo' && (
            <div className="space-y-6 bg-white border border-slate-100 rounded-2xl p-6 md:p-8 shadow-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Brand Logo</h3>
                <p className="text-sm text-slate-500 mt-1">Upload your organization logo to display on invoices and reports.</p>
              </div>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleFileUpload}
              />
              <div
                className={`border-2 ${logoUrl ? 'border-solid border-slate-200 p-4 bg-white' : 'border-dashed border-slate-200 p-10 bg-white'} rounded-2xl flex flex-col items-center justify-center text-center hover:border-blue-100 hover:bg-white/80 transition-colors cursor-pointer relative overflow-hidden`}
                onClick={() => fileInputRef.current?.click()}
              >
                {isUploading ? (
                  <div className="flex flex-col items-center p-10">
                    <Loader2 className="w-8 h-8 text-blue-700 animate-spin mb-4" />
                    <p className="text-sm font-medium text-slate-600">Uploading...</p>
                  </div>
                ) : logoUrl ? (
                  <div className="relative w-full max-w-[200px] aspect-square flex items-center justify-center group">
                    <img src={logoUrl} alt="Logo preview" className="max-w-full max-h-full object-contain" />
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                      <p className="text-white text-sm font-medium">Click to change</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-blue-50 text-blue-700 rounded-full flex items-center justify-center mb-4">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                    <p className="text-sm font-semibold text-blue-700">Click to upload or drag and drop</p>
                    <p className="text-xs text-slate-500 mt-1">SVG, PNG, JPG or GIF (max. 800x400px)</p>
                  </>
                )}
              </div>
            </div>
          )}

          {activeTab === 'timetable' && (
            <div className="space-y-6 bg-white border border-slate-100 rounded-2xl p-6 md:p-8 shadow-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Timetable Settings</h3>
                <p className="text-sm text-slate-500 mt-1">Configure default durations and timings for batches.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Default Class Duration (mins)</label>
                  <input
                    type="number"
                    value={classDuration}
                    onChange={(e) => setClassDuration(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Operating Hours</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="time"
                      value={operatingStart}
                      onChange={(e) => setOperatingStart(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 "
                    />
                    <span className="text-slate-500">to</span>
                    <input
                      type="time"
                      value={operatingEnd}
                      onChange={(e) => setOperatingEnd(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 "
                    />
                  </div>
                </div>
              </div>
              <div className="pt-6 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => handleSaveSettings({ classDuration, operatingHours: `${operatingStart}-${operatingEnd}` }, 'Timetable saved!')}
                  disabled={savingSettings}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
                >
                  {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Timetable
                </button>
              </div>
            </div>
          )}

          {activeTab === 'academic' && (
            <div className="space-y-6 bg-white border border-slate-100 rounded-2xl p-6 md:p-8 shadow-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Academic Year</h3>
                <p className="text-sm text-slate-500 mt-1">Define the current academic period for operations.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Academic Year Name</label>
                  <input
                    type="text"
                    value={academicYearName}
                    onChange={(e) => setAcademicYearName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">Term Duration</label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="date"
                      value={termStartDate}
                      onChange={(e) => setTermStartDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-xs sm:text-sm text-slate-800"
                    />
                    <span className="text-slate-500 text-xs text-center">to</span>
                    <input
                      type="date"
                      value={termEndDate}
                      onChange={(e) => setTermEndDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-xs sm:text-sm text-slate-800"
                    />
                  </div>
                </div>
              </div>
              <div className="pt-6 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => handleSaveSettings({ academicYear: academicYearName, termStartDate, termEndDate }, 'Academic year updated!')}
                  disabled={savingSettings}
                  className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
                >
                  {savingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Update Year
                </button>
              </div>
            </div>
          )}

          {activeTab === 'subjects' && (
            <div className="space-y-6 bg-white border border-slate-100 rounded-2xl p-6 md:p-8 shadow-slate-200">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Subjects</h3>
                  <p className="text-sm text-slate-500 mt-1">Manage the list of subjects offered.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingSubject(null);
                    setSubjectNameInput('');
                    setSubjectCodeInput('');
                    setIsSubjectModalOpen(true);
                  }}
                  className="w-full sm:w-auto justify-center flex items-center gap-2 bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100 px-4 py-2 rounded-xl font-medium transition-colors text-sm whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" /> Add Subject
                </button>
              </div>
              <div className="border border-slate-100 rounded-2xl overflow-x-auto custom-scrollbar bg-white">
                <table className="w-full text-left">
                  <thead className="bg-white border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Subject Name</th>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Code / Description</th>
                      <th className="px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {subjects.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center text-sm text-slate-500">No subjects found. Click "Add Subject" to create one.</td>
                      </tr>
                    ) : subjects.map((subject, idx) => (
                      <tr key={subject.id || idx} className="hover:bg-blue-50/40 transition-colors">
                        <td className="px-4 py-3 font-medium text-slate-800">{subject.name}</td>
                        <td className="px-4 py-3 text-sm text-slate-500">{subject.description || `${subject.name.substring(0, 3).toUpperCase()}101`}</td>
                        <td className="px-4 py-3 text-right flex items-center justify-end gap-3">
                          <button
                            onClick={() => {
                              setEditingSubject({ id: subject.id, name: subject.name, code: subject.description || '' });
                              setSubjectNameInput(subject.name);
                              setSubjectCodeInput(subject.description || '');
                              setIsSubjectModalOpen(true);
                            }}
                            className="text-blue-700 hover:text-blue-700 hover:bg-blue-50 p-1.5 rounded-lg text-sm font-medium transition-all"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteSubject(subject.id)}
                            className="text-rose-600 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg text-sm font-medium transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'holidays' && (
            <div className="space-y-6 bg-white border border-slate-100 rounded-2xl p-6 md:p-8 shadow-slate-200">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">Holidays</h3>
                  <p className="text-sm text-slate-500 mt-1">Declare global holidays for the tuition center.</p>
                </div>
                <button
                  onClick={() => setIsHolidayModalOpen(true)}
                  className="w-full sm:w-auto justify-center flex items-center gap-2 bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100 px-4 py-2 rounded-xl font-medium transition-colors text-sm whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" /> Add Holiday
                </button>
              </div>
              <div className="space-y-3">
                {holidays.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center border border-slate-100 rounded-2xl bg-white">No holidays declared yet.</p>
                ) : holidays.map((holiday, idx) => (
                  <div key={holiday.id || idx} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl hover:border-blue-100 hover:bg-blue-50/40 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center">
                        <Palmtree className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-800">{holiday.name}</h4>
                        <p className="text-sm text-slate-500">{new Date(holiday.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteHoliday(holiday.id)}
                      className="text-slate-500 hover:text-rose-600 hover:bg-rose-50 p-2 rounded-lg transition-colors text-sm font-medium"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subject Modal */}
      {isSubjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <form onSubmit={handleSaveSubject} className="bg-white border border-slate-100 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <button
                type="button"
                onClick={() => setIsSubjectModalOpen(false)}
                className="text-slate-500 hover:text-slate-600 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-600">Subject Name</label>
                <input
                  type="text"
                  required
                  value={subjectNameInput}
                  onChange={(e) => setSubjectNameInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500"
                  placeholder="e.g. Mathematics"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-600">Subject Code / Description</label>
                <input
                  type="text"
                  value={subjectCodeInput}
                  onChange={(e) => setSubjectCodeInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500"
                  placeholder="e.g. MATH101"
                />
              </div>
            </div>
            <div className="px-6 py-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsSubjectModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingSubject}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-medium rounded-xl hover:opacity-90 shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {savingSubject ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {editingSubject ? 'Save Changes' : 'Create Subject'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Holiday Modal */}
      {isHolidayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <form onSubmit={handleSaveHoliday} className="bg-white border border-slate-100 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">Add New Holiday</h3>
              <button
                type="button"
                onClick={() => setIsHolidayModalOpen(false)}
                className="text-slate-500 hover:text-slate-600 transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-600">Holiday Name</label>
                <input
                  type="text"
                  required
                  value={holidayNameInput}
                  onChange={(e) => setHolidayNameInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500"
                  placeholder="e.g. Independence Day"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-600">Date</label>
                <input
                  type="date"
                  required
                  value={holidayDateInput}
                  onChange={(e) => setHolidayDateInput(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 "
                />
              </div>
            </div>
            <div className="px-6 py-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsHolidayModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingHoliday}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-medium rounded-xl hover:opacity-90 shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {savingHoliday ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Create Holiday
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
