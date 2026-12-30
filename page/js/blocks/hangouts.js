// The 19 livecasts and 6 Zooms, and the pages that list them: the Host Tasks page, Help:Challenge Hangouts,
// Space:Calendar Challenge Hangouts, and a calendar file. The layouts are the pages' own (Source-a-Thon, October 2026).
// The drawing tool's host code is typed in the kit and saved in the browser only: never put it in this file.
import { ET } from "../config.js";
import { inZone, timeLabel, weekdayName, monthName, dayMonthYear, calendarStamp, icsStamp } from "../dates.js";

const WIKI = "https://www.wikitree.com/wiki/";
const HOUR = 3600000;
export const ZOOM_ID = "12345678901"; // the marathon Zoom, the same every time (already on Help:Challenge Hangouts)
export const DRAW_TOOL = "https://robinson27225.github.io/wikitree-prize-draw/";
const STREAMYARD_TEAM = "https://streamyard.com/teams/YOUR_STREAMYARD_TEAM/broadcasts";
const DISCORD_HOSTS = "https://discord.com/channels/YOUR_DISCORD_SERVER/YOUR_HOSTS_CHANNEL";

/** Hosts by the name used on the pages. admin: a designated WikiTree host, who can go live and end the broadcast. */
export const HOSTS = {
    "Host01": { id: "Member-1009", admin: true, team: true }, "Azure": { id: "Robinson-27225", admin: true, team: true },
    "Host05": { id: "Member-1006", admin: true, team: true }, "Host14": { id: "Member-1007", admin: true, team: true },
    "Host12": { id: "Member-1010", admin: true, team: true }, "Host18": { id: "Member-1004", admin: true, team: true },
    "Host02": { id: "Member-1012" }, "Host03": { id: "Member-1013", admin: true }, "Host04": { id: "Member-1014" },
    "Host06": { id: "Member-1015" }, "Host07": { id: "Member-1016", admin: true }, "Host08": { id: "Member-1017" },
    "Host09": { id: "Member-1018" }, "Host10": { id: "Member-1019", admin: true }, "Host11": { id: "Member-1020" },
    "Host13": { id: "Member-1021" }, "Host15": { id: "Member-1022", admin: true }, "Host16": { id: "Member-1023", admin: true },
    "Host17": { id: "Member-1024" }, "Host19": { id: "Member-1025", admin: true }, "Host20": { id: "Member-1026" },
    "Host21": { id: "Member-1027" }, "Host22": { id: "Member-1028", admin: true }, "Host23": { id: "Member-1029" },
    "Host24": { id: "Member-1030" }, "Host25": { id: "Member-1031", admin: true }, "Host26": { id: "Member-1032" },
    "Host27": { id: "Member-1033" }, "Host28": { id: "Member-1034", admin: true },
};
const HOST_KEYS = new Map(Object.keys(HOSTS).map((k) => [k.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), k]));

/** What differs by kind of marathon on these pages. */
const WORDS = {
    connect: { did: "added", keep: "keep making connections", selfie: "[[Space:Connecting Selfies|Connecting Selfie]]" },
    source: { did: "sourced", keep: "keep adding sources", selfie: "[[Space:Sourcing Selfies|Sourcing Selfie]]" },
    clean: { did: "cleaned", keep: "keep cleaning up profiles", selfie: "[[Space:Cleaning Selfies|Cleaning Selfie]]" },
};

