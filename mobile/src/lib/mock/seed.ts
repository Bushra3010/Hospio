// Dummy data for demo mode: the same records as backend/src/seed.js, held on the device.
export const SPECIALIZATIONS = [
  'Cardiology', 'Nursing', 'Pediatrics', 'Radiology', 'Physiotherapy',
  'Pathology & Laboratory', 'Pharmacy', 'Orthopedics', 'General Medicine',
  'Emergency Medicine', 'Oncology', 'Gynecology', 'Anesthesiology',
  'Hospital Administration', 'Critical Care',
];
export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Locum'];
export const SHIFT_TIMINGS = ['Morning', 'Afternoon', 'Evening', 'Night'];
export const CITIES = [
  'Mumbai', 'Pune', 'Nashik', 'Nagpur', 'Aurangabad', 'Thane', 'Navi Mumbai',
  'Kolhapur', 'Solapur', 'Amravati', 'Jalgaon', 'Ahmednagar',
];
export const MARKETPLACE_CATEGORIES = [
  { key: 'licensing', name: 'Hospital License & Registration Services',
    serviceTypes: ['Hospital registration', 'Clinic registration', 'Fire NOC',
      'Biomedical waste authorization', 'PCPNDT / MTP registration', 'Pollution & AERB clearances'] },
  { key: 'furniture', name: 'Hospital Furniture & Equipment',
    serviceTypes: ['Hospital beds', 'ICU beds', 'Furniture', 'Medical supplies', 'Equipment'] },
  { key: 'setup', name: 'ICU, OT & Cath Lab Setup Vendors',
    serviceTypes: ['ICU setup', 'Modular OT', 'Cath lab setup', 'HVAC & medical gas', 'Turnkey hospital project'] },
  { key: 'equipment', name: 'Medical Equipment Vendors',
    serviceTypes: ['Diagnostic imaging', 'Patient monitors', 'Laboratory analysers', 'Surgical equipment', 'Dental & ophthalmic'] },
  { key: 'nabh', name: 'NABH & NABL Consultants',
    serviceTypes: ['NABH entry-level', 'NABH full accreditation', 'NABL lab accreditation',
      'Internal audit & gap analysis', 'Documentation & training'] },
  { key: 'property', name: 'Hospital / Clinic on Rent or Lease',
    serviceTypes: ['Clinic space', 'Nursing home building', 'Hospital building',
      'Diagnostic centre space', 'Operational hospital on lease'] },
];
export const LISTING_TYPES = ['Service', 'Product', 'Turnkey project', 'Consultation', 'Rent', 'Lease'];
export const AVAILABILITY = ['Available', 'Limited availability', 'On request'];
export const APPLICATION_STATUSES = ['applied', 'reviewed', 'shortlisted', 'rejected', 'hired'];

export interface DbUser { id: string; role: string; name: string; email: string; phone: string | null; password: string; language: string; created_at: string }
export interface DbProfile { user_id: string; headline: string | null; specialization: string | null; qualification: string | null;
  experience_years: number; city: string | null; skills: string | null; about: string | null; resume_name: string | null }
export interface DbOrg { id: string; owner_id: string; type: 'hospital' | 'vendor'; name: string; city: string | null; address: string | null;
  about: string | null; website: string | null; verified: number; created_at: string }
export interface DbJob { id: string; org_id: string; title: string; specialization: string; location: string; exp_min: number; exp_max: number;
  salary_min: number | null; salary_max: number | null; openings: number; job_type: string; description: string | null;
  requirements: string | null; benefits: string | null; apply_by: string | null; status: 'open' | 'closed'; created_at: string }
export interface DbApplication { id: string; job_id: string; user_id: string; cover_note: string | null; status: string; created_at: string; updated_at: string }
export interface DbSaved { user_id: string; job_id: string; created_at: string }
export interface DbShift { id: string; org_id: string; title: string; specialization: string; location: string; date: string; timing: string;
  start_time: string | null; end_time: string | null; pay: number; slots: number; description: string | null; status: 'open' | 'closed'; created_at: string }
