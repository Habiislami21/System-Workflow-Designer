/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        inter: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        bg: '#0f1117',
        surface: '#1a1d27',
        'surface-2': '#1e2130',
        border: '#2a2d3a',
        'border-2': '#353848',
        'text-primary': '#e2e8f0',
        'text-secondary': '#8892a4',
        'text-muted': '#555f71',
        accent: '#3b82f6',
        'accent-hover': '#2563eb',
        'accent-light': '#60a5fa',
        danger: '#ef4444',
        success: '#22c55e',
        warning: '#f59e0b',
      }
    },
  },
  plugins: [],
};
