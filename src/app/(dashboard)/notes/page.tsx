"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText,
  Video,
  Image as ImageIcon,
  Link as LinkIcon,
  UploadCloud,
  Search,
  Plus,
  File,
  X,
  Trash2,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { api } from '@/lib/api';

const CATEGORIES = [
  { id: 'pdf', label: 'PDF Documents', icon: FileText, color: 'bg-blue-500', bgColor: 'bg-blue-500', textColor: 'text-white', borderColor: 'border-blue-200', accentFrom: '#2563eb', accentTo: '#3b82f6' },
  { id: 'video', label: 'Video Lectures', icon: Video, color: 'bg-violet-500', bgColor: 'bg-violet-500', textColor: 'text-white', borderColor: 'border-violet-200', accentFrom: '#7c3aed', accentTo: '#a78bfa' },
  { id: 'image', label: 'Image Notes', icon: ImageIcon, color: 'bg-emerald-500', bgColor: 'bg-emerald-500', textColor: 'text-white', borderColor: 'border-emerald-200', accentFrom: '#059669', accentTo: '#34d399' },
  { id: 'link', label: 'Shared Links', icon: LinkIcon, color: 'bg-orange-500', bgColor: 'bg-orange-500', textColor: 'text-white', borderColor: 'border-orange-200', accentFrom: '#ea580c', accentTo: '#fb923c' },
];

