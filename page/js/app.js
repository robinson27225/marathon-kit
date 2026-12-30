// The page: the marathon's details on the left; what to do, and the text to paste, on the right.
// Everything stays in this browser. The page never posts, sends, or looks anything up.
import { VERSION, RELEASED, ET } from "./config.js";
import { EVENTS, findEvent, derive, keyDates } from "./events.js";
import { ME } from "./steps.js";
import { buildChecklist, todayList, waitingFor, shortDate } from "./checklist.js";
import { GROUPS, UNSURE, byName, regTitle, regBody, regTeamList, regFields, teamAnswer, readTeamLinks, teamKey } from "./blocks/registration.js";
import { readSheetTeams, readTsv } from "./blocks/sheet.js";
import { PHASES as HELP_PHASES, phaseFor, helpPage, archiveRow, readDivisions, dateRange } from "./blocks/helppage.js";
import { livecasts, zooms, checks, hostTasksPage, hangoutsHelpPage, calendarPage, calendarFile, playlistName, youtubeId, streamyardCode, defaultSlots, hostsForSheet, readSheetHosts } from "./blocks/hangouts.js";
import { socialPlan, episodes, packCode } from "./blocks/social.js";
import { isValidISO, weekdayIndex, weekdayDayMonth, inZone } from "./dates.js";
import { load, save, exportText, importText, emptyPart, emptyTeam, hasWork, startTeams } from "./state.js";
import { startStats } from "./stats.js";
import { gateEnabled, isUnlocked, checkCode, remember, forget, teamMember, rememberedMember, rememberMember } from "./gate.js";
import { finishSignIn, signIn, signOut } from "./desk/session.js";
import { toHtml, toPlain, toElements } from "./richtext.js";
import { h, withCode, announce, copyRich, copyText, download } from "./dom.js";

const $ = (sel) => document.querySelector(sel);
const storage = safeStorage();
let state = load(storage);
let activeTab = "today";
let who = "all";
let hideDone = false;
let openTeam = null; // the team being edited

const event = () => findEvent(state.event);
const part = () => state.parts[state.event];

/** Today's date in ET. Add ?today=2027-01-14 to the page's address to see another day. */
function today() {
    const asked = new URLSearchParams(window.location.search).get("today");
    return isValidISO(asked) ? asked : inZone(Date.now(), ET).iso;
}

function keep() {
    if (!save(storage, state)) showStatus("Your changes can't be saved in this browser. Use Save to file before you close the page.", "danger");
}

function showStatus(text, kind = "warning") {
    $("#Status").replaceChildren(h("div", { class: `alert alert-${kind}`, text }));
}

// ------------------------------------------------------------------ the form

const FIELDS = [
    { key: "start", label: "Start date (a Friday)", type: "date" },
    { key: "regOpen", label: "Registration opens", type: "date", help: "Leave it empty for the Monday a month before. If it opens later, the post still goes up that Monday, hidden." },
    { key: "regId", label: "Registration post number", help: "The number in the post's G2G address. You can paste the whole address." },
    { key: "video", label: "How-to video", placeholder: "https://youtu.be/...", help: "Linked from the registration post. Leave it empty to skip it." },
];
const MORE = [
    { key: "name", label: "Name" },
    { key: "code", label: "Tracker code", help: "Connect-a-Thons use the year and number, such as 202701. The others use the year." },
    { key: "badge", label: "Participant badge", help: "The badge's name, from the end of its page's address." },
    { key: "logo", label: "Logo picture", help: "Its file name on WikiTree, such as WikiTree_Event_Images-65.png. You can paste the picture's address." },
];

function field(f) {
    const id = `F-${f.key}`;
    const input = h("input", { class: "form-control", id, type: f.type || "text", placeholder: f.placeholder, "aria-describedby": f.help ? `${id}-help` : null, value: part().v[f.key] });
    input.addEventListener("input", () => {
        part().v[f.key] = input.value.trim();
        changed();
    });
    return h("div", { class: "mb-3" }, h("label", { class: "form-label", for: id, text: f.label }), input, f.help ? h("div", { class: "form-text", id: `${id}-help`, text: f.help }) : null);
}

function buildForm() {
    const pick = h("select", { class: "form-select", id: "F-event" }, EVENTS.map((e) => h("option", { value: e.id, text: `${state.parts[e.id].v.name} (${state.parts[e.id].v.start.slice(0, 4)})` })));
    pick.value = state.event;
    pick.addEventListener("change", () => {
        state.event = pick.value;
        openTeam = null;
        keep();
        refresh();
        $("#F-event").focus();
    });
    $("#Form").replaceChildren(
        h("fieldset", { class: "form-group-box" }, h("legend", { text: "Marathon" }),
            h("div", { class: "mb-3" }, h("label", { class: "form-label", for: "F-event", text: "Which one" }), pick),
            FIELDS.map(field)),
        h("details", { class: "form-group-box" }, h("summary", { text: "More details" }), MORE.map(field)));
}

let timer;
function changed() {
    clearTimeout(timer);
    timer = setTimeout(() => {
        keep();
        renderStatus();
        renderTab();
    }, 250);
}

function renderStatus() {
    const start = part().v.start;
    if (!isValidISO(start)) return showStatus("Fill in the start date to see the jobs and the text.");
    if (weekdayIndex(start) !== 5) return showStatus(`${weekdayDayMonth(start)} is the start date, but marathons start on a Friday. Check it.`);
    $("#Status").replaceChildren();
}

// ------------------------------------------------------------------ Today and Checklist

const daysTo = (iso) => Math.round((Date.parse(iso) - Date.parse(today())) / 86400000);
function inDays(iso) {
    const n = daysTo(iso);
    return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? `in ${n} days` : `${-n} days ago`;
}

