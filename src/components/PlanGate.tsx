'use client';

import React, { ReactNode } from 'react';
import { useSession } from 'next-auth/react';
import { Lock, Sparkles } from 'lucide-react';

interface PlanGateProps {
  /** Minimum plan required to view content (e.g. 'Pro Plan', 'Enterprise Plan') */
  minPlan?: 'Starter Plan' | 'Family Plan' | 'Pro Plan' | 'Enterprise Plan';
  /** Optional custom fallback component */
  fallback?: ReactNode;
  children: ReactNode;
}

const PLAN_HIERARCHY: Record<string, number> = {
  'Free': 0,
  'Basic Plan': 1,
  'Starter Plan': 2,
  'Family Plan': 3,
  'Pro Plan': 4,
  'Enterprise Plan': 5,
};

export default function PlanGate({ minPlan = 'Pro Plan', fallback, children }: PlanGateProps) {
  const { data: session } = useSession();
  const role = session?.user?.role || '';
  const userPlan = (session?.user as any)?.plan || 'Free';

  // Check user plan hierarchy
  const userLevel = PLAN_HIERARCHY[userPlan] || 0;
  const requiredLevel = PLAN_HIERARCHY[minPlan] || 4;

  if (userLevel < requiredLevel) {
    if (fallback) return <>{fallback}</>;

    return (
      <div className="p-8 my-6 bg-gradient-to-br from-indigo-900/5 via-slate-900/5 to-purple-900/5 border border-indigo-200/60 rounded-3xl text-center backdrop-blur-sm relative overflow-hidden">
        <div className="max-w-md mx-auto py-6">
          <div className="w-14 h-14 bg-indigo-500/10 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-indigo-200">
            <Lock className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-bold text-slate-800 mb-2 flex items-center justify-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500" />
            {minPlan} Feature
          </h3>
          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            This feature requires a <strong className="text-indigo-600 font-semibold">{minPlan}</strong> subscription or higher. Upgrade your plan to unlock advanced tools and insights.
          </p>
          <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl shadow-md shadow-indigo-200 transition-all text-sm">
            Upgrade to {minPlan}
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
