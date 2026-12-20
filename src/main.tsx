import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { AppShell } from './app/AppShell';
import { ErrorBoundary } from './app/ErrorBoundary';
import { ErrorFallback } from './app/ErrorFallback';
import { clearLoginMarker } from './app/router';
import { I18nProvider } from './i18n';
import { appUpdates } from './platform';
import './index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root not found');

// Drop the sign-in marker from the address (US-020/AK-5).
clearLoginMarker();

// Production only, after 'load'; never throws (ADR-0009, US-005/AK-3).
void appUpdates.register();

createRoot(container).render(
  <StrictMode>
    <I18nProvider>
      <ErrorBoundary fallback={<ErrorFallback />}>
        <AppShell>
          <App />
        </AppShell>
      </ErrorBoundary>
    </I18nProvider>
  </StrictMode>,
);
