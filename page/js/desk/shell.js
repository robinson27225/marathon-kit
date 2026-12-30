// What the captains' and hosts' pages share: the sign-in line, messages, and buttons that wait for an answer.
import { VERSION, CONTACT } from "../config.js";
import { h, announce } from "../dom.js";
import { startStats } from "../stats.js";
import { begin, ask, signIn, signOut } from "./session.js";

const $ = (s) => document.querySelector(s);

export function message(text, kind = "danger") {
    $("#Status").replaceChildren(text ? h("div", { class: `alert alert-${kind}`, role: kind === "danger" ? "alert" : null, text }) : "");
}

function signedOut(text) {
    signOut();
    $("#Login").replaceChildren();
    $("#Page").replaceChildren(h("div", { class: "form-group-box" },
        text ? h("p", { text }) : null,
        h("p", { text: "Sign in with your WikiTree account to open this page. You go to WikiTree to sign in, then come straight back. This page never sees your password." }),
        h("button", { type: "button", class: "btn btn-primary", onclick: signIn }, "Sign in with WikiTree")));
}

/** Runs a save. While it waits, the button is off. `where` is a line beside it for the result. */
export async function saving(button, where, work, done = "Saved") {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = "Saving...";
    where?.replaceChildren();
    try {
        const result = await work();
        where?.replaceChildren(h("span", { class: "slot-ok", text: done }));
        announce(done);
        return result;
    } catch (error) {
        if (error.code === "signed-out") { signedOut("You've been signed out, so that wasn't saved. Sign in again to carry on."); return null; }
        if (where?.isConnected) where.replaceChildren(h("span", { class: "slot-bad", role: "alert", text: error.message }));
        else message(error.message);
        return null;
    } finally {
        button.disabled = false;
        button.textContent = label;
    }
}

export async function start(action, render) {
    $("#Version").textContent = `Marathon Kit v${VERSION}`;
    startStats();
    const page = $("#Page");
    page.replaceChildren(h("p", { text: "Loading..." }));
    try {
        if (!(await begin())) return signedOut();
        const data = await ask(action);
        $("#Login").replaceChildren(h("span", { text: `Signed in as ${data.id} ` }), h("button", { type: "button", class: "btn btn-link btn-sm p-0 align-baseline", onclick: () => { signOut(); location.reload(); } }, "Sign out"));
        $("#Marathon").textContent = data.marathon.name;
        render(data);
    } catch (error) {
        if (error.code === "signed-out" || error.code === "login") return signedOut(error.code === "login" ? error.message : "Your sign-in has run out. Please sign in again.");
        page.replaceChildren(h("div", { class: "form-group-box" }, h("p", { text: error.message }),
            h("div", { class: "d-flex flex-wrap gap-2" },
                h("button", { type: "button", class: "btn btn-primary btn-sm", onclick: () => location.reload() }, "Try again"),
                h("button", { type: "button", class: "btn btn-secondary btn-sm", onclick: () => { signOut(); location.reload(); } }, "Sign out"),
                h("a", { class: "btn btn-secondary btn-sm", href: `mailto:${CONTACT}` }, "Email WikiTree Events"))));
    }
}

/** A titled white box. */
export const card = (title, ...kids) => h("section", { class: "form-group-box" }, h("h2", { class: "h5", text: title }), kids);
