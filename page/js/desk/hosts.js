// The hosts' page: the 19 livecasts in the host's own time zone, spots to sign up for, and their headshot.
import { ET } from "../config.js";
import { h, announce } from "../dom.js";
import { ask } from "./session.js";
import { start, saving, card } from "./shell.js";
import { needs, needsHelp, notSignedUp, progress, spots, dayIn, timeIn, CAST_NAMES } from "./text.js";

const ROLE = { lead: "Main host", cohosts: "Co-host", backup: "Backup" };
const SIGN_UP = { lead: "Be the main host", cohosts: "Co-host", backup: "Be the backup" };
const myZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || ET;
function works(zone) { try { new Intl.DateTimeFormat("en-US", { timeZone: zone }); return true; } catch { return false; } }

let data, zone, filter = "all";

function zoneCard(redraw) {
    const where = h("div", { class: "small mt-1", "aria-live": "polite" });
    const zones = [...new Set([...(Intl.supportedValuesOf?.("timeZone") || []), "UTC", ET, zone])].sort();
    const select = h("select", { class: "form-select", id: "zone", onchange: () => { zone = select.value; where.replaceChildren(); redraw(); } }, zones.map((z) => h("option", { value: z, text: z.replace(/_/g, " ") })));
    select.value = zone;
    if (data.listed === false) return card("Your time zone", h("label", { class: "form-label", for: "zone", text: "Show livecast times in" }), select,
        h("div", { class: "form-text", text: "This is our guess from your computer. Pick another to see the times there. It isn't saved, because you aren't on the WikiTree Hosts sheet." }));
    const save = h("button", { type: "button", class: "btn btn-primary", onclick: () => saving(save, where, async () => { await ask("saveZone", { zone }); data.zone = zone; }, "Saved. We'll show this time zone next time.") }, "Save");
    return card("Your time zone", h("label", { class: "form-label", for: "zone", text: "Show livecast times in" }), h("div", { class: "input-group" }, select, save),
        h("div", { class: "form-text", text: data.zone ? "Listed by region and city." : "This is our guess from your computer. Pick the right one if it's wrong, then save it." }), where);
}

/** The livecasts still to come: a bar for each thing they need, filling up as hosts sign up. */
function progressCard(casts) {
    return [h("ul", { class: "cast-bars list-unstyled mb-1" }, progress(casts).map((p) => h("li", {},
        h("span", { text: p.label }),
        h("span", { class: "cast-track", "aria-hidden": "true" }, p.count ? h("span", { class: `stage-${p.id}`, style: `width: ${(100 * p.count) / casts.length}%` }) : null),
        h("span", {}, h("strong", { text: p.count }), ` of ${casts.length}`)))),
    h("p", { class: "form-text mb-0", text: "Each bar is full when every livecast has it. All set means a main host, at least two co-hosts, and a backup." })];
}

function castRow(cast, redraw) {
    const past = cast.ms <= Date.now();
    const n = needs(cast), open = spots(cast, data, Date.now());
    const where = h("div", { class: "small", "aria-live": "polite" });
    const names = (list) => (list.length ? list.map((p) => `${p.name}${p.star ? " (may be unavailable)" : ""}`).join(", ") : "Open");
    const when = `${dayIn(cast.ms, zone)}, ${timeIn(cast.ms, zone)}`;
    const button = (role) => {
        if (!open[role] || (past && open[role] === "mine")) return null;
        const on = open[role] === "open";
        const b = h("button", { type: "button", class: `btn btn-sm ${on ? "btn-primary" : "btn-secondary"}`, "data-spot": `${cast.n}-${role}`, "aria-label": `${on ? SIGN_UP[role] : `Give up ${ROLE[role].toLowerCase()}`}, ${when}`, onclick: async () => {
            const got = await saving(b, where, () => ask("signUp", { n: cast.n, role, on }));
            if (!got) return;
            data.casts = got.casts;
            redraw();
            announce(on ? `You're signed up: ${ROLE[role].toLowerCase()}, ${when}` : `You gave up ${ROLE[role].toLowerCase()}, ${when}`);
            document.querySelector(`[data-spot="${cast.n}-${role}"]`)?.focus();
        } }, on ? SIGN_UP[role] : `Give up ${ROLE[role].toLowerCase()}`);
        return b;
    };
    const flags = past ? [] : [n.admin ? "Needs an admin host" : "", n.cohosts === "none" ? "Needs co-hosts" : n.cohosts === "one" ? "Needs another co-host" : "", n.backup ? "Needs a backup" : ""].filter(Boolean);
    const held = Object.values(open).includes("mine");
    return h("li", { class: `cast${flags.length ? " cast-needs" : ""}${past ? " cast-past" : ""}` },
        h("div", { class: "cast-when" }, h("strong", { text: timeIn(cast.ms, zone) }), zone === ET ? null : h("div", { class: "small", text: `${dayIn(cast.ms, ET).slice(0, 3)} ${timeIn(cast.ms, ET)} ET` }), CAST_NAMES[cast.n] ? h("div", { class: "small", text: CAST_NAMES[cast.n] }) : null),
        h("div", { class: "cast-who" },
            h("dl", {}, ["lead", "cohosts", "backup"].map((r) => h("div", {}, h("dt", { text: r === "cohosts" ? "Co-hosts" : ROLE[r] }), h("dd", { text: names(cast[r]) })))),
            flags.map((t) => h("span", { class: "cast-flag", text: t })), held ? h("span", { class: "cast-mine", text: "You're signed up" }) : null, past ? h("span", { class: "small", text: "Already started" }) : null),
        h("div", { class: "cast-do" }, button("lead"), button("cohosts"), button("backup"), where));
}

