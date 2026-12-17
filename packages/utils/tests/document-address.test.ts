import { describe, expect, it } from 'vitest';

import {
  chooseDocumentAddress,
  extractStreetAddresses,
  statusForMatchedAddress,
  streetAddressesMatch
} from '../src/functions/document-address';

const TYPED = '4800 Nannie Helen Burroughs Ave NE, Washington, DC 20019';

describe('document address matching', () => {
  it('treats street abbreviations as the same street', () => {
    expect(streetAddressesMatch(TYPED, '4800 Nannie Helen Burroughs Avenue NE')).toBe(true);
    expect(streetAddressesMatch('100 East Capitol St NE', '100 East Capitol Street Northeast')).toBe(true);
    expect(streetAddressesMatch('12 Minnesota Ave SE', '12 Minnesota Avenue SE')).toBe(true);
    expect(streetAddressesMatch('9 Alabama Ave SE', '9 Alabama Road SE')).toBe(false);
    expect(streetAddressesMatch('15 Benning Rd NE', '15 Benning Road NE')).toBe(true);
    expect(streetAddressesMatch('20 Southern Ave SE', '20 Southern Boulevard SE')).toBe(false);
    expect(streetAddressesMatch('4 Dix St NE', '4 Dix Street NE')).toBe(true);
    expect(streetAddressesMatch('8 Ridge Pl SE', '8 Ridge Place SE')).toBe(true);
    expect(streetAddressesMatch('3 Hunt Ter NE', '3 Hunt Terrace NE')).toBe(true);
    expect(streetAddressesMatch('6 Division Dr NE', '6 Division Drive NE')).toBe(true);
    expect(streetAddressesMatch('11 49th St NE', '11 49th Court NE')).toBe(false);
    expect(streetAddressesMatch('14 East Capitol St NE', '14 East Capitol Court NE')).toBe(false);
    expect(streetAddressesMatch('18 Texas Ave SE', '18 Texas Avenue SE')).toBe(true);
    expect(streetAddressesMatch('22 Naylor Rd SE', '22 Naylor Road SE')).toBe(true);
    expect(streetAddressesMatch('30 Alabama Ave SE', '30 Alabama Pkwy SE')).toBe(false);
    expect(streetAddressesMatch('40 Southern Ave SE', '40 Southern Parkway SE')).toBe(false);
    expect(streetAddressesMatch('100 N Capitol St NE', '100 North Capitol Street NE')).toBe(true);
  });

  it('ignores apartment and unit numbers', () => {
    expect(streetAddressesMatch(TYPED, '4800 Nannie Helen Burroughs Ave NE Apt 4')).toBe(true);
    expect(streetAddressesMatch(TYPED, '4800 Nannie Helen Burroughs Avenue NE, Apartment 12B')).toBe(true);
    expect(streetAddressesMatch(TYPED, '4800 Nannie Helen Burroughs Ave NE #3')).toBe(true);
    expect(streetAddressesMatch(TYPED, '4800 Nannie Helen Burroughs Ave NE Unit 2')).toBe(true);
  });

  it('allows a small typo in the street name and rejects a quadrant mismatch', () => {
    expect(streetAddressesMatch(TYPED, '4800 Nannie Helen Burrough Ave NE')).toBe(true);
    expect(streetAddressesMatch(TYPED, '4800 Nannie Helen Burroughs Ave NW')).toBe(false);
    expect(streetAddressesMatch(TYPED, '4801 Nannie Helen Burroughs Ave NE')).toBe(false);
  });

  it('matches when any address on the document matches and ignores the name', () => {
    const bill = [
      'Avery Example',
      'avery.example@example.com',
      'Account 100200300',
      'Mailing office',
      '1600 Pennsylvania Ave NW',
      'Washington DC 20500',
      'Service address',
      '4800 Nannie Helen Burroughs Ave NE',
      'Washington DC 20019'
    ].join('\n');
    const extracted = extractStreetAddresses(bill).map((address) => address.display);

    expect(extracted).toContain('1600 Pennsylvania Avenue NW');
    expect(extracted).toContain('4800 Nannie Helen Burroughs Avenue NE');
    expect(extracted.join(' ')).not.toContain('avery.example@example.com');
    expect(extracted.join(' ')).not.toContain('100200300');

    const choice = chooseDocumentAddress({ textFound: true, extracted, typedAddress: TYPED });
    expect(choice).toEqual({ kind: 'match', address: '4800 Nannie Helen Burroughs Avenue NE' });
  });

  it('maps a matching address through the ward result and keeps a mismatch as different', () => {
    const match = chooseDocumentAddress({
      textFound: true,
      extracted: ['4800 Nannie Helen Burroughs Ave NE'],
      typedAddress: TYPED
    });
    expect(match.kind).toBe('match');
    expect(statusForMatchedAddress('eligible')).toBe('match');
    expect(statusForMatchedAddress('outside')).toBe('not_ward_7');
    expect(statusForMatchedAddress('unavailable')).toBe('unavailable');

    const different = chooseDocumentAddress({
      textFound: true,
      extracted: ['1600 Pennsylvania Ave NW'],
      typedAddress: TYPED
    });
    expect(different).toEqual({ kind: 'different', address: '1600 Pennsylvania Avenue NW' });

    expect(chooseDocumentAddress({ textFound: false, extracted: [], typedAddress: TYPED })).toEqual({
      kind: 'unreadable'
    });
    expect(chooseDocumentAddress({ textFound: true, extracted: [], typedAddress: TYPED })).toEqual({
      kind: 'unreadable'
    });
  });
});