const S = (lead, cohosts, backup, focus, draws, special, stats) => ({ lead, cohosts, backup, focus, draws: String(draws), special, stats, sy: "", yt: "" });
const DIV = (n) => `Top 3 from teams, top 3 from individuals; Division ${n}; Total number`;
const UP = (who) => `Top 3 from teams, top 3 from individuals; Up to ${who}; Total number`;
const october = () => [
    S("Host14", "Host01, Azure", "Azure", "Tip", 0, "Kickoff", ""),
    S("Host07", "Azure, Host14", "Azure", "Question", 2, "", DIV("I")),
    S("Azure", "Host08*", "", "Story", 3, "", DIV("II")),
    S("Host25", "Host20, Host13, Host08*", "", "Tip", 2, "", DIV("III")),
    S("Host25", "Host20, Host09, Host08*", "", "Bingo", 4, "(Midnight Madness)", UP("Lead Host")),
    S("Host01", "Host07, Host08*", "Host07", "Story", 3, "(Host01)", UP("Host")),
    S("Host25", "", "", "Tip", 2, "", DIV("I")),
    S("Host07", "", "", "Question", 2, "", DIV("II")),
    S("Azure", "Host08*", "", "Story", 2, "", DIV("III")),
    S("Host19", "Host13, Host08*", "", "Tip", 2, "", "Top 3 from teams, top 3 from individuals; Team averages; Total number"),
    S("Host25", "Host20, Host19, Host09, Host08*", "", "Question", 2, "(Midnight Madness)", UP("Lead Host")),
    S("Host01", "Host07, Host08*", "Host07", "Story", 2, "(Host01)", UP("Host")),
    S("Host15", "", "", "Tip", 2, "", DIV("I")),
    S("Host25", "Host27", "", "Question", 2, "", "Top 3 from teams; Top 20 individuals; Total number"),
    S("Host15", "Host27, Host08*", "Host25", "Story", 2, "(Host15's Stats Special)", "Host15's stats"),
    S("Host19", "Host27, Host13, Host08*", "Host25", "Tip", 2, "", "Top 3 teams, top 3 individuals; Bottom 10 teams (celebrate them!); Total number"),
    S("Host25", "Host20, Host19, Host09, Host08*", "", "Question", 2, "(Midnight Madness)", "Top 3 teams, top 3 individuals; Up to Lead Host; Total number"),
    S("Host01", "Host07, Host08*", "Host07", "Story", 2, "(Host01)", "Top 3 teams, top 3 individuals; Up to Lead Host; Total number"),
    S("Host14", "Host01, Azure", "Azure", "Tip", 2, "Wrap-up", "Top 10 teams, top 10 individuals; Total number"),
];
/**
 * The 19 slots, filled in as October 2026 had them. Change anyone who isn't hosting this time.
 * October was a Source-a-Thon, with two or more names drawn at each livecast. A Connect-a-Thon and a Clean-a-Thon draw one.
 */
export const defaultSlots = (kind) => october().map((s) => ((kind === "connect" || kind === "clean") && +s.draws > 0 ? { ...s, draws: "1" } : s));
/** True when the draws are still October's, as the kit filled them in for every marathon before 0.15.0. */
export const octoberDraws = (slots) => october().every((s, i) => slots[i].draws === s.draws);
export const SLOT_KEYS = Object.keys(defaultSlots()[0]);

/** A YouTube address or id -> the 11-character id, or "". */
export function youtubeId(text) {
    const t = String(text || "").trim();
    const m = t.match(/(?:youtu\.be\/|[?&]v=|\/live\/|\/shorts\/|\/embed\/)([\w-]{11})/) || t.match(/^([\w-]{11})$/);
    return m ? m[1] : "";
}

/** A StreamYard address or code -> the code, such as ar3bkarzk4, or "". */
export function streamyardCode(text) {
    const t = String(text || "").trim();
    const m = t.match(/streamyard\.com\/([a-z0-9]{6,})\/?$/i) || t.match(/^([a-z0-9]{6,})$/i);
    return m ? m[1].toLowerCase() : "";
}

/** "Name, Name*, Someone (Someone-12)" -> [{ name, id, star, known }] */
export function readHosts(text) {
    return String(text || "").split(/[,;]|\band\b/).map((s) => s.trim()).filter(Boolean).map((s) => {
        const star = /\*\s*$/.test(s);
        const bare = s.replace(/\*\s*$/, "").trim();
        const own = bare.match(/^(.*?)\s*\(([^()\s]+-\d+)\)$/);
        if (own) return { name: own[1], id: own[2], star, known: true, admin: false };
        const key = HOST_KEYS.get(bare.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase());
        return key ? { name: key, id: HOSTS[key].id, star, known: true, admin: Boolean(HOSTS[key].admin) } : { name: bare, id: "", star, known: false, admin: false };
    });
}

// ---- The Livecasts tab of the Marathon Desk sheet, where hosts sign up on hosts.html

const HOST_COLUMNS = ["lead", "cohosts", "backup"];
const KIT_NAMES = new Map(Object.entries(HOSTS).map(([name, x]) => [x.id.toLowerCase(), name]));

