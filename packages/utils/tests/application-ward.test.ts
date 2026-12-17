import { describe, expect, it } from 'vitest';

import { decideWard, wardNumberFromAttributes } from '../src/functions/application-ward';

describe('Ward 7 address decision', () => {
  it('reads the ward number from a DC GIS feature', () => {
    expect(wardNumberFromAttributes({ WARD: 'Ward 7' })).toBe('7');
    expect(wardNumberFromAttributes({ NAME: 'Ward 6' })).toBe('6');
    expect(wardNumberFromAttributes(null)).toBe('');
  });

  it('passes only Ward 7 and fails closed when the lookup did not run', () => {
    expect(decideWard('7', true).status).toBe('eligible');
    expect(decideWard('6', true).status).toBe('outside');
    expect(decideWard('6', true).message).toContain('outside Ward 7');
    expect(decideWard('', false).status).toBe('unavailable');
    expect(decideWard('', false).message).toBe(
      "We couldn't verify your address right now. Please check it and try again."
    );
  });
});
