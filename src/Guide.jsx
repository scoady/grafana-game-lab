import React, { useRef, useState } from 'react';
import { Scene } from './runtime.jsx';
import { Coach, strip } from './Coach.jsx';
import { triangleCount, colors } from './assets.js';
import { examples, chapters } from 'guide-excerpts';

const commands = {
  clone: 'git clone https://github.com/scoady/grafana-game-lab.git\ncd grafana-game-lab',
  build: 'npm ci && npm test && npm run build && npm run preview',
  login:
    'CONTEXT=game-lab\ngcx --context "$CONTEXT" pages drafts --help\ngcx --context "$CONTEXT" login --server "${STACK_URL:?Set STACK_URL}" --oauth\ngcx --context "$CONTEXT" config list-contexts',
  ready: 'pages ready src/App.js',
  pull: 'gcx --context "$CONTEXT" pages drafts pull "${DRAFT_URL:?Set DRAFT_URL}" --dir ../game-ready &&\nDRAFT=../game-ready',
  save: 'gcx --context "$CONTEXT" pages drafts publish --dir "${DRAFT:?Set DRAFT}" --unlisted',
  blender: 'blender --background --factory-startup --python-exit-code 1 --python tools/ship.py',
  unreal:
    '"$UE" "$PWD/unreal/GameLab.uproject" -run=pythonscript -script="$PWD/unreal/course.py" -unattended -nullrhi -nop4',
  tunnel:
    'grafana-assistant config set-instance game-lab --url "${STACK_URL:?Set STACK_URL}" &&\ngrafana-assistant auth --instance game-lab &&\ngrafana-assistant config add-project game-lab "$PWD" &&\ngrafana-assistant tunnel connect --instance game-lab',
};
const links = {
  pages:
    'https://grafana.com/docs/grafana/latest/ai-tools/grafana-cli/gcx/resources/build-grafana-pages/',
  login: 'https://grafana.com/docs/grafana/latest/ai-tools/grafana-cli/gcx/login/',
  python:
    'https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-the-unreal-editor-using-python',
  assistant: 'https://grafana.com/docs/grafana-cloud/platform/grafana-assistant/platform/cli/',
  aura: 'https://www.tryaura.dev/documentation/art-tooling/',
  gltf: 'https://dev.epicgames.com/documentation/unreal-engine/gltf-file-format-support-in-unreal-engine',
};
const prompt =
  'Work only in the open Game Lab checkout. Read README.md and tools/pack.mjs. Give the ship a teal hull and amber engines by changing assets/look.json. Leave its silhouette and controls alone. Run npm test and npm run build. Report the changed file, material count and first error if any. Stop before any upload or publish.';
const brief =
  'Design a small original racing drone for a third-person chase camera. Swept delta wings, two bright engine ports at the rear, a single glass cockpit. Distinct silhouette from above and behind. Solid colors, no lettering, no textures or animation. Keep it under 2,000 triangles. Export one self-contained GLB with the nose pointing along negative Z, Y up. Name the hull material paint and the thrusters ion.';

function Link({ to, children }) {
  return (
    <a href={links[to]} target="_blank" rel="noopener noreferrer">
      {children} ↗
    </a>
  );
}
export function Code({ label, text }) {
  const [status, set] = useState('Copy'),
    ref = useRef(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set('Copied');
    } catch {
      const r = document.createRange(),
        selection = window.getSelection();
      r.selectNodeContents(ref.current);
      selection.removeAllRanges();
      selection.addRange(r);
      set('Selected');
    }
    setTimeout(() => set('Copy'), 2300);
  }
  return (
    <div className="gl-code">
      <div>
        <span>{label}</span>
        <button onClick={copy} aria-label={'Copy ' + label}>
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
          >
            <rect x="7" y="6" width="10" height="12" rx="2" />
            <path d="M4 14H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v1" />
          </svg>
          <span aria-live="polite">{status}</span>
        </button>
      </div>
      <pre ref={ref} tabIndex={0}>
        {text}
      </pre>
      {status === 'Selected' && <small>Use your device’s Copy command.</small>}
    </div>
  );
}
function Step({ n, title, children }) {
  return (
    <section className="gl-step">
      <span className="gl-num">0{n}</span>
      <div>
        <h3>{title}</h3>
        {children}
      </div>
    </section>
  );
}

