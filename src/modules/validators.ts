import { COLOR_KEYS } from '~/modules/constants';
import { CSSColor, cssColors } from '~/modules/css-colors';

import { ColorModel, ColorModelKey, ColorType, HEX, HSL, LAB, LCH, RGB } from '~/types';

const hexRegex = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;

const COLOR_TYPES: readonly ColorType[] = ['hex', 'hsl', 'oklab', 'oklch', 'rgb'];

/**
 * Check if an object has every channel key of a color model (alpha stays optional).
 */
function hasChannels(input: Record<string, unknown>, model: ColorModelKey): boolean {
  return COLOR_KEYS[model].every(key => key in input);
}

/**
 * Check if a color-function regex match has all six entries:
 * the full match, the function name, three channels, and the optional alpha.
 */
export function hasValidMatches(input: unknown): input is string[] {
  return Array.isArray(input) && input.length === 6;
}

/**
 * Check if the input is an output color format (case-sensitive).
 */
export function isColorType(input: unknown): input is ColorType {
  return COLOR_TYPES.includes(input as ColorType);
}

/**
 * Check if the input is a hex color string: `#rgb`, `#rgba`, `#rrggbb`, or `#rrggbbaa`.
 * Surrounding whitespace is not allowed.
 */
export function isHex(input: unknown): input is HEX {
  if (!isString(input)) {
    return false;
  }

  return hexRegex.test(input);
}

/**
 * Check if an object contains HSL values
 * The input must be an object with keys 'h', 's', and 'l'
 * with values between 0 and 360 for hue or 0 and 100 for the others.
 */
export function isHSL(input: unknown): input is HSL {
  if (!isPlainObject(input)) {
    return false;
  }

  const entries = Object.entries(input);

  return (
    hasChannels(input, 'hsl') &&
    entries.every(([key, value]) => {
      if (key === 'h') {
        return isNumberInRange(value, 0, 360);
      }

      if (key === 'alpha') {
        return isNumberInRange(value, 0, 1);
      }

      return COLOR_KEYS.hsl.includes(key) && isNumberInRange(value, 0, 100);
    })
  );
}

/**
 * Check if an object contains LAB values
 * The input must be an object with keys 'l' (0-1), 'a', and 'b' (any finite number).
 */
export function isLAB(input: unknown): input is LAB {
  if (!isPlainObject(input)) {
    return false;
  }

  const entries = Object.entries(input);

  return (
    hasChannels(input, 'oklab') &&
    entries.every(([key, value]) => {
      if (key === 'l') {
        return isNumberInRange(value, 0, 1);
      }

      if (key === 'alpha') {
        return isNumberInRange(value, 0, 1);
      }

      return COLOR_KEYS.oklab.includes(key) && Number.isFinite(value);
    })
  );
}

/**
 * Check if an object contains LCH values
 * The input must be an object with keys 'l' (0-1), 'c' (finite, >= 0), and 'h' (0-360).
 */
export function isLCH(input: unknown): input is LCH {
  if (!isPlainObject(input)) {
    return false;
  }

  const entries = Object.entries(input);

  return (
    hasChannels(input, 'oklch') &&
    entries.every(([key, value]) => {
      if (key === 'l') {
        return isNumberInRange(value, 0, 1);
      }

      if (key === 'alpha') {
        return isNumberInRange(value, 0, 1);
      }

      if (key === 'c') {
        return Number.isFinite(value) && value >= 0;
      }

      return COLOR_KEYS.oklch.includes(key) && isNumberInRange(value, 0, 360);
    })
  );
}

/**
 * Check if the input is a CSS named color
 */
export function isNamedColor(input: unknown): input is CSSColor {
  return isString(input) && Object.keys(cssColors).includes(input.toLowerCase());
}

/**
 * Check if the input is a number and not NaN
 */
export function isNumber(input: unknown): input is number {
  return typeof input === 'number' && !Number.isNaN(input);
}

/**
 * Check if the input is a number within a specific range (inclusive)
 */
export function isNumberInRange(input: unknown, min: number, max: number): input is number {
  return isNumber(input) && input >= min && input <= max;
}

/**
 * Check if the input is an object
 */
export function isPlainObject(input: unknown): input is Record<string, any> {
  if (!input) {
    return false;
  }

  const { toString } = Object.prototype;
  const prototype = Object.getPrototypeOf(input);

  return (
    toString.call(input) === '[object Object]' &&
    (prototype === null || prototype === Object.getPrototypeOf({}))
  );
}

/**
 * Check if the input is a valid precision: an integer of at least `min`.
 */
export function isPrecision(input: unknown, min: number): input is number {
  return Number.isInteger(input) && (input as number) >= min;
}

/**
 * Check if an object contains RGB values.
 * The input must be an object with keys 'r', 'g', and 'b' with values between 0 and 255.
 */
export function isRGB(input: unknown): input is RGB {
  if (!isPlainObject(input)) {
    return false;
  }

  const entries = Object.entries(input);

  return (
    hasChannels(input, 'rgb') &&
    entries.every(([key, value]) => {
      if (key === 'alpha') {
        return isNumberInRange(value, 0, 1);
      }

      return COLOR_KEYS.rgb.includes(key) && isNumberInRange(value, 0, 255);
    })
  );
}

/**
 * Check if the input is a string
 */
export function isString(input: unknown, validate = true): input is string {
  const isValid = typeof input === 'string';

  if (validate) {
    return isValid && !!input.trim().length;
  }

  return isValid;
}

/**
 * Check if the input is a color object of any supported model (HSL, RGB, OkLab, or OkLCH).
 */
export function isValidColorModel<T extends ColorModel>(input: T): input is T {
  return isHSL(input) || isRGB(input) || isLAB(input) || isLCH(input);
}
