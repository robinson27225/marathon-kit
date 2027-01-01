# Changelog

The current version is in the page footer. To release: change `VERSION` and `RELEASED` in `js/config.js` and `version` in
`package.json`, and add an entry here (a test checks that they agree).

## 0.16.6 (31 December 2026)
- **Marathon sign-ups bookmark, version 11:** names anyone who is in the sheet but no longer signed up on the post, such as someone who withdrew and had their comment deleted. Before, they stayed in the sheet with no warning.
- **Checklist:** the step for watching registration says what to do when someone withdraws or joined the wrong team.

## 0.16.5 (30 December 2026)
- **The Host Tasks page matches the drawing tool.** Its Prize Drawing steps follow the tool's screens: the marathon, livecast number, number of winners, and signed-up studio hosts fill in by themselves. It says winners are drawn on screen during the livecast, and that the Sound on button is at the top right.
- **A Clean-a-Thon draws one name at each livecast,** like a Connect-a-Thon. Numbers you changed yourself are kept.
- **Checklist:** the drawing tool step now says what to check in the tool's Admin view.

## 0.16.4 (29 December 2026)
- **Source-a-Thon XII has its participant badge,** `source_a_thon_2027`. It fills in by itself where the field was blank.
- Links in the green header, such as Sign out, are darker and easier to read.
- The code on GitHub has stand-ins, such as `Member-1001`, for the WikiTree IDs of captains, hosts, and the WikiTree Team, and `Host01` or `Captain01` for their names.

## 0.16.3 (29 December 2026)
- **Help page tab:** in the Archives table, the Badged numbers for Connect-a-Thon XVI, XVII, and XVIII open their own badge pages. Before, they opened the badges for Connect-a-Thon XV and February 2012 Club 100.

## 0.16.2 (29 December 2026)
- **The Host Tasks page links to the drawing tool's new address.** The Marathon Drawing Tool became WikiTree Prize Draw, and the old address no longer opens. Its steps also use the tool's current button names (Unlock, and Sound on).
- **Livecasts tab:** a blank line in the YouTube or StreamYard links box keeps its place, so a livecast with no link yet doesn't move the links after it to the wrong livecasts.
- **Help page tab:** an empty start date on another marathon no longer stops the tab from opening.
- Links in copied text can only be web or email addresses, and the browser checks that the Bootstrap styles are the real ones before using them.
- **Bookmarks:** Marathon sign-ups version 10, Badge emails version 4, and Guess the Total version 2 tell WikiTree which app is asking (`appId`), as its App Policies ask. Guess the Total also reads every answer from any address of the post, as Marathon sign-ups does, and reads 67.5k as 67,500.
- The code is on GitHub under the MIT License.

## 0.16.1 (29 December 2026)
- **The app ID is now all lower case, `marathonkit`,** everywhere the kit talks to WikiTree and WikiTree+: the sign-in, the Marathon Desk script (version 6, needs a new deployment), and the Marathon sign-ups bookmark (version 9).
- **Marathon sign-ups bookmark, version 8** (29 December 2026): reads every answer from any address of the post. Right after adding an answer, G2G can open the second page of answers, and the bookmark then missed the first page. It's a bookmark, so nothing needs uploading.

## 0.16.0 (28 December 2026)
- **Captains can sort their list of registered members** by registration order, name, WikiTree ID, or email: press a heading, and press it again to reverse the order. The list now starts in registration order, with a number for each person. Before, it was captains first, then by name. The order of the wiki markup is still its own choice.

