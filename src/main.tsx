import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/ink.css';
import App from './App';
import { GameProvider } from './state/gameStore';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameProvider>
      <App />
    </GameProvider>
  </StrictMode>
);