/** One job, with its box to tick. */
function stepRow(s, list, prefix) {
    const p = part();
    const id = `${prefix}-${s.id}`;
    const box = h("input", { class: "form-check-input", type: "checkbox", id });
    box.checked = Boolean(p.checked[s.id]);
    box.addEventListener("change", () => {
        if (box.checked) p.checked[s.id] = true;
        else delete p.checked[s.id];
        keep();
        announce(box.checked ? "Done" : "Not done");
        renderTab(id);
    });
    const waits = box.checked ? [] : waitingFor(s, list, p.checked);
    const note = p.notes[s.id] || "";
    const noteBox = h("textarea", { class: "form-control form-control-sm mt-1", rows: 2, "aria-label": `Note: ${s.text}`, value: note });
    noteBox.hidden = true;
    noteBox.addEventListener("change", () => {
        if (noteBox.value.trim()) p.notes[s.id] = noteBox.value.trim();
        else delete p.notes[s.id];
        keep();
        renderTab();
    });
    const noteButton = h("button", { type: "button", class: "btn btn-link btn-sm p-0", "aria-label": `${note ? "Edit" : "Add"} note: ${s.text}`, onclick: () => { noteBox.hidden = false; noteBox.focus(); } }, note ? "edit note" : "add note");
    const late = !box.checked && s.end < today();
    return h("div", { class: `check-item${box.checked ? " done" : ""}` }, box,
        h("div", { class: "check-body" },
            h("label", { class: "check-text", for: id }, withCode(s.text)),
            h("div", { class: "check-extra" },
                s.who !== ME ? h("span", { class: "who", text: s.who }) : null,
                s.tab ? h("button", { type: "button", class: "btn btn-link btn-sm p-0", onclick: () => switchTab(s.tab) }, "Open the text") : null,
                s.links.map((l) => h("a", { href: l.href, target: "_blank", rel: "noopener", text: l.text })), noteButton),
            waits.length ? h("div", { class: "waits", text: `Do first: ${waits.map((w) => `${w.text.split(/[.,:] |,$/)[0]}${w.who === ME ? "" : ` (${w.who})`}`).join("; ")}` }) : null,
            note ? h("div", { class: "step-note", text: note }) : null, noteBox),
        h("span", { class: `check-due${late ? " late" : ""}`, text: s.when }));
}

function renderToday(d, list) {
    const t = todayList(list, part().checked, today());
    const group = (title, steps, cls = "") => (steps.length ? h("section", { class: `today-group ${cls}` }, h("h3", { text: `${title} (${steps.length})` }), steps.map((s) => stepRow(s, list, "t"))) : null);
    const milestones = [...(d.hidden ? [["The registration post goes up", d.post]] : []), ["Registration opens", d.reg], ["Registration closes", d.close], ["The marathon starts", d.start], ["The marathon ends", d.end]].filter(([, iso]) => iso >= today());
    const out = [
        h("h2", { class: "h4", text: `Today: ${weekdayDayMonth(today())}` }),
        milestones.length ? h("p", {}, milestones.slice(0, 2).map(([label, iso], i) => [i ? " " : "", h("b", { text: `${label} ${inDays(iso)}` }), ` (${shortDate(iso)}).`])) : h("p", { text: "This marathon has ended." }),
        group("Late", t.late, "is-late"), group("Do now", t.now), group("Next 7 days", t.next), group("Waiting on others", t.others),
    ];
    if (!t.left) out.push(h("p", { text: "Everything is done." }));
    else if (!t.late.length && !t.now.length && !t.next.length) out.push(h("p", { text: t.upcoming ? `Nothing for you this week. Next: ${t.upcoming.text} (${t.upcoming.when}).` : "Nothing left for you." }));
    return out;
}

function renderChecklist(d, list) {
    const checked = part().checked;
    const all = list.flatMap((p) => p.steps);
    const people = [...new Set(all.map((s) => s.who))];
    const pick = h("select", { class: "form-select form-select-sm w-auto", id: "Who" }, h("option", { value: "all", text: "Everyone's jobs" }), people.map((n) => h("option", { value: n, text: n === "Everyone" ? "Shared jobs" : `${n}'s jobs` })));
    if (!people.includes(who)) who = "all";
    pick.value = who;
    pick.addEventListener("change", () => ((who = pick.value), renderTab("Who")));
    const hide = h("input", { class: "form-check-input", type: "checkbox", id: "HideDone" });
    hide.checked = hideDone;
    hide.addEventListener("change", () => ((hideDone = hide.checked), renderTab("HideDone")));
    const show = (s) => (who === "all" || s.who === who) && !(hideDone && checked[s.id]);
    const out = [
        h("h2", { class: "h4", text: `${d.name} checklist` }),
        h("div", { class: "d-flex flex-wrap align-items-center gap-3 mb-2" }, h("strong", { text: `${all.filter((s) => checked[s.id]).length} of ${all.length} done` }),
            h("label", { class: "visually-hidden", for: "Who", text: "Whose jobs to show" }), pick, h("span", { class: "form-check mb-0" }, hide, h("label", { class: "form-check-label", for: "HideDone", text: "Hide finished jobs" }))),
        h("dl", { class: "key-dates mb-3" }, keyDates(d).map(([label, iso]) => h("div", {}, h("dt", { text: label }), h("dd", { text: shortDate(iso) })))),
    ];
    for (const p of list) {
        const steps = p.steps.filter(show);
        if (steps.length) out.push(h("section", { class: "check-section" }, h("h3", { text: p.title }), steps.map((s) => stepRow(s, list, "c"))));
    }
    return out;
}

// ------------------------------------------------------------------ G2G posts

const notesList = (notes) => (notes.length ? [h("p", { class: "notes-title", text: "Check" }), h("ul", { class: "notes" }, notes.map((n) => h("li", { text: n })))] : []);

