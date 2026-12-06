import React, { Suspense, lazy } from 'react';
import {createRoot} from 'react-dom/client';
import './theme.css';

// Default: Manufacturing AI Intelligence Hub (Maintenance Agent + Quality Agent).
// VITE_APP=ag07 serves the original standalone Quality Agent workspace; VITE_LEGACY_QCORE=true the legacy Q-CORE app.
// The Quality Agent sales link (?ticket=...) always opens the standalone Quality Agent status view.
const standaloneQuality = import.meta.env.VITE_APP === 'ag07' || new URLSearchParams(window.location.search).has('ticket');

const App = import.meta.env.VITE_LEGACY_QCORE === 'true'
  ? lazy(async () => {
    await import('./app.css');
    return import('./App.jsx');
  })
  : standaloneQuality
    ? lazy(() => import('./QualityIntelligence.jsx'))
    : lazy(() => import('./ManufacturingHub.jsx'));

createRoot(document.getElementById('root')).render(
  <React.StrictMode><Suspense fallback={null}><App /></Suspense></React.StrictMode>
);
