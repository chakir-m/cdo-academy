import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles.css';
import { I18nProvider } from './lib/i18n';
import { SessionProvider } from './lib/session';
import { CourseProvider } from './lib/course';
import { AuthProvider } from './lib/auth';
import { CatalogProvider } from './lib/catalog';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <AuthProvider>
      <CatalogProvider>
      <CourseProvider>{(course) => (
      <SessionProvider key={course}>
        <App key={course} />
      </SessionProvider>)}
      </CourseProvider>
      </CatalogProvider>
      </AuthProvider>
    </I18nProvider>
  </React.StrictMode>,
);
