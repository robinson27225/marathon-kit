// Signing in with WikiTree, and talking to the Marathon Desk script. WikiTree sends the browser back with a one-time code;
// the script checks that code with WikiTree itself, so a page can't claim to be someone else.
import { DESK_URL, LOGIN_URL, APP_ID } from "../config.js";

const KEY = "marathonDesk.session.v1"; // this tab only: closing it signs you out here

export class DeskError extends Error {
    constructor(message, code = "") {
        super(message);
        this.code = code;
    }
}

export async function call(action, payload = {}, { url = DESK_URL, fetchImpl = (...a) => fetch(...a) } = {}) {
    if (!url) throw new DeskError("This page isn't connected yet. Please check back soon.", "not-set-up");
    let res;
    try {
        // Plain text, so the browser sends it to Google without asking first.
        res = await fetchImpl(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...payload, action }) });
    } catch {
        throw new DeskError("Couldn't connect. Check your internet connection and try again.", "offline");
    }
    let body;
    try {
        body = await res.json();
    } catch {
        throw new DeskError("The answer couldn't be read. Please try again in a minute.", "unreadable");
    }
    if (!body.ok) throw new DeskError(body.error || "Something went wrong.", body.code || "");
    return body;
}

export function cleanAddress(href) {
    const url = new URL(href);
    url.searchParams.delete("authcode");
    url.hash = "";
    return url.toString();
}

const read = () => { try { return sessionStorage.getItem(KEY) || ""; } catch { return ""; } };
const write = (token) => { try { token ? sessionStorage.setItem(KEY, token) : sessionStorage.removeItem(KEY); } catch { /* private mode */ } };
let token = "";

/** Finishes a sign-in if WikiTree just sent us back. Gives the WikiTree ID, or "" when nobody is signing in. */
export async function finishSignIn() {
    const authcode = new URL(location.href).searchParams.get("authcode");
    if (!authcode) return "";
    history.replaceState(null, "", cleanAddress(location.href)); // the code works once
    signOut();
    const got = await call("login", { authcode });
    token = got.token;
    write(token);
    return got.id;
}

/** True when there is a session to try. */
export async function begin() {
    token = read();
    await finishSignIn();
    return Boolean(token);
}

/** A request from the signed-in member. */
export const ask = (action, payload) => call(action, { ...payload, token });

export function signOut() {
    token = "";
    write("");
}

/** Goes to WikiTree to sign in, then back to this page. */
export function signIn() {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = LOGIN_URL;
    for (const [name, value] of [["appId", APP_ID], ["action", "clientLogin"], ["returnURL", cleanAddress(location.href)]]) {
        const input = document.createElement("input");
        Object.assign(input, { type: "hidden", name, value });
        form.append(input);
    }
    document.body.append(form);
    form.submit();
}
