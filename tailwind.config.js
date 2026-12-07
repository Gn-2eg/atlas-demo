/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        navy: { DEFAULT: 'rgb(var(--c-navy) / <alpha-value>)', deep: 'rgb(var(--c-navy-deep) / <alpha-value>)', soft: 'rgb(var(--c-navy-soft) / <alpha-value>)' },
        gold: { DEFAULT: 'rgb(var(--c-gold) / <alpha-value>)', soft: 'rgb(var(--c-gold-soft) / <alpha-value>)', deep: 'rgb(var(--c-gold-deep) / <alpha-value>)' },
        sand: 'rgb(var(--c-sand) / <alpha-value>)',
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        ok: 'rgb(var(--c-ok) / <alpha-value>)',
        warn: 'rgb(var(--c-warn) / <alpha-value>)',
        danger: 'rgb(var(--c-danger) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'Segoe UI', 'Tahoma', 'sans-serif'],
        display: ['Amiri', '"IBM Plex Sans Arabic"', 'serif'],
      },
      borderRadius: { xl2: '1.25rem' },
      boxShadow: { card: '0 1px 2px rgb(16 24 39 / 0.04), 0 8px 24px -12px rgb(16 24 39 / 0.12)' },
      spacing: { 4.5: '1.125rem', 18: '4.5rem' },
      transitionTimingFunction: { soft: 'cubic-bezier(0.22, 0.61, 0.36, 1)' },
    },
  },
  plugins: [],
};
