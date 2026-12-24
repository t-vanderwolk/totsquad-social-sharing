/**
 * Tot Squad Creators Club: upload helper.
 *
 * The Creators Club page asks this script for a one-time Google Drive upload link,
 * then sends the file straight to Drive from the browser. Files land in:
 *   B-roll:         B-Roll Library / <Name>
 *   Collaborations: Content submission folder / <Collaboration> / <Name>
 *
 * Setup (once per Google account):
 *   1. Project Settings > Script properties: add MENTOR_PASSCODE (the creator password; not case-sensitive).
 *      It only opens "Set up your password" for new members: it never signs anyone in or reads any data.
 *      Coordinators can change it from Coordinator tools > Settings. Never put it in this repo: the repo is public.
 *   2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *   3. Put the web app URL in content.js as uploadEndpoint.
 * Uploads land in the Tot Squad shared drive, so Tot Squad owns them and they use its storage.
 *
 * The Reels page reads the Reels – Status Report sheet through doGet (?action=reels),
 * and each Reel's brief doc through doGet (?action=brief&id=…), limited to docs linked in that sheet.
 * Pitches ("Pitch an idea") are added as rows to the "Creators Club pitches" sheet.
 * The sheet is created next to the B-Roll Library the first time someone sends a pitch.
 * Applications ("Apply to join", no password) go to the "Creators Club applications" sheet, created the same way.
 */
// Everything was copied into Creators Club (For Baby Specialists) on Nov 21, 2026. moved() swaps an original ID for its copy.
// On Nov 23, 2026 everything moved (same IDs) into the Tot Squad shared drive "Creators Club (for Baby Specialists)"; new uploads land there too.
function moved(id) { return PropertiesService.getScriptProperties().getProperty('C_' + id) || id; }
function movedUrl(u) { return String(u || '').replace(/[-\w]{25,}/g, id => moved(id)); }
const ROOTS = {
  broll: moved('1Nl5OGfhaRJ1ltRYNNrJGiAFTia-lnYHS'),  // B-Roll Library
  collab: '0ADqEscN50JTEUk9PVA'   // Creators Club (for Baby Specialists) shared drive, owned by Tot Squad (moved in on Nov 23, 2026)
};
const ORIGINS = ['https://t-vanderwolk.github.io', 'http://localhost:4174'];
const MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB per file

function doPost(e) {
  RUN = {}; // per-request memo (club.gs)
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (req.action === 'pitch') { if (!isMentor(req.key)) return locked(); const by = accountName(req.key); if (by) req.name = rosterName(by); return savePitch(req); } // pitches need a creator sign-in
    if (req.action === 'account-setup') return accountSetup(req); // creator password -> your own password (club.gs)
    if (req.action === 'account-login') return accountLogin(req); // your name + your own password (club.gs)
    if (req.action === 'account-claimable') return claimableRoster(req); // roster names still to claim, for the set-up form (club.gs)
    if (req.action === 'apply') return saveApplication(req); // open to anyone: it's how people ask to join
    if (req.action === 'squad-pitch') return saveSquadPitch(req); // open to anyone: ideas for Sarah to review
    if (req.action === 'cast-start') return startCastUpload(req); // casting calls: videos, photos or both, as the call asks. Public calls need no password; Creators Club calls need a sign-in
    if (req.action === 'cast-answers') return saveCastAnswers(req); // casting calls: answers to its questions, same rule
    if (req.action === 'broll-start') return startBrollUpload(req); // B-roll from any specialist, no password: lands in "B-roll to review"
    if (req.action === 'photo-start') return startPhotoUpload(req); // Photo Bucket from any specialist, no password: private, Pending in the sheet until approved (photos.gs)
    if (req.action === 'upload-done') return uploadDone(req); // logs finished uploads for What's new
    if (req.action === 'coord-login') return coordLogin(req); // sign-in with the coordinator password (club.gs)
    if (!isMentor(req.key)) return locked(); // everything else needs the creator password
    const signedIn = accountName(req.key); if (signedIn) req.name = rosterName(signedIn); // signed in with your own password: you act as yourself
    if (/^video-pitch-(start|attach|remove|reuse)$/.test(String(req.action))) return videoPitchReply(req); // Dec 2026: a video pitch on a shared idea or a casting call
    if (/^(account-(me|password|signout)|bio-(save|delete))$/.test(String(req.action))) return accountReply(req, signedIn); // club.gs
    if (req.action === 'idea-save') return saveIdea(req);
    if (req.action === 'idea-delete') return deleteIdea(req);
    if (req.action === 'idea-build') return addComment({ key: req.key, coordKey: req.coordKey, coordName: req.coordName || req.name, ideaId: req.id, body: req.note }); // older pages: a build-on is now a discussion comment
    if (req.action === 'idea-lead') return leadIdea(req); // take the lead (or co-lead) on an idea, on purpose: commenting never does
    if (/^team-(invite|answer|change)$/.test(String(req.action))) return teamReply(req); // private projects: invitations and the team
    if (/^discussion-(list|add|edit|delete)$/.test(String(req.action))) return discussionReply(req); // Idea Bank threaded discussion
    if (req.action === 'call-save') return saveCall(req); // post or edit a casting call
    if (req.action === 'call-status') return setCallStatus(req); // close or reopen your casting call
    if (req.action === 'club-submit') return saveSubmission(req);
    if (req.action === 'club-request') return saveRequest(req);
    if (/^admin-/.test(String(req.action))) return adminReply(req); // coordinators only (club.gs)
    if (req.action === 'ideas-seed') return seedIdeas(req);
    if (req.action === 'check') return reply({ ok: true });
    if (req.action !== 'start') return reply({ ok: false, error: 'Unknown request.' });

    const name = clean(req.name);
    const dest = req.dest === 'broll' ? 'broll' : 'collab';
    const project = clean(req.project);
    const type = String(req.type || '');
    const size = Number(req.size);
    if (!name) return reply({ ok: false, error: 'Choose your name first.' });
    if (dest === 'collab' && !project) return reply({ ok: false, error: 'Choose what you’re uploading for.' });
    if (dest === 'collab' && sameName(project, VIDEO_PITCHES)) return reply({ ok: false, error: 'Choose what you’re uploading for.' }); // that folder holds video pitches only
    if (!/^(video|image)\//.test(type)) return reply({ ok: false, error: 'Only videos and photos can be uploaded here.' });
    if (!(size > 0 && size <= MAX_BYTES)) return reply({ ok: false, error: 'Files can be up to 2 GB each.' });

    // Who it's from: a signed-in creator is always their own account (set above). A coordinator picks a name; it's
    // matched to the roster the same way as a typed name (contributorName), so spelling doesn't split folders.
    const who = canonical(signedIn ? { name: name, id: accountIdOf(req.key), by: 'account' } : Object.assign(contributorName(name), { by: 'coordinator' }));
    const folder = dest === 'broll' ? contributorFolder(() => brollReviewFolder(), who.name) // B-roll waits for review before it joins the library
      : contributorFolder(() => childFolder(DriveApp.getFolderById(ROOTS[dest]), project), who.name);

    const origin = ORIGINS.indexOf(req.origin) >= 0 ? req.origin : ORIGINS[0];
    const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
      method: 'post',
      contentType: 'application/json; charset=UTF-8',
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(size), Origin: origin },
      payload: JSON.stringify({ name: cleanFile(req.fileName), parents: [folder.getId()], description: 'Uploaded by ' + who.name + ' from the Tot Squad Creators Club', appProperties: contributorProps(who) }),
      muteHttpExceptions: true
    });
    const headers = res.getHeaders();
    const uploadUrl = headers.Location || headers.location;
    if (res.getResponseCode() !== 200 || !uploadUrl) return reply({ ok: false, error: 'Drive didn’t accept the upload. Try again in a minute.' });
    return reply({ ok: true, uploadUrl: uploadUrl, folderUrl: folder.getUrl(), folderName: folder.getName() });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'The upload couldn’t start. Try again in a minute.' });
  }
}

const PITCH_COLUMNS = [
  ['submitted', 'Sent'], ['name', 'From'], ['title', 'Working title'], ['series', 'Series'], ['audience', 'Who it’s for'],
  ['idea', 'Idea'], ['hook', 'Hook'], ['takeaway', 'Takeaway'], ['shots', 'Shot list'], ['format', 'Format'],
  ['lead', 'Wants to lead?'], ['support', 'Help wanted'], ['basedOn', 'Building on'], ['status', 'Status'], ['notes', 'Notes']
];
function savePitch(req) {
  const name = clean(req.name);
  const p = req.pitch || {};
  if (req.website) return reply({ ok: true }); // hidden field only bots fill in
  if (!name) return reply({ ok: false, error: 'Choose your name first.' });
  if (!text(p.title) || !text(p.idea)) return reply({ ok: false, error: 'Add a working title and your idea first.' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sheet = pitchSheet();
    const row = PITCH_COLUMNS.map(([key]) => key === 'submitted' ? new Date() : key === 'name' ? name : key === 'status' ? 'New' : key === 'notes' ? '' : text(p[key]));
    sheet.appendRow(row);
    // Every pitch also lands in the Idea Bank right away.
    const idea = cleanIdea({ title: p.title, series: p.series, summary: p.idea, credit: [name], date: Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd'), status: 'Pitched', basedOn: p.basedOn,
      howItWorks: String(p.shots || '').split('\n'), notes: [p.hook && 'Hook: ' + p.hook, p.takeaway && 'Takeaway: ' + p.takeaway, p.audience && 'Who it’s for: ' + p.audience, p.format && 'Format: ' + p.format, p.lead && 'Wants to lead: ' + p.lead, p.support && 'Help wanted: ' + p.support].filter(Boolean) });
    idea.id = newId('pitch');
    ideasSheet().appendRow(ideaRow(idea, name));
    logActivity('pitch', name, 'pitched “' + idea.title + '”', 'idea:' + idea.id);
    return reply({ ok: true, idea: idea });
  } finally { lock.releaseLock(); }
}
function pitchSheet() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PITCH_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { console.error(err); } }
  const ss = SpreadsheetApp.create('Creators Club pitches');
  const sheet = ss.getSheets()[0];
  sheet.setName('Pitches');
  sheet.appendRow(PITCH_COLUMNS.map(c => c[1]));
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, PITCH_COLUMNS.length).setFontWeight('bold').setBackground('#f3eaf1');
  sheet.getRange(2, 14, 999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['New', 'Love it', 'In the Idea Bank', 'Casting', 'Not now'], true).build());
  const parents = DriveApp.getFolderById(ROOTS.broll).getParents();
  if (parents.hasNext()) DriveApp.getFileById(ss.getId()).moveTo(parents.next());
  props.setProperty('PITCH_SHEET_ID', ss.getId());
  return sheet;
}
/* "Apply to join": one row per application. Coordinators set Status (in the app's coordinator tools or right here).
   Columns after Notes were added for Creators Club 2.0; older rows simply leave them blank. Approving adds the
   person to the Members tab of the Creators Club program sheet (club.gs). */
const APPLY_COLUMNS = [['submitted','Submitted'],['name','Name in Disco'],['region','Region'],['instagram','Instagram'],['roles','How they’d like to help'],['camera','On camera'],['why','Why they want to join'],['example','Example link'],['agreed','Agreed to guidelines'],['status','Status'],['notes','Notes'],
  ['market','Home market'],['interests','Content interests'],['experience','Creative experience'],['capacity','Availability & weekly capacity'],['id','ID'],['reviewedBy','Reviewed by'],['reviewed','Reviewed'],['email','Email']];
function saveApplication(req) {
  if (req.website) return reply({ ok: true }); // hidden field only bots fill in
  const a = req.application || {};
  if (!text(a.name) || !text(a.why)) return reply({ ok: false, error: 'Add your name and why you’d like to join.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(a.email)) && !text(a.instagram)) return reply({ ok: false, error: 'Add an email or your Instagram handle so we can reply.' });
  if (a.agreed !== true) return reply({ ok: false, error: 'Check the box about the Creators Club guidelines first.' });
  const cache = CacheService.getScriptCache(), count = Number(cache.get('apply-count') || 0);
  if (count >= 40) return reply({ ok: false, error: 'We’re getting a lot of applications right now. Try again in an hour.' });
  cache.put('apply-count', String(count + 1), 3600);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const row = { submitted: new Date(), status: 'Submitted', agreed: 'Yes', id: newId('a') };
    ['name','region','instagram','roles','camera','why','example','market','interests','experience','capacity','email'].forEach(k => { row[k] = text(a[k]).slice(0, 1000); });
    writeRow(applySheet(), APPLY_COLUMNS, row, 0); // not in What's new: only coordinators see who applied
    return reply({ ok: true });
  } finally { lock.releaseLock(); }
}
// For coordinators: newest applications first. Declined ones and the Notes column stay out.
function readApplications() {
  return readTable(applySheet(), APPLY_COLUMNS).filter(r => r.name).reverse()
    .filter(r => ['Submitted', 'Under Review', 'Approved'].indexOf(appStatus(r.status)) >= 0).slice(0, 60) // waitlisted and declined stay private
    .map(r => ({ submitted: isoTime(r.submitted), name: r.name, region: r.market || r.region, instagram: r.instagram, roles: r.roles, camera: r.camera, why: r.why, example: r.example, interests: r.interests, status: appStatus(r.status) }));
}
function applySheet() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('APPLY_SHEET_ID');
  if (id) { try { const s = SpreadsheetApp.openById(id).getSheets()[0]; if (ensureHeaders(s, APPLY_COLUMNS)) statusList(s, APPLY_COLUMNS, 'status', APP_STATUSES); return s; } catch (err) { console.error(err); } }
  const ss = SpreadsheetApp.create('Creators Club applications');
  const sheet = ss.getSheets()[0];
  sheet.setName('Applications');
  sheet.appendRow(APPLY_COLUMNS.map(c => c[1]));
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, APPLY_COLUMNS.length).setFontWeight('bold').setBackground('#f3eaf1');
  statusList(sheet, APPLY_COLUMNS, 'status', APP_STATUSES);
  const parents = DriveApp.getFolderById(ROOTS.broll).getParents();
  if (parents.hasNext()) DriveApp.getFileById(ss.getId()).moveTo(parents.next());
  props.setProperty('APPLY_SHEET_ID', ss.getId());
  return sheet;
}
/* Idea Bank: one row per idea in "Creators Club ideas" (Creators Club folder). Anyone with the creator password can edit
   from the app; pitches are added as new ideas. The sheet's visible columns win over the details column, so edits made
   right in Google Sheets show up too. */
const IDEA_COLUMNS = [['id','ID'],['title','Title'],['series','Series'],['stage','Stage'],['lead','Lead'],['summary','Summary'],['credit','Suggested by'],['date','Date'],['status','Status'],['updated','Last edited'],['updatedBy','Edited by'],['json','Details (leave as is)']];
const IDEA_LISTS = ['howItWorks','guidance','notes','questions','altNames'];
function ideasSheet() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('IDEAS_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { console.error(err); } }
  const ss = SpreadsheetApp.create('Creators Club ideas'), sheet = ss.getSheets()[0];
  sheet.setName('Ideas'); sheet.appendRow(IDEA_COLUMNS.map(c => c[1])); sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, IDEA_COLUMNS.length).setFontWeight('bold').setBackground('#f3eaf1');
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(ROOTS.collab));
  props.setProperty('IDEAS_SHEET_ID', ss.getId());
  return sheet;
}
function cleanIdea(raw, base) {
  const i = Object.assign({}, base || {}), r = raw || {};
  ['title','series','stage','lead','summary','concept','titleNote','date','status','basedOn'].forEach(k => { if (k in r) i[k] = text(r[k]).slice(0, 1500); });
  IDEA_LISTS.forEach(k => { if (k in r) i[k] = (Array.isArray(r[k]) ? r[k] : String(r[k] || '').split('\n')).map(x => text(x).slice(0, 500)).filter(Boolean).slice(0, 30); });
  if ('credit' in r) i.credit = (Array.isArray(r.credit) ? r.credit : String(r.credit || '').split(',')).map(clean).filter(Boolean).slice(0, 10);
  ['discussionUrl','reelUrl'].forEach(k => { if (k in r) i[k] = String(r[k] || '').trim().slice(0, 500); }); // checked by ideaLinkProblem first
  if (['idea','casting','filming','editing','published'].indexOf(i.stage) < 0) i.stage = 'idea';
  return i;
}
/* Production Discussion = discussionUrl: a link into the Tot Squad Disco hub (normally a Creator Circle message, copied
   with Disco's "Copy link": …/channel/<id>?streamMsgId=…). reelUrl = the published Instagram Reel. Empty clears either. */
