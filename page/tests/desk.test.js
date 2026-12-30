// The captains' and hosts' pages: the Google script (run here against stand-ins) and the text it fills in.
import test from "node:test";
import assert from "node:assert/strict";
import { loadDesk } from "../../tools/desk-stubs.mjs";
import { statsText } from "../js/stats.js";
import { sortMembers, wikiList, wikiTable, bccList, closesAt, needs, notSignedUp, progress, spots, dayIn, timeIn } from "../js/desk/text.js";

test("nobody gets in without a sign-in WikiTree confirms", () => {
    const d = loadDesk();
    assert.equal(d.post({ action: "captain" }).code, "signed-out");
    assert.equal(d.post({ action: "captain", token: "x".repeat(40), id: "Tester-1" }).code, "signed-out");
    assert.equal(d.post({ action: "login", authcode: "made-up" }).code, "login");
    assert.equal(d.post({ action: "constructor", token: "x" }).code, "bad");
    assert.equal(d.as("Stranger-99")("captain").code, "not-listed");
    assert.equal(d.as("Stranger-99")("host").code, "not-listed");
});

test("a captain sees their own teams only, for the next marathon, and only with Yes or Waiting", () => {
    const d = loadDesk();
    const tess = d.as("Tester-1")("captain");
    assert.equal(tess.marathon.name, "Connect-a-Thon XIX");
    assert.deepEqual(tess.teams.map((t) => [t.name, t.members.length]), [["Test Trees", 3], ["Nor'easters", 1]]);
    assert.equal(tess.teams[0].chat, ""); // not the Source-a-Thon's
    const max = d.as("Maple-2")("captain");
    assert.deepEqual(max.teams.map((t) => t.name), ["Test Trees"]);
    assert.doesNotMatch(JSON.stringify(max), /pat@example/);
    assert.equal(d.as("Pine-4")("captain").code, "not-listed"); // said No
    for (const [action, extra] of [["saveLogo", { logo: "https://www.wikitree.com/photo.php/a/ab/X.png" }], ["saveChat", { chat: "1234567" }], ["addMissing", { ids: "Oak-3" }], ["removeMissing", { id: "Oak-3" }]])
        assert.equal(d.as("Maple-2")(action, { team: "Nor'easters", ...extra }).code, "not-yours", action);
});

test("no participants when the tracker is still on another marathon", () => {
    const got = loadDesk({ participantsFor: "Connect-a-Thon XVIII" }).as("Tester-1")("captain");
    assert.equal(got.ready, false);
    assert.equal(got.teams[0].members.length, 0);
});

test("a captain's email changes on all their rows and nobody else's, and is logged", () => {
    const d = loadDesk();
    const tess = d.as("Tester-1");
    for (const bad of ["", "nope", "=a@b.co", "+a@b.co", "a@b.co, c@d.co"]) assert.equal(tess("saveEmail", { email: bad }).code, "invalid", bad);
    assert.equal(tess("saveEmail", { email: "new@example.com" }).email, "new@example.com");
    assert.deepEqual(Array.from(d.grid("Captains").slice(1), (r) => r[3]), ["new@example.com", "max@example.com", "new@example.com", "pat@example.com"]);
    assert.deepEqual(d.grid("Changes").at(-1).slice(1), ["Tester-1", "Captain's email (check the captains' Google Group)", "Test Trees, Nor'easters", "tess@example.com", "new@example.com"]);
});

