import { afterEach, describe, expect, it } from 'vitest';

import { lookupDcWard } from './ward';

const originalKey = process.env.GOOGLE_MAPS_API_KEY;

afterEach(() => {
  if (originalKey === undefined) delete process.env.GOOGLE_MAPS_API_KEY;
  else process.env.GOOGLE_MAPS_API_KEY = originalKey;
});

describe('lookupDcWard', () => {
  it('fails closed when the Google key is missing', async () => {
    delete process.env.GOOGLE_MAPS_API_KEY;
    const result = await lookupDcWard('123 Example Street, Washington, DC');

    expect(result.status).toBe('unavailable');
  });

  it('uses the geocoded point and the DC ward feature', async () => {
    process.env.GOOGLE_MAPS_API_KEY = 'test-key';
    const result = await lookupDcWard('123 Example Street, Washington, DC', async (input) => {
      const url = String(input);
      if (url.includes('geocode')) {
        return new Response(
          JSON.stringify({ status: 'OK', results: [{ geometry: { location: { lat: 38.86, lng: -76.95 } } }] }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({ features: [{ attributes: { WARD: '7' } }] }), { status: 200 });
    });

    expect(result.status).toBe('eligible');
    expect(result.ward).toBe('7');
  });

  it('marks an address outside Ward 7', async () => {
    process.env.GOOGLE_MAPS_API_KEY = 'test-key';
    const result = await lookupDcWard('1 Split ZIP, Washington, DC', async (input) => {
      const url = String(input);
      if (url.includes('geocode')) {
        return new Response(
          JSON.stringify({ status: 'OK', results: [{ geometry: { location: { lat: 38.88, lng: -76.98 } } }] }),
          { status: 200 }
        );
      }

      return new Response(JSON.stringify({ features: [{ attributes: { WARD: '6' } }] }), { status: 200 });
    });

    expect(result.status).toBe('outside');
    expect(result.message).toContain('outside Ward 7');
  });

  it('does not call a failed lookup an address outside Ward 7', async () => {
    process.env.GOOGLE_MAPS_API_KEY = 'test-key';
    const geocodeDown = await lookupDcWard('123 Example Street, Washington, DC', async () => {
      return new Response('nope', { status: 503 });
    });
    const wardLayerDown = await lookupDcWard('123 Example Street, Washington, DC', async (input) => {
      const url = String(input);
      if (url.includes('geocode')) {
        return new Response(
          JSON.stringify({ status: 'OK', results: [{ geometry: { location: { lat: 38.86, lng: -76.95 } } }] }),
          { status: 200 }
        );
      }

      return new Response('nope', { status: 503 });
    });

    expect(geocodeDown.status).toBe('unavailable');
    expect(wardLayerDown.status).toBe('unavailable');
  });
});
