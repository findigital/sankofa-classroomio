import { decideWard, wardNumberFromAttributes, type WardLookupResult } from './application-ward';

const MAR_LOCATIONS_URL = 'https://datagate.dc.gov/mar/open/api/v2.2/locations';
const CENSUS_GEOCODE_URL = 'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress';
const WARD_QUERY_URL =
  'https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Administrative_Other_Boundaries_WebMercator/MapServer/31/query';
const LOOKUP_TIMEOUT_MS = 8_000;
const MAR_MIN_SCORE = 75;

type FetchLike = typeof fetch;

type ProviderAttempt = {
  decision: WardLookupResult | null;
  errors: Array<{ provider: string; reason: string }>;
};

/**
 * Resolves a DC street address to a Ward 7 decision.
 * Uses the DC MAR 2 geocoder when `DC_MAR_API_KEY` is set, then the US Census geocoder and the public DC ward layer.
 * Returns unavailable when every attempted provider fails.
 */
export async function lookupDcWard(address: string, fetchImpl: FetchLike = fetch): Promise<WardLookupResult> {
  const trimmed = address.trim();
  if (!trimmed) return decideWard('', false);

  const mar = await lookupMar(trimmed, fetchImpl);
  if (mar.decision) return mar.decision;

  const census = await lookupCensus(trimmed, fetchImpl);
  const failures = census.decision
    ? [...mar.errors, ...census.errors].filter((failure) => failure.reason !== 'no match')
    : [...mar.errors, ...census.errors];
  reportProviderFailures(failures);
  if (census.decision) return census.decision;

  return decideWard('', false);
}

async function lookupMar(address: string, fetchImpl: FetchLike): Promise<ProviderAttempt> {
  const apiKey = marApiKey();
  if (!apiKey) return { decision: null, errors: [] };

  const url = new URL(`${MAR_LOCATIONS_URL}/${encodeURIComponent(address)}/ward/false`);
  url.searchParams.set('apikey', apiKey);

  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) });
    if (!response.ok) return { decision: null, errors: [{ provider: 'mar', reason: `http ${response.status}` }] };

    const body = (await response.json()) as unknown;
    const ward = wardFromMarPayload(body);
    if (!ward) return { decision: null, errors: [{ provider: 'mar', reason: 'no match' }] };

    return { decision: decideWard(ward, true), errors: [] };
  } catch (error) {
    return { decision: null, errors: [{ provider: 'mar', reason: failureReason(error) }] };
  }
}

async function lookupCensus(address: string, fetchImpl: FetchLike): Promise<ProviderAttempt> {
  const url = new URL(CENSUS_GEOCODE_URL);
  url.searchParams.set('address', address);
  url.searchParams.set('benchmark', 'Public_AR_Current');
  url.searchParams.set('format', 'json');

  let location: { lat: number; lng: number } | null = null;
  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) });
    if (!response.ok) {
      return { decision: null, errors: [{ provider: 'census', reason: `http ${response.status}` }] };
    }

    const body = (await response.json()) as {
      result?: { addressMatches?: Array<{ coordinates?: { x?: number; y?: number } }> };
    };
    const coordinates = body.result?.addressMatches?.[0]?.coordinates;
    if (typeof coordinates?.x !== 'number' || typeof coordinates.y !== 'number') {
      return { decision: null, errors: [{ provider: 'census', reason: 'no match' }] };
    }

    location = { lat: coordinates.y, lng: coordinates.x };
  } catch (error) {
    return { decision: null, errors: [{ provider: 'census', reason: failureReason(error) }] };
  }

  const ward = await wardAtPoint(location.lat, location.lng, fetchImpl);
  if (!ward.confirmed) {
    return { decision: null, errors: [{ provider: 'ward-layer', reason: ward.reason }] };
  }

  return { decision: decideWard(ward.number, true), errors: [] };
}

async function wardAtPoint(
  lat: number,
  lng: number,
  fetchImpl: FetchLike
): Promise<{ confirmed: true; number: string } | { confirmed: false; reason: string }> {
  const url = new URL(WARD_QUERY_URL);
  url.searchParams.set('geometry', `${lng},${lat}`);
  url.searchParams.set('geometryType', 'esriGeometryPoint');
  url.searchParams.set('inSR', '4326');
  url.searchParams.set('spatialRel', 'esriSpatialRelIntersects');
  url.searchParams.set('outFields', 'WARD,WARD_ID,NAME');
  url.searchParams.set('returnGeometry', 'false');
  url.searchParams.set('f', 'json');

  try {
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) });
    if (!response.ok) return { confirmed: false, reason: `http ${response.status}` };

    const body = (await response.json()) as {
      features?: Array<{ attributes?: Record<string, unknown> }>;
    };
    if (!Array.isArray(body.features)) return { confirmed: false, reason: 'invalid response' };

    if (body.features.length === 0) return { confirmed: true, number: '' };

    const number = wardNumberFromAttributes(body.features[0]?.attributes);
    if (!number) return { confirmed: false, reason: 'invalid response' };

    return { confirmed: true, number };
  } catch (error) {
    return { confirmed: false, reason: failureReason(error) };
  }
}

function wardFromMarPayload(body: unknown): string {
  if (!body || typeof body !== 'object') return '';

  const payload = body as { Success?: boolean; Result?: unknown };
  if (payload.Success === false || !Array.isArray(payload.Result)) return '';

  for (const entry of payload.Result) {
    const ward = wardFromMarEntry(entry);
    if (ward) return ward;
  }

  return '';
}

function wardFromMarEntry(entry: unknown): string {
  if (!entry || typeof entry !== 'object') return '';

  const record = entry as {
    address?: { properties?: Record<string, unknown> };
    zones?: unknown;
  };
  const properties = record.address?.properties;
  const score = properties?._Score;
  if (typeof score === 'number' && score < MAR_MIN_SCORE) return '';

  const fromProperties = wardNumberFromAttributes({
    WARD: properties?.Ward ?? properties?.WARD,
    NAME: properties?.NAME
  });
  if (fromProperties) return fromProperties;

  return wardFromZones(record.zones);
}

function wardFromZones(zones: unknown): string {
  if (Array.isArray(zones)) {
    for (const zone of zones) {
      const ward = wardFromZoneRecord(zone);
      if (ward) return ward;
    }

    return '';
  }

  return wardFromZoneRecord(zones);
}

function wardFromZoneRecord(zone: unknown): string {
  if (!zone || typeof zone !== 'object') return '';

  const record = zone as Record<string, unknown>;
  const label = String(record.type ?? record.zone ?? record.name ?? record.Name ?? '');
  if (label && !/ward/i.test(label) && record.Ward == null && record.WARD == null) return '';

  return wardNumberFromAttributes({
    WARD: record.Ward ?? record.WARD ?? record.name ?? record.Name,
    NAME: record.NAME
  });
}

function marApiKey(): string {
  const runtime = globalThis as { process?: { env?: { DC_MAR_API_KEY?: string } } };

  return runtime.process?.env?.DC_MAR_API_KEY?.trim() ?? '';
}

function reportProviderFailures(errors: Array<{ provider: string; reason: string }>) {
  for (const error of errors) {
    console.error('ward lookup provider failed:', error.provider, error.reason);
  }
}

function failureReason(error: unknown): string {
  if (error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError')) return 'timeout';
  if (error instanceof Error && error.name) return error.name;

  return 'error';
}
