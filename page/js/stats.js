// The totals at the top of every page: how many have registered, and the scoreboard once the marathon starts. Anyone can see
// them without signing in. The Marathon Desk script sends numbers only. If it can't answer, the totals stay hidden.
import { h } from "./dom.js";
import { call } from "./desk/session.js";
import { registeredRange } from "./blocks/helppage.js";

const EVERY = 5 * 60000;
const commas = (n) => Number(n).toLocaleString("en-US");
const isCount = (n) => Number.isInteger(n) && n >= 0;
const some = (n, one, many) => [commas(n), n === 1 ? one : many];
const PROFILES = { "Connect-a-Thon": ["profile added", "profiles added"], "Source-a-Thon": ["profile sourced", "profiles sourced"] };

/** What to show: { registered: { pill, note, share }, board: { pills, url } }. Either can be null. */
export function statsText({ marathon, registered, board }) {
    const out = { name: marathon.name, registered: null, board: null };
    if (isCount(registered)) {
        out.registered = { pill: [commas(registered), "registered"], note: "", share: null };
        if (marathon.type === "Connect-a-Thon") {
            const { low, high } = registeredRange();
            out.registered.share = Math.min(1, registered / high.n);
            out.registered.note = registered > high.n ? `A new record! The most before was ${high.n} (${high.name}).` : `Most ever registered: ${high.n} (${high.name}). Fewest: ${low.n} (${low.name}).`;
        }
    }
    if (board && [board.profiles, board.teams, board.participants].every(isCount)) out.board = {
        pills: [some(board.profiles, ...(PROFILES[marathon.type] || ["profile", "profiles"])), some(board.teams, "team", "teams"), some(board.participants, "participant", "participants")],
        url: /^https:\/\/plus\.wikitree\.com\/Challenges\/[\w/]+\.htm$/.test(board.url) ? board.url : "",
    };
    return out;
}

const pill = ([n, label], kind = "", share = null) => h("span", { class: `stat-pill ${kind}`, style: share === null ? null : `--share: ${(share * 100).toFixed(1)}%` }, h("b", { text: n }), ` ${label}`);

function draw(box, data) {
    const t = statsText(data);
    box.replaceChildren(
        h("span", { class: "stats-name", text: t.name }),
        ...(t.registered ? [pill(t.registered.pill, "registered", t.registered.share)] : []),
        ...(t.board ? t.board.pills.map((p) => pill(p)) : []),
        ...(t.board?.url ? [h("a", { class: "small", href: t.board.url, target: "_blank", rel: "noopener", text: "Scoreboard" })] : []),
        ...(t.registered?.note ? [h("span", { class: "stats-note", text: t.registered.note })] : []));
    box.hidden = !t.registered && !t.board;
}

/** Shows the totals, then brings them up to date every five minutes while the page is in view. */
export function startStats() {
    const box = document.querySelector("#Stats");
    if (!box || box.dataset.on) return;
    box.dataset.on = "1";
    let asked = 0;
    const update = async () => {
        if (document.hidden || Date.now() - asked < EVERY - 1000) return;
        asked = Date.now();
        try { draw(box, await call("stats")); } catch { /* keep what is there */ }
    };
    update();
    setInterval(update, EVERY);
    document.addEventListener("visibilitychange", update);
}
