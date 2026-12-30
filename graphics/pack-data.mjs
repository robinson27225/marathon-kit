// Everything the marathon pack needs, worked out by the kit itself, so the pictures always match the kit.
// Run: node pack-data.mjs EVENT_ID [saved-kit-file.json]   (prints JSON; make_pack.py runs this for you)
// With no saved file, the kit's own starting values are used (October 2026's hosts, no post numbers).
import fs from "node:fs";
import { findEvent, derive } from "../page/js/events.js";
import { freshState, fromSaved } from "../page/js/state.js";
import { socialPlan, episodes, daySchedule, packCode, SOCIAL_KINDS } from "../page/js/blocks/social.js";
import { lastConnect } from "../page/js/blocks/helppage.js";
import { readHosts } from "../page/js/blocks/hangouts.js";
import { dayMon, weekdayName, addDays } from "../page/js/dates.js";
import { PHASES } from "../page/js/steps.js";

const [id, file] = process.argv.slice(2);
const event = findEvent(id);
if (!event) { console.error(`No marathon called ${id}`); process.exit(2); }
let state = freshState();
if (file) state = fromSaved(JSON.parse(fs.readFileSync(file, "utf8")), state);
const part = state.parts[id];
const d = derive(event, part.v);
// On a picture a link can't be clicked, so a wiki page shows as its name (Help:Connect-a-Thon); a G2G post as its short address.
const display = (url) => url.includes("/wiki/") ? decodeURIComponent(url.replace(/^.*\/wiki\//, "")) : url.replace(/^https:\/\/www\./, "").replace(/^wikitree/, "WikiTree");
const hosts = [];
for (const s of part.slots) for (const x of [...readHosts(s.lead), ...readHosts(s.cohosts)]) if (!x.star && !hosts.includes(x.name)) hosts.push(x.name);

console.log(JSON.stringify({
    id, name: d.name, word: d.word, kind: d.kind, code: packCode(d), year: d.start.slice(0, 4),
    numeral: (d.name.match(/\s(\S+)$/) || ["", ""])[1], mission: SOCIAL_KINDS[d.kind].mission, short: SOCIAL_KINDS[d.kind].short,
    start: d.start, end: d.end, reg: d.reg, close: d.close,
    startDay: `${weekdayName(d.start)} ${dayMon(d.start)}`, endDay: `${weekdayName(d.end)} ${dayMon(d.end)}`, closeDay: `${weekdayName(d.close)} ${dayMon(d.close)}`,
    startUtc: d.startText.replace(/.*\((.*)\)$/, "$1"),
    // Pictures name the help page, never a G2G post (a link on a picture can't be clicked).
    signUp: d.help ? display(d.help) : "WikiTree.com", hangouts: "Help:Challenge_Hangouts", help: d.help ? display(d.help) : "",
    regKnown: Boolean(d.help),
    coversDay: addDays(d.start, PHASES.flatMap((p) => p.steps).find((x) => x.id === "live-create").at),
    plan: socialPlan(d, part.v, part.slots, part.teams.map((t) => t.name)).map(({ code, date, files, title, waits }) => ({ code, date, files, title, waits })),
    episodes: episodes(d, part.slots),
    days: [0, 1, 2].map((n) => daySchedule(d, part.slots, n)),
    teams: part.teams.map((t) => t.name),
    hosts,
    last: d.kind === "connect" ? lastConnect() : null,
    total: String(part.v.arcProfiles || "").replace(/[^\d]/g, ""),
    savedFile: file || "",
}, null, 1));
