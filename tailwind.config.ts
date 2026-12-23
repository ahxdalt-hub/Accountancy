import type { Config } from 'tailwindcss';

/**
 * Design tokens for Plus One Accountancy.
 * One source of truth for colour, type, radii and shadows.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        paper: '#F7F4EE', // page background, warm off-white
        surface: '#FFFDF9', // raised panels, inputs
        'surface-muted': '#F1EDE4', // subtle fill (hover, tracks)

        // Text
        ink: '#14202B', // primary text, deep navy-charcoal
        'ink-soft': '#3C4956', // body copy
        muted: '#67727D', // secondary text

        // Lines
        line: '#E4DED2',
        'line-strong': '#CFC7B8',

        // Accent (muted blue)
        accent: {
          DEFAULT: '#2B587C',
          strong: '#1F4463',
          soft: '#E7EEF4',
          ink: '#1B3A55',
        },

        // Restrained status colours
        good: {
          DEFAULT: '#2E6A4E',
          soft: '#E6EFE9',
        },
        notice: {
          DEFAULT: '#8A5A12',
          soft: '#F6EEDF',
          line: '#E6D6B8',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'Cambria', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '8px',
        md: '8px',
        lg: '14px',
        xl: '18px',
      },
      boxShadow: {
        // Almost invisible lift for panels
        panel: '0 1px 2px rgba(20, 32, 43, 0.04)',
        // Only for dialogs
        dialog: '0 24px 60px -20px rgba(16, 24, 32, 0.35), 0 2px 6px rgba(16, 24, 32, 0.08)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'dialog-in': {
          from: { opacity: '0', transform: 'translateY(8px) scale(0.985)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 150ms ease-out both',
        'dialog-in': 'dialog-in 180ms cubic-bezier(0.2, 0.8, 0.2, 1) both',
      },
    },
  },
  plugins: [],
};

export default config;