test("logo and G2G chat: only WikiTree pictures and G2G numbers, in this marathon's column", () => {
    const d = loadDesk();
    const tess = d.as("Tester-1");
    const team = "Test Trees";
    for (const logo of ["https://evil.example/photo.php/8/81/A.png", "https://www.wikitree.com/photo/png/A", "javascript:alert(1)", "https://www.wikitree.com/photo.php/8/81/A.png\"onload"]) assert.equal(tess("saveLogo", { team, logo }).code, "invalid", logo);
    assert.equal(tess("saveLogo", { team, logo: "https://www.wikitree.com/photo.php/thumb/8/81/A_B-1.png/75px-A_B-1.png" }).logo, "https://www.wikitree.com/photo.php/8/81/A_B-1.png");
    assert.equal(tess("saveChat", { team, chat: "https://www.wikitree.com/g2g/2098697/team-chat?show=1" }).chat, "2098697");
    assert.equal(tess("saveChat", { team, chat: "https://example.com/g2g/1" }).code, "invalid");
    const row = d.grid("Teams")[1];
    assert.equal(row[5], "2098697");
    assert.equal(row[8], "999999");
    assert.equal(tess("saveChat", { team, chat: "" }).chat, "");
});

test("missing members: checked, named, and in the participants tab's column order", () => {
    const d = loadDesk();
    const tess = d.as("Tester-1");
    const got = tess("addMissing", { team: "Test Trees", ids: "https://www.wikitree.com/wiki/Maple-2, [[Van der Ash-6|Vera]]\nOak-3\nPine-4\nNobody-404\nhello\nHidden-7, Ancestor-8, maple-2" });
    assert.deepEqual(got.added, ["Maple-2", "Van_der_Ash-6", "Pine-4", "Hidden-7", "Ancestor-8"]);
    assert.deepEqual(got.skipped, ["hello: not a WikiTree ID", "Oak-3: already registered for your team", "Nobody-404: no such profile on WikiTree"]);
    const rows = d.grid("Missing members");
    assert.deepEqual(rows[1].slice(0, 4), ["Maple-2", "Max Maple", "Test Trees", "Tester-1"]);
    assert.equal(rows[3][5], "Registered for Nor’easters");
    assert.equal(rows[4][5], "Name is private");
    assert.equal(rows[5][5], "Not a member's profile");
    assert.deepEqual(tess("addMissing", { team: "Test Trees", ids: "Maple-2" }).skipped, ["Maple-2: already on this list"]);
    assert.deepEqual(d.as("Tester-1")("addMissing", { team: "Nor'easters", ids: "https://www.wikitree.com/g2g/user/Van+der+Ash-6" }).added, ["Van_der_Ash-6"], "a G2G link, with + for spaces");
    d.grid("Missing members")[1][7] = "Yes";
    assert.equal(tess("removeMissing", { team: "Test Trees", id: "Maple-2" }).code, "copied");
    assert.equal(tess("removeMissing", { team: "Test Trees", id: "Pine-4" }).missing.length, 4);
    d.state.wikitreeDown = true;
    assert.match(tess("addMissing", { team: "Test Trees", ids: "Elder-9" }).missing.at(-1).note, /Not checked/);
});

test("hosts: 19 livecasts, and who can take which spot", () => {
    const d = loadDesk();
    const tess = d.as("Tester-1"), olive = d.as("Oak-3"), ed = d.as("Elm-5");
    const page = olive("host");
    assert.equal(page.casts.length, 19);
    assert.equal(new Date(page.casts[0].ms).toISOString(), "2027-01-15T13:00:00.000Z");
    assert.deepEqual([page.canLead, page.zone, tess("host").canLead], [false, "Australia/Sydney", true]);
    assert.equal(d.grid("Livecasts").length, 20); // made once
    assert.equal(olive("signUp", { n: 1, role: "lead", on: true }).code, "not-allowed");
    assert.equal(olive("signUp", { n: 1, role: "backup", on: true }).code, "not-allowed");
    assert.ok(olive("signUp", { n: 1, role: "cohosts", on: true }).ok);
    assert.ok(tess("signUp", { n: 1, role: "lead", on: true }).ok);
    assert.equal(ed("signUp", { n: 1, role: "lead", on: true }).code, "taken");
    assert.equal(tess("signUp", { n: 1, role: "cohosts", on: true }).code, "double");
    ed("signUp", { n: 1, role: "cohosts", on: true });
    ed("signUp", { n: 1, role: "cohosts", on: true }); // twice is once
    assert.deepEqual(d.grid("Livecasts")[1].slice(4, 7), ["Tess (Tester-1)", "Olive (Oak-3), Ed (Elm-5)", ""]);
    olive("signUp", { n: 1, role: "cohosts", on: false });
    assert.equal(d.grid("Livecasts")[1][5], "Ed (Elm-5)");
    assert.equal(olive("signUp", { n: 1, role: "__proto__", on: true }).code, "invalid");
    assert.equal(olive("signUp", { n: 20, role: "cohosts", on: true }).code, "invalid");
});

