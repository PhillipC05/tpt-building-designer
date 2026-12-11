import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import GISContextLoader from '../src/modules/GISContextLoader.js';
import { BuildingModel } from '../src/core/BuildingModel.js';

// Every network call goes through the stubbed fetch, so these tests never touch a map service.
const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

describe('GISContextLoader (fetch stubbed)', () => {
  let fetchMock;
  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('geocodes an address to coordinates and sends the required User-Agent', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([{ lat: '-36.8485', lon: '174.7633', display_name: 'Auckland' }]));
    const loader = new GISContextLoader({});
    const coords = await loader._geocode('Auckland');
    expect(coords).toEqual({ lat: -36.8485, lng: 174.7633, displayName: 'Auckland' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('format=json');
    expect(init.headers['User-Agent']).toBe('TPT-Building-Designer/1.0');
  });

  it('returns null when the address is not found', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));
    expect(await new GISContextLoader({})._geocode('nowhere at all')).toBeNull();
  });

  it('passes an upstream 429 through as a busy service, not a generic error', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 429));
    const err = await new GISContextLoader({})._geocode('Auckland').catch(e => e);
    expect(err.upstreamStatus).toBe(429);
    expect(err.message).toMatch(/busy/);
  });

  it('reports an unreachable service as 502', async () => {
    fetchMock.mockRejectedValueOnce(new Error('getaddrinfo ENOTFOUND'));
    const err = await new GISContextLoader({})._geocode('Auckland').catch(e => e);
    expect(err.upstreamStatus).toBe(502);
  });

  it('reports a timeout as 504', async () => {
    const timeout = new Error('timed out');
    timeout.name = 'TimeoutError';
    fetchMock.mockRejectedValueOnce(timeout);
    const err = await new GISContextLoader({})._geocode('Auckland').catch(e => e);
    expect(err.upstreamStatus).toBe(504);
  });

  it('builds a site context from coordinates with empty map data', async () => {
    // Nominatim and Overpass calls all get empty results
    fetchMock.mockImplementation(async () => jsonResponse({ elements: [] }));
    const building = new BuildingModel({ storeys: 10, buildingWidth: 30, buildingDepth: 20 });
    const context = await new GISContextLoader(building).loadSiteContextByCoords(-36.85, 174.76, 'Test site');
    expect(context.coordinates).toEqual({ lat: -36.85, lng: 174.76 });
    expect(context.displayName).toBe('Test site');
    expect(context.nearbyBuildings).toEqual([]);
    expect(context.nearbyAmenities).toEqual([]);
    expect(typeof context.loadedAt).toBe('string');
  });
});
