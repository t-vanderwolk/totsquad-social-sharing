/* =====================================================================================================
   Tot Squad Creators Club 2.0: applications review, members, creative briefs (every other week), submissions,
   participation and coordinator tools. Commitments follow the Creators Club guidelines: at least one feed post
   (reel, carousel or collab) each month and one Instagram story each week. Works alongside upload.gs (same Apps Script project).

   Data lives in the "Creators Club program" spreadsheet in the Tot Squad shared drive, created the first
   time it's needed, with tabs Members, Weekly briefs, Submissions and Settings. Coordinators can edit the
   sheet directly too: the app reads columns by their header, so adding or reordering columns is safe.

   Coordinator-only actions need COORDINATOR_PASSCODE (Project Settings > Script properties) on top of the
   creator password. Nothing here deletes anything (statuses change, rows stay), except a brief a coordinator deletes.
   ===================================================================================================== */
const CLUB_TABS = {
  'Members': [['name','Name'],['status','Status'],['roles','Roles'],['market','Home market'],['instagram','Instagram'],['interests','Content interests'],['joined','Joined'],['request','Request'],['requestUntil','Request until'],['requestNote','Request note'],['notes','Coordinator notes'],['updated','Last updated'],['updatedBy','Updated by']],
  'Weekly briefs': [['id','ID'],['status','Status'],['weekStart','Week starts'],['weekEnd','Week ends'],['title','Campaign title'],['theme','Weekly theme'],['audios','Trending audios'],['launches','Upcoming launches'],['format','Format'],['length','Length'],['direction','Creative direction'],['hooks','Hooks & talking points'],['deliverables','Deliverables'],['window','Publishing window'],['cta','CTA'],['resources','Assets & resources'],['guidelines','Brand guidelines'],['updated','Last updated'],['updatedBy','Updated by']],
  'Submissions': [['id','ID'],['submitted','Submitted'],['date','Posted on'],['name','Creator'],['briefId','Brief ID'],['briefTitle','Brief'],['kind','Kind'],['url','Link'],['note','Note'],['status','Status'],['reviewedBy','Reviewed by'],['reviewed','Reviewed']],
  'Settings': [['key','Setting'],['value','Value'],['about','What it does']],
  // Casting calls any creator can post (upload.gs: saveCall). Coordinators can edit this tab directly too.
  // Made by the Squad (Dec 23, 2026): published Squad Reels coordinators add in the app (adminMade). Rows are hidden, never deleted.
  'Made by the Squad': [['id','ID'],['status','Status'],['title','Title'],['url','Instagram link'],['description','Description'],['featuring','Featuring'],['posted','Posted'],['cover','Cover'],['updated','Last updated'],['updatedBy','Updated by']],
  'Casting calls': [['id','ID'],['status','Status'],['audience','Who can answer'],['review','Public review'],['title','Title'],['description','What it’s for'],['instructions','What to film'],['steps','How to film'],['questions','Questions'],['deadline','Due'],['lead','Posted by'],['owner','Account'],['ideaId','Idea ID'],['responses','Responses'],['posted','Posted'],['updated','Last edited'],['updatedBy','Edited by'],['reviewedBy','Reviewed by'],['reviewNote','Review note']]
};
const CLUB_DEFAULTS = [
  ['requiredPosts', '1', 'Feed posts each month: a reel, carousel or collab post (Creators Club guidelines)'],
  ['requiredStories', '1', 'Instagram stories each week, Monday to Sunday (Creators Club guidelines)'],
  ['storyReminderWeeks', '2', 'Weeks in a row without a story before a friendly reminder'],
  ['storyReviewWeeks', '4', 'Weeks in a row without a story before a coordinator check-in'],
  ['postReminderMonths', '1', 'Months in a row without a feed post before a friendly reminder'],
  ['postReviewMonths', '2', 'Months in a row without a feed post before a coordinator check-in'],
  ['briefEveryWeeks', '2', 'Weeks between briefs (a new brief every other week)'],
  ['creatorCircleUrl', '', 'Link to the private Creator Circle channel in Disco'],
  ['coordinators', 'Taylor, Sarah, Linden', 'Who reviews applications and publishes briefs'],
  ['coordinatorCode', '', 'The code coordinators enter to open Coordinator tools. Type it in the Value column. Only people who can open this sheet see it.']
];
const CLUB_NUMBERS = ['requiredPosts', 'requiredStories', 'storyReminderWeeks', 'storyReviewWeeks', 'postReminderMonths', 'postReviewMonths', 'briefEveryWeeks'];
const OLD_SETTINGS = ['requiredThemed', 'requiredFlexible', 'reminderAfter', 'reviewAfter']; // the weekly model before the guidelines
const MEMBER_STATUSES = ['Active', 'Paused', 'Needs Check-In', 'Inactive', 'Alumni'];
const APP_STATUSES = ['Submitted', 'Under Review', 'Approved', 'Waitlisted', 'Declined'];
const BRIEF_STATUSES = ['Draft', 'Published', 'Archived'];
const SUB_STATUSES = ['Submitted', 'Counted', 'Needs changes'];
const CALL_STATUSES = ['Open', 'Closed'];
const MADE_STATUSES = ['Published', 'Hidden'];

/* ---------- Sheet helpers ---------- */
/* Speed: one request opens the program sheet once, checks each tab's headers once and reads each header row once.
   RUN is reset at the start of every doGet/doPost (Apps Script also starts each request fresh). */
