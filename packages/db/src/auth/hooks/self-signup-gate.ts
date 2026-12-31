import { isSelfSignupDisabled } from '@cio/utils/functions/self-signup';
import { hasPendingOrganizationAccessForEmail } from '@db/queries/organization/invite';

const SOCIAL_SIGNUP_PATH = /^\/(callback\/[^/]+|sign-in\/social)$/;

/**
 * Decides whether better-auth may create a user from Google sign in. While self sign up is off, only emails an
 * organization invited or added as a member may get a new account this way. Other creation paths are unaffected.
 */
export async function allowsSocialSignup(email: string, path: string | undefined): Promise<boolean> {
  if (!isSelfSignupDisabled(process.env.DISABLE_SELF_SIGNUP)) return true;
  if (!path || !SOCIAL_SIGNUP_PATH.test(path)) return true;

  return hasPendingOrganizationAccessForEmail(email);
}
