import { test } from "node:test";
import assert from "node:assert/strict";
import { EVENTS, derive } from "../js/events.js";
import { emptyPart, fromSaved, toSaved, freshState } from "../js/state.js";
import { livecasts, zooms, checks, anchor, readHosts, youtubeId, streamyardCode, playlistName, hostTasksPage, hangoutsHelpPage, calendarPage, calendarFile, defaultSlots, hostsForSheet, readSheetHosts } from "../js/blocks/hangouts.js";
import { readTsv } from "../js/blocks/sheet.js";

const setup = (event) => { const p = emptyPart(event); return { d: derive(event, p.v), v: p.v, slots: p.slots }; };
const XIX = () => setup(EVENTS[0]);
const OCTOBER = () => setup({ id: "source-2026", kind: "source", name: "Source-a-Thon XI", start: "2026-10-02", code: "2026", badge: "" });

test("livecasts: 19 slots every four hours, ET and UTC, from the start", () => {
    const { d, slots } = XIX();
    const list = livecasts(d, slots);
    assert.equal(list.length, 19);
    assert.equal(new Date(list[0].ms).toISOString(), "2027-01-15T13:00:00.000Z");
    assert.equal(new Date(list[18].ms).toISOString(), "2027-01-18T13:00:00.000Z");
    assert.equal(list[0].heading, "Friday January 15 8am ET Kickoff");
    assert.equal(list[4].heading, "Saturday January 16 12am ET (Midnight Madness)");
    assert.equal(list[18].heading, "Monday January 18 8am ET Wrap-up");
    assert.equal(list[0].helpLabel, "8AM ET (1pm UTC) Kick-off");
    assert.equal(list[18].helpLabel, "8AM ET (1pm UTC) Wrap Up");
    assert.deepEqual(list.map((s) => s.calLabel).slice(0, 6), ["Friday 8AM Kick-off", "Friday Noon ET", "Friday 4PM ET", "Friday 8PM ET", "Saturday Midnight Madness ET", "Saturday 4AM ET"]);
    assert.equal(list[18].calLabel, "Monday 8AM Wrap-up");
});

test("livecasts: anchors match MediaWiki's, as on the October page", () => {
    assert.equal(anchor("Saturday October 3 4am ET (Zoë)"), "Saturday_October_3_4am_ET_.28Zo.C3.AB.29");
    assert.equal(anchor("Sunday October 4 4pm ET (Pat's Stats Special)"), "Sunday_October_4_4pm_ET_.28Pat.27s_Stats_Special.29");
    assert.equal(anchor("Monday October 5 8am ET Wrap-up"), "Monday_October_5_8am_ET_Wrap-up");
});

test("zooms: 1 PM and 9 PM ET, Friday to Sunday, in winter and summer", () => {
    const winter = zooms(XIX().d).map((z) => new Date(z.ms).toISOString().slice(0, 16));
    assert.deepEqual(winter, ["2027-01-15T18:00", "2027-01-16T02:00", "2027-01-16T18:00", "2027-01-17T02:00", "2027-01-17T18:00", "2027-01-18T02:00"]);
    assert.equal(new Date(zooms(OCTOBER().d)[0].ms).toISOString().slice(11, 16), "17:00");
});

test("hosts: names from the hosts list get their IDs; others need one", () => {
    assert.deepEqual(readHosts("Host01, Host08*, Jane Doe (Doe-1), Someone").map((x) => [x.name, x.id, x.star, x.known]),
        [["Host01", "Member-1009", false, true], ["Host08", "Member-1017", true, true], ["Jane Doe", "Doe-1", false, true], ["Someone", "", false, false]]);
    assert.equal(youtubeId("https://www.youtube.com/live/OwAeNLMPFr0?si=x"), "OwAeNLMPFr0");
    assert.equal(youtubeId("https://youtu.be/_uz9PPBoItI"), "_uz9PPBoItI");
    assert.equal(youtubeId("-oAuOKPYK7g"), "-oAuOKPYK7g");
    assert.equal(streamyardCode("https://streamyard.com/ar3bkarzk4"), "ar3bkarzk4");
    assert.equal(playlistName(XIX().d), "ConnectAThonXIX");
    assert.equal(playlistName(OCTOBER().d), "SourceAThonXI");
});

