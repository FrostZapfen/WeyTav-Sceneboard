import { extension_settings, getContext } from '../../../extensions.js';
import {
    saveSettingsDebounced,
    setExtensionPrompt,
    extension_prompt_types,
    extension_prompt_roles,
    eventSource,
    event_types,
} from '../../../../script.js';

const MODULE = 'scene_soundboard';
const PROMPT_KEY = 'scene_soundboard_state';
const SETTINGS_VERSION = 3;
const REVOKE_TURNS = 3; // Number of AI replies a revoke is attached to (matches "sticky 3" in the lorebook entries)

const DEFAULT_CATEGORIES = [
    { id: 'system', name: 'System', exclusive: true },
    { id: 'scene', name: 'Scene', exclusive: true },
    { id: 'nsfw', name: 'NSFW', exclusive: true },
];

// name, icon, category, mode, fields, [command]  (only give the command if it differs from the name)
// mode:   toggle = ongoing, sent with every message | effect = sent once, stays lit | once = line in the chat box
// fields: "@Label" = character picker (plus free text), "Label: a, b" = free text with suggestions,
//         "Label" = free text, "| text" behind a field = help text. Fields are separated by ;
const DEFAULTS = [
    ['Observe', 'fa-camera', 'system', 'once', '@Target | Pick a character or type a name (what should be observed?)'],
    ['Analyse', 'fa-chart-line', 'system', 'once', '@Target | Pick a character or type a name'],
    ['Quest', 'fa-scroll', 'system', 'once', ''],
    ['Timeskip', 'fa-forward', 'system', 'once', 'Time period: 2 hours, 3 days, 2 months; Modifiers | What should the timeskip focus on? Anything specific you want to happen? (optional)'],
    ['Recap', 'fa-clock-rotate-left', 'system', 'once', ''],
    ['Thoughts', 'fa-comment-dots', 'system', 'once', '@Character | Whose inner thoughts?'],
    ['Mood', 'fa-cloud-sun', 'system', 'once', ''],
    ['Setting', 'fa-map-location-dot', 'system', 'once', ''],
    ['Rewind', 'fa-backward', 'system', 'once', 'Direction | Optional: how should it go differently?'],
    ['Choices', 'fa-code-branch', 'system', 'once', ''],
    ['Action', 'fa-person-running', 'scene', 'toggle', ''],
    ['Nostalgia', 'fa-hourglass-half', 'scene', 'toggle', ''],
    ['Gaming', 'fa-gamepad', 'scene', 'toggle', ''],
    ['Horror', 'fa-ghost', 'scene', 'toggle', ''],
    ['Romance', 'fa-heart-pulse', 'scene', 'toggle', ''],
    ['Comedy', 'fa-face-laugh-beam', 'scene', 'toggle', ''],
    ['Slice of Life', 'fa-mug-hot', 'scene', 'toggle', '', '!SliceOfLife'],
    ['Noir', 'fa-magnifying-glass', 'scene', 'toggle', ''],
    ['Cyberpunk', 'fa-microchip', 'scene', 'toggle', ''],
    ['Fantasy', 'fa-dragon', 'scene', 'toggle', ''],
    ['Sci-Fi', 'fa-rocket', 'scene', 'toggle', '', '!SciFi'],
    ['Western', 'fa-hat-cowboy', 'scene', 'toggle', ''],
    ['Survival', 'fa-campground', 'scene', 'toggle', ''],
    ['Intrigue', 'fa-chess', 'scene', 'toggle', ''],
    ['Supernatural', 'fa-moon', 'scene', 'toggle', ''],
    ['Heist', 'fa-mask', 'scene', 'toggle', ''],
    ['Flirt', 'fa-heart', 'nsfw', 'toggle', '@Character'],
    ['Tease', 'fa-fire', 'nsfw', 'toggle', '@Character'],
    ['Mommy', 'fa-hand-holding-heart', 'nsfw', 'toggle', '@Character'],
    ['BE', 'fa-expand', 'nsfw', 'effect', '@Character; Size: slightly bigger, much bigger, huge, absurd | Optional: how big? Pick one or type your own, e.g. watermelon-sized'],
    ['AE', 'fa-arrows-left-right', 'nsfw', 'effect', '@Character; Size: slightly bigger, much bigger, huge, absurd | Optional: how big? Pick one or type your own'],
    ['Shrink', 'fa-compress', 'nsfw', 'effect', '@Character; Size: half size, small, doll size | Optional: how small? (between half size and doll size)'],
    ['Lactation', 'fa-droplet', 'nsfw', 'effect', '@Character; Amount: light, moderate, heavy | Optional: how much milk?'],
    ['Preggo', 'fa-baby', 'nsfw', 'effect', '@Character; Stage: early, mid, late, full-term | Optional: how far along?; Offspring: single, twins, triplets, 2-4 babies, 3-6 babies, 5-10 babies, litter | Optional: how many? Pick one or type your own range'],
    ['Harem', 'fa-people-group', 'nsfw', 'toggle', 'Characters | Separate multiple names with spaces. If a name contains a space, put it in quotes, e.g. Sofie "Anna Marie" Karmen'],
    ['NTR', 'fa-heart-crack', 'nsfw', 'toggle', '@Character'],
    ['Breed', 'fa-seedling', 'nsfw', 'toggle', '@Character'],
    ['GB', 'fa-venus-mars', 'nsfw', 'toggle', '@Character'],
    ['Anthro', 'fa-paw', 'nsfw', 'toggle', '@Character'],
    ['Feral', 'fa-dog', 'nsfw', 'toggle', '@Character; Type: Wolf, Cat, Lion, Tiger, Shark'],
    ['Humiliate', 'fa-face-grin-wink', 'nsfw', 'toggle', '@Character'],
    ['Solo', 'fa-hand', 'nsfw', 'toggle', '@Character'],
    ['Voyeur', 'fa-eye', 'nsfw', 'toggle', '@Watcher; @Watched'],
    ['Somno', 'fa-bed', 'nsfw', 'toggle', '@Character'],
    ['Drain', 'fa-battery-quarter', 'nsfw', 'toggle', '@Target; Attribute: breasts, ass, height; @Receiver'],
    ['Tentacle', 'fa-water', 'nsfw', 'toggle', '@Character'],
    ['Shift', 'fa-wand-magic-sparkles', 'nsfw', 'effect', '@Character; Race; Mode: Partial, Full'],
    ['Dom', 'fa-crown', 'nsfw', 'toggle', '@Character'],
    ['Sub', 'fa-person-praying', 'nsfw', 'toggle', '@Character'],
    ['Praise', 'fa-star', 'nsfw', 'toggle', '@Character'],
    ['Edging', 'fa-hourglass-start', 'nsfw', 'toggle', '@Character'],
    ['Exhibition', 'fa-sun', 'nsfw', 'toggle', '@Character; Where: balcony, beach, party, office, elevator | Optional: where is it happening?'],
    ['Bondage', 'fa-link', 'nsfw', 'toggle', '@Character; Style: ropes, cuffs, silk ribbons | Optional: what kind of restraints?'],
    ['Hypnosis', 'fa-bullseye', 'nsfw', 'toggle', '@Character; Style: soft voice, pendulum, counting down | Optional: how is the trance guided?'],
    ['Costume', 'fa-shirt', 'nsfw', 'toggle', '@Character; Outfit: maid, nurse, uniform, cosplay | Optional: which outfit?'],
    ['Pet', 'fa-bone', 'nsfw', 'toggle', '@Character; Animal: cat, dog, bunny, fox | Optional: which pet persona?'],
    ['Swap', 'fa-right-left', 'nsfw', 'effect', '@Character; @With'],
    ['Giant', 'fa-up-right-and-down-left-from-center', 'nsfw', 'effect', '@Character; Size: taller than everyone, towering, giant, colossal | Optional: how big? Pick one or type your own'],
];

