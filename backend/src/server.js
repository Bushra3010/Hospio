const { localDate } = require('./time');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const db = require('./db');
const C = require('./constants');

const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
if (!process.env.JWT_SECRET) console.warn('[warn] JWT_SECRET not set: using a development secret.');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const uuid = () => crypto.randomUUID();
const now = () => new Date().toISOString().replace('T', ' ').slice(0, 19);

// ---------- helpers ----------
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const wrap = (fn) => (req, res, next) => {
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === 'function') out.catch(next);
  } catch (e) { next(e); }
};
const need = (cond, status, msg) => { if (!cond) throw new HttpError(status, msg); };
const str = (v, max = 5000) => (typeof v === 'string' ? v.trim().slice(0, max) : v == null ? null : String(v).trim().slice(0, max));
const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));

function sign(user) {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '30d' });
}

function readUser(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return db.prepare('SELECT id, role, name, email, phone, language FROM users WHERE id = ?').get(payload.sub) || null;
  } catch { return null; }
}
const optionalAuth = (req, _res, next) => { req.user = readUser(req); next(); };
const auth = (...roles) => (req, _res, next) => {
  const user = readUser(req);
  if (!user) return next(new HttpError(401, 'Please log in'));
  if (roles.length && !roles.includes(user.role)) return next(new HttpError(403, 'Not allowed for your account type'));
  req.user = user;
  next();
};

const orgOf = (userId) => db.prepare('SELECT * FROM organizations WHERE owner_id = ?').get(userId);

function myOrg(req) {
  const org = orgOf(req.user.id);
  need(org, 400, 'Set up your organisation profile first');
  return org;
}

function lines(v) {
  if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean).join('\n');
  return str(v);
}
const splitLines = (v) => (v ? v.split('\n').map((s) => s.trim()).filter(Boolean) : []);

function jobRow(j) {
  if (!j) return j;
  return { ...j, requirements: splitLines(j.requirements), benefits: splitLines(j.benefits), org_verified: !!j.org_verified };
}

// ---------- meta ----------
app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/meta', wrap((_req, res) => {
  const dataCities = db.prepare(`
    SELECT location AS c FROM jobs UNION SELECT location FROM shifts UNION SELECT location FROM listings
    UNION SELECT city FROM organizations WHERE city IS NOT NULL`).all().map((r) => r.c).filter(Boolean);
  const locations = Array.from(new Set([...C.CITIES, ...dataCities])).sort();
  const hospitals = db.prepare("SELECT id, name, verified FROM organizations WHERE type = 'hospital' ORDER BY name").all();
  res.json({
    specializations: C.SPECIALIZATIONS,
    jobTypes: C.JOB_TYPES,
    shiftTimings: C.SHIFT_TIMINGS,
    locations,
    hospitals,
    marketplaceCategories: C.MARKETPLACE_CATEGORIES,
    listingTypes: C.LISTING_TYPES,
    availability: C.AVAILABILITY,
    applicationStatuses: C.APPLICATION_STATUSES,
  });
}));

app.get('/api/stats', wrap((_req, res) => {
  const liveJobs = db.prepare("SELECT COUNT(*) n FROM jobs WHERE status = 'open'").get().n;
  const hospitals = db.prepare("SELECT COUNT(*) n FROM organizations WHERE type = 'hospital' AND verified = 1").get().n;
  const openShifts = db.prepare("SELECT COUNT(*) n FROM shifts WHERE status = 'open' AND date >= ?").get(localDate()).n;
  const listings = db.prepare("SELECT COUNT(*) n FROM listings WHERE status = 'active'").get().n;
  res.json({ liveJobs, verifiedHospitals: hospitals, specializations: C.SPECIALIZATIONS.length, openShifts, listings });
}));

// ---------- auth ----------
app.post('/api/auth/register', wrap((req, res) => {
  const role = str(req.body.role) || 'seeker';
  const name = str(req.body.name, 120);
  const email = (str(req.body.email, 200) || '').toLowerCase();
  const phone = str(req.body.phone, 20);
  const password = String(req.body.password || '');
  const orgName = str(req.body.orgName, 200);
  const city = str(req.body.city, 100);

  need(['seeker', 'recruiter', 'vendor'].includes(role), 400, 'Choose an account type');
  need(name, 400, 'Full name is required');
  need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email), 400, 'Enter a valid email address');
  need(!phone || /^[0-9+\- ]{7,15}$/.test(phone), 400, 'Enter a valid phone number');
  need(password.length >= 6, 400, 'Password must be at least 6 characters');
  if (role !== 'seeker') need(orgName, 400, role === 'recruiter' ? 'Hospital name is required' : 'Company name is required');
  need(!db.prepare('SELECT 1 FROM users WHERE email = ?').get(email), 409, 'An account with this email already exists');

  const id = uuid();
  const tx = db.transaction(() => {
    db.prepare('INSERT INTO users (id, role, name, email, phone, password_hash) VALUES (?,?,?,?,?,?)')
      .run(id, role, name, email, phone, bcrypt.hashSync(password, 10));
    if (role === 'seeker') {
      db.prepare('INSERT INTO seeker_profiles (user_id, city) VALUES (?, ?)').run(id, city);
    } else {
      db.prepare('INSERT INTO organizations (id, owner_id, type, name, city) VALUES (?,?,?,?,?)')
        .run(uuid(), id, role === 'recruiter' ? 'hospital' : 'vendor', orgName, city);
    }
  });
  tx();
  const user = db.prepare('SELECT id, role, name, email, phone, language FROM users WHERE id = ?').get(id);
  res.status(201).json({ token: sign(user), user });
}));

