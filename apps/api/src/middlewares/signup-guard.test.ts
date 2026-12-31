import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Hono } from '@api/utils/hono';

vi.mock('@api/services/auth/self-signup', () => ({
  isSelfSignupClosed: vi.fn(),
  isInvitedSignup: vi.fn()
}));

vi.mock('@cio/db/queries/organization', () => ({
  checkEmailExistsInOrg: vi.fn(),
  getFirstOrganization: vi.fn(),
  getOrganizationById: vi.fn(),
  hasActiveOrganizationInviteForEmail: vi.fn()
}));

vi.mock('@cio/core/config/env', () => ({
  env: { PUBLIC_IS_SELFHOSTED: 'false' }
}));

import { isInvitedSignup, isSelfSignupClosed } from '@api/services/auth/self-signup';

import { signupGuard } from './signup-guard';

const handler = vi.fn();

function buildApp() {
  return new Hono().use('/api/auth/sign-up/*', signupGuard).post('/api/auth/sign-up/email', (c) => {
    handler();
    return c.json({ ok: true });
  });
}

function signUp(body: unknown, headers: Record<string, string> = {}) {
  return buildApp().request('/api/auth/sign-up/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body)
  });
}

describe('signupGuard while self sign up is closed', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isSelfSignupClosed).mockReturnValue(true);
    vi.mocked(isInvitedSignup).mockResolvedValue(false);
  });

  it('rejects an uninvited email', async () => {
    const response = await signUp({ email: 'stranger@example.com', password: 'secret123' });

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: 'SIGNUP_DISABLED' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('lets an invited email through', async () => {
    vi.mocked(isInvitedSignup).mockResolvedValue(true);

    const response = await signUp({ email: ' Invited@Example.com ', password: 'secret123' });

    expect(response.status).toBe(200);
    expect(isInvitedSignup).toHaveBeenCalledWith('invited@example.com', null);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('passes the invite link headers to the invite check', async () => {
    vi.mocked(isInvitedSignup).mockResolvedValue(true);

    await signUp(
      { email: 'staff@example.com', password: 'secret123' },
      { 'cio-invite-kind': 'org-link', 'cio-invite-token': 'token-1' }
    );

    expect(isInvitedSignup).toHaveBeenCalledWith('staff@example.com', { kind: 'org-link', token: 'token-1' });
  });

  it('ignores an unknown invite kind', async () => {
    await signUp(
      { email: 'stranger@example.com', password: 'secret123' },
      { 'cio-invite-kind': 'admin', 'cio-invite-token': 'token-1' }
    );

    expect(isInvitedSignup).toHaveBeenCalledWith('stranger@example.com', null);
  });

  it('requires an email', async () => {
    const response = await signUp({ password: 'secret123' });

    expect(response.status).toBe(400);
    expect(isInvitedSignup).not.toHaveBeenCalled();
  });
});

describe('signupGuard while self sign up is open', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isSelfSignupClosed).mockReturnValue(false);
  });

  it('does not check for an invite', async () => {
    const response = await signUp({ email: 'anyone@example.com', password: 'secret123' });

    expect(response.status).toBe(200);
    expect(isInvitedSignup).not.toHaveBeenCalled();
  });
});
