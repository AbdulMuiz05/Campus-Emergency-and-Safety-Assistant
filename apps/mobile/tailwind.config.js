/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF5FC',
          100: '#DCE9F8',
          200: '#B9D3F0',
          500: '#1F5FAE',
          600: '#1F5FAE',
          700: '#174A8B',
        },
        teal: {
          50: '#E6F4F5',
          100: '#C9E8EA',
          500: '#087F8C',
          600: '#087F8C',
          700: '#066975',
        },
        canvas: '#F7F9FC',
        surface: '#FFFFFF',
        ink: '#17212B',
        muted: '#526170',
        line: '#E3E9F2',
        danger: {
          50: '#FDECEA',
          100: '#F9D2CD',
          500: '#B42318',
          600: '#B42318',
          700: '#8F1D13',
        },
        success: {
          50: '#E7F4EC',
          100: '#C9E6D5',
          600: '#167A43',
          700: '#116237',
        },
        warning: {
          50: '#FBF3E2',
          100: '#F3E2BE',
          600: '#8A5A00',
          700: '#6D4700',
        },
      },
    },
  },
  plugins: [],
};
