// Marathon Kit: send the lists to the hosts' sheet. Version 3 (12 December 2026).
//
// Goes in each marathon tracker (Connect-a-Thon, Clean-a-Thon, Source-a-Thon). It adds a "Marathon Kit" menu with one item,
// "Send lists to the hosts' sheet". That copies WikiTree ID, name, team, and bib from the participants tab, and WikiTree ID,
// name, and team from the Captains tab, into Marathon Teams with Divisions. It never copies a column whose heading has
// "mail" in it. It runs only when you choose it from the menu, and it asks first.
// The participants tab is the one named on the This marathon tab (B2). The number of divisions there (B3) is copied to the
// hosts' sheet too, so both sheets split the teams the same way.
//
// To install (once per tracker): open the tracker, choose Extensions > Apps Script, add a file (+ > Script) named
// send-to-hosts, paste all of this in, and save. Reload the tracker. The first time you use the menu, Google asks you to
// allow the script; choose your WikiTree account.
// If the tracker already has a function called onOpen (another script's menu), don't paste the onOpen below. Instead add
// these lines inside the existing onOpen:   addMarathonKitMenu(); addMarathonEmailsMenu();

const HOSTS_SHEET_ID = "YOUR_MARATHON_TEAMS_WITH_DIVISIONS_SHEET_ID"; // Marathon Teams with Divisions

function onOpen() {
  addMarathonKitMenu();
  if (typeof addMarathonEmailsMenu === "function") addMarathonEmailsMenu(); // from marathon-emails, in the same project
}

function addMarathonKitMenu() {
  SpreadsheetApp.getUi().createMenu("Marathon Kit").addItem("Send lists to the hosts' sheet", "sendToHosts").addToUi();
}

