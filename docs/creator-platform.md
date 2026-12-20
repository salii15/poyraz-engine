# Design proposal · From an idea to a shared game

[Open roadmap](../ROADMAP.md) · [Current sharing guide](share-a-game.md) · [Discuss a use case](https://github.com/salii15/poyraz-engine/issues/new?template=feature_request.yml)

Studio edits project files and Arcade plays packages locally. This proposal describes a first experiment using those tools. The AI assistant, public game feed, account sync and publishing service are planned features.

## One game, three people

**Creator.** “Make a treasure hunt on a small island. Put two crystals near the path and a purple gate at the far end. It should work with touch.”

**Player.** Open a link on a phone, see the controls, collect both crystals and pass through the gate. Switch to a desktop and play the same version with a keyboard.

**Remixer.** If the author has shared editable source under a suitable license, open a copy in Studio. Move the gate, add a timer and publish a new version that links back to the original.

## The first prototype

Start from [Crystal Valley](../examples/Crystal-Valley.poyproj) and a small set of allowed edits. A model could suggest a score target, collectible positions and a finish rule. Studio would show the proposed changes as ordinary editable scene data. The first prototype needs no generated code.

| Step | Proposed behavior | Acceptance check |
|---|---|---|
| Describe | Choose an existing template or opt into an assistant. Show which project data would be sent to a provider. | Declining assistance leaves manual editing available. |
| Review | Preview a list of edits and a playable copy. Review asset sources and usage permissions. | Rejecting the draft leaves the original project unchanged. |
| Validate | Pass edited data through [the project schema and export checks](../packages/runtime/src/format.ts). Refuse unknown operations and keep provider credentials out of files. | Invalid objects or an impossible score produce a useful error before saving. |
| Playtest | Try keyboard and touch controls, optional XR and reduced graphics settings. | Exported rules and score match the preview on a second device. |
| Share | Offer a private file export or an explicit publication action with author, credits, version, controls and license. | Nothing becomes public until the creator chooses to publish. |
| Remix | Link to an editable version only when the author provides it with permission to reuse it. | A fork keeps the source version, credits and license, and never changes the upstream project. |

## Before opening a public library

- Give each playable version an address. Make the latest version, prior versions and withdrawal state clear.
- Separate play access from permission to redistribute source or assets. Show attribution and any AI assistance the author discloses.
- Review uploads and enforce limits before listing them. Include reporting, moderation, unlisting and an appeal path.
- Keep downloaded projects usable without an account. Make sync optional and keep conflicting saves recoverable.
- Test language selection, keyboard navigation, accessible controls and touch layouts before treating a new platform as supported.

**Useful contributions now** include small [licensed sample games](share-a-game.md), examples of proposed edits with expected outcomes, [device reports](platforms.md) and feedback on how a remix should preserve attribution. A good first design question is how a teacher could share a private class project while keeping student names out of public listings.