function textCard(title, out) {
    const copy = h("button", { type: "button", class: "btn btn-secondary btn-sm", "aria-label": `Copy: ${title}`, onclick: () => copyText(out.text, copy) }, "Copy");
    return h("div", { class: "block" }, h("div", { class: "block-head" }, h("h4", { text: title }), copy), h("div", { class: "one-line", text: out.text }), notesList(out.notes || []));
}

const richCopy = (out, title, after) => {
    const preview = h("div", { class: "rich-preview" }, toElements(out.text));
    const button = h("button", { type: "button", class: "btn btn-secondary btn-sm", "aria-label": `Copy: ${title}`, onclick: async () => { await copyRich(toHtml(out.text), toPlain(out.text), preview, button); if (after) after(); } }, "Copy");
    return { preview, button };
};

function richCard(title, out) {
    const { preview, button } = richCopy(out, title);
    return h("div", { class: "block" }, h("div", { class: "block-head" }, h("h4", { text: title }), button), notesList(out.notes), preview);
}

function teamEditor(t) {
    const line = (key, label, help, type) => {
        const id = `T-${key}`;
        const input = type === "area" ? h("textarea", { class: "form-control", id, rows: 3 }) : type === "group" ? h("select", { class: "form-select", id }, GROUPS.map((g) => h("option", { value: g, text: g }))) : h("input", { class: "form-control", id, type: "text" });
        input.value = t[key];
        input.addEventListener("input", () => ((t[key] = input.value), keep(), draw()));
        return h("div", { class: "mb-2" }, h("label", { class: "form-label", for: id, text: label }), input, help ? h("div", { class: "form-text", text: help }) : null);
    };
    const live = h("div", { class: "rich-preview" });
    const draw = () => live.replaceChildren(...toElements(teamAnswer(t).text));
    draw();
    return h("div", { class: "block" },
        line("name", "Team name"), line("group", "Kind of team", "", "group"), line("note", "Note in the post's list", "Shown in parentheses after the team's name, such as Europe."),
        line("captains", "Captains", "Name (WikiTree ID), separated by commas."), line("space", "Team page", "Such as Space:Appalachia_Team."),
        line("details", "Other lines, one per line", "For a link: [Canada](Project:Canada).", "area"), line("discord", "Discord channel"), line("contact", "Preferred contact", "Discord, Email, Signal, or G2G. Leave it empty for Discord."), line("contactLink", "Contact link", "Only for another app, such as a Signal group."), line("chat", "G2G team chat", "The team's own G2G chat for this marathon, if its captains put one up. Optional."), line("picture", "Picture address"),
        h("h4", { class: "h6", text: "Preview" }), live,
        h("div", { class: "d-flex gap-2 mt-2" },
            h("button", { type: "button", class: "btn btn-primary btn-sm", onclick: () => { const i = part().teams.indexOf(t); openTeam = null; renderTab(`Edit-${i}`); } }, "Done"),
            h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => { if (!window.confirm(`Remove ${t.name || "this team"}?`)) return; part().teams = part().teams.filter((x) => x !== t); openTeam = null; keep(); renderTab("AddTeam"); } }, "Remove team")));
}

function teamRow(t, i) {
    const out = teamAnswer(t);
    const box = h("input", { class: "form-check-input", type: "checkbox", id: `Posted-${i}`, "aria-label": `${t.name}: posted` });
    box.checked = t.posted;
    const set = (on) => { t.posted = on; keep(); box.checked = on; const n = part().teams.filter((x) => x.posted).length; $("#Posted").textContent = `${n} of ${part().teams.length} posted`; };
    box.addEventListener("change", () => set(box.checked));
    const { button } = richCopy(out, `${t.name} answer`);
    const notes = [...(t.waiting ? ["No captain has said yes yet."] : []), ...out.notes];
    return h("div", { class: "team-row" }, box, h("label", { class: "team-name", for: box.id }, t.name || "(no name)", notes.length ? h("span", { class: "late", text: ` ${notes.join(" ")}` }) : null),
        button, h("button", { type: "button", class: "btn btn-link btn-sm", id: `Edit-${i}`, "aria-label": `Edit ${t.name}`, onclick: () => { openTeam = t; renderTab("T-name"); } }, "Edit"));
}

let sheetMessage = "";
function sheetBox(p) {
    const box = h("textarea", { class: "form-control", id: "SheetTeams", rows: 3, "aria-describedby": "SheetTeams-help" });
    const use = () => {
        const got = readSheetTeams(box.value);
        if (got.problem) sheetMessage = got.problem;
        else if (got.marathon && got.marathon !== p.v.name) sheetMessage = `That list is for ${got.marathon}, not ${p.v.name}. Pick ${p.v.name} in B1 of the For the kit tab, then copy it again.`;
        else if (p.teams.length && !window.confirm(`Replace the ${p.teams.length} teams here with the ${got.teams.length} from the sheet?`)) return;
        else {
            const posted = new Set(p.teams.filter((t) => t.posted).map((t) => teamKey(t.name)));
            p.teams = got.teams.map((t) => ({ ...t, posted: posted.has(teamKey(t.name)) }));
            p.teamsFrom = "sheet";
            openTeam = null;
            keep();
            sheetMessage = `${got.teams.length} teams loaded.${got.waiting.length ? ` No captain has said yes yet for ${got.waiting.length}: ${got.waiting.join(", ")}.` : " Every team has a captain who said yes."}`;
        }
        renderTab("SheetTeams");
    };
    return h("details", { class: "block", open: p.teams.length ? null : "" },
        h("summary", { class: "fw-bold", text: "Teams from the captains sheet" }),
        h("label", { class: "form-label mt-2", for: "SheetTeams", text: "Paste the For the kit tab here" }), box,
        h("div", { class: "form-text", id: "SheetTeams-help", text: "In the Marathon Team Captains sheet, open For the kit, pick this marathon in B1, select everything (Cmd+A), and copy. Teams whose captains all said No are left out. The posted ticks are kept." }),
        h("button", { type: "button", class: "btn btn-primary btn-sm mt-2", onclick: use }, "Use these teams"),
        sheetMessage ? h("p", { class: "mt-2 mb-0", role: "status", text: sheetMessage }) : null);
}