## 0.15.0 (26 December 2026)
- **Connect-a-Thon draws one name at each livecast.** The checklist says so, and so does the Draws column on the Livecasts tab, which goes on the Host Tasks page. Before, it had October's Source-a-Thon numbers. Numbers you changed yourself are kept. The Clean-a-Thon and Source-a-Thon are as they were.
- **No more emailed team lists for captains** on the checklist: captains see their list on the captains' page. The two emails are still in the tracker's Marathon Emails menu. The captains' check-in date is gone too.
- **Badges and badge emails are daily jobs** from the day after registration opens until the Wednesday before. Thursday's last round stays.
- **The team list to check is the first comment on the registration post**, not the help page.
- The checklist says Life Desk, not Morning Brief, and describes the new sign-ups bookmark.
- **Marathon sign-ups bookmark, version 7** (26 December 2026): copies only the people who aren't in the sheet yet, to add at the bottom, so teams set by hand in the sheet stay. The first time, paste the sheet's columns A to C into the box. It also says who is in the sheet but hasn't signed the Honor Code, or has a different team there. People who signed up in the wrong place can be given a team in the box.
- **Marathon sign-ups bookmark, version 6** (26 December 2026): people who asked for help choosing a team are now on the list, with a blank team. Pick a team for them in the box and it's remembered in that browser. A comment on a team's answer always wins over the pick. Someone who only replied there can be left off.
- **Marathon sign-ups bookmark, version 5** (24 December 2026): anyone who hasn't signed the Honor Code is left off the list and the team counts, and named so they can be asked to sign. They go on the list the next time it's run after they sign.

## 0.14.0 (22 December 2026)
- **Captains can pick the order of names** in the wiki markup for their team page: by name, as before, or by registration. Captains are first either way. The browser remembers the choice. By registration follows the participants tab, so it needs the list from version 4 of the Marathon sign-ups bookmark.

## 0.13.0 (22 December 2026)
- **Hosts' page: who hasn't signed up.** The WikiTree Team sees a list of the hosts with no spot on this marathon's livecasts, admin hosts first. It updates as people sign up. Other hosts don't see it, and the script never sends it to them.
- **Marathon Desk script, version 5** (`script/marathon-desk.gs`): gives the WikiTree Team the list of hosts (names and WikiTree IDs only). Until it is deployed, the list stays hidden.
- **Team Tools link** at the top of the Marathon Kit.
- **Marathon sign-ups bookmark, version 4**: the list is in the order people registered, not by team. Someone on two teams is listed under the one they joined first.

## 0.12.0 (18 December 2026)
- **The WikiTree Team can use the captains' and hosts' pages.** On the captains' page they can pick any team that has a captain this marathon, and do what a captain can (logo, G2G chat, missing members). Changes are logged with their WikiTree ID. The "Your email address" box shows only for captains. On the hosts' page they can take any spot, as an admin host. Team members who aren't on the WikiTree Hosts sheet can't save a time zone, so the page says so.
- **Marathon Desk script, version 3** (`script/marathon-desk.gs`): has the same `TEAM` list as `js/config.js`, and lets them in.
- **WikiTree IDs with spaces** now come out right in the Marathon sign-ups bookmark (version 3): `Van_der_Ash-6`, not `Van+der+Ash-6`. The Badge emails bookmark (version 3) and the captains' "Someone missing?" box (Marathon Desk script, version 4) are covered too.

## 0.11.1 (17 December 2026)
- **Team links in the registration post's comment now open the right page.** G2G shows 20 answers a page, so a link to a team on page 2 or 3 only reloaded page 1. The links now ask G2G to show that answer, which finds its page even if votes move it. Links already pasted from the bookmark are corrected as the kit reads them.
- **Marathon sign-ups bookmark, version 2**: "Copy team links" gives the new kind of link.

## 0.11.0 (17 December 2026)
- **The WikiTree Team can sign in.** The Marathon Kit opens for the 12 WikiTree Team members when they sign in with WikiTree, with no unlock code to pass around. The list is `TEAM` in `js/config.js`. The browser remembers who signed in until they press **Lock this page**. The unlock code still works.
- The kit reloads itself once if WikiTree's server holds back its code on a first visit, as the captains' and hosts' pages do.