const DEFAULTS_REV = 4; // bump when default fields change or new default buttons are added
const UPGRADE_IDS = ['be', 'ae', 'shrink', 'preggo', 'lactation'];
const EFFECT_IDS = ['be', 'ae', 'shrink', 'lactation', 'preggo', 'swap', 'shift', 'giant'];
const REMOVED_IDS = ['monster', 'transform']; // removed in v1.0 (everything is covered by !Shift)

// These buttons get the new default values when migrating from settings version 2
const MIGRATE_IDS = ['observe', 'analyse', 'quest', 'timeskip', 'action', 'nostalgia', 'gaming', 'horror', 'harem'];

// ---------- Helpers ----------

function esc(text) {
    return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function notify(type, message) {
    if (typeof toastr !== 'undefined' && toastr[type]) toastr[type](message, 'Sceneboard');
    else console.log('[Sceneboard]', message);
}

function defaultCategories() {
    return DEFAULT_CATEGORIES.map((c) => ({ ...c }));
}

function defaultButtons() {
    return DEFAULTS.map(([name, icon, category, mode, fields, command]) => ({
        id: String(command || name).replace(/^!/, '').toLowerCase().replace(/\s+/g, ''),
        name,
        icon,
        category,
        mode,
        fields,
        command: command || '!' + name,
        enabled: true,
        custom: false,
    }));
}

function migrate(s) {
    const fresh = defaultButtons();
    const byId = new Map(fresh.map((b) => [b.id, b]));
    const old = Array.isArray(s.buttons) ? s.buttons : [];
    s.categories = defaultCategories();
    s.buttons = old.map((b) => {
        const d = byId.get(b.id);
        const nb = { ...b, enabled: b.enabled !== false, custom: !d, category: b.category || b.section || 'scene' };
        delete nb.section;
        if (d && MIGRATE_IDS.includes(b.id)) {
            nb.fields = d.fields;
            nb.category = d.category;
            nb.mode = d.mode;
        }
        if (!s.categories.some((c) => c.id === nb.category)) nb.category = s.categories[0].id;
        return nb;
    });
    fresh.forEach((d) => {
        if (!s.buttons.some((b) => b.id === d.id)) s.buttons.push(d);
    });
    s.ui = s.ui || null;
    s.names = s.names || {};
    s.version = SETTINGS_VERSION;
    saveSettingsDebounced();
}

// Apply new default fields, but only to buttons the user has not changed
function upgradeDefaults(s) {
    const rev = s.defaultsRev || 1;
    if (rev >= DEFAULTS_REV) return;
    const freshList = defaultButtons();
    const fresh = new Map(freshList.map((b) => [b.id, b]));
    if (rev < 2) {
        for (const id of UPGRADE_IDS) {
            const b = s.buttons.find((x) => x.id === id);
            const d = fresh.get(id);
            if (b && d && !b.custom && String(b.fields).trim() === '@Character') b.fields = d.fields;
        }
    }
    if (rev < 3) {
        // Add new default buttons; custom buttons and user edits stay untouched
        for (const d of freshList) {
            if (!s.buttons.some((b) => b.id === d.id)) s.buttons.push(d);
        }
    }
    if (rev < 4) {
        // Monster and Transform were removed; lasting body changes now use the "Effect" mode
        s.buttons = s.buttons.filter((b) => b.custom || !REMOVED_IDS.includes(b.id));
        for (const id of EFFECT_IDS) {
            const b = s.buttons.find((x) => x.id === id);
            if (b && !b.custom && b.mode === 'toggle') b.mode = 'effect';
        }
    }
    s.defaultsRev = DEFAULTS_REV;
    saveSettingsDebounced();
}

function askOnOff() {
    return getSettings().askOnOff !== false;
}

function getSettings() {
    let s = extension_settings[MODULE];
    if (!s) {
        s = extension_settings[MODULE] = { version: SETTINGS_VERSION, defaultsRev: DEFAULTS_REV, askOnOff: true, categories: defaultCategories(), buttons: defaultButtons(), ui: null, names: {} };
        saveSettingsDebounced();
    } else if (s.version !== SETTINGS_VERSION) {
        migrate(s);
    }
    upgradeDefaults(s);
    return s;
}

function parseFields(spec) {
    return String(spec || '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((raw) => {
            let hint = '';
            let s = raw;
            const bar = raw.indexOf('|');
            if (bar >= 0) {
                hint = raw.slice(bar + 1).trim();
                s = raw.slice(0, bar).trim();
            }
            if (s.startsWith('@')) return { kind: 'character', label: s.slice(1).trim() || 'Character', options: [], hint };
            const i = s.indexOf(':');
            if (i >= 0) {
                return {
                    kind: 'text',
                    label: s.slice(0, i).trim(),
                    options: s.slice(i + 1).split(',').map((o) => o.trim()).filter(Boolean),
                    hint,
                };
            }
            return { kind: 'text', label: s, options: [], hint };
        });
}

// State is stored per chat (survives reloads)
function getState() {
    const meta = getContext().chatMetadata;
    if (!meta) return { active: {}, revokes: [] };
    if (!meta[MODULE]) meta[MODULE] = { active: {}, revokes: [] };
    return meta[MODULE];
}

function saveState() {
    getContext().saveMetadata();
}

function findButton(id) {
    return getSettings().buttons.find((b) => b.id === id);
}

function findCategory(id) {
    return getSettings().categories.find((c) => c.id === id);
}

// Saved names apply to all chats of a card or group
function cardKey() {
    const ctx = getContext();
    if (ctx.groupId) return 'group:' + ctx.groupId;
    const c = ctx.characters?.[ctx.characterId];
    return c ? 'char:' + c.avatar : 'none';
}

function getSavedNames() {
    const s = getSettings();
    s.names = s.names || {};
    return s.names[cardKey()] || [];
}

function saveName(name) {
    const s = getSettings();
    s.names = s.names || {};
    const key = cardKey();
    const list = s.names[key] || [];
    if (!list.includes(name)) {
        s.names[key] = [...list, name];
        saveSettingsDebounced();
    }
}

function getTargets() {
    const ctx = getContext();
    const list = [];
    const add = (name, label) => {
        if (name && !list.some((t) => t.name === name)) list.push({ name, label: label || name });
    };
    if (ctx.groupId) {
        const group = (ctx.groups || []).find((g) => String(g.id) === String(ctx.groupId));
        (group?.members || []).forEach((avatar) => {
            const c = (ctx.characters || []).find((ch) => ch.avatar === avatar);
            if (c) add(c.name);
        });
    } else if (ctx.name2) {
        add(ctx.name2, `${ctx.name2} (char)`);
    }
    if (ctx.name1) add(ctx.name1, `${ctx.name1} (user)`);
    getSavedNames().forEach((n) => add(n, `${n} (saved)`));
    if (!list.length) add('Character');
    return list;
}

