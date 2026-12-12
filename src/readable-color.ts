import apcaContrast from '~/apca';
import contrast from '~/contrast';
import luminance from '~/luminance';
import { MESSAGES } from '~/modules/constants';
import { invariant } from '~/modules/invariant';
import { resolveColor } from '~/modules/parsed-color';
import { isPlainObject, isString } from '~/modules/validators';

/** The method `readableColor` uses to decide between the light and dark color. */
export type ReadableColorMethod = 'apca' | 'contrast' | 'oklab' | 'wcag' | 'yiq';

const METHODS: readonly ReadableColorMethod[] = ['apca', 'contrast', 'oklab', 'wcag', 'yiq'];

/** Options for `readableColor`. */
export interface ReadableColorOptions {
  /**
   * The dark color to return if the background is light.
   * Returned as-is by `yiq`, `wcag` and `oklab`, so any string works, such as a CSS variable;
   * `contrast` and `apca` measure it, so it must be a valid color.
   * @default '#000000'
   */
  darkColor?: string;
  /**
   * The light color to return if the background is dark.
   * Returned as-is by `yiq`, `wcag` and `oklab`, so any string works, such as a CSS variable;
   * `contrast` and `apca` measure it, so it must be a valid color.
   * @default '#ffffff'
   */
  lightColor?: string;
  /**
   * The method to use for determining contrast.
   *
   * - `yiq`: YIQ brightness formula (fast, simple)
   * - `wcag`: WCAG 2.x relative luminance threshold
   * - `contrast`: WCAG 2.x contrast ratio comparison
   * - `oklab`: OkLab perceptual lightness threshold
   * - `apca`: APCA contrast comparison (WCAG 3.0 candidate)
   *
   * @default 'yiq'
   */
  method?: ReadableColorMethod;
  /**
   * The threshold for threshold-based methods.
   *
   * - `yiq`: 0-255 (default: 128)
   * - `wcag`: 0-1 (default: 0.5)
   * - `oklab`: 0-1 (default: 0.5)
   * - `contrast` and `apca`: ignored (comparison-based)
   */
  threshold?: number;
}

/**
 * Compare two contrast values and return the color with higher contrast.
 * Returns darkColor if equal (arbitrary but consistent).
 */
function pickByContrast(
  darkContrast: number,
  lightContrast: number,
  darkColor: string,
  lightColor: string,
): string {
  return darkContrast >= lightContrast ? darkColor : lightColor;
}

/**
 * Get the most readable color (light or dark) for a given background.
 *
 * Supports multiple methods for determining contrast:
 * - `yiq`: Simple YIQ brightness formula (default, backwards compatible)
 * - `wcag`: WCAG 2.x relative luminance with threshold
 * - `contrast`: WCAG 2.x contrast ratio comparison
 * - `oklab`: OkLab perceptual lightness with threshold
 * - `apca`: APCA contrast comparison (WCAG 3.0 candidate)
 *
 * Alpha is ignored: the background is measured as if opaque.
 *
 * @param backgroundColor - The background color string.
 * @param methodOrOptions - Method or options object.
 * @returns The most readable color (light or dark).
 */

export default function readableColor(
  backgroundColor: string,
  methodOrOptions?: ReadableColorMethod | ReadableColorOptions,
): string {
  const options = isString(methodOrOptions, false)
    ? { method: methodOrOptions }
    : (methodOrOptions ?? {});

  invariant(isPlainObject(options), MESSAGES.options);

  const { darkColor = '#000000', lightColor = '#ffffff', method = 'yiq', threshold } = options;

  invariant(isString(backgroundColor), MESSAGES.inputString);
  invariant(METHODS.includes(method), MESSAGES.method);

  const parsed = resolveColor(backgroundColor);
  const bgCSS = parsed.toCSS();

  switch (method) {
    case 'yiq': {
      const yiqThreshold = threshold ?? 128;

      invariant(yiqThreshold >= 0 && yiqThreshold <= 255, MESSAGES.threshold);

      const { r, g, b } = parsed.rgb;
      const yiq = (r * 299 + g * 587 + b * 114) / 1000;

      return yiq >= yiqThreshold ? darkColor : lightColor;
    }
    case 'wcag': {
      const wcagThreshold = threshold ?? 0.5;

      invariant(wcagThreshold >= 0 && wcagThreshold <= 1, MESSAGES.thresholdNormalized);

      const lum = luminance(bgCSS);

      return lum >= wcagThreshold ? darkColor : lightColor;
    }
    case 'contrast': {
      const darkContrast = contrast(darkColor, bgCSS);
      const lightContrast = contrast(lightColor, bgCSS);

      return pickByContrast(darkContrast, lightContrast, darkColor, lightColor);
    }
    case 'oklab': {
      const oklabThreshold = threshold ?? 0.5;

      invariant(oklabThreshold >= 0 && oklabThreshold <= 1, MESSAGES.thresholdNormalized);

      const { l } = parsed.oklab;

      return l >= oklabThreshold ? darkColor : lightColor;
    }

    // The method is checked above, so the last case can take the default
    case 'apca':
    default: {
      const darkContrast = Math.abs(apcaContrast(bgCSS, darkColor));
      const lightContrast = Math.abs(apcaContrast(bgCSS, lightColor));

      return pickByContrast(darkContrast, lightContrast, darkColor, lightColor);
    }
  }
}