const HUB_LINK = /^https:\/\/tot-squad-hub\.disco\.co\/[^\s"'<>]+$/;
const REEL_LINK = /^https:\/\/(www\.)?instagram\.com\/(reels?|p)\/[\w-]+\/?(\?[^\s"'<>]*)?$/;
function ideaLinkProblem(r) {
  const d = String(r.discussionUrl || '').trim(), v = String(r.reelUrl || '').trim();
  if ('discussionUrl' in r && d && !HUB_LINK.test(d)) return 'Use a Tot Squad Disco link for the production discussion: in the Creator Circle, open the thread’s message menu, choose Copy link and paste it here.';
  if ('reelUrl' in r && v && !REEL_LINK.test(v)) return 'Use the Reel’s Instagram link, like https://www.instagram.com/reel/…';
  return '';
}
function ideaRow(i, by) { return IDEA_COLUMNS.map(([k]) => k === 'json' ? JSON.stringify(i).slice(0, 45000) : k === 'credit' ? (i.credit || []).join(', ') : k === 'updated' ? new Date() : k === 'updatedBy' ? (by || '') : text(i[k] || '')); }
function readIdeas() {
  const rows = ideasSheet().getDataRange().getValues(), out = [], col = k => IDEA_COLUMNS.findIndex(c => c[0] === k);
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]; if (!row[col('id')]) continue;
    let i = {}; try { i = JSON.parse(row[col('json')] || '{}'); } catch (e) {}
    ['id','title','series','stage','lead','summary','status'].forEach(k => { i[k] = String(row[col(k)] || '').trim(); });
    i.credit = String(row[col('credit')] || '').split(',').map(s => s.trim()).filter(Boolean);
    const d = row[col('date')]; i.date = d instanceof Date ? Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd') : String(d || '');
    out.push(i);
  }
  return out;
}
/* Who can change an idea: coordinators can add, edit and delete any idea; a creator signed in with their own
   password can edit and delete the ideas credited to them (pitches are credited to whoever sent them). Anyone signed
   in can join any idea’s discussion (discussion-add) and lead any idea on purpose (idea-lead). Leads edit the working concept and production links (saveIdea). */
function ideaEditor(req) {
  if (isCoordinator(req.coordKey)) return { coord: true, name: clean(req.name) || clean(req.coordName) || 'Coordinator' };
  const full = accountName(req.key); if (!full) return null;
  return { coord: false, name: full, roster: rosterName(full), claimed: claimOf(findAccount(full)) };
}
// Credited by full name, roster name, or the first name they claimed ("Kristin" on older ideas).
const ideaLeads = idea => String(idea && idea.lead || '').split(/\s*&\s*/).map(s => s.trim()).filter(Boolean);
// Leading an idea lets you develop its working concept and production links, but never its original concept or credit.
function leadsIdea(idea, ed) { return ideaLeads(idea).some(l => sameName(l, ed.name) || sameName(l, ed.roster) || (ed.claimed && sameName(l, ed.claimed))); }
function creditedTo(idea, ed) { return (idea && idea.credit || []).some(c => sameName(c, ed.name) || sameName(c, ed.roster) || (ed.claimed && sameName(c, ed.claimed))); }
/* ---------- Private projects (Dec 5, 2026) ----------
   An idea whose JSON says visibility: 'private' is a private project. The server decides who sees it, on every read
   and write: its owner, its accepted collaborators and coordinators. Nobody else gets it in the idea list, its
   discussion, its counts, the activity feed or a casting call. Team identity is the account ID from the sign-in,
   never a typed name. The team lives in the idea's JSON (team: { owner, members, invites }); idea-save never changes
   it or the visibility, only the team-* actions below do. Shared Idea Bank ideas keep every rule they had. */
const isPrivate = i => !!i && i.visibility === 'private';
// The switch: script property PRIVATE_PROJECTS = on. Off (the default), nobody can start a private project or send an
// invitation, whatever a request says; reading, answering, leaving and removing keep working so nothing is stranded.
const privateOn = () => PropertiesService.getScriptProperties().getProperty('PRIVATE_PROJECTS') === 'on';
const privateOff = () => reply({ ok: false, error: 'Private projects aren’t open yet. Share it with the Idea Bank for now.' });
function viewerOf(req) {
  const coord = isCoordinator(req.key) || isCoordinator(req.coordKey), full = accountName(req.key), a = full ? findAccount(full) : null;
  return { coord: coord, id: a ? String(a.id) : '', full: full || '', name: full ? rosterName(full) : '' };
}
function teamOf(i) {
  const t = (i && i.team) || {};
  return { owner: t.owner && t.owner.id ? t.owner : null, members: Array.isArray(t.members) ? t.members : [], invites: Array.isArray(t.invites) ? t.invites : [], requestId: t.requestId || '' };
}
// owner | collaborator | coordinator | invited | '' (shared ideas: '')
function teamRole(i, v) {
  if (!isPrivate(i) || !v) return '';
  const t = teamOf(i);
  if (v.id && t.owner && t.owner.id === v.id) return 'owner';
  if (v.id && t.members.some(m => m.id === v.id)) return 'collaborator';
  if (v.coord) return 'coordinator';
  if (v.id && t.invites.some(x => x.status === 'pending' && x.to && x.to.id === v.id)) return 'invited';
  return '';
}
function canSee(i, v) { return !!i && (!isPrivate(i) || ['owner', 'collaborator', 'coordinator'].indexOf(teamRole(i, v)) >= 0); }
// What a member is sent: shared ideas as they are; private projects with the team as their role allows.
function ideaOut(i, v) {
  if (!isPrivate(i)) { const o = Object.assign({}, i); delete o.team; if (o.videoPitch) { const p = pitchOut(o.videoPitch, v); if (p) o.videoPitch = p; else delete o.videoPitch; } return o; }
  const role = teamRole(i, v), t = teamOf(i), o = Object.assign({}, i); delete o.videoPitch; // not on private projects (see Video pitches)
  o.team = { owner: t.owner, members: t.members.map(m => ({ id: m.id, name: m.name, joined: m.joined })),
    invites: role === 'owner' || role === 'coordinator' ? t.invites.filter(x => x.status === 'pending').map(x => ({ id: x.id, to: x.to, by: x.by, sent: x.sent })) : [] };
  o.role = role; return o;
}
// A pending invitee gets enough to decide, and nothing else: no discussion, references, notes or links.
function invitesFor(list, v) {
  if (!v || !v.id) return [];
  const out = [];
  list.forEach(i => {
    if (!isPrivate(i) || teamRole(i, v) !== 'invited') return;
    const base = i.basedOn ? list.find(x => x.id === i.basedOn && !isPrivate(x)) : null;
    teamOf(i).invites.filter(x => x.status === 'pending' && x.to && x.to.id === v.id).forEach(x => out.push({
      id: x.id, ideaId: i.id, title: i.title, series: i.series || '', stage: i.stage || 'idea', pitch: text(i.summary || '').slice(0, 280),
      from: x.by ? x.by.name : '', owner: teamOf(i).owner ? teamOf(i).owner.name : '', note: x.note || '', sent: x.sent || '', basedOn: base ? base.title : '' }));
  });
  return out;
}
function ideasReply(p) {
  // Only a page that knows about private projects asks for them (private=1). An older cached page never receives
  // one, so it can't show one in the shared Idea Bank or save over it.
  const knows = p.private === '1', v = viewerOf(p), all = readIdeas(), list = all.filter(i => (knows || !isPrivate(i)) && canSee(i, v)).map(i => ideaOut(i, v));
  // invitable: who a signed-in member could invite (roster name and account ID only; never emails, markets or hashes)
  const invitable = v.id ? eligibleMembers().filter(m => m.id !== v.id).map(m => ({ id: m.id, name: m.name })) : [];
  if (!knows) return reply({ ok: true, ideas: list, counts: discussionCounts(list) }); // exactly what older pages got before
  return reply({ ok: true, ideas: list, counts: discussionCounts(list), invites: invitesFor(all, v), invitable: invitable, privateProjects: privateOn(), videoPitches: pitchesOn(), teamMax: TEAM_MAX });
}
// Who can be invited: Creators Club roster members (not Alumni) with an account set up, by account ID.
function eligibleMembers() {
  const roster = allMembers(false).filter(m => m.status !== 'Alumni').map(m => String(m.name));
  return allAccountRows().filter(a => a.hash).map(a => ({ id: String(a.id), name: rosterName(a.name), full: String(a.name) }))
    .filter(a => roster.some(n => sameName(n, a.name) || sameName(n, a.full)));
}
const notFound = () => reply({ ok: false, error: 'That idea wasn’t found. Refresh the page and try again.' });
function ideaRowAt(id) {
  const sheet = ideasSheet(), ids = sheet.getRange(1, 1, Math.max(sheet.getLastRow(), 1), 1).getValues().map(r => String(r[0]));
  return { sheet: sheet, at: id ? ids.indexOf(id) : -1 };
}
function saveIdea(req) {
  const ed = ideaEditor(req); if (!ed) return reply({ ok: false, error: 'Sign in with your own name and password to add or edit ideas.' });
  const raw = Object.assign({}, req.idea || {});
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const id = String(raw.id || '').replace(/[^\w-]/g, '').slice(0, 80), found = ideaRowAt(id), sheet = found.sheet, at = found.at;
    const all = readIdeas(), before = at > 0 ? all.find(x => x.id === id) : null, v = viewerOf(req);
    const wantsPrivate = !before && raw.visibility === 'private', requestId = String(raw.requestId || '').replace(/[^\w-]/g, '').slice(0, 40);
    ['team', 'visibility', 'role', 'requestId', 'origin'].forEach(k => delete raw[k]); // set by the server only
    if (id && !before) return notFound();
    if (before && !canSee(before, v)) return notFound();
    if (before && isPrivate(before)) { // a private project: its owner (and coordinators) edit it; nobody leads it by picking themselves
      if (!ed.coord && teamRole(before, v) !== 'owner') return reply({ ok: false, error: 'Only the project’s owner can change its details. Share your thoughts in the project discussion.' });
      delete raw.lead; delete raw.basedOn; if (!ed.coord) delete raw.credit;
    }
    if (wantsPrivate) {
      if (!privateOn()) return privateOff();
      if (!v.id) return reply({ ok: false, error: 'Sign in with your own name and password to start a private project.' });
      const again = requestId && all.find(x => isPrivate(x) && teamOf(x).requestId === requestId && teamOf(x).owner && teamOf(x).owner.id === v.id);
      if (again) return reply({ ok: true, duplicate: true, idea: ideaOut(again, v) }); // a double tap or a retry never makes two
      const baseId = String(raw.basedOn || '').replace(/[^\w-]/g, '').slice(0, 80), base = baseId ? all.find(x => x.id === baseId) : null;
      if (baseId && (!base || isPrivate(base))) return reply({ ok: false, error: 'That Idea Bank idea wasn’t found. Refresh the page and try again.' });
      raw.basedOn = base ? base.id : ''; delete raw.lead;
      raw._private = { requestId: requestId, origin: base ? { id: base.id, title: base.title, credit: base.credit || [] } : null };
    }
    const credited = before && creditedTo(before, ed), leading = before && !isPrivate(before) && leadsIdea(before, ed);
    if (before && !ed.coord && !credited && !leading) return reply({ ok: false, error: 'You can edit the ideas credited to you or that you lead. Ask a coordinator about this one.' });
    if (before && !ed.coord && !credited) delete raw.summary; // a lead develops the idea; the original concept stays its creator’s
    const linkProblem = ideaLinkProblem(raw); if (linkProblem) return reply({ ok: false, error: linkProblem });
    if (!ed.coord) { if (before) delete raw.credit; else raw.credit = [ed.roster || ed.name]; } // only coordinators change credit
    else if (!before && !raw.credit) raw.credit = [ed.name];
    const priv = raw._private; delete raw._private;
    const idea = cleanIdea(raw, before || {});
    if (!text(idea.title)) return reply({ ok: false, error: 'Give the idea a title.' });
    if (!before) { idea.date = idea.date || Utilities.formatDate(new Date(), 'UTC', 'yyyy-MM-dd'); }
    if (priv) {
      idea.visibility = 'private'; idea.stage = 'idea'; idea.credit = [v.name || v.full]; idea.lead = '';
      idea.team = { owner: { id: v.id, name: v.name || v.full }, members: [], invites: [], requestId: priv.requestId };
      if (priv.origin) idea.origin = priv.origin; // attribution: the shared idea it builds on, and who suggested it
    }
    idea.id = before ? id : newId('idea');
    if (before) sheet.getRange(at + 1, 1, 1, IDEA_COLUMNS.length).setValues([ideaRow(idea, ed.name)]);
    else sheet.appendRow(ideaRow(idea, ed.name));
    if (!isPrivate(idea)) logActivity('edit', ed.roster || ed.name, (before ? 'updated “' : 'added “') + idea.title + '”', 'idea:' + idea.id); // private work stays out of the shared feed
    return reply({ ok: true, idea: ideaOut(idea, v) });
  } finally { lock.releaseLock(); }
}
// POST idea-delete { id }: removes the idea's row from the ideas sheet (Google Sheets keeps version history).
function deleteIdea(req) {
  const ed = ideaEditor(req); if (!ed) return reply({ ok: false, error: 'Sign in with your own name and password to delete ideas.' });
  const id = String(req.id || '').replace(/[^\w-]/g, '').slice(0, 80);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const found = ideaRowAt(id), idea = found.at > 0 ? readIdeas().find(x => x.id === id) : null;
    if (!idea || !canSee(idea, viewerOf(req))) return notFound();
    if (isPrivate(idea) && !ed.coord && teamRole(idea, viewerOf(req)) !== 'owner') return reply({ ok: false, error: 'Only the project’s owner can delete it. You can leave the project instead.' });
    if (!ed.coord && !creditedTo(idea, ed)) return reply({ ok: false, error: 'You can delete the ideas credited to you. Ask a coordinator about this one.' });
    found.sheet.deleteRow(found.at + 1);
    if (idea.videoPitch && idea.videoPitch.file) unsharePitchIfUnused(idea.videoPitch.file); // the file stays in Drive; its link stops working (or is retried)
    return reply({ ok: true, id: id });
  } finally { lock.releaseLock(); }
}
// POST idea-lead { id }: a creator signed in with their own password leads (or co-leads) an idea. Credit is untouched.
function leadIdea(req) {
  const full = accountName(req.key); if (!full) return reply({ ok: false, error: 'Sign in with your own name and password to lead an idea.' });
  const by = rosterName(full), id = String(req.id || '').replace(/[^\w-]/g, '').slice(0, 80);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const found = ideaRowAt(id), idea = found.at > 0 ? readIdeas().find(x => x.id === id) : null;
    if (!idea || !canSee(idea, viewerOf(req))) return notFound();
    if (isPrivate(idea)) return reply({ ok: false, error: 'Private projects are led by their owner. You can join one when the owner invites you.' });
    const leads = ideaLeads(idea), ed = { name: full, roster: by, claimed: claimOf(findAccount(full)) };
    if (leadsIdea(idea, ed)) return reply({ ok: true, idea: idea });
    leads.push(by); idea.lead = leads.join(' & ');
    found.sheet.getRange(found.at + 1, 1, 1, IDEA_COLUMNS.length).setValues([ideaRow(idea, by)]);
    logActivity('build', by, (leads.length > 1 ? 'is co-leading “' : 'is leading “') + idea.title + '”', 'idea:' + id);
    return reply({ ok: true, idea: idea });
  } finally { lock.releaseLock(); }
}

/* ---------- Private projects: the team (Dec 5, 2026) ----------
   POST team-invite { id, to: [account IDs or roster names], note, requestId }: the owner invites up to 8 members at a time. Only
     roster members (not Alumni) with an account can be invited; never yourself, someone already on the team, or
     someone with an invitation waiting. A retry with the same requestId adds nothing.
   POST team-answer { id, invite, answer: 'accept' | 'decline' }: only the invited account answers, once.
   POST team-change { id, op: 'withdraw', invite } | { id, op: 'remove', member } (owner) | { id, op: 'leave' } (a collaborator).
   Access follows the record at once: canSee reads the team on every request. Nothing here is written to the shared
   activity feed. Coordinators keep oversight (they see every private project) but aren't team members. */
