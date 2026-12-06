import { MESSAGES } from '~/modules/constants';
import { getP3MaxChroma, getP3MaxColor } from '~/p3';
import parseCSS from '~/parse-css';

import { brightPink, green, orange, violet, yellow } from './__fixtures__';

describe.each([
  { name: 'getP3MaxChroma', fn: getP3MaxChroma },
  { name: 'getP3MaxColor', fn: getP3MaxColor },
])('$name with out-of-range strings', ({ fn }) => {
  it.each(['rgb(300 0 0)', 'oklch(1.5 0.1 30)', 'oklch(2 .1 400)', 'hsl(400 50% 50%)'])(
    'should throw on %s',
    input => {
      expect(() => fn(input)).toThrow(MESSAGES.invalidRange);
    },
  );

  it('should accept a string resolved with parseCSS first', () => {
    expect(() => fn(parseCSS('rgb(300 0 0)', 'oklch'))).not.toThrow();
  });
});

describe('getP3MaxChroma', () => {
  it.each([
    { input: brightPink.hex, expected: 0.28642 },
    { input: brightPink.oklch, expected: 0.28643 },
    { input: green.hslString, expected: 0.30921 },
    { input: green.oklch, expected: 0.30921 },
    { input: orange.oklabString, expected: 0.22488 },
    { input: orange.oklch, expected: 0.22488 },
    { input: violet.oklchString, expected: 0.30223 },
    { input: violet.oklch, expected: 0.30223 },
    { input: yellow.rgbString, expected: 0.16983 },
    { input: yellow.oklch, expected: 0.16983 },
    { input: { l: 0.8853, c: 0.1, h: 188 }, expected: 0.20772 },
    { input: { l: 0.6941, c: 0.1, h: 344 }, expected: 0.33028 },
    { input: { l: 0.8471, c: 0.1, h: 143 }, expected: 0.34369 },
    { input: { l: 0.86, c: 0.1, h: 143.15 }, expected: 0.34781 },
    { input: { l: 0.7, c: 0.1, h: 139 }, expected: 0.2594 },
  ])('should return $expected for $input', ({ input, expected }) => {
    expect(getP3MaxChroma(input)).toBe(expected);
  });

  it('should return 0 for achromatic colors', () => {
    expect(getP3MaxChroma('#808080')).toBe(0);
    expect(getP3MaxChroma('#fff')).toBe(0);
    expect(getP3MaxChroma('oklch(0.5 0 none)')).toBe(0);
  });

  it('should ignore the chroma of an LCH object', () => {
    expect(getP3MaxChroma({ l: 0.5, c: 0, h: 30 })).toBe(getP3MaxChroma({ l: 0.5, c: 0.1, h: 30 }));
  });

  it('should return 0 at lightness 0', () => {
    expect(getP3MaxChroma({ l: 0, c: 0.1, h: 30 })).toBe(0);
  });

  it.each([-1, 1.5, NaN])('should throw with precision %s', precision => {
    expect(() => getP3MaxChroma({ l: 0.5, c: 0.1, h: 120 }, precision)).toThrow(MESSAGES.precision);
  });
});

describe('getP3MaxColor', () => {
  it.each([
    { input: brightPink.oklch, expected: 'oklch(63.269% 0.28643 19.902)' },
    { input: brightPink.hex, expected: 'oklch(63.269% 0.28642 19.902)' },
    { input: green.hslString, expected: 'oklch(86.876% 0.30921 144.66)' },
    { input: orange.oklabString, expected: 'oklch(70.622% 0.22488 46.11)' },
    { input: violet.oklchString, expected: 'oklch(47.642% 0.30223 274.94)' },
    { input: yellow.rgbString, expected: 'oklch(92.235% 0.16983 97.778)' },
  ])('should return $expected for $input', ({ input, expected }) => {
    expect(getP3MaxColor(input)).toBe(expected);
  });

  it('should keep the input alpha', () => {
    expect(getP3MaxColor('oklch(0.7 0.1 200 / 0.5)')).toBe('oklch(70% 0.15951 200 / 50%)');
    expect(getP3MaxColor({ l: 0.5, c: 0.1, h: 30, alpha: 0.5 })).toBe(
      'oklch(50% 0.22409 30 / 50%)',
    );
  });

  it('should return achromatic colors unchanged', () => {
    expect(getP3MaxColor('#808080')).toBe('oklch(59.987% 0 none)');
    expect(getP3MaxColor('#000')).toBe('oklch(0% 0 none)');
  });
});

describe.each([
  { name: 'getP3MaxChroma', fn: getP3MaxChroma },
  { name: 'getP3MaxColor', fn: getP3MaxColor },
])('$name with invalid input', ({ fn }) => {
  it.each(['', null, 42])('should throw on %j', input => {
    // @ts-expect-error - invalid input
    expect(() => fn(input)).toThrow(MESSAGES.inputString);
  });

  it.each([
    { l: -0.1, c: 0.1, h: 0 },
    { l: 1.1, c: 0.1, h: 0 },
    { l: 0.5, c: 0.1, h: -20 },
    { l: 0.5, c: 0.1, h: 420 },
    { l: 0.5, c: -5, h: 30 },
    { l: 0.5, h: 30 },
    { l: '0.5', c: 0.2, h: 20 },
  ])('should throw on %j', input => {
    // @ts-expect-error - invalid input
    expect(() => fn(input)).toThrow(MESSAGES.invalid);
  });
});
