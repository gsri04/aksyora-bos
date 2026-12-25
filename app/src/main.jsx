import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

try {
  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('AKSYORA root element was not found.');
  createRoot(rootElement).render(<React.StrictMode><App /></React.StrictMode>);
  window.__aksyoraAppMounted?.();
} catch (error) {
  window.__aksyoraShowError?.(error?.stack || error?.message || error);
  throw error;
}