// The send-to-hosts script runs in Google Apps Script; these tests run its reading part here.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const code = fs.readFileSync(new URL("../../script/send-to-hosts.gs", import.meta.url), "utf8");
const box = {};
vm.runInNewContext(code + "\nthis.readPeople_ = readPeople_; this.pickParticipantsTab_ = pickParticipantsTab_;", box);

test("reads the Connect-a-Thon participants tab, and never the email column", () => {
    const tab = [
        ["WikitreeID", "Name", "Email", "Profile", "Team", "#", "Badged?", "Div"],
        ["Tester-1", "Tess Tester", "a@example.com", "Profile", "Appalachia Roots", "1", "Yes", "III"],
        ["Van der Ash-6", "Vera van der Ash", "b@example.com", "Profile", "Team Italy", "", "", "I"],
        ["Tester-1", "Tess Tester", "a@example.com", "Profile", "Appalachia Roots", "", "", ""],
        ["", "", "", "", "", "", "", ""],
        ["someone", "No ID", "c@example.com", "", "Tree Nuts", "", "", ""],
    ];
    const got = box.readPeople_(tab, true);
    assert.deepEqual(JSON.parse(JSON.stringify(got.rows)), [
        ["Tester-1", "Tess Tester", "Appalachia Roots", ""],
        ["Van_der_Ash-6", "Vera van der Ash", "Team Italy", ""],
    ]);
    assert.deepEqual(JSON.parse(JSON.stringify(got.skipped)), ["someone"]);
    assert.doesNotMatch(JSON.stringify(got), /@/);
});

test("reads the Source-a-Thon layout: headings in row 2, bibs, and captains by Captain", () => {
    const tab = [
        ["(scoreboard link)", "", "", "", "Link is automatically created"],
        ["WikiTreeID", "Name", "Team", "Bib#", "Email", "Div"],
        ["Tester-1", "Tess Tester", "Appalachia Roots", "007", "a@example.com", ""],
    ];
    assert.deepEqual(JSON.parse(JSON.stringify(box.readPeople_(tab, true).rows)), [["Tester-1", "Tess Tester", "Appalachia Roots", "007"]]);
    const caps = [
        ["Email", "Type", "Team", "Captain", "WikiTree ID"],
        ["a@example.com", "US", "Appalachia Roots", "Tess (Testy) Tester", "Tester-1"],
    ];
    assert.deepEqual(JSON.parse(JSON.stringify(box.readPeople_(caps, false).rows)), [["Tester-1", "Tess (Testy) Tester", "Appalachia Roots", ""]]);
    assert.match(box.readPeople_([["Email", "Name"]], false).problem, /no headings/);
});

test("picks the open participants tab, or the first visible one", () => {
    const tabs = [{ name: "Old 2019 Participants", hidden: true }, { name: "Jul 2026 Participants", hidden: false }, { name: "Teams", hidden: false }, { name: "Apr 2026 Participants", hidden: false }];
    assert.equal(box.pickParticipantsTab_(tabs, "Teams"), "Jul 2026 Participants");
    assert.equal(box.pickParticipantsTab_(tabs, "Apr 2026 Participants"), "Apr 2026 Participants");
    assert.equal(box.pickParticipantsTab_([{ name: "Teams", hidden: false }], "Teams"), null);
});

test("reads the shared 2027 layout: Name before Captain, no email columns, and skips the waiting message", () => {
    const ppl = [
        ["WikiTree ID", "Name", "Team", "Email", "Captain", "Div", "Badged?", "Winner Badge", "Profile", "Bib#"],
        ["Test-1", "One", "Team A", "x@example.com", "1", "I", "", "", "Profile", "007"],
        ["Test-2", "Two", "Team B", "y@example.com", "", "II", "", "", "Profile", ""],
    ];
    const got = JSON.parse(JSON.stringify(box.readPeople_(ppl, true).rows));
    assert.deepEqual(got, [["Test-1", "One", "Team A", "007"], ["Test-2", "Two", "Team B", ""]]);
    assert.ok(!JSON.stringify(got).includes("@"));
    const caps = [
        ["Team", "Captain", "WikiTree ID", "Email", "Other email", "Area", "In Google Group", "On trusted list", "Badge awarded", "Notes", "Status"],
        ["Team A", "One", "Test-1", "x@example.com", "z@example.com", "USA", "", "", "", "", "Yes"],
    ];
    assert.deepEqual(JSON.parse(JSON.stringify(box.readPeople_(caps, false).rows)), [["Test-1", "One", "Team A", ""]]);
    const waiting = [caps[0], ["No captains yet: check the marathon name on the This marathon tab, or click Allow access."]];
    const w = box.readPeople_(waiting, false);
    assert.equal(w.rows.length, 0);
    assert.ok(!JSON.stringify(w).includes("@"));
});

test("uses the participants tab the This marathon tab names", () => {
    const tabs = [{ name: "This marathon", hidden: false }, { name: "Jan 2027 Participants", hidden: false }, { name: "Jul 2026 Participants", hidden: false }];
    assert.equal(box.pickParticipantsTab_(tabs, "Jul 2026 Participants", "Jan 2027 Participants"), "Jan 2027 Participants");
    assert.equal(box.pickParticipantsTab_(tabs, "Teams", "Missing Participants"), "Jan 2027 Participants");
});
