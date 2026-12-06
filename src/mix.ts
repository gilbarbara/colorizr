import formatCSS from '~/format-css';
import { MESSAGES } from '~/modules/constants';
import { invariant } from '~/modules/invariant';
import { resolveColor } from '~/modules/parsed-color';
import { isNumberInRange, isPlainObject, isString } from '~/modules/validators';

import { ColorModel, ColorModelKey, ColorType, HSL, LAB, LCH, RGB } from '~/types';

/** How hue is interpolated between two colors (the CSS Color 4 hue interpolation methods). */
export type HueMode = 'shorter' | 'longer' | 'increasing' | 'decreasing';

const HUE_MODES: readonly HueMode[] = ['shorter', 'longer', 'increasing', 'decreasing'];

/** Options for `mix`. */
export interface MixOptions {
  /**
   * Output color format.
   *
   * If not specified, the output will use the format of the first color.
   */
  format?: ColorType;
  /**
   * Hue interpolation method, for the hsl and oklch spaces.
   * @default 'shorter'
   */
  hue?: HueMode;
  /**
   * Weight each color by its alpha while interpolating, as CSS `color-mix()` does,
   * so a transparent color adds no color of its own.
   * @default false
   */
  premultiplied?: boolean;
  /**
   * Color space to interpolate in.
   * @default 'oklch'
   */
  space?: ColorModelKey;
}

// Hue is an angle, not an amount, so CSS Color 4 leaves it out of premultiplication
const PREMULTIPLIED_KEYS: Record<ColorModelKey, string[]> = {
  hsl: ['s', 'l'],
  oklab: ['l', 'a', 'b'],
  oklch: ['l', 'c'],
  rgb: ['r', 'g', 'b'],
};

function interpolate(start: number, end: number, ratio: number): number {
  // The difference form can miss the end through cancellation (1 + (1e-17 - 1) is 0), so the ends are exact
  if (ratio === 0) {
    return start;
  }

  if (ratio === 1) {
    return end;
  }

  const delta = end - start;

  // `end - start` overflows for opposite values near the float limit (OkLab a/b are unbounded);
  // the weighted sum stays finite. Otherwise the difference form is the more precise one.
  return Number.isFinite(delta) ? start + delta * ratio : (1 - ratio) * start + ratio * end;
}

/**
 * Interpolate hue with configurable arc direction.
 * Handles achromatic colors (chroma ≈ 0) by using the other color's hue.
 */
function interpolateHue(
  h1: number,
  h2: number,
  c1: number,
  c2: number,
  ratio: number,
  mode: HueMode = 'shorter',
): number {
  // Threshold works for both OkLCH chroma (0-0.37) and HSL saturation (0-100):
  // any value below 0.0001 is effectively achromatic in either space
  if (c1 < 0.0001) {
    return h2;
  }

  if (c2 < 0.0001) {
    return h1;
  }

  let diff = h2 - h1;

  switch (mode) {
    case 'shorter': {
      if (diff > 180) {
        diff -= 360;
      } else if (diff < -180) {
        diff += 360;
      }

      break;
    }
    case 'longer': {
      if (diff > 0 && diff < 180) {
        diff -= 360;
      } else if (diff > -180 && diff <= 0) {
        diff += 360;
      }

      break;
    }
    case 'increasing': {
      if (diff < 0) {
        diff += 360;
      }

      break;
    }
    case 'decreasing': {
      if (diff > 0) {
        diff -= 360;
      }

      break;
    }
  }

  const result = h1 + diff * ratio;

  return ((result % 360) + 360) % 360;
}

function mapChannels<T extends ColorModel>(
  color: T,
  keys: string[],
  fn: (value: number) => number,
): T {
  return Object.fromEntries(
    Object.entries(color).map(([key, value]) => [key, keys.includes(key) ? fn(value) : value]),
  ) as T;
}

// `ratio` positions the hue; `channelRatio` the other channels (they differ only when premultiplied)
function mixInHSL(c1: HSL, c2: HSL, ratio: number, channelRatio: number, hueMode: HueMode) {
  return {
    h: interpolateHue(c1.h, c2.h, c1.s, c2.s, ratio, hueMode),
    s: interpolate(c1.s, c2.s, channelRatio),
    l: interpolate(c1.l, c2.l, channelRatio),
  };
}

function mixInOkLab(c1: LAB, c2: LAB, channelRatio: number) {
  return {
    l: interpolate(c1.l, c2.l, channelRatio),
    a: interpolate(c1.a, c2.a, channelRatio),
    b: interpolate(c1.b, c2.b, channelRatio),
  };
}

function mixInOkLCH(c1: LCH, c2: LCH, ratio: number, channelRatio: number, hueMode: HueMode) {
  return {
    l: interpolate(c1.l, c2.l, channelRatio),
    c: interpolate(c1.c, c2.c, channelRatio),
    h: interpolateHue(c1.h, c2.h, c1.c, c2.c, ratio, hueMode),
  };
}

