// Hospiojob serves Indian hospitals, so "today" means the calendar date in India
// unless TZ is set explicitly. Required first by server.js and seed.js.
process.env.TZ = process.env.TZ || 'Asia/Kolkata';

const pad = (n) => String(n).padStart(2, '0');

// Local calendar date as YYYY-MM-DD, offset by whole days.
function localDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

module.exports = { localDate };
