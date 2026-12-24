// Creators Club 2.0 backend (apps-script/upload.gs + club.gs) against an in-memory Google Sheets.
// Covers: apply -> review -> approve -> brief -> submit -> participation -> pause -> coordinator gate.
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.join(__dirname, '..');

function fakeGoogle(props) {
  const books = new Map(); let n = 0;
  const range = (sheet, r, c, nr = 1, nc = 1) => ({
    getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => ((sheet.rows[r - 1 + i] || [])[c - 1 + j] ?? ''))),
    setValues(v) { v.forEach((row, i) => row.forEach((x, j) => sheet.set(r + i, c + j, x))); return this; },
    setValue(x) { sheet.set(r, c, x); delete sheet.links[r + ',' + c]; return this; },
    getDisplayValues() { return this.getValues().map(row => row.map(v => v instanceof Date ? (sheet.formats[r + ',' + c] || '').includes('yyyy') ? `${v.getMonth() + 1}/${v.getDate()}/${v.getFullYear()}` : `${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][v.getDay()]} ${v.getMonth() + 1}/${v.getDate()}` : String(v))); },
    getRichTextValues() { return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => ({ getLinkUrl: () => sheet.links[(r + i) + ',' + (c + j)] || null }))); },
    setRichTextValue(v) { sheet.set(r, c, v.text); sheet.links[r + ',' + c] = v.link; return this; },
    setNumberFormat(f) { sheet.formats[r + ',' + c] = f; return this; },
    setFontWeight() { return this; }, setBackground() { return this; }, setDataValidation() { return this; }
  });
  const makeSheet = name => {
    const sheet = { name, rows: [], links: {}, formats: {},
      shift(at, by) { const move = o => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => { const [rr, cc] = k.split(',').map(Number); if (rr < at) return [[k, v]]; if (by < 0 && rr === at) return []; return [[(rr + by) + ',' + cc, v]]; })); this.links = move(this.links); this.formats = move(this.formats); },
      insertRowBefore(at) { this.shift(at, 1); this.rows.splice(at - 1, 0, []); }, deleteRow(at) { this.shift(at, -1); this.rows.splice(at - 1, 1); },
      set(r, c, x) { while (this.rows.length < r) this.rows.push([]); const row = this.rows[r - 1]; while (row.length < c) row.push(''); row[c - 1] = x; },
      getName() { return this.name; }, setName(x) { this.name = x; },
      getLastRow() { let i = this.rows.length; while (i && !this.rows[i - 1].some(v => v !== '')) i--; return i; },
      getLastColumn() { return Math.max(0, ...this.rows.map(r => { let j = r.length; while (j && r[j - 1] === '') j--; return j; })); },
      getMaxRows() { return 1000; }, setFrozenRows() {}, appendRow(v) { const r = this.getLastRow() + 1; v.forEach((x, j) => this.set(r, j + 1, x)); },
      getRange(r, c, nr, nc) { return range(this, r, c, nr, nc); }, getDataRange() { return range(this, 1, 1, Math.max(this.getLastRow(), 1), Math.max(this.getLastColumn(), 1)); }
    };
    return sheet;
  };
  const makeBook = title => { const id = 'book' + (++n), book = { id, title, sheets: [makeSheet('Sheet1')],
    getId: () => id, getSheets() { return this.sheets; }, getSheetByName(x) { return this.sheets.find(s => s.name === x) || null; },
    insertSheet(x) { const s = makeSheet(x); this.sheets.push(s); return s; }, setSpreadsheetTimeZone() {} }; books.set(id, book); return book; };
  const folders = new Map(), made = [];
  const folder = (id, name = id) => { if (!folders.has(id)) folders.set(id, { id, name, kids: new Map(), getId() { return this.id; }, getName() { return this.name; }, getUrl() { return 'https://drive.google.com/drive/folders/' + this.id; },
    getParents: () => ({ hasNext: () => false }), isTrashed: () => false, getFoldersByName(n) { const f = this.kids.get(n); return { hasNext: () => !!f, next: () => f }; }, getFolders() { const all = [...this.kids.values()]; let i = 0; return { hasNext: () => i < all.length, next: () => all[i++] }; },
    createFolder(n) { const f = folder(this.id + '/' + n, n); this.kids.set(n, f); made.push(f.id); return f; } }); return folders.get(id); };
  const validation = { requireValueInList() { return this; }, setAllowInvalid() { return this; }, build() { return {}; } };
  const store = new Map(Object.entries(props));
  const cache = new Map(), sheetClock = { v: 1 }; // sheetClock: when the index sheet was last edited
  return { books, made, sheetClock, cache,
    SpreadsheetApp: { create: makeBook, openById: id => { const b = books.get(id); if (!b) throw Error('missing'); return b; }, newDataValidation: () => validation,
      newRichTextValue: () => { const v = {}; return { setText(t) { v.text = t; return this; }, setLinkUrl(l) { v.link = l; return this; }, build: () => v }; } },
    DriveApp: { getFileById: () => ({ moveTo() {}, getLastUpdated: () => new Date(sheetClock.v) }), getFolderById: id => folder(id) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => store.get(k) ?? null, setProperty: (k, v) => store.set(k, v), getProperties: () => Object.fromEntries(store) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: k => cache.get(k) ?? null, put: (k, v) => cache.set(k, v), remove: k => cache.delete(k), removeAll: ks => ks.forEach(k => cache.delete(k)), putAll: o => Object.entries(o).forEach(([k, v]) => cache.set(k, v)), getAll: ks => Object.fromEntries(ks.filter(k => cache.has(k)).map(k => [k, cache.get(k)])) }) },
    Utilities: { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, getUuid: () => require('node:crypto').randomUUID(),
      computeDigest: (alg, v) => [...require('node:crypto').createHash(alg).update(String(v), 'utf8').digest()].map(x => x > 127 ? x - 256 : x),
      computeHmacSha256Signature: (v, k) => [...require('node:crypto').createHmac('sha256', String(k)).update(String(v), 'utf8').digest()].map(x => x > 127 ? x - 256 : x),
      formatDate: (d, tz, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d).map(x => [x.type, x.value])); return f === 'yyyy-MM-dd' ? `${p.year}-${p.month}-${p.day}` : d.toISOString(); } },
    ContentService: { createTextOutput: s => ({ setMimeType() { return JSON.parse(s); } }), MimeType: { JSON: 'json' } },
    UrlFetchApp: { fetch: (url, opts) => { made.push(JSON.parse(opts.payload).parents[0]); return { getHeaders: () => ({ Location: 'https://upload.example/x' }), getResponseCode: () => 200 }; } }, ScriptApp: { getOAuthToken: () => "" }, Session: {}, console: { log: console.log, error() {} }
  };
}
function boot(props = { MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123' }) {
  const g = fakeGoogle(props), ctx = vm.createContext({ ...g, Date, Math, JSON, Intl, String, Number, Object, Array, Set, Map, RegExp, Error, isFinite, isNaN });
  for (const f of ['upload.gs', 'club.gs', 'photos.gs']) vm.runInContext(fs.readFileSync(path.join(root, 'apps-script', f), 'utf8'), ctx, { filename: f });
  const post = body => ctx.doPost({ postData: { contents: JSON.stringify(body) } });
  const get = p => ctx.doGet({ parameter: p });
  return { ctx, g, post, get };
}
// Dates in Phoenix time, like the script (todayIso).
const iso = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Phoenix' }).format(d), day = n => iso(new Date(Date.now() + n * 864e5));
// The shared creator password is never a key: members use their own sign-in. Most checks below act with the
// coordinator password as the key (like the old shared key, it carries no account name).
const key = 'Coord-123', coord = { key, coordKey: 'Coord-123', coordName: 'Taylor' };

const t = boot();
// Workflow: specialist applies (no password needed).
let r = t.post({ action: 'apply', application: { name: 'Ana Lopez', region: 'West', market: 'Phoenix', instagram: 'ana.babygear', roles: 'On-camera creator, Editor', camera: 'Love it', why: 'I love teaching.', capacity: '1–2 posts a week', interests: 'Car seats', experience: 'Beginner', agreed: true } });
assert.equal(r.ok, true);
// The shared creator password opens nothing by itself.
for (const a of ['ideas', 'club', 'activity', 'applications', 'reels', 'drivemap', 'gate']) assert.equal(t.get({ action: a, key: 'shared-test-pass' }).locked, true, a);
for (const a of ['idea-save', 'club-submit', 'pitch', 'start', 'admin-data', 'account-me']) assert.equal(t.post({ action: a, key: 'shared-test-pass', coordKey: 'nope' }).locked, true, a);
// Applicants' details: coordinators only (no notes), status Submitted.
assert.equal(t.get({ action: 'applications', key }).locked, true);
r = t.get({ action: 'applications', key, coord: 'Coord-123' }); assert.equal(r.applications.length, 1); assert.equal(r.applications[0].status, 'Submitted'); assert.equal(r.applications[0].notes, undefined);
// Locked without the password; admin needs the coordinator code too.
assert.equal(t.get({ action: 'club', name: 'Ana Lopez' }).locked, true);
assert.equal(t.post({ action: 'admin-data', key }).coordLocked, true);
assert.equal(t.post({ action: 'admin-data', key, coordKey: 'nope' }).coordLocked, true);
assert.equal(t.post({ action: 'admin-data', coordKey: 'Coord-123' }).locked, true); // coordinator code alone isn't enough
// Not a member yet: club shows the application status, no submissions allowed.
r = t.get({ action: 'club', key, name: 'Ana Lopez' }); assert.equal(r.member, null); assert.equal(r.application.status, 'Submitted');
assert.equal(t.post({ action: 'club-submit', key, name: 'Ana Lopez', kind: 'flexible', url: 'https://instagram.com/p/x' }).ok, false);
// Admin reviews and approves.
r = t.post({ action: 'admin-data', ...coord }); assert.equal(r.ok, true); const appId = r.applications[0].id; assert.ok(appId);
r = t.post({ action: 'admin-app', ...coord, id: appId, status: 'Under Review', notes: 'Lovely energy' }); assert.equal(r.applications[0].status, 'Under Review'); assert.equal(r.applications[0].notes, 'Lovely energy');
r = t.post({ action: 'admin-app', ...coord, id: appId, status: 'Approved' });
const ana = r.members.find(m => m.name === 'Ana Lopez'); assert.equal(ana.status, 'Active'); assert.equal(ana.market, 'Phoenix'); assert.equal(r.applications[0].reviewedBy, 'Taylor');
// Seed the current Squad; no duplicates.
r = t.post({ action: 'admin-seed', ...coord, members: [{ name: 'Kristin', market: 'East' }, { name: 'Ana Lopez' }] }); assert.equal(r.members.length, 2);
// Whole weeks and months after joining count; backdate both members so there's history to check.
vm.runInContext(`(() => { const sh = clubSheet('Members'); readTable(sh, CLUB_TABS['Members']).forEach(m => writeRow(sh, CLUB_TABS['Members'], { joined: '${day(-70)}' }, m._row)); })()`, t.ctx);
r = t.post({ action: 'admin-data', ...coord }); assert.ok(r.participation.find(p => p.name === 'Kristin').weeksFinished >= 8);
assert.equal(r.settings.requiredPosts, 1); assert.equal(r.settings.requiredStories, 1); assert.equal(r.settings.briefEveryWeeks, 2); assert.equal(r.settings.requiredThemed, undefined);
// Briefs come every other week: a brief runs two weeks, and duplicating one moves it two weeks on.
r = t.post({ action: 'admin-brief', ...coord, brief: { title: 'Registry Mistakes', theme: 'Registry Mistakes', audios: 'Trending sound: “Oh no”', launches: 'New Nuna stroller', format: 'Instagram Reel', length: '15–30 seconds', weekStart: day(-28), cta: 'Explore the free Baby Concierge service.' } });
const past = r.savedId; assert.equal(r.briefs.find(b => b.id === past).status, 'Draft'); assert.equal(r.briefs.find(b => b.id === past).weekEnd, day(-15)); assert.equal(r.briefs.find(b => b.id === past).audios, 'Trending sound: “Oh no”');
r = t.post({ action: 'admin-brief', ...coord, op: 'publish', brief: { id: past } });
r = t.post({ action: 'admin-brief', ...coord, op: 'duplicate', brief: { id: past } }); const mid = r.savedId; assert.equal(r.briefs.find(b => b.id === mid).weekStart, day(-14));
r = t.post({ action: 'admin-brief', ...coord, op: 'publish', brief: { id: mid } });
r = t.post({ action: 'admin-brief', ...coord, brief: { title: 'Stroller Myths', weekStart: day(-1) } }); const cur = r.savedId;
r = t.post({ action: 'admin-brief', ...coord, op: 'publish', brief: { id: cur } }); assert.equal(r.current, cur);
r = t.post({ action: 'admin-brief', ...coord, op: 'duplicate', brief: { id: cur } }); const extra = r.savedId;
r = t.post({ action: 'admin-brief', ...coord, op: 'archive', brief: { id: extra } }); assert.equal(r.briefs.find(b => b.id === extra).status, 'Archived');
// Save & publish in one step (needs a start date), edit a live brief, and delete.
assert.match(t.post({ action: 'admin-brief', ...coord, publish: true, brief: { title: 'No date yet' } }).error, /start date/);
assert.equal(t.post({ action: 'admin-data', ...coord }).briefs.find(b => b.title === 'No date yet'), undefined); // nothing half-saved
r = t.post({ action: 'admin-brief', ...coord, publish: true, brief: { title: 'Holiday gifting', weekStart: day(30) } }); const gift = r.savedId; assert.equal(r.briefs.find(b => b.id === gift).status, 'Published');
r = t.post({ action: 'admin-brief', ...coord, brief: { id: gift, hooks: 'Gifts under $50' } }); assert.equal(r.briefs.find(b => b.id === gift).hooks, 'Gifts under $50'); assert.equal(r.briefs.find(b => b.id === gift).status, 'Published');
const before = r.briefs.length; r = t.post({ action: 'admin-brief', ...coord, op: 'delete', brief: { id: gift } });
assert.equal(r.ok, true); assert.equal(r.briefs.length, before - 1); assert.equal(r.briefs.find(b => b.id === gift), undefined); assert.equal(r.current, cur);
assert.equal(t.post({ action: 'admin-brief', ...coord, op: 'delete', brief: { id: gift } }).ok, false);
assert.equal(t.post({ action: 'admin-brief', key, op: 'delete', brief: { id: cur } }).coordLocked, true); // creators can't
// A creator logs a feed post (link required) and a story (link optional: stories disappear).
r = t.get({ action: 'club', key, name: 'ana lopez' }); assert.equal(r.brief.id, cur); assert.equal(r.member.status, 'Active'); assert.equal(r.member.notes, undefined); assert.equal(r.settings.requiredStories, 1);
assert.equal(t.post({ action: 'club-submit', key, name: 'Ana Lopez', kind: 'post', url: 'javascript:alert(1)' }).ok, false);
assert.equal(t.post({ action: 'club-submit', key, name: 'Ana Lopez', kind: 'post', url: '' }).ok, false);
r = t.post({ action: 'club-submit', key, name: 'Ana Lopez', kind: 'post', briefId: cur, url: 'https://www.instagram.com/reel/abc/' }); assert.equal(r.ok, true);
r = t.post({ action: 'club-submit', key, name: 'Ana Lopez', kind: 'story', note: 'Car seat check day' }); assert.equal(r.ok, true);
assert.equal(t.post({ action: 'club-submit', key, name: 'Ana Lopez', kind: 'story', date: day(3) }).ok, false); // not in the future
assert.equal(t.post({ action: 'club-submit', key, name: 'Ana Lopez', kind: 'story', date: day(-60) }).ok, false); // too long ago to self-report
// History: Ana shared a story every week until three weeks ago and a feed post every month; Kristin shared nothing.
const monday = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
const plus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const seed = []; for (let w = monday(day(-70)); w <= plus(monday(day(0)), -21); w = plus(w, 7)) seed.push(['story', plus(w, 2)]);
for (let d = -70; d <= -1; d += 10) seed.push(['post', day(d)]);
vm.runInContext(`(() => { const sh = clubSheet('Submissions'); ${JSON.stringify(seed)}.forEach(([kind, date], i) => writeRow(sh, CLUB_TABS['Submissions'], { id: 'seed' + i, submitted: new Date(), date: date, name: 'Ana Lopez', kind: kind, url: kind === 'post' ? 'https://www.instagram.com/p/' + i : '', status: 'Submitted' }, 0)); })()`, t.ctx);
r = t.post({ action: 'admin-data', ...coord });
const sub = r.submissions.find(s => s.briefId === cur); r = t.post({ action: 'admin-sub', ...coord, id: sub.id, status: 'Counted' }); assert.equal(r.submissions.find(s => s.id === sub.id).status, 'Counted');
const pk = r.participation.find(p => p.name === 'Kristin'), pa = r.participation.find(p => p.name === 'Ana Lopez');
assert.equal(pk.standing, 'Needs review'); assert.ok(pk.missedWeeks >= 4); assert.ok(pk.missedMonths >= 1);
assert.equal(pa.standing, 'Reminder'); assert.equal(pa.missedWeeks, 2); assert.equal(pa.missedMonths, 0); assert.equal(pa.thisWeek.stories, 1); assert.ok(pa.thisMonth.posts >= 1); assert.equal(pa.monthsMet, pa.monthsFinished);
assert.equal(r.analytics.activeCreators, 2); assert.equal(r.analytics.thisWeek.stories, 1); assert.equal(r.analytics.thisWeek.creators, 1); assert.equal(r.analytics.lastWeek.eligible, 2); assert.equal(r.analytics.lastWeek.rate, 0);
assert.ok(r.analytics.thisMonth.posts >= 1); assert.equal(r.analytics.briefsRun, 3);
// A story marked "Needs changes" stops counting.
const todays = r.submissions.find(s => s.kind === 'story' && s.date === day(0)); r = t.post({ action: 'admin-sub', ...coord, id: todays.id, status: 'Needs changes' });
assert.equal(r.participation.find(p => p.name === 'Ana Lopez').thisWeek.stories, 0);
// Older rows from the weekly model ("themed"/"flexible") read as feed posts.
vm.runInContext(`writeRow(clubSheet('Submissions'), CLUB_TABS['Submissions'], { id: 'old1', submitted: new Date(), name: 'Kristin', kind: 'themed', url: 'https://www.instagram.com/p/old', status: 'Submitted' }, 0)`, t.ctx);
r = t.post({ action: 'admin-data', ...coord }); assert.equal(r.submissions.find(s => s.id === 'old1').kind, 'post'); assert.equal(r.participation.find(p => p.name === 'Kristin').thisMonth.posts, 1);
// Creator requests a pause; status stays Active until a coordinator changes it.
assert.equal(t.post({ action: 'club-request', key, name: 'Kristin', type: 'pause', until: day(20), note: 'Family trip' }).ok, true);
r = t.post({ action: 'admin-data', ...coord }); let k = r.members.find(m => m.name === 'Kristin'); assert.equal(k.request, 'Pause'); assert.equal(k.status, 'Active');
r = t.post({ action: 'admin-member', ...coord, name: 'Kristin', status: 'Paused', clearRequest: true }); k = r.members.find(m => m.name === 'Kristin');
assert.equal(k.status, 'Paused'); assert.equal(k.request, ''); assert.equal(r.participation.find(p => p.name === 'Kristin').standing, 'Paused');
assert.equal(t.post({ action: 'club-submit', key, name: 'Kristin', kind: 'post', url: 'https://example.com/x' }).ok, false); // paused: nothing to log
// Settings are adjustable and validated: with no story requirement, Kristin's missing feed post is a reminder.
t.post({ action: 'admin-member', ...coord, name: 'Kristin', status: 'Active' });
vm.runInContext(`(() => { const sh = clubSheet('Submissions'); const r = readTable(sh, CLUB_TABS['Submissions']).find(x => x.id === 'old1'); writeRow(sh, CLUB_TABS['Submissions'], { status: 'Needs changes' }, r._row); })()`, t.ctx);
r = t.post({ action: 'admin-settings', ...coord, settings: { requiredStories: '0', postReviewMonths: '9', creatorCircleUrl: 'https://tot-squad-hub.disco.co/channel/abc' } });
assert.equal(r.settings.requiredStories, 0); assert.equal(r.settings.postReviewMonths, 9); assert.equal(r.participation.find(p => p.name === 'Kristin').standing, 'Reminder');
assert.equal(t.post({ action: 'admin-settings', ...coord, settings: { creatorCircleUrl: 'javascript:x' } }).ok, false);
assert.equal(t.post({ action: 'admin-settings', ...coord, settings: { requiredPosts: '-1' } }).ok, false);
// Declined/Waitlisted stay off the creators' list; Idea Bank is open; nothing was deleted.
assert.match(t.post({ action: 'apply', application: { name: 'Bo', why: 'Hi', agreed: true } }).error, /email or your Instagram/); // we need a way to reply
t.post({ action: 'apply', application: { name: 'Bo', email: 'bo@example.com', why: 'Hi', agreed: true } });
r = t.post({ action: 'admin-data', ...coord }); t.post({ action: 'admin-app', ...coord, id: r.applications.find(a => a.name === 'Bo').id, status: 'Waitlisted' });
assert.deepEqual(t.get({ action: 'applications', key, coord: 'Coord-123' }).applications.map(a => a.name), ['Ana Lopez']);
assert.equal(t.post({ action: 'admin-data', ...coord }).applications.find(a => a.name === 'Bo').email, 'bo@example.com');
assert.equal(t.get({ action: 'ideas' }).locked, true); assert.equal(t.get({ action: 'ideas', key }).ok, true); // Idea Bank: creators only
assert.equal(t.post({ action: 'admin-data', ...coord }).briefs.length, 4);
// Coordinator tools stay off until COORDINATOR_PASSCODE is set.
assert.equal(boot({ MENTOR_PASSCODE: 'shared-test-pass' }).post({ action: 'admin-data', key }).locked, true); // no coordinator code set up: nothing opens
// Older application rows (before 2.0) still read, get an ID, and "New" reads as Submitted.
const t2 = boot(); const sh = t2.ctx.applySheet(); sh.appendRow([new Date(), 'Old Timer', 'East', '', '', '', 'Because', '', 'Yes', 'New', '']);
r = t2.post({ action: 'admin-data', ...coord }); assert.equal(r.applications[0].status, 'Submitted'); assert.ok(r.applications[0].id);
// Without the script property, the code can live on the Settings tab instead, and it's never sent to the browser.
const t3 = boot({ MENTOR_PASSCODE: 'shared-test-pass' });
assert.equal(t3.post({ action: 'admin-data', key }).locked, true); // no coordinator code yet
vm.runInContext(`(() => { clubSettings(); const sh = clubSheet('Settings'); const r = readTable(sh, CLUB_TABS['Settings']).find(x => x.key === 'coordinatorCode'); writeRow(sh, CLUB_TABS['Settings'], { value: 'bossy' }, r._row); })()`, t3.ctx);
assert.equal(t3.post({ action: 'admin-data', key: 'bossy', coordKey: 'nope' }).coordLocked, true);
r = t3.post({ action: 'admin-data', key: 'bossy', coordKey: 'bossy' }); assert.equal(r.ok, true); assert.equal(r.settings.coordinatorCode, undefined);
assert.equal(t3.get({ action: 'club', key: 'bossy', name: 'x' }).settings.coordinatorCode, undefined);
t3.post({ action: 'admin-settings', key: 'bossy', coordKey: 'bossy', settings: { coordinatorCode: 'hacked' } }); assert.equal(t3.post({ action: 'admin-data', key: 'bossy', coordKey: 'bossy' }).ok, true);
// Coordinators can change the shared creator password; it's never sent back to the browser.
assert.equal(t3.post({ action: 'admin-settings', key: 'bossy', coordKey: 'bossy', creatorPassword: 'short' }).ok, false);
assert.equal(t3.post({ action: 'admin-settings', key: 'bossy', coordKey: 'bossy', creatorPassword: 'bossy' }).ok, false);
r = t3.post({ action: 'admin-settings', key: 'bossy', coordKey: 'bossy', creatorPassword: 'New-Creator-2026' }); assert.equal(r.ok, true); assert.doesNotMatch(JSON.stringify(r), /New-Creator-2026/);
assert.equal(t3.post({ action: 'account-claimable', key: 'shared-test-pass' }).locked, true); // the old one stops working
r = t3.post({ action: 'account-claimable', key: 'new-creator-2026' }); assert.equal(r.ok, true); assert.equal(r.shared, true); // not case-sensitive
assert.equal(t3.post({ action: 'account-claimable', key: 'bossy' }).shared, false); // coordinators can open set-up too, but it isn't the shared one
// Wrong set-up passwords are capped.
for (let i = 0; i < 30; i++) t3.post({ action: 'account-claimable', key: 'guess' + i });
assert.match(t3.post({ action: 'account-claimable', key: 'guess-x' }).error, /Too many tries/);
// Signing in with the coordinator password: it works as a creator password too, and the check is rate-limited.
assert.equal(t.post({ action: 'coord-login', code: 'nope' }).ok, false);
assert.equal(t.post({ action: 'coord-login', code: 'Coord-123' }).ok, true);
assert.equal(t.get({ action: 'ideas', key: 'Coord-123' }).ok, true); // coordinators are creators too
assert.equal(t.post({ action: 'admin-data', key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' }).ok, true);
for (let i = 0; i < 25; i++) t.post({ action: 'coord-login', code: 'guess' + i });
assert.match(t.post({ action: 'coord-login', code: 'Coord-123' }).error || '', /Too many tries/);
// B-roll from any specialist (no password) and from creators both land in "B-roll to review", never straight in the library.
const t4 = boot();
assert.equal(t4.post({ action: 'broll-start', name: 'Pat', type: 'video/mp4', size: 1000, fileName: 'a.mp4' }).ok, false); // needs the permission box
assert.equal(t4.post({ action: 'broll-start', name: 'Pat', agreed: true, type: 'application/pdf', size: 1000, fileName: 'a.pdf' }).ok, false);
r = t4.post({ action: 'broll-start', name: 'Pat', agreed: true, type: 'video/mp4', size: 1000, fileName: 'a.mp4' }); assert.equal(r.ok, true); assert.equal(r.folderUrl, undefined);
assert.ok(t4.g.made.includes('0ADqEscN50JTEUk9PVA/B-roll to review/Pat')); assert.ok(!t4.g.made.some(id => id.startsWith(vm.runInContext('ROOTS.broll', t4.ctx))));
r = t4.post({ action: 'start', key, name: 'Kristin', dest: 'broll', type: 'image/jpeg', size: 10, fileName: 'b.jpg' }); assert.equal(r.ok, true);
assert.ok(t4.g.made.includes('0ADqEscN50JTEUk9PVA/B-roll to review/Kristin'));
// Reels tracker + content calendar: coordinators create, read, update, move and delete rows on the Reels sheet.
const t5 = boot();
const reelsBook = t5.g.SpreadsheetApp.create('Reels – Status Report'); t5.g.books.set(vm.runInContext('REELS_SHEET_ID', t5.ctx), reelsBook);
const rs = reelsBook.getSheets()[0];
[['Reel', 'Lead', 'Prompt', 'Deadline', 'Status', 'Folder'], ['Pass the Toy', 'Kristin', 'Intros', 'PAST DUE', 'POSTED', 'Folder'], ['Round Up #3', 'Kristin', 'Weekly recap', 'Sunday 11/8', '', ''],
 ['Future ideas'], ['Trick or Treat', 'Taylor', '', '', 'IDEA', '']].forEach(row => rs.appendRow(row));
rs.links['2,6'] = 'https://drive.google.com/drive/folders/abc'; rs.links['3,3'] = 'https://docs.google.com/document/d/BRIEF1234567890abcdefgh/edit';
const reels = () => t5.get({ action: 'reels', key }).reels;
const rc = { key, coordKey: 'Coord-123', coordName: 'Taylor' };
assert.equal(reels().length, 3);
// Creators can read but not change the tracker.
assert.equal(t5.post({ action: 'admin-reel', key, op: 'create', reel: { title: 'Nope' } }).coordLocked, true);
// Create: goes in above "Future ideas" with a real date the sheet shows as "Weekday m/d".
const soon = new Date(Date.now() + 10 * 864e5), soonIso = iso(soon);
r = t5.post({ action: 'admin-reel', ...rc, op: 'create', reel: { title: 'Car Seat Check', lead: 'Sarah', status: 'filming', deadline: soonIso, prompt: 'Show the pinch test', briefUrl: 'https://docs.google.com/document/d/NEWBRIEF1234567890abcd/edit' } });
assert.equal(r.ok, true); assert.equal(r.row, 4);
let cs = r.reels.find(x => x.title === 'Car Seat Check');
assert.equal(cs.status, 'FILMING'); assert.equal(cs.prompt, 'Show the pinch test'); assert.equal(cs.briefUrl, 'https://docs.google.com/document/d/NEWBRIEF1234567890abcd/edit'); assert.match(cs.deadline, /^[A-Z][a-z]+day \d{1,2}\/\d{1,2}$/);
assert.equal(reels().length, 4); // the cached copy was cleared
// Update: only changed cells are written ("PAST DUE" and the folder's "Folder" link survive a status change).
const pt = reels().find(x => x.title === 'Pass the Toy');
r = t5.post({ action: 'admin-reel', ...rc, op: 'update', row: pt.row, was: 'Pass the Toy', orig: { ...pt, status: 'posted' }, reel: { ...pt, status: 'editing', lead: 'Karina' } });
assert.equal(r.ok, true); assert.equal(rs.rows[1][3], 'PAST DUE'); assert.equal(rs.rows[1][5], 'Folder'); assert.equal(rs.links['2,6'], 'https://drive.google.com/drive/folders/abc');
assert.equal(r.reels.find(x => x.title === 'Pass the Toy').status, 'IN EDIT'); assert.equal(r.reels.find(x => x.title === 'Pass the Toy').lead, 'Karina');
// A stale row (someone else changed the sheet) is refused, never written to the wrong Reel.
assert.equal(t5.post({ action: 'admin-reel', ...rc, op: 'update', row: pt.row, was: 'Something else', orig: pt, reel: pt }).ok, false);
assert.equal(t5.post({ action: 'admin-reel', ...rc, op: 'create', reel: { title: '' } }).ok, false);
// Move an idea up into the schedule, and a Reel down into Future ideas.
const tt = reels().find(x => x.title === 'Trick or Treat');
r = t5.post({ action: 'admin-reel', ...rc, op: 'update', row: tt.row, was: tt.title, orig: { ...tt, status: 'idea' }, reel: { ...tt, status: 'casting' } });
assert.equal(r.reels.find(x => x.title === 'Trick or Treat').status, 'CASTING');
assert.ok(r.reels.findIndex(x => x.title === 'Trick or Treat') < r.reels.findIndex(x => x.status === 'IDEA') || !r.reels.some(x => x.status === 'IDEA'));
const ru = r.reels.find(x => x.title === 'Round Up #3');
r = t5.post({ action: 'admin-reel', ...rc, op: 'update', row: ru.row, was: ru.title, orig: { ...ru, status: 'upcoming' }, reel: { ...ru, status: 'idea' } });
assert.equal(r.reels.find(x => x.title === 'Round Up #3').status, 'IDEA'); assert.equal(r.reels.find(x => x.title === 'Round Up #3').briefUrl, 'https://docs.google.com/document/d/BRIEF1234567890abcdefgh/edit');
assert.equal(rs.rows.filter(x => x[0] === 'Future ideas').length, 1);
// Delete.
cs = r.reels.find(x => x.title === 'Car Seat Check');
r = t5.post({ action: 'admin-reel', ...rc, op: 'delete', row: cs.row, was: cs.title }); assert.equal(r.ok, true);
assert.ok(!reels().some(x => x.title === 'Car Seat Check')); assert.equal(reels().length, 3);
// Formulas and odd links are neutralised.
r = t5.post({ action: 'admin-reel', ...rc, op: 'create', reel: { title: '=IMPORTXML("x")', status: 'upcoming', folderUrl: 'javascript:alert(1)' } });
assert.equal(r.reels.find(x => x.title.includes('IMPORTXML')).title[0], "'"); assert.equal(r.reels.find(x => x.title.includes('IMPORTXML')).folderUrl, '');
// Creator accounts: the shared password only sets up your own; then you sign in with your name and password, and own your bio.
const t6 = boot(), shared = 'shared-test-pass';
r = t6.post({ action: 'account-setup', agreed: true, key: 'nope', name: 'Kristin Smith', password: 'sunshine-toy-9' }); assert.equal(r.locked, true);
assert.match(t6.post({ action: 'account-setup', agreed: true, key: shared, name: 'Kristin Smith', password: 'short' }).error, /8 characters/);
assert.match(t6.post({ action: 'account-setup', agreed: true, key: shared, name: 'Kristin Smith', password: 'SHARED-TEST-PASS' }).error, /yours/);
assert.match(t6.post({ action: 'account-setup', agreed: true, key: shared, name: 'Kristin Smith', password: 'Coord-123' }).error, /yours/);
assert.equal(t6.post({ action: 'account-setup', agreed: true, key: shared, name: 'Kristin', password: 'sunshine-toy-9' }).fullName, true); // first name alone isn't enough
assert.match(t6.post({ action: 'account-setup', key: shared, name: 'Kristin Smith', password: 'sunshine-toy-9' }).error, /guidelines/); // has to agree to the guidelines
assert.equal(t6.post({ action: 'account-setup', agreed: true, key: shared, name: 'Kristin 2', password: 'sunshine-toy-9' }).fullName, true);
r = t6.post({ action: 'account-setup', agreed: true, key: shared, name: 'Kristin Smith', password: 'sunshine-toy-9' });
assert.equal(r.ok, true); assert.equal(r.name, 'Kristin Smith'); assert.match(r.key, /^acct\.[\w-]+\.[\w-]+$/); const kKey = r.key;
// The sheet never holds the password or the device key.
const acctSheet = JSON.stringify(t6.g.books.get(vm.runInContext("PropertiesService.getScriptProperties().getProperty('CLUB_SHEET_ID')", t6.ctx)).getSheetByName('Accounts').rows);
assert.ok(!acctSheet.includes('sunshine-toy-9')); assert.ok(!acctSheet.includes(kKey.split('.')[2]));
// Someone else can't take the name once it has a password.
r = t6.post({ action: 'account-setup', agreed: true, key: shared, name: 'kristin smith', password: 'another-pass-1' }); assert.equal(r.ok, false); assert.equal(r.taken, true);
// The device key works everywhere the creator password does, and you act as yourself.
assert.equal(t6.get({ action: 'gate', key: kKey }).ok, true);
assert.equal(t6.get({ action: 'gate', key: kKey.slice(0, -2) + 'zz' }).locked, true);
// Sign in on another device.
assert.equal(t6.post({ action: 'account-login', name: 'Kristin Smith', password: 'wrong-password' }).wrong, true);
assert.equal(t6.post({ action: 'account-login', name: 'Kristin', password: 'sunshine-toy-9' }).fullName, true);
r = t6.post({ action: 'account-login', name: 'KRISTIN SMITH', password: 'sunshine-toy-9' }); assert.equal(r.ok, true); const kKey2 = r.key; assert.notEqual(kKey2, kKey);
// Bio: create, read (public), update, delete.
assert.deepEqual(t6.get({ action: 'bios' }).bios, []);
assert.equal(t6.post({ action: 'bio-save', key: shared, bio: 'Hi' }).locked, true); // the shared password alone can't write a bio
assert.equal(t6.post({ action: 'bio-save', key: kKey, bio: '   ' }).ok, false);
r = t6.post({ action: 'bio-save', key: kKey, bio: 'Mom of three in Holly Springs, NC.\nFormer TV producer.' }); assert.equal(r.ok, true); assert.equal(r.bio, 'Mom of three in Holly Springs, NC. Former TV producer.');
// Dec 7, 2026: signed out, names follow the public credit standard; a member or coordinator key gets the full name.
assert.deepEqual(t6.get({ action: 'bios' }).bios, [{ name: 'Kristin S.', claimed: '', bio: 'Mom of three in Holly Springs, NC. Former TV producer.' }]);
assert.deepEqual(t6.get({ action: 'bios', key: kKey }).bios, [{ name: 'Kristin Smith', claimed: '', bio: 'Mom of three in Holly Springs, NC. Former TV producer.' }]);
assert.deepEqual(t6.get({ action: 'bios', key: 'not-a-key' }).bios, [{ name: 'Kristin S.', claimed: '', bio: 'Mom of three in Holly Springs, NC. Former TV producer.' }]);
assert.deepEqual(t6.get({ action: 'bios', key: shared }).bios.map(b => b.name), ['Kristin S.']); // the shared creator password alone is not a sign-in
r = t6.post({ action: 'account-me', key: kKey2 }); assert.equal(r.bio, 'Mom of three in Holly Springs, NC. Former TV producer.'); assert.equal(r.bioSet, true);
assert.equal(t6.post({ action: 'bio-save', key: kKey2, bio: 'x'.repeat(900) }).bio.length, 400);
r = t6.post({ action: 'bio-delete', key: kKey }); assert.equal(r.bio, ''); assert.deepEqual(t6.get({ action: 'bios', key: kKey }).bios, [{ name: 'Kristin Smith', claimed: '', bio: '' }]); assert.deepEqual(t6.get({ action: 'bios' }).bios, [{ name: 'Kristin S.', claimed: '', bio: '' }]);
// Change password: the other device is signed out.
assert.equal(t6.post({ action: 'account-password', key: kKey, current: 'nope-nope', password: 'new-password-2' }).ok, false);
r = t6.post({ action: 'account-password', key: kKey, current: 'sunshine-toy-9', password: 'new-password-2' }); assert.equal(r.ok, true);
assert.equal(t6.get({ action: 'gate', key: kKey2 }).locked, true); assert.equal(t6.get({ action: 'gate', key: kKey }).ok, true);
assert.deepEqual(t6.get({ action: 'bios', key: kKey2 }).bios.map(b => b.name), ['Kristin S.']); // Dec 8, 2026: the signed-out device's old key gets short names
assert.equal(t6.post({ action: 'account-login', name: 'Kristin Smith', password: 'sunshine-toy-9' }).ok, false);
assert.equal(t6.post({ action: 'account-login', name: 'Kristin Smith', password: 'new-password-2' }).ok, true);
// Club actions use the signed-in name, not whatever name is sent; a first-name-only roster entry still matches.
t6.post({ action: 'admin-seed', key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah', members: [{ name: 'Kristin' }, { name: 'Lora' }] });
r = t6.get({ action: 'club', key: kKey, name: 'Somebody Else' }); assert.equal(r.ok, true); assert.equal(r.member.name, 'Kristin');
assert.equal(vm.runInContext("rosterName('Lora Jones')", t6.ctx), 'Lora'); assert.equal(vm.runInContext("rosterName('Ana Lopez')", t6.ctx), 'Ana Lopez');
// Coordinators see accounts, can take a bio down and reset a password; the creator then sets a new one with the creator password.
const tc = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
r = t6.post({ action: 'admin-data', ...tc }); assert.equal(r.accounts[0].name, 'Kristin Smith'); assert.equal(r.accounts[0].hasPassword, true); assert.equal(r.accounts[0].hash, undefined);
r = t6.post({ action: 'admin-account', ...tc, name: 'Kristin Smith', op: 'reset' }); assert.equal(r.accounts[0].hasPassword, false);
assert.equal(t6.get({ action: 'gate', key: kKey }).locked, true);
assert.deepEqual(t6.get({ action: 'bios', key: kKey }).bios.map(b => b.name), ['Kristin S.']); // Dec 8, 2026: a key from before a reset gets short names
assert.equal(t6.post({ action: 'account-setup', agreed: true, key: shared, name: 'Kristin Smith', password: 'fresh-start-3' }).ok, true);
// Sign out forgets this device's key.
r = t6.post({ action: 'account-login', name: 'Kristin Smith', password: 'fresh-start-3' }); assert.equal(t6.post({ action: 'account-signout', key: r.key }).ok, true); assert.equal(t6.get({ action: 'gate', key: r.key }).locked, true);
assert.deepEqual(t6.get({ action: 'bios', key: r.key }).bios.map(b => b.name), ['Kristin S.']); assert.equal(JSON.stringify(t6.get({ action: 'claimed', key: r.key })).match(/Smith/), null); // a signed-out key: short names
// Too many wrong tries are slowed down.
for (let i = 0; i < 10; i++) t6.post({ action: 'account-login', name: 'Kristin Smith', password: 'guess-' + i });
assert.match(t6.post({ action: 'account-login', name: 'Kristin Smith', password: 'fresh-start-3' }).error, /Too many/);
// Idea Bank: creators edit and delete the ideas credited to them; coordinators add, edit and delete any idea.
{
  const t7 = boot(), ck = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  t7.post({ action: 'admin-seed', ...ck, members: [{ name: 'Kristin' }, { name: 'Lora' }] });
  const acct = (name, pw) => t7.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name, password: pw }).key;
  const kris = acct('Kristin Smith', 'kristin-pass-1'), lora = acct('Lora Jones', 'lora-pass-123'), ana = acct('Ana Lopez', 'ana-pass-1234');
  r = t7.post({ action: 'pitch', key: kris, name: 'Somebody', pitch: { title: 'Car seat myths', idea: 'Three myths in 30 seconds' } });
  const kid = r.idea.id; assert.deepEqual(r.idea.credit, ['Kristin']); // credited to the signed-in creator, by roster name
  const ideasNow = () => t7.get({ action: 'ideas', key: kris }).ideas, one = id => ideasNow().find(i => i.id === id);
  // Someone else can't change or delete it; the shared password alone can't either.
  assert.match(t7.post({ action: 'idea-save', key: lora, idea: { id: kid, title: 'Mine now' } }).error, /credited to you/);
  assert.match(t7.post({ action: 'idea-delete', key: lora, id: kid }).error, /credited to you/);
  assert.equal(t7.post({ action: 'idea-save', key: 'shared-test-pass', idea: { id: kid, title: 'x' } }).locked, true);
  assert.equal(one(kid).title, 'Car seat myths');
  // The creator edits their own idea; credit stays as it was.
  r = t7.post({ action: 'idea-save', key: kris, idea: { id: kid, title: 'Car seat myths, busted', summary: 'Updated', credit: ['Lora'] } });
  assert.equal(r.ok, true); assert.equal(one(kid).title, 'Car seat myths, busted'); assert.deepEqual(one(kid).credit, ['Kristin']);
  // A creator adding an idea gets the credit.
  r = t7.post({ action: 'idea-save', key: ana, idea: { title: 'Registry roast', credit: ['Taylor'] } }); const aid = r.idea.id;
  assert.deepEqual(one(aid).credit, ['Ana Lopez']); assert.notEqual(aid, '');
  // Coordinators can edit any idea, including its credit, and add their own.
  r = t7.post({ action: 'idea-save', ...ck, idea: { id: kid, credit: ['Kristin', 'Lora'], stage: 'casting' } }); assert.equal(r.ok, true);
  assert.deepEqual(one(kid).credit, ['Kristin', 'Lora']); assert.equal(one(kid).stage, 'casting');
  assert.equal(t7.post({ action: 'idea-save', key: lora, idea: { id: kid, title: 'Co-credited now' } }).ok, true); // Lora is credited now
  r = t7.post({ action: 'idea-save', ...ck, idea: { title: 'Holiday gift guide', credit: ['Taylor', 'Sarah'] } }); const cid = r.idea.id;
  assert.deepEqual(one(cid).credit, ['Taylor', 'Sarah']);
  assert.equal(t7.post({ action: 'idea-delete', ...ck, id: aid }).ok, true); assert.equal(one(aid), undefined);
  // Building on an idea stays open to every signed-in creator.
  assert.equal(t7.post({ action: 'idea-build', key: ana, id: cid, note: 'Add a stocking stuffer round' }).ok, true);
  // The creator deletes their own idea.
  assert.equal(t7.post({ action: 'idea-delete', key: kris, id: kid }).ok, true); assert.equal(one(kid), undefined);
  assert.equal(t7.post({ action: 'idea-delete', key: kris, id: kid }).ok, false);
}
// Before launch: each current Squad member claims their first name, adds their last name and a password; the roster syncs.
{
  const t8 = boot(), ck = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Taylor' };
  t8.post({ action: 'admin-seed', ...ck, members: [{ name: 'Kristin', market: 'East' }, { name: 'Lora' }] });
  vm.runInContext(`writeRow(clubSheet('Submissions'), CLUB_TABS['Submissions'], { id: 'k1', submitted: new Date(), date: todayIso(), name: 'Kristin', kind: 'story', status: 'Submitted' }, 0)`, t8.ctx);
  const setup = (name, claim, pw = 'squad-pass-1') => t8.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name, claim, password: pw });
  assert.deepEqual(t8.get({ action: 'claimed' }).claimed, []); // public: no password needed
  assert.match(setup('Kris Smith', 'Kristin').error, /start with Kristin/);
  r = setup('Kristin Smith', 'Kristin'); assert.equal(r.ok, true); assert.equal(r.claimed, 'Kristin'); const kk = r.key;
  assert.deepEqual(t8.get({ action: 'claimed' }).claimed, ['Kristin']);
  assert.deepEqual(t8.get({ action: 'claimed' }).claims, [{ claimed: 'Kristin', name: 'Kristin S.' }]); // Dec 7, 2026: signed out, first name and last initial
  assert.deepEqual(t8.get({ action: 'claimed', key: kk }).claims, [{ claimed: 'Kristin', name: 'Kristin Smith' }]); // signed in: the full name, for name pickers and the roster
  assert.deepEqual(t8.get({ action: 'claimed', key: 'Coord-123' }).claims, [{ claimed: 'Kristin', name: 'Kristin Smith' }]); // coordinators too
  assert.match(setup('Kristin Jones', 'Kristin').error, /already claimed by Kristin Smith/); // one claim per name
  // The roster row and her logged story moved to her full name; market and status are kept.
  r = t8.post({ action: 'admin-data', ...ck });
  const km = r.members.find(m => m.name === 'Kristin Smith'); assert.ok(km); assert.equal(km.market, 'East'); assert.equal(km.status, 'Active');
  assert.equal(r.members.some(m => m.name === 'Kristin'), false); assert.equal(r.submissions.find(s => s.id === 'k1').name, 'Kristin Smith');
  assert.equal(r.accounts.find(a => a.name === 'Kristin Smith').claimed, 'Kristin');
  r = t8.post({ action: 'admin-seed', ...ck, members: [{ name: 'Kristin' }, { name: 'Atiba' }] }); assert.equal(r.members.some(m => m.name === 'Kristin'), false); assert.ok(r.members.some(m => m.name === 'Atiba')); // no duplicate for a claimed name
  assert.equal(t8.get({ action: 'club', key: kk }).member.name, 'Kristin Smith'); // her dashboard follows
  // Someone on the Squad list but not yet on the roster is added as an Active founding member.
  r = setup('Melissa Grant', 'Melissa'); assert.equal(r.ok, true);
  assert.equal(t8.post({ action: 'admin-data', ...ck }).members.find(m => m.name === 'Melissa Grant').status, 'Active');
  // Ideas credited to "Kristin" are hers to edit.
  const idea = t8.post({ action: 'idea-save', ...ck, idea: { title: 'Old idea', credit: ['Kristin'] } }).idea;
  assert.equal(t8.post({ action: 'idea-save', key: kk, idea: { id: idea.id, title: 'Old idea, updated' } }).ok, true);
  // New creators who aren't on the list just use their full name; nothing is claimed.
  r = setup('Ana Lopez', ''); assert.equal(r.ok, true); assert.equal(r.claimed, '');
  assert.deepEqual(t8.get({ action: 'claimed' }).claimed.sort(), ['Kristin', 'Melissa']);
  assert.equal(JSON.stringify(t8.get({ action: 'claimed' })).match(/Smith|Grant|Lopez/), null); // no surname reaches a signed-out visitor
  // Accounts made before claiming existed: a coordinator links them, or they're linked on their next sign-in.
  vm.runInContext(`(() => { const sh = accountsSheet(); ['Taylor Vanbrook', 'Lora Bell'].forEach((n, i) => { const salt = 'salt' + i; writeRow(sh, ACCOUNT_COLS, { id: 'aold000000000' + i, name: n, salt: salt, hash: pwHash('old-pass-12' + i, salt), tokens: '' }, 0); }); })()`, t8.ctx);
  t8.post({ action: 'admin-seed', ...ck, members: [{ name: 'Taylor' }] });
  assert.match(t8.post({ action: 'admin-account', ...ck, name: 'Taylor Vanbrook', op: 'claim', claim: 'Kristin' }).error, /doesn’t start with Kristin/);
  r = t8.post({ action: 'admin-account', ...ck, name: 'Taylor Vanbrook', op: 'claim', claim: 'Taylor' }); assert.equal(r.ok, true);
  assert.equal(r.accounts.find(a => a.name === 'Taylor Vanbrook').claimed, 'Taylor'); assert.ok(r.members.some(m => m.name === 'Taylor Vanbrook')); assert.equal(r.members.some(m => m.name === 'Taylor'), false);
  r = t8.post({ action: 'account-login', name: 'Lora Bell', password: 'old-pass-121' }); assert.equal(r.ok, true); assert.equal(r.claimed, 'Lora'); // Lora is on the roster, so she's linked
  assert.ok(t8.post({ action: 'admin-data', ...ck }).members.some(m => m.name === 'Lora Bell'));
  // Approved applicants: on the roster by their full name, they claim it the same way with the creator password.
  t8.post({ action: 'apply', application: { name: 'Dana Park', email: 'dana@example.com', why: 'Love it', agreed: true } });
  r = t8.post({ action: 'admin-data', ...ck }); t8.post({ action: 'admin-app', ...ck, id: r.applications.find(a => a.name === 'Dana Park').id, status: 'Approved' });
  assert.equal(t8.post({ action: 'account-claimable', key: 'nope' }).locked, true);
  let cl = t8.post({ action: 'account-claimable', key: 'shared-test-pass' }).names; assert.ok(cl.includes('Dana Park')); assert.ok(!cl.includes('Kristin Smith')); assert.ok(!cl.includes('Lora Bell'));
  r = setup('Dana Park', 'Dana Park'); assert.equal(r.ok, true); assert.equal(r.claimed, 'Dana Park');
  assert.ok(!t8.post({ action: 'account-claimable', key: 'shared-test-pass' }).names.includes('Dana Park'));
  assert.equal(t8.post({ action: 'admin-data', ...ck }).members.filter(m => m.name === 'Dana Park').length, 1); // no duplicate roster row
}
// Round Up casting call: answers land in the answers sheet, one column per question.
{
  const t9 = boot(), A = q => ({ q, a: 'x' });
  assert.equal(t9.post({ action: 'cast-answers', name: 'Pat Lee', project: 'Nope', answers: [A('Favorite stroller?')] }).ok, false);
  assert.equal(t9.post({ action: 'cast-answers', name: 'Pat Lee', project: 'Tot Squad Round Up: Point & Answer', answers: [] }).ok, false);
  r = t9.post({ action: 'cast-answers', name: 'Pat Lee', contact: '@pat', project: 'Tot Squad Round Up: Point & Answer', answers: [{ q: 'Favorite stroller?', a: 'Bugaboo Fox 5' }, { q: 'Coffee order?', a: '=HYPERLINK("x")' }] });
  assert.equal(r.ok, true);
  t9.post({ action: 'cast-answers', name: 'Sam Day', project: 'Tot Squad Round Up: Point & Answer', answers: [{ q: 'Favorite car seat?', a: 'Nuna Pipa' }, { q: 'Favorite stroller?', a: 'UPPAbaby Vista' }] });
  const sh = t9.g.books.get(vm.runInContext("PropertiesService.getScriptProperties().getProperty('ANSWERS_SHEET_ID')", t9.ctx)).getSheets()[0];
  assert.deepEqual(sh.rows[0], ['Sent', 'Name', 'How to reach them', 'Casting call', 'Favorite stroller?', 'Coffee order?', 'Favorite car seat?']);
  assert.equal(sh.rows[1][1], 'Pat Lee'); assert.equal(sh.rows[1][4], 'Bugaboo Fox 5'); assert.equal(sh.rows[1][5][0], "'"); // never a formula
  assert.equal(sh.rows[2][4], 'UPPAbaby Vista'); assert.equal(sh.rows[2][6], 'Nuna Pipa');
  assert.equal(t9.post({ action: 'cast-start', name: 'Pat Lee', project: 'Tot Squad Round Up: Point & Answer', agreed: true, type: 'video/mp4', size: 100, fileName: 'p.mp4' }).ok, true);
}
// Casting calls any creator can post: Creators Club calls are live at once; public calls wait for a coordinator.
{
  const t10 = boot(), ck = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  t10.post({ action: 'admin-seed', ...ck, members: [{ name: 'Kristin' }, { name: 'Lora' }] });
  const acct = (name, claim) => t10.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name, claim, password: 'squad-pass-1' }).key;
  const kk = acct('Kristin Smith', 'Kristin'), lk = acct('Lora Bell', 'Lora');
  const book = () => t10.g.books.get(vm.runInContext("PropertiesService.getScriptProperties().getProperty('CLUB_SHEET_ID')", t10.ctx));
  // Reading before anything is posted creates nothing.
  assert.deepEqual(t10.get({ action: 'casting' }).calls, []); assert.equal(book().getSheetByName('Casting calls'), null);
  // Signed out, or with the shared password: no posting.
  assert.equal(t10.post({ action: 'call-save', call: { title: 'X' } }).locked, true);
  assert.equal(t10.post({ action: 'call-save', key: 'shared-test-pass', call: { title: 'X' } }).locked, true);
  assert.match(t10.post({ action: 'call-save', key: kk, call: { title: 'Stroller Fold Race', description: 'Fastest fold wins.' } }).error, /send/);
  assert.match(t10.post({ action: 'call-save', key: kk, call: { title: 'Stroller Fold Race', description: 'x', instructions: 'y', deadline: '2020-01-01' } }).error, /passed/);
  assert.match(t10.post({ action: 'call-save', key: kk, call: { title: 'Meet the Squad, Part 2: Pass the Toy', description: 'x', instructions: 'y' } }).error, /already uses/);
  // A Creators Club call: live for signed-in creators, never shown signed out.
  r = t10.post({ action: 'call-save', key: kk, call: { title: 'Stroller Fold Race', description: 'Fastest fold wins.', instructions: 'Film one fold, start to finish.', steps: 'Hold the phone upright\nStart with the stroller open', questions: ['Which stroller?'], deadline: day(10), audience: 'network', ideaId: 'fx-1' } });
  assert.equal(r.ok, true); assert.equal(r.call.audience, 'network'); assert.equal(r.call.lead, 'Kristin Smith'); assert.deepEqual(r.call.steps, ['Hold the phone upright', 'Start with the stroller open']); assert.equal(r.call.review, '');
  const net = r.call.id;
  assert.deepEqual(t10.get({ action: 'casting' }).calls, []);
  assert.equal(t10.get({ action: 'casting', key: lk }).calls.find(c => c.id === net).mine, false);
  assert.equal(t10.get({ action: 'casting', key: kk }).calls.find(c => c.id === net).mine, true);
  assert.equal(book().getSheetByName('Casting calls').rows[1].includes('Kristin Smith'), true); // the poster's account, so only they can edit it
  // Uploads: a Creators Club call needs a sign-in; signed in, the video is filed under the poster's call by the uploader's name.
  const vid = { project: 'Stroller Fold Race', agreed: true, type: 'video/mp4', size: 100, fileName: 'fold.mp4' };
  assert.equal(t10.post({ action: 'cast-start', name: 'Pat Lee', ...vid }).ok, false);
  assert.equal(t10.post({ action: 'cast-start', name: 'Pat Lee', key: lk, ...vid }).ok, true);
  assert.ok(t10.g.made.some(f => /Stroller Fold Race\/Lora Bell$/.test(f)));
  assert.equal(t10.post({ action: 'cast-answers', key: lk, project: 'Stroller Fold Race', answers: [{ q: 'Which stroller?', a: 'Vista' }] }).ok, true);
  assert.equal(t10.get({ action: 'casting', key: kk }).calls.find(c => c.id === net).responses, 1);
  assert.match(t10.post({ action: 'call-save', key: kk, call: { id: net, title: 'Renamed', description: 'x', instructions: 'y' } }).error, /title can’t change/);
  // Only the poster (or a coordinator) edits or closes it.
  assert.match(t10.post({ action: 'call-save', key: lk, call: { id: net, title: 'Stroller Fold Race', description: 'Mine now', instructions: 'y' } }).error, /you posted/);
  assert.match(t10.post({ action: 'call-status', key: lk, id: net, status: 'closed' }).error, /you posted/);
  r = t10.post({ action: 'call-status', key: kk, id: net, status: 'closed' }); assert.equal(r.call.status, 'closed'); assert.equal(r.call.open, false);
  assert.equal(t10.get({ action: 'casting', key: lk }).calls.some(c => c.id === net), false); // closed: gone for others
  assert.equal(t10.get({ action: 'casting', key: kk }).calls.some(c => c.id === net), true);  // still listed for its poster
  assert.equal(t10.post({ action: 'cast-start', name: 'Lora', key: lk, ...vid }).ok, false);
  assert.equal(t10.post({ action: 'call-status', key: kk, id: net, status: 'open' }).call.open, true);
  // A public call waits: live for the Club, not on the public page, until a coordinator approves it.
  r = t10.post({ action: 'call-save', key: lk, call: { title: 'Car Seat Myths', description: 'One myth, busted.', instructions: 'Say the myth, then the truth.', audience: 'public' } });
  const pub = r.call.id; assert.equal(r.call.review, 'waiting');
  assert.deepEqual(t10.get({ action: 'casting' }).calls, []);
  assert.equal(t10.post({ action: 'cast-start', name: 'Pat Lee', ...vid, project: 'Car Seat Myths' }).ok, false);
  assert.ok(t10.get({ action: 'casting', key: kk }).calls.some(c => c.id === pub));
  assert.equal(t10.post({ action: 'admin-call', key: lk, coordKey: 'nope', id: pub, decision: 'approve' }).coordLocked, true);
  r = t10.post({ action: 'admin-data', ...ck }); assert.equal(r.calls.find(c => c.id === pub).review, 'waiting');
  r = t10.post({ action: 'admin-call', ...ck, id: pub, decision: 'approve' }); assert.equal(r.calls.find(c => c.id === pub).review, 'approved');
  let open = t10.get({ action: 'casting' }).calls; assert.equal(open.length, 1); assert.equal(open[0].title, 'Car Seat Myths');
  assert.equal(open[0].lead, 'Lora'); assert.equal(open[0].responses, undefined); assert.equal(open[0].reviewNote, undefined); assert.ok(!JSON.stringify(open).includes('Lora Bell')); // no account names in public
  assert.equal(t10.post({ action: 'cast-start', name: 'Pat Lee', ...vid, project: 'Car Seat Myths' }).ok, true); // anyone, no sign-in
  // Changing only the due date keeps the approval; changing the wording sends it back.
  r = t10.post({ action: 'call-save', key: lk, call: { id: pub, title: 'Car Seat Myths', description: 'One myth, busted.', instructions: 'Say the myth, then the truth.', audience: 'public', deadline: day(5) } });
  assert.equal(r.call.review, 'approved');
  r = t10.post({ action: 'call-save', key: lk, call: { id: pub, title: 'Car Seat Myths', description: 'Two myths, busted.', instructions: 'Say the myth, then the truth.', audience: 'public' } });
  assert.equal(r.call.review, 'waiting'); assert.deepEqual(t10.get({ action: 'casting' }).calls, []); // public cache cleared
  // Keep it in the Club: it stays live for creators, with a note for the poster.
  r = t10.post({ action: 'admin-call', ...ck, id: pub, decision: 'club', note: 'Great for us first' });
  const kept = t10.get({ action: 'casting', key: lk }).calls.find(c => c.id === pub); assert.equal(kept.audience, 'network'); assert.match(kept.reviewNote, /Kept in the Creators Club: Great for us first/);
  // Posting from your own idea moves it from Idea to Casting; someone else's idea stays where it is.
  const myIdea = t10.post({ action: 'idea-save', key: kk, idea: { title: 'Diaper Bag Dump', summary: 'What’s inside' } }).idea;
  const lorasIdea = t10.post({ action: 'idea-save', key: lk, idea: { title: 'Swaddle Speed Run', summary: 'Go' } }).idea;
  t10.post({ action: 'call-save', key: kk, call: { title: 'Diaper Bag Dump', description: 'x', instructions: 'y', ideaId: myIdea.id } });
  t10.post({ action: 'call-save', key: kk, call: { title: 'Swaddle Speed Run', description: 'x', instructions: 'y', ideaId: lorasIdea.id } });
  const stages = Object.fromEntries(t10.get({ action: 'ideas', key: kk }).ideas.map(i => [i.id, i.stage]));
  assert.equal(stages[myIdea.id], 'casting'); assert.equal(stages[lorasIdea.id], 'idea');
  // A coordinator's own public call is approved as posted; formulas never reach the sheet.
  r = t10.post({ action: 'call-save', ...ck, call: { title: 'Bath Time Tips', description: '=IMPORTXML("x")', instructions: 'Film one tip.', audience: 'public' } });
  assert.equal(r.call.review, 'approved'); assert.equal(r.call.description[0], "'");
}
console.log('PASS: Creators Club 2.0 backend workflows');

