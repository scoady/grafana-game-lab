import React, { useRef, useState, useEffect } from 'react';
import { original, colors } from './assets.js';
import { Scene, Flight } from './runtime.jsx';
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
      <g fill="none" stroke="#ff862d" strokeWidth="1.45" strokeLinecap="round" strokeDasharray=".01 6">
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
function Guide({ gates, look, paint, assistant, apply, still, motion, play }) {
  const [tab, select] = useState('build');
  const scroll = useRef(),
    bar = useRef();
  function go(t) {
    select(t);
    if (scroll.current.scrollTop > bar.current.offsetTop)
      scroll.current.scrollTop = bar.current.offsetTop;
  }
  return (
    <div className="gl-scroll" ref={scroll}>
      <div className="gl-head">
        <Mesh />
        <header>
          <strong>
            <Mark mini /> <span>OA OS</span>
          </strong>
          <span className="gl-category">Developer guides</span>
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
            <small>Game Lab &nbsp; / &nbsp; 01</small>
            <h1>
              From Unreal to
              <br />
              <span>Grafana Pages</span>
            </h1>
            <p>Build a ship, fly a canyon and let Grafana Assistant design the next course.</p>
            <button className="gl-main" id="play" onClick={play}>
              <svg viewBox="0 0 18 18" width="16" height="16" fill="currentColor" aria-hidden>
                <path d="M3 1L16 9 3 17Z" />
              </svg>
              Play demo
            </button>
            <span className="gl-caption">Cinder Run &nbsp; / &nbsp; {gates.length} gates</span>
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
            <button key={id} id={'tab-' + id} aria-pressed={tab === id} onClick={() => go(id)}>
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
              {label}
            </button>
          ))}
        </div>
      </nav>
      <main>
        {tab === 'build' ? (
          <Deploy go={go} />
        ) : tab === 'code' ? (
          <Walk go={go} />
        ) : (
          <Studio {...{ gates, look, paint, assistant, apply, still, play }} />
        )}
      </main>
    </div>
  );
}

export function Lab({ assistant = null }) {
  const [playing, play] = useState(false),
    [look, paint] = useState(colors);
  const [gates, setGates] = useState(original);
  const [still, mute] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const bookmark = useRef({}),
    root = useRef(null);
  function start() {
    const div = root.current.querySelector('.gl-scroll');
    bookmark.current = {
      tab: div?.querySelector('.gl-tabs [aria-pressed=true]')?.id,
      y: div?.scrollTop || 0,
    };
    play(true);
  }
  useEffect(() => {
    if (playing) return;
    const { tab, y } = bookmark.current;
    if (!tab) return;
    const div = root.current.querySelector('.gl-scroll');
    div.querySelector('#' + tab)?.click();
    const handle = requestAnimationFrame(() => {
      div.scrollTop = y;
      div.querySelector(tab === 'tab-assets' ? '#tab-assets' : '#play')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(handle);
  }, [playing]);
  const apply = (next) => {
    setGates(next);
    start();
  };
  return (
    <div ref={root} className={'gl-root' + (still ? ' gl-still' : '')}>
      {playing ? (
        <Flight gates={gates} look={look} exit={() => play(false)} still={still} />
      ) : (
        <Guide
          {...{ gates, look, paint, assistant, apply, still }}
          motion={() => mute(!still)}
          play={start}
        />
      )}
    </div>
  );
}
