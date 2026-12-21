import { z } from 'zod';

import {
  APPLICATION_AUDIENCES,
  APPLICATION_FILE_MIME_TYPES,
  APPLICATION_FORM_STATUSES,
  APPLICATION_QUESTION_ROLES,
  APPLICATION_QUESTION_TYPES,
  APPLICATION_SUBMISSION_STATUSES
} from '../../constants/application';

export const ZApplicationAnswerValue = z.object({
  text: z.string().max(8000).optional(),
  choices: z.array(z.string().max(300)).max(20).optional(),
  checked: z.boolean().optional(),
  date: z.string().max(10).optional(),
  documentIds: z.array(z.string().uuid()).max(3).optional()
});

export const ZApplicationConsentInput = z.object({
  guardianName: z.string().trim().min(1).max(200),
  relationship: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(7).max(40),
  accepted: z.literal(true).optional(),
  signatureName: z.string().trim().max(200).optional()
});

export const ZApplicationConsentDraft = z.object({
  guardianName: z.string().trim().max(200).optional(),
  relationship: z.string().trim().max(120).optional(),
  email: z.union([z.literal(''), z.string().trim().email().max(320)]).optional(),
  phone: z.string().trim().max(40).optional(),
  accepted: z.boolean().optional(),
  signatureName: z.string().trim().max(200).optional()
});

export const ZCheckWardAddress = z.object({
  address: z.string().trim().min(8).max(500)
});

export const ZRecordApplicationInterest = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().max(40).optional(),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  address: z.string().trim().max(500).optional(),
  reason: z.enum(['age', 'ward'])
});

export const ZPublicApplicationParams = z.object({
  siteName: z.string().trim().min(1).max(80),
  audience: z.enum(APPLICATION_AUDIENCES)
});

export const ZPublicDraftParams = ZPublicApplicationParams.extend({
  draftId: z.string().uuid()
});

export const ZSaveApplicationDraft = z.object({
  answers: z.record(z.string(), ZApplicationAnswerValue),
  consent: ZApplicationConsentDraft.optional()
});

export const ZSubmitApplication = z.object({
  answers: z.record(z.string(), ZApplicationAnswerValue),
  consent: ZApplicationConsentInput.optional()
});

export const ZApplicationUploadRequest = z.object({
  questionId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(180),
  contentType: z.enum(APPLICATION_FILE_MIME_TYPES),
  byteSize: z.number().int().positive()
});

export const ZApplicationSection = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[a-z0-9_-]+$/),
  title: z.string().trim().min(1).max(80)
});

export const ZApplicationQuestionConfig = z.object({
  role: z.enum(APPLICATION_QUESTION_ROLES).optional(),
  section: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[a-z0-9_-]+$/)
    .optional(),
  maxSelections: z.number().int().min(1).max(20).optional(),
  maxBytes: z.number().int().positive().optional(),
  adminNote: z.string().max(500).optional(),
  showWhenQuestionId: z.string().uuid().optional(),
  showWhenChoice: z.string().trim().min(1).max(300).optional()
});

export const ZApplicationQuestionWrite = z.object({
  id: z.string().uuid().optional(),
  type: z.enum(APPLICATION_QUESTION_TYPES),
  label: z.string().trim().min(1).max(500),
  description: z.string().max(2000).optional(),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(300)).max(40),
  config: ZApplicationQuestionConfig.optional()
});

export const ZCreateApplicationForm = z.object({
  audience: z.enum(APPLICATION_AUDIENCES),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(4000).optional(),
  opensAt: z.string().min(1),
  closesAt: z.string().min(1),
  timezone: z.string().trim().min(1).max(80).optional(),
  consentStatement: z.string().trim().min(1).max(4000).optional()
});

export const ZUpdateApplicationForm = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(4000),
  opensAt: z.string().min(1),
  closesAt: z.string().min(1),
  timezone: z.string().trim().min(1).max(80),
  status: z.enum(APPLICATION_FORM_STATUSES),
  consentStatement: z.string().trim().min(1).max(4000),
  sections: z.array(ZApplicationSection).max(20).optional(),
  questions: z.array(ZApplicationQuestionWrite).max(80)
});

export const ZApplicationFormParams = z.object({
  formId: z.string().uuid()
});

export const ZApplicationSubmissionParams = z.object({
  formId: z.string().uuid(),
  submissionId: z.string().uuid()
});

export const ZApplicationSubmissionListQuery = z.object({
  status: z.enum(APPLICATION_SUBMISSION_STATUSES).optional(),
  q: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional()
});

export const ZUpdateApplicationSubmission = z.object({
  status: z.enum(APPLICATION_SUBMISSION_STATUSES).optional(),
  internalNotes: z.string().max(8000).optional(),
  guardianPermissionSlipCompleted: z.boolean().optional()
});

export const ZApplicationDocumentParams = z.object({
  documentId: z.string().uuid()
});

export const ZVerifyApplicationDocumentParams = z.object({
  formId: z.string().uuid(),
  submissionId: z.string().uuid(),
  documentId: z.string().uuid()
});

export const ZGuardianConsentParams = z.object({
  siteName: z.string().trim().min(1).max(80),
  token: z.string().trim().min(20).max(200)
});

export const ZConfirmGuardianConsent = z.object({
  confirmedName: z.string().trim().min(1).max(200)
});

export type TApplicationAnswerValue = z.infer<typeof ZApplicationAnswerValue>;
export type TApplicationConsentInput = z.infer<typeof ZApplicationConsentInput>;
export type TUpdateApplicationForm = z.infer<typeof ZUpdateApplicationForm>;
export type TCreateApplicationForm = z.infer<typeof ZCreateApplicationForm>;
