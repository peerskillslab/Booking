const { getPool } = require('./db/database');

// Einstellungen und Mail-Texte, die Admins mit «Inhalte bearbeiten» über die
// Webseite ändern (site_content, Schlüssel «settings» und «emails»). Die
// Standardwerte stehen nur hier; das Frontend bekommt sie über GET /api/content.
// Alle Werte sind Texte, weil der Inhalts-Editor nur Texte speichert.

const DEFAULTS = {
  settings: {
    cancellationHours: '72',
    reminderEnabled: 'ja',
    reminderHours: '24',
    jobsEmail: 'jobs@peerskillslab.ch',
    contactEmail: 'info@peerskillslab.ch',
    hourlyWage: '30',
  },
  emails: {
    resetSubject: 'Passwort zurücksetzen – PeerSkills Lab',
    resetBody:
      'Hallo,\n\n' +
      'du hast einen Passwort-Reset für dein PeerSkills-Lab-Konto angefordert.\n\n' +
      'Klicke auf den folgenden Link, um ein neues Passwort zu setzen:\n' +
      '{Link}\n\n' +
      'Der Link ist 1 Stunde gültig und kann nur einmal verwendet werden.\n\n' +
      'Falls du keinen Reset angefordert hast, kannst du diese Mail ignorieren.\n\n' +
      'PeerSkills Lab',
    verifySubject: 'Dein Bestätigungscode – PeerSkills Lab',
    verifyBody:
      'Hallo {Name},\n\n' +
      'dein Code zur Bestätigung deiner E-Mail-Adresse lautet:\n\n' +
      '{Code}\n\n' +
      'Gib ihn auf der Webseite ein. Der Code ist 15 Minuten gültig.\n\n' +
      'Falls du dich nicht bei PeerSkills Lab registriert hast, kannst du diese Mail ignorieren.\n\n' +
      'PeerSkills Lab',
    reminderSubject: 'Erinnerung: {Kurs} am {Datum} – PeerSkills Lab',
    reminderBody:
      'Hallo {Name},\n\n' +
      'kurze Erinnerung an deinen Kurs:\n\n' +
      'Kurs:  {Kurs}\n' +
      'Datum: {Datum}\n' +
      'Zeit:  {Zeit}\n' +
      'Ort:   {Ort}\n' +
      'Tutor:in: {Tutor:in}\n\n' +
      'Falls du nicht kommen kannst, melde dich bitte bei {Kontakt}.\n\n' +
      'Deine Buchungen: {Link}\n\n' +
      'Bis bald!\n' +
      'PeerSkills Lab',
  },
};

const SERVER_KEYS = Object.keys(DEFAULTS);

const CACHE_MS = 60 * 1000;
const cache = new Map(); // key → { at, value }

function clearCache(key) {
  if (key) cache.delete(key);
  else cache.clear();
}

// Gespeicherte Werte über die Standards legen; nur Texte werden übernommen.
// Leere Texte zählen als «nicht gesetzt», damit ein versehentlich geleertes
// Feld nie eine leere Mail oder Frist ergibt.
function merge(key, stored) {
  const out = { ...DEFAULTS[key] };
  if (stored && typeof stored === 'object') {
    for (const k of Object.keys(out)) {
      if (typeof stored[k] === 'string' && stored[k].trim() !== '') out[k] = stored[k];
    }
  }
  return out;
}

async function load(key) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value;
  let stored = null;
  try {
    const result = await getPool().query('SELECT value FROM site_content WHERE key = $1', [key]);
    stored = result.rows[0] ? result.rows[0].value : null;
  } catch (err) {
    // Ohne Datenbank gelten die Standards; der Fehler steht im Log
    console.error(`Einstellungen «${key}» nicht lesbar:`, err.message);
    return merge(key, null);
  }
  const value = merge(key, stored);
  cache.set(key, { at: Date.now(), value });
  return value;
}

// Ganze Zahl im erlaubten Bereich, sonst der Standard
function intInRange(text, min, max, fallback) {
  const n = Number(String(text).trim());
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

// Betrag in CHF, auf Rappen gerundet. Komma oder Punkt als Dezimalzeichen.
function amountInRange(text, min, max, fallback) {
  const n = Number(String(text).trim().replace(',', '.'));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n * 100) / 100));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getSettings() {
  const s = await load('settings');
  const d = DEFAULTS.settings;
  return {
    cancellationHours: intInRange(s.cancellationHours, 0, 336, Number(d.cancellationHours)),
    reminderEnabled: !/^(nein|aus|false|0)$/i.test(s.reminderEnabled.trim()),
    reminderHours: intInRange(s.reminderHours, 1, 168, Number(d.reminderHours)),
    jobsEmail: EMAIL_RE.test(s.jobsEmail.trim()) ? s.jobsEmail.trim() : d.jobsEmail,
    contactEmail: EMAIL_RE.test(s.contactEmail.trim()) ? s.contactEmail.trim() : d.contactEmail,
    hourlyWage: amountInRange(s.hourlyWage, 0, 1000, Number(d.hourlyWage)),
  };
}

async function getEmailTemplates() {
  return load('emails');
}

// Zeilen der Form «Ort: {Ort}» weglassen, wenn der Wert leer ist (z. B. Kurs ohne Ort)
function dropEmptyLines(text, values) {
  return String(text).split('\n').filter((line) => {
    const m = /^[^{}]*:\s*\{([^{}]+)\}\s*$/.exec(line);
    return !(m && Object.prototype.hasOwnProperty.call(values, m[1]) && !String(values[m[1]] ?? '').trim());
  }).join('\n');
}

// Ersetzt {Platzhalter}. Unbekannte Platzhalter bleiben stehen, damit ein
// Tippfehler in der Vorlage sichtbar wird statt still zu verschwinden.
function fillTemplate(text, values) {
  return String(text).replace(/\{([^{}]+)\}/g, (match, name) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name] ?? '') : match
  );
}

module.exports = { DEFAULTS, SERVER_KEYS, clearCache, getSettings, getEmailTemplates, fillTemplate, dropEmptyLines };
