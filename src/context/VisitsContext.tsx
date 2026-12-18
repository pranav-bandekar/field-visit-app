import NetInfo from '@react-native-community/netinfo';
import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  incrementRetryCount,
  insertVisit,
  listPendingVisits,
  listTodaysVisits,
  markVisitSynced,
} from '../db/visits';
import { fetchIsOnline, isOnlineFromState } from '../services/connectivity';
import { submitVisitToApi } from '../services/fakeApi';
import { syncPendingVisits, type SyncSummary } from '../services/syncService';
import type { NewVisitInput, Visit } from '../types/visit';

interface SyncNotice {
  tone: 'info' | 'error';
  message: string;
}

interface VisitsContextValue {
  visits: Visit[];
  olderPendingCount: number;
  loading: boolean;
  loadError: string | null;
  syncing: boolean;
  offline: boolean;
  syncNotice: SyncNotice | null;
  reload: () => Promise<void>;
  addVisit: (input: NewVisitInput) => Promise<void>;
  retrySync: () => Promise<void>;
}

const VisitsContext = createContext<VisitsContextValue | null>(null);

export function VisitsProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [olderPendingCount, setOlderPendingCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [offline, setOffline] = useState(false);
  const [syncNotice, setSyncNotice] = useState<SyncNotice | null>(null);
  const mountedRef = useRef(true);
  const syncDepth = useRef(0);

  const reload = useCallback(async () => {
    const [todaysVisits, pendingVisits] = await Promise.all([
      listTodaysVisits(db),
      listPendingVisits(db),
    ]);
    if (!mountedRef.current) {
      return;
    }
    const todayIds = new Set(todaysVisits.map((visit) => visit.id));
    setVisits(todaysVisits);
    setOlderPendingCount(pendingVisits.filter((visit) => !todayIds.has(visit.id)).length);
    setLoadError(null);
  }, [db]);

  const runSync = useCallback(async () => {
    syncDepth.current += 1;
    if (mountedRef.current) {
      setSyncing(true);
    }

    try {
      const summary = await syncPendingVisits({
        listPending: () => listPendingVisits(db),
        markSynced: (id) => markVisitSynced(db, id),
        recordFailure: (id) => incrementRetryCount(db, id),
        isOnline: fetchIsOnline,
        submitVisit: submitVisitToApi,
      });
      if (!mountedRef.current) {
        return;
      }
      setSyncNotice(noticeForSummary(summary));
      setOffline(summary.skippedOffline);
      await reload();
    } catch (error) {
      if (!mountedRef.current) {
        return;
      }
      setSyncNotice({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Sync failed.',
      });
    } finally {
      syncDepth.current -= 1;
      if (syncDepth.current === 0 && mountedRef.current) {
        setSyncing(false);
      }
    }
  }, [db, reload]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    let wasOnline: boolean | null = null;

    void (async () => {
      try {
        await reload();
      } catch (error) {
        if (!active) {
          return;
        }
        setLoadError(error instanceof Error ? error.message : 'Could not load visits.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (!active) {
        return;
      }
      const online = isOnlineFromState(state);
      setOffline(!online);
      const becameOnline = online && wasOnline !== true;
      wasOnline = online;
      if (becameOnline) {
        void runSync();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [reload, runSync]);

  const addVisit = useCallback(
    async (input: NewVisitInput) => {
      await insertVisit(db, input);
      try {
        await reload();
      } catch {
        // The visit is already in SQLite. The sync pass reloads the list.
      }
      void runSync();
    },
    [db, reload, runSync],
  );

  const value = useMemo<VisitsContextValue>(
    () => ({
      visits,
      olderPendingCount,
      loading,
      loadError,
      syncing,
      offline,
      syncNotice,
      reload,
      addVisit,
      retrySync: runSync,
    }),
    [visits, olderPendingCount, loading, loadError, syncing, offline, syncNotice, reload, addVisit, runSync],
  );

  return <VisitsContext.Provider value={value}>{children}</VisitsContext.Provider>;
}

export function useVisits(): VisitsContextValue {
  const value = useContext(VisitsContext);
  if (!value) {
    throw new Error('useVisits must be used within VisitsProvider.');
  }
  return value;
}

function noticeForSummary(summary: SyncSummary): SyncNotice | null {
  if (summary.skippedOffline) {
    return {
      tone: 'info',
      message: 'You are offline. Visits stay on this device until the connection returns.',
    };
  }
  if (summary.failed > 0) {
    const noun = summary.failed === 1 ? 'visit' : 'visits';
    return {
      tone: 'error',
      message: `${summary.failed} ${noun} could not be synced. The retry count was updated.`,
    };
  }
  return null;
}
