import React, { useEffect, useRef, useState } from 'react';
import { createWorld } from './world.js';
import { loadMesh } from './assets.js';
import { newRun, lanes, advance } from './rules.js';

// Keep one renderer for each mounted scene. State changes are read inside the frame.
export function Scene(props) {
  const canvas = useRef(null),
    latest = useRef(props);
  const [status, setStatus] = useState('Loading ship…');
  const [attempt, retry] = useState(0);
  latest.current = props;
  useEffect(() => {
    const node = canvas.current;
    const controller = new AbortController();
    let renderer,
      frame = 0,
      previous = 0,
      t = 0,
      visible = true,
      lastAngle;
    const resize = new ResizeObserver(() => {
      previous = 0;
    });
    resize.observe(node);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      previous = 0;
    });
    io.observe(node);
    function suspend() {
      previous = 0;
      if (document.hidden) latest.current.onPause?.();
    }
    function lost(e) {
      e.preventDefault();
      latest.current.onPause?.();
      cancelAnimationFrame(frame);
      setStatus('Graphics paused. Restore the scene to continue.');
    }
    function loop(now) {
      if (controller.signal.aborted) return;
      const p = latest.current;
      if (visible && !document.hidden) {
        const dt = previous ? Math.min(0.08, (now - previous) / 1000) : 0;
        if (!p.still || p.mode === 'race') t += dt;
        if (p.running) {
          const result = advance(p.run.current, p.gates, dt);
          if (result) p.onGate(result);
        }
        if (!previous || p.running || !p.still || p.angle !== lastAngle) {
          renderer.draw(p.run?.current, t, p.angle ?? 0);
          lastAngle = p.angle;
        }
        previous = now;
      }
      frame = requestAnimationFrame(loop);
    }
    setStatus('Loading ship…');
    document.addEventListener('visibilitychange', suspend);
    node.addEventListener('webglcontextlost', lost);
    loadMesh(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        renderer = createWorld(node, data, latest.current);
        renderer.draw(latest.current.run?.current, 0, latest.current.angle ?? 0);
        setStatus('');
        latest.current.onReady?.();
        frame = requestAnimationFrame(loop);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setStatus('Check WebGL 2 and access to the ship file.');
        latest.current.onPause?.();
      });
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      io.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', suspend);
      node.removeEventListener('webglcontextlost', lost);
      renderer?.close();
    };
  }, [props.mode, props.look.paint, props.look.engine, props.wire, props.gates, attempt]);
  return (
    <div className={'gl-scene ' + props.mode}>
      <canvas
        key={attempt}
        ref={canvas}
        role="img"
        aria-label={
          props.mode === 'race'
            ? 'Flight through the neon canyon'
            : 'Kestrel, a swept-wing twin-engine racing ship'
        }
      />
      {status && (
        <div role="status" className="gl-loading">
          {status}
          {!status.includes('Loading') && (
            <button onClick={() => retry((a) => a + 1)}>Restore scene</button>
          )}
        </div>
      )}
    </div>
  );
}

export function Flight({ gates, look, exit, still, remix }) {
  const run = useRef(newRun());
  const [state, phase] = useState('ready'),
    [loaded, ready] = useState(false);
  const [stats, show] = useState({ ...run.current });
  const [lap, restart] = useState(0);
  const end = state === 'finish',
    active = state === 'fly';
  const next = gates[stats.next];
  const choose = (n) => {
    if (!active) return;
    run.current.lane = n;
    show({ ...run.current });
  };
  function gate() {
    show({ ...run.current });
    if (run.current.next === gates.length) phase('finish');
  }
  function start() {
    if (end) {
      ready(false);
      run.current = newRun();
      show({ ...run.current });
      restart((l) => l + 1);
      phase('ready');
    } else if (loaded) phase('fly');
  }
  useEffect(() => {
    function input(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') {
        if (active) phase('pause');
        else exit?.();
        return;
      }
      if (!active) return;
      const action = ['ArrowLeft', 'ArrowUp', 'ArrowRight'].indexOf(e.key);
      const key = action < 0 ? ['a', 's', 'd'].indexOf(e.key.toLowerCase()) : action;
      if (key !== -1) {
        e.preventDefault();
        choose(key - 1);
      }
    }
    window.addEventListener('keydown', input);
    return () => window.removeEventListener('keydown', input);
  });
  return (
    <section className="gl-flight" aria-label="Cinder Run">
      <Scene
        key={lap}
        mode="race"
        look={look}
        gates={gates}
        run={run}
        running={active}
        still={still || !active}
        onReady={() => ready(true)}
        onGate={gate}
        onPause={() => phase((s) => (s === 'fly' ? 'pause' : s))}
      />
      <div className="gl-instruments">
        <div>
          {exit && (
            <button className="gl-outline" onClick={exit}>
              ← Guide
            </button>
          )}
          <span className="gl-meter">
            Gates{' '}
            <b>
              {stats.score} / {gates.length}
            </b>
          </span>
        </div>
        {!active && remix && state !== 'pause' && (
          <button className="gl-outline" onClick={remix}>
            Remix course
          </button>
        )}
        {active && (
          <button className="gl-outline" onClick={() => phase('pause')}>
            Ⅱ Pause
          </button>
        )}
      </div>
      {active && next && (
        <div className="gl-target" aria-live="polite">
          <span key={stats.next}>
            {stats.result} {stats.next + 1} / {gates.length}
          </span>
          <strong>{['← Left', '↑ Center', 'Right →'][next.lane + 1]}</strong>
        </div>
      )}
      {!active && (
        <div className="gl-overlay">
          <small>
            {end ? 'Flight complete' : state === 'pause' ? 'Flight paused' : 'Flight demo  /  WebGL'}
          </small>
          <h2>{end ? stats.score + ' of ' + gates.length + ' gates' : 'Cinder Run'}</h2>
          <p>
            {end
              ? stats.score === gates.length
                ? 'Perfect flight. Try a new route.'
                : 'Watch the next arrow. Switch lanes early.'
              : 'Fly through the mint rings. Tap a lane or use ← ↑ →. Your ship keeps moving.'}
          </p>
          <button className="gl-main" id="launch" disabled={!loaded} onClick={start}>
            {end ? 'Reset course' : state === 'pause' ? 'Resume flight' : 'Start flight'} →
          </button>
        </div>
      )}
      {active && (
        <div className="gl-lanes">
          {lanes.map((lane, i) => (
            <button
              key={lane}
              aria-pressed={stats.lane === i - 1}
              data-lane={i - 1}
              onClick={() => choose(i - 1)}
            >
              <b>{['←', '↑', '→'][i]}</b>
              {lane}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
