import type { PayType, RoleKey } from './locum';

export interface User { id: string; name: string; phone: string; city?: string | null; created_at?: string }

// A locum requirement: someone needs a doctor, nurse, etc. for a few hours.
export interface Post {
  id: string;
  user_id: string;
  role: RoleKey;
  specialty: string | null;      // e.g. "MBBS, casualty" or "ICU nurse"
  place_name: string | null;     // hospital, clinic or "Home visit"
  city: string;
  area: string | null;           // locality / address
  date: string;                  // YYYY-MM-DD
  start_time: string;            // HH:MM, 24-hour
  hours: number;
  pay: number;
  pay_type: PayType;
  contact_name: string;
  contact_phone: string;         // 10 digits
  notes: string | null;
  status: 'open' | 'filled';
  created_at: string;
  is_owner?: boolean;
}

export interface PostInput {
  role: RoleKey; specialty?: string; place_name?: string; city: string; area?: string; date: string;
  start_time: string; hours: number; pay: number; pay_type: PayType; contact_name: string; contact_phone: string; notes?: string;
}

export interface Stats { open: number; today: number; cities: number }
