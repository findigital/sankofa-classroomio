import { decideWard, wardNumberFromAttributes, type WardLookupResult } from '@cio/utils/functions/application-ward';

const GEOCODE_URL = 'https://maps.googleapis.com/maps/api/geocode/json';
const WARD_QUERY_URL =
  'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Administrative_Other_Boundaries_WebMercator/MapServer/31/query';

type FetchLike = typeof fetch;

export async function lookupDcWard(address: string, fetchImpl: FetchLike = fetch): Promise<WardLookupResult> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();
  if (!apiKey) return decideWard('', false);

  try {
    const location = await geocodeAddress(address, apiKey, fetchImpl);
    if (!location) return decideWard('', false);

    const ward = await wardAtPoint(location.lat, location.lng, fetchImpl);
    if (!ward.confirmed) return decideWard('', false);

    return decideWard(ward.number, true);
  } catch {
    return decideWard('', false);
  }
}

async function geocodeAddress(
  address: string,
  apiKey: string,
  fetchImpl: FetchLike
): Promise<{ lat: number; lng: number } | null> {
  const url = new URL(GEOCODE_URL);
  url.searchParams.set('address', address);
  url.searchParams.set('components', 'country:US');
  url.searchParams.set('key', apiKey);

  const response = await fetchImpl(url);
  if (!response.ok) return null;

  const body = (await response.json()) as {
    status?: string;
    results?: Array<{ geometry?: { location?: { lat?: number; lng?: number } } }>;
  };
  if (body.status !== 'OK') return null;

  const location = body.results?.[0]?.geometry?.location;
  if (typeof location?.lat !== 'number' || typeof location.lng !== 'number') return null;

  return { lat: location.lat, lng: location.lng };
}

async function wardAtPoint(
  lat: number,
  lng: number,
  fetchImpl: FetchLike
): Promise<{ confirmed: true; number: string } | { confirmed: false }> {
  const url = new URL(WARD_QUERY_URL);
  url.searchParams.set('geometry', `${lng},${lat}`);
  url.searchParams.set('geometryType', 'esriGeometryPoint');
  url.searchParams.set('inSR', '4326');
  url.searchParams.set('spatialRel', 'esriSpatialRelIntersects');
  url.searchParams.set('outFields', 'WARD,WARD_ID,NAME');
  url.searchParams.set('returnGeometry', 'false');
  url.searchParams.set('f', 'json');

  const response = await fetchImpl(url);
  if (!response.ok) return { confirmed: false };

  const body = (await response.json()) as {
    features?: Array<{ attributes?: Record<string, unknown> }>;
  };
  if (!Array.isArray(body.features)) return { confirmed: false };
  if (body.features.length === 0) return { confirmed: true, number: '' };

  const number = wardNumberFromAttributes(body.features[0]?.attributes);
  if (!number) return { confirmed: false };

  return { confirmed: true, number };
}
