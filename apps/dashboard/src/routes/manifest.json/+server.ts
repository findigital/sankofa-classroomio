import { json } from '@sveltejs/kit';
import { appBrandName } from '$lib/utils/functions/brand';
import { getOrgSiteInfo } from '$features/app/layout-setup';
import { EAST_RIVER_FAVICON, EAST_RIVER_PROGRAM, isEastRiverSite } from '@cio/utils/constants/east-river-program';

export async function GET({ url, cookies }) {
  const orgSiteInfo = await getOrgSiteInfo(url, cookies);
  const eastRiver = orgSiteInfo.isOrgSite && isEastRiverSite(orgSiteInfo.org?.siteName);
  const name = eastRiver ? EAST_RIVER_PROGRAM.name : appBrandName();

  if (eastRiver) {
    return json({
      background_color: '#ffffff',
      theme_color: '#0D2A68',
      name,
      short_name: 'East River',
      display: 'minimal-ui',
      start_url: '/',
      icons: [
        {
          src: EAST_RIVER_FAVICON.icon192,
          sizes: '192x192',
          type: 'image/png'
        },
        {
          src: EAST_RIVER_FAVICON.icon512,
          sizes: '512x512',
          type: 'image/png'
        }
      ]
    });
  }

  return json({
    background_color: '#ffffff',
    theme_color: '#333333',
    name,
    short_name: name,
    display: 'minimal-ui',
    start_url: '/',
    icons: [
      {
        src: 'logo-32.png',
        sizes: '32x32',
        type: 'image/png'
      },
      {
        src: 'logo-192.png',
        sizes: '192x192',
        type: 'image/png'
      },
      {
        src: 'logo-512.png',
        sizes: '512x512',
        type: 'image/png'
      }
    ]
  });
}
