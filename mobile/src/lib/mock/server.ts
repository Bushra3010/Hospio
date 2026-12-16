// Demo mode: answers the app's API calls on the device, with the same routes and rules
// as backend/src/server.js, so the app runs without a server. Data is kept in AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CITIES, PAY_TYPES, ROLES, cleanPhone } from '../locum';
import { DB_VERSION, localDate, seedDb, stamp, type DbPost, type DbUser, type DemoDb } from './seed';

const STORE_KEY = 'hj.demo-db';
const TOKEN_PREFIX = 'demo.';

export class MockError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const need = (cond: unknown, status: number, msg: string): void => { if (!cond) throw new MockError(status, msg); };
const str = (v: unknown, max = 500): string | null =>
  (typeof v === 'string' ? v.trim().slice(0, max) || null : v == null ? null : String(v).trim().slice(0, max) || null);
const num = (v: unknown): number | null => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const uuid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const like = (hay: string | null | undefined, needle: string) => (hay ?? '').toLowerCase().includes(needle.toLowerCase());

let db: DemoDb | null = null;
// Screens fire several requests at once on launch: they all wait on this one read.
let loading: Promise<DemoDb> | null = null;
function load(): Promise<DemoDb> {
  if (db) return Promise.resolve(db);
  loading ??= (async () => {
    try {
      const raw = await AsyncStorage.getItem(STORE_KEY);
      const parsed = raw ? (JSON.parse(raw) as DemoDb) : null;
      db = parsed?.version === DB_VERSION ? parsed : seedDb();
    } catch { db = seedDb(); }
    return db;
  })();
  return loading;
}
const save = () => (db ? AsyncStorage.setItem(STORE_KEY, JSON.stringify(db)) : Promise.resolve());

export async function resetDemoData() {
  db = seedDb();
  await save();
}

type Q = Record<string, string>;
interface Req { method: string; path: string; query: Q; body: any; user: Omit<DbUser, 'password'> | null }

const publicUser = ({ password: _p, ...u }: DbUser) => u;
const auth = (r: Req) => { need(r.user, 401, 'Please log in'); return r.user!; };
const out = (p: DbPost, r: Req) => ({ ...p, is_owner: r.user?.id === p.user_id });

// Validates a post body; same rules as postInput() in server.js.
function postInput(b: any) {
  const o = {
    role: str(b.role, 20), specialty: str(b.specialty, 120), place_name: str(b.place_name, 120), city: str(b.city, 60),
    area: str(b.area, 160), date: str(b.date, 10), start_time: str(b.start_time, 5), hours: num(b.hours), pay: num(b.pay),
    pay_type: str(b.pay_type, 10), contact_name: str(b.contact_name, 80), contact_phone: cleanPhone(String(b.contact_phone ?? '')),
    notes: str(b.notes, 1000),
  };
  need(ROLES.includes(o.role as any), 400, 'Choose who you need');
  need(o.city && CITIES.includes(o.city), 400, 'Choose a city');
  need(o.date && /^\d{4}-\d{2}-\d{2}$/.test(o.date) && o.date >= localDate(), 400, 'Choose today or a later date');
  need(o.start_time && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.start_time), 400, 'Choose a start time');
  need(o.hours != null && o.hours >= 1 && o.hours <= 24, 400, 'Hours must be between 1 and 24');
  need(o.pay != null && o.pay > 0 && o.pay <= 1_000_000, 400, 'Enter the pay in ₹');
  need(PAY_TYPES.includes(o.pay_type as any), 400, 'Choose per hour or total');
  need(o.contact_name, 400, 'Enter a contact name');
  need(o.contact_phone, 400, 'Enter a valid 10-digit mobile number');
  return o as Omit<DbPost, 'id' | 'user_id' | 'status' | 'created_at'>;
}

function ownPost(d: DemoDb, r: Req, id: string) {
  const user = auth(r);
  const p = d.posts.find((x) => x.id === id);
  need(p, 404, 'Post not found');
  need(p!.user_id === user.id, 403, 'You can only change your own posts');
  return p!;
}

// A shift today whose end time has passed no longer needs anyone. Shifts running past midnight stay listed.
function endedToday(p: DbPost) {
  if (p.date !== localDate()) return false;
  const [h, m] = p.start_time.split(':').map(Number);
  const now = new Date();
  return h * 60 + m + p.hours * 60 <= now.getHours() * 60 + now.getMinutes();
}

