// Demo mode: answers the app's API calls on the device, with the same routes and rules
// as backend/src/server.js, so the app runs without a server. Data is kept in AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  APPLICATION_STATUSES, AVAILABILITY, CITIES, DB_VERSION, JOB_TYPES, LISTING_TYPES, MARKETPLACE_CATEGORIES,
  SHIFT_TIMINGS, SPECIALIZATIONS, localDate, seedDb, stamp,
  type DbJob, type DbListing, type DbOrg, type DbShift, type DbUser, type DemoDb,
} from './seed';

const STORE_KEY = 'hj.demo-db';
const TOKEN_PREFIX = 'demo.';

export class MockError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
const need = (cond: unknown, status: number, msg: string): void => { if (!cond) throw new MockError(status, msg); };
const str = (v: unknown, max = 5000): string | null =>
  (typeof v === 'string' ? v.trim().slice(0, max) || null : v == null ? null : String(v).trim().slice(0, max) || null);
const num = (v: unknown): number | null => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const uuid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
const lines = (v: unknown) => (Array.isArray(v) ? v.map((s) => String(s).trim()).filter(Boolean).join('\n') : str(v));
const splitLines = (v: string | null) => (v ? v.split('\n').map((s) => s.trim()).filter(Boolean) : []);
const like = (hay: string | null | undefined, needle: string) => (hay ?? '').toLowerCase().includes(needle.toLowerCase());

let db: DemoDb | null = null;
// Screens fire several requests at once on launch: they all wait on this one read,
// so there is only ever one copy of the data.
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
const orgOf = (d: DemoDb, userId: string) => d.orgs.find((o) => o.owner_id === userId) ?? null;
const orgById = (d: DemoDb, id: string) => d.orgs.find((o) => o.id === id)!;
function auth(r: Req, ...roles: string[]) {
  need(r.user, 401, 'Please log in');
  need(!roles.length || roles.includes(r.user!.role), 403, 'Not allowed for your account type');
  return r.user!;
}
function myOrg(d: DemoDb, r: Req) {
  const org = orgOf(d, r.user!.id);
  need(org, 400, 'Set up your organisation profile first');
  return org!;
}
const byDesc = <T>(key: (x: T) => string | number) => (a: T, b: T) => (key(a) < key(b) ? 1 : key(a) > key(b) ? -1 : 0);
const byAsc = <T>(key: (x: T) => string | number) => (a: T, b: T) => -byDesc(key)(a, b);

// ---------- row shapes (match the SQL joins in server.js) ----------
function jobOut(d: DemoDb, j: DbJob) {
  const o = orgById(d, j.org_id);
  return { ...j, org_name: o.name, org_city: o.city, org_about: o.about, org_verified: !!o.verified,
    requirements: splitLines(j.requirements), benefits: splitLines(j.benefits) };
}
function shiftOut(d: DemoDb, s: DbShift) {
  const o = orgById(d, s.org_id);
  const filled = d.bookings.filter((b) => b.shift_id === s.id && b.status === 'confirmed').length;
  return { ...s, org_name: o.name, org_verified: !!o.verified, filled, open_slots: Math.max(0, s.slots - filled) };
}
function listingOut(d: DemoDb, l: DbListing) {
  const o = orgById(d, l.org_id);
  return { ...l, org_name: o.name, org_verified: !!o.verified, org_city: o.city, org_about: o.about };
}
const userById = (d: DemoDb, id: string) => d.users.find((u) => u.id === id)!;
const profileOf = (d: DemoDb, id: string) => d.profiles.find((p) => p.user_id === id);

