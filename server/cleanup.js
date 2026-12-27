const { getPool } = require('./db/database');

// Unbestätigte Konten (Code nie eingegeben) nach 7 Tagen löschen. Sie können
// nicht buchen, haben also keine Buchungen. Läuft stündlich.
const MAX_AGE_DAYS = 7;
const INTERVAL_MS = 60 * 60 * 1000;
let timer = null;

async function runCleanup() {
  const result = await getPool().query(
    `DELETE FROM users
      WHERE email_verified = FALSE
        AND created_date < to_char((NOW() - make_interval(days => $1)) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
        AND NOT EXISTS (SELECT 1 FROM bookings b WHERE b.user_email = users.email)
      RETURNING id`,
    [MAX_AGE_DAYS]
  );
  if (result.rowCount) console.log(`Aufräumen: ${result.rowCount} unbestätigte(s) Konto/Konten gelöscht`);
  return result.rowCount;
}

function startCleanup() {
  if (timer) return;
  const tick = () => runCleanup().catch((err) => console.error('Aufräumen fehlgeschlagen:', err.message));
  setTimeout(tick, 2 * 60 * 1000); // nach dem Start, wenn die DB bereit ist
  timer = setInterval(tick, INTERVAL_MS);
}

module.exports = { startCleanup, runCleanup, MAX_AGE_DAYS };
