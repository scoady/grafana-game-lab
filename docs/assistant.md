![Game Lab](letterhead.png)

# Build locally, give the player an Assistant

[Home](../README.md) · [Make assets](assets.md) · [Build & deploy](deploy.md)

Two jobs use different permissions. **Grafana Code** works in your checkout while you build the game. **Inline Assistant** works in the signed-in Page and proposes a flight plan. The player never needs file or terminal access to your computer.

## Start with a local project

1. Clone the repository and run the [first build](../README.md#01--take-off). Check that the included game runs.
2. Open the checkout as a local project in Grafana Code Desktop. If its CLI is installed, run `grafana-desktop open .` from the repository root. Sign in to your own development stack and choose a provider available to you.
3. Start a fresh project chat. Keep the editor, assets and Git checkout on the same machine. A managed environment needs its own copies of any build tools and inputs. You can edit the browser code using only the checked-in exports.
4. Send one bounded task. Review proposed commands and watch the results. Keep publishing separate.

> Read README.md and src/world.js. Change the ship to a cyan hull with orange engine lights in assets/look.json. Build and test. Report the material count, gate count and which file changed. Stop before uploading anything.

Run `git diff -- assets/look.json`, refresh the preview and fly once. Then try a layout task.

> Read unreal/course.py and src/rules.js. Suggest a gentler twelve-gate flight with two practice turns. Start in the center and avoid consecutive opposite sides. Show me the lane numbers first. After review, change the sample pattern, run the Unreal exporter in this project and rebuild. Keep my existing level and do not publish.

| Milestone | Evidence to ask for |
| --- | --- |
| Brief understood | Proposed change and target files |
| Art exported | GLB opens, contrasting material groups survive packing |
| Route exported | Marker count and first three coordinates |
| Build complete | Test counts and both output sizes |
| Playtest complete | Reached finish, reset and returned to the guide |
| Ready for review | Actual draft URL and matching desktop and phone captures |

## Connect a remote project chat, optionally

For the Grafana Assistant CLI, use a clean checkout without private files. Check existing projects and grants first. Set `STACK_URL` to your development stack’s HTTPS address. Choose a unique instance and project name if `game-lab` is taken.

```sh
grafana-assistant config list-projects
grafana-assistant config set-instance game-lab --url "${STACK_URL:?Set STACK_URL}"
grafana-assistant auth --instance game-lab
grafana-assistant config add-project game-lab "$PWD"
grafana-assistant tunnel connect --instance game-lab
```

Ask your stack Assistant to read the game-lab project and explain the units in `src/rules.js`. These commands use the CLI’s read-only filesystem tool. If you need it to run a reviewed build, consider the terminal option on a dedicated development machine and review each command. End the foreground tunnel with Ctrl+C. See [Assistant CLI](https://grafana.com/docs/grafana-cloud/platform/grafana-assistant/platform/cli/) and [running chats on another machine](https://grafana.com/docs/grafana-cloud/platform/grafana-assistant/guides/run-chats-on-another-machine/).

## Give the player a route designer

In the guide choose **Asset studio → Ask Assistant**. In the standalone game choose **Remix course** before launch. The current route stays playable if the request fails.

[Page.jsx](../src/Page.jsx) gets the viewer’s SDK methods. A streaming starter provides its own host. [tools/main.tsx](../tools/main.tsx) mounts `PageProvider` and signals readiness for a React starter.

```jsx
import { useInlineAssistant, usePageContext } from '@grafana/pages'
import { Lab } from './Lab.jsx'

export function App() {
  const {viewer, presentationExport} = usePageContext()
  const {generate, cancel} = useInlineAssistant()
  const assistant = viewer && !presentationExport ? {generate, cancel} : null
  return <Lab assistant={assistant} />
}
```

[Coach.jsx](../src/Coach.jsx) sends a fixed design brief plus the number and order of lanes. It shows receipt of the first chunk, waits for completion and discards stale responses. The hook runs only after a click. The code in [rules.js](../src/rules.js) validates the JSON before the preview appears.

```js
import { instructions, inputs } from './prompt.js'
import { proposal } from './rules.js'

async function requestRoute(assistant, gates, preview, status) {
  let result = ''
  await assistant.generate({
    systemPrompt: instructions,
    prompt: inputs(gates),
    onDelta: () => status('Receiving route'),
    onComplete: text => { result = text },
    onError: () => status('Check Assistant access')
  })
  if (result) {
    try { preview(proposal(result, gates)) }
    catch { status('Invalid route. Keep the current flight.') }
  }
}
```

The model can suggest only lane choices. The game owns geometry, distances, speed and scoring. It rejects malformed data, new fields and unchanged routes. **Fly this route** applies a valid suggestion only to the current session. No generated code executes. Ordinary play makes no requests to Assistant.

### Try the contract without an account

In **Asset studio**, expand **Paste a route or try an example**. Press **Load example** or paste this hand-authored sequence for the supplied course.

```json
{"lanes":[0,1,0,-1,0,1,0,-1,0,1,0,-1]}
```

Choose **Check route** and review the arrows. Fly and confirm the second ring is on the right. Try a lane of 8. The game should refuse the change.

To ask Grafana Code instead, run `node tools/brief.mjs` and send that exact prompt in your chat. Paste its JSON reply into the same control. In an active Page you can also copy the prompt for the current course from the form.

### Troubleshooting

- **Ask Assistant is missing**. Open the actual signed-in interactive Grafana Page. Local HTML, exported slides and static previews have no live Assistant connection.
- **The request stops during capture**. Use a visible tab. A server screenshot can prove a button renders but cannot prove a successful generation.
- **Access denied or no reply**. Check the signed-in viewer, stack, Assistant entitlement and allowed usage. Check the CLI context separately for CLI calls. Do not paste credentials into Page code.
- **An invalid route is returned**. Compare the length, values, first lane and keys with the example. A route starts at 0, uses at least two lanes and differs from the current route.
