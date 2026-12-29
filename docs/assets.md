![Game Lab](letterhead.png)

# Make a ship and a flight path

[Home](../README.md) · [Grafana Code and Assistant](assistant.md) · [Build & deploy](deploy.md)

A browser can draw a detailed scene without starting a game engine. In this example the browser needs just a solid-color ship, two finish colors and a list of gate positions. Three.js builds the canyon, sunset, rings, lighting and stars at runtime.

## Shape the ship

### Option A · Rebuild Kestrel from scratch

Install Blender with the glTF exporter. The sample was built with Blender 5.2. Run the following in the repository root. It starts an empty background scene and **replaces `assets/kestrel.glb`**. Preserve your own model before running it.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/ship.py
npm test && npm run build
```

[ship.py](../tools/ship.py) builds rings of vertices around the long axis. It stitches adjacent rings into faces and gives the engine slots a separate material. In the two mirrored wings, change the outer X of `Swept delta` from `2.05` to `2.30`. Export again and compare the silhouettes in **Asset studio**. Change both the shader’s Base Color and the viewport color if the model exports gray.

### Option B · Design a new asset with Aura

1. Install a matching [Aura plugin](https://www.tryaura.dev/documentation/) for your editor and open a scratch project. Choose Agent mode. Check the cost and sharing terms for your generation tools before submitting.
2. Ask for a concept image first. Pick a rear view that reads at the size of a thumbnail. Use [Aura’s art tools](https://www.tryaura.dev/documentation/art-tooling/) to make a model from that reference.
3. Inspect it in Unreal or Blender from behind and above. Keep the two brightest engine surfaces separate from the hull. Check scale against a gate. Simplify the silhouette before spending time on fine detail.
4. Use [glTF export](https://dev.epicgames.com/documentation/unreal-engine/gltf-file-format-support-in-unreal-engine) to save an uncompressed, self-contained GLB. For a textured output, open it in Blender and assign simple solid base colors to the important faces. Remove texture inputs and unused images. Replace `assets/kestrel.glb` and repeat the build.

**A brief to paste into the art tool**

> Design an original twin-engine courier for a third-person canyon race. Give it swept fins, a cream nose, a burnt orange hull and two exposed blue thrusters. Keep the cockpit readable at 100 pixels wide. Show rear and three-quarter views on a neutral background. Exclude logos, labels, people and scenery. Wait for my choice before modeling.

**A second prompt after choosing a view**

> Model this silhouette with solid material groups and fewer than 2,000 triangles. Keep the nose along negative Z in the exported glTF with Y up. Name the tintable hull material paint and the thruster material ion. Export the ship alone, with no textures, animation, cameras or lights.

Review the exported mesh. Check topology and redistribution rights separately. Keep licensed source packs, textures and editor plugins outside a public repository.

### What the packer accepts

| Property | Expected input |
| --- | --- |
| File | GLB 2, at most 12 MB, internal buffer only |
| Geometry | 1–12,000 triangles total, finite coordinates, no compression, skins, animation or morph targets |
| Materials | 1–32 resulting groups. Use at least two contrasting finishes for the included tests |
| Slots | `paint` takes the hull color. `ion` takes the engine color. `ember` glows orange. Other slots use their base color |
| Orientation | glTF Y up, nose toward −Z. The packer centers the bounding box and sets width to 4.3 units |

[pack.mjs](../tools/pack.mjs) uses [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) during the build, applies each node’s world transform and groups vertices by material. The runtime reconstructs triangle geometry and calculates flat normals. If you move the engine sockets, adjust the two exhaust positions in [world.js](../src/world.js) too.

A rigged character needs a different loader that preserves bones, skin weights, textures and clips. Keep the static ship packer for props. For a character, verify the host supports the required loader, use an animation mixer, blend idle and run from measured speed, and dispose of textures and animation actions when the scene closes.

## Place the gates

Use Unreal Engine 5.9 with Python Editor Script Plugin and Editor Scripting Utilities. The blank [GameLab project](../unreal/GameLab.uproject) enables those plugins. The included course works without UE.

1. Open the project, create a blank level and place **Target Point** actors. Create at least four.
2. Start at X = 1600, Y = 0, Z = 200 cm. Duplicate the first point and add 1800 to X per gate. Set Y to −400, 0 or 400. Keep Z at 200. Select just the points.
3. In the File menu choose **Execute Python Script** and select [course.py](../unreal/course.py). The exporter sorts by X, validates spacing and writes only coordinates to `assets/course.json`. Empty selection restores the sample. Save your level locally if you want to keep editing it.
4. Run `npm test && npm run build` and refresh. A marker at Y = −400 should produce a left arrow. Try the route on a narrow screen as well as desktop.

To rebuild the supplied 12-gate layout without opening a window, set `UE` to the absolute path of your **UnrealEditor-Cmd** executable. Run from the repository root. This replaces `assets/course.json`.

```sh
"$UE" "$PWD/unreal/GameLab.uproject" -run=pythonscript -script="$PWD/unreal/course.py" -unattended -nullrhi -nop4
```

If an optional Aura installation fails to load, add `-DisablePlugins=Aura` for this one export. Only Unreal’s Python support is used here. See Epic’s [editor Python guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-the-unreal-editor-using-python).

The course accepts 4–32 markers and 1200–3600 cm between consecutive gates, measured from X = 0. At 10 m/s that gives 1.2–3.6 seconds per turn. For a beginner route, keep the first gate centered and insert a center gate between opposite turns.

## Serve larger art separately

The default build embeds the 668-triangle ship. A larger asset can be loaded separately so a small change to the game does not upload the model again.

1. Build once. Find the **Mesh** line. The JSON file name is its full SHA-256 digest.
2. Inspect that one file. If it is yours to share, publish only the mesh on an HTTPS host that permits browser reads. A public GitHub assets repository can use a raw file URL pinned to a commit. Use a public or approved CDN for higher traffic.
3. Confirm the host is permitted by the target Page’s network policy and supports CORS. Use the final file URL, without query parameters, redirects, sign-in or access keys.
4. Set `GAME_SHIP_URL` for the Page build. Replace all four shell variables with your own values.

```sh
GAME_SHIP_URL="https://raw.githubusercontent.com/$OWNER/$ASSET_REPO/$COMMIT/$DIGEST.json" npm run build
```

The Page compares size and digest before drawing. The two local HTML previews always bundle the mesh. Test the actual Page in a signed-in tab. A visible error means you should check the URL, network policy and hash. Rebuild without the variable to return to embedded art.
