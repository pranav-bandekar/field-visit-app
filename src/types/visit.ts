export const OUTCOMES = [
  { value: 'order_placed', label: 'Order placed' },
  { value: 'follow_up', label: 'Follow-up needed' },
  { value: 'not_available', label: 'Contact unavailable' },
  { value: 'shop_closed', label: 'Shop closed' },
] as const;

export type VisitOutcome = (typeof OUTCOMES)[number]['value'];

export type SyncStatus = 'pending' | 'synced';

export interface Visit {
  id: string;
  shopName: string;
  outcome: VisitOutcome;
  note: string | null;
  createdAt: string;
  syncStatus: SyncStatus;
  retryCount: number;
}

export interface NewVisitInput {
  shopName: string;
  outcome: VisitOutcome;
  note: string | null;
}

export interface FieldErrors {
  shopName?: string;
  outcome?: string;
  note?: string;
}

export function isVisitOutcome(value: string): value is VisitOutcome {
  return OUTCOMES.some((outcome) => outcome.value === value);
}

export function outcomeLabel(outcome: VisitOutcome): string {
  return OUTCOMES.find((item) => item.value === outcome)?.label ?? outcome;
}