export function Deploy({ go }) {
  const [game, choose] = useState(false);
  const kind = game ? 'game' : 'guide';
  const title = game ? 'Cinder Run' : 'Game Lab';
  const draft = '../' + kind + '-draft';
  return (
    <div className="gl-columns">
      <article>
        <Step n={1} title="Run the game locally">
          <p>
            Use Node.js 22 or newer, Git and a browser with WebGL 2. The ship and course are
            included. Start in an empty folder.
          </p>
          <Code label="Get the source" text={commands.clone} />
          <Code label="Build and preview" text={commands.build} />
          <p>
            Open <b>http://127.0.0.1:4173</b>. Choose <b>Play demo</b>, start the flight and steer
            toward the mint ring. Keep the preview running and open a second terminal in the repo.
          </p>
          {chapters && (
            <a className="gl-jump" href="#assistant">
              Set up Grafana Code and Assistant →
            </a>
          )}
          <details>
            <summary>Build with Grafana Code</summary>
            <p>
              Sign in to your stack in Grafana Code Desktop. Open this checkout as a local project
              on the computer with your art tools. If the desktop CLI is on your path, run{' '}
              <code>grafana-desktop open .</code> in the checkout. Choose a coding provider and
              start a project chat. Review its proposed changes.
            </p>
            <Code label="First coding task" text={prompt} />
            <p>
              Refresh the preview after the build. For a new silhouette, send the brief from Asset
              studio to your art tool, then ask Code to check the exported file.
            </p>
            <h4>Optional Assistant Tunnel</h4>
            <p>
              For a chat in Grafana that needs to read local files, set STACK_URL to your stack’s
              HTTPS address. Use an unused instance name and a dedicated checkout with no secrets.
              Inspect existing project grants first.
            </p>
            <Code label="Run inside this checkout" text={commands.tunnel} />
            <p>
              Ask Assistant to explain <code>src/rules.js</code> from the game-lab project. Keep
              terminal actions subject to review. Stop the tunnel with Ctrl+C. The deployed game
              needs no desktop connection. <Link to="assistant">Assistant CLI</Link>
            </p>
          </details>
        </Step>
        <Step n={2} title="Connect to your stack">
          <p>
            Use a development stack with Pages author access. Run these commands in a POSIX shell.
            Set <code>STACK_URL</code> to its HTTPS address. Choose a new context name or reuse your
            signed-in one and skip login.
          </p>
          <Code label="Check the CLI and sign in" text={commands.login} />
          <p>
            If the first check fails, switch to a <Link to="pages">Pages-capable gcx</Link>. Confirm
            the target before creating anything. Use your own <Link to="login">browser login</Link>{' '}
            to publish.
          </p>
        </Step>
        <Step n={3} title="Choose what to deploy">
          <div className="gl-choice">
            {['Guide + game', 'Game only'].map((word, i) => (
              <button key={word} aria-pressed={game === !!i} onClick={() => choose(!!i)}>
                {word}
              </button>
            ))}
          </div>
          <p>
            {game
              ? 'Open directly on the runway. The course and controls stay playable without the docs.'
              : 'Install this guide with its live examples, ship viewer and playable course.'}{' '}
            Use a fresh directory for each draft.
          </p>
          <Code
            label={'Create a private ' + kind + ' draft'}
            text={
              'DRAFT=' +
              draft +
              '\ngcx --context "$CONTEXT" pages drafts create --title "' +
              title +
              '" --dir "$DRAFT" &&\nnpm run stage -- ' +
              kind +
              ' "$DRAFT" &&\ngcx --context "$CONTEXT" pages drafts push --dir "$DRAFT"'
            }
          />
          <h4>Match the entry your installer reports</h4>
          <p>
            <b>React</b> uses the starter’s <code>main.tsx</code> path with a Page provider. Proceed
            to the checks.
          </p>
          <p>
            <b>Streaming</b> uses <code>App.js</code>. In that draft’s Pages workspace, run the next
            command or ask its Assistant to run it on the uploaded file unchanged.
          </p>
          <Code label="Streaming only · Pages workspace" text={commands.ready} />
          <p>
            Wait for the preview. Set <code>DRAFT_URL</code> to the draft link. Pull the ready build
            into a new folder in your local shell.
          </p>
          <Code label="Streaming only · local terminal" text={commands.pull} />
        </Step>
        <Step n={4} title="Playtest before publishing">
          <Code
            label="Capture desktop and phone"
            text={
              'gcx --context "$CONTEXT" pages drafts snapshot --dir "$DRAFT" --width 1440 --name wide --output-dir ../flight-checks &&\ngcx --context "$CONTEXT" pages drafts snapshot --dir "$DRAFT" --width 390 ' +
              (game ? '' : '--click "#play" ') +
              '--scroll-to "#launch" --name phone --output-dir ../flight-checks'
            }
          />
          <p>
            Check the images, then fly in the signed-in preview. Switch lanes, pause, resume, finish
            and reset. Verify the score returns to zero. Test Assistant in an active tab from Asset
            studio or Remix course. Automated screenshots cannot run Assistant.
          </p>
        </Step>
        <Step n={5} title="Save a viewer link">
          <p>
            Review your stack’s default access first. Unlisted controls discovery. Check who can
            open the Page separately.
          </p>
          <Code label="Publish the reviewed build" text={commands.save} />
          <p>
            Open the returned viewer URL, check Share and start another flight. Keep the draft
            metadata, local credentials and screenshots out of source control.
          </p>
          {chapters && (
            <a className="gl-jump" href="#deploy/update-an-existing-page">
              Update or roll back a Page →
            </a>
          )}
        </Step>
      </article>
      <aside>
        <small>Flight plan</small>
        <h3>How the pieces fit</h3>
        <ol className="gl-path">
          {[
            ['Unreal Engine', 'Place gates and export centimeters.', 'art/place-the-gates'],
            ['Blender or Aura', 'Shape a ship and export a GLB.', 'art/shape-the-ship'],
            [
              'Grafana Code',
              'Edit the checkout and run the build.',
              'assistant/start-with-a-local-project',
            ],
            ['Grafana Pages', 'Mount the game in the viewer’s browser.', 'deploy'],
            [
              'Assistant',
              'Suggest lanes for a new flight.',
              'assistant/give-the-player-a-route-designer',
            ],
          ].map(([a, b, target], i) => (
            <li key={a}>
              <b>
                {chapters ? (
                  <a href={'#' + target}>
                    {a} <span aria-hidden>→</span>
                  </a>
                ) : (
                  a
                )}
              </b>
              <span>{b}</span>
            </li>
          ))}
        </ol>
        <button className="gl-link" onClick={() => go('code')}>
          Trace the source →
        </button>
        <hr />
        <h4>First build</h4>
        <p>
          Try the included course before changing the model. If the ship disappears, check WebGL 2,
          the GLB materials and the draft entry first.
        </p>
        <button className="gl-link" onClick={() => go('assets')}>
          Open Asset studio →
        </button>
      </aside>
    </div>
  );
}