test("hosts: names typed on the sheet are kept, and a started livecast is closed", () => {
    const d = loadDesk();
    const olive = d.as("Oak-3");
    olive("host");
    const row = d.grid("Livecasts")[2];
    row[4] = "Tess"; row[5] = "Amy, Guest (Guest-5)*";
    const cast = olive("host").casts[1];
    assert.deepEqual([cast.lead[0].id, cast.lead[0].admin, cast.cohosts[0].id, cast.cohosts[1].star], ["Tester-1", true, "", true]);
    olive("signUp", { n: 2, role: "cohosts", on: true });
    assert.equal(d.grid("Livecasts")[2][5], "Amy, Guest (Guest-5)*, Olive (Oak-3)");
    d.state.now = Date.parse("2027-01-15T13:30:00Z");
    assert.equal(d.as("Oak-3")("signUp", { n: 1, role: "cohosts", on: true }).code, "past"); // signed in again: it lasts six hours
    d.state.now = Date.parse("2027-02-01T00:00:00Z");
    assert.equal(d.as("Oak-3")("host").marathon.name, "Source-a-Thon XII");
});

test("hosts: time zone and headshot", () => {
    const d = loadDesk();
    const tess = d.as("Tester-1");
    assert.equal(tess("saveZone", { zone: "Mars/Base" }).code, "invalid");
    assert.ok(tess("saveZone", { zone: "Europe/Ljubljana" }).ok);
    assert.equal(d.grid("Hosts")[1][5], "Europe/Ljubljana");
    assert.equal(tess("headshot").picture, "");
    d.addHeadshot("Tester-1.png", Buffer.from([1, 2, 3]));
    assert.equal(tess("headshot").picture, "data:image/png;base64,AQID");
    assert.equal(d.as("Oak-3")("headshot").picture, "");
    assert.equal(tess("saveHeadshot", { link: "javascript:alert(1)" }).code, "invalid");
    assert.ok(tess("saveHeadshot", { link: "https://example.com/me.jpg" }).ok);
    assert.equal(tess("host").headshotLink, "https://example.com/me.jpg");
    assert.deepEqual(d.state.errors, []);
});

