import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@cio/db/drizzle', () => ({ db: {} }));

vi.mock('@cio/db/queries/organization', () => ({
  getOrganizationCount: vi.fn(),
  getOrgLinkInviteWithOrg: vi.fn(),
  hasPendingOrganizationAccessForEmail: vi.fn()
}));

vi.mock('@cio/db/queries/invite-link', () => ({
  getInviteLinkByTokenHash: vi.fn()
}));

vi.mock('@cio/db/queries/course', () => ({
  getCourseInviteByTokenHash: vi.fn()
}));

vi.mock('@api/services/course/invite', () => ({
  getEmailDomain: (email: string) => email.split('@')[1] ?? '',
  getInviteStatus: (invite: { isRevoked: boolean }) => (invite.isRevoked ? 'REVOKED' : 'ACTIVE')
}));

vi.mock('@cio/core/config/env', () => ({
  env: {} as { DISABLE_SELF_SIGNUP?: string }
}));

import { env } from '@cio/core/config/env';
import { getCourseInviteByTokenHash } from '@cio/db/queries/course';
import { getInviteLinkByTokenHash } from '@cio/db/queries/invite-link';
import {
  getOrganizationCount,
  getOrgLinkInviteWithOrg,
  hasPendingOrganizationAccessForEmail
} from '@cio/db/queries/organization';

import { isInvitedSignup, isSelfSignupClosed } from './self-signup';

describe('isSelfSignupClosed', () => {
  it('is closed unless the deployment sets the flag to false', () => {
    env.DISABLE_SELF_SIGNUP = undefined;
    expect(isSelfSignupClosed()).toBe(true);

    env.DISABLE_SELF_SIGNUP = 'false';
    expect(isSelfSignupClosed()).toBe(false);
  });
});

describe('isInvitedSignup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(hasPendingOrganizationAccessForEmail).mockResolvedValue(false);
    vi.mocked(getOrganizationCount).mockResolvedValue(3);
  });

  it('accepts an email an organization invited or added', async () => {
    vi.mocked(hasPendingOrganizationAccessForEmail).mockResolvedValue(true);

    await expect(isInvitedSignup('Invited@Example.com', null)).resolves.toBe(true);
    expect(hasPendingOrganizationAccessForEmail).toHaveBeenCalledWith('invited@example.com');
  });

  it('rejects an uninvited email without an invite token', async () => {
    await expect(isInvitedSignup('stranger@example.com', null)).resolves.toBe(false);
  });

  it('accepts a live organization link invite and rejects a disabled one', async () => {
    vi.mocked(getOrgLinkInviteWithOrg).mockResolvedValueOnce({ invite: { isRevoked: false } } as never);
    await expect(isInvitedSignup('staff@example.com', { kind: 'org-link', token: 'tok' })).resolves.toBe(true);

    vi.mocked(getOrgLinkInviteWithOrg).mockResolvedValueOnce({ invite: { isRevoked: true } } as never);
    await expect(isInvitedSignup('staff@example.com', { kind: 'org-link', token: 'tok' })).resolves.toBe(false);
  });

  it('accepts a live course or cohort link', async () => {
    vi.mocked(getInviteLinkByTokenHash).mockResolvedValue({ invite: { isRevoked: false } } as never);

    await expect(isInvitedSignup('fellow@example.com', { kind: 'resource-link', token: 'tok' })).resolves.toBe(true);
  });

  it('accepts a course invite only for the emails it allows', async () => {
    vi.mocked(getCourseInviteByTokenHash).mockResolvedValue({
      invite: { isRevoked: false, allowedEmails: ['fellow@example.com'], allowedDomains: null }
    } as never);

    await expect(isInvitedSignup('fellow@example.com', { kind: 'course', token: 'tok' })).resolves.toBe(true);
    await expect(isInvitedSignup('other@example.com', { kind: 'course', token: 'tok' })).resolves.toBe(false);
  });

  it('does not trust an organization invite token on its own', async () => {
    await expect(isInvitedSignup('stranger@example.com', { kind: 'organization', token: 'tok' })).resolves.toBe(false);
  });

  it('lets the first account in when no organization exists yet', async () => {
    vi.mocked(getOrganizationCount).mockResolvedValue(0);

    await expect(isInvitedSignup('founder@example.com', null)).resolves.toBe(true);
  });
});