/** The 19 rows of hosts, to paste at the first Lead host cell. Everyone has their WikiTree ID, so the sheet knows which Amy. */
export const hostsForSheet = (slots) => slots.map((s) => HOST_COLUMNS.map((k) => readHosts(s[k]).map((x) => `${x.name}${x.id ? ` (${x.id})` : ""}${x.star ? "*" : ""}`).join(", ")).join("\t")).join("\n");

/** This marathon's rows copied from the sheet as readTsv gives them -> { rows, problem }. */
export function readSheetHosts(rows) {
    const body = rows.filter((r) => r.some((c) => c.trim()) && !/^marathon$/i.test(r[0].trim()));
    const whole = body.length > 0 && body.every((r) => r.length >= 7 && /^\d+$/.test(r[1].trim()));
    if (!whole) return { rows: [], problem: "Copy whole rows from the Livecasts tab, from the Marathon column to at least Backup." };
    const byNumber = new Map(body.map((r) => [Number(r[1]), r]));
    if (body.length !== 19 || byNumber.size !== 19 || new Set(body.map((r) => r[0].trim())).size !== 1) return { rows: [], problem: "Copy all 19 rows of one marathon." };
    // The kit's own name for a host it knows ("Host03"), so the pages read as they always have.
    const tidy = (cell) => readHosts(cell).map((x) => { const kit = KIT_NAMES.get(x.id.toLowerCase()); return `${kit || (x.id ? `${x.name} (${x.id})` : x.name)}${x.star ? "*" : ""}`; }).join(", ");
    return { marathon: body[0][0].trim(), rows: Array.from({ length: 19 }, (_, i) => Object.fromEntries(HOST_COLUMNS.map((k, c) => [k, tidy(byNumber.get(i + 1)[4 + c] || "")]))), problem: "" };
}

const hostLink = (x) => `${x.id ? `[[${x.id}|${x.name}]]` : x.name}${x.star ? "*" : ""}`;

/** MediaWiki's section anchors: spaces become _, other characters become .XX (UTF-8). */
export function anchor(heading) {
    let out = "";
    for (const ch of heading.replace(/ /g, "_")) {
        if (/[A-Za-z0-9_\-.:]/.test(ch)) out += ch;
        else for (const b of new TextEncoder().encode(ch)) out += `.${b.toString(16).toUpperCase().padStart(2, "0")}`;
    }
    return out;
}

const h12 = (time) => { const h = +time.slice(0, 2); return { n: h % 12 || 12, pm: h >= 12 }; };
const padded = (time) => { const x = h12(time); return `${String(x.n).padStart(2, "0")}${x.pm ? "PM" : "AM"}`; }; // 08AM
const upper = (time) => { const x = h12(time); return `${x.n}${x.pm ? "PM" : "AM"}`; }; // 8AM
const lower = (time) => { const x = h12(time); return `${x.n}${x.pm ? "pm" : "am"}`; }; // 8am

/** The 19 livecasts, every four hours from the start, with their times worked out. */
export function livecasts(d, slots) {
    return slots.map((s, i) => {
        const ms = d.startMs + i * 4 * HOUR;
        const et = inZone(ms, ET), utc = inZone(ms, "UTC");
        const day = weekdayName(et.iso);
        const first = i === 0, last = i === slots.length - 1;
        // The page's own headings are "Friday October 2 8am ET Kickoff"; the links in the Hangouts table point to them.
        const heading = `${day} ${monthName(et.iso)} ${+et.iso.slice(8)} ${timeLabel(et.time)} ET${s.special.trim() ? ` ${s.special.trim()}` : ""}`;
        const calLabel = first ? `${day} ${upper(et.time)} Kick-off` : last ? `${day} ${upper(et.time)} Wrap-up` : et.time === "00:00" ? `${day} Midnight Madness ET` : et.time === "12:00" ? `${day} Noon ET` : `${day} ${upper(et.time)} ET`;
        const helpLabel = `${upper(et.time)} ET (${lower(utc.time)} UTC)${first ? " Kick-off" : last ? " Wrap Up" : ""}`;
        return { ...s, i, ms, et, utc, day, heading, calLabel, helpLabel, yt: youtubeId(s.yt), sy: streamyardCode(s.sy), lead: readHosts(s.lead), cohosts: readHosts(s.cohosts), backup: readHosts(s.backup) };
    });
}

