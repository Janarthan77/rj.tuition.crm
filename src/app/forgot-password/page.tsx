'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, GraduationCap, KeyRound } from 'lucide-react';

export default function ForgotPasswordPage() {
  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #f0f4ff 0%, #e8eeff 50%, #f0f4ff 100%)' }}
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white border border-blue-100 rounded-2xl p-8 shadow-xl shadow-blue-500/10 relative overflow-hidden"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />

        <div className="flex flex-col items-center text-center mb-6">
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 8px 24px rgba(37,99,235,0.3)',
              margin: '0 auto 16px',
            }}
          >
            <KeyRound style={{ width: '26px', height: '26px', color: '#fff' }} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 mb-1.5">
            Reset Password
          </h1>
          <p className="text-slate-500 text-sm">
            Account recovery is managed by your Tuition Center Administrator.
          </p>
        </div>

        <div className="bg-blue-50/70 border border-blue-100 rounded-xl p-4 text-sm text-slate-600 space-y-2 mb-6">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>How to regain access</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            For security, self-service password resets are disabled. Please ask your Tuition Center Admin or Superadmin to set a new password from the Users management panel.
          </p>
        </div>

        <Link
          href="/login"
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-90 shadow-md shadow-blue-500/25 text-white font-semibold py-2.5 rounded-xl transition-all flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sign In
        </Link>
      </motion.div>
    </div>
  );
}
