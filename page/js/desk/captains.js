// The captains' page: a captain's email, and for each of their teams the logo, G2G chat, members, and anyone missing.
import { ET } from "../config.js";
import { h, announce, copyText, withCode } from "../dom.js";
import { ask } from "./session.js";
import { start, saving, card } from "./shell.js";
import { wikiList, wikiTable, bccList, withoutEmail, sortMembers, isCaptain, closesAt, dayIn } from "./text.js";

const WIKI = "https://www.wikitree.com/wiki/";
const CAPTAINS_PAGE = `${WIKI}Space:Marathon_Team_Captains`;
// The order a captain picked for their team page. Their browser remembers it, so the next copy matches the last one.
const ORDER_KEY = "marathon-kit-markup-order";
const savedOrder = () => { try { return localStorage.getItem(ORDER_KEY) === "joined" ? "joined" : "name"; } catch { return "name"; } };
const saveOrder = (order) => { try { localStorage.setItem(ORDER_KEY, order); } catch { /* it still works for this visit */ } };
const people = (n) => `${n} ${n === 1 ? "person" : "people"}`;
const profile = (id, text) => h("a", { href: WIKI + encodeURIComponent(id), target: "_blank", rel: "noopener", text: text || id });

/** A labelled box with a Save button. `save(value)` returns the tidied value. */
function field({ id, label, value, help, type = "text", save, after }) {
    const input = h("input", { class: "form-control", id, type, value: value || "", spellcheck: "false", ...(help ? { "aria-describedby": `${id}-help` } : {}) });
    const where = h("div", { class: "small mt-1", "aria-live": "polite" });
    const button = h("button", { type: "submit", class: "btn btn-primary" }, "Save");
    return h("form", { class: "mb-3", novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        const saved = await saving(button, where, () => save(input.value.trim()));
        if (saved !== null) { input.value = saved; after?.(saved); }
    } }, h("label", { class: "form-label", for: id, text: label }), h("div", { class: "input-group" }, input, button), help ? h("div", { class: "form-text", id: `${id}-help` }, help) : null, where);
}

function details(team, n) {
    const logo = h("div", { class: "desk-logo" });
    const show = (src) => logo.replaceChildren(src ? h("img", { src, alt: `${team.name} logo`, onerror: () => logo.replaceChildren(h("span", { class: "small", text: "The logo can't be shown." })) }) : h("span", { class: "small", text: "No logo yet" }));
    show(team.logo);
    return card("Logo and G2G chat", h("div", { class: "row" },
        h("div", { class: "col-sm-4 col-md-3 mb-3" }, logo),
        h("div", { class: "col-sm-8 col-md-9" },
            field({ id: `logo-${n}`, label: "Team logo", value: team.logo, type: "url",
                help: withCode("Upload the logo to your team's Space page first. Then open the full-size picture, right-click it, choose Copy image address, and paste it here. It starts with `https://www.wikitree.com/photo.php/`. It's used for every marathon."),
                save: async (logo) => (await ask("saveLogo", { team: team.key, logo })).logo, after: show }),
            field({ id: `chat-${n}`, label: "Team G2G chat", value: team.chat,
                help: "The number in your chat post's address, or the whole address. It's for this marathon only. If your team doesn't have a G2G chat, leave it empty.",
                save: async (chat) => (await ask("saveChat", { team: team.key, chat })).chat }))));
}

