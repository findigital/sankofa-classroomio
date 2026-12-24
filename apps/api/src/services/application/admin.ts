import { type DbOrTxClient, db } from '@cio/db/drizzle';
import {
  deleteApplicationQuestions,
  getApplicationConsent,
  getApplicationDocument,
  getApplicationForm,
  getApplicationSubmission,
  insertApplicationForm,
  insertApplicationQuestion,
  listApplicationAnswers,
  listApplicationForms,
  listApplicationQuestions,
  listApplicationSubmissions,
  listSubmissionAddressCheckStatuses,
  listSubmissionDocuments,
  questionIdsWithAnswers,
  verifyApplicationDocument,
  updateApplicationForm,
  updateApplicationQuestion,
  updateApplicationSubmission
} from '@cio/db/queries/application';
import {
  APPLICATION_TIME_ZONE,
  DEFAULT_GUARDIAN_CONSENT_STATEMENT,
  type ApplicationSubmissionStatus
} from '@cio/utils/constants/application';
import { ErrorCodes } from '@cio/utils/constants';
import { isUniqueConstraintViolation } from '@cio/utils/errors';
import { isApplicationDocumentKey, publicDocumentView } from '@cio/utils/functions/application-eligibility';
import { displayYesNo } from '@cio/utils/functions/application-answers';
import { normalizeApplicationSections } from '@cio/utils/functions/application-steps';
import type { TCreateApplicationForm, TUpdateApplicationForm } from '@cio/utils/validation/application';

import { AppError } from '@api/utils/errors';

import { readDocumentObject } from './storage';

function notFound(message: string): AppError {
  return new AppError(message, ErrorCodes.NOT_FOUND, 404);
}

function parseInstant(value: string, field: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError('Enter a valid date.', ErrorCodes.VALIDATION_ERROR, 400, field);
  }

  return parsed.toISOString();
}

function assertTimeZone(timeZone: string) {
  try {
    Intl.DateTimeFormat('en-US', { timeZone });
  } catch {
    throw new AppError('Enter a valid time zone.', ErrorCodes.VALIDATION_ERROR, 400, 'timezone');
  }
}

function assertWindow(opensAt: string, closesAt: string) {
  if (new Date(opensAt).getTime() >= new Date(closesAt).getTime()) {
    throw new AppError('The close date must be after the open date.', ErrorCodes.VALIDATION_ERROR, 400, 'closesAt');
  }
}

export async function listForms(organizationId: string) {
  const forms = await listApplicationForms(organizationId);

  return forms.map((form) => ({
    id: form.id,
    audience: form.audience,
    title: form.title,
    description: form.description,
    opensAt: form.opensAt,
    closesAt: form.closesAt,
    status: form.status,
    timezone: form.timezone,
    updatedAt: form.updatedAt
  }));
}

export async function createForm(organizationId: string, body: TCreateApplicationForm) {
  const timezone = body.timezone?.trim() || APPLICATION_TIME_ZONE;
  assertTimeZone(timezone);
  const opensAt = parseInstant(body.opensAt, 'opensAt');
  const closesAt = parseInstant(body.closesAt, 'closesAt');
  assertWindow(opensAt, closesAt);

  const form = await insertApplicationForm({
    organizationId,
    audience: body.audience,
    title: body.title,
    description: body.description?.trim() ?? '',
    opensAt,
    closesAt,
    status: 'draft',
    consentStatement: body.consentStatement?.trim() || DEFAULT_GUARDIAN_CONSENT_STATEMENT,
    timezone
  });
  if (!form) throw new AppError('Failed to create application form', ErrorCodes.INTERNAL_ERROR, 500);

  await insertApplicationQuestion({
    formId: form.id,
    position: 1,
    type: 'short_text',
    label: 'Full name',
    description: '',
    required: true,
    options: [],
    config: { role: 'applicant_name' }
  });

  return getForm(organizationId, form.id);
}

