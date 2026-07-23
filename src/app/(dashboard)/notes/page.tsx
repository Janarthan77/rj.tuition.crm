"use client";

import React, { useState, useEffect } from 'react';
import RoleGate from '@/components/RoleGate';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, 
  Video, 
  Image as ImageIcon, 
  Link as LinkIcon, 
  UploadCloud, 
  Search, 
  MoreVertical,
  Plus,
  File,
  X,
  Trash2
} from 'lucide-react';
import { api } from '@/lib/api';

const CATEGORIES = [
  { id: 'pdf', label: 'PDF Documents', icon: FileText, color: 'bg-blue-500', bgColor: 'bg-blue-50', textColor: 'text-blue-500' },
  { id: 'video', label: 'Video Lectures', icon: Video, color: 'bg-purple-500', bgColor: 'bg-purple-50', textColor: 'text-purple-500' },
  { id: 'image', label: 'Image Notes', icon: ImageIcon, color: 'bg-emerald-500', bgColor: 'bg-emerald-50', textColor: 'text-emerald-500' },
  { id: 'link', label: 'Shared Links', icon: LinkIcon, color: 'bg-amber-500', bgColor: 'bg-amber-50', textColor: 'text-amber-500' },
];

export default function NotesPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedUploadType, setSelectedUploadType] = useState<string | null>(null);
  
  const [notes, setNotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const res = await api.getNotes();
      setNotes(res.notes || res || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this note?')) return;
    try {
      await api.deleteNote(id);
      fetchNotes();
    } catch (err) {
      console.error(err);
      alert('Failed to delete note');
    }
  };

  const openUpload = (type: string) => {
    setSelectedUploadType(type);
    setIsUploadModalOpen(true);
  };

  return (
    <div className="p-8 h-full bg-slate-50/50 min-h-screen">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">Notes Management</h1>
          <p className="text-slate-500 mt-1">Upload, organize, and share study materials.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Search notes..." 
              className="pl-9 pr-4 py-2 rounded-full border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all w-64 shadow-sm"
            />
          </div>
          <RoleGate permission="notes:upload">
            <button 
              onClick={() => openUpload('pdf')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-full text-sm font-medium transition-all shadow-md shadow-indigo-200 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              New Note
            </button>
          </RoleGate>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {CATEGORIES.map((cat, index) => (
          <RoleGate key={cat.id} permission="notes:upload">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              onClick={() => openUpload(cat.id)}
              className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:border-slate-200 transition-all cursor-pointer group relative overflow-hidden"
            >
              <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${cat.color} opacity-5 rounded-full blur-2xl -mr-10 -mt-10 group-hover:opacity-10 transition-opacity`}></div>
              <div className={`w-14 h-14 rounded-2xl ${cat.bgColor} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <cat.icon className={`w-7 h-7 ${cat.textColor}`} />
              </div>
              <h3 className="font-bold text-slate-800 text-lg mb-1">{cat.label}</h3>
              <p className="text-slate-500 text-sm">Click to upload or create</p>
              
              <div className="mt-4 flex items-center text-sm font-medium text-slate-400 group-hover:text-indigo-600 transition-colors">
                <span>Add new</span>
                <motion.span 
                  className="ml-1"
                  initial={{ x: 0 }}
                  whileHover={{ x: 4 }}
                >→</motion.span>
              </div>
            </motion.div>
          </RoleGate>
        ))}
      </div>

      {/* Recent Notes Section */}
      <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-bold text-slate-800">Recent Materials</h2>
          
          <div className="flex bg-slate-100 p-1 rounded-full">
            {['all', 'pdf', 'video', 'image', 'link'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-all ${activeTab === tab ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-10 text-slate-500">Loading notes...</div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 text-sm">
                <th className="pb-4 font-medium pl-2">Name</th>
                <th className="pb-4 font-medium">Type</th>
                <th className="pb-4 font-medium">Date Added</th>
                <th className="pb-4 font-medium">Size</th>
                <th className="pb-4 font-medium text-right pr-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {notes.filter(n => activeTab === 'all' || n.type === activeTab).map((note, i) => {
                const category = CATEGORIES.find(c => c.id === note.type);
                const Icon = category?.icon || File;
                
                return (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={note.id} 
                    className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="py-4 pl-2">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${category?.bgColor || 'bg-slate-100'}`}>
                          <Icon className={`w-5 h-5 ${category?.textColor || 'text-slate-500'}`} />
                        </div>
                        <span className="font-medium text-slate-700 group-hover:text-indigo-600 transition-colors">{note.title}</span>
                      </div>
                    </td>
                    <td className="py-4 text-slate-500 text-sm capitalize">{note.type}</td>
                    <td className="py-4 text-slate-500 text-sm">{note.date || note.createdAt || 'N/A'}</td>
                    <td className="py-4 text-slate-500 text-sm">{note.size || '--'}</td>
                    <td className="py-4 pr-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button className="text-slate-400 hover:text-indigo-600 p-2 rounded-full hover:bg-indigo-50 transition-colors">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        <RoleGate permission="notes:delete">
                          <button 
                            onClick={() => handleDelete(note.id)}
                            className="text-slate-400 hover:text-rose-600 p-2 rounded-full hover:bg-rose-50 transition-colors" 
                            title="Delete Note"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </RoleGate>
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

      {/* Upload Modal (Simplified) */}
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
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-white rounded-3xl p-8 z-50 shadow-2xl border border-slate-100"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-800 capitalize">Upload {selectedUploadType}</h2>
                <button 
                  onClick={() => setIsUploadModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {selectedUploadType === 'link' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                    <input type="text" placeholder="e.g. Useful Algebra Resources" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">URL</label>
                    <input type="url" placeholder="https://" className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all" />
                  </div>
                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer group">
                  <div className="w-16 h-16 rounded-full bg-white shadow-sm flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <UploadCloud className="w-8 h-8 text-indigo-500" />
                  </div>
                  <p className="font-medium text-slate-700 text-lg mb-1">Click or drag file to this area</p>
                  <p className="text-slate-500 text-sm mb-6">Support for a single or bulk upload.</p>
                  <button className="bg-white border border-slate-200 px-6 py-2 rounded-full text-sm font-medium text-slate-700 hover:border-indigo-500 hover:text-indigo-600 transition-colors shadow-sm">
                    Select File
                  </button>
                </div>
              )}

              <div className="mt-8 flex justify-end gap-3">
                <button 
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-600 font-medium hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl font-medium transition-colors shadow-md shadow-indigo-200">
                  {selectedUploadType === 'link' ? 'Save Link' : 'Upload File'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