/** Everyone on the team, in the order they registered. Each heading sorts by its column; pressing it again turns the order around. */
function memberTable(team) {
    let by = "n", down = false;
    const body = h("tbody");
    const heads = [["n", "#", "registration order"], ["name", "Name", "name"], ["id", "WikiTree ID", "WikiTree ID"], ["email", "Email", "email"]].map(([key, label, said]) => {
        const mark = h("span", { class: "sort-mark", "aria-hidden": "true" });
        const button = h("button", { type: "button", class: "sort-button", title: `Sort by ${said}`, onclick: () => {
            down = by === key && !down;
            by = key;
            draw();
            announce(`Sorted by ${said}${down ? ", reversed" : ""}`);
        } }, key === "n" ? [h("span", { "aria-hidden": "true", text: label }), h("span", { class: "visually-hidden", text: "Registration order" })] : label, mark);
        return { key, mark, cell: h("th", { scope: "col" }, button) };
    });
    const draw = () => {
        for (const { key, mark, cell } of heads) {
            mark.textContent = key === by ? (down ? "▼" : "▲") : "";
            if (key === by) cell.setAttribute("aria-sort", down ? "descending" : "ascending");
            else cell.removeAttribute("aria-sort");
        }
        body.replaceChildren(...sortMembers(team, by, down).map((m) => h("tr", {}, h("td", { text: m.n }), h("td", {}, m.name || m.id, isCaptain(team, m) ? h("strong", { text: " (captain)" }) : null), h("td", {}, profile(m.id)), h("td", { class: m.email ? "desk-email" : "small" }, m.email || "None yet"))));
    };
    draw();
    return h("div", { class: "table-scroll" }, h("table", { class: "table table-sm" }, h("thead", {}, h("tr", {}, heads.map((x) => x.cell))), body));
}

function members(team, data, n) {
    const title = `Registered team members (${team.members.length})`;
    if (!data.ready) return card("Registered team members", h("p", { class: "mb-0", text: `The registration list for ${data.marathon.name} isn't ready yet. Please check back soon.` }));
    if (!team.members.length) return card(title, h("p", { class: "mb-0", text: "Nobody is on the list for your team yet. New sign-ups are added in batches, so recent ones may take a little while to show." }));
    const bcc = bccList(team, data.id);
    const none = withoutEmail(team);
    const markup = h("textarea", { class: "form-control block-text", id: `markup-${n}`, rows: 8, readonly: true, spellcheck: "false", value: "" });
    let make = wikiTable, order = savedOrder();
    const draw = () => { markup.value = make(team, order); };
    draw();
    const pick = (name, id, text, on, choose) => [h("input", { type: "radio", class: "btn-check", name: `${name}-${n}`, id: `${id}-${n}`, checked: on, onchange: () => { choose(); draw(); } }), h("label", { class: "btn btn-secondary btn-sm", for: `${id}-${n}`, text })];
    const pickOrder = (id, text) => pick("order", id, text, order === id, () => { order = id; saveOrder(id); });
    const copyMarkup = h("button", { type: "button", class: "btn btn-primary btn-sm", onclick: () => copyText(markup.value, copyMarkup) }, "Copy markup");
    const copyBcc = h("button", { type: "button", class: "btn btn-primary", disabled: !bcc.length, onclick: () => copyText(bcc.join(", "), copyBcc) }, "Copy email addresses");
    return [
        card(title,
            h("p", { class: "small", text: "In the order people registered. Press a heading to sort by it, and press it again to reverse the order. New sign-ups are added in batches, so recent ones may take a little while to show." }),
            memberTable(team)),
        card("Email your team",
            h("div", { class: "alert alert-warning" }, h("strong", { text: "Paste the addresses in the Bcc box, not To or Cc. " }), "That keeps everyone's email address private."),
            copyBcc,
            h("p", { class: "mt-2 mb-1", text: `${bcc.length} ${bcc.length === 1 ? "address" : "addresses"}, everyone but you.${none.length ? ` ${people(none.length)} on your team ${none.length === 1 ? "has" : "have"} no address on the list yet: ${none.map((m) => m.name || m.id).join(", ")}.` : ""}` }),
            h("p", { class: "mb-0" }, "Need a starting point? There are email templates on ", h("a", { href: CAPTAINS_PAGE, target: "_blank", rel: "noopener", text: "Marathon Team Captains" }), ".")),
        card("Wiki markup for your team page",
            h("div", { class: "block-head" }, h("div", { class: "d-flex flex-wrap gap-2" },
                h("div", { class: "btn-group", role: "group", "aria-label": "Kind of markup" }, pick("kind", "table", "Table", true, () => { make = wikiTable; }), pick("kind", "list", "List", false, () => { make = wikiList; })),
                h("div", { class: "btn-group", role: "group", "aria-label": "Order of names" }, pickOrder("name", "By name"), pickOrder("joined", "By registration"))), copyMarkup),
            h("label", { class: "visually-hidden", for: `markup-${n}`, text: "Wiki markup" }), markup,
            h("p", { class: "form-text mb-0", text: "Captains are always first. By registration puts everyone else in the order they signed up. Email addresses are never in the markup." })),
    ];
}

