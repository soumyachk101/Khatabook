import type { Config } from 'tailwindcss'

const config: Config = {
 content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
 theme: {
 extend: {
 colors: {
 primary: {
 50: '#EEF2FF',
 100: '#E0E7FF',
 200: '#C7D2FE',
 300: '#A5B4FC',
 400: '#818CF8',
 500: '#6366F1',
 600: '#4F46E5',
 700: '#4338CA',
 800: '#3730A3',
 900: '#312E81',
 },
 success: {
 50: '#ECFDF5',
 100: '#D1FAE5',
 200: '#A7F3D0',
 300: '#6EE7B7',
 400: '#34D399',
 500: '#10B981',
 600: '#059669',
 700: '#047857',
 },
 accent: {
 50: '#FFFBEB',
 100: '#FEF3C7',
 200: '#FDE68A',
 300: '#FCD34D',
 400: '#FBBF24',
 500: '#F59E0B',
 600: '#D97706',
 },
 error: {
 50: '#FFF1F2',
 100: '#FFE4E6',
 200: '#FECDD3',
 300: '#FDA4AF',
 400: '#FB7185',
 500: '#F43F5E',
 600: '#E11D48',
 },
 },
 fontFamily: {
 sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
 mono: ['JetBrains Mono', 'Fira Code', 'SF Mono', 'monospace'],
 },
 borderRadius: {
 'card': '12px',
 'input': '8px',
 'chip': '9999px',
 },
 boxShadow: {
 'sm': '0 1px 2px 0 rgb(0 0 0 / 0.05)',
 'md': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
 'lg': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
 'xl': '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
 },
 animation: {
 'fade-in': 'fadeIn 300ms ease-out',
 'slide-up': 'slideUp 300ms ease-out',
 'slide-down': 'slideDown 200ms ease-in',
 'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
 'shimmer': 'shimmer 1.5s linear infinite',
 'spin-slow': 'spin 3s linear infinite',
 },
 keyframes: {
 fadeIn: {
 '0%': { opacity: '0' },
 '100%': { opacity: '1' },
 },
 slideUp: {
 '0%': { transform: 'translateY(20px)', opacity: '0' },
 '100%': { transform: 'translateY(0)', opacity: '1' },
 },
 slideDown: {
 '0%': { transform: 'translateY(-20px)', opacity: '0' },
 '100%': { transform: 'translateY(0)', opacity: '1' },
 },
 shimmer: {
 '0%': { backgroundPosition: '-200% 0' },
 '100%': { backgroundPosition: '200% 0' },
 },
 },
 },
 },
 plugins: [],
}
export default config