// B-roll library sync: approved folders only, signed-in creators only, no client-chosen folders, paging and a short cache.
{
  const LIB_OLD = '1Nl5OGfhaRJ1ltRYNNrJGiAFTia-lnYHS', LIB = '1Q6fuKOaiTbkB2vTT7koOgHbDQcNTSx5c', TAYLOR = '1SCiEs_VRfE0UbxVWFoMmftbynu2iUo0O', SARAH = '1GN0ZXqA2881MHN5dcLrNMI8c4AZ-YXls';
  const t = boot({ MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123', ['C_' + LIB_OLD]: LIB });
  const REVIEW = vm.runInContext('brollReviewFolder().getId()', t.ctx);
  const drive = new Map([ // parent → items
    [LIB, [{ id: SARAH, name: 'Sarah', mimeType: 'application/vnd.google-apps.folder' }, { id: TAYLOR, name: 'Taylor', mimeType: 'application/vnd.google-apps.folder' },
      { id: 'stray-review', name: 'B-roll to review (old)', mimeType: 'application/vnd.google-apps.folder' }]],
    [SARAH, [{ id: 'sv1', name: 'Bugaboo fold.mov', mimeType: 'video/quicktime', webViewLink: 'https://drive.google.com/file/d/sv1/view', thumbnailLink: 'https://lh3.googleusercontent.com/t1=s220', videoMediaMetadata: { durationMillis: '9400' } },
      { id: 'sv2', name: 'Vista uppababy fold & walk.mov', mimeType: 'video/quicktime', webViewLink: 'https://drive.google.com/file/d/sv2/view' },
      { id: 'sdoc', name: 'notes.txt', mimeType: 'text/plain' }]],
    [TAYLOR, Array.from({ length: 205 }, (_, i) => ({ id: 'tv' + i, name: i === 0 ? 'B-roll - Halo' : i === 1 ? 'Lost' : 'strollers_one-hand-fold-' + i + '.mov', mimeType: 'video/mp4' }))],
    [REVIEW, [{ id: 'pending1', name: 'Unreviewed.mov', mimeType: 'video/mp4' }]],
    ['stray-review', [{ id: 'pending2', name: 'Old pending.mov', mimeType: 'video/mp4' }]]
  ]);
  const asked = [], requests = [];
  t.ctx.UrlFetchApp = { fetch: url => {
    const u = new URL(url), q = u.searchParams.get('q'), parents = [...q.matchAll(/'([^']+)' in parents/g)].map(m => m[1]); asked.push(...parents); requests.push(parents.length);
    assert.equal(u.searchParams.get('supportsAllDrives'), 'true'); assert.equal(u.searchParams.get('includeItemsFromAllDrives'), 'true');
    let items = parents.flatMap(p => (drive.get(p) || []).map(f => ({ ...f, parents: [p] }))).filter(f => /mimeType = 'application\/vnd.google-apps.folder'/.test(q) ? f.mimeType === 'application/vnd.google-apps.folder' : /video\//.test(q) ? /^video\//.test(f.mimeType) : true);
    const start = Number(u.searchParams.get('pageToken') || 0), page = items.slice(start, start + 200);
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ files: page, nextPageToken: start + 200 < items.length ? String(start + 200) : undefined }) };
  } };
  // Signed out (or a wrong key, or the shared password): every approved folder and clip preview, but no links or IDs.
  for (const k of [undefined, '', 'acct.fake.key', 'shared-test-pass']) {
    const pub = t.get({ action: 'broll-library', key: k });
    assert.equal(pub.ok, true, String(k)); assert.equal(pub.public, true); assert.deepEqual(pub.folders.map(f => [f.name, f.count]), [['Sarah', 2], ['Taylor', 205]]);
    assert.deepEqual(pub.folders[0].clips[0], { title: 'Bugaboo fold', category: 'strollers', thumbnail: 'https://lh3.googleusercontent.com/t1=s400', length: '0:09' });
    const text = JSON.stringify(pub); for (const leak of ['drive.google.com', 'sv1', SARAH, TAYLOR, LIB, 'pending', '"url"', '"id"', 'libraryUrl']) assert.ok(!text.includes(leak), leak + ' ' + k);
  }
  vm.runInContext('brollRefresh()', t.ctx); asked.length = 0;
  // Signed in: Taylor's and Sarah's approved folders, Sarah's two videos (not her text file), no review folders.
  t.post({ action: 'admin-seed', key, coordKey: 'Coord-123', coordName: 'Sarah', members: [{ name: 'Sarah' }] });
  const sk = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name: 'Sarah Stanhope', claim: 'Sarah', password: 'stroller-fold-9' }).key;
  let r = t.get({ action: 'broll-library', key: sk });
  assert.equal(r.ok, true); assert.deepEqual(r.folders.map(f => f.name), ['Sarah', 'Taylor']);
  assert.ok(!JSON.stringify(r).includes('pending')); assert.ok(!asked.includes(REVIEW) && !asked.includes('stray-review'));
  const sarah = r.folders.find(f => f.name === 'Sarah');
  assert.equal(sarah.count, 2); assert.equal(sarah.url, 'https://drive.google.com/drive/folders/' + SARAH);
  assert.deepEqual(sarah.clips.map(c => [c.title, c.category]), [['Bugaboo fold', 'strollers'], ['Vista uppababy fold & walk', 'strollers']]);
  assert.equal(sarah.clips[0].url, 'https://drive.google.com/file/d/sv1/view'); assert.equal(sarah.clips[0].length, '0:09'); assert.match(sarah.clips[0].thumbnail, /=s400$/);
  const taylor = r.folders.find(f => f.name === 'Taylor'); assert.equal(taylor.count, 205); // paged past 200
  assert.deepEqual(taylor.clips.slice(0, 3).map(c => [c.title, c.category]), [['Halo', 'nursery'], ['Lost', 'other'], ['One hand fold 2', 'strollers']]); // unclear names stay "other"
  assert.equal(r.total, 207); assert.ok(!('key' in r) && !JSON.stringify(r).includes('Coord-123'));
  // Coordinators too. Cached: a second request doesn't go back to Drive; a coordinator refresh does.
  const before = asked.length; assert.equal(t.get({ action: 'broll-library', key: 'Coord-123' }).ok, true); assert.equal(asked.length, before);
  drive.get(SARAH).push({ id: 'sv3', name: 'car-seats_click.mov', mimeType: 'video/mp4' });
  assert.equal(t.get({ action: 'broll-library', key: sk }).folders.find(f => f.name === 'Sarah').count, 2); // still cached
  assert.equal(t.post({ action: 'admin-broll', key, coordKey: 'Sarah-wrong', coordName: 'Sarah' }).coordLocked, true);
  assert.equal(t.post({ action: 'admin-broll', key, coordKey: 'Coord-123', coordName: 'Sarah' }).refreshed, true);
  r = t.get({ action: 'broll-library', key: sk }); const s3 = r.folders.find(f => f.name === 'Sarah'); assert.equal(s3.count, 3); assert.equal(s3.clips[2].category, 'car-seats');
  // Moved out of the folder: gone after the cache clears.
  drive.set(SARAH, drive.get(SARAH).filter(f => f.id !== 'sv1')); vm.runInContext('brollRefresh()', t.ctx);
  assert.deepEqual(t.get({ action: 'broll-library', key: sk }).folders.find(f => f.name === 'Sarah').clips.map(c => c.id), ['sv2', 'sv3']);
  // A folder ID in the request is ignored: there is no way to ask for another folder.
  vm.runInContext('brollRefresh()', t.ctx); const n = asked.length;
  r = t.get({ action: 'broll-library', key: sk, folder: REVIEW, id: 'pending1', parent: REVIEW }); assert.ok(!JSON.stringify(r).includes('pending')); assert.ok(!asked.slice(n).includes(REVIEW));
  // Extra approved folders (outside the library) come from the coordinators' list only, never the review folder.
  assert.throws(() => vm.runInContext("addBrollFolder('Brollreview2026x', 'Sneaky')", t.ctx), /review folder/); // (the fake folder is named after its ID)
  assert.throws(() => vm.runInContext(`addBrollFolder(${JSON.stringify(REVIEW)}, 'Sneaky')`, t.ctx));
  drive.set('elsewhere01', [{ id: 'ev1', name: 'feeding_bottle-prep.mov', mimeType: 'video/mp4' }]);
  vm.runInContext("addBrollFolder('elsewhere01', 'Kristin')", t.ctx);
  r = t.get({ action: 'broll-library', key: sk }); const k = r.folders.find(f => f.name === 'Kristin'); assert.equal(k.count, 1); assert.equal(k.clips[0].category, 'feeding');
  vm.runInContext("removeBrollFolder('elsewhere01')", t.ctx); assert.ok(!t.get({ action: 'broll-library', key: sk }).folders.some(f => f.name === 'Kristin'));
  // Speed (Dec 1): one scan for everyone. Clips for all folders in one Drive request (plus pages), and one scan makes
  // both answers: the signed-out view after a member's visit doesn't go back to Drive.
  vm.runInContext("addBrollFolder('elsewhere01', 'Kristin')", t.ctx); requests.length = 0; vm.runInContext('brollRefresh()', t.ctx);
  assert.deepEqual(requests, [1, 3, 3]); // the folder list, then Sarah + Taylor + Kristin together (Taylor's 205 clips: two pages)
  requests.length = 0; assert.equal(t.get({ action: 'broll-library', key: sk }).folders.length, 3); assert.equal(t.get({ action: 'broll-library' }).folders.length, 3); assert.deepEqual(requests, []);
  assert.deepEqual(t.get({ action: 'broll-library' }).folders.map(f => [f.name, f.count]), [['Sarah', 2], ['Taylor', 205], ['Kristin', 1]]);
  vm.runInContext("removeBrollFolder('elsewhere01')", t.ctx);
  // The scheduled warm-up (every 10 minutes) picks up a newly approved clip for members and everyone, with no visit needed.
  drive.get(SARAH).push({ id: 'sv4', name: 'feeding_bottle-warmer.mov', mimeType: 'video/mp4' });
  assert.equal(t.get({ action: 'broll-library' }).folders[0].count, 2); // saved answer until then
  vm.runInContext('warmBrollLibrary()', t.ctx);
  assert.equal(t.get({ action: 'broll-library' }).folders[0].count, 3); assert.equal(t.get({ action: 'broll-library', key: sk }).folders[0].clips[2].id, 'sv4');
  assert.ok(!JSON.stringify(t.get({ action: 'broll-library' })).includes('sv4')); // still no IDs signed out
  // Saved for 30 minutes at most, so a missed warm-up never serves stale preview links for long.
  assert.equal(vm.runInContext('BROLL_TTL', t.ctx), 1800);
  // A Drive error is reported, not cached.
  t.ctx.UrlFetchApp = { fetch: () => ({ getResponseCode: () => 500, getContentText: () => '{}' }) }; vm.runInContext('brollRefresh()', t.ctx);
  assert.match(t.get({ action: 'broll-library', key: sk }).error, /couldn’t load/);
  // Uploads still land in the review folder, never the library.
  t.ctx.UrlFetchApp = { fetch: (url, opts) => { t.g.made.push(JSON.parse(opts.payload).parents[0]); return { getHeaders: () => ({ Location: 'https://upload.example/x' }), getResponseCode: () => 200 }; } };
  assert.equal(t.post({ action: 'broll-start', name: 'Pat', fileName: 'x.mov', type: 'video/mp4', size: 10, agreed: true }).ok, true);
  assert.match(t.g.made[t.g.made.length - 1], /B-roll to review\/Pat$/);
}
console.log('PASS: B-roll library sync');

