// Stand-ins for Google's services, held in memory, to run script/marathon-desk.gs on this computer with made-up people.
// Used by the tests and by serve-desk.mjs. Nothing here talks to Google or WikiTree.
import fs from "node:fs";
import vm from "node:vm";
import { randomUUID } from "node:crypto";

const code = fs.readFileSync(new URL("../script/marathon-desk.gs", import.meta.url), "utf8");
const id = (name) => code.match(new RegExp(`${name}"?\\s*[=:]\\s*"([\\w-]{30,})"`))[1];

export const PEOPLE = { // WikiTree's answers
    "Tester-1": ["Tess", "Tester", 1], "Maple-2": ["Max", "Maple", 1], "Oak-3": ["Olive", "Oak", 1], "Pine-4": ["Pat", "Pine", 1],
    "Elm-5": ["Ed", "Elm", 1], "Member-1001": ["Paul", "Bech", 1], "Van_der_Ash-6": ["Vera", "Van der Ash", 1], "Hidden-7": ["", "", 1], "Ancestor-8": ["Old", "Ancestor", 0],
};

/** A scoreboard page in WikiTree+'s own layout (copied from July 2026's, with made-up names). */
const boardPage = (names) => `<table><tr><th>Total By Hour</th></tr></table><table>
<tr>
<td class="level0 groupC groupL groupR groupT" colspan="2">Total</td>
<td class="level0 fieldC fieldL fieldT fieldB">0</td>
<td class="level0 fieldC fieldR fieldT fieldB">12,345</td>
</tr>
${names.map((n, i) => `<tr>\n<td class="level0 groupC groupL">&nbsp;</td><td class="level1 groupC groupL groupR">${n}</td>\n<td class="level1 fieldC fieldL">${i + 1}</td>\n<td class="level1 fieldC fieldR">99</td>\n</tr>`).join("\n")}
</table>`;

