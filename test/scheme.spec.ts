import { MESSAGES } from '~/modules/constants';
import scheme, { Scheme, SchemeOptions } from '~/scheme';

import { brightPink, green, orange, violet, yellow } from './__fixtures__';

describe('scheme', () => {
  it.each<[{ input: string; options?: Scheme | SchemeOptions }]>([
    [{ input: brightPink.hex, options: undefined }],
    [{ input: brightPink.hex, options: 'complementary' }],
    [{ input: green.hslString, options: { scheme: 'analogous' } }],
    [{ input: green.hslString, options: { scheme: 'split' } }],
    [{ input: orange.oklabString, options: { scheme: 'split-complementary' } }],
    [{ input: orange.oklabString, options: { scheme: 'triadic' } }],
    [{ input: violet.oklchString, options: { scheme: 'tetradic' } }],
    [{ input: violet.oklchString, options: { scheme: 'rectangle' } }],
    [{ input: yellow.rgbString, options: { scheme: 'square' } }],
    [{ input: 'AliceBlue', options: undefined }],
  ])('should return properly with $input with $options', ({ input, options }) => {
    expect(scheme(input, options)).toMatchSnapshot();
  });

  it.each([
    { input: '#ff000080', expected: ['#ff0000', '#00ffff'] },
    { input: 'rgb(255 0 0 / 50%)', expected: ['rgb(255 0 0)', 'rgb(0 255 255)'] },
  ])('should drop the alpha of $input', ({ input, expected }) => {
    expect(scheme(input)).toEqual(expected);
  });

  it('should drop the alpha of an oklch input', () => {
    scheme('oklch(0.62796 0.25768 29.234 / 0.5)', 'square').forEach(color => {
      expect(color).not.toContain('/');
    });
  });

  it.each(['bogus', 'Triadic', 'hex', ''])('should throw for scheme %j', type => {
    // @ts-expect-error - invalid scheme
    expect(() => scheme('#f04', type)).toThrow(MESSAGES.scheme);
    // @ts-expect-error - invalid scheme
    expect(() => scheme('#f04', { scheme: type })).toThrow(MESSAGES.scheme);
  });

  it.each([5, true, ['triadic']])('should throw for options %j', options => {
    // @ts-expect-error - invalid options
    expect(() => scheme('#f04', options)).toThrow(MESSAGES.options);
  });

  it('should treat null options as no options', () => {
    // @ts-expect-error - null options
    expect(scheme('#f04', null)).toEqual(scheme('#f04'));
  });

  it('should fail with invalid parameters', () => {
    // @ts-expect-error - invalid parameters
    expect(() => scheme('#f04', 'invalidType')).toThrow(MESSAGES.scheme);
  });
});
