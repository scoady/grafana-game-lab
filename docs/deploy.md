![Game Lab](letterhead.png)

# From checkout to a Grafana Page

[Home](../README.md) · [Make assets](assets.md) · [Use Grafana Code](assistant.md)

Use a development stack where you can create Pages. [Grafana’s Pages CLI guide](https://grafana.com/docs/grafana/latest/ai-tools/grafana-cli/gcx/resources/build-grafana-pages/) covers the experimental commands. The starter needs React, Three.js and a Pages SDK that exports `usePageContext` and `useInlineAssistant`. Generating a route also requires Assistant access.

## 1. Build from a clean checkout

Use a POSIX shell with Node.js 22 or later. Run the following at the repo root. The playtest is optional and needs Chrome with WebGL 2.

```sh
npm ci
npm test
npm run build
npm run playtest
```

Choose **guide** to install instructions, an asset inspector and the playable demo. Choose **game** to start directly in Cinder Run. Both include the route designer. You need no generation services or game engine on the web server.

## 2. Check the CLI before you change anything

Set `STACK_URL` to your authorized development stack’s HTTPS URL. Use a fresh context name. If already signed in, set `CONTEXT` to that name and skip login.

```sh
CONTEXT=game-lab
gcx --context "$CONTEXT" pages drafts --help
gcx --context "$CONTEXT" login --server "${STACK_URL:?Set STACK_URL}" --oauth
gcx --context "$CONTEXT" config list-contexts
```

Confirm the exact stack and the signed-in account. An older executable might report `unknown command "pages"`. Use `type -a gcx` to find a version with the Pages commands. The streaming path was built with gcx 1.12.0. Browser sign-in is required for publishing. See [gcx login](https://grafana.com/docs/grafana/latest/ai-tools/grafana-cli/gcx/login/).

## 3. Stage a new draft

Run this with `KIND=guide` or `KIND=game`. Use new directories for every first install. The [installer](../tools/stage.mjs) checks the starter identity, publication state, file names and hashes before copying selected files into `src`. Your stack supplies its SDK. The installer makes no network requests.

```sh
KIND=guide
DRAFT="../$KIND-draft"
TITLE="Game Lab"
if [ "$KIND" = game ]
then
  TITLE="Cinder Run"
fi
gcx --context "$CONTEXT" pages drafts create --title "$TITLE" --dir "$DRAFT" &&
npm run stage -- "$KIND" "$DRAFT" &&
gcx --context "$CONTEXT" pages drafts push --dir "$DRAFT"
```

Stop if any step fails. Never force a copy onto a Page you care about. Keep the printed draft address private.

### If the installer reports Streaming

The active entry is `src/App.js`. In the draft’s own Pages workspace run the following, or ask its coding Assistant to run it on the uploaded file unchanged.

```sh
pages ready src/App.js
```

Confirm that the preview displays the ship. Use the Page’s own readiness command. Do not hand-edit its readiness metadata. In the local shell, set `DRAFT_URL` to that draft’s URL. Pull the ready revision into another new folder.

```sh
gcx --context "$CONTEXT" pages drafts pull "${DRAFT_URL:?Set DRAFT_URL}" --dir "../$KIND-ready" &&
DRAFT="../$KIND-ready"
```

### If the installer reports React

Proceed with the staged directory. The installer writes the React mount, a typed entry and the JavaScript bundle. The host compiles them together. If the scaffold has a different entry or no matching SDK hooks, inspect that stack’s generated documentation before adapting the installer.

## 4. Verify the actual draft

```sh
gcx --context "$CONTEXT" pages drafts snapshot --dir "$DRAFT" --width 1440 --name wide --output-dir ../flight-checks
if [ "$KIND" = guide ]
then
  gcx --context "$CONTEXT" pages drafts snapshot --dir "$DRAFT" --width 390 --click "#play" --scroll-to "#launch" --name phone --output-dir ../flight-checks
else
  gcx --context "$CONTEXT" pages drafts snapshot --dir "$DRAFT" --width 390 --scroll-to "#launch" --name phone --output-dir ../flight-checks
fi
```

Inspect both images. Then use an interactive signed-in tab. Try lane changes, pause, resume, finish and reset. On the guide, check the walkthrough and change the ship’s color. Ask for a new course, check the arrows and accept it. With no Assistant access, the original course should still work. A successful build alone cannot verify this.

## 5. Publish deliberately

Only after you have checked the target, default audience and exact draft, publish the last successful build.

```sh
gcx --context "$CONTEXT" pages drafts publish --dir "${DRAFT:?Set DRAFT}" --unlisted
```

Open the resulting viewer address and check the sharing settings. Unlisted affects discovery. Restrict access separately. Test a flight from the viewer, and record its version and source commit privately.

## Update an existing Page

Pull the current published ID into a new folder with `gcx --context "$CONTEXT" pages drafts pull "$PAGE_ID" --dir ../flight-edit`. Compare that copy with the previous release before editing. For a streaming project replace only `src/App.js` and `src/App.css` with the matching files from `dist/game` or `dist/guide`. For React the bundle destination is `src/game.js` and the stylesheet is `src/App.css`. Preserve the project identity, provider mount and unrelated edits. Push, run the applicable ready step, verify again and publish only the reviewed revision.

Keep the original source commit. To roll back, rebuild that checkout and follow the same update steps. A fresh-draft installer deliberately refuses to replace an existing game.
