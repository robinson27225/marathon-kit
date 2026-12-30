// Marathon Kit: the marathon emails. Version 2 (15 December 2026): the captains' lists link to the Marathon Captains page.
//
// One script for all three trackers (Connect-a-Thon, Clean-a-Thon, Source-a-Thon). It replaces the Source-a-Thon's
// "Captain mail merge" and "participant email" scripts. Its menu, Marathon Emails, sends three emails, one per team:
//   Captains' draft list   (the Monday before): to the team's captains, with the team so far.
//   Captains' final list   (Thursday): to the team's captains, with the final team, bibs, and division.
//   Everyone's email       (Thursday): to the captains, with everyone else on the team in Bcc.
// Everything comes from the tracker: the marathon, its dates, and its posts from the This marathon tab; the people from
// the participants tab; the captains from the Captains tab; and each team's division and links from the Teams tab.
// Nothing in this file needs editing before a marathon.
//
// Safe by design:
//   "Send a test to me" sends one team's email to you only, and says what a real send would do.
//   "Send to all" asks first, with the numbers. It won't send once the marathon has started.
//   It remembers which teams each email went to, so if it stops partway, choosing it again sends only the rest.
//   It won't send an email that still has a [BRACKET] in it.
//
// To install (once per tracker): open the tracker, choose Extensions > Apps Script, add a file (+ > Script) named
// marathon-emails, paste all of this in, and save. Put send-to-hosts in the same project: its onOpen adds this menu too.
// Remove the old Captain mail merge and participant email files. Reload the tracker. The first time you use the menu,
// Google asks you to allow the script; choose your WikiTree account. The emails go from the events@wikitree.com alias,
// which must be a "Send mail as" address on that account.

const ME_FROM_ALIAS = "events@wikitree.com";
const ME_FROM_NAME = "WikiTree Events";
const ME_CAPTAINS_PAGE = "https://www.wikitree.com/wiki/Space:Marathon_Team_Captains";
const ME_CAPTAINS_DESK = "https://apps.wikitree.com/apps/robinson27225/marathon-kit/captains.html"; // where captains sign in
const ME_CALENDAR = "https://calendar.google.com/calendar?cid=NmliZzFvbmllN2QxcDVmZDFjanM0ajZucTBAZ3JvdXAuY2FsZW5kYXIuZ29vZ2xlLmNvbQ";
const ME_WIKI = "https://www.wikitree.com/wiki/";

const ME_EMAILS = {
  draft: { label: "Captains' draft list", subject: "Your draft team list for the {event}: {team}" },
  final: { label: "Captains' final list", subject: "Your final team list for the {event}: {team}" },
  everyone: { label: "Everyone's email", subject: "{event} starts tomorrow! (Team list and details)" },
};

/* ---------- menu ---------- */

function addMarathonEmailsMenu() {
  SpreadsheetApp.getUi()
    .createMenu("Marathon Emails")
    .addItem("Captains' draft list: send a test to me", "meDraftTest")
    .addItem("Captains' draft list: send to all captains", "meDraftSend")
    .addSeparator()
    .addItem("Captains' final list: send a test to me", "meFinalTest")
    .addItem("Captains' final list: send to all captains", "meFinalSend")
    .addSeparator()
    .addItem("Everyone's email: send a test to me", "meEveryoneTest")
    .addItem("Everyone's email: send to all teams", "meEveryoneSend")
    .addSeparator()
    .addItem("Send one team's email again...", "meSendOneAgain")
    .addItem("Forget which teams an email went to...", "meForget")
    .addToUi();
}

function meDraftTest() { meTest_("draft"); }
function meFinalTest() { meTest_("final"); }
function meEveryoneTest() { meTest_("everyone"); }
function meDraftSend() { meSendAll_("draft"); }
function meFinalSend() { meSendAll_("final"); }
function meEveryoneSend() { meSendAll_("everyone"); }

/* ---------- the runs ---------- */