app.post('/api/auth/login', wrap((req, res) => {
  const email = (str(req.body.email) || '').toLowerCase();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  need(row && bcrypt.compareSync(String(req.body.password || ''), row.password_hash), 401, 'Incorrect email or password');
  const { password_hash, ...user } = row;
  res.json({ token: sign(user), user });
}));

app.get('/api/me', auth(), wrap((req, res) => {
  const out = { user: req.user };
  if (req.user.role === 'seeker') {
    const p = db.prepare('SELECT * FROM seeker_profiles WHERE user_id = ?').get(req.user.id) || {};
    out.profile = { ...p, has_resume: !!p.resume_path, resume_path: undefined };
  } else if (req.user.role !== 'admin') {
    out.org = orgOf(req.user.id);
  }
  res.json(out);
}));

app.put('/api/me', auth(), wrap((req, res) => {
  const b = req.body;
  if (b.name !== undefined) need(str(b.name), 400, 'Name cannot be empty');
  db.prepare('UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), language = COALESCE(?, language) WHERE id = ?')
    .run(str(b.name, 120) || null, b.phone !== undefined ? str(b.phone, 20) : null,
      ['en', 'mr', 'hi'].includes(b.language) ? b.language : null, req.user.id);
  if (req.user.role === 'seeker' && b.profile) {
    const p = b.profile;
    db.prepare(`UPDATE seeker_profiles SET headline = ?, specialization = ?, qualification = ?, experience_years = ?,
      city = ?, skills = ?, about = ? WHERE user_id = ?`).run(
      str(p.headline, 200), str(p.specialization, 100), str(p.qualification, 200), Math.max(0, num(p.experience_years) || 0),
      str(p.city, 100), str(p.skills, 1000), str(p.about, 3000), req.user.id);
  }
  res.json({ ok: true });
}));

app.put('/api/me/org', auth('recruiter', 'vendor'), wrap((req, res) => {
  const org = myOrg(req);
  const b = req.body;
  need(str(b.name), 400, 'Name is required');
  db.prepare('UPDATE organizations SET name = ?, city = ?, address = ?, about = ?, website = ? WHERE id = ?')
    .run(str(b.name, 200), str(b.city, 100), str(b.address, 500), str(b.about, 3000), str(b.website, 300), org.id);
  res.json(orgOf(req.user.id));
}));

