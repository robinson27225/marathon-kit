// The G2G registration post: title, text, tags, and the answers people comment on to join a team.
// The text is a small Markdown-like source (see ../richtext.js); the page copies it as formatted text.
// The Marathon sign-ups bookmark finds the team answers by the words "comment here to join", so keep them.

export const GROUPS = ["Country", "USA", "Non-Regional"];
const WIKI = "https://www.wikitree.com/wiki/";

/** One spelling for a team's name, so "Team L'Chaim" on G2G and "Team L’Chaim" in the sheet match. */
export const teamKey = (name) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "").replace(/^team|team$/g, "");

/** A to Z by team name, ignoring case and accents. A team with no name yet goes last. */
export const byName = (a, b) => !a.name.trim() - !b.name.trim() || a.name.localeCompare(b.name, "en", { sensitivity: "base" });

/** G2G shows 20 answers a page. "?show=" opens whichever page has the answer; a bare "#a123" only works on page 1. */
export const answerLink = (url) => url.replace(/^(https:\/\/www\.wikitree\.com\/g2g\/\d+[^?#\s]*)(?:\?[^#\s]*)?#a(\d+)$/, "$1?show=$2#a$2");

/** The bookmark's "Copy team links" list ("Team<tab>address" lines) -> Map of team key -> address. */
export function readTeamLinks(text) {
    const map = new Map();
    for (const line of text.split("\n")) {
        const m = line.match(/^(.*?)\t\s*(https:\/\/www\.wikitree\.com\/\S+)\s*$/);
        if (m && teamKey(m[1])) map.set(teamKey(m[1]), answerLink(m[2]));
    }
    return map;
}

/** "Name (ID), Name (ID)" -> [{ name, id }] */
export const readCaptains = (text) => [...text.matchAll(/([^,;()]+?)\s*\(([^()\s]+-\d+)\)/g)].map((m) => ({ name: m[1].replace(/^\s*(?:and|&)\s+/i, "").trim(), id: m[2] }));

const joinNames = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} & ${list[list.length - 1]}`);

/** [Canada](Project:Canada) -> [Canada](https://www.wikitree.com/wiki/Project:Canada) */
const fullLinks = (text) => text.replace(/\]\((?!https?:)([^)\s]+)\)/g, `](${WIKI}$1)`);
const fullAddress = (text) => (/^https?:/.test(text) ? text : WIKI + text);

const GOAL = {
    connect: "The goal of our 72-hour marathon: bring the world closer together by adding missing relatives to existing profiles.",
};

export function regTitle(d) {
    return { text: `Have you registered for ${d.name} yet?`, notes: [] };
}

export function regBody(v, teams, d) {
    const notes = [];
    const links = readTeamLinks(v.teamLinks);
    const goal = GOAL[d.kind];
    if (!goal) notes.push(`The sentence about the goal isn't written yet for the ${d.word}. Fill in [GOAL].`);
    const unsure = links.get("unsure");
    if (!unsure) notes.push("\"Comment here with a few words\" isn't a link yet. It becomes one when you paste the team links.");
    const name = d.help ? `[${d.word}](${d.help})` : d.word;
    const out = [
        `The ${name} is coming up! ${goal || "The goal of our 72-hour marathon: [GOAL]."}`,
        `It starts ${d.startText}, and runs until ${d.endText}.`,
        "Will you join us? It's free, and everyone is welcome.",
        `To register, choose a team from the list below, then click "comment" in that team's section to join. If you aren't sure, ${unsure ? `[comment here with a few words](${unsure})` : "comment here with a few words"} about your location or your genealogical interests, and we'll assign you to a team.`,
        `Registration closes at midnight ET on ${d.closeText}.`,
    ];
    const extra = [];
    if (d.help) extra.push(`[Help page](${d.help})`);
    if (v.video.trim()) {
        extra.push(`[How-to video](${v.video.trim()})`);
        notes.push("Check that the how-to video is still the right one.");
    }
    if (extra.length) out.push(extra.join(" / "));
    out.push("(Comment below the team answer. Comments here at the top will be moved or hidden once read. Please do not select any team answer as the \"Best Answer\".)");
    notes.push("Add the registration picture yourself after you paste.");
    notes.push("The list of teams goes in a comment on the post, not here: see step 3.");
    return { text: out.join("\n"), notes };
}

