import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { original, colors } from './assets.js';
import { Scene, Flight } from './runtime.jsx';
import { chapters } from 'guide-excerpts';
import { Reference } from './Reference.jsx';
import { Deploy, Walk, Studio } from './Guide.jsx';

function Mark({ mini = false }) {
  const points = Array.from({ length: 195 }, (_, i) => {
    const a = -0.54 - i * 0.063,
      r = 42 - i * 0.205;
    const x = (50 + Math.cos(a) * r).toFixed(2),
      y = (50 + Math.sin(a) * r).toFixed(2);
    return x + ',' + y;
  }).join(' ');
  return (
    <svg className={mini ? 'gl-mini' : 'gl-orbit'} viewBox="0 0 100 100" fill="none" aria-hidden>
      <g strokeLinecap="round" strokeLinejoin="round">
        <polyline points={points} stroke="#ff4d00" strokeWidth={mini ? 8 : 2.4} />
        <polyline points={points} stroke="#ffe4a9" strokeWidth={mini ? 3 : 0.86} />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            transform={'rotate(' + i * 30 + ' 50 50)'}
            d={mini ? 'M50 3l7 11' : 'M50 3l0 2'}
            stroke="#ff792b"
            strokeWidth={mini ? 6 : 1}
          />
        ))}
      </g>
    </svg>
  );
}
function Mesh() {
  const curves = Array.from({ length: 51 }, (_, i) => {
    const a = i / 50;
    return (
      <path
        key={i}
        d={
          'M -5 ' +
          (95 + i * 4) +
          ' C 230 ' +
          (85 + i * 11) +
          ' 460 ' +
          (368 - i * 9) +
          ' 728 ' +
          (220 - 120 * a) +
          ' S 1000 ' +
          (26 + i * 6) +
          ' 1220 ' +
          (70 + i * 4)
        }
      />
    );
  });
  return (
    <svg className="gl-mesh" viewBox="0 0 1200 340" preserveAspectRatio="none" aria-hidden>
      <g
        fill="none"
        stroke="#ff862d"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeDasharray=".01 6"
      >
        {curves}
      </g>
    </svg>
  );
}
const tabs = [
  ['build', 'Build & deploy', 'M4 6l6 6-6 6 M13 18h7'],
  ['code', 'Code walkthrough', 'M7 7l-5 5 5 5 M17 7l5 5-5 5 M14 4l-4 16'],
  ['assets', 'Asset studio', 'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10'],
];

if (chapters)
  tabs.push([
    'assistant',
    'Grafana Code & Assistant',
    'M12 3l2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z M19 2v5 M16.5 4.5h5',
  ]);
