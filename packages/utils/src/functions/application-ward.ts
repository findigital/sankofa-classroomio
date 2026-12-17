import {
  eastRiverAddressUnavailableMessage,
  eastRiverWardEligibleMessage,
  eastRiverWardOutsideMessage
} from '../constants/east-river-program';

export type WardLookupStatus = 'eligible' | 'outside' | 'unavailable';

export type WardLookupResult = {
  status: WardLookupStatus;
  ward: string;
  message: string;
};

export function wardNumberFromAttributes(attributes: Record<string, unknown> | null | undefined): string {
  if (!attributes) return '';

  const raw = attributes.WARD ?? attributes.WARD_ID ?? attributes.NAME ?? '';
  const match = String(raw).match(/\d+/);

  return match?.[0] ?? '';
}

export function decideWard(ward: string, lookedUp: boolean): WardLookupResult {
  if (!lookedUp) {
    return { status: 'unavailable', ward: '', message: eastRiverAddressUnavailableMessage() };
  }

  if (ward === '7') {
    return { status: 'eligible', ward: '7', message: eastRiverWardEligibleMessage() };
  }

  return { status: 'outside', ward, message: eastRiverWardOutsideMessage() };
}
