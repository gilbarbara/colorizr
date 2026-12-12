/* eslint-disable sonarjs/no-redundant-assignments */
import * as converters from '~/converters';
import formatHex from '~/format-hex';
import { addAlphaToHex, extractAlphaFromHex } from '~/modules/alpha';
import { MESSAGES, PRECISION } from '~/modules/constants';
import { CSSColor, cssColors } from '~/modules/css-colors';
import { invariant } from '~/modules/invariant';
import { clamp, restrictValues, round } from '~/modules/utils';
import {
  isColorType,
  isHex,
  isHSL,
  isLAB,
  isLCH,
  isNamedColor,
  isNumber,
  isNumberInRange,
  isPlainObject,
  isPrecision,
  isRGB,
  isString,
  isValidColorModel,
} from '~/modules/validators';

import { ColorModel, ColorReturn, ColorType, ColorValue, HEX } from '~/types';

/** Options for `formatCSS`. */
export interface FormatCSSOptions {
  /**
   * The alpha value of the color (0-1).
   * Overrides the input's alpha; 1 removes it.
   */
  alpha?: number;
  /**
   * Output color format.
   */
  format?: ColorType;
  /**
   * Significant digits; values below 1 use decimal places. An integer of 1 or more.
   * @default 5
   */
  precision?: number;
  /**
   * The separator between the values: whitespace, or a comma with optional whitespace.
   *
   * oklab and oklch always use space as a separator.
   * With a comma separator, alpha follows a comma (legacy syntax) instead of '/'.
   * @default ' '
   */
  separator?: string;
}

function getColorModel<T extends ColorModel | string>(input: T): ColorType {
  if (isHex(input) || isNamedColor(input)) {
    return 'hex';
  }

  if (isHSL(input)) {
    return 'hsl';
  }

  if (isLAB(input)) {
    return 'oklab';
  }

  if (isLCH(input)) {
    return 'oklch';
  }

  if (isRGB(input)) {
    return 'rgb';
  }

  throw new Error(MESSAGES.invalid);
}

function getColorValue<TInput extends ColorModel | string, TOutput extends ColorType>(
  input: TInput,
  output: TOutput,
): ColorReturn<TOutput> {
  const value = isNamedColor(input) ? cssColors[input.toLowerCase() as CSSColor] : input;
  const from = getColorModel(value);

  if (from === output) {
    return value as ColorReturn<TOutput>;
  }

  const converterKey = `${from}2${output}` as keyof typeof converters;
  const converter = (converters as Record<string, (x: any) => any>)[converterKey];

  if (!converter) {
    throw new Error(`Converter not found for ${from} to ${output}`);
  }

  return converter(value);
}

/**
 * Format a color model to a CSS color string.
 * The input's alpha is kept unless the `alpha` option overrides it.
 *
 * @param input - The color model or hex string.
 * @param formatOrOptions - Output format or formatting options object.
 * @returns The formatted CSS color string.
 */
export default function formatCSS<T extends ColorValue>(
  input: T,
  formatOrOptions?: ColorType | FormatCSSOptions,
): string {
  invariant(isHex(input) || isValidColorModel(input), MESSAGES.invalid);

  const options = isString(formatOrOptions, false)
    ? { format: formatOrOptions }
    : (formatOrOptions ?? {});

  invariant(isPlainObject(options), MESSAGES.options);

  const { alpha, format, precision = PRECISION, separator: baseSeparator = ' ' } = options;

  invariant(format === undefined || isColorType(format), MESSAGES.format);

  const colorFormat = format ?? getColorModel(input);

  invariant(alpha === undefined || isNumberInRange(alpha, 0, 1), MESSAGES.alpha);
  // Significant digits: 0 rounds every channel away
  invariant(isPrecision(precision, 1), MESSAGES.precisionCSS);
  // CSS separates values with whitespace, or with commas in the legacy syntax.
  // Only CSS whitespace: JavaScript's \s also matches Unicode spaces such as U+00A0
  invariant(
    isString(baseSeparator, false) &&
      /^(?:[ \t\n\r\f]+|[ \t\n\r\f]*,[ \t\n\r\f]*)$/.test(baseSeparator),
    MESSAGES.separator,
  );

  const inputAlpha = isHex(input) ? extractAlphaFromHex(input) : input.alpha;
  const normalizedAlpha = isNumber(alpha) ? alpha : inputAlpha;
  const opacity =
    normalizedAlpha !== undefined && normalizedAlpha !== 1
      ? `${round(normalizedAlpha * 100)}%`
      : null;
  let params = [];
  let separator = baseSeparator;

  switch (colorFormat) {
    case 'hsl': {
      const { h, s, l } = getColorValue(input, 'hsl');

      // Significant-digit rounding can carry past the range (355 → 400, 255 → 260 at low precision)
      params = [
        clamp(round(h, precision, false), 0, 360),
        `${round(s, precision, false)}%`,
        `${round(l, precision, false)}%`,
      ];
      break;
    }
    case 'oklab': {
      separator = ' ';
      const { l, a, b } = restrictValues(getColorValue(input, 'oklab'), precision, false);

      params = [`${round(l * 100, precision, false)}%`, a, b];
      break;
    }
    case 'oklch': {
      separator = ' ';
      const { l, c, h } = restrictValues(getColorValue(input, 'oklch'), precision, false);

      params = [`${round(l * 100, precision, false)}%`, c, c === 0 ? 'none' : clamp(h, 0, 360)];
      break;
    }
    case 'rgb': {
      const { r, g, b } = getColorValue(input, 'rgb');

      params = [r, g, b].map(value => clamp(round(value, precision, false), 0, 255));
      break;
    }
    default: {
      // Hex input skips the parser, so it is expanded and lowercased here
      const hex = formatHex(getColorValue(input, 'hex')).toLowerCase() as HEX;

      return addAlphaToHex(hex, normalizedAlpha ?? 1);
    }
  }

  // Legacy (comma) syntax puts alpha after a comma; modern syntax puts it after '/'
  const alphaSeparator = separator.trim() === ',' ? separator : ' / ';

  return `${colorFormat}(${params.join(separator)}${opacity ? `${alphaSeparator}${opacity}` : ''})`;
}