## 0.10.0 (16 December 2026)
- **Totals at the top of all three pages**, for everyone, with no sign-in or unlock code: how many have registered, beside the most and fewest ever for a Connect-a-Thon. Once the marathon starts, also the profiles, teams, and participants on the WikiTree+ scoreboard, linked to it. They update every five minutes.
- **Marathon Desk script, version 2** (`script/marathon-desk.gs`): gives out those totals (numbers only). Until it is deployed, the pages work as before and the totals stay hidden.
- **Social tab**: "What is it?" and "Which team will you join?" now go out on the first and second Fridays after registration opens.

## 0.9.4 (15 December 2026)
- **Checklist**: the step that adds the livecasts to the calendars and pages now says to get the links with the Get livecasts bookmark.
- New bookmark, **Get livecasts** (`bookmarks/get-livecasts.txt`), for StreamYard's broadcasts page and YouTube playlists. It filters by hashtag or any words, puts the livecasts in order, and copies the links or saves a CSV file. It replaces Azure's two separate bookmarklets.

## 0.9.3 (15 December 2026)
- **Captains' page**: "Someone missing?" now opens when registration closes. Before that, it says when it will open.
- **Marathon Emails script, version 2** (`script/marathon-emails.gs`): the captains' draft and final lists link to the Marathon Captains page, and the final list says to send missing people there. Paste it over the old one in each tracker.

## 0.9.2 (15 December 2026)
- **Hosts' page**: the bars now fill up as spots are covered: all set, main host, at least 1 co-host, at least 2 co-hosts, and backup. "Needs an admin host" now shows until a livecast has its main host, even if an admin is co-hosting.

## 0.9.1 (15 December 2026)
- **Hosts' page**: each need now has its own bar with its full count. The single bar counted a livecast only once, so it said 0 had no backup when 14 did.

## 0.9.0 (15 December 2026)
- **Hosts' page**: a bar across the top shows how many livecasts are all set, and how many have no backup, need another co-host, have no co-hosts, or have no admin host. It changes as hosts sign up. Livecasts without a backup are now marked in the list too, and "Needs hosts" includes them.

## 0.8.2 (15 December 2026)
- **Captains' and hosts' pages**: a host saw no sign-in button, because the server's security check had held back the page's code. The page now reloads itself once when that happens, then shows a message and a Reload button if it still can't start.

## 0.8.1 (14 December 2026)
- **Captains' page**: took out the note under "Your email address". Captains get their team list on the page, not by email.

## 0.8.0 (14 December 2026)
- **Captains' page** (`captains.html`): a captain signs in with WikiTree and sees their own team only. They can change their email, team logo, and team G2G chat; see who is registered; copy the team's email addresses for Bcc; copy a wiki table or list; and send the WikiTree IDs of anyone missing.
- **Hosts' page** (`hosts.html`): the 19 livecasts in the host's own time zone, with the ones that need an admin host or more co-hosts marked. Team and admin hosts can sign up as main host, co-host, or backup; other hosts can co-host. They also see their headshot and can send a link to a new one.
- New script, `script/marathon-desk.gs`, which checks each sign-in with WikiTree and reads and saves to the sheets.
- **Livecasts tab**: bring the hosts' sign-ups in from the Marathon Desk sheet, or copy the tab's hosts to the sheet.
- **Checklist**: updating the YouTube descriptions is now its own step on the Wednesday before the start, after the hosts are set and the additional G2G posts are up. It was part of creating the livecasts, 22 days before. That step now says to start every title with the marathon's tag.

## 0.7.4 (14 December 2026)
- Space:Calendar Challenge Hangouts: every event now has its own name. The day and time are the name ("Friday 8AM Kick-off") and the link says "Marathon Livecast" or "Marathon Zoom", the other way round from before.
- The three midnight livecasts include the day, such as "Saturday Midnight Madness ET", so their names differ too. The calendar file uses the same wording.

## 0.7.3 (14 December 2026)
- Step 2's team answers are one A to Z list, in the order they go on the post. The comment in step 3 still lists the teams by type (Country, USA, Non-Regional), A to Z within each.
- A team you are adding stays at the bottom of the list until it has a name.

