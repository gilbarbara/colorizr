import formatCSS from '~/format-css';
import { MESSAGES } from '~/modules/constants';
import { invariant } from '~/modules/invariant';
import { resolveColor } from '~/modules/parsed-color';
import { isColorType } from '~/modules/validators';

import { ColorType } from '~/types';

/**
 * Convert a CSS string to another format.
 *
 * @param input - The input CSS string.
 * @param format - The output color format.
 * @returns The converted CSS string.
 */
export default function convertCSS(input: string, format: ColorType): string {
  invariant(isColorType(format), MESSAGES.format);

  const parsed = resolveColor(input);

  return formatCSS(parsed[format], { format, alpha: parsed.alpha < 1 ? parsed.alpha : undefined });
}
