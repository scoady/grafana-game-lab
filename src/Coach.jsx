import React, { useRef, useState, useEffect } from 'react';
import { instructions, inputs, briefFor } from './prompt.js';
import { proposal } from './rules.js';

export function strip(gates) {
  return gates.map((g) => ['←', '↑', '→'][g.lane + 1]).join(' ');
}

export function Coach({ gates, assistant, apply }) {
  const [note, say] = useState(''),
    [plan, setPlan] = useState(null),
    [busy, work] = useState(false);
  const editor = useRef(null);
  const [draft, write] = useState('');
  const request = useRef(0),
    bridge = useRef(assistant);
  bridge.current = assistant;
  useEffect(
    () => () => {
      ++request.current;
      bridge.current?.cancel();
    },
    [],
  );
  async function design() {
    const current = ++request.current;
    work(true);
    say('Requesting a new route…');
    setPlan(null);
    const timeout = setTimeout(() => {
      if (request.current !== current) return;
      request.current++;
      assistant.cancel();
      work(false);
      say('No reply yet. Your current route is safe. Try again.');
    }, 30000);
    try {
      // snippet:assistant
      let output = '',
        failed = false;
      await assistant.generate({
        systemPrompt: instructions,
        prompt: inputs(gates),
        onDelta: () => {
          if (request.current === current) say('Receiving the flight plan…');
        },
        onComplete: (text) => {
          output = text;
        },
        onError: (err) => {
          failed = /visible|capture|render/i.test(err.message) ? 'inactive' : 'denied';
        },
      });
      if (request.current !== current) return;
      if (failed) {
        say(
          failed === 'inactive'
            ? 'Open this Page in an active Grafana tab. Snapshots cannot run Assistant.'
            : 'Assistant unavailable. Check your access or paste a route below.',
        );
        return;
      }
      setPlan(proposal(output, gates));
      // end:assistant
      say('Route checked. Review the lanes before flying.');
    } catch {
      if (request.current === current)
        say('No valid route received. Try a new request or paste a route below.');
    } finally {
      clearTimeout(timeout);
      if (request.current === current) work(false);
    }
  }
  return (
    <div className="gl-coach">
      <small>Grafana Assistant</small>
      <h3>Remix the next flight</h3>
      <p>
        Send only the gate count and lane sequence. The game checks the reply and waits for you to
        accept.
      </p>
      <div className="gl-route" aria-label="Route preview">
        {strip(plan || gates)}
      </div>
      <div role="status">
        {note ||
          (!assistant
            ? 'Open the interactive Page in Grafana to ask Assistant.'
            : 'The current route is shown above.')}
      </div>
      <div className="gl-actions">
        {assistant && !busy && (
          <button className="gl-outline" id="remix" onClick={design}>
            {plan ? 'Try another' : 'Ask Assistant'}
          </button>
        )}
        {busy && (
          <button
            onClick={() => {
              request.current++;
              assistant.cancel();
              work(false);
              say('Cancelled. Keeping your route.');
            }}
          >
            Cancel
          </button>
        )}
        {plan && (
          <button className="gl-main" onClick={() => apply(plan)}>
            Fly this route →
          </button>
        )}
      </div>
      <details className="gl-import" ref={editor}>
        <summary>Paste a route or try an example</summary>
        <p>
          Send this prompt in Grafana Code, then paste the JSON reply. Or load a hand-built example.
        </p>
        <textarea
          aria-label="Course prompt"
          readOnly
          onFocus={(e) => e.target.select()}
          value={briefFor(gates)}
        />
        <label>
          Route JSON
          <textarea
            value={draft}
            maxLength={600}
            onChange={(e) => {
              write(e.target.value);
              setPlan(null);
              say('Check the edited route before flying.');
            }}
            placeholder='{"lanes":[0,1,0,-1,…]}'
          />
        </label>
        <button
          className="gl-link"
          disabled={busy}
          onClick={() => {
            const turn = gates[1].lane === 1 ? -1 : 1;
            write(JSON.stringify({ lanes: gates.map((_, i) => [0, turn, 0, -turn][i % 4]) }));
            setPlan(null);
            say('Example loaded. Check the route to preview it.');
          }}
        >
          Load example
        </button>
        <button
          className="gl-outline"
          disabled={busy || !draft.trim()}
          onClick={() => {
            try {
              setPlan(proposal(draft, gates));
              if (editor.current) editor.current.open = false;
              say('Route checked. Review the lanes before flying.');
            } catch {
              setPlan(null);
              say(
                'Expected ' +
                  gates.length +
                  ' lanes. Start at 0, use only -1, 0 or 1 and change the route.',
              );
            }
          }}
        >
          Check route
        </button>
      </details>
    </div>
  );
}