// ---------- input checks (same messages as server.js) ----------
function jobInput(b: any) {
  const out = {
    title: str(b.title, 200), specialization: str(b.specialization, 100), location: str(b.location, 100),
    exp_min: Math.max(0, num(b.exp_min) || 0), exp_max: Math.max(0, num(b.exp_max) || 0),
    salary_min: num(b.salary_min), salary_max: num(b.salary_max), openings: Math.max(1, num(b.openings) || 1),
    job_type: JOB_TYPES.includes(b.job_type) ? b.job_type : 'Full-time',
    description: str(b.description, 8000), requirements: lines(b.requirements), benefits: lines(b.benefits),
    apply_by: str(b.apply_by, 10),
  };
  need(out.title, 400, 'Job title is required');
  need(out.specialization, 400, 'Specialization is required');
  need(out.location, 400, 'Location is required');
  need(out.exp_max >= out.exp_min, 400, 'Max experience must be at least the min');
  need(out.salary_min == null || out.salary_max == null || out.salary_max >= out.salary_min, 400, 'Max salary must be at least the min');
  need(!out.apply_by || /^\d{4}-\d{2}-\d{2}$/.test(out.apply_by), 400, 'Apply-by date must be YYYY-MM-DD');
  return out as Omit<DbJob, 'id' | 'org_id' | 'status' | 'created_at'>;
}
function shiftInput(b: any) {
  const out = {
    title: str(b.title, 200), specialization: str(b.specialization, 100), location: str(b.location, 100),
    date: str(b.date, 10), timing: b.timing, start_time: str(b.start_time, 5), end_time: str(b.end_time, 5),
    pay: num(b.pay), slots: Math.max(1, num(b.slots) || 1), description: str(b.description, 4000),
  };
  need(out.title, 400, 'Shift title is required');
  need(out.specialization, 400, 'Specialization is required');
  need(out.location, 400, 'Location is required');
  need(/^\d{4}-\d{2}-\d{2}$/.test(out.date || ''), 400, 'Date must be YYYY-MM-DD');
  need(out.date! >= localDate(), 400, 'Shift date cannot be in the past');
  need(SHIFT_TIMINGS.includes(out.timing), 400, 'Choose a shift timing');
  need(out.pay != null && out.pay > 0, 400, 'Pay is required');
  return out as Omit<DbShift, 'id' | 'org_id' | 'status' | 'created_at'>;
}
function listingInput(b: any) {
  const cat = MARKETPLACE_CATEGORIES.find((c) => c.key === b.category);
  const out = {
    category: b.category, service_type: str(b.service_type, 100), listing_type: b.listing_type,
    title: str(b.title, 200), location: str(b.location, 100), price: num(b.price), price_unit: str(b.price_unit, 50),
    availability: AVAILABILITY.includes(b.availability) ? b.availability : 'Available', description: str(b.description, 6000),
  };
  need(cat, 400, 'Choose a category');
  need(cat!.serviceTypes.includes(out.service_type ?? ''), 400, 'Choose a service type for this category');
  need(LISTING_TYPES.includes(out.listing_type), 400, 'Choose a listing type');
  need(out.title, 400, 'Title is required');
  need(out.location, 400, 'Location is required');
  return out as Omit<DbListing, 'id' | 'org_id' | 'views' | 'status' | 'created_at'>;
}
function owned<T extends { org_id: string }>(d: DemoDb, r: Req, list: T[], id: string, what: string, other: string) {
  const org = myOrg(d, r);
  const row = list.find((x) => (x as any).id === id);
  need(row, 404, `${what} not found`);
  need(row!.org_id === org.id, 403, `This ${what.toLowerCase()} belongs to another ${other}`);
  return row!;
}

// ---------- routes ----------
type Handler = (d: DemoDb, r: Req, p: string[]) => unknown;
const routes: [string, RegExp, Handler][] = [];
const on = (method: string, pattern: string, h: Handler) =>
  routes.push([method, new RegExp(`^${pattern.replace(/:\w+/g, '([^/]+)')}$`), h]);

on('GET', '/health', () => ({ ok: true }));

on('GET', '/meta', (d) => {
  const dataCities = [...d.jobs.map((j) => j.location), ...d.shifts.map((s) => s.location), ...d.listings.map((l) => l.location),
    ...d.orgs.map((o) => o.city)].filter(Boolean) as string[];
  return {
    specializations: SPECIALIZATIONS, jobTypes: JOB_TYPES, shiftTimings: SHIFT_TIMINGS,
    locations: Array.from(new Set([...CITIES, ...dataCities])).sort(),
    hospitals: d.orgs.filter((o) => o.type === 'hospital').sort(byAsc((o) => o.name)).map(({ id, name, verified }) => ({ id, name, verified })),
    marketplaceCategories: MARKETPLACE_CATEGORIES, listingTypes: LISTING_TYPES, availability: AVAILABILITY,
    applicationStatuses: APPLICATION_STATUSES,
  };
});

on('GET', '/stats', (d) => ({
  liveJobs: d.jobs.filter((j) => j.status === 'open').length,
  verifiedHospitals: d.orgs.filter((o) => o.type === 'hospital' && o.verified).length,
  specializations: SPECIALIZATIONS.length,
  openShifts: d.shifts.filter((s) => s.status === 'open' && s.date >= localDate()).length,
  listings: d.listings.filter((l) => l.status === 'active').length,
}));

