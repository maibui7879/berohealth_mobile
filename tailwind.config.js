// Tailwind's config loader supports TypeScript; theme has no native runtime imports.
const theme = require('./src/components/theme.ts');

const pixels = values =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [`ui-${name}`, `${value}px`]),
  );

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      // Namespaced additions preserve existing utility classes in business screens.
      colors: { brand: theme.colors, status: theme.statusColors },
      spacing: pixels({ ...theme.spacing, ...theme.controls }),
      borderRadius: pixels(theme.radii),
    },
  },
  plugins: [],
};
