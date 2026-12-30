// Small page helpers: building elements, copying, and downloading.
export function h(tag, props = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (key === "class") el.className = value;
        else if (key === "text") el.textContent = value;
        else if (key === "value") el.value = value;
        else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
        else if (value === true) el.setAttribute(key, "");
        else if (value !== false && value != null) el.setAttribute(key, value);
    }
    for (const kid of kids.flat(Infinity)) {
        if (kid == null || kid === false) continue;
        el.append(kid.nodeType ? kid : document.createTextNode(kid));
    }
    return el;
}

/** Text with `code` pieces shown in code style. */
export const withCode = (text) => text.split("`").map((part, i) => (i % 2 ? h("code", { text: part }) : part));

/** Tells screen readers what just happened. */
export function announce(text) {
    const box = document.querySelector("#Announce");
    box.textContent = "";
    setTimeout(() => (box.textContent = text), 50);
}

function flash(button, text = "Copied") {
    const label = button.dataset.label || button.textContent;
    button.dataset.label = label;
    button.textContent = text;
    announce(text);
    setTimeout(() => (button.textContent = label), 1500);
}

function copySelection(node) {
    const range = document.createRange();
    range.selectNodeContents(node);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    const ok = document.execCommand("copy");
    sel.removeAllRanges();
    return ok;
}

/** Copies formatted text (what the G2G editor and Gmail keep), with plain text as the fallback. */
export async function copyRich(html, plain, preview, button) {
    try {
        await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([html], { type: "text/html" }), "text/plain": new Blob([plain], { type: "text/plain" }) })]);
        return flash(button);
    } catch {
        flash(button, copySelection(preview) ? "Copied" : "Couldn't copy");
    }
}

export async function copyText(text, button) {
    try {
        await navigator.clipboard.writeText(text);
        flash(button);
    } catch {
        const pre = h("pre", { style: "position:fixed;top:0;opacity:0", text });
        document.body.append(pre);
        const ok = copySelection(pre);
        pre.remove();
        flash(button, ok ? "Copied" : "Couldn't copy");
    }
}

export function download(filename, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = h("a", { href: url, download: filename });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