// ---------- auth ----------
on('POST', '/auth/register', (d, r) => {
  const b = r.body;
  const role = str(b.role) || 'seeker';
  const name = str(b.name, 120);
  const email = (str(b.email, 200) || '').toLowerCase();
  const phone = str(b.phone, 20);
  const password = String(b.password || '');
  const orgName = str(b.orgName, 200);
  const city = str(b.city, 100);
  need(['seeker', 'recruiter', 'vendor'].includes(role), 400, 'Choose an account type');
  need(name, 400, 'Full name is required');
  need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), 400, 'Enter a valid email address');
  need(!phone || /^[0-9+\- ]{7,15}$/.test(phone), 400, 'Enter a valid phone number');
  need(password.length >= 6, 400, 'Password must be at least 6 characters');
  if (role !== 'seeker') need(orgName, 400, role === 'recruiter' ? 'Hospital name is required' : 'Company name is required');
  need(!d.users.some((u) => u.email === email), 409, 'An account with this email already exists');
  const id = uuid();
  const u: DbUser = { id, role, name: name!, email, phone, password, language: 'en', created_at: stamp() };
  d.users.push(u);
  if (role === 'seeker') {
    d.profiles.push({ user_id: id, headline: null, specialization: null, qualification: null, experience_years: 0, city,
      skills: null, about: null, resume_name: null });
  } else {
    d.orgs.push({ id: uuid(), owner_id: id, type: role === 'recruiter' ? 'hospital' : 'vendor', name: orgName!, city,
      address: null, about: null, website: null, verified: 0, created_at: stamp() });
  }
  return { token: TOKEN_PREFIX + id, user: publicUser(u) };
});

on('POST', '/auth/login', (d, r) => {
  const email = (str(r.body.email) || '').toLowerCase();
  const u = d.users.find((x) => x.email === email);
  need(u && u.password === String(r.body.password || ''), 401, 'Incorrect email or password');
  return { token: TOKEN_PREFIX + u!.id, user: publicUser(u!) };
});

on('GET', '/me', (d, r) => {
  const user = auth(r);
  const out: any = { user };
  if (user.role === 'seeker') {
    const p = profileOf(d, user.id);
    out.profile = { ...(p ?? {}), has_resume: !!p?.resume_name };
  } else if (user.role !== 'admin') {
    out.org = orgOf(d, user.id);
  }
  return out;
});

on('PUT', '/me', (d, r) => {
  const user = auth(r);
  const b = r.body;
  if (b.name !== undefined) need(str(b.name), 400, 'Name cannot be empty');
  const u = userById(d, user.id);
  if (str(b.name, 120)) u.name = str(b.name, 120)!;
  if (b.phone !== undefined) u.phone = str(b.phone, 20);
  if (['en', 'mr', 'hi'].includes(b.language)) u.language = b.language;
  const p = profileOf(d, user.id);
  if (user.role === 'seeker' && b.profile && p) {
    const q = b.profile;
    Object.assign(p, {
      headline: str(q.headline, 200), specialization: str(q.specialization, 100), qualification: str(q.qualification, 200),
      experience_years: Math.max(0, num(q.experience_years) || 0), city: str(q.city, 100), skills: str(q.skills, 1000),
      about: str(q.about, 3000),
    });
  }
  return { ok: true };
});

on('PUT', '/me/org', (d, r) => {
  auth(r, 'recruiter', 'vendor');
  const org = myOrg(d, r);
  const b = r.body;
  need(str(b.name), 400, 'Name is required');
  Object.assign(org, { name: str(b.name, 200), city: str(b.city, 100), address: str(b.address, 500), about: str(b.about, 3000),
    website: str(b.website, 300) });
  return org;
});

on('POST', '/me/resume', (d, r) => {
  const user = auth(r, 'seeker');
  const name = fileName(r.body);
  need(name, 400, 'Choose a file to upload');
  need(/\.(pdf|doc|docx)$/i.test(name!), 400, 'Upload a PDF or Word document');
  const p = profileOf(d, user.id);
  if (p) p.resume_name = name!.slice(0, 200);
  return { ok: true, resume_name: name };
});

on('GET', '/users/:id/resume-link', () => {
  throw new MockError(400, 'Resume files are not stored in demo mode.');
});