## 0.7.2 (14 December 2026)
- The list of teams by type is no longer in the registration post's text. It has its own card in step 3, "Comment with the list of teams", to post as a comment on the registration post once the team answers are up and the team links are pasted.

## 0.7.1 (13 December 2026)
- The G2G posts tab now starts with the last marathon's teams instead of an empty list: Connect-a-Thon XVIII's 37 teams and captains the first time, then each marathon starts from the one before it in this browser. Every captain shows as still to confirm, nothing is ticked as posted, and team G2G chats start blank. Paste the For the kit tab when the captains have answered to bring the list up to date. This happens once: if you clear the list, it stays clear.
- Germany Genies' Signal link isn't in the starting list. Pasting the For the kit tab brings it back.

## 0.7.0 (13 December 2026)
- **Social tab**: the marathon's social media plan. Ten posts from the day registration opens to the thank-you (registration open, what it is, the teams, a reminder, last call, starts tomorrow, a schedule for each of the three days, and the thank-you with the total), each with its date, its picture file names, and ready-to-paste text in two versions (with the link, and "Link in bio" for Instagram and TikTok). Every post is 280 characters or fewer with the link at full length.
- The tab also lists the 19 YouTube covers: one per livecast, with the episode, the day, and the time in ET.
- The pictures come from the new marathon pack (make_pack.py in Claude Tasks, marathon-packs), which reads the same plan from the kit, so dates and file names always match. The kit's own files are unchanged by it: `graphics/pack-data.mjs` is not uploaded.
- New checklist steps: schedule the marathon-week posts (the Monday before), and post the thank-you (after the highlights). The registration graphics step points to the pack and opens the Social tab.
- The separate "YouTube covers" step is gone: the covers are made for the "Create the 19 livecasts" step (22 days before), which now says to add each cover as you create its broadcast.
- New step the day before the start: check the livecast intro video (the marathon's song, every team's logo, and the selfies so far) and load it into StreamYard.
- The Social tab says when the intro is made.
- The pictures never show a G2G address, since a link on a picture can't be clicked. They name the help page (Help:Connect-a-Thon) or Help:Challenge_Hangouts.

## 0.6.1 (12 December 2026)
- Each marathon has its logo, from Space:WikiTree Event Images (more details in the form, "Logo picture"). The help page shows it in place of the old picture.
- The April marathon is now Clean-a-Thon VI, its sixth. A name saved in this browser as "Clean-a-Thon 2027" changes to the new one.
- The Clean-a-Thon's Host Tasks page no longer warns that Space:Cleaning Selfies is a guess: the page exists.

## 0.6.0 (12 December 2026)
- **Livecasts tab**: the 19 livecasts and six Zooms, with times worked out from the start date in ET and UTC (winter and summer time). The hosts start as October 2026 had them.
- Paste all 19 YouTube links, or all 19 StreamYard links, at once. The tab flags a missing or repeated link, a slot with no admin host as lead or backup, and anyone without a WikiTree ID.
- It writes three whole pages to paste: the Host Tasks page for this kind of marathon (Source-a-Thon layout, new top line with Clean-a-Thon Hosts and no WikiGames link), Help:Challenge Hangouts, and Space:Calendar Challenge Hangouts. Plus a calendar file of all 25 events for the WikiTree Events Google Calendar.
- The drawing tool's host code is typed on the tab and kept in this browser only: it isn't in the saved file or the kit's files.
- The Zoom, livecast, recruiting hosts, and links steps now open this tab. The Clean-a-Thon's Host Tasks link points to its new page.

