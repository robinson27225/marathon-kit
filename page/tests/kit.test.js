import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { EVENTS, derive, monthBefore, keyDates } from "../js/events.js";
import { PHASES } from "../js/steps.js";
import { buildChecklist, todayList, waitingFor } from "../js/checklist.js";
import { GROUPS, byName, teamKey, readTeamLinks, answerLink, readCaptains, regTitle, regBody, regTeamList, teamAnswer, chatLines } from "../js/blocks/registration.js";
import { freshState, fromSaved, toSaved, exportText, importText, emptyPart, emptyTeam, load, save } from "../js/state.js";
import { VERSION, RELEASED } from "../js/config.js";
import { weekdayName } from "../js/dates.js";
import { toHtml, toPlain } from "../js/richtext.js";

const root = new URL("../", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), "utf8");
const d = (i, change = {}) => derive(EVENTS[i], { ...emptyPart(EVENTS[i]).v, ...change });
const starter = () => importText(fs.readFileSync(new URL("tests/fixtures/teams.json", root), "utf8"), freshState());

test("dates of the four 2027 marathons", () => {
    const got = EVENTS.map((e, i) => [e.name, d(i).start, d(i).end, d(i).reg, d(i).close]);
    assert.deepEqual(got, [
        ["Connect-a-Thon XIX", "2027-01-15", "2027-01-18", "2026-12-14", "2027-01-13"],
        ["Clean-a-Thon VI", "2027-04-16", "2027-04-19", "2027-03-15", "2027-04-14"],
        ["Connect-a-Thon XX", "2027-07-16", "2027-07-19", "2027-06-14", "2027-07-14"],
        ["Source-a-Thon XII", "2027-10-01", "2027-10-04", "2027-08-30", "2027-09-29"],
    ]);
    for (const e of EVENTS) assert.equal(weekdayName(e.start), "Friday");
    EVENTS.forEach((e, i) => assert.deepEqual([weekdayName(d(i).reg), weekdayName(d(i).close), weekdayName(d(i).end)], ["Monday", "Wednesday", "Monday"]));
});

test("a month before the last day of a long month", () => {
    assert.equal(monthBefore("2027-03-31"), "2027-02-28");
    assert.equal(monthBefore("2027-01-15"), "2026-12-15");
});

test("8 AM ET in UTC, winter and summer", () => {
    assert.equal(d(0).startText, "Friday, 15 January 2027, at 8 AM ET (13:00 UTC)");
    assert.equal(d(0).endText, "Monday, 18 January, at 8 AM ET (13:00 UTC)");
    assert.match(d(2).startText, /12:00 UTC/);
});

test("tracker addresses", () => {
    assert.deepEqual(EVENTS.map((e, i) => d(i).tracker.replace("https://plus.wikitree.com/Challenges/", "")), ["ConnectAThon/202701/User.htm", "CleanAThon/2027/User.htm", "ConnectAThon/202702/User.htm", "SourceaThon/2027/User.htm"]);
});

test("the post number is read from a number or a whole address", () => {
    assert.equal(d(0, { regId: "https://www.wikitree.com/g2g/2123456/have-you-registered" }).regUrl, "https://www.wikitree.com/g2g/2123456");
    assert.equal(d(0, { regId: "2123456" }).regUrl, "https://www.wikitree.com/g2g/2123456");
    assert.equal(d(0).regUrl, "");
});