// ---------- jobs ----------
on('GET', '/jobs', (d, r) => {
  const q = r.query;
  let rows = d.jobs.filter((j) => j.status === 'open');
  if (q.q) rows = rows.filter((j) => like(j.title, q.q) || like(orgById(d, j.org_id).name, q.q) || like(j.specialization, q.q) || like(j.description, q.q));
  if (q.specialization) rows = rows.filter((j) => j.specialization === q.specialization);
  if (q.location) rows = rows.filter((j) => like(j.location, q.location));
  if (q.org_id) rows = rows.filter((j) => j.org_id === q.org_id);
  if (q.job_type) rows = rows.filter((j) => j.job_type === q.job_type);
  const minSalary = num(q.min_salary);
  if (minSalary != null) rows = rows.filter((j) => (j.salary_max ?? j.salary_min ?? 0) >= minSalary);
  const expRanges: Record<string, [number, number]> = { '0-2': [0, 2], '3-5': [3, 5], '6-10': [6, 10], '10+': [10, 99] };
  if (expRanges[q.experience]) {
    const [lo, hi] = expRanges[q.experience];
    rows = rows.filter((j) => j.exp_min <= hi && j.exp_max >= lo);
  }
  if (q.verified === '1') rows = rows.filter((j) => orgById(d, j.org_id).verified);
  rows = [...rows].sort(q.sort === 'salary' ? byDesc((j) => j.salary_max ?? j.salary_min ?? 0)
    : q.sort === 'experience' ? byAsc((j) => j.exp_min) : byDesc((j) => j.created_at));
  const limit = Math.min(Number(q.limit) || 50, 100);
  const saved = new Set(r.user ? d.saved.filter((s) => s.user_id === r.user!.id).map((s) => s.job_id) : []);
  return rows.slice(0, limit).map((j) => ({ ...jobOut(d, j), is_saved: saved.has(j.id) }));
});

on('GET', '/jobs/:id', (d, r, [id]) => {
  const job = d.jobs.find((j) => j.id === id);
  need(job, 404, 'Job not found');
  const out: any = jobOut(d, job!);
  if (r.user) {
    const uid = r.user.id;
    out.is_saved = d.saved.some((s) => s.user_id === uid && s.job_id === id);
    const a = d.applications.find((x) => x.user_id === uid && x.job_id === id);
    out.application = a ? { id: a.id, status: a.status, created_at: a.created_at } : null;
    out.is_owner = orgOf(d, uid)?.id === job!.org_id;
  }
  return out;
});

on('POST', '/jobs', (d, r) => {
  auth(r, 'recruiter');
  const org = myOrg(d, r);
  const id = uuid();
  d.jobs.push({ ...jobInput(r.body), id, org_id: org.id, status: 'open', created_at: stamp() });
  return { id };
});
on('PUT', '/jobs/:id', (d, r, [id]) => {
  auth(r, 'recruiter');
  Object.assign(owned(d, r, d.jobs, id, 'Job', 'hospital'), jobInput(r.body));
  return { ok: true };
});
on('PATCH', '/jobs/:id/status', (d, r, [id]) => {
  auth(r, 'recruiter');
  const job = owned(d, r, d.jobs, id, 'Job', 'hospital');
  need(['open', 'closed'].includes(r.body.status), 400, 'Status must be open or closed');
  job.status = r.body.status;
  return { ok: true };
});

on('GET', '/recruiter/jobs', (d, r) => {
  auth(r, 'recruiter');
  const org = myOrg(d, r);
  return d.jobs.filter((j) => j.org_id === org.id).sort(byDesc((j) => j.created_at)).map((j) => {
    const apps = d.applications.filter((a) => a.job_id === j.id);
    return { ...j, requirements: splitLines(j.requirements), benefits: splitLines(j.benefits), org_verified: false,
      applicant_count: apps.length, new_count: apps.filter((a) => a.status === 'applied').length };
  });
});

on('GET', '/recruiter/summary', (d, r) => {
  auth(r, 'recruiter');
  const org = myOrg(d, r);
  const jobIds = new Set(d.jobs.filter((j) => j.org_id === org.id).map((j) => j.id));
  const shiftIds = new Set(d.shifts.filter((s) => s.org_id === org.id).map((s) => s.id));
  const apps = d.applications.filter((a) => jobIds.has(a.job_id));
  return {
    openJobs: d.jobs.filter((j) => j.org_id === org.id && j.status === 'open').length,
    applicants: apps.length,
    newApplicants: apps.filter((a) => a.status === 'applied').length,
    shortlisted: apps.filter((a) => a.status === 'shortlisted').length,
    openShifts: d.shifts.filter((s) => s.org_id === org.id && s.status === 'open' && s.date >= localDate()).length,
    pendingBookings: d.bookings.filter((b) => shiftIds.has(b.shift_id) && b.status === 'requested').length,
  };
});

