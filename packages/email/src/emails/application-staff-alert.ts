import * as z from 'zod';

import { defineEmail } from '../send';
import { getDefaultTemplate } from '../templates';
import { ZEmailBranding } from '../core/branding';
import { eastRiverApplicationAlertSubject } from '@cio/utils/constants/east-river-program';
import { escapeHtml } from '../utils/functions/email-helpers';

export const applicationStaffAlertEmail = defineEmail({
  id: 'applicationStaffAlert',
  subject: eastRiverApplicationAlertSubject(),
  schema: z.object({
    applicantName: z.string().min(1),
    applicantEmail: z.string().min(1),
    formTitle: z.string().min(1),
    submissionId: z.string().min(1),
    reviewUrl: z.string().url(),
    branding: ZEmailBranding
  }),
  render: (fields) => {
    const applicantName = escapeHtml(fields.applicantName);
    const applicantEmail = escapeHtml(fields.applicantEmail);
    const formTitle = escapeHtml(fields.formTitle);
    const submissionId = escapeHtml(fields.submissionId);
    const reviewUrl = escapeHtml(fields.reviewUrl);
    const content = `
      <p>A new ${formTitle} was submitted.</p>
      <p><strong>${applicantName}</strong><br />${applicantEmail}</p>
      <p>Reference number: <strong>${submissionId}</strong></p>
      <p><a href="${reviewUrl}">Open the application</a></p>
    `;

    return getDefaultTemplate(content, fields.branding);
  }
});