function isGenerating() {
    const stop = document.getElementById('mes_stop');
    return !!stop && getComputedStyle(stop).display !== 'none';
}

// ---------- Hidden injection into the prompt ----------

// Wording of the hidden directive (editable in the settings).
// Placeholders: {user}, {command} (e.g. !Mommy), {name} (without !), {args} (target and extras)
const DEFAULT_TEMPLATES = {
    // Line that is inserted into the chat box for one-shot commands (Observe, Analyse, Quest, Timeskip)
    once: '{command} {args}',
    active:
        '[Hidden scene directive sent by {user}. It is not part of the story: never quote, name or allude to it in narration or dialogue, only show its effect. {command} {args}]',
    // Deliberately without {command} (no "!"), so the revoke does not trigger the lorebook entry again
    revoke:
        '[Hidden scene directive sent by {user}, never to be quoted or mentioned: the "{name}" directive ({args}) is hereby revoked and ends immediately.]',
};

function getTemplates() {
    const t = getSettings().templates || {};
    return {
        once: t.once ?? DEFAULT_TEMPLATES.once,
        active: t.active ?? DEFAULT_TEMPLATES.active,
        revoke: t.revoke ?? DEFAULT_TEMPLATES.revoke,
    };
}

function fillTemplate(tpl, vars) {
    return String(tpl)
        .replace(/\{(user|command|name|args)\}/g, (_, k) => vars[k] ?? '')
        .replace(/\(\s*\)/g, '')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/ +\]/g, ']')
        .trim();
}

function buildInjectedText() {
    const state = getState();
    const user = getContext().name1 || 'User';
    const tpl = getTemplates();
    const lines = [];
    for (const [id, entry] of Object.entries(state.active)) {
        const btn = findButton(id);
        if (!btn || btn.mode === 'once') continue; // one-shot commands go out as a real chat line
        if (btn.mode === 'effect' && entry.sent) continue; // effects are only sent once
        lines.push(fillTemplate(tpl.active, { user, command: btn.command, name: String(btn.command).replace(/^!/, ''), args: entry.args ?? '' }));
    }
    for (const rev of state.revokes) {
        lines.push(fillTemplate(tpl.revoke, { user, command: rev.command, name: String(rev.command).replace(/^!/, ''), args: rev.args ?? '' }));
    }
    return lines.join('\n');
}

function applyPrompts() {
    const text = buildInjectedText();
    // depth 0 = very end of the chat; scan = true: the text is included in the lorebook scan (keywords like !Feral trigger entries)
    setExtensionPrompt(PROMPT_KEY, text, extension_prompt_types.IN_CHAT, 0, true, extension_prompt_roles.SYSTEM);
    $('#sb_debug').text(text || '(nothing is being sent right now)');
}

// ---------- Activate / deactivate ----------

function deactivate(id, revoke = true) {
    const state = getState();
    const btn = findButton(id);
    const entry = state.active[id];
    if (!entry) return;
    delete state.active[id];
    if (revoke && btn && btn.mode !== 'once') {
        state.revokes.push({ command: btn.command, args: entry.args || '', left: REVOKE_TURNS });
    }
}

function activate(btn, args) {
    const state = getState();
    const cat = findCategory(btn.category);
    // "Only one active": applies to ongoing buttons only. Effects stay in the story and never exclude each other.
    if (cat && cat.exclusive !== false && btn.mode === 'toggle') {
        for (const id of Object.keys(state.active)) {
            const other = findButton(id);
            if (other && other.id !== btn.id && other.category === btn.category && other.mode === 'toggle') deactivate(id);
        }
    }
    state.revokes = state.revokes.filter((r) => r.command !== btn.command);
    state.active[btn.id] = { args: args || '', sent: false };
}

function refreshAll() {
    saveState();
    applyPrompts();
    renderPanel();
}

// One-shot commands are inserted into the chat box line by line.
// This lets you collect several commands, add your own text and send everything as ONE real user message.
function addToChatBox(line) {
    const box = $('#send_textarea');
    const cur = String(box.val() || '').replace(/\s+$/, '');
    box.val(cur ? cur + '\n' + line : line).trigger('input');
    box.trigger('focus');
}

function removeFromChatBox(line) {
    if (!line) return;
    const box = $('#send_textarea');
    const lines = String(box.val() || '').split('\n');
    const idx = lines.findIndex((l) => l.trim() === line.trim());
    if (idx >= 0) {
        lines.splice(idx, 1);
        box.val(lines.join('\n')).trigger('input');
    }
}

function sendOnce(btn, args) {
    const state = getState();
    const user = getContext().name1 || 'User';
    const line = fillTemplate(getTemplates().once, {
        user,
        command: btn.command,
        name: String(btn.command).replace(/^!/, ''),
        args: args || '',
    });
    const old = state.active[btn.id];
    if (old && old.line) removeFromChatBox(old.line); // the same button with a new target replaces the old line
    state.revokes = state.revokes.filter((r) => r.command !== btn.command);
    state.active[btn.id] = { args: args || '', line }; // pulses while the line is in the chat box
    addToChatBox(line);
    refreshAll();
}

// When the line is removed from the chat box, the tile stops pulsing
function syncPendingWithBox() {
    const state = getState();
    const val = String($('#send_textarea').val() || '');
    let changed = false;
    for (const [id, entry] of Object.entries(state.active)) {
        const b = findButton(id);
        if (b && b.mode === 'once' && entry.line && !val.includes(entry.line.trim())) {
            delete state.active[id];
            changed = true;
        }
    }
    if (changed) refreshAll();
}

function onTileClick(id) {
    const btn = findButton(id);
    if (!btn) return;
    const state = getState();
    if (state.active[id]) {
        if (btn.mode === 'once') {
            removeFromChatBox(state.active[id].line || '');
            delete state.active[id];
            refreshAll();
            return;
        }
        if (askOnOff()) openConfirm(btn);
        else {
            deactivate(id);
            refreshAll();
        }
    } else if (parseFields(btn.fields).length) {
        openSubMenu(btn);
    } else if (btn.mode === 'once') {
        sendOnce(btn, '');
    } else {
        activate(btn, '');
        refreshAll();
    }
}

function clearOnce() {
    const state = getState();
    let changed = false;
    for (const id of Object.keys(state.active)) {
        const b = findButton(id);
        if (b && b.mode === 'once') {
            delete state.active[id];
            changed = true;
        }
    }
    return changed;
}

// After every AI reply: count down the revokes
function onMessageReceived() {
    const state = getState();
    let changed = false;
    // Effects that were part of this generation are done: stop repeating them (the button stays lit)
    for (const [id, entry] of Object.entries(state.active)) {
        const b = findButton(id);
        if (b && b.mode === 'effect' && entry.inFlight) {
            entry.sent = true;
            delete entry.inFlight;
            changed = true;
        }
    }
    if (state.revokes.length) {
        state.revokes.forEach((r) => r.left--);
        state.revokes = state.revokes.filter((r) => r.left > 0);
        changed = true;
    }
    if (changed) refreshAll();
}

// Marks the effects that are included in the generation that is starting right now
function onGenerationStarted() {
    const state = getState();
    for (const [id, entry] of Object.entries(state.active)) {
        const b = findButton(id);
        if (b && b.mode === 'effect' && !entry.sent) entry.inFlight = true;
    }
}

