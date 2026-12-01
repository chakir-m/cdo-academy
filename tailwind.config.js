/** @type {import('tailwindcss').Config} */
// Colors come from CSS variables in src/styles.css, so light and dark mode share one set of class names.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), surface: v('surface'), raised: v('raised'), ink: v('ink'), muted: v('muted'), line: v('line'),
        accent: v('accent'), accent2: v('accent2'), 'accent-ink': v('accent-ink'), 'accent-soft': v('accent-soft'),
        ok: v('ok'), 'ok-soft': v('ok-soft'), warn: v('warn'), 'warn-soft': v('warn-soft'), bad: v('bad'), 'bad-soft': v('bad-soft'),
        code: v('code'), 'code-head': v('code-head'), 'code-ink': v('code-ink'), 'code-muted': v('code-muted'),
      },
      fontFamily: {
        sans: ['"Geist Variable"', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'monospace'],
      },
      maxWidth: { read: '720px' },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        glow: { '0%,100%': { opacity: '.55' }, '50%': { opacity: '1' } },
        dash: { to: { strokeDashoffset: '0' } },
      },
      animation: {
        'fade-up': 'fade-up .45s cubic-bezier(.2,.7,.2,1) both',
        float: 'float 6s ease-in-out infinite',
        glow: 'glow 3s ease-in-out infinite',
      },
      boxShadow: {
        soft: '0 1px 2px rgb(15 23 42 / .04), 0 4px 16px -4px rgb(15 23 42 / .08)',
        lift: '0 2px 4px rgb(15 23 42 / .05), 0 16px 32px -12px rgb(15 23 42 / .18)',
      },
    },
  },
  plugins: [],
};
