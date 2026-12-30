// Marathon Kit: the captains' page and the hosts' page. Version 6 (29 December 2026): the app ID is all lower case. Version 5 (22 December 2026): the hosts' page shows the WikiTree Team
// which hosts haven't signed up. Version 4 (18 December 2026): a G2G link with + for spaces works in "Someone missing?". Version 3 (18 December 2026): the WikiTree Team can use both pages.
// Version 2 (16 December 2026) added the public totals.
//
// This is a project of its own (not part of a tracker). It is the go-between for captains.html and hosts.html on the Apps
// server: it checks who is signed in, reads the sheets, and saves what captains and hosts change.
//
// To install (once), signed in to the Google account that owns the sheets:
//   1. Go to script.google.com, choose New project, and name it Marathon Desk. Replace what's there with all of this. Save.
//   2. Choose "setup" in the list beside Run, then Run. Allow access when Google asks. It makes a sheet called
//      "Marathon Desk" and a Drive folder called "Marathon Desk headshots", and shows their links in the log.
//   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the web app address: it goes in
//      js/config.js as DESK_URL.
//   When this file changes: Deploy > Manage deployments > edit > New version, so the address stays the same.
//
// "Anyone" only means the page can reach the script. Every request is refused unless WikiTree has confirmed the sign-in
// and the WikiTree ID is on the right sheet. Who gets in:
//   Captains: on the Captains tab of Marathon Team Captains, with Yes or Waiting in this marathon's column.
//   Hosts: on the Hosts tab of WikiTree Hosts. Type Team or Admin can take any spot. Type Host can co-host.
//   The WikiTree Team (TEAM below): both pages. They see every team on the captains' page, and can take any livecast spot.
// The one thing anyone can ask for without signing in is "stats": totals only, never a name, WikiTree ID, or address.

const CAPTAINS_SHEET_ID = "YOUR_MARATHON_TEAM_CAPTAINS_SHEET_ID"; // Marathon Team Captains
const HOSTS_LIST_ID = "YOUR_WIKITREE_HOSTS_SHEET_ID_GOES_HERE"; // WikiTree Hosts
const TRACKER_IDS = {
  "Connect-a-Thon": "YOUR_CONNECT_A_THON_TRACKER_SHEET_ID",
  "Clean-a-Thon": "YOUR_CLEAN_A_THON_TRACKER_SHEET_ID",
  "Source-a-Thon": "YOUR_SOURCE_A_THON_TRACKER_SHEET_ID",
};
// The WikiTree Team. Keep it the same as TEAM in the kit's js/config.js (a test checks).
const TEAM = ["Member-1001", "Member-1002", "Member-1003", "Member-1004", "Member-1005", "Member-1006", "Member-1007", "Member-1008", "Robinson-27225", "Member-1009", "Member-1010", "Member-1011"];
const WT_API = "https://api.wikitree.com/api.php";
const WT_APP = "marathonkit";
const DESK_TZ = "America/New_York";
const SIGNED_IN_SECONDS = 21600; // six hours, the longest Google keeps it
const DAYS_AFTER_START = 10; // the pages move on to the next marathon this many days after the start
const LIVECASTS = 19;
const HOUR_MS = 3600000;
const STATS_SECONDS = 300; // the public totals are kept this long, so WikiTree+ is asked once however many pages are open

const TABS = {
  missing: { name: "Missing members", head: ["WikiTree ID", "Name", "Team", "Added by", "Added (ET)", "Note", "Marathon", "Copied"] },
  casts: { name: "Livecasts", head: ["Marathon", "#", "Starts (ET)", "Starts (UTC)", "Lead host", "Co-hosts", "Backup", "Notes"] },
  headshots: { name: "Headshots", head: ["WikiTree ID", "Name", "Link", "Added (ET)", "Used"] },
  changes: { name: "Changes", head: ["When (ET)", "Who", "What", "For", "Before", "After"] },
};

/* ---------- setting up ---------- */

