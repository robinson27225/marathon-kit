// Keeps private values (sheet IDs, the script's address, members' names and WikiTree IDs, and so on) out of git. The files you work on have the real values;
// git stores a placeholder in place of each one. The real values are in private/values.json, which git ignores:
//   { "THE_PLACEHOLDER": "the real value", ... }
// Set up once per copy (see README.md). Git then runs "clean" as files go in and "smudge" as they come out, and the
// pre-commit hook runs "check", which stops a commit that still has a real value or anything that looks like one.
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const file = new URL("../private/values.json", import.meta.url);
const values = fs.existsSync(file) ? Object.entries(JSON.parse(fs.readFileSync(file, "utf8"))) : [];
// A person's name (its placeholder is Host01, Captain01, and so on) only counts as a whole word, so "Ann" is not found in "Annual".
const PERSON = /^(?:Host|Captain)\d\d$/;
const find = (from, person) => new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/^.*$/, person ? "(?:(?<![\\p{L}\\p{N}_])|(?<=\\\\[nt]))$&(?![\\p{L}\\p{N}_])" : "$&"), "gu");
const swap = (text, pairs) => [...pairs].sort((a, b) => b[0].length - a[0].length).reduce((t, [from, to]) => t.replace(find(from, PERSON.test(from) || PERSON.test(to)), () => to), text);
const mode = process.argv[2];

if (mode === "clean") process.stdout.write(swap(fs.readFileSync(0, "utf8"), values.map(([shown, real]) => [real, shown])));
else if (mode === "smudge") process.stdout.write(swap(fs.readFileSync(0, "utf8"), values));
else if (mode === "check") {
    const LOOKS = [
        [/(?<![\w-])1[\w-]{43}(?![\w-])/, "a Google Sheet or Drive ID"],
        [/AKfycb[\w-]{20,}/, "a Google Apps Script address"],
        [/\b(?:ghp_|github_pat_|AIza|sk-)[\w-]{20,}/, "a key or token"],
        [/[\w.+-]+@(?!example\.com)(?:gmail|yahoo|outlook|hotmail|icloud)\.\w+/i, "a personal email address"],
        [/\/Users\/[a-z]/, "a folder on someone's computer"],
    ];
    const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1e8 });
    const problems = [];
    for (const name of git("diff", "--cached", "--name-only", "--diff-filter=d", "-z").split("\0").filter(Boolean)) {
        if (/^(private|starter)\/|START-HERE/.test(name)) problems.push(`${name}: stays on your computer`);
        const text = git("show", `:${name}`);
        for (const [shown, real] of values) if (find(real, PERSON.test(shown)).test(text) || (!PERSON.test(shown) && text.replace(/%20|[ +]/g, "_").includes(real))) problems.push(`${name}: has the real value of ${shown}`);
        for (const [pattern, what] of LOOKS) if (name !== "tools/private.mjs" && pattern.test(text)) problems.push(`${name}: has what looks like ${what}`);
    }
    if (problems.length) { console.error(`Not committed. Private information was found:\n  ${problems.join("\n  ")}`); process.exit(1); }
} else { console.error("Use clean, smudge, or check."); process.exit(2); }
