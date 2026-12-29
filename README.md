![OA OS developer guide. From Unreal to Grafana Pages. A small orange ship flies past a neon spiral.](docs/letterhead.png)

# Game Lab · From Unreal to Grafana Pages

**[Read the developer docs](https://scoady.github.io/grafana-game-lab/)** · [Play Cinder Run](https://scoady.github.io/grafana-game-lab/#play) · [Inspect the ship](https://scoady.github.io/grafana-game-lab/#assets)

This branch hosts the public website. Run `npm ci` and `npm run site` to regenerate `docs/index.html`. The build reads the three Markdown guides, the game source and the included model. Open the resulting file in a browser before publishing. GitHub Pages serves the `docs` directory on `gh-pages`. The [main branch](https://github.com/scoady/grafana-game-lab/tree/main) contains the standalone game project.

Fly **Cinder Run**, a 12-gate canyon race. Then paint the ship, move a gate in Unreal and ask Grafana Assistant to design a different flight. The guide and the game use the same renderer, controls and course data.

**[Download the playable guide](https://github.com/scoady/grafana-game-lab/releases/latest/download/Game-Lab.zip)** · [Make assets](docs/assets.md) · [Use Grafana Code and Assistant](docs/assistant.md) · [Deploy a Page](docs/deploy.md)

Unzip and open **guide.html** in a WebGL 2 browser. Start with **Play demo**. The included ship and course work offline. Live generation needs an interactive Grafana Page with Assistant access.

## 01 / Take off

Use Git and Node.js 22 or later to build the editable version.

```sh
git clone https://github.com/scoady/grafana-game-lab.git
cd grafana-game-lab
npm ci
npm test
npm run build
npm run preview
```

Open [the guide](http://127.0.0.1:4173) or [the game alone](http://127.0.0.1:4173/game.html). The ship moves automatically. Use **← ↑ →**, **A S D** or tap **Left / Center / Right**. Aim for the mint ring. Escape pauses a flight.

![Cinder Run in flight with the next ring highlighted and three lane controls](docs/flight.jpg)

## 02 / Change one thing

Open **Asset studio**. Rotate Kestrel, inspect its wireframe and choose **Glacier**. Fly that paint job. Copy the two colors into [assets/look.json](assets/look.json), rebuild and refresh. Your first change now survives a reload.

| Where to go next | What you can change | What to check |
| --- | --- | --- |
| [Build the model](docs/assets.md#shape-the-ship) | Edit a wing or generate an original replacement in Aura | The ship faces away from you and the engine lights stay distinct |
| [Lay out a course](docs/assets.md#place-the-gates) | Move selected Target Points in Unreal | A positive Y marker becomes a right turn |
| [Run a local coding task](docs/assistant.md) | Open the checkout in Grafana Code | Review a small diff and rerun the flight |
| [Remix with Assistant](docs/assistant.md#give-the-player-a-route-designer) | Suggest new lanes without changing the rules | Check the proposed arrows before accepting |
| [Ship it](docs/deploy.md) | Choose the guide or the game alone | Play the signed-in draft on desktop and phone before publishing |

## 03 / Follow one gate through the pipeline

```mermaid
flowchart LR
  U["Unreal · Target Points"] -->|course.json| B["Node · validate and bundle"]
  M["Blender or Aura · ship"] -->|GLB| B
  C["Grafana Code · local checkout"] -->|edit and test| B
  B -->|HTML| L["Local preview"]
  B -->|Page source| D["gcx · private draft"]
  D -->|review and publish| G["Grafana Pages · React + Three.js"]
  G -->|lane numbers only| A["Grafana Assistant"]
  A -->|validated proposal| P["Player reviews"]
  P -->|accept| G
```

Unreal is the editor. A browser draws the game from exported data. For example, the second point in [the course](assets/course.json) travels through [the conversion](src/rules.js), [the scene](src/world.js) and [the flight controls](src/runtime.jsx).

```js
// Unreal centimeters [forward, right, up] → browser meters [right, up, back]
const [x, y, z] = [3400, -400, 200]
const gate = { x: y / 100, y: z / 100, z: -x / 100, lane: y / 400 }
// The next gate is 34 meters ahead, in the left lane.
```

The **Code walkthrough** pulls excerpts from the actual files at build time. The **Build & deploy** tab changes the commands when you switch between **Guide + game** and **Game only**. The [installer](tools/stage.mjs) runs locally. It refuses an edited or published Page. You choose when to push and publish.

## 04 / Check your build

- `npm test` checks gate coordinates, scoring, invalid plans, model materials and both installer branches.
- `npm run playtest` uses a local Chrome install with WebGL 2. Run it after building. It flies the whole course with keys and emulated touch, checks pause, reset, an invalid reply and a second route.
- `npm run build` writes `dist/guide.html`, `dist/game.html` and two Page source directories. The build also writes a content-addressed mesh file for [optional external hosting](docs/assets.md#serve-larger-art-separately).

This is an independent example. It includes original art and source, with no account configuration or telemetry. Grafana supplies its SDK through the target stack. Use assets you may redistribute. Keep credentials, editor caches and draft directories out of commits. The offline bundle includes dependency notices.
