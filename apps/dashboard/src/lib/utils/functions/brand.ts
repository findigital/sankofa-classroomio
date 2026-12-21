import { env as publicEnv } from '$env/dynamic/public';
import { get } from 'svelte/store';

import { EAST_RIVER_PROGRAM, isEastRiverSite } from '@cio/utils/constants/east-river-program';
import { currentOrg } from '$lib/utils/store/org';

export const DEFAULT_SOURCE_URL = 'https://github.com/findigital/sankofa-classroomio';

export function isEastRiverBrand(org?: { siteName?: string | null; name?: string | null } | null): boolean {
  if (!org) return false;

  return isEastRiverSite(org.siteName) || org.name === 'East River' || org.name === 'Sankofa Futures';
}

export function eastRiverDocumentTitle(): string {
  return EAST_RIVER_PROGRAM.name;
}

export function appBrandName(): string {
  const org = get(currentOrg);
  if (isEastRiverBrand(org)) return eastRiverDocumentTitle();

  return publicEnv.PUBLIC_APP_NAME?.trim() || publicEnv.PUBLIC_APP_TITLE?.trim() || 'Learning platform';
}

export function defaultDocumentTitle(): string {
  const org = get(currentOrg);
  if (isEastRiverBrand(org)) return eastRiverDocumentTitle();

  const title = publicEnv.PUBLIC_APP_TITLE?.trim();
  if (title) return title;

  const name = publicEnv.PUBLIC_APP_NAME?.trim();
  if (name) return `${name} | Learning platform`;

  return 'Learning platform';
}

export function brandedPageTitle(label: string): string {
  const pageLabel = label.trim();
  const brand = appBrandName();
  if (!pageLabel) return brand;

  return `${pageLabel} - ${brand}`;
}

export function supportEmail(): string {
  return publicEnv.PUBLIC_SUPPORT_EMAIL?.trim() || '';
}

export function twitterSiteMeta(): { handle: string; site: string } | undefined {
  const raw = publicEnv.PUBLIC_TWITTER_HANDLE?.trim();
  if (!raw) return undefined;

  const handle = raw.startsWith('@') ? raw : `@${raw}`;

  return { handle, site: handle };
}

export function sourceOfferUrl(): string {
  const configured = publicEnv.PUBLIC_SOURCE_URL?.trim();
  if (!configured) return DEFAULT_SOURCE_URL;

  try {
    const url = new URL(configured);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
  } catch {
    return DEFAULT_SOURCE_URL;
  }

  return DEFAULT_SOURCE_URL;
}
