const SPECIALIZATIONS = [
  'Cardiology', 'Nursing', 'Pediatrics', 'Radiology', 'Physiotherapy',
  'Pathology & Laboratory', 'Pharmacy', 'Orthopedics', 'General Medicine',
  'Emergency Medicine', 'Oncology', 'Gynecology', 'Anesthesiology',
  'Hospital Administration', 'Critical Care',
];

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Locum'];
const SHIFT_TIMINGS = ['Morning', 'Afternoon', 'Evening', 'Night'];

const CITIES = [
  'Mumbai', 'Pune', 'Nashik', 'Nagpur', 'Aurangabad', 'Thane', 'Navi Mumbai',
  'Kolhapur', 'Solapur', 'Amravati', 'Jalgaon', 'Ahmednagar',
];

const MARKETPLACE_CATEGORIES = [
  {
    key: 'licensing',
    name: 'Hospital License & Registration Services',
    serviceTypes: ['Hospital registration', 'Clinic registration', 'Fire NOC',
      'Biomedical waste authorization', 'PCPNDT / MTP registration', 'Pollution & AERB clearances'],
  },
  {
    key: 'furniture',
    name: 'Hospital Furniture & Equipment',
    serviceTypes: ['Hospital beds', 'ICU beds', 'Furniture', 'Medical supplies', 'Equipment'],
  },
  {
    key: 'setup',
    name: 'ICU, OT & Cath Lab Setup Vendors',
    serviceTypes: ['ICU setup', 'Modular OT', 'Cath lab setup', 'HVAC & medical gas', 'Turnkey hospital project'],
  },
  {
    key: 'equipment',
    name: 'Medical Equipment Vendors',
    serviceTypes: ['Diagnostic imaging', 'Patient monitors', 'Laboratory analysers', 'Surgical equipment', 'Dental & ophthalmic'],
  },
  {
    key: 'nabh',
    name: 'NABH & NABL Consultants',
    serviceTypes: ['NABH entry-level', 'NABH full accreditation', 'NABL lab accreditation',
      'Internal audit & gap analysis', 'Documentation & training'],
  },
  {
    key: 'property',
    name: 'Hospital / Clinic on Rent or Lease',
    serviceTypes: ['Clinic space', 'Nursing home building', 'Hospital building',
      'Diagnostic centre space', 'Operational hospital on lease'],
  },
];

const LISTING_TYPES = ['Service', 'Product', 'Turnkey project', 'Consultation', 'Rent', 'Lease'];
const AVAILABILITY = ['Available', 'Limited availability', 'On request'];

const APPLICATION_STATUSES = ['applied', 'reviewed', 'shortlisted', 'rejected', 'hired'];
const BOOKING_STATUSES = ['requested', 'confirmed', 'declined', 'cancelled'];

module.exports = {
  SPECIALIZATIONS, JOB_TYPES, SHIFT_TIMINGS, CITIES, MARKETPLACE_CATEGORIES,
  LISTING_TYPES, AVAILABILITY, APPLICATION_STATUSES, BOOKING_STATUSES,
};
