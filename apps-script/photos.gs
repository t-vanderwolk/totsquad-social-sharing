/* ---------- Photo Bucket (photos.html) ----------
   A community archive first, a creative resource second. One folder, one sheet, one gallery.

   Drive: one folder, "Photo Bucket", at the top of the shared drive "Creators Club (for Baby Specialists)", next to the
   B-Roll Library. Private to shared-drive members, never link-shared. Every photo lives there (subfolders inside it are
   read too, e.g. Photo Bucket / squad-cup). Files are never moved, copied, renamed or deleted by this script.
   Sheet "Photo Bucket index" (inside Photo Bucket):
     Photos             one row per photo, keyed by a stable photo ID. This is where photos are organized and approved.
     Manifest staging   where the manifest CSV is imported. importPhotoManifest() copies NEW rows to Photos; rows already
                        on Photos are never changed, so a re-import keeps every edit.
   Indexing is automatic: whenever the gallery is rebuilt (at most every 3 minutes, and on Refresh from Drive), images in
   Photo Bucket that aren't linked yet are matched to their row (manifest: file name and size, else SHA-256 fingerprint;
   submissions: the photo ID in the file's description). An image that matches nothing gets its own Pending row.
   A file is linked to one row at most, so nothing is indexed twice.

   Two separate decisions per photo, both in the sheet:
     Gallery   Pending | Approved | Declined | Excluded | Duplicate   (only Approved shows)
     Category  one of the five, or Uncategorized (an approved archive photo with no confirmed category: under All only)
     Usage     Community archive only (the default) | Creators Club content | Marketing and website
   Approving a photo for the gallery never changes its usage. A new file is always Pending and Community archive only.
   Launch (Taylor, Dec 1, 2026): the Squad Cup archive went live all at once with approveSquadCupArchive(), which approves
   the manifest's 306 gallery candidates and nothing else. Submissions and other new files keep the normal review.

   Who sees what (Taylor's decision, Nov 30, 2026: the Photo Bucket is for the whole Squad, not a Creators Club benefit):
   anyone can browse approved photos and add photos, with no sign-in. Signed out, names show as "First L."; signed-in
   members see full names. Only Approved photos are ever listed or previewed. Disco can't tell the page who is viewing
   (checked Nov 30: it loads the plain page URL), so this is open to anyone with the page or script address.
   photo-start lands the photo in Photo Bucket with a Pending row. The page never gets a Drive file ID or link; coordinators alone get the Drive link to an
   original, and Drive still checks their access. Previews are fetched by this script with its own access and sent as
   image data, so no file is ever shared "anyone with the link". */
const PHOTO_CATS = [['meet-the-squad', 'Meet the Squad'], ['welcome-hours', 'Welcome Hours'], ['scavenger-hunts', 'Scavenger Hunts'], ['squad-cup', 'Squad Cup'], ['behind-the-scenes', 'Behind the Scenes']];
const PHOTO_UNCAT = 'Uncategorized'; // archive photos without a confirmed category: shown under All until one is picked
const PHOTO_PORTRAIT = 'Hub profile photo'; // the Source of a Specialist portrait: Meet the Squad shows these as its yearbook
const PHOTO_TEAM_PORTRAIT = 'Team portrait'; // the Source of a Tot Squad team portrait (The Inner Squad): in the yearbook just the same
const photoIsPortrait = source => sameName(source, PHOTO_PORTRAIT) || sameName(source, PHOTO_TEAM_PORTRAIT);
const galleryCat = label => photoCatSlug(label) || (sameName(label, PHOTO_UNCAT) ? 'uncategorized' : ''); // what the gallery shows
const PHOTO_GALLERY = ['Pending', 'Approved', 'Declined', 'Excluded', 'Duplicate'];
const PHOTO_USAGE = [['community-archive', 'Community archive only'], ['creators-content', 'Creators Club content'], ['marketing', 'Marketing and website']];
const PHOTO_COLS = [
  ['photoId', 'Photo ID'], ['gallery', 'Gallery'], ['category', 'Category'], ['caption', 'Caption'], ['uploader', 'Shared by'],
  ['region', 'Team'], ['postedDate', 'Posted'], ['usage', 'Usage'], ['usageNote', 'Usage note'], ['flags', 'Review flags'],
  ['suggestion', 'Suggested review'], ['categoryHint', 'Category hint'], ['categoryReason', 'Why this category'], ['reviewNote', 'Review note'],
  ['reviewedBy', 'Reviewed by'], ['rights', 'Rights'], ['source', 'Source'], ['fileName', 'File name'], ['driveFileId', 'Drive file ID'],
  ['captionOriginal', 'Original post'], ['sourceChannel', 'Hub channel'], ['sourceUrl', 'Hub link'], ['postId', 'Hub post'],
  ['sha256', 'Fingerprint (SHA-256)'], ['bytes', 'Bytes'], ['width', 'Width'], ['height', 'Height'], ['duplicateOf', 'Duplicate of'],
  ['excludeReason', 'Excluded because'], ['added', 'Added']
];
const MANIFEST_KEYS = ['photoId', 'fileName', 'uploader', 'caption', 'captionOriginal', 'sourceChannel', 'sourceUrl', 'postId', 'postedDate', 'region',
  'category', 'confidence', 'categoryReason', 'categoryHint', 'sha256', 'bytes', 'width', 'height', 'duplicateOf', 'reviewStatus', 'reviewFlags', 'excludeReason'];
