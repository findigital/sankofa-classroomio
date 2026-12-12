import * as z from 'zod';

import { defineEmail } from '../send';
import { getDefaultTemplate } from '../templates';
import { ZEmailBranding } from '../core/branding';
import { eastRiverApplicationReceivedSubject } from '@cio/utils/constants/east-river-program';
import { escapeHtml } from '../utils/functions/email-helpers';

export const applicationReceivedEmail = defineEmail({
  id: 'applicationReceived',
  subject: eastRiverApplicationReceivedSubject(),
  schema: z.object({
    applicantName: z.string().min(1),
    formTitle: z.string().min(1),
    submissionId: z.string().min(1),
    answers: z
      .array(z.object({ label: z.string(), value: z.string() }))
      .max(80)
      .default([]),
    timeline: z.string().optional(),
    branding: ZEmailBranding
  }),
  render: (fields) => {
    const name = escapeHtml(fields.applicantName);
    const formTitle = escapeHtml(fields.formTitle);
    const submissionId = escapeHtml(fields.submissionId);
    const answers = fields.answers
      .map(
        (answer) =>
          `<li><strong>${escapeHtml(answer.label)}</strong><br />${escapeHtml(answer.value).split('\n').join('<br />')}</li>`
      )
      .join('');
    const timeline = fields.timeline?.trim() ? `<p>${escapeHtml(fields.timeline.trim())}</p>` : '';
    const answerBlock = answers
      ? `<p>Here is a copy of what you submitted. Uploaded documents are not included.</p><ul>${answers}</ul>`
      : '';
    const content = `
      <p>Hi ${name},</p>
      <p>Thank you. We received your ${formTitle}.</p>
      <p>Your reference number is <strong>${submissionId}</strong>. Keep it if you need to ask about your application.</p>
      ${answerBlock}
      ${timeline}
    `;

    return getDefaultTemplate(content, fields.branding);
  }
});
