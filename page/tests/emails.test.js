// The marathon emails script (script/marathon-emails.gs), run outside Google with made-up people.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const code = readFileSync(new URL("../../script/marathon-emails.gs", import.meta.url), "utf8");
const box = {};
vm.runInNewContext(code + "\nthis.lib = { meDates_, meIso_, meContext_, mePlan_, meUrl_ };", box);
const { meDates_, meIso_, meContext_, mePlan_, meUrl_ } = box.lib;

const people = (withBibs) => [
    ["WikiTree ID", "Name", "Team", "Email", "Captain", "Div", "Badged?", "Winner Badge", "Profile", ...(withBibs ? ["Bib#", "Bib Image"] : [])],
    ["Test-1", "Ann One", "Team A", "ann@example.com", "1", "II", "", "", "Profile", ...(withBibs ? ["007", ""] : [])],
    ["Test-2", "Bob Two", "Team A", "bob@example.com", "", "II", "", "", "Profile", ...(withBibs ? ["008", ""] : [])],
    ["Test-3", "Cat Three", "Team A", "", "", "II", "", "", "Profile", ...(withBibs ? ["009", ""] : [])],
    ["Test-4", "Dan Four", "Team B", "dan@example.com", "", "I", "", "", "Profile", ...(withBibs ? ["010", ""] : [])],
];
const captains = [
    ["Team", "Captain", "WikiTree ID", "Email", "Other email", "Area", "In Google Group", "On trusted list", "Badge awarded", "Notes", "Status"],
    ["Team A", "Ann One", "Test-1", "ann@example.com", "ann.other@example.com", "USA", "", "", "", "", "Yes"],
    ["Team C", "Eve Five", "Test-5", "eve@example.com", "", "USA", "", "", "", "", "Waiting"],
];
const teams = [
    ["#", "Team", "Div", "Members", "Space page", "Discord channel", "G2G chat", "Help page line", "Winners"],
    ["1", "Team A", "II", "3", "Space:Team_A", "https://discord.com/channels/1/2", "2090001", "** Team A", ""],
    ["2", "Team B", "I", "1", "Space:Team_B", "", "", "** Team B", ""],
];
const settings = (name, start) => ({
    "Marathon": name, "Participants tab": "2027 Participants", "Number of divisions": "3", "Start date": start, "Signed by": "Azure",
    "Question post": "2090010", "Zoom hangouts post": "2090011", "Selfie post": "2090012", "Guess the total post": "2090013", "Spread the word post": "2090014",
    "Prize total": "$3,500+", "Scoreboard": "https://plus.wikitree.com/Challenges/ConnectAThon/202701/User.htm",
});
const ctxFor = (name, start, withBibs) => meContext_(settings(name, start), (tab) => ({ "2027 Participants": people(withBibs), Captains: captains, Teams: teams })[tab] || null);

test("emails: dates from the start day, in ET with UTC", () => {
    const jan = meDates_("2027-01-15");
    assert.equal(jan.startText, "8 AM ET Friday, 15 January (13:00 UTC)");
    assert.equal(jan.endText, "8 AM ET Monday, 18 January (13:00 UTC)");
    assert.equal(jan.closeText, "Wednesday, 13 January, at midnight ET");
    assert.equal(meDates_("2027-10-01").startText, "8 AM ET Friday, 1 October (12:00 UTC)");
    assert.equal(meIso_("15 January 2027"), "2027-01-15");
    assert.equal(meIso_("January 15, 2027"), "2027-01-15");
    assert.equal(meIso_("2027-04-16"), "2027-04-16");
    assert.equal(meIso_(""), "");
    assert.equal(meUrl_("2090010"), "https://www.wikitree.com/g2g/2090010");
    assert.equal(meUrl_("Space:Team A"), "https://www.wikitree.com/wiki/Space:Team_A");
});

