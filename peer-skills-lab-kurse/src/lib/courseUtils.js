/**
 * Shared course utility functions
 * Used across multiple pages to ensure consistency in date/time logic
 */

import { format, isValid } from "date-fns";
import { de } from "date-fns/locale";

/**
 * Stornofrist in Stunden. Einstellbar unter Admin → Einstellungen; SettingsSync
 * (lib/useSettings.js) setzt den Wert, sobald die Einstellungen geladen sind.
 * Texte, die die Zahl anzeigen, lesen sie über useSettings().
 */
let cancellationWindowHours = 72;
export function setCancellationHours(hours) {
  if (Number.isFinite(hours) && hours >= 0) cancellationWindowHours = hours;
}

/** Ab wie vielen Anmeldungen ein Kurs als "findet statt" gilt. */
export const MIN_PARTICIPANTS_THRESHOLD = 3;

/**
 * Parses a course date string ("YYYY-MM-DD") as local midnight.
 * `new Date("2026-08-10")` is parsed as UTC and can shift a day in negative
 * offsets — the explicit time component keeps every call site on the same day.
 */
export function parseCourseDate(date) {
  if (!date) return null;
  const raw = String(date);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00`) : new Date(raw);
  return isValid(d) ? d : null;
}

// Ergebnis eines Kurses für Statistik und Exporte: noch nicht vorbei → «Ausstehend»,
// vorbei mit mindestens MIN_PARTICIPANTS_THRESHOLD Teilnehmenden → «Stattgefunden».
export function courseOutcome(course, now = new Date()) {
  const d = parseCourseDate(course.date);
  if (!d || d >= now) return "Ausstehend";
  return (course.current_participants || 0) >= MIN_PARTICIPANTS_THRESHOLD ? "Stattgefunden" : "Nicht stattgefunden";
}

// Monat eines Kursdatums für Exporte, z. B. «Oktober 2026». Ohne Datum «—».
export function courseMonthLabel(date) {
  const d = parseCourseDate(date);
  return d ? format(d, "MMMM yyyy", { locale: de }) : "—";
}

/**
 * Formats a course date for display. Returns "—" for missing or unparseable
 * dates — several dialogs previously crashed with RangeError on undated courses.
 */
export function formatCourseDate(date, pattern = "dd.MM.yyyy") {
  const d = parseCourseDate(date);
  return d ? format(d, pattern, { locale: de }) : "—";
}

/**
 * Exact start of a course, date and time combined. The server derives the
 * cancellation deadline the same way, so both sides agree on the cutoff.
 */
export function getCourseStartDateTime(course) {
  const d = parseCourseDate(course?.date);
  if (!d) return null;

  const timeStr = course.time ? course.time.split(" - ")[0]?.trim() : null;
  const [h, m] = (timeStr || "00:00").split(":").map(Number);
  if (Number.isInteger(h) && Number.isInteger(m)) d.setHours(h, m, 0, 0);
  return d;
}

/**
 * May the booking still be cancelled by the student?
 *
 * Allowed up to the cancellation window *before* the course starts — mirrors
 * the server check in routes/bookings.js. (This used to be inverted: it only
 * returned true inside the final 72 hours, so the cancel button was disabled
 * exactly when cancelling was permitted.)
 */
export function isCancellationWindowOpen(course) {
  const start = getCourseStartDateTime(course);
  if (!start) return false;

  const hoursUntilStart = (start - new Date()) / (1000 * 60 * 60);
  return hoursUntilStart >= cancellationWindowHours;
}

/**
 * Is the course close enough that students can no longer cancel themselves?
 *
 * True while the course has not started yet and less than
 * hours of the cancellation window remain. Counterpart of isCancellationWindowOpen
 * (exactly at the deadline still counts as open there).
 */
export function isShortNoticeWindow(course) {
  const start = getCourseStartDateTime(course);
  if (!start) return false;

  const hoursUntilStart = (start - new Date()) / (1000 * 60 * 60);
  return hoursUntilStart > 0 && hoursUntilStart < cancellationWindowHours;
}

/**
 * End of a course: the part after " - " in `time` ("10:00 - 12:00"), otherwise
 * the end of the course day.
 */
export function getCourseEndDateTime(course) {
  const d = parseCourseDate(course?.date);
  if (!d) return null;

  const endStr = course.time?.split(" - ")[1]?.trim();
  const [h, m] = (endStr || "").split(":").map(Number);
  if (Number.isInteger(h) && Number.isInteger(m)) d.setHours(h, m, 0, 0);
  else d.setHours(23, 59, 59, 999);
  return d;
}

/**
 * Has the course already started? Booking is no longer possible from then on
 * (the server checks the same).
 */
export function hasCourseStarted(course) {
  const start = getCourseStartDateTime(course);
  return !!start && start <= new Date();
}

/**
 * Is the course over? The one rule for "vergangen" everywhere: course overview,
 * Meine Buchungen, Meine Kurse, Meine Statistik. Courses without a date count as
 * upcoming. (Before, each page had its own rule: a course from today already
 * showed up as past at midnight in Meine Buchungen.)
 */
export function isCoursePast(course) {
  const end = getCourseEndDateTime(course);
  return !!end && end <= new Date();
}

/** Can the course still be booked? Same rule as the server. */
export function isCourseBookable(course) {
  return course?.status === "active" && !hasCourseStarted(course);
}
