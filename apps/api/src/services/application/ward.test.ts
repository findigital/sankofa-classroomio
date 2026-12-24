import { afterEach, describe, expect, it, vi } from 'vitest';

import { lookupDcWard } from './ward';

const originalKey = process.env.DC_MAR_API_KEY;

afterEach(() => {
  if (originalKey === undefined) delete process.env.DC_MAR_API_KEY;
  else process.env.DC_MAR_API_KEY = originalKey;
  vi.restoreAllMocks();
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

function marBody(ward: string, score = 96) {
  return {
    Success: true,
    Result: [
      {
        address: {
          properties: {
            _Score: score,
            Ward: ward,
            FullAddress: '4800 NANNIE HELEN BURROUGHS AVENUE NE'
          }
        }
      }
    ]
  };
}

function censusBody(lat = 38.899, lng = -76.934) {
  return {
    result: {
      addressMatches: [{ coordinates: { x: lng, y: lat } }]
    }
  };
}

function wardLayerBody(ward: string) {
  return { features: [{ attributes: { WARD: ward } }] };
}

describe('lookupDcWard', () => {
  it('uses a MAR hit for Ward 7', async () => {
    process.env.DC_MAR_API_KEY = 'test-mar-key';
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const result = await lookupDcWard('4800 Nannie Helen Burroughs Ave NE, Washington DC 20019', async (input) => {
      const url = String(input);
      expect(url).toContain('datagate.dc.gov');
      expect(url).toContain('apikey=test-mar-key');
      expect(url).not.toContain('geo.census.gov');

      return jsonResponse(marBody('Ward 7'));
    });

    expect(result.status).toBe('eligible');
    expect(result.ward).toBe('7');
    expect(errorLog).not.toHaveBeenCalled();
  });

  it('uses a MAR hit for an address outside Ward 7', async () => {
    process.env.DC_MAR_API_KEY = 'test-mar-key';
    const result = await lookupDcWard('1600 Pennsylvania Ave NW, Washington DC', async () => {
      return jsonResponse(marBody('Ward 2'));
    });

    expect(result.status).toBe('outside');
    expect(result.ward).toBe('2');
    expect(result.message).toContain('outside Ward 7');
  });

  it('falls back to the Census geocoder and the DC ward layer when MAR fails', async () => {
    process.env.DC_MAR_API_KEY = 'test-mar-key';
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const result = await lookupDcWard('4800 Nannie Helen Burroughs Ave NE, Washington DC 20019', async (input) => {
      const url = String(input);
      if (url.includes('datagate.dc.gov')) return new Response('nope', { status: 503 });
      if (url.includes('geo.census.gov')) return jsonResponse(censusBody());

      return jsonResponse(wardLayerBody('7'));
    });

    expect(result.status).toBe('eligible');
    expect(result.ward).toBe('7');
    expect(errorLog).toHaveBeenCalledWith('ward lookup provider failed:', 'mar', 'http 503');
  });

  it('fails closed with a retry message when every provider fails', async () => {
    process.env.DC_MAR_API_KEY = 'test-mar-key';
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const result = await lookupDcWard('4800 Nannie Helen Burroughs Ave NE, Washington DC 20019', async (input) => {
      const url = String(input);
      if (url.includes('datagate.dc.gov')) return new Response('nope', { status: 503 });
      if (url.includes('geo.census.gov')) return jsonResponse(censusBody());

      return new Response('nope', { status: 503 });
    });

    expect(result.status).toBe('unavailable');
    expect(result.message).toBe("We couldn't verify your address right now. Please check it and try again.");
    expect(errorLog).toHaveBeenCalledWith('ward lookup provider failed:', 'mar', 'http 503');
    expect(errorLog).toHaveBeenCalledWith('ward lookup provider failed:', 'ward-layer', 'http 503');
  });

  it('fails closed when the Census geocoder also fails', async () => {
    process.env.DC_MAR_API_KEY = 'test-mar-key';
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const result = await lookupDcWard('123 Example Street, Washington, DC', async () => {
      return new Response('nope', { status: 503 });
    });

    expect(result.status).toBe('unavailable');
    expect(errorLog).toHaveBeenCalledWith('ward lookup provider failed:', 'mar', 'http 503');
    expect(errorLog).toHaveBeenCalledWith('ward lookup provider failed:', 'census', 'http 503');
  });

  it('checks the ward without a MAR key by using Census and the ward layer', async () => {
    delete process.env.DC_MAR_API_KEY;
    const result = await lookupDcWard('1600 Pennsylvania Ave NW, Washington DC', async (input) => {
      const url = String(input);
      expect(url).not.toContain('datagate.dc.gov');
      if (url.includes('geo.census.gov')) return jsonResponse(censusBody(38.8987, -77.0352));

      return jsonResponse(wardLayerBody('2'));
    });

    expect(result.status).toBe('outside');
    expect(result.ward).toBe('2');
  });
});
