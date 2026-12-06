import { describe, expect, it } from 'vitest';

import {
  applyMembersOnlyCatalogLinks,
  applySignedInAuthLinks,
  createDefaultLandingPageSettings,
  omitDuplicateSignedOutLoginLinks
} from './landing-page';

describe('applySignedInAuthLinks', () => {
  it('replaces login links with the signed-in destination', () => {
    const landing = createDefaultLandingPageSettings();
    landing.hero.primaryAction = { label: 'Log in', href: '/login' };
    landing.navItems = [
      { label: 'Courses', href: '/courses' },
      { label: 'Log in', href: '/login' }
    ];
    landing.footer.bottom = {
      text: '',
      links: [{ id: 'login', label: 'Log in', href: '/login?redirect=%2F' }]
    };

    const signedIn = applySignedInAuthLinks(landing, {
      signedIn: true,
      replacement: { label: 'Go to dashboard', href: '/org/sankofa' }
    });

    expect(signedIn.hero.primaryAction).toEqual({ label: 'Go to dashboard', href: '/org/sankofa' });
    expect(signedIn.navItems).toEqual([{ label: 'Courses', href: '/courses' }]);
    expect(signedIn.footer.bottom?.links).toEqual([{ id: 'login', label: 'Go to dashboard', href: '/org/sankofa' }]);
  });

  it('leaves logged-out links unchanged', () => {
    const landing = createDefaultLandingPageSettings();
    landing.hero.primaryAction = { label: 'Log in', href: '/login' };

    const loggedOut = applySignedInAuthLinks(landing, { signedIn: false, replacement: null });

    expect(loggedOut.hero.primaryAction).toEqual({ label: 'Log in', href: '/login' });
  });
});

describe('members-only catalog links', () => {
  it('sends catalog buttons to the about section and drops catalog nav links', () => {
    const landing = createDefaultLandingPageSettings();
    landing.hero.primaryAction = { label: 'View the fellowship', href: '/courses' };
    landing.hero.secondaryAction = { label: 'Log in', href: '/login' };
    landing.callout = {
      enabled: true,
      heading: 'About',
      description: 'About the fellowship',
      action: { label: 'See the course', href: 'https://example.com/courses' }
    };
    landing.navItems = [
      { label: 'The fellowship', href: '/courses' },
      { label: 'Log in', href: '/login' }
    ];

    const locked = applyMembersOnlyCatalogLinks(landing);

    expect(locked.hero.primaryAction.href).toBe('#about');
    expect(locked.hero.secondaryAction).toEqual({ label: 'Log in', href: '/login' });
    expect(locked.callout?.action.href).toBe('#about');
    expect(locked.navItems.map((item) => item.href)).toEqual(['/login']);
  });

  it('drops a login item from the nav and keeps footer login links', () => {
    const landing = createDefaultLandingPageSettings();
    landing.hero.secondaryAction = { label: 'Log in', href: '/login' };
    landing.navItems = [{ label: 'Log in', href: '/login' }];
    landing.footer.bottom = {
      text: '',
      links: [{ id: 'login', label: 'Fellow log in', href: '/login' }]
    };

    const trimmed = omitDuplicateSignedOutLoginLinks(landing);

    expect(trimmed.hero.secondaryAction).toEqual({ label: 'Log in', href: '/login' });
    expect(trimmed.navItems).toEqual([]);
    expect(trimmed.footer.bottom?.links).toEqual([{ id: 'login', label: 'Fellow log in', href: '/login' }]);
  });
});
