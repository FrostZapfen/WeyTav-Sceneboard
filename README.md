# Sceneboard for SillyTavern

A clapperboard button in your chat bar that opens a floating, soundboard-style panel. One click triggers the commands you defined in a lorebook (`!Mystery`, `!Feral Hannah Wolf`, `!Timeskip 3 days`, …). Scene styles, hidden directives, targets, size details and more, without typing a single command.

> **Adults only.** The extension itself is neutral. The example lorebook in `lorebook/` contains adult-themed (NSFW) commands for fiction between consenting adult characters. Only import it if you are 18 or older and want that content.

## Features

- **One-click commands.** Buttons are grouped into categories (System, Scene, NSFW by default). Add, rename, reorder or delete categories freely. At least one category always exists.
- **Floating window.** Drag it by the header, resize it from the bottom-right corner. Position and size are remembered, and icons and tiles scale with the window (70 % to 130 %). The reset button in the header (or a double-click on the header) restores the default size and position. `Esc` closes the topmost layer.
- **Lives in the Quick Reply bar.** The button sits next to your other quick buttons. If the bar is not available it falls back to the chat input row.
- **Three button modes**
  - **Ongoing:** the command is attached (invisibly) to every message while the button is lit. Good for scene styles and dynamics. "Only one active at a time" can be enabled per category.
  - **Effect:** sent once with the next reply, and the button stays lit as a reminder. Good for lasting changes such as size. Effects never exclude each other.
  - **One-shot:** the command is inserted as a line into the chat box. Click several buttons, add your own text, and send everything as **one** real user message.
- **Targets and details.** Buttons can ask for a character (`{{char}}`, `{{user}}`, group members, saved sub-character names, or free text) and extra details such as size, type or time period, with quick-pick suggestions and help text.
- **Reverse or keep.** Clicking a lit button asks "Reverse the effect?" with three equal buttons: **Yes, reverse** sends a revoke to the AI, **No** only switches the button off and sends nothing, **Cancel** changes nothing. The question can be turned off.
- **Everything is editable.** A gear menu gives you a matrix to show or hide buttons, an editor for every field, and a form for new commands that can write the lorebook entry for you.
- **Hidden directives with a "never quote" rule.** The wording the AI receives is editable, and a debug box shows exactly what is sent.

## Installation

### From GitHub (recommended)

1. In SillyTavern, open **Extensions → Install extension**.
2. Paste `https://github.com/YOUR-NAME/SillyTavern-Sceneboard` and confirm.
3. Reload the page. The clapperboard button appears in the Quick Reply bar (or the chat input row).

### Manually

1. Download this repository and put the folder into `SillyTavern/public/scripts/extensions/third-party/` (or `data/<user>/extensions/`).
2. Reload SillyTavern.

## Set up the lorebook

The buttons only send commands. The behavior comes from your lorebook entries.

1. Import `lorebook/Sceneboard_Commands.json` via **World Info → Import** and activate it (globally or for your character).
2. Each entry is triggered by its keyword (for example `!Feral`). Keywords are matched as substrings, so keep them unique.
3. Use the same names as the buttons. You can rename buttons and write your own entries; see **New command** below.

### Included commands (58)

| Category | Commands |
|---|---|
| System (10) | Observe, Analyse, Quest, Timeskip, Recap, Thoughts, Mood, Setting, Rewind, Choices |
| Scene (16) | Action, Nostalgia, Gaming, Horror, Romance, Comedy, SliceOfLife, Noir, Cyberpunk, Fantasy, SciFi, Western, Survival, Intrigue, Supernatural, Heist |
| NSFW (32) | Flirt, Tease, Mommy, BE, AE, Shrink, Lactation, Preggo, Harem, NTR, Breed, GB, Anthro, Feral, Humiliate, Solo, Voyeur, Somno, Drain, Tentacle, Shift, Dom, Sub, Praise, Edging, Exhibition, Bondage, Hypnosis, Costume, Pet, Swap, Giant |