// ---------- resume ----------
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, `${uuid()}${path.extname(file.originalname || '').toLowerCase().slice(0, 8)}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = /\.(pdf|doc|docx)$/i.test(file.originalname || '');
    cb(ok ? null : new HttpError(400, 'Upload a PDF or Word document'), ok);
  },
});

app.post('/api/me/resume', auth('seeker'), upload.single('resume'), wrap((req, res) => {
  need(req.file, 400, 'Choose a file to upload');
  const old = db.prepare('SELECT resume_path FROM seeker_profiles WHERE user_id = ?').get(req.user.id);
  if (old && old.resume_path) fs.rm(path.join(UPLOAD_DIR, old.resume_path), { force: true }, () => {});
  db.prepare('UPDATE seeker_profiles SET resume_path = ?, resume_name = ? WHERE user_id = ?')
    .run(req.file.filename, (req.file.originalname || 'resume').slice(0, 200), req.user.id);
  res.json({ ok: true, resume_name: req.file.originalname });
}));

// A short-lived link so the phone can open the file without sending headers.
app.get('/api/users/:id/resume-link', auth('seeker', 'recruiter', 'admin'), wrap((req, res) => {
  const target = req.params.id;
  let allowed = req.user.id === target || req.user.role === 'admin';
  if (!allowed && req.user.role === 'recruiter') {
    allowed = !!db.prepare(`SELECT 1 FROM applications a JOIN jobs j ON j.id = a.job_id
      JOIN organizations o ON o.id = j.org_id WHERE a.user_id = ? AND o.owner_id = ?`).get(target, req.user.id);
  }
  need(allowed, 403, 'You cannot view this resume');
  const p = db.prepare('SELECT resume_path FROM seeker_profiles WHERE user_id = ?').get(target);
  need(p && p.resume_path, 404, 'No resume uploaded');
  const t = jwt.sign({ f: p.resume_path }, JWT_SECRET, { expiresIn: '10m' });
  res.json({ url: `/api/files/resume?t=${encodeURIComponent(t)}` });
}));

app.get('/api/files/resume', wrap((req, res) => {
  let payload;
  try { payload = jwt.verify(String(req.query.t || ''), JWT_SECRET); } catch { throw new HttpError(403, 'Link expired'); }
  const file = path.join(UPLOAD_DIR, path.basename(payload.f));
  need(fs.existsSync(file), 404, 'File not found');
  res.sendFile(file);
}));

// ---------- jobs ----------
const JOB_SELECT = `SELECT j.*, o.name AS org_name, o.city AS org_city, o.verified AS org_verified, o.about AS org_about
  FROM jobs j JOIN organizations o ON o.id = j.org_id`;

app.get('/api/jobs', optionalAuth, wrap((req, res) => {
  const q = req.query;
  const where = ["j.status = 'open'"];
  const args = [];
  if (q.q) {
    where.push('(j.title LIKE ? OR o.name LIKE ? OR j.specialization LIKE ? OR j.description LIKE ?)');
    const like = `%${q.q}%`; args.push(like, like, like, like);
  }
  if (q.specialization) { where.push('j.specialization = ?'); args.push(q.specialization); }
  if (q.location) { where.push('j.location LIKE ?'); args.push(`%${q.location}%`); }
  if (q.org_id) { where.push('j.org_id = ?'); args.push(q.org_id); }
  if (q.job_type) { where.push('j.job_type = ?'); args.push(q.job_type); }
  if (num(q.min_salary) != null) { where.push('COALESCE(j.salary_max, j.salary_min, 0) >= ?'); args.push(num(q.min_salary)); }
  const expRanges = { '0-2': [0, 2], '3-5': [3, 5], '6-10': [6, 10], '10+': [10, 99] };
  if (expRanges[q.experience]) {
    const [lo, hi] = expRanges[q.experience];
    where.push('j.exp_min <= ? AND j.exp_max >= ?'); args.push(hi, lo);
  }
  if (q.verified === '1') where.push('o.verified = 1');
  const order = { salary: 'COALESCE(j.salary_max, j.salary_min, 0) DESC', experience: 'j.exp_min ASC' }[q.sort] || 'j.created_at DESC';
  const limit = Math.min(Number(q.limit) || 50, 100);
  const rows = db.prepare(`${JOB_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ${limit}`).all(...args);
  let saved = new Set();
  if (req.user) saved = new Set(db.prepare('SELECT job_id FROM saved_jobs WHERE user_id = ?').all(req.user.id).map((r) => r.job_id));
  res.json(rows.map((r) => ({ ...jobRow(r), is_saved: saved.has(r.id) })));
}));

app.get('/api/jobs/:id', optionalAuth, wrap((req, res) => {
  const job = db.prepare(`${JOB_SELECT} WHERE j.id = ?`).get(req.params.id);
  need(job, 404, 'Job not found');
  const out = jobRow(job);
  if (req.user) {
    out.is_saved = !!db.prepare('SELECT 1 FROM saved_jobs WHERE user_id = ? AND job_id = ?').get(req.user.id, job.id);
    const appRow = db.prepare('SELECT id, status, created_at FROM applications WHERE user_id = ? AND job_id = ?').get(req.user.id, job.id);
    out.application = appRow || null;
    const org = orgOf(req.user.id);
    out.is_owner = !!org && org.id === job.org_id;
  }
  res.json(out);
}));

function jobInput(b) {
  const out = {
    title: str(b.title, 200), specialization: str(b.specialization, 100), location: str(b.location, 100),
    exp_min: Math.max(0, num(b.exp_min) || 0), exp_max: Math.max(0, num(b.exp_max) || 0),
    salary_min: num(b.salary_min), salary_max: num(b.salary_max), openings: Math.max(1, num(b.openings) || 1),
    job_type: C.JOB_TYPES.includes(b.job_type) ? b.job_type : 'Full-time',
    description: str(b.description, 8000), requirements: lines(b.requirements), benefits: lines(b.benefits),
    apply_by: str(b.apply_by, 10),
  };
  need(out.title, 400, 'Job title is required');
  need(out.specialization, 400, 'Specialization is required');
  need(out.location, 400, 'Location is required');
  need(out.exp_max >= out.exp_min, 400, 'Max experience must be at least the min');
  need(out.salary_min == null || out.salary_max == null || out.salary_max >= out.salary_min, 400, 'Max salary must be at least the min');
  need(!out.apply_by || /^\d{4}-\d{2}-\d{2}$/.test(out.apply_by), 400, 'Apply-by date must be YYYY-MM-DD');
  return out;
}

app.post('/api/jobs', auth('recruiter'), wrap((req, res) => {
  const org = myOrg(req);
  const j = jobInput(req.body);
  const id = uuid();
  db.prepare(`INSERT INTO jobs (id, org_id, title, specialization, location, exp_min, exp_max, salary_min, salary_max, openings,
    job_type, description, requirements, benefits, apply_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, org.id, j.title, j.specialization, j.location, j.exp_min, j.exp_max, j.salary_min, j.salary_max, j.openings,
      j.job_type, j.description, j.requirements, j.benefits, j.apply_by);
  res.status(201).json({ id });
}));