// ---------- applications ----------
on('POST', '/jobs/:id/apply', (d, r, [id]) => {
  const user = auth(r, 'seeker');
  const job = d.jobs.find((j) => j.id === id);
  need(job, 404, 'Job not found');
  need(job!.status === 'open', 400, 'This job is no longer accepting applications');
  need(!job!.apply_by || job!.apply_by >= localDate(), 400, 'The application deadline has passed');
  need(!d.applications.some((a) => a.job_id === id && a.user_id === user.id), 409, 'You have already applied');
  const appId = uuid();
  d.applications.push({ id: appId, job_id: id, user_id: user.id, cover_note: str(r.body.cover_note, 3000), status: 'applied',
    created_at: stamp(), updated_at: stamp() });
  return { id: appId, status: 'applied' };
});

on('GET', '/me/applications', (d, r) => {
  const user = auth(r, 'seeker');
  return d.applications.filter((a) => a.user_id === user.id).sort(byDesc((a) => a.updated_at)).map((a) => {
    const j = d.jobs.find((x) => x.id === a.job_id)!;
    const o = orgById(d, j.org_id);
    return { id: a.id, status: a.status, created_at: a.created_at, updated_at: a.updated_at, cover_note: a.cover_note,
      job_id: j.id, title: j.title, location: j.location, job_type: j.job_type, job_status: j.status,
      org_name: o.name, org_verified: o.verified };
  });
});

on('DELETE', '/applications/:id', (d, r, [id]) => {
  const user = auth(r, 'seeker');
  const i = d.applications.findIndex((a) => a.id === id && a.user_id === user.id && ['applied', 'reviewed'].includes(a.status));
  need(i >= 0, 400, 'This application can no longer be withdrawn');
  d.applications.splice(i, 1);
  return { ok: true };
});

on('GET', '/jobs/:id/applications', (d, r, [id]) => {
  auth(r, 'recruiter');
  const job = owned(d, r, d.jobs, id, 'Job', 'hospital');
  return d.applications.filter((a) => a.job_id === job.id).sort(byDesc((a) => a.created_at)).map((a) => {
    const u = userById(d, a.user_id);
    const p = profileOf(d, u.id);
    return { id: a.id, status: a.status, cover_note: a.cover_note, created_at: a.created_at, user_id: u.id, name: u.name,
      email: u.email, phone: u.phone, headline: p?.headline ?? null, specialization: p?.specialization ?? null,
      qualification: p?.qualification ?? null, experience_years: p?.experience_years ?? null, city: p?.city ?? null,
      skills: p?.skills ?? null, about: p?.about ?? null, has_resume: p?.resume_name ? 1 : 0 };
  });
});

on('PATCH', '/applications/:id', (d, r, [id]) => {
  const user = auth(r, 'recruiter');
  need(APPLICATION_STATUSES.includes(r.body.status), 400, 'Unknown status');
  const a = d.applications.find((x) => x.id === id);
  const job = a && d.jobs.find((j) => j.id === a.job_id);
  need(a && job && orgById(d, job.org_id).owner_id === user.id, 404, 'Application not found');
  a!.status = r.body.status;
  a!.updated_at = stamp();
  return { ok: true };
});

// ---------- saved jobs ----------
on('POST', '/jobs/:id/save', (d, r, [id]) => {
  const user = auth(r, 'seeker');
  need(d.jobs.some((j) => j.id === id), 404, 'Job not found');
  if (!d.saved.some((s) => s.user_id === user.id && s.job_id === id)) d.saved.push({ user_id: user.id, job_id: id, created_at: stamp() });
  return { saved: true };
});
on('DELETE', '/jobs/:id/save', (d, r, [id]) => {
  const user = auth(r, 'seeker');
  d.saved = d.saved.filter((s) => !(s.user_id === user.id && s.job_id === id));
  return { saved: false };
});
on('GET', '/me/saved', (d, r) => {
  const user = auth(r, 'seeker');
  return d.saved.filter((s) => s.user_id === user.id).sort(byDesc((s) => s.created_at))
    .map((s) => d.jobs.find((j) => j.id === s.job_id)).filter((j): j is DbJob => !!j)
    .map((j) => ({ ...jobOut(d, j), is_saved: true }));
});

