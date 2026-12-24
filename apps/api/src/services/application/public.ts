import { randomUUID } from 'node:crypto';

import { db } from '@cio/db/drizzle';
import {
  attachDraftDocuments,
  deleteApplicationDraft,
  getApplicationDraft,
  getAudienceApplicationForm,
  getOrganizationForApplications,
  insertApplicationAnswers,
  insertApplicationConsent,
  insertApplicationDocument,
  insertApplicationDraft,
  insertApplicationSubmission,
  listApplicationQuestions,
  listDraftDocuments,
  saveApplicationDraft,
  updateApplicationConsent
} from '@cio/db/queries/application';
import type { ApplicationQuestionRow } from '@cio/db/queries/application';
import { buildEmailBranding, buildOrgEmailFromName } from '@cio/email';
import { getAppBaseUrl } from '@cio/core/config/dashboard-url';
import {
  APPLICATION_FILE_MAX_BYTES,
  APPLICATION_FILE_MIME_TYPES,
  type ApplicationAudience
} from '@cio/utils/constants/application';
import { ErrorCodes } from '@cio/utils/constants';
import {
  ageAt,
  applicationsOpenLabel,
  calendarDateInTimeZone,
  fellowshipAgeDecision,
  formatCalendarDate,
  isApplicationDocumentKey,
  publicApplicationPhase,
  publicDocumentView,
  requiresGuardianContact,
  type PublicApplicationPhase
} from '@cio/utils/functions/application-eligibility';
import {
  answerText,
  displayApplicationAnswer,
  validateApplicationAnswers,
  type ApplicationAnswerValue,
  type ApplicationQuestionShape
} from '@cio/utils/functions/application-answers';
import {
  eastRiverAgeIneligibleMessage,
  eastRiverApplicationAlertSubject,
  eastRiverApplicationTimeline,
  eastRiverWardOutsideMessage
} from '@cio/utils/constants/east-river-program';
import type { WardLookupResult } from '@cio/utils/functions/application-ward';
import type { TApplicationConsentInput } from '@cio/utils/validation/application';

import { AppError as ApiAppError } from '@api/utils/errors';
import { enqueueTransactionalEmail } from '@api/services/jobs/email-jobs';

import { headDocumentObject, isObjectStorageConfigured, presignApplicationUpload } from './storage';
import { scheduleProofAddressChecks } from './address-check';
import { lookupDcWard } from './ward';
import {
  createGuardianConfirmationToken,
  isApplicationMailConfigured,
  sendGuardianConfirmationEmail
} from './guardian';

const DRAFT_DAYS = 30;

function notFound(message: string): ApiAppError {
  return new ApiAppError(message, ErrorCodes.NOT_FOUND, 404);
}

function notOpen(): ApiAppError {
  return new ApiAppError('Applications are not open.', ErrorCodes.APPLICATION_NOT_OPEN, 403);
}

function questionShape(question: ApplicationQuestionRow): ApplicationQuestionShape {
  return {
    id: question.id,
    type: question.type,
    label: question.label,
    required: question.required,
    options: question.options ?? [],
    config: question.config ?? {}
  };
}

export function toPublicQuestion(question: ApplicationQuestionRow) {
  const config = { ...(question.config ?? {}) };
  delete config.adminNote;

  return {
    id: question.id,
    type: question.type,
    label: question.label,
    description: question.description,
    required: question.required,
    options: question.options ?? [],
    config
  };
}

function phaseFor(
  form: { status: string; opensAt: string; closesAt: string } | null,
  now: Date
): PublicApplicationPhase {
  if (!form) {
    return publicApplicationPhase({
      hasForm: false,
      published: false,
      now,
      opensAt: now,
      closesAt: now
    });
  }

  return publicApplicationPhase({
    hasForm: true,
    published: form.status === 'published',
    now,
    opensAt: new Date(form.opensAt),
    closesAt: new Date(form.closesAt)
  });
}

async function loadAudience(siteName: string, audience: ApplicationAudience) {
  const organization = await getOrganizationForApplications(siteName);
  if (!organization) throw notFound('Organization not found');

  const form = await getAudienceApplicationForm(organization.id, audience);

  return { organization, form };
}

