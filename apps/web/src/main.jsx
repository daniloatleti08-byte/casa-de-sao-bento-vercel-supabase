import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App';
import '@/index.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none',
      });
    } catch (error) {
      console.warn('Não foi possível registrar o modo offline.', error);
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
