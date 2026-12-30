// Teams pasted from the Marathon Team Captains sheet's "For the kit" tab.
// The tab has a "Marathon" row, then a heading row that starts with "Team", then one row per team.
import { GROUPS, readCaptains, teamKey } from "./registration.js";

/** Tab-separated text, as Google Sheets copies it: a cell with a line break, tab, or quote is wrapped in quotes. */
export function readTsv(text) {
    const rows = [];
    let row = [], cell = "", quoted = false;
    const s = text.replace(/\r\n?/g, "\n");
    for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (quoted) {
            if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
            else if (c === '"') quoted = false;
            else cell += c;
        } else if (c === '"' && cell === "") quoted = true;
        else if (c === "\t") { row.push(cell); cell = ""; }
        else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
        else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
}

const COLUMNS = { team: "team", kind: "kind", note: "note", focus: "focus", picture: "picture", name: "name", page: "page", discord: "discord", chat: "g2g chat", contact: "contact", contactLink: "contact link", captains: "captains", in: "captains in" };

/**
 * The pasted tab -> { marathon, teams, waiting, problem }.
 * Teams with the same name run as one team: their captains are joined.
 */
export function readSheetTeams(text) {
    const rows = readTsv(text).map((r) => r.map((c) => c.trim()));
    const marathon = (rows.find((r) => /^marathon$/i.test(r[0] || "")) || [])[1] || "";
    const head = rows.findIndex((r) => /^team$/i.test(r[0] || ""));
    if (head < 0) return { marathon, teams: [], waiting: [], problem: "That doesn't look like the For the kit tab: there is no heading row starting with Team." };
    const names = rows[head].map((c) => c.toLowerCase());
    const at = Object.fromEntries(Object.entries(COLUMNS).map(([k, label]) => [k, names.indexOf(label)]));
    const missing = Object.entries(at).filter(([, i]) => i < 0).map(([k]) => COLUMNS[k]);
    if (missing.length) return { marathon, teams: [], waiting: [], problem: `These columns are missing: ${missing.join(", ")}.` };
    const byName = new Map();
    for (const r of rows.slice(head + 1)) {
        const get = (k) => r[at[k]] || "";
        const name = get("name") || get("team");
        if (!name || !get("captains")) continue;
        const group = GROUPS.find((g) => g.toLowerCase() === get("kind").toLowerCase()) || "Non-Regional";
        const team = { group, name, note: get("note"), space: get("page"), captains: get("captains"), details: get("focus"), discord: get("discord"), contact: get("contact"), contactLink: get("contactLink"), chat: get("chat"), picture: get("picture"), waiting: !/^yes$/i.test(get("in")), posted: false };
        const same = byName.get(teamKey(name));
        if (!same) { byName.set(teamKey(name), team); continue; }
        const ids = new Set(readCaptains(same.captains).map((c) => c.id));
        const more = readCaptains(team.captains).filter((c) => !ids.has(c.id)).map((c) => `${c.name} (${c.id})`);
        if (more.length) same.captains = `${same.captains}, ${more.join(", ")}`;
        same.waiting = same.waiting && team.waiting;
        for (const k of ["note", "space", "details", "discord", "contact", "contactLink", "chat", "picture"]) if (!same[k]) same[k] = team[k];
    }
    const teams = [...byName.values()];
    return { marathon, teams, waiting: teams.filter((t) => t.waiting).map((t) => t.name), problem: teams.length ? "" : "No teams found under the headings." };
}