test("Host Tasks page: October's rows come out as they were on the page", () => {
    const { d, v, slots } = OCTOBER();
    slots[0].sy = "ar3bkarzk4";
    const { text } = hostTasksPage(d, v, slots, {});
    assert.ok(text.includes("<center>[[Space:Connect-a-Thon Host Tasks|Connect-a-Thon Hosts]] | [[Space:Clean-a-Thon Host Tasks|Clean-a-Thon Hosts]] | [[Space:Source-a-Thon Host Tasks|Source-a-Thon Hosts]]</center>"));
    assert.ok(!text.includes("WikiGames"));
    assert.ok(text.includes("|[[#Friday_October_2_8am_ET_Kickoff|08AM<br>12PM]]\n|[https://streamyard.com/ar3bkarzk4 ar3bkarzk4]\n|[[Member-1007|Host14]] (host)<br>co-hosts: [[Member-1009|Host01]], [[Robinson-27225|Azure]]\n|[[Robinson-27225|Azure]] (host)\n|Tip\n|n/a"));
    assert.ok(text.includes("|[[#Friday_October_2_Noon_ET|12PM<br>04PM]]\n|\n|[[Member-1016|Host07]] (host)<br>co-hosts: [[Robinson-27225|Azure]], [[Member-1007|Host14]]"));
    assert.ok(text.includes(`|[[#${anchor("Saturday October 3 4am ET (Host01)")}|04AM<br>08AM]]`));
    assert.ok(text.includes("co-hosts: [[Member-1026|Host20]], [[Member-1021|Host13]], [[Member-1017|Host08]]*"));
    assert.ok(text.includes("=== Saturday October 3 12am ET (Midnight Madness) ===\n'''Lead Host:''' [[Member-1031|Host25]] <br>"));
    assert.ok(text.includes("'''Bingo''' <br>\nHost: <br>\n\n'''Stats'''"));
    assert.ok(text.includes("Question: What is the most interesting find / profile that you've sourced this morning?"));
    assert.ok(text.includes("* Host15's stats\n"));
    assert.ok(text.includes("*Encourage everyone to keep adding sources.<br>"));
    assert.ok(text.includes("* [https://plus.wikitree.com/Challenges/SourceaThon/2026/User.htm Scoresheet]"));
    assert.ok(text.includes("##Enter the host code: [HOST CODE] then click"));
    assert.equal((text.match(/^=== .* ===$/gm) || []).length, 21); // 19 livecasts, Prize Drawing, and Wrapping it up
});