function onGenerationStopped() {
    const state = getState();
    for (const entry of Object.values(state.active)) delete entry.inFlight;
}

// ---------- Confirmation when switching off ----------

function closeConfirm() {
    $('#sb_confirm').addClass('sb-hidden');
}

function openConfirm(btn) {
    const entry = getState().active[btn.id] || {};
    const label = `${btn.command}${entry.args ? ' ' + entry.args : ''}`;
    $('#sb_confirm .sb-body-scroll').html(`
        <h3><i class="fa-solid ${esc(btn.icon)}"></i> ${esc(btn.name)}</h3>
        <p>Switch off <b>${esc(label)}</b>. Reverse the effect?</p>
        <small class="sb-hint"><b>Yes</b> tells the AI to undo or end it. <b>No</b> only switches the button off: the effect stays in the story and nothing is sent to the AI.</small>
        <div class="sb-confirm-buttons">
            <div id="sb_confirm_yes" class="menu_button sb-ok">Yes, reverse</div>
            <div id="sb_confirm_no" class="menu_button">No</div>
            <div id="sb_confirm_cancel" class="menu_button">Cancel</div>
        </div>`);
    $('#sb_confirm').removeClass('sb-hidden');
    $('#sb_confirm_cancel').on('click', closeConfirm);
    $('#sb_confirm_no').on('click', () => {
        closeConfirm();
        deactivate(btn.id, false);
        refreshAll();
    });
    $('#sb_confirm_yes').on('click', () => {
        closeConfirm();
        deactivate(btn.id, true);
        refreshAll();
    });
}

// ---------- UI: the Sceneboard button ----------

let sbBtn = null;

// Puts the button into the Quick Reply bar (next to the other buttons). Falls back to the send form.
function placeButton() {
    if (!sbBtn) return;
    const el = sbBtn[0];
    const qr = document.querySelector('#qr--bar .qr--buttons');
    const form = document.getElementById('leftSendForm');
    if (qr) {
        if (el.parentElement !== qr) {
            sbBtn.removeClass('sb-in-form').addClass('sb-in-qr');
            qr.prepend(el);
        }
    } else if (form) {
        if (el.parentElement !== form) {
            sbBtn.removeClass('sb-in-qr').addClass('sb-in-form');
            form.append(el);
        }
    } else if (!el.isConnected) {
        sbBtn.addClass('sb-in-form');
        $('#send_form').prepend(el);
    }
}

function buildButton() {
    if (sbBtn) return;
    sbBtn = $('<div id="sb_button" class="menu_button interactable" title="Sceneboard" tabindex="0"><i class="fa-solid fa-clapperboard"></i></div>');
    sbBtn.on('click', () => ($('#sb_panel').hasClass('sb-hidden') ? openPanel() : closePanel()));
    placeButton();
    // The Quick Reply bar can be rebuilt at any time, so keep the button in place
    let timer = null;
    const observer = new MutationObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(placeButton, 150);
    });
    observer.observe(document.getElementById('form_sheld') || document.body, { childList: true, subtree: true });
}

// ---------- Floating Sceneboard (movable and resizable) ----------

let geom = { left: 20, top: 20, width: 480, height: 420 };

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function setGeometry(g) {
    geom = { ...geom, ...g };
    geom.width = clamp(geom.width, 260, Math.max(260, window.innerWidth - 8));
    geom.height = clamp(geom.height, 180, Math.max(180, window.innerHeight - 8));
    geom.left = clamp(geom.left, 0, Math.max(0, window.innerWidth - 80));
    geom.top = clamp(geom.top, 0, Math.max(0, window.innerHeight - 50));
    const panel = document.getElementById('sb_panel');
    panel.style.left = geom.left + 'px';
    panel.style.top = geom.top + 'px';
    panel.style.width = geom.width + 'px';
    panel.style.height = geom.height + 'px';
    // Icons, tiles and spacing scale with the window width
    panel.style.setProperty('--sb-scale', clamp(geom.width / 480, 0.7, 1.3).toFixed(3));
}

function applyGeometry() {
    const saved = getSettings().ui;
    if (saved) {
        setGeometry(saved);
        return;
    }
    const form = document.getElementById('send_form');
    const btn = document.getElementById('sb_button');
    const fr = form.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const qrBar = document.getElementById('qr--bar');
    const anchorTop = Math.min(fr.top, qrBar ? qrBar.getBoundingClientRect().top : fr.top);
    const width = Math.min(520, window.innerWidth - 16);
    const height = Math.min(460, Math.max(220, anchorTop - 16));
    setGeometry({
        left: Math.max(8, Math.min(br.left, window.innerWidth - width - 8)),
        top: Math.max(8, anchorTop - height - 6),
        width,
        height,
    });
}

// Back to the default size and position (above the Quick Reply bar)
function resetGeometry() {
    getSettings().ui = null;
    saveSettingsDebounced();
    applyGeometry();
}

function persistGeometry() {
    getSettings().ui = { ...geom };
    saveSettingsDebounced();
}

function openPanel() {
    renderPanel();
    $('#sb_panel').removeClass('sb-hidden');
    applyGeometry();
}

function closePanel() {
    $('#sb_panel').addClass('sb-hidden');
}

function enableDragAndResize() {
    const panel = document.getElementById('sb_panel');
    const head = document.getElementById('sb_head');
    const handle = document.getElementById('sb_resize');

    head.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.sb-icon-btn')) return;
        const dx = e.clientX - geom.left;
        const dy = e.clientY - geom.top;
        head.setPointerCapture(e.pointerId);
        const move = (ev) => setGeometry({ left: ev.clientX - dx, top: ev.clientY - dy });
        const up = () => {
            head.removeEventListener('pointermove', move);
            head.removeEventListener('pointerup', up);
            persistGeometry();
        };
        head.addEventListener('pointermove', move);
        head.addEventListener('pointerup', up);
    });

    handle.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const sx = e.clientX;
        const sy = e.clientY;
        const sw = geom.width;
        const sh = geom.height;
        handle.setPointerCapture(e.pointerId);
        const move = (ev) => setGeometry({ width: sw + ev.clientX - sx, height: sh + ev.clientY - sy });
        const up = () => {
            handle.removeEventListener('pointermove', move);
            handle.removeEventListener('pointerup', up);
            persistGeometry();
        };
        handle.addEventListener('pointermove', move);
        handle.addEventListener('pointerup', up);
    });

    // Double-click on the header: reset position and size
    head.addEventListener('dblclick', (e) => {
        if (e.target.closest('.sb-icon-btn')) return;
        resetGeometry();
    });

    window.addEventListener('resize', () => {
        if (!panel.classList.contains('sb-hidden')) setGeometry({});
    });
}

