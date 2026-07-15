/**
 * Timezone support: UTC/GMT and IST (UTC+5:30).
 *
 * The backend always stores and processes times in UTC whole hours.
 * The frontend converts UTC hours to display labels in the chosen timezone.
 * When a user "selects" a local-time slot, we convert it back to the nearest
 * UTC whole hour before sending to the API.
 */

export const TIMEZONES = [
  { id: 'UTC', label: 'UTC / GMT', ianaName: 'UTC',          offsetHours: 0   },
  { id: 'IST', label: 'IST — UTC+5:30', ianaName: 'Asia/Kolkata', offsetHours: 5.5 },
];

// ── Persistence ────────────────────────────────────────────────────────────

const TZ_KEY = 'mq_timezone';

export function getStoredTZ() {
  return localStorage.getItem(TZ_KEY) ?? 'UTC';
}

export function setStoredTZ(id) {
  localStorage.setItem(TZ_KEY, id);
}

export function getTZMeta(id = getStoredTZ()) {
  return TIMEZONES.find(t => t.id === id) ?? TIMEZONES[0];
}

// ── Hour label helpers ──────────────────────────────────────────────────────

/**
 * Convert a UTC hour (0-23) into a human-readable label in the selected TZ.
 * e.g. utcHourToLabel(4, 'IST') → "09:30"
 */
export function utcHourToLabel(utcHour, tzId = getStoredTZ()) {
  const { offsetHours } = getTZMeta(tzId);
  const localDecimal = (utcHour + offsetHours + 24) % 24;
  const h = Math.floor(localDecimal);
  const m = localDecimal % 1 !== 0 ? 30 : 0; // IST has :30, all others :00
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Given a desired local hour (integer, e.g. 9 for 9am) in a TZ,
 * return the nearest UTC whole hour for storing.
 * e.g. localHourToUtc(9, 'IST') → 3  (9am IST = 3:30 UTC → round to 3 or 4)
 */
export function localHourToUtc(localHour, tzId = getStoredTZ()) {
  const { offsetHours } = getTZMeta(tzId);
  return Math.round(((localHour - offsetHours) + 48) % 24);
}

// ── Date/time formatting ────────────────────────────────────────────────────

/**
 * Format an ISO datetime string for display in the selected timezone.
 * e.g. formatInTZ('2026-07-18T04:00:00Z', 'IST') → "18 Jul, 09:30 IST"
 */
export function formatInTZ(isoString, tzId = getStoredTZ()) {
  const { ianaName, id } = getTZMeta(tzId);
  const d = new Date(isoString);
  const dateStr = d.toLocaleDateString('en-GB', {
    timeZone: ianaName, day: '2-digit', month: 'short',
  });
  const timeStr = d.toLocaleTimeString('en-GB', {
    timeZone: ianaName, hour: '2-digit', minute: '2-digit', hour12: false,
  });
  return `${dateStr}, ${timeStr} ${id}`;
}

/**
 * Short time-only label, e.g. "09:30 IST"
 */
export function formatTimeInTZ(isoString, tzId = getStoredTZ()) {
  const { ianaName, id } = getTZMeta(tzId);
  const timeStr = new Date(isoString).toLocaleTimeString('en-GB', {
    timeZone: ianaName, hour: '2-digit', minute: '2-digit', hour12: false,
  });
  return `${timeStr} ${id}`;
}

/**
 * Short date label, e.g. "Sat 18 Jul"
 */
export function formatDateInTZ(isoString, tzId = getStoredTZ()) {
  const { ianaName } = getTZMeta(tzId);
  return new Date(isoString).toLocaleDateString('en-GB', {
    timeZone: ianaName, weekday: 'short', day: '2-digit', month: 'short',
  });
}
