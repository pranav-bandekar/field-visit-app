import type { Visit } from '../types/visit';

export interface SyncDependencies {
  listPending: () => Promise<Visit[]>;
  markSynced: (id: string) => Promise<void>;
  recordFailure: (id: string) => Promise<void>;
  isOnline: () => Promise<boolean>;
  submitVisit: (visit: Visit) => Promise<void>;
}

export interface SyncSummary {
  attempted: number;
  synced: number;
  failed: number;
  skippedOffline: boolean;
}

const inFlightVisitIds = new Set<string>();
let syncQueue: Promise<unknown> = Promise.resolve();

export function resetSyncLocks(): void {
  inFlightVisitIds.clear();
  syncQueue = Promise.resolve();
}

export function syncPendingVisits(deps: SyncDependencies): Promise<SyncSummary> {
  const run = syncQueue.then(() => performSync(deps));
  syncQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function performSync(deps: SyncDependencies): Promise<SyncSummary> {
  const online = await deps.isOnline();
  if (!online) {
    return { attempted: 0, synced: 0, failed: 0, skippedOffline: true };
  }

  const pending = await deps.listPending();
  let attempted = 0;
  let synced = 0;
  let failed = 0;

  for (const visit of pending) {
    if (inFlightVisitIds.has(visit.id)) {
      continue;
    }

    inFlightVisitIds.add(visit.id);
    attempted += 1;

    try {
      await deps.submitVisit(visit);
      await deps.markSynced(visit.id);
      synced += 1;
    } catch {
      failed += 1;
      try {
        await deps.recordFailure(visit.id);
      } catch {
        // Leave the visit pending so a later sync can try again.
      }
    } finally {
      inFlightVisitIds.delete(visit.id);
    }
  }

  return { attempted, synced, failed, skippedOffline: false };
}
