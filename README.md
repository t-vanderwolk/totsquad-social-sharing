# Tot Squad Social & Sharing

A public, buildless GitHub Pages hub for Tot Squad Baby Specialists: one home for the Squad's ideas, collaborations and content, instead of spreading them across the Instagram chat, a Google Drive and the Hub. No backend, database, upload service or automatic submissions are used.

## How we build (applies to the whole Creators Club)
**Improve functionality while maintaining simplicity. Reuse before rebuilding.** This is a mandatory, standing requirement
for all current and future Creators Club development (Taylor, Dec 15, 2026), not just one feature. Every improvement
should make the platform easier to use, easier to maintain or more effective at what it already does. Functionality
should grow without complexity growing at the same rate. Build on what works. Verify before deploying.

Standing principles:
- Reuse before rebuilding: existing components, workflows and infrastructure first.
- Simplify before adding. Consolidate before expanding.
- Measure before optimizing.
- Avoid unnecessary features, dependencies, databases and administrative processes.
- Preserve existing functionality, approved content, privacy protections and permissions; test them for regressions.
- Never sacrifice usability or security for simplicity.
- Consider Specialists, members and coordinators on desktop, phones and in the Hub.
- Look for complexity to remove with every update.
- Document architectural decisions and safeguards here and in `CLAUDE.md`.
- Get Taylor's approval before significant architectural changes or a wider scope.
- Protect existing functionality before expanding it.
- Prefer centralized content updates (`content.js`) over structural code changes.
- Never silently discard approved content.
- Never silently bypass a deployment safeguard.
- Keep unrelated changes in separate commits.
- Every new feature should improve usability, reliability or maintainability.
- Functionality should grow without complexity growing at the same rate.

Before adding a feature or changing one, answer:
- Does it solve a real need for Specialists or coordinators?
- Can something that already exists do it?
- Does it make the Specialist experience simpler or better?
- Does it add to or reduce what coordinators have to maintain?
- Does it add a dependency, or more requests to Drive or Apps Script?
- Could it break something that works today?
- Will it still be manageable as the community grows?

Choose the simplest reliable way. Don't add a new system, database, spreadsheet column, API endpoint, admin tool, dependency, button, filter, tab or navigation layer when what exists can do the job. Content belongs in `content.js` and rendering in `script.js`: a new photo, article or memory should be a content edit, not code.

**The Squad Scrapbook's rules** (the tests and the content checker enforce them): every approved photo is in exactly one chapter or flagged for coordinators in All photos; every approved photo is in All photos; curated features point to existing photos instead of copying them; only approved photos are ever shown; an unknown category never hides a photo; counts are worked out live (565 approved across the six chapters on Dec 5, 2026 is a checkpoint, not a limit); press and history never count as photos; chapter numbers never decide a photo's chapter, and links use stable ids; full names only for signed-in members; no Drive IDs, private Huddle threads or acquisition terms on the page; no third-party photos without permission. A chapter can be editorial only (Memory Lane, The Tot Squad Times: text and sources from `content.memoryLane`, no photos, no count); its Achievements & Milestones only name the timeline entry, clipping or MotherFund step they come from. Chapter 6, The Huddle (`content.huddle`, `#the-huddle`), tells the Squad's own stories as scrapbook pages; one renderer lays out whatever a story entry has (photo piles, a before and after, the conversation, postcards), so a new Huddle memory is one more entry plus its photos approved in the index, with no code changes. A pile is `[featured, …the rest of that post]`; the rest open in the photo viewer. A line of conversation, and a new photo's approval, wait until its contributor has agreed (the contributor checklist in the private editorial review); until then a story shows its approved photos with a neutral `intro` sentence. The six chapters are complete (Dec 5, 2026), and the Scrapbook is now in editorial maintenance. Routine additions need no code: add photos through the Photo Bucket, approve them, add or update the story entry, and add only cleared lines; photos taken sideways are turned for display only (`content.photoTurns`).

**Known limitation (future backend improvement):** the Apps Script library (`apps-script/photos.gs`, `readPhotoLibrary`) still leaves out an approved photo whose category is blank or not one it recognises, until a coordinator gives it a category. It isn't silent: Refresh from Drive tells coordinators how many approved photos need a category. The goal is that every approved photo stays in All photos whatever its category, as the page already does for categories it doesn't recognise. Make that change in its own Apps Script release, not alongside unrelated work.

## Files
- `index.html`: Creators Club home. Signed out, the landing page (see Page sections for its order) and the sign-in and pitch dialogs; signed in, the member dashboard. Ideas live only on `ideas.html`.
- `b-roll.html`: the B-roll library: every approved clip in one searchable grid, sorted by the toolkit's six shot categories (see "B-roll library: shot first"), with Browse by Specialist folded below, Open in Drive and Copy link, and Your B-roll toolkit (Shots we want, Before you film, Before you upload). Signed-in creators see the approved clips live from Drive (see "B-roll library sync" below); signed-out visitors see the public preview stills in `brollClips` and can still send clips. `content.js` holds no Drive links for B-roll.
- `ideas.html`: the full Idea Bank with series filters, idea details and How we work. Links between the two pages keep `?embed=1`.
- `styles.css`: one token-based stylesheet (brand tokens, series tints, components, embed mode, responsive rules).
- `content.js`: all ideas, projects, events, people, deadlines and resources. **Edit this file for content changes.**
- `script.js`: rendering, eligibility, Idea Bank filters, dialogs, separate local drafts, review/copy/download and Disco handoff.
- `scripts/validate-content.cjs`: checks `content.js` for mistakes. Run it after every edit.
- `tests/content.test.cjs`: renderer/eligibility tests with isolated fixtures.
- `.github/workflows/checks.yml`: runs the syntax check, validator and tests on every push and pull request.
- `.githooks/pre-push`: the same checks before a push (see Check your edits).
- `CLAUDE.md`: the standing rules for anyone (or any Claude session) changing this repository.
- `BRAND-GUIDELINES.md`: website-derived brand and styling rules.

## Page sections
**Navigation (Dec 5, 2026):** every visitor sees the same four destinations, Home, Opportunities, Ideas and Resources; permissions decide what opens. Signed out, they go to the landing page, Current opportunities (`#casting`), the pitch form (`#squad-pitch`, a dialog since Dec 7) and Resources (`#guides`), with Community beside them. Members go to the dashboard, its Opportunities card (`#dash-casting`), the Idea Bank and Resources (`#toolkit`). The menu holds the same four, This week, and members' community and account links (Creator Circle, Squad group chat, guidelines, profile, coordinator tools, sign out). The Resources tiles live on Resources only. Words: Opportunities is everything open to join, and a casting call is one kind; Resources replaces Toolkit and Creator resources on the page (ids and code names stay); Wanted shots is the B-roll list; My commitments holds what members log (Recently logged). Homepage order (Dec 7, 2026): hero, Ways to participate, the Squad Scrapbook, Current opportunities, Wanted shots, Made by the Squad (members see it too), Community and membership, Meet the Squad, Resources, Questions. See "Specialist landing page" below.

| Section | Driven by |
|---|---|
| Currently casting | `activeCollaborations` with `status: 'casting'` and a deadline that hasn't passed |
| Idea Bank | `ideas`, grouped and filtered by `series` |
| In production | `activeCollaborations` with status `idea`, `filming` or `editing`, plus `ideas` with stage `filming` or `editing` |
| Made by the Squad | `completedCollaborations` |
| Meet the Squad | `leader` (spotlight card on top: `name`, `title`, `aka`, `spotlight`, `instagram`) and `featuredSpecialists` (photo, `region` badge: East/Central/West, short `bio`, Instagram) |
| This week in the Squad | `recurringEvents` |
| On the horizon | collaboration deadlines plus `upcomingDeadlines` |
| How we work | `waysOfWorking` |

## Add an idea
Add an object to `ideas`. Only `id`, `title` and `series` are required. Leave anything you don't know blank; never guess a date or credit.

```js
{
  id: 'unique-idea-id',
  title: 'Idea title',
  series: 'reels',             // must match an id in `series`
  credit: ['First name'],      // who suggested it; [] if unknown
  date: '2026-11-18',          // when it was suggested; '' if unknown
  summary: 'One or two sentences.',
  titleNote: '',               // e.g. 'Working title'
  howItWorks: [],              // numbered steps
  guidance: [],                // "Before you film" rules (privacy, permissions)
  variations: [{ title: '', text: '', credit: [], date: '' }],
  notes: [],                   // "From the conversation"
  altNames: [],                // other names considered
  questions: [],               // question bank, each with a Copy button
  stage: '',                   // idea, filming, editing, published ('' = idea)
  lead: '',                    // the lead; co-leads joined with ' & '
  dueDate: '',
  discussionUrl: '',           // Production discussion: the Creator Circle thread's Disco link
  reelUrl: ''                  // the published Instagram Reel
}
```

Ideas dated after a visitor's previous visit get a **New** badge (stored in their browser only).

## Add a collaboration
Add an object to `activeCollaborations`:

```js
{
  id: 'unique-project-id',
  ideaId: '',                   // optional: links the project to an idea ("See the format")
  title: 'Approved project title',
  description: 'Approved public description',
  status: 'idea',               // idea, casting, filming, editing, published; null = unverified
  thumbnail: '',                // approved public HTTPS image URL; blank shows a placeholder
  submissionDeadline: '',       // YYYY-MM-DD
  instructions: '',             // what contributors need to film (required for casting)
  discussionUrl: '',            // project-specific Disco discussion
  publishedReelUrl: '',         // verified public Reel URL
  participatingSpecialists: []  // approved public names
}
```

Project IDs must be unique across both lists. Use `casting` only when a project actually accepts participants. Casting with a past deadline is hidden automatically. A blank deadline shows "Deadline not announced." Dates are calendar days in `timeZone` (America/Phoenix), and a deadline stays open through that date.

## Publish a completed Reel
**In the app (Dec 23, 2026):** coordinators open Coordinator tools → **Made by the Squad** → **Add a published Reel**.
They paste the Instagram link and add a title, a line about it, who it features (first names from the caption, in its
order) and, optionally, the date and a cover. It shows in Made by the Squad for everyone right away, after the Reels
built into `content.js`, with Watch and Share with caption. Edit, **Hide** (off the page, the row stays) and **Show**
are on the same tab; nothing is deleted.

- **Where it lives:** the "Made by the Squad" tab of the Creators Club program sheet (created on first use), one row per
  Reel: ID, Status (Published or Hidden), Title, Instagram link, Description, Featuring, Posted, Cover, Last updated,
  Updated by. Coordinators can edit it there too.
- **Checks (Apps Script, `adminMade` in `club.gs`):** coordinator password and code, as for every coordinator action;
  an instagram.com Reel or post link, stored without tracking; a title; no second row for the same post (a hidden one
  says to Show it instead); text stored as text, never a formula.
- **Cover:** the page crops the chosen image to 4:5 and makes it a small JPEG (360×450, under 45,000 characters of image
  data), kept in its cell. No Drive file, no link, nothing hotlinked from Instagram. Leave it empty when editing to keep
  the cover it has; with no cover the card shows its play tile.
- **Reading:** `?action=made` is public (they are public posts) and returns up to 40 Published Reels. It is cached for 10
  minutes in parts, and any coordinator change clears the cache. The page shows a post once: a Reel already built into
  `content.js` (same Instagram post ID) is skipped. If the read fails, the built-in Reels show as before.

#### Release record (Dec 23, 2026): Made by the Squad in the app

- **Approved** by Taylor on Dec 23. Pages `5829898..c74dee8` (cache `20261223-2`, with the Kristin release record and the
  Graduation Edition and ’Twas the Night Before Welcome Hours cards), pushed from Terminal in `~/totsquad-push`; the
  pushed content matches the tested version exactly. Apps Script **Version 60** on the existing deployment (same URL,
  Execute as Me, Anyone), made from the repository's `club.gs` and `upload.gs`: the editor's files matched the repository
  before the change and after it (SHA-256).
- **Checked in production**, read-only (no test Reel added): `?action=made` answers `{ ok: true, reels: [] }` signed out;
  Photo Bucket and casting still answer, Reels stays locked signed out. Made by the Squad shows eight Reels, the two new
  ones last with their covers and post links; nothing scrolls sideways. In the Hub, Coordinator tools → Made by the
  Squad opens with "No Reels added here yet." The first read created the empty "Made by the Squad" tab in the program
  sheet.