const compact = { build: 'Build', code: 'Code', assets: 'Assets', assistant: 'Assistant' };
function Guide({ gates, look, paint, assistant, apply, still, motion, play, route, go, restore }) {
  const [name, section] = route.split('/');
  const tab = { art: 'assets', deploy: 'build' }[name] || name;
  const reading = chapters && Object.hasOwn(chapters, name);
  const scroll = useRef(),
    bar = useRef();
  useLayoutEffect(() => {
    const el = scroll.current;
    if (restore.current) {
      const { y, focus } = restore.current;
      restore.current = null;
      el.scrollTop = y;
      el.querySelector(focus)?.focus({ preventScroll: true });
      return;
    }
    if (!route) {
      el.scrollTop = 0;
      return;
    }
    const editor = el.querySelector('.gl-import');
    if (route === 'assets/route') editor.open = true;
    const target =
      route === 'assets/route'
        ? el.querySelector('.gl-coach')
        : reading &&
          section &&
          Array.from(el.querySelectorAll('[data-section]')).find(
            (t) => t.dataset.section === section,
          );
    el.scrollTop = target
      ? el.scrollTop +
        target.getBoundingClientRect().top -
        el.getBoundingClientRect().top -
        bar.current.offsetHeight -
        24
      : bar.current.offsetTop;
    if (target)
      (route === 'assets/route' ? editor.querySelector('summary') : target).focus({
        preventScroll: true,
      });
  }, [route]);
  return (
    <div className="gl-scroll" ref={scroll}>
      {chapters && (
        <button className="gl-skip" onClick={() => bar.current.querySelector('button').focus()}>
          Skip to developer docs
        </button>
      )}
      <div className="gl-head">
        <Mesh />
        <header>
          <strong>
            <Mark mini /> <span>OA OS</span>
          </strong>
          <span className="gl-category">Developer docs</span>
          <button className="gl-motion" onClick={motion} aria-pressed={still}>
            {still ? '▷ Motion off' : 'Ⅱ Motion on'}
          </button>
          <a
            className="gl-git"
            href="https://github.com/scoady/grafana-game-lab"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
        </header>
        <div className="gl-hero">
          <div className="gl-copy">
            <small>Game Lab &nbsp; / &nbsp; {chapters ? 'Cinder Run' : '01'}</small>
            <h1>
              From Unreal to
              <br />
              <span>Grafana Pages</span>
            </h1>
            <p>Build a ship, fly the canyon and add Grafana Assistant to your own game.</p>
            <button className="gl-main" id="play" onClick={play}>
              <svg viewBox="0 0 18 18" width="16" height="16" fill="currentColor" aria-hidden>
                <path d="M3 1L16 9 3 17Z" />
              </svg>
              Play demo
            </button>
            {chapters ? (
              <a
                className="gl-download"
                href="https://github.com/scoady/grafana-game-lab/releases/latest/download/Game-Lab.zip"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden
                >
                  <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
                </svg>
                Download ZIP
              </a>
            ) : (
              <span className="gl-caption">Cinder Run &nbsp; / &nbsp; {gates.length} gates</span>
            )}
          </div>
          <div className="gl-art">
            <Mark />
            <Scene mode="cover" look={look} still={still} />
          </div>
        </div>
      </div>
      <nav className="gl-tabs" ref={bar} aria-label="Developer guide">
        <div>
          {tabs.map(([id, label, d]) => (
            <button
              key={id}
              aria-label={label}
              id={'tab-' + id}
              aria-pressed={(tab || 'build') === id}
              onClick={() => {
                if (route === id) scroll.current.scrollTop = bar.current.offsetTop;
                else go(id);
              }}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d={d} />
              </svg>
              <span className="gl-long">{label}</span>
              {chapters && <span className="gl-short">{compact[id]}</span>}
            </button>
          ))}
          {chapters && (
            <button
              className="gl-home"
              title="Back to the demo"
              aria-label="Game Lab home"
              onClick={() => {
                scroll.current.scrollTop = 0;
                go('');
              }}
            >
              <Mark mini />
            </button>
          )}
        </div>
      </nav>
      <main>
        <h2 className="gl-hidden">{tabs.find(([item]) => item === (tab || 'build'))[1]}</h2>
        {reading ? (
          <Reference chapter={chapters[name]} name={name} />
        ) : !tab || tab === 'build' ? (
          <Deploy go={go} />
        ) : tab === 'code' ? (
          <Walk go={go} section={section} />
        ) : (
          <Studio {...{ gates, look, paint, assistant, apply, still, play }} />
        )}
      </main>
    </div>
  );
}

// Only the standalone website owns the address bar. Grafana manages its own URL.
function readRoute() {
  if (!chapters) return '';
  const path = window.location.hash.slice(1);
  return /^(play|(build|code|assets|assistant|art|deploy)(\/[a-z0-9-]+)?)$/.test(path) ? path : '';
}

export function Lab({ assistant = null }) {
  const [route, select] = useState(readRoute);
  const [look, paint] = useState(colors);
  const [gates, setGates] = useState(original);
  const [still, mute] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const bookmark = useRef(null),
    restore = useRef(null),
    root = useRef(null);
  const playing = route === 'play';
  function go(next) {
    if (chapters) window.location.hash = next;
    else select(next);
  }
  useEffect(() => {
    if (!chapters) return;
    function change() {
      const next = readRoute();
      if (playing && bookmark.current?.from === next) restore.current = bookmark.current;
      if (next !== 'play') bookmark.current = null;
      select(next);
    }
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, [playing]);
  function start() {
    const el = root.current.querySelector('.gl-scroll');
    bookmark.current = {
      from: route,
      y: el.scrollTop,
      focus: route === 'assets' ? '#tab-assets' : '#play',
    };
    go('play');
  }
  function exit() {
    if (chapters && bookmark.current) return window.history.back();
    if (!chapters) restore.current = bookmark.current;
    go(bookmark.current?.from || '');
  }
  const apply = (next) => {
    setGates(next);
    start();
  };
  return (
    <div
      ref={root}
      className={'gl-root' + (chapters ? ' gl-web' : '') + (still ? ' gl-still' : '')}
    >
      {playing ? (
        <Flight gates={gates} look={look} exit={exit} still={still} />
      ) : (
        <Guide
          {...{ gates, look, paint, assistant, apply, still, go, route, restore }}
          motion={() => mute(!still)}
          play={start}
        />
      )}
    </div>
  );
}