export async function getPublicApplication(siteName: string, audience: ApplicationAudience, now = new Date()) {
  const { form } = await loadAudience(siteName, audience);
  const phase = phaseFor(form, now);
  const opensAt = form ? new Date(form.opensAt) : null;
  const questions = form && phase === 'open' ? await listApplicationQuestions(form.id) : [];

  return {
    phase,
    openLabel: opensAt ? applicationsOpenLabel(opensAt, form?.timezone) : '',
    closedLabel: 'Applications are closed for this cohort.',
    unpublishedLabel: "Applications aren't open yet. Check back soon.",
    missingLabel: 'Applications are not available.',
    form: form
      ? {
          id: form.id,
          audience: form.audience,
          title: form.title,
          description: form.description,
          opensAt: form.opensAt,
          closesAt: form.closesAt,
          timezone: form.timezone,
          consentStatement: phase === 'open' ? form.consentStatement : '',
          sections: form.sections ?? [],
          questions: questions.map(toPublicQuestion)
        }
      : null
  };
}

async function openForm(siteName: string, audience: ApplicationAudience, now = new Date()) {
  const loaded = await loadAudience(siteName, audience);
  if (phaseFor(loaded.form, now) !== 'open' || !loaded.form) throw notOpen();

  return { organization: loaded.organization, form: loaded.form };
}

async function ownedDraft(siteName: string, audience: ApplicationAudience, draftId: string) {
  const { organization, form } = await openForm(siteName, audience);
  const draft = await getApplicationDraft(draftId);
  if (!draft || draft.formId !== form.id) throw notFound('Application draft not found');
  if (new Date(draft.expiresAt).getTime() < Date.now()) throw notFound('Application draft not found');

  return { organization, form, draft };
}