function sendToHosts() {
  const ui = SpreadsheetApp.getUi();
  const tracker = SpreadsheetApp.getActive();
  const sheets = tracker.getSheets();
  const info = sheets.map((s) => ({ name: s.getName(), hidden: s.isSheetHidden() }));
  const setup = tracker.getSheetByName("This marathon");
  const named = setup ? String(setup.getRange("B2").getDisplayValue()).trim() : "";
  const divisions = setup ? Number(setup.getRange("B3").getValue()) : 0;
  const tabName = pickParticipantsTab_(info, tracker.getActiveSheet().getName(), named);
  if (!tabName) {
    ui.alert("Marathon Kit", "This tracker has no tab with \"Participants\" in its name, and the This marathon tab doesn't name one.", ui.ButtonSet.OK);
    return;
  }
  const people = readPeople_(tracker.getSheetByName(tabName).getDataRange().getDisplayValues(), true);
  if (people.problem) {
    ui.alert("Marathon Kit", "The " + tabName + " tab: " + people.problem, ui.ButtonSet.OK);
    return;
  }
  const capTab = tracker.getSheetByName("Captains");
  const captains = capTab ? readPeople_(capTab.getDataRange().getDisplayValues(), false) : { rows: [], skipped: [], problem: "there is no Captains tab." };

  const lines = [people.rows.length + " people from the " + tabName + " tab"];
  lines.push(captains.problem ? "no captains (" + captains.problem + ")" : captains.rows.length + " captains from the Captains tab");
  const skipped = people.skipped.concat(captains.skipped);
  let text = "Send " + lines.join(" and ") + " to the hosts' sheet? This replaces the lists there. No email addresses are sent.";
  if (skipped.length) text += "\n\nLeft out, because the WikiTree ID doesn't look right: " + skipped.slice(0, 10).join(", ") + (skipped.length > 10 ? ", and " + (skipped.length - 10) + " more" : "") + ".";
  if (divisions > 0) text += "\n\nThe hosts' sheet will split the teams into " + divisions + " divisions, as on the This marathon tab.";
  if (!named && tracker.getActiveSheet().getName() !== tabName) text += "\n\nTo send a different tab, open it first, then use the menu again.";
  if (ui.alert("Marathon Kit", text, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;

  const hosts = SpreadsheetApp.openById(HOSTS_SHEET_ID);
  writeList_(hosts.getSheetByName("Everyone"), people.rows, 4);
  if (!captains.problem) writeList_(hosts.getSheetByName("Captains"), captains.rows.map((r) => r.slice(0, 3)), 3);
  if (divisions > 0) hosts.getSheetByName("Totals").getRange("B6").setValue(divisions);
  const stamp = Utilities.formatDate(new Date(), "America/New_York", "d MMMM yyyy, h:mm a") + " ET";
  hosts.getSheetByName("Totals").getRange("A10").setValue("Lists last sent " + stamp + " from " + tracker.getName() + ", " + tabName + ".");
  SpreadsheetApp.flush();
  ui.alert("Marathon Kit", "Sent. The hosts' sheet now has " + lines.join(" and ") + ".", ui.ButtonSet.OK);
}

// Replaces rows 2 and down of the first `width` columns. Everything is written as text, so bib 007 stays 007.
function writeList_(sheet, rows, width) {
  const last = Math.max(sheet.getMaxRows(), rows.length + 1);
  if (last > 1) sheet.getRange(2, 1, last - 1, width).clearContent();
  if (rows.length) {
    if (sheet.getMaxRows() < rows.length + 1) sheet.insertRowsAfter(sheet.getMaxRows(), rows.length + 1 - sheet.getMaxRows());
    const range = sheet.getRange(2, 1, rows.length, width);
    range.setNumberFormat("@");
    range.setValues(rows.map((r) => r.slice(0, width)));
  }
}

// The participants tab: the one the This marathon tab names, if it exists; otherwise the open tab if it is one, otherwise
// the first visible tab with "Participants" in its name.
function pickParticipantsTab_(sheets, activeName, named) {
  const isList = (n) => /participants/i.test(n);
  if (named && sheets.some((s) => s.name === named)) return named;
  if (isList(activeName)) return activeName;
  const first = sheets.find((s) => !s.hidden && isList(s.name));
  return first ? first.name : null;
}

// The people on a tab, found by heading in any of the first five rows: [id, name, team, bib].
// A column whose heading has "mail" in it is never read.
function readPeople_(values, withBib) {
  const key = (h) => String(h).toLowerCase().replace(/[^a-z#]/g, "");
  const kinds = {
    id: (k) => k === "wikitreeid" || k === "id",
    name: (k) => k === "name" || k === "captain" || k === "fullname",
    team: (k) => k === "team",
    bib: (k) => k === "bib" || k === "bib#",
  };
  let head = -1;
  let col = {};
  for (let r = 0; r < Math.min(5, values.length) && head < 0; r++) {
    const found = {};
    values[r].forEach((h, c) => {
      const k = key(h);
      if (k.indexOf("mail") >= 0) return;
      for (const kind in kinds) if (found[kind] === undefined && kinds[kind](k)) found[kind] = c;
    });
    if (found.id !== undefined && found.team !== undefined) {
      head = r;
      col = found;
    }
  }
  if (head < 0) return { rows: [], skipped: [], problem: "no headings for WikiTree ID and Team in its first five rows." };
  const rows = [];
  const skipped = [];
  const seen = {};
  for (let r = head + 1; r < values.length; r++) {
    const row = values[r];
    const id = String(row[col.id] || "").trim().replace(/ /g, "_");
    const team = String(row[col.team] || "").trim();
    if (!id && !team) continue;
    if (!/^[^\s@]+-\d+$/.test(id)) {
      skipped.push(id || "a row with no ID (" + team + ")");
      continue;
    }
    if (!team || seen[id]) continue;
    seen[id] = true;
    const name = col.name === undefined ? "" : String(row[col.name] || "").trim();
    const bib = withBib && col.bib !== undefined ? String(row[col.bib] || "").trim() : "";
    rows.push([id, name, team, bib]);
  }
  return { rows, skipped, problem: null };
}