function ownedJob(req) {
  const org = myOrg(req);
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  need(job, 404, 'Job not found');
  need(job.org_id === org.id, 403, 'This job belongs to another hospital');
  return job;
}

app.put('/api/jobs/:id', auth('recruiter'), wrap((req, res) => {
  const job = ownedJob(req);
  const j = jobInput(req.body);
  db.prepare(`UPDATE jobs SET title=?, specialization=?, location=?, exp_min=?, exp_max=?, salary_min=?, salary_max=?, openings=?,
    job_type=?, description=?, requirements=?, benefits=?, apply_by=? WHERE id = ?`)
    .run(j.title, j.specialization, j.location, j.exp_min, j.exp_max, j.salary_min, j.salary_max, j.openings,
      j.job_type, j.description, j.requirements, j.benefits, j.apply_by, job.id);
  res.json({ ok: true });
}));

app.patch('/api/jobs/:id/status', auth('recruiter'), wrap((req, res) => {
  const job = ownedJob(req);
  need(['open', 'closed'].includes(req.body.status), 400, 'Status must be open or closed');
  db.prepare('UPDATE jobs SET status = ? WHERE id = ?').run(req.body.status, job.id);
  res.json({ ok: true });
}));

app.get('/api/recruiter/jobs', auth('recruiter'), wrap((req, res) => {
  const org = myOrg(req);
  res.json(db.prepare(`SELECT j.*,
      (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id) AS applicant_count,
      (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND a.status = 'applied') AS new_count
    FROM jobs j WHERE j.org_id = ? ORDER BY j.created_at DESC`).all(org.id).map(jobRow));
}));

app.get('/api/recruiter/summary', auth('recruiter'), wrap((req, res) => {
  const org = myOrg(req);
  const g = (sql, ...extra) => db.prepare(sql).get(org.id, ...extra).n;
  res.json({
    openJobs: g("SELECT COUNT(*) n FROM jobs WHERE org_id = ? AND status = 'open'"),
    applicants: g('SELECT COUNT(*) n FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.org_id = ?'),
    newApplicants: g("SELECT COUNT(*) n FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.org_id = ? AND a.status = 'applied'"),
    shortlisted: g("SELECT COUNT(*) n FROM applications a JOIN jobs j ON j.id = a.job_id WHERE j.org_id = ? AND a.status = 'shortlisted'"),
    openShifts: g("SELECT COUNT(*) n FROM shifts WHERE org_id = ? AND status = 'open' AND date >= ?", localDate()),
    pendingBookings: g("SELECT COUNT(*) n FROM shift_bookings b JOIN shifts s ON s.id = b.shift_id WHERE s.org_id = ? AND b.status = 'requested'"),
  });
}));

// ---------- applications ----------
app.post('/api/jobs/:id/apply', auth('seeker'), wrap((req, res) => {
  const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(req.params.id);
  need(job, 404, 'Job not found');
  need(job.status === 'open', 400, 'This job is no longer accepting applications');
  need(!job.apply_by || job.apply_by >= localDate(), 400, 'The application deadline has passed');
  need(!db.prepare('SELECT 1 FROM applications WHERE job_id = ? AND user_id = ?').get(job.id, req.user.id), 409, 'You have already applied');
  const id = uuid();
  db.prepare('INSERT INTO applications (id, job_id, user_id, cover_note) VALUES (?,?,?,?)')
    .run(id, job.id, req.user.id, str(req.body.cover_note, 3000));
  res.status(201).json({ id, status: 'applied' });
}));

app.get('/api/me/applications', auth('seeker'), wrap((req, res) => {
  res.json(db.prepare(`SELECT a.id, a.status, a.created_at, a.updated_at, a.cover_note, j.id AS job_id, j.title, j.location,
      j.job_type, j.status AS job_status, o.name AS org_name, o.verified AS org_verified
    FROM applications a JOIN jobs j ON j.id = a.job_id JOIN organizations o ON o.id = j.org_id
    WHERE a.user_id = ? ORDER BY a.updated_at DESC`).all(req.user.id));
}));

