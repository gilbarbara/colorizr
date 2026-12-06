import Colorizr from '~/colorizr';
import convertCSS from '~/convertCSS';
import darken from '~/darken';
import desaturate from '~/desaturate';
import formatCSS from '~/format-css';
import grayscale from '~/grayscale';
import lighten from '~/lighten';
import mix from '~/mix';
import { MESSAGES } from '~/modules/constants';
import opacify from '~/opacify';
import palette from '~/palette';
import parseCSS from '~/parse-css';
import random from '~/random';
import rotate from '~/rotate';
import saturate from '~/saturate';
import scale from '~/scale';
import scheme from '~/scheme';
import toGamut from '~/to-gamut';
import transparentize from '~/transparentize';

import { ColorType } from '~/types';

const entryPoints: Array<{ fn: (format: ColorType) => unknown; name: string }> = [
  { name: 'convertCSS', fn: format => convertCSS('#f00', format) },
  { name: 'darken', fn: format => darken('#f00', 10, format) },
  { name: 'desaturate', fn: format => desaturate('#f00', 10, format) },
  { name: 'formatCSS', fn: format => formatCSS({ r: 255, g: 0, b: 0 }, { format }) },
  { name: 'grayscale', fn: format => grayscale('#f00', format) },
  { name: 'lighten', fn: format => lighten('#f00', 10, format) },
  { name: 'mix', fn: format => mix('#f00', '#00f', 0.5, { format }) },
  { name: 'opacify', fn: format => opacify('#f00', 0.5, format) },
  { name: 'palette', fn: format => palette('#f00', { format }) },
  { name: 'parseCSS (hex)', fn: format => parseCSS('#f00', format) },
  { name: 'parseCSS (rgb)', fn: format => parseCSS('rgb(255 0 0)', format) },
  { name: 'random', fn: format => random({ format }) },
  { name: 'rotate', fn: format => rotate('#f00', 30, format) },
  { name: 'saturate', fn: format => saturate('#c33', 10, format) },
  { name: 'scale', fn: format => scale('#f00', { format }) },
  { name: 'scheme', fn: format => scheme('#f00', { format }) },
  { name: 'toGamut', fn: format => toGamut('#f00', format) },
  { name: 'transparentize', fn: format => transparentize('#f00', 0.5, format) },
  { name: 'Colorizr (option)', fn: format => new Colorizr('#f00', { format }) },
  { name: 'Colorizr.format', fn: format => new Colorizr('#f00').format(format) },
  { name: 'Colorizr.toGamut', fn: format => new Colorizr('#f00').toGamut(format) },
];

describe.each(entryPoints)('$name format', ({ fn }) => {
  it.each(['bogus', 'HEX', ''])('should throw on %j', format => {
    expect(() => fn(format as ColorType)).toThrow(MESSAGES.format);
  });

  it.each(['hex', 'hsl', 'oklab', 'oklch', 'rgb'] as const)('should accept %s', format => {
    expect(() => fn(format)).not.toThrow();
  });
});
