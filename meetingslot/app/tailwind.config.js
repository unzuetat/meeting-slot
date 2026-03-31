/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        body: ['"Source Sans 3"', '"Source Sans Pro"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#1A1A1A', light: '#555', muted: '#999' },
        cream: { DEFAULT: '#FAFAF8', panel: '#FFFFFF', hover: '#F5F5F2', selected: '#F0EDE8' },
        border: { DEFAULT: '#E5E2DC', light: '#EDEBE6' },
        accent: { DEFAULT: '#2D5A3D', light: '#E8F0EB' },
        amber: { DEFAULT: '#B8860B', light: '#FFF8E7' },
        danger: { DEFAULT: '#8B3A3A', light: '#FDF0F0' },
      },
      borderRadius: {
        none: '0',
      },
    },
  },
  plugins: [],
}