// Casting call videos: signed-in creators see every call's videos; only folders named after a casting call are read;
// each call folder is shared link-viewable once; nothing without a sign-in.
{
  const ROOT = '0ADqEscN50JTEUk9PVA', PT = 'passToyFolder01', REV = 'reviewFolder001';
  const t = boot();
  t.post({ action: 'admin-seed', key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah', members: [{ name: 'Kristin' }] });
  const kk = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name: 'Kristin Smith', claim: 'Kristin', password: 'squad-pass-1' }).key;
  const due = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
  assert.equal(t.post({ action: 'call-save', key: kk, call: { title: 'Stroller Fold Race', description: 'Fastest fold wins.', instructions: 'Film one fold.', deadline: due, audience: 'network' } }).ok, true);
  const F = 'application/vnd.google-apps.folder';
  const drive = new Map([
    [ROOT, [{ id: PT, name: 'Meet the Squad, Part 2: Pass the Toy', mimeType: F }, { id: 'raceFolder00001', name: 'stroller fold race', mimeType: F },
      { id: REV, name: 'B-roll to review', mimeType: F }, { id: 'collabFolder001', name: 'Some brand collab', mimeType: F }]],
    [PT, [{ id: 'kristinFolder01', name: 'Kristin', mimeType: F }, { id: 'patFolder000001', name: 'Pat', mimeType: F }]],
    ['kristinFolder01', [{ id: 'kv1', name: 'pass the toy take 2.mov', mimeType: 'video/quicktime', createdTime: '2026-11-20T10:00:00Z', webViewLink: 'https://drive.google.com/file/d/kv1/view', thumbnailLink: 'https://lh3.googleusercontent.com/k=s220', videoMediaMetadata: { durationMillis: '12000' } },
      { id: 'kdoc', name: 'answers.txt', mimeType: 'text/plain' }]],
    ['patFolder000001', [{ id: 'pv1', name: 'IMG_0042.MOV', mimeType: 'video/quicktime', createdTime: '2026-11-25T10:00:00Z' }]],
    ['raceFolder00001', [{ id: 'rf1', name: 'Kristin', mimeType: F }]],
    ['rf1', [{ id: 'rv1', name: 'fold.mp4', mimeType: 'video/mp4', createdTime: '2026-11-26T10:00:00Z' }]],
    [REV, [{ id: 'pendingB', name: 'Unreviewed.mov', mimeType: 'video/mp4' }]],
    ['collabFolder001', [{ id: 'collabV', name: 'brand.mov', mimeType: 'video/mp4' }]]
  ]);
  const asked = [], shared = [];
  t.ctx.UrlFetchApp = { fetch: (url, opts) => {
    const u = new URL(url);
    if (/\/permissions$/.test(u.pathname)) { assert.equal(opts.method, 'post'); assert.equal(u.searchParams.get('supportsAllDrives'), 'true'); assert.deepEqual(JSON.parse(opts.payload), { role: 'reader', type: 'anyone', allowFileDiscovery: false }); shared.push(decodeURIComponent(u.pathname.split('/')[4])); return { getResponseCode: () => 200, getContentText: () => '{}' }; }
    const q = u.searchParams.get('q'), parent = q.match(/'([^']+)' in parents/)[1]; asked.push(parent);
    const items = (drive.get(parent) || []).filter(f => /mimeType = 'application\/vnd.google-apps.folder'/.test(q) ? f.mimeType === F : /video\//.test(q) ? /^video\//.test(f.mimeType) : true);
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ files: items }) };
  } };
  // Signed out (or a wrong key, or the shared password): who sent footage for PUBLIC calls, with a preview, never a link.
  drive.get('kristinFolder01')[0].name = 'pass the toy take 2.mov'; drive.set('patFolder000001', [{ id: 'pv1', name: 'IMG_0042.MOV', mimeType: 'video/quicktime', createdTime: '2026-11-25T10:00:00Z', thumbnailLink: 'https://lh3.googleusercontent.com/p=s220' }]);
  drive.get(PT)[1].name = 'Pat Rivera';
  for (const k of [undefined, '', 'acct.fake.key', 'shared-test-pass']) {
    const pub = t.get({ action: 'cast-videos', key: k });
    assert.equal(pub.ok, true, String(k)); assert.equal(pub.public, true);
    assert.deepEqual(pub.calls.map(c => [c.title, c.count]), [['Meet the Squad, Part 2: Pass the Toy', 2]]); // the Creators Club-only call stays private
    const wk = t.ctx.PropertiesService.getScriptProperties().getProperty('CAST_WHO_KEY'); assert.match(wk, /^[0-9a-f]{64}$/); // made by the script, never sent
    const who = id => require('node:crypto').createHmac('sha256', wk).update('cast-who|' + PT + '|' + id).digest('hex').slice(0, 16); // Dec 9: each sender folder's keyed fingerprint
    assert.deepEqual(pub.calls[0].videos, [{ from: 'Pat R.', who: who('patFolder000001'), sent: '2026-11-25T10:00:00Z', length: '', thumbnail: 'https://lh3.googleusercontent.com/p=s400' }, { from: 'Kristin', who: who('kristinFolder01'), sent: '2026-11-20T10:00:00Z', length: '0:12', thumbnail: 'https://lh3.googleusercontent.com/k=s400' }]);
    const text = JSON.stringify(pub); for (const leak of ['drive.google.com', 'kv1', 'pv1', 'IMG', 'pass the toy take', 'Rivera', 'url', 'Stroller Fold Race', 'patFolder000001', 'kristinFolder01', PT, wk]) assert.ok(!text.includes(leak), leak + ' ' + k);
  }
  vm.runInContext('castVideosRefresh()', t.ctx);
  let r = t.get({ action: 'cast-videos', key: kk });
  assert.equal(r.ok, true); assert.deepEqual(r.calls.map(c => [c.title, c.count]), [['Meet the Squad, Part 2: Pass the Toy', 2], ['Stroller Fold Race', 1]]); // folder names match calls case-insensitively
  const pt = r.calls[0];
  assert.deepEqual(pt.videos.map(v => [v.from, v.id]), [['Pat Rivera', 'pv1'], ['Kristin', 'kv1']]); // newest first, text file left out
  assert.equal(pt.videos[1].title, 'Pass the toy take 2'); assert.equal(pt.videos[1].length, '0:12'); assert.match(pt.videos[1].thumbnail, /=s400$/);
  assert.equal(pt.videos[0].url, 'https://drive.google.com/file/d/pv1/view'); assert.equal(pt.url, 'https://drive.google.com/drive/folders/' + PT); assert.equal(pt.shared, true);
  const text = JSON.stringify(r); assert.ok(!text.includes('pendingB') && !text.includes('collabV'));
  assert.ok(!asked.includes(REV) && !asked.includes('collabFolder001')); // only casting call folders are read
  assert.deepEqual(shared.sort(), [PT, 'raceFolder00001'].sort()); // call folders only, never the review folder or the shared drive
  // Cached, and folders are shared once: a coordinator refresh reads Drive again without re-sharing.
  const n = asked.length; t.get({ action: 'cast-videos', key: 'Coord-123' }); assert.equal(asked.length, n);
  assert.equal(t.post({ action: 'admin-cast-videos', key: 'Coord-123', coordKey: 'nope', coordName: 'Sarah' }).coordLocked, true);
  assert.equal(t.post({ action: 'admin-cast-videos', key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' }).refreshed, true);
  drive.get('patFolder000001').push({ id: 'pv2', name: 'second.mov', mimeType: 'video/mp4', createdTime: '2026-11-26T12:00:00Z' });
  assert.equal(t.get({ action: 'cast-videos', key: kk }).calls[0].count, 3); assert.equal(shared.length, 2);
  // No folder parameters: the request can't point at another folder.
  vm.runInContext('castVideosRefresh()', t.ctx); r = t.get({ action: 'cast-videos', key: kk, folder: REV, parent: REV, id: REV }); assert.ok(!JSON.stringify(r).includes('pendingB'));
  // Sharing refused by Drive: still listed, flagged, and tried again next time.
  t.ctx.PropertiesService.getScriptProperties().setProperty('CAST_SHARED_' + PT, ''); vm.runInContext('castVideosRefresh()', t.ctx);
  const ok = t.ctx.UrlFetchApp.fetch; t.ctx.UrlFetchApp = { fetch: (url, opts) => /\/permissions/.test(url) ? { getResponseCode: () => 403, getContentText: () => '{"error":"no"}' } : ok(url, opts) };
  assert.equal(t.get({ action: 'cast-videos', key: kk }).calls[0].shared, false);
  assert.ok(!t.ctx.PropertiesService.getScriptProperties().getProperty('CAST_SHARED_' + PT));
  // A Drive error is reported, not cached.
  t.ctx.UrlFetchApp = { fetch: () => ({ getResponseCode: () => 500, getContentText: () => '{}' }) }; vm.runInContext('castVideosRefresh()', t.ctx);
  assert.match(t.get({ action: 'cast-videos', key: kk }).error, /couldn’t load/);
}
console.log('PASS: casting call videos for signed-in creators');

// Casting calls for photos, videos or both (Dec 3, 2026): saved with the call in "What to send"; every call without
// it stays a video call; uploads are checked against it; the gallery lists photos only for calls that ask for them,
// and signed out never sends a photo's preview.
{
  const ROOT = '0ADqEscN50JTEUk9PVA', F = 'application/vnd.google-apps.folder';
  const t = boot(), ck = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  t.post({ action: 'admin-seed', ...ck, members: [{ name: 'Kristin' }] });
  const kk = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name: 'Kristin Smith', claim: 'Kristin', password: 'squad-pass-1' }).key;
  const book = () => t.g.books.get(vm.runInContext("PropertiesService.getScriptProperties().getProperty('CLUB_SHEET_ID')", t.ctx)).getSheetByName('Casting calls');
  // An older tab without the column: its calls read as video.
  let r = t.post({ action: 'call-save', key: kk, call: { title: 'Squad Cup Signal', description: 'Choose your side.', instructions: '5 to 10 second video.' } });
  assert.equal(r.ok, true); assert.equal(r.call.media, 'video'); const sig = r.call.id;
  assert.ok(book().rows[0].includes('What to send')); assert.ok(book().rows[1].includes('Videos')); // the column is added, at the end, and filled in
  r = t.post({ action: 'call-save', key: kk, call: { title: 'Stroller Vibes', description: 'Your vibe, your stroller.', instructions: 'I just need headshots!', questions: ['Song on repeat?'], media: 'photo' } });
  assert.equal(r.call.media, 'photo'); const vibes = r.call.id; assert.ok(book().rows.some(row => row.includes('Stroller Vibes') && row.includes('Photos')));
  r = t.post({ action: 'call-save', key: kk, call: { title: 'Say Hi', description: 'A hello.', instructions: 'A photo or a 5-second hello.', media: 'both' } }); assert.equal(r.call.media, 'both');
  assert.deepEqual(t.get({ action: 'casting', key: kk }).calls.map(c => [c.title, c.media]), [['Say Hi', 'both'], ['Stroller Vibes', 'photo'], ['Squad Cup Signal', 'video']]);
  // An older page that doesn't send it keeps what the call asks for; a coordinator can change it.
  r = t.post({ action: 'call-save', key: kk, call: { id: vibes, title: 'Stroller Vibes', description: 'Your vibe, your stroller!', instructions: 'I just need headshots!' } }); assert.equal(r.call.media, 'photo');
  r = t.post({ action: 'call-save', ...ck, call: { id: sig, title: 'Squad Cup Signal', description: 'Choose your side.', instructions: '5 to 10 second video.', media: 'both' } }); assert.equal(r.call.media, 'both');
  r = t.post({ action: 'call-save', ...ck, call: { id: sig, title: 'Squad Cup Signal', description: 'Choose your side.', instructions: '5 to 10 second video.', media: 'video' } }); assert.equal(r.call.media, 'video');
  // Uploads: checked against the call. Video calls exactly as before.
  const up = (project, type, size = 5e6, extra = {}) => t.post({ action: 'cast-start', name: 'Pat Lee', key: kk, project, agreed: true, type, size, fileName: 'f', ...extra });
  assert.equal(up('Stroller Vibes', 'image/jpeg').ok, true); assert.equal(up('Stroller Vibes', 'image/heic').ok, true); assert.equal(up('Stroller Vibes', 'image/png').ok, true); assert.equal(up('Stroller Vibes', 'image/webp').ok, true); assert.equal(up('Stroller Vibes', 'image/heif').ok, true);
  assert.match(up('Stroller Vibes', 'video/mp4').error, /takes photos/); assert.match(up('Stroller Vibes', 'image/gif').error, /takes photos/); assert.match(up('Stroller Vibes', 'image/jpeg', 30 * 1024 ** 2).error, /25 MB/);
  assert.equal(up('Say Hi', 'image/jpeg').ok, true); assert.equal(up('Say Hi', 'video/quicktime', 1.5 * 1024 ** 3).ok, true); assert.match(up('Say Hi', 'application/pdf').error, /photo .* or a video/); assert.match(up('Say Hi', 'image/png', 26 * 1024 ** 2).error, /25 MB/);
  assert.match(up('Squad Cup Signal', 'image/jpeg').error, /^Choose a video file\.$/); assert.equal(up('Squad Cup Signal', 'video/mp4').ok, true); assert.match(up('Squad Cup Signal', 'video/mp4', 3 * 1024 ** 3).error, /2 GB/);
  assert.match(t.post({ action: 'cast-start', name: 'Pat Lee', project: 'Meet the Squad, Part 2: Pass the Toy', agreed: true, type: 'image/jpeg', size: 100, fileName: 'p.jpg' }).error, /^Choose a video file\.$/); // the content.js calls take videos
  assert.ok(t.g.made.some(f => /Stroller Vibes\/Kristin Smith$/.test(f))); // the same folders as ever: <call>/<name>
  // The gallery: photos for photo and mixed calls, with kind "photo"; a video call's folder still lists videos only.
  const drive = new Map([
    [ROOT, [{ id: 'vibesFolder0001', name: 'stroller vibes', mimeType: F }, { id: 'hiFolder0000001', name: 'Say Hi', mimeType: F }, { id: 'sigFolder000001', name: 'Squad Cup Signal', mimeType: F }]],
    ['vibesFolder0001', [{ id: 'vibesPat0000001', name: 'Pat Lee', mimeType: F }]], ['vibesPat0000001', [{ id: 'ph1', name: 'IMG_0101.HEIC', mimeType: 'image/heif', createdTime: '2026-12-03T10:00:00Z', thumbnailLink: 'https://lh3.googleusercontent.com/h=s220' }]],
    ['hiFolder0000001', [{ id: 'hiPat000000001', name: 'Pat Lee', mimeType: F }]], ['hiPat000000001', [{ id: 'hp1', name: 'me.jpg', mimeType: 'image/jpeg', createdTime: '2026-12-03T11:00:00Z', thumbnailLink: 'https://lh3.googleusercontent.com/m=s220' }, { id: 'hv1', name: 'hello.mp4', mimeType: 'video/mp4', createdTime: '2026-12-03T09:00:00Z', thumbnailLink: 'https://lh3.googleusercontent.com/v=s220', videoMediaMetadata: { durationMillis: '5000' } }]],
    ['sigFolder000001', [{ id: 'sigAmy00000001', name: 'Amy', mimeType: F }]], ['sigAmy00000001', [{ id: 'sv1', name: 'signal.mp4', mimeType: 'video/mp4', createdTime: '2026-12-02T10:00:00Z' }, { id: 'stray', name: 'reference.png', mimeType: 'image/png' }]]
  ]);
  const queries = [];
  t.ctx.UrlFetchApp = { fetch: url => {
    const u = new URL(url); if (/\/permissions$/.test(u.pathname)) return { getResponseCode: () => 200, getContentText: () => '{}' };
    const q = u.searchParams.get('q'), parent = q.match(/'([^']+)' in parents/)[1]; queries.push(q);
    const items = (drive.get(parent) || []).filter(f => /mimeType = 'application\/vnd.google-apps.folder'/.test(q) ? f.mimeType === F : /image\//.test(q) ? /^(video|image)\//.test(f.mimeType) : /video\//.test(q) ? /^video\//.test(f.mimeType) : true);
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ files: items }) };
  } };
  vm.runInContext('castVideosRefresh()', t.ctx);
  r = t.get({ action: 'cast-videos', key: kk });
  const by = title => r.calls.find(c => c.title === title);
  assert.deepEqual(by('Stroller Vibes').videos.map(v => [v.id, v.kind, v.length]), [['ph1', 'photo', '']]); assert.equal(by('Stroller Vibes').media, 'photo'); assert.match(by('Stroller Vibes').videos[0].thumbnail, /=s400$/);
  assert.deepEqual(by('Say Hi').videos.map(v => [v.id, v.kind || 'video', v.length]), [['hp1', 'photo', ''], ['hv1', 'video', '0:05']]); assert.equal(by('Say Hi').count, 2);
  assert.deepEqual(by('Squad Cup Signal').videos.map(v => v.id), ['sv1']); assert.equal(by('Squad Cup Signal').videos[0].kind, undefined); // the stray image in a video call stays out
  assert.ok(queries.some(q => /sigAmy00000001/.test(q) && /mimeType contains 'video\/'$/.test(q) && !/image/.test(q)));
  // Signed out, for a public photo call: who and when, never the photo or its preview.
  t.post({ action: 'call-save', ...ck, call: { id: vibes, title: 'Stroller Vibes', description: 'Your vibe, your stroller!', instructions: 'I just need headshots!', audience: 'public', media: 'photo' } });
  vm.runInContext('castVideosRefresh()', t.ctx);
  const pub = t.get({ action: 'cast-videos' });
  assert.deepEqual(pub.calls.map(c => [c.title, c.media, c.count]), [['Stroller Vibes', 'photo', 1]]);
  assert.deepEqual(pub.calls[0].videos, [{ kind: 'photo', from: 'Pat L.', who: require('node:crypto').createHmac('sha256', t.ctx.PropertiesService.getScriptProperties().getProperty('CAST_WHO_KEY')).update('cast-who|vibesFolder0001|vibesPat0000001').digest('hex').slice(0, 16), sent: '2026-12-03T10:00:00Z' }]);
  for (const leak of ['vibesFolder0001', 'vibesPat0000001']) assert.ok(!JSON.stringify(pub).includes(leak), leak);
  for (const leak of ['lh3', 'ph1', 'IMG_0101', 'Lee', 'drive.google']) assert.ok(!JSON.stringify(pub).includes(leak), leak);
  // A creator who switches an approved public call to photos sends it back for review.
  const lk = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name: 'Lora Bell', claim: 'Lora', password: 'squad-pass-1' }).key;
  r = t.post({ action: 'call-save', key: lk, call: { title: 'Bath Time Tips', description: 'One tip.', instructions: 'Film one tip.', audience: 'public' } }); const bath = r.call.id;
  t.post({ action: 'admin-call', ...ck, id: bath, decision: 'approve' });
  r = t.post({ action: 'call-save', key: lk, call: { id: bath, title: 'Bath Time Tips', description: 'One tip.', instructions: 'Film one tip.', audience: 'public', media: 'video' } }); assert.equal(r.call.review, 'approved'); // nothing changed
  r = t.post({ action: 'call-save', key: lk, call: { id: bath, title: 'Bath Time Tips', description: 'One tip.', instructions: 'Film one tip.', audience: 'public', media: 'photo' } }); assert.equal(r.call.review, 'waiting');
}
console.log('PASS: casting calls for photos, videos or both');