function renderPanel() {
    const s = getSettings();
    const state = getState();
    let html = '';
    for (const cat of s.categories) {
        const btns = s.buttons.filter((b) => b.category === cat.id && b.enabled !== false);
        if (!btns.length) continue;
        html += `<div class="sb-section-title">${esc(cat.name)}</div><div class="sb-grid">`;
        html += btns
            .map((b) => {
                const entry = state.active[b.id];
                const cls = entry ? (b.mode === 'once' ? 'sb-pending' : b.mode === 'effect' ? 'sb-active sb-effect' : 'sb-active') : '';
                const detail = entry && entry.args ? `<span class="sb-tile-detail">${esc(entry.args)}</span>` : '';
                return `<div class="sb-tile ${cls}" data-id="${esc(b.id)}" title="${esc(b.command)}">
                    <i class="fa-solid ${esc(b.icon)}"></i>
                    <span class="sb-tile-name">${esc(b.name)}</span>${detail}
                </div>`;
            })
            .join('');
        html += `</div>`;
    }
    $('#sb_body').html(html || '<div class="sb-empty">No buttons enabled. Use the gear to enable some.</div>');
    $('#sb_button').toggleClass('sb-active', Object.keys(state.active).length > 0);
}

// ---------- Sub menu (targets, free text, help texts) ----------

function closeSub() {
    $('#sb_sub').addClass('sb-hidden');
}

function openSubMenu(btn) {
    const fields = parseFields(btn.fields);
    const targets = getTargets();
    let charIndex = 0;
    let html = `<h3><i class="fa-solid ${esc(btn.icon)}"></i> ${esc(btn.name)}</h3>`;
    fields.forEach((f, i) => {
        html += `<div class="sb-fieldbox"><span class="sb-fieldlabel">${esc(f.label)}</span>`;
        if (f.kind === 'character') {
            const def = (targets[charIndex] ?? targets[0]).name;
            charIndex++;
            html += `<select class="text_pole sb-field" data-i="${i}">${targets
                .map((t) => `<option value="${esc(t.name)}" ${t.name === def ? 'selected' : ''}>${esc(t.label)}</option>`)
                .join('')}</select>`;
            html += `<input class="text_pole sb-custom" type="text" placeholder="…or type a name (e.g. a sub-character)">`;
        } else {
            html += `<input class="text_pole sb-field" data-i="${i}" type="text" placeholder="Type your own…">`;
            if (f.options.length) {
                html += `<span class="sb-chips">${f.options.map((o) => `<span class="sb-chip" data-val="${esc(o)}">${esc(o)}</span>`).join('')}</span>`;
            }
        }
        if (f.hint) html += `<small class="sb-hint">${esc(f.hint)}</small>`;
        html += `</div>`;
    });
    const label = btn.mode === 'once' ? 'Send' : 'Activate';
    html += `<div class="sb-sub-buttons"><div id="sb_sub_cancel" class="menu_button">Cancel</div><div id="sb_sub_ok" class="menu_button sb-ok">${label}</div></div>`;
    $('#sb_sub .sb-body-scroll').html(html);
    $('#sb_sub').removeClass('sb-hidden');
    $('#sb_sub_cancel').on('click', closeSub);
    $('#sb_sub_ok').on('click', () => {
        const args = $('#sb_sub .sb-field')
            .map((_, el) => {
                const custom = String($(el).closest('.sb-fieldbox').find('.sb-custom').val() || '').trim();
                if (custom) {
                    saveName(custom);
                    return custom;
                }
                return String($(el).val() || '').trim();
            })
            .get()
            .filter(Boolean)
            .join(' ');
        closeSub();
        if (btn.mode === 'once') {
            sendOnce(btn, args);
        } else {
            activate(btn, args);
            refreshAll();
        }
    });
}

// ---------- Settings (gear menu) ----------

let editingId = null;
let lorebookNames = [];
const newDraft = { title: '', keys: '', content: '', category: '', icon: 'fa-star', mode: 'toggle', fields: '', book: '' };

function closeEditor() {
    $('#sb_editor').addClass('sb-hidden');
}

function catOptions(selected) {
    return getSettings()
        .categories.map((c) => `<option value="${esc(c.id)}" ${c.id === selected ? 'selected' : ''}>${esc(c.name)}</option>`)
        .join('');
}

const MODE_HINT = `<small class="sb-hint"><b>Mode:</b> <b>Ongoing</b> = the command is sent with every message while the button is lit (scene styles, dynamics).
    <b>Effect</b> = sent once with the next reply, the button stays lit as a reminder; for lasting changes like size.
    <b>One-shot</b> = a line is inserted into the chat box, nothing is sent until you send your message.</small>`;

function modeOptions(selected) {
    return `<option value="toggle" ${selected === 'toggle' || !selected ? 'selected' : ''}>Ongoing (sent with every message)</option>
            <option value="effect" ${selected === 'effect' ? 'selected' : ''}>Effect (sent once, stays lit)</option>
            <option value="once" ${selected === 'once' ? 'selected' : ''}>One-shot (inserted into the chat box)</option>`;
}

function renderCats() {
    const s = getSettings();
    const only = s.categories.length <= 1;
    $('#sb_ed_cats').html(
        s.categories
            .map(
                (c, i) => `
        <div class="sb-cat-row" data-id="${esc(c.id)}">
            <input class="text_pole" data-act="cat-name" value="${esc(c.name)}">
            <label class="checkbox_label"><input type="checkbox" data-act="cat-excl" ${c.exclusive !== false ? 'checked' : ''}> Only one active at a time</label>
            <span class="sb-row-tools">
                <span class="sb-icon-btn ${i === 0 ? 'sb-dim' : ''}" data-act="cat-up" title="Move up"><i class="fa-solid fa-chevron-up"></i></span>
                <span class="sb-icon-btn ${i === s.categories.length - 1 ? 'sb-dim' : ''}" data-act="cat-down" title="Move down"><i class="fa-solid fa-chevron-down"></i></span>
                <span class="sb-icon-btn ${only ? 'sb-dim' : ''}" data-act="cat-del" title="Delete category"><i class="fa-solid fa-trash"></i></span>
            </span>
        </div>`,
            )
            .join(''),
    );
}

function renderMatrix() {
    const s = getSettings();
    $('#sb_ed_matrix').html(
        s.categories
            .map((c) => {
                const btns = s.buttons.filter((b) => b.category === c.id);
                const cells = btns
                    .map(
                        (b) => `
            <div class="sb-cell ${b.enabled === false ? 'sb-off' : ''}" data-id="${esc(b.id)}" draggable="true">
                <i class="fa-solid fa-grip-vertical sb-grip" title="Drag to reorder"></i>
                <label class="sb-switch" title="Show on the Sceneboard"><input type="checkbox" data-act="enabled" ${b.enabled === false ? '' : 'checked'}><span class="sb-slider"></span></label>
                <i class="fa-solid ${esc(b.icon)}"></i>
                <span class="sb-cell-name">${esc(b.name)}</span>
                <span class="sb-cell-tools">
                    <span class="sb-icon-btn" data-act="left" title="Move earlier"><i class="fa-solid fa-chevron-left"></i></span>
                    <span class="sb-icon-btn" data-act="right" title="Move later"><i class="fa-solid fa-chevron-right"></i></span>
                    <span class="sb-icon-btn" data-act="edit" title="Edit"><i class="fa-solid fa-pen"></i></span>
                </span>
            </div>`,
                    )
                    .join('');
                return `<div class="sb-mx-title" data-cat="${esc(c.id)}">${esc(c.name)}</div>
                    <div class="sb-mx-grid" data-cat="${esc(c.id)}">${cells || '<div class="sb-empty">No buttons in this category</div>'}</div>`;
            })
            .join(''),
    );
}

