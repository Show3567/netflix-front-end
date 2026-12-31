import { REGIONS, toRegion } from './region.interface';

describe('regions', () => {
  it('puts every country in one region only', () => {
    const all = Object.values(REGIONS).flatMap(({ countries }) =>
      countries.split('|'),
    );
    expect(new Set(all).size).toBe(all.length);
    expect(all.every((code) => /^[A-Z]{2}$/.test(code))).toBeTrue();
    expect(REGIONS.other.countries.split('|')).toContain('HK');
  });

  it('ignores unknown regions in the url', () => {
    expect(toRegion('tw')).toBe('tw');
    expect(toRegion('xx')).toBeUndefined();
    expect(toRegion('toString')).toBeUndefined();
    expect(toRegion(null)).toBeUndefined();
  });
});
