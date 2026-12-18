import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import type { Visit } from '../types/visit';
import { resetSyncLocks, syncPendingVisits, type SyncDependencies } from './syncService';

function visit(overrides: Partial<Visit> = {}): Visit {
  return {
    id: 'visit-1',
    shopName: 'Corner Shop',
    outcome: 'order_placed',
    note: null,
    createdAt: '2026-12-18T09:30:00.000Z',
    syncStatus: 'pending',
    retryCount: 0,
    ...overrides,
  };
}

function dependencies(overrides: Partial<SyncDependencies> = {}): SyncDependencies {
  return {
    listPending: async () => [visit()],
    markSynced: async () => undefined,
    recordFailure: async () => undefined,
    isOnline: async () => true,
    submitVisit: async () => undefined,
    ...overrides,
  };
}

describe('syncPendingVisits', () => {
  afterEach(() => {
    resetSyncLocks();
  });

  it('marks every pending visit synced after a successful request', async () => {
    const submitted: string[] = [];
    const synced: string[] = [];
    const failed: string[] = [];

    const result = await syncPendingVisits(
      dependencies({
        listPending: async () => [visit({ id: 'a' }), visit({ id: 'b', shopName: 'Market' })],
        submitVisit: async (item) => {
          submitted.push(item.id);
        },
        markSynced: async (id) => {
          synced.push(id);
        },
        recordFailure: async (id) => {
          failed.push(id);
        },
      }),
    );

    assert.deepEqual(result, { attempted: 2, synced: 2, failed: 0, skippedOffline: false });
    assert.deepEqual(submitted, ['a', 'b']);
    assert.deepEqual(synced, ['a', 'b']);
    assert.deepEqual(failed, []);
  });

  it('increments the retry path on failure and syncs on the next attempt', async () => {
    const stored = visit({ id: 'retry-me' });
    let attempts = 0;

    const deps = (): SyncDependencies =>
      dependencies({
        listPending: async () => (stored.syncStatus === 'pending' ? [{ ...stored }] : []),
        submitVisit: async () => {
          attempts += 1;
          if (attempts === 1) {
            throw new Error('simulated outage');
          }
        },
        recordFailure: async (id) => {
          assert.equal(id, stored.id);
          stored.retryCount += 1;
        },
        markSynced: async (id) => {
          assert.equal(id, stored.id);
          stored.syncStatus = 'synced';
        },
      });

    const first = await syncPendingVisits(deps());
    assert.deepEqual(first, { attempted: 1, synced: 0, failed: 1, skippedOffline: false });
    assert.equal(stored.retryCount, 1);
    assert.equal(stored.syncStatus, 'pending');

    const second = await syncPendingVisits(deps());
    assert.deepEqual(second, { attempted: 1, synced: 1, failed: 0, skippedOffline: false });
    assert.equal(stored.syncStatus, 'synced');
    assert.equal(stored.retryCount, 1);
    assert.equal(attempts, 2);
  });

  it('does not send visits while the device is offline', async () => {
    let submitted = 0;
    const result = await syncPendingVisits(
      dependencies({
        isOnline: async () => false,
        submitVisit: async () => {
          submitted += 1;
        },
      }),
    );

    assert.deepEqual(result, { attempted: 0, synced: 0, failed: 0, skippedOffline: true });
    assert.equal(submitted, 0);
  });

  it('does not sync a visit again while an earlier sync is still running', async () => {
    const stored = visit({ id: 'in-flight' });
    let release = (): void => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let calls = 0;
    const deps = dependencies({
      listPending: async () => (stored.syncStatus === 'pending' ? [stored] : []),
      markSynced: async () => {
        stored.syncStatus = 'synced';
      },
      submitVisit: async () => {
        calls += 1;
        await gate;
      },
    });

    const first = syncPendingVisits(deps);
    await waitUntil(() => calls === 1);

    let secondFinished = false;
    const second = syncPendingVisits(deps).then((result) => {
      secondFinished = true;
      return result;
    });
    await flushTicks();
    assert.equal(calls, 1);
    assert.equal(secondFinished, false);

    release();
    const [firstResult, secondResult] = await Promise.all([first, second]);
    assert.equal(calls, 1);
    assert.deepEqual(firstResult, { attempted: 1, synced: 1, failed: 0, skippedOffline: false });
    assert.deepEqual(secondResult, { attempted: 0, synced: 0, failed: 0, skippedOffline: false });
  });
});

async function waitUntil(predicate: () => boolean): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if (predicate()) {
      return;
    }
    await flushTicks();
  }
  throw new Error('Timed out waiting for synchronization to start.');
}

async function flushTicks(): Promise<void> {
  await new Promise<void>((resolve) => {
    setImmediate(() => resolve());
  });
}
