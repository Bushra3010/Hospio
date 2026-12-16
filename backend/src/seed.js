// Seeds demo data. Run: npm run seed   (add --reset to wipe first)
// Demo logins (all passwords: demo1234, admin: admin1234):
//   seeker@hospiojob.test     job seeker
//   hospital@hospiojob.test   hospital recruiter (Shiv Multispeciality Hospital)
//   vendor@hospiojob.test     marketplace vendor
//   admin@hospiojob.test      admin (verifies hospitals and vendors)
const { localDate } = require('./time');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('./db');

const uuid = () => crypto.randomUUID();
const day = localDate;
const ago = (days) => new Date(Date.now() - days * 86400000).toISOString().replace('T', ' ').slice(0, 19);

if (process.argv.includes('--reset')) {
  db.exec(`DELETE FROM enquiries; DELETE FROM listings; DELETE FROM shift_bookings; DELETE FROM shifts;
    DELETE FROM saved_jobs; DELETE FROM applications; DELETE FROM jobs; DELETE FROM organizations;
    DELETE FROM seeker_profiles; DELETE FROM users;`);
}

if (db.prepare('SELECT COUNT(*) n FROM users').get().n > 0) {
  console.log('Database already has data. Use `npm run seed -- --reset` to start over.');
  process.exit(0);
}

const addUser = (role, name, email, phone, password) => {
  const id = uuid();
  db.prepare('INSERT INTO users (id, role, name, email, phone, password_hash) VALUES (?,?,?,?,?,?)')
    .run(id, role, name, email, phone, bcrypt.hashSync(password, 10));
  return id;
};
const addOrg = (ownerId, type, name, city, about, verified) => {
  const id = uuid();
  db.prepare('INSERT INTO organizations (id, owner_id, type, name, city, about, verified) VALUES (?,?,?,?,?,?,?)')
    .run(id, ownerId, type, name, city, about, verified ? 1 : 0);
  return id;
};

