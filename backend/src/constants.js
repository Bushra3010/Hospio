// Same values as mobile/src/lib/locum.ts.
const ROLES = ['doctor', 'nurse', 'dentist', 'physio', 'labtech', 'pharmacist', 'attendant', 'other'];
const CITIES = [
  'Mumbai', 'Pune', 'Nashik', 'Nagpur', 'Aurangabad', 'Thane', 'Navi Mumbai',
  'Kolhapur', 'Solapur', 'Amravati', 'Jalgaon', 'Ahmednagar',
];
const PAY_TYPES = ['hour', 'total'];

// Indian mobile number: 10 digits starting 6–9, optional +91 / 0 in front.
function cleanPhone(v) {
  const d = String(v || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

module.exports = { ROLES, CITIES, PAY_TYPES, cleanPhone };
