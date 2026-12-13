// Entry point: apply the theme palette, then mount the app.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { applyPalette } from './platform/palette';
import { App } from './app/App';
import './styles/base.css';

applyPalette();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