function renderG2g(d) {
    if (startTeams(state, state.event)) { openTeam = null; keep(); }
    const p = part();
    const fields = regFields();
    const links = h("textarea", { class: "form-control", id: "TeamLinks", rows: 3 });
    links.value = p.v.teamLinks;
    links.addEventListener("change", () => {
        p.v.teamLinks = links.value;
        keep();
        renderTab("TeamLinks");
    });
    const found = readTeamLinks(p.v.teamLinks);
    const matched = p.teams.filter((t) => found.has(teamKey(t.name))).length;
    const extra = [...found.keys()].filter((k) => k !== "unsure" && !p.teams.some((t) => teamKey(t.name) === k));
    const unsure = richCopy({ text: UNSURE }, "the Unsure answer");
    // One A to Z list, in the order the answers go on the post. A team still being named stays at the bottom.
    const sorted = [...p.teams].sort(byName);
    return [
        h("h2", { class: "h4", text: "Registration post" }),
        h("p", { text: d.hidden ? `Publish it ${weekdayDayMonth(d.post)} and hide it until registration opens ${weekdayDayMonth(d.reg)}. Registration closes at midnight ET on ${d.closeText}.` : `Publish it ${weekdayDayMonth(d.reg)}. Registration closes at midnight ET on ${d.closeText}.` }),
        p.teamsFrom && p.teamsFrom !== "sheet" ? h("p", { class: "form-text", text: `The teams started as ${p.teamsFrom} had them, with every captain still to confirm. When the captains have answered, paste the For the kit tab below to bring this list up to date.` }) : null,
        sheetBox(p),
        h("h3", { class: "h5 mt-4", text: "1. Publish the post" }),
        textCard("Title", regTitle(d)),
        richCard("Text", regBody(p.v, p.teams, d)),
        textCard("Category", { text: fields.category }),
        textCard("Tags", { text: fields.tags }),
        h("p", {}, "Then put the post's number in the form. ", d.regUrl ? h("a", { href: d.regUrl, target: "_blank", rel: "noopener", text: "Open the post" }) : null),
        h("h3", { class: "h5 mt-4", text: "2. Add the answers" }),
        h("p", { text: "Copy each one into a new answer on the post, and tick it off." }),
        h("div", { class: "team-row" }, h("span", { class: "team-name", text: "Unsure of what team to join?" }), unsure.button),
        p.teams.length ? h("p", { class: "mt-2 mb-1 fw-bold", id: "Posted", "aria-live": "polite", text: `${p.teams.filter((t) => t.posted).length} of ${p.teams.length} posted` }) : h("p", { text: "There are no teams yet. Paste them from the captains sheet above, or add them here." }),
        p.teams.length ? h("p", { class: "form-text mt-0", text: "In A to Z order. The comment in step 3 lists them by type." }) : null,
        sorted.map((t) => (t === openTeam ? teamEditor(t) : teamRow(t, p.teams.indexOf(t)))),
        h("div", { class: "mt-2" }, h("button", { type: "button", class: "btn btn-secondary btn-sm", id: "AddTeam", onclick: () => { openTeam = emptyTeam(); p.teams.push(openTeam); keep(); renderTab("T-name"); } }, "Add a team")),
        h("h3", { class: "h5 mt-4", text: "3. Comment with the list of teams" }),
        h("label", { class: "form-label", for: "TeamLinks", text: "Team links" }), links,
        h("div", { class: "form-text", text: "On the post, click the Marathon sign-ups bookmark, press Copy team links, and paste them here. Then copy the list below into a comment on the post (a comment, not an answer). The links also make \"comment here with a few words\" in step 1 a link, so update the post too." }),
        p.v.teamLinks.trim() ? h("p", { class: "mt-2 mb-0", role: "status", text: `${matched} of ${p.teams.length} teams linked.${extra.length ? ` ${extra.length} pasted ${extra.length === 1 ? "link doesn't" : "links don't"} match a team here.` : ""}` }) : null,
        richCard("Teams comment", regTeamList(p.v, p.teams)),
    ];
}

// ------------------------------------------------------------------ Help page

function helpInput(key, label, help, kind = "text", rows = 4) {
    const p = part();
    const id = `H-${key}`;
    const input = kind === "area" ? h("textarea", { class: "form-control mono", id, rows, spellcheck: "false" }) : h("input", { class: "form-control", id, type: "text" });
    input.value = p.v[key];
    input.addEventListener("change", () => { p.v[key] = kind === "area" ? input.value : input.value.trim(); keep(); renderTab(id); });
    return h("div", { class: "mb-3" }, h("label", { class: "form-label", for: id, text: label }), input, help ? h("div", { class: "form-text", text: help }) : null);
}

/** Archive rows for the earlier marathons of the same kind that have their numbers filled in. */
function earlierRows(d) {
    return EVENTS.filter((e) => e.kind === d.kind && e.start < d.start).map((e) => archiveRow(derive(e, state.parts[e.id].v), state.parts[e.id].v)).filter(Boolean);
}

