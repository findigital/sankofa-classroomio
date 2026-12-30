import { darken, lighten } from 'color2k';

import { EAST_RIVER_BRAND } from '@cio/utils/constants/east-river-program';
import { resolveOrgTheme } from '$lib/utils/functions/org-theme';
import { tc } from '$lib/utils/functions/trycatch';

export { resolveOrgTheme };

export function setTheme(theme: string = '') {
  localStorage.setItem('theme', theme);

  if (theme?.includes('#')) {
    const escapedHex = theme.replace(/"/g, '\\"');
    document.body.setAttribute('data-theme', escapedHex);

    injectCustomTheme(escapedHex);
  } else {
    document.body.setAttribute('data-theme', theme);
  }
}

// Handle this functions in a try catch if hex is not valid.
const _lighten = (hex: string, no: number) => tc(() => lighten(hex, no), hex);
const _darken = (hex: string, no: number) => tc(() => darken(hex, no), hex);

export function buildCustomThemeCss(hex: string): string {
  const shades = {
    50: _lighten(hex, 0.7),
    100: _lighten(hex, 0.6),
    200: _lighten(hex, 0.5),
    300: _lighten(hex, 0.4),
    400: _lighten(hex, 0.3),
    500: _lighten(hex, 0.2),
    600: _lighten(hex, 0.1),
    700: hex,
    800: _darken(hex, 0.1),
    900: _darken(hex, 0.2)
  };

  const eastRiver = hex.toUpperCase() === EAST_RIVER_BRAND.navy;
  const primary = eastRiver ? EAST_RIVER_BRAND.navy : shades[700];
  const ring = eastRiver ? EAST_RIVER_BRAND.blue : shades[400];
  const primaryForeground = eastRiver ? '#FFFFFF' : shades[50];

  const styleContent = `
    body[data-theme="${hex}"] {
      --primary: ${primary};
      --primary-foreground: ${primaryForeground};
      --ring: ${ring};
      --chart-1: ${eastRiver ? EAST_RIVER_BRAND.blue : shades[300]};
      --chart-2: ${eastRiver ? EAST_RIVER_BRAND.cyan : shades[500]};
      --chart-3: ${eastRiver ? EAST_RIVER_BRAND.gold : shades[600]};
      --chart-4: ${eastRiver ? EAST_RIVER_BRAND.navy : shades[700]};
      --chart-5: ${eastRiver ? EAST_RIVER_BRAND.purple : shades[800]};
      --sidebar-primary: ${primary};
      --sidebar-primary-foreground: ${primaryForeground};
      --sidebar-accent: ${eastRiver ? '#E8EEF8' : shades[50]};
      --sidebar-accent-foreground: ${primary};
      --sidebar-ring: ${ring};
    }

    body.dark[data-theme="${hex}"],
    html.dark body[data-theme="${hex}"] {
      --primary: ${eastRiver ? EAST_RIVER_BRAND.blue : shades[500]};
      --primary-foreground: ${primaryForeground};
      --ring: ${eastRiver ? EAST_RIVER_BRAND.cyan : shades[900]};
      --sidebar-primary: ${eastRiver ? EAST_RIVER_BRAND.blue : shades[500]};
      --sidebar-primary-foreground: ${primaryForeground};
      --sidebar-accent: oklch(0.268 0.007 34.298);
      --sidebar-accent-foreground: ${eastRiver ? EAST_RIVER_BRAND.cyan : shades[500]};
      --sidebar-ring: ${eastRiver ? EAST_RIVER_BRAND.cyan : shades[900]};
    }
  `;

  return styleContent;
}

export function injectCustomTheme(hex: string) {
  const existing = document.head.querySelector(`style[data-org-theme="${hex.replace(/"/g, '')}"]`);
  if (existing) {
    return;
  }

  const styleElement = document.createElement('style');
  styleElement.setAttribute('data-org-theme', hex);
  styleElement.textContent = buildCustomThemeCss(hex);
  document.head.appendChild(styleElement);
}
