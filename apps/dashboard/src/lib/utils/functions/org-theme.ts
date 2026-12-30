import { EAST_RIVER_BRAND, isEastRiverSite } from '@cio/utils/constants/east-river-program';

export function resolveOrgTheme(
  siteName: string | null | undefined,
  theme: string | null | undefined,
  fallback = 'blue'
): string {
  if (isEastRiverSite(siteName)) {
    return EAST_RIVER_BRAND.navy;
  }

  return theme || fallback;
}

export function safeThemeAttribute(theme: string | null | undefined): string | null {
  if (!theme) {
    return null;
  }

  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(theme) || /^[a-z]+$/.test(theme)) {
    return theme;
  }

  return null;
}