function mixInRGB(c1: RGB, c2: RGB, channelRatio: number) {
  return {
    r: interpolate(c1.r, c2.r, channelRatio),
    g: interpolate(c1.g, c2.g, channelRatio),
    b: interpolate(c1.b, c2.b, channelRatio),
  };
}

/**
 * The ratio that interpolates the original channels to the premultiplied result.
 * Premultiplied interpolation, ((1 - t)·α1·c1 + t·α2·c2) / ((1 - t)·α1 + t·α2), is plain interpolation
 * at this ratio. Using it instead of multiplying and dividing the channels keeps every result between
 * the two inputs, so nothing overflows, underflows or cancels.
 *
 * @returns The channel ratio, or undefined when both weights are 0: CSS then keeps the premultiplied values, 0.
 */
function premultipliedRatio(alpha1: number, alpha2: number, ratio: number): number | undefined {
  // Equal alphas cancel out exactly, so an opaque mix is the same with or without premultiplication
  if (alpha1 === alpha2) {
    return alpha1 > 0 ? ratio : undefined;
  }

  // Relative to the larger alpha, so a subnormal alpha such as 5e-324 keeps a nonzero weight
  const maxAlpha = Math.max(alpha1, alpha2);
  const weight1 = (1 - ratio) * (alpha1 / maxAlpha);
  const weight2 = ratio * (alpha2 / maxAlpha);
  const total = weight1 + weight2;

  return total > 0 ? weight2 / total : undefined;
}

// Bounded channel ranges, restored after interpolation (see clampChannels); OkLab a/b are unbounded
const CHANNEL_LIMITS: Record<ColorModelKey, Record<string, [number, number]>> = {
  hsl: { s: [0, 100], l: [0, 100] },
  oklab: { l: [0, 1] },
  oklch: { l: [0, 1], c: [0, Infinity] },
  rgb: { r: [0, 255], g: [0, 255], b: [0, 255] },
};

function clampChannels<T extends ColorModel>(color: T, space: ColorModelKey): T {
  const limits = CHANNEL_LIMITS[space];

  return Object.fromEntries(
    Object.entries(color).map(([key, value]) => [
      key,
      limits[key] ? Math.min(Math.max(value, limits[key][0]), limits[key][1]) : value,
    ]),
  ) as T;
}

/**
 * Mix two colors using interpolation in the specified color space.
 *
 * @param color1 - The first color string.
 * @param color2 - The second color string.
 * @param ratio - A number between 0 and 1 (0 = color1, 1 = color2).
 * @param formatOrOptions - Output format or mix options object.
 * @returns The mixed color string.
 */
export default function mix(
  color1: string,
  color2: string,
  ratio: number = 0.5,
  formatOrOptions?: ColorType | MixOptions,
): string {
  invariant(isString(color1), MESSAGES.inputString);
  invariant(isString(color2), MESSAGES.inputString);
  invariant(isNumberInRange(ratio, 0, 1), MESSAGES.ratioRange);

  const options = isString(formatOrOptions, false)
    ? { format: formatOrOptions }
    : (formatOrOptions ?? {});

  invariant(isPlainObject(options), MESSAGES.options);

  const { format, hue = 'shorter', premultiplied = false, space = 'oklch' } = options;

  invariant(Object.keys(PREMULTIPLIED_KEYS).includes(space), MESSAGES.space);
  invariant(HUE_MODES.includes(hue), MESSAGES.hueMode);

  const parsed1 = resolveColor(color1);
  const parsed2 = resolveColor(color2);
  const output = format ?? parsed1.type;
  const alpha = interpolate(parsed1.alpha, parsed2.alpha, ratio);
  const channelRatio = premultiplied
    ? premultipliedRatio(parsed1.alpha, parsed2.alpha, ratio)
    : ratio;

  let color: ColorModel;

  switch (space) {
    case 'hsl': {
      color = mixInHSL(parsed1.hsl, parsed2.hsl, ratio, channelRatio ?? ratio, hue);
      break;
    }
    case 'oklab': {
      color = mixInOkLab(parsed1.oklab, parsed2.oklab, channelRatio ?? ratio);
      break;
    }
    case 'rgb': {
      color = mixInRGB(parsed1.rgb, parsed2.rgb, channelRatio ?? ratio);
      break;
    }

    case 'oklch':
    default: {
      color = mixInOkLCH(parsed1.oklch, parsed2.oklch, ratio, channelRatio ?? ratio, hue);
      break;
    }
  }

  if (channelRatio === undefined) {
    color = mapChannels(color, PREMULTIPLIED_KEYS[space], () => 0);
  }

  // Float rounding in the interpolation can land a step past a bounded channel's limit
  // (100.00000000000001), which formatCSS rejects
  color = clampChannels(color, space);

  if (space === 'rgb') {
    const { r, g, b } = color as RGB;

    color = { r: Math.round(r), g: Math.round(g), b: Math.round(b) };
  }

  return formatCSS(color, { format: output, alpha: alpha < 1 ? alpha : undefined });
}
