import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

const body = '"Funnel Sans Variable", -apple-system, BlinkMacSystemFont, sans-serif';
const display = '"Funnel Display Variable", -apple-system, BlinkMacSystemFont, sans-serif';

/** Astryx neutral in the landing page's colours and type, keeping iOS habits: large titles, soft corners, grouped cards. */
export const iosTheme = defineTheme({
  name: 'moment-ios',
  extends: neutralTheme,
  tokens: {
    '--color-accent': '#ff4a1c',
    '--color-on-accent': '#14070a',
    '--color-text-accent': '#b52c06',
    '--color-text-primary': '#14070a',
    '--color-background-body': '#ffffff',
    '--color-background-surface': '#ffffff',
    '--color-background-card': '#f7f3f2',
    '--font-family-body': body,
    '--font-family-heading': display,
    '--radius-inner': '10px',
    '--radius-element': '14px',
    '--radius-container': '24px',
    '--radius-page': '28px',
  },
});
