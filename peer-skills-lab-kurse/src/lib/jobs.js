import { formatCourseDate } from "@/lib/courseUtils";

// Bewerbungen für alle internen Stellen gehen an diese Adresse
export const JOBS_EMAIL = "jobs@peerskillslab.ch";

// Heute in der Schweiz als "YYYY-MM-DD" (gleiche Regel wie der Server)
export function todayZurich() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
}

export const isExpired = (job) => !!job.deadline && job.deadline < todayZurich();

export const deadlineText = (job) => job.deadline ? `Bewerbung bis ${formatCourseDate(job.deadline)}` : "Laufende Bewerbung";

export function applyHref(job) {
  return `mailto:${JOBS_EMAIL}?subject=${encodeURIComponent(`Bewerbung: ${job.title}`)}`;
}
