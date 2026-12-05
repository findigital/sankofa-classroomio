import { getRequestBaseUrl } from '$lib/utils/services/api';

export async function isGoogleAuthConfigured(): Promise<boolean> {
  const baseUrl = getRequestBaseUrl();
  if (!baseUrl) return false;

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/auth/providers`);
    if (!response.ok) return false;

    const body = (await response.json()) as { data?: { google?: boolean } };

    return body.data?.google === true;
  } catch {
    return false;
  }
}