app.delete('/api/applications/:id', auth('seeker'), wrap((req, res) => {
  const r = db.prepare("DELETE FROM applications WHERE id = ? AND user_id = ? AND status IN ('applied','reviewed')").run(req.params.id, req.user.id);
  need(r.changes, 400, 'This application can no longer be withdrawn');
  res.json({ ok: true });
}));

app.get('/api/jobs/:id/applications', auth('recruiter'), wrap((req, res) => {
  const job = ownedJob(req);
  res.json(db.prepare(`SELECT a.id, a.status, a.cover_note, a.created_at, u.id AS user_id, u.name, u.email, u.phone,
      p.headline, p.specialization, p.qualification, p.experience_years, p.city, p.skills, p.about,
      CASE WHEN p.resume_path IS NOT NULL THEN 1 ELSE 0 END AS has_resume
    FROM applications a JOIN users u ON u.id = a.user_id LEFT JOIN seeker_profiles p ON p.user_id = u.id
    WHERE a.job_id = ? ORDER BY a.created_at DESC`).all(job.id));
}));

app.patch('/api/applications/:id', auth('recruiter'), wrap((req, res) => {
  const status = req.body.status;
  need(C.APPLICATION_STATUSES.includes(status), 400, 'Unknown status');
  const row = db.prepare(`SELECT a.id FROM applications a JOIN jobs j ON j.id = a.job_id JOIN organizations o ON o.id = j.org_id
    WHERE a.id = ? AND o.owner_id = ?`).get(req.params.id, req.user.id);
  need(row, 404, 'Application not found');
  db.prepare('UPDATE applications SET status = ?, updated_at = ? WHERE id = ?').run(status, now(), row.id);
  res.json({ ok: true });
}));

// ---------- saved jobs ----------
app.post('/api/jobs/:id/save', auth('seeker'), wrap((req, res) => {
  need(db.prepare('SELECT 1 FROM jobs WHERE id = ?').get(req.params.id), 404, 'Job not found');
  db.prepare('INSERT OR IGNORE INTO saved_jobs (user_id, job_id) VALUES (?, ?)').run(req.user.id, req.params.id);
  res.json({ saved: true });
}));
app.delete('/api/jobs/:id/save', auth('seeker'), wrap((req, res) => {
  db.prepare('DELETE FROM saved_jobs WHERE user_id = ? AND job_id = ?').run(req.user.id, req.params.id);
  res.json({ saved: false });
}));
app.get('/api/me/saved', auth('seeker'), wrap((req, res) => {
  res.json(db.prepare(`${JOB_SELECT} JOIN saved_jobs s ON s.job_id = j.id WHERE s.user_id = ? ORDER BY s.created_at DESC`)
    .all(req.user.id).map((r) => ({ ...jobRow(r), is_saved: true })));
}));

// ---------- locum shifts ----------
const SHIFT_SELECT = `SELECT s.*, o.name AS org_name, o.verified AS org_verified,
  (SELECT COUNT(*) FROM shift_bookings b WHERE b.shift_id = s.id AND b.status = 'confirmed') AS filled
  FROM shifts s JOIN organizations o ON o.id = s.org_id`;
const shiftRow = (s) => s && ({ ...s, org_verified: !!s.org_verified, open_slots: Math.max(0, s.slots - s.filled) });

app.get('/api/shifts', optionalAuth, wrap((req, res) => {
  const q = req.query;
  const where = ["s.status = 'open'", 's.date >= ?'];
  const args = [localDate()];
  if (q.q) { where.push('(s.title LIKE ? OR o.name LIKE ?)'); args.push(`%${q.q}%`, `%${q.q}%`); }
  if (q.specialization) { where.push('s.specialization = ?'); args.push(q.specialization); }
  if (q.location) { where.push('s.location LIKE ?'); args.push(`%${q.location}%`); }
  if (q.org_id) { where.push('s.org_id = ?'); args.push(q.org_id); }
  if (q.date) { where.push('s.date = ?'); args.push(q.date); }
  if (q.timing) { where.push('s.timing = ?'); args.push(q.timing); }
  if (num(q.min_pay) != null) { where.push('s.pay >= ?'); args.push(num(q.min_pay)); }
  let rows = db.prepare(`${SHIFT_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${
    { pay: 's.pay DESC', latest: 's.created_at DESC' }[q.sort] || 's.date ASC, s.start_time ASC'}`).all(...args).map(shiftRow);
  if (q.open_only === '1') rows = rows.filter((r) => r.open_slots > 0);
  res.json(rows);
}));

