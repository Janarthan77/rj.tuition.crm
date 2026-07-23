'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

export interface TuitionSettings {
  id: string;
  ownerId: string;
  name: string;
  logoUrl?: string | null;
  academicYear: string;
  holidays?: string | null;
}

export function useTuitionSettings() {
  const [settings, setSettings] = useState<TuitionSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getSettings()
      .then((data) => {
        setSettings(data.settings);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  return { settings, loading, error };
}
