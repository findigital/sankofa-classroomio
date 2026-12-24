import { APPLICATION_TIME_ZONE, FELLOWSHIP_MAX_AGE, FELLOWSHIP_MIN_AGE } from '../constants/application';

export type ApplicationWindow = 'before_open' | 'open' | 'closed';

export type PublicApplicationPhase = 'missing' | 'before_open' | 'open' | 'closed' | 'unpublished';

export type CalendarDate = {
  year: number;
  month: number;
  day: number;
};

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const HEX_COLOR = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const NAMED_THEME_HEX: Record<string, string> = {
  green: '#65a30d',
  amber: '#d97706',
  rose: '#e11d48',
  purple: '#9333ea',
  orange: '#ea580c',
  teal: '#0d9488',
  mono: '#57534e',
  red: '#dc2626',
  yellow: '#facc15',
  violet: '#7c3aed',
  black: '#111111'
};

/**
 * Whether `now` is before the open instant, inside the inclusive window, or after the close instant.
 */
export function applicationWindow(now: Date, opensAt: Date, closesAt: Date): ApplicationWindow {
  const nowMs = now.getTime();
  if (nowMs < opensAt.getTime()) return 'before_open';
  if (nowMs > closesAt.getTime()) return 'closed';

  return 'open';
}

/**
 * Public page phase. A draft still announces its open date and its close, and it does not accept answers.
 */
export function publicApplicationPhase(input: {
  hasForm: boolean;
  published: boolean;
  now: Date;
  opensAt: Date;
  closesAt: Date;
}): PublicApplicationPhase {
  if (!input.hasForm) return 'missing';

  const window = applicationWindow(input.now, input.opensAt, input.closesAt);
  if (window === 'before_open') return 'before_open';
  if (window === 'closed') return 'closed';
  if (!input.published) return 'unpublished';

  return 'open';
}

export function calendarDateInTimeZone(instant: Date, timeZone: string): CalendarDate {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(instant);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);

  return { year, month, day };
}

export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const probe = new Date(Date.UTC(year, month - 1, day));

  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

export function parseCalendarDate(value: string): CalendarDate | null {
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidCalendarDate(year, month, day)) return null;

  return { year, month, day };
}

/**
 * Whole years completed on `on`. Returns null when the birth date is not a real calendar date.
 */
export function ageOnCalendarDate(dateOfBirth: string, on: CalendarDate): number | null {
  const birth = parseCalendarDate(dateOfBirth);
  if (!birth) return null;

  let age = on.year - birth.year;
  if (on.month < birth.month || (on.month === birth.month && on.day < birth.day)) {
    age -= 1;
  }

  return age;
}

export function ageAt(dateOfBirth: string, at: Date, timeZone = APPLICATION_TIME_ZONE): number | null {
  return ageOnCalendarDate(dateOfBirth, calendarDateInTimeZone(at, timeZone));
}

/**
 * Guardian consent is required only when the applicant is 16 or 17 on the submission date.
 * Younger and older applicants skip the step.
 */
export function requiresGuardianConsent(age: number | null): boolean {
  return age === 16 || age === 17;
}

export type FellowshipAgeDecision = 'eligible' | 'too_young' | 'too_old' | 'unknown';

export function fellowshipAgeDecision(age: number | null): FellowshipAgeDecision {
  if (age === null) return 'unknown';
  if (age < FELLOWSHIP_MIN_AGE) return 'too_young';
  if (age > FELLOWSHIP_MAX_AGE) return 'too_old';

  return 'eligible';
}

/**
 * A parent or guardian contact is required for anyone under 18.
 * The permission slip is recorded later by East River and does not block the application.
 */
export function requiresGuardianContact(age: number | null): boolean {
  return age !== null && age < 18;
}

export function applicationsOpenLabel(opensAt: Date, timeZone = APPLICATION_TIME_ZONE): string {
  const label = new Intl.DateTimeFormat('en-US', {
    timeZone,
    month: 'short',
    day: 'numeric'
  }).format(opensAt);

  return `Applications open ${label}`;
}

export function formatCalendarDate(instant: Date, timeZone = APPLICATION_TIME_ZONE): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(instant);
}

function zoneWallClockToUtc(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value ?? '0');
  let hour = read('hour');
  if (hour === 24) hour = 0;

  return Date.UTC(read('year'), read('month') - 1, read('day'), hour, read('minute'), read('second'));
}

/**
 * Converts a `datetime-local` value interpreted in `timeZone` to a UTC instant.
 */
export function dateTimeLocalToInstant(value: string, timeZone: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (!isValidCalendarDate(year, month, day) || hour > 23 || minute > 59) return null;

  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const offset = zoneWallClockToUtc(utcGuess, timeZone) - utcGuess.getTime();
  const adjusted = new Date(utcGuess.getTime() - offset);
  const offsetAgain = zoneWallClockToUtc(adjusted, timeZone) - adjusted.getTime();

  return new Date(utcGuess.getTime() - offsetAgain);
}

export function instantToDateTimeLocal(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  let hour = read('hour');
  if (hour === '24') hour = '00';

  return `${read('year')}-${read('month')}-${read('day')}T${hour}:${read('minute')}`;
}

/**
 * Landing accent from an org theme. Empty, default, and blue keep the theme palette.
 * A named theme or a custom hex overrides the accent tokens only.
 */
export function landingAccentFromOrgTheme(theme: string | null | undefined): string | undefined {
  const value = theme?.trim() ?? '';
  if (!value || value === 'blue' || value === 'default') return undefined;
  if (value.startsWith('#')) return HEX_COLOR.test(value) ? value.toLowerCase() : undefined;

  return NAMED_THEME_HEX[value.toLowerCase()];
}

export function isApplicationDocumentKey(organizationId: string, storageKey: string): boolean {
  const prefix = `${organizationId}/applications/`;
  if (!storageKey.startsWith(prefix)) return false;
  if (storageKey.includes('..') || storageKey.includes('\\')) return false;

  return storageKey.length > prefix.length;
}

export function publicDocumentView(document: {
  id: string;
  questionId: string | null;
  fileName: string;
  storageKey?: string;
}): { id: string; questionId: string | null; fileName: string } {
  return {
    id: document.id,
    questionId: document.questionId,
    fileName: document.fileName
  };
}
