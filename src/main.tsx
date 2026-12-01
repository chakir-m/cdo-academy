import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles.css';
import { I18nProvider } from './lib/i18n';
import { SessionProvider } from './lib/session';
import { AuthProvider } from './lib/auth';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <AuthProvider>
      <SessionProvider>
        <App />
      </SessionProvider>
      </AuthProvider>
    </I18nProvider>
  </React.StrictMode>,
);