const PHOTO_ID = /^(sc|pb|dr)-[a-f0-9]{12}$/; // sc = Squad Cup archive (manifest), pb = submitted on the page, dr = found in Drive
/* Sizes measured on the 306 archive photos, Nov 30: a 400 px preview is 35 KB of data typically, 94 KB at most as JPEG
   (a dozen = about 0.4 MB); 1200 px for the larger view keeps it about 0.2 MB. */
/* Speed (Dec 1, 2026): visitors always get the saved gallery list and ready-made previews; nothing on their path
   waits on Drive. warmPhotoBucket(), scheduled every 10 minutes, reads the index sheet and rebuilds the list when
   anything the gallery shows changed (and at least hourly, for files added or removed in Drive) (an approval, a category, a caption shows within about 10 minutes, no cache clearing),
   and makes any missing previews. Approving from the editor or "Refresh from Drive" still shows changes at once. */
const PHOTO_THUMB = 400, PHOTO_FULL = 1200, PHOTO_BATCH = 12, PHOTO_TTL = 21600, PHOTO_THUMB_TTL = 21600;
const PHOTO_MAX_BYTES = 25 * 1024 * 1024;
const PHOTO_FOLDER_NAME = 'Photo Bucket', PHOTO_STAGING = 'Manifest staging';
const ARCHIVE_RIGHTS = 'Posted by the uploader in the Tot Squad Hub (Squad Cup channels). Community archive only.';

const photoCatSlug = label => (PHOTO_CATS.find(c => sameName(c[1], label) || c[0] === String(label || '').trim()) || [''])[0];
const photoCatLabel = slug => (PHOTO_CATS.find(c => c[0] === slug || sameName(c[1], slug)) || ['', ''])[1];
const photoUsageSlug = label => (PHOTO_USAGE.find(u => sameName(u[1], label) || u[0] === String(label || '').trim()) || PHOTO_USAGE[0])[0]; // anything unclear = the most limited use
const nfc = s => String(s == null ? '' : s).normalize('NFC').trim();
function photoProps() {
  const p = PropertiesService.getScriptProperties(), folder = p.getProperty('PHOTO_FOLDER'), sheet = p.getProperty('PHOTO_SHEET_ID');
  return folder && sheet ? { folder: folder, sheet: sheet } : null;
}
function photoBook() { const p = photoProps(); if (!p) throw new Error('Run setupPhotoBucket() first.'); return SpreadsheetApp.openById(p.sheet); }
function photoSheet() {
  RUN.photoSheet = RUN.photoSheet || (() => { const ss = photoBook(); const sh = ss.getSheetByName('Photos') || ss.insertSheet('Photos'); ensureHeaders(sh, PHOTO_COLS); return sh; })();
  return RUN.photoSheet;
}
function photoRows() { return readTable(photoSheet(), PHOTO_COLS).filter(r => PHOTO_ID.test(r.photoId)); }

/* ----- One-time setup (run from the Apps Script editor). Uses the Photo Bucket folder that already exists (it finds it by
   name at the top of the shared drive), creates it only if it's missing, and makes the index sheet inside it. Safe to run again. */
function setupPhotoBucket() {
  const folder = childFolder(DriveApp.getFolderById(ROOTS.collab), PHOTO_FOLDER_NAME);
  const props = PropertiesService.getScriptProperties();
  let ss = null; const had = props.getProperty('PHOTO_SHEET_ID');
  if (had) { try { ss = SpreadsheetApp.openById(had); } catch (err) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('Photo Bucket index');
    ss.getSheets()[0].setName('Photos'); ss.insertSheet(PHOTO_STAGING);
    DriveApp.getFileById(ss.getId()).moveTo(folder);
    props.setProperty('PHOTO_SHEET_ID', ss.getId());
  }
  props.setProperty('PHOTO_FOLDER', folder.getId());
  RUN.photoSheet = null;
  const sh = photoSheet(); sh.setFrozenRows(1);
  statusList(sh, PHOTO_COLS, 'gallery', PHOTO_GALLERY);
  statusList(sh, PHOTO_COLS, 'category', PHOTO_CATS.map(c => c[1]).concat(PHOTO_UNCAT));
  statusList(sh, PHOTO_COLS, 'usage', PHOTO_USAGE.map(u => u[1]));
  if (!ss.getSheetByName(PHOTO_STAGING)) ss.insertSheet(PHOTO_STAGING);
  console.log('Photo Bucket ready. Folder: https://drive.google.com/drive/folders/' + folder.getId() + ' · Index sheet: https://docs.google.com/spreadsheets/d/' + ss.getId());
  return { folder: folder.getId(), sheet: ss.getId() };
}

/* ----- Drive (REST, shared drives included). Read-only: listing and previews. ----- */
const PHOTO_FILE_FIELDS = 'id,name,size,sha256Checksum,mimeType,description,imageMediaMetadata(width,height)';
// Images in Photo Bucket and the folders inside it (two levels down: Photo Bucket / squad-cup / …).
function photoDriveFiles(folderId) {
  const out = []; let level = [folderId];
  for (let depth = 0; depth < 3 && level.length; depth++) {
    const next = [];
    level.forEach(id => {
      driveList("'" + id + "' in parents and trashed = false and mimeType contains 'image/'", PHOTO_FILE_FIELDS, 5000).forEach(f => out.push(f));
      if (depth < 2) driveList("'" + id + "' in parents and trashed = false and mimeType = '" + FOLDER_MIME + "'", 'id,name', 200).forEach(f => next.push(f.id));
    });
    level = next;
  }
  return out;
}

