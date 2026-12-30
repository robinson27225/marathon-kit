// Badge emails bookmark (source). Version 4 (29 December 2026): tells WikiTree which app is asking (appId).
// Version 3 (18 December 2026): IDs with spaces always come out with underscores.
// Version 2 (16 December 2026): also works when the address ends in id=652 instead of b=the badge's name.
// On a badge's page (Special:Badges), it copies the badge, WikiTree ID, email address, and name of everyone who has the badge,
// in the order of the first four columns of the marathon sheet's Badges tab.
// WikiTree shows the addresses to WikiTree admins only. This keeps them off the screen, and copies them only when you press
// Copy. Nothing is saved or sent anywhere. Paste them only into the private sheet.
// The bookmark to install is in badge-emails.txt (made from this file by make-bookmarks.mjs).
(async () => {
    const NAME = "Badge emails";
    const asked = new URLSearchParams(location.search);
    const key = ["b", "id"].find((k) => asked.get(k));
    if (!/Special:Badges/i.test(decodeURIComponent(location.href)) || !key) {
        alert(NAME + ": open the badge's page first (the one that lists everyone who has the badge).");
        return;
    }
    const old = document.getElementById("mk-badges");
    if (old) old.remove();
    const el = (tag, props, ...kids) => {
        const n = Object.assign(document.createElement(tag), props || {});
        n.append(...kids);
        return n;
    };
    const box = el("div", { id: "mk-badges" });
    box.style.cssText = "position:fixed;top:16px;right:16px;z-index:99999;width:340px;max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#000;border:2px solid #25422d;border-radius:6px;padding:12px;font:14px/1.4 Roboto,Arial,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", NAME);
    const status = el("div", { id: "mk-badges-summary", textContent: "Reading the list..." });
    const close = el("button", { type: "button", textContent: "Close", onclick: () => box.remove() });
    close.style.cssText = "margin-top:8px;padding:4px 10px";
    box.append(el("b", { textContent: NAME }), status);
    document.body.append(box);
    const fail = (t) => { status.textContent = t; status.style.color = "#cc0000"; box.append(close); };

    // One page with everyone on it. Going page by page repeats some people and leaves others out.
    const LIMIT = 3000;
    const url = new URL("/index.php", location.origin);
    url.search = new URLSearchParams({ title: "Special:Badges", [key]: asked.get(key), limit: LIMIT, start: 0, appId: "marathonkit" }).toString();
    let page;
    try {
        const res = await fetch(url, { credentials: "same-origin" });
        if (!res.ok) throw new Error("error " + res.status);
        page = new DOMParser().parseFromString(await res.text(), "text/html");
    } catch (e) {
        return fail("The list could not be read. Check that you are logged in, then try again.");
    }
    // The sheet's first column is the badge's name. An id= address doesn't have it, but the page's own main address does.
    const main = page.querySelector('link[rel="canonical"]');
    const slug = key === "b" ? asked.get("b") : main && new URL(main.getAttribute("href"), location.origin).searchParams.get("b");
    if (!slug) return fail("The badge's name wasn't found on this page. Tell Claude.");
    const idOf = (a) => {
        let path = (a.getAttribute("href") || "").split(/[?#]/)[0].replace(/\+/g, "_");
        try { path = decodeURIComponent(path); } catch (e) { /* keep it as it is */ }
        const m = path.match(/^\/wiki\/([^\/:]+-\d+)$/);
        return m ? m[1].trim().replace(/ /g, "_") : null;
    };
    const people = new Map();
    for (const col of page.querySelectorAll(".row.mb-3 .col")) {
        const link = [...col.querySelectorAll("a[href]")].find(idOf);
        if (!link) continue;
        const note = [...col.querySelectorAll("small")].map((s) => s.textContent).find((t) => /\S@\S/.test(t)) || "";
        const email = ((note.match(/[^\s<>~,;:()]+@[^\s<>~,;:()]+\.[^\s<>~,;:()]+/) || [""])[0]).replace(/\.+$/, "");
        people.set(idOf(link), { name: link.textContent.replace(/\s+/g, " ").trim(), email });
    }
    if (!people.size) return fail("Nobody was found on this badge's list. Check that you are logged in.");
    const found = [...people].filter(([, p]) => p.email);
    const none = [...people].filter(([, p]) => !p.email);
    if (!found.length) return fail(people.size + " people were found, but no email addresses. Only WikiTree admins can see them, so check which account you are logged in to.");
    const cutOff = people.size >= LIMIT || [...page.querySelectorAll("a")].some((a) => /^next\b/i.test(a.textContent.trim()) && /[?&]start=/.test(a.getAttribute("href") || ""));
    status.textContent = found.length + " people with an email address (" + slug + ").";
    const tsv = found.map(([id, p]) => [slug, id, p.email, p.name.replace(/^[=+@-]+/, "")].join("\t")).join("\n");
    const copy = el("button", { type: "button", textContent: "Copy for the sheet" });
    copy.style.cssText = "margin:8px 8px 0 0;padding:4px 10px";
    copy.onclick = async () => {
        try { await navigator.clipboard.writeText(tsv); } catch (e) {
            const area = el("textarea", { value: tsv });
            area.style.cssText = "position:fixed;opacity:0";
            box.append(area);
            area.select();
            document.execCommand("copy");
            area.remove();
        }
        copy.textContent = "Copied";
        setTimeout(() => (copy.textContent = "Copy for the sheet"), 1500);
    };
    const small = (t, red) => {
        const d = el("div", { textContent: t });
        d.style.cssText = "margin-top:8px;font-size:13px" + (red ? ";color:#cc0000" : "");
        return d;
    };
    if (cutOff) box.append(small("The list looks cut off, so some people are missing. Tell Claude before you use it.", true));
    if (none.length) box.append(small("No email address shown for: " + none.map(([id]) => id).join(", ")));
    box.append(small("Paste into cell A2 of the Badges tab. Addresses are private: keep them in the sheet."), copy, close);
})();
