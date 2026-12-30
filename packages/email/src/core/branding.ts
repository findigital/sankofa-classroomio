import * as z from 'zod';
import {
  EAST_RIVER_BRAND,
  EAST_RIVER_LOGO_ALT,
  EAST_RIVER_PROGRAM,
  EAST_RIVER_WORDMARK,
  isEastRiverSite
} from '@cio/utils/constants/east-river-program';

export const ZEmailBranding = z
  .object({
    orgName: z.string().optional(),
    logoUrl: z.string().url().optional(),
    logoAlt: z.string().optional(),
    themeColor: z
      .string()
      .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/)
      .optional()
  })
  .optional();

export type EmailBranding = z.infer<typeof ZEmailBranding>;

const HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const NAMED_THEME_HEX: Record<string, string> = {
  default: '#1d4ed8',
  blue: '#1d4ed8',
  green: '#65a30d',
  amber: '#d97706',
  rose: '#e11d48',
  purple: '#9333ea',
  orange: '#ea580c',
  teal: '#0d9488',
  mono: '#57534e',
  red: '#dc2626',
  yellow: '#facc15',
  violet: '#7c3aed'
};

export function resolveThemeColor(theme?: string | null): string | undefined {
  if (!theme) {
    return undefined;
  }

  const trimmed = theme.trim();
  if (trimmed.startsWith('#')) {
    return HEX_REGEX.test(trimmed) ? trimmed.toLowerCase() : undefined;
  }

  return NAMED_THEME_HEX[trimmed.toLowerCase()];
}

type EmailBrandingOrg = {
  name?: string | null;
  avatarUrl?: string | null;
  theme?: string | null;
  siteName?: string | null;
  customDomain?: string | null;
  isCustomDomainVerified?: boolean | null;
};

function isEastRiverOrg(org: EmailBrandingOrg): boolean {
  if (isEastRiverSite(org.siteName)) {
    return true;
  }

  const avatarUrl = org.avatarUrl ?? '';
  if (/east-river|erfsc/i.test(avatarUrl)) {
    return true;
  }

  const name = org.name?.trim();
  return name === 'East River' || name === 'Sankofa Futures' || name === EAST_RIVER_PROGRAM.name;
}

function emailAssetOrigin(org: EmailBrandingOrg): string {
  if (org.customDomain && org.isCustomDomainVerified) {
    return `https://${org.customDomain}`;
  }

  const dashboardOrigin = process.env.DASHBOARD_ORIGIN?.replace(/\/$/, '');
  if (dashboardOrigin) {
    return dashboardOrigin;
  }

  if (process.env.NODE_ENV !== 'production') {
    return 'http://localhost:5173';
  }

  return '';
}

function absoluteAssetUrl(path: string, org: EmailBrandingOrg): string | undefined {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  if (!path.startsWith('/')) {
    return undefined;
  }

  const origin = emailAssetOrigin(org);
  if (!origin) {
    return undefined;
  }

  return `${origin}${path}`;
}

export function buildEmailBranding(org?: EmailBrandingOrg): EmailBranding {
  if (!org) {
    return undefined;
  }

  const eastRiver = isEastRiverOrg(org);
  const orgName = eastRiver ? EAST_RIVER_LOGO_ALT : org.name?.trim() || undefined;
  const logoPath = eastRiver ? EAST_RIVER_WORDMARK.src : org.avatarUrl?.trim() || undefined;
  const logoUrl = logoPath ? absoluteAssetUrl(logoPath, org) : undefined;
  const logoAlt = eastRiver ? EAST_RIVER_LOGO_ALT : undefined;
  const themeColor = eastRiver ? EAST_RIVER_BRAND.navy : resolveThemeColor(org.theme);

  if (!orgName && !logoUrl && !themeColor) {
    return undefined;
  }

  return { orgName, logoUrl, logoAlt, themeColor };
}
