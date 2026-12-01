import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConnectedApp } from '@/app/App';
import '@/styles/globals.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConnectedApp />
  </StrictMode>,
);