const tx = db.transaction(() => {
  addUser('admin', 'Hospiojob Admin', 'admin@hospiojob.test', null, 'admin1234');

  const seeker = addUser('seeker', 'Priya Patil', 'seeker@hospiojob.test', '9876500001', 'demo1234');
  db.prepare(`INSERT INTO seeker_profiles (user_id, headline, specialization, qualification, experience_years, city, skills, about)
    VALUES (?,?,?,?,?,?,?,?)`).run(seeker, 'ICU Staff Nurse', 'Nursing', 'B.Sc Nursing', 4, 'Nashik',
    'ICU monitoring, ventilator care, IV cannulation, BLS/ACLS',
    'Registered nurse with 4 years of ICU experience in multispeciality hospitals.');

  const rec1 = addUser('recruiter', 'Dr. Amit Kulkarni', 'hospital@hospiojob.test', '9876500002', 'demo1234');
  const h1 = addOrg(rec1, 'hospital', 'Shiv Multispeciality Hospital & Critical Care', 'Nashik',
    '150-bed NABH-accredited multispeciality hospital with a 24x7 critical care unit.', true);
  const rec2 = addUser('recruiter', 'Sneha Joshi', 'hr@sahyadri.test', '9876500003', 'demo1234');
  const h2 = addOrg(rec2, 'hospital', 'Sahyadri Care Hospital', 'Pune',
    'Tertiary care hospital known for cardiology and orthopaedics.', true);
  const rec3 = addUser('recruiter', 'Rahul Deshmukh', 'admin@lifeline.test', '9876500004', 'demo1234');
  const h3 = addOrg(rec3, 'hospital', 'Lifeline Children\'s Clinic', 'Mumbai', 'Paediatric clinic and day-care centre.', false);

  const vendor = addUser('vendor', 'Kiran Medisupply', 'vendor@hospiojob.test', '9876500005', 'demo1234');
  const v1 = addOrg(vendor, 'vendor', 'MediSupply Solutions', 'Nashik', 'Hospital furniture, beds and turnkey ICU setups.', true);
  const vendor2 = addUser('vendor', 'Anjali Rao', 'nabh@qualityfirst.test', '9876500006', 'demo1234');
  const v2 = addOrg(vendor2, 'vendor', 'QualityFirst NABH Consultants', 'Pune', 'NABH and NABL accreditation consulting since 2012.', false);

  const job = db.prepare(`INSERT INTO jobs (id, org_id, title, specialization, location, exp_min, exp_max, salary_min, salary_max, openings,
    job_type, description, requirements, benefits, apply_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const jobs = [
    [h1, 'Staff Nurse – ICU', 'Nursing', 'Nashik', 1, 5, 3.0, 4.8, 6, 'Full-time',
      'We are looking for dedicated Staff Nurses for our 20-bed ICU. You will monitor critical patients, administer medications and assist doctors during emergencies.',
      'GNM or B.Sc Nursing\nValid Nursing Council registration\nICU patient monitoring\nAbility to work rotational shifts',
      'PF and ESIC\nPaid leave\nFree meals on duty\nTraining and growth', day(30), ago(2)],
    [h1, 'Consultant Cardiologist', 'Cardiology', 'Nashik', 5, 15, 24, 40, 1, 'Full-time',
      'Lead our cardiology OPD and cath lab. Handle interventional procedures and on-call emergencies.',
      'DM Cardiology\nMinimum 5 years post-DM experience\nInterventional experience preferred',
      'Fee-for-service plus fixed retainer\nAccommodation support', day(45), ago(5)],
    [h1, 'Pharmacist', 'Pharmacy', 'Nashik', 0, 3, 2.4, 3.6, 2, 'Full-time',
      'Manage in-patient pharmacy dispensing, stock and documentation.',
      'B.Pharm / D.Pharm\nRegistered with State Pharmacy Council', 'PF\nPaid leave', day(20), ago(1)],
    [h2, 'Orthopaedic Surgeon', 'Orthopedics', 'Pune', 3, 10, 18, 30, 1, 'Full-time',
      'Join our orthopaedics department handling trauma, joint replacement and sports injuries.',
      'MS / DNB Orthopaedics\nJoint replacement experience', 'Relocation support\nCME sponsorship', day(40), ago(3)],
    [h2, 'Radiology Technician', 'Radiology', 'Pune', 1, 4, 2.8, 4.2, 3, 'Full-time',
      'Operate CT, MRI and X-ray equipment and maintain imaging records.',
      'B.Sc Radiology / DMRIT\nCT & MRI experience', 'PF\nShift allowance', day(25), ago(6)],
    [h2, 'Physiotherapist', 'Physiotherapy', 'Pune', 0, 2, 2.4, 3.6, 2, 'Part-time',
      'Provide in-patient and OPD physiotherapy for post-surgical and neuro patients.',
      'BPT / MPT\nRegistered physiotherapist', 'Flexible hours', day(30), ago(8)],
    [h3, 'Paediatrician', 'Pediatrics', 'Mumbai', 2, 8, 15, 22, 1, 'Contract',
      'OPD and day-care paediatric consultations.', 'MD / DNB Paediatrics', 'Flexible timings', day(35), ago(4)],
    [h1, 'Lab Technician', 'Pathology & Laboratory', 'Nashik', 0, 3, 2.0, 3.0, 2, 'Full-time',
      'Sample collection and processing in our NABL lab.', 'DMLT / B.Sc MLT', 'PF\nPaid leave', day(28), ago(9)],
  ];
  const jobIds = jobs.map((j) => { const id = uuid(); job.run(id, ...j); return id; });

  db.prepare("INSERT INTO applications (id, job_id, user_id, cover_note, status) VALUES (?,?,?,?,?)")
    .run(uuid(), jobIds[4], seeker, 'I am interested in this position.', 'shortlisted');
  db.prepare('INSERT INTO saved_jobs (user_id, job_id) VALUES (?,?)').run(seeker, jobIds[0]);

  const shift = db.prepare(`INSERT INTO shifts (id, org_id, title, specialization, location, date, timing, start_time, end_time, pay, slots, description)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  [
    [h1, 'Night duty – ICU Nurse', 'Nursing', 'Nashik', day(2), 'Night', '20:00', '08:00', 2500, 2, 'Cover a night shift in the medical ICU.'],
    [h1, 'Casualty Medical Officer', 'Emergency Medicine', 'Nashik', day(3), 'Evening', '14:00', '22:00', 4000, 1, 'MBBS doctor to cover casualty.'],
    [h2, 'Anaesthetist – OT list', 'Anesthesiology', 'Pune', day(5), 'Morning', '08:00', '14:00', 12000, 1, 'Elective orthopaedic OT list.'],
    [h2, 'Physiotherapist – weekend OPD', 'Physiotherapy', 'Pune', day(6), 'Morning', '09:00', '13:00', 1800, 2, 'Weekend OPD cover.'],
    [h3, 'Paediatric OPD cover', 'Pediatrics', 'Mumbai', day(4), 'Afternoon', '12:00', '18:00', 6000, 1, 'Cover the afternoon OPD.'],
  ].forEach((s) => shift.run(uuid(), ...s));

  const listing = db.prepare(`INSERT INTO listings (id, org_id, category, service_type, listing_type, title, location, price, price_unit, availability, description, views)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`);
  [
    [v1, 'furniture', 'Hospital beds', 'Product', 'Fowler Hospital Bed (ABS panels)', 'Nashik', 35000, 'per bed', 'Available',
      'Manual 3-function Fowler bed with ABS head and foot panels, side rails and castors. Bulk discounts available.', 42],
    [v1, 'furniture', 'Equipment', 'Service', 'Hospital Medical Equipment & Supplies', 'Nashik', 15000, 'per project', 'Available',
      'Supply and installation of general ward equipment: IV stands, bedside lockers, overbed tables and more.', 18],
    [v1, 'setup', 'ICU setup', 'Turnkey project', 'Turnkey 10-bed ICU Setup', 'Nashik', 4500000, 'per project', 'On request',
      'Design, medical gas pipeline, ICU beds, monitors and ventilators: delivered as one turnkey project.', 31],
    [v2, 'nabh', 'NABH entry-level', 'Consultation', 'NABH Entry-Level Certification Support', 'Pune', 75000, 'per hospital', 'Available',
      'Gap analysis, SOP documentation, staff training and mock assessment for NABH entry-level.', 25],
    [v2, 'licensing', 'Fire NOC', 'Service', 'Fire NOC for Hospitals & Clinics', 'Pune', 20000, 'per application', 'Limited availability',
      'End-to-end Fire NOC application and liaison with the fire department.', 9],
    [v2, 'property', 'Clinic space', 'Rent', 'Ground-floor clinic space, 800 sq ft', 'Pune', 45000, 'per month', 'Available',
      'Main-road clinic space with waiting area, 2 consultation rooms and parking.', 14],
  ].forEach((l) => listing.run(uuid(), ...l));
});
tx();
console.log('Seeded demo data. Logins: seeker@ / hospital@ / vendor@hospiojob.test (demo1234), admin@hospiojob.test (admin1234)');
