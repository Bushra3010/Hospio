require('./time');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
const { localDate } = require('./time');
const { ROLES, CITIES, PAY_TYPES, cleanPhone } = require('./constants');

const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
if (!process.env.JWT_SECRET) console.warn('[warn] JWT_SECRET not set: using a development secret.');

const app = express();
app.use(cors());
app.use(express.json({ limit: '100kb' }));

const uuid = () => crypto.randomUUID();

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
const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) || null : v == null ? null : String(v).trim().slice(0, max) || null);
const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));

const USER_COLS = 'id, name, phone, city, created_at';
const sign = (user) => jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: '60d' });

function readUser(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return db.prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`).get(payload.sub) || null;
  } catch { return null; }
}
const optionalAuth = (req, _res, next) => { req.user = readUser(req); next(); };
const auth = (req, _res, next) => {
  req.user = readUser(req);
  if (!req.user) return next(new HttpError(401, 'Please log in'));
  next();
};

// A shift today whose end time has passed no longer needs anyone. Shifts running past midnight stay listed.
function endedToday(p) {
  if (p.date !== localDate()) return false;
  const [h, m] = p.start_time.split(':').map(Number);
  const now = new Date();
  return h * 60 + m + p.hours * 60 <= now.getHours() * 60 + now.getMinutes();
}

const out = (p, user) => ({ ...p, is_owner: !!user && user.id === p.user_id });

// Validates a post body; same rules as postInput() in mobile/src/lib/mock/server.ts.
function postInput(b) {
  const o = {
    role: str(b.role, 20), specialty: str(b.specialty, 120), place_name: str(b.place_name, 120), city: str(b.city, 60),
    area: str(b.area, 160), date: str(b.date, 10), start_time: str(b.start_time, 5), hours: num(b.hours), pay: num(b.pay),
    pay_type: str(b.pay_type, 10), contact_name: str(b.contact_name, 80), contact_phone: cleanPhone(b.contact_phone),
    notes: str(b.notes, 1000),
  };
  need(ROLES.includes(o.role), 400, 'Choose who you need');
  need(CITIES.includes(o.city), 400, 'Choose a city');
  need(o.date && /^\d{4}-\d{2}-\d{2}$/.test(o.date) && o.date >= localDate(), 400, 'Choose today or a later date');
  need(o.start_time && /^([01]\d|2[0-3]):[0-5]\d$/.test(o.start_time), 400, 'Choose a start time');
  need(o.hours != null && o.hours >= 1 && o.hours <= 24, 400, 'Hours must be between 1 and 24');
  need(o.pay != null && o.pay > 0 && o.pay <= 1000000, 400, 'Enter the pay in ₹');
  need(PAY_TYPES.includes(o.pay_type), 400, 'Choose per hour or total');
  need(o.contact_name, 400, 'Enter a contact name');
  need(o.contact_phone, 400, 'Enter a valid 10-digit mobile number');
  return o;
}

function ownPost(req) {
  const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  need(p, 404, 'Post not found');
  need(p.user_id === req.user.id, 403, 'You can only change your own posts');
  return p;
}

// ---------- auth ----------
app.post('/api/auth/register', wrap((req, res) => {
  const b = req.body || {};
  const name = str(b.name, 80);
  const phone = cleanPhone(b.phone);
  const password = String(b.password || '');
  need(name, 400, 'Enter your name');
  need(phone, 400, 'Enter a valid 10-digit mobile number');
  need(password.length >= 6, 400, 'Password must be at least 6 characters');
  need(!db.prepare('SELECT 1 FROM users WHERE phone = ?').get(phone), 409, 'This number is already registered. Log in instead.');
  const id = uuid();
  db.prepare('INSERT INTO users (id, name, phone, password_hash, city) VALUES (?,?,?,?,?)')
    .run(id, name, phone, bcrypt.hashSync(password, 10), str(b.city, 60));
  const user = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`).get(id);
  res.status(201).json({ token: sign(user), user });
}));

app.post('/api/auth/login', wrap((req, res) => {
  const b = req.body || {};
  const row = db.prepare('SELECT * FROM users WHERE phone = ?').get(cleanPhone(b.phone));
  need(row && bcrypt.compareSync(String(b.password || ''), row.password_hash), 401, 'Wrong mobile number or password');
  const { password_hash: _h, ...user } = row;
  res.json({ token: sign(user), user });
}));

app.get('/api/me', auth, (req, res) => res.json({ user: req.user }));

