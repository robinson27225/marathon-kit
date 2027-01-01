// Marathon sign-ups bookmark (source). Version 11 (31 December 2026): names anyone in the sheet whose sign-up is no longer on the post.
// Version 10 (29 December 2026): every page it reads tells WikiTree which app is asking (appId).
// Version 9 (29 December 2026): the app ID is all lower case. Version 8 (29 December 2026): reads every answer from any address of the post. An address
// with ?show= (where G2G goes after you add an answer) can open the second page, and the first page was missed.
// Version 7 (26 December 2026): copies only the people who aren't in the sheet yet, and
// people who signed up in the wrong place can be given a team too.
// Version 6 (26 December 2026): people who asked for help choosing a team are on the list,
// with a blank team until they have one. You can pick their team in the box.
// Version 5 (24 December 2026): anyone who hasn't signed the Honor Code is left off, and named.
// Version 4 (22 December 2026): the list is in the order people registered.
// Version 3 (18 December 2026): IDs with spaces come out right (Van_der_Ash-6).
// Version 2 (17 December 2026): team links open the right page of answers.
// On a marathon's G2G registration post (one answer per team, people comment to join), it lists everyone who signed up and
// their team, and points out the sign-ups that need a hand: two teams, no team yet (pick one for them), or posted in the wrong place.
// It reads the post you are on (including its other pages and hidden comments), and the profile page of each person it hasn't
// seen before, because only that page says "Honor Code Signatory" (WikiTree's API doesn't). It opens them one at a time, at most
// 100 for each click. This browser remembers the WikiTree IDs of people who have signed, so they are looked up only once.
// The teams you pick, and who you have copied to the sheet, are remembered in this browser too, for each post.
// Nothing is sent anywhere.
// The bookmark to install is in marathon-signups.txt (made from this file by make-bookmarks.mjs).
(async () => {
    const NAME = "Marathon sign-ups";
    // A person's WikiTree ID from a link to their profile or G2G page. G2G writes spaces in names as +.
    const idOf = (a) => {
        let path = (a.getAttribute("href") || "").split(/[?#]/)[0].replace(/\+/g, "_");
        try { path = decodeURIComponent(path); } catch (e) { /* keep it as it is */ }
        const m = path.match(/\/(?:wiki|user)\/([^\/:]+-\d+)$/);
        return m ? m[1].trim().replace(/ /g, "_") : null;
    };
    const who = (el, sel) => {
        for (const a of el.querySelectorAll(sel)) {
            const id = idOf(a);
            if (id) return { id, name: a.textContent.replace(/\s+/g, " ").trim() };
        }
        return null;
    };
    const tidy = (t) => (t || "").replace(/\s+/g, " ").trim();
    const el = (tag, props, ...kids) => {
        const n = Object.assign(document.createElement(tag), props || {});
        n.append(...kids);
        return n;
    };
    const BOX = "position:fixed;top:16px;right:16px;z-index:99999;width:400px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#000;border:2px solid #25422d;border-radius:6px;padding:12px;font:14px/1.4 Roboto,Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)";

    if (!document.querySelector(".qa-q-view") || !document.querySelector(".qa-a-list-item")) {
        alert(NAME + ": open the marathon's G2G registration post first (it needs to show the team answers).");
        return;
    }
    const old = document.getElementById("mk-signups");
    if (old) old.remove();
    const box = el("div", { id: "mk-signups" });
    box.style.cssText = BOX;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", NAME);
    const status = el("div", { textContent: "Reading the post..." });
    box.append(el("b", { textContent: NAME }), status);
    document.body.append(box);

    const base = location.origin + location.pathname;
    const problems = [];
    const get = async (url) => {
        const res = await fetch(url, { credentials: "same-origin" });
        if (!res.ok) throw new Error("error " + res.status);
        return new DOMParser().parseFromString(await res.text(), "text/html");
    };

    // Every page of answers. G2G links only to nearby pages, so work them out from the start= numbers and the number of answers.
    // With ?show= and no start=, there's no telling which page this is, so every page is read. Repeats are dropped below.
    const startOf = (href) => Number((String(href).match(/[?&]start=(\d+)/) || [0, 0])[1]);
    const here = /[?&]start=\d/.test(location.href) || !/[?&]show=/.test(location.href) ? startOf(location.href) : -1;
    const shown = Number((tidy([...document.querySelectorAll("h2,h3")].map((x) => x.textContent).find((t) => /^\s*\d+ answers?/i.test(t))).match(/^\d+/) || [0])[0]);
    const starts = [...document.querySelectorAll(".qa-page-links a[href]")].map((a) => startOf(a.href));
    const step = Math.min(20, ...[...starts, here].filter((n) => n > 0));
    const last = Math.max(here, 0, ...starts, shown ? Math.floor((shown - 1) / step) * step : 0);
    const pages = [document];
    for (let n = 0; n <= last; n += step) {
        if (n === here) continue;
        try { pages.push(await get(base + "?start=" + n + "&appId=marathonkit")); } catch (e) { problems.push("One page of answers could not be read, so this list is not complete. Run it again."); }
    }

    const asker = (who(document, ".qa-q-view-who a[href]") || {}).id;
    const live = (c) => c.id && !/hidden/.test(c.className + " " + (c.firstElementChild ? c.firstElementChild.className : ""));
    const key = (t) => t.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
    // Names that differ between G2G and the Google Sheet. The sheet's spelling wins.
    const SHEET_NAME = { mustydustyteam: "Musty Dusty", mustydusty: "Musty Dusty", eurovines: "EuroVines", teamlchaim: "Team L’Chaim", noreasters: "Nor'easters" };

    const answers = new Map();
    for (const page of pages) for (const a of page.querySelectorAll(".qa-a-list-item")) if (a.id && !answers.has(a.id)) answers.set(a.id, a);

    // G2G numbers every comment in the order it was posted ("c2119843"), so a lower number registered earlier.
    const numberOf = (c) => Number(c.id.replace(/\D/g, "")) || Number.MAX_SAFE_INTEGER;
    const people = new Map(); // id -> { name, teams: [] }, sorted by registration below
    const teams = []; // { team, n, anchor }
    const unsure = new Map();
    const stray = [];
    let i = 0;
    for (const [aid, first] of answers) {
        i++;
        status.textContent = "Reading answer " + i + " of " + answers.size + "...";
        let a = first;
        const more = a.querySelector(".qa-c-item-expand");
        if (more) {
            const link = more.closest("a") || more.querySelector("a");
            try {
                const url = new URL(link.getAttribute("href"), base);
                url.searchParams.set("appId", "marathonkit");
                const full = (await get(url.href)).getElementById(aid);
                if (!full) throw new Error("missing");
                a = full;
            } catch (e) {
                problems.push("Some hidden comments could not be read on one answer, so this list is not complete. Run it again.");
            }
        }
        const body = tidy((a.querySelector(".qa-a-item-content") || {}).textContent);
        const author = who(a, ".qa-a-item-who a[href]");
        const isTeam = /\bcomment here to join/i.test(body);
        const isUnsure = /^unsure\b/i.test(body);
        if (!isTeam && !isUnsure) {
            if (author && author.id !== asker) stray.push({ ...author, n: numberOf({ id: aid }), said: body });
            continue;
        }
        const raw = tidy(body.split(/\s*[-–—:]?\s*comment here to join/i)[0]);
        const team = SHEET_NAME[key(raw)] || raw;
        const seen = new Set();
        for (const c of [...a.querySelectorAll(".qa-c-list-item")].sort((x, y) => numberOf(x) - numberOf(y))) {
            if (!live(c)) continue;
            const p = who(c, ".qa-c-item-who a[href]");
            if (!p) { problems.push("A comment on " + (isTeam ? team : "the Unsure answer") + " has no WikiTree ID."); continue; }
            if (p.id === asker || seen.has(p.id)) continue;
            seen.add(p.id);
            if (isUnsure) { unsure.set(p.id, { ...p, n: numberOf(c), said: tidy((c.querySelector(".qa-c-item-content") || {}).textContent) }); continue; }
            if (!people.has(p.id)) people.set(p.id, { name: p.name, teams: [] });
            people.get(p.id).teams.push({ team, n: numberOf(c) });
        }
        // G2G shows 20 answers a page: "?show=" opens the page this answer is on, wherever votes move it.
        const anchor = base + "?show=" + aid.replace(/^a/, "") + "#" + aid;
        if (isTeam) teams.push({ team, n: seen.size, anchor });
        else teams.unshift({ team: "Unsure", n: 0, anchor, unsure: true });
    }
    if (shown && shown > answers.size) problems.push("G2G says there are " + shown + " answers, but " + answers.size + " were read. Run it again.");

    for (const p of people.values()) {
        p.teams.sort((x, y) => x.n - y.n);
        p.n = p.teams[0].n;
        p.teams = p.teams.map((t) => t.team);
    }

    // People who asked for help choosing a team. G2G can't move a comment to another answer, so they go on the list from here.
    // The team is the one picked in this box, or blank: the sheet's scripts skip a blank team, but would treat a word as a team.
    // Once they comment on a team's answer, that team is used instead.
    const PICKED_KEY = "mk-picked-teams", NOT_JOINING = "-";
    const postId = (location.pathname.match(/\/(\d+)(?:\/|$)/) || [0, location.pathname])[1];
    let allPicks = {};
    try { allPicks = JSON.parse(localStorage.getItem(PICKED_KEY)) || {}; } catch (e) { /* nothing picked yet */ }
    const picks = allPicks[postId] = allPicks[postId] || {};
    const teamNames = teams.filter((t) => !t.unsure).map((t) => t.team).sort((x, y) => x.localeCompare(y));
    const usePick = (id) => {
        const p = people.get(id);
        const pick = id in picks ? picks[id] : p.asked ? "" : NOT_JOINING; // in the wrong place: may only be chatting
        p.joining = pick !== NOT_JOINING;
        p.teams = teamNames.includes(pick) ? [pick] : [];
    };
    for (const p of unsure.values()) {
        const there = people.get(p.id);
        if (there) { there.n = Math.min(there.n, p.n); continue; } // on a team now, but registered when they first asked
        people.set(p.id, { name: p.name, n: p.n, said: p.said, asked: true });
        usePick(p.id);
    }
    const top = [...document.querySelectorAll(".qa-q-view .qa-c-list-item")].filter(live).map((c) => ({ ...who(c, ".qa-c-item-who a[href]"), n: numberOf(c), said: tidy((c.querySelector(".qa-c-item-content") || {}).textContent) })).filter((p) => p.id && p.id !== asker);
    for (const p of [...stray, ...top].sort((x, y) => x.n - y.n)) {
        if (people.has(p.id)) continue;
        people.set(p.id, { name: p.name, n: p.n, said: p.said, lost: true });
        usePick(p.id);
    }

    // Who is in the sheet already, and their team there: WikiTree ID -> team, or null if it isn't known. It's what was copied
    // from this box before, or the sheet's own columns pasted into it. It stays the same while the box is open, so copying
    // twice gives the same people.
    const SHEET_KEY = "mk-in-sheet";
    let allSheets = {};
    try { allSheets = JSON.parse(localStorage.getItem(SHEET_KEY)) || {}; } catch (e) { /* nothing copied yet */ }
    let inSheet = { ...allSheets[postId] };
    const known = (id) => Object.prototype.hasOwnProperty.call(inSheet, id);
    // In the sheet, but not signed up on the post any more: their comment was deleted or hidden, or they were added by hand.
    const goneFrom = (sheet, there, skip) => Object.keys(sheet).filter((id) => !skip.includes(id) && (!there.has(id) || there.get(id).joining === false));
    const BELONG_KEY = "mk-belong-in-sheet";
    let allBelong = {};
    try { allBelong = JSON.parse(localStorage.getItem(BELONG_KEY)) || {}; } catch (e) { /* nobody yet */ }
    const belong = allBelong[postId] = allBelong[postId] || [];
    // If part of the post couldn't be read, someone who is still signed up would look gone.
    const wholePost = !problems.length;
    const links = teams.map((t) => t.team + "\t" + t.anchor).join("\n");

    const copier = (label, text, then) => {
        const b = el("button", { type: "button", textContent: label });
        b.style.cssText = "margin:8px 8px 0 0;padding:4px 10px";
        b.onclick = async () => {
            try { await navigator.clipboard.writeText(text); } catch (e) {
                const area = el("textarea", { value: text });
                box.append(area);
                area.select();
                document.execCommand("copy");
                area.remove();
            }
            if (then) then();
            b.textContent = "Copied";
            setTimeout(() => (b.textContent = label), 1500);
        };
        return b;
    };
    const list = (title, items, colour) => {
        if (!items.length) return [];
        const ul = el("ul", {}, ...items.map((t) => el("li", { textContent: t })));
        ul.style.cssText = "margin:2px 0 0;padding-left:20px";
        const b = el("b", { textContent: title });
        if (colour) b.style.color = colour;
        const d = el("div", {}, b, ul);
        d.style.cssText = "margin-top:8px;font-size:13px";
        return [d];
    };
    const person = (p) => p.name + " (" + p.id + ")";

    // The Honor Code. "yes", "no", or "unknown" (the page couldn't be read) for each person; nothing while not looked up yet.
    const SIGNED_KEY = "mk-honor-code-signed", AT_ONCE = 100, APART_MS = 400;
    let remembered = [];
    try { remembered = JSON.parse(localStorage.getItem(SIGNED_KEY)) || []; } catch (e) { /* look everyone up */ }
    const honor = new Map([...people.keys()].filter((id) => remembered.includes(id)).map((id) => [id, "yes"]));
    let proven = false, trouble = "";
    const lookUp = async (id) => {
        const page = await get("/wiki/" + encodeURIComponent(id) + "?appId=marathonkit");
        const signed = [...page.querySelectorAll('a[href*="Special:Honor_Code"]')].some((a) => /^honor code signatory$/i.test(tidy(a.textContent)) && a.closest("aside, .callout, .x-callout"));
        if (signed) return "yes";
        const main = page.querySelector('link[rel="canonical"]');
        if (!main || !/\/wiki\/[^\/:]+-\d+$/.test(decodeURI(main.getAttribute("href") || ""))) throw new Error("not a profile");
        return "no";
    };
    const inOrder = [...people].sort(([, x], [, y]) => x.n - y.n);
    const having = (answer) => inOrder.filter(([id, p]) => p.joining !== false && honor.get(id) === answer);
    const pause = (ms) => new Promise((done) => setTimeout(done, ms));
    const check = async () => {
        trouble = "";
        if (!having(undefined).length) for (const [id] of having("unknown")) honor.delete(id);
        const batch = having(undefined).slice(0, AT_ONCE);
        let failed = [];
        for (const [n, [id]] of batch.entries()) {
            if (!box.isConnected) return;
            status.textContent = "Checking who has signed the Honor Code: " + (n + 1) + " of " + batch.length + "...";
            const started = Date.now();
            try {
                honor.set(id, await lookUp(id));
                failed = [];
                if (honor.get(id) === "yes") { proven = true; remembered.push(id); }
            } catch (e) {
                honor.set(id, "unknown");
                failed.push(id);
                if (failed.length === 5) { // five in a row: WikiTree is busy, so stop asking
                    for (const f of failed) honor.delete(f);
                    trouble = "WikiTree isn't answering, so the Honor Code check stopped. Wait a few minutes, then press the check button.";
                    break;
                }
            }
            await pause(Math.max(0, APART_MS - (Date.now() - started)));
        }
        try { localStorage.setItem(SIGNED_KEY, JSON.stringify(remembered)); } catch (e) { /* they are looked up again next time */ }
        // Before anyone is called unsigned, one page has to show the words, in case WikiTree has changed its pages.
        if (!proven && having("no").length) {
            try { proven = remembered.length > 0 && await lookUp(remembered[remembered.length - 1]) === "yes"; } catch (e) { /* not proven */ }
            if (!proven) {
                for (const [id] of having("no")) honor.set(id, "unknown");
                trouble = "No page said \"Honor Code Signatory\", so the check may no longer work. There is no list to copy until that is fixed. Tell Claude.";
            }
        }
        show();
    };

    const real = teams.filter((t) => !t.unsure);
    status.id = "mk-signups-summary";
    status.setAttribute("role", "status");
    const results = el("div");
    box.append(results);
    // Remember who is in the sheet. Anyone who hasn't signed is forgotten, so they count as new once they sign.
    const remember = (more) => {
        const next = { ...allSheets[postId], ...more };
        for (const [id] of having("no")) delete next[id];
        allSheets[postId] = next;
        try { localStorage.setItem(SHEET_KEY, JSON.stringify(allSheets)); } catch (e) {
            problems.push("This browser couldn't remember who you copied, so they will be listed as new next time.");
            show();
        }
    };
    const teamsOf = (some) => Object.fromEntries(some.map(([id, p]) => [id, p.teams[0] || ""]));
    const words = (p) => (p.said && p.said.length > 200 ? p.said.slice(0, 200) + "..." : p.said);
    // People who aren't on a team's answer or in the sheet, with what they wrote and a menu of teams.
    const picker = (title, asked) => {
        if (!asked.length) return [];
        const rows = asked.map(([id, p]) => {
            const menu = el("select", {}, new Option("No team yet", ""), ...teamNames.map((t) => new Option(t, t)), new Option("Not signing up (leave off)", NOT_JOINING));
            menu.value = p.joining ? p.teams[0] || "" : NOT_JOINING;
            menu.dataset.id = id;
            menu.setAttribute("aria-label", "Team for " + p.name);
            menu.style.cssText = "display:block;margin-top:2px;max-width:100%";
            menu.onchange = async () => {
                picks[id] = menu.value;
                usePick(id);
                try { localStorage.setItem(PICKED_KEY, JSON.stringify(allPicks)); } catch (e) { problems.push("This browser couldn't save the team you picked, so it won't be there next time."); }
                if (having(undefined).length) { results.replaceChildren(); await check(); }
                else show();
                const same = [...results.querySelectorAll("select")].find((m) => m.dataset.id === id);
                if (same) same.focus();
            };
            const said = words(p);
            const li = el("li", {}, person({ id, name: p.name }), ...(said ? [el("div", { textContent: "\u201c" + said + "\u201d", style: "color:#555" })] : []), menu);
            li.style.marginTop = "6px";
            return li;
        });
        const ul = el("ul", {}, ...rows);
        ul.style.cssText = "margin:2px 0 0;padding-left:20px";
        const d = el("div", {}, el("b", { textContent: title }), ul);
        d.style.cssText = "margin-top:8px;font-size:13px";
        return [d];
    };
    const goneList = (ids) => {
        if (!ids.length) return [];
        const save = (where, what) => {
            try { localStorage.setItem(where, JSON.stringify(what)); } catch (e) { problems.push("This browser couldn't save that, so they will be listed again next time."); }
            show();
        };
        const rows = ids.map((id) => {
            const button = (label, onclick) => {
                const b = el("button", { type: "button", textContent: label, onclick });
                b.setAttribute("aria-label", label + ": " + id);
                b.style.cssText = "margin:2px 6px 0 0;padding:2px 8px";
                return b;
            };
            const li = el("li", {}, id + ": " + (inSheet[id] || "no team") + " in the sheet", el("br"),
                button("I've taken them out", () => {
                    delete inSheet[id];
                    if (allSheets[postId]) delete allSheets[postId][id];
                    save(SHEET_KEY, allSheets);
                }),
                button("They belong in the sheet", () => { belong.push(id); save(BELONG_KEY, allBelong); }));
            li.style.marginTop = "6px";
            return li;
        });
        const ul = el("ul", {}, ...rows);
        ul.style.cssText = "margin:2px 0 0;padding-left:20px";
        const d = el("div", {}, el("b", { textContent: "In the sheet, but no sign-up on the post" }),
            el("div", { textContent: "Their comment was deleted or hidden, or they were added by hand. If they withdrew, delete their row. If they are changing teams, change their team in the sheet." }), ul);
        d.style.cssText = "margin-top:8px;font-size:13px";
        return [d];
    };
    // For the first time, and for when a copy never made it into the sheet: paste the sheet's own list here.
    const fromSheet = (first) => {
        const area = el("textarea", { rows: 3, placeholder: "Paste columns A to C here" });
        area.setAttribute("aria-label", "Columns A to C of the Participants tab");
        area.style.cssText = "display:block;width:100%;box-sizing:border-box;margin-top:4px";
        const note = el("div");
        note.setAttribute("role", "alert");
        const use = el("button", { type: "button", textContent: "Compare with the sheet", onclick: () => {
            const found = {};
            for (const line of area.value.split(/\r?\n/)) {
                const cells = line.split("\t").map(tidy);
                const id = cells[0].replace(/ /g, "_");
                if (/^[^\t\/:]+-\d+$/.test(id)) found[id] = cells.length > 2 ? cells[2] : null;
            }
            if (!Object.keys(found).length) { note.textContent = "No WikiTree IDs found. Copy columns A to C of the Participants tab and paste them here."; return; }
            inSheet = found;
            delete allSheets[postId];
            remember(found);
            show();
        } });
        use.style.cssText = "margin-top:4px;padding:4px 10px";
        const d = el("details", { open: first }, el("summary", { textContent: first ? "Some of them are in the sheet already" : "The new sign-ups don't match the sheet?" }),
            el("div", { textContent: "Copy columns A to C of the Participants tab, paste them here, and only the people who aren't in the sheet count as new." }), area, use, note);
        d.style.cssText = "margin-top:8px;font-size:13px";
        return d;
    };
    const show = () => {
        const waiting = having(undefined).length, unknown = having("unknown"), unsigned = having("no"), kept = having("yes");
        const close = el("button", { type: "button", textContent: "Close", onclick: () => box.remove() });
        close.style.cssText = "margin-top:8px;padding:4px 10px";
        const again = [];
        if (waiting || unknown.length) {
            const b = el("button", { type: "button", textContent: waiting ? "Check the next " + Math.min(waiting, AT_ONCE) : "Check those " + unknown.length + " again", onclick: () => { results.replaceChildren(); check(); } });
            b.style.cssText = "margin:8px 8px 0 0;padding:4px 10px;font-weight:bold";
            again.push(b);
        }
        const red = [...new Set([trouble, ...problems])].filter(Boolean);
        const named = ([id, p]) => person({ id, name: p.name }) + ": " + (p.teams.join(" and ") || "no team yet");
        const joining = inOrder.filter(([, p]) => p.joining !== false).length;
        if (waiting) {
            // Not everyone is checked, so there is no list to copy yet: pasting part of it would drop people from the sheet.
            status.textContent = (joining - waiting) + " of " + joining + " people checked for the Honor Code. The list is ready to copy when everyone is checked.";
            results.replaceChildren(...list("Problems", red, "#cc0000"), ...again, copier("Copy team links", links), close);
            return;
        }
        const size = (t) => kept.filter(([id, p]) => p.teams.length ? p.teams.includes(t.team) : inSheet[id] && key(inSheet[id]) === key(t.team)).length;
        const sizes = real.map((t) => ({ team: t.team, n: size(t) }));
        const big = sizes.filter((t) => t.n >= 45).sort((x, y) => y.n - x.n);
        const empty = sizes.filter((t) => t.n === 0);
        // Someone on two teams goes on the list once, under the team they joined first, and is named below.
        const rowsOf = (some) => some.map(([id, p]) => [id, p.name.replace(/^[=+@-]+/, ""), p.teams[0] || ""].join("\t")).join("\n");
        const first = !Object.keys(inSheet).length;
        const fresh = kept.filter(([id]) => !known(id));
        const teamless = fresh.filter(([, p]) => !p.teams.length).length;
        const changed = kept.filter(([id, p]) => known(id) && inSheet[id] !== null && p.teams.length && !p.teams.some((t) => key(t) === key(inSheet[id])));
        const gone = wholePost ? goneFrom(inSheet, people, [asker, ...belong]) : [];
        const off = unsigned.length + unknown.length;
        status.textContent = (first ? "" : (fresh.length || "No") + " new sign-up" + (fresh.length === 1 ? "" : "s") + ". ") + kept.length + " people on " + (sizes.length - empty.length) + " teams." + (teamless ? " " + teamless + (first ? "" : " new") + (teamless === 1 ? " person needs" : " people need") + " a team." : "") + (off ? " " + off + " left off." : "") + (gone.length ? " " + gone.length + " in the sheet but not on the post." : "");
        const copiers = [];
        if (kept.length && !trouble) {
            if (!first && fresh.length) copiers.push(copier("Copy " + fresh.length + " new for the sheet", rowsOf(fresh), () => remember(teamsOf(fresh))));
            copiers.push(copier("Copy everyone", rowsOf(kept), () => remember(teamsOf(kept))));
        }
        const updated = el("button", { type: "button", textContent: "I've updated these in the sheet", onclick: () => { Object.assign(inSheet, teamsOf(changed)); remember(teamsOf(changed)); show(); } });
        updated.style.cssText = "margin-top:4px;padding:4px 10px";
        const settled = inOrder.filter(([id, p]) => p.asked && !p.teams.length && known(id) && !inSheet[id] && honor.get(id) === "yes");
        const later = el("details", {}, el("summary", { textContent: "Asked for help, already in the sheet (set their team there)" }), ...list("", settled.map(([id, p]) => person({ id, name: p.name }) + (p.said ? ": " + words(p) : ""))));
        later.style.cssText = "margin-top:8px;font-size:13px";
        const counts = el("details", {}, el("summary", { textContent: "How many on each team" }), ...list("", sizes.map((t) => t.team + ": " + t.n)));
        counts.style.cssText = "margin-top:8px;font-size:13px";
        results.replaceChildren(
            ...list("Problems", red, "#cc0000"),
            ...copiers, ...again, copier("Copy team links", links), close,
            ...(trouble ? [] : [fromSheet(first)]),
            ...list("Couldn't check the Honor Code (left off)", unknown.map(named), "#cc0000"),
            ...list("Haven't signed the Honor Code (left off)", unsigned.map((x) => named(x) + (known(x[0]) ? " (take them out of the sheet)" : ""))),
            ...(changed.length ? [...list("In the sheet with a different team", changed.map(([id, p]) => person({ id, name: p.name }) + ": " + (inSheet[id] || "no team") + " in the sheet, " + p.teams.join(" and ") + " here")), updated] : []),
            ...goneList(gone),
            ...list("On two teams (listed under the one they joined first)", kept.filter(([, p]) => p.teams.length > 1).map(named)),
            ...picker("Asked for help choosing a team", inOrder.filter(([id, p]) => p.asked && !known(id) && honor.get(id) === "yes")),
            ...picker("Wrote in the wrong place (pick a team if they're signing up)", inOrder.filter(([id, p]) => p.lost && !known(id) && (!p.joining || honor.get(id) === "yes"))),
            ...(settled.length ? [later] : []),
            ...list("Teams near or over 50", big.map((t) => t.team + ": " + t.n + (t.n > 50 ? " (needs splitting)" : ""))),
            ...list("Teams with nobody yet", empty.map((t) => t.team)),
            counts
        );
    };
    if (having(undefined).length) await check();
    else show();
})();
