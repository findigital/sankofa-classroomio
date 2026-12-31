import { redirect } from '@sveltejs/kit';

import { parseSignupInviteRedirect } from '@cio/utils/functions/self-signup';

export const load = async ({ parent, url }) => {
  const { selfSignupDisabled } = await parent();
  const signupInvite = parseSignupInviteRedirect(url.searchParams.get('redirect'));

  if (selfSignupDisabled && !signupInvite) {
    redirect(307, `/login${url.search}`);
  }

  return { signupInvite };
};