/** The six Zooms: 1 PM and 9 PM ET on Friday, Saturday, and Sunday. */
export function zooms(d) {
    const out = [];
    for (let day = 0; day < 3; day++) for (const hour of [13, 21]) {
        const ms = d.startMs + (day * 24 + hour - 8) * HOUR;
        const et = inZone(ms, ET);
        out.push({ ms, et, utc: inZone(ms, "UTC"), end: inZone(ms + 2 * HOUR, "UTC"), endEt: inZone(ms + 2 * HOUR, ET), day: weekdayName(et.iso) });
    }
    return out;
}

/** "ConnectAThonXIX", the playlist name the YouTube template uses. */
export const playlistName = (d) => `${d.word.replace(/-a-/i, "A").replace(/[^A-Za-z]/g, "")}${(d.name.match(/\s(\S+)$/) || ["", ""])[1]}`;

/** Things to fix before the pages go up. */
export function checks(list) {
    const notes = [];
    const noYt = list.filter((s) => !s.yt), noSy = list.filter((s) => !s.sy);
    if (noYt.length) notes.push(`${noYt.length} of ${list.length} livecasts have no YouTube link yet.`);
    if (noSy.length) notes.push(`${noSy.length} of ${list.length} livecasts have no StreamYard link yet.`);
    const seen = new Map();
    for (const s of list) for (const [kind, v] of [["YouTube", s.yt], ["StreamYard", s.sy]]) {
        if (!v) continue;
        const key = `${kind}:${v}`;
        if (seen.has(key)) notes.push(`${s.heading} has the same ${kind} link as ${seen.get(key)}.`);
        else seen.set(key, s.heading);
    }
    for (const s of list) {
        if (!s.lead.length) notes.push(`${s.heading} has no lead host.`);
        else if (![...s.lead, ...s.backup].some((x) => x.admin && !x.star)) notes.push(`${s.heading} has no admin host as lead or backup (only an admin host can go live and end the broadcast).`);
        const unknown = [...s.lead, ...s.cohosts, ...s.backup].filter((x) => !x.known).map((x) => x.name);
        if (unknown.length) notes.push(`${s.heading}: no WikiTree ID for ${unknown.join(", ")}. Write it as Name (ID-123).`);
    }
    return notes;
}

const nav = (q) => `([[#Quick Links|top]]${q.hangouts ? " | [[#Hangouts|Hangouts]]" : ""}${q.program ? " | [[#Hangout Program|Program]]" : ""})`;
const NAV_ALL = nav({ hangouts: true, program: true });
const g2gLink = (id) => `{{G2GLink|${String(id || "").match(/\d{5,}/)?.[0] || ""}}}`;