/** For the WikiTree Team only (the script sends "hosts" to nobody else): the hosts with no spot this marathon. */
function waitingList() {
    const waiting = notSignedUp(data.hosts, data.casts);
    const group = (title, list) => (list.length ? [h("h3", { class: "h6 mt-3", text: `${title} (${list.length})` }), h("ul", { class: "cast-waiting mb-0" }, list.map((x) => h("li", {},
        h("a", { href: `https://www.wikitree.com/wiki/${encodeURIComponent(x.id)}`, target: "_blank", rel: "noopener", text: x.name || x.id }), x.name ? ` (${x.id})` : "",
        x.maybe ? h("span", { class: "cast-flag", text: `Check: a livecast has "${x.name}" with no WikiTree ID` }) : null)))] : []);
    const signedUp = data.hosts.length - waiting.length;
    return [h("p", { class: "mb-0", text: waiting.length ? `${signedUp} of ${data.hosts.length} hosts have signed up for ${data.marathon.name}. These haven't yet. Only the WikiTree Team sees this list.` : `Every host has signed up for ${data.marathon.name}.` }),
        ...group("Admin hosts", waiting.filter((x) => x.admin)), ...group("Co-hosts", waiting.filter((x) => !x.admin))];
}

function headshotCard() {
    const where = h("div", { class: "small mt-1", "aria-live": "polite" });
    const picture = h("div", { class: "desk-headshot", "aria-live": "polite" }, h("span", { class: "small", text: "Loading..." }));
    ask("headshot").then((r) => picture.replaceChildren(r.picture ? h("img", { src: r.picture, alt: `${data.name}'s headshot` }) : h("span", { class: "small", text: "We don't have a headshot of you yet." })))
        .catch(() => picture.replaceChildren(h("span", { class: "small", text: "Your headshot can't be shown right now." })));
    const input = h("input", { class: "form-control", id: "headshot", type: "url", spellcheck: "false", "aria-describedby": "headshot-help" });
    const save = h("button", { type: "submit", class: "btn btn-primary" }, "Send");
    const sent = h("p", { class: "small mb-0", text: data.headshotLink ? `The last link you sent: ${data.headshotLink}` : "" });
    return card("Your headshot", h("div", { class: "row" }, h("div", { class: "col-sm-4 col-md-3 mb-3" }, picture),
        h("form", { class: "col-sm-8 col-md-9", novalidate: true, onsubmit: async (e) => {
            e.preventDefault();
            const got = await saving(save, where, () => ask("saveHeadshot", { link: input.value.trim() }), "Sent. We'll swap it in by hand, so it won't change here right away.");
            if (got) { input.value = ""; sent.textContent = `The last link you sent: ${got.headshotLink}`; }
        } }, h("label", { class: "form-label", for: "headshot", text: "Want us to use a different photo? Link to a high-resolution one" }), h("div", { class: "input-group" }, input, save),
            h("div", { class: "form-text", id: "headshot-help", text: "Google Drive, Dropbox, or a WikiTree photo all work. Check that anyone with the link can open it. We use headshots on livecast covers and social posts." }), where, sent)));
}

start("host", (got) => {
    data = got;
    zone = data.zone && works(data.zone) ? data.zone : myZone();
    const list = h("div");
    const bar = h("div"), top = card("Livecast sign-ups", bar);
    const waiting = data.hosts ? h("div") : null;
    const choices = { all: "All livecasts", needs: "Needs hosts", mine: "Mine" };
    const buttons = Object.entries(choices).map(([k, label]) => h("button", { type: "button", class: "btn btn-secondary btn-sm", "aria-pressed": String(k === filter), onclick: () => { filter = k; redraw(); } }, label));
    const redraw = () => {
        const now = Date.now();
        buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(Object.keys(choices)[i] === filter)));
        const ahead = data.casts.filter((c) => c.ms > now);
        top.hidden = !ahead.length;
        waiting?.replaceChildren(...waitingList());
        if (ahead.length) bar.replaceChildren(...progressCard(ahead));
        const shown = data.casts.filter((c) => (filter === "needs" ? c.ms > now && needsHelp(c) : filter === "mine" ? Object.values(spots(c, data, now)).includes("mine") : true));
        const days = new Map();
        for (const c of shown) { const d = dayIn(c.ms, zone); days.set(d, [...(days.get(d) || []), c]); }
        list.replaceChildren(...(shown.length ? [...days].flatMap(([d, casts]) => [h("h3", { class: "h6 mt-3", text: d }), h("ul", { class: "list-unstyled mb-0" }, casts.map((c) => castRow(c, redraw)))]) : [h("p", { text: filter === "mine" ? "You haven't signed up for a livecast yet." : "Every livecast has the hosts it needs." })]));
    };
    document.querySelector("#Page").replaceChildren(top, ...(waiting ? [card("Hosts who haven't signed up", waiting)] : []), zoneCard(redraw), card("Livecasts",
        h("p", { text: data.canLead ? "You can sign up as the main host, a co-host, or the backup. Every livecast needs an admin host, who goes live and ends the broadcast." : "You can sign up to co-host as many livecasts as you like. An admin host goes live and ends the broadcast." }),
        h("div", { class: "btn-group", role: "group", "aria-label": "Show" }, buttons), list), headshotCard());
    redraw();
});
