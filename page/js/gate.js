// A soft gate. The page opens for the WikiTree Team, signed in with WikiTree (the TEAM list in config.js), or for anyone with
// the unlock code. The Marathon Desk script has WikiTree confirm a sign-in. Only a salted, slow hash of the code is stored
// (in config.js, which is public), never the code itself. This keeps casual visitors out. It is not strong security: the page
// is a set of static files, so someone who reads the source could get around it. The page holds nothing private, and what
// you type stays in your own browser.
import { GATE, TEAM } from "./config.js";

export const UNLOCK_KEY = "marathonKit.unlocked.v1";
export const MEMBER_KEY = "marathonKit.member.v1";
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Capitals, spaces, and hyphens do not matter: "Cedar Lantern-42" and "cedarlantern42" are the same code. */
export const normalize = (code) => String(code ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

export async function hashCode(code, gate = GATE, subtle = globalThis.crypto.subtle) {
    const key = await subtle.importKey("raw", enc.encode(normalize(code)), "PBKDF2", false, ["deriveBits"]);
    const bits = await subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(gate.salt), iterations: gate.iterations, hash: "SHA-256" }, key, 256);
    return hex(bits);
}

export const gateEnabled = (gate = GATE) => Boolean(gate.hash);

export async function checkCode(code, gate = GATE, subtle) {
    if (!normalize(code)) return false;
    return (await hashCode(code, gate, subtle)) === gate.hash;
}

const norm = (id) => String(id ?? "").trim().replace(/ /g, "_").toLowerCase();

/** The WikiTree ID as it is on the team list, or "". Capitals and spaces do not matter. */
export const teamMember = (id, team = TEAM) => team.find((t) => norm(t) === norm(id)) || "";

/** The team member who signed in on this computer, or "". Taking someone off the list locks the page for them again. */
export function rememberedMember(storage, team = TEAM) {
    try {
        return teamMember(storage.getItem(MEMBER_KEY), team);
    } catch {
        return "";
    }
}

export function rememberMember(storage, id) {
    try {
        storage.setItem(MEMBER_KEY, id);
    } catch {
        /* blocked or full: the page still opens this time, and asks again next time */
    }
}

/** Unlocked on this computer with the code? The stored value is the hash, so changing the code locks every browser again. */
export function isUnlocked(storage, gate = GATE) {
    if (!gateEnabled(gate)) return true;
    try {
        return storage.getItem(UNLOCK_KEY) === gate.hash;
    } catch {
        return false;
    }
}

export function remember(storage, gate = GATE) {
    try {
        storage.setItem(UNLOCK_KEY, gate.hash);
        return true;
    } catch {
        return false; // blocked or full: the page still opens this time, and asks again next time
    }
}

export function forget(storage) {
    try {
        storage.removeItem(UNLOCK_KEY);
        storage.removeItem(MEMBER_KEY);
    } catch {
        /* nothing to forget */
    }
}