// Contributor folders (Dec 9, 2026): `who` keeps each sender's folder apart, signed in and signed out, without saying who
// they are. Two people with the same "First L.", and even two folders with the same name, never share a key; the same
// folder keeps its key across refreshes; another call gives another key; loose files have none. Made-up people.
{
  const ROOT = '0ADqEscN50JTEUk9PVA', F = 'application/vnd.google-apps.folder', crypto = require('node:crypto');
  const t = boot(), ck = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  t.post({ action: 'admin-seed', ...ck, members: [{ name: 'Jessie' }] });
  const kk = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name: 'Jessie Carter', claim: 'Jessie', password: 'squad-pass-1' }).key;
  let r = t.post({ action: 'call-save', ...ck, call: { title: 'Bottle Pass', description: 'Pass it on.', instructions: 'Pass the bottle.', audience: 'public', media: 'both' } }); t.post({ action: 'admin-call', ...ck, id: r.call.id, decision: 'approve' });
  t.post({ action: 'call-save', ...ck, call: { title: 'Wave Hello', description: 'Say hi.', instructions: 'Wave.', audience: 'public' } });
  let pic = 0; const v = (id, mime, at) => ({ id, name: id + (mime.startsWith('image') ? '.jpg' : '.mov'), mimeType: mime, createdTime: at, thumbnailLink: 'https://lh3.googleusercontent.com/preview' + (++pic) + '=s220' });
  const drive = new Map([
    [ROOT, [{ id: 'bottleCall00001', name: 'Bottle Pass', mimeType: F }, { id: 'waveCall0000001', name: 'Wave Hello', mimeType: F }]],
    ['bottleCall00001', [{ id: 'jessieCarter001', name: 'Jessie Carter', mimeType: F }, { id: 'jessieHart00001', name: 'Jessie Hart', mimeType: F }, { id: 'jessieHolt00001', name: 'Jessie Holt', mimeType: F },
      { id: 'jessieCarter002', name: 'Jessie Carter', mimeType: F }, v('looseB1', 'video/mp4', '2026-12-09T09:00:00Z')]],
    ['jessieCarter001', [v('jc1', 'video/mp4', '2026-12-08T10:00:00Z'), v('jc2', 'image/jpeg', '2026-12-07T10:00:00Z'), v('jc3', 'video/mp4', '2026-12-01T10:00:00Z')]],
    ['jessieHart00001', [v('jh1', 'video/mp4', '2026-12-06T10:00:00Z')]], ['jessieHolt00001', [v('jo1', 'image/jpeg', '2026-12-05T10:00:00Z')]],
    ['jessieCarter002', [v('jx1', 'video/mp4', '2026-12-04T10:00:00Z')]],
    ['waveCall0000001', [{ id: 'jessieCarter003', name: 'Jessie Carter', mimeType: F }]], ['jessieCarter003', [v('jw1', 'video/mp4', '2026-12-02T10:00:00Z')]]
  ]);
  t.ctx.UrlFetchApp = { fetch: url => {
    const u = new URL(url); if (/\/permissions$/.test(u.pathname)) return { getResponseCode: () => 200, getContentText: () => '{}' };
    const q = u.searchParams.get('q'), parent = q.match(/'([^']+)' in parents/)[1];
    const items = (drive.get(parent) || []).filter(f => /mimeType = 'application\/vnd.google-apps.folder'/.test(q) ? f.mimeType === F : /image\//.test(q) ? /^(video|image)\//.test(f.mimeType) : /video\//.test(q) ? /^video\//.test(f.mimeType) : true);
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ files: items }) };
  } };
  const props = t.ctx.PropertiesService.getScriptProperties();
  assert.equal(props.getProperty('CAST_WHO_KEY'), null); // no key until the first listing
  vm.runInContext('castVideosRefresh()', t.ctx);
  r = t.get({ action: 'cast-videos', key: kk });
  const wk = props.getProperty('CAST_WHO_KEY'); assert.match(wk, /^[0-9a-f]{64}$/); // random, made by the script itself
  const who = (call, folder) => crypto.createHmac('sha256', wk).update('cast-who|' + call + '|' + folder).digest('hex').slice(0, 16);
  // Knowing the Drive IDs isn't enough: the unkeyed fingerprint of the same folders never matches.
  const plain = (call, folder) => crypto.createHash('sha256').update('cast-who|' + call + '|' + folder).digest('hex').slice(0, 16);
  const bottle = r.calls.find(c => c.title === 'Bottle Pass'), byId = Object.fromEntries(bottle.videos.map(x => [x.id, x.who]));
  assert.equal(bottle.count, 7);
  assert.equal(byId.jc1, who('bottleCall00001', 'jessieCarter001')); assert.equal(byId.jc1, byId.jc2); assert.equal(byId.jc1, byId.jc3); // repeat submissions: one folder
  assert.notEqual(byId.jc1, plain('bottleCall00001', 'jessieCarter001'));
  assert.notEqual(byId.jh1, byId.jo1); // Jessie Hart and Jessie Holt: both "Jessie H." signed out, two folders
  assert.notEqual(byId.jx1, byId.jc1); // a second folder with the very same name stays its own folder (nothing is guessed)
  assert.equal(byId.looseB1, ''); // loose in the call folder: nobody is credited
  for (const k of Object.values(byId).filter(Boolean)) assert.match(k, /^[0-9a-f]{16}$/);
  const wave = r.calls.find(c => c.title === 'Wave Hello'); assert.notEqual(wave.videos[0].who, byId.jc1); // scoped to the call: the same person elsewhere has another key
  // Signed out: the same keys, "First L." names, and nothing that identifies anyone or anything in Drive.
  const pub = t.get({ action: 'cast-videos' }), pb = pub.calls.find(c => c.title === 'Bottle Pass');
  assert.equal(pub.public, true);
  const groups = {}; pb.videos.forEach(x => { (groups[x.who] = groups[x.who] || []).push(x.from); });
  assert.deepEqual(Object.values(groups).map(g => [...new Set(g)].join()).sort(), ['', 'Jessie C.', 'Jessie C.', 'Jessie H.', 'Jessie H.'].sort());
  const text = JSON.stringify(pub);
  for (const leak of ['bottleCall00001', 'waveCall0000001', 'jessieCarter001', 'jessieCarter002', 'jessieHart00001', 'jessieHolt00001', 'jc1', 'jh1', 'looseB1', 'Carter', 'Hart', 'Holt', 'drive.google', 'acct.', kk, wk, 'CAST_WHO_KEY']) assert.ok(!text.includes(leak), leak);
  assert.ok(!JSON.stringify(r).includes(wk)); // nor in the signed-in answer
  // Stable across refreshes: the key is made once and kept; the other script properties are untouched.
  vm.runInContext('castVideosRefresh()', t.ctx); const again = t.get({ action: 'cast-videos', key: kk }).calls.find(c => c.title === 'Bottle Pass');
  assert.deepEqual(again.videos.map(x => x.who), bottle.videos.map(x => x.who)); assert.equal(props.getProperty('CAST_WHO_KEY'), wk);
}
console.log('PASS: casting contributor keys: one per sender folder, scoped to the call, nothing private');

// Idea Bank: threaded creative discussion, older build-ons kept and replyable, deliberate leads, production links.
{
  const t = boot(), ck = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Taylor' };
  t.post({ action: 'admin-seed', ...ck, members: [{ name: 'Victoria' }, { name: 'Kristin' }, { name: 'Sarah' }] });
  const acct = (name, claim) => t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name, claim, password: 'squad-pass-1' }).key;
  const vic = acct('Victoria Marlow', 'Victoria'), kris = acct('Kristin Jessop', 'Kristin'), sar = acct('Sarah Stanhope', 'Sarah'), pat = acct('Pat Other', '');
  const props = () => t.ctx.PropertiesService.getScriptProperties();
  const D = (action, who, extra) => t.post({ action, ...(typeof who === 'string' ? { key: who } : who), ...extra });
  const list = (ideaId, who = kris, cursor) => D('discussion-list', who, { ideaId, cursor });
  // Victoria's idea, with two older "Built on by the Squad" notes and Kristin as lead (as stored before this change).
  let r = t.post({ action: 'idea-save', key: vic, idea: { title: 'The Baby Specialist Games', summary: 'Everyone films the three-finger salute.', concept: 'A games-style opener.' } });
  const gid = r.idea.id; assert.deepEqual(r.idea.credit, ['Victoria Marlow']);
  const builds = [{ name: 'Kristin', note: 'Start with car seats.', date: '2026-11-20T18:00:00.000Z', lead: true }, { name: 'Taylor', note: 'Make it a two-parter.', date: '2026-11-21T18:00:00.000Z', lead: false }];
  vm.runInContext(`(() => { const f = ideaRowAt(${JSON.stringify(gid)}), i = readIdeas().find(x => x.id === ${JSON.stringify(gid)}); i.buildOns = ${JSON.stringify(builds)}; i.lead = 'Kristin'; f.sheet.getRange(f.at + 1, 1, 1, IDEA_COLUMNS.length).setValues([ideaRow(i, 'Imported')]); })()`, t.ctx);
  const idea = () => t.get({ action: 'ideas', key: kris }).ideas.find(i => i.id === gid);
  // Signed out, a fake key or the shared creator password: nothing.
  for (const k of [undefined, '', 'acct.fake.keyxxxxxxxxxxxxxxxxxxxxx', 'shared-test-pass']) assert.equal(D('discussion-list', { key: k }, { ideaId: gid }).locked, true, String(k));
  // Before anyone comments, the build-ons show as replyable top-level comments, and reading creates no sheet.
  r = list(gid); assert.equal(r.ok, true); assert.equal(r.total, 2); assert.equal(props().getProperty('DISCUSSIONS_SHEET_ID'), null);
  assert.deepEqual(r.comments.map(c => [c.name, c.body, c.earlier, c.parentId]), [['Taylor', 'Make it a two-parter.', true, ''], ['Kristin', 'Start with car seats.', true, '']]); // newest first
  assert.equal(r.comments[1].created, '2026-11-20T18:00:00.000Z'); assert.match(r.comments[0].id, /^bo-/);
  const kristinOld = r.comments[1].id, taylorOld = r.comments[0].id;
  assert.equal(r.comments[1].mine, true); assert.equal(list(gid, vic).comments[1].mine, false); // Kristin's own note, matched by her claimed name
  assert.equal(t.get({ action: 'ideas', key: kris }).counts[gid], 2);
  // Victoria starts a discussion. The author comes from the sign-in, never from a sent name.
  r = D('discussion-add', vic, { ideaId: gid, body: 'What if everyone filmed themselves doing the Hunger Games three-finger salute?', name: 'Somebody Else', requestId: 'req-v1' });
  assert.equal(r.ok, true); const v1 = r.comment.id; assert.equal(r.comment.name, 'Victoria Marlow'); assert.equal(r.comment.mine, true); assert.match(v1, /^c-/);
  // The first write copied the build-ons into the new sheet, once.
  const sheetId = props().getProperty('DISCUSSIONS_SHEET_ID'); assert.ok(sheetId);
  const rows = () => t.g.books.get(sheetId).getSheets()[0].rows.slice(1).filter(x => x[0]);
  assert.equal(rows().length, 3); assert.equal(vm.runInContext('migrateBuildOns()', t.ctx), 0); assert.equal(vm.runInContext('runMigrateBuildOns()', t.ctx), 0);
  assert.equal(t.post({ action: 'admin-discussion-migrate', ...ck }).added, 0); assert.equal(rows().length, 3);
  assert.deepEqual(rows().filter(x => /^bo-/.test(x[0])).map(x => [x[0], x[4], x[5], x[10]]).sort(), [[kristinOld, 'Kristin', 'Start with car seats.', 'buildOn'], [taylorOld, 'Taylor', 'Make it a two-parter.', 'buildOn']].sort());
  // Taylor (coordinator) replies; Sarah replies to Taylor; Kristin replies to Victoria; someone replies to an older build-on.
  r = D('discussion-add', ck, { ideaId: gid, parentId: v1, body: 'I LOVE this! What if we turned it into a two-part series?', requestId: 'req-t1' }); const t1 = r.comment.id; assert.equal(r.comment.name, 'Taylor');
  r = D('discussion-add', sar, { ideaId: gid, parentId: t1, body: 'We could use the same dramatic opening for both episodes!', requestId: 'req-s1' }); const s1 = r.comment.id;
  r = D('discussion-add', kris, { ideaId: gid, parentId: v1, body: 'I’d love to help edit the finale!', requestId: 'req-k1' }); const k1 = r.comment.id;
  r = D('discussion-add', sar, { ideaId: gid, parentId: kristinOld, body: 'Car seats first, yes.', requestId: 'req-s2' }); assert.equal(r.ok, true); const s2 = r.comment.id;
  r = list(gid);
  assert.deepEqual(r.comments.map(c => [c.name, c.parentId]), [['Victoria Marlow', ''], ['Taylor', v1], ['Sarah Stanhope', t1], ['Kristin Jessop', v1], ['Taylor', ''], ['Kristin', ''], ['Sarah Stanhope', kristinOld]]); // threads newest first, replies in order
  assert.equal(r.total, 7); assert.equal(r.threads, 3); assert.equal(r.next, null); assert.equal(r.moderator, false); assert.equal(list(gid, ck).moderator, true);
  assert.ok(!JSON.stringify(r).includes('acct:')); // account references stay in the sheet
  // A double tap (same request) posts once; two different posts both land with their own IDs.
  r = D('discussion-add', kris, { ideaId: gid, parentId: v1, body: 'I’d love to help edit the finale!', requestId: 'req-k1' }); assert.equal(r.duplicate, true); assert.equal(r.comment.id, k1);
  const a = D('discussion-add', kris, { ideaId: gid, body: 'Idea A', requestId: 'req-a' }).comment.id, b = D('discussion-add', sar, { ideaId: gid, body: 'Idea B', requestId: 'req-b' }).comment.id;
  assert.notEqual(a, b); assert.equal(list(gid).total, 9);
  // Replies can't cross ideas or point at nothing; empty comments are refused.
  const other = t.post({ action: 'idea-save', key: kris, idea: { title: 'Registry Roast' } }).idea.id;
  assert.match(D('discussion-add', kris, { ideaId: other, parentId: v1, body: 'Wrong place' }).error, /different idea/);
  assert.match(D('discussion-add', kris, { ideaId: gid, parentId: 'c-nope', body: 'Hi' }).error, /wasn’t found/);
  assert.match(D('discussion-add', kris, { ideaId: gid, body: '   ' }).error, /Write your comment/);
  assert.match(D('discussion-add', kris, { ideaId: 'no-such-idea', body: 'Hi' }).error, /idea wasn’t found/);
  assert.equal(D('discussion-add', kris, { ideaId: gid, body: 'x'.repeat(5000), requestId: 'long' }).comment.body.length, 2000);
  // Editing: your own only, and not over someone else's newer change.
  let k1c = list(gid).comments.find(c => c.id === k1);
  r = D('discussion-edit', kris, { id: k1, body: 'I’d love to help edit the finale and the opener!', expect: k1c.created }); assert.equal(r.ok, true); assert.ok(r.comment.edited);
  assert.match(D('discussion-edit', vic, { id: k1, body: 'Hijacked' }).error, /your own/);
  assert.match(D('discussion-edit', ck, { id: k1, body: 'Coordinator rewrite' }).error, /your own/); // moderators remove, they don't rewrite
  assert.equal(D('discussion-edit', kris, { id: k1, body: 'Stale edit', expect: k1c.created }).stale, true);
  assert.equal(D('discussion-edit', kris, { id: kristinOld, body: 'Start with car seats, then strollers.' }).ok, true); // her older build-on, now in the sheet
  assert.match(D('discussion-edit', sar, { id: taylorOld, body: 'Not mine' }).error, /your own/);
  // Removing: your own, or any comment for a coordinator. A removed comment with replies stays as a placeholder.
  assert.match(D('discussion-delete', kris, { id: s1 }).error, /your own/);
  assert.equal(D('discussion-delete', vic, { id: v1 }).ok, true);
  r = list(gid); const gone = r.comments.find(c => c.id === v1);
  assert.deepEqual([gone.deleted, gone.name, gone.body, gone.mine], [true, '', '', false]);
  assert.deepEqual(r.comments.filter(c => c.parentId === v1).map(c => c.id), [t1, k1]); assert.ok(r.comments.some(c => c.id === s1)); // replies kept
  assert.match(D('discussion-add', sar, { ideaId: gid, parentId: v1, body: 'Late reply' }).error, /removed/);
  assert.equal(D('discussion-delete', ck, { id: b }).ok, true); assert.ok(!list(gid).comments.some(c => c.id === b)); // no replies: gone from the list
  assert.match(D('discussion-delete', kris, { id: b }).error, /wasn’t found/);
  assert.ok(rows().some(x => x[0] === v1 && x[5])); // the text is kept in the sheet (soft delete) for coordinators
  // The idea itself: build-ons untouched, lead untouched by comments, credit still Victoria. Older pages' idea-build posts a comment only.
  assert.deepEqual(idea().buildOns, builds); assert.equal(idea().lead, 'Kristin'); assert.deepEqual(idea().credit, ['Victoria Marlow']);
  assert.equal(t.post({ action: 'idea-build', key: pat, id: gid, note: 'From an older page', lead: true }).ok, true);
  assert.equal(idea().lead, 'Kristin'); assert.ok(list(gid).comments.some(c => c.name === 'Pat Other' && c.body === 'From an older page'));
  assert.equal(t.get({ action: 'ideas', key: kris }).counts[gid], list(gid).total);
  // Pages: 20 threads at a time, newest first.
  for (let i = 0; i < 24; i++) D('discussion-add', kris, { ideaId: other, body: 'Thought ' + i, requestId: 'p' + i });
  r = list(other); assert.equal(r.comments.length, 20); assert.equal(r.comments[0].body, 'Thought 23'); assert.equal(r.next, 20);
  r = list(other, kris, 20); assert.deepEqual(r.comments.map(c => c.body), ['Thought 3', 'Thought 2', 'Thought 1', 'Thought 0']); assert.equal(r.next, null);
  // Leading is on purpose (idea-lead): a co-lead joins, credit stays.
  assert.match(t.post({ action: 'idea-lead', ...ck, id: gid }).error, /own name/); // the coordinator code alone isn't a person
  r = t.post({ action: 'idea-lead', key: sar, id: gid }); assert.equal(r.idea.lead, 'Kristin & Sarah Stanhope'); assert.deepEqual(r.idea.credit, ['Victoria Marlow']);
  assert.equal(t.post({ action: 'idea-lead', key: sar, id: gid }).idea.lead, 'Kristin & Sarah Stanhope');
  // Production Discussion link: leads and credited creators set it; it must be a Tot Squad Disco link; the original concept stays.
  const thread = 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjM0ODYw?streamMsgId=d89d6b38-2e77-4168-a108-bb1dfdfdc809-cMgYmo_3';
  r = t.post({ action: 'idea-save', key: sar, idea: { id: gid, discussionUrl: thread, summary: 'Rewritten by the lead', concept: 'Two-part games series.' } });
  assert.equal(r.ok, true); assert.equal(idea().discussionUrl, thread); assert.equal(idea().summary, 'Everyone films the three-finger salute.'); assert.equal(idea().concept, 'Two-part games series.');
  for (const bad of ['https://evil.example.com/x', 'http://tot-squad-hub.disco.co/channel/x', 'javascript:alert(1)', 'https://tot-squad-hub.disco.co.evil.com/x'])
    assert.match(t.post({ action: 'idea-save', key: sar, idea: { id: gid, discussionUrl: bad } }).error, /Disco link/, bad);
  assert.match(t.post({ action: 'idea-save', key: pat, idea: { id: gid, discussionUrl: thread } }).error, /credited to you or that you lead/);
  assert.match(t.post({ action: 'idea-save', key: sar, idea: { id: gid, reelUrl: 'https://youtube.com/x' } }).error, /Instagram/);
  assert.equal(t.post({ action: 'idea-save', key: vic, idea: { id: gid, summary: 'Everyone films the salute, then passes it on.' } }).ok, true); // the creator still can
  assert.equal(idea().summary, 'Everyone films the salute, then passes it on.');
  // The link survives stage changes and turning the idea into a casting call; the Reel link is kept when published.
  r = t.post({ action: 'call-save', key: sar, call: { title: 'Baby Specialist Games', description: 'Film the salute.', instructions: 'Hold up three fingers, then pass it on.', deadline: day(10), audience: 'public', ideaId: gid } });
  assert.equal(r.ok, true); assert.equal(idea().stage, 'casting'); assert.equal(idea().discussionUrl, thread);
  assert.equal(t.post({ action: 'idea-save', ...ck, idea: { id: gid, stage: 'filming' } }).ok, true); assert.equal(idea().discussionUrl, thread);
  assert.equal(t.post({ action: 'idea-save', key: sar, idea: { id: gid, stage: 'published', reelUrl: 'https://www.instagram.com/reel/DfOPl81NP3Q/' } }).ok, true);
  assert.deepEqual([idea().stage, idea().reelUrl, idea().discussionUrl, idea().lead], ['published', 'https://www.instagram.com/reel/DfOPl81NP3Q/', thread, 'Kristin & Sarah Stanhope']);
  assert.equal(list(gid).total > 0, true); assert.deepEqual(idea().credit, ['Victoria Marlow']); // history and credit kept after publishing
  assert.equal(t.post({ action: 'idea-save', key: sar, idea: { id: gid, discussionUrl: '' } }).ok, true); assert.equal(idea().discussionUrl, ''); // clearing is allowed
  // Public casting stays open to non-members: a public call still takes a video with no sign-in once approved.
  const callId = t.get({ action: 'casting', key: sar }).calls.find(c => c.ideaId === gid).id;
  t.post({ action: 'admin-call', ...ck, id: callId, decision: 'approve' });
  const pub = t.get({ action: 'casting' }).calls.find(c => c.id === callId); assert.equal(pub.instructions, 'Hold up three fingers, then pass it on.'); assert.ok(!JSON.stringify(pub).includes('streamMsgId'));
  t.ctx.UrlFetchApp = { fetch: () => ({ getHeaders: () => ({ Location: 'https://upload.example/x' }), getResponseCode: () => 200 }) };
  assert.equal(t.post({ action: 'cast-start', name: 'Nonmember Specialist', project: 'Baby Specialist Games', agreed: true, fileName: 'a.mp4', type: 'video/mp4', size: 10 }).ok, true);
  // Activity: discussion and leads show in What's new, linked to the idea.
  const act = t.get({ action: 'activity', key: kris }).activity.map(x => x.what);
  assert.ok(act.some(w => /replied to Taylor on “The Baby Specialist Games”/.test(w))); assert.ok(act.some(w => /is co-leading “The Baby Specialist Games”/.test(w)));
}
console.log('PASS: Idea Bank discussions and production links');

