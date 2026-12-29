import React, { useState } from 'react';
import { original, colors } from './assets.js';
import { Flight } from './runtime.jsx';
import { Coach } from './Coach.jsx';

// The game-only build has no guide, source snippets or developer controls.
export function Lab({ assistant = null }) {
  const [gates, setGates] = useState(original);
  const [mix, open] = useState(false);
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  return (
    <div className="gl-root">
      {mix ? (
        <div className="gl-scroll">
          <section className="gl-remix">
            <button className="gl-outline" onClick={() => open(false)}>
              ← Back to runway
            </button>
            <Coach
              assistant={assistant}
              gates={gates}
              apply={(newGates) => {
                setGates(newGates);
                open(false);
              }}
            />
          </section>
        </div>
      ) : (
        <Flight gates={gates} look={colors} still={still} remix={() => open(true)} />
      )}
    </div>
  );
}
