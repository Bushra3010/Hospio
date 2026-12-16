const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hj-test-'));
process.env.JWT_SECRET = 'test-secret';
const app = require('../src/server');

let server;
let base;
before(() => new Promise((r) => { server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api`; r(); }); }));
after(() => { server.close(); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); });

async function call(method, url, body, token) {
  const res = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}
const { localDate: future } = require('../src/time');

test('full hiring, locum and marketplace flow', async () => {
  const rec = await call('POST', '/auth/register', { role: 'recruiter', name: 'HR', email: 'hr@x.test', password: 'secret1', orgName: 'City Hospital', city: 'Nashik' });
  assert.equal(rec.status, 201);
  const seek = await call('POST', '/auth/register', { role: 'seeker', name: 'Nurse', email: 'n@x.test', password: 'secret1' });
  const ven = await call('POST', '/auth/register', { role: 'vendor', name: 'V', email: 'v@x.test', password: 'secret1', orgName: 'Beds Co' });
  const R = rec.body.token; const S = seek.body.token; const V = ven.body.token;

  assert.equal((await call('POST', '/auth/register', { role: 'seeker', name: 'Dup', email: 'n@x.test', password: 'secret1' })).status, 409);
  assert.equal((await call('POST', '/auth/login', { email: 'n@x.test', password: 'wrong' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'N@x.test', password: 'secret1' })).status, 200);

  // seeker cannot post jobs
  assert.equal((await call('POST', '/jobs', { title: 'x' }, S)).status, 403);

  const job = await call('POST', '/jobs', { title: 'ICU Nurse', specialization: 'Nursing', location: 'Nashik', exp_min: 1, exp_max: 4,
    salary_min: 3, salary_max: 5, requirements: ['GNM', 'Registration'], apply_by: future(10) }, R);
  assert.equal(job.status, 201);

  const list = await call('GET', '/jobs?specialization=Nursing&experience=0-2&min_salary=4');
  assert.equal(list.body.length, 1);
  assert.equal((await call('GET', '/jobs?experience=10%2B')).body.length, 0);

  const detail = await call('GET', `/jobs/${job.body.id}`, null, S);
  assert.deepEqual(detail.body.requirements, ['GNM', 'Registration']);
  assert.equal(detail.body.application, null);

  assert.equal((await call('POST', `/jobs/${job.body.id}/save`, null, S)).body.saved, true);
  assert.equal((await call('GET', '/me/saved', null, S)).body.length, 1);

  const apply = await call('POST', `/jobs/${job.body.id}/apply`, { cover_note: 'Hi' }, S);
  assert.equal(apply.status, 201);
  assert.equal((await call('POST', `/jobs/${job.body.id}/apply`, {}, S)).status, 409);

  const apps = await call('GET', `/jobs/${job.body.id}/applications`, null, R);
  assert.equal(apps.body.length, 1);
  assert.equal((await call('PATCH', `/applications/${apps.body[0].id}`, { status: 'shortlisted' }, R)).status, 200);
  const mine = await call('GET', '/me/applications', null, S);
  assert.equal(mine.body[0].status, 'shortlisted');

  // another recruiter cannot see applicants
  const other = await call('POST', '/auth/register', { role: 'recruiter', name: 'O', email: 'o@x.test', password: 'secret1', orgName: 'Other' });
  assert.equal((await call('GET', `/jobs/${job.body.id}/applications`, null, other.body.token)).status, 403);

  // locum
  const shift = await call('POST', '/shifts', { title: 'Night ICU', specialization: 'Nursing', location: 'Nashik', date: future(2), timing: 'Night', pay: 2500, slots: 1 }, R);
  assert.equal(shift.status, 201);
  const book = await call('POST', `/shifts/${shift.body.id}/book`, { note: 'available' }, S);
  assert.equal(book.status, 201);
  assert.equal((await call('PATCH', `/bookings/${book.body.id}`, { status: 'confirmed' }, R)).status, 200);
  assert.equal((await call('GET', '/shifts?open_only=1')).body.length, 0);
  assert.equal((await call('GET', `/shifts/${shift.body.id}`)).body.open_slots, 0);

  // marketplace
  const listing = await call('POST', '/listings', { category: 'furniture', service_type: 'Hospital beds', listing_type: 'Product',
    title: 'Fowler bed', location: 'Nashik', price: 30000, price_unit: 'per bed' }, V);
  assert.equal(listing.status, 201);
  assert.equal((await call('POST', '/listings', { category: 'furniture', service_type: 'Fire NOC', listing_type: 'Product', title: 'x', location: 'y' }, V)).status, 400);
  assert.equal((await call('GET', '/listings?category=furniture&max_budget=40000')).body.length, 1);
  assert.equal((await call('GET', '/listings?verified=1')).body.length, 0);
  assert.equal((await call('POST', `/listings/${listing.body.id}/enquire`, { message: 'Need 10 beds' }, R)).status, 201);
  assert.equal((await call('GET', '/vendor/enquiries', null, V)).body.length, 1);
  const cats = await call('GET', '/marketplace/categories');
  assert.equal(cats.body.find((c) => c.key === 'furniture').count, 1);

  const stats = await call('GET', '/stats');
  assert.equal(stats.body.liveJobs, 1);
  assert.equal(stats.body.verifiedHospitals, 0);
});