function meTest_(which) {
  const ui = SpreadsheetApp.getUi();
  const ctx = meLoad_(SpreadsheetApp.getActive());
  if (ctx.problem) return ui.alert("Marathon Emails", ctx.problem, ui.ButtonSet.OK);
  const me = Session.getActiveUser().getEmail();
  if (!me) return ui.alert("Marathon Emails", "Google didn't say which account you're signed in with, so there's nowhere to send the test.", ui.ButtonSet.OK);
  const answer = ui.prompt("Marathon Emails", "Which team's " + ME_EMAILS[which].label.toLowerCase() + " should the test show? Leave it blank for the first team.", ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const plan = mePlan_(ctx, which);
  const want = answer.getResponseText().trim();
  const job = want ? plan.jobs.find((j) => j.team.toLowerCase() === want.toLowerCase()) : plan.jobs[0];
  if (!job) return ui.alert("Marathon Emails", want ? "No team called \"" + want + "\" has anyone to send to." : "No team has anyone to send to.", ui.ButtonSet.OK);
  GmailApp.sendEmail(me, "[TEST] " + job.subject, meText_(job.html), { htmlBody: job.html, from: ME_FROM_ALIAS, name: ME_FROM_NAME });
  ui.alert("Marathon Emails", "Sent the " + job.team + " email to " + me + ".\n\n" + meSummary_(plan), ui.ButtonSet.OK);
}

function meSendAll_(which) {
  const ui = SpreadsheetApp.getUi();
  const ctx = meLoad_(SpreadsheetApp.getActive());
  if (ctx.problem) return ui.alert("Marathon Emails", ctx.problem, ui.ButtonSet.OK);
  if (Date.now() >= ctx.dates.startMs) return ui.alert("Marathon Emails", ctx.name + " has already started, so this email is out of date. Nothing was sent.", ui.ButtonSet.OK);
  const plan = mePlan_(ctx, which);
  if (plan.blocked) return ui.alert("Marathon Emails", plan.blocked + " Nothing was sent.", ui.ButtonSet.OK);
  const key = meKey_(ctx, which);
  const done = meDone_(key);
  const todo = plan.jobs.filter((j) => done.indexOf(j.team) < 0);
  if (!todo.length) return ui.alert("Marathon Emails", "This email has already gone to every team. To send one again, use Send one team's email again.", ui.ButtonSet.OK);
  let text = "Send the " + ME_EMAILS[which].label.toLowerCase() + " for " + ctx.name + " to " + todo.length + " team" + (todo.length === 1 ? "" : "s") + ", from " + ME_FROM_ALIAS + "?";
  if (done.length) text += "\n\nAlready sent to " + done.length + " team" + (done.length === 1 ? "" : "s") + ", which won't get it again.";
  text += "\n\n" + meSummary_(plan);
  if (ui.alert("Marathon Emails", text, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  let sent = 0;
  todo.forEach((job) => {
    meSend_(job);
    done.push(job.team);
    PropertiesService.getDocumentProperties().setProperty(key, JSON.stringify(done));
    sent++;
    Utilities.sleep(1200); // gentle on the sending limit
  });
  ui.alert("Marathon Emails", "Sent to " + sent + " team" + (sent === 1 ? "" : "s") + ".", ui.ButtonSet.OK);
}

function meSendOneAgain() {
  const ui = SpreadsheetApp.getUi();
  const ctx = meLoad_(SpreadsheetApp.getActive());
  if (ctx.problem) return ui.alert("Marathon Emails", ctx.problem, ui.ButtonSet.OK);
  const which = mePickEmail_(ui);
  if (!which) return;
  const answer = ui.prompt("Marathon Emails", "Which team?", ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const plan = mePlan_(ctx, which);
  if (plan.blocked) return ui.alert("Marathon Emails", plan.blocked + " Nothing was sent.", ui.ButtonSet.OK);
  const want = answer.getResponseText().trim().toLowerCase();
  const job = plan.jobs.find((j) => j.team.toLowerCase() === want);
  if (!job) return ui.alert("Marathon Emails", "No team called \"" + answer.getResponseText().trim() + "\" has anyone to send to.", ui.ButtonSet.OK);
  const who = job.to.length + job.bcc.length;
  if (ui.alert("Marathon Emails", "Send the " + ME_EMAILS[which].label.toLowerCase() + " to " + job.team + " (" + who + " address" + (who === 1 ? "" : "es") + ")?", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  meSend_(job);
  const key = meKey_(ctx, which);
  const done = meDone_(key);
  if (done.indexOf(job.team) < 0) done.push(job.team);
  PropertiesService.getDocumentProperties().setProperty(key, JSON.stringify(done));
  ui.alert("Marathon Emails", "Sent to " + job.team + ".", ui.ButtonSet.OK);
}

function meForget() {
  const ui = SpreadsheetApp.getUi();
  const ctx = meLoad_(SpreadsheetApp.getActive());
  if (ctx.problem) return ui.alert("Marathon Emails", ctx.problem, ui.ButtonSet.OK);
  const which = mePickEmail_(ui);
  if (!which) return;
  const key = meKey_(ctx, which);
  const done = meDone_(key);
  if (ui.alert("Marathon Emails", "Forget that the " + ME_EMAILS[which].label.toLowerCase() + " went to " + done.length + " team" + (done.length === 1 ? "" : "s") + "? The next Send to all will send it to every team again.", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  PropertiesService.getDocumentProperties().deleteProperty(key);
}

function mePickEmail_(ui) {
  const answer = ui.prompt("Marathon Emails", "Which email? Type 1 for the captains' draft list, 2 for the captains' final list, or 3 for everyone's email.", ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return null;
  return { "1": "draft", "2": "final", "3": "everyone" }[answer.getResponseText().trim()] || null;
}

function meSend_(job) {
  const options = { htmlBody: job.html, from: ME_FROM_ALIAS, name: ME_FROM_NAME };
  if (job.bcc.length) options.bcc = job.bcc.join(",");
  GmailApp.sendEmail(job.to.length ? job.to.join(",") : ME_FROM_ALIAS, job.subject, meText_(job.html), options);
}

const meKey_ = (ctx, which) => "sent:" + ctx.name + ":" + which;
function meDone_(key) {
  try { return JSON.parse(PropertiesService.getDocumentProperties().getProperty(key) || "[]"); } catch (e) { return []; }
}
const meText_ = (html) => html.replace(/<br>/g, "\n").replace(/<\/(p|li|h2|tr)>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\n\s*\n+/g, "\n\n").trim();

/* ---------- reading the tracker ---------- */

function meLoad_(ss) {
  const setup = ss.getSheetByName("This marathon");
  if (!setup) return { problem: "This tracker has no This marathon tab." };
  const tz = ss.getSpreadsheetTimeZone();
  const settings = meSettings_(setup.getDataRange().getValues(), setup.getDataRange().getDisplayValues(), tz);
  const read = (name) => {
    const tab = ss.getSheetByName(name);
    return tab ? tab.getDataRange().getDisplayValues() : null;
  };
  return meContext_(settings, read);
}

/** The This marathon tab as label -> value. Dates become yyyy-mm-dd. */
function meSettings_(values, display, tz) {
  const out = {};
  values.forEach((row, r) => {
    const label = String(row[0] || "").trim();
    if (!label) return;
    const v = row[1];
    out[label] = v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd") : String(display[r][1] || "").trim();
  });
  return out;
}

/** Everything the emails need, or { problem }. `read(name)` gives a tab's display values, or null. */
function meContext_(s, read) {
  const name = s["Marathon"] || "";
  const kind = /connect/i.test(name) ? "connect" : /clean/i.test(name) ? "clean" : /source/i.test(name) ? "source" : "";
  if (!kind) return { problem: "B1 on the This marathon tab should name the marathon, such as Connect-a-Thon XIX." };
  const start = meIso_(s["Start date"]);
  if (!start) return { problem: "Put the marathon's first day in the Start date row of the This marathon tab, such as 15 January 2027." };
  const tabName = s["Participants tab"] || "";
  const people = tabName ? read(tabName) : null;
  if (!people) return { problem: "The This marathon tab names a participants tab (\"" + tabName + "\") that this tracker doesn't have." };
  const teamsTab = read("Teams");
  const captainsTab = read("Captains");
  if (!teamsTab || !captainsTab) return { problem: "This tracker needs a Teams tab and a Captains tab." };
  const waiting = [teamsTab, captainsTab].some((t) => t.length > 1 && /^No (captains|teams) yet/.test(String(t[1][0])));
  if (waiting) return { problem: "The Captains and Teams tabs are empty. Check the marathon name on the This marathon tab, and allow access to the captains sheet there (cell B6)." };
  const members = meRows_(people, { id: ["wikitreeid"], name: ["name"], team: ["team"], email: ["email"], bib: ["bib#", "bib"], bibImage: ["bibimage"] });
  if (members.problem) return { problem: "The " + tabName + " tab has " + members.problem };
  const captains = meRows_(captainsTab, { team: ["team"], name: ["captain"], id: ["wikitreeid"], email: ["email"] });
  if (captains.problem) return { problem: "The Captains tab has " + captains.problem + " If it says No captains yet, open the This marathon tab and allow access to the captains sheet." };
  const teams = meRows_(teamsTab, { team: ["team"], division: ["div"], page: ["spacepage"], discord: ["discordchannel"], chat: ["gg chat", "ggchat"] });
  if (teams.problem) return { problem: "The Teams tab has " + teams.problem };
  const teamInfo = {};
  teams.rows.forEach((t) => { if (t.team) teamInfo[t.team] = t; });
  return {
    kind, name, word: { connect: "Connect-a-Thon", clean: "Clean-a-Thon", source: "Source-a-Thon" }[kind],
    divisions: Number(s["Number of divisions"]) || 0,
    s, dates: meDates_(start), members: members.rows.filter((m) => m.team && (m.id || m.name)),
    captains: captains.rows.filter((c) => c.team && c.id), teamInfo,
  };
}

/** Rows of a tab as objects, found by the headings in its first five rows. A heading is lowercased with only a-z and # kept. */
function meRows_(values, kinds) {
  const key = (h) => String(h).toLowerCase().replace(/[^a-z# ]/g, "").replace(/ /g, "");
  for (let r = 0; r < Math.min(5, values.length); r++) {
    const col = {};
    values[r].forEach((h, c) => {
      const k = key(h);
      for (const kind in kinds) if (col[kind] === undefined && kinds[kind].map((x) => x.replace(/ /g, "")).indexOf(k) >= 0) col[kind] = c;
    });
    if (col.team !== undefined && (col.id !== undefined || kinds.id === undefined)) {
      const rows = values.slice(r + 1).map((row) => {
        const o = {};
        for (const kind in kinds) o[kind] = col[kind] === undefined ? "" : String(row[col[kind]] || "").trim();
        return o;
      });
      return { rows };
    }
  }
  return { problem: "no headings for " + Object.keys(kinds).slice(0, 3).join(", ") + " in its first five rows." };
}

/** Which teams get which email, from whom to whom. */
function mePlan_(ctx, which) {
  const byTeam = {};
  ctx.members.forEach((m) => { (byTeam[m.team] = byTeam[m.team] || []).push(m); });
  const capsByTeam = {};
  ctx.captains.forEach((c) => { (capsByTeam[c.team] = capsByTeam[c.team] || []).push(c); });
  const notes = [];
  const jobs = [];
  let blocked = "";
  let noEmail = 0;
  Object.keys(byTeam).sort().forEach((team) => {
    const caps = capsByTeam[team] || [];
    const capIds = caps.map((c) => c.id);
    const members = byTeam[team].slice().sort((a, b) => (capIds.indexOf(a.id) >= 0 ? 0 : 1) - (capIds.indexOf(b.id) >= 0 ? 0 : 1) || a.name.localeCompare(b.name));
    members.forEach((m) => { m.captain = capIds.indexOf(m.id) >= 0; });
    const capEmails = meUnique_(caps.map((c) => c.email).concat(members.filter((m) => m.captain).map((m) => m.email)).filter(meValidEmail_));
    const info = ctx.teamInfo[team] || {};
    const firstNames = caps.map((c) => String(c.name).split(/\s+/)[0]).filter(String);
    if (which === "everyone") {
      const rest = meUnique_(members.map((m) => m.email).filter(meValidEmail_)).filter((e) => capEmails.indexOf(e) < 0);
      noEmail += members.filter((m) => !meValidEmail_(m.email)).length;
      if (!capEmails.length && !rest.length) return notes.push(team + ": no email addresses, so it's left out");
      if (!capEmails.length) notes.push(team + ": no captain, so the whole team is in Bcc");
      jobs.push({ team, to: capEmails, bcc: rest, subject: meSubject_(ctx, which, team), html: meEveryoneHtml_(ctx, team, info, members) });
    } else {
      if (!capEmails.length) return notes.push(team + ": no captain with an email address, so it's left out");
      jobs.push({ team, to: capEmails, bcc: [], subject: meSubject_(ctx, which, team), html: meCaptainHtml_(ctx, which, team, info.division || "", firstNames, members) });
    }
  });
  Object.keys(capsByTeam).filter((t) => !byTeam[t]).sort().forEach((t) => notes.push(t + ": has a captain but nobody signed up, so it's left out"));
  if (noEmail) notes.push(noEmail + " " + (noEmail === 1 ? "person has" : "people have") + " no email address yet (not badged?), so they won't get it");
  const bracket = jobs.map((j) => (j.html.match(/\[[A-Z][A-Z ,.'-]+\]/) || [""])[0]).find(String);
  if (bracket) blocked = "The email still has " + bracket + " in it, waiting to be written.";
  if (which === "everyone") {
    const missing = ["Question post", "Zoom hangouts post", "Selfie post", "Guess the total post", "Spread the word post"].filter((k) => !ctx.s[k]);
    if (missing.length) notes.push("left out because the This marathon tab has no " + missing.join(", ").toLowerCase());
  }
  return { jobs, notes, blocked };
}

function meSummary_(plan) {
  const people = plan.jobs.reduce((n, j) => n + j.to.length + j.bcc.length, 0);
  let text = "A real send goes to " + plan.jobs.length + " team" + (plan.jobs.length === 1 ? "" : "s") + " (" + people + " address" + (people === 1 ? "" : "es") + ").";
  if (plan.blocked) text += "\n\n" + plan.blocked;
  if (plan.notes.length) text += "\n\nCheck these:\n" + plan.notes.join("\n");
  return text;
}

const meSubject_ = (ctx, which, team) => ME_EMAILS[which].subject.replace("{event}", ctx.name).replace("{team}", team);
const meUnique_ = (list) => list.filter((x, i) => list.indexOf(x) === i);
const meValidEmail_ = (e) => !!e && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e).trim());

/* ---------- dates ---------- */

const ME_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ME_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "15 January 2027", "2027-01-15", or "January 15, 2027" -> "2027-01-15". */
function meIso_(text) {
  const t = String(text || "").trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return t;
  const month = (w) => ME_MONTHS.findIndex((x) => x.toLowerCase().startsWith(String(w).toLowerCase().slice(0, 3))) + 1;
  m = t.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/) || null;
  if (m && month(m[2])) return m[3] + "-" + String(month(m[2])).padStart(2, "0") + "-" + m[1].padStart(2, "0");
  m = t.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && month(m[1])) return m[3] + "-" + String(month(m[1])).padStart(2, "0") + "-" + m[2].padStart(2, "0");
  return "";
}

function meAddDays_(iso, n) {
  const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n));
  return d.toISOString().slice(0, 10);
}

/** "Friday, 15 January" */
function meDayText_(iso) {
  const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)));
  return ME_DAYS[d.getUTCDay()] + ", " + d.getUTCDate() + " " + ME_MONTHS[d.getUTCMonth()];
}

/** The moment it is `hour` o'clock in New York on that day. */
function meEtMs_(iso, hour) {
  const nyHour = (ms) => Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }).format(new Date(ms)));
  for (const offset of [5, 4]) {
    const ms = Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), hour + offset);
    if (nyHour(ms) === hour) return ms;
  }
  return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), hour + 5);
}

