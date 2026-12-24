import type { DocumentAddressCheckStatus } from '../constants/application';

export type ParsedStreetAddress = {
  houseNumber: string;
  streetName: string;
  quadrant: string;
  display: string;
};

const STREET_TYPES: Record<string, string> = {
  st: 'street',
  street: 'street',
  ave: 'avenue',
  av: 'avenue',
  avenue: 'avenue',
  rd: 'road',
  road: 'road',
  blvd: 'boulevard',
  boulevard: 'boulevard',
  pl: 'place',
  place: 'place',
  ter: 'terrace',
  terrace: 'terrace',
  dr: 'drive',
  drive: 'drive',
  ct: 'court',
  court: 'court',
  pkwy: 'parkway',
  pky: 'parkway',
  parkway: 'parkway',
  ln: 'lane',
  lane: 'lane',
  hwy: 'highway',
  highway: 'highway',
  cir: 'circle',
  circle: 'circle',
  sq: 'square',
  square: 'square',
  trl: 'trail',
  trail: 'trail',
  way: 'way'
};

const DIRECTIONS: Record<string, string> = {
  n: 'north',
  s: 'south',
  e: 'east',
  w: 'west',
  north: 'north',
  south: 'south',
  east: 'east',
  west: 'west'
};

const QUADRANTS: Record<string, string> = {
  ne: 'NE',
  nw: 'NW',
  se: 'SE',
  sw: 'SW',
  northeast: 'NE',
  northwest: 'NW',
  southeast: 'SE',
  southwest: 'SW'
};

const QUADRANT_PATTERN =
  'NE|NW|SE|SW|Northeast|Northwest|Southeast|Southwest|North\\s+East|North\\s+West|South\\s+East|South\\s+West';
const STREET_TYPE_PATTERN =
  'St|Street|Ave|Avenue|Av|Rd|Road|Blvd|Boulevard|Pl|Place|Ter|Terrace|Dr|Drive|Ct|Court|Pkwy|Parkway|Pky|Ln|Lane|Hwy|Highway|Cir|Circle|Sq|Square|Trl|Trail|Way';

const ADDRESS_WITH_QUADRANT = new RegExp(
  `\\b(\\d{1,6})\\s+([A-Za-z][A-Za-z0-9.'-]*(?:\\s+[A-Za-z][A-Za-z0-9.'-]*){0,7})\\s+(${QUADRANT_PATTERN})\\b`,
  'gi'
);
const ADDRESS_WITH_TYPE = new RegExp(
  `\\b(\\d{1,6})\\s+([A-Za-z][A-Za-z0-9.'-]*(?:\\s+[A-Za-z][A-Za-z0-9.'-]*){0,7})\\s+(${STREET_TYPE_PATTERN})\\b`,
  'gi'
);

type AddressSpan = { start: number; end: number; text: string };

/**
 * Reads street addresses out of document text. A document matches when any one of them matches.
 */
export function extractStreetAddresses(value: string): ParsedStreetAddress[] {
  const prepared = stripUnitClauses(value).replace(/[.,]/g, ' ');
  const spans = collectSpans(prepared);
  const parsed: ParsedStreetAddress[] = [];
  const seen = new Set<string>();

  for (const span of spans) {
    const address = parseAddressSpan(span.text);
    if (!address) continue;

    const key = `${address.houseNumber}|${address.streetName}|${address.quadrant}`;
    if (seen.has(key)) continue;

    seen.add(key);
    parsed.push(address);
  }

  return parsed;
}

export function streetAddressesMatch(typed: string, extracted: string): boolean {
  const left = extractStreetAddresses(typed)[0];
  const right = extractStreetAddresses(extracted)[0];
  if (!left || !right) return false;
  if (left.houseNumber !== right.houseNumber) return false;
  if (left.quadrant !== right.quadrant) return false;

  return streetNamesClose(left.streetName, right.streetName);
}

