// The marathon's social media plan: what to post when, the picture for each post, and ready-to-paste text.
// The pictures come from the marathon pack (make_pack.py in Claude Tasks/marathon-packs), which reads this file,
// so the file names and dates here and in the pack always agree.
// Anyone can read this file on the server: no codes, addresses, or sheet links.
import { addDays, dayMon, weekdayIndex, weekdayName, yyyymmdd } from "../dates.js";
import { livecasts, zooms } from "./hangouts.js";
import { lastConnect } from "./helppage.js";

const WIKI = "https://www.wikitree.com/wiki/";
const HANGOUTS = `${WIKI}Help:Challenge_Hangouts`;
const TAGS = "#WhereGenealogistsCollaborate #CollaborativeGenealogy";

/** What differs between the kinds, for pictures and posts. */
export const SOCIAL_KINDS = {
    connect: { code: "CAT", tag: "#ConnectAThon", emoji: "🧩", mission: "add missing people to our tree, each with a source", short: "add missing people to the tree" },
    clean: { code: "ECAT", tag: "#CleanAThon", emoji: "🧹", mission: "correct WikiTree Errors, carefully and responsibly", short: "correct errors on the tree" },
    source: { code: "SAT", tag: "#SourceAThon", emoji: "📜", mission: "add sources to profiles that have none", short: "add sources to unsourced profiles" },
};

/** "CAT XIX": the marathon's short name in file names. */
export const packCode = (d) => `${SOCIAL_KINDS[d.kind].code} ${(d.name.match(/\s(\S+)$/) || ["", ""])[1]}`.trim();

/** When each post goes out, counted like the checklist: from the start (Friday), or from the day registration opens ("fri", 1: the first Friday after it). */
export const POSTS = [
    { code: "REG", at: ["reg", 0], title: "Registration is open", pictures: ["square", "short"] },
    { code: "WHAT", at: ["fri", 1], title: "What is it?", pictures: ["square"] },
    { code: "TEAMS", at: ["fri", 2], title: "Which team will you join?", pictures: ["square"] },
    { code: "REMIND", at: -10, title: "Have you registered yet?", pictures: ["square"] },
    { code: "LAST", at: -2, title: "Registration closes tonight", pictures: ["square"] },
    { code: "KO", at: -1, title: "Starts tomorrow", pictures: ["square", "short"] },
    { code: "DAY1", at: 0, title: "Day 1 schedule", pictures: ["square"] },
    { code: "DAY2", at: 1, title: "Day 2 schedule", pictures: ["square"] },
    { code: "DAY3", at: 2, title: "Day 3 schedule", pictures: ["square"] },
    { code: "THANKS", at: 4, title: "Thank you, with the total", pictures: ["square"] },
];