export default function NotesPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const userRole = session?.user?.role;

  useEffect(() => {
    if (userRole && !['admin', 'teacher', 'parent', 'student', 'superadmin'].includes(userRole)) {
      if (userRole === 'parent') router.replace('/parent');
      else if (userRole === 'student') router.replace('/student');
      else router.replace('/');
    }
  }, [userRole, router]);

  const [activeTab, setActiveTab] = useState('all');
  const [selectedBatchFilter, setSelectedBatchFilter] = useState('all');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedUploadType, setSelectedUploadType] = useState<string>('pdf');

  const [notes, setNotes] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [titleInput, setTitleInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [batchIdInput, setBatchIdInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [notesRes, batchesRes] = await Promise.all([
        api.getNotes().catch(() => ({ notes: [] })),
        api.getBatches().catch(() => ({ batches: [] }))
      ]);

      const loadedNotes = Array.isArray(notesRes) ? notesRes : (notesRes.notes || notesRes.data || []);
      const loadedBatches = Array.isArray(batchesRes) ? batchesRes : (batchesRes.batches || []);

      setNotes(loadedNotes);
      setBatches(loadedBatches);
    } catch (err) {
      console.error('Error fetching notes & batches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return;
    try {
      await api.deleteNote(id);
      fetchInitialData();
    } catch (err) {
      console.error(err);
      alert('Failed to delete note');
    }
  };

  const openUpload = (type: string) => {
    setSelectedUploadType(type);
    setTitleInput('');
    setUrlInput('');
    setBatchIdInput('');
    setDescriptionInput('');
    setUploadFile(null);
    setIsUploadModalOpen(true);
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleInput.trim()) return alert('Please enter material title');

    setSubmitting(true);
    try {
      let finalUrl = urlInput.trim();

      if (selectedUploadType !== 'link' && uploadFile) {
        const formData = new FormData();
        formData.append('file', uploadFile);
        formData.append('folder', 'notes');

        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.url) {
          finalUrl = data.url;
        } else {
          throw new Error('File upload to Cloudflare R2 failed: ' + (data.error || 'Unknown error'));
        }
      }

      if (!finalUrl) {
        return alert('Please select a file to upload or enter a valid URL link');
      }

      await api.createNote({
        title: titleInput,
        type: selectedUploadType,
        url: finalUrl,
        batchId: batchIdInput || null,
        description: descriptionInput
      });

      setIsUploadModalOpen(false);
      fetchInitialData();
    } catch (err: any) {
      alert(err.message || 'Failed to save note');
    } finally {
      setSubmitting(false);
    }
  };

  const safeNotes = Array.isArray(notes) ? notes : [];

  const filteredNotes = safeNotes.filter(n => {
    const matchesSearch = (n.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (n.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = activeTab === 'all' || n.type === activeTab;
    const matchesBatch = selectedBatchFilter === 'all' || n.batchId === selectedBatchFilter;
    return matchesSearch && matchesCategory && matchesBatch;
  });

  return (
    <div className="p-4 md:p-8 h-full min-h-screen" style={{ background: "var(--background)" }}>
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Notes & Study Materials</h1>
          <p className="text-slate-500 mt-1">Upload PDFs, video lectures, images, and share learning resources with students.</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
            <input
              type="text"
              placeholder="Search materials..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500 shadow-sm"
            />
          </div>
          {['admin', 'teacher', 'superadmin'].includes(userRole || '') && (
            <button
              onClick={() => openUpload('pdf')}
              className="w-full sm:w-auto justify-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-5 py-2.5 rounded-full text-sm font-bold transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Upload Material
            </button>
          )}
        </div>
      </div>

      {/* Category Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {CATEGORIES.map((cat, index) => {
          const categoryCount = safeNotes.filter(n => n.type === cat.id).length;

          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => setActiveTab(cat.id)}
              className={`bg-white rounded-2xl p-6 border shadow-sm hover:shadow-xl transition-all cursor-pointer group relative overflow-hidden ${activeTab === cat.id ? `ring-2 ${cat.borderColor} border-transparent` : `border-slate-100 hover:${cat.borderColor}`
                }`}
              style={{ boxShadow: activeTab === cat.id ? `0 0 0 2px ${cat.accentFrom}40, 0 4px 20px ${cat.accentFrom}20` : undefined }}
            >
              {/* Colored gradient bottom accent */}
              <div
                className="absolute bottom-0 left-0 right-0 h-1 rounded-b-2xl opacity-80 group-hover:opacity-100 transition-opacity"
                style={{ background: `linear-gradient(90deg, ${cat.accentFrom}, ${cat.accentTo})` }}
              />
              <div className="flex items-center justify-between mb-4">
                <div
                  className={`w-12 h-12 rounded-2xl ${cat.bgColor} flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-lg`}
                  style={{ boxShadow: `0 4px 14px ${cat.accentFrom}50` }}
                >
                  <cat.icon className={`w-6 h-6 ${cat.textColor}`} />
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                  {categoryCount} {categoryCount === 1 ? 'Item' : 'Items'}
                </span>
              </div>
              <h3 className="font-semibold text-slate-800 text-lg mb-1">{cat.label}</h3>
              <p className="text-slate-400 text-xs">Click to filter materials</p>
            </motion.div>
          );
        })}
      </div>

      {/* Main Content Table Section */}
      <div className="bg-white rounded-3xl p-4 sm:p-8 border border-slate-100 shadow-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 gap-4">
          <h2 className="text-xl font-extrabold text-slate-800">Recent Study Materials</h2>

          <div className="flex flex-wrap items-center gap-3">
            {/* Batch Filter Dropdown */}
            {batches.length > 0 && (
              <select
                value={selectedBatchFilter}
                onChange={(e) => setSelectedBatchFilter(e.target.value)}
                className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="all">All Batches</option>
                {batches.map((b: any) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            )}

            {/* Category Filter Pills */}
            <div className="flex bg-white p-1 rounded-full overflow-x-auto custom-scrollbar no-scrollbar max-w-full border border-slate-100 shrink-0">
              {['all', 'pdf', 'video', 'image', 'link'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-all shrink-0 whitespace-nowrap ${activeTab === tab ? 'bg-blue-50 text-blue-700 border border-blue-100 shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 border border-transparent'
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-slate-500 font-medium">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
            Loading study materials...
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="text-center py-12 text-slate-500 font-medium">
            No study materials found. Click "Upload Material" to add your first note!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 text-[11px] font-extrabold uppercase tracking-wider bg-white">
                  <th className="py-3.5 px-4 rounded-tl-xl rounded-bl-xl">Material Name</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Target Batch</th>
                  <th className="py-3.5 px-4">Date Added</th>
                  <th className="py-3.5 px-4 text-right rounded-tr-xl rounded-br-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredNotes.map((note, i) => {
                  const category = CATEGORIES.find(c => c.id === note.type);
                  const Icon = category?.icon || File;
                  const batchName = note.Batch?.name || 'All Batches';

                  return (
                    <motion.tr
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.04, 0.3) }}
                      key={note.id}
                      className="hover:bg-blue-50/40 transition-colors group"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl ${category?.bgColor || 'bg-blue-50'} shrink-0`}>
                            <Icon className={`w-5 h-5 ${category?.textColor || 'text-blue-700'}`} />
                          </div>
                          <div>
                            <a
                              href={note.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-extrabold text-slate-800 hover:text-blue-700 transition-colors block text-sm"
                            >
                              {note.title}
                            </a>
                            {note.description && (
                              <p className="text-xs text-slate-500 line-clamp-1 italic mt-0.5">{note.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${note.type === 'pdf' ? 'bg-blue-500/10 text-blue-500 border-blue-500/25' :
                          note.type === 'video' ? 'bg-purple-500/10 text-purple-500 border-purple-500/25' :
                            note.type === 'image' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                              'bg-amber-50 text-amber-700 border-amber-100'
                          }`}>
                          {category?.label || note.type}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-xs font-bold border border-blue-100">
                          {batchName}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs font-medium text-slate-500">
                        {note.createdAt ? new Date(note.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <a
                            href={note.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-white/5 hover:bg-white/10 text-slate-600 border border-slate-200 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> View
                          </a>
                          {['admin', 'teacher', 'superadmin'].includes(userRole || '') && (
                            <button
                              onClick={() => handleDelete(note.id)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                              title="Delete Note"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload Material Modal */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40"
              onClick={() => setIsUploadModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg bg-white rounded-3xl z-50 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto custom-scrollbar"
            >
              <form onSubmit={handleSaveNote}>
                <div className="flex justify-between items-center p-6 bg-slate-50 border-b border-slate-100">
                  <h2 className="text-xl font-extrabold text-slate-800">Upload Study Material</h2>
                  <button
                    type="button"
                    onClick={() => setIsUploadModalOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  {/* Category Selector Pills */}
                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-2">Category Type</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {CATEGORIES.map(cat => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedUploadType(cat.id)}
                          className={`p-2.5 rounded-xl border text-xs font-extrabold flex items-center gap-2 transition-all ${selectedUploadType === cat.id
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-lg shadow-blue-500/25'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-blue-50/40'
                            }`}
                        >
                          <cat.icon className="w-4 h-4" />
                          <span>{cat.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Material Title *</label>
                    <input
                      key="title-input"
                      type="text"
                      required
                      value={titleInput ?? ''}
                      onChange={(e) => setTitleInput(e.target.value)}
                      placeholder="e.g. Algebra Chapter Notes"
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500 font-bold text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Target Batch</label>
                    <select
                      key="batch-select"
                      value={batchIdInput ?? ''}
                      onChange={(e) => setBatchIdInput(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 font-bold text-sm"
                    >
                      <option value="">All Batches (Public to All)</option>
                      {batches.map((b: any) => (
                        <option key={b.id || b._id || Math.random()} value={b.id || ''}>{b.name}</option>
                      ))}
                    </select>
                  </div>

                  {selectedUploadType === 'link' ? (
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">External Resource URL *</label>
                      <input
                        key="url-input"
                        type="url"
                        required
                        value={urlInput ?? ''}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="https://youtube.com/... or https://drive.google.com/..."
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500 font-bold text-sm"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">File Upload (Cloudflare R2 Storage)</label>
                      <input
                        key="file-input"
                        type="file"
                        ref={fileInputRef}
                        onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-200 hover:border-blue-100 rounded-2xl p-6 flex flex-col items-center justify-center bg-white hover:bg-white/80 transition-colors cursor-pointer group"
                      >
                        <UploadCloud className="w-8 h-8 text-blue-700 mb-2 group-hover:scale-110 transition-transform" />
                        <p className="font-extrabold text-slate-600 text-xs text-center">
                          {uploadFile ? uploadFile.name : 'Click to select file for Cloudflare R2 Upload'}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-1 font-medium">Supports PDF, Images, Videos up to 50MB</p>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-1.5">Description (Optional)</label>
                    <textarea
                      key="description-input"
                      rows={3}
                      value={descriptionInput ?? ''}
                      onChange={(e) => setDescriptionInput(e.target.value)}
                      placeholder="Brief note description or instructions..."
                      className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 text-slate-800 placeholder:text-slate-500 text-xs font-medium resize-none"
                    ></textarea>
                  </div>
                </div>

                <div className="p-6 bg-slate-50 flex justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsUploadModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl text-slate-600 font-bold hover:bg-slate-50 border border-slate-200 transition-colors text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 flex items-center gap-2 text-xs disabled:opacity-50"
                  >
                    {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                    {selectedUploadType === 'link' ? 'Save Link' : 'Upload & Share Material'}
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