export async function getForm(organizationId: string, formId: string) {
  const form = await getApplicationForm(organizationId, formId);
  if (!form) throw notFound('Application form not found');

  const questions = await listApplicationQuestions(form.id);

  return { ...form, questions };
}

export async function saveForm(organizationId: string, formId: string, body: TUpdateApplicationForm) {
  assertTimeZone(body.timezone);
  const opensAt = parseInstant(body.opensAt, 'opensAt');
  const closesAt = parseInstant(body.closesAt, 'closesAt');
  assertWindow(opensAt, closesAt);
  const existing = await getApplicationForm(organizationId, formId);
  if (!existing) throw notFound('Application form not found');

  try {
    await db.transaction(async (tx) => {
      const updated = await updateApplicationForm(
        organizationId,
        formId,
        {
          title: body.title,
          description: body.description,
          opensAt,
          closesAt,
          status: body.status,
          consentStatement: body.consentStatement,
          timezone: body.timezone,
          updatedAt: new Date().toISOString(),
          ...(body.sections !== undefined ? { sections: body.sections } : {})
        },
        tx
      );
      if (!updated) throw notFound('Application form not found');

      await replaceQuestions(formId, body.questions, tx);
    });
  } catch (error) {
    if (isUniqueConstraintViolation(error)) {
      throw new AppError(
        'Unpublish the other form for this audience first.',
        ErrorCodes.VALIDATION_ERROR,
        409,
        'status'
      );
    }

    throw error;
  }

  return getForm(organizationId, formId);
}

async function replaceQuestions(formId: string, questions: TUpdateApplicationForm['questions'], tx: DbOrTxClient) {
  const existing = await listApplicationQuestions(formId, tx);
  const answered = new Set(
    await questionIdsWithAnswers(
      existing.map((question) => question.id),
      tx
    )
  );
  const kept = new Set(questions.flatMap((question) => (question.id ? [question.id] : [])));
  const removed = existing.filter((question) => !kept.has(question.id));
  const blocked = removed.find((question) => answered.has(question.id));
  if (blocked) {
    throw new AppError(
      'A question that already has answers cannot be deleted.',
      ErrorCodes.VALIDATION_ERROR,
      400,
      blocked.id
    );
  }

  await deleteApplicationQuestions(
    formId,
    removed.map((question) => question.id),
    tx
  );

  for (let index = 0; index < questions.length; index += 1) {
    const question = questions[index];
    if (!question) continue;

    const previous = question.id ? existing.find((item) => item.id === question.id) : undefined;
    const section = question.config?.section ?? previous?.config?.section;
    const values = {
      position: index + 1,
      type: question.type,
      label: question.label,
      description: question.description?.trim() ?? '',
      required: question.required,
      options: choiceOptions(question),
      config: {
        ...(question.config ?? {}),
        ...(section ? { section } : {})
      }
    };
    if (previous && answered.has(previous.id) && previous.type !== question.type) {
      throw new AppError(
        'A question that already has answers cannot change type.',
        ErrorCodes.VALIDATION_ERROR,
        400,
        previous.id
      );
    }

    if (previous) {
      await updateApplicationQuestion(formId, previous.id, values, tx);
    } else {
      await insertApplicationQuestion({ formId, ...values }, tx);
    }
  }
}

function choiceOptions(question: TUpdateApplicationForm['questions'][number]): string[] {
  if (question.type !== 'single_choice' && question.type !== 'multi_choice') return [];

  return question.options;
}

export async function listSubmissions(
  organizationId: string,
  formId: string,
  query: { status?: ApplicationSubmissionStatus; q?: string; page?: number; limit?: number }
) {
  const form = await getApplicationForm(organizationId, formId);
  if (!form) throw notFound('Application form not found');

  const page = query.page ?? 1;
  const limit = query.limit ?? 50;
  const { rows, total } = await listApplicationSubmissions(organizationId, formId, {
    status: query.status,
    q: query.q,
    limit,
    offset: (page - 1) * limit
  });
  const checks = await listSubmissionAddressCheckStatuses(rows.map((row) => row.id));
  const addressCheckBySubmission = new Map<string, string>();
  for (const check of checks) {
    if (!check.submissionId || !check.addressCheckStatus || addressCheckBySubmission.has(check.submissionId)) continue;

    addressCheckBySubmission.set(check.submissionId, check.addressCheckStatus);
  }

  return {
    form: { id: form.id, title: form.title, audience: form.audience },
    submissions: rows.map((row) => ({
      ...submissionSummary(row),
      addressCheckStatus: addressCheckBySubmission.get(row.id) ?? null
    })),
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
  };
}