/** Run once. Safe to run again: it keeps what is already there. */
function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("DESK_ID")) {
    const book = SpreadsheetApp.create("Marathon Desk");
    props.setProperty("DESK_ID", book.getId());
    const blank = book.getSheets()[0];
    Object.keys(TABS).forEach((k) => {
      const tab = book.insertSheet(TABS[k].name);
      tab.getRange(1, 1, 1, TABS[k].head.length).setValues([TABS[k].head]).setFontWeight("bold");
      tab.setFrozenRows(1);
    });
    book.deleteSheet(blank);
  }
  if (!props.getProperty("HEADSHOTS_ID")) props.setProperty("HEADSHOTS_ID", DriveApp.createFolder("Marathon Desk headshots").getId());
  // Opening each sheet now shows straight away if this account can't reach one.
  [CAPTAINS_SHEET_ID, HOSTS_LIST_ID].concat(Object.keys(TRACKER_IDS).map((k) => TRACKER_IDS[k])).forEach((id) => console.log("Can open: " + SpreadsheetApp.openById(id).getName()));
  console.log("WikiTree answers this script: " + (askWikiTree_({ action: "clientLogin", authcode: "test" }).clientLogin ? "yes" : "no"));
  console.log("Marathon Desk sheet: https://docs.google.com/spreadsheets/d/" + props.getProperty("DESK_ID"));
  console.log("Headshots folder: https://drive.google.com/drive/folders/" + props.getProperty("HEADSHOTS_ID"));
}

/* ---------- requests ---------- */

function doGet() {
  return reply_({ ok: true, app: "marathon-desk" });
}

const ACTIONS = {
  captain: captainPage_, saveEmail: saveEmail_, saveLogo: saveLogo_, saveChat: saveChat_, addMissing: addMissing_, removeMissing: removeMissing_,
  host: hostPage_, saveZone: saveZone_, signUp: signUp_, headshot: headshot_, saveHeadshot: saveHeadshot_,
};

function doPost(e) {
  try {
    const text = e && e.postData && e.postData.contents;
    if (!text || text.length > 20000) fail_("That couldn't be read.", "bad");
    const body = JSON.parse(text);
    if (body.action === "login") return reply_(login_(body));
    if (body.action === "stats") return reply_(stats_());
    if (!Object.prototype.hasOwnProperty.call(ACTIONS, body.action)) fail_("Unknown request.", "bad");
    return reply_(Object.assign({ ok: true }, ACTIONS[body.action](who_(body), body)));
  } catch (error) {
    if (error && error.known) return reply_({ ok: false, error: error.message, code: error.code });
    console.error(error && error.stack ? error.stack : error);
    return reply_({ ok: false, error: "Something went wrong on our side. Please try again in a minute.", code: "server" });
  }
}

function reply_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function fail_(message, code) {
  const error = new Error(message);
  error.known = true;
  error.code = code;
  throw error;
}

function locked_(work) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) fail_("Someone else is saving right now. Please try again in a moment.", "busy");
  try {
    const result = work();
    SpreadsheetApp.flush();
    return result;
  } finally {
    lock.releaseLock();
  }
}

/* ---------- who is signed in ---------- */