export async function createApplicationDraft(siteName: string, audience: ApplicationAudience) {
  const { form } = await openForm(siteName, audience);
  const expiresAt = new Date(Date.now() + DRAFT_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const draft = await insertApplicationDraft({ formId: form.id, expiresAt });
  if (!draft) throw new ApiAppError('Failed to save application progress', ErrorCodes.INTERNAL_ERROR, 500);

  return { draftId: draft.id, answers: {}, consent: null, documents: [] };
}

export async function readApplicationDraft(siteName: string, audience: ApplicationAudience, draftId: string) {
  const { draft } = await ownedDraft(siteName, audience, draftId);
  const documents = await listDraftDocuments(draft.id);

  return {
    draftId: draft.id,
    answers: draft.answers,
    consent: draft.consent,
    documents: documents.map((document) => publicDocumentView(document))
  };
}

export async function updateApplicationDraft(
  siteName: string,
  audience: ApplicationAudience,
  draftId: string,
  body: { answers: Record<string, ApplicationAnswerValue>; consent?: Record<string, unknown> }
) {
  await ownedDraft(siteName, audience, draftId);
  const saved = await saveApplicationDraft(draftId, {
    answers: body.answers as Record<string, unknown>,
    consent: body.consent ?? null,
    updatedAt: new Date().toISOString()
  });
  if (!saved) throw notFound('Application draft not found');

  return { draftId: saved.id, savedAt: saved.updatedAt };
}

function safeFileName(fileName: string): string {
  const cleaned = fileName
    .replace(/[^a-zA-Z0-9.]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^\.+/, '')
    .toLowerCase()
    .slice(0, 80);
  if (!cleaned.includes('.')) {
    throw new ApiAppError('Add a file extension.', ErrorCodes.FILE_TYPE_NOT_ALLOWED, 400);
  }

  return cleaned;
}

export async function createApplicationUpload(
  siteName: string,
  audience: ApplicationAudience,
  draftId: string,
  body: { questionId: string; fileName: string; contentType: string; byteSize: number }
) {
  if (!isObjectStorageConfigured()) {
    throw new ApiAppError('File storage is not configured.', ErrorCodes.APPLICATION_STORAGE_UNAVAILABLE, 503);
  }

  const { organization, form } = await ownedDraft(siteName, audience, draftId);
  const questions = await listApplicationQuestions(form.id);
  const question = questions.find((item) => item.id === body.questionId);
  if (!question || question.type !== 'file') throw notFound('Question not found');
  if (!(APPLICATION_FILE_MIME_TYPES as readonly string[]).includes(body.contentType)) {
    throw new ApiAppError('Upload a PDF or image.', ErrorCodes.FILE_TYPE_NOT_ALLOWED, 400);
  }

  const maxBytes = question.config?.maxBytes ?? APPLICATION_FILE_MAX_BYTES;
  if (body.byteSize > maxBytes) {
    throw new ApiAppError('That file is too large.', ErrorCodes.VALIDATION_ERROR, 400);
  }

  const storageKey = `${organization.id}/applications/${randomUUID()}-${safeFileName(body.fileName)}`;
  const document = await insertApplicationDocument({
    organizationId: organization.id,
    formId: form.id,
    questionId: question.id,
    draftId,
    storageKey,
    fileName: body.fileName.slice(0, 180),
    contentType: body.contentType,
    byteSize: body.byteSize
  });
  if (!document) throw new ApiAppError('Failed to store application document', ErrorCodes.INTERNAL_ERROR, 500);

  const uploadUrl = await presignApplicationUpload(storageKey, body.contentType, body.byteSize);

  return {
    documentId: document.id,
    uploadUrl,
    document: publicDocumentView(document)
  };
}

function profileValue(
  questions: ApplicationQuestionRow[],
  answers: Record<string, ApplicationAnswerValue>,
  role: string
) {
  const question = questions.find((item) => item.config?.role === role);
  if (!question) return '';

  return answerText(answers[question.id]);
}

function signedOn(at: Date, timeZone: string): string {
  const date = calendarDateInTimeZone(at, timeZone);
  const month = String(date.month).padStart(2, '0');
  const day = String(date.day).padStart(2, '0');

  return `${date.year}-${month}-${day}`;
}

function applicationFromAddress(orgName: string): string {
  const sender = process.env.SMTP_SENDER?.trim();
  if (sender) return sender;

  return buildOrgEmailFromName(orgName);
}

function staffAlertRecipients(): string[] {
  return (process.env.APPLICATION_ALERT_EMAIL ?? '')
    .split(',')
    .map((recipient) => recipient.trim())
    .filter(Boolean);
}

async function sendConfirmation(input: {
  organization: { id: string; name: string; siteName: string; avatarUrl: string | null; theme: string | null };
  email: string;
  name: string;
  formId: string;
  formTitle: string;
  submissionId: string;
  answers: Array<{ label: string; value: string }>;
}): Promise<boolean> {
  if (!input.email || !isApplicationMailConfigured()) return false;

  const fields = {
    applicantName: input.name || 'there',
    formTitle: input.formTitle,
    submissionId: input.submissionId,
    answers: input.answers,
    timeline: eastRiverApplicationTimeline(),
    branding: buildEmailBranding(input.organization)
  };
  const from = applicationFromAddress(input.organization.name);

  try {
    const queued = await enqueueTransactionalEmail('applicationReceived', {
      to: input.email,
      organizationId: input.organization.id,
      from,
      fields
    });
    const alertRecipients = staffAlertRecipients();
    if (alertRecipients.length > 0) {
      const reviewUrl = `${getAppBaseUrl()}/org/${input.organization.siteName}/applications/${input.formId}/submissions/${input.submissionId}`;
      await enqueueTransactionalEmail('applicationStaffAlert', {
        to: alertRecipients,
        organizationId: input.organization.id,
        from,
        subject: eastRiverApplicationAlertSubject(),
        fields: {
          applicantName: input.name || 'Applicant',
          applicantEmail: input.email,
          formTitle: input.formTitle,
          submissionId: input.submissionId,
          reviewUrl,
          branding: fields.branding
        }
      });
    }

    return queued.jobIds.length > 0;
  } catch (error) {
    console.error('application confirmation email failed:', error instanceof Error ? error.name : 'unknown');

    return false;
  }
}

export async function checkWardAddress(
  siteName: string,
  audience: ApplicationAudience,
  address: string,
  lookup: (value: string) => Promise<WardLookupResult> = lookupDcWard
) {
  await openForm(siteName, audience);

  return lookup(address);
}

export async function recordApplicationInterest(
  siteName: string,
  audience: ApplicationAudience,
  body: {
    name: string;
    email: string;
    phone?: string;
    dateOfBirth?: string;
    address?: string;
    reason: 'age' | 'ward';
  },
  now = new Date()
) {
  const { organization, form } = await openForm(siteName, audience);
  const age = body.dateOfBirth ? ageAt(body.dateOfBirth, now, form.timezone) : null;
  const reason = body.reason === 'age' ? eastRiverAgeIneligibleMessage() : eastRiverWardOutsideMessage();
  const addressNote = body.address?.trim() ? ` Address check: ${body.address.trim()}` : '';
  const submittedAt = now.toISOString();
  const created = await insertApplicationSubmission({
    formId: form.id,
    organizationId: organization.id,
    status: 'not_eligible',
    applicantName: body.name,
    applicantEmail: body.email,
    applicantPhone: body.phone?.trim() ?? '',
    applicantDateOfBirth: body.dateOfBirth,
    applicantAgeYears: age,
    consentRequired: false,
    eligibilityDetail: `${reason}${addressNote}`,
    submittedAt
  });
  if (!created) throw new ApiAppError('Failed to save application', ErrorCodes.INTERNAL_ERROR, 500);

  return { submissionId: created.id };
}

export async function submitApplication(
  siteName: string,
  audience: ApplicationAudience,
  draftId: string,
  body: { answers: Record<string, ApplicationAnswerValue>; consent?: TApplicationConsentInput },
  now = new Date(),
  lookupWard: (value: string) => Promise<WardLookupResult> = lookupDcWard
) {
  const { organization, form, draft } = await ownedDraft(siteName, audience, draftId);
  const questions = await listApplicationQuestions(form.id);
  const documents = await listDraftDocuments(draft.id);
  const documentsByQuestion: Record<string, string[]> = {};
  for (const document of documents) {
    if (!document.questionId) continue;

    const ids = documentsByQuestion[document.questionId] ?? [];
    ids.push(document.id);
    documentsByQuestion[document.questionId] = ids;
  }

  const validation = validateApplicationAnswers({
    questions: questions.map(questionShape),
    answers: body.answers,
    documentsByQuestion
  });
  if (validation.errors.length > 0) {
    const first = validation.errors[0];
    if (!first) throw new ApiAppError('Check the form and try again.', ErrorCodes.VALIDATION_ERROR, 400);

    throw new ApiAppError(first.message, ErrorCodes.VALIDATION_ERROR, 400, first.questionId);
  }

  const age = validation.dateOfBirth ? ageAt(validation.dateOfBirth, now, form.timezone) : null;
  if (audience === 'fellow') {
    const ageDecision = fellowshipAgeDecision(age);
    if (ageDecision !== 'eligible') {
      throw new ApiAppError(eastRiverAgeIneligibleMessage(), ErrorCodes.APPLICATION_NOT_ELIGIBLE, 400);
    }

    const addressQuestion = questions.find((question) => question.config?.role === 'home_address');
    if (addressQuestion) {
      const address = answerText(body.answers[addressQuestion.id]);
      const ward = await lookupWard(address);
      if (ward.status === 'unavailable') {
        throw new ApiAppError(ward.message, ErrorCodes.APPLICATION_ADDRESS_UNCONFIRMED, 400, addressQuestion.id);
      }
      if (ward.status !== 'eligible') {
        throw new ApiAppError(ward.message, ErrorCodes.APPLICATION_NOT_ELIGIBLE, 400, addressQuestion.id);
      }
    }
  }

  const guardianContactRequired = audience === 'fellow' && requiresGuardianContact(age);
  const consent = body.consent;
  const guardianName = consent?.guardianName?.trim() ?? '';
  const guardianRelationship = consent?.relationship?.trim() ?? '';
  const guardianEmail = consent?.email?.trim() ?? '';
  const guardianPhone = consent?.phone?.trim() ?? '';
  if (guardianContactRequired && (!guardianName || !guardianRelationship || !guardianEmail || !guardianPhone)) {
    throw new ApiAppError(
      'A parent or guardian contact is required because this applicant is under 18.',
      ErrorCodes.APPLICATION_CONSENT_REQUIRED,
      400
    );
  }

  const referenced = documents.filter((document) =>
    Object.values(body.answers).some((answer) => answer?.documentIds?.includes(document.id))
  );
  if (referenced.length > 0 && !isObjectStorageConfigured()) {
    throw new ApiAppError('File storage is not configured.', ErrorCodes.APPLICATION_STORAGE_UNAVAILABLE, 503);
  }

  for (const document of referenced) {
    if (!isApplicationDocumentKey(organization.id, document.storageKey)) throw notFound('Document not found');

    const head = await headDocumentObject(document.storageKey);
    const maxBytes =
      questions.find((question) => question.id === document.questionId)?.config?.maxBytes ?? APPLICATION_FILE_MAX_BYTES;
    if (!head.exists || head.byteSize < 1 || head.byteSize > maxBytes) {
      throw new ApiAppError(
        'Upload the file again.',
        ErrorCodes.VALIDATION_ERROR,
        400,
        document.questionId ?? undefined
      );
    }
  }

  const applicantName = profileValue(questions, body.answers, 'applicant_name');
  const applicantEmail = profileValue(questions, body.answers, 'applicant_email');
  const applicantPhone = profileValue(questions, body.answers, 'applicant_phone');
  const submittedAt = now.toISOString();
  const submitted = await db.transaction(async (tx) => {
    let guardianConfirmation: { token: string; expiresAt: string } | null = null;
    const created = await insertApplicationSubmission(
      {
        formId: form.id,
        organizationId: organization.id,
        applicantName,
        applicantEmail,
        applicantPhone,
        applicantDateOfBirth: validation.dateOfBirth,
        applicantAgeYears: age,
        consentRequired: guardianContactRequired,
        submittedAt
      },
      tx
    );
    if (!created) throw new ApiAppError('Failed to save application', ErrorCodes.INTERNAL_ERROR, 500);

    const answerRows = questions.map((question) => ({
      submissionId: created.id,
      questionId: question.id,
      questionLabel: question.label,
      questionType: question.type,
      position: question.position,
      value: (body.answers[question.id] ?? {}) as Record<string, unknown>
    }));
    await insertApplicationAnswers(answerRows, tx);

    if (guardianContactRequired && consent) {
      const issued = createGuardianConfirmationToken();
      await insertApplicationConsent(
        {
          submissionId: created.id,
          guardianName,
          relationship: guardianRelationship,
          email: guardianEmail,
          phone: guardianPhone,
          statementText: form.consentStatement,
          signatureName: '',
          signedOn: signedOn(now, form.timezone),
          confirmationTokenHash: issued.tokenHash,
          confirmationExpiresAt: issued.expiresAt
        },
        tx
      );
      guardianConfirmation = {
        token: issued.token,
        expiresAt: issued.expiresAt
      };
    }

    await attachDraftDocuments(draft.id, created.id, tx);
    await deleteApplicationDraft(draft.id, tx);

    return { submission: created, guardianConfirmation };
  });
  const submission = submitted.submission;
  const guardianConfirmation = submitted.guardianConfirmation;

  try {
    await scheduleProofAddressChecks(questions, referenced);
  } catch (error) {
    console.error(
      'application document address check schedule failed:',
      submission.id,
      error instanceof Error ? error.name : 'error'
    );
  }

  const emailAnswers = questions.flatMap((question) => {
    if (question.type === 'file') return [];

    const value = displayApplicationAnswer(body.answers[question.id] ?? {});
    if (!value) return [];

    return [{ label: question.label, value }];
  });
  if (guardianContactRequired && consent) {
    emailAnswers.push(
      { label: 'Parent or guardian name', value: guardianName },
      { label: 'Parent or guardian relationship', value: guardianRelationship },
      { label: 'Parent or guardian email', value: guardianEmail },
      { label: 'Parent or guardian phone', value: guardianPhone }
    );
  }

  if (guardianConfirmation && consent) {
    const sent = await sendGuardianConfirmationEmail({
      organization: {
        id: organization.id,
        name: organization.name,
        siteName: organization.siteName ?? siteName,
        avatarUrl: organization.avatarUrl,
        theme: organization.theme,
        customDomain: organization.customDomain,
        isCustomDomainVerified: organization.isCustomDomainVerified
      },
      guardianName,
      guardianEmail,
      applicantName,
      token: guardianConfirmation.token,
      expiresAt: guardianConfirmation.expiresAt
    });
    if (sent) {
      await updateApplicationConsent(submission.id, { confirmationSentAt: new Date().toISOString() });
    }
  }

  const emailSent = await sendConfirmation({
    organization: {
      id: organization.id,
      name: organization.name,
      siteName: organization.siteName ?? siteName,
      avatarUrl: organization.avatarUrl,
      theme: organization.theme
    },
    email: applicantEmail,
    name: applicantName,
    formId: form.id,
    formTitle: form.title,
    submissionId: submission.id,
    answers: emailAnswers
  });

  return {
    submissionId: submission.id,
    emailSent,
    submittedOn: formatCalendarDate(now, form.timezone)
  };
}
