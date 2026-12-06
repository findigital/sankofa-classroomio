import * as z from 'zod';

import { defineEmail } from '../send';
import { getDefaultTemplate } from '../templates';
import { ZEmailBranding } from '../core/branding';
import { escapeHtml } from '../utils/functions/email-helpers';

export const applicationReceivedEmail = defineEmail({
  id: 'applicationReceived',
  subject: 'We received your application',
  schema: z.object({
    applicantName: z.string().min(1),
    formTitle: z.string().min(1),
    submissionId: z.string().min(1),
    branding: ZEmailBranding
  }),
  render: (fields) => {
    const name = escapeHtml(fields.applicantName);
    const formTitle = escapeHtml(fields.formTitle);
    const submissionId = escapeHtml(fields.submissionId);
    const content = `
      <p>Hi ${name},</p>
      <p>We received your ${formTitle}.</p>
      <p>Your reference number is <strong>${submissionId}</strong>. Keep it if you need to ask about your application.</p>
    `;

    return getDefaultTemplate(content, fields.branding);
  }
});
