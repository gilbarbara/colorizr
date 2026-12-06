import { oklch2oklab } from '~/converters';
import formatCSS from '~/format-css';
import { GAMUT_EPSILON, MESSAGES, PRECISION } from '~/modules/constants';
import { invariant } from '~/modules/invariant';
import { isInGamut, oklabToLinearP3 } from '~/modules/linear-rgb';
import { resolveColor } from '~/modules/parsed-color';
import { round } from '~/modules/utils';
import { isNumberInRange, isPrecision, isString } from '~/modules/validators';

import { LCH } from '~/types';

// Below this chroma a color string has no meaningful hue, so there is no hue to maximize chroma for
const ACHROMATIC_CHROMA = 0.0001;

/**
 * Get the maximum chroma for a given lightness and hue in the OkLCH color space.
 * An achromatic color string (chroma below 0.0001) has no hue and returns 0.
 * An LCH object's chroma is ignored: its lightness and hue are used as given.
 *
 * @param input - The input color string or LCH object.
 * @param precision - The number of decimal places for the result.
 * @returns The maximum chroma value within P3 gamut.
 */
export function getP3MaxChroma(input: string | LCH, precision = PRECISION): number {
  invariant(isPrecision(precision, 0), MESSAGES.precision);
  const { l, c, h } = resolveColor(input).oklch;

  invariant(isNumberInRange(l, 0, 1), MESSAGES.lightnessRange);
  invariant(isNumberInRange(h, 0, 360), MESSAGES.hueRange);

  if (isString(input) && c < ACHROMATIC_CHROMA) {
    return 0;
  }

  // Binary search parameters
  const epsilon = GAMUT_EPSILON;
  let low = 0;
  let high = 0.5; // Increased max theoretical chroma

  while (high - low > epsilon) {
    const mid = (low + high) / 2;
    const { l: L, a, b } = oklch2oklab({ l, c: mid, h }, 16);

    const p3Color = oklabToLinearP3(L, a, b);

    // No tolerance: near black it would admit chroma far outside the gamut
    if (isInGamut(p3Color, 0)) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return round(low, precision);
}

/**
 * Get an OkLCH color with maximum chroma in the P3 color space.
 * The input's alpha is kept. An achromatic color string (chroma below 0.0001) gives its OkLCH form with chroma 0.
 *
 * @param input - The input color string or LCH object.
 * @returns The OkLCH color string with maximum chroma.
 */
export function getP3MaxColor(input: string | LCH): string {
  const color = resolveColor(input);
  const { l, h } = color.oklch;

  return formatCSS(
    { l, c: getP3MaxChroma(input), h },
    { format: 'oklch', alpha: color.alpha < 1 ? color.alpha : undefined },
  );
}
