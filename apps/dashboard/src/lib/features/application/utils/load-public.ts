import { classroomio, type InferResponseType } from '$lib/utils/services/api';
import { safeServerApi } from '$lib/utils/services/api/server';
import { landingAccentFromOrgTheme } from '@cio/utils/functions/application-eligibility';

type GetPublicApplicationRequest = (typeof classroomio)['org-site']['applications'][':siteName'][':audience']['$get'];
type GetPublicApplicationSuccess = Extract<InferResponseType<GetPublicApplicationRequest>, { success: true }>;

export async function loadPublicApplication(siteName: string, audience: 'fellow' | 'mentor') {
  const result = await safeServerApi<GetPublicApplicationSuccess>(() =>
    classroomio['org-site'].applications[':siteName'][':audience'].$get({
      param: { siteName, audience }
    })
  );

  return result.ok ? result.body.data : null;
}

export function publicAccent(theme: string | null | undefined) {
  return landingAccentFromOrgTheme(theme);
}
