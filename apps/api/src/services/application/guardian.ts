import { createHash, randomBytes } from 'node:crypto';

import {
  getApplicationConsent,
  getApplicationForm,
  getApplicationSubmission,
  confirmGuardianConsentRecord,
  getGuardianConsentByTokenHash,
  getOrganizationForApplicationsById,
  updateApplicationConsent
} from '@cio/db/queries/application';
import { buildEmailBranding, buildOrgEmailFromName } from '@cio/email';
import { getDashboardBaseUrl } from '@cio/core/config/dashboard-url';
import { canonicalEastRiverSiteName } from '@cio/utils/constants/east-river-program';
import { ErrorCodes } from '@cio/utils/constants';

import { AppError as ApiAppError } from '@api/utils/errors';
import { enqueueTransactionalEmail } from '@api/services/jobs/email-jobs';

const CONFIRMATION_DAYS = 14;

type GuardianOrg = {
  id: string;
  name: string;
  siteName: string;
  avatarUrl: string | null;
  theme: string | null;
  customDomain: string | null;
  isCustomDomainVerified: boolean | null;
};

export function isApplicationMailConfigured(): boolean {
  if (process.env.ZOHO_TOKEN?.trim()) return true;

  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASSWORD?.trim());
}

export function createGuardianConfirmationToken(): { token: string; tokenHash: string; expiresAt: string } {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + CONFIRMATION_DAYS * 24 * 60 * 60 * 1000).toISOString();

  return { token, tokenHash: hashGuardianToken(token), expiresAt };
}

export function hashGuardianToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function notFound(message: string): ApiAppError {
  return new ApiAppError(message, ErrorCodes.NOT_FOUND, 404);
}

function guardianConsentUrl(org: GuardianOrg, token: string): string {
  const url = new URL('/guardian-consent', getDashboardBaseUrl(org));
  url.searchParams.set('token', token);
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    url.searchParams.set('org', org.siteName);
  }

  return url.toString();
}

function expiryLabel(expiresAt: string): string {
  return new Date(expiresAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function applicationFromAddress(orgName: string): string {
  const sender = process.env.SMTP_SENDER?.trim();
  if (sender) return sender;

  return buildOrgEmailFromName(orgName);
}

export async function sendGuardianConfirmationEmail(input: {
  organization: GuardianOrg;
  guardianName: string;
  guardianEmail: string;
  applicantName: string;
  token: string;
  expiresAt: string;
}): Promise<boolean> {
  if (!input.guardianEmail || !isApplicationMailConfigured()) return false;

  const confirmUrl = guardianConsentUrl(input.organization, input.token);
  const from = applicationFromAddress(input.organization.name);

  try {
    const queued = await enqueueTransactionalEmail('guardianConsentRequest', {
      to: input.guardianEmail,
      organizationId: input.organization.id,
      from,
      fields: {
        guardianName: input.guardianName,
        applicantName: input.applicantName || 'the applicant',
        confirmUrl,
        expiresAt: expiryLabel(input.expiresAt),
        branding: buildEmailBranding(input.organization)
      }
    });

    return queued.jobIds.length > 0;
  } catch (error) {
    console.error('guardian confirmation email failed:', error instanceof Error ? error.name : 'unknown');

    return false;
  }
}

async function consentForToken(siteName: string, token: string) {
  const row = await getGuardianConsentByTokenHash(hashGuardianToken(token));
  if (!row) throw notFound('This confirmation link is invalid or has already been used.');

  const storedSiteName = row.siteName ?? '';
  const requested = canonicalEastRiverSiteName(siteName);
  const stored = canonicalEastRiverSiteName(storedSiteName);
  if (requested !== stored && siteName !== storedSiteName) {
    throw notFound('This confirmation link is invalid or has already been used.');
  }

  return row;
}

export async function readGuardianConsent(siteName: string, token: string) {
  const row = await consentForToken(siteName, token);
  if (row.consent.confirmedAt) {
    throw new ApiAppError('This consent has already been confirmed.', ErrorCodes.VALIDATION_ERROR, 409);
  }

  const expiresAt = row.consent.confirmationExpiresAt;
  if (!expiresAt || new Date(expiresAt).getTime() <= Date.now()) {
    throw new ApiAppError('This confirmation link has expired.', ErrorCodes.VALIDATION_ERROR, 410);
  }

  return {
    applicantName: row.applicantName,
    guardianName: row.consent.guardianName,
    statementText: row.consent.statementText,
    expiresAt
  };
}

export async function confirmGuardianConsent(siteName: string, token: string, confirmedName: string) {
  const row = await consentForToken(siteName, token);
  if (row.consent.confirmedAt) {
    throw new ApiAppError('This consent has already been confirmed.', ErrorCodes.VALIDATION_ERROR, 409);
  }

  const expiresAt = row.consent.confirmationExpiresAt;
  if (!expiresAt || new Date(expiresAt).getTime() <= Date.now()) {
    throw new ApiAppError('This confirmation link has expired.', ErrorCodes.VALIDATION_ERROR, 410);
  }

  const confirmedAt = new Date().toISOString();
  const updated = await confirmGuardianConsentRecord({
    submissionId: row.consent.submissionId,
    tokenHash: hashGuardianToken(token),
    confirmedAt,
    confirmedName
  });
  if (!updated) throw notFound('This confirmation link is invalid or has already been used.');

  return {
    confirmedAt,
    confirmedName,
    applicantName: row.applicantName
  };
}

export async function resendGuardianConfirmation(organizationId: string, formId: string, submissionId: string) {
  const submission = await getApplicationSubmission(organizationId, formId, submissionId);
  if (!submission) throw notFound('Application not found');

  const form = await getApplicationForm(organizationId, formId);
  if (!form) throw notFound('Application form not found');

  const consent = await getApplicationConsent(submission.id);
  if (!consent) throw notFound('Guardian contact is not on file.');
  if (consent.confirmedAt) {
    throw new ApiAppError('Guardian consent is already confirmed.', ErrorCodes.VALIDATION_ERROR, 409);
  }

  const organization = await getOrganizationForApplicationsById(organizationId);
  if (!organization || form.organizationId !== organizationId) throw notFound('Organization not found');

  const issued = createGuardianConfirmationToken();
  const updated = await updateApplicationConsent(submission.id, {
    confirmationTokenHash: issued.tokenHash,
    confirmationExpiresAt: issued.expiresAt
  });
  if (!updated) throw notFound('Guardian contact is not on file.');

  const sent = await sendGuardianConfirmationEmail({
    organization: {
      id: organization.id,
      name: organization.name,
      siteName: organization.siteName ?? '',
      avatarUrl: organization.avatarUrl,
      theme: organization.theme,
      customDomain: organization.customDomain,
      isCustomDomainVerified: organization.isCustomDomainVerified
    },
    guardianName: consent.guardianName,
    guardianEmail: consent.email,
    applicantName: submission.applicantName,
    token: issued.token,
    expiresAt: issued.expiresAt
  });

  if (sent) {
    await updateApplicationConsent(submission.id, { confirmationSentAt: new Date().toISOString() });
  }

  return {
    sent,
    mailConfigured: isApplicationMailConfigured(),
    expiresAt: issued.expiresAt
  };
}