// ---------- locum shifts ----------
on('GET', '/shifts', (d, r) => {
  const q = r.query;
  let rows = d.shifts.filter((s) => s.status === 'open' && s.date >= localDate());
  if (q.q) rows = rows.filter((s) => like(s.title, q.q) || like(orgById(d, s.org_id).name, q.q));
  if (q.specialization) rows = rows.filter((s) => s.specialization === q.specialization);
  if (q.location) rows = rows.filter((s) => like(s.location, q.location));
  if (q.org_id) rows = rows.filter((s) => s.org_id === q.org_id);
  if (q.date) rows = rows.filter((s) => s.date === q.date);
  if (q.timing) rows = rows.filter((s) => s.timing === q.timing);
  const minPay = num(q.min_pay);
  if (minPay != null) rows = rows.filter((s) => s.pay >= minPay);
  rows = [...rows].sort(q.sort === 'pay' ? byDesc((s) => s.pay) : q.sort === 'latest' ? byDesc((s) => s.created_at)
    : byAsc((s) => `${s.date} ${s.start_time ?? ''}`));
  let out = rows.map((s) => shiftOut(d, s));
  if (q.open_only === '1') out = out.filter((s) => s.open_slots > 0);
  return out;
});

on('GET', '/shifts/:id', (d, r, [id]) => {
  const s = d.shifts.find((x) => x.id === id);
  need(s, 404, 'Shift not found');
  const out: any = shiftOut(d, s!);
  if (r.user) {
    const b = d.bookings.find((x) => x.shift_id === id && x.user_id === r.user!.id);
    out.booking = b ? { id: b.id, status: b.status } : null;
    out.is_owner = orgOf(d, r.user.id)?.id === s!.org_id;
  }
  return out;
});

on('POST', '/shifts', (d, r) => {
  auth(r, 'recruiter');
  const org = myOrg(d, r);
  const id = uuid();
  d.shifts.push({ ...shiftInput(r.body), id, org_id: org.id, status: 'open', created_at: stamp() });
  return { id };
});
on('PUT', '/shifts/:id', (d, r, [id]) => {
  auth(r, 'recruiter');
  Object.assign(owned(d, r, d.shifts, id, 'Shift', 'hospital'), shiftInput(r.body));
  return { ok: true };
});
on('PATCH', '/shifts/:id/status', (d, r, [id]) => {
  auth(r, 'recruiter');
  const s = owned(d, r, d.shifts, id, 'Shift', 'hospital');
  need(['open', 'closed'].includes(r.body.status), 400, 'Status must be open or closed');
  s.status = r.body.status;
  return { ok: true };
});

on('GET', '/recruiter/shifts', (d, r) => {
  auth(r, 'recruiter');
  const org = myOrg(d, r);
  return d.shifts.filter((s) => s.org_id === org.id).sort(byDesc((s) => s.date)).map((s) => ({
    ...shiftOut(d, s), pending: d.bookings.filter((b) => b.shift_id === s.id && b.status === 'requested').length,
  }));
});

on('POST', '/shifts/:id/book', (d, r, [id]) => {
  const user = auth(r, 'seeker');
  const raw = d.shifts.find((x) => x.id === id);
  need(raw, 404, 'Shift not found');
  const s = shiftOut(d, raw!);
  need(s.status === 'open' && s.open_slots > 0, 400, 'This shift is full or closed');
  const existing = d.bookings.find((b) => b.shift_id === id && b.user_id === user.id);
  if (existing) {
    need(existing.status === 'cancelled', 409, 'You have already requested this shift');
    existing.status = 'requested';
    existing.note = str(r.body.note, 1000);
    return { id: existing.id, status: 'requested' };
  }
  const bookingId = uuid();
  d.bookings.push({ id: bookingId, shift_id: id, user_id: user.id, note: str(r.body.note, 1000), status: 'requested', created_at: stamp() });
  return { id: bookingId, status: 'requested' };
});

