// The Connect-a-Thon help page, in each of its versions.
import test from "node:test";
import assert from "node:assert/strict";
import { EVENTS, derive } from "../js/events.js";
import { emptyPart } from "../js/state.js";
import { phaseFor, helpPage, readDivisions, archiveRow, CONNECT_WANTED, dateRange } from "../js/blocks/helppage.js";

const v = (i, change = {}) => ({ ...emptyPart(EVENTS[i]).v, ...change });
const d = (i, change = {}) => derive(EVENTS[i], v(i, change));
const TEAMS_TAB = [
    "#\tTeam\tDiv\tMembers\tSpace page\tDiscord channel\tG2G chat\tHelp page line\tWinners",
    "1\tBanyan Tree\tI\t4\tSpace:Banyan_Tree\t\t\t** Banyan Tree\t",
    "2\tAppalachia Roots\tIII\t31\tSpace:Appalachia_Team\t\t\t** Appalachia Roots\t",
    "3\tEuroVines\tI\t8\t\t\t\t** EuroVines\t",
    "4\tTree Nuts\tII\t12\t\t\t\t** Tree Nuts\t",
    "5\tKiwi Crew\tIII\t20\t\t\t\t** Kiwi Crew\t",
].join("\n");

test("help page: which version, by date", () => {
    const x = d(0);
    assert.deepEqual(["2026-12-12", "2026-12-14", "2027-01-13", "2027-01-14", "2027-01-16", "2027-01-18"].map((t) => phaseFor(x, t)), ["before", "open", "open", "closed", "running", "ended"]);
    assert.equal(phaseFor(x, "2026-12-12", "open"), "open");
});

test("help page: Connect-a-Thon XIX while registration is open", () => {
    const { text, notes } = helpPage(d(0), v(0), { phase: "open" });
    assert.match(text, /Registration is open for Connect-a-Thon XIX, 15 to 18 January 2027!<br>\{\{Register\}\} by midnight ET on Wednesday, 13 January 2027\./);
    assert.match(text, /== Registration \{\{Badge\|connect_a_thon_xix\}\} ==/);
    assert.match(text, /The cut-off date for registration is midnight \(Eastern\) on Wednesday, 13 January 2027\./);
    assert.match(text, /will start on Friday morning at 8 AM ET \(13:00 UTC\), '''15 January 2027''', and run until Monday at 8 AM ET \(13:00 UTC\), '''18 January 2027'''/);
    assert.match(text, /at 1 PM and 9 PM ET on Friday, Saturday, and Sunday/);
    assert.ok(text.includes(CONNECT_WANTED));
    assert.match(text, /EuroVines\]\] '''Europe'''/);
    assert.doesNotMatch(text, /Seamróga/);
    assert.match(text, /will be listed here after registration closes/);
    assert.doesNotMatch(text, /\*Division I|five divisions|be in the chat to win|corrresponding|—/);
    assert.match(text, /"2027 Connect-a-Thon" items/);
    assert.match(text, /\{\{Badge\|connect_a_thon_winner_2027\}\}/);
    assert.match(text, /\[https:\/\/plus\.wikitree\.com\/Challenges\/ConnectAThon\/202701\/User\.htm Connect-a-Thon XIX Scoreboard\]/);
    assert.match(text, /Connect-a-Thon XVIII\]\]\n\|align=center\|40\n.*681\]\n\|align=center\|625\n.*202603\/User\.htm 66906\]\n\|\}$/);
    assert.match(text, /A general discussion thread will be coming soon\./);
    assert.ok(notes.some((n) => /winner_2027/.test(n)));
});

test("help page: summer times, and the questions post", () => {
    const { text } = helpPage(d(2), v(2, { questionId: "https://www.wikitree.com/g2g/2100123/questions" }), { phase: "open" });
    assert.match(text, /8 AM ET \(12:00 UTC\)/);
    assert.match(text, /on the \{\{G2GLink\|2100123\}\} discussion thread/);
    assert.match(text, /connect_a_thon_xx\}\}/);
});