test("the WikiTree Team can use both pages, with any team and any spot", async () => {
    const d = loadDesk();
    const paul = d.as("Member-1001"); // on the team, not a captain, not on the hosts sheet
    const page = paul("captain");
    assert.deepEqual([page.staff, page.captain, page.email], [true, false, ""]);
    assert.deepEqual(page.teams.map((t) => t.name), ["Nor'easters", "Test Trees"]);
    assert.equal(page.teams[1].members.length, 3);
    assert.equal(paul("saveEmail", { email: "paul@example.com" }).code, "not-yours");
    assert.equal(paul("saveChat", { team: "Nor'easters", chat: "2100001" }).chat, "2100001");
    assert.deepEqual(d.grid("Changes").at(-1).slice(1, 4), ["Member-1001", "Team G2G chat", "Nor'easters"]);
    assert.deepEqual(paul("addMissing", { team: "Test Trees", ids: "Pine-4" }).added, ["Pine-4"]);
    assert.equal(d.grid("Missing members").at(-1)[3], "Member-1001");
    assert.equal(d.as("Tester-1")("captain").staff, false, "captains still see only their own teams");
    assert.deepEqual(d.as("Tester-1")("captain").teams.map((t) => t.name), ["Test Trees", "Nor'easters"]);

    const host = paul("host");
    assert.deepEqual([host.canLead, host.listed, host.name], [true, false, "Paul"]);
    assert.ok(paul("signUp", { n: 3, role: "lead", on: true }).ok);
    assert.equal(d.grid("Livecasts")[3][4], "Paul (Member-1001)");
    assert.equal(paul("host").casts[2].lead[0].admin, true, "counts as an admin host");
    assert.deepEqual(host.hosts.map((x) => [x.id, x.admin]), [["Tester-1", true], ["Oak-3", false], ["Elm-5", true], ["Amy-1", false], ["Amy-2", true]]);
    assert.ok(!JSON.stringify(host.hosts).includes("@"), "no email addresses");
    for (const other of ["Tester-1", "Oak-3", "Elm-5"]) assert.ok(!("hosts" in d.as(other)("host")), "only the WikiTree Team gets the list");
    assert.equal(paul("saveZone", { zone: "Europe/Ljubljana" }).code, "not-listed");
    assert.equal(d.grid("Hosts").length, 6, "the hosts sheet isn't changed");
    assert.equal(d.as("Oak-3")("host").listed, true);
    assert.equal(d.as("Stranger-99")("captain").code, "not-listed");
    assert.deepEqual(d.state.errors, []);

    const { TEAM } = await import("../js/config.js");
    const script = (await import("node:fs")).readFileSync(new URL("../../script/marathon-desk.gs", import.meta.url), "utf8");
    assert.deepEqual(JSON.parse(script.match(/^const TEAM = (\[[^\]]*\]);/m)[1]), TEAM, "the script's TEAM matches config.js");
});

