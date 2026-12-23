# Changelog

## 1.1.0

- Icons and tiles now scale only up to 130 % (was 220 %).
- New reset button in the Sceneboard header: back to the default size and position.
- The "Reverse the effect?" dialog now has three equally sized buttons in the order Yes, reverse | No | Cancel and a wider layout.
- Buttons can be reordered by drag and drop in the settings matrix, including moving them into another category. The arrows remain as an alternative for touch screens.

## 1.0.0

First public release.

- Floating, movable and resizable Sceneboard panel. Position and size are remembered, and icons scale with the window.
- Button lives in the Quick Reply bar, with a fallback to the chat input row.
- Categories: add, rename, reorder and delete (at least one always exists). Per-category "Only one active at a time".
- Three button modes: Ongoing, Effect and One-shot.
- "Reverse the effect?" question when switching a button off (can be disabled).
- Targets with `{{char}}`, `{{user}}`, group members, saved names and free text. Extra detail fields with quick picks and help texts.
- Gear menu: button matrix, field editor, new-command form that can write a lorebook entry, editable message wording, debug view.
- Example lorebook with 58 commands (10 System, 16 Scene, 32 NSFW).
- Removed the Monster and Transform commands (covered by `!Shift`).
