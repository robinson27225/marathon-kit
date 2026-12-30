// Get livecasts bookmark (source). Version 1.
// On StreamYard's broadcasts page or a YouTube playlist, it lists the livecasts, filters them by any text or hashtag, puts
// them in date and time order (read from the titles), and copies the links or saves a CSV file.
// It only reads the page you are on. Nothing is saved or sent anywhere.
// The bookmark to install is in get-livecasts.txt (made from this file by make-bookmarks.mjs).
(() => {
    const NAME = "Get livecasts";
    const onStreamYard = /(^|\.)streamyard\.com$/.test(location.hostname);
    const onYouTube = /(^|\.)youtube\.com$/.test(location.hostname);
    const SITE = onStreamYard ? "StreamYard" : "YouTube";
    const tidy = (t) => (t || "").replace(/\s+/g, " ").trim();
    const key = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const el = (tag, props, css, ...kids) => {
        const n = Object.assign(document.createElement(tag), props || {});
        if (css) n.style.cssText = css;
        n.append(...kids);
        return n;
    };
    const old = document.getElementById("mk-livecasts");
    if (old) old.remove();

    // A link's address -> the livecast's code, or "".
    const codeOf = (href) => {
        let u;
        try { u = new URL(href, location.href); } catch (e) { return ""; }
        if (onYouTube) return /youtube\.com$/.test(u.hostname) && u.pathname === "/watch" ? u.searchParams.get("v") || "" : "";
        const m = /(^|\.)streamyard\.com$/.test(u.hostname) && u.pathname.match(/^\/([a-z0-9]{10})\/?$/);
        return m && !/^(broadcasts|recordings)$/.test(m[1]) ? m[1] : "";
    };
    const NOT_TITLE = /^(enter studio|edit|delete|scheduled|live|live stream|recording|record only|on-air webinar|active|used|\d+|[\d:]+|\d{1,2}:\d{2}\s*(am|pm).*|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}\b.*)$/i;
    const firstTitle = (node) => (node.innerText || "").split("\n").map(tidy).find((t) => t && !NOT_TITLE.test(t)) || "";
    const linksIn = (node) => [...node.querySelectorAll("a[href]")];

    // "Connect-a-Thon XIX 4 PM ET Livecast (15 Jan 2027)" -> "2027-01-15 16:00". No time in the title: the date alone.
    const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const two = (n) => String(n).padStart(2, "0");
    const whenOf = (title) => {
        const d = title.match(/\b(\d{1,2}) (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{4})\b/i);
        if (!d) return "";
        const date = d[3] + "-" + two(MONTHS.indexOf(d[2].toLowerCase()) + 1) + "-" + two(d[1]);
        const t = title.match(/\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\b/i);
        if (t) return date + " " + two((Number(t[1]) % 12) + (/p/i.test(t[3]) ? 12 : 0)) + ":" + (t[2] || "00");
        if (/\bmidnight\b/i.test(title)) return date + " 00:00";
        if (/\bnoon\b/i.test(title)) return date + " 12:00";
        return date;
    };

    const read = () => {
        const found = new Map(); // code -> title
        // YouTube keeps earlier pages hidden, so use the list that is showing.
        const lists = onYouTube ? [...document.querySelectorAll("ytd-playlist-video-list-renderer, ytd-section-list-renderer, ytd-browse")] : [];
        const main = lists.find((n) => n.offsetParent && linksIn(n).some((a) => codeOf(a.href))) || document;
        for (const a of linksIn(main)) {
            const code = codeOf(a.href);
            if (!code || found.get(code)) continue;
            let title = "";
            if (onYouTube) {
                title = a.id === "video-title" || a.closest("h3") ? tidy(a.textContent) : "";
            } else {
                // The row is the largest box around the link that holds no other livecast.
                let row = a;
                while (row.parentElement && row.parentElement !== document.body && linksIn(row.parentElement).every((x) => [code, ""].includes(codeOf(x.href)))) row = row.parentElement;
                title = firstTitle(a) || firstTitle(row);
            }
            found.set(code, title);
        }
        return [...found].filter(([, title]) => title && title !== "Conference Room").map(([code, title]) => ({
            title, when: whenOf(title),
            url: onYouTube ? "https://www.youtube.com/watch?v=" + code : "https://streamyard.com/" + code,
        }));
    };

    if (!onStreamYard && !onYouTube) {
        alert(NAME + ": open StreamYard's broadcasts page or a YouTube playlist first.");
        return;
    }
    let all = read();
    if (!all.length) {
        alert(NAME + ": no livecasts found here. Open " + (onYouTube ? "the playlist's own page (youtube.com/playlist...)" : "StreamYard's broadcasts page") + ", wait for the list to show, and try again.");
        return;
    }

    let shown = [];
    const BUTTON = "margin:8px 8px 0 0;padding:5px 10px;font:inherit;color:#000;background:#eee;border:1px solid #767676;border-radius:4px;cursor:pointer";
    const button = (text, onclick, css) => el("button", { type: "button", textContent: text, onclick }, BUTTON + (css || ""));
    const filter = el("input", { type: "text", id: "mk-livecasts-filter", placeholder: "#ConnectAThon", autocomplete: "off", oninput: () => draw() }, "display:block;box-sizing:border-box;width:100%;margin-top:2px;padding:6px 8px;font:inherit;color:#000;background:#fff;border:1px solid #767676;border-radius:4px");
    const chips = el("div");
    const count = el("div", {}, "margin-top:8px;font-weight:bold");
    count.setAttribute("role", "status");
    const note = el("div", {}, "color:#b00000");
    const list = el("ol", {}, "margin:6px 0 0;padding-left:28px;max-height:38vh;overflow:auto;font-size:13px");

    const draw = () => {
        const words = filter.value.split(/\s+/).map(key).filter(Boolean);
        shown = all.filter((v) => words.every((w) => key(v.title).includes(w)));
        shown.sort((a, b) => (a.when || "9").localeCompare(b.when || "9"));
        count.textContent = shown.length + " of " + all.length + " livecasts" + (shown.length > 1 ? ", earliest first" : "");
        const undated = shown.filter((v) => !v.when).length;
        const times = shown.map((v) => v.when).filter((w) => w.includes(":"));
        const same = [...new Set(times.filter((w, i) => times.indexOf(w) !== i))];
        note.textContent = [
            undated ? undated + " with no date in the title " + (undated === 1 ? "is" : "are") + " at the end." : "",
            same.length ? "More than one at: " + same.join(", ") + "." : "",
        ].filter(Boolean).join(" ");
        list.replaceChildren(...shown.map((v) => el("li", { textContent: v.title }, "display:list-item;list-style:decimal;margin:2px 0")));
        for (const b of [copy, save]) { b.disabled = !shown.length; b.style.opacity = shown.length ? "1" : ".5"; }
    };
    const drawChips = () => {
        const tags = new Map();
        const tried = ["#ConnectAThon", "#SourceAThon", "#CleanAThon", ...all.flatMap((v) => v.title.match(/#[\p{L}\p{N}_]+/gu) || [])];
        for (const t of tried) if (!tags.has(key(t)) && all.some((v) => key(v.title).includes(key(t)))) tags.set(key(t), t);
        const chip = (text, value) => button(text, () => { filter.value = value; draw(); }, ";padding:2px 8px;font-size:13px");
        chips.replaceChildren(...[...tags.values()].map((t) => chip(t, t)), chip("Show all", ""));
    };

    const copy = button("Copy links", async () => {
        const text = shown.map((v) => v.url).join("\n");
        try { await navigator.clipboard.writeText(text); } catch (e) {
            const area = el("textarea", { value: text });
            box.append(area);
            area.select();
            document.execCommand("copy");
            area.remove();
        }
        copy.textContent = "Copied " + shown.length;
        setTimeout(() => (copy.textContent = "Copy links"), 1500);
    }, ";background:#25422d;color:#fff");
    const save = button("Save CSV", () => {
        const q = (s) => '"' + s.replace(/"/g, '""') + '"';
        const csv = [["Title", "URL", "Date and time (ET)"], ...shown.map((v) => [v.title, v.url, v.when])].map((r) => r.map(q).join(",")).join("\r\n");
        const name = [SITE.toLowerCase(), "livecasts", filter.value.replace(/[^\p{L}\p{N}]+/gu, "")].filter(Boolean).join("_") + ".csv";
        const a = el("a", { href: URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" })), download: name });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    const box = el("div", { id: "mk-livecasts" }, "position:fixed;top:16px;right:16px;z-index:2147483647;box-sizing:border-box;width:440px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#000;border:2px solid #25422d;border-radius:6px;padding:12px;font:14px/1.4 Roboto,Arial,sans-serif;text-align:left;box-shadow:0 4px 16px rgba(0,0,0,.25)",
        el("b", { textContent: NAME + " from " + SITE }),
        el("label", { htmlFor: "mk-livecasts-filter", textContent: "Show titles with" }, "display:block;margin-top:8px"),
        filter, chips, count, note, list, copy, save,
        button("Read the page again", () => { all = read(); drawChips(); draw(); }),
        button("Close", () => box.remove()),
        el("div", { textContent: "Only what the page has loaded is listed. If some are missing, scroll to the end of the page, then press Read the page again." }, "margin-top:8px;font-size:12px"));
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", NAME);
    // Keep typing here from setting off the site's own keyboard shortcuts. Escape closes.
    for (const type of ["keydown", "keyup", "keypress"]) box.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === "keydown" && e.key === "Escape") box.remove();
    });
    document.body.append(box);
    drawChips();
    draw();
    filter.focus();
})();