export interface DbBooking { id: string; shift_id: string; user_id: string; note: string | null; status: string; created_at: string }
export interface DbListing { id: string; org_id: string; category: string; service_type: string; listing_type: string; title: string; location: string;
  price: number | null; price_unit: string | null; availability: string; description: string | null; views: number; status: 'active' | 'closed'; created_at: string }
export interface DbEnquiry { id: string; listing_id: string; user_id: string; phone: string | null; message: string; created_at: string }

export interface DemoDb {
  version: number;
  users: DbUser[]; profiles: DbProfile[]; orgs: DbOrg[]; jobs: DbJob[]; applications: DbApplication[]; saved: DbSaved[];
  shifts: DbShift[]; bookings: DbBooking[]; listings: DbListing[]; enquiries: DbEnquiry[];
}

export const DB_VERSION = 3;

const pad = (n: number) => String(n).padStart(2, '0');
export function localDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
// Same format the backend's SQLite used: UTC "YYYY-MM-DD HH:MM:SS".
export const stamp = (msAgo = 0) => new Date(Date.now() - msAgo).toISOString().replace('T', ' ').slice(0, 19);
const ago = (days: number) => stamp(days * 86400000);

// The accounts the login screen offers as one-tap demo logins.
export const DEMO_ACCOUNTS = [
  { role: 'seeker', label: 'Job seeker', name: 'Priya Patil', email: 'seeker@hospiojob.test', password: 'demo1234', icon: 'person-outline' },
  { role: 'recruiter', label: 'Hospital', name: 'Shiv Multispeciality Hospital', email: 'hospital@hospiojob.test', password: 'demo1234', icon: 'business-outline' },
  { role: 'vendor', label: 'Vendor', name: 'MediSupply Solutions', email: 'vendor@hospiojob.test', password: 'demo1234', icon: 'storefront-outline' },
  { role: 'admin', label: 'Admin', name: 'Hospiojob Admin', email: 'admin@hospiojob.test', password: 'admin1234', icon: 'shield-checkmark-outline' },
] as const;

