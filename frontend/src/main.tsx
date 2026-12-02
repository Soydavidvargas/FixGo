import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StartupScreen } from '@/app/StartupScreen';
import { ConnectedApp } from '@/app/App';
import '@/styles/globals.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StartupScreen>
      <ConnectedApp />
    </StartupScreen>
  </StrictMode>,
);
