'use strict';
/* Tot Squad Social & Sharing.
   Everything configurable comes from content.js and is always escaped before rendering.
   Only the static toolkit copy in `info` is trusted HTML. */

const content = window.HUB_CONTENT;
const SERIES = content.series || [];
const STAGES = {idea:'Idea', casting:'Casting', filming:'Filming', editing:'Editing', published:'Published'};
const TINTS = ['plum','teal','peach','linen'];
const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const ICON = {
  play:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>',
  spark:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.7 5 2.3 7.3 7 9-4.7 1.7-6.3 4-7 9-.7-5-2.3-7.3-7-9 4.7-1.7 6.3-4 7-9z"/></svg>',
  bulb:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  people:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.6c2.6.2 4.4 2 5 4.9"/></svg>'
};

const info = {
  brand:['Tot Squad brand & voice','<p>One recognizable Squad, wherever we show up. Use these hub guidelines when preparing community content.</p><div class="brand-swatches"><span style="background:#875782;color:white">Plum · #875782</span><span style="background:#6fc9ba">Teal · #6FC9BA</span><span style="background:#f8f1e9">Linen · #F8F1E9</span><span style="background:#fee2d5">Peach · #FEE2D5</span></div><p><strong>Recognizable by design.</strong><br>Use the Tot Squad logo as supplied, with breathing room. Do not stretch, recolor, or replace it with a homemade wordmark. Use soft serif headings, clear Figtree body text, and plum buttons.</p><p><strong>Expert, warm, and reassuring.</strong><br>Speak with families, not at them. Offer practical help, respect different parenting experiences, and keep language clear and inclusive. Avoid shame, fear, and promises of perfect outcomes.</p><p><strong>Helpful before promotional.</strong><br>Focus on one useful takeaway. Credit creators, use captions and image descriptions, and protect family privacy.</p><p>Ready to post? Take the <button type="button" class="text-button" data-action="checklist">Before you share</button> check.</p><p class="quiet">Hub guidance based on Tot Squad’s public website. These working rules are not a substitute for an approved corporate brand manual.</p>']
};

/* Field: [name, label, type, required (or options for select), {max, hint}] */
const flows = {
  pitch:{title:'Pitch an idea',intro:'Turn a spark into something we can create together. The concept template helps the team picture it.',fields:[
    ['title','Working title','text',true],
    ['series','Series','select',[...SERIES.map(s=>s.label),'Something new']],
    ['audience','Who is this for?','text',true],
    ['idea','What’s your idea?','textarea',true],
    ['hook','Hook: the first three seconds','text',false,{max:150,hint:'One line that makes someone stop scrolling.'}],
    ['takeaway','What should a family take away?','textarea',true],
    ['shots','Shot list or structure','textarea',false,{hint:'For example: open on the registry, three quick picks, end with a question.'}],
    ['format','Format','select',['Short video','Carousel','Written post','Live conversation','Not sure yet']],
    ['lead','Would you like to lead it?','select',['Yes, I’d like to lead it','I’d help someone else lead it','I’m just sharing the idea']],
    ['support','What help would you like?','textarea',false]]},
  collab:{title:'Join a collaboration',intro:'Find a way to contribute that feels like you. Prepare your interest message for an open project.',fields:[
    ['title','Your name or professional name','text',true],
    ['expertise','Your expertise','text',true],
    ['role','How would you like to contribute?','select',['Share an expert tip','Co-create a video','Join a conversation','Review educational content','Help with storytelling']],
    ['interest','What would you love to work on?','textarea',true],
    ['availability','Availability or preferred timing','text',false],
    ['portfolio','Portfolio or example link (optional)','url',false]]},
  submit:{title:'Submit your content',intro:'Package your work with the context the team needs to review it.',fields:[
    ['title','Content title','text',true],
    ['format','Content format','select',['Video or Reel','Image or carousel','Written post','Other']],
    ['url','Link to your content','url',true],
    ['caption','Suggested caption','textarea',true,{max:2200,hint:'Instagram captions can be up to 2,200 characters.'}],
    ['credit','Creator credit or social handle','text',true],
    ['alt','Captions, transcript, or image description','textarea',true],
    ['notes','Anything the reviewer should know?','textarea',false]]},
  share:{title:'Share the love',intro:'Celebrate a published Squad project or invite someone into the conversation.',fields:[
    ['tone','Message style','select',['Warm invitation','Helpful resource','Community appreciation']],
    ['personal','Add a personal note (optional)','textarea',false]]}
};

const $ = s => document.querySelector(s);
const modal = $('#modal');
const title = $('#modal-title');
const body = $('#modal-body');
const status = $('#status');
const memoryDrafts = new Map();
let activeFlow = null;
let draftDirty = false;
let opener = null;
let ideaFilter = 'all';
const allProjects = [...content.activeCollaborations, ...content.completedCollaborations];

/* ---------- Helpers ---------- */
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function publicUrl(value) { try { const u = new URL(value); return ['https:','http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } }
/* Images: a full https:// link, or a file in this repo's images/ folder. */
// A cover can also be small JPEG image data, for Reels coordinators add in the app (Made by the Squad, Dec 23, 2026).
function imageUrl(value) { const v = String(value || '').trim(); return /^images\/[A-Za-z0-9._-]+\.(jpe?g|png|webp)$/i.test(v) || (v.length <= 45000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(v)) ? v : publicUrl(v); }
function dateValid(value) { if(!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false; const date = new Date(value+'T12:00:00Z'); return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value; }
function today() { return new Intl.DateTimeFormat('en-CA',{timeZone:content.timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()); }
function upcoming(value) { return dateValid(value) && value >= today(); }
const fmt = (value, opts) => new Intl.DateTimeFormat('en-US',{timeZone:'UTC',...opts}).format(new Date(value+'T12:00:00Z'));
const dateLabel = value => fmt(value,{month:'short',day:'numeric',year:'numeric'});
const shortDate = value => dateValid(value) ? fmt(value,{month:'short',day:'numeric'}) : '';
const isPublished = p => p.status === 'published' && !!publicUrl(p.publishedReelUrl);
const openProjects = () => content.activeCollaborations.filter(p => p.status === 'casting' && (!p.submissionDeadline || upcoming(p.submissionDeadline)));
const publishedProjects = () => allProjects.filter(isPublished);
/* Ideas come live from the Creators Club ideas sheet once a creator is signed in (loadIdeas); content.js is the fallback. */
let liveIdeas = null;
// The Idea Bank lives in a sheet: until it answers, show a loading state, never the empty "Add an idea" state.
let ideasState = 'idle'; // idle | loading | done | failed
const ideasPending = () => !liveIdeas && ['idle','loading'].includes(ideasState) && UPLOAD_ON() && !!mentorKey() && typeof fetch === 'function';
// Expanded concepts from content.js fill in whatever an idea doesn't have yet (edits in the app always win).
const withConcept = i => { const x = (content.ideaConcepts || {})[i.id]; if (!x) return i; const o = {...i};
  if (!o.concept && x.concept) o.concept = x.concept;
  if (!o.example && x.example) o.example = x.example;
  ['howItWorks','guidance'].forEach(k => { if (!(Array.isArray(o[k]) && o[k].length) && Array.isArray(x[k])) o[k] = x[k]; });
  return o; };
/* Private projects (Dec 5, 2026): ideas with visibility 'private'. The server sends one only to its team and to
   coordinators, so the page never filters for safety, only for place: ideas() is the shared Idea Bank (every existing
   view), myProjects() the private work, findIdea() either. */
const isPrivateIdea = i => !!i && i.visibility === 'private';
const allIdeas = () => (liveIdeas || content.ideas || []).map(withConcept);
const ideas = () => allIdeas().filter(i => !isPrivateIdea(i));
const findIdea = id => allIdeas().find(x => x.id === id);
const myProjects = () => allIdeas().filter(i => isPrivateIdea(i) && ['owner', 'collaborator'].includes(i.role)); // coordinators get every one, but they're only "mine" on the team
let teamInvites = [], invitable = [], privateOpen = false, pitchesOpen = false, teamMax = 20; // privateOpen: the server's switch (PRIVATE_PROJECTS) // invitations waiting for you (title, who, note: what you need to decide, nothing more)
const leadsOf = i => String(i.lead || '').split(/\s*&\s*/).map(s => s.trim()).filter(Boolean);
const seriesById = id => SERIES.find(s => s.id === id);
const tintOf = color => TINTS.includes(color) ? color : 'linen';
const tintFor = idea => tintOf(seriesById(idea.series)?.color);
const stageKey = s => STAGES[s] ? s : 'idea';
const credits = list => (Array.isArray(list) ? list : []).map(x => typeof x === 'string' ? x : x?.name).filter(Boolean);
/* Accepts 'handle', '@handle' or an instagram.com profile link. Returns the bare handle or ''. */
function instagramHandle(value) {
  const raw = String(value || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(raw) ? raw : '';
}
const instagramLink = value => { const h = instagramHandle(value); return h ? `<a class="text-button insta" href="https://www.instagram.com/${h}/" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML('@'+h+' on Instagram')}" title="${escapeHTML('@'+h)}"><svg class="ig" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg><span>@${escapeHTML(h)}</span></a>` : ''; };
const initials = name => name.trim().split(/\s+/).map(w => w[0]).slice(0,2).join('').toUpperCase();
function byline(item) { const who = credits(item.credit).map(personLabel); return [who.length ? 'Suggested by '+who.join(' & ') : '', shortDate(item.date)].filter(Boolean).join(' · '); }
/* Hub links open in the hub itself when the page is embedded in Disco; everything else opens a new tab. */
const HUB_HOST = 'tot-squad-hub.disco.co';
const inHub = url => { try { return new URL(url).host === HUB_HOST; } catch { return false; } };
function externalLink(url,label,cls='button') {
  const safe = publicUrl(url); if (!safe) return '';
  const embedded = new URLSearchParams(location.search).get('embed') === '1';
  return embedded && inHub(safe)
    ? `<a class="${cls}" href="${escapeHTML(safe)}" target="_top" data-mentor>${escapeHTML(label)}</a>`
    : `<a class="${cls}" href="${escapeHTML(safe)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)} ↗</a>`;
}
function emptyState(heading,text,actions='',icon=ICON.spark) { return `<div class="empty-state"><span class="empty-art">${icon}</span><div><strong>${escapeHTML(heading)}</strong>${text?`<p>${escapeHTML(text)}</p>`:''}${actions?`<div class="button-row">${actions}</div>`:''}</div></div>`; }
function storageGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
function storageSet(key,value) { try { localStorage.setItem(key,value); return true; } catch { return false; } }
function submissionHelp() {
  const folder = UPLOAD_ON() ? uploadButton('Upload your clips','collab') : externalLink(content.submissionFolderUrl,'Open the submission folder','button');
  const steps = externalLink(content.submissionInstructionsUrl,'Folder instructions in Disco','button secondary');
  return folder || steps ? `<div class="flow-note"><strong>Have footage to upload?</strong><p>${UPLOAD_ON() ? 'Upload your clips here. They go straight into the Squad’s Drive, so there’s no link to paste.' : 'Upload your content to the submission folder, then paste its shareable link below. Check that the reviewer can open it.'}</p><div class="button-row">${folder}${steps}</div></div>` : '';
}

/* "New" badges: ideas dated after this browser's previous visit. */
const lastVisit = storageGet('totsquad-last-visit') || '';
const isNew = d => !!lastVisit && dateValid(d) && d > lastVisit;

/* Two pages share this script: index.html and ideas.html. Links between them keep ?embed=1. */
const EMBED = new URLSearchParams(location.search).get('embed') === '1';
// panel=1: this page is open inside the toolkit panel on top of the Creators Club (see openTool).
const PANEL = new URLSearchParams(location.search).get('panel') === '1';
const pageUrl = file => file + (EMBED ? (file.includes('?') ? '&' : '?') + 'embed=1' + (PANEL ? '&panel=1' : '') : '');
const IDEAS_URL = pageUrl('ideas.html');
const has = sel => !!document.querySelector(sel);

/* ---------- Page sections ---------- */
/* Disco profiles: `disco` on a Squad member is the link copied from their Disco profile (it has drawerProfileId in it).
   The profile opens over the Social & Sharing chat, where Disco's Message button starts a DM. */
function discoProfile(person) {
  const raw = person && publicUrl(person.disco); if (!raw || !inHub(raw)) return '';
  const id = new URL(raw).searchParams.get('drawerProfileId'); if (!id) return '';
  const base = publicUrl(content.discoUrl) && inHub(content.discoUrl) ? new URL(content.discoUrl) : new URL(raw);
  base.search = ''; base.hash = ''; base.searchParams.set('drawerProfileId', id); base.searchParams.set('profileSettingsTab', 'profile');
  return base.href;
}
function squadPerson(name) {
  const first = String(name || '').trim().split(/\s+/)[0].toLowerCase(); if (!first) return null;
  return [content.leader, ...(content.featuredSpecialists || [])].find(p => p && typeof p === 'object' && String(p.name || '').toLowerCase() === first) || null;
}
const messageLead = (name, cls = 'button secondary') => { const url = discoProfile(squadPerson(name)); return url ? externalLink(url, `Message ${String(name).trim().split(/\s+/)[0]}`, cls) : ''; };
const chatLink = (url, cls = 'text-button') => externalLink(publicUrl(url) || content.discoUrl, 'Tell the Squad in chat', cls);

/* ---------- Casting calls posted by creators (apps-script/upload.gs: ?action=casting, call-save, call-status) ----------
   Creators Club calls show only to signed-in creators. Public calls show to everyone once a coordinator approves them. */
let liveCalls = [];
/* What a call asks people to send (Dec 3, 2026): video (every call before, and the default), photo or both. One table
   names it everywhere: casting cards, the dashboard, the send flow and the gallery. The script checks the files too. */
const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif';
const MEDIA = {
  video: { cta: 'Send your video', ask: 'Film &amp; answer', step: 'Film it', title: 'Film your part', ready: 'I’ve filmed it', field: 'Your video', fields: 'Your clips', submit: 'Send my video', submitMany: 'Send my clips &amp; answers',
    watch: 'Watch', all: 'Watch videos', empty: 'No videos sent in yet', one: 'video', many: 'videos', verb: 'Film', what: 'What should people film?', how: 'How to film it', hint: 'Hold the phone upright&#10;Film in good light', example: 'For example: one 10-second clip folding your favorite stroller', done: 'Your video is in!', accept: 'video/*' },
  photo: { cta: 'Send your photos', ask: 'Send your photos', step: 'Take your photos', title: 'Take your photos', ready: 'I have my photos', field: 'Your photos', fields: 'Your photos', submit: 'Send my photos', submitMany: 'Send my photos &amp; answers',
    watch: 'View', all: 'View photos', empty: 'No photos sent in yet', one: 'photo', many: 'photos', verb: 'Photograph', what: 'What photos should people send?', how: 'How to take them', hint: 'Face the light&#10;Plain background', example: 'For example: a smiling headshot, chest up', done: 'Your photos are in!', accept: PHOTO_ACCEPT },
  both: { cta: 'Send your submission', ask: 'Send your submission', step: 'Prepare your submission', title: 'Prepare your submission', ready: 'I’m ready to send', field: 'Your photos or videos', fields: 'Your photos or videos', submit: 'Send my submission', submitMany: 'Send my submission &amp; answers',
    watch: 'View', all: 'View submissions', empty: 'No submissions yet', one: 'submission', many: 'submissions', verb: 'Send', what: 'What should people send?', how: 'How to make it', hint: 'One photo or a short clip&#10;Good light, plain background', example: 'For example: a headshot or a 5-second hello', done: 'Your submission is in!', accept: 'video/*,' + PHOTO_ACCEPT }
};
const mediaKey = p => { const m = p && (p.media || (p.call && p.call.media) || (p.openCall && p.openCall.media)); return MEDIA[m] ? m : 'video'; };
const mediaOf = p => MEDIA[mediaKey(p)];
const castCta = p => (p.openCall && (p.openCall.questions || []).length ? mediaOf(p).ask : mediaOf(p).cta); // video calls with questions keep "Film & answer"
// exampleReelUrl: a posted call's example link, from content.callExamples by call id (Dec 10, 2026).
const callProject = c => ({ id: c.id, title: c.title, lead: c.lead, description: c.description, instructions: c.instructions, status: 'casting', submissionDeadline: c.deadline, posted: true, call: c, media: mediaKey(c),
  exampleReelUrl: publicUrl(((content.callExamples || {})[c.id]) || ''),
  videoPitch: c.videoPitch && DRIVE_ID.test(String(c.videoPitch.file || '')) ? c.videoPitch : null, // Dec 2026: the host explaining it (signed-in members only)
  openCall: { filmTitle: MEDIA[mediaKey(c)].title, steps: (c.steps || []).length ? c.steps : [c.instructions].filter(Boolean), questions: c.questions || [] } });
const callProjects = () => liveCalls.filter(c => c.open !== false).map(callProject);
const castingProjects = () => [...openProjects(), ...callProjects()];
const projectById = id => allProjects.find(p => p.id === id) || liveCalls.map(callProject).find(p => p.id === id);
const myCalls = () => liveCalls.filter(c => c.mine);
async function loadCalls() {
  if (!UPLOAD_ON() || typeof fetch !== 'function') return;
  const key = mentorKey(), coord = isCoord() ? storageGet(COORD_CODE_KEY) : '';
  try {
    const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=casting${key ? '&key=' + encodeURIComponent(key) : ''}${coord ? '&coord=' + encodeURIComponent(coord) : ''}`); const data = await res.json();
    if (data.ok && Array.isArray(data.calls)) { liveCalls = data.calls; rerenderCalls(); openFromHash(); }
  } catch {}
}
function rerenderCalls() {
  if (has('#casting-projects')) renderCasting();
  if (typeof renderDashboard === 'function' && has('#club-dash')) renderDashboard(); // club.js
  if (modal.open && title.textContent === 'My work') openMyIdeas(myWorkView); // keeps the view you picked
}
function upsertCall(c) { const at = liveCalls.findIndex(x => x.id === c.id); if (at >= 0) liveCalls[at] = c; else liveCalls.unshift(c); rerenderCalls(); }
// Who each call is for, in the words a specialist would use.
function whoLabel(p) {
  const open = '<span class="who who-open">Open to Tot Squad specialists · no sign-in</span>', member = t => `<span class="who who-member">${t}</span>`;
  if (!p.posted) return p.openCall ? open : member('Creators Club members');
  if (p.call.audience !== 'public') return member('Creators Club only');
  return p.call.review === 'waiting' ? member('Creators Club for now · public once approved') : open;
}
// The first sentence of a longer note: casting cards show one line of what to film; the call itself has the rest.
const firstSentence = t => { const m = String(t || '').trim().match(/^.+?[.!?](?=\s|$)/); return m ? m[0] : String(t || '').trim(); };
/* Illustrations for the public page (one style: 3px round strokes in the card's ink colour, white fills, a dashed
   9:16 guide where framing matters). All decorative: every direction they show is also written out as text. */
const svgArt = (vb, inner, cls = '') => `<svg class="art ${cls}" viewBox="${vb}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const artGuide = (x, y, w = 72, h = 128) => `<rect class="art-guide" x="${x}" y="${y}" width="${w}" height="${h}" rx="9" stroke-width="2.5" stroke-dasharray="7 6"/>`;
// A specialist from the chest up, inside a phone frame at (x, y), 72×128. pose: arms; face: mouth.
function artFigure(x, y, { arms = '', face = 'smile', shirt = true } = {}) {
  const cx = x + 36, hy = y + 70;
  const mouth = { smile: `M${cx - 5} ${hy + 4}q5 5 10 0`, grin: `M${cx - 6} ${hy + 3}q6 8 12 0z`, oh: '' }[face] ?? '';
  return `<g>
    <path d="M${x + 12} ${y + 128}v-12q0-22 24-24q24 2 24 24v12" fill="#fff"/>
    ${shirt ? `<path d="M${cx - 6} ${y + 93}l6 7 6-7" stroke-width="2.5"/>` : ''}
    <circle cx="${cx}" cy="${hy}" r="13" fill="#fff"/>
    <circle cx="${cx - 4.5}" cy="${hy - 2}" r="1.6" fill="currentColor" stroke="none"/><circle cx="${cx + 4.5}" cy="${hy - 2}" r="1.6" fill="currentColor" stroke="none"/>
    ${face === 'oh' ? `<circle cx="${cx}" cy="${hy + 6}" r="2.6" stroke-width="2.5"/>` : `<path d="${mouth}" stroke-width="2.5"${face === 'grin' ? ' fill="currentColor"' : ''}/>`}
    ${arms}</g>`;
}
const artSun = (x, y, r = 9) => `<g class="art-sun"><circle cx="${x}" cy="${y}" r="${r}" fill="#f7d36b" stroke="#a8781a" stroke-width="2.5"/><path d="M${x - 3} ${y - 1}h.01M${x + 3} ${y - 1}h.01M${x - 3} ${y + 3}q3 3 6 0" stroke="#a8781a" stroke-width="2"/>${[0,1,2,3,4,5,6,7].map(i => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return `<path d="M${(x + c * (r + 3)).toFixed(1)} ${(y + s * (r + 3)).toFixed(1)}L${(x + c * (r + 7)).toFixed(1)} ${(y + s * (r + 7)).toFixed(1)}" stroke="#a8781a" stroke-width="2"/>`; }).join('')}</g>`;
const artPhone = (x, y) => `<rect x="${x}" y="${y}" width="72" height="128" rx="10" fill="#ffffff66" stroke-width="2.5"/>`;
const artChevron = (x, y) => `<path d="M${x} ${y - 7}l7 7-7 7" stroke-width="3"/>`;
const ART2 = {
  // Pass the Toy: catch it from one side, smile, pass it out the other side.
  passToy: svgArt('0 0 300 150', `
    ${artPhone(12, 11)}${artFigure(12, 11, { arms: `<path d="M30 112 L24 82"/><circle cx="23" cy="78" r="3.5" fill="#fff" stroke-width="2.5"/>` })}${artSun(18, 66)}<path d="M2 58h-0M4 52h6M2 64h8M4 76h6" stroke-width="2.5"/>
    ${artChevron(92, 75)}
    ${artPhone(114, 11)}${artFigure(114, 11, { face: 'grin', arms: `<path d="M134 128 L138 116"/><path d="M166 128 L162 116"/>` })}${artSun(150, 110, 9)}<circle cx="139" cy="114" r="3.5" fill="#fff" stroke-width="2.5"/><circle cx="161" cy="114" r="3.5" fill="#fff" stroke-width="2.5"/>
    ${artChevron(194, 75)}
    ${artPhone(216, 11)}${artFigure(216, 11, { arms: `<path d="M268 112 L280 84"/><circle cx="281" cy="80" r="3.5" fill="#fff" stroke-width="2.5"/>` })}${artSun(292, 68)}<path d="M296 58h2M294 64h6M296 76h2" stroke-width="2.5"/>`),
  // Point & Answer: leave space above your head; point up a few different ways.
  pointUp: svgArt('0 0 300 150', [
      [12, `<path d="M58 104 L62 52"/><path d="M62 52 l-1 -8" stroke-width="2.5"/>`, 'smile'],
      [114, `<path d="M128 104 L122 54"/><path d="M122 54 l1 -8" stroke-width="2.5"/><path d="M172 104 L178 54"/><path d="M178 54 l-1 -8" stroke-width="2.5"/>`, 'oh'],
      [216, `<path d="M232 104 L226 56"/><path d="M226 56 l2 -8" stroke-width="2.5"/><path d="M234 102 L244 60"/><path d="M244 60 l2 -7" stroke-width="2.5"/>`, 'grin']
    ].map(([x, arms, face], i) => `${artPhone(x, 11)}<rect x="${x + 16}" y="19" width="40" height="22" rx="7" stroke-width="2.5" stroke-dasharray="5 5"/><path d="M${x + 30} 30h12" stroke-width="2.5"/>${artFigure(x, 11, { arms, face })}${i < 2 ? artChevron(x + 80, 75) : ''}`).join('')),
  callGeneric: svgArt('0 0 300 150', `${artPhone(114, 11)}<rect x="128" y="48" width="44" height="34" rx="5" fill="#fff"/><path d="M128 48l6-12h38l-6 12M142 36l-6 12M156 36l-6 12M168 36l-6 12"/><path d="M145 58v14l12-7z" fill="currentColor" stroke="none"/><path d="M136 100h28M140 110h20" stroke-width="2.5"/>`),
  // Wanted B-roll: the shot, with the 9:16 framing guide.
  aisle: svgArt('0 0 240 140', `
    <path d="M14 6v128M14 6l86 40v44l-86 44" fill="#ffffff80"/><path d="M14 38l86 22M14 70l86 14M14 102l86 4" stroke-width="2.5"/>
    <path d="M226 6v128M226 6l-86 40v44l86 44" fill="#ffffff80"/><path d="M226 38l-86 22M226 70l-86 14M226 102l-86 4" stroke-width="2.5"/>
    <path d="M100 90h40M100 46h40" stroke-width="2.5"/><path d="M24 30h10M44 38h10M30 62h12M58 70h8M26 94h12M52 98h10M206 30h10M186 38h10M198 62h12M174 70h8M202 94h12M178 98h10" stroke-width="4"/>
    <path d="M114 14h12M106 24h28" stroke-width="2.5"/>${artGuide(84, 6)}`),
  strollerFold: svgArt('0 0 240 140', `
    <path d="M88 32 L118 108" /><path d="M80 28h16" stroke-width="5"/>
    <path d="M118 108 L168 70" /><path d="M134 96 L176 112"/>
    <path d="M110 76 Q 116 42 150 44 L 164 64 Z" fill="#fff"/><path d="M106 84h52" stroke-width="2.5"/>
    <circle cx="118" cy="114" r="12" fill="#fff"/><circle cx="118" cy="114" r="3" fill="currentColor"/><circle cx="178" cy="116" r="9" fill="#fff"/><circle cx="178" cy="116" r="2.5" fill="currentColor"/>
    <path d="M76 20 q2-6 8-6h8q6 0 7 6l1 10q0 4-4 4H80q-4 0-4-4z" fill="#fff" stroke-width="2.5"/><path d="M84 18v10M90 18v10M96 20v8" stroke-width="2"/><path d="M78 32 q-6 4-8 12" stroke-width="2.5"/>
    <path d="M58 70 q-8 26 18 40" stroke-width="2.5"/><path d="M72 112l6-2-2-6" stroke-width="2.5"/>${artGuide(52, 6)}`),
  seatBase: svgArt('0 0 240 140', `
    <path d="M70 126h108l-7-18H80z" fill="#fff"/><path d="M88 117h72" stroke-width="2.5"/>
    <path d="M74 48 Q 60 100 100 106 H 160 Q 180 104 178 86 L 176 78 Q 146 84 122 74 Q 98 64 94 48 Z" fill="#fff"/>
    <path d="M86 58 Q 80 92 104 96 H 156" stroke-width="2.5"/>
    <path d="M70 54 Q 72 24 104 22 Q 118 24 118 36" fill="#fff" stroke-width="2.5"/>
    <path d="M106 80 Q 130 6 158 84"/><circle cx="106" cy="80" r="3.5" fill="#fff" stroke-width="2.5"/><circle cx="158" cy="84" r="3.5" fill="#fff" stroke-width="2.5"/>
    <path d="M64 108l-8-3M62 116h-9M184 108l8-3M186 116h9" stroke-width="2.5"/>${artGuide(84, 6)}`),
  gearDemo: svgArt('0 0 240 140', `
    <path d="M12 118h216" stroke-width="2.5"/><rect x="176" y="70" width="30" height="48" rx="8" fill="#fff"/><path d="M182 70v-8h18v8M180 86h22" stroke-width="2.5"/>
    <rect x="84" y="6" width="72" height="128" rx="10" fill="#fff"/><path d="M110 12h20" stroke-width="2.5"/>
    <rect x="106" y="48" width="28" height="44" rx="7"/><path d="M111 48v-7h18v7M110 62h20" stroke-width="2.5"/><circle cx="146" cy="22" r="3" fill="#c2453a" stroke="none"/>
    <path d="M84 104 q-14 4-14 16v14M156 104 q14 4 14 16v14" stroke-width="2.5"/>`),
  // Community
  chat: svgArt('0 0 240 100', `
    <path d="M40 18h96a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12H76l-18 14V68H40a12 12 0 0 1-12-12V30a12 12 0 0 1 12-12z" fill="#fff"/>
    <circle cx="66" cy="43" r="3" fill="currentColor" stroke="none"/><circle cx="88" cy="43" r="3" fill="currentColor" stroke="none"/><circle cx="110" cy="43" r="3" fill="currentColor" stroke="none"/>
    <path d="M124 46h76a12 12 0 0 1 12 12v18a12 12 0 0 1-12 12h-8v10l-14-10h-54a12 12 0 0 1-12-12V58a12 12 0 0 1 12-12z" fill="#fff"/>
    <path d="M160 74c-8-5-12-9-12-13 0-3 2-5 5-5 3 0 5 2 7 4 2-2 4-4 7-4 3 0 5 2 5 5 0 4-4 8-12 13z" fill="currentColor" stroke="none"/>`),
  circle: svgArt('0 0 240 100', `
    <circle cx="120" cy="50" r="34" stroke-dasharray="6 7" stroke-width="2.5"/>
    ${[0, 1, 2, 3, 4, 5].map(i => { const a = -Math.PI / 2 + i * Math.PI / 3, x = (120 + Math.cos(a) * 36).toFixed(1), y = (50 + Math.sin(a) * 36).toFixed(1); return `<circle cx="${x}" cy="${y}" r="11" fill="#fff"/><path d="M${x - 4} ${+y + 2}q4 4 8 0" stroke-width="2"/>`; }).join('')}
    <path d="M120 40c.8 6 2.6 8.4 8 10-5.4 1.6-7.2 4-8 10-.8-6-2.6-8.4-8-10 5.4-1.6 7.2-4 8-10z" fill="currentColor" stroke="none"/>`),
};
// Route icons (24px line style, as in the toolkit)
const ROUTE_SVG = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
const ROUTE_ICON = {
  choose: ROUTE_SVG('<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8.5l1.6 1.6L12.5 7M14.5 9H16M8 14h8M8 17.5h5"/>'),
  film: ROUTE_SVG('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><circle cx="12" cy="11" r="2.6"/><path d="M10.5 18.5h3"/>'),
  send: ROUTE_SVG('<path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7.5L3 9.5z"/>'),
  upload: ROUTE_SVG('<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>'),
  review: ROUTE_SVG('<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20M8 10.5l1.8 1.8 3.2-3.3"/>'),
  library: ROUTE_SVG('<rect x="3" y="4" width="7.5" height="7" rx="1.5"/><rect x="13.5" y="4" width="7.5" height="7" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7" rx="1.5"/>')
};

// Everything a specialist needs before sending: who can join, the deadline, the full filming directions and how to send.
// The card's one-line summary never replaces these; the same facts open the "Film it" step of the cast flow.
// Casting deadlines name the time zone in words ("Mountain Standard Time"), not its database name (Dec 7, 2026).
const zoneWords = day => { try { return new Intl.DateTimeFormat('en-US', { timeZone: content.timeZone, timeZoneName: 'long' }).formatToParts(new Date(day + 'T12:00:00Z')).find(x => x.type === 'timeZoneName').value; } catch { return content.timeZone; } };
const dueRow = p => dateValid(p.submissionDeadline) ? `<div><dt>Due</dt><dd><time datetime="${p.submissionDeadline}">${dateLabel(p.submissionDeadline)} (${escapeHTML(zoneWords(p.submissionDeadline))})</time></dd></div>` : '';
function castFacts(p) {
  const who = whoLabel(p).replace(/<[^>]+>/g, '');
  return `<dl class="cast-facts"><div><dt>Who can join</dt><dd>${escapeHTML(who)}</dd></div>${dueRow(p)}</dl>`;
}
function howToSend(p) {
  if (p.openCall && UPLOAD_ON()) return `Use ${castCta(p)} on this call. ${{ video: 'It walks you through filming, then you upload your clip here.', photo: 'It walks you through it, then you upload your photos here.', both: 'It walks you through it, then you upload your photos or videos here.' }[mediaKey(p)]}`;
  return p.lead ? `Message ${escapeHTML(String(p.lead).trim().split(/\s+/)[0])} to take part.` : 'Use the button on this call to take part.';
}
function callDetails(p) {
  const steps = (p.openCall && p.openCall.steps) || [];
  return `<details class="call-more"><summary>Full details</summary><div class="call-more-body">${castFacts(p)}
    ${p.description ? `<p>${escapeHTML(p.description)}</p>` : ''}
    ${p.instructions ? `<p><strong>${{ video: 'What to film', photo: 'What to photograph', both: 'What to send' }[mediaKey(p)]}:</strong> ${escapeHTML(p.instructions)}</p>` : ''}
    ${steps.length && !(steps.length === 1 && steps[0] === p.instructions) ? `<ol class="cast-howto">${steps.map(x => `<li>${escapeHTML(x)}</li>`).join('')}</ol>` : ''}
    ${p.openCall && p.openCall.dont ? `<p>${escapeHTML(p.openCall.dont)}</p>` : ''}
    <p><strong>How to send:</strong> ${howToSend(p)}</p></div></details>`;
}
// Casting cards show Reel previews; filming instructions stay in Full details. A call with cardArt chooses its own
// picture (cardArt.photo), so leaving the photo out of cardArt shows no picture; other calls use their thumbnail.
function callArt(p, i = 0) {
  const a = p.cardArt || {}; const photo = imageUrl(p.cardArt ? a.photo : p.thumbnail);
  if (!photo) return '';
  return `<div class="call-art tint-${a.tint || TINTS[(i + 1) % TINTS.length]}"><img class="call-art-photo" src="${escapeHTML(photo)}" alt="${escapeHTML(a.photoAlt || p.title + ' preview')}" loading="lazy"></div>`;
}
/* ---------- Videos sent in for each casting call (signed-in creators): apps-script ?action=cast-videos ----------
   Every signed-in creator can watch every call's videos (they open in Drive). Signed out, nothing about them shows. */
let castVideos = null, castVideosState = 'idle';
/* Signed out (any specialist): who sent footage for the public calls, as "First L.", with a preview image, never a link.
   Signed-in creators: every call, with Watch and Copy link. The script decides what each sign-in gets. */
async function loadCastVideos(force) {
  if (!UPLOAD_ON() || typeof fetch !== 'function' || (castVideosState === 'loading' && !force)) return;
  castVideosState = 'loading'; rerenderCastVideos();
  try {
    const key = LOCKED() ? '' : mentorKey();
    const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=cast-videos${key ? '&key=' + encodeURIComponent(key) : ''}`); const d = await res.json();
    if (d && d.ok && Array.isArray(d.calls)) { castVideos = d; castVideosState = 'done'; }
    else castVideosState = d && d.locked ? 'signin' : 'failed';
  } catch { castVideosState = 'failed'; }
  rerenderCastVideos();
}
function rerenderCastVideos() {
  if (has('#casting-projects')) renderCasting(); // the public casting cards
  if (typeof renderDashboard === 'function' && has('#club-dash')) renderDashboard(); // club.js: the casting calls card
  if (has('#project-gallery')) renderGallery(); // a finished call's media, on its Made by the Squad card
  if (modal.open && castVideosOpen && body.querySelector('[data-cast-videos-body]')) openCastVideos(castVideosOpen, castFolderOpen); // only while that dialog is still showing, in the same folder
}
const sameTitle = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const callVideos = p => ((castVideos && castVideos.calls) || []).find(c => sameTitle(c.title, p.title)) || { count: 0, videos: [] };
const videoCount = n => n === 1 ? '1 video' : `${n} videos`;
const isPhoto = x => !!x && x.kind === 'photo'; // a video sent in has no kind
// What's actually there names the count: all videos, all photos, or a mix ("submissions"); none yet: what the call asks for.
function sentNoun(p, items) {
  const k = !items.length ? mediaKey(p) : items.every(isPhoto) ? 'photo' : items.some(isPhoto) ? 'both' : 'video';
  return { k, n: c => c === 1 ? `1 ${MEDIA[k].one}` : `${c} ${MEDIA[k].many}` };
}
const memberVideos = () => !LOCKED() && !!castVideos && !castVideos.public; // links only ever come from the signed-in answer
// The line under each call (public casting cards and the dashboard): who sent footage, with previews and a button to see them.
function castVideoStrip(p) {
  if (!UPLOAD_ON()) return '';
  const m = mediaOf(p);
  if (castVideosState === 'idle' || castVideosState === 'loading') return `<span class="call-videos" role="status">Loading ${m.many} sent in…</span>`;
  if (castVideosState !== 'done') return `<span class="call-videos">${m.many.charAt(0).toUpperCase() + m.many.slice(1)} sent in couldn’t load. <button type="button" class="text-button" data-cast-videos-retry>Try again</button></span>`;
  const v = callVideos(p);
  if (!v.count) return `<span class="call-videos">${m.empty}.</span>`;
  const peek = v.videos.map(x => imageUrl(x.thumbnail)).filter(Boolean).slice(0, 3), s = sentNoun(p, v.videos);
  const label = memberVideos() ? `${MEDIA[s.k].watch} ${s.n(v.count)} sent in` : s.k === 'video' ? `See who sent footage (${v.count})` : `See who sent ${MEDIA[s.k].many} (${v.count})`;
  return `<div class="call-videos">${peek.length ? `<span class="call-videos-peek" aria-hidden="true">${peek.map(src => `<img src="${escapeHTML(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('')}</span>` : ''}
    <button type="button" class="text-button" data-action="cast-videos" data-project="${escapeHTML(p.id)}">${label}</button></div>`;
}
/* Watch in the app (signed-in creators): Drive's own player in a dialog. Folders shared "anyone with the link" play for
   everyone; anything else shows Drive's request-access screen, so Open in Drive stays one tap away. */
const DRIVE_ID = /^[\w-]{20,80}$/;
/* Speed (Dec 1, 2026): Drive's player takes about 3 seconds to load. A B-roll clip shows its own preview still in the
   player straight away and Drive's player fades in once it has loaded (or after 8 seconds at the most). Pointing at or
   touching Watch opens the connections to Drive's player hosts early. The videos themselves stay where they are in Drive. */
const PLAYER_HOSTS = ['https://drive.google.com', 'https://www.gstatic.com', 'https://youtube.googleapis.com'];
function warmPlayer() {
  if (warmPlayer.done || !document.head) return; warmPlayer.done = true;
  PLAYER_HOSTS.forEach(h => { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; document.head.appendChild(l); });
}
function openPlayer(id, name, url, back, open, poster) {
  if (!DRIVE_ID.test(String(id || '')) || (LOCKED() && !open)) return; // open: an example clip anyone may watch
  title.textContent = name || 'Clip';
  const still = imageUrl(poster);
  const backIdea = openPlayer.idea && findIdea(openPlayer.idea) ? openPlayer.idea : ''; openPlayer.idea = ''; // a video pitch: back to its idea
  const backCall = openPlayer.call && projectById(openPlayer.call) && projectById(openPlayer.call).openCall ? openPlayer.call : ''; openPlayer.call = ''; // or to its casting call
  const photo = openPlayer.photo, backTo = back && projectById(back) ? sentNoun(projectById(back), callVideos(projectById(back)).videos).k : 'video'; openPlayer.photo = false;
  const fromFolder = back && castFolderOpen && castVideosOpen === back && projectById(back) ? castFolders(callVideos(projectById(back)).videos).find(f => f.key === castFolderOpen) : null; // Back: to that contributor's folder
  body.innerHTML = `<div class="player${photo ? ' player-photo' : ''}">${still ? `<img class="player-poster" src="${escapeHTML(still)}" alt="" referrerpolicy="no-referrer">` : ''}<iframe${still ? ' class="player-waiting"' : ''} src="https://drive.google.com/file/d/${encodeURIComponent(id)}/preview" title="${escapeHTML((name || 'Clip') + (photo ? ', photo' : ', video'))}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>
    <div class="button-row player-actions">${backIdea ? `<button class="button secondary" type="button" data-action="idea" data-id="${escapeHTML(backIdea)}">Back to the idea</button>` : ''}${backCall ? `<button class="button secondary" type="button" data-action="cast" data-project="${escapeHTML(backCall)}">Back to the casting call</button>` : ''}${back ? `<button class="button secondary" type="button" data-action="cast-videos" data-project="${escapeHTML(back)}"${fromFolder ? ` data-who="${escapeHTML(fromFolder.key)}">Back to ${escapeHTML(castFolderTitle(fromFolder))}` : `>Back to all ${MEDIA[backTo].many}`}</button>` : ''}${externalLink(url || `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`, 'Open in Drive', 'text-button')}<button class="text-button" type="button" data-copy="${escapeHTML(url || `https://drive.google.com/file/d/${id}/view`)}" data-done="${photo ? 'Photo' : 'Clip'} link copied.">Copy link</button></div>`;
  showModal();
  const frame = still && body.querySelector ? body.querySelector('.player iframe') : null;
  if (frame) { const show = () => frame.classList.remove('player-waiting'); frame.addEventListener('load', show); setTimeout(show, 8000); }
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => { const w = e.target.closest && e.target.closest('[data-watch]'); if (w) { e.preventDefault(); if (!modal.open) opener = w; openPlayer.photo = w.hasAttribute('data-watch-photo'); openPlayer.idea = w.dataset.watchIdea || ''; openPlayer.call = w.dataset.watchCall || ''; openPlayer(w.dataset.watch, w.dataset.watchTitle, w.dataset.watchUrl, w.dataset.watchBack, w.hasAttribute('data-watch-open'), w.dataset.watchPoster); } });
  ['pointerover', 'focusin', 'touchstart'].forEach(t => document.addEventListener(t, e => { if (e.target && e.target.closest && e.target.closest('[data-watch]')) warmPlayer(); }, { passive: true }));
}
let castVideosOpen = '', castFolderOpen = '';
/* Contributor folders (Dec 9, 2026): a call's media opens as one folder per contributor, like the B-roll library.
   Each file sits in its sender's own Drive folder inside the call's folder. The script sends `who`, an opaque key for
   that folder in that call, and files go together only when their keys match: never by the name shown, so two people
   with the same "First L." (or the same name) stay apart, signed in and signed out. `from` is only the label (the
   canonical full name signed in, "First L." signed out). Files left loose in the call's folder have no key: they stay
   in "Not sorted yet" and are never credited to anyone. An answer without keys (an older script) shows each file on its
   own rather than guess. Nothing in Drive moves or changes. */
const folderKey = n => String(n || '').trim().replace(/\s+/g, ' ');
function castFolders(items) {
  const map = new Map(), when = x => String(x.sent || '');
  items.forEach((x, i) => { const name = folderKey(x.from), who = String(x.who || ''), key = who ? 'w:' + who : name ? 'u:' + i : 'loose';
    if (!map.has(key)) map.set(key, { key, name: name || (who ? 'Unnamed folder' : ''), items: [] }); map.get(key).items.push(x); });
  return [...map.values()].map(f => { const items = f.items.slice().sort((a, b) => when(b).localeCompare(when(a))); return { ...f, items, latest: items.length ? when(items[0]) : '' }; })
    .sort((a, b) => (a.key === 'loose') - (b.key === 'loose') || b.latest.localeCompare(a.latest)); // newest activity first; unsorted last
}
const castFolderTitle = f => f.key === 'loose' ? 'Not sorted yet' : `${f.name}’s folder`;
// What a folder holds, counted by kind: "3 videos", "2 photos" or "1 video · 2 photos".
function kindCount(items) { const ph = items.filter(isPhoto).length, vi = items.length - ph;
  return [vi ? (vi === 1 ? '1 video' : `${vi} videos`) : '', ph ? (ph === 1 ? '1 photo' : `${ph} photos`) : ''].filter(Boolean).join(' · '); }
const peopleCount = n => n === 1 ? '1 specialist' : `${n} specialists`;
function openCastVideos(id, who = '') {
  const p = projectById(id); if (!p) return;
  const was = castVideosOpen === id ? castFolderOpen : '';
  castVideosOpen = id; const v = callVideos(p), member = memberVideos(), coordTools = member && isCoord() && castVideosState === 'done';
  title.textContent = p.title;
  const s = sentNoun(p, v.videos), m = MEDIA[s.k], folders = castFolders(v.videos);
  const open = castVideosState === 'done' ? folders.find(f => f.key === who) || null : null; castFolderOpen = open ? open.key : '';
  const people = folders.filter(f => f.key !== 'loose').length, totals = `${peopleCount(people)} · ${s.n(v.count)}`;
  const card = x => { const thumb = imageUrl(x.thumbnail), url = member ? publicUrl(x.url) : '', when = x.sent ? timeAgo(x.sent) : '', photo = isPhoto(x), act = photo ? 'View' : 'Watch';
    return `<article class="clip-card tint-${TINTS[0]}${photo ? ' clip-photo' : ''}"><div class="clip-thumb" data-art="${photo ? 'camera' : 'phone'}">${thumb ? `<img src="${escapeHTML(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : SVG(photo ? ART.camera : ART.phone)}${!photo && x.length ? `<span class="clip-length">${escapeHTML(x.length)}</span>` : ''}</div>
      <h3>${escapeHTML(x.title || (photo ? 'Photo' : 'Video'))}</h3><p>${escapeHTML([x.title && photo ? 'Photo' : '', when].filter(Boolean).join(' · '))}</p>
      ${url ? `<div class="button-row">${DRIVE_ID.test(String(x.id || '')) ? `<button class="button secondary" type="button" data-watch="${escapeHTML(x.id)}"${photo ? ' data-watch-photo' : ''} data-watch-title="${escapeHTML(x.from || p.title)}" data-watch-url="${escapeHTML(url)}" data-watch-back="${escapeHTML(id)}"${photo && thumb ? ` data-watch-poster="${escapeHTML(x.thumbnail)}"` : ''}>${act}</button>` : externalLink(url, act, 'button secondary')}<button class="text-button" type="button" data-copy="${escapeHTML(url)}" data-done="${photo ? 'Photo' : 'Video'} link copied.">Copy link</button></div>` : ''}</article>`; };
  const avatar = f => f.key === 'loose' ? '<span class="folder-avatar" aria-hidden="true">?</span>' : folderAvatar(f.name);
  const tile = f => folderButton(`data-action="cast-videos" data-project="${escapeHTML(id)}" data-who="${escapeHTML(f.key)}"`, f.key === 'loose' ? 'Not sorted yet' : f.name,
    f.items.map(x => imageUrl(x.thumbnail)).filter(Boolean).slice(0, 3), kindCount(f.items), castFolderTitle(f), avatar(f));
  // Back to where the media belongs: the call itself (its instructions and send form) and, signed in, the idea it's for.
  const idea = member ? ideas().find(i => i.id === ((p.call && p.call.ideaId) || p.ideaId)) : null;
  const nav = [p.openCall && UPLOAD_ON() ? `<button class="text-button" type="button" data-action="cast" data-project="${escapeHTML(id)}">See the casting call</button>` : '',
    idea ? `<button class="text-button" type="button" data-action="idea" data-id="${escapeHTML(idea.id)}">Open the idea “${escapeHTML(idea.title)}”</button>` : ''].filter(Boolean).join('');
  const intro = !v.count ? `${m.empty}.` : member ? `${totals} sent in. Open a folder to ${s.k === 'video' ? 'watch' : 'see'} what each person sent, newest first. They open in Google Drive. Keep the links inside the Creators Club.`
    : `${totals} sent in. Creators Club members can ${s.k === 'video' ? 'watch the videos' : `see the ${m.many}`}. <a href="${escapeHTML(pageUrl('index.html'))}#mentor-signin">Sign in</a> to ${s.k === 'video' ? 'watch' : 'see them'}.`;
  body.innerHTML = '<div data-cast-videos-body>' + (castVideosState === 'loading' ? `<p role="status">Loading the latest ${m.many} from Drive…</p>`
    : castVideosState !== 'done' ? `<p role="alert">The ${m.many} couldn’t load from Drive just now. <button type="button" class="text-button" data-cast-videos-retry>Try again</button></p>`
    : open ? `<div class="folder-open cast-folder"><button type="button" class="text-button folder-back-link" data-action="cast-videos" data-project="${escapeHTML(id)}">← All folders</button>
        <div class="folder-open-head">${avatar(open)}<div><h3>${escapeHTML(castFolderTitle(open))}</h3><p>${escapeHTML(kindCount(open.items))}, newest first${open.key === 'loose' ? '. These came in outside a contributor folder, so they aren’t credited to anyone yet.' : ''}</p></div></div></div>
       <div class="clip-grid cast-videos-grid">${open.items.map(card).join('')}</div>`
    : `<p class="cast-videos-intro">${intro}${coordTools ? ` <button type="button" class="text-button" data-cast-videos-refresh>Refresh from Drive</button>${v.url ? ' ' + externalLink(v.url, 'Open folder in Drive', 'text-button') : ''}` : ''}</p>
       ${v.count ? `<div class="folder-grid cast-folders">${folders.map(tile).join('')}</div>` : ''}${nav ? `<div class="call-links cast-folder-nav">${nav}</div>` : ''}`) + '</div>';
  showModal();
  // Moving between the folders and a folder keeps the keyboard in place: into a folder, its way back; back out, the folder you left.
  try { const focus = open ? body.querySelector('.folder-back-link') : was ? [...body.querySelectorAll('[data-who]')].find(b => b.dataset.who === was) : null; if (focus) focus.focus(); } catch {}
}

// What an opportunity makes. Today every call is a Reel; contentType lets future ones be a story, an article or a product review.
const contentType = p => String(p.contentType || (p.call && p.call.contentType) || 'Instagram Reel').slice(0, 40);
// A casting call's example clip (exampleVideo, a Drive file shared with anyone with the link): plays in the app for everyone.
const exampleButton = (p, cls = 'text-button', label = 'Watch an example') => DRIVE_ID.test(String(p.exampleVideo || '')) ? `<button class="${cls}" type="button" data-watch="${escapeHTML(p.exampleVideo)}" data-watch-open data-watch-title="${escapeHTML(p.title + ': example')}">${escapeHTML(label)}</button>` : '';
// A casting call's video pitch: the host explaining it. Signed-in members only (the server never sends it signed out).
const pitchButton = (p, cls = 'text-button') => p && p.videoPitch && !LOCKED() ? `<button class="${cls}" type="button" data-watch="${escapeHTML(p.videoPitch.file)}" data-watch-title="${escapeHTML('Video pitch: ' + p.title)}" data-watch-call="${escapeHTML(p.id)}"><span aria-hidden="true">▶</span> Watch the pitch</button>` : '';
function renderCasting() {
  const casting = castingProjects();
  $('#casting-projects').innerHTML = casting.length ? `<div class="call-grid">${casting.map((p, ci) => {
    const primary = p.openCall && UPLOAD_ON() ? `<button class="button" data-action="cast" data-project="${escapeHTML(p.id)}">${castCta(p)}</button>`
      : messageLead(p.lead, 'button') || `<button class="button" data-action="collab" data-project="${escapeHTML(p.id)}">Prepare interest message</button>`;
    const more = [p.posted && p.call.mine ? `<button class="text-button" type="button" data-action="call-edit" data-call="${escapeHTML(p.id)}">Edit</button>` : '',
      p.openCall && UPLOAD_ON() ? '' : UPLOAD_ON() ? uploadButton('Upload your clips','collab',p.id,'text-button') : '', // open calls: their send button is the one way in (no Message the lead)
      pitchButton(p), exampleButton(p) || externalLink(p.exampleReelUrl, 'Watch an example', 'text-button'), externalLink(p.discussionUrl, 'Project discussion', 'text-button')].filter(Boolean).join('');
    const what = firstSentence(p.instructions) || firstSentence(p.description);
    return `<article class="call-card">${callArt(p, ci)}${whoLabel(p).replace('class="who', 'class="badge who')}<h3>${escapeHTML(p.title)}</h3>
    <dl class="call-meta"><div><dt>Format</dt><dd>${escapeHTML(contentType(p))}</dd></div>${p.lead ? `<div><dt>${p.posted ? 'Posted by' : 'Led by'}</dt><dd>${escapeHTML(personLabel(p.lead))}</dd></div>` : ''}${dueRow(p)}</dl>
    ${what ? `<p class="call-what"><span>${mediaOf(p).verb}:</span> ${escapeHTML(what)}</p>` : ''}
    ${callDetails(p)}
    ${castVideoStrip(p)}
    <div class="call-actions">${primary}${more ? `<div class="call-links">${more}</div>` : ''}</div></article>`; }).join('')}</div>`
    : emptyState('No calls are open right now.', '', uploadButton('Submit B-roll','broll'), ICON.people);
}

/* Idea Bank art: one original illustration per series. An idea's own `image` (images/ file) replaces it. */
const SVG = (inner) => `<svg viewBox="0 0 240 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const SPARKS = '<g stroke-width="2.5"><path d="M30 28v10M25 33h10"/><path d="M208 84v8M204 88h8"/><circle cx="206" cy="30" r="2.5" fill="currentColor"/><circle cx="40" cy="92" r="2" fill="currentColor"/></g>';
const ART = {
  carseat: '<path d="M88 30c18-4 34 6 38 24l8 34H92c-8 0-14-6-14-14V44c0-7 4-12 10-14z"/><path d="M78 92h84M92 92l-8 14M148 92l8 14M126 54h20c8 0 14 6 14 14v6"/>',
  bottle: '<path d="M108 20h24v10h-24zM104 30h32l4 12H100z"/><rect x="98" y="42" width="44" height="62" rx="10"/><path d="M110 60h10M110 74h10M110 88h10"/>',
  buzzer: '<path d="M92 92h56M100 92l6-26h28l6 26"/><path d="M104 66c0-18 32-18 32 0"/><circle cx="120" cy="50" r="5" fill="currentColor"/><path d="M70 40l-12-10M170 40l12-10M66 60H50M174 60h16"/>',
  mic: '<rect x="106" y="18" width="28" height="48" rx="14"/><path d="M94 58c0 18 12 28 26 28s26-10 26-28M120 86v16M104 102h32"/><path d="M112 34h16M112 44h16"/>',
  trophy: '<path d="M96 22h48v22c0 16-10 28-24 28s-24-12-24-28z"/><path d="M96 30H82c0 14 6 20 16 20M144 30h14c0 14-6 20-16 20M120 72v14M102 100h36l-4-14h-28z"/>',
  stroller: '<path d="M78 40h44v34H86c-6 0-8-4-8-8z"/><path d="M122 40c22 0 36 14 36 34h-36z"/><path d="M78 40l-8-12h-10M86 74l-6 16M150 74l6 16"/><circle cx="88" cy="96" r="8"/><circle cx="148" cy="96" r="8"/>',
  heart: '<path d="M120 98C94 80 80 66 80 50c0-12 9-20 20-20 9 0 16 6 20 13 4-7 11-13 20-13 11 0 20 8 20 20 0 16-14 30-40 48z"/><path d="M104 50c0-4 3-7 7-7"/>',
  question: '<path d="M70 28h100a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10h-60l-18 14V84H70a10 10 0 0 1-10-10V38a10 10 0 0 1 10-10z"/><path d="M110 46c0-6 5-10 10-10s10 4 10 9c0 8-10 8-10 15"/><circle cx="120" cy="70" r="2.5" fill="currentColor"/>',
  phone: '<rect x="98" y="16" width="44" height="88" rx="9"/><path d="M114 48v24l20-12z" fill="currentColor"/><path d="M112 96h16"/><path d="M68 44c-8 10-8 22 0 32M172 44c8 10 8 22 0 32"/>',
  camera: '<path d="M82 42a8 8 0 0 1 8-8h12l8-10h20l8 10h12a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8H90a8 8 0 0 1-8-8z"/><circle cx="120" cy="63" r="16"/><path d="M146 46h4M62 50c-6 8-6 18 0 26M178 50c6 8 6 18 0 26"/>', // a photo sent in for a casting call
  clapper: '<rect x="76" y="50" width="88" height="52" rx="6"/><path d="M76 50l4-20 84 0-4 20M96 30l-6 20M118 30l-6 20M140 30l-6 20"/><path d="M112 66v20l16-10z" fill="currentColor"/>',
  clock: '<circle cx="120" cy="60" r="38"/><path d="M120 36v24l16 10"/><path d="M120 22v6M120 92v6M82 60h6M152 60h6"/>',
  moon: '<path d="M134 24a38 38 0 1 0 20 64 32 32 0 0 1-20-64z"/><path d="M158 34v10M153 39h10M168 58v6M165 61h6"/>',
  tiers: '<rect x="72" y="22" width="96" height="22" rx="6"/><rect x="72" y="50" width="96" height="22" rx="6"/><rect x="72" y="78" width="96" height="22" rx="6"/><path d="M82 33h6M82 61h6M82 89h6M96 33h50M96 61h40M96 89h28"/>',
  poll: '<path d="M70 100h100"/><rect x="82" y="64" width="18" height="36" rx="3"/><rect x="111" y="36" width="18" height="64" rx="3"/><rect x="140" y="52" width="18" height="48" rx="3"/>',
  gift: '<rect x="84" y="50" width="72" height="50" rx="5"/><path d="M80 38h80v12H80zM120 38v62"/><path d="M120 38c-6-14-26-16-24-4 1 6 14 6 24 4zM120 38c6-14 26-16 24-4-1 6-14 6-24 4z"/>',
  checklist: '<rect x="86" y="18" width="68" height="88" rx="8"/><path d="M106 18v-4h28v4"/><path d="M98 42l6 6 10-10M98 64l6 6 10-10M98 86l6 6 10-10M122 46h20M122 68h20M122 90h20"/>',
  store: '<path d="M70 50l8-24h84l8 24"/><path d="M70 50c0 8 6 12 12 12s12-4 12-12c0 8 6 12 12 12s12-4 12-12c0 8 6 12 12 12s12-4 12-12c0 8 6 12 12 12s12-4 12-12"/><path d="M78 62v38h84V62M108 100V76h24v24"/>',
  people: '<circle cx="98" cy="46" r="13"/><path d="M72 98c2-18 12-28 26-28s24 10 26 28"/><circle cx="146" cy="50" r="11"/><path d="M128 72c4-2 10-4 18-4 12 0 22 10 22 28"/>',
  coin: '<circle cx="120" cy="60" r="34"/><circle cx="120" cy="60" r="24"/><path d="M120 46v28M112 52c0-4 4-6 8-6s8 2 8 6-4 6-8 6-8 2-8 6 4 6 8 6 8-2 8-6"/>',
  chat: '<path d="M70 30h70a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H96l-16 12v-12h-10a10 10 0 0 1-10-10V40a10 10 0 0 1 10-10z"/><path d="M162 54h8a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-6v10l-14-10h-20a10 10 0 0 1-8-4"/><circle cx="90" cy="53" r="3" fill="currentColor"/><circle cx="105" cy="53" r="3" fill="currentColor"/><circle cx="120" cy="53" r="3" fill="currentColor"/>',
  pin: '<path d="M120 102s-32-30-32-54a32 32 0 0 1 64 0c0 24-32 54-32 54z"/><circle cx="120" cy="48" r="11"/>',
  bell: '<path d="M90 82V58a30 30 0 0 1 60 0v24l8 10H82z"/><path d="M110 96a10 10 0 0 0 20 0M120 22v6"/><path d="M164 40c4 6 4 14 0 20M76 40c-4 6-4 14 0 20"/>'
};
/* Matched by keywords in the title/summary first, then rotated within the series so neighbours differ. */
const ART_RULES = [[/game show/i,'buzzer'],[/love is blind|dating/i,'heart'],[/night before|holiday|trick or treat|halloween/i,'moon'],[/stroller/i,'stroller'],[/fund|bank|deal/i,'coin'],[/buzzer/i,'buzzer'],[/question|q&a|explains/i,'question'],[/court|poll|controversial/i,'poll'],[/hour by hour|day in the life|on-duty/i,'clock'],[/gotta have|tier/i,'tiers'],[/tipping|survey/i,'coin'],[/two-specialist|event-style/i,'people'],[/in-store|store/i,'store'],[/roast|registry/i,'checklist'],[/finder|city/i,'pin'],[/notif/i,'bell'],[/channel|social/i,'chat']];
const SERIES_ART = {'game-shows':['buzzer','trophy','mic'],'reels':['phone','clapper','mic'],'registry':['gift','checklist','store'],'hub':['chat','bell','pin']};
const artKey = i => { const hit = ART_RULES.find(([re]) => re.test(i.title||'')) || ART_RULES.find(([re]) => re.test(i.summary||'')); if (hit) return hit[1]; const pool = SERIES_ART[i.series] || SERIES_ART.hub; const n = [...String(i.id)].reduce((a,c) => a + c.charCodeAt(0), 0); return pool[n % pool.length]; };
const ideaArt = i => { const img = imageUrl(i.image); return `<div class="idea-art">${img ? `<img src="${escapeHTML(img)}" alt="" loading="lazy">` : SVG(SPARKS+ART[artKey(i)])}</div>`; };
function ideaCard(i) {
  const img = imageUrl(i.image);
  const art = `<span class="idea-art">${img ? `<img src="${escapeHTML(img)}" alt="" loading="lazy">` : SVG(ART[artKey(i)])}</span>`;
  return `<button type="button" class="idea-tile tint-${tintFor(i)}" data-action="idea" data-id="${escapeHTML(i.id)}">${art}
    <span class="idea-body"><strong>${escapeHTML(i.title)}</strong><span class="idea-sum">${escapeHTML(i.summary || 'Details to come. Ask about it in Disco.')}</span>
    <span class="reel-card-meta">${[stageKey(i.stage) !== 'idea' ? `<span class="stage stage-${stageKey(i.stage)}">${STAGES[stageKey(i.stage)]}</span>` : '', i.status === 'Pitched' ? '<span class="new">Just pitched</span>' : isNew(i.date) ? '<span class="new">New</span>' : '', i.lead ? `Led by ${escapeHTML(leadsOf(i).map(personLabel).join(' & '))}` : '', commentCount(i) ? `💬 ${contributions(commentCount(i))}` : '', byline(i) ? escapeHTML(byline(i)) : ''].filter(Boolean).join(' · ')}</span>${hasPitch(i) ? '<span class="vp-chip"><span aria-hidden="true">▶</span> Watch the pitch</span>' : ''}</span>
  </button>`;
}
function renderIdeas() {
  const all = ideas();
  if (!all.length && ideasPending()) { // still loading: placeholder groups, no filters, no empty state
    $('#idea-summary').textContent = ''; $('#idea-filters').innerHTML = '';
    $('#idea-grid').innerHTML = `<p class="sr-only" role="status">Loading the Idea Bank…</p>${[3, 2, 1].map(n => `<div class="idea-group idea-loading" aria-hidden="true"><span class="sk sk-head"></span><div class="idea-list">${'<span class="sk sk-tile"></span>'.repeat(n)}</div></div>`).join('')}`;
    return;
  }
  if (!all.length && ideasState === 'failed') {
    $('#idea-summary').textContent = ''; $('#idea-filters').innerHTML = '';
    $('#idea-grid').innerHTML = emptyState('The Idea Bank didn’t load.', 'Check your connection and try again in a minute.', '<button class="button" type="button" data-ideas-retry>Try again</button>', ICON.bulb);
    return;
  }
  // Release 2 (Dec 9, 2026): cards show their production stage past Idea, and "In production" lists the shared ideas at
  // Casting, Filming or Editing, by stage. Private projects never come into it (ideas() is the shared ideas only).
  const inProd = i => ['casting', 'filming', 'editing'].includes(stageKey(i.stage));
  const count = id => id === 'all' ? all.length : id === 'production' ? all.filter(inProd).length : all.filter(i => i.series === id).length;
  const people = new Set(all.flatMap(i => credits(i.credit)));
  $('#idea-summary').textContent = all.length ? `${all.length} ideas from ${people.size} specialists.` : '';
  if (ideaFilter !== 'all' && !count(ideaFilter)) ideaFilter = 'all';
  const filters = [{id:'all',label:'All'}, ...(count('production') ? [{ id: 'production', label: 'In production' }] : []), ...SERIES.filter(s => count(s.id))];
  $('#idea-filters').innerHTML = all.length ? filters.map(f => `<button type="button" data-filter="${escapeHTML(f.id)}" aria-pressed="${ideaFilter === f.id}">${escapeHTML(f.label)} <span class="count">${count(f.id)}</span></button>`).join('') : '';
  const groups = ideaFilter === 'production' ? ['casting', 'filming', 'editing'].map(k => ({ s: { id: k, label: STAGES[k] }, list: all.filter(i => stageKey(i.stage) === k) })).filter(g => g.list.length)
    : (ideaFilter === 'all' ? SERIES : SERIES.filter(s => s.id === ideaFilter)).map(s => ({ s, list: all.filter(i => i.series === s.id) })).filter(g => g.list.length);
  const other = ideaFilter === 'all' ? all.filter(i => !seriesById(i.series)) : [];
  if (other.length) groups.push({ s: { id: 'other', label: 'More ideas' }, list: other });
  $('#idea-grid').innerHTML = groups.length
    ? groups.map(({s, list}) => `<section class="idea-group tint-${tintFor(list[0])}" aria-label="${escapeHTML(s.label)}"><h2><span class="dot" aria-hidden="true"></span>${escapeHTML(s.label)}<span class="count">${list.length}</span></h2>${s.description ? `<p class="quiet">${escapeHTML(s.description)}</p>` : ''}<div class="idea-list">${list.map(ideaCard).join('')}</div></section>`).join('')
    : emptyState('The Idea Bank is open.','Add an idea and it shows up here right away for the Squad to build on.','<button class="button" type="button" data-action="idea-new">Add an idea</button>', ICON.bulb);
}

// My ideas (and the dashboard card): ideas credited to you or led by you, by stage.
const STAGE_ORDER = ['idea','casting','filming','editing','published'];
const myNames = () => [myName(), myClaim(), isCoord() ? storageGet(UPLOAD_NAME_KEY) : ''].filter(Boolean);
const isMe = n => myNames().some(x => sameName(n, x)); // full name, or the Squad name you claimed ("Kristin")
const isMine = i => isPrivateIdea(i) ? ['owner', 'collaborator'].includes(i.role) : credits(i.credit).some(isMe) || leadsOf(i).some(isMe);

function productionItems() {
  const fromProjects = content.activeCollaborations.filter(p => ['idea','filming','editing'].includes(p.status))
    .map(p => ({title:p.title, stage:p.status, who:credits(p.participatingSpecialists), whoLabel:'Team', date:p.submissionDeadline, url:p.discussionUrl}));
  const fromIdeas = ideas().filter(i => ['filming','editing'].includes(i.stage))
    .map(i => ({title:i.title, stage:i.stage, who:i.lead ? leadsOf(i).map(personLabel) : [], whoLabel:'Lead', date:i.dueDate, id:i.id}));
  return [...fromProjects, ...fromIdeas];
}
function laneItem(x) {
  return `<article class="lane-item"><strong>${escapeHTML(x.title)}</strong>${x.who.length ? `<span>${x.whoLabel}: ${escapeHTML(x.who.join(', '))}</span>` : '<span class="quiet">Lead to be confirmed</span>'}${dateValid(x.date) ? `<time datetime="${x.date}">Due ${dateLabel(x.date)}</time>` : ''}${x.id ? `<button class="text-button" data-action="idea" data-id="${escapeHTML(x.id)}">Details</button>` : externalLink(x.url,'Discussion','text-button')}</article>`;
}
function renderProduction() {
  const items = productionItems();
  const lanes = [['idea','Planning'],['filming','Filming'],['editing','Editing']];
  const section = $('#production'); if (section) section.hidden = !items.length;
  $('#production-board').innerHTML = items.length
    ? `<div class="board">${lanes.map(([key,label]) => { const list = items.filter(x => x.stage === key); return `<section class="lane" aria-label="${label}"><h3>${label} <span>${list.length}</span></h3>${list.length ? list.map(laneItem).join('') : '<p class="lane-empty">Nothing here yet.</p>'}</section>`; }).join('')}</div>`
    : emptyState('Nothing in production yet.','Pick an idea from the Idea Bank and raise your hand to lead it. It will show up here as it moves from planning to filming to editing.',`<a class="button secondary" href="${IDEAS_URL}" data-tool-page="ideas.html" data-label="Idea Bank">Find an idea to lead</a>`);
}

function poster(p,label) {
  const src = imageUrl(p.thumbnail);
  const url = isPublished(p) ? publicUrl(p.publishedReelUrl) : '';
  const inner = `${src ? `<img src="${escapeHTML(src)}" alt="" loading="lazy">` : ''}${url || !src ? `<span class="play">${ICON.play}</span>` : ''}<span class="chip">${escapeHTML(label)}</span>`;
  return url ? `<a class="poster" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML('Watch '+p.title+' on Instagram')}">${inner}</a>` : `<div class="poster">${inner}</div>`;
}
// A finished call keeps its media sent in (Dec 11, 2026): signed in, its Made by the Squad card has one compact link to
// the same media dialog, with the count from the signed-in answer. Nothing shows signed out or for projects with no media.
const madeMedia = p => { const n = memberVideos() ? callVideos(p).count : 0;
  return n ? `<p class="quiet"><button type="button" class="text-button" data-action="cast-videos" data-project="${escapeHTML(p.id)}">View submissions (${n})</button></p>` : ''; };
/* Made by the Squad (Dec 23, 2026): Reels coordinators add in Coordinator tools (the program sheet's Made by the Squad
   tab, read with ?action=made) join the Reels built into content.js, after them. A post already shown (same Instagram
   post ID) isn't shown twice. Anyone sees them; nothing else changes. */
let madeState = 'idle';
const postId = u => (String(u || '').match(/instagram\.com\/(?:[\w.]+\/)?(?:reels?|p)\/([\w-]+)/) || [])[1] || '';
function applyMade(reels) {
  [content.completedCollaborations, allProjects].forEach(list => { for (let i = list.length - 1; i >= 0; i--) if (list[i].live) list.splice(i, 1); });
  const seen = new Set(allProjects.map(p => postId(p.publishedReelUrl)).filter(Boolean));
  (Array.isArray(reels) ? reels : []).forEach(r => {
    const url = String(r && r.url || ''), key = postId(url);
    if (!r || !r.id || !String(r.title || '').trim() || !REEL_LINK.test(url) || !key || seen.has(key)) return;
    seen.add(key);
    const p = { id: 'made-' + r.id, title: String(r.title), status: 'published', description: String(r.description || ''), thumbnail: imageUrl(r.cover) ? r.cover : '',
      publishedReelUrl: url, participatingSpecialists: (Array.isArray(r.featuring) ? r.featuring : []).map(String), live: true };
    content.completedCollaborations.push(p); allProjects.push(p);
  });
}
async function loadMade() {
  if (madeState === 'loading' || !UPLOAD_ON() || typeof fetch !== 'function') return; madeState = 'loading';
  try { const d = await (await fetch(`${publicUrl(content.uploadEndpoint)}?action=made`)).json(); if (d && d.ok) { applyMade(d.reels); madeState = 'done'; } else madeState = 'failed'; }
  catch { madeState = 'failed'; }
  if (madeState === 'done') { if (has('#project-gallery')) renderGallery(); if (has('#hero-reels')) renderHero(); }
}
function renderGallery() {
  const gallery = content.completedCollaborations;
  $('#project-gallery').innerHTML = gallery.length ? gallery.map((p,i) => {
    const linked = ideas().find(x => x.id === p.ideaId);
    const tint = linked ? tintFor(linked) : TINTS[i % TINTS.length];
    const label = isPublished(p) ? 'Published' : (p.status && p.status !== 'published' ? STAGES[stageKey(p.status)] : 'Details coming');
    const who = credits(p.participatingSpecialists);
    return `<article class="project-card tint-${tint}">${poster(p,label)}<h3>${escapeHTML(p.title)}</h3><p>${escapeHTML(p.description || 'Project description to come.')}</p><p class="quiet">${who.length ? 'Featuring '+escapeHTML(who.join(', ')) : 'Contributor credits to come.'}</p>${madeMedia(p)}<div class="button-row">${isPublished(p) ? externalLink(p.publishedReelUrl,'Watch')+`<button class="button secondary" data-action="reel-share" data-project="${escapeHTML(p.id)}">Share with caption</button>` : ''}${linked ? `<button class="text-button" data-action="idea" data-id="${escapeHTML(linked.id)}">See the format</button>` : ''}</div></article>`;
  }).join('') : emptyState('Squad projects will appear here.','Finished collaborations show up once their details are ready.');
}

const REGIONS = ['East','Central','West'];
const regionBadge = r => REGIONS.includes(r) ? `<span class="region region-${r.toLowerCase()}">${r}</span>` : '';
/* Meet the Squad credits (Dec 7, 2026) follow the public credit standard: signed out, first name and last initial
   ("Aly G."); signed in, the full name. The live claim and bio lists still carry full names: see README, Meet the Squad. */
const publicName = n => { const w = String(n || '').trim().split(/\s+/).filter(Boolean); return w.length > 1 ? `${w[0]} ${w.at(-1).charAt(0).toUpperCase()}.` : w.join(''); };
const squadName = p => LOCKED() ? publicName(shownName(p)) : shownName(p);
/* One name and one face per person (Dec 27, 2026). Older records keep the name they were saved with ("Taylor V.",
   "Kristin"); the page shows them by the person's full name, never changing a record. "First L." becomes a full name
   only when exactly one known person fits: same first name and the same start of the last name. A first name alone
   becomes the full name of the person who claimed it in Meet the Squad, and nothing else ("Aly" isn't "Aly J."). Known
   people: the yearbook portraits (Photo Bucket, Meet the Squad), Meet the Squad claims and bios. Signed out, names stay
   "First L." (the public credit standard). Publication credits ("Featuring …") stay as the caption gives them. The face
   is the person's yearbook portrait, unless Meet the Squad has a photo for them. */
const nameKey = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z\s]/g, '').replace(/\s+/g, ' ').trim();
let faceIndex = new Map(), facesState = 'idle';
const yearbookFaces = () => ((photoLive && photoLive.photos) || []).filter(p => p && p.portrait && p.by && PHOTO_ID.test(String(p.id)));
function knownPeople() {
  const names = [...yearbookFaces().map(p => p.by), ...squadClaims.map(c => c.name), ...(liveBios || []).map(b => b.name),
    ...(content.featuredSpecialists || []).map(p => typeof p === 'string' ? p : p && p.name), content.leader && content.leader.name];
  const seen = new Map(); names.forEach(n => { const k = nameKey(n); if (k.includes(' ') && !seen.has(k)) seen.set(k, String(n).trim()); });
  return [...seen.values()];
}
function fullName(n) {
  const raw = String(n || '').trim(), w = raw.split(/\s+/).filter(Boolean); if (!w.length) return raw;
  const last = w.length > 1 ? w[w.length - 1] : '', short = !last || /\.$/.test(last) || nameKey(last).length < 2;
  if (!short) return raw; // already a full name
  if (!last) { const c = squadClaims.find(x => x && sameName(x.claimed, raw) && /\s/.test(String(x.name || '').trim())); return c ? String(c.name) : raw; } // a first name alone: only the person who claimed it (nicknames make first names unsafe to match)
  const first = nameKey(w[0]), start = nameKey(last);
  const fits = knownPeople().filter(f => { const k = nameKey(f).split(' '); return k[0] === first && k.length > 1 && (!start || k[k.length - 1].startsWith(start)); });
  return fits.length === 1 ? fits[0] : raw;
}
const personLabel = n => { const f = fullName(n); return LOCKED() ? publicName(f) : f; };
const portraitId = (n, own = '') => { // own: a Squad card's portrait (content.js), when it names an approved one
  const set = id => PHOTO_ID.test(String(id || '')) && yearbookFaces().some(p => p.id === id) ? id : '';
  return set(own) || faceIndex.get(nameKey(fullName(n))) || set((content.portraitMatches || {})[publicName(fullName(n))]) || '';
};
async function loadFaces() {
  if (facesState !== 'idle' || !UPLOAD_ON() || typeof fetch !== 'function') return;
  facesState = 'loading';
  if (!photoLive && !has('#photo-grid')) { // the Photo Bucket page loads the same list itself
    try { const key = LOCKED() ? '' : mentorKey(), d = await (await fetch(`${publicUrl(content.uploadEndpoint)}?action=photo-library${key ? '&key=' + encodeURIComponent(key) : ''}`)).json();
      if (d && d.ok && Array.isArray(d.photos) && !photoLive) photoLive = d; } catch {}
  }
  facesState = photoLive ? 'done' : (has('#photo-grid') ? 'idle' : 'failed');
  if (photoLive) refreshFaces();
}
function refreshFaces() {
  faceIndex = new Map(); yearbookFaces().forEach(p => { const k = nameKey(p.by); if (k && !faceIndex.has(k)) faceIndex.set(k, p.id); });
  if (has('#activity-list')) renderActivity();
  if (has('#squad-grid')) renderSquad();
  if (has('#broll-grid') && typeof renderBroll === 'function') renderBroll();
}
let faceWant = new Set(), faceAsk = null;
// The yearbook portrait first; until it arrives (or when there's none), the Meet the Squad photo, else the initials or icon.
function faceHTML(name, cls, fallback, photo = '', own = '') {
  if (facesState === 'idle') loadFaces();
  const id = portraitId(name, own), src = id && photoThumbs.get(id), before = photo ? `<img src="${escapeHTML(photo)}" alt="" loading="lazy">` : escapeHTML(fallback);
  if (src) return `<span class="${cls} face" aria-hidden="true"><img src="${escapeHTML(src)}" alt=""></span>`;
  if (!id) return `<span class="${cls}${photo ? ' face' : ''}" aria-hidden="true">${before}</span>`;
  faceWant.add(id); faceAsk = faceAsk || Promise.resolve().then(() => { const ids = [...faceWant]; faceWant = new Set(); faceAsk = null; return loadPhotoThumbs(ids); });
  return `<span class="${cls} face loading" data-photo-thumb="${escapeHTML(id)}" aria-hidden="true">${before}</span>`;
}
function renderSquad() {
  const featured = (content.featuredSpecialists || []).map(p => typeof p === 'string' ? {name:p} : p).filter(p => p && p.name);
  const leader = content.leader && content.leader.name ? [{ ...content.leader, leader:true }] : [];
  const people = [...leader, ...featured.map(p => ({ ...p, bio: bioFor(p) })), // bios creators wrote themselves win over content.js
    ...(liveBios || []).filter(b => b.bio && !featured.some(p => ownsCard(p, b.name, b.claimed)) && !(content.leader && ownsCard(content.leader, b.name, b.claimed))).map(b => ({ name: b.name, bio: b.bio }))]
    .sort((x, y) => shownName(x).localeCompare(shownName(y), 'en', { sensitivity:'base' })); // alphabetical by first name
  const me = myName();
  $('#squad-grid').innerHTML = people.length ? people.map((p,i) => {
    const photo = imageUrl(p.photo); const role = p.leader ? p.title : [p.expertise, p.location].filter(Boolean).join(' · ');
    return `<article class="person tint-${TINTS[i % TINTS.length]}${p.leader ? ' person-lead' : ''}">${faceHTML(shownName(p), 'avatar', initials(p.name), photo, p.portrait)}
      <div class="person-head"><h3>${escapeHTML(squadName(p))}</h3>${regionBadge(p.region)}</div>${role ? `<p class="role">${escapeHTML(role)}</p>` : ''}
      <div class="person-more">${p.leader ? `<span class="chip">Leader spotlight</span>${p.aka ? `<p class="aka">${escapeHTML(p.aka)}</p>` : ''}` : ''}${p.bio ? `<p class="bio" id="bio-${i}">${escapeHTML(p.bio)}</p>` : ''}${p.leader && p.spotlight ? `<p class="bio">${escapeHTML(p.spotlight)}</p>` : ''}
      <div class="person-links">${externalLink(discoProfile(p),'Message on Disco','text-button')}${instagramLink(p.instagram)}${externalLink(p.link,'Profile','text-button')}${!p.leader && ownsCard(p, me, myClaim()) ? `<button type="button" class="text-button" data-action="profile">${p.bio ? 'Edit my bio' : 'Add my bio'}</button>` : ''}</div></div></article>`;
  }).join('') : emptyState('Specialist spotlights are coming soon.','');
  const more = document.getElementById?.('squad-toggle'); if (more) more.closest('.squad-more').hidden = people.length <= 6;
}
/* Meet the Squad for members (Release 2, Dec 9, 2026): the same directory, in the panel, for signed-in members (the
   section itself is part of the signed-out page). Same cards, same order and bios; full names, since you're signed in;
   Message on Disco and Edit my bio as on the page. The Yearbook stays its own chapter of the Squad Scrapbook. */
function openSquad() {
  if (has('#squad-grid')) renderSquad();
  const grid = has('#squad-grid') ? $('#squad-grid').innerHTML.replace(/ id="bio-\d+"/g, '') : '';
  title.textContent = 'Meet the Squad';
  body.innerHTML = `<p class="quiet">Get to know the Specialists behind the Reels: read their bios and say hi on Disco. For photos and memories, open the <a href="${escapeHTML(pageUrl('photos.html'))}" data-tool-page="photos.html" data-label="Photo Bucket">Yearbook in the Squad Scrapbook</a>.</p>
    ${grid ? `<div class="squad-grid squad-panel">${grid}</div>` : emptyState('Specialist spotlights are coming soon.', '')}`;
  showModal();
  if (liveBios === null && typeof loadBios === 'function') loadBios().then(() => { if (title.textContent === 'Meet the Squad' && has('#squad-grid')) { renderSquad(); const g = body.querySelector('.squad-grid'); if (g) g.innerHTML = $('#squad-grid').innerHTML.replace(/ id="bio-\d+"/g, ''); } });
}
// "Meet the whole Squad": the six previews open in place to everyone, with full bios, in the same order.
function setupSquadToggle() {
  const btn = document.getElementById?.('squad-toggle'), grid = document.getElementById?.('squad-grid'); if (!btn || !grid) return;
  btn.onclick = () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Show fewer' : 'Meet the whole Squad';
    grid.classList.toggle('is-preview', !open);
    if (!open) document.getElementById('squad')?.scrollIntoView?.({ block:'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
  };
}
const reduceMotion = () => !!(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

function nextOccurrence(weekday) {
  const d = new Date(today()+'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + ((weekday - d.getUTCDay() + 7) % 7));
  return d.toISOString().slice(0,10);
}
/* ---------- B-roll library (b-roll.html) ---------- */
let brollFilter = 'all'; let brollPerson = '';
/* Shot-first library (Dec 2026, Phase 1): every approved clip in one grid, sorted by the B-roll toolkit's six shot
   categories (BT_SHOTS: the same names teach what to film and help find it), with one search field and Specialist as a
   second filter (Browse by Specialist, folded away). A clip's shot comes from its title by content.brollShotRules; a
   title no rule places is "Not sorted yet": it stays under All and in search, and coordinators get a chip for it.
   Nothing is stored, nothing changes in Drive, and counts always come from the live list. */
let brollQuery = '', brollShown = 24, brollPeopleOpen = false; const BROLL_PAGE = 24;
const brollShots = () => BT_SHOTS.map(([id, label]) => ({ id, label }));
const brollShotLabel = id => (brollShots().find(s => s.id === id) || {}).label || 'Not sorted yet';
// Words the same way for titles, rules and searches: lower case, hyphens joined (close-up → closeup, side-eye → sideeye),
// simple endings dropped (folding → fold; rotate, rotating, rotation → rotat). Deterministic: no guessing, no outside lists.
const brollRaw = s => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/([a-z0-9])-(?=[a-z0-9])/g, '$1').split(/[^a-z0-9]+/).filter(Boolean);
const brollStem = w => { if (w.length > 4) w = w.replace(/(ations|ation|ings|ing|ions|ion|ers|er|ed|es|s)$/, ''); return w.length > 3 ? w.replace(/e$/, '') : w; };
const brollWords = s => brollRaw(s).map(brollStem);
const brollHas = (words, phrase) => { const p = brollWords(phrase); return p.length > 0 && words.some((_, i) => p.every((w, j) => words[i + j] === w)); };
function brollShot(x) {
  if (x && brollShots().some(s => s.id === x.shot)) return x.shot; // a preview still in content.js names its own
  const title = String((x && x.title) || ''), words = brollWords(title), subject = brollWords(title.split(/\s+[·–-]\s+/)[0]);
  const starts = p => { const q = brollWords(p); return q.length > 0 && q.every((w, i) => subject[i] === w); };
  const rule = (content.brollShotRules || []).find(r => r && ((r.subject || []).some(starts) || (r.words || []).some(p => brollHas(words, p))));
  return rule && brollShots().some(sh => sh.id === rule.shot) ? rule.shot : '';
}
const brollNotes = x => { const words = brollWords(x && x.title); return (content.brollNotes || []).filter(n => n && n.note && (n.words || []).some(p => brollHas(words, p))).map(n => n.note); };
// Search: each word typed matches the start of a word in the clip's title, shot or credit (four letters or more may sit
// inside one: fold finds unfolding), and two typed words may stand for one written together (car seat, carseat).
// The credit searched is the one this view shows, so a signed-out visitor never finds a full name.
function brollMatch(x, q) {
  const want = brollRaw(q); if (!want.length) return true;
  const raw = brollRaw(`${x.title} ${brollShotLabel(x.shot)} ${x.credit || ''}`), have = raw.map(brollStem).concat(raw.slice(1).map((w, i) => brollStem(raw[i] + w)));
  const hit = w => have.some(h => h.startsWith(w) || (w.length >= 4 && h.includes(w)));
  for (let i = 0; i < want.length; i++) {
    if (i + 1 < want.length && hit(brollStem(want[i] + want[i + 1]))) { i++; continue; }
    if (!hit(brollStem(want[i]))) return false;
  }
  return true;
}
const BROLL_ART = {aisles:'store',strollers:'stroller','car-seats':'carseat',nursery:'moon',feeding:'bottle',babywearing:'heart',registry:'checklist',squad:'people'};
const brollCats = () => content.brollCategories || [];
const brollLabel = id => (brollCats().find(c => c.id === id) || {}).label || (id === 'other' ? 'Other footage' : 'Clip');
const brollTint = id => TINTS[Math.max(0, brollShots().findIndex(c => c.id === id)) % TINTS.length]; // by shot category
function brollFolder() { return publicUrl(brollLive && brollLive.libraryUrl) || publicUrl(content.brollFolderUrl) || publicUrl(content.submissionFolderUrl); }
/* Folders and clips come live from the approved Drive folders (apps-script ?action=broll-library) for everyone.
   Signed out, the answer has previews only (no links); signed-in creators can watch right here, open in Drive and copy links.
   If Drive can't be reached for a signed-out visitor, the preview stills in content.js show instead. */
let brollLive = null, brollState = 'idle';
const memberBroll = () => !LOCKED() && !!brollLive && !brollLive.public; // links only ever come from the signed-in answer
/* Speed (Dec 1, 2026): this browser keeps the last list for an hour, so a repeat visit draws at once and the fresh list
   replaces it a moment later. Kept per view (signed in or out), never used across them; Refresh from Drive skips it.
   Drive's preview links in it are signed and short-lived: an expired one shows the category illustration until then. */
const BROLL_SAVED = 'totsquad-broll-v1', BROLL_SAVED_MS = 3600000;
function brollSaved(view) {
  try { const s = JSON.parse(storageGet(BROLL_SAVED) || 'null'); return s && s.view === view && Date.now() - s.at < BROLL_SAVED_MS && s.d && Array.isArray(s.d.folders) ? s.d : null; } catch { return null; }
}
async function loadBroll(force, fromDrive) { // fromDrive: Refresh from Drive or Try again, never the saved list
  if (!UPLOAD_ON() || typeof fetch !== 'function' || (brollState === 'loading' && !force)) return;
  const key = LOCKED() ? '' : mentorKey(), view = key ? 'member' : 'public', saved = !fromDrive && brollSaved(view);
  if (saved) { brollLive = saved; brollState = 'done'; } else brollState = 'loading';
  if (has('#broll-folders')) renderBroll();
  try {
    const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=broll-library${key ? '&key=' + encodeURIComponent(key) : ''}`); const d = await res.json();
    if (d && d.ok && Array.isArray(d.folders)) { brollLive = d; brollState = 'done'; storageSet(BROLL_SAVED, JSON.stringify({ view, at: Date.now(), d })); }
    else if (d && d.locked) { brollState = 'signin'; brollLive = null; try { localStorage.removeItem(BROLL_SAVED); } catch {} }
    else if (!saved) brollState = 'failed'; // a saved list stays on screen if Drive can't be reached just now
  } catch { if (!saved) brollState = 'failed'; }
  if (has('#broll-folders')) renderBroll();
}
const brollLiveFolders = () => ((brollLive && brollLive.folders) || []).filter(f => f && f.name).map(f => ({ name: f.name, url: f.url, count: f.count, clips: (f.clips || []).map(c => ({ ...c, credit: f.name, live: true })) }));
function clipCard(x) { // the credit shows on every card (Dec 2026)
  const thumb = imageUrl(x.thumbnail), member = x.live && memberBroll(), url = member ? publicUrl(x.url) : ''; // Drive links: only clips the signed-in creators' endpoint sent
  const watch = member && DRIVE_ID.test(String(x.id || '')) ? `<button class="button secondary" type="button" data-watch="${escapeHTML(x.id)}" data-watch-title="${escapeHTML(x.title)}" data-watch-url="${escapeHTML(url)}"${thumb ? ` data-watch-poster="${escapeHTML(thumb)}"` : ''}>Watch</button>` : '';
  return `<article class="clip-card tint-${brollTint(x.shot)}"><div class="clip-thumb" data-art="${escapeHTML(BROLL_ART[x.category] || 'phone')}">${thumb ? `<img src="${escapeHTML(thumb)}" alt="" loading="lazy"${x.live ? ' referrerpolicy="no-referrer"' : ''}>` : SVG(ART[BROLL_ART[x.category]] || ART.phone)}${x.length ? `<span class="clip-length">${escapeHTML(x.length)}</span>` : ''}</div>
    <h3>${escapeHTML(x.title)}</h3><p>${escapeHTML(brollShotLabel(x.shot))}${x.credit ? ' · shot by '+escapeHTML(x.credit) : ''}</p>${brollNotes(x).map(n => `<p class="clip-note">${escapeHTML(n)}</p>`).join('')}
    ${url ? `<div class="button-row">${watch || externalLink(url,'Open in Drive','button secondary')}<button class="text-button" type="button" data-copy="${escapeHTML(url)}" data-done="Clip link copied.">Copy link</button></div>` : ''}</article>`; // Watch, Open in Drive and Copy link: signed-in creators only
}
const brollFolders = () => (content.brollFolders || []).filter(f => f && f.name);
function personPhoto(name) { const p = [content.leader, ...(content.featuredSpecialists || [])].find(x => x && x.name === name); return p ? imageUrl(p.photo) : ''; }
function folderAvatar(name) { return faceHTML(name, 'folder-avatar', name.charAt(0), personPhoto(name)); }
const clipCount = n => n === 1 ? '1 clip' : `${n} clips`;
function folderTile(f, clips, label) {
  const mine = clips.filter(x => x.credit === f.name);
  const peek = mine.map(x => imageUrl(x.thumbnail)).filter(Boolean).slice(0,3);
  const note = label || clipCount(mine.length); // while loading, a folder never claims to be empty
  return folderButton(`data-broll-folder="${escapeHTML(f.name)}"`, f.name, peek, note);
}
// One folder tile for the B-roll library and a casting call's contributor folders (Dec 9, 2026), so both read the same.
function folderButton(attrs, name, peek, note, label = `${name}’s folder`, avatar = folderAvatar(name)) {
  return `<button type="button" class="folder-tile" ${attrs} aria-label="${escapeHTML(`Open ${label}, ${note}`)}">
    <span class="folder-back"><span class="folder-peek">${peek.map(src => `<img src="${escapeHTML(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('')}</span></span>
    <span class="folder-front">${avatar}<span><strong>${escapeHTML(name)}</strong><small>${escapeHTML(note)}</small></span></span></button>`;
}
function renderBroll() {
  const member = memberBroll(), live = UPLOAD_ON() && brollState === 'done', waiting = UPLOAD_ON() && !LOCKED() && !live; // signed out and Drive unreachable: the content.js previews
  const folders = live ? brollLiveFolders() : brollFolders();
  const allClips = (live ? folders.flatMap(f => f.clips) : (content.brollClips || []).filter(x => x && x.title).map(({ url, ...x }) => x)).map(x => ({ ...x, shot: brollShot(x) })); // no Drive links without a sign-in
  const open = folders.find(f => f.name === brollPerson); if (!open) brollPerson = '';
  const shots = brollShots(), coord = isCoord();
  if (!(brollFilter === 'all' || (brollFilter === 'unsorted' && coord) || shots.some(sh => sh.id === brollFilter))) brollFilter = 'all';
  const mine = open ? allClips.filter(x => x.credit === open.name) : allClips;
  const scope = mine.filter(x => brollMatch(x, brollQuery));
  const inShot = id => id === 'all' ? scope : scope.filter(x => id === 'unsorted' ? !x.shot : x.shot === id);
  const folder = member ? ((open && publicUrl(open.url)) || brollFolder()) : '';
  const tileNote = f => waiting || (LOCKED() && brollState === 'loading') ? (brollState === 'failed' ? 'Clips unavailable' : 'Loading clips…') : live ? '' : (allClips.some(x => x.credit === f.name) ? '' : 'Clips for members');
  if (has('#broll-add')) $('#broll-add').innerHTML = uploadButton('Add your clips','broll'); // anyone can add footage
  if (has('#broll-access')) $('#broll-access').innerHTML = LOCKED() ? `Anyone can add clips and preview the library. Watching clips and copying links is for Creators Club members: <a href="${escapeHTML(pageUrl('index.html'))}#mentor-signin">sign in</a>.`
    : `Tap Watch to play a clip right here. If a clip won’t play, open it in Drive or contact Sarah or Taylor.${isCoord() && member ? ' <button type="button" class="text-button" data-broll-refresh>Refresh from Drive</button>' : ''}`;
  if (has('#broll-summary')) $('#broll-summary').textContent = live ? (brollLive.total ? `${clipCount(brollLive.total)} in the library.` : '') : waiting ? '' : allClips.length ? `${clipCount(allClips.length)} to preview.` : '';
  const status = brollState === 'loading' ? `<p class="broll-status" role="status">Loading the latest clips from Drive…</p>`
    : brollState === 'failed' ? `<div class="broll-status broll-error" role="alert"><p>The library couldn’t load from Drive just now.</p><button type="button" class="button secondary" data-broll-retry>Try again</button></div>`
    : brollState === 'signin' ? `<div class="broll-status broll-error" role="alert"><p>Your sign-in has expired. <a href="${escapeHTML(pageUrl('index.html'))}#mentor-signin">Sign in again</a> to open clips.</p></div>` : '';
  const learn = id => `<button type="button" class="text-button" data-action="broll-shots" data-part="${escapeHTML(id)}">${escapeHTML(brollShotLabel(id))} in Shots we want</button>`;
  if (has('#broll-search') && $('#broll-search').closest) { const box = $('#broll-search').closest('.broll-search'); if (box) box.hidden = waiting || !allClips.length; }
  // Specialist, second: the chosen Specialist (their Drive folder for members), and the folder tiles, folded away.
  const people = folders.length ? `<details class="broll-people" id="broll-people"${brollPeopleOpen ? ' open' : ''}><summary>Browse by Specialist <span class="count">${folders.length}</span></summary><div class="folder-grid">${folders.map(f => folderTile(f, allClips, tileNote(f))).join('')}</div></details>` : '';
  if (has('#broll-folders')) $('#broll-folders').innerHTML = (open
    ? `<div class="folder-open"><button type="button" class="text-button folder-back-link" data-broll-folder="">← Everyone’s clips</button>
        <div class="folder-open-head">${folderAvatar(open.name)}<div><h2>${escapeHTML(open.name)}’s clips</h2><p>${waiting ? escapeHTML(tileNote(open)) : clipCount(mine.length)}</p></div>${member ? externalLink(open.url,'Open folder in Drive','button secondary') : ''}</div></div>` : '') + status
    + (folders.length ? people
      : live ? emptyState('No folders yet.', 'Approved clips show up here once a coordinator moves them into the B-Roll Library.', uploadButton('Add your clips','broll'), ICON.play)
      : waiting ? '' : emptyState('No folders yet.', 'When a specialist sends clips, their folder shows up here.', uploadButton('Add your clips','broll'), ICON.play));
  // Shot first: All, the toolkit's six (always, with live counts), and Not sorted yet for coordinators.
  if (has('#broll-filters')) $('#broll-filters').innerHTML = waiting || !allClips.length ? '' : [{ id:'all', label:'All' }, ...shots, ...(coord ? [{ id:'unsorted', label:'Not sorted yet' }] : [])]
    .map(f => `<button type="button" class="filter" data-broll="${escapeHTML(f.id)}" aria-pressed="${brollFilter === f.id}">${escapeHTML(f.label)} <span class="count">${inShot(f.id).length}</span></button>`).join('')
    + (shots.some(sh => sh.id === brollFilter) ? `<p class="broll-learn">What to film: ${learn(brollFilter)}</p>` : '');
  const shown = inShot(brollFilter), q = brollQuery, kind = brollFilter === 'unsorted' ? 'unsorted' : brollShotLabel(brollFilter);
  const showAll = n => `<button type="button" class="button" data-broll="all">Show all ${clipCount(n)}</button>`; // the All chip, from the empty grid
  const empty = q && !scope.length ? emptyState(`No clips match “${q}”.`, open ? `Nothing in ${open.name}’s clips. Try everyone’s, or fewer words.` : 'Try fewer words, or another way to say it.', `<button type="button" class="button secondary" data-broll-clear>Clear search</button>`, ICON.play)
    : q ? emptyState(`No ${kind} clips match “${q}”.`, `${clipCount(scope.length)} ${scope.length === 1 ? 'matches' : 'match'} in other categories.`, showAll(scope.length) + `<button type="button" class="text-button" data-broll-clear>Clear search</button>`, ICON.play) // matches elsewhere: say so
    : open && mine.length && brollFilter !== 'all' ? emptyState(`No ${kind} clips from ${open.name} yet.`, `${open.name} has ${clipCount(mine.length)} in other categories.`, showAll(mine.length) + (brollFilter === 'unsorted' ? '' : learn(brollFilter)), ICON.play)
    : open && !mine.length ? emptyState('No approved clips here yet.', live ? `Approved clips in ${open.name}’s Drive folder show up here within a few minutes.` : `Creators Club members can open ${open.name}’s clips after signing in.`, member ? externalLink(folder,'Open folder in Drive') : uploadButton('Add your clips','broll'), ICON.play)
    : brollFilter === 'bt-c6' ? emptyState('No Behind the screen clips yet.', 'Virtual Specialists, this one is yours: desk setups, registry planning on screen and home-office moments show the virtual side of Baby Concierge.', uploadButton('Add your clips','broll') + learn('bt-c6'), ICON.play)
    : brollFilter === 'unsorted' ? emptyState('Every clip has a shot category.', 'A clip whose name doesn’t say what happens shows up here. Rename it in Drive (Subject - What Happens) to sort it.', '', ICON.play)
    : brollFilter !== 'all' ? emptyState(`No ${brollShotLabel(brollFilter)} clips yet.`, 'See what to film, then add yours.', uploadButton('Add your clips','broll') + learn(brollFilter), ICON.play)
    : live ? emptyState('No approved clips yet.', 'Approved clips show up here once a coordinator moves them into the B-Roll Library.', uploadButton('Add your clips','broll'), ICON.play) : '';
  if (has('#broll-grid')) $('#broll-grid').innerHTML = waiting ? '' : shown.length
    ? shown.slice(0, brollShown).map(x => clipCard(x)).join('') + (shown.length > brollShown ? `<div class="photo-more broll-more"><button type="button" class="button secondary" data-broll-more>Show more clips <span class="count">${shown.length - brollShown} more</span></button></div>` : '') // a page at a time; previews load lazily and nothing plays until Watch
    : empty;
  // The toolkit cards (Dec 2026): their icons, and a link from another page to #most-wanted or #broll-rules opens that resource.
  if (has('#broll-toolkit') && document.querySelectorAll) document.querySelectorAll('#broll-toolkit [data-tool-icon]').forEach(el => { if (!el.firstChild) el.innerHTML = TOOL_LINE[el.dataset.toolIcon] || ''; });
  if (!renderBroll.jumped && /^#(most-wanted|broll-rules)$/.test(location.hash) && has('#broll-toolkit')) { renderBroll.jumped = true; setTimeout(brollKitFromHash, 0); }
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('input', e => { if (e.target && e.target.id === 'broll-search') { clearTimeout(renderBroll.t); renderBroll.t = setTimeout(() => { brollQuery = e.target.value.trim().slice(0, 60); brollShown = BROLL_PAGE; renderBroll(); }, 150); } });
  document.addEventListener('toggle', e => { if (e.target && e.target.id === 'broll-people') brollPeopleOpen = e.target.open; }, true);
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('error', e => {
  const img = e.target; if (!img || img.tagName !== 'IMG' || !img.closest) return;
  const thumb = img.closest('.clip-thumb'); if (thumb) { img.remove(); if (!thumb.querySelector('svg')) thumb.insertAdjacentHTML('afterbegin', SVG(ART[thumb.dataset.art] || ART.phone)); return; }
  if (img.closest('.folder-peek')) img.remove();
}, true); // a Drive thumbnail that doesn't load (no access, or expired) shows the category illustration instead
function toast(msg) { const t = document.getElementById ? document.getElementById('toast') : null; if (!t || !msg) return; t.textContent = msg; t.hidden = false; clearTimeout(toast.timer); toast.timer = setTimeout(() => { t.hidden = true; }, 2600); }

/* ---------- Photo Bucket (photos.html) ----------
   A community archive first, a creative resource second. Approved photos from the Squad's Drive (apps-script/photos.gs).
   For the whole Squad (Taylor's decision, Nov 30, 2026): anyone can browse and add photos with no sign-in; signed out,
   names show as "First L.". New photos stay hidden until a coordinator approves them. The page never gets a Drive
   link or file ID, only our own photo IDs; previews (photo-thumbs) and the larger view (photo-full) come as image data.
   Coordinators also get a link to the original in Drive (Drive still checks their access). Gallery approval and usage
   are separate: every photo says what it may be used for. */
const PHOTO_CATS = [
  { id:'meet-the-squad', label:'Meet the Squad' }, { id:'welcome-hours', label:'Welcome Hours' },
  { id:'scavenger-hunts', label:'Scavenger Hunts' }, { id:'squad-cup', label:'Squad Cup' }, { id:'behind-the-scenes', label:'Behind the Scenes' }
];
// Archive photos with no confirmed category yet (Dec 1, 2026): they show under All, with no filter of their own.
const PHOTO_UNCAT = { id:'uncategorized', label:'Uncategorized' };
const PHOTO_PAGE = 24, PHOTO_BATCH = 12, PHOTO_ID = /^(sc|pb|dr)-[a-f0-9]{12}$/; // dr: found in Drive (the Specialist portraits)
const PHOTO_USAGE = {
  'community-archive': 'Community archive only. Not cleared for Reels, posts, marketing or the website.',
  'creators-content': 'Cleared for Creators Club content (Reels and posts). Not for marketing or the website.',
  'marketing': 'Cleared for Creators Club content, marketing and the website.'
};
const photoLabel = id => ([...PHOTO_CATS, PHOTO_UNCAT].find(c => c.id === id) || {}).label || 'Photo';
/* The Squad Scrapbook: the Photo Bucket opens as a book. SB_BOOK is its table of contents, in order, and a chapter's
   number is its place in it: Chapter 1 Meet the Squad (the yearbook, the default), Chapter 2 ABC Kids Expo 2026
   (content.abcExpo), Chapter 3 The Squad Cup, Chapter 4 Little Everyday Joys (content.everydayJoys), Chapter 5 Memory
   Lane (content.memoryLane), Chapter 6 The Huddle (content.huddle), and All photos as
   the archive behind them. Chapters are views of the same approved records: categories stay what uploads and review
   use. Every approved photo belongs to exactly one chapter: a chapter's curated IDs (claims) come first, then the
   category rules; anything else waits in All photos, flagged for coordinators. A new chapter is one more entry here
   (and its content): the tabs, numbering, links, counts, landing strip labels and integrity tests all follow.
   Links: photos.html#<chapter> or #<section>; #chapter-<n> follows the numbering; old category links still land:
   #scavenger-hunts, #welcome-hours and #behind-the-scenes open their place in the Squad Cup. */
const abcIds = () => { const a = content.abcExpo || {}; return [...(a.sections || []).flatMap(s => (s.photos || []).flat()), ...(a.held || [])]; };
// Memory Lane's three sections (the book's links need them before the chapter's own code below).
const ML_SECTIONS = [['ml-timeline', 'The Timeline'], ['ml-headlines', 'The Squad in the Headlines'], ['ml-achievements', 'Achievements & Milestones']];
const SB_BOOK = [
  { id:'meet-the-squad', label:'Meet the Squad', photos: all => squadPhotos(all) },
  { id:'abc-2026', label:'ABC Kids Expo 2026', claims: abcIds, photos: all => abcPhotos(all), render: all => abcChapter(all), links: ['abc-kids-expo'],
    sections: () => [...((content.abcExpo || {}).sections || []).map(s => [s.id, s.title]), ['abc-more', 'More from the show']] },
  { id:'squad-cup', label:'The Squad Cup', photos: (all, anyTeam) => cupPhotos(all, anyTeam), render: all => content.squadCup ? cupChapter(all) : null,
    sections: () => [['competition', 'Meet the competition'], ['cup-diaries', 'Diaries', 'The Squad Cup Diaries'], ['scavenger-hunt', 'The Scavenger Hunt', 'The Scavenger Hunt'],
      ['memory-strip', 'Memory strip'], ['moments', 'Moments'], ['more-squad-cup', 'More photos'], ['more-welcome-hours', 'Welcome Hours', 'Welcome Hours'], ['more-behind-the-scenes', 'Behind the scenes']],
    legacy: { 'scavenger-hunts': 'scavenger-hunt', 'welcome-hours': 'more-welcome-hours', 'behind-the-scenes': 'more-behind-the-scenes' } },
  { id:'everyday-joys', label:'Little Everyday Joys', claims: () => joysIds(), photos: all => joysPhotos(all), render: all => joysChapter(all),
    sections: () => ((content.everydayJoys || {}).sections || []).map(s => [s.id, s.title]) },
  // Editorial only (Dec 4, 2026): The Tot Squad Times, with no photos of its own, so its tab shows no count.
  { id:'memory-lane', label:'Memory Lane', editorial: true, always: true, photos: () => [], render: () => mlChapter(),
    sections: () => { const m = content.memoryLane || {}; return [...ML_SECTIONS, ...(m.eras || []).map(e => [e.id, e.title]), ...(m.babyquip ? [[m.babyquip.id, m.babyquip.headline]] : []), ['ml-press-archive', 'The press archive']]; },
    legacy: { 'ml-before': 'ml-timeline' } },
  // Chapter 6 (Dec 4, 2026): the Squad's own stories, from the Huddle (content.huddle). Every old Memory Lane link to
  // them still opens here.
  { id:'the-huddle', label:'The Huddle', always: true, claims: () => mlIds(), photos: all => mlPhotos(all), render: all => hudChapter(all),
    sections: () => { const h = content.huddle || {}; return [['ml-huddle-diaries', h.title || 'The Huddle'], ...(h.sections || []).map(s => [s.id, s.title]), ...(h.closing ? [[h.closing.id, h.closing.headline]] : [])]; } }
];
const SB_TABS = SB_BOOK; // every chapter has a tab, numbered in this order
const sbChapter = id => SB_BOOK.find(c => c.id === id) || null;
const sbNum = id => SB_TABS.findIndex(c => c.id === id) + 1;
const sbClaimed = except => new Set(SB_BOOK.filter(c => c.claims && c.id !== except).flatMap(c => c.claims())); // curated elsewhere: never a category's
const SB_ROUTES = (() => { // link → [chapter, section]
  const r = { all: ['all', ''] };
  SB_BOOK.forEach(c => {
    r[c.id] = [c.id, '']; r['chapter-' + sbNum(c.id)] = [c.id, '']; (c.links || []).forEach(l => { r[l] = [c.id, '']; });
    (c.sections ? c.sections() : []).forEach(([s]) => { r[s] = [c.id, s]; }); Object.entries(c.legacy || {}).forEach(([l, s]) => { r[l] = [c.id, s]; });
  });
  return r;
})();
// The landing strip's label for a link: the section's own tag when it has one ("The Scavenger Hunt"), else its chapter's name.
const sbLabel = route => { const r = SB_ROUTES[route]; if (!r || r[0] === 'all') return 'Photo Bucket'; const c = sbChapter(r[0]);
  const sec = r[1] && (c.sections ? c.sections() : []).find(([s]) => s === r[1]); return (sec && sec[2]) || c.label; };
const sbRoute = h => { try { return SB_ROUTES[decodeURIComponent(String(h || '').replace(/^#/, ''))] || null; } catch { return null; } };
const photoLinked = typeof location !== 'undefined' ? sbRoute(location.hash) : null;
const photoLinkedCat = photoLinked ? photoLinked[0] : ''; // kept for the jump to a linked chapter
let photoSection = photoLinked ? photoLinked[1] : '';
let photoLive = null, photoState = 'idle', photoFilter = photoLinkedCat || 'meet-the-squad', photoQuery = '', photoShown = PHOTO_PAGE; // the book opens at Chapter 1
const photoThumbs = new Map(), photoAsked = new Set();
let photoFirst = null; // the first previews, asked for alongside the list
async function loadPhotos(force) {
  if (!UPLOAD_ON() || typeof fetch !== 'function' || (photoState === 'loading' && !force)) return;
  photoState = 'loading'; renderPhotos();
  try {
    const key = LOCKED() ? '' : mentorKey(), base = publicUrl(content.uploadEndpoint), k = key ? '&key=' + encodeURIComponent(key) : '';
    // The first previews are asked for at the same time as the list (the script knows the gallery's order), so the top
    // of the gallery doesn't wait for two trips in a row.
    if (!photoThumbs.size) photoFirst = fetch(`${base}?action=photo-thumbs&first=${PHOTO_BATCH}${k}`).then(r => r.json()).then(t => { const ids = Object.keys((t && t.thumbs) || {}); keepPhotoThumbs(t, ids); if (photoState === 'done') showPhotoThumbs(ids); }).catch(() => {});
    const d = await (await fetch(`${base}?action=photo-library${k}`)).json();
    if (d && d.ok && Array.isArray(d.photos)) { photoLive = d; photoState = 'done'; if (facesState !== 'loading') { facesState = 'done'; refreshFaces(); } } // faces and full names use the same list
    else photoState = d && d.locked ? 'signin' : d && (d.notSetUp || (d.ok && !d.photos)) ? 'soon' : 'failed'; // ok without photos: a backend from before the Photo Bucket
  } catch { photoState = 'failed'; }
  renderPhotos();
}
const photoList = () => { // one card per photo ID, in the script's order
  // A category this page doesn't know yet (added in the review sheet first) never hides an approved photo: it shows as
  // Uncategorized, so it stays in All photos and coordinators see it flagged there.
  const seen = new Set(), known = c => c === PHOTO_UNCAT.id || PHOTO_CATS.some(x => x.id === c);
  return ((photoLive && photoLive.photos) || []).filter(p => p && PHOTO_ID.test(String(p.id)) && !seen.has(p.id) && seen.add(p.id)).map(p => known(p.category) ? p : { ...p, category: PHOTO_UNCAT.id });
};
function photoMatches(p, q) {
  if (!q) return true;
  const hay = [p.caption, p.by, p.region, photoLabel(p.category)].join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}
function photoCard(p, i) {
  const src = photoThumbs.get(p.id);
  return `<button type="button" class="photo-card" data-photo="${escapeHTML(p.id)}" aria-label="${escapeHTML(`Open photo ${i + 1}${p.by ? ' shared by ' + p.by : ''}: ${p.caption || photoLabel(p.category)}`)}">
    <span class="photo-thumb${src ? '' : ' loading'}" data-photo-thumb="${escapeHTML(p.id)}">${src ? `<img src="${escapeHTML(src)}" alt="" loading="lazy">` : ''}</span>
    <span class="photo-meta"><span class="photo-cap">${escapeHTML(p.caption || photoLabel(p.category))}</span><span class="photo-by">${escapeHTML([p.by, photoLabel(p.category)].filter(Boolean).join(' · '))}</span></span></button>`;
}
function keepPhotoThumbs(d, want) {
  Object.entries((d && d.thumbs) || {}).forEach(([id, src]) => {
    if (!want.includes(id) || !/^data:image\/(jpeg|png|webp);base64,/.test(String(src))) return;
    if (!photoTurn(id)) return photoThumbs.set(id, src);
    photoTurning.add(id); turnSrc(src, photoTurn(id)).then(t => { photoTurning.delete(id); photoThumbs.set(id, t); showPhotoThumbs([id]); });
  });
}
/* Photos taken sideways (content.photoTurns: Photo ID → degrees clockwise) are turned for display only, as each
   preview or larger view arrives; the files in Drive and their details stay exactly as they are. */
const photoTurn = id => (+((content.photoTurns || {})[id]) || 0) % 360, photoTurning = new Set();
function turnSrc(src, deg) {
  return new Promise(done => {
    if (!deg || typeof Image !== 'function' || typeof document === 'undefined' || !document.createElement) return done(src);
    const img = new Image();
    img.onload = () => { try {
      const c = document.createElement('canvas'), side = deg % 180; c.width = side ? img.naturalHeight : img.naturalWidth; c.height = side ? img.naturalWidth : img.naturalHeight;
      const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(deg * Math.PI / 180); g.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      done(c.toDataURL('image/jpeg', .9)); } catch { done(src); } };
    img.onerror = () => done(src); img.src = src;
  });
}
// Previews for the cards on or near the screen, a dozen per request (about 0.4 MB), up to three requests at once.
// Each preview is fetched once per visit.
async function loadPhotoThumbs(ids) {
  if (photoFirst) await photoFirst; // don't ask twice for the previews already on their way
  const all = ids.filter(id => !photoThumbs.has(id) && !photoAsked.has(id)); if (!all.length) return;
  all.forEach(id => photoAsked.add(id));
  const batches = []; for (let i = 0; i < all.length; i += PHOTO_BATCH) batches.push(all.slice(i, i + PHOTO_BATCH));
  const next = async () => {
    const want = batches.shift(); if (!want) return;
    try {
      const key = LOCKED() ? '' : mentorKey();
      keepPhotoThumbs(await (await fetch(`${publicUrl(content.uploadEndpoint)}?action=photo-thumbs&ids=${want.map(encodeURIComponent).join(',')}${key ? '&key=' + encodeURIComponent(key) : ''}`)).json(), want);
    } catch {}
    showPhotoThumbs(want); return next();
  };
  await Promise.all([next(), next(), next()]);
}
function showPhotoThumbs(want) {
  want.filter(id => !photoTurning.has(id)).forEach(id => (document.querySelectorAll?.(`[data-photo-thumb="${CSS.escape(id)}"]`) || []).forEach(el => { el.classList.remove('loading'); const src = photoThumbs.get(id); if (src) el.innerHTML = `<img src="${escapeHTML(src)}" alt="">`; else el.classList.add('missing'); })); // every copy: the Inner Squad's faces show twice
}
let photoObserver = null;
function watchPhotoThumbs() {
  const cards = [...(document.querySelectorAll?.('[data-photo-thumb].loading') || [])];
  if (typeof IntersectionObserver !== 'function') { loadPhotoThumbs(cards.map(c => c.dataset.photoThumb)); return; }
  if (!photoObserver) photoObserver = new IntersectionObserver(entries => {
    const ids = entries.filter(e => e.isIntersecting).map(e => { photoObserver.unobserve(e.target); return e.target.dataset.photoThumb; });
    if (ids.length) loadPhotoThumbs(ids);
  }, { rootMargin: '400px 0px' });
  cards.forEach(c => photoObserver.observe(c));
}
function renderPhotos() {
  if (!has('#photo-grid')) return;
  const all = photoList(), live = photoState === 'done';
  if (has('#photo-add')) $('#photo-add').innerHTML = uploadButton('Add photos', 'photos');
  if (has('#photo-access')) $('#photo-access').innerHTML = `For the whole Squad: browse, and add your own. Tap a photo to see it larger and what it may be used for.${isCoord() && live ? ' <button type="button" class="text-button" data-photo-refresh>Refresh from Drive</button>' + photoRefreshNote() : ''}`;
  { const box = has('#photo-search') && $('#photo-search').closest ? $('#photo-search').closest('.photo-search') : null; if (box) box.hidden = !live || !all.length; } // no search box until there are photos
  const inCat = photoInView(all);
  const shown = inCat.filter(p => photoMatches(p, photoQuery)), yearbook = photoFilter === 'meet-the-squad' && shown.some(p => p.portrait)
  const book = sbChapter(photoFilter), chapter = !yearbook && !photoQuery && (shown.length > 0 || (book && book.always && all.length > 0)) && book && book.render ? book.render(all) : ''; // a chapter's own layout
  if (has('#photo-summary')) $('#photo-summary').textContent = live && all.length && (photoQuery || photoFilter === 'all') ? `${shown.length === all.length ? all.length : `${shown.length} of ${all.length}`}` : ''; // a chapter's tab already shows its count
  $('#photo-filters').innerHTML = live && all.length ? `<div class="sb-tabs" style="--sb-n:${SB_TABS.length}">${SB_TABS.map((c, i) => `<button type="button" class="sb-tab sb-ch${i + 1} sb-${c.id}" data-photo-cat="${c.id}" aria-pressed="${photoFilter === c.id}"><span class="sb-n">Chapter ${i + 1}</span><span class="sb-name">${escapeHTML(c.label)}</span>${c.editorial ? '' : `<span class="count">${c.photos(all, true).length}</span>`}</button>`).join('')}</div>
    <button type="button" class="text-button sb-all" data-photo-cat="all" aria-pressed="${photoFilter === 'all'}">All photos <span class="count">${all.length}</span></button>` : '';
  const add = uploadButton('Add photos', 'photos');
  $('#photo-grid').innerHTML = photoState === 'loading' || photoState === 'idle' ? Array.from({ length: 8 }, () => '<span class="photo-card skeleton" aria-hidden="true"><span class="photo-thumb loading"></span></span>').join('') + '<p class="sr-only" role="status">Loading photos…</p>'
    : photoState === 'soon' ? emptyState('The Photo Bucket opens soon.', 'You can already add photos. A coordinator reviews each one before it shows here.', add, ICON.spark)
    : photoState === 'failed' ? `<div class="broll-status broll-error" role="alert"><p>Photos couldn’t load from Drive just now.</p><button type="button" class="button secondary" data-photo-retry>Try again</button></div>`
    : photoState === 'signin' ? `<div class="broll-status broll-error" role="alert"><p>Your sign-in has expired. <a href="${escapeHTML(pageUrl('index.html'))}#mentor-signin">Sign in again</a> to see every photo.</p></div>`
    : !all.length ? emptyState('No photos yet.', 'Approved photos show up here. Be the first to add one.', add, ICON.spark)
    : chapter && book.always ? chapter
    : book && book.editorial ? emptyState(`${book.label} is all stories, no photos.`, 'To search photos, open All photos.', '<button type="button" class="button secondary" data-photo-cat="all">All photos</button>', ICON.spark)
    : !inCat.length ? emptyState(`No ${(book || {}).label || photoLabel(photoFilter)} photos yet.`, book && book.claims ? 'Photos show here once a coordinator approves them.' : 'Have one? Add it and pick this category.', add, ICON.spark)
    : !shown.length ? emptyState('No photos match that search.', 'Try a first name, a store moment or a team, like “Western”.', '<button type="button" class="button secondary" data-photo-clear>Clear search</button>', ICON.spark)
    : yearbook ? photoYearbook(shown) // every portrait at once (A–Z jumps need them all); previews still load as they come into view
    : chapter ? chapter
    : sbUnplacedNote(all) + shown.slice(0, photoShown).map(photoCard).join('');
  $('#photo-more').innerHTML = live && !yearbook && !chapter && shown.length > photoShown ? `<button type="button" class="button secondary" data-photo-more>Show more photos <span class="count">${shown.length - photoShown} more</span></button>` : '';
  if (live) watchPhotoThumbs();
  if (chapter && photoFilter === 'squad-cup') startCupStrip();
  if (chapter && photoFilter === 'the-huddle') (typeof setTimeout === 'function' ? setTimeout : f => f())(mlSharpen, 0);
  if (live && photoLinkedCat && !renderPhotos.jumped && has('#photo-gallery')) { renderPhotos.jumped = true; setTimeout(() => sbScrollTo(photoSection), 0); } // a linked chapter or section: straight to it
}
// The address names the open chapter, so it can be shared or bookmarked (no new history entry for each tab).
function sbRemember(id) { try { if (typeof history !== 'undefined' && history.replaceState) history.replaceState(null, '', '#' + id); } catch {} }
// To a section of the open chapter (or the top of the gallery). A section a team filter hides: the chapter's top.
function sbScrollTo(section, focus) {
  const el = (section && document.getElementById?.(section)) || document.getElementById?.('photo-gallery'); if (!el) return;
  el.scrollIntoView?.({ block: 'start', behavior: focus && !reduceMotion() ? 'smooth' : 'auto' });
  if (focus && el.focus) { if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } // keyboard and screen reader users arrive there too
}
// A chapter or section link while the page is open (the chapter's own "In this chapter" links, or one pasted in).
function sbFollow(hash, focus) {
  const r = sbRoute(hash); if (!r) return false;
  photoSection = r[1]; if (photoFilter !== r[0] || photoQuery) { photoFilter = r[0]; photoQuery = ''; if (has('#photo-search')) $('#photo-search').value = ''; photoShown = PHOTO_PAGE; renderPhotos(); }
  setTimeout(() => sbScrollTo(r[1], focus), 0); return true;
}
// The photos for the chosen filter. Meet the Squad is a yearbook: the Specialist portraits A to Z by name, then the
// candid snapshots in the script's order.
const photoName = p => String(p.by || p.caption || '');
function photoInView(all) {
  if (photoFilter === 'all') return all;
  const c = sbChapter(photoFilter); if (c) return c.photos(all); // a chapter, in reading order
  return all.filter(p => p.category === photoFilter);
}
function squadPhotos(all) { // Chapter 1: Meet the Squad photos (portraits A to Z, then snapshots), unless another chapter curated them
  const mine = sbClaimed('meet-the-squad'), list = all.filter(p => p.category === 'meet-the-squad' && !mine.has(p.id));
  return [...list.filter(p => p.portrait).sort((a, b) => photoName(a).localeCompare(photoName(b), 'en', { sensitivity: 'base' })), ...list.filter(p => !p.portrait)];
}
// The last Refresh from Drive, in a line: what the review sheet and Drive look like now (the reply admin-photos already sends).
let photoRefreshed = null;
function photoRefreshNote() {
  const d = photoRefreshed; if (!d) return '';
  if (!d.ok) return ` <span class="sb-refreshed" role="status">${escapeHTML(d.error || 'The refresh didn’t finish. Try again.')}</span>`;
  const n = (k, one, many) => Number(d[k]) > 0 ? `${d[k]} ${d[k] === 1 ? one : many}` : '';
  const said = [n('newFromDrive', 'new photo from Drive is waiting for review', 'new photos from Drive are waiting for review'),
    n('needsCategory', 'approved photo needs a category in the review sheet before it shows', 'approved photos need a category in the review sheet before they show'),
    n('notInDrive', 'row in the review sheet points to a file no longer in Drive', 'rows in the review sheet point to files no longer in Drive')].filter(Boolean);
  return ` <span class="sb-refreshed" role="status">Refreshed: ${Number(d.approved) || 0} approved.${said.length ? ' ' + said.map(x => x.charAt(0).toUpperCase() + x.slice(1) + '.').join(' ') : ''}</span>`;
}
// Approved photos no chapter takes (Uncategorized, say): they're in All photos, and coordinators see them flagged there.
function sbUnplaced(all) { const placed = new Set(SB_BOOK.flatMap(c => c.photos(all, true).map(p => p.id))); return all.filter(p => !placed.has(p.id)); }
// Coordinators, in All photos: photos picked for a chapter (content.js) that aren't in the approved list, so they don't show.
function sbMissingPicks(all) { const have = new Set(all.map(p => p.id)); return SB_BOOK.filter(c => c.claims).map(c => [c, [...new Set(c.claims())].filter(id => !have.has(id))]).filter(([, ids]) => ids.length); }
function sbUnplacedNote(all) {
  if (photoFilter !== 'all' || photoQuery || !isCoord()) return '';
  const picks = sbMissingPicks(all).map(([c, ids]) => `<p class="flow-note sb-unplaced">${ids.length} ${ids.length === 1 ? 'photo' : 'photos'} picked for ${escapeHTML(c.label)} ${ids.length === 1 ? 'isn’t' : 'aren’t'} showing: not approved yet, or no longer in the Photo Bucket.</p>`).join('');
  const n = sbUnplaced(all).length; if (!n) return picks;
  return picks + `<p class="flow-note sb-unplaced">${n} approved ${n === 1 ? 'photo isn’t' : 'photos aren’t'} in a scrapbook chapter yet, so ${n === 1 ? 'it shows' : 'they show'} only here. Give ${n === 1 ? 'it a category' : 'them categories'} in the review sheet, or add ${n === 1 ? 'it' : 'them'} to a chapter.</p>`;
}
// Meet the Squad, yearbook style: Polaroid portraits under A–Z dividers, a jump bar, and the candid snapshots after.
const ybLetter = p => { const c = photoName(p).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; };
function photoPolaroid(p) {
  const src = photoThumbs.get(p.id), name = photoName(p);
  return `<button type="button" class="polaroid" data-photo="${escapeHTML(p.id)}" aria-label="${escapeHTML('Open portrait of ' + name)}">
    <span class="photo-thumb pol-photo${src ? '' : ' loading'}" data-photo-thumb="${escapeHTML(p.id)}">${src ? `<img src="${escapeHTML(src)}" alt="" loading="lazy">` : ''}</span>
    <span class="pol-name">${escapeHTML(name)}</span></button>`;
}
function photoYearbook(shown) {
  const faces = shown.filter(p => p.portrait), snaps = shown.filter(p => !p.portrait), groups = new Map();
  faces.forEach(p => { const L = ybLetter(p); if (!groups.has(L)) groups.set(L, []); groups.get(L).push(p); });
  const az = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', ...(groups.has('#') ? ['#'] : [])];
  const jump = (to, label, text) => `<button type="button" data-yb-jump="${to}" aria-label="${escapeHTML(label)}">${escapeHTML(text)}</button>`;
  return `<div class="yearbook">
    <header class="yb-head"><h3 class="yb-title">Meet the Squad</h3>
      <svg class="yb-squiggle" viewBox="0 0 240 14" aria-hidden="true" focusable="false"><path d="M3 9c18-8 30 6 48-1s30-7 47 0 31 7 48-1 31-7 47 0 22 4 44-2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>
      <p class="yb-sub">The faces behind the Squad</p></header>
    ${innerSquadSection()}
    ${faces.length > 12 ? `<nav class="yb-az" aria-label="Jump to a letter">${az.map(L => groups.has(L) ? jump(L, `Names starting with ${L === '#' ? 'other characters' : L}`, L) : `<span aria-hidden="true">${L}</span>`).join('')}${snaps.length ? jump('snaps', 'Snapshots', 'Snapshots') : ''}</nav>` : ''}
    ${[...groups].map(([L, list]) => `<section class="yb-letter" aria-labelledby="yb-${L === '#' ? 'other' : L}"><h4 class="yb-mark" id="yb-${L === '#' ? 'other' : L}" tabindex="-1"><span class="yb-tab">${escapeHTML(L)}</span></h4><div class="yb-grid">${list.map(photoPolaroid).join('')}</div></section>`).join('')}
    ${snaps.length ? `<section class="yb-snaps" aria-labelledby="yb-snaps"><h4 class="yb-snaps-title" id="yb-snaps" tabindex="-1">Snapshots</h4><p>Candid moments the Squad shared.</p><div class="photo-grid yb-snapgrid">${snaps.map(photoCard).join('')}</div></section>` : ''}
  </div>`;
}
/* The Squad Scrapbook, Chapter 2: The Squad Cup (Dec 2, 2026). Picking the Squad Cup category opens a scrapbook of the
   competition instead of a plain grid: a still cover, the three team stickers, diary spreads with verified quotes,
   folded scavenger hunt clues, the moving memory strip and a few moments worth remembering, then any other Squad Cup
   photos as snapshots. The words and Photo IDs are content.squadCup; everything else (names, teams, dates, captions,
   previews, approval) comes from the Photo Bucket itself, so a photo that isn't approved never shows. A team sticker
   sets one filter (cupTeam) for the whole chapter, the larger view's Previous and Next included. A search, or a missing
   content.squadCup, falls back to the plain grid. */
let cupTeam = '';
const cupTeams = () => (content.squadCup && content.squadCup.teams) || [];
// A photo's team is its contributor's verified Squad Cup team, as content.squadCup records it beside the photo, never the
// channel it was posted in (the record's region). No recorded team: All Squads only.
const cupHuntClues = () => ((content.squadCup || {}).hunts || []).flatMap(h => h.clues || []);
const cupPairs = () => { const c = content.squadCup || {}; return [...(c.cover || []), ...cupHuntClues().flatMap(x => x.finds || []), ...(c.strip || [])]; }; // [Photo ID, team]
const cupTeamOf = p => { const c = content.squadCup || {}, id = p && p.id, d = (c.diaries || []).find(x => x.photos.includes(id)), s = cupPairs().find(x => x[0] === id); return (d ? d.team : s && s[1]) || ''; };
const cupNorm = s => String(s || '').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
// A quote shows only while its opening words are still in the photo's own caption (captions are stored up to 500 characters).
const cupQuoteOk = (quote, caption) => !!quote && cupNorm(caption).includes(cupNorm(quote).slice(0, 60));
function cupPhotos(all, anyTeam) { // the chapter's photos in reading order, each once: the larger view walks this list
  const c = content.squadCup || {}, byId = new Map(all.map(p => [p.id, p])), seen = new Set(), out = [];
  const add = (id, always) => { const p = byId.get(id); if (p && !seen.has(id) && (always || anyTeam || !cupTeam || cupTeamOf(p) === cupTeam)) { seen.add(id); out.push(p); } };
  (c.cover || []).forEach(([id]) => add(id, true)); // the cover stays put
  (c.diaries || []).forEach(d => { const lead = byId.get(d.photos[0]); if (lead && (anyTeam || !cupTeam || cupTeamOf(lead) === cupTeam)) d.photos.forEach(id => add(id, true)); });
  cupHuntClues().forEach(x => (x.finds || []).forEach(([id]) => add(id))); (c.strip || []).forEach(([id]) => add(id));
  cupMore(all).forEach(([, ps]) => ps.forEach(p => add(p.id))); // every other Squad Cup photo, new ones included
  return out;
}
/* Chapter 2's "More from the Squad Cup": the approved photos of its four categories that no section above shows (and
   that aren't Little Everyday Joys), grouped by category. New approved photos land here on their own. */
const CUP_CATS = [['welcome-hours', 'Welcome Hours'], ['scavenger-hunts', 'More from the scavenger hunts'], ['behind-the-scenes', 'Behind the scenes'], ['squad-cup', 'Squad Cup snapshots']];
const cupMoreId = cat => cat === 'squad-cup' ? 'more-snapshots' : 'more-' + cat; // never the same as the section's own id
function cupMore(all) {
  const c = content.squadCup || {}, mine = sbClaimed('squad-cup');
  const placed = new Set([...(c.cover || []).map(([id]) => id), ...(c.diaries || []).flatMap(d => d.photos), ...cupPairs().map(([id]) => id)]);
  return CUP_CATS.map(([cat, title]) => [title, all.filter(p => p.category === cat && !placed.has(p.id) && !mine.has(p.id)), cat]).filter(g => g[1].length);
}
/* Chapter 5, Memory Lane: the Squad before the Hub, from photos saved from Huddle (content.memoryLane). A shoebox of old
   photographs: a kraft-paper cover, a timeline down the page with a handwritten date tag for each stop, photos held by
   album corners and tape, a little faded until you look closer. A photo is dated only where its Huddle file name gave
   the day it was posted there; nothing else is dated, captioned or named. Approved photos only. */
const hudFlat = a => [].concat(...(a || []).map(x => Array.isArray(x) ? hudFlat(x) : [x]));
// The Huddle's photos, in page order: each story's piles (featured first, then the rest of that post), then its postcards.
// The photo viewer steps through them in this order, so a pile opens on its featured photo and continues with the rest.
const hudStoryIds = s => [...hudFlat(s.photos), ...(s.postcards || []).flatMap(c => hudFlat(c.photos))];
const mlIds = () => { const m = content.huddle || {}; return [...(m.sections || []).flatMap(hudStoryIds), ...(m.held || [])]; };
function mlPhotos(all) { const byId = new Map(all.map(p => [p.id, p])), seen = new Set(); return mlIds().map(id => byId.get(id)).filter(p => p && !seen.has(p.id) && seen.add(p.id)); }
const ML_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mlDay = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${ML_MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : ''; };
function mlWhen(dates) { // a stop's tag: its dated photos' months ("Mar 2026", "Oct – Nov 2026"); none dated: no tag
  const ms = [...new Set(dates.filter(Boolean).sort().map(d => d.slice(0, 7)))]; if (!ms.length) return '';
  const f = ym => `${ML_MONTHS[+ym.slice(5) - 1]} ${ym.slice(0, 4)}`, a = ms[0], b = ms[ms.length - 1];
  return a === b ? f(a) : a.slice(0, 4) === b.slice(0, 4) ? `${ML_MONTHS[+a.slice(5) - 1]} – ${f(b)}` : `${f(a)} – ${f(b)}`;
}
/* Memory Lane as The Tot Squad Times (Dec 4, 2026): one historical edition of a newspaper, in three sections. The
   Timeline tells what happened and when (the eras, the BabyQuip front page as a special edition, MotherFund's story
   in a sidebar); The Squad in the Headlines keeps the press as clippings, with the archive folded underneath;
   Achievements & Milestones celebrates what Tot Squad did along the way, each one pointing back to its record.
   Editorial only: text and links from content.memoryLane, never Photo Bucket records. */
const ML_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function mlDate(d, note) { // '2010-06-24' → 'Jun 24, 2010'; '2015-01' → 'Jan 2015'; anything else as written
  if (note) return note; const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(d || ''); if (!m) return d || '';
  return m[3] ? `${ML_MON[+m[2] - 1]} ${+m[3]}, ${m[1]}` : m[2] ? `${ML_MON[+m[2] - 1]} ${m[1]}` : m[1];
}
const mlSrc = s => `<li>${externalLink(s.url, s.outlet, 'ml-src-link')}<span> · ${escapeHTML(mlDate(s.date, s.dateNote))}</span></li>`;
const mlSources = list => list && list.length ? `<ul class="ml-srcs" aria-label="Sources">${list.map(mlSrc).join('')}</ul>` : '';
const mlChapterLink = ([to, text]) => `<a class="ml-hop" href="#${escapeHTML(to)}" data-sb-link="${escapeHTML(to)}">${escapeHTML(text)} <span aria-hidden="true">→</span></a>`;
const mlSecHead = (id, title, sub) => `<header class="ml-sec-head"><h4 class="ml-sec-title" id="${id}-title">${escapeHTML(title)}</h4>${sub ? `<p class="ml-sec-sub">${escapeHTML(sub)}</p>` : ''}</header>`;
function mlEra(e, i, aside) {
  return `<section class="ml-era ml-era-${i % 2 ? 'b' : 'a'}" id="${escapeHTML(e.id)}" aria-labelledby="${escapeHTML(e.id)}-title">
    <header class="ml-era-head"><p class="ml-era-years">${escapeHTML(e.years)}</p><h5 class="ml-era-title" id="${escapeHTML(e.id)}-title">${escapeHTML(e.title)}</h5></header>
    <div class="ml-era-cols">${(e.entries || []).map(x => `<article class="ml-entry${x.big ? ' is-big' : ''}"><p class="ml-dateline">${escapeHTML(x.when)}</p><p class="ml-entry-text">${escapeHTML(x.text)}</p>
      ${x.quote ? `<blockquote class="ml-pull"><p>“${escapeHTML(x.quote.text)}”</p><footer>${escapeHTML(x.quote.by)}</footer></blockquote>` : ''}${x.link ? mlChapterLink(x.link) : ''}${mlSources(x.src)}</article>`).join('')}</div>${aside || ''}</section>`;
}
function mlFrontPage(b) {
  if (!b) return '';
  return `<article class="ml-front" id="${escapeHTML(b.id)}" aria-labelledby="${escapeHTML(b.id)}-title">
    <p class="ml-front-mast">${escapeHTML(b.kicker)}</p>
    <h5 class="ml-front-head" id="${escapeHTML(b.id)}-title">${escapeHTML(b.headline)}</h5><p class="ml-front-deck">${escapeHTML(b.deck)}</p>
    <div class="ml-front-cols"><div class="ml-front-body">${(b.body || []).map(t => `<p>${escapeHTML(t)}</p>`).join('')}</div>
      <div class="ml-front-side">${(b.quotes || []).map(q => `<blockquote class="ml-front-quote"><p>“${escapeHTML(q.text)}”</p><footer>${escapeHTML(q.by)} <span>(${escapeHTML(q.src)})</span></footer></blockquote>`).join('')}</div></div>
    <div class="ml-front-split"><div class="ml-split-col"><p class="ml-split-h">To BabyQuip</p><ul>${(b.moved || []).map(t => `<li>${escapeHTML(t)}</li>`).join('')}</ul></div>
      <span class="ml-split-arrow" aria-hidden="true">⇄</span>
      <div class="ml-split-col is-kept"><p class="ml-split-h">Still Tot Squad</p><ul>${(b.kept || []).map(t => `<li>${escapeHTML(t)}</li>`).join('')}</ul></div></div>
    ${mlSources(b.src)}</article>`;
}
function mlMotherFund(f) {
  if (!f) return '';
  return `<aside class="ml-mf" aria-labelledby="ml-motherfund-title"><h6 class="ml-mf-title" id="ml-motherfund-title">${escapeHTML(f.title)}</h6>
    <ol class="ml-mf-steps">${(f.steps || []).map(s => `<li><span class="ml-mf-when">${escapeHTML(s.when)}</span><p>${escapeHTML(s.text)}</p>${mlSources([s.src])}</li>`).join('')}</ol></aside>`;
}
const ML_GO = { clipping: 'Read the article', broadcast: 'Watch the segment', podcast: 'Listen to the interview', award: 'Read the announcement', milestone: 'Read the announcement' };
const ML_KIND = { clipping: 'Clipping', broadcast: 'On air', podcast: 'Podcast', award: 'Award', milestone: 'Milestone' };
function mlHeadlines(list, archive) {
  const sorted = [...(archive || [])].sort((a, b) => (b.date ? 1 : 0) - (a.date ? 1 : 0) || String(a.date).localeCompare(String(b.date)));
  const clip = h => `<article class="ml-clip${h.lead ? ' is-lead' : ''}"><p class="ml-clip-mast">${escapeHTML(h.outlet)}</p>
      <p class="ml-clip-meta"><span class="ml-clip-kind">${escapeHTML(ML_KIND[h.kind] || 'Clipping')}</span> · ${escapeHTML(mlDate(h.date, h.dateNote))}</p>
      <h5 class="ml-clip-title">${escapeHTML(h.title)}</h5><p class="ml-clip-sum">${escapeHTML(h.summary)}</p><p class="ml-clip-why">${escapeHTML(h.why)}</p>
      <p class="ml-clip-go">${externalLink(h.url, ML_GO[h.kind] || 'Read the article', 'ml-src-link')}${h.link ? ` · ${mlChapterLink([h.link, 'The front page'])}` : ''}</p></article>`;
  const lead = (list || []).filter(h => h.lead), rest = (list || []).filter(h => !h.lead);
  return `${lead.length ? `<div class="ml-clips-lead">${lead.map(clip).join('')}</div>` : ''}<div class="ml-clips">${rest.map(clip).join('')}</div>
    ${sorted.length ? `<details class="ml-archive" id="ml-press-archive"><summary>The press archive <span class="count">${sorted.length} more</span></summary>
      <ol>${sorted.map(a => `<li><span class="ml-arch-date">${escapeHTML(mlDate(a.date, a.dateNote))}</span><span class="ml-arch-outlet">${escapeHTML(a.outlet)}</span>${externalLink(a.url, a.title, 'ml-src-link')}</li>`).join('')}</ol></details>` : ''}`;
}
// Every record an achievement can point to, by id: a timeline entry, a clipping, a MotherFund step or the front page.
function mlRecords(m) {
  const r = new Map();
  (m.eras || []).forEach(e => (e.entries || []).forEach(x => { if (x.id) r.set(x.id, { when: x.when, src: x.src || [], to: [e.id, 'In the timeline'] }); }));
  (m.headlines || []).forEach(h => { if (h.id) r.set(h.id, { when: mlDate(h.date), src: [{ outlet: h.outlet, date: h.date, dateNote: h.dateNote, url: h.url }], to: ['ml-headlines', 'In the headlines'] }); });
  const mfEra = ((m.eras || []).find(e => e.id === 'ml-2020') || {}).id || 'ml-timeline';
  ((m.motherfund || {}).steps || []).forEach(s => { if (s.id) r.set(s.id, { when: s.when, src: s.src ? [s.src] : [], to: [mfEra, 'In the timeline'] }); });
  if (m.babyquip) r.set(m.babyquip.id, { when: mlDate(m.babyquip.date), src: (m.babyquip.src || []).filter(x => /\d{4}-\d{2}-\d{2}/.test(x.date)).slice(0, 1), to: [m.babyquip.id, 'The front page'] });
  return r;
}
function mlAchievements(m) {
  const rec = mlRecords(m);
  return `<ol class="ml-achs">${(m.achievements || []).map(a => { const refs = [].concat(a.from).map(id => rec.get(id)).filter(Boolean); if (!refs.length) return '';
    return `<li class="ml-ach"><p class="ml-ach-kind">${escapeHTML(a.kind)}</p><h5 class="ml-ach-head">${escapeHTML(a.headline)}</h5><p class="ml-ach-date">${escapeHTML(refs.map(r => r.when).join(' · '))}</p>
      ${mlSources(refs.flatMap(r => r.src))}${mlChapterLink(refs[0].to)}</li>`; }).join('')}</ol>`;
}
function mlClosing(c, all) {
  if (!c) return '';
  const cards = SB_TABS.map(b => `<a class="ml-postcard sb-${escapeHTML(b.id)}" href="#${escapeHTML(b.id)}" data-sb-link="${escapeHTML(b.id)}"><span class="ml-postcard-n">Chapter ${sbNum(b.id)}</span><span class="ml-postcard-name">${escapeHTML(b.label)}</span><span class="ml-postcard-count">${b.editorial ? 'A special edition' : `${b.photos(all, true).length} photos`}</span></a>`).join('');
  return `<section class="ml-part ml-closing" id="${escapeHTML(c.id)}" aria-labelledby="${escapeHTML(c.id)}-title">
    <header class="ml-part-head"><p class="ml-part-n">The Story Continues</p><h4 class="ml-closing-head" id="${escapeHTML(c.id)}-title">${escapeHTML(c.headline)}</h4></header>
    <p class="ml-closing-copy">${escapeHTML(c.copy)}</p>
    <div class="ml-postcards">${cards}</div>
    <div class="ml-invite"><p>${escapeHTML(c.invite)}</p>${uploadButton('Add a memory', 'photos', '', 'button secondary')}</div></section>`;
}
/* A featured memory: one photo and the conversation around it, laid out like a printed page pasted into the book. The
   print sits in the middle with handwritten labels on what each half shows; each side of the debate keeps its own
   quotes (word for word) and retellings (no quote marks); the editorial caption runs underneath. The print loads the
   larger image once it's on the page, so it stays sharp at this size. */
function mlFeature(f, p) {
  if (!p) return '';
  const bubble = (n, side) => n.quote ? `<blockquote class="ml-bubble ml-bubble-${side}"><p>“${escapeHTML(n.quote)}”</p><footer>${escapeHTML(n.by)}</footer></blockquote>`
    : `<p class="ml-told">${escapeHTML(n.by)} ${escapeHTML(n.told)}</p>`;
  const team = (name, side, notes) => `<div class="ml-team ml-team-${side}"><h5 class="ml-team-h">${escapeHTML(name)}</h5>${(notes || []).map(n => bubble(n, side)).join('')}</div>`;
  const sticky = (n, cls) => n ? `<figure class="hunt-sticky ml-sticky ${cls}"><blockquote>“${escapeHTML(n.quote)}”</blockquote><figcaption>${escapeHTML(n.by)}</figcaption></figure>` : '';
  const labels = f.labels || {};
  return `<article class="ml-feature" aria-labelledby="ml-feature-title">
    <header class="ml-feature-head"><p class="ml-accent" id="ml-feature-title">${escapeHTML(f.accent || '')}</p><p class="ml-feature-when">${escapeHTML(f.when || '')}${f.source ? ` · <span>${escapeHTML(f.source)}</span>` : ''}</p></header>
    <div class="ml-feature-grid">
      ${team('Team Knot', 'knot', f.knot)}
      <div class="ml-center">${sticky(f.opening, 'ml-sticky-open')}<div class="ml-print-wrap">${cupPol(p, 'ml-photo ml-print', '', f.accent || 'A memory from Huddle').replace('<button ', `<button data-ml-full="${escapeHTML(p.id)}" `)}
        ${labels.left ? `<span class="ml-label ml-label-l" aria-hidden="true">${escapeHTML(labels.left)}</span>` : ''}${labels.right ? `<span class="ml-label ml-label-r" aria-hidden="true">${escapeHTML(labels.right)}</span>` : ''}</div></div>
      ${team('Team Tuck', 'tuck', f.tuck)}
    </div>
    ${f.caption ? `<p class="ml-caption">${escapeHTML(f.caption)}</p>` : ''}${f.kicker ? `<p class="ml-kicker">${escapeHTML(f.kicker)}</p>` : ''}
    ${sticky(f.closing, 'ml-sticky-close')}</article>`;
}
// The featured print, sharper: the larger image (the same request the photo view makes), once per photo per visit.
const mlFull = new Map();
// Only once the print is near the screen: the chapter's story sits above it, and most visits never scroll that far.
let mlNear = null;
function mlSharpen() {
  const prints = [...(document.querySelectorAll?.('[data-ml-full]') || [])], soon = prints.filter(b => !mlFull.has(b.dataset.mlFull));
  if (typeof IntersectionObserver !== 'function') return mlSharpenNow(prints);
  mlSharpenNow(prints.filter(b => !soon.includes(b))); // already fetched this visit
  if (!mlNear) mlNear = new IntersectionObserver(es => { const near = es.filter(e => e.isIntersecting).map(e => { mlNear.unobserve(e.target); return e.target; }); if (near.length) mlSharpenNow(near); }, { rootMargin: '600px 0px' });
  soon.forEach(b => mlNear.observe(b));
}
function mlSharpenNow(prints) {
  prints.forEach(b => {
    const id = b.dataset.mlFull, put = src => { const img = b.querySelector('img'); if (img && src) img.src = src; };
    if (mlFull.has(id)) { const v = mlFull.get(id); return v && v.then ? v.then(put) : put(v); }
    mlFull.set(id, photoFull(id).then(d => { const src = d && d.ok && /^data:image\/(jpeg|png|webp);base64,/.test(String(d.src)) ? d.src : ''; mlFull.set(id, src); put(src); return src; }).catch(() => { mlFull.delete(id); return ''; }));
  });
}
function mlChapter() {
  const m = content.memoryLane || {}, h = content.huddle || {}, eras = m.eras || [];
  const split = eras.findIndex(e => e.id === 'ml-2019') + 1 || eras.length; // the front page follows 2019–2020
  const from = ((eras[0] || {}).years || '').split(/[–-]/)[0];
  return `<div class="ml-times">
    <header class="ml-mast"><p class="ml-mast-kicker">Chapter ${sbNum('memory-lane')} · Memory Lane</p>
      <h3 class="ml-mast-title"><span class="sr-only">Memory Lane: </span>${escapeHTML(m.masthead || 'Memory Lane')}</h3>
      ${m.tagline ? `<p class="ml-mast-tag">${escapeHTML(m.tagline)}</p>` : ''}
      <p class="ml-mast-bar"><span>A special historical edition</span>${from ? `<span>${escapeHTML(from)} to today</span>` : ''}</p>
      <nav class="ml-index" aria-label="In this edition">${ML_SECTIONS.map(([id, t]) => `<a href="#${id}" data-sb-link="${id}">${escapeHTML(t)}</a>`).join('')}</nav></header>
    ${eras.length ? `<section class="ml-sec ml-timeline-sec" id="ml-timeline" aria-labelledby="ml-timeline-title">${mlSecHead('ml-timeline', 'The Timeline', 'How a business-school idea became the company we work with today.')}
      ${eras.slice(0, split).map((e, i) => mlEra(e, i)).join('')}${mlFrontPage(m.babyquip)}${eras.slice(split).map((e, i) => mlEra(e, split + i, e.id === 'ml-2020' ? mlMotherFund(m.motherfund) : '')).join('')}</section>` : ''}
    ${(m.headlines || []).length ? `<section class="ml-sec ml-press" id="ml-headlines" aria-labelledby="ml-headlines-title">${mlSecHead('ml-headlines', 'The Squad in the Headlines', 'Clippings from the years in between.')}${mlHeadlines(m.headlines, m.archive)}</section>` : ''}
    ${(m.achievements || []).length ? `<section class="ml-sec ml-achievements" id="ml-achievements" aria-labelledby="ml-achievements-title">${mlSecHead('ml-achievements', 'Achievements & Milestones', 'What Tot Squad accomplished along the way.')}${mlAchievements(m)}</section>` : ''}
    ${(h.sections || []).length ? `<p class="ml-huddle-note">${escapeHTML(h.note || '')} ${mlChapterLink(['the-huddle', `Chapter ${sbNum('the-huddle')}: ${h.title || 'The Huddle'}`])}</p>` : ''}</div>`;
}
/* Chapter 6, The Huddle: the Squad's group conversation, pasted into the scrapbook a page at a time (content.huddle).
   One renderer for every story: a page lays out whatever its entry has (piles of polaroids, a before and after, the
   featured print, the conversation as paper bubbles, a rack of postcards), so a new memory is a new entry, not new
   code. Each page keeps its own sticker, paper tone and handwritten note, and pages alternate sides. A pile shows its
   first approved photo with the rest of the post stacked behind it; the photo viewer steps through them. Only approved
   photos show; a story or postcard with no approved photo and no lines stays off the page. */
const hudDay = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${ML_MONTHS[+m[2] - 1]} ${+m[3]}` : ''; };
const HUD_TONES = ['peach', 'linen', 'teal', 'lavender'];
function hudPile(ps, s, i, cls) { // ps: one pile's approved photos, featured first
  const p = ps[0], more = ps.length - 1, caption = (s.lines || []).find(l => l.photo === p.id && (l.quote || l.told));
  const words = caption ? (caption.quote ? `“${escapeHTML(caption.quote)}”` : escapeHTML(caption.told)) : escapeHTML((s.labels || {})[p.id] || '');
  const label = words ? `<span class="hud-cap">${words}</span>` : '';
  return `<div class="hud-pile${more ? ' has-more' : ''}${cls ? ' ' + cls : ''}" style="--tilt:${[-2.2, 1.6, -1.1, 2.4, -1.8, 1.2][i % 6]}deg">
    ${cupPol(p, 'hud-pol', label, (s.labels || {})[p.id] || 'A memory from the Huddle')}${more ? `<span class="hunt-badge hud-more" aria-hidden="true"><b>+${more}</b> more</span><span class="sr-only">${more} more ${more === 1 ? 'photo' : 'photos'} from this post: open the photo and use Next.</span>` : ''}${caption && caption.likes ? hudLikes(caption.likes) : ''}</div>`;
}
const hudLikes = n => `<span class="hud-likes"><span aria-hidden="true">♥</span> ${n}<span class="sr-only"> reactions in the Huddle</span></span>`;
function hudThread(lines) {
  return lines.length ? `<ol class="hud-thread">${lines.map((l, i) => `<li class="hud-line${i ? (i % 2 ? ' is-r' : ' is-l') : ' is-first'}">
    ${l.quote ? `<blockquote class="hud-bubble"><p>“${escapeHTML(l.quote)}”</p></blockquote>` : `<p class="hud-told">${escapeHTML(l.told)}</p>`}
    <p class="hud-by">${escapeHTML(l.by)}${l.date ? ` <span>${escapeHTML(hudDay(l.date))}</span>` : ''}${l.likes ? hudLikes(l.likes) : ''}</p></li>`).join('')}</ol>` : '';
}
function hudPostcards(cards, byId) {
  const shown = cards.map(c => ({ c, ps: (c.photos || []).map(id => byId.get(id)).filter(Boolean), lines: (c.lines || []).filter(l => l.quote || l.told) })).filter(x => x.ps.length || x.lines.length);
  return shown.length ? `<div class="hud-rack">${shown.map(({ c, ps, lines }, i) => `<article class="hud-card" style="--tilt:${[-1.4, 1.1, -.6, 1.6][i % 4]}deg">
    ${ps.length ? hudPile(ps, { labels: {} }, 0, 'hud-card-front') : ''}
    <div class="hud-card-back"><span class="hud-stamp" aria-hidden="true">${escapeHTML(c.stamp || '')}</span><span class="hud-postmark" aria-hidden="true">${escapeHTML(hudDay(c.date))}</span>
      <p class="hud-card-from"><span class="sr-only">Postcard from </span>${escapeHTML(c.from)}</p>
      ${lines.map(l => l.quote ? `<p class="hud-card-line">“${escapeHTML(l.quote)}”${l.by && l.by !== c.by ? ` <span>${escapeHTML(l.by)}</span>` : ''}</p>` : `<p class="hud-card-line is-told">${escapeHTML(l.told)}</p>`).join('')}
      <p class="hud-card-by">${escapeHTML(c.by)}${c.date ? `<span class="sr-only">, ${escapeHTML(mlDay(c.date))}</span>` : ''}</p></div></article>`).join('')}</div>` : '';
}
function hudStory(s, all, byId, posted, n) {
  const piles = (s.photos || []).map(x => [].concat(x).map(id => byId.get(id)).filter(Boolean));
  const lines = (s.lines || []).filter(l => l.quote || l.told), thread = lines.filter(l => !l.photo || !piles.some(ps => ps[0] && ps[0].id === l.photo));
  const cards = hudPostcards(s.postcards || [], byId), feature = s.feature ? mlFeature(s.feature, byId.get(s.feature.photo)) : '';
  const pair = s.pair && piles[0] && piles[0].length && piles[1] && piles[1].length;
  const loose = piles.filter(ps => ps.length && !(s.feature && ps[0].id === s.feature.photo));
  if (!loose.length && !thread.length && !cards && !feature) return '';
  const when = s.when || mlWhen(hudStoryIds(s).filter(id => byId.has(id)).map(id => posted[id]));
  const photos = pair ? `<div class="hud-pair">${hudPile(piles[0], s, 0, 'is-before')}<svg class="hud-arrow" viewBox="0 0 90 40" fill="none" aria-hidden="true" focusable="false"><path d="M4 26c22-18 50-20 76-8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="m70 9 12 9-13 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>${hudPile(piles[1], s, 1, 'is-after')}
      <span class="hud-pair-l" aria-hidden="true">${escapeHTML(s.pair[0] || '')}</span><span class="hud-pair-r" aria-hidden="true">${escapeHTML(s.pair[1] || '')}</span></div>`
    : loose.length && !feature ? `<div class="hud-photos${loose.length === 1 ? ' is-one' : ''}">${loose.map((ps, i) => hudPile(ps, s, i)).join('')}</div>` : '';
  const tone = HUD_TONES.includes(s.tone) ? s.tone : HUD_TONES[n % HUD_TONES.length];
  return `<section class="hud-page hud-${tone}${n % 2 ? ' is-flip' : ''}${feature ? ' has-feature' : ''}${cards ? ' has-cards' : ''}" id="${escapeHTML(s.id)}" aria-labelledby="${escapeHTML(s.id)}-title">
    <header class="hud-head">${when ? `<p class="hud-date">${escapeHTML(when)}</p>` : ''}${sbCutout(s.cutout)}
      <div class="joy-h-row hud-h-row"><h4 class="hud-title" id="${escapeHTML(s.id)}-title">${escapeHTML(s.title)}</h4>${sbNote(s.note)}</div>${s.intro ? `<p class="hud-lede">${escapeHTML(s.intro)}</p>` : ''}</header>
    ${feature || `<div class="hud-body${photos && thread.length ? ' is-two' : ''}">${photos}${hudThread(thread)}</div>`}${cards}</section>`;
}
function hudChapter(all) {
  const m = content.huddle || {}, byId = new Map(all.map(p => [p.id, p])), posted = m.posted || {};
  const pages = []; (m.sections || []).forEach(s => { const html = hudStory(s, all, byId, posted, pages.length); if (html) pages.push([s, html]); });
  return `<div class="cup-chapter ml-chapter hud-chapter">
    <header class="hud-cover" id="ml-huddle-diaries"><p class="cup-kicker">Chapter ${sbNum('the-huddle')} · ${escapeHTML(m.title || 'The Huddle')}</p>
      <h3 class="hud-cover-title">${escapeHTML(m.title || 'The Huddle')}</h3>
      ${m.tagline ? `<p class="hud-tagline"><span>${escapeHTML(m.tagline)}</span><span class="hud-typing" aria-hidden="true"><i></i><i></i><i></i></span></p>` : ''}
      ${m.intro ? `<p class="hud-intro">${escapeHTML(m.intro)}</p>` : ''}
      ${pages.length > 1 ? `<nav class="hud-index" aria-label="Stories in this chapter">${pages.map(([s]) => `<a href="#${escapeHTML(s.id)}" data-sb-link="${escapeHTML(s.id)}">${escapeHTML(s.title)}</a>`).join('')}</nav>` : ''}</header>
    ${pages.length ? pages.map(([, h]) => h).join('') : '<p class="ml-empty">Huddle photos show here once a coordinator approves them.</p>'}
    ${mlClosing(m.closing, all)}</div>`;
}
/* ABC Kids Expo 2026: the Squad's trip to the show, from the abc2026 folder (content.abcExpo). It reads like the show:
   a lanyard badge for a cover, section names on the show's own category pills, Vegas as postcards, the letter sign as
   photo-booth strips (every take of a pose in one strip), the show floor as a pinned-up wall and the finds as swatches.
   Approved photos only; one take of a repeated moment shows, and the larger view steps through the rest. No captions
   are written for these: none came with them. */
const abcPiles = s => (s.photos || []).map(x => [].concat(x)); // each entry: one moment, one or more takes
// Paper cut-outs stuck on a page (any chapter): flat shapes; the white die-cut edge and shadow come from CSS.
const SB_CUTOUTS = {
  rainbow: '<path d="M14 82a36 36 0 0 1 72 0" stroke="#f2934a" stroke-width="9"/><path d="M24 82a26 26 0 0 1 52 0" stroke="#b9cf3d" stroke-width="9"/><path d="M34 82a16 16 0 0 1 32 0" stroke="#52bcc4" stroke-width="9"/><path d="M43 82a7 7 0 0 1 14 0" stroke="#7fb7e2" stroke-width="8"/>',
  palm: '<path d="M47 94c3-20 5-40 2-58l7 1c3 19 1 38-2 57z" fill="#b07a44"/><path d="M52 36C42 20 24 18 10 27c15-1 28 3 42 9z" fill="#4fa865"/><path d="M52 36c8-16 26-20 40-12-15 0-28 5-40 12z" fill="#5fbb72"/><path d="M52 37C38 34 22 42 16 56c10-10 22-15 36-19z" fill="#5fbb72"/><path d="M52 37c14-2 28 8 32 22-9-10-20-17-32-22z" fill="#4fa865"/><path d="M52 35c-4-12 0-24 10-30-4 10-6 20-10 30z" fill="#6cc47e"/>',
  camera: '<rect x="10" y="30" width="80" height="54" rx="11" fill="#24345e"/><rect x="33" y="19" width="26" height="15" rx="4" fill="#24345e"/><circle cx="50" cy="57" r="18" fill="#7fb7e2"/><circle cx="50" cy="57" r="9" fill="#24345e"/><rect x="71" y="38" width="11" height="7" rx="2" fill="#f2934a"/>',
  stroller: '<path d="M20 55a32 32 0 0 1 32-32v32z" fill="#52bcc4"/><path d="M20 55h54c-2 12-12 21-26 21h-6c-12 0-21-8-22-21z" fill="#b9cf3d"/><path d="M74 55 87 30" stroke="#24345e" stroke-width="6" stroke-linecap="round"/><circle cx="31" cy="85" r="8" fill="#24345e"/><circle cx="66" cy="85" r="8" fill="#24345e"/>',
  paw: '<ellipse cx="50" cy="66" rx="20" ry="17" fill="#c77d9a"/><ellipse cx="25" cy="44" rx="8.5" ry="11" fill="#c77d9a" transform="rotate(-20 25 44)"/><ellipse cx="40" cy="30" rx="8.5" ry="11.5" fill="#c77d9a"/><ellipse cx="60" cy="30" rx="8.5" ry="11.5" fill="#c77d9a"/><ellipse cx="75" cy="44" rx="8.5" ry="11" fill="#c77d9a" transform="rotate(20 75 44)"/>',
  flower: '<path d="M50 54c-2 14-4 26-2 40" stroke="#6f9e6a" stroke-width="5" stroke-linecap="round"/><path d="M49 80c-10-8-22-6-26 0 10 2 18 2 26 0z" fill="#86b47c"/><g fill="#f6b7c9"><circle cx="50" cy="20" r="13"/><circle cx="68" cy="34" r="13"/><circle cx="61" cy="55" r="13"/><circle cx="39" cy="55" r="13"/><circle cx="32" cy="34" r="13"/></g><circle cx="50" cy="38" r="10" fill="#f6d97a"/>',
  tee: '<path d="M30 16 12 28l9 16 9-5v46h40V39l9 5 9-16-18-12c-3 7-10 11-20 11s-17-4-20-11z" fill="#b9b4ad"/><path d="M38 56h24" stroke="#6fd3bd" stroke-width="5" stroke-linecap="round"/><path d="M40 66h20" stroke="#b05f93" stroke-width="5" stroke-linecap="round"/>',
  chair: '<path d="M28 10h12l6 80h-9l-3-34H24l-2 34h-9l6-62z" fill="#d9b48a"/><path d="M30 30h44M28 56h44" stroke="#24345e" stroke-width="6" stroke-linecap="round"/><path d="M62 50h20a6 6 0 0 1 0 12H62z" fill="#6fc9ba"/><path d="M66 10h8l6 80h-9l-2-34" fill="#d9b48a"/>',
  bag: '<path d="M20 38h60l-5 52H25z" fill="#f8b195"/><path d="M37 40v-9a13 13 0 0 1 26 0v9" fill="none" stroke="#24345e" stroke-width="6" stroke-linecap="round"/><path d="m50 54 3.4 7 7.6 1-5.5 5.3 1.3 7.7-6.8-3.6-6.8 3.6 1.3-7.7-5.5-5.3 7.6-1z" fill="#fff"/>'
};
const sbCutout = name => SB_CUTOUTS[name] ? `<svg class="sb-cut sb-cut-${name}" viewBox="0 0 100 100" fill="none" aria-hidden="true" focusable="false">${SB_CUTOUTS[name]}</svg>` : '';
const sbNote = text => text ? `<p class="sb-note" aria-hidden="true">${escapeHTML(text)}<svg viewBox="0 0 60 30" fill="none" aria-hidden="true" focusable="false"><path d="M4 6c14 16 30 20 48 14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="m44 13 9 7-10 4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></p>` : '';
function abcPhotos(all) {
  const a = content.abcExpo || {}, byId = new Map(all.map(p => [p.id, p])), seen = new Set(), out = [];
  const add = id => { const p = byId.get(id); if (p && !seen.has(id)) { seen.add(id); out.push(p); } };
  (a.sections || []).forEach(s => abcPiles(s).forEach(ids => ids.forEach(add))); (a.held || []).forEach(add);
  return out;
}
function abcChapter(all) {
  const a = content.abcExpo || {}, byId = new Map(all.map(p => [p.id, p]));
  const takes = ids => ids.map(id => byId.get(id)).filter(Boolean), who = p => p.by ? `<span class="hunt-who">${escapeHTML(p.by)}</span>` : '';
  const more = ps => ps.length > 1 ? `<span class="hunt-badge abc-more-takes"><b>+${ps.length - 1}</b></span>` : '';
  const kinds = {
    'abc-arrival': ps => `<div class="abc-arrival">${ps.map(t => cupPol(t[0], 'abc-pol', who(t[0]) + more(t), 'Arriving at ABC Kids Expo 2026')).join('')}</div>`,
    'abc-vegas': ps => `<div class="abc-postcards">${ps.map((t, i) => `<div class="abc-postcard${t.length > 1 ? ' is-pile' : ''}">${cupPol(t[0], 'abc-card', who(t[0]) + more(t), 'The Squad in Las Vegas')}${i ? '' : '<span class="abc-stamp" aria-hidden="true">LV</span>'}</div>`).join('')}</div>`, // one stamp: the first card
    'abc-sign': ps => `<div class="abc-booth">${ps.map(t => `<div class="abc-strip" role="group" aria-label="${escapeHTML(`Photo strip, ${t.length} ${t.length === 1 ? 'take' : 'takes'}`)}">${t.slice(0, 4).map((p, i) => cupPol(p, 'abc-frame', '', `At the ABC letters, take ${i + 1} of ${t.length}`)).join('')}<span class="abc-strip-foot" aria-hidden="true">${t.length} ${t.length === 1 ? 'take' : 'takes'}</span></div>`).join('')}</div>`,
    'abc-finds': ps => `<div class="abc-swatches">${ps.map(t => cupPol(t[0], 'abc-swatch', who(t[0]) + more(t), 'A find on the show floor')).join('')}</div>`
  };
  const wall = ps => `<div class="abc-wall">${ps.map(t => cupPol(t[0], 'abc-pol', who(t[0]) + more(t), 'On the ABC Kids Expo show floor')).join('')}</div>`;
  const letters = (w, cls) => `<span class="cut-word ${cls || ''}">${[...w].map(L => `<b>${escapeHTML(L)}</b>`).join('')}</span>`;
  const secs = (a.sections || []).map(s => { const ps = abcPiles(s).map(takes).filter(t => t.length); if (!ps.length) return null;
    const n = ps.reduce((k, t) => k + t.length, 0), note = s.id === 'abc-sign' ? `${ps.length} ${ps.length === 1 ? 'pose' : 'poses'}, ${n} takes` : s.note; // the strip counts its own takes
    return [s.id, s.title, `<section class="abc-sec abc-${escapeHTML(s.id)}" id="${escapeHTML(s.id)}" aria-labelledby="${escapeHTML(s.id)}-title">${sbCutout(s.cutout)}
      <div class="abc-h-row"><h4 class="abc-h" id="${escapeHTML(s.id)}-title"><span class="abc-pill abc-pill-${escapeHTML(s.pill || 'gear')}">${escapeHTML(s.title)}</span></h4>${s.id === 'abc-vegas' ? `<span class="cut cut-sm abc-word" aria-hidden="true">${letters('VEGAS')}</span>` : ''}${sbNote(note)}</div>
      ${(kinds[s.id] || wall)(ps)}</section>`]; }).filter(Boolean);
  const held = takes(a.held || []);
  if (held.length) secs.push(['abc-more', 'More from the show', `<section class="abc-sec" id="abc-more" aria-labelledby="abc-more-title"><h4 class="abc-h" id="abc-more-title"><span class="abc-pill abc-pill-maternity">More from the show</span></h4>
    <div class="more-wall">${held.map(p => cupPol(p, 'more-pol', who(p), 'ABC Kids Expo 2026')).join('')}</div></section>`]);
  const cover = (a.cover || []).map(id => byId.get(id)).filter(Boolean).slice(0, 3);
  return `<div class="cup-chapter abc-chapter">
    <header class="abc-head">
      <div class="abc-badge"><span class="abc-lanyard" aria-hidden="true"></span><span class="abc-hole" aria-hidden="true"></span>
        <p class="cup-kicker">Chapter ${sbNum('abc-2026')}</p>
        <h3 class="abc-title"><span class="sr-only">ABC Kids Expo 2026</span><span class="cut" aria-hidden="true">${letters('ABC', 'abc-letters')}</span>
          <span class="abc-name" aria-hidden="true">Kids Expo <em>2026</em></span></h3>
        <p class="abc-where">${escapeHTML(a.place || '')}${a.place && a.dates ? '<br>' : ''}${escapeHTML(a.dates || '')}</p>
        <p class="abc-pass" aria-hidden="true">Tot Squad</p></div>
      ${cover.length ? `<div class="abc-cover">${cover.map(p => cupPol(p, 'abc-cover-pol', '', 'ABC Kids Expo 2026')).join('')}</div>` : ''}
    </header>
    ${secs.length > 1 ? `<nav class="cup-toc" aria-label="In this chapter">${secs.slice(1).map(([id, t]) => `<a href="#${id}" data-sb-link="${id}">${escapeHTML(t)}</a>`).join('')}</nav>` : ''}
    ${secs.map(x => x[2]).join('')}</div>`;
}
/* Chapter 3, Little Everyday Joys: the lives behind the lanyards. Sections of Polaroids from content.everydayJoys, each
   with the Hub post that started it when there is one. Approved photos only: an ID the Photo Bucket doesn't return is
   simply not there. */
const joysIds = () => ((content.everydayJoys || {}).sections || []).flatMap(s => s.photos || []);
function joysPhotos(all) { const byId = new Map(all.map(p => [p.id, p])), seen = new Set(); return joysIds().map(id => byId.get(id)).filter(p => p && !seen.has(p.id) && seen.add(p.id)); }
function joysChapter(all) {
  const byId = new Map(all.map(p => [p.id, p])), letters = w => `<span class="cut-word">${[...w].map(L => `<b>${escapeHTML(L)}</b>`).join('')}</span>`;
  const secs = ((content.everydayJoys || {}).sections || []).map(s => {
    const ps = (s.photos || []).map(id => byId.get(id)).filter(Boolean); if (!ps.length) return '';
    const q = s.prompt;
    const note = s.note ? s.note.replace('{n}', ps.length) : ''; // {n}: how many photos the section has now
    return `<section class="joy-sec" id="${escapeHTML(s.id)}" aria-labelledby="${escapeHTML(s.id)}-title">${sbCutout(s.cutout)}
      <div class="joy-h-row"><h4 class="joy-h" id="${escapeHTML(s.id)}-title">${escapeHTML(s.title)}${doodle(s.doodle || 'heart', 'joy-doodle')}</h4>${sbNote(note)}</div>
      ${q ? `<figure class="hunt-sticky joy-prompt"><blockquote>“${escapeHTML(q.text)}”</blockquote><figcaption>${escapeHTML(q.by)} · ${escapeHTML(cupDay(q.date))} ${cupTeamTag(q.team)}</figcaption></figure>` : ''}
      <div class="joy-wall">${ps.map((p, i) => cupPol(p, 'joy-pol', `<span class="hunt-who">${escapeHTML(p.by || '')}</span>`)).join('')}</div></section>`;
  }).filter(Boolean);
  const secPs = ((content.everydayJoys || {}).sections || []).map(s => (s.photos || []).map(id => byId.get(id)).filter(Boolean));
  const cover = [secPs[0]?.[0], secPs[1]?.[0], secPs[0]?.[1]].filter(Boolean).filter((p, i, a) => a.indexOf(p) === i); // the first of each section, then one more
  return `<div class="cup-chapter joy-chapter">
    <header class="joy-head"><p class="cup-kicker">Chapter ${sbNum('everyday-joys')}</p>
      <h3 class="joy-title"><span class="sr-only">Little Everyday Joys</span><span class="cut cut-sm" aria-hidden="true">${letters('LITTLE')} ${letters('EVERYDAY')} ${letters('JOYS')}</span></h3>
      <p class="hunt-sub">The lives behind the lanyards</p>${doodle('coffee', 'joy-d jd1')}${doodle('heart', 'joy-d jd2')}
      ${cover.length ? `<div class="joy-cover">${cover.map(p => cupPol(p, 'joy-cover-pol', '')).join('')}</div>` : ''}</header>
    ${secs.join('')}</div>`;
}
function cupPol(p, cls, label, about) { // label: a few words written under the photo (the Scavenger Hunt names who found it); about: what it shows when there's no caption
  const src = photoThumbs.get(p.id), what = p.caption || about || photoLabel(p.category);
  return `<button type="button" class="cup-pol ${cls}" data-photo="${escapeHTML(p.id)}" aria-label="${escapeHTML(`Open photo${p.by ? ' shared by ' + p.by : ''}: ${what.length > 120 ? what.slice(0, 117).trim() + '…' : what}`)}"><span class="photo-thumb${src ? '' : ' loading'}" data-photo-thumb="${escapeHTML(p.id)}">${src ? `<img src="${escapeHTML(src)}" alt="" loading="lazy">` : ''}</span>${label ? `<span class="pol-label" aria-hidden="true">${label}</span>` : ''}</button>`;
}
function cupSnap(p, i, copy) { // a memory-strip Polaroid: opens the larger view; the loop's copy is hidden from screen readers and Tab
  const src = photoThumbs.get(p.id), name = p.by || photoLabel(p.category);
  return `<button type="button" class="reel-snap" data-photo="${escapeHTML(p.id)}" style="--tilt:${[-2.4, 1.6, -1, 2.2, -1.6, 1][i % 6]}deg"${copy ? ' aria-hidden="true" tabindex="-1"' : ` aria-label="${escapeHTML('Open photo shared by ' + name)}"`}><span class="photo-thumb${src ? '' : ' loading'}" data-photo-thumb="${escapeHTML(p.id)}">${src ? `<img src="${escapeHTML(src)}" alt="">` : ''}</span><small>${escapeHTML(name)}</small></button>`;
}
const cupTeamTag = id => { const t = cupTeams().find(x => x.id === id); return t ? `<span class="cup-team-tag tag-${t.id}"><span aria-hidden="true">${t.icon}</span> ${escapeHTML(t.name)}</span>` : ''; };
const cupDay = d => d ? fmt(d, { month: 'short', day: 'numeric' }) : '';
const CUP_ROUTE = '<svg class="sp-route" viewBox="0 0 220 70" aria-hidden="true" focusable="false"><path d="M10 52c30-34 52 8 82-14s46-30 76-6 30 18 42 4" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="5 6" stroke-linecap="round"/><circle cx="10" cy="52" r="5"/><circle cx="104" cy="31" r="5"/><circle cx="210" cy="35" r="5"/></svg>';
const CUP_TROPHY = '<svg class="cup-trophy" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M20 10h24v13a12 12 0 0 1-24 0z" fill="#f6d97a" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M20 14h-7c0 7 3.4 11.4 9 12.2M44 14h7c0 7-3.4 11.4-9 12.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M32 35v9M24 54h16l-2-10H26z" fill="#f3eaf1" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="m32 15 1.6 3.4 3.7.4-2.8 2.5.8 3.6L32 23l-3.3 1.9.8-3.6-2.8-2.5 3.7-.4z" fill="#fff" stroke="currentColor" stroke-width="1.2"/><path d="M8 8l3 3M56 8l-3 3M6 30h4M54 30h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
/* The Scavenger Hunt (Dec 3, 2026): every clue from the three hunts, as folded notes. Opening one shows the hunt's own
   words and a pile of Polaroids, one per Specialist who found it, under the chapter's one team filter. Each Polaroid
   opens the larger view, which walks that Specialist's other photos for the clue next. No points, no tracking. */
function cupHunt(c, get, fits, team, letters) {
  const hunts = (c.hunts || []).filter(h => (h.clues || []).length); if (!hunts.length) return '';
  const icon = id => (cupTeams().find(t => t.id === id) || {}).icon || '';
  let photos = 0; const people = new Set();
  const card = (h, x) => {
    const key = escapeHTML(String(x.n || x.bonus)), label = x.n ? `Clue ${x.n}` : 'Bonus';
    const found = (x.finds || []).map(([id]) => get(id)).filter(fits), by = new Map();
    found.forEach(p => { const k = p.by || p.id; if (!by.has(k)) by.set(k, []); by.get(k).push(p); });
    photos += found.length; by.forEach((ps, k) => people.add(k));
    const pile = [...by.values()].map((ps, i) => cupPol(ps[0], 'hunt-pol', `<span class="hunt-who">${escapeHTML(ps[0].by || '')}</span>${icon(cupTeamOf(ps[0])) || ps.length > 1 ? `<span class="hunt-badge">${icon(cupTeamOf(ps[0]))}${ps.length > 1 ? `<b>+${ps.length - 1}</b>` : ''}</span>` : ''}`)).join('');
    const who = !by.size ? '' : team ? `${by.size} from the ${escapeHTML(team.name)}` : `${by.size} ${by.size === 1 ? 'Specialist' : 'Specialists'} found it`;
    return `<li class="hunt-clue${x.bonus ? ' is-bonus' : ''}">
      <button type="button" class="hunt-env" data-clue-flip aria-expanded="false" aria-controls="hunt-${key}"><span class="hunt-num">${x.n ? `<span class="sr-only">Clue </span>${x.n}` : 'Bonus'}</span><span class="hunt-hint" aria-hidden="true">${escapeHTML(x.hint || '🔎')}</span><span class="hunt-name">${escapeHTML(x.title)}</span><span class="hunt-more"><span class="when-shut">${who ? `${who} · flip to reveal` : 'Flip to reveal'}</span><span class="when-open">Fold it back up</span></span></button>
      <div class="hunt-back" id="hunt-${key}" hidden>
        <div class="hunt-paper">${by.size ? '<span class="hunt-stamp" aria-hidden="true">FOUND!</span>' : ''}<p class="hunt-meta">${label} · Scavenger hunt ${h.n} · posted ${escapeHTML(cupDay(h.posted))}</p>
          <p class="hunt-clue-title">${escapeHTML(x.title)}</p>${(x.text || []).map(t => `<p>${escapeHTML(t)}</p>`).join('')}${x.note ? `<p class="hunt-note-line">${doodle('check', 'hunt-tick')}${escapeHTML(x.note)}</p>` : ''}</div>
        <div class="hunt-evidence">${by.size ? `<div class="hunt-pile" role="group" aria-label="${escapeHTML(`Photos for ${label}`)}">${pile}</div>`
          : `<p class="hunt-empty">${doodle('magnifier', 'hunt-empty-icon')}${team ? `No ${escapeHTML(team.name)} photos of this one made it into the Photo Bucket.` : 'No photos of this one made it into the Photo Bucket.'}</p>`}
          <button type="button" class="text-button hunt-close" data-clue-flip aria-controls="hunt-${key}">Fold it back up</button></div>
      </div></li>`;
  };
  const rounds = hunts.map(h => `<div class="hunt-round"><p class="cup-ticket hunt-ticket">Hunt ${h.n} · ${escapeHTML(cupDay(h.posted))}</p><h5 class="hunt-round-title">${escapeHTML(h.title)}</h5>
      <ul class="hunt-list">${h.clues.map(x => card(h, x)).join('')}</ul></div>`).join('');
  const notes = (c.huntNotes || []).filter(n => !cupTeam || n.team === cupTeam).map(n => `<figure class="hunt-sticky"><blockquote>“${escapeHTML(n.text)}”</blockquote><figcaption>${escapeHTML(n.by)} · ${escapeHTML(cupDay(n.date))} ${cupTeamTag(n.team)}</figcaption></figure>`).join('');
  const clueCount = hunts.reduce((a, h) => a + h.clues.filter(x => x.n).length, 0), bonus = hunts.reduce((a, h) => a + h.clues.filter(x => x.bonus).length, 0);
  return `<section class="cup-sec cup-hunt" id="scavenger-hunt" aria-labelledby="cup-hunt-title">
    <div class="hunt-head">${doodle('magnifier', 'hunt-d hd1')}${doodle('camera', 'hunt-d hd2')}${doodle('map', 'hunt-d hd3')}
      <h4 class="hunt-title" id="cup-hunt-title"><span class="sr-only">The Scavenger Hunt</span><span class="cut cut-sm" aria-hidden="true">${letters('THE')} ${letters('SCAVENGER')} ${letters('HUNT')}</span></h4>
      <p class="hunt-sub">Pics or it didn’t happen! <span aria-hidden="true">📸</span></p>
      <p class="hunt-lead">Three hunts in three days, posted Nov 19, 20 and 21 and done during Welcome Hours. ${clueCount} clues and ${bonus} bonus challenges, with ${photos} ${photos === 1 ? 'photo' : 'photos'} from ${people.size} ${team ? escapeHTML(team.name) : (people.size === 1 ? 'Specialist' : 'Specialists')}. Open a clue to see who found it.</p>
      ${notes ? `<div class="hunt-stickies">${notes}</div>` : ''}</div>
    ${rounds}</section>`;
}
function cupChapter(all) {
  const c = content.squadCup, byId = new Map(all.map(p => [p.id, p])), get = id => byId.get(id), team = cupTeams().find(t => t.id === cupTeam);
  const fits = p => p && (!cupTeam || cupTeamOf(p) === cupTeam), letters = w => `<span class="cut-word">${[...w].map(L => `<b>${escapeHTML(L)}</b>`).join('')}</span>`;
  const cover = (c.cover || []).map(([id]) => get(id)).filter(Boolean);
  let side = 0; const spreads = (c.diaries || []).map(d => {
    const ps = d.photos.map(get).filter(Boolean), lead = ps[0]; if (!lead || lead.id !== d.photos[0] || !fits(lead)) return '';
    const q = cupQuoteOk(d.quote, lead.caption) ? d.quote : '';
    return `<article class="cup-spread${d.layout === 'road' || d.layout === 'strip' ? ' sp-' + escapeHTML(d.layout) : ''}${side++ % 2 ? ' sp-right' : ''}" aria-labelledby="sp-${escapeHTML(d.id)}">
      <div class="sp-photos">${cupPol(lead, 'sp-lead')}${ps.slice(1).map(p => cupPol(p, 'sp-small')).join('')}</div>
      <div class="sp-note">${lead.date ? `<p class="cup-stamp">${escapeHTML(cupDay(lead.date))}</p>` : ''}<h5 class="sp-title" id="sp-${escapeHTML(d.id)}">${escapeHTML(d.title)}</h5>${d.ticket ? `<p class="cup-ticket">${escapeHTML(d.ticket)}</p>` : ''}
        ${q ? `<blockquote class="sp-quote"><p>“${escapeHTML(q)}”</p><p class="sp-by"><span>${escapeHTML(lead.by || '')}</span>${cupTeamTag(cupTeamOf(lead))}</p></blockquote>` : ''}
        ${d.layout === 'road' ? CUP_ROUTE : ''}${doodle(d.doodle, 'sp-doodle')}</div></article>`;
  }).filter(Boolean);
  const strip = (c.strip || []).map(([id]) => get(id)).filter(fits), live = strip.length >= 4;
  const moments = (c.moments || []).filter(m => !cupTeam || !m.team || m.team === cupTeam);
  const more = cupMore(all).map(([title, ps, cat]) => [title, ps.filter(fits), cat]).filter(g => g[1].length);
  return `<div class="cup-chapter">
    <header class="cup-head">
      <p class="cup-kicker">Chapter ${sbNum('squad-cup')}</p>
      <h3 class="cup-title"><span class="sr-only">The Squad Cup</span><span class="cut" aria-hidden="true">${letters('THE')} ${letters('SQUAD')} ${letters('CUP')}</span></h3>
      <p class="cup-sub">Three squads. One very competitive family.</p>${CUP_TROPHY}${doodle('star', 'cup-star cs1')}${doodle('heart', 'cup-star cs2')}
      ${cover.length ? `<div class="cup-cover">${cover.map((p, i) => cupPol(p, 'cover-' + i)).join('')}</div>` : ''}
    </header>
    <nav class="cup-toc" aria-label="In this chapter">${[['cup-diaries', 'Diaries'], ['scavenger-hunt', 'The Scavenger Hunt'], ['memory-strip', 'Memory strip'], ['moments', 'Moments'], ['more-squad-cup', 'More photos']]
      .map(([h, t]) => `<a href="#${h}" data-sb-link="${h}">${t}</a>`).join('')}</nav>
    <section class="cup-sec cup-teams" id="competition" aria-labelledby="cup-teams-title"><h4 class="cup-h" id="cup-teams-title">Meet the competition</h4>
      <div class="cup-stickers" role="group" aria-label="Show one Squad’s memories">${cupTeams().map(t => `<button type="button" class="cup-sticker st-${escapeHTML(t.id)}" data-cup-team="${escapeHTML(t.id)}" aria-pressed="${cupTeam === t.id}"><span class="st-icon" aria-hidden="true">${t.icon}</span><span class="st-name">${escapeHTML(t.name)}</span><span class="st-region">${escapeHTML(t.region)}</span></button>`).join('')}</div>
      <p class="cup-showing">${team ? `Showing the ${escapeHTML(team.name)}’ memories. <button type="button" class="text-button" data-cup-team="">Show all three Squads</button> · <button type="button" class="text-button" data-cup-browse="${escapeHTML(team.name)}">Browse every ${escapeHTML(team.name)} photo</button>` : 'Tap a sticker to see one Squad’s memories.'}</p>
    </section>
    ${spreads.length ? `<section class="cup-sec cup-diaries" id="cup-diaries" aria-labelledby="cup-diaries-title"><h4 class="cup-h" id="cup-diaries-title">The Squad Cup Diaries</h4>${spreads.join('')}</section>` : ''}
    ${cupHunt(c, get, fits, team, letters)}
    ${strip.length ? `<section class="cup-sec cup-memories" id="memory-strip" aria-labelledby="cup-strip-title"><h4 class="cup-h" id="cup-strip-title">The memory strip</h4>
      <div class="scrapbook-reel cup-reel${live ? ' is-live' : ''}" id="cup-reel" role="region" aria-label="Squad Cup photos"><div class="reel-track">${strip.map((p, i) => cupSnap(p, i)).join('')}${live ? strip.map((p, i) => cupSnap(p, i, true)).join('') : ''}</div></div>
      ${live ? `<button type="button" class="reel-pause" id="cup-reel-pause"${reduceMotion() ? ' hidden' : ''}>Pause the photos</button>` : ''}</section>` : ''}
    ${moments.length ? `<section class="cup-sec cup-moments" id="moments" aria-labelledby="cup-moments-title"><h4 class="cup-h" id="cup-moments-title">Moments worth remembering</h4><ol class="cup-moment-list">${moments.map(m => `<li class="cup-moment"><p class="cup-stamp">${escapeHTML(cupDay(m.date))}</p><h5>${escapeHTML(m.title)}</h5><p>${escapeHTML(m.text)}</p>${m.team ? cupTeamTag(m.team) : ''}<button type="button" class="cup-cheer" data-cup-cheer aria-label="${escapeHTML('Cheer: ' + m.title)}"><span aria-hidden="true">🎉</span></button></li>`).join('')}</ol></section>` : ''}
    ${more.length ? `<section class="cup-sec cup-snaps" id="more-squad-cup" aria-labelledby="cup-snaps-title"><h4 class="cup-h" id="cup-snaps-title">More from the Squad Cup</h4>
      ${more.map(([title, ps, cat]) => `<div class="cup-more" id="${cupMoreId(cat)}" aria-labelledby="${cupMoreId(cat)}-title"><h5 class="cup-more-h" id="${cupMoreId(cat)}-title">${escapeHTML(title)} <span class="count">${ps.length}</span></h5>
        <div class="more-wall">${ps.map(p => cupPol(p, 'more-pol', `<span class="hunt-who">${escapeHTML(p.by || '')}</span>`)).join('')}</div></div>`).join('')}</section>` : ''}
  </div>`;
}
function startCupStrip() { // after drawing: the memory strip joins the motion engine; its previews load once it's on screen
  const box = document.getElementById?.('cup-reel'); if (!box) return;
  const ids = [...box.querySelectorAll('[data-photo-thumb].loading')].map(el => el.dataset.photoThumb), load = () => loadPhotoThumbs([...new Set(ids)]);
  if (!box.classList.contains('is-live')) return;
  const r = reelMotion(box, document.getElementById('cup-reel-pause'), () => true, load); if (!r) { load(); return; }
  r.measure(); r.wake();
}
function cupCheer(btn) { // a short burst of stars, once per press; none with reduced motion
  const card = btn.closest('.cup-moment'); if (!card || reduceMotion()) return;
  card.querySelector('.cup-burst')?.remove();
  const b = document.createElement('span'); b.className = 'cup-burst'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg;--d:${38 + (i % 3) * 10}px"></i>`).join('');
  card.appendChild(b); setTimeout(() => b.remove(), 900);
}
/* The Inner Squad (Dec 1, 2026): people who shaped Tot Squad's story, as yearbook spotlights at the top of Meet the
   Squad, each opening a scrapbook page: portrait, name, title, a short description and a handwritten note. The words
   come from content.innerSquad; the portraits are the people's own photos in the Photo Bucket, found by Photo ID, and a
   card only shows when its portrait is there. They stay in the A–Z yearbook too, alongside every Specialist.
   The doodles are decoration in the page corners: inline SVG, hidden from screen readers, never captioned. */
const DOODLES = {
  crown: '<path d="M3 17.5 4.4 8l4.6 4.2L12 5.5l3 6.7L19.6 8 21 17.5z"/><path d="M4 20.5h16"/><circle cx="12" cy="14.5" r=".9"/>',
  rocket: '<path d="M12 2.5c3.6 2.6 5 6.8 4 11.2l-1.7 2.4H9.7L8 13.7C7 9.3 8.4 5.1 12 2.5z"/><circle cx="12" cy="9" r="1.8"/><path d="m8.4 13-3 3.6 3.6.4m6.6-4 3 3.6-3.6.4m-4.5 1.6L12 21.5l1.5-3"/>',
  train: '<path d="M2 6h8M3 6v9h15.5v-5H9V6"/><rect x="4.6" y="7.8" width="2.8" height="2.6" rx=".4"/><path d="M14 10V7h2.2v3"/><path d="M15 4.6c.4-1.3 2.2-1.6 2.9-.5.9-.6 2.2 0 2 1"/><circle cx="6" cy="17.6" r="2"/><circle cx="11.5" cy="17.6" r="2"/><circle cx="16.6" cy="18" r="1.5"/><path d="m18.5 15 2.5 3.2M1.5 20.8h21"/>',
  star: '<path d="m12 3 2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.4l-5.4 3 1.2-6-4.4-4.1 6-.7z"/>',
  planner: '<rect x="4" y="5" width="16" height="15.5" rx="2"/><path d="M4 10h16M9 3v4m6-4v4"/><path d="M7.5 13.5h2m3 0h2m-7 3.5h2"/><path d="m15 16.5 1 1 2-2.2"/>',
  coffee: '<path d="M5 9.5h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 15z"/><path d="M16 11h1.6a2.4 2.4 0 0 1 0 4.8H16"/><path d="M8.6 3.5c-1.1 1.3 1.1 2 0 3.3m3.6-3.3c-1.1 1.3 1.1 2 0 3.3"/>',
  checklist: '<path d="m3.5 6.5 1.6 1.6L8 5.2m-4.5 7.3 1.6 1.6L8 11.2m-4.5 7.3 1.6 1.6L8 17.2"/><path d="M11 7h9.5M11 13h9.5M11 19h6"/>',
  jeans: '<path d="M6 3h12l1.5 18H14l-2-10-2 10H4.5z"/><path d="M6 6h12M12 6v5"/><path d="M8.2 6c0 1.8-.8 2.8-2.2 3.1M15.8 6c0 1.8.8 2.8 2.2 3.1"/><circle cx="12" cy="4.5" r=".5" fill="currentColor"/>',
  gradcap: '<path d="M2 9.5 12 5l10 4.5L12 14z"/><path d="M6.5 11.5V16c0 1.3 2.6 2.8 5.5 2.8s5.5-1.5 5.5-2.8v-4.5"/><path d="M21 10v5m0 0-.8 2h1.6z"/>',
  clapper: '<path d="M3.5 10h17v9.2a1.3 1.3 0 0 1-1.3 1.3H4.8a1.3 1.3 0 0 1-1.3-1.3z"/><path d="m3.2 9.6-.9-3.8L18.9 2l.9 3.8z"/><path d="m6.4 4.9 2.5 3m3.1-4.3 2.5 3m3.1-4.3 1.6 1.9M3.5 13.5h17"/>',
  arrows: '<path d="M4 9.5c3.6-3.4 8.4-3.6 12-.6"/><path d="m13.6 6.6 2.6 2.6-3.4.9"/><path d="M20 14.5c-3.6 3.4-8.4 3.6-12 .6"/><path d="m10.4 17.4-2.6-2.6 3.4-.9"/>',
  heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10C19.5 15.4 12 20 12 20z"/>',
  note: '<rect x="3" y="6" width="18" height="13" rx="1.6"/><path d="m3.6 7 8.4 6.4L20.4 7"/><path d="M14.5 3.5c.6-1 2-1 2.4 0 .4-1 1.8-1 2.4 0 .5 1-1 2.4-2.4 3.2-1.4-.8-2.9-2.2-2.4-3.2z"/>',
  nametag: '<rect x="2.5" y="5" width="19" height="14" rx="2.2"/><path d="M2.5 10h19"/><text x="12" y="8.9" font-size="3.3" font-family="Arial,sans-serif" font-weight="700" text-anchor="middle" fill="currentColor" stroke="none">HELLO</text><path d="M6.5 15.2c1.4-1.8 2.4.6 3.6-.6s2.2.7 3.4-.4 2.4.2 4 .1"/>',
  carrier: '<circle cx="12" cy="4.3" r="2.3"/><path d="M3.5 21.5v-4.2c0-4.3 3.8-7.6 8.5-7.6s8.5 3.3 8.5 7.6v4.2"/><circle cx="12" cy="13.2" r="1.9"/><path d="M8.6 15h6.8v2.8a3.4 3.4 0 0 1-6.8 0z"/><path d="M8.4 10.4l.6 4.4M15.6 10.4l-.6 4.4"/>',
  brush: '<path d="m20 3.5-8.2 9"/><path d="M11.6 12.3c-2.1-.6-4.3.5-4.7 3.1-.3 2-1.6 3.6-3.4 4.1 3.1 1.2 7.9.2 8.8-3.6.4-1.3.1-2.6-.7-3.6z"/>',
  card: '<path d="M5 4.5h11v15H5z"/><path d="m16 4.5 3.5 2v15l-3.5-2"/><path d="M10.5 14.6s-3-1.8-3-3.7a1.5 1.5 0 0 1 3-.4 1.5 1.5 0 0 1 3 .4c0 1.9-3 3.7-3 3.7z"/>',
  flower: '<ellipse cx="12" cy="5.5" rx="1.9" ry="2.6"/><ellipse cx="12" cy="5.5" rx="1.9" ry="2.6" transform="rotate(72 12 9)"/><ellipse cx="12" cy="5.5" rx="1.9" ry="2.6" transform="rotate(144 12 9)"/><ellipse cx="12" cy="5.5" rx="1.9" ry="2.6" transform="rotate(216 12 9)"/><ellipse cx="12" cy="5.5" rx="1.9" ry="2.6" transform="rotate(288 12 9)"/><circle cx="12" cy="9" r="1.5" fill="currentColor"/><path d="M12 13.2V21.5M12 18c1.6-2.2 3.8-2.6 5-1.8-.9 1.9-3 2.6-5 1.8"/>',
  pancakes: '<path d="M4 9.5c0-1.3 3.6-2.3 8-2.3s8 1 8 2.3-3.6 2.3-8 2.3-8-1-8-2.3z"/><path d="M4 9.5v2.6c0 1.3 3.6 2.3 8 2.3s8-1 8-2.3V9.5M4 12.1v2.6c0 1.3 3.6 2.3 8 2.3s8-1 8-2.3v-2.6"/><path d="M10.4 8.4l.5-1.9h2.6l.5 1.9"/><path d="M17.4 11.2v2.6a.65.65 0 0 0 1.3 0v-2"/><path d="M2.5 19.6h19"/>',
  glove: '<path d="M7 15V9.5A6 6 0 0 1 13 3.5h.8a5.7 5.7 0 0 1 5.7 5.7V12a5.5 5.5 0 0 1-5.5 5.5H9"/><path d="M7 11.2c-1.6 0-2.8 1.1-2.8 2.6S5.4 16.4 7 16.4h4.2"/><path d="M7.5 17.5h9v3.6h-9z"/><path d="M10.5 7.5c1.8.9 4 .9 5.6-.2"/>',
  belt: '<path d="M2 9.5h3.5M2 14.5h3.5M18.5 9.5H22M18.5 14.5H22"/><path d="M5.5 8.5h2.6v7H5.5zM15.9 8.5h2.6v7h-2.6z"/><ellipse cx="12" cy="12" rx="4.2" ry="5"/><path d="m12 9.6.8 1.6 1.8.2-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.2z"/>',
  whistle: '<path d="M12.6 2.5h6.8l-2.3 7.6h-2.2z" fill="#e2cfe0"/><path d="M16 2.5v7.6"/><circle cx="16" cy="14.6" r="4.4"/><path d="m16 12.4.7 1.4 1.5.2-1.1 1.1.3 1.5-1.4-.8-1.4.8.3-1.5-1.1-1.1 1.5-.2z" stroke-width="1.2"/><circle cx="6.2" cy="17.6" r="3"/><path d="M6.2 14.6H2v2.5h1.2"/><circle cx="6.2" cy="17.6" r=".8" fill="currentColor"/><path d="M8.8 15.8c.4-2.3 1-4 2.2-5.4" stroke-dasharray="1 1.4"/>',
  family: '<path d="M12 14.6s-8-4.4-8-9.6A3.9 3.9 0 0 1 12 3.5a3.9 3.9 0 0 1 8 1.5c0 5.2-8 9.6-8 9.6z"/><g stroke-width="1.2"><circle cx="10.3" cy="6.9" r="1.3"/><path d="M8 11.2a2.3 2.3 0 0 1 4.6 0"/><circle cx="14.3" cy="8.9" r=".9"/><path d="M13.1 11.5a1.2 1.2 0 0 1 2.4 0"/></g><g stroke-width="1.3"><circle cx="5.5" cy="17.6" r="1.1"/><path d="M3.5 21.6a2 2 0 0 1 4 0"/><circle cx="12" cy="17.6" r="1.1"/><path d="M10 21.6a2 2 0 0 1 4 0"/><circle cx="18.5" cy="17.6" r="1.1"/><path d="M16.5 21.6a2 2 0 0 1 4 0"/></g>',
  pennant: '<path d="M3 2.5v19"/><path d="M3 3.2 21.5 9 3 14.8z"/><path d="M4.7 6.4v1.9c0 .7.6 1.2 1.3 1.2s1.3-.5 1.3-1.2V6.4M6 6v6.4" stroke-width="1.1"/><text x="8.6" y="10.1" font-size="2.9" font-family="Arial,sans-serif" font-weight="700" fill="currentColor" stroke="none">UCSD</text><path d="M6.5 18.2c1.1-1 2.2-1 3.3 0s2.2 1 3.3 0 2.2-1 3.3 0 2.2 1 3.3 0M9 21c.9-.8 1.8-.8 2.7 0s1.8.8 2.7 0 1.8-.8 2.7 0"/>'
};
// Chapter 2 (The Squad Cup) doodles, added Dec 2, 2026.
Object.assign(DOODLES, {
  car: '<path d="M3.5 15.5v-3.2l2-4.3h9.8l3.2 4.3h1.6a1.4 1.4 0 0 1 1.4 1.4v1.8z"/><circle cx="7.5" cy="16" r="1.9"/><circle cx="16.8" cy="16" r="1.9"/><path d="M6.8 12.3h10.4M11 8v4.3"/>',
  magnifier: '<circle cx="10" cy="10" r="5.8"/><path d="m14.4 14.4 5.6 5.6"/><path d="M7.4 8.6a3 3 0 0 1 2.4-1.6"/>',
  chair: '<path d="M7 3.5h9.5l-1.2 7.5H8.2z"/><path d="M5.5 11h12.5M8 11l-2.2 9.5M16 11l2.2 9.5M7.2 16h9.6"/>',
  trophy: '<path d="M7.5 4h9v4.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.5H4.6c0 2.6 1.3 4.3 3.4 4.6M16.5 5.5h2.9c0 2.6-1.3 4.3-3.4 4.6"/><path d="M12 13v3.6M8.6 20.5h6.8l-.8-3.9H9.4z"/>',
  camera: '<path d="M3.5 8.5a1.5 1.5 0 0 1 1.5-1.5h2.6l1.5-2.2h5.8l1.5 2.2H19a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5z"/><circle cx="12" cy="12.8" r="3.6"/><path d="M17.2 9.6h.6"/>',
  map: '<path d="M3.5 6.2 9 4l6 2.2 5.5-2.2v13.8L15 20l-6-2.2-5.5 2.2z"/><path d="M9 4v13.8M15 6.2V20" stroke-dasharray="1.6 1.6"/><path d="m16.4 10.6 2.4 2.4m0-2.4-2.4 2.4"/>',
  check: '<path d="m4.5 12.5 4.6 4.6 10.4-11"/>'
});
const doodle = (name, cls) => DOODLES[name] ? `<svg class="doodle${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${DOODLES[name]}</svg>` : '';
const innerSquad = () => (Array.isArray(content.innerSquad) ? content.innerSquad : []).filter(s => s && /^[a-z]+$/.test(String(s.id)) && s.name && PHOTO_ID.test(String(s.photo)));
const spotPortrait = s => photoList().find(p => p.id === s.photo && p.portrait); // the person's own portrait, only if the gallery has it
const spotShown = () => innerSquad().filter(spotPortrait);
const spotFor = photoId => spotShown().find(s => s.photo === photoId);
const spotRole = s => String(s.title || s.focus || ''); // an official title, or an area of work
const spotAka = s => `AKA ${escapeHTML(s.aka)}${s.emoji ? ` <span aria-hidden="true">${escapeHTML(s.emoji)}</span>` : ''}`;
function spotCard(s) {
  const src = photoThumbs.get(s.photo);
  const role = spotRole(s);
  return `<li><button type="button" class="spot-card" data-spotlight="${escapeHTML(s.id)}" aria-label="${escapeHTML(`Open spotlight: ${s.name}${role ? ', ' + role : ''}`)}">
    <span class="photo-thumb spot-photo${src ? '' : ' loading'}" data-photo-thumb="${escapeHTML(s.photo)}">${src ? `<img src="${escapeHTML(src)}" alt="" loading="lazy">` : ''}</span>
    ${doodle((s.doodles || [])[0], 'spot-sticker')}<span class="spot-name">${escapeHTML(s.name)}</span>${role ? `<span class="spot-role">${escapeHTML(role)}</span>` : ''}${s.aka ? `<span class="spot-aka">${spotAka(s)}</span>` : ''}<span class="spot-open">Open spotlight</span></button></li>`;
}
function innerSquadSection() {
  const list = spotShown(); if (!list.length || photoQuery) return ''; // a search shows just the matching portraits
  return `<section class="inner-squad" aria-labelledby="inner-squad-title">
    <header class="is-head"><h4 class="is-title" id="inner-squad-title">The Inner Squad</h4><p class="is-sub">The people behind the people.</p></header>
    <ul class="is-grid">${list.map(spotCard).join('')}</ul>
    <p class="is-jump"><button type="button" class="text-button" data-yb-jump="all">Jump to all portraits</button></p>
  </section>
  <h4 class="yb-all" id="yb-all" tabindex="-1">Everyone, A to Z</h4>`;
}
const spotList = (label, items) => Array.isArray(items) && items.length ? `<section class="spot-list"><h3>${escapeHTML(label)}</h3><ul>${items.map(x => `<li>${escapeHTML(x)}</li>`).join('')}</ul></section>` : '';
function openSpotlight(id) {
  const list = spotShown(), i = list.findIndex(s => s.id === id), s = list[i]; if (!s) return;
  const n = list.length, prev = list[(i - 1 + n) % n], next = list[(i + 1) % n], first = s.name.split(' ')[0], src = photoThumbs.get(s.photo), alt = 'Portrait of ' + s.name;
  modal.classList.toggle('spread', true); title.textContent = s.name;
  if (modal.open && opener && opener.classList && opener.classList.contains('spot-card')) opener = document.querySelector?.(`.spot-card[data-spotlight="${CSS.escape(s.id)}"]`) || opener; // closing returns to this person's card
  body.innerHTML = `<article class="spot-spread${s.simple ? ' simple' : ''}" data-spread="${escapeHTML(s.id)}">
    <div class="spot-left">
      <figure class="spot-portrait"><div class="spot-frame${src ? '' : ' loading'}" data-spot-full="${escapeHTML(s.photo)}">${src ? `<img src="${escapeHTML(src)}" alt="${escapeHTML(alt)}">` : ''}</div><figcaption>${escapeHTML(first)}</figcaption></figure>
    </div>
    <div class="spot-right">
      <p class="spot-fullname" aria-hidden="true">${escapeHTML(s.name)}</p>${spotRole(s) ? `<p class="spot-role">${escapeHTML(spotRole(s))}</p>` : ''}
      ${s.about ? `<p class="spot-about">${escapeHTML(s.about)}</p>` : ''}
      ${s.aka ? `<p class="spot-aka">${spotAka(s)}</p>` : ''}
      ${s.headline ? `<p class="spot-headline">${escapeHTML(s.headline)}</p>` : ''}
      ${(s.story || []).map(t => `<p class="spot-story">${escapeHTML(t)}</p>`).join('')}
      ${Array.isArray(s.timeline) && s.timeline.length ? `<ol class="spot-timeline" aria-label="${escapeHTML(first + '’s path')}">${s.timeline.map(t => `<li>${escapeHTML(t)}</li>`).join('')}</ol>` : ''}
      ${s.simple ? '' : spotList('Details', s.details) + spotList('Highlights', s.highlights) + spotList('Fun facts', s.fun)}
      ${s.note ? `<aside class="spot-note" aria-label="A note from the yearbook committee"><p>“${escapeHTML(s.note)}”</p><p class="spot-note-by">— the yearbook committee</p></aside>` : ''}
      <p class="spot-thanks">Thank you, ${escapeHTML(first)}! <span class="spot-thanks-by">— the Squad</span></p>
    </div>
    ${(s.doodles || []).slice(0, 7).map((d, k) => doodle(d, 'spot-d spot-d' + (k + 1))).join('')}</article>
    <div class="button-row photo-nav spot-nav"><button type="button" class="button secondary" data-spotlight="${escapeHTML(prev.id)}" data-spot-step="prev" aria-label="${escapeHTML('Previous spotlight: ' + prev.name)}">Previous</button><span class="photo-pos">${i + 1} of ${n}</span><button type="button" class="button secondary" data-spotlight="${escapeHTML(next.id)}" data-spot-step="next" aria-label="${escapeHTML('Next spotlight: ' + next.name)}">Next</button></div>`;
  showModal();
  photoFull(s.photo).then(d => {
    const frame = document.querySelector?.(`[data-spot-full="${CSS.escape(s.photo)}"]`); if (!frame || !modal.open) return; // still this spread
    frame.classList.remove('loading'); if (d && d.ok && /^data:image\/(jpeg|png|webp);base64,/.test(String(d.src))) frame.innerHTML = `<img src="${escapeHTML(d.src)}" alt="${escapeHTML(alt)}">`;
  }).catch(() => document.querySelector?.('[data-spot-full]')?.classList.remove('loading'));
}
// The larger view of a photo, as image data (the same request the photo view uses).
async function photoFull(id) {
  const coord = isCoord() ? storageGet(COORD_CODE_KEY) || '' : '', key = LOCKED() ? '' : mentorKey();
  return (await fetch(`${publicUrl(content.uploadEndpoint)}?action=photo-full&id=${encodeURIComponent(id)}${key ? '&key=' + encodeURIComponent(key) : ''}${coord ? '&coord=' + encodeURIComponent(coord) : ''}`)).json();
}
function photoNeighbors(id) {
  const list = photoInView(photoList()).filter(p => photoMatches(p, photoQuery));
  const i = list.findIndex(p => p.id === id); return { list, i, prev: list[i - 1], next: list[i + 1] };
}
async function openPhoto(id) {
  const { list, i, prev, next } = photoNeighbors(id), p = list[i]; if (!p) return;
  if (modal.open && opener && opener.dataset && opener.dataset.photo && opener.dataset.photo !== id) { // Previous/Next: closing returns to this photo, in the same part of the page
    const near = opener.closest && opener.closest('section, #photo-grid'), cards = [...(document.querySelectorAll?.(`#photo-grid [data-photo="${CSS.escape(id)}"]`) || [])];
    opener = cards.find(c => near && near.contains(c)) || cards[0] || opener;
  }
  const spot = p.portrait ? spotFor(p.id) : null; modal.classList.toggle('spread', false);
  title.textContent = spot ? spot.name : p.portrait ? photoName(p) : p.caption ? (p.caption.length > 60 ? p.caption.slice(0, 57).trim() + '…' : p.caption) : photoLabel(p.category);
  const when = p.date ? fmt(p.date, { month:'short', day:'numeric', year:'numeric' }) : '';
  const usage = PHOTO_USAGE[p.usage] || PHOTO_USAGE['community-archive']; // approval for the gallery never clears a photo for content
  const alt = p.portrait ? 'Portrait of ' + photoName(p) : p.alt || p.caption || photoLabel(p.category);
  // In Chapter 2 the region is the channel a photo was posted in, not a team: show the verified team, or nothing.
  const region = photoFilter === 'squad-cup' && content.squadCup ? (cupTeams().find(t => t.id === cupTeamOf(p)) || {}).name || '' : p.region;
  const facts = spot ? [photoLabel(p.category), 'The Inner Squad'] : p.portrait ? [photoLabel(p.category), 'Profile photo from the Tot Squad Hub', region] : [p.by ? 'Shared by ' + p.by : '', photoLabel(p.category), region, when]; // a portrait: the Specialist's own Hub photo, no story added
  body.innerHTML = `<figure class="photo-view${p.portrait ? ' portrait' : ''}"><div class="photo-frame loading" data-photo-full="${escapeHTML(p.id)}">${photoThumbs.has(p.id) ? `<img src="${escapeHTML(photoThumbs.get(p.id))}" alt="${escapeHTML(alt)}">` : ''}</div>
    <figcaption>${p.caption && !p.portrait ? `<p>${escapeHTML(p.caption)}</p>` : ''}<p class="photo-facts">${escapeHTML(facts.filter(Boolean).join(' · '))}</p>${spot ? `<p><button type="button" class="text-button" data-spotlight="${escapeHTML(spot.id)}">Read ${escapeHTML(spot.name.split(' ')[0])}’s spotlight</button></p>` : ''}<p class="photo-usage">${escapeHTML(usage)}</p></figcaption></figure>
    <div class="button-row photo-nav"><button type="button" class="button secondary" data-photo="${escapeHTML(prev ? prev.id : '')}"${prev ? '' : ' disabled'}>Previous</button><span class="photo-pos">${i + 1} of ${list.length}</span><button type="button" class="button secondary" data-photo="${escapeHTML(next ? next.id : '')}"${next ? '' : ' disabled'}>Next</button><span data-photo-original></span></div>`;
  showModal();
  try {
    const d = await photoFull(p.id);
    const frame = document.querySelector?.(`[data-photo-full="${CSS.escape(p.id)}"]`); if (!frame || !modal.open) return; // still showing this photo
    frame.classList.remove('loading');
    if (d && d.ok && /^data:image\/(jpeg|png|webp);base64,/.test(String(d.src))) frame.innerHTML = `<img src="${escapeHTML(await turnSrc(d.src, photoTurn(p.id)))}" alt="${escapeHTML(alt)}">`;
    const orig = publicUrl(d && d.original), slot = document.querySelector?.('[data-photo-original]');
    if (slot && orig && !LOCKED()) slot.innerHTML = externalLink(orig, 'Open original in Drive', 'text-button');
  } catch { document.querySelector?.('[data-photo-full]')?.classList.remove('loading'); }
}
// Who's sharing: the same three ways as B-roll (contributorFieldHTML). Every photo waits for a coordinator either way.
function openPhotoUpload(d = {}) {
  title.textContent = 'Add photos';
  const savedName = storageGet(UPLOAD_NAME_KEY) || '';
  uploadMode = contributorMode(d);
  body.innerHTML = `<p>${onBehalf() ? 'Send photos for someone else. They’re credited to the name you type, marked as sent by you, and a coordinator checks every photo before it joins the Photo Bucket.' : 'Share a Squad moment. A coordinator checks every photo before it joins the Photo Bucket.'}</p>
    <form id="photo-form" novalidate>${contributorFieldHTML(uploadMode, savedName, 'Photos')}
      <label for="up-cat">Category</label>
      <select id="up-cat" required><option value="">Choose a category</option>${PHOTO_CATS.map(c => `<option value="${escapeHTML(c.id)}"${has('#photo-grid') && photoFilter === c.id ? ' selected' : ''}>${escapeHTML(c.label)}</option>`).join('')}</select>
      <label for="up-caption">Caption <span class="quiet">(optional)</span></label>
      <textarea id="up-caption" maxlength="300" rows="2" placeholder="What’s happening, and where?"></textarea>
      <label for="up-files">Photos</label>
      <input id="up-files" type="file" accept="image/jpeg,image/png,image/heic,image/heif,image/webp" multiple required>
      <p class="quiet">JPEG, PNG or HEIC, up to 25 MB each.</p>
      <label class="check agree"><input type="checkbox" id="up-agree">I took these photos, or the person who did said I can share them.</label>
      <label class="check agree"><input type="checkbox" id="up-consent">Everyone pictured agreed to be in the Squad’s photo archive. No shoppers, babies’ faces, client names, registries or order details.</label>
      <p class="quiet">Photos join the community archive. Using one in a Reel, marketing or the website needs a separate OK from a coordinator.</p>
      <ul class="upload-list" id="upload-list" aria-live="polite"></ul>
      <div class="form-actions"><button class="button" type="submit" id="up-go">Send for review</button></div>
    </form>`;
  $('#photo-form').onsubmit = ev => { ev.preventDefault(); runPhotoUpload(); };
  wireContributor(savedName, () => openPhotoUpload({ open: true }));
  showModal();
}
async function runPhotoUpload() {
  const who = contributorFromForm(), name = who.name || '', category = $('#up-cat').value, caption = $('#up-caption').value.trim();
  const files = [...($('#up-files').files || [])], list = $('#upload-list'), go = $('#up-go');
  status.textContent = '';
  if (who.error) { status.textContent = who.error; $(who.focus).focus(); return; }
  if (!category) { status.textContent = 'Choose a category.'; $('#up-cat').focus(); return; }
  const box = ['#up-agree', '#up-consent'].find(b => !$(b).checked); if (box) { status.textContent = 'Check both permission boxes first.'; $(box).focus(); return; }
  if (!files.length) { status.textContent = 'Choose at least one photo.'; $('#up-files').focus(); return; }
  const bad = files.find(f => !/^image\//.test(f.type || 'image/heic') || f.size > 25 * 1024 ** 2);
  if (bad) { status.textContent = `${bad.name} can’t be added. Use photos up to 25 MB.`; return; }
  go.disabled = true; go.textContent = 'Sending…';
  list.innerHTML = files.map((f, i) => `<li id="up-${i}"><span>${escapeHTML(f.name)} <small>${sizeLabel(f.size)}</small></span><progress max="1" value="0"></progress><small class="up-state">Waiting</small></li>`).join('');
  let done = 0;
  for (const [i, f] of files.entries()) {
    const row = $('#up-' + i), bar = row.querySelector('progress'), state = row.querySelector('.up-state');
    try {
      state.textContent = 'Starting';
      const start = await uploadRequest({ action:'photo-start', name, category, caption, agreed: true, consent: true, ...(onBehalf() ? { onBehalf: true } : {}), fileName: f.name, type: f.type || 'image/heic', size: f.size, origin: location.origin }); // signed in: the script credits the account from the key
      if (!start.ok) { state.textContent = start.error || 'Couldn’t start'; row.classList.add('failed'); continue; }
      if (LOCKED()) storageSet(UPLOAD_NAME_KEY, name); // remembered only when it's someone's own name, typed signed out
      await putFile(start.uploadUrl, f, p => { bar.value = p; state.textContent = Math.round(p * 100) + '%'; });
      bar.value = 1; state.textContent = 'Sent'; row.classList.add('done'); done++;
    } catch { state.textContent = 'Upload stopped. Check your connection and try again.'; row.classList.add('failed'); }
  }
  go.disabled = false; go.textContent = 'Send more';
  if (done) { $('#up-files').value = ''; status.innerHTML = SIMULATED() ? `${simulatedNote()}${done} of ${files.length} test ${files.length === 1 ? 'photo' : 'photos'} accepted by the test backend.` : `${done === files.length ? 'Thank you!' : `${done} of ${files.length} sent.`} A coordinator will review ${done === 1 ? 'it' : 'them'} before ${done === 1 ? 'it shows' : 'they show'} in the Photo Bucket.${has('#photo-grid') ? '' : ` <a class="text-button" href="${escapeHTML(pageUrl('photos.html'))}">Explore the Photo Bucket</a>`}`; }
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    const sp = t.closest('[data-spotlight]'); if (sp) { e.preventDefault(); if (!modal.open) opener = sp; const step = sp.dataset.spotStep; openSpotlight(sp.dataset.spotlight); if (step) document.querySelector(`.spot-nav [data-spot-step="${step}"]`)?.focus(); return; }
    const ph = t.closest('[data-photo]'); if (ph && ph.dataset.photo) { e.preventDefault(); if (!modal.open) opener = ph; openPhoto(ph.dataset.photo); return; }
    const sbJump = t.closest('a[data-sb-link]'); if (sbJump) { e.preventDefault(); sbRemember(sbJump.dataset.sbLink); sbFollow('#' + sbJump.dataset.sbLink, true); return; } // a section of this chapter
    const cat = t.closest('[data-photo-cat]'); if (cat) { photoFilter = cat.dataset.photoCat; photoSection = ''; photoShown = PHOTO_PAGE; renderPhotos(); sbRemember(photoFilter); document.querySelector(`[data-photo-cat="${CSS.escape(photoFilter)}"]`)?.focus(); return; }
    const ct = t.closest('[data-cup-team]'); if (ct) { cupTeam = cupTeam === ct.dataset.cupTeam ? '' : ct.dataset.cupTeam; const was = ct.dataset.cupTeam; renderPhotos(); (document.querySelector(`.cup-sticker[data-cup-team="${CSS.escape(was)}"]`) || document.querySelector('.cup-sticker'))?.focus(); return; }
    const fl = t.closest('[data-clue-flip]'); if (fl) { const li = fl.closest('.hunt-clue'), env = li?.querySelector('.hunt-env') || fl, open = env.getAttribute('aria-expanded') !== 'true', back = document.getElementById(fl.getAttribute('aria-controls')); env.setAttribute('aria-expanded', String(open)); if (back) back.hidden = !open; li?.classList.toggle('is-open', open); if (!open && fl !== env) env.focus(); return; }
    if (t.closest('[data-cup-cheer]')) { cupCheer(t.closest('[data-cup-cheer]')); return; }
    const br = t.closest('[data-cup-browse]'); if (br) { photoFilter = 'all'; photoQuery = br.dataset.cupBrowse; $('#photo-search').value = photoQuery; photoShown = PHOTO_PAGE; renderPhotos(); document.getElementById('photo-gallery')?.scrollIntoView?.({ block: 'start' }); $('#photo-search').focus({ preventScroll: true }); return; }
    const jump = t.closest('[data-yb-jump]'); if (jump) { const h = document.getElementById?.('yb-' + (jump.dataset.ybJump === '#' ? 'other' : jump.dataset.ybJump)); if (h) { h.scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' }); h.focus({ preventScroll: true }); } return; }
    if (t.closest('[data-photo-more]')) { const first = photoShown; photoShown += PHOTO_PAGE; renderPhotos(); document.querySelectorAll('.photo-card')[first]?.focus(); return; }
    if (t.closest('[data-photo-clear]')) { photoQuery = ''; $('#photo-search').value = ''; renderPhotos(); $('#photo-search').focus(); return; }
    if (t.closest('[data-photo-retry]')) { loadPhotos(true); return; }
    const rf = t.closest('[data-photo-refresh]');
    if (rf) { rf.disabled = true; rf.textContent = 'Refreshing…'; uploadRequest({ action:'admin-photos', coordKey: storageGet(COORD_CODE_KEY) || '', coordName: storageGet(UPLOAD_NAME_KEY) || 'Coordinator' }).then(d => { photoRefreshed = d || {}; }, () => { photoRefreshed = {}; }).finally(() => { photoThumbs.clear(); photoAsked.clear(); loadPhotos(true); }); }
  });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'photo-search') { clearTimeout(renderPhotos.t); renderPhotos.t = setTimeout(() => { photoQuery = e.target.value.trim().slice(0, 60); photoShown = PHOTO_PAGE; renderPhotos(); }, 180); } });
  document.addEventListener('keydown', e => { if (!modal || !modal.open || !document.querySelector('.spot-spread') || !/^Arrow(Left|Right)$/.test(e.key) || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; e.preventDefault(); const step = e.key === 'ArrowLeft' ? 'prev' : 'next', b = document.querySelector(`.spot-nav [data-spot-step="${step}"]`); if (b) { openSpotlight(b.dataset.spotlight); document.querySelector(`.spot-nav [data-spot-step="${step}"]`)?.focus(); } }); // the Inner Squad spread
  document.addEventListener('keydown', e => { if (!modal || !modal.open || !document.querySelector('[data-photo-full]') || !/^Arrow(Left|Right)$/.test(e.key) || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; const b = document.querySelectorAll('.photo-nav [data-photo]')[e.key === 'ArrowLeft' ? 0 : 1]; if (b && !b.disabled) { e.preventDefault(); openPhoto(b.dataset.photo); } });
}

/* Landing page: Wanted shots (B-roll). Three shots from the B-roll page's list, plus "something else useful".
   The cards are examples only: Submit B-roll opens the usual form, and nothing records which shot a clip is for. */
const WANTED_OTHER = { title:'Something else useful', tip:'Gear, aisles or a quick demo.', art:'gearDemo', still:'images/broll-wanted-gear.jpg', stillCaption:'Stroller display · Kristin' };
function renderWanted() {
  const shots = (content.brollWanted || []).filter(w => w && w.tip).slice(0,3).concat(WANTED_OTHER);
  $('#wanted-shots').innerHTML = shots.map(w => {
    const src = imageUrl(w.still), cap = w.stillCaption || ''; // each card's own still from the B-Roll Library (Dec 16, 2026)
    const still = src ? `<figure class="shot-still"><img src="${escapeHTML(src)}" alt="${escapeHTML((cap.split(' · ')[0] || w.title) + ' — library reference still')}" loading="lazy" width="640" height="480"><figcaption>Library still · ${escapeHTML(cap)}</figcaption></figure>` : '';
    return `<li class="shot tint-${w.category ? brollTint(w.category) : 'linen'}">${still}<h3>${escapeHTML(w.title)}</h3><p>${escapeHTML(w.tip)}</p></li>`;
  }).join('');
  if (has('#wanted-actions')) $('#wanted-actions').innerHTML = `${uploadButton('Submit B-roll','broll')}<a class="text-button" href="${escapeHTML(pageUrl('b-roll.html'))}#most-wanted" data-tool-page="b-roll.html#most-wanted" data-label="B-roll library">See wanted shots</a>`;
}

/* Hero: the three newest published Reel covers, fanned like phones. */
function renderHero() {
  const covers = publishedProjects().filter(p => imageUrl(p.thumbnail)).slice(0,3);
  $('#hero-reels').innerHTML = covers.map((p,i) => `<a class="hero-reel r${i}" href="${escapeHTML(publicUrl(p.publishedReelUrl))}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML('Watch '+p.title+' on Instagram')}"><img src="${escapeHTML(imageUrl(p.thumbnail))}" alt=""></a>`).join('');
  document.querySelectorAll?.('[data-broll-submit]').forEach(b => { if (!UPLOAD_ON()) b.outerHTML = uploadButton('Submit B-roll','broll'); });
  const second = $('#hero-secondary');
  if (second && openProjects().length) { second.textContent = 'See what’s casting'; second.href = '#casting'; second.removeAttribute?.('data-tool-page'); }
}
function renderWeek() {
  const events = content.recurringEvents || [];
  $('#week-events').innerHTML = events.length ? events.map(e => {
    const weekly = Number.isInteger(e.weekday) && e.weekday >= 0 && e.weekday <= 6;
    const next = weekly ? nextOccurrence(e.weekday) : '';
    const when = weekly ? `<time datetime="${next}">${next === today() ? 'Today' : fmt(next,{weekday:'short',month:'short',day:'numeric'})}</time>` : escapeHTML(e.scheduleNote || 'Schedule to come');
    return `<div class="event"><div class="event-head"><strong>${escapeHTML(e.title)}</strong><span class="event-when">${when}</span></div>${weekly ? `<p>Every ${WEEKDAYS[e.weekday]}${e.time ? ' · '+escapeHTML(e.time) : ''}</p>` : ''}${e.description ? `<p>${escapeHTML(e.description)}</p>` : ''}${externalLink(e.url,'RSVP in Events','text-button')}</div>`;
  }).join('') : '<p class="quiet">Recurring Squad events will appear here.</p>';
}

function renderWays() {
  $('#ways').innerHTML = (content.waysOfWorking || []).map(w => `<li><strong>${escapeHTML(w.title)}</strong>${w.text ? `<span>${escapeHTML(w.text)}</span>` : ''}${byline(w) ? `<small>${escapeHTML(byline(w))}</small>` : ''}</li>`).join('');
}

function renderDeadlines() {
  const deadlines = [...content.activeCollaborations.filter(p => p.status !== 'published').map(p => ({id:p.id,title:p.title,date:p.submissionDeadline,url:p.discussionUrl})), ...content.upcomingDeadlines].filter(d => upcoming(d.date)).sort((a,b) => a.date.localeCompare(b.date));
  const unique = deadlines.filter((d,i) => deadlines.findIndex(x => x.id === d.id && x.date === d.date) === i);
  $('#deadlines').innerHTML = unique.length ? unique.map(d => `<div class="deadline-item"><strong>${escapeHTML(d.title)}</strong><time datetime="${d.date}">${dateLabel(d.date)} · ${escapeHTML(content.timeZone)}</time>${externalLink(d.url,'View details','text-button')}</div>`).join('') : '';
  if (has('#deadlines-box')) $('#deadlines-box').hidden = !unique.length; // no empty box beside This week
}

const TOOL_ICON = { frame:'🖼️', heart:'💜', palette:'🎨', spark:'✨', check:'✅', upload:'📤', film:'🎬', board:'📋', calendar:'📅', draft:'📝', bulb:'💡', wave:'👋' };
// One line-icon style for toolkit and resource tiles (24px, 1.8 stroke, like ICON). Emoji stay only as a fallback for custom resources.
const LINE = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const TOOL_LINE = {
  frame: LINE('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 16l4.5-4.5 3.5 3.5 2.5-2.5L20 18"/><circle cx="15.5" cy="8.5" r="1.5"/>'),
  heart: LINE('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  palette: LINE('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-1.2-1-1.5-1-2.6 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.4 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>'),
  spark: LINE('<path d="M12 3c.7 5 2.3 7.3 7 9-4.7 1.7-6.3 4-7 9-.7-5-2.3-7.3-7-9 4.7-1.7 6.3-4 7-9z"/>'),
  check: LINE('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>'),
  upload: LINE('<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>'),
  film: LINE('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>'),
  board: LINE('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>'),
  calendar: LINE('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
  draft: LINE('<path d="M14 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z"/><path d="M14 4v5h5M9 13h6M9 17h4"/>'),
  bulb: LINE('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>'),
  wave: LINE('<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V6.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.5A5.5 5.5 0 0 1 6 17.5L4.3 14a1.5 1.5 0 0 1 2.6-1.5L8 14"/>')
};
// Toolkit: everything opens inside the Creators Club (panels or pages in this site), never an outside link.
function toolkitItems() {
  return [
    { label:'Brand & voice', action:'brand', desc:'Colors, fonts and how we sound', icon:'palette' },
    { label:'Starter guide', action:'guide', desc:'Plan a Reel and feel at home on camera', icon:'spark' },
    { label:'Before you share', action:'checklist', desc:'A thoughtful final check before you post', icon:'check' },
    ...(publicUrl(content.socialTemplatesUrl) ? [{ label:'Social templates', action:'templates', desc:'Tot Squad’s Canva posts, ready for your photo', icon:'frame' }] : []),
    { label:'Creators Club guidelines', action:'guidelines', desc:'Our purpose, expectations and community', icon:'heart' },
    ...(UPLOAD_ON() ? [{ label:'Upload clips', action:'upload', dest:'collab', desc:'Send footage straight to the Squad’s Drive', icon:'upload' }] : []),
    { label:'Idea Bank', page:'ideas.html', desc:'Every Squad idea, ready to lead or build on', icon:'bulb' },
    { label:'B-roll library', page:'b-roll.html', desc:'Add clips anytime; members open them in Drive', icon:'film' },
    { label:'Photo Bucket', page:'photos.html', desc:'Browse and share Squad moments from across the country.', icon:'frame' },
    // New applications: in Coordinator tools only (Release 2, Dec 9, 2026; Applications is its first tab), not a tile here.
    ...(content.resources || []).filter(r => r && r.label && (r.page || r.action)),
    { label:'My work', action:'my-ideas', desc:'Your projects, ideas, casting calls and drafts', icon:'draft' } // My ideas until Dec 8, 2026
  ];
}
function toolTile(r) {
  const inner = `<span class="tool-icon" aria-hidden="true">${TOOL_LINE[r.icon] || TOOL_ICON[r.icon] || '📌'}</span><span class="tool-text"><strong>${escapeHTML(r.label)}</strong>${r.desc ? `<span>${escapeHTML(r.desc)}</span>` : ''}</span>`;
  return r.page ? `<a class="tool" href="${escapeHTML(pageUrl(r.page))}" data-tool-page="${escapeHTML(r.page)}" data-label="${escapeHTML(r.label)}">${inner}</a>`
    : `<button type="button" class="tool" data-action="${escapeHTML(r.action)}"${r.dest ? ` data-dest="${escapeHTML(r.dest)}"` : ''}>${inner}</button>`;
}
// The three guides anyone can read on the landing page, no password.
const PUBLIC_GUIDES = ['brand','guide','checklist','templates','guidelines'];
const PUBLIC_PAGES = ['b-roll.html', 'photos.html']; // the Idea Bank is for signed-in creators
const isPublicTool = r => PUBLIC_GUIDES.includes(r.action) || PUBLIC_PAGES.includes(r.page);
// Public resource tiles show a small preview of what's inside instead of an icon.
const SWATCHES = ['#875782', '#f3eaf1', '#6fc9ba', '#f8f1e9'];
const GUIDE_PREVIEW = {
  brand: () => `<span class="pv pv-brand" aria-hidden="true"><span class="pv-swatches">${SWATCHES.map(c => `<i style="background:${c}"></i>`).join('')}</span><span class="pv-type"><b>Aa</b><span>Aa</span></span></span>`,
  guide: () => `<span class="pv pv-story" aria-hidden="true">${svgArt('0 0 180 60', `<rect x="6" y="6" width="48" height="48" rx="6" fill="#fff"/><circle cx="30" cy="26" r="8" fill="#fff"/><path d="M20 44q10-8 20 0M40 14l6-4M44 20h6" stroke-width="2.5"/><rect x="66" y="6" width="48" height="48" rx="6" fill="#fff"/><rect x="80" y="18" width="20" height="26" rx="4"/><path d="M84 18v-4h12v4" stroke-width="2.5"/><rect x="126" y="6" width="48" height="48" rx="6" fill="#fff"/><path d="M150 42c-8-5-12-9-12-13 0-3 2-5 5-5 3 0 5 2 7 4 2-2 4-4 7-4 3 0 5 2 5 5 0 4-4 8-12 13z" fill="currentColor" stroke="none"/>`)}</span>`,
  checklist: () => `<span class="pv pv-check" aria-hidden="true">${svgArt('0 0 180 60', [10, 26, 42].map((y, i) => `<rect x="50" y="${y - 6}" width="12" height="12" rx="3" fill="#fff" stroke-width="2.5"/><path d="M53 ${y}l2.5 2.5 4.5-5" stroke-width="2.5"/><path d="M70 ${y}h${[60, 46, 54][i]}" stroke-width="4"/>`).join(''))}</span>`,
  templates: () => `<span class="pv pv-templates" aria-hidden="true">${svgArt('0 0 180 60', `<rect x="20" y="4" width="42" height="52" rx="4" fill="#fff"/><circle cx="41" cy="22" r="9" stroke-width="2.5"/><path d="M30 40h22M33 47h16" stroke-width="2.5"/><rect x="69" y="4" width="42" height="52" rx="4" fill="#fff"/><path d="M78 20q0-6 6-7M88 20q0-6 6-7" stroke-width="3"/><path d="M78 32h24M78 39h20M78 46h14" stroke-width="2.5"/><rect x="118" y="4" width="42" height="52" rx="4" fill="#fff"/><rect x="123" y="12" width="14" height="22" rx="3" stroke-width="2.5"/><rect x="141" y="12" width="14" height="22" rx="3" stroke-width="2.5"/><path d="M128 44h22" stroke-width="2.5"/>`)}</span>`,
  guidelines: () => `<span class="pv pv-guidelines" aria-hidden="true">${svgArt('0 0 180 60', `<path d="M60 10h28v44H60q-6 0-6-6V16q0-6 6-6zM92 10h28q6 0 6 6v32q0 6-6 6H92z" fill="#fff" stroke-width="2.5"/><path d="M90 40c-6-4-9-7-9-10 0-2 2-4 4-4s3 1 5 3c2-2 3-3 5-3s4 2 4 4c0 3-3 6-9 10z" fill="currentColor" stroke="none"/>`)}</span>`,
  'b-roll.html': () => `<span class="pv pv-film" aria-hidden="true">${['broll-inside-target', 'broll-wagons', 'broll-halo'].map(n => `<img src="images/${n}.jpg" alt="" loading="lazy" width="54" height="80">`).join('')}</span>`,
  // Four small snapshots from the Photo Bucket (store display, Baby Concierge cards, a bouquet, a Squad pet: no faces
  // or names), saved as 160 px local copies so the homepage never loads the gallery.
  'photos.html': () => `<span class="pv pv-photos" aria-hidden="true">${[1, 2, 3, 4].map(n => `<img src="images/photo-bucket-${n}.jpg" alt="" loading="lazy" width="56" height="56">`).join('')}</span>`
};
function guideTile(r) {
  const pv = GUIDE_PREVIEW[r.action || r.page]; if (!pv) return toolTile(r);
  return toolTile(r).replace(/<span class="tool-icon"[^>]*>[\s\S]*?<\/span><span class="tool-text">/, `${pv()}<span class="tool-text">`).replace('class="tool"', 'class="tool tool-preview"');
}
/* The Squad Scrapbook (landing page; drafted Dec 1, finished Dec 2, 2026): a strip of Polaroid snapshots from the
   Photo Bucket that drifts slowly sideways and loops. The 15 photos are picked by hand (approved photos only: the
   preview endpoint serves nothing else, so a photo declined later just drops out). Their previews are the Photo
   Bucket's saved previews, asked for once the strip is on screen; nothing is copied into this repository. Until they
   arrive, or if they never do, the four still Polaroids in index.html stay. Each photo opens its chapter of the Photo
   Bucket, like the buttons above it. The strip moves only while it is on screen, loaded, not paused, not pointed at,
   not keyboard-focused, with no dialog open and motion allowed; otherwise the animation loop stops altogether. */
// ABC Kids Expo and Memory Lane photos (dr-) join the strip as soon as they're approved: it only shows approved photos.
const SCRAPBOOK_PHOTOS = [['sc-d575a4a1cdeb','welcome-hours'],['dr-8e9adddd5ce5','abc-arrival'],['sc-211e1eff97eb','flowers'],['sc-2b0cd2406708','memory-strip'],['sc-7b0119c34b55','meet-the-squad'],
  ['sc-6278552873b8','squad-pets'],['sc-d4425df9f962','scavenger-hunt'],['dr-f988f2560bf7','abc-sign'],['sc-3352ef61dd69','welcome-hours'],['sc-4a5acbc10f9c','meet-the-squad'],['sc-403f3a9a4b29','squad-pets'],
  ['sc-7b7fe662d306','memory-strip'],['sc-22a1a9e42ceb','meet-the-squad'],['sc-49a77d778006','squad-pets'],['dr-e94713147e89','abc-finds'],['sc-08db363ef23b','meet-the-squad'],['dr-00650e45a221','ml-march'],['sc-53743ce5531f','welcome-hours'],['sc-43a8f1fb430b','meet-the-squad'],['dr-e6ab3d9fb5f5','ml-boutique']]; // [Photo ID, its place in the scrapbook]
const REEL_SPEED = 0.028; // pixels a millisecond: about 28 a second
let reelState = 'idle', reelSrc = {}, scrapbookReel = null;
function reelSnap([id, cat], i, copy) { // cat: where the photo lives in the scrapbook (SB_ROUTES)
  const label = sbLabel(cat), tilt = [-2.4, 1.6, -1, 2.2, -1.6, 1][i % 6];
  // A copy (the second half, for the seamless loop) can be clicked but is hidden from screen readers and the Tab key.
  return `<a class="reel-snap" href="${escapeHTML(pageUrl('photos.html') + '#' + cat)}" data-tool-page="photos.html#${escapeHTML(cat)}" data-label="Photo Bucket" style="--tilt:${tilt}deg"${copy ? ' aria-hidden="true" tabindex="-1"' : ` aria-label="${escapeHTML(label)}: open in the Photo Bucket"`}><img src="${escapeHTML(reelSrc[id])}" alt="" decoding="async"><small>${escapeHTML(label)}</small></a>`;
}
function drawScrapbook() {
  const list = SCRAPBOOK_PHOTOS.filter(([id]) => reelSrc[id]), track = $('#scrapbook-track');
  track.innerHTML = list.map((p, i) => reelSnap(p, i)).join('') + list.map((p, i) => reelSnap(p, i, true)).join(''); // twice over, for a seamless loop
  $('#scrapbook-reel').classList.toggle('is-live', true);
  if (has('#scrapbook-pause')) $('#scrapbook-pause').hidden = reduceMotion();
  if (scrapbookReel) { scrapbookReel.measure(); scrapbookReel.wake(); }
}
async function loadScrapbook() {
  if (reelState !== 'idle' || typeof fetch !== 'function') return; reelState = 'loading';
  const ids = SCRAPBOOK_PHOTOS.map(([id]) => id), base = publicUrl(content.uploadEndpoint);
  const ask = part => fetch(`${base}?action=photo-thumbs&ids=${part.join(',')}`).then(r => r.json()).then(d => (d && d.thumbs) || {}).catch(() => ({}));
  const got = Object.assign({}, ...(await Promise.all([ask(ids.slice(0, 8)), ask(ids.slice(8))]))); // the endpoint takes 12 at a time
  Object.keys(got).forEach(id => { if (/^data:image\/(jpeg|png|webp);base64,/.test(String(got[id]))) reelSrc[id] = got[id]; });
  reelState = Object.keys(reelSrc).length >= 4 ? 'done' : 'failed';
  if (reelState === 'done') drawScrapbook(); else reelSrc = {}; // too few: the four still Polaroids stay, rather than a short loop
}
function watchScrapbook() { // the landing page's strip: previews asked for once it is on screen
  scrapbookReel = reelMotion(document.getElementById?.('scrapbook-reel'), document.getElementById?.('scrapbook-pause'), () => reelState === 'done', loadScrapbook) || scrapbookReel;
  if (!scrapbookReel && document.getElementById?.('scrapbook-reel')) loadScrapbook(); // no observer or animation frames: still photos, moved by hand
}
/* One motion engine for every moving Polaroid strip (the landing page's Squad Scrapbook and Chapter 2's memory strip).
   A strip is a scroller holding its photos twice over. It drifts only while it is on screen, ready, not paused, not
   pointed at, not keyboard-focused, with no dialog open, the tab visible and motion allowed; otherwise its animation
   loop stops altogether. A press, wheel or key holds it for 4 seconds; a hand scroll carries on from where it was left.
   The loop length is measured on drawing and resizing, never per frame. */
const REELS = new Set();
function reelMotion(box, btn, ready, onSeen) {
  if (!box || box.dataset.ready) return null; box.dataset.ready = '1';
  if (typeof IntersectionObserver !== 'function' || typeof requestAnimationFrame !== 'function') return null;
  let seen = false, hover = false, focused = false, paused = false, hold = 0, holdTimer, settle, pos = 0, last = 0, frame = 0;
  const r = { box, period: 0 };
  const moving = () => box.isConnected !== false && ready() && seen && !hover && !focused && !paused && !modal.open && !document.hidden && !reduceMotion() && performance.now() >= hold;
  const step = t => {
    frame = 0; if (!moving()) return; // stopped: nothing runs until something wakes it
    const dt = last ? Math.min(64, t - last) : 0; last = t;
    pos += dt * REEL_SPEED; if (r.period && pos >= r.period) pos -= r.period; box.scrollLeft = pos;
    frame = requestAnimationFrame(step);
  };
  r.wake = () => { if (!frame && moving()) { last = 0; pos = box.scrollLeft; frame = requestAnimationFrame(step); } };
  r.measure = () => { const t = box.firstElementChild, n = t ? t.children.length / 2 : 0; r.period = n ? t.children[n].offsetLeft - t.children[0].offsetLeft : 0; };
  const pause = () => { hold = performance.now() + 4000; pos = box.scrollLeft; clearTimeout(holdTimer); holdTimer = setTimeout(r.wake, 4010); }; // a person moved it: wait, then carry on
  new IntersectionObserver(es => { seen = es[es.length - 1].isIntersecting; if (seen) { onSeen?.(); r.wake(); } }).observe(box);
  box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  box.addEventListener('pointerleave', () => { hover = false; r.wake(); });
  box.addEventListener('focusin', e => { focused = !!e.target.matches?.(':focus-visible'); }); // the keyboard holds it still; a click or tap doesn't
  box.addEventListener('focusout', () => { focused = false; r.wake(); });
  ['pointerdown', 'wheel', 'keydown'].forEach(t => box.addEventListener(t, pause, { passive: true }));
  box.addEventListener('scroll', () => {
    if (Math.abs(box.scrollLeft - pos) > 2) pause(); // a person scrolling, not the drift
    clearTimeout(settle); settle = setTimeout(() => { const p = r.period; if (!p) return; let s = box.scrollLeft; if (s >= p) s -= p; else if (s < 1) s += p; if (s !== box.scrollLeft) box.scrollLeft = s; pos = box.scrollLeft; }, 160); // wrap round, out of sight
  }, { passive: true });
  btn?.addEventListener('click', () => { paused = !paused; btn.textContent = paused ? 'Play the photos' : 'Pause the photos'; btn.classList.toggle('is-paused', paused); r.wake(); });
  if (!REELS.size) { // page-wide signals, listened to once for every strip
    const each = f => REELS.forEach(x => { if (x.box.isConnected === false) REELS.delete(x); else f(x); });
    modal.addEventListener('close', () => each(x => x.wake())); document.addEventListener('visibilitychange', () => each(x => x.wake()));
    window.addEventListener('resize', () => each(x => x.measure()), { passive: true });
  }
  REELS.add(r); return r;
}

function renderGuides() { $('#public-guides').innerHTML = toolkitItems().filter(isPublicTool).map(guideTile).join(''); }
/* Resources in four small groups (Release 2, Dec 9, 2026). Every tile and where it opens stay the same; anything not
   named below (a resource added in content.js) goes under Planning. */
const TOOL_GROUPS = [['guides', 'Creative guides'], ['media', 'Media libraries'], ['planning', 'Planning'], ['yours', 'Your tools']];
const toolGroup = r => ['brand', 'guide', 'checklist', 'templates', 'guidelines'].includes(r.action) ? 'guides' : ['b-roll.html', 'photos.html'].includes(r.page) ? 'media'
  : ['my-ideas', 'upload'].includes(r.action) ? 'yours' : 'planning';
function renderResources() {
  const all = toolkitItems();
  $('#resource-links').innerHTML = TOOL_GROUPS.map(([id, label]) => { const list = all.filter(r => toolGroup(r) === id); return list.length ? `<section class="tool-group" aria-labelledby="tg-${id}"><h3 id="tg-${id}">${label}</h3><div class="tool-grid">${list.map(toolTile).join('')}</div></section>` : ''; }).join('');
}
// Menu (Dec 5, 2026): Home, Opportunities, Ideas and Resources are in index.html for both audiences; Resources holds
// every tool tile, so the menu doesn't repeat them. Members also get their community and membership links here.
function menuItem(r) {
  const inner = `<span aria-hidden="true">${TOOL_ICON[r.icon] || '📌'}</span>${escapeHTML(r.label)}`;
  return r.page ? `<a href="${escapeHTML(pageUrl(r.page))}" data-tool-page="${escapeHTML(r.page)}" data-label="${escapeHTML(r.label)}">${inner}</a>`
    : `<button type="button" data-action="${escapeHTML(r.action)}"${r.dest ? ` data-dest="${escapeHTML(r.dest)}"` : ''}>${inner}</button>`;
}
function menuCommunity() {
  const circle = typeof clubCircle === 'function' ? clubCircle() : '', chat = publicUrl(content.squadChatUrl);
  return [circle ? `<a href="${escapeHTML(circle)}" target="_top"><span aria-hidden="true">🔒</span>Creator Circle</a>` : '',
    chat ? `<a href="${escapeHTML(chat)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">💬</span>Squad group chat</a>` : '',
    '<button type="button" data-action="guidelines"><span aria-hidden="true">💜</span>Creators Club guidelines</button>'].join('');
}
function renderMenu() {
  if (has('#menu-tools')) $('#menu-tools').innerHTML = menuCommunity();
  if (has('#menu-guides')) $('#menu-guides').innerHTML = toolkitItems().filter(isPublicTool).map(menuItem).join('');
}
function setupMenu() {
  const btn = document.getElementById && document.getElementById('menu-btn'), menu = document.getElementById && document.getElementById('nav-menu');
  if (!btn || !menu || btn.dataset.ready) return; btn.dataset.ready = '1';
  const setOpen = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); btn.classList.toggle('open', open); };
  btn.addEventListener('click', e => { e.stopPropagation(); const open = menu.hidden; setOpen(open); if (open) menu.querySelector('a:not([hidden]),button')?.focus({preventScroll:true}); });
  menu.addEventListener('click', e => { if (e.target.closest('a,button')) setOpen(false); });
  document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('.menu-wrap')) setOpen(false); }, true); // capture: the bell stops its own clicks
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); btn.focus(); } });
}
/* One header on every page (Dec 8, 2026). The Idea Bank, Reels, B-roll library and Photo Bucket get Home's top bar: the same
   four destinations, the bell and the menu, pointing back to Home's sections. The markup below is index.html's header
   with Home's own links made absolute; Coordinator tools stay on Home's menu (club.js loads only there). Inside the
   Creators Club panel (?panel=1) the bar is hidden: Home's own header is right behind the dialog. */
function sharedHeader() {
  const h = typeof document !== 'undefined' && document.querySelector ? document.querySelector('header.site-header') : null;
  if (!h || !h.classList || typeof h.classList.contains !== 'function' || h.classList.contains('topbar') || LANDING()) return;
  const idx = hash => escapeHTML(pageUrl('index.html') + hash), ideasHref = escapeHTML(pageUrl('ideas.html'));
  const here = has('#idea-grid') ? 'ideas' : 'resources', cur = k => k === here ? ' aria-current="page"' : '';
  h.classList.add('topbar');
  h.innerHTML = `  <a href="${idx('')}" class="brand" aria-label="Tot Squad Creators Club home"><img class="official-logo" src="https://cdn.prod.website-files.com/5f4a9ffd91010361e130f380/68407ea76a2d0b8be6420f9e_Tot-Squad-Logo-NEW-REG.png" alt="Tot Squad"><span class="hub-label">Creators Club</span></a>
  <nav class="section-nav" aria-label="Main">
    <ul>
      <li data-public><a href="${idx('#main')}">Home</a></li>
      <li data-mentor><a href="${idx('#dashboard')}">Home</a></li>
      <li data-public><a href="${idx('#casting')}">Opportunities</a></li>
      <li data-mentor><a href="${idx('#dash-casting')}">Opportunities</a></li>
      <li data-public><a href="${idx('#squad-pitch')}">Ideas</a></li>
      <li data-mentor><a href="${ideasHref}"${cur('ideas')}>Ideas</a></li>
      <li data-public><a href="${idx('#guides')}"${cur('resources')}>Resources</a></li>
      <li data-mentor><a href="${idx('#toolkit')}"${cur('resources')}>Resources</a></li>
      <li data-public class="nav-community"><a href="${idx('#community')}">Community</a></li>
    </ul>
    <a class="button nav-signin" href="${idx('#mentor-signin')}" aria-label="Member sign in" data-public><span class="long">Member sign in</span><span class="short" aria-hidden="true">Sign in</span></a>
    <div class="bell-wrap" data-mentor>
      <button class="bell-btn" id="bell-btn" type="button" aria-expanded="false" aria-controls="bell-panel" aria-label="What’s new"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><span class="bell-badge" id="nav-new" hidden></span></button>
      <div class="bell-panel" id="bell-panel" role="region" aria-label="What’s new" hidden>
        <div class="bell-head"><strong>What’s new</strong><span>Pitches, videos and idea updates from the Squad</span></div>
        <div id="activity-list"><p class="quiet">Loading…</p></div>
      </div>
    </div>
    <div class="menu-wrap">
      <button class="menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="nav-menu" aria-label="Menu"><span class="menu-burger" aria-hidden="true"><i></i><i></i><i></i></span><span class="menu-label">Menu</span></button>
      <div class="nav-menu" id="nav-menu" hidden>
        <p class="menu-head">Go to</p>
        <div class="menu-list">
          <a data-public href="${idx('#main')}"><span aria-hidden="true">🏠</span>Home</a>
          <a data-mentor href="${idx('#dashboard')}"><span aria-hidden="true">🏠</span>Home</a>
          <a data-mentor href="${idx('#dash-projects')}"><span aria-hidden="true">🎬</span>My work</a>
          <a data-public href="${idx('#casting')}"><span aria-hidden="true">📣</span>Opportunities</a>
          <a data-mentor href="${idx('#dash-casting')}"><span aria-hidden="true">📣</span>Opportunities</a>
          <a data-public href="${idx('#squad-pitch')}"><span aria-hidden="true">💡</span>Ideas</a>
          <a data-mentor href="${ideasHref}"><span aria-hidden="true">💡</span>Ideas</a>
          <a data-public href="${idx('#guides')}"><span aria-hidden="true">📖</span>Resources</a>
          <a data-mentor href="${idx('#toolkit')}"><span aria-hidden="true">📖</span>Resources</a>
          <a data-public href="${idx('#community')}"><span aria-hidden="true">👯</span>Community</a>
          <a data-mentor href="${idx('#week')}"><span aria-hidden="true">🗓️</span>This week</a>
        </div>
        <p class="menu-head" data-mentor>Community</p>
        <div class="menu-list" id="menu-tools" data-mentor></div>
        <div class="menu-list menu-foot" data-public>
          <a href="${idx('#mentor-signin')}"><span aria-hidden="true">🔑</span>Member sign in</a>
          <button type="button" data-action="apply"><span aria-hidden="true">👋</span>Apply to the Creators Club</button>
        </div>
        <div class="menu-list menu-foot" data-mentor>
          <button type="button" data-action="profile"><span aria-hidden="true">🙋</span>My profile</button>
          <button type="button" data-signout><span aria-hidden="true">🚪</span>Sign out</button>
        </div>
      </div>
    </div>
  </nav>`;
}
// Bell: What's new drops down from the nav. Opening it marks everything as seen; new items keep their dot until it closes.
function setupBell() {
  const btn = document.getElementById && document.getElementById('bell-btn'), panel = document.getElementById && document.getElementById('bell-panel');
  if (!btn || !panel || btn.dataset.ready) return; btn.dataset.ready = '1';
  const setOpen = open => {
    panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); btn.classList.toggle('open', open);
    if (open) markActivitySeen();
    else renderActivity();
  };
  btn.addEventListener('click', e => { e.stopPropagation(); setOpen(panel.hidden); });
  panel.addEventListener('click', e => { if (e.target.closest('[data-action],a[href]')) setOpen(false); });
  document.addEventListener('click', e => { if (!panel.hidden && !e.target.closest('.bell-wrap')) setOpen(false); }, true); // capture: the menu button stops its own clicks
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); btn.focus(); } });
}

function renderContent() {
  document.body.classList.toggle('embed', EMBED);
  document.body.classList.toggle('panel', PANEL);
  (document.querySelectorAll ? [...document.querySelectorAll('[data-squad-chat]')] : []).forEach(a => { const u = publicUrl(content.squadChatUrl); if (u) a.href = u; else a.hidden = true; }); // Instagram group chat invite
  if (EMBED) document.querySelectorAll('a[href="ideas.html"], a[href="index.html"], a[href="b-roll.html"], a[href="photos.html"], a[href="reels.html"]').forEach(a => a.setAttribute('href', pageUrl(a.getAttribute('href'))));
  if (EMBED) document.querySelectorAll('a[href^="index.html#"]').forEach(a => { const [page, hash] = a.getAttribute('href').split('#'); a.setAttribute('href', pageUrl(page) + '#' + hash); }); // Dec 8, 2026: Home's sections from other pages
  if (EMBED) document.querySelectorAll('a[href^="photos.html#"]').forEach(a => { const [page, hash] = a.getAttribute('href').split('#'); a.setAttribute('href', pageUrl(page) + '#' + hash); }); // ?embed=1 before the #
  if (has('#welcome')) $('#welcome').hidden = storageGet('totsquad-welcome-dismissed') === '1';
  const sections = [['#hero-reels',renderHero],['#casting-projects',renderCasting],['#idea-grid',renderIdeas],['#production-board',renderProduction],['#project-gallery',renderGallery],['#squad-grid',renderSquad],['#wanted-shots',renderWanted],['#week-events',renderWeek],['#ways',renderWays],['#broll-grid',renderBroll],['#photo-grid',renderPhotos],['#reels-view',loadReels],['#deadlines',renderDeadlines],['#resource-links',renderResources],['#public-guides',renderGuides],['#scrapbook-reel',watchScrapbook],['#nav-menu',renderMenu]];
  for (const [sel,render] of sections) if (has(sel)) render();
  if (has('#project-gallery') && madeState === 'idle') loadMade(); // Made by the Squad: Reels coordinators added in the app
  if (has('#broll-grid') && (brollState === 'idle' || (brollState === 'done' && !!(brollLive && brollLive.public) !== LOCKED()))) loadBroll(true); // B-roll page: folders and clips from Drive (links once signed in)
  if (has('#photo-grid') && (photoState === 'idle' || (photoState === 'done' && !!(photoLive && photoLive.public) !== LOCKED()))) { photoThumbs.clear(); photoAsked.clear(); loadPhotos(true); } // Photo Bucket: everyone; full names once signed in
  if ((has('#club-dash') || has('#casting-projects') || (has('#idea-grid') && !LOCKED())) && (castVideosState === 'idle' || (castVideosState === 'done' && !!(castVideos && castVideos.public) !== LOCKED()))) loadCastVideos(true); // casting calls: who sent footage (links once signed in); the Idea Bank too, for an idea's Media sent in (Dec 8, 2026)
  storageSet('totsquad-last-visit', today());
  if (typeof loadClub === 'function' && typeof club !== 'undefined' && !club && !clubBusy) loadClub(); // club.js, after signing in
}

/* ---------- Drafts ---------- */
function persistDraft(action,data) {
  const draft = {...data, _savedAt:new Date().toISOString()};
  memoryDrafts.set(action,draft);
  return storageSet('totsquad-'+action+'-v2', JSON.stringify(draft));
}
/* Autosave: called on every edit and whenever the dialog closes or switches flows. */
function stash() {
  const form = $('#flow-form');
  if (!activeFlow || !form || !draftDirty) return;
  const saved = persistDraft(activeFlow, Object.fromEntries(new FormData(form)));
  draftDirty = false;
  status.textContent = saved ? 'Draft saved on this device. Nothing has been submitted.' : 'Browser storage is unavailable. Your draft is kept for this page session; copy or download it before leaving.';
}
function loadDraft(action) {
  if (memoryDrafts.has(action)) return memoryDrafts.get(action);
  try { const d = JSON.parse(localStorage.getItem('totsquad-'+action+'-v2')); return d && typeof d === 'object' ? d : {}; }
  catch { status.textContent = 'Browser storage is unavailable. You can still copy or download your draft.'; return {}; }
}
function values() { return Object.fromEntries(new FormData($('#flow-form'))); }
function saveDraft() { draftDirty = true; stash(); }
function hasDraft(action,d) { return flows[action].fields.some(([id,,type]) => ['text','textarea','url'].includes(type) && String(d[id] || '').trim()); }
function downloadText(text,name) {
  const url = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Download requested. If nothing downloads, use Copy instead. Nothing has been submitted.';
}
async function copyText(text,fallback,done='Copied.') {
  try { await navigator.clipboard.writeText(text); status.textContent = done; }
  catch { if (fallback) { fallback.focus(); fallback.select(); } status.textContent = 'Automatic copying is unavailable. Select the text and copy it manually.'; }
}
function draftText(action,d) {
  const flow = flows[action]; const p = allProjects.find(p => p.id === d.project); const base = ideas().find(i => i.id === d.basedOn);
  let text = flow.title+' — draft\n\n';
  if (p) text += 'Project: '+p.title+'\n\n';
  if (base) text += 'Building on: '+base.title+'\n\n';
  text += flow.fields.map(([id,label]) => label+':\n'+(String(d[id] || '').trim() || '—')).join('\n\n');
  if (action === 'submit') text += '\n\nPermission and privacy checklist: '+(d.permission ? 'Confirmed' : 'Not yet confirmed');
  return text;
}
function shareText(d) {
  const p = publishedProjects().find(p => p.id === d.project); if (!p) return '';
  const intro = {'Warm invitation':'Take a look at this Squad collaboration: ','Helpful resource':'A resource from the Squad: ','Community appreciation':'Celebrating the Squad behind '};
  const who = credits(p.participatingSpecialists);
  return (intro[d.tone] || intro['Warm invitation'])+p.title+'\n\n'+(d.personal ? d.personal+'\n\n' : '')+(who.length ? 'Featuring '+who.join(', ')+'\n\n' : '')+publicUrl(p.publishedReelUrl);
}

/* ---------- Dialog panels ---------- */
function showModal() { placeModal(); if (!modal.open) modal.showModal(); placeModal(); modal.scrollTop = 0; }

/* ---------- Keep everyone's place ----------
   In Disco this page sits in a frame as tall as the whole page, and Disco scrolls around it, so a dialog
   centred in the frame could open thousands of pixels from where someone is reading. This watches which
   slice of the page is on screen and opens dialogs, the toolkit panel and toasts right there. */
let toolOpen = false;
let onScreen = null; // { top, bottom } of the slice on screen, in page pixels; null when the page scrolls itself
function watchScreen() {
  if (typeof IntersectionObserver === 'undefined' || !document.createElement || !document.body || !document.body.append) return;
  // Thin strips down the frame: as Disco scrolls, the strips at the top and bottom edges of the screen change how
  // much of them shows, which tells us where the screen is (one tall strip would show the same amount everywhere).
  const STRIP = 80, seen = new Map(), steps = Array.from({ length: 81 }, (_, i) => i / 80);
  let io = null, strips = [];
  const update = entries => {
    entries.forEach(e => seen.set(e.target, e.isIntersecting ? e.intersectionRect : null));
    let top = Infinity, bottom = -Infinity;
    seen.forEach(r => { if (r && r.height > 0) { top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); } });
    onScreen = bottom > top && bottom - top < innerHeight - 40 ? { top, bottom } : null;
    if (modal.open) placeModal(); const sd = signinDialog(); if (sd && sd.open) placeModal(sd); const pd = pitchDialog(); if (pd && pd.open) placeModal(pd);
    placeToast();
  };
  const build = () => {
    if (io) io.disconnect(); strips.forEach(s => s.remove()); seen.clear();
    io = new IntersectionObserver(update, { threshold: steps });
    strips = Array.from({ length: Math.ceil(innerHeight / STRIP) }, (_, i) => {
      const s = document.createElement('div'); s.className = 'screen-probe'; s.setAttribute('aria-hidden', 'true');
      s.style.top = (i * STRIP) + 'px'; s.style.height = STRIP + 'px';
      document.body.append(s); io.observe(s); return s;
    });
  };
  build();
  // Re-centre when a dialog grows or shrinks (next step of a form, a list loading in).
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (modal.open && onScreen) placeModal(); }).observe(modal);
  let last = innerHeight, timer;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (Math.abs(innerHeight - last) > STRIP / 2) { last = innerHeight; build(); } }, 200); });
}
function placeModal(d = modal) {
  const st = d.style; if (!st) return; const tool = d === modal && toolOpen;
  if (!onScreen) { ['margin-top','margin-bottom','max-height','height'].forEach(k => st.removeProperty(k)); return; }
  const h = Math.max(240, onScreen.bottom - onScreen.top - 24);
  st.maxHeight = Math.round(h) + 'px'; st.marginBottom = 'auto';
  if (tool) st.height = Math.round(h) + 'px'; else st.removeProperty('height');
  // Centred in the part of the page on screen (short dialogs), or pinned to its top (tall ones and the toolkit panel).
  const own = d.open && !tool && d.offsetHeight ? Math.min(d.offsetHeight, h) : h;
  st.marginTop = Math.round(onScreen.top + 12 + (h - own) / 2) + 'px';
}
function placeToast() {
  const t = document.getElementById ? document.getElementById('toast') : null; if (!t || !t.style) return;
  if (onScreen) { t.style.top = Math.round(onScreen.bottom - 72) + 'px'; t.style.bottom = 'auto'; }
  else { t.style.removeProperty('top'); t.style.removeProperty('bottom'); }
}

/* Idea Bank, B-roll library, Reels tracker and Content calendar open in a panel on top of the page,
   so closing it puts people right back where they were. */
function openTool(page, label) {
  stash(); activeFlow = null; status.textContent = ''; castProject = '';
  const u = new URL(page, location.href); u.searchParams.set('embed', '1'); u.searchParams.set('panel', '1');
  title.textContent = label || 'Creators Club';
  body.innerHTML = `<iframe class="tool-frame" src="${escapeHTML(u.href)}" title="${escapeHTML(label || 'Creators Club tool')}"></iframe>`;
  toolOpen = true; modal.classList.toggle('wide', true);
  showModal();
}
function closeTool() { toolOpen = false; modal.classList.toggle('wide', false); if (modal.style) modal.style.removeProperty('height'); if (body.querySelector && body.querySelector('.tool-frame')) body.replaceChildren(); }
// Inside the panel, "Back to Creators Club" (any link to the landing page) just closes the panel.
if (PANEL && typeof window !== 'undefined' && window.parent && window.parent !== window) {
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented) return;
    let u; try { u = new URL(a.href, location.href); } catch { return; }
    if (u.origin !== location.origin || !/(\/|index\.html)$/.test(u.pathname)) return;
    e.preventDefault(); window.parent.postMessage({ type: 'creators-club-close-tool', hash: u.hash }, location.origin);
  }, true);
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('message', e => {
  if (e.origin !== location.origin || !e.data || e.data.type !== 'creators-club-close-tool') return;
  if (modal.open) modal.close();
  const target = e.data.hash && e.data.hash.length > 1 && document.getElementById(decodeURIComponent(e.data.hash.slice(1)));
  if (target && target.scrollIntoView) target.scrollIntoView({ block: 'start' });
});
function fieldHTML([id,label,type,req,opts={}]) {
  const required = req === true;
  const hasHint = opts.hint || opts.max;
  const described = hasHint ? ` aria-describedby="h-${id}"` : '';
  const labelHTML = `<label for="f-${id}">${escapeHTML(label)}${required ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>`;
  if (type === 'select') return labelHTML+`<select name="${id}" id="f-${id}">${req.map(x => `<option>${escapeHTML(x)}</option>`).join('')}</select>`;
  const max = opts.max || (type === 'textarea' ? 5000 : 500);
  const control = type === 'textarea'
    ? `<textarea name="${id}" id="f-${id}" maxlength="${max}"${required ? ' required' : ''}${described}></textarea>`
    : `<input name="${id}" id="f-${id}" type="${type}" maxlength="${max}"${required ? ' required' : ''}${described}>`;
  const hint = hasHint ? `<p class="hint" id="h-${id}"><span>${escapeHTML(opts.hint || '')}</span>${opts.max ? `<span class="counter" data-for="f-${id}" data-max="${opts.max}"></span>` : ''}</p>` : '';
  return labelHTML+control+hint;
}
function chooseProject(action,selected) {
  const projects = action === 'collab' ? openProjects() : action === 'share' ? publishedProjects() : allProjects;
  return `<label for="project">${action === 'share' ? 'Published project' : 'Collaboration'}</label><select name="project" id="project" ${action === 'collab' || action === 'share' ? 'required' : ''}>${action === 'submit' ? '<option value="">General content (no project)</option>' : ''}${projects.map(p => `<option value="${escapeHTML(p.id)}" ${selected === p.id ? 'selected' : ''}>${escapeHTML(p.title)}</option>`).join('')}</select><div id="project-context" class="quiet"></div>`;
}

function openDrafts() {
  title.textContent = 'Your creative drafts';
  body.innerHTML = '<p>Each block keeps its own draft in this browser.</p><div class="draft-grid">'+Object.entries(flows).map(([k,v]) => {
    const d = loadDraft(k); const saved = d._savedAt ? new Date(d._savedAt) : null;
    const note = hasDraft(k,d) ? (saved && Number.isFinite(saved.getTime()) ? 'Saved '+new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(saved) : 'Draft in progress') : 'No draft yet';
    const name = hasDraft(k,d) ? (String(d.title || '').trim() || 'Untitled draft') : '';
    return `<button class="draft-card" data-action="${k}"><strong>${escapeHTML(v.title)}</strong>${name ? `<span class="draft-name">${escapeHTML(name)}</span>` : ''}<span>${escapeHTML(note)}</span></button>`;
  }).join('')+'</div>';
  try { const legacy = JSON.parse(localStorage.getItem('totsquad-creative-draft-v1')); if (legacy) { const p = document.createElement('p'); p.textContent = 'Earlier draft: '+(legacy.title || '')+' — '+(legacy.notes || ''); body.append(p); } } catch {}
  showModal();
}

/* ---------- My ideas: ideas credited to you or led by you (by stage), your casting calls, and unsent drafts ---------- */
let myIdeasAsked = false;
function draftCards() {
  return Object.entries(flows).map(([k,v]) => {
    const d = loadDraft(k); if (!hasDraft(k,d)) return '';
    const saved = d._savedAt ? new Date(d._savedAt) : null;
    const note = saved && Number.isFinite(saved.getTime()) ? 'Saved '+new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(saved) : 'Draft in progress';
    return `<button class="draft-card" data-action="${k}"><strong>${escapeHTML(v.title)}</strong><span class="draft-name">${escapeHTML(String(d.title || '').trim() || 'Untitled draft')}</span><span>${escapeHTML(note)}</span></button>`;
  }).filter(Boolean);
}
function callState(c) {
  if (c.status === 'closed' || c.open === false) return ['closed', c.status === 'closed' ? 'Closed' : 'Past due'];
  if (c.audience === 'public') return c.review === 'approved' ? ['public', 'Public'] : ['waiting', 'Waiting for approval'];
  return ['club', 'Creators Club'];
}
const callFacts = c => [c.deadline ? 'Due ' + shortDate(c.deadline) : 'No due date', `${c.responses || 0} ${c.responses === 1 ? 'response' : 'responses'}`];
function callRow(c, sentN) {
  const [cls, label] = callState(c);
  return `<li class="my-call"><div><strong>${escapeHTML(c.title)}</strong><span class="quiet">${callFacts(c).concat(sentN ? [`You sent ${sentN}`] : []).join(' · ')}</span>${c.reviewNote ? `<span class="quiet">${escapeHTML(c.reviewNote)}</span>` : ''}</div>
    <span class="call-state call-${cls}">${label}</span><button type="button" class="text-button" data-action="call-edit" data-call="${escapeHTML(c.id)}">Edit</button></li>`;
}
/* My work (Dec 8, 2026; this panel was My ideas): everything you're on, in four views of the same records. In progress:
   ideas at Casting, Filming or Editing, your open casting calls and calls you sent media to. Ideas: still at the Idea
   stage. Published and closed: published ideas and your closed calls. All: by stage, as before, with your calls and
   this device's drafts. Each item is listed once per view, with every role it has for you. */
let myWorkView = 'all';
function openMyIdeas(view) {
  if (['all', 'progress', 'ideas', 'done'].includes(view)) myWorkView = view; else if (!modal.open) myWorkView = 'all';
  title.textContent = 'My work';
  const signedIn = myNames().length > 0;
  if (signedIn && !liveIdeas && !myIdeasAsked && UPLOAD_ON()) { myIdeasAsked = true; loadIdeas(); }
  const mine = allIdeas().filter(isMine), calls = myCalls(), drafts = draftCards(), oversee = isCoord() ? allIdeas().filter(i => isPrivateIdea(i) && i.role === 'coordinator') : [];
  const role = i => isPrivateIdea(i) ? ['Private', ROLE_LABEL[i.role]].join(' · ') : [credits(i.credit).some(isMe) ? 'Your idea' : '', leadsOf(i).some(isMe) ? 'You lead' : ''].filter(Boolean).join(' · ');
  // One row per piece of work (Dec 9, 2026, from production): your casting call for one of these ideas rides on the
  // idea's row, with its Edit; a call of yours you also sent media to shows "You sent N" on the call's row.
  const ideaCall = i => !isPrivateIdea(i) && calls.find(c => c.ideaId && c.ideaId === i.id), standalone = c => !(c.ideaId && mine.some(i => i.id === c.ideaId));
  const item = i => { const c = ideaCall(i); return `<li><button type="button" class="my-idea tint-${tintFor(i)}" data-action="idea" data-id="${escapeHTML(i.id)}"><strong>${escapeHTML(i.title)}</strong><span>${escapeHTML([role(i), (seriesById(i.series) || {}).label, commentCount(i) ? contributions(commentCount(i)) : ''].filter(Boolean).join(' · '))}</span></button>${c ? `<p class="my-idea-call quiet">Your casting call · ${escapeHTML(callFacts(c).concat(callState(c)[1] ? [callState(c)[1]] : []).join(' · '))} <button type="button" class="text-button" data-action="call-edit" data-call="${escapeHTML(c.id)}">Edit</button></p>` : ''}</li>`; };
  const stages = STAGE_ORDER.map(st => [st, mine.filter(i => stageKey(i.stage) === st)]);
  const inProd = mine.filter(i => ['casting', 'filming', 'editing'].includes(stageKey(i.stage))), atIdea = mine.filter(i => stageKey(i.stage) === 'idea'), published = mine.filter(i => stageKey(i.stage) === 'published');
  const ownCalls = calls.filter(standalone), openCalls = ownCalls.filter(c => !(c.status === 'closed' || c.open === false)), closedCalls = ownCalls.filter(c => c.status === 'closed' || c.open === false);
  // Calls you sent media to: only from the signed-in answer, matched to your own names (as My work on the dashboard).
  const sentAll = typeof memberVideos === 'function' && memberVideos() ? castingProjects().filter(p => callVideos(p).videos.some(x => isMe(x.from))) : [];
  const sentTo = c => { const p = sentAll.find(x => x.id === c.id); return p ? callVideos(p).videos.filter(x => isMe(x.from)).length : 0; }, sent = sentAll.filter(p => !calls.some(c => c.id === p.id));
  const sentList = sent.length ? `<h3>Casting calls you sent media to</h3><ul class="my-calls">${sent.map(p => `<li class="my-call"><div><strong>${escapeHTML(p.title)}</strong><span class="quiet">${escapeHTML(callVideos(p).videos.filter(x => isMe(x.from)).length === 1 ? 'You sent 1' : `You sent ${callVideos(p).videos.filter(x => isMe(x.from)).length}`)}</span></div><button type="button" class="text-button" data-action="cast-videos" data-project="${escapeHTML(p.id)}">See what was sent</button></li>`).join('')}</ul>` : '';
  const list = (head, arr, empty) => `<h3>${head}</h3>${arr.length ? `<ul class="my-list">${arr.map(item).join('')}</ul>` : `<p class="quiet">${empty}</p>`}`;
  const callList = (head, arr, empty) => `<h3>${head}</h3>${arr.length ? `<ul class="my-calls">${arr.map(c => callRow(c, sentTo(c))).join('')}</ul>` : `<p class="quiet">${empty}</p>`}`;
  const tab = (v, label, n) => `<button type="button" data-mywork-view="${v}" aria-pressed="${myWorkView === v}">${label} · ${n}</button>`;
  const views = signedIn ? `<div class="view-switch" role="group" aria-label="Show">${tab('all', 'All', mine.length)}${tab('progress', 'In progress', inProd.length + openCalls.length + sent.length)}${tab('ideas', 'Ideas', atIdea.length)}${tab('done', 'Published and closed', published.length + closedCalls.length)}</div>` : '';
  const loading = !liveIdeas ? '<p class="quiet">Loading your ideas…</p>' : '';
  const byView = {
    progress: () => loading + list('Ideas in production', inProd, 'None of your ideas is at Casting, Filming or Editing right now.') + callList('Your open casting calls', openCalls, 'You have no casting calls open.') + sentList,
    ideas: () => loading + list('Still at the Idea stage', atIdea, 'None of your ideas is waiting at the Idea stage.'),
    done: () => loading + list('Published', published, 'None of your ideas has a published Reel yet.') + callList('Closed casting calls', closedCalls, 'None of your casting calls has closed yet.'),
    all: () => `${signedIn ? `<ol class="stage-track" aria-label="Your ideas by stage">${stages.map(([st, l]) => `<li class="stage-step stage-step-${st}"><b>${l.length}</b><span>${STAGES[st]}</span></li>`).join('')}</ol>
    ${mine.length ? stages.filter(([, l]) => l.length).map(([st, l]) => `<h3 class="cal-head"><span class="stage stage-${st}">${STAGES[st]}</span></h3>
      <ul class="my-list">${l.map(item).join('')}</ul>`).join('')
      : `<p class="quiet">${liveIdeas ? 'No ideas credited to you yet. Pitch one, or take the lead on an idea in the Idea Bank, and it shows up here.' : 'Loading your ideas…'}</p>`}` : ''}
    ${oversee.length ? `<h3>Private projects <span class="quiet">(coordinator view)</span></h3><p class="quiet">Every member’s private project, for oversight. You aren’t on these teams.</p>
      <ul class="my-list">${oversee.map(i => `<li><button type="button" class="my-idea tint-${tintFor(i)}" data-action="idea" data-id="${escapeHTML(i.id)}"><strong>${escapeHTML(i.title)}</strong><span>${escapeHTML(['Private', 'Owner: ' + ((i.team || {}).owner || {}).name, STAGES[stageKey(i.stage)]].join(' · '))}</span></button></li>`).join('')}</ul>` : ''}
    ${signedIn || isCoord() ? `<h3>My casting calls</h3>
    ${ownCalls.length ? `<ul class="my-calls">${ownCalls.map(c => callRow(c, sentTo(c))).join('')}</ul>` : calls.length ? '<p class="quiet">Your casting calls are on their ideas above.</p>' : '<p class="quiet">You haven’t posted a casting call yet. Post one to find creators for your idea.</p>'}` : ''}
    ${sentList}
    <h3>Drafts on this device</h3>
    ${drafts.length ? `<p class="quiet">Saved in this browser until you send them.</p><div class="draft-grid">${drafts.join('')}</div>` : '<p class="quiet">No unsent drafts on this device.</p>'}`
  };
  body.innerHTML = `<div class="my-ideas">
    <p>${signedIn ? 'Everything you’re working on: every Idea Bank idea credited to you or led by you, your private projects, your casting calls and your drafts.' : 'Sign in with your own name and password to see the ideas credited to you.'}</p>
    ${views}${signedIn ? (byView[myWorkView] || byView.all)() : byView.all()}
    <div class="button-row">${signedIn || isCoord() ? '<button class="button" type="button" data-action="idea-new">Add an idea</button><button class="button secondary" type="button" data-action="call-new">Post a casting call</button>' : '<button class="button secondary" type="button" data-action="pitch">Pitch an idea</button>'}<a class="button secondary" href="${escapeHTML(pageUrl('ideas.html'))}">Open the Idea Bank</a></div>
  </div>`;
  showModal();
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-mywork-view]'); if (!b) return;
  openMyIdeas(b.dataset.myworkView);
  const again = body.querySelector && body.querySelector(`[data-mywork-view="${b.dataset.myworkView}"]`); if (again && again.focus) again.focus();
});

/* ---------- Post or edit a casting call ---------- */
function openCallForm(id = '', ideaId = '') {
  const c = id ? liveCalls.find(x => x.id === id) : null;
  if (id && !c) return;
  if (!myNames().length && !isCoord()) { title.textContent = 'Post a casting call'; body.innerHTML = '<p>Sign in with your own name and password to post a casting call.</p>'; return showModal(); }
  let idea = !c && ideaId ? ideas().find(i => i.id === ideaId) : null;
  // Release 2 (Dec 9, 2026): posting from the dashboard can name the idea it's for: a shared idea at Idea or Casting that
  // you're credited on or lead (any, for coordinators), without an open call already. Optional: calls still stand on
  // their own. Private projects never appear (ideas() is shared only, and the script refuses them too).
  const eligible = !c && !idea ? ideas().filter(i => ['idea', 'casting'].includes(stageKey(i.stage)) && (isCoord() || credits(i.credit).some(isMe) || leadsOf(i).some(isMe))
    && !(liveCalls || []).some(x => x.ideaId === i.id && x.status !== 'closed' && x.open !== false)) : [];
  const v = c || { title: idea ? idea.title : '', description: idea ? idea.summary || '' : '', instructions: '', steps: [], questions: [], deadline: '', audience: 'network', media: 'video' };
  const mk = mediaKey(v), m = MEDIA[mk];
  const approved = c && c.audience === 'public' && c.review === 'approved';
  const pitchIdea = () => idea || (c && c.ideaId ? ideas().find(i => i.id === c.ideaId) : null); // its idea, for "use the idea's pitch"
  const vpk = pickOf('vp'); if (!vpk.busy && (vpk.kind !== 'call' || vpk.target !== (c ? c.id : 'new'))) { vpk.items = []; vpk.target = c ? c.id : 'new'; vpk.kind = 'call'; }
  title.textContent = c ? 'Edit casting call' : 'Post a casting call';
  body.innerHTML = `<form id="call-form" novalidate>
    ${idea ? `<p class="quiet">For your idea “${escapeHTML(idea.title)}”. Posting it moves the idea to Casting.</p>` : '<p class="quiet" id="cf-for">Find creators for a Reel. They send their videos or photos right here.</p>'}
    ${eligible.length ? `<label for="cf-idea">Which idea is this for? <span class="quiet">(optional)</span></label><select id="cf-idea"><option value="">Not for an Idea Bank idea</option>${eligible.map(i => `<option value="${escapeHTML(i.id)}">${escapeHTML(i.title)}</option>`).join('')}</select>` : ''}
    <label for="cf-title">Title</label>
    <input id="cf-title" type="text" maxlength="80" value="${escapeHTML(v.title)}" required aria-describedby="cf-title-h"${c && c.responses ? ' readonly' : ''}>
    <p class="hint" id="cf-title-h">${c && c.responses ? 'What people sent is filed under this title, so it stays as it is.' : 'What people send is filed under this title in the Squad’s Drive.'}</p>
    <label for="cf-desc">What’s the Reel about?</label>
    <textarea id="cf-desc" maxlength="600" required>${escapeHTML(v.description)}</textarea>
    <fieldset class="call-audience call-media"><legend>What should people submit?</legend>
      ${[['video', 'Videos only', 'Clips filmed upright (9:16), up to 2 GB each.'], ['photo', 'Photos only', 'Headshots and other photos: JPEG, PNG, WebP or HEIC, up to 25 MB each.'], ['both', 'Photos or videos', 'Either one, or a few of each.']]
        .map(([k, t, d]) => `<label class="check"><input type="radio" name="cf-media" value="${k}"${mk === k ? ' checked' : ''}><span><strong>${t}</strong>${d}</span></label>`).join('')}
    </fieldset>
    <label for="cf-what" id="cf-what-l">${m.what}</label>
    <input id="cf-what" type="text" maxlength="300" value="${escapeHTML(v.instructions)}" placeholder="${m.example}" required>
    <label for="cf-steps"><span id="cf-steps-l">${m.how}</span> <span class="quiet">(optional, one step per line)</span></label>
    <textarea id="cf-steps" maxlength="1600" placeholder="${m.hint}">${escapeHTML((v.steps || []).join('\n'))}</textarea>
    <label for="cf-qs">Questions to answer <span class="quiet">(optional, one per line)</span></label>
    <textarea id="cf-qs" maxlength="2000">${escapeHTML((v.questions || []).join('\n'))}</textarea>
    <label for="cf-due">Due <span class="quiet">(optional)</span></label>
    <input id="cf-due" type="date" value="${escapeHTML(v.deadline || '')}" min="${today()}">
    <fieldset class="call-audience"><legend>Who can answer?</legend>
      <label class="check"><input type="radio" name="cf-aud" value="network"${v.audience !== 'public' ? ' checked' : ''}><span><strong>Creators Club only</strong>Live right away for signed-in creators.</span></label>
      <label class="check"><input type="radio" name="cf-aud" value="public"${v.audience === 'public' ? ' checked' : ''}><span><strong>Public: every Tot Squad specialist</strong>${isCoord() ? 'Goes on the public page right away, since you’re a coordinator.' : 'Live for the Creators Club right away. It shows on the public page once Taylor, Sarah or Linden approves it.'}</span></label>
    </fieldset>
    ${approved && !isCoord() ? '<p class="flow-note">This call is public. Changing its wording or what people submit sends it back for approval; changing only the due date doesn’t.</p>' : ''}
    <div id="cf-vp-slot">${pitchesOpen ? callPitchBlockHTML(c, pitchIdea()) : ''}</div>
    <div class="form-actions"><button class="button" type="submit" id="cf-go">${c ? 'Save changes' : 'Post casting call'}</button>${c ? `<button class="button secondary" type="button" id="cf-status">${c.status === 'closed' ? 'Reopen call' : 'Close call'}</button>` : ''}</div>
  </form>`;
  const val = x => document.getElementById(x).value.trim();
  $('#call-form').onchange = ev => { // the field names follow what the call asks for
    if (ev.target && ev.target.id === 'cf-idea') { // fill what's still empty from the idea; everything stays editable
      idea = eligible.find(i => i.id === ev.target.value) || null; const set = (id, val) => { const f = document.getElementById(id); if (f && !f.value.trim() && val) f.value = val; };
      if (idea) { set('cf-title', idea.title.slice(0, 80)); set('cf-desc', (idea.concept || idea.summary || '').slice(0, 600)); set('cf-steps', (idea.howItWorks || []).join('\n').slice(0, 1600)); }
      const note = document.getElementById('cf-for'); if (note) note.textContent = idea ? `For “${idea.title}”. Posting it links the call to the idea and moves the idea to Casting.` : 'Find creators for a Reel. They send their videos or photos right here.';
      if (pitchesOpen) { $('#cf-vp-slot').innerHTML = callPitchBlockHTML(c, pitchIdea()); wirePitchBlock({ id: c ? c.id : 'new' }, 'call'); } // the idea's pitch, if there is one to use
      return;
    }
    if (ev.target && ev.target.name === 'vp-use') { $('#vp-pick').hidden = ev.target.value !== 'upload'; return; } // reuse, upload or none
    if (!ev.target || ev.target.name !== 'cf-media' || !MEDIA[ev.target.value]) return; const n = MEDIA[ev.target.value];
    document.getElementById('cf-what-l').innerHTML = n.what; document.getElementById('cf-steps-l').innerHTML = n.how;
    document.getElementById('cf-what').placeholder = n.example; document.getElementById('cf-steps').placeholder = n.hint.replace(/&#10;/g, '\n');
  };
  $('#call-form').onsubmit = async ev => {
    ev.preventDefault();
    const call = { id: c ? c.id : '', ideaId: idea ? idea.id : '', title: val('cf-title'), description: val('cf-desc'), instructions: val('cf-what'), steps: val('cf-steps'), questions: val('cf-qs'), deadline: val('cf-due'),
      audience: (document.querySelector('input[name="cf-aud"]:checked') || {}).value || 'network', media: (document.querySelector('input[name="cf-media"]:checked') || {}).value || 'video' };
    const miss = [['cf-title', call.title, 'Give your casting call a title.'], ['cf-desc', call.description, 'Say what the Reel is about.'], ['cf-what', call.instructions, 'Say what people should send.']].find(x => !x[1]);
    if (miss) { status.textContent = miss[2]; return document.getElementById(miss[0]).focus(); }
    const go = $('#cf-go'), label = go.textContent; go.disabled = true; go.textContent = 'Saving…'; status.textContent = '';
    takeInput('vp', '#vp-file', pitchCheck);
    const use = (document.querySelector('input[name="vp-use"]:checked') || {}).value || 'upload', pickBox = has('#vp-pick') ? $('#vp-pick') : null;
    const wantUpload = use === 'upload' && !!pickBox && !pickBox.hidden && pickOf('vp').items.some(x => x.state !== 'invalid'), wantReuse = pitchesOpen && use === 'reuse' && !callHasPitch(c);
    try {
      const res = await ideaRequest({ action:'call-save', call });
      if (!res.ok) throw new Error(res.error || '');
      upsertCall(res.call);
      let pitchNote = ''; // the words are saved; now the video pitch, if any. If it doesn't go through, nothing written is lost.
      if (wantReuse) { let r2; try { r2 = await ideaRequest({ action: 'video-pitch-reuse', id: res.call.id }); } catch { r2 = null; } if (r2 && r2.ok) { upsertCall(r2.call); pitchNote = 'It has your video pitch from the idea.'; } else pitchNote = `The video pitch wasn’t added: ${(r2 && r2.error) || 'check your connection, then edit the call to try again.'}`; }
      if (wantUpload) {
        go.textContent = 'Uploading video…'; const sent = await sendVideoPitch('call', res.call.id);
        if (!sent.ok) { openCallForm(res.call.id); status.textContent = `Your casting call is saved. The video pitch didn’t go through: ${sent.failed} Save changes to try again.`; return; }
        upsertCall(sent.call); pitchNote = 'Your video pitch is on it.' + (sent.pending ? ' ' + PITCH_PENDING : '');
      }
      if (idea) { const at = ideas().find(i => i.id === idea.id); if (at && stageKey(at.stage) === 'idea' && (isMine(at) || isCoord())) upsertIdea({ ...at, stage: 'casting' }); }
      const pub = res.call.audience === 'public', waiting = pub && res.call.review === 'waiting';
      title.textContent = c ? 'Casting call saved' : 'Your casting call is up'; if (pitchNote) status.textContent = pitchNote;
      body.innerHTML = `<div class="cast-done"><h3>${escapeHTML(res.call.title)}</h3><p>${waiting ? 'It’s live for the Creators Club now. Taylor, Sarah or Linden will look it over before it goes on the public page.' : pub ? 'It’s live for every Tot Squad specialist, signed in or not.' : 'It’s live for signed-in Creators Club members.'} ${{ video: 'Videos', photo: 'Photos', both: 'Photos and videos' }[mediaKey(res.call)]} people send land in the Squad’s Drive under its title.</p>
        <div class="button-row"><a class="button" href="${escapeHTML(pageUrl('index.html'))}#dash-casting">See it on your dashboard</a><button class="button secondary" type="button" data-action="my-ideas">My ideas</button></div></div>`;
      loadActivity();
    } catch (err) { status.textContent = err.message || 'That didn’t save. Check your connection and try again.'; go.disabled = false; go.textContent = label; }
  };
  wirePitchBlock({ id: c ? c.id : 'new' }, 'call');
  if (c) $('#cf-status').onclick = async () => {
    const b = $('#cf-status'); b.disabled = true; status.textContent = 'Saving…';
    try { const res = await ideaRequest({ action:'call-status', id: c.id, status: c.status === 'closed' ? 'open' : 'closed' }); if (!res.ok) throw new Error(res.error || ''); upsertCall(res.call); status.textContent = res.call.status === 'closed' ? `Closed. It no longer takes ${MEDIA[mediaKey(res.call)].many}.` : 'Reopened.'; openCallForm(c.id); }
    catch (err) { status.textContent = err.message || 'That didn’t save. Try again in a minute.'; b.disabled = false; }
  };
  showModal();
}

/* Release 2 (Dec 9, 2026): the old Reels tracker and Content calendar panels (and the brief panel only they opened) are
   retired. Nothing linked to them any more: no menu, tile, page, deep link or coordinator tool. The Reels page keeps
   all three views (board, calendar, list) with each Reel's brief, uploads and Share. */

// A published Squad Reel that shows the idea in action, linked straight to its Instagram video.
function exampleReel(i) {
  const p = allProjects.find(x => x.id === i.example); const url = p && isPublished(p) ? publicUrl(p.publishedReelUrl) : '';
  if (!url) return '';
  const src = imageUrl(p.thumbnail);
  return `<a class="example-reel" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${src ? `<img src="${escapeHTML(src)}" alt="" loading="lazy">` : ''}<span><small>See a Squad example</small><strong>${escapeHTML(p.title)}</strong><em>Watch on Instagram ↗</em></span></a>`;
}
/* ---------- Idea detail: the writers' room (Idea Bank) and the production room (Creator Circle) ----------
   Four parts: 💡 Original concept (the creator's words and credit), 🎬 Production (status, lead, links), ✍️ Working concept
   (how it's evolving) and 💬 Creative discussion (threaded comments, apps-script discussion-*). Production threads are
   created by hand in the private Creator Circle; the idea stores the thread's link (discussionUrl) and never syncs with Disco. */
const canDeleteIdea = i => !!liveIdeas && !LOCKED() && !!i && (isCoord() || (isPrivateIdea(i) ? i.role === 'owner' : credits(i.credit).some(isMe)));
const canEditOriginal = i => !!i && (isCoord() || (isPrivateIdea(i) ? i.role === 'owner' : credits(i.credit).some(isMe))); // a lead develops the idea; the original concept stays its creator's
const iLead = i => leadsOf(i).some(isMe);
const HUB_LINK = /^https:\/\/tot-squad-hub\.disco\.co\/[^\s"'<>]+$/;
const REEL_LINK = /^https:\/\/(www\.)?instagram\.com\/(reels?|p)\/[\w-]+\/?(\?[^\s"'<>]*)?$/;
const productionUrl = i => HUB_LINK.test(String(i.discussionUrl || '')) ? i.discussionUrl : '';
const isThreadLink = url => /[?&]streamMsgId=/.test(url) || /^https:\/\/tot-squad-hub\.disco\.co\/thread\/[\w=-]+/.test(url); // a message's "Copy link", or a thread's own link (…/thread/<id>)
const threadName = i => `🎬 PRODUCTION | ${i.title}`;
const ideaCall = i => liveCalls.find(c => c.ideaId === i.id && c.open !== false) || liveCalls.find(c => c.ideaId === i.id) || null;
const ideaProject = i => allProjects.find(p => p.ideaId === i.id) || null;
const ideaReel = i => { const own = REEL_LINK.test(String(i.reelUrl || '')) ? i.reelUrl : '', p = ideaProject(i); return own || (p && isPublished(p) ? publicUrl(p.publishedReelUrl) : ''); };
// Links that work outside the embed: the site itself, never the Disco page around it.
const siteBase = () => typeof location !== 'undefined' ? (location.origin || '') + String(location.pathname || '/').replace(/[^/]*$/, '') : '';
const ideaLink = i => `${siteBase()}ideas.html#idea=${encodeURIComponent(i.id)}`;
const callLink = c => `${siteBase()}index.html#call=${encodeURIComponent(c.id)}`;
let discCounts = null; // ideaId -> live comment count, from ?action=ideas
const commentCount = i => discCounts ? (discCounts[i.id] || 0) : (i.buildOns || []).length;
const contributions = n => `${n} ${n === 1 ? 'contribution' : 'contributions'}`;
function starterMessage(i) {
  const call = ideaCall(i), leads = leadsOf(i), first = arr => (Array.isArray(arr) ? arr : []).slice(0, 4).map(x => '• ' + x).join('\n');
  const need = first(i.howItWorks) || first(i.guidance) || (call && call.instructions) || 'Add the shots, parts and help needed.';
  const next = call && dateValid(call.deadline) ? `Videos are due ${dateLabel(call.deadline)}.` : 'Set the plan and the due date here.';
  return [`🎬 PRODUCTION: ${i.title}`, '', `Lead: ${leads.join(' & ') || 'To be decided'}`, `Status: ${STAGES[stageKey(i.stage)]}`, '', `💡 Original idea: ${ideaLink(i)}`,
    call ? `🎥 Casting call: ${callLink(call)}` : '', '', 'CURRENT PLAN:', i.concept || i.summary || 'Add the working concept.', '', 'WHAT WE NEED:', need, '', 'NEXT STEPS:', next, '', 'Let’s bring this one to life! ❤️']
    .filter((x, n, a) => x !== '' || a[n - 1] !== '').join('\n');
}
function productionPanel(i, stage) {
  const leads = leadsOf(i), url = productionUrl(i), call = ideaCall(i), project = ideaProject(i), reel = ideaReel(i), n = commentCount(i), canEdit = canEditIdea(i);
  const castable = call ? (call.open !== false ? call.id : '') : project && project.openCall && openProjects().some(p => p.id === project.id) ? project.id : '';
  // Dec 8, 2026: what was sent to this idea's call, from the signed-in casting answer (the same gallery as My work).
  const castOf = call || (project && project.openCall ? project : null), vids = castOf && typeof memberVideos === 'function' && memberVideos() ? callVideos({ title: castOf.title }) : { count: 0, videos: [] };
  const made = project && isPublished(project) ? `<a class="text-button" href="${escapeHTML(has('#made') ? '#made' : pageUrl('index.html') + '#made')}">See it in Made by the Squad</a>` : '';
  const next = isMine(i) && NEXT_STEP[stage] ? `<p class="prod-next"><span>Next:</span> ${escapeHTML(NEXT_STEP[stage])}</p>` : '';
  const track = STAGE_ORDER.map(k => `<li${k === stage ? ' aria-current="step"' : ''}>${STAGES[k]}</li>`).join('');
  const links = [
    `<li><span class="prod-ico" aria-hidden="true">💬</span><div><strong>Creative discussion</strong><a href="#idea-discussion" data-disc-jump>${contributions(n)}</a></div></li>`,
    url ? `<li><span class="prod-ico" aria-hidden="true">🔒</span><div><strong>Production discussion</strong>${externalLink(url, isThreadLink(url) ? 'Open the Creator Circle thread' : 'Open the Creator Circle', 'text-button')}${isThreadLink(url) ? '' : `<small>Look for “${escapeHTML(threadName(i))}”.</small>`}</div></li>`
      : stage !== 'idea' ? `<li><span class="prod-ico" aria-hidden="true">🔒</span><div><strong>Production discussion</strong><small>No Creator Circle thread linked yet.${canEdit ? ' Add it with Edit idea.' : ''}</small></div></li>` : '',
    castable ? `<li><span class="prod-ico" aria-hidden="true">🎥</span><div><strong>Casting call</strong><button type="button" class="text-button" data-action="cast" data-project="${escapeHTML(castable)}">View filming instructions and send footage</button></div></li>`
      : call ? `<li><span class="prod-ico" aria-hidden="true">🎥</span><div><strong>Casting call</strong><small>“${escapeHTML(call.title)}” is closed.</small></div></li>` : '',
    vids.count ? `<li><span class="prod-ico" aria-hidden="true">📥</span><div><strong>Media sent in</strong><button type="button" class="text-button" data-action="cast-videos" data-project="${escapeHTML(castOf.id)}">${escapeHTML(sentNoun(castOf, vids.videos).n(vids.count))} sent in</button></div></li>` : '',
    reel ? `<li><span class="prod-ico" aria-hidden="true">🎉</span><div><strong>Published Reel</strong>${externalLink(reel, 'Watch on Instagram', 'text-button')}${made}</div></li>` : ''].filter(Boolean).join('');
  const room = stage === 'idea' && !url ? `<p class="prod-room">Still in the writers’ room! Help us develop this idea in the discussion below.</p>` : '';
  const leadBtn = isAccount() && liveIdeas && !iLead(i) ? `<button type="button" class="text-button" data-idea-lead="${escapeHTML(i.id)}">${leads.length ? 'Co-lead this idea' : 'Lead this idea'}</button>` : '';
  const tools = canEdit || iLead(i) ? `<details class="prod-tools"><summary>Set up the production thread</summary>
      <ol><li>In the private Creator Circle, start a thread named <strong>${escapeHTML(threadName(i))}</strong> <button type="button" class="text-button" data-copy="${escapeHTML(threadName(i))}" data-done="Thread name copied.">Copy name</button></li>
        <li>Post the starter message <button type="button" class="text-button" data-copy="${escapeHTML(starterMessage(i))}" data-done="Starter message copied. Paste it into the thread.">Copy starter message</button></li>
        <li>Open the message’s ⋮ menu, choose <strong>Copy link</strong>, then paste it into <strong>Production discussion link</strong> with Edit idea.</li></ol>
      <p class="quiet">Open casting calls are for every Tot Squad specialist, so filming directions belong on the casting call, not only in the thread. If the plan changes in the thread, update the call.</p>
      <button type="button" class="text-button" data-copy="${escapeHTML(ideaLink(i))}" data-done="Idea link copied.">Copy link to this idea</button></details>` : '';
  return `<section class="production" aria-labelledby="prod-title"><h3 id="prod-title"><span aria-hidden="true">🎬</span> Production</h3>
    <dl class="prod-facts"><div><dt>Original concept</dt><dd>${escapeHTML(credits(i.credit).map(personLabel).join(' & ') || 'The Squad')}</dd></div><div><dt>Lead</dt><dd>${escapeHTML(leads.map(personLabel).join(' & ') || 'No lead yet')}${leadBtn ? ' ' + leadBtn : ''}</dd></div><div><dt>Status</dt><dd>${STAGES[stage]}</dd></div></dl>
    <ol class="prod-track" aria-label="Production stages">${track}</ol>${next}${room}<ul class="prod-links">${links}</ul>${tools}</section>`;
}
function workingConcept(i) {
  const list = (arr, tag = 'ul') => `<${tag}>${arr.map(x => `<li>${escapeHTML(x)}</li>`).join('')}</${tag}>`, has = arr => Array.isArray(arr) && arr.length;
  const variations = (i.variations || []).map(v => `<li><strong>${escapeHTML(v.title)}</strong>${v.text ? ' — ' + escapeHTML(v.text) : ''}${byline(v) ? ` <span class="quiet">(${escapeHTML(byline(v))})</span>` : ''}</li>`).join('');
  const parts = [i.concept && i.concept !== i.summary ? `<p class="concept-text">${escapeHTML(i.concept)}</p>` : '',
    has(i.howItWorks) ? '<h4>How it works</h4>' + list(i.howItWorks, 'ol') : '', has(i.guidance) ? `<h4>Before you film</h4><div class="guidance">${i.guidance.map(escapeHTML).join('<br>')}</div>` : '',
    variations ? `<h4>Variations</h4><ul>${variations}</ul>` : '', has(i.notes) ? '<h4>Notes</h4>' + list(i.notes) : '', has(i.altNames) ? `<h4>Other names considered</h4><p>${escapeHTML(i.altNames.join(' · '))}</p>` : '',
    has(i.questions) ? `<h4>Question bank</h4>${i.questions.map(q => `<div class="question"><span>${escapeHTML(q)}</span><button type="button" class="text-button" data-copy="${escapeHTML(q)}">Copy</button></div>`).join('')}` : ''].filter(Boolean).join('');
  return `<section class="working" aria-labelledby="work-title"><h3 id="work-title"><span aria-hidden="true">✍️</span> Working concept</h3>
    ${parts || `<p class="quiet">Nothing here yet. ${canEditIdea(i) ? 'Add the hook, steps and what to film with Edit idea as the idea comes together.' : 'The lead adds the hook, steps and what to film as the idea comes together.'}</p>`}</section>`;
}
function openIdea(id) {
  const i = findIdea(id); if (!i) return;
  if (isPrivateIdea(i)) return openProject(i);
  const s = seriesById(i.series), stage = stageKey(i.stage), leads = leadsOf(i), project = ideaProject(i);
  const keep = body.querySelector && body.querySelector(`[data-disc-idea="${cssEsc(id)}"]`) ? modal.scrollTop : null; // same idea re-rendered: stay put
  title.textContent = i.title;
  body.innerHTML = `<div class="detail tint-${tintFor(i)}" data-disc-idea="${escapeHTML(i.id)}">
    <div class="detail-meta"><span class="chip series">${escapeHTML(s ? s.label : 'Idea')}</span><span class="stage stage-${stage}">${STAGES[stage]}</span>${i.status === 'Pitched' ? '<span class="chip new">Just pitched</span>' : ''}${leads.length ? `<span class="chip lead">${leads.length > 1 ? 'Co-led' : 'Led'} by ${escapeHTML(leads.join(' & '))}</span>` : ''}</div>
    ${i.titleNote ? `<p class="idea-note">${escapeHTML(i.titleNote)}</p>` : ''}
    <section class="concept-base" aria-labelledby="orig-title">
      <h3 id="orig-title" class="concept-label"><span aria-hidden="true">💡</span> Original concept${byline(i) ? ` · ${escapeHTML(byline(i))}` : ''}</h3>
      <p class="lede">${escapeHTML(i.summary || 'Details to come.')}</p>
      ${pitchLine(i)}
      ${exampleReel(i)}
    </section>
    ${productionPanel(i, stage)}
    ${workingConcept(i)}
    ${project ? `<p class="quiet">${escapeHTML(project.title)} is in <a href="${escapeHTML(has('#made') ? '#made' : pageUrl('index.html') + '#made')}">Made by the Squad</a>${isPublished(project) ? ' and has a published Reel' : '; details are coming'}.</p>` : ''}
    <section class="discussion" id="idea-discussion" aria-labelledby="disc-title" tabindex="-1">
      <h3 id="disc-title"><span aria-hidden="true">💬</span> Creative discussion <span class="quiet" id="disc-count"></span></h3>
      <div id="disc-area"></div>
    </section>
    <div class="button-row">${liveIdeas && !LOCKED() && ['idea','casting'].includes(stage) && (isMine(i) || isCoord()) && !ideaCall(i) ? `<button class="button" type="button" data-action="call-new" data-idea="${escapeHTML(i.id)}">Post a casting call</button>` : ''}${canEditIdea(i) ? `<button class="button secondary" data-action="idea-edit" data-id="${escapeHTML(i.id)}">Edit idea</button>` : ''}${canDeleteIdea(i) ? `<button class="text-button danger" type="button" data-action="idea-delete" data-id="${escapeHTML(i.id)}">Delete idea</button>` : ''}</div>
    ${privateStart(i)}
  </div>`;
  renderDiscussion(i.id);
  showModal();
  if (keep !== null) modal.scrollTop = keep;
  const d = disc[i.id]; if (!d || d.state === 'idle' || d.state === 'failed') loadDiscussion(i.id);
}

/* ---------- Creative discussion: threaded comments ---------- */
const disc = {}; // ideaId -> { state: idle|loading|more|done|failed, comments, next, total, moderator }
const discDraft = {}, discReq = {}; // unsent text and request IDs, by form key, so errors and re-renders lose nothing
const discCollapsed = new Set();
let discUi = { reply: '', edit: '', confirm: '' };
const discRequest = payload => uploadRequest({ ...payload, coordKey: storageGet(COORD_CODE_KEY) || '', coordName: storageGet(UPLOAD_NAME_KEY) || '' });
const reqId = () => 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
async function loadDiscussion(id, more) {
  if (LOCKED() || !UPLOAD_ON() || typeof fetch !== 'function' || !liveIdeas) return;
  const d = disc[id] = disc[id] || { state: 'idle', comments: [], next: null, total: 0 };
  if (d.state === 'loading' || d.state === 'more') return;
  d.state = more ? 'more' : 'loading'; renderDiscussion(id);
  try {
    const res = await discRequest({ action: 'discussion-list', ideaId: id, cursor: more ? d.next : 0 });
    if (!res || !res.ok || !Array.isArray(res.comments)) throw new Error(res && res.error || '');
    d.comments = more ? d.comments.concat(res.comments.filter(c => !d.comments.some(x => x.id === c.id))) : res.comments;
    Object.assign(d, { state: 'done', next: res.next, total: res.total, moderator: !!res.moderator, error: '' });
    setCount(id, res.total);
  } catch (err) { d.state = more ? 'done' : 'failed'; d.error = err.message || 'The discussion didn’t load. Check your connection and try again.'; if (more) status.textContent = d.error; }
  renderDiscussion(id);
}
function setCount(id, n) {
  discCounts = discCounts || {}; discCounts[id] = n; if (has('#idea-grid')) renderIdeas();
  const jump = openIdeaId() === id && body.querySelector('[data-disc-jump]'); if (jump) jump.textContent = contributions(n); // the Production panel's count
}
const byTime = (a, b) => (Date.parse(a.created) || 0) - (Date.parse(b.created) || 0);
function discTree(list) {
  const ids = new Set(list.map(c => c.id)), kids = {};
  list.forEach(c => { const p = c.parentId && ids.has(c.parentId) ? c.parentId : ''; (kids[p] = kids[p] || []).push(c); });
  Object.keys(kids).forEach(k => kids[k].sort(byTime)); if (kids['']) kids[''].reverse(); // threads newest first, replies in order
  return kids;
}
const descendants = (kids, id) => (kids[id] || []).reduce((n, c) => n + 1 + descendants(kids, c.id), 0);
function discForm(key, { label, button, cancel, id }) {
  return `<form class="disc-form" data-disc-form="${escapeHTML(key)}" novalidate>
    <label for="${id}">${escapeHTML(label)}</label>
    <textarea id="${id}" maxlength="2000" rows="${cancel ? 2 : 3}" data-disc-draft="${escapeHTML(key)}" required>${escapeHTML(discDraft[key] || '')}</textarea>
    <p class="disc-error" role="alert" hidden></p>
    <div class="disc-form-actions"><button class="button" type="submit">${escapeHTML(button)}</button>${cancel ? `<button class="text-button" type="button" data-disc-cancel>${escapeHTML(cancel)}</button>` : ''}</div></form>`;
}
function commentHtml(c, kids, depth, parentName, ideaId, d) {
  const replies = kids[c.id] || [], n = descendants(kids, c.id), open = !discCollapsed.has(c.id), safe = escapeHTML(c.id);
  const head = c.deleted ? `<span class="cmt-name removed">Removed comment</span>` : `<strong class="cmt-name">${escapeHTML(personLabel(c.name))}</strong>${c.earlier ? '<span class="cmt-tag">Built on earlier</span>' : ''}`;
  const actions = c.deleted ? '' : [`<button type="button" class="text-button" data-disc-reply="${safe}" aria-expanded="${discUi.reply === c.id}">Reply</button>`,
    c.mine ? `<button type="button" class="text-button" data-disc-edit="${safe}">Edit</button>` : '',
    c.mine || d.moderator ? `<button type="button" class="text-button quiet-danger" data-disc-delete="${safe}">${c.mine ? 'Delete' : 'Remove'}</button>` : ''].join('');
  const text = discUi.edit === c.id ? discForm('edit:' + c.id, { label: 'Edit your comment', button: 'Save', cancel: 'Cancel', id: 'disc-edit-' + safe })
    : `<p class="cmt-text${c.deleted ? ' removed' : ''}">${c.deleted ? 'This comment was removed. Its replies are still here.' : escapeHTML(c.body)}</p>`;
  const confirm = discUi.confirm === c.id ? `<div class="disc-confirm" role="group" aria-label="Confirm"><p>${c.mine ? 'Delete your comment?' : 'Remove this comment?'} Replies to it stay.</p><button type="button" class="button secondary" data-disc-delete-yes="${safe}">${c.mine ? 'Delete' : 'Remove'}</button><button type="button" class="text-button" data-disc-cancel>Cancel</button></div>` : '';
  return `<li class="cmt" data-depth="${Math.min(depth, 6)}">
    <article class="cmt-card" id="cmt-${safe}" tabindex="-1" aria-label="${escapeHTML(c.deleted ? 'Removed comment' : 'Comment by ' + c.name)}">
      <div class="cmt-head">${head}${parentName ? `<span class="cmt-to">↳ ${escapeHTML(parentName)}</span>` : ''}<time datetime="${escapeHTML(c.created)}">${escapeHTML(timeAgo(c.created))}${c.edited ? ' · edited' : ''}</time></div>
      ${text}${discUi.edit === c.id ? '' : `<div class="cmt-actions">${actions}</div>`}${confirm}
    </article>
    ${discUi.reply === c.id ? `<div class="cmt-reply-form">${discForm('reply:' + c.id, { label: `Reply to ${c.name}`, button: 'Post reply', cancel: 'Cancel reply', id: 'disc-reply-' + safe })}</div>` : ''}
    ${replies.length ? `<button type="button" class="cmt-toggle" data-disc-toggle="${safe}" aria-expanded="${open}" aria-controls="replies-${safe}">${open ? `Hide replies` : `Show ${n} ${n === 1 ? 'reply' : 'replies'}`}</button>
      <ol class="cmt-replies" id="replies-${safe}"${open ? '' : ' hidden'}>${replies.map(r => commentHtml(r, kids, depth + 1, c.deleted ? '' : c.name, ideaId, d)).join('')}</ol>` : ''}
  </li>`;
}
const cssEsc = v => typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\\]]/g, '\\$&');
function discussionHtml(id) {
  const d = disc[id];
  if (LOCKED() || !UPLOAD_ON()) return `<p class="quiet">The discussion is for Creators Club members. <a href="${escapeHTML(pageUrl('index.html'))}#mentor-signin">Sign in</a> to join it.</p>`;
  if (!liveIdeas || !d || d.state === 'idle' || d.state === 'loading') return `<p class="quiet" role="status">Loading the discussion…</p>`;
  if (d.state === 'failed') return `<div class="disc-status" role="alert"><p>${escapeHTML(d.error)}</p><button type="button" class="button secondary" data-disc-retry>Try again</button></div>`;
  const kids = discTree(d.comments), tops = kids[''] || [];
  const team = isPrivateIdea(findIdea(id)); // a private project's discussion is for its team only, and says so
  return `${discForm('top', { label: team ? 'Share a thought with the team (only the team and authorized coordinators see it)' : 'Have a thought? Build on this idea with the Squad!', button: 'Post comment', id: 'disc-new' })}
    ${tops.length ? `<ol class="cmt-list">${tops.map(c => commentHtml(c, kids, 0, '', id, d)).join('')}</ol>` : '<p class="quiet disc-empty">No comments yet. Start the conversation: a hook, a twist, a shot idea, who you’d film with.</p>'}
    ${d.next !== null && d.next !== undefined ? `<button type="button" class="button secondary disc-more" data-disc-more${d.state === 'more' ? ' disabled' : ''}>${d.state === 'more' ? 'Loading…' : 'Show earlier conversations'}</button>` : ''}`;
}
function renderDiscussion(id) {
  const area = body.querySelector && body.querySelector(`[data-disc-idea="${cssEsc(id)}"] #disc-area`); if (!area) return;
  const d = disc[id], count = body.querySelector('#disc-count');
  if (count) count.textContent = d && d.state === 'done' && d.total ? String(d.total) : '';
  const focusKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.discDraft : '';
  area.innerHTML = discussionHtml(id);
  if (focusKey) { const el = area.querySelector(`[data-disc-draft="${CSS.escape(focusKey)}"]`); if (el) { el.focus({ preventScroll: true }); el.setSelectionRange(el.value.length, el.value.length); } }
}
const openIdeaId = () => { const el = body.querySelector && body.querySelector('[data-disc-idea]'); return modal.open && el ? el.dataset.discIdea : ''; };
function rerenderDisc(id, then) { const top = modal.scrollTop; renderDiscussion(id); modal.scrollTop = top; if (then) then(); }
async function submitDisc(form) {
  const id = openIdeaId(), key = form.dataset.discForm, box = form.querySelector('textarea'), err = form.querySelector('.disc-error'), go = form.querySelector('[type="submit"]');
  const text = box.value.trim(), d = disc[id]; if (!id || !d) return;
  const fail = msg => { err.textContent = msg; err.hidden = false; status.textContent = msg; go.disabled = false; go.textContent = go.dataset.label || go.textContent; box.focus(); };
  if (!text) return fail('Write your comment first.');
  go.dataset.label = go.textContent; go.disabled = true; go.textContent = key.startsWith('edit:') ? 'Saving…' : 'Posting…'; err.hidden = true;
  try {
    let res;
    if (key.startsWith('edit:')) {
      const cid = key.slice(5), c = d.comments.find(x => x.id === cid);
      res = await discRequest({ action: 'discussion-edit', id: cid, body: text, expect: c ? (c.edited || c.created) : '' });
      if (!res.ok) throw new Error(res.error || '');
      d.comments = d.comments.map(x => x.id === cid ? res.comment : x);
    } else {
      discReq[key] = discReq[key] || reqId();
      res = await discRequest({ action: 'discussion-add', ideaId: id, parentId: key.startsWith('reply:') ? key.slice(6) : '', body: text, requestId: discReq[key] });
      if (!res.ok) throw new Error(res.error || '');
      if (!d.comments.some(x => x.id === res.comment.id)) { d.comments.push(res.comment); d.total++; setCount(id, d.total); }
      if (key.startsWith('reply:')) discCollapsed.delete(key.slice(6));
      delete discReq[key];
    }
    delete discDraft[key]; discUi = { reply: '', edit: '', confirm: '' };
    rerenderDisc(id, () => { const el = document.getElementById('cmt-' + res.comment.id); if (el) { el.classList.add('cmt-new'); el.scrollIntoView({ block: 'nearest' }); el.focus({ preventScroll: true }); } });
    status.textContent = key.startsWith('edit:') ? 'Saved.' : key.startsWith('reply:') ? 'Reply posted.' : 'Comment posted.';
    if (!key.startsWith('edit:')) loadActivity();
  } catch (e) { fail(e.message || 'That didn’t post. Check your connection and try again. Your text is still here.'); }
}
async function deleteDisc(cid) {
  const id = openIdeaId(), d = disc[id]; if (!d) return;
  status.textContent = 'Removing…';
  try {
    const res = await discRequest({ action: 'discussion-delete', id: cid }); if (!res.ok) throw new Error(res.error || '');
    const kids = discTree(d.comments);
    d.comments = descendants(kids, cid) ? d.comments.map(x => x.id === cid ? res.comment : x) : d.comments.filter(x => x.id !== cid);
    d.total = Math.max(0, d.total - 1); setCount(id, d.total); discUi.confirm = '';
    rerenderDisc(id); status.textContent = 'Removed.';
  } catch (e) { status.textContent = e.message || 'That didn’t go through. Try again.'; }
}
async function leadThisIdea(ideaId, btn) {
  btn.disabled = true; status.textContent = '';
  try { const res = await uploadRequest({ action: 'idea-lead', id: ideaId }); if (!res.ok) throw new Error(res.error || ''); upsertIdea(res.idea); openIdea(ideaId); status.textContent = leadsOf(res.idea).length > 1 ? 'You’re co-leading this idea now.' : 'You’re leading this idea now.'; loadActivity(); }
  catch (e) { status.textContent = e.message || 'That didn’t save. Try again.'; btn.disabled = false; }
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-disc-form]'); if (!f) return; e.preventDefault(); submitDisc(f); });
  document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.discDraft; if (k) discDraft[k] = e.target.value; });
  document.addEventListener('keydown', e => { const k = e.target.dataset && e.target.dataset.discDraft; if (k && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submitDisc(e.target.form); } });
  // Phones: keep the box being typed in visible above the keyboard.
  document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.discDraft && innerWidth < 700) setTimeout(() => e.target.scrollIntoView({ block: 'center' }), 300); });
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest) return;
    const id = openIdeaId(), q = sel => t.closest(sel);
    let el;
    if ((el = q('[data-idea-lead]'))) return leadThisIdea(el.dataset.ideaLead, el);
    if (!id) return;
    if (q('[data-disc-jump]')) { e.preventDefault(); const s = document.getElementById('idea-discussion'); s.scrollIntoView({ block: 'start' }); s.focus({ preventScroll: true }); return; }
    if (q('[data-disc-retry]')) return loadDiscussion(id);
    if (q('[data-disc-more]')) return loadDiscussion(id, true);
    if ((el = q('[data-disc-toggle]'))) { const c = el.dataset.discToggle; discCollapsed.has(c) ? discCollapsed.delete(c) : discCollapsed.add(c); return rerenderDisc(id, () => document.querySelector(`[data-disc-toggle="${CSS.escape(c)}"]`)?.focus({ preventScroll: true })); }
    if ((el = q('[data-disc-reply]'))) { const c = el.dataset.discReply; discUi = { reply: discUi.reply === c ? '' : c, edit: '', confirm: '' }; return rerenderDisc(id, () => document.getElementById('disc-reply-' + c)?.focus({ preventScroll: false })); }
    if ((el = q('[data-disc-edit]'))) { const c = el.dataset.discEdit, cm = disc[id].comments.find(x => x.id === c); if (!('edit:' + c in discDraft) && cm) discDraft['edit:' + c] = cm.body; discUi = { reply: '', edit: c, confirm: '' }; return rerenderDisc(id, () => document.getElementById('disc-edit-' + c)?.focus()); }
    if ((el = q('[data-disc-delete]'))) { discUi = { reply: '', edit: '', confirm: el.dataset.discDelete }; return rerenderDisc(id, () => document.querySelector(`[data-disc-delete-yes="${CSS.escape(el.dataset.discDelete)}"]`)?.focus()); }
    if ((el = q('[data-disc-delete-yes]'))) return deleteDisc(el.dataset.discDeleteYes);
    if (q('[data-disc-cancel]')) { const was = discUi.reply || discUi.edit || discUi.confirm; if (discUi.edit) delete discDraft['edit:' + discUi.edit]; discUi = { reply: '', edit: '', confirm: '' }; return rerenderDisc(id, () => document.getElementById('cmt-' + was)?.focus({ preventScroll: true })); }
  });
}
/* Deep links: ideas.html#idea=<id> opens that idea once the Idea Bank has loaded; index.html#call=<id> opens a casting call. */
let deepOpened = '';
function openFromHash() {
  const m = typeof location !== 'undefined' && String(location.hash || '').match(/^#(idea|call)=([\w-]+)$/); if (!m || deepOpened === location.hash) return;
  if (m[1] === 'idea' && has('#idea-grid') && liveIdeas && findIdea(m[2])) { deepOpened = location.hash; openIdea(m[2]); }
  if (m[1] === 'call' && projectById(m[2])) { deepOpened = location.hash; openCast(m[2]); }
}

function flowNav(action) {
  return '<div class="flow-nav" aria-label="Creative blocks">'+Object.entries(flows).map(([k,v]) => `<button class="flow-tab ${k === action ? 'selected' : ''}" data-action="${k}" ${k === action ? 'aria-current="page"' : ''}>${escapeHTML(v.title)}</button>`).join('')+'</div>';
}
function openFlow(action,data) {
  activeFlow = action; const flow = flows[action]; title.textContent = flow.title;
  const nav = flowNav(action);
  if ((action === 'collab' && !openProjects().length) || (action === 'share' && !publishedProjects().length)) {
    const collab = action === 'collab';
    body.innerHTML = nav+emptyState(collab ? 'Something fun is in the works!' : 'Good things are worth sharing.', collab ? 'No collaborations are accepting participants right now. Check back soon, or browse the Idea Bank for one to lead.' : 'Shareable messages will be available when a completed project has a verified published Reel link.', collab ? `<a class="button secondary" href="${IDEAS_URL}" data-tool-page="ideas.html" data-label="Idea Bank">Browse the Idea Bank</a>` : '')+'<div id="previous-draft"></div>';
    const saved = loadDraft(action);
    if (hasDraft(action,saved)) { const area = $('#previous-draft'); const p = document.createElement('p'); p.textContent = 'You have an earlier local draft. You can download it for your records.'; const b = document.createElement('button'); b.className = 'button secondary'; b.textContent = 'Download earlier draft'; b.onclick = () => downloadText(draftText(action,saved),'tot-squad-'+action+'-draft.txt'); area.append(p,b); }
    showModal(); return;
  }
  const label = action === 'share' ? 'message' : 'draft';
  body.innerHTML = nav+`<ol class="steps"><li id="step-write" aria-current="step">1 · Write</li><li id="step-review">2 · Review &amp; copy</li></ol>
    <form id="flow-form"><p>${escapeHTML(flow.intro)}</p>
      ${action === 'pitch' ? '<input type="hidden" name="basedOn" value=""><div id="based-on" class="based-on" hidden></div>' : chooseProject(action,data.project)}
      ${action === 'submit' ? submissionHelp() : ''}
      ${flow.fields.map(fieldHTML).join('')}
      ${action === 'submit' ? '<div class="flow-note"><strong>Before you share</strong><p>Use a link the reviewer can access. Credit collaborators and provide captions or an image description. Keep private client information out.</p><label class="check"><input type="checkbox" name="permission" required> I have permission to share this content and have checked it for private information.</label></div>' : ''}
      <div class="form-actions"><button class="button" type="submit">${action === 'share' ? 'Build my message' : 'Review my draft'}</button><button class="button secondary" type="button" id="save-draft">Save draft</button><button class="button secondary" type="button" id="download-draft">Download</button><button class="button secondary" type="button" id="clear-draft">Clear</button></div>
      <p class="quiet">Drafts stay in this browser. Nothing is sent automatically.</p>
    </form>
    <section id="review" hidden><p>${action === 'share' ? 'Here’s your message. Copy it and share it wherever you like.' : sendsPitch(action) ? 'Check your pitch, then send it. It goes straight into the Idea Bank, and Sarah and Taylor review new pitches.' : 'Check your draft, copy it, then paste it into the right Disco discussion.'}</p>
      <textarea id="review-output" aria-label="${action === 'share' ? 'Shareable message' : 'Draft preview'}" readonly></textarea>
      ${sendsPitch(action) ? pitchSendBox() : ''}
      <div class="form-actions"><button class="button${sendsPitch(action) ? ' secondary' : ''}" type="button" id="copy-review">Copy ${label}</button><button class="button secondary" type="button" id="edit-draft">← Edit</button><button class="button secondary" type="button" id="download-review">Download</button><span id="disco-handoff"></span></div>
      ${action === 'share' ? '<p class="quiet">Copy your message, then paste it wherever you want to share the Reel. Nothing is posted automatically.</p>' : sendsPitch(action) ? '' : '<ol class="handoff-steps"><li>Review and copy your draft.</li><li>Open the Disco discussion.</li><li>Paste your draft, check it, and send it in Disco.</li></ol><p class="quiet">Opening Disco does not submit your draft. Your text stays here until you copy and post it.</p>'}
    </section>`;

  const form = $('#flow-form'); const review = $('#review'); const output = $('#review-output');
  const saved = loadDraft(action);
  for (const el of form.elements) {
    if (!el.name || saved[el.name] == null) continue;
    if (el.type === 'checkbox') el.checked = !!saved[el.name];
    else if (el.tagName !== 'SELECT' || [...el.options].some(o => o.value === saved[el.name])) el.value = saved[el.name];
  }
  if (data.project && form.elements.project && [...form.elements.project.options].some(o => o.value === data.project)) form.elements.project.value = data.project;
  if (data.idea && form.elements.basedOn) {
    const base = ideas().find(i => i.id === data.idea);
    if (base) { form.elements.basedOn.value = base.id; const s = seriesById(base.series); if (s && form.elements.series) form.elements.series.value = s.label; draftDirty = true; stash(); }
  }

  const showBase = () => { const el = $('#based-on'); if (!el) return; const base = ideas().find(i => i.id === form.elements.basedOn.value); el.hidden = !base; el.textContent = base ? 'Building on: '+base.title : ''; };
  const context = () => { const select = form.elements.project; if (!select) return; const p = allProjects.find(p => p.id === select.value); const text = p ? [p.description, p.instructions, dateValid(p.submissionDeadline) ? 'Deadline: '+dateLabel(p.submissionDeadline) : ''].filter(Boolean).join(' · ') : ''; $('#project-context').innerHTML = p ? (text ? `<p>${escapeHTML(text)}</p>` : '')+externalLink(p.discussionUrl,'Read project discussion','text-button') : ''; };
  const counters = () => form.querySelectorAll('.counter').forEach(c => { const n = form.querySelector('#'+c.dataset.for).value.length; const max = Number(c.dataset.max); c.textContent = n.toLocaleString('en-US')+' / '+max.toLocaleString('en-US'); c.classList.toggle('near', n > max * 0.9); });
  const setStep = reviewing => {
    form.hidden = reviewing; review.hidden = !reviewing;
    $('#step-write').toggleAttribute('aria-current', !reviewing); $('#step-review').toggleAttribute('aria-current', reviewing);
    if (reviewing) { $('#step-review').setAttribute('aria-current','step'); output.focus(); } else { $('#step-write').setAttribute('aria-current','step'); }
    modal.scrollTop = 0;
  };
  showBase(); context(); counters();

  form.oninput = () => { draftDirty = true; stash(); context(); counters(); };
  form.onsubmit = e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    for (const el of form.querySelectorAll('[required]:not([type=checkbox])')) if (!el.value.trim()) { el.focus(); status.textContent = 'Complete the required fields.'; return; }
    for (const el of form.querySelectorAll('input[type=url]')) if (el.value && !publicUrl(el.value)) { el.focus(); status.textContent = 'Use a complete https:// or http:// link.'; return; }
    const d = values(); const p = allProjects.find(p => p.id === d.project);
    if (action === 'collab' && !openProjects().some(p => p.id === d.project)) { status.textContent = 'Choose a currently open collaboration.'; return; }
    if (action === 'share' && !publishedProjects().some(p => p.id === d.project)) { status.textContent = 'Choose a published project.'; return; }
    output.value = action === 'share' ? shareText(d) : draftText(action,d);
    const base = ideas().find(i => i.id === d.basedOn);
    const discussion = publicUrl(p?.discussionUrl) || publicUrl(base?.discussionUrl);
    $('#disco-handoff').innerHTML = action === 'share' || sendsPitch(action) ? '' : externalLink(discussion || content.discoUrl, discussion ? 'Open the discussion' : 'Open Social & Sharing chat');
    setStep(true);
    status.textContent = 'Ready for your review. Nothing has been sent.';
  };
  $('#edit-draft').onclick = () => { setStep(false); form.querySelector('input:not([type=hidden]),textarea,select')?.focus(); status.textContent = ''; };
  $('#save-draft').onclick = saveDraft;
  $('#download-draft').onclick = () => downloadText(draftText(action,values()),'tot-squad-'+action+'-draft.txt');
  $('#copy-review').onclick = () => copyText(output.value, output, action === 'share' ? 'Message copied. Paste it where you want to share the Reel.' : 'Draft copied. Open the Disco discussion, paste it, and send it there.');
  $('#download-review').onclick = () => downloadText(output.value,'tot-squad-'+action+'.txt');
  if (sendsPitch(action)) $('#send-pitch').onclick = () => sendPitch(values(), () => {
    memoryDrafts.delete(action); try { localStorage.removeItem('totsquad-'+action+'-v2'); } catch {}
    draftDirty = false;
  });
  $('#clear-draft').onclick = () => {
    memoryDrafts.delete(action);
    try { localStorage.removeItem('totsquad-'+action+'-v2'); status.textContent = 'Draft cleared from this device.'; } catch { status.textContent = 'Current form cleared; browser storage could not be cleared.'; }
    draftDirty = false; form.reset(); showBase(); context(); counters(); setStep(false);
  };
  showModal();
}

/* Quick share for a published Reel: the link with Copy link, a ready caption, and the phone share sheet when available. */
/* ---------- Reels page (reels.html): calendar, board and list, live from the Reels – Status Report sheet ---------- */
const REEL_STAGES = [
  ['casting','Casting'], ['filming','Filming'], ['editing','In edit'], ['upcoming','Up next'], ['posted','Posted'], ['idea','Ideas']
];
const REEL_STAGE_CLASS = { casting:'casting', filming:'filming', editing:'editing', upcoming:'idea', posted:'published', idea:'idea' };
const reelStageLabel = k => k === 'idea' ? 'Idea' : (REEL_STAGES.find(s => s[0] === k) || REEL_STAGES[3])[1];
let reelsData = null, reelsLive = false, reelsUpdated = '', reelsView = 'board', reelsMonth = null;
const normTitle = t => String(t || '').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function reelStatus(raw) {
  const t = String(raw || '').trim().toLowerCase();
  if (!t) return '';
  if (/post|publish|live/.test(t)) return 'posted';
  if (/edit/.test(t)) return 'editing';
  if (/film|shoot/.test(t)) return 'filming';
  if (/cast/.test(t)) return 'casting';
  if (/idea/.test(t)) return 'idea';
  if (/sched|next|soon/.test(t)) return 'upcoming';
  return 'upcoming';
}
// "Sunday 10/18", "11/13", "2026-11-13" → YYYY-MM-DD; the year is whichever puts it closest to today.
function sheetDate(raw, today = new Date()) {
  const t = String(raw || '').trim();
  const iso = t.match(/(\d{4})-(\d{2})-(\d{2})/); if (iso) return iso[0];
  const md = t.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/); if (!md) return '';
  const m = +md[1], d = +md[2]; if (m < 1 || m > 12 || d < 1 || d > 31) return '';
  const pad = n => String(n).padStart(2,'0');
  if (md[3]) { const y = md[3].length === 2 ? 2000 + +md[3] : +md[3]; return `${y}-${pad(m)}-${pad(d)}`; }
  const y0 = today.getFullYear();
  const best = [y0 - 1, y0, y0 + 1].map(y => [y, Math.abs(new Date(y, m - 1, d) - today)]).sort((a,b) => a[1] - b[1])[0][0];
  return `${best}-${pad(m)}-${pad(d)}`;
}
function hubReel(sheetTitle) {
  const key = normTitle(sheetTitle);
  return (content.contentCalendar || []).find(x => x && (normTitle(x.sheetTitle) === key || normTitle(x.title) === key));
}
// One shape for both sources: live sheet rows, or the copy in content.js.
function buildReels(rows, live) {
  return rows.map((r, i) => {
    const hub = live ? hubReel(r.title) : r;
    const project = hub && hub.project ? allProjects.find(p => p.id === hub.project) : null;
    const status = (live ? reelStatus(r.status) : reelStatus(r.status === 'scheduled' ? 'upcoming' : r.status)) || (hub && reelStatus(hub.status === 'scheduled' ? 'upcoming' : hub.status)) || 'upcoming';
    const date = (live ? sheetDate(r.deadline) : '') || (hub && dateValid(hub.date) ? hub.date : '');
    return {
      id: 'r'+i, title: (hub && hub.title) || r.title, lead: r.lead || (hub && hub.lead) || '',
      status, date, posted: status === 'posted' && hub && dateValid(hub.posted) ? hub.posted : '', // the post date, when known; date stays the deadline
      pastDue: live && status !== 'posted' && /past due/i.test(r.deadline || ''),
      prompt: r.prompt || (hub && hub.prompt) || '', briefUrl: publicUrl(r.briefUrl) || publicUrl(hub && hub.briefUrl),
      folderUrl: publicUrl(r.folderUrl) || (status !== 'idea' ? publicUrl(content.submissionFolderUrl) : ''),
      url: publicUrl(hub && hub.url) || publicUrl(project && project.publishedReelUrl),
      image: imageUrl(project && project.thumbnail), people: (project && project.participatingSpecialists) || [],
      projectId: project && isPublished(project) ? project.id : '',
      row: live && r.row ? r.row : 0, raw: live ? r : null // the sheet row, for coordinators' edits
    };
  });
}
// The Reels tracker copied into the site by scripts/sync-from-google.cjs (reels-data.js); content.js is the fallback.
const syncedReels = () => (typeof window !== 'undefined' && window.HUB_REELS && Array.isArray(window.HUB_REELS.reels) && window.HUB_REELS.reels.length) ? window.HUB_REELS : null;
function loadReels() {
  const synced = syncedReels();
  reelsData = synced ? buildReels(synced.reels, true) : buildReels((content.contentCalendar || []).filter(x => x && x.title), false);
  reelsLive = !!synced; reelsUpdated = synced ? synced.updated || '' : '';
  renderReels();
  refreshReelsLive();
}
// Signed in: swap the copy for the sheet as it is right now (and the row numbers coordinators edit by).
let reelsFresh = false;
async function refreshReelsLive() {
  if (!UPLOAD_ON() || !mentorKey() || !has('#reels-view')) return;
  try {
    const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=reels&key=${encodeURIComponent(mentorKey())}`);
    const data = await res.json();
    if (data && data.ok && Array.isArray(data.reels)) setLiveReels(data);
  } catch {}
}
function setLiveReels(data) { reelsData = buildReels(data.reels, true); reelsLive = true; reelsFresh = true; reelsUpdated = data.updated || ''; renderReels(); }

/* Coordinators: add, edit, move and delete Reels from the tracker and the calendar (apps-script/club.gs → admin-reel).
   Every change goes straight into the Reels – Status Report sheet. */
const isCoord = () => !!storageGet(COORD_CODE_KEY);
const REEL_FORM_STAGES = [['casting','Casting'],['filming','Filming'],['editing','In edit'],['upcoming','Scheduled'],['posted','Posted'],['idea','Future idea']];
function reelValues(r) {
  if (!r) return { title:'', lead:'', status:'upcoming', deadline:'', prompt:'', briefUrl:'', folderUrl:'' };
  const raw = r.raw || {};
  return { title: raw.title || r.title, lead: raw.lead || '', status: r.status, deadline: raw.deadline || '', prompt: raw.prompt || '', briefUrl: raw.briefUrl || '', folderUrl: raw.folderUrl || '' };
}
function openReelForm(rid, preset = {}) {
  const r = rid ? (reelsData || []).find(x => x.id === rid) : null;
  if (rid && (!r || !r.row)) { title.textContent = 'Edit Reel'; body.innerHTML = '<p>This Reel is still loading from the sheet. Close this and try again in a few seconds.</p>'; return showModal(); }
  const v = reelValues(r), date = r ? r.date : (dateValid(preset.date) ? preset.date : ''), stage = r ? r.status : (REEL_STAGE_CLASS[preset.stage] ? preset.stage : 'upcoming');
  title.textContent = r ? 'Edit Reel' : 'Add a Reel';
  body.innerHTML = `<p>${r ? 'Changes go straight into the Reels – Status Report sheet.' : 'It goes straight into the Reels – Status Report sheet and shows on the tracker and the calendar.'}</p>
    <form id="reel-form" class="reel-form" novalidate>
      <label for="rf-title">Title</label><input id="rf-title" type="text" maxlength="120" required value="${escapeHTML(v.title)}">
      <label for="rf-lead">Lead</label><input id="rf-lead" type="text" maxlength="80" list="rf-leads" value="${escapeHTML(v.lead)}"><datalist id="rf-leads">${squadNames().map(n => `<option value="${escapeHTML(n)}">`).join('')}</datalist>
      <div class="form-row">
        <div><label for="rf-status">Stage</label><select id="rf-status">${REEL_FORM_STAGES.map(([k,l]) => `<option value="${k}"${k === stage ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <div><label for="rf-date">Deadline</label><input id="rf-date" type="date" value="${escapeHTML(date)}">${r && !date && v.deadline ? `<span class="quiet">On the sheet: ${escapeHTML(v.deadline)}</span>` : ''}</div>
      </div>
      <label for="rf-prompt">Prompt</label><textarea id="rf-prompt" rows="3" maxlength="600" placeholder="What should specialists film?">${escapeHTML(v.prompt)}</textarea>
      <label for="rf-brief">Brief (Google Doc link)</label><input id="rf-brief" type="url" inputmode="url" placeholder="https://docs.google.com/document/d/…" value="${escapeHTML(v.briefUrl)}">
      <label for="rf-folder">Drive folder link <span class="quiet">(optional)</span></label><input id="rf-folder" type="url" inputmode="url" placeholder="https://drive.google.com/drive/folders/…" value="${escapeHTML(v.folderUrl)}">
      <div class="form-actions"><button class="button" type="submit" id="rf-save">${r ? 'Save changes' : 'Add Reel'}</button>${r ? `<button type="button" class="button secondary" data-reel="${r.id}">Cancel</button><button type="button" class="text-button danger" data-action="reel-delete" data-rid="${r.id}">Delete this Reel</button>` : ''}</div>
    </form>`;
  $('#reel-form').onsubmit = ev => { ev.preventDefault(); saveReel(r, date); };
  showModal();
  $('#rf-title').focus();
}
async function reelRequest(payload) {
  return uploadRequest({ action:'admin-reel', coordKey: storageGet(COORD_CODE_KEY) || '', coordName: storageGet(UPLOAD_NAME_KEY) || 'Coordinator', ...payload });
}
function reelError(res) {
  if (res && res.coordLocked) return 'Coordinator tools need the coordinator password. Sign out, then sign in again with it.';
  return (res && res.error) || 'That didn’t save. Try again in a minute.';
}
async function saveReel(r, loadedDate) {
  const val = id => $(id).value.trim(), btn = $('#rf-save');
  const was = reelValues(r), date = $('#rf-date').value;
  const next = { title: val('#rf-title'), lead: val('#rf-lead'), status: $('#rf-status').value, prompt: val('#rf-prompt'), briefUrl: val('#rf-brief'), folderUrl: val('#rf-folder'),
    deadline: r && date === loadedDate ? was.deadline : date }; // an untouched date keeps the sheet's own wording ("PAST DUE", "Sunday 10/18")
  status.textContent = '';
  if (!next.title) { status.textContent = 'Give the Reel a title.'; $('#rf-title').focus(); return; }
  const bad = [['#rf-brief', next.briefUrl], ['#rf-folder', next.folderUrl]].find(([, u]) => u && !/^https:\/\/\S+$/.test(u));
  if (bad) { status.textContent = 'Links need to start with https://'; $(bad[0]).focus(); return; }
  btn.disabled = true; btn.textContent = 'Saving…';
  try {
    const res = await reelRequest(r ? { op:'update', row: r.row, was: was.title, orig: was, reel: next } : { op:'create', reel: next });
    if (!res || !res.ok) { status.textContent = reelError(res); btn.disabled = false; btn.textContent = r ? 'Save changes' : 'Add Reel'; return; }
    setLiveReels(res);
    const saved = (reelsData || []).find(x => x.row === res.row);
    if (saved) { openReel(saved.id); status.textContent = r ? 'Saved.' : 'Added to the tracker.'; }
    else { modal.close(); toast(r ? 'Saved.' : 'Added to the tracker.'); }
  } catch { status.textContent = 'That didn’t save. Check your connection and try again.'; btn.disabled = false; btn.textContent = r ? 'Save changes' : 'Add Reel'; }
}
function openReelDelete(rid) {
  const r = (reelsData || []).find(x => x.id === rid); if (!r || !r.row) return;
  title.textContent = 'Delete this Reel?';
  body.innerHTML = `<p><strong>${escapeHTML(r.title)}</strong> comes off the tracker and the calendar, and its row is removed from the Reels – Status Report sheet. Its brief and Drive folder aren’t touched.</p>
    <div class="form-actions"><button type="button" class="button danger" id="rd-go">Delete</button><button type="button" class="button secondary" data-reel="${r.id}">Keep it</button></div>`;
  $('#rd-go').onclick = async () => {
    const btn = $('#rd-go'); btn.disabled = true; btn.textContent = 'Deleting…'; status.textContent = '';
    try {
      const res = await reelRequest({ op:'delete', row: r.row, was: reelValues(r).title });
      if (!res || !res.ok) { status.textContent = reelError(res); btn.disabled = false; btn.textContent = 'Delete'; return; }
      setLiveReels(res); modal.close(); toast(`Deleted “${r.title}”.`);
    } catch { status.textContent = 'That didn’t delete. Check your connection and try again.'; btn.disabled = false; btn.textContent = 'Delete'; }
  };
  showModal();
}
const dueLabel = r => r.date ? fmt(r.date,{month:'short',day:'numeric'}) : r.pastDue ? 'Past due' : '';
// Dec 11, 2026: a Reel with a known post date shows that date, labelled Posted, wherever it's placed or sorted; its
// deadline stays in date and shows in its details. Reels without one are unchanged.
const shownDate = r => r.posted || r.date;
const postedLabel = (r, opts) => 'Posted ' + fmt(r.posted, opts);
const overdue = r => r.date && !['posted','idea'].includes(r.status) && !upcoming(r.date);
function reelChip(r, cls='reel-chip') {
  return `<button type="button" class="${cls} stage-${REEL_STAGE_CLASS[r.status]}" data-reel="${r.id}"><span class="reel-chip-title">${escapeHTML(r.title)}</span></button>`;
}
function reelCard(r) {
  const due = dueLabel(r);
  return `<button type="button" class="reel-card" data-reel="${r.id}">${r.image ? `<img src="${escapeHTML(r.image)}" alt="" loading="lazy">` : ''}
    <strong>${escapeHTML(r.title)}</strong>
    <span class="reel-card-meta">${r.lead ? escapeHTML(personLabel(r.lead)) : ''}${r.lead && due ? ' · ' : ''}${r.posted ? `<span>${escapeHTML(postedLabel(r,{month:'short',day:'numeric'}))}</span>` : due ? `<span class="${overdue(r) ? 'late' : ''}">${escapeHTML(overdue(r) ? 'Was due '+due : (r.status === 'posted' ? due : 'Due '+due))}</span>` : ''}</span></button>`;
}
function reelsCalendar(list) {
  const today = new Date(); const base = reelsMonth || new Date(today.getFullYear(), today.getMonth(), 1);
  reelsMonth = base;
  const y = base.getFullYear(), m = base.getMonth();
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
  const iso = d => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  const todayIso = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const cells = [];
  for (let i = 0; i < first.getDay(); i++) cells.push('<div class="cal-cell empty" aria-hidden="true"></div>');
  for (let d = 1; d <= days; d++) {
    const due = list.filter(r => shownDate(r) === iso(d));
    const add = isCoord() ? `<button type="button" class="cal-add" data-action="reel-new" data-date="${iso(d)}" aria-label="Add a Reel due ${escapeHTML(first.toLocaleDateString('en-US',{month:'long'}))} ${d}">+</button>` : '';
    cells.push(`<div class="cal-cell${iso(d) === todayIso ? ' today' : ''}${due.length ? ' has' : ''}"><span class="cal-day">${d}${add}</span>${due.map(r => reelChip(r)).join('')}</div>`);
  }
  const monthName = first.toLocaleDateString('en-US',{month:'long',year:'numeric'});
  const inMonth = list.filter(r => shownDate(r) && shownDate(r).startsWith(iso(1).slice(0,7))).sort((a,b) => shownDate(a).localeCompare(shownDate(b)));
  const undated = list.filter(r => !r.date && !['posted','idea'].includes(r.status));
  return `<div class="cal-head-row"><button type="button" class="icon-button" data-month="-1" aria-label="Previous month">‹</button><h2>${monthName}</h2><button type="button" class="icon-button" data-month="1" aria-label="Next month">›</button><button type="button" class="text-button" data-month="0">Today</button></div>
    <div class="cal-grid" role="grid" aria-label="${monthName}">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w => `<div class="cal-dow" aria-hidden="true">${w}</div>`).join('')}${cells.join('')}</div>
    <div class="cal-agenda"><h3>${inMonth.some(r => r.posted) ? 'Due and posted' : 'Due'} in ${first.toLocaleDateString('en-US',{month:'long'})}</h3>${inMonth.length ? `<ul>${inMonth.map(r => `<li>${reelChip(r,'reel-chip reel-row')}<span>${r.posted ? postedLabel(r,{month:'short',day:'numeric'}) : fmt(r.date,{month:'short',day:'numeric'})}</span></li>`).join('')}</ul>` : '<p class="quiet">Nothing due this month.</p>'}</div>
    ${undated.length ? `<div class="cal-undated"><h3>No date yet</h3><div class="chip-row">${undated.map(r => reelChip(r)).join('')}</div></div>` : ''}`;
}
function reelsBoard(list) {
  const byDate = (a,b) => (a.date || '9999').localeCompare(b.date || '9999');
  return `<div class="reel-board">${REEL_STAGES.map(([k,label]) => {
    const items = list.filter(r => r.status === k).sort(k === 'posted' ? (a,b) => (shownDate(b) || '').localeCompare(shownDate(a) || '') : byDate);
    return `<section class="reel-col col-${REEL_STAGE_CLASS[k]}" aria-label="${label}"><h2><span class="stage stage-${REEL_STAGE_CLASS[k]}">${label}</span><span class="count">${items.length}</span></h2>${isCoord() ? `<button type="button" class="text-button col-add" data-action="reel-new" data-stage="${k}">+ Add a Reel</button>` : ''}${items.length ? items.map(reelCard).join('') : '<p class="quiet">Nothing here right now.</p>'}</section>`;
  }).join('')}</div>`;
}
function reelsList(list) {
  const byDate = (a,b) => (a.date || '9999').localeCompare(b.date || '9999');
  const groups = [['In progress', list.filter(r => !['posted','idea'].includes(r.status)).sort(byDate)], ['Posted', list.filter(r => r.status === 'posted').sort((a,b) => (shownDate(b) || '').localeCompare(shownDate(a) || ''))], ['Ideas', list.filter(r => r.status === 'idea')]].filter(([,l]) => l.length);
  return groups.map(([h,l]) => `<h2 class="list-head">${h} <span class="quiet">${l.length}</span></h2><ul class="reel-list">${l.map(r => `<li><button type="button" class="reel-line" data-reel="${r.id}">${shownDate(r) ? `<time datetime="${shownDate(r)}"><b>${fmt(shownDate(r),{month:'short'})}</b>${fmt(shownDate(r),{day:'numeric'})}</time>` : `<time class="tbd"><b>Date</b>TBD</time>`}<span class="reel-line-text"><strong>${escapeHTML(r.title)}</strong><span>${[r.lead ? 'Led by '+escapeHTML(r.lead) : '', r.posted ? escapeHTML(postedLabel(r,{month:'short',day:'numeric'})) : ''].filter(Boolean).join(' · ')}</span></span><span class="stage stage-${REEL_STAGE_CLASS[r.status]}">${reelStageLabel(r.status)}</span></button></li>`).join('')}</ul>`).join('');
}
function renderReels() {
  if (!has('#reels-view')) return;
  const list = reelsData || [];
  const q = new URLSearchParams(location.search).get('view');
  if (!renderReels.started) { renderReels.started = true; if (['calendar','board','list'].includes(q)) reelsView = q; }
  ['calendar','board','list'].forEach(v => { const t = document.getElementById ? document.getElementById('tab-'+v) : null; if (t) { t.setAttribute('aria-selected', String(v === reelsView)); t.tabIndex = v === reelsView ? 0 : -1; } });
  const live = list.filter(r => !['posted','idea'].includes(r.status)).length;
  if (has('#reels-summary')) $('#reels-summary').textContent = list.length ? `${live} in progress, ${list.filter(r => r.status === 'posted').length} posted.` : '';
  if (has('#reels-sheet')) $('#reels-sheet').innerHTML = (isCoord() && UPLOAD_ON() ? '<button type="button" class="button" data-action="reel-new">Add a Reel</button>' : '') + (UPLOAD_ON() ? uploadButton('Upload your clips','collab','','button'+(isCoord() ? ' secondary' : '')) : '');
  if (has('#reels-source')) $('#reels-source').textContent = reelsFresh ? 'Live from the Reels tracker' : reelsLive ? `From the Reels tracker${reelsUpdated ? ' · copied '+new Date(reelsUpdated).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}) : ''}` : '';
  $('#reels-view').innerHTML = !list.length ? emptyState('No Reels yet.','New Reels show up here as soon as Sarah and Taylor add them.', '', ICON.play)
    : reelsView === 'calendar' ? reelsCalendar(list) : reelsView === 'list' ? reelsList(list) : reelsBoard(list);
}
/* Briefs: the Google Doc linked in the sheet, shown in the Reel's details (apps-script/upload.gs → ?action=brief). */
const briefDocId = url => { const m = String(url || '').match(/\/document\/d\/([\w-]{20,})/); return m ? m[1] : ''; };
function briefLink(href) {
  try { const u = new URL(href); if (u.hostname === 'www.google.com' && u.pathname === '/url' && u.searchParams.get('q')) return publicUrl(u.searchParams.get('q')); } catch {}
  return publicUrl(href);
}
// Upload folders named in a brief: Tot Squad's Drive is private, so they become the in-app upload button.
const DRIVE_FOLDER_RE = /(https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/[\w-]+\S*)/;
const isDriveFolder = href => !!href && /^https:\/\/drive\.google\.com\/drive\/(u\/\d+\/)?folders\//.test(href);
function briefUpload(project) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'text-button'; b.textContent = 'Upload your clips here';
  b.dataset.action = 'upload'; b.dataset.dest = 'collab'; if (project) b.dataset.project = project; return b;
}
// Rebuild the exported doc with a short list of safe elements; everything else is dropped or unwrapped.
function renderBrief(target, html, project = '') {
  target.replaceChildren();
  if (typeof DOMParser === 'undefined') { const p = document.createElement('p'); p.textContent = String(html).replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); target.append(p); return; }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const MAP = { H1:'h3', H2:'h3', H3:'h4', H4:'h4', H5:'h4', H6:'h4', P:'p', UL:'ul', OL:'ol', LI:'li', BR:'br', STRONG:'strong', B:'strong', EM:'em', I:'em', TABLE:'table', TBODY:'tbody', THEAD:'thead', TR:'tr', TD:'td', TH:'th', HR:'hr' };
  const walk = (node, out) => {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        if (!n.textContent) continue;
        const parts = UPLOAD_ON() ? n.textContent.split(DRIVE_FOLDER_RE) : [n.textContent]; // pasted folder links too
        parts.forEach((part, i) => { if (i % 2) out.append(briefUpload(project)); else if (part) out.append(document.createTextNode(part)); });
        continue;
      }
      if (n.nodeType !== 1 || ['SCRIPT','STYLE','HEAD','META','TITLE','IFRAME','OBJECT','FORM','INPUT','BUTTON','SVG'].includes(n.tagName)) continue;
      const style = (n.getAttribute('style') || '').toLowerCase();
      if (n.tagName === 'A' && UPLOAD_ON() && isDriveFolder(briefLink(n.getAttribute('href')))) { out.append(briefUpload(project)); continue; }
      if (n.tagName === 'A') { const href = briefLink(n.getAttribute('href')); if (href) { const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; walk(n, a); out.append(a); } else walk(n, out); continue; }
      if (n.tagName === 'IMG') { const src = n.getAttribute('src') || ''; if (/^https:\/\/[\w.-]*googleusercontent\.com\//.test(src)) { const img = document.createElement('img'); img.src = src; img.alt = ''; img.loading = 'lazy'; img.className = 'brief-img'; out.append(img); } continue; }
      if (n.tagName === 'SPAN' && /font-weight:\s*(700|bold)/.test(style)) { const b = document.createElement('strong'); walk(n, b); out.append(b); continue; }
      if (n.tagName === 'SPAN' && /font-style:\s*italic/.test(style)) { const i = document.createElement('em'); walk(n, i); out.append(i); continue; }
      const tag = MAP[n.tagName];
      if (!tag) { walk(n, out); continue; }
      const el = document.createElement(tag); walk(n, el);
      if (['p','h3','h4','li'].includes(tag) && !el.textContent.trim() && !el.querySelector('img')) continue;
      out.append(el);
    }
  };
  walk(doc.body, target);
  if (!target.textContent.trim() && !target.querySelector('img')) { const p = document.createElement('p'); p.className = 'quiet'; p.textContent = 'This brief is empty.'; target.append(p); }
}
function loadBrief(r) {
  const id = briefDocId(r.briefUrl), box = document.getElementById ? document.getElementById('brief-body') : null;
  if (!id || !box) return;
  const brief = syncedReels() && window.HUB_REELS.briefs && window.HUB_REELS.briefs[id];
  const later = () => { box.innerHTML = `<p class="quiet">The brief is on its way. ${r.lead ? 'Ask '+escapeHTML(r.lead)+' in Disco if you need it sooner.' : ''}</p>`; };
  if (brief) return renderBrief(box, brief.html, r.title);
  if (!UPLOAD_ON() || !mentorKey()) return later();
  // A brief added since the last copy: read it live.
  fetch(`${publicUrl(content.uploadEndpoint)}?action=brief&id=${encodeURIComponent(id)}&key=${encodeURIComponent(mentorKey())}`).then(res => res.json())
    .then(d => { if (d && d.ok && d.html) renderBrief(box, d.html, r.title); else later(); }).catch(later);
}

function openReel(id) {
  const r = (reelsData || []).find(x => x.id === id); if (!r) return;
  title.textContent = r.title;
  const due = r.posted ? postedLabel(r,{month:'long',day:'numeric',year:'numeric'}) + (r.date ? ' · was due ' + fmt(r.date,{weekday:'long',month:'long',day:'numeric'}) : '') : r.date ? (r.status === 'posted' ? 'Posted '+fmt(r.date,{month:'long',day:'numeric'}) : (overdue(r) ? 'Was due ' : 'Due ')+fmt(r.date,{weekday:'long',month:'long',day:'numeric'})) : r.pastDue ? 'Past due' : r.status === 'idea' ? '' : 'Deadline not set';
  const live = !['posted','idea'].includes(r.status);
  body.innerHTML = `${r.image ? `<img class="reel-detail-art" src="${escapeHTML(r.image)}" alt="">` : ''}
    <p class="reel-detail-meta"><span class="stage stage-${REEL_STAGE_CLASS[r.status]}">${reelStageLabel(r.status)}</span>${r.lead ? `<span>Led by ${escapeHTML(personLabel(r.lead))}</span>` : ''}${due ? `<span>${escapeHTML(due)}</span>` : ''}</p>
    ${r.prompt ? `<h3 class="cal-head">The prompt</h3><p>${escapeHTML(r.prompt)}</p>` : ''}
    ${r.people.length ? `<h3 class="cal-head">Featuring</h3><p>${escapeHTML(r.people.join(', '))}</p>` : ''}
    <div class="button-row">${r.status === 'posted' && r.url ? externalLink(r.url,'Watch','button') : ''}${r.lead && r.status !== 'posted' ? messageLead(r.lead) : ''}${r.projectId ? `<button type="button" class="button secondary" data-action="reel-share" data-project="${escapeHTML(r.projectId)}">Share</button>` : ''}${live ? uploadButton('Upload your clips','collab',r.title) : ''}${!UPLOAD_ON() && live && r.folderUrl ? externalLink(r.folderUrl,'Open the folder','button secondary') : ''}</div>
    ${isCoord() && r.row ? `<div class="coord-row"><span class="quiet">Coordinator</span><button type="button" class="text-button" data-action="reel-edit" data-rid="${r.id}">Edit</button><button type="button" class="text-button danger" data-action="reel-delete" data-rid="${r.id}">Delete</button></div>` : ''}
    ${r.briefUrl && briefDocId(r.briefUrl) ? `<section class="reel-brief" aria-labelledby="brief-head"><div class="reel-brief-top"><h3 class="cal-head" id="brief-head">The brief</h3></div><div class="brief-body" id="brief-body" data-doc="${escapeHTML(briefDocId(r.briefUrl))}"><p class="quiet">Loading the brief…</p></div></section>` : ''}`;
  if (r.briefUrl) loadBrief(r);
  showModal();
}

/* ---------- Send a pitch to the pitch sheet (apps-script/upload.gs) ---------- */
const sendsPitch = action => action === 'pitch' && UPLOAD_ON();
function pitchSendBox() {
  const savedName = storageGet(UPLOAD_NAME_KEY) || '';
  return `<div class="send-box" id="send-box">
    <label for="send-name">Your name</label><select id="send-name"><option value="">Choose your name</option>${squadNames().map(n => `<option${n === savedName ? ' selected' : ''}>${escapeHTML(n)}</option>`).join('')}</select>
    <input class="hp" id="send-website" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="form-actions"><button class="button" type="button" id="send-pitch">Send pitch</button></div></div>`;
}
async function sendPitch(d, onSent) {
  const name = $('#send-name').value, btn = $('#send-pitch');
  if (!name) { status.textContent = 'Choose your name first.'; $('#send-name').focus(); return; }
  const base = ideas().find(i => i.id === d.basedOn);
  const pitch = { title:d.title, series:d.series, audience:d.audience, idea:d.idea, hook:d.hook, takeaway:d.takeaway, shots:d.shots, format:d.format, lead:d.lead, support:d.support, basedOn: base ? base.title : '' };
  btn.disabled = true; btn.textContent = 'Sending…'; status.textContent = '';
  try {
    const res = await uploadRequest({ action:'pitch', name, pitch, website: $('#send-website').value });
    if (!res.ok) { status.textContent = res.error || 'That didn’t send. Try again in a minute.'; btn.disabled = false; btn.textContent = 'Send pitch'; return; }
    storageSet(UPLOAD_NAME_KEY, name);
    if (res.idea) upsertIdea(res.idea);
    btn.textContent = 'Sent'; status.innerHTML = `Pitch sent! It’s in the Idea Bank now. ${has('#idea-grid') ? '' : `<a class="text-button" href="${escapeHTML(IDEAS_URL)}" data-tool-page="ideas.html" data-label="Idea Bank">See it in the Idea Bank</a> `}${chatLink(content.discoUrl)}`;
    onSent && onSent();
  } catch { status.textContent = 'That didn’t send. Check your connection and try again.'; btn.disabled = false; btn.textContent = 'Send pitch'; }
}

/* ---------- Upload clips straight to Drive (apps-script/upload.gs) ---------- */
const UPLOAD_ON = () => !!publicUrl(content.uploadEndpoint);
// Local design preview only (.qa/preview sets testBackend in its copy of content.js; the published content.js never has it):
// confirmations say plainly that nothing was sent.
const SIMULATED = () => content.testBackend === true;
const simulatedNote = (what = 'This upload was simulated. No file reached Drive.') => SIMULATED() ? `<strong class="simulated">Preview only: ${escapeHTML(what)}</strong> ` : '';
try { localStorage.removeItem('totsquad-upload-passcode'); } catch {} // the old Squad passcode is no longer used
const UPLOAD_NAME_KEY = 'totsquad-upload-name';
function uploadTargets() {
  const live = ['casting','filming','editing','scheduled'];
  const titles = [...content.activeCollaborations.filter(p => p.status !== 'published').map(p => p.title),
    ...(content.contentCalendar || []).filter(x => x && live.includes(x.status) && x.status !== 'casting').map(x => x.title),
    ...(reelsData || []).filter(r => ['filming','editing','upcoming'].includes(r.status)).map(r => r.title)];
  return [...new Set(titles.filter(Boolean))];
}
// Meet the Squad: a card shows the full name once that person has claimed it.
const shownName = p => (squadClaims.find(c => sameName(c.claimed, p.name)) || {}).name || p.name;
function baseSquadNames() { return [...new Set([...(content.featuredSpecialists || []).map(p => p && p.name), content.leader && content.leader.name].filter(Boolean))].sort(); }
/* Once someone claims their Squad name and adds their last name, name pickers show the full name (first and last) instead of the first-name
   placeholder (apps-script ?action=claimed). The claim list and the set-up form still use baseSquadNames(). */
// Signed in, the claim and bio lists come with full names; signed out, the script sends first name and last initial.
const signedInKey = () => !LOCKED() && mentorKey() ? `&key=${encodeURIComponent(mentorKey())}` : '';
let squadClaims = (() => { try { return JSON.parse(storageGet('totsquad-claims') || '[]'); } catch { return []; } })();
function squadNames() {
  const full = n => (squadClaims.find(c => sameName(c.claimed, n)) || {}).name || n;
  return [...new Set(baseSquadNames().map(full))].sort();
}
async function loadClaims() {
  if (!UPLOAD_ON() || typeof fetch !== 'function') return;
  try {
    const d = await (await fetch(`${publicUrl(content.uploadEndpoint)}?action=claimed${signedInKey()}`)).json(); // full names only with a sign-in
    if (!d || !Array.isArray(d.claims)) return;
    const changed = JSON.stringify(d.claims) !== JSON.stringify(squadClaims);
    squadClaims = d.claims; storageSet('totsquad-claims', JSON.stringify(d.claims));
    if (changed && typeof renderDashboard === 'function' && has('#club-dash')) renderDashboard();
    if (changed && has('#squad-grid')) renderSquad();
  } catch {}
}
// Upload button when the form is set up, otherwise a link to the Drive folder.
function uploadButton(label, dest, project, cls='button', fallbackUrl) {
  if (!UPLOAD_ON()) return externalLink(fallbackUrl || (dest === 'broll' ? brollFolder() : content.submissionFolderUrl), label, cls);
  return `<button type="button" class="${escapeHTML(cls)}" data-action="upload" data-dest="${escapeHTML(dest)}"${project ? ` data-project="${escapeHTML(project)}"` : ''}>${escapeHTML(label)}</button>`;
}
const sizeLabel = n => n >= 1e9 ? (n/1e9).toFixed(1)+' GB' : n >= 1e6 ? Math.round(n/1e6)+' MB' : Math.max(1, Math.round(n/1e3))+' KB';
/* Who clips are from (Dec 2, 2026). Signed out: you type your name (no account needed). Signed in with your own
   password: "Uploading as <your name>", because the script credits your account whatever the page sends; clips for
   someone else go through the no-sign-in form. Coordinators upload for anyone: their list is the live Creators Club
   roster (?action=club), so new members show up without editing content.js, plus "Someone else". */
let uploadMode = 'open', uploadRoster = null;
async function loadUploadRoster() {
  if (uploadRoster || !UPLOAD_ON() || typeof fetch !== 'function') return uploadRoster;
  try { const d = await (await fetch(`${publicUrl(content.uploadEndpoint)}?action=club&key=${encodeURIComponent(mentorKey())}`)).json(); if (d && d.ok && Array.isArray(d.roster)) uploadRoster = [...new Set(d.roster.map(n => String(n || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)); } catch {}
  return uploadRoster;
}
const uploadNames = () => uploadRoster || squadNames(); // the Meet the Squad names stand in until the roster loads
const uploadOptions = pick => `<option value="">Choose a name</option>${uploadNames().map(n => `<option${sameName(n, pick) ? ' selected' : ''}>${escapeHTML(n)}</option>`).join('')}<option value="-">Someone else</option>`;
/* The same "who is this from" for the B-roll and Photo Bucket forms. open: a typed name (signed out, or a signed-in
   creator sending someone else's); member: their own account; coord: the live roster or "Someone else". */
const contributorMode = (d = {}) => LOCKED() || d.open ? 'open' : isAccount() && myName() ? 'member' : 'coord';
const onBehalf = () => uploadMode === 'open' && !LOCKED(); // signed in, sending someone else's: self-reported, like a signed-out upload
function contributorFieldHTML(mode, savedName, noun) {
  if (mode === 'open') return `<label for="up-name">${onBehalf() ? 'Their name, as it appears in Disco' : 'Your name, as it appears in Disco'}</label>
        <input id="up-name" type="text" autocomplete="${onBehalf() ? 'off' : 'name'}" maxlength="80" value="${onBehalf() ? '' : escapeHTML(savedName)}" required>`;
  if (mode === 'member') return `<p class="upload-as">Uploading as <strong>${escapeHTML(myName())}</strong></p>
      <input id="up-name" type="hidden" value="${escapeHTML(myName())}">
      <p class="quiet upload-other">${noun} are credited to your account. <button class="text-button" type="button" data-upload-other>Uploading for someone else?</button></p>`;
  return `<label for="up-name">Whose ${noun.toLowerCase()} are these?</label>
      <select id="up-name" required>${uploadOptions(savedName)}</select>
      <div id="up-other-row" hidden><label for="up-other">Their name, as it appears in Disco</label><input id="up-other" type="text" autocomplete="off" maxlength="80"></div>`;
}
function wireContributor(savedName, reopen) { // after the form is on the page
  if (uploadMode === 'member') { const other = body.querySelector ? body.querySelector('[data-upload-other]') : null; if (other) other.onclick = reopen; return; }
  if (uploadMode !== 'coord') return;
  const pick = $('#up-name'), otherRow = $('#up-other-row'), mode = uploadMode, sync = () => { otherRow.hidden = pick.value !== '-'; };
  pick.onchange = sync;
  loadUploadRoster().then(names => { // the roster arrived: rebuild the list, keeping the choice
    if (!names || uploadMode !== mode || !modal.open || $('#up-name') !== pick) return;
    const was = pick.value; pick.innerHTML = uploadOptions(was && was !== '-' ? was : savedName); if (was === '-') pick.value = '-'; sync();
  });
}
function contributorFromForm() { // { name } or { error, focus }
  const picked = $('#up-name').value, other = uploadMode === 'coord' && picked === '-';
  const name = String((other ? $('#up-other').value : picked) || '').trim();
  if (other && !name) return { error: 'Add their name first.', focus: '#up-other' };
  if (!name) return { error: uploadMode === 'open' ? 'Add your name first.' : 'Choose a name first.', focus: '#up-name' };
  return { name };
}
function openUpload(d={}) {
  title.textContent = 'Upload your clips';
  const targets = uploadTargets();
  const project = d.project ? (allProjects.find(p => p.id === d.project) || {}).title || d.project : '';
  const dest = d.dest === 'collab' ? (project || targets[0] || '') : 'broll';
  const savedName = storageGet(UPLOAD_NAME_KEY) || '';
  uploadMode = contributorMode(d);
  if (uploadMode === 'open') { // any specialist, no password: B-roll only
    body.innerHTML = `<p>${onBehalf() ? 'Send B-roll for someone else. It’s credited to the name you type, and a coordinator checks every clip before it joins the library.' : 'Share clips any specialist can drop into a Squad Reel. A coordinator checks every clip before it joins the library.'}</p>
      <form id="upload-form" novalidate>
        ${contributorFieldHTML('open', savedName, 'Clips')}
        <input id="up-dest" type="hidden" value="broll">
        ${pickDropHTML('up', `<label for="up-files">Videos or photos</label>
        <input id="up-files" type="file" accept="video/*,image/*" multiple required>`)}
        <p class="quiet">Vertical (9:16), 3 to 15 seconds, no talking or music. Up to 2 GB per file.</p>
        <p class="quiet">Name each clip Subject - What Happens, like <code>Stroller - One Hand Fold</code>, so it lands in the right shot category.</p>
        <ul class="upload-list" id="upload-list" aria-live="polite"></ul>
        <label class="check agree"><input type="checkbox" id="up-agree">Everyone on camera said yes, and there are no babies’ faces, client names, registries or order details.</label>
        <div class="form-actions"><button class="button" type="submit" id="up-go">Upload</button></div>
      </form>`;
    $('#upload-form').onsubmit = ev => { ev.preventDefault(); runUpload(); };
    wireUploadPicker();
    return showModal();
  }
  const member = uploadMode === 'member';
  body.innerHTML = `<p>${member ? 'Your clips go straight into the Squad’s Google Drive, in a folder with your name. No Drive link needed.' : 'Clips go straight into the Squad’s Google Drive, in a folder with that person’s name. No Drive link needed.'}</p>
    <form id="upload-form" novalidate>
      ${contributorFieldHTML(uploadMode, savedName, 'Clips')}
      <label for="up-dest">What are these for?</label>
      <select id="up-dest"><option value="broll"${dest === 'broll' ? ' selected' : ''}>B-roll library (extra footage for Reels)</option>${targets.map(t => `<option value="${escapeHTML(t)}"${t === dest ? ' selected' : ''}>${escapeHTML(t)}</option>`).join('')}</select>
      ${pickDropHTML('up', `<label for="up-files">Videos or photos</label>
      <input id="up-files" type="file" accept="video/*,image/*" multiple required>`)}
      <p class="quiet">Vertical (9:16) is best. Up to 2 GB per file. For B-roll, name each clip Subject - What Happens, like <code>Stroller - One Hand Fold</code>.</p>
      <ul class="upload-list" id="upload-list" aria-live="polite"></ul>
      <div class="form-actions"><button class="button" type="submit" id="up-go">Upload</button></div>
    </form>`;
  $('#upload-form').onsubmit = ev => { ev.preventDefault(); runUpload(); };
  wireContributor(savedName, () => openUpload({ dest: 'broll', open: true }));
  wireUploadPicker();
  const destSel = $('#up-dest'); if (destSel) destSel.onchange = () => { pickOf('up').items.forEach(x => { if (x.state !== 'uploaded') x.url = ''; }); }; // a new destination means new Drive sessions
  showModal();
}
const uploadCheck = f => !/^(video|image)\//.test(castFileType(f)) ? 'Only videos and photos can be uploaded here.' : f.size > 2 * 1024 ** 3 ? 'Files can be up to 2 GB each.' : '';
function wireUploadPicker() { wirePicker('up', { input: '#up-files', drop: '#up-drop', list: 'upload-list', row: 'up', go: 'up-go', idle: 'Upload', check: uploadCheck }); }
async function uploadRequest(payload) {
  const res = await fetch(content.uploadEndpoint, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({ ...payload, key: mentorKey() }) });
  const data = await res.json(); if (data && data.locked) data.error = 'Your sign-in on this device has expired. Sign out, then sign in again.';
  return data;
}
function putFile(url, file, onProgress, type, from = 0) { // type: when the browser didn't name it (a HEIC photo), the one the upload was started with; from: Drive already has the bytes before it
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.setRequestHeader('Content-Type', type || file.type);
    if (from > 0) xhr.setRequestHeader('Content-Range', `bytes ${from}-${file.size - 1}/${file.size}`);
    xhr.upload.onprogress = e => { if (e.lengthComputable) onProgress((from + e.loaded) / file.size); };
    xhr.onload = () => { if (xhr.status < 200 || xhr.status >= 300) return reject(new Error('status '+xhr.status)); let id = ''; try { id = JSON.parse(xhr.responseText || '{}').id || ''; } catch {} resolve(id); };
    xhr.onerror = () => reject(new Error('network'));
    xhr.send(from > 0 ? file.slice(from) : file);
  });
}
/* Before sending a file again, ask its Drive upload session how far it got (Drive's resumable-upload status check).
   Only a clear answer moves on:
     finished (200/201)            → it's already in Drive: counted as Uploaded, never sent again
     part-sent (308 + Range)       → continue in the same session from the next byte
     nothing kept (308, no Range)  → start over in the same session (one session can only ever make one file)
     session gone (404/410)        → a new upload
   Anything else is unknown: nothing new starts on its own (the file is marked so, with Send again as a choice the
   person makes), and if Drive can't be reached at all it stays Failed until a retry can ask again. */
function uploadStatus(url, size) {
  return new Promise(resolve => {
    const xhr = new XMLHttpRequest();
    try { xhr.open('PUT', url); xhr.setRequestHeader('Content-Range', `bytes */${size}`); } catch { return resolve({ unknown: true }); }
    xhr.onload = () => {
      if (xhr.status === 200 || xhr.status === 201) { let id = ''; try { id = JSON.parse(xhr.responseText || '{}').id || ''; } catch {} return resolve({ done: true, id }); }
      if (xhr.status === 308) { const r = String(xhr.getResponseHeader('Range') || ''), m = r.match(/^bytes=0-(\d+)$/); return resolve(!r ? { offset: 0 } : m ? { offset: Number(m[1]) + 1 } : { unknown: true }); }
      if (xhr.status === 404 || xhr.status === 410) return resolve({ expired: true });
      resolve({ unknown: true });
    };
    xhr.onerror = () => resolve({ offline: true });
    xhr.send();
  });
}

/* ---------- Choosing and sending files (Dec 5, 2026): casting calls and the B-roll / collaboration upload ----------
   One picker for both: drag files onto it or tap Browse files (the real file input covers it, so mobile, keyboard and
   screen readers get the browser's own picker). Add more, remove any, clear all. Each file is checked on its own: one
   that can't go stays listed with the reason and never blocks the others. Sending is one action; behind it, each file
   goes one at a time through the same upload start and Drive session as before. A file marked Uploaded is never sent
   again, and a retry checks the old Drive session first (uploadStatus). Uploads need this page open until they finish.
   The Photo Bucket keeps its own picker. */
const picks = {}; // form key ('cast:<call id>' | 'up') -> { items: [{ file, state, note, progress, url }], busy, conf }
const PICK_STATE = { ready: 'Ready', uploading: 'Uploading', uploaded: 'Uploaded', failed: 'Failed', invalid: 'Can’t send' };
const PICK_NOTE = { network: 'Upload stopped. Check your connection, then retry.', offline: 'Couldn’t reach Drive to check this upload. Check your connection, then retry.',
  unsure: 'Couldn’t confirm whether this upload finished, so it wasn’t sent again. It may already be in Drive. Retry checks again; Send again uploads it as a new file.' };
const pickOf = key => picks[key] = picks[key] || { items: [], busy: false };
const sameFile = (a, b) => a.name === b.name && a.size === b.size && (a.lastModified || 0) === (b.lastModified || 0);
const sendable = pk => pk.items.filter(x => x.state === 'ready' || x.state === 'failed');
function addPicks(key, files, check) {
  const pk = pickOf(key); if (pk.busy) return;
  if (pk.conf && pk.conf.single) { const f = [...(files || [])].pop(); if (!f) return; pk.items = []; files = [f]; } // one file (a video pitch): a new choice replaces the last
  [...(files || [])].forEach(f => { if (!f || pk.items.some(x => sameFile(x.file, f))) return; const note = check(f); pk.items.push({ file: f, state: note ? 'invalid' : 'ready', note, progress: 0, url: '' }); });
}
const pickKind = items => { const photos = items.filter(x => /^image\//.test(castFileType(x.file))).length; return !photos ? 'video' : photos === items.length ? 'photo' : 'file'; };
// "Submit video", "Submit 3 videos", "Submit 5 photos", "Submit 4 files"; after a failure, "Retry 2 failed videos".
function pickLabel(items) {
  const n = items.length, k = pickKind(items), retry = items.every(x => x.state === 'failed');
  return retry ? `Retry ${n === 1 ? 'the failed ' + k : n + ' failed ' + k + 's'}` : `Submit ${n === 1 ? k : n + ' ' + k + 's'}`;
}
// what: 'videos' | 'photos' | 'files', from what the form takes.
function pickDropHTML(id, inputHTML, what = 'files') {
  return `<div class="drop" id="${id}-drop">${inputHTML}
        <span class="drop-title" aria-hidden="true">Drag and drop your ${what} here, or browse your device.</span>
        <span class="drop-or" id="${id}-drop-help">You can add more ${what} before submitting.</span>
        <span class="drop-touch" aria-hidden="true">Choose one or more ${what} from your device. You can add more before submitting.</span>
        <span class="button secondary drop-browse" aria-hidden="true">Browse files</span></div>`;
}
function renderPicks(key) {
  const pk = pickOf(key), c = pk.conf; if (!c) return;
  const list = $('#' + c.list), live = pk.items.filter(x => x.state !== 'invalid'), total = live.reduce((n, x) => n + x.file.size, 0);
  const row = (x, i) => `<li id="${c.row}-${i}" class="pick ${x.state}"><span class="pick-name">${escapeHTML(x.file.name)} <small>${sizeLabel(x.file.size)}</small></span>${x.state === 'uploading' || x.state === 'uploaded' ? `<progress max="1" value="${x.state === 'uploaded' ? 1 : x.progress}"></progress>` : ''}<small class="up-state">${x.state === 'uploading' ? `Uploading ${Math.round(x.progress * 100)}%` : x.note ? `${PICK_STATE[x.state]}: ${escapeHTML(x.note)}` : PICK_STATE[x.state]}</small>${!pk.busy && x.state === 'failed' ? `<button class="text-button" type="button" data-pick-retry="${escapeHTML(key)}" data-i="${i}">Retry</button>` : ''}${!pk.busy && x.state === 'failed' && x.unsure ? `<button class="text-button" type="button" data-pick-fresh="${escapeHTML(key)}" data-i="${i}">Send again</button>` : ''}${!pk.busy && x.state !== 'uploaded' ? `<button class="pick-x" type="button" data-pick-remove="${escapeHTML(key)}" data-i="${i}" aria-label="Remove ${escapeHTML(x.file.name)}">×</button>` : ''}</li>`;
  if (list) list.innerHTML = pk.items.length ? `<li class="pick-sum"><span>${plural2(live.length, 'file')} selected${live.length ? ' · ' + sizeLabel(total) : ''}</span>${pk.busy || !pk.items.some(x => x.state !== 'uploaded') ? '' : `<button class="text-button" type="button" data-pick-clear="${escapeHTML(key)}">Clear</button>`}</li>${pk.items.map(row).join('')}` : '';
  const go = $('#' + c.go); if (!go) return;
  go.disabled = pk.busy;
  if (pk.busy) { go.textContent = 'Uploading…'; return; }
  const s = sendable(pk); go.textContent = s.length ? pickLabel(s) + (c.extra ? c.extra() : '') : c.idle;
}
function wirePicker(key, conf) {
  const pk = pickOf(key); pk.conf = conf; // what was picked, sent or failed stays listed until the whole submission is done
  const input = $(conf.input), zone = $(conf.drop);
  if (input) {
    input.onchange = () => { addPicks(key, input.files, conf.check); try { input.value = ''; } catch {} renderPicks(key); status.textContent = ''; };
    if (input.setAttribute) input.setAttribute('aria-describedby', conf.drop.slice(1) + '-help');
  }
  if (zone && zone.addEventListener && zone.classList) {
    const on = e => { e.preventDefault(); if (!pk.busy) zone.classList.add('over'); }, off = () => zone.classList.remove('over');
    zone.addEventListener('dragenter', on); zone.addEventListener('dragover', on);
    zone.addEventListener('dragleave', e => { if (!zone.contains || !zone.contains(e.relatedTarget)) off(); });
    zone.addEventListener('drop', e => { e.preventDefault(); off(); if (pk.busy) return; addPicks(key, e.dataTransfer && e.dataTransfer.files, conf.check); renderPicks(key); status.textContent = ''; });
  }
  renderPicks(key);
}
// Files chosen in the input but not listed yet (a browser that skipped the change event) join the list before sending.
function takeInput(key, sel, check) { const input = $(sel); if (input && input.files && input.files.length) { addPicks(key, input.files, check); try { input.value = ''; } catch {} } }
// Send what's Ready or Failed (or one file: Retry on its row). Returns what happened to those files.
async function sendPicks(key, startReq, typeOf, only) {
  const pk = pickOf(key); if (pk.busy) return { sent: 0, failed: 0, busy: true };
  const queue = (only != null ? [pk.items[only]] : sendable(pk)).filter(x => x && (x.state === 'ready' || x.state === 'failed'));
  pk.busy = true; renderPicks(key); status.textContent = 'Keep this page open until your uploads are complete.';
  let stop = false;
  for (const x of queue) {
    const i = pk.items.indexOf(x); if (i < 0) continue;
    x.state = 'uploading'; x.progress = 0; x.note = ''; renderPicks(key);
    const show = p => { x.progress = p; const r = $('#' + pk.conf.row + '-' + i), bar = r && r.querySelector && r.querySelector('progress'), st = r && r.querySelector && r.querySelector('.up-state'); if (bar) bar.value = p; if (st) st.textContent = 'Uploading ' + Math.round(p * 100) + '%'; };
    try {
      let from = 0;
      if (x.fresh) { x.url = ''; x.fresh = false; } // "Send again": the person chose a new upload after an unknown answer
      else if (x.url) { // a retry: did the last attempt actually finish in Drive?
        const s = await uploadStatus(x.url, x.file.size);
        if (s.done) { x.state = 'uploaded'; x.progress = 1; x.unsure = false; x.fileId = s.id; if (!pk.conf.noDone) uploadDone(s.id); renderPicks(key); continue; }
        if (s.offline) throw new Error('offline');
        if (s.unknown) { x.unsure = true; throw new Error('unsure'); }
        x.unsure = false;
        if (s.expired) x.url = ''; else from = s.offset;
      }
      if (!x.url) {
        const start = await uploadRequest(startReq(x.file));
        if (!start.ok) { const e = new Error(start.error || 'Couldn’t start. Try again in a minute.'); e.stop = !!start.locked; throw e; }
        x.url = start.uploadUrl; x.token = start.token || ''; from = 0;
      }
      x.fileId = await putFile(x.url, x.file, show, typeOf(x.file), from); if (!pk.conf.noDone) uploadDone(x.fileId);
      x.state = 'uploaded'; x.progress = 1;
    } catch (err) { x.state = 'failed'; x.note = PICK_NOTE[err.message] || (/^(network|status)/.test(err.message) ? PICK_NOTE.network : err.message); stop = !!err.stop; }
    renderPicks(key);
    if (stop) break;
  }
  pk.busy = false; status.textContent = ''; renderPicks(key);
  return { sent: queue.filter(x => x.state === 'uploaded').length, failed: queue.filter(x => x.state === 'failed').length };
}
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('beforeunload', e => { if (Object.values(picks).some(p => p.busy)) { e.preventDefault(); e.returnValue = ''; } }); // leaving stops uploads in progress
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => {
  const t = e.target && e.target.closest && e.target.closest('[data-pick-remove],[data-pick-clear],[data-pick-retry],[data-pick-fresh]'); if (!t) return;
  const key = t.dataset.pickRemove || t.dataset.pickClear || t.dataset.pickRetry || t.dataset.pickFresh, pk = pickOf(key); if (pk.busy) return;
  if (t.dataset.pickClear) { pk.items = pk.items.filter(x => x.state === 'uploaded'); renderPicks(key); const inp = pk.conf && $(pk.conf.input); if (inp && inp.focus) inp.focus(); return; }
  const i = Number(t.dataset.i);
  if (t.dataset.pickRemove) { pk.items.splice(i, 1); renderPicks(key); const next = $('#' + pk.conf.list + ' .pick-x') || (pk.conf && $(pk.conf.input)); if (next && next.focus) next.focus(); return; }
  if (t.dataset.pickFresh && pk.items[i]) pk.items[i].fresh = true; // chosen by the person, after the "couldn't confirm" note
  if (key === 'vp') retryVideoPitch(); else if (/^cast:/.test(key)) { const p = projectById(key.slice(5)); if (p) sendCast(p, i); } else runUpload(i);
});
async function runUpload(only) {
  if (pickOf('up').busy) return; // already sending: a second press does nothing
  const who = contributorFromForm(), name = who.name || '', destVal = $('#up-dest').value;
  status.textContent = '';
  if (who.error) { status.textContent = who.error; $(who.focus).focus(); return; }
  const agree = document.getElementById ? document.getElementById('up-agree') : null;
  if (agree && !agree.checked) { status.textContent = 'Check the permission box first.'; agree.focus(); return; }
  takeInput('up', '#up-files', uploadCheck);
  const pk = pickOf('up'), todo = sendable(pk);
  if (!todo.length) { status.textContent = pk.items.some(x => x.state === 'invalid') ? 'None of these files can be uploaded. Use videos or photos up to 2 GB.' : 'Choose at least one video or photo.'; $('#up-files').focus(); return; }
  const chatFor = (content.activeCollaborations || []).find(p => p.title === destVal || p.id === destVal)?.discussionUrl || content.discoUrl;
  const r = await sendPicks('up', f => uploadMode === 'open' ? { action:'broll-start', name: name.trim(), agreed: true, ...(onBehalf() ? { onBehalf: true } : {}), fileName:f.name, type:castFileType(f) || f.type, size:f.size, origin: location.origin }
    : { action:'start', name, dest: destVal === 'broll' ? 'broll' : 'collab', project: destVal === 'broll' ? '' : destVal, fileName:f.name, type:castFileType(f) || f.type, size:f.size, origin: location.origin }, f => castFileType(f) || f.type, only);
  if (r.busy) return;
  const done = pk.items.filter(x => x.state === 'uploaded').length, failed = pk.items.filter(x => x.state === 'failed').length, all = done + failed + sendable(pk).filter(x => x.state === 'ready').length;
  if (done && LOCKED()) storageSet(UPLOAD_NAME_KEY, name); // remembered for next time on this device: only someone's own name, typed signed out
  if (failed) { status.textContent = `${done} of ${all} uploaded. ${failed === 1 ? '1 file didn’t' : failed + ' files didn’t'} upload: use Retry next to it, or the button below. Files already uploaded won’t be sent again.`; return; }
  if (done) {
    status.innerHTML = SIMULATED() ? `${simulatedNote()}${done} of ${all} test ${all === 1 ? 'file' : 'files'} accepted by the test backend.` : `All set! ${done === 1 ? 'Your file is' : 'Your files are'} in the Squad’s Drive.${destVal === 'broll' ? ` A coordinator will check ${done === 1 ? 'it, and it shows' : 'them, and they show'} in the library once ${done === 1 ? 'it’s' : 'they’re'} added. Approval doesn’t guarantee a Reel.` : ''} ${chatLink(chatFor)}`;
    pk.items = []; renderPicks('up'); const go2 = $('#up-go'); if (go2) go2.textContent = 'Upload more';
  }
}

function openReelShare(id) {
  const p = publishedProjects().find(x => x.id === id); if (!p) return;
  const url = publicUrl(p.publishedReelUrl);
  const who = credits(p.participatingSpecialists);
  const caption = `${p.title} from the Tot Squad Baby Specialists 💜\n\n${p.description ? p.description+'\n\n' : ''}${who.length ? 'Featuring '+who.join(', ')+'\n\n' : ''}${url}`;
  title.textContent = 'Share this Reel';
  body.innerHTML = `<div class="share-reel">${imageUrl(p.thumbnail) ? `<img src="${escapeHTML(imageUrl(p.thumbnail))}" alt="">` : ''}<div><strong>${escapeHTML(p.title)}</strong><span>${who.length ? 'Featuring '+escapeHTML(who.join(', ')) : 'Made by the Squad'}</span></div></div>
    <label for="share-link">Reel link</label>
    <div class="copy-field"><input id="share-link" type="text" value="${escapeHTML(url)}" readonly><button class="button" type="button" id="copy-link">Copy link</button></div>
    <label for="share-caption">Caption to post with it</label>
    <textarea id="share-caption" readonly>${escapeHTML(caption)}</textarea>
    <div class="button-row"><button class="button secondary" type="button" id="copy-caption">Copy caption</button><button class="button secondary" type="button" id="native-share" hidden>Share…</button>${externalLink(url,'Open on Instagram','button secondary')}</div>`;
  $('#copy-link').onclick = () => copyText(url, $('#share-link'), 'Link copied. Paste it anywhere you share.');
  $('#copy-caption').onclick = () => copyText(caption, $('#share-caption'), 'Caption copied with the link.');
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  if (nav && nav.share) { const b = $('#native-share'); b.hidden = false; b.onclick = () => nav.share({title:p.title, text:p.title+' from the Tot Squad', url}).catch(() => {}); }
  showModal();
}
function openPanel(action,data={}) {
  stash(); activeFlow = null; status.textContent = ''; body.replaceChildren(); castProject = ''; closeTool();
  if (action === 'drafts' || action === 'my-ideas') return openMyIdeas(data.view); // data-view: all, progress, ideas or done
  if (action === 'call-new') return openCallForm('', data.idea || '');
  if (action === 'call-edit') return openCallForm(data.call);
  if (action === 'squad') return openSquad(); // Meet the Squad for signed-in members (Release 2)
  if (action === 'reel') return openReel(data.reel);
  if (action === 'profile') return openProfile();
  if (action === 'guidelines') return openGuidelines();
  if (action === 'templates') return openTemplates();
  if (action === 'reel-new') return openReelForm('', data);
  if (action === 'reel-edit') return openReelForm(data.rid);
  if (action === 'reel-delete') return openReelDelete(data.rid);
  if (action === 'applications') { if (typeof openCoordinator === 'function') { coordTab = 'applications'; return openCoordinator(); } return openApplications(); } // Release 2: Applications lives in Coordinator tools (Home); elsewhere the list as before
  if (typeof openClubAction === 'function' && /^(club-|coordinator)/.test(action)) return openClubAction(action, data); // club.js
  if (action === 'reel-share') return openReelShare(data.project);
  if (action === 'upload') return data.dest === 'photos' ? openPhotoUpload() : openUpload(data);
  if (action === 'apply') return openApply();
  if (action === 'cast') return openCast(data.project);
  if (action === 'cast-videos') return openCastVideos(data.project, data.who);
  if (action === 'guide') return openStarterGuide(data.part); // Dec 2026: the full Starter guide, for everyone (data-part: open at a lesson)
  if (Object.prototype.hasOwnProperty.call(BT_PANELS, action)) return openBrollKit(action, data && data.part); // the B-roll toolkit's three resources
  if (action === 'idea') return openIdea(data.id);
  if (action === 'idea-edit') return openIdeaEdit(data.id);
  if (action === 'idea-new') return openIdeaEdit('');
  if (action === 'idea-private') return openIdeaEdit('', { base: data.base, invite: data.invite === '1' });
  if (action === 'team-invite') return openTeamInvite(data.id);
  if (action === 'team-review') return openInvite(data.invite);
  if (action === 'idea-delete') return openIdeaDelete(data.id);
  if (flows[action]) return openFlow(action,data);
  if (action === 'checklist') return openShareCheck(); // Dec 2026: Before you share, A thoughtful final check
  const item = info[action]; if (!item) return;
  title.textContent = item[0]; body.innerHTML = item[1]; showModal();
}

/* New applications (coordinators only): who has applied, from the "Creators Club applications" sheet.
   The script leaves out declined applications and the Notes column, and refuses anyone without the coordinator password. */
async function openApplications() {
  title.textContent = 'New applications';
  body.innerHTML = '<p class="quiet">Loading applications…</p>'; showModal();
  let list = null;
  try { const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=applications&key=${encodeURIComponent(mentorKey())}&coord=${encodeURIComponent(storageGet(COORD_CODE_KEY) || '')}`); const data = await res.json(); if (data.ok && Array.isArray(data.applications)) list = data.applications; } catch {}
  if (title.textContent !== 'New applications') return; // they opened something else meanwhile
  if (!list) { body.innerHTML = '<p>Applications couldn’t load right now. Try again in a minute.</p>'; return; }
  body.innerHTML = `<p>Specialists who asked to join the Creators Club, newest first. Say hi in Disco and help them find their first Reel.</p>`
    + (list.length ? `<ul class="app-list">${list.map(applicationCard).join('')}</ul>` : emptyState('No applications yet.','New applications show up here as soon as they come in.','',ICON.people));
}
function applicationCard(a) {
  const when = Date.parse(a.submitted) ? new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric'}).format(new Date(a.submitted)) : '';
  const approved = /approv/i.test(a.status || '');
  const facts = [a.region, a.camera ? 'On camera: '+a.camera : ''].filter(Boolean).map(escapeHTML).join(' · ');
  return `<li class="app-card"><div class="app-top"><strong>${escapeHTML(a.name)}</strong><span class="stage ${approved ? 'stage-published' : 'stage-casting'}">${approved ? 'Welcome aboard' : 'New'}</span></div>
    <span class="trk-meta">${[when ? 'Applied '+escapeHTML(when) : '', facts].filter(Boolean).join(' · ')}</span>
    ${a.roles ? `<p class="app-roles">${escapeHTML(a.roles)}</p>` : ''}${a.why ? `<p>${escapeHTML(a.why)}</p>` : ''}
    <div class="trk-links">${instagramLink(a.instagram)}${publicUrl(a.example) ? externalLink(a.example,'See their work','text-button') : ''}</div></li>`;
}

/* "Apply to join": open to everyone. Sends to the "Creators Club applications" sheet (apps-script/upload.gs). */
// What Creators Club members agree to (shown on the application and the landing page).
/* The Creators Club guidelines (content.clubGuidelines): a panel in the toolkit, and the full text on the application
   and the password set-up, where creators agree to them. */
function guidelinesHTML() {
  const g = content.clubGuidelines; if (!g) return '';
  const e = escapeHTML, pairs = list => (list || []).map(([k, v]) => `<li><strong>${e(k)}</strong> ${e(v)}</li>`).join('');
  return `<div class="guidelines">
    <p class="guide-purpose">${e(g.purpose)}</p>
    <h3>We’re building a community where we can</h3><ul>${pairs((g.goals || []).map(([k, v]) => [k + ':', v]))}</ul>
    <h3>Membership expectations</h3><p>${e(g.membership)}</p>
    <dl class="guide-expect">${(g.expectations || []).map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
    <p>${e(g.briefs)}</p>
    <h3>Community guidelines</h3><p>To make this a valuable + welcoming space for everyone, we ask members to follow a few shared community principles:</p><ul>${pairs(g.principles)}</ul>
    <h3>Accountability & membership</h3><p><strong>${e(g.accountability)}</strong></p><ul>${(g.accountabilityPoints || []).map(x => `<li>${e(x)}</li>`).join('')}</ul>
    <h3>Our shared commitment</h3><p>${e(g.commitment)}</p><p><strong>Welcome to the Squad!</strong></p></div>`;
}
/* Tot Squad's social templates in Canva (content.socialTemplatesUrl). Described in words: the templates' sample photos stay in Canva. */
const SOCIAL_TEMPLATES = [
  ['Baby Specialist intro, four styles', 'Your photo, name, store and booking link, with “Book a FREE baby registry consultation.” Pick the photo banner, teal frame, lavender snapshot or round-photo look.'],
  ['Quote card', 'A short, funny line about life with a baby, in a big quote frame. Swap in your own.'],
  ['This or That', 'Two products side by side with a “real mom review” tag. Great for strollers, car seats or carriers.']
];
/* ---------- Starter guide (Dec 2026): from a spark to a story, then Content Creation 101 ----------
   One guide for every Baby Specialist, signed in or not (it is one of PUBLIC_GUIDES). Plan your idea (the original four
   steps), ten short lessons on feeling at home on camera, a quick check before filming and the closing note. It links to
   Before you share and the B-roll library's upload rules instead of repeating them. The drawings are simple SVG made
   here (no photos of people, no outside images). The practice challenge's ticks live only in the open dialog: nothing is
   saved, sent or tracked, and closing the guide clears them. */
const SG_PARTS = [['sg-plan', 'Plan your idea'], ['sg-l1', 'Camera placement and framing'], ['sg-l2', 'Where to look'], ['sg-l3', 'Expressions and reactions'],
  ['sg-l4', 'Voice, inflection and pacing'], ['sg-l5', 'Hands and body'], ['sg-l6', 'Lighting'], ['sg-l7', 'Scripts and hooks'], ['sg-l8', 'Camera angles for B-roll'],
  ['sg-l9', 'Camera confidence challenge'], ['sg-l10', 'Common mistakes, quick fixes'], ['sg-record', 'Before you hit record'], ['sg-publish', 'From filming to publishing']];
// One drawing with its caption. ok: true (do this), false (avoid this) or undefined; the caption says it in words too.
function sgFig(vb, svg, label, alt, ok) {
  const mark = ok === true ? '<span class="sg-mark" aria-hidden="true">✓</span><span class="sr-only">Do: </span>' : ok === false ? '<span class="sg-mark" aria-hidden="true">✗</span><span class="sr-only">Avoid: </span>' : '';
  return `<figure class="sg-fig${ok === true ? ' sg-ok' : ok === false ? ' sg-no' : ''}"><svg viewBox="${vb}" role="img" aria-label="${escapeHTML(alt)}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${svg}</svg><figcaption>${mark}${label}</figcaption></figure>`;
}
const sgTable = (head, rows) => `<table class="sg-table"><thead><tr><th scope="col">${head[0]}</th><th scope="col">${head[1]}</th></tr></thead><tbody>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
const sgTip = (label, text) => `<p class="sg-tip"><strong>${label}</strong> ${text}</p>`;
// The drawings: a 9:16 phone frame, a face, a side view of camera height, a top view of a window.
const SG_FRAME = '<rect x="4" y="4" width="82" height="152" rx="8" fill="#fff"/>';
const sgFace = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--peach)"/><circle cx="${cx - r * .35}" cy="${cy - r * .1}" r="${Math.max(1.5, r * .08)}" fill="currentColor" stroke="none"/><circle cx="${cx + r * .35}" cy="${cy - r * .1}" r="${Math.max(1.5, r * .08)}" fill="currentColor" stroke="none"/><path d="M${cx - r * .3} ${cy + r * .4}q${r * .3} ${r * .2} ${r * .6} 0"/>`;
const sgShoulders = (cx, top, w) => `<path d="M${cx - w} 156c0-${(156 - top) * .8} ${w * .4}-${156 - top} ${w}-${156 - top}s${w} ${(156 - top) * .2} ${w} ${156 - top}" fill="var(--lavender)"/>`;
const sgHeight = y => `<path d="M8 104h144"/><path d="M104 104v-22q16-12 32 0v22" fill="var(--lavender)"/>${sgFaceSide()}<rect x="24" y="${y - 10}" width="10" height="20" rx="2" fill="#fff"/><path d="M29 ${y + 10}V104"/><path d="M34 ${y}L114 40" stroke-dasharray="4 4"/>`;
function sgFaceSide() { return '<circle cx="120" cy="40" r="15" fill="var(--peach)"/><circle cx="113" cy="38" r="1.8" fill="currentColor" stroke="none"/>'; }
const sgFaceType = (brows, eyes, mouth) => `<circle cx="50" cy="52" r="38" fill="var(--peach)"/>${brows}${eyes}${mouth}`;
const DOT = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor" stroke="none"/>`;
const sgRoom = (win, phone, dark) => `<rect x="6" y="6" width="108" height="88" rx="6" fill="#fff"/>${win}<circle cx="60" cy="56" r="11" fill="${dark ? 'var(--plum-ink)' : 'var(--peach)'}"/>${phone}`;
// The six faces of Expressions and reactions: brows, eyes, mouth, caption, description. The B-roll toolkit reuses them.
const SG_FACES = [
  ['<path d="M30 36h14M56 36h14"/>', DOT(37, 46) + DOT(63, 46), '<path d="M40 70h20"/>', 'Neutral: explaining', 'A calm face with level brows and a straight mouth.'],
  ['<path d="M30 38h14M56 32l14-5"/>', DOT(37, 46) + DOT(63, 46), '<path d="M40 71q10-5 20 1"/>', 'Skeptical: questioning a trend', 'A face with one eyebrow raised and a doubtful mouth.'],
  ['<path d="M30 30q7-7 14 0M56 30q7-7 14 0"/>', '<circle cx="37" cy="46" r="4.5"/><circle cx="63" cy="46" r="4.5"/>', '<circle cx="50" cy="71" r="6"/>', 'Surprised: revealing a product', 'A face with raised brows, wide eyes and an open mouth.'],
  ['<path d="M30 37h14M56 37h14"/>', '<circle cx="37" cy="47" r="5"/><circle cx="63" cy="47" r="5"/>' + DOT(40.5, 47) + DOT(66.5, 47), '<path d="M40 72q12 2 20-6"/>', 'Side-eye: relatable humor', 'A face with eyes glancing sideways and a half smile.'],
  ['<path d="M30 32q7-5 14 0M56 32q7-5 14 0"/>', '<path d="M32 48q5-6 10 0M58 48q5-6 10 0"/>', '<path d="M36 63q14 16 28 0z" fill="#fff"/>', 'Excited: sharing a discovery', 'A face with happy eyes and a big open smile.'],
  ['<path d="M30 38h14M56 38h14"/>', '<path d="M32 45h10M58 45h10"/>' + DOT(37, 48) + DOT(63, 48), '<path d="M38 71h24" stroke-width="3.5"/>', 'Deadpan: the punchline', 'A flat face with half-closed eyes and a straight mouth.']];
function starterGuideHTML() {
  const dir = `<nav class="sg-dir" aria-label="In this guide"><p class="sg-dir-head">In this guide</p><ol style="--rows:${Math.ceil(SG_PARTS.length / 2)}">${SG_PARTS.map(([id, t], i) => `<li><button type="button" class="sg-go" data-sg-go="${id}">${!/^sg-l\d/.test(id) ? '<span class="sg-n sg-n-open" aria-hidden="true"></span>' : `<span class="sg-n">${i}</span>`}${escapeHTML(t)}</button></li>`).join('')}</ol></nav>`;
  const back = '<p class="sg-back"><button type="button" class="text-button" data-sg-go="sg-top">Back to the lessons</button></p>';
  const lesson = (n, id, t, inner) => `<section class="sg-lesson" id="${id}" aria-labelledby="${id}-t"><h3 id="${id}-t" tabindex="-1"><span class="sg-n">${n}</span>${t}</h3>${inner}${back}</section>`;
  const challenge = [['The introduction', 'Record yourself introducing yourself as if you were meeting a new client.'],
    ['The excitement test', 'Talk about your favorite baby product with slightly more energy than usual.'],
    ['The reaction test', 'Film yourself looking surprised, skeptical, excited and unimpressed without saying anything.'],
    ['The eye contact test', 'Record one sentence looking at yourself and another looking directly into the lens.'],
    ['The storytelling test', 'Explain a product feature without reading from a script.'],
    ['The playback test', 'Watch your video once without sound to check your body language. Then listen without watching to check your voice and pacing.']];
  return `<div class="starter-guide" id="sg-top" tabindex="-1">
    <p class="sg-lede">From a spark to a story, and from your phone to a Reel. Short lessons for every Baby Specialist, to come back to whenever you film. No sign-in needed.</p>
    ${dir}
    <section class="sg-lesson" id="sg-plan" aria-labelledby="sg-plan-t"><h3 id="sg-plan-t" tabindex="-1">Plan your idea</h3>
      <ol class="sg-steps">
        <li><strong>Pick one person.</strong> Who do you want to help, and what are they wondering?</li>
        <li><strong>Keep one clear takeaway.</strong> Choose a useful observation or a simple idea within your expertise.</li>
        <li><strong>Make it feel like you.</strong> Use plain language, a warm tone, and a real point of view.</li>
        <li><strong>Invite a conversation.</strong> End with a thoughtful question. Add captions to video and descriptive text to images.</li>
      </ol>${back}</section>

    <h2 class="sg-part">Content Creation 101: getting comfortable on camera</h2>
    <p>One of the biggest challenges isn’t coming up with ideas. It’s knowing how to behave in front of a camera. Where do I look? What do I do with my hands? Am I being too expressive? Why does my voice sound so different?</p>
    <p>These tips will help you feel more comfortable, confident and natural when you film. You don’t need to become an influencer. You simply need to learn how to translate the expertise you already have onto a screen.</p>

    ${lesson(1, 'sg-l1', 'Camera placement and framing', `
      <ul class="sg-list"><li>Put your camera at eye level or slightly above.</li><li>Start about 2 to 4 feet away for talking-to-camera videos.</li><li>Film vertically (9:16) for Reels and Stories.</li><li>Frame yourself from about the chest up, with a little room above your head and not much empty space.</li><li>Don’t put your face too close to a wide-angle lens: it stretches your features.</li><li>Clean your lens before you film.</li></ul>
      <div class="sg-figs">${sgFig('0 0 160 110', sgHeight(92), 'Too low: looking up at your face', 'Side view: the phone sits below the face and looks up at it.', false)}
        ${sgFig('0 0 160 110', sgHeight(40), 'Eye level: natural and conversational', 'Side view: the phone is level with the eyes.', true)}
        ${sgFig('0 0 160 110', sgHeight(10), 'Too high: an unnatural angle', 'Side view: the phone sits above the head and looks down.', false)}</div>
      <div class="sg-figs sg-figs-tall">${sgFig('0 0 90 160', SG_FRAME + sgShoulders(45, 104, 33) + sgFace(45, 60, 19), 'Chest up, a little headroom', 'A vertical frame with the head and shoulders filling it, a little space above the head.', true)}
        ${sgFig('0 0 90 160', SG_FRAME + sgShoulders(45, 136, 17) + sgFace(45, 124, 10), 'Too much empty space', 'A vertical frame with a small figure at the bottom and empty space above.', false)}
        ${sgFig('0 0 90 160', `<clipPath id="sg-clip"><rect x="4" y="4" width="82" height="152" rx="8"/></clipPath>${SG_FRAME}<g clip-path="url(#sg-clip)">${sgFace(45, 86, 52)}</g><rect x="4" y="4" width="82" height="152" rx="8"/>`, 'Too close to the lens', 'A vertical frame filled by a face so close it is cut off.', false)}</div>`)}

    ${lesson(2, 'sg-l2', 'Where to look', `
      <p><strong>Look at the camera lens, not at yourself on the screen.</strong> The lens is the person you’re talking to.</p>
      <div class="sg-figs sg-figs-one">${sgFig('0 0 160 110', '<rect x="50" y="6" width="60" height="98" rx="10" fill="#fff"/>' + DOT(80, 15) + '<rect x="58" y="26" width="44" height="66" rx="4" fill="var(--lavender)"/><circle cx="80" cy="52" r="10" fill="var(--peach)"/><path d="M68 92c0-12 5-18 12-18s12 6 12 18"/><rect x="116" y="6" width="38" height="22" rx="3" fill="#fff3b0"/><path d="M146 17h-20M131 12l-5 5 5 5"/>', 'A sticky-note arrow points at the lens: look there, not at the screen', 'The front of a phone with a small sticky note beside the camera lens, an arrow pointing at the lens.')}</div>
      ${sgTable(['Type of content', 'Where to look'], [['Speaking directly to your audience', 'Into the lens'], ['Demonstrating baby gear', 'Between the product and the lens'], ['Acting out a conversation', 'Slightly off camera'], ['Reacting to on-screen text', 'Toward where the text will appear'], ['Candid B-roll', 'Ignore the camera'], ['A comedic punchline', 'Straight into the lens']])}
      <p>Blink naturally. You don’t need intense eye contact for the whole video.</p>
      ${sgTip('Creator tip', 'Stick a tiny sticky-note arrow next to your camera lens to remind yourself where to look.')}
      ${sgTip('Using a teleprompter?', 'Put the script at the top of the screen, just under the camera, so your eyes stay close to the lens. Instagram’s Edits app has one, with text size and scrolling speed you can set.')}`)}

    ${lesson(3, 'sg-l3', 'Facial expressions and reactions', `
      <p>The camera makes subtle expressions harder to see. Be slightly more expressive than in everyday conversation, especially for comedy.</p>
      <div class="sg-figs sg-faces">${SG_FACES
        .map(([b, e, m, l, a]) => sgFig('0 0 100 100', sgFaceType(b, e, m), l, a)).join('')}</div>
      <p>Practice these on purpose:</p>
      <ul class="sg-list sg-cols"><li>The slow double take</li><li>Raising one eyebrow</li><li>Looking at a product, then slowly at the camera</li><li>The knowing smile</li><li>The dramatic sigh</li><li>The silent stare</li><li>The excited realization</li></ul>
      ${sgTip('Comedic timing tip', 'Look at the object, take in what you’re seeing, pause, then react. That little moment of anticipation is often what makes something funny.')}`)}

    ${lesson(4, 'sg-l4', 'Voice, inflection and pacing', `
      <p>You don’t need an influencer voice. You need a voice that sounds interested in what you’re saying. Imagine explaining something to your favorite client, or telling a friend about something you just discovered.</p>
      ${sgTable(['Voice', 'When to use it'], [['Upbeat and energetic', 'Your opening hook'], ['Curious', 'Asking a question'], ['Calm and warm', 'Reassuring expecting parents'], ['Slow and deliberate', 'Explaining something important'], ['Excited', 'Revealing a favorite product'], ['Quiet and conspiratorial', 'Sharing an insider tip'], ['Deadpan', 'Delivering a joke']])}
      <h4>Same words, different delivery</h4>
      <p>Say “You don’t need all of this baby gear.” four ways:</p>
      <div class="sg-says">
        <div class="sg-say"><p class="sg-say-k">Reassuring</p><p class="sg-say-l">You don’t need <em>all</em> of this baby gear.</p><p>Soft voice, gentle smile, relaxed pace.</p></div>
        <div class="sg-say"><p class="sg-say-k">Surprised</p><p class="sg-say-l">You don’t need <strong>ALL</strong> of this baby gear?!</p><p>Raised eyebrows, higher pitch, wide eyes.</p></div>
        <div class="sg-say"><p class="sg-say-k">Authoritative</p><p class="sg-say-l">You <strong>don’t</strong> need all of this baby gear.</p><p>Steady voice, direct eye contact, deliberate delivery.</p></div>
        <div class="sg-say"><p class="sg-say-k">Comedic</p><p class="sg-say-l">You don’t need… <em>all of this.</em></p><p>Look at the overflowing cart, pause, then look at the camera.</p></div>
      </div>
      <h4>Habits that help</h4>
      <ul class="sg-list"><li>Lean on the important words instead of giving every word the same energy.</li><li>Pause instead of filling silence with “um” or “like.”</li><li>Let statements end naturally, and finish your sentences without trailing off.</li><li>Don’t rush because you’re nervous.</li><li>Use a little more energy than usual, without shouting.</li></ul>`)}

    ${lesson(5, 'sg-l5', 'What to do with your hands and body', `
      <p>One of the most common questions: what am I supposed to do with my hands? Four natural options:</p>
      <div class="sg-cards">
        <div class="sg-card"><strong>Open gestures</strong><span>Relaxed, welcoming movements while you explain.</span></div>
        <div class="sg-card"><strong>Use the product</strong><span>Give your hands a job: demonstrate it or point out a feature.</span></div>
        <div class="sg-card"><strong>Point the way</strong><span>Direct attention to a feature, or to where on-screen text will appear.</span></div>
        <div class="sg-card"><strong>Relaxed posture</strong><span>Angle your body slightly, drop your shoulders, and don’t stand stiffly.</span></div>
      </div>
      <p>Try not to keep touching your hair, adjusting your clothes, rocking back and forth or looking down.</p>
      ${sgTip('Remember', 'You don’t need to move all the time. Stillness reads as confidence, especially on an important point.')}`)}

    ${lesson(6, 'sg-l6', 'Lighting', `
      <p>Natural window light is often all you need. Work with what you have; no equipment to buy.</p>
      <ul class="sg-list"><li>Face the window, or stand at about a 45-degree angle to it.</li><li>Don’t put a bright window directly behind you.</li><li>In Target, look for an evenly lit spot.</li><li>Avoid harsh shadows from lights straight overhead when you can.</li></ul>
      <div class="sg-figs">${sgFig('0 0 120 100', sgRoom('<rect x="30" y="6" width="60" height="6" fill="#fff3b0"/><path d="M40 14v20M60 14v28M80 14v20" stroke-dasharray="3 4"/>', '<rect x="54" y="20" width="12" height="8" rx="2" fill="#fff"/>'), 'Facing the window', 'View from above: the window is in front of the person, with the phone between them and the window.', true)}
        ${sgFig('0 0 120 100', sgRoom('<path d="M6 30L30 6" stroke-width="6" stroke="#f4d35e"/><path d="M26 24l18 18M20 34l20 14" stroke-dasharray="3 4"/>', '<rect x="54" y="20" width="12" height="8" rx="2" fill="#fff"/>'), 'At about 45 degrees', 'View from above: the window is off to one side at an angle, lighting one side of the face.', true)}
        ${sgFig('0 0 120 100', sgRoom('<rect x="30" y="88" width="60" height="6" fill="#fff3b0"/><path d="M40 86v-14M80 86v-14" stroke-dasharray="3 4"/>', '<rect x="54" y="20" width="12" height="8" rx="2" fill="#fff"/>', true), 'Window behind you: a silhouette', 'View from above: the window is behind the person, so the face is in shadow.', false)}</div>`)}

    ${lesson(7, 'sg-l7', 'Scripts, hooks and sounding natural', `
      <p>People often sound unnatural on camera because they’re trying to remember exact sentences while also thinking about how they look. Instead, break the video into four parts and film each one separately. Your one clear takeaway from <em>Plan your idea</em> becomes the value, and your question or invitation becomes the call to action.</p>
      <ol class="sg-four">
        <li><strong>Hook</strong><span>“Before you add that stroller to your registry…”</span></li>
        <li><strong>Context</strong><span>“There are a few things I always ask my clients.”</span></li>
        <li><strong>Value</strong><span>“Think about your lifestyle, your vehicle and your everyday routine.”</span></li>
        <li><strong>Call to action</strong><span>“Book a FREE Baby Concierge appointment and we’ll figure it out together.”</span></li>
      </ol>
      <p>Nobody watching the finished Reel needs to know it took you eight tries to get the opening line right.</p>
      <h4>Rehearse, then let go of the script</h4>
      <ul class="sg-list"><li>Write it down, then read it out loud about five times before you film.</li><li>Change any line that feels awkward to say until it sounds like you.</li><li>Hold on to the main points, not every word.</li><li>Once you’re comfortable, aim for two or three takes of each part. Fewer takes make editing easier.</li></ul>
      <h4>Hooks that stop the scroll</h4>
      <p>People decide in the first few seconds whether to keep watching. The strongest hooks are specific: a question people are curious about, a problem they recognize or a result they want.</p>
      <ul class="sg-list"><li><strong>Say it and show it.</strong> Put your spoken hook on screen as text too: many people watch without sound.</li><li><strong>Start mid-thought.</strong> Open as if the viewer is joining a conversation already in progress.</li><li><strong>Open with movement.</strong> Pick up a product, open a box or start mid-fold.</li><li><strong>Leave a question.</strong> Give people a reason to wonder what comes next.</li></ul>
      ${sgTip('The lead-in trick', 'If a hook sounds stiff, ease into it. Instead of “Here are my 10 favorite registry items,” try “Building a registry can feel so overwhelming, but here are my 10 favorite items.” When you edit, cut the lead-in and keep the hook.')}`)}

    ${lesson(8, 'sg-l8', 'Camera angles for B-roll', `
      <p>Six angles cover most of what a Squad Reel needs:</p>
      <div class="sg-figs sg-figs-tall">${[
        ['<path d="M14 40h62M14 64h62M14 88h62M14 112h62" stroke="var(--teal-dark)"/><path d="M14 30v100M76 30v100"/><circle cx="45" cy="118" r="5" fill="var(--peach)"/><path d="M40 138v-12h10v12"/>', 'Wide shot', 'Show where you are, like the baby department.', 'Shelves fill the frame with a small figure: the whole scene.'],
        ['<circle cx="34" cy="52" r="13" fill="var(--peach)"/><path d="M14 112c0-24 8-38 20-38s20 14 20 38" fill="var(--lavender)"/><path d="M50 92l16-4"/><path d="M60 84h18v34H62z" fill="#fff"/><circle cx="66" cy="126" r="5"/><circle cx="76" cy="126" r="5"/>', 'Medium shot', 'You, interacting with baby gear.', 'A person from the waist up with a hand on a stroller.'],
        ['<rect x="16" y="54" width="58" height="40" rx="8" fill="#fff"/><rect x="34" y="66" width="22" height="16" rx="4" fill="var(--lavender)"/><path d="M48 116c-4-10-2-22 4-28 4-4 10-2 10 4v8l8 2c6 2 8 8 6 14l-4 12"/>', 'Close-up', 'One feature, adjustment or detail.', 'A buckle filling the frame, with a finger pressing it.'],
        ['<path d="M4 156c2-34 14-52 30-52s24 10 28 24l2 28z" fill="var(--lavender)"/><circle cx="30" cy="92" r="17" fill="var(--plum-ink)" stroke="none"/><path d="M50 44h28v40H54z" fill="#fff"/><circle cx="58" cy="94" r="4"/><circle cx="72" cy="94" r="4"/>', 'Over the shoulder', 'Your view while you use a product.', 'The back of a head and shoulder in the foreground, a stroller beyond it.'],
        ['<path d="M20 70h50"/><path d="M26 70l6 30h26l6-30" fill="#fff"/><path d="M8 156c4-30 10-44 18-44l6 2M82 156c-4-30-10-44-18-44l-6 2" fill="var(--peach)"/>', 'POV shot', 'What you see, from your eyes.', 'Two hands at the bottom of the frame holding a stroller handle.'],
        ['<path d="M45 40L8 156M45 40l37 116" stroke="var(--teal-dark)"/><circle cx="45" cy="92" r="7" fill="var(--plum-ink)" stroke="none"/><path d="M38 124c0-14 3-24 7-24s7 10 7 24" fill="var(--plum-ink)"/>', 'Walk-away shot', 'For transitions and endings.', 'A person seen from behind walking away down an aisle.']]
        .map(([d, l, s, a]) => sgFig('0 0 90 160', SG_FRAME + d, `<strong>${l}</strong> ${s}`, a)).join('')}</div>
      ${sgTip('Filming tip', 'Record each practice clip for 5 to 10 seconds, even if you’ll only use two. Leave a moment before and after the action for editing.')}
      <p>Sending clips to the library? Follow its <a href="${escapeHTML(pageUrl('b-roll.html'))}#broll-rules">Before you upload</a> rules: vertical, short, and permission from anyone on camera, with babies’ faces, client names and order details kept out.</p>`)}

    ${lesson(9, 'sg-l9', 'Camera confidence challenge', `
      <p>Five minutes, just for you. Nothing is published, sent or saved: tick them off as you go.</p>
      <fieldset class="sg-challenge"><legend class="sr-only">Practice challenge</legend>
        ${challenge.map(([t, d], i) => `<label class="sg-check"><input type="checkbox" data-sg-check value="${i}"><span><strong>${t}</strong> ${d}</span></label>`).join('')}
      </fieldset>
      <p class="sg-count"><span aria-live="polite"><span data-sg-count>0</span> of ${challenge.length} done</span> <button type="button" class="text-button" data-sg-reset>Start over</button></p>`)}

    ${lesson(10, 'sg-l10', 'Common mistakes and quick fixes', sgTable(['Instead of…', 'Try…'], [['Watching yourself', 'Looking into the lens'], ['Memorizing every word', 'Remembering key talking points'], ['Smiling constantly', 'Matching your expression to your message'], ['Talking too quickly', 'Pausing between thoughts'], ['Forcing enthusiasm', 'Talking about something you genuinely enjoy'], ['A long introduction', 'Getting straight to the hook'], ['Recording everything in one take', 'Filming in short sections'], ['Trying to sound like an influencer', 'Speaking like yourself'], ['Stopping the recording right away', 'Holding your final expression for two seconds'], ['Waiting for the perfect setup', 'Practicing with what you already have']]))}

    <section class="sg-lesson sg-record" id="sg-record" aria-labelledby="sg-record-t"><h3 id="sg-record-t" tabindex="-1">Before you hit record</h3>
      <ul class="sg-ticks"><li>Clean your camera lens.</li><li>Check your lighting.</li><li>Camera at eye level.</li><li>Film vertically.</li><li>Check your framing and background.</li><li>Know your key talking points.</li><li>Look into the lens.</li><li>Relax your shoulders.</li><li>Speak naturally.</li><li>Leave a moment before and after each take.</li><li>Review your recording before sharing.</li></ul>
      <p>Ready to post? Do the <button type="button" class="text-button" data-action="checklist">Before you share</button> check: permission, privacy, captions and disclosures.</p>${back}</section>

    <section class="sg-lesson" id="sg-publish" aria-labelledby="sg-publish-t"><h3 id="sg-publish-t" tabindex="-1">From filming to publishing</h3>
      <p>Filming is half of it. A few habits help what you make reach the families it’s for.</p>
      <p class="quiet">With tips from Kristin.</p>
      <h4>Pick a format, and get three from one idea</h4>
      <div class="sg-cards">
        <p class="sg-card"><strong>Reels</strong><span>Talking to camera, voiceovers, B-roll with text, product demos.</span></p>
        <p class="sg-card"><strong>Carousels</strong><span>Slides that walk through tips, comparisons or steps.</span></p>
        <p class="sg-card"><strong>Single photos</strong><span>A product, an announcement or a moment.</span></p>
        <p class="sg-card"><strong>Stories</strong><span>Behind the scenes and everyday moments. They disappear after a day unless you save them to Highlights.</span></p>
      </div>
      <p><strong>You don’t need a new idea for every post.</strong> Take “my three favorite strollers”: talk through them in a Reel, compare their pros and cons in a carousel, and share a story of you pushing your favorite.</p>
      <p><strong>Keep it yours.</strong> Make your own posts rather than reposting other people’s: Instagram has said it favors original content. Share others’ posts sparingly and with credit.</p>
      <h4>Words you’ll hear</h4>
      <div class="sg-cards">
        <p class="sg-card"><strong>Hook</strong><span>The first line or image that makes someone stop. Spoken, shown or both. See <button type="button" class="text-button" data-sg-go="sg-l7">Scripts and hooks</button>.</span></p>
        <p class="sg-card"><strong>Call to action</strong><span>What you invite people to do next: save, share, comment, follow or book.</span></p>
        <p class="sg-card"><strong>Highlights</strong><span>Stories saved to your profile in labeled groups, so visitors can find them anytime.</span></p>
        <p class="sg-card"><strong>Insights</strong><span>Your own numbers: who watched, when your audience is online, and what they saved and shared.</span></p>
      </div>
      <h4>Make your profile clear</h4>
      <ul class="sg-list"><li>Say what you do and who you help, so a new visitor knows why to follow you.</li><li>Keep fonts, colors and styles consistent, so people recognize your posts.</li><li>Pin up to three posts to the top of your profile: one that introduces you, one that’s genuinely useful, and your best-performing Reel or something timely.</li><li>Using Tot Squad’s logo or templates? Follow <button type="button" class="text-button" data-action="brand">Brand &amp; voice</button>.</li></ul>
      <h4>Grow a local following</h4>
      <ul class="sg-list"><li>Put your city, region or service area in your bio.</li><li>Tag the store or city when it’s relevant: never your home or your plans for the day.</li><li>Follow and genuinely engage with local businesses and community accounts, and tag them when you feature them.</li><li>Use a local hashtag or two that families near you follow, like #NCMoms.</li><li>Make content about your community.</li></ul>
      <h4>After you post</h4>
      <ul class="sg-list"><li>Check your Insights to see when your audience is online, and try posting around then.</li><li>Read the comments and questions on your best posts. They’re your next ideas.</li><li>Choose your call to action for your goal: see <em>Captions, calls to action and partnerships</em> in <button type="button" class="text-button" data-action="checklist">Before you share</button>.</li><li>Reach further when it fits: Instagram can share your posts to Facebook, and Pinterest can turn Instagram posts into Pins once you link an Instagram professional account. Watch which formats do well where: it can differ.</li></ul>
      <details class="guide-fold"><summary>Tools and inspiration</summary>
        <h4>Apps Kristin uses</h4>
        <ul class="sg-list"><li><strong>Edits</strong> Instagram’s free editing app, on phones and Mac: automatic captions, a teleprompter and your Reels’ numbers.</li><li><strong>Canva</strong> For carousels and single-image posts, with free and paid plans. Tot Squad’s <button type="button" class="text-button" data-action="templates">Social templates</button> are there too.</li><li><strong>Meta AI and Muse</strong> Meta’s AI assistants can look at how your posts perform and help you plan a content calendar.</li><li><strong>ChatGPT or another AI assistant</strong> For brainstorming. Kristin asks: “What am I not considering?”</li></ul>
        <p class="bt-note">Never put client names, registries or private conversations into an AI tool.</p>
        <h4>Accounts Kristin learns from</h4>
        <ul class="sg-list"><li><strong>@kristenonatuesday</strong> Editing, especially for beginners</li><li><strong>@misscarolineflett</strong> Instagram growth</li><li><strong>@shannonmckinstrie</strong> Hooks and easy B-roll Reels</li><li><strong>@hilzuckerman</strong> Social media marketing</li><li><strong>@itslaurapatriciamartin</strong> Pacing, tone and delivery in Reels</li><li><strong>@camerasmartcreator</strong> Sounding natural on camera</li><li><strong>@yoursocialteam</strong> Trending Reel and carousel ideas</li><li><strong>@mosseri</strong> Adam Mosseri, head of Instagram: new features and changes</li></ul>
        <h4>Worth testing</h4>
        <p>What works for Kristin, not platform rules. Try them and watch your own Insights.</p>
        <ul class="sg-list"><li>Post 30 to 45 minutes before your audience’s busiest time.</li><li>Pick trending audio while it’s still rising (roughly 10,000 to 60,000 Reels), not after it peaks, and add it inside Instagram. Check it’s available to your account and fine for your post.</li><li>Share your own best posts again after about 90 days.</li></ul>
        <p class="quiet">Apps, features and accounts change. Checked December 2026.</p>
      </details>${back}</section>

    <div class="sg-close"><p><strong>You already know how to create educational content because you do it every time you conduct a Baby Concierge appointment.</strong></p>
      <p>You explain products, tell stories, demonstrate features, answer questions and reassure parents. The only difference is that your audience is now on the other side of a camera.</p>
      <p>You’re not learning how to be an expert. You’re learning how to translate your expertise onto a screen.</p></div>
  </div>`;
}
function openStarterGuide(part) {
  title.textContent = 'Starter guide';
  body.innerHTML = starterGuideHTML(); showModal();
  const t = SG_PARTS.some(([id]) => id === part) && document.getElementById && document.getElementById(part); // from the B-roll toolkit: straight to a lesson
  if (t) { t.scrollIntoView({ block: 'start' }); const h = t.querySelector('h3'); if (h && h.focus) h.focus({ preventScroll: true }); }
}
// In the guide: the directory jumps to a part (and back), and the challenge counts its own ticks. Nothing is stored.
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('click', e => {
    const go = e.target.closest && e.target.closest('[data-sg-go]');
    if (go) { const t = document.getElementById(go.dataset.sgGo); if (t) { t.scrollIntoView({ block: 'start', behavior: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); const h = t.matches('h3,[tabindex]') ? t : t.querySelector('h3'); if (h && h.focus) h.focus({ preventScroll: true }); } return; }
    if (e.target.closest && e.target.closest('[data-sg-reset]')) { document.querySelectorAll('[data-sg-check]').forEach(c => { c.checked = false; }); sgCount(); }
  });
  document.addEventListener('change', e => { if (e.target && e.target.matches && e.target.matches('[data-sg-check]')) sgCount(); });
}
function sgCount() {
  const all = [...document.querySelectorAll('[data-sg-check]')], n = all.filter(c => c.checked).length, el = document.querySelector('[data-sg-count]'); if (el) el.textContent = String(n);
  const bar = document.querySelector('[data-sg-bar]'); if (bar) bar.style.width = (all.length ? Math.round(n / all.length * 100) : 0) + '%'; // Before you share's progress bar
  const done = document.querySelector('[data-sg-done]'); if (done) done.hidden = !all.length || n < all.length; // and its all-done note
}

/* ---------- B-roll toolkit (Dec 2026) ----------
   Three resources behind the B-roll library's toolkit cards, in the Starter guide's dialog and styles: Shots we want
   (what to film), Before you film (how to film it) and Before you upload (how to send it). The same for everyone,
   signed in or not. Drawings only: no photos, footage or outside images. The shot checklist counts its own ticks and
   copies itself as text; nothing is saved, sent or tracked. Wanted shots (content.brollWanted) stays the list the
   landing page uses; each of its shots is marked "Most wanted" here. */
const BT_SHOTS = [
  ['bt-c1', 'Set the scene', 'Establishing shots introduce viewers to your environment and help tell your story.', [
    ['Store entrance', 'Walk toward Target or capture the storefront where filming is permitted.'],
    ['Shopping cart POV', 'Capture yourself entering the baby department from the perspective of your shopping cart.'],
    ['Baby Boutique tour', 'Slowly pan across the displays.'],
    ['Baby aisle walkthrough', 'Capture a wide, steady shot while walking slowly down the baby aisle.'],
    ['Getting ready', 'Film yourself putting on your name badge or adjusting your lanyard.']]],
  ['bt-c2', 'Baby gear in action', 'These clips are especially valuable for educational content, product comparisons, voiceovers and trending Reels.', [
    ['Stroller folds', 'Capture the entire motion from open to closed and closed to open.'],
    ['One-handed stroller fold', 'Capture a close-up of the folding mechanism and a separate shot showing the entire fold.'],
    ['Car seat rotation', 'Show the rotating feature from different angles.'],
    ['Infant car seat base', 'Capture an infant car seat clicking into its compatible base.'],
    ['Travel systems', 'Capture an infant car seat attaching to a compatible stroller.'],
    ['High chair adjustments', 'Demonstrate footrest, tray and seat adjustments.'],
    ['Stroller test drive', 'Film a stroller moving from the front, side and behind.'],
    ['Moving features', 'Extend canopies, recline seats and adjust handlebars.'],
    ['Babywearing', 'Capture yourself putting on a baby carrier in front of a mirror.']]],
  ['bt-c3', 'It’s all in the details', 'Close-up footage is especially useful for transitions, educational voiceovers and satisfying ASMR-style content.', []],
  ['bt-c4', 'Show your personality', 'These clips are incredibly versatile for trending audios, relatable humor and text-overlay Reels.', []],
  ['bt-c5', 'Behind the scenes', 'These clips make the Baby Concierge service feel more personal and show what Baby Specialists actually do.', []],
  ['bt-c6', 'Behind the screen', 'Not all Specialists have access to a Baby Boutique. Virtual Specialists can create just as much valuable educational, lifestyle and personality-driven footage as in-store Specialists.', [
    ['Desk setup', 'Capture your workspace and preparing for the day.'],
    ['Typing and research', 'Film yourself researching baby gear or reviewing product information.'],
    ['Registry planning', 'Use a fictional registry, notebook or demonstration checklist.'],
    ['Mock virtual appointment', 'Film yourself waving hello, explaining something, gesturing toward the screen or demonstrating a product.'],
    ['Appointment preparation', 'Put on headphones, open your laptop, take notes or prepare your workspace.'],
    ['Wrapping up', 'Close your notebook, shut your laptop or wave goodbye.']]]];
const BT_ALSO = [['Nursery and sleep', 'Capture a wide, steady shot of a bassinet or crib.'], ['Feeding', 'Capture bottles, pumps and feeding products on the shelf.']];
const BT_DETAILS = ['Harness buckles clicking', 'Wheels rolling', 'Suspension moving', 'Fabrics and textures', 'Buttons being pressed', 'Brakes engaging and releasing', 'Product displays', 'Zippers opening and closing', 'Storage pockets and baskets', 'Stroller frames locking into place'];
const BT_BTS = [['Straightening stroller displays', 'Welcome Hours content'], ['Organizing merchandise', 'Before-and-after transformations'], ['Reading product manuals', 'Educational content'], ['Comparing two products', 'Product recommendations'], ['Taking notes', 'Registry planning'], ['Checking a staged appointment calendar', 'Specialist humor'], ['Scanning Baby Concierge signage', 'Service promotion'], ['Scanning an item with the Target app', 'Registry moments'], ['Walking through the baby department', 'Day-in-the-life Reels'], ['Carrying your coffee', 'Relatable lifestyle content'], ['Waving goodbye', 'Closing shots and collaborations'], ['Setting up your phone to film', 'Creator behind-the-scenes'], ['Laughing at a filming mistake', 'Bloopers']];
// The eight Wanted shots (content.brollWanted), and where each one lives in the categories above.
const BT_WANTED = { 'Slow walk down the baby aisle, wide': 'Baby aisle walkthrough', 'One-hand stroller fold, close-up': 'One-handed stroller fold', 'Car seat clicking into its base': 'Infant car seat base', 'Scanning an item with the Target app': 'Scanning an item with the Target app', 'Bassinet or crib, wide and still': 'Nursery and sleep', 'Bottles and pumps on the shelf': 'Feeding', 'Putting on a carrier in a mirror': 'Babywearing', 'A specialist waving hello': 'The friendly hello' };
const BT_WANTED_SHOTS = Object.values(BT_WANTED);
const BT_CHECKLIST = [['Getting started', ['Walking into Target', 'Putting on your name badge', 'Entering the Baby Boutique', 'Wide shot of the baby department']],
  ['Baby gear', ['Folding and unfolding a stroller', 'Pushing a stroller', 'Rotating a car seat', 'Attaching an infant car seat to a stroller', 'Adjusting a high chair', 'Clicking a harness buckle', 'Extending a stroller canopy', 'Close-up of a favorite product feature']],
  ['Personality', ['Smiling or waving at the camera', 'Side-eye or skeptical reaction', 'Excited reaction', 'Pointing in different directions', 'Sipping coffee', 'Laughing or celebrating']],
  ['Behind the scenes', ['Organizing displays', 'Comparing two products', 'Reviewing a product manual', 'Baby Concierge signage', 'Preparing for an appointment', 'Walking away or waving goodbye']]];
const BT_VIRTUAL = ['Preparing your desk', 'Typing and researching products', 'Working on a fictional registry', 'Waving hello during a mock virtual appointment', 'Putting on headphones or preparing notes', 'Closing your laptop and wrapping up'];
const btCopyText = which => which === 'share' ? bsCopyText() : which === 'virtual'
  ? ['Virtual Specialist shot list', '', ...BT_VIRTUAL.map(s => '[ ] ' + s)].join('\n')
  : ['Welcome Hours shot checklist (24 shots)', ...BT_CHECKLIST.flatMap(([g, items]) => ['', g, ...items.map(s => '[ ] ' + s)])].join('\n');
// Twelve reactions: six faces from the Starter guide's Expressions lesson (SG_FACES), six new ones in the same style.
const BT_FACE = (b, e, m, extra = '') => sgFaceType(b, e, m) + extra;
const BT_REACTIONS = [
  ['The side-eye', 'When something is questionable.', () => BT_FACE(...SG_FACES[3].slice(0, 3)), 'A face with eyes glancing sideways and a half smile.'],
  ['The gasp', 'For exciting product reveals.', () => BT_FACE(...SG_FACES[2].slice(0, 3)), 'A face with raised brows, wide eyes and an open mouth.'],
  ['The deadpan stare', 'Perfect for relatable humor.', () => BT_FACE(...SG_FACES[5].slice(0, 3)), 'A flat face with half-closed eyes and a straight mouth.'],
  ['The point', 'Point up, down, left and right in separate clips. Leave room for text overlays.', () => BT_FACE('<path d="M30 36h14M56 36h14"/>', DOT(37, 46) + DOT(63, 46), '<path d="M40 68q10 8 20 0"/>', '<path d="M84 18L96 6M88 5h8v8"/>'), 'A smiling face with an arrow pointing up and away.'],
  ['The thinking face', 'For questions and product comparisons.', () => BT_FACE(...SG_FACES[1].slice(0, 3)), 'A face with one eyebrow raised and a doubtful mouth.'],
  ['The celebration', 'For booked appointments, exciting discoveries and good news.', () => BT_FACE(...SG_FACES[4].slice(0, 3)), 'A face with happy eyes and a big open smile.'],
  ['The facepalm', 'For relatable frustrations and comedic moments.', () => BT_FACE('', '', '<path d="M42 76q8-5 16 0"/>', '<rect x="22" y="26" width="56" height="28" rx="14" fill="var(--lavender)"/><path d="M36 27v-7M46 26v-9M56 26v-9M66 27v-7"/>'), 'A face with a hand covering the eyes and a small frown.'],
  ['The coffee sip', 'A versatile reaction or lifestyle clip.', () => BT_FACE('<path d="M30 36h14M56 36h14"/>', '<path d="M32 46q5 4 10 0M58 46q5 4 10 0"/>', '', '<path d="M38 62h24v18a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6z" fill="#fff"/><path d="M62 66h4a5 5 0 0 1 0 10h-4"/>'), 'A face with closed, content eyes behind a coffee cup.'],
  ['The shrug', 'For questions, uncertainty and humorous situations.', () => BT_FACE('<path d="M30 32q7-5 14 0M56 32q7-5 14 0"/>', DOT(37, 46) + DOT(63, 46), '<path d="M41 72q9-6 18 0"/>'), 'A face with raised brows and an unsure mouth.'],
  ['The friendly hello', 'Smile or wave directly at the camera.', () => BT_FACE('<path d="M30 34q7-4 14 0M56 34q7-4 14 0"/>', DOT(37, 46) + DOT(63, 46), '<path d="M38 66q12 12 24 0"/>', '<path d="M86 34q5 6 0 12M92 29q7 11 0 22"/>'), 'A smiling face with wave lines beside it.'],
  ['The laugh', 'Capture a natural laugh or playful reaction.', () => BT_FACE('<path d="M30 34q7-4 14 0M56 34q7-4 14 0"/>', '<path d="M32 42l8 4-8 4M68 42l-8 4 8 4"/>', '<path d="M34 62q16 22 32 0z" fill="#fff"/>'), 'A face with squeezed-shut eyes and a wide laughing mouth.'],
  ['The double take', 'Look at something, look away, then slowly look back.', () => BT_FACE('<path d="M30 28q7-6 14 0M56 28q7-6 14 0"/>', '<circle cx="37" cy="46" r="5"/><circle cx="63" cy="46" r="5"/>' + DOT(40.5, 46) + DOT(66.5, 46), '<circle cx="50" cy="72" r="4"/>', '<path d="M2 44h8M0 54h10M2 64h8"/>'), 'A wide-eyed face glancing sideways, with motion lines.']];
// An arrow from one point to another, with its head drawn at the end.
function btArrow(x1, y1, x2, y2, both) {
  const head = (x, y, a) => `<path d="M${(x - 7 * Math.cos(a - .5)).toFixed(1)} ${(y - 7 * Math.sin(a - .5)).toFixed(1)}L${x} ${y}L${(x - 7 * Math.cos(a + .5)).toFixed(1)} ${(y - 7 * Math.sin(a + .5)).toFixed(1)}"/>`;
  const a = Math.atan2(y2 - y1, x2 - x1);
  return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="var(--teal-dark)"/>${head(x2, y2, a)}${both ? head(x1, y1, a + Math.PI) : ''}`;
}
const BT_STROLLER = (x, y) => `<path d="M${x} ${y}h20l-3 18h-14z" fill="#fff"/><path d="M${x} ${y}l-5-9"/><circle cx="${x + 4}" cy="${y + 22}" r="3"/><circle cx="${x + 16}" cy="${y + 22}" r="3"/>`;
const BT_PHONE = (x, y) => `<rect x="${x}" y="${y}" width="12" height="20" rx="3" fill="var(--lavender)"/>`;
function btShotsHTML() {
  const card = ([t, d]) => `<li class="bt-shot${BT_WANTED_SHOTS.includes(t) ? ' bt-wanted' : ''}"><strong>${t}</strong><span>${d}</span>${BT_WANTED_SHOTS.includes(t) ? '<em class="bt-tag">Most wanted</em>' : ''}</li>`;
  const parts = [...BT_SHOTS.map(([id, t]) => [id, t]), ['bt-wh', 'Welcome Hours shot checklist'], ['bt-virt', 'Virtual Specialist shot list']];
  const dir = `<nav class="sg-dir" aria-label="Shot categories"><p class="sg-dir-head">In this resource</p><ol style="--rows:${Math.ceil(parts.length / 2)}">${parts.map(([id, t], i) => `<li><button type="button" class="sg-go" data-sg-go="${id}">${i < 6 ? `<span class="sg-n">${i + 1}</span>` : '<span class="sg-n sg-n-open" aria-hidden="true"></span>'}${t}</button></li>`).join('')}</ol></nav>`;
  const back = '<p class="sg-back"><button type="button" class="text-button" data-sg-go="bt-top">Back to the categories</button></p>';
  const cat = (i, inner) => { const [id, t, intro, shots] = BT_SHOTS[i]; return `<section class="sg-lesson${i === 3 ? ' bt-spotlight' : ''}" id="${id}" aria-labelledby="${id}-t"><h3 id="${id}-t" tabindex="-1"><span class="sg-n">${i + 1}</span>${t}</h3><p>${intro}</p>${shots.length ? `<ul class="bt-shots">${shots.map(card).join('')}</ul>` : ''}${inner || ''}${back}</section>`; };
  const n = BT_CHECKLIST.reduce((s, [, items]) => s + items.length, 0);
  let k = 0;
  return `<div class="starter-guide bt-kit" id="bt-top" tabindex="-1">
    <p class="sg-lede"><strong>Capture now. Create later.</strong> The best B-roll is footage you can reuse in many Reels, trends, educational videos and promotions. When you hear a trending audio or think of a new idea, a collection of footage means you don’t have to start from scratch. Aim for a mix of action, detail, personality and environment shots.</p>
    ${dir}
    ${cat(0)}
    ${cat(1, `<p class="bt-note">Follow the manufacturer’s instructions and existing safety guidance when you demonstrate any baby gear. Use empty products or a demonstration doll where it applies.</p>`)}
    ${cat(2, `<p>Capture:</p><ul class="sg-list sg-cols">${BT_DETAILS.map(d => `<li>${d}</li>`).join('')}</ul>
      <p>Also include:</p><ul class="bt-shots">${BT_ALSO.map(card).join('')}</ul>
      ${sgTip('Creator tip', 'Natural product sounds can be valuable. Buckles clicking, wheels rolling, zippers opening and stroller frames locking into place all work in product-focused content. Keep footage free of talking, added music and private conversations.')}`)}
    ${cat(3, `<div class="sg-figs sg-faces">${BT_REACTIONS.map(([t, d, svg, a]) => { const w = BT_WANTED_SHOTS.includes(t); return sgFig('0 0 100 100', svg(), `<strong>${t}</strong> ${d}${w ? ' <em class="bt-tag">Most wanted</em>' : ''}`, a); }).join('')}</div>
      ${sgTip('Creator tip', 'Start with a neutral expression, perform the reaction and hold it for two or three seconds. Film without speaking so the clip can be paired with different audios later.')}
      <p>More on reactions: <button type="button" class="text-button" data-action="guide" data-part="sg-l3">Expressions and reactions</button> in the Starter guide.</p>`)}
    ${cat(4, `${sgTable(['Shot', 'Potential use'], BT_BTS.map(([s, u]) => [BT_WANTED_SHOTS.includes(s) ? `${s} <em class="bt-tag">Most wanted</em>` : s, u]))}
      <p class="bt-note">Always use fictional appointments, demo registries and staged screens instead of showing real appointment or client details.</p>`)}
    ${cat(5, `<div class="sg-figs">${sgFig('0 0 160 110', '<path d="M8 96h144"/><rect x="40" y="40" width="64" height="40" rx="4" fill="#fff"/><path d="M30 86h84l-6-6H36z" fill="var(--lavender)"/><path d="M58 60q14-14 28 0" stroke="var(--teal-dark)"/><path d="M118 70v-6a10 10 0 0 1 20 0v6"/><rect x="114" y="68" width="8" height="12" rx="3" fill="var(--plum-ink)" stroke="none"/><rect x="134" y="68" width="8" height="12" rx="3" fill="var(--plum-ink)" stroke="none"/><rect x="12" y="74" width="20" height="12" rx="2" fill="var(--peach)"/>', 'Desk, laptop, headphones and a notebook', 'A desk with an open laptop, a pair of headphones and a notebook.')}
        ${sgFig('0 0 160 110', '<path d="M8 96h144"/><rect x="36" y="18" width="88" height="62" rx="5" fill="#fff"/><path d="M26 86h108l-8-6H34z" fill="var(--lavender)"/><circle cx="80" cy="42" r="11" fill="var(--peach)"/><path d="M62 80c0-14 8-22 18-22s18 8 18 22" fill="var(--lavender)"/><path d="M100 56l6-14" /><circle cx="107" cy="39" r="4" fill="var(--peach)"/><rect x="42" y="24" width="18" height="12" rx="2" fill="var(--linen)"/>', 'A staged call, never a real one', 'A laptop screen showing a person waving in an empty practice call.')}</div>
      <p class="bt-note">Use an empty meeting or a staged call. Never record an actual client appointment for B-roll. Virtual Specialists can contribute all the personality and reaction shots above too.</p>`)}

    <section class="sg-lesson" id="bt-wh" aria-labelledby="bt-wh-t"><h3 id="bt-wh-t" tabindex="-1">Welcome Hours shot checklist</h3>
      <p>An optional list for permitted downtime at Welcome Hours, never in the way of your guests or your other responsibilities. It’s just for you: nothing is saved, sent or counted toward anything.</p>
      <div class="bt-groups">${BT_CHECKLIST.map(([g, items]) => `<fieldset class="sg-challenge"><legend class="bt-legend">${g}</legend>${items.map(s => `<label class="sg-check"><input type="checkbox" data-sg-check value="${k++}"><span>${s}</span></label>`).join('')}</fieldset>`).join('')}</div>
      <p class="sg-count"><span aria-live="polite"><span data-sg-count>0</span> of ${n} filmed</span> <button type="button" class="text-button" data-sg-reset>Start over</button> <button type="button" class="text-button" data-bt-copy="wh">Copy shot list</button> <span class="bt-copied" data-bt-copied aria-live="polite"></span></p>${back}</section>

    <section class="sg-lesson" id="bt-virt" aria-labelledby="bt-virt-t"><h3 id="bt-virt-t" tabindex="-1">Virtual Specialist shot list</h3>
      <p>A separate list for Specialists who work online. It isn’t part of the 24-shot count.</p>
      <ul class="sg-ticks bt-plain">${BT_VIRTUAL.map(s => `<li>${s}</li>`).join('')}</ul>
      <p class="sg-count"><button type="button" class="text-button" data-bt-copy="virtual">Copy virtual shot list</button> <span class="bt-copied" data-bt-copied aria-live="polite"></span></p>${back}</section>

    <p>Filmed one of these? Send it with Add your clips: it joins the library once a coordinator has checked it. <button type="button" class="text-button" data-action="broll-film">Before you film</button> · <button type="button" class="text-button" data-action="broll-upload">Before you upload</button></p>
    <div class="button-row">${uploadButton('Add your clips', 'broll')}</div>
  </div>`;
}
function btFilmHTML() {
  const parts = [['bt-f1', 'The five-shot rule'], ['bt-f2', 'Camera movements worth practicing'], ['bt-f3', 'Leave room for editing'], ['bt-f4', 'Recommended camera settings'], ['bt-f5', 'The golden rules of B-roll'], ['bt-more', 'Keep learning']];
  const dir = `<nav class="sg-dir" aria-label="In this resource"><p class="sg-dir-head">In this resource</p><ol style="--rows:3">${parts.map(([id, t], i) => `<li><button type="button" class="sg-go" data-sg-go="${id}">${i < 5 ? `<span class="sg-n">${i + 1}</span>` : '<span class="sg-n sg-n-open" aria-hidden="true"></span>'}${t}</button></li>`).join('')}</ol></nav>`;
  const back = '<p class="sg-back"><button type="button" class="text-button" data-sg-go="bt-top">Back to the lessons</button></p>';
  const lesson = (n, id, t, inner) => `<section class="sg-lesson" id="${id}" aria-labelledby="${id}-t"><h3 id="${id}-t" tabindex="-1"><span class="sg-n">${n}</span>${t}</h3>${inner}${back}</section>`;
  const person = (cx, cy, r) => sgFace(cx, cy, r);
  const five = [
    ['<path d="M10 36h70M10 54h70" stroke="var(--teal-dark)"/><path d="M8 136h74"/>' + person(30, 96, 7) + '<path d="M22 136c0-20 3-30 8-30s8 10 8 30" fill="var(--lavender)"/><path d="M36 114l12-6"/>' + BT_STROLLER(48, 108), '01', 'Wide shot', 'Show yourself, the stroller and your surroundings.', 'A small figure beside a stroller, with shelves behind: the whole scene.'],
    ['<circle cx="34" cy="52" r="13" fill="var(--peach)"/><path d="M14 112c0-24 8-38 20-38s20 14 20 38" fill="var(--lavender)"/><path d="M50 92l16-4"/><path d="M60 84h18v34H62z" fill="#fff"/><circle cx="66" cy="126" r="5"/><circle cx="76" cy="126" r="5"/>', '02', 'Medium shot', 'Focus on you doing the action.', 'The same person from the waist up, a hand on the stroller.'],
    ['<path d="M8 78h74" stroke-width="7"/><rect x="34" y="66" width="22" height="24" rx="5" fill="var(--lavender)"/><path d="M48 128c-4-10-2-22 4-28 4-4 10-2 10 4v8l8 2c6 2 8 8 6 14l-4 12" fill="var(--peach)"/>', '03', 'Close-up', 'The mechanism, button or folding detail.', 'A finger pressing the stroller’s fold button, filling the frame.'],
    ['<path d="M20 70h50"/><path d="M26 70l6 30h26l6-30" fill="#fff"/><path d="M8 156c4-30 10-44 18-44l6 2M82 156c-4-30-10-44-18-44l-6 2" fill="var(--peach)"/>', '04', 'POV shot', 'The action from your point of view.', 'Two hands at the bottom of the frame on the stroller’s handle.'],
    [person(45, 50, 14) + '<path d="M28 26l-4-6M45 22v-7M62 26l4-6"/><path d="M8 136h74"/><path d="M26 124l34-22 6 8-34 22z" fill="#fff"/><circle cx="30" cy="132" r="4"/><circle cx="62" cy="110" r="4"/>', '05', 'Reaction or result', 'The finished fold, and your reaction.', 'The folded stroller in front, with a smiling face above it.']];
  const moves = [
    [BT_PHONE(14, 30) + BT_STROLLER(64, 34) + btArrow(54, 74, 92, 74), 'Static shot', 'The camera stays still while the product moves.', 'The phone stays still; an arrow shows the stroller moving past.'],
    [BT_PHONE(54, 62) + btArrow(26, 34, 94, 34, true) + '<path d="M60 60V40" stroke-dasharray="3 4"/>', 'Pan', 'Turn slowly left to right, or right to left.', 'Seen from above, the phone turns sideways along a two-way arrow.'],
    [BT_PHONE(20, 36) + btArrow(48, 14, 48, 76, true) + BT_STROLLER(76, 40), 'Tilt', 'Move the camera slowly up or down.', 'Seen from the side, a two-way arrow up and down beside the phone.'],
    [BT_PHONE(12, 34) + btArrow(32, 44, 66, 44) + BT_STROLLER(78, 34), 'Push in', 'Move the phone closer to the product.', 'An arrow from the phone toward the stroller.'],
    [BT_PHONE(12, 34) + btArrow(66, 44, 32, 44) + BT_STROLLER(78, 34), 'Pull back', 'Move away to reveal the surroundings.', 'An arrow from the stroller back toward the phone.'],
    [BT_STROLLER(50, 34) + '<path d="M28 78a34 26 0 1 1 64 0" stroke="var(--teal-dark)" stroke-dasharray="5 5"/>' + BT_PHONE(22, 66) + btArrow(86, 66, 92, 78), 'Orbit', 'Circle the product in a controlled arc.', 'Seen from above, a curved arrow circling the stroller with the phone on it.']];
  return `<div class="starter-guide bt-kit" id="bt-top" tabindex="-1">
    <p class="sg-lede"><strong>Make every clip count.</strong> You don’t need a whole Reel planned before you film. Capture clean, versatile footage you can use in many ways: a few intentional clips can become educational Reels, trends, product demos, voiceovers and collaborations.</p>
    ${dir}
    ${lesson(1, 'bt-f1', 'The five-shot rule', `
      <p>Instead of filming a product or activity from one angle, capture the same activity five ways. Here’s folding a stroller:</p>
      <div class="sg-figs sg-figs-tall bt-five">${five.map(([d, n, t, s, a]) => sgFig('0 0 90 160', SG_FRAME + d, `<span class="bt-step">${n}</span> <strong>${t}</strong> ${s}`, a)).join('')}</div>
      <p>Now you have five clips from one simple demonstration. Edit them together to tell the whole story, or use each on its own in different pieces of content.</p>`)}
    ${lesson(2, 'bt-f2', 'Camera movements worth practicing', `
      <div class="sg-figs bt-moves">${moves.map(([d, t, s, a]) => sgFig('0 0 120 90', d, `<strong>${t}</strong> ${s}`, a)).join('')}</div>
      <ul class="sg-list"><li>Keep every movement slow, smooth and intentional.</li><li>When it’s safe and practical, move your phone instead of using digital zoom.</li><li>A steady static shot is often more useful than a complicated moving one.</li></ul>`)}
    ${lesson(3, 'bt-f3', 'Leave room for editing', `
      <ol class="bt-timeline" aria-label="One clip, start to finish"><li class="bt-t-pad"><strong>Before</strong><span>about 2 seconds</span></li><li class="bt-t-act"><strong>The complete action</strong><span>start to finish</span></li><li class="bt-t-pad"><strong>After</strong><span>about 2 seconds</span></li></ol>
      <ul class="sg-list"><li>Start recording before the action begins.</li><li>Leave about two seconds before and after the action when it’s practical.</li><li>Capture the entire action, and don’t stop recording too quickly.</li><li>Hold facial expressions briefly.</li><li>Leave empty space for text when you film pointing or reaction clips.</li><li>Record different angles as separate clips.</li><li>Keep your original footage unedited.</li></ul>
      ${sgTip('Length', 'For most shots, aim for about 5 to 10 seconds. That’s a filming target inside the library’s 3 to 15 seconds, not a new rule. If a complete action won’t fit, record shorter stages or ask a coordinator, rather than leaving out a safety step.')}`)}
    ${lesson(4, 'bt-f4', 'Recommended camera settings', `
      ${sgTable(['Setting', 'Recommendation'], [['Orientation', 'Vertical, 9:16'], ['Resolution', '4K when practical, or 1080p for smaller files'], ['Frame rate', '30 fps for everyday filming'], ['Slow motion', '60 fps when you’re filming for slow-motion editing'], ['Zoom', 'Avoid unnecessary digital zoom'], ['Audio', 'Natural product sounds; no intentional music or narration'], ['Filters', 'None'], ['Text overlays', 'None on original footage']])}
      <p>1080p at 30 fps is perfectly fine for everyday B-roll. You don’t need a professional camera, expensive equipment or editing software to send useful footage. These are suggestions only: Add your clips accepts the same files it always has.</p>`)}
    ${lesson(5, 'bt-f5', 'The golden rules of B-roll', `
      <ul class="sg-ticks">${['Clean your camera lens.', 'Film vertically in 9:16.', 'Check your lighting.', 'Keep your phone steady.', 'Aim for 5 to 10 seconds, within the 3 to 15 seconds the library takes.', 'Capture the complete action.', 'Leave time before and after the action.', 'Avoid digital zoom.', 'Keep original clips free of added text, filters and music.', 'Avoid talking.', 'Keep identifiable shoppers and children’s faces out of frame.', 'Protect customer names, appointment details, registries and private information.', 'Get permission from anyone who appears on camera on purpose.', 'Follow store filming policies.', 'Follow the manufacturer’s instructions when you demonstrate baby gear.', 'Review your footage before you send it.'].map(r => `<li>${r}</li>`).join('')}</ul>
      <p>Natural product sounds are welcome when the clip has no private conversations or background music. Tot Squad’s privacy, safety, brand and filming policies always come first.</p>`)}
    <section class="sg-lesson" id="bt-more" aria-labelledby="bt-more-t"><h3 id="bt-more-t" tabindex="-1">Keep learning</h3>
      <p>The Starter guide goes deeper on being on camera:</p>
      <ul class="bt-links">${[['sg-l1', 'Camera placement and framing'], ['sg-l2', 'Where to look'], ['sg-l3', 'Expressions and reactions'], ['sg-l5', 'Hands and body'], ['sg-l6', 'Lighting'], ['sg-l8', 'Camera angles for B-roll']].map(([p, t]) => `<li><button type="button" class="text-button" data-action="guide" data-part="${p}">${t}</button></li>`).join('')}</ul>
      <p>Ready to send a clip? Check <button type="button" class="text-button" data-action="broll-upload">Before you upload</button>, or find ideas in <button type="button" class="text-button" data-action="broll-shots">Shots we want</button>. Finished a Reel? Do the <button type="button" class="text-button" data-action="checklist">Before you share</button> check.</p>${back}</section>
    <div class="sg-close"><p><strong>Film with an action in mind, not necessarily a whole Reel.</strong></p>
      <p>You don’t need to know what you’ll do with every clip when you capture it. That’s the beauty of building a B-roll library: one afternoon of intentional filming can give you content inspiration for weeks.</p></div>
  </div>`;
}
// Before you upload: the library's rules, word for word as they were on the page, plus the way to send a clip.
function btUploadHTML() {
  return `<div class="starter-guide bt-kit" id="bt-top" tabindex="-1">
    <ul class="rules">
      <li><strong>Film vertical</strong><span>9:16, steady, in good light. Reels crop everything else.</span></li>
      <li><strong>Keep it short</strong><span>3 to 15 seconds, with no talking or music, so anyone can reuse it.</span></li>
      <li><strong>Protect privacy</strong><span>Get permission from anyone on camera. Keep babies’ faces, client names, registries and order details out.</span></li>
      <li><strong>Send it with Add your clips</strong><span>Any specialist can, no password needed. A coordinator checks every clip before it joins the library.</span></li>
      <li><strong>Name it Subject - What Happens</strong><span>For example <code>Stroller - One Hand Fold</code>, <code>Car Seat - Rotation Demo</code>, <code>Target - Baby Boutique Walkthrough</code>, <code>Personality - Side Eye Reaction</code> or <code>UPPAbaby Vista - Stroller Fold and Walk</code>. Add the brand and model when you’re sure of them. A clear name puts your clip in the right shot category in the library.</span></li>
    </ul>
    <p class="bt-note">When you film, aim for about 5 to 10 seconds: comfortably inside the 3 to 15 seconds above.</p>
    <div class="button-row">${uploadButton('Add your clips', 'broll')}</div>
    <p>Need ideas or tips first? <button type="button" class="text-button" data-action="broll-shots">Shots we want</button> · <button type="button" class="text-button" data-action="broll-film">Before you film</button></p>
  </div>`;
}
const BT_PANELS = { 'broll-shots': ['Shots we want', btShotsHTML], 'broll-film': ['Before you film', btFilmHTML], 'broll-upload': ['Before you upload', btUploadHTML] };
function openBrollKit(action, part) {
  const [t, html] = BT_PANELS[action]; title.textContent = t; body.innerHTML = html(); showModal();
  // From a shot category in the library (Dec 2026): straight to that category's section of Shots we want.
  const go = part && /^bt-c[1-6]$/.test(part) && typeof document !== 'undefined' && document.getElementById ? document.getElementById(part) : null;
  if (go && go.scrollIntoView) { go.scrollIntoView({ block: 'start' }); const h = go.querySelector && go.querySelector('h3'); if (h && h.focus) h.focus({ preventScroll: true }); }
}
// Copy a shot list as plain text. The clipboard API first; a hidden text box where it isn't allowed (an embedded page).
function btCopy(btn) {
  const text = btCopyText(btn.dataset.btCopy), note = btn.parentNode && btn.parentNode.querySelector('[data-bt-copied]');
  const done = ok => { if (note) note.textContent = ok ? 'Copied' : 'Couldn’t copy here. Select the list and copy it instead.'; };
  const fallback = () => { try { const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0'; btn.parentNode.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); done(ok); } catch (err) { done(false); } };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => done(true), fallback); else fallback();
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-bt-copy]'); if (b) btCopy(b); });
// Arriving from another page at #most-wanted (Wanted shots) or #broll-rules (Before you upload): open that resource.
function brollKitFromHash() {
  const card = /^#(most-wanted|broll-rules)$/.test(location.hash) && document.getElementById(location.hash.slice(1));
  if (!card || !card.dataset.action) return;
  card.scrollIntoView({ block: 'center' }); opener = card; openPanel(card.dataset.action);
}

/* ---------- Before you share (Dec 2026) ----------
   "A thoughtful final check.": the last step after the Starter guide and the B-roll toolkit, in the same dialog and
   styles, for everyone, signed in or not. The seven original questions are kept word for word as each section's key
   question. A personal self-review: the 24-item checklist counts its own ticks, copies itself as text and saves,
   sends or approves nothing. */
const BS_PARTS = [['bs-1', 'Content and purpose'], ['bs-2', 'Accuracy, expertise and baby gear safety'], ['bs-3', 'Privacy, permission and consent'], ['bs-4', 'Professionalism, brand and voice'],
  ['bs-5', 'Visuals, audio and editing'], ['bs-6', 'Captions and accessibility'], ['bs-7', 'Captions, calls to action and partnerships'], ['bs-8', 'The three-watch rule'], ['bs-9', 'Know when to ask for a second opinion'], ['bs-check', 'Your final checklist']];
// The seven questions of the original Before you share check (until Dec 2026), in order, and the section each leads.
const BS_ORIGINAL = [['bs-1', 'Is the idea clear, useful, and within your expertise?'], ['bs-3', 'Do you have permission to share the people, stories, and assets featured?'],
  ['bs-3', 'If a client’s registry, home or story appears, do you have their permission, with names and order details hidden?'], ['bs-3', 'Have you removed private family or client information?'],
  ['bs-6', 'Are captions, image descriptions, and text easy to read?'], ['bs-7', 'Are claims supported and any partnerships disclosed?'], ['bs-9', 'Has the team reviewed the content before publication?']];
const BS_CHECKLIST = [['Content', ['My message is clear and intentional.', 'My opening gives viewers a reason to watch.', 'My content is useful, entertaining or relatable.', 'My ending or call to action makes sense.']],
  ['Accuracy and safety', ['I have verified important product information.', 'Demonstrations follow applicable manufacturer instructions.', 'My claims are supported and within my expertise.', 'I have reviewed the content for potentially misleading safety examples.']],
  ['Privacy and permissions', ['I have the necessary permissions for the people, stories and assets featured.', 'Private client and family information is protected.', 'I have checked backgrounds, screens, reflections and audio.', 'I have appropriate permission to use third-party creative assets.']],
  ['Presentation', ['My visuals and audio are clear.', 'Captions and on-screen text are accurate and readable.', 'I have reviewed the content on a phone-sized screen.', 'I have checked the final exported version.']],
  ['Professionalism', ['My tone is welcoming and respectful.', 'I am representing my role accurately.', 'Applicable partnerships are appropriately disclosed.', 'My content follows the relevant brand and filming guidance.']],
  ['Final review', ['I have reviewed the content using the three-watch rule or an equivalent check.', 'My caption, tags and links are accurate.', 'I have obtained any applicable team review or approval.', 'I feel confident sharing the final content.']]];
const bsCopyText = () => ['Before you share: final checklist (24 items)', ...BS_CHECKLIST.flatMap(([g, items]) => ['', g, ...items.map(s => '[ ] ' + s)])].join('\n');
// "Instead of / try" pairs, said in words as well as with ✗ and ✓.
const bsSwaps = pairs => `<div class="bs-swaps">${pairs.map(([no, yes, a = 'Instead of', b = 'Try']) => `<div class="bs-swap"><p class="bs-no"><span class="sg-mark" aria-hidden="true">✗</span><span class="bs-k">${a}</span>${no}</p><p class="bs-yes"><span class="sg-mark" aria-hidden="true">✓</span><span class="bs-k">${b}</span>${yes}</p></div>`).join('')}</div>`;
const bsKey = id => { const qs = BS_ORIGINAL.filter(([p]) => p === id).map(([, q]) => q); return !qs.length ? '' : qs.length === 1 ? `<p class="bs-key"><strong>Key question</strong> ${qs[0]}</p>`
  : `<div class="bs-key"><strong>Key questions</strong><ul>${qs.map(q => `<li>${q}</li>`).join('')}</ul></div>`; };
const bsList = (items, narrow) => `<ul class="sg-list${!narrow && items.length > 5 ? ' sg-cols' : ''}">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const BS_NUM = (x, y, n) => `<circle cx="${x}" cy="${y}" r="7" fill="var(--plum)" stroke="none"/><text x="${x}" y="${y + 3.2}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff" stroke="none" font-family="inherit">${n}</text>`;
// A phone screen for the readable-text pairs: a frame, the interface areas (dashed) when asked, and the text.
const bsPhone = (inner, ui) => SG_FRAME + (ui ? '<path d="M8 126h74" stroke="var(--line)" stroke-dasharray="3 3"/><circle cx="76" cy="72" r="4"/><circle cx="76" cy="88" r="4"/><circle cx="76" cy="104" r="4"/><path d="M14 136h40M14 144h28" stroke="var(--line)"/>' : '') + inner;
function shareCheckHTML() {
  const dir = `<nav class="sg-dir" aria-label="In this check"><p class="sg-dir-head">In this check</p><ol style="--rows:${Math.ceil(BS_PARTS.length / 2)}">${BS_PARTS.map(([id, t], i) => `<li><button type="button" class="sg-go" data-sg-go="${id}">${i < 9 ? `<span class="sg-n">${i + 1}</span>` : '<span class="sg-n sg-n-open" aria-hidden="true"></span>'}${t}</button></li>`).join('')}</ol></nav>`;
  const back = '<p class="sg-back"><button type="button" class="text-button" data-sg-go="bs-top">Back to the lessons</button></p>';
  const sec = (n, id, t, inner) => `<section class="sg-lesson" id="${id}" aria-labelledby="${id}-t"><h3 id="${id}-t" tabindex="-1"><span class="sg-n">${n}</span>${t}</h3>${bsKey(id)}${inner}${back}</section>`;
  const pair = (no, yes) => `<div class="bs-pair">${no}${yes}</div>`;
  const lines = (y, n, w, sw, stroke) => Array.from({ length: n }, (_, i) => `<path d="M${(90 - w[i % w.length]) / 2} ${y + i * (sw + 5)}h${w[i % w.length]}" stroke-width="${sw}"${stroke ? ` stroke="${stroke}"` : ''}/>`).join('');
  const watch = [
    ['<rect x="38" y="10" width="44" height="78" rx="7" fill="#fff"/><path d="M54 38v22l18-11z" fill="var(--plum)" stroke="none"/><path d="M14 46q8-10 16 0q-8 10-16 0z"/><circle cx="22" cy="46" r="2.5" fill="currentColor" stroke="none"/>', 'Watch 1: the viewer', 'Start to finish, without stopping. Does it hold your attention? Is the message clear? Does the ending make sense?', 'A phone playing a video, with an eye beside it: watching normally.'],
    ['<rect x="38" y="10" width="44" height="78" rx="7" fill="#fff"/><path d="M46 66h28M46 74h18" stroke-width="4" stroke="var(--plum-ink)"/><path d="M92 40h6l7-6v24l-7-6h-6z" fill="var(--lavender)"/><path d="M90 30l20 32" stroke="var(--error)"/>', 'Watch 2: the visual editor', 'Sound off. Look at body language, expressions, text placement, captions, the background, private details and awkward cuts.', 'A phone showing captions, with a crossed-out speaker beside it: watching with the sound off.'],
    ['<rect x="38" y="10" width="44" height="78" rx="7" fill="var(--plum-ink)"/><path d="M24 60v-12a36 36 0 0 1 72 0v12"/><rect x="18" y="56" width="12" height="20" rx="4" fill="var(--lavender)"/><rect x="90" y="56" width="12" height="20" rx="4" fill="var(--lavender)"/><path d="M52 50q4-6 0-12M60 54q8-12 0-24M68 50q4-6 0-12" stroke="#fff"/>', 'Watch 3: the listener', 'Listen without watching. Check voice clarity, pacing, background noise, music volume, stray conversations and whether your words say what you mean.', 'A dark phone screen between headphones, with sound waves: listening without watching.']];
  let k = 0;
  return `<div class="starter-guide bs-kit" id="bs-top" tabindex="-1">
    <p class="sg-lede">You’ve planned your idea, captured your footage and put everything together. Before you hit publish, take a moment to look at your content through someone else’s eyes. Is it helpful? Is it accurate? Is it respectful? Does it represent you and the Squad in a way you’re proud of?</p>
    <p class="sg-lede">A few thoughtful checks can make the difference between content that’s simply finished and content that’s ready to share. <strong>You don’t need perfection. You need intention.</strong></p>
    <nav class="bs-path" aria-label="Creators Club learning path"><ol>
      <li><button type="button" class="text-button" data-action="guide">Starter guide</button><span>Learn to create</span></li>
      <li><button type="button" class="text-button" data-action="broll-shots">Shots we want</button><span>What to film</span></li>
      <li><button type="button" class="text-button" data-action="broll-film">Before you film</button><span>How to capture it</span></li>
      <li><button type="button" class="text-button" data-action="broll-upload">Before you upload</button><span>Send original footage</span></li>
      <li aria-current="step"><strong>Before you share</strong><span>Review what you post</span></li></ol></nav>
    ${dir}
    ${sec(1, 'bs-1', 'Content and purpose', `<h4>What are you trying to communicate?</h4>
      <p>Every piece of content should have a purpose: to educate, entertain, reassure, inspire or introduce someone to the Baby Concierge service. Ask yourself:</p>
      ${bsList(['Is my main message clear?', 'Does the opening give viewers a reason to keep watching?', 'Is the content useful, entertaining or relatable?', 'Am I communicating one clear idea rather than trying to explain everything at once?', 'Is the information within my area of expertise?', 'Does the ending feel intentional?', 'If I include a call to action, is it clear and accurate?'])}
      <p>Not every Reel needs to teach a lesson or promote an appointment. Sometimes making someone laugh or helping them feel understood is enough.</p>
      ${sgTip('Creator tip', 'If you can’t explain what your Reel is about in one sentence, consider simplifying it.')}`)}
    ${sec(2, 'bs-2', 'Accuracy, expertise and baby gear safety', `<h4>Helpful information starts with accurate information.</h4>
      <p>People may rely on what Baby Specialists share when they make decisions for their families. Before you publish educational or product content, ask yourself:</p>
      ${bsList(['Have I verified the product information?', 'Am I referencing the correct product, model or version?', 'Are the features and specifications accurate?', 'Are product demonstrations consistent with the manufacturer’s instructions?', 'Is the baby gear being used appropriately?', 'Have I avoided presenting personal preferences as universal recommendations?', 'Have I avoided unsupported safety, health or performance claims?', 'Am I staying within my training, experience and professional scope?'])}
      <h4>Watch your wording</h4>
      <p>Speak with confidence, without making guarantees or overstating your expertise.</p>
      ${bsSwaps([['“This is the best stroller for every family.”', '“This is one of my favorite options for families looking for these particular features.”'], ['“Every parent needs an infant car seat.”', '“An infant car seat may be a convenient option depending on your lifestyle.”'], ['“This product is completely safe.”', '“Here’s how this product is designed to be used, according to the manufacturer’s instructions.”'], ['“You’re doing it wrong.”', '“Here’s something worth double-checking.”']])}
      <h4>Look beyond the main subject</h4>
      <p>Review everything in the frame, including product displays and demonstrations in the background. Look for examples that could mislead, especially:</p>
      <ul class="sg-list sg-cols"><li>Car seat harnesses and installation</li><li>Infant sleep environments</li><li>Babywearing</li><li>Stroller configurations</li><li>High chair restraints and adjustments</li><li>Product weight, age or developmental limits</li></ul>
      <p>When you’re unsure, check the current manufacturer’s instructions or ask an appropriately qualified professional.</p>
      ${sgTip('Remember', 'Just because a product is displayed a certain way in a store doesn’t mean that configuration is right for actual use.')}`)}
    ${sec(3, 'bs-3', 'Privacy, permission and consent', `<h4>What’s visible in your content?</h4>
      <p>Review the whole video, photo and audio before you share. Ask yourself:</p>
      ${bsList(['Do I have permission to share the people who appear?', 'Do I have permission to share the stories, photos and other assets featured?', 'Have I kept identifiable shoppers and children’s faces out of the content?', 'Have I checked the background for appointment details, registries, receipts or order information?', 'Have I checked screens, reflections and audio for anything that should stay private?'])}
      <p>Use staged appointments, fictional registries and demonstration screens whenever you can.</p>
      <h4>The background check</h4>
      <div class="sg-figs sg-figs-one bs-scene">${sgFig('0 0 260 160', `<rect x="4" y="4" width="252" height="124" rx="8" fill="var(--linen)" stroke="none"/><path d="M4 128h252"/>
        <rect x="20" y="18" width="42" height="34" rx="3" fill="#fff"/><path d="M20 28h42M34 28v24M48 28v24M20 40h42"/>${BS_NUM(66, 16, 3)}
        <ellipse cx="216" cy="46" rx="20" ry="30" fill="#fff"/><circle cx="216" cy="44" r="8" fill="var(--peach)"/>${BS_NUM(240, 16, 2)}
        <circle cx="164" cy="46" r="7" fill="var(--peach)"/><path d="M156 84c0-18 3-30 8-30s8 12 8 30" fill="var(--lavender)"/><path d="M160 84l-4 20M168 84l4 20"/>${BS_NUM(150, 30, 4)}
        <path d="M178 40q5 5 0 10M184 36q8 9 0 18" stroke="var(--teal-dark)"/>${BS_NUM(194, 60, 6)}
        <circle cx="120" cy="70" r="18" fill="var(--peach)"/><path d="M90 128c0-24 13-38 30-38s30 14 30 38" fill="var(--lavender)"/>
        <rect x="18" y="96" width="50" height="30" rx="3" fill="#fff"/><path d="M26 106h30M26 114h20" stroke-width="2"/><path d="M12 128h62"/>${BS_NUM(14, 92, 1)}
        <path d="M196 126v-20h18v20" fill="#fff"/><path d="M200 112h10M200 118h8" stroke-width="1.5"/>${BS_NUM(222, 102, 5)}
        <rect x="104" y="134" width="52" height="18" rx="5" fill="#fff"/><path d="M112 143h36" stroke-dasharray="2 4"/>`, 'Pause and look at everything except yourself.', 'A specialist filming in front of a desk and a wall. Numbered spots: 1 a laptop screen, 2 a reflection in a mirror, 3 an appointment calendar, 4 a customer walking behind, 5 a receipt or registry, 6 a conversation picked up in the audio.')}</div>
      <ol class="bs-legend"><li>A laptop screen</li><li>A reflection in a mirror</li><li>An appointment calendar</li><li>A customer walking behind you</li><li>A receipt or registry</li><li>A private conversation in the audio</li></ol>
      ${sgTip('Creator tip', 'Pause your video at several different moments and look at everything except yourself.')}
      <p class="bt-note">Permission to add footage or photos to a community library, like the B-roll library or the Photo Bucket, isn’t automatically permission to use them in public or promotional content. Each library’s own usage notes still apply.</p>`)}
    ${sec(4, 'bs-4', 'Professionalism, brand and voice', `<h4>Does this sound and feel like us?</h4>
      <p>Content can be playful, funny, casual and full of personality while staying professional. Ask yourself:</p>
      ${bsList(['Is my tone welcoming and respectful?', 'Would an expecting parent feel supported rather than judged?', 'Am I avoiding unnecessary fear, pressure or shame?', 'Am I representing my role accurately?', 'Is my content consistent with Brand &amp; voice?', 'Are logos, uniforms or branded assets used appropriately?', 'Am I following the filming and content-sharing guidance that applies?', 'Could my personal opinion be mistaken for an official Tot Squad or Target statement?'])}
      <h4>Humor without judgment</h4>
      ${bsSwaps([['“When a mom has absolutely no idea what stroller she wants.”', '“When the stroller aisle suddenly feels like a car dealership.”', 'Making fun of a parent', 'Making it relatable'], ['“You NEED this before your baby arrives.”', '“Here’s one option worth considering as you prepare for baby.”', 'Creating pressure', 'Offering an option']])}
      <p>Personality, humor and authenticity are all encouraged. We can make entertaining content without making parents feel inadequate or embarrassed.</p>
      <p>See <button type="button" class="text-button" data-action="brand">Brand &amp; voice</button> and the <button type="button" class="text-button" data-action="guidelines">Creators Club guidelines</button>.</p>`)}
    ${sec(5, 'bs-5', 'Visuals, audio and editing', `<h4>Does your content look and sound ready?</h4>
      <div class="bt-groups bs-three">
        <div><p class="bt-legend">Visuals</p>${bsList(['Is the footage clear and well lit?', 'Is the framing intentional?', 'Is it oriented for the platform it’s going to?', 'Have I checked how it looks on a phone?', 'Do transitions and effects help rather than distract?', 'Have I trimmed accidental footage at the start or end?', 'Is important information clear of the platform’s buttons and captions?'], true)}</div>
        <div><p class="bt-legend">Audio</p>${bsList(['Can viewers clearly hear what I’m saying?', 'Is background music balanced?', 'Are there distracting or unexpected sounds?', 'Does the audio match the tone?', 'Do I have permission to use this audio for this kind of post?'], true)}</div>
        <div><p class="bt-legend">Editing</p>${bsList(['Does it move at a comfortable pace?', 'Have I cut unnecessary pauses or repetition?', 'Is on-screen text up long enough to read?', 'Do cuts and transitions make sense?', 'Have I reviewed the final export, not only the editing preview?'], true)}</div>
      </div>
      <p>More on filming: the <button type="button" class="text-button" data-action="guide">Starter guide</button> and <button type="button" class="text-button" data-action="broll-film">Before you film</button>.</p>`)}
    ${sec(6, 'bs-6', 'Captions and accessibility', `<h4>Can everyone understand your content?</h4>
      <p>People watch without sound, on small screens and with different accessibility needs. Before you share, check:</p>
      ${bsList(['Does spoken content have accurate captions where appropriate?', 'Have I corrected automatic captioning mistakes?', 'Are baby gear and brand names spelled correctly?', 'Is on-screen text large enough to read?', 'Is there enough contrast between the text and its background?', 'Does text stay on screen long enough to read comfortably?', 'Is important text away from the platform’s buttons and captions?', 'Have I added meaningful image descriptions or alt text where the platform supports it?', 'Can viewers get the main message without relying entirely on sound?'])}
      <div class="bs-pairs">
        ${pair(sgFig('0 0 90 160', bsPhone(lines(112, 2, [30, 22], 1.2)), 'Text too small to read', 'A phone screen with two tiny, thin lines of text.', false), sgFig('0 0 90 160', bsPhone('<rect x="12" y="96" width="66" height="32" rx="6" fill="#fff"/>' + lines(106, 2, [50, 36], 4)), 'Large enough to read', 'A phone screen with two thick lines of text on a white box.', true))}
        ${pair(sgFig('0 0 90 160', bsPhone('<rect x="8" y="8" width="74" height="144" rx="5" fill="var(--peach)" stroke="none"/>' + lines(70, 3, [56, 44, 50], 4, '#f8dccd')), 'Low contrast', 'Pale text on a pale background, hard to make out.', false), sgFig('0 0 90 160', bsPhone('<rect x="8" y="8" width="74" height="144" rx="5" fill="var(--peach)" stroke="none"/><rect x="12" y="62" width="66" height="40" rx="6" fill="var(--plum-ink)" stroke="none"/>' + lines(72, 3, [52, 40, 46], 4, '#fff')), 'Clear contrast', 'White text on a dark box over the same pale background.', true))}
        ${pair(sgFig('0 0 90 160', bsPhone('<rect x="34" y="96" width="52" height="34" rx="6" fill="#fff" stroke="var(--error)"/><path d="M40 106h40M40 116h30" stroke-width="4"/>', true), 'Covered by buttons and captions', 'Text placed in the bottom corner, overlapping the side buttons and caption area, both marked with dashed outlines.', false), sgFig('0 0 90 160', bsPhone('<rect x="12" y="40" width="56" height="32" rx="6" fill="#fff"/><path d="M18 50h44M18 60h32" stroke-width="4"/>', true), 'Clear of the interface', 'Text placed higher up and away from the side buttons and caption area.', true))}
        ${pair(sgFig('0 0 90 160', bsPhone(lines(24, 9, [66, 60, 64, 54, 62, 58, 66, 50, 60], 3)), 'Too much text at once', 'A phone screen crowded with nine lines of text.', false), sgFig('0 0 90 160', bsPhone('<rect x="12" y="62" width="66" height="34" rx="6" fill="#fff"/>' + lines(73, 2, [50, 34], 4)), 'Short and digestible', 'A phone screen with one short two-line caption.', true))}
      </div>
      <p class="bt-note">The dashed areas are illustrations: every platform places its buttons and captions a little differently, so check yours on a phone.</p>
      ${sgTip('Creator tip', 'Watch your Reel with the sound off. Can you still understand its main message?')}`)}
    ${sec(7, 'bs-7', 'Captions, calls to action and partnerships', `<h4>What happens after someone watches?</h4>
      <p>The written caption is part of the content, too. Review:</p>
      ${bsList(['Does the caption support the video?', 'Are spelling, grammar and product names correct?', 'Are tags and mentions accurate?', 'Do links or booking directions go where they should?', 'Is the call to action relevant and accurate?', 'Are partnerships, gifted products, affiliate relationships or sponsored content disclosed where they apply?', 'Do I have permission to use any third-party footage, photos, music or graphics?'])}
      <h4>Call-to-action inspiration</h4>
      <p>Not every post needs the same ending. These are examples, not scripts:</p>
      <div class="sg-cards bs-ctas">${[['Educational', 'Save this for when you’re building your registry.'], ['Conversation', 'Which feature would make the biggest difference for your family?'], ['Relatable', 'Please tell me I’m not the only one.'], ['Service awareness', 'Need help figuring out which baby gear fits your lifestyle? Book a free Baby Concierge appointment.'], ['Community', 'Share this with someone preparing for baby.']].map(([k2, q]) => `<p class="sg-card"><strong>${k2}</strong>“${q}”</p>`).join('')}</div>
      ${sgTip('Pick it for your goal', 'Match the ending to what the post is for: “save this” for something people will need later, a question to start a conversation, “share this with…” for a post you’d like to reach new families. Try different endings and compare them in your Insights.')}
      <p class="bt-note">Use current, approved booking information and disclosure guidance. A platform’s music library doesn’t automatically cover every kind of use, so check what applies to your post.</p>`)}
    ${sec(8, 'bs-8', 'The three-watch rule', `<p>Before you publish a finished video, watch it three different ways.</p>
      <div class="sg-figs bs-watch">${watch.map(([d, t, s, a]) => sgFig('0 0 120 100', d, `<strong>${t}</strong> ${s}`, a)).join('')}</div>
      <p>After any corrections, review the final export once more.</p>
      ${sgTip('Creator tip', 'You may notice something completely different each time.')}`)}
    ${sec(9, 'bs-9', 'Know when to ask for a second opinion', `<p>You don’t have to figure everything out alone. Ask for feedback when you’re:</p>
      ${bsList(['Unsure about a product claim or safety demonstration', 'Trying a new content format', 'Looking to improve your hook or caption', 'Unsure whether your humor comes across as intended', 'Wondering how to represent the brand', 'Unclear about permissions', 'Sharing a collaboration and want feedback first'])}
      <p><strong>Squad content</strong>, such as Squad Reels and collaborations, goes through the team’s existing review before it’s published. <strong>Your own posts:</strong> if you’re not sure whether a post needs a review, ask a coordinator before you share it.</p>
      <p>Everyone can ask a coordinator, Sarah or Taylor. Creators Club members can also ask in the members’ Creator Circle and Squad group chat. The <button type="button" class="text-button" data-action="guidelines">Creators Club guidelines</button> explain how members work together.</p>`)}

    <section class="sg-lesson" id="bs-check" aria-labelledby="bs-check-t"><h3 id="bs-check-t" tabindex="-1">Your final checklist</h3>
      <p><strong>Ready to share?</strong> A personal self-review, just for you: nothing is saved, sent or approved, and finishing it isn’t an official approval or certification. If an item doesn’t apply to this post, tick it as reviewed.</p>
      <div class="bt-groups">${BS_CHECKLIST.map(([g, items]) => `<fieldset class="sg-challenge"><legend class="bt-legend">${g}</legend>${items.map(s => `<label class="sg-check"><input type="checkbox" data-sg-check value="${k++}"><span>${s}</span></label>`).join('')}</fieldset>`).join('')}</div>
      <div class="bs-meter" aria-hidden="true"><span data-sg-bar></span></div>
      <p class="sg-count"><span aria-live="polite"><span data-sg-count>0</span> of ${k} reviewed</span> <button type="button" class="text-button" data-sg-reset>Start over</button> <button type="button" class="text-button" data-bt-copy="share">Copy checklist</button> <span class="bt-copied" data-bt-copied aria-live="polite"></span></p>
      <p class="bs-done" data-sg-done role="status" hidden><strong>You’ve given your content a thoughtful final check!</strong> If any additional review or approval applies, make sure that’s complete before sharing.</p>${back}</section>

    <div class="sg-close"><p><strong>Progress over perfection. Intention over imitation.</strong></p>
      <p>You don’t need flawless lighting, professional editing skills or thousands of followers to create meaningful content. You already bring something valuable to the screen: your knowledge, your personality and your ability to help families feel more confident.</p>
      <p>Create something helpful. Create something relatable. Create something that feels like you. Take a moment to review it thoughtfully, then share it with confidence.</p></div>
  </div>`;
}
function openShareCheck() { title.textContent = 'A thoughtful final check.'; body.innerHTML = shareCheckHTML(); showModal(); }

function openTemplates() {
  title.textContent = 'Social templates';
  body.innerHTML = `<p>Tot Squad’s ready-made Instagram posts (4:5), made in Canva. Make them yours in a few minutes.</p>
    <ul class="template-list">${SOCIAL_TEMPLATES.map(([t, d]) => `<li><strong>${escapeHTML(t)}</strong><span>${escapeHTML(d)}</span></li>`).join('')}</ul>
    <h3>How to use them</h3>
    <ol class="cast-howto"><li>Open the templates. Canva adds your own copy to your account.</li><li>Swap in your headshot, your name and your store location.</li><li>Replace totsquad.com/baby-concierge with your own booking link, so families book with you. Keep the Baby Concierge powered by Tot Squad logo.</li><li>Download it and post it as a feed post or a story.</li></ol>
    <p class="flow-note">Use your own photos: no babies’ faces, clients or other shoppers.</p>
    <div class="button-row">${externalLink(content.socialTemplatesUrl, 'Open the templates in Canva')}<button class="button secondary" type="button" data-action="brand">Brand &amp; voice</button></div>`;
  showModal();
}
function openGuidelines() {
  title.textContent = 'Creators Club guidelines';
  body.innerHTML = guidelinesHTML() + (LOCKED() ? `<div class="button-row"><button class="button" type="button" data-action="apply">Apply to join</button></div>` : '');
  showModal();
}
// Shown on the application and the password set-up: the full guidelines, folded, above the "I agree" box.
const guidelinesFold = () => content.clubGuidelines ? `<details class="guide-fold"><summary>Read the Creators Club guidelines</summary>${guidelinesHTML()}</details>` : '';
const CLUB_EXPECTATIONS = (content.clubGuidelines && content.clubGuidelines.expectations || []).map(([k, v]) => k);
const CLUB_ROLES = ['On-camera creator','Baby gear educator','Editor','Scriptwriter','Creative producer','Photographer','UGC creator','Other creative contributor'];
function openApply() {
  title.textContent = 'Apply to join the Creators Club';
  if (!UPLOAD_ON()) { body.innerHTML = `<p>Applications open soon. In the meantime, say hi in ${externalLink(content.discoUrl,'Social & Sharing','text-button')}.</p>`; return showModal(); }
  const radios = (name, list) => list.map((r,i) => `<label class="check"><input type="radio" name="${name}" value="${escapeHTML(r)}" id="${name}-${i}">${escapeHTML(r)}</label>`).join('');
  body.innerHTML = `<p>The Creators Club is a group of Baby Specialists building visibility, credibility and real relationships together. Beginners are welcome: it’s about consistency, not perfection, and never follower count. It takes about three minutes. A coordinator reads every application and replies by email or Instagram DM.</p>
    <form id="apply-form" novalidate>
      <div class="field-pair">
        <div><label for="ap-name">Your full name</label><input id="ap-name" type="text" autocomplete="name" maxlength="80" required></div>
        <div><label for="ap-email">Email <span class="quiet">(so we can reply)</span></label><input id="ap-email" type="email" autocomplete="email" inputmode="email" maxlength="120" placeholder="you@example.com"></div>
      </div>
      <div class="field-pair">
        <div><label for="ap-market">Home market</label><input id="ap-market" type="text" maxlength="80" placeholder="For example, North Phoenix Target stores"></div>
      </div>
      <div class="field-pair">
        <div><label for="ap-region">Hub region</label><select id="ap-region"><option value="">Choose one</option><option>East</option><option>Central</option><option>West</option></select></div>
        <div><label for="ap-ig">Instagram handle</label><input id="ap-ig" type="text" autocomplete="off" maxlength="40" placeholder="@yourhandle"></div>
      </div>
      <fieldset class="choices"><legend>Which roles interest you? Pick any.</legend>
        ${CLUB_ROLES.map((r,i) => `<label class="check"><input type="checkbox" name="ap-role" value="${escapeHTML(r)}" id="ap-role-${i}">${escapeHTML(r)}</label>`).join('')}
      </fieldset>
      <label for="ap-interests">What do you love making content about?</label>
      <input id="ap-interests" type="text" maxlength="300" placeholder="Car seats, registry tips, day in the life…">
      <label for="ap-exp">Any filming, editing, scripting or other creative experience?</label>
      <textarea id="ap-exp" maxlength="800" placeholder="None yet is a perfectly good answer."></textarea>
      <fieldset class="choices"><legend>How comfortable are you on camera?</legend>${radios('ap-camera',['Not yet, I’d rather stay behind the camera','Getting there','Love it'])}</fieldset>
      <fieldset class="choices"><legend>Can you share at least one feed post a month and one story a week?</legend>${radios('ap-capacity',['Yes','Most weeks','Not sure yet'])}</fieldset>
      <label for="ap-avail">When do you usually have time to film or post? (optional)</label>
      <input id="ap-avail" type="text" maxlength="200" placeholder="Weekday mornings, after shifts…">
      <label for="ap-why">Why would you like to join?</label>
      <textarea id="ap-why" maxlength="800" placeholder="A sentence or two is perfect." required></textarea>
      <label for="ap-example">Link to something you’ve made (optional)</label>
      <input id="ap-example" type="url" inputmode="url" maxlength="300" placeholder="https://">
      <input class="hp" id="ap-website" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <div class="flow-note"><strong>Creators Club members agree to:</strong><ul class="club-expect">${CLUB_EXPECTATIONS.map(x => `<li>${escapeHTML(x)}</li>`).join('')}<li>Give as much as you take, keep it authentic and professional, and say so when you need a break</li></ul>${guidelinesFold()}<p class="quiet">It’s voluntary and separate from your role as a specialist. Posts follow the Tot Squad brand guidelines and share families only with their consent.</p></div>
      <label class="check agree"><input type="checkbox" id="ap-agree">I’ve read the Creators Club guidelines and I’m in.</label>
      <div class="flow-note"><strong>What happens next</strong><ul><li>Applying doesn’t make you a member, and it doesn’t add you to any group.</li><li>A coordinator reviews your application and replies by email or Instagram DM.</li><li>If you’re accepted, you’ll get the creator password. Sign in here to set up your own password and claim your profile, and you’re in.</li></ul><p class="quiet">Only coordinators see your application.</p></div>
      <div class="form-actions"><button class="button" type="submit" id="ap-go">Send application</button></div>
    </form>`;
  $('#apply-form').onsubmit = async ev => {
    ev.preventDefault();
    const val = id => document.getElementById(id).value.trim(), radio = n => (document.querySelector(`input[name="${n}"]:checked`) || {}).value || '';
    const application = { name: val('ap-name'), email: val('ap-email'), market: val('ap-market'), region: val('ap-region'), instagram: val('ap-ig').replace(/^@/, ''),
      roles: [...document.querySelectorAll('input[name="ap-role"]:checked')].map(i => i.value).join(', '),
      interests: val('ap-interests'), experience: val('ap-exp'), camera: radio('ap-camera'),
      capacity: [radio('ap-capacity'), val('ap-avail')].filter(Boolean).join(' · '),
      why: val('ap-why'), example: val('ap-example'), agreed: document.getElementById('ap-agree').checked };
    if (!application.name) { status.textContent = 'Add your name first.'; return document.getElementById('ap-name').focus(); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email) && !application.instagram) { status.textContent = 'Add an email or your Instagram handle so we can reply.'; return document.getElementById('ap-email').focus(); }
    if (!application.why) { status.textContent = 'Add a sentence about why you’d like to join.'; return document.getElementById('ap-why').focus(); }
    if (!application.agreed) { status.textContent = 'Check the box to agree to the Creators Club guidelines.'; return document.getElementById('ap-agree').focus(); }
    const go = document.getElementById('ap-go'); go.disabled = true; go.textContent = 'Sending…'; status.textContent = '';
    try {
      const res = await uploadRequest({ action:'apply', application, website: val('ap-website') });
      if (!res.ok) throw new Error(res.error || '');
      if (SIMULATED()) { body.innerHTML = `<p>${simulatedNote('This application went to the test backend. Nothing reached a coordinator.')}</p>`; status.textContent = ''; return; }
      body.innerHTML = `<p><strong>Application sent!</strong> Thanks, ${escapeHTML(application.name.split(/\s+/)[0])}. A coordinator will review it and reply ${application.email ? 'by email' : 'on Instagram'}. You’re not a member until you hear back. In the meantime, ${publicUrl(content.squadChatUrl) ? `the <a href="${escapeHTML(publicUrl(content.squadChatUrl))}" target="_blank" rel="noopener noreferrer">Instagram community</a>` : 'the Instagram community'}, <a href="${has('#casting') ? '' : escapeHTML(pageUrl('index.html'))}#casting">open casting calls</a> and <a href="${has('#guides') ? '' : escapeHTML(pageUrl('index.html'))}#guides">creator resources</a> are open to every specialist.</p>`;
      status.textContent = '';
    } catch (err) { status.textContent = (err instanceof TypeError ? '' : err.message) || 'That didn’t send. Check your connection and try again.'; go.disabled = false; go.textContent = 'Send application'; }
  };
  showModal();
}

/* ---------- Live ideas + editing (apps-script/upload.gs: ?action=ideas, idea-save) ---------- */
function rerenderIdeas() {
  if (has('#idea-grid')) renderIdeas(); if (has('#production-board')) renderProduction();
  if (typeof renderDashboard === 'function' && has('#club-dash')) renderDashboard(); // club.js: My work
  if (modal.open && title.textContent === 'My work') openMyIdeas(myWorkView); // keeps the view you picked
}
async function loadIdeas() {
  if (!UPLOAD_ON() || !mentorKey() || typeof fetch !== 'function') return;
  ideasState = 'loading';
  try {
    const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=ideas&private=1&key=${encodeURIComponent(mentorKey())}`); const data = await res.json(); // creators only
    if (data.ok && Array.isArray(data.ideas) && data.ideas.length) liveIdeas = data.ideas;
    if (data.ok) { teamInvites = Array.isArray(data.invites) ? data.invites : []; invitable = Array.isArray(data.invitable) ? data.invitable : []; privateOpen = data.privateProjects === true; pitchesOpen = data.videoPitches === true; /* the server's VIDEO_PITCHES switch */ teamMax = Number(data.teamMax) || 20; }
    if (data.ok && data.counts && typeof data.counts === 'object') discCounts = data.counts; // live discussion comments per idea
    ideasState = data.ok ? 'done' : 'failed';
  } catch { ideasState = 'failed'; }
  rerenderIdeas(); openFromHash();
}
function upsertIdea(idea) {
  if (!idea || !idea.id) return;
  const list = [...allIdeas()]; const at = list.findIndex(i => i.id === idea.id);
  if (at >= 0) list[at] = idea; else list.push(idea);
  liveIdeas = list; rerenderIdeas();
}
/* Who can change an idea (the script checks again): coordinators, any idea; creators signed in with their own
   password, the ideas credited to them or that they lead (leads can't change the original concept or credit). A first-name credit ("Kristin") counts for that creator's full name. */
function canEditIdea(i) {
  if (!liveIdeas || LOCKED() || !i) return false;
  if (isCoord()) return true;
  if (isPrivateIdea(i)) return i.role === 'owner'; // collaborators talk it through in the project discussion
  const me = myName(); if (!me) return false;
  const claim = myClaim(), isMeHere = c => sameName(c, me) || (!!claim && sameName(c, claim));
  return (i.credit || []).some(isMeHere) || leadsOf(i).some(isMeHere); // leads develop the working concept and production links
}
const ideaRequest = payload => uploadRequest({ ...payload, coordKey: storageGet(COORD_CODE_KEY) || '', coordName: storageGet(UPLOAD_NAME_KEY) || '' });

/* ---------- Video pitches (Dec 2026) ----------
   An optional short video on a shared idea: the creator, a lead or a coordinator explains it out loud. It reuses the
   file picker, the resumable upload (with Retry), and Drive's player in the Watch dialog; nothing plays until tapped.
   The words are always saved first, so a video that doesn't go through never costs the written idea. The person in
   the video is the presenter ("Presented by"), kept apart from who suggested the idea. Private projects can't have
   one yet: Drive can only keep a video to signed-in members through an unlisted link (see README, Video pitches). */
const PITCH_MAX = 500 * 1024 * 1024; // 500 MB, for video pitches only (other uploads keep their own limits)
const PITCH_PRIVATE = 'Video pitches aren’t available for private projects yet, to keep your project’s work private.';
const PITCH_PENDING = 'Drive hasn’t confirmed the old video’s link is off yet. It’s tried again automatically, and coordinators can check it.';
const pitchCheck = f => !/^video\//.test(castFileType(f) || f.type || '') ? 'Choose a video file.' : f.size > PITCH_MAX ? 'Video pitches can be up to 500 MB. A 30 to 90 second phone video is usually well under that.' : '';
const hasPitch = i => !!i && !isPrivateIdea(i) && !!i.videoPitch && DRIVE_ID.test(String(i.videoPitch.file || ''));
const canManagePitch = i => !!i && !isPrivateIdea(i) && canEditIdea(i); // its credited creator, its lead(s) and coordinators: the server checks again
function pitchLine(i) {
  if (hasPitch(i)) {
    const p = i.videoPitch;
    return `<p class="vp-line"><button type="button" class="button secondary vp-watch" data-watch="${escapeHTML(p.file)}" data-watch-title="${escapeHTML('Video pitch: ' + i.title)}" data-watch-idea="${escapeHTML(i.id)}"><span aria-hidden="true">▶</span> Watch the pitch</button><span class="vp-meta">${escapeHTML([p.length, p.by ? 'Presented by ' + p.by : ''].filter(Boolean).join(' · '))}</span></p>`;
  }
  return pitchesOpen && canManagePitch(i) ? `<p class="vp-line"><button type="button" class="text-button" data-action="idea-edit" data-id="${escapeHTML(i.id)}">Add a video pitch</button><span class="vp-meta">Optional: tell the Squad about it out loud.</span></p>` : '';
}
const pitchFacts = p => escapeHTML([p.length, p.by ? 'presented by ' + p.by : '', p.added ? 'added ' + shortDate(String(p.added).slice(0, 10)) : ''].filter(Boolean).join(' · '));
const pitchCurrentHTML = p => `<div class="vp-current" id="vp-current"><p><strong>▶ Video pitch</strong> <span class="quiet">${pitchFacts(p)}</span></p>
          <p class="button-row"><button class="button secondary" type="button" data-vp-replace>Replace</button><button class="text-button" type="button" data-vp-remove>Remove</button></p></div>`;
function pitchBlockHTML(i, hidden) {
  const p = hasPitch(i) ? i.videoPitch : null, c = content.videoPitch || {};
  return `<fieldset class="vp-block" id="ie-vp"${hidden ? ' hidden' : ''}>
        <legend>${p ? 'Video pitch' : escapeHTML(c.heading || 'Add a video pitch')} <span class="quiet">(optional)</span></legend>
        <p class="vp-intro">${escapeHTML(c.intro || '')}</p>
        <p class="vp-notice">${escapeHTML(c.notice || '')}</p>
        ${p ? pitchCurrentHTML(p) : ''}${pitchDropHTML(!!p, !!p)}
        <p class="quiet field-help">${escapeHTML(c.tip || '')}</p>
      </fieldset>`;
}
// A casting call's block: its own pitch (Replace, Remove); or, from an idea with a pitch, the three choices. Reusing
// needs the consent of the person in the video, so it's offered only to them (the server checks again).
const callHasPitch = c => !!c && !!c.videoPitch && DRIVE_ID.test(String(c.videoPitch.file || ''));
function callPitchBlockHTML(c, idea) {
  const p = callHasPitch(c) ? c.videoPitch : null, ip = !p && idea && hasPitch(idea) ? idea.videoPitch : null, copy = content.videoPitch || {};
  const choice = ip && ip.mine ? `<div class="vp-choices" role="radiogroup" aria-label="Video pitch">${[['reuse', `Use the video pitch from “${idea.title}”`, [ip.length, 'presented by you'].filter(Boolean).join(' · ')], ['upload', 'Upload a new video pitch', 'Just for this casting call.'], ['none', 'Continue without a video pitch', '']]
      .map(([v, l, h], k) => `<label class="check"><input type="radio" name="vp-use" value="${v}"${k === 0 ? ' checked' : ''}><span><strong>${escapeHTML(l)}</strong>${h ? escapeHTML(h) : ''}</span></label>`).join('')}</div>`
    : ip ? `<p class="quiet">“${escapeHTML(idea.title)}” has a video pitch presented by ${escapeHTML(ip.by ? personLabel(ip.by) : 'someone else')}. Only they can use it for a casting call, so you can upload your own, or continue without one.</p>` : '';
  return `<fieldset class="vp-block" id="cf-vp">
        <legend>${p ? 'Video pitch' : escapeHTML(copy.heading || 'Add a video pitch')} <span class="quiet">(optional)</span></legend>
        <p class="vp-intro">${escapeHTML(copy.callIntro || copy.intro || '')}</p>
        <p class="vp-notice">${escapeHTML(copy.notice || '')}</p>
        ${p ? pitchCurrentHTML(p) : choice}${pitchDropHTML(!!p, !!p || !!(ip && ip.mine))}
        <p class="quiet field-help">${escapeHTML(copy.tip || '')}</p>
      </fieldset>`;
}
function pitchDropHTML(replacing, hidden) {
  return `<div id="vp-pick"${hidden ? ' hidden' : ''}>
          <div class="drop" id="vp-drop"><label for="vp-file">${replacing ? 'Choose the new video' : 'Choose a video'}</label>
          <input id="vp-file" type="file" accept="video/*">
          <span class="drop-title" aria-hidden="true">Drag and drop a video here, or browse your device.</span>
          <span class="drop-or" id="vp-drop-help">One video, up to 500 MB. It uploads when you save.</span>
          <span class="drop-touch" aria-hidden="true">Choose one video from your device. It uploads when you save.</span>
          <span class="button secondary drop-browse" aria-hidden="true">Browse files</span></div>
          <ul class="upload-list" id="vp-list" aria-live="polite"></ul>
        </div>`;
}
function wirePitchBlock(i, kind = 'idea') {
  if (!has(kind === 'call' ? '#cf-vp' : '#ie-vp')) return;
  wirePicker('vp', { input: '#vp-file', drop: '#vp-drop', list: 'vp-list', row: 'vp', go: 'vp-go', idle: '', check: pitchCheck, single: true, noDone: true });
  const box = kind === 'call' ? '#cf-vp' : '#ie-vp', rp = $(box + ' [data-vp-replace]'), rm = $(box + ' [data-vp-remove]');
  if (rp) rp.onclick = () => { $('#vp-pick').hidden = false; $('#vp-file').focus(); };
  if (rm) rm.onclick = () => { // a light confirm, in place: nothing else on the form changes
    const cur = $('#vp-current');
    cur.innerHTML = `<p><strong>Remove this video pitch?</strong> It stops playing here. If another idea or casting call uses the same video, it keeps playing there. The video stays in the Squad’s Drive.</p><p class="button-row"><button class="button danger" type="button" data-vp-remove-go>Remove video pitch</button><button class="text-button" type="button" data-vp-keep>Keep it</button></p>`;
    cur.querySelector('[data-vp-keep]').onclick = () => kind === 'call' ? openCallForm(i.id) : openIdeaEdit(i.id);
    cur.querySelector('[data-vp-remove-go]').onclick = async e => {
      e.target.disabled = true;
      let res; try { res = await ideaRequest({ action: 'video-pitch-remove', kind, id: i.id }); } catch { res = { ok: false, error: 'Check your connection and try again.' }; }
      if (!res || !res.ok) { e.target.disabled = false; status.textContent = (res && res.error) || 'That didn’t work. Try again.'; return; }
      if (kind === 'call') upsertCall(res.call); else upsertIdea(res.idea); cur.hidden = true; $('#vp-pick').hidden = false;
      status.textContent = 'Video pitch removed. It no longer plays here, and the video stays in the Squad’s Drive.';
    };
  };
}
// Upload the picked video for an idea, then link it. Returns { idea } or { failed: why }. Uses the same upload
// session, progress, resume and Retry as every other upload; a finished upload is never sent twice.
async function sendVideoPitch(kind, id) {
  const pk = pickOf('vp'); pk.target = id; pk.kind = kind;
  takeInput('vp', '#vp-file', pitchCheck);
  const x = pk.items.find(y => y.state !== 'invalid'); if (!x) return { failed: (pk.items[0] && pk.items[0].note) || 'Choose a video first.' };
  if (x.state !== 'uploaded') {
    await sendPicks('vp', f => ({ action: 'video-pitch-start', kind, id, fileName: f.name, type: castFileType(f) || f.type, size: f.size, origin: location.origin, coordKey: storageGet(COORD_CODE_KEY) || '', coordName: storageGet(UPLOAD_NAME_KEY) || '' }), f => castFileType(f) || f.type);
    if (x.state !== 'uploaded') return { failed: x.note || 'The video didn’t upload.' };
  }
  let res; try { res = await ideaRequest({ action: 'video-pitch-attach', token: x.token || '', fileId: x.fileId || '' }); } catch { res = null; }
  if (!res || !res.ok) {
    const why = (res && res.error) || 'It uploaded, but isn’t linked yet. Check your connection and try again.';
    if (/expired/.test(why)) { x.state = 'failed'; x.url = ''; x.note = why; } // start a new upload next time
    return { failed: why };
  }
  pk.items = []; pk.target = ''; return { ok: true, idea: res.idea, call: res.call, pending: res.linkPending === true };
}
async function retryVideoPitch() {
  const pk = pickOf('vp'), id = pk.target, kind = pk.kind || 'idea'; if (!id || id === 'new' || pk.busy) return;
  const sent = await sendVideoPitch(kind, id);
  if (sent.ok && kind === 'call') { upsertCall(sent.call); openCallForm(id); status.textContent = 'Video pitch added.'; return; }
  if (sent.ok) { upsertIdea(sent.idea); openIdea(id); status.textContent = 'Video pitch added.'; return; }
  renderPicks('vp'); status.textContent = `The video pitch didn’t go through: ${sent.failed}`;
}
function openIdeaEdit(id, opts = {}) {
  const base = opts.base ? ideas().find(x => x.id === opts.base) : null; // "Work on this privately": a new private project linked to a shared idea
  if (opts.base && (!base || !isAccount() || !privateOpen)) return;
  const fresh = !id, i = fresh ? (base ? { credit: [], stage: 'idea', title: base.title, series: base.series } : { credit: [], stage: 'idea' }) : findIdea(id);
  if (!i || (fresh ? !(isCoord() || isAccount()) : !canEditIdea(i))) return; // any signed-in creator can add an idea; editing stays with its credits and coordinators
  const priv = !fresh && isPrivateIdea(i), canPrivate = fresh && !base && isAccount() && privateOpen; // private projects belong to an account, so a coordinator code alone can't start one
  const draftKey = fresh ? (base ? 'base:' + base.id : 'new') : '', draft = draftKey && ideaDrafts[draftKey];
  if (draft) Object.assign(i, draft.fields);
  const rid = (draft && draft.rid) || reqId(); // one ID for this project however many times Save is pressed
  const lines = arr => escapeHTML((Array.isArray(arr) ? arr : []).join('\n'));
  const savedName = storageGet(UPLOAD_NAME_KEY) || '', names = squadNames(), coordHere = isCoord(), askName = !isAccount();
  const vis0 = (draft && draft.vis) || opts.vis || 'shared';
  const pitchOffer = pitchesOpen && !base && !priv && (fresh ? (isAccount() || coordHere) : canManagePitch(i)); // Dec 2026: an optional video pitch on a shared idea (when switched on)
  const vpk = pickOf('vp'); if (!vpk.busy && (vpk.kind !== 'idea' || vpk.target !== (i.id || 'new'))) { vpk.items = []; vpk.target = i.id || 'new'; vpk.kind = 'idea'; } // a pitch picked for another idea doesn't follow you here
  title.textContent = base ? 'Work on this privately' : fresh ? 'Add an idea' : priv ? 'Edit private project' : 'Edit idea';
  body.innerHTML = `<form id="idea-edit-form" novalidate>
      ${draft ? `<p class="draft-note" role="status">Your unsaved draft is back. It’s only in this browser tab and isn’t saved to the Creators Club yet. <button class="text-button" type="button" data-ie-forget>Start over</button></p>` : ''}
      ${base ? `<div class="linked-note"><p><strong>This starts a new private project</strong> linked to “${escapeHTML(base.title)}”. The Idea Bank idea stays exactly as it is, still credited to ${escapeHTML(credits(base.credit).join(' & ') || 'the Squad')}, with its own discussion and leads.</p><p class="quiet">Only you, the people who accept your invitation and authorized Creators Club coordinators can see your project.</p></div>`
        : canPrivate ? `<fieldset class="vis-choice"><legend>Who can see it?</legend>
        ${[['shared', 'Share with the Idea Bank', 'Everyone in the Creators Club sees it and can build on it.'], ['private', 'Keep it private', 'Only you and authorized Creators Club coordinators can see it. Invite people whenever you’re ready.'], ['invite', 'Keep it private and invite people', 'Next, you choose who to invite. Nothing is sent until you press Send invitations.']]
          .map(([v, l, h]) => `<label class="vis-opt"><input type="radio" name="ie-vis" value="${v}"${v === vis0 ? ' checked' : ''}><span><strong>${l}</strong><small>${h}</small></span></label>`).join('')}</fieldset>`
        : `<p class="quiet">${fresh ? 'It goes straight into the Idea Bank for everyone to see and build on.' : priv ? 'Changes save for your team right away. ' + PRIVATE_NOTE : 'Changes save to the Creators Club ideas sheet and show for everyone right away.'}</p>`}
      ${askName ? `<label for="ie-name">Who’s editing?</label>
      <select id="ie-name" required><option value="">Choose your name</option>${names.map(n => `<option${n === savedName ? ' selected' : ''}>${escapeHTML(n)}</option>`).join('')}</select>` : ''}
      <label for="ie-title">Title</label>
      <input id="ie-title" type="text" maxlength="120" value="${escapeHTML(i.title || '')}" required>
      ${coordHere ? `<label for="ie-credit">Credited to <span class="quiet">(names, separated by commas)</span></label>
      <input id="ie-credit" type="text" maxlength="300" value="${escapeHTML((i.credit || []).join(', '))}" placeholder="Kristin, Lora">` : ''}
      <div class="field-pair">
        <div><label for="ie-series">Series</label><select id="ie-series">${SERIES.map(s => `<option value="${escapeHTML(s.id)}"${s.id === i.series ? ' selected' : ''}>${escapeHTML(s.label)}</option>`).join('')}</select></div>
        ${coordHere || !fresh ? `<div><label for="ie-stage">Stage</label><select id="ie-stage">${Object.entries(STAGES).map(([k,v]) => `<option value="${k}"${k === stageKey(i.stage) ? ' selected' : ''}>${v}</option>`).join('')}</select></div>` : ''}
      </div>
      <div id="ie-lead-row"${priv || base ? ' hidden' : ''}><label for="ie-lead">Lead</label>
      <select id="ie-lead"><option value="">No lead yet</option>${[...new Set([...names, i.lead].filter(Boolean))].map(n => `<option${n === i.lead ? ' selected' : ''}>${escapeHTML(n)}</option>`).join('')}</select></div>
      <label for="ie-summary">Original concept${fresh || canEditOriginal(i) ? '' : ' <span class="quiet">(stays as its creator wrote it)</span>'}</label>
      <textarea id="ie-summary" maxlength="1500"${fresh || canEditOriginal(i) ? '' : ' readonly aria-readonly="true"'}>${escapeHTML(i.summary || '')}</textarea>
      <label for="ie-concept">Working concept <span class="quiet">(the hook and direction as it evolves)</span></label>
      <textarea id="ie-concept" maxlength="1500">${escapeHTML(i.concept || '')}</textarea>
      <label for="ie-how">How it works <span class="quiet">(one step per line)</span></label>
      <textarea id="ie-how" maxlength="4000">${lines(i.howItWorks)}</textarea>
      <label for="ie-guidance">Before you film <span class="quiet">(one per line)</span></label>
      <textarea id="ie-guidance" maxlength="4000">${lines(i.guidance)}</textarea>
      <label for="ie-notes">Notes <span class="quiet">(one per line)</span></label>
      <textarea id="ie-notes" maxlength="4000">${lines(i.notes)}</textarea>
      <label for="ie-questions">Question bank <span class="quiet">(one per line)</span></label>
      <textarea id="ie-questions" maxlength="4000">${lines(i.questions)}</textarea>
      ${fresh ? '' : `<label for="ie-disc">Production discussion link <span class="quiet">(optional)</span></label>
      <input id="ie-disc" type="url" inputmode="url" maxlength="500" value="${escapeHTML(i.discussionUrl || '')}" placeholder="https://tot-squad-hub.disco.co/channel/…" aria-describedby="ie-disc-help">
      <p class="quiet field-help" id="ie-disc-help">When this idea moves into production, start a thread in the private Creator Circle, open its message menu, choose Copy link and paste it here.</p>
      <label for="ie-reel">Published Reel link <span class="quiet">(optional)</span></label>
      <input id="ie-reel" type="url" inputmode="url" maxlength="500" value="${escapeHTML(i.reelUrl || '')}" placeholder="https://www.instagram.com/reel/…">
      ${priv ? '<p class="quiet field-help">These links open in Disco and Instagram, which have their own sharing settings. Keeping this project private here doesn’t change who can see them there.</p>' : ''}`}
      ${pitchOffer ? pitchBlockHTML(i, canPrivate && vis0 !== 'shared') : ''}${canPrivate ? `<p class="quiet field-help" id="ie-vp-off"${vis0 === 'shared' ? ' hidden' : ''}>${escapeHTML(PITCH_PRIVATE)}</p>` : ''}
      <div class="form-actions"><button class="button" type="submit" id="ie-save">${base ? 'Start private project' : fresh ? (vis0 === 'shared' ? 'Add idea' : vis0 === 'invite' ? 'Start and choose who to invite' : 'Start private project') : 'Save changes'}</button>${fresh ? '' : `<button class="button secondary" type="button" data-action="idea" data-id="${escapeHTML(i.id)}">Cancel</button>${canDeleteIdea(i) ? `<button class="text-button danger" type="button" data-action="idea-delete" data-id="${escapeHTML(i.id)}">Delete idea</button>` : ''}`}</div>
    </form>`;
  const form = $('#idea-edit-form'), q = sel => form.querySelector ? form.querySelector(sel) : null, on = (ev, fn) => form.addEventListener && form.addEventListener(ev, fn);
  const vis = () => base ? 'private' : canPrivate ? ((q('[name="ie-vis"]:checked') || {}).value || vis0) : '';
  const fieldIds = { title: 'ie-title', series: 'ie-series', summary: 'ie-summary', concept: 'ie-concept', howItWorks: 'ie-how', guidance: 'ie-guidance', notes: 'ie-notes', questions: 'ie-questions' };
  const keepDraft = () => { if (!draftKey) return; const f = {}; Object.entries(fieldIds).forEach(([k, id]) => { const el = $('#' + id); if (el) f[k] = /how|guid|notes|quest/.test(id) ? el.value.split('\n') : el.value; }); ideaDrafts[draftKey] = { fields: f, vis: vis(), rid }; };
  if (draftKey) on('input', keepDraft); // in memory for this tab only: never written to the device, gone on sign-out or reload
  if (canPrivate) on('change', e => { if (e.target.name !== 'ie-vis') return; const v = vis();
    $('#ie-save').textContent = v === 'shared' ? 'Add idea' : v === 'invite' ? 'Start and choose who to invite' : 'Start private project';
    $('#ie-lead-row').hidden = v !== 'shared'; const vb = has('#ie-vp') && $('#ie-vp'), vo = has('#ie-vp-off') && $('#ie-vp-off'); if (vb) vb.hidden = v !== 'shared'; if (vo) vo.hidden = v === 'shared'; keepDraft(); });
  if (canPrivate) $('#ie-lead-row').hidden = vis0 !== 'shared';
  const forget = q('[data-ie-forget]'); if (forget) forget.onclick = () => { delete ideaDrafts[draftKey]; openIdeaEdit(id, { base: opts.base }); };
  if (pitchOffer) wirePitchBlock(i, 'idea');
  form.onsubmit = async ev => {
    ev.preventDefault();
    const val = id => document.getElementById(id).value;
    const name = askName ? val('ie-name') : myName(); if (!name) { status.textContent = 'Choose your name first.'; return document.getElementById('ie-name').focus(); }
    const idea = { id: i.id || '', title: val('ie-title').trim(), series: val('ie-series'), stage: document.getElementById('ie-stage') ? val('ie-stage') : 'idea', lead: val('ie-lead'), summary: val('ie-summary').trim(), concept: val('ie-concept').trim(),
      howItWorks: val('ie-how'), guidance: val('ie-guidance'), notes: val('ie-notes'), questions: val('ie-questions') };
    if (!fresh && !canEditOriginal(i)) delete idea.summary;
    if (!fresh) {
      idea.discussionUrl = val('ie-disc').trim(); idea.reelUrl = val('ie-reel').trim();
      if (idea.discussionUrl && !HUB_LINK.test(idea.discussionUrl)) { status.textContent = 'Use a Tot Squad Disco link for the production discussion: in the Creator Circle, open the thread’s message menu, choose Copy link and paste it here.'; return document.getElementById('ie-disc').focus(); }
      if (idea.reelUrl && !REEL_LINK.test(idea.reelUrl)) { status.textContent = 'Use the Reel’s Instagram link, like https://www.instagram.com/reel/…'; return document.getElementById('ie-reel').focus(); }
    }
    if (coordHere && !priv) idea.credit = val('ie-credit').split(',').map(x => x.trim()).filter(Boolean);
    const startPrivate = fresh && vis() !== '' && vis() !== 'shared';
    if (startPrivate) { idea.visibility = 'private'; idea.requestId = rid; delete idea.lead; delete idea.credit; if (base) idea.basedOn = base.id; }
    if (priv) delete idea.lead;
    if (!idea.title) { status.textContent = startPrivate || priv ? 'Give your project a title.' : 'Give the idea a title.'; return document.getElementById('ie-title').focus(); }
    const go = document.getElementById('ie-save'), label = go.textContent; go.disabled = true; go.textContent = 'Saving…'; status.textContent = '';
    if (pitchOffer) takeInput('vp', '#vp-file', pitchCheck);
    const vpBox = has('#ie-vp') ? $('#ie-vp') : null, vp = pickOf('vp'), wantPitch = pitchOffer && !startPrivate && !!vpBox && !vpBox.hidden && vp.items.some(x => x.state !== 'invalid');
    const badPitch = pitchOffer && !wantPitch && vp.items.find(x => x.state === 'invalid');
    try {
      const res = await ideaRequest({ action:'idea-save', name, idea });
      if (!res.ok) throw new Error(res.error || '');
      if (askName) storageSet(UPLOAD_NAME_KEY, name);
      if (draftKey) delete ideaDrafts[draftKey];
      upsertIdea(res.idea);
      if (wantPitch) { // the words are saved; now the video. If it doesn't go through, nothing written is lost.
        go.textContent = 'Uploading video…'; const sent = await sendVideoPitch('idea', res.idea.id);
        if (sent.ok) { upsertIdea(sent.idea); openIdea(res.idea.id); status.textContent = (fresh ? 'Added to the Idea Bank, with your video pitch.' : 'Saved, with your video pitch.') + (sent.pending ? ' ' + PITCH_PENDING : ''); return; }
        openIdeaEdit(res.idea.id); status.textContent = `Your idea is saved. The video pitch didn’t go through: ${sent.failed} Save changes to try again.`; return;
      }
      if (startPrivate && (vis() === 'invite' || opts.invite)) { openTeamInvite(res.idea.id); status.textContent = 'Private project started. Now choose who to invite.'; return; }
      openIdea(res.idea.id); status.textContent = (startPrivate ? 'Private project started. Only you can see it until you invite people.' : fresh ? 'Added to the Idea Bank.' : 'Saved.') + (badPitch ? ` The video pitch wasn’t added: ${badPitch.note}` : '');
    } catch (err) { status.textContent = err.message || 'That didn’t save. Check your connection and try again.'; go.disabled = false; go.textContent = label; }
  };
  showModal();
}
function openIdeaDelete(id) {
  const i = findIdea(id); if (!i || !canDeleteIdea(i)) return;
  const priv = isPrivateIdea(i);
  title.textContent = priv ? 'Delete this private project?' : 'Delete this idea?';
  body.innerHTML = `<p><strong>${escapeHTML(i.title)}</strong> ${priv ? 'is deleted for the whole team, along with its details and its discussion' : 'comes out of the Idea Bank for everyone, along with its details and its discussion'}. Coordinators can restore it from the ideas sheet’s version history if needed.</p>
    <div class="form-actions"><button class="button danger" type="button" id="idel-go">${priv ? 'Delete project' : 'Delete idea'}</button><button class="button secondary" type="button" data-action="idea" data-id="${escapeHTML(i.id)}">Keep it</button></div>`;
  $('#idel-go').onclick = async () => {
    const go = $('#idel-go'); go.disabled = true; go.textContent = 'Deleting…'; status.textContent = '';
    try {
      const res = await ideaRequest({ action:'idea-delete', id: i.id });
      if (!res.ok) throw new Error(res.error || '');
      liveIdeas = allIdeas().filter(x => x.id !== i.id); rerenderIdeas(); modal.close(); toast(`Deleted “${i.title}”.`);
    } catch (err) { status.textContent = err.message || 'That didn’t delete. Check your connection and try again.'; go.disabled = false; go.textContent = 'Delete idea'; }
  };
  showModal();
}

/* ---------- Private projects: the project view, team, invitations (Dec 5, 2026) ----------
   Reuses the idea dialog, the creative discussion and the ideas endpoint. The server is the gate (upload.gs canSee):
   everything here only shows what it was sent. Unsaved text in the Add-an-idea form stays in memory for this tab,
   never on the device, so a shared computer keeps no private work after sign-out or reload. */
const ideaDrafts = {};
const ROLE_LABEL = { owner: 'You lead', collaborator: 'You collaborate', coordinator: 'Coordinator view' };
/* What to do next on your own work (moved here from club.js on Dec 8, 2026, so the idea dialog can use it on every page).
   My work and the Production panel say the same thing. */
const NEXT_STEP = { idea: 'Develop the working concept, then post a casting call.', casting: 'Collect what people send to the casting call.', filming: 'Film your part and send it with the casting call.', editing: 'The Reel is being edited. Follow along in the production thread.' };
// Private projects: they start in the writers' room, so "Next" is about developing it together, not casting.
const PRIVATE_NEXT = { idea: 'Develop the concept together in the team discussion.', casting: 'Line up who films what in the team discussion.', filming: 'Film your part and share progress in the team discussion.', editing: 'The Reel is being edited. Follow along in the team discussion.' };

const PRIVATE_NOTE = 'Private collaboration: This project is visible only to you, your accepted collaborators and authorized Creators Club coordinators.';
// Everything loaded for one account goes when another signs in or anyone signs out (the server decides access; this keeps the screen honest).
function clearPrivateState() {
  liveIdeas = null; teamInvites = []; invitable = []; privateOpen = false; pitchesOpen = false;
  Object.keys(ideaDrafts).forEach(k => delete ideaDrafts[k]); Object.keys(disc).forEach(k => delete disc[k]);
}
function privateStart(i) {
  if (!privateOpen || !isAccount() || !liveIdeas || LOCKED()) return '';
  const lead = canEditIdea(i) || iLead(i), mine = myProjects().filter(p => p.basedOn === i.id && p.role === 'owner');
  return `<section class="private-start" aria-labelledby="ps-title"><h3 id="ps-title"><span aria-hidden="true">🔒</span> ${lead ? 'Develop it with a small team' : 'Work on this privately'}</h3>
    <p class="quiet">${lead ? 'Start a private project linked to this idea and invite the people you want to work with.' : 'Start your own private project linked to this idea.'} This creates a new project; this idea, its credit and its discussion stay in the Idea Bank as they are.</p>
    ${mine.length ? `<p class="quiet">Your private ${mine.length > 1 ? 'projects' : 'project'}: ${mine.map(p => `<button class="text-button" type="button" data-action="idea" data-id="${escapeHTML(p.id)}">${escapeHTML(p.title)}</button>`).join(', ')}</p>` : ''}
    <div class="button-row"><button class="button secondary" type="button" data-action="idea-private" data-base="${escapeHTML(i.id)}"${lead ? ' data-invite="1"' : ''}>${lead ? 'Invite collaborators' : 'Work on this privately'}</button></div></section>`;
}
function teamSection(i) {
  const t = i.team || {}, owner = i.role === 'owner', mgr = owner || i.role === 'coordinator', you = n => isMe(n) ? ' <span class="quiet">(you)</span>' : '';
  const row = (name, what, act) => `<li><span><strong>${escapeHTML(personLabel(name))}</strong>${you(name)}</span><span class="team-what">${what}</span>${act || ''}</li>`;
  const btn = (op, x, label) => `<button class="text-button" type="button" data-team-op="${op}" data-id="${escapeHTML(i.id)}" data-target="${escapeHTML(x.id)}" data-name="${escapeHTML(x.name || (x.to || {}).name || '')}">${label}</button>`;
  const rows = [t.owner ? row(t.owner.name, 'Owner') : '',
    ...(t.members || []).map(m => row(m.name, 'Collaborator', owner ? btn('remove', m, 'Remove') : '')),
    ...(mgr ? (t.invites || []).map(x => row(x.to.name, `Invited${dateValid(String(x.sent).slice(0, 10)) ? ' ' + shortDate(String(x.sent).slice(0, 10)) : ''}, waiting`, owner ? btn('withdraw', x, 'Withdraw') : '')) : [])];
  return `<section class="team" aria-labelledby="team-title"><h3 id="team-title"><span aria-hidden="true">👥</span> Team</h3>
    <ul class="team-list">${rows.join('')}</ul>
    ${!(t.members || []).length && !(t.invites || []).length && owner && privateOpen ? '<p class="quiet">Just you so far. Invite people when you’re ready; nothing is shared until they accept.</p>' : ''}
    ${owner ? `<p class="quiet">${escapeHTML(placesLine(i))}</p>` : ''}
    <div class="button-row">${owner && privateOpen && placesFree(i) ? `<button class="button secondary" type="button" data-action="team-invite" data-id="${escapeHTML(i.id)}">Invite collaborators</button>` : ''}${i.role === 'collaborator' ? `<button class="text-button" type="button" data-team-op="leave" data-id="${escapeHTML(i.id)}">Leave project</button>` : ''}</div>
    <p class="quiet field-help">Authorized Creators Club coordinators can see private projects for oversight, moderation and troubleshooting. They aren’t on the team unless they’re invited like anyone else.</p></section>`;
}
function openProject(i) {
  const s = seriesById(i.series), stage = stageKey(i.stage), o = i.origin, base = i.basedOn ? ideas().find(x => x.id === i.basedOn) : null;
  const keep = body.querySelector && body.querySelector(`[data-disc-idea="${cssEsc(i.id)}"]`) ? modal.scrollTop : null;
  title.textContent = i.title;
  body.innerHTML = `<div class="detail project tint-${tintFor(i)}" data-disc-idea="${escapeHTML(i.id)}">
    <div class="detail-meta"><span class="chip private">Private</span>${s ? `<span class="chip series">${escapeHTML(s.label)}</span>` : ''}<span class="stage stage-${stage}">${STAGES[stage]}</span>${ROLE_LABEL[i.role] ? `<span class="chip lead">${ROLE_LABEL[i.role]}</span>` : ''}</div>
    <p class="private-note">${PRIVATE_NOTE}</p>
    <section class="production" aria-labelledby="prod-title"><h3 id="prod-title"><span aria-hidden="true">🎬</span> Production</h3>
      <ol class="prod-track" aria-label="Production stages">${STAGE_ORDER.map(k => `<li${k === stage ? ' aria-current="step"' : ''}>${STAGES[k]}</li>`).join('')}</ol>
      ${['owner', 'collaborator'].includes(i.role) && PRIVATE_NEXT[stage] ? `<p class="prod-next"><span>Next:</span> ${escapeHTML(PRIVATE_NEXT[stage])}</p>` : ''}
      ${productionUrl(i) ? `<p>${externalLink(productionUrl(i), isThreadLink(productionUrl(i)) ? 'Open the production thread' : 'Open the Creator Circle', 'text-button')}</p>` : ''}</section>
    ${o ? `<p class="quiet">Builds on ${base ? `<button class="text-button" type="button" data-action="idea" data-id="${escapeHTML(base.id)}">“${escapeHTML(base.title)}”</button>` : `“${escapeHTML(o.title)}”`} from the Idea Bank${credits(o.credit).length ? `, an idea by ${escapeHTML(credits(o.credit).join(' & '))}` : ''}.</p>` : ''}
    <section class="concept-base" aria-labelledby="orig-title"><h3 id="orig-title" class="concept-label"><span aria-hidden="true">💡</span> Concept${byline(i) ? ` · ${escapeHTML(byline(i))}` : ''}</h3>
      <p class="lede">${escapeHTML(i.summary || (i.role === 'owner' ? 'Add the concept with Edit project.' : 'Details to come.'))}</p></section>
    ${workingConcept(i).replace(/with Edit idea as the idea comes together/, 'with Edit project as it comes together').replace(/The lead adds/, 'The owner adds')}
    ${teamSection(i)}
    <section class="discussion" id="idea-discussion" aria-labelledby="disc-title" tabindex="-1">
      <h3 id="disc-title"><span aria-hidden="true">💬</span> Team discussion <span class="quiet" id="disc-count"></span></h3>
      <div id="disc-area"></div>
    </section>
    <div class="button-row">${canEditIdea(i) ? `<button class="button secondary" type="button" data-action="idea-edit" data-id="${escapeHTML(i.id)}">Edit project</button>` : ''}${canDeleteIdea(i) ? `<button class="text-button danger" type="button" data-action="idea-delete" data-id="${escapeHTML(i.id)}">Delete project</button>` : ''}</div>
  </div>`;
  renderDiscussion(i.id);
  showModal();
  if (keep !== null) modal.scrollTop = keep;
  const d = disc[i.id]; if (!d || d.state === 'idle' || d.state === 'failed') loadDiscussion(i.id);
}
// 20 people in all, the owner included; a waiting invitation holds a place until it's answered or withdrawn (the server checks).
const placesFree = i => { const t = i.team || {}; return Math.max(0, teamMax - 1 - (t.members || []).length - (t.invites || []).length); };
const placesLine = i => { const n = placesFree(i); return n ? `${n} of ${teamMax} places left, counting you and anyone with an invitation waiting.` : `This project is full: ${teamMax} people, counting you and anyone with an invitation waiting. Withdraw a waiting invitation or remove someone to free a place.`; };
function openTeamInvite(id) {
  const i = findIdea(id); if (!i || i.role !== 'owner' || !privateOpen) return;
  const t = i.team || {}, taken = [t.owner, ...(t.members || []), ...(t.invites || []).map(x => x.to)].filter(Boolean).map(x => x.id);
  const people = invitable.filter(m => !taken.includes(m.id)).sort((a, b) => a.name.localeCompare(b.name)), rid = reqId(); // members with an account, by account ID
  title.textContent = 'Invite collaborators';
  body.innerHTML = `<form id="ti-form" novalidate>
      <p>Invite Creators Club members to <strong>${escapeHTML(i.title)}</strong>. They’ll see your invitation on their dashboard and can accept or decline. Nothing is emailed or posted anywhere.</p>
      <p class="quiet">${escapeHTML(placesLine(i))}</p>
      <fieldset class="ti-people"><legend>Who to invite <span class="quiet">(up to ${Math.min(8, placesFree(i))} at a time)</span></legend>
      ${people.length ? `<div class="ti-list">${people.map(m => `<label class="check"><input type="checkbox" name="ti-to" value="${escapeHTML(m.id)}" data-name="${escapeHTML(m.name)}"> ${escapeHTML(m.name)}</label>`).join('')}</div>` : `<p class="quiet">${invitable.length ? 'Everyone with an account is already on the team or invited.' : 'Nobody else has set up their Creators Club account yet.'}</p>`}</fieldset>
      <p class="quiet field-help">Only members who’ve set up their own Creators Club account are listed.</p>
      <label for="ti-note">Note <span class="quiet">(optional; only the people you invite see it)</span></label>
      <textarea id="ti-note" maxlength="300" rows="3" placeholder="Want to film this with me?"></textarea>
      <div class="form-actions"><button class="button" type="submit" id="ti-go"${people.length ? '' : ' disabled'}>Send invitations</button><button class="button secondary" type="button" data-action="idea" data-id="${escapeHTML(i.id)}">Not now</button></div>
    </form>`;
  $('#ti-form').onsubmit = async ev => {
    ev.preventDefault();
    const to = [...body.querySelectorAll('[name="ti-to"]:checked')].map(x => x.value);
    if (!to.length) { status.textContent = 'Choose at least one person to invite.'; return; }
    if (to.length > 8) { status.textContent = 'Invite up to 8 people at a time.'; return; }
    if (to.length > placesFree(i)) { status.textContent = placesFree(i) ? `There’s room for ${placesFree(i)} more. Choose up to ${placesFree(i)}, or withdraw a waiting invitation to free a place.` : placesLine(i); return; }
    const go = $('#ti-go'); go.disabled = true; go.textContent = 'Sending…'; status.textContent = '';
    try {
      const res = await uploadRequest({ action: 'team-invite', id: i.id, to, note: $('#ti-note').value.trim(), requestId: rid });
      if (!res.ok) throw new Error(res.error || '');
      if (res.idea) upsertIdea(res.idea); openIdea(i.id);
      status.textContent = res.duplicate ? 'Those invitations were already sent.' : `Invited ${(res.invited || []).join(', ')}. They’ll see it on their dashboard.`;
    } catch (err) { status.textContent = err.message || 'The invitations didn’t send. Check your connection and try again.'; go.disabled = false; go.textContent = 'Send invitations'; }
  };
  showModal();
}
function openInvite(invId) {
  const v = teamInvites.find(x => x.id === invId); if (!v) return;
  const s = seriesById(v.series);
  title.textContent = 'Collaboration invitation';
  body.innerHTML = `<div class="invite-review">
    <p><strong>${escapeHTML(v.from || v.owner)}</strong> invited you to collaborate on a private project.</p>
    <h3>${escapeHTML(v.title)}</h3>
    <div class="detail-meta"><span class="chip private">Private</span>${s ? `<span class="chip series">${escapeHTML(s.label)}</span>` : ''}<span class="stage stage-${stageKey(v.stage)}">${STAGES[stageKey(v.stage)]}</span></div>
    ${v.pitch ? `<p class="lede">${escapeHTML(v.pitch)}</p>` : ''}
    ${v.basedOn ? `<p class="quiet">Builds on “${escapeHTML(v.basedOn)}” from the Idea Bank.</p>` : ''}
    ${v.note ? `<blockquote class="invite-note"><p>${escapeHTML(v.note)}</p><cite>${escapeHTML(v.from)}</cite></blockquote>` : ''}
    <p class="quiet">If you accept, you’ll see the project, its team discussion and who’s on the team, and it shows in My active projects. It’s visible only to its team and authorized Creators Club coordinators. You can leave any time. If you decline, the invitation goes away.</p>
    <div class="form-actions"><button class="button" type="button" data-invite-answer="accept" data-invite="${escapeHTML(v.id)}">Accept</button><button class="button secondary" type="button" data-invite-answer="decline" data-invite="${escapeHTML(v.id)}">Decline</button></div>
  </div>`;
  showModal();
}
const say = msg => { if (modal.open) status.textContent = msg; else toast(msg); };
async function answerInvite(invId, answer, btn) {
  const v = teamInvites.find(x => x.id === invId); if (!v) return;
  btn.disabled = true; status.textContent = '';
  try {
    const res = await uploadRequest({ action: 'team-answer', id: v.ideaId, invite: invId, answer });
    if (!res.ok && !/withdrawn/.test(res.error || '')) throw new Error(res.error || '');
    teamInvites = teamInvites.filter(x => x.id !== invId);
    if (res.idea) upsertIdea(res.idea); else rerenderIdeas();
    if (!res.ok) { if (modal.open) modal.close(); return toast('That invitation was withdrawn.'); }
    if (answer === 'accept' && res.idea) { openIdea(res.idea.id); return say(`You’re on the team for “${v.title}”.`); }
    if (modal.open) modal.close(); toast('Invitation declined.');
  } catch (err) { say(err.message || 'That didn’t go through. Check your connection and try again.'); btn.disabled = false; }
}
function openTeamConfirm(id, op, target, name) {
  const i = findIdea(id); if (!i) return;
  const leave = op === 'leave';
  title.textContent = leave ? 'Leave this project?' : `Remove ${name}?`;
  body.innerHTML = `<p>${leave ? `You’ll lose access to <strong>${escapeHTML(i.title)}</strong> right away, including its team discussion. The owner can invite you again.` : `${escapeHTML(name)} loses access to <strong>${escapeHTML(i.title)}</strong> right away, including its team discussion. Their comments stay in the discussion.`}</p>
    <div class="form-actions"><button class="button danger" type="button" data-team-op="${op}" data-confirm="1" data-id="${escapeHTML(id)}" data-target="${escapeHTML(target || '')}">${leave ? 'Leave project' : 'Remove'}</button><button class="button secondary" type="button" data-action="idea" data-id="${escapeHTML(id)}">${leave ? 'Stay' : 'Keep them'}</button></div>`;
  showModal();
}
async function teamChange(id, change, btn) {
  const i = findIdea(id); btn.disabled = true; status.textContent = '';
  try {
    const res = await uploadRequest({ action: 'team-change', id, ...change });
    if (!res.ok) throw new Error(res.error || '');
    if (res.idea) { upsertIdea(res.idea); openIdea(id); return say(change.op === 'withdraw' ? 'Invitation withdrawn.' : 'Removed from the team.'); }
    liveIdeas = allIdeas().filter(x => x.id !== id); delete disc[id]; rerenderIdeas(); if (modal.open) modal.close(); toast(`You left “${i ? i.title : 'the project'}”.`); // access ends now: nothing of it stays on the page
  } catch (err) { say(err.message || 'That didn’t go through. Check your connection and try again.'); btn.disabled = false; }
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-invite-answer],[data-team-op]'); if (!t) return;
  e.preventDefault();
  if (t.dataset.inviteAnswer) return answerInvite(t.dataset.invite, t.dataset.inviteAnswer, t);
  const op = t.dataset.teamOp;
  if (op === 'withdraw') return teamChange(t.dataset.id, { op, invite: t.dataset.target }, t);
  if (t.dataset.confirm) return teamChange(t.dataset.id, op === 'remove' ? { op, member: t.dataset.target } : { op }, t);
  openTeamConfirm(t.dataset.id, op, t.dataset.target, t.dataset.name);
});

/* "Have an idea for a Squad Reel?" on the landing page: open to anyone, goes to Sarah and Taylor's review sheet (not the
   Idea Bank). Since Dec 7, 2026 the form opens in its own dialog, like Member sign in: from the Ideas link, the Share an
   idea card or any #squad-pitch link (the address itself opens it too). Same form, same sending. */
let pitchOpener = null, pitchLeaving = false;
const pitchDialog = () => document.getElementById ? document.getElementById('squad-pitch') : null;
function openPitch(from) {
  const d = pitchDialog(); if (!d || !d.showModal || d.hidden || !LOCKED()) return;
  if (!d.open) {
    pitchOpener = from || document.activeElement; pitchLeaving = false;
    // Placed before opening, as for sign in: in Disco's tall frame a dialog centred in the frame would scroll Disco to it.
    placeModal(d); if (EMBED && !onScreen && d.style) { d.style.marginTop = '24px'; d.style.marginBottom = 'auto'; }
    d.showModal(); placeModal(d);
  }
  setTimeout(() => (document.getElementById('sp-name') || d.querySelector('a[href],button'))?.focus({ preventScroll: true }), 0);
}
function setupPitchDialog() {
  const d = pitchDialog(); if (!d || !d.showModal) return;
  d.querySelector('[data-pitch-close]').onclick = () => d.close();
  trapTab(d); closeOnBackdrop(d);
  d.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[href]')) { pitchLeaving = true; d.close(); } }); // a link inside (after sending) goes on from here
  d.addEventListener('close', () => {
    if (location.hash === '#squad-pitch' && history.replaceState) history.replaceState(null, '', location.href.split('#')[0]); // closed: a reload doesn't reopen it
    const back = pitchOpener; pitchOpener = null;
    if (!pitchLeaving && back && back.isConnected && back.offsetParent !== null) back.focus({ preventScroll: true });
  });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#squad-pitch"]');
    if (!a || !LOCKED() || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); const menu = a.closest('#nav-menu'); if (menu && !menu.hidden) document.getElementById('menu-btn')?.click();
    openPitch(menu ? document.getElementById('menu-btn') : a);
  });
  addEventListener('hashchange', () => { if (location.hash === '#squad-pitch') openPitch(); else if (d.open) { pitchLeaving = true; d.close(); } }); // Back and Forward close and reopen it
  if (location.hash === '#squad-pitch') openPitch();
}
function setupSquadPitch() {
  const form = document.getElementById ? document.getElementById('sp-form') : null; if (!form) return;
  const section = pitchDialog();
  if (!UPLOAD_ON()) { if (section) section.hidden = true; return; }
  setupPitchDialog();
  const series = document.getElementById('sp-series');
  if (series && series.options.length < 2) series.insertAdjacentHTML('beforeend', SERIES.map(s => `<option value="${escapeHTML(s.label)}">${escapeHTML(s.label)}</option>`).join(''));
  let sending = false; // one send at a time: a second Enter or click while it sends does nothing
  form.onsubmit = async ev => {
    ev.preventDefault(); if (sending) return;
    const val = id => document.getElementById(id).value.trim(), note = document.getElementById('sp-note');
    const pitch = { name: val('sp-name'), contact: val('sp-contact'), title: val('sp-title-in'), series: val('sp-series'), idea: val('sp-idea') };
    const missing = !pitch.name ? 'sp-name' : !pitch.title ? 'sp-title-in' : !pitch.idea ? 'sp-idea' : '';
    if (missing) { note.textContent = 'Add your name, an idea title and your idea.'; return document.getElementById(missing).focus(); }
    const go = document.getElementById('sp-go'); sending = true; go.disabled = true; go.textContent = 'Sending…'; note.textContent = '';
    try {
      const res = await uploadRequest({ action:'squad-pitch', pitch, website: val('sp-website') });
      if (!res.ok) throw new Error(res.error || '');
      if (SIMULATED()) { form.innerHTML = `<p class="sp-done">${simulatedNote('This pitch went to the test backend. Nothing reached Sarah or Taylor.')}</p>`; return; }
      form.innerHTML = `<p class="sp-done" tabindex="-1"><strong>Thanks, ${escapeHTML(pitch.name.split(/\s+/)[0])}!</strong> Your idea is with Sarah and Taylor. They’ll reach out if it’s a fit. Pitches aren’t posted anywhere until they add one to the Idea Bank.</p>`
        + (has('#casting') ? '<div class="button-row"><a class="button secondary" href="#casting">See current opportunities</a></div>' : '');
      form.querySelector('.sp-done')?.focus({ preventScroll: true });
    } catch (err) { sending = false; note.textContent = (err instanceof TypeError ? '' : err.message) || 'That didn’t send. Check your connection and try again.'; go.disabled = false; go.textContent = 'Send your idea'; } // a network failure says so plainly
  };
}

/* Open casting call ("Send your video", "Send your photos" or "Send your submission", as the call asks): a guided,
   no-password flow. 1 Find the toy · 2 Film it (or Take your photos) · 3 Send it.
   Files go to the casting call's Drive folder through the script (cast-start), which checks them against the call;
   no Drive links are shown. */
let castStep = 1, castProject = '';
// Open casting calls: Find the toy (if there's one) → Film it → Answer the questions (if any) → Send it.
const castAnswers = {}; // answers typed so far, per casting call, kept while the dialog moves between steps
function castFlow(call) { return [call.toy && 'toy', 'film', (call.questions || []).length && 'questions', 'send'].filter(Boolean); }
const CAST_LABEL = { toy:'Find the toy', film:'Film it', questions:'Answer the questions', send:'Send it' }; // film: the call's own step name (MEDIA)
function keepCastAnswers(id) {
  const form = document.getElementById ? document.getElementById('cast-q-form') : null; if (!form) return;
  castAnswers[id] = [...form.querySelectorAll('textarea[data-q]')].map(t => ({ q: t.dataset.q, a: t.value.trim() }));
  storageSet('totsquad-cast-answers-' + id, JSON.stringify(castAnswers[id])); // a closed dialog doesn't lose them
}
function savedCastAnswers(id) { if (!castAnswers[id]) { try { castAnswers[id] = JSON.parse(storageGet('totsquad-cast-answers-' + id) || '[]'); } catch { castAnswers[id] = []; } } return castAnswers[id]; }
function openCast(id, step = 1) {
  const p = projectById(id); const call = p && p.openCall; if (!call) return;
  if (castProject === id) keepCastAnswers(id);
  const flow = castFlow(call); step = Math.min(Math.max(step, 1), flow.length); castStep = step;
  const key = flow[step - 1], next = step + 1, back = step - 1;
  const toy = call.toy || {}, steps = call.steps || [], questions = call.questions || [];
  const m = mediaOf(p), mk = mediaKey(p);
  const nav = `<ol class="steps cast-steps">${flow.map((k,i) => `<li${i + 1 === step ? ' aria-current="step"' : ''}>${i + 1} · ${k === 'film' ? m.step : CAST_LABEL[k]}</li>`).join('')}</ol>`;
  const backBtn = back ? `<button class="button secondary" type="button" data-cast-step="${back}">Back</button>` : '';
  title.textContent = p.title;
  if (key === 'toy') body.innerHTML = `${nav}
    <div class="cast-toy">${imageUrl(toy.photo) ? `<img src="${escapeHTML(imageUrl(toy.photo))}" alt="The sunshine toy: a soft yellow sun with a smiling face, little arms and legs">` : ''}
      <div><h3>Find the sunshine toy</h3><p><strong>${escapeHTML(toy.name || '')}</strong></p><p>${escapeHTML(toy.note || '')}</p>
      ${toy.item ? `<p class="quiet">Can’t spot it? Search <strong>${escapeHTML(toy.item)}</strong> in the Target app, or ask a team member to look it up.</p>` : ''}
      ${externalLink(toy.url, 'See it on Target.com', 'text-button')}</div></div>
    <div class="form-actions"><button class="button" type="button" data-cast-step="${next}">I have the toy</button>${exampleButton(p, 'button secondary')}${p.exampleReelUrl ? externalLink(p.exampleReelUrl,p.exampleLabel || 'Watch Part 1','button secondary') : ''}</div>`;
  if (key === 'film') body.innerHTML = `${nav}
    ${castFacts(p)}<h3>${escapeHTML(call.filmTitle || m.title)}</h3>${p.description && !call.toy ? `<p>${escapeHTML(p.description)}</p>` : ''}${pitchButton(p) ? `<p class="vp-line">${pitchButton(p, 'button secondary')}<span class="vp-meta">${escapeHTML([p.videoPitch.length, p.videoPitch.by ? 'Presented by ' + p.videoPitch.by : ''].filter(Boolean).join(' · '))}</span></p>` : ''}${p.instructions && !steps.includes(p.instructions) ? `<p><strong>${{ video: 'What to film', photo: 'What to photograph', both: 'What to send' }[mk]}:</strong> ${escapeHTML(p.instructions)}</p>` : ''}<ol class="cast-howto">${steps.map(x => `<li>${escapeHTML(x)}</li>`).join('')}</ol>
    ${call.dont ? `<p class="flow-note">${escapeHTML(call.dont)}</p>` : ''}
    <div class="form-actions"><button class="button" type="button" data-cast-step="${next}">${m.ready}</button>${backBtn}${exampleButton(p, 'button secondary', 'See an example') || (!call.toy && p.exampleReelUrl ? externalLink(p.exampleReelUrl,'See an example','button secondary') : '')}</div>`;
  if (key === 'questions') {
    const saved = savedCastAnswers(id), ans = q => (saved.find(x => x.q === q) || {}).a || '';
    body.innerHTML = `${nav}
    <form id="cast-q-form" novalidate><h3>Answer the questions</h3>${call.questionsIntro ? `<p>${escapeHTML(call.questionsIntro)}</p>` : ''}
      <div class="cast-questions">${questions.map((q,i) => `<label for="cq-${i}">${escapeHTML(q)}</label><textarea id="cq-${i}" rows="1" maxlength="500" data-q="${escapeHTML(q)}">${escapeHTML(ans(q))}</textarea>`).join('')}</div>
      <div class="form-actions"><button class="button" type="button" data-cast-step="${next}">Next</button>${backBtn}</div></form>`;
    $('#cast-q-form').oninput = () => keepCastAnswers(id);
  }
  if (key === 'send') {
    const answered = savedCastAnswers(id).filter(x => x.a).length;
    body.innerHTML = `${nav}
    <form id="cast-form" novalidate>
      <label for="cs-name">Your name</label>
      <input id="cs-name" type="text" autocomplete="name" maxlength="80" value="${escapeHTML(storageGet(ACCOUNT_NAME_KEY) || storageGet(UPLOAD_NAME_KEY) || '')}" required>
      <label for="cs-contact">How can the team reach you? <span class="quiet">(optional)</span></label>
      <input id="cs-contact" type="text" maxlength="120" placeholder="Disco name, email or @handle">
      ${pickDropHTML('cs', `<label for="cs-file">${questions.length ? m.fields : m.field}</label>
      <input id="cs-file" type="file" accept="${m.accept}" multiple required>`, { video: 'videos', photo: 'photos', both: 'files' }[mk])}
      <p class="quiet">${castFileNote(mk, questions.length)}</p>
      <ul class="upload-list" id="cast-list" aria-live="polite"></ul>
      ${questions.length ? `<p class="quiet">${answered ? `${plural2(answered, 'answer')} ready to send with your ${mk === 'video' ? 'clips' : m.many}. ` : 'No answers yet. '}<button type="button" class="text-button" data-cast-step="${back}">${answered ? 'Review answers' : 'Answer the questions'}</button></p>` : ''}
      <label class="check agree"><input type="checkbox" id="cs-agree">${{ video: 'Everyone in the video agreed to be filmed, and there are no shoppers’ or babies’ faces in it.', photo: 'Everyone in the photos agreed to be photographed, and there are no shoppers’ or babies’ faces in them.', both: 'Everyone in them agreed to be photographed or filmed, and there are no shoppers’ or babies’ faces in them.' }[mk]}</label>
      <div class="form-actions"><button class="button" type="submit" id="cs-go">${questions.length ? m.submitMany : m.submit}</button>${backBtn}</div>
    </form>`;
    $('#cast-form').onsubmit = ev => { ev.preventDefault(); sendCast(p); };
    $('#cast-form').oninput = () => { if (!document.getElementById('cs-go').disabled) status.textContent = ''; };
    wirePicker('cast:' + id, { input: '#cs-file', drop: '#cs-drop', list: 'cast-list', row: 'cast', go: 'cs-go', idle: (questions.length ? m.submitMany : m.submit).replace(/&amp;/g, '&'),
      check: f => castFileProblem(mk, f), extra: () => questions.length && savedCastAnswers(id).some(x => x.a) ? ' & answers' : '' });
  }
  castProject = id;
  showModal();
}
const plural2 = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// The note under the file picker. Video calls keep their framing; photo calls follow the creator's own directions.
function castFileNote(mk, asks) {
  const seen = { video: 'Signed-in Creators Club members can watch the videos.', photo: 'Signed-in Creators Club members can see the photos.', both: 'Signed-in Creators Club members can see what you send.' }[mk];
  const shown = mk === 'video' ? 'Your first name, last initial and a preview image show on this call for every specialist.' : 'Your first name and last initial show on this call for every specialist.';
  const what = { video: 'Vertical (9:16), up to 2 GB each. ', photo: 'JPEG, PNG, WebP or HEIC, up to 25 MB each. ', both: 'Photos (JPEG, PNG, WebP or HEIC, up to 25 MB each) or videos (up to 2 GB each). ' }[mk]; // adding more is said on the picker
  return `${what}${shown} ${seen}`;
}
// A HEIC photo can arrive with no type (Windows, some browsers): its name says what it is.
const castFileType = f => f.type || (/\.heic$/i.test(f.name) ? 'image/heic' : /\.heif$/i.test(f.name) ? 'image/heif' : '');
const CAST_PHOTO = /^image\/(jpeg|png|webp|heic|heif)$/;
function castFileProblem(mk, f) {
  const t = castFileType(f), video = /^video\//.test(t), photo = CAST_PHOTO.test(t);
  if (mk === 'video') return !video || f.size > 2*1024**3 ? `${f.name} can’t be sent. Choose videos up to 2 GB.` : '';
  if (mk === 'photo') return !photo ? `${f.name} can’t be sent. This call takes photos: JPEG, PNG, WebP or HEIC.` : f.size > 25*1024**2 ? `${f.name} is too big. Photos can be up to 25 MB each.` : '';
  return !video && !photo ? `${f.name} can’t be sent. Choose photos (JPEG, PNG, WebP or HEIC) or videos.` : photo && f.size > 25*1024**2 ? `${f.name} is too big. Photos can be up to 25 MB each.` : video && f.size > 2*1024**3 ? `${f.name} is too big. Videos can be up to 2 GB each.` : '';
}
async function sendCast(p, only) {
  const val = id => document.getElementById(id).value.trim(), key = 'cast:' + p.id;
  if (pickOf(key).busy) return; // already sending: a second press does nothing
  const name = val('cs-name'), answers = savedCastAnswers(p.id).filter(x => x.a);
  const asks = (p.openCall.questions || []).length, mk = mediaKey(p), m = MEDIA[mk];
  takeInput(key, '#cs-file', f => castFileProblem(mk, f));
  const pk = pickOf(key), todo = sendable(pk), already = pk.items.filter(x => x.state === 'uploaded');
  if (!name) { status.textContent = 'Add your name first.'; return document.getElementById('cs-name').focus(); }
  if (!todo.length && !already.length && !answers.length) {
    const bad = pk.items.find(x => x.state === 'invalid'); if (bad) { status.textContent = bad.note; return; }
    status.textContent = mk === 'video' ? (asks ? 'Choose your clips, or answer the questions first.' : 'Choose your video.') : `Choose your ${m.many === 'submissions' ? 'photos or videos' : m.many}${asks ? ', or answer the questions first' : ''}.`; return document.getElementById('cs-file').focus();
  }
  if (todo.length && !document.getElementById('cs-agree').checked) { status.textContent = 'Check the box first.'; return document.getElementById('cs-agree').focus(); }
  const r = todo.length ? await sendPicks(key, file => ({ action:'cast-start', name, contact: val('cs-contact'), project: p.title, agreed: true, fileName: file.name, type: castFileType(file), size: file.size, origin: location.origin }), castFileType, only) : { sent: 0, failed: 0 };
  if (r.busy) return;
  const sentItems = pk.items.filter(x => x.state === 'uploaded'), failedN = pk.items.filter(x => x.state === 'failed').length, sent = sentItems.length;
  let failed = failedN ? `${sent} of ${sent + failedN} sent. ${failedN === 1 ? '1 file didn’t' : failedN + ' files didn’t'} send: use Retry next to it, or the button below. Files already sent won’t be sent again.` : '';
  let answersSent = !!pk.answersSent;
  if (answers.length && !failed && !answersSent) {
    try { const res = await uploadRequest({ action:'cast-answers', name, contact: val('cs-contact'), project: p.title, answers }); if (!res.ok) throw new Error(res.error || ''); answersSent = pk.answersSent = true; }
    catch (err) { failed = err.message || 'Your answers didn’t send. Try again in a minute.'; }
  }
  if (failed) { status.textContent = failed; const go = document.getElementById('cs-go'); if (go && !sendable(pk).length) go.textContent = 'Send my answers'; return; }
  if (sent && !LOCKED()) setTimeout(() => loadCastVideos(true), 4000); // what was sent shows on the card once Drive has it
  storageSet(UPLOAD_NAME_KEY, name); delete castAnswers[p.id]; try { localStorage.removeItem('totsquad-cast-answers-' + p.id); } catch {}
  delete picks[key]; // done: a fresh form next time
  const photos = sentItems.filter(x => /^image\//.test(castFileType(x.file))).length, sentWhat = mk === 'video' ? (asks ? plural2(sent, 'clip') : sent === 1 ? 'your video' : plural2(sent, 'video')) : !photos ? plural2(sent, 'video') : photos === sent ? plural2(sent, 'photo') : plural2(sent, 'file');
  const what = [sent ? sentWhat : '', answersSent ? 'your answers' : ''].filter(Boolean).join(' and ');
  if (SIMULATED()) { body.innerHTML = `<div class="cast-done"><h3>Simulated upload</h3><p>${simulatedNote(`This casting upload was simulated. No ${mk === 'video' ? 'video' : m.many} or answers reached Drive.`)}</p></div>`; status.textContent = ''; return; }
  body.innerHTML = `<div class="cast-done"><h3>${asks ? 'Got it, thank you!' : mk === 'video' && sent > 1 ? 'Your videos are in!' : m.done}</h3><p>Thanks, ${escapeHTML(name.split(/\s+/)[0])}. We have ${escapeHTML(what)} for ${escapeHTML(p.title)}, in the Squad’s Drive. ${p.lead ? escapeHTML(p.lead)+' and the team will' : 'The team will'} reach out if they need anything. Not every submission makes the final cut.</p>${LOCKED() && has('#casting') ? '<div class="button-row"><a class="button secondary" href="#casting">See more opportunities</a></div>' : ''}</div>`;
  status.textContent = '';
}

/* ---------- What's new (creators only): apps-script ?action=activity ---------- */
const SEEN_KEY = 'totsquad-activity-seen';
let bellSeen = false; // opened this visit: the badge clears, the dots stay until the panel closes
function markActivitySeen() {
  bellSeen = true;
  const nb = document.getElementById ? document.getElementById('nav-new') : null; if (nb) nb.hidden = true;
  if (activityItems[0]) storageSet(SEEN_KEY, activityItems[0].when);
}
const ACTIVITY_ICON = { cast:'📣', build:'🧱', pitch:'💡', edit:'✏️', video:'🎬', photo:'📸', broll:'🎞️', review:'📬', apply:'👋', post:'📲', join:'🎉', brief:'🗒️' };
function uploadDone(fileId) { if (fileId && UPLOAD_ON()) uploadRequest({ action:'upload-done', fileId }).catch(() => {}); }
function timeAgo(iso) {
  const t = Date.parse(iso); if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return `${m}m ago`; const h = Math.round(m / 60); if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24); return d < 7 ? `${d}d ago` : shortDate(new Date(t).toISOString().slice(0,10));
}
let activityItems = [], activityAll = false;
function renderActivity() {
  if (!has('#activity-list')) return; const box = $('#activity-list');
  if (activityItems.length && facesState === 'idle') loadFaces(); // full names and faces for the people in it
  const seen = Date.parse(storageGet(SEEN_KEY) || '') || Date.now() - 7 * 864e5; // first visit: only the last week counts as new
  const fresh = activityItems.filter(a => Date.parse(a.when) > seen).length;
  const navBadge = has('#nav-new') ? $('#nav-new') : null; if (navBadge) { navBadge.textContent = fresh > 9 ? '9+' : fresh || ''; navBadge.hidden = !fresh || bellSeen; }
  const bell = document.getElementById ? document.getElementById('bell-btn') : null; if (bell) bell.setAttribute('aria-label', fresh && !bellSeen ? `What’s new, ${fresh} new` : 'What’s new');
  const shown = activityAll ? activityItems : activityItems.slice(0, 6);
  box.innerHTML = activityItems.length ? `<ul class="activity">${shown.map(a => {
    const idea = /^idea:/.test(a.link) ? a.link.slice(5) : '', call = /^call:/.test(a.link) && projectById(a.link.slice(5)) ? a.link.slice(5) : '';
    const what = `${a.who ? `<strong>${escapeHTML(personLabel(a.who))}</strong> ` : ''}${escapeHTML(a.what)}`;
    const open = idea ? `<button type="button" class="text-button" data-action="idea" data-id="${escapeHTML(idea)}">Open</button>` : call ? `<button type="button" class="text-button" data-action="cast" data-project="${escapeHTML(call)}">Open</button>` : a.type === 'apply' ? `<button type="button" class="text-button" data-action="applications">See it</button>` : publicUrl(a.link) ? externalLink(a.link,a.type === 'post' || a.type === 'photo' ? 'View' : 'Watch','text-button') : '';
    return `<li class="${Date.parse(a.when) > seen ? 'fresh' : ''}">${a.who && portraitId(a.who) ? faceHTML(a.who, 'activity-icon', ACTIVITY_ICON[a.type] || '•') : `<span class="activity-icon" aria-hidden="true">${ACTIVITY_ICON[a.type] || '•'}</span>`}<span class="activity-text">${what}<time datetime="${escapeHTML(a.when)}">${timeAgo(a.when)}</time></span>${open}</li>`;
  }).join('')}</ul>${activityItems.length > 6 ? `<button type="button" class="text-button" data-activity-more>${activityAll ? 'Show less' : `Show all ${activityItems.length}`}</button>` : ''}`
    : '<p class="quiet">Nothing yet. New pitches, videos and idea updates will show up here.</p>';
}
async function loadActivity() {
  if (!has('#activity-list') || !UPLOAD_ON() || !mentorKey() || typeof fetch !== 'function') return;
  try {
    const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=activity&key=${encodeURIComponent(mentorKey())}`); const data = await res.json();
    if (!data.ok || !Array.isArray(data.activity)) return;
    activityItems = data.activity; renderActivity();
    // The bell shows how many are new; opening it marks them seen.
    if (document.getElementById && document.getElementById('bell-panel')?.hidden === false) markActivitySeen();
  } catch {}
}

/* ---------- Events ---------- */
document.addEventListener('click', e => {
  const t = e.target;
  const tp = t.closest('a[data-tool-page]');
  if (tp && !PANEL && !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.button) { e.preventDefault(); if (!modal.open) opener = tp; openTool(tp.dataset.toolPage, tp.dataset.label); return; }
  if (t.closest('[data-activity-more]')) { activityAll = !activityAll; renderActivity(); return; }
  const cs = t.closest('[data-cast-step]');
  if (cs && castProject) { status.textContent = ''; openCast(castProject, +cs.dataset.castStep); return; }
  const more = t.closest('[data-bio]');
  if (more) { const open = more.getAttribute('aria-expanded') !== 'true'; more.setAttribute('aria-expanded', String(open)); more.textContent = open ? 'Show less' : 'Read more'; more.closest('.person')?.classList.toggle('open', open); return; }
  if (t.closest('[data-ideas-retry]')) { ideasState = 'idle'; renderIdeas(); loadIdeas(); return; }
  const filter = t.closest('[data-filter]');
  if (filter) { ideaFilter = filter.dataset.filter; renderIdeas(); document.querySelector(`[data-filter="${CSS.escape(ideaFilter)}"]`)?.focus(); return; }
  const dismiss = t.closest('[data-dismiss]');
  if (dismiss) { const el = document.getElementById(dismiss.dataset.dismiss); if (el) el.hidden = true; storageSet('totsquad-welcome-dismissed','1'); return; }
  const copy = t.closest('[data-copy]');
  if (copy) { copyText(copy.dataset.copy, null, copy.dataset.done || 'Copied.').then(() => { if (!modal.open) toast(status.textContent); }); return; }
  const bp = t.closest('[data-broll-folder]');
  if (bp) { brollPerson = bp.dataset.brollFolder; brollFilter = 'all'; brollShown = BROLL_PAGE; brollPeopleOpen = false; /* picking someone folds the list away, so their clips sit right under their name */ renderBroll(); const lib = document.getElementById('broll-library'); if (lib && lib.scrollIntoView) lib.scrollIntoView({block:'start'}); const f = document.querySelector(brollPerson ? '.folder-back-link' : `[data-broll-folder="${CSS.escape(bp.dataset.brollFolder || '')}"]`) || document.querySelector('.folder-tile'); if (f) f.focus({preventScroll:true}); return; }
  const rv = t.closest('[data-view]');
  if (rv && has('#reels-view')) { reelsView = rv.dataset.view; renderReels(); document.getElementById('tab-'+reelsView)?.focus(); if (history.replaceState) { const u = new URL(location.href); u.searchParams.set('view', reelsView); history.replaceState(null,'',u); } return; }
  const rm = t.closest('[data-month]');
  if (rm) { const step = +rm.dataset.month; const now = new Date(); reelsMonth = step ? new Date(reelsMonth.getFullYear(), reelsMonth.getMonth() + step, 1) : new Date(now.getFullYear(), now.getMonth(), 1); renderReels(); return; }
  const rr = t.closest('[data-reel]');
  if (rr) { if (!modal.open) opener = rr; openPanel('reel', { reel: rr.dataset.reel }); return; }
  if (t.closest('[data-broll-retry]')) { loadBroll(true, true); return; }
  if (t.closest('[data-cast-videos-retry]')) return loadCastVideos(true);
  const cvr = t.closest('[data-cast-videos-refresh]');
  if (cvr) { cvr.disabled = true; cvr.textContent = 'Refreshing…'; uploadRequest({ action:'admin-cast-videos', coordKey: storageGet(COORD_CODE_KEY) || '', coordName: storageGet(UPLOAD_NAME_KEY) || 'Coordinator' }).then(() => loadCastVideos(true)).catch(() => loadCastVideos(true)); return; } // coordinators: show Drive changes now
  const br = t.closest('[data-broll-refresh]');
  if (br) { br.disabled = true; br.textContent = 'Refreshing…'; uploadRequest({ action:'admin-broll', coordKey: storageGet(COORD_CODE_KEY) || '', coordName: storageGet(UPLOAD_NAME_KEY) || 'Coordinator' }).then(() => loadBroll(true, true)).catch(() => loadBroll(true, true)); return; } // coordinators: show Drive changes now
  if (t.closest('[data-broll-more]')) { brollShown += BROLL_PAGE; renderBroll(); return; }
  if (t.closest('[data-broll-clear]')) { brollQuery = ''; if (has('#broll-search')) { $('#broll-search').value = ''; $('#broll-search').focus(); } brollShown = BROLL_PAGE; renderBroll(); return; }
  const bf = t.closest('[data-broll]');
  if (bf) { brollFilter = bf.dataset.broll; brollShown = BROLL_PAGE; renderBroll(); document.querySelector(`[data-broll="${CSS.escape(brollFilter)}"]`)?.focus(); return; }
  const action = t.closest('[data-action]');
  if (action) { if (!modal.open) opener = action; openPanel(action.dataset.action, {...action.dataset}); return; }
  if (modal.open && t.closest('a[href^="#"]')) modal.close();
});
$('#modal .close').onclick = () => modal.close();
modal.addEventListener('cancel', stash);
modal.addEventListener('close', () => {
  stash(); closeTool(); modal.classList.toggle('spread', false);
  // Back to whatever opened the dialog, without scrolling. A tool picked from the closed menu returns to the menu button.
  if (typeof dashFocus !== 'undefined' && dashFocus && !LOCKED()) return focusDashboard(); // just signed in: on to the dashboard heading
  const back = opener && opener.offsetParent !== null ? opener : document.getElementById && document.getElementById('menu-btn');
  back?.focus({ preventScroll: true });
  if (back && back.dataset && back.dataset.photo) back.scrollIntoView?.({ block: 'nearest' }); // after Previous/Next, the photo you were last on
});
modal.addEventListener('click', e => { if (e.target === modal) { const r = modal.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close(); } });
/* ---------- Mentor password ----------
   The landing page is open to everyone; its mentor-only parts ([data-mentor]) appear after sign-in.
   The other pages stay behind the password screen. Only the script checks passwords: nothing in the page can
   tell whether a password is right. The shared creator password only opens "Set up your password". */
const MENTOR_KEY = 'totsquad-mentor-key';
let mentorMemory = '';
function mentorKey() { return mentorMemory || storageGet(MENTOR_KEY) || ''; }
// Sign out: forget the password on this device and go back to the public landing page.
// Coordinators sign in with the coordinator password; it's kept on the device and checked by the script on every coordinator action.
const COORD_CODE_KEY = 'totsquad-coordinator-code';
function setCoordinator(code) {
  if (code) storageSet(COORD_CODE_KEY, code); else { try { localStorage.removeItem(COORD_CODE_KEY); } catch (e) {} }
  document.documentElement?.classList?.toggle('coordinator', !!code);
}
if (storageGet(COORD_CODE_KEY)) document.documentElement?.classList?.add('coordinator');
function signOut() {
  if (isAccount() && UPLOAD_ON() && typeof fetch === 'function') { try { fetch(content.uploadEndpoint, { method:'POST', keepalive:true, headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({ action:'account-signout', key: mentorKey() }) }).catch(() => {}); } catch (e) {} } // forget this device's key
  mentorMemory = ''; clearPrivateState(); // private work never outlives the sign-in
  try { localStorage.removeItem(MENTOR_KEY); localStorage.removeItem(COORD_CODE_KEY); localStorage.removeItem(ACCOUNT_NAME_KEY); localStorage.removeItem(ACCOUNT_CLAIM_KEY); localStorage.removeItem('totsquad-coordinator-name'); localStorage.removeItem('totsquad-claims'); localStorage.removeItem(BROLL_SAVED); } catch (e) {} // Dec 8, 2026: full-name claims don't stay on the device; Dec 15: nor the signed-in B-roll list (full names, Drive links)
  document.documentElement.classList.remove('unlocked', 'coordinator');
  location.href = pageUrl('index.html');
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-signout]')) { e.preventDefault(); signOut(); } });
const GATE_ON = () => !!content.signInRequired;
const LANDING = () => !!(document.getElementById && document.getElementById('mentor-signin'));
const LOCKED = () => GATE_ON() && !mentorKey();
// Open to every specialist without signing in: the landing page, the B-roll library and the Photo Bucket. The Idea Bank stays creators-only.
const OPEN_PAGE = () => LANDING() || !!(document.getElementById && (document.getElementById('broll-grid') || document.getElementById('photo-grid')));
// Asks the script whether this is the shared creator password (it also caps wrong guesses).
const isSharedPassword = async key => { if (!UPLOAD_ON()) return {}; try { const r = await accountRequest({ action:'account-claimable', key }); return r && r.ok ? { shared: !!r.shared } : { error: r && /Too many/.test(r.error || '') ? r.error : '' }; } catch (e) { return {}; } };
function unlock() { document.documentElement?.classList.add('unlocked'); document.getElementById?.('gate')?.remove(); }
// Wires a password form. Returns nothing; on a match it saves the key, unlocks and re-renders.
/* Sign-in: your name and your own password. The shared creator password only opens "Set up your password";
   the coordinator password signs Taylor, Sarah and Linden in as coordinators. */
function passwordForm(form, input, note$, go, label, nameEl) {
  if (nameEl && !nameEl.value) nameEl.value = storageGet(ACCOUNT_NAME_KEY) || [storageGet(UPLOAD_NAME_KEY)].find(isFullName) || '';
  form.onsubmit = async ev => {
    ev.preventDefault();
    const key = input.value.trim(), name = nameEl ? nameEl.value.trim() : '';
    if (!key) { note$.textContent = 'Enter your password.'; input.focus(); return; }
    go.disabled = true; go.textContent = 'Checking…'; note$.textContent = '';
    const ready = () => { go.disabled = false; go.textContent = label; };
    try {
      if (isFullName(name) && UPLOAD_ON()) {
        const res = await accountRequest({ action:'account-login', name, password: key });
        if (res && res.ok) { ready(); finishSignin(res); input.value = ''; return; } // cleared after the dialog closes, so a password manager still sees what was used
        if (res && !res.wrong) { note$.textContent = res.error || 'That didn’t work. Try again in a minute.'; return ready(); }
      }
      const setup = await isSharedPassword(key); // first time here: the creator password opens "Set up your password"
      if (setup.shared) { ready(); input.value = ''; if (signinDialog()?.open) { const back = signinOpener; closeSignin(false); back?.focus?.({ preventScroll: true }); } return openAccountSetup(key, name); } // setup takes over from the sign-in dialog
      if (setup.error) { note$.textContent = setup.error; return ready(); }
      if (await coordinatorLogin(key)) { // not yours: maybe the coordinator password
        ready(); input.value = ''; clearPrivateState(); mentorMemory = key; storageSet(MENTOR_KEY, key); setCoordinator(key); unlock(); renderContent(); loadIdeas(); loadCalls(); loadActivity(); goToDashboard(); toast('You’re signed in as a coordinator.'); return;
      }
      note$.textContent = !name ? 'Enter your full name and your password.' : !isFullName(name) ? 'Use your full name, first and last.' : 'That name and password don’t match. First time here? Use the creator password from Sarah or Taylor to set up your own.';
      (isFullName(name) ? input : nameEl || input).focus(); if (isFullName(name)) input.select();
    } catch { note$.textContent = 'This browser couldn’t check the password. Try Chrome or Safari.'; }
    ready();
  };
}
/* ---------- Your own account: password and bio (apps-script/club.gs) ---------- */
const ACCOUNT_NAME_KEY = 'totsquad-account-name', ACCOUNT_CLAIM_KEY = 'totsquad-account-claim';
const myClaim = () => isAccount() ? storageGet(ACCOUNT_CLAIM_KEY) || '' : '';
const isAccount = () => /^acct\./.test(mentorKey());
// Accounts use full names: at least a first and a last name.
const isFullName = n => String(n || '').trim().split(/\s+/).filter(w => /\p{L}/u.test(w)).length >= 2;
// Meet the Squad cards may list a first name only. A card with fullName matches exactly; otherwise the first name does.
// Meet the Squad cards belong to whoever claimed that name (or matches the card's fullName exactly).
const ownsCard = (p, name, claimed = '') => !!name && !!p && ((!!claimed && sameName(p.name, claimed)) || sameName(p.name, name) || (!!p.fullName && sameName(p.fullName, name)));
const myName = () => isAccount() ? storageGet(ACCOUNT_NAME_KEY) || '' : '';
async function accountRequest(payload) {
  const res = await fetch(content.uploadEndpoint, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(payload) });
  return res.json();
}
// Signed in: the landing page (hero, levels, sign-in) is hidden and the page starts at the dashboard.
function goToDashboard() {
  closeSignin(false); // signed in: the sign-in dialog closes first, then the page opens at the dashboard
  const d = document.getElementById ? document.getElementById('dashboard') : null; if (!d || !d.scrollIntoView) return;
  if (history.replaceState && /^#(mentor-signin|squad-pitch|guides)?$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  d.scrollIntoView({ block: 'start' });
  dashFocus = true; focusDashboard();
}
// After signing in, focus goes to the dashboard heading. club.js redraws the dashboard when its data arrives, so it asks again.
let dashFocus = false;
function focusDashboard() {
  if (!dashFocus || (modal && modal.open)) return; // a dialog still open (password setup's last step) keeps focus; its close comes back here
  const h = document.getElementById?.('dash-title') || document.getElementById?.('dashboard'); if (!h || !h.setAttribute) return;
  h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
  if (typeof club !== 'undefined' && club) dashFocus = false; // the full dashboard is in: done
}
function finishSignin(res) {
  clearPrivateState(); // switching accounts: nothing the last person could see stays on screen
  mentorMemory = res.key; storageSet(MENTOR_KEY, res.key); storageSet(ACCOUNT_NAME_KEY, res.name); storageSet(ACCOUNT_CLAIM_KEY, res.claimed || ''); storageSet(UPLOAD_NAME_KEY, res.name); setCoordinator('');
  if (typeof club !== 'undefined') club = null; // club.js: reload the dashboard for this person
  unlock(); renderContent(); loadIdeas(); loadCalls(); loadActivity(); goToDashboard();
  toast(`You’re signed in. Hi, ${String(res.name).split(/\s+/)[0]}!`);
}
function openAccountSetup(sharedKey, name = '', moving = false) {
  if (!modal.open) opener = document.activeElement;
  status.textContent = '';
  title.textContent = 'Set up your password';
  const squad = baseSquadNames(), words = String(name || '').trim().split(/\s+/).filter(Boolean);
  const pre = squad.find(n => sameName(n, words[0])) || '', preLast = pre && words.length > 1 ? words.slice(1).join(' ') : '';
  body.innerHTML = `${EMBED ? browserSigninHTML('Set up in your browser', 'Opens the full Creators Club page, where your password manager can save your new password. You’ll enter the creator password again there.') : ''}<p>${moving ? 'Each creator now has their own password. ' : 'Welcome to the Creators Club! '}Claim your name, add your last name and pick a password only you know. You’ll sign in with these from now on, and you can write your own bio for Meet the Squad.</p>
    <form id="acct-form" novalidate>
      <label for="acct-claim">Your name on the Squad</label>
      <select id="acct-claim"><option value="">Choose your name</option>${squad.map(n => `<option value="${escapeHTML(n)}"${n === pre ? ' selected' : ''}>${escapeHTML(n)}</option>`).join('')}<option value="-">I’m new, my name isn’t here</option></select>
      <div class="field-pair">
        <div id="acct-first-row" hidden><label for="acct-first">First name</label><input id="acct-first" type="text" maxlength="40" autocomplete="given-name" autocapitalize="words"></div>
        <div id="acct-last-row"><label for="acct-last">Last name</label><input id="acct-last" type="text" maxlength="40" autocomplete="family-name" autocapitalize="words" value="${escapeHTML(preLast)}"></div>
      </div>
      <p class="quiet" id="acct-preview" aria-live="polite"></p>
      <input id="acct-username" class="pm-username" name="username" type="text" autocomplete="username" tabindex="-1" aria-hidden="true" value="${escapeHTML(isFullName(name) ? name : '')}">
      <label for="acct-pw">New password</label>
      <input id="acct-pw" name="new-password" type="password" autocomplete="new-password" minlength="8" required>
      <p class="quiet">At least 8 characters, and not the shared creator password.</p>
      <label for="acct-pw2">Type it again</label>
      <input id="acct-pw2" name="confirm-password" type="password" autocomplete="new-password" required>
      ${guidelinesFold()}
      <label class="check agree"><input type="checkbox" id="acct-agree">I agree to the Creators Club guidelines: at least one feed post a month, one story a week, and showing up for each other.</label>
      <div class="form-actions"><button class="button" type="submit" id="acct-go">Save my password</button></div>
    </form>`;
  $('#acct-form').onsubmit = async ev => {
    ev.preventDefault();
    const pick = $('#acct-claim').value, claim = pick === '-' ? '' : pick, nm = fullFromForm(), pw = $('#acct-pw').value, pw2 = $('#acct-pw2').value, go = $('#acct-go');
    status.textContent = '';
    if (!pick) { status.textContent = 'Choose your name, or “I’m new” if it isn’t on the list.'; return $('#acct-claim').focus(); }
    if (claimedNow.some(n => sameName(n, claim))) { status.textContent = `${claim} has already been claimed. If that isn’t you, ask a coordinator.`; return $('#acct-claim').focus(); }
    if (!isFullName(nm)) { status.textContent = claim ? 'Add your last name.' : 'Add your first and last name, as they appear in Disco.'; return $(claim ? '#acct-last' : '#acct-first').focus(); } // a single-word roster name needs a last name too
    if (pw.length < 8) { status.textContent = 'Use at least 8 characters.'; return $('#acct-pw').focus(); }
    if (pw !== pw2) { status.textContent = 'Those passwords don’t match.'; return $('#acct-pw2').focus(); }
    const agree = document.getElementById('acct-agree'); if (agree && !agree.checked) { status.textContent = 'Check the box to agree to the Creators Club guidelines.'; return agree.focus(); }
    go.disabled = true; go.textContent = 'Saving…';
    try {
      const res = await accountRequest({ action:'account-setup', key: sharedKey, name: nm, claim, password: pw, agreed: true });
      if (!res || !res.ok) { status.textContent = res && res.locked ? 'The creator password has changed. Ask Sarah or Taylor for the new one.' : (res && res.error) || 'That didn’t save. Try again in a minute.'; go.disabled = false; go.textContent = 'Save my password'; if (res && res.fullName) $('#acct-last').focus(); return; }
      finishSignin(res);
      title.textContent = 'You’re all set';
      body.innerHTML = `<p>${res.claimed ? (sameName(res.claimed, res.name) ? `You’re on the roster as <strong>${escapeHTML(res.name)}</strong>. ` : `You’ve claimed ${escapeHTML(res.claimed)} and you’re on the roster as <strong>${escapeHTML(res.name)}</strong>. `) : ''}Next time, sign in with <strong>${escapeHTML(res.name)}</strong> and your new password. Your browser can save it for you.</p>
        <p>Last step: add a sentence or two about yourself for Meet the Squad.</p>
        <div class="button-row"><button class="button" type="button" data-action="profile">${res.bio ? 'Edit my bio' : 'Write my bio'}</button><button class="button secondary" type="button" id="acct-done">Done</button></div>`;
      status.textContent = ''; $('#acct-done').onclick = () => modal.close(); body.querySelector('.button-row .button')?.focus();
    } catch { status.textContent = 'That didn’t save. Check your connection and try again.'; go.disabled = false; go.textContent = 'Save my password'; }
  };
  // Who's who: names already claimed can't be picked again; "I'm new" asks for a first name too.
  let claimedNow = [];
  const v = id => String($(id).value || '').trim();
  const fullPick = pick => pick !== '-' && /\s/.test(pick); // a roster name that's already a full name (an approved applicant)
  const fullFromForm = () => { const pick = v('#acct-claim'); if (fullPick(pick)) return pick; const first = pick === '-' ? v('#acct-first') : pick; return [first, v('#acct-last')].filter(Boolean).join(' ').replace(/\s+/g, ' '); };
  const refresh = () => {
    const pick = v('#acct-claim'); $('#acct-first-row').hidden = pick !== '-';
    const lastRow = $('#acct-last-row'); if (lastRow) lastRow.hidden = fullPick(pick);
    const nm = fullFromForm(); $('#acct-preview').textContent = isFullName(nm) ? `You’ll sign in as ${nm}.` : '';
    const u = $('#acct-username'); if (u) u.value = isFullName(nm) ? nm : ''; // what a password manager saves the new password under: the full name you'll sign in with
  };
  ['acct-claim', 'acct-first', 'acct-last'].forEach(id => { const el = $('#' + id); el.oninput = el.onchange = refresh; });
  refresh();
  if (UPLOAD_ON() && typeof fetch === 'function') fetch(`${publicUrl(content.uploadEndpoint)}?action=claimed`).then(r => r.json()).then(d => {
    if (!d || !Array.isArray(d.claimed)) return; claimedNow = d.claimed;
    [...document.querySelectorAll('#acct-claim option')].forEach(o => { if (o.value && o.value !== '-' && claimedNow.some(n => sameName(n, o.value))) { o.disabled = true; o.textContent = `${o.value} (claimed)`; if (o.selected) $('#acct-claim').value = ''; } });
    refresh();
  }).catch(() => {});
  // Approved applicants are on the roster by the name they applied with: add them to the list.
  if (UPLOAD_ON()) accountRequest({ action:'account-claimable', key: sharedKey }).then(d => {
    const sel = document.getElementById ? document.getElementById('acct-claim') : null; if (!sel || !d || !Array.isArray(d.names)) return;
    const have = [...sel.options].map(o => o.value), newOpt = sel.querySelector('option[value="-"]');
    d.names.filter(n => !have.some(h => sameName(h, n)) && !baseSquadNames().some(b => sameName(b, n.split(/\s+/)[0]) && squadClaims.some(c => sameName(c.claimed, b))))
      .sort().forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; sel.insertBefore(o, newOpt); });
    const mine = d.names.find(n => sameName(n, name)); if (mine && !v('#acct-claim')) { sel.value = mine; refresh(); }
  }).catch(() => {});
  showModal(); $(pre ? (preLast ? '#acct-pw' : '#acct-last') : '#acct-claim').focus();
}
// The bio on someone's Meet the Squad card: theirs if they've written (or deleted) one, otherwise content.js.
let liveBios = null;
const bioFor = p => { const b = (liveBios || []).find(x => ownsCard(p, x.name, x.claimed)); return b ? b.bio : p.bio; };
const sameName = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
async function loadBios() {
  if (!UPLOAD_ON() || typeof fetch !== 'function' || !has('#squad-grid')) return;
  try { const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=bios${signedInKey()}`); const d = await res.json(); if (d && d.ok && Array.isArray(d.bios)) { liveBios = d.bios; renderSquad(); } } catch {}
  if (isAccount() && !myClaim()) { // signed in before their name was claimed (or linked by a coordinator): pick it up now
    try { const a = await uploadRequest({ action:'account-me' }); if (a && a.ok && a.claimed) { storageSet(ACCOUNT_CLAIM_KEY, a.claimed); renderSquad(); } } catch {}
  }
}
function setMyBio(name, bio) {
  liveBios = [...(liveBios || []).filter(b => !sameName(b.name, name)), { name, bio }];
  if (has('#squad-grid')) renderSquad();
}
async function openProfile() {
  if (!modal.open) opener = document.activeElement;
  status.textContent = ''; title.textContent = 'My profile';
  if (!isAccount()) {
    body.innerHTML = `<p>${storageGet(COORD_CODE_KEY) ? 'You’re signed in with the coordinator password. ' : ''}To write your bio, sign in with your own name and password. First time? Sign out, then sign in with the creator password and you’ll set one up.</p><div class="button-row"><button class="button secondary" type="button" data-signout>Sign out</button></div>`;
    return showModal();
  }
  body.innerHTML = '<p class="quiet">Loading your profile…</p>'; showModal();
  let a;
  try { a = await uploadRequest({ action:'account-me' }); } catch { a = null; }
  if (!a || !a.ok) { body.innerHTML = `<p>${escapeHTML(a && a.error || 'Your profile couldn’t load. Check your connection and try again.')}</p><div class="button-row"><button class="button secondary" type="button" data-signout>Sign out</button></div>`; return; }
  if (a.claimed) storageSet(ACCOUNT_CLAIM_KEY, a.claimed);
  renderProfile(a);
}
function renderProfile(a, note = '') {
  const card = (content.featuredSpecialists || []).find(p => p && ownsCard(p, a.name, a.claimed));
  const current = a.bioSet ? a.bio : (card && card.bio) || '';
  body.innerHTML = `<p>Signed in as <strong>${escapeHTML(a.name)}</strong>.</p>
    <section class="profile-part" aria-labelledby="bio-head"><h3 class="cal-head" id="bio-head">Your bio</h3>
      <p class="quiet">It shows on your card in Meet the Squad, which anyone can see. A sentence or two: where you’re based, your background, what you love helping families with. Keep clients’ and babies’ details out.</p>
      <label class="sr-only" for="bio-text">Your bio</label>
      <textarea id="bio-text" rows="4" maxlength="400" placeholder="Scottsdale-based mom of two and certified car seat tech who loves…">${escapeHTML(current)}</textarea>
      <p class="quiet bio-count" id="bio-count" aria-live="polite"></p>
      <div class="button-row" id="bio-actions"><button class="button" type="button" id="bio-save">${current ? 'Save bio' : 'Add bio'}</button>${current ? '<button class="text-button danger" type="button" id="bio-del">Delete bio</button>' : ''}</div>
    </section>
    <section class="profile-part" aria-labelledby="pw-head"><h3 class="cal-head" id="pw-head">Change your password</h3>
      <form id="pw-form" novalidate>
        <label for="pw-now">Current password</label><input id="pw-now" type="password" autocomplete="current-password">
        <label for="pw-new">New password</label><input id="pw-new" type="password" autocomplete="new-password" minlength="8">
        <label for="pw-new2">Type it again</label><input id="pw-new2" type="password" autocomplete="new-password">
        <div class="button-row"><button class="button secondary" type="submit" id="pw-go">Change password</button></div>
      </form>
    </section>
    <div class="button-row"><button class="button secondary" type="button" data-signout>Sign out</button></div>`;
  status.textContent = note;
  const ta = $('#bio-text'), count = () => { $('#bio-count').textContent = `${ta.value.length} of 400 characters`; };
  ta.oninput = count; count();
  $('#bio-save').onclick = () => saveBio(a);
  const del = document.getElementById ? document.getElementById('bio-del') : null;
  if (del) del.onclick = () => {
    $('#bio-actions').innerHTML = `<span>Delete your bio? Your card will show without one.</span><button class="button danger" type="button" id="bio-del-go">Delete</button><button class="button secondary" type="button" id="bio-keep">Keep it</button>`;
    $('#bio-keep').onclick = () => renderProfile(a);
    $('#bio-del-go').onclick = () => saveBio(a, true);
  };
  $('#pw-form').onsubmit = ev => { ev.preventDefault(); changePassword(a); };
}
async function saveBio(a, remove = false) {
  const bio = remove ? '' : $('#bio-text').value.trim();
  if (!remove && !bio) { status.textContent = 'Write your bio first, or delete it instead.'; return $('#bio-text').focus(); }
  const btn = $(remove ? '#bio-del-go' : '#bio-save'); btn.disabled = true; btn.textContent = remove ? 'Deleting…' : 'Saving…'; status.textContent = '';
  try {
    const res = await uploadRequest(remove ? { action:'bio-delete' } : { action:'bio-save', bio });
    if (!res || !res.ok) { status.textContent = (res && res.error) || 'That didn’t save. Try again in a minute.'; btn.disabled = false; btn.textContent = remove ? 'Delete' : 'Save bio'; return; }
    setMyBio(res.name, res.bio);
    renderProfile(res, remove ? 'Bio deleted.' : 'Saved. It’s on your card in Meet the Squad.');
  } catch { status.textContent = 'That didn’t save. Check your connection and try again.'; btn.disabled = false; btn.textContent = remove ? 'Delete' : 'Save bio'; }
}
async function changePassword(a) {
  const now = $('#pw-now').value, pw = $('#pw-new').value, pw2 = $('#pw-new2').value, go = $('#pw-go');
  status.textContent = '';
  if (!now) { status.textContent = 'Enter your current password.'; return $('#pw-now').focus(); }
  if (pw.length < 8) { status.textContent = 'Use at least 8 characters for the new one.'; return $('#pw-new').focus(); }
  if (pw !== pw2) { status.textContent = 'The new passwords don’t match.'; return $('#pw-new2').focus(); }
  go.disabled = true; go.textContent = 'Changing…';
  try {
    const res = await uploadRequest({ action:'account-password', current: now, password: pw });
    if (!res || !res.ok) { status.textContent = (res && res.error) || 'That didn’t work. Try again in a minute.'; go.disabled = false; go.textContent = 'Change password'; return; }
    renderProfile(res, 'Password changed. You’re signed out everywhere else.');
  } catch { status.textContent = 'That didn’t work. Check your connection and try again.'; go.disabled = false; go.textContent = 'Change password'; }
}
// Asks the script whether this is the coordinator password. Nothing about it lives in the page.
async function coordinatorLogin(code) {
  if (!UPLOAD_ON() || typeof fetch !== 'function') return false;
  try { const res = await fetch(content.uploadEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'coord-login', code }) }); const data = await res.json(); return !!(data && data.ok); }
  catch { return false; }
}
/* Member sign in: the landing page's sign-in form lives in its own dialog. #mentor-signin links, askSignin and a
   page opened at #mentor-signin all open it. Focus starts on Full name, Esc closes, focus returns to the opener. */
/* Inside Disco the page is a frame on Disco's site, where browsers keep a separate sign-in and many password managers
   can't save or fill passwords (docs: the Dec 2 Creators Club audit). Sign-in and password set-up there offer the full
   page first, with the form in the frame as the second choice. The full page opens at the sign-in dialog (or the
   dashboard, if that browser is already signed in). */
const standaloneSignin = () => { try { return new URL('./', location.href).href.split(/[?#]/)[0] + '#mentor-signin'; } catch (e) { return 'https://t-vanderwolk.github.io/totsquad-social-sharing/#mentor-signin'; } };
const browserSigninHTML = (label, note, or = 'Or continue here') => `<div class="signin-browser"><a class="button" href="${escapeHTML(standaloneSignin())}" target="_blank" rel="noopener" data-signin-browser>${escapeHTML(label)}</a><p class="quiet">${escapeHTML(note)} Disco signs in separately, so keep using that page once you’re in.</p><p class="signin-or">${escapeHTML(or)}</p></div>`;
let signinOpener = null;
const signinDialog = () => document.getElementById ? document.getElementById('signin-dialog') : null;
function openSignin(note = '', from) {
  const d = signinDialog(); if (!d || !d.showModal) return;
  const n = document.getElementById('signin-note'); if (n) n.textContent = note;
  if (!d.open) {
    signinOpener = from || document.activeElement;
    // Place it before opening: showModal focuses inside the dialog at once, and in Disco's tall frame a dialog still
    // centred in the frame would make Disco scroll to it. Before the frame knows what's on screen, use its top.
    placeModal(d); if (EMBED && !onScreen && d.style) { d.style.marginTop = '24px'; d.style.marginBottom = 'auto'; }
    d.showModal(); placeModal(d);
  }
  setTimeout(() => (EMBED && document.getElementById('signin-browser-link') || document.getElementById('signin-name'))?.focus({ preventScroll: true }), 0); // in Disco the browser option comes first
}
function closeSignin(restore = true) {
  const d = signinDialog(); if (!d || !d.open) return;
  if (!restore) signinOpener = null;
  d.close();
}
// Landing-page dialogs (Member sign in, Pitch an idea): Tab stays inside, and a click on the backdrop closes it.
function trapTab(d) {
  d.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...d.querySelectorAll('button,input,a[href],select,textarea')].filter(x => !x.disabled && x.offsetParent !== null && x.tabIndex >= 0);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
function closeOnBackdrop(d) {
  d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });
}
function setupSignin() {
  const d = signinDialog(); if (!d) return;
  const nb = document.getElementById('signin-browser'), nl = document.getElementById('signin-browser-link');
  if (nb && EMBED) { nb.hidden = false; if (nl) nl.href = standaloneSignin(); }
  d.querySelector('[data-signin-close]').onclick = () => d.close();
  trapTab(d);
  d.addEventListener('close', () => { const back = signinOpener; signinOpener = null; if (back && back.isConnected && back.offsetParent !== null) back.focus({ preventScroll: true }); });
  closeOnBackdrop(d);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href="#mentor-signin"]');
    if (!a || !LOCKED() || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); document.getElementById('nav-menu')?.hidden === false && document.getElementById('menu-btn')?.click();
    openSignin('', a.closest('#nav-menu') ? document.getElementById('menu-btn') : a);
  });
  if (LOCKED() && location.hash === '#mentor-signin') openSignin();
}
/* Landing page odds and ends: the sticky header's height (it grows with larger text), a brief heading tint where
   the hero and route links land. (The pitch form opens in its own dialog: setupPitchDialog.) */
function setupLanding() {
  const head = document.querySelector?.('.site-header'), root = document.documentElement;
  const fit = () => { // a header taller than a fifth of the screen (very large text) scrolls away instead of sticking
    if (!head) return; head.classList.remove('is-tall'); const tall = head.offsetHeight > innerHeight * 0.2; head.classList.toggle('is-tall', tall);
    root.style.setProperty('--header-h', (tall || document.body.classList.contains('embed') ? 0 : head.offsetHeight) + 'px');
  };
  fit(); if (typeof ResizeObserver !== 'undefined' && head) new ResizeObserver(fit).observe(head); addEventListener('resize', fit);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (!a.closest('.hero') || reduceMotion()) return;
    const h = document.getElementById(id)?.querySelector('h2'); if (!h) return;
    clearTimeout(h.arriveTimer); h.classList.remove('arrive');
    setTimeout(() => { h.classList.add('arrive'); h.arriveTimer = setTimeout(() => h.classList.remove('arrive'), 450); }, 350);
  });
}
function askSignin(note = 'Sign in as a creator to do that.') {
  const box = document.getElementById('mentor-signin');
  if (!box) { // Idea Bank or B-roll page: point to the landing page, where anyone can pitch or sign in
    if (!modal.open) opener = document.activeElement; title.textContent = 'Creators Club members only';
    body.innerHTML = `<p>${escapeHTML(note)} Anyone can still pitch an idea, no password needed.</p><div class="button-row"><a class="button" href="${escapeHTML(pageUrl('index.html'))}#squad-pitch">Pitch an idea</a><a class="button secondary" href="${escapeHTML(pageUrl('index.html'))}#mentor-signin">Sign in</a><button class="button secondary" type="button" data-action="apply">Apply to join</button></div>`;
    return showModal();
  }
  openSignin(note);
}
function showGate(note = '') {
  if (!document.body || !document.body.append || document.getElementById('gate')) return;
  document.body.classList.toggle('embed', EMBED);
  const gate = document.createElement('div'); gate.id = 'gate'; gate.setAttribute('role','dialog'); gate.setAttribute('aria-modal','true'); gate.setAttribute('aria-labelledby','gate-title');
  gate.innerHTML = `<form class="gate-card" id="gate-form" novalidate>
    <img class="gate-logo" src="https://cdn.prod.website-files.com/5f4a9ffd91010361e130f380/68407ea76a2d0b8be6420f9e_Tot-Squad-Logo-NEW-REG.png" alt="Tot Squad">
    <h1 id="gate-title">Creators Club</h1>
    <p>This page is for Tot Squad creators. Sign in with your full name and password. First time? Use the creator password from Sarah or Taylor.</p>
    ${EMBED ? browserSigninHTML('Sign in in your browser', 'Opens the full Creators Club page, where your password manager can save and fill your password.', 'Or sign in here') : ''}
    <label for="gate-name">Your full name</label>
    <input id="gate-name" name="username" type="text" autocomplete="username" autocapitalize="words" maxlength="80" placeholder="First and last name">
    <label for="gate-key">Password</label>
    <input id="gate-key" name="password" type="password" autocomplete="current-password" required>
    <button class="button" type="submit" id="gate-go">Come in</button>
    <p class="gate-note" id="gate-note" role="alert">${escapeHTML(note)}</p>
    <a class="gate-back" href="${escapeHTML(pageUrl('index.html'))}">Back to the Creators Club</a>
  </form>`;
  document.body.append(gate);
  const input = gate.querySelector('#gate-key');
  setTimeout(() => (EMBED && gate.querySelector('[data-signin-browser]') || (gate.querySelector('#gate-name').value ? input : gate.querySelector('#gate-name'))).focus(), 0); // in Disco the browser option comes first
  passwordForm(gate.querySelector('#gate-form'), input, gate.querySelector('#gate-note'), gate.querySelector('#gate-go'), 'Come in', gate.querySelector('#gate-name'));
}
// Signed-out visitors on the landing page: actions other than sharing a published Reel, casting calls (and who sent footage) ask for the password.
// The public guides and the B-roll toolkit's three resources (Dec 2026) are open to everyone too.
document.addEventListener('click', e => {
  if (!OPEN_PAGE() || !LOCKED()) return;
  const a = e.target.closest && e.target.closest('[data-action],[data-reel]');
  const brollUpload = a && a.dataset.action === 'upload' && (a.dataset.dest === 'broll' || a.dataset.dest === 'photos'); // anyone can send B-roll or photos
  if (a && !brollUpload && !['reel-share','apply','cast','cast-videos',...PUBLIC_GUIDES,...Object.keys(BT_PANELS)].includes(a.dataset.action)) { e.preventDefault(); e.stopImmediatePropagation(); askSignin(); }
}, true);
sharedHeader();
setupMenu();
setupBell();
watchScreen();
// A device still signed in with the shared creator password: it no longer signs anyone in, so set up your own password.
let movingKey = '';
{ const k = storageGet(MENTOR_KEY); if (GATE_ON() && k && !/^acct\./.test(k) && !storageGet(COORD_CODE_KEY)) { movingKey = k; mentorMemory = ''; try { localStorage.removeItem(MENTOR_KEY); } catch (e) {} document.documentElement?.classList?.remove('unlocked'); } }
if (!GATE_ON() || mentorKey()) { unlock(); renderContent(); loadIdeas(); loadActivity(); if (LANDING() && /^#(mentor-signin|squad-pitch|guides)$/.test(location.hash)) goToDashboard(); }
else if (LANDING()) { renderContent(); setupSquadPitch(); setupSquadToggle(); setupSignin(); const f = document.getElementById('signin-form'); passwordForm(f, f.querySelector('#signin-key'), f.querySelector('#signin-note'), f.querySelector('#signin-go'), 'Sign in', f.querySelector('#signin-name')); }
else if (OPEN_PAGE()) renderContent();
else showGate();
if (LANDING()) setupLanding();
loadBios(); loadClaims(); loadCalls();
if (typeof addEventListener === 'function') addEventListener('hashchange', openFromHash);
if (typeof addEventListener === 'function') addEventListener('hashchange', () => { if (has('#photo-grid') && photoState === 'done') sbFollow(location.hash); }); // Photo Bucket: a chapter or section link
openFromHash(); // a public casting call (index.html#call=…) opens right away; ideas wait for the Idea Bank to load
if (movingKey) isSharedPassword(movingKey).then(r => { if (r.shared) openAccountSetup(movingKey, storageGet(UPLOAD_NAME_KEY) || '', true); }).catch(() => {});
