const { getPool } = require('./db/database');
const { sendMail } = require('./emailService');
const { courseStart } = require('./utils');

// Erinnerungsmails 24 h vor jedem Kurstermin. Läuft im Server selbst
// (es gibt genau eine Instanz). Die Tabelle email_reminders merkt sich,
// was schon verschickt wurde, damit keine Mail doppelt rausgeht.

const INTERVAL_MS = 15 * 60 * 1000;
const WINDOW_MS = 24 * 60 * 60 * 1000;
// Termin-Beginn als ms (Schweizer Zeit), oder null
function sessionStart(date, time) {
  const d = courseStart(date, time);
  return d ? d.getTime() : null;
}

function sessionsOf(course) {
  const list = [{ date: course.date, time: course.time }];
  if (course.extra_dates) {
    try {
      const extra = JSON.parse(course.extra_dates);
      if (Array.isArray(extra)) list.push(...extra.filter((s) => s && s.date));
    } catch { /* ungültige Zusatztermine ignorieren */ }
  }
  return list;
}

function formatDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

function reminderText(b, session, appBaseUrl) {
  const lines = [
    `Hallo${b.user_name ? ' ' + b.user_name : ''},`,
    '',
    'kurze Erinnerung an deinen Kurs:',
    '',
    `Kurs:  ${b.course_title}`,
    `Datum: ${formatDate(session.date)}`,
  ];
  if (session.time) lines.push(`Zeit:  ${session.time}`);
  if (b.location) lines.push(`Ort:   ${b.location}`);
  if (b.instructor) lines.push(`Tutor:in: ${b.instructor}`);
  lines.push('');
  if (b.instructor_email) {
    lines.push(`Falls du nicht kommen kannst, melde dich bitte bei ${b.instructor_email}.`);
  } else {
    lines.push('Falls du nicht kommen kannst, melde dich bitte bei deiner Tutor:in.');
  }
  if (appBaseUrl) lines.push('', `Deine Buchungen: ${appBaseUrl.replace(/\/$/, '')}/MyBookings`);
  lines.push('', 'Bis bald!', 'PeerSkills Lab');
  return lines.join('\n');
}

async function runReminders({ now = Date.now(), send = sendMail } = {}) {
  const pool = getPool();
  const { rows } = await pool.query(`
    SELECT b.id, b.user_email, b.user_name, b.created_date, b.course_title,
           c.date, c.time, c.extra_dates, c.location, c.instructor, c.instructor_email
    FROM bookings b JOIN courses c ON c.id = b.course_id
    WHERE b.status = 'confirmed' AND c.status = 'active'
  `);
  const appBaseUrl = process.env.APP_BASE_URL || '';
  let sent = 0;
  for (const b of rows) {
    const bookedAt = Date.parse(b.created_date) || 0;
    for (const session of sessionsOf(b)) {
      const start = sessionStart(session.date, session.time);
      if (start === null || start <= now || start - now > WINDOW_MS) continue;
      // Wer erst innerhalb der 24 h gebucht hat, braucht keine Erinnerung
      if (bookedAt > start - WINDOW_MS) continue;
      const claim = await pool.query(
        `INSERT INTO email_reminders (booking_id, session_date) VALUES ($1, $2)
         ON CONFLICT DO NOTHING RETURNING booking_id`,
        [b.id, session.date]
      );
      if (claim.rowCount === 0) continue;
      try {
        await send({
          to: b.user_email,
          subject: `Erinnerung: ${b.course_title} am ${formatDate(session.date)} – PeerSkills Lab`,
          text: reminderText(b, session, appBaseUrl),
        });
        sent++;
      } catch (err) {
        console.error('Erinnerung fehlgeschlagen:', err.message);
        // Freigeben, damit der nächste Lauf es nochmals versucht
        await pool.query('DELETE FROM email_reminders WHERE booking_id = $1 AND session_date = $2', [b.id, session.date]);
      }
    }
  }
  if (sent) console.log(`Erinnerungen verschickt: ${sent}`);
  return sent;
}

let timer = null;
function startReminders() {
  if (timer) return;
  const tick = () => runReminders().catch((err) => console.error('Erinnerungslauf fehlgeschlagen:', err.message));
  setTimeout(tick, 60 * 1000); // kurz nach dem Start, wenn die DB bereit ist
  timer = setInterval(tick, INTERVAL_MS);
}

module.exports = { startReminders, runReminders, sessionStart };
