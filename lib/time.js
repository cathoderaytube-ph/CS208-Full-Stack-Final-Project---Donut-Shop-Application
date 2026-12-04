/**
 * Server-side timestamp formatting.
 * The timestamp itself is created by the database (DEFAULT CURRENT_TIMESTAMP) when the
 * row is inserted, never by the browser. These helpers turn it into display text.
 */

const FULL_DATE = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'short' });
const SHORT_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function plural(n, unit) {
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
}

/** "just now", "5 minutes ago", "2 hours ago", "3 days ago", or "Mar 4, 2026". */
function timeAgo(date, now = new Date()) {
  const seconds = Math.floor((now.getTime() - new Date(date).getTime()) / 1000);
  if (!Number.isFinite(seconds)) return '';
  if (seconds < 45) return 'just now'; // also covers small clock skew (negative values)
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return plural(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return plural(hours, 'hour');
  const days = Math.round(hours / 24);
  if (days < 7) return plural(days, 'day');
  return SHORT_DATE.format(new Date(date));
}

function fullDate(date) {
  return FULL_DATE.format(new Date(date));
}

module.exports = { timeAgo, fullDate };
