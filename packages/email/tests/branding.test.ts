import { afterEach, describe, expect, it } from 'vitest';

import { buildEmailBranding } from '../src/core/branding';

const originalDashboardOrigin = process.env.DASHBOARD_ORIGIN;

afterEach(() => {
  if (originalDashboardOrigin === undefined) {
    delete process.env.DASHBOARD_ORIGIN;
    return;
  }

  process.env.DASHBOARD_ORIGIN = originalDashboardOrigin;
});

describe('buildEmailBranding', () => {
  it('uses the East River wordmark, program alt text, and navy theme', () => {
    process.env.DASHBOARD_ORIGIN = 'https://eastriver.wdcep.com';

    const branding = buildEmailBranding({
      name: 'East River',
      siteName: 'east-river',
      avatarUrl: '/landing/partners/erfsc.png',
      theme: '#1F4D3A'
    });

    expect(branding).toEqual({
      orgName: 'East River Youth Entrepreneurial Fellowship',
      logoUrl: 'https://eastriver.wdcep.com/landing/east-river/wordmark.png',
      logoAlt: 'East River Youth Entrepreneurial Fellowship',
      themeColor: '#0D2A68'
    });
  });

  it('keeps other organizations on their stored logo and theme', () => {
    const branding = buildEmailBranding({
      name: 'Udemy Test',
      siteName: 'udemy-test',
      avatarUrl: 'https://cdn.example.com/logo.png',
      theme: 'blue'
    });

    expect(branding).toEqual({
      orgName: 'Udemy Test',
      logoUrl: 'https://cdn.example.com/logo.png',
      logoAlt: undefined,
      themeColor: '#1d4ed8'
    });
  });
});