test("help page: the captains sheet checks the Captains wanted list", () => {
    const teams = [{ name: "French Fries", waiting: true }, { name: "Welsh Dragons", waiting: false }];
    const { notes } = helpPage(d(0), v(0), { phase: "open", teams });
    assert.ok(notes.some((n) => /Welsh Dragons .* said yes/.test(n)));
    assert.ok(notes.some((n) => /French Fries .* hasn't answered/.test(n)));
});

test("help page: divisions once registration closes", () => {
    const got = readDivisions(TEAMS_TAB);
    assert.deepEqual(got.divisions.map((x) => [x.div, x.low, x.high, x.teams.join(",")]), [["I", 4, 8, "Banyan Tree,EuroVines"], ["II", 12, 12, "Tree Nuts"], ["III", 20, 31, "Appalachia Roots,Kiwi Crew"]]);
    const { text } = helpPage(d(0), v(0, { divisions: TEAMS_TAB }), { phase: "closed" });
    assert.match(text, /We split teams into three divisions based on size/);
    assert.match(text, /\*Division I \(4-8 Members\)\n\*\* Banyan Tree\n\*\* EuroVines\n\*Division II \(12 Members\)\n\*\* Tree Nuts\n\*Division III \(20-31 Members\)/);
    assert.match(text, /Registration for Connect-a-Thon XIX has closed/);
    assert.match(text, /registration was midnight/);
    assert.doesNotMatch(text, /do not have a captain/);
    const none = helpPage(d(0), v(0), { phase: "closed" });
    assert.match(none.text, /\[DIVISIONS\]/);
    assert.ok(none.notes.some((n) => /Divisions box/.test(n)));
    assert.match(readDivisions("Team\tDiv\tMembers\nA\t\t3").problem, /No teams with a division/);
});

test("help page: after the marathon, with the archive row and the next marathon", () => {
    const nums = { highlightsId: "2101234", arcTeams: "39", arcBadged: "700", arcTook: "640", arcProfiles: "70,123" };
    const { text, notes } = helpPage(d(0), v(0, nums), { phase: "ended", next: { name: "Clean-a-Thon VI", dates: "16 to 19 April 2027", help: "" } });
    assert.match(text, /Connect-a-Thon XIX has ended\. Check out the highlights \{\{G2GLink\|2101234\}\}<br>Join us for the Clean-a-Thon VI, 16 to 19 April 2027!/);
    assert.match(text, /\|align=center\|\[\[Space:Connect-a-Thon XIX\|Connect-a-Thon XIX\]\]\n\|align=center\|39\n\|align=center\|\[https:\/\/www\.wikitree\.com\/index\.php\?title=Special:Badges&b=connect_a_thon_xix 700\]\n\|align=center\|640\n\|align=center\|\[https:\/\/plus\.wikitree\.com\/Challenges\/ConnectAThon\/202701\/User\.htm 70123\]\n\|\}$/);
    assert.match(text, /Connect-a-Thon XIX ran from 8 AM ET/);
    assert.ok(!notes.some((n) => /Archives/.test(n)));
    const row = archiveRow(d(0), v(0, nums));
    const july = helpPage(d(2), v(2), { phase: "open", rows: [row] }).text;
    assert.ok(july.includes(row));
    assert.equal(archiveRow(d(0), v(0)), null);
    assert.ok(helpPage(d(0), v(0), { phase: "ended" }).notes.some((n) => /HIGHLIGHTS POST|NEXT MARATHON|Archives/.test(n)));
});

test("help page: only the Connect-a-Thon's for now", () => {
    const out = helpPage(d(1), v(1), { phase: "open" });
    assert.equal(out.text, "");
    assert.match(out.notes[0], /isn't in the kit yet/);
});

test("help page: date ranges", () => {
    assert.equal(dateRange("2027-01-15", "2027-01-18"), "15 to 18 January 2027");
    assert.equal(dateRange("2027-04-30", "2027-05-03"), "30 April 2027 to 3 May 2027");
});

test("help page: the marathon's own logo, from its WikiTree file name", async () => {
    const { logoFile, EVENTS, derive } = await import("../js/events.js");
    const { emptyPart, fromSaved } = await import("../js/state.js");
    assert.equal(logoFile("https://www.wikitree.com/photo.php/a/ab/WikiTree_Event_Images-66.png"), "WikiTree_Event_Images-66.png");
    assert.equal(logoFile("WikiTree_Event_Images-65.png"), "WikiTree_Event_Images-65.png");
    assert.deepEqual(EVENTS.map((e) => [e.name, e.logo]), [["Connect-a-Thon XIX", "WikiTree_Event_Images-65.png"], ["Clean-a-Thon VI", "WikiTree_Event_Images-66.png"], ["Connect-a-Thon XX", "WikiTree_Event_Images-67.png"], ["Source-a-Thon XII", "WikiTree_Event_Images-72.png"]]);
    const v = emptyPart(EVENTS[0]).v;
    assert.ok(helpPage(derive(EVENTS[0], v), v, { phase: "open" }).text.includes("{{Image|file=WikiTree_Event_Images-65.png\n|align=r\n|size=300\n}}"));
    const old = fromSaved({ parts: { "clean-2027": { v: { name: "Clean-a-Thon 2027" } } } });
    assert.equal(old.parts["clean-2027"].v.name, "Clean-a-Thon VI");
});

test("help page: each past Connect-a-Thon links to its own badge page", () => {
    const { text } = helpPage(d(0), v(0), { phase: "open" });
    const ids = [...text.matchAll(/Special:Badges&id=(\d+) /g)].map((m) => Number(m[1]));
    assert.equal(ids.length, 18);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(ids.slice(-4), [645, 649, 650, 651]);
});
