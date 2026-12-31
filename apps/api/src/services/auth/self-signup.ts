import { db } from '@cio/db/drizzle';
import { getCourseInviteByTokenHash } from '@cio/db/queries/course';
import { getInviteLinkByTokenHash } from '@cio/db/queries/invite-link';
import {
  getOrganizationCount,
  getOrgLinkInviteWithOrg,
  hasPendingOrganizationAccessForEmail
} from '@cio/db/queries/organization';
import { env } from '@cio/core/config/env';
import { isSelfSignupDisabled, type SignupInvite } from '@cio/utils/functions/self-signup';

import { getEmailDomain, getInviteStatus } from '@api/services/course/invite';
import { hashInviteToken } from '@api/utils/invite-token';

type CourseInviteAudience = {
  allowedEmails: string[] | null;
  allowedDomains: string[] | null;
};

export function isSelfSignupClosed(): boolean {
  return isSelfSignupDisabled(env.DISABLE_SELF_SIGNUP);
}

function isCourseInviteOpenToEmail(invite: CourseInviteAudience, email: string): boolean {
  const allowedEmails = invite.allowedEmails?.map((allowedEmail) => allowedEmail.toLowerCase()) ?? [];
  if (allowedEmails.length > 0 && !allowedEmails.includes(email)) return false;

  const allowedDomains = invite.allowedDomains?.map((domain) => domain.toLowerCase()) ?? [];

  return allowedDomains.length === 0 || allowedDomains.includes(getEmailDomain(email));
}

async function isUsableInviteToken(invite: SignupInvite, email: string): Promise<boolean> {
  const tokenHash = hashInviteToken(invite.token);

  switch (invite.kind) {
    case 'org-link': {
      const linkInvite = await getOrgLinkInviteWithOrg(db, tokenHash);
      return !!linkInvite && !linkInvite.invite.isRevoked;
    }
    case 'resource-link': {
      const resourceLink = await getInviteLinkByTokenHash(db, tokenHash);
      return !!resourceLink && !resourceLink.invite.isRevoked;
    }
    case 'course': {
      const courseInvite = await getCourseInviteByTokenHash(tokenHash);
      return (
        !!courseInvite &&
        getInviteStatus(courseInvite.invite) === 'ACTIVE' &&
        isCourseInviteOpenToEmail(courseInvite.invite, email)
      );
    }
    case 'organization':
      return false;
  }
}

/**
 * True when someone may create an account while self sign up is off: an organization invited or added this email,
 * the invite token they followed is still usable, or no organization exists yet to invite them.
 */
export async function isInvitedSignup(email: string, invite: SignupInvite | null): Promise<boolean> {
  const normalizedEmail = email.trim().toLowerCase();

  const hasPendingAccess = await hasPendingOrganizationAccessForEmail(normalizedEmail);
  if (hasPendingAccess) return true;

  if (invite) {
    const tokenIsUsable = await isUsableInviteToken(invite, normalizedEmail);
    if (tokenIsUsable) return true;
  }

  const organizationCount = await getOrganizationCount();

  return organizationCount === 0;
}