/** The list of teams by type, posted as a comment on the registration post once the team answers are up. */
export function regTeamList(v, teams) {
    const notes = [];
    const links = readTeamLinks(v.teamLinks);
    const out = [];
    const unlinked = [];
    for (const group of GROUPS) {
        const list = teams.filter((t) => t.group === group && t.name.trim()).sort(byName);
        if (!list.length) continue;
        out.push(`**${group} Teams**`);
        for (const t of list) {
            const url = links.get(teamKey(t.name));
            if (!url) unlinked.push(t.name);
            out.push(`* ${url ? `[${t.name}](${url})` : t.name}${t.note.trim() ? ` (${t.note.trim()})` : ""}`);
        }
    }
    if (!teams.length) notes.push("There are no teams yet. Add them in step 2.");
    else if (unlinked.length) notes.push(unlinked.length === teams.length ? "The team names aren't links yet. Add the team answers, then paste the team links above." : `These teams have no link yet: ${unlinked.join(", ")}.`);
    return { text: out.join("\n"), notes };
}

export const regFields = () => ({ category: "The Tree House", tags: "connect-a-thon challenges wikitree_events announcements wikitree_love" });

export const UNSURE = "Unsure of what team to join? Tell us a little about what you like to work on or which locations, and we'll help you pick one!";

/** One team's answer. */
export function teamAnswer(t) {
    const notes = [];
    const name = t.name.trim();
    const title = t.space.trim() ? `[${name}](${fullAddress(t.space.trim())})` : name;
    if (!t.space.trim()) notes.push("This team has no Space page.");
    const captains = readCaptains(t.captains);
    if (!captains.length) notes.push("This team has no captain.");
    const picture = t.picture.trim() ? `![${name} picture](${t.picture.trim()})` : "";
    const lines = [`${picture}**${title}** - comment here to join`];
    if (captains.length) lines.push(`* ${captains.length > 1 ? "Captains" : "Captain"}: ${joinNames(captains.map((c) => `[${c.name}](${WIKI}${c.id})`))}`);
    for (const line of t.details.split("\n")) if (line.trim()) lines.push(`* ${fullLinks(line.trim())}`);
    const chat = chatLines(t);
    lines.push(...chat.lines);
    notes.push(...chat.notes);
    return { text: lines.join("\n"), notes };
}

/** A G2G post number or address -> its full address. */
export const g2gAddress = (text) => (/^\d+$/.test(text) ? `https://www.wikitree.com/g2g/${text}` : /^https?:/.test(text) ? text : `https://www.wikitree.com/${text.replace(/^\/+/, "")}`);

/** The team's preferred way to talk (Discord unless it says otherwise), and its own G2G chat if it has one. */
export function chatLines(t) {
    const discord = t.discord.trim(), link = t.contactLink.trim(), g2g = t.chat.trim() ? g2gAddress(t.chat.trim()) : "";
    const contact = t.contact.trim() || (discord ? "Discord" : "");
    const lines = [], notes = [];
    let main = "";
    if (/^discord$/i.test(contact)) {
        main = discord ? `[Discord](${discord})` : "Discord";
        if (!discord) notes.push("This team has no Discord link.");
    } else if (/^e-?mail$/i.test(contact)) main = "email";
    else if (/^g2g/i.test(contact)) {
        main = g2g ? `[G2G team chat](${g2g})` : "G2G team chat";
        if (!g2g) notes.push("This team's preferred contact is its G2G chat, but there is no G2G chat yet.");
    } else if (contact) main = link ? `[${contact}](${link})` : contact;
    if (main) lines.push(`* Primary chat method: ${main}`);
    else notes.push("This team has no chat method.");
    if (g2g && !/^g2g/i.test(contact)) lines.push(`* [Team chat on G2G](${g2g})`);
    return { lines, notes };
}
