// The Connect-a-Thon's help page (Help:Connect-a-Thon), as wiki markup to paste over the whole page.
// The wording is the page's own (July 2026), with the dates, status line, captains wanted, divisions,
// prize rules, and archive table filled in for the marathon.
import { dayMonthYear, weekdayDayMonth, parseISO } from "../dates.js";
import { readTsv } from "./sheet.js";
import { teamKey } from "./registration.js";

/** Which version of the page: worked out from today's date unless one is picked. */
export const PHASES = [
    ["auto", "Today's (worked out from the date)"],
    ["before", "Before registration opens"],
    ["open", "Registration open"],
    ["closed", "Registration closed, starting soon"],
    ["running", "Under way"],
    ["ended", "Ended"],
];

export function phaseFor(d, today, picked = "auto") {
    if (picked && picked !== "auto") return picked;
    if (today < d.reg) return "before";
    if (today <= d.close) return "open";
    if (today < d.start) return "closed";
    if (today < d.end) return "running";
    return "ended";
}

/** The teams with no captain at the last Connect-a-Thon (XVIII), plus EuroVines. Seamróga agus Fòghnain is off the list:
 *  it has a captain for XIX. */
export const CONNECT_WANTED = [
    "*[[Space:Little_Team_On_The_Prairie|Little Team on the Prairie]] '''United States''' ([[Project:Kansas|Kansas]], [[Project:Nebraska|Nebraska]], [[Project:North Dakota|North Dakota]], [[Project:Oklahoma|Oklahoma]], [[Project:South Dakota|South Dakota]], [[Project:Texas|Texas]], [[Project:Montana|Montana]], [[Project:Wyoming|Wyoming]], [[Project:Colorado|Colorado]]) <!-- Captains: [[Member-1035|Captain31]] & [[Member-1036|Captain30]] -->",
    "*[[Space:Team_AUSTRIA|Team Austria]] '''Austria'''. <!-- Captain: [[Member-1037|Captain06]] -->",
    "* [[Space:The_Eurovines|EuroVines]] '''Europe'''",
    "* [[Space:French_Fries|French Fries]] '''France'''",
    "* [[Space:Southern_Cross_Stars|Southern Cross Stars]] ('''Australia'''). <!-- Captain: [[Member-1038|Captain24]] -->",
    "* [[Space:Welsh_Dragons|Welsh Dragons]] ('''Wales''') <!-- Captains: [[Member-1039|Captain33]] & [[Member-1023|Captain26]] -->",
].join("\n");

/** Past Connect-a-Thons: [event cell, teams, badge page id, badged, participated, scoreboard code, profiles]. Add each new one after its wrap-up. */
const ARCHIVE = [
    ["Connect-a-Thon I", 24, 442, 418, 404, "2019", 60680],
    ["[[Help:Connect-a-Thon/2020|Connect-a-Thon II]]", 26, 443, 512, 452, "2020", 60123],
    ["[[Space:Connect-a-Thon_2021|Connect-a-Thon III]]", 27, 444, 573, 529, "2021", 74637],
    ["[[Space:Connect-a-Thon_January_2022|Connect-a-Thon IV]]", 30, 526, 735, 659, "202201", 85825],
    ["[[Space:Connect-a-Thon_April_2022|Connect-a-Thon V]]", 33, 556, 756, 676, "202202", 84388],
    ["[[Space:Connect-a-Thon_July_2022|Connect-a-Thon VI]]", 32, 557, 679, 624, "202203", 87731],
    ["[[Space:Connect-a-Thon_January_2023|Connect-a-Thon VII]]", 35, 527, 767, 719, "202301", 95624],
    ["[[Space:Connect-a-Thon_April_2023|Connect-a-Thon VIII]]", 34, 563, 739, 654, "202302", 76995],
    ["[[Space:Connect-a-Thon July 2023|Connect-a-Thon IX]]", 39, 564, 833, 774, "202303", 95575],
    ["[[Space:Connect-a-Thon January 2024|Connect-a-Thon X]]", 37, 528, 754, 703, "202401", 98937],
    ["[[Space:Connect-a-Thon April 2024|Connect-a-Thon XI]]", 40, 565, 741, 663, "202402", 88908],
    ["[[Space:Connect-a-Thon July 2024|Connect-a-Thon XII]]", 38, 566, 707, 642, "202403", 89894],
    ["[[Space:Connect-a-Thon XIII|Connect-a-Thon XIII]]", 42, 643, 830, 740, "202501", 101850],
    ["[[Space:Connect-a-Thon XIV|Connect-a-Thon XIV]]", 41, 644, 770, 667, "202502", 78477],
    ["[[Space:Connect-a-Thon XV|Connect-a-Thon XV]]", 40, 645, 662, 597, "202503", 79632],
    ["[[Space:Connect-a-Thon XVI|Connect-a-Thon XVI]]", 43, 649, 739, 674, "202601", 80336],
    ["[[Space:Connect-a-Thon XVII|Connect-a-Thon XVII]]", 41, 650, 675, 620, "202602", 75651],
    ["[[Space:Connect-a-Thon XVIII|Connect-a-Thon XVIII]]", 40, 651, 681, 625, "202603", 66906],
];

