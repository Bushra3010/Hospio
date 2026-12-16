const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'hj-test-'));
process.env.JWT_SECRET = 'test-secret';
const app = require('../src/server');
const { localDate } = require('../src/time');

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

const post = {
  role: 'nurse', specialty: 'ICU', place_name: 'City Hospital', city: 'Nashik', area: 'College Road',
  date: localDate(1), start_time: '20:00', hours: 4, pay: 500, pay_type: 'hour',
  contact_name: 'Admin', contact_phone: '+91 98765 43210',
};

test('post a locum requirement, find it, call details, close it', async () => {
  const poster = await call('POST', '/auth/register', { name: 'Poster', phone: '9876543210', password: 'secret1' });
  assert.equal(poster.status, 201);
  const dup = await call('POST', '/auth/register', { name: 'Again', phone: '09876543210', password: 'secret1' });
  assert.equal(dup.status, 409, 'same number in another format is still a duplicate');
  const doc = await call('POST', '/auth/register', { name: 'Doctor', phone: '9123456789', password: 'secret1' });

  assert.equal((await call('POST', '/posts', post)).status, 401, 'posting needs an account');
  assert.equal((await call('POST', '/posts', { ...post, date: localDate(-1) }, poster.body.token)).status, 400, 'no past dates');
  assert.equal((await call('POST', '/posts', { ...post, contact_phone: '12345' }, poster.body.token)).status, 400, 'bad phone');

  const created = await call('POST', '/posts', post, poster.body.token);
  assert.equal(created.status, 201);
  assert.equal(created.body.contact_phone, '9876543210', 'phone is stored as 10 digits');
  assert.equal(created.body.is_owner, true);

  // Anyone can browse and see the number, without logging in.
  const list = await call('GET', '/posts?role=nurse&city=Nashik&date=tomorrow');
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].is_owner, false);
  const one = await call('GET', `/posts/${created.body.id}`);
  assert.equal(one.body.contact_phone, '9876543210');

  // Only the owner can change it.
  assert.equal((await call('PATCH', `/posts/${created.body.id}/status`, { status: 'filled' }, doc.body.token)).status, 403);
  const edited = await call('PUT', `/posts/${created.body.id}`, { ...post, pay: 650 }, poster.body.token);
  assert.equal(edited.body.pay, 650);
  const filled = await call('PATCH', `/posts/${created.body.id}/status`, { status: 'filled' }, poster.body.token);
  assert.equal(filled.body.status, 'filled');
  assert.equal((await call('GET', '/posts')).body.length, 0, 'filled posts leave the public list');

  const mine = await call('GET', '/posts/mine', null, poster.body.token);
  assert.equal(mine.body.length, 1);
  assert.equal((await call('DELETE', `/posts/${created.body.id}`, null, poster.body.token)).status, 200);

  const login = await call('POST', '/auth/login', { phone: '98765 43210', password: 'secret1' });
  assert.equal(login.status, 200);
  assert.equal((await call('POST', '/auth/login', { phone: '9876543210', password: 'nope' })).status, 401);
});