- **Checks:** 64 page and 18 Apps Script test groups, validate-content and syntax checks, on each commit.
- **Rollback:** Apps Script: Manage deployments → edit → Version 59 (the page then shows only the built-in Reels and the
  tab's actions report an error). Pages: `git revert --no-edit c74dee8 && git push`.

**In code:** move the project to `completedCollaborations`, set `status: 'published'` and add its verified `publishedReelUrl`. Both are required before the Published label, Watch the Reel link and Share flow appear. Use the plain Reel link (`https://www.instagram.com/reel/CODE/`) without the `?utm_source=…` tracking part.

For the cover, save a 4:5 image (e.g. 448×560 JPG) in `images/` and set `thumbnail: 'images/your-file.jpg'`. Don't hotlink Instagram image URLs; they expire. The validator flags a missing file. Set `ideaId` to link the card to its Idea Bank format.

## Events, people and resources
- **Recurring events:** `weekday` is 0 (Sunday) to 6 (Saturday); the next date is calculated automatically. Use `weekday: null` with a `scheduleNote` when there's no fixed day. `time` is free text, e.g. `'12 pm MST'`.
- **Featured specialists:** first names only, as approved. Optional `expertise`, `location`, `photo` (https), `spotlight`, `link` and `instagram` (`'handle'`, `'@handle'` or an instagram.com profile link; shown as an @handle link on the squad card). Add a handle only with that specialist's OK. Matching is by name against idea and `waysOfWorking` credits.
- **One name and one face per person (Dec 27, 2026):** older records keep the name they were saved with ("Taylor V.",
  "Kristin"); the page shows them by the person's full name in What's new, idea credits and leads, discussions, casting
  calls' Posted by, the Reels tracker, video pitches and project teams. "First L." becomes a full name only when exactly
  one known person fits (same first name, same start of the last name); a first name alone only through the person who
  claimed it in Meet the Squad (nicknames make first names unsafe: "Aly" isn't "Aly J."). Otherwise it stays as saved,
  never guessed. Known people: the yearbook portraits (Photo Bucket, Meet the Squad, "Hub profile photo"), Meet the Squad
  claims and bios. Signed out, names stay "First L." (the public credit standard). Publication credits ("Featuring …")
  stay as the caption gives them, and Coordinator tools still show each record's saved name. No record changes.
  - **Faces:** a person's yearbook portrait is their face on Meet the Squad, What's new and B-roll folders. Until it
    arrives, or when there's none, the Meet the Squad photo (`photo`), else the initials or icon. The portraits come from
    the Photo Bucket's existing public list and previews (`?action=photo-library`, `?action=photo-thumbs`); nothing new on
    the server.
  - **Matched by hand:** when the saved name and the yearbook's differ (Aly's records say "Aly Gilles", her portrait
    "Alyson Gilles"; Taylor, Dec 27), `portraitMatches` in `content.js` maps "First L." to the portrait's photo ID, and
    `portrait` on a Squad card does the same for that card. No full name goes in the file; only approved portraits count.
    The name shown stays as saved.
- **Deadlines:** for approved public events, add `{ id, title, date: 'YYYY-MM-DD', url: '' }` to `upcomingDeadlines`.
- **Resources (the Toolkit in code):** tiles that all open inside the Creators Club (Brand & voice, Starter guide, Before you share, Upload clips, B-roll library, My drafts, plus `resources` in `content.js`). Add pages in this site only (`page`) with a short `desc` and an `icon`; outside links don't belong in the Toolkit.
- **Reels tracker & content calendar:** `reelsTrackerUrl` links the Reels – Status Report sheet. `contentCalendar` is a copy of its rows (title, lead, date, status, Reel link) shown in the Content calendar panel; update it when the sheet changes.
- **Drive home:** everything lives in **Creators Club (For Baby Specialists)** (copied from Tot Squad Social Media on Nov 21, 2026). The Creators Club script swaps any original Drive ID for its copy (`moved()`), and `MENTOR_KEY=… node scripts/relink-drive.cjs` does the same for the site's links.
- **Reels page data (`reels-data.js`):** a public copy of the Reels – Status Report sheet (titles, leads, status, dates) for the public pages. It never holds briefs, "Future ideas" rows or Drive folder links: signed-in creators read those live from the Creators Club script. Refresh it with `MENTOR_KEY='<coordinator password>' node scripts/sync-from-google.cjs`. Videos stay in Drive.
- **Idea Bank (creators only):** ideas live in the "Creators Club ideas" sheet and load only after sign-in. Signed-in creators edit the ideas credited to them; coordinators edit every idea; every pitch is added there right away marked "Just pitched". Keep `ideas` in `content.js` empty: that file is public (the validator checks).
- **What’s new (creators only):** the landing page’s What’s new list shows the latest pitches, idea edits, finished videos and B-roll and pitch-box ideas. Applications aren’t listed: only coordinators see applicants. It reads the "Creators Club activity" sheet in the Creators Club folder; delete a row there to remove it from the feed.
- **Open casting call (Send your video):** a project with `openCall` in `content.js` gets a guided, no-password Find the toy → Film it → Send it flow on its casting card. The script only accepts videos for titles listed in `OPEN_CASTING` (apps-script/upload.gs; posted calls can ask for photos too, see below), saves them to that project's folder under the sender's name, and never returns a Drive link. To open or close a call, update both.
- **Example for a posted call (Dec 10, 2026):** calls posted on the site come from the Casting calls sheet, which has no example column. To give one a Watch an example link, add its call id and a public link to `callExamples` in `content.js` (first: Meet the Squad: Graduation Edition). Removing the line takes the link down; no Apps Script change.
- **Casting calls creators post:** any creator signed in with their own password (or a coordinator) can post a casting call from Casting now, My ideas or an idea in the Idea Bank. Calls live on the “Casting calls” tab of the Creators Club program sheet (`call-save`, `call-status`, `?action=casting` in apps-script/upload.gs). *Creators Club only* calls are live right away for signed-in creators and take uploads only with a sign-in. *Public* calls are live for the Club right away and appear on the public page (no-password uploads) only after a coordinator approves them in Coordinator tools → Casting calls; a creator’s edit to the wording sends an approved call back for approval. Posting from your own idea moves it from Idea to Casting. Signed-out visitors get approved public calls only, with the poster’s first name; reading never creates a sheet or tab.
- **My ideas:** replaces My drafts. Ideas credited to you or led by you, grouped by stage, your casting calls with their status and response counts, and pitches saved on this device. A summary card sits on the dashboard.
- **Pitch an idea to the Squad:** the landing page's "Have an idea for a Squad Reel?" dialog (signed-out visitors, no password) adds a row to the "Squad pitches for review" sheet in the Creators Club folder for Sarah and Taylor to review. These don't appear in the Idea Bank until someone adds them (Status: Added to Idea Bank).
- **Apply to the Creators Club:** the landing page's form (no password) adds a row to the "Creators Club applications" sheet. Applicants give an email or Instagram handle so a coordinator can reply; only coordinators can read applications (Coordinator tools > Applications). Set Status to Approved (that adds them to the roster), add them to the Creator Circle in Disco and send them the creator password privately. Applying never grants access by itself.
- **Sign-in and the creator password:** the landing page is open to everyone. Mark member-only parts of `index.html` with `data-mentor` and signed-out-only parts with `data-public`, but remember hiding is not protection: anything private must come from the Creators Club script after sign-in, never from a file in this repo (the repo and site are public). Members sign in with their full name and their own password. The shared creator password (`MENTOR_PASSCODE` in Script properties) only opens "Set up your password" for new or reset members; it can't sign anyone in or read any data, wrong guesses are capped, and coordinators change it in Coordinator tools > Settings. Never put a password, or a hash of one, in this repo.
- **Submissions:** `submissionFolderUrl` is the Google Drive folder the Submit form and the resources list link to.
- **Disco:** `discoUrl` is the Social & Sharing chat channel; `appUrl` keeps the embedded-app URL; `submissionInstructionsUrl` is the Disco message with upload-folder instructions. Review screens route to the project's or idea's `discussionUrl` when one is set. Nothing is ever submitted automatically.

## Check your edits
```sh
node scripts/validate-content.cjs   # catches bad dates, links, duplicate ids, unknown series
node tests/content.test.cjs
```
GitHub runs both on every push. If the check fails, the error says which entry to fix.

GitHub Pages publishes `main` whether or not GitHub's checks pass, so run them before you push. To make that automatic, turn on the pre-push check once per copy of the repository: `git config core.hooksPath .githooks`. A failing check then stops the push (and the deploy) until it's fixed. It needs Node: on a computer without Node it stops the push and says how to install it, rather than letting untested changes through.

## Drafts and sharing
- **Pitch** uses a concept template (hook, shot list, series, lead) and can start from an Idea Bank idea ("Build on this").
- **Join** shows eligible casting projects.
- **Submit** supports a project or general content, with link, caption (2,200-character counter), credits, accessibility notes and a permission check.
- **Share** builds messages only for verified published projects.

Each flow is two steps: Write, then Review & copy. Drafts save automatically as you type, and the saved-drafts panel shows each draft's title and save time. Submit links to `submissionInstructionsUrl` for upload-folder instructions. The review screen links to the project's or idea's discussion (falling back to the Social & Sharing chat) with a three-step paste-and-send handoff; nothing is submitted automatically. Each workflow has its own localStorage key; older drafts remain accessible. If storage is blocked (e.g. in an iframe), drafts stay in memory for the session and copy/download still work.

## Embed in Disco
Standalone URL: https://t-vanderwolk.github.io/totsquad-social-sharing/

Embed URL: https://t-vanderwolk.github.io/totsquad-social-sharing/?embed=1

```html
<iframe
  src="https://t-vanderwolk.github.io/totsquad-social-sharing/?embed=1"
  title="Tot Squad Social & Sharing"
  width="100%"
  height="2400"
  style="display:block;width:100%;height:2400px;border:0;"
  loading="lazy"
></iframe>
```

Embed mode switches to Disco's white background, hides the header, breadcrumb and footer Disco already shows, and uses the full column width. Links to tot-squad-hub.disco.co open inside Disco (`target="_top"`); other links open a new tab. The page lives in Disco as the Creators Club Custom Page (sidebar stays open). In its 723px column the home page is about 4,300px tall and the Idea Bank about 5,300px; set the embed height to fit the home page.

## Preview and verify
Run `python3 -m http.server 4173` from this directory, then open http://127.0.0.1:4173/ and http://127.0.0.1:4173/?embed=1. Check 1440px, 768px and 375px widths, the four flows, Idea Bank filters, idea dialogs, Build on this, save/reload, copy/download, Escape/focus return and a real iframe. Use test-only fixtures locally; never commit fictional campaigns into `content.js`.

## Deploy
GitHub Pages deploys from `main` at `/ (root)`. No build step. Push to `main`, wait for Pages and the Checks workflow, then verify the live page (use `?v=COMMIT` to bypass a cached version).

### Temporary suspension and restoration (Dec 18–21, 2026)

The Creators Club was taken offline on Dec 18 and restored unchanged on Dec 21, 2026. Two settings do it, and nothing is deleted:

- **Website:** GitHub Free serves Pages from public repositories only. Making the repository private (or Settings → Pages → source None) takes the site and the Hub embed offline. To restore: repository public (or a paid plan), then Settings → Pages → Deploy from a branch → `main` / `(root)` → Save, and wait for "pages build and deployment".
- **Backend:** in Apps Script, Deploy → Manage deployments → edit the **existing** web app deployment → Who has access: *Only myself* to suspend, *Anyone* to restore. Keep the version; the URL in `content.js` stays the same. Never archive it or create a new deployment for this (a new deployment means a new URL).

Video pitches, Drive sharing, sheets and member accounts are left as they are. Saved sign-ins keep working after a restore.

Restoration checks (Dec 21, read-only, no test records): same commit and cache version as before; all five pages and the Hub embed load; member and coordinator views, Idea Bank, casting calls, video pitches (switch still on), B-roll library, Photo Bucket and yearbook, the Reels feed, upload dialogs and notifications work; phone width has no sideways scrolling; signed-out requests for member data are refused; no Drive file changed during the suspension.

## Public-data boundary
Everything in this repository and page is public. Idea details and first-name credits are shown by decision of the hub owner. Never add client information, specialist locations or contact details, private mentor information, internal scoring, confidential planning, confidential folder URLs, API keys or credentials. Draft contents stay in the browser until the user copies or downloads them.

## Creators Club 2.0 (Nov 2026)

Two levels: **the Squad** (open to every specialist: casting, guides, B-roll, Made by the Squad, no sign-in; the Idea Bank is for signed-in creators) and **the Creators Club** (by application; commitments from the Creators Club guidelines in `content.js` → `clubGuidelines`: at least 1 feed post a month and 1 story a week, plus a brief every other week).

- **Front end:** `club.js` adds the member dashboard (current brief, log a feed post or a story, my commitments, contributions, pause/rejoin requests) and Coordinator tools (Applications, Roster, Briefs, Content, Participation, Analytics, Settings). The expanded Apply form lives in `script.js`.
- **Back end:** `apps-script/club.gs` (add it next to `upload.gs` in the same Apps Script project). Data is in the **Creators Club program** spreadsheet in the shared drive (tabs: Members, Weekly briefs, Submissions, Settings), created on first use. Applications stay in **Creators Club applications**; new columns were appended after Notes. Nothing is ever deleted: statuses change, rows stay.
- **Claiming names (before launch):** each current Squad member signs in once with the creator password, picks their first name from the Squad list, adds their last name and sets a password. That claim is stored on the Accounts tab; their Members row (and posts logged under the first name) switch to the full name, and ideas credited to the first name become theirs to edit. Coordinator tools → Roster shows who has claimed.
- **Guidelines:** a toolkit panel anyone can read; applicants and creators setting up their password agree to them.
- **Sign-in:** one box on the landing page: full name + own password. The shared creator password only sets up a creator's own password (and their bio for Meet the Squad); the coordinator password (the `coordinatorCode` row on the Settings tab of the program sheet, or `COORDINATOR_PASSCODE` in Script properties) signs in a coordinator, who is also a creator and also sees Coordinator tools. The page never holds the coordinator password's value or hash: the script checks it (`coord-login`) and again on every coordinator action.
- **Statuses:** applications Submitted / Under Review / Approved / Waitlisted / Declined; members Active / Paused / Needs Check-In / Inactive / Alumni; briefs Draft / Published / Archived; submissions Submitted / Counted / Needs changes.
- **Participation:** a month is met with `requiredPosts` feed posts (reel, carousel or collab) and a week (Monday–Sunday) with `requiredStories` stories. Only whole weeks/months after joining count. Reminder/check-in thresholds are on the Settings tab. Older `themed`/`flexible` submissions read as feed posts. Standing (On track / Reminder / Needs review) is a suggestion; only coordinators change a member's status.
- **Tests:** `node tests/apps-script.test.cjs` runs the backend workflows against in-memory sheets.

## Idea Bank: writers' room and production room

The Idea Bank is the writers' room; the private Creator Circle in Disco is the production room. Opening an idea shows:

- **💡 Original concept**: the creator's summary, credit and date. Only the credited creator or a coordinator can change it.
- **🎬 Production**: who had the idea, the lead, the stage (Idea, Casting, Filming, Editing, Published), and only the links that work: the
  creative discussion, the Creator Circle thread, the linked casting call and the published Reel. At the Idea stage with no thread it says
  "Still in the writers' room!".
- **✍️ Working concept**: the evolving hook, steps, filming rules and notes. The credited creator, the lead(s) and coordinators edit it.
- **💬 Creative discussion**: threaded comments. Members post, reply, reply to replies, edit and delete their own, and
  show or hide reply groups. Threads are newest first, 20 at a time ("Show earlier conversations"). Deep threads stop indenting
  (after three levels, two on phones) and show "↳ Name" instead. Unsent text survives errors and re-renders.

**Backend** (`apps-script/upload.gs`, POST, signed-in creators and coordinators only):
`discussion-list` { ideaId, cursor }, `discussion-add` { ideaId, parentId, body, requestId }, `discussion-edit` { id, body, expect },
`discussion-delete` { id }, and `idea-lead` { id }. Comments are rows in the private **Creators Club discussions** sheet
(created next to the other Creators Club sheets on the first comment). The author always comes from the sign-in.
Replies must point at a comment on the same idea. Deleting is a soft delete, so replies stay. Coordinators can remove any comment.
A repeated `requestId` never posts twice. `GET ?action=ideas` also returns `counts` (live comments per idea).

**Earlier build-ons** (`buildOns` on an idea) are never deleted. They show as top-level comments with stable IDs (`bo-…`) and can be
replied to. The first comment copies them into the discussions sheet. Running it again (`runMigrateBuildOns()` in the editor, or
Coordinator tools `admin-discussion-migrate`) adds nothing. Older pages' `idea-build` now posts a comment, and commenting never makes anyone the lead.
Leading is its own button ("Lead this idea" / "Co-lead this idea").

**Production threads** are made by hand. Disco has no thread API here, and nothing syncs.
1. Name the thread `🎬 PRODUCTION | <Reel title>` in the Creator Circle. The idea's **Set up the production thread** copies the name and a
   starter message that links back to the idea (`ideas.html#idea=<id>`) and its casting call (`index.html#call=<id>`).
2. In Disco, open the message's ⋮ menu, choose **Copy link** (`…/channel/<id>?streamMsgId=…`), and paste it into **Production discussion link**
   with Edit idea. Only Tot Squad Disco links are accepted, and the script checks again. A channel link without a message opens the Creator Circle
   and names the thread to look for.
3. The link is kept through every stage change, including when a casting call moves the idea to Casting.

Deep links open the site itself, not the Disco page around it. In Disco the embed always opens its own start page, so links in
threads go to the standalone site, where members sign in once on that browser.

Open casting calls are for every Tot Squad specialist, so their filming directions must stay complete on the casting call itself.
Private thread content is never copied to the public page. Videos still go through the casting call's upload.

## Private projects (Dec 2026)

Members can keep an idea private and work on it with people they invite. It reuses the Ideas sheet, the idea dialog, the creative discussion and the ideas endpoint; there are no new sheets, columns or pages.

- **What makes it private:** `visibility: 'private'` and a `team` ({ owner, members, invites }, by account ID) inside the idea's JSON. Only the server sets them: `idea-save` ignores both, and the `team-invite`, `team-answer` and `team-change` actions change the team.
- **Who sees it:** its owner, accepted collaborators and authorized coordinators (`canSee` in `apps-script/upload.gs`, checked on every idea, discussion, casting and team request). Everyone else gets "not found", even with a known ID. Pending invitees get a short summary (title, who, note) in the `ideas` reply's `invites`, and nothing else. Coordinators see every private project for oversight but aren't on its team, aren't invited and don't get it in My active projects.
- **What members are told:** "Private collaboration: This project is visible only to you, your accepted collaborators and authorized Creators Club coordinators."
- **Kept out of shared places:** the Idea Bank grid, production board, discussion counts, the shared activity feed and casting-call links. A casting call can't link to a private project in this release. Sharing a private project to the Idea Bank isn't built (deferred).
- **Older pages:** only a page that sends `private=1` with `?action=ideas` receives private projects. A cached older page gets exactly the reply it always did, so it can't show or save over one.
- **Team size:** 20 people in all, the owner included. A waiting invitation holds a place; declining or withdrawing frees it. Checked on the server under the script lock.
- **Adding an idea** offers Share with the Idea Bank (the default), Keep it private, or Keep it private and invite people. **On a shared idea**, its owner or lead sees *Invite collaborators* and everyone else *Work on this privately*; both start a new private project linked by `basedOn`, and the shared idea stays as it is.
- **Leaving or being removed** ends access on the next request. Unsaved form text stays in memory for the tab only. Signing out, or signing in as someone else, clears everything loaded for the last account; nothing private is written to the device.

### Turning it on, and rolling back

The switch is the script property `PRIVATE_PROJECTS`. Until it is `on`, the server refuses to start a private project or send an invitation, whatever a request says, and the page offers neither.

1. Deploy `apps-script/upload.gs` as a new version of the existing web app deployment (same URL). Leave `PRIVATE_PROJECTS` unset.
2. Check that shared ideas, discussions, casting calls and the activity feed work as before.
3. Publish the page (merge to main and push).
4. Set `PRIVATE_PROJECTS` to `on` in Project Settings → Script properties. Nothing needs redeploying.

**Rollback.** To stop new private projects, set `PRIVATE_PROJECTS` to `off`: existing teams keep their projects and can still answer, leave and remove. To undo the page, revert its commits and push; the older page never receives private projects. **Once a private project exists, never roll the web app back to a version from before this change:** those versions send every idea to every member. If the server must go back, first move private rows out of the Ideas sheet, or roll back only to a version that includes this change.

## Video pitches (Dec 2026, live since Dec 16)

An optional short video on a shared idea or a casting call: the creator, a lead or the host explains it out loud. A
planning resource, not finished content. Full decisions and the release plan: section 25 of the assessment doc.

**Reused, not rebuilt:** the file picker, the resumable upload (progress, resume, Retry, "it uploads when you save"),
Drive's player in the Watch dialog (nothing loads until Watch, no autoplay), the idea and call dialogs and forms, the
server's visibility checks (`canSee`, `ideaOut`, `callOut`), contributor folders and tags, the casting folders'
link permission, the `PRIVATE_PROJECTS`-style switch, and coordinator editing. New: one Drive folder, one JSON field,
one sheet column, four script actions, a form block, a card label and a Watch the pitch line.

- **Who:** on a shared idea, its credited creator, its lead(s) and coordinators; on a call, its poster and
  coordinators. The uploader is the presenter. "Suggested by", the lead, "Presented by" and the call's host ("Posted
  by") are kept apart, as they may be different people. Coordinators can replace or remove any pitch, but that never
  stands in for the presenter's consent to reuse it.
- **On the page:** a small "Watch the pitch" label on Idea Bank cards (part of the card, which opens the idea); Watch
  the pitch under the written concept, and on a call's card and beside its instructions, apart from Watch an example
  and what was sent in. No video, nothing shown.
- **Adding one:** an optional block on Add an idea, Edit idea, Post and Edit casting call (text in
  `content.videoPitch`), with this notice before choosing a file: "Video pitches are intended for sharing with the
  Squad. Anyone who receives a forwarded video link may also be able to view and download the recording. Only upload content you're
  comfortable sharing." One video, up to 500 MB (other uploads keep their limits); 30 to 90 seconds is guidance. The
  words always save first; a failed upload keeps its row with Retry, and a video that uploaded but didn't attach is
  attached by Save changes (never uploaded twice). Replace; Remove (with a confirm that another
  idea or call keeps the video).
- **A call from an idea:** Use the idea's video pitch / Upload a new one / Continue without. "Use" points at the same
  file and is offered only to the person in the video; the script checks again.
- **Private projects:** none. The block isn't offered, the script refuses, a private project never sends one, and a
  shared idea can't become private (Work on this privately starts a new project without the pitch).
- **Signed out:** no pitch, file ID or link, even on public calls. Reading and answering casting calls is unchanged.
- **Never counted:** not a casting submission, B-roll, a commitment or published content (`upload-done` skips the
  folder; its name is reserved).

**Access model** (approved by Taylor, Dec 15, 2026, as an interim model for shared ideas and casting calls):
- **Folder:** "Video pitches" at the top of the Creators Club shared drive, made by the script on the first upload,
  with one subfolder per presenter (full name, like other contributor folders, seen only by shared-drive members).
  Neither has any link permission; a shared drive has no link sharing of its own to inherit.
- **Files:** an upload sits there with no link until it's attached. Only then, after the script checks it's that
  upload's file (folder, one-time tag, type, size), does it get one permission: reader, anyone with the link, not
  discoverable. That opens that file only, never its folder or other files.
- **What a link shows:** a neutral name ("Video pitch 2026-12-15.mov") and description; who it's by is in tags only the
  script reads.
- **Who gets IDs:** signed-in members who can see the entry, and coordinators. The script checks every request.
- **Unlisted, not secure:** someone sent a link can watch without signing in until its link is turned off. The site
  never calls pitches private or members-only.
- **Turning links off:** when nothing uses a file (replaced, removed, its idea deleted), the script removes its link
  permission; the file stays. Removing a pitch turns the link off first and changes nothing if Drive doesn't confirm.
  A replaced or deleted entry's link that won't turn off goes on a list (`VIDEO_PITCH_UNSHARE`), is retried on every
  pitch request, and the page says so. A video another idea or call still uses keeps its link.
- **Checking:** `checkVideoPitches()` (editor) lists every file, what uses it and whether its link is really on in
  Drive, and marks any mismatch "PROBLEM". It changes nothing else.

**Switch and emergency procedure:** pitches work only while the script property `VIDEO_PITCHES` is `on` (off until
set). Change it only with the editor functions below, never in Project Settings → Script properties: editing that
page with this many properties once wiped them all (`.qa/incident-2026-11-25.md`). In an emergency, run `turnOffVideoPitches()` in the Apps Script editor. It does both things: the switch goes off,
so no pitch is accepted and no pitch link reaches any page, and it removes the link permission from every file in the
Video pitches folder, so forwarded links stop working. It touches nothing outside that folder (B-roll, casting
submissions, the Photo Bucket and everything else stay as they are), deletes nothing and keeps every reference. It
logs anything Drive didn't confirm: run it again until nothing is left, then `checkVideoPitches()` should show every
link off. `turnOnVideoPitches()` switches back on and restores links only on files still in use.

**Records:** an idea's pitch is `videoPitch` in its JSON (Ideas sheet); a call's is the **Video pitch** column at the
end of the Casting calls tab (JSON), added the next time a call is saved. Pages can't set either.

**Backend** (`apps-script/upload.gs`, POST, signed in, switch on): `video-pitch-start`, `video-pitch-attach`,
`video-pitch-remove`, `video-pitch-reuse`.

**Version 59 and compatibility:** no migration (the folder and column appear when first needed; nothing is copied or
duplicated). The live pages never call the new actions and ignore `videoPitch`; with the switch off, Version 59 behaves
as Version 58 apart from `videoPitches: false` in the ideas reply, the reserved "Video pitches" name (no call or
collaboration upload can use it), and an empty **Video pitch** column added at the end of the Casting calls tab the next
time a call is saved. Version 58 reads the tab by header and keeps
`videoPitch` when ideas are edited. Private-project protections are the same in both.

**Release sequence** (followed for the Dec 15–16 release; Taylor's approval first; stop and record any failed check):
1. Check production: GitHub main and the live pages, Apps Script Version 58, ideas, calls, uploads, private projects.
2. Apps Script: paste `upload.gs`, Deploy → Manage deployments → edit → New version (59), same URL. Leave
   `VIDEO_PITCHES` unset (off).
3. Check the live pages against Version 59: ideas, calls, private projects, uploads, B-roll and Photo Bucket as before;
   signed out and signed in get no pitch.
4. Drive checks with an authorized, nonsensitive test recording (section 25.13): set `VIDEO_PITCHES` to `on`, attach,
   play, open the forwarded link signed out, remove the last reference, confirm the link is revoked, confirm a shared
   reference keeps playing, and confirm the folders and other files aren't reachable. Then remove the test entries'
   pitches (turning their links off) and close or delete the test entries.
5. Publish the pages (merge to main and push).
6. Check production in every role on desktop, phone and the Hub.
7. Release record here and in section 25.

**Rollback:** run `turnOffVideoPitches()` (links off, nothing sent); revert the pages (`git revert` the branch's
commits, push); then Version 58 in Manage deployments if needed. Nothing is deleted, private projects are unaffected
throughout, and links stay off because Version 58 never shares a pitch.

**Checks:** 63 page and 17 Apps Script test groups, validate-content and syntax checks. The video pitch tests cover
roles, unauthorized and signed-out attempts, the switch, checked attach, neutral names, one file shared, removal that
fails closed, retried link removal, link-state checks, reuse consent, private projects and never counting, with 20
deliberate breakages each caught. The Drive permission calls are simulated in tests: their real behaviour is checked in
step 4.

#### Release record (Dec 15–16, 2026): video pitches live

- **Deployed:** Apps Script Version 59 (Dec 15, 4:40 PM, same web app URL; only `upload.gs` changed, checked
  byte for byte against the release commit; no new Google permissions). Pages: `feature/video-pitches-final`
  (`9f96412` reviewed + `9c92b59` wording + `775bc7a` notice, cache `20261215-4`), pushed Dec 16, 8:53 AM. Switched on
  Dec 16, 3:42 PM with `turnOnVideoPitches()`. Main is now `fe7f755` (cache `20261216-2`), with that day's unrelated
  page updates on top (a new Made by the Squad Reel, the Part 2 cover, Wanted shots stills).
- **Order:** Version 59 with the switch off → the old pages checked against it (signed in and out, ideas, calls, My
  work, B-roll, Photo Bucket, pitch actions refused signed out) → switch on only for the Drive checks, run from the new
  pages served on Taylor's Mac (`localhost:4174`, an origin Version 59 already allows) so members never saw unfinished
  screens → cleanup → switch off → pages pushed and checked with the switch off → switch on → production checks.
- **Real Drive checks** (one generated 5-second test clip: no people, audio or metadata; one TEST shared idea; one TEST
  Creators Club-only call; nothing sent to Specialists):
  - Video pitches folder and the presenter folder: no link permission, only the shared drive's three organizers;
    signed out, both hit Google's sign-in.
  - An upload not yet attached: link off in Drive, sign-in wall signed out.
  - Attaching added exactly one permission: reader, anyone with the link, not discoverable (Drive: unlisted).
  - Watch played it (Drive's player, loaded only on Watch, gone on Back).
  - What a forwarded link shows signed out: the file name ("Video pitch 2026-12-15.mp4"), the description ("Tot Squad
    Creators Club video pitch") and the video, **which can also be downloaded**. No names, emails, folder IDs or tags.
    The member notice now says "view and download".
  - Reuse on the call: the same file, no copy (one file, two references).
  - Removing the call's reference kept the link (the idea still used it); removing the last reference turned the real
    link off (signed out: sign-in wall; Drive: not used, link off).
  - Emergency switch: `turnOffVideoPitches()` turned the external link off and the app sent no pitch or file ID and
    refused uploads; B-roll (81 at the time), Photo Bucket and casting were unchanged; `turnOnVideoPitches()` restored
    only the in-use link.
  - Signed out, the Club-only call and its pitch appeared nowhere.
  - Failure handling: the attach failure was **simulated** in the test page only (the page's request held back once):
    the idea was kept, no link was made, and Save changes attached it. A real Drive refusal can't be caused safely in
    production; it is covered by the automated tests (fail-closed removal, retried link removal) and by
    `checkVideoPitches()`. Signed-out checks were cookie-free requests from Chrome (no Google sign-in sent).
  - Found and fixed: after an upload that didn't attach, the message offered "Retry next to it", which that row doesn't
    have. It now says "Save changes to try again." (`9c92b59`).
- **Cleanup:** the TEST idea deleted from the page (Idea Bank back to 25); the TEST call closed (0 responses, no pitch).
  It stays as a closed row on the Casting calls tab, seen only in its poster's My work (Published and closed) and the
  coordinator list; removing it would be a manual sheet edit, so it was kept. The test clip stays in the Video pitches
  folder with its link off (no automatic deletion). Three What's new rows the test records created (added, updated by
  the attach retry, posted a casting call) were removed from the Creators Club activity sheet by hand with Taylor's OK,
  after checking they were the last three rows; genuine Specialist activity is unchanged (the feed ends with the same
  entry as before the test). Bell badges reconcile on their own; anyone who opened the Hub between about 6:29 and
  6:39 PM on Dec 15 may have seen up to three TEST lines. No participation, submission count, content history or
  recognition changed.
- **Production checks** (Dec 16, view only, no new test content): with the switch off the new pages showed no pitch
  block; switched on, Add an idea and Post a casting call show the pitch block and notice in the Hub; signed out, no
  pitch, file ID or link in any reply, the four pitch actions refuse, no player loads; non-members still send to
  Graduation Edition with no sign-in; B-roll library (107 clips), Photo Bucket and calls unchanged;
  `checkVideoPitches()` shows one file, not used, link off. Phone layouts and the private-project case were checked
  in the previews and tests (identical code); the Hub session was a coordinator sign-in, which has no private option.
- **Known limits:** an unlisted link works for anyone who has it (watch and download) until the link is turned off;
  pitches are off on private projects; removing the kept test clip would be a manual Drive delete.
- **Safeguard:** built from the existing upload, player, dialogs, visibility checks and switch pattern; no new
  infrastructure, dependency or database; one folder, one field, one column. Rollback and emergency steps above were
  confirmed against the deployed Version 59.

## B-roll library sync

The B-roll page lists approved clips straight from Google Drive, so nothing in this repo changes when a clip is approved.

- **Endpoint:** `GET ?action=broll-library&key=…` in `apps-script/upload.gs`. Signed-in creators (their own password) and coordinators only; anything else gets `locked`. The request takes no folder ID.
- **What it reads:** every folder directly inside the **B-Roll Library** folder in the Creators Club shared drive (`ROOTS.broll`, resolved with `moved()`), one per specialist, plus any folder a coordinator adds with `addBrollFolder('FOLDER_ID', 'Name')` in the Apps Script editor (for approved footage kept elsewhere; `removeBrollFolder` takes it off). Video files only, with paging. **B-roll to review** is never read: it sits at the shared drive's top level, and any folder named like it is skipped.
- **Approving a clip:** in Drive, move the file from `B-roll to review / <Name>` into `B-Roll Library / <Name>` (make the specialist's folder there if it's their first approved clip). It shows on the page within 3 minutes, or right away with **Refresh from Drive** on the B-roll page (coordinators).
- **Titles and categories:** the file name, tidied (`B-roll - Halo.mov` → `Halo`, `Stroller - One Hand Fold.mov` → `Stroller · One Hand Fold`). The script still sends its product category (a `#category` tag in the Drive description, then words in the name; else `other`), but since Dec 2026 the page sorts clips by **shot**, worked out in the browser from the title (see "B-roll library: shot first"). The product category only picks a card's fallback drawing.
- **Thumbnails:** Drive's own short-lived thumbnails, sent only to signed-in creators. If one doesn't load (no access, or expired), the card shows its category illustration.
- **Access:** listing a clip doesn't share it. Clips open in Drive only for Google accounts the shared drive already allows; the page tells creators to contact Sarah or Taylor if Drive asks them to request access. Sharing settings are never changed by the site.
- **Check after deploying:** run `checkBrollLibrary` in the Apps Script editor (read-only); the log lists each folder, its clip count and categories.



**Who sees what (Nov 28, 2026):** every specialist, signed out, sees the approved folders and clip previews (titles, categories,
lengths, preview images) from `GET ?action=broll-library` with no sign-in. That answer has no Drive links or IDs. Signed-in
creators get **Watch**, which plays the clip in the app with Drive's own player (`/file/d/<id>/preview`), plus Open in Drive
and Copy link. Casting call videos use the same player.

## Casting call videos

Every specialist sees who sent footage for each public casting call, as "First L." with a preview image and length, on the public
casting cards (`GET ?action=cast-videos` with no sign-in). That view has no Drive links, file IDs, file names or Creators Club-only calls.
Signed-in creators see every call on their dashboard and can Watch or Copy link (`GET ?action=cast-videos&key=…`).

- It reads only the shared drive's top-level folders named after a casting call (the two open calls plus every call on the
  Casting calls tab), then one folder per sender inside each. "B-roll to review", the B-Roll Library and anything else is never read.
- Each call folder is shared "anyone with the link can view" the first time it's listed (Taylor's decision, Nov 27, 2026), so
  every creator can play the videos in Drive. The site only hands those links to signed-in creators. The send form tells
  senders that their first name, last initial and a preview show to every specialist, and that members can watch.
- The list is cached for 3 minutes. A finished upload clears it, and coordinators have "Refresh from Drive" in the videos dialog.
- To check after deploying, run `checkCastVideos()` in the Apps Script editor. It logs each call, its video count and
  whether its folder is link-viewable.
- Each file carries `who` (Dec 9, 2026): a keyed fingerprint (HMAC-SHA-256) of the call folder and the sender's folder,
  16 hex characters, in both answers. It tells the page which files share a folder and nothing else: no name, account,
  Drive ID or link can be read back from it, knowing a folder ID isn't enough to compute or match one, and the same
  person gets a different key in another call. Loose files have none. The key is random, made by the script the first
  time and kept only in its own script property `CAST_WHO_KEY`; it is never sent or logged. Deleting that property only
  makes new keys (folders still group the same way).

### Contributor folders (Dec 2026)

Deployed Dec 9, 2026, backend first: Apps Script Version 58 (the `who` key above, same deployment, ID and URL; properties
unchanged apart from the script's own `CAST_WHO_KEY`), then the pages (`0482a85..028ca7c`, cache version `20261209-2`), then
`20261209-3` (one column of folders on phones). No Drive, permission or record change.

- A call's media opens on its contributor folders, like the B-roll library: one folder per sender, with the same folder
  tile, peek images and avatar. Each tile counts what that person sent ("3 videos", "1 video · 2 photos"); the top line
  counts specialists and files apart ("4 specialists · 11 videos sent in").
- Folders come from `who`, never from the name shown: two people who are both "Jessie H." signed out, or two folders
  with the same name, stay apart. `from` is only the label (the canonical full name signed in, "First L." signed out).
  Files left loose in the call's folder stay in "Not sorted yet" and are never credited to anyone. An answer without
  keys shows each file on its own rather than guess.
- Newest activity first, and newest first inside each folder. More footage from the same person lands in their folder.
- Inside a folder: the same cards, Watch, View, Copy link and lengths as before, for signed-in members only. Watch comes
  back to that folder. The list offers See the casting call and, signed in, the shared idea it's for.
- Signed out: "First L." folders with video previews, never links, file names or photos. Nothing in Drive moves or changes.

#### Release record (Dec 9, 2026): contributor folders

- **Version 58, checked against the Release 2 pages before the page release:** every casting file in both answers has a
  16-character key, one per contributor folder and the same in both answers; the signed-out answer has only `from`,
  `who`, `sent`, `length` and `thumbnail` per file and no members-only calls. Names signed out, content history (locked
  without a sign-in) and private projects for coordinators unchanged.
- **Checked in production** (`20261209-2`) at desktop, Hub (959 px) and phone (390 px) widths, signed in (coordinator
  session) and signed out (the Hub), read-only with existing records:
  - Folders match the keys in every live call (7, 3, 2 and 3 contributors; the 13 files of one person in one folder);
    the top line counts people and files apart ("3 specialists · 11 videos sent in").
  - Video calls (Watch), the mixed call with photos (View), and Copy link inside folders; Watch comes back to its folder.
  - Focus goes to "← All folders" in a folder and back to the folder you left; "See the casting call" and the linked
    idea; the dashboard, casting cards and idea dialog open the same panel.
  - Signed out in the Hub: "First L." folders with video previews, no links or buttons, no idea link.
  - The Hub page height is unchanged (4,821 px signed in). On a phone a long name broke mid-word in two columns, so
    `20261209-3` shows one column of folders on phones (three in the Hub and on desktop, as before).
- **Not exercised in production:** a photo-only call with submissions, two people with the same "First L." in one call
  and loose files (none exist today); the fixture tests cover them. No production test content was created.
- **Checks:** 55 page and 14 Apps Script test groups, validate-content, syntax checks and pre-push, on every commit.
- **Rollback:** pages first, `git revert --no-edit 0482a85..<last commit> && git push`; then, if needed, Apps Script
  Manage deployments → Version 57. Neither version exposes anything private; with Version 57 behind the new pages, files
  show one by one instead of in folders.

## Before you share (Dec 2026)

Resources → Before you share opens "A thoughtful final check.", the last step of the learning path: Starter guide,
Shots we want, Before you film, Before you upload, Before you share. The same for every Baby Specialist, signed in or
out, in the Hub and on the site. Page-only change (`shareCheckHTML()` and `openShareCheck()` in `script.js`, `.bs-*`
in `styles.css`); the old seven-question dialog (`info.checklist`) is replaced, not kept beside it. No backend, data,
permission, sign-in or approval change.

- **The seven original questions** are kept word for word as the key question of the section they belong to
  (`BS_ORIGINAL`): content and purpose; privacy, permission and consent (three); captions and accessibility; calls to
  action and partnerships; second opinions (team review).
- **Nine sections** in the Starter guide's dialog and styles (directory, numbered sections, Back links, Creator tips):
  content and purpose, accuracy and baby gear safety, privacy, brand and voice, visuals and audio, captions and
  accessibility, captions and partnerships, the three-watch rule and asking for a second opinion. Instead-of / try
  wording pairs say it in words as well as with ✗ and ✓.
- **Drawings** (inline SVG, each described): the background check with six numbered spots, four readable-text pairs
  (size, contrast, placement clear of buttons and captions, amount of text; the interface areas are illustrative, not
  exact safe zones) and the three watches. No photos, footage or outside images.
- **Review guidance:** Squad content goes through the team's existing review; for their own posts, specialists are
  told to ask a coordinator if they're unsure whether a review applies. Nothing new is required. Members' spaces
  (Creator Circle, Squad group chat) are named, not linked.
- **The checklist:** 24 items in six groups of four, a count, a progress bar, Start over, Copy checklist and a friendly
  note when all are ticked. Items that don't apply can be ticked as reviewed. Nothing is saved, sent, tracked or
  approved, and reopening starts fresh; the dialog says finishing isn't an approval.
- **Links:** to the rest of the path, Brand & voice and the Creators Club guidelines, all in the one dialog. The
  Starter guide's link and the Resources tile still open it; Brand & voice and Before you film now point to it.
- **Open question for coordinators:** the original check's "Has the team reviewed the content before publication?"
  doesn't say which posts it covers. The check applies it to Squad content and tells specialists to ask about their
  own posts; no other approval requirement is added until coordinators confirm what applies.

#### Release record (Dec 10, 2026): Before you share

- **Deployed:** pages only, `3117e72..33842e8` (cache version `20261210-1`), pushed from Terminal. Apps Script stays on
  Version 58; no data, Drive, permission, sign-in, upload or approval change.
- **Checked in production**, read-only, with no test content:
  - Signed out (a frame with no stored sign-in) and signed in, on the site and in the Hub: the title stays "A
    thoughtful final check."; all nine sections and the checklist open without a sign-in; the seven original questions
    appear word for word as key questions; six wording swaps, 12 described drawings and the three watches display.
  - All 10 directory buttons focus their part and all 10 Back links return to the top. The five-step path opens the
    Starter guide, Shots we want, Before you film and Before you upload with one dialog open at a time; Brand & voice
    and the guidelines link out and back.
  - Checklist: 12 ticks show 12 of 24 and a half bar, 24 show the full bar and the all-done note, Start over clears
    both, and reopening starts at 0. Closing returns focus to the tile at the same scroll position.
  - Entry points: the Resources tile, the Starter guide's Before you hit record link, Brand & voice and Before you film.
  - Phone (390 px frame): one-column directory and swaps, nothing scrolls sideways.
  - Unaffected: the Starter guide (12 parts, 22 drawings, 6-item challenge), the B-roll toolkit (6 categories, 8 Most
    wanted, 24-shot checklist), the members' dashboard and My work.
- **Checks:** 58 page and 14 Apps Script test groups, validate-content, syntax checks and pre-push, on every commit.
- **Rollback:** `git revert --no-edit 3117e72..33842e8 && git push` brings back the seven-question dialog. Apps Script
  needs nothing.

#### Release record (Dec 10, 2026): example link on a posted call

- **Deployed:** pages only, `e4b8e31..7551e8d` (cache version `20261210-2`), pushed from Terminal: a `callExamples`
  entry in `content.js`, two lines in `script.js` that pass it to the call card as `exampleReelUrl`, and the cache
  version. Apps Script stays on Version 58; no data, Drive, permission, sign-in or casting call record change.
- **Checked in production** (Dec 11, read-only, no test content): the site serves `20261210-2`, and the Meet the
  Squad: Graduation Edition casting card shows Watch an example, linking to its public Instagram Reel. No other call
  gained a link.
- **Rollback:** `git revert --no-edit 7551e8d && git push` removes the link. Apps Script needs nothing.

## B-roll toolkit (Dec 2026)

The B-roll library's educational resources, for every Tot Squad Baby Specialist: the same content signed in or out,
member or not, in the Hub and on the site. The library itself is unchanged: header, clip count, Add your clips, Refresh
from Drive, the Contribute, Explore and Learn cards, contributor folders, thumbnails, previews and playback. Page-only
change (`btShotsHTML()`, `btFilmHTML()`, `btUploadHTML()` and `openBrollKit()` in `script.js`, `.bt-*` and
`.broll-toolkit` in `styles.css`); no backend, data, permission, sign-in or Drive change.

- **On the page:** where Wanted shots and Before you upload sat side by side under the folders, a compact section,
  Your B-roll toolkit, with three cards: Shots we want (what to film), Before you film (how to film it) and Before you
  upload (how to send it). Each opens in the Starter guide's dialog and styles, with a directory and Back links;
  one resource links to the next inside the same dialog (no dialogs on top of dialogs), and closing it returns to its
  card. The Learn card leads to the toolkit (`#broll-toolkit`).
- **Old links still work:** the cards carry the old anchors. Arriving from another page at `b-roll.html#most-wanted`
  (the landing page's See wanted shots) opens Shots we want; `#broll-rules` (the Starter guide's Before you upload
  link) opens Before you upload.
- **Shots we want:** six categories (Set the scene, Baby gear in action, It's all in the details, Show your
  personality, Behind the scenes, Behind the screen), then the Welcome Hours shot checklist and the Virtual Specialist
  shot list. The eight Wanted shots in `content.brollWanted` are each marked "Most wanted" where they fit
  (`BT_WANTED`); `brollWanted` itself is unchanged and still feeds the landing page. Show your personality has twelve
  drawn reactions: six reuse the Starter guide's faces (`SG_FACES`), six are new in the same style.
- **The checklist:** 24 optional ticks in four groups with a count, Start over and Copy shot list (plain text by group).
  The virtual list is separate, with its own Copy button, and never counts toward the 24. Nothing is saved, sent or
  tracked; reopening starts at 0.
- **Before you film:** the five-shot rule (one stroller fold drawn five ways), six camera movements with arrows, leave
  room for editing (with a before / action / after strip), recommended settings, the sixteen golden rules, links to six
  Starter guide lessons (they open the guide at that lesson) and the closing message. 5 to 10 seconds is a filming
  target inside the library's 3 to 15 seconds, not a new rule; the settings are suggestions, and Add your clips
  accepts the same files as before.
- **Before you upload:** the library's five rules, word for word, then Add your clips and links to the other two.
- **Pictures** are line drawings written into the page (inline SVG), each with a text description: no photos,
  footage, Drive links or outside images.

#### Release record (Dec 9, 2026): B-roll toolkit

- **Deployed:** pages only, `d881592..156ffe8` (cache version `20261209-6`), pushed from Terminal. Apps Script stays on
  Version 58; no data, Drive, permission, sign-in, upload or folder change.
- **Checked in production**, read-only, with existing records and no test submissions:
  - Signed out on the site: the toolkit sits under the contributor folders (165 px tall on desktop) and the Learn card
    scrolls to it; the three cards open their resources with no sign-in; six categories, the eight Most wanted shots,
    12 reactions, 14 and 11 described drawings, the five-shot rule, six movements and the before / action / after strip.
  - The checklist counts ticks (4 of 24), Start over clears them, Copy shot list and Copy virtual shot list both copy
    (real clicks), and the virtual list has no boxes. All six Starter guide links open the guide at their lesson.
  - Resources switch inside one dialog; closing returns focus to the card with the page where it was.
  - Arriving from the landing page at `#most-wanted` opens Shots we want and at `#broll-rules` opens Before you upload;
    the landing page's Wanted shots and the Starter guide's link are unchanged.
  - Phone (390 px frame): one column of cards, nothing scrolls sideways, tables fit, focus returns to each card.
  - Signed in, in the Hub: the same toolkit and resources under the 9 folders and 52 clips; a folder opens with its
    previews, and Watch plays a clip. Photo Bucket navigation is unchanged.
- **Not exercised in production:** Refresh from Drive (it shows only in a coordinator session, which wasn't open); its
  code is unchanged.
- **Checks:** 57 page and 14 Apps Script test groups, validate-content, syntax checks and pre-push, on every commit.
- **Rollback:** `git revert --no-edit d881592..156ffe8 && git push` brings back the Wanted shots and Before you upload
  boxes. Apps Script needs nothing.

## B-roll library: shot first (Dec 2026)

Specialists look for a kind of shot, not a person, so the library opens on every approved clip, sorted by the B-roll
toolkit's six shot categories. Page-only change (`script.js`: `brollShot`, `brollMatch`, `renderBroll`; `content.js`:
`brollShotRules`, `brollNotes`; `styles.css`: `.broll-search`, `.broll-people`, `.clip-note`); no Apps Script, Drive,
folder, file, permission, sign-in or storage change. Full decisions: section 24 of the assessment doc.

- **On the page:** a search box, then All plus the six categories (Set the scene, Baby gear in action, It’s all in the
  details, Show your personality, Behind the scenes, Behind the screen), each with a live count. All is the default.
  Behind the screen shows at 0 with an empty state for virtual Specialists (Add your clips and a link to its filming
  guidance). Choosing a category adds "What to film: … in Shots we want", which opens the toolkit at that category
  (`data-part="bt-cN"`); nothing from the toolkit is copied into the library.
- **Clips:** 24 at a time with Show more; each card keeps its preview image, Watch, Open in Drive and Copy link, and
  shows its category and "shot by" credit. Nothing plays until Watch.
- **Browse by Specialist:** the existing folder tiles, folded into one expandable section under the grid. A tile opens
  that Specialist's clips in the same grid (counts follow), with Everyone's clips to go back and, for members, Open
  folder in Drive.
- **How a clip gets its category** (`brollShotRules`, first match wins): a known subject at the start of the title
  (Personality, Behind the Scenes, Behind the Screen), then phrases anywhere in it (shoppers → Behind the scenes;
  signs and shopping cart POV → Set the scene; product box → details; fold, rotation, demo, adjusting… → in action;
  closeup, detail → details; display, aisle, walkthrough… → Set the scene). Counts are worked out on every load,
  never stored. A clip no rule fits stays under All and, for coordinators only, under **Not sorted yet**; it is never
  pushed into a category. To sort it, rename the file in Drive.
- **Naming tip** (toolkit, both upload forms): Subject - What Happens, e.g. `Stroller - One Hand Fold`,
  `Car Seat - Rotation Demo`, with brand and model when sure. Optional: no new field or step.
- **Search:** one box across the whole library: title, category and the credit the viewer can already see. Word
  endings and spacing don't matter (fold / folding / unfolding, rotate / rotation, close-up / closeup, side eye /
  side-eye, car seat / carseat). Signed out, credits are first name and last initial, so a full surname finds nothing.
- **Notes:** two short notes on cards whose titles say so: "Customers in frame. Confirm permission before sharing."
  and "Contains past promotional pricing. Verify before sharing." (`brollNotes`). They are reminders, not approval;
  the content-use guidelines still apply. Seasonal clips are found by their titles and aren't marked outdated.
- **Inventory on Dec 15** (81 clips, 10 folders): Set the scene 30, Baby gear in action 30, It’s all in the details 6,
  Show your personality 13, Behind the scenes 2, Behind the screen 0, Not sorted yet 0. Duplicate recordings stay.
- **Checks:** 61 page and 14 Apps Script test groups, validate-content (which also checks the shot rules and notes)
  and syntax checks. The page test runs the 81 real titles (with made-up names) through the counts, the four reviewed
  clips, search, signed-out privacy, coordinator-only Not sorted yet, notes, paging, filters together and sign-out.
  A browser run with real clicks checked the same path (Specialist, category, search, Clear search, Everyone's
  clips, All, Show more).
- **Filters together:** a Specialist, a category and a search narrow one another, and every count follows. What's
  active is always shown (the pressed chip, "X's clips", the search box); All, "← Everyone's clips" and Clear search
  undo them. An empty result says why: a search with matches in other categories offers **Show all N clips**; a
  Specialist with nothing in a category says so and offers the same. Show more starts again at 24 on every change.
- **Privacy underneath, not just on screen:** signed out, the server sends only short credits, titles, categories,
  preview images and lengths (no IDs, links or descriptions), and search runs on that alone. Signing out now also
  removes the signed-in list this browser keeps for an hour (`totsquad-broll-v1`: full names and Drive links).
- **Sorting is display only:** it never decides which clips are listed, who can open them or whether one may be
  published; with no rules at all the same clips, credits and links show, all under All.
- **Status:** live and in routine maintenance. No further B-roll development is planned unless a real usability
  issue comes up.

#### Release record (Dec 15, 2026): B-roll library, shot first

- **Deployed:** pages only, `8c6d9c9..27a038d` (cache version `20261215-1`), pushed from Terminal after Taylor approved
  the previews. Apps Script stays on Version 58; no Drive, folder, file, permission, identity or record change.
- **Checked in production**, read-only, with existing records and no test uploads:
  - Drive: the B-Roll Library holds 81 videos in 10 folders, the same titles as the Dec 15 inventory. The page shows
    All 81 · Set the scene 30 · Baby gear in action 30 · It’s all in the details 6 · Show your personality 13 ·
    Behind the scenes 2 · Behind the screen 0 (coordinators also see Not sorted yet 0). Folder tiles match Drive.
  - Signed out on the site (desktop, and a 390 px frame): the same counts, 24 clips then Show more, credits as
    "First L." only; the answer has only names, counts, titles, categories, preview images and lengths; no Drive
    links, Watch or Copy link; two full surnames searched find nothing; no player loads.
  - Signed in through the Hub (coordinator): the same counts, Refresh from Drive, "stroller fold" finds 9 clips from
    6 contributors; Behind the scenes with that search shows the empty result and Show all 9 clips returns to All;
    the search box's × clears it; Browse by Specialist opens, a Specialist folds it and shows their 12 clips (3 · 8 ·
    1), Open folder in Drive and Everyone's clips; the past-pricing note shows on its clip.
  - Watch plays one clip in Drive's player without autoplay; Copy link copies ("Clip link copied.").
  - Upload: both forms (signed out, and the coordinator's) open with their usual fields and the naming hint; nothing
    was sent.
  - Toolkit: a category's "What to film" opens Shots we want at that category; Before you upload shows the new naming
    tip; Behind the screen shows its message for virtual Specialists.
- **Checks:** 61 page and 14 Apps Script test groups, validate-content, syntax checks and pre-push, on every commit.
- **Rollback:** `git revert --no-edit 8c6d9c9..27a038d && git push` brings back the folder-first library. Apps
  Script needs nothing.

## Starter guide (Dec 2026)

Resources → Starter guide is one guide for every Tot Squad Baby Specialist: the same content signed in or out, member
or not, in the Hub and on the site. It replaced the old four-step `guide` panel in place; there is no second guide or
resource page. Page-only change (`starterGuideHTML()` and `openStarterGuide()` in `script.js`, `.sg-*` in
`styles.css`); no backend, data, permission or sign-in change.

- **Order:** a lesson directory, Plan your idea (the original four steps, word for word), Content Creation 101 with
  lessons 1–10 (framing, where to look, expressions, voice, hands and body, lighting, scripts and hooks, B-roll angles,
  the camera confidence challenge, common mistakes), Before you hit record, From filming to publishing, and the closing
  message. Each section has "Back to the lessons". The directory is two columns (one on phones); only the lessons are
  numbered, and Plan your idea, Before you hit record and From filming to publishing keep an open circle.
- **Pictures** are simple line drawings written into the page (inline SVG): no photos, no outside or hotlinked images
  and no community footage. Each has a text description for screen readers, and do/avoid pairs say so in words as
  well as with ✓ and ✗.
- **Tables** (Where to look, Voice, Common mistakes) wrap inside the screen on a phone; nothing scrolls sideways.
- **Lesson 7** builds on Plan your idea (the takeaway is the value, the question is the call to action). **Lesson 8**
  links to the B-roll library's Before you upload rules, which stay the only filming and permission rules for clips.
  **Before you hit record** points to Before you share for permission, privacy, captions and disclosures, and doesn't
  repeat it.
- **The challenge** is six optional ticks with a count and Start over. Nothing is saved, sent or tracked: reopening the
  guide starts fresh.
- **Getting around on a phone:** the guide is about 14,300 px tall at 390 px (17 screens, with Tools and inspiration
  folded); each lesson is one to two screens. The directory jumps to any part and moves focus to its heading, and every part ends with Back to the lessons,
  so no lesson is more than about two screens from the directory.
- **Kristin's tips (Dec 2026):** a Specialist's Instagram guide, adapted with her permission and credited by first
  name only ("With tips from Kristin"); never her full name, handle or original document. It adds, without changing the
  four-part script or any drawing: a teleprompter tip in Lesson 2; rehearsal, scroll-stopping hooks and the lead-in trick
  in Lesson 7 (now "Scripts, hooks and sounding natural"); one closing section, **From filming to publishing** (formats
  and one idea in three formats, words you'll hear, a clear profile, a local following, after you post); and one tip in
  Before you share section 7 on matching the call to action to the post's goal. Safeguards:
  - **No links.** Apps and accounts are named, not linked; the test that the guide holds no outside links still stands.
  - **Facts, features and experiments are kept apart.** Platform features are stated as checked and dated ("Checked
    December 2026"). Posting times, audio popularity, resharing intervals and engagement tactics appear only under
    **Worth testing** (inside the folded Tools and inspiration), labeled "What works for Kristin, not platform rules".
    No line claims how Instagram ranks or distributes posts.
  - **Privacy:** "Tag the store or city … never your home or your plans for the day", and "Never put client names,
    registries or private conversations into an AI tool."
  - **Recheck before relying on it:** apps, features and the eight accounts change; recheck them (and update the date)
    whenever this section is edited.

#### Release record (Dec 9, 2026): Starter guide

- **Deployed:** pages only, `d69ce58..6047b78` (cache version `20261209-4`), pushed from Terminal. Apps Script stays on
  Version 58; no data, permission, sign-in or Drive change.
- **Checked in production**, read-only, with existing records:
  - Signed out (no stored sign-in) and signed in (coordinator session), on the site and in the Hub: the same 12 parts,
    lessons 1–10, the 22 drawings (each with a text description) and no images or outside links.
  - All 12 directory buttons land on their part and focus its heading; all 12 Back to the lessons links return to the
    directory. Same on a 390 px phone frame.
  - The challenge counts ticks, Start over clears them, nothing in browser storage, and reopening starts at 0.
  - Before you share opens the existing check; the B-roll link opens the library at Before you upload.
  - Desktop (1,291 px), Hub and phone (390 px): nothing scrolls sideways and the tables wrap. The other Resources tiles,
    the four destinations, the dashboard and sign-in behave as before.
- **Checks:** 56 page and 14 Apps Script test groups, validate-content, syntax checks and pre-push, on every commit.
- **Rollback:** `git revert --no-edit d69ce58..6047b78 && git push` (pages only; the old four-step panel comes back).
  Apps Script needs nothing.
- **Lesson list (Dec 9, `20261209-5`):** the directory's rounded pills became a tidy numbered list in two columns
  (Plan your idea and lessons 1–5 on the left, 6–10 and Before you hit record on the right; one column on phones).
  Plan your idea and Before you hit record keep an open circle instead of a number. Same buttons, order and targets;
  style only. Rollback: revert the "Starter guide: two-column lesson list" commit and push.

#### Release record (Dec 22, 2026): tips from Kristin

- **Approved** by Taylor on Dec 22, with Kristin's permission confirmed for "With tips from Kristin" (first name only;
  no handle, full name or link to her original document).
- **Deployed:** pages only, `f5aa55b..5829898` (cache version `20261222-1`), pushed from Terminal in `~/totsquad-push`,
  the working copy outside iCloud (the iCloud Desktop copy stalls while its git files are cloud-only). Apps Script
  stays on Version 59; no data, permission, sign-in or Drive change. The pushed commit's content matches the tested
  version exactly.
- **Checked in production**, read-only:
  - On the site: 13 parts in the directory, From filming to publishing last with an open circle; the directory jump
    focuses its heading; Lesson 7 is "Scripts, hooks and sounding natural" with the hooks; the Lesson 2 teleprompter
    tip; the credit line; Tools and inspiration starts folded; no outside links or images in the guide; the 22
    drawings and 3 tables unchanged; no "algorithm" wording; the AI privacy line; Before you share section 7 shows
    "Pick it for your goal".
  - No sideways scrolling at the browser width (744 px, two-column directory) or a 390 px phone frame (one column;
    checked with Tools and inspiration open too). 1,280 px desktop was checked before release.
  - In the Hub (Creators Club page app): Resources → Starter guide shows the new directory entry and the new section,
    with its cards wrapping inside the frame.
- **Brief:** "One Idea, Three Formats" stays a Draft in Coordinator tools; no brief was published.
- **Checks:** 63 page and 17 Apps Script test groups, validate-content and syntax checks before the push.
- **Rollback:** `git revert --no-edit 5829898 && git push` (pages only). Apps Script needs nothing.

## Specialist landing page (Dec 2026)

The signed-out page is for every Tot Squad Baby Specialist, member or not. Membership is one option among the ways to
take part, not the way in. Everything here reuses what was already on the page; no new pages, uploaders, galleries,
endpoints or dependencies.

- **Order:** hero, Ways to participate, the Squad Scrapbook (directly under it, nothing in between), Current
  opportunities, Wanted shots, Made by the Squad, Community and membership, Meet the Squad, Resources, Questions.
  Members' sections (dashboard, In production, Resources, This week) keep their places.
- **Hero:** "A creative space for every Baby Specialist", "No membership needed to participate". One button,
  Explore ways to participate (`#participate`); About the Creators Club is a quieter link to `#community`, where the
  application stays.
- **Pitch an idea:** the existing form, in its own dialog (`#squad-pitch`, built like Member sign in). The Ideas link,
  the menu, the Share an idea card, any `#squad-pitch` link (the Idea Bank and B-roll pages use one) and the address
  itself open it. Opening it adds no history step; closing it returns focus to what opened it and takes `#squad-pitch`
  out of the address. Same fields, checks, hidden spam field and `squad-pitch` request; one send at a time.
- **Add a memory:** a quiet link in the Scrapbook that opens the existing Photo Bucket form, with no category picked.
  Photos still wait for a coordinator.
- **Meet the Squad:** its own section, for bios and saying hi on Disco; the yearbook in the Scrapbook is for photos and
  memories. Signed out, names show as first name and last initial ("Aly G."), as for casting and B-roll credits.
- **Confirmations** say what happens next without implying approval, and give one next step where it helps.

**Names in the public script answers (deployed Dec 8, 2026: page `5214043`, Apps Script Version 56):** `?action=bios` and `?action=claimed`
answer a signed-out request with first name and last initial (names and multi-word claims); with a member or
coordinator `key` they keep full names, which signed-in pages need for name pickers, the roster, "Edit my bio" and
account claiming. Bios and one-word Squad claims ("Kristin") are the same either way. The page sends its key with both
requests when signed in (`signedInKey`), so signed-out browsers only ever store short names, and signing out removes
the full-name claim list from the device. Account setup still marks one-word claims as taken in the form; the script
itself refuses any name already claimed. Disco profile links carry only Disco's profile id; the profile opens only for
Hub members signed in to Disco.

- **Who gets full names:** a creator's own signed-in key (`acct.…`) or the coordinator password. Short names for no
  key, a wrong key, the shared creator password (it only opens "Set up your password"), a key from a device that
  signed out, and every device's key after a password change or a coordinator reset. The script remembers a valid key
  for up to 10 minutes and forgets it at once on sign-out, password change and reset; a changed coordinator password
  works within 5 minutes, as before. The cached bio list is stored once and shortened per request, and a signed-out
  request never carries a key, so a browser can't reuse a signed-in answer for it.
- **Name pickers when signed out (regression found Dec 8):** the B-roll, Photo Bucket and casting forms offer the
  claimed names, which are now "Kristin J.". The roster match (`contributorName`) accepts a first name and last
  initial when exactly one roster member fits, so those uploads still go to the person's folder with their account ID.
  Two people with the same first name and initial: it stays as typed, as for a shared first name.
- **Deploy order:** the page first, then the Apps Script version (the existing deployment, edited to the new version:
  same URL and script properties, `PRIVATE_PROJECTS` stays on). The other way round, signed-in name pickers would
  show short names until the page updates.
- **Rollback that keeps names private:** if a page problem appears, revert only the page commit and push; the script
  stays on the new version (old pages show short names signed in too, and their pickers' short names still match the
  roster). If a script problem appears, fix it in this repository and deploy it as a new version; don't re-select
  Version 55, which sends full names to signed-out visitors again. Only for a breakage that can't wait, and only with
  approval, Version 55 can be re-selected in Manage deployments (same URL) until the fix is out.

**Public files (Dec 7, 2026):** GitHub Pages serves every file in this repository, tests included. Test fixtures and
code comments use made-up surnames now (first names stay, because the tests match them to the Squad list in
`content.js`); a test that guards the Squad Cup data against real surnames keeps them only as hashes. Two Apps Script
comments changed with Apps Script Version 56 (Dec 8). Earlier versions of these files are still in the Git history:
removing them there would mean rewriting history, which needs its own approval. Keep real names out of new tests.

### Release record (Dec 7, 2026)

Specialist Landing Page Refinement is live and now in routine maintenance; the signed-out page isn't being redesigned
further.

- **Production:** commit `ab3ea92` (local main = GitHub main), frontend release `20261207-1`, from four commits:
  `5d1e8b2` order, pitch dialog, hero and wording; `0c54b31` short public names; `81e9379` confirmations; `ab3ea92`
  README and cache versions. No Apps Script change: the web app stays on Version 55. Drive untouched.
- **Checks:** 51 page test groups (one new: section order, the pitch dialog and its old links, Add a memory, short
  public names, deadlines), 12 Apps Script test groups, validate-content, syntax checks and pre-push, all passing.
- **Production verification, signed out (read-only, nothing submitted):** all 10 served page and script files are
  byte-identical to `ab3ea92`. At about 1440 px, 760 px in the Hub (`?embed=1`) and 390 px: the section order with the
  Scrapbook directly under Ways to participate; the hero links; the application; the pitch dialog from the card, the top
  bar, the menu and a `#squad-pitch` address, with focus returning and the address cleared on close; Add a memory
  opening the existing photo form; casting, B-roll and Share with caption; 14 Meet the Squad cards with bios and short
  names; Resources and Questions. The Photo Bucket still has its six chapters (565 approved photos).
- **Production verification, signed in as a member (read-only):** the same four sections as before (dashboard, Made by
  the Squad, Resources, This week), the same navigation, My active projects with its private project (still marked
  private and opening for its owner), My profile, and no public sections or pitch dialog. Coordinator tools weren't
  opened (no coordinator sign-in that session); `club.js` is unchanged and its tests pass.
- **Rollback:** `git revert --no-edit 1b1542f..ab3ea92 && git push`. No backend change to undo.
- **Outstanding privacy maintenance:** done Dec 8 for the public script answers and the test-file names (see the
  Dec 8 record below). Still held: the B-roll link sharing and the five B-Roll Library renames (Contributor folders,
  below).

### Release record (Dec 8, 2026): public names

- **Production:** GitHub main `5214043` (from `1ca5622` README close-out, `9cd4753` made-up test surnames, `c6329e9`
  short names in `?action=bios` and `?action=claimed`, `5214043` roster match for short names and sign-out), frontend
  release `20261207-2`. Apps Script Version 56 (Dec 8, 11:59 am) on the existing deployment: same deployment ID and
  URL; script properties untouched, so `PRIVATE_PROJECTS` stays on. Before saving, the editor's three files matched
  `97a34e2` (Version 55) exactly; after, `upload.gs` and `club.gs` match `5214043` and `photos.gs` is unchanged, so the
  repository and the deployed script are in step.
- **Checks:** 51 page and 12 Apps Script test groups, validate-content, syntax checks and pre-push. New tests: short
  names for a signed-out device's key and for keys from before a password change or reset; "Kristin J." filed to the
  roster member it fits (casting and Photo Bucket); sign-out removes the claim list.
- **Production verification (read-only, nothing submitted):** all five pages and `script.js` serve `5214043`.
  Signed out and with a made-up key, the claim and bio answers have 0 full names (10 claims, 10 bios); signed in as a
  member, all 10 come back in full, the dashboard and ideas load and the member's private projects are still there.
  Answers are sent `no-store`. Not checked live, to avoid test submissions: a signed-out upload's roster match (covered
  by the tests). **Coordinator access isn't production-verified yet:** it needs a coordinator sign-in (the tests cover
  the coordinator password getting full names).
- **Rollback:** see "Rollback that keeps names private" above. Don't re-select Version 55 except in an emergency, with
  approval.

## Member workspace (Dec 2026)

The signed-in experience organized as one workspace, with no new features, records or backend changes in the first
release. Decisions are in the Member Workspace Assessment (Dec 8, 2026), which is also where the review, the
reconciliation table and the full recommendation map live.

- **My work.** The dashboard card (`#dash-projects`) lists what's active: your ideas past the Idea stage, everything you
  lead, private projects at any stage, your open casting calls and calls you sent media to. Shared ideas still at the
  Idea stage are counted with a link, not listed. Its footer (`#dash-ideas`) is the whole count and the stage track.
  The panel (menu "My work", Resources tile "My work", Idea Bank "My work") has All, In progress, Ideas, and
  Published and closed views. Every item appears once per view, with every role it has for you: your idea, you
  lead, you collaborate, your casting call, media you sent.
- **Dashboard groups.** My work; Create with the Squad (current brief, Opportunities, the Idea Bank link); My
  participation (commitments, logging, Recently logged); Community and resources. On a phone they stack in that
  order. Active members get "Log a post or story" in the quick actions, which opens the existing Log dialog.
- **One header everywhere.** The Idea Bank, Reels Tracker, B-roll Library and Photo Bucket use Home's header: the
  same four destinations, the bell and the account menu. Coordinator tools stay on Home's menu. Inside the panel,
  Home's own header stays behind the dialog, so there's never a second one.
- **Idea dialog.** For your own ideas, a "Next" line. "Media sent in" opens what was sent to the idea's linked
  casting call (signed in only). A "Made by the Squad" link appears when a published Reel is linked to the idea.
  Private projects show their stage and team next step and never casting, media or publication rows.
- **Content history.** "View all" under Recently logged opens My content history in the existing dialog: All, Feed
  posts and Stories, grouped by month, with date, brief, status and link. Feed posts are never called Reels. Notes
  and reviewer names aren't shown. It starts with the dashboard's newest 30; "Show older logs" loads the rest.
- **Purposes, kept separate.** Idea Bank and In production: creative development and current work. Reels Tracker:
  production and publication tracking. Content calendar: scheduled activity and dates. Made by the Squad: published
  Squad content. Content history: your own logged posts and stories. Links between them only where a record already
  links them (an idea's `ideaId` on a call or a published Reel); nothing is matched by title.

### Content history pages (Dec 2026)

`?action=club-history` (club.gs `clubHistory`) returns your own logged posts and stories, newest first, 30 a page
by default and 50 at most. Your name comes from your account key on the server, never from the request: the shared
creator password, the coordinator password, a signed-out key and a made-up key get nothing. `after` is the id of
the oldest log the dialog already shows, so a log added while it's open can't repeat or skip a row; if that log has
been removed, the answer says `restart` and the dialog starts over from the newest. Same fields as the dashboard
minus the note and the reviewer. Read-only. The dialog shows the dashboard's 30 first, then "Show older logs" until
"That's everything you've logged".

### Release record (Dec 8, 2026): member workspace

- **Frontend `20261208-1`**, deployed Dec 8 (`abbee0b..94162b6`): My work, the four groups, one header, the idea
  dialog's links, content history (newest 30). Apps Script stayed on Version 56. Checked in production at desktop,
  Hub and phone widths: the five pages, My work's views, the idea dialog's media link, the history filters and links,
  the menu and bell (Escape closes them and focus returns), focus back to the row a dialog opened from, Coordinator
  tools, and the signed-out landing page in the Hub. The Hub frame (6,350 px) now fits the signed-in dashboard.
- **Apps Script Version 57**, deployed Dec 8 on the same deployment (same ID and URL, properties unchanged):
  `?action=club-history` (`acf033f`, `50cbe7a`). Checked in production: no key, a made-up key and a coordinator
  session get no records; the dashboard and Idea Bank answers are unchanged.
- **Frontend `20261208-2`** (`95e8284`, then the My work fix and this record): Show older logs, the 30 notice gone,
  and one row per piece of work in My work (an idea and your call for it; a call of yours you also sent media to),
  both found in the production check.
- **Checks:** 52 page and 13 Apps Script test groups, validate-content, syntax checks and pre-push, on every commit.
- **Rollback:** pages: `git revert --no-edit <first>..<last> && git push` for the commits to undo (`20261208-2`
  alone: `94162b6..` the last commit). Apps Script: Manage deployments, edit the deployment, pick Version 56; pages
  at `20261208-1` never call `club-history`, so that's safe on its own.

### Workspace Release 2 (Dec 9, 2026)

Cache version `20261209-1`, deployed Dec 9 (`95befe0..da7beb4`). Pages only; Apps Script stays on Version 57, and no
record or permission changed.

- **Opportunities preview.** The dashboard card shows the first two calls, the count and "See all N opportunities",
  which opens the rest in place. The Opportunities navigation (header and menu, `#dash-casting`) arrives with every
  call showing. Post a casting call, every card, its media rules and its actions are unchanged.
- **Meet the Squad for members.** Community and resources opens the same directory in the panel: the same cards,
  bios, full names (signed in) and Disco links, and Edit my bio on your own card. The signed-out section and the
  Yearbook chapter are unchanged.
- **Idea Bank.** Cards show their stage past Idea (Casting, Filming, Editing, Published). "In production" lists the
  shared ideas at Casting, Filming or Editing, by stage. Series filters stay; private projects never appear. The
  Home production board stays: it also shows Squad projects from `content.js`, which the filter doesn't cover.
- **Resources** in four groups: Creative guides, Media libraries, Planning, Your tools. Same tiles, same
  destinations.
- **Casting calls.** Posting from the dashboard can name the idea it's for (optional): a shared idea at Idea or
  Casting that you're credited on or lead (any, for coordinators), without an open call. Choosing one fills only
  the fields still empty, from the idea's working concept. Standalone calls, public approval and the
  private-project refusal are unchanged.
- **Cleanup.** The old Reels tracker, Content calendar and brief panels, which nothing linked to, are retired; the
  Reels page keeps all three views. New applications is no longer a Resources tile: Applications is the first tab of
  Coordinator tools, and the bell's "See it" opens it there.

### Release record (Dec 9, 2026): Workspace Release 2

- **Checked in production** at desktop, Hub (959 px) and phone (390 px) widths, signed in and signed out:
  - Opportunities: the card shows 2 of 4 calls; See all and Show fewer work; the header link and a fresh
    `#dash-casting` link show all 4. Post a casting call, every call's actions and your own call's Edit are unchanged.
  - Posting a call: the idea picker lists shared ideas only, never a private project; "Not for an Idea Bank idea"
    comes first; picking an idea fills the empty fields. The form was closed without posting.
  - Meet the Squad opens the directory, with full names and Disco links signed in and focus back on the button.
    Signed out, every name is first name and last initial, and no member section shows.
  - My work's four views (All, In progress, Ideas, Published and closed): your call rides on its idea's row with
    Edit, and private projects show Private and You lead. Content history opens with its filters.
  - Idea Bank: All, In production (by stage) and the three series filters; private projects stay out.
  - Resources: four groups, 12 tiles, no Applications tile. Coordinator tools open on Applications, with all
    eight tabs. Nothing was approved or changed.
  - The Hub page (4,821 px signed in at 959 px) fits the 6,350 px frame; nothing scrolls sideways at 390 px.
    The signed-out landing page keeps its sections and order.
- **Not exercised in production:** Show older logs (needs more than 30 logs) and a real invitation; tests cover both.
  No production test content was created.
- **Checks:** 54 page and 13 Apps Script test groups, validate-content, syntax checks and pre-push, on every commit.
- **Rollback:** `git revert --no-edit 95befe0..da7beb4 && git push`. Apps Script needs nothing.

### Routine maintenance (from Dec 9, 2026)

Member Workspace Organization & Simplification, the casting contributor folders, the Starter guide expansion, the
B-roll toolkit, Before you share, the Meet the Squad, Part 2 publication and the shot-first B-roll library are
complete and in routine maintenance.
Frontend `20261215-1` (main `27a038d`, checked in production Dec 15) and Apps Script Version 58 are the baseline.
Open items, tracked separately:

- **Records:** three Squad Reels questions are with coordinators (Point & Answer, Daddy's Home, Round Up #3). No
  casting call, deadline, status, title or publication record changes until they're answered.
- **Meet the Squad, Part 2:** three caption credits are held until confirmed (one name, and two alternate handles);
  Taylor points the tracker's upload folder cell (F8) at the Part 2 folder herself. Two clips arrived on Dec 13, after
  publication and before the call closed on the site; they're kept, and sending footage is not a credit.
- **Reels Board:** six lanes wrap to a second row at desktop widths (an existing layout); no change planned yet.
- **Post dates:** posted Reels without a `posted` date show their tracker deadline as the post date; their real post
  dates are unconfirmed. Other tracker rows still point to the older upload folder marked for retirement.
- **Google sharing:** a few older resources' sharing is being tightened by their owners; details are kept out of this
  public repo.
- **Checks:** your own account's labels on a private project you're invited to, Show older logs on a long history,
  and a real invitation once one is sent.
- **Local repo:** a stray iCloud copy of the main branch file (`.git/refs/heads/main 2`) makes `git fetch` fail with
  "bad object". Releases skip the fetch (the `ls-remote` check covers GitHub). Moving it out of `.git` fixes it;
  left alone until Taylor decides, like the other " 2" copies.
- **Watch only:** a sign-in that ends between pages or in the Hub; look into it only if it happens again in normal
  use with a personal account.
- **Team review:** coordinators to confirm which posts need team review before publication (see Before you share).
- **Member workspace plan:** approved as the working plan (assessment doc, section 22). Its three phases and four
  coordinator questions are kept there; nothing is built, and no data, sign-in, hosting or permission change is made,
  until the Creators Club's direction is confirmed.

## Publishing a finished Reel (Dec 2026)

There are two generations of casting calls, and finishing a Reel touches different records for each. Nothing here
changes Apps Script, the sheets or Drive.

| Step | Calls posted on the site (Casting calls tab) | Older calls in `content.js` (`openCall` + `OPEN_CASTING`) |
|---|---|---|
| Find it | Coordinator tools, Casting calls (closed calls stay listed) | Opportunities only; never on the Casting calls tab |
| Production status | Reels tracker form (Reels – Status Report) | Same |
| Published link | No field: `publishedReelUrl` in `content.js` | Same |
| Close the call | Close in Coordinator tools | Move the project to `completedCollaborations` (no `openCall`) |
| Made by the Squad | `completedCollaborations` in `content.js`, `published` + `publishedReelUrl` | Same |
| Media sent in | The call's card while open | View submissions on its Made by the Squad card, signed in only |

- **Published link:** one place, the project's `publishedReelUrl`. The Reels page and Made by the Squad both read it (the
  tracker row reaches it through `contentCalendar`'s `sheetTitle` and `project`). The tracker form's only link field is
  the row's Drive folder: don't put the Instagram link there.
- **Post date:** a `contentCalendar` entry's `date` is the deadline from the tracker. When the day it actually went up is
  known, add `posted` (YYYY-MM-DD): the Reels board, list, calendar and details then show "Posted" with that day and keep
  the deadline in the details ("was due …"). Entries without `posted` show as before.
- **Cover:** one image in `images/`, named in the project's `thumbnail`. Made by the Squad and every Reels view use it.
  Keep the words in the middle band: the board crops to 16:10 and the details dialog to about 3:1. No Instagram
  thumbnails (they expire).
- **Credits:** `participatingSpecialists` is publication attribution: who the published caption credits, first names
  only, whether or not they're on the roster or in the Club. It's display text, never matched to member accounts, so it
  grants nothing. Sending footage is not a credit, and a credit the caption doesn't name clearly waits for a coordinator.
- **Older calls keep their title in `OPEN_CASTING`** after they close, so the media sent in stays listed for signed-in
  creators and coordinators (with Refresh from Drive and the folder link). The call has no send flow on the site once it
  leaves Opportunities. Taking the title out of `OPEN_CASTING` would also hide its media, so it stays.
- **Completed collaborations from before casting calls** (Meet the Squad, both Round Ups, Day in the Life) never had media
  sent through the site, so no card shows a media line. Their footage, where it was kept, is in Drive (for example the
  Intro - Pass the Toy folder) and is reached there. Their records are unchanged.
- **Later, not approved:** a published-link field on the tracker that Made by the Squad reads, so publishing needs no code
  change. It needs a new sheet column and an Apps Script change.

#### Release record (Dec 14, 2026): Meet the Squad, Part 2 published

- **Deployed:** pages only, `7551e8d..dc99ba2` (`ce0f5af` README, `6281597`, `3d46fde`, `dc99ba2`; cache version
  `20261211-1`), pushed from Terminal. Apps Script stays on Version 58 (checked in Manage deployments); no sheet, Drive,
  permission, sign-in, upload or roster change.
- **Checked in production** (Dec 14, read-only, no test content), on the site and in the Hub:
  - Made by the Squad shows all five published Reels. Part 2 has its own cover (`images/meet-the-squad-part-2.jpg`,
    served), its post link, 12 caption credits, Watch and Share with caption; Part 1 keeps its cover.
  - Part 2 is gone from Opportunities and the dashboard's Active now. Graduation Edition and Point & Answer are open,
    and Graduation Edition's Watch an example link is unchanged.
  - Reels (live from the tracker): Board "Posted Dec 10", List "Dec 10 · Posted Dec 10", Calendar on December 10,
    details "Posted December 10, 2026 · was due Friday, November 13" with the new cover. Other Reels unchanged.
  - Signed in: View submissions (20) opens the media dialog with 16 folders and 20 videos (the original 18 from 14,
    plus 2 sent Dec 13); coordinators keep Refresh from Drive and the folder link. No send flow.
  - Signed out: no View submissions link; opening the dialog from the console shows only the public summary and "Sign
    in to watch", with no Drive links.
- **Checks:** 60 page and 14 Apps Script test groups, validate-content and syntax checks, in a clean export of every
  commit; two deliberate breakages of the date logic were caught.
- **Rollback:** `git revert --no-edit ce0f5af..dc99ba2 && git push` brings the call back to Opportunities. Apps Script
  needs nothing.

## Contributor folders (Dec 2026)

Every upload that names a person files the same way: **one folder per contributor in each casting call, creative project
and B-roll stage, named with their canonical full name**. All of that person's photos and videos for that call go in it,
however many times they send. There are no folders per upload, date or media type. The Photo Bucket is the exception: one
flat folder, with credits in its sheet.

- **Who it's from:**
    - **Signed in:** always the verified account (`rosterName`), never a name the page sends.
    - **Signed out:** the typed name, matched to the roster only when the match is clear (`contributorName`). It is marked `self-reported`, or `coordinator` when a coordinator sends.
    - Casting calls (`cast-start`), B-roll (`broll-start`, `start`) and collaboration uploads (`start`) all use this rule.
- **Finding the folder:**
    - `personFolder` reuses an existing folder whose name differs only by capitals, spacing or punctuation. It never renames or merges folders.
    - The lookup and creation run under the script lock (`contributorFolder`), so two sends at the same moment can't make two folders. The upload itself isn't locked.
- **Confirmed variations:**
    - The `CONTRIBUTOR_ALIASES` script property maps confirmed variations to the canonical name: `{"variation": "Canonical Name"}`, exact matches only, ignoring capitals and punctuation. An example is a roster name that differs from someone's confirmed full name.
    - It changes only the folder and credit name, never the account, its ID or the roster.
    - It lives in the script, not this public repository. If the property is missing or invalid, it's ignored.
    - The Photo Bucket doesn't use it.
- **On the file:** casting files now carry the same contributor tag as B-roll and collaboration files (`appProperties`: `contributor`, `contributorId`, `attribution`), so attribution doesn't depend on the folder name. The existing description is kept, and older files aren't rewritten.
- **Credits:**
    - Drive folders and signed-in creators see the full canonical name.
    - Signed-out visitors see the first name and last initial ("Alyson G."), shortened by the backend itself (`shortName`) for casting videos and the B-roll library.
    - The public B-roll answer is saved under a new cache key, `broll-library-public-v3`, so no answer saved before the change is served.
- **Known limitation:** the B-Roll Library and casting call folders are link-viewable. Anyone who has a folder link can see the contributor folder names in Drive. The site gives those links only to signed-in creators.

### Release record (Dec 7, 2026)

Contributor Media Organization is live and now in routine maintenance.

- **Production:**
    - Commit `97a34e2` (local main = GitHub main) is deployed as Apps Script Version 55.
    - It uses the same deployment and URL as before. Only `upload.gs` changed.
    - `CONTRIBUTOR_ALIASES` was added, and `PRIVATE_PROJECTS` stays on.
- **Rollback:**
    - Branch `rollback-short-credits` (`e083f64`) is main before this release, plus only the short public credits. It's kept as the privacy-safe rollback.
    - Never roll back to a version older than Version 54, because older versions predate the private-project protections.
- **Checks:** 12 Apps Script test groups, 50 page test groups, validate-content and pre-push, all passing.
- **Production verification (read-only, nothing uploaded):**
    - Signed out, B-roll and casting credits show only the first name and last initial, with no Drive links or IDs.
    - Signed in, they show full names.
    - Private projects still refuse a request with no key.
- **Drive cleanup:**
    - 12 contributor folders were renamed to canonical full names, following the private cleanup manifest: 6 in Tot Squad Round Up, 5 in Day in the Life and 1 in Intro - Pass the Toy.
    - Before each rename, the folder was checked to be open to shared-drive managers only.
    - Afterwards, every file in the snapshot was checked: the same IDs, folders and names. Nothing was copied, moved or deleted, and no permissions changed.
    - An empty contributor folder was kept.
- **On hold:**
    - The 5 B-Roll Library folder renames, because the library is link-viewable (see the maintenance item below).
    - The 7 unidentified clips (Intro - Pass the Toy, Tot Squad Round Up) stay untouched, and nobody is assigned to them by uploader account alone.
    - The manifest and snapshot are kept privately outside this repository.

### Outstanding maintenance: link-viewable media folders

The B-Roll Library and the casting call folders are shared as "anyone with the link can view". A few older clips copied in on Nov 21 are also shared one by one.

Folder links show contributor folder names. That's why the 5 B-Roll Library renames are on hold.

The simplest future fix:
- Turn off link sharing on those folders.
- Have the backend give each approved clip its own view-only link as it lists the library. Casting already does something like this for its folders.

Signed-in Watch and Copy link would keep working. This needs its own approved backend release and sharing change, so it's not scheduled yet.

## Choosing and sending files (Dec 2026)

Casting calls and the B-roll / collaboration upload share one picker (`pickDropHTML`, `wirePicker`, `sendPicks` in `script.js`). The Photo Bucket keeps its own.

- **Choosing:** drag files onto the drop area, or tap it or **Browse files**. The real file input covers the area, so phones, keyboards and screen readers get the browser's own picker. Add more, remove any (×), or **Clear**.
- **Checking:** each file is checked on its own against the call's media (videos, photos, or both) and the existing limits (videos 2 GB, casting photos 25 MB). A file that can't go stays listed with the reason and never blocks the others.
- **Sending:** one button (Submit video, Submit 3 videos, Submit 5 photos, Submit 4 files). Behind it, files go one at a time through the same upload start and Drive resumable session as before, so attribution and destinations don't change. Each file shows Ready, Uploading (with %), Uploaded or Failed.
- **Retrying:** only what failed is sent again, and a file marked Uploaded never is. Before re-sending, the page asks the file's Drive upload session how far it got, and only a clear answer moves on:
    - finished → counted as Uploaded, not sent again;
    - part-sent → continues in the same session from the next byte;
    - nothing kept → starts over in the same session (one session can only ever make one file);
    - session gone (expired) → a new upload.
  Any other answer is unknown: nothing new starts on its own. The file says it may already be in Drive and offers **Send again**, which only the person can choose; Retry just asks again. If Drive can't be reached, the file stays Failed until a retry can ask. The button is off while sending, and leaving the page while uploading asks first. Uploads stop if the page closes.
- **Wording:** the drop area says "Drag and drop your videos/photos/files here, or browse your device. You can add more … before submitting." On phones: "Choose one or more … from your device. You can add more before submitting." While sending: "Keep this page open until your uploads are complete."
- **What can still duplicate:** only a file the person chose to Send again whose earlier upload had in fact finished. The page says so before they choose.
- **Limits that still apply:** casting uploads allow 60 starts an hour across everyone, and B-roll 120 (Apps Script).

Casting cards: a call with `cardArt` uses `cardArt.photo` as its picture, and none if it has no photo; other calls use their `thumbnail`. The first two calls (Meet the Squad, Part 2 and Round Up: Point & Answer) have no card picture.

### Release record (Dec 6, 2026)

Media Upload Experience Refinement is live and now in routine maintenance.

- **Production:** commit `6c2158b` (local main = GitHub main), frontend release `20261205-5`. No Apps Script change: the web app stays on Version 54, with `PRIVATE_PROJECTS` on.
- **Checks before release:** 50 page test groups, 10 Apps Script test groups, validate-content, syntax checks and pre-push, all passing.
- **Production verification, signed out (read-only, nothing submitted):** all 9 served page and script files are byte-identical to `6c2158b`. Checked:
    - the casting and B-roll pickers: drag-over highlight, adding more, a wrong file flagged with the reason, remove, Clear, and labels (Submit video, Submit 3 videos, Submit 4 photos, Submit 3 files);
    - the new wording, with no "at once" left;
    - the two casting cards with no picture;
    - Hub (760 px) and 390 px layouts;
    - unchanged: the Photo Bucket uploader, the Scrapbook (six chapters), the B-roll library, Resources and Made by the Squad.
- **Production verification, signed in as a member (read-only):**
    - `PRIVATE_PROJECTS` is on: the ideas reply says `privateProjects: true`, with a team limit of 20.
    - Private-project protection holds. No key, or a wrong key, is refused. A reply without `private=1` keeps the old shape and holds no private projects. The owner sees their own private projects. A private project shows the coordinator notice, its team and "18 of 20 places left".
    - The Idea Bank shows 26 shared ideas, with no private ones. My Active Projects and My ideas load, and Invite collaborators is offered on the owner's private project.
    - Members-only casting calls appear only when signed in, and their pickers work. Signed-in members get the "Watch … videos sent in" links.
    - The signed-in collaboration upload (with the project destination list) and the B-roll upload both use the new picker.
    - Resources, the Reels tracker, the Content calendar, the Current brief, My commitments and Recently logged all load.
    - Coordinator-only data (Applications) is refused to a member account. Coordinator tools were not checked with a coordinator sign-in in this pass.
- **Retry behavior:** as described above. Drive's answer to a status check decides what happens: finished (counted), part-sent (resume), nothing kept (restart in the same session) or expired (new upload). An unknown answer never starts a new upload: the person can choose **Send again** after a warning.
- **Remaining limitations:**
    - The page must stay open while uploading.
    - Files go one at a time.
    - The hourly limits still apply (60 casting starts, 120 B-roll starts).
    - A duplicate is possible only if someone chooses Send again for a file whose earlier upload had in fact finished.
    - Not yet confirmed in production: a real upload to Drive, real progress, and the phone's own picker. The first genuine Specialist submission is the acceptance test.
- **Rollback:** `git revert --no-edit 6c2158b 258c1f2 55d52c7 3297c6c && git push`. There's no backend or data to undo, and Apps Script Version 54 and `PRIVATE_PROJECTS` stay as they are.
- **Member-guide screenshots:** kept outside the repo, on Taylor's Mac, at `~/Desktop/TotSquad/Creators Club Member Guide Screenshots/Media Upload (Dec 2026)/`.
    - `1-production` holds screenshots of the live site.
    - `2-simulated-test-environment` holds progress, failure, retry and success from the isolated test environment, clearly labeled as simulated.
    - The folder's `ABOUT THESE SCREENSHOTS.md` says which is which.

## Casting calls for photos, videos or both

Posting or editing a casting call asks **What should people submit?**: Videos only (the default, and every call saved
before Dec 3, 2026), Photos only, or Photos or videos. It's saved in the **What to send** column of the Casting calls tab
(added at the end of the tab the first time a call is saved; empty means Videos). The calls in `content.js` take videos.

- Every label follows it: the card's button (Send your video / Send your photos / Send your submission), the first step
  (Film it / Take your photos / Prepare your submission), the file field, the send button, the gallery and the dashboard.
  Photo calls drop the video framing (9:16, 2 GB): the creator's own directions say what to shoot.
- The script checks every file against the call (`cast-start`). Photos: JPEG, PNG, WebP, HEIC or HEIF, up to 25 MB each.
  Videos: as before, up to 2 GB each. Photo and mixed calls take several files at once. Files land in the same
  `<call>/<name>` folders.
- The gallery lists photos only for calls that ask for them (a video call's folder reads as it always has). Signed-in
  creators get **View** (Drive's viewer, in the same dialog) and Copy link. Signed out, a photo shows only who sent it and
  when, never the photo or a preview of it.
- An approved public call that changes what people submit goes back for approval, like a change to its wording.