/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#165DFF',
          light: '#4080FF',
          lighter: '#E8F0FF',
          dark: '#0E42D2',
        },
        bg: {
          page: '#F5F7FA',
          card: '#FFFFFF',
          sidebar: '#FAFBFC',
        },
        text: {
          primary: '#1D2129',
          secondary: '#4E5969',
          tertiary: '#86909C',
          disabled: '#C9CDD4',
        },
        border: {
          light: '#E5E8EF',
          DEFAULT: '#D2D5DE',
        },
        msg: {
          user: '#165DFF',
          userText: '#FFFFFF',
          ai: '#F7F8FA',
          aiBorder: '#E5E8EF',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"',
          'Roboto', '"Helvetica Neue"', 'Arial', '"Noto Sans SC"',
          'sans-serif',
        ],
      },
      animation: {
        'typing-dot': 'typingDot 1.4s infinite ease-in-out',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        typingDot: {
          '0%, 60%, 100%': { transform: 'translateY(0)', opacity: '0.4' },
          '30%': { transform: 'translateY(-4px)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      borderRadius: {
        bubble: '16px',
      },
    },
  },
  plugins: [],
}