function askWikiTree_(params) {
  const res = UrlFetchApp.fetch(WT_API, { method: "post", payload: Object.assign({ appId: WT_APP }, params), muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error("WikiTree answered " + res.getResponseCode());
  return JSON.parse(res.getContentText());
}

/** The page passes on the one-time code WikiTree gave the browser, and WikiTree itself says whose it is. */
function login_(body) {
  const authcode = String(body.authcode || "");
  if (!/^[\w.~%+\/=-]{4,500}$/.test(authcode)) fail_("The WikiTree sign-in didn't work. Please try again.", "login");
  let answer;
  try {
    answer = askWikiTree_({ action: "clientLogin", authcode }).clientLogin || {};
  } catch (error) {
    console.error(error);
    fail_("WikiTree didn't answer. Please try signing in again in a minute.", "login");
  }
  if (!/^success$/i.test(String(answer.result)) || !answer.username) fail_("The WikiTree sign-in didn't work. Please try again.", "login");
  const token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put("in:" + token, String(answer.username), SIGNED_IN_SECONDS);
  return { ok: true, token, id: String(answer.username) };
}

function who_(body) {
  const id = /^[\w-]{20,100}$/.test(String(body.token || "")) ? CacheService.getScriptCache().get("in:" + body.token) : null;
  if (!id) fail_("Please sign in again.", "signed-out");
  return id;
}

/* ---------- reading sheets ---------- */

const idKey_ = (id) => String(id || "").trim().replace(/ /g, "_").toLowerCase();
const nameKey_ = (s) => String(s || "").trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, " ");
const validId_ = (id) => /^[^\s@|\[\]<>,;]+-\d+$/.test(id);
const validEmail_ = (e) => /^[A-Za-z0-9][^@\s,;<>"'()]*@[^@\s,;<>"'()]+\.[^@\s,;<>"'().]+$/.test(e) && e.length <= 200;

/** A tab as { sheet, at(heading), rows }. Each row has its line number and get(heading). The headings may be in any of the first five rows. */
function table_(sheet, mustHave) {
  if (!sheet) return null;
  const values = sheet.getDataRange().getDisplayValues();
  const key = (h) => nameKey_(h);
  let head = -1;
  for (let r = 0; r < Math.min(5, values.length) && head < 0; r++) if (values[r].some((h) => key(h) === key(mustHave))) head = r;
  if (head < 0) return null;
  const names = values[head].map(key);
  const at = (heading) => names.indexOf(key(heading));
  const rows = values.slice(head + 1).map((cells, i) => ({
    line: head + 2 + i,
    get: (heading) => (at(heading) < 0 ? "" : String(cells[at(heading)] || "").trim()),
  }));
  return { sheet, at, rows };
}

function needTable_(sheet, mustHave, what) {
  const t = table_(sheet, mustHave);
  if (!t) throw new Error("Can't read " + what + ": no heading called " + mustHave);
  return t;
}

/** A leading apostrophe keeps the value as plain text, so nothing typed on the page can run as a formula. */
const asText_ = (v) => (v === "" ? "" : "'" + String(v));

function setCell_(table, line, heading, value) {
  const c = table.at(heading);
  if (c < 0) throw new Error("No column called " + heading);
  table.sheet.getRange(line, c + 1).setValue(asText_(value));
}

function desk_(which) {
  const id = PropertiesService.getScriptProperties().getProperty("DESK_ID");
  if (!id) throw new Error("Run setup first.");
  return needTable_(SpreadsheetApp.openById(id).getSheetByName(TABS[which].name), TABS[which].head[1], TABS[which].name);
}

const now_ = () => Utilities.formatDate(new Date(), DESK_TZ, "yyyy-MM-dd HH:mm");

function log_(who, what, where, before, after) {
  desk_("changes").sheet.appendRow([now_(), who, what, where, before, after].map(asText_));
}

/* ---------- which marathon ---------- */

const MONTHS_ = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "15 January 2027", "January 15, 2027", or "2027-01-15" -> "2027-01-15", or "". */
function iso_(text) {
  const t = String(text || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const a = t.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})/), b = t.match(/([A-Za-z]{3,})\s+(\d{1,2}),?\s+(\d{4})/);
  const parts = a ? [a[3], a[2], a[1]] : b ? [b[3], b[1], b[2]] : null;
  const m = parts ? MONTHS_.indexOf(parts[1].slice(0, 3).toLowerCase()) : -1;
  return m < 0 ? "" : parts[0] + "-" + String(m + 1).padStart(2, "0") + "-" + parts[2].padStart(2, "0");
}

/** 8 AM in New York on that day, in ms. */
function startMs_(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  for (const offset of [5, 4]) {
    const ms = Date.UTC(y, m - 1, d, 8 + offset);
    if (Number(Utilities.formatDate(new Date(ms), DESK_TZ, "H")) === 8) return ms;
  }
  return Date.UTC(y, m - 1, d, 13);
}

/** The marathon coming up or just held, from the Marathons tab of the captains sheet. */
function marathon_(book) {
  const rows = needTable_(book.getSheetByName("Marathons"), "Marathon", "the Marathons tab").rows;
  const list = rows.map((r) => ({ name: r.get("Marathon"), type: r.get("Type"), start: iso_(r.get("Starts")) }))
    .filter((m) => m.name && TRACKER_IDS[m.type] && m.start)
    .map((m) => Object.assign(m, { startMs: startMs_(m.start) }))
    .filter((m) => m.startMs + DAYS_AFTER_START * 24 * HOUR_MS > Date.now())
    .sort((a, b) => a.startMs - b.startMs);
  if (!list.length) fail_("There's no marathon coming up on the list yet.", "none");
  return list[0];
}

const publicMarathon_ = (m) => ({ name: m.name, type: m.type, startMs: m.startMs });

/* ---------- captains ---------- */

const onTeam_ = (id) => TEAM.some((t) => idKey_(t) === idKey_(id));

/** Everything about this captain: their rows, their teams, and the marathon. Refuses anyone who isn't a captain this time.
 *  The WikiTree Team gets every team that has a captain this time. */
