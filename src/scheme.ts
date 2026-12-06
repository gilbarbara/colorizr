import convertCSS from '~/convertCSS';
import { MESSAGES } from '~/modules/constants';
import { invariant } from '~/modules/invariant';
import { resolveColor } from '~/modules/parsed-color';
import { isPlainObject, isString } from '~/modules/validators';
import rotate from '~/rotate';

import { ColorType } from '~/types';

/** Color harmony schemes for `scheme`. */
export type Scheme =
  | 'analogous'
  | 'complementary'
  | 'rectangle'
  | 'split'
  | 'split-complementary'
  | 'square'
  | 'tetradic'
  | 'triadic';

const SCHEMES: readonly Scheme[] = [
  'analogous',
  'complementary',
  'rectangle',
  'split',
  'split-complementary',
  'square',
  'tetradic',
  'triadic',
];

/** Options for `scheme`. */
export interface SchemeOptions {
  /**
   * Output color format.
   *
   * If not specified, the output will use the same format as the input color.
   */
  format?: ColorType;
  /**
   * The scheme to generate.
   * @default 'complementary'
   */
  scheme?: Scheme;
}

/**
 * Get a color scheme based on the input color.
 * The colors are opaque: the input's alpha is dropped.
 *
 * @param input - The base color string.
 * @param schemeOrOptions - The scheme type or options object.
 * @returns An array of color strings forming the scheme.
 */
export default function scheme(input: string, schemeOrOptions?: Scheme | SchemeOptions): string[] {
  invariant(isString(input), MESSAGES.inputString);
  const options = isString(schemeOrOptions, false)
    ? { scheme: schemeOrOptions }
    : (schemeOrOptions ?? {});

  invariant(isPlainObject(options), MESSAGES.options);

  const { format, scheme: schemeType = 'complementary' } = options;

  invariant(SCHEMES.includes(schemeType), MESSAGES.scheme);

  const parsed = resolveColor(input);
  const output = format ?? parsed.type;
  // A scheme is a set of colors, like palette and scale: alpha is applied where they are used
  const base = parsed.toCSS({ alpha: 1 });

  const colors: string[] = [];

  switch (schemeType) {
    case 'analogous': {
      colors.push(rotate(base, -30), base, rotate(base, 30));
      break;
    }
    case 'complementary': {
      colors.push(base, rotate(base, 180));
      break;
    }

    case 'split':
    case 'split-complementary': {
      colors.push(base, rotate(base, 150), rotate(base, 210));
      break;
    }
    case 'triadic': {
      colors.push(base, rotate(base, 120), rotate(base, 240));
      break;
    }

    case 'tetradic':
    case 'rectangle': {
      colors.push(base, rotate(base, 60), rotate(base, 180), rotate(base, 240));
      break;
    }
    case 'square': {
      colors.push(base, rotate(base, 90), rotate(base, 180), rotate(base, 270));
      break;
    }
  }

  return colors.map(color => convertCSS(color, output));
}
