import { describe, expect, it } from 'vitest';

import { getDefaultTemplate } from '../src/templates';

describe('getDefaultTemplate', () => {
  it('uses system-owned English footer copy by default', () => {
    const rendered = getDefaultTemplate('<p>System email</p>');

    expect(rendered).toContain('All rights reserved.');
    expect(rendered).toContain('Website');
  });

  it('accepts localized footer copy for student emails', () => {
    const rendered = getDefaultTemplate('<p>Courriel étudiant</p>', undefined, 'fr', {
      rightsReserved: 'Tous droits réservés.',
      website: 'Site web',
      terms: 'Conditions',
      privacy: 'Confidentialité'
    });

    expect(rendered).toContain('Tous droits réservés.');
    expect(rendered).toContain('Site web');
  });

  it('uses the East River wordmark, alt text, and navy button', () => {
    const rendered = getDefaultTemplate('<p>Hello</p>', {
      orgName: 'East River Youth Entrepreneurial Fellowship',
      logoUrl: 'https://eastriver.wdcep.com/landing/east-river/wordmark.png',
      logoAlt: 'East River Youth Entrepreneurial Fellowship',
      themeColor: '#0D2A68'
    });

    expect(rendered).toContain('https://eastriver.wdcep.com/landing/east-river/wordmark.png');
    expect(rendered).toContain('alt="East River Youth Entrepreneurial Fellowship"');
    expect(rendered).toContain('background: #0D2A68');
    expect(rendered).not.toContain('#1F4D3A');
  });
});
