import type { AccountOrg, PublicOrg } from '$features/app/types';
import { t } from '$lib/utils/functions/translations';
import { PUBLIC_IS_SELFHOSTED } from '$env/static/public';
import { ROLE } from '@cio/utils/constants';
import { STUDENT_HOME_ENTRY_PATH } from '@cio/utils/lms';
import type { LandingNavAuthAction } from '@cio/ui/custom/org-landing-page';

type OrganizationMembership = {
  id: string;
  roleId: number;
  siteName?: string | null;
};

function isStaffRole(roleId: number): boolean {
  return roleId === ROLE.ADMIN || roleId === ROLE.TUTOR;
}

interface OrgLandingAuthActionOptions {
  isLoggedIn: boolean;
  isInitialized: boolean;
  org: AccountOrg | PublicOrg;
  organizations?: OrganizationMembership[];
  hasPendingInvite?: boolean;
  selfSignupDisabled?: boolean;
}

/**
 * Builds the live academy navigation action from membership in the academy
 * currently being viewed, rather than from authentication alone.
 */
export function getOrgLandingAuthAction({
  isLoggedIn,
  isInitialized,
  org,
  organizations = [],
  hasPendingInvite = false,
  selfSignupDisabled = false
}: OrgLandingAuthActionOptions): LandingNavAuthAction | undefined {
  if (!isLoggedIn) {
    return { label: t.get('navigation.login'), href: '/login' };
  }

  if (!isInitialized) {
    return { label: '', href: '#', loading: true };
  }

  const membership = organizations.find((organization) => organization.id === org.id);
  if (membership) {
    if (isStaffRole(membership.roleId) && membership.siteName) {
      return { label: t.get('navigation.go_to_dashboard'), href: `/org/${membership.siteName}` };
    }

    return { label: t.get('landing.learner_menu.continue_learning'), href: STUDENT_HOME_ENTRY_PATH };
  }

  if (PUBLIC_IS_SELFHOSTED === 'true') {
    const managedOrganization = organizations.find((organization) => isStaffRole(organization.roleId));
    if (managedOrganization?.siteName) {
      return {
        label: t.get('navigation.go_to_dashboard'),
        href: `/org/${managedOrganization.siteName}`
      };
    }

    return undefined;
  }

  const inviteOnly = org.settings?.signup?.inviteOnly ?? false;
  if (hasPendingInvite || org.disableSignup || inviteOnly || selfSignupDisabled) {
    return undefined;
  }

  return { label: t.get('navigation.join_academy'), href: '/join-academy' };
}

export interface ResolveOrgLandingAuthActionOptions {
  org?: AccountOrg | null;
  locals?: {
    user?: { id?: string; name?: string | null; email?: string | null } | null;
  } | null;
  user: { isLoggedIn?: boolean };
  appInitApi: {
    isInitializedAndReady: boolean;
    data?: { success?: boolean; organizations?: OrganizationMembership[] } | null;
    pendingOrgInvite?: unknown;
  };
  selfSignupDisabled?: boolean;
}

export function resolveOrgLandingAuthAction({
  org,
  locals,
  user,
  appInitApi,
  selfSignupDisabled = false
}: ResolveOrgLandingAuthActionOptions): LandingNavAuthAction | undefined {
  if (!org) {
    return undefined;
  }

  const isLoggedIn = !!(locals?.user || user.isLoggedIn);
  const isInitialized = appInitApi.isInitializedAndReady;
  const organizations = appInitApi.data?.success ? (appInitApi.data.organizations ?? []) : [];
  const hasPendingInvite = !!appInitApi.pendingOrgInvite;

  return getOrgLandingAuthAction({
    isLoggedIn,
    isInitialized,
    org,
    organizations,
    hasPendingInvite,
    selfSignupDisabled
  });
}

export function getPreviewOrgLandingAuthAction(isLoggedIn: boolean): LandingNavAuthAction {
  return isLoggedIn
    ? {
        label: t.get('landing.learner_menu.continue_learning'),
        href: '#',
        disabled: true
      }
    : {
        label: t.get('navigation.login'),
        href: '#',
        disabled: true
      };
}
