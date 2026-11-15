import { oklabToLinearP3, oklabToLinearSRGB } from '~/modules/linear-rgb';

describe('oklabToLinearSRGB', () => {
  it.each([1e6, 1e100, 1e102])(
    'should keep a/b of %s exact, since the channels are unclipped',
    value => {
      const base = oklabToLinearSRGB(0, value, 0);
      const doubled = oklabToLinearSRGB(0, value * 2, 0);

      doubled.forEach((channel, index) => {
        expect(channel / base[index]).toBeCloseTo(8, 10);
      });
    },
  );

  it.each([
    { a: 1e200, b: 0 },
    { a: 0, b: -1e200 },
    { a: Number.MAX_VALUE, b: Number.MAX_VALUE },
  ])('should stay finite for a: $a, b: $b', ({ a, b }) => {
    expect(oklabToLinearSRGB(0.5, a, b).every(Number.isFinite)).toBe(true);
    expect(oklabToLinearP3(0.5, a, b).every(Number.isFinite)).toBe(true);
  });
});
