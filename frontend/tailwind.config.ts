import type { Config } from "tailwindcss";

const config: Config = {
 darkMode: ["class"],
 content: [
 './pages/**/*.{ts,tsx}',
 './components/**/*.{ts,tsx}',
 './app/**/*.{ts,tsx}',
 './src/**/*.{ts,tsx}',
 ],
 theme: {
 extend: {
 colors: {
 primary: {
 DEFAULT: '#10B981',
 foreground: '#FFFFFF',
 },
 secondary: {
 DEFAULT: '#F3F4F6',
 foreground: '#1F2937',
 },
 },
 fontFamily: {
 sans: ['Inter', 'system-ui', 'sans-serif'],
 },
 },
 },
 plugins: [require("tailwindcss-animate")],
};
export default config;
