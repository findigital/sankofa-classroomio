import { redirect } from '@sveltejs/kit';

import { loadPublicApplication, publicAccent } from '$features/application/utils/load-public';

export const load = async ({ parent }) => {
  const { isOrgSite, org } = await parent();
  if (!isOrgSite || !org?.siteName) throw redirect(307, '/');

  const application = await loadPublicApplication(org.siteName, 'mentor');

  return {
    siteName: org.siteName,
    orgName: org.name,
    accent: publicAccent(org.theme),
    application
  };
};