export function loadDesk({ now = Date.parse("2026-12-20T12:00:00Z"), participantsFor = "Connect-a-Thon XIX" } = {}) {
    const state = { now, locked: 0, wikitreeDown: false, boardDown: false, boardAsked: 0, errors: [], logs: [] };
    const books = new Map(), props = new Map(), cache = new Map(), folders = new Map();
    const pad = (grid, r, c) => { while (grid.length < r) grid.push([]); for (const row of grid) while (row.length < c) row.push(""); };
    const stored = (v) => {
        if (typeof v === "string" && /^[=+]/.test(v)) throw new Error(`A formula reached the sheet: ${v}`);
        return typeof v === "string" && v.startsWith("'") ? v.slice(1) : v;
    };
    const tabHandle = (tab) => {
        const range = (r, c, rows = 1, cols = 1) => {
            const self = {
                getDisplayValues: () => { pad(tab.grid, r + rows - 1, c + cols - 1); return tab.grid.slice(r - 1, r - 1 + rows).map((x) => x.slice(c - 1, c - 1 + cols).map(String)); },
                setValue: (v) => { pad(tab.grid, r, c); tab.grid[r - 1][c - 1] = stored(v); return self; },
                setValues: (vs) => { vs.forEach((row, i) => row.forEach((v, j) => range(r + i, c + j).setValue(v))); return self; },
                setFontWeight: () => self,
            };
            return self;
        };
        return {
            getName: () => tab.name, setFrozenRows: () => {}, getRange: range,
            getDataRange: () => { const w = Math.max(1, ...tab.grid.map((x) => x.length)); pad(tab.grid, Math.max(1, tab.grid.length), w); return range(1, 1, tab.grid.length, w); },
            appendRow: (v) => tab.grid.push(Array.from(v, stored)),
            deleteRow: (line) => tab.grid.splice(line - 1, 1),
        };
    };
    const bookHandle = (key) => {
        const book = books.get(key);
        if (!book) throw new Error(`No sheet ${key}`);
        return {
            getId: () => key, getName: () => book.name, getSheets: () => book.tabs.map(tabHandle),
            getSheetByName: (n) => { const t = book.tabs.find((x) => x.name === n); return t ? tabHandle(t) : null; },
            insertSheet: (n) => { const t = { name: n, grid: [] }; book.tabs.push(t); return tabHandle(t); },
            deleteSheet: (s) => { book.tabs = book.tabs.filter((t) => t.name !== s.getName()); },
        };
    };
    const book = (key, name, tabs) => books.set(key, { name, tabs: Object.entries(tabs).map(([n, grid]) => ({ name: n, grid })) });

    book(id("CAPTAINS_SHEET_ID"), "Marathon Team Captains", {
        Teams: [["Team", "Kind", "Picture", "Connect-a-Thon name", "Connect-a-Thon page", "Connect-a-Thon G2G chat", "Source-a-Thon name", "Source-a-Thon page", "Source-a-Thon G2G chat"],
            ["Test Trees", "Country", "https://www.wikitree.com/photo.php/b/b7/Canadian_Connectors.png", "Test Trees", "Space:Test_Trees", "", "Testy Trees", "", "999999"],
            ["Nor'easters", "USA", "", "", "", "", "", "", ""]],
        Captains: [["Team", "Captain", "WikiTree ID", "Email", "Connect-a-Thon XVIII", "Connect-a-Thon XIX"],
            ["Test Trees", "Tess Tester", "Tester-1", "tess@example.com", "Yes", "Yes"], ["Test Trees", "Max Maple", "Maple-2", "max@example.com", "Yes", "Waiting"],
            ["Nor'easters", "Tess Tester", "Tester-1", "tess@example.com", "", "Yes"], ["Nor'easters", "Pat Pine", "Pine-4", "pat@example.com", "Yes", "No"]],
        Marathons: [["Marathon", "Type", "Starts", "Registration opens", "Notes"], ["Connect-a-Thon XVIII", "Connect-a-Thon", "", "", ""], ["Source-a-Thon XI", "Source-a-Thon", "2 October 2026", "", ""],
            ["Connect-a-Thon XIX", "Connect-a-Thon", "15 January 2027", "", ""], ["Source-a-Thon XII", "Source-a-Thon", "1 October 2027", "", ""], ["How this sheet works"]],
    });
    book(id("HOSTS_LIST_ID"), "WikiTree Hosts", { Hosts: [["Markup", "WikiTree ID", "Name", "Email", "Type", "Timezone"],
        ["", "Tester-1", "Tess", "tess@example.com", "Admin"], ["", "Oak-3", "Olive", "olive@example.com", "Host", "Australia/Sydney"], ["", "Elm-5", "Ed", "", "Team", ""], ["", "Amy-1", "Amy", "", "Host"], ["", "Amy-2", "Amy", "", "Admin"]] });
    for (const type of ["Connect", "Clean", "Source"]) book(id(`${type}-a-Thon`), `${type}-a-Thon Tracker`, {
        "This marathon": [["Marathon", participantsFor], ["Participants tab", "Jan 2027 Participants"], ["Scoreboard", "https://plus.wikitree.com/Challenges/ConnectAThon/202701/User.htm"]],
        "Jan 2027 Participants": [["WikiTree ID", "Name", "Team", "Email", "Captain"], ["Tester-1", "Tess Tester", "Test Trees", "tess@example.com", ""], ["Oak-3", "Olive Oak", "Test Trees", "olive@example.com", ""],
            ["Elm-5", "Ed Elm", "Test Trees", "", ""], ["Pine-4", "Pat Pine", "Nor’easters", "pat@example.com", ""]],
    });

    const answer = (value, status = 200) => ({ getResponseCode: () => status, getContentText: () => JSON.stringify(value) });
    const RealDate = Date;
    class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [state.now])); } static now() { return state.now; } }
    const format = (d, zone, f) => {
        const o = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((p) => [p.type, p.value]));
        const H = +o.hour;
        if (f === "H") return String(H);
        if (f === "EEE d MMM, h a") return `${o.weekday} ${o.day} ${o.month}, ${H % 12 || 12} ${H < 12 ? "AM" : "PM"}`;
        if (f === "EEE d MMM, HH:mm") return `${o.weekday} ${o.day} ${o.month}, ${o.hour}:${o.minute}`;
        return `${o.year} ${o.month} ${o.day} ${o.hour}:${o.minute}`;
    };
    const context = vm.createContext({
        Intl, Date: FakeDate, console: { log: (t) => state.logs.push(t), error: (e) => state.errors.push(String(e?.message || e)) },
        PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }) },
        CacheService: { getScriptCache: () => ({ get: (k) => { const c = cache.get(k); return c && c.until > state.now ? c.v : null; }, put: (k, v, s = 600) => cache.set(k, { v, until: state.now + s * 1000 }) }) },
        LockService: { getScriptLock: () => ({ tryLock: () => { if (state.locked) return false; state.locked++; return true; }, releaseLock: () => { state.locked = 0; } }) },
        SpreadsheetApp: { openById: bookHandle, flush: () => {}, create: (name) => { const key = randomUUID(); books.set(key, { name, tabs: [{ name: "Sheet1", grid: [] }] }); return bookHandle(key); } },
        DriveApp: {
            createFolder: () => { const key = randomUUID(); folders.set(key, new Map()); return { getId: () => key }; },
            getFolderById: (key) => ({ getFilesByName: (n) => { const b = folders.get(key).get(n); let left = b ? 1 : 0; return { hasNext: () => left > 0, next: () => { left--; return { getSize: () => b.length, getBlob: () => ({ getContentType: () => "image/png", getBytes: () => b }) }; } }; } }),
        },
        Utilities: { getUuid: () => randomUUID(), formatDate: format, base64Encode: (b) => Buffer.from(b).toString("base64") },
        ContentService: { MimeType: { JSON: "json" }, createTextOutput: (text) => ({ text, setMimeType() { return this; } }) },
        UrlFetchApp: { fetch: (url, { payload }) => {
            if (url.startsWith("https://plus.wikitree.com/Challenges/ConnectAThon/202701/")) {
                state.boardAsked++;
                return state.boardDown ? answer({}, 404) : { getResponseCode: () => 200, getContentText: () => boardPage(/Team\.htm/.test(url) ? ["Test Trees", "Nor'easters"] : ["Tess", "Olive", "Pat"]) };
            }
            if (state.wikitreeDown) return answer({}, 503);
            if (payload.action === "clientLogin") { // one use each: "code-for-Tester-1"
                const m = String(payload.authcode).match(/^code-for-(.+)$/);
                return answer({ clientLogin: m ? { result: "Success", username: m[1], userid: 1 } : { result: "Error" } });
            }
            const resultByKey = {}, people = {};
            payload.keys.split(",").forEach((k, i) => {
                const p = PEOPLE[k];
                resultByKey[k] = p ? { Id: i + 1 } : { status: "Invalid profile", Id: null };
                if (p) people[i + 1] = { Id: i + 1, Name: k, RealName: p[0], LastNameCurrent: p[1], IsMember: p[2] };
            });
            return answer([{ status: "", resultByKey, people }]);
        } },
    });
    vm.runInContext(code, context, { filename: "marathon-desk.gs" });
    context.setup();
    const grid = (name) => [...books.values()].flatMap((b) => b.tabs).find((t) => t.name === name).grid;
    const post = (body) => JSON.parse(context.doPost({ postData: { contents: JSON.stringify(body) } }).text);
    return {
        state, post, grid, context, addHeadshot: (name, bytes) => folders.get(props.get("HEADSHOTS_ID")).set(name, bytes),
        as: (who) => { const token = post({ action: "login", authcode: `code-for-${who}` }).token; return (action, body = {}) => post({ ...body, action, token }); },
    };
}