function renderEditBox() {
    const b = editingId && findButton(editingId);
    if (!b) {
        $('#sb_ed_edit').html('');
        return;
    }
    $('#sb_ed_edit').html(`
        <div class="sb-edit-card">
            <div class="sb-ed-subtitle">Editing: ${esc(b.name)}</div>
            <div class="sb-form-grid">
                <label>Name<input class="text_pole" data-field="name" value="${esc(b.name)}"></label>
                <label>Icon<input class="text_pole" data-field="icon" value="${esc(b.icon)}" placeholder="e.g. fa-paw"></label>
                <label>Category<select class="text_pole sb-cat-select" data-field="category">${catOptions(b.category)}</select></label>
                <label>Mode<select class="text_pole" data-field="mode">${modeOptions(b.mode)}</select></label>
                <label>Command<input class="text_pole" data-field="command" value="${esc(b.command)}" placeholder="e.g. !Feral"></label>
                <label class="sb-wide">Fields<input class="text_pole" data-field="fields" value="${esc(b.fields)}" placeholder="e.g. @Character; Type: Wolf, Cat | optional help text"></label>
            </div>
            <small class="sb-hint">
                <b>Fields</b> (separated by <code>;</code>): <code>@Label</code> = character picker with free text,
                <code>Label: a, b, c</code> = free text with quick-pick suggestions, <code>Label</code> = free text.
                Add <code>| help text</code> behind a field to show a small hint. The values are appended to the command in order,
                e.g. <code>!Feral Hannah Wolf</code>. Leave empty for a one-click button.
            </small>
            ${MODE_HINT}
            <div class="sb-editor-buttons">
                ${b.custom ? '<div class="menu_button" data-act="delete">Delete this button</div>' : ''}
                <div class="menu_button" data-act="close-edit">Done</div>
            </div>
        </div>`);
}

function renderNew() {
    const cats = getSettings().categories;
    if (!newDraft.category || !cats.some((c) => c.id === newDraft.category)) newDraft.category = cats[0].id;
    $('#sb_ed_new').html(`
        <div class="sb-form-grid">
            <label>Title<input class="text_pole" data-draft="title" value="${esc(newDraft.title)}" placeholder="e.g. Mystery"></label>
            <label>Keyword(s)<input class="text_pole" data-draft="keys" value="${esc(newDraft.keys)}" placeholder="!Mystery (comma-separated)"></label>
            <label class="sb-wide">Command content<textarea class="text_pole sb-big" data-draft="content" rows="9" placeholder="[!MYSTERY COMMAND]&#10;- If {{user}} sends !Mystery, …&#10;[END !MYSTERY COMMAND]">${esc(newDraft.content)}</textarea></label>
            <label>Category<select class="text_pole sb-cat-select" data-draft="category">${catOptions(newDraft.category)}</select></label>
            <label>Icon<input class="text_pole" data-draft="icon" value="${esc(newDraft.icon)}" placeholder="e.g. fa-user-secret"></label>
            <label>Mode<select class="text_pole" data-draft="mode">${modeOptions(newDraft.mode)}</select></label>
            <label>Fields<input class="text_pole" data-draft="fields" value="${esc(newDraft.fields)}" placeholder="e.g. @Character"></label>
            <label class="sb-wide">Write the entry into this lorebook
                <select class="text_pole" data-draft="book">
                    <option value="">— Don't write to a lorebook (create the button only) —</option>
                    ${lorebookNames.map((n) => `<option value="${esc(n)}" ${n === newDraft.book ? 'selected' : ''}>${esc(n)}</option>`).join('')}
                </select>
            </label>
        </div>
        ${MODE_HINT}
        <div class="sb-editor-buttons"><div id="sb_new_create" class="menu_button sb-ok">Create command</div></div>`);
}

function renderTemplates() {
    const t = getTemplates();
    $('#sb_tpl_once').val(t.once);
    $('#sb_tpl_active').val(t.active);
    $('#sb_tpl_revoke').val(t.revoke);
}

function renderEditorAll() {
    $('#sb_opt_ask').prop('checked', askOnOff());
    renderTemplates();
    renderCats();
    renderMatrix();
    renderEditBox();
    renderNew();
    applyPrompts();
}

async function loadLorebookNames() {
    try {
        const wi = await import('../../../world-info.js');
        lorebookNames = Array.isArray(wi.world_names) ? [...wi.world_names] : [];
    } catch (e) {
        console.warn('[Sceneboard] could not read the lorebook list', e);
        lorebookNames = [];
    }
    renderNew();
}

async function writeLorebookEntry(bookName, title, keys, content) {
    const wi = await import('../../../world-info.js');
    if (!wi.loadWorldInfo || !wi.saveWorldInfo || !wi.createWorldInfoEntry) {
        throw new Error('The lorebook functions are not available in this SillyTavern version.');
    }
    const data = await wi.loadWorldInfo(bookName);
    if (!data || !data.entries) throw new Error(`Could not load the lorebook "${bookName}".`);
    const entry = wi.createWorldInfoEntry(bookName, data);
    entry.comment = title;
    entry.key = keys;
    entry.content = content;
    entry.position = 4; // "At depth", like the default entries
    entry.depth = 0;
    entry.role = 0;
    entry.sticky = 3;
    await wi.saveWorldInfo(bookName, data, true);
}

function openEditor() {
    renderEditorAll();
    $('#sb_editor').removeClass('sb-hidden');
    loadLorebookNames();
}

function moveButton(id, dir) {
    const arr = getSettings().buttons;
    const i = arr.findIndex((b) => b.id === id);
    if (i < 0) return;
    const cat = arr[i].category;
    let j = i + dir;
    while (j >= 0 && j < arr.length && arr[j].category !== cat) j += dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
}

// Drag and drop: put a button before/after another one (and into that button's category)
function moveButtonTo(id, targetId, after) {
    if (id === targetId) return;
    const arr = getSettings().buttons;
    const from = arr.findIndex((b) => b.id === id);
    if (from < 0) return;
    const [btn] = arr.splice(from, 1);
    const to = arr.findIndex((b) => b.id === targetId);
    if (to < 0) {
        arr.push(btn);
        return;
    }
    btn.category = arr[to].category;
    arr.splice(after ? to + 1 : to, 0, btn);
}

// Drag and drop: drop onto the empty area of a category (appends the button to it)
function moveButtonToCategoryEnd(id, catId) {
    const arr = getSettings().buttons;
    const from = arr.findIndex((b) => b.id === id);
    if (from < 0) return;
    const [btn] = arr.splice(from, 1);
    btn.category = catId;
    let last = -1;
    arr.forEach((b, i) => {
        if (b.category === catId) last = i;
    });
    arr.splice(last + 1, 0, btn);
}

