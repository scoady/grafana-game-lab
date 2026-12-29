import React from 'react';
import { useInlineAssistant, usePageContext } from '@grafana/pages';
import { Lab } from './Lab.jsx';

// snippet:mount
export function App() {
  const { viewer, presentationExport } = usePageContext();
  const { generate, cancel } = useInlineAssistant();
  const assistant = viewer && !presentationExport ? { generate, cancel } : null;
  return <Lab assistant={assistant} />;
}
// end:mount
export default App;