function meDates_(start) {
  const end = meAddDays_(start, 3);
  const startMs = meEtMs_(start, 8);
  const endMs = meEtMs_(end, 8);
  const utc = (ms) => String(new Date(ms).getUTCHours()).padStart(2, "0") + ":00 UTC";
  return {
    start, end, startMs, endMs, year: start.slice(0, 4),
    startText: "8 AM ET " + meDayText_(start) + " (" + utc(startMs) + ")",
    endText: "8 AM ET " + meDayText_(end) + " (" + utc(endMs) + ")",
    closeText: meDayText_(meAddDays_(start, -2)) + ", at midnight ET",
  };
}

/* ---------- the emails ---------- */

const ME_F = "font-family:Calibri,Candara,Segoe,Optima,Arial,sans-serif;";
const ME_P = 'style="' + ME_F + 'font-size:15px;line-height:1.5;color:#222;margin:0 0 12px;"';
const ME_LI = 'style="' + ME_F + 'font-size:15px;line-height:1.5;color:#222;margin:0 0 6px;"';
const ME_H2 = 'style="' + ME_F + 'font-size:18px;color:#25422D;margin:24px 0 8px;"';
const ME_TH = 'style="' + ME_F + 'font-size:14px;color:#fff;text-align:left;padding:8px;"';
const ME_TD = 'style="' + ME_F + 'font-size:14px;padding:8px;border-bottom:1px solid #ddd;vertical-align:middle;"';

