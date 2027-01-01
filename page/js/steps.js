// The marathon timeline as data: what, who, when, and what has to be done first.
//   at:    days from the start (negative is before), or ["reg", days] counted from the day registration opens,
//          or ["post", days] counted from the day the registration post goes up (the same day, unless it waits hidden)
//   until: for a job that goes on for a while, the day it ends (same form as at)
//   needs: the steps that have to be done first
//   textFor: the text for one kind of marathon, when it differs from `text`
//   only:  the kinds of marathon it applies to (all of them when it is left out)
//   ifHidden: only when the registration post goes up hidden, before registration opens
// Anyone can read this file on the server: no codes, addresses, or sheet links. Private reminders go in the notes on the page.
const WIKI = "https://www.wikitree.com/wiki/";
const A = "Azure";
const E = "Host14";
const DATA = "Host01";
const ALL = "Everyone";
export const ME = A;

const page = (name, text = name.replace(/_/g, " ")) => ({ href: WIKI + name, text });
const link = (key, text) => ({ key, text }); // an address worked out from the form (help, hostTasks, tracker, badges, regUrl)
const HELP = link("help", "Help page");
const HOST = link("hostTasks", "Host Tasks");
const REG = link("regUrl", "Registration post");
const BADGES = link("badges", "Badge page");

