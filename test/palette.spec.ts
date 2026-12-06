import { MESSAGES } from '~/modules/constants';
import palette from '~/palette';

import { brightPink, green, orange, violet, yellow } from './__fixtures__';

describe('palette', () => {
  it.each([
    { input: brightPink.hex, options: undefined },
    { input: green.hslString, options: { monochromatic: true } },
    { input: orange.oklabString, options: { size: 24 } },
    { input: violet.oklchString, options: { lightness: 90, size: 10 } },
    { input: yellow.rgbString, options: { saturation: 70, size: 5 } },
    { input: 'blue', options: undefined },
  ])('$input with $options should return the palette', ({ input, options }) => {
    expect(palette(input, options)).toMatchSnapshot();
  });

  it('should accept format as string shorthand', () => {
    expect(palette(brightPink.hex, 'oklch')).toMatchSnapshot();
    expect(palette(brightPink.hex, 'oklch')).toEqual(palette(brightPink.hex, { format: 'oklch' }));
  });

  it.each([
    { size: 2.5, expected: 3 },
    { size: 7.4, expected: 7 },
    { size: 1.5, expected: 2 },
  ])('should round size $size to $expected colors', ({ size, expected }) => {
    expect(palette(brightPink.hex, { size })).toHaveLength(expected);
    expect(palette(brightPink.hex, { size, monochromatic: true })).toHaveLength(expected);
  });

  it('should match the rounded size exactly', () => {
    expect(palette(brightPink.hex, { size: 2.5, monochromatic: true })).toEqual(
      palette(brightPink.hex, { size: 3, monochromatic: true }),
    );
  });

  it.each([1.4, 0, NaN])('should throw for size %s', size => {
    expect(() => palette(brightPink.hex, { size })).toThrow(MESSAGES.paletteSize);
  });

  it.each([150, -10, NaN, '50'])('should throw for lightness %j', lightness => {
    // @ts-expect-error - invalid lightness
    expect(() => palette(brightPink.hex, { lightness })).toThrow(MESSAGES.lightnessPercent);
  });

  it.each([150, -10, NaN, '50'])('should throw for saturation %j', saturation => {
    // @ts-expect-error - invalid saturation
    expect(() => palette(brightPink.hex, { saturation })).toThrow(MESSAGES.saturationPercent);
  });

  it('should fail with invalid parameters', () => {
    // @ts-expect-error - invalid parameters
    expect(() => palette([])).toThrow(MESSAGES.inputString);
    // @ts-expect-error - invalid parameters
    expect(() => palette('#f04', [])).toThrow('invalid options');
  });
});