const TEAM_MAX = 20, NOTE_MAX = 300; // 20 people in all, the owner included
// Places left: the owner, accepted collaborators and every waiting invitation hold one. Declined and withdrawn ones don't.
const placesLeft = t => Math.max(0, TEAM_MAX - 1 - t.members.length - t.invites.filter(x => x.status === 'pending').length);
function teamReply(req) {
  const v = viewerOf(req); if (!v.id) return reply({ ok: false, error: 'Sign in with your own name and password to work on private projects.' });
  const id = ideaIdOf(req.id), lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const found = ideaRowAt(id), idea = found.at > 0 ? readIdeas().find(x => x.id === id) : null;
    if (!idea || !isPrivate(idea)) return notFound();
    const role = teamRole(idea, v), t = teamOf(idea), now = new Date().toISOString();
    const save = () => { idea.team = { owner: t.owner, members: t.members, invites: t.invites, requestId: t.requestId }; found.sheet.getRange(found.at + 1, 1, 1, IDEA_COLUMNS.length).setValues([ideaRow(idea, v.name)]); };
    const done = extra => reply(Object.assign({ ok: true, idea: canSee(idea, v) ? ideaOut(idea, v) : null }, extra || {}));
    if (req.action === 'team-invite') {
      if (!privateOn()) return privateOff();
      if (role !== 'owner') return role === 'collaborator' || role === 'coordinator' ? reply({ ok: false, error: 'Only the project’s owner can invite people.' }) : notFound();
      const rid = String(req.requestId || '').replace(/[^\w-]/g, '').slice(0, 40);
      if (rid && t.invites.some(x => x.requestId === rid)) return done({ duplicate: true });
      const names = (Array.isArray(req.to) ? req.to : [req.to]).map(x => clean(x)).filter(Boolean);
      if (!names.length) return reply({ ok: false, error: 'Choose who to invite.' });
      if (names.length > 8) return reply({ ok: false, error: 'Invite up to 8 people at a time.' });
      const pool = eligibleMembers(), picked = [], problems = [];
      names.forEach(n => {
        const m = pool.find(a => a.id === n) || pool.find(a => sameName(a.name, n) || sameName(a.full, n)); // by account ID (the page), or a name
        if (!m) return problems.push(n + ' can’t be invited yet (they need a Creators Club account)');
        if (m.id === v.id) return problems.push('you’re already the owner');
        if (t.members.some(x => x.id === m.id)) return problems.push(m.name + ' is already on the team');
        if (t.invites.some(x => x.status === 'pending' && x.to && x.to.id === m.id) || picked.some(x => x.id === m.id)) return problems.push(m.name + ' already has an invitation waiting');
        picked.push(m);
      });
      if (problems.length) return reply({ ok: false, error: problems.join('; ').replace(/^./, c => c.toUpperCase()) + '.' });
      const left = placesLeft(t);
      if (picked.length > left) return reply({ ok: false, full: true, left: left, error: left ? 'There ' + (left === 1 ? 'is 1 place' : 'are ' + left + ' places') + ' left on this project. Choose up to ' + left + ', or withdraw an invitation that’s still waiting to free a place.'
        : 'This project is full: ' + TEAM_MAX + ' people, including you and anyone with an invitation waiting. Withdraw a waiting invitation or remove someone to free a place.' });
      const note = text(req.note).slice(0, NOTE_MAX);
      picked.forEach(m => t.invites.push({ id: newId('inv'), to: { id: m.id, name: m.name }, by: { id: v.id, name: v.name }, note: note, status: 'pending', sent: now, answered: '', requestId: rid }));
      save(); return done({ invited: picked.map(m => m.name) });
    }
    if (req.action === 'team-answer') {
      const inv = t.invites.find(x => x.id === String(req.invite || '') && x.to && x.to.id === v.id);
      if (!inv) return role ? reply({ ok: false, error: 'That invitation wasn’t found.' }) : notFound();
      if (inv.status === 'withdrawn') return reply({ ok: false, error: 'This invitation was withdrawn.' });
      if (inv.status !== 'pending') return done({ already: inv.status }); // answering twice changes nothing
      if (req.answer === 'accept') {
        if (1 + t.members.length >= TEAM_MAX) return reply({ ok: false, error: 'This project is full right now. Ask its owner to make room.' }); // can't happen: the invitation held a place
        if (!t.members.some(m => m.id === v.id)) t.members.push({ id: v.id, name: v.name, joined: now });
        inv.status = 'accepted';
      } else if (req.answer === 'decline') inv.status = 'declined';
      else return reply({ ok: false, error: 'Accept or decline the invitation.' });
      inv.answered = now; save(); return done({ answered: inv.status });
    }
    // team-change
    const op = String(req.op || '');
    if (op === 'leave') {
      if (role !== 'collaborator') return role === 'owner' ? reply({ ok: false, error: 'You own this project. Delete it if it’s finished, or keep it for later.' }) : notFound();
      t.members = t.members.filter(m => m.id !== v.id); save(); return done({ left: true });
    }
    if (role !== 'owner') return role === 'collaborator' || role === 'coordinator' ? reply({ ok: false, error: 'Only the project’s owner can change the team.' }) : notFound();
    if (op === 'withdraw') {
      const inv = t.invites.find(x => x.id === String(req.invite || '') && x.status === 'pending'); if (!inv) return reply({ ok: false, error: 'That invitation isn’t waiting any more.' });
      inv.status = 'withdrawn'; inv.answered = now; save(); return done();
    }
    if (op === 'remove') {
      const who = String(req.member || ''); if (!t.members.some(m => m.id === who)) return reply({ ok: false, error: 'They’re not on the team.' });
      t.members = t.members.filter(m => m.id !== who); save(); return done();
    }
    return reply({ ok: false, error: 'Unknown team change.' });
  } finally { lock.releaseLock(); }
}

/* ---------- Idea Bank creative discussion (threaded comments) ----------
   The Idea Bank is the writers' room: comments on an idea, replies to comments and replies to replies. One row per comment
   in the "Creators Club discussions" sheet (created next to the other Creators Club sheets on the first comment), never
   in the idea's own JSON, and never in this public repo. Signed-in creators and coordinators only (doPost checks isMentor).
     - The author always comes from the sign-in: a creator's own account, or a coordinator's name with the coordinator code.
       A client-sent name is never used for a creator.
     - Replies must point at a comment on the same idea. Removing a comment keeps its replies (it shows as "removed").
     - Creators edit and remove their own comments; coordinators can remove any comment (moderation).
     - Each post carries a requestId from the page, so a double tap or a retry never posts twice.
     - The older "Built on by the Squad" notes (idea.buildOns) stay in the idea untouched and show as top-level comments
       with stable IDs ("bo-…"), so they can be replied to. migrateBuildOns() copies them into the sheet on the first write;
       running it again adds nothing. */
const DISCUSSION_COLUMNS = [['id','ID'],['ideaId','Idea ID'],['parentId','Reply to'],['authorId','Author account'],['name','Name'],['body','Comment'],['created','Posted'],['updated','Edited'],['deleted','Removed'],['deletedBy','Removed by'],['source','From'],['requestId','Request']];
const DISCUSSION_PAGE = 20, DISCUSSION_MAX = 2000;
// Reads without creating anything: a page view must never make a sheet.
function discussionSheetIfAny() {
  const id = PropertiesService.getScriptProperties().getProperty('DISCUSSIONS_SHEET_ID'); if (!id) return null;
  try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { console.error(err); return null; }
}
function discussionSheet() {
  const found = discussionSheetIfAny(); if (found) return found;
  const props = PropertiesService.getScriptProperties(), ss = SpreadsheetApp.create('Creators Club discussions'), sheet = ss.getSheets()[0];
  sheet.setName('Discussions'); sheet.appendRow(DISCUSSION_COLUMNS.map(c => c[1])); sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, DISCUSSION_COLUMNS.length).setFontWeight('bold').setBackground('#f3eaf1');
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(ROOTS.collab));
  props.setProperty('DISCUSSIONS_SHEET_ID', ss.getId());
  return sheet;
}
const discussionRows = sheet => sheet ? readTable(sheet, DISCUSSION_COLUMNS).filter(r => r.id && r.ideaId) : [];
// A short stable ID from text (FNV-1a, two seeds): the same build-on always gets the same comment ID.
function stableId(s) {
  let a = 0x811c9dc5, b = 0x9747b28c; s = String(s);
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; }
  return a.toString(36) + b.toString(36);
}
function legacyComments(idea) {
  const seen = {};
  return (Array.isArray(idea.buildOns) ? idea.buildOns : []).filter(b => b && b.note).map(b => ({
    id: 'bo-' + stableId(idea.id + '|' + b.name + '|' + b.date + '|' + b.note), ideaId: idea.id, parentId: '', authorId: 'legacy:' + String(b.name || '').trim().toLowerCase(),
    name: String(b.name || ''), body: String(b.note || ''), created: String(b.date || ''), updated: '', deleted: '', deletedBy: '', source: 'buildOn', requestId: ''
  })).filter(c => !seen[c.id] && (seen[c.id] = true));
}
// Every comment on one idea: the sheet's rows, plus build-ons not copied into the sheet yet.
function ideaComments(idea, rows) {
  const mine = rows.filter(r => r.ideaId === idea.id), ids = {}; mine.forEach(r => { ids[r.id] = true; });
  return mine.concat(legacyComments(idea).filter(c => !ids[c.id]));
}
// Idempotent: copies build-ons that aren't in the sheet yet. Returns how many it added.
function migrateBuildOns(ideasList) {
  const sheet = discussionSheet(), have = {}; discussionRows(sheet).forEach(r => { have[r.id] = true; });
  const add = [];
  (ideasList || readIdeas()).forEach(i => legacyComments(i).forEach(c => { if (!have[c.id]) { have[c.id] = true; add.push(c); } }));
  if (add.length) sheet.getRange(sheet.getLastRow() + 1, 1, add.length, DISCUSSION_COLUMNS.length).setValues(add.map(c => DISCUSSION_COLUMNS.map(([k]) => k === 'created' ? (c.created ? new Date(c.created) : '') : c[k] || '')));
  return add.length;
}
function discussionCounts(ideasList) {
  const rows = discussionRows(discussionSheetIfAny()), out = {};
  (ideasList || []).forEach(i => { const n = ideaComments(i, rows).filter(c => !c.deleted).length; if (n) out[i.id] = n; });
  return out;
}
// Who is posting: from the sign-in only.
function discussionAuthor(req) {
  const full = accountName(req.key), coord = isCoordinator(req.key) || isCoordinator(req.coordKey);
  if (full) return { id: 'acct:' + full.trim().toLowerCase(), name: full, roster: rosterName(full), claimed: claimOf(findAccount(full)), coord: coord };
  if (coord) { const n = clean(req.coordName) || 'Coordinator'; return { id: 'coord:' + n.toLowerCase(), name: n, roster: n, claimed: '', coord: true }; }
  return null;
}
function ownsComment(c, me) {
  if (!me || !c) return false;
  if (c.authorId && c.authorId === me.id) return true;
  return /^legacy:/.test(c.authorId) && [me.name, me.roster, me.claimed].some(n => n && sameName(c.name, n)); // a build-on, by name
}
function commentOut(c, me) {
  const gone = !!c.deleted;
  return { id: c.id, parentId: c.parentId || '', name: gone ? '' : c.name, body: gone ? '' : c.body, created: isoTime(c.created), edited: !gone && c.updated ? isoTime(c.updated) : '',
    deleted: gone, mine: !gone && ownsComment(c, me), earlier: c.source === 'buildOn' };
}
const ideaIdOf = v => String(v || '').replace(/[^\w-]/g, '').slice(0, 80);
function discussionReply(req) {
  const me = discussionAuthor(req); if (!me) return reply({ ok: false, locked: true, error: 'Sign in with your own name and password to join the discussion.' });
  me.viewer = viewerOf(req); // private projects: only their team and coordinators (canSee)
  if (req.action === 'discussion-list') return listDiscussion(req, me);
  if (req.action === 'discussion-add') return addComment(req, me);
  return changeComment(req, me);
}
/* discussion-list { ideaId, cursor }: the newest DISCUSSION_PAGE threads (a top-level comment with all its replies), newest
   first, and next (a cursor for the following page, or null). Removed comments only show when they still have replies. */
