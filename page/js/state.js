// What you type and tick, saved in this browser only, plus the file you can save and open. Each marathon has its own part.
import { VERSION } from "./config.js";
import { EVENTS, findEvent } from "./events.js";
import { CONNECT_WANTED } from "./blocks/helppage.js";
import { defaultSlots, octoberDraws } from "./blocks/hangouts.js";
import { LAST_MARATHON, lastTeams, carryOver } from "./blocks/lastteams.js";

export const STORAGE_KEY = "marathonKit.draft.v1";
const APP = "marathon-kit";

export const emptyTeam = () => ({ group: "Non-Regional", name: "", note: "", space: "", captains: "", details: "", discord: "", contact: "", contactLink: "", chat: "", picture: "", waiting: false, posted: false });

/** One marathon's part, blank. */
export function emptyPart(event) {
    return { v: { start: event.start, name: event.name, code: event.code, badge: event.badge, logo: event.logo || "", regOpen: "", regId: "", video: "", teamLinks: "", helpPhase: "auto", wanted: event.kind === "connect" ? CONNECT_WANTED : "", divisions: "", questionId: "", highlightsId: "", arcTeams: "", arcBadged: "", arcTook: "", arcProfiles: "", guessId: "", spreadId: "", selfieId: "", playlistUrl: "", playlistName: "" }, slots: defaultSlots(event.kind), teams: [], teamsFrom: "", checked: {}, notes: {} };
}

export function freshState() {
    return { event: EVENTS[0].id, parts: Object.fromEntries(EVENTS.map((e) => [e.id, emptyPart(e)])) };
}

const isObject = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

/** Copies the saved values over the blank ones, keeping only known keys with the same kind of value. */
function merge(base, saved) {
    if (!isObject(saved)) return base;
    for (const key of Object.keys(base)) if (typeof saved[key] === typeof base[key]) base[key] = saved[key];
    return base;
}

/** Before 0.3.0, "chat" held the team's Discord link or a word such as email. Now it is only the team's own G2G chat. */
function oldChat(t) {
    const chat = t.chat.trim();
    if (!chat || /\/g2g\/|^\d+$/.test(chat)) return t;
    if (/^https:\/\/discord\.com\//.test(chat)) { if (!t.discord) t.discord = chat; }
    else if (!t.contact) t.contact = chat;
    t.chat = "";
    return t;
}

function partFrom(event, saved) {
    const part = emptyPart(event);
    if (!isObject(saved)) return part;
    merge(part.v, saved.v);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(part.v.start)) part.v.start = event.start;
    if (event.id === "clean-2027" && part.v.name === "Clean-a-Thon 2027") part.v.name = event.name; // named before it had its number
    if (event.id === "source-2027" && !part.v.badge) part.v.badge = event.badge; // saved before its badge was known
    if (Array.isArray(saved.teams)) part.teams = saved.teams.filter((t) => isObject(t) && typeof t.name === "string").map((t) => oldChat(merge(emptyTeam(), t)));
    if (Array.isArray(saved.slots) && saved.slots.length === part.slots.length) {
        const fresh = part.slots.map((s) => s.draws);
        part.slots = part.slots.map((blank, i) => merge(blank, saved.slots[i]));
        if (octoberDraws(part.slots)) part.slots.forEach((s, i) => { s.draws = fresh[i]; });
    }
    if (typeof saved.teamsFrom === "string") part.teamsFrom = saved.teamsFrom;
    if (isObject(saved.checked)) for (const [id, on] of Object.entries(saved.checked)) if (on === true) part.checked[id] = true;
    if (isObject(saved.notes)) for (const [id, text] of Object.entries(saved.notes)) if (typeof text === "string" && text) part.notes[id] = text;
    return part;
}

/** Saved data on top of `state`: only the marathons in the saved data change. */
export function fromSaved(saved, state = freshState()) {
    const next = { event: state.event, parts: { ...state.parts } };
    if (!isObject(saved)) return next;
    if (isObject(saved.parts)) for (const [id, part] of Object.entries(saved.parts)) if (findEvent(id)) next.parts[id] = partFrom(findEvent(id), part);
    if (typeof saved.event === "string" && findEvent(saved.event)) next.event = saved.event;
    return next;
}

export const toSaved = (state) => ({ app: APP, format: 1, version: VERSION, savedAt: new Date().toISOString(), event: state.event, parts: state.parts });
export const exportText = (state) => JSON.stringify(toSaved(state), null, 2);

/** Reads a saved file onto `state`. Throws an Error with a plain message when the file is not one of ours. */
export function importText(text, state) {
    let data;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error("That file can't be opened here. Choose a Marathon Kit file (its name ends in .json).");
    }
    if (!isObject(data) || data.app !== APP || !isObject(data.parts)) throw new Error("That isn't a Marathon Kit file.");
    return fromSaved(data, state);
}

/** True when a marathon's part has anything in it that opening a file would replace. */
export const hasWork = (part) => part.teams.length > 0 || Object.keys(part.checked).length > 0 || Object.keys(part.notes).length > 0;

export function load(storage) {
    try {
        const text = storage.getItem(STORAGE_KEY);
        return text ? fromSaved(JSON.parse(text)) : freshState();
    } catch {
        return freshState();
    }
}

export function save(storage, state) {
    try {
        storage.setItem(STORAGE_KEY, JSON.stringify(toSaved(state)));
        return true;
    } catch {
        return false;
    }
}

/**
 * A marathon with no teams yet starts with the teams of the marathon before it: the nearest earlier one in this
 * browser that has teams, or Connect-a-Thon XVIII's built-in list. It happens once: emptying the list later keeps it empty.
 * Returns the name of the marathon the teams came from, or "" when nothing changed.
 */
export function startTeams(state, id) {
    const part = state.parts[id];
    if (!part || part.teamsFrom || part.teams.some((t) => t.name.trim())) return "";
    const at = EVENTS.findIndex((e) => e.id === id);
    const before = EVENTS.slice(0, Math.max(at, 0)).reverse().find((e) => state.parts[e.id]?.teams.some((t) => t.name.trim()));
    part.teams = before ? carryOver(state.parts[before.id].teams.filter((t) => t.name.trim())) : lastTeams();
    part.teamsFrom = before ? state.parts[before.id].v.name : LAST_MARATHON;
    return part.teamsFrom;
}
