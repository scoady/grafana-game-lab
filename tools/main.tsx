import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { PageProvider, pageReady } from '@grafana/pages';
import { App } from './App';
import './App.css';

function Ready() {
  useEffect(() => {
    pageReady();
  }, []);
  return <App />;
}
createRoot(document.getElementById('root')!).render(
  <PageProvider>
    <Ready />
  </PageProvider>,
);
