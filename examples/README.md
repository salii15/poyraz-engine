# Example library

[Get started](../README.md#quick-start) · [Make your first game](../docs/first-game.md) · [Submit an example](../docs/share-a-game.md)

Each row links to **two files**. Open the `.poyproj` with the folder button in [Studio](http://localhost:5173/?lang=en). Open the `.poygame` with **Open game package** in [Arcade](http://localhost:5173/?player&lang=en). The local links require `pnpm dev`.

Use the files from your clone, or choose **Download raw file** on GitHub. Some projects display a Turkish title even when the interface is in English. Both names appear below.

| Pine Pass · Studio | Pine Pass · Arcade with touch emulation |
|:---:|:---:|
| ![The mountain trail and terrain settings in Studio](../docs/assets/pine-studio.jpg) | ![The exported level with the explorer on the same forest trail](../docs/assets/pine-touch.jpg) |

| Game and saved title | Studio | Arcade | What to try |
|---|---|---|---|
| **Crystal Valley** · Kristal Vadisi | [Edit](Crystal-Valley.poyproj) | [Play](Crystal-Valley.poygame) | Change the five-point gate to two points in the [first game guide](../docs/first-game.md). |
| **Canyon Run** · Kanyon Koşusu | [Edit](Canyon-Run.poyproj) | [Play](Canyon-Run.poygame) | Try a three-point desert course at sunset. |
| **Snowy Peaks** · Karlı Zirveler | [Edit](Snowy-Peaks.poyproj) | [Play](Snowy-Peaks.poygame) | Compare the snow palette and four-point objective. |
| **Jump Valley** · Sıçrama Vadisi | [Edit](Jump-Valley.poyproj) | [Play](Jump-Valley.poygame) | Inspect the mushroom jump and collectible Blueprint events. |
| **Steel Valley** · Çelik Vadisi | [Edit](Steel-Valley.poyproj) | [Play](Steel-Valley.poygame) | Compare brushed metal, basalt and concrete surfaces. |
| **Pine Pass** · Çam Geçidi | [Edit](Pine-Pass.poyproj) | [Play](Pine-Pass.poygame) | Follow a forest trail to three crystals and the gate. |
| **Rock Valley** · Kaya Vadisi | [Edit](Rock-Valley.poyproj) | [Play](Rock-Valley.poygame) | Trace the road, river, lake and cave entrance trigger. |
| **North Ridge** · Kuzey Sırtı | [Edit](North-Ridge.poyproj) | [Play](North-Ridge.poygame) | Explore a start menu, inventory and health display. |
| **Mountain Drive** · Dağ Sürüşü | [Edit](Mountain-Drive.poyproj) | [Play](Mountain-Drive.poygame) | Drive a truck through mountain checkpoints. |
| **Flight School** · Uçuş Okulu | [Edit](Flight-School.poyproj) | [Play](Flight-School.poygame) | Inspect the runway and plane configuration. |
| **Open Sea** · Açık Deniz | [Edit](Open-Sea.poyproj) | [Play](Open-Sea.poygame) | Steer a boat through open water. |
| **Lighthouse Strait** · Fener Boğazı | [Edit](Lighthouse-Strait.poyproj) | [Play](Lighthouse-Strait.poygame) | Read the gauges while piloting a ship through a channel. |
| **Coastal Drill** · Kıyı Tatbikatı | [Edit](Coastal-Drill.poyproj) | [Play](Coastal-Drill.poygame) | Switch between walking and driving on the coast. |
| **Cinematic Coast** · Sinematik Kıyı | [Edit](Cinematic-Coast.poyproj) | [Play](Cinematic-Coast.poygame) | Compare lighting and reflections with Coastal Drill. |
| **Poyraz 07** · Poyraz 07 | [Edit](Poyraz-07.poyproj) | [Play](Poyraz-07.poygame) | Explore the flight deck, launch and landing practice. |

**Other assets.** [Scout.glb](Scout.glb) and [Scout.fbx](Scout.fbx) are models for the [character workflow](../docs/characters.md). [Spatial XR Lab](http://localhost:5173/?xr) is a [built-in preset](../packages/runtime/src/presets.ts).

## Check every pair

```sh
node --experimental-strip-types --test tests/examples.test.ts
```

The [test](../tests/examples.test.ts) discovers all pairs at the top level of this directory. It opens the source, exports a fresh game and compares the decoded levels against the checked-in games. Rendering and controls need a separate [playtest](../docs/platforms.md).