// Photo Bucket (photos.gs): one folder, one sheet. The sheet decides what shows; files are never moved.
// A fake Drive (REST) that only serves previews to requests carrying the script's token, like Drive for private files.
function photoDrive(t) {
  const files = new Map(), log = { writes: [], lh3: 0, uploads: [], anon: 0, lists: 0 };
  const add = (id, name, parent, extra = {}) => files.set(id, { id, name, parents: [parent], mimeType: extra.folder ? 'application/vnd.google-apps.folder' : extra.mime || 'image/jpeg', size: String(extra.size || 1000), sha256Checksum: extra.sha || '', description: extra.description || '' });
  const ok = body => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify(body), getHeaders: () => ({}) });
  const no = code => ({ getResponseCode: () => code, getContentText: () => '{}', getHeaders: () => ({}), getContent: () => [] });
  const fetch = (url, opts = {}) => {
    const auth = ((opts.headers || {}).Authorization || '') === 'Bearer test-token', u = new URL(url);
    if (u.hostname === 'lh3.googleusercontent.com') { log.lh3++; if (!auth) { log.anon++; return no(403); } const s = Number(u.pathname.match(/=s(\d+)$/)[1]); return { getResponseCode: () => 200, getContent: () => [...Buffer.alloc(s * 10, 7)], getHeaders: () => ({ 'Content-Type': 'image/jpeg' }) }; }
    if (!auth) return no(401);
    if ((opts.method || 'get') !== 'get' && !/uploadType=resumable/.test(url)) { log.writes.push(url); return no(400); } // this script never changes a Drive file
    if (/\/upload\/drive\/v3\/files/.test(url)) { log.uploads.push(JSON.parse(opts.payload)); return { getHeaders: () => ({ Location: 'https://upload.example/photo' }), getResponseCode: () => 200 }; }
    const m = u.pathname.match(/\/drive\/v3\/files\/([^/]+)$/);
    if (m) { const f = files.get(decodeURIComponent(m[1])); return f ? ok({ thumbnailLink: `https://lh3.googleusercontent.com/drive-storage/${f.id}=s220` }) : no(404); }
    log.lists++;
    const q = u.searchParams.get('q'), parent = q.match(/'([^']+)' in parents/)[1];
    const keep = f => f.parents.includes(parent) && (/mimeType = 'application\/vnd.google-apps.folder'/.test(q) ? /folder$/.test(f.mimeType) : /mimeType contains 'image\/'/.test(q) ? /^image\//.test(f.mimeType) : true);
    return ok({ files: [...files.values()].filter(keep) });
  };
  t.ctx.UrlFetchApp = { fetch, fetchAll: reqs => reqs.map(r => fetch(r.url, r)) };
  t.ctx.ScriptApp = { getOAuthToken: () => 'test-token' }; t.ctx.console = { log() {}, error() {} };
  t.ctx.LockService = { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) };
  t.ctx.Utilities.base64Encode = bytes => Buffer.from(bytes.map(b => b & 255)).toString('base64');
  return { files, add, log };
}
{
  const t = boot(), d = photoDrive(t), coordK = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Taylor' };
  const run = s => { const v = vm.runInContext(s, t.ctx); return v === undefined ? v : JSON.parse(JSON.stringify(v)); }; // plain objects (the script runs in another realm)
  t.post({ action: 'admin-seed', ...coordK, members: [{ name: 'Lora' }] });
  const lora = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name: 'Lora Bell', claim: 'Lora', password: 'photo-pass-77' }).key;
  // Not set up yet: "not open yet" for everyone, submissions wait.
  for (const k of [lora, undefined]) assert.equal(t.get({ action: 'photo-library', key: k }).notSetUp, true);
  assert.equal(t.post({ action: 'photo-start', name: 'Pat', agreed: true, consent: true, category: 'squad-cup', type: 'image/jpeg', size: 10 }).ok, false);
  // Taylor made the Photo Bucket folder and uploaded the archive into it herself. Setup uses that folder and makes only the sheet.
  const shared = run('ROOTS.collab'), pb = t.g.DriveApp.getFolderById(shared).createFolder('Photo Bucket');
  const madeBefore = t.g.made.length; const setup = run('setupPhotoBucket()');
  assert.equal(setup.folder, pb.getId()); assert.equal(t.g.made.length, madeBefore); // no folders created
  assert.deepEqual(run('setupPhotoBucket()'), setup); assert.equal(t.g.made.length, madeBefore); // running it again changes nothing
  const P = setup.folder, book = t.g.SpreadsheetApp.openById(setup.sheet);
  assert.deepEqual(book.getSheets().map(s => s.getName()), ['Photos', 'Manifest staging']);
  const sha = c => c.repeat(64);
  d.add('fA', '001-Sydney-Prewitt.jpg', P, { size: 500, sha: sha('a') });
  d.add('fB', '005-Sydney-Prewitt.jpg', P, { size: 600, sha: sha('b') });
  d.add('sq', 'squad-cup', P, { folder: true }); // a subfolder inside Photo Bucket is read too
  d.add('fC', '004-Kaylee-Kestrel.jpg', 'sq', { size: 700, sha: sha('c') });
  d.add('fD', '075-Sydney-Prewitt.jpg', 'sq', { size: 500, sha: sha('a') }); // same bytes as 001: a duplicate in the archive
  d.add('fF', '066-Karina Sorrell copy.jpg', P, { size: 800, sha: sha('f') }); // renamed in Drive: found by its fingerprint
  d.add('fG', '090-Tré-Mossley.jpg'.normalize('NFD'), P, { size: 900, sha: sha('9') }); // Mac-style name, different bytes from the manifest
  d.add('fN', 'notes.pdf', P, { mime: 'application/pdf' }); // not an image: ignored
  // A member opens the gallery before the manifest is in: images are indexed as Pending rows. Nothing is shown.
  assert.deepEqual(t.get({ action: 'photo-library', key: lora }).photos, []);
  const rows = () => run('photoRows()'), row = id => rows().find(x => x.photoId === id), byFile = n => rows().find(x => x.driveFileId === n);
  assert.equal(rows().length, 6); assert.ok(rows().every(r => /^dr-/.test(r.photoId) && r.gallery === 'Pending' && r.usage === 'Community archive only' && r.source === 'Added in Drive'));
  assert.equal(byFile('fN'), undefined);
  const sh = book.getSheetByName('Photos'), at = key => run('headerIndex(photoSheet(), PHOTO_COLS)')[key], put = (id, key, v) => sh.getRange(row(id)._row, at(key)).setValue(v);
  put(byFile('fB').photoId, 'reviewNote', 'Check faces'); // someone already worked on this row
  // The manifest goes into the staging tab only (as Sheets imports it: some dates become Date values).
  const cols = ['photoId', 'fileName', 'uploader', 'caption', 'captionOriginal', 'sourceChannel', 'sourceUrl', 'postId', 'postedDate', 'region', 'category', 'confidence', 'categoryReason', 'categoryHint', 'sha256', 'bytes', 'width', 'height', 'duplicateOf', 'reviewStatus', 'reviewFlags', 'excludeReason'];
  const mrow = o => cols.map(c => o[c] ?? '');
  const staged = [
    { photoId: 'sc-aaaaaaaaaaaa', fileName: '001-Sydney-Prewitt.jpg', uploader: 'Sydney Prewitt', caption: '=Things in my purse', postedDate: new Date('2026-11-28T12:00:00Z'), region: 'Western Wanderers', category: 'Welcome Hours', confidence: 'high', sha256: sha('a'), bytes: 500, reviewStatus: 'ready-for-review' },
    { photoId: 'sc-bbbbbbbbbbbb', fileName: '005-Sydney-Prewitt.jpg', uploader: 'Sydney Prewitt', confidence: 'none', categoryHint: 'Scavenger Hunts', sha256: sha('b'), bytes: 600, reviewStatus: 'needs-review', reviewFlags: 'people-visible' },
    { photoId: 'sc-cccccccccccc', fileName: '004-Kaylee-Kestrel.jpg', uploader: 'Kaylee Kestrel', sha256: sha('c'), bytes: 700, reviewStatus: 'excluded', excludeReason: 'Product listing image (Babylist)' },
    { photoId: 'sc-dddddddddddd', fileName: '075-Sydney-Prewitt.jpg', uploader: 'Sydney Prewitt', sha256: sha('a'), bytes: 500, reviewStatus: 'duplicate', duplicateOf: '005-Sydney-Prewitt.jpg' },
    { photoId: '', fileName: '', uploader: 'Kathryn Thomas', reviewStatus: 'missing' },
    { photoId: 'sc-ffffffffffff', fileName: '066-Karina-Sorrell.jpg', uploader: 'Karina Sorrell', category: 'Squad Cup', confidence: 'medium', sha256: sha('f'), bytes: 800, reviewStatus: 'needs-review' },
    { photoId: 'sc-999999999999', fileName: '090-Tré-Mossley.jpg', uploader: 'Tré Mossley', category: 'Scavenger Hunts', confidence: 'high', sha256: sha('e'), bytes: 900, reviewStatus: 'ready-for-review' },
    { photoId: 'sc-121212121212', fileName: '012-Karina-Sorrell.jpg', uploader: 'Karina Sorrell', sha256: sha('1'), bytes: 1, reviewStatus: 'needs-review' }];
  const staging = book.getSheetByName('Manifest staging'); [cols, ...staged.map(mrow)].forEach(r => staging.appendRow(r));
  let r = run('importPhotoManifest()');
  assert.deepEqual([r.added, r.kept, r.tookOverDriveRows, r.mergedIntoEditedRows, r.notInDrive, r.hashMismatch], [7, 0, 4, 1, 2, ['090-Tré-Mossley.jpg']]);
  assert.deepEqual(d.log.writes, []); assert.equal(d.log.uploads.length, 0); // an import never moves, uploads or copies a file
  // Drive rows became their manifest rows (same file, same row); the edited one kept its note and gained the manifest's details.
  assert.deepEqual(['fA', 'fB', 'fC', 'fD', 'fF'].map(f => byFile(f).photoId), ['sc-aaaaaaaaaaaa', 'sc-bbbbbbbbbbbb', 'sc-cccccccccccc', 'sc-dddddddddddd', 'sc-ffffffffffff']);
  assert.deepEqual([row('sc-bbbbbbbbbbbb').reviewNote, row('sc-bbbbbbbbbbbb').flags, row('sc-bbbbbbbbbbbb').uploader, row('sc-bbbbbbbbbbbb').source], ['Check faces', 'people-visible', 'Sydney Prewitt', 'Squad Cup archive']);
  assert.equal(rows().length, 8); // 6 images + 2 manifest photos not in Drive yet
  assert.match(byFile('fG').photoId, /^dr-/); assert.equal(row('sc-999999999999').driveFileId, ''); // same name, different bytes: never linked by name alone
  const ids = rows().map(x => x.driveFileId).filter(Boolean); assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(['sc-aaaaaaaaaaaa', 'sc-cccccccccccc', 'sc-dddddddddddd'].map(id => row(id).gallery), ['Pending', 'Excluded', 'Duplicate']);
  assert.equal(row('sc-aaaaaaaaaaaa').caption, "'=Things in my purse"); assert.equal(row('sc-aaaaaaaaaaaa').postedDate, '2026-11-28'); assert.equal(row('sc-aaaaaaaaaaaa').category, 'Welcome Hours');
  assert.equal(row('sc-ffffffffffff').category, ''); assert.equal(row('sc-ffffffffffff').categoryHint, 'Squad Cup'); // a suggestion is never filed as the category
  assert.match(row('sc-aaaaaaaaaaaa').rights, /Community archive only/); assert.ok(rows().every(x => x.usage === 'Community archive only'));
  // Re-import: every edit kept, no new rows.
  put('sc-aaaaaaaaaaaa', 'caption', 'Things in my purse for Welcome Hours'); const n = rows().length;
  r = run('importPhotoManifest()'); assert.deepEqual([r.added, r.kept], [0, 7]); assert.equal(row('sc-bbbbbbbbbbbb').reviewNote, 'Check faces'); assert.equal(rows().length, n); assert.equal(row('sc-aaaaaaaaaaaa').caption, 'Things in my purse for Welcome Hours');
  // The missing file arrives later: indexed to its manifest row automatically, no new row.
  d.add('fM', '012-Karina-Sorrell.jpg', 'sq', { size: 1, sha: sha('1') }); run('photoRefresh()'); t.get({ action: 'photo-library', key: lora });
  assert.equal(row('sc-121212121212').driveFileId, 'fM'); assert.equal(rows().length, n);
  // Visibility is the sheet's Gallery column alone. Approved without a category isn't shown.
  put('sc-aaaaaaaaaaaa', 'gallery', 'Approved'); put('sc-ffffffffffff', 'gallery', 'Approved'); run('photoRefresh()');
  let lib = t.get({ action: 'photo-library', key: lora });
  assert.deepEqual(lib.photos, [{ id: 'sc-aaaaaaaaaaaa', category: 'welcome-hours', caption: 'Things in my purse for Welcome Hours', by: 'Sydney Prewitt', region: 'Western Wanderers', date: '2026-11-28', usage: 'community-archive', w: 0, h: 0 }]);
  for (const leak of ['fA', 'drive.google', 'googleapis', '001-Sydney', 'people-visible', 'Rights', P]) assert.ok(!JSON.stringify(lib).includes(leak), leak);
  assert.equal(t.post({ action: 'admin-photos', key: lora, coordKey: 'nope' }).coordLocked, true);
  r = t.post({ action: 'admin-photos', ...coordK }); assert.deepEqual([r.ok, r.approved, r.needsCategory], [true, 2, 1]);
  // The whole Squad: no sign-in needed. Signed out sees the same approved photos, names as "First L.", still no Drive details.
  for (const k of [undefined, '', 'shared-test-pass', 'acct.fake.key']) {
    const pub = t.get({ action: 'photo-library', key: k }); assert.equal(pub.public, true, String(k));
    assert.deepEqual(pub.photos.map(p => [p.id, p.by, p.usage]), [['sc-aaaaaaaaaaaa', 'Sydney P.', 'community-archive']]);
    for (const leak of ['fA', 'drive.google', 'Sydney Prewitt', '001-Sydney', 'people-visible']) assert.ok(!JSON.stringify(pub).includes(leak), leak);
  }
  assert.equal(lib.public, undefined); // members get full names
  assert.deepEqual(Object.keys(t.get({ action: 'photo-thumbs', ids: 'sc-aaaaaaaaaaaa,sc-cccccccccccc' }).thumbs), ['sc-aaaaaaaaaaaa']); // still approved only
  assert.equal(t.get({ action: 'photo-full', id: 'sc-aaaaaaaaaaaa' }).original, ''); assert.equal(t.get({ action: 'photo-full', id: 'sc-cccccccccccc' }).ok, false);
  // Previews: only approved photos, fetched with the script's token, a dozen at most, then served from cache.
  run('photoRefresh()'); vm.runInContext("CacheService.getScriptCache().remove('pt1-sc-aaaaaaaaaaaa')", t.ctx);
  const before = d.log.lh3; let th = t.get({ action: 'photo-thumbs', key: lora, ids: 'sc-aaaaaaaaaaaa,sc-cccccccccccc,../x,sc-zzzz' });
  assert.deepEqual(Object.keys(th.thumbs), ['sc-aaaaaaaaaaaa']); assert.match(th.thumbs['sc-aaaaaaaaaaaa'], /^data:image\/jpeg;base64,/);
  assert.equal(Buffer.from(th.thumbs['sc-aaaaaaaaaaaa'].split(',')[1], 'base64').length, 4000); // the 400 px size was asked for
  assert.equal(d.log.lh3, before + 1); assert.equal(d.log.anon, 0);
  t.get({ action: 'photo-thumbs', key: lora, ids: 'sc-aaaaaaaaaaaa' }); assert.equal(d.log.lh3, before + 1); // cached
  assert.equal(run("photoThumbsReply({ key: 'Coord-123', ids: Array.from({ length: 30 }, (_, i) => 'sc-' + String(i).padStart(12, '0')).join(',') })").ok, true);
  // A preview link alone gets nothing without the script's access: the files are private.
  assert.equal(t.ctx.UrlFetchApp.fetch('https://lh3.googleusercontent.com/drive-storage/fA=s400', {}).getResponseCode(), 403);
  // Larger view: members get the image; only coordinators get the Drive link.
  let full = t.get({ action: 'photo-full', key: lora, id: 'sc-aaaaaaaaaaaa' }); assert.equal(Buffer.from(full.src.split(',')[1], 'base64').length, 12000); assert.equal(full.original, '');
  full = t.get({ action: 'photo-full', key: 'Coord-123', coord: 'Coord-123', id: 'sc-aaaaaaaaaaaa' }); assert.equal(full.original, 'https://drive.google.com/file/d/fA/view');
  assert.equal(t.get({ action: 'photo-full', key: lora, id: 'sc-cccccccccccc' }).ok, false); // not approved: no image
  // Usage is its own decision: clearing a photo for content doesn't change the gallery, and approving never clears usage.
  put('sc-aaaaaaaaaaaa', 'usage', 'Creators Club content'); run('photoRefresh()');
  lib = t.get({ action: 'photo-library', key: lora }); assert.equal(lib.photos[0].usage, 'creators-content'); assert.equal(lib.total, 1);
  put('sc-aaaaaaaaaaaa', 'usage', 'whatever'); run('photoRefresh()'); assert.equal(t.get({ action: 'photo-library', key: lora }).photos[0].usage, 'community-archive'); // unclear = most limited
  // Declined or back to Pending: out of the gallery, with the file left where it is.
  put('sc-aaaaaaaaaaaa', 'gallery', 'Declined'); run('photoRefresh()'); assert.equal(t.get({ action: 'photo-library', key: lora }).total, 0);
  put('sc-aaaaaaaaaaaa', 'gallery', 'Approved'); run('photoRefresh()'); assert.equal(t.get({ action: 'photo-library', key: lora }).total, 1);
  d.files.delete('fA'); run('photoRefresh()'); assert.equal(t.get({ action: 'photo-library', key: lora }).total, 0); // file gone from the folder: not shown
  d.add('fA', '001-Sydney-Prewitt.jpg', P, { size: 500, sha: sha('a') }); run('photoRefresh()');
  // Submissions: any specialist, no password, both permission boxes, five categories only, photos only, 25 MB.
  const sub = { action: 'photo-start', name: 'Pat Rivera', agreed: true, consent: true, category: 'behind-the-scenes', caption: 'Our new display', fileName: 'IMG_1.jpg', type: 'image/jpeg', size: 2e6 };
  assert.match(t.post({ ...sub, consent: false }).error, /both permission boxes/); assert.match(t.post({ ...sub, agreed: undefined }).error, /both permission boxes/);
  assert.match(t.post({ ...sub, category: 'baby-gear' }).error, /category/); assert.match(t.post({ ...sub, type: 'video/mp4' }).error, /Only photos/); assert.match(t.post({ ...sub, size: 30e6 }).error, /25 MB/);
  r = t.post(sub); assert.equal(r.ok, true); assert.equal(r.uploadUrl, 'https://upload.example/photo'); assert.ok(!('folderUrl' in r));
  const up = d.log.uploads.at(-1); assert.deepEqual(up.parents, [P]); const pid = up.description.match(/Photo Bucket submission (pb-[a-f0-9]{12})/)[1];
  assert.deepEqual([row(pid).gallery, row(pid).category, row(pid).source, row(pid).usage, row(pid).uploader], ['Pending', 'Behind the Scenes', 'Submission', 'Community archive only', 'Pat Rivera']);
  assert.match(row(pid).rights, /Confirmed by Pat Rivera \(self-reported\) on \d{4}-\d\d-\d\d: took the photo or has permission to share it; everyone pictured agreed/);
  d.add('fS', 'IMG_1.jpg', P, { description: up.description }); // the upload finished
  const count = rows().length; r = t.post({ action: 'admin-photos', ...coordK }); assert.equal(row(pid).driveFileId, 'fS'); assert.equal(rows().length, count); // linked to its row, no extra row
  assert.equal(t.get({ action: 'photo-library', key: lora }).total, 1); // still private until approved
  put(pid, 'gallery', 'Approved'); run('photoRefresh()'); assert.ok(t.get({ action: 'photo-library', key: lora }).photos.some(p => p.id === pid));
  // Launch (Dec 1): the whole archive goes live at once. Only the manifest's gallery candidates still Pending change; no
  // category in the manifest = Uncategorized (shown under All); usage stays Community archive only; excluded, duplicates,
  // decisions already made, submissions and other Drive files keep the normal review.
  put('sc-999999999999', 'gallery', 'Declined');
  const others = rows().filter(x => !/^sc-/.test(x.photoId)).map(x => x.gallery + x.category);
  r = run('approveSquadCupArchive()');
  assert.deepEqual(r, { candidates: 5, approvedNow: 2, alreadyApproved: 2, leftAsDecided: 1, byCategory: { Uncategorized: 2 }, notInPhotoBucketYet: 1 });
  assert.deepEqual(['sc-bbbbbbbbbbbb', 'sc-121212121212'].map(id => [row(id).gallery, row(id).category, row(id).usage, row(id).reviewNote, row(id).flags]),
    [['Approved', 'Uncategorized', 'Community archive only', 'Squad Cup archive: approved for the gallery at launch, Dec 1, 2026', 'people-visible'], ['Approved', 'Uncategorized', 'Community archive only', 'Squad Cup archive: approved for the gallery at launch, Dec 1, 2026', '']]);
  assert.deepEqual(['sc-cccccccccccc', 'sc-dddddddddddd', 'sc-999999999999', 'sc-ffffffffffff'].map(id => row(id).gallery), ['Excluded', 'Duplicate', 'Declined', 'Approved']);
  assert.equal(row('sc-bbbbbbbbbbbb').uploader, 'Sydney Prewitt'); assert.equal(row('sc-bbbbbbbbbbbb').source, 'Squad Cup archive'); // contributor and source kept
  assert.deepEqual(rows().filter(x => !/^sc-/.test(x.photoId)).map(x => x.gallery + x.category), others); // submissions and other files untouched
  lib = t.get({ action: 'photo-library', key: lora });
  assert.deepEqual(lib.photos.map(p => [p.id, p.category, p.usage]).sort(), [['sc-121212121212', 'uncategorized', 'community-archive'], ['sc-aaaaaaaaaaaa', 'welcome-hours', 'community-archive'], ['sc-bbbbbbbbbbbb', 'uncategorized', 'community-archive'], [pid, 'behind-the-scenes', 'community-archive']].sort());
  assert.equal(lib.total, 4); assert.equal(t.get({ action: 'photo-library' }).total, 4); // same for everyone, signed in or not
  assert.equal(run('approveSquadCupArchive()').approvedNow, 0); // running it again changes nothing
  // One card per image: a second approved row for the same picture (same fingerprint) is never listed twice.
  put('sc-dddddddddddd', 'gallery', 'Approved'); put('sc-dddddddddddd', 'category', 'Welcome Hours'); run('photoRefresh()');
  lib = t.get({ action: 'photo-library', key: lora }); assert.equal(lib.total, 4); assert.equal(new Set(lib.photos.map(p => p.id)).size, 4);
  put('sc-dddddddddddd', 'gallery', 'Duplicate'); run('photoRefresh()');
  // Speed (Dec 1): visitors always get the saved list; the scheduled check rebuilds it after a sheet edit (no cache
  // clearing) and only then. Previews never rebuild it; the first photos' previews can be asked for alongside the list;
  // the scheduled warm-up makes every approved photo's preview ahead of time.
  run('photoRefresh()'); t.get({ action: 'photo-library' }); const listed = () => t.get({ action: 'photo-library' }).photos.map(p => p.id);
  const was = listed(), lists1 = d.log.lists; run('warmPhotoBucket()'); run('warmPhotoBucket()'); assert.equal(d.log.lists, lists1); // sheet unchanged since the list was made: nothing rebuilt
  put('sc-bbbbbbbbbbbb', 'gallery', 'Declined'); // an edit in the sheet, no cache clearing (Drive's edit time doesn't move: it often lags)
  assert.deepEqual(listed(), was); // visitors keep the saved list until the scheduled check
  run('warmPhotoBucket()'); assert.ok(!listed().includes('sc-bbbbbbbbbbbb')); assert.equal(listed().length, was.length - 1); // then the edit shows
  put('sc-bbbbbbbbbbbb', 'caption', 'A new caption'); run('warmPhotoBucket()'); assert.equal(t.get({ action: 'photo-library' }).photos.find(p => p.id === 'sc-bbbbbbbbbbbb'), undefined);
  put('sc-bbbbbbbbbbbb', 'gallery', 'Approved'); run('warmPhotoBucket()'); assert.deepEqual(listed().sort(), was.slice().sort()); assert.equal(t.get({ action: 'photo-library' }).photos.find(p => p.id === 'sc-bbbbbbbbbbbb').caption, 'A new caption');
  t.g.cache.delete('photo-library-v1-fresh'); const l2 = d.log.lists; run('warmPhotoBucket()'); assert.ok(d.log.lists > l2); // at least hourly: a full rebuild, for files added or removed in Drive
  const lh3 = d.log.lh3; t.g.cache.forEach((v, k) => { if (/^pt1-/.test(k)) t.g.cache.delete(k); });
  t.get({ action: 'photo-library' }); const builds = d.log.lists || 0;
  const first = t.get({ action: 'photo-thumbs', first: 12 }); assert.deepEqual(Object.keys(first.thumbs).sort(), was.slice(0, 12).sort()); // in gallery order
  assert.equal(d.log.lists || 0, builds); // previews never rebuild the list
  run('warmPhotoBucket()'); assert.ok(was.every(id => t.g.cache.has('pt1-' + id))); // every approved photo's preview is ready
  const after = d.log.lh3; t.get({ action: 'photo-thumbs', ids: was.join(',') }); assert.equal(d.log.lh3, after); // served from the ready previews, no Drive call
  assert.ok(after > lh3); assert.equal(d.log.lists, builds); // sheet unchanged: the warm-up didn't rebuild the list either
  // Each preview is one cache entry (Dec 1: ~460 previews with the Specialist portraits); older split entries still read.
  assert.ok(was.every(id => String(t.g.cache.get('pt1-' + id)).startsWith('=data:') && !t.g.cache.has('pt1-' + id + '-0')));
  assert.equal(run("cachePutBig('big', 'x'.repeat(200000), 60); [cacheGetBig('big').length, CacheService.getScriptCache().get('big')].join()"), '200000,3');
  const one = was[0], uri = t.g.cache.get('pt1-' + one).slice(1); t.g.cache.set('pt1-' + one, '1'); t.g.cache.set('pt1-' + one + '-0', uri);
  assert.equal(t.get({ action: 'photo-thumbs', ids: one }).thumbs[one], uri);
  // Specialist portraits (Source: Hub profile photo) are marked, so Meet the Squad can show them as its yearbook.
  put(was[1], 'source', 'Hub profile photo'); run('warmPhotoBucket()');
  const lib2 = t.get({ action: 'photo-library' }).photos; assert.equal(lib2.find(p => p.id === was[1]).portrait, true);
  assert.deepEqual(lib2.filter(p => p.portrait).map(p => p.id), [was[1]]); assert.ok(!('portrait' in lib2.find(p => p.id === was[0])));
  // The Inner Squad (Dec 1): a Tot Squad team portrait (Source: Team portrait) is a yearbook portrait too.
  put(was[2], 'source', 'Team portrait'); run('warmPhotoBucket()');
  assert.equal(t.get({ action: 'photo-library' }).photos.find(p => p.id === was[2]).portrait, true); put(was[2], 'source', 'Squad Cup archive'); run('warmPhotoBucket()');
  // Signed out, portraits that share a "First L." get a few more letters of the last name; nothing else changes.
  [[was[1], 'Sarah Gardner'], [was[2], 'Sarah De La Garza'], [was[0], 'Kesha Jones']].forEach(([id, n]) => { put(id, 'source', 'Hub profile photo'); put(id, 'uploader', n); });
  put(was[3], 'uploader', 'Sarah Gale'); run('warmPhotoBucket()');
  const pubBy = id => t.get({ action: 'photo-library' }).photos.find(p => p.id === id).by;
  assert.deepEqual([1, 2, 0, 3].map(i => pubBy(was[i])), ['Sarah Gard.', 'Sarah Garz.', 'Kesha J.', 'Sarah G.']); // the photo Sarah Gale shared keeps "Sarah G."
  assert.ok(!JSON.stringify(t.get({ action: 'photo-library' })).match(/Gardner|Garza|Jones|Gale/)); // never a whole last name
  assert.deepEqual([1, 2, 0].map(i => t.get({ action: 'photo-library', key: lora }).photos.find(p => p.id === was[i]).by), ['Sarah Gardner', 'Sarah De La Garza', 'Kesha Jones']); // members: full names
  assert.deepEqual(run(`[portraitShortNames([{ portrait: true, by: 'Amy McDonagh' }, { portrait: true, by: 'Amy Miner-Fletcher' }, { portrait: true, by: 'Amy Mitchell-Walsh' }, { portrait: true, by: 'Jo Lee' }, { portrait: true, by: 'Jo Lee' }])]`)[0], { 'Amy McDonagh': 'Amy McD.', 'Amy Miner-Fletcher': 'Amy Min.', 'Amy Mitchell-Walsh': 'Amy Mit.' }); // same full name twice: both stay "Jo L."
  // Submissions still can't pick Uncategorized: the five categories only.
  assert.match(t.post({ ...sub, category: 'uncategorized' }).error, /category/);
  assert.deepEqual(d.log.writes, []); // nothing in this whole flow changed a Drive file
  // The rest of the Creators Club is untouched: B-roll uploads still go to their own review folder.
  t.ctx.UrlFetchApp = { fetch: (url, opts) => { t.g.made.push(JSON.parse(opts.payload).parents[0]); return { getHeaders: () => ({ Location: 'https://upload.example/x' }), getResponseCode: () => 200 }; } };
  assert.equal(t.post({ action: 'broll-start', name: 'Pat', fileName: 'x.mov', type: 'video/mp4', size: 10, agreed: true }).ok, true); assert.match(t.g.made.at(-1), /B-roll to review\/Pat$/);
}
console.log('PASS: Photo Bucket: one folder, sheet-controlled, open to the Squad, safe re-imports, private previews, submissions, archive launch');