## 0.5.0 (12 December 2026)
- **Help page tab** for the Connect-a-Thon: the whole of Help:Connect-a-Thon, ready to paste over the page, in five versions (before registration, registration open, registration closed, under way, and ended). The kit picks the version from today's date, or you can pick one ahead of time.
- It fills in the dates (8 AM ET with UTC), the badge, the scoreboard, the Zoom times (1 PM and 9 PM ET, Friday to Sunday), the new prize draw wording, and the winner badge for the year.
- Captains wanted starts with the last list, plus EuroVines, and without Seamróga agus Fòghnain (it has a captain for XIX). If the teams are loaded, the kit flags any team on that list that has a captain in the captains sheet.
- Divisions are listed only once registration closes: paste the tracker's Teams tab and the kit writes each division with its teams and member range. Fixes the old "five divisions" sentence.
- After the marathon: the highlights post, the next marathon, and this marathon's row in the Archives table. The row carries over to the next Connect-a-Thon's page.
- The help page, divisions, and highlights steps now open this tab.

## 0.4.3 (12 December 2026)
- **Marathon Emails script** (`script/marathon-emails.gs`) for all three trackers, replacing the Source-a-Thon's two email scripts. It sends the captains' draft list, the captains' final list, and everyone's email, using the tracker's This marathon, participants, Captains, and Teams tabs. It sends a test of one team first, asks before sending, won't send once the marathon has started, and remembers which teams it already sent to.
- Everyone's email now has Connect-a-Thon wording (from Help:Connect-a-Thon), and says winners have nothing to claim. The Clean-a-Thon's "How to Take Part" is left to write, and the script won't send that email until it is.
- The three email steps now say which menu to use.

## 0.4.2 (12 December 2026)
- **All three trackers share one layout** from Connect-a-Thon XIX on: the same participants columns (the Source-a-Thon's bib and sticker columns come last), and Captains and Teams tabs that fill in from the Marathon Team Captains sheet. A new This marathon tab in each tracker names the marathon, its participants tab, and its number of divisions.
- New step a day before the registration post: get the tracker ready.
- The Thursday step now copies the divisions from the tracker's Teams tab. The send-to-hosts script (version 2) uses the tab the This marathon tab names and sends its number of divisions to the hosts' sheet.

## 0.4.1 (12 December 2026)
- The hosts' sheet now gets its lists from the tracker's new Marathon Kit menu (Send lists to the hosts' sheet), instead of a separate sheet. The Thursday step says so.

## 0.4.0 (12 December 2026)
- **Guess the Total:** new steps for the hosts' sheet (Thursday), taking the guesses at noon ET on Sunday with the new Guess the Total bookmark, and typing the final total into the sheet during the wrap-up livecast. Announcing the winner now waits for the final total.
- Assigning the divisions now uses the hosts' sheet, which works them out from team sizes.
- Took out the step to make the Zoom meeting: it's the same meeting every marathon.

## 0.3.0 (12 December 2026)
- **Each team's way to talk:** a team now has a Discord channel, a preferred contact (Discord unless it says Email, Signal, G2G, or another app), a contact link, and its own optional G2G chat. The answer shows the preferred one, plus the G2G chat when there is one. Teams saved before this version keep their old Discord link or word.
- Reads the captains sheet's new For the kit columns: Discord, G2G chat, Contact, and Contact link.
- "Keep the team list current as captains reply" is now Azure's job.

## 0.2.0 (12 December 2026)
- **Teams from the captains sheet:** paste the Marathon Team Captains sheet's For the kit tab into the G2G posts tab to fill in the teams. Teams with the same name are joined, and a team with no captain who has said yes yet is marked. The posted ticks are kept.
- **Registration opens:** a new date in the form. When registration opens after the usual Monday, the checklist has you put the post up that Monday, hide it, and unhide it on the opening day.

## 0.1.0 (11 December 2026)
First version, for opening Connect-a-Thon XIX registration.
- **Today:** what is late, due now, due in the next seven days, and waiting on someone else.
- **Checklist:** the whole marathon timeline, dated from the start date, for the four 2027 marathons.
- **G2G posts:** the registration post and its team answers, ready to copy.