function listDiscussion(req, me) {
  const idea = readIdeas().find(x => x.id === ideaIdOf(req.ideaId)); if (!idea || !canSee(idea, me.viewer || viewerOf(req))) return notFound();
  const all = ideaComments(idea, discussionRows(discussionSheetIfAny())), kids = {};
  all.forEach(c => { (kids[c.parentId || ''] = kids[c.parentId || ''] || []).push(c); });
  const live = {}, isLive = c => c.id in live ? live[c.id] : (live[c.id] = false, live[c.id] = !c.deleted || (kids[c.id] || []).some(isLive));
  const shown = all.filter(isLive), byId = {}; shown.forEach(c => { byId[c.id] = c; });
  const when = c => Date.parse(isoTime(c.created)) || 0, order = (a, b) => when(a) - when(b) || (a._row || 0) - (b._row || 0); // ties: sheet order
  const tops = shown.filter(c => !c.parentId || !byId[c.parentId]).sort((a, b) => order(b, a));
  const start = Math.max(0, Math.floor(Number(req.cursor) || 0)), page = tops.slice(start, start + DISCUSSION_PAGE), out = [];
  const walk = c => { out.push(commentOut(c, me)); (kids[c.id] || []).filter(k => byId[k.id]).sort(order).forEach(walk); };
  page.forEach(walk);
  return reply({ ok: true, ideaId: idea.id, total: shown.filter(c => !c.deleted).length, threads: tops.length, comments: out, next: start + DISCUSSION_PAGE < tops.length ? start + DISCUSSION_PAGE : null, moderator: !!me.coord });
}
function addComment(req, me) {
  me = me || discussionAuthor(req); if (!me) return reply({ ok: false, locked: true, error: 'Sign in with your own name and password to join the discussion.' });
  const id = ideaIdOf(req.ideaId), body = text(req.body).slice(0, DISCUSSION_MAX), parentId = ideaIdOf(req.parentId), requestId = String(req.requestId || '').replace(/[^\w-]/g, '').slice(0, 40);
  if (!body) return reply({ ok: false, error: 'Write your comment first.' });
  const cache = CacheService.getScriptCache(), count = Number(cache.get('discussion-count') || 0);
  if (count >= 300) return reply({ ok: false, error: 'Lots of comments are coming in right now. Try again in a few minutes.' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const ideasList = readIdeas(), idea = ideasList.find(x => x.id === id); if (!idea || !canSee(idea, me.viewer || viewerOf(req))) return notFound();
    migrateBuildOns(ideasList);
    const sheet = discussionSheet(), rows = discussionRows(sheet);
    const again = requestId && rows.find(r => r.requestId === requestId && r.authorId === me.id);
    if (again) return reply({ ok: true, duplicate: true, comment: commentOut(again, me) });
    let parent = null;
    if (parentId) {
      parent = rows.find(r => r.id === parentId);
      if (!parent) return reply({ ok: false, error: 'The comment you’re replying to wasn’t found. Refresh and try again.' });
      if (parent.ideaId !== idea.id) return reply({ ok: false, error: 'That reply belongs with a different idea.' });
      if (parent.deleted) return reply({ ok: false, error: 'That comment was removed, so it can’t take new replies.' });
    }
    cache.put('discussion-count', String(count + 1), 3600);
    const c = { id: newId('c'), ideaId: idea.id, parentId: parent ? parent.id : '', authorId: me.id, name: me.roster || me.name, body: body, created: new Date(), updated: '', deleted: '', deletedBy: '', source: 'app', requestId: requestId };
    writeRow(sheet, DISCUSSION_COLUMNS, c, 0);
    if (!isPrivate(idea)) logActivity('build', c.name, parent ? 'replied to ' + parent.name + ' on “' + idea.title + '”' : 'joined the discussion on “' + idea.title + '”', 'idea:' + idea.id);
    return reply({ ok: true, comment: commentOut(c, me) });
  } finally { lock.releaseLock(); }
}
// discussion-edit { id, body, expect } (your own) and discussion-delete { id } (your own, or any for coordinators).
function changeComment(req, me) {
  const cid = ideaIdOf(req.id), del = req.action === 'discussion-delete';
  const body = del ? '' : text(req.body).slice(0, DISCUSSION_MAX); if (!del && !body) return reply({ ok: false, error: 'Write your comment first.' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    if (/^bo-/.test(cid)) migrateBuildOns(); // an older build-on: copy it into the sheet before changing it
    const sheet = discussionSheetIfAny(), c = discussionRows(sheet).find(r => r.id === cid);
    if (!c || c.deleted) return reply({ ok: false, error: 'That comment wasn’t found. It may have been removed.' });
    const onIdea = readIdeas().find(x => x.id === c.ideaId); // a comment on a private project: its team and coordinators only, even your own after you leave
    if (onIdea && !canSee(onIdea, me.viewer || viewerOf(req))) return reply({ ok: false, error: 'That comment wasn’t found. It may have been removed.' });
    const own = ownsComment(c, me);
    if (del ? !(own || me.coord) : !own) return reply({ ok: false, error: del ? 'You can remove your own comments.' : 'You can edit your own comments.' });
    if (!del && req.expect && isoTime(c.updated || c.created) !== String(req.expect)) return reply({ ok: false, stale: true, error: 'This comment changed since you opened it. Refresh to see the latest, then try again.' });
    writeRow(sheet, DISCUSSION_COLUMNS, del ? { deleted: new Date(), deletedBy: me.name } : { body: body, updated: new Date() }, c._row);
    const saved = discussionRows(sheet).find(r => r.id === cid);
    return reply({ ok: true, comment: commentOut(saved, me) });
  } finally { lock.releaseLock(); }
}
// Coordinators: run once from the editor (or admin-discussion-migrate) to copy every build-on into the discussions sheet.
function runMigrateBuildOns() { const n = migrateBuildOns(); console.log('Copied ' + n + ' build-on(s) into Creators Club discussions.'); return n; }

function seedIdeas(req) {
  const sheet = ideasSheet(); if (sheet.getLastRow() > 1) return reply({ ok: false, error: 'The Ideas sheet already has ideas.' });
  const rows = (req.ideas || []).slice(0, 300).map(r => {
    const i = cleanIdea(r); i.id = String(r.id || '').replace(/[^\w-]/g, '').slice(0, 80) || 'idea-' + Math.random().toString(36).slice(2, 8);
    ['image','discussionUrl','dueDate'].forEach(k => { if (r[k]) i[k] = text(r[k]).slice(0, 500); });
    if (Array.isArray(r.variations)) i.variations = r.variations.slice(0, 20).map(v => ({ title: text(v.title), text: text(v.text), credit: (v.credit || []).map(clean) }));
    return ideaRow(i, 'Imported');
  });
  if (rows.length) sheet.getRange(2, 1, rows.length, IDEA_COLUMNS.length).setValues(rows);
  return reply({ ok: true, count: rows.length });
}
/* "Pitch an idea to the Squad": open to anyone, no password. Rows go to "Squad pitches for review" for Sarah. */
const SQUAD_PITCH_COLUMNS = [['submitted','Sent'],['name','Name'],['contact','How to reach them'],['title','Idea title'],['series','Series'],['idea','The idea'],['status','Status'],['notes','Notes']];
function saveSquadPitch(req) {
  if (req.website) return reply({ ok: true }); // hidden field only bots fill in
  const p = req.pitch || {};
  if (!clean(p.name) || !text(p.title) || !text(p.idea)) return reply({ ok: false, error: 'Add your name, an idea title and your idea.' });
  const cache = CacheService.getScriptCache(), count = Number(cache.get('squad-pitch-count') || 0);
  if (count >= 60) return reply({ ok: false, error: 'We’re getting a lot of ideas right now. Try again in an hour.' });
  cache.put('squad-pitch-count', String(count + 1), 3600);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    logActivity('review', '', 'A new idea came in through the pitch box: “' + text(p.title).slice(0, 80) + '”', '');
    squadPitchSheet().appendRow(SQUAD_PITCH_COLUMNS.map(([k]) => k === 'submitted' ? new Date() : k === 'status' ? 'New' : k === 'notes' ? '' : k === 'name' ? clean(p.name) : text(p[k]).slice(0, 2000)));
    return reply({ ok: true });
  } finally { lock.releaseLock(); }
}
function squadPitchSheet() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('SQUAD_PITCH_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { console.error(err); } }
  const ss = SpreadsheetApp.create('Squad pitches for review'), sheet = ss.getSheets()[0];
  sheet.setName('Pitches'); sheet.appendRow(SQUAD_PITCH_COLUMNS.map(c => c[1])); sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, SQUAD_PITCH_COLUMNS.length).setFontWeight('bold').setBackground('#f3eaf1');
  sheet.getRange(2, SQUAD_PITCH_COLUMNS.findIndex(c => c[0] === 'status') + 1, 999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['New', 'Added to Idea Bank', 'Not now'], true).build());
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(ROOTS.collab));
  props.setProperty('SQUAD_PITCH_SHEET_ID', ss.getId());
  return sheet;
}
/* Open casting calls: anyone can send a video, no password. Only these projects, videos only, no folder link sent back. */
const OPEN_CASTING = ['Meet the Squad, Part 2: Pass the Toy', 'Tot Squad Round Up: Point & Answer'];
/* Answers from an open casting call (the Round Up questions): one row per person in "Tot Squad Round Up answers",
   one column per question. New questions add a column at the end; nothing is overwritten. */
function answersSheet() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('ANSWERS_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { console.error(err); } }
  const ss = SpreadsheetApp.create('Tot Squad Round Up answers'), sheet = ss.getSheets()[0];
  sheet.setName('Answers'); sheet.appendRow(['Sent', 'Name', 'How to reach them', 'Casting call']); sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#f3eaf1');
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(ROOTS.collab));
  props.setProperty('ANSWERS_SHEET_ID', ss.getId());
  return sheet;
}
function saveCastAnswers(req) {
  const me = accountName(req.key), name = me ? rosterName(me) : clean(req.name), project = clean(req.project);
  if (!castOpenFor(project, req.key)) return reply({ ok: false, error: 'This casting call isn’t taking answers right now.' });
  if (!name) return reply({ ok: false, error: 'Add your name first.' });
  const answers = (Array.isArray(req.answers) ? req.answers : []).slice(0, 30).map(x => ({ q: text(x && x.q).slice(0, 200), a: text(x && x.a).slice(0, 500) })).filter(x => x.q && x.a);
  if (!answers.length) return reply({ ok: false, error: 'Answer at least one question.' });
  const cache = CacheService.getScriptCache(), count = Number(cache.get('answers-count') || 0);
  if (count >= 60) return reply({ ok: false, error: 'Lots of answers are coming in right now. Try again in an hour.' });
  cache.put('answers-count', String(count + 1), 3600);
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sheet = answersSheet(), width = Math.max(sheet.getLastColumn(), 4), head = sheet.getRange(1, 1, 1, width).getValues()[0].map(String);
    answers.forEach(x => { if (head.indexOf(x.q) < 0) { head.push(x.q); sheet.getRange(1, head.length).setValue(x.q).setFontWeight('bold').setBackground('#f3eaf1'); } });
    const row = head.map(h => h === 'Sent' ? new Date() : h === 'Name' ? name : h === 'How to reach them' ? text(req.contact).slice(0, 120) : h === 'Casting call' ? project : ((answers.find(x => x.q === h) || {}).a || ''));
    sheet.appendRow(row);
    countCallResponse(project);
    logActivity('video', name, 'answered the questions for ' + project, '');
    return reply({ ok: true });
  } finally { lock.releaseLock(); }
}
/* What a casting call asks people to send (Dec 3, 2026): 'video' (every call before this, and the default), 'photo'
   (headshots and the like) or 'both'. Posted calls keep it in the "What to send" column of the Casting calls tab
   (Videos / Photos / Photos or videos); the calls in content.js (OPEN_CASTING) take videos. Photos: JPEG, PNG, WebP,
   HEIC or HEIF, up to 25 MB each (the Photo Bucket's limit). Videos: unchanged, up to 2 GB each. */
const CAST_PHOTO_TYPES = /^image\/(jpeg|png|webp|heic|heif)$/, CAST_PHOTO_MAX = 25 * 1024 * 1024;
const CALL_MEDIA = { video: 'Videos', photo: 'Photos', both: 'Photos or videos' };
function callMedia(v) { const s = String(v || '').toLowerCase(); return /photo|image/.test(s) ? (/video|both/.test(s) ? 'both' : 'photo') : s === 'both' ? 'both' : 'video'; }
function castMediaFor(project) {
  if (OPEN_CASTING.some(x => sameName(x, project))) return 'video';
  const r = callRows().find(x => sameName(x.title, project)); return r ? callMedia(r.media) : 'video';
}
function startCastUpload(req) {
  const me = accountName(req.key), name = me ? rosterName(me) : clean(req.name), project = clean(req.project), type = String(req.type || ''), size = Number(req.size);
  // Who it's from, the same way as B-roll and collaboration uploads: signed in = the account (never the name the page
  // sent); otherwise the typed name, matched to the roster only when the match is clear, and kept as self-reported.
  if (!castOpenFor(project, req.key)) return reply({ ok: false, error: 'This casting call isn’t taking submissions right now.' });
  if (!name) return reply({ ok: false, error: 'Add your name first.' });
  if (req.agreed !== true) return reply({ ok: false, error: 'Check the box first.' });
  const media = castMediaFor(project), isVideo = /^video\//.test(type), isPhoto = CAST_PHOTO_TYPES.test(type);
  if (media === 'video' && !isVideo) return reply({ ok: false, error: 'Choose a video file.' });
  if (media === 'photo' && !isPhoto) return reply({ ok: false, error: 'This casting call takes photos: JPEG, PNG, WebP or HEIC.' });
  if (media === 'both' && !isVideo && !isPhoto) return reply({ ok: false, error: 'Choose a photo (JPEG, PNG, WebP or HEIC) or a video.' });
  if (isPhoto && !(size > 0 && size <= CAST_PHOTO_MAX)) return reply({ ok: false, error: 'Photos can be up to 25 MB each.' });
  if (isVideo && !(size > 0 && size <= MAX_BYTES)) return reply({ ok: false, error: 'Videos can be up to 2 GB.' });
  const cache = CacheService.getScriptCache(), count = Number(cache.get('cast-count') || 0);
  if (count >= 60) return reply({ ok: false, error: 'Lots of videos are coming in right now. Try again in an hour.' });
  cache.put('cast-count', String(count + 1), 3600);
  const who = canonical(me ? { name: name, id: accountIdOf(req.key), by: 'account' } : Object.assign(contributorName(name), { by: isCoordinator(req.key) ? 'coordinator' : 'self-reported' }));
  const folder = contributorFolder(() => childFolder(DriveApp.getFolderById(ROOTS.collab), project), who.name);
  const origin = ORIGINS.indexOf(req.origin) >= 0 ? req.origin : ORIGINS[0];
  const contact = text(req.contact).slice(0, 120);
  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
    method: 'post', contentType: 'application/json; charset=UTF-8',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(size), Origin: origin },
    payload: JSON.stringify({ name: cleanFile(req.fileName), parents: [folder.getId()], description: 'Sent by ' + who.name + ' for ' + project + ' (casting call)' + (contact ? '. Reach them at: ' + contact : ''), appProperties: contributorProps(who) }),
    muteHttpExceptions: true
  });
  const headers = res.getHeaders(), uploadUrl = headers.Location || headers.location;
  if (res.getResponseCode() !== 200 || !uploadUrl) return reply({ ok: false, error: 'Drive didn’t accept the upload. Try again in a minute.' });
  return reply({ ok: true, uploadUrl: uploadUrl }); // no folder link: submissions stay private
}
/* B-roll uploads, from creators and from any specialist, land in "B-roll to review" (private to the shared drive's
   members). The B-Roll Library itself is link-viewable, so clips only move there once a coordinator has checked them
   for faces, client details and permission. */
/* ---------- Casting calls posted by creators ("Casting calls" tab of the Creators Club program sheet) ----------
   Any creator signed in with their own password, or a coordinator, can post one.
   Creators Club calls are live right away for signed-in creators. Public calls are live for the Creators Club right
   away and show on the public page only after a coordinator approves them. A creator's edit to an approved public
   call's wording sends it back for approval. Videos go to a folder named after the call, like every casting call. */
const CALL_TAB = 'Casting calls';
const CALL_MEDIA_COL = ['media', 'What to send']; // added Dec 3, 2026: appended to the tab the first time a call is saved; empty means Videos
const CALL_PITCH_COL = ['videoPitch', 'Video pitch']; // added Dec 2026: appended the first time a call is saved; the host's video pitch (JSON, set only by the script)
const callCols = () => { let c = CLUB_TABS[CALL_TAB]; if (!c.some(x => x[0] === 'media')) c = c.concat([CALL_MEDIA_COL]); if (!c.some(x => x[0] === 'videoPitch')) c = c.concat([CALL_PITCH_COL]); return c; };
// Reads without creating anything: a page view must never make a sheet or a tab.
function callSheetIfAny() {
  const id = PropertiesService.getScriptProperties().getProperty('CLUB_SHEET_ID'); if (!id) return null;
  try { return SpreadsheetApp.openById(id).getSheetByName(CALL_TAB); } catch (err) { console.error(err); return null; }
}
function callRows() { const sh = callSheetIfAny(); return sh ? readTable(sh, callCols()).filter(r => r.id && r.title) : []; }
const callLines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
const listOf = (v, n, max) => (Array.isArray(v) ? v : String(v || '').split('\n')).map(x => text(x).slice(0, max)).filter(Boolean).slice(0, n);
function callOpen(r) { const due = isoDay(r.deadline); return sameName(r.status, 'Open') && (!due || due >= todayIso()); }
function callPublic(r) { return callOpen(r) && sameName(r.audience, 'Public') && sameName(r.review, 'Approved'); }
function callOut(r, full, v) {
  const o = { id: r.id, title: r.title, audience: sameName(r.audience, 'Public') ? 'public' : 'network', media: callMedia(r.media), description: r.description, instructions: r.instructions,
    steps: callLines(r.steps), questions: callLines(r.questions), deadline: isoDay(r.deadline), lead: full ? r.lead : String(r.lead || '').split(/\s+/)[0] }; // first name only in public
  if (full) Object.assign(o, { open: callOpen(r), status: sameName(r.status, 'Closed') ? 'closed' : 'open', review: sameName(r.review, 'Approved') ? 'approved' : sameName(r.review, 'Waiting') ? 'waiting' : '',
    reviewNote: r.reviewNote, ideaId: r.ideaId, responses: Number(r.responses) || 0, posted: isoTime(r.posted), updated: isoTime(r.updated) });
  if (full) { const p = pitchOut(parsePitch(r.videoPitch), v); if (p) o.videoPitch = p; } // members only for now: signed out never gets one
  return o;
}
function allCalls() { return callRows().map(r => callOut(r, true)).reverse(); }
const ownsCall = (r, me) => !!me && sameName(r.owner, me);
/* GET ?action=casting. Signed out: approved public calls only (no contact details, cached for 2 minutes).
   Signed in: every open call, plus your own closed ones. Coordinators: every call. */