// Contributors (Dec 2, 2026): who a B-roll upload is from. Signed in = the account, always. Signed out = the typed name,
// matched to the roster only when the match is clear. Folders are reused across capitals and spacing, never merged.
{
  const t = boot(), shared = 'shared-test-pass', sent = [];
  t.ctx.UrlFetchApp = { fetch: (url, opts) => { const p = JSON.parse(opts.payload); sent.push(p); t.g.made.push(p.parents[0]); return { getHeaders: () => ({ Location: 'https://upload.example/x' }), getResponseCode: () => 200 }; } };
  t.post({ action: 'admin-seed', ...coord, members: [{ name: 'Kristin Jessop' }, { name: 'Victoria Marlow' }, { name: 'Summer Rowell' }, { name: 'Sarah Stanhope' }, { name: 'Sarah Lee' }, { name: 'Atiba' }] });
  const victoria = t.post({ action: 'account-setup', agreed: true, key: shared, name: 'Victoria Marlow', password: 'tulip-stroller-4' }); assert.equal(victoria.ok, true);
  const send = (body, who) => { const r = t.post({ type: 'video/mp4', size: 10, fileName: 'clip.mov', ...body, ...(who ? { key: who } : {}) }); assert.equal(r.ok, true, JSON.stringify(r)); const p = sent.at(-1); return { folder: t.g.made.at(-1).split('/').pop(), desc: p.description, props: p.appProperties }; };
  const out = n => send({ action: 'broll-start', agreed: true, name: n });
  // Signed out: a clear roster match uses the roster's spelling; the file says what was typed.
  let u = out('  kristin   JESSOP '); assert.equal(u.folder, 'Kristin Jessop'); assert.match(u.desc, /^B-roll from Kristin Jessop \(typed as “kristin JESSOP”\)/);
  assert.deepEqual({ ...u.props }, { contributor: 'Kristin Jessop', contributorId: '', attribution: 'self-reported' });
  u = out('Summer'); assert.equal(u.folder, 'Summer Rowell'); // the only Summer on the roster
  u = out('Sarah'); assert.equal(u.folder, 'Sarah'); // two Sarahs: no guess
  u = out('atiba'); assert.equal(u.folder, 'Atiba'); // a first-name roster entry
  u = out('Victoria Marlow'); assert.equal(u.props.contributorId, victoria.key.split('.')[1]); // a match with an account carries its ID
  // Someone not on the roster keeps their name, and a different spelling reuses their folder instead of making a new one.
  const before = t.g.made.length; u = out('Pat Quinn'); assert.equal(u.folder, 'Pat Quinn');
  u = out('pat  quinn'); assert.equal(u.folder, 'Pat Quinn'); assert.equal(t.g.made.slice(before).filter(x => /Pat Quinn$/i.test(x)).length, 3); // created once (+2 uploads), not twice
  // An existing folder keeps its own name (nothing is renamed or merged).
  const review = t.ctx.brollReviewFolder(); review.createFolder('kristin jessop (old)'); review.createFolder('summer rowell');
  assert.equal(out('Summer Rowell').folder, 'Summer Rowell'); // exact folder wins over the loose one
  const fresh = boot(); fresh.ctx.UrlFetchApp = t.ctx.UrlFetchApp; fresh.ctx.brollReviewFolder().createFolder('victoria marlow');
  fresh.post({ action: 'admin-seed', ...coord, members: [{ name: 'Victoria Marlow' }] });
  assert.equal(fresh.post({ action: 'broll-start', agreed: true, name: 'Victoria Marlow', type: 'video/mp4', size: 10, fileName: 'c.mov' }).ok, true);
  assert.equal(t.g.made.at(-1), fresh.ctx.brollReviewFolder().getId() + '/victoria marlow'); // reused as it is
  // Signed in: always the account, whatever name the page sent.
  u = send({ action: 'start', dest: 'broll', name: 'Kristin Jessop' }, victoria.key);
  assert.equal(u.folder, 'Victoria Marlow'); assert.deepEqual({ ...u.props }, { contributor: 'Victoria Marlow', contributorId: victoria.key.split('.')[1], attribution: 'account' });
  // Signed in, sending someone else's clips: whose they are and who sent them stay separate, and it's still self-reported.
  u = send({ action: 'broll-start', agreed: true, name: 'dana cruz', onBehalf: true }, victoria.key);
  assert.equal(u.folder, 'dana cruz'); // their folder, not the sender's
  assert.match(u.desc, /^B-roll from dana cruz\. Sent by Victoria Marlow for dana cruz \(self-reported\) \(sent from the B-roll library page, not yet reviewed\)$/);
  assert.deepEqual({ ...u.props }, { contributor: 'dana cruz', contributorId: '', attribution: 'self-reported', sentBy: 'Victoria Marlow' });
  u = send({ action: 'broll-start', agreed: true, name: 'Summer', onBehalf: true }, victoria.key); assert.equal(u.folder, 'Summer Rowell'); assert.match(u.desc, /Sent by Victoria Marlow for Summer Rowell \(self-reported\)/);
  assert.equal(t.post({ action: 'broll-start', name: 'Dana Cruz', onBehalf: true, type: 'video/mp4', size: 10, fileName: 'x.mov', key: victoria.key }).ok, false); // still needs the permission box
  u = send({ action: 'broll-start', agreed: true, name: 'Dana Cruz', onBehalf: true }); assert.equal(u.props.sentBy, undefined); assert.doesNotMatch(u.desc, /Sent by/); // no sign-in: nobody to name
  u = send({ action: 'broll-start', agreed: true, name: 'Dana Cruz', onBehalf: true }, 'acct.fakefakefake.notarealsecretnotarealsecret'); assert.equal(u.props.sentBy, undefined); // a made-up key names nobody
  // A coordinator uploads for someone: their pick is matched to the roster too.
  u = send({ action: 'start', dest: 'broll', name: 'summer rowell' }, key); assert.equal(u.folder, 'Summer Rowell'); assert.equal(u.props.attribution, 'coordinator');
  u = send({ action: 'start', dest: 'broll', name: 'New Person' }, key); assert.equal(u.folder, 'New Person');
}
console.log('PASS: Contributors: signed-in uploads are the account, typed names match the roster when clear, folders reused, nothing merged');

// Contributor media organization (Dec 6, 2026): casting uploads file the same way as B-roll and collaboration uploads.
// One folder per person per call, named with the canonical full name; confirmed variations (CONTRIBUTOR_ALIASES, a
// script property) resolve to it; folder lookup is locked; the file carries who it's from; public credits are short.
{
  const aliases = JSON.stringify({ 'Aly Gilmont': 'Alyson Gilmont', 'Taylor V.': 'Taylor Vanbrook', 'Kristin DITL': 'Kristin Jessop' });
  const t = boot({ MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123', CONTRIBUTOR_ALIASES: aliases }), shared = 'shared-test-pass', sent = [], locks = [];
  t.ctx.UrlFetchApp = { fetch: (url, opts) => { const p = JSON.parse(opts.payload); sent.push(p); t.g.made.push(p.parents[0]); return { getHeaders: () => ({ Location: 'https://upload.example/x' }), getResponseCode: () => 200 }; } };
  t.post({ action: 'admin-seed', ...coord, members: [{ name: 'Kristin Jessop' }, { name: 'Aly Gilmont' }, { name: 'Sarah Stanhope' }, { name: 'Sarah Lee' }, { name: 'Lindsay Bellamy' }] });
  const aly = t.post({ action: 'account-setup', agreed: true, key: shared, name: 'Aly Gilmont', password: 'rocking-chair-7' }); assert.equal(aly.ok, true);
  const kristin = t.post({ action: 'account-setup', agreed: true, key: shared, name: 'Kristin Jessop', password: 'sun-toy-catch-3' }); assert.equal(kristin.ok, true);
  const CALL = 'Tot Squad Round Up: Point & Answer', root = t.ctx.DriveApp.getFolderById('0ADqEscN50JTEUk9PVA');
  const kids = name => [...root.getFoldersByName(name).next().kids.keys()];
  const cast = (body, who) => { const r = t.post({ action: 'cast-start', project: CALL, agreed: true, type: 'video/mp4', size: 10, fileName: 'clip.mov', ...body, ...(who ? { key: who } : {}) }); assert.equal(r.ok, true, JSON.stringify(r)); const p = sent.at(-1); return { folder: t.g.made.at(-1).split('/').pop(), desc: p.description, props: p.appProperties }; };
  // Signed in: always the verified account, whatever name the page sent, with its account ID.
  let u = cast({ name: 'Somebody Else' }, kristin.key);
  assert.equal(u.folder, 'Kristin Jessop'); assert.deepEqual({ ...u.props }, { contributor: 'Kristin Jessop', contributorId: kristin.key.split('.')[1], attribution: 'account' });
  assert.equal(u.desc, 'Sent by Kristin Jessop for ' + CALL + ' (casting call)');
  // A roster name that differs from the confirmed full name resolves to the canonical folder; the account and its ID don't change.
  u = cast({ name: 'Aly Gilmont' }, aly.key);
  assert.equal(u.folder, 'Alyson Gilmont'); assert.deepEqual({ ...u.props }, { contributor: 'Alyson Gilmont', contributorId: aly.key.split('.')[1], attribution: 'account' });
  assert.equal(t.post({ action: 'account-me', key: aly.key }).name, 'Aly Gilmont'); // the account is untouched
  // Signed out: the typed name, matched to the roster only when clear, and self-reported.
  u = cast({ name: '  kristin   JESSOP ', contact: '@kj' }); assert.equal(u.folder, 'Kristin Jessop');
  assert.deepEqual({ ...u.props }, { contributor: 'Kristin Jessop', contributorId: kristin.key.split('.')[1], attribution: 'self-reported' });
  assert.equal(u.desc, 'Sent by Kristin Jessop for ' + CALL + ' (casting call). Reach them at: \'@kj'); // the existing description, kept (text() guards a leading @)
  u = cast({ name: 'aly' }); assert.equal(u.folder, 'Alyson Gilmont'); // the only Aly on the roster, then her confirmed name
  u = cast({ name: 'Taylor V.' }); assert.equal(u.folder, 'Taylor Vanbrook'); assert.equal(u.props.contributor, 'Taylor Vanbrook'); // a confirmed variation
  u = cast({ name: 'Sarah' }); assert.equal(u.folder, 'Sarah'); // two Sarahs on the roster: no guess
  u = cast({ name: 'Aly Gill' }); assert.equal(u.folder, 'Aly Gill'); // similar is not the same: never combined
  u = cast({ name: 'Alyson Gilmontez' }); assert.equal(u.folder, 'Alyson Gilmontez');
  // A coordinator sending for someone: matched the same way, marked as the coordinator's.
  u = cast({ name: 'lindsay bellamy' }, 'Coord-123'); assert.equal(u.folder, 'Lindsay Bellamy'); assert.equal(u.props.attribution, 'coordinator');
  // Every later submission, and every file of a multi-file send, reuses the person's one folder.
  const before = kids(CALL).length;
  for (let i = 0; i < 3; i++) cast({ name: 'Kristin Jessop', fileName: 'take-' + i + '.mov' });
  cast({ name: 'KRISTIN jessop' }, kristin.key); cast({ name: 'Kristin DITL' });
  assert.equal(kids(CALL).length, before); assert.equal(kids(CALL).filter(n => /kristin/i.test(n)).length, 1);
  assert.deepEqual(kids(CALL).sort(), ['Aly Gill', 'Alyson Gilmont', 'Alyson Gilmontez', 'Kristin Jessop', 'Lindsay Bellamy', 'Sarah', 'Taylor Vanbrook']);
  // Dec 8, 2026: signed-out name pickers show first name and last initial; it maps back to the one roster member it fits.
  u = cast({ name: 'Kristin J.' }); assert.equal(u.folder, 'Kristin Jessop'); assert.equal(u.props.contributorId, kristin.key.split('.')[1]);
  assert.equal(cast({ name: 'sarah s.' }).folder, 'Sarah Stanhope'); assert.equal(cast({ name: 'Sarah L' }).folder, 'Sarah Lee'); // two Sarahs, different initials
  assert.equal(cast({ name: 'Aly G.' }).folder, 'Alyson Gilmont'); // then the confirmed name, as for "aly"
  assert.equal(cast({ name: 'Kristin Q.' }).folder, 'Kristin Q.'); // no roster member fits: stays as typed
  // An existing folder whose name differs only by capitals or spacing is reused as it is, not renamed or doubled.
  const vibes = 'Let me pick your stroller based solely on vibes.';
  assert.equal(t.post({ action: 'call-save', key: kristin.key, call: { title: vibes, description: 'Pick a stroller.', instructions: 'Send photos or videos.', deadline: new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10), audience: 'network', media: 'both' } }).ok, true);
  root.createFolder(vibes).createFolder('sarah  stanhope');
  const pics = ['a.jpg', 'b.heic', 'c.png'].map(f => cast({ name: 'Sarah Stanhope', project: vibes, type: f.endsWith('heic') ? 'image/heic' : 'image/' + (f.endsWith('png') ? 'png' : 'jpeg'), fileName: f }, 'Coord-123'));
  pics.push(cast({ name: 'Sarah Stanhope', project: vibes, fileName: 'd.mov', type: 'video/quicktime' }, 'Coord-123')); // mixed media: same folder (a Creators Club call: a coordinator sends)
  assert.ok(pics.every(x => x.folder === 'sarah  stanhope'), JSON.stringify(pics.map(x => x.folder))); assert.deepEqual(kids(vibes), ['sarah  stanhope']);
  // Simultaneous sends: the find-or-make step runs under the script lock and always lets go, even when Drive fails.
  t.ctx.LockService = { getScriptLock: () => ({ waitLock: ms => locks.push('wait ' + ms), releaseLock: () => locks.push('release') }) };
  cast({ name: 'Pat Quinn' }); assert.deepEqual(locks, ['wait 15000', 'release']);
  const realRoot = t.ctx.DriveApp.getFolderById; t.ctx.DriveApp.getFolderById = () => { throw new Error('Drive is down'); };
  assert.equal(t.post({ action: 'cast-start', project: CALL, agreed: true, type: 'video/mp4', size: 10, fileName: 'x.mov', name: 'Pat Quinn' }).ok, false);
  assert.deepEqual(locks.slice(-2), ['wait 15000', 'release']); t.ctx.DriveApp.getFolderById = realRoot;
  // The same rules for B-roll (review folder) and collaboration uploads; the Photo Bucket keeps its own credits.
  assert.equal(t.post({ action: 'broll-start', agreed: true, name: 'Taylor V.', type: 'video/mp4', size: 10, fileName: 'b.mov' }).ok, true); assert.equal(t.g.made.at(-1).split('/').pop(), 'Taylor Vanbrook');
  assert.equal(t.post({ action: 'start', dest: 'broll', key: aly.key, name: 'x', type: 'video/mp4', size: 10, fileName: 'b.mov' }).ok, true); assert.equal(t.g.made.at(-1).split('/').pop(), 'Alyson Gilmont');
  assert.equal(t.post({ action: 'start', dest: 'collab', project: 'Day in the Life', key: aly.key, name: 'x', type: 'image/jpeg', size: 10, fileName: 'p.jpg' }).ok, true); assert.match(t.g.made.at(-1), /\/Day in the Life\/Alyson Gilmont$/);
  assert.equal(sent.at(-1).appProperties.contributor, 'Alyson Gilmont');
  // Bad alias settings are ignored, never fatal.
  const t2 = boot({ MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123', CONTRIBUTOR_ALIASES: '{not json' });
  t2.ctx.UrlFetchApp = t.ctx.UrlFetchApp;
  assert.equal(t2.post({ action: 'cast-start', project: CALL, agreed: true, type: 'video/mp4', size: 10, fileName: 'c.mov', name: 'Taylor V.' }).ok, true); assert.equal(t2.g.made.at(-1).split('/').pop(), 'Taylor V.');
  // The upload limits and checks still apply first.
  assert.equal(t2.post({ action: 'cast-start', project: CALL, agreed: true, type: 'image/jpeg', size: 10, fileName: 'c.jpg', name: 'Pat' }).ok, false);
  assert.equal(t2.post({ action: 'cast-start', project: CALL, agreed: false, type: 'video/mp4', size: 10, fileName: 'c.mov', name: 'Pat' }).ok, false);
}
console.log('PASS: Contributor folders: casting matches B-roll, verified accounts, confirmed variations, one folder per person, locked lookup');

// Public contributor credits (Dec 6, 2026): signed out, B-roll folders show first name and last initial, from the backend
// itself; signed-in creators see the full canonical name; an answer saved before the change is never served.
{
  const LIB_OLD = '1Nl5OGfhaRJ1ltRYNNrJGiAFTia-lnYHS', LIB = '1Q6fuKOaiTbkB2vTT7koOgHbDQcNTSx5c', F = 'application/vnd.google-apps.folder';
  const t = boot({ MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123', ['C_' + LIB_OLD]: LIB });
  const names = ['Alyson Gilmont', 'Tré Mossley', 'Hannah Pemberton', 'Vi Paxley', 'Sarah Stanhope', 'Atiba'];
  const drive = new Map([[LIB, names.map((n, i) => ({ id: 'folder' + i + 'xxxxxxxxxx', name: n, mimeType: F }))]].concat(names.map((n, i) => ['folder' + i + 'xxxxxxxxxx', [{ id: 'clip' + i, name: 'Clip ' + i + '.mov', mimeType: 'video/quicktime', thumbnailLink: 'https://lh3.googleusercontent.com/c' + i + '=s220' }]])));
  t.ctx.UrlFetchApp = { fetch: url => { const q = new URL(url).searchParams.get('q'), parents = [...q.matchAll(/'([^']+)' in parents/g)].map(m => m[1]);
    const items = parents.flatMap(p => (drive.get(p) || []).map(f => ({ ...f, parents: [p] }))).filter(f => /mimeType = 'application\/vnd.google-apps.folder'/.test(q) ? f.mimeType === F : true);
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ files: items }) }; } };
  t.g.cache.set('broll-library-public-v2', JSON.stringify({ ok: true, public: true, folders: [{ name: 'Hannah Pemberton', count: 1, clips: [] }] })); // saved before the change
  const pub = t.get({ action: 'broll-library' });
  assert.deepEqual(pub.folders.map(f => f.name), ['Alyson G.', 'Tré M.', 'Hannah P.', 'Vi P.', 'Sarah S.', 'Atiba']);
  const text = JSON.stringify(pub); for (const leak of ['Gilmont', 'Mossley', 'Pemberton', 'Paxley', 'Stanhope', 'drive.google.com', 'folder0']) assert.ok(!text.includes(leak), leak);
  assert.equal(JSON.stringify(t.get({ action: 'broll-library' })), text); // the saved public answer is the short one too
  t.post({ action: 'admin-seed', ...coord, members: [{ name: 'Sarah Stanhope' }] });
  const sk = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name: 'Sarah Stanhope', password: 'stroller-fold-9' }).key;
  assert.deepEqual(t.get({ action: 'broll-library', key: sk }).folders.map(f => f.name), names); // signed in: full canonical names
}
console.log('PASS: Public contributor credits: first name and last initial signed out, from the backend and its cache; full names signed in');

// Photo Bucket contributors (Dec 2, 2026): the same as B-roll. Signed in = the account; a coordinator's pick or a typed
// name is matched to the roster when clear; someone else's photos sent while signed in are self-reported and say who sent
// them. Every submission is Pending, whoever sent it.
{
  const t = boot(), d = photoDrive(t), coordK = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Taylor' };
  const run = s => { const v = vm.runInContext(s, t.ctx); return v === undefined ? v : JSON.parse(JSON.stringify(v)); };
  t.post({ action: 'admin-seed', ...coordK, members: [{ name: 'Kristin Jessop' }, { name: 'Victoria Marlow' }, { name: 'Summer Rowell' }, { name: 'Sarah Stanhope' }, { name: 'Sarah Lee' }] });
  const vic = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name: 'Victoria Marlow', password: 'tulip-stroller-4' }); assert.equal(vic.ok, true);
  t.g.DriveApp.getFolderById(run('ROOTS.collab')).createFolder('Photo Bucket'); run('setupPhotoBucket()');
  const rows = () => run('photoRows()');
  const send = (body, key) => {
    const r = t.post({ action: 'photo-start', agreed: true, consent: true, category: 'behind-the-scenes', caption: '', fileName: 'IMG.jpg', type: 'image/jpeg', size: 2e6, ...body, ...(key ? { key } : {}) });
    assert.equal(r.ok, true, JSON.stringify(r)); const up = d.log.uploads.at(-1), pid = up.description.match(/submission (pb-[a-f0-9]{12})/)[1], row = rows().find(x => x.photoId === pid);
    assert.equal(row.gallery, 'Pending'); return { row, up };
  };
  const vid = vic.key.split('.')[1];
  // Signed in: credited to the account, whatever name the page sent.
  let s = send({ name: 'Kristin Jessop' }, vic.key);
  assert.equal(s.row.uploader, 'Victoria Marlow'); assert.match(s.row.rights, /^Confirmed by Victoria Marlow \(signed in\) on /);
  assert.deepEqual({ ...s.up.appProperties }, { contributor: 'Victoria Marlow', contributorId: vid, attribution: 'account' });
  // Signed in, sending someone else's: the typed name (matched to the roster), self-reported, and who sent it.
  s = send({ name: 'summer', onBehalf: true }, vic.key);
  assert.equal(s.row.uploader, 'Summer Rowell'); assert.match(s.row.rights, /^Sent by Victoria Marlow for Summer Rowell \(self-reported, Victoria Marlow confirmed\) on /);
  assert.match(s.up.description, /from Summer Rowell, sent by Victoria Marlow\. Private until reviewed\./);
  assert.deepEqual({ ...s.up.appProperties }, { contributor: 'Summer Rowell', contributorId: '', attribution: 'self-reported', sentBy: 'Victoria Marlow' });
  s = send({ name: 'Dana Cruz', onBehalf: true }, vic.key); assert.equal(s.row.uploader, 'Dana Cruz'); // not on the roster: as typed
  // A coordinator: their pick, matched to the roster.
  s = send({ name: 'victoria  marlow' }, 'Coord-123');
  assert.equal(s.row.uploader, 'Victoria Marlow'); assert.match(s.row.rights, /^Sent by a coordinator for Victoria Marlow \(coordinator confirmed\) on /);
  assert.deepEqual({ ...s.up.appProperties }, { contributor: 'Victoria Marlow', contributorId: vid, attribution: 'coordinator' });
  // Signed out: the typed name, self-reported, matched only when clear.
  s = send({ name: 'kristin jessop' }); assert.equal(s.row.uploader, 'Kristin Jessop'); assert.match(s.row.rights, /^Confirmed by Kristin Jessop \(self-reported\) on /);
  assert.equal(s.up.appProperties.attribution, 'self-reported');
  s = send({ name: 'Sarah' }); assert.equal(s.row.uploader, 'Sarah'); // two Sarahs on the roster: no guess
  s = send({ name: 'Victoria M.' }); assert.equal(s.row.uploader, 'Victoria Marlow'); // Dec 8, 2026: the short name signed-out pickers show
  s = send({ name: 'Victoria Marlow', onBehalf: true }); assert.equal(s.up.appProperties.sentBy, undefined); // onBehalf without a sign-in proves nothing
  assert.ok(!rows().some(r => /^pb-/.test(r.photoId) && r.gallery !== 'Pending')); // nobody skips review
}
console.log('PASS: Photo Bucket contributors: signed-in account, roster for coordinators, self-reported on someone’s behalf, always Pending');

