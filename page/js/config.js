// Settings. Anyone can read this file on the server, so nothing private goes in it (no sheet links, codes, or addresses).
export const VERSION = "0.16.4";
export const RELEASED = "29 December 2026";
export const ET = "America/New_York";

// The WikiTree Team: these WikiTree IDs can open the Marathon Kit by signing in with WikiTree. To add or remove someone, change
// this list and upload this file, and change TEAM in script/marathon-desk.gs to match (a test checks). They can also use the
// captains' page (every team) and the hosts' page (any spot), as well as the captains and hosts on the sheets.
export const TEAM = ["Member-1001", "Member-1002", "Member-1003", "Member-1004", "Member-1005", "Member-1006", "Member-1007", "Member-1008", "Robinson-27225", "Member-1009", "Member-1010", "Member-1011"];

// The unlock code, as a salted hash (the code itself is never stored). It is the Challenge Kit's code.
export const GATE = { salt: "00000000000000000000000000000000", iterations: 300000, hash: "0000000000000000000000000000000000000000000000000000000000000000" };

// The captains' and hosts' pages. DESK_URL is the web app address of script/marathon-desk.gs (it ends in /exec). It isn't a
// secret: the script checks every request itself. On your own computer the pages talk to a stand-in (tools/serve-desk.mjs).
const LIVE_DESK_URL = "https://script.google.com/macros/s/YOUR_MARATHON_DESK_DEPLOYMENT_ID/exec";
const local = typeof location !== "undefined" && ["localhost", "127.0.0.1"].includes(location.hostname);
export const DESK_URL = local ? "/mock/desk" : LIVE_DESK_URL;
export const LOGIN_URL = local ? "/mock/login" : "https://api.wikitree.com/api.php";
export const APP_ID = "marathonkit";
export const CONTACT = "Events@WikiTree.com";