const meEsc_ = (s) => String(s === null || s === undefined ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const meA_ = (url, text) => (url ? '<a href="' + meEsc_(url) + '">' + (text || meEsc_(url)) + "</a>" : text || "");
const meP_ = (html) => "<p " + ME_P + ">" + html + "</p>";
const meLi_ = (html) => "<li " + ME_LI + ">" + html + "</li>";
const meH2_ = (text) => "<h2 " + ME_H2 + ">" + text + "</h2>";
const meUl_ = (items) => '<ul style="margin:0 0 12px;padding-left:22px;">' + items.filter(String).join("") + "</ul>";
const meOl_ = (items) => '<ol style="margin:0 0 12px;padding-left:22px;">' + items.join("") + "</ol>";

/** A G2G post number or link, a Space page name, or a link, made into a full address. */
function meUrl_(v) {
  const t = String(v || "").trim();
  if (!t) return "";
  if (/^https?:\/\//.test(t)) return t;
  if (/^\d+$/.test(t)) return "https://www.wikitree.com/g2g/" + t;
  return ME_WIKI + t.replace(/ /g, "_");
}

function meBibUrl_(m) {
  if (m.bibImage) return m.bibImage;
  const n = String(m.bib).replace(/\D/g, "");
  return n ? "https://www.wikitree.com/images/source-a-thon/bibs/" + n.padStart(3, "0") + ".png" : "";
}

function meCaptainHtml_(ctx, which, team, division, firstNames, members) {
  const draft = which === "draft";
  const showBib = !draft && ctx.kind === "source";
  const showEmail = members.some((m) => meValidEmail_(m.email));
  let rows = "";
  members.forEach((m) => {
    rows += "<tr>" +
      "<td " + ME_TD + ">" + meA_(ME_WIKI + encodeURIComponent(m.id), meEsc_(m.id)) + "</td>" +
      "<td " + ME_TD + ">" + meEsc_(m.name) + (m.captain ? " <strong>(Captain)</strong>" : "") + "</td>" +
      (showEmail ? "<td " + ME_TD + ">" + meEsc_(m.email) + "</td>" : "") +
      (showBib ? "<td " + ME_TD + ">" + meEsc_(m.bib) + "</td>" : "") +
      "</tr>";
  });
  const table = '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:0 0 16px;">' +
    '<tr style="background:#25422D;"><th ' + ME_TH + ">WikiTree ID</th><th " + ME_TH + ">Name</th>" +
    (showEmail ? "<th " + ME_TH + ">Email</th>" : "") + (showBib ? "<th " + ME_TH + ">Bib #</th>" : "") + "</tr>" + rows + "</table>";
  const hello = meP_("Hello, " + meEsc_(firstNames.join(" and ") || "Captain") + "!");
  const signed = meP_("Thank you,<br>" + meEsc_(ctx.s["Signed by"] || "Azure"));
  if (draft) {
    return '<div style="max-width:640px;">' + hello +
      meP_("Thank you for all that you do to motivate your marathon team, and improve WikiTree!") +
      meP_("<strong>REMINDER:</strong> Registration doesn't close until " + meEsc_(ctx.dates.closeText) + ". If anyone signs up for your team after this email, I'll get them before I close the post. This is just a check-in :)") +
      meP_("Here is your current roster for <strong>" + meEsc_(team) + "</strong>:") + table +
      meP_("This isn't the final list; I'll send that after registration closes. It's enough to get your first email off to your team, though.") +
      meP_("You can check your team list any time on the " + meA_(ME_CAPTAINS_DESK, "Marathon Captains page") + ". Sign in with your WikiTree account to copy your team's email addresses for Bcc, copy a table for your team page, or update your logo and G2G chat. New sign-ups are added in batches, so recent ones may take a little while to show.") +
      meP_("If you see people that you haven't logged, they may have chosen a team late, or had a team chosen for them.") +
      meP_("If you'd like a starting point for your team emails, there are sample messages on " + meA_(ME_CAPTAINS_PAGE, "Marathon Team Captains") + ".") +
      meP_("If you have any questions about the list, please let me know.") + signed + "</div>";
  }
  const divs = ctx.divisions > 1 ? "each of the " + (["", "", "two", "three", "four", "five"][ctx.divisions] || ctx.divisions) + " divisions" : "each division";
  return '<div style="max-width:640px;">' + hello +
    meP_("Thanks for your excellent communication in alerting us to any team corrections you needed as registrations rolled in. Hopefully we have all the wrinkles ironed out.") +
    meP_("Here is our final list of WikiTreers registered for <strong>" + meEsc_(team) + "</strong>.") + table +
    meP_("This list is also on the " + meA_(ME_CAPTAINS_DESK, "Marathon Captains page") + ", where you can copy your team's email addresses for Bcc and a table for your team page. <strong>Is someone missing?</strong> Sign in there with your WikiTree account and send us their WikiTree ID in the <strong>Someone missing?</strong> box. For anything else that isn't right, please reply to this email.") +
    (division ? meP_("Your team is in <strong>Division " + meEsc_(division) + "</strong>, based on the number of team members. The top team in " + divs + " earns a winner badge, so you're competing against teams your own size.") : "") +
    meP_("Everyone on your team will get an email from me the day before the marathon with " + (ctx.kind === "source" ? "their race bib and " : "") + "all the event details, so you don't need to pass any of that along.") +
    meP_("If you have any other questions or concerns, feel free to let me know.") + signed + "</div>";
}

/** What differs between the marathons in everyone's email. */
function meKindText_(ctx) {
  const sources = meA_(ME_WIKI + "Help:Sources", "Sources help page");
  if (ctx.kind === "source") {
    return {
      doing: "sourcing", selfie: "Share a sourcing selfie", joinTitle: "Join In Beyond the Sourcing",
      hashtag: "#SourceAThon",
      closing: "Keep Calm and Source On at WikiTree this weekend!",
      howTo: meH2_("How to Take Part") + meOl_([
        meLi_("Choose an unsourced profile."),
        meLi_("Add a good source. See our " + sources + " for what counts."),
        meLi_("Remove the Unsourced template or the Unsourced Profiles category, if either is there."),
        meLi_("Click the <strong>" + meA_(ME_WIKI + "Help:Challenge_Tracker", "Challenge Tracker") + "</strong> button at the top of the profile and choose <strong>Source-a-Thon</strong>."),
      ]) +
        meP_("Then move on to the next profile! Step 4 is the one people forget, and it's what gets your work counted.") +
        meP_("Searched and came up empty? Add a " + meA_(ME_WIKI + "Help:Research_Notes", "Research Note") + " saying where you looked. It doesn't score, but it saves the next researcher from repeating your work.") +
        meH2_("Where to Find Profiles") + meUl_([
          meLi_("The " + meA_(ME_WIKI + "Category:Unsourced_Profiles", "Unsourced Profiles") + " category and its subcategories"),
          meLi_("The Data Doctors " + meA_(ME_WIKI + "Space:DBE_Unsourced", "Unsourced lists")),
          meLi_("A " + meA_(ME_WIKI + "Help:WikiTree_Plus", "WikiTree Plus") + " query for " + meA_("https://plus.wikitree.com/default.htm?report=srch1&Query=biocheckunsourced+orphan&MaxProfiles=500&Format=", "<code>biocheckunsourced orphan</code>") + ", which finds unsourced profiles that nobody is managing"),
        ]) +
        meP_("Most teams also have tables on their team page with profiles that need sources. Click the numbers to get a list. If you work from the table, let your teammates know which part you're on so nobody doubles up."),
      prizes: (ctx.s["Prize total"] ? meP_("We have <strong>" + meEsc_(ctx.s["Prize total"]) + " in door prizes</strong> to give away, thanks to the generosity of WikiTreers.") : ""),
      after: meP_("You don't pick a prize at that moment. After the marathon, Host14 emails every winner the prize list, and you reply with your top five choices."),
      bibs: meH2_("Race Bibs and Profile Stickers") +
        meP_("Your race bib is optional. You only need it if you'd like to add a participation sticker to your profile after the race, or share it on social media.") +
        meP_("The " + meA_(ME_WIKI + "Space:Source-a-Thon_Race_Bibs", "Source-a-Thon Race Bibs") + " page has the directions, along with a table you can filter. Type your WikiTree ID into the filter and it gives you the sticker code to copy. If the filename in your code comes up blank, your bib image hasn't been uploaded yet. Upload it to the " + meA_(ME_WIKI + "Space:Source-a-Thon_Sandbox", "Source-a-Thon Sandbox") + " page, then add the filename to your code."),
    };
  }
  if (ctx.kind === "connect") {
    return {
      doing: "adding profiles", selfie: "Share a selfie", joinTitle: "More Ways to Join In",
      hashtag: "#ConnectAThon",
      closing: "Happy connecting!",
      howTo: meH2_("How to Take Part") +
        meP_("Our goal is to add the relatives who are missing from WikiTree, like missing pieces of a puzzle. Every person we add brings our single family tree a little closer together.") +
        meOl_([
          meLi_("Find a profile with a missing relative: a parent, spouse, child, or sibling."),
          meLi_("Add that relative as a new profile, connected to the first one."),
          meLi_("Give the new profile at least one reliable source. See our " + sources + " for what counts."),
        ]) +
        meP_("Then move on to the next one! Your points are counted automatically, so there's no Challenge Tracker to click.") +
        meH2_("What Counts") + meUl_([
          meLi_("Each new profile you create counts as one point."),
          meLi_("It has to be connected to at least one other profile. It doesn't have to be on the Big Tree yet."),
          meLi_("Profiles for living people don't count."),
          meLi_("Only new profiles count. Joining two profiles that are already on WikiTree doesn't."),
        ]) +
        (ctx.s["Scoreboard"] ? meP_("During the marathon, the " + meA_(meUrl_(ctx.s["Scoreboard"]), "scoreboard") + " shows everyone's score and each team's, updated every five minutes.") : "") +
        meH2_("Where to Start") +
        meP_("You can start anywhere. Many people use the Connect-a-Thon to grow their CC7 (everyone within seven degrees of them), or to add family to the people on their Watchlist. Your team may have ideas too: some teams work together on groups of profiles. There are more ideas on the " + meA_(ME_WIKI + "Help:Connect-a-Thon#Ideas_for_where_to_start", "Connect-a-Thon help page") + ".") +
        meP_("The " + meA_(ME_WIKI + "Space:WikiTree_Sourcer", "WikiTree Sourcer") + " makes it much quicker to add well-sourced profiles."),
      prizes: "",
      after: meP_("Prizes are " + ctx.dates.year + " Connect-a-Thon items, such as a t-shirt, mug, notebook, or mousepad. After the marathon, we'll email each winner about their prize."),
      bibs: "",
    };
  }
  return {
    doing: "taking part", selfie: "Share a selfie", joinTitle: "More Ways to Join In",
    hashtag: "#CleanAThon",
    closing: "Happy cleaning!",
    howTo: meH2_("How to Take Part") + meP_("[HOW TO TAKE PART IN THE CLEAN-A-THON]") + meH2_("Where to Start") + meP_("[WHERE TO FIND PROFILES TO CLEAN]"),
    prizes: "",
    after: meP_("After the marathon, we'll email each winner about their prize."),
    bibs: "",
  };
}

function meEveryoneHtml_(ctx, team, info, members) {
  const k = meKindText_(ctx);
  const s = ctx.s;
  const bibs = ctx.kind === "source";
  let rows = "";
  members.forEach((m) => {
    const url = bibs ? meBibUrl_(m) : "";
    rows += "<tr>" +
      "<td " + ME_TD + ">" + meA_(ME_WIKI + encodeURIComponent(m.id), meEsc_(m.id)) + "</td>" +
      "<td " + ME_TD + ">" + meEsc_(m.name) + (m.captain ? " <strong>(Captain)</strong>" : "") + "</td>" +
      (bibs ? "<td " + ME_TD + ">" + meEsc_(m.bib) + "</td>" +
        '<td style="padding:8px;border-bottom:1px solid #ddd;vertical-align:middle;">' + (url ? '<img src="' + meEsc_(url) + '" width="150" alt="Race bib ' + meEsc_(m.bib) + '" style="display:block;">' : "") + "</td>" : "") +
      "</tr>";
  });
  const table = '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:0 0 16px;">' +
    '<tr style="background:#25422D;"><th ' + ME_TH + ">WikiTree ID</th><th " + ME_TH + ">Name</th>" +
    (bibs ? "<th " + ME_TH + ">Bib #</th><th " + ME_TH + ">Race Bib</th>" : "") + "</tr>" + rows + "</table>";
  const divs = ctx.divisions > 1 ? "each of the " + (["", "", "two", "three", "four", "five"][ctx.divisions] || ctx.divisions) + " divisions" : "each division";
  const zoom = s["Zoom hangouts post"] ? " " + meA_(meUrl_(s["Zoom hangouts post"]), "Details here") : "";

  return '<div style="max-width:640px;">' +
    meP_("Thanks for joining us for " + meEsc_(ctx.name) + "!") +
    meP_("The marathon runs from <strong>" + meEsc_(ctx.dates.startText) + "</strong> until <strong>" + meEsc_(ctx.dates.endText) + "</strong>.") +
    meP_("Your team details" + (bibs ? ", teammates, and everyone's race bib are" : " and teammates are") + " at the bottom of this email.") +
    k.howTo +
    meH2_("Livecasts, Hangouts, and Prizes") + k.prizes +
    meUl_([
      meLi_("<strong>YouTube livecasts</strong> every four hours, all weekend. " + meA_(ME_WIKI + "Help:Challenge_Hangouts", "Schedule here")),
      meLi_("<strong>Zoom hangouts</strong> at 1 PM and 9 PM ET on Friday, Saturday, and Sunday, where you can work alongside other WikiTreers, on camera or off." + zoom),
      meLi_(meA_(ME_CALENDAR, "Subscribe to the Google Calendar") + " for reminders"),
    ]) +
    meP_("<strong>Prize winners are drawn at random</strong> from everyone who has been " + k.doing + " in the four hours before each livecast. You don't have to be watching to win, and there's nothing to claim. Keep an eye on the livecasts, and give your teammates a nudge if you spot their name.") +
    k.after + k.bibs +
    (s["Selfie post"] || s["Guess the total post"] || s["Spread the word post"] ? meH2_(k.joinTitle) + meUl_([
      s["Selfie post"] ? meLi_(meA_(meUrl_(s["Selfie post"]), k.selfie) + " so we can see everyone at work") : "",
      s["Guess the total post"] ? meLi_(meA_(meUrl_(s["Guess the total post"]), "Guess the final total") + " and win the Golden Abacus Award sticker. Guesses close at the noon ET livecast on Sunday") : "",
      s["Spread the word post"] ? meLi_(meA_(meUrl_(s["Spread the word post"]), "Help spread the word about WikiTree") + ". Tag WikiTree's official account and use " + k.hashtag) : "",
    ]) : "") +
    meH2_("Questions?") +
    meP_("Ask in your team's " + meA_(ME_WIKI + "Help:Discord", "Discord") + " channel, your team's G2G chat post if it has one, or the #general-thon-chat channel on the WikiTree Discord server.") +
    (s["Question post"] ? meP_("You can also post on the " + meA_(meUrl_(s["Question post"]), "official " + meEsc_(ctx.word) + " question post") + ", which will have helpful links and announcements throughout the weekend.") : "") +
    (s["How To video"] ? meP_("New to this, or want a refresher? Azure and Host14 walked through the whole thing in a " + meA_(meUrl_(s["How To video"]), "WikiTree How To livecast") + ".") : "") +
    meH2_("Your Team: " + meEsc_(team)) +
    meUl_([
      info.division ? meLi_("<strong>Division:</strong> " + meEsc_(info.division)) : "",
      info.page ? meLi_("<strong>Team page:</strong> " + meA_(meUrl_(info.page))) : "",
      info.discord ? meLi_("<strong>Discord channel:</strong> " + meA_(meUrl_(info.discord))) : "",
      info.chat ? meLi_("<strong>G2G chat post:</strong> " + meA_(meUrl_(info.chat))) : "",
    ]) +
    (info.division ? meP_("Your division matters for the winner badge. The top team in " + divs + " earns one, so a smaller team competes against teams its own size.") : "") +
    table + meP_(k.closing) + "</div>";
}