// Private projects (Dec 5, 2026): the server decides who sees a private project on every read and write. Simulated
// accounts only (fake Google); nothing here touches production.
{
  const t = boot({ MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123', PRIVATE_PROJECTS: 'on' }), coord = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  t.post({ action: 'admin-seed', ...coord, members: [{ name: 'Kristin Jessop' }, { name: 'Lora Park' }, { name: 'Ana Lopez' }, { name: 'Dee Alum' }, { name: 'Ned Noacct' }] });
  const acct = (name, password) => { const r = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name, password }); assert.equal(r.ok, true, JSON.stringify(r)); return r.key; };
  const kris = acct('Kristin Jessop', 'kris-pass-1'), lora = acct('Lora Park', 'lora-pass-1'), ana = acct('Ana Lopez', 'ana-pass-1');
  const ids = k => t.get({ action: 'ideas', private: '1', key: k }).ideas.map(i => i.id);
  const save = (key, idea, extra) => t.post({ action: 'idea-save', key, idea, ...(extra || {}) });
  const team = (key, body) => t.post({ key, ...body });
  // A shared idea (unchanged behaviour) and a private one.
  const shared = save(kris, { title: 'Stroller fold race', series: '', summary: 'Who folds fastest?' }).idea; assert.equal(shared.visibility, undefined);
  // 1. Create private: the owner is the signed-in account, never a typed name; team and stage are the server's.
  let r = save(kris, { title: 'Secret car seat swap', summary: 'Private pitch', visibility: 'private', requestId: 'rq1', lead: 'Lora Park', team: { owner: { id: 'x', name: 'Lora' } }, stage: 'published' }, { name: 'Lora Park' });
  assert.equal(r.ok, true); const p = r.idea; assert.equal(p.visibility, 'private'); assert.equal(p.role, 'owner'); assert.equal(p.stage, 'idea'); assert.equal(p.lead, '');
  assert.equal(p.team.owner.name, 'Kristin Jessop'); assert.deepEqual(p.team.members, []);
  // 2. A double tap or retry never makes two.
  r = save(kris, { title: 'Secret car seat swap', visibility: 'private', requestId: 'rq1' }); assert.equal(r.duplicate, true); assert.equal(r.idea.id, p.id);
  assert.equal(t.get({ action: 'ideas', private: '1', key: kris }).ideas.filter(i => i.visibility === 'private').length, 1);
  // 3. Other members and the shared password see nothing: not in the list, counts, discussion, activity.
  assert.ok(!ids(lora).includes(p.id)); assert.ok(ids(lora).includes(shared.id)); assert.equal(t.get({ action: 'ideas', private: '1', key: 'shared-test-pass' }).locked, true); // the shared password never reaches ideas
  assert.ok(ids(kris).includes(p.id)); assert.ok(ids('Coord-123').includes(p.id)); // coordinators keep oversight
  assert.ok(!JSON.stringify(t.get({ action: 'activity', key: kris })).includes('Secret car seat')); // private work stays out of the shared feed
  r = t.post({ action: 'discussion-add', key: kris, ideaId: p.id, body: 'Private note about the swap' }); assert.equal(r.ok, true, JSON.stringify(r));
  const cid = r.comment.id;
  assert.ok(!JSON.stringify(t.get({ action: 'activity', key: kris })).includes('Secret car seat'));
  for (const body of [{ action: 'discussion-list', ideaId: p.id }, { action: 'discussion-add', ideaId: p.id, body: 'hi' }, { action: 'discussion-edit', id: cid, body: 'changed' }]) {
    r = t.post({ key: lora, ...body }); assert.equal(r.ok, false, body.action); assert.doesNotMatch(JSON.stringify(r), /Secret|Private note/);
  }
  assert.equal(t.get({ action: 'ideas', private: '1', key: lora }).counts[p.id], undefined);
  // An older cached page (no private=1) never receives a private project, even its owner's or a coordinator's,
  // and gets exactly the old reply: no invites, no invitable list, no team on shared ideas.
  for (const k of [kris, 'Coord-123']) { const old = t.get({ action: 'ideas', key: k }); assert.ok(!old.ideas.some(i => i.visibility === 'private')); assert.deepEqual(Object.keys(old).sort(), ['counts', 'ideas', 'ok']); assert.equal(old.counts[p.id], undefined); }
  // A direct request with a known ID still gets nothing for a non-member, by every route.
  for (const body of [{ action: 'discussion-list', ideaId: p.id }, { action: 'team-change', id: p.id, op: 'leave' }, { action: 'team-answer', id: p.id, invite: 'x', answer: 'accept' }]) assert.match(t.post({ key: lora, ...body }).error, /wasn’t found/, body.action);
  // 4. Non-members can't save, delete or lead it, and are told nothing about it.
  for (const body of [{ action: 'idea-save', idea: { id: p.id, title: 'Hijack' } }, { action: 'idea-delete', id: p.id }, { action: 'idea-lead', id: p.id }]) {
    r = t.post({ key: lora, ...body }); assert.equal(r.ok, false, body.action); assert.match(r.error, /wasn’t found/);
  }
  // 5. idea-save never changes team or visibility, even for the owner.
  r = save(kris, { id: p.id, title: 'Secret car seat swap', visibility: 'shared', team: { owner: { id: 'zz', name: 'Ana' }, members: [{ id: 'zz', name: 'Ana' }] } });
  assert.equal(r.ok, true); assert.equal(r.idea.visibility, 'private'); assert.equal(r.idea.team.owner.name, 'Kristin Jessop'); assert.equal(r.idea.team.members.length, 0);
  // Making a shared idea private via idea-save doesn't work either.
  r = save(kris, { id: shared.id, title: 'Stroller fold race', visibility: 'private' }); assert.equal(r.idea.visibility, undefined); assert.ok(ids(lora).includes(shared.id));
  // 6. Invitations: eligible accounts only; never yourself, twice, or Alumni / no account.
  r = team(kris, { action: 'team-invite', id: p.id, to: ['Kristin Jessop'] }); assert.equal(r.ok, false); assert.match(r.error, /owner/);
  r = team(kris, { action: 'team-invite', id: p.id, to: ['Ned Noacct'] }); assert.equal(r.ok, false); assert.match(r.error, /account/);
  r = team(kris, { action: 'team-invite', id: p.id, to: ['Somebody Else'] }); assert.equal(r.ok, false);
  r = team(lora, { action: 'team-invite', id: p.id, to: ['Ana Lopez'] }); assert.equal(r.ok, false); assert.match(r.error, /wasn’t found/); // a non-member can't
  r = team(kris, { action: 'team-invite', id: p.id, to: ['Lora Park'], note: 'Want to film this with me?', requestId: 'iv1' }); assert.equal(r.ok, true, JSON.stringify(r)); assert.deepEqual(r.invited, ['Lora Park']);
  assert.equal(team(kris, { action: 'team-invite', id: p.id, to: ['Lora Park'], requestId: 'iv1' }).duplicate, true); // a retry adds nothing
  r = team(kris, { action: 'team-invite', id: p.id, to: ['lora park'] }); assert.equal(r.ok, false); assert.match(r.error, /already has an invitation/);
  assert.equal(r = t.get({ action: 'ideas', private: '1', key: kris }).ideas.find(i => i.id === p.id).team.invites.length, 1);
  // The invite list: members with an account, by account ID and roster name only; never yourself, Alumni-free, nothing else.
  const pool = t.get({ action: 'ideas', private: '1', key: kris }).invitable; assert.deepEqual(pool.map(m => m.name).sort(), ['Ana Lopez', 'Lora Park']);
  assert.deepEqual(Object.keys(pool[0]).sort(), ['id', 'name']); assert.equal(t.get({ action: 'ideas', private: '1', key: 'Coord-123' }).invitable.length, 0);
  // 7. The invitee sees only what they need to decide: no project in the list, no discussion, a short summary.
  let L = t.get({ action: 'ideas', private: '1', key: lora }); assert.ok(!L.ideas.some(i => i.id === p.id)); assert.equal(L.invites.length, 1);
  const inv = L.invites[0]; assert.equal(inv.title, 'Secret car seat swap'); assert.equal(inv.from, 'Kristin Jessop'); assert.equal(inv.note, 'Want to film this with me?');
  assert.deepEqual(Object.keys(inv).sort(), ['basedOn', 'from', 'id', 'ideaId', 'note', 'owner', 'pitch', 'sent', 'series', 'stage', 'title']);
  assert.equal(t.post({ action: 'discussion-list', key: lora, ideaId: p.id }).ok, false);
  assert.equal(t.get({ action: 'ideas', private: '1', key: ana }).invites.length, 0); // nobody else sees it
  assert.equal(team(ana, { action: 'team-answer', id: p.id, invite: inv.id, answer: 'accept' }).ok, false); // only the invitee answers
  // 8. Accept (twice changes nothing): now a collaborator, with the discussion.
  r = team(lora, { action: 'team-answer', id: p.id, invite: inv.id, answer: 'accept' }); assert.equal(r.ok, true); assert.equal(r.idea.role, 'collaborator');
  assert.equal(team(lora, { action: 'team-answer', id: p.id, invite: inv.id, answer: 'accept' }).already, 'accepted');
  assert.equal(t.get({ action: 'ideas', private: '1', key: kris }).ideas.find(i => i.id === p.id).team.members.length, 1);
  assert.ok(ids(lora).includes(p.id)); assert.equal(t.post({ action: 'discussion-list', key: lora, ideaId: p.id }).ok, true);
  assert.deepEqual(t.get({ action: 'ideas', private: '1', key: lora }).ideas.find(i => i.id === p.id).team.invites, []); // pending invites: managers only
  r = team(kris, { action: 'team-invite', id: p.id, to: ['Lora Park'] }); assert.match(r.error, /already on the team/);
  // 9. Collaborators can't change details, invite, manage, delete, lead or change visibility.
  assert.match(save(lora, { id: p.id, title: 'Renamed' }).error, /owner/);
  assert.match(team(lora, { action: 'team-invite', id: p.id, to: ['Ana Lopez'] }).error, /owner/);
  assert.match(team(lora, { action: 'team-change', id: p.id, op: 'remove', member: 'x' }).error, /owner/);
  assert.match(t.post({ action: 'idea-delete', key: lora, id: p.id }).error, /owner/);
  assert.equal(t.post({ action: 'idea-lead', key: lora, id: p.id }).ok, false);
  // 10. Decline and withdraw.
  team(kris, { action: 'team-invite', id: p.id, to: [pool.find(m => m.name === 'Ana Lopez').id] }); let A = t.get({ action: 'ideas', private: '1', key: ana }).invites[0];
  assert.equal(team(ana, { action: 'team-answer', id: p.id, invite: A.id, answer: 'decline' }).answered, 'declined'); assert.ok(!ids(ana).includes(p.id));
  team(kris, { action: 'team-invite', id: p.id, to: ['Ana Lopez'] }); A = t.get({ action: 'ideas', private: '1', key: ana }).invites[0];
  assert.equal(team(kris, { action: 'team-change', id: p.id, op: 'withdraw', invite: A.id }).ok, true);
  assert.equal(t.get({ action: 'ideas', private: '1', key: ana }).invites.length, 0); assert.match(team(ana, { action: 'team-answer', id: p.id, invite: A.id, answer: 'accept' }).error, /withdrawn/);
  // 11. Leave and remove: access ends at once, including your own old comments.
  const lid = t.post({ action: 'discussion-add', key: lora, ideaId: p.id, body: 'Lora idea' });
  assert.equal(team(lora, { action: 'team-change', id: p.id, op: 'leave' }).ok, true);
  assert.ok(!ids(lora).includes(p.id)); assert.equal(t.post({ action: 'discussion-list', key: lora, ideaId: p.id }).ok, false);
  assert.equal(lid.ok, true); const lcid = lid.comment.id;
  assert.equal(t.post({ action: 'discussion-edit', key: lora, id: lcid, body: 'edited after leaving' }).ok, false);
  team(kris, { action: 'team-invite', id: p.id, to: ['Lora Park'] }); const L2 = t.get({ action: 'ideas', private: '1', key: lora }).invites[0];
  team(lora, { action: 'team-answer', id: p.id, invite: L2.id, answer: 'accept' }); assert.ok(ids(lora).includes(p.id));
  const loraId = t.get({ action: 'ideas', private: '1', key: kris }).ideas.find(i => i.id === p.id).team.members[0].id;
  assert.equal(team(kris, { action: 'team-change', id: p.id, op: 'remove', member: loraId }).ok, true); assert.ok(!ids(lora).includes(p.id));
  assert.match(team(kris, { action: 'team-change', id: p.id, op: 'leave' }).error, /own this project/);
  // 12. A linked private project from a shared idea: the shared idea is untouched; attribution kept; the base must be shared.
  const before = JSON.stringify(t.get({ action: 'ideas', private: '1', key: lora }).ideas.find(i => i.id === shared.id));
  r = save(ana, { title: 'My take on the fold race', visibility: 'private', basedOn: shared.id, requestId: 'rq9' }); assert.equal(r.ok, true);
  assert.equal(r.idea.basedOn, shared.id); assert.equal(r.idea.origin.title, 'Stroller fold race'); assert.equal(r.idea.team.owner.name, 'Ana Lopez');
  assert.equal(JSON.stringify(t.get({ action: 'ideas', private: '1', key: lora }).ideas.find(i => i.id === shared.id)), before);
  assert.equal(save(ana, { title: 'Nested', visibility: 'private', basedOn: p.id }).ok, false); // can't build on someone's private project
  // 13. Casting calls never carry a private project's link to others.
  r = t.post({ action: 'call-save', key: kris, call: { title: 'Need a car seat swap', description: 'Film a swap', instructions: 'Send a clip', ideaId: p.id } }); assert.equal(r.ok, true, JSON.stringify(r));
  for (const k of [lora, kris]) assert.equal(t.get({ action: 'casting', key: k }).calls.find(x => x.title === 'Need a car seat swap').ideaId, ''); // the call's text stands on its own
  r = t.post({ action: 'call-save', key: kris, call: { title: 'Fold race cast', description: 'Fold', instructions: 'Send a clip', ideaId: shared.id } }); assert.equal(r.ok, true);
  assert.equal(t.get({ action: 'casting', key: lora }).calls.find(x => x.title === 'Fold race cast').ideaId, shared.id); // shared links unchanged
  assert.equal(t.get({ action: 'ideas', private: '1', key: kris }).ideas.find(i => i.id === p.id).stage, 'idea'); // a call doesn't move a private project
  // 14. Signed out, the shared password and wrong keys get nothing new; shared ideas keep their lead rules.
  assert.equal(t.get({ action: 'ideas', private: '1', key: 'nope' }).locked, true);
  assert.equal(t.post({ action: 'team-invite', key: 'shared-test-pass', id: p.id, to: ['Ana Lopez'] }).ok, false);
  assert.equal(t.post({ action: 'idea-lead', key: lora, id: shared.id }).ok, true); // self-service leading on shared ideas unchanged
  // Owner deletes: gone for the coordinator too.
  assert.equal(t.post({ action: 'idea-delete', key: kris, id: p.id }).ok, true); assert.ok(!ids('Coord-123').includes(p.id));
}
// The switch (PRIVATE_PROJECTS) and the 20-person limit.
{
  const props = { MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123' }, t = boot(props), coord = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  const names = Array.from({ length: 24 }, (_, n) => 'Member' + String.fromCharCode(65 + n) + ' Test');
  t.post({ action: 'admin-seed', ...coord, members: names.map(name => ({ name })) });
  const keys = names.map((name, n) => t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name, password: 'pass-word-' + n }).key);
  const [own, ...rest] = keys, sw = v => t.ctx.PropertiesService.getScriptProperties().setProperty('PRIVATE_PROJECTS', v);
  // Off (the default after deploy): no private project and no invitation, whatever a direct request says.
  let r = t.post({ action: 'idea-save', key: own, idea: { title: 'Too early', visibility: 'private', requestId: 'e1' } });
  assert.equal(r.ok, false); assert.match(r.error, /aren’t open yet/);
  assert.equal(t.get({ action: 'ideas', private: '1', key: own }).privateProjects, false);
  assert.ok(!t.get({ action: 'ideas', private: '1', key: 'Coord-123' }).ideas.some(i => i.title === 'Too early'));
  assert.equal(t.post({ action: 'idea-save', key: own, idea: { title: 'Shared still works' } }).ok, true);
  sw('on'); assert.equal(t.get({ action: 'ideas', private: '1', key: own }).privateProjects, true);
  const p = t.post({ action: 'idea-save', key: own, idea: { title: 'Big team', visibility: 'private', requestId: 'b1' } }).idea;
  const pool = t.get({ action: 'ideas', private: '1', key: own }).invitable, idOf = n => pool.find(m => m.name === names[n]).id;
  const invite = (from, to) => t.post({ action: 'team-invite', key: own, id: p.id, to: Array.from({ length: to - from }, (_, k) => idOf(from + k)) });
  // 20 people in all, the owner included: 19 places, and waiting invitations hold them.
  for (const [a, b] of [[1, 9], [9, 17]]) assert.equal(invite(a, b).ok, true);
  r = invite(17, 21); assert.equal(r.ok, false); assert.equal(r.left, 3); assert.match(r.error, /3 places left/);
  assert.equal(invite(17, 20).ok, true); // 19 waiting = full
  r = invite(20, 21); assert.equal(r.full, true); assert.match(r.error, /This project is full: 20 people, including you/);
  // Everyone accepts (one after another under the lock, as simultaneous requests are): never more than 20.
  for (let n = 1; n < 20; n++) { const k = keys[n], inv = t.get({ action: 'ideas', private: '1', key: k }).invites[0]; assert.equal(t.post({ action: 'team-answer', key: k, id: p.id, invite: inv.id, answer: 'accept' }).ok, true); }
  let team = t.get({ action: 'ideas', private: '1', key: own }).ideas.find(i => i.id === p.id).team; assert.equal(1 + team.members.length, 20);
  assert.equal(invite(20, 21).full, true);
  // Removing someone frees a place; a decline or withdrawal releases the place its invitation held.
  t.post({ action: 'team-change', key: own, id: p.id, op: 'remove', member: team.members[0].id });
  assert.equal(invite(20, 21).ok, true); assert.equal(invite(21, 22).full, true);
  const w = t.get({ action: 'ideas', private: '1', key: keys[20] }).invites[0];
  assert.equal(t.post({ action: 'team-answer', key: keys[20], id: p.id, invite: w.id, answer: 'decline' }).ok, true); assert.equal(invite(21, 22).ok, true);
  const w2 = t.get({ action: 'ideas', private: '1', key: own }).ideas.find(i => i.id === p.id).team.invites[0];
  assert.equal(t.post({ action: 'team-change', key: own, id: p.id, op: 'withdraw', invite: w2.id }).ok, true); assert.equal(invite(22, 23).ok, true);
  // Off again: no new projects or invitations, but the team keeps its project and can still answer and leave.
  sw('off'); assert.match(invite(23, 24).error, /aren’t open yet/);
  assert.ok(t.get({ action: 'ideas', private: '1', key: keys[5] }).ideas.some(i => i.id === p.id));
  const last = t.get({ action: 'ideas', private: '1', key: keys[22] }).invites[0]; assert.equal(t.post({ action: 'team-answer', key: keys[22], id: p.id, invite: last.id, answer: 'accept' }).ok, true);
  assert.equal(t.post({ action: 'team-change', key: keys[5], id: p.id, op: 'leave' }).ok, true);
}
console.log('PASS: Private projects: off until PRIVATE_PROJECTS=on, older pages get nothing private, 20 people including the owner');
console.log('PASS: Private projects: owner/collaborator/coordinator access on every read and write, invitations, leave and remove, linked projects, no private activity or links');

// Content history pages (Dec 8, 2026): your own logs only, newest first, a page at a time; read-only.
{
  const th = boot(), shared = 'shared-test-pass', tc = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  const a = th.post({ action: 'account-setup', agreed: true, key: shared, name: 'Mia Torres', password: 'history-pass-1' }).key;
  const b = th.post({ action: 'account-setup', agreed: true, key: shared, name: 'Noor Hale', password: 'history-pass-2' }).key;
  th.post({ action: 'admin-seed', ...tc, members: [{ name: 'Mia Torres' }, { name: 'Noor Hale' }] });
  for (let i = 0; i < 72; i++) assert.equal(th.post({ action: 'club-submit', key: a, name: 'Noor Hale', kind: i % 3 ? 'post' : 'story', url: 'https://www.instagram.com/p/m' + i + '/', note: 'private note ' + i, date: day(-(i % 40)) }).ok, true);
  for (let i = 0; i < 3; i++) th.post({ action: 'club-submit', key: b, kind: 'post', url: 'https://www.instagram.com/p/n' + i + '/' });
  const snap = () => JSON.stringify([...th.g.books.values()].map(bk => bk.sheets.map(sh => [sh.name, sh.rows]))), before = snap();
  assert.ok(before.includes('private note 71')); // the snapshot really covers the Submissions tab
  // The dashboard still gets the newest 30; history pages go further back.
  assert.equal(th.get({ action: 'club', key: a }).submissions.length, 30);
  let h = th.get({ action: 'club-history', key: a, name: 'Noor Hale' }); // the name sent is ignored
  assert.equal(h.ok, true); assert.equal(h.total, 72); assert.equal(h.submissions.length, 30); assert.equal(h.next, 30);
  assert.equal(h.submissions[0].url, 'https://www.instagram.com/p/m71/'); // newest first, like the dashboard
  assert.ok(h.submissions.every(s => /\/p\/m\d+\/$/.test(s.url))); // only Mia's (the "Noor Hale" sent above was ignored too)
  for (const s of h.submissions) { assert.equal(s.note, undefined); assert.equal(s.reviewedBy, undefined); assert.equal(s.name, undefined); }
  assert.deepEqual(Object.keys(h.submissions[0]).sort(), ['briefId', 'briefTitle', 'date', 'id', 'kind', 'status', 'submitted', 'url']);
  const all = []; let off = 0;
  while (off !== null) { const pg = th.get({ action: 'club-history', key: a, offset: String(off) }); all.push(...pg.submissions); off = pg.next; }
  assert.equal(all.length, 72); assert.equal(new Set(all.map(s => s.id)).size, 72);
  // Paging by the oldest id shown (what the page sends): every log once, in order, from the dashboard's 30 to the first.
  const dash = th.get({ action: 'club', key: a }).submissions, byId = [...dash]; let after = dash.at(-1).id, pg;
  do { pg = th.get({ action: 'club-history', key: a, after }); assert.equal(pg.ok, true); byId.push(...pg.submissions); if (pg.submissions.length) after = pg.submissions.at(-1).id; } while (pg.more);
  assert.equal(byId.length, 72); assert.equal(new Set(byId.map(s => s.id)).size, 72); assert.deepEqual(byId.map(s => s.id), all.map(s => s.id));
  assert.equal(snap(), before); // all that paging read the sheets and changed nothing
  // A log added between two page requests: the next page still follows the oldest one shown, so nothing repeats or is skipped.
  const p1 = th.get({ action: 'club-history', key: a });
  assert.equal(th.post({ action: 'club-submit', key: a, kind: 'post', url: 'https://www.instagram.com/p/m-new/', date: day(0) }).ok, true);
  const p2 = th.get({ action: 'club-history', key: a, after: p1.submissions.at(-1).id });
  assert.equal(p2.total, 73); assert.equal(p2.submissions[0].id, all[30].id); assert.ok(!p1.submissions.concat(p2.submissions).some(s => /m-new/.test(s.url)));
  assert.equal(th.get({ action: 'club-history', key: a }).submissions[0].url, 'https://www.instagram.com/p/m-new/'); // and it's first next time
  // The log a page followed is gone (or never was): no guess, the page starts over.
  h = th.get({ action: 'club-history', key: a, after: 'sub-not-there' }); assert.equal(h.ok, false); assert.equal(h.restart, true); assert.equal(h.submissions, undefined);
  h = th.get({ action: 'club-history', key: b, after: p1.submissions[0].id }); assert.equal(h.ok, false); assert.equal(h.submissions, undefined); // someone else's id from Noor's key: nothing of Mia's
  // Dates, briefs, links and statuses come back as logged; a coordinator's review shows only as its status.
  const briefed = th.get({ action: 'club', key: a }).submissions.find(s => s.briefTitle) || null; if (briefed) assert.ok(th.get({ action: 'club-history', key: a }).submissions.some(s => s.id === briefed.id && s.briefTitle === briefed.briefTitle));
  assert.equal(th.get({ action: 'club-history', key: a, limit: '500' }).submissions.length, 50); // bounded
  assert.equal(th.get({ action: 'club-history', key: a, limit: '-4', offset: '-9' }).offset, 0);
  assert.deepEqual(th.get({ action: 'club-history', key: a, offset: '999' }).submissions, []);
  h = th.get({ action: 'club-history', key: b }); assert.equal(h.total, 3); assert.ok(h.submissions.every(s => /\/p\/n\d+\/$/.test(s.url)));
  // No own sign-in, no history: signed out, the shared creator password and the coordinator password (no account name) all get nothing.
  assert.equal(th.get({ action: 'club-history', name: 'Mia Torres' }).locked, true);
  assert.equal(th.get({ action: 'club-history', key: shared, name: 'Mia Torres' }).locked, true);
  h = th.get({ action: 'club-history', key: 'Coord-123', name: 'Mia Torres' }); assert.equal(h.ok, false); assert.equal(h.submissions, undefined);
  assert.equal(th.get({ action: 'club-history', key: 'acct.abcdefgh.' + 'x'.repeat(30) }).ok, false); // a made-up key
  // Expired sessions: signing out ends that key; a coordinator's password reset ends every key the account had.
  const a2 = th.post({ action: 'account-login', name: 'Mia Torres', password: 'history-pass-1' }).key; assert.equal(th.get({ action: 'club-history', key: a2 }).ok, true);
  assert.equal(th.post({ action: 'account-signout', key: a2 }).ok, true); h = th.get({ action: 'club-history', key: a2 }); assert.equal(h.ok, false); assert.equal(h.submissions, undefined);
  assert.equal(th.get({ action: 'club-history', key: a }).ok, true); // signing out one device leaves the other signed in
  // Read-only, after the writes above too: paging, bounds and refusals change nothing.
  const later = snap(); th.get({ action: 'club-history', key: a }); th.get({ action: 'club-history', key: a, after: 'nope' }); th.get({ action: 'club-history', key: shared }); assert.equal(snap(), later);
}
console.log('PASS: content history pages: own sign-in only, name from the account, newest first, bounded pages, no notes or reviewers, read-only');

