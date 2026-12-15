import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import './styles/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { AppProvider } from './state';

const FONT_WAIT_MS = 1500;

/**
 * Text set in a fallback font changes width when the real font arrives, which moves the page under the visitor's
 * pointer. So wait for both fonts before showing anything, but never for long: a page in the wrong font beats no page.
 */
async function fontsReady() {
  const fonts = ['Inter Variable', 'Fraunces Variable'].map((name) => document.fonts.load(`1em "${name}"`));
  const timeout = new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS));
  await Promise.race([Promise.allSettled(fonts), timeout]);
}

await fontsReady();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProvider>
        <App />
      </AppProvider>
    </BrowserRouter>
  </StrictMode>,
);