function captain_(id) {
  const book = SpreadsheetApp.openById(CAPTAINS_SHEET_ID);
  const m = marathon_(book);
  const people = needTable_(book.getSheetByName("Captains"), "WikiTree ID", "the Captains tab");
  if (people.at(m.name) < 0) throw new Error("The Captains tab has no column called " + m.name);
  const current = people.rows.filter((r) => /^(yes|waiting)$/i.test(r.get(m.name)));
  const mine = current.filter((r) => idKey_(r.get("WikiTree ID")) === idKey_(id));
  const staff = onTeam_(id);
  if (!mine.length && !staff) fail_(id + " isn't on the captains list for " + m.name + ". If you're a captain, email events@wikitree.com and we'll fix it.", "not-listed");
  const teams = needTable_(book.getSheetByName("Teams"), "Team", "the Teams tab");
  const keys = (staff ? current : mine).map((r) => r.get("Team")).filter((t, i, all) => t && all.indexOf(t) === i);
  if (staff) keys.sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
  return {
    m, people, mine, teams, staff,
    list: keys.map((key) => {
      const row = teams.rows.filter((r) => nameKey_(r.get("Team")) === nameKey_(key))[0] || null;
      const own = (what) => (row ? row.get(m.type + " " + what) || row.get("Connect-a-Thon " + what) : "");
      return {
        key, row, name: own("name") || key, page: own("page"), logo: row ? row.get("Picture") : "",
        chat: row ? row.get(m.type + " G2G chat") : "", // never borrowed from another marathon
        captains: current.filter((r) => nameKey_(r.get("Team")) === nameKey_(key)).map((r) => ({ id: r.get("WikiTree ID"), name: r.get("Captain") })),
      };
    }),
  };
}

function myTeam_(c, key) {
  const team = c.list.filter((t) => t.key === String(key || ""))[0];
  if (!team) fail_("That isn't one of your teams.", "not-yours");
  return team;
}

/** Everyone registered for this marathon, or null when the tracker isn't set to it yet. */
function participants_(m) {
  const book = SpreadsheetApp.openById(TRACKER_IDS[m.type]);
  const setup = book.getSheetByName("This marathon");
  if (!setup) return null;
  const said = setup.getRange(1, 2, 2, 1).getDisplayValues();
  if (nameKey_(said[0][0]) !== nameKey_(m.name)) return null;
  const tab = table_(book.getSheetByName(String(said[1][0]).trim()), "Team");
  if (!tab) return null;
  return tab.rows.map((r) => ({ id: (r.get("WikiTree ID") || r.get("WikiTreeID")).replace(/ /g, "_"), name: r.get("Name"), team: r.get("Team"), email: r.get("Email") })).filter((p) => p.id && p.team);
}

/* ---------- the public totals ---------- */

/** How many have registered, and the scoreboard's totals once the marathon has started. Numbers only. */
function stats_() {
  const cache = CacheService.getScriptCache();
  const kept = cache.get("stats");
  if (kept) return JSON.parse(kept);
  const m = marathon_(SpreadsheetApp.openById(CAPTAINS_SHEET_ID));
  const all = participants_(m);
  const ids = {};
  (all || []).forEach((p) => { ids[idKey_(p.id)] = true; });
  const result = { ok: true, marathon: publicMarathon_(m), registered: all ? Object.keys(ids).length : null, board: Date.now() >= m.startMs ? board_(m, cache) : null };
  cache.put("stats", JSON.stringify(result), STATS_SECONDS);
  return result;
}

/** The marathon's WikiTree+ scoreboard: { profiles, teams, participants, url }. If it doesn't answer, the last totals it gave. */
function board_(m, cache) {
  const key = "board:" + m.name;
  try {
    const setup = SpreadsheetApp.openById(TRACKER_IDS[m.type]).getSheetByName("This marathon").getDataRange().getDisplayValues();
    if (nameKey_(setup[0][1]) !== nameKey_(m.name)) return null; // the tracker is on another marathon
    const row = setup.filter((r) => nameKey_(r[0]) === "scoreboard")[0];
    const at = String(row ? row[1] : "").trim().match(/^(https:\/\/plus\.wikitree\.com\/Challenges\/\w+\/\d{4,6}\/)\w+\.htm$/);
    if (!at) return null;
    const team = readBoard_(at[1] + "Team.htm"), user = readBoard_(at[1] + "User.htm");
    const board = { profiles: team.total, teams: team.rows, participants: user.rows, url: at[1] + "Team.htm" };
    cache.put(key, JSON.stringify(board), SIGNED_IN_SECONDS);
    return board;
  } catch (error) {
    console.error(error);
    return JSON.parse(cache.get(key) || "null");
  }
}

