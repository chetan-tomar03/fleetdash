import { useCallback, useEffect, useState } from 'react';
import { getApi } from '../services/api';
import { getErrorMessage } from '../services/ApiError';
import type { LoadStatus } from '../types/api';
import type { DashboardSummary } from '../types/dashboard';

const REFRESH_MS = 30_000;

export interface DashboardSummaryState {
  data: DashboardSummary | null;
  status: LoadStatus;
  error: string | null;
  reload: () => void;
}

// Loads the dashboard cards over REST and refreshes them every 30 seconds.
export function useDashboardSummary(): DashboardSummaryState {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const api = await getApi();
        const summary = await api.getDashboardSummary();
        if (cancelled) return;
        setData(summary);
        setStatus('ready');
        setError(null);
      } catch (loadError) {
        if (cancelled) return;
        setStatus('error');
        setError(getErrorMessage(loadError));
      }
    }

    void load();
    const timer = window.setInterval(() => void load(), REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [reloadKey]);

  const reload = useCallback(() => {
    setStatus('loading');
    setReloadKey((key) => key + 1);
  }, []);

  return { data, status, error, reload };
}
