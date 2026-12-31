import { describe, expect, it } from 'vitest';

import type { AccountOrg } from '$features/app/types';

import { getOrgLandingAuthAction } from './org-landing-auth-action';
import { getOrgLandingLearnerAccount } from './org-landing-learner-account';

const org = { id: 'org-1', disableSignup: false, settings: {} } as unknown as AccountOrg;
const profile = { fullname: 'Ada', email: 'ada@example.com', avatarUrl: null };

describe('getOrgLandingAuthAction', () => {
  it('offers Join academy to a signed-in visitor who is not a member', () => {
    const action = getOrgLandingAuthAction({ isLoggedIn: true, isInitialized: true, org });

    expect(action?.href).toBe('/join-academy');
  });

  it('offers nothing to a non-member while self sign up is disabled', () => {
    const action = getOrgLandingAuthAction({ isLoggedIn: true, isInitialized: true, org, selfSignupDisabled: true });

    expect(action).toBeUndefined();
  });

  it('still sends signed-out visitors to log in while self sign up is disabled', () => {
    const action = getOrgLandingAuthAction({ isLoggedIn: false, isInitialized: true, org, selfSignupDisabled: true });

    expect(action?.href).toBe('/login');
  });
});

describe('getOrgLandingLearnerAccount', () => {
  it('drops the not enrolled note while self sign up is disabled', () => {
    const withSignup = getOrgLandingLearnerAccount({ isLoggedIn: true, isInitialized: true, profile, org });
    const withoutSignup = getOrgLandingLearnerAccount({
      isLoggedIn: true,
      isInitialized: true,
      profile,
      org,
      selfSignupDisabled: true
    });

    expect(withSignup?.note).toBeTypeOf('string');
    expect(withoutSignup?.note).toBeUndefined();
  });
});
