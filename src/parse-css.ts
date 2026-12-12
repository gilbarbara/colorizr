import { addAlpha } from '~/modules/alpha';
import { parseColorString } from '~/modules/color-string';
import { MESSAGES } from '~/modules/constants';
import { invariant } from '~/modules/invariant';
import { fromColorString } from '~/modules/parsed-color';
import { isColorType } from '~/modules/validators';

import { ColorReturn, ColorType } from '~/types';

/**
 * Parse a CSS color string and optionally convert to a specific format.
 * Out-of-range values are resolved as CSS Color 4 does: clamped, with hue wrapped to [0, 360).
 *
 * @param input - The CSS color string.
 * @param format - Optional output color format.
 * @returns The parsed color in the specified format.
 */
export default function parseCSS<T extends ColorType>(input: string, format?: T): ColorReturn<T> {
  invariant(format === undefined || isColorType(format), MESSAGES.format);

  // Out-of-range values resolve as CSS does (clamped, hue wrapped); isValidColor reports them as invalid
  const parsed = fromColorString(parseColorString(input), true);
  const target = format ?? parsed.type;

  return (target === 'hex' ? parsed.hex : addAlpha(parsed[target], parsed.alpha)) as ColorReturn<T>;
}