function missing(team, data, n) {
    const list = h("div");
    const box = h("textarea", { class: "form-control", id: `missing-${n}`, rows: 3, spellcheck: "false" });
    const where = h("div", { class: "small mt-1", "aria-live": "polite" });
    const add = h("button", { type: "submit", class: "btn btn-primary mt-2" }, "Send");
    const draw = () => list.replaceChildren(...(team.missing.length ? [h("h3", { class: "h6 mt-3", text: "Sent so far" }), h("ul", { class: "list-unstyled mb-0" }, team.missing.map((m) => {
        const off = h("button", { type: "button", class: "btn btn-link btn-sm p-0 align-baseline", "aria-label": `Remove ${m.name || m.id}`, onclick: async () => {
            const got = await saving(off, where, () => ask("removeMissing", { team: team.key, id: m.id }), "Removed");
            if (got) { team.missing = got.missing; draw(); }
        } }, "Remove");
        return h("li", { class: "team-row" }, h("span", { class: "team-name" }, m.name ? `${m.name} ` : "", profile(m.id), m.note ? h("span", { class: "small", text: ` ${m.note}.` }) : null), m.copied ? h("span", { class: "small", text: "Added" }) : off);
    }))] : []));
    draw();
    const closes = closesAt(data.marathon);
    if (Date.now() < closes) return card("Someone missing?", h("p", { class: "mb-0", text: `This opens when registration closes, at midnight ET on ${dayIn(closes - 1, ET)}. Then you can send us the WikiTree IDs of anyone who should be on your team but isn't listed. Until then, people can still register themselves.` }), list);
    return card("Someone missing?",
        h("form", { novalidate: true, onsubmit: async (e) => {
            e.preventDefault();
            const got = await saving(add, where, () => ask("addMissing", { team: team.key, ids: box.value }), "Sent");
            if (!got) return;
            team.missing = got.missing;
            where.replaceChildren(h("div", { text: got.added.length ? `Sent: ${got.added.join(", ")}.` : "Nothing new to send." }), ...got.skipped.map((t) => h("div", { class: "slot-bad", text: t })));
            box.value = "";
            draw();
        } },
            h("label", { class: "form-label", for: `missing-${n}`, text: "WikiTree IDs of people who should be on your team" }), box,
            h("div", { class: "form-text", text: "One per line, or with commas between them. We check each ID and look up the name." }), add, where), list);
}

start("captain", (data) => {
    const page = document.querySelector("#Page");
    const body = h("div");
    const show = (i) => {
        const team = data.teams[i];
        body.replaceChildren(
            h("h2", { class: "h4" }, team.page ? h("a", { href: WIKI + team.page.replace(/ /g, "_"), target: "_blank", rel: "noopener", text: team.name }) : team.name),
            ...[members(team, data, i), missing(team, data, i), details(team, i)].flat());
    };
    if (!data.teams.length) return page.replaceChildren(card("No teams yet", h("p", { class: "mb-0", text: `No team has a captain for ${data.marathon.name} yet.` })));
    const staff = data.staff ? h("p", { class: "form-text", text: "You're on the WikiTree Team, so you can see and change every team, as a captain would. What you change is logged with your WikiTree ID." }) : null;
    const choose = data.teams.length > 1 ? card(data.staff ? "Teams" : "Your teams", staff, h("label", { class: "form-label", for: "team", text: "Show" }),
        h("select", { class: "form-select", id: "team", onchange: (e) => show(+e.target.value) }, data.teams.map((t, i) => h("option", { value: i, text: t.name })))) : null;
    const email = data.captain === false ? null : card("Your email address",
        field({ id: "email", label: "Where we write to you", value: data.email, type: "email", save: async (email) => (await ask("saveEmail", { email })).email }));
    page.replaceChildren(...[choose, body, email].filter(Boolean));
    show(0);
});
