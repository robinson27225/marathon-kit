// Serves the kit on this computer with a stand-in for the Marathon Desk script and for WikiTree's sign-in, using made-up people.
// To see the pages during the marathon: DESK_NOW=2027-01-16T12:00Z npm run desk. PORT changes the port.
// Run: npm run desk (in page/), then open http://localhost:8766/captains.html or /hosts.html
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadDesk, PEOPLE } from "./desk-stubs.mjs";
import { TEAM } from "../page/js/config.js";

const root = fileURLToPath(new URL("../page/", import.meta.url));
const desk = loadDesk({ now: process.env.DESK_NOW ? Date.parse(process.env.DESK_NOW) : Date.now() });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const read = async (req) => { let s = ""; for await (const c of req) s += c; return s; };

http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/mock/desk") { res.setHeader("Content-Type", "application/json"); return res.end(JSON.stringify(desk.post(JSON.parse(await read(req))))); }
    if (url.pathname === "/mock/login") {
        const back = new URL(new URLSearchParams(await read(req)).get("returnURL"));
        if (back.hostname !== "localhost") return res.writeHead(400).end();
        res.setHeader("Content-Type", "text/html");
        return res.end(`<h1>Stand-in for WikiTree's sign-in</h1><p>Who are you?</p><ul>${[...new Set([...Object.keys(PEOPLE), "Stranger-99", ...TEAM])].map((id) => { back.searchParams.set("authcode", `code-for-${id}`); return `<li><a href="${back.href.replace(/&/g, "&amp;")}">${id}</a></li>`; }).join("")}</ul>`);
    }
    const file = path.join(root, path.normalize(decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname)));
    if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end("Not found");
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" }).end(fs.readFileSync(file));
}).listen(Number(process.env.PORT) || 8766, "127.0.0.1", () => console.log("http://localhost:8766/captains.html and /hosts.html"));