/** The last Connect-a-Thon in the archive: { name, teams, badged, took, profiles }. */
export const lastConnect = () => { const r = ARCHIVE[ARCHIVE.length - 1]; return { name: r[0].replace(/.*\|([^\]]+)\]\]$/, "$1"), teams: r[1], badged: r[3], took: r[4], profiles: r[6] }; };

/** The fewest and most people ever badged (registered) for a Connect-a-Thon: { low: { name, n }, high: { name, n } }. */
export function registeredRange() {
    const all = ARCHIVE.map((r) => ({ name: r[0].replace(/.*\|([^\]]+)\]\]$/, "$1"), n: r[3] })).sort((a, b) => a.n - b.n);
    return { low: all[0], high: all[all.length - 1] };
}

const archiveCells = ([event, teams, id, badged, took, code, profiles]) => [
    "|-", `|align=center|${event}`, `|align=center|${teams}`,
    `|align=center|[https://www.wikitree.com/index.php?title=Special:Badges&id=${id} ${badged}]`,
    `|align=center|${took}`, `|align=center|[https://plus.wikitree.com/Challenges/ConnectAThon/${code}/User.htm ${profiles}]`,
].join("\n");

/** A finished marathon's row from what was typed in its Help page tab, or null when it isn't filled in. */
export function archiveRow(d, v) {
    const nums = [v.arcTeams, v.arcBadged, v.arcTook, v.arcProfiles].map((x) => String(x || "").replace(/[^\d]/g, ""));
    if (nums.some((n) => !n)) return null;
    const [teams, badged, took, profiles] = nums;
    return [
        "|-", `|align=center|[[Space:${d.name}|${d.name}]]`, `|align=center|${teams}`,
        `|align=center|${d.badges ? `[${d.badges} ${badged}]` : badged}`,
        `|align=center|${took}`, `|align=center|[${d.tracker} ${profiles}]`,
    ].join("\n");
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];

/** The tracker's Teams tab, pasted -> { divisions: [{ div, low, high, teams }], problem } */
export function readDivisions(text) {
    const rows = readTsv(text || "").map((r) => r.map((c) => c.trim()));
    const head = rows.findIndex((r) => r.some((c) => /^team$/i.test(c)) && r.some((c) => /^div/i.test(c)));
    if (head < 0) return { divisions: [], problem: text.trim() ? "That doesn't look like the tracker's Teams tab: there is no heading row with Team and Div." : "" };
    const names = rows[head].map((c) => c.toLowerCase());
    const at = { team: names.findIndex((c) => c === "team"), div: names.findIndex((c) => /^div/.test(c)), members: names.findIndex((c) => /^members/.test(c)) };
    const by = new Map();
    for (const r of rows.slice(head + 1)) {
        const team = r[at.team] || "", div = (r[at.div] || "").toUpperCase();
        if (!team || !ROMAN.includes(div)) continue;
        const n = Number(r[at.members]);
        if (!by.has(div)) by.set(div, []);
        by.get(div).push({ team, n: Number.isFinite(n) ? n : null });
    }
    const divisions = ROMAN.filter((r) => by.has(r)).map((div) => {
        const list = by.get(div).sort((a, b) => a.team.localeCompare(b.team));
        const sizes = list.map((t) => t.n).filter((n) => n !== null);
        return { div, low: sizes.length ? Math.min(...sizes) : null, high: sizes.length ? Math.max(...sizes) : null, teams: list.map((t) => t.team) };
    });
    return { divisions, problem: divisions.length ? "" : "No teams with a division (I, II, III ...) found under the headings. Registration may not have closed yet." };
}

/** "15 to 18 January 2027", or the whole of each date when the month or year differs. */
export function dateRange(start, end) {
    const a = parseISO(start), b = parseISO(end);
    return a.y === b.y && a.m === b.m ? `${a.d} to ${dayMonthYear(end)}` : `${dayMonthYear(start)} to ${dayMonthYear(end)}`;
}

