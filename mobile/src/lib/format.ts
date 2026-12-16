import type { Post } from './types';
import type { TKey } from './i18n';

type T = (k: TKey) => string;

export function rupees(n: number | null | undefined) {
  if (n == null) return '—';
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

// SQLite stores "YYYY-MM-DD HH:MM:SS" in UTC.
export function ago(ts: string) {
  const d = new Date(ts.replace(' ', 'T') + (ts.includes('Z') ? '' : 'Z'));
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

// Local calendar date (not UTC) as YYYY-MM-DD, offset by whole days.
export function isoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "Today", "Tomorrow" or "Fri 19 Dec".
export function dayLabel(iso: string, t: T) {
  if (iso === isoDate()) return t('today');
  if (iso === isoDate(1)) return t('tomorrow');
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]} ${d} ${MONTHS[m - 1]}`;
}

// "20:00" -> "8:00 PM"
export function time12(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

// End of the shift, e.g. start "20:00" + 4 h -> "12:00 AM".
export function endTime(start: string, hours: number) {
  const [h, m] = start.split(':').map(Number);
  const mins = (h * 60 + m + Math.round(hours * 60)) % (24 * 60);
  return time12(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
}

export const timeRange = (p: Pick<Post, 'start_time' | 'hours'>) => `${time12(p.start_time)} – ${endTime(p.start_time, p.hours)}`;

export const payLabel = (p: Pick<Post, 'pay' | 'pay_type'>, t: T) =>
  `${rupees(p.pay)}${p.pay_type === 'hour' ? t('perHour') : ` ${t('total')}`}`;

// "9876500001" -> "+91 98765 00001"
export const prettyPhone = (d: string) => (d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : d);

export const initials = (name: string) =>
  name.split(/\s+/).filter((w) => /[A-Za-z]/.test(w[0] || '')).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'H';

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
