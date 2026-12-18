import type { Visit } from '../types/visit';

const REQUEST_DELAY_MS = 400;

/**
 * Stand-in for a field-server endpoint.
 * Shop names containing "alwaysfail" are rejected on every attempt.
 * Shop names containing "fail" are rejected until the second retry.
 * Other visits are rejected once when their id hashes into a fixed bucket,
 * then accepted on the next attempt.
 */
export async function submitVisitToApi(visit: Visit): Promise<void> {
  await delay(REQUEST_DELAY_MS);
  if (shouldRejectVisit(visit)) {
    throw new Error('The server could not accept this visit.');
  }
}

export function shouldRejectVisit(visit: Visit): boolean {
  const shopName = visit.shopName.toLowerCase();
  if (shopName.includes('alwaysfail')) {
    return true;
  }
  if (shopName.includes('fail')) {
    return visit.retryCount < 2;
  }
  return hashString(visit.id) % 4 === 0 && visit.retryCount < 1;
}

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash + value.charCodeAt(index)) % 997;
  }
  return hash;
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
