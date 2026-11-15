import { GAMUT_EPSILON, LMS_TO_LRGB, OKLAB_TO_CLMS, SRGB_TO_P3 } from '~/modules/constants';

import { ColorTuple } from '~/types';

// Small enough to survive cubing
const MAX_OKLAB_AXIS = 1e100;

function multiplyMatrix(matrix: number[][], vector: ColorTuple): ColorTuple {
  return [
    matrix[0][0] * vector[0] + matrix[0][1] * vector[1] + matrix[0][2] * vector[2],
    matrix[1][0] * vector[0] + matrix[1][1] * vector[1] + matrix[1][2] * vector[2],
    matrix[2][0] * vector[0] + matrix[2][1] * vector[1] + matrix[2][2] * vector[2],
  ];
}

export function isInGamut(color: ColorTuple): boolean {
  return color.every(component => component >= 0 - GAMUT_EPSILON && component <= 1 + GAMUT_EPSILON);
}

/**
 * Scale OkLab a/b down to a magnitude that survives cubing, keeping their direction.
 * Any color this far out clips the same way, and larger values overflow to NaN.
 *
 * @param a - The OkLab green-red axis.
 * @param b - The OkLab blue-yellow axis.
 * @returns The limited a and b.
 */
export function limitOklabAxes(a: number, b: number): [number, number] {
  const magnitude = Math.max(Math.abs(a), Math.abs(b));

  if (magnitude <= MAX_OKLAB_AXIS) {
    return [a, b];
  }

  return [(a / magnitude) * MAX_OKLAB_AXIS, (b / magnitude) * MAX_OKLAB_AXIS];
}

export function oklabToLinearP3(L: number, a: number, b: number): ColorTuple {
  return multiplyMatrix(SRGB_TO_P3, oklabToLinearSRGB(L, a, b));
}

export function oklabToLinearSRGB(L: number, a: number, b: number): ColorTuple {
  const toLinear = (A: number, B: number): ColorTuple => {
    const l = (OKLAB_TO_CLMS[0][0] * L + OKLAB_TO_CLMS[0][1] * A + OKLAB_TO_CLMS[0][2] * B) ** 3;
    const m = (OKLAB_TO_CLMS[1][0] * L + OKLAB_TO_CLMS[1][1] * A + OKLAB_TO_CLMS[1][2] * B) ** 3;
    const s = (OKLAB_TO_CLMS[2][0] * L + OKLAB_TO_CLMS[2][1] * A + OKLAB_TO_CLMS[2][2] * B) ** 3;

    return [
      LMS_TO_LRGB[0][0] * l + LMS_TO_LRGB[0][1] * m + LMS_TO_LRGB[0][2] * s,
      LMS_TO_LRGB[1][0] * l + LMS_TO_LRGB[1][1] * m + LMS_TO_LRGB[1][2] * s,
      LMS_TO_LRGB[2][0] * l + LMS_TO_LRGB[2][1] * m + LMS_TO_LRGB[2][2] * s,
    ];
  };

  const linear = toLinear(a, b);

  // These channels are unclipped, so a/b are limited only when the calculation overflows
  return linear.every(Number.isFinite) ? linear : toLinear(...limitOklabAxes(a, b));
}
