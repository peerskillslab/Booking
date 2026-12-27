const { createHash, randomInt } = require('crypto');
const { getPool } = require('./db/database');
const { sendMail } = require('./emailService');
const { getEmailTemplates, fillTemplate } = require('./siteSettings');

// Bestätigung der Mailadresse mit einem 6-stelligen Code. Gespeichert wird nur
// der Hash. Ein Code gilt 15 Minuten und erlaubt 5 Fehlversuche.
const CODE_TTL_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_WAIT_MS = 60 * 1000;

const hashCode = (userId, code) => createHash('sha256').update(`${userId}:${code}`).digest('hex');

// Neuen Code erzeugen und schicken. Liefert { ok } oder { error, retryAfter }.
async function sendVerificationCode(user, { force = false } = {}) {
  const pool = getPool();
  if (!force) {
    const last = await pool.query('SELECT sent_at FROM email_verifications WHERE user_id = $1', [user.id]);
    const wait = last.rows[0] ? RESEND_WAIT_MS - (Date.now() - new Date(last.rows[0].sent_at).getTime()) : 0;
    if (wait > 0) return { error: 'resend_too_soon', retryAfter: Math.ceil(wait / 1000) };
  }
  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  await pool.query(
    `INSERT INTO email_verifications (user_id, code_hash, expires_at, attempts, sent_at)
     VALUES ($1, $2, $3, 0, NOW())
     ON CONFLICT (user_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at,
       attempts = 0, sent_at = NOW()`,
    [user.id, hashCode(user.id, code), new Date(Date.now() + CODE_TTL_MS).toISOString()]
  );
  if (!process.env.ACS_CONNECTION_STRING && process.env.NODE_ENV !== 'production') {
    console.log(`[Bestätigungscode für ${user.email}: ${code}]`);
  }
  const t = await getEmailTemplates();
  const values = { Code: code, Name: user.full_name || '' };
  let text = fillTemplate(t.verifyBody, values);
  // Ohne {Code} in der Vorlage wäre die Mail nutzlos: Code sicherheitshalber anhängen
  if (!text.includes(code)) text += `\n\nDein Code: ${code}`;
  try {
    await sendMail({ to: user.email, subject: fillTemplate(t.verifySubject, values), text });
  } catch (err) {
    console.error('Bestätigungsmail fehlgeschlagen:', err.message);
    return { error: 'mail_failed' };
  }
  return { ok: true };
}

// Code prüfen. Liefert { ok } oder { error } (invalid_code, code_expired, too_many_attempts, no_code).
async function checkVerificationCode(userId, rawCode) {
  const pool = getPool();
  const code = String(rawCode || '').replace(/\D/g, '');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const row = (await client.query(
      'SELECT code_hash, expires_at, attempts FROM email_verifications WHERE user_id = $1 FOR UPDATE',
      [userId]
    )).rows[0];
    if (!row) { await client.query('ROLLBACK'); return { error: 'no_code' }; }
    if (row.attempts >= MAX_ATTEMPTS) { await client.query('ROLLBACK'); return { error: 'too_many_attempts' }; }
    if (new Date(row.expires_at).getTime() < Date.now()) { await client.query('ROLLBACK'); return { error: 'code_expired' }; }
    if (code.length !== 6 || hashCode(userId, code) !== row.code_hash) {
      await client.query('UPDATE email_verifications SET attempts = attempts + 1 WHERE user_id = $1', [userId]);
      await client.query('COMMIT');
      return { error: row.attempts + 1 >= MAX_ATTEMPTS ? 'too_many_attempts' : 'invalid_code' };
    }
    await client.query('UPDATE users SET email_verified = TRUE WHERE id = $1', [userId]);
    await client.query('DELETE FROM email_verifications WHERE user_id = $1', [userId]);
    await client.query('COMMIT');
    return { ok: true };
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch {}
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { sendVerificationCode, checkVerificationCode, CODE_TTL_MS, MAX_ATTEMPTS, RESEND_WAIT_MS };
