// The text and the checks behind the captains' and hosts' pages. Nothing here touches the page, so the tests can run it.

const plain = (s) => String(s || "").replace(/[[\]|{}<>]/g, " ").replace(/\s+/g, " ").trim();
const link = (m) => `[[${m.id}|${plain(m.name) || m.id}]]`;
const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
export const isCaptain = (team, m) => team.captains.some((c) => same(c.id, m.id));

/** Captains first, then by name ("name") or in the order they registered ("joined"), which is the order they're on the sheet. */
export const inOrder = (team, order = "name") => [...team.members].sort((a, b) => isCaptain(team, b) - isCaptain(team, a) || (order === "joined" ? 0 : (a.name || a.id).localeCompare(b.name || b.id)));

/** The list on the page: each member with n, their place in registration order, sorted by "n", "name", "id", or "email". Blank emails are always last. */
export function sortMembers(team, by = "n", down = false) {
    const text = { name: (m) => m.name || m.id, id: (m) => m.id.replace(/_/g, " "), email: (m) => m.email }[by];
    const compare = (a, b) => (text ? text(a).localeCompare(text(b), "en", { numeric: true, sensitivity: "base" }) || a.n - b.n : a.n - b.n);
    return team.members.map((m, i) => ({ ...m, n: i + 1 })).sort((a, b) => (by === "email" && !a.email - !b.email) || (down ? -1 : 1) * compare(a, b));
}

export const wikiList = (team, order) => inOrder(team, order).map((m) => `* ${link(m)}${isCaptain(team, m) ? " (captain)" : ""}`).join("\n");

export const wikiTable = (team, order) => ['{| border="1" class="wikitable sortable"', "! # !! Member !! WikiTree ID",
    ...inOrder(team, order).flatMap((m, i) => ["|-", `| ${i + 1} || ${link(m)}${isCaptain(team, m) ? " (captain)" : ""} || ${m.id}`]), "|}"].join("\n");

/** Everyone's address except the captain's own, for the Bcc box. */
export function bccList(team, myId) {
    const seen = new Set();
    return inOrder(team).filter((m) => m.email && !same(m.id, myId)).map((m) => m.email).filter((e) => !seen.has(e.toLowerCase()) && seen.add(e.toLowerCase()));
}
export const withoutEmail = (team) => team.members.filter((m) => !m.email);

/** Registration closes at midnight ET two days before the start: 32 hours before 8 AM ET on the day. */
export const closesAt = (marathon) => marathon.startMs - 32 * 3600000;

// ---- livecasts

/** What a livecast still needs. Someone marked * may be unavailable, so they don't count. */
export function needs(cast) {
    const sure = (list) => list.filter((p) => !p.star);
    const cohosts = sure(cast.cohosts).length;
    return {
        admin: !sure(cast.lead).some((p) => p.admin), // only an admin host can be the main host
        cohosts: cohosts === 0 ? "none" : cohosts === 1 ? "one" : "",
        backup: !sure(cast.backup).length,
    };
}
export const needsHelp = (cast) => { const n = needs(cast); return n.admin || Boolean(n.cohosts) || n.backup; };

/** The bars at the top of the hosts' page: how many livecasts have each thing. A full bar means all of them do. */
const COVERED = [
    { id: "set", label: "All set", has: (n) => !n.admin && !n.cohosts && !n.backup },
    { id: "lead", label: "Main host", has: (n) => !n.admin },
    { id: "one", label: "At least 1 co-host", has: (n) => n.cohosts !== "none" },
    { id: "two", label: "At least 2 co-hosts", has: (n) => !n.cohosts },
    { id: "backup", label: "Backup", has: (n) => !n.backup },
];
export const progress = (casts) => COVERED.map(({ id, label, has }) => ({ id, label, count: casts.filter((c) => has(needs(c))).length }));

/**
 * Hosts with no spot on any of this marathon's livecasts, by name. A host is "maybe" when a livecast has their name but the sheet
 * doesn't say which host it is (two hosts called Amy).
 */
export function notSignedUp(hosts, casts) {
    const name = (s) => String(s || "").trim().toLowerCase();
    const people = casts.flatMap((c) => [...c.lead, ...c.cohosts, ...c.backup]);
    const ids = new Set(people.filter((p) => p.id).map((p) => p.id.toLowerCase()));
    const names = new Set(people.filter((p) => !p.id).map((p) => name(p.name)));
    return hosts.filter((x) => !ids.has(x.id.toLowerCase())).map((x) => ({ ...x, maybe: Boolean(x.name) && names.has(name(x.name)) }))
        .sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id) || a.id.localeCompare(b.id));
}

const mine = (list, id) => list.some((p) => same(p.id, id));
/** For each spot: "mine", "open", or "" (not yours to take). */
export function spots(cast, me, now) {
    const past = cast.ms <= now;
    const lead = mine(cast.lead, me.id), cohosts = mine(cast.cohosts, me.id), backup = mine(cast.backup, me.id);
    const state = (held, can) => (held ? "mine" : !past && can ? "open" : "");
    return {
        lead: state(lead, me.canLead && !cast.lead.length && !cohosts && !backup),
        cohosts: state(cohosts, !lead),
        backup: state(backup, me.canLead && !cast.backup.length && !lead),
    };
}

export function dayIn(ms, zone) {
    return new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "long", month: "long", day: "numeric" }).format(ms);
}
export function timeIn(ms, zone) {
    return new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" }).format(ms).replace(":00", "").replace(/\s/g, " ");
}
export const CAST_NAMES = { 1: "Kickoff", 5: "Midnight Madness", 11: "Midnight Madness", 17: "Midnight Madness", 19: "Wrap-up" };