export function seedDb(): DemoDb {
  const user = (id: string, role: string, name: string, email: string, phone: string | null, password: string): DbUser =>
    ({ id, role, name, email, phone, password, language: 'en', created_at: ago(30) });
  const org = (id: string, owner_id: string, type: 'hospital' | 'vendor', name: string, city: string, about: string, verified: boolean): DbOrg =>
    ({ id, owner_id, type, name, city, address: null, about, website: null, verified: verified ? 1 : 0, created_at: ago(30) });

  const users = [
    user('u-admin', 'admin', 'Hospiojob Admin', 'admin@hospiojob.test', null, 'admin1234'),
    user('u-seeker', 'seeker', 'Priya Patil', 'seeker@hospiojob.test', '9876500001', 'demo1234'),
    user('u-rec1', 'recruiter', 'Dr. Amit Kulkarni', 'hospital@hospiojob.test', '9876500002', 'demo1234'),
    user('u-rec2', 'recruiter', 'Sneha Joshi', 'hr@sahyadri.test', '9876500003', 'demo1234'),
    user('u-rec3', 'recruiter', 'Rahul Deshmukh', 'admin@lifeline.test', '9876500004', 'demo1234'),
    user('u-vendor', 'vendor', 'Kiran Medisupply', 'vendor@hospiojob.test', '9876500005', 'demo1234'),
    user('u-vendor2', 'vendor', 'Anjali Rao', 'nabh@qualityfirst.test', '9876500006', 'demo1234'),
    user('u-seeker2', 'seeker', 'Rohan Shinde', 'rohan@example.test', '9876500007', 'demo1234'),
    user('u-seeker3', 'seeker', 'Dr. Meera Iyer', 'meera@example.test', '9876500008', 'demo1234'),
    user('u-seeker4', 'seeker', 'Sana Shaikh', 'sana@example.test', '9876500009', 'demo1234'),
  ];
  const profiles: DbProfile[] = [{
    user_id: 'u-seeker', headline: 'ICU Staff Nurse', specialization: 'Nursing', qualification: 'B.Sc Nursing', experience_years: 4,
    city: 'Nashik', skills: 'ICU monitoring, ventilator care, IV cannulation, BLS/ACLS',
    about: 'Registered nurse with 4 years of ICU experience in multispeciality hospitals.', resume_name: 'Priya_Patil_Resume.pdf',
  }, {
    user_id: 'u-seeker2', headline: 'Critical Care Nurse', specialization: 'Nursing', qualification: 'GNM', experience_years: 3,
    city: 'Nashik', skills: 'Ventilator care, ABG sampling, central line care', resume_name: null,
    about: 'GNM nurse with 3 years in a cardiac ICU. Comfortable with rotational night shifts.',
  }, {
    user_id: 'u-seeker3', headline: 'Interventional Cardiologist', specialization: 'Cardiology', qualification: 'MD, DM Cardiology',
    experience_years: 8, city: 'Pune', skills: 'Angioplasty, TMT, echocardiography, cath lab', resume_name: null,
    about: 'DM Cardiology with 8 years of practice and over 1,500 PCIs.',
  }, {
    user_id: 'u-seeker4', headline: 'Hospital Pharmacist', specialization: 'Pharmacy', qualification: 'B.Pharm', experience_years: 1,
    city: 'Nashik', skills: 'Dispensing, inventory, HIS software', resume_name: null,
    about: 'B.Pharm graduate with a year of in-patient pharmacy experience.',
  }];
  const orgs = [
    org('o-h1', 'u-rec1', 'hospital', 'Shiv Multispeciality Hospital & Critical Care', 'Nashik',
      '150-bed NABH-accredited multispeciality hospital with a 24x7 critical care unit.', true),
    org('o-h2', 'u-rec2', 'hospital', 'Sahyadri Care Hospital', 'Pune', 'Tertiary care hospital known for cardiology and orthopaedics.', true),
    org('o-h3', 'u-rec3', 'hospital', "Lifeline Children's Clinic", 'Mumbai', 'Paediatric clinic and day-care centre.', false),
    org('o-v1', 'u-vendor', 'vendor', 'MediSupply Solutions', 'Nashik', 'Hospital furniture, beds and turnkey ICU setups.', true),
    org('o-v2', 'u-vendor2', 'vendor', 'QualityFirst NABH Consultants', 'Pune', 'NABH and NABL accreditation consulting since 2012.', false),
  ];

  type J = [string, string, string, string, number, number, number, number, number, string, string, string, string, number, number];
  const jobRows: J[] = [
    ['o-h1', 'Staff Nurse – ICU', 'Nursing', 'Nashik', 1, 5, 3.0, 4.8, 6, 'Full-time',
      'We are looking for dedicated Staff Nurses for our 20-bed ICU. You will monitor critical patients, administer medications and assist doctors during emergencies.',
      'GNM or B.Sc Nursing\nValid Nursing Council registration\nICU patient monitoring\nAbility to work rotational shifts',
      'PF and ESIC\nPaid leave\nFree meals on duty\nTraining and growth', 30, 2],
    ['o-h1', 'Consultant Cardiologist', 'Cardiology', 'Nashik', 5, 15, 24, 40, 1, 'Full-time',
      'Lead our cardiology OPD and cath lab. Handle interventional procedures and on-call emergencies.',
      'DM Cardiology\nMinimum 5 years post-DM experience\nInterventional experience preferred',
      'Fee-for-service plus fixed retainer\nAccommodation support', 45, 5],
    ['o-h1', 'Pharmacist', 'Pharmacy', 'Nashik', 0, 3, 2.4, 3.6, 2, 'Full-time',
      'Manage in-patient pharmacy dispensing, stock and documentation.',
      'B.Pharm / D.Pharm\nRegistered with State Pharmacy Council', 'PF\nPaid leave', 20, 1],
    ['o-h2', 'Orthopaedic Surgeon', 'Orthopedics', 'Pune', 3, 10, 18, 30, 1, 'Full-time',
      'Join our orthopaedics department handling trauma, joint replacement and sports injuries.',
      'MS / DNB Orthopaedics\nJoint replacement experience', 'Relocation support\nCME sponsorship', 40, 3],
    ['o-h2', 'Radiology Technician', 'Radiology', 'Pune', 1, 4, 2.8, 4.2, 3, 'Full-time',
      'Operate CT, MRI and X-ray equipment and maintain imaging records.',
      'B.Sc Radiology / DMRIT\nCT & MRI experience', 'PF\nShift allowance', 25, 6],
    ['o-h2', 'Physiotherapist', 'Physiotherapy', 'Pune', 0, 2, 2.4, 3.6, 2, 'Part-time',
      'Provide in-patient and OPD physiotherapy for post-surgical and neuro patients.',
      'BPT / MPT\nRegistered physiotherapist', 'Flexible hours', 30, 8],
    ['o-h3', 'Paediatrician', 'Pediatrics', 'Mumbai', 2, 8, 15, 22, 1, 'Contract',
      'OPD and day-care paediatric consultations.', 'MD / DNB Paediatrics', 'Flexible timings', 35, 4],
    ['o-h1', 'Lab Technician', 'Pathology & Laboratory', 'Nashik', 0, 3, 2.0, 3.0, 2, 'Full-time',
      'Sample collection and processing in our NABL lab.', 'DMLT / B.Sc MLT', 'PF\nPaid leave', 28, 9],
  ];
  const jobs: DbJob[] = jobRows.map((j, i) => ({
    id: `job-${i + 1}`, org_id: j[0], title: j[1], specialization: j[2], location: j[3], exp_min: j[4], exp_max: j[5],
    salary_min: j[6], salary_max: j[7], openings: j[8], job_type: j[9], description: j[10], requirements: j[11], benefits: j[12],
    apply_by: localDate(j[13]), status: 'open', created_at: ago(j[14]),
  }));

  const applications: DbApplication[] = [
    { id: 'app-1', job_id: 'job-5', user_id: 'u-seeker', cover_note: 'I am interested in this position.', status: 'shortlisted', created_at: ago(5), updated_at: ago(4) },
    { id: 'app-2', job_id: 'job-1', user_id: 'u-seeker2', cover_note: 'I have 3 years of cardiac ICU experience and can join within 2 weeks.',
      status: 'applied', created_at: ago(1), updated_at: ago(1) },
    { id: 'app-3', job_id: 'job-2', user_id: 'u-seeker3', cover_note: 'Looking to relocate to Nashik. Happy to set up the cath lab programme.',
      status: 'reviewed', created_at: ago(3), updated_at: ago(2) },
    { id: 'app-4', job_id: 'job-3', user_id: 'u-seeker4', cover_note: 'Available immediately.', status: 'applied', created_at: ago(0.2), updated_at: ago(0.2) },
  ];
  const saved: DbSaved[] = [{ user_id: 'u-seeker', job_id: 'job-1', created_at: ago(1) }];

  type S = [string, string, string, string, number, string, string, string, number, number, string];
  const shiftRows: S[] = [
    ['o-h1', 'Night duty – ICU Nurse', 'Nursing', 'Nashik', 2, 'Night', '20:00', '08:00', 2500, 2, 'Cover a night shift in the medical ICU.'],
    ['o-h1', 'Casualty Medical Officer', 'Emergency Medicine', 'Nashik', 3, 'Evening', '14:00', '22:00', 4000, 1, 'MBBS doctor to cover casualty.'],
    ['o-h2', 'Anaesthetist – OT list', 'Anesthesiology', 'Pune', 5, 'Morning', '08:00', '14:00', 12000, 1, 'Elective orthopaedic OT list.'],
    ['o-h2', 'Physiotherapist – weekend OPD', 'Physiotherapy', 'Pune', 6, 'Morning', '09:00', '13:00', 1800, 2, 'Weekend OPD cover.'],
    ['o-h3', 'Paediatric OPD cover', 'Pediatrics', 'Mumbai', 4, 'Afternoon', '12:00', '18:00', 6000, 1, 'Cover the afternoon OPD.'],
  ];
  const shifts: DbShift[] = shiftRows.map((s, i) => ({
    id: `shift-${i + 1}`, org_id: s[0], title: s[1], specialization: s[2], location: s[3], date: localDate(s[4]), timing: s[5],
    start_time: s[6], end_time: s[7], pay: s[8], slots: s[9], description: s[10], status: 'open', created_at: ago(1),
  }));

  type L = [string, string, string, string, string, string, number, string, string, string, number];
  const listingRows: L[] = [
    ['o-v1', 'furniture', 'Hospital beds', 'Product', 'Fowler Hospital Bed (ABS panels)', 'Nashik', 35000, 'per bed', 'Available',
      'Manual 3-function Fowler bed with ABS head and foot panels, side rails and castors. Bulk discounts available.', 42],
    ['o-v1', 'furniture', 'Equipment', 'Service', 'Hospital Medical Equipment & Supplies', 'Nashik', 15000, 'per project', 'Available',
      'Supply and installation of general ward equipment: IV stands, bedside lockers, overbed tables and more.', 18],
    ['o-v1', 'setup', 'ICU setup', 'Turnkey project', 'Turnkey 10-bed ICU Setup', 'Nashik', 4500000, 'per project', 'On request',
      'Design, medical gas pipeline, ICU beds, monitors and ventilators: delivered as one turnkey project.', 31],
    ['o-v2', 'nabh', 'NABH entry-level', 'Consultation', 'NABH Entry-Level Certification Support', 'Pune', 75000, 'per hospital', 'Available',
      'Gap analysis, SOP documentation, staff training and mock assessment for NABH entry-level.', 25],
    ['o-v2', 'licensing', 'Fire NOC', 'Service', 'Fire NOC for Hospitals & Clinics', 'Pune', 20000, 'per application', 'Limited availability',
      'End-to-end Fire NOC application and liaison with the fire department.', 9],
    ['o-v2', 'property', 'Clinic space', 'Rent', 'Ground-floor clinic space, 800 sq ft', 'Pune', 45000, 'per month', 'Available',
      'Main-road clinic space with waiting area, 2 consultation rooms and parking.', 14],
  ];
  const listings: DbListing[] = listingRows.map((l, i) => ({
    id: `listing-${i + 1}`, org_id: l[0], category: l[1], service_type: l[2], listing_type: l[3], title: l[4], location: l[5],
    price: l[6], price_unit: l[7], availability: l[8], description: l[9], views: l[10], status: 'active', created_at: ago(7 - i),
  }));
  const enquiries: DbEnquiry[] = [
    { id: 'enq-1', listing_id: 'listing-1', user_id: 'u-rec1', phone: '9876500002',
      message: 'We need 12 Fowler beds for our new ward. Please share a quote with delivery time.', created_at: ago(1) },
  ];

  return { version: DB_VERSION, users, profiles, orgs, jobs, applications, saved, shifts, bookings: [
    { id: 'book-1', shift_id: 'shift-1', user_id: 'u-seeker2', note: 'I have covered ICU nights here before.', status: 'requested', created_at: ago(0.5) },
  ], listings, enquiries };
}