app.get('/api/shifts/:id', optionalAuth, wrap((req, res) => {
  const s = shiftRow(db.prepare(`${SHIFT_SELECT} WHERE s.id = ?`).get(req.params.id));
  need(s, 404, 'Shift not found');
  if (req.user) {
    s.booking = db.prepare('SELECT id, status FROM shift_bookings WHERE shift_id = ? AND user_id = ?').get(s.id, req.user.id) || null;
    const org = orgOf(req.user.id);
    s.is_owner = !!org && org.id === s.org_id;
  }
  res.json(s);
}));

function shiftInput(b) {
  const out = {
    title: str(b.title, 200), specialization: str(b.specialization, 100), location: str(b.location, 100),
    date: str(b.date, 10), timing: b.timing, start_time: str(b.start_time, 5), end_time: str(b.end_time, 5),
    pay: num(b.pay), slots: Math.max(1, num(b.slots) || 1), description: str(b.description, 4000),
  };
  need(out.title, 400, 'Shift title is required');
  need(out.specialization, 400, 'Specialization is required');
  need(out.location, 400, 'Location is required');
  need(/^\d{4}-\d{2}-\d{2}$/.test(out.date || ''), 400, 'Date must be YYYY-MM-DD');
  need(out.date >= localDate(), 400, 'Shift date cannot be in the past');
  need(C.SHIFT_TIMINGS.includes(out.timing), 400, 'Choose a shift timing');
  need(out.pay != null && out.pay > 0, 400, 'Pay is required');
  return out;
}

