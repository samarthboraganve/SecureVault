/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0B1220',
          50: '#F4F6F9',
          100: '#E4E9F0',
          200: '#C3CCDB',
          300: '#8D9BB5',
          400: '#5A6B8C',
          500: '#374763',
          600: '#25314A',
          700: '#182236',
          800: '#101828',
          900: '#0B1220',
          950: '#070C15',
        },
        panel: '#131C2E',
        brass: {
          DEFAULT: '#C9A24B',
          50: '#FBF4E2',
          100: '#F5E7C2',
          200: '#EBD08A',
          300: '#DFB965',
          400: '#C9A24B',
          500: '#AD8735',
          600: '#8C6B28',
        },
        signal: '#3FBF8F',
        alert: '#E0596B',
        mist: '#8A97AD',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        vault: '0 10px 40px -12px rgba(0,0,0,0.55)',
      },
      backgroundImage: {
        'dial-grid': 'radial-gradient(circle at 1px 1px, rgba(201,162,75,0.14) 1px, transparent 0)',
      },
    },
  },
  plugins: [],
}
