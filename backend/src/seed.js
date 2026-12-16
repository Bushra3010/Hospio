// Seeds demo data (the same records as mobile/src/lib/mock/seed.ts). Run: npm run seed   (add --reset to wipe first)
// Demo logins (password demo1234):
//   9876500001  Rahul Deshmukh, posts locum requirements
//   9876500002  Dr. Priya Patil, looks for locum work
const { localDate } = require('./time');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('./db');

const uuid = () => crypto.randomUUID();
const ago = (hours) => new Date(Date.now() - hours * 3600e3).toISOString().replace('T', ' ').slice(0, 19);

if (process.argv.includes('--reset')) db.exec('DELETE FROM posts; DELETE FROM users;');

if (db.prepare('SELECT COUNT(*) n FROM users').get().n > 0) {
  console.log('Database already has data. Use `npm run seed -- --reset` to start over.');
  process.exit(0);
}

const tx = db.transaction(() => {
  const hash = bcrypt.hashSync('demo1234', 10);
  const user = db.prepare('INSERT INTO users (id, name, phone, password_hash, city, created_at) VALUES (?,?,?,?,?,?)');
  const rahul = uuid(); const priya = uuid(); const sneha = uuid();
  user.run(rahul, 'Rahul Deshmukh', '9876500001', hash, 'Nashik', ago(400));
  user.run(priya, 'Dr. Priya Patil', '9876500002', hash, 'Pune', ago(300));
  user.run(sneha, 'Sneha Kulkarni', '9876500003', hash, 'Mumbai', ago(200));

  const post = db.prepare(`INSERT INTO posts (id, user_id, role, specialty, place_name, city, area, date, start_time, hours, pay, pay_type,
    contact_name, contact_phone, notes, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  // [owner, role, specialty, place, city, area, day offset, start, hours, pay, pay type, contact, phone, notes, status, hours ago]
  [
    [rahul, 'doctor', 'MBBS – casualty duty', 'Shiv Multispeciality Hospital', 'Nashik', 'College Road', 0, '20:00', 4, 600, 'hour',
      'Rahul (Admin)', '9876500001', 'Casualty cover for tonight. Registration certificate required.', 'open', 1],
    [sneha, 'nurse', 'ICU nurse (GNM / B.Sc)', 'Lifeline Hospital', 'Mumbai', 'Andheri East', 0, '08:00', 8, 1800, 'total',
      'Sneha Kulkarni', '9876500003', 'Day shift in ICU, 6 beds.', 'open', 3],
    [rahul, 'attendant', 'Elderly patient care', 'Home visit', 'Nashik', 'Gangapur Road', 1, '10:00', 2, 250, 'hour',
      'Rahul Deshmukh', '9876500001', 'Help for a post-surgery patient, 2 hours in the morning.', 'open', 5],
    [sneha, 'physio', 'Knee rehab session', 'Home visit', 'Thane', 'Ghodbunder Road', 1, '17:30', 1, 800, 'total',
      'Sneha Kulkarni', '9876500003', null, 'open', 8],
    [rahul, 'doctor', 'Anaesthetist for planned surgery', 'Sai Nursing Home', 'Nashik', 'Panchavati', 2, '09:00', 3, 5000, 'total',
      'Dr. Joshi', '9876500001', 'Laparoscopic cholecystectomy, OT ready from 9 AM.', 'open', 10],
    [sneha, 'labtech', 'Sample collection', 'CarePlus Diagnostics', 'Pune', 'Kothrud', 2, '07:00', 4, 300, 'hour',
      'Front desk', '9876500003', null, 'open', 12],
    [rahul, 'nurse', 'Night duty, general ward', 'City Care Hospital', 'Pune', 'Shivajinagar', 3, '21:00', 12, 2200, 'total',
      'Nursing superintendent', '9876500001', null, 'open', 20],
    [sneha, 'pharmacist', 'Pharmacy counter cover', 'Apollo Medical', 'Mumbai', 'Dadar West', 3, '14:00', 6, 200, 'hour',
      'Store manager', '9876500003', null, 'open', 22],
    [rahul, 'dentist', 'Clinic cover (BDS)', 'Smile Dental Clinic', 'Nagpur', 'Dharampeth', 4, '11:00', 4, 3000, 'total',
      'Dr. Mehta', '9876500001', null, 'open', 26],
    [sneha, 'doctor', 'Pediatrician on call', 'Little Stars Clinic', 'Thane', 'Naupada', 5, '18:00', 2, 1000, 'hour',
      'Sneha Kulkarni', '9876500003', null, 'open', 30],
    [rahul, 'nurse', 'Dressing at home', 'Home visit', 'Nashik', 'Indira Nagar', 0, '16:00', 1, 400, 'total',
      'Rahul Deshmukh', '9876500001', null, 'filled', 30],
  ].forEach(([owner, role, specialty, place, city, area, dayOff, start, hours, pay, payType, contact, phone, notes, status, hoursAgo]) =>
    post.run(uuid(), owner, role, specialty, place, city, area, localDate(dayOff), start, hours, pay, payType, contact, phone, notes, status, ago(hoursAgo)));
});
tx();
console.log('Seeded demo data. Logins: 9876500001 / 9876500002 (password demo1234)');