app.post('/api/shifts', auth('recruiter'), wrap((req, res) => {
  const org = myOrg(req);
  const s = shiftInput(req.body);
  const id = uuid();
  db.prepare(`INSERT INTO shifts (id, org_id, title, specialization, location, date, timing, start_time, end_time, pay, slots, description)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, org.id, s.title, s.specialization, s.location, s.date, s.timing,
    s.start_time, s.end_time, s.pay, s.slots, s.description);
  res.status(201).json({ id });
}));

function ownedShift(req) {
  const org = myOrg(req);
  const s = db.prepare('SELECT * FROM shifts WHERE id = ?').get(req.params.id);
  need(s, 404, 'Shift not found');
  need(s.org_id === org.id, 403, 'This shift belongs to another hospital');
  return s;
}

app.put('/api/shifts/:id', auth('recruiter'), wrap((req, res) => {
  const cur = ownedShift(req);
  const s = shiftInput(req.body);
  db.prepare(`UPDATE shifts SET title=?, specialization=?, location=?, date=?, timing=?, start_time=?, end_time=?, pay=?, slots=?, description=?
    WHERE id = ?`).run(s.title, s.specialization, s.location, s.date, s.timing, s.start_time, s.end_time, s.pay, s.slots, s.description, cur.id);
  res.json({ ok: true });
}));

app.patch('/api/shifts/:id/status', auth('recruiter'), wrap((req, res) => {
  const s = ownedShift(req);
  need(['open', 'closed'].includes(req.body.status), 400, 'Status must be open or closed');
  db.prepare('UPDATE shifts SET status = ? WHERE id = ?').run(req.body.status, s.id);
  res.json({ ok: true });
}));

app.get('/api/recruiter/shifts', auth('recruiter'), wrap((req, res) => {
  const org = myOrg(req);
  res.json(db.prepare(`${SHIFT_SELECT.replace('FROM shifts s', `, (SELECT COUNT(*) FROM shift_bookings b WHERE b.shift_id = s.id AND b.status = 'requested') AS pending
    FROM shifts s`)} WHERE s.org_id = ? ORDER BY s.date DESC`).all(org.id).map(shiftRow));
}));

app.post('/api/shifts/:id/book', auth('seeker'), wrap((req, res) => {
  const s = shiftRow(db.prepare(`${SHIFT_SELECT} WHERE s.id = ?`).get(req.params.id));
  need(s, 404, 'Shift not found');
  need(s.status === 'open' && s.open_slots > 0, 400, 'This shift is full or closed');
  const existing = db.prepare('SELECT * FROM shift_bookings WHERE shift_id = ? AND user_id = ?').get(s.id, req.user.id);
  if (existing) {
    need(existing.status === 'cancelled', 409, 'You have already requested this shift');
    db.prepare("UPDATE shift_bookings SET status = 'requested', note = ? WHERE id = ?").run(str(req.body.note, 1000), existing.id);
    return res.json({ id: existing.id, status: 'requested' });
  }
  const id = uuid();
  db.prepare('INSERT INTO shift_bookings (id, shift_id, user_id, note) VALUES (?,?,?,?)').run(id, s.id, req.user.id, str(req.body.note, 1000));
  res.status(201).json({ id, status: 'requested' });
}));

app.get('/api/me/bookings', auth('seeker'), wrap((req, res) => {
  res.json(db.prepare(`SELECT b.id, b.status, b.created_at, s.id AS shift_id, s.title, s.date, s.timing, s.start_time, s.end_time,
      s.pay, s.location, o.name AS org_name
    FROM shift_bookings b JOIN shifts s ON s.id = b.shift_id JOIN organizations o ON o.id = s.org_id
    WHERE b.user_id = ? ORDER BY s.date DESC`).all(req.user.id));
}));

app.get('/api/shifts/:id/bookings', auth('recruiter'), wrap((req, res) => {
  const s = ownedShift(req);
  res.json(db.prepare(`SELECT b.id, b.status, b.note, b.created_at, u.id AS user_id, u.name, u.phone, u.email,
      p.specialization, p.qualification, p.experience_years
    FROM shift_bookings b JOIN users u ON u.id = b.user_id LEFT JOIN seeker_profiles p ON p.user_id = u.id
    WHERE b.shift_id = ? ORDER BY b.created_at`).all(s.id));
}));

app.patch('/api/bookings/:id', auth('seeker', 'recruiter'), wrap((req, res) => {
  const status = req.body.status;
  const b = db.prepare(`SELECT b.*, s.slots, o.owner_id FROM shift_bookings b JOIN shifts s ON s.id = b.shift_id
    JOIN organizations o ON o.id = s.org_id WHERE b.id = ?`).get(req.params.id);
  need(b, 404, 'Booking not found');
  if (req.user.role === 'seeker') {
    need(b.user_id === req.user.id, 403, 'Not your booking');
    need(status === 'cancelled', 400, 'You can only cancel a booking');
  } else {
    need(b.owner_id === req.user.id, 403, 'Not your shift');
    need(['confirmed', 'declined'].includes(status), 400, 'Status must be confirmed or declined');
    if (status === 'confirmed' && b.status !== 'confirmed') {
      const filled = db.prepare("SELECT COUNT(*) n FROM shift_bookings WHERE shift_id = ? AND status = 'confirmed'").get(b.shift_id).n;
      need(filled < b.slots, 400, 'All slots for this shift are already filled');
    }
  }
  db.prepare('UPDATE shift_bookings SET status = ? WHERE id = ?').run(status, b.id);
  res.json({ ok: true });
}));

// ---------- marketplace ----------
const LISTING_SELECT = `SELECT l.*, o.name AS org_name, o.verified AS org_verified, o.city AS org_city, o.about AS org_about
  FROM listings l JOIN organizations o ON o.id = l.org_id`;
const listingRow = (l) => l && ({ ...l, org_verified: !!l.org_verified });

app.get('/api/marketplace/categories', wrap((_req, res) => {
  const counts = Object.fromEntries(db.prepare("SELECT category, COUNT(*) n FROM listings WHERE status = 'active' GROUP BY category").all()
    .map((r) => [r.category, r.n]));
  res.json(C.MARKETPLACE_CATEGORIES.map((c) => ({ ...c, count: counts[c.key] || 0 })));
}));

app.get('/api/listings', wrap((req, res) => {
  const q = req.query;
  const where = ["l.status = 'active'"];
  const args = [];
  if (q.q) { where.push('(l.title LIKE ? OR o.name LIKE ? OR l.description LIKE ?)'); args.push(`%${q.q}%`, `%${q.q}%`, `%${q.q}%`); }
  for (const k of ['category', 'service_type', 'listing_type', 'availability']) {
    if (q[k]) { where.push(`l.${k} = ?`); args.push(q[k]); }
  }
  if (q.location) { where.push('l.location LIKE ?'); args.push(`%${q.location}%`); }
  if (num(q.min_budget) != null) { where.push('l.price >= ?'); args.push(num(q.min_budget)); }
  if (num(q.max_budget) != null) { where.push('l.price <= ?'); args.push(num(q.max_budget)); }
  if (q.verified === '1') where.push('o.verified = 1');
  const order = { latest: 'l.created_at DESC', price_asc: 'l.price ASC', price_desc: 'l.price DESC' }[q.sort] || 'l.views DESC, l.created_at DESC';
  res.json(db.prepare(`${LISTING_SELECT} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT 100`).all(...args).map(listingRow));
}));

app.get('/api/listings/:id', optionalAuth, wrap((req, res) => {
  const l = db.prepare(`${LISTING_SELECT} WHERE l.id = ?`).get(req.params.id);
  need(l, 404, 'Listing not found');
  const org = req.user ? orgOf(req.user.id) : null;
  const isOwner = !!org && org.id === l.org_id;
  if (!isOwner) db.prepare('UPDATE listings SET views = views + 1 WHERE id = ?').run(l.id);
  res.json({ ...listingRow(l), is_owner: isOwner });
}));

function listingInput(b) {
  const cat = C.MARKETPLACE_CATEGORIES.find((c) => c.key === b.category);
  const out = {
    category: b.category, service_type: str(b.service_type, 100), listing_type: b.listing_type,
    title: str(b.title, 200), location: str(b.location, 100), price: num(b.price), price_unit: str(b.price_unit, 50),
    availability: C.AVAILABILITY.includes(b.availability) ? b.availability : 'Available', description: str(b.description, 6000),
  };
  need(cat, 400, 'Choose a category');
  need(cat.serviceTypes.includes(out.service_type), 400, 'Choose a service type for this category');
  need(C.LISTING_TYPES.includes(out.listing_type), 400, 'Choose a listing type');
  need(out.title, 400, 'Title is required');
  need(out.location, 400, 'Location is required');
  return out;
}

app.post('/api/listings', auth('vendor'), wrap((req, res) => {
  const org = myOrg(req);
  const l = listingInput(req.body);
  const id = uuid();
  db.prepare(`INSERT INTO listings (id, org_id, category, service_type, listing_type, title, location, price, price_unit, availability, description)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(id, org.id, l.category, l.service_type, l.listing_type, l.title, l.location,
    l.price, l.price_unit, l.availability, l.description);
  res.status(201).json({ id });
}));

function ownedListing(req) {
  const org = myOrg(req);
  const l = db.prepare('SELECT * FROM listings WHERE id = ?').get(req.params.id);
  need(l, 404, 'Listing not found');
  need(l.org_id === org.id, 403, 'This listing belongs to another vendor');
  return l;
}

app.put('/api/listings/:id', auth('vendor'), wrap((req, res) => {
  const cur = ownedListing(req);
  const l = listingInput(req.body);
  db.prepare(`UPDATE listings SET category=?, service_type=?, listing_type=?, title=?, location=?, price=?, price_unit=?, availability=?, description=?
    WHERE id = ?`).run(l.category, l.service_type, l.listing_type, l.title, l.location, l.price, l.price_unit, l.availability, l.description, cur.id);
  res.json({ ok: true });
}));

app.patch('/api/listings/:id/status', auth('vendor'), wrap((req, res) => {
  const l = ownedListing(req);
  need(['active', 'closed'].includes(req.body.status), 400, 'Status must be active or closed');
  db.prepare('UPDATE listings SET status = ? WHERE id = ?').run(req.body.status, l.id);
  res.json({ ok: true });
}));

app.get('/api/vendor/listings', auth('vendor'), wrap((req, res) => {
  const org = myOrg(req);
  res.json(db.prepare(`SELECT l.*, (SELECT COUNT(*) FROM enquiries e WHERE e.listing_id = l.id) AS enquiry_count
    FROM listings l WHERE l.org_id = ? ORDER BY l.created_at DESC`).all(org.id));
}));

app.post('/api/listings/:id/enquire', auth(), wrap((req, res) => {
  const l = db.prepare('SELECT * FROM listings WHERE id = ?').get(req.params.id);
  need(l && l.status === 'active', 404, 'Listing not found');
  const message = str(req.body.message, 3000);
  need(message, 400, 'Write a message');
  const id = uuid();
  db.prepare('INSERT INTO enquiries (id, listing_id, user_id, phone, message) VALUES (?,?,?,?,?)')
    .run(id, l.id, req.user.id, str(req.body.phone, 20) || req.user.phone, message);
  res.status(201).json({ id });
}));

app.get('/api/vendor/enquiries', auth('vendor'), wrap((req, res) => {
  const org = myOrg(req);
  res.json(db.prepare(`SELECT e.*, l.title AS listing_title, u.name, u.email, u.role
    FROM enquiries e JOIN listings l ON l.id = e.listing_id JOIN users u ON u.id = e.user_id
    WHERE l.org_id = ? ORDER BY e.created_at DESC`).all(org.id));
}));

// ---------- admin ----------
app.get('/api/admin/orgs', auth('admin'), wrap((req, res) => {
  const where = [];
  const args = [];
  if (req.query.verified === '0' || req.query.verified === '1') { where.push('o.verified = ?'); args.push(Number(req.query.verified)); }
  res.json(db.prepare(`SELECT o.*, u.name AS owner_name, u.email AS owner_email, u.phone AS owner_phone
    FROM organizations o JOIN users u ON u.id = o.owner_id ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY o.verified ASC, o.created_at DESC`).all(...args));
}));

app.patch('/api/admin/orgs/:id', auth('admin'), wrap((req, res) => {
  const r = db.prepare('UPDATE organizations SET verified = ? WHERE id = ?').run(req.body.verified ? 1 : 0, req.params.id);
  need(r.changes, 404, 'Organisation not found');
  res.json({ ok: true });
}));

// ---------- errors ----------
app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 400 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong' : err.message });
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => console.log(`Hospiojob API listening on http://0.0.0.0:${PORT}`));
}

module.exports = app;
