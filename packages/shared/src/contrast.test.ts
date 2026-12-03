import { contrastRatio, meetsContrast, parseHex, relativeLuminance } from './contrast';

describe('contrast', () => {
  it('parses hex colours', () => {
    expect(parseHex('#FF7A1A')).toEqual([255, 122, 26]);
  });

  it('rejects malformed colours', () => {
    expect(() => parseHex('#FFF')).toThrow();
    expect(() => parseHex('orange')).toThrow();
  });

  it('matches known WCAG values', () => {
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1, 5);
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 5);
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    // Reference value from the WebAIM contrast checker.
    expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });

  it('is symmetric', () => {
    expect(contrastRatio('#1B1F24', '#FFC81A')).toBeCloseTo(
      contrastRatio('#FFC81A', '#1B1F24'),
      10,
    );
  });

  it('applies AA thresholds', () => {
    expect(meetsContrast('#767676', '#FFFFFF', 'body')).toBe(true);
    expect(meetsContrast('#777777', '#FFFFFF', 'body')).toBe(false);
    expect(meetsContrast('#949494', '#FFFFFF', 'large')).toBe(true);
  });
});