/* ----- Sheet helpers: whole-block writes (one call), never cell by cell ----- */
function appendObjects(sheet, cols, objs) {
  if (!objs.length) return;
  const idx = headerIndex(sheet, cols), width = Math.max(sheet.getLastColumn(), 1);
  const rows = objs.map(o => { const a = new Array(width).fill(''); Object.keys(o).forEach(k => { if (idx[k]) a[idx[k] - 1] = o[k]; }); return a; });
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, width).setValues(rows);
}
function setColumn(sheet, cols, key, byRow) {
  const at = headerIndex(sheet, cols)[key], last = sheet.getLastRow(); if (!at || last < 2 || !Object.keys(byRow).length) return;
  const range = sheet.getRange(2, at, last - 1, 1), vals = range.getValues();
  Object.keys(byRow).forEach(r => { vals[Number(r) - 2][0] = byRow[r]; });
  range.setValues(vals);
}
// Rewrites whole rows in one read and one write. updates = { rowNumber: { key: value } }; other cells keep their values.
function updateRows(sheet, cols, updates) {
  const nums = Object.keys(updates).map(Number); if (!nums.length) return;
  const idx = headerIndex(sheet, cols), width = Math.max(sheet.getLastColumn(), 1), first = Math.min.apply(null, nums), last = Math.max.apply(null, nums);
  const range = sheet.getRange(first, 1, last - first + 1, width), vals = range.getValues();
  nums.forEach(n => Object.keys(updates[n]).forEach(k => { if (idx[k]) vals[n - first][idx[k] - 1] = updates[n][k]; }));
  range.setValues(vals);
}
function stagingRows() {
  const staging = photoBook().getSheetByName(PHOTO_STAGING);
  const head = staging && staging.getLastRow() ? staging.getRange(1, 1, 1, Math.max(staging.getLastColumn(), 1)).getValues()[0].map(String) : [];
  if (head.indexOf('photoId') < 0 || head.indexOf('fileName') < 0) return null;
  return readTable(staging, MANIFEST_KEYS.map(k => [k, k])).filter(m => PHOTO_ID.test(String(m.photoId).trim()) && m.reviewStatus !== 'missing' && m.fileName);
}

/* ----- Import (run from the editor). Safe to run again and again. ----- */
function importPhotoManifest() {
  const props = photoProps(); if (!props) throw new Error('Run setupPhotoBucket() first.');
  const staged = stagingRows(); if (!staged) throw new Error('Import photo-bucket-manifest.csv into the "' + PHOTO_STAGING + '" tab first (File > Import > Replace current sheet).');
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh = photoSheet(), rows = photoRows(), have = {}; rows.forEach(r => { have[r.photoId] = true; });
    const fresh = [], seen = {}; let kept = 0;
    staged.forEach(m => {
      const id = String(m.photoId).trim();
      if (have[id]) { kept++; return; } // already on Photos: never changed, so every review edit stays
      if (seen[id]) return; seen[id] = true;
      const gallery = m.reviewStatus === 'excluded' ? 'Excluded' : m.reviewStatus === 'duplicate' ? 'Duplicate' : 'Pending';
      fresh.push({ photoId: id, gallery: gallery, category: m.confidence === 'high' ? photoCatLabel(photoCatSlug(m.category)) : '', categoryHint: m.confidence === 'high' ? '' : (m.category || m.categoryHint || ''),
        caption: text(m.caption).slice(0, 500), uploader: clean(m.uploader), region: clean(m.region), postedDate: isoDay(m.postedDate), usage: PHOTO_USAGE[0][1],
        flags: text(m.reviewFlags), suggestion: text(m.reviewStatus), categoryReason: text(m.categoryReason), rights: ARCHIVE_RIGHTS, source: 'Squad Cup archive',
        fileName: nfc(m.fileName), captionOriginal: text(m.captionOriginal).slice(0, 2000), sourceChannel: clean(m.sourceChannel), sourceUrl: String(m.sourceUrl || '').slice(0, 300),
        postId: text(m.postId), sha256: String(m.sha256 || '').toLowerCase(), bytes: Number(m.bytes) || '', width: Number(m.width) || '', height: Number(m.height) || '',
        duplicateOf: text(m.duplicateOf), excludeReason: text(m.excludeReason), added: new Date() });
    });
    // Images found in Drive before the manifest came in got their own Pending row (dr-…). The manifest row takes that row
    // over (same file, same row): all of it if nobody has edited the row yet, otherwise only its blank cells, so edits stay.
    const dr = rows.filter(r => /^dr-/.test(r.photoId)), untouched = r => sameName(r.gallery, 'Pending') && !r.category && !r.caption && !r.reviewNote && !r.reviewedBy && photoUsageSlug(r.usage) === 'community-archive';
    const takeover = {}; let merged = 0;
    const toAdd = fresh.filter(m => {
      const r = dr.find(x => !takeover[x._row] && ((nfc(x.fileName) === m.fileName && String(x.bytes) === String(m.bytes) && (!x.sha256 || !m.sha256 || x.sha256 === m.sha256)) || (m.sha256 && x.sha256 === m.sha256)));
      if (!r) return true;
      if (untouched(r)) takeover[r._row] = Object.assign({}, m, { driveFileId: r.driveFileId });
      else { const fill = { photoId: m.photoId, source: m.source }; Object.keys(m).forEach(k => { if (!(k in fill) && k !== 'gallery' && k !== 'usage' && r[k] === '' && m[k] !== '') fill[k] = m[k]; }); takeover[r._row] = fill; merged++; }
      return false;
    });
    updateRows(sh, PHOTO_COLS, takeover);
    appendObjects(sh, PHOTO_COLS, toAdd);
    const ix = indexPhotoBucket(props, photoDriveFiles(props.folder));
    photoRefresh();
    const out = { added: fresh.length, kept: kept, tookOverDriveRows: Object.keys(takeover).length - merged, mergedIntoEditedRows: merged, linked: ix.linked, alreadyLinked: ix.already, notInDrive: ix.missing.length, newFromDrive: ix.added, hashMismatch: ix.mismatch };
    console.log('Photo Bucket import: ' + JSON.stringify(out));
    if (ix.missing.length) console.log('In the manifest but not in Photo Bucket yet (first 20): ' + ix.missing.slice(0, 20).join(', '));
    if (ix.mismatch.length) console.log('Same name and size but a different fingerprint, left unlinked: ' + ix.mismatch.join(', '));
    return out;
  } finally { lock.releaseLock(); }
}
/* Links images in Photo Bucket to their rows. Never moves or changes a file.
   1. a submission: the photo ID in the file's description
   2. a manifest row: same file name and size (the fingerprint must agree when Drive has one), else the SHA-256 fingerprint
   3. anything else gets its own Pending row (dr-…), unless it belongs to a manifest row still waiting in the staging tab.
   A file is linked to one row at most, and a row to one file, so nothing is indexed twice. */