/** The whole Host Tasks page. */
export function hostTasksPage(d, v, slots, shared = {}) {
    const w = WORDS[d.kind];
    const list = livecasts(d, slots);
    const notes = []; // the slot checks show at the top of the tab, so only this page's own are here
    const code = String(shared.hostCode || "").trim();
    if (!code) notes.push("Type the drawing tool's host code in the box above, or the page keeps [HOST CODE].");
    for (const [k, label] of [["questionId", "questions"], ["guessId", "Guess the total"], ["spreadId", "spread the word"], ["selfieId", "selfie"]]) if (!/\d{5,}/.test(v[k] || "")) notes.push(`The ${label} post's number isn't in yet, so its link is empty.`);
    if (d.kind === "clean") notes.push("The Clean-a-Thon has no help page yet, so the Quick Links say Help page without a link.");
    const helpLink = d.help ? `[[${d.help.replace(WIKI, "")}|Help page]]` : "Help page";

    const rows = list.map((s, i) => [
        i % 2 ? '|- style="border: 2px solid black;"' : '|- style="background-color: #D3E9B4; height: 20px;"',
        `|style="border: 2px solid black; background:#77A535;"|${+s.et.iso.slice(8)}`,
        `|[[#${anchor(s.heading)}|${padded(s.et.time)}<br>${padded(s.utc.time)}]]`,
        `|${s.sy ? `[https://streamyard.com/${s.sy} ${s.sy}]` : ""}`,
        `|${s.lead.map(hostLink).join(", ")}${s.lead.length ? " (host)" : ""}<br>co-hosts: ${s.cohosts.map(hostLink).join(", ")}`,
        `|${s.backup.length ? `${s.backup.map(hostLink).join(", ")} (host)` : ""}`,
        `|${s.focus}`,
        `|${+s.draws > 0 ? s.draws : "n/a"}`,
    ].join("\n"));

    const program = list.map((s, i) => {
        const lead = s.lead.map(hostLink).join(", ");
        const stats = s.stats.split(";").map((x) => x.trim()).filter(Boolean).map((x) => `* ${x}`);
        if (i === 0) return [`=== ${s.heading} ===`, `'''Lead Host:''' ${lead}`, "", "'''Welcome (Lead Host)'''", `*Welcome to the ${d.word}`, "*Recognize people in the chat", "", `'''${s.focus}'''<br>`, "Host: <br>", `${s.focus}:`, "", `Each host can share what they are planning to work on during the ${d.word}.`, "", NAV_ALL].join("\n");
        const welcome = [`=== ${s.heading} ===`, `'''Lead Host:''' ${lead} <br>`, "", "'''Welcome (Lead Host)'''<br>", `*Welcome everyone to the ${d.word}.`, "*Introduce yourself and the other hosts.", `*Spend a couple of minutes chatting before getting into the program. (Try to keep the conversation ${d.word} or WikiTree related.)`, "", `Share links listed [[${(d.hostTasks || "").replace(WIKI, "")}#Quick_Links|here]] in the chat throughout the hangout. <br>`, "Host:", ""];
        const statsPart = ["'''Stats'''<br>", "Host:", ...stats, "", "'''Selfies'''<br>", "Host:<br>", "Check for new selfies and share them if there are any.", ""];
        if (i === list.length - 1) return [...welcome, `${d.word} wrap-up chit-chat.`, "", ...statsPart, "'''End (Lead Host)'''", "", NAV_ALL].join("\n");
        const topic = s.focus === "Bingo" ? ["'''Bingo''' <br>", "Host: <br>"] : [`'''${s.focus}''' <br>`, "Host: <br>", `${s.focus}:${i === 1 && s.focus === "Question" ? ` What is the most interesting find / profile that you've ${w.did} this morning?` : ""}`];
        return [...welcome, ...topic, "", ...statsPart,
            "'''Prize'''<br>", "Host announcing the winner(s): <br>", "",
            "Draw the winner(s) on screen and announce them. Remind everyone that to be eligible you must have participated in the marathon within the last 4 hours.", "",
            "Answer questions from the audience.<br>", "Chat with participants.", "",
            "'''End (Lead Host)'''", "*Thank everyone for joining.<br>", `*Encourage everyone to ${w.keep}.<br>`, "*Mention when the next hangout will be.<br>", "*Wish everyone good luck!", "", NAV_ALL].join("\n");
    });

    const text = [
        "[[Category:WikiTree LiveCasts]]",
        '<center><div class="button small">Back to [[Project:Events Committee|Events Committee]]</div></center>',
        "<center>[[Space:Connect-a-Thon Host Tasks|Connect-a-Thon Hosts]] | [[Space:Clean-a-Thon Host Tasks|Clean-a-Thon Hosts]] | [[Space:Source-a-Thon Host Tasks|Source-a-Thon Hosts]]</center>",
        `= ${d.word} Hosts Sheet =`,
        `This list is for the ${d.word} hosts, to make sure that they cover all of the basics.`,
        "== Quick Links ==",
        "* [[Help:Challenge_Hangouts|Hangouts]]",
        `* ${helpLink} & Questions post: ${g2gLink(v.questionId)} & Guess the total post: ${g2gLink(v.guessId)}`,
        `* Spread the word: ${g2gLink(v.spreadId)} & Share a ${w.selfie}? ${g2gLink(v.selfieId)}`,
        "* [[#Prize Drawing|Prize Drawing]]",
        `* [${d.tracker} Scoresheet]`,
        `*'''[${DISCORD_HOSTS} {{blue|#challenge-events}}]''' channel in Hosts category on WikiTree Discord Server`,
        "",
        "== Before the Broadcast ==",
        `* '''Host''': Go into [${STREAMYARD_TEAM} Streamyard] early enough (about 15 minutes) to make sure you can access the WikiTree broadcast list, and check your sound and lighting. If you can't access the WikiTree Streamyard, contact [[Robinson-27225|Azure Robinson]] or [[Member-1007|Captain20]].`,
        "* '''Host''': Check the [[Help:Challenge_Hangouts|Hangout schedule]] to see who is joining you.",
        "* '''Host''': If you want, you can designate one co-host to show comments on the right (admin access needed), so you don't have several people trying to pop up questions or comments at once. You should agree on one person to read stats, and one to announce the prize winners from the random drawings.",
        "=== Prize Drawing ===",
        `#Open [${DRAW_TOOL} WikiTree Prize Draw] (the marathon drawing tool)`,
        `##Enter the host code: ${code || "[HOST CODE]"} then click "Unlock"`,
        `##Check that ${d.word} is picked and LIVE is on. (TEST is for practice: nothing is saved.)`,
        "##Check the livecast number and the number of winners. The tool fills them in.",
        "##Check the studio hosts. Those who signed up for this livecast are added for you, so add anyone else in the studio. They can't win this livecast.",
        "##If you want, open \"Draw settings\" to choose the drum roll, applause, and spin length.",
        '##Click "Continue"',
        "#Share your screen/tab. Be sure to select \"share audio\" as well if you want the sound effects.",
        "",
        "== Start the Broadcast ==",
        "* '''Host''': Click on \"Go Live\" when it is time to start, it will automatically play the intro video",
        "{{Image|file=SIFW-41.png", "|caption=Go Live button(s) in StreamYard", "}}",
        "",
        "===During the Hangout ===",
        "# '''Anyone''': Watch for any inappropriate comments and \"Ban user and delete their comments\" if they occur.",
        "{{Image|file=SIFW-17.png|size=300}}",
        "# '''Host''': Watch for questions that are popped up and answer them as best as you can.",
        "# '''Anyone''': Watch for general comments that are popped up and respond to them.",
        "# '''Anyone''': Share interesting tidbits from the event, since the last hangout",
        "# '''Anyone''': Describe the rules for the prize during the hangout:<br><blockquote>''\"To win you must have participated in the marathon in the last 4 hours.\"''</blockquote>",
        "# '''Anyone''': Click the WikiTree logo to draw. For more than one winner, click \"Draw next winner\", then \"Show all winners\". (Make sure the button at the top right says \"Sound on\".)",
        "# '''Everyone''': Have fun!!!",
        "",
        "=== Wrapping it up ===",
        `* '''Anyone''': Read the current total of profiles ${w.did}`,
        "* '''Host''': Thank everyone for joining, and remind them of when the next hangout is.",
        "* '''Host''': Click on \"End Broadcast\", it will automatically play the outro video. It will still be live for a few seconds so don't say anything right after you end it that you don't want everyone to hear. :-)",
        "{{Image|file=SIFW-42.png", "|caption=End stream button(s) in StreamYard", "}}",
        "",
        "* '''Anyone''': Click \"Prize winners table\" in the drawing tool, then \"Copy to clipboard\", and add the rows to the [[Space:Prize_Winners#Current Prize Winners|Winners table]].",
        "",
        "== Hangouts ==",
        "",
        nav({ program: true }),
        "",
        '{| border="2" class="wikitable sortable" style="text-align:center; width:700;"',
        '|- style="border: 2px solid black; background:#77A535;"',
        "!Day", "!ET<br>UTC", '! align="center"|{{Image|file=StreamYard.jpg|size=30', "|link=https://www.streamyard.com/}}<!---streamyard--->", "!width=400|Hosts", "!Backup", "!Focus", "!Draws",
        ...rows,
        "|}",
        ":''* may be unavailable''",
        "",
        "== Hangout Program ==",
        "We are aiming for the hangouts to be no more than 15 minutes (exceptions: Midnight Madness, Host01' hangouts, Host15's Stats Special)",
        "",
        nav({ hangouts: true }),
        "",
        program.join("\n\n"),
        "",
        "==Hosts==",
        "Anyone can join the stream as a co-host, the more the merrier! Here are the hosts that currently participate:",
        HOSTS_TABLE,
    ].join("\n");
    return { text, notes };
}

const HOSTS_TABLE = `{| border="1"
|- style="border: 2px solid black;"
! align="center" style="border: 2px solid black; background:#77A535;" |Team
|[[Member-1009|Host01]]'''{{Orange|*}}'''{{Blue|*}}
|[[Robinson-27225|Azure]]'''{{Orange|*}}'''{{Blue|*}}
|[[Member-1006|Host05]]'''{{Orange|*}}'''{{Blue|*}}
|[[Member-1007|Host14]]'''{{Orange|*}}'''{{Blue|*}}
|[[Member-1010|Host12]]'''{{Orange|*}}'''{{Blue|*}}
|[[Member-1004|Host18]]'''{{Orange|*}}'''{{Blue|*}}
|- style="border: 2px solid black;"
! align="center" style="border: 2px solid black; background:#77A535;" rowspan=7|Hosts
|[[Member-1012|Host02]]||[[Member-1013|Host03]]{{Blue|*}}||[[Member-1014|Host04]]||[[Member-1015|Host06]]|||[[Member-1016|Host07]]{{Blue|*}}
|-style="border: 2px solid black;"
|style="border: 2px solid black;"|[[Member-1017|Host08]]||[[Member-1019|Host10]]{{Blue|*}}||[[Member-1020|Host11]]||[[Member-1021|Host13]]||[[Member-1022|Host15]]{{Blue|*}}||[[Member-1023|Host16]]{{Blue|*}}
|-style="border: 2px solid black;"
|style="border: 2px solid black;"|[[Member-1024|Host17]]||[[Member-1025|Host19]]{{Blue|*}}||[[Member-1026|Host20]]||[[Member-1027|Host21]]||[[Member-1028|Host22]]{{Blue|*}}||[[Member-1029|Host23]]
|-style="border: 2px solid black;"
|style="border: 2px solid black;"|[[Member-1030|Host24]]||[[Member-1031|Host25]]{{Blue|*}}||[[Member-1032|Host26]]||[[Member-1034|Host28]]{{Blue|*}}
|}

'''{{Orange|*}}''' WikiTree Team member<br>
{{Blue|<nowiki>*</nowiki>}} ''designated WikiTree host''`;

const ytItem = (s, list, label, playlist) => `{{YouTube|${s.yt || "[YOUTUBE ID]"}|${label}|playlist=${playlist}}}`;

/** The whole Help:Challenge Hangouts page. */
export function hangoutsHelpPage(d, v, slots) {
    const list = livecasts(d, slots);
    const playlist = (v.playlistName || "").trim() || playlistName(d);
    const notes = [];
    if (list.some((s) => !s.yt)) notes.push(`${list.filter((s) => !s.yt).length} livecasts still say [YOUTUBE ID].`);
    const url = (v.playlistUrl || "").trim();
    if (!url) notes.push("Put the YouTube playlist's address in the box above, or the page keeps [PLAYLIST LINK].");
    const range = d.start.slice(0, 7) === d.end.slice(0, 7) ? `${+d.start.slice(8)} to ${dayMonthYear(d.end)}` : `${dayMonthYear(d.start)} to ${dayMonthYear(d.end)}`;
    const name = d.help ? `[[${d.help.replace(WIKI, "").replace(/_/g, " ")}|${d.word}]]` : d.word;
    const days = [];
    for (const s of list) {
        let day = days.find((x) => x.iso === s.et.iso);
        if (!day) days.push((day = { iso: s.et.iso, name: s.day, items: [] }));
        day.items.push(`*${ytItem(s, list, s.helpLabel, playlist)}`);
    }
    const zoomLines = zooms(d).map((z) => `* ${z.day} - ${lower(z.et.time)} Eastern/${lower(z.utc.time)} UTC - ${lower(z.endEt.time)} Eastern/${lower(z.end.time)} UTC`);
    const text = [
        "[[Category:Challenges]]", "[[Category:Source-a-Thon]]", "[[Category:Connect-a-Thon]]",
        "== Hangouts ==",
        `Our next ${name} is coming up, it will run from ${range}. We will host live video chats and hangouts throughout the ${d.word}.`,
        "",
        "=== YouTube Livecasts ===",
        "",
        "The following is the live chat/prize schedule. Live chats are live YouTube videos. Click on the link below to view it. You can participate by adding comments or joining in the chat box.",
        "",
        "Note: Times are Eastern Time (ET). Here's a [https://www.worldtimebuddy.com/ time zone converter].",
        "",
        "Follow [https://calendar.google.com/calendar?cid=NmliZzFvbmllN2QxcDVmZDFjanM0ajZucTBAZ3JvdXAuY2FsZW5kYXIuZ29vZ2xlLmNvbQ this Google calendar] to get reminders before each chat and/or '''[https://www.youtube.com/@WikiTreers?sub_confirmation=1 subscribe]''' to our YouTube channel and turn on notifications.",
        "",
        ":''To watch the prior Livecasts again, go to [https://www.youtube.com/channel/UCZtI3gbLwBpk8wIEngV6yqA WikiTree on YouTube]",
        "",
        ":''The host slots will begin filling in soon. If you would like to co-host, send an email to Events@WikiTree.com or send a direct message on discord",
        "",
        `See the [${url || "[PLAYLIST LINK]"} ${d.name} Playlist]`,
        ...days.flatMap((x) => [`==== ${x.name} ====`, `<div style="text-align: left;"><span style="font-size: 18pt">'''${dayMonthYear(x.iso)}'''</span></div><br>`, "", ...x.items.flatMap((it) => [it, ""])]),
        "",
        "=== Zoom Hangouts ===",
        `Join us for these casual hangouts to chat about what we're working on, interesting finds, and more! {{Zoom|${ZOOM_ID}|Marathon Zoom Hangout}}`,
        "",
        ...zoomLines,
    ].join("\n");
    return { text, notes };
}

/** The whole Space:Calendar Challenge Hangouts page (Calendar Event templates, times in UTC). */
export function calendarPage(d, v, slots) {
    // Every event's name has to be unique, so the day and time are the name and the link says what it is.
    const list = livecasts(d, slots);
    const playlist = (v.playlistName || "").trim() || playlistName(d);
    const event = (name, ms, fsp) => ["{{Calendar Event|display={{{1|}}}", `|name=${name}`, "|page=Help:Challenge_Hangouts", "|length=1 hour", `|start=${calendarStamp(ms)}`, "|g2g=", `|fsp=${fsp}`, "}}"].join("\n");
    const text = [
        "[[Category:Calendar]][[Category:Connect-a-Thon]][[Category:Source-a-Thon]]",
        "== WikiTree Events for Challenge Hangouts ==",
        "{{Image|file=WikiTree Images New-15.png |align=c|size=250|label=WikiTree Calendar Logo}}",
        "*[[Help:Calendar]]",
        "*[[Help:Challenge Hangouts]]",
        "=== Livecasts ===",
        ...list.map((s) => event(s.calLabel, s.ms, ytItem(s, list, "Marathon Livecast", playlist))),
        "",
        "=== Hangouts ===",
        ...zooms(d).map((z) => event(`${z.day} ${lower(z.et.time)} ET Session`, z.ms, `{{Zoom|${ZOOM_ID}|Marathon Zoom}}`)),
    ].join("\n");
    const notes = list.some((s) => !s.yt) ? [`${list.filter((s) => !s.yt).length} livecasts still say [YOUTUBE ID].`] : [];
    return { text, notes };
}

const esc = (t) => String(t).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
/** Folds a line to 75 bytes (RFC 5545), without splitting a character. */
export function fold(line) {
    const enc = new TextEncoder();
    const out = [];
    let current = "", bytes = 0;
    for (const ch of line) {
        const b = enc.encode(ch).length;
        if (bytes + b > (out.length ? 74 : 75)) { out.push(current); current = ""; bytes = 0; }
        current += ch;
        bytes += b;
    }
    out.push(current);
    return out.map((l, i) => (i ? ` ${l}` : l)).join("\r\n");
}

/** The livecasts and Zooms as a calendar file to import into the WikiTree Events Google Calendar. */
export function calendarFile(d, slots, now = new Date()) {
    const stamp = icsStamp(now.getTime());
    const page = `${WIKI}Help:Challenge_Hangouts`;
    const ev = (uid, ms, minutes, title, location, description) => ["BEGIN:VEVENT", `UID:${uid}@marathon-kit`, `DTSTAMP:${stamp}`, `DTSTART:${icsStamp(ms)}`, `DTEND:${icsStamp(ms + minutes * 60000)}`, `SUMMARY:${esc(title)}`, `LOCATION:${esc(location)}`, `DESCRIPTION:${esc(description)}`, "END:VEVENT"];
    const slug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Marathon Kit//WikiTree marathons//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    livecasts(d, slots).forEach((s) => lines.push(...ev(`${slug}-live-${s.i + 1}`, s.ms, 60, `${d.name} Livecast: ${s.calLabel}`, s.yt ? `https://youtu.be/${s.yt}` : page, page)));
    zooms(d).forEach((z, i) => lines.push(...ev(`${slug}-zoom-${i + 1}`, z.ms, 120, `${d.name} Zoom Hangout`, `${page}#Zoom_Hangouts`, page)));
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
}
