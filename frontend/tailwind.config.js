/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#0B1220',
          dark: '#070B14',
          card: '#0F182A',
          cardHover: '#142038',
          elevated: '#172542',
          border: '#1A2946',
          borderLight: '#263B63',
        },
        primary: {
          DEFAULT: '#06B6D4', // Cyan primary
          hover: '#0891B2',
          glow: 'rgba(6, 182, 212, 0.25)',
          light: '#22D3EE',
          dark: '#0E7490',
        },
        accent: {
          lightBlue: '#38BDF8', // Light blue highlights
          sky: '#0EA5E9',
          indigo: '#6366F1',
        },
      },
      boxShadow: {
        'glow-cyan': '0 0 25px -4px rgba(6, 182, 212, 0.25)',
        'glow-cyan-sm': '0 0 15px -3px rgba(6, 182, 212, 0.2)',
        'glow-cyan-lg': '0 0 40px -5px rgba(6, 182, 212, 0.35)',
        'glow-blue': '0 0 25px -4px rgba(56, 189, 248, 0.2)',
        'card-subtle': '0 4px 20px -2px rgba(2, 6, 23, 0.5)',
      },
      animation: {
        'pulse-subtle': 'pulseSubtle 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
    },
  },
  plugins: [],
}