function castingReply(p) {
  const coord = isCoordinator(p.coord) || isCoordinator(p.key), me = accountName(p.key);
  if (!coord && !me) {
    const cache = CacheService.getScriptCache(), hit = cache.get('calls-public');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const out = JSON.stringify({ ok: true, calls: callRows().filter(callPublic).map(r => callOut(r, false)) });
    cache.put('calls-public', out, 120);
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  }
  const v = viewerOf(p), ideasNow = readIdeas(), hidden = id => { const i = id && ideasNow.find(x => x.id === id); return !!i && !canSee(i, v); };
  return reply({ ok: true, calls: callRows().filter(r => coord || callOpen(r) || ownsCall(r, me)).map(r => {
    const o = Object.assign(callOut(r, true, v), { mine: coord || ownsCall(r, me) }); if (hidden(o.ideaId)) o.ideaId = ''; return o; // a private project's link stays with its team
  }).reverse() });
}
// Casting calls in content.js (OPEN_CASTING) take videos from anyone; posted calls follow their own audience.
function castOpenFor(project, key) {
  if (OPEN_CASTING.indexOf(project) >= 0) return true;
  const r = callRows().find(x => sameName(x.title, project) && callOpen(x)); if (!r) return false;
  return callPublic(r) || isMentor(key);
}
function countCallResponse(project) {
  try {
    const sh = callSheetIfAny(); if (!sh) return;
    const r = readTable(sh, callCols()).find(x => x.id && sameName(x.title, project)); if (!r) return;
    writeRow(sh, callCols(), { responses: (Number(r.responses) || 0) + 1 }, r._row);
  } catch (err) { console.error(err); }
}
function callEditor(req) {
  if (isCoordinator(req.coordKey) || isCoordinator(req.key)) return { coord: true, name: clean(req.coordName) || 'Coordinator', full: '' };
  const full = accountName(req.key); return full ? { coord: false, name: rosterName(full), full: full } : null;
}
// POST call-save { call: { id?, title, description, instructions, steps, questions, deadline, audience: 'network'|'public', media: 'video'|'photo'|'both', ideaId? } }
function saveCall(req) {
  const ed = callEditor(req); if (!ed) return reply({ ok: false, error: 'Sign in with your own name and password to post a casting call.' });
  const c = req.call || {}, title = clean(c.title), description = text(c.description).slice(0, 600), instructions = text(c.instructions).slice(0, 300);
  if (!title) return reply({ ok: false, error: 'Give your casting call a title.' });
  if (sameName(title, VIDEO_PITCHES)) return reply({ ok: false, error: 'Another casting call already uses that title. Try a different one.' }); // that folder holds video pitches
  if (!description) return reply({ ok: false, error: 'Say what the video is about.' });
  if (!instructions) return reply({ ok: false, error: 'Say what people should send.' });
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(String(c.deadline || '')) ? String(c.deadline) : '';
  if (deadline && deadline < todayIso()) return reply({ ok: false, error: 'Pick a due date that hasn’t passed.' });
  const audience = c.audience === 'public' ? 'Public' : 'Creators Club';
  const media = c.media === undefined ? '' : callMedia(c.media); // an older page that doesn't send it leaves the call as it was
  const fields = { title: title, description: description, instructions: instructions, steps: listOf(c.steps, 8, 200).join('\n'), questions: listOf(c.questions, 10, 200).join('\n'), deadline: deadline, audience: audience };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sheet = clubSheet(CALL_TAB); ensureHeaders(sheet, callCols()); // adds "What to send" to an older tab, at the end
    const rows = readTable(sheet, callCols()).filter(r => r.id);
    const id = String(c.id || '').replace(/[^\w-]/g, '').slice(0, 60), before = id ? rows.find(r => r.id === id) : null;
    fields.media = CALL_MEDIA[media || (before ? callMedia(before.media) : 'video')];
    if (id && !before) return reply({ ok: false, error: 'That casting call wasn’t found. Refresh the page and try again.' });
    if (before && !ed.coord && !ownsCall(before, ed.full)) return reply({ ok: false, error: 'You can edit the casting calls you posted. Ask a coordinator about this one.' });
    if (rows.some(r => r.id !== id && sameName(r.title, title)) || OPEN_CASTING.some(x => sameName(x, title))) return reply({ ok: false, error: 'Another casting call already uses that title. Try a different one.' });
    if (before && (Number(before.responses) || 0) > 0 && !sameName(before.title, title)) return reply({ ok: false, error: 'People have already sent videos for this call, so its title can’t change. Its videos are filed under it.' });
    // Public calls: a coordinator's own call is approved; a creator's waits. Changing only the due date keeps an approval.
    const wording = ['title', 'description', 'instructions', 'steps', 'questions'].some(k => !before || String(before[k]) !== fields[k]) || (!!before && callMedia(before.media) !== callMedia(fields.media)); // asking for photos instead is a change to review too
    fields.review = audience !== 'Public' ? '' : ed.coord ? 'Approved' : before && sameName(before.audience, 'Public') && sameName(before.review, 'Approved') && !wording ? 'Approved' : 'Waiting';
    if (fields.review === 'Approved' && ed.coord) fields.reviewedBy = ed.name;
    if (audience === 'Public' && fields.review === 'Waiting') fields.reviewNote = '';
    Object.assign(fields, { updated: new Date(), updatedBy: ed.name });
    let row;
    if (before) row = writeRow(sheet, callCols(), fields, before._row);
    else {
      let ideaId = String(c.ideaId || '').replace(/[^\w-]/g, '').slice(0, 80);
      if (ideaId && isPrivate(readIdeas().find(x => x.id === ideaId))) ideaId = ''; // first release: a call never links to a private project (its text stands on its own)
      Object.assign(fields, { id: newId('call'), status: 'Open', lead: ed.name, owner: ed.full, ideaId: ideaId, responses: 0, posted: new Date() });
      row = writeRow(sheet, callCols(), fields, 0);
      if (ideaId) moveIdeaToCasting(ideaId, ed);
    }
    CacheService.getScriptCache().remove('calls-public');
    const saved = readTable(sheet, callCols()).find(r => r._row === row);
    if (!before) logActivity('cast', ed.name, 'posted a casting call: “' + title + '”' + (audience === 'Public' ? ' (public once a coordinator approves it)' : ''), 'call:' + saved.id);
    return reply({ ok: true, call: Object.assign(callOut(saved, true, viewerOf(req)), { mine: true }) });
  } finally { lock.releaseLock(); }
}
// A call posted from an idea moves that idea from Idea to Casting, when the poster can edit it (credited or leading).
function moveIdeaToCasting(id, ed) {
  try {
    const found = ideaRowAt(id); if (found.at < 1) return;
    const idea = readIdeas().find(x => x.id === id); if (!idea || idea.stage !== 'idea' || isPrivate(idea)) return;
    const leads = String(idea.lead || '').split(/\s*&\s*/).map(x => x.trim());
    const mine = ed.coord || creditedTo(idea, { name: ed.full, roster: ed.name, claimed: ed.full ? claimOf(findAccount(ed.full)) : '' }) || leads.some(l => sameName(l, ed.name));
    if (!mine) return;
    idea.stage = 'casting';
    found.sheet.getRange(found.at + 1, 1, 1, IDEA_COLUMNS.length).setValues([ideaRow(idea, ed.name)]);
  } catch (err) { console.error(err); }
}
// POST call-status { id, status: 'open'|'closed' }: the poster or a coordinator closes or reopens a call.
function setCallStatus(req) {
  const ed = callEditor(req); if (!ed) return reply({ ok: false, error: 'Sign in with your own name and password first.' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sheet = clubSheet(CALL_TAB), r = readTable(sheet, callCols()).find(x => x.id && x.id === String(req.id || ''));
    if (!r) return reply({ ok: false, error: 'That casting call wasn’t found. Refresh the page and try again.' });
    if (!ed.coord && !ownsCall(r, ed.full)) return reply({ ok: false, error: 'You can close the casting calls you posted.' });
    const open = req.status === 'open';
    if (open && isoDay(r.deadline) && isoDay(r.deadline) < todayIso()) return reply({ ok: false, error: 'Its due date has passed. Edit the call and pick a new date to reopen it.' });
    writeRow(sheet, callCols(), { status: open ? 'Open' : 'Closed', updated: new Date(), updatedBy: ed.name }, r._row);
    CacheService.getScriptCache().remove('calls-public');
    const saved = readTable(sheet, callCols()).find(x => x._row === r._row);
    return reply({ ok: true, call: Object.assign(callOut(saved, true, viewerOf(req)), { mine: true }) });
  } finally { lock.releaseLock(); }
}
// Coordinator tools (club.gs adminReply): decision approve | club (keep it in the Creators Club) | close | open.
function adminCall(req, who) {
  const sheet = clubSheet(CALL_TAB), r = readTable(sheet, callCols()).find(x => x.id && x.id === String(req.id || ''));
  if (!r) throw new Error('That casting call wasn’t found. Refresh and try again.');
  const note = text(req.note).slice(0, 300), patch = { reviewedBy: who, updated: new Date(), updatedBy: who };
  if (req.decision === 'approve') Object.assign(patch, { audience: 'Public', review: 'Approved', reviewNote: note });
  else if (req.decision === 'club') Object.assign(patch, { audience: 'Creators Club', review: '', reviewNote: 'Kept in the Creators Club' + (note ? ': ' + note : '') });
  else if (req.decision === 'close' || req.decision === 'open') patch.status = req.decision === 'open' ? 'Open' : 'Closed';
  else throw new Error('Unknown decision.');
  writeRow(sheet, callCols(), patch, r._row);
  CacheService.getScriptCache().remove('calls-public');
}
const BROLL_REVIEW = 'B-roll to review';
function brollReviewFolder() { return childFolder(DriveApp.getFolderById(ROOTS.collab), BROLL_REVIEW); }
function startBrollUpload(req) {
  const name = clean(req.name), type = String(req.type || ''), size = Number(req.size);
  if (!name) return reply({ ok: false, error: 'Add your name first.' });
  if (req.agreed !== true) return reply({ ok: false, error: 'Check the permission box first.' });
  if (!/^(video|image)\//.test(type)) return reply({ ok: false, error: 'Only videos and photos can be uploaded here.' });
  if (!(size > 0 && size <= MAX_BYTES)) return reply({ ok: false, error: 'Files can be up to 2 GB each.' });
  const cache = CacheService.getScriptCache(), count = Number(cache.get('broll-count') || 0);
  if (count >= 120) return reply({ ok: false, error: 'Lots of clips are coming in right now. Try again in an hour.' });
  cache.put('broll-count', String(count + 1), 3600);
  const who = canonical(Object.assign(contributorName(name), { by: 'self-reported' })); // no sign-in: the name is what they typed, matched to the roster when it clearly fits
  const sender = req.onBehalf === true ? accountName(req.key) : ''; // a signed-in creator sending someone else's clips: who sent them, kept apart from whose they are (as photos.gs)
  const sentBy = sender ? '. Sent by ' + sender + ' for ' + who.name + ' (self-reported)' : '';
  const folder = contributorFolder(() => brollReviewFolder(), who.name);
  const origin = ORIGINS.indexOf(req.origin) >= 0 ? req.origin : ORIGINS[0];
  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
    method: 'post', contentType: 'application/json; charset=UTF-8',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(size), Origin: origin },
    payload: JSON.stringify({ name: cleanFile(req.fileName), parents: [folder.getId()], description: 'B-roll from ' + who.name + (who.name !== name ? ' (typed as “' + name + '”)' : '') + sentBy + ' (sent from the B-roll library page, not yet reviewed)',
      appProperties: Object.assign(contributorProps(who), sender ? { sentBy: String(sender).slice(0, 60) } : {}) }),
    muteHttpExceptions: true
  });
  const headers = res.getHeaders(), uploadUrl = headers.Location || headers.location;
  if (res.getResponseCode() !== 200 || !uploadUrl) return reply({ ok: false, error: 'Drive didn’t accept the upload. Try again in a minute.' });
  return reply({ ok: true, uploadUrl: uploadUrl }); // no folder link: clips stay private until reviewed
}
/* Activity feed ("What's new" in the app, creators only): one row per event in "Creators Club activity". */
function activitySheet() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('ACTIVITY_SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id).getSheets()[0]; } catch (err) { console.error(err); } }
  const ss = SpreadsheetApp.create('Creators Club activity'), sheet = ss.getSheets()[0];
  sheet.setName('Activity'); sheet.appendRow(['When', 'Type', 'Who', 'What', 'Link']); sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#f3eaf1');
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(ROOTS.collab));
  props.setProperty('ACTIVITY_SHEET_ID', ss.getId());
  return sheet;
}
function logActivity(type, who, what, link) { try { activitySheet().appendRow([new Date(), type, clean(who), text(what).slice(0, 300), String(link || '').slice(0, 300)]); } catch (err) { console.error(err); } }
function readActivity() {
  const sheet = activitySheet(), last = sheet.getLastRow(); if (last < 2) return [];
  const start = Math.max(2, last - 39);
  return sheet.getRange(start, 1, last - start + 1, 5).getValues().reverse().map(r => ({ when: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), type: String(r[1]), who: String(r[2]), what: String(r[3]), link: String(r[4]) }));
}
// Called by the page after a video, clip or casting call photo finishes uploading. Only logs files that really are new in the Squad's folders.
function uploadDone(req) {
  const id = String(req.fileId || '').replace(/[^\w-]/g, ''); if (!id) return reply({ ok: false });
  const cache = CacheService.getScriptCache(); if (cache.get('done-' + id)) return reply({ ok: true }); cache.put('done-' + id, '1', 21600);
  let file; try { file = DriveApp.getFileById(id); } catch (err) { return reply({ ok: false }); }
  if (Date.now() - file.getDateCreated().getTime() > 3 * 3600 * 1000) return reply({ ok: false });
  const person = file.getParents().hasNext() ? file.getParents().next() : null; if (!person) return reply({ ok: false });
  const up = person.getParents().hasNext() ? person.getParents().next() : null; if (!up) return reply({ ok: false });
  const top = up.getParents().hasNext() ? up.getParents().next() : null;
  if (up.getName() === VIDEO_PITCHES && top && top.getId() === ROOTS.collab) return reply({ ok: true }); // a video pitch is planning: never a submission, B-roll or a call response
  if (up.getId() === ROOTS.broll) logActivity('broll', person.getName(), 'added B-roll: ' + file.getName(), file.getUrl());
  else if (up.getName() === BROLL_REVIEW && top && top.getId() === ROOTS.collab) logActivity('broll', person.getName(), 'sent B-roll for review: ' + file.getName(), ''); // private until reviewed
  else if (top && top.getId() === ROOTS.collab) { const photo = /^image\//.test(String(file.getMimeType())); logActivity(photo ? 'photo' : 'video', person.getName(), (photo ? 'sent a photo for ' : 'sent a video for ') + up.getName(), file.getUrl()); countCallResponse(up.getName()); castVideosRefresh(); }
  else return reply({ ok: false });
  return reply({ ok: true });
}
// Plain text only, and never a formula.
function text(s) { const t = String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 3000); return /^[=+\-@]/.test(t) ? "'" + t : t; }

