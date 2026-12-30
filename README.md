# Marathon Kit

A planner for WikiTree's 72-hour marathons: the Connect-a-Thon, the Clean-a-Thon, and the Source-a-Thon. It tells the
organizers what to do next, and gives them the text ready to paste. Captains and livecast hosts have their own pages.

The kit never posts, sends, or saves anything to WikiTree. People paste, post, and send everything themselves.

## The pages

| Page | Who it's for | What it does |
|---|---|---|
| [Marathon Kit](https://apps.wikitree.com/apps/robinson27225/marathon-kit/) (`index.html`) | The WikiTree Team | A dated checklist, the G2G registration post and team answers, the Connect-a-Thon help page, the livecast and Zoom pages with a calendar file, and the social media plan |
| [Captains' page](https://apps.wikitree.com/apps/robinson27225/marathon-kit/captains.html) (`captains.html`) | Team captains | Their own team's list, email addresses to copy for Bcc, wiki markup for the team page, and the team's logo and G2G chat |
| [Hosts' page](https://apps.wikitree.com/apps/robinson27225/marathon-kit/hosts.html) (`hosts.html`) | Livecast hosts | The 19 livecasts in the host's own time zone, with the open spots to sign up for |

Anyone can see the totals at the top of each page: how many people have registered and, once the marathon starts, the
numbers from the WikiTree+ scoreboard. Everything else needs a WikiTree sign-in.

## Bookmarks

Four bookmarks read a page you are already looking at, and copy what the organizers need from it. To install one, open its
`.txt` file in `bookmarks/` and follow the steps at the top.

| Bookmark | Where to click it | What it copies |
|---|---|---|
| Marathon sign-ups | The G2G registration post | Everyone who signed up and their team, and any sign-up that needs a hand |
| Badge emails | A badge's page (WikiTree admins only) | The email addresses of the people with the badge, for the private sheet |
| Guess the Total | The Guess the Total post on G2G | Each person's guess, leaving out late ones |
| Get livecasts | StreamYard's broadcasts page, or a YouTube playlist | The livecast links, in order |

## Privacy

- The page never sees a WikiTree password. People sign in on WikiTree, and the script asks WikiTree who signed in.
- A captain sees only their own team. Team email addresses are shown to that team's captains and the WikiTree Team, and are
  never part of the wiki markup.
- What the organizers type in the Marathon Kit stays in their own browser, or in a file they save.
- The names and WikiTree IDs of captains, hosts, and the WikiTree Team are not in this repository, apart from the
  author's. It has stand-ins, such as `Host01`, `Captain01`, and `Member-1001`.
- Sheet IDs, the script's address, and the unlock code's hash are not in this repository. It has placeholders, such as
  `YOUR_CONNECT_A_THON_TRACKER_SHEET_ID`.

## How it fits together

- `page/`: the website. Plain HTML, CSS, and JavaScript, with nothing to build. Upload `index.html`, `captains.html`,
  `hosts.html`, `css/`, and `js/`.
- `script/marathon-desk.gs`: the Google Apps Script behind the captains' and hosts' pages. It checks each sign-in with
  WikiTree, and reads and saves to Google Sheets.
- `script/marathon-emails.gs` and `script/send-to-hosts.gs`: menus for each marathon's Google Sheet, for the emails and the
  hosts' lists.
- `bookmarks/`: the bookmarks' sources (`.js`) and the versions to install (`.txt`), made by `node make-bookmarks.mjs`.
- `graphics/pack-data.mjs`: gives the marathon's dates, schedule, and file names to a separate graphics program.
- `tools/`: a stand-in for the script and WikiTree's sign-in, with made-up people, for testing.

## Try it on your computer

You need [Node.js](https://nodejs.org/) 20 or later. There is nothing to install.

```bash
cd page
npm test
npm run desk
```

`npm run desk` prints the address to open. It uses made-up captains and hosts, and nothing leaves your computer.

## Use your own sheets

Replace each `YOUR_...` placeholder in `page/js/config.js`, `page/js/blocks/hangouts.js`, and `script/` with your own value,
and each `Member-...` with a real WikiTree ID (`TEAM` in `config.js` and `marathon-desk.gs` decides who can sign in). The install steps are at the top of each script. To set an unlock code, put its salted hash in `GATE` in `config.js`
(`hashCode` in `page/js/gate.js` makes one). WikiTree asks every app to have its own app ID, so please change `marathonkit`.

If you keep a copy in git, you can have git swap your real values for the placeholders. Put them in `private/values.json`
(see `tools/private.mjs`), then run these once:

```bash
git config filter.private.clean "node tools/private.mjs clean"
git config filter.private.smudge "node tools/private.mjs smudge"
git config filter.private.required true
git config core.hooksPath tools/hooks
```

## Credits

Made by [Azure Robinson (Robinson-27225)](https://www.wikitree.com/wiki/Robinson-27225), with Claude Code. Thanks to
the team captain who found that links to some teams opened the wrong page of answers. The marathon scoreboards come from
[WikiTree+](https://plus.wikitree.com/).

See the [changelog](page/CHANGELOG.md) for what has changed.

## License

[MIT](LICENSE)