test("checklist: ids are unique, what a step waits for exists, and it comes first", () => {
    const all = PHASES.flatMap((p) => p.steps);
    assert.equal(new Set(all.map((s) => s.id)).size, all.length);
    EVENTS.forEach((e, i) => {
        const steps = buildChecklist(d(i)).flatMap((p) => p.steps);
        steps.forEach((s, n) => {
            assert.ok(s.due <= s.end, s.id);
            for (const need of s.needs) {
                const at = steps.findIndex((x) => x.id === need);
                assert.ok(at >= 0 && at < n, `${e.id}: ${s.id} comes after ${need}`);
                assert.ok(steps[at].due <= s.due, `${e.id}: ${need} is due before ${s.id}`);
            }
            for (const l of s.links) assert.match(l.href, /^https:\/\//);
        });
        for (const s of all) for (const need of s.needs || []) assert.ok(all.some((x) => x.id === need), need);
    });
});

test("only the Source-a-Thon has donated prizes and bibs, and nobody posts Did you win a prize", () => {
    const ids = (i) => buildChecklist(d(i)).flatMap((p) => p.steps).map((s) => s.id);
    for (const i of [0, 1, 2]) for (const id of ["prizes-collect", "bibs", "source-wrap"]) assert.ok(!ids(i).includes(id), id);
    for (const id of ["prizes-collect", "bibs", "source-wrap"]) assert.ok(ids(3).includes(id), id);
    for (const i of [0, 1, 2, 3]) assert.ok(ids(i).includes("draws"));
    assert.doesNotMatch(read("js/steps.js"), /did you win/i);
});

test("every line of the timeline has a step", () => {
    // Each job in the timeline Azure gave, and the step that covers it.
    const covered = {
        "collect prizes": "prizes-collect", "email captains": "captains-ask", "update G2G post as they reply": "captains-update", "space page and chat": "team-pages", "help page": "help-page", "captain badges": "captain-badges", "merchandise": "merch",
        "open registration": "reg-post", "Register template": "reg-template", "monitor sign-ups": "reg-watch",
        "Zooms on calendar and pages": "zoom-list", "19 livecasts": "live-create", "livecasts on calendar and pages": "live-list", "recruit hosts": "hosts-find", "host walk-through": "hosts-zoom", "How To livecast": "how-to",
        "splitting reminder": "split-remind", "split teams": "split-do", "teams on help page": "help-teams", "participant badge": "badge-first", "badge emails": "emails-first",
        questions: "post-questions", spread: "post-spread", selfie: "post-selfie", guess: "post-guess", "links to Discord and Host Tasks": "links-share", "video descriptions": "live-descriptions",
        "close registration": "reg-close", "switch pin and help link": "pin-switch", "clean up list": "list-final", "badge new people": "badge-last", "new badge emails": "emails-last", divisions: "divisions", bibs: "bibs", "Discord roles": "discord-roles", "drawing tool": "drawing-tool", "event email": "email-all",
        "daily email": "daily-email", "watch questions": "watch-questions", "tracker down": "tracker-watch", draws: "draws", "email winners": "email-winners",
        archive: "archive", highlights: "highlights", "winner badges": "winner-badges", "guess winner": "guess-winner", "move winners": "winners-move", "Source-a-Thon pages": "source-wrap",
    };
    const ids = new Set(PHASES.flatMap((p) => p.steps).map((s) => s.id));
    for (const [job, id] of Object.entries(covered)) assert.ok(ids.has(id), job);
});

test("Today on 11 December 2026", () => {
    const list = buildChecklist(d(0));
    const t = todayList(list, {}, "2026-12-11");
    assert.deepEqual(t.late.map((s) => s.id), ["calendar", "team-pages", "help-page", "captain-badges"]);
    assert.deepEqual(t.now.map((s) => s.id), ["captains-update"]);
    assert.deepEqual(t.next.map((s) => s.id), ["graphics-reg", "tracker-setup", "reg-post", "reg-answers", "reg-links", "reg-template", "reg-pin", "reg-watch", "badge-first", "emails-first"]);
    assert.deepEqual(t.others.map((s) => s.id), ["captains-ask", "merch"]);
    assert.equal(todayList(list, { calendar: true }, "2026-12-11").late.length, 3);
});

test("a job that goes on for a while is due now until it ends", () => {
    const list = buildChecklist(d(0));
    const ids = (day, k) => todayList(list, {}, day)[k].map((s) => s.id);
    assert.ok(ids("2026-12-20", "now").includes("reg-watch"));
    assert.ok(ids("2027-01-13", "now").includes("reg-watch"));
    assert.ok(ids("2027-01-14", "late").includes("reg-watch"));
});

test("what a step waits for goes away when it is done", () => {
    const list = buildChecklist(d(0));
    const step = list.flatMap((p) => p.steps).find((s) => s.id === "reg-post");
    assert.deepEqual(waitingFor(step, list, {}).map((s) => s.id), ["captains-update", "team-pages", "graphics-reg"]);
    assert.deepEqual(waitingFor(step, list, { "team-pages": true, "captains-update": true, "graphics-reg": true }), []);
});

test("a Connect-a-Thon draws one name at each livecast, and captains' lists are not emailed", () => {
    const step = (i, id) => buildChecklist(d(i)).flatMap((p) => p.steps).find((s) => s.id === id);
    assert.match(step(0, "draws").text, /^Draw one name/);
    assert.match(step(3, "draws").text, /^Draw three names/);
    assert.equal(step(0, "captains-draft"), undefined);
    assert.equal(step(0, "captains-final"), undefined);
    assert.equal(step(0, "badge-first").when, "Tue 15 Dec to Wed 13 Jan");
});

test("Thursday's jobs are in working order", () => {
    const ids = buildChecklist(d(3)).find((p) => p.id === "thu").steps.map((s) => s.id);
    const order = ["reg-close", "list-final", "badge-last", "emails-last", "divisions", "email-all"];
    assert.deepEqual(ids.filter((x) => order.includes(x)), order);
});

test("registration post", () => {
    const s = starter();
    const p = s.parts["connect-2027-01"];
    const out = regBody(p.v, p.teams, d(0, p.v));
    assert.equal(regTitle(d(0)).text, "Have you registered for Connect-a-Thon XIX yet?");
    assert.match(out.text, /starts Friday, 15 January 2027, at 8 AM ET \(13:00 UTC\), and runs until Monday, 18 January, at 8 AM ET \(13:00 UTC\)\./);
    assert.match(out.text, /Registration closes at midnight ET on Wednesday, 13 January\./);
    for (const t of p.teams) assert.ok(!out.text.includes(`* ${t.name}`), `${t.name} is in the comment, not the post`);
    assert.doesNotMatch(out.text, /Country Teams/);
    assert.match(out.text, /Please do not select any team answer as the "Best Answer"/);
    const list = regTeamList(p.v, p.teams);
    assert.ok(list.notes.some((n) => /aren't links yet/.test(n)));
    for (const t of p.teams) assert.ok(list.text.includes(`* ${t.name}`), t.name);
    assert.match(list.text, /^\*\*Country Teams\*\*/);
    const heads = list.text.split("\n").filter((l) => l.startsWith("**")).map((l) => l.replace(/\*/g, ""));
    assert.deepEqual(heads, GROUPS.map((g) => `${g} Teams`), "grouped by type, in this order");
    for (const g of GROUPS) {
        const names = p.teams.filter((t) => t.group === g).sort(byName).map((t) => t.name);
        const at = list.text.indexOf(`**${g} Teams**`);
        const shown = list.text.slice(at).split("\n").slice(1).filter((l) => l.startsWith("* ")).slice(0, names.length).map((l) => l.slice(2).replace(/ \(.*\)$/, ""));
        assert.deepEqual(shown, names, `${g} teams A to Z`);
    }
    assert.deepEqual([{ name: "" }, { name: "tree Nuts" }, { name: "Banyan Tree" }, { name: "Éire" }].sort(byName).map((t) => t.name), ["Banyan Tree", "Éire", "tree Nuts", ""]);
    assert.doesNotMatch(out.text, /undefined|NaN|\[GOAL\]/);
    assert.ok(regBody(p.v, p.teams, d(1)).notes.some((n) => /\[GOAL\]/.test(n)));
});

test("team links from the bookmark, spelled its way", () => {
    const p = starter().parts["connect-2027-01"];
    const url = (n) => `https://www.wikitree.com/g2g/2123456/have-you#a${n}`;
    const bookmarkNames = p.teams.map((t) => ({ "Musty, Dusty Team": "Musty Dusty", Eurovines: "EuroVines", "Team L'Chaim": "Team L’Chaim", "Nor'Easters": "Nor'easters" }[t.name] || t.name));
    const teamLinks = [`Unsure\t${url(1)}`, ...bookmarkNames.map((n, i) => `${n}\t${url(i + 2)}`)].join("\n");
    const out = regBody({ ...p.v, teamLinks }, p.teams, d(0));
    const list = regTeamList({ ...p.v, teamLinks }, p.teams);
    assert.equal((list.text.match(/^\* \[/gm) || []).length, p.teams.length);
    assert.match(out.text, /\[comment here with a few words\]\(https/);
    assert.ok(!out.notes.some((n) => /isn't a link/.test(n)), out.notes.join());
    assert.ok(!list.notes.some((n) => /link/.test(n)), list.notes.join());
    assert.equal(readTeamLinks("nonsense\nTeam\thttps://example.com/x").size, 0);
    // G2G shows 20 answers a page, so a link must say which answer to show.
    assert.match(list.text, /\(https:\/\/www\.wikitree\.com\/g2g\/2123456\/have-you\?show=(\d+)#a\1\)/);
    assert.doesNotMatch(list.text, /have-you#a/);
    const fixed = "https://www.wikitree.com/g2g/2119717/have-you-registered?show=2119843#a2119843";
    assert.equal(answerLink("https://www.wikitree.com/g2g/2119717/have-you-registered#a2119843"), fixed);
    assert.equal(answerLink(fixed), fixed, "already right");
    assert.equal(answerLink("https://www.wikitree.com/g2g/2119717/have-you-registered?start=20#a2119843"), fixed);
    assert.equal(teamKey("Musty, Dusty Team"), teamKey("Musty Dusty"));
});

test("team answers", () => {
    const p = starter().parts["connect-2027-01"];
    assert.equal(p.teams.length, 40);
    assert.deepEqual(GROUPS.map((g) => p.teams.filter((t) => t.group === g).length), [16, 12, 12]);
    for (const t of p.teams) {
        const out = teamAnswer(t);
        assert.deepEqual(out.notes, [], t.name);
        assert.match(toPlain(out.text), /- comment here to join/);
        assert.match(toHtml(out.text), /<ul><li>Captains?: <a href="https:\/\/www\.wikitree\.com\/wiki\//);
        assert.equal(readCaptains(t.captains).length, t.captains.split(/\), /).length, t.name);
        assert.doesNotMatch(out.text, /undefined|\(Project:|\(Space:/);
    }
    assert.equal(teamAnswer({ ...emptyTeam(), name: "X" }).notes.length, 3);
    assert.match(teamAnswer(p.teams[0]).text, /Captains: \[Tester 1\]\(\S+Tester-1\), \[Tester 2\]\(\S+\) & \[Tester 3\]/);
});

test("formatted text: bold, pictures, links, and nothing unsafe", () => {
    assert.equal(toHtml("**[A](https://x.y)** - b"), '<p><strong><a href="https://x.y">A</a></strong> - b</p>');
    assert.match(toHtml("![A picture](https://x.y/a.png)b"), /<img src="https:\/\/x\.y\/a\.png" alt="A picture"/);
    assert.equal(toHtml("<script>"), "<p>&lt;script&gt;</p>");
});

test("a link can only be a web or email address", () => {
    assert.equal(toHtml("[Discord](javascript:alert`1`)"), "<p>Discord</p>");
    assert.match(toHtml("[Write](mailto:a@example.com)"), /<a href="mailto:/);
});

test("an empty or wrong start date falls back to the kit's own", () => {
    for (const start of ["", "2027-02-31"]) assert.equal(d(0, { start }).start, EVENTS[0].start);
});

test("every request the bookmarks make to WikiTree has the app ID", () => {
    for (const name of ["marathon-signups", "badge-emails", "guess-total"]) {
        const code = fs.readFileSync(new URL(`../../bookmarks/${name}.js`, import.meta.url), "utf8");
        for (const line of code.split("\n").filter((l) => /await get\(base|await get\(new URL|fetch\(`|url\.search = /.test(l))) assert.match(line, /marathonkit/, `${name}: ${line.trim()}`);
        assert.doesNotMatch(code, /MarathonKit/, name);
    }
});

test("the sign-ups bookmark finds people in the sheet who are no longer signed up on the post", () => {
    const txt = fs.readFileSync(new URL("../../bookmarks/marathon-signups.txt", import.meta.url), "utf8");
    const code = decodeURIComponent(txt.trim().split("\n").pop().replace(/^javascript:/, ""));
    const goneFrom = new Function(`${code.match(/const goneFrom = .*;/)[0]} return goneFrom;`)();
    const there = new Map([["Example-1", { teams: ["A"] }], ["Example-2", { joining: false }], ["Example-3", { joining: true }]]);
    const sheet = { "Example-1": "A", "Example-2": "A", "Example-3": "", "Example-4": "B", "Example-5": "B", "Example-6": null };
    assert.deepEqual(goneFrom(sheet, there, ["Example-5"]), ["Example-2", "Example-4", "Example-6"]);
});

test("saving and opening", () => {
    const s = starter();
    s.parts["connect-2027-01"].checked.calendar = true;
    s.parts["connect-2027-01"].notes.calendar = "x";
    s.parts["source-2027"].v.regId = "2123456";
    s.event = "source-2027";
    const back = importText(exportText(s), freshState());
    assert.deepEqual(back, s);
    const box = new Map();
    const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
    assert.equal(save(storage, s), true);
    assert.deepEqual(load(storage), s);
    assert.throws(() => importText("not json", freshState()), /can't be opened/);
    assert.throws(() => importText('{"app":"challenge-kit","challenge":{}}', freshState()), /isn't a Marathon Kit file/);
    for (const bad of [null, [], { parts: 5 }, { parts: { "connect-2027-01": { v: { start: 5 }, teams: [null, { name: 5 }], checked: { a: "x" } } } }]) assert.deepEqual(fromSaved(bad).parts["connect-2027-01"], emptyPart(EVENTS[0]));
});

test("opening the starter file leaves the other marathons alone", () => {
    const s = freshState();
    s.parts["source-2027"].checked.calendar = true;
    const next = importText(fs.readFileSync(new URL("tests/fixtures/teams.json", root), "utf8"), s);
    assert.equal(next.parts["source-2027"], s.parts["source-2027"]);
    assert.equal(Object.keys(toSaved(next).parts).length, 4);
});

test("nothing private is in the files to upload", () => {
    const files = ["index.html", "captains.html", "hosts.html", "css/app.css", ...fs.readdirSync(new URL("js/", root), { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => `js/${f}`)];
    for (const f of files) {
        // The public WikiTree Events calendar (already on the help page) is the one long id allowed, and
        // Events@WikiTree.com (already on Help:Challenge Hangouts) is the one address allowed.
        // The Marathon Desk script's web app address may be in config.js: it isn't a secret, since the script checks every request.
        const text = read(f).replace(/LIVE_DESK_URL = "https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec"/, "").replace(/hash: "[0-9a-f]{64}"/, "").replace(/integrity="sha384-[\w+/=]+"/, "").replaceAll("cid=NmliZzFvbmllN2QxcDVmZDFjanM0ajZucTBAZ3JvdXAuY2FsZW5kYXIuZ29vZ2xlLmNvbQ", "").replaceAll("Events@WikiTree.com", "")
            .replace(/"[0-9a-f]\/[0-9a-f]{2}\/[^"\s]+\.(?:png|jpe?g)"/g, ""); // WikiTree picture paths, such as "8/82/Team_A_Rose_By_Any_Other_Name_-_Source-a-Thon-3.png"
        assert.doesNotMatch(text, /docs\.google\.com|script\.google\.com|[\w.]+@[\w-]+\.\w{2,}|Docs:|[A-Za-z0-9][A-Za-z0-9_-]{43,}/, f);
        assert.doesNotMatch(text, /—/, `${f} has an em dash`);
    }
});

test("version and key dates", () => {
    assert.equal(JSON.parse(read("package.json")).version, VERSION);
    assert.ok(read("CHANGELOG.md").includes(`## ${VERSION} (${RELEASED})`));
    assert.equal(keyDates(d(0)).length, 6);
});

// ---------------------------------------------------------------- captains sheet and a later opening day
import { readTsv, readSheetTeams } from "../js/blocks/sheet.js";

test("reads Google Sheets' copied text, with quoted cells", () => {
    assert.deepEqual(readTsv('a\t"two\nlines"\t"say ""hi"""\nb\t\t'), [["a", "two\nlines", 'say "hi"'], ["b", "", ""]]);
});

test("reads the For the kit tab, joins teams that share a name, and flags teams with no yes", () => {
    const tab = [
        "Marathon\tSource-a-Thon XI\tPick the marathon",
        "",
        "Team\tKind\tNote\tFocus\tPicture\tName\tPage\tDiscord\tG2G chat\tContact\tContact link\tCaptains\tCaptains in",
        'Irish Seanchaithe\tCountry\t\t"Focus: Ireland\n""Craic"""\t\tSeamróga agus Fòghnain\tSpace:S\thttps://discord.com/channels/1/2\t\tDiscord\t\tAnn Able (Able-1)\tWaiting',
        "Twisted Thistles\tCountry\tScotland\tFocus: Scotland\tpic\tSeamróga agus Fòghnain\tSpace:S\thttps://discord.com/channels/1/2\t2077330\tDiscord\t\tBea Baker (Baker-2), Ann Able (Able-1)\tYes",
        "Tree Nuts\tNon-Regional\t\tFocus: All profiles\t\tTree Nuts\tSpace:Tree_Nuts\thttps://discord.com/channels/1/3\t\tEmail\t\tCal Carter (Carter-3)\tWaiting",
        "Nobody\tUSA\t\t\t\tNobody\t\t\t\t\t\t\t",
    ].join("\n");
    const got = readSheetTeams(tab);
    assert.equal(got.marathon, "Source-a-Thon XI");
    assert.equal(got.problem, "");
    assert.deepEqual(got.teams.map((t) => t.name), ["Seamróga agus Fòghnain", "Tree Nuts"]);
    const s = got.teams[0];
    assert.equal(s.captains, "Ann Able (Able-1), Bea Baker (Baker-2)");
    assert.equal(s.details, 'Focus: Ireland\n"Craic"');
    assert.equal(s.note, "Scotland");
    assert.equal(s.picture, "pic");
    assert.equal(s.waiting, false);
    assert.equal(s.chat, "2077330");
    assert.equal(got.teams[1].contact, "Email");
    assert.deepEqual(got.waiting, ["Tree Nuts"]);
    assert.match(readSheetTeams("hello").problem, /heading row/);
});

test("each team's preferred contact, and its own G2G chat", () => {
    const t = (more) => chatLines({ ...emptyTeam(), discord: "https://discord.com/channels/1/2", ...more });
    assert.deepEqual(t({}).lines, ["* Primary chat method: [Discord](https://discord.com/channels/1/2)"]);
    assert.deepEqual(t({ chat: "2077330" }).lines, ["* Primary chat method: [Discord](https://discord.com/channels/1/2)", "* [Team chat on G2G](https://www.wikitree.com/g2g/2077330)"]);
    assert.deepEqual(t({ contact: "Email" }).lines, ["* Primary chat method: email"]);
    assert.deepEqual(t({ contact: "Signal", contactLink: "https://signal.group/#x" }).lines, ["* Primary chat method: [Signal](https://signal.group/#x)"]);
    assert.deepEqual(t({ contact: "G2G", chat: "https://www.wikitree.com/g2g/5" }).lines, ["* Primary chat method: [G2G team chat](https://www.wikitree.com/g2g/5)"]);
    assert.equal(t({ contact: "G2G" }).notes.length, 1);
    assert.deepEqual(chatLines(emptyTeam()).notes, ["This team has no chat method."]);
    // A team saved before 0.3.0 kept its Discord link, or a word such as email, in "chat".
    const old = fromSaved({ parts: { "connect-2027-01": { teams: [{ name: "A", chat: "https://discord.com/channels/9/9" }, { name: "B", chat: "email" }] } } }).parts["connect-2027-01"].teams;
    assert.deepEqual(old.map((x) => [x.discord, x.contact, x.chat]), [["https://discord.com/channels/9/9", "", ""], ["", "email", ""]]);
});

test("a later opening day: the post goes up on the Monday, hidden, and is unhidden that day", () => {
    const late = d(0, { regOpen: "2026-12-16" });
    assert.deepEqual([late.post, late.reg, late.hidden], ["2026-12-14", "2026-12-16", true]);
    const steps = buildChecklist(late).flatMap((p) => p.steps);
    const due = (id) => steps.find((s) => s.id === id).due;
    assert.deepEqual(["reg-post", "reg-hide", "reg-unhide", "reg-template", "reg-pin", "reg-watch"].map(due), ["2026-12-14", "2026-12-14", "2026-12-16", "2026-12-16", "2026-12-16", "2026-12-17"]);
    assert.equal(d(0).hidden, false);
    assert.ok(!buildChecklist(d(0)).flatMap((p) => p.steps).some((s) => s.id === "reg-unhide"));
    assert.equal(d(0, { regOpen: "2027-02-01" }).reg, "2026-12-14"); // after the start: ignored
});

test("Guess the Total: set up Thursday, guesses at noon Sunday, total at the wrap-up livecast", () => {
    const steps = new Map(buildChecklist(d(0)).flatMap((p) => p.steps).map((s) => [s.id, s]));
    assert.deepEqual(["post-guess", "divisions", "guess-capture", "guess-total", "guess-winner"].map((id) => [id, steps.get(id).due]), [
        ["post-guess", "2027-01-13"],
        ["divisions", "2027-01-14"],
        ["guess-capture", "2027-01-17"],
        ["guess-total", "2027-01-18"],
        ["guess-winner", "2027-01-19"],
    ]);
    assert.match(steps.get("guess-capture").text, /^At noon ET/);
    assert.deepEqual(steps.get("guess-winner").needs, ["guess-total"]);
});

test("teams: a marathon starts with the last marathon's teams, once", async () => {
    const { freshState, startTeams, fromSaved, toSaved } = await import("../js/state.js");
    const { EVENTS } = await import("../js/events.js");
    const { GROUPS, readCaptains } = await import("../js/blocks/registration.js");
    const state = freshState();
    const [xix, clean] = EVENTS.map((e) => e.id);
    assert.equal(startTeams(state, xix), "Connect-a-Thon XVIII");
    const teams = state.parts[xix].teams;
    assert.equal(teams.length, 37);
    assert.ok(teams.every((t) => t.waiting && !t.posted && GROUPS.includes(t.group) && readCaptains(t.captains).length > 0));
    assert.ok(teams.some((t) => t.name === "Western Red Cedars" && t.captains === "Azure Robinson (Robinson-27225)"));
    assert.equal(startTeams(state, xix), "", "only once");
    teams[0].posted = true;
    teams[0].chat = "2100000";
    assert.equal(startTeams(state, clean), "Connect-a-Thon XIX");
    assert.equal(state.parts[clean].teams[0].posted, false);
    assert.equal(state.parts[clean].teams[0].chat, "");
    assert.notEqual(state.parts[clean].teams[0], teams[0]);
    state.parts[xix].teams = [];
    const back = fromSaved(JSON.parse(JSON.stringify(toSaved(state))));
    assert.equal(startTeams(back, xix), "", "an emptied list stays empty");
    const blank = freshState();
    blank.parts[xix].teams = [{ ...teams[0], name: "" }];
    assert.equal(startTeams(blank, xix), "Connect-a-Thon XVIII", "a blank team added by hand doesn't count");
});

import { teamMember, rememberedMember, rememberMember, isUnlocked, forget } from "../js/gate.js";
import { TEAM } from "../js/config.js";

test("the kit opens for the WikiTree Team's sign-ins, and nobody else's", () => {
    assert.equal(TEAM.length, 12);
    assert.ok(TEAM.every((id) => /^[A-Z][\w-]*-\d+$/.test(id)));
    assert.equal(teamMember(TEAM[0]), TEAM[0]);
    assert.equal(teamMember(` ${TEAM[1].toLowerCase()} `), TEAM[1]);
    for (const id of ["", null, undefined, "Stranger-99", `${TEAM[1]}2`, TEAM[1].replace(/-\d+$/, "")]) assert.equal(teamMember(id), "", String(id));
    const kept = new Map();
    const storage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: (k) => kept.delete(k) };
    assert.equal(rememberedMember(storage), "");
    rememberMember(storage, TEAM[2]);
    assert.equal(rememberedMember(storage), TEAM[2]);
    assert.equal(rememberedMember(storage, [TEAM[3]]), "", "taken off the list");
    assert.equal(isUnlocked(storage), false, "a sign-in isn't the code");
    forget(storage);
    assert.equal(rememberedMember(storage), "");
});

test("the bookmarks read WikiTree IDs with spaces, however the link writes them", () => {
    for (const name of ["marathon-signups", "badge-emails", "guess-total"]) {
        // The installed bookmark itself, not its source
        const txt = fs.readFileSync(new URL(`../../bookmarks/${name}.txt`, import.meta.url), "utf8");
        const code = decodeURIComponent(txt.trim().split("\n").pop().replace(/^javascript:/, ""));
        const idOf = new Function(`${code.match(/const idOf = \(a\) => \{[\s\S]*?\n\};/)[0]} return idOf;`)();
        const id = (href) => idOf({ getAttribute: () => href });
        for (const written of ["Van+der+Ash-6", "Van_der_Ash-6", "Van%20der%20Ash-6", "Van der Ash-6"]) assert.equal(id(`/wiki/${written}`), "Van_der_Ash-6", `${name}: ${written}`);
        if (name !== "badge-emails") assert.equal(id("../user/Van+der+Ash-6"), "Van_der_Ash-6", name);
        assert.equal(id("/wiki/Waeckerl%C3%A9-4"), "Waeckerlé-4", name);
        assert.equal(id("/wiki/O%27Malley-388"), "O'Malley-388", name);
        assert.equal(id("/wiki/Space:Page-1"), null, name);
    }
});
