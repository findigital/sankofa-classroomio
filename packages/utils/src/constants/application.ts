import { eastRiverGuardianConsent } from './east-river-program';

export const APPLICATION_AUDIENCES = ['fellow', 'mentor'] as const;
export type ApplicationAudience = (typeof APPLICATION_AUDIENCES)[number];

export const APPLICATION_FORM_STATUSES = ['draft', 'published'] as const;
export type ApplicationFormStatus = (typeof APPLICATION_FORM_STATUSES)[number];

export const APPLICATION_QUESTION_TYPES = [
  'short_text',
  'long_text',
  'single_choice',
  'multi_choice',
  'date',
  'email',
  'phone',
  'file',
  'yes_no',
  'certification'
] as const;
export type ApplicationQuestionType = (typeof APPLICATION_QUESTION_TYPES)[number];

export const APPLICATION_SUBMISSION_STATUSES = [
  'new',
  'reviewing',
  'accepted',
  'waitlisted',
  'declined',
  'not_eligible'
] as const;
export type ApplicationSubmissionStatus = (typeof APPLICATION_SUBMISSION_STATUSES)[number];

export const APPLICATION_QUESTION_ROLES = [
  'date_of_birth',
  'applicant_name',
  'applicant_email',
  'applicant_phone',
  'home_address',
  'proof_of_address'
] as const;

export const DOCUMENT_ADDRESS_CHECK_STATUSES = [
  'checking',
  'match',
  'different',
  'not_ward_7',
  'unreadable',
  'unavailable'
] as const;
export type DocumentAddressCheckStatus = (typeof DOCUMENT_ADDRESS_CHECK_STATUSES)[number];

export const DOCUMENT_ADDRESS_TEXT_SOURCES = ['pdf_text', 'ocr'] as const;
export type DocumentAddressTextSource = (typeof DOCUMENT_ADDRESS_TEXT_SOURCES)[number];

export const FELLOWSHIP_MIN_AGE = 16;
export const FELLOWSHIP_MAX_AGE = 24;

export const DEFAULT_APPLICATION_DOCUMENT_RETENTION_DAYS = 90;
export type ApplicationQuestionRole = (typeof APPLICATION_QUESTION_ROLES)[number];

export const APPLICATION_FILE_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;

export const APPLICATION_FILE_MAX_BYTES = 10 * 1024 * 1024;

export const APPLICATION_TIME_ZONE = 'America/New_York';

export const DEFAULT_GUARDIAN_CONSENT_STATEMENT = eastRiverGuardianConsent();

export const FELLOW_APPLICATION_FORM_ID = 'c0e2f001-0000-4000-8000-000000000001';
export const MENTOR_APPLICATION_FORM_ID = 'c0e2f001-0000-4000-8000-000000000002';

export const FELLOW_APPLICATION_OPENS_AT = '2026-12-18T05:00:00.000Z';
export const FELLOW_APPLICATION_CLOSES_AT = '2027-01-20T04:59:59.999Z';