var RUN = {};
function clubBook() {
  if (RUN.book) return RUN.book;
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('CLUB_SHEET_ID');
  if (id) { try { return (RUN.book = SpreadsheetApp.openById(id)); } catch (err) { console.error(err); } }
  const ss = SpreadsheetApp.create('Creators Club program');
  ss.setSpreadsheetTimeZone(CLUB_TZ);
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(ROOTS.collab));
  props.setProperty('CLUB_SHEET_ID', ss.getId());
  return ss;
}
function clubSheet(tab) {
  RUN.tabs = RUN.tabs || {}; if (RUN.tabs[tab]) return RUN.tabs[tab];
  const ss = clubBook(); let sheet = ss.getSheetByName(tab), fresh = false;
  if (!sheet) {
    const first = ss.getSheets()[0];
    if (first && first.getLastRow() === 0 && first.getName() === 'Sheet1') { sheet = first; sheet.setName(tab); } else sheet = ss.insertSheet(tab);
    fresh = true;
  }
  ensureHeaders(sheet, CLUB_TABS[tab]);
  if (fresh) {
    sheet.setFrozenRows(1);
    const list = { 'Members': MEMBER_STATUSES, 'Weekly briefs': BRIEF_STATUSES, 'Submissions': SUB_STATUSES, 'Casting calls': CALL_STATUSES, 'Made by the Squad': MADE_STATUSES }[tab];
    if (list) statusList(sheet, CLUB_TABS[tab], 'status', list);
    if (tab === 'Settings') CLUB_DEFAULTS.forEach(r => sheet.appendRow(r));
  }
  return (RUN.tabs[tab] = sheet);
}
// Adds any missing header at the end of row 1. Never moves or removes columns.
function ensureHeaders(sheet, cols) {
  const width = Math.max(sheet.getLastColumn(), 1);
  const have = sheet.getLastRow() ? sheet.getRange(1, 1, 1, width).getValues()[0].map(String) : [];
  const missing = cols.map(c => c[1]).filter(label => have.indexOf(label) < 0);
  if (!missing.length) return false;
  if (RUN.heads) RUN.heads.delete(sheet);
  const used = have.filter(String).length ? have.length : 0;
  sheet.getRange(1, used + 1, 1, missing.length).setValues([missing]).setFontWeight('bold').setBackground('#f3eaf1');
  return true;
}
function statusList(sheet, cols, key, values) {
  const at = headerIndex(sheet, cols)[key]; if (!at) return;
  sheet.getRange(2, at, Math.max(sheet.getMaxRows() - 1, 1), 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(values, true).setAllowInvalid(true).build());
}
function headerIndex(sheet, cols) {
  RUN.heads = RUN.heads || new Map();
  let head = RUN.heads.get(sheet);
  if (!head) { head = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0].map(String); RUN.heads.set(sheet, head); }
  const out = {};
  cols.forEach(([key, label]) => { const i = head.indexOf(label); if (i >= 0) out[key] = i + 1; });
  return out;
}
function readTable(sheet, cols) {
  const idx = headerIndex(sheet, cols), last = sheet.getLastRow(), width = Math.max(sheet.getLastColumn(), 1);
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, width).getValues().map((r, i) => {
    const o = { _row: i + 2 };
    cols.forEach(([key]) => { const v = idx[key] ? r[idx[key] - 1] : ''; o[key] = v instanceof Date ? v : String(v == null ? '' : v).trim(); });
    return o;
  });
}
// Writes only the given keys, by header. row = 0 appends a new row.
function writeRow(sheet, cols, obj, row) {
  const idx = headerIndex(sheet, cols);
  if (!row) row = sheet.getLastRow() + 1;
  Object.keys(obj).forEach(k => { if (idx[k]) sheet.getRange(row, idx[k]).setValue(obj[k]); });
  return row;
}
const CLUB_TZ = 'America/Phoenix';
function isoDay(v) {
  if (v instanceof Date) return Utilities.formatDate(v, CLUB_TZ, 'yyyy-MM-dd');
  const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  const d = new Date(v); return v && !isNaN(d) ? Utilities.formatDate(d, CLUB_TZ, 'yyyy-MM-dd') : '';
}
const isoTime = v => v instanceof Date ? v.toISOString() : String(v || '');
const todayIso = () => Utilities.formatDate(new Date(), CLUB_TZ, 'yyyy-MM-dd');
const sameName = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const pick = (value, list, fallback) => list.find(x => x.toLowerCase() === String(value || '').trim().toLowerCase()) || fallback;
const byWeek = (a, b) => a.weekStart < b.weekStart ? -1 : a.weekStart > b.weekStart ? 1 : 0;
function newId(prefix) { return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

/* ---------- Reading ---------- */
function clubSettings() {
  const out = {}, sheet = clubSheet('Settings'), rows = readTable(sheet, CLUB_TABS['Settings']);
  CLUB_DEFAULTS.forEach(r => { out[r[0]] = r[1]; if (!rows.some(x => x.key === r[0])) sheet.appendRow(r); }); // settings added later show up in the sheet too
  rows.forEach(r => { if (r.key && OLD_SETTINGS.indexOf(r.key) < 0) out[r.key] = String(r.value); });
  delete out.coordinatorCode; // never sent to the browser
  CLUB_NUMBERS.forEach(k => { const n = Math.round(Number(out[k])); out[k] = String(out[k]).trim() !== '' && isFinite(n) && n >= 0 ? n : Number(CLUB_DEFAULTS.find(d => d[0] === k)[1]); });
  out.coordinators = String(out.coordinators || '').split(',').map(s => s.trim()).filter(Boolean);
  out.creatorCircleUrl = /^https:\/\/\S+$/.test(out.creatorCircleUrl) ? out.creatorCircleUrl : '';
  return out;
}
function briefOut(b) {
  const o = {};
  CLUB_TABS['Weekly briefs'].forEach(([k]) => { o[k] = k === 'weekStart' || k === 'weekEnd' ? isoDay(b[k]) : k === 'updated' ? isoTime(b[k]) : String(b[k] || ''); });
  o.status = pick(o.status, BRIEF_STATUSES, 'Draft');
  if (o.weekStart && !o.weekEnd) o.weekEnd = addDays(o.weekStart, 13); // a brief runs two weeks unless it says otherwise
  return o;
}
function allBriefs() { return readTable(clubSheet('Weekly briefs'), CLUB_TABS['Weekly briefs']).filter(b => b.id).map(briefOut); }
// This week's brief: the published one whose week includes today, else the next published one, else the most recent.
function currentBrief(briefs) {
  const today = todayIso(), live = briefs.filter(b => b.status === 'Published' && b.weekStart).sort(byWeek);
  return live.find(b => b.weekStart <= today && b.weekEnd >= today) || live.find(b => b.weekStart > today) || live[live.length - 1] || null;
}
// Kinds: "post" (a feed post: reel, carousel or collab) or "story". Older "themed"/"flexible" rows were feed posts.
function subOut(s) { return { id: s.id, submitted: isoTime(s.submitted), date: isoDay(s.date) || isoDay(s.submitted), name: s.name, briefId: s.briefId, briefTitle: s.briefTitle, kind: String(s.kind).toLowerCase() === 'story' ? 'story' : 'post', url: s.url, note: s.note, status: pick(s.status, SUB_STATUSES, 'Submitted'), reviewedBy: s.reviewedBy }; }
function allSubmissions() { return readTable(clubSheet('Submissions'), CLUB_TABS['Submissions']).filter(s => s.id).map(subOut); }
function memberOut(m, withNotes) {
  const o = { name: m.name, status: pick(m.status, MEMBER_STATUSES, 'Active'), roles: m.roles, market: m.market, instagram: m.instagram, interests: m.interests, joined: isoDay(m.joined), request: m.request, requestUntil: isoDay(m.requestUntil), requestNote: m.requestNote };
  if (withNotes) { o.notes = m.notes; o.updatedBy = m.updatedBy; o.updated = isoTime(m.updated); }
  return o;
}
function allMembers(withNotes) { return readTable(clubSheet('Members'), CLUB_TABS['Members']).filter(m => m.name).map(m => memberOut(m, withNotes)); }
const appStatus = s => !String(s || '').trim() || /^new$/i.test(String(s).trim()) ? 'Submitted' : pick(s, APP_STATUSES, 'Submitted');

/* Participation, from the Creators Club guidelines: a feed post each calendar month (requiredPosts) and a story each
   week, Monday to Sunday (requiredStories). Only whole weeks and months after someone joined count, and links a
   coordinator marked "Needs changes" don't. Standing is a suggestion for coordinators: nothing changes on its own. */
function addDays(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function mondayOf(iso) { const d = new Date(iso + 'T12:00:00Z'); return addDays(iso, -((d.getUTCDay() + 6) % 7)); }
function monthEnd(ym) { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); }
function nextMonth(ym) { const [y, m] = ym.split('-').map(Number); return m === 12 ? (y + 1) + '-01' : y + '-' + String(m + 1).padStart(2, '0'); }
const missedInARow = rows => { let n = 0; for (let i = rows.length - 1; i >= 0; i--) { if (!rows[i].finished) continue; if (rows[i].met) break; n++; } return n; };
function participation(members, briefs, subs, settings) {
  const today = todayIso();
  return members.map(m => {
    const mine = subs.filter(s => sameName(s.name, m.name) && s.status !== 'Needs changes');
    const stories = mine.filter(s => s.kind === 'story'), posts = mine.filter(s => s.kind === 'post');
    const joined = m.joined || today, weeks = [], months = [];
    // Weeks: the first Monday on or after joining, through this week.
    let w = mondayOf(joined); if (w < joined) w = addDays(w, 7);
    for (; w <= today; w = addDays(w, 7)) {
      const end = addDays(w, 6), n = stories.filter(s => s.date >= w && s.date <= end).length;
      weeks.push({ weekStart: w, weekEnd: end, stories: n, met: n >= settings.requiredStories, finished: end < today });
    }
    const thisWeekStart = mondayOf(today), thisWeekStories = stories.filter(s => s.date >= thisWeekStart && s.date <= today).length;
    // Months: the first whole month after joining (or the joining month if they joined on the 1st), through this month.
    let mo = joined.slice(0, 7); if (joined.slice(8) !== '01') mo = nextMonth(mo);
    for (; mo <= today.slice(0, 7); mo = nextMonth(mo)) {
      const n = posts.filter(s => s.date.slice(0, 7) === mo).length;
      months.push({ month: mo, posts: n, met: n >= settings.requiredPosts, finished: monthEnd(mo) < today });
    }
    const thisMonthPosts = posts.filter(s => s.date.slice(0, 7) === today.slice(0, 7)).length;
    const missedWeeks = settings.requiredStories ? missedInARow(weeks) : 0, missedMonths = settings.requiredPosts ? missedInARow(months) : 0;
    const over = (n, limit) => !!limit && n >= limit;
    const standing = m.status === 'Paused' ? 'Paused' : ['Inactive', 'Alumni'].indexOf(m.status) >= 0 ? m.status
      : over(missedWeeks, settings.storyReviewWeeks) || over(missedMonths, settings.postReviewMonths) ? 'Needs review'
      : over(missedWeeks, settings.storyReminderWeeks) || over(missedMonths, settings.postReminderMonths) ? 'Reminder' : 'On track';
    const fw = weeks.filter(x => x.finished), fm = months.filter(x => x.finished);
    return { name: m.name, status: m.status, standing: standing, missedWeeks: missedWeeks, missedMonths: missedMonths,
      thisWeek: { stories: thisWeekStories, needed: settings.requiredStories, weekStart: thisWeekStart },
      thisMonth: { posts: thisMonthPosts, needed: settings.requiredPosts, month: today.slice(0, 7) },
      weeksMet: fw.filter(x => x.met).length, weeksFinished: fw.length, monthsMet: fm.filter(x => x.met).length, monthsFinished: fm.length,
      weeks: weeks.slice(-8).reverse(), months: months.slice(-6).reverse() };
  });
}
function clubAnalytics(members, briefs, subs, part) {
  const today = todayIso(), active = members.filter(m => m.status === 'Active' || m.status === 'Needs Check-In'), isActive = n => active.some(m => sameName(m.name, n));
  const counted = subs.filter(s => s.status !== 'Needs changes'), activePart = part.filter(p => isActive(p.name));
  const lastWeekStart = addDays(mondayOf(today), -7), lastMonth = (() => { const [y, m] = today.slice(0, 7).split('-').map(Number); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); })();
  const wk = activePart.map(p => p.weeks.find(w => w.weekStart === lastWeekStart)).filter(Boolean), mo = activePart.map(p => p.months.find(x => x.month === lastMonth)).filter(Boolean);
  const rate = (met, of) => of ? Math.round(100 * met / of) : null;
  const thisWeek = counted.filter(s => s.kind === 'story' && s.date >= mondayOf(today)), thisMonth = counted.filter(s => s.kind === 'post' && s.date.slice(0, 7) === today.slice(0, 7));
  return {
    activeCreators: active.length,
    lastWeek: { weekStart: lastWeekStart, met: wk.filter(w => w.met).length, eligible: wk.length, rate: rate(wk.filter(w => w.met).length, wk.length) },
    lastMonth: { month: lastMonth, met: mo.filter(x => x.met).length, eligible: mo.length, rate: rate(mo.filter(x => x.met).length, mo.length) },
    thisWeek: { stories: thisWeek.length, creators: new Set(thisWeek.map(s => s.name.toLowerCase())).size },
    thisMonth: { posts: thisMonth.length, creators: new Set(thisMonth.map(s => s.name.toLowerCase())).size },
    publishedLinks: counted.filter(s => /^https:\/\//.test(s.url)).length,
    briefsRun: briefs.filter(b => b.status !== 'Draft' && b.weekStart && b.weekStart <= today).length
  };
}

/* ---------- Creator side (creator password) ---------- */
function clubForCreator(name) {
  const settings = clubSettings(), briefs = allBriefs(), brief = currentBrief(briefs);
  const member = name ? allMembers(false).find(m => sameName(m.name, name)) || null : null;
  const subs = name ? allSubmissions().filter(s => sameName(s.name, name)) : [];
  const upcoming = brief ? briefs.filter(b => b.status === 'Published' && b.weekStart > brief.weekStart).sort(byWeek).slice(0, 2).map(b => ({ id: b.id, title: b.title, theme: b.theme, weekStart: b.weekStart, weekEnd: b.weekEnd })) : [];
  return {
    ok: true,
    settings: { requiredPosts: settings.requiredPosts, requiredStories: settings.requiredStories, briefEveryWeeks: settings.briefEveryWeeks, creatorCircleUrl: settings.creatorCircleUrl, coordinators: settings.coordinators },
    brief: brief, upcoming: upcoming, member: member, application: name ? applicationFor(name) : null,
    submissions: subs.slice(-30).reverse(), participation: member ? participation([member], briefs, subs, settings)[0] : null,
    roster: allMembers(false).filter(m => m.status !== 'Alumni').map(m => m.name)
  };
}
// Content history (Dec 8, 2026): all of your own logged feed posts and stories, a page at a time, newest first, in the
// order the dashboard's last 30 already use. Only with your own sign-in: the name comes from the account key, never from
// the request, so nobody can page through someone else's history. Read-only, and the fields the dashboard already
// shows: no note (written for coordinators) and no reviewer.
const HISTORY_PAGE = 30, HISTORY_MAX = 50;
function clubHistory(p) {
  const me = accountName(p.key);
  if (!me) return { ok: false, account: false, error: 'Sign in with your own password to see all of your history.' };
  const name = rosterName(me), mine = allSubmissions().filter(s => sameName(s.name, name)).reverse();
  const limit = Math.min(HISTORY_MAX, Math.max(1, parseInt(p.limit, 10) || HISTORY_PAGE));
  let offset = Math.min(mine.length, Math.max(0, parseInt(p.offset, 10) || 0));
  // after = the id of the oldest log the page already shows. Paging by id, not position, means a log added while the
  // dialog is open can't push a row onto the next page twice or skip one. If that log is gone (a coordinator removed
  // it), the page starts over rather than guessing.
  if (p.after) { const i = mine.findIndex(s => String(s.id) === String(p.after)); if (i < 0) return { ok: false, restart: true, error: 'Your history changed while it was open. Close it and open it again.' }; offset = i + 1; }
  const page = mine.slice(offset, offset + limit).map(s => ({ id: s.id, submitted: s.submitted, date: s.date, kind: s.kind, url: s.url, briefId: s.briefId, briefTitle: s.briefTitle, status: s.status }));
  const end = offset + page.length;
  return { ok: true, total: mine.length, offset: offset, limit: limit, next: end < mine.length ? end : null, more: end < mine.length, submissions: page };
}
function applicationFor(name) {
  const rows = readTable(applySheet(), APPLY_COLUMNS).filter(r => sameName(r.name, name));
  const a = rows[rows.length - 1]; if (!a) return null;
  return { status: appStatus(a.status), submitted: isoTime(a.submitted) };
}
// A feed post (link required) or a story (link optional: stories disappear after a day). "date" is when it went up.
function saveSubmission(req) {
  const name = clean(req.name), kind = req.kind === 'story' ? 'story' : 'post', url = String(req.url || '').trim(), today = todayIso();
  if (!name) return reply({ ok: false, error: 'Choose your name first.' });
  if (kind === 'post' && !/^https:\/\/\S+$/.test(url)) return reply({ ok: false, error: 'Paste the link to your post. It starts with https://' });
  if (url && (!/^https:\/\/\S+$/.test(url) || url.length > 500)) return reply({ ok: false, error: 'Links start with https://' });
  const date = isoDay(req.date) || today;
  if (date > today) return reply({ ok: false, error: 'Pick a date that isn’t in the future.' });
  if (date < addDays(today, -45)) return reply({ ok: false, error: 'That’s more than six weeks ago. Ask a coordinator to add it for you.' });
  const member = allMembers(false).find(m => sameName(m.name, name));
  if (!member || ['Active', 'Needs Check-In'].indexOf(member.status) < 0) return reply({ ok: false, error: 'Logging posts is for active Creators Club members. Apply to join, or ask a coordinator to switch you back to Active.' });
  const brief = req.briefId ? allBriefs().find(b => b.id === String(req.briefId) && b.status !== 'Draft') || null : null;
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const id = newId('s');
    writeRow(clubSheet('Submissions'), CLUB_TABS['Submissions'], { id: id, submitted: new Date(), date: date, name: member.name, briefId: brief ? brief.id : '', briefTitle: brief ? (brief.title || brief.theme) : '', kind: kind, url: url, note: text(req.note).slice(0, 500), status: 'Submitted' }, 0);
    logActivity('post', member.name, kind === 'story' ? 'shared a story' : brief ? 'shared a feed post for “' + (brief.title || brief.theme) + '”' : 'shared a feed post', url);
    return reply({ ok: true, id: id });
  } finally { lock.releaseLock(); }
}
// Pause, back-from-pause or rejoin requests. They wait for a coordinator; nothing changes on its own.
function saveRequest(req) {
  const name = clean(req.name), type = ({ pause: 'Pause', resume: 'Back from pause', rejoin: 'Rejoin' })[req.type];
  if (!name || !type) return reply({ ok: false, error: 'Choose your name first.' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sheet = clubSheet('Members'), cols = CLUB_TABS['Members'], m = readTable(sheet, cols).find(r => sameName(r.name, name));
    if (!m) return reply({ ok: false, error: type === 'Rejoin' ? 'We couldn’t find you on the roster. Apply to join instead.' : 'You’re not on the Creators Club roster yet.' });
    writeRow(sheet, cols, { request: type, requestUntil: req.until ? isoDay(req.until) : '', requestNote: text(req.note).slice(0, 500), updated: new Date(), updatedBy: m.name }, m._row);
    return reply({ ok: true });
  } finally { lock.releaseLock(); }
}

/* ---------- Coordinator side (creator password + COORDINATOR_PASSCODE) ---------- */
// The coordinator code: COORDINATOR_PASSCODE in Script properties, or the coordinatorCode row on the Settings tab.
function coordinatorCode() {
  if ('coord' in RUN) return RUN.coord;
  const prop = PropertiesService.getScriptProperties().getProperty('COORDINATOR_PASSCODE');
  if (prop && prop.trim()) return (RUN.coord = prop.trim());
  const row = readTable(clubSheet('Settings'), CLUB_TABS['Settings']).find(r => r.key === 'coordinatorCode');
  return (RUN.coord = row ? String(row.value).trim() : '');
}
/* Every request checks for the coordinator code, often more than once. Reading it from the Settings tab took about 1.5 s
   each time, so its hash is kept in the script cache for 5 minutes (a new code in the sheet works within 5 minutes). */
function isCoordinator(code) {
  const c = String(code || '').trim(); if (!c) return false;
  const cache = CacheService.getScriptCache(); let want = RUN.coordHash || cache.get('coord-hash-v1');
  if (!want) { const plain = coordinatorCode(); if (!plain) return false; want = sha(plain); cache.put('coord-hash-v1', want, 300); } // "off" is never cached
  RUN.coordHash = want;
  return sha(c) === want;
}
// Sign-in check for the landing page. A few tries per minute at most, so the code can't be guessed by brute force.
function coordLogin(req) {
  const cache = CacheService.getScriptCache(), tries = Number(cache.get('coord-login') || 0);
  if (tries >= 20) return reply({ ok: false, error: 'Too many tries. Wait a minute and try again.' });
  cache.put('coord-login', String(tries + 1), 60);
  return reply({ ok: isCoordinator(req.code) });
}
function adminReply(req) {
  if (!coordinatorCode()) return reply({ ok: false, coordLocked: true, error: 'Coordinator tools aren’t switched on yet. Add a coordinator code on the Settings tab of the Creators Club program sheet.' });
  if (!isCoordinator(req.coordKey)) return reply({ ok: false, coordLocked: true, error: 'That coordinator code doesn’t match.' });
  const who = clean(req.coordName) || 'Coordinator';
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    let savedId = '';
    if (req.action === 'admin-check') return reply({ ok: true });
    if (req.action === 'admin-reel') return reply(adminReel(req)); // Reels tracker + content calendar
    if (req.action === 'admin-app') adminApplication(req, who);
    else if (req.action === 'admin-member') adminMember(req, who);
    else if (req.action === 'admin-seed') adminSeed(req, who);
    else if (req.action === 'admin-brief') savedId = adminBrief(req, who);
    else if (req.action === 'admin-sub') adminSubmission(req, who);
    else if (req.action === 'admin-made') savedId = adminMade(req, who); // Made by the Squad: add, edit, hide or show a published Reel
    else if (req.action === 'admin-settings') adminSettings(req);
    else if (req.action === 'admin-account') adminAccount(req, who); // reset a password or take a bio down
    else if (req.action === 'admin-broll') { brollRefresh(); return reply({ ok: true, refreshed: true }); } // B-roll library: show Drive changes now (upload.gs)
    else if (req.action === 'admin-discussion-migrate') { return reply({ ok: true, added: migrateBuildOns() }); } // copy older build-ons into the discussions sheet (idempotent)
    else if (req.action === 'admin-cast-videos') { castVideosRefresh(); return reply({ ok: true, refreshed: true }); } // casting videos: show Drive changes now (upload.gs)
    else if (req.action === 'admin-photos') return reply(refreshPhotoBucket()); // Photo Bucket: index new images, show sheet changes now (photos.gs)
    else if (req.action === 'admin-call') adminCall(req, who); // approve a public casting call, keep it in the Club, close or reopen (upload.gs)
    else if (req.action !== 'admin-data') return reply({ ok: false, error: 'Unknown request.' });
    return reply(Object.assign(adminData(), { savedId: savedId }));
  } catch (err) { console.error(err); return reply({ ok: false, error: String(err && err.message || err) }); }
  finally { lock.releaseLock(); }
}
function adminData() {
  const settings = clubSettings(), briefs = allBriefs(), subs = allSubmissions(), members = allMembers(true);
  const part = participation(members, briefs, subs, settings);
  return { ok: true, accounts: allAccounts(), settings: settings, applications: allApplications(), members: members, briefs: briefs.slice().sort(byWeek).reverse(), current: (currentBrief(briefs) || {}).id || '',
    submissions: subs.slice(-300).reverse(), participation: part, analytics: clubAnalytics(members, briefs, subs, part), calls: allCalls(), made: allMade() };
}
function allApplications() {
  const sheet = applySheet(), rows = readTable(sheet, APPLY_COLUMNS), idx = headerIndex(sheet, APPLY_COLUMNS);
  return rows.filter(r => r.name).map(r => {
    if (!r.id && idx.id) { r.id = newId('a'); sheet.getRange(r._row, idx.id).setValue(r.id); } // older rows get an ID the first time they're read
    const o = {}; APPLY_COLUMNS.forEach(([k]) => { o[k] = k === 'submitted' || k === 'reviewed' ? isoTime(r[k]) : String(r[k] || ''); });
    o.status = appStatus(r.status); return o;
  }).reverse();
}
function adminApplication(req, who) {
  const sheet = applySheet(), a = readTable(sheet, APPLY_COLUMNS).find(r => r.id && r.id === String(req.id || ''));
  if (!a) throw new Error('That application wasn’t found. Refresh and try again.');
  const status = pick(req.status, APP_STATUSES, ''), patch = { reviewedBy: who, reviewed: new Date() };
  if (status) patch.status = status;
  if (typeof req.notes === 'string') patch.notes = text(req.notes).slice(0, 1000);
  writeRow(sheet, APPLY_COLUMNS, patch, a._row);
  if (status !== 'Approved') return;
  const msheet = clubSheet('Members'), cols = CLUB_TABS['Members'], m = readTable(msheet, cols).find(r => sameName(r.name, a.name));
  const base = { status: 'Active', roles: a.roles, market: a.market || a.region, instagram: a.instagram, interests: a.interests, request: '', requestUntil: '', requestNote: '', updated: new Date(), updatedBy: who };
  if (m) writeRow(msheet, cols, base, m._row);
  else writeRow(msheet, cols, Object.assign(base, { name: clean(a.name), joined: todayIso() }), 0);
  if (!m || pick(m.status, MEMBER_STATUSES, 'Active') !== 'Active') logActivity('join', clean(a.name), 'joined the Creators Club', '');
}
function adminMember(req, who) {
  const sheet = clubSheet('Members'), cols = CLUB_TABS['Members'], name = clean(req.name);
  if (!name) throw new Error('Add a name.');
  const m = readTable(sheet, cols).find(r => sameName(r.name, name)), patch = { updated: new Date(), updatedBy: who };
  if (req.status) patch.status = pick(req.status, MEMBER_STATUSES, 'Active');
  if (typeof req.notes === 'string') patch.notes = text(req.notes).slice(0, 1000);
  if (req.clearRequest) { patch.request = ''; patch.requestUntil = ''; patch.requestNote = ''; }
  ['roles', 'market', 'instagram', 'interests'].forEach(k => { if (typeof req[k] === 'string') patch[k] = text(req[k]).slice(0, 300); });
  if (m) writeRow(sheet, cols, patch, m._row);
  else writeRow(sheet, cols, Object.assign({ name: name, status: 'Active', joined: todayIso() }, patch), 0);
}
// Adds the current Squad as founding members. Skips anyone already on the roster.
function adminSeed(req, who) {
  const sheet = clubSheet('Members'), cols = CLUB_TABS['Members'], have = readTable(sheet, cols), claimed = claimedNames();
  (Array.isArray(req.members) ? req.members : []).slice(0, 60).forEach(p => {
    const name = clean(p && p.name); if (!name || have.some(r => sameName(r.name, name)) || claimed.some(x => sameName(x, name))) return; // claimed names are on the roster by full name
    writeRow(sheet, cols, { name: name, status: 'Active', market: text(p.market).slice(0, 80), instagram: text(p.instagram).slice(0, 60), joined: todayIso(), notes: 'Founding member', updated: new Date(), updatedBy: who }, 0);
    have.push({ name: name });
  });
}
function adminBrief(req, who) {
  const sheet = clubSheet('Weekly briefs'), cols = CLUB_TABS['Weekly briefs'], rows = readTable(sheet, cols), op = String(req.op || 'save');
  const b = req.brief || {}, found = rows.find(r => r.id && r.id === String(b.id || ''));
  if (op === 'duplicate') {
    if (!found) throw new Error('That brief wasn’t found.');
    const src = briefOut(found), gap = 7 * (clubSettings().briefEveryWeeks || 2), shift = d => d ? addDays(d, gap) : '';
    const copy = Object.assign({}, src, { id: newId('b'), status: 'Draft', weekStart: shift(src.weekStart), weekEnd: shift(src.weekEnd), updated: new Date(), updatedBy: who });
    writeRow(sheet, cols, copy, 0); return copy.id;
  }
  if (op === 'delete') { // logged posts keep the brief's title, so their history still reads
    if (!found) throw new Error('That brief wasn’t found. Refresh and try again.');
    sheet.deleteRow(found._row); return '';
  }
  if (op === 'publish' || op === 'archive' || op === 'unpublish') {
    if (!found) throw new Error('That brief wasn’t found.');
    const status = { publish: 'Published', archive: 'Archived', unpublish: 'Draft' }[op];
    if (status === 'Published' && !isoDay(found.weekStart)) throw new Error('Add the week’s start date before publishing.');
    writeRow(sheet, cols, { status: status, updated: new Date(), updatedBy: who }, found._row);
    if (status === 'Published') logActivity('brief', '', 'New brief: “' + (found.title || found.theme) + '”', '');
    return found.id;
  }
  const patch = {};
  cols.forEach(([k]) => { if (['id', 'status', 'updated', 'updatedBy'].indexOf(k) < 0 && typeof b[k] === 'string') patch[k] = k === 'weekStart' || k === 'weekEnd' ? isoDay(b[k]) : text(b[k]).slice(0, 3000); });
  if (!found && !patch.title && !patch.theme) throw new Error('Give the brief a title or a theme.');
  patch.updated = new Date(); patch.updatedBy = who;
  if (req.publish && !(patch.weekStart || (found && isoDay(found.weekStart)))) throw new Error('Add the start date before publishing.');
  let id = found && found.id;
  if (found) writeRow(sheet, cols, patch, found._row);
  else { id = newId('b'); writeRow(sheet, cols, Object.assign({ id: id, status: 'Draft' }, patch), 0); }
  if (req.publish) return adminBrief({ op: 'publish', brief: { id: id } }, who); // "Save & publish"
  return id;
}
function adminSubmission(req, who) {
  const sheet = clubSheet('Submissions'), cols = CLUB_TABS['Submissions'], s = readTable(sheet, cols).find(r => r.id && r.id === String(req.id || ''));
  if (!s) throw new Error('That submission wasn’t found.');
  writeRow(sheet, cols, { status: pick(req.status, SUB_STATUSES, 'Submitted'), reviewedBy: who, reviewed: new Date() }, s._row);
}
function adminSettings(req) {
  const sheet = clubSheet('Settings'), cols = CLUB_TABS['Settings'], rows = readTable(sheet, cols), next = req.settings || {};
  // A new shared creator password (for first-time set-up and resets). Kept in Script properties, never in the sheet or the page.
  const fresh = String(req.creatorPassword || '').trim();
  if (fresh) {
    if (fresh.length < 8 || fresh.length > 60) throw new Error('The creator password needs 8 to 60 characters.');
    if (isCoordinator(fresh)) throw new Error('The creator password can’t be the coordinator password.');
    PropertiesService.getScriptProperties().setProperty('MENTOR_PASSCODE', fresh);
  }
  CLUB_DEFAULTS.forEach(([k, , about]) => {
    if (next[k] == null || k === 'coordinatorCode') return; // the code is only changed in the sheet
    let v = String(next[k]).trim();
    if (CLUB_NUMBERS.indexOf(k) >= 0) { const n = Math.round(Number(v)); if (v === '' || !isFinite(n) || n < 0 || n > 20) throw new Error('Numbers need to be between 0 and 20.'); v = String(n); }
    if (k === 'creatorCircleUrl' && v && !/^https:\/\/\S+$/.test(v)) throw new Error('The Creator Circle link needs to start with https://');
    const r = rows.find(x => x.key === k);
    if (r) writeRow(sheet, cols, { value: text(v) }, r._row); else writeRow(sheet, cols, { key: k, value: text(v), about: about }, 0);
  });
}