/** A scoreboard page's total, and how many teams or people are listed under it. */
function readBoard_(url) {
  const res = UrlFetchApp.fetch(url + "?appID=" + WT_APP, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error("The scoreboard answered " + res.getResponseCode());
  const html = res.getContentText();
  const total = html.match(/<td[^>]*>Total<\/td>([\s\S]*?)<\/tr>/);
  const numbers = total && total[1].match(/>[\d,]+</g);
  if (!numbers) throw new Error("The scoreboard has no total");
  return { total: Number(numbers[numbers.length - 1].replace(/[^\d]/g, "")), rows: (html.match(/<td class="level1 groupC/g) || []).length };
}

const missingFor_ = (table, m, team) => table.rows.filter((r) => r.get("WikiTree ID") && r.get("Marathon") === m.name && nameKey_(r.get("Team")) === nameKey_(team.name))
  .map((r) => ({ id: r.get("WikiTree ID"), name: r.get("Name"), note: r.get("Note"), copied: Boolean(r.get("Copied")), line: r.line }));

function captainPage_(id) {
  const c = captain_(id);
  const all = participants_(c.m);
  const missing = desk_("missing");
  return {
    id, name: c.mine.length ? c.mine[0].get("Captain") : "", email: c.mine.length ? c.mine[0].get("Email") : "", captain: c.mine.length > 0, staff: c.staff,
    marathon: publicMarathon_(c.m), ready: all !== null,
    teams: c.list.map((t) => ({
      key: t.key, name: t.name, page: t.page, logo: t.logo, chat: t.chat, captains: t.captains,
      members: (all || []).filter((p) => nameKey_(p.team) === nameKey_(t.name)).map((p) => ({ id: p.id, name: p.name, email: validEmail_(p.email) ? p.email : "" })),
      missing: missingFor_(missing, c.m, t).map((x) => ({ id: x.id, name: x.name, note: x.note, copied: x.copied })),
    })),
  };
}

function saveEmail_(id, body) {
  const email = String(body.email || "").trim();
  if (!validEmail_(email)) fail_("That doesn't look like an email address.", "invalid");
  return locked_(() => {
    const c = captain_(id);
    if (!c.mine.length) fail_("Only captains have an email address on the captains list.", "not-yours");
    // Every row of theirs, so someone who captains two teams has one address.
    const rows = c.people.rows.filter((r) => idKey_(r.get("WikiTree ID")) === idKey_(id));
    const before = c.mine[0].get("Email");
    if (rows.every((r) => r.get("Email") === email)) return { email };
    rows.forEach((r) => setCell_(c.people, r.line, "Email", email));
    log_(id, "Captain's email (check the captains' Google Group)", c.list.map((t) => t.key).join(", "), before, email);
    return { email };
  });
}

/** WikiTree's own picture address: https://www.wikitree.com/photo.php/8/81/Name.png */
function logoAddress_(text) {
  const m = String(text || "").trim().match(/^https:\/\/www\.wikitree\.com(\/photo\.php\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/[^\s\/?#"'<>]+\.(?:png|jpe?g|gif|webp))(?:\/[^\s\/]+)?$/i);
  return m ? "https://www.wikitree.com" + m[1].replace("/photo.php/thumb/", "/photo.php/") : "";
}

function saveLogo_(id, body) {
  const logo = logoAddress_(body.logo);
  if (!logo) fail_("Use the picture's own address on WikiTree. It starts with https://www.wikitree.com/photo.php/ and ends with .png or .jpg.", "invalid");
  return saveTeam_(id, body.team, "Picture", logo, "Team logo", "logo");
}

function saveChat_(id, body) {
  const text = String(body.chat || "").trim();
  const m = text.match(/^(\d{4,9})$/) || text.match(/^https:\/\/www\.wikitree\.com\/(?:index\.php\/)?g2g\/(\d{4,9})(?:[\/?#].*)?$/);
  if (text && !m) fail_("Use the number in the chat post's address, such as 1234567.", "invalid");
  return saveTeam_(id, body.team, null, m ? m[1] : "", "Team G2G chat", "chat");
}

function saveTeam_(id, key, heading, value, what, field) {
  return locked_(() => {
    const c = captain_(id);
    const team = myTeam_(c, key);
    if (!team.row) fail_("Your team isn't on the Teams tab yet. Email events@wikitree.com.", "no-team");
    if (team[field] !== value) {
      setCell_(c.teams, team.row.line, heading || c.m.type + " G2G chat", value);
      log_(id, what, team.name, team[field], value);
    }
    return { [field]: value };
  });
}

/** "Smith-1, [[Van der Ash-6|Vera]]" and profile links -> tidy IDs, and the pieces that aren't IDs. */
function readIds_(text) {
  const ids = [], bad = [];
  String(text || "").split(/[\n,;]+/).forEach((piece) => {
    let t = piece.trim();
    if (!t) return;
    t = t.replace(/^\[\[|\]\]$/g, "").split("|")[0].replace(/^https?:\/\/(www\.)?wikitree\.com\/(wiki|genealogy|g2g\/user)\//i, "").replace(/[?#].*$/, "").replace(/\+/g, "_").trim(); // G2G writes spaces as +
    try { t = decodeURIComponent(t); } catch (e) { /* not encoded */ }
    t = t.replace(/ /g, "_");
    if (!validId_(t) || t.length > 100) bad.push(piece.trim().slice(0, 60));
    else if (!ids.some((x) => idKey_(x) === idKey_(t))) ids.push(t);
  });
  return { ids, bad };
}

/** WikiTree's own record of each ID: { id, name, member }, or null when there is no such profile. */
function lookUp_(ids) {
  const out = {};
  const answer = askWikiTree_({ action: "getPeople", keys: ids.join(","), fields: "Id,Name,FirstName,RealName,LastNameCurrent,LastNameAtBirth,IsMember" });
  const data = Array.isArray(answer) ? answer[0] || {} : answer;
  if (!data.resultByKey) throw new Error("WikiTree's answer had no profiles in it");
  ids.forEach((id) => {
    const hit = data.resultByKey[id];
    const p = hit && hit.Id ? (data.people || {})[hit.Id] : null;
    if (!hit || !hit.Id) { out[id] = null; return; }
    const first = p ? p.RealName || p.FirstName || "" : "", last = p ? p.LastNameCurrent || p.LastNameAtBirth || "" : "";
    out[id] = { id: (p && p.Name) || id, name: first && last ? first + " " + last : "", member: p && p.IsMember !== undefined ? Number(p.IsMember) === 1 : null };
  });
  return out;
}

function addMissing_(id, body) {
  const read = readIds_(body.ids);
  if (!read.ids.length) fail_("Type at least one WikiTree ID, such as Robinson-27225.", "invalid");
  if (read.ids.length > 50) fail_("That's more than 50. Please add them in smaller groups.", "invalid");
  let found = null;
  try { found = lookUp_(read.ids); } catch (error) { console.error(error); } // WikiTree is busy: still take the IDs
  return locked_(() => {
    const c = captain_(id);
    const team = myTeam_(c, body.team);
    const all = participants_(c.m) || [];
    const desk = desk_("missing");
    const listed = missingFor_(desk, c.m, team).map((x) => idKey_(x.id));
    const added = [], skipped = read.bad.map((t) => t + ": not a WikiTree ID");
    read.ids.forEach((typed) => {
      const p = found ? found[typed] : { id: typed, name: "", member: null };
      if (!p) return skipped.push(typed + ": no such profile on WikiTree");
      if (listed.indexOf(idKey_(p.id)) >= 0) return skipped.push(p.id + ": already on this list");
      const there = all.filter((x) => idKey_(x.id) === idKey_(p.id))[0];
      if (there && nameKey_(there.team) === nameKey_(team.name)) return skipped.push(p.id + ": already registered for your team");
      const notes = [];
      if (there) notes.push("Registered for " + there.team);
      if (!found) notes.push("Not checked: WikiTree didn't answer");
      else if (!p.name) notes.push("Name is private");
      if (p.member === false) notes.push("Not a member's profile");
      if (idKey_(p.id) !== idKey_(typed)) notes.push("Typed as " + typed);
      desk.sheet.appendRow([p.id, p.name, team.name, id, now_(), notes.join(". "), c.m.name, ""].map(asText_));
      listed.push(idKey_(p.id));
      added.push(p.id);
    });
    SpreadsheetApp.flush();
    return { added, skipped, missing: missingFor_(desk_("missing"), c.m, team).map((x) => ({ id: x.id, name: x.name, note: x.note, copied: x.copied })) };
  });
}

function removeMissing_(id, body) {
  return locked_(() => {
    const c = captain_(id);
    const team = myTeam_(c, body.team);
    const desk = desk_("missing");
    const row = missingFor_(desk, c.m, team).filter((x) => idKey_(x.id) === idKey_(body.id))[0];
    if (row && row.copied) fail_(row.id + " has already been added to the registration list. Email events@wikitree.com to change it.", "copied");
    if (row) {
      desk.sheet.deleteRow(row.line);
      log_(id, "Took a missing member off the list", team.name, row.id, "");
      SpreadsheetApp.flush();
    }
    return { missing: missingFor_(desk_("missing"), c.m, team).map((x) => ({ id: x.id, name: x.name, note: x.note, copied: x.copied })) };
  });
}

/* ---------- hosts ---------- */

const canLead_ = (type) => /^(team|admin)$/i.test(String(type || ""));

/** Everyone on the Hosts tab, plus the WikiTree Team (who can always take any spot). Team members who aren't on the tab have
 *  no line there, so their time zone isn't saved. */
function hosts_() {
  const table = needTable_(SpreadsheetApp.openById(HOSTS_LIST_ID).getSheetByName("Hosts"), "WikiTree ID", "the Hosts tab");
  const list = table.rows.filter((r) => r.get("WikiTree ID")).map((r) => ({ id: r.get("WikiTree ID"), name: r.get("Name"), type: onTeam_(r.get("WikiTree ID")) ? "Team" : r.get("Type"), zone: r.get("Timezone"), line: r.line }));
  TEAM.filter((t) => !list.some((x) => idKey_(x.id) === idKey_(t))).forEach((t) => list.push({ id: t, name: "", type: "Team", zone: "", line: 0 }));
  return { table, list };
}

/** A team member's first name from WikiTree, for the sign-up cells. Kept for six hours. Their ID if WikiTree can't say. */
function firstName_(id) {
  const cache = CacheService.getScriptCache();
  const kept = cache.get("name:" + idKey_(id));
  if (kept) return kept;
  let name = "";
  try {
    const p = lookUp_([id])[id];
    name = p && p.name ? p.name.split(" ")[0] : "";
  } catch (error) { console.error(error); }
  if (name) cache.put("name:" + idKey_(id), name, SIGNED_IN_SECONDS);
  return name || id;
}

function host_(id) {
  const h = hosts_();
  const me = h.list.filter((x) => idKey_(x.id) === idKey_(id))[0];
  if (!me) fail_(id + " isn't on the hosts list. If you host livecasts, email events@wikitree.com and we'll add you.", "not-listed");
  if (!me.name) me.name = firstName_(me.id);
  return Object.assign(h, { me });
}

/** One name from a cell: "Tess (Tester-1)", "Tess", or either with * for someone who may be unavailable. */
function readPerson_(raw, list) {
  const star = /\*\s*$/.test(raw);
  const bare = raw.replace(/\*\s*$/, "").trim();
  const m = bare.match(/^(.*?)\s*\(([^()\s]+-\d+)\)$/);
  const same = m ? list.filter((h) => idKey_(h.id) === idKey_(m[2])) : list.filter((h) => nameKey_(h.name) === nameKey_(bare));
  const h = same.length === 1 ? same[0] : null; // two Amys: the sheet has to say which
  return { raw: raw.trim(), name: m ? m[1] : bare, id: h ? h.id : m ? m[2] : "", admin: Boolean(h && canLead_(h.type)), star };
}
const readCell_ = (text, list) => String(text || "").split(/[,;\n]/).map((s) => s.trim()).filter(Boolean).map((s) => readPerson_(s, list));

const ROLES = { lead: "Lead host", cohosts: "Co-hosts", backup: "Backup" };

/** This marathon's 19 livecasts, every four hours from 8 AM ET. Adds their rows the first time. Call it inside locked_. */
function casts_(m, list, readOnly) {
  let table = desk_("casts");
  const ours = (t) => t.rows.filter((r) => r.get("Marathon") === m.name);
  if (!ours(table).length) {
    if (readOnly) return null;
    for (let i = 0; i < LIVECASTS; i++) {
      const at = new Date(m.startMs + i * 4 * HOUR_MS);
      table.sheet.appendRow([m.name, i + 1, Utilities.formatDate(at, DESK_TZ, "EEE d MMM, h a"), Utilities.formatDate(at, "UTC", "EEE d MMM, HH:mm"), "", "", "", ""].map(asText_));
    }
    SpreadsheetApp.flush();
    table = desk_("casts");
  }
  return {
    table,
    list: ours(table).map((r) => {
      const n = Number(r.get("#"));
      const out = { n, ms: m.startMs + (n - 1) * 4 * HOUR_MS, line: r.line, cells: {} };
      Object.keys(ROLES).forEach((k) => { out.cells[k] = r.get(ROLES[k]); out[k] = readCell_(r.get(ROLES[k]), list); });
      return out;
    }).filter((c) => c.n >= 1 && c.n <= LIVECASTS).sort((a, b) => a.n - b.n),
  };
}

const person_ = (p) => ({ id: p.id, name: p.name, admin: p.admin, star: p.star });
const publicCasts_ = (casts) => casts.map((c) => ({ n: c.n, ms: c.ms, lead: c.lead.map(person_), cohosts: c.cohosts.map(person_), backup: c.backup.map(person_) }));

function hostPage_(id) {
  const h = host_(id);
  const m = marathon_(SpreadsheetApp.openById(CAPTAINS_SHEET_ID));
  const casts = casts_(m, h.list, true) || locked_(() => casts_(m, h.list));
  const sent = desk_("headshots").rows.filter((r) => idKey_(r.get("WikiTree ID")) === idKey_(id)).pop();
  // Only the WikiTree Team gets the list of hosts, to see who hasn't signed up. Names and WikiTree IDs, never addresses.
  const hosts = onTeam_(id) ? h.list.filter((x) => x.line).map((x) => ({ id: x.id, name: x.name, admin: canLead_(x.type) })) : undefined;
  return { hosts, id: h.me.id, name: h.me.name, canLead: canLead_(h.me.type), zone: h.me.zone, listed: h.me.line > 0, marathon: publicMarathon_(m), casts: publicCasts_(casts.list), headshotLink: sent ? sent.get("Link") : "" };
}

function saveZone_(id, body) {
  const zone = String(body.zone || "");
  let real = /^[A-Za-z0-9_+\-\/]{3,60}$/.test(zone);
  if (real) try { new Intl.DateTimeFormat("en-US", { timeZone: zone }); } catch (e) { real = false; }
  if (!real) fail_("Pick a time zone from the list.", "invalid");
  return locked_(() => {
    const h = host_(id);
    if (!h.me.line) fail_("Your time zone can't be saved because you aren't on the WikiTree Hosts sheet. Times still show in the zone you pick.", "not-listed");
    if (h.me.zone !== zone) setCell_(h.table, h.me.line, "Timezone", zone);
    return { zone };
  });
}

/** Sign up for a spot (on: true) or give it up (on: false). */
function signUp_(id, body) {
  const role = String(body.role || "");
  if (!Object.prototype.hasOwnProperty.call(ROLES, role)) fail_("Pick a spot.", "invalid");
  return locked_(() => {
    const h = host_(id);
    const m = marathon_(SpreadsheetApp.openById(CAPTAINS_SHEET_ID));
    const casts = casts_(m, h.list);
    const cast = casts.list.filter((c) => c.n === Number(body.n))[0];
    if (!cast) fail_("That livecast wasn't found. Reload the page.", "invalid");
    const isMe = (p) => idKey_(p.id) === idKey_(h.me.id);
    const there = cast[role].some(isMe);
    if (Boolean(body.on) !== there) {
      if (cast.ms <= Date.now()) fail_("That livecast has already started.", "past");
      let parts = cast[role];
      if (body.on) {
        if (role !== "cohosts" && !canLead_(h.me.type)) fail_("Lead host and backup are for admin hosts. You can sign up as a co-host.", "not-allowed");
        if (role !== "cohosts" && cast[role].length) fail_(cast[role][0].name + " already has that spot.", "taken");
        if (role === "lead" ? cast.cohosts.concat(cast.backup).some(isMe) : cast.lead.some(isMe)) fail_("You already have another spot in this livecast. Give that one up first.", "double");
        parts = parts.concat([{ raw: h.me.name + " (" + h.me.id + ")" }]);
      } else parts = parts.filter((p) => !isMe(p));
      setCell_(casts.table, cast.line, ROLES[role], parts.map((p) => p.raw).join(", "));
      log_(id, (body.on ? "Signed up: " : "Gave up: ") + ROLES[role].toLowerCase(), m.name + " livecast " + cast.n, cast.cells[role], parts.map((p) => p.raw).join(", "));
      SpreadsheetApp.flush();
    }
    return { casts: publicCasts_(casts_(m, h.list).list) };
  });
}

/** The host's own headshot, from the headshots folder: a picture named with their WikiTree ID, such as Tester-1.jpg. */
function headshot_(id) {
  const me = host_(id).me;
  const folder = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty("HEADSHOTS_ID"));
  for (const end of [".jpg", ".png", ".jpeg"]) {
    const files = folder.getFilesByName(me.id + end);
    if (!files.hasNext()) continue;
    const file = files.next();
    if (file.getSize() > 3000000) continue;
    const blob = file.getBlob();
    if (/^image\/(png|jpeg)$/.test(blob.getContentType())) return { picture: "data:" + blob.getContentType() + ";base64," + Utilities.base64Encode(blob.getBytes()) };
  }
  return { picture: "" };
}

function saveHeadshot_(id, body) {
  const link = String(body.link || "").trim();
  if (!/^https:\/\/[^\s"'<>\\]{4,490}$/.test(link)) fail_("Use a link that starts with https://", "invalid");
  return locked_(() => {
    const me = host_(id).me;
    desk_("headshots").sheet.appendRow([me.id, me.name, link, now_(), ""].map(asText_));
    return { headshotLink: link };
  });
}
