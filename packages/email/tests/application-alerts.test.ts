import { describe, expect, it } from 'vitest';

import { applicationStaffAlertEmail } from '../src/emails/application-staff-alert';
import { guardianConsentRequestEmail } from '../src/emails/guardian-consent-request';

describe('application staff alert email', () => {
  it('names the applicant and links to the admin review page', () => {
    const html = applicationStaffAlertEmail.template.render({
      applicantName: 'Avery Example',
      applicantEmail: 'avery@example.com',
      formTitle: 'East River Youth Entrepreneurial Fellowship Application, Cohort 2',
      submissionId: 'ref-100',
      reviewUrl: 'https://app.example.com/org/east-river/applications/form/submissions/ref-100',
      branding: { orgName: 'East River', themeColor: '#0D2A68' }
    });

    expect(html).toContain('Avery Example');
    expect(html).toContain('avery@example.com');
    expect(html).toContain('ref-100');
    expect(html).toContain('/org/east-river/applications/form/submissions/ref-100');
  });
});

describe('guardian consent request email', () => {
  it('includes the confirmation link and expiry', () => {
    const html = guardianConsentRequestEmail.template.render({
      guardianName: 'Jordan Example',
      applicantName: 'Avery Example',
      confirmUrl: 'https://east-river.example.com/guardian-consent?token=abc',
      expiresAt: 'January 4, 2027',
      branding: { orgName: 'East River', themeColor: '#0D2A68' }
    });

    expect(html).toContain('Jordan Example');
    expect(html).toContain('Avery Example');
    expect(html).toContain('guardian-consent?token=abc');
    expect(html).toContain('January 4, 2027');
    expect(html).toContain('East River Youth Entrepreneurial Fellowship');
    expect(html).not.toContain('East River Entrepreneur Fellowship');
    expect(guardianConsentRequestEmail.template.subject).toContain('East River Youth Entrepreneurial Fellowship');
  });
});