/** A long piece of wiki markup, in a box you can scroll, with a Copy button. */
function pageCard(title, out) {
    const copy = h("button", { type: "button", class: "btn btn-secondary btn-sm", "aria-label": `Copy: ${title}`, onclick: () => copyText(out.text, copy) }, "Copy");
    const box = h("textarea", { class: "form-control block-text", rows: 18, readonly: "", "aria-label": title, spellcheck: "false" });
    box.value = out.text;
    return h("div", { class: "block" }, h("div", { class: "block-head" }, h("h4", { text: title }), copy), notesList(out.notes || []), box);
}

function renderHelp(d) {
    const p = part();
    if (d.kind !== "connect") return [h("h2", { class: "h4", text: "Help page" }), h("p", { text: `The ${d.word}'s help page isn't in the kit yet. Only the Connect-a-Thon's is.` })];
    const auto = phaseFor(d, today());
    const phase = phaseFor(d, today(), p.v.helpPhase);
    const pick = h("select", { class: "form-select", id: "H-phase" }, HELP_PHASES.map(([v, label]) => h("option", { value: v, text: v === "auto" ? `${label}: ${HELP_PHASES.find(([x]) => x === auto)[1]}` : label })));
    pick.value = p.v.helpPhase;
    pick.addEventListener("change", () => { p.v.helpPhase = pick.value; keep(); renderTab("H-phase"); });
    const idx = EVENTS.findIndex((e) => e.id === state.event);
    const nextEvent = EVENTS[idx + 1];
    const next = nextEvent ? (() => { const nd = derive(nextEvent, state.parts[nextEvent.id].v); return { name: nd.name, dates: dateRange(nd.start, nd.end), help: nd.help }; })() : null;
    const out = helpPage(d, p.v, { phase, teams: p.teams, next, rows: earlierRows(d) });
    const divs = readDivisions(p.v.divisions);
    const closed = ["closed", "running", "ended"].includes(phase);
    return [
        h("h2", { class: "h4", text: "Help:Connect-a-Thon" }),
        h("p", {}, "The whole page, to paste over everything on ", d.help ? h("a", { href: d.help, target: "_blank", rel: "noopener", text: "the help page" }) : "the help page", ". Copy it again whenever something below changes."),
        h("div", { class: "mb-3" }, h("label", { class: "form-label", for: "H-phase", text: "Version of the page" }), pick,
            h("div", { class: "form-text", text: "Pick a later one to get the next version ready ahead of time." })),
        phase === "before" || phase === "open" ? helpInput("wanted", "Captains wanted", "One team per line, in wiki markup. It starts with the last list. Add teams whose captains all said No in the captains sheet, and take off teams that now have a captain who said yes. If the teams are loaded on the G2G posts tab, the kit checks this list against them.", "area", 7) : null,
        closed ? helpInput("divisions", "Divisions", "In the tracker's Teams tab, select everything (Cmd+A), copy, and paste it here. The kit lists each division's teams and member range.", "area", 4) : h("p", { class: "form-text", text: "The divisions are listed once registration closes. The page says so until then." }),
        closed && p.v.divisions.trim() ? h("p", { role: "status", class: "mt-n2", text: divs.problem || `${divs.divisions.length} divisions: ${divs.divisions.map((x) => `${x.div} (${x.teams.length} ${x.teams.length === 1 ? "team" : "teams"})`).join(", ")}.` }) : null,
        helpInput("questionId", "Questions post number (optional)", "Once the questions post is up. You can paste its whole address."),
        phase === "ended" ? [
            helpInput("highlightsId", "Highlights post number", "Its G2G number or address."),
            h("fieldset", { class: "form-group-box mb-3" }, h("legend", { class: "h6", text: "This marathon's row in the Archives table" }),
                h("div", { class: "row" }, [["arcTeams", "Teams"], ["arcBadged", "Badged"], ["arcTook", "Participated"], ["arcProfiles", "Profiles"]].map(([k, l]) => h("div", { class: "col-6 col-md-3" }, helpInput(k, l)))),
                h("div", { class: "form-text", text: "The row is kept for the next Connect-a-Thon's page too, as long as you use this browser or your saved file." })),
        ] : null,
        pageCard("Help:Connect-a-Thon markup", out),
    ];
}

// ------------------------------------------------------------------ Livecasts and Zooms

// The drawing tool's host code stays in this browser, apart from the saved file and the uploaded files.
const HOST_CODE_KEY = "marathonKit.hostCode.v1";
const hostCode = () => { try { return storage.getItem(HOST_CODE_KEY) || ""; } catch { return ""; } };

const FOCUS = ["Tip", "Question", "Story", "Bingo"];

/** One box in the slots table. */
function slotInput(i, key, label, kind = "text") {
    const s = part().slots[i];
    const id = `L-${key}-${i}`;
    const input = kind === "focus"
        ? h("select", { class: "form-select form-select-sm", id, "aria-label": label }, FOCUS.concat(FOCUS.includes(s[key]) ? [] : [s[key]]).map((f) => h("option", { value: f, text: f })))
        : h("input", { class: "form-control form-control-sm", id, type: kind === "number" ? "number" : "text", min: kind === "number" ? "0" : null, "aria-label": label });
    input.value = s[key];
    input.addEventListener("change", () => { s[key] = input.value.trim(); keep(); renderTab(id); });
    return input;
}

/** A box where all 19 links go at once, one per line, in order. */
function linksBox(key, label, help, read) {
    const p = part();
    const id = `L-all-${key}`;
    const box = h("textarea", { class: "form-control mono", id, rows: 4, spellcheck: "false" });
    box.value = p.slots.map((s) => s[key]).join("\n").replace(/\n+$/, "");
    box.addEventListener("change", () => {
        // A blank line is a livecast with no link yet, so it keeps its place. More than 19 lines is a double-spaced paste.
        const typed = box.value.trimEnd().split(/\r?\n/).map((l) => l.trim());
        const lines = typed.length > p.slots.length ? typed.filter(Boolean) : typed;
        p.slots.forEach((s, i) => { s[key] = lines[i] ? read(lines[i]) || lines[i] : ""; });
        keep();
        renderTab(id);
    });
    return h("div", { class: "mb-3" }, h("label", { class: "form-label", for: id, text: label }), box, h("div", { class: "form-text", text: help }));
}

