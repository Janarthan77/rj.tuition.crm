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

  const fetchSettings = () => {
    api.getSettings()
      .then((data) => {
        setSettings(data.settings);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchSettings();

    const handleUpdate = () => {
      fetchSettings();
    };

    window.addEventListener('tuition-settings-updated', handleUpdate);
    return () => {
      window.removeEventListener('tuition-settings-updated', handleUpdate);
    };
  }, []);

  return { settings, loading, error, refetch: fetchSettings };
}
