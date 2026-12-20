# Make a two-point treasure hunt

[Overview](../README.md) · [Türkçe](i18n/README.tr.md) · [Sample library](../examples/README.md)

In **Crystal Valley**, a little explorer collects points and returns to the purple gate. The original target is five. Make a shorter version that a friend can finish after two points. No code, account or API key is required.

## 1. Open the source

Follow the [quick start](../README.md#quick-start) and leave `pnpm dev` running. Open [Studio in English](http://localhost:5173/?lang=en). If Vite picked a different port, use its address throughout this guide.

Choose the folder icon **Open project** and select [`examples/Crystal-Valley.poyproj`](../examples/Crystal-Valley.poyproj) from your checkout. Confirm **Open Project**. The example files retain their original Turkish names. The project title is **Kristal Vadisi**. Save any valuable work to a file before switching projects.

![Studio with the island, explorer, purple gate and crystals visible](assets/crystal-studio.jpg)

## 2. Change one rule

In the right inspector, select **World & XR**. Scroll to **Game Settings**, set **Target score** to `2` and press Enter. Select **Play**. Move with **W A S D**, hold **Shift** to sprint and press **Space** to jump. Collect two points and reach the gate. Use **Exit game** to return to editing.

![World and XR inspector with Target score set to 2 at the lower right](assets/score-editor.jpg)

## 3. Keep two files

| Studio action | Output | Give it to |
|---|---|---|
| **Save** | `.poyproj`, the editable project | Yourself or a collaborator |
| **Export → Download Package** | `.poygame`, the playable level | Someone who wants to play |

Choose a separate folder for your version so you keep the originals. The download name follows the project title. To give it a new name, open the title menu, select **Rename project**, type a name and select **Apply**.

Export checks the level and removes editor-only data such as hidden objects and prefab links. Keep your source file. The game package cannot restore your editing history or library.

## 4. Test the file you will send

Open [Arcade](http://localhost:5173/?player&lang=en) and select **Open game package**. Choose your new `.poygame`. The top left should read **0 / 2**. On touch screens, drag the stick to move and tap **Jump**.

![Exported level in a touch-emulated browser with the score showing 0 of 2](assets/score-touch.jpg)

Exit, refresh Arcade and select the title from the installed list. The library stores packages in this browser using IndexedDB. Clearing site data can remove them. Keep a copy outside the browser.

To play on a second device, send the game file and open Arcade on that device using a trusted HTTPS deployment or a local checkout on that computer. A `localhost` link points to the device opening it. [See testing instructions](platforms.md).

## If something looks wrong

- **Still says 0 / 5** — Open the newly downloaded package. The original and the edit can have the same display name.
- **An import fails** — Studio takes `.poyproj` and Arcade takes `.poygame`. On GitHub, download the raw file instead of saving the file viewer page.
- **Export is blocked** — For this level, keep the explorer, finish gate and enough collectible points visible. Check [the export rules](../packages/runtime/src/format.ts).
- **No package after a refresh** — Browser storage can be unavailable, full or cleared. Reopen your downloaded file and record the browser and storage mode in a [device report](https://github.com/salii15/poyraz-engine/issues/new?template=device_report.yml).

The [browser test for this guide](../tests/first-game.spec.ts) checks the edit, both downloads, a touch action and a relaunch. Next, try [sharing a game with the community](share-a-game.md).