/** Hosts sign up on hosts.html, which keeps them in the Marathon Desk sheet. This box brings them here, and the other way. */
function signUpsBox(d) {
    const p = part();
    const id = "L-signups";
    const note = h("div", { class: "slot-bad small", role: "alert" });
    const box = h("textarea", { class: "form-control mono", id, rows: 3, spellcheck: "false" });
    const use = h("button", { type: "button", class: "btn btn-primary btn-sm mt-2", onclick: () => {
        const got = readSheetHosts(readTsv(box.value));
        if (got.problem) { note.textContent = got.problem; return; }
        if (!confirm(`Replace the main hosts, co-hosts, and backups for ${d.name} with the sheet's${got.marathon === d.name ? "" : ` (its rows say ${got.marathon})`}?`)) return;
        p.slots.forEach((s, i) => Object.assign(s, got.rows[i]));
        keep();
        renderTab(id);
        announce("The hosts now match the sheet.");
    } }, "Use these hosts");
    const copy = h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => copyText(hostsForSheet(p.slots), copy) }, "Copy the hosts below for the sheet");
    return h("fieldset", { class: "form-group-box mb-3" }, h("legend", { class: "h6", text: "Hosts' sign-ups" }),
        h("p", { class: "small" }, "Hosts sign up on ", h("a", { href: "hosts.html", target: "_blank", rel: "noopener", text: "the hosts' page" }), ", and their names go on the Livecasts tab of the Marathon Desk sheet."),
        h("label", { class: "form-label", for: id, text: "Bring the sign-ups here" }), box, h("div", { class: "form-text", text: "On the Livecasts tab, select this marathon's 19 rows, copy, and paste them here." }), note, use,
        h("hr"), copy, h("div", { class: "form-text", text: "To start the sheet from the hosts below, paste at this marathon's first Lead host cell. It replaces anyone already signed up there." }));
}

function renderLive(d) {
    const p = part();
    const list = livecasts(d, p.slots);
    const codeId = "L-hostCode";
    const code = h("input", { class: "form-control", id: codeId, type: "text", autocomplete: "off", spellcheck: "false" });
    code.value = hostCode();
    code.addEventListener("change", () => { try { storage.setItem(HOST_CODE_KEY, code.value.trim()); } catch { /* private mode */ } renderTab(codeId); });
    const rows = list.map((s, i) => h("tr", {},
        h("th", { scope: "row" }, h("span", { text: `${s.day.slice(0, 3)} ${timeOnly(s.et.time)}` }), h("div", { class: "form-text", text: s.special.replace(/[()]/g, "") })),
        h("td", {}, slotInput(i, "lead", `Lead host, ${s.heading}`)),
        h("td", {}, slotInput(i, "cohosts", `Co-hosts, ${s.heading}`)),
        h("td", {}, slotInput(i, "backup", `Backup host, ${s.heading}`)),
        h("td", {}, slotInput(i, "focus", `Focus, ${s.heading}`, "focus")),
        h("td", { class: "draws" }, slotInput(i, "draws", `Prize draws, ${s.heading}`, "number")),
        h("td", {}, slotInput(i, "stats", `Stats, ${s.heading}`)),
        h("td", { class: "mark" }, h("span", { text: s.yt ? "YouTube" : "", class: "small" }), s.yt && s.sy ? h("br") : null, h("span", { text: s.sy ? "StreamYard" : "", class: "small" }))));
    const zoomList = zooms(d).map((z) => `${z.day} ${timeOnly(z.et.time)} ET`).join(", ");
    const ics = calendarFile(d, p.slots);
    return [
        h("h2", { class: "h4", text: "Livecasts and Zooms" }),
        h("p", { text: `${list.length} livecasts, every four hours from ${weekdayDayMonth(d.start)} at 8 AM ET to ${weekdayDayMonth(d.end)} at 8 AM ET, and six Zooms (${zoomList}). The hosts start as October 2026 had them: change anyone who isn't hosting this time.` }),
        notesList(checks(list)),
        h("div", { class: "row" },
            h("div", { class: "col-md-6" }, linksBox("yt", "YouTube links", "Paste all 19, one per line, in order (Friday 8 AM first). A link or just the video's ID. Leave a line blank for a livecast with no link yet.", youtubeId)),
            h("div", { class: "col-md-6" }, linksBox("sy", "StreamYard links", "All 19, one per line, in the same order.", streamyardCode))),
        signUpsBox(d),
        h("div", { class: "table-scroll mb-3" }, h("table", { class: "table table-sm slots" },
            h("caption", { text: "Hosts for each livecast. Write anyone who isn't on the hosts list as Name (Their-ID). Add * after someone who may be unavailable. Stats: one line per item, separated by ;" }),
            h("thead", {}, h("tr", {}, ["When (ET)", "Lead host", "Co-hosts", "Backup", "Focus", "Draws", "Stats", "Links"].map((t) => h("th", { scope: "col", text: t })))),
            h("tbody", {}, rows))),
        h("button", { type: "button", class: "btn btn-secondary btn-sm mb-4", onclick: () => { if (!confirm("Put every host, focus, draw, and stats line back to October 2026's? The YouTube and StreamYard links stay.")) return; const fresh = defaultSlots(d.kind); p.slots.forEach((s, i) => Object.assign(s, fresh[i], { yt: s.yt, sy: s.sy })); keep(); renderTab(); } }, "Start the hosts over from October 2026"),
        h("fieldset", { class: "form-group-box mb-3" }, h("legend", { class: "h6", text: "For the Host Tasks page" }),
            h("div", { class: "row" },
                h("div", { class: "col-md-6" }, helpInput("questionId", "Questions post number")),
                h("div", { class: "col-md-6" }, helpInput("guessId", "Guess the total post number")),
                h("div", { class: "col-md-6" }, helpInput("spreadId", "Spread the word post number")),
                h("div", { class: "col-md-6" }, helpInput("selfieId", "Selfie post number"))),
            h("div", { class: "mb-3" }, h("label", { class: "form-label", for: codeId, text: "Drawing tool host code" }), code,
                h("div", { class: "form-text", text: "Kept in this browser only. It isn't in the saved file or in the kit's own files." }))),
        h("fieldset", { class: "form-group-box mb-3" }, h("legend", { class: "h6", text: "For Help:Challenge Hangouts" }),
            h("div", { class: "row" },
                h("div", { class: "col-md-7" }, helpInput("playlistUrl", "YouTube playlist address")),
                h("div", { class: "col-md-5" }, helpInput("playlistName", `Playlist name in the links (leave empty for ${playlistName(d)})`)))),
        h("div", { class: "block" }, h("div", { class: "block-head" }, h("h4", { text: "Calendar file" }),
            h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => download(`${d.name.replace(/\s+/g, "-")}-livecasts-and-zooms.ics`, ics, "text/calendar") }, "Download")),
            h("p", { class: "mb-0", text: `The 19 livecasts (1 hour) and 6 Zooms (2 hours), to import into the WikiTree Events Google Calendar. Each livecast's location is its YouTube link once it's in, so download it after the links are pasted.` })),
        pageCard(`${d.word} Host Tasks markup`, hostTasksPage(d, p.v, p.slots, { hostCode: hostCode() })),
        pageCard("Help:Challenge Hangouts markup", hangoutsHelpPage(d, p.v, p.slots)),
        pageCard("Space:Calendar Challenge Hangouts markup", calendarPage(d, p.v, p.slots)),
    ];
}
const timeOnly = (time) => ({ "00:00": "12 AM", "12:00": "Noon" })[time] || `${+time.slice(0, 2) % 12 || 12} ${+time.slice(0, 2) < 12 ? "AM" : "PM"}`;