function submissionSummary(row: {
  id: string;
  status: ApplicationSubmissionStatus;
  applicantName: string;
  applicantEmail: string;
  applicantAgeYears: number | null;
  consentRequired: boolean;
  guardianPermissionSlipCompleted: boolean;
  eligibilityDetail: string;
  submittedAt: string;
}) {
  return {
    id: row.id,
    status: row.status,
    applicantName: row.applicantName,
    applicantEmail: row.applicantEmail,
    applicantAgeYears: row.applicantAgeYears,
    consentRequired: row.consentRequired,
    guardianPermissionSlipCompleted: row.guardianPermissionSlipCompleted,
    eligibilityDetail: row.eligibilityDetail,
    submittedAt: row.submittedAt
  };
}

export async function getSubmission(organizationId: string, formId: string, submissionId: string) {
  const submission = await getApplicationSubmission(organizationId, formId, submissionId);
  if (!submission) throw notFound('Application not found');

  const [form, questions, answers, consent, documents] = await Promise.all([
    getApplicationForm(organizationId, formId),
    listApplicationQuestions(formId),
    listApplicationAnswers(submission.id),
    getApplicationConsent(submission.id),
    listSubmissionDocuments(submission.id)
  ]);
  const sections = normalizeApplicationSections(form?.sections);
  const sectionTitle = new Map(sections.map((section) => [section.key, section.title]));
  const sectionKey = new Map(questions.map((question) => [question.id, question.config?.section ?? '']));

  return {
    submission,
    sections,
    answers: answers.map((answer) => {
      const key = answer.questionId ? (sectionKey.get(answer.questionId) ?? '') : '';

      return {
        ...answer,
        sectionKey: key,
        sectionTitle: key ? (sectionTitle.get(key) ?? '') : ''
      };
    }),
    consent: consent
      ? {
          guardianName: consent.guardianName,
          relationship: consent.relationship,
          email: consent.email,
          phone: consent.phone,
          statementText: consent.statementText,
          confirmedAt: consent.confirmedAt,
          confirmedName: consent.confirmedName,
          confirmationSentAt: consent.confirmationSentAt,
          confirmationExpiresAt: consent.confirmationExpiresAt
        }
      : null,
    documents: documents.map((document) => ({
      ...publicDocumentView(document),
      contentType: document.contentType,
      byteSize: document.byteSize,
      addressCheckStatus: document.addressCheckStatus,
      extractedAddress: document.extractedAddress,
      addressWard: document.addressWard,
      addressConfidence: document.addressConfidence,
      addressTextSource: document.addressTextSource,
      addressCheckedAt: document.addressCheckedAt,
      addressVerifiedAt: document.addressVerifiedAt
    }))
  };
}

export async function verifySubmissionDocument(
  organizationId: string,
  formId: string,
  submissionId: string,
  documentId: string,
  verifiedBy: string
) {
  const submission = await getApplicationSubmission(organizationId, formId, submissionId);
  if (!submission) throw notFound('Application not found');

  const verifiedAt = new Date().toISOString();
  const updated = await verifyApplicationDocument(documentId, organizationId, submissionId, verifiedBy, verifiedAt);
  if (!updated) throw notFound('Document not found');

  return {
    documentId: updated.id,
    addressVerifiedAt: updated.addressVerifiedAt
  };
}

