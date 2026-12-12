import { MESSAGES } from '~/modules/constants';
import parseCSS from '~/parse-css';
import random from '~/random';

import { ColorType } from '~/types';

describe('random', () => {
  it.each(['hex', 'hsl', 'oklab', 'oklch', 'rgb'] as Array<ColorType>)(
    'should return a valid %s color',
    type => {
      const color = random({ format: type });

      expect(color).toBeDefined();
    },
  );

  it('should accept a format string', () => {
    expect(random('hsl')).toMatch(/^hsl\(/);
    expect(random('oklch')).toMatch(/^oklch\(/);
  });

  it('should treat null as no options', () => {
    // @ts-expect-error - null options
    expect(random(null)).toMatch(/^#[\da-f]{6}$/);
  });

  it.each([5, true, ['hsl']])('should throw for options %j', options => {
    // @ts-expect-error - invalid options
    expect(() => random(options)).toThrow(MESSAGES.options);
  });

  it('should throw for an invalid format string', () => {
    // @ts-expect-error - invalid format
    expect(() => random('bogus')).toThrow(MESSAGES.format);
  });

  it.each(['maxHue', 'maxLightness', 'maxSaturation', 'minHue', 'minLightness', 'minSaturation'])(
    'should throw when %s is not a number',
    key => {
      expect(() => random({ [key]: NaN })).toThrow(`${key} must be a number`);
      expect(() => random({ [key]: '50' as unknown as number })).toThrow(`${key} must be a number`);
    },
  );

  describe('with HSL constraints', () => {
    it('should respect fixed saturation (min === max)', () => {
      const color = random({ format: 'hsl', minSaturation: 50, maxSaturation: 50 });
      const parsed = parseCSS(color, 'hsl');

      expect(parsed.s).toBe(50);
    });

    it('should respect fixed lightness (min === max)', () => {
      const color = random({ format: 'hsl', minLightness: 75, maxLightness: 75 });
      const parsed = parseCSS(color, 'hsl');

      expect(parsed.l).toBe(75);
    });

    it('should respect saturation range', () => {
      for (let index = 0; index < 20; index++) {
        const color = random({ format: 'hsl', minSaturation: 60, maxSaturation: 80 });
        const parsed = parseCSS(color, 'hsl');

        expect(parsed.s).toBeGreaterThanOrEqual(60);
        expect(parsed.s).toBeLessThanOrEqual(80);
      }
    });

    it('should respect lightness range', () => {
      for (let index = 0; index < 20; index++) {
        const color = random({ format: 'hsl', minLightness: 20, maxLightness: 40 });
        const parsed = parseCSS(color, 'hsl');

        expect(parsed.l).toBeGreaterThanOrEqual(20);
        expect(parsed.l).toBeLessThanOrEqual(40);
      }
    });

    it('should respect hue range (normal case)', () => {
      for (let index = 0; index < 20; index++) {
        const color = random({ format: 'hsl', minHue: 60, maxHue: 120 });
        const parsed = parseCSS(color, 'hsl');

        expect(parsed.h).toBeGreaterThanOrEqual(60);
        expect(parsed.h).toBeLessThanOrEqual(120);
      }
    });

    it('should respect hue range with wrap-around', () => {
      for (let index = 0; index < 20; index++) {
        const color = random({ format: 'hsl', minHue: 330, maxHue: 30 });
        const parsed = parseCSS(color, 'hsl');

        // Hue should be either >= 330 OR <= 30 (wraps around 0)
        expect(parsed.h >= 330 || parsed.h <= 30).toBe(true);
      }
    });
  });
});
