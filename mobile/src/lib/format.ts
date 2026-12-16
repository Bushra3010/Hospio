export function lpa(min: number | null, max: number | null) {
  const f = (n: number) => n.toFixed(2);
  if (min != null && max != null) return `${f(min)}–${f(max)} LPA`;
  if (min != null) return `${f(min)}+ LPA`;
  if (max != null) return `Up to ${f(max)} LPA`;
  return 'Not disclosed';
}

export const years = (a: number, b: number) => (a === b ? `${a} yrs` : `${a}–${b} yrs`);

export function rupees(n: number | null | undefined) {
  if (n == null) return 'Price on request';
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

// SQLite stores "YYYY-MM-DD HH:MM:SS" in UTC.
export function ago(ts: string) {
  const d = new Date(ts.replace(' ', 'T') + (ts.includes('Z') ? '' : 'Z'));
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function niceDate(iso?: string | null) {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export const initials = (name: string) =>
  name.split(/\s+/).filter((w) => /[A-Za-z]/.test(w[0] || '')).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'H';

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Local calendar date (not UTC) as YYYY-MM-DD, offset by whole days.
export function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
