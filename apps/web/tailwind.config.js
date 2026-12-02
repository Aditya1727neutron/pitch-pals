/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'var(--bg)',
        pitch: 'var(--surface)',
        raised: 'var(--raised)',
        line: 'var(--line)',
        lime: {
          DEFAULT: 'var(--lime)',
          ink: 'var(--lime-ink)',
        },
        chalk: 'var(--text)',
        slate: {
          DEFAULT: 'var(--muted)',
        },
        alert: 'var(--red)',
        amber: 'var(--amber)',
      },
      fontFamily: {
        display: ['"Outfit"', 'sans-serif'],
        sans: ['"Open Sans"', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
      },
    },
  },
  plugins: [],
};