test("emails: Source-a-Thon everyone's email goes to the captain, Bcc the rest, with bibs and no claiming", () => {
    const ctx = ctxFor("Source-a-Thon XII", "2027-10-01", true);
    assert.equal(ctx.problem, undefined);
    const plan = mePlan_(ctx, "everyone");
    assert.equal(plan.blocked, "");
    const a = plan.jobs.find((j) => j.team === "Team A");
    assert.deepEqual([...a.to], ["ann@example.com"]);
    assert.deepEqual([...a.bcc], ["bob@example.com"]);
    assert.equal(a.subject, "Source-a-Thon XII starts tomorrow! (Team list and details)");
    assert.match(a.html, /bibs\/007\.png/);
    assert.match(a.html, /Ann One <strong>\(Captain\)<\/strong>/);
    assert.match(a.html, /\$3,500\+ in door prizes/);
    assert.match(a.html, /Division:<\/strong> II/);
    assert.match(a.html, /each of the three divisions/);
    assert.match(a.html, /https:\/\/www\.wikitree\.com\/g2g\/2090001/);
    assert.doesNotMatch(a.html, /claim your|until the next livecast|—/);
    assert.match(a.html, /nothing to claim/);
    assert.match(a.html, /Zoom hangouts<\/strong> at 1 PM and 9 PM ET on Friday, Saturday, and Sunday/);
    const b = plan.jobs.find((j) => j.team === "Team B");
    assert.deepEqual([...b.to], []);
    assert.deepEqual([...b.bcc], ["dan@example.com"]);
    assert.ok(plan.notes.some((n) => /Team B: no captain/.test(n)));
    assert.ok(plan.notes.some((n) => /1 person has no email/.test(n)));
    assert.ok(plan.notes.some((n) => /Team C: has a captain but nobody signed up/.test(n)));
});

test("emails: captains' lists, with bibs only on the Source-a-Thon's final list", () => {
    const sat = ctxFor("Source-a-Thon XII", "2027-10-01", true);
    const draft = mePlan_(sat, "draft").jobs;
    assert.deepEqual([...draft.map((j) => j.team)], ["Team A"]);
    assert.match(draft[0].html, /Hello, Ann!/);
    assert.match(draft[0].html, /Wednesday, 29 September, at midnight ET/);
    assert.doesNotMatch(draft[0].html, /Bib #/);
    assert.match(draft[0].html, /bob@example\.com/);
    const final = mePlan_(sat, "final").jobs[0].html;
    assert.match(final, /Bib #/);
    assert.match(final, /Division II/);
    assert.match(final, /their race bib and all the event details/);
    const cat = ctxFor("Connect-a-Thon XIX", "15 January 2027", false);
    const catFinal = mePlan_(cat, "final").jobs[0].html;
    assert.doesNotMatch(catFinal, /Bib #|race bib/);
    assert.match(catFinal, /with all the event details/);
    assert.equal(mePlan_(cat, "draft").jobs[0].subject, "Your draft team list for the Connect-a-Thon XIX: Team A");
    const catDraft = mePlan_(cat, "draft").jobs[0].html;
    for (const html of [catDraft, catFinal]) assert.match(html, /marathon-kit\/captains\.html"[^>]*>Marathon Captains page</);
    assert.match(catFinal, /Someone missing\?/);
    assert.doesNotMatch(catDraft, /Someone missing/, "the box isn't open until registration closes");
});

test("emails: Connect-a-Thon rules, and the Clean-a-Thon waits for its own", () => {
    const cat = mePlan_(ctxFor("Connect-a-Thon XIX", "2027-01-15", false), "everyone");
    const html = cat.jobs[0].html;
    assert.equal(cat.blocked, "");
    assert.match(html, /8 AM ET Friday, 15 January \(13:00 UTC\)/);
    assert.match(html, /Profiles for living people don't count/);
    assert.match(html, /ConnectAThon\/202701/);
    assert.match(html, /#ConnectAThon/);
    assert.doesNotMatch(html, /Source-a-Thon|race bib|Bib #/i);
    const clean = mePlan_(ctxFor("Clean-a-Thon VI", "2027-04-16", false), "everyone");
    assert.match(clean.blocked, /\[HOW TO TAKE PART IN THE CLEAN-A-THON\]/);
    assert.equal(mePlan_(ctxFor("Clean-a-Thon VI", "2027-04-16", false), "final").blocked, "");
});

test("emails: refuses when the tracker isn't ready", () => {
    const read = (waiting) => (tab) => ({ "2027 Participants": people(false), Captains: waiting ? [captains[0], ["No captains yet: check the marathon name"]] : captains, Teams: teams })[tab] || null;
    assert.match(meContext_(settings("Connect-a-Thon XIX", "2027-01-15"), read(true)).problem, /allow access/);
    assert.match(meContext_(settings("Connect-a-Thon XIX", ""), read(false)).problem, /Start date/);
    assert.match(meContext_(settings("Bingo", "2027-01-15"), read(false)).problem, /should name the marathon/);
    assert.match(meContext_({ ...settings("Connect-a-Thon XIX", "2027-01-15"), "Participants tab": "Nope" }, read(false)).problem, /doesn't have/);
});
