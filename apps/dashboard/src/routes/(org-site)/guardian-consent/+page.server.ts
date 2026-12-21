import { redirect } from '@sveltejs/kit';

export const load = async ({ parent, url }) => {
  const { isOrgSite, org } = await parent();
  if (!isOrgSite || !org?.siteName) throw redirect(307, '/');

  return {
    siteName: org.siteName,
    orgName: org.name,
    token: url.searchParams.get('token')?.trim() ?? ''
  };
};
