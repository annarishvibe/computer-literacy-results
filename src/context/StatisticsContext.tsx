import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { createStatistic, deleteStatistic, fetchStatistics, updateStatistic } from '../lib/data';
import { groupByYear } from '../lib/format';
import { isSupabaseConfigured } from '../lib/supabase';
import type { StatEntry, StatInput, YearGroup } from '../lib/types';
import { useAuth } from './AuthContext';

interface StatisticsContextValue {
  entries: StatEntry[];
  groups: YearGroup[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  addEntry: (input: StatInput) => Promise<StatEntry>;
  saveEntry: (id: string, input: StatInput) => Promise<StatEntry>;
  removeEntry: (id: string) => Promise<void>;
  getEntry: (id: string) => StatEntry | undefined;
}

const StatisticsContext = createContext<StatisticsContextValue | null>(null);

function sortEntries(rows: StatEntry[]): StatEntry[] {
  return [...rows].sort((a, b) => b.year - a.year || b.start_date.localeCompare(a.start_date));
}

export function StatisticsProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [entries, setEntries] = useState<StatEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!isSupabaseConfigured || !user) {
      setEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rows = await fetchStatistics();
      setEntries(sortEntries(rows));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить данные.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    void reload();
  }, [authLoading, reload]);

  const addEntry = useCallback(async (input: StatInput) => {
    const created = await createStatistic(input);
    setEntries((prev) => sortEntries([created, ...prev]));
    return created;
  }, []);

  const saveEntry = useCallback(async (id: string, input: StatInput) => {
    const updated = await updateStatistic(id, input);
    setEntries((prev) => sortEntries(prev.map((row) => (row.id === id ? updated : row))));
    return updated;
  }, []);

  const removeEntry = useCallback(async (id: string) => {
    await deleteStatistic(id);
    setEntries((prev) => prev.filter((row) => row.id !== id));
  }, []);

  const groups = useMemo(() => groupByYear(entries), [entries]);

  const value = useMemo<StatisticsContextValue>(
    () => ({
      entries,
      groups,
      loading,
      error,
      reload,
      addEntry,
      saveEntry,
      removeEntry,
      getEntry: (id: string) => entries.find((row) => row.id === id),
    }),
    [entries, groups, loading, error, reload, addEntry, saveEntry, removeEntry],
  );

  return <StatisticsContext.Provider value={value}>{children}</StatisticsContext.Provider>;
}

export function useStatistics(): StatisticsContextValue {
  const context = useContext(StatisticsContext);
  if (!context) throw new Error('useStatistics must be used inside StatisticsProvider');
  return context;
}
