import formatCSS, { FormatCSSOptions } from '~/format-css';
import { MESSAGES } from '~/modules/constants';

import { ColorValue } from '~/types';

import { addOpacityToCssString, brightPink, green, orange, violet, yellow } from './__fixtures__';

describe('formatCSS', () => {
  it.each([
    {
      input: addOpacityToCssString(brightPink.hex, 0.8),
      options: { alpha: 0.9 },
      expected: addOpacityToCssString(brightPink.hex, 0.9),
    },
    {
      input: brightPink.hex,
      options: { alpha: 0.9, format: 'rgb', separator: ', ' },
      expected: 'rgb(255, 0, 68, 90%)',
    },
    { input: '#f00', options: { alpha: 0.5 }, expected: '#ff000080' },
    { input: '#f00', options: { alpha: 1 }, expected: '#ff0000' },
    { input: '#f008', options: undefined, expected: '#ff000088' },
    { input: '#ff000080', options: { alpha: 1 }, expected: '#ff0000' },
    { input: '#ff000080', options: { format: 'rgb' }, expected: 'rgb(255 0 0 / 50%)' },
    {
      input: { r: 255, g: 0, b: 0, alpha: 0.5 },
      options: undefined,
      expected: 'rgb(255 0 0 / 50%)',
    },
    { input: { r: 255, g: 0, b: 0, alpha: 0.5 }, options: 'hex', expected: '#ff000080' },
    {
      input: { r: 255, g: 0, b: 0, alpha: 0.5 },
      options: { format: 'hsl', alpha: 1 },
      expected: 'hsl(0 100% 50%)',
    },
    { input: green.hsl, options: undefined, expected: green.hslString },
    {
      input: green.hsl,
      options: { alpha: 0.5, format: 'rgb' },
      expected: addOpacityToCssString(green.rgbString, 0.5, true),
    },
    { input: green.hsl, options: { format: 'hsl' }, expected: green.hslString },
    { input: orange.oklab, options: undefined, expected: orange.oklabString },
    { input: orange.oklab, options: { format: 'oklch' }, expected: orange.oklchString },
    { input: violet.oklch, options: undefined, expected: violet.oklchString },
    {
      input: violet.oklch,
      options: { alpha: 0.8, format: 'oklab' },
      expected: addOpacityToCssString(violet.oklabString, 0.8, true),
    },
    { input: yellow.rgb, options: undefined, expected: yellow.rgbString },
    {
      input: yellow.rgb,
      options: { alpha: 0.8, format: 'hex' },
      expected: addOpacityToCssString(yellow.hex, 0.8),
    },
  ])(`$input with $options should return $expected`, ({ input, options, expected }) => {
    expect(formatCSS(input as ColorValue, options as FormatCSSOptions)).toBe(expected);
  });

  describe('string shorthand', () => {
    it('should accept format as string', () => {
      expect(formatCSS(green.hsl, 'rgb')).toBe(green.rgbString);
      expect(formatCSS(yellow.rgb, 'hex')).toBe(yellow.hex);
      expect(formatCSS(orange.oklab, 'oklch')).toBe(orange.oklchString);
    });

    it('should match object form', () => {
      expect(formatCSS(violet.oklch, 'hsl')).toBe(formatCSS(violet.oklch, { format: 'hsl' }));
    });
  });

  it('should round rgb and hsl channels to the precision', () => {
    expect(formatCSS({ r: 255, g: 88.00944361065868, b: 67.466651796988 })).toBe(
      'rgb(255 88.009 67.467)',
    );
    expect(formatCSS({ h: 6.571234567, s: 100, l: 63.2345678 })).toBe('hsl(6.5712 100% 63.235%)');
    expect(formatCSS({ r: 255, g: 88.00944361065868, b: 0 }, { precision: 3 })).toBe(
      'rgb(255 88 0)',
    );
  });

  it('should keep channels intact at a precision too large to scale', () => {
    expect(formatCSS({ r: 120, g: 10, b: 3 }, { format: 'rgb', precision: 400 })).toBe(
      'rgb(120 10 3)',
    );
    expect(formatCSS({ h: 120, s: 50, l: 50 }, { format: 'hsl', precision: 310 })).toBe(
      'hsl(120 50% 50%)',
    );
  });

  it.each([18, 22, 25, 100, 300])('should not add float noise at precision %s', precision => {
    for (let channel = 0; channel < 256; channel++) {
      expect(formatCSS({ r: channel, g: channel, b: channel }, { format: 'rgb', precision })).toBe(
        `rgb(${channel} ${channel} ${channel})`,
      );
    }

    expect(formatCSS({ l: 0.5, c: 0.1, h: 10 }, { format: 'oklch', precision })).toBe(
      'oklch(50% 0.1 10)',
    );
  });

  it('should keep rounded channels within their range at low precision', () => {
    expect(formatCSS({ r: 255, g: 0, b: 0 }, { precision: 2 })).toBe('rgb(255 0 0)');
    expect(formatCSS({ h: 355, s: 100, l: 50 }, { precision: 1 })).toBe('hsl(360 100% 50%)');
    expect(formatCSS({ l: 0.5, c: 0.1, h: 355 }, { format: 'oklch', precision: 1 })).toBe(
      'oklch(50% 0.1 360)',
    );
  });

  it.each(['rgb', 'hex'] as const)(
    'should throw for a color object with a string alpha in %s output',
    format => {
      // @ts-expect-error - invalid alpha type
      expect(() => formatCSS({ r: 255, g: 0, b: 0, alpha: '0.5' }, format)).toThrow(
        'invalid input',
      );
    },
  );

  it('should throw for a color object with a string channel', () => {
    // @ts-expect-error - invalid channel type
    expect(() => formatCSS({ r: '255', g: 0, b: 0 })).toThrow('invalid input');
  });

  it('should throw with invalid input', () => {
    // @ts-expect-error - invalid color model shape
    expect(() => formatCSS({ r: 10, g: 10, s: 10 })).toThrow('invalid input');
    // @ts-expect-error - invalid hex (no #)
    expect(() => formatCSS('f04')).toThrow('invalid input');
  });

  it.each([
    { separator: ' ', expected: 'rgb(255 0 0)' },
    { separator: '  ', expected: 'rgb(255  0  0)' },
    { separator: '\t', expected: 'rgb(255\t0\t0)' },
    { separator: ',', expected: 'rgb(255,0,0)' },
    { separator: ', ', expected: 'rgb(255, 0, 0)' },
    { separator: ' , ', expected: 'rgb(255 , 0 , 0)' },
  ])('should accept separator $separator', ({ separator, expected }) => {
    expect(formatCSS({ r: 255, g: 0, b: 0 }, { format: 'rgb', separator })).toBe(expected);
  });

  it.each([';', '', '/', ',,', 'a', 5, '\u00a0', '\u2003', ',\u00a0'])(
    'should throw for separator %j',
    separator => {
      expect(() =>
        // @ts-expect-error - invalid separator
        formatCSS({ r: 255, g: 0, b: 0 }, { format: 'rgb', separator }),
      ).toThrow(MESSAGES.separator);
    },
  );

  it.each([5, true, ['rgb']])('should throw for options %j', options => {
    // @ts-expect-error - invalid options
    expect(() => formatCSS({ r: 255, g: 0, b: 0 }, options)).toThrow(MESSAGES.options);
  });

  it('should treat null options as no options', () => {
    // @ts-expect-error - null options
    expect(formatCSS({ r: 255, g: 0, b: 0 }, null)).toBe('rgb(255 0 0)');
  });

  it.each([0, -1, 1.5, NaN])('should throw with precision %s', precision => {
    expect(() => formatCSS({ r: 255, g: 0, b: 0 }, { precision })).toThrow(
      'precision must be an integer of 1 or more',
    );
  });

  it('should throw with an invalid precision for hex output, which does not round', () => {
    expect(() => formatCSS({ r: 255, g: 0, b: 0 }, { format: 'hex', precision: 0 })).toThrow(
      'precision must be an integer of 1 or more',
    );
  });

  it.each([2, 50, -0.5, NaN, '0.5'])('should throw for alpha %s outside 0-1', alpha => {
    // @ts-expect-error - '0.5' is an invalid alpha type
    expect(() => formatCSS({ r: 255, g: 0, b: 0 }, { format: 'rgb', alpha })).toThrow(
      'alpha must be a number between 0 and 1',
    );
  });
});
