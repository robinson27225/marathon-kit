// The marathons, and every date that follows from a marathon's start.
import { addDays, isValidISO, parseISO, weekdayIndex, zonedToUtcMs, inZone, weekdayDayMonth, dayMonthYear } from "./dates.js";

const WIKI = "https://www.wikitree.com/wiki/";
const PLUS = "https://plus.wikitree.com/Challenges/";

/** What differs between the three kinds of marathon. */
export const KINDS = {
    connect: { word: "Connect-a-Thon", tracker: "ConnectAThon", help: `${WIKI}Help:Connect-a-Thon`, hostTasks: `${WIKI}Space:Connect-a-Thon_Host_Tasks` },
    clean: { word: "Clean-a-Thon", tracker: "CleanAThon", help: "", hostTasks: `${WIKI}Space:Clean-a-Thon_Host_Tasks` }, // no help page yet
    source: { word: "Source-a-Thon", tracker: "SourceaThon", help: `${WIKI}Help:Source-a-Thon`, hostTasks: `${WIKI}Space:Source-a-Thon_Host_Tasks` },
};

/** The year's marathons. To add a year, copy these four lines. */
export const EVENTS = [
    { id: "connect-2027-01", kind: "connect", name: "Connect-a-Thon XIX", start: "2027-01-15", code: "202701", badge: "connect_a_thon_xix", logo: "WikiTree_Event_Images-65.png" },
    { id: "clean-2027", kind: "clean", name: "Clean-a-Thon VI", start: "2027-04-16", code: "2027", badge: "", logo: "WikiTree_Event_Images-66.png" },
    { id: "connect-2027-02", kind: "connect", name: "Connect-a-Thon XX", start: "2027-07-16", code: "202702", badge: "connect_a_thon_xx", logo: "WikiTree_Event_Images-67.png" },
    { id: "source-2027", kind: "source", name: "Source-a-Thon XII", start: "2027-10-01", code: "2027", badge: "source_a_thon_2027", logo: "WikiTree_Event_Images-72.png" },
];

export const findEvent = (id) => EVENTS.find((e) => e.id === id);

/** The same day of the month before (31 March -> 28 February). */
export function monthBefore(iso) {
    const { y, m, d } = parseISO(iso);
    const last = new Date(Date.UTC(y, m - 1, 0));
    return new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(d, last.getUTCDate()))).toISOString().slice(0, 10);
}

/** The Monday on or before a date. */
export const mondayOnOrBefore = (iso) => addDays(iso, -((weekdayIndex(iso) + 6) % 7));

/** "13:00 UTC" for a moment. */
export const utc24 = (ms) => `${inZone(ms, "UTC").time} UTC`;

/** "WikiTree_Event_Images-65.png" from the file name or any address that ends in it. */
export const logoFile = (text) => (String(text || "").match(/([\w.-]+\.(?:png|jpe?g|gif))\s*$/i) || ["", ""])[1];

/** Everything that follows from the marathon's start date (the kit's own date while the box is empty). */
export function derive(event, v) {
    const kind = KINDS[event.kind];
    const start = isValidISO(v.start) ? v.start : event.start;
    const end = addDays(start, 3);
    const monday = mondayOnOrBefore(monthBefore(start));
    // Registration can open later than the Monday (the post goes up that Monday, hidden), or earlier.
    const reg = /^\d{4}-\d{2}-\d{2}$/.test(v.regOpen || "") && v.regOpen < start ? v.regOpen : monday;
    const post = reg < monday ? reg : monday;
    const close = addDays(start, -2);
    const startMs = zonedToUtcMs(start, "08:00");
    const endMs = zonedToUtcMs(end, "08:00");
    const regId = (v.regId.match(/\d{5,}/) || [""])[0];
    return {
        kind: event.kind, word: kind.word, name: v.name,
        start, end, reg, post, hidden: post !== reg, close, startMs, endMs,
        startText: `${weekdayDayMonth(start)} ${start.slice(0, 4)}, at 8 AM ET (${utc24(startMs)})`,
        endText: `${weekdayDayMonth(end)}, at 8 AM ET (${utc24(endMs)})`,
        closeText: weekdayDayMonth(close),
        dates: `${dayMonthYear(start)} to ${dayMonthYear(end)}`,
        help: kind.help, hostTasks: kind.hostTasks,
        tracker: `${PLUS}${kind.tracker}/${v.code}/User.htm`,
        badges: v.badge ? `https://www.wikitree.com/index.php?title=Special:Badges&b=${v.badge}` : "",
        regId, regUrl: regId ? `https://www.wikitree.com/g2g/${regId}` : "",
        logo: logoFile(v.logo),
    };
}

/** The dates shown at the top of the checklist. */
export const keyDates = (d) => [
    ["Six weeks before", addDays(d.start, -42)],
    ...(d.hidden ? [["Registration post goes up (hidden)", d.post]] : []),
    ["Registration opens", d.reg],
    ["One week before", addDays(d.start, -7)],
    ["Registration closes (midnight ET)", d.close],
    ["Starts, 8 AM ET", d.start],
    ["Ends, 8 AM ET", d.end],
];