test("markup has no email addresses, and Bcc leaves the captain out", () => {
    const team = { captains: [{ id: "Tester-1" }], members: [{ id: "Oak-3", name: "Olive [x|y] Oak", email: "olive@example.com" }, { id: "Tester-1", name: "Tess Tester", email: "tess@example.com" }, { id: "Elm-5", name: "", email: "" }] };
    assert.equal(wikiList(team), "* [[Tester-1|Tess Tester]] (captain)\n* [[Elm-5|Elm-5]]\n* [[Oak-3|Olive x y Oak]]");
    assert.match(wikiTable(team), /^\{\| [^\n]+\n! # !! Member !! WikiTree ID\n\|-\n\| 1 \|\| \[\[Tester-1\|Tess Tester\]\] \(captain\) \|\| Tester-1\n[\s\S]+\n\|\}$/);
    assert.equal(wikiList(team, "joined"), "* [[Tester-1|Tess Tester]] (captain)\n* [[Oak-3|Olive x y Oak]]\n* [[Elm-5|Elm-5]]", "captain first, then the sheet's order");
    assert.match(wikiTable(team, "joined"), /\| 2 \|\| \[\[Oak-3[\s\S]+\| 3 \|\| \[\[Elm-5/);
    assert.doesNotMatch(wikiList(team) + wikiTable(team) + wikiTable(team, "joined"), /@/);
    assert.deepEqual(bccList(team, "tester-1"), ["olive@example.com"]);
});

test("the members list starts in registration order and sorts by name, ID, or email", () => {
    const team = { captains: [{ id: "Oak-10" }], members: [["Oak-10", "tess", "z@example.com"], ["Oak-9", "Åsa", ""], ["ash-1", "Zed", "B@example.com"], ["Elm-5", "", "a@example.com"]].map(([id, name, email]) => ({ id, name, email })) };
    const ids = (...how) => sortMembers(team, ...how).map((m) => `${m.n} ${m.id}`);
    assert.deepEqual(ids(), ["1 Oak-10", "2 Oak-9", "3 ash-1", "4 Elm-5"]);
    assert.deepEqual(ids("n", true), ["4 Elm-5", "3 ash-1", "2 Oak-9", "1 Oak-10"]);
    assert.deepEqual(ids("name"), ["2 Oak-9", "4 Elm-5", "1 Oak-10", "3 ash-1"], "no name: sorted by the ID shown");
    assert.deepEqual(ids("id"), ["3 ash-1", "4 Elm-5", "2 Oak-9", "1 Oak-10"], "9 before 10");
    assert.deepEqual(ids("email"), ["4 Elm-5", "3 ash-1", "1 Oak-10", "2 Oak-9"]);
    assert.deepEqual(ids("email", true), ["1 Oak-10", "3 ash-1", "4 Elm-5", "2 Oak-9"], "no email is last either way");
    assert.equal(team.members[0].id, "Oak-10", "the list itself is left alone");
});

test("what a livecast needs, and times in another zone", () => {
    const p = (id, admin, star = false) => ({ id, name: id, admin, star });
    const cast = { ms: Date.parse("2027-01-16T05:00:00Z"), lead: [p("A-1", true, true)], cohosts: [p("B-1", false)], backup: [] };
    assert.deepEqual(needs(cast), { admin: true, cohosts: "one", backup: true });
    assert.deepEqual(needs({ ...cast, lead: [p("A-1", true)], cohosts: [] }), { admin: false, cohosts: "none", backup: true });
    assert.deepEqual(spots(cast, { id: "C-1", canLead: false }, 0), { lead: "", cohosts: "open", backup: "" });
    assert.deepEqual(spots({ ...cast, lead: [] }, { id: "C-1", canLead: true }, 0), { lead: "open", cohosts: "open", backup: "open" });
    assert.equal(`${dayIn(cast.ms, "Australia/Sydney")}, ${timeIn(cast.ms, "Australia/Sydney")}`, "Saturday, January 16, 4 PM");
    assert.equal(timeIn(cast.ms, "Asia/Kolkata"), "10:30 AM");
});

test("the sign-up bars fill as spots are covered, checked against the Livecasts sheet of 15 December", () => {
    const admins = ["Host14", "Host01", "Azure", "Host07", "Host25"];
    const list = (s) => s.split(",").filter(Boolean).map((name) => ({ id: name, name, admin: admins.includes(name), star: false }));
    const ends = "Host14|Host01,Azure|Azure", four = "Host01|Host07,Host08|Host07", sheet = [ends, "||", "Host07|Host08|", "|Host08|", "Host25|Host08|", four, "||", "||", "Host07||", "|Host08|",
        "Host25|Host08|", four, "||", "Host07||", "|Host08|", "|Host08|", "Host25|Host08|", four, ends];
    const casts = sheet.map((r) => { const [lead, cohosts, backup] = r.split("|").map(list); return { lead, cohosts, backup }; });
    assert.equal(casts.length, 19);
    assert.deepEqual(Object.fromEntries(progress(casts).map((s) => [s.id, s.count])), { set: 5, lead: 11, one: 13, two: 5, backup: 5 });
    const maybe = { lead: [{ id: "A-1", name: "A", admin: true, star: true }], cohosts: [], backup: [] };
    assert.ok(progress([maybe]).every((s) => s.count === 0), "someone who may be unavailable does not count");
    const noLead = { lead: [], cohosts: [{ id: "A-1", admin: true }, { id: "B-1" }], backup: [{ id: "C-1", admin: true }] };
    assert.deepEqual(progress([noLead]).map((s) => s.count), [0, 0, 1, 1, 1], "an admin co-host does not fill the main host spot");
});

test("registration closes at midnight ET, two days before the start", () => {
    const closes = closesAt({ startMs: Date.parse("2027-01-15T13:00:00Z") });
    assert.equal(new Date(closes).toISOString(), "2027-01-14T05:00:00.000Z");
    assert.equal(dayIn(closes - 1, "America/New_York"), "Wednesday, January 13");
    assert.equal(new Date(closesAt({ startMs: Date.parse("2027-07-16T12:00:00Z") })).toISOString(), "2027-07-15T04:00:00.000Z");
});

test("the public totals need no sign-in and hold numbers only", () => {
    const d = loadDesk();
    const got = d.post({ action: "stats" });
    assert.deepEqual(JSON.parse(JSON.stringify(got)), { ok: true, marathon: { name: "Connect-a-Thon XIX", type: "Connect-a-Thon", startMs: Date.parse("2027-01-15T13:00:00Z") }, registered: 4, board: null });
    assert.equal(d.state.boardAsked, 0); // nothing to ask for before the start
    assert.equal(loadDesk({ participantsFor: "Connect-a-Thon XVIII" }).post({ action: "stats" }).registered, null);
});

test("from the start, the scoreboard's totals, asked for once every five minutes at most", () => {
    const d = loadDesk({ now: Date.parse("2027-01-15T13:00:00Z") });
    const board = { profiles: 12345, teams: 2, participants: 3, url: "https://plus.wikitree.com/Challenges/ConnectAThon/202701/Team.htm" };
    for (let i = 0; i < 5; i++) assert.deepEqual({ ...d.post({ action: "stats" }).board }, board);
    assert.equal(d.state.boardAsked, 2); // Team and User, once each
    d.state.now += 301000;
    d.state.boardDown = true;
    assert.deepEqual({ ...d.post({ action: "stats" }).board }, board); // keeps the last totals
    const off = loadDesk({ now: Date.parse("2027-01-15T13:00:00Z") });
    off.state.boardDown = true;
    assert.equal(off.post({ action: "stats" }).board, null);
    assert.equal(off.post({ action: "stats" }).registered, 4);
});

test("what the pills say", () => {
    const marathon = { name: "Connect-a-Thon XIX", type: "Connect-a-Thon" };
    const now = statsText({ marathon, registered: 49, board: null });
    assert.deepEqual(now.registered.pill, ["49", "registered"]);
    assert.equal(now.registered.note, "Most ever registered: 833 (Connect-a-Thon IX). Fewest: 418 (Connect-a-Thon I).");
    assert.equal(now.board, null);
    assert.match(statsText({ marathon, registered: 834 }).registered.note, /^A new record!/);
    const live = statsText({ marathon, registered: 700, board: { profiles: 66906, teams: 40, participants: 1, url: "javascript:alert(1)" } });
    assert.deepEqual(live.board, { pills: [["66,906", "profiles added"], ["40", "teams"], ["1", "participant"]], url: "" });
    assert.equal(statsText({ marathon: { name: "Clean-a-Thon VI", type: "Clean-a-Thon" }, registered: 5 }).registered.note, "");
    assert.equal(statsText({ marathon, registered: null }).registered, null);
});

test("hosts who haven't signed up: any spot counts, and a shared first name is flagged, not guessed", () => {
    const hosts = [{ id: "Zed-1", name: "Zed" }, { id: "Amy-1", name: "Amy" }, { id: "Amy-2", name: "Amy" }, { id: "Oak-3", name: "Olive" }, { id: "Elm-5", name: "Ed" }, { id: "Bo-6", name: "Bo" }, { id: "Blank-7", name: "" }];
    const cast = (lead, cohosts, backup) => ({ lead, cohosts, backup });
    const casts = [cast([{ id: "oak-3", name: "Olive" }], [{ id: "Elm-5", name: "Ed", star: true }], []), cast([], [{ id: "", name: "amy" }, { id: "", name: "" }], [{ id: "Bo-6", name: "Bo" }])];
    assert.deepEqual(notSignedUp(hosts, casts).map((x) => [x.id, x.maybe]), [["Amy-1", true], ["Amy-2", true], ["Blank-7", false], ["Zed-1", false]]);
    assert.equal(notSignedUp(hosts, []).length, 7);
});