// ------------------------------------------------------------------ Social

/** One post's text, with a Copy button. */
function captionBox(id, label, text) {
    const copy = h("button", { type: "button", class: "btn btn-secondary btn-sm", "aria-label": `Copy: ${label}`, onclick: () => copyText(text, copy) }, "Copy");
    const box = h("textarea", { class: "form-control", id, rows: 5, readonly: "", spellcheck: "false" });
    box.value = text;
    return h("div", { class: "mb-2" }, h("div", { class: "block-head" }, h("label", { class: "form-label mb-0", for: id, text: `${label} (${[...text].length + (text.match(/\p{Extended_Pictographic}/gu) || []).length} characters)` }), copy), box);
}

function renderSocial(d) {
    const p = part();
    const plan = socialPlan(d, p.v, p.slots, p.teams.map((t) => t.name));
    const eps = episodes(d, p.slots);
    return [
        h("h2", { class: "h4", text: "Social media plan" }),
        h("p", { text: `Ten posts from the day registration opens to the thank-you, each with its picture from the marathon pack (Claude Tasks, marathon-packs, ${d.start.slice(0, 4)}, ${d.name}). The pack is built on its own a few days before each step that needs it, and never replaces a picture that's already there. Squares go to every channel. The two videos (registration open and starts tomorrow) are for TikTok, Instagram Reels, and YouTube Shorts.` }),
        h("p", { text: "Each post has two versions: one with the link, and one for Instagram and TikTok that says \"Link in bio\" (update the link page that day). Every post is 280 characters or fewer with the link at full length. Never add a Zoom link." }),
        plan.map((x) => h("div", { class: "block" },
            h("div", { class: "block-head" }, h("h4", { text: `${shortDate(x.date)}: ${x.title}` })),
            h("p", { class: "mb-2" }, h("b", { text: x.files.length > 1 ? "Pictures: " : "Picture: " }), x.files.join(", ")),
            x.waits ? h("p", { role: "status", text: x.waits }) : [
                captionBox(`S-${x.code}`, "Post", x.caption),
                captionBox(`S-${x.code}-bio`, "Instagram and TikTok", x.captionBio),
            ])),
        h("div", { class: "block" },
            h("div", { class: "block-head" }, h("h4", { text: "YouTube covers" })),
            h("p", { text: `One for each livecast, in the pack's YT covers folder. They are built for the "Create the 19 livecasts" step, so each cover goes on its broadcast as you create it. Each shows the episode, the day, and the time in ET, plus the slot's own name (Kick-off, Midnight Madness, and so on). The covers don't show hosts, because they are made before the hosts are settled. The playlist cover (${packCode(d)} LIVE YT.png) shows every host who has a headshot.` }),
            h("p", { text: `The livecast intro (${d.start.replace(/-/g, "")} ${packCode(d)} INTRO.mp4) is made two days before the start, on the Wednesday: the marathon's song, every team's logo, and the selfies members uploaded to the selfies Space page. Team logos are kept from one marathon to the next.` }),
            h("ul", { class: "mb-0" }, eps.map((e) => h("li", { text: `Episode ${e.n}: ${e.weekday.slice(0, 3)} ${e.dayMon}, ${e.time} ET${e.label ? `, ${e.label}` : ""}` })))),
    ];
}

// ------------------------------------------------------------------ tabs

const TABS = [
    ["today", "Today", renderToday],
    ["checklist", "Checklist", renderChecklist],
    ["g2g", "G2G posts", renderG2g],
    ["help", "Help page", renderHelp],
    ["live", "Livecasts", renderLive],
    ["social", "Social", renderSocial],
];