test("Host Tasks page: Connect-a-Thon words, post links, and the host code typed in the kit", () => {
    const { d, v, slots } = XIX();
    Object.assign(v, { questionId: "https://www.wikitree.com/g2g/2100001/questions", guessId: "2100002", spreadId: "2100003", selfieId: "2100004" });
    const { text, notes } = hostTasksPage(d, v, slots, { hostCode: "CODE-FROM-FORM" });
    assert.ok(text.startsWith("[[Category:WikiTree LiveCasts]]"));
    assert.ok(text.includes("= Connect-a-Thon Hosts Sheet ="));
    assert.ok(text.includes("* [[Help:Connect-a-Thon|Help page]] & Questions post: {{G2GLink|2100001}} & Guess the total post: {{G2GLink|2100002}}"));
    assert.ok(text.includes("* Spread the word: {{G2GLink|2100003}} & Share a [[Space:Connecting Selfies|Connecting Selfie]]? {{G2GLink|2100004}}"));
    assert.ok(text.includes("##Enter the host code: CODE-FROM-FORM then click"));
    assert.ok(text.includes("##Check that Connect-a-Thon is picked and LIVE is on."));
    assert.ok(text.includes("Click the WikiTree logo to draw.") && text.includes("at the top right says \"Sound on\""));
    assert.ok(!text.includes("drawn before the broadcast") && !text.includes("lower left"));
    assert.ok(text.includes("[[Space:Connect-a-Thon_Host_Tasks#Quick_Links|here]]"));
    assert.ok(text.includes("*Encourage everyone to keep making connections.<br>"));
    assert.ok(text.includes("* Read the current total of profiles added") || text.includes("Read the current total of profiles added"));
    assert.ok(text.includes("|[[#Friday_January_15_8am_ET_Kickoff|08AM<br>01PM]]"));
    assert.ok(!notes.some((n) => /host code|post's number/.test(n)));
    assert.ok(!text.includes("—"));
});

test("checks: missing and repeated links, no admin host, unknown hosts", () => {
    const { d, slots } = XIX();
    slots.forEach((s, i) => { s.yt = `vid${String(i).padStart(8, "0")}`; s.sy = `code${String(i).padStart(6, "0")}`; });
    let notes = checks(livecasts(d, slots));
    assert.deepEqual(notes, []);
    slots[10].yt = slots[9].yt;
    slots[2].lead = "Host13";
    slots[2].backup = "";
    slots[3].cohosts = "Mystery Guest";
    slots[5].sy = "";
    notes = checks(livecasts(d, slots));
    assert.ok(notes.some((n) => n.includes("has the same YouTube link as Saturday January 16 8pm ET")));
    assert.ok(notes.some((n) => n.startsWith("Friday January 15 4pm ET has no admin host")));
    assert.ok(notes.some((n) => n.includes("no WikiTree ID for Mystery Guest")));
    assert.ok(notes.includes("1 of 19 livecasts have no StreamYard link yet."));
});

test("Help:Challenge Hangouts: the whole page with UTC worked out for January", () => {
    const { d, v, slots } = XIX();
    slots[0].yt = "OwAeNLMPFr0";
    v.playlistUrl = "https://www.youtube.com/playlist?list=PLxyz";
    const { text, notes } = hangoutsHelpPage(d, v, slots);
    assert.ok(text.includes("Our next [[Help:Connect-a-Thon|Connect-a-Thon]] is coming up, it will run from 15 to 18 January 2027."));
    assert.ok(text.includes("See the [https://www.youtube.com/playlist?list=PLxyz Connect-a-Thon XIX Playlist]"));
    assert.ok(text.includes("==== Friday ====\n<div style=\"text-align: left;\"><span style=\"font-size: 18pt\">'''15 January 2027'''</span></div><br>"));
    assert.ok(text.includes("*{{YouTube|OwAeNLMPFr0|8AM ET (1pm UTC) Kick-off|playlist=ConnectAThonXIX}}"));
    assert.ok(text.includes("*{{YouTube|[YOUTUBE ID]|12AM ET (5am UTC)|playlist=ConnectAThonXIX}}"));
    assert.ok(text.includes("{{Zoom|12345678901|Marathon Zoom Hangout}}"));
    assert.ok(text.includes("* Friday - 1pm Eastern/6pm UTC - 3pm Eastern/8pm UTC"));
    assert.ok(text.includes("* Sunday - 9pm Eastern/2am UTC - 11pm Eastern/4am UTC"));
    assert.equal((text.match(/\{\{YouTube\|/g) || []).length, 19);
    assert.deepEqual(notes, ["18 livecasts still say [YOUTUBE ID]."]);
});

test("Space:Calendar Challenge Hangouts: 19 livecasts and 6 Zooms in UTC", () => {
    const { d, v, slots } = XIX();
    const { text } = calendarPage(d, v, slots);
    assert.equal((text.match(/\{\{Calendar Event\|display=\{\{\{1\|\}\}\}/g) || []).length, 25);
    assert.ok(text.includes("|name=Friday 8AM Kick-off\n|page=Help:Challenge_Hangouts\n|length=1 hour\n|start=2027-01-15 13:00:00\n|g2g=\n|fsp={{YouTube|[YOUTUBE ID]|Marathon Livecast|playlist=ConnectAThonXIX}}"));
    assert.ok(text.includes("|name=Friday 1pm ET Session\n|page=Help:Challenge_Hangouts\n|length=1 hour\n|start=2027-01-15 18:00:00\n|g2g=\n|fsp={{Zoom|12345678901|Marathon Zoom}}"));
    const names = [...text.matchAll(/^\|name=(.+)$/gm)].map((m) => m[1]);
    assert.equal(names.length, 25);
    assert.equal(new Set(names).size, 25, "every event has its own name");
});

test("calendar file: 25 events, folded lines, stable IDs", () => {
    const { d, slots } = XIX();
    const ics = calendarFile(d, slots, new Date("2026-12-12T00:00:00Z"));
    assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 25);
    assert.ok(ics.includes("DTSTART:20270115T130000Z\r\nDTEND:20270115T140000Z\r\nSUMMARY:Connect-a-Thon XIX Livecast: Friday 8AM Kick-off"));
    assert.ok(ics.includes("UID:connect-a-thon-xix-zoom-6@marathon-kit"));
    for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line);
});

test("state: the slots are saved and opened again; a broken list is ignored", () => {
    const state = freshState();
    state.parts[EVENTS[0].id].slots[3].lead = "Host15";
    const back = fromSaved(JSON.parse(JSON.stringify(toSaved(state))));
    assert.equal(back.parts[EVENTS[0].id].slots[3].lead, "Host15");
    const broken = fromSaved({ parts: { [EVENTS[0].id]: { v: {}, slots: [{ lead: "x" }] } } });
    assert.deepEqual(broken.parts[EVENTS[0].id].slots, defaultSlots("connect"));
    assert.ok(!JSON.stringify(toSaved(state)).includes("hostCode"));
});

test("a Connect-a-Thon or Clean-a-Thon draws one name, and October's old numbers are replaced unless they were changed", () => {
    const [connect, source] = [EVENTS.find((e) => e.kind === "connect"), EVENTS.find((e) => e.kind === "source")];
    const ones = ["0", ...new Array(18).fill("1")];
    const draws = (state, e) => state.parts[e.id].slots.map((s) => s.draws);
    assert.deepEqual(draws(freshState(), connect), ones);
    const old = { parts: Object.fromEntries([connect, source].map((e) => [e.id, { v: {}, slots: defaultSlots() }])) };
    old.parts[connect.id].slots[3].lead = "Host15";
    assert.deepEqual(draws(fromSaved(old), connect), ones);
    assert.equal(fromSaved(old).parts[connect.id].slots[3].lead, "Host15");
    assert.deepEqual(draws(fromSaved(old), source), defaultSlots().map((s) => s.draws));
    old.parts[connect.id].slots[1].draws = "5";
    assert.deepEqual(draws(fromSaved(old), connect), old.parts[connect.id].slots.map((s) => s.draws));
    assert.deepEqual(draws(freshState(), EVENTS.find((e) => e.kind === "clean")), ones);
});

test("hosts go to the Marathon Desk sheet and come back the same", () => {
    const slots = defaultSlots();
    const lines = hostsForSheet(slots).split("\n");
    assert.equal(lines[2], "Azure (Robinson-27225)\tHost08 (Member-1017)*\t");
    const rows = lines.map((l, i) => `Connect-a-Thon XIX\t${i + 1}\tFri\tFri\t${l}\t`);
    const got = readSheetHosts(readTsv(["Marathon\t#\tStarts (ET)\tStarts (UTC)\tLead host\tCo-hosts\tBackup\tNotes", ...rows.reverse()].join("\n")));
    assert.equal(got.problem, "");
    assert.deepEqual(got.rows, slots.map(({ lead, cohosts, backup }) => ({ lead, cohosts, backup })));
    assert.match(readSheetHosts(readTsv(rows.slice(1).join("\n"))).problem, /all 19/);
    assert.match(readSheetHosts(readTsv("hello")).problem, /whole rows/);
});
