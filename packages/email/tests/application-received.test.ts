import { describe, expect, it } from 'vitest';

import { applicationReceivedEmail } from '../src/emails/application-received';

describe('application confirmation email', () => {
  it('includes the reference number and answers and leaves the document files out', () => {
    const html = applicationReceivedEmail.template.render({
      applicantName: 'Avery Example',
      formTitle: 'East River Youth Entrepreneurial Fellowship Application, Cohort 2',
      submissionId: 'ref-100',
      answers: [
        { label: 'Full legal name', value: 'Avery Example' },
        { label: 'Do you live in Ward 7?', value: 'Yes' }
      ],
      timeline: 'Applications close on January 19, 2027 at 11:59 PM Eastern Time.',
      branding: { orgName: 'East River', themeColor: '#111111' }
    });

    expect(html).toContain('ref-100');
    expect(html).toContain('Avery Example');
    expect(html).toContain('Do you live in Ward 7?');
    expect(html).toContain('January 19, 2027');
    expect(html).toContain('Uploaded documents are not included');
    expect(html).not.toContain('.pdf');
  });
});