export const PHASES = [
    {
        id: "early", title: "Two months before", steps: [
            { id: "prizes-collect", who: E, at: -60, only: ["source"], text: "Collect prize donations" },
        ],
    },
    {
        id: "six", title: "Six weeks before", steps: [
            { id: "calendar", who: A, at: -42, text: "Put the marathon on the WikiTree Events calendar, so Life Desk can remind you" },
            { id: "captains-ask", who: E, at: -42, text: "Email the team captains to ask if they plan to captain", links: [page("Help:Team_Captains")] },
            { id: "captains-update", who: A, at: ["post", -3], needs: ["captains-ask"], text: "Keep the team list current as captains reply. If one can't captain, find another or take the team off the list" },
            { id: "team-pages", who: A, at: -42, text: "Check that each team's Space page and main chat method are current", links: [page("Category:Challenges_Teams")] },
            { id: "help-page", who: A, at: -42, text: "Update the event's help page: dates, the number in its name, past results, and the prize rules", tab: "help", links: [HELP] },
            { id: "captain-badges", who: A, at: -42, text: "Review the Team Captains badge list. Remove anyone who no longer captains (WikiTree Team staff stay)", links: [page("Help:Team_Captains")] },
            { id: "merch", who: E, at: -42, text: "Note which teams have merchandise for prizes" },
        ],
    },
    {
        id: "reg", title: "Registration", steps: [
            { id: "graphics-reg", who: A, at: ["post", -1], text: "Check the registration pictures in the marathon pack (the Marathon graphics task builds them), then schedule the registration posts: open, what it is, the teams, and the reminder", tab: "social" },
            { id: "tracker-setup", who: A, at: ["post", -1], text: "Get the tracker ready: add this marathon's participants tab with the same headings as the last one (WikiTree ID, Name, Team, Email, Captain, Div, Badged?, Winner Badge, and Profile, then the Source-a-Thon columns), and put the marathon's name, that tab's name, and the number of divisions on the This marathon tab. The Captains and Teams tabs then fill in from the Marathon Team Captains sheet" },
            { id: "reg-post", who: A, at: ["post", 0], needs: ["captains-update", "team-pages", "graphics-reg"], text: "Publish the registration post in G2G, then put its number in the form", tab: "g2g" },
            { id: "reg-answers", who: A, at: ["post", 0], needs: ["reg-post"], text: "Add the \"Unsure\" answer and one answer for each team", tab: "g2g" },
            { id: "reg-links", who: A, at: ["post", 0], needs: ["reg-answers"], text: "Click the Marathon sign-ups bookmark on the post, press Copy team links, paste them in the kit, post the list of teams as a comment on the post, and update the post's Unsure link", tab: "g2g", links: [REG] },
            { id: "reg-hide", who: A, at: ["post", 0], needs: ["reg-post"], ifHidden: true, text: "Hide the registration post until registration opens", tab: "g2g" },
            { id: "reg-unhide", who: A, at: ["reg", 0], needs: ["reg-hide"], ifHidden: true, text: "Unhide the registration post: registration opens today", tab: "g2g" },
            { id: "reg-template", who: A, at: ["reg", 0], needs: ["reg-post"], text: "Put the new post's number in the Register template", links: [page("Template:Register")] },
            { id: "reg-pin", who: A, at: ["reg", 0], needs: ["reg-post"], text: "Pin the registration post in G2G, and point the help page's top link at it", links: [HELP] },
            { id: "reg-watch", who: A, at: ["reg", 1], until: -2, needs: ["reg-links"], text: "Every few days: click the Marathon sign-ups bookmark, pick a team for anyone who needs one, and add the new people to the bottom of the sheet. Move any sign-up made as an answer into a comment on its team's answer, and remove duplicates (Hide, then Delete). If someone withdraws or joined the wrong team, delete their comment, click the bookmark again, and fix their row in the sheet: it doesn't change by itself", links: [REG] },
            { id: "badge-first", who: A, at: ["reg", 1], until: -2, needs: ["reg-links"], text: "Every day: award the participant badge to anyone new", links: [BADGES] },
            { id: "emails-first", who: A, at: ["reg", 1], until: -2, needs: ["reg-links"], text: "Every day, after the badges: click the Badge emails bookmark on the badge's page, and paste the list into the sheet's Badges tab. The captains' page gets its email addresses from there", links: [BADGES] },
        ],
    },
    {
        id: "weeks", title: "A few weeks before", steps: [
            { id: "zoom-list", who: A, at: -25, text: "Add the six Zooms to the Google Calendar, Help:Challenge Hangouts, and Space:Calendar Challenge Hangouts. The Livecasts tab has the calendar file and both pages", tab: "live", links: [page("Help:Challenge_Hangouts"), page("Space:Calendar_Challenge_Hangouts")] },
            { id: "live-create", who: A, at: -22, text: "Create the 19 livecasts in StreamYard, each with its YouTube cover from the marathon pack (the YT covers folder, built for this step). Start every title with the marathon's tag, such as #ConnectAThon. The descriptions wait until the Wednesday before", tab: "social" },
            { id: "live-list", who: A, at: -22, needs: ["live-create"], text: "Add the livecasts to the Google Calendar, Help:Challenge Hangouts, Space:Calendar Challenge Hangouts, and the Host Tasks page. Click the Get livecasts bookmark on StreamYard's broadcasts page, filter for the marathon, press Copy links, and paste on the Livecasts tab. Do the same on the YouTube playlist page. Then copy each page", tab: "live", links: [page("Help:Challenge_Hangouts"), page("Space:Calendar_Challenge_Hangouts"), HOST] },
            { id: "hosts-find", who: A, at: -18, needs: ["live-list"], text: "Recruit livecast hosts. Every slot needs a lead host and an admin host (only an admin host can go live and end the broadcast). Put the hosts on the Livecasts tab, which flags a slot with no admin host", tab: "live", links: [HOST] },
            { id: "hosts-zoom", who: A, at: -10, needs: ["hosts-find"], text: "Hold a Zoom with the hosts to walk through the program, the prize drawings, and the drawing tool" },
            { id: "how-to", who: A, at: -10, text: "Record a WikiTree How To livecast with Host14 (registration, teams, what counts, the Challenge Tracker, and hangouts), and post it in G2G" },
        ],
    },
    {
        id: "week", title: "One week before", steps: [
            { id: "split-remind", who: A, at: -7, text: "Remind the captains of any team near or over 50 that it will be split. They can choose how if they tell you by Monday at midnight ET. Skip this if no team is that big" },
            { id: "help-teams", who: ALL, at: -7, text: "Check that the first comment on the registration post lists every team, and that each team's answer links to its Space page and its G2G chat post", links: [REG] },
        ],
    },
    {
        id: "monday", title: "Sunday to Tuesday before", steps: [
            { id: "social-week", who: A, at: -4, text: "Schedule the marathon-week posts: registration closing, starts tomorrow, and the three daily schedules", tab: "social" },
            { id: "split-do", who: A, at: -3, needs: ["split-remind"], text: "Split any team over 50 whose captains didn't choose how. Skip this if there are none" },
        ],
    },
    {
        id: "wed", title: "Two days before (Wednesday)", steps: [
            { id: "post-questions", who: A, at: -2, text: "Post \"Do you have any questions?\" in G2G" },
            { id: "post-spread", who: A, at: -2, text: "Post \"Can you help spread the word?\" in G2G" },
            { id: "post-selfie", who: A, at: -2, text: "Post \"Will you share a selfie?\" in G2G" },
            { id: "post-guess", who: A, at: -2, text: "Post \"Guess the total\" in G2G" },
            { id: "links-share", who: A, at: -2, needs: ["post-questions", "post-spread", "post-selfie", "post-guess"], tab: "live", text: "Add all the links to the Host Tasks page (the Livecasts tab has boxes for the post numbers), and to `#general-thon-chat` on Discord (pin that message)", links: [HOST] },
            { id: "live-descriptions", who: A, at: -2, needs: ["live-create", "hosts-find", "links-share"], tab: "live", text: "Update the descriptions of the 19 YouTube livecasts and the playlist, now that the hosts are set and the posts are up. First put the post numbers on the Livecasts tab and save the kit to a file: the descriptions are written from it" },
        ],
    },
    {
        id: "thu", title: "One day before (Thursday), in this order", steps: [
            { id: "reg-close", who: A, at: -1, text: "Close registration: add an answer saying it's closed, add a sentence at the top of the post, and close the post", links: [REG] },
            { id: "pin-switch", who: A, at: -1, needs: ["post-questions", "reg-close"], text: "Switch the pinned G2G post and the help page's top link from the registration post to the questions post", links: [HELP] },
            { id: "list-final", who: A, at: -1, needs: ["reg-close"], text: "Click the Marathon sign-ups bookmark one last time. Add anyone missing, and get everyone onto a team" },
            { id: "badge-last", who: A, at: -1, needs: ["list-final"], text: "Award the participant badge to anyone new", links: [BADGES] },
            { id: "intro-video", who: A, at: -1, text: "Check the livecast intro video in the marathon pack (the song, every team's logo, and the selfies uploaded so far), and load it into StreamYard for the kick-off. Ask for a new one later in the weekend to add newer selfies", tab: "social" },
            { id: "emails-last", who: A, at: -1, needs: ["badge-last"], text: "Click the Badge emails bookmark again, and paste the new list into the sheet", links: [BADGES] },
            { id: "divisions", who: A, at: -1, needs: ["list-final"], text: "Set up the hosts' sheet (Marathon Teams with Divisions). In this marathon's tracker, check the This marathon tab (marathon name, participants tab, and number of divisions), then choose Marathon Kit, Send lists to the hosts' sheet (send again whenever the participants tab changes). In the hosts' sheet, clear last time's guesses and final total. Then, on the kit's Help page tab, paste the tracker's Teams tab into Divisions, copy the page, and paste it over the help page", tab: "help", links: [HELP] },
            { id: "bibs", who: A, at: -1, needs: ["list-final"], only: ["source"], text: "Add the race bibs to the sheet and to the Race Bibs page", links: [page("Space:Source-a-Thon_Race_Bibs")] },
            { id: "discord-roles", who: A, at: -1, needs: ["list-final"], text: "Tell Host01 the sheet is ready for the Discord roles" },
            { id: "discord-map", who: DATA, at: -1, needs: ["discord-roles"], text: "Give everyone their team's Discord role" },
            { id: "drawing-tool", who: A, at: -1, needs: ["list-final"], text: "Check the drawing tool: in its Admin view, under This marathon, check how many are registered, who can't win, and when the list was sent, and test the challenge code. If the list is old, send the lists to the hosts' sheet again. Put what hosts need on the Host Tasks page", links: [page("Space:Marathon_Drawing_Tool"), HOST] },
            { id: "email-all", who: A, at: -1, needs: ["emails-last", "divisions"], text: "Email everyone the team list and details: first put the Wednesday posts' numbers on the tracker's This marathon tab, then choose Marathon Emails, Everyone's email. Send a test to yourself first" },
        ],
    },
    {
        id: "during", title: "During the marathon", steps: [
            { id: "daily-email", who: E, at: 0, until: 2, text: "Email participants every day" },
            { id: "watch-questions", who: ALL, at: 0, until: 3, text: "Watch the questions post" },
            { id: "tracker-watch", who: A, at: 0, until: 3, text: "Watch the tracker. If it goes down, email and message Host01", links: [link("tracker", "Tracker")] },
            { id: "draws", who: A, at: 0, until: 3, textFor: { connect: "Draw one name at every livecast after the kick-off. Check the studio hosts first, and add the winner to the Prize Winners page after", clean: "Draw one name at every livecast after the kick-off. Check the studio hosts first, and add the winner to the Prize Winners page after" }, text: "Draw three names at every livecast: two for the prize list, and one for the OCR bonus. Check the studio hosts first, and add the winners to the Prize Winners page after", links: [page("Space:Marathon_Drawing_Tool"), page("Space:Prize_Winners")] },
            { id: "guess-capture", who: A, at: 2, needs: ["post-guess", "divisions"], text: "At noon ET, when guesses close: open the Guess the total post, click the Guess the Total bookmark, check what it points out, and paste the guesses into cell A2 of the Guess the total tab" },
            { id: "guess-total", who: A, at: 3, needs: ["guess-capture"], text: "During the wrap-up livecast, type the final total from the scoreboard into cell F1 of the Guess the total tab. The sheet names the closest guess" },
            { id: "email-winners", who: E, at: 4, needs: ["draws"], text: "Email the winners the prize list, take their top five choices, and place the orders" },
        ],
    },
    {
        id: "wrap", title: "Wrap-up", steps: [
            { id: "archive", who: A, at: 4, text: "Archive the help page, just before the highlights post", links: [HELP] },
            { id: "highlights", who: A, at: 4, needs: ["archive"], text: "Publish the highlights post in G2G. Then, on the kit's Help page tab, add its number and the marathon's numbers for the Archives table, and paste the page over the help page. Leave out profiles credited to people who weren't on a team", tab: "help", links: [HELP] },
            { id: "social-thanks", who: A, at: 4, needs: ["highlights"], text: "Post the thank-you with the final total. Ask for the THANKS picture once the total is in the Archives row on the Help page tab", tab: "social" },
            { id: "winner-badges", who: A, at: 4, text: "Award the Winner badges (you or Host14)" },
            { id: "guess-winner", who: A, at: 4, needs: ["guess-total"], text: "Announce who won \"Guess the total\"" },
            { id: "winners-move", who: A, at: 7, needs: ["email-winners"], text: "On the Prize Winners page, move this marathon's winners down to the past winners", links: [page("Space:Prize_Winners")] },
            { id: "source-wrap", who: A, at: 7, only: ["source"], text: "Update the Race Bibs page, its sandbox, and the help page's statistics table", links: [page("Space:Source-a-Thon_Race_Bibs"), HELP] },
        ],
    },
];
