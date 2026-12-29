/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0B1120',
        sidebar: '#0F172A',
        panel: '#151F32',
        'panel-elevated': '#1B2940',
        border: '#1E293B',
        'border-subtle': '#283548',
        input: '#334155',
        'primary-blue': '#3B82F6',
        cyan: '#38BDF8',
        'success-green': '#22C55E',
        'warning-amber': '#F59E0B',
        orange: '#F97316',
        'critical-red': '#EF4444',
        'text-primary': '#F1F5F9',
        'text-secondary': '#94A3B8',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
}