const topics = [
  [
    'Export',
    'unreal/course.py',
    'Place the gates',
    'Unreal stores positions in centimeters. The exporter accepts a short sequence of Target Points. It records positions only.',
    'export',
    'Move a marker to Y = 400. It should appear in the right lane.',
  ],
  [
    'Pack',
    'tools/pack.mjs',
    'Turn a mesh into data',
    'Bake the node transform into each vertex and group the triangles by finish. The GLB loader runs once on your computer.',
    'pack',
    'Inspect the material count in the build log. Round the positions after scaling to keep the payload small.',
  ],
  [
    'Mount',
    'src/Page.jsx',
    'Connect the Page',
    'Streaming supplies the provider. For React, tools/stage.mjs writes the provider mount. A signed-in viewer can request a route. Local previews omit that bridge.',
    'mount',
    'Keep the host hooks in this adapter so the same game runs locally.',
  ],
  [
    'Convert',
    'src/rules.js',
    'Turn centimeters into lanes',
    'Unreal X points forward, Y right and Z up. The camera looks along negative Z in Three.js. Scale to meters once.',
    'coordinates',
    'A marker at [3400, -400, 200] becomes [-4, 2, -34].',
  ],
  [
    'Draw',
    'src/world.js',
    'Rebuild the ship',
    'Each triplet is one vertex. Normals give flat faces their edges. The engine slots stay bright in shade.',
    'ship',
    'The studio and flight view call this same function. Change paint in assets/look.json.',
  ],
  [
    'Fly',
    'src/rules.js',
    'Score a crossing',
    'Advance by elapsed time. Move smoothly toward the chosen lane. Count a gate once when the nose crosses its plane.',
    'tick',
    'Change 10 to 12 to fly faster. Repeat the keyboard and touch checks.',
  ],
  [
    'Remix',
    'src/Coach.jsx',
    'Ask for a new route',
    'Send only lane numbers. Show progress when the first chunk arrives. Reject malformed output, unexpected lengths and values outside the three lanes.',
    'assistant',
    'Run the example in Asset studio. Fly this route applies the result for this session.',
  ],
  [
    'Stream',
    'src/assets.js',
    'Load larger artwork',
    'For a larger mesh, host the generated JSON separately and verify its size and SHA-256 before drawing. Only use a host approved for public assets.',
    'remote',
    'See docs/assets.md for the pinned HTTPS build. Keep this option off for the bundled ship.',
  ],
];
export function Walk({ go, section }) {
  const [local, setLocal] = useState(0);
  const index = chapters
    ? Math.max(
        0,
        topics.findIndex(([name]) => name.toLowerCase() === section),
      )
    : local;
  function select(i) {
    if (chapters) go('code/' + topics[i][0].toLowerCase());
    else setLocal(i);
  }
  const [, path, title, body, key, tip] = topics[index];
  return (
    <div className="gl-walk">
      <nav aria-label="Source files">
        {topics.map(([name, file], i) => (
          <button key={name} aria-pressed={i === index} onClick={() => select(i)}>
            <span>0{i + 1}</span>
            {name}
            <em>{file.split('/').at(-1)}</em>
          </button>
        ))}
      </nav>
      <section aria-live="polite" key={key}>
        <small>
          {chapters ? (
            <a
              href={'https://github.com/scoady/grafana-game-lab/blob/main/' + path}
              target="_blank"
              rel="noopener noreferrer"
            >
              {path} ↗
            </a>
          ) : (
            path
          )}
        </small>
        <h3>{title}</h3>
        <p>{body}</p>
        <Code label={'Source · ' + path} text={examples[key]} />
        {key === 'mount' && <Code label="React starter · src/main.tsx" text={examples.provider} />}
        <p>{tip}</p>
        <div className="gl-actions">
          <button className="gl-outline" onClick={() => go('assets')}>
            Try in Asset studio
          </button>
          {index < topics.length - 1 && (
            <button className="gl-link" onClick={() => select(index + 1)}>
              Next · {topics[index + 1][0]} →
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

export function Studio({ look, paint, gates, assistant, apply, still, play }) {
  const [wire, toggle] = useState(false),
    [angle, turn] = useState(36);
  return (
    <div className="gl-columns gl-studio">
      <article>
        <small>01 / Inspect the model</small>
        <h3>
          Kestrel{' '}
          <span className="gl-count">{triangleCount.toLocaleString('en-US')} triangles</span>
        </h3>
        <Scene
          mode="studio"
          angle={(angle * Math.PI) / 180}
          wire={wire}
          look={look}
          still={still}
        />
        <div className="gl-tools">
          <label>
            Rotate{' '}
            <input
              aria-label="Rotate ship"
              type="range"
              min="-180"
              max="180"
              value={angle}
              onChange={(e) => turn(+e.target.value)}
            />
          </label>
          <button className="gl-outline" aria-pressed={wire} onClick={() => toggle(!wire)}>
            Wireframe {wire ? 'on' : 'off'}
          </button>
        </div>
        <div className="gl-choice">
          {[
            ['Ember', colors.paint, colors.engine],
            ['Glacier', '#44d9ea', '#ff9133'],
            ['Iris', '#ab83ff', '#a2ffdc'],
          ].map(([name, base, engine]) => (
            <button
              key={name}
              aria-pressed={look.paint === base}
              onClick={() => paint({ paint: base, engine })}
            >
              <i style={{ background: base }} />
              {name}
            </button>
          ))}
        </div>
        <p>
          Changes stay in this session. Fly to try them or copy the settings into{' '}
          <code>assets/look.json</code> and rebuild.
        </p>
        <Code label="assets/look.json" text={JSON.stringify(look, null, 2)} />
        <button className="gl-main" onClick={play}>
          Fly this ship →
        </button>
        {chapters && (
          <a className="gl-jump" href="#assets/route">
            Try the route editor →
          </a>
        )}
        {chapters && (
          <a className="gl-jump" href="#art">
            Read the full Unreal and Blender guide →
          </a>
        )}
        <hr />
        <small>02 / Author the shape</small>
        <h3>Make your own silhouette</h3>
        <p>
          Change the hull stations in <code>tools/ship.py</code>. Each section sets height and width
          at one point along the body. Run in a fresh Blender process, then rebuild.
        </p>
        <Code label="Background Blender" text={commands.blender} />
        <details>
          <summary>See the mesh generator</summary>
          <Code label="tools/ship.py" text={examples.body} />
        </details>
        <p>
          Or hand this brief to <Link to="aura">Aura</Link> in Agent mode in your own Unreal
          project. Ask for a reference image first and generate the model from the chosen view.
          Check the rear view, materials and usage rights before exporting.
        </p>
        <Code label="Model brief" text={brief} />
        <p>
          Use the <Link to="gltf">glTF exporter</Link> to save the static mesh as{' '}
          <code>assets/kestrel.glb</code>. Leave out cameras, animations and images. The packer
          expects uncompressed, solid-color triangles.
        </p>
        <hr />
        <small>03 / Design the course</small>
        <h3>Place Target Points in Unreal</h3>
        <p>
          Open <code>unreal/GameLab.uproject</code> in Unreal Engine 5.9. Place 4 to 32 Target
          Points in a new level. Start 1,600 cm forward. Increase X by 1,800 cm for each gate.
          Choose Y of −400, 0 or 400 and keep Z at 200.
        </p>
        <p>
          Select the markers. In File, choose <b>Execute Python Script</b> and run{' '}
          <code>unreal/course.py</code>. An empty selection writes the sample course. Review the
          diff before keeping it.
        </p>
        <details>
          <summary>Rebuild the sample headlessly</summary>
          <p>
            Set UE to your UnrealEditor-Cmd executable. If an optional Aura plugin fails to load,
            add <code>-DisablePlugins=Aura</code> to this command for the sample run. This
            overwrites assets/course.json with the sample.
          </p>
          <Code label="Unreal · project root" text={commands.unreal} />
        </details>
        <Code label="Validate and repack" text="npm test && npm run build" />
        <p>
          Refresh the local preview. Look for your first turn on the flight path.{' '}
          <Link to="python">Editor Python setup</Link>
        </p>
      </article>
      <aside>
        <Coach gates={gates} assistant={assistant} apply={apply} />
        {chapters && (
          <a className="gl-jump" href="#assistant/give-the-player-a-route-designer">
            Connect Assistant in Grafana →
          </a>
        )}
        <hr />
        <h4>Current flight</h4>
        <p>
          {gates.length} gates · {Math.ceil(-gates.at(-1).z / 10)} seconds at full speed
        </p>
        <div className="gl-route">{strip(gates)}</div>
        <p>← left &nbsp; ↑ center &nbsp; → right</p>
      </aside>
    </div>
  );
}
