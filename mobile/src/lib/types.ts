export type Role = 'seeker' | 'recruiter' | 'vendor' | 'admin';

export interface User { id: string; role: Role; name: string; email: string; phone?: string | null; language?: string }

export interface SeekerProfile {
  headline?: string | null; specialization?: string | null; qualification?: string | null;
  experience_years?: number | null; city?: string | null; skills?: string | null; about?: string | null;
  has_resume?: boolean; resume_name?: string | null;
}

export interface Org {
  id: string; type: 'hospital' | 'vendor'; name: string; city?: string | null; address?: string | null;
  about?: string | null; website?: string | null; verified: number;
}

export interface Job {
  id: string; org_id: string; org_name: string; org_city?: string; org_about?: string; org_verified: boolean;
  title: string; specialization: string; location: string; exp_min: number; exp_max: number;
  salary_min: number | null; salary_max: number | null; openings: number; job_type: string;
  description?: string | null; requirements: string[]; benefits: string[]; apply_by?: string | null;
  status: 'open' | 'closed'; created_at: string; is_saved?: boolean; is_owner?: boolean;
  application?: { id: string; status: string; created_at: string } | null;
  applicant_count?: number; new_count?: number;
}

export interface Shift {
  id: string; org_id: string; org_name: string; org_verified: boolean; title: string; specialization: string;
  location: string; date: string; timing: string; start_time?: string | null; end_time?: string | null;
  pay: number; slots: number; filled: number; open_slots: number; description?: string | null;
  status: 'open' | 'closed'; created_at: string; pending?: number; is_owner?: boolean;
  booking?: { id: string; status: string } | null;
}

export interface Listing {
  id: string; org_id: string; org_name?: string; org_verified?: boolean; org_about?: string; category: string;
  service_type: string; listing_type: string; title: string; location: string; price: number | null;
  price_unit?: string | null; availability: string; description?: string | null; views: number;
  status: 'active' | 'closed'; created_at: string; enquiry_count?: number; is_owner?: boolean;
}

export interface MarketCategory { key: string; name: string; serviceTypes: string[]; count?: number }

export interface Meta {
  specializations: string[]; jobTypes: string[]; shiftTimings: string[]; locations: string[];
  hospitals: { id: string; name: string; verified: number }[];
  marketplaceCategories: MarketCategory[]; listingTypes: string[]; availability: string[];
  applicationStatuses: string[];
}
