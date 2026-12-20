import { createRoot } from 'react-dom/client';
import { LanguageProvider } from './i18n/LanguageContext';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>
);

// Register zero-dependency service worker safely in production builds only
if (import.meta.env.PROD && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    try {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Silently ignore registration issues on unsupported/private contexts
      });
    } catch {
      // Ignore safely
    }
  });
}