function renderTabs() {
    $("#Tabs").replaceChildren(...TABS.map(([id, label], i) => {
        const on = id === activeTab;
        const move = (e) => {
            const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
            if (to === undefined) return;
            e.preventDefault();
            switchTab(TABS[(to + TABS.length) % TABS.length][0]);
            $(`#Tab-${activeTab}`).focus();
        };
        return h("button", { type: "button", class: `nav-link${on ? " active" : ""}`, role: "tab", id: `Tab-${id}`, "aria-selected": String(on), "aria-controls": "TabContent", tabindex: on ? 0 : -1, onclick: () => switchTab(id), onkeydown: move }, label);
    }));
    $("#TabContent").setAttribute("aria-labelledby", `Tab-${activeTab}`);
}

function switchTab(id) {
    activeTab = id;
    renderTabs();
    renderTab(`Tab-${id}`);
}

/** Draws the open tab again, then puts the keyboard focus back on `focusId`. */
function renderTab(focusId) {
    const body = $("#TabContent");
    if (!isValidISO(part().v.start)) return body.replaceChildren(h("p", { text: "Fill in the start date first." }));
    const d = derive(event(), part().v);
    const scroll = window.scrollY;
    body.replaceChildren(...[TABS.find(([id]) => id === activeTab)[2](d, buildChecklist(d))].flat(Infinity).filter(Boolean));
    if (!focusId) return;
    const target = document.getElementById(focusId);
    window.scrollTo(0, scroll);
    if (target) target.focus({ preventScroll: !/^T-/.test(focusId) });
}

function refresh() {
    buildForm();
    renderTabs();
    renderStatus();
    renderTab();
}

// ------------------------------------------------------------------ save, open, start over, lock

function wireToolbar() {
    $("#SaveFile").addEventListener("click", () => download(`marathon-kit-${today()}.json`, exportText(state), "application/json"));
    const input = $("#FileInput");
    $("#OpenFile").addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
        const file = input.files[0];
        input.value = "";
        if (!file) return;
        try {
            const next = importText(await file.text(), state);
            const replaced = EVENTS.filter((e) => next.parts[e.id] !== state.parts[e.id] && hasWork(state.parts[e.id])).map((e) => state.parts[e.id].v.name);
            if (replaced.length && !window.confirm(`Opening this file replaces what is here for ${replaced.join(", ")}. Continue?`)) return;
            state = next;
            openTeam = null;
            keep();
            refresh();
        } catch (err) {
            showStatus(err.message, "danger");
        }
    });
    $("#StartOver").addEventListener("click", () => {
        if (!window.confirm(`Clear everything here for ${part().v.name}? Files you saved stay as they are.`)) return;
        state.parts[state.event] = emptyPart(event());
        openTeam = null;
        keep();
        refresh();
    });
}

function safeStorage() {
    try {
        window.localStorage.getItem("x");
        return window.localStorage;
    } catch {
        return { getItem: () => null, setItem() { throw new Error("blocked"); }, removeItem() {} };
    }
}

/** The lock screen. `problem` says why a sign-in didn't open the page. */
function showLock(problem = "") {
    const root = $("#Lock");
    const error = h("div", { class: "alert alert-danger mt-3 mb-0", role: "alert", hidden: true, text: "That code didn't work. Check it and try again." });
    const input = h("input", { type: "password", class: "form-control", id: "UnlockCode", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
    const button = h("button", { type: "submit", class: "btn btn-secondary" }, "Unlock");
    const form = h("form", { novalidate: true }, h("label", { class: "form-label", for: "UnlockCode", text: "Unlock code" }), h("div", { class: "d-flex gap-2" }, input, button));
    const signInButton = h("button", { type: "button", class: "btn btn-primary", onclick: signIn }, "Sign in with WikiTree");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        button.disabled = true;
        const ok = await checkCode(input.value);
        button.disabled = false;
        if (!ok) {
            error.hidden = false;
            return input.select();
        }
        remember(storage);
        root.hidden = true;
        root.replaceChildren();
        openApp();
    });
    root.replaceChildren(h("div", { class: "block", style: "max-width: 32rem" }, h("h2", { class: "h4", text: "This page is locked" }),
        problem ? h("div", { class: "alert alert-danger", role: "alert", text: problem }) : null,
        h("p", { text: "It's for the WikiTree Team. Sign in with your WikiTree account to open it. You go to WikiTree to sign in, then come straight back. This page never sees your password." }),
        h("p", {}, signInButton),
        h("p", { class: "mb-2", text: "Have an unlock code instead?" }), form, error));
    root.hidden = false;
    signInButton.focus();
}

/** Opens the page for a team member who has signed in, or anyone with the code. Otherwise shows the lock screen. */
async function openOrLock() {
    let problem = "";
    try {
        const id = await finishSignIn();
        const member = teamMember(id);
        if (member) rememberMember(storage, member);
        if (member) return openApp(member);
        if (id) problem = `You're signed in as ${id}, which isn't on the WikiTree Team list for this page. If it should be, ask Azure Robinson (Robinson-27225) to add it.`;
    } catch (err) {
        problem = err.message;
    }
    const member = rememberedMember(storage);
    if (!problem && (member || isUnlocked(storage))) openApp(member);
    else showLock(problem);
}

function openApp(member = "") {
    $("#Main").hidden = false;
    if (member) $("#SignedIn").textContent = `Signed in as ${member}.`;
    if (gateEnabled()) {
        $("#LockPage").hidden = false;
        $("#LockPage").addEventListener("click", () => {
            forget(storage);
            signOut();
            window.location.reload();
        });
    }
    wireToolbar();
    refresh();
}

$("#Version").textContent = `Marathon Kit v${VERSION} (${RELEASED})`;
startStats();
openOrLock();