app.put('/api/me', auth, wrap((req, res) => {
  const name = str(req.body?.name, 80);
  need(name, 400, 'Enter your name');
  db.prepare('UPDATE users SET name = ?, city = ? WHERE id = ?').run(name, str(req.body?.city, 60), req.user.id);
  res.json({ user: db.prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`).get(req.user.id) });
}));

// ---------- posts ----------
app.get('/api/stats', (_req, res) => {
  const today = localDate();
  const open = db.prepare("SELECT date, start_time, hours, city FROM posts WHERE status = 'open' AND date >= ?").all(today)
    .filter((p) => !endedToday(p));
  res.json({ open: open.length, today: open.filter((p) => p.date === today).length, cities: new Set(open.map((p) => p.city)).size });
});

app.get('/api/posts', optionalAuth, (req, res) => {
  const { q, role, city, date, sort } = req.query;
  const today = localDate();
  const where = ["status = 'open'", 'date >= ?'];
  const args = [today];
  if (role) { where.push('role = ?'); args.push(String(role)); }
  if (city) { where.push('city = ?'); args.push(String(city)); }
  if (date === 'today') { where.push('date = ?'); args.push(today); }
  else if (date === 'tomorrow') { where.push('date = ?'); args.push(localDate(1)); }
  else if (date === 'week') { where.push('date <= ?'); args.push(localDate(6)); }
  if (q) {
    where.push("(specialty LIKE ? OR place_name LIKE ? OR area LIKE ? OR city LIKE ? OR notes LIKE ?)");
    const like = `%${String(q).slice(0, 80)}%`;
    args.push(like, like, like, like, like);
  }
  const order = sort === 'latest' ? 'created_at DESC'
    : sort === 'pay' ? "(CASE pay_type WHEN 'hour' THEN pay ELSE pay / hours END) DESC"
      : 'date ASC, start_time ASC';
  const limit = Math.min(Math.max(num(req.query.limit) || 200, 1), 200);
  const rows = db.prepare(`SELECT * FROM posts WHERE ${where.join(' AND ')} ORDER BY ${order}`).all(...args);
  res.json(rows.filter((p) => !endedToday(p)).slice(0, limit).map((p) => out(p, req.user)));
});

app.get('/api/posts/mine', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM posts WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json(rows.map((p) => out(p, req.user)));
});

app.get('/api/posts/:id', optionalAuth, wrap((req, res) => {
  const p = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
  need(p, 404, 'Post not found');
  res.json(out(p, req.user));
}));

app.post('/api/posts', auth, wrap((req, res) => {
  const o = postInput(req.body || {});
  const id = uuid();
  db.prepare(`INSERT INTO posts (id, user_id, role, specialty, place_name, city, area, date, start_time, hours, pay, pay_type,
    contact_name, contact_phone, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, req.user.id, o.role, o.specialty, o.place_name, o.city, o.area, o.date, o.start_time, o.hours, o.pay, o.pay_type,
      o.contact_name, o.contact_phone, o.notes);
  res.status(201).json(out(db.prepare('SELECT * FROM posts WHERE id = ?').get(id), req.user));
}));

app.put('/api/posts/:id', auth, wrap((req, res) => {
  const p = ownPost(req);
  const o = postInput(req.body || {});
  db.prepare(`UPDATE posts SET role=?, specialty=?, place_name=?, city=?, area=?, date=?, start_time=?, hours=?, pay=?, pay_type=?,
    contact_name=?, contact_phone=?, notes=? WHERE id = ?`)
    .run(o.role, o.specialty, o.place_name, o.city, o.area, o.date, o.start_time, o.hours, o.pay, o.pay_type,
      o.contact_name, o.contact_phone, o.notes, p.id);
  res.json(out(db.prepare('SELECT * FROM posts WHERE id = ?').get(p.id), req.user));
}));

app.patch('/api/posts/:id/status', auth, wrap((req, res) => {
  const p = ownPost(req);
  const status = req.body?.status;
  need(status === 'open' || status === 'filled', 400, 'Invalid status');
  db.prepare('UPDATE posts SET status = ? WHERE id = ?').run(status, p.id);
  res.json(out({ ...p, status }, req.user));
}));

app.delete('/api/posts/:id', auth, wrap((req, res) => {
  const p = ownPost(req);
  db.prepare('DELETE FROM posts WHERE id = ?').run(p.id);
  res.json({ ok: true });
}));

// ---------- errors ----------
app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));
app.use((err, _req, res, _next) => {
  const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Locum API on http://localhost:${PORT}`));
}
module.exports = app;