function indexPhotoBucket(props, files) {
  const sh = photoSheet(), rows = photoRows(), taken = {};
  rows.forEach(r => { if (r.driveFileId) taken[r.driveFileId] = true; });
  const writes = {}, missing = [], mismatch = []; let linked = 0, already = 0;
  const byName = {}, bySha = {};
  files.forEach(f => { const k = nfc(f.name) + '|' + f.size; (byName[k] = byName[k] || []).push(f); if (f.sha256Checksum) { const h = f.sha256Checksum.toLowerCase(); (bySha[h] = bySha[h] || []).push(f); } });
  const free = list => (list || []).find(f => !taken[f.id]);
  const claim = (r, f) => { taken[f.id] = true; writes[r._row] = f.id; r.driveFileId = f.id; linked++; };
  files.forEach(f => { // 1. submissions
    const m = String(f.description || '').match(/Photo Bucket submission ((?:pb)-[a-f0-9]{12})/); if (!m || taken[f.id]) return;
    const r = rows.find(x => x.photoId === m[1] && !x.driveFileId); if (r) claim(r, f);
  });
  rows.forEach(r => { // 2. manifest rows
    if (r.driveFileId) { if (writes[r._row] === undefined) already++; return; }
    if (r.source !== 'Squad Cup archive') return;
    const same = byName[nfc(r.fileName) + '|' + r.bytes] || [];
    if (r.sha256 && same.some(x => x.sha256Checksum && x.sha256Checksum.toLowerCase() !== r.sha256)) mismatch.push(r.fileName);
    let f = free(same.filter(x => !r.sha256 || !x.sha256Checksum || x.sha256Checksum.toLowerCase() === r.sha256));
    if (!f && r.sha256) f = free(bySha[r.sha256]);
    if (f) claim(r, f); else missing.push(r.fileName);
  });
  setColumn(sh, PHOTO_COLS, 'driveFileId', writes);
  // 3. images nobody has a row for (added straight to Drive): their own Pending row, never shown until approved.
  const waiting = {}; (stagingRows() || []).forEach(m => { if (!rows.some(r => r.photoId === String(m.photoId).trim())) { waiting[nfc(m.fileName) + '|' + m.bytes] = true; if (m.sha256) waiting[String(m.sha256).toLowerCase()] = true; } });
  const mismatched = {}; mismatch.forEach(n => { mismatched[nfc(n)] = true; });
  const extra = files.filter(f => !taken[f.id] && !/Photo Bucket submission pb-/.test(f.description || '') && !waiting[nfc(f.name) + '|' + f.size] && !(f.sha256Checksum && waiting[f.sha256Checksum.toLowerCase()]));
  appendObjects(sh, PHOTO_COLS, extra.map(f => ({ photoId: 'dr-' + sha(f.id).slice(0, 12), gallery: 'Pending', usage: PHOTO_USAGE[0][1], suggestion: 'needs-review',
    flags: mismatched[nfc(f.name)] ? 'same name as a manifest photo but different bytes' : '', source: 'Added in Drive', fileName: nfc(f.name), driveFileId: f.id,
    sha256: String(f.sha256Checksum || '').toLowerCase(), bytes: Number(f.size) || '', width: (f.imageMediaMetadata || {}).width || '', height: (f.imageMediaMetadata || {}).height || '', added: new Date() })));
  return { linked: linked, already: already, missing: missing, mismatch: mismatch, added: extra.length };
}
// Coordinators: Refresh from Drive (admin-photos), or run from the editor. Indexes new images and shows sheet changes now.
function refreshPhotoBucket() {
  const props = photoProps(); if (!props) return { ok: false, error: 'The Photo Bucket isn’t set up yet.' };
  const ix = indexPhotoBucket(props, photoDriveFiles(props.folder)); photoRefresh();
  const rows = photoRows();
  return { ok: true, linked: ix.linked, newFromDrive: ix.added, notInDrive: ix.missing.length, approved: rows.filter(r => sameName(r.gallery, 'Approved')).length,
    needsCategory: rows.filter(r => sameName(r.gallery, 'Approved') && !photoCatSlug(r.category)).length };
}

