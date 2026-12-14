import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        abb: {
          red: '#FF000F',
          'red-hover': '#D6000D',
          'red-dark': '#B3000A',
          'red-light': '#FFF5F5',
          'red-subtle': '#FEF2F2',
          graphite: '#202124',
          charcoal: '#17191D',
          neutral: '#F5F6F8',
          'border-gray': '#E2E5E9',
          'border-subtle': '#EDF0F3',
          'border-strong': '#CBD5E1',
          secondary: '#626B76',
          muted: '#8C96A3',
          success: '#16834A',
          'success-light': '#EBF7EE',
          'success-border': '#BCE3C8',
          warning: '#B7791F',
          'warning-light': '#FEF7EC',
          'warning-border': '#FDE68A',
          danger: '#D92D20',
          'danger-light': '#FDF2F2',
          'danger-border': '#FECACA',
          accent: '#0058A8',
          'accent-light': '#EBF5FB',
          'accent-border': '#BAE6FD',
          gated: '#7C3AED',
          'gated-light': '#F5F3FF',
          'gated-border': '#DDD6FE',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(16, 24, 40, 0.05)',
        subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.03)',
        card: '0 1px 3px 0 rgba(16, 24, 40, 0.08), 0 1px 2px -1px rgba(16, 24, 40, 0.04)',
        elevated: '0 4px 6px -1px rgba(16, 24, 40, 0.08), 0 2px 4px -2px rgba(16, 24, 40, 0.04)',
        dialog: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
        'abb-glow': '0 0 0 3px rgba(255, 0, 15, 0.15)',
      },
    },
  },
  plugins: [],
};

export default config;
