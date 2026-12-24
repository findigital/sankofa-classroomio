import * as z from 'zod';

import { defineEmail } from '../send';
import { getDefaultTemplate } from '../templates';
import { ZEmailBranding } from '../core/branding';
import { escapeHtml } from '../utils/functions/email-helpers';

export const guardianConsentRequestEmail = defineEmail({
  id: 'guardianConsentRequest',
  subject: 'Please confirm guardian consent for an East River Entrepreneur Fellowship application',
  schema: z.object({
    guardianName: z.string().min(1),
    applicantName: z.string().min(1),
    confirmUrl: z.string().url(),
    expiresAt: z.string().min(1),
    branding: ZEmailBranding
  }),
  render: (fields) => {
    const guardianName = escapeHtml(fields.guardianName);
    const applicantName = escapeHtml(fields.applicantName);
    const confirmUrl = escapeHtml(fields.confirmUrl);
    const expiresAt = escapeHtml(fields.expiresAt);
    const content = `
      <p>Hi ${guardianName},</p>
      <p>${applicantName} listed you as a parent or guardian on an East River Entrepreneur Fellowship application.</p>
      <p>Please review the consent statement and confirm that you agree. This link works once and expires on ${expiresAt}.</p>
      <p><a href="${confirmUrl}">Review and confirm consent</a></p>
    `;

    return getDefaultTemplate(content, fields.branding);
  }
});