on('GET', '/me/bookings', (d, r) => {
  const user = auth(r, 'seeker');
  return d.bookings.filter((b) => b.user_id === user.id).map((b) => {
    const s = d.shifts.find((x) => x.id === b.shift_id)!;
    return { id: b.id, status: b.status, created_at: b.created_at, shift_id: s.id, title: s.title, date: s.date, timing: s.timing,
      start_time: s.start_time, end_time: s.end_time, pay: s.pay, location: s.location, org_name: orgById(d, s.org_id).name };
  }).sort(byDesc((b) => b.date));
});

on('GET', '/shifts/:id/bookings', (d, r, [id]) => {
  auth(r, 'recruiter');
  const s = owned(d, r, d.shifts, id, 'Shift', 'hospital');
  return d.bookings.filter((b) => b.shift_id === s.id).sort(byAsc((b) => b.created_at)).map((b) => {
    const u = userById(d, b.user_id);
    const p = profileOf(d, u.id);
    return { id: b.id, status: b.status, note: b.note, created_at: b.created_at, user_id: u.id, name: u.name, phone: u.phone,
      email: u.email, specialization: p?.specialization ?? null, qualification: p?.qualification ?? null,
      experience_years: p?.experience_years ?? null };
  });
});

on('PATCH', '/bookings/:id', (d, r, [id]) => {
  const user = auth(r, 'seeker', 'recruiter');
  const status = r.body.status;
  const b = d.bookings.find((x) => x.id === id);
  need(b, 404, 'Booking not found');
  const s = d.shifts.find((x) => x.id === b!.shift_id)!;
  if (user.role === 'seeker') {
    need(b!.user_id === user.id, 403, 'Not your booking');
    need(status === 'cancelled', 400, 'You can only cancel a booking');
  } else {
    need(orgById(d, s.org_id).owner_id === user.id, 403, 'Not your shift');
    need(['confirmed', 'declined'].includes(status), 400, 'Status must be confirmed or declined');
    if (status === 'confirmed' && b!.status !== 'confirmed') {
      const filled = d.bookings.filter((x) => x.shift_id === s.id && x.status === 'confirmed').length;
      need(filled < s.slots, 400, 'All slots for this shift are already filled');
    }
  }
  b!.status = status;
  return { ok: true };
});

// ---------- marketplace ----------
on('GET', '/marketplace/categories', (d) => MARKETPLACE_CATEGORIES.map((c) => ({
  ...c, count: d.listings.filter((l) => l.status === 'active' && l.category === c.key).length,
})));

on('GET', '/listings', (d, r) => {
  const q = r.query;
  let rows = d.listings.filter((l) => l.status === 'active');
  if (q.q) rows = rows.filter((l) => like(l.title, q.q) || like(orgById(d, l.org_id).name, q.q) || like(l.description, q.q));
  for (const k of ['category', 'service_type', 'listing_type', 'availability'] as const) {
    if (q[k]) rows = rows.filter((l) => l[k] === q[k]);
  }
  if (q.location) rows = rows.filter((l) => like(l.location, q.location));
  const lo = num(q.min_budget);
  const hi = num(q.max_budget);
  if (lo != null) rows = rows.filter((l) => l.price != null && l.price >= lo);
  if (hi != null) rows = rows.filter((l) => l.price != null && l.price <= hi);
  if (q.verified === '1') rows = rows.filter((l) => orgById(d, l.org_id).verified);
  rows = [...rows].sort(q.sort === 'latest' ? byDesc((l) => l.created_at) : q.sort === 'price_asc' ? byAsc((l) => l.price ?? 0)
    : q.sort === 'price_desc' ? byDesc((l) => l.price ?? 0) : (a, b) => b.views - a.views || byDesc<DbListing>((l) => l.created_at)(a, b));
  return rows.slice(0, 100).map((l) => listingOut(d, l));
});

on('GET', '/listings/:id', (d, r, [id]) => {
  const l = d.listings.find((x) => x.id === id);
  need(l, 404, 'Listing not found');
  const isOwner = !!r.user && orgOf(d, r.user.id)?.id === l!.org_id;
  if (!isOwner) l!.views += 1;
  return { ...listingOut(d, l!), is_owner: isOwner };
});