/* ----- Launch (run once from the editor, Taylor's decision Dec 1, 2026): the whole Squad Cup archive goes live at once.
   Approves every archive row the manifest marked as a gallery candidate (ready-for-review or needs-review: 306 photos) with
   the manifest's category, or Uncategorized when it had none. Excluded files and duplicates stay out. Usage is set to
   Community archive only: being in the gallery never clears a photo for content. Only archive rows still Pending change,
   so a photo already approved, declined or recategorized keeps that decision; submissions (pb-) and other new files (dr-)
   keep the normal review. Safe to run again. */
function approveSquadCupArchive() {
  if (!photoProps()) throw new Error('Run setupPhotoBucket() first.');
  const sh = photoSheet(), manifest = {}, updates = {}, byCat = {}, keep = { approved: 0, other: 0 };
  statusList(sh, PHOTO_COLS, 'category', PHOTO_CATS.map(c => c[1]).concat(PHOTO_UNCAT));
  const staged = stagingRows(); if (!staged) throw new Error('Import the manifest into "' + PHOTO_STAGING + '" first.');
  staged.forEach(m => { manifest[String(m.photoId).trim()] = m; });
  const rows = photoRows(); let candidates = 0, noFile = 0;
  rows.forEach(r => {
    const m = manifest[r.photoId];
    if (!/^sc-/.test(r.photoId) || !m || ['ready-for-review', 'needs-review'].indexOf(String(m.reviewStatus).trim()) < 0) return;
    candidates++; if (!r.driveFileId) noFile++;
    if (!sameName(r.gallery, 'Pending')) { keep[sameName(r.gallery, 'Approved') ? 'approved' : 'other']++; return; }
    const category = photoCatLabel(photoCatSlug(r.category)) || photoCatLabel(photoCatSlug(m.category)) || PHOTO_UNCAT;
    updates[r._row] = { gallery: 'Approved', category: category, usage: PHOTO_USAGE[0][1], reviewNote: 'Squad Cup archive: approved for the gallery at launch, Dec 1, 2026', reviewedBy: 'Taylor (archive launch)' };
    byCat[category] = (byCat[category] || 0) + 1;
  });
  updateRows(sh, PHOTO_COLS, updates); photoRefresh();
  const out = { candidates: candidates, approvedNow: Object.keys(updates).length, alreadyApproved: keep.approved, leftAsDecided: keep.other, byCategory: byCat, notInPhotoBucketYet: noFile };
  console.log('Squad Cup archive: ' + JSON.stringify(out));
  return out;
}

/* ----- Gallery (everyone; full names for signed-in members) ----- */
const PHOTO_CACHE = 'photo-library-v1';
// Anything up to 90 KB is one cache entry ('=' + value), so ~460 previews stay well inside the cache; bigger values go in parts.
function cachePutBig(key, s, ttl) {
  const cache = CacheService.getScriptCache(), parts = [];
  if (s.length <= 90000) { cache.put(key, '=' + s, ttl); return; }
  for (let i = 0; i < s.length; i += 90000) parts.push(s.slice(i, i + 90000));
  if (parts.length > 20) return;
  parts.forEach((p, i) => cache.put(key + '-' + i, p, ttl)); cache.put(key, String(parts.length), ttl);
}
function cacheGetBig(key, v) {
  const cache = CacheService.getScriptCache(); if (v === undefined) v = cache.get(key);
  if (v == null) return null; if (v.charAt(0) === '=') return v.slice(1);
  const n = Number(v || 0); if (!n) return null;
  let s = ''; for (let i = 0; i < n; i++) { const p = cache.get(key + '-' + i); if (p == null) return null; s += p; }
  return s;
}
function photoRefresh() { const c = CacheService.getScriptCache(); c.removeAll([PHOTO_CACHE, PHOTO_CACHE + '-index', PHOTO_CACHE + '-ver', PHOTO_CACHE + '-fresh']); }
// A fingerprint of everything the gallery shows from the index sheet (Drive's "last edited" time for a Sheet can lag
// by many minutes, so the sheet itself is read: about a second).
function photoSheetVersion() {
  return sha(JSON.stringify(photoRows().map(r => [r.photoId, r.gallery, r.category, r.caption, r.uploader, r.region, String(r.postedDate), r.usage, r.driveFileId, r.source])));
}
// Shown: rows marked Approved, with one of the five categories or Uncategorized, whose file is in Photo Bucket right now.
// One card per image: a second row pointing at the same file or the same fingerprint is left out.
function readPhotoLibrary(props) {
  const files = photoDriveFiles(props.folder), here = {}; files.forEach(f => { here[f.id] = true; });
  let rows = photoRows();
  const known = {}; rows.forEach(r => { if (r.driveFileId) known[r.driveFileId] = true; });
  if (files.some(f => !known[f.id])) { // automatic indexing: new images get linked or a Pending row, never shown on their own
    const lock = LockService.getScriptLock();
    if (lock.tryLock(10000)) { try { indexPhotoBucket(props, files); rows = photoRows(); } finally { lock.releaseLock(); } }
  }
  rows = rows.filter(r => sameName(r.gallery, 'Approved') && galleryCat(r.category) && here[r.driveFileId]);
  const seen = {}; rows = rows.filter(r => { const keys = [r.driveFileId, r.sha256 && 'sha:' + r.sha256].filter(Boolean); if (keys.some(k => seen[k])) return false; keys.forEach(k => { seen[k] = true; }); return true; });
  // Newest first; photos without a date (the Specialist portraits) after them, A to Z by name.
  rows.sort((a, b) => String(isoDay(b.postedDate)).localeCompare(String(isoDay(a.postedDate))) || clean(a.uploader).localeCompare(clean(b.uploader), 'en', { sensitivity: 'base' }) || a.photoId.localeCompare(b.photoId));
  const index = {};
  const photos = rows.map(r => { index[r.photoId] = r.driveFileId; return { id: r.photoId, category: galleryCat(r.category), caption: String(r.caption).slice(0, 500), by: clean(r.uploader), region: clean(r.region), date: isoDay(r.postedDate), usage: photoUsageSlug(r.usage), w: Number(r.width) || 0, h: Number(r.height) || 0, ...(photoIsPortrait(r.source) ? { portrait: true } : {}) }; });
  return { lib: { ok: true, updated: new Date().toISOString(), total: photos.length, batch: PHOTO_BATCH, photos: photos }, index: index };
}
// The saved list when there is one; rebuild = true (the scheduled check found a sheet edit) makes it again.
function photoLibrary(props, rebuild) {
  const hit = cacheGetBig(PHOTO_CACHE), idx = cacheGetBig(PHOTO_CACHE + '-index');
  if (hit && idx && !rebuild) return { json: hit, index: JSON.parse(idx) };
  const ver = photoSheetVersion(), r = readPhotoLibrary(props), json = JSON.stringify(r.lib), cache = CacheService.getScriptCache();
  cachePutBig(PHOTO_CACHE, json, PHOTO_TTL); cachePutBig(PHOTO_CACHE + '-index', JSON.stringify(r.index), PHOTO_TTL);
  cache.put(PHOTO_CACHE + '-ver', ver, PHOTO_TTL); cache.put(PHOTO_CACHE + '-fresh', '1', 3600); // -fresh: rebuilt within the hour
  return { json: json, index: r.index };
}
const photoNotSetUp = () => reply({ ok: false, notSetUp: true, error: 'The Photo Bucket isn’t open yet.' });
function photoLibraryReply(params) {
  const props = photoProps(); if (!props) return photoNotSetUp();
  try {
    const json = photoLibrary(props).json;
    if (isMentor(params && params.key)) return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
    const lib = JSON.parse(json), told = portraitShortNames(lib.photos); lib.public = true;
    lib.photos.forEach(p => { p.by = (p.portrait && told[p.by]) || shortName(p.by); }); // signed out: "First L."
    return reply(lib);
  }
  catch (err) { console.error(err); return reply({ ok: false, error: 'The Photo Bucket couldn’t load from Drive. Try again in a minute.' }); }
}
/* Signed out, the yearbook is still for telling Specialists apart: a portrait whose "First L." another portrait shares
   gets just enough more of the last name ("Sarah Gard.", "Sarah Garz."). Never the whole last name, and every other
   photo keeps "First L.". Full names stay for signed-in members: this reply is open to anyone with the address. */