/* GET ?action=reels: the Reels – Status Report sheet as JSON for the Reels page (cached for 2 minutes). */
const REELS_SHEET_ID = moved('1onXGs-dUEvschflMisc0GW0ozzqsRimchQuYtzxbtfg');
function doGet(e) {
  RUN = {}; // per-request memo (club.gs)
  const action = e && e.parameter && e.parameter.action;
  // Meet the Squad names (Dec 7, 2026): full names only with a sign-in (a member or coordinator key); signed out, first
  // name and last initial, the public credit standard. Bios and one-word Squad claims ("Kristin") are the same for both.
  if (action === 'bios') { const all = readBios(); return reply({ ok: true, bios: isMentor(e.parameter.key) ? all : all.map(b => ({ name: shortName(b.name), claimed: shortName(b.claimed), bio: b.bio })) }); } // the bios creators wrote for Meet the Squad
  if (action === 'claimed') { const full = isMentor(e.parameter.key); return reply({ ok: true, claimed: full ? claimedNames() : claimedNames().map(shortName), claims: full ? claimedPairs() : claimedPairs().map(c => ({ claimed: shortName(c.claimed), name: shortName(c.name) })) }); } // Squad names already claimed (club.gs)
  if (action === 'casting') return castingReply(e.parameter); // public calls for everyone; Creators Club calls only with a sign-in
  if (action === 'broll-library' && !isMentor(e.parameter.key)) return brollLibraryPublic(); // signed out: folders and clip previews, never a link
  if (action === 'cast-videos' && !isMentor(e.parameter.key)) return castVideosPublic(); // signed out: who sent footage for public calls, with a preview, never a link
  if (action === 'photo-library') return photoLibraryReply(e.parameter); // the whole Squad, no sign-in (Taylor, Nov 30, 2026): approved photos only, no Drive links (photos.gs)
  if (action === 'photo-thumbs') return photoThumbsReply(e.parameter); // previews as image data; the files stay private in Drive
  if (action === 'photo-full') return photoFullReply(e.parameter); // one photo, larger; coordinators also get the Drive link
  if (action === 'made') return madeReply(); // Made by the Squad: published Reels coordinators added, for everyone (club.gs)
  if (action && !isMentor(e.parameter.key)) return locked();
  if (action === 'ideas') return ideasReply(e.parameter); // creators only; private projects only to their team and coordinators; counts = live discussion comments per idea
  if (action === 'broll-library') return brollLibraryReply(e.parameter); // creators only: approved B-roll, synced from Drive
  if (action === 'cast-videos') return castVideosReply(e.parameter); // creators only: videos sent in for each casting call
  if (action === 'club') { const me = accountName(e.parameter.key); return reply(clubForCreator(me ? rosterName(me) : clean(e.parameter.name))); }
  if (action === 'club-history') return reply(clubHistory(e.parameter)); // your own logged posts and stories, a page at a time (club.gs)
  if (action === 'gate') return reply({ ok: true });
  if (action === 'activity') return reply({ ok: true, activity: readActivity() });
  if (action === 'applications') { if (!isCoordinator(e.parameter.coord)) return locked(); return reply({ ok: true, applications: readApplications() }); } // applicants' details: coordinators only
  if (action === 'drivemap') { const all = PropertiesService.getScriptProperties().getProperties(), map = {}; Object.keys(all).filter(k => k.indexOf('C_') === 0).forEach(k => { map[k.slice(2)] = all[k]; }); return reply({ ok: true, map: map }); } // old Drive ID -> copy, for scripts/relink-drive.cjs
  if (action === 'brief') return briefReply(String(e.parameter.id || ''));
  if (action !== 'reels') return reply({ ok: true, service: 'Tot Squad Creators Club uploads' });
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get('reels');
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const out = JSON.stringify({ ok: true, updated: new Date().toISOString(), reels: readReels() });
    cache.put('reels', out, 120);
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'Couldn’t read the Reels sheet.' });
  }
}
/* GET ?action=brief&id=DOC_ID: a brief doc as HTML. Only docs linked in the Reels sheet can be read. */
function briefReply(id) {
  if (!/^[\w-]{20,}$/.test(id)) return reply({ ok: false, error: 'Unknown brief.' });
  try {
    const cache = CacheService.getScriptCache();
    const hit = cache.get('brief:' + id);
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const allowed = readReels().some(r => docId(r.briefUrl) === id);
    if (!allowed) return reply({ ok: false, error: 'That brief isn’t on the Reels sheet.' });
    const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '/export?mimeType=text/html', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return reply({ ok: false, error: 'Couldn’t open that brief.' });
    const title = DriveApp.getFileById(id).getName();
    const out = JSON.stringify({ ok: true, title: title, html: res.getContentText() });
    if (out.length < 90000) cache.put('brief:' + id, out, 600);
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'Couldn’t open that brief.' });
  }
}
function docId(url) { const m = String(url || '').match(/\/document\/d\/([\w-]+)/); return m ? m[1] : ''; }
function readReels() {
  const sheet = SpreadsheetApp.openById(REELS_SHEET_ID).getSheets()[0];
  const values = sheet.getDataRange().getDisplayValues();
  const links = sheet.getDataRange().getRichTextValues();
  const reels = []; let ideas = false;
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const title = String(row[0] || '').trim();
    if (!title) continue;
    if (/^future ideas/i.test(title)) { ideas = true; continue; }
    const link = c => { const v = String(row[c] || '').trim(); if (/^https?:\/\//.test(v)) return v; const rt = links[r][c]; return (rt && rt.getLinkUrl()) || ''; };
    const promptCell = String(row[2] || '').trim();
    reels.push({
      title: title, lead: String(row[1] || '').trim(),
      prompt: /^https?:\/\//.test(promptCell) ? '' : promptCell,
      briefUrl: movedUrl(/^https?:\/\//.test(promptCell) ? promptCell : link(2)),
      deadline: String(row[3] || '').trim(), status: ideas ? 'IDEA' : String(row[4] || '').trim(),
      folderUrl: movedUrl(link(5)), row: r + 1
    });
  }
  return reels;
}



// Who can use the members' tools: a creator signed in with their own password, or a coordinator.
// The shared creator password (MENTOR_PASSCODE) is NOT a key: it only opens "Set up your password" (club.gs).
function isMentor(key) {
  return !!String(key || '').trim() && (isCoordinator(key) || !!accountName(key));
}
function locked() { return reply({ ok: false, locked: true, error: 'That mentor password doesn’t match.' }); }

function childFolder(parent, name) {
  const found = parent.getFoldersByName(name);
  return found.hasNext() ? found.next() : parent.createFolder(name);
}
/* Contributors (Dec 2, 2026). Uploads used to file under whatever name came in, matched to Drive folders exactly, so
   "kristin smith" and "Kristin Smith" made two folders. Now a name is matched to the Creators Club roster when the
   match is clear: the same full name ignoring capitals, spacing and punctuation, or a first name (or, since Dec 8, a
   first name and last initial) that only one roster member has. Anything else stays as typed. The person's folder is found the same loose way, so a different spelling
   reuses the folder that's there. Existing folders and files are never merged, moved or renamed. */
const looseName = s => clean(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
function contributorName(typed) {
  const name = clean(typed), key = looseName(name); if (!key) return { name: name, id: '' };
  let roster = []; try { roster = readTable(clubSheet('Members'), CLUB_TABS['Members']).map(m => String(m.name || '').trim()).filter(Boolean); } catch (err) { console.error(err); }
  const exact = roster.filter(n => looseName(n) === key);
  const firsts = key.indexOf(' ') < 0 ? roster.filter(n => looseName(n.split(/\s+/)[0]) === key) : [];
  // Dec 8, 2026: signed-out name pickers show "Kristin J." (shortName), so a first name and last initial matches the one
  // roster member it fits. Two people with the same first name and initial: no guess, it stays as typed.
  const w = key.split(' '), initials = w.length === 2 && w[1].length === 1 ? roster.filter(n => { const r = looseName(n).split(' '); return r.length > 1 && r[0] === w[0] && r[r.length - 1].charAt(0) === w[1]; }) : [];
  const hit = exact.length === 1 ? exact[0] : exact.length ? '' : firsts.length === 1 ? firsts[0] : initials.length === 1 ? initials[0] : '';
  const acct = hit ? findAccount(hit) : null;
  return { name: hit || name, id: acct && acct.hash ? String(acct.id) : '' };
}
// The account ID inside a signed-in key ("acct.<id>.<secret>"); only used after accountName has checked the key.
function accountIdOf(key) { const m = String(key || '').match(/^acct\.([\w-]{8,40})\./); return m ? m[1] : ''; }
// Stable attribution on the Drive file itself: survives a folder being renamed or a clip being moved into the library.
function contributorProps(who) { return { contributor: String(who.name).slice(0, 60), contributorId: who.id || '', attribution: who.by }; }
// A person's folder: the existing one whose name matches loosely (an exact match wins), otherwise a new one.
function personFolder(parent, name) {
  const want = looseName(name), it = parent.getFolders(); let loose = null;
  while (it.hasNext()) { const f = it.next(); if (f.getName() === name) return f; if (!loose && looseName(f.getName()) === want) loose = f; }
  return loose || parent.createFolder(name);
}
/* Contributor folders (Dec 6, 2026): one folder per person in each call, project and B-roll stage, named with their
   canonical full name. CONTRIBUTOR_ALIASES (script property, JSON {"variation": "Canonical Name"}) holds confirmed
   variations, such as a roster name that differs from someone's confirmed full name. It lives in the script, not this
   public repository, and changes only the folder and credit name: never the account, its ID or the roster. Exact
   matches only (ignoring capitals, spacing and punctuation), so similar names are never combined. The Photo Bucket
   doesn't use it. */
function contributorAliases() {
  if (RUN.aliases) return RUN.aliases;
  let v = {}; try { v = JSON.parse(PropertiesService.getScriptProperties().getProperty('CONTRIBUTOR_ALIASES') || '{}'); } catch (err) { console.error('CONTRIBUTOR_ALIASES isn’t valid JSON'); }
  const map = {}; if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(k => { const to = clean(v[k]); if (looseName(k) && to) map[looseName(k)] = to; });
  return (RUN.aliases = map);
}
function canonical(who) { const to = contributorAliases()[looseName(who.name)]; return to ? Object.assign({}, who, { name: to }) : who; }
// Finding or making a person's folder (and their call's or project's folder) under the script lock, so two uploads
// starting at the same moment can't each make one. Only the lookup is locked; the upload itself isn't.
function contributorFolder(parentOf, name) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { return personFolder(parentOf(), name); } finally { lock.releaseLock(); }
}
function clean(s) { return String(s || '').replace(/[^\p{L}\p{N} '’&.,#:()!?-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 80); }
function cleanFile(s) { return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 120) || 'clip'; }
function reply(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- B-roll library sync (b-roll.html, creators only) ----------
   GET ?action=broll-library&key=…  Signed-in creators and coordinators get Drive links (brollLibraryReply checks isMentor
   again); without a sign-in, brollLibraryPublic returns the same folders and previews with no links. It lists APPROVED clips only:
     - every folder directly inside the B-Roll Library (ROOTS.broll), one per specialist, and
     - folders a coordinator added with addBrollFolder() (script property BROLL_EXTRA_FOLDERS), for approved
       footage kept somewhere else in the shared drive.
   Never "B-roll to review", which is where new uploads wait (it lives at the shared drive's top level, and any
   folder named like it is skipped). The request takes no folder ID, so nobody can ask for another folder.
   Approving a clip = moving it, in Drive, from B-roll to review / <Name> into B-Roll Library / <Name>.
   Speed (Dec 1, 2026): one Drive scan makes both answers (members' with links, everyone's with previews only) and is
   saved for 30 minutes. warmBrollLibrary() runs every 10 minutes from a time-driven trigger, so visitors always get a
   saved answer and Drive's preview links (signed, short-lived) are never more than a few minutes old. brollRefresh()
   (Coordinator tools > Refresh from Drive, admin-broll) rebuilds it on the spot. */
const BROLL_CACHE = 'broll-library-v2', BROLL_TTL = 1800, BROLL_MAX_FOLDERS = 60, BROLL_MAX_CLIPS = 300, BROLL_QUERY_FOLDERS = 20;
const BROLL_CATS = ['aisles', 'strollers', 'car-seats', 'nursery', 'feeding', 'babywearing', 'registry', 'squad'];
// Filename words → category. Conservative on purpose: anything unclear is "other" rather than a wrong label.
const BROLL_WORDS = [
  ['strollers', /\b(strollers?|wagons?|bugaboo|uppababy|vista|cruz|minu|joolz|nuna\s+(mixx|trvl|swiv)|bob\s+gear)\b/i],
  ['car-seats', /\b(car[\s-]?seats?|carseats?|car seat base|isofix|latch)\b/i],
  ['nursery', /\b(nursery|crib|bassinet|halo|sleep|swaddle|mattress|glider)\b/i],
  ['feeding', /\b(feeding|bottles?|bibs?|pump(ing)?|high[\s-]?chair|formula|nursing pillow)\b/i],
  ['babywearing', /\b(babywearing|carriers?|ergo|wrap|sling)\b/i],
  ['registry', /\b(registry|scan(ning)?|target app)\b/i],
  ['aisles', /\b(aisles?|inside target|store walk|shelf|shelves)\b/i],
  ['squad', /\b(squad|tot squad shirt|totsquad shirt|entrance)\b/i]
];
function brollCategory(name, description) {
  const tag = String(description || '').match(/#([a-z-]+)/i); if (tag && BROLL_CATS.indexOf(tag[1].toLowerCase()) >= 0) return tag[1].toLowerCase(); // a coordinator's #tag in the file's Drive description wins
  const base = String(name || '').replace(/\.[a-z0-9]{2,4}$/i, ''), prefix = base.split('_')[0].toLowerCase().replace(/\s+/g, '-');
  if (base.indexOf('_') > 0 && BROLL_CATS.indexOf(prefix) >= 0) return prefix; // the naming rule on the page: category_what.mov
  const hits = BROLL_WORDS.filter(([, re]) => re.test(base.replace(/[_-]+/g, ' '))).map(([c]) => c);
  return hits.length === 1 ? hits[0] : 'other'; // two different matches is a guess, so it isn't labelled
}
function brollTitle(name) {
  let t = String(name || '').replace(/\.[a-z0-9]{2,4}$/i, '');
  t = t.replace(/^(b[\s-]?roll)\s*[-–:]\s*/i, ''); // "B-roll - Halo" → "Halo"
  const cat = t.split('_')[0].toLowerCase(); if (t.indexOf('_') > 0 && BROLL_CATS.indexOf(cat.replace(/\s+/g, '-')) >= 0) t = t.slice(t.indexOf('_') + 1);
  t = t.replace(/[_]+/g, ' ').replace(/\s+-\s+/g, ' · ').replace(/(\w)-(?=\w)/g, '$1 ').replace(/\s+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Clip';
}
const brollLength = ms => { const s = Math.round(Number(ms) / 1000); return s > 0 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : ''; };
// Drive API v3 list with paging (shared drives included).
function driveList(q, fields, limit) {
  const out = []; let page = '';
  do {
    const url = 'https://www.googleapis.com/drive/v3/files?supportsAllDrives=true&includeItemsFromAllDrives=true&corpora=allDrives&pageSize=200&orderBy=name'
      + '&q=' + encodeURIComponent(q) + '&fields=' + encodeURIComponent('nextPageToken,files(' + fields + ')') + (page ? '&pageToken=' + encodeURIComponent(page) : '');
    const res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) throw new Error('Drive list failed (' + res.getResponseCode() + ')');
    const data = JSON.parse(res.getContentText()); (data.files || []).forEach(f => out.push(f)); page = data.nextPageToken || '';
  } while (page && out.length < limit);
  return out.slice(0, limit);
}
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const isReviewFolder = name => /review/i.test(String(name || '')) || String(name || '').trim() === BROLL_REVIEW;
function brollExtraFolders() { try { const v = JSON.parse(PropertiesService.getScriptProperties().getProperty('BROLL_EXTRA_FOLDERS') || '[]'); return Array.isArray(v) ? v.filter(f => f && /^[\w-]{10,}$/.test(String(f.id))) : []; } catch (err) { return []; } }
// The approved specialist folders: children of the B-Roll Library plus the coordinators' extra list. Never the review folder.
function brollApprovedFolders() {
  const review = (() => { try { const r = DriveApp.getFolderById(ROOTS.collab).getFoldersByName(BROLL_REVIEW); return r.hasNext() ? r.next().getId() : ''; } catch (err) { return ''; } })(); // look it up, never create it
  const kids = driveList("'" + ROOTS.broll + "' in parents and mimeType = '" + FOLDER_MIME + "' and trashed = false", 'id,name', BROLL_MAX_FOLDERS)
    .filter(f => f.id !== review && !isReviewFolder(f.name)).map(f => ({ id: f.id, name: f.name }));
  brollExtraFolders().forEach(x => {
    const id = moved(String(x.id)); if (id === review || id === ROOTS.collab || id === ROOTS.broll || kids.some(k => k.id === id)) return;
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed() && !isReviewFolder(f.getName())) kids.push({ id: id, name: clean(x.name) || f.getName() }); } catch (err) { console.error('B-roll folder not found: ' + id); }
  });
  return kids.slice(0, BROLL_MAX_FOLDERS);
}
function readBrollLibrary() {
  const approved = brollApprovedFolders(), inFolder = {}; approved.forEach(f => { inFolder[f.id] = []; });
  // One Drive request for every folder's clips (20 folders a query keeps the address short), instead of one per folder.
  for (let i = 0; i < approved.length; i += BROLL_QUERY_FOLDERS) {
    const ids = approved.slice(i, i + BROLL_QUERY_FOLDERS).map(f => "'" + f.id + "' in parents").join(' or ');
    driveList('(' + ids + ") and trashed = false and mimeType contains 'video/'", 'id,name,mimeType,description,webViewLink,thumbnailLink,videoMediaMetadata(durationMillis),parents', 2000)
      .forEach(x => (x.parents || []).forEach(p => { if (inFolder[p]) inFolder[p].push(x); }));
  }
  let total = 0;
  const folders = approved.map(f => {
    const files = inFolder[f.id].slice(0, Math.max(0, BROLL_MAX_CLIPS - total)); // the same 300-clip cap, folder by folder
    total += files.length;
    return { id: f.id, name: clean(f.name), url: 'https://drive.google.com/drive/folders/' + f.id, count: files.length,
      clips: files.map(x => ({ id: x.id, title: brollTitle(x.name), mimeType: x.mimeType, url: x.webViewLink || 'https://drive.google.com/file/d/' + x.id + '/view',
        category: brollCategory(x.name, x.description), thumbnail: x.thumbnailLink ? x.thumbnailLink.replace(/=s\d+$/, '=s400') : '', length: brollLength(x.videoMediaMetadata && x.videoMediaMetadata.durationMillis) })) };
  });
  return { ok: true, updated: new Date().toISOString(), libraryUrl: 'https://drive.google.com/drive/folders/' + ROOTS.broll, total: total, folders: folders };
}
function brollLibraryReply(params) {
  if (!isMentor(params && params.key)) return locked(); // checked again here: never list clips without a sign-in
  try { return ContentService.createTextOutput(brollAnswer(false)).setMimeType(ContentService.MimeType.JSON); }
  catch (err) { console.error(err); return reply({ ok: false, error: 'The B-roll library couldn’t load from Drive. Try again in a minute.' }); }
}
// One scan, both answers, saved together (in parts when large: cachePutBig in photos.gs).
function brollBuild() {
  const lib = readBrollLibrary(), full = JSON.stringify(lib), pub = JSON.stringify(brollPublicFrom(lib));
  cachePutBig(BROLL_CACHE, full, BROLL_TTL); cachePutBig(BROLL_PUBLIC_CACHE, pub, BROLL_TTL);
  return { full: full, pub: pub, lib: lib };
}
function brollAnswer(isPublic) { const hit = cacheGetBig(isPublic ? BROLL_PUBLIC_CACHE : BROLL_CACHE); if (hit) return hit; const b = brollBuild(); return isPublic ? b.pub : b.full; }
// Show Drive changes now (a coordinator's Refresh from Drive, adding or removing a folder). If Drive can't be read,
// the saved answers are dropped so the next visit tries again rather than showing an old list.
function brollRefresh() {
  try { brollBuild(); } catch (err) { console.error(err); CacheService.getScriptCache().removeAll([BROLL_CACHE, BROLL_PUBLIC_CACHE]); }
}
// Time-driven trigger, every 10 minutes: keeps the saved answers (and their preview links) fresh.
function warmBrollLibrary() {
  const start = Date.now(), b = brollBuild();
  console.log('B-roll warm: ' + b.lib.folders.length + ' folders · ' + b.lib.total + ' clips · ' + Math.round(b.full.length / 1024) + ' KB in ' + (Date.now() - start) + ' ms');
}
/* Signed out (every specialist, Taylor's decision Nov 28, 2026): the same approved folders and clips with their titles,
   categories, lengths and preview images, but no Drive links, file IDs or folder links. Watching stays with signed-in creators. */
const BROLL_PUBLIC_CACHE = 'broll-library-public-v3'; // v3 (Dec 6, 2026): public folder names are short credits
const brollPublicFrom = lib => ({ ok: true, public: true, updated: lib.updated, total: lib.total,
  folders: lib.folders.map(f => ({ name: shortName(f.name), count: f.count, clips: f.clips.map(c => ({ title: c.title, category: c.category, thumbnail: c.thumbnail, length: c.length })) })) });
function brollLibraryPublic() {
  try { return ContentService.createTextOutput(brollAnswer(true)).setMimeType(ContentService.MimeType.JSON); }
  catch (err) { console.error(err); return reply({ ok: false, error: 'The B-roll library couldn’t load from Drive. Try again in a minute.' }); }
}
// Coordinators: run from the editor to show approved footage kept outside the B-Roll Library, e.g. addBrollFolder('FOLDER_ID', 'Sarah').
function addBrollFolder(id, name) {
  id = String(id || '').trim(); if (!/^[\w-]{10,}$/.test(id)) throw new Error('Use the folder ID from its Drive link.');
  const f = DriveApp.getFolderById(moved(id)); if (isReviewFolder(f.getName())) throw new Error('That looks like a review folder. Only approved folders can be listed.');
  const list = brollExtraFolders().filter(x => x.id !== id); list.push({ id: id, name: clean(name) || f.getName() });
  PropertiesService.getScriptProperties().setProperty('BROLL_EXTRA_FOLDERS', JSON.stringify(list)); brollRefresh(); return list;
}
function removeBrollFolder(id) { const list = brollExtraFolders().filter(x => x.id !== String(id)); PropertiesService.getScriptProperties().setProperty('BROLL_EXTRA_FOLDERS', JSON.stringify(list)); brollRefresh(); return list; }
// Read-only check to run from the editor after deploying: which folders and how many clips the page will show.
function checkBrollLibrary() {
  const lib = readBrollLibrary();
  console.log('B-Roll Library: ' + DriveApp.getFolderById(ROOTS.broll).getName() + ' (' + ROOTS.broll + ')');
  lib.folders.forEach(f => console.log(f.name + ': ' + f.count + ' clips · ' + f.clips.map(c => c.title + ' [' + c.category + ']').join(', ')));
  return lib.folders.map(f => ({ name: f.name, count: f.count }));
}

/* ---------- Casting call videos (index.html casting cards, creators only) ----------
   GET ?action=cast-videos&key=…  Signed-in creators and coordinators: every call, with Drive links (castVideosReply).
   Without a sign-in (castVideosPublic): only calls on the public page, each video's sender as "First L.", its length and
   a preview image. No Drive links, file IDs, file names or folder links (Taylor's decision, Nov 28, 2026).
   Lists the videos sent in for each casting call: the shared drive's top-level folder named after the call
   (OPEN_CASTING and every call on the Casting calls tab), then one folder per sender inside it. Only folders whose
   name matches a casting call are read, so "B-roll to review", the B-Roll Library, sheets and other folders never show.
   Taylor's decision (Nov 27, 2026): every signed-in creator can watch every call's videos, so each call folder is
   shared "anyone with the link can view" (like the B-Roll Library); only signed-in creators get the links.
   The answer is cached for 3 minutes; castVideosRefresh() (or Coordinator tools > admin-cast-videos) clears it. */
const CAST_CACHE = 'cast-videos-v2', CAST_TTL = 180, CAST_MAX_VIDEOS = 300; // v2 (Dec 9, 2026): answers carry `who`
/* Contributor folders (Dec 9, 2026): `who` tells the page which files came from the same sender's folder, so two people
   with the same "First L." (or the same name) never share a folder. It is a keyed fingerprint (HMAC-SHA-256) of the
   call folder and the sender's folder, cut to 16 hex characters: the same folder in the same call always gives the same
   value, another call gives another, and nothing about the person, their account or any Drive ID or link can be read
   back from it. The key is random (244 bits), made by the script itself the first time and kept only in its own script
   properties (CAST_WHO_KEY), like the sheet IDs it records; it is never sent, logged or shown. So knowing a Drive folder
   ID is not enough to compute or match a key. (The passcodes aren't used: people choose them, so they could be guessed
   offline, and the creator passcode is rotated.) Files left loose in a call's folder have no sender folder, so their
   `who` is empty and nobody is credited. */
function castWhoKey() {
  const props = PropertiesService.getScriptProperties(); let k = props.getProperty('CAST_WHO_KEY');
  if (k) return k;
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { k = props.getProperty('CAST_WHO_KEY'); if (!k) { k = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); props.setProperty('CAST_WHO_KEY', k); } }
  finally { lock.releaseLock(); }
  return k;
}
const castWho = (key, callFolderId, personFolderId) => personFolderId ? hexOf(Utilities.computeHmacSha256Signature('cast-who|' + callFolderId + '|' + personFolderId, key)).slice(0, 16) : '';
function castTitles() {
  const titles = OPEN_CASTING.slice();
  callRows().forEach(r => { if (!titles.some(t => sameName(clean(t), clean(r.title)))) titles.push(r.title); });
  return titles;
}
// Photos are listed only for calls that ask for them, so a video call's folder reads exactly as it always has.
const castFileQuery = media => media === 'video' ? "mimeType contains 'video/'" : "(mimeType contains 'video/' or mimeType contains 'image/')";
// Link viewing for one call folder. Remembered in a script property, so Drive is asked once per folder.
function shareCastFolder(id) {
  const props = PropertiesService.getScriptProperties(), memo = 'CAST_SHARED_' + id;
  if (props.getProperty(memo)) return true;
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '/permissions?supportsAllDrives=true&sendNotificationEmail=false', {
    method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ role: 'reader', type: 'anyone', allowFileDiscovery: false }), muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) { console.error('Couldn’t share casting folder ' + id + ': ' + res.getContentText().slice(0, 300)); return false; }
  props.setProperty(memo, new Date().toISOString()); return true;
}
function readCastVideos() {
  const titles = castTitles(), reviewName = String(BROLL_REVIEW), rows = callRows(), whoKey = castWhoKey();
  const mediaOf = t => OPEN_CASTING.some(x => sameName(clean(x), clean(t))) ? 'video' : callMedia((rows.find(r => sameName(clean(r.title), clean(t))) || {}).media);
  const tops = driveList("'" + ROOTS.collab + "' in parents and mimeType = '" + FOLDER_MIME + "' and trashed = false", 'id,name', 400)
    .filter(f => f.id !== ROOTS.broll && f.name !== reviewName && !isReviewFolder(f.name));
  let total = 0;
  const calls = titles.map(t => {
    const folder = tops.find(f => sameName(f.name, clean(t))); if (!folder) return null;
    const media = mediaOf(t);
    const shared = shareCastFolder(folder.id);
    const people = driveList("'" + folder.id + "' in parents and mimeType = '" + FOLDER_MIME + "' and trashed = false", 'id,name', 200);
    const videos = [];
    [{ id: folder.id, name: '' }].concat(people).forEach(person => {
      if (total >= CAST_MAX_VIDEOS) return;
      driveList("'" + person.id + "' in parents and trashed = false and " + castFileQuery(media), 'id,name,mimeType,createdTime,webViewLink,thumbnailLink,videoMediaMetadata(durationMillis)', CAST_MAX_VIDEOS - total).forEach(x => {
        total++;
        const v = { id: x.id, title: brollTitle(x.name), from: clean(person.name), who: castWho(whoKey, folder.id, person.id === folder.id ? '' : person.id), sent: x.createdTime || '', url: x.webViewLink || 'https://drive.google.com/file/d/' + x.id + '/view',
          thumbnail: x.thumbnailLink ? x.thumbnailLink.replace(/=s\d+$/, '=s400') : '', length: brollLength(x.videoMediaMetadata && x.videoMediaMetadata.durationMillis) };
        if (/^image\//.test(String(x.mimeType))) { v.kind = 'photo'; v.length = ''; } // a video has no kind: answers keep their old shape
        videos.push(v);
      });
    });
    videos.sort((a, b) => String(b.sent).localeCompare(String(a.sent))); // newest first
    return { title: t, media: media, url: 'https://drive.google.com/drive/folders/' + folder.id, shared: shared, count: videos.length, videos: videos };
  }).filter(Boolean);
  return { ok: true, updated: new Date().toISOString(), total: total, calls: calls };
}
function castVideosReply(params) {
  if (!isMentor(params && params.key)) return locked(); // checked again here: never list videos without a sign-in
  try {
    const cache = CacheService.getScriptCache(), hit = cache.get(CAST_CACHE);
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const out = JSON.stringify(readCastVideos());
    if (out.length < 95000) cache.put(CAST_CACHE, out, CAST_TTL);
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) { console.error(err); return reply({ ok: false, error: 'The casting videos couldn’t load from Drive. Try again in a minute.' }); }
}
function castVideosRefresh() { const c = CacheService.getScriptCache(); c.remove(CAST_CACHE); c.remove(CAST_PUBLIC_CACHE); }
const CAST_PUBLIC_CACHE = 'cast-videos-public-v2';
const shortName = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); return w.length > 1 ? w[0] + ' ' + w[w.length - 1].charAt(0).toUpperCase() + '.' : (w[0] || ''); };
function castVideosPublic() {
  try {
    const cache = CacheService.getScriptCache(), hit = cache.get(CAST_PUBLIC_CACHE);
    if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
    const open = OPEN_CASTING.concat(callRows().filter(callPublic).map(r => r.title)); // the same calls the public page shows
    // Photos signed out: who sent them and when, never the picture itself (a preview of a headshot is the headshot).
    const calls = readCastVideos().calls.filter(c => open.some(t => sameName(clean(t), clean(c.title)))).map(c => ({ title: c.title, media: c.media, count: c.count,
      videos: c.videos.map(v => v.kind === 'photo' ? { kind: 'photo', from: shortName(v.from), who: v.who, sent: v.sent } : { from: shortName(v.from), who: v.who, sent: v.sent, length: v.length, thumbnail: v.thumbnail }) }));
    const out = JSON.stringify({ ok: true, public: true, updated: new Date().toISOString(), calls: calls });
    if (out.length < 95000) cache.put(CAST_PUBLIC_CACHE, out, CAST_TTL);
    return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
  } catch (err) { console.error(err); return reply({ ok: false, error: 'The casting videos couldn’t load from Drive. Try again in a minute.' }); }
}
// Read-only check to run from the editor after deploying (it does share call folders it finds, as the page would).
function checkCastVideos() {
  const r = readCastVideos();
  r.calls.forEach(c => console.log(c.title + ': ' + c.count + ' videos' + (c.shared ? '' : ' (folder NOT link-viewable)') + ' · ' + c.videos.map(v => v.from + ': ' + v.title).join(', ')));
  return r.calls.map(c => ({ title: c.title, count: c.count, shared: c.shared }));
}