export async function saveSubmission(
  organizationId: string,
  formId: string,
  submissionId: string,
  body: { status?: ApplicationSubmissionStatus; internalNotes?: string; guardianPermissionSlipCompleted?: boolean }
) {
  const updated = await updateApplicationSubmission(organizationId, formId, submissionId, body);
  if (!updated) throw notFound('Application not found');

  return updated;
}

function answerCell(value: Record<string, unknown>, fileNames: string[]): string {
  if (typeof value.text === 'string' && value.text.trim()) return displayYesNo(value.text.trim());
  if (Array.isArray(value.choices)) return value.choices.map(String).join('; ');
  if (value.checked === true) return 'Yes';
  if (value.checked === false) return 'No';
  if (typeof value.date === 'string') return value.date;
  if (fileNames.length > 0) return fileNames.join('; ');

  return '';
}

export async function exportSubmissions(organizationId: string, formId: string, status?: ApplicationSubmissionStatus) {
  const form = await getApplicationForm(organizationId, formId);
  if (!form) throw notFound('Application form not found');

  const { rows } = await listApplicationSubmissions(organizationId, formId, { status, limit: 5000, offset: 0 });
  const detailed = [];
  for (const row of rows) {
    const answers = await listApplicationAnswers(row.id);
    const consent = await getApplicationConsent(row.id);
    const documents = await listSubmissionDocuments(row.id);
    detailed.push({ row, answers, consent, documents });
  }

  const questionLabels = new Map<string, string>();
  for (const item of detailed) {
    for (const answer of item.answers) {
      questionLabels.set(answer.questionLabel, answer.questionLabel);
    }
  }
  const labels = [...questionLabels.keys()];
  const header = [
    'Submitted at',
    'Status',
    'Name',
    'Email',
    'Phone',
    'Age',
    'Consent',
    'Guardian permission slip',
    'Eligibility detail',
    'Internal notes',
    ...labels
  ];
  const lines = [header.map(csvCell).join(',')];
  for (const item of detailed) {
    const consentLabel = item.row.consentRequired
      ? item.consent?.confirmedAt
        ? 'Confirmed by guardian'
        : item.row.guardianPermissionSlipCompleted
          ? 'Recorded manually'
          : item.consent
            ? 'Pending guardian confirmation'
            : 'Missing'
      : 'Not required';
    const slipLabel =
      item.row.applicantAgeYears !== null && item.row.applicantAgeYears < 18
        ? item.row.guardianPermissionSlipCompleted
          ? 'Yes'
          : 'No'
        : '';
    const cells = [
      item.row.submittedAt,
      item.row.status,
      item.row.applicantName,
      item.row.applicantEmail,
      item.row.applicantPhone,
      item.row.applicantAgeYears === null ? '' : String(item.row.applicantAgeYears),
      consentLabel,
      slipLabel,
      item.row.eligibilityDetail,
      item.row.internalNotes,
      ...labels.map((label) => {
        const answer = item.answers.find((entry) => entry.questionLabel === label);
        const names = item.documents
          .filter((document) => document.questionId && document.questionId === answer?.questionId)
          .map((document) => document.fileName);

        return answerCell((answer?.value as Record<string, unknown> | undefined) ?? {}, names);
      })
    ];
    lines.push(cells.map(csvCell).join(','));
  }

  return { fileName: `${form.audience}-applications.csv`, csv: lines.join('\n') };
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;

  return value;
}

/**
 * Returns private document bytes for an org admin. A mismatched organization is a not-found,
 * and the storage key is never returned.
 */
export async function readAdminApplicationDocument(organizationId: string, documentId: string) {
  const document = await getApplicationDocument(documentId);
  if (!document || document.organizationId !== organizationId) throw notFound('Document not found');
  if (!isApplicationDocumentKey(organizationId, document.storageKey)) throw notFound('Document not found');

  const file = await readDocumentObject(document.storageKey);
  if (!file) throw notFound('Document not found');

  return {
    fileName: document.fileName,
    contentType: file.contentType || document.contentType,
    bytes: file.bytes
  };
}
