import {
  isVisitOutcome,
  type FieldErrors,
  type NewVisitInput,
  type VisitOutcome,
} from '../types/visit';

const SHOP_NAME_LIMIT = 120;
const NOTE_LIMIT = 500;

export function validateNewVisit(input: {
  shopName: string;
  outcome: string | null;
  note: string;
}): { ok: true; value: NewVisitInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const shopName = input.shopName.trim();
  const note = input.note.trim();

  if (!shopName) {
    errors.shopName = 'Enter the shop name.';
  } else if (shopName.length > SHOP_NAME_LIMIT) {
    errors.shopName = `Shop name must be ${SHOP_NAME_LIMIT} characters or fewer.`;
  }

  if (!input.outcome || !isVisitOutcome(input.outcome)) {
    errors.outcome = 'Select an outcome.';
  }

  if (note.length > NOTE_LIMIT) {
    errors.note = `Notes must be ${NOTE_LIMIT} characters or fewer.`;
  }

  if (errors.shopName || errors.outcome || errors.note || !input.outcome || !isVisitOutcome(input.outcome)) {
    return { ok: false, errors };
  }

  const outcome: VisitOutcome = input.outcome;
  return {
    ok: true,
    value: {
      shopName,
      outcome,
      note: note.length > 0 ? note : null,
    },
  };
}
