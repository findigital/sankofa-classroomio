export type SignupInviteKind = 'organization' | 'org-link' | 'resource-link' | 'course';

export type SignupInvite = {
  kind: SignupInviteKind;
  token: string;
};

export const SIGNUP_INVITE_KIND_HEADER = 'cio-invite-kind';
export const SIGNUP_INVITE_TOKEN_HEADER = 'cio-invite-token';

const SIGNUP_INVITE_KINDS: readonly SignupInviteKind[] = ['organization', 'org-link', 'resource-link', 'course'];

const INVITE_PATH_PATTERNS: ReadonlyArray<{ kind: SignupInviteKind; pattern: RegExp }> = [
  { kind: 'org-link', pattern: /^\/invite\/link\/([^/]+)\/?$/ },
  { kind: 'resource-link', pattern: /^\/invite\/r\/([^/]+)\/?$/ },
  { kind: 'organization', pattern: /^\/invite\/([^/]+)\/?$/ }
];

const COURSE_ENROLL_PATH = /^\/course\/[^/]+\/enroll\/?$/;

/**
 * Self registration stays off unless the deployment sets `DISABLE_SELF_SIGNUP` to `false`.
 */
export function isSelfSignupDisabled(flag: string | null | undefined): boolean {
  return flag?.trim().toLowerCase() !== 'false';
}

export function isSignupInviteKind(value: string | null | undefined): value is SignupInviteKind {
  return SIGNUP_INVITE_KINDS.includes(value as SignupInviteKind);
}

function decodeToken(rawToken: string): string | null {
  try {
    return decodeURIComponent(rawToken) || null;
  } catch {
    return null;
  }
}

/**
 * Returns the invite a sign up came from, read from the same-site `redirect` path the invite pages pass to `/signup`,
 * or null when the path is not an invite.
 */
export function parseSignupInviteRedirect(redirect: string | null | undefined): SignupInvite | null {
  if (!redirect?.startsWith('/') || redirect.startsWith('//')) return null;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(redirect, 'http://localhost');
  } catch {
    return null;
  }

  for (const { kind, pattern } of INVITE_PATH_PATTERNS) {
    const match = parsedUrl.pathname.match(pattern);
    if (!match) continue;

    const token = decodeToken(match[1]);
    return token ? { kind, token } : null;
  }

  const courseToken = parsedUrl.searchParams.get('invite_token');
  if (COURSE_ENROLL_PATH.test(parsedUrl.pathname) && courseToken) {
    return { kind: 'course', token: courseToken };
  }

  return null;
}