on('POST', '/listings', (d, r) => {
  auth(r, 'vendor');
  const org = myOrg(d, r);
  const id = uuid();
  d.listings.push({ ...listingInput(r.body), id, org_id: org.id, views: 0, status: 'active', created_at: stamp() });
  return { id };
});
on('PUT', '/listings/:id', (d, r, [id]) => {
  auth(r, 'vendor');
  Object.assign(owned(d, r, d.listings, id, 'Listing', 'vendor'), listingInput(r.body));
  return { ok: true };
});
on('PATCH', '/listings/:id/status', (d, r, [id]) => {
  auth(r, 'vendor');
  const l = owned(d, r, d.listings, id, 'Listing', 'vendor');
  need(['active', 'closed'].includes(r.body.status), 400, 'Status must be active or closed');
  l.status = r.body.status;
  return { ok: true };
});

on('GET', '/vendor/listings', (d, r) => {
  auth(r, 'vendor');
  const org = myOrg(d, r);
  return d.listings.filter((l) => l.org_id === org.id).sort(byDesc((l) => l.created_at))
    .map((l) => ({ ...l, enquiry_count: d.enquiries.filter((e) => e.listing_id === l.id).length }));
});

on('POST', '/listings/:id/enquire', (d, r, [id]) => {
  const user = auth(r);
  const l = d.listings.find((x) => x.id === id);
  need(l && l.status === 'active', 404, 'Listing not found');
  const message = str(r.body.message, 3000);
  need(message, 400, 'Write a message');
  const enqId = uuid();
  d.enquiries.push({ id: enqId, listing_id: id, user_id: user.id, phone: str(r.body.phone, 20) || user.phone, message: message!,
    created_at: stamp() });
  return { id: enqId };
});

on('GET', '/vendor/enquiries', (d, r) => {
  auth(r, 'vendor');
  const org = myOrg(d, r);
  const mine = new Map(d.listings.filter((l) => l.org_id === org.id).map((l) => [l.id, l]));
  return d.enquiries.filter((e) => mine.has(e.listing_id)).sort(byDesc((e) => e.created_at)).map((e) => {
    const u = userById(d, e.user_id);
    return { ...e, listing_title: mine.get(e.listing_id)!.title, name: u.name, email: u.email, role: u.role };
  });
});

// ---------- admin ----------
on('GET', '/admin/orgs', (d, r) => {
  auth(r, 'admin');
  const v = r.query.verified;
  return d.orgs.filter((o) => (v === '0' || v === '1' ? o.verified === Number(v) : true))
    .sort((a, b) => a.verified - b.verified || byDesc<DbOrg>((o) => o.created_at)(a, b))
    .map((o) => {
      const u = userById(d, o.owner_id);
      return { ...o, owner_name: u.name, owner_email: u.email, owner_phone: u.phone };
    });
});

on('PATCH', '/admin/orgs/:id', (d, r, [id]) => {
  auth(r, 'admin');
  const o = d.orgs.find((x) => x.id === id);
  need(o, 404, 'Organisation not found');
  o!.verified = r.body.verified ? 1 : 0;
  return { ok: true };
});

// ---------- entry point ----------
function fileName(body: unknown): string | null {
  const f = body as any;
  const entry = typeof f?.get === 'function' ? f.get('resume') : f?._parts?.find((p: [string, unknown]) => p[0] === 'resume')?.[1];
  return entry?.name ?? null;
}

function parseQuery(search: string): Q {
  const out: Q = {};
  for (const part of search.split('&').filter(Boolean)) {
    const [k, v = ''] = part.split('=');
    out[decodeURIComponent(k)] = decodeURIComponent(v);
  }
  return out;
}

// Answers one API call. `path` is what follows /api, with its query string.
export async function mockRequest(method: string, fullPath: string, body: unknown, token: string | null): Promise<unknown> {
  const d = await load();
  // A short pause so loading states still show, as they would against a server.
  await new Promise((res) => setTimeout(res, 120));
  const [path, search = ''] = fullPath.split('?');
  const userId = token?.startsWith(TOKEN_PREFIX) ? token.slice(TOKEN_PREFIX.length) : null;
  const found = userId ? d.users.find((u) => u.id === userId) : undefined;
  const req: Req = { method, path, query: parseQuery(search), body: body ?? {}, user: found ? publicUser(found) : null };
  for (const [m, re, h] of routes) {
    if (m !== method) continue;
    const match = re.exec(path);
    if (!match) continue;
    const out = h(d, req, match.slice(1).map(decodeURIComponent));
    if (method !== 'GET' || path.startsWith('/listings/')) await save();
    // Hand back a copy, as a network response would, so screens never hold live demo records.
    return JSON.parse(JSON.stringify(out));
  }
  throw new MockError(404, 'Not found');
}
