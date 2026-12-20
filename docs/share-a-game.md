# Share a Poyraz game

[Example library](../examples/README.md) · [Contributing](../CONTRIBUTING.md) · [Future community library](creator-platform.md)

**To let someone play**, send a `.poygame` and tell them where to open Arcade. **To let them edit**, also include the `.poyproj`, your credits and the terms for reuse. A project in your browser library stays on that browser. A file export does not publish it.

## Contribute a playable example on GitHub

1. Fork the repository and choose one mechanic worth teaching. A different finish rule, an accessible control layout or a small terrain example makes a useful starting point.
2. Keep a local backup. In Studio use **Save**, then **Export → Download Package** for the same version. Check the package in a fresh Arcade session. Record the controls and a way to tell when the player has won.
3. Place both files in [examples](../examples/) with matching names, for example `Tide-Pool.poyproj` and `Tide-Pool.poygame`. Add a row to the [library](../examples/README.md) including the saved title. A small screenshot with descriptive text helps reviewers.
4. List the author, source and license of each third-party model, sound, texture or font. Include any required notices. Share only material you may redistribute, including in editable form. Remove private data, keys and unrelated assets before saving.
5. Run `node --experimental-strip-types --test tests/examples.test.ts`. If the comparison fails, reopen the exact project and export its package again. Complete the [contributor checks](../CONTRIBUTING.md) and open a pull request.

The [format implementation](../packages/runtime/src/format.ts) limits each package to 24 MiB. Keep examples small enough for other people to test on phones. A complex asset pack can make a simple mechanic harder to review.

## What to include in the pull request

```text
Title and in-game name
What this example teaches
How to start, control and finish it
Studio project and Arcade package paths
Devices, browsers, inputs and results (mark emulation)
Credits, licenses, source links and any AI assistance
Known issues or untested targets
```

For example, a Crystal Valley variant could teach a two-point gate. The reviewer opens the game, checks **0 / 2**, collects two points and walks through the purple gate. Include how a touch player can repeat the same steps.

If you only want to report a device result, use the [device form](https://github.com/salii15/poyraz-engine/issues/new?template=device_report.yml) without uploading a project. For security-sensitive issues, use [private reporting](../SECURITY.md).
