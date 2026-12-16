// Tailwind's config loader supports TypeScript; theme has no native runtime imports.
const theme = require('./src/components/theme.ts');
const plugin = require('tailwindcss/plugin');

const pixels = values =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [`ui-${name}`, `${value}px`]),
  );

const motionValues = pick =>
  Object.fromEntries(
    Object.entries(theme.motion).map(([name, value]) => [
      `ui-${name}`,
      pick(value),
    ]),
  );
const timingFunction = value =>
  value.bezier ? `cubic-bezier(${value.bezier.join(', ')})` : value.easing;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Namespaced additions preserve existing utility classes in business screens.
      colors: { brand: theme.colors, status: theme.statusColors },
      spacing: pixels({ ...theme.spacing, ...theme.controls, ...theme.layout }),
      borderRadius: pixels(theme.radii),
      borderWidth: pixels(theme.borders),
      transitionDuration: motionValues(value => `${value.duration}ms`),
      transitionDelay: motionValues(value => `${value.delay}ms`),
      transitionTimingFunction: motionValues(timingFunction),
      fontSize: Object.fromEntries(
        Object.entries(theme.typography).map(([name, value]) => [
          `ui-${name}`,
          [
            `${value.fontSize}px`,
            {
              lineHeight: `${value.lineHeight}px`,
              letterSpacing: `${value.letterSpacing}px`,
              fontWeight: value.fontWeight,
            },
          ],
        ]),
      ),
    },
  },
  plugins: [
    plugin(({ addUtilities }) => {
      addUtilities(
        Object.fromEntries(
          Object.entries(theme.surfaces).map(([name, value]) => [
            `.surface-ui-${name}`,
            {
              borderWidth: `${value.borderWidth}px`,
              borderColor: value.borderColor,
              // NativeWind forwards these native properties to React Native.
              '-rn-shadow-opacity': String(value.shadowOpacity),
              '-rn-elevation': String(value.elevation),
            },
          ]),
        ),
      );
      // Timing only: combine with transition-colors/opacity/transform as needed.
      // The theme does not define animation keyframes or movement distances.
      addUtilities(
        Object.fromEntries(
          Object.entries(theme.motion).map(([name, value]) => [
            `.motion-ui-${name}`,
            {
              transitionDuration: `${value.duration}ms`,
              transitionDelay: `${value.delay}ms`,
              transitionTimingFunction: timingFunction(value),
            },
          ]),
        ),
      );
    }),
  ],
};