const g2g = (id) => String(id || "").match(/\d{5,}/)?.[0] || "";

/**
 * The whole page.
 * opts: { phase, teams (from the captains sheet, if loaded), next ({ name, dates, help } or null), rows (archive rows for earlier marathons in the kit) }
 */
export function helpPage(d, v, opts = {}) {
    const notes = [];
    if (d.kind !== "connect") return { text: "", notes: [`The ${d.word}'s help page isn't in the kit yet. Only the Connect-a-Thon's is.`] };
    const phase = opts.phase || "open";
    const year = d.start.slice(0, 4);
    const after = (p) => ["before", "open", "closed", "running", "ended"].indexOf(phase) >= ["before", "open", "closed", "running", "ended"].indexOf(p);
    const scoreboard = `[${d.tracker} ${d.name} Scoreboard]`;
    const startWhen = `8 AM ET (${d.startText.match(/\((.*)\)/)[1]})`;
    const endWhen = `8 AM ET (${d.endText.match(/\((.*)\)/)[1]})`;
    const closeFull = `${weekdayDayMonth(d.close)} ${d.close.slice(0, 4)}`;

    // The status box at the top.
    let status;
    if (phase === "before") status = `${d.name} is ${dateRange(d.start, d.end)}. Registration opens ${weekdayDayMonth(d.reg)}.`;
    else if (phase === "open") status = `Registration is open for ${d.name}, ${dateRange(d.start, d.end)}!<br>{{Register}} by midnight ET on ${closeFull}.`;
    else if (phase === "closed") status = `Registration for ${d.name} has closed.<br>The marathon starts at ${startWhen} on ${weekdayDayMonth(d.start)}!`;
    else if (phase === "running") status = `${d.name} is under way until ${endWhen} on ${weekdayDayMonth(d.end)}!<br>Follow along on the ${scoreboard}.`;
    else {
        const id = g2g(v.highlightsId);
        if (!id) notes.push("Put the highlights post's number in the box below, or the status line keeps [HIGHLIGHTS POST].");
        const next = opts.next;
        if (!next) notes.push("There's no next marathon in the kit yet. Fill in [NEXT MARATHON].");
        status = `${d.name} has ended. Check out the highlights ${id ? `{{G2GLink|${id}}}` : "[HIGHLIGHTS POST]"}<br>Join us for ${next ? `${next.help ? `[[${next.help.replace("https://www.wikitree.com/wiki/", "")}|${next.name}]]` : `the ${next.name}`}, ${next.dates}!` : "[NEXT MARATHON]!"}`;
    }

    // Teams that need a captain, with the captains sheet checked if its teams are loaded.
    const wanted = (v.wanted ?? CONNECT_WANTED).split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
    if (opts.teams && opts.teams.length && !after("closed")) {
        const known = new Map(opts.teams.map((t) => [teamKey(t.name), t]));
        for (const line of wanted) {
            const name = (line.match(/\|([^\]]+)\]\]/) || [])[1] || line.replace(/^\*\s*/, "");
            const t = known.get(teamKey(name));
            if (t && !t.waiting) notes.push(`${name} is under Captains wanted, but a captain said yes in the captains sheet. Take it off the list.`);
            else if (t) notes.push(`${name} is under Captains wanted, and the captains sheet has a captain who hasn't answered yet. Take it off if one says yes.`);
        }
    }
    const captainsWanted = after("closed")
        ? []
        : ["The following teams do not have a captain for the current challenge and will not be participating unless a captain volunteers:", ...wanted];

    // Divisions: listed only once registration has closed.
    const got = readDivisions(v.divisions || "");
    let divisions;
    if (!after("closed")) {
        divisions = ["Team Divisions: We split teams into divisions based on size. This enables teams to take the top place in their division as well as overall or with the team average.", "The divisions for this event will be listed here after registration closes."];
    } else if (got.divisions.length) {
        const n = got.divisions.length;
        divisions = [`Team Divisions: We split teams into ${WORDS[n] || n} divisions based on size. This enables teams to take the top place in their division as well as overall or with the team average.`, "Here is the breakout for this event:", ""];
        for (const x of got.divisions) {
            const size = x.low === null ? "" : x.low === x.high ? ` (${x.low} Members)` : ` (${x.low}-${x.high} Members)`;
            divisions.push(`*Division ${x.div}${size}`, ...x.teams.map((t) => `** ${t}`));
        }
    } else {
        if (got.problem) notes.push(got.problem);
        notes.push("Paste the tracker's Teams tab in the Divisions box to list the divisions.");
        divisions = ["Team Divisions: We split teams into divisions based on size. This enables teams to take the top place in their division as well as overall or with the team average.", "Here is the breakout for this event:", "", "[DIVISIONS]"];
    }

    const qId = g2g(v.questionId);
    const questions = qId
        ? `If you have participation questions, please post them on the {{G2GLink|${qId}}} discussion thread, or in {{G2G}} using the tag {{Tag Link|connect-a-thon}}.`
        : `If you have participation questions, please post them in {{G2G}} using the tag {{Tag Link|connect-a-thon}}.${after("ended") ? "" : " A general discussion thread will be coming soon."}`;

    const rows = [...ARCHIVE.map(archiveCells), ...(opts.rows || [])];
    if (phase === "ended") {
        const own = archiveRow(d, v);
        if (own) rows.push(own);
        else notes.push(`Fill in this marathon's numbers below to add its row to the Archives table.`);
    }

    notes.push(`Check that the winner badge is named connect_a_thon_winner_${year} before you save the page.`);
    notes.push("The German page (Help:De:Connect-a-Thon) isn't made here.");

    const text = [
        `<div class="lang-help-navigator">Language: [[Help:Connect-a-Thon|en]] | [[Help:De:Connect-a-Thon|de]]</div>`,
        "[[Category:Connect-a-Thon]]",
        `<span id="summary" class="large">The 72-hour Connect-a-Thon is one of our biggest events. Our mission: bring the world closer together by adding missing people on our tree. It's like adding missing pieces to a puzzle. The more pieces of the puzzle we add, the more we all connect on our [[Help:Collaborative Family Tree|single family tree]].</span>`,
        "",
        `<div class="status green"><span class="large">${status}</span></div>`,
        "",
        `{{Image|file=${d.logo || "WikiTree_Images-30.png"}`, "|align=r", "|size=300", "}}",
        "",
        `== Registration {{Badge|${v.badge || "[PARTICIPANT BADGE]"}}} ==`,
        "",
        "{{Register}} in advance to have your contributions counted for a team and to be eligible for [[#Prizes|prize drawings]]. Anyone can register. Just make sure you have signed the [[Special:Honor Code|Honor Code]] first.",
        "",
        `The cut-off date for registration ${after("closed") ? "was" : "is"} midnight (Eastern) on ${closeFull}. After registration closes, the participant badge will be awarded to you.`,
        "",
        "'''Note:''' The Team Captain will have your email address so they can communicate with you. If you do not want your teammates to see your email address, please do not register.",
        "",
        "== Schedule ==",
        "",
        after("running")
            ? `${d.name} ${phase === "ended" ? "ran" : "runs"} from ${startWhen} on '''${weekdayDayMonth(d.start)} ${year}''' until ${endWhen} on '''${weekdayDayMonth(d.end)} ${d.end.slice(0, 4)}'''. Here is a '''[https://www.timeanddate.com/worldclock/converter.html time zone calculator]''' to find the corresponding times in your part of the world.`
            : `${d.name} will start on Friday morning at ${startWhen}, '''${dayMonthYear(d.start)}''', and run until Monday at ${endWhen}, '''${dayMonthYear(d.end)}'''. Here is a '''[https://www.timeanddate.com/worldclock/converter.html time zone calculator]''' to find the corresponding times in your part of the world.`,
        "",
        "'''Video chats and hangouts:'''",
        "",
        "We host video chats for those who want to watch or participate.",
        "",
        "There are '''[[Help:Challenge_Hangouts#YouTube_Livecasts|YouTube LiveCasts]]''' every four hours throughout the weekend to cheer each other on and draw [[#Prizes|prize winners]].",
        "",
        "There are also '''[[Help:Challenge_Hangouts#Zoom_Hangouts|Zoom Hangouts]]''' at 1 PM and 9 PM ET on Friday, Saturday, and Sunday. These are casual hangouts where you can come and work on your profiles alongside others. You can be on-camera or off, chatty or quiet. It's up to you. It's another fun opportunity to connect with other WikiTreers during the event.",
        "",
        "Subscribe to our [https://calendar.google.com/calendar?cid=NmliZzFvbmllN2QxcDVmZDFjanM0ajZucTBAZ3JvdXAuY2FsZW5kYXIuZ29vZ2xlLmNvbQ Google Calendar] to have them on your calendar.",
        "",
        "== Teams ==",
        "",
        "For fun and support, participants are divided into teams. See the {{Register}} post for the teams.",
        "",
        "=== Captains wanted! ===",
        "",
        "Would you like to lead a team? Teams can be organized around anything. See [[Help:Team Captains]].",
        ...(captainsWanted.length ? ["", ...captainsWanted] : []),
        "",
        "=== Splitting teams and team divisions ===",
        "",
        "When a team reaches more than 50 members, they will be asked to split the team. The team captain can decide how to divide the team, or contact the [[Help:Events_Coordinator|Event Coordinators]].",
        "",
        ...divisions,
        "",
        "== Participation ==",
        "{{Image|file=WikiTree_Images_New-19.png", "|align=r", "|size=143", "|caption=Add missing puzzle pieces", "}}",
        "Our goal is to connect more people on our single family tree by adding missing relatives to existing profiles.",
        "",
        "=== Scoring ===",
        "",
        "Scores are '''tracked automatically'''. You do not need to use the [[Help:Challenge Tracker|Challenge Tracker]] or manually keep track of anything.",
        "",
        "Creating any new profile counts as one point, with just two exceptions:",
        "# If you create a profile with [https://www.wikitree.com/wiki/Special:EditFamily no relationship] to any other profile, it does not count.",
        "# If you create a profile for a [[Help:Living People|living person]], it does not count.",
        "",
        "Only new profiles are counted. New relationships between profiles are not counted.",
        "",
        "For scoring, it doesn't matter if the new profiles are [[Help:Connected|connected to the \"Big Tree\"]]. They just need to be connected to another profile on WikiTree. Every missing family member we add increases the chances of connecting people on our Big Tree.",
        "",
        "All profiles you add must have at least one [[Help:Reliable_Sources|reliable source]].",
        "",
        `During the event, see the ${scoreboard}. This is updated every five minutes by [[Help:WikiTree_Plus|WikiTree+]]. You can see scores by individual participant and team. The "normalized" column shows the total team score divided by the number of team members. You can also watch the profiles being added on [https://www.wikitree.com/index.php?title=Special:NetworkFeed&connectathon=1 this feed].`,
        "",
        "=== Ideas for where to start ===",
        "",
        "You can start anywhere! Here are some ideas.",
        "",
        "Many members use the Connect-a-Thon to grow their own [[Help:Connection_Count|CC7]] (connection count within seven degrees). See [[Help:Connection_Counts#How_to_increase_your_count|How to increase your CC7]].",
        "",
        "You could browse [[Special:Unconnected|Unconnected Profiles]]. This will list people on [[Special:WatchedList|your Watchlist]] who are not yet connected to the [[Help:Connected|Big Tree]]. You could also see people with your surname.",
        "",
        "Your team may also have suggestions. Some teams work together on groups of profiles.",
        "",
        "No matter where you start, it's highly recommended that you consider using the [[Space:WikiTree Sourcer|WikiTree Sourcer]]. The Sourcer makes it super easy to create great profiles.",
        "",
        "== Prizes ==",
        "",
        `We award special "${year} Connect-a-Thon" items as prizes. Choices include a t-shirt, mug, notebook, or mousepad.`,
        "",
        "We draw prize winners at random during the [[Help:Challenge_Hangouts|YouTube livecasts]], from registered participants who have added profiles in the four hours before each livecast. You don't need to be watching to win, but you do need to {{register}}. We'll email each winner after the marathon.",
        "",
        "Participants may not win more than one WikiTree prize within a six-month period. This includes prizes given during marathon weekends such as the Connect-a-Thon, and during [[Space:Friday_Night_Bingo|Bingo]] and other [[Help:Challenges|challenges]]. [[Help:Badges and Points|Badges]] and [[Help:Stickers|stickers]] are not limited.",
        "",
        `== Badges for Winners {{Badge|connect_a_thon_winner_${year}}} ==`,
        "",
        `In addition to the participation badge, the top winners will get the ${year} Connect-a-Thon winner badge. These winners will include:`,
        "",
        "* The top 10 winners overall.",
        "* Everyone on the winning team who participated (overall, by average and by division).",
        "",
        "== Questions? ==",
        "",
        "If you have problems with registration, contact the [[Help:Events_Coordinator|Event Coordinators]].",
        "",
        questions,
        "",
        "== Archives ==",
        '{| border="1" class="wikitable sortable"',
        "!align=center|Event", "!align=center|Teams", "!align=center|Badged", "!align=center|Participated", "!align=center|Profiles",
        ...rows,
        "|}",
    ].join("\n");
    return { text, notes };
}