type Handler = (d: DemoDb, r: Req, params: string[]) => unknown;
const routes: [string, RegExp, Handler][] = [
  ['POST', /^\/auth\/register$/, (d, r) => {
    const name = str(r.body.name, 80); const phone = cleanPhone(String(r.body.phone ?? '')); const password = String(r.body.password ?? '');
    need(name, 400, 'Enter your name');
    need(phone, 400, 'Enter a valid 10-digit mobile number');
    need(password.length >= 6, 400, 'Password must be at least 6 characters');
    need(!d.users.some((u) => u.phone === phone), 409, 'This number is already registered. Log in instead.');
    const user: DbUser = { id: uuid(), name: name!, phone: phone!, password, city: str(r.body.city, 60), created_at: stamp() };
    d.users.push(user);
    return { token: TOKEN_PREFIX + user.id, user: publicUser(user) };
  }],
  ['POST', /^\/auth\/login$/, (d, r) => {
    const phone = cleanPhone(String(r.body.phone ?? ''));
    const user = d.users.find((u) => u.phone === phone);
    need(user && user.password === String(r.body.password ?? ''), 401, 'Wrong mobile number or password');
    return { token: TOKEN_PREFIX + user!.id, user: publicUser(user!) };
  }],
  ['GET', /^\/me$/, (_d, r) => ({ user: auth(r) })],
  ['PUT', /^\/me$/, (d, r) => {
    const me = d.users.find((u) => u.id === auth(r).id)!;
    const name = str(r.body.name, 80);
    need(name, 400, 'Enter your name');
    me.name = name!; me.city = str(r.body.city, 60);
    return { user: publicUser(me) };
  }],
  ['GET', /^\/stats$/, (d) => {
    const open = d.posts.filter((p) => p.status === 'open' && p.date >= localDate() && !endedToday(p));
    return { open: open.length, today: open.filter((p) => p.date === localDate()).length, cities: new Set(open.map((p) => p.city)).size };
  }],
  ['GET', /^\/posts$/, (d, r) => {
    const { q, role, city, date, sort } = r.query;
    const today = localDate();
    let list = d.posts.filter((p) => p.status === 'open' && p.date >= today && !endedToday(p));
    if (role) list = list.filter((p) => p.role === role);
    if (city) list = list.filter((p) => p.city === city);
    if (date === 'today') list = list.filter((p) => p.date === today);
    else if (date === 'tomorrow') list = list.filter((p) => p.date === localDate(1));
    else if (date === 'week') list = list.filter((p) => p.date <= localDate(6));
    if (q) list = list.filter((p) => [p.specialty, p.place_name, p.area, p.city, p.notes].some((f) => like(f, q)));
    const when = (p: DbPost) => `${p.date} ${p.start_time}`;
    const perHour = (p: DbPost) => (p.pay_type === 'hour' ? p.pay : p.pay / p.hours);
    list = [...list].sort(sort === 'latest' ? (a, b) => b.created_at.localeCompare(a.created_at)
      : sort === 'pay' ? (a, b) => perHour(b) - perHour(a)
        : (a, b) => when(a).localeCompare(when(b)));
    const limit = num(r.query.limit);
    return list.slice(0, limit ?? 200).map((p) => out(p, r));
  }],
  ['GET', /^\/posts\/mine$/, (d, r) => {
    const user = auth(r);
    return d.posts.filter((p) => p.user_id === user.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).map((p) => out(p, r));
  }],
  ['GET', /^\/posts\/([^/]+)$/, (d, r, [id]) => {
    const p = d.posts.find((x) => x.id === id);
    need(p, 404, 'Post not found');
    return out(p!, r);
  }],
  ['POST', /^\/posts$/, (d, r) => {
    const user = auth(r);
    const p: DbPost = { id: uuid(), user_id: user.id, status: 'open', created_at: stamp(), ...postInput(r.body) };
    d.posts.push(p);
    return out(p, r);
  }],
  ['PUT', /^\/posts\/([^/]+)$/, (d, r, [id]) => {
    const p = ownPost(d, r, id);
    Object.assign(p, postInput(r.body));
    return out(p, r);
  }],
  ['PATCH', /^\/posts\/([^/]+)\/status$/, (d, r, [id]) => {
    const p = ownPost(d, r, id);
    need(r.body.status === 'open' || r.body.status === 'filled', 400, 'Invalid status');
    p.status = r.body.status;
    return out(p, r);
  }],
  ['DELETE', /^\/posts\/([^/]+)$/, (d, r, [id]) => {
    ownPost(d, r, id);
    d.posts = d.posts.filter((x) => x.id !== id);
    return { ok: true };
  }],
];

export async function mockRequest(method: string, fullPath: string, body: unknown, token: string | null) {
  const d = await load();
  const [path, search = ''] = fullPath.split('?');
  const query: Q = Object.fromEntries(new URLSearchParams(search));
  const uid = token?.startsWith(TOKEN_PREFIX) ? token.slice(TOKEN_PREFIX.length) : null;
  const found = uid ? d.users.find((u) => u.id === uid) : null;
  const req: Req = { method, path, query, body: body ?? {}, user: found ? publicUser(found) : null };
  for (const [m, re, fn] of routes) {
    const match = m === method && path.match(re);
    if (match) {
      const result = fn(d, req, match.slice(1));
      if (method !== 'GET') await save();
      return JSON.parse(JSON.stringify(result));
    }
  }
  throw new MockError(404, 'Not found');
}