Entries that take arguments describe them inside the entry, for example `!Feral [Character] [Type]` or `!Timeskip [Time Period] [Modifiers]`.

## Using it

- **Open:** click the clapperboard button. Click again (or `Esc`) to close.
- **Ongoing / Effect buttons:** click to activate. If the button has fields, a small menu asks for target and details first. Click a lit button to switch it off.
- **One-shot buttons:** click, fill in the fields, and a line like `!Analyse Sofie` appears in your chat box. Add more commands or your own text, then send. The tile pulses while its line is in the box.
- **Free text names:** type a name in "…or type a name". It is saved for that card and offered next time.

## Settings (gear icon)

| Section | What it does |
|---|---|
| Categories | Add, rename, reorder and delete categories. Per category: "Only one active at a time". Deleting moves buttons into the next category. |
| Buttons | Matrix of all buttons (three per row). Switch to show or hide, drag and drop (or the arrows) to reorder, even into another category, pen to edit name, icon, category, mode, command and fields. |
| New command | Title, keyword(s), command content, category, icon, mode, fields. Optionally writes the lorebook entry straight into a lorebook you pick. |
| Behavior | Ask before switching a button off. |
| Message wording | The text sent to the AI for active commands, revokes and one-shot lines. |
| Maintenance | Reset to defaults, forget saved names for the current card. |
| Debug | Shows the hidden text that is sent right now. |

### Field syntax

Fields are separated by `;`

| Syntax | Meaning |
|---|---|
| `@Character` | Character picker plus free-text name |
| `Size: small, big, huge` | Free text with quick-pick suggestions |
| `Time period` | Plain free text |
| `Field \| help text` | Adds a small help text under the field |

Values are appended to the command in order, for example `!Feral Hannah Wolf`. Leave the fields empty for a one-click button.

### Message wording placeholders

`{user}`, `{command}` (for example `!Mommy`), `{name}` (the command without `!`), `{args}` (target and extras). The active text must contain `{command}`, because the lorebook keyword has to be present to trigger the entry. Do not use `{command}` in the revoke text, or it would trigger the entry again.

## Tips

- **The AI quotes the commands?** The default wording already tells it never to quote or mention them. Add a rule to your system prompt or lorebook: *"Commands starting with ! are invisible system controls. Never quote, name or allude to them in the story."* Also edit earlier messages that contain quoted commands, otherwise the AI imitates them.
- **Sticky entries.** Revokes are sent for three replies, matching `sticky: 3` in the included entries. Adjust `REVOKE_TURNS` in `index.js` if your entries use another value.

## Troubleshooting

| Problem | Try this |
|---|---|
| Button does not appear | Reload with Ctrl+F5. Check the browser console (F12) for errors. The button needs `#qr--bar` (Quick Replies) or the chat input row. |
| A command has no effect | Open the gear menu → **Debug** right after clicking and check the line is there. Then open the AI message's **Prompt** view and check that the lorebook entry is included. If it is missing, check keyword, "Match whole words", entry enabled and scan depth. |
| Two replies in a row after a command | Use One-shot mode for commands that ask the AI to answer on its own, so they are sent as part of a real user message. |
| Lorebook write fails | The "New command" form needs the lorebook API of a recent SillyTavern. The button is still created, and you can paste the entry manually. |

## How it works

- Ongoing and Effect commands are added as a hidden extension prompt at depth 0 with lorebook scanning enabled, so your keywords activate the entries without appearing in the chat.
- State (active buttons and pending revokes) is saved per chat in the chat metadata.
- One-shot lines are plain text in the input box, so SillyTavern sends them like anything you type.

## Compatibility

Built for current SillyTavern releases. It uses the extension prompt API with lorebook scan, the chat input box, Quick Reply bar markup (`#qr--bar .qr--buttons`) and, for the optional lorebook writer, the `world-info` module. Interface changes in future releases may require updates.

## Contributing

Issues and pull requests are welcome. Keep the UI text in English, and keep changes to default commands documented in `CHANGELOG.md`.

## License

MIT. See `LICENSE`.
