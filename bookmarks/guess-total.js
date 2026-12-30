// Guess the Total bookmark (source). Version 2 (29 December 2026): reads every answer from any address of the post, reads
// 67.5k as 67,500, and tells WikiTree which app is asking (appId).
// On the marathon's "Guess the total" G2G post, it lists each person's WikiTree ID and guess, in the order they answered,
// ready to paste into columns A and B of the Guess the total tab. Guesses must be in before noon ET on Sunday.
// It points out answers with no number or more than one number, second guesses from the same person (the first one counts),
// and answers posted after the deadline (left out of the list).
// It only reads the post you are on, including its other pages. Nothing is saved or sent anywhere.
// The bookmark to install is in guess-total.txt (made from this file by make-bookmarks.mjs).
(async () => {
    const NAME = "Guess the Total";
    const tidy = (t) => (t || "").replace(/\s+/g, " ").trim();
    const el = (tag, props, ...kids) => {
        const n = Object.assign(document.createElement(tag), props || {});
        n.append(...kids);
        return n;
    };
    const BOX = "position:fixed;top:16px;right:16px;z-index:99999;width:400px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#000;border:2px solid #25422d;border-radius:6px;padding:12px;font:14px/1.4 Roboto,Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)";

    if (!document.querySelector(".qa-q-view")) {
        alert(NAME + ": open the marathon's Guess the Total post on G2G first.");
        return;
    }
    const old = document.getElementById("mk-guess");
    if (old) old.remove();
    const box = el("div", { id: "mk-guess" });
    box.style.cssText = BOX;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", NAME);
    const status = el("div", { textContent: "Reading the post..." });
    box.append(el("b", { textContent: NAME }), status);
    document.body.append(box);

    // A person's WikiTree ID from a link to their profile or G2G page. G2G writes spaces in names as +.
    const idOf = (a) => {
        let path = (a.getAttribute("href") || "").split(/[?#]/)[0].replace(/\+/g, "_");
        try { path = decodeURIComponent(path); } catch (e) { /* keep it as it is */ }
        const m = path.match(/\/(?:wiki|user)\/([^\/:]+-\d+)$/);
        return m ? m[1].trim().replace(/ /g, "_") : null;
    };
    const who = (node) => {
        for (const a of node.querySelectorAll(".qa-a-item-who a[href], .qa-user-link[href]")) {
            const id = idOf(a);
            if (id) return { id, name: tidy(a.textContent) };
        }
        return null;
    };

    // Noon in New York on a given day, as a time anywhere. Works in standard and daylight time.
    const noonET = (y, m, d) => {
        const guess = Date.UTC(y, m, d, 17);
        const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
        const shown = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
        return new Date(guess - (shown - Date.UTC(y, m, d, 12)));
    };
    // The deadline is the first Sunday noon ET after the post went up (the post goes up the Wednesday before).
    const asked = document.querySelector(".qa-q-view time[datetime]");
    const from = asked ? new Date(asked.getAttribute("datetime")) : new Date();
    const nyDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(from).split("-").map(Number);
    let day = new Date(Date.UTC(nyDay[0], nyDay[1] - 1, nyDay[2]));
    let deadline;
    for (let i = 0; i < 14; i++) {
        if (day.getUTCDay() === 0) {
            const noon = noonET(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
            if (noon > from) { deadline = noon; break; }
        }
        day = new Date(day.getTime() + 864e5);
    }
    const when = (t) => t.toLocaleString("en-US", { timeZone: "America/New_York", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) + " ET";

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
    const answers = new Map();
    for (const page of pages) for (const a of page.querySelectorAll(".qa-a-list-item")) if (a.id && !answers.has(a.id)) answers.set(a.id, a);

    // The numbers in an answer: 67,000 and 67.000 and 67 000 and 67000 and 67k all mean 67000, and 67.5k means 67500.
    // Years (2020 to 2039) are ignored when the answer has another number, and so is the number in the person's own WikiTree ID.
    const numbers = (text) => {
        const found = [];
        const re = /(\d{1,3}(?:[,.   ]\d{3})+|\d+)([.,]\d+)?\s*(k\b|thousand\b)?/gi;
        let m;
        while ((m = re.exec(text))) {
            let n = Number(m[1].replace(/[^\d]/g, ""));
            if (m[3]) n = Math.round((n + Number((m[2] || "").replace(",", ".") || 0)) * 1000);
            found.push(n);
        }
        const notYears = found.filter((n) => n < 2020 || n > 2039);
        return notYears.length ? notYears : found;
    };

    const rows = [];
    for (const [aid, a] of answers) {
        if (/hidden/.test(a.className + " " + (a.firstElementChild ? a.firstElementChild.className : ""))) continue;
        const p = who(a);
        const t = a.querySelector(".qa-a-item-meta time[datetime], time[datetime]");
        const at = t ? new Date(t.getAttribute("datetime")) : null;
        const text = tidy((a.querySelector(".qa-a-item-content") || {}).textContent);
        // People sometimes sign with their WikiTree ID (Smith-131), so leave out their own ID number.
        let nums = numbers(text);
        const own = p ? nums.filter((n) => String(n) !== p.id.split("-").pop()) : nums;
        if (own.length) nums = own;
        rows.push({ aid, p, at, text, nums });
    }
    rows.sort((x, y) => (x.at ? x.at.getTime() : Infinity) - (y.at ? y.at.getTime() : Infinity));

    if (shown && shown > answers.size) problems.push("G2G says there are " + shown + " answers, but " + answers.size + " were read. Run it again.");

    const person = (r) => (r.p ? r.p.name + " (" + r.p.id + ")" : "Someone with no WikiTree ID");
    const quote = (r) => person(r) + ': "' + (r.text.length > 80 ? r.text.slice(0, 77) + "..." : r.text) + '"';
    const late = [], noNumber = [], several = [], again = [], noId = [];
    const seen = new Set();
    const keep = [];
    for (const r of rows) {
        if (!r.p) { noId.push(quote(r)); continue; }
        if (deadline && r.at && r.at >= deadline) { late.push(person(r) + ", " + when(r.at)); continue; }
        if (seen.has(r.p.id)) { again.push(quote(r)); continue; }
        seen.add(r.p.id);
        if (!r.nums.length) { noNumber.push(quote(r)); continue; }
        if (r.nums.length > 1) several.push(quote(r) + ". Listed with " + r.nums[0].toLocaleString("en-US") + ".");
        keep.push([r.p.id, r.nums[0]]);
    }
    const tsv = keep.map((r) => r.join("\t")).join("\n");

    const copier = (label, text) => {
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
    if (!deadline) problems.push("Could not work out the deadline, so no answer was left out for being late.");
    status.textContent = keep.length + " guesses, in the order they were posted." + (deadline ? " Deadline: " + when(deadline) + "." : "");
    const close = el("button", { type: "button", textContent: "Close", onclick: () => box.remove() });
    close.style.cssText = "margin-top:8px;padding:4px 10px";
    const how = el("div", { textContent: "Paste into cell A2 of the Guess the total tab. Check the lists below first: fix a guess by hand in column B if you need to." });
    how.style.cssText = "margin-top:6px;font-size:13px";
    box.append(
        how,
        ...list("Problems", [...new Set(problems)], "#cc0000"),
        copier("Copy guesses for the sheet", tsv), close,
        ...list("More than one number (the first is listed)", several),
        ...list("No number found (left out)", noNumber),
        ...list("Guessed again (the first guess counts)", again),
        ...list("After the deadline (left out)", late),
        ...list("No WikiTree ID (left out)", noId)
    );
})();
