import { test } from "node:test";
import assert from "node:assert/strict";
import { EVENTS, derive } from "../js/events.js";
import { emptyPart } from "../js/state.js";
import { socialPlan, episodes, daySchedule, packCode } from "../js/blocks/social.js";

const setup = (id, extra = {}) => { const e = EVENTS.find((x) => x.id === id); const p = emptyPart(e); Object.assign(p.v, extra); return { d: derive(e, p.v), p }; };
const chars = (s) => [...s].length + (s.match(/\p{Extended_Pictographic}/gu) || []).length; // an emoji counts as two

test("the January posts fall on the right days, with matching file names", () => {
    const { d, p } = setup("connect-2027-01");
    const plan = socialPlan(d, p.v, p.slots);
    assert.equal(packCode(d), "CAT XIX");
    assert.deepEqual(plan.map((x) => `${x.code} ${x.date}`), [
        "REG 2026-12-14", "WHAT 2026-12-18", "TEAMS 2026-12-25", "REMIND 2027-01-05", "LAST 2027-01-13",
        "KO 2027-01-14", "DAY1 2027-01-15", "DAY2 2027-01-16", "DAY3 2027-01-17", "THANKS 2027-01-19"]);
    assert.deepEqual(plan[0].files, ["20261214 CAT XIX REG.png", "20261214 CAT XIX REG.mp4"]);
});

test("the what and teams posts go out on the two Fridays after registration opens", () => {
    for (const [regOpen, what, teams] of [["2026-12-16", "2026-12-18", "2026-12-25"], ["2026-12-17", "2026-12-18", "2026-12-25"], ["2026-12-18", "2026-12-25", "2027-01-01"], ["2026-12-19", "2026-12-25", "2027-01-01"]]) {
        const { d, p } = setup("connect-2027-01", { regOpen });
        const plan = socialPlan(d, p.v, p.slots);
        assert.deepEqual(["WHAT", "TEAMS"].map((c) => plan.find((x) => x.code === c).date), [what, teams], regOpen);
    }
});

test("every post is 280 characters or fewer, links in full, no Zoom link, no em dash", () => {
    for (const e of EVENTS) for (const regId of ["", "2123456"]) {
        const { d, p } = setup(e.id, { regId, arcProfiles: "70,000", highlightsId: regId ? "2199999" : "" });
        for (const x of socialPlan(d, p.v, p.slots, new Array(45).fill("Team"))) {
            for (const text of [x.caption, x.captionBio]) {
                assert.ok(text, `${e.id} ${x.code} has text`);
                assert.ok(chars(text) <= 280, `${e.id} ${x.code}: ${chars(text)} characters`);
                assert.doesNotMatch(text, /zoom\.us|—/);
                assert.match(text, /#WhereGenealogistsCollaborate #CollaborativeGenealogy/);
            }
            assert.match(x.caption, /https:\/\/www\.wikitree\.com\//);
            assert.match(x.captionBio, /Link in bio\./);
        }
    }
});

test("the thank-you waits for the total", () => {
    const { d, p } = setup("source-2027");
    const thanks = socialPlan(d, p.v, p.slots).find((x) => x.code === "THANKS");
    assert.equal(thanks.caption, "");
    assert.match(thanks.waits, /final total/);
});

test("19 episodes with ET days and times, and the daily schedules", () => {
    const { d, p } = setup("connect-2027-01");
    const eps = episodes(d, p.slots);
    assert.equal(eps.length, 19);
    assert.deepEqual([eps[0].weekday, eps[0].dayMon, eps[0].time, eps[0].label], ["Friday", "15 Jan", "8 AM", "Kick-off"]);
    assert.deepEqual([eps[4].time, eps[4].label], ["Midnight", "Midnight Madness"]);
    assert.deepEqual([eps[18].weekday, eps[18].time, eps[18].label], ["Monday", "8 AM", "Wrap-up"]);
    assert.equal(eps[1].file, "20270115 CAT XIX EP02 YT.png");
    const fri = daySchedule(d, p.slots, 0), sun = daySchedule(d, p.slots, 2);
    assert.deepEqual(fri.lives.map((x) => x.time), ["8 AM", "Noon", "4 PM", "8 PM"]);
    assert.deepEqual(fri.zooms, ["1 PM", "9 PM"]);
    assert.equal(sun.lives.length, 9);
    assert.equal(sun.lives.filter((x) => x.monday).length, 3);
});

test("July and October are summer time: still 8 AM ET", () => {
    const { d, p } = setup("source-2027");
    assert.equal(episodes(d, p.slots)[0].time, "8 AM");
    assert.equal(packCode(d), "SAT XII");
});
