import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import '@astryxdesign/theme-neutral/fonts.css';
import '@fontsource-variable/funnel-display';
import '@fontsource-variable/funnel-sans';
import './app.css';
import { Theme } from '@astryxdesign/core/theme';
import { iosTheme } from './theme';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Theme theme={iosTheme} mode="light">
      <App />
    </Theme>
  </StrictMode>,
);
