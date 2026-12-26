import { MESSAGES } from '~/modules/constants';
import scale, { type ScaleOptions } from '~/scale';

import { brightPink, green, orange, violet, yellow } from './__fixtures__';

describe('scale', () => {
  describe('basic functionality', () => {
    it.each<{ input: string; options?: ScaleOptions }>([
      { input: brightPink.hex, options: undefined },
      { input: brightPink.hex, options: { maxLightness: 0.9 } },
      { input: brightPink.hex, options: { minLightness: 0.1 } },
      { input: brightPink.hex, options: { format: 'oklch' } },
      { input: green.hslString, options: undefined },
      { input: green.hslString, options: { variant: 'deep' } },
      { input: orange.oklabString, options: undefined },
      { input: orange.oklabString, options: { lightnessCurve: 1.2 } },
      { input: orange.oklabString, options: { variant: 'neutral' } },
      { input: violet.oklchString, options: undefined },
      { input: violet.oklchString, options: { variant: 'pastel' } },
      { input: yellow.rgbString, options: undefined },
      { input: yellow.rgbString, options: { variant: 'subtle' } },
      { input: 'oklch(0.65 0.3 27.34)', options: undefined },
      { input: '#d4ffc7', options: { variant: 'vibrant' } },
      { input: '#808080', options: undefined },
      { input: 'lightblue', options: undefined },
    ])('should return properly with $input and $options', ({ input, options }) => {
      expect(scale(input, options)).toMatchSnapshot();
    });

    it('should fail with invalid parameters', () => {
      // @ts-expect-error - invalid parameters
      expect(() => scale(undefined)).toThrow(MESSAGES.inputString);
    });
  });

  describe('steps option', () => {
    it.each([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20])(
      'should generate correct keys for steps: %d',
      steps => {
        const result = scale(violet.hex, { steps });
        const keys = Object.keys(result).map(Number);

        expect(keys).toHaveLength(steps);
        expect(result).toMatchSnapshot();
      },
    );

    it('should clamp steps below minimum to 3', () => {
      const result = scale(violet.hex, { steps: 1 });
      const keys = Object.keys(result).map(Number);

      expect(keys).toHaveLength(3);
      expect(keys).toEqual([100, 500, 900]);
    });

    it('should clamp steps above maximum to 20', () => {
      const result = scale(violet.hex, { steps: 25 });
      const keys = Object.keys(result).map(Number);

      expect(keys).toHaveLength(20);
    });

    it('should round non-integer steps', () => {
      const result = scale(violet.hex, { steps: 7.5 });
      const keys = Object.keys(result).map(Number);

      expect(keys).toHaveLength(8);
    });

    it.each([NaN, '6', null])('should throw for steps %j', steps => {
      // @ts-expect-error - invalid steps
      expect(() => scale(violet.hex, { steps })).toThrow(MESSAGES.steps);
    });
  });

  it.each(['hex', 5, []])('should throw for options %j', options => {
    // @ts-expect-error - invalid options
    expect(() => scale(violet.hex, options)).toThrow(MESSAGES.options);
  });

  it('should treat null options as no options', () => {
    // @ts-expect-error - null options
    expect(scale(violet.hex, null)).toEqual(scale(violet.hex));
  });

  describe('mode option', () => {
    it.each(['drak', 'Light', ''])('should throw for mode %j', mode => {
      // @ts-expect-error - invalid mode
      expect(() => scale(violet.hex, { mode })).toThrow(MESSAGES.mode);
    });

    it('should generate light mode by default', () => {
      const result = scale(violet.hex);

      expect(result).toMatchSnapshot();
    });

    it('should generate dark mode with inverted lightness', () => {
      const result = scale(violet.hex, { mode: 'dark' });

      expect(result).toMatchSnapshot();
    });

    it('should have different lightness values in light vs dark mode', () => {
      const lightResult = scale(violet.hex, { mode: 'light', format: 'oklch' });
      const darkResult = scale(violet.hex, { mode: 'dark', format: 'oklch' });

      // In light mode, 50 should be lightest (highest l)
      // In dark mode, 50 should be darkest (lowest l)
      // Parse the oklch strings to compare
      const extractLightness = (color: string) => {
        const match = color.match(/oklch\(([\d.]+)%/);

        return match ? parseFloat(match[1]) : 0;
      };

      expect(extractLightness(lightResult[50])).toBeGreaterThan(extractLightness(lightResult[950]));
      expect(extractLightness(darkResult[50])).toBeLessThan(extractLightness(darkResult[950]));
    });

    it.each([1.5, { low: 1.5, high: 1 }, { low: 1, high: 2 }])(
      'should make reversed an exact key-reversal of light (lightnessCurve: %o)',
      lightnessCurve => {
        const light = scale(violet.hex, { lightnessCurve, mode: 'light' });
        const reversed = scale(violet.hex, { lightnessCurve, mode: 'reversed' });
        const keys = Object.keys(light).map(Number);

        keys.forEach((key, index) => {
          expect(reversed[key]).toBe(light[keys[keys.length - 1 - index]]);
        });
      },
    );

    it('should match dark only when lightnessCurve is linear', () => {
      expect(scale(violet.hex, { lightnessCurve: 1, mode: 'reversed' })).toEqual(
        scale(violet.hex, { lightnessCurve: 1, mode: 'dark' }),
      );
      expect(scale(violet.hex, { lightnessCurve: 1.5, mode: 'reversed' })).not.toEqual(
        scale(violet.hex, { lightnessCurve: 1.5, mode: 'dark' }),
      );
    });

    it('should move a locked color to the mirrored key', () => {
      const light = scale(violet.hex, { lock: 300, mode: 'light' });
      const reversed = scale(violet.hex, { lock: 300, mode: 'reversed' });

      expect(reversed[700]).toBe(light[300]);
    });
  });

  describe('chromaCurve option', () => {
    it('should maintain constant chroma with chromaCurve: 0 (default)', () => {
      const result = scale(violet.hex, { format: 'oklch' });

      expect(result).toMatchSnapshot();
    });

    it('should apply parabolic curve with chromaCurve: 1 (legacy)', () => {
      const result = scale(violet.hex, { chromaCurve: 1, format: 'oklch' });

      expect(result).toMatchSnapshot();
    });

    it('should interpolate with chromaCurve: 0.5', () => {
      const result = scale(violet.hex, { chromaCurve: 0.5, format: 'oklch' });

      expect(result).toMatchSnapshot();
    });

    it('should throw for out-of-range scalar values', () => {
      expect(() => scale(violet.hex, { chromaCurve: 1.2 })).toThrow('chromaCurve');
      expect(() => scale(violet.hex, { chromaCurve: -0.1 })).toThrow('chromaCurve');
    });

    it('should have different chroma values between chromaCurve 0 and 1', () => {
      const constantChroma = scale(violet.hex, { chromaCurve: 0, format: 'oklch' });
      const parabolicChroma = scale(violet.hex, { chromaCurve: 1, format: 'oklch' });

      // Extract chroma from oklch strings
      const extractChroma = (color: string) => {
        const match = color.match(/oklch\([\d.]+% ([\d.]+)/);

        return match ? parseFloat(match[1]) : 0;
      };

      // At extremes (50 and 950), both curves are gamut-limited to the same max chroma
      // The chromaCurve effect is only visible where the desired chroma is within gamut
      expect(extractChroma(constantChroma[50])).toBe(extractChroma(parabolicChroma[50]));
      expect(extractChroma(constantChroma[950])).toBe(extractChroma(parabolicChroma[950]));

      // At mid-lightness (500), parabolic should have higher chroma than at extremes
      // because the parabolic curve peaks at mid-lightness
      expect(extractChroma(parabolicChroma[500])).toBeGreaterThan(
        extractChroma(parabolicChroma[50]),
      );
    });
  });

  describe('lightnessCurve low/high', () => {
    const input = 'oklch(61.1% 0.144 227.18)';

    const extractLightness = (color: string) => {
      const match = color.match(/oklch\(([\d.]+)%/);

      return match ? parseFloat(match[1]) : -1;
    };

    it('should treat a scalar as { low: x, high: x }', () => {
      expect(scale(input, { lightnessCurve: 1.5 })).toEqual(
        scale(input, { lightnessCurve: { low: 1.5, high: 1.5 } }),
      );
      expect(scale(input, { lightnessCurve: 1.2, lock: 500 })).toEqual(
        scale(input, { lightnessCurve: { low: 1.2, high: 1.2 }, lock: 500 }),
      );
    });

    it('should shape each half independently when locked', () => {
      const reference = scale(input, { format: 'oklch', lock: 500 });
      const darkOnly = scale(input, {
        format: 'oklch',
        lightnessCurve: { low: 1.5, high: 1 },
        lock: 500,
      });

      // light half untouched (low matches the 1.5 default), dark half reshaped
      expect(extractLightness(darkOnly[100])).toBe(extractLightness(reference[100]));
      expect(extractLightness(darkOnly[500])).toBe(extractLightness(reference[500]));
      expect(extractLightness(darkOnly[700])).not.toBe(extractLightness(reference[700]));
    });

    it('should stay monotonic and hit both bounds without lock', () => {
      const result = scale(input, {
        format: 'oklch',
        lightnessCurve: { low: 2.2, high: 0.7 },
        maxLightness: 0.97,
        minLightness: 0.2,
      });
      const values = Object.values(result).map(extractLightness);

      for (let index = 1; index < values.length; index++) {
        expect(values[index]).toBeLessThan(values[index - 1]);
      }

      expect(values[0]).toBeCloseTo(97, 1);
      expect(values[values.length - 1]).toBeCloseTo(20, 1);
    });

    it('should throw for non-positive exponents', () => {
      expect(() => scale(input, { lightnessCurve: 0 })).toThrow('lightnessCurve');
      expect(() => scale(input, { lightnessCurve: { low: 1.5, high: -1 } })).toThrow(
        'lightnessCurve',
      );
    });

    it('should throw a clean error for a non-object lightnessCurve', () => {
      expect(() => scale(input, { lightnessCurve: null as never })).toThrow(
        'lightnessCurve must be a number or an object.',
      );
    });
  });

  describe('chromaCurve object forms', () => {
    const input = 'oklch(61.1% 0.144 227.18)';

    const extractChroma = (color: string) => {
      const match = color.match(/oklch\([\d.]+% ([\d.]+)/);

      return match ? parseFloat(match[1]) : -1;
    };

    it('should treat a scalar as { amount: x } with peak 0.5', () => {
      expect(scale(input, { chromaCurve: 0.7 })).toEqual(
        scale(input, { chromaCurve: { amount: 0.7 } }),
      );
      expect(scale(input, { chromaCurve: 0.7 })).toEqual(
        scale(input, { chromaCurve: { amount: 0.7, peak: 0.5 } }),
      );
    });

    it('should move the chroma peak toward the configured side', () => {
      // muted input keeps the parabola below the gamut ceiling on both sides
      const muted = 'oklch(61.1% 0.07 227.18)';
      const lightPeak = scale(muted, { chromaCurve: { amount: 1, peak: 0.8 }, format: 'oklch' });
      const darkPeak = scale(muted, { chromaCurve: { amount: 1, peak: 0.3 }, format: 'oklch' });

      // peak 0.8 protects the light side; peak 0.3 drains it
      expect(extractChroma(lightPeak[200])).toBeGreaterThan(extractChroma(darkPeak[200]));
      // and vice versa on the dark side
      expect(extractChroma(darkPeak[800])).toBeGreaterThan(extractChroma(lightPeak[800]));
    });

    it('should preserve the input chroma at the locked step with { low, high }', () => {
      const result = scale(input, {
        chromaCurve: { low: 0.5, high: 0.9 },
        format: 'oklch',
        lock: 500,
      });

      expect(extractChroma(result[500])).toBeCloseTo(0.144, 3);
    });

    it('should not equal the scalar form for { low: x, high: x }', () => {
      expect(scale(input, { chromaCurve: { low: 0.5, high: 0.5 } })).not.toEqual(
        scale(input, { chromaCurve: 0.5 }),
      );
    });

    it('should desaturate the configured end with { low, high }', () => {
      const result = scale(input, {
        chromaCurve: { low: 0.9, high: 0.2 },
        format: 'oklch',
        lock: 500,
      });
      const reference = scale(input, { format: 'oklch', lock: 500 });

      expect(extractChroma(result[950])).toBeLessThan(extractChroma(reference[950]));
    });

    it('should derive the anchor fraction from saturation overrides', () => {
      const result = scale(input, {
        chromaCurve: { low: 0.5, high: 0.5 },
        format: 'oklch',
        saturation: 50,
      });

      expect(Object.keys(result)).toHaveLength(11);
      expect(extractChroma(result[500])).toBeGreaterThan(0);
    });

    it('should work with variants', () => {
      const result = scale(input, {
        chromaCurve: { low: 0.3, high: 0.6 },
        format: 'oklch',
        variant: 'pastel',
      });

      expect(Object.keys(result)).toHaveLength(11);
    });

    it('should throw for out-of-range object values', () => {
      expect(() => scale(input, { chromaCurve: { amount: 1.2 } })).toThrow('chromaCurve amount');
      expect(() => scale(input, { chromaCurve: { amount: 1, peak: 0 } })).toThrow(
        'chromaCurve peak',
      );
      expect(() => scale(input, { chromaCurve: { amount: 1, peak: 1 } })).toThrow(
        'chromaCurve peak',
      );
      expect(() => scale(input, { chromaCurve: { low: -0.1, high: 0.5 } })).toThrow(
        'chromaCurve low/high',
      );
    });

    it('should throw a clean error for a non-object chromaCurve', () => {
      expect(() => scale(input, { chromaCurve: null as never })).toThrow(
        'chromaCurve must be a number or an object.',
      );
    });
  });

  describe('hueShift option', () => {
    const input = 'oklch(61.1% 0.144 227.18)';

    const extractHue = (color: string) => {
      const match = color.match(/oklch\([\d.]+% [\d.]+ ([\d.]+)\)/);

      return match ? parseFloat(match[1]) : -1;
    };

    it('should match the default output with hueShift: 0', () => {
      expect(scale(input, { hueShift: 0 })).toEqual(scale(input));
    });

    it('should treat a scalar as { low: -x, high: x }', () => {
      expect(scale(input, { hueShift: 8 })).toEqual(
        scale(input, { hueShift: { low: -8, high: 8 } }),
      );
    });

    it('should preserve the input hue at the middle step and shift the endpoints', () => {
      const result = scale(input, { hueShift: { low: -10, high: 20 }, format: 'oklch' });

      expect(extractHue(result[500])).toBeCloseTo(227.18, 1);
      expect(extractHue(result[50])).toBeCloseTo(217.18, 1);
      expect(extractHue(result[950])).toBeCloseTo(247.18, 1);
    });

    it('should anchor shifts at the locked step', () => {
      const result = scale(input, {
        format: 'oklch',
        hueShift: { low: -10, high: 20 },
        lock: 700,
      });

      expect(extractHue(result[700])).toBeCloseTo(227.18, 1);
      expect(extractHue(result[50])).toBeCloseTo(217.18, 1);
      expect(extractHue(result[950])).toBeCloseTo(247.18, 1);
    });

    it('should wrap hues across 0°', () => {
      const result = scale('oklch(63% 0.2 16)', {
        format: 'oklch',
        hueShift: { low: -30, high: 0 },
      });

      expect(extractHue(result[50])).toBeCloseTo(346, 1);
    });

    it('should keep low/high tied to keys with mode: dark', () => {
      const result = scale(input, {
        format: 'oklch',
        hueShift: { low: -10, high: 20 },
        mode: 'dark',
      });

      expect(extractHue(result[50])).toBeCloseTo(217.18, 1);
      expect(extractHue(result[950])).toBeCloseTo(247.18, 1);
    });

    it('should throw for shifts outside [-180, 180]', () => {
      expect(() => scale(input, { hueShift: 200 })).toThrow('hueShift');
      expect(() => scale(input, { hueShift: { low: -200, high: 0 } })).toThrow('hueShift');
      expect(() => scale(input, { hueShift: null as never })).toThrow(
        'hueShift must be a number or an object.',
      );
    });
  });

  describe('saturation option', () => {
    it('should generate grayscale with saturation: 0', () => {
      const result = scale(violet.hex, { saturation: 0, format: 'oklch' });

      expect(result).toMatchSnapshot();
      // All shades should have 0 chroma
      Object.values(result).forEach(color => {
        const match = color.match(/oklch\([\d.]+% ([\d.]+)/);
        const chroma = match ? parseFloat(match[1]) : 1;

        expect(chroma).toBe(0);
      });
    });

    it('should use max chroma with saturation: 100', () => {
      const result = scale(violet.hex, { saturation: 100, format: 'oklch' });

      expect(result).toMatchSnapshot();
    });

    it('should override variant when both are set', () => {
      const resultWithSaturation = scale(violet.hex, {
        saturation: 50,
        variant: 'vibrant',
        format: 'oklch',
      });
      const resultWithoutVariant = scale(violet.hex, { saturation: 50, format: 'oklch' });

      expect(resultWithSaturation).toEqual(resultWithoutVariant);
    });
  });

  describe('lock option', () => {
    it('should preserve exact input color at locked position', () => {
      const input = '#224e2e';
      const result = scale(input, { lock: 500 });

      expect(result[500]).toBe(input);
    });

    it('should lock input color at step 500', () => {
      const input = '#8B5CF6';
      const result = scale(input, { lock: 500, format: 'oklch' });

      expect(result).toMatchSnapshot();
    });

    it('should apply "chromaCurve" to locked position', () => {
      const input = '#224e2e';
      const result = scale(input, { lock: 500, chromaCurve: 0.5 });

      expect(result[500]).toMatchSnapshot();
    });

    it('should apply "saturation" to locked position', () => {
      const input = '#224e2e';
      const result = scale(input, { lock: 500, saturation: 20 });

      expect(result[500]).toMatchSnapshot();
    });

    it('should lock at first key (50)', () => {
      const input = '#8B5CF6';
      const result = scale(input, { lock: 50, format: 'oklch' });

      expect(result).toMatchSnapshot();
    });

    it('should lock at last key (950)', () => {
      const input = '#8B5CF6';
      const result = scale(input, { lock: 950, format: 'oklch' });

      expect(result).toMatchSnapshot();
    });

    it.each([
      { lock: 999 },
      { lock: 123 },
      { lock: NaN },
      { lock: '500' },
      { lock: 150, steps: 11 },
    ])('should throw for $lock', options => {
      expect(() => scale(violet.hex, options as ScaleOptions)).toThrow(MESSAGES.lock);
    });

    it('should list the valid step keys in the lock error', () => {
      expect(() => scale(violet.hex, { lock: 999, steps: 5 })).toThrow(
        'lock must be one of the step keys: 100, 300, 500, 700, 900',
      );
    });

    it.each([
      { variant: 'vibrnat' },
      { variant: 'toString' },
      { variant: 'Deep' },
      { variant: 'bogus', saturation: 50 },
    ])('should throw for $variant', options => {
      expect(() => scale(violet.hex, options as ScaleOptions)).toThrow(MESSAGES.variant);
    });

    it('should work with different step counts', () => {
      const result = scale(violet.hex, { steps: 5, lock: 500, format: 'oklch' });
      const keys = Object.keys(result).map(Number);

      expect(keys).toEqual([100, 300, 500, 700, 900]);
      expect(result).toMatchSnapshot();
    });

    it('should warn when lock at first key ignores hueShift.low', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      scale(violet.hex, { lock: 50, hueShift: 30 });

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('lock at 50 ignores hueShift.low'),
      );
      warnSpy.mockRestore();
    });

    it('should warn when lock at last key ignores lightnessCurve.high', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      scale(violet.hex, { lock: 950, lightnessCurve: { low: 1.5, high: 1 } });

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('lock at 950 ignores lightnessCurve.high'),
      );
      warnSpy.mockRestore();
    });

    it('should warn when lock at extreme ignores endpoint chromaCurve', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      scale(violet.hex, { lock: 50, chromaCurve: { low: 0.3, high: 0.9 } });

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('lock at 50 ignores chromaCurve.low'),
      );
      warnSpy.mockRestore();
    });

    it('should not warn at extreme lock for symmetric options', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      scale(violet.hex, { lock: 50, hueShift: 0, lightnessCurve: 1.5 });

      expect(warnSpy).not.toHaveBeenCalled();
      warnSpy.mockRestore();
    });

    it('should not warn for an interior lock with asymmetric options', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      scale(violet.hex, { lock: 500, hueShift: { low: -15, high: 10 } });

      expect(warnSpy).not.toHaveBeenCalled();
      warnSpy.mockRestore();
    });

    it('should produce a colored scale from an achromatic endpoint chromaCurve', () => {
      const result = scale('oklch(0% 0 0)', {
        chromaCurve: { low: 0.5, high: 0.5 },
        format: 'oklch',
      });
      const chroma = (value: string) => Number(value.split(' ')[1]);

      expect(chroma(result[50])).toBeGreaterThan(0);
      expect(chroma(result[950])).toBeGreaterThan(0);
      expect(chroma(result[500])).toBe(0);
    });
  });

  describe('option interactions', () => {
    it('should work with lock + mode: dark', () => {
      const result = scale(violet.hex, { lock: 500, mode: 'dark', format: 'oklch' });

      expect(result).toMatchSnapshot();
    });

    it('should work with lock + steps', () => {
      const result = scale(violet.hex, { lock: 500, steps: 5, format: 'oklch' });

      expect(result).toMatchSnapshot();
    });
  });

  describe('return types', () => {
    it('should return Scale type when no steps provided', () => {
      const result = scale(violet.hex);

      // TypeScript should allow accessing ColorTokens keys
      expect(result[50]).toBeDefined();
      expect(result[100]).toBeDefined();
      expect(result[950]).toBeDefined();
    });

    it('should return Record<number, string> when steps provided', () => {
      const result = scale(violet.hex, { steps: 5 });
      const keys = Object.keys(result).map(Number);

      expect(keys).toEqual([100, 300, 500, 700, 900]);
    });
  });
});
