import { describe, expect, it } from 'vitest';

import { isSelfSignupDisabled, isSignupInviteKind, parseSignupInviteRedirect } from '../src/functions/self-signup';

describe('isSelfSignupDisabled', () => {
  it('is disabled when the flag is unset or empty', () => {
    expect(isSelfSignupDisabled(undefined)).toBe(true);
    expect(isSelfSignupDisabled(null)).toBe(true);
    expect(isSelfSignupDisabled('')).toBe(true);
  });

  it('is disabled for any value other than false', () => {
    expect(isSelfSignupDisabled('true')).toBe(true);
    expect(isSelfSignupDisabled('1')).toBe(true);
    expect(isSelfSignupDisabled('no')).toBe(true);
  });

  it('is enabled only when the flag is false', () => {
    expect(isSelfSignupDisabled('false')).toBe(false);
    expect(isSelfSignupDisabled(' FALSE ')).toBe(false);
  });
});

describe('isSignupInviteKind', () => {
  it('accepts the known kinds only', () => {
    expect(isSignupInviteKind('organization')).toBe(true);
    expect(isSignupInviteKind('org-link')).toBe(true);
    expect(isSignupInviteKind('resource-link')).toBe(true);
    expect(isSignupInviteKind('course')).toBe(true);
    expect(isSignupInviteKind('admin')).toBe(false);
    expect(isSignupInviteKind(undefined)).toBe(false);
  });
});

describe('parseSignupInviteRedirect', () => {
  it('reads organization invites', () => {
    expect(parseSignupInviteRedirect('/invite/abc123')).toEqual({ kind: 'organization', token: 'abc123' });
  });

  it('reads organization link invites', () => {
    expect(parseSignupInviteRedirect('/invite/link/tok_1')).toEqual({ kind: 'org-link', token: 'tok_1' });
  });

  it('reads course and cohort link invites', () => {
    expect(parseSignupInviteRedirect('/invite/r/tok%2D2')).toEqual({ kind: 'resource-link', token: 'tok-2' });
  });

  it('reads course invites from the enroll page', () => {
    expect(parseSignupInviteRedirect('/course/intro/enroll?invite_token=xyz')).toEqual({
      kind: 'course',
      token: 'xyz'
    });
  });

  it('ignores redirects that are not invites', () => {
    expect(parseSignupInviteRedirect(undefined)).toBeNull();
    expect(parseSignupInviteRedirect('/lms')).toBeNull();
    expect(parseSignupInviteRedirect('/course/intro/enroll')).toBeNull();
    expect(parseSignupInviteRedirect('/invite/a/b/c')).toBeNull();
    expect(parseSignupInviteRedirect('https://evil.test/invite/abc')).toBeNull();
    expect(parseSignupInviteRedirect('//evil.test/invite/abc')).toBeNull();
    expect(parseSignupInviteRedirect('/invite/%E0%A4%A')).toBeNull();
  });
});
