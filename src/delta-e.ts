import { MESSAGES, PRECISION } from '~/modules/constants';
import { invariant } from '~/modules/invariant';
import { resolveColor } from '~/modules/parsed-color';
import { euclideanLength, round } from '~/modules/utils';
import { isPrecision, isString } from '~/modules/validators';

/**
 * Just noticeable difference for Delta E OK: two colors closer than this look the same.
 * Used by `toGamut` (CSS Color 4 gamut mapping).
 */
export const DELTA_E_JND = 0.02;

/**
 * Calculate the perceptual color difference (Delta E OK) between two colors.
 * Uses Euclidean distance in OkLab space.
 * Alpha is ignored: colors are measured as if opaque.
 *
 * @param left - The first color string.
 * @param right - The second color string.
 * @param precision - The number of decimal places for the result.
 * @returns The Delta E OK value.
 */
export default function deltaE(left: string, right: string, precision = PRECISION): number {
  invariant(isPrecision(precision, 0), MESSAGES.precision);
  invariant(isString(left), MESSAGES.left);
  invariant(isString(right), MESSAGES.right);

  const lab1 = resolveColor(left).oklab;
  const lab2 = resolveColor(right).oklab;

  return round(euclideanLength(lab1.l - lab2.l, lab1.a - lab2.a, lab1.b - lab2.b), precision);
}