/* Reels tracker and content calendar (reels.html): coordinators add, edit, move and delete Reels right on the
   Reels – Status Report sheet. Columns: Title | Lead | Prompt (linked to the brief doc) | Deadline | Status | Folder.
   Rows under the "Future ideas" row are ideas. Only the cells that changed are written, so a coordinator's edit
   never overwrites someone else's formatting or links in the other cells. */
const REEL_STATUS_TEXT = { casting: 'CASTING', filming: 'FILMING', editing: 'IN EDIT', upcoming: 'SCHEDULED', posted: 'POSTED', idea: 'IDEA' };
function reelsSheet() { return SpreadsheetApp.openById(REELS_SHEET_ID).getSheets()[0]; }
function reelIdeasRow(sheet) {
  const last = sheet.getLastRow(); if (last < 2) return 0;
  const v = sheet.getRange(1, 1, last, 1).getDisplayValues();
  for (let i = 1; i < v.length; i++) if (/^future ideas/i.test(String(v[i][0]).trim())) return i + 1;
  return 0;
}
function httpsUrl(u) { const s = String(u || '').trim(); return /^https:\/\/[^\s"<>]+$/.test(s) ? s.slice(0, 500) : ''; }
function reelFields(x) {
  x = x || {};
  const status = Object.prototype.hasOwnProperty.call(REEL_STATUS_TEXT, x.status) ? x.status : 'upcoming';
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(String(x.deadline || '')) ? x.deadline : text(x.deadline).slice(0, 40);
  return { title: text(x.title).slice(0, 120), lead: clean(x.lead), status: status, deadline: deadline,
    prompt: text(x.prompt).slice(0, 600), briefUrl: httpsUrl(x.briefUrl), folderUrl: httpsUrl(x.folderUrl) };
}
function writeReelDeadline(range, value) {
  if (!value) return range.setValue('');
  const m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return range.setValue(value); // free text such as "PAST DUE"
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  const near = Math.abs(d.getTime() - Date.now()) < 150 * 864e5; // the sheet shows "Sunday 11/30"; far-off dates keep their year
  range.setValue(d).setNumberFormat(near ? 'dddd m/d' : 'dddd m/d/yyyy');
}
function adminReel(req) {
  const op = String(req.op || ''), sheet = reelsSheet();
  if (['create', 'update', 'delete'].indexOf(op) < 0) throw new Error('Unknown request.');
  let row = 0;
  if (op !== 'create') {
    row = Math.floor(Number(req.row));
    const now = row > 1 && row <= sheet.getLastRow() ? String(sheet.getRange(row, 1, 1, 1).getDisplayValues()[0][0]).trim() : '';
    if (!now || now !== String(req.was || '').trim()) throw new Error('That Reel changed on the sheet since this page loaded. Reload and try again.');
  }
  if (op === 'delete') { sheet.deleteRow(row); return reelsDone(0); }
  const next = reelFields(req.reel), was = op === 'create' ? null : reelFields(req.orig);
  if (!next.title) throw new Error('Give the Reel a title.');
  if (/^future ideas/i.test(next.title)) throw new Error('Pick a different title.');
  const ideas = reelIdeasRow(sheet), wasIdea = !!(row && ideas && row > ideas), idea = next.status === 'idea';
  let fresh = op === 'create';
  if (row && wasIdea !== idea) { sheet.deleteRow(row); row = 0; fresh = true; } // moving between Reels and Future ideas
  if (!row) {
    const marker = reelIdeasRow(sheet);
    if (idea) {
      if (!marker) sheet.getRange(sheet.getLastRow() + 1, 1, 1, 1).setValue('Future ideas');
      row = sheet.getLastRow() + 1;
    } else if (marker) { sheet.insertRowBefore(marker); row = marker; }
    else row = Math.max(sheet.getLastRow(), 1) + 1;
  }
  const changed = k => fresh || next[k] !== was[k];
  const cell = c => sheet.getRange(row, c, 1, 1);
  if (changed('title')) cell(1).setValue(next.title);
  if (changed('lead')) cell(2).setValue(next.lead);
  if (changed('prompt') || changed('briefUrl')) {
    if (next.prompt && next.briefUrl) cell(3).setRichTextValue(SpreadsheetApp.newRichTextValue().setText(next.prompt).setLinkUrl(next.briefUrl).build());
    else cell(3).setValue(next.prompt || next.briefUrl);
  }
  if (changed('deadline')) writeReelDeadline(cell(4), next.deadline);
  if (changed('status')) cell(5).setValue(REEL_STATUS_TEXT[next.status]);
  if (changed('folderUrl')) cell(6).setValue(next.folderUrl);
  return reelsDone(row);
}
function reelsDone(row) {
  CacheService.getScriptCache().remove('reels');
  return { ok: true, row: row, updated: new Date().toISOString(), reels: readReels() };
}

/* Made by the Squad (Dec 23, 2026): coordinators add a published Squad Reel in Coordinator tools: its Instagram link,
   title, a line about it, who it features (first names, from the caption) and a cover. The page shows Published rows
   after the Reels built into content.js. Hidden takes a Reel off the page; nothing is deleted. The cover is a small
   4:5 JPEG the page makes from the coordinator's image, kept in its cell as image data (no Drive file, no link). */
const MADE_COVER_MAX = 45000; // characters of image data; a sheet cell holds 50,000
const MADE_LIMIT = 40;        // Published Reels the page gets, so the page stays light
function madeLink(u) { // the post's own address, without tracking: https://www.instagram.com/reel/ID/ or /p/ID/
  const m = String(u || '').trim().match(/^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(reel|reels|p)\/([\w-]{5,40})\/?(?:[?#].*)?$/);
  return m ? 'https://www.instagram.com/' + (m[1] === 'p' ? 'p' : 'reel') + '/' + m[2] + '/' : '';
}
const madeCover = c => { const s = String(c || ''); return s.length <= MADE_COVER_MAX && /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(s) ? s : ''; };
const madeNames = v => String(v || '').split(/\s*,\s*/).map(clean).filter(Boolean).slice(0, 30);
function madeOut(r) {
  return { id: r.id, status: pick(r.status, MADE_STATUSES, 'Published'), title: r.title, url: madeLink(r.url), description: r.description,
    featuring: madeNames(r.featuring), posted: isoDay(r.posted), cover: madeCover(r.cover), updated: isoTime(r.updated), updatedBy: r.updatedBy };
}
function allMade() { return readTable(clubSheet('Made by the Squad'), CLUB_TABS['Made by the Squad']).filter(r => r.id).map(madeOut); }
function adminMade(req, who) {
  const sheet = clubSheet('Made by the Squad'), cols = CLUB_TABS['Made by the Squad'], rows = readTable(sheet, cols), op = String(req.op || 'save');
  const m = req.reel || {}, found = rows.find(r => r.id && r.id === String(m.id || ''));
  if (op === 'hide' || op === 'show') {
    if (!found) throw new Error('That Reel wasn’t found. Refresh and try again.');
    writeRow(sheet, cols, { status: op === 'hide' ? 'Hidden' : 'Published', updated: new Date(), updatedBy: who }, found._row);
    return madeDone(found.id);
  }
  if (op !== 'save') throw new Error('Unknown request.');
  const url = madeLink(m.url), title = text(m.title).slice(0, 120);
  if (!url) throw new Error('Use the Reel’s Instagram link, like https://www.instagram.com/reel/…');
  if (!title) throw new Error('Give the Reel a title.');
  const postId = u => (madeLink(u).match(/\/([\w-]+)\/$/) || [])[1] || ''; // /p/ID and /reel/ID are the same post
  const twin = rows.find(r => r.id && r !== found && postId(r.url) === postId(url));
  if (twin) throw new Error('That Reel is already in Made by the Squad' + (pick(twin.status, MADE_STATUSES, 'Published') === 'Hidden' ? ', hidden. Show it instead.' : '.'));
  const patch = { title: title, url: url, description: text(m.description).slice(0, 300), featuring: madeNames(m.featuring).join(', '),
    posted: isoDay(m.posted) || '', updated: new Date(), updatedBy: who };
  if (m.cover) { patch.cover = madeCover(m.cover); if (!patch.cover) throw new Error('That cover didn’t come through. Pick the image again.'); }
  let id = found && found.id;
  if (found) writeRow(sheet, cols, patch, found._row);
  else { id = newId('m'); writeRow(sheet, cols, Object.assign({ id: id, status: 'Published' }, patch), 0); }
  return madeDone(id);
}
function madeDone(id) { madeForget(); return id; }
/* GET ?action=made: Published Reels for the page, anyone can read (they are public posts). Cached in parts, because the
   covers are larger than one cache entry holds; any coordinator change clears it. */
function madeForget() { const c = CacheService.getScriptCache(), n = Number(c.get('made:n') || 0); c.removeAll(['made:n'].concat(Array.from({ length: n }, (_, i) => 'made:' + i))); }
function madeReply() {
  const c = CacheService.getScriptCache(), n = Number(c.get('made:n') || 0);
  if (n) { const keys = Array.from({ length: n }, (_, i) => 'made:' + i), got = c.getAll(keys);
    if (keys.every(k => got[k] != null)) return ContentService.createTextOutput(keys.map(k => got[k]).join('')).setMimeType(ContentService.MimeType.JSON); }
  const reels = allMade().filter(r => r.status === 'Published' && r.url && r.title).slice(0, MADE_LIMIT)
    .map(r => ({ id: r.id, title: r.title, url: r.url, description: r.description, featuring: r.featuring, posted: r.posted, cover: r.cover }));
  const out = JSON.stringify({ ok: true, reels: reels }), parts = {};
  for (let i = 0; i * 90000 < out.length; i++) parts['made:' + i] = out.slice(i * 90000, (i + 1) * 90000);
  parts['made:n'] = String(Object.keys(parts).length);
  try { c.putAll(parts, 600); } catch (err) { console.error(err); }
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Creator accounts: your own password, and your bio ----------
   The shared creator password (MENTOR_PASSCODE) is only for setting up: a creator picks their name and a password of
   their own, then signs in with those. It never signs anyone in by itself (isMentor, upload.gs). Passwords are never stored, only a salted, stretched hash. Each signed-in
   device gets a random key; only its hash is kept (the last 5 devices). Coordinators can reset a password from the
   Roster tab, and the creator sets a new one with the creator password. Bios show on Meet the Squad. */
const ACCOUNT_COLS = CLUB_TABS['Accounts'] = [['id', 'Account ID'], ['name', 'Name'], ['bio', 'Bio'], ['bioUpdated', 'Bio updated'], ['hash', 'Password hash'], ['salt', 'Salt'], ['tokens', 'Signed-in devices'], ['created', 'Created'], ['lastSignIn', 'Last sign-in'], ['resetBy', 'Reset by'], ['agreed', 'Agreed to guidelines'], ['claimed', 'Claimed Squad name']];
const BIO_MAX = 400;
function hexOf(bytes) { return bytes.map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join(''); }
function sha(s) { return hexOf(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)); }
function pwHash(password, salt) {
  let h = String(password);
  for (let i = 0; i < 400; i++) h = hexOf(Utilities.computeHmacSha256Signature(h + String(password), String(salt)));
  return h;
}
function accountsSheet() { return clubSheet('Accounts'); }
function allAccountRows() { return readTable(accountsSheet(), ACCOUNT_COLS).filter(a => a.name); }
function findAccount(name) { return allAccountRows().find(a => sameName(a.name, name)) || null; }
const tokenList = a => String(a.tokens || '').split(',').filter(Boolean);
function forgetTokens(hashes) { const c = CacheService.getScriptCache(); hashes.forEach(h => c.remove('acct:' + h)); }
// "acct.<account id>.<secret>" -> the creator's name, or '' (cached for 10 minutes).
function accountName(key) {
  const m = String(key || '').match(/^acct\.([\w-]{8,40})\.([\w-]{20,80})$/); if (!m) return '';
  const cache = CacheService.getScriptCache(), th = sha(m[2]), hit = cache.get('acct:' + th);
  if (hit) return hit === '-' ? '' : hit;
  const a = allAccountRows().find(r => String(r.id) === m[1]);
  const name = a && a.hash && tokenList(a).indexOf(th) >= 0 ? String(a.name) : '';
  cache.put('acct:' + th, name || '-', 600);
  return name;
}
function issueKey(a) {
  const secret = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), keep = tokenList(a);
  const dropped = keep.length >= 5 ? keep.slice(0, keep.length - 4) : [];
  writeRow(accountsSheet(), ACCOUNT_COLS, { tokens: keep.slice(-4).concat(sha(secret)).join(','), lastSignIn: new Date() }, a._row);
  forgetTokens(dropped);
  return 'acct.' + a.id + '.' + secret;
}
// Accounts use full names ("Kristin Smith"). Creators set up their password with their first and last name.
function fullNameProblem(name) {
  const words = String(name || '').trim().split(/\s+/).filter(w => /\p{L}/u.test(w));
  return words.length < 2 ? 'Enter your full name, first and last, as it appears in Disco.' : '';
}
// The roster may still list someone by first name only ("Kristin"): a signed-in full name maps to that entry when it's
// the only one with that first name, so their posts and standing stay together. An exact roster match always wins.
function rosterName(full) {
  const ms = readTable(clubSheet('Members'), CLUB_TABS['Members']).filter(m => m.name);
  const exact = ms.find(m => sameName(m.name, full)); if (exact) return String(exact.name);
  const first = String(full || '').trim().split(/\s+/)[0];
  const solo = ms.filter(m => !/\s/.test(String(m.name).trim()) && sameName(m.name, first));
  return solo.length === 1 ? String(solo[0].name) : String(full);
}
function sharedPassword(key) {
  const want = PropertiesService.getScriptProperties().getProperty('MENTOR_PASSCODE');
  return !!want && String(key || '').trim().toLowerCase() === want.trim().toLowerCase();
}
// Set-up and the name list take the shared creator password. Wrong guesses are capped, so it can't be brute-forced.
function setupKeyProblem(key) {
  if (sharedPassword(key) || isCoordinator(key)) return '';
  const cache = CacheService.getScriptCache(), tries = Number(cache.get('setup-tries') || 0);
  cache.put('setup-tries', String(tries + 1), 600);
  return tries >= 30 ? 'Too many tries. Wait a few minutes and try again.' : 'locked';
}
function setupLocked(problem) { return problem === 'locked' ? locked() : reply({ ok: false, locked: true, error: problem }); }
function passwordProblem(pw, name) {
  pw = String(pw || '');
  if (sharedPassword(pw) || isCoordinator(pw)) return 'Pick a password that’s yours, not the shared one.';
  if (pw.length < 8) return 'Use at least 8 characters.';
  if (pw.length > 200) return 'That password is too long.';
  if (sameName(pw, name)) return 'Don’t use your name as your password.';
  return '';
}
function accountOut(a, key) {
  return { ok: true, key: key || undefined, name: String(a.name), claimed: String(a.claimed || ''), bio: String(a.bio || ''), bioSet: !!a.bioUpdated };
}
/* Claiming a name: the current Squad is listed by first name ("Kristin") on the roster, Meet the Squad and older ideas.
   A member claims theirs while setting up their password and adds their last name. The roster row (and any posts
   logged under the first name) move to the full name, so the roster ends up with everyone's full name. */
const claimOf = a => String(a && a.claimed || '').trim();
function claimedNames() { return allAccountRows().filter(a => a.hash && claimOf(a)).map(claimOf); }
function claimedPairs() { return allAccountRows().filter(a => a.hash && claimOf(a)).map(a => ({ claimed: claimOf(a), name: String(a.name) })); }
// A claim is a Squad first name ("Kristin" -> "Kristin Smith") or a full roster name (an approved applicant, "Ana Lopez").
const claimFits = (name, claim) => sameName(name, claim) || sameName(String(name).trim().split(/\s+/)[0], claim);
// POST account-claimable { key: the creator password }: roster names nobody has claimed yet, for the set-up form.
function claimableRoster(req) {
  const keyProblem = setupKeyProblem(req.key); if (keyProblem) return setupLocked(keyProblem);
  const taken = allAccountRows().filter(a => a.hash), used = n => taken.some(a => sameName(a.name, n) || sameName(claimOf(a), n));
  const names = readTable(clubSheet('Members'), CLUB_TABS['Members']).filter(m => m.name && ['Active', 'Needs Check-In', 'Paused'].indexOf(pick(m.status, MEMBER_STATUSES, 'Active')) >= 0).map(m => String(m.name)).filter(n => !used(n));
  return reply({ ok: true, names: names, shared: sharedPassword(req.key) });
}
// Gives an account its Squad name, if nobody else has it; then syncs the roster. Returns an error message or ''.
function claimFor(a, claim) {
  if (!claim) return 'Choose the Squad name to link.';
  if (!claimFits(String(a.name), claim)) return String(a.name) + ' doesn’t start with ' + claim + '.';
  const holder = allAccountRows().find(x => x.hash && sameName(claimOf(x), claim) && !sameName(x.name, a.name));
  if (holder) return claim + ' was already claimed by ' + holder.name + '.';
  writeRow(accountsSheet(), ACCOUNT_COLS, { claimed: claim }, a._row);
  syncRoster(String(a.name), claim); CacheService.getScriptCache().remove('bios');
  return '';
}
// Accounts set up before claiming existed: on sign-in, claim the first name when it's on the roster and still free.
function autoClaim(a) {
  if (claimOf(a)) return;
  const first = String(a.name).split(/\s+/)[0];
  if (readTable(clubSheet('Members'), CLUB_TABS['Members']).some(m => sameName(m.name, first))) claimFor(a, first);
}
function syncRoster(full, claim) {
  const msheet = clubSheet('Members'), cols = CLUB_TABS['Members'], rows = readTable(msheet, cols);
  const exact = rows.find(r => sameName(r.name, full)), first = claim ? rows.find(r => sameName(r.name, claim)) : null;
  if (!exact && first) writeRow(msheet, cols, { name: full, updated: new Date(), updatedBy: full }, first._row); // "Kristin" -> "Kristin Smith"
  else if (!exact && claim) writeRow(msheet, cols, { name: full, status: 'Active', joined: todayIso(), notes: 'Founding member (claimed their profile)', updated: new Date(), updatedBy: full }, 0);
  if (!claim) return;
  const ssheet = clubSheet('Submissions'), scols = CLUB_TABS['Submissions'];
  readTable(ssheet, scols).filter(s => sameName(s.name, claim)).forEach(s => writeRow(ssheet, scols, { name: full }, s._row));
}
// POST account-setup { key: the creator password, name (full), claim (their first name on the current Squad list, if any), password }
function accountSetup(req) {
  const keyProblem = setupKeyProblem(req.key); if (keyProblem) return setupLocked(keyProblem);
  const name = clean(req.name), claim = clean(req.claim);
  const nameProblem = fullNameProblem(name); if (nameProblem) return reply({ ok: false, fullName: true, error: nameProblem });
  if (claim && !claimFits(name, claim)) return reply({ ok: false, fullName: true, error: 'Your full name should start with ' + claim + '.' });
  if (req.agreed !== true) return reply({ ok: false, error: 'Check the box to agree to the Creators Club guidelines.' });
  const problem = passwordProblem(req.password, name); if (problem) return reply({ ok: false, error: problem });
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sheet = accountsSheet(); let a = findAccount(name);
    if (a && a.hash) return reply({ ok: false, taken: true, error: a.name + ' already has a password. Sign in with your name and your own password, or ask a coordinator to reset it.' });
    const holder = claim ? allAccountRows().find(x => x.hash && sameName(claimOf(x), claim) && !sameName(x.name, name)) : null;
    if (holder) return reply({ ok: false, taken: true, error: claim + ' was already claimed by ' + holder.name + '. If that isn’t you, ask a coordinator.' });
    const salt = Utilities.getUuid(), patch = { salt: salt, hash: pwHash(req.password, salt), tokens: '', resetBy: '', agreed: new Date(), claimed: claim || (a ? claimOf(a) : '') };
    if (a) writeRow(sheet, ACCOUNT_COLS, patch, a._row);
    else writeRow(sheet, ACCOUNT_COLS, Object.assign(patch, { id: 'a' + Utilities.getUuid().replace(/-/g, '').slice(0, 15), name: name, created: new Date() }), 0);
    a = findAccount(name);
    syncRoster(String(a.name), claimOf(a));
    return reply(accountOut(a, issueKey(a)));
  } finally { lock.releaseLock(); }
}
// POST account-login { name, password }: a few tries per name every 15 minutes.
function accountLogin(req) {
  const name = clean(req.name), pw = String(req.password || '');
  if (!name || !pw) return reply({ ok: false, wrong: true, error: 'Enter your full name and your password.' });
  if (fullNameProblem(name)) return reply({ ok: false, wrong: true, fullName: true, error: 'Use your full name, first and last.' });
  const cache = CacheService.getScriptCache(), k = 'login:' + name.toLowerCase(), tries = Number(cache.get(k) || 0);
  if (tries >= 10) return reply({ ok: false, error: 'Too many tries. Wait 15 minutes and try again, or ask a coordinator to reset your password.' });
  const a = findAccount(name);
  if (!a || !a.hash || pwHash(pw, a.salt) !== String(a.hash)) {
    cache.put(k, String(tries + 1), 900);
    return reply({ ok: false, wrong: true, noAccount: !a || !a.hash, error: 'That name and password don’t match.' });
  }
  cache.remove(k);
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { autoClaim(a); return reply(accountOut(findAccount(name), issueKey(findAccount(name)))); } finally { lock.releaseLock(); }
}
// Signed-in creators: read their account, change their password, sign out, and save or delete their bio.
function accountReply(req, name) {
  if (!name) return reply({ ok: false, noAccount: true, error: 'Sign in with your own password to do that.' });
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sheet = accountsSheet(), a = findAccount(name), mine = sha(String(req.key).split('.')[2] || '');
    if (!a) return reply({ ok: false, noAccount: true, error: 'Sign in with your own password to do that.' });
    if (req.action === 'account-password') {
      if (pwHash(String(req.current || ''), a.salt) !== String(a.hash)) return reply({ ok: false, error: 'Your current password doesn’t match.' });
      const problem = passwordProblem(req.password, name); if (problem) return reply({ ok: false, error: problem });
      const salt = Utilities.getUuid();
      writeRow(sheet, ACCOUNT_COLS, { salt: salt, hash: pwHash(req.password, salt), tokens: mine }, a._row); // other devices are signed out
      forgetTokens(tokenList(a).filter(h => h !== mine));
    } else if (req.action === 'account-signout') {
      writeRow(sheet, ACCOUNT_COLS, { tokens: tokenList(a).filter(h => h !== mine).join(',') }, a._row);
      forgetTokens([mine]);
      return reply({ ok: true });
    } else if (req.action === 'bio-save') {
      const bio = text(req.bio).replace(/\s+/g, ' ').slice(0, BIO_MAX);
      if (!bio) return reply({ ok: false, error: 'Write your bio first, or delete it instead.' });
      writeRow(sheet, ACCOUNT_COLS, { bio: bio, bioUpdated: new Date() }, a._row);
      CacheService.getScriptCache().remove('bios');
    } else if (req.action === 'bio-delete') {
      writeRow(sheet, ACCOUNT_COLS, { bio: '', bioUpdated: new Date() }, a._row);
      CacheService.getScriptCache().remove('bios');
    }
    return reply(accountOut(findAccount(name)));
  } finally { lock.releaseLock(); }
}
// GET bios (public): every bio a creator has written or deleted. An empty bio means "show no bio".
function readBios() {
  const cache = CacheService.getScriptCache(), hit = cache.get('bios');
  if (hit) return JSON.parse(hit);
  const out = allAccountRows().filter(a => a.bioUpdated).map(a => ({ name: String(a.name), claimed: claimOf(a), bio: String(a.bio || '').replace(/^'/, '') }));
  cache.put('bios', JSON.stringify(out), 120);
  return out;
}
function allAccounts() {
  return allAccountRows().map(a => ({ name: String(a.name), claimed: claimOf(a), hasPassword: !!a.hash, bio: String(a.bio || ''), bioSet: !!a.bioUpdated, lastSignIn: isoTime(a.lastSignIn) }));
}
// Coordinators: reset a creator's password (they set a new one with the creator password), or take a bio down.
function adminAccount(req, who) {
  const a = findAccount(req.name); if (!a) throw new Error('No account for that name.');
  if (req.op === 'reset') { writeRow(accountsSheet(), ACCOUNT_COLS, { hash: '', salt: '', tokens: '', resetBy: who }, a._row); forgetTokens(tokenList(a)); }
  else if (req.op === 'clear-bio') { writeRow(accountsSheet(), ACCOUNT_COLS, { bio: '', bioUpdated: new Date() }, a._row); CacheService.getScriptCache().remove('bios'); }
  else if (req.op === 'claim') { const err = claimFor(a, clean(req.claim)); if (err) throw new Error(err); } // link an account made before claiming existed
  else throw new Error('Unknown request.');
}
