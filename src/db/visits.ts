import type { SQLiteDatabase } from 'expo-sqlite';
import type { NewVisitInput, SyncStatus, Visit, VisitOutcome } from '../types/visit';
import { isVisitOutcome } from '../types/visit';
import { createId } from '../utils/id';
import { localDayBounds } from '../utils/dates';

interface VisitRow {
  id: string;
  shop_name: string;
  outcome: string;
  note: string | null;
  created_at: string;
  sync_status: string;
  retry_count: number;
}

const VISIT_COLUMNS = 'id, shop_name, outcome, note, created_at, sync_status, retry_count';

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS visits (
      id TEXT PRIMARY KEY NOT NULL,
      shop_name TEXT NOT NULL,
      outcome TEXT NOT NULL,
      note TEXT,
      created_at TEXT NOT NULL,
      sync_status TEXT NOT NULL CHECK (sync_status IN ('pending', 'synced')),
      retry_count INTEGER NOT NULL DEFAULT 0 CHECK (retry_count >= 0)
    );
    CREATE INDEX IF NOT EXISTS idx_visits_sync_status ON visits (sync_status, created_at);
  `);
}

export async function insertVisit(db: SQLiteDatabase, input: NewVisitInput): Promise<Visit> {
  const visit: Visit = {
    id: createId(),
    shopName: input.shopName,
    outcome: input.outcome,
    note: input.note,
    createdAt: new Date().toISOString(),
    syncStatus: 'pending',
    retryCount: 0,
  };

  await db.runAsync(
    `INSERT INTO visits (id, shop_name, outcome, note, created_at, sync_status, retry_count)
     VALUES (?, ?, ?, ?, ?, 'pending', 0)`,
    visit.id,
    visit.shopName,
    visit.outcome,
    visit.note,
    visit.createdAt,
  );

  return visit;
}

export async function listTodaysVisits(db: SQLiteDatabase, now = new Date()): Promise<Visit[]> {
  const { startIso, endIso } = localDayBounds(now);
  const rows = await db.getAllAsync<VisitRow>(
    `SELECT ${VISIT_COLUMNS}
     FROM visits
     WHERE created_at >= ? AND created_at < ?
     ORDER BY created_at DESC`,
    startIso,
    endIso,
  );
  return rows.map(mapVisitRow);
}

export async function listPendingVisits(db: SQLiteDatabase): Promise<Visit[]> {
  const rows = await db.getAllAsync<VisitRow>(
    `SELECT ${VISIT_COLUMNS}
     FROM visits
     WHERE sync_status = 'pending'
     ORDER BY created_at ASC`,
  );
  return rows.map(mapVisitRow);
}

export async function markVisitSynced(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(
    `UPDATE visits SET sync_status = 'synced' WHERE id = ? AND sync_status = 'pending'`,
    id,
  );
}

export async function incrementRetryCount(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(
    `UPDATE visits
     SET retry_count = retry_count + 1
     WHERE id = ? AND sync_status = 'pending'`,
    id,
  );
}

function mapVisitRow(row: VisitRow): Visit {
  if (!isVisitOutcome(row.outcome)) {
    throw new Error(`Visit ${row.id} has an unknown outcome.`);
  }
  if (row.sync_status !== 'pending' && row.sync_status !== 'synced') {
    throw new Error(`Visit ${row.id} has an unknown sync status.`);
  }

  const syncStatus: SyncStatus = row.sync_status;
  const outcome: VisitOutcome = row.outcome;
  return {
    id: row.id,
    shopName: row.shop_name,
    outcome,
    note: row.note,
    createdAt: row.created_at,
    syncStatus,
    retryCount: row.retry_count,
  };
}
