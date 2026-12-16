// Shared lists and rules for locum posts. backend/src/constants.js holds the same values.
import type { Ionicons } from '@expo/vector-icons';

export const ROLES = ['doctor', 'nurse', 'dentist', 'physio', 'labtech', 'pharmacist', 'attendant', 'other'] as const;
export type RoleKey = (typeof ROLES)[number];

export const ROLE_ICONS: Record<RoleKey, keyof typeof Ionicons.glyphMap> = {
  doctor: 'medkit-outline', nurse: 'heart-outline', dentist: 'happy-outline', physio: 'body-outline',
  labtech: 'flask-outline', pharmacist: 'bandage-outline', attendant: 'people-outline', other: 'briefcase-outline',
};

export const CITIES = [
  'Mumbai', 'Pune', 'Nashik', 'Nagpur', 'Aurangabad', 'Thane', 'Navi Mumbai',
  'Kolhapur', 'Solapur', 'Amravati', 'Jalgaon', 'Ahmednagar',
];

export const HOUR_OPTIONS = [1, 2, 3, 4, 6, 8, 12, 24];
export const PAY_TYPES = ['hour', 'total'] as const;
export type PayType = (typeof PAY_TYPES)[number];

// Start times every 30 minutes, "00:00" to "23:30".
export const START_TIMES = Array.from({ length: 48 }, (_, i) =>
  `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

// Indian mobile number: 10 digits starting 6–9, optional +91 / 0 in front.
export function cleanPhone(v: string): string | null {
  const d = v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}