export function chooseDocumentAddress(input: {
  textFound: boolean;
  extracted: string[];
  typedAddress: string;
}): { kind: 'unreadable' } | { kind: 'match'; address: string } | { kind: 'different'; address: string } {
  if (!input.textFound || input.extracted.length === 0) return { kind: 'unreadable' };

  for (const candidate of input.extracted) {
    if (streetAddressesMatch(input.typedAddress, candidate)) {
      return { kind: 'match', address: displayOf(candidate) };
    }
  }

  return { kind: 'different', address: displayOf(input.extracted[0] ?? '') };
}

export function statusForMatchedAddress(
  wardStatus: 'eligible' | 'outside' | 'unavailable'
): DocumentAddressCheckStatus {
  if (wardStatus === 'eligible') return 'match';
  if (wardStatus === 'outside') return 'not_ward_7';

  return 'unavailable';
}

function displayOf(value: string): string {
  return extractStreetAddresses(value)[0]?.display.slice(0, 180) ?? '';
}

function collectSpans(value: string): AddressSpan[] {
  const found: AddressSpan[] = [];
  for (const pattern of [ADDRESS_WITH_QUADRANT, ADDRESS_WITH_TYPE]) {
    pattern.lastIndex = 0;
    for (const match of value.matchAll(pattern)) {
      const start = match.index ?? 0;
      found.push({ start, end: start + match[0].length, text: match[0] });
    }
  }

  found.sort((left, right) => left.start - right.start || right.end - left.end);
  const kept: AddressSpan[] = [];
  let coveredUntil = -1;
  for (const span of found) {
    if (span.start < coveredUntil) continue;

    kept.push(span);
    coveredUntil = span.end;
  }

  return kept;
}

function parseAddressSpan(value: string): ParsedStreetAddress | null {
  const tokens = value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length < 2 || !/^\d{1,6}$/.test(tokens[0] ?? '')) return null;

  const houseNumber = String(Number(tokens[0]));
  let rest = tokens.slice(1);
  let quadrant = '';
  const trailing = rest[rest.length - 1] ?? '';
  const pair = rest.length >= 2 ? `${rest[rest.length - 2]} ${rest[rest.length - 1]}` : '';
  if (QUADRANTS[pair.replace(/\s+/g, '')] || QUADRANTS[pair]) {
    quadrant = QUADRANTS[pair.replace(/\s+/g, '')] ?? QUADRANTS[pair] ?? '';
    rest = rest.slice(0, -2);
  } else if (QUADRANTS[trailing]) {
    quadrant = QUADRANTS[trailing] ?? '';
    rest = rest.slice(0, -1);
  }

  const streetName = rest.map((token) => STREET_TYPES[token] ?? DIRECTIONS[token] ?? token).join(' ');
  if (streetName.length < 2) return null;

  const displayStreet = streetName.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  const display = `${houseNumber} ${displayStreet}${quadrant ? ` ${quadrant}` : ''}`;

  return { houseNumber, streetName, quadrant, display };
}

function streetNamesClose(left: string, right: string): boolean {
  if (left === right) return true;

  const limit = Math.max(left.length, right.length) >= 8 ? 2 : 1;

  return withinEditDistance(left, right, limit);
}

function withinEditDistance(left: string, right: string, limit: number): boolean {
  if (Math.abs(left.length - right.length) > limit) return false;

  const row = Array.from({ length: left.length + 1 }, (_, index) => index);
  for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
    let previous = row[0] ?? 0;
    row[0] = rightIndex;
    let rowMin = row[0];
    for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
      const current = row[leftIndex] ?? 0;
      const cost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      const inserted = (row[leftIndex] ?? 0) + 1;
      const deleted = (row[leftIndex - 1] ?? 0) + 1;
      const replaced = previous + cost;
      const next = Math.min(inserted, deleted, replaced);
      row[leftIndex] = next;
      previous = current;
      if (next < rowMin) rowMin = next;
    }
    if (rowMin > limit) return false;
  }

  return (row[left.length] ?? limit + 1) <= limit;
}

function stripUnitClauses(value: string): string {
  return value
    .replace(/#\s*[a-z0-9-]+/gi, ' ')
    .replace(/\b(?:apartment|apt|unit|suite|ste|floor|fl|bldg|building)\b\.?\s*[a-z0-9-]*/gi, ' ');
}