/* ---------- Video pitches (Dec 2026) ----------
   A member records a short video explaining a shared idea, or a host explains a casting call. Nothing new to store or
   run: the video is one Drive file, and the entry keeps a reference to it (videoPitch in the idea's JSON, or the
   Casting calls tab's "Video pitch" column), set only here: cleanIdea and call-save never take it from a page.
   - Who: an idea's credited creator, its lead(s) and coordinators; a call's poster and coordinators. The person
     uploading is the presenter (by), kept apart from who suggested the idea. Private projects can't have one.
   - Reuse: a call posted from an idea can point at the idea's pitch (the same file, never a copy), only when the
     person in the video posts it. A file stays linked while any idea or call refers to it.
   - Upload: the same one-time Drive upload as every other file, into "Video pitches / <presenter>" in the Creators Club
     shared drive. That folder is never link-shared and is never read as a casting call, B-roll or the Photo Bucket.
     Videos only, up to 500 MB (other uploads keep their own limits).
   - Attach: the page sends back the token and the new file's ID. The script checks the file is the one this upload
     made (its folder and its one-time token tag), then links it to the idea.
   - Access: so members can play it in Drive's player, the attached file alone is set to "anyone with the link can
     view" (not discoverable). The site sends its ID only to people who can see the entry: signed-in members for a
     shared idea or a casting call (signed-out visitors never get one, even for a public call). That is an unlisted link, not authenticated delivery: someone who is sent the link can watch without
     signing in. That's why private projects can't have one yet.
   - Replace, remove, delete: the reference changes; a file nothing refers to any more loses its link. Files are never
     deleted. checkVideoPitches() lists every pitch file and what uses it. */
