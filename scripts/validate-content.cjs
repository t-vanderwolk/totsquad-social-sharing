// Checks content.js before it goes live. Usage: node scripts/validate-content.cjs
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const STAGES = ['idea', 'casting', 'filming', 'editing', 'published'];
const TINTS = ['plum', 'teal', 'peach', 'linen'];

function load(file = path.join(__dirname, '..', 'content.js')) {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx);
  return ctx.window.HUB_CONTENT;
}

function validate(c) {
  if (!c || typeof c !== 'object') return ['content.js did not define window.HUB_CONTENT'];
  const errors = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  const isDate = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return false; const d = new Date(v + 'T12:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v; };
  const isUrl = v => { try { return ['https:', 'http:'].includes(new URL(v).protocol); } catch { return false; } };
  const optDate = (w, v) => { if (v && !isDate(v)) err(w, `"${v}" is not a real YYYY-MM-DD date`); };
  const optImage = (w, v) => {
    if (/^images\//.test(v || '')) { if (!/^images\/[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/i.test(v) || !require('node:fs').existsSync(require('node:path').join(__dirname, '..', v))) err(w, `"${v}" is not in the images folder`); }
    else optUrl(w, v);
  };
  const optUrl = (w, v) => { if (v && !isUrl(v)) err(w, `"${v}" must be a full https:// link`); };
  const discoLink = (w, v) => { if (!v) return; let u; try { u = new URL(v); } catch {} if (!u || u.host !== 'tot-squad-hub.disco.co' || !u.searchParams.get('drawerProfileId')) err(w, 'should be the link copied from their Disco profile (it contains drawerProfileId)'); };
  const list = name => { const v = c[name]; if (v === undefined) return []; if (!Array.isArray(v)) { err(name, 'must be a list'); return []; } return v; };
  const names = (w, v) => { if (v !== undefined && (!Array.isArray(v) || v.some(n => typeof n !== 'string' || !n.trim()))) err(w, 'credit must be a list of names'); };

  try { new Intl.DateTimeFormat('en-US', { timeZone: c.timeZone }); } catch { err('timeZone', 'is not a valid time zone'); }
  optUrl('discoUrl', c.discoUrl);

  const seriesIds = new Set();
  list('series').forEach((s, i) => {
    const w = `series[${i}]`;
    if (!s.id) err(w, 'needs an id'); else if (seriesIds.has(s.id)) err(w, `duplicate id "${s.id}"`);
    seriesIds.add(s.id);
    if (!s.label) err(w, 'needs a label');
    if (!TINTS.includes(s.color)) err(w, `color must be one of ${TINTS.join(', ')}`);
  });

  const ideaIds = new Set();
  list('ideas').forEach((x, i) => {
    const w = `ideas[${i}] (${x.id || x.title || '?'})`;
    if (!x.id) err(w, 'needs an id'); else if (ideaIds.has(x.id)) err(w, 'duplicate id');
    ideaIds.add(x.id);
    if (!x.title) err(w, 'needs a title');
    if (!seriesIds.has(x.series)) err(w, `series "${x.series}" is not in the series list`);
    if (x.stage && !STAGES.includes(x.stage)) err(w, `stage must be one of ${STAGES.join(', ')}`);
    names(w, x.credit);
    optDate(w + ' date', x.date); optDate(w + ' dueDate', x.dueDate); optUrl(w + ' discussionUrl', x.discussionUrl);
    (x.variations || []).forEach((v, j) => { const vw = `${w} variations[${j}]`; if (!v.title) err(vw, 'needs a title'); names(vw, v.credit); optDate(vw + ' date', v.date); });
  });

  const projectIds = new Set();
  [...list('activeCollaborations').map(p => ['activeCollaborations', p]), ...list('completedCollaborations').map(p => ['completedCollaborations', p])].forEach(([group, p]) => {
    const w = `${group} (${p.id || p.title || '?'})`;
    if (!p.id) err(w, 'needs an id'); else if (projectIds.has(p.id)) err(w, `id "${p.id}" is used twice`);
    projectIds.add(p.id);
    if (!p.title) err(w, 'needs a title');
    if (p.status != null && !STAGES.includes(p.status)) err(w, `status must be null or one of ${STAGES.join(', ')}`);
    optDate(w + ' submissionDeadline', p.submissionDeadline);
    if (/^images\//.test(p.thumbnail || '')) { if (!require('node:fs').existsSync(require('node:path').join(__dirname, '..', p.thumbnail))) err(w + ' thumbnail', `"${p.thumbnail}" is not in the images folder`); }
    else optUrl(w + ' thumbnail', p.thumbnail); optUrl(w + ' discussionUrl', p.discussionUrl); optUrl(w + ' publishedReelUrl', p.publishedReelUrl); optUrl(w + ' exampleReelUrl', p.exampleReelUrl); if (p.exampleVideo && !/^[\w-]{20,80}$/.test(p.exampleVideo)) err(w + ' exampleVideo', 'should be a Drive file ID (the part after /file/d/)'); if (p.contentType != null && (typeof p.contentType !== 'string' || p.contentType.length > 40)) err(w + ' contentType', 'should be a short label like "Instagram Reel"');
    if (p.status === 'published' && !p.publishedReelUrl) err(w, 'is published but has no publishedReelUrl');
    if (p.status === 'casting' && !p.instructions) err(w, 'is casting but has no filming instructions');
    if (p.ideaId && !ideaIds.has(p.ideaId)) err(w, `ideaId "${p.ideaId}" does not match an idea`);
    if (!Array.isArray(p.participatingSpecialists)) err(w, 'participatingSpecialists must be a list');
  });

  list('upcomingDeadlines').forEach((d, i) => {
    const w = `upcomingDeadlines[${i}]`;
    if (!d.id || !d.title) err(w, 'needs an id and title');
    if (!isDate(d.date)) err(w, `date "${d.date}" is not a real YYYY-MM-DD date`);
    optUrl(w + ' url', d.url);
  });

  list('recurringEvents').forEach((e, i) => {
    const w = `recurringEvents[${i}]`;
    if (!e.title) err(w, 'needs a title');
    if (e.weekday != null && !(Number.isInteger(e.weekday) && e.weekday >= 0 && e.weekday <= 6)) err(w, 'weekday must be 0 (Sunday) to 6 (Saturday), or null');
    optUrl(w + ' url', e.url);
  });

  list('waysOfWorking').forEach((x, i) => { const w = `waysOfWorking[${i}]`; if (!x.title) err(w, 'needs a title'); names(w, x.credit); optDate(w + ' date', x.date); });

  const people = new Set();
  if (c.leader) {
    const l = c.leader;
    if (!l.name) err('leader', 'needs a name');
    optImage('leader photo', l.photo); optUrl('leader link', l.link);
    discoLink('leader disco', l.disco);
    if (l.instagram && !/^[A-Za-z0-9._]{1,30}$/.test(String(l.instagram).trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, ''))) err('leader instagram', `"${l.instagram}" is not a valid Instagram handle`);
  }
  list('ideas').forEach(i => { if (i && i.image) optImage(`ideas (${i.id}) image`, i.image); });
  optUrl('reelsTrackerUrl', c.reelsTrackerUrl);
  list('contentCalendar').forEach((x, i) => {
    const w = `contentCalendar[${i}]`;
    if (!x || !x.title) err(w, 'needs a title');
    if (x && !['posted','editing','filming','casting','scheduled','idea'].includes(x.status)) err(w, `status "${x && x.status}" must be posted, editing, filming, casting, scheduled or idea`);
    if (x && x.date) optDate(w + ' date', x.date);
    if (x && x.posted) optDate(w + ' posted', x.posted); // the day it went up, kept apart from the deadline
    if (x) optUrl(w + ' url', x.url);
  });
  // Shot-first B-roll library (Dec 2026): rules and notes are plain words, and every shot is one of the toolkit's six.
  const SHOT_ID = /^bt-c[1-6]$/, words = v => Array.isArray(v) && v.every(w => typeof w === 'string' && w.trim());
  list('brollShotRules').forEach((r, i) => { const w = `brollShotRules[${i}]`;
    if (!r || !SHOT_ID.test(r.shot)) err(w, 'shot must be bt-c1 to bt-c6 (the B-roll toolkit\'s categories)');
    if (r && !(words(r.subject) || words(r.words))) err(w, 'needs subject or words: lists of words'); });
  list('brollNotes').forEach((n, i) => { if (!n || !n.note || !words(n.words)) err(`brollNotes[${i}]`, 'needs a note and a list of words'); });
  list('brollClips').forEach((x, i) => { if (x && x.shot && !SHOT_ID.test(x.shot)) err(`brollClips[${i}]`, 'shot must be bt-c1 to bt-c6'); });
  optUrl('brollFolderUrl', c.brollFolderUrl);
  optUrl('uploadEndpoint', c.uploadEndpoint);
  if ('mentorPasswordHash' in c) err('mentorPasswordHash', 'remove it: this file is public, so it never holds a password or a hash of one. Only the Creators Club script checks passwords.');
  if (Array.isArray(c.ideas) && c.ideas.length) err('ideas', 'the Idea Bank is creators-only: keep ideas in the "Creators Club ideas" sheet, not in this public file.');
  if (c.uploadEndpoint && !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.uploadEndpoint)) err('uploadEndpoint', 'should be the Apps Script web app URL ending in /exec');
  const brollIds = new Set(list('brollCategories').map(x => x && x.id));
  list('brollClips').forEach((x, i) => {
    const w = `brollClips[${i}]`;
    if (!x || !x.title) err(w, 'needs a title');
    if (x && !brollIds.has(x.category)) err(w, `category "${x && x.category}" is not in brollCategories`);
    if (x) { optUrl(w + ' url', x.url); optImage(w + ' thumbnail', x.thumbnail); }
  });
  list('brollFolders').forEach((f, i) => { const w = `brollFolders[${i}]`; if (!f || !f.name) err(w, 'needs a name'); else optUrl(w + ' url', f.url); });
  list('brollWanted').forEach((x, i) => { if (x && x.category && !brollIds.has(x.category)) err(`brollWanted[${i}]`, `category "${x.category}" is not in brollCategories`); });
  list('featuredSpecialists').forEach((p, i) => {
    const w = `featuredSpecialists[${i}]`;
    const n = typeof p === 'string' ? p : p && p.name;
    if (!n) { err(w, 'needs a name'); return; }
    if (people.has(n.toLowerCase())) err(w, `"${n}" is listed twice`);
    people.add(n.toLowerCase());
    if (typeof p === 'object') discoLink(`${w} disco`, p.disco);
    if (p && p.region && !['East', 'Central', 'West'].includes(p.region)) err(w + ' region', `"${p.region}" must be East, Central or West`);
    if (typeof p === 'object') { optImage(w + ' photo', p.photo); optUrl(w + ' link', p.link); }
    if (p && p.instagram) {
      const h = String(p.instagram).trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
      if (!/^[A-Za-z0-9._]{1,30}$/.test(h)) err(w + ' instagram', `"${p.instagram}" is not a valid Instagram handle`);
    }
  });

  list('resources').forEach((r, i) => { if (!r.label) err(`resources[${i}]`, 'needs a label'); optUrl(`resources[${i}] url`, r.url); if (r.page && !/^[\w-]+\.html(\?[\w=&-]*)?$/.test(r.page)) err(`resources[${i}] page`, 'should be a page in this site, like reels.html'); });
  scrapbook(c, err, isUrl);
  return errors;
}

/* Chapter 6, The Huddle: what the Squad said goes in only once Taylor has approved it, so every line names who said it
   (First L.), is either word for word (quote) or retold (told), never both, and carries no links or handles. A caption
   line belongs to a photo on its own page; a before and after needs two piles; postcards say where from and whose. */
function huddle(c, err, ID) {
  const h = c.huddle; if (!h) return;
  const deep = x => [].concat(...(x || []).map(y => Array.isArray(y) ? deep(y) : [y]));
  const BY = /^[A-Z][a-zA-Z'’-]+( [A-Z]\.)?$/, TONES = ['peach', 'linen', 'teal', 'lavender'];
  const line = (w, l, own) => {
    if (!l || !BY.test(String(l.by || ''))) err(w, 'needs "by": a first name and last initial, like "Laura C."');
    if (!l.quote === !l.told) err(w, 'needs either a quote (word for word) or told (retold), not both');
    if (/https?:|www\.|@\w|disco\.co|drive\.google/i.test(`${l.quote || ''} ${l.told || ''}`)) err(w, 'has a link or a handle: lines carry words only');
    if (l.photo && !own.includes(l.photo)) err(w, `is a caption for ${l.photo}, which isn't a photo in this story`);
    if (l.date && !/^\d{4}-\d{2}-\d{2}$/.test(l.date)) err(w, 'date must look like 2026-04-04');
    if (l.likes != null && !(Number.isInteger(l.likes) && l.likes > 0)) err(w, 'likes must be a whole number above 0');
  };
  (h.sections || []).forEach((s, i) => {
    const w = `huddle.sections[${i}] (${s.id || '?'})`, own = deep(s.photos);
    if (!s.id || !s.title) err(w, 'needs an id and a title');
    if (s.tone && !TONES.includes(s.tone)) err(w, `tone must be one of ${TONES.join(', ')}`);
    if (s.intro != null && (typeof s.intro !== 'string' || /[“"]|https?:/.test(s.intro))) err(w, 'intro is one neutral sentence: no quotes or links');
    if (s.pair && ((s.photos || []).length < 2 || !Array.isArray(s.pair))) err(w, 'pair needs two labels and at least two piles of photos');
    Object.keys(s.labels || {}).forEach(id => { if (!own.includes(id)) err(w, `labels ${id}, which isn't a photo in this story`); });
    (s.lines || []).forEach((l, j) => line(`${w} line ${j + 1}`, l, own));
    (s.postcards || []).forEach((p, j) => {
      const pw = `${w} postcard ${j + 1}`;
      if (!p.from || !BY.test(String(p.by || ''))) err(pw, 'needs "from" (city and state) and "by" (First L.)');
      if (p.date && !/^\d{4}-\d{2}-\d{2}$/.test(p.date)) err(pw, 'date must look like 2026-04-04');
      (p.lines || []).forEach((l, k) => line(`${pw} line ${k + 1}`, l, deep(p.photos)));
    });
  });
  Object.entries(c.photoTurns || {}).forEach(([id, deg]) => {
    if (!ID.test(id)) err(`photoTurns "${id}"`, 'is not a Photo Bucket ID');
    if (![90, 180, 270].includes(deg)) err(`photoTurns ${id}`, 'turns by 90, 180 or 270 degrees (clockwise)');
  });
}

/* The Squad Scrapbook: the photos a chapter picks are references to approved records, never copies. Each photo is
   picked for one chapter only, a featured memory uses a photo from its own section, every section link is unique
   (deep links stay stable when chapters move), and every Memory Lane history entry or clipping keeps its source. */
function scrapbook(c, err, isUrl) {
  const ID = /^(sc|pb|dr)-[a-f0-9]{12}$/, picked = new Map(), links = new Map();
  const chapters = [['abcExpo', 'ABC Kids Expo 2026'], ['everydayJoys', 'Little Everyday Joys'], ['memoryLane', 'Memory Lane'], ['huddle', 'The Huddle']];
  chapters.forEach(([key, name]) => {
    const ch = c[key]; if (!ch) return;
    const deep = x => [].concat(...(x || []).map(y => Array.isArray(y) ? deep(y) : [y]));
    const mine = new Set([...(ch.sections || []).flatMap(s => [...deep(s.photos), ...(s.postcards || []).flatMap(p => deep(p.photos))]), ...(ch.held || [])]);
    mine.forEach(id => {
      if (!ID.test(String(id))) err(`${key} photo "${id}"`, 'is not a Photo Bucket ID (dr-, pb- or sc- and 12 letters or numbers)');
      else if (picked.has(id)) err(`${key} photo ${id}`, `is already picked for ${picked.get(id)}: a photo belongs to one chapter`);
      else picked.set(id, name);
    });
    (ch.sections || []).forEach((s, i) => {
      const w = `${key}.sections[${i}]`;
      if (s.feature && s.feature.photo && !(s.photos || []).flat().includes(s.feature.photo)) err(w, `feature photo ${s.feature.photo} must be one of this section's photos`);
    });
    [...(ch.sections || []), ...(ch.eras || []), ...(ch.babyquip ? [ch.babyquip] : []), ...(ch.closing ? [ch.closing] : [])].forEach(s => {
      if (!s.id) return; if (links.has(s.id)) err(`${key} section "${s.id}"`, `is also used in ${links.get(s.id)}: each link must be unique`); links.set(s.id, key);
    });
  });
  huddle(c, err, ID);
  const ml = c.memoryLane; if (!ml) return;
  // Achievements & Milestones only point to records: each id must be one, and each record's id unique.
  const recs = new Map();
  const rec = (id, w) => { if (!id) return; if (recs.has(id)) err(`memoryLane record "${id}"`, `is used twice (${recs.get(id)} and ${w}): ids must be unique`); else recs.set(id, w); };
  (ml.eras || []).forEach(e => (e.entries || []).forEach((x, j) => rec(x.id, `${e.id} entry ${j + 1}`)));
  (ml.headlines || []).forEach((h, i) => rec(h.id, `headlines[${i}]`)); ((ml.motherfund || {}).steps || []).forEach((st, i) => rec(st.id, `motherfund step ${i + 1}`));
  if (ml.babyquip) rec(ml.babyquip.id, 'babyquip');
  (ml.achievements || []).forEach((a, i) => {
    const w = `memoryLane achievements[${i}]`; if (!a.kind || !a.headline) err(w, 'needs a kind and a headline');
    const ids = [].concat(a.from || []); if (!ids.length) err(w, 'needs "from": the id of the timeline entry, clipping, MotherFund step or front page it comes from');
    ids.forEach(id => { if (!recs.has(id)) err(w, `"from" names "${id}", which no timeline entry, clipping, MotherFund step or front page has as its id`); });
  });
  const src = (w, x) => { if (!x || !isUrl(x.url)) err(w, 'needs a full https:// link to its source'); if (x && !x.date && !x.dateNote) err(w, 'needs a date, or a dateNote saying why there isn’t one'); };
  (ml.eras || []).forEach(e => (e.entries || []).forEach((x, j) => {
    const w = `memoryLane ${e.id} entry ${j + 1} (${x.when || '?'})`;
    if (!(x.src || []).length && !x.link) err(w, 'needs a source (src) or a link to our own chapter');
    (x.src || []).forEach((y, k) => src(`${w} source ${k + 1}`, y));
    if (x.quote && String(x.quote.text).split(/\s+/).length >= 15) err(w, 'quote must be under 15 words');
    if (x.quote && !x.quote.by) err(w, 'quote needs a "by"');
  }));
  [...(ml.headlines || []).map((x, i) => [`memoryLane headlines[${i}]`, x]), ...(ml.archive || []).map((x, i) => [`memoryLane archive[${i}]`, x]), ...((ml.babyquip || {}).src || []).map((x, i) => [`memoryLane babyquip source ${i + 1}`, x])].forEach(([w, x]) => src(w, x));
  if (/\$\s?\d|million|valuation|purchase price/i.test(JSON.stringify({ e: ml.eras, b: ml.babyquip, h: ml.headlines, a: ml.archive, w: ml.achievements }))) err('memoryLane', 'mentions money or deal terms: leave acquisition terms out');
}

module.exports = { validate, load };

if (require.main === module) {
  const errors = validate(load());
  if (errors.length) { console.error(`content.js has ${errors.length} problem(s):\n- ${errors.join('\n- ')}`); process.exit(1); }
  console.log('content.js looks good.');
}
