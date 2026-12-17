const ALLOWED_TYPES = new Set(['income', 'expense']);
const ALLOWED_CATEGORIES = new Set([
  'Food', 'Travel', 'Shopping', 'Rent', 'Health', 'Salary', 'Freelance', 'Other',
]);

function isValidDate(value) {
  if (typeof value !== 'string' || value.length > 40 || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value)) return false;
  const day = value.slice(0, 10);
  const date = new Date(day + 'T00:00:00.000Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day &&
    Number.isFinite(Date.parse(value));
}

export function validateTransactions(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 500) {
    return { ok: false, error: 'Provide between 1 and 500 transactions.' };
  }

  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, error: 'Each transaction must be an object.' };
    }
    if (!Number.isFinite(item.amount) || item.amount < 0 || item.amount > 1_000_000_000) {
      return { ok: false, error: 'Each transaction must have a valid non-negative amount.' };
    }
    if (!ALLOWED_TYPES.has(item.type) || !ALLOWED_CATEGORIES.has(item.category)) {
      return { ok: false, error: 'A transaction contains an unsupported type or category.' };
    }
    if (!isValidDate(item.date)) {
      return { ok: false, error: 'Each transaction must include a valid date.' };
    }
    if (item.note != null && typeof item.note !== 'string') {
      return { ok: false, error: 'Transaction notes must be text.' };
    }
    if (typeof item.note === 'string' && item.note.length > 300) {
      return { ok: false, error: 'Transaction notes must be 300 characters or fewer.' };
    }
  }

  return { ok: true };
}