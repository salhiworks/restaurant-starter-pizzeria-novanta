/// <reference types="@profitstudio/restaurant-engine/vite-env" />
/// <reference types="vite/client" />
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Two self-hosted OFL families: Archivo (every word; its width axis draws the wordmark)
// and Bodoni Moda with optical sizes (every number: prices, times, order codes).
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/bodoni-moda/opsz.css';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root') as HTMLElement).render(<StrictMode><App /></StrictMode>);