function moveCategory(id, dir) {
    const arr = getSettings().categories;
    const i = arr.findIndex((c) => c.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
}

function deleteCategory(id) {
    const s = getSettings();
    if (s.categories.length <= 1) {
        notify('warning', 'At least one category must exist.');
        return;
    }
    const idx = s.categories.findIndex((c) => c.id === id);
    const target = s.categories[idx + 1] ?? s.categories[idx - 1];
    s.buttons.forEach((b) => {
        if (b.category === id) b.category = target.id;
    });
    s.categories.splice(idx, 1);
}

function afterStructureChange() {
    saveSettingsDebounced();
    renderCats();
    renderMatrix();
    renderEditBox();
    renderNew();
    renderPanel();
}

function bindEditor() {
    // Categories
    $('#sb_ed_cats').on('input', '[data-act="cat-name"]', function () {
        const id = $(this).closest('.sb-cat-row').data('id');
        const cat = findCategory(String(id));
        if (!cat) return;
        cat.name = String($(this).val());
        saveSettingsDebounced();
        $(`.sb-mx-title[data-cat="${id}"]`).text(cat.name);
        $(`select.sb-cat-select option[value="${id}"]`).text(cat.name);
        renderPanel();
    });
    $('#sb_ed_cats').on('change', '[data-act="cat-excl"]', function () {
        const cat = findCategory(String($(this).closest('.sb-cat-row').data('id')));
        if (!cat) return;
        cat.exclusive = this.checked;
        saveSettingsDebounced();
    });
    $('#sb_ed_cats').on('click', '[data-act="cat-up"],[data-act="cat-down"],[data-act="cat-del"]', function () {
        const id = String($(this).closest('.sb-cat-row').data('id'));
        const act = $(this).data('act');
        if (act === 'cat-up') moveCategory(id, -1);
        else if (act === 'cat-down') moveCategory(id, 1);
        else deleteCategory(id);
        afterStructureChange();
    });
    $('#sb_cat_add').on('click', () => {
        getSettings().categories.push({ id: 'cat' + Date.now(), name: 'New category', exclusive: true });
        afterStructureChange();
    });

    // Button matrix
    $('#sb_ed_matrix').on('change', '[data-act="enabled"]', function () {
        const id = String($(this).closest('.sb-cell').data('id'));
        const btn = findButton(id);
        if (!btn) return;
        btn.enabled = this.checked;
        $(this).closest('.sb-cell').toggleClass('sb-off', !this.checked);
        if (!this.checked && getState().active[id]) deactivate(id);
        saveSettingsDebounced();
        refreshAll();
    });
    $('#sb_ed_matrix').on('click', '[data-act="left"],[data-act="right"],[data-act="edit"]', function () {
        const id = String($(this).closest('.sb-cell').data('id'));
        const act = $(this).data('act');
        if (act === 'edit') {
            editingId = id;
            renderEditBox();
            document.getElementById('sb_ed_edit').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            return;
        }
        moveButton(id, act === 'left' ? -1 : 1);
        saveSettingsDebounced();
        renderMatrix();
        renderPanel();
    });

    // Drag and drop reordering (the arrows still work, e.g. on touch screens)
    let dragId = null;
    const clearDropMarks = () => $('#sb_ed_matrix .sb-drop-before, #sb_ed_matrix .sb-drop-after, #sb_ed_matrix .sb-drop-end').removeClass('sb-drop-before sb-drop-after sb-drop-end');
    const finishDrop = () => {
        dragId = null;
        clearDropMarks();
        saveSettingsDebounced();
        renderMatrix();
        renderPanel();
        renderEditBox();
    };
    const isAfter = (e, el) => {
        const r = el.getBoundingClientRect();
        return e.originalEvent.clientX > r.left + r.width / 2;
    };
    $('#sb_ed_matrix').on('dragstart', '.sb-cell', function (e) {
        dragId = String($(this).data('id'));
        const dt = e.originalEvent.dataTransfer;
        dt.effectAllowed = 'move';
        dt.setData('text/plain', dragId);
        $(this).addClass('sb-dragging');
    });
    $('#sb_ed_matrix').on('dragend', '.sb-cell', function () {
        dragId = null;
        clearDropMarks();
        $(this).removeClass('sb-dragging');
    });
    $('#sb_ed_matrix').on('dragover', '.sb-cell', function (e) {
        if (!dragId) return;
        e.preventDefault();
        clearDropMarks();
        $(this).addClass(isAfter(e, this) ? 'sb-drop-after' : 'sb-drop-before');
    });
    $('#sb_ed_matrix').on('drop', '.sb-cell', function (e) {
        if (!dragId) return;
        e.preventDefault();
        e.stopPropagation();
        moveButtonTo(dragId, String($(this).data('id')), isAfter(e, this));
        finishDrop();
    });
    $('#sb_ed_matrix').on('dragover', '.sb-mx-grid', function (e) {
        if (!dragId || $(e.target).closest('.sb-cell').length) return;
        e.preventDefault();
        clearDropMarks();
        $(this).addClass('sb-drop-end');
    });
    $('#sb_ed_matrix').on('drop', '.sb-mx-grid', function (e) {
        if (!dragId || $(e.target).closest('.sb-cell').length) return;
        e.preventDefault();
        moveButtonToCategoryEnd(dragId, String($(this).data('cat')));
        finishDrop();
    });

    // Edit a button
    $('#sb_ed_edit').on('input change', '[data-field]', function (e) {
        const btn = findButton(String(editingId));
        if (!btn) return;
        const field = $(this).data('field');
        btn[field] = String($(this).val());
        saveSettingsDebounced();
        renderPanel();
        applyPrompts();
        if (e.type === 'change') renderMatrix();
    });
    $('#sb_ed_edit').on('click', '[data-act="close-edit"]', () => {
        editingId = null;
        renderEditBox();
    });
    $('#sb_ed_edit').on('click', '[data-act="delete"]', () => {
        const s = getSettings();
        const i = s.buttons.findIndex((b) => b.id === editingId);
        if (i < 0) return;
        if (getState().active[editingId]) deactivate(editingId);
        s.buttons.splice(i, 1);
        editingId = null;
        afterStructureChange();
        refreshAll();
    });

    // New command
    $('#sb_ed_new').on('input change', '[data-draft]', function () {
        newDraft[$(this).data('draft')] = String($(this).val());
    });
    $('#sb_ed_new').on('click', '#sb_new_create', async () => {
        const title = newDraft.title.trim();
        if (!title) {
            notify('warning', 'Please enter a title.');
            return;
        }
        let keys = newDraft.keys.split(',').map((k) => k.trim()).filter(Boolean);
        if (!keys.length) keys = ['!' + title.replace(/\s+/g, '')];
        const s = getSettings();
        s.buttons.push({
            id: 'c' + Date.now(),
            name: title,
            icon: newDraft.icon.trim() || 'fa-star',
            category: newDraft.category,
            mode: newDraft.mode,
            fields: newDraft.fields,
            command: keys[0],
            enabled: true,
            custom: true,
        });
        saveSettingsDebounced();
        let message = `Button "${title}" created.`;
        if (newDraft.book) {
            try {
                await writeLorebookEntry(newDraft.book, title, keys, newDraft.content);
                message += ` Entry added to "${newDraft.book}". If the lorebook editor is open, reopen it to see the new entry.`;
            } catch (e) {
                console.error('[Sceneboard]', e);
                notify('error', `The button was created, but the lorebook entry could not be written: ${e.message}`);
                message = '';
            }
        }
        if (message) notify('success', message);
        Object.assign(newDraft, { title: '', keys: '', content: '', fields: '' });
        afterStructureChange();
    });

    // Behavior
    $('#sb_opt_ask').on('change', function () {
        getSettings().askOnOff = this.checked;
        saveSettingsDebounced();
    });

    // Message wording
    $('#sb_tpl_once, #sb_tpl_active, #sb_tpl_revoke').on('input', function () {
        const st = getSettings();
        st.templates = st.templates || {};
        st.templates[{ sb_tpl_once: 'once', sb_tpl_active: 'active', sb_tpl_revoke: 'revoke' }[this.id]] = String($(this).val());
        saveSettingsDebounced();
        applyPrompts();
    });
    $('#sb_tpl_reset').on('click', () => {
        getSettings().templates = null;
        saveSettingsDebounced();
        renderTemplates();
        applyPrompts();
    });

    // Maintenance
    $('#sb_set_reset').on('click', () => {
        if (!window.confirm('Reset all categories and buttons to the defaults? Your own commands will be removed.')) return;
        const s = getSettings();
        s.categories = defaultCategories();
        s.buttons = defaultButtons();
        editingId = null;
        afterStructureChange();
    });
    $('#sb_set_forget').on('click', () => {
        const s = getSettings();
        s.names = s.names || {};
        delete s.names[cardKey()];
        saveSettingsDebounced();
        notify('info', 'Saved names for this card were cleared.');
    });
}

// ---------- Setup ----------

function buildUi() {
    if ($('#sb_panel').length) return;
    $('body').append(`
        <div id="sb_panel" class="sb-hidden">
            <div id="sb_head" class="sb-head">
                <span class="sb-title">SCENEBOARD <small>COMMAND PANEL</small></span>
                <span>
                    <span id="sb_reset_geom" class="sb-icon-btn" title="Reset size and position"><i class="fa-solid fa-up-right-and-down-left-from-center"></i></span>
                    <span id="sb_gear" class="sb-icon-btn" title="Settings"><i class="fa-solid fa-gear"></i></span>
                    <span id="sb_close" class="sb-icon-btn" title="Close (Esc)"><i class="fa-solid fa-xmark"></i></span>
                </span>
            </div>
            <div id="sb_body" class="sb-body-scroll"></div>
            <div id="sb_resize" class="sb-resize" title="Resize"></div>
        </div>

        <div id="sb_sub" class="sb-modal sb-hidden">
            <div class="sb-modal-inner sb-small">
                <div class="sb-body-scroll"></div>
            </div>
        </div>

        <div id="sb_confirm" class="sb-modal sb-confirm sb-hidden">
            <div class="sb-modal-inner sb-small">
                <div class="sb-body-scroll"></div>
            </div>
        </div>

        <div id="sb_editor" class="sb-modal sb-hidden">
            <div class="sb-modal-inner sb-editor-inner">
                <div class="sb-head">
                    <span class="sb-title">SETTINGS <small>SCENEBOARD</small></span>
                    <span id="sb_editor_close" class="sb-icon-btn" title="Close (Esc)"><i class="fa-solid fa-xmark"></i></span>
                </div>
                <div class="sb-body-scroll">
                    <div class="sb-ed-title">Categories</div>
                    <div id="sb_ed_cats"></div>
                    <div id="sb_cat_add" class="menu_button">Add category</div>

                    <div class="sb-ed-title">Buttons</div>
                    <small class="sb-hint">Use the switch to show or hide a button on the Sceneboard. Drag a button to reorder it (also into another category), or use the arrows. The pen edits the button.</small>
                    <div id="sb_ed_matrix"></div>
                    <div id="sb_ed_edit"></div>

                    <div class="sb-ed-title">New command</div>
                    <small class="sb-hint">Creates a new button. Optionally the entry is written straight into a lorebook (title, keywords and content), so you do not have to copy anything over.</small>
                    <div id="sb_ed_new"></div>

                    <div class="sb-ed-title">Behavior</div>
                    <label class="checkbox_label"><input type="checkbox" id="sb_opt_ask"> Ask before switching a button off ("Reverse the effect?")</label>
                    <small class="sb-hint">When this is off, switching a button off always tells the AI to reverse the effect.</small>

                    <div class="sb-ed-title">Message wording</div>
                    <small class="sb-hint">What the AI receives for each active command. Placeholders: <code>{user}</code>, <code>{command}</code> (e.g. !Mommy), <code>{name}</code> (command without !), <code>{args}</code> (target and extras). The active text must contain <code>{command}</code>, because the lorebook keyword has to be present to trigger the entry. Do not use <code>{command}</code> in the revoke text, or it would trigger the entry again.</small>
                    <label class="sb-tpl">One-shot line (inserted into the chat box for Observe, Analyse, Quest, Timeskip)<textarea id="sb_tpl_once" class="text_pole" rows="2"></textarea></label>
                    <label class="sb-tpl">Active command<textarea id="sb_tpl_active" class="text_pole" rows="4"></textarea></label>
                    <label class="sb-tpl">Revoke<textarea id="sb_tpl_revoke" class="text_pole" rows="3"></textarea></label>
                    <div class="sb-editor-buttons"><div id="sb_tpl_reset" class="menu_button">Reset wording</div></div>

                    <div class="sb-ed-title">Maintenance</div>
                    <div class="sb-editor-buttons">
                        <div id="sb_set_reset" class="menu_button">Reset to defaults</div>
                        <div id="sb_set_forget" class="menu_button">Forget saved names (this card)</div>
                    </div>

                    <div class="sb-ed-title">Debug: text sent to the AI right now</div>
                    <pre id="sb_debug" class="sb-debug"></pre>
                </div>
            </div>
        </div>
    `);

    $('#sb_close').on('click', closePanel);
    $('#sb_reset_geom').on('click', resetGeometry);
    $('#sb_gear').on('click', openEditor);
    $('#sb_editor_close').on('click', closeEditor);
    $('#sb_body').on('click', '.sb-tile', function () {
        onTileClick(String($(this).data('id')));
    });
    $('#sb_sub').on('click', '.sb-chip', function () {
        $(this).closest('.sb-fieldbox').find('input').val($(this).data('val'));
    });

    // Escape always closes only the topmost open layer
    document.addEventListener(
        'keydown',
        (e) => {
            if (e.key !== 'Escape') return;
            if (!$('#sb_confirm').hasClass('sb-hidden')) closeConfirm();
            else if (!$('#sb_sub').hasClass('sb-hidden')) closeSub();
            else if (!$('#sb_editor').hasClass('sb-hidden')) closeEditor();
            else if (!$('#sb_panel').hasClass('sb-hidden')) closePanel();
            else return;
            e.preventDefault();
            e.stopPropagation();
        },
        true,
    );

    enableDragAndResize();
    bindEditor();
}

jQuery(() => {
    getSettings();
    buildUi();
    buildButton();
    renderPanel();
    applyPrompts();

    eventSource.on(event_types.CHAT_CHANGED, () => {
        if (clearOnce()) saveState();
        renderPanel();
        applyPrompts();
    });
    eventSource.on(event_types.MESSAGE_RECEIVED, onMessageReceived);
    if (event_types.GENERATION_STARTED) eventSource.on(event_types.GENERATION_STARTED, onGenerationStarted);
    if (event_types.GENERATION_STOPPED) eventSource.on(event_types.GENERATION_STOPPED, onGenerationStopped);
    // Once you send your message, the inserted commands are used up
    if (event_types.MESSAGE_SENT) {
        eventSource.on(event_types.MESSAGE_SENT, () => {
            if (clearOnce()) refreshAll();
        });
    }
    $(document).on('input.sb', '#send_textarea', syncPendingWithBox);
});
