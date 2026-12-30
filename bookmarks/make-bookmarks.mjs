// Makes the bookmarks to install (.txt) from their sources (.js). Run: node make-bookmarks.mjs
import fs from "node:fs";
const at = (f) => new URL(f, import.meta.url);
const BOOKMARKS = [
    ["marathon-signups", "Marathon sign-ups", "Open the marathon's G2G registration post and click the bookmark, any time while sign-ups are open and once more after they close."],
    ["badge-emails", "Badge emails", "Log in to WikiTree, open the marathon badge's page (the list of everyone who has it), and click the bookmark."],
    ["guess-total", "Guess the Total", "At noon ET on Sunday of the marathon, open the Guess the Total post on G2G and click the bookmark. Paste what it copies into cell A2 of the Guess the total tab in the hosts' sheet."],
    ["get-livecasts", "Get livecasts", "Open StreamYard's broadcasts page, or the marathon's playlist page on YouTube, and click the bookmark. Type a filter such as #ConnectAThon or #SaturdayRoundup (hyphens, spaces, capitals, and the # don't matter), then press Copy links or Save CSV."],
];
for (const [file, name, use] of BOOKMARKS) {
    const code = fs.readFileSync(at(`./${file}.js`), "utf8").split("\n").filter((l) => !/^\s*\/\//.test(l)).map((l) => l.trim()).filter(Boolean).join("\n");
    new Function(code); // stops here if the code has a mistake
    const url = "javascript:" + encodeURIComponent(code);
    fs.writeFileSync(at(`./${file}.txt`), `${name} bookmark

To install: in Chrome, show the bookmarks bar (Cmd+Shift+B), right-click it, choose "Add page...", name it
${name}, and paste everything on the line below (it starts with javascript:) into the URL box. Save.

To use: ${use}

${url}
`);
    console.log(`${file}.txt: ${url.length} characters`);
}