// Video pitches, Phase 1 (Dec 2026): a short video on a shared idea. The creator, its lead(s) and coordinators manage
// it; the uploader is the presenter (never the idea's creator by default); private projects can't have one; the file
// is checked before it's linked, shared one file at a time, and loses its link when nothing uses it. Nothing is deleted.
{
  const t = boot({ MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123', PRIVATE_PROJECTS: 'on', VIDEO_PITCHES: 'on' }), coord = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  t.post({ action: 'admin-seed', ...coord, members: [{ name: 'Kristin Jessop' }, { name: 'Lora Park' }, { name: 'Ana Lopez' }] });
  const acct = (name, password) => { const r = t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name, password }); assert.equal(r.ok, true, JSON.stringify(r)); return r.key; };
  const kris = acct('Kristin Jessop', 'kris-pass-1'), lora = acct('Lora Park', 'lora-pass-1'), ana = acct('Ana Lopez', 'ana-pass-1');
  const ROOT = '0ADqEscN50JTEUk9PVA', MB = 1024 * 1024;
  // Drive, faked: upload sessions, file details, and link sharing per file.
  const sessions = [], files = new Map(), shared = new Set(), calls = [];
  t.ctx.UrlFetchApp = { fetch: (url, opts = {}) => {
    const u = new URL(url); calls.push((opts.method || 'get') + ' ' + u.pathname);
    if (/\/upload\/drive\/v3\/files$/.test(u.pathname)) { sessions.push(JSON.parse(opts.payload)); return { getHeaders: () => ({ Location: 'https://upload.example/s' + sessions.length }), getResponseCode: () => 200 }; }
    const m = u.pathname.match(/\/drive\/v3\/files\/([^/]+)(\/permissions(\/anyoneWithLink)?)?$/); assert.ok(m, url);
    const id = decodeURIComponent(m[1]);
    if (m[3]) { assert.equal(opts.method, 'delete'); if (t.failDelete) return { getResponseCode: () => 500, getContentText: () => 'backend error' }; shared.delete(id); return { getResponseCode: () => 204, getContentText: () => '' }; }
    if (m[2] && !opts.method) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ permissions: shared.has(id) ? [{ id: 'anyoneWithLink', type: 'anyone' }] : [] }) };
    if (m[2]) { assert.equal(opts.method, 'post'); assert.deepEqual(JSON.parse(opts.payload), { role: 'reader', type: 'anyone', allowFileDiscovery: false }); shared.add(id); return { getResponseCode: () => 200, getContentText: () => '{}' }; }
    const f = files.get(id); return f ? { getResponseCode: () => 200, getContentText: () => JSON.stringify(f) } : { getResponseCode: () => 404, getContentText: () => '{}' };
  } };
  // What Drive holds once the browser has sent the file for a session.
  const land = (fileId, s, over = {}) => files.set(fileId, Object.assign({ id: fileId, parents: s.parents, mimeType: 'video/quicktime', size: String(40 * MB), trashed: false, appProperties: s.appProperties, videoMediaMetadata: { durationMillis: '48000' } }, over));
  const start = (key, id, extra = {}) => t.post({ action: 'video-pitch-start', key, kind: 'idea', id, fileName: 'my pitch.mov', type: 'video/quicktime', size: 40 * MB, ...extra });
  const attach = (key, token, fileId) => t.post({ action: 'video-pitch-attach', key, token, fileId });
  const ideaOf = (key, id) => t.get({ action: 'ideas', private: '1', key }).ideas.find(i => i.id === id);
  let r = t.post({ action: 'pitch', key: kris, pitch: { title: 'Stroller fold race', idea: 'Who folds fastest?' } }); const kid = r.idea.id;
  const creditName = r.idea.credit[0];
  // Nobody signed out, with the shared password or with a made-up key gets anywhere.
  for (const k of [undefined, '', 'shared-test-pass', 'acct.fake.key']) for (const a of ['video-pitch-start', 'video-pitch-attach', 'video-pitch-remove']) assert.equal(t.post({ action: a, key: k, kind: 'idea', id: kid }).locked, true, a + ' ' + k);
  // Someone who isn't credited and doesn't lead it can't add one, or remove one.
  assert.match(start(ana, kid).error, /credited to you or that you lead/); assert.match(t.post({ action: 'video-pitch-remove', key: ana, kind: 'idea', id: kid }).error, /credited to you or that you lead/);
  assert.match(start(kris, 'idea-nope').error, /wasn’t found/); assert.match(start(kris, kid, { kind: 'nope' }).error, /Choose an idea or a casting call/); assert.match(start(kris, kid, { kind: 'call' }).error, /casting call wasn’t found/);
  // Videos only, up to 500 MB (other uploads keep 2 GB).
  assert.match(start(kris, kid, { type: 'image/jpeg' }).error, /has to be a video/);
  assert.match(start(kris, kid, { size: 501 * MB }).error, /500 MB/); assert.equal(start(kris, kid, { size: 500 * MB }).ok, true);
  assert.equal(sessions.length, 1); // the refused ones never reached Drive
  // The creator records one: it lands in Video pitches / <presenter>, tagged with what it's for and a one-time token.
  r = start(kris, kid); assert.equal(r.ok, true); const tok1 = r.token, s1 = sessions.at(-1); assert.match(tok1, /^[0-9a-f]{32}$/);
  assert.deepEqual(s1.parents, [ROOT + '/' + 'Video pitches' + '/' + s1.appProperties.contributor]); assert.equal(s1.appProperties.videoPitch, 'idea:' + kid); assert.equal(s1.appProperties.pitchToken, tok1);
  assert.equal(s1.appProperties.attribution, 'account');
  // Attaching checks it's really that upload's file: wrong folder, wrong token, not a video, too big, or missing are refused.
  land('fileElsewhere01xxxxxxxxx', s1, { parents: ['someOtherFolder'] }); assert.match(attach(kris, tok1, 'fileElsewhere01xxxxxxxxx').error, /wasn’t found/);
  land('fileWrongTag01xxxxxxxxxx', s1, { appProperties: { ...s1.appProperties, pitchToken: 'x' } }); assert.match(attach(kris, tok1, 'fileWrongTag01xxxxxxxxxx').error, /wasn’t found/);
  land('fileNotVideo01xxxxxxxxxx', s1, { mimeType: 'image/png' }); assert.match(attach(kris, tok1, 'fileNotVideo01xxxxxxxxxx').error, /wasn’t found/);
  land('fileTooBig0001xxxxxxxxxx', s1, { size: String(600 * MB) }); assert.match(attach(kris, tok1, 'fileTooBig0001xxxxxxxxxx').error, /wasn’t found/);
  assert.match(attach(kris, tok1, 'fileMissing001xxxxxxxxxx').error, /wasn’t found/); assert.match(attach(kris, tok1, '../etc').error, /wasn’t found/);
  assert.match(attach(lora, tok1, 'x').error, /credited to you or that you lead/); // another member can't use the token
  assert.equal(shared.size, 0); assert.equal(ideaOf(kris, kid).videoPitch, undefined); // nothing linked or shared yet
  land('pitchKris00001xxxxxxxxxx', s1); r = attach(kris, tok1, 'pitchKris00001xxxxxxxxxx'); assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(r.idea.videoPitch, { file: 'pitchKris00001xxxxxxxxxx', by: s1.appProperties.contributor, added: r.idea.videoPitch.added, length: '0:48', mine: true });
  assert.deepEqual([...shared], ['pitchKris00001xxxxxxxxxx']); // that one file only; no folder is shared
  assert.match(attach(kris, tok1, 'pitchKris00001xxxxxxxxxx').error, /expired/); // one token, one attach
  // What members see: the pitch, who's in it, and whether it's theirs; never an account ID. Signed out: nothing.
  const forAna = ideaOf(ana, kid); assert.deepEqual(Object.keys(forAna.videoPitch).sort(), ['added', 'by', 'file', 'length', 'mine']); assert.equal(forAna.videoPitch.mine, false);
  assert.doesNotMatch(JSON.stringify(t.get({ action: 'ideas', private: '1', key: ana })), /byId|pitchToken/);
  assert.equal(t.get({ action: 'ideas' }).locked, true);
  // A page can't set or change a pitch through idea-save; editing the idea keeps it.
  r = t.post({ action: 'idea-save', key: kris, idea: { id: kid, title: 'Stroller fold race!', videoPitch: { file: 'someoneElses01xxxxxxxxxx', by: 'Ana' } } }); assert.equal(r.ok, true);
  assert.equal(ideaOf(kris, kid).videoPitch.file, 'pitchKris00001xxxxxxxxxx'); assert.equal(ideaOf(kris, kid).title, 'Stroller fold race!');
  r = t.post({ action: 'idea-save', key: ana, idea: { title: 'Registry roast', videoPitch: { file: 'pitchKris00001xxxxxxxxxx' } } }); assert.equal(ideaOf(ana, r.idea.id).videoPitch, undefined);
  // The lead records their own: the presenter is the lead, the idea stays credited to its creator, and the old file loses its link.
  assert.equal(t.post({ action: 'idea-lead', key: lora, id: kid }).ok, true);
  r = start(lora, kid); const s2 = sessions.at(-1); land('pitchLora00001xxxxxxxxxx', s2); r = attach(lora, r.token, 'pitchLora00001xxxxxxxxxx'); assert.equal(r.ok, true);
  assert.equal(r.idea.videoPitch.by, s2.appProperties.contributor); assert.notEqual(r.idea.videoPitch.by, creditName); assert.deepEqual(r.idea.credit, [creditName]);
  assert.match(s2.parents[0], /Video pitches\/Lora/); assert.deepEqual([...shared], ['pitchLora00001xxxxxxxxxx']); assert.equal(files.has('pitchKris00001xxxxxxxxxx'), true); // replaced, never deleted
  assert.equal(ideaOf(kris, kid).videoPitch.mine, false); assert.equal(ideaOf(lora, kid).videoPitch.mine, true);
  // A token started by one person can't be finished by another, even someone allowed to manage the pitch.
  r = start(lora, kid); land('pitchLora00002xxxxxxxxxx', sessions.at(-1)); assert.match(attach(kris, r.token, 'pitchLora00002xxxxxxxxxx').error, /someone else/);
  // A coordinator removes it: the reference goes, the link is turned off, the file stays.
  r = t.post({ action: 'video-pitch-remove', ...coord, kind: 'idea', id: kid }); assert.equal(r.ok, true); assert.equal(r.idea.videoPitch, undefined);
  assert.equal(shared.size, 0); assert.equal(files.has('pitchLora00001xxxxxxxxxx'), true); assert.equal(calls.filter(c => /^delete /.test(c)).length, 2);
  // Private projects can't have one, even started from a shared idea that has one.
  r = start(kris, kid); land('pitchKris00002xxxxxxxxxx', sessions.at(-1)); assert.equal(attach(kris, r.token, 'pitchKris00002xxxxxxxxxx').ok, true);
  const proj = t.post({ action: 'idea-save', key: kris, idea: { title: 'Fold race, private', visibility: 'private', requestId: 'vp-rq1', basedOn: kid, videoPitch: { file: 'pitchKris00002xxxxxxxxxx' } } }).idea;
  assert.equal(proj.visibility, 'private'); assert.equal(proj.videoPitch, undefined); assert.equal(ideaOf(kris, proj.id).videoPitch, undefined);
  assert.match(start(kris, proj.id).error, /private projects/); assert.match(t.post({ action: 'video-pitch-start', ...coord, kind: 'idea', id: proj.id, type: 'video/quicktime', size: MB }).error, /private projects/); // coordinators too
  assert.match(start(lora, proj.id).error, /wasn’t found/); // not on the team: it doesn't exist for them
  // A private project that somehow held one (an edited sheet) never sends it, to anyone.
  { const sh = t.ctx.ideasSheet(), rows = sh.getDataRange().getValues(), at = rows.findIndex(x => x[0] === proj.id), j = JSON.parse(rows[at][11]);
    j.videoPitch = { file: 'pitchKris00002xxxxxxxxxx', by: 'Kristin', byId: 'x' }; sh.getRange(at + 1, 12).setValue(JSON.stringify(j));
    assert.equal(ideaOf(kris, proj.id).videoPitch, undefined); assert.equal(ideaOf('Coord-123', proj.id).videoPitch, undefined); }
  // Deleting an idea keeps the file and turns its link off (unless something else still uses it).
  assert.equal(shared.has('pitchKris00002xxxxxxxxxx'), true);
  { const sh = t.ctx.ideasSheet(), rows = sh.getDataRange().getValues(), at = rows.findIndex(x => x[0] === proj.id), j = JSON.parse(rows[at][11]); delete j.videoPitch; sh.getRange(at + 1, 12).setValue(JSON.stringify(j)); }
  assert.equal(t.post({ action: 'idea-delete', key: kris, id: kid }).ok, true); assert.equal(shared.has('pitchKris00002xxxxxxxxxx'), false); assert.equal(files.has('pitchKris00002xxxxxxxxxx'), true);
  // Video pitches never count as a submission, B-roll or a call response, and the folder can't be used as one.
  const logged = []; t.ctx.logActivity = (...a) => logged.push(a); t.ctx.countCallResponse = p => logged.push(['count', p]);
  { const person = { getName: () => 'Kristin Jessop', getParents: () => ({ hasNext: () => true, next: () => up }) }, up = { getId: () => 'vpFolder', getName: () => 'Video pitches', getParents: () => ({ hasNext: () => true, next: () => top }) }, top = { getId: () => ROOT, getName: () => 'drive', getParents: () => ({ hasNext: () => false }) };
    t.ctx.DriveApp.getFileById = () => ({ getDateCreated: () => new Date(), getName: () => 'pitch.mov', getUrl: () => '', getMimeType: () => 'video/quicktime', getParents: () => ({ hasNext: () => true, next: () => person }) }); }
  assert.equal(t.post({ action: 'upload-done', fileId: 'pitchKris00002xxxxxxxxxx' }).ok, true); assert.deepEqual(logged, []);
  t.ctx.UrlFetchApp = { fetch: () => { throw new Error('no upload should start'); } };
  assert.match(t.post({ action: 'start', key: kris, dest: 'collab', project: 'video pitches', fileName: 'x.mov', type: 'video/quicktime', size: 10 }).error, /Choose what/);
  assert.match(t.post({ action: 'call-save', key: kris, call: { title: 'Video Pitches', description: 'x', instructions: 'y', audience: 'network' } }).error, /already uses that title/);
}
console.log('PASS: video pitches (ideas): who manages them, presenter apart from creator, checked attach, one file shared, private projects excluded, nothing deleted, never a submission');

// Video pitches, Phase 2 (Dec 2026): a casting call's host explains it. The poster or a coordinator manages it; a call
// from an idea can use the idea's pitch (the same file) only with the consent of the person in it; a file stays linked
// while any idea or call uses it; signed-out visitors never get one, even for a public call.
{
  const t = boot({ MENTOR_PASSCODE: 'shared-test-pass', COORDINATOR_PASSCODE: 'Coord-123', PRIVATE_PROJECTS: 'on', VIDEO_PITCHES: 'on' }), coord = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  t.post({ action: 'admin-seed', ...coord, members: [{ name: 'Kristin Jessop' }, { name: 'Lora Park' }, { name: 'Ana Lopez' }] });
  const acct = (name, password) => t.post({ action: 'account-setup', agreed: true, key: 'shared-test-pass', name, password }).key;
  const kris = acct('Kristin Jessop', 'kris-pass-1'), lora = acct('Lora Park', 'lora-pass-1'), ana = acct('Ana Lopez', 'ana-pass-1');
  const MB = 1024 * 1024, sessions = [], files = new Map(), shared = new Set();
  t.ctx.UrlFetchApp = { fetch: (url, opts = {}) => {
    const u = new URL(url);
    if (/\/upload\/drive\/v3\/files$/.test(u.pathname)) { sessions.push(JSON.parse(opts.payload)); return { getHeaders: () => ({ Location: 'https://upload.example/s' + sessions.length }), getResponseCode: () => 200 }; }
    const m = u.pathname.match(/\/drive\/v3\/files\/([^/]+)(\/permissions(\/anyoneWithLink)?)?$/), id = decodeURIComponent(m[1]);
    if (m[3]) { if (t.failDelete) return { getResponseCode: () => 500, getContentText: () => 'backend error' }; shared.delete(id); return { getResponseCode: () => 204, getContentText: () => '' }; }
    if (m[2] && !opts.method) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ permissions: shared.has(id) ? [{ id: 'anyoneWithLink', type: 'anyone' }] : [] }) };
    if (m[2]) { shared.add(id); return { getResponseCode: () => 200, getContentText: () => '{}' }; }
    const f = files.get(id); return f ? { getResponseCode: () => 200, getContentText: () => JSON.stringify(f) } : { getResponseCode: () => 404, getContentText: () => '{}' };
  } };
  // Record and link a pitch the way the page does: start, Drive takes the file, attach.
  let n = 0;
  const record = (key, kind, id) => { const s = (k => t.post({ action: 'video-pitch-start', ...k, kind, id, fileName: 'p.mov', type: 'video/quicktime', size: 30 * MB }))(typeof key === 'string' ? { key } : key);
    assert.equal(s.ok, true, JSON.stringify(s)); const fileId = 'pitchFile' + String(++n).padStart(16, '0'), sess = sessions.at(-1);
    files.set(fileId, { id: fileId, parents: sess.parents, mimeType: 'video/quicktime', size: String(30 * MB), trashed: false, appProperties: sess.appProperties });
    const a = t.post({ action: 'video-pitch-attach', ...(typeof key === 'string' ? { key } : key), token: s.token, fileId }); assert.equal(a.ok, true, JSON.stringify(a)); return { fileId, reply: a }; };
  const due = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
  const post = (k, call) => t.post({ action: 'call-save', ...(typeof k === 'string' ? { key: k } : k), call: { description: 'A Reel.', instructions: 'Film one fold.', deadline: due, audience: 'network', ...call } }).call;
  const castFor = k => t.get({ action: 'casting', key: k }).calls, callOf = (k, id) => castFor(k).find(c => c.id === id);
  // Kristin's idea, her own pitch, and a call she posts from it.
  const kid = t.post({ action: 'pitch', key: kris, pitch: { title: 'Stroller fold race', idea: 'Who folds fastest?' } }).idea.id;
  const A = record(kris, 'idea', kid).fileId;
  const kcall = post(kris, { title: 'Fold race call', ideaId: kid, videoPitch: { file: 'injected000000000000000' } });
  assert.equal(kcall.videoPitch, undefined); // call-save never takes a pitch from a page
  // Use the idea's pitch: the same file, no new upload, no copy.
  const before = sessions.length; let r = t.post({ action: 'video-pitch-reuse', key: kris, id: kcall.id });
  assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(r.call.videoPitch.file, A); assert.equal(r.call.videoPitch.mine, true); assert.equal(sessions.length, before);
  // Members see it (who's in it, never an account ID); signed out, nothing, even for a public call.
  const seen = callOf(ana, kcall.id).videoPitch; assert.deepEqual(Object.keys(seen).sort(), ['added', 'by', 'file', 'length', 'mine']); assert.equal(seen.mine, false);
  const pub = post(coord, { title: 'Public fold call', audience: 'public' }); record(coord, 'call', pub.id);
  const out = t.get({ action: 'casting' }); assert.ok(out.calls.some(c => c.id === pub.id)); assert.doesNotMatch(JSON.stringify(out), /videoPitch|pitchFile/);
  for (const k of [undefined, 'shared-test-pass', 'acct.fake.key']) assert.doesNotMatch(JSON.stringify(t.get({ action: 'casting', key: k })), /videoPitch|pitchFile/);
  // The "Video pitch" column is added at the end of the tab, after every existing column.
  { const sh = t.ctx.clubSheet('Casting calls'), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]; assert.equal(head.at(-1), 'Video pitch'); assert.ok(head.indexOf('What to send') < head.indexOf('Video pitch')); }
  // Consent: only the person in the video can reuse it. Lora leads the idea and records her own; the call keeps Kristin's.
  assert.equal(t.post({ action: 'idea-lead', key: lora, id: kid }).ok, true);
  const B = record(lora, 'idea', kid).fileId;
  assert.equal(shared.has(A), true); assert.equal(callOf(kris, kcall.id).videoPitch.file, A); // replacing the idea's pitch didn't break the call
  const acall = post(ana, { title: 'Ana fold call', ideaId: kid }); assert.match(t.post({ action: 'video-pitch-reuse', key: ana, id: acall.id }).error, /Only the person in the video/);
  const ccall = post(coord, { title: 'Coordinator fold call', ideaId: kid }); assert.match(t.post({ action: 'video-pitch-reuse', ...coord, id: ccall.id }).error, /Only the person in the video/);
  assert.match(t.post({ action: 'video-pitch-reuse', key: kris, id: kcall.id }).error, /Only the person in the video/); // the idea's pitch is Lora's now
  assert.match(t.post({ action: 'video-pitch-reuse', key: lora, id: kcall.id }).error, /casting calls you posted/); // and it isn't her call
  // Who manages a call's pitch: its poster or a coordinator. Ana records her own for her call.
  assert.match(t.post({ action: 'video-pitch-start', key: lora, kind: 'call', id: acall.id, type: 'video/quicktime', size: MB }).error, /casting calls you posted/);
  assert.match(t.post({ action: 'video-pitch-remove', key: lora, kind: 'call', id: kcall.id }).error, /casting calls you posted/);
  const C = record(ana, 'call', acall.id).fileId; assert.equal(callOf(ana, acall.id).videoPitch.file, C); assert.match(sessions.at(-1).parents[0], /Video pitches\/Ana/);
  assert.equal(sessions.at(-1).appProperties.videoPitch, 'call:' + acall.id);
  // Lora posts a call from the idea and uses her own pitch; then a coordinator removes the idea's pitch: the call keeps it.
  const lcall = post(lora, { title: 'Lora fold call', ideaId: kid }); assert.equal(t.post({ action: 'video-pitch-reuse', key: lora, id: lcall.id }).call.videoPitch.file, B);
  assert.equal(t.post({ action: 'video-pitch-remove', ...coord, kind: 'idea', id: kid }).ok, true); assert.equal(shared.has(B), true);
  // Removing Kristin's call pitch: nothing else uses A now, so its link goes; the file stays.
  r = t.post({ action: 'video-pitch-remove', key: kris, kind: 'call', id: kcall.id }); assert.equal(r.ok, true); assert.equal(r.call.videoPitch, undefined);
  assert.equal(shared.has(A), false); assert.equal(files.has(A), true);
  // Closing a call keeps its pitch for when it reopens; deleting the idea leaves a call's pitch playing.
  assert.equal(t.post({ action: 'call-status', key: lora, id: lcall.id, status: 'closed' }).ok, true); assert.equal(callOf(lora, lcall.id).videoPitch.file, B);
  assert.equal(t.post({ action: 'idea-delete', key: kris, id: kid }).ok, true); assert.equal(shared.has(B), true);
  // A replaced call pitch loses its link only when nothing else uses it.
  const D = record(lora, 'call', lcall.id).fileId; assert.equal(shared.has(B), false); assert.equal(shared.has(D), true); assert.equal(files.has(B), true);
  // A call can't reach a private project's work: it can't link one, so there's nothing to reuse.
  const proj = t.post({ action: 'idea-save', key: kris, idea: { title: 'Secret', visibility: 'private', requestId: 'vp2' } }).idea;
  const pcall = post(kris, { title: 'From a private project', ideaId: proj.id }); assert.equal(pcall.ideaId, '');
  assert.match(t.post({ action: 'video-pitch-reuse', key: kris, id: pcall.id }).error, /doesn’t have a video pitch/);
  // Calls never take submissions into, or get counted from, the pitch folder.
  assert.match(t.post({ action: 'cast-start', key: kris, project: 'Video pitches', agreed: true, type: 'video/mp4', size: 10, fileName: 'x.mp4' }).error, /isn’t taking submissions/);
  // A forwarded link can show a file's name and description: neither carries a name (or the uploader's own file name);
  // who it's by stays in its tags, which only the script can read.
  assert.ok(sessions.every(s => s.description === 'Tot Squad Creators Club video pitch' && /^Video pitch \d{4}-\d{2}-\d{2}\.mov$/.test(s.name) && s.appProperties.contributor), JSON.stringify(sessions.map(s => s.name)));
  // The check lists every file, what uses it and whether its link is really on in Drive; it changes nothing that's right.
  const pitchFolder = t.ctx.pitchRoot().getId(), people = [...new Set(sessions.map(s => s.parents[0]))];
  const listed = (q) => { const parent = q.match(/'([^']+)' in parents/)[1]; return parent === pitchFolder ? people.map(id => ({ id, name: id.split('/').pop() })) : [...files.values()].filter(f => f.parents[0] === parent).map(f => ({ id: f.id, name: 'Video pitch.mov' })); };
  const fetch0 = t.ctx.UrlFetchApp.fetch; t.ctx.UrlFetchApp = { fetch: (url, opts = {}) => { const u = new URL(url); if (u.pathname === '/drive/v3/files') { assert.match(u.searchParams.get('q'), new RegExp("^'(" + [pitchFolder, ...people].map(x => x.replace(/[/]/g, '\\/')).join('|') + ")' in parents")); return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ files: listed(u.searchParams.get('q')) }) }; } return fetch0(url, opts); } };
  const sharedBefore = [...shared].sort(); let report = t.ctx.checkVideoPitches(); assert.equal(report.length, files.size); assert.deepEqual([...shared].sort(), sharedBefore);
  assert.ok(report.every(x => x.linkOn === shared.has(x.id) && !x.problem), JSON.stringify(report)); // used files are on, unused files are off
  // A link that should be off but is on is flagged (an edited sheet, say).
  const stray = report.find(x => !x.used.length).id; shared.add(stray); assert.equal(t.ctx.checkVideoPitches().find(x => x.id === stray).problem, true); shared.delete(stray);
  // If Drive doesn't confirm a link is off, it's never silent: removal stops with nothing changed ...
  const live = report.find(x => x.used.length === 1 && x.used[0].startsWith('call:')), liveCall = live.used[0].slice(5);
  t.failDelete = true;
  const callOwner = [kris, lora, ana].find(k => (castFor(k).find(c => c.id === liveCall) || {}).mine) || null;
  r = callOwner ? t.post({ action: 'video-pitch-remove', key: callOwner, kind: 'call', id: liveCall }) : t.post({ action: 'video-pitch-remove', ...coord, kind: 'call', id: liveCall });
  assert.match(r.error, /didn’t confirm the video’s link is off, so nothing changed/); assert.equal(shared.has(live.id), true); assert.equal(callOf(ana, liveCall).videoPitch.file, live.id);
  // ... and a replaced video whose link won't turn off is listed, said in the reply, and retried until it is.
  const owner2 = callOwner ? { key: callOwner } : coord;
  const s2 = t.post({ action: 'video-pitch-start', ...owner2, kind: 'call', id: liveCall, fileName: 'x.mp4', type: 'video/mp4', size: MB }); const sess2 = sessions.at(-1);
  files.set('pitchFileReplace000000001', { id: 'pitchFileReplace000000001', parents: sess2.parents, mimeType: 'video/mp4', size: String(MB), trashed: false, appProperties: sess2.appProperties });
  r = t.post({ action: 'video-pitch-attach', ...owner2, token: s2.token, fileId: 'pitchFileReplace000000001' }); assert.equal(r.ok, true); assert.equal(r.linkPending, true);
  assert.deepEqual(JSON.parse(t.ctx.PropertiesService.getScriptProperties().getProperty('VIDEO_PITCH_UNSHARE')), [live.id]); assert.equal(shared.has(live.id), true);
  t.failDelete = false; t.post({ action: 'video-pitch-start', ...owner2, kind: 'call', id: liveCall, type: 'video/mp4', size: MB }); // any pitch request retries it
  assert.equal(shared.has(live.id), false); assert.deepEqual(JSON.parse(t.ctx.PropertiesService.getScriptProperties().getProperty('VIDEO_PITCH_UNSHARE')), []);
  // The emergency switch does both: no pitch is accepted or sent, and every link in the Video pitches folder is turned off.
  assert.ok(shared.size > 0); const off = t.ctx.turnOffVideoPitches(); assert.equal(off.failed.length, 0); assert.equal(shared.size, 0); assert.equal(files.size, n + 1);
  assert.equal(t.ctx.PropertiesService.getScriptProperties().getProperty('VIDEO_PITCHES'), 'off');
  assert.doesNotMatch(JSON.stringify(t.get({ action: 'casting', key: ana })) + JSON.stringify(t.get({ action: 'ideas', private: '1', key: ana })), /videoPitch"?:\s*\{/);
  assert.equal(t.get({ action: 'ideas', private: '1', key: ana }).videoPitches, false);
  assert.match(t.post({ action: 'video-pitch-start', key: ana, kind: 'call', id: acall.id, type: 'video/mp4', size: MB }).error, /aren’t switched on/);
  // Switching back on restores the link only on files an idea or call still uses.
  const on = t.ctx.turnOnVideoPitches(); assert.equal(on.failed.length, 0); assert.ok(on.on > 0);
  assert.deepEqual([...shared].sort(), [...t.ctx.checkVideoPitches().filter(x => x.used.length).map(x => x.id)].sort());
  assert.ok(t.ctx.checkVideoPitches().every(x => !x.problem));
}
console.log('PASS: video pitches (casting calls): poster or coordinator, reuse only with the presenter\'s consent, one file across entries, links follow references, members only, nothing deleted');

// Video pitches stay off until the script property VIDEO_PITCHES is "on" (like PRIVATE_PROJECTS): nothing is accepted or sent.
{
  const t = boot(), coord = { key: 'Coord-123', coordKey: 'Coord-123', coordName: 'Sarah' };
  t.ctx.UrlFetchApp = { fetch: () => { throw new Error('Drive must not be called while video pitches are off'); } };
  const kid = t.post({ action: 'idea-save', ...coord, idea: { title: 'Switched off' } }).idea.id;
  for (const a of ['video-pitch-start', 'video-pitch-attach', 'video-pitch-remove', 'video-pitch-reuse']) assert.match(t.post({ action: a, ...coord, kind: 'idea', id: kid, type: 'video/mp4', size: 10 }).error, /aren’t switched on/, a);
  { const sh = t.ctx.ideasSheet(), rows = sh.getDataRange().getValues(), at = rows.findIndex(x => x[0] === kid), j = JSON.parse(rows[at][11]); j.videoPitch = { file: 'pitchFile0000000000000099', by: 'Sarah' }; sh.getRange(at + 1, 12).setValue(JSON.stringify(j)); }
  const r = t.get({ action: 'ideas', private: '1', key: 'Coord-123', coord: 'Coord-123' }); assert.equal(r.videoPitches, false); assert.equal(r.ideas.find(i => i.id === kid).videoPitch, undefined);
}
console.log('PASS: video pitches stay off until switched on: nothing accepted, nothing sent');

// Made by the Squad (Dec 23, 2026): coordinators add published Reels in the app; anyone can read the published ones.
{
  const t = boot(), cover = 'data:image/jpeg;base64,' + 'A'.repeat(30000);
  assert.deepEqual(t.get({ action: 'made' }).reels, []); // nothing yet, and no sign-in needed to read
  const reel = { url: 'https://www.instagram.com/totsquad/reel/DhTwZvhvV0r/?igsh=abc123', title: '’Twas the Night Before Welcome Hours', description: 'A holiday rhyme.', featuring: 'Sarah, Lora ,, Kristin', posted: '2026-12-23', cover };
  assert.equal(t.post({ action: 'admin-made', key, reel }).coordLocked, true); // creators can't
  assert.equal(t.post({ action: 'admin-made', coordKey: 'Coord-123', reel }).locked, true); // the coordinator code alone can't
  let r = t.post({ action: 'admin-made', ...coord, reel }); assert.equal(r.ok, true); const id = r.savedId; assert.match(id, /^m-/);
  let m = r.made.find(x => x.id === id);
  assert.equal(m.url, 'https://www.instagram.com/reel/DhTwZvhvV0r/'); // the post's own address, without tracking
  assert.deepEqual(m.featuring, ['Sarah', 'Lora', 'Kristin']); assert.equal(m.status, 'Published'); assert.equal(m.updatedBy, 'Taylor'); assert.equal(m.cover, cover);
  // Anyone reads it, with its cover; a second read comes from the cache, in parts, and matches.
  const pub = t.get({ action: 'made' }); assert.equal(pub.reels.length, 1); assert.equal(pub.reels[0].cover, cover); assert.equal(pub.reels[0].updatedBy, undefined);
  assert.ok(Number(t.g.cache.get('made:n')) >= 1); assert.deepEqual(t.get({ action: 'made' }), pub);
  // Checks: the link, a title, no twin, a real cover.
  assert.match(t.post({ action: 'admin-made', ...coord, reel: { ...reel, url: 'https://example.com/reel/x' } }).error, /Instagram link/);
  assert.match(t.post({ action: 'admin-made', ...coord, reel: { ...reel, url: 'https://www.instagram.com/p/DhTHiUYAYMh/', title: ' ' } }).error, /title/);
  assert.match(t.post({ action: 'admin-made', ...coord, reel: { ...reel, url: 'https://instagram.com/p/DhTwZvhvV0r' } }).error, /already in Made by the Squad/);
  assert.match(t.post({ action: 'admin-made', ...coord, reel: { ...reel, url: 'https://www.instagram.com/p/DhTHiUYAYMh/', cover: 'data:image/png;base64,AAAA' } }).error, /cover/);
  assert.match(t.post({ action: 'admin-made', ...coord, reel: { ...reel, url: 'https://www.instagram.com/p/DhTHiUYAYMh/', cover: 'data:image/jpeg;base64,' + 'A'.repeat(46000) } }).error, /cover/);
  assert.equal(t.post({ action: 'admin-data', ...coord }).made.length, 1); // refused saves added nothing
  // Editing keeps the cover when no new one is sent; the cache is cleared, so readers see the change.
  r = t.post({ action: 'admin-made', ...coord, reel: { id, url: reel.url, title: 'Twas the Night Before Welcome Hours', featuring: 'Sarah' } });
  m = r.made.find(x => x.id === id); assert.equal(m.title, 'Twas the Night Before Welcome Hours'); assert.equal(m.cover, cover); assert.deepEqual(m.featuring, ['Sarah']);
  assert.equal(t.get({ action: 'made' }).reels[0].title, 'Twas the Night Before Welcome Hours');
  // Hide takes it off the page and keeps the row; Show brings it back. Nothing is deleted.
  r = t.post({ action: 'admin-made', ...coord, op: 'hide', reel: { id } }); assert.equal(r.made.find(x => x.id === id).status, 'Hidden');
  assert.deepEqual(t.get({ action: 'made' }).reels, []);
  assert.match(t.post({ action: 'admin-made', ...coord, reel: { ...reel, title: 'Again' } }).error, /hidden\. Show it instead/);
  r = t.post({ action: 'admin-made', ...coord, op: 'show', reel: { id } }); assert.equal(t.get({ action: 'made' }).reels.length, 1);
  assert.equal(t.post({ action: 'admin-made', ...coord, op: 'delete', reel: { id } }).ok, false); // no delete
  assert.equal(t.post({ action: 'admin-data', ...coord }).made.length, 1);
  // Formula-looking text is stored as text.
  r = t.post({ action: 'admin-made', ...coord, reel: { url: 'https://www.instagram.com/p/DhTHiUYAYMh/', title: '=HYPERLINK("x")' } });
  assert.equal(r.made.find(x => x.id === r.savedId).title, '\'=HYPERLINK("x")');
}
console.log('PASS: Made by the Squad: coordinators add, edit, hide and show Reels; anyone reads the published ones; nothing deleted');