const VIDEO_PITCHES = 'Video pitches';
// The switch, like PRIVATE_PROJECTS: until the script property VIDEO_PITCHES is "on", no pitch is accepted or sent.
const pitchesOn = () => PropertiesService.getScriptProperties().getProperty('VIDEO_PITCHES') === 'on';
const PITCH_MAX_BYTES = 500 * 1024 * 1024; // 500 MB, for video pitches only
const PITCH_FILE = /^[-\w]{20,80}$/; // a Drive file ID, as the page checks it (DRIVE_ID)
function pitchRoot() { return childFolder(DriveApp.getFolderById(ROOTS.collab), VIDEO_PITCHES); }
// What a member is sent about a pitch: no account IDs; mine says whether the viewer is the person in it.
function pitchOut(p, v) {
  if (!p || !PITCH_FILE.test(String(p.file || '')) || !pitchesOn()) return null; // switched off: no pitch link leaves the script
  return { file: p.file, by: p.by || '', added: p.added || '', length: p.length || '', mine: !!(v && v.id && p.byId && String(p.byId) === String(v.id)) };
}
// Who may add, replace or remove the pitch on an entry, and who the presenter is.
function pitchEditor(kind, id, req) {
  const v = viewerOf(req);
  if (kind === 'call') { // the person who posted the call, or a coordinator, like editing it
    const ce = callEditor(req); if (!ce) return { error: 'Sign in with your own name and password to add a video pitch.' };
    const r = callRows().find(x => x.id === id); if (!r) return { error: 'That casting call wasn’t found. Refresh the page and try again.' };
    if (!ce.coord && !ownsCall(r, ce.full)) return { error: 'You can add a video pitch to the casting calls you posted. Ask a coordinator about this one.' };
    return { kind: kind, id: id, entry: r, v: v, by: v.name || ce.name, byId: v.id || '' };
  }
  if (kind !== 'idea') return { error: 'Choose an idea or a casting call for this video pitch.' };
  const ed = ideaEditor(req); if (!ed) return { error: 'Sign in with your own name and password to add a video pitch.' };
  const idea = readIdeas().find(x => x.id === id);
  if (!idea || !canSee(idea, v)) return { error: 'That idea wasn’t found. Refresh the page and try again.' };
  if (isPrivate(idea)) return { error: 'Video pitches aren’t available for private projects yet, to keep your project’s work private.' };
  if (!ed.coord && !creditedTo(idea, ed) && !leadsIdea(idea, ed)) return { error: 'You can add a video pitch to the ideas credited to you or that you lead. Ask a coordinator about this one.' };
  return { kind: kind, id: id, entry: idea, v: v, by: v.name || (ed.coord ? ed.name : ed.roster || ed.name), byId: v.id || '' };
}
function videoPitchReply(req) {
  if (!pitchesOn()) return reply({ ok: false, error: 'Video pitches aren’t switched on right now.' });
  retryPendingUnshares(); // links that didn't turn off last time get another try
  const kind = String(req.kind || 'idea'), id = String(req.id || '').replace(/[^\w-]/g, '').slice(0, 80);
  if (req.action === 'video-pitch-start') return startVideoPitch(req, kind, id);
  if (req.action === 'video-pitch-attach') return attachVideoPitch(req);
  if (req.action === 'video-pitch-reuse') return reuseVideoPitch(req, id);
  return removeVideoPitch(req, kind, id);
}
function startVideoPitch(req, kind, id) {
  const who = pitchEditor(kind, id, req); if (who.error) return reply({ ok: false, error: who.error });
  const type = String(req.type || ''), size = Number(req.size);
  if (!/^video\//.test(type)) return reply({ ok: false, error: 'A video pitch has to be a video.' });
  if (!(size > 0 && size <= PITCH_MAX_BYTES)) return reply({ ok: false, error: 'Video pitches can be up to 500 MB. A 30 to 90 second phone video is usually well under that.' });
  const cache = CacheService.getScriptCache(), count = Number(cache.get('pitch-count') || 0);
  if (count >= 30) return reply({ ok: false, error: 'Lots of videos are coming in right now. Try again in an hour.' });
  cache.put('pitch-count', String(count + 1), 3600);
  const token = Utilities.getUuid().replace(/-/g, ''), person = canonical({ name: who.by, id: who.byId, by: who.byId ? 'account' : 'coordinator' });
  const folder = contributorFolder(() => pitchRoot(), person.name);
  const origin = ORIGINS.indexOf(req.origin) >= 0 ? req.origin : ORIGINS[0];
  const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true', {
    method: 'post', contentType: 'application/json; charset=UTF-8',
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': type, 'X-Upload-Content-Length': String(size), Origin: origin },
    payload: JSON.stringify({ name: 'Video pitch ' + Utilities.formatDate(new Date(), CLUB_TZ, 'yyyy-MM-dd') + ((String(req.fileName || '').match(/\.(mov|mp4|m4v|webm|3gp|avi|mkv)$/i) || [''])[0].toLowerCase()), // a forwarded link shows the name: never the uploader's own
      parents: [folder.getId()], description: 'Tot Squad Creators Club video pitch', // no name here: someone with a forwarded link can see a file's description; who it's by is in its tags
      appProperties: Object.assign(contributorProps(person), { videoPitch: kind + ':' + id, pitchToken: token }) }),
    muteHttpExceptions: true
  });
  const headers = res.getHeaders(), uploadUrl = headers.Location || headers.location;
  if (res.getResponseCode() !== 200 || !uploadUrl) return reply({ ok: false, error: 'Drive didn’t accept the upload. Try again in a minute.' });
  cache.put('vp-' + token, JSON.stringify({ kind: kind, id: id, folder: folder.getId(), by: person.name, byId: who.byId }), 21600); // 6 hours to finish and attach
  return reply({ ok: true, uploadUrl: uploadUrl, token: token });
}
function attachVideoPitch(req) {
  const token = String(req.token || '').replace(/[^\w]/g, '').slice(0, 64), fileId = String(req.fileId || '');
  const cache = CacheService.getScriptCache(); let t = null; try { t = JSON.parse(cache.get('vp-' + token) || 'null'); } catch (e) {}
  if (!token || !t) return reply({ ok: false, error: 'That upload has expired. Choose the video again.' });
  const who = pitchEditor(t.kind, t.id, req); if (who.error) return reply({ ok: false, error: who.error });
  if (String(who.byId || '') !== String(t.byId || '') || (!t.byId && who.by !== t.by)) return reply({ ok: false, error: 'That upload belongs to someone else.' });
  if (!PITCH_FILE.test(fileId)) return reply({ ok: false, error: 'That video wasn’t found in Drive. Try again.' });
  const f = pitchFileMeta(fileId), tags = (f && f.appProperties) || {};
  if (!f || f.trashed || (f.parents || []).indexOf(t.folder) < 0 || tags.pitchToken !== token || tags.videoPitch !== t.kind + ':' + t.id || !/^video\//.test(String(f.mimeType)) || Number(f.size) > PITCH_MAX_BYTES)
    return reply({ ok: false, error: 'That video wasn’t found in Drive. Try again.' });
  if (!sharePitch(fileId)) return reply({ ok: false, error: 'Drive didn’t make the video playable yet. Try again in a minute.' }); // the upload is kept; Try again attaches it
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const p = { file: fileId, by: t.by, byId: t.byId || '', added: new Date().toISOString(), length: brollLength(f.videoMediaMetadata && f.videoMediaMetadata.durationMillis) };
    const prev = setPitch(t.kind, t.id, p, who.by);
    const pending = prev && prev.file && prev.file !== fileId && !unsharePitchIfUnused(prev.file); // replaced: the old file stays in Drive, its link stops working
    cache.remove('vp-' + token);
    return pitchEntryReply(t.kind, t.id, who.v, pending);
  } finally { lock.releaseLock(); }
}
function removeVideoPitch(req, kind, id) {
  const who = pitchEditor(kind, id, req); if (who.error) return reply({ ok: false, error: who.error });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    // Removing turns the link off first when nothing else will use the video; if Drive doesn't confirm, nothing changes.
    const cur = currentPitch(kind, id), others = cur ? pitchRefs(cur.file).filter(x => x !== kind + ':' + id) : [];
    if (cur && !others.length && !unsharePitch(cur.file)) return reply({ ok: false, error: 'Drive didn’t confirm the video’s link is off, so nothing changed. Try again in a minute.' });
    setPitch(kind, id, null, who.by); // the file stays in Drive; another idea or call using it keeps it
    return pitchEntryReply(kind, id, who.v);
  } finally { lock.releaseLock(); }
}
function pitchEntryReply(kind, id, v, pending) {
  const extra = pending ? { linkPending: true } : {}; // the old video's link didn't turn off yet: it's retried, and the page says so
  if (kind === 'call') { const r = callRows().find(x => x.id === id); return reply(Object.assign({ ok: true, call: Object.assign(callOut(r, true, v), { mine: true }) }, extra)); }
  return reply(Object.assign({ ok: true, idea: ideaOut(readIdeas().find(x => x.id === id), v) }, extra));
}
function currentPitch(kind, id) {
  if (kind === 'call') { const r = callRows().find(x => x.id === id); return r ? parsePitch(r.videoPitch) : null; }
  const i = readIdeas().find(x => x.id === id); return i && i.videoPitch && PITCH_FILE.test(String(i.videoPitch.file || '')) ? i.videoPitch : null;
}
const parsePitch = cell => { if (!cell) return null; try { const p = JSON.parse(String(cell)); return p && PITCH_FILE.test(String(p.file || '')) ? p : null; } catch (e) { return null; } };
/* A casting call posted from an idea can use the idea's pitch instead of a new upload: the same file, never a copy.
   Only the person in the video can reuse it (their consent), only from a shared idea they can see, and only for a
   call they posted (or a coordinator's call, when the coordinator is the person in the video). */
function reuseVideoPitch(req, id) {
  const who = pitchEditor('call', id, req); if (who.error) return reply({ ok: false, error: who.error });
  const idea = who.entry.ideaId ? readIdeas().find(x => x.id === who.entry.ideaId) : null, p = idea && idea.videoPitch;
  if (!idea || isPrivate(idea) || !canSee(idea, who.v) || !p || !PITCH_FILE.test(String(p.file || ''))) return reply({ ok: false, error: 'That idea doesn’t have a video pitch to use. Upload a new one, or continue without one.' });
  if (!who.byId || String(p.byId || '') !== String(who.byId)) return reply({ ok: false, error: 'Only the person in the video can reuse it for a casting call. Upload your own video pitch, or continue without one.' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const prev = setPitch('call', id, { file: p.file, by: p.by, byId: p.byId, added: new Date().toISOString(), length: p.length || '' }, who.by);
    const pending = prev && prev.file && prev.file !== p.file && !unsharePitchIfUnused(prev.file);
    return pitchEntryReply('call', id, who.v, pending);
  } finally { lock.releaseLock(); }
}
// Sets (or clears, with null) an entry's pitch and returns the one it had.
function setPitch(kind, id, p, by) {
  if (kind === 'call') {
    const sheet = clubSheet(CALL_TAB); ensureHeaders(sheet, callCols()); // adds "Video pitch" to an older tab, at the end
    const r = readTable(sheet, callCols()).find(x => x.id === id); if (!r) return null;
    const prev = parsePitch(r.videoPitch);
    writeRow(sheet, callCols(), { videoPitch: p ? JSON.stringify(p) : '', updated: new Date(), updatedBy: by }, r._row);
    return prev;
  }
  const found = ideaRowAt(id), idea = found.at > 0 ? readIdeas().find(x => x.id === id) : null; if (!idea) return null;
  const prev = idea.videoPitch || null;
  if (p) idea.videoPitch = p; else delete idea.videoPitch;
  found.sheet.getRange(found.at + 1, 1, 1, IDEA_COLUMNS.length).setValues([ideaRow(idea, by)]);
  return prev;
}
// Every entry that still refers to a pitch file.
function pitchRefs(file) {
  return readIdeas().filter(i => i.videoPitch && i.videoPitch.file === file).map(i => 'idea:' + i.id)
    .concat(callRows().filter(r => { const p = parsePitch(r.videoPitch); return p && p.file === file; }).map(r => 'call:' + r.id));
}
// A file nothing uses loses its link. If Drive doesn't confirm, the file is kept on a list (script property
// VIDEO_PITCH_UNSHARE) and retried on every pitch request and by checkVideoPitches(); it's never silently left open.
// Returns true when the file is still in use or its link is confirmed off.
function unsharePitchIfUnused(file) {
  if (pitchRefs(file).length) return true;
  if (unsharePitch(file)) return true;
  const props = PropertiesService.getScriptProperties(), list = pendingUnshares();
  if (list.indexOf(file) < 0) { list.push(file); props.setProperty('VIDEO_PITCH_UNSHARE', JSON.stringify(list.slice(-200))); }
  return false;
}
function pendingUnshares() { try { const l = JSON.parse(PropertiesService.getScriptProperties().getProperty('VIDEO_PITCH_UNSHARE') || '[]'); return Array.isArray(l) ? l.filter(f => PITCH_FILE.test(String(f))) : []; } catch (e) { return []; } }
function retryPendingUnshares() {
  const list = pendingUnshares(); if (!list.length) return [];
  const left = list.filter(f => !pitchRefs(f).length && !unsharePitch(f)); // in use again, or now off: off the list
  const props = PropertiesService.getScriptProperties();
  props.setProperty('VIDEO_PITCH_UNSHARE', JSON.stringify(left));
  return left;
}
function pitchFileMeta(id) {
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?supportsAllDrives=true&fields=id,parents,mimeType,size,trashed,appProperties,videoMediaMetadata(durationMillis)', {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return null;
  try { return JSON.parse(res.getContentText()); } catch (e) { return null; }
}
// The one file, viewable by anyone with its link (not discoverable): the same permission casting folders use.
function sharePitch(id) {
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '/permissions?supportsAllDrives=true&sendNotificationEmail=false', {
    method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    payload: JSON.stringify({ role: 'reader', type: 'anyone', allowFileDiscovery: false }), muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) { console.error('Couldn’t share video pitch ' + id + ': ' + res.getContentText().slice(0, 300)); return false; }
  return true;
}
function unsharePitch(id) {
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '/permissions/anyoneWithLink?supportsAllDrives=true', {
    method: 'delete', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  const code = res.getResponseCode();
  if (code !== 204 && code !== 200 && code !== 404) { console.error('Couldn’t turn off the link for video pitch ' + id + ': ' + String(res.getContentText()).slice(0, 300)); return false; }
  return true;
}
/* Emergency switch (editor only). turnOffVideoPitches() does both: it sets VIDEO_PITCHES to "off", so the script stops
   accepting pitches and stops sending any pitch link to any page, and it removes the "anyone with the link" permission
   from every file in the Video pitches folder, so forwarded links stop working. It touches nothing outside that
   folder (B-roll, casting submissions, the Photo Bucket and everything else are untouched), deletes nothing, and keeps
   every reference. It returns what it turned off and anything Drive didn't confirm (run it again for those).
   turnOnVideoPitches() switches back on and restores the link on files an eligible idea or call still uses. */
function pitchFiles() {
  const out = [];
  driveList("'" + pitchRoot().getId() + "' in parents and trashed = false and mimeType = 'application/vnd.google-apps.folder'", 'id,name', 200).forEach(person => {
    driveList("'" + person.id + "' in parents and trashed = false", 'id,name,createdTime', 500).forEach(f => out.push({ person: person.name, id: f.id, name: f.name }));
  });
  return out;
}
function turnOffVideoPitches() {
  PropertiesService.getScriptProperties().setProperty('VIDEO_PITCHES', 'off');
  const files = pitchFiles(), failed = files.filter(f => !unsharePitch(f.id)).map(f => f.id);
  console.log('Video pitches switched off. Links turned off: ' + (files.length - failed.length) + (failed.length ? '. NOT confirmed (run again): ' + failed.join(', ') : '.'));
  return { off: files.length - failed.length, failed: failed };
}
function turnOnVideoPitches() {
  PropertiesService.getScriptProperties().setProperty('VIDEO_PITCHES', 'on');
  const used = pitchFiles().filter(f => pitchRefs(f.id).length), failed = used.filter(f => !sharePitch(f.id)).map(f => f.id);
  console.log('Video pitches switched on. Links restored: ' + (used.length - failed.length) + (failed.length ? '. NOT restored: ' + failed.join(', ') : '.'));
  return { on: used.length - failed.length, failed: failed };
}
// Whether Drive actually has the "anyone with the link" permission on a file (null if Drive didn't answer).
function pitchLinkOn(id) {
  const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '/permissions?supportsAllDrives=true&fields=permissions(id,type)', {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return null;
  try { return (JSON.parse(res.getContentText()).permissions || []).some(p => p.type === 'anyone'); } catch (e) { return null; }
}
// Editor only: every file in Video pitches, who's in it, what uses it, and whether its link is actually on in Drive.
// "PROBLEM" marks a file nothing uses whose link is still on, or one in use whose link is off. It retries links that
// didn't turn off before, and otherwise changes nothing.
function checkVideoPitches() {
  const pending = retryPendingUnshares();
  const out = pitchFiles().map(f => {
    const refs = pitchRefs(f.id), link = pitchLinkOn(f.id), problem = link === null || (refs.length ? !link && pitchesOn() : link);
    console.log((problem ? 'PROBLEM · ' : '') + f.person + ' · ' + f.name + ' · ' + (refs.length ? refs.join(', ') : 'not used') + ' · link ' + (link === null ? 'unknown' : link ? 'on' : 'off'));
    return { person: f.person, file: f.name, id: f.id, used: refs, linkOn: link, problem: problem };
  });
  if (pending.length) console.log('Links still waiting to turn off: ' + pending.join(', '));
  return out;
}
