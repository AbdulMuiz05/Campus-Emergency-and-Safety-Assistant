/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EEF4FB',
          100: '#D9E6F6',
          200: '#B5CFEE',
          500: '#2E6EC0',
          600: '#1F5FAE',
          700: '#184C8C',
          800: '#123A6B',
        },
        teal: {
          50: '#E7F5F6',
          100: '#C6E8EB',
          600: '#087F8C',
          700: '#066A75',
        },
        canvas: '#F7F9FC',
        surface: '#FFFFFF',
        ink: '#17212B',
        muted: '#526170',
        line: '#E3E9F0',
        danger: { DEFAULT: '#B42318', 50: '#FEF3F2', 100: '#FEE4E2', 700: '#912018' },
        success: { DEFAULT: '#167A43', 50: '#ECFDF3', 100: '#D1FADF', 700: '#0B5A2F' },
        warning: { DEFAULT: '#8A5A00', 50: '#FFFAEB', 100: '#FEF0C7', 700: '#6B4600' },
        disabled: '#667085',
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.05), 0 1px 3px rgba(16,24,40,0.08)',
        float: '0 18px 45px -18px rgba(16,24,40,0.35)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      maxWidth: {
        content: '72rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 180ms ease-out',
      },
    },
  },
  plugins: [],
};
