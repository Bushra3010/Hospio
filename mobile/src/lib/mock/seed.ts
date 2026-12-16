// Dummy data for demo mode: the same records as backend/src/seed.js, held on the device.
import type { Ionicons } from '@expo/vector-icons';
import type { Post } from '../types';

export const DB_VERSION = 3;

export interface DbUser { id: string; name: string; phone: string; password: string; city: string | null; created_at: string }
export type DbPost = Omit<Post, 'is_owner'>;
export interface DemoDb { version: number; users: DbUser[]; posts: DbPost[] }

const pad = (n: number) => String(n).padStart(2, '0');
// Local calendar date as YYYY-MM-DD, offset by whole days.
export function localDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
// UTC timestamp "YYYY-MM-DD HH:MM:SS", like SQLite's datetime('now'), minus some hours.
export const stamp = (hoursAgo = 0) => new Date(Date.now() - hoursAgo * 3600e3).toISOString().replace('T', ' ').slice(0, 19);

export const DEMO_ACCOUNTS: { phone: string; password: string; name: string; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { phone: '9876500001', password: 'demo1234', name: 'Rahul Deshmukh', label: 'demoPoster', icon: 'megaphone-outline' },
  { phone: '9876500002', password: 'demo1234', name: 'Dr. Priya Patil', label: 'demoProfessional', icon: 'medkit-outline' },
];

export function seedDb(): DemoDb {
  const users: DbUser[] = [
    { id: 'u-rahul', name: 'Rahul Deshmukh', phone: '9876500001', password: 'demo1234', city: 'Nashik', created_at: stamp(400) },
    { id: 'u-priya', name: 'Dr. Priya Patil', phone: '9876500002', password: 'demo1234', city: 'Pune', created_at: stamp(300) },
    { id: 'u-sneha', name: 'Sneha Kulkarni', phone: '9876500003', password: 'demo1234', city: 'Mumbai', created_at: stamp(200) },
  ];
  const p = (id: string, user_id: string, x: Partial<DbPost> & Pick<DbPost, 'role' | 'city' | 'start_time' | 'hours' | 'pay' | 'pay_type' | 'contact_name' | 'contact_phone'>,
    day: number, hoursAgo: number): DbPost => ({
    id, user_id, specialty: null, place_name: null, area: null, notes: null, status: 'open',
    date: localDate(day), created_at: stamp(hoursAgo), ...x,
  });
  const posts: DbPost[] = [
    p('p1', 'u-rahul', { role: 'doctor', specialty: 'MBBS – casualty duty', place_name: 'Shiv Multispeciality Hospital', city: 'Nashik', area: 'College Road',
      start_time: '20:00', hours: 4, pay: 600, pay_type: 'hour', contact_name: 'Rahul (Admin)', contact_phone: '9876500001',
      notes: 'Casualty cover for tonight. Registration certificate required.' }, 0, 1),
    p('p2', 'u-sneha', { role: 'nurse', specialty: 'ICU nurse (GNM / B.Sc)', place_name: 'Lifeline Hospital', city: 'Mumbai', area: 'Andheri East',
      start_time: '08:00', hours: 8, pay: 1800, pay_type: 'total', contact_name: 'Sneha Kulkarni', contact_phone: '9876500003',
      notes: 'Day shift in ICU, 6 beds.' }, 0, 3),
    p('p3', 'u-rahul', { role: 'attendant', specialty: 'Elderly patient care', place_name: 'Home visit', city: 'Nashik', area: 'Gangapur Road',
      start_time: '10:00', hours: 2, pay: 250, pay_type: 'hour', contact_name: 'Rahul Deshmukh', contact_phone: '9876500001',
      notes: 'Help for a post-surgery patient, 2 hours in the morning.' }, 1, 5),
    p('p4', 'u-sneha', { role: 'physio', specialty: 'Knee rehab session', place_name: 'Home visit', city: 'Thane', area: 'Ghodbunder Road',
      start_time: '17:30', hours: 1, pay: 800, pay_type: 'total', contact_name: 'Sneha Kulkarni', contact_phone: '9876500003' }, 1, 8),
    p('p5', 'u-rahul', { role: 'doctor', specialty: 'Anaesthetist for planned surgery', place_name: 'Sai Nursing Home', city: 'Nashik', area: 'Panchavati',
      start_time: '09:00', hours: 3, pay: 5000, pay_type: 'total', contact_name: 'Dr. Joshi', contact_phone: '9876500001',
      notes: 'Laparoscopic cholecystectomy, OT ready from 9 AM.' }, 2, 10),
    p('p6', 'u-sneha', { role: 'labtech', specialty: 'Sample collection', place_name: 'CarePlus Diagnostics', city: 'Pune', area: 'Kothrud',
      start_time: '07:00', hours: 4, pay: 300, pay_type: 'hour', contact_name: 'Front desk', contact_phone: '9876500003' }, 2, 12),
    p('p7', 'u-rahul', { role: 'nurse', specialty: 'Night duty, general ward', place_name: 'City Care Hospital', city: 'Pune', area: 'Shivajinagar',
      start_time: '21:00', hours: 12, pay: 2200, pay_type: 'total', contact_name: 'Nursing superintendent', contact_phone: '9876500001' }, 3, 20),
    p('p8', 'u-sneha', { role: 'pharmacist', specialty: 'Pharmacy counter cover', place_name: 'Apollo Medical', city: 'Mumbai', area: 'Dadar West',
      start_time: '14:00', hours: 6, pay: 200, pay_type: 'hour', contact_name: 'Store manager', contact_phone: '9876500003' }, 3, 22),
    p('p9', 'u-rahul', { role: 'dentist', specialty: 'Clinic cover (BDS)', place_name: 'Smile Dental Clinic', city: 'Nagpur', area: 'Dharampeth',
      start_time: '11:00', hours: 4, pay: 3000, pay_type: 'total', contact_name: 'Dr. Mehta', contact_phone: '9876500001' }, 4, 26),
    p('p10', 'u-sneha', { role: 'doctor', specialty: 'Pediatrician on call', place_name: 'Little Stars Clinic', city: 'Thane', area: 'Naupada',
      start_time: '18:00', hours: 2, pay: 1000, pay_type: 'hour', contact_name: 'Sneha Kulkarni', contact_phone: '9876500003' }, 5, 30),
    p('p11', 'u-rahul', { role: 'nurse', specialty: 'Dressing at home', place_name: 'Home visit', city: 'Nashik', area: 'Indira Nagar',
      start_time: '16:00', hours: 1, pay: 400, pay_type: 'total', contact_name: 'Rahul Deshmukh', contact_phone: '9876500001', status: 'filled' }, 0, 30),
  ];
  return { version: DB_VERSION, users, posts };
}