const fridayAfter = (iso) => addDays(iso, ((5 - weekdayIndex(iso) + 6) % 7) + 1);
const dateOf = (at, d) => (!Array.isArray(at) ? addDays(d.start, at) : at[0] === "fri" ? addDays(fridayAfter(d.reg), 7 * (at[1] - 1)) : addDays(d.reg, at[1]));
const clock = (time) => ({ "00:00": "Midnight", "12:00": "Noon" })[time] || `${+time.slice(0, 2) % 12 || 12} ${+time.slice(0, 2) < 12 ? "AM" : "PM"}`;
const list = (items) => (items.length < 3 ? items.join(" and ") : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`);
const commas = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** The livecasts and Zooms of one ET day of the marathon (0 = Friday), for the daily posts and pictures. */
export function daySchedule(d, slots, day) {
    const iso = addDays(d.start, day);
    const lives = livecasts(d, slots).filter((s) => s.et.iso === iso || (day === 2 && s.et.iso === addDays(iso, 1)));
    return {
        iso,
        lives: lives.map((s, n) => ({ n: s.i + 1, iso: s.et.iso, time: clock(s.et.time), label: s.i === 0 ? "Kick-off" : s.i === slots.length - 1 ? "Wrap-up" : s.et.time === "00:00" ? "Midnight Madness" : "", monday: s.et.iso !== iso })),
        zooms: zooms(d).filter((z) => z.et.iso === iso).map((z) => clock(z.et.time)),
    };
}

/** The episode list for the YouTube covers: number, ET day and time, and what is special about it. */
export function episodes(d, slots) {
    return livecasts(d, slots).map((s) => ({
        n: s.i + 1, iso: s.et.iso, weekday: weekdayName(s.et.iso), dayMon: dayMon(s.et.iso), time: clock(s.et.time),
        label: s.i === 0 ? "Kick-off" : s.i === slots.length - 1 ? "Wrap-up" : s.et.time === "00:00" ? "Midnight Madness" : (s.special.match(/^\((.*)\)$/) || ["", ""])[1],
        hosts: [...s.lead, ...s.cohosts].filter((x) => !x.star).map((x) => x.name),
        file: `${yyyymmdd(s.et.iso)} ${packCode(d)} EP${String(s.i + 1).padStart(2, "0")} YT.png`,
    }));
}

/** The registration post when its number is in, otherwise the help page (the Clean-a-Thon has none yet: G2G). */
const signUp = (d) => d.regUrl || d.help || "https://www.wikitree.com/g2g/";

/** Every post with its date, picture files, and text (main, and Instagram and TikTok, which say "Link in bio"). */
export function socialPlan(d, v, slots, teams = []) {
    const k = SOCIAL_KINDS[d.kind];
    const code = packCode(d);
    const startDay = `Friday ${dayMon(d.start)}`;
    const total = String(v.arcProfiles || "").replace(/[^\d]/g, "");
    const last = d.kind === "connect" ? lastConnect() : null;
    const text = {
        REG: [`${k.emoji} Registration is open for ${d.name}! Join a team to ${k.short} in 72 hours. Free for all members. Starts ${startDay}, 8 AM ET.`, signUp(d)],
        WHAT: [`What is a ${d.word}? 72 hours of teamwork to ${k.mission}. Livecasts all weekend and prizes to win!`, signUp(d)],
        TEAMS: [`${teams.length > 1 ? `${teams.length} teams` : "Teams"} from around the world are getting ready for ${d.name}. Which one will you join? Sign up by Wednesday ${dayMon(d.close)} at midnight ET.`, signUp(d)],
        REMIND: [`Have you registered for ${d.name} yet? ${last ? `Last time, teams added ${commas(last.profiles)} people to the tree. ` : ""}It starts ${startDay} at 8 AM ET. ${k.emoji}`, signUp(d)],
        LAST: [`Last call! Registration for ${d.name} closes tonight at midnight ET. The marathon starts Friday at 8 AM ET. Pick a team and join us. ${k.emoji}`, signUp(d)],
        KO: [`${d.name} starts tomorrow, ${startDay}, at 8 AM ET! Join the kick-off livecast on YouTube @WikiTreers, then every four hours all weekend.`, HANGOUTS],
        THANKS: [total ? `Thank you! In 72 hours, ${d.word} teams ${d.kind === "connect" ? "added" : d.kind === "source" ? "sourced" : "corrected"} ${commas(total)} ${d.kind === "clean" ? "errors" : "profiles"}. ${k.emoji} Congratulations to every team, and thank you to our hosts.` : "", (v.highlightsId || "").match(/\d{5,}/) ? `https://www.wikitree.com/g2g/${v.highlightsId.match(/\d{5,}/)[0]}` : signUp(d)],
    };
    for (const day of [0, 1, 2]) {
        const s = daySchedule(d, slots, day);
        const times = s.lives.filter((x) => !x.monday).map((x) => x.time);
        text[`DAY${day + 1}`] = [`Day ${day + 1} of ${d.name}! Livecasts on YouTube @WikiTreers at ${list(times)} ET. Zooms at ${list(s.zooms)} ET.`, HANGOUTS];
    }
    return POSTS.map((p) => {
        const date = dateOf(p.at, d);
        const [body, link] = text[p.code];
        const files = p.pictures.map((kind) => `${yyyymmdd(date)} ${code} ${p.code}.${kind === "short" ? "mp4" : "png"}`);
        const tags = `${k.tag} ${TAGS}`;
        return {
            ...p, date, files,
            caption: body ? `${body}\n\n${link}\n\n${tags}` : "",
            captionBio: body ? `${body}\n\nLink in bio.\n\n${tags}` : "",
            waits: p.code === "THANKS" && !total ? "Waits for the final total (Help page tab, Archives row: Profiles)" : "",
        };
    });
}
