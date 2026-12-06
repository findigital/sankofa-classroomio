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

export const APPLICATION_SUBMISSION_STATUSES = ['new', 'reviewing', 'accepted', 'waitlisted', 'declined'] as const;
export type ApplicationSubmissionStatus = (typeof APPLICATION_SUBMISSION_STATUSES)[number];

export const APPLICATION_QUESTION_ROLES = [
  'date_of_birth',
  'applicant_name',
  'applicant_email',
  'applicant_phone'
] as const;
export type ApplicationQuestionRole = (typeof APPLICATION_QUESTION_ROLES)[number];

export const APPLICATION_FILE_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;

export const APPLICATION_FILE_MAX_BYTES = 10 * 1024 * 1024;

export const APPLICATION_TIME_ZONE = 'America/New_York';

export const DEFAULT_GUARDIAN_CONSENT_STATEMENT =
  'I am the parent or guardian of this applicant. I consent to their participation in the East River Entrepreneur Fellowship application and to East River contacting me about this application. The information I provided is accurate.';

export const FELLOW_APPLICATION_FORM_ID = 'c0e2f001-0000-4000-8000-000000000001';
export const MENTOR_APPLICATION_FORM_ID = 'c0e2f001-0000-4000-8000-000000000002';

export const FELLOW_APPLICATION_OPENS_AT = '2026-12-18T05:00:00.000Z';
export const FELLOW_APPLICATION_CLOSES_AT = '2027-01-20T04:59:59.999Z';