function portraitShortNames(photos) {
  const last = n => { const w = n.split(/\s+/); return w.length > 1 ? w[w.length - 1] : ''; }, groups = {}, out = {};
  photos.forEach(p => { const n = String(p.by || '').trim(); if (!p.portrait || !last(n)) return; const g = shortName(n).toLowerCase(); (groups[g] = groups[g] || []).indexOf(n) < 0 && groups[g].push(n); });
  Object.keys(groups).forEach(g => {
    const list = groups[g]; if (list.length < 2) return; // a "First L." of their own (or the same full name twice): unchanged
    const shortest = Math.min(...list.map(n => last(n).length)), cut = (n, k) => last(n).slice(0, k).toLowerCase();
    for (let k = 2; k < shortest; k++) if (new Set(list.map(n => cut(n, k))).size === list.length) {
      list.forEach(n => { const ln = last(n); out[n] = n.split(/\s+/)[0] + ' ' + ln.charAt(0).toUpperCase() + ln.slice(1, k) + '.'; }); return;
    }
  });
  return out;
}
// Drive previews, fetched with the script's own access (the files stay private) and sent as image data.
function photoImageData(driveIds, size) {
  const auth = { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, out = {};
  if (!driveIds.length) return out;
  const metas = UrlFetchApp.fetchAll(driveIds.map(id => ({ url: 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?supportsAllDrives=true&fields=thumbnailLink', headers: auth, muteHttpExceptions: true })));
  const want = [];
  metas.forEach((res, i) => {
    let link = ''; try { link = res.getResponseCode() === 200 ? String(JSON.parse(res.getContentText()).thumbnailLink || '') : ''; } catch (err) {}
    if (/^https:\/\/[\w.-]+\.(googleusercontent|google)\.com\//.test(link)) want.push({ id: driveIds[i], url: /=s\d+$/.test(link) ? link.replace(/=s\d+$/, '=s' + size) : link + '=s' + size });
  });
  const imgs = UrlFetchApp.fetchAll(want.map(w => ({ url: w.url, headers: auth, muteHttpExceptions: true })));
  imgs.forEach((res, i) => {
    if (res.getResponseCode() !== 200) return;
    const h = res.getHeaders() || {}, type = String(h['Content-Type'] || h['content-type'] || 'image/jpeg').split(';')[0].trim();
    if (!/^image\/(jpeg|png|webp)$/.test(type)) return;
    const bytes = res.getContent();
    out[want[i].id] = { uri: 'data:' + type + ';base64,' + Utilities.base64Encode(bytes), bytes: bytes.length };
  });
  return out;
}
function photoThumbsReply(params) {
  const props = photoProps(); if (!props) return photoNotSetUp();
  try {
    const lib = photoLibrary(props), index = lib.index, thumbs = {}, need = [];
    const ids = params.first ? JSON.parse(lib.json).photos.slice(0, Math.min(PHOTO_BATCH, Number(params.first) || PHOTO_BATCH)).map(p => p.id) // the first photos of the gallery, asked for alongside the list
      : String(params.ids || '').split(',').map(s => s.trim()).filter(id => PHOTO_ID.test(id)).slice(0, PHOTO_BATCH);
    const saved = CacheService.getScriptCache().getAll(ids.map(id => 'pt1-' + id)); // one cache read for the whole batch
    ids.forEach(id => { if (!index[id]) return; const hit = cacheGetBig('pt1-' + id, saved['pt1-' + id]); if (hit) thumbs[id] = hit; else need.push(id); }); // approved photos only
    const got = photoImageData(need.map(id => index[id]), PHOTO_THUMB);
    need.forEach(id => { const g = got[index[id]]; if (!g) return; thumbs[id] = g.uri; cachePutBig('pt1-' + id, g.uri, PHOTO_THUMB_TTL - Math.floor(Math.random() * 3600)); }); // a PNG's preview can pass 100 KB: stored in parts
    return reply({ ok: true, thumbs: thumbs });
  } catch (err) { console.error(err); return reply({ ok: false, error: 'Previews couldn’t load from Drive. Try again in a minute.' }); }
}
function photoFullReply(params) {
  const props = photoProps(); if (!props) return photoNotSetUp();
  try {
    const id = String(params.id || ''); const index = photoLibrary(props).index;
    if (!PHOTO_ID.test(id) || !index[id]) return reply({ ok: false, error: 'That photo isn’t in the Photo Bucket.' });
    const got = photoImageData([index[id]], PHOTO_FULL)[index[id]];
    return reply({ ok: !!got, src: got ? got.uri : '', original: isCoordinator(params.coord) ? 'https://drive.google.com/file/d/' + index[id] + '/view' : '' }); // coordinators only; Drive still checks access
  } catch (err) { console.error(err); return reply({ ok: false, error: 'The photo couldn’t load from Drive. Try again in a minute.' }); }
}

// Scheduled every 10 minutes (Apps Script editor > Triggers): rebuilds the list after a sheet edit (and hourly) and makes
// any missing previews, so a visitor almost never waits on Drive. Changes nothing in Drive or the sheet beyond indexing.
function warmPhotoBucket() {
  const props = photoProps(); if (!props) return;
  const cache = CacheService.getScriptCache(), changed = !cache.get(PHOTO_CACHE + '-fresh') || cache.get(PHOTO_CACHE + '-ver') !== photoSheetVersion();
  const start = Date.now(), lib = photoLibrary(props, changed), ids = JSON.parse(lib.json).photos.map(p => p.id);
  const have = CacheService.getScriptCache().getAll(ids.map(id => 'pt1-' + id)), need = ids.filter(id => !have['pt1-' + id]);
  let made = 0, bytes = 0;
  for (let i = 0; i < need.length && Date.now() - start < 240000; i += PHOTO_BATCH) {
    const chunk = need.slice(i, i + PHOTO_BATCH), got = photoImageData(chunk.map(id => lib.index[id]), PHOTO_THUMB);
    chunk.forEach(id => { const g = got[lib.index[id]]; if (!g) return; cachePutBig('pt1-' + id, g.uri, PHOTO_THUMB_TTL - Math.floor(Math.random() * 3600)); made++; bytes += g.bytes; });
  }
  console.log('Photo Bucket warm: ' + (changed ? 'list rebuilt · ' : 'list unchanged · ') + ids.length + ' photos · ' + (ids.length - need.length) + ' previews already ready · ' + made + ' made (' + Math.round(bytes / 1024) + ' KB) in ' + (Date.now() - start) + ' ms');
}

/* ----- Submissions: any specialist, no password. Stored in Photo Bucket with a Pending row; shown only once approved. -----
   Who it's from (Dec 2, 2026), the same way as B-roll (upload.gs contributorName): signed in with your own password =
   your account, whatever name the page sends; a coordinator picks a name; anyone else types one. A typed or picked name
   is matched to the roster when the match is clear. A signed-in creator sending someone else's photos (onBehalf) is
   self-reported, and the row says who sent it. Every submission is Pending until a coordinator approves it. */
function photoContributor(req) {
  const signedIn = accountName(req.key);
  if (signedIn && req.onBehalf !== true) return { name: rosterName(signedIn), id: accountIdOf(req.key), by: 'account' };
  const who = contributorName(req.name);
  return Object.assign(who, signedIn ? { by: 'self-reported', sentBy: String(signedIn) } : { by: isCoordinator(req.key) ? 'coordinator' : 'self-reported' });
}
function startPhotoUpload(req) {
  const props = photoProps(); if (!props) return reply({ ok: false, error: 'The Photo Bucket isn’t taking photos yet.' });
  const who = photoContributor(req), name = who.name, type = String(req.type || '').toLowerCase(), size = Number(req.size), category = photoCatSlug(req.category);
  if (!name) return reply({ ok: false, error: 'Add your name first.' });
  if (req.agreed !== true || req.consent !== true) return reply({ ok: false, error: 'Check both permission boxes first.' });
  if (!category) return reply({ ok: false, error: 'Choose a category.' });
  if (!/^image\/(jpeg|png|heic|heif|webp)$/.test(type)) return reply({ ok: false, error: 'Only photos (JPEG, PNG, HEIC or WebP) can be added here.' });
  if (!(size > 0 && size <= PHOTO_MAX_BYTES)) return reply({ ok: false, error: 'Photos can be up to 25 MB each.' });
  const cache = CacheService.getScriptCache(), count = Number(cache.get('photo-count') || 0);
  if (count >= 120) return reply({ ok: false, error: 'Lots of photos are coming in right now. Try again in an hour.' });
  cache.put('photo-count', String(count + 1), 3600);
  const photoId = 'pb-' + sha(Utilities.getUuid()).slice(0, 12), fileName = cleanFile(req.fileName);
  const origin = ORIGINS.indexOf(req.origin) >= 0 ? req.origin : ORIGINS[0];
  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
    method: 'post', contentType: 'application/json; charset=UTF-8',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(size), Origin: origin },
    payload: JSON.stringify({ name: fileName, parents: [props.folder], description: 'Photo Bucket submission ' + photoId + ' from ' + name + (who.sentBy ? ', sent by ' + who.sentBy : '') + '. Private until reviewed.',
      appProperties: Object.assign(contributorProps(who), who.sentBy ? { sentBy: who.sentBy.slice(0, 60) } : {}) }),
    muteHttpExceptions: true
  });
  const headers = res.getHeaders(), uploadUrl = headers.Location || headers.location;
  if (res.getResponseCode() !== 200 || !uploadUrl) return reply({ ok: false, error: 'Drive didn’t accept the photo. Try again in a minute.' });
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    appendObjects(photoSheet(), PHOTO_COLS, [{ photoId: photoId, gallery: 'Pending', category: photoCatLabel(category), caption: text(req.caption).slice(0, 300), uploader: name,
      usage: PHOTO_USAGE[0][1], suggestion: 'needs-review', rights: photoRights(who) + ' on ' + todayIso() + ': took the photo or has permission to share it; everyone pictured agreed.',
      source: 'Submission', fileName: fileName, added: new Date() }]);
  } finally { lock.releaseLock(); }
  return reply({ ok: true, uploadUrl: uploadUrl }); // no folder or file link: photos stay private until reviewed
}

// How the name on a submission was given: shown in the sheet's rights note, next to what was confirmed.
function photoRights(who) {
  if (who.sentBy) return 'Sent by ' + who.sentBy + ' for ' + who.name + ' (self-reported, ' + who.sentBy + ' confirmed)';
  if (who.by === 'coordinator') return 'Sent by a coordinator for ' + who.name + ' (coordinator confirmed)';
  return 'Confirmed by ' + who.name + (who.by === 'account' ? ' (signed in)' : ' (self-reported)');
}

/* ----- Real-environment check (run from the editor after the test batch): privacy, previews, sizes, timing ----- */
function checkPhotoBucket() {
  const props = photoProps(); if (!props) throw new Error('Run setupPhotoBucket() first.');
  const log = [], folder = DriveApp.getFolderById(props.folder);
  log.push('Folder ' + folder.getName() + ' · sharing ' + folder.getSharingAccess() + (String(folder.getSharingAccess()) === 'PRIVATE' ? '' : '  <-- should be PRIVATE'));
  let t = Date.now(); const files = photoDriveFiles(props.folder); log.push('Images in Photo Bucket: ' + files.length + ' (listed in ' + (Date.now() - t) + ' ms)');
  const rows = photoRows(), count = {}; rows.forEach(r => { const g = r.gallery || '(blank)'; count[g] = (count[g] || 0) + 1; });
  log.push('Rows by gallery: ' + JSON.stringify(count) + ' · linked to a file: ' + rows.filter(r => r.driveFileId).length + ' of ' + rows.length);
  const sample = rows.filter(r => r.driveFileId && sameName(r.gallery, 'Approved')).concat(rows.filter(r => r.driveFileId && !sameName(r.gallery, 'Approved'))).slice(0, PHOTO_BATCH);
  if (sample.length) {
    sample.slice(0, 3).forEach(r => { const f = DriveApp.getFileById(r.driveFileId); log.push('File ' + r.fileName + ' · sharing ' + f.getSharingAccess()); });
    t = Date.now(); const thumbs = photoImageData(sample.map(r => r.driveFileId), PHOTO_THUMB), ms = Date.now() - t;
    const sizes = Object.keys(thumbs).map(k => thumbs[k].uri.length).sort((a, b) => a - b);
    log.push('Previews: ' + sizes.length + ' of ' + sample.length + ' in ' + ms + ' ms' + (sizes.length ? ' · ' + Math.round(sizes[0] / 1000) + '–' + Math.round(sizes[sizes.length - 1] / 1000) + ' KB each, ' + Math.round(sizes.reduce((a, b) => a + b, 0) / 1000) + ' KB for the batch' : ''));
    t = Date.now(); const full = photoImageData([sample[0].driveFileId], PHOTO_FULL)[sample[0].driveFileId];
    log.push('Larger view: ' + (full ? Math.round(full.uri.length / 1000) + ' KB in ' + (Date.now() - t) + ' ms' : 'failed'));
    const meta = JSON.parse(UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + sample[0].driveFileId + '?supportsAllDrives=true&fields=thumbnailLink', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }).getContentText());
    if (meta.thumbnailLink) { const anon = UrlFetchApp.fetch(meta.thumbnailLink, { muteHttpExceptions: true, followRedirects: false }); log.push('Preview link without the script’s access: HTTP ' + anon.getResponseCode() + (anon.getResponseCode() === 200 ? '  <-- a stranger could load it' : ' (private, as it should be)')); }
  }
  log.forEach(l => console.log(l));
  return log;
}
