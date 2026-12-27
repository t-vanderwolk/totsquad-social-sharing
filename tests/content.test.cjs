// Render/eligibility tests. Fixtures here are test-only and never deployed.
const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const root = require('node:path').join(__dirname, '..');
const { validate, load: loadReal } = require('../scripts/validate-content.cjs');

// Dec 11, 2026: Meet the Squad, Part 2 was posted and its call closed, so content.js has no open legacy call left that
// these tests were written around. FIXTURE_LEGACY_CALL is that call exactly as it ran (test-only, never deployed), and
// legacyState() puts it back where it was, so the open-call, casting-card and upload tests keep their full coverage.
// bootReal() and loadReal() use content.js as it is; the real-content checks below use them.
const FIXTURE_LEGACY_CALL = { id: 'meet-the-squad-part-2', title: 'Meet the Squad, Part 2: Pass the Toy', status: 'casting', lead: 'Kristin',
      description: 'Welcome to our newest specialists! Introduce yourself by passing the sunshine toy, just like the original Meet the Squad.',
      instructions: 'A short clip: catch the sunshine toy, smile for a second, and pass it the other way. No talking needed.',
      thumbnail: 'images/meet-the-squad.jpg', exampleReelUrl: 'https://www.instagram.com/reel/DdxH92sTWXo/',
      exampleVideo: '1CI722UvOi9-u6rZifKCfsSxocN2J4JJc', // the example clip (Intro - Pass the Toy folder), open to every specialist
      // Casting card: no preview image (Taylor, Dec 5, 2026). cardArt without a photo means none; the thumbnail stays for other views.
      cardArt: { art: 'passToy', tint: 'plum', steps: ['Catch', 'Smile', 'Pass'] },
      submissionDeadline: '', discussionUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?streamMsgId=44d569be-13ea-47f5-b927-749d09323ad0-HDjH-thn3qn3ddof_GUCA',
      publishedReelUrl: '', participatingSpecialists: [],
      // Open call: anyone can send a video from the casting card, no password (also listed in OPEN_CASTING in the script).
      openCall: {
        toy: { name: 'Sun Plush Stuffed Animal – Yellow – Cloud Island™', note: 'The little yellow sun with arms and legs, about 6.5" tall and about $10. Look in the Cloud Island baby toys.',
          item: '92401823', url: 'https://www.target.com/p/sun-plush-stuffed-animal-yellow-cloud-island-8482/-/A-92401823', photo: 'images/meet-the-squad.jpg' },
        steps: [
          'Prop your phone up vertically (9:16) at chest height, in good light. The baby aisle makes a great backdrop.',
          'Start with your hands empty, then catch the sun as it comes in from one side of the frame, like someone just passed it to you.',
          'Hold it and smile at the camera for a second. No talking needed.',
          'Pass it the other way, out the opposite side of the frame.',
          'Keep it to about 5 seconds. Film two or three takes and send your favorite.'
        ],
        dont: 'No music or text on the video, and keep shoppers’ and babies’ faces out of the shot.'
      } };
function legacyState(H) {
  H.completedCollaborations = H.completedCollaborations.filter(p => p.id !== FIXTURE_LEGACY_CALL.id);
  H.activeCollaborations = [JSON.parse(JSON.stringify(FIXTURE_LEGACY_CALL)), ...H.activeCollaborations.filter(p => p.id !== FIXTURE_LEGACY_CALL.id)];
  H.contentCalendar = (H.contentCalendar || []).map(r => r && r.project === FIXTURE_LEGACY_CALL.id ? { ...r, status: 'casting' } : r);
  return H;
}
const load = () => legacyState(loadReal());
let REAL_CONTENT = false;

// Made-up ideas for the Idea Bank tests (real ideas are private and never in this public repo).
const FIXTURE_IDEAS = [
  { id: 'fx-registry', title: 'Fixture Registry Idea', series: 'registry', credit: ['Taylor'], date: '2026-10-10', summary: 'A made-up registry idea for tests.', titleNote: 'Working title.' },
  { id: 'fx-game', title: 'Fixture Game Show', series: 'game-shows', credit: ['Taylor'], date: '2026-09-02', summary: 'A made-up game show for tests.' },
  { id: 'fx-reel', title: 'Fixture Reel Idea', series: 'reels', credit: ['Kristin'], date: '', summary: 'A made-up Reel idea for tests.' },
  { id: 'fx-hub', title: 'Fixture Hub Idea', series: 'hub', credit: ['Lora'], date: '2026-09-25', summary: 'A made-up hub idea for tests.' }
];
function boot(config, storageFailure = false, stored = new Map([['totsquad-mentor-key','acct.testaccount1.testsecretsecretsecretsecret'],['totsquad-account-name','Taylor Vanbrook'],['totsquad-account-claim','Taylor']]), hash = '') {
  const elements = new Map();
  const el = id => { if (!elements.has(id)) elements.set(id, { innerHTML: '', textContent: '', hidden: false, addEventListener() {}, classList: { toggle() {} }, replaceChildren() {}, showModal() { this.open = true; } }); return elements.get(id); };
  const storage = { getItem(k) { if (storageFailure) throw Error('blocked'); return stored.get(k) ?? null; }, setItem(k, v) { if (storageFailure) throw Error('blocked'); stored.set(k, String(v)); }, removeItem(k) { if (storageFailure) throw Error('blocked'); stored.delete(k); } };
  const ctx = vm.createContext({ window: {}, document: { querySelector: el, querySelectorAll: () => [], body: { classList: { toggle() {} } }, addEventListener() {} }, URL, URLSearchParams, location: { search: '?embed=1', hash }, Intl, Date, Map, Set, console, localStorage: storage, FormData: class { constructor(form) { return form.formData || []; } } });
  vm.runInContext(fs.readFileSync(root + '/content.js', 'utf8'), ctx);
  ctx.window.HUB_CONTENT.ideas = FIXTURE_IDEAS.map(i => ({ ...i })); // the real Idea Bank lives in a private sheet
  if (!REAL_CONTENT) legacyState(ctx.window.HUB_CONTENT);
  if (config) Object.assign(ctx.window.HUB_CONTENT, config);
  vm.runInContext(fs.readFileSync(root + '/script.js', 'utf8'), ctx);
  return { ctx, run: s => vm.runInContext(s, ctx), html: id => el(id).innerHTML, el };
}

function bootReal(...a) { REAL_CONTENT = true; try { return boot(...a); } finally { REAL_CONTENT = false; } }

// Real content renders its empty and placeholder states honestly.
let t = bootReal();
assert.doesNotMatch(t.html('#casting-projects'), /Meet the Squad, Part 2|data-project="meet-the-squad-part-2"/); // posted Dec 10: its call is closed
assert.match(t.html('#casting-projects'), /Tot Squad Round Up: Point &amp; Answer/); // the other legacy call is still open
assert.match(t.html('#casting-projects'), /Led by<\/dt><dd>Kristin/);
assert.match(t.html('#casting-projects'), /data-watch-open[^>]*>Watch an example<\/button>/); // the card's example clip, played in the app
assert.match(t.html('#casting-projects'), /class="badge who who-(open|member)"/); // who can join, in words
assert.match(t.html('#project-gallery'), /Meet the Squad/);
assert.doesNotMatch(t.html('#project-gallery'), /Details coming/);
assert.equal((t.html('#project-gallery').match(/>Watch ↗</g) || []).length, 8); // eight verified Reels
{ // Dec 23, 2026: the Graduation Edition and ’Twas the Night Before Welcome Hours, each with its own cover and post link
  const card = title => t.html('#project-gallery').split('<article').find(a => a.includes(title)) || '';
  const grad = card('Meet the Squad: Graduation Edition'), twas = card('Twas the Night Before Welcome Hours');
  assert.match(grad, /href="https:\/\/www\.instagram\.com\/p\/DhTHiUYAYMh\/"[^>]*>Watch ↗<\/a>/);
  assert.match(grad, /images\/graduation-edition\.jpg/);
  assert.match(twas, /href="https:\/\/www\.instagram\.com\/p\/DhTwZvhvV0r\/"[^>]*>Watch ↗<\/a>/);
  assert.match(twas, /images\/twas-the-night-before\.jpg/);
  [grad, twas].forEach(c => { assert.match(c, /Contributor credits to come\./); assert.match(c, /data-action="reel-share"/); });
}
{ // What Happens in the Baby Concierge (Dec 16, 2026): its own cover, post link and the six caption credits, in order
  const card = t.html('#project-gallery').split('<article').find(a => /What Happens in the Baby Concierge/.test(a)) || '';
  assert.match(card, /href="https:\/\/www\.instagram\.com\/p\/DhBP-FhxY2n\/"[^>]*>Watch ↗<\/a>/);
  assert.match(card, /images\/baby-concierge\.jpg/);
  assert.match(card, /Featuring Taylor, Melissa, Kristin, Lora, Aly, Atiba</);
  assert.match(card, /data-action="reel-share" data-project="baby-concierge"/);
}
{ // Meet the Squad, Part 2 (Dec 11, 2026): published with its direct Instagram link and the credits confirmed from its caption
  const card = t.html('#project-gallery').split('<article').find(a => /Meet the Squad, Part 2: Pass the Toy/.test(a)) || '';
  assert.match(card, /href="https:\/\/www\.instagram\.com\/p\/DgyB-c1ht5f\/"[^>]*>Watch ↗<\/a>/);
  assert.match(card, /Featuring Lindsay, Kaylee, Amy, Sarah, Kristin, Jessica, Lora, Melissa, Vi, Samantha, Atiba, Taylor</);
  assert.match(card, /data-action="reel-share" data-project="meet-the-squad-part-2"/);
  assert.doesNotMatch(card, /call-videos|cast-videos/); // signed out: no media line
  const real = loadReal(), ids = list => list.map(p => p.id);
  assert.ok(!ids(real.activeCollaborations).includes('meet-the-squad-part-2') && ids(real.completedCollaborations).includes('meet-the-squad-part-2')); // moved, not copied
  assert.equal(real.completedCollaborations.filter(p => p.id === 'meet-the-squad-part-2').length, 1);
  assert.ok(!real.completedCollaborations.find(p => p.id === 'meet-the-squad-part-2').openCall); // no send flow on a finished call
  assert.equal(real.contentCalendar.find(r => r.project === 'meet-the-squad-part-2').status, 'posted');
  assert.equal(real.callExamples['call-mxanhvqauyl9'], 'https://www.instagram.com/reel/DWJfbHcE6iN/?jplx=emc2a3FyZTliNHRn'); // Graduation Edition unchanged
  assert.equal(t.run("openProjects().some(p => p.id === 'meet-the-squad-part-2')"), false);
  assert.ok(!validate(real).length);
}
assert.match(t.html('#project-gallery'), /src="images\/meet-the-squad\.jpg"/); // local cover images allowed
assert.equal(t.run("imageUrl('images/../x.jpg')"), ''); // but only plain files in images/
assert.equal(t.run("imageUrl('javascript:alert(1)')"), '');
assert.doesNotMatch(t.html('#idea-grid'), /Pass-the-item intro|>Tot Squad Round Up<|Day in the life/); // published ideas leave the Idea Bank
assert.match(t.html('#idea-grid'), /class="idea-art"><svg/); // series illustration
assert.equal(t.el('#production').hidden, true); // empty production board stays hidden
assert.doesNotMatch(t.html('#resource-links'), /aria-disabled="true"/); // no unconfigured placeholder links
assert.match(t.html('#idea-grid'), /Fixture Registry Idea/);
assert.match(t.html('#idea-filters'), /aria-pressed="true"/);
assert.match(t.html('#squad-grid'), /Kristin/);
assert.match(t.html('#squad-grid'), /class="bio"[^>]*>Mom of three in Holly Springs/);
assert.doesNotMatch(t.html('#squad-grid'), /class="tags"/); // no idea tags on squad cards
assert.equal((t.html('#squad-grid').match(/class="region region-/g) || []).length, 10); // every specialist has a region
assert.match(t.html('#week-events'), /Every Thursday/);
assert.match(t.html('#week-events'), /Dates to come/);
assert.match(t.html('#production-board'), /Nothing in production yet/);
assert.match(t.html('#ways'), /engagement pact/i);
assert.equal(t.el('#welcome').hidden, false);

// Filtering the Idea Bank.
t.run("ideaFilter='registry';renderIdeas()");
assert.match(t.html('#idea-grid'), /Fixture Registry Idea/);
assert.doesNotMatch(t.html('#idea-grid'), /Fixture Game Show/);
t.run("ideaFilter='missing';renderIdeas()");
assert.match(t.html('#idea-grid'), /Fixture Game Show/); // unknown filter falls back to all
t.run("content.ideas[1].stage='casting'");
// My work (My ideas until Dec 8, 2026): your ideas by stage, your casting calls, drafts on this device.
t.run("openPanel('my-ideas')"); { const m = t.html('#modal-body');
  assert.match(m, /every Idea Bank idea credited to you or led by you/); assert.equal(t.run('title.textContent'), 'My work'); assert.match(m, /Fixture Registry Idea/); assert.doesNotMatch(m, /Fixture Hub Idea/);
  assert.match(m, /<span class="stage stage-casting">Casting<\/span>/); assert.match(m, /You haven’t posted a casting call yet/); assert.match(m, /No unsent drafts/); }
t.run("persistDraft('pitch',{title:'Half-baked idea'});openPanel('my-ideas')"); assert.match(t.html('#modal-body'), /Half-baked idea/);
assert.match(t.html('#resource-links'), /data-action="my-ideas"[\s\S]*?My work/); assert.doesNotMatch(t.html('#resource-links'), /My drafts|>My ideas</); // Dec 8, 2026: the tile is My work

// Recurring events land on the right weekday, today or later.
const next = t.run('nextOccurrence(4)');
assert.equal(new Date(next + 'T12:00:00Z').getUTCDay(), 4);
assert.ok(next >= t.run('today()'));

// Escaping and URL safety in every configurable section.
const project = { id: 'fixture', title: 'Fixture <script>', description: 'Testing only', status: 'casting', thumbnail: 'javascript:alert(1)', submissionDeadline: '2099-01-01', instructions: 'Record a short tip', discussionUrl: 'https://example.com/discussion', publishedReelUrl: '', participatingSpecialists: [] };
t = boot({ activeCollaborations: [project], completedCollaborations: [], upcomingDeadlines: [{ id: 'bad', title: 'Invalid', date: '2026-99-99' }] });
assert.match(t.html('#casting-projects'), /Fixture &lt;script&gt;/);
assert.match(t.html('#casting-projects'), /Record a short tip/);
assert.doesNotMatch(t.html('#casting-projects'), /src="javascript:/);
assert.match(t.html('#deadlines'), /2099/);
assert.doesNotMatch(t.html('#deadlines'), /Invalid/);

t = boot({ ideas: [{ id: 'x', title: '<b>Fixture</b>', series: 'reels', credit: ['Tester'] }], featuredSpecialists: [{ name: 'Tester', bio: '<b>Fixture</b> bio', photo: 'javascript:alert(1)' }] });
assert.match(t.html('#idea-grid'), /&lt;b&gt;Fixture/);
assert.match(t.html('#squad-grid'), /&lt;b&gt;Fixture/);
assert.doesNotMatch(t.html('#squad-grid'), /javascript:/);

// Production board.
t = boot({ activeCollaborations: [{ ...project, status: 'filming' }] });
assert.match(t.html('#production-board'), /Filming/);
assert.match(t.html('#production-board'), /Fixture &lt;script&gt;/);

// Eligibility.
t = boot({ activeCollaborations: [{ ...project, submissionDeadline: '2000-01-01' }] });
assert.equal(t.run('openProjects().length'), 0);
t = boot({ completedCollaborations: [{ ...project, status: 'published' }] });
assert.equal(t.run('publishedProjects().length'), 0);
t = boot({ completedCollaborations: [{ ...project, status: 'published', publishedReelUrl: 'https://example.com/reel' }] });
assert.equal(t.run('publishedProjects().length'), 1);
assert.match(t.html('#project-gallery'), />Watch ↗</);

// Drafts: share download only lists fields that exist in the form.
t = boot();
assert.doesNotMatch(t.run("draftText('share',{tone:'Warm invitation'})"), /Public link/);
assert.match(t.run("draftText('pitch',{title:'T',basedOn:'fx-registry'})"), /Building on: Fixture Registry Idea/);

// Storage blocked.
t = boot(null, true);
assert.equal(JSON.stringify(t.run("loadDraft('pitch')")), '{}');
assert.match(t.el('#status').textContent, /storage is unavailable/);
assert.equal(t.run("publicUrl('javascript:alert(1)')"), '');
assert.equal(t.run("dateValid('2026-02-30')"), false);

// Content validation: real content passes, broken content is caught.
assert.deepEqual(validate(load()), []);
const broken = validate({ ...load(), ideas: [{ id: 'a', title: 'A', series: 'nope', date: '2026-02-30' }, { id: 'a', title: 'B', series: 'reels' }], completedCollaborations: [{ id: 'p', title: 'P', status: 'published', participatingSpecialists: [], ideaId: 'zzz' }] });
for (const pattern of [/series "nope"/, /not a real/, /duplicate id/, /no publishedReelUrl/, /does not match an idea/]) assert.ok(broken.some(e => pattern.test(e)), 'expected error ' + pattern);

console.log('PASS: empty states, Idea Bank + filters, squad credits, weekly events, production board, escaping, safe URLs, eligibility, drafts, storage fallback, content validation');

// Upload guidance, safe Disco fallback and autosave (ported from the Nov 18 GitHub updates).
t = boot();
assert.match(t.run('submissionHelp()'), /data-action="upload" data-dest="collab"/); // upload form is on
assert.match(t.run('submissionHelp()'), /Folder instructions in Disco/);
assert.match(t.html('#resource-links'), /data-action="upload" data-dest="collab"/); assert.doesNotMatch(t.html('#resource-links'), /drive\.google|target="_blank"/); // Toolkit stays in the app
t = boot({ uploadEndpoint: '', submissionFolderUrl: 'javascript:alert(1)', submissionInstructionsUrl: 'javascript:alert(1)' });
assert.equal(t.run('submissionHelp()'), '');

const stored = new Map();
t = boot(null, false, stored);
t.el('#flow-form').formData = [['title', 'A useful idea'], ['idea', 'Draft details']];
t.run("activeFlow = 'pitch'; draftDirty = true; stash()");
assert.equal(JSON.parse(stored.get('totsquad-pitch-v2')).title, 'A useful idea');
assert.ok(JSON.parse(stored.get('totsquad-pitch-v2'))._savedAt);
assert.match(t.el('#status').textContent, /saved on this device/);
t.el('#flow-form').formData = [['title', 'Changed but not edited']];
t.run('stash()'); // nothing new typed, nothing rewritten
assert.equal(JSON.parse(stored.get('totsquad-pitch-v2')).title, 'A useful idea');
t = boot(null, false, stored); // new page load recovers the draft
assert.equal(t.run("loadDraft('pitch').title"), 'A useful idea');
t = boot(null, true); // blocked storage keeps an in-memory draft
t.el('#flow-form').formData = [['title', 'Session only']];
t.run("activeFlow = 'pitch'; draftDirty = true; stash()");
assert.equal(t.run("loadDraft('pitch').title"), 'Session only');
assert.match(t.el('#status').textContent, /page session/);

// Instagram handles: normalized, linked, escaped; bad values dropped and caught by the validator.
t = boot({ featuredSpecialists: [{ name: 'Tester', instagram: '@tot.squad_test' }, { name: 'Other', instagram: 'https://www.instagram.com/other.handle/?hl=en' }, { name: 'Bad', instagram: '"><script>' }] });
assert.match(t.html('#squad-grid'), /href="https:\/\/www\.instagram\.com\/tot\.squad_test\/"/);
assert.match(t.html('#squad-grid'), /@other\.handle/);
assert.doesNotMatch(t.html('#squad-grid'), /<script>/);
assert.ok(validate({ ...load(), featuredSpecialists: [{ name: 'Bad', instagram: 'not a handle!' }] }).some(e => /Instagram handle/.test(e)));

// Leader spotlight.
t = boot();
assert.match(t.html('#squad-grid'), /Tot Squad CEO/);
assert.match(t.html('#squad-grid'), /AKA The Queen/);
assert.match(t.html('#squad-grid'), /instagram\.com\/jenbsaxton\//);
assert.equal((t.html('#squad-grid').match(/>Jen</g) || []).length, 1); // Jen only as the leader card
t = boot({ leader: null });
assert.doesNotMatch(t.html('#squad-grid'), /Leader spotlight/);

// Reels tracker link and content calendar: Resources opens them on the Reels page (its board and calendar views,
// tested below). Release 2 (Dec 9, 2026) retired the old tracker, calendar and brief panels nothing linked to any more.
t = boot();
assert.match(t.html('#resource-links'), /reels\.html\?view=calendar/); assert.match(t.html('#resource-links'), /reels\.html\?view=board/);
for (const gone of ['openTracker', 'openCalendar', 'openBrief', 'trackerRow', 'calendarRow']) assert.equal(t.run(`typeof ${gone}`), 'undefined', gone);
t.run("title.textContent = 'before'; openPanel('tracker'); openPanel('calendar'); openPanel('brief', { doc: 'x', project: 'y' })"); assert.equal(t.run('title.textContent'), 'before'); // the old actions open nothing
assert.doesNotMatch(require('node:fs').readFileSync(root + '/script.js', 'utf8'), /data-action="(tracker|calendar|brief)"/); // and nothing links to them
assert.ok(validate({ ...load(), contentCalendar: [{ title: 'X', status: 'someday' }] }).some(e => /must be posted/.test(e)));

// Hub links: open inside Disco when embedded (tests boot with ?embed=1), new tab otherwise.
t = boot();
assert.match(t.html('#week-events'), /href="https:\/\/tot-squad-hub\.disco\.co\/events-calendar" target="_top"/);
assert.doesNotMatch(t.html('#resource-links'), /Squad Cup|canva\.com|Referral/); // Disco's sidebar covers these
assert.equal((t.html('#hero-reels').match(/class="hero-reel/g) || []).length, 3); // hero shows three real covers

// Share on a published Reel: link + Copy link + caption.
t = boot();
assert.match(t.html('#project-gallery'), /data-action="reel-share" data-project="meet-the-squad"/);
t.run("openPanel('reel-share',{project:'meet-the-squad'})");
assert.match(t.html('#modal-body'), /value="https:\/\/www\.instagram\.com\/reel\/DdxH92sTWXo\/"/);
assert.match(t.html('#modal-body'), /Copy link/);
assert.match(t.html('#modal-body'), /Copy caption/);
t.run("openPanel('reel-share',{project:'not-published'})"); // unknown ids do nothing

// B-roll library. Signed in: folders and clips come live from the approved Drive folders. Signed out: public preview stills, no Drive links.
const LIVE = { ok: true, total: 3, libraryUrl: 'https://drive.google.com/drive/folders/lib', folders: [
  { name: 'Sarah', url: 'https://drive.google.com/drive/folders/sarah', count: 2, clips: [
    { id: 'sv1', title: 'Bugaboo fold <b>', category: 'strollers', url: 'https://drive.google.com/file/d/sv1/view', thumbnail: 'https://lh3.googleusercontent.com/t1=s400', length: '0:09' },
    { id: 'sv2', title: 'Vista uppababy fold & walk', category: 'strollers', url: 'https://drive.google.com/file/d/sv2/view', thumbnail: '', length: '' }] },
  { name: 'Taylor', url: 'https://drive.google.com/drive/folders/taylor', count: 1, clips: [{ id: 'tv', title: 'Lost', category: 'other', url: 'javascript:alert(1)', thumbnail: '', length: '0:21' }] },
  { name: 'Pat', url: 'https://drive.google.com/drive/folders/p', count: 0, clips: [] }] };
t = boot();
// While the library loads, nothing claims to be empty and no clips or counts show yet.
t.run("brollState='loading'; renderBroll()");
assert.match(t.html('#broll-folders'), /Loading the latest clips from Drive/); assert.match(t.html('#broll-folders'), /Loading clips…/); assert.doesNotMatch(t.html('#broll-folders'), /0 clips/);
assert.equal(t.html('#broll-grid'), ''); assert.equal(t.html('#broll-filters'), '');
t.run("brollPerson='Sarah'; renderBroll()"); assert.equal(t.html('#broll-grid'), ''); assert.doesNotMatch(t.html('#broll-folders'), /0 clips/); t.run("brollPerson=''");
// A failed load says so, offers a retry, and the page keeps working.
t.run("brollState='failed'; renderBroll()"); assert.match(t.html('#broll-folders'), /couldn’t load from Drive/); assert.match(t.html('#broll-folders'), /data-broll-retry/); assert.match(t.html('#broll-add'), /data-dest="broll"/);
t.run("brollState='signin'; renderBroll()"); assert.match(t.html('#broll-folders'), /sign-in has expired/);
// Loaded (Dec 2026, shot first): every approved clip in one grid under All, the B-roll toolkit's six shot categories
// with live counts (always all six), and a credit on every card. Specialists stay a second way in, folded away.
t.run(`brollLive = ${JSON.stringify(LIVE)}; brollState='done'; renderBroll()`);
const brollChips = h => [...h.matchAll(/data-broll="([^"]+)" aria-pressed="(true|false)">([^<]+) <span class="count">(\d+)/g)].map(m => [m[1], m[3].trim(), +m[4]]);
assert.deepEqual(brollChips(t.html('#broll-filters')), [['all', 'All', 3], ['bt-c1', 'Set the scene', 0], ['bt-c2', 'Baby gear in action', 2], ['bt-c3', 'It’s all in the details', 0], ['bt-c4', 'Show your personality', 0], ['bt-c5', 'Behind the scenes', 0], ['bt-c6', 'Behind the screen', 0]]);
assert.match(t.html('#broll-filters'), /data-broll="all" aria-pressed="true"/); assert.doesNotMatch(t.html('#broll-filters'), /unsorted|Other footage/); // Not sorted yet is for coordinators
assert.equal((t.html('#broll-grid').match(/<article class="clip-card/g) || []).length, 3); // All: every folder at once
assert.match(t.html('#broll-grid'), /<h3>Bugaboo fold &lt;b&gt;<\/h3><p>Baby gear in action · shot by Sarah<\/p>/);
assert.match(t.html('#broll-grid'), /<h3>Lost<\/h3><p>Not sorted yet · shot by Taylor<\/p>/); // no rule places it: still listed, never forced into a category
assert.deepEqual([...t.html('#broll-folders').matchAll(/data-broll-folder="([^"]+)"/g)].map(m => m[1]), ['Sarah', 'Taylor', 'Pat']);
assert.match(t.html('#broll-folders'), /<details class="broll-people" id="broll-people"><summary>Browse by Specialist <span class="count">3<\/span>/); // folded away
assert.match(t.html('#broll-folders'), /Sarah<\/strong><small>2 clips/); assert.match(t.html('#broll-folders'), /Pat<\/strong><small>0 clips/);
assert.match(t.el('#broll-summary').textContent, /3 clips in the library/);
assert.match(t.html('#broll-folders'), /images\/squad-sarah\.jpg/); // her Meet the Squad photo
assert.match(t.html('#broll-folders'), /folder-avatar" aria-hidden="true">P/); // no photo: the initial
assert.match(t.html('#broll-grid'), /href="https:\/\/drive\.google\.com\/file\/d\/sv1\/view"[^>]*>Open in Drive/); assert.match(t.html('#broll-grid'), /data-copy="https:\/\/drive\.google\.com\/file\/d\/sv1\/view"/);
assert.match(t.html('#broll-grid'), /src="https:\/\/lh3\.googleusercontent\.com\/t1=s400"[^>]*loading="lazy"[^>]*referrerpolicy="no-referrer"/); assert.match(t.html('#broll-grid'), /data-art="stroller"/);
assert.doesNotMatch(t.html('#broll-grid'), /javascript:/); // a bad link never shows
t.run("brollPerson='Sarah';renderBroll()");
assert.match(t.html('#broll-grid'), /Bugaboo fold &lt;b&gt;/); assert.match(t.html('#broll-grid'), /Vista uppababy fold &amp; walk/); assert.doesNotMatch(t.html('#broll-grid'), /<h3>Lost/);
assert.equal(brollChips(t.html('#broll-filters'))[0][2], 2); // counts follow the chosen Specialist
assert.match(t.html('#broll-folders'), /href="https:\/\/drive\.google\.com\/drive\/folders\/sarah"[^>]*>Open folder in Drive/); assert.match(t.html('#broll-folders'), /data-broll-folder="">← Everyone’s clips/);
assert.match(t.html('#broll-folders'), /<details class="broll-people" id="broll-people">/); // folded: her clips come straight after her name
t.run("brollPeopleOpen = true; brollPerson = ''; renderBroll()"); assert.match(t.html('#broll-folders'), /id="broll-people" open>/); // stays open while browsing
t.run("brollPeopleOpen = false; brollPerson = 'Sarah'; renderBroll()");
assert.match(t.el('#broll-access').innerHTML, /open it in Drive or contact Sarah or Taylor/);
t.run("brollPerson='Pat';renderBroll()"); assert.match(t.html('#broll-grid'), /No approved clips here yet/);
t.run("brollPerson='Sarah';brollFilter='nursery';renderBroll()"); assert.match(t.html('#broll-grid'), /Bugaboo/); assert.equal(t.run('brollFilter'), 'all'); // an old or unknown filter falls back to All
t.run("brollFilter='unsorted';renderBroll()"); assert.equal(t.run('brollFilter'), 'all'); // Not sorted yet is a coordinator's view
t.run("brollPerson='';brollFilter='bt-c2';renderBroll()"); assert.equal((t.html('#broll-grid').match(/<article/g) || []).length, 2);
assert.match(t.html('#broll-filters'), /<p class="broll-learn">What to film: <button type="button" class="text-button" data-action="broll-shots" data-part="bt-c2">Baby gear in action in Shots we want<\/button><\/p>/);
t.run("brollFilter='bt-c6';renderBroll()"); assert.match(t.html('#broll-grid'), /No Behind the screen clips yet\./); assert.match(t.html('#broll-grid'), /Virtual Specialists/); assert.match(t.html('#broll-grid'), /data-dest="broll"/); assert.match(t.html('#broll-grid'), /data-part="bt-c6"/);
t.run("brollFilter='all';renderBroll()");
t = boot(); t.run(`brollLive = { ok: true, total: 0, folders: [] }; brollState='done'; renderBroll()`); assert.match(t.html('#broll-folders'), /No folders yet/); assert.equal(t.html('#broll-filters'), '');
// Signed out: the public preview stills only, and no Drive links anywhere (content.js holds none).
{ const out = boot(undefined, false, new Map()); out.run('renderBroll()');
  assert.match(out.html('#broll-add'), /data-action="upload" data-dest="broll"/); // anyone can add footage
  assert.match(out.html('#broll-folders'), /Taylor<\/strong><small>7 clips/); assert.match(out.html('#broll-folders'), /Sarah<\/strong><small>Clips for members/);
  assert.equal((out.html('#broll-grid').match(/<article class="clip-card/g) || []).length, 7); assert.match(out.html('#broll-grid'), /<h3>Inside Target<\/h3><p>Set the scene · shot by Taylor<\/p>/); // the stills name their own shot
  out.run("brollPerson='Taylor';renderBroll()"); assert.match(out.html('#broll-grid'), /Inside Target/);
  // Even if a signed-in answer were somehow present, a signed-out page shows no link, file ID or player.
  out.run(`brollLive = ${JSON.stringify(LIVE)}; brollState='done'; brollPerson=''; renderBroll()`);
  assert.doesNotMatch(out.html('#broll-grid') + out.html('#broll-folders'), /Open in Drive|Open folder in Drive|data-copy|data-watch|drive\.google/);
  assert.match(out.el('#broll-access').innerHTML, /Creators Club members/); }
assert.doesNotMatch(require('node:fs').readFileSync(root + '/content.js', 'utf8').split('brollFolders')[1].split('brollWanted')[0], /drive\.google|url:/); // no Drive links in the public file
console.log('PASS: B-roll: anyone adds, members open and copy');

// Shot-first B-roll library (Dec 2026) against the real inventory: the 81 clip titles in the library on Dec 15, as the
// script tidies them (contributor names here are made up). Counts are worked out, never stored.
{
  const LIB81 = [{"name": "Avery Lane", "titles": ["Baby Concierge · In Store Stroller Demonstration with Shoppers", "HALO · Sleep Sacks and Swaddles Display Pan", "Lalo · Long Sleeve Smock Bibs Shelf Pan", "Personality · Specialist Looking Lost in Target Baby Aisles", "Personality · Specialist Pushing Stroller and Foot Pop", "Strollers · Black Compact Stroller Folding Demo", "Strollers · Black Compact Stroller Unfolding Demo", "Target · Baby Concierge Shirt and Store Entrance Walk", "Target · Store Entrance and Front Aisle Walkthrough", "Target · Stroller Wagons and Travel Systems Display Pan"]}, {"name": "Blair Moss", "titles": ["Baby Jogger · Infant Car Seat Handle and Harness Demo", "Doona · Car Seat Stroller Harness and Handle Demo", "Doona · Car Seat Stroller Maneuvering at Display", "Doona · Car Seat Stroller Removal from Display", "Feeding · Bottles Cups and Breastfeeding Supplies Aisle Pan", "Personality · Specialist Holding Yellow Plush Toy", "Target Baby Concierge · Sign and Stroller Display Walkthrough", "Target Baby Concierge · Sign and Stroller Display Walkthrough · Copy 2", "Target · Baby Boutique UPPAbaby Stokke and Doona Displays Pan", "Target · Specialist Pushing Shopping Cart in Baby Aisle", "UPPAbaby · Stroller and Seat Display Pan", "UPPAbaby · Stroller and Seat Display Pan · Copy 2"]}, {"name": "Cam Reyes", "titles": ["Baby Gear · Bassinet and High Chair Display Pan", "Baby Gear · Infant Swings and Bouncers Display Pan", "Babywearing · Specialist Putting On Crossbody Sling Carrier", "Behind the Scenes · Specialist Arranging Baby Product Shelves", "Car Seats · Convertible Seat Rotation and Adjustment Demo", "Car Seats · Infant Seat Canopy and Handle Demo", "Car Seats · Infant Seat Handle Light Feature Closeup", "Car Seats · SensorSafe Chest Clip and Harness Closeup", "Nursery · Baby Monitor and Sound Machine Display Walkthrough", "Owlet · Specialist Holding Product Box", "Personality · Hands Over Mouth Surprise Reaction", "Personality · Pointing Down Surprise Reaction", "Personality · Pointing Sideways and Looking Over", "Personality · Pointing Up and Smiling", "Personality · Sipping Drink and Side Eye Reaction", "Personality · Specialist Holding Baby Monitor Box and Reacting", "Personality · Specialist Reading Product Information and Reacting", "Personality · Specialist Serious Look at Camera", "Personality · Specialist Smiling and Waving", "Personality · Specialist Steps Into Frame Holding Plush Toy", "Strollers · Black Compact Stroller Fold and Unfold Demo", "Strollers · Compact Stroller Push and Maneuvering Demo", "Strollers · Green Stroller Canopy and Seat Demo", "Strollers · Specialist Adjusting Green Stroller Closeup", "Target Baby Concierge · Aisle Sign and Gear Display Pan", "Target · Baby Boutique Stroller and Car Seat Aisle Wide Shot", "Target · Specialist Walking Through Stroller Display Aisle", "Target · Stroller and Baby Gear Aisle Walkthrough"]}, {"name": "Dana Holt", "titles": ["Diapering · Diapers and Training Pants Aisle Walkthrough", "Feeding · Baby Bibs and Feeding Accessories Display", "Feeding · Breastfeeding and Bottle Supplies Aisle Pan"]}, {"name": "Emery Fox", "titles": ["Strollers · Black Stroller Unfolding Demo", "Strollers · Blue Compact Stroller Fold and Unfold Closeup", "UPPAbaby Ciro · High Chair Tray Removal and Attachment"]}, {"name": "Finn Ortiz", "titles": ["Britax Galaxy360 · Car Seat Rotation Recline and Base Demo", "Britax Galaxy360 · Convertible Car Seat Rotation Side View", "Britax Galaxy360 · Product Sign and Black Friday Price Tag", "Car Seats · Beige Convertible Seat Harness and Headrest Closeup", "Car Seats · Black Infant Seat Handle and Canopy Demo", "Car Seats · Convertible Seat Rotation and Base Demo", "Target Baby Concierge · Counter Sign Closeup and Wide Shot", "Target · Baby Department Aisle Walkthrough", "Travel Systems · Infant Car Seat and Stroller Attachment Demo", "Travel Systems · Specialist Adjusting Infant Seat on Stroller", "UPPAbaby · Stroller Folding and Unfolding Demo", "UPPAbaby · Stroller Seat Removal and Attachment Demo"]}, {"name": "Gray Lee", "titles": ["Strollers · Green Compact Stroller Canopy Extension Closeup", "Strollers · Green Compact Stroller Canopy and Folding Demo"]}, {"name": "Hollis Park", "titles": ["Car Seats · Black Infant Seat Carry Handle and Base Closeup", "Target · Specialist Pushing Travel System Left to Right", "Target · Specialist Pushing Travel System Right to Left", "Target · Specialist Pushing Travel System Right to Left · Alternate Take"]}, {"name": "Indy Shaw", "titles": ["Bugaboo · Stroller Folding and Unfolding Demo", "UPPAbaby Vista · Stroller Fold and Walk Demo"]}, {"name": "Jules Rowe", "titles": ["Baby Care · Skincare and Bath Products Shopping Cart POV", "Bath Time · Baby Bathtubs and Bath Toys Aisle Pan", "Feeding · Breast Pumps and Nursing Supplies Aisle Pan", "Playtime · Baby Activity Toys Shelf Pan", "Target · Holiday Baby Clothing Display Walkthrough"]}];
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const lib = (pub, extra = []) => ({ ok: true, ...(pub ? { public: true } : {}), total: 81 + extra.length, folders: LIB81.map((f, k) => ({ name: pub ? f.name.split(' ')[0] + ' ' + f.name.split(' ')[1][0] + '.' : f.name, ...(pub ? {} : { url: 'https://drive.google.com/drive/folders/fx' + k }), count: f.titles.length,
    clips: f.titles.concat(k === 0 ? extra : []).map((t, n) => ({ title: t, category: 'other', thumbnail: '', length: '0:08', ...(pub ? {} : { id: '1fx' + k + 'x' + n + 'abcdefghijklmnopqrstu', url: 'https://drive.google.com/file/d/fx' + k + n + '/view' }) })) })) });
  const chips = h => Object.fromEntries([...h.matchAll(/data-broll="([^"]+)" aria-pressed="(?:true|false)">[^<]+ <span class="count">(\d+)/g)].map(m => [m[1], +m[2]]));
  const titles = h => [...h.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]);
  const me = boot(); me.run(`brollLive = ${JSON.stringify(lib(false))}; brollState = 'done'; renderBroll()`);
  // Every clip has a place; the counts match the reviewed inventory, and Behind the screen shows at 0.
  assert.deepEqual(chips(me.html('#broll-filters')), { all: 81, 'bt-c1': 30, 'bt-c2': 30, 'bt-c3': 6, 'bt-c4': 13, 'bt-c5': 2, 'bt-c6': 0 });
  const shot = t => me.run(`brollShotLabel(brollShot({ title: ${JSON.stringify(t)} }))`);
  // Taylor's decisions on the four reviewed clips.
  assert.equal(shot('Strollers · Blue Compact Stroller Fold and Unfold Closeup'), 'Baby gear in action'); // a functional adjustment
  assert.equal(shot('Strollers · Specialist Adjusting Green Stroller Closeup'), 'Baby gear in action');
  assert.equal(shot('Strollers · Green Compact Stroller Canopy Extension Closeup'), 'It’s all in the details'); // a feature
  assert.equal(shot('Owlet · Specialist Holding Product Box'), 'It’s all in the details');
  assert.equal(shot('Personality · Specialist Holding Baby Monitor Box and Reacting'), 'Show your personality'); // a reaction stays one
  assert.equal(shot('Baby Concierge · In Store Stroller Demonstration with Shoppers'), 'Behind the scenes');
  assert.equal(shot('Target · Specialist Pushing Shopping Cart in Baby Aisle'), 'Set the scene'); // shopping cart POV
  assert.equal(shot('Target Baby Concierge · Counter Sign Closeup and Wide Shot'), 'Set the scene'); // Baby Concierge signage
  // The naming tip's examples sort themselves; a vague or one-word name is Not sorted yet, never forced into one.
  assert.equal(shot('Stroller · One Hand Fold'), 'Baby gear in action'); assert.equal(shot('Car Seat · Rotation Demo'), 'Baby gear in action');
  assert.equal(shot('Target · Baby Boutique Walkthrough'), 'Set the scene'); assert.equal(shot('Personality · Side Eye Reaction'), 'Show your personality');
  assert.equal(shot('Behind the Screen · Registry Planning on Laptop'), 'Behind the screen'); assert.equal(shot('Virtual · Specialist at Her Desk'), 'Behind the screen');
  for (const t of ['IMG 4471', 'Stroller', 'Copy of video', 'Nuna']) assert.equal(shot(t), 'Not sorted yet', t);
  // Safety notes: short, only where the title says so; seasonal footage is just searchable, not called outdated.
  me.run('brollShown = 81; renderBroll()'); const all = me.html('#broll-grid');
  assert.equal((all.match(/class="clip-note"/g) || []).length, 2); assert.doesNotMatch(all, /Shopping Cart[^<]*<\/h3><p>[^<]*<\/p><p class="clip-note"/); // a shopping cart isn't a customer
  assert.match(all, /<h3>Baby Concierge · In Store Stroller Demonstration with Shoppers<\/h3><p>Behind the scenes · shot by Avery Lane<\/p><p class="clip-note">Customers in frame\. Confirm permission before sharing\.<\/p>/);
  assert.match(all, /<h3>Britax Galaxy360 · Product Sign and Black Friday Price Tag<\/h3><p>Set the scene · shot by Finn Ortiz<\/p><p class="clip-note">Contains past promotional pricing\. Verify before sharing\.<\/p>/);
  assert.match(all, /<h3>Target · Holiday Baby Clothing Display Walkthrough<\/h3><p>Set the scene · shot by Jules Rowe<\/p>\s*<div/); // no note
  assert.equal((all.match(/Copy 2<\/h3>/g) || []).length, 2); // duplicate recordings stay, both listed
  assert.equal((all.match(/<article class="clip-card/g) || []).length, 81); assert.equal((all.match(/ · shot by /g) || []).length, 81); // a credit on every clip
  assert.doesNotMatch(all, /<iframe|<video|autoplay/); // nothing plays until Watch
  // A page at a time: 24 clips, then Show more.
  me.run('brollShown = BROLL_PAGE; renderBroll()'); assert.equal((me.html('#broll-grid').match(/<article/g) || []).length, 24);
  assert.match(me.html('#broll-grid'), /data-broll-more>Show more clips <span class="count">57 more<\/span>/);
  me.run('brollShown += BROLL_PAGE; renderBroll()'); assert.equal((me.html('#broll-grid').match(/<article/g) || []).length, 48);
  // Search: the whole library, ordinary variations, across contributors.
  const find = (q, who = me) => { who.run(`brollQuery = ${JSON.stringify(q)}; brollShown = 100; renderBroll()`); return titles(who.html('#broll-grid')); };
  const folks = q => new Set(find(q).map(t => LIB81.find(f => f.titles.includes(t)).name)).size;
  assert.equal(find('Stroller fold').length, 9); assert.equal(folks('Stroller fold'), 6);
  for (const [a, b] of [['fold', 'folding'], ['rotate', 'rotation'], ['rotating', 'rotation'], ['close-up', 'closeup'], ['close up', 'closeup'], ['side eye', 'side-eye'], ['car seat', 'carseat']]) assert.deepEqual(find(a), find(b), a + ' / ' + b);
  assert.ok(find('folding').some(t => /Unfolding/.test(t))); assert.equal(find('closeup').length, 8); // the eight Closeup titles
  assert.equal(find('Rotating car seat').length, 4); assert.equal(find('Britax').length, 3); assert.equal(find('Doona').length, 4); assert.equal(find('Pointing').length, 3);
  assert.equal(find('Side eye').length, 1); assert.equal(find('High chair tray').length, 1);
  assert.equal(find('Baby Concierge sign').length, 4); assert.equal(folks('Baby Concierge sign'), 3);
  assert.equal(find('holiday').length, 1); // seasonal: found by its title
  me.run("brollQuery = 'stroller fold'; brollFilter = 'bt-c2'; renderBroll()"); assert.equal(chips(me.html('#broll-filters')).all, 9); assert.equal(chips(me.html('#broll-filters'))['bt-c2'], 9); // counts follow the search
  me.run("brollQuery = 'nothing like this'; renderBroll()"); assert.match(me.html('#broll-grid'), /No clips match “nothing like this”\./); assert.match(me.html('#broll-grid'), /data-broll-clear>Clear search/);
  me.run("brollQuery = ''; brollFilter = 'all'; brollPerson = 'Cam Reyes'; renderBroll()"); assert.equal(chips(me.html('#broll-filters')).all, 28); assert.equal(find('stroller fold').length, 1); me.run("brollPerson = ''; brollQuery = ''");
  // Signed in, a credit is the folder name, so you can search it; signed out, only the short credit exists to search.
  assert.equal(find('Reyes').length, 28);
  const out = boot(undefined, false, new Map()); out.run(`brollLive = ${JSON.stringify(lib(true))}; brollState = 'done'; renderBroll()`);
  assert.deepEqual(chips(out.html('#broll-filters')), { all: 81, 'bt-c1': 30, 'bt-c2': 30, 'bt-c3': 6, 'bt-c4': 13, 'bt-c5': 2, 'bt-c6': 0 });
  assert.equal(find('Reyes', out).length, 0); assert.equal(find('Cam R', out).length, 28); assert.equal(find('Stroller fold', out).length, 9);
  out.run("brollQuery = ''; brollShown = 100; renderBroll()"); const o = out.html('#broll-grid') + out.html('#broll-folders');
  assert.doesNotMatch(o, /Reyes|Lane|drive\.google|data-copy|data-watch|Open in Drive/); assert.match(o, /shot by Cam R\./);
  assert.match(out.html('#broll-filters'), /data-broll="bt-c6"/); assert.doesNotMatch(out.html('#broll-filters'), /unsorted/);
  // Coordinators: Not sorted yet, with its count. A new upload with a vague name is listed under All, searchable and credited.
  const co = boot(null, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']]));
  co.run(`brollLive = ${JSON.stringify(lib(false, ['IMG 4471', 'Nuna']))}; brollState = 'done'; renderBroll()`);
  assert.deepEqual(chips(co.html('#broll-filters')), { all: 83, 'bt-c1': 30, 'bt-c2': 30, 'bt-c3': 6, 'bt-c4': 13, 'bt-c5': 2, 'bt-c6': 0, unsorted: 2 });
  co.run("brollFilter = 'unsorted'; brollShown = 100; renderBroll()"); assert.deepEqual(titles(co.html('#broll-grid')), ['IMG 4471', 'Nuna']); assert.match(co.html('#broll-grid'), /Not sorted yet · shot by Avery Lane/);
  co.run("brollFilter = 'all'; renderBroll()"); assert.ok(titles(co.html('#broll-grid')).includes('IMG 4471')); assert.deepEqual(find('IMG', co), ['IMG 4471']);
  assert.match(co.el('#broll-access').innerHTML, /data-broll-refresh>Refresh from Drive/);
  co.run("brollLive.folders[0].clips = brollLive.folders[0].clips.filter(c => !/IMG|Nuna/.test(c.title)); brollQuery = ''; renderBroll()"); assert.equal(chips(co.html('#broll-filters')).unsorted, 0);
  co.run("brollFilter = 'unsorted'; renderBroll()"); assert.match(co.html('#broll-grid'), /Every clip has a shot category\./);
  // The library and the toolkit: a category opens Shots we want at that category; nothing is copied.
  me.run("openPanel('broll-shots', { part: 'bt-c2' })"); assert.equal(me.el('#modal-title').textContent, 'Shots we want'); assert.match(me.html('#modal-body'), /id="bt-c2"/);
  me.run("openPanel('broll-shots', { part: 'nope' })"); assert.equal(me.el('#modal-title').textContent, 'Shots we want'); // an unknown part just opens it
  // Filters together (Dec 15 review): a Specialist, a category and a search narrow one another, counts follow, and an
  // empty result says why and offers the way back. Each change starts the grid at its first page.
  me.run("brollFilter = 'all'; brollQuery = ''; brollPerson = 'Finn Ortiz'; brollShown = BROLL_PAGE; renderBroll()");
  assert.deepEqual(chips(me.html('#broll-filters')), { all: 12, 'bt-c1': 3, 'bt-c2': 8, 'bt-c3': 1, 'bt-c4': 0, 'bt-c5': 0, 'bt-c6': 0 });
  assert.match(me.html('#broll-folders'), /<h2>Finn Ortiz’s clips<\/h2><p>12 clips<\/p>/); assert.match(me.html('#broll-folders'), /data-broll-folder="">← Everyone’s clips/); // what's active, and the way out
  me.run("brollFilter = 'bt-c4'; renderBroll()"); assert.match(me.html('#broll-filters'), /data-broll="bt-c4" aria-pressed="true"/);
  assert.match(me.html('#broll-grid'), /No Show your personality clips from Finn Ortiz yet\./); assert.match(me.html('#broll-grid'), /Finn Ortiz has 12 clips in other categories\./);
  assert.match(me.html('#broll-grid'), /<button type="button" class="button" data-broll="all">Show all 12 clips<\/button>/); assert.match(me.html('#broll-grid'), /data-part="bt-c4"/);
  me.run("brollFilter = 'bt-c2'; brollQuery = 'rotation'; renderBroll()"); assert.equal(titles(me.html('#broll-grid')).length, 3); // Finn's three rotation demos, all in action
  assert.equal(chips(me.html('#broll-filters')).all, 3);
  me.run("brollQuery = 'sign'; renderBroll()"); // Finn's sign clips are Set the scene, not in action
  assert.match(me.html('#broll-grid'), /No Baby gear in action clips match “sign”\./); assert.match(me.html('#broll-grid'), /2 clips match in other categories\./);
  assert.match(me.html('#broll-grid'), /data-broll="all">Show all 2 clips<\/button>/); assert.match(me.html('#broll-grid'), /data-broll-clear>Clear search/);
  me.run("brollQuery = 'nothing like this'; renderBroll()"); assert.match(me.html('#broll-grid'), /Nothing in Finn Ortiz’s clips\. Try everyone’s/);
  me.run("brollPerson = ''; brollFilter = 'all'; brollQuery = ''; brollShown = BROLL_PAGE; renderBroll()"); assert.equal(chips(me.html('#broll-filters')).all, 81); // back to All clips
  // Show more: a search, a category, a Specialist and Clear search each start again at 24.
  me.run('brollShown += BROLL_PAGE; renderBroll()'); assert.equal((me.html('#broll-grid').match(/<article/g) || []).length, 48);
  me.run("brollFilter = 'bt-c1'; brollShown = BROLL_PAGE; renderBroll()"); assert.equal((me.html('#broll-grid').match(/<article/g) || []).length, 24); assert.match(me.html('#broll-grid'), /6 more/);
  me.run('brollShown += BROLL_PAGE; renderBroll()'); assert.equal((me.html('#broll-grid').match(/<article/g) || []).length, 30); assert.doesNotMatch(me.html('#broll-grid'), /data-broll-more/);
  me.run("brollFilter = 'all'; brollQuery = 'stroller'; brollShown = BROLL_PAGE; renderBroll()"); const strollers = chips(me.html('#broll-filters')).all; assert.ok(strollers > 24, String(strollers));
  assert.match(me.html('#broll-grid'), new RegExp(`data-broll-more>Show more clips <span class="count">${strollers - 24} more`));
  const handlers = require('node:fs').readFileSync(root + '/script.js', 'utf8'); // every way the grid changes starts it at its first page
  for (const h of [/data-broll-more\]'\)\) \{ brollShown \+= BROLL_PAGE/, /data-broll-clear\]'\)\) \{ brollQuery = ''; [^\n]*brollShown = BROLL_PAGE/, /if \(bf\) \{ brollFilter = bf\.dataset\.broll; brollShown = BROLL_PAGE/, /if \(bp\) \{ brollPerson = bp\.dataset\.brollFolder; brollFilter = 'all'; brollShown = BROLL_PAGE/, /brollQuery = e\.target\.value\.trim\(\)\.slice\(0, 60\); brollShown = BROLL_PAGE/]) assert.match(handlers, h);
  me.run("brollQuery = ''; renderBroll()");
  // Sorting never decides what's listed or who can open it: with no rules at all, the same 81 clips, links and credits.
  const before = me.run("brollShown = 100; renderBroll(), document.querySelector('#broll-grid').innerHTML");
  const keep = h => [...h.matchAll(/<h3>([^<]+)<\/h3>[\s\S]*?shot by ([^<]+)<\/p>[\s\S]*?data-copy="([^"]+)"/g)].map(m => m.slice(1).join('|')).sort();
  me.run("globalThis.__rules = content.brollShotRules; content.brollShotRules = []; renderBroll()");
  assert.deepEqual(chips(me.html('#broll-filters')), { all: 81, 'bt-c1': 0, 'bt-c2': 0, 'bt-c3': 0, 'bt-c4': 0, 'bt-c5': 0, 'bt-c6': 0 });
  assert.deepEqual(keep(me.html('#broll-grid')), keep(before)); assert.equal(keep(before).length, 81);
  me.run("content.brollShotRules = globalThis.__rules; renderBroll()");
}
console.log('PASS: B-roll shot-first library: real inventory, rules, search, privacy, coordinators, paging');
assert.ok(validate({ ...load(), brollFolders: [{ name: '' }] }).some(e => /needs a name/.test(e)));
// Upload form: falls back to Drive links when uploadEndpoint is blank.
t = boot({ uploadEndpoint: '' });
assert.match(t.run('submissionHelp()'), /href="https:\/\/drive\.google\.com\/drive\/folders\/0ADqEscN50JTEUk9PVA"/);
assert.match(t.html('#broll-add'), /href="https:\/\/drive\.google\.com\/drive\/folders\/[\w-]{19,}"/); // uploads off: the submission folder
assert.doesNotMatch(t.html('#casting-projects'), /data-action="upload"/);
const EP = 'https://script.google.com/macros/s/AKfyc-test_123/exec';
t = boot({ uploadEndpoint: EP });
assert.match(t.html('#broll-add'), /data-action="upload" data-dest="broll"/);
assert.match(t.html('#casting-projects'), /data-action="cast" data-project="meet-the-squad-part-2">Send your video/); // open call: guided video flow
{ const c = load(); c.activeCollaborations = c.activeCollaborations.map(p => ({ ...p, openCall: undefined }));
  const t6 = boot(c); assert.match(t6.html('#casting-projects'), /data-action="upload" data-dest="collab" data-project="meet-the-squad-part-2"/); }
t.run("openPanel('upload',{dest:'collab',project:'meet-the-squad-part-2'})");
const up = t.html('#modal-body');
assert.match(up, /<option value="Meet the Squad, Part 2: Pass the Toy" selected>/); assert.match(up, /Daddy’s Home/);
assert.match(up, /<p class="upload-as">Uploading as <strong>Taylor Vanbrook<\/strong><\/p>/); assert.doesNotMatch(up, /Choose a name|<option>Taylor<\/option>/); assert.match(up, /type="file" accept="video\/\*,image\/\*" multiple/); assert.doesNotMatch(up, /Squad passcode/); // signed-in creators skip the upload passcode
t.run("openPanel('upload',{dest:'broll'})"); assert.match(t.html('#modal-body'), /<option value="broll" selected>B-roll library/);
assert.ok(validate({ ...load(), uploadEndpoint: 'https://example.com/x' }).some(e => /Apps Script/.test(e)));
assert.ok(!validate({ ...load(), uploadEndpoint: EP }).length);
// Pitches: Send pitch when the endpoint is set; Disco copy-and-paste otherwise.
t = boot({ uploadEndpoint: EP });
assert.equal(t.run("sendsPitch('pitch')"), true); assert.equal(t.run("sendsPitch('collab')"), false);
assert.match(t.run('pitchSendBox()'), /id="send-pitch"/); assert.doesNotMatch(t.run('pitchSendBox()'), /passcode/i); assert.match(t.run('pitchSendBox()'), /<option>Kristin<\/option>/);
t = boot({ uploadEndpoint: '' });
assert.equal(t.run("sendsPitch('pitch')"), false);
assert.ok(validate({ ...load(), brollClips: [{ title: 'X', category: 'nope' }] }).some(e => /not in brollCategories/.test(e)));

// Reels page: one shape for live sheet rows and the saved copy; three views; details panel.
t = boot();
assert.equal(t.run("sheetDate('Sunday 10/18', new Date(2026,10,20))"), '2026-10-18');
assert.equal(t.run("sheetDate('1/5', new Date(2026,11,20))"), '2027-01-05'); // closest year wins
assert.equal(t.run("sheetDate('PAST DUE')"), '');
assert.equal(t.run("reelStatus('IN EDIT')"), 'editing'); assert.equal(t.run("reelStatus('POSTED')"), 'posted'); assert.equal(t.run("reelStatus('')"), '');
t.run(`reelsData = buildReels([
  {title:'Pass the Toy', lead:'Kristin', prompt:'Intros passing the sunshine toy', deadline:'PAST DUE', status:'POSTED', folderUrl:'https://drive.google.com/drive/folders/x'},
  {title:"Daddy's Home", lead:'Sarah', prompt:'', briefUrl:'https://docs.google.com/document/d/1-EXu39nUOtxi7YvTaoneQRu6n4L-LgeGpCxvcWUAYAM/edit', deadline:'Sunday 10/25', status:'IN EDIT', folderUrl:''},
  {title:'Pass the Toy - Fall Recruits', lead:'Kristin', prompt:'Intros', deadline:'Friday 11/13', status:'', folderUrl:''},
  {title:'Brand new <Reel>', lead:'Lora', prompt:'', deadline:'', status:'FILMING', folderUrl:''},
  {title:'Trick or Treat', lead:'Taylor', prompt:'', deadline:'', status:'IDEA', folderUrl:''}], true); reelsLive = true;`);
const rd = JSON.parse(t.run('JSON.stringify(reelsData)'));
assert.equal(rd[0].title, 'Meet the Squad (Pass the Toy)'); assert.match(rd[0].url, /instagram\.com\/reel\/DdxH92sTWXo/); assert.equal(rd[0].status, 'posted');
assert.equal(rd[1].status, 'editing'); assert.equal(rd[1].date, '2026-10-25');
assert.equal(rd[2].status, 'casting'); // blank in the sheet, casting in the hub
assert.equal(rd[3].title, 'Brand new <Reel>'); assert.equal(rd[3].status, 'filming');
t.run("reelsView='board'; renderReels()");
assert.match(t.html('#reels-view'), /reel-board/); assert.match(t.html('#reels-view'), /Brand new &lt;Reel&gt;/); assert.match(t.html('#reels-view'), /Ideas/);
t.run("reelsView='list'; renderReels()"); assert.match(t.html('#reels-view'), /In progress/);
t.run("reelsView='calendar'; reelsMonth = new Date(2026,9,1); renderReels()");
assert.match(t.html('#reels-view'), /October 2026/); assert.match(t.html('#reels-view'), /data-reel="r1"/);
assert.match(t.html('#reels-view'), /No date yet/); // Brand new Reel has no deadline
t.run("openPanel('reel',{reel:'r1'})");
assert.match(t.html('#modal-body'), /In edit/); assert.match(t.html('#modal-body'), /data-action="upload" data-dest="collab" data-project="[^"]+">Upload your clips/); // each Reel's uploads, on the Reels page (the retired tracker panel had them too)
assert.match(t.html('#modal-body'), /id="brief-body" data-doc="1-EXu39nUOtxi7YvTaoneQRu6n4L-LgeGpCxvcWUAYAM"/); assert.doesNotMatch(t.html("#modal-body"), /Open in Google Docs|Open the folder/); // brief shows in the app
assert.equal(t.run("briefDocId('https://docs.google.com/document/d/19PoztAtuAcvGucJom_4FdvsOs8IAD7axp9e1LTLZgHA/edit?usp=sharing')"), '19PoztAtuAcvGucJom_4FdvsOs8IAD7axp9e1LTLZgHA');
assert.equal(t.run("briefDocId('https://example.com/x')"), '');
t.run("openPanel('reel',{reel:'r0'})"); assert.match(t.html('#modal-body'), /Watch/); assert.match(t.html('#modal-body'), /data-action="reel-share"/);
t = boot(); assert.match(t.html('#resource-links'), /href="reels\.html\?view=board&amp;embed=1"/); assert.match(t.html('#resource-links'), /reels\.html\?view=calendar/);
assert.ok(validate({ ...load(), resources: [{ label: 'X', page: 'https://evil.com' }] }).some(e => /page in this site/.test(e)));
// Chapter 6's words: First L., a quote or a retelling (never both), no links; captions for the story's own photos; turns by quarter turns.
{ const h = load().huddle, bad = lines => validate({ ...load(), huddle: { ...h, sections: [{ ...h.sections[0], lines }, ...h.sections.slice(1)] } });
  assert.ok(bad([{ by: 'Laura Clegg', quote: 'Hi' }]).some(e => /first name and last initial/.test(e)));
  assert.ok(bad([{ by: 'Laura C.', quote: 'Hi', told: 'said hi' }]).some(e => /not both/.test(e)));
  assert.ok(bad([{ by: 'Laura C.', quote: 'See https://tot-squad-hub.disco.co' }]).some(e => /link or a handle/.test(e)));
  assert.ok(bad([{ by: 'Laura C.', quote: 'Hi', photo: 'dr-ffffffffffff' }]).some(e => /isn't a photo in this story/.test(e)));
  assert.ok(!bad([{ by: 'Gina', told: 'came along' }, { by: 'Laura C.', quote: 'Hi', photo: h.sections[0].photos[0], likes: 3, date: '2026-04-04' }]).length);
  assert.ok(validate({ ...load(), photoTurns: { 'dr-e16d0ea7ffb7': 45 } }).some(e => /90, 180 or 270/.test(e))); }

// Mentor password: nothing renders until it's entered, and every request to the script carries it.
t = boot(undefined, false, new Map());
assert.equal(t.html('#casting-projects'), ''); // still locked
t = boot();
assert.match(t.html('#casting-projects'), /Meet the Squad, Part 2/);
t = boot({ signInRequired: false }, false, new Map());
assert.match(t.html('#casting-projects'), /Meet the Squad, Part 2/); // sign-in switched off, no password screen
assert.ok(validate({ ...load(), mentorPasswordHash: 'ab'.repeat(32) }).some(e => /never holds a password/.test(e))); // not even a hash
assert.ok(validate({ ...load(), ideas: [{ id: 'a', title: 'A', series: 'reels' }] }).some(e => /creators-only/.test(e))); // Idea Bank stays private
assert.equal(validate(load()).length, 0);
{ const pub = ['content.js', 'reels-data.js', 'index.html', 'script.js', 'club.js', 'README.md', 'TESTING.md', 'tests/content.test.cjs', 'tests/apps-script.test.cjs', 'scripts/sync-from-google.cjs', 'scripts/relink-drive.cjs', 'apps-script/upload.gs', 'apps-script/club.gs'].map(f => fs.readFileSync(root + '/' + f, 'utf8')).join('\n');
  assert.doesNotMatch(pub, /[0-9a-f]{64}/); // no password hashes anywhere in the public site
  const reelsFile = fs.readFileSync(root + '/reels-data.js', 'utf8');
  assert.doesNotMatch(reelsFile, /"html"|"status": "IDEA"/); } // no briefs or future ideas in the public copy

// Reels page reads the copy in reels-data.js (scripts/sync-from-google.cjs), not Google.
t = boot();
t.run(`window.HUB_REELS = { updated: '2026-11-20T23:59:00Z', reels: [{ title: 'Tot Squad Round Up #3', lead: 'Kristin', prompt: '', briefUrl: 'https://docs.google.com/document/d/19PoztAtuAcvGucJom_4FdvsOs8IAD7axp9e1LTLZgHA/edit', deadline: 'Sunday 11/8', status: 'FILMING', folderUrl: '' }], briefs: { '19PoztAtuAcvGucJom_4FdvsOs8IAD7axp9e1LTLZgHA': { title: 'Round Ups', html: '<p><strong>Concept</strong>: favorites</p>' } } }; loadReels();`);
assert.match(t.el('#reels-source').textContent, /From the Reels tracker · copied Nov 20/);
assert.match(t.html('#reels-view'), /Tot Squad Round Up #3/); assert.match(t.html('#reels-view'), /Filming/);
const synced = JSON.parse(t.run('JSON.stringify(reelsData)')); t.run(`openPanel('reel',{reel:'${synced[0].id}'})`);
assert.match(t.html('#modal-body'), /brief-body/);
t = boot(); t.run("window.HUB_REELS = undefined; loadReels()"); assert.equal(t.el('#reels-source').textContent, ''); // falls back to content.js

console.log('PASS: upload guidance, connected resources, autosave, draft recovery, blocked-storage autosave');

// Disco profiles on Squad cards, "Message <lead>" on Reel details (not on open casting calls), chat links after pitch/upload.
{
  const prof = 'https://tot-squad-hub.disco.co/group-directory/X?memberGroupId=1&tab=details&drawerProfileId=abc123&profileSettingsTab=profile';
  const c = load(); c.featuredSpecialists = c.featuredSpecialists.map(p => p.name === 'Kristin' ? { ...p, disco: prof } : p);
  assert.deepEqual(validate(c), []);
  assert.ok(validate({ ...c, leader: { ...c.leader, disco: 'https://example.com/?drawerProfileId=1' } }).some(e => /Disco profile/.test(e)));
  const t2 = boot(c);
  assert.match(t2.html('#squad-grid'), /channel\/Q2hhdENoYW5uZWw6MjAwMDUx\?drawerProfileId=abc123&amp;profileSettingsTab=profile[^>]*>Message on Disco/);
  assert.doesNotMatch(t2.html('#squad-grid'), /memberGroupId/);
  assert.doesNotMatch(t2.html('#casting-projects'), /Message Kristin/); // open calls: Send your video only, no contact-the-lead button
  assert.doesNotMatch(t2.html('#casting-projects'), /Prepare interest message/);
  assert.equal(t2.run("discoProfile({disco:'https://evil.example/?drawerProfileId=1'})"), '');
}
console.log('PASS: Disco profiles and chat links');


// Apply to join: open to signed-out visitors; no upload passcode anywhere.
{
  const t3 = boot(undefined, false, new Map());
  t3.run("openPanel('apply')");
  assert.match(t3.html('#modal-body'), /id="apply-form"/);
  assert.match(t3.html('#modal-body'), /brand guidelines/);
  const t4 = boot(); t4.run("openPanel('upload',{dest:'broll'})");
  assert.doesNotMatch(t4.html('#modal-body'), /passcode/i);
}
console.log('PASS: apply to join, single password');

// Live ideas: sheet ideas replace content.js, pitched ideas are marked, and signed-in creators get an edit form.
{
  const t5 = boot();
  t5.run(`liveIdeas = [{ id:'pitch-1', title:'Car Seat Speed Round', series:'reels', stage:'idea', summary:'Install race.', status:'Pitched', credit:['Taylor'], date:'2026-11-21' }]; renderIdeas();`);
  assert.match(t5.html('#idea-grid'), /Car Seat Speed Round/); assert.match(t5.html('#idea-grid'), /Just pitched/);
  assert.doesNotMatch(t5.html('#idea-grid'), /Fixture Game Show/);
  t5.run("openPanel('idea',{id:'pitch-1'})"); assert.match(t5.html('#modal-body'), /data-action="idea-edit"/);
  t5.run("openPanel('idea-edit',{id:'pitch-1'})"); assert.match(t5.html('#modal-body'), /id="idea-edit-form"/); assert.match(t5.html('#modal-body'), /value="Car Seat Speed Round"/);
  t5.run("upsertIdea({ id:'pitch-1', title:'Renamed', series:'reels', stage:'idea', summary:'', credit:[], date:'' })"); assert.match(t5.html('#idea-grid'), /Renamed/);
}
console.log('PASS: live ideas, pitched ideas, editing');

// Open casting call: three steps, no password, no Drive links.
{
  const t7 = boot(undefined, false, new Map());
  t7.run("openPanel('cast',{project:'meet-the-squad-part-2'})");
  assert.match(t7.html('#modal-body'), /Find the sunshine toy/); assert.match(t7.html('#modal-body'), /92401823/);
  t7.run("openCast('meet-the-squad-part-2', 2)"); assert.match(t7.html('#modal-body'), /Film your part/);
  t7.run("openCast('meet-the-squad-part-2', 3)"); assert.match(t7.html('#modal-body'), /id="cast-form"/);
  assert.doesNotMatch(t7.html('#modal-body'), /drive\.google/);
}
console.log('PASS: open casting call');

// What's new: creators-only feed, newest first, links ideas in the app.
{
  const t8 = boot();
  t8.run(`activityItems = [{ when: new Date().toISOString(), type:'pitch', who:'Lora', what:'pitched “Car Seat Speed Round”', link:'idea:fx-game' }, { when: '2026-11-01T10:00:00Z', type:'apply', who:'', what:'A new creator application came in', link:'' }]; renderActivity();`);
  assert.match(t8.html('#activity-list'), /<strong>Lora<\/strong> pitched/); assert.match(t8.html('#activity-list'), /data-action="idea" data-id="fx-game"/);
  assert.match(t8.html('#activity-list'), /A new creator application came in/); assert.doesNotMatch(t8.html('#activity-list'), /drive\.google/);
}
console.log('PASS: what’s new feed');

// Idea Bank: expanded concepts, example Reels, Squad build-ons and leads.
{
  const t9 = boot();
  t9.run(`liveIdeas = [{ id:'gotta-have', title:'Gotta Have', series:'reels', stage:'idea', summary:'Sort baby gear into three friendly tiers.', credit:[], date:'', lead:'Kristin',
    buildOns:[{ name:'Kristin', note:'Start with car seats.', date:'2026-11-20T18:00:00Z', lead:true }, { name:'Lora', note:'Add a lightning round.', date:'2026-11-21T18:00:00Z', lead:true }] }]; renderIdeas();`);
  assert.match(t9.html('#idea-grid'), /💬 2 contributions/); // older build-ons count until the discussion counts load
  t9.run("openPanel('idea',{id:'gotta-have'})"); const d = t9.html('#modal-body');
  assert.match(d, /Original concept/); assert.match(d, /Could Survive Without/); // expanded concept from content.js
  assert.match(d, /class="example-reel" href="https:\/\/www\.instagram\.com\/reel\/DeuxzYWTQhv\/"/);
  assert.match(d, /<dt>Lead<\/dt><dd>Kristin <button type="button" class="text-button" data-idea-lead="gotta-have">Co-lead this idea<\/button>/); // leading is its own, deliberate action
  assert.match(d, /id="idea-discussion"/); assert.doesNotMatch(d, /id="build-form"/); // build-ons now live in the threaded discussion
}
console.log('PASS: idea concepts, examples, leads');

// Toolkit pages open in a panel over the page, so nobody loses their place.
{
  const t10 = boot();
  const kit = t10.html('#resource-links');
  for (const page of ['ideas.html', 'b-roll.html', 'reels.html?view=board', 'reels.html?view=calendar']) assert.ok(kit.includes(`data-tool-page="${page}"`), page);
  // The Idea Bank still opens in a panel from the menu: members' Ideas link (index.html), not a repeated tile list.
  { const menu = require('node:fs').readFileSync(root + '/index.html', 'utf8').split('id="nav-menu"')[1].split('</nav>')[0];
    assert.match(menu, /<a data-mentor href="ideas\.html" data-tool-page="ideas\.html" data-label="Idea Bank">[\s\S]*?Ideas<\/a>/); }
  assert.doesNotMatch(t10.html('#menu-tools'), /data-tool-page=|data-action="upload"/); // Resources tiles live on Resources only
  t10.run("location.href = 'https://t-vanderwolk.github.io/totsquad-social-sharing/index.html?embed=1'; openTool('reels.html?view=board','Reels tracker')");
  assert.match(t10.html('#modal-body'), /class="tool-frame" src="https:\/\/t-vanderwolk\.github\.io\/totsquad-social-sharing\/reels\.html\?view=board&amp;embed=1&amp;panel=1"/);
  assert.equal(t10.run('toolOpen'), true);
  t10.run("openPanel('brand')"); assert.equal(t10.run('toolOpen'), false); assert.doesNotMatch(t10.html('#modal-body'), /tool-frame/);
}
console.log('PASS: toolkit panel keeps your place');

// New applications: coordinators only (applicants' details stay private), escaped.
{
  assert.doesNotMatch(boot().html('#resource-links'), /data-action="applications"/); // creators don't see applicants
  const t11 = boot(undefined, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']]));
  assert.doesNotMatch(t11.html('#resource-links'), /data-action="applications"|New applications/); // Release 2 (Dec 9, 2026): Applications is in Coordinator tools, not a Resources tile
  const card = t11.run(`applicationCard({ submitted:'2026-11-22T18:00:00Z', name:'Ana <b>', region:'West', instagram:'@ana.babygear', roles:'Be on camera, Film B-roll', camera:'Yes', why:'I love helping families.', example:'javascript:alert(1)', status:'Approved' })`);
  assert.match(card, /Ana &lt;b&gt;/); assert.match(card, /Welcome aboard/); assert.match(card, /instagram\.com\/ana\.babygear/);
  assert.doesNotMatch(card, /javascript:/);
  t11.run(`activityItems = [{ when: new Date().toISOString(), type:'apply', who:'Ana', what:'applied to join the Creators Club', link:'' }]; renderActivity();`);
  assert.match(t11.html('#activity-list'), /data-action="applications">See it/);
}
console.log('PASS: new applications');

// What's new lives in the bell: the badge counts unseen items, and opening it clears the badge.
{
  const t12 = boot();
  t12.run(`activityItems = [{ when: new Date().toISOString(), type:'pitch', who:'Lora', what:'pitched x', link:'' }, { when: new Date(Date.now()-3600e3).toISOString(), type:'apply', who:'Ana', what:'applied', link:'' }]; renderActivity();`);
  assert.equal(t12.el('#nav-new').textContent, 2); assert.equal(t12.el('#nav-new').hidden, false);
  t12.run('markActivitySeen(); renderActivity();'); assert.equal(t12.el('#nav-new').hidden, true);
}
console.log('PASS: bell badge');

// Creators Club 2.0 dashboard (club.js): member view, outsider view, escaping, coordinator tabs.
{
  const t13 = boot(); t13.run(require('node:fs').readFileSync(root + '/club.js', 'utf8'));
  t13.run(`storageSet(UPLOAD_NAME_KEY, 'Ana <i>'); club = { ok:true, settings:{ requiredPosts:1, requiredStories:1, creatorCircleUrl:'' }, roster:['Ana <i>'],
    brief:{ id:'b1', title:'Registry <Mistakes>', theme:'Registry mistakes', weekStart:'2026-11-23', weekEnd:'2026-11-29', format:'Instagram Reel', cta:'Explore Baby Concierge' },
    member:{ name:'Ana <i>', status:'Active', market:'Phoenix', joined:'2026-11-23' }, submissions:[{ id:'s1', submitted:'2026-11-24T10:00:00Z', date:'2026-11-24', kind:'post', briefTitle:'Registry <Mistakes>', url:'https://www.instagram.com/reel/x/', status:'Submitted' }, { id:'s2', submitted:'2026-11-24T11:00:00Z', date:'2026-11-23', kind:'story', url:'', status:'Submitted' }],
    participation:{ standing:'Reminder', missedWeeks:2, missedMonths:0, weeksMet:1, weeksFinished:3, monthsMet:0, monthsFinished:0, thisWeek:{ stories:0, needed:1 }, thisMonth:{ posts:1, needed:1 } } }; renderDashboard();`);
  const d = t13.html('#club-dash');
  assert.match(d, /Registry &lt;Mistakes&gt;/); assert.doesNotMatch(d, /<Mistakes>|<i>/);
  assert.match(d, /data-action="club-submit" data-kind="post"/); assert.match(d, /data-action="club-submit" data-kind="story"/);
  assert.match(d, /Feed post this month<small>[^<]*<\/small><\/div><em>1 of 1/); assert.match(d, /Story this week<small>[^<]*<\/small><\/div><em>0 of 1/);
  assert.match(d, /Friendly reminder: no story for 2 weeks/); assert.match(d, /Feed post · Registry &lt;Mistakes&gt;/); assert.match(d, />Story</);
  assert.match(d, /data-action="guidelines"/); assert.match(d, /stories: 1 of 3 weeks/);
  assert.match(d, /tot-squad-hub\.disco\.co\/channel\/Q2hhdENoYW5uZWw6MjM0ODYw/); // Creator Circle falls back to content.js
  t13.run(`club.member = null; club.application = { status:'Waitlisted' }; renderDashboard();`);
  assert.match(t13.html('#club-dash'), /on the waitlist/); assert.doesNotMatch(t13.html('#club-dash'), /club-submit/);
  assert.doesNotMatch(t13.html('#club-dash'), /data-action="apply"/); // signed-in creators never see Apply to join
  t13.run(`club.application = null; renderDashboard();`); assert.doesNotMatch(t13.html('#club-dash'), /data-action="apply"/); assert.doesNotMatch(t13.html('#club-dash'), /Almost there|club-outside/);
  t13.run(`coord = { applications:[{ id:'a1', name:'Bo', status:'Submitted', notes:'' }], members:[], briefs:[], submissions:[], participation:[], settings:{ requiredPosts:1, requiredStories:1, storyReminderWeeks:2, storyReviewWeeks:4, postReminderMonths:1, postReviewMonths:2, briefEveryWeeks:2 }, analytics:{ activeCreators:0, publishedLinks:0, briefsRun:0, lastWeek:{ met:0, eligible:0, rate:null }, lastMonth:{ month:'2026-10', met:0, eligible:0, rate:null }, thisWeek:{ stories:0, creators:0 }, thisMonth:{ posts:0, creators:0 } }, current:'' };`);
  for (const tab of ['applications','roster','briefs','content','participation','analytics','settings']) { t13.run(`coordTab = '${tab}'; renderCoord();`); assert.ok(t13.html('#modal-body').length > 100, tab); }
  t13.run(`coord.briefs = [{ id:'b1', status:'Published', title:'Gift <Guide>', theme:'Gifts', audios:'Sound X', weekStart:'2026-11-23', weekEnd:'2026-12-06' }, { id:'b2', status:'Draft', title:'Next one' }]; coord.current = 'b1'; coordTab = 'briefs'; briefView = null; briefDraft = null; renderCoord();`);
  let bl = t13.html('#modal-body'); assert.match(bl, /data-coord-preview="b1"/); assert.match(bl, /data-coord-brief-del="b2"/); assert.match(bl, /Gift &lt;Guide&gt;/);
  t13.run(`briefView = { id:'b1', mode:'preview' }; renderCoord();`); bl = t13.html('#modal-body'); assert.match(bl, /Brief preview/); assert.match(bl, /Trending audios/); assert.match(bl, /Sound X/);
  t13.run(`briefView = { id:'b1', mode:'delete' }; renderCoord();`); bl = t13.html('#modal-body'); assert.match(bl, /Creators stop seeing it right away/); assert.match(bl, /data-coord-brief="delete" data-id="b1"/);
  t13.run(`briefView = null; briefDraft = { ...coord.briefs[0] }; renderCoord();`); bl = t13.html('#modal-body'); assert.match(bl, /Save changes/); assert.doesNotMatch(bl, /data-publish/); assert.match(bl, /data-coord-brief-del="b1"/);
  t13.run(`briefDraft = {}; renderCoord();`); bl = t13.html('#modal-body'); assert.match(bl, /Save draft/); assert.match(bl, /data-publish/); assert.doesNotMatch(bl, /data-coord-brief-del/); t13.run('briefDraft = null;');
  // The bi-weekly template: seven parts in order, examples as placeholders, a checklist before publishing, and the next start date.
  t13.run(`briefDraft = { weekStart: nextBriefStart(coord.briefs) }; renderCoord();`); bl = t13.html('#modal-body');
  const parts = ['Brief at a glance', 'Concepts &amp; creative direction', 'Trending audios', 'Hooks &amp; talking points', 'Upcoming launches', 'Deliverables', 'Assets, resources &amp; guidelines'].map(p => bl.indexOf(p));
  assert.ok(parts.every((x, i) => x > 0 && (i === 0 || x > parts[i - 1])), 'template parts in order');
  assert.match(bl, /placeholder="Holiday Registry Rush"/); assert.match(bl, /Leave blank for two weeks/); assert.match(bl, /Before you publish/);
  assert.equal((bl.match(/data-brief-check=/g) || []).length, 7);
  assert.match(bl, /name="weekStart" type="date" maxlength="300" value="2026-12-07"/); // the day after b1 ends
  assert.equal(t13.run(`nextBriefStart([{ weekStart:'2026-11-23' }])`), '2026-12-07'); // no end: two weeks
  t13.run('briefDraft = null;');
  t13.run(`coordTab = 'analytics'; renderCoord();`); assert.match(t13.html('#modal-body'), /aren’t tracked yet/); // no invented reach numbers
}
console.log('PASS: Creators Club dashboard and coordinator tools');

// Own accounts: the shared creator password never stays signed in; bios creators write show on Meet the Squad.
{
  const shared = boot(null, false, new Map([['totsquad-mentor-key', 'shared-test-pass'], ['totsquad-upload-name', 'Kristin']]));
  assert.equal(shared.run('mentorKey()'), ''); assert.equal(shared.run('movingKey'), 'shared-test-pass'); // goes to "Set up your password"
  const coordDevice = boot(null, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']]));
  assert.equal(coordDevice.run('mentorKey()'), 'Coord-123'); // coordinators keep their sign-in
  const me = boot(); // signed in as Taylor (see boot)
  assert.equal(me.run('isAccount()'), true); assert.equal(me.run('myName()'), 'Taylor Vanbrook');
  me.run(`liveBios = [{ name:'taylor vanbrook', claimed:'Taylor', bio:'Gear nerd <b>' }, { name:'Kristin Smith', claimed:'Kristin', bio:'' }, { name:'Ana Lopez', bio:'New in Phoenix.' }, { name:'Bo Peep', bio:'' }]; renderSquad();`);
  const sq = me.html('#squad-grid');
  assert.match(sq, /Gear nerd &lt;b&gt;/); assert.doesNotMatch(sq, /Scottsdale-based baby gear expert/); // Taylor's own bio wins
  assert.doesNotMatch(sq, /Holly Springs/); // Kristin deleted hers
  assert.match(sq, /Ana Lopez/); assert.doesNotMatch(sq, />Bo Peep</); assert.equal(me.run(`isFullName('Kristin')`), false); assert.equal(me.run(`isFullName('Ana Lopez')`), true); // a new creator with a bio gets a card; an empty one doesn't
  assert.equal((sq.match(/data-action="profile"/g) || []).length, 1); assert.match(sq, /Edit my bio/); // only on your own card
  const out = boot(null, false, new Map()); out.run(`liveBios = [{ name:'Taylor Vanbrook', claimed:'Taylor', bio:'Gear nerd' }]; renderSquad();`);
  assert.match(out.html('#squad-grid'), /Gear nerd/); assert.doesNotMatch(out.html('#squad-grid'), /data-action="profile"/); // public sees bios, no edit
}
{
  const k = boot(null, false, new Map([['totsquad-mentor-key','acct.testaccount1.testsecretsecretsecretsecret'],['totsquad-account-name','Kristin Smith'],['totsquad-account-claim','Kristin']]));
  k.run(`liveBios = [{ name:'Kristin Smith', claimed:'Kristin', bio:'Claimed bio' }, { name:'Kristin Jones', claimed:'', bio:'Another Kristin' }]; renderSquad();`);
  const sq = k.html('#squad-grid'); assert.match(sq, /Claimed bio/); assert.match(sq, /Kristin Jones/); // the claim decides whose card it is
  assert.equal((sq.match(/data-action="profile"/g) || []).length, 1);
  k.run(`liveIdeas = [{ id:'x', title:'Old', credit:['Kristin'] }];`); assert.equal(k.run(`canEditIdea(ideas()[0])`), true);
}
console.log('PASS: own passwords and bios');

// The Creators Club guidelines: open to everyone in the toolkit, and agreed to on the application and the password set-up.
{
  const g = boot(null, false, new Map()); // signed out
  assert.equal(g.run("PUBLIC_GUIDES.includes('guidelines')"), true);
  assert.match(g.run("toolkitItems().map(t => t.action).join(',')"), /guidelines/);
  g.run("openPanel('guidelines')"); const html = g.html('#modal-body');
  for (const part of ['mutual visibility', 'least one reel, carousel, or collab post per month', 'at least one Instagram story each week', 'Every other week', 'Give as much as you take.', 'Authenticity over obligation.', 'Respect different specialties.', 'Keep participation professional.', 'consistency, not perfection', 'Welcome to the Squad!']) assert.ok(html.includes(part), part);
  assert.match(html, /data-action="apply"/); // signed out: a way to apply
  g.run("openApply()"); assert.match(g.html('#modal-body'), /Read the Creators Club guidelines/); assert.match(g.html('#modal-body'), /1 feed post per month/);
  ['#acct-pw','#acct-claim','#acct-last'].forEach(id => { g.el(id).focus = () => {}; }); g.run("openAccountSetup('x', 'Ana Lopez')"); assert.match(g.html('#modal-body'), /acct-agree/); assert.match(g.html('#modal-body'), /guide-fold/);
}
console.log('PASS: Creators Club guidelines');

// Idea Bank: Edit and Delete show on ideas credited to you, and on every idea for coordinators.
{
  const me = boot(); // signed in as Taylor Vanbrook
  me.run(`liveIdeas = [{ id:'a', title:'Mine', credit:['Taylor'] }, { id:'b', title:'Hers', credit:['Kristin'] }, { id:'c', title:'Ours', credit:['Kristin','Taylor Vanbrook'] }];`);
  assert.equal(me.run(`canEditIdea(ideas().find(i => i.id === 'a'))`), true); // first-name credit counts
  assert.equal(me.run(`canEditIdea(ideas().find(i => i.id === 'b'))`), false);
  assert.equal(me.run(`canEditIdea(ideas().find(i => i.id === 'c'))`), true);
  me.run(`openIdea('b')`); assert.doesNotMatch(me.html('#modal-body'), /idea-edit|idea-delete/);
  me.run(`openIdea('a')`); assert.match(me.html('#modal-body'), /data-action="idea-edit"/); assert.match(me.html('#modal-body'), /data-action="idea-delete"/);
  const co = boot(null, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']]));
  co.run(`liveIdeas = [{ id:'b', title:'Hers', credit:['Kristin'] }];`);
  assert.equal(co.run(`canEditIdea(ideas()[0])`), true);
  co.el('#ie-title').focus = () => {}; co.run(`openIdeaEdit('')`); assert.match(co.html('#modal-body'), /Add an idea|ie-credit/); assert.match(co.html('#modal-body'), /id="ie-credit"/);
}
console.log('PASS: idea bank permissions');

// Second casting call: Round Up pointing clips + the Round Up questions (no toy step).
{
  const r = boot();
  assert.match(r.html('#casting-projects'), /Tot Squad Round Up: Point &amp; Answer/);
  assert.match(r.html('#casting-projects'), /data-action="cast" data-project="round-up-pointing">Film &amp; answer/);
  r.run(`openCast('round-up-pointing', 1)`); let h = r.html('#modal-body');
  assert.match(h, /1 · Film it/); assert.match(h, /2 · Answer the questions/); assert.match(h, /3 · Send it/); assert.doesNotMatch(h, /Find the toy/);
  assert.match(h, /Tot Squad shirt/); assert.match(h, /doesn’t have to be filmed at Target|home, the office or Target/); assert.match(h, /3 to 5 clips/);
  r.run(`openCast('round-up-pointing', 2)`); h = r.html('#modal-body');
  for (const q of ['Favorite stroller?', 'Favorite car seat?', 'Best baby shower gift?', 'Song you could listen to on repeat?']) assert.ok(h.includes(q), q);
  r.run(`openCast('round-up-pointing', 3)`); h = r.html('#modal-body'); assert.match(h, /accept="video\/\*" multiple/); assert.match(h, /Send my clips &amp; answers/);
  r.run(`openCast('meet-the-squad-part-2', 1)`); assert.match(r.html('#modal-body'), /1 · Find the toy/); // the first call is unchanged
}
console.log('PASS: round up casting call');

// Claimed names replace the first-name placeholders in name pickers.
{
  const n = boot(); n.run(require('node:fs').readFileSync(root + '/club.js', 'utf8'));
  n.run(`squadClaims = [{ claimed:'Taylor', name:'Taylor Vanbrook' }, { claimed:'Kristin', name:'Kristin Jessop' }, { claimed:'Jessica', name:'Jessica Cobbett' }]; club = { roster:['Jen','Kristin Jessop','Jessica Cobbett','Taylor Vanbrook','Lora'] };`);
  const names = n.run('clubNames()');
  for (const x of ['Taylor Vanbrook', 'Kristin Jessop', 'Jessica Cobbett', 'Aly', 'Lora']) assert.ok(names.includes(x), x);
  for (const x of ['Taylor', 'Kristin', 'Jessica']) assert.ok(!names.includes(x), x);
  assert.ok(n.run('baseSquadNames()').includes('Kristin')); // the claim list still shows the Squad by first name
  assert.ok(n.run('squadNames()').includes('Kristin Jessop') && !n.run('squadNames()').includes('Kristin'));
}
console.log('PASS: claimed names replace placeholders');

// Meet the Squad shows the full name on a claimed card; the coordinator checklist includes approved applicants.
{
  const q = boot(); q.run(`squadClaims = [{ claimed:'Kristin', name:'Kristin Jessop' }]; renderSquad();`);
  assert.match(q.html('#squad-grid'), /<h3>Kristin Jessop<\/h3>/); assert.match(q.html('#squad-grid'), /<h3>Aly<\/h3>/);
  q.run(require('node:fs').readFileSync(root + '/club.js', 'utf8'));
  const html = q.run(`coordClaims({ accounts:[{ name:'Kristin Jessop', claimed:'Kristin', hasPassword:true }], members:[{ name:'Kristin Jessop', status:'Active' }, { name:'Dana Park', status:'Active' }, { name:'Old Timer', status:'Alumni' }] })`);
  assert.match(html, /Dana Park/); assert.doesNotMatch(html, /Old Timer/); assert.equal((html.match(/Kristin Jessop/g) || []).length, 1);
}
console.log('PASS: claimed cards and applicants');

// Casting calls creators post: who each is for, the poster can edit, the cast steps work, and the post form.
{
  const c = boot(), calls = `[{ id:'call-a', title:'Stroller Fold Race', audience:'network', description:'Fastest fold wins.', instructions:'Film one fold.', steps:['Hold the phone upright'], questions:['Which stroller?'], deadline:'', lead:'Kristin Jessop', open:true, status:'open', review:'', mine:false, responses:2 },
    { id:'call-b', title:'Car Seat Myths', audience:'public', description:'One myth, busted.', instructions:'Say the myth, then the truth.', steps:[], questions:[], deadline:'', lead:'Taylor Vanbrook', open:true, status:'open', review:'waiting', mine:true, responses:0 },
    { id:'call-c', title:'Closed One', audience:'network', description:'x', instructions:'y', steps:[], questions:[], deadline:'', lead:'Taylor Vanbrook', open:false, status:'closed', review:'', mine:true, responses:1 }]`;
  c.run(`liveCalls = ${calls}; renderCasting();`);
  const h = c.html('#casting-projects');
  assert.match(h, /Stroller Fold Race/); assert.match(h, /Posted by<\/dt><dd>Kristin Jessop/); assert.match(h, /<span>Film:<\/span> Film one fold\./); assert.match(h, /Creators Club only/);
  assert.match(h, /Creators Club for now · public once approved/); assert.doesNotMatch(h, /Closed One/);
  assert.match(h, /data-action="call-edit" data-call="call-b"/); assert.doesNotMatch(h, /data-call="call-a"/); // only your own calls
  assert.match(h, /data-action="cast" data-project="call-a">Film &amp; answer/);
  c.run("openPanel('cast',{project:'call-a'})"); assert.match(c.html('#modal-body'), /Hold the phone upright/);
  c.run("openCast('call-a', 2)"); assert.match(c.html('#modal-body'), /Which stroller\?/);
  c.run("openPanel('call-edit',{call:'call-b'})"); { const f = c.html('#modal-body');
    assert.match(f, /id="call-form"/); assert.match(f, /value="Car Seat Myths"/); assert.match(f, /value="public" checked/); assert.match(f, /Close call/); }
  c.run("openPanel('call-new',{idea:'fx-registry'})"); { const f = c.html('#modal-body');
    assert.match(f, /For your idea “Fixture Registry Idea”/); assert.match(f, /value="network" checked/); assert.match(f, /once Taylor, Sarah or Linden approves it/); }
  c.run("openPanel('my-ideas')"); { const m = c.html('#modal-body');
    assert.match(m, /Car Seat Myths/); assert.match(m, /Waiting for approval/); assert.match(m, /Closed One/); assert.doesNotMatch(m, /Stroller Fold Race/); }
  // Signed out: approved public calls carry the open label (the script sends no others).
  const o = boot(undefined, false, new Map());
  o.run(`liveCalls = [{ id:'call-p', title:'Bath Time Tips', audience:'public', description:'One tip.', instructions:'Film it.', steps:[], questions:[], deadline:'', lead:'Lora' }]; renderCasting();`);
  assert.match(o.html('#casting-projects'), /Bath Time Tips/); assert.match(o.html('#casting-projects'), /Open to Tot Squad specialists · no sign-in/); assert.doesNotMatch(o.html('#casting-projects'), /call-edit/);
  // Dashboard card and coordinator review (club.js).
  c.run(require('node:fs').readFileSync(root + '/club.js', 'utf8'));
  { const card = c.run('myIdeasCard()'); assert.match(card, /2 ideas/); assert.match(card, /1 casting call open, 1 waiting for public approval/); assert.match(card, /data-action="my-ideas"/); }
  // Casting calls live on the dashboard once signed in: every open call, with its action and Edit for your own.
  // Release 2 (Dec 9, 2026): the card previews two calls with the count and See all; expanded (See all, or arriving from the
  // Opportunities navigation) it shows every open call, with its action and Edit for your own, as before.
  { c.run('castAll = false'); const pv = c.run('castingCard()'); assert.match(pv, /id="dash-casting"/); assert.equal((pv.match(/<li class="cast-row">/g) || []).length, 2);
    assert.match(pv, /4 casting calls are open now/); assert.match(pv, /<button class="button secondary" type="button" data-cast-all aria-controls="cast-list" aria-expanded="false">See all 4 opportunities<\/button>/); assert.match(pv, /data-action="call-new"/); assert.doesNotMatch(pv, /Closed One/);
    c.run('castAll = true'); const cc = c.run('castingCard()'); assert.equal((cc.match(/<li class="cast-row">/g) || []).length, 4); assert.match(cc, /Stroller Fold Race/); assert.match(cc, /Car Seat Myths/); assert.doesNotMatch(cc, /Closed One/);
    assert.match(cc, /Meet the Squad, Part 2/); assert.match(cc, /data-action="call-edit" data-call="call-b"/); assert.match(cc, /data-action="call-new"/); assert.match(cc, /aria-expanded="true">Show fewer/); c.run('castAll = false'); }
  // Signed in, the public sections (casting, published Reels, Meet the Squad, the path) are hidden.
  { const html = require('node:fs').readFileSync(root + '/index.html', 'utf8');
    assert.match(html, /<section class="section" id="casting"[^>]*data-public>/);
    assert.match(html, /<section class="section" id="made" aria-labelledby="gallery-title">/); // Dec 5: members see Made by the Squad (and Share) too
    { const community = html.split('id="community"')[1].split('</section>')[0]; assert.match(html, /<section class="section community" id="community"[^>]*data-public>/);
      assert.doesNotMatch(community, /id="squad"/); // Dec 7: Meet the Squad is its own public section, right after Community
      assert.match(html, /<section class="section squad-directory" id="squad" aria-labelledby="squad-title" data-public>[\s\S]*?<h2 id="squad-title">Meet the Squad<\/h2>[\s\S]*?id="squad-grid"[\s\S]*?id="squad-toggle"[\s\S]*?<\/section>/); }
    assert.match(html, /<section class="hero"[^>]*data-public>/); assert.match(html, /<ol class="contribution-steps"/); assert.doesNotMatch(html, /permission to use the footage/); assert.match(html, /<li data-mentor><a href="#dash-casting">Opportunities<\/a><\/li>/); }
  { const tab = c.run(`coordCalls({ calls: ${calls} })`); assert.match(tab, /Approve for the public page/); assert.match(tab, /data-coord-call="call-b" data-decision="club"/); assert.match(tab, /data-coord-call="call-c" data-decision="open">Reopen/); }
}
console.log('PASS: creator casting calls, My ideas');

// Casting calls ask for videos, photos or both (Dec 3, 2026): every label follows the call, files are checked against it
// on the page (and again by the script), calls without a type stay video, and the gallery names what was actually sent.
(async () => {
  const c = boot(), calls = JSON.stringify([
    { id:'call-h', title:'Let me pick your stroller based solely on vibes.', audience:'network', media:'photo', description:'Your vibe, your stroller.', instructions:'I just need headshots!', steps:[], questions:['Song on repeat, favorite childhood movie, go to coffee order'], deadline:'', lead:'Kristin Jessop', open:true, status:'open', review:'', mine:false, responses:0 },
    { id:'call-m', title:'Say Hi', audience:'network', media:'both', description:'A hello.', instructions:'A photo or a 5-second hello.', steps:[], questions:[], deadline:'', lead:'Taylor Vanbrook', open:true, status:'open', review:'', mine:true, responses:0 },
    { id:'call-v', title:'Squad Cup Signal', audience:'network', description:'Choose your side.', instructions:'5 to 10 second video.', steps:[], questions:[], deadline:'', lead:'Victoria Marlow', open:true, status:'open', review:'', mine:false, responses:0 }]);
  c.run(`liveCalls = ${calls}; castVideos = { ok:true, calls:[] }; castVideosState = 'done'; renderCasting();`);
  let h = c.html('#casting-projects');
  assert.match(h, /data-project="call-h">Send your photos<\/button>/); assert.match(h, /<span>Photograph:<\/span> I just need headshots!/); assert.match(h, /No photos sent in yet\./);
  assert.match(h, /data-project="call-m">Send your submission<\/button>/); assert.match(h, /<span>Send:<\/span> A photo or a 5-second hello\./); assert.match(h, /No submissions yet\./);
  assert.match(h, /data-project="call-v">Send your video<\/button>/); assert.match(h, /<span>Film:<\/span> 5 to 10 second video\./); // no type on record: a video call, as before
  assert.match(h, /data-project="meet-the-squad-part-2">Send your video<\/button>/); assert.match(h, /data-project="round-up-pointing">Film &amp; answer<\/button>/); // the content.js calls are unchanged
  // A photo call's flow: Take your photos → Answer the questions → Send it, with no video framing anywhere.
  c.run("openCast('call-h', 1)"); let b = c.html('#modal-body');
  assert.match(b, /<li aria-current="step">1 · Take your photos<\/li><li>2 · Answer the questions<\/li><li>3 · Send it<\/li>/); assert.match(b, /<h3>Take your photos<\/h3>/); assert.match(b, /<ol class="cast-howto"><li>I just need headshots!<\/li><\/ol>/); assert.match(b, />I have my photos<\/button>/);
  c.run("openCast('call-h', 3)"); b = c.html('#modal-body');
  assert.match(b, /<label for="cs-file">Your photos<\/label>\s*<input id="cs-file" type="file" accept="image\/jpeg,image\/png,image\/webp,image\/heic,image\/heif,\.heic,\.heif" multiple required>/);
  assert.match(b, /JPEG, PNG, WebP or HEIC, up to 25 MB each\. Your first name and last initial show on this call for every specialist\. Signed-in Creators Club members can see the photos\./); // Dec 6, 2026: "Pick all your photos at once" retired: the picker takes more later
  assert.match(b, /Drag and drop your photos here, or browse your device\.[\s\S]*You can add more photos before submitting\.[\s\S]*Choose one or more photos from your device\. You can add more before submitting\./);
  assert.doesNotMatch(b, /9:16|Vertical|video|filmed|footage/i); assert.match(b, /agreed to be photographed/); assert.match(b, />Send my photos &amp; answers<\/button>/);
  c.run("openCast('call-m', 2)"); b = c.html('#modal-body');
  assert.match(b, /1 · Prepare your submission/); assert.match(b, /<label for="cs-file">Your photos or videos<\/label>\s*<input id="cs-file" type="file" accept="video\/\*,image\/jpeg,[^"]*\.heif" multiple required>/); assert.match(b, />Send my submission<\/button>/);
  c.run("openCast('call-v', 2)"); b = c.html('#modal-body');
  assert.match(b, /1 · Film it/); assert.match(b, /<input id="cs-file" type="file" accept="video\/\*" multiple required>/); assert.match(b, /Vertical \(9:16\), up to 2 GB each\./); assert.match(b, />Send my video<\/button>/); // Dec 5, 2026 (approved): several videos at once, like every other call
  // Files are checked against the call before anything uploads; a HEIC with no type goes up as image/heic.
  const file = (name, type, size = 3e6) => ({ name, type, size });
  assert.match(c.run(`castFileProblem('photo', ${JSON.stringify(file('clip.mov', 'video/quicktime'))})`), /This call takes photos/);
  assert.match(c.run(`castFileProblem('photo', ${JSON.stringify(file('big.jpg', 'image/jpeg', 30 * 1024 ** 2))})`), /up to 25 MB/);
  assert.match(c.run(`castFileProblem('photo', ${JSON.stringify(file('scan.pdf', 'application/pdf'))})`), /can’t be sent/);
  assert.equal(c.run(`castFileProblem('photo', ${JSON.stringify(file('IMG_1.HEIC', ''))})`), ''); assert.equal(c.run(`castFileType(${JSON.stringify(file('IMG_1.HEIC', ''))})`), 'image/heic');
  assert.match(c.run(`castFileProblem('video', ${JSON.stringify(file('me.jpg', 'image/jpeg'))})`), /Choose videos up to 2 GB/); // video calls: as before
  assert.equal(c.run(`castFileProblem('both', ${JSON.stringify(file('me.png', 'image/png'))})`), ''); assert.equal(c.run(`castFileProblem('both', ${JSON.stringify(file('hi.mp4', 'video/mp4', 1.5 * 1024 ** 3))})`), '');
  assert.match(c.run(`castFileProblem('both', ${JSON.stringify(file('notes.txt', 'text/plain'))})`), /photos \(JPEG, PNG, WebP or HEIC\) or videos/);
  // Sending a mix to a "Photos or videos" call: each file starts with its own type; the thank-you names what went.
  const sent = []; c.ctx.setTimeout = () => {}; c.ctx.document.getElementById = id => c.el('#' + id);
  c.run(`uploadRequest = async req => { globalThis.__sent.push(req); return { ok: true, uploadUrl: 'https://upload.example/' + req.fileName }; }; putFile = async (url, f, p, type) => { globalThis.__put.push([f.name, type]); return ''; };`);
  c.ctx.__sent = sent; c.ctx.__put = [];
  c.run("openCast('call-m', 2)"); Object.assign(c.el('#cs-name'), { value: 'Pat Lee' }); Object.assign(c.el('#cs-contact'), { value: '' }); c.el('#cs-agree').checked = true;
  c.el('#cs-file').files = [file('IMG_2.HEIC', ''), file('hello.mp4', 'video/mp4')]; c.el('#cs-go').disabled = false;
  for (const i of [0, 1]) Object.assign(c.el('#cast-' + i), { querySelector: () => ({ value: 0, textContent: '' }), classList: { add() {} } });
  await c.run("sendCast(projectById('call-m'))");
  assert.deepEqual(sent.filter(r => r.action === 'cast-start').map(r => [r.project, r.fileName, r.type]), [['Say Hi', 'IMG_2.HEIC', 'image/heic'], ['Say Hi', 'hello.mp4', 'video/mp4']]);
  assert.deepEqual(JSON.parse(JSON.stringify(c.ctx.__put)), [['IMG_2.HEIC', 'image/heic'], ['hello.mp4', 'video/mp4']]);
  assert.match(c.html('#modal-body'), /<h3>Your submission is in!<\/h3><p>Thanks, Pat\. We have 2 files for Say Hi/);
  // The gallery: photos get a camera card and View; videos keep their length and Watch; the count names what's there.
  c.run(`castVideos = { ok:true, calls:[{ title:'Say Hi', media:'both', count:2, videos:[
    { id:'1photoAbcdefghijklmnopqrstuv', kind:'photo', from:'Pat Lee', who:'0a1b2c3d4e5f6071', title:'IMG 2', sent:'2026-12-03T10:00:00Z', url:'https://drive.google.com/file/d/1photoAbcdefghijklmnopqrstuv/view', thumbnail:'https://lh3.googleusercontent.com/ph=s400', length:'' },
    { id:'1videoAbcdefghijklmnopqrstuv', from:'Pat Lee', who:'0a1b2c3d4e5f6071', title:'Hello', sent:'2026-12-03T09:00:00Z', url:'https://drive.google.com/file/d/1videoAbcdefghijklmnopqrstuv/view', thumbnail:'https://lh3.googleusercontent.com/vi=s400', length:'0:05' }] },
    { title:'Let me pick your stroller based solely on vibes.', media:'photo', count:1, videos:[{ id:'1headAbcdefghijklmnopqrstuvw', kind:'photo', from:'Kristin Jessop', who:'9f8e7d6c5b4a3921', title:'Headshot', sent:'2026-12-03T08:00:00Z', url:'https://drive.google.com/file/d/1headAbcdefghijklmnopqrstuvw/view', thumbnail:'' }] }] }; castVideosState = 'done'; renderCasting();`);
  h = c.html('#casting-projects');
  assert.match(h, /data-project="call-m">View 2 submissions sent in<\/button>/); assert.match(h, /data-project="call-h">View 1 photo sent in<\/button>/);
  c.run("openCastVideos('call-m')"); b = c.html('#modal-body');
  assert.match(b, /1 specialist · 2 submissions sent in\./); // Dec 9: the call opens on its contributor folders
  assert.match(b, /<strong>Pat Lee<\/strong><small>1 video · 1 photo<\/small>/);
  c.run("openCastVideos('call-m', 'w:0a1b2c3d4e5f6071')"); b = c.html('#modal-body'); // the same cards, inside Pat's folder
  assert.match(b, /<h3>Pat Lee’s folder<\/h3><p>1 video · 1 photo, newest first<\/p>/);
  assert.match(b, /<article class="clip-card tint-plum clip-photo"><div class="clip-thumb" data-art="camera"><img src="https:\/\/lh3\.googleusercontent\.com\/ph=s400"[^>]*><\/div>\s*<h3>IMG 2<\/h3><p>Photo · /);
  assert.match(b, /data-watch="1photoAbcdefghijklmnopqrstuv" data-watch-photo [^>]*>View<\/button>/); assert.match(b, /data-done="Photo link copied\."/);
  assert.match(b, /<span class="clip-length">0:05<\/span>/); assert.match(b, /data-watch="1videoAbcdefghijklmnopqrstuv" data-watch-title[^>]*>Watch<\/button>/);
  c.run("openCastVideos('call-h')"); b = c.html('#modal-body'); assert.match(b, /1 specialist · 1 photo sent in\. Open a folder to see what each person sent/);
  c.run("openCastVideos('call-h', 'w:9f8e7d6c5b4a3921')"); b = c.html('#modal-body'); assert.match(b, /1 photo, newest first/); assert.match(b, /data-art="camera"><svg/); // no preview yet: the camera drawing
  c.run("openPlayer.photo = true; openPlayer('1photoAbcdefghijklmnopqrstuv', 'Pat Lee', 'https://drive.google.com/file/d/1photoAbcdefghijklmnopqrstuv/view', 'call-m', false, '')"); b = c.html('#modal-body');
  assert.match(b, /class="player player-photo"/); assert.match(b, /title="Pat Lee, photo"/); assert.match(b, />Back to all submissions<\/button>/);
  // Signed out: who sent photos, never the photos themselves (the script sends none); videos keep their preview.
  const o = boot(undefined, false, new Map());
  o.run(`liveCalls = [{ id:'call-pub', title:'Headshot Day', audience:'public', media:'photo', description:'x', instructions:'A headshot.', steps:[], questions:[], deadline:'', lead:'Lora' }]; castVideos = { ok:true, public:true, calls:[{ title:'Headshot Day', media:'photo', count:2, videos:[{ kind:'photo', from:'Pat L.', who:'1111aaaa2222bbbb', sent:'2026-12-03T10:00:00Z' }, { kind:'photo', from:'Amy M.', who:'3333cccc4444dddd', sent:'2026-12-02T10:00:00Z' }] }] }; castVideosState = 'done'; renderCasting();`);
  h = o.html('#casting-projects'); assert.match(h, /See who sent photos \(2\)/); assert.doesNotMatch(h, /call-videos-peek/);
  o.run("openCastVideos('call-pub')"); b = o.html('#modal-body');
  assert.match(b, /2 specialists · 2 photos sent in\. Creators Club members can see the photos\. <a [^>]*>Sign in<\/a> to see them\./); assert.doesNotMatch(b, /<img|data-watch|data-copy/);
  o.run("openCastVideos('call-pub', 'w:1111aaaa2222bbbb')"); assert.doesNotMatch(o.html('#modal-body'), /<img|data-watch|data-copy/); // inside a folder too
  // The post form: "What should people submit?", with the fields named to match; an older call reads as Videos only.
  c.run("openPanel('call-new',{})"); b = c.html('#modal-body');
  assert.match(b, /<legend>What should people submit\?<\/legend>/); assert.match(b, /value="video" checked><span><strong>Videos only<\/strong>/); assert.match(b, /value="photo"><span><strong>Photos only<\/strong>/); assert.match(b, /value="both"><span><strong>Photos or videos<\/strong>/);
  assert.match(b, /id="cf-what-l">What should people film\?<\/label>/);
  c.run("openPanel('call-edit',{call:'call-m'})"); b = c.html('#modal-body'); assert.match(b, /value="both" checked/); assert.match(b, /id="cf-what-l">What should people send\?<\/label>/);
  c.run(`liveCalls.push({ id:'call-old', title:'Old Call', audience:'network', description:'x', instructions:'y', steps:[], questions:[], deadline:'', lead:'Taylor Vanbrook', open:true, status:'open', mine:true }); openPanel('call-edit',{call:'call-old'})`);
  assert.match(c.html('#modal-body'), /value="video" checked/);
  // Dashboard (club.js): the casting card, My active projects and the coordinators' view use the same words.
  c.run(require('node:fs').readFileSync(root + '/club.js', 'utf8'));
  c.run('castAll = true'); // every call showing (Release 2: the dashboard previews two until See all)
  const cc = c.run('castingCard()'); assert.match(cc, /data-project="call-h">Send your photos<\/button>/); assert.match(cc, /data-project="call-m">Send your submission<\/button>/); assert.match(cc, /data-project="call-v">Send your video<\/button>/);
  c.run('liveIdeas = []'); const rows = JSON.parse(c.run('JSON.stringify(activeProjects())')); const mine = rows.find(r => r.title === 'Say Hi');
  assert.match(mine.links[0], />View 2 submissions<\/button>/); assert.equal(mine.next, 'See what’s come in so far.');
  const tab = c.run(`coordCalls({ calls: ${calls} })`); assert.match(tab, /<dt>People submit<\/dt><dd>Photos<\/dd>/); assert.match(tab, /<dt>What to photograph<\/dt><dd>I just need headshots!<\/dd>/); assert.match(tab, /<dt>People submit<\/dt><dd>Videos<\/dd>/);
  console.log('PASS: casting calls for photos, videos or both');
})().catch(err => { console.error(err); process.exit(1); });

// Idea Bank while the sheet loads: placeholders, never the empty "Pitch an idea" state; a failed load says so.
{
  const L = boot({ ideas: [] });
  L.run("globalThis.fetch = () => new Promise(() => {}); liveIdeas = null; ideasState = 'loading'; renderIdeas();");
  assert.match(L.html('#idea-grid'), /idea-loading/); assert.doesNotMatch(L.html('#idea-grid'), /The Idea Bank is open/); assert.equal(L.html('#idea-filters'), '');
  L.run("ideasState = 'failed'; renderIdeas();"); assert.match(L.html('#idea-grid'), /didn’t load/); assert.match(L.html('#idea-grid'), /data-ideas-retry/);
  L.run("ideasState = 'done'; renderIdeas();"); assert.match(L.html('#idea-grid'), /The Idea Bank is open/); // loaded and truly empty
}
console.log('PASS: Idea Bank loading state');

// Social templates: a public resource that opens Tot Squad's Canva templates (no template photos on the site).
{
  const T = boot(); T.run('renderGuides()');
  assert.match(T.html('#public-guides'), /data-action="templates"/); assert.match(T.html('#resource-links'), /Social templates/);
  T.run("openPanel('templates')"); const m = T.html('#modal-body');
  assert.match(m, /href="https:\/\/canva\.link\/ifqvvtay28yrfmk"/); assert.match(m, /This or That/); assert.doesNotMatch(m, /<img/);
}
console.log('PASS: social templates');

// Landing page redesign: one public page, both routes equally findable, membership boundaries in words.
{
  const html = require('node:fs').readFileSync(root + '/index.html', 'utf8');
  // Hero: two primary actions in the same style; Submit B-roll always opens the existing B-roll form.
  // (Dec 7, 2026) Hero: Creators Club and the tagline, then that every Specialist can take part without membership.
  // One button, Explore ways to participate; About the Creators Club is a quieter link (membership is not the way in).
  assert.match(html, /<h1 id="title">Creators Club<\/h1>\s*<p class="hero-tagline">Create\. Share\. Contribute\.<\/p>/);
  assert.match(html, /<p class="hero-lede">A creative space for every Baby Specialist\. Whether you have an idea, a few seconds of footage or simply want to support the Squad, there’s a place for you here\.<\/p>\s*<p class="hero-note">No membership needed to participate\.<\/p>/);
  assert.match(html, /<div class="button-row hero-actions"><a class="button" href="#participate">Explore ways to participate<\/a><a class="text-button hero-about" href="#community">About the Creators Club<\/a><\/div>/);
  { const hero = html.split('<section class="hero"')[1].split('</section>')[0]; assert.doesNotMatch(hero, /Join the Creators Club|data-action="apply"|class="button secondary"/); }
  assert.match(html, /<article class="compare-card" id="join">[\s\S]*data-action="apply">Apply to the Creators Club<\/button>/); // Join lands on the application
  // Ways to participate: four public entry points, each with one action that reuses an existing flow.
  const ways = html.split('id="participate"')[1].split('</section>')[0];
  // (Dec 5, 2026) Four action-led cards; each still opens the same flow as before.
  assert.deepEqual([...ways.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]), ['Join a collaboration', 'Share some footage', 'Share an idea', 'Share Squad content']);
  assert.match(ways, /href="#casting">Explore opportunities</); assert.match(ways, /data-action="upload" data-dest="broll" data-broll-submit>Submit B-roll</); assert.match(ways, /href="#squad-pitch">Pitch an idea</); assert.match(ways, /href="#made">Explore Squad Reels</);
  for (const m of (html.match(/<(button|a)\b[^>]*>Submit B-roll</g) || [])) assert.match(m, /data-action="upload" data-dest="broll"/, m);
  // Directions are beside each task, not inside the hero; each has three steps.
  const hero = html.split('<section class="hero"')[1].split('</section>')[0];
  assert.doesNotMatch(hero, /contribution-steps|class="routes"/);
  // (Dec 7, 2026) Wanted shots keeps its three steps (they explain the review); each casting card already says who can
  // join, what to film and how to send it, so Current opportunities has no separate strip.
  { const section = html.split('id="wanted"')[1].split('</section>')[0];
    assert.equal((section.match(/class="contribution-number"/g) || []).length, 3);
    assert.match(section, /<p class="wanted-lead">No casting call needed: a few seconds of everyday footage can help the next Squad Reel\.<\/p>/); }
  { const section = html.split('id="casting"')[1].split('</section>')[0];
    assert.doesNotMatch(section, /contribution-steps/); assert.match(section, /Each card says who can join, what to film or photograph, how to send it and any deadline\./); }
  assert.match(html, /If approved, your clip joins the member library/);
  assert.match(html, /Approval doesn’t guarantee a Reel/);
  // Community comparison and the one enrollment statement.
  assert.match(html, /Open to Tot Squad specialists<\/span>/); assert.match(html, /By application<\/span>/);
  assert.match(html, /<strong>1 feed post<\/strong> a month/); assert.match(html, /<strong>1 Instagram story<\/strong> a week/); assert.doesNotMatch(html, /weekly feed post/i);
  assert.equal((html.match(/Membership is by application only\./g) || []).length, 1);
  // Order (Dec 7, 2026): hero, ways in, the Scrapbook right under them, opportunities (casting, wanted shots), made,
  // community and membership, the Meet the Squad directory, resources, questions. The pitch form is a dialog, not a section.
  const order = ['class="hero"','id="participate"','id="scrapbook"','id="casting"','id="wanted"','id="made"','id="community"','id="squad"','id="guides"','id="questions"'].map(x => html.indexOf(x));
  assert.match(html, /<h2 id="community-title">Community and membership<\/h2><p>Every Tot Squad Baby Specialist is already part of the Squad, and everything above is open to you\. The Instagram group is where the Squad talks, open to every specialist\. The Creators Club is an optional, by-application team for ongoing creative collaboration, and members also get the private Creator Circle in Disco\.<\/p>/);
  assert.deepEqual([...order].sort((a,b) => a-b), order); assert.ok(order.every(i => i > 0));
  // Sign in lives in a dialog; the form, its alert line, autocomplete and the apply link are kept.
  assert.match(html, /<dialog id="signin-dialog"[^>]*>[\s\S]*id="mentor-signin"[\s\S]*id="signin-form"[\s\S]*<\/dialog>/);
  assert.match(html, /id="signin-name"[^>]*autocomplete="username"/); assert.match(html, /id="signin-key"[^>]*autocomplete="current-password"/);
  assert.match(html, /id="signin-note" role="alert"/); assert.match(html, /Forgot your password\? Contact Sarah or Taylor\./); assert.match(html, /data-action="apply">Apply to join/);
  // (Dec 7, 2026) The pitch form opens in its own dialog, like sign in: one form, the same fields, outside the page flow.
  assert.match(html, /<dialog id="squad-pitch" class="signin-dialog pitch-dialog" aria-labelledby="sp-title" data-public>\s*<button class="close" type="button" aria-label="Close the pitch form" data-pitch-close>×<\/button>\s*<h2 id="sp-title">Have an idea for a Squad Reel\?<\/h2>[\s\S]*<form id="sp-form" novalidate>[\s\S]*<\/form>\s*<\/dialog>/);
  assert.equal((html.match(/<form id="sp-form"/g) || []).length, 1); assert.doesNotMatch(html, /pitch-details/);
  for (const id of ['sp-name', 'sp-contact', 'sp-title-in', 'sp-series', 'sp-idea', 'sp-website', 'sp-go', 'sp-note']) assert.equal((html.match(new RegExp(`id="${id}"`, 'g')) || []).length, 1, id);
  assert.ok(html.indexOf('<dialog id="squad-pitch"') > html.indexOf('</main>'));
  assert.match(html, /Any Tot Squad Baby Specialist can pitch one; Sarah and Taylor read every idea\./);
  // No color carries eligibility: the access badges share one style.
  const css = require('node:fs').readFileSync(root + '/styles.css', 'utf8');
  assert.match(css, /\.landing \[data-public\] \.badge\.who\{[^}]*background:var\(--linen\)/);
  assert.match(css, /prefers-reduced-motion:no-preference/);
}
{
  const L = boot(undefined, false, new Map());
  // Wanted B-roll: illustrated examples only. No per-card action, no shot recorded; one Submit B-roll for the form.
  L.run('renderWanted()'); const w = L.html('#wanted-shots');
  assert.equal((w.match(/<li class="shot/g) || []).length, 4);
  assert.match(w, /Slow walk down the baby aisle, wide<\/h3><p>Walk slowly; keep the phone steady\./); assert.match(w, /Something else useful/);
  assert.match(w, /<img/); assert.doesNotMatch(w, /data-action|<button|<a /);
  const acts = L.html('#wanted-actions');
  assert.match(acts, /data-action="upload" data-dest="broll"[^>]*>Submit B-roll</); assert.match(acts, /See wanted shots/); assert.doesNotMatch(acts, /data-shot|data-wanted/);
  // Meet the Squad: everyone in one alphabetical list, the leader included; six show until it opens.
  L.run('renderSquad()'); const names = [...L.html('#squad-grid').matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]);
  assert.deepEqual(names, [...names].sort((a,b) => a.localeCompare(b, 'en', { sensitivity:'base' }))); assert.ok(names.includes('Jen'));
  assert.match(L.html('#squad-grid'), /Leader spotlight/);
  // Casting: an empty list offers B-roll instead.
  L.run('liveCalls = []; content.activeCollaborations = []; renderCasting()');
  assert.match(L.html('#casting-projects'), /No calls are open right now\./); assert.match(L.html('#casting-projects'), /data-dest="broll"[^>]*>Submit B-roll/);
}
console.log('PASS: landing page structure');

// Release checks: full casting details before sending, wanted-shots link, sign-in feedback, and no preview code in production.
{
  const fs = require('node:fs');
  const C = boot(undefined, false, new Map()); C.run('renderCasting()'); const cards = C.html('#casting-projects');
  assert.match(cards, /<details class="call-more"><summary>Full details<\/summary>/);
  assert.match(cards, /Who can join<\/dt><dd>Open to Tot Squad specialists · no sign-in/);
  // Due (Dec 5, 2026): shown with its date on the card and in Full details when a call has one; no "Not announced" line otherwise.
  assert.doesNotMatch(cards, /Not announced/); assert.doesNotMatch(cards, /<dt>Due<\/dt>/);
  { const D = boot(undefined, false, new Map()); D.run("content.activeCollaborations.forEach(p => { if (p.status === 'casting') p.submissionDeadline = '2099-01-10'; }); renderCasting()");
    const due = D.html('#casting-projects'); assert.match(due, /<dl class="call-meta">[\s\S]*?<dt>Due<\/dt><dd><time datetime="2099-01-10">/); assert.match(due, /<dl class="cast-facts">[\s\S]*?<dt>Due<\/dt><dd><time datetime="2099-01-10">/); }
  assert.match(cards, /What to film:<\/strong> A short clip: catch the sunshine toy, smile for a second, and pass it the other way\. No talking needed\./); // the whole instruction, not the summary
  assert.match(cards, /How to send:<\/strong> Use Send your video on this call/);
  C.run("openCast(castingProjects().find(p => p.openCall && !p.openCall.toy).id, 1)"); assert.match(C.html('#modal-body'), /class="cast-facts"/);
  C.run('renderWanted()'); assert.match(C.html('#wanted-actions'), /href="b-roll\.html(\?embed=1)?#most-wanted" data-tool-page="b-roll\.html#most-wanted"[^>]*>See wanted shots/);
  assert.match(fs.readFileSync(root + '/b-roll.html', 'utf8'), /<button type="button" class="tool" id="most-wanted" data-action="broll-shots">/); // Dec 2026: the toolkit's Shots we want card
  const html = fs.readFileSync(root + '/index.html', 'utf8');
  assert.match(html, /<p class="toast" id="toast" role="status" aria-live="polite" hidden><\/p>/); // "You’re signed in" is announced
  // Production never runs the preview: no test backend flag, no localhost endpoint, preview kit is git-ignored.
  const content = fs.readFileSync(root + '/content.js', 'utf8');
  assert.doesNotMatch(content, /testBackend|localhost|__test-backend|preview-creator-pass|Preview-Coord/);
  for (const f of ['script.js', 'club.js', 'index.html', 'b-roll.html', 'photos.html', 'ideas.html', 'reels.html']) assert.doesNotMatch(fs.readFileSync(root + '/' + f, 'utf8'), /localhost|__test-backend|preview-creator-pass|Preview-Coord|squad-pass-1/, f);
  assert.match(fs.readFileSync(root + '/.gitignore', 'utf8'), /^\.qa\/$/m);
  assert.match(content, /uploadEndpoint: 'https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec'/);
  assert.equal(C.run('SIMULATED()'), false); assert.equal(C.run("simulatedNote()"), '');
  const S = boot({ testBackend: true }, false, new Map()); assert.match(S.run('simulatedNote()'), /Preview only: This upload was simulated\. No file reached Drive\./);
}
console.log('PASS: release checks');

// Graphics: decorative art is hidden from assistive technology; every direction stays in text.
{
  const fs = require('node:fs'); const html = fs.readFileSync(root + '/index.html', 'utf8');
  for (const m of html.match(/<svg class="art[^>]*>/g) || []) assert.match(m, /aria-hidden="true"/, m);
  const G = boot(undefined, false, new Map()); G.run('renderCasting(); renderWanted(); renderGuides()');
  const cards = G.html('#casting-projects');
  // Dec 5, 2026 (Taylor): the first two calls (Meet the Squad, Part 2 and Round Up: Point & Answer) show no preview
  // image and no empty art box; a call that doesn't set cardArt still shows its thumbnail, with alt text.
  assert.doesNotMatch(cards, /class="call-art|call-art-photo/);
  assert.match(G.run(`callArt({ title: 'Some call', thumbnail: 'images/meet-the-squad.jpg' })`), /<img class="call-art-photo" src="images\/meet-the-squad\.jpg" alt="Some call preview"/);
  assert.match(G.run(`callArt({ title: 'Own photo', cardArt: { photo: 'images/round-up-strollers.jpg', photoAlt: 'Alt' }, thumbnail: 'x' })`), /src="images\/round-up-strollers\.jpg" alt="Alt"/);
  assert.doesNotMatch(cards, /class="call-art-seq"|class="call-art-steps"/);
  assert.match(cards, /What to film:<\/strong> A short clip: catch the sunshine toy/); // directions still in text
  for (const m of cards.match(/<svg class="art[^>]*>/g) || []) assert.match(m, /aria-hidden="true"/);
  const shots = G.html('#wanted-shots'); assert.equal((shots.match(/class="shot-still"/g) || []).length, 4); // existing library stills replace instruction icons
  // Each card's still shows the shot it asks for (Dec 16, 2026: stills from the B-Roll Library, not early stand-ins).
  { const cards = shots.split('<li ').slice(1), src = c => (c.match(/<img src="([^"]+)"/) || [])[1];
    assert.deepEqual(cards.map(src), ['images/broll-wanted-aisle.jpg', 'images/broll-wanted-fold.jpg', 'images/broll-wanted-car-seat.jpg', 'images/broll-wanted-gear.jpg']);
    for (const f of cards.map(src)) assert.ok(fs.existsSync(root + '/' + f), f); }
  assert.doesNotMatch(shots, /<svg/);
  assert.match(shots, /Walk slowly; keep the phone steady\./); assert.doesNotMatch(shots, /<button|<a |data-action/);
  const guides = G.html('#public-guides'); assert.match(guides, /pv-brand/); assert.match(guides, /pv-film/); assert.match(guides, /images\/broll-wagons\.jpg/);
  assert.equal((guides.match(/class="tool tool-preview"/g) || []).length, 7); // Photo Bucket has a header too, like B-roll
  assert.match(guides, /href="photos\.html[^"]*"[^>]*><span class="pv pv-photos" aria-hidden="true">(<img src="images\/photo-bucket-[1-4]\.jpg" alt="" loading="lazy" width="56" height="56">){4}<\/span><span class="tool-text"><strong>Photo Bucket<\/strong><span>Browse and share Squad moments from across the country\.<\/span>/);
  for (let n = 1; n <= 4; n++) assert.ok(fs.statSync(root + '/images/photo-bucket-' + n + '.jpg').size < 15000); // small local copies, never the gallery
  assert.doesNotMatch(html + cards + guides, /squad-cup|Squad Cup/i); // the Squad Cup recap is an idea, not published content
}
console.log('PASS: graphics');

// Creators add ideas straight to the Idea Bank; B-roll Drive links come only from the signed-in endpoint.
{
  const fs = require('node:fs');
  const ideasHtml = fs.readFileSync(root + '/ideas.html', 'utf8');
  assert.match(ideasHtml, /<button class="button" type="button" data-action="idea-new">Add an idea<\/button>/); // every signed-in creator, not just coordinators
  // Signed in, "Add an idea" replaces "Pitch an idea" everywhere; the public pitch box is for signed-out visitors.
  assert.doesNotMatch(ideasHtml + fs.readFileSync(root + '/club.js', 'utf8'), /Pitch an idea|data-action="pitch"/);
  assert.doesNotMatch(fs.readFileSync(root + '/index.html', 'utf8'), /class="crew-band"/); // its two buttons repeated the dashboard's quick actions
  const me = boot(); me.run("openPanel('idea-new')"); const f = me.html('#modal-body');
  assert.match(f, /id="idea-edit-form"/); assert.match(f, />Add idea</); assert.doesNotMatch(f, /id="ie-stage"/); assert.doesNotMatch(f, /id="ie-credit"/); assert.doesNotMatch(f, /id="ie-name"/); // you, as yourself; it starts as an idea
  assert.match(fs.readFileSync(root + '/club.js', 'utf8'), /const quick = [^\n]*data-action="idea-new">Add an idea<\/button>/); // dashboard quick action
  me.run("openMyIdeas()"); assert.match(me.html('#modal-body'), /data-action="idea-new">Add an idea/); assert.doesNotMatch(me.html('#modal-body'), /data-action="pitch"/);
  me.run("liveIdeas = []; ideasState = 'done'; renderIdeas()"); assert.match(me.html('#idea-grid'), /data-action="idea-new">Add an idea/); assert.doesNotMatch(me.html('#idea-grid'), /Pitch an idea/);
  const out = boot(undefined, false, new Map()); out.run("openIdeaEdit('')"); assert.doesNotMatch(out.html('#modal-body'), /idea-edit-form/); // signed out: no form
  // A preview still that somehow carried a Drive link never shows it; only clips from the signed-in endpoint do.
  const b = boot({ brollClips: [{ id: 'x', title: 'Preview', category: 'aisles', url: 'https://drive.google.com/file/d/leak/view', credit: 'Taylor' }] });
  b.run("brollState='failed'; brollPerson='Taylor'; renderBroll(); brollState='notmember'; renderBroll()"); assert.doesNotMatch(b.html('#broll-grid'), /leak|Open in Drive|data-copy/);
  b.run(`brollLive = { ok: true, total: 1, folders: [{ name: 'Taylor', url: 'https://drive.google.com/drive/folders/t', count: 1, clips: [{ id: 'l', title: 'Live', category: 'aisles', url: 'https://drive.google.com/file/d/live/view' }] }] }; brollState='done'; brollPerson='Taylor'; renderBroll()`);
  assert.match(b.html('#broll-grid'), /Open in Drive/); assert.match(b.html('#broll-grid'), /data-copy="https:\/\/drive\.google\.com\/file\/d\/live\/view"/);
}
console.log('PASS: creators add ideas; B-roll links only for signed-in creators');

// Casting call videos: every specialist sees who sent footage, with a preview; only signed-in creators get Watch and Copy link.
{
  const fs = require('node:fs');
  const strip = (L, id) => L.run(`castVideoStrip(projectById(${JSON.stringify(id)}))`);
  const out = boot(undefined, false, new Map());
  out.run("castVideos = { ok: true, public: true, calls: [{ title: 'Meet the Squad, Part 2: Pass the Toy', count: 2, videos: [{ from: 'Kaylee K.', who: '5555eeee6666ffff', sent: '2026-11-27T10:00:00Z', length: '0:03', thumbnail: 'https://lh3.googleusercontent.com/k=s400' }, { from: 'Amy M.', who: '7777aaaa8888bbbb', sent: '2026-11-21T10:00:00Z', length: '0:04', thumbnail: '' }] }] }; castVideosState = 'done'; renderCasting()");
  const pt = out.run("castingProjects().find(p => /pass the toy/i.test(p.title)).id");
  const pubCards = out.html('#casting-projects');
  assert.match(pubCards, /class="call-videos-peek" aria-hidden="true"><img src="https:\/\/lh3\.googleusercontent\.com\/k=s400"/); // previews on the public casting cards
  assert.match(pubCards, /data-action="cast-videos" data-project="[^"]+">See who sent footage \(2\)<\/button>/); assert.doesNotMatch(pubCards, /Watch 2 videos/);
  out.run(`openCastVideos(${JSON.stringify(pt)})`); let pd = out.html('#modal-body');
  assert.match(pd, /<strong>Kaylee K\.<\/strong>/); assert.match(pd, /<strong>Amy M\.<\/strong>/); // Dec 9: one folder each, "First L." signed out
  assert.match(pd, /2 specialists · 2 videos sent in\. Creators Club members can watch the videos\. <a href="[^"]*index\.html[^"]*#mentor-signin">Sign in<\/a> to watch\./);
  assert.doesNotMatch(pd, /Watch ↗|data-copy|drive\.google|Refresh from Drive/);
  out.run(`openCastVideos(${JSON.stringify(pt)}, 'w:5555eeee6666ffff')`); pd = out.html('#modal-body');
  assert.match(pd, /<span class="clip-length">0:03<\/span>/); assert.doesNotMatch(pd, /Watch ↗|data-copy|drive\.google|data-watch/);
  // Even if a link somehow arrived, a signed-out page never shows it.
  out.run("castVideos.calls[0].videos[0].url = 'https://drive.google.com/file/d/leak/view'; castVideos.public = false"); out.run(`openCastVideos(${JSON.stringify(pt)})`);
  assert.doesNotMatch(out.html('#modal-body'), /leak/); out.run(`openCastVideos(${JSON.stringify(pt)}, 'w:5555eeee6666ffff')`); assert.doesNotMatch(out.html('#modal-body'), /leak/); assert.doesNotMatch(strip(out, pt), /Watch \d/);
  const me = boot(); me.run("castVideosState = 'loading'"); assert.match(strip(me, pt), /Loading videos sent in…/); // never "none" while loading
  me.run("castVideosState = 'failed'"); assert.match(strip(me, pt), /data-cast-videos-retry/);
  me.run(`castVideos = { ok: true, calls: [{ title: 'meet the squad, part 2: pass the toy', url: 'https://drive.google.com/drive/folders/pt', count: 2, videos: [
    { id: 'p', from: 'Pat', who: '9999cccc0000dddd', title: 'Take 1', sent: '2026-11-25T10:00:00Z', length: '0:12', url: 'https://drive.google.com/file/d/pv1/view', thumbnail: 'https://lh3.googleusercontent.com/p=s400' },
    { id: 'k', from: 'Kristin', who: 'abcdabcdabcdabcd', title: 'Take 2', url: 'https://drive.google.com/file/d/kv1/view' }] }] }; castVideosState = 'done'`);
  assert.match(strip(me, pt), /data-action="cast-videos" data-project="[^"]+">Watch 2 videos sent in<\/button>/);
  assert.match(strip(me, pt), /class="call-videos-peek" aria-hidden="true"><img src="https:\/\/lh3\.googleusercontent\.com\/p=s400" alt="" loading="lazy" referrerpolicy="no-referrer">/);
  const other = me.run("castingProjects().find(p => !/pass the toy/i.test(p.title)).id"); assert.match(strip(me, other), /No videos sent in yet\./);
  assert.match(fs.readFileSync(root + '/club.js', 'utf8'), /castVideoStrip\(p\)/); // shown under each call on the dashboard
  me.run("castVideos.public = true"); assert.match(strip(me, pt), /See who sent footage \(2\)/); me.run("castVideos.public = false"); // a signed-in page still holding the public answer shows no links
  me.run(`openCastVideos(${JSON.stringify(pt)})`); let d = me.html('#modal-body');
  assert.match(d, /2 specialists · 2 videos sent in\. Open a folder to watch what each person sent, newest first\./);
  assert.doesNotMatch(d, /data-cast-videos-refresh/); // coordinators only
  me.run(`openCastVideos(${JSON.stringify(pt)}, 'w:9999cccc0000dddd')`); d = me.html('#modal-body'); // in each folder: the same cards, links and lengths
  assert.match(d, /<h3>Take 1<\/h3><p>/); assert.match(d, /<span class="clip-length">0:12<\/span>/);
  assert.match(d, /href="https:\/\/drive\.google\.com\/file\/d\/pv1\/view"[^>]*>Watch ↗<\/a>/);
  me.run(`openCastVideos(${JSON.stringify(pt)}, 'w:abcdabcdabcdabcd')`); d = me.html('#modal-body'); assert.match(d, /data-copy="https:\/\/drive\.google\.com\/file\/d\/kv1\/view"/);
  // Senders are told who can watch: no more "only the team can see them".
  const js = fs.readFileSync(root + '/script.js', 'utf8');
  assert.doesNotMatch(js, /only the Creators Club team can see them|safe in the Squad’s private Drive/);
  assert.equal(me.run("castFileNote('video', 0)"), 'Vertical (9:16), up to 2 GB each. Your first name, last initial and a preview image show on this call for every specialist. Signed-in Creators Club members can watch the videos.'); // senders are told (unchanged for video calls)
}
console.log('PASS: casting call videos: previews for everyone, links for creators');

// Idea detail: 💡 original concept, 🎬 production, ✍️ working concept, 💬 threaded discussion.
{
  const idea = { id:'games', title:'The Baby Specialist Games', series:'reels', stage:'idea', summary:'Everyone films the three-finger salute.', concept:'A two-part games series.', howItWorks:['Salute','Pass it on'],
    credit:['Victoria Marlow'], date:'2026-11-20', lead:'Taylor Vanbrook', buildOns:[{ name:'Kristin', note:'Start with car seats.', date:'2026-11-20T18:00:00Z' }] };
  const me = boot(); // signed in as Taylor Vanbrook (claimed "Taylor")
  me.run(`liveIdeas = [${JSON.stringify(idea)}]; discCounts = { games: 4 }; liveCalls = []; renderIdeas()`);
  assert.match(me.html('#idea-grid'), /💬 4 contributions/); // live discussion counts win over the older build-ons
  me.run("openIdea('games')"); let d = me.html('#modal-body');
  // Four parts, in order, with the original concept credited to Victoria.
  const at = s => d.indexOf(s); assert.ok(at('Original concept') < at('🎬</span> Production') && at('🎬</span> Production') < at('Working concept') && at('Working concept') < at('💬</span> Creative discussion'));
  assert.match(d, /Original concept · Suggested by Victoria Marlow · Nov 20/); assert.match(d, /<dt>Original concept<\/dt><dd>Victoria Marlow<\/dd>/);
  assert.match(d, /<dt>Lead<\/dt><dd>Taylor Vanbrook<\/dd>/); assert.match(d, /<li aria-current="step">Idea<\/li>/);
  assert.match(d, /Still in the writers’ room! Help us develop this idea in the discussion below\./);
  assert.match(d, /data-disc-jump>4 contributions<\/a>/);
  assert.doesNotMatch(d, /<strong>Production discussion<\/strong>|View filming instructions|Watch on Instagram/); // no dead links before production
  // The lead (not credited) edits the working concept and production links, but not the original concept, and can't delete the idea.
  assert.equal(me.run("canEditIdea(ideas()[0])"), true); assert.equal(me.run("canDeleteIdea(ideas()[0])"), false);
  assert.match(d, /data-action="idea-edit"/); assert.doesNotMatch(d, /data-action="idea-delete"/); assert.match(d, /<summary>Set up the production thread<\/summary>/);
  me.run("openIdeaEdit('games')"); const f = me.html('#modal-body');
  assert.match(f, /<textarea id="ie-summary" maxlength="1500" readonly aria-readonly="true">/); assert.match(f, /stays as its creator wrote it/);
  assert.match(f, /id="ie-disc" type="url"/); assert.match(f, /id="ie-reel" type="url"/); assert.doesNotMatch(f, /data-action="idea-delete"/);
  // Production: a Creator Circle thread link, the linked casting call, then the published Reel.
  const thread = 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjM0ODYw?streamMsgId=abc-123';
  me.run(`liveIdeas[0].stage = 'casting'; liveIdeas[0].discussionUrl = ${JSON.stringify(thread)}; liveCalls = [{ id:'call-1', title:'Baby Specialist Games', ideaId:'games', open:true, audience:'public', instructions:'Hold up three fingers.', deadline:'2099-01-10', steps:[], questions:[] }]; openIdea('games')`);
  d = me.html('#modal-body');
  assert.match(d, /href="https:\/\/tot-squad-hub\.disco\.co\/channel\/Q2hhdENoYW5uZWw6MjM0ODYw\?streamMsgId=abc-123" target="_top" data-mentor>Open the Creator Circle thread<\/a>/); // inside Disco: opens in the hub
  assert.match(d, /data-action="cast" data-project="call-1">View filming instructions and send footage<\/button>/);
  assert.doesNotMatch(d, /writers’ room/); assert.doesNotMatch(d, /data-action="call-new"/); // a call already exists
  me.run(`liveIdeas[0].discussionUrl = 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjM0ODYw'; openIdea('games')`);
  assert.match(me.html('#modal-body'), />Open the Creator Circle<\/a><small>Look for “🎬 PRODUCTION \| The Baby Specialist Games”\.<\/small>/); // channel only: say which thread
  me.run(`liveIdeas[0].discussionUrl = 'https://tot-squad-hub.disco.co/thread/VGhyZWFkOjQ0MTU2'; openIdea('games')`);
  assert.match(me.html('#modal-body'), /href="https:\/\/tot-squad-hub\.disco\.co\/thread\/VGhyZWFkOjQ0MTU2"[^>]*>Open the Creator Circle thread<\/a>/); assert.doesNotMatch(me.html('#modal-body'), /Look for “/); // a thread's own link
  me.run(`liveIdeas[0].discussionUrl = 'https://evil.example.com/x'; openIdea('games')`);
  assert.doesNotMatch(me.html('#modal-body'), /evil/); assert.match(me.html('#modal-body'), /No Creator Circle thread linked yet\. Add it with Edit idea\./);
  me.run(`liveIdeas[0].stage = 'published'; liveIdeas[0].reelUrl = 'https://www.instagram.com/reel/DfOPl81NP3Q/'; liveIdeas[0].discussionUrl = ${JSON.stringify(thread)}; liveCalls[0].open = false; openIdea('games')`);
  d = me.html('#modal-body'); assert.match(d, /href="https:\/\/www\.instagram\.com\/reel\/DfOPl81NP3Q\/"[^>]*>Watch on Instagram/); assert.match(d, /“Baby Specialist Games” is closed\./); assert.match(d, /Open the Creator Circle thread/);
  // The starter message links back to the idea and the casting call, outside the embed.
  me.run("liveCalls[0].open = true; location.origin = 'https://t-vanderwolk.github.io'; location.pathname = '/totsquad-social-sharing/ideas.html'");
  const msg = me.run("starterMessage(ideas()[0])");
  assert.match(msg, /^🎬 PRODUCTION: The Baby Specialist Games\n\nLead: Taylor Vanbrook\nStatus: Published\n\n💡 Original idea: https:\/\/t-vanderwolk\.github\.io\/totsquad-social-sharing\/ideas\.html#idea=games\n🎥 Casting call: https:\/\/t-vanderwolk\.github\.io\/totsquad-social-sharing\/index\.html#call=call-1\n/);
  assert.match(msg, /CURRENT PLAN:\nA two-part games series\.\n\nWHAT WE NEED:\n• Salute\n• Pass it on\n\nNEXT STEPS:\nVideos are due/); assert.match(msg, /Let’s bring this one to life! ❤️$/); assert.doesNotMatch(msg, /embed=1/);
  // Threads: replies nest under their parent, threads newest first, removed parents keep their replies, own vs others' actions.
  me.run(`disc.games = { state:'done', total:4, next:20, moderator:false, comments:[
    { id:'c1', parentId:'', name:'Victoria Marlow', body:'What if everyone filmed the salute?', created:'2026-11-25T10:00:00Z' },
    { id:'c2', parentId:'c1', name:'Taylor Vanbrook', body:'I LOVE this! Two parts?', created:'2026-11-25T11:00:00Z', mine:true, edited:'2026-11-25T11:05:00Z' },
    { id:'c3', parentId:'c2', name:'Sarah', body:'Same dramatic opening <b>for both</b>!', created:'2026-11-25T12:00:00Z' },
    { id:'c4', parentId:'c1', name:'Kristin Jessop', body:'I’d love to help edit the finale!', created:'2026-11-25T13:00:00Z' },
    { id:'bo-x', parentId:'', name:'Kristin', body:'Start with car seats.', created:'2026-11-20T18:00:00Z', earlier:true },
    { id:'c5', parentId:'bo-x', name:'', body:'', created:'2026-11-21T18:00:00Z', deleted:true },
    { id:'c6', parentId:'c5', name:'Lora', body:'Agreed.', created:'2026-11-22T18:00:00Z' }] }`);
  let h = me.run("discussionHtml('games')");
  assert.match(h, /<label for="disc-new">Have a thought\? Build on this idea with the Squad!<\/label>/); assert.match(h, />Post comment<\/button>/);
  const order = ['What if everyone filmed', 'I LOVE this', 'Same dramatic opening', 'help edit the finale', 'Start with car seats', 'This comment was removed', 'Agreed.'].map(x => h.indexOf(x));
  assert.deepEqual([...order].sort((a, b) => a - b), order); assert.ok(order.every(x => x > 0));
  assert.match(h, /aria-controls="replies-c1">Hide replies<\/button>\s*<ol class="cmt-replies" id="replies-c1">/); // c1's replies nest under it
  assert.match(h, /Same dramatic opening &lt;b&gt;for both&lt;\/b&gt;!/); // escaped
  assert.match(h, /data-depth="2"[\s\S]*?<span class="cmt-to">↳ Taylor Vanbrook<\/span>/); assert.match(h, /just now|Nov|ago/);
  assert.match(h, /<span class="cmt-tag">Built on earlier<\/span>/); assert.match(h, /· edited<\/time>/);
  assert.match(h, /data-disc-edit="c2"/); assert.doesNotMatch(h, /data-disc-edit="c1"|data-disc-delete="c1"/); // only your own
  assert.match(h, /<span class="cmt-name removed">Removed comment<\/span>/); assert.doesNotMatch(h, /data-disc-reply="c5"/); assert.match(h, /data-disc-reply="c6"/);
  assert.match(h, /data-disc-more>Show earlier conversations<\/button>/);
  me.run("disc.games.moderator = true"); assert.match(me.run("discussionHtml('games')"), /data-disc-delete="c1">Remove<\/button>/); // coordinators moderate
  // Collapsing, replying, editing and confirming keep the unsent text.
  me.run("discCollapsed.add('c1')"); h = me.run("discussionHtml('games')"); assert.match(h, /aria-expanded="false" aria-controls="replies-c1">Show 3 replies<\/button>\s*<ol class="cmt-replies" id="replies-c1" hidden>/);
  me.run("discCollapsed.clear(); discUi = { reply:'c3', edit:'', confirm:'' }; discDraft['reply:c3'] = 'Half-typed reply'"); h = me.run("discussionHtml('games')");
  assert.match(h, /<label for="disc-reply-c3">Reply to Sarah<\/label>/); assert.match(h, />Half-typed reply<\/textarea>/); assert.match(h, />Post reply<\/button><button class="text-button" type="button" data-disc-cancel>Cancel reply<\/button>/);
  me.run("discUi = { reply:'', edit:'c2', confirm:'' }; discDraft['edit:c2'] = 'I LOVE this! Two parts? Edited'"); assert.match(me.run("discussionHtml('games')"), /<label for="disc-edit-c2">Edit your comment<\/label>[\s\S]*>I LOVE this! Two parts\? Edited<\/textarea>/);
  me.run("discUi = { reply:'', edit:'', confirm:'c2' }"); assert.match(me.run("discussionHtml('games')"), /Delete your comment\? Replies to it stay\./);
  me.run("disc.games.state = 'failed'; disc.games.error = 'The discussion didn’t load.'"); assert.match(me.run("discussionHtml('games')"), /data-disc-retry>Try again/);
  // Signed out: no discussion content, no lead or edit tools.
  const out = boot(undefined, false, new Map()); out.run(`liveIdeas = [${JSON.stringify(idea)}]; disc.games = { state:'done', comments:[{ id:'c1', parentId:'', name:'Victoria', body:'secret' }] }`);
  assert.match(out.run("discussionHtml('games')"), /The discussion is for Creators Club members\./); assert.doesNotMatch(out.run("discussionHtml('games')"), /secret/);
  assert.equal(out.run("canEditIdea(ideas()[0])"), false);
  // Deep links wait for the Idea Bank, then open the idea once.
  const dl = boot(); dl.el('#idea-grid'); dl.run(`location.hash = '#idea=games'; liveIdeas = null; openFromHash()`); assert.equal(dl.el('#modal').open, undefined);
  dl.run(`liveIdeas = [${JSON.stringify(idea)}]; openFromHash()`); assert.equal(dl.el('#modal-title').textContent, 'The Baby Specialist Games');
  dl.el('#modal-title').textContent = ''; dl.run('openFromHash()'); assert.equal(dl.el('#modal-title').textContent, ''); // once per link
}
console.log('PASS: idea detail, production panel and threaded discussion');

// B-roll library: every specialist sees all folders and clip previews from Drive; signed-in creators watch in the app.
{
  const lib = { ok: true, public: true, total: 3, folders: [{ name: 'Constance', count: 2, clips: [{ title: 'IMG 3352', category: 'other', thumbnail: 'https://lh3.googleusercontent.com/c1=s400', length: '0:04' }, { title: 'IMG 3353', category: 'other', thumbnail: '', length: '0:07' }] }, { name: 'Sarah', count: 1, clips: [{ title: 'Bugaboo fold', category: 'strollers', thumbnail: 'https://lh3.googleusercontent.com/s1=s400', length: '0:09' }] }] };
  const out = boot(undefined, false, new Map());
  out.run(`brollLive = ${JSON.stringify(lib)}; brollState = 'done'; brollPerson = ''; renderBroll()`);
  const tiles = out.html('#broll-folders');
  assert.match(tiles, /aria-label="Open Constance’s folder, 2 clips"/); assert.match(tiles, /aria-label="Open Sarah’s folder, 1 clip"/); assert.doesNotMatch(tiles, /Clips for members/);
  assert.match(tiles, /<img src="https:\/\/lh3\.googleusercontent\.com\/c1=s400"/); // previews for everyone
  out.run("brollPerson = 'Constance'; renderBroll()"); let g = out.html('#broll-grid');
  assert.match(g, /<h3>IMG 3352<\/h3>/); assert.match(g, /<span class="clip-length">0:07<\/span>/); assert.doesNotMatch(g, /data-watch|data-copy|Open in Drive|drive\.google/);
  assert.match(out.html('#broll-access'), /Watching clips and copying links is for Creators Club members/);
  // A signed-out page never shows links, even if some arrived; and the player won't open.
  out.run(`brollLive.public = false; brollLive.folders[0].clips[0].id = '1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im'; brollLive.folders[0].clips[0].url = 'https://drive.google.com/file/d/leak/view'; renderBroll()`);
  assert.doesNotMatch(out.html('#broll-grid'), /leak|data-watch/); out.run("openPlayer('1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im', 'x')"); assert.doesNotMatch(out.html('#modal-body'), /iframe/);
  // Signed out with Drive unreachable: the built-in previews still show.
  out.run("brollLive = null; brollState = 'failed'; brollPerson = ''; renderBroll()"); assert.match(out.html('#broll-folders'), /data-broll-retry/); assert.match(out.html('#broll-folders'), /class="folder-tile"/);
  // Signed in: Watch plays Drive's player in the app; Open in Drive and Copy link stay.
  const me = boot();
  me.run(`brollLive = { ok: true, total: 1, folders: [{ name: 'Constance', url: 'https://drive.google.com/drive/folders/12xX82yt8E6Tu3Tllh1L9fTfYVwOrWV_4', count: 1, clips: [{ id: '1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im', title: 'IMG 3353', category: 'other', url: 'https://drive.google.com/file/d/1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im/view', length: '0:04' }] }] }; brollState = 'done'; brollPerson = 'Constance'; renderBroll()`);
  g = me.html('#broll-grid');
  assert.match(g, /<button class="button secondary" type="button" data-watch="1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im" data-watch-title="IMG 3353" data-watch-url="https:\/\/drive\.google\.com\/file\/d\/1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im\/view">Watch<\/button>/);
  assert.match(g, /data-copy="https:\/\/drive\.google\.com\/file\/d\/1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im\/view"/); assert.match(me.html('#broll-access'), /Tap Watch to play a clip right here/);
  me.run("openPlayer('1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im', 'IMG 3353', 'https://drive.google.com/file/d/1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im/view')"); const pl = me.html('#modal-body');
  assert.match(pl, /<iframe src="https:\/\/drive\.google\.com\/file\/d\/1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im\/preview" title="IMG 3353, video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen><\/iframe>/);
  assert.match(pl, />Open in Drive ↗<\/a>|data-mentor>Open in Drive<\/a>/); assert.equal(me.el('#modal-title').textContent, 'IMG 3353');
  me.run("openPlayer('bad id <script>', 'x')"); assert.match(me.html('#modal-body'), /1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im\/preview/); // invalid IDs are ignored
  // Casting videos: Watch plays in the app too, with a way back to the list.
  me.run(`castVideos = { ok: true, calls: [{ title: 'Meet the Squad, Part 2: Pass the Toy', count: 1, videos: [{ id: '1wT6fYD8SGVcoC4KKwaoqNxFOAx9F5IFc', from: 'Kaylee Kestrel', who: 'feedfacefeedface', url: 'https://drive.google.com/file/d/1wT6fYD8SGVcoC4KKwaoqNxFOAx9F5IFc/view' }] }] }; castVideosState = 'done'`);
  const pt = me.run("castingProjects().find(p => /pass the toy/i.test(p.title)).id"); me.run(`openCastVideos(${JSON.stringify(pt)}, 'w:feedfacefeedface')`);
  assert.match(me.html('#modal-body'), new RegExp(`data-watch="1wT6fYD8SGVcoC4KKwaoqNxFOAx9F5IFc" data-watch-title="Kaylee Kestrel" data-watch-url="[^"]+" data-watch-back="${pt}">Watch</button>`));
  me.run(`openPlayer('1wT6fYD8SGVcoC4KKwaoqNxFOAx9F5IFc', 'Kaylee Kestrel', '', ${JSON.stringify(pt)})`); // Dec 9: back to the folder it was opened from
  assert.match(me.html('#modal-body'), new RegExp(`data-action="cast-videos" data-project="${pt}" data-who="w:feedfacefeedface">Back to Kaylee Kestrel’s folder</button>`));
  me.run("castFolderOpen = ''"); me.run(`openPlayer('1wT6fYD8SGVcoC4KKwaoqNxFOAx9F5IFc', 'Kaylee Kestrel', '', ${JSON.stringify(pt)})`); assert.match(me.html('#modal-body'), /data-action="cast-videos" data-project="[^"]+">Back to all videos<\/button>/);
}
console.log('PASS: B-roll previews for everyone; creators watch in the app');

// Pass the Toy: the example clip plays in the app for every specialist, signed in or not.
{
  for (const t of [boot(undefined, false, new Map()), boot()]) {
    t.run('renderCasting()'); const cards = t.html('#casting-projects');
    assert.match(cards, /<button class="text-button" type="button" data-watch="1CI722UvOi9-u6rZifKCfsSxocN2J4JJc" data-watch-open data-watch-title="Meet the Squad, Part 2: Pass the Toy: example">Watch an example<\/button>/);
    t.run("openPlayer('1CI722UvOi9-u6rZifKCfsSxocN2J4JJc', 'Pass the Toy: example', '', '', true)");
    assert.match(t.html('#modal-body'), /<iframe src="https:\/\/drive\.google\.com\/file\/d\/1CI722UvOi9-u6rZifKCfsSxocN2J4JJc\/preview"/);
    t.run("openCast('meet-the-squad-part-2', 1)"); assert.match(t.html('#modal-body'), /data-watch="1CI722UvOi9-u6rZifKCfsSxocN2J4JJc" data-watch-open[^>]*>Watch an example<\/button>[\s\S]*Watch Part 1/); // the toy step keeps Part 1 too
  }
  { const t = boot(undefined, false, new Map()); t.run('renderCasting()'); assert.match(t.html('#casting-projects'), /data-watch="1M6r5K0sg8wDCUZbZM521zxXAQV2PxvSh" data-watch-open data-watch-title="Tot Squad Round Up: Point &amp; Answer: example">Watch an example<\/button>/); // Round Up too
    t.run("openCast('round-up-pointing', 1)"); assert.match(t.html('#modal-body'), /data-watch="1M6r5K0sg8wDCUZbZM521zxXAQV2PxvSh" data-watch-open[^>]*>See an example<\/button>/); }
  assert.match(require('node:fs').readFileSync(root + '/club.js', 'utf8'), /exampleButton\(p\)/); // and on the dashboard
  // Signed out, only example clips open the player; member clips still need a sign-in.
  const out = boot(undefined, false, new Map()); out.run("openPlayer('1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im', 'member clip')"); assert.doesNotMatch(out.html('#modal-body'), /iframe/);
}
console.log('PASS: Pass the Toy example clip for every specialist');

// UX pass (Nov 30, 2026): My active projects, opportunity format, B-roll entry points, nav labels.
{
  const fs = require('node:fs');
  const t = boot(); t.run(fs.readFileSync(root + '/club.js', 'utf8')); // signed in as Taylor Vanbrook (claimed "Taylor")
  t.run(`liveIdeas = null`); assert.match(t.run('activeProjectsCard()'), /Loading your projects…/); // never "nothing" while ideas load
  t.run(`liveIdeas = [
    { id:'a', title:'Games <b>', stage:'filming', credit:['Victoria Marlow'], lead:'Taylor Vanbrook', discussionUrl:'https://tot-squad-hub.disco.co/thread/VGhyZWFkOjQ0MTU2' },
    { id:'b', title:'My pitch', stage:'idea', credit:['Taylor'], lead:'' },
    { id:'c', title:'Lead at idea', stage:'idea', credit:['Kristin'], lead:'Taylor' },
    { id:'d', title:'Done one', stage:'published', credit:['Taylor'], lead:'Taylor' },
    { id:'e', title:'Not mine', stage:'editing', credit:['Kristin'], lead:'Kristin' }];
    liveCalls = [{ id:'call-a', title:'Games call', ideaId:'a', open:true, deadline:'2099-01-10', mine:false, steps:[], questions:[] }, { id:'call-m', title:'My own call', open:true, mine:true, lead:'Taylor Vanbrook', deadline:'', steps:[], questions:[] }];
    castVideos = { ok:true, calls:[{ title:'Games call', count:2, videos:[{ from:'Kristin' }, { from:'Lora' }] }, { title:'My own call', count:0, videos:[] }, { title:'Meet the Squad, Part 2: Pass the Toy', count:1, videos:[{ from:'Taylor' }] }] }; castVideosState = 'done'`);
  const rows = t.run('JSON.stringify(activeProjects().map(r => [r.title, r.stage, r.role]))');
  assert.deepEqual(JSON.parse(rows), [['Games <b>', 'filming', 'You lead'], ['Lead at idea', 'idea', 'You lead'], ['My own call', 'casting', 'Your casting call'], ['Meet the Squad, Part 2: Pass the Toy', 'casting', 'You sent footage']]);
  // In production (credited or leading), ideas you lead, your open calls and calls you sent footage for; not a pitch you only suggested, not published, not others'.
  const card = t.run('activeProjectsCard()');
  // Dec 8, 2026: My active projects and the My ideas card are one card, My work (same #dash-projects anchor). In progress lists
  // the same rows minus shared ideas still at the Idea stage, which are counted once with a way to see them, never listed twice.
  assert.match(card, /<article class="club-card club-projects" id="dash-projects"><p class="club-kicker">Active now<\/p><ul class="proj-list">/); // Dec 8, 2026: the group heading says "My work"; the card says what it lists
  assert.doesNotMatch(card, /Lead at idea/); assert.match(card, /2 of your Idea Bank ideas are still at the Idea stage\.<\/span> <button class="text-button" type="button" data-action="my-ideas" data-view="ideas">See them in My work/);
  assert.match(card, /<div class="club-ideas work-all" id="dash-ideas">[\s\S]*All my work: 4 ideas[\s\S]*data-action="my-ideas">Open My work/); // the #dash-ideas anchor and the full list, once
  assert.match(card, /<strong>Games &lt;b&gt;<\/strong><span class="stage stage-filming">Filming<\/span>/); assert.match(card, /You lead · Due Jan 10/);
  assert.match(card, /Next:<\/span> Film your part and send it with the casting call\./);
  assert.match(card, /data-action="idea" data-id="a">Open the idea/); assert.match(card, /thread\/VGhyZWFkOjQ0MTU2"[^>]*>Production thread/);
  assert.match(card, /data-action="cast" data-project="call-a">Casting call/); assert.match(card, /data-action="cast-videos" data-project="call-a">2 videos sent in/);
  assert.match(card, /data-action="call-edit" data-call="call-m">Edit the call/); assert.doesNotMatch(card, /Not mine|Done one|My pitch/);
  assert.doesNotMatch(card, /%|progress/i); // no invented progress numbers
  // A coordinator can edit every call (mine: true), but only calls they posted are "Your casting call".
  t.run(`liveCalls = [{ id:'call-v', title:'Squad Cup', open:true, mine:true, lead:'Victoria Marlow', steps:[], questions:[] }, { id:'call-t', title:'Taylor call', open:true, mine:true, lead:'Taylor Vanbrook', steps:[], questions:[] }]; castVideos = { ok:true, calls:[] }`);
  assert.deepEqual(JSON.parse(t.run("JSON.stringify(activeProjects().filter(r => r.role === 'Your casting call').map(r => r.title))")), ['Taylor call']);
  assert.match(require('node:fs').readFileSync(root + '/index.html', 'utf8'), /club\.js\?v=\d{8}-\d+"/); // club.js carries a dated cache version like the other scripts
  t.run(`liveIdeas = []; liveCalls = []; castVideos = { ok:true, calls:[] }`);
  assert.match(t.run('activeProjectsCard()'), /Nothing in progress yet\. Pick an opportunity below[\s\S]*href="#dash-casting">Browse opportunities/);
  // Signed out with only the public footage list, "You sent footage" never guesses from names.
  t.run(`castVideos = { ok:true, public:true, calls:[{ title:'Meet the Squad, Part 2: Pass the Toy', count:1, videos:[{ from:'Taylor V.' }] }] }`); assert.doesNotMatch(t.run('activeProjectsCard()'), /You sent footage/);
  // The dashboard leads with it, and its Community card keeps every link.
  // (Dec 5, 2026) then Opportunities, the brief and My ideas; the Community and resources card keeps every link.
  // (Dec 8, 2026) My work first, then Create with the Squad: the brief, then Opportunities.
  assert.match(fs.readFileSync(root + '/club.js', 'utf8'), /\$\{dashGroup\('My work', 'g-work', invitationsCard\(\) \+ activeProjectsCard\(\)\)\}\s*\$\{dashGroup\('Create with the Squad', 'g-create', brief \+ castingCard\(\), ideaBankLink\(\)\)\}/); assert.match(fs.readFileSync(root + '/club.js', 'utf8'), /\$\{dashGroup\('Community and resources', 'g-comm', links\)\}/); assert.match(fs.readFileSync(root + '/club.js', 'utf8'), /<article class="club-card club-links" aria-labelledby="g-comm">/); // Dec 8, 2026: the group heading names the card
  // Opportunities say what they make: Instagram Reel by default, any short label later (an article, a product review).
  const L = boot(undefined, false, new Map()); L.run('renderCasting()'); assert.match(L.html('#casting-projects'), /<dt>Format<\/dt><dd>Instagram Reel<\/dd>/);
  L.run(`content.activeCollaborations[0].contentType = 'Website article'; renderCasting()`); assert.match(L.html('#casting-projects'), /<dt>Format<\/dt><dd>Website article<\/dd>/);
  // B-roll page: Contribute, Explore, Learn jump to the existing sections (Learn: the B-roll toolkit, Dec 2026).
  const br = fs.readFileSync(root + '/b-roll.html', 'utf8');
  for (const [label, id] of [['Contribute', 'most-wanted'], ['Explore', 'broll-library'], ['Learn', 'broll-toolkit']]) { assert.match(br, new RegExp(`<a href="#${id}"><strong>${label}</strong>`)); assert.match(br, new RegExp(`id="${id}"`)); }
  // Nav: Opportunities for everyone; members also get My work (#dash-projects) in the menu.
  const html = fs.readFileSync(root + '/index.html', 'utf8');
  assert.match(html, /<li data-public><a href="#casting">Opportunities<\/a><\/li>/); assert.match(html, /<a data-mentor href="#dash-projects">[\s\S]*?My work<\/a>/); // My active projects until Dec 8, 2026
  assert.match(html, /<h2 id="casting-title">Current opportunities<\/h2>/);
}
console.log('PASS: UX pass: active projects, formats, B-roll paths, nav');

// Photo Bucket: a Media Library page next to the B-roll library. Photos come from the script as our own IDs and
// image data only: never a Drive link or file ID on the page, and the original link only when the script sends one.
{
  const pb = fs.readFileSync(root + '/photos.html', 'utf8'), br = fs.readFileSync(root + '/b-roll.html', 'utf8');
  assert.match(pb, /<h1 id="title">Photo Bucket<\/h1>/); assert.match(pb, /The Squad, through our own lens\./);
  assert.match(pb, /<a class="button secondary" href="#photo-gallery">Browse photos<\/a><span id="photo-add"><\/span>/);
  for (const page of [pb, br]) { assert.match(page, /<nav class="media-switch" aria-label="Media Library">\s*<a href="b-roll.html"[^>]*>B-roll library<\/a>\s*<a href="photos.html"[^>]*>Photo Bucket<\/a>/); }
  assert.match(pb, /href="photos.html" aria-current="page"/); assert.match(br, /href="b-roll.html" aria-current="page"/);
  assert.match(br, /id="broll-grid"/); // the B-roll page keeps its URL and sections
  const P = boot(undefined, false, new Map()); P.run('renderPhotos()'); // signed out
  assert.match(P.html('#photo-add'), /data-action="upload" data-dest="photos">Add photos</);
  // Signed out: the gallery loads for everyone (the whole Squad), no sign-in prompt.
  let asked = ''; P.ctx.fetch = async url => { asked = url; return { json: async () => ({ ok: true, public: true, photos: [] }) }; };
  P.run('loadPhotos(true)'); assert.match(asked, /action=photo-library$/); // no key when signed out
  // Speed (Dec 1): the first previews are asked for together with the list, and later previews come three requests at a time.
  const urls = []; P.ctx.fetch = async url => { urls.push(url); return { json: async () => ({ ok: true, public: true, photos: [] }) }; };
  P.run('photoThumbs.clear(); loadPhotos(true)'); assert.equal(urls.length, 2); assert.match(urls[0], /action=photo-thumbs&first=12$/); assert.match(urls[1], /action=photo-library$/);
  assert.match(P.html('#photo-access'), /For the whole Squad: browse, and add your own\./); assert.doesNotMatch(P.html('#photo-grid'), /Sign in to browse/);
  P.run(`photoState = 'done'; photoLive = { ok:true, public:true, photos:[
    { id:'sc-aaaaaaaaaaaa', category:'welcome-hours', caption:'Got my welcome kit!', by:'Karina S.', region:'Western Wanderers', date:'2026-11-15' },
    { id:'sc-bbbbbbbbbbbb', category:'behind-the-scenes', caption:'Meet Benny', by:'Kristin J.' },
    { id:'https://drive.google.com/file/d/x', category:'squad-cup', caption:'not our ID' },
    { id:'sc-cccccccccccc', category:'baby-gear', caption:'not a Photo Bucket category' }] }; photoFilter = 'all'; renderPhotos()`);
  const grid = P.html('#photo-grid');
  assert.equal((grid.match(/class="photo-card"/g) || []).length, 3); assert.doesNotMatch(grid, /drive\.google|not our ID/); // a bad ID never shows
  assert.match(grid, /not a Photo Bucket category<\/span><span class="photo-by">Uncategorized</); // Dec 4: an approved photo with a category this page doesn't know stays in All photos, as Uncategorized, instead of disappearing
  assert.match(grid, /Karina S\. · Welcome Hours/); assert.match(P.html('#photo-filters'), /The Squad Cup<\/span><span class="count">2<\/span>/); // Welcome Hours and Behind the Scenes live in Chapter 2
  assert.match(P.html('#photo-filters'), /Meet the Squad<\/span><span class="count">0<\/span>/);
  P.run(`photoFilter = 'meet-the-squad'; renderPhotos()`); assert.match(P.html('#photo-grid'), /No Meet the Squad photos yet\.[\s\S]*Add photos/);
  P.run(`photoFilter = 'all'; photoQuery = 'western'; renderPhotos()`); assert.match(P.html('#photo-grid'), /Got my welcome kit/); assert.doesNotMatch(P.html('#photo-grid'), /Meet Benny/);
  P.run(`photoQuery = 'nobody here'; renderPhotos()`); assert.match(P.html('#photo-grid'), /No photos match that search\.[\s\S]*data-photo-clear/);
  P.run(`photoQuery = ''; photoLive.photos = Array.from({ length: 30 }, (_, i) => ({ id: 'sc-' + String(i).padStart(12, '0'), category: 'squad-cup' })); renderPhotos()`);
  assert.equal((P.html('#photo-grid').match(/class="photo-card"/g) || []).length, 24); assert.match(P.html('#photo-more'), /Show more photos <span class="count">6 more<\/span>/);
  // Launch size (Dec 1): the 306-photo archive, 36 of them Uncategorized. Those show under All with their label but get no
  // filter of their own; the total is right and a photo ID sent twice is still one card.
  P.run(`const cats = ['scavenger-hunts', 'behind-the-scenes', 'meet-the-squad', 'welcome-hours', 'squad-cup'];
    photoLive.photos = Array.from({ length: 306 }, (_, i) => ({ id: 'sc-' + i.toString(16).padStart(12, '0'), category: i < 36 ? 'uncategorized' : cats[i % 5], caption: i === 7 ? 'Bugaboo display before and after' : 'Photo ' + i, by: 'Karina S.' }));
    photoLive.photos.push({ ...photoLive.photos[0] }); photoFilter = 'all'; photoShown = PHOTO_PAGE; renderPhotos()`);
  assert.match(P.html('#photo-filters'), /All photos <span class="count">306<\/span>/);
  assert.equal((P.html('#photo-filters').match(/data-photo-cat=/g) || []).length, P.run("SB_TABS.length") + 1); assert.doesNotMatch(P.html("#photo-filters"), /Uncategorized/); // every chapter and the archive
  assert.equal((P.html('#photo-grid').match(/class="photo-card"/g) || []).length, 24); assert.match(P.html('#photo-more'), /282 more/);
  assert.match(P.html('#photo-grid'), /Karina S\. · Uncategorized/);
  const cardIds = [...P.html('#photo-grid').matchAll(/data-photo="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(cardIds).size, cardIds.length);
  P.run(`photoQuery = 'bugaboo'; renderPhotos()`); assert.equal((P.html('#photo-grid').match(/class="photo-card"/g) || []).length, 1);
  P.run(`photoQuery = 'uncategorized'; renderPhotos()`); assert.match(P.html('#photo-more'), /12 more/); // 24 + 12 = the 36 Uncategorized
  P.run(`photoQuery = ''; photoFilter = 'squad-cup'; renderPhotos()`); assert.match(P.html('#photo-filters'), /The Squad Cup<\/span><span class="count">216<\/span>/); // every categorized photo outside Meet the Squad (Uncategorized: All only)
  P.run(`photoFilter = 'all'; renderPhotos()`);
  // Specialist portraits (Dec 1): Meet the Squad is a yearbook. Portraits (dr- IDs, marked by the script) A to Z as
  // Polaroids under letter dividers with a jump bar; the candid photos after them as snapshots.
  P.run(`photoLive.photos = [
    { id: 'sc-000000000001', category: 'meet-the-squad', caption: 'Meet the Team!', by: 'Tré M.', date: '2026-11-13' },
    { id: 'dr-00000000000a', category: 'meet-the-squad', caption: 'Meet Zahra', by: 'Zahra D.', portrait: true },
    { id: 'dr-00000000000b', category: 'meet-the-squad', caption: 'Meet abigail', by: 'abigail D.', portrait: true },
    { id: 'dr-00000000000c', category: 'meet-the-squad', caption: 'Meet Kesha', by: 'Kesha J.', portrait: true, region: 'East' },
    { id: 'dr-00000000000d', category: 'meet-the-squad', caption: 'Meet Élise', by: 'Élise R.', portrait: true },
    { id: 'sc-000000000002', category: 'scavenger-hunts', caption: 'Car seat wall', by: 'Karina S.', date: '2026-11-19' }];
    photoFilter = 'meet-the-squad'; photoQuery = ''; photoShown = PHOTO_PAGE; renderPhotos()`);
  const ids = () => [...P.html('#photo-grid').matchAll(/data-photo="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(ids(), ['dr-00000000000b', 'dr-00000000000d', 'dr-00000000000c', 'dr-00000000000a', 'sc-000000000001']);
  const yb = P.html('#photo-grid');
  assert.match(yb, /class="yearbook"/); assert.match(yb, /<h3 class="yb-title">Meet the Squad<\/h3>/); assert.match(yb, /The faces behind the Squad/);
  assert.equal((yb.match(/class="polaroid"/g) || []).length, 4); assert.match(yb, /aria-label="Open portrait of abigail D\."/); assert.match(yb, /<span class="pol-name">Élise R\.<\/span>/);
  assert.deepEqual([...yb.matchAll(/id="yb-([A-Za-z]+)"/g)].map(m => m[1]), ['A', 'E', 'K', 'Z', 'snaps']); // É files under E
  assert.match(yb, /class="photo-grid yb-snapgrid"><button type="button" class="photo-card" data-photo="sc-000000000001"/); // the candid one is a snapshot, not a Polaroid
  assert.doesNotMatch(yb, /East/); // no details on the cards beyond the name
  assert.match(P.html('#photo-filters'), /Meet the Squad<\/span><span class="count">5<\/span>/); assert.equal(P.html('#photo-more'), ''); // no paging in the yearbook
  P.run(`photoQuery = 'kesha'; renderPhotos()`); assert.deepEqual(ids(), ['dr-00000000000c']); assert.doesNotMatch(P.html('#photo-grid'), /yb-snaps/);
  P.run(`photoQuery = 'team'; renderPhotos()`); assert.deepEqual(ids(), ['sc-000000000001']); assert.doesNotMatch(P.html('#photo-grid'), /yearbook/); // only snapshots match: the plain grid
  P.run(`photoQuery = ''`);
  assert.deepEqual(P.run(`photoNeighbors('dr-00000000000c').prev.id + ' ' + photoNeighbors('dr-00000000000c').next.id`), 'dr-00000000000d dr-00000000000a'); // the larger view steps in yearbook order
  P.run(`photoFilter = 'all'; renderPhotos()`); assert.equal(ids().length, 6); assert.doesNotMatch(P.html('#photo-grid'), /yearbook|polaroid/); // All and the other categories keep the plain grid
  P.run(`photoFilter = 'all'; renderPhotos()`);
  assert.doesNotMatch(yb, /inner-squad|data-spotlight/); // no team portraits in the gallery: no Inner Squad
  // The Inner Squad (Dec 1): people who shaped Tot Squad's story, as spotlights at the top of the yearbook, each with
  // their own portrait, opening a scrapbook page. Professional for now: name, title, description, note, doodles.
  {
    const team = { jen: ['Jen Saxton', 'Founder & CEO', 'dr-6bacf05d11b3'], rachel: ['Rachel Szabo', 'Chief Operating Officer', 'dr-b36eeb332276'], mia: ['Mia Kennedy', 'General Manager, Target Baby Concierge', 'dr-1d3e835db1c1'],
      priscilla: ['Priscilla Chioy', 'People & Talent', 'dr-7cebe1ab0ea0'], linden: ['Linden Lehner', 'Specialist Engagement & Marketing', 'dr-2b6887ce2475'], angela: ['Angela Fong-Habeger', 'Babywearing Education & Events', 'dr-e2b350268b1f'] };
    const squad = P.run('content.innerSquad');
    assert.deepEqual([...squad.map(s => s.id)], Object.keys(team));
    squad.forEach(s => {
      assert.deepEqual([s.name, s.title || s.focus, s.photo], team[s.id]); assert.ok(s.about && s.about.length < 160);
      assert.equal(s.doodles.length, { rachel: 5, priscilla: 7 }[s.id] || 4); [...s.doodles].forEach(d => assert.ok(P.run(`!!DOODLES[${JSON.stringify(d)}]`), d));
      // nothing personal in the public site until it's approved: only these fields
      Object.keys(s).forEach(k => assert.ok(['id', 'photo', 'name', 'title', 'focus', 'about', 'doodles', 'simple'].includes(k), s.id + ' has ' + k));
    });
    assert.deepEqual([...squad.filter(s => s.title).map(s => s.id)], ['jen', 'rachel', 'mia']); // published titles; the others name an area of work
    assert.equal(new Set(squad.map(s => s.photo)).size, 6); // six different portraits
    assert.ok(!squad.some(s => s.photo === 'dr-830d5c6529d9')); // never Taylor's portrait (she's in the A–Z yearbook)
    P.run(`photoLive.photos = [
      ${Object.values(team).map(([n, , id]) => `{ id: '${id}', category: 'meet-the-squad', caption: 'Meet', by: '${n.split(' ')[0]} ${n.split(' ')[1][0]}.', portrait: true }`).join(',\n')},
      { id: 'dr-00000000000a', category: 'meet-the-squad', caption: 'Meet Zahra', by: 'Zahra D.', portrait: true },
      { id: 'sc-000000000001', category: 'meet-the-squad', caption: 'Meet the Team!', by: 'Tré M.' }];
      photoFilter = 'meet-the-squad'; photoQuery = ''; renderPhotos()`);
    const g = P.html('#photo-grid'), cards = [...g.matchAll(/class="spot-card" data-spotlight="([a-z]+)"/g)].map(m => m[1]);
    assert.deepEqual(cards, Object.keys(team)); // in order, once each
    assert.ok(g.indexOf('yb-title') < g.indexOf('inner-squad') && g.indexOf('inner-squad') < g.indexOf('class="yb-letter"') && g.indexOf('class="yb-letter"') < g.indexOf('yb-snaps')); // heading, Inner Squad, A–Z, Snapshots
    assert.match(g, /<h4 class="is-title" id="inner-squad-title">The Inner Squad<\/h4><p class="is-sub">The people behind the people\.<\/p>/);
    assert.match(g, /aria-label="Open spotlight: Angela Fong-Habeger, Babywearing Education &amp; Events"/); assert.match(g, /<span class="spot-name">Rachel Szabo<\/span><span class="spot-role">Chief Operating Officer<\/span><span class="spot-open">/);
    assert.doesNotMatch(g, /AKA|spot-aka/);
    Object.values(team).forEach(([, , id]) => { assert.match(g, new RegExp(`spot-photo loading" data-photo-thumb="${id}"`)); assert.match(g, new RegExp(`class="polaroid" data-photo="${id}"`)); }); // a card and a Polaroid each
    assert.match(g, /<svg class="doodle spot-sticker" viewBox="0 0 24 24" aria-hidden="true" focusable="false">/); assert.doesNotMatch(g, /<title>/); // decoration only, no captions
    assert.match(g, /data-yb-jump="all">Jump to all portraits<\/button>[\s\S]*id="yb-all"/);
    assert.equal((g.match(/class="polaroid"/g) || []).length, 7); assert.match(g, /class="yb-snaps"/);
    P.run(`photoQuery = 'zahra'; renderPhotos()`); assert.doesNotMatch(P.html('#photo-grid'), /inner-squad/); P.run(`photoQuery = ''`); // a search shows just the matches
    P.run(`photoLive.photos = photoLive.photos.filter(p => p.id !== 'dr-1d3e835db1c1'); renderPhotos()`); // no portrait in the gallery: no card, never a stand-in
    assert.deepEqual([...P.html('#photo-grid').matchAll(/data-spotlight="([a-z]+)"/g)].map(m => m[1]), ['jen', 'rachel', 'priscilla', 'linden', 'angela']);
    P.run(`photoLive.photos.push({ id: 'dr-1d3e835db1c1', category: 'meet-the-squad', caption: 'Meet', by: 'Mia K.', portrait: true }); renderPhotos()`);
    P.ctx.fetch = () => new Promise(() => {}); // the larger portrait is on its way
    const page = who => { P.run(`openSpotlight('${who}')`); return P.html('#modal-body'); };
    Object.entries(team).forEach(([id, [name, role, photo]], i) => { // the same page for everyone
      const sp = page(id), first = name.split(' ')[0];
      assert.equal(P.el('#modal-title').textContent, name);
      assert.match(sp, new RegExp(`data-spot-full="${photo}"`)); assert.match(sp, new RegExp(`<figcaption>${first}</figcaption>`));
      assert.match(sp, new RegExp(`<p class="spot-fullname" aria-hidden="true">${name}</p><p class="spot-role">${role.replace('&', '&amp;')}</p>`));
      assert.match(sp, /<p class="spot-about">[^<]+<\/p>/); assert.match(sp, new RegExp(`Thank you, ${first}! <span class="spot-thanks-by">— the Squad</span>`));
      assert.equal((sp.match(/<svg class="doodle spot-d spot-d\d" viewBox="0 0 24 24" aria-hidden="true"/g) || []).length, { rachel: 5, priscilla: 7 }[id] || 4);
      assert.doesNotMatch(sp, /AKA|spot-headline|spot-story|spot-list|spot-timeline|spot-note"|yearbook committee/); // nothing held back slips through
      assert.match(sp, new RegExp(`<span class="photo-pos">${i + 1} of 6</span>`));
    });
    assert.match(page('jen'), /data-spotlight="angela" data-spot-step="prev"[^>]*>Previous<\/button><span class="photo-pos">1 of 6<\/span><button[^>]*data-spotlight="rachel" data-spot-step="next"/); // round and round
    assert.match(page('mia'), /class="spot-spread simple"/);
    P.run(`openSpotlight('nobody')`); assert.match(P.html('#modal-body'), /data-spread="mia"/); // an unknown name changes nothing
    // Approved stories can come back without rebuilding the page.
    P.run(`content.innerSquad[0] = { ...content.innerSquad[0], aka: 'Test Name', headline: 'Test headline', story: ['A test story.'], fun: ['A test fact.'] }`);
    const back = page('jen'); assert.match(back, /<p class="spot-aka">AKA Test Name<\/p>/); assert.match(back, /Test headline[\s\S]*A test story\.[\s\S]*<h3>Fun facts<\/h3>/);
    P.run(`content.innerSquad[0] = { id: 'jen', photo: 'dr-6bacf05d11b3', name: 'Jen Saxton', title: 'Founder & CEO', about: 'x', doodles: ['rocket', 'crown', 'train', 'star'] }`);
    let sp = (P.run(`openPhoto('dr-e2b350268b1f')`), P.html('#modal-body')); // her Polaroid in the A–Z: her name, and a way to her spotlight
    assert.equal(P.el('#modal-title').textContent, 'Angela Fong-Habeger'); assert.match(sp, /Meet the Squad · The Inner Squad/); assert.match(sp, /data-spotlight="angela">Read Angela’s spotlight<\/button>/); assert.doesNotMatch(sp, /Profile photo from the Tot Squad Hub/);
    P.run(`openPhoto('dr-00000000000a')`); assert.match(P.html('#modal-body'), /Profile photo from the Tot Squad Hub/); assert.doesNotMatch(P.html('#modal-body'), /data-spotlight/);
    P.run(`photoFilter = 'all'; renderPhotos()`); assert.doesNotMatch(P.html('#photo-grid'), /inner-squad/); // only in Meet the Squad
  }
  // A backend from before the Photo Bucket answers without photos: "opens soon", with Add photos still there.
  P.run(`photoState = 'soon'; renderPhotos()`); assert.match(P.html('#photo-grid'), /The Photo Bucket opens soon\./);
  // Anyone can add photos without signing in, as with B-roll; the form asks for a category and permission first.
  assert.match(fs.readFileSync(root + '/script.js', 'utf8'), /a\.dataset\.dest === 'broll' \|\| a\.dataset\.dest === 'photos'\); \/\/ anyone can send B-roll or photos/);
  P.run('openPhotoUpload()'); const form = P.html('#modal-body');
  assert.match(form, /id="up-cat"[\s\S]*Meet the Squad[\s\S]*Behind the Scenes/); assert.match(form, /id="up-agree"/); assert.match(form, /id="up-consent"/);
  assert.match(form, /needs a separate OK from a coordinator/); // the archive isn't a content library by default assert.match(form, /accept="image\/jpeg,image\/png,image\/heic,image\/heif,image\/webp"/);
  // Usage is shown in words and defaults to the most limited.
  assert.match(P.run("PHOTO_USAGE['community-archive']"), /Not cleared for Reels, posts, marketing or the website/);
  P.run('renderGuides()'); assert.match(P.html('#public-guides'), /data-tool-page="photos.html"/); // a public page, like the B-roll library
}
console.log('PASS: Photo Bucket page: filters, search, paging, no Drive links, 306-photo launch');

// Preview batches run three at a time (async, so it runs last).
(async () => {
  const P = boot(undefined, false, new Map()); P.run('renderPhotos(); showPhotoThumbs = () => {}'); // the fake page has no real cards
  { const started = [], open = []; P.ctx.fetch = url => new Promise(res => { started.push(url); open.push(() => res({ json: async () => ({ ok: true, thumbs: {} }) })); });
    P.run(`photoFirst = null; photoAsked.clear(); loadPhotoThumbs(Array.from({ length: 48 }, (_, i) => 'sc-' + String(i).padStart(12, '0')))`);
    await new Promise(r => setImmediate(r)); assert.equal(started.length, 3); // three at once, not one after another
    assert.ok(started.every(u => (decodeURIComponent(u.split('ids=')[1]).split(',').length === 12)));
    while (open.length) { open.shift()(); await new Promise(r => setImmediate(r)); }
    assert.equal(started.length, 4); P.run(`loadPhotoThumbs(['sc-000000000000'])`); await new Promise(r => setImmediate(r)); assert.equal(started.length, 4); } // each preview asked for once
  console.log('PASS: Photo Bucket previews: three requests at a time, each preview once');
})().catch(err => { console.error(err); process.exit(1); });

// The Squad Scrapbook (Dec 1): the landing page's way into the Photo Bucket, above Current opportunities and Creator
// resources. Two buttons open the existing gallery in the tool panel (the second straight to Meet the Squad); the art is
// the four small snapshots the Photo Bucket card already uses, so the homepage never loads the gallery.
{
  const html = fs.readFileSync(root + '/index.html', 'utf8'), at = id => html.indexOf(`id="${id}"`);
  assert.ok(at('participate') < at('scrapbook') && at('scrapbook') < at('casting') && at('scrapbook') < at('community') && at('scrapbook') < at('guides')); // Dec 7: right under Ways to participate
  { const between = html.slice(html.indexOf('</section>', at('participate')) + '</section>'.length, html.indexOf('<section class="section scrapbook"')); assert.equal(between.trim(), ''); } // nothing in between
  const sec = html.slice(html.indexOf('<section class="section scrapbook"'), html.indexOf('</section>', at('scrapbook')));
  assert.match(sec, /data-public>/); assert.match(sec, /<h2 id="scrapbook-title">The Squad Scrapbook <span aria-hidden="true">📸<\/span><\/h2>/);
  assert.match(sec, /From ABC Kids Expo in Vegas to Welcome Hours, scavenger hunts and the faces behind the Squad, we’ve been collecting some pretty great memories\. Come see what everyone’s been up to!/);
  assert.match(sec, /<a class="button" href="photos.html" data-tool-page="photos.html" data-label="Photo Bucket">Explore the Photo Bucket<\/a>/);
  assert.match(sec, /<a class="button secondary" href="photos.html#meet-the-squad" data-tool-page="photos.html#meet-the-squad" data-label="Photo Bucket">Meet the Squad<\/a>/);
  assert.deepEqual([...sec.matchAll(/<img src="([^"]+)"/g)].map(m => m[1]), [1, 2, 3, 4].map(n => `images/photo-bucket-${n}.jpg`)); // nothing new, nothing from Drive
  assert.doesNotMatch(sec, /script\.google|photo-thumbs|photo-library/);
  // Dec 2: those four are the strip's starting point (and its fallback); script.js swaps in the moving strip.
  assert.match(sec, /<div class="scrapbook-reel" id="scrapbook-reel" role="region" aria-label="Squad photos from the Photo Bucket">\s*<div class="reel-track" id="scrapbook-track">\s*<span class="reel-snap"/);
  assert.doesNotMatch(sec, /tabindex/); // the photos themselves are the stops for the Tab key once they arrive
  assert.match(sec, /<button type="button" class="reel-pause" id="scrapbook-pause" hidden>Pause the photos<\/button>/);
  assert.match(sec, /<svg class="scrapbook-doodle"[^>]*aria-hidden="true"/);
  const T = boot(undefined, false, new Map()); T.run('renderGuides()'); assert.match(T.html('#public-guides'), /data-tool-page="photos.html" data-label="Photo Bucket"/); // the Photo Bucket card stays
  // photos.html opens the scrapbook at Chapter 1; a link opens a chapter or a section of one, and the old category links
  // open their place in Chapter 2. Anything else: Chapter 1.
  for (const [h, want, sec] of [['#meet-the-squad', 'meet-the-squad', ''], ['#squad-cup', 'squad-cup', ''], ['#everyday-joys', 'everyday-joys', ''], ['#all', 'all', ''],
    ['#scavenger-hunt', 'squad-cup', 'scavenger-hunt'], ['#scavenger-hunts', 'squad-cup', 'scavenger-hunt'], ['#welcome-hours', 'squad-cup', 'more-welcome-hours'], ['#behind-the-scenes', 'squad-cup', 'more-behind-the-scenes'],
    ['#squad-pets', 'everyday-joys', 'squad-pets'], ['#memory-lane', 'memory-lane', ''], ['#chapter-5', 'memory-lane', ''], ['#ml-gear', 'the-huddle', 'ml-gear'], ['#ml-march', 'the-huddle', 'ml-march'], ['#ml-tuck-or-knot', 'the-huddle', 'ml-tuck-or-knot'], ['#ml-huddle-diaries', 'the-huddle', 'ml-huddle-diaries'], ['#ml-story-continues', 'the-huddle', 'ml-story-continues'], ['#the-huddle', 'the-huddle', ''], ['#ml-before', 'memory-lane', 'ml-timeline'], ['#ml-timeline', 'memory-lane', 'ml-timeline'], ['#ml-babyquip', 'memory-lane', 'ml-babyquip'], ['#ml-achievements', 'memory-lane', 'ml-achievements'], ['#ml-press-archive', 'memory-lane', 'ml-press-archive'], ['#chapter-6', 'the-huddle', ''], ['#ml-proud-fix', 'the-huddle', 'ml-proud-fix'], ['#ml-spreading-word', 'the-huddle', 'ml-spreading-word'], ['#chapter-7', 'meet-the-squad', ''], ['#chapter-2', 'abc-2026', ''], ['#chapter-3', 'squad-cup', ''], ['#chapter-4', 'everyday-joys', ''], ['#abc-2026', 'abc-2026', ''], ['#abc-kids-expo', 'abc-2026', ''], ['#abc-sign', 'abc-2026', 'abc-sign'], ['#nope', 'meet-the-squad', ''], ['', 'meet-the-squad', ''], ['#%E0%A4%A', 'meet-the-squad', '']]) {
    const B = boot(undefined, false, new Map(), h); assert.equal(B.run('photoFilter'), want, h); assert.equal(B.run('photoSection'), sec, h);
  }
}
console.log('PASS: Squad Scrapbook: landing entry to the Photo Bucket and Meet the Squad');

// The Squad Scrapbook, Chapter 2: The Squad Cup (Dec 2). Picking Squad Cup opens a scrapbook built from approved Photo
// Bucket photos only: a still cover, team stickers (one filter for the whole chapter), diary spreads with quotes that
// must still match the photo's own caption, the Scavenger Hunt (every clue in the hunts' own words, each with a pile of
// the photos Specialists posted for it), the memory strip (the landing strip's motion engine) and moment cards. Names, teams and dates come from the Photo Bucket records, never content.js.
{
  const C = boot(undefined, false, new Map()), cup = JSON.parse(C.run('JSON.stringify(content.squadCup)'));
  const clues = cup.hunts.flatMap(h => h.clues), finds = clues.flatMap(x => x.finds);
  const inside = [...new Set([...cup.diaries.flatMap(d => d.photos), ...finds.map(x => x[0]), ...cup.strip.map(x => x[0])])];
  assert.ok(inside.every(id => /^sc-[a-f0-9]{12}$/.test(id))); // Photo Bucket IDs
  assert.equal(new Set(finds.map(x => x[0])).size, finds.length); assert.equal(new Set(cup.strip.map(x => x[0])).size, cup.strip.length); // each once per list
  assert.deepEqual(cup.cover.map(x => x[1]).sort(), ['central', 'eastern', 'western']); // one from each team
  const ids = [...new Set([...cup.cover.map(x => x[0]), ...inside])]; // the chapter's reading order: cover, diaries, hunt, strip
  assert.deepEqual(cup.teams.map(t => [t.name, t.icon]), [['Eastern Explorers', '🧭'], ['Central Crawlers', '🐢'], ['Western Wanderers', '🌵']]);
  { // no full names, links or files. The names it guards against are stored as hashes: this file is public.
    const hash = w => require('node:crypto').createHash('sha256').update(w.toLowerCase()).digest('hex').slice(0, 16), text = JSON.stringify(cup);
    const PRIVATE = new Set(['fcdb285b0b3457f6', 'e3f1217d9321720c', '91f9b76fa0a570cb', '3c10b7d8394f500b', '92e72c139a152133', 'd5dd67cc4b4e7934', '1eb4cddbab451846', 'd3e91f6aacb8b27c', '872362d6ad261d94', '5d986a059ecd7475']);
    const words = text.match(/\p{L}+/gu) || [], pairs = words.slice(1).map((w, i) => words[i] + ' ' + w);
    assert.ok(![...words, ...pairs].some(w => PRIVATE.has(hash(w))), 'a Specialist surname is in the Squad Cup data');
    assert.doesNotMatch(text, /https?:|disco\.co|\.jpg/); }
  assert.ok(cup.moments.every(m => /^2026-11-\d\d$/.test(m.date)));
  // The hunts as posted: Nov 19, 20, 21; clues 1-15 in order, plus the shelf-sign and SensorSafe bonuses; the clues' own words.
  assert.deepEqual(cup.hunts.map(h => [h.n, h.posted]), [[1, '2026-11-19'], [2, '2026-11-20'], [3, '2026-11-21']]);
  assert.deepEqual(clues.filter(x => x.n).map(x => x.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]); assert.deepEqual(clues.filter(x => x.bonus).map(x => x.bonus), ['b1', 'b10']);
  assert.ok(clues.every(x => x.title && x.hint && Array.isArray(x.text) && x.text.length && x.text.every(t => typeof t === 'string' && t.length > 8)));
  assert.equal(clues[0].text[0], 'Pull the canopy forward, straighten the front wheels, and buckle the harness on a display stroller.');
  assert.ok(finds.every(x => x.length === 2 && ['eastern', 'central', 'western'].includes(x[1]))); // every hunt photo here has a verified team
  assert.equal(clues.find(x => x.n === 13).finds.length, 0); // no approved photo of clue 13: it still shows, with an empty pile
  const CENTRAL = /bdcded|f8e72e|d37506|11fce6|03d8f6|c93b3d|4c86e2|0604ce|d973e5/;
  const region = () => 'Western Wanderers'; // the record's region is only the channel it was posted in: it must not decide the team
  const pairs = [...cup.cover, ...finds, ...cup.strip], teamOf = id => (cup.diaries.find(d => d.photos.includes(id)) || {}).team ?? (pairs.find(x => x[0] === id) || [])[1] ?? '';
  assert.ok(pairs.every(([id, t]) => (t || '') === teamOf(id)), 'a photo has one team wherever it appears');
  assert.equal(teamOf('sc-90df70a5a04a'), 'eastern'); // Jamie D.: Taylor named her team in the Hub
  assert.ok(cup.strip.every(x => Array.isArray(x) && /^sc-/.test(x[0]) && (x.length === 1 || ['eastern', 'central', 'western'].includes(x[1]))));
  assert.deepEqual(['road-trip', 'first-hours'].map(id => cup.diaries.find(d => d.id === id).team), [undefined, undefined]); // Sydney P. mentors two teams; Reagan H.: none on record
  const leads = Object.fromEntries(cup.diaries.map(d => [d.photos[0], d.quote]));
  const photos = ids.map((id, i) => ({ id, category: /9a83cc|6a6b6d|35bc29|2b0cd2|7b7fe6/.test(id) ? 'squad-cup' : 'scavenger-hunts', caption: leads[id] ? 'Hello Squad! ' + leads[id] + ' More words.' : 'Photo ' + i, by: 'Spec ' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26] + '.', region: region(id), date: '2026-11-21', usage: 'community-archive' }));
  const P = boot(undefined, false, new Map());
  P.run(`photoFilter = 'squad-cup'; photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, public: true, photos })}; renderPhotos()`);
  let g = P.html('#photo-grid');
  assert.match(g, /^<div class="cup-chapter">/); assert.match(P.html('#photo-filters'), new RegExp(`The Squad Cup</span><span class="count">${ids.length}</span>`)); // the chapter's photos
  assert.match(g, /<h3 class="cup-title"><span class="sr-only">The Squad Cup<\/span><span class="cut" aria-hidden="true">/); // cutout letters, read once
  assert.match(g, /<p class="cup-sub">Three squads\. One very competitive family\.<\/p>/);
  assert.doesNotMatch(g.slice(0, g.indexOf('cup-teams')), /animation|is-live|data-cup-cheer/); // the cover just sits there
  assert.equal((g.match(/class="cup-sticker st-/g) || []).length, 3); assert.equal((g.match(/data-cup-team="[a-z]+" aria-pressed="false"/g) || []).length, 3);
  assert.equal((g.match(/class="cup-spread/g) || []).length, 7); assert.equal((g.match(/<blockquote class="sp-quote">/g) || []).length, 7);
  assert.match(g, /<p>“I have 4 appointments, one set of Welcome hours and 84 miles between 3 stores-Yeehaw!”<\/p><p class="sp-by"><span>Spec [A-Z]\.<\/span><\/p>/); // no confirmed team: no team tag (and no <footer>, which the site hides inside Disco)
  assert.match(g, /<p>“I liked learning the 90-90-90 rule[^<]*”<\/p><p class="sp-by"><span>Spec [A-Z]\.<\/span><span class="cup-team-tag tag-western"><span aria-hidden="true">🌵<\/span> Western Wanderers<\/span><\/p>/);
  assert.doesNotMatch(g, /<footer/);
  // The Scavenger Hunt: cutout title, every clue as a folded note (closed), its words and photo pile behind it.
  const hunt = g.slice(g.indexOf('<section class="cup-sec cup-hunt"'), g.indexOf('<section', g.indexOf('<section class="cup-sec cup-hunt"') + 10));
  assert.match(hunt, /<h4 class="hunt-title" id="cup-hunt-title"><span class="sr-only">The Scavenger Hunt<\/span><span class="cut cut-sm" aria-hidden="true">/);
  assert.match(hunt, /<p class="hunt-sub">Pics or it didn’t happen! <span aria-hidden="true">📸<\/span><\/p>/);
  assert.match(hunt, new RegExp(`15 clues and 2 bonus challenges, with ${finds.length} photos from \\d+ Specialists`));
  assert.equal((hunt.match(/<li class="hunt-clue/g) || []).length, 17); assert.equal((hunt.match(/<div class="hunt-back" id="hunt-[a-z0-9]+" hidden>/g) || []).length, 17); // all closed
  assert.equal((hunt.match(/class="hunt-round"/g) || []).length, 3); assert.match(hunt, /Hunt 2 · Nov 20<\/p><h5 class="hunt-round-title">Scavenger Hunt Part 2: Baby Gear Expert Edition!<\/h5>/);
  assert.match(hunt, /<button type="button" class="hunt-env" data-clue-flip aria-expanded="false" aria-controls="hunt-1"><span class="hunt-num"><span class="sr-only">Clue <\/span>1<\/span><span class="hunt-hint" aria-hidden="true">🛒<\/span><span class="hunt-name">Hood up, wheels straight\.<\/span><span class="hunt-more"><span class="when-shut">\d+ Specialists found it · flip to reveal<\/span>/);
  assert.match(hunt, /<p class="hunt-meta">Clue 1 · Scavenger hunt 1 · posted Nov 19<\/p>\s*<p class="hunt-clue-title">Hood up, wheels straight\.<\/p><p>Pull the canopy forward, straighten the front wheels, and buckle the harness on a display stroller\.<\/p>/);
  assert.match(hunt, /aria-controls="hunt-b10"><span class="hunt-num">Bonus<\/span>/); assert.match(hunt, /Karina S\. was the first Specialist to complete it/);
  assert.equal((hunt.match(/class="hunt-stamp"/g) || []).length, 16); assert.equal((hunt.match(/class="hunt-empty"/g) || []).length, 1); // clue 13: no stamp, an empty pile
  assert.match(hunt, /No photos of this one made it into the Photo Bucket\./);
  assert.equal((hunt.match(/data-clue-flip/g) || []).length, 34); // each note opens, and folds back up from inside
  const piles = [...hunt.matchAll(/<div class="hunt-pile"[^>]*>([\s\S]*?)<\/div>\s*<button type="button" class="text-button hunt-close"/g)];
  assert.equal(piles.length, 16); assert.ok(piles.every(m => (m[1].match(/class="cup-pol hunt-pol"/g) || []).length >= 1));
  assert.match(hunt, /<span class="pol-label" aria-hidden="true"><span class="hunt-who">Spec [A-Z]\.<\/span><span class="hunt-badge">🧭(<b>\+\d+<\/b>)?<\/span><\/span>/); // the name under the photo, and the team
  assert.equal((hunt.match(/class="hunt-sticky"/g) || []).length, 2); assert.match(hunt, /“The scavenger hunts are extremely helpful\. 🥰🫶🏽”<\/blockquote><figcaption>Donisha K\. · Nov 20 <span class="cup-team-tag tag-central">/);
  assert.doesNotMatch(hunt, /points|completed|track/i); // a scrapbook, not a live hunt
  { // one Polaroid per Specialist: the rest of their photos for the clue wait in the larger view, next in line
    const one = photos.map(p => clues[0].finds.some(f => f[0] === p.id) ? { ...p, by: 'Tré M.' } : p), Q = boot(undefined, false, new Map());
    Q.run(`photoFilter = 'squad-cup'; photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, photos: one })}; renderPhotos()`);
    const pile = Q.html('#photo-grid').match(/aria-label="Photos for Clue 1">([\s\S]*?)<\/div>/)[1];
    assert.equal((pile.match(/class="cup-pol hunt-pol"/g) || []).length, 1); assert.match(pile, /<span class="hunt-who">Tré M\.<\/span><span class="hunt-badge">🧭<b>\+10<\/b><\/span>/);
    const next = JSON.parse(Q.run(`JSON.stringify(photoNeighbors('${clues[0].finds[0][0]}').list.map(p => p.id))`)), at = next.indexOf(clues[0].finds[0][0]);
    assert.deepEqual(next.slice(at, at + 11), clues[0].finds.map(f => f[0]));
  }
  const strip = g.slice(g.indexOf('<div class="scrapbook-reel cup-reel'), g.indexOf('</section>', g.indexOf('id="cup-reel"')));
  assert.match(strip, /class="scrapbook-reel cup-reel is-live" id="cup-reel" role="region" aria-label="Squad Cup photos"/); // the landing strip's styles and engine
  assert.equal((strip.match(/class="reel-snap" data-photo=/g) || []).length, 30); assert.equal((strip.match(/aria-hidden="true" tabindex="-1"/g) || []).length, 15); // shown twice for the loop; the copy never tabbed to
  assert.match(strip, /id="cup-reel-pause">Pause the photos<\/button>/);
  assert.equal((g.match(/class="cup-moment"/g) || []).length, 8); assert.equal((g.match(/data-cup-cheer aria-label="Cheer: /g) || []).length, 8);
  assert.doesNotMatch(g, /More Squad Cup snapshots/); // every Squad Cup photo already has its place
  assert.ok([...g.matchAll(/data-photo="([^"]+)"/g)].every(m => ids.includes(m[1]))); // nothing that isn't an approved Photo Bucket photo
  // The larger view in Chapter 2: the verified team, or no team at all; never the record's region (the posting channel).
  P.ctx.fetch = () => new Promise(() => {}); // the larger photo is on its way
  const facts = id => (P.run(`openPhoto('${id}')`), P.html('#modal-body').match(/<p class="photo-facts">([^<]*)<\/p>/)[1]);
  assert.match(facts(cup.diaries[0].photos[0]), /^Shared by Spec [A-Z]\. · Scavenger Hunts · Nov 21, 2026$/); // Sydney P.: no confirmed team
  assert.match(facts(cup.diaries[1].photos[0]), /· Eastern Explorers ·/); // verified, though the record says Western
  assert.match(facts(cup.diaries[2].photos[0]), /· Western Wanderers ·/); assert.match(facts(cup.cover[2][0]), /^Shared by Spec [A-Z]\. · Squad Cup · Eastern Explorers · Nov 21, 2026$/); assert.match(facts(cup.cover[1][0]), /· Central Crawlers ·/); assert.match(facts(cup.cover[0][0]), /· Western Wanderers ·/);
  assert.match(P.html('#modal-body'), /Previous[\s\S]*class="photo-pos">1 of \d+</); // navigation as ever
  P.run(`photoFilter = 'all'`); assert.match(facts(cup.diaries[0].photos[0]), /· Western Wanderers ·/); P.run(`photoFilter = 'squad-cup'`); // everywhere else, unchanged
  // The larger view walks the chapter in reading order.
  assert.deepEqual(JSON.parse(P.run('JSON.stringify(photoNeighbors(content.squadCup.diaries[0].photos[0]).list.map(p => p.id))')), ids);
  // A team sticker filters the whole chapter: spreads, clues, strip, moments and the larger view; the cover stays.
  P.run(`cupTeam = 'central'; renderPhotos()`); g = P.html('#photo-grid');
  assert.match(g, /data-cup-team="central" aria-pressed="true"/); assert.match(g, /Showing the Central Crawlers’ memories\.[\s\S]*data-cup-browse="Central Crawlers">Browse every Central Crawlers photo/);
  assert.equal((g.match(/class="cup-spread/g) || []).length, 1); assert.equal((g.match(/<li class="hunt-clue/g) || []).length, 17); // every clue stays
  const noCentral = clues.filter(x => !x.finds.some(f => f[1] === 'central')).length;
  assert.equal((g.match(/class="hunt-empty"/g) || []).length, noCentral); assert.match(g, /No Central Crawlers photos of this one made it into the Photo Bucket\./);
  assert.equal((g.match(/class="hunt-sticky"/g) || []).length, 1); assert.match(g, new RegExp(`with ${finds.filter(f => f[1] === 'central').length} photos from \\d+ Central Crawlers`));
  assert.match(g, /<span class="when-shut">\d from the Central Crawlers · flip to reveal<\/span>/); assert.match(g, /aria-controls="hunt-13">[\s\S]*?<span class="when-shut">Flip to reveal<\/span>/);
  assert.equal((g.match(/class="reel-snap" data-photo=/g) || []).length, 8); assert.equal((g.match(/class="cup-moment"/g) || []).length, 6); // squad-wide moments stay
  assert.equal((g.match(/class="cup-pol cover-/g) || []).length, 3);
  const inView = JSON.parse(P.run('JSON.stringify(photoInView(photoList()).map(p => p.id))')), cover = cup.cover.map(x => x[0]);
  assert.ok(inView.slice(3).every(id => teamOf(id) === 'central')); assert.ok(inView.some(id => CENTRAL.test(id)));
  assert.equal(inView.length, 3 + ids.filter(id => !cover.includes(id) && teamOf(id) === 'central').length); // the cover, then every Central photo once
  for (const t of ['eastern', 'central', 'western']) { // each filter shows exactly that team's verified photos (the cover aside); unconfirmed ones only under All
    P.run(`cupTeam = '${t}'`); const v = JSON.parse(P.run('JSON.stringify(photoInView(photoList()).map(p => p.id))')).slice(3);
    assert.ok(v.length && v.every(id => teamOf(id) === t), t); assert.ok(!v.some(id => /08b40b|4853ee|76166a|dc238c/.test(id)), t);
  }
  P.run(`cupTeam = 'central'`);
  assert.match(P.html('#photo-filters'), new RegExp(`The Squad Cup</span><span class="count">${ids.length}</span>`)); // the count ignores the sticker
  P.run(`cupTeam = ''`);
  // Only approved photos, only matching quotes: a photo that's gone drops out; a changed caption hides its quote.
  const gone = cup.hunts[2].clues[4].finds[0][0]; // clue 15's only photo
  const fewer = photos.filter(p => ![cup.diaries[1].photos[0], gone, cup.strip[0][0]].includes(p.id)).map(p => p.id === cup.diaries[2].photos[0] ? { ...p, caption: 'Rewritten caption' } : p);
  P.run(`photoLive.photos = ${JSON.stringify(fewer)}; renderPhotos()`); g = P.html('#photo-grid');
  assert.equal((g.match(/class="cup-spread/g) || []).length, 6); assert.equal((g.match(/<li class="hunt-clue/g) || []).length, 17); assert.equal((g.match(/class="hunt-empty"/g) || []).length, 2); assert.doesNotMatch(g, new RegExp(gone)); assert.equal((g.match(/class="reel-snap" data-photo=/g) || []).length, 28);
  assert.equal((g.match(/<blockquote class="sp-quote">/g) || []).length, 5); assert.doesNotMatch(g, /90-90-90 rule, how/);
  assert.doesNotMatch(g, new RegExp(cup.diaries[1].photos[1])); // a spread without its lead photo shows none of its photos
  // New Squad Cup photos join as snapshots; a search, or no chapter content, shows the plain grid.
  P.run(`photoLive.photos.push({ id: 'pb-0123456789ab', category: 'squad-cup', caption: 'Our new team banner', by: 'Kaylee K.', region: 'Western Wanderers' }); renderPhotos()`);
  assert.match(P.html('#photo-grid'), /More from the Squad Cup[\s\S]*<div class="cup-more" id="more-snapshots" aria-labelledby="more-snapshots-title"><h5 class="cup-more-h" id="more-snapshots-title">Squad Cup snapshots <span class="count">1<\/span><\/h5>[\s\S]*Our new team banner/);
  P.run(`photoQuery = 'banner'; renderPhotos()`); assert.doesNotMatch(P.html('#photo-grid'), /cup-chapter/); assert.match(P.html('#photo-grid'), /class="photo-card"/);
  P.run(`photoQuery = ''; content.squadCup = null; renderPhotos()`); assert.doesNotMatch(P.html('#photo-grid'), /cup-chapter/); assert.match(P.html('#photo-filters'), new RegExp(`The Squad Cup</span><span class="count">${P.run('photoList().length')}</span>`)); // no chapter content: every photo of its categories
  // Fewer than four strip photos: a still row, no copies, no pause button.
  const T = boot(undefined, false, new Map()), few = photos.filter(p => !cup.strip.slice(3).some(x => x[0] === p.id));
  T.run(`photoFilter = 'squad-cup'; photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, photos: few })}; renderPhotos()`);
  assert.match(T.html('#photo-grid'), /class="scrapbook-reel cup-reel" id="cup-reel"/); assert.doesNotMatch(T.html('#photo-grid'), /aria-hidden="true" tabindex="-1"|cup-reel-pause/);
}
console.log('PASS: Squad Scrapbook Chapter 2: approved photos only, verified quotes, the Scavenger Hunt, one team filter, strip, moments');

// The Squad Scrapbook as a book: four chapters and the archive (Dec 3: ABC Kids Expo 2026 joins as Chapter 2). These
// are the scrapbook's permanent guardrails and read the book's own table of contents (SB_BOOK), so a new chapter is
// covered without new tests: the page opens at Chapter 1; every approved photo is in exactly one chapter (or flagged
// in All photos when none takes it); curated lists never overlap; links, numbering and counts follow the book.
{
  const B = boot(undefined, false, new Map()), c = B.run('content'), joys = c.everydayJoys, abc = c.abcExpo;
  const book = JSON.parse(B.run('JSON.stringify(SB_BOOK.map(x => ({ id: x.id, label: x.label, claims: x.claims ? x.claims() : null, sections: x.sections ? x.sections().map(s => s[0]) : [] })))'));
  assert.deepEqual(book.map(x => x.id), ['meet-the-squad', 'abc-2026', 'squad-cup', 'everyday-joys', 'memory-lane', 'the-huddle']);
  assert.deepEqual(JSON.parse(B.run('JSON.stringify(SB_TABS.map(x => x.id))')), book.map(x => x.id)); // every chapter has a tab (Chapter 6, The Huddle: Dec 4)
  const joyIds = joys.sections.flatMap(s => s.photos), abcIds = [...abc.sections.flatMap(s => s.photos.flat()), ...abc.held];
  assert.equal(new Set(joyIds).size, joyIds.length); assert.equal(new Set(abcIds).size, abcIds.length); // each once
  assert.equal(abcIds.length, 59); assert.ok(abcIds.every(id => /^dr-[a-f0-9]{12}$/.test(id))); // the whole abc2026 folder, as the Photo Bucket names Drive files
  assert.ok(abc.cover.every(id => abcIds.includes(id)));
  const cupIds = new Set([...c.squadCup.cover.map(x => x[0]), ...c.squadCup.diaries.flatMap(d => d.photos), ...c.squadCup.hunts.flatMap(h => h.clues).flatMap(x => x.finds).map(x => x[0]), ...c.squadCup.strip.map(x => x[0])]);
  const claimed = book.filter(x => x.claims).flatMap(x => x.claims);
  assert.equal(new Set(claimed).size, claimed.length, 'no photo is curated into two chapters');
  assert.ok(claimed.every(id => !cupIds.has(id)), 'a curated photo is never placed in the Squad Cup too');
  // Memory Lane (Dec 4: editorial only) is published press: links and Jen's public name belong there, never a Hub, Drive
  // or photo link. The Huddle's community memories keep the strict rule.
  assert.doesNotMatch(JSON.stringify(c.memoryLane), /disco\.co|drive\.google|docs\.google|\bdr-|\bsc-/);
  { // Photo IDs and "First L." bylines only: no links (Drive or Hub), file names or full names. The surnames it guards
    // against are stored as hashes, because this file is public (GitHub Pages serves it).
    const hash = w => require('node:crypto').createHash('sha256').update(w.toLowerCase()).digest('hex').slice(0, 16);
    const PRIVATE = new Set(['424e9661130eeeb0', 'c64975ba3cf3f9cd', 'fcdb285b0b3457f6', '4c2c99819a510dbb', '8529ab6899015263', '8bbc290e3ef9cfea']);
    for (const s of [joys, abc, c.huddle]) { const text = JSON.stringify(s);
      assert.doesNotMatch(text, /https?:|disco\.co|drive\.google|\.jpe?g|\.png|Huddle file|atiba|Saxton/i);
      assert.ok(!(text.match(/\p{L}+/gu) || []).some(w => PRIVATE.has(hash(w))), 'a Specialist surname in the public chapter data'); } }
  assert.doesNotMatch(JSON.stringify(abc), /caption|by:/); // nothing made up: no captions or names came with these files
  // Links: every chapter, section and #chapter-<n> is a route; no section id is used twice.
  const routes = JSON.parse(B.run('JSON.stringify(SB_ROUTES)')), secs = book.flatMap(x => x.sections);
  assert.equal(new Set(secs).size, secs.length); assert.ok(secs.every(s => !book.some(x => x.id === s)));
  book.forEach(x => { assert.deepEqual(routes[x.id], [x.id, '']); x.sections.forEach(s => assert.deepEqual(routes[s], [x.id, s])); });
  book.forEach((x, i) => assert.deepEqual(routes['chapter-' + (i + 1)], [x.id, ''])); assert.equal(routes['chapter-' + (book.length + 1)], undefined);
  // A library like the live one: portraits and snapshots, Squad Cup categories, Chapter 4's photos (filed as behind the
  // scenes), approved ABC photos (whatever category a reviewer gave them), Uncategorized, and a photo sent twice.
  const abcSome = [abc.cover[0], ...abc.sections[2].photos[0].slice(0, 5), abc.sections[3].photos[0], abc.held[0]];
  const lib = [
    { id: 'dr-00000000000a', category: 'meet-the-squad', by: 'Zahra D.', portrait: true }, { id: 'sc-0000000000a1', category: 'meet-the-squad', by: 'Tré M.' },
    ...[...cupIds].map((id, i) => ({ id, category: ['scavenger-hunts', 'squad-cup', 'welcome-hours'][i % 3], by: 'Spec A.', caption: 'Photo ' + i })),
    ...joyIds.map(id => ({ id, category: 'behind-the-scenes', by: 'Kristin J.', caption: 'Meet my pup' })),
    ...abcSome.map((id, i) => ({ id, category: ['uncategorized', 'behind-the-scenes', 'meet-the-squad'][i % 3], by: '', caption: '' })),
    { id: 'sc-0000000000b1', category: 'welcome-hours', by: 'Karina S.', caption: 'My welcome kit' }, { id: 'sc-0000000000b2', category: 'behind-the-scenes', by: 'Tré M.', caption: 'Filming day' },
    { id: 'sc-0000000000c1', category: 'uncategorized', by: 'Spec B.' }];
  lib.push({ ...lib[3] });
  const P = boot(undefined, false, new Map());
  P.run(`photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, public: true, photos: lib })}; renderPhotos()`);
  assert.equal(P.run('photoFilter'), 'meet-the-squad'); assert.match(P.html('#photo-grid'), /class="yearbook"/); // opens at Chapter 1
  const tabs = P.html('#photo-filters');
  book.forEach((x, i) => assert.match(tabs, new RegExp(`class="sb-tab sb-ch${i + 1} sb-${x.id}" data-photo-cat="${x.id}" aria-pressed="${i === 0}"><span class="sb-n">Chapter ${i + 1}</span><span class="sb-name">${x.label}</span>`)));
  const inView = f => JSON.parse(P.run(`photoFilter = '${f}'; cupTeam = ''; JSON.stringify(photoInView(photoList()).map(p => p.id))`));
  const ch = Object.fromEntries(book.map(x => [x.id, inView(x.id)])), all = inView('all');
  assert.equal(all.length, lib.length - 1); // the copy is one photo
  for (const x of book) { assert.equal(new Set(ch[x.id]).size, ch[x.id].length, 'no repeats in ' + x.id); if (x.id !== 'memory-lane') assert.match(tabs, new RegExp(`${x.label}</span><span class="count">${ch[x.id].length}</span>`)); }
  assert.deepEqual(ch['memory-lane'], []); assert.match(tabs, /<span class="sb-name">Memory Lane<\/span><\/button>/); // editorial: no photos, so its tab shows no count
  const placed = book.flatMap(x => ch[x.id]);
  assert.equal(new Set(placed).size, placed.length, 'each photo in one chapter'); assert.deepEqual([...placed].sort(), all.filter(id => id !== 'sc-0000000000c1').sort()); // all but Uncategorized
  assert.deepEqual(JSON.parse(P.run('JSON.stringify(sbUnplaced(photoList()).map(p => p.id))')), ['sc-0000000000c1']); // the one waiting for a chapter
  assert.deepEqual(ch['everyday-joys'], [...joyIds]); assert.deepEqual([...ch['abc-2026']].sort(), [...abcSome].sort()); // curated wins over category
  assert.ok(ch['squad-cup'].includes('sc-0000000000b1') && ch['squad-cup'].includes('sc-0000000000b2'));
  // Unplaced photos: flagged for coordinators in All photos, never for everyone else.
  P.run(`photoFilter = 'all'; renderPhotos()`); assert.doesNotMatch(P.html('#photo-grid'), /sb-unplaced/);
  P.ctx.localStorage.setItem('totsquad-coordinator-code', 'test-coord'); P.run('renderPhotos()'); assert.match(P.html('#photo-grid'), /<p class="flow-note sb-unplaced">1 approved photo isn’t in a scrapbook chapter yet/);
  P.ctx.localStorage.removeItem('totsquad-coordinator-code');
  // Chapter 3 (the Squad Cup) shows the rest under "More from the Squad Cup", grouped; never a curated photo.
  P.run(`photoFilter = 'squad-cup'; photoSection = ''; renderPhotos()`); let g = P.html('#photo-grid');
  assert.match(g, /<p class="cup-kicker">Chapter 3<\/p>/); assert.match(g, /<nav class="cup-toc" aria-label="In this chapter">/);
  for (const id of ['cup-diaries', 'scavenger-hunt', 'memory-strip', 'moments', 'more-squad-cup']) { assert.match(g, new RegExp(`<a href="#${id}" data-sb-link="${id}">`)); assert.match(g, new RegExp(`<section class="cup-sec [a-z-]+" id="${id}"`), id); }
  assert.match(g, /<section class="cup-sec cup-teams" id="competition"/); assert.doesNotMatch(g, /data-sb-link="competition"/); // right below the contents: no link needed
  assert.match(g, /<div class="cup-more" id="more-welcome-hours"[^>]*><h5 class="cup-more-h" id="more-welcome-hours-title">Welcome Hours <span class="count">\d+<\/span><\/h5>[\s\S]*My welcome kit/); assert.match(g, /id="more-behind-the-scenes-title">Behind the scenes[\s\S]*Filming day/);
  assert.match(g, /class="cup-pol more-pol" data-photo="sc-0000000000b1"/); assert.doesNotMatch(g, /class="photo-card"/); // snapshots, not a generic grid
  assert.ok([...joyIds, ...abcIds].every(id => !g.includes(id)), 'no curated photo in the Squad Cup');
  assert.equal((g.match(/ id="([^"]+)"/g) || []).length, new Set(g.match(/ id="([^"]+)"/g)).size, 'no id used twice');
  // Chapter 4: a cover, then each section's prompt and Polaroids; a photo no longer approved simply isn't there.
  const gone = joyIds[0], fewer = lib.filter(p => p.id !== gone);
  P.run(`photoLive.photos = ${JSON.stringify(fewer)}; photoFilter = 'everyday-joys'; renderPhotos()`); g = P.html('#photo-grid');
  assert.match(g, /^<div class="cup-chapter joy-chapter">/); assert.match(g, /<p class="cup-kicker">Chapter 4<\/p>/); assert.match(g, /<span class="sr-only">Little Everyday Joys<\/span>/);
  assert.match(g, /<section class="joy-sec" id="squad-pets"[\s\S]*<blockquote>“We talk about babies all the time[\s\S]*Kristin J\. · Nov 16/);
  assert.match(g, /<p class="sb-note" aria-hidden="true">\d+ and counting<svg/); assert.match(g, /<svg class="sb-cut sb-cut-paw"/); assert.match(g, /<svg class="sb-cut sb-cut-flower"/); // notes count; cut-outs are decoration
  assert.match(g, /<section class="joy-sec" id="flowers"/); assert.doesNotMatch(g, new RegExp(gone)); assert.equal((g.match(/class="cup-pol joy-pol"/g) || []).length, joyIds.length - 1);
  assert.match(P.html('#photo-filters'), new RegExp(`Little Everyday Joys</span><span class="count">${joyIds.length - 1}</span>`));
  assert.equal(P.html('#photo-more'), ''); // no paging inside a chapter
  P.run(`photoQuery = 'pup'; renderPhotos()`); assert.match(P.html('#photo-grid'), /class="photo-card"/); assert.doesNotMatch(P.html('#photo-grid'), /joy-chapter/); P.run(`photoQuery = ''`); // a search: the plain grid
  // All photos: the plain grid of everything approved, paged, Uncategorized included.
  P.run(`photoFilter = 'all'; renderPhotos()`); assert.doesNotMatch(P.html('#photo-grid'), /yearbook|cup-chapter/); assert.match(P.html('#photo-filters'), /class="text-button sb-all" data-photo-cat="all" aria-pressed="true">All photos/);
  // A tab click: that chapter, and the address names it (no new history entry).
  let replaced = ''; P.ctx.history = { replaceState: (a, b, h) => { replaced = h; } };
  P.run(`sbRemember('abc-2026')`); assert.equal(replaced, '#abc-2026');
  // A section link while the page is open: its chapter, then that section; old category links land in the Squad Cup.
  P.ctx.setTimeout = f => f();
  for (const [h, f, sec] of [['#scavenger-hunts', 'squad-cup', 'scavenger-hunt'], ['#flowers', 'everyday-joys', 'flowers'], ['#chapter-1', 'meet-the-squad', ''], ['#abc-2026', 'abc-2026', ''], ['#abc-sign', 'abc-2026', 'abc-sign'], ['#all', 'all', '']]) {
    P.run(`photoFilter = 'all'; photoQuery = 'x'`); assert.equal(P.run(`sbFollow(${JSON.stringify(h)})`), true, h);
    assert.equal(P.run('photoFilter'), f, h); assert.equal(P.run('photoSection'), sec, h); assert.equal(P.run('photoQuery'), '', h);
  }
  assert.equal(P.run(`sbFollow('#nope')`), false); assert.equal(P.run(`sbFollow('#ideas')`), false); // not ours: left alone
  // Upload categories are unchanged: the form still offers the five the review sheet uses.
  assert.deepEqual(JSON.parse(P.run('JSON.stringify(PHOTO_CATS.map(c => c.id))')), ['meet-the-squad', 'welcome-hours', 'scavenger-hunts', 'squad-cup', 'behind-the-scenes']);
}
console.log('PASS: Squad Scrapbook as a book: four chapters from SB_BOOK, one chapter per photo, unplaced photos flagged, links and numbering');

// Chapter 2, ABC Kids Expo 2026: only approved photos; nothing before approval; one take of a repeated moment shows
// and the larger view steps through every take; sections only with photos; no made-up words.
{
  const P = boot(undefined, false, new Map()), abc = P.run('content.abcExpo');
  const sign = abc.sections.find(s => s.id === 'abc-sign'), arms = sign.photos[0], vegas = abc.sections.find(s => s.id === 'abc-vegas');
  P.run(`photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, public: true, photos: [{ id: 'dr-0000000000aa', category: 'meet-the-squad', by: 'Zahra D.', portrait: true }] })}; photoFilter = 'abc-2026'; renderPhotos()`);
  assert.match(P.html('#photo-grid'), /No ABC Kids Expo 2026 photos yet\.[\s\S]*once a coordinator approves them/); // before approval: nothing shows
  assert.match(P.html('#photo-filters'), /ABC Kids Expo 2026<\/span><span class="count">0<\/span>/);
  const selfies = vegas.photos.find(x => Array.isArray(x) && x.length === 4);
  const approved = [...arms, vegas.photos[1], ...selfies, abc.cover[0], abc.held[1]].map((id, i) => ({ id, category: 'uncategorized', by: i === 0 ? 'Taylor V.' : '', caption: '' }));
  P.run(`photoLive.photos = photoLive.photos.concat(${JSON.stringify(approved)}); renderPhotos()`);
  const g = P.html('#photo-grid');
  assert.match(g, /^<div class="cup-chapter abc-chapter">/); assert.match(g, /<p class="cup-kicker">Chapter 2<\/p>/); assert.match(g, /<span class="sr-only">ABC Kids Expo 2026<\/span>/);
  assert.match(g, /Mandalay Bay, Las Vegas<br>May 13–15, 2026/);
  assert.match(g, new RegExp(`<div class="abc-strip" role="group" aria-label="Photo strip, ${arms.length} takes">`)); assert.equal((g.match(/class="cup-pol abc-frame"/g) || []).length, 4); // four frames to a strip
  assert.match(g, /<span class="abc-strip-foot" aria-hidden="true">9 takes<\/span>/);
  assert.match(g, new RegExp(`data-photo="${selfies[0]}"[\\s\\S]*?<span class="hunt-badge abc-more-takes"><b>\\+${selfies.length - 1}</b>`)); // a selfie pile: one shows
  for (const id of selfies.slice(1)) assert.ok(!g.includes(`data-photo="${id}"`)); // the other takes open from it
  assert.match(g, /<section class="abc-sec" id="abc-more"/); // held, then approved: under More from the show
  assert.match(g, /<p class="sb-note" aria-hidden="true">1 pose, 9 takes<svg/); // the strip counts its own takes
  assert.match(g, /<p class="sb-note" aria-hidden="true">Mandalay Bay, Las Vegas<svg/); assert.match(g, /<span class="cut cut-sm abc-word" aria-hidden="true">/);
  assert.match(g, /<svg class="sb-cut sb-cut-camera" viewBox="0 0 100 100" fill="none" aria-hidden="true" focusable="false">/); // cut-outs are decoration
  for (const s of abc.sections) assert.ok(!s.note || s.note.length <= 30, s.id); // notes stay a few words
  assert.doesNotMatch(g, /id="abc-finds"|id="abc-show-floor"/); // no photos approved there yet: no section
  assert.match(g, /<nav class="cup-toc" aria-label="In this chapter">[\s\S]*data-sb-link="abc-sign"/);
  assert.match(g, /aria-label="Open photo shared by Taylor V\.: At the ABC letters, take 1 of 9"/); assert.doesNotMatch(g, /: Uncategorized"/); // a plain description, never the category
  // The larger view: every take of the pose, in order, then on to the next moment.
  const order = JSON.parse(P.run('JSON.stringify(photoInView(photoList()).map(p => p.id))'));
  assert.deepEqual(order.slice(order.indexOf(arms[0]), order.indexOf(arms[0]) + arms.length), [...arms]);
  assert.equal(P.run(`photoNeighbors('${arms[3]}').next.id`), arms[4]); // past the four frames shown
  assert.equal(order.length, approved.length); // each approved ABC photo once
}
console.log('PASS: Squad Scrapbook Chapter 2: ABC Kids Expo 2026 from the abc2026 folder, approved only, strips and piles, no made-up words');

// Chapter 6, The Huddle (Dec 4): the Squad's own stories as scrapbook pages, one renderer for every story. Approved only:
// a story, postcard or name shows only once a photo of it is approved (or an approved line is added to content), so
// nothing waiting for review reaches the page. A pile shows its first approved photo and counts the rest of the post
// behind it; the larger view steps through them in page order. Pages alternate sides and keep their own tone and sticker.
{
  const P = boot(undefined, false, new Map()), m = P.run('content.huddle'), deep = x => [].concat(...(x || []).map(y => Array.isArray(y) ? deep(y) : [y]));
  const ids = P.run('mlIds()'); assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, 50); // 52 in the Huddle's Drive folder, less the 2 kept private
  assert.ok(ids.every(id => /^dr-[a-f0-9]{12}$/.test(id))); assert.ok(!ids.includes('dr-e5290b2ff8fc') && !ids.includes('dr-a5cdb1be07b4')); // the private archive stays out
  assert.ok(Object.keys(m.posted).every(id => ids.includes(id)) && Object.values(m.posted).every(d => /^2026-\d\d-\d\d$/.test(d)));
  assert.deepEqual(JSON.parse(JSON.stringify(m.sections.map(s => s.id))), ['ml-march', 'ml-boutique', 'ml-proud-fix', 'ml-gear', 'ml-tuck-or-knot', 'ml-spreading-word']); // old links kept, new ones added
  assert.deepEqual(JSON.parse(JSON.stringify(Object.keys(P.run('content.photoTurns')).sort())), ['dr-1272c1adca39', 'dr-ab550913ec32', 'dr-e16d0ea7ffb7']); assert.equal(P.run("photoTurn('dr-e16d0ea7ffb7')"), 90); assert.equal(P.run("photoTurn('dr-00650e45a221')"), 0);
  P.run(`photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, public: true, photos: [{ id: 'dr-0000000000aa', category: 'meet-the-squad', by: 'Zahra D.', portrait: true }] })}; photoFilter = 'the-huddle'; renderPhotos()`);
  { const g0 = P.html('#photo-grid'); // before approval: the cover, the cleared words and the closing, no photos
    assert.match(g0, /<header class="hud-cover" id="ml-huddle-diaries"><p class="cup-kicker">Chapter 6 · The Huddle<\/p>/); assert.match(g0, /Before the chapters, there were conversations\./);
    assert.doesNotMatch(g0, /data-photo="dr-|ml-feature|id="ml-gear"/); assert.match(g0, /<p class="hud-told">Britt snapped a Baby Concierge sign during opening weekend\.<\/p>/); } // a caption waits in the thread until its photo is approved
  const [march, boutique, fix, , , word] = m.sections, honolulu = march.photos[6], kate = boutique.postcards[0];
  const approve = [march.photos[0], march.photos[4], honolulu[0], honolulu[2], honolulu[5], kate.photos[0], fix.photos[0][0], fix.photos[1][0], word.photos[0]];
  P.run(`photoLive.photos = photoLive.photos.concat(${JSON.stringify(approve.map(id => ({ id, category: 'uncategorized', by: '', caption: '' })))}); renderPhotos()`);
  const g = P.html('#photo-grid');
  assert.match(P.html('#photo-filters'), /<span class="sb-n">Chapter 6<\/span><span class="sb-name">The Huddle<\/span><span class="count">9<\/span>/);
  assert.deepEqual([...g.matchAll(/<section class="hud-page ([^"]+)" id="([^"]+)"/g)].map(x => [x[2], x[1]]), [['ml-march', 'hud-peach'], ['ml-boutique', 'hud-linen is-flip has-cards'], ['ml-proud-fix', 'hud-teal'], ['ml-spreading-word', 'hud-peach is-flip']]); // nothing approved in the grey-tee stories yet
  assert.match(g, /<nav class="hud-index" aria-label="Stories in this chapter"><a href="#ml-march" data-sb-link="ml-march">One Day in March<\/a><a href="#ml-boutique"/);
  assert.match(g, /<p class="hud-date">Mar 29–30, 2026<\/p>/); assert.match(g, /<\/div><p class="hud-lede">The Baby Boutique opened on March 29 with a launch event,[^<]*<\/p><\/header>/); // neutral copy until lines are cleared assert.match(g, /<h4 class="hud-title" id="ml-proud-fix-title">A Proud Fix<\/h4>/);
  assert.match(g, new RegExp(`data-photo="${march.photos[4]}"[\\s\\S]*?<span class="hud-cap">Britt snapped a Baby Concierge sign during opening weekend\\.</span>`)); // her retold caption, on her photo
  assert.match(g, new RegExp(`<div class="hud-pile has-more"[^>]*>\\s*<button type="button" class="cup-pol hud-pol" data-photo="${honolulu[0]}"[\\s\\S]*?<b>\\+2</b> more`)); // only the approved rest of the post counts
  assert.doesNotMatch(g, new RegExp(honolulu[1])); // waiting for review: not on the page
  assert.match(g, /<article class="hud-card"[\s\S]*?<span class="hud-stamp" aria-hidden="true">GA<\/span><span class="hud-postmark" aria-hidden="true">Apr 4<\/span>[\s\S]*?Duluth, GA<\/p>[\s\S]*?<p class="hud-card-by">Kate K\./);
  assert.equal((g.match(/class="hud-card"/g) || []).length, 6); assert.equal((g.match(/class="cup-pol hud-pol hud-card-front"|hud-pile[^"]*hud-card-front/g) || []).length, 1); // every postcard has cleared words; only Kate's photo is approved here
  assert.match(g, /Roseville, CA<\/p>[\s\S]*?<p class="hud-card-line">“I love that yours has a Disney section next to it also!” <span>Jessica C\.<\/span><\/p>/); // a reply carries its own name
  assert.match(g, /<div class="hud-pair">[\s\S]*?<span class="hud-pair-l" aria-hidden="true">before<\/span><span class="hud-pair-r" aria-hidden="true">after<\/span><\/div>/);
  assert.deepEqual(JSON.parse(P.run('JSON.stringify(photoInView(photoList()).map(p => p.id))')), [march.photos[0], march.photos[4], honolulu[0], honolulu[2], honolulu[5], kate.photos[0], fix.photos[0][0], fix.photos[1][0], word.photos[0]]); // page order: a pile's featured photo, then the rest of its post
  assert.equal(P.run(`photoNeighbors('${honolulu[0]}').next.id`), honolulu[2]);
  assert.deepEqual(JSON.parse(P.run('JSON.stringify(sbUnplaced(photoList()).map(p => p.id))')), []);
  // Lines are added to content only once approved; when they are, the page shows them as the Squad wrote them.
  P.run(`content.huddle.sections[5].lines = [{ by: 'Summer R.', told: 'Summer stopped by her store.' }, { by: 'Summer R.', quote: 'A caption line', photo: '${word.photos[0]}', likes: 7 }, { by: 'Sarah C.', date: '2026-12-01', quote: 'A reply' }];
    content.huddle.sections[1].postcards[1].lines = [{ by: 'Brittany M.', quote: 'Hello from here' }]; renderPhotos()`);
  const h = P.html('#photo-grid');
  assert.match(h, /<li class="hud-line is-first">\s*<p class="hud-told">Summer stopped by her store\.<\/p>\s*<p class="hud-by">Summer R\.<\/p><\/li>/);
  assert.match(h, /<li class="hud-line is-r">\s*<blockquote class="hud-bubble"><p>“A reply”<\/p><\/blockquote>\s*<p class="hud-by">Sarah C\. <span>Dec 1<\/span><\/p><\/li>/);
  assert.match(h, /<span class="hud-cap">“A caption line”<\/span>[\s\S]*?<span class="hud-likes"><span aria-hidden="true">♥<\/span> 7<span class="sr-only"> reactions in the Huddle<\/span><\/span>/); assert.doesNotMatch(h, /<blockquote class="hud-bubble"><p>“A caption line”/); // a caption, not a bubble
  assert.match(h, /<section class="hud-page hud-peach is-flip" id="ml-spreading-word"[\s\S]*?<div class="hud-body is-two">/);
  assert.match(h, /Georgia<\/p>\s*<p class="hud-card-line">“Hello from here”<\/p>/); // a postcard with approved words shows even before its photo
  // The closing words: every chapter as a postcard.
  const c = h.slice(h.indexOf('id="ml-story-continues"'));
  assert.match(c, /And the Best Part\? We’re Still Writing the Story\./); assert.equal((c.match(/class="ml-postcard /g) || []).length, 6);
  assert.match(c, /href="#abc-2026" data-sb-link="abc-2026">[\s\S]*Chapter 2[\s\S]*ABC Kids Expo 2026/); assert.match(c, /Memory Lane<\/span><span class="ml-postcard-count">A special edition<\/span>/);
  assert.match(c, /Chapter 6<\/span><span class="ml-postcard-name">The Huddle<\/span><span class="ml-postcard-count">9 photos<\/span>/);
  assert.equal(P.run(`mlWhen(['2026-10-21', '2026-11-12'])`), 'Oct – Nov 2026'); assert.equal(P.run(`mlWhen(['', ''])`), '');
  P.run('turnSrc("data:image/jpeg;base64,AA", 90).then(s => { globalThis.__turned = s; })'); // no canvas here: the photo shows as it is
}
console.log('PASS: Chapter 6, The Huddle: one renderer, approved photos and lines only, piles and postcards, page order, closing');

// The Huddle's featured memory, Team Tuck or Team Knot? (Dec 4): one approved photo record (one image, two photos),
// shown once, as the stop's print; quotes word for word, retellings without quote marks; First L. names; no Hub link,
// no poll, no vote count; a label for what each half shows. Before approval: no spread at all.
{
  const P = boot(undefined, false, new Map()), m = P.run('content.huddle'), s = m.sections.find(x => x.id === 'ml-tuck-or-knot'), f = s.feature;
  assert.deepEqual([...s.photos], [f.photo]); assert.equal(m.sections.flatMap(x => x.photos).filter(id => id === f.photo).length, 1); // one record, placed once
  for (const n of [f.opening, f.closing, ...f.knot, ...f.tuck].filter(Boolean)) { assert.match(n.by, /^[A-Z][a-z]+ [A-Z]\.$/); assert.ok(!!n.quote !== !!n.told, n.by); } // First L.; a quote or a retelling, never both
  assert.doesNotMatch(JSON.stringify(f), /disco\.co|https?:|\bvotes?\b|\d+ ?%|swap|exchange|rain/i); // no link, no tally, no support details
  P.run(`photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, public: true, photos: [{ id: 'dr-0000000000aa', category: 'meet-the-squad', by: 'Zahra D.', portrait: true }] })}; photoFilter = 'the-huddle'; renderPhotos()`);
  assert.doesNotMatch(P.html('#photo-grid'), /ml-feature/); // not approved: no spread
  P.run(`photoLive.photos = photoLive.photos.concat([{ id: '${f.photo}', category: 'uncategorized', caption: '', by: '' }]); renderPhotos()`);
  const g = P.html('#photo-grid');
  assert.match(g, /<section class="hud-page hud-lavender(?: is-flip)? has-feature" id="ml-tuck-or-knot"[\s\S]*?<p class="hud-date">Nov 2026<\/p>[\s\S]*?<h4 class="hud-title" id="ml-tuck-or-knot-title">Team Tuck or Team Knot\?<\/h4>/);
  assert.match(g, /<p class="ml-accent" id="ml-feature-title">The Great Squad Shirt Debate<\/p><p class="ml-feature-when">Nov 12–13, 2026 · <span>From a Huddle thread · 13 replies<\/span><\/p>/);
  assert.equal((g.match(new RegExp(`data-photo="${f.photo}"`, 'g')) || []).length, 1); assert.match(g, new RegExp(`<button data-ml-full="${f.photo}" type="button" class="cup-pol ml-photo ml-print"`));
  assert.match(g, /<div class="ml-team ml-team-knot"><h5 class="ml-team-h">Team Knot<\/h5><blockquote class="ml-bubble ml-bubble-knot"><p>“Sooooo cute!! Can you knot it for the time being\?”<\/p><footer>Taylor V\.<\/footer>/);
  assert.match(g, /<div class="ml-team ml-team-tuck"><h5 class="ml-team-h">Team Tuck<\/h5><p class="ml-told">Kristin J\. thought it looked great tucked in<\/p><blockquote class="ml-bubble ml-bubble-tuck"><p>“Yeah I agree, tucked!!”<\/p><footer>Taylor V\.<\/footer>/);
  // Every contributor said yes (Dec 5): the whole approved conversation, Taylor's three replies included.
  assert.match(g, /<blockquote class="ml-bubble ml-bubble-knot"><p>“Knot! With high rise jeans 🔥”<\/p><footer>Jen S\.<\/footer><\/blockquote>/);
  assert.match(g, /<p class="ml-told">Kristin J\. thought it looked great tucked in<\/p>/); assert.match(g, /<p class="ml-told">Angela F\. preferred tucking hers in<\/p>/);
  assert.match(g, /<blockquote>“I got my Tot Squad mail, yay!”<\/blockquote><figcaption>Samantha A\.<\/figcaption>/);
  assert.match(g, /<span class="ml-label ml-label-l" aria-hidden="true">untucked<\/span><span class="ml-label ml-label-r" aria-hidden="true">tucked!<\/span>/);
  assert.match(g, /<p class="ml-kicker">A little everyday moment, full of Squad personality\.<\/p>/);
  assert.doesNotMatch(g, /<button[^>]*data-poll|which team are YOU/i); // the poll is a future idea, not built
  assert.deepEqual(JSON.parse(P.run('JSON.stringify(photoInView(photoList()).map(p => p.id))')), [f.photo]); // in the larger view once
  assert.deepEqual([...f.knot, ...f.tuck].filter(n => n.by === 'Taylor V.').map(n => n.quote), ['Sooooo cute!! Can you knot it for the time being?', 'Or leggings!!', 'Yeah I agree, tucked!!']);
}
console.log('PASS: The Huddle featured memory: Team Tuck or Team Knot?, one record, verified words only, no link or poll');

// Memory Lane as The Tot Squad Times (Dec 4): a masthead and three sections, The Timeline (eras in order, the BabyQuip
// front page after 2019–2020, MotherFund inside 2020–2024), The Squad in the Headlines (lead clippings, the rest, the
// archive) and Achievements & Milestones (each one points to a record and takes its date, sources and link from there).
// Every entry and clipping links its source; quotes are short, word for word, one per source; no money figures; the
// BabyQuip page says cleaning and repair were sold, not Tot Squad. Editorial only: no photo, no count, even when the
// Huddle's photos are approved; they stay on their own page and in All photos.
{
  const P = boot(undefined, false, new Map()), m = P.run('content.memoryLane');
  const quotes = [...m.eras.flatMap(e => e.entries).filter(x => x.quote).map(x => [x.quote.text, x.src[0].url]), ...m.babyquip.quotes.map(q => [q.text, q.src])];
  for (const [q] of quotes) assert.ok(q.split(/\s+/).length < 15, q); // short quotes
  assert.equal(new Set(quotes.map(q => q[1])).size, quotes.length, 'one quote per source');
  for (const x of m.eras.flatMap(e => e.entries)) assert.ok((x.src && x.src.length) || x.link, x.when); // sourced, or our own chapter
  for (const s of [...m.eras.flatMap(e => e.entries).flatMap(x => x.src || []), ...m.babyquip.src, ...m.headlines, ...m.archive]) { assert.match(s.url, /^https?:\/\//); assert.ok(s.date || s.dateNote, s.title || s.url); }
  assert.doesNotMatch(JSON.stringify({ e: m.eras, b: m.babyquip, h: m.headlines, w: m.achievements }), /\$\s?\d|million|valuation|purchase price/i); // no financial terms
  assert.match(m.babyquip.deck, /cleaning and repair business/); assert.match(m.babyquip.deck, /Tot Squad itself carries on/);
  assert.deepEqual(JSON.parse(JSON.stringify(m.eras.map(e => `${e.years} | ${e.title}`))), ['2009–2010 | It Started With an Idea', '2011–2014 | The CleanBeeBaby Days', '2015–2018 | Building the Squad', '2019–2020 | The End of an Era. The Beginning of Another.', '2020–2024 | It Takes a Squad', '2025–Present | A New Generation of Tot Squad']);
  const huddle = P.run('content.huddle'), approved = huddle.sections.flatMap(s => s.photos).slice(0, 3).map(id => ({ id, category: 'uncategorized', caption: '', by: '' }));
  P.run(`photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, public: true, photos: [{ id: 'dr-0000000000aa', category: 'meet-the-squad', by: 'Zahra D.', portrait: true }, ...approved] })}; photoFilter = 'memory-lane'; renderPhotos()`);
  const g = P.html('#photo-grid');
  assert.match(g, /^<div class="ml-times">/); assert.match(g, /<p class="ml-mast-kicker">Chapter 5 · Memory Lane<\/p>/);
  assert.match(g, /<h3 class="ml-mast-title"><span class="sr-only">Memory Lane: <\/span>The Tot Squad Times<\/h3>/); assert.match(g, /<p class="ml-mast-tag">The story behind the Squad\.<\/p>/);
  assert.match(g, /<nav class="ml-index" aria-label="In this edition"><a href="#ml-timeline" data-sb-link="ml-timeline">The Timeline<\/a><a href="#ml-headlines" data-sb-link="ml-headlines">The Squad in the Headlines<\/a><a href="#ml-achievements" data-sb-link="ml-achievements">Achievements &amp; Milestones<\/a><\/nav>/);
  assert.doesNotMatch(g, /Part I|ml-parts-nav|ml-huddle-diaries|ml-story-continues|ml-stop|ml-feature/); // the old parts and the Huddle's memories are gone from here
  const at = id => g.indexOf(`id="${id}"`); const order = ['ml-timeline', 'ml-2009', 'ml-2011', 'ml-2015', 'ml-2019', 'ml-babyquip', 'ml-2020', 'ml-2025', 'ml-headlines', 'ml-press-archive', 'ml-achievements'];
  assert.ok(order.every(id => at(id) > 0), 'every section'); assert.deepEqual(order.map(at), [...order.map(at)].sort((a, b) => a - b)); // in order: the front page after 2019–2020
  assert.match(g, /<h5 class="ml-era-title" id="ml-2025-title">A New Generation of Tot Squad<\/h5>/); assert.match(g, /<p class="ml-era-years">2025–Present<\/p>/);
  assert.match(g, /<p class="ml-front-mast">The Tot Squad Times · Special Edition · March 31, 2020<\/p>/);
  assert.match(g, /<h5 class="ml-front-head" id="ml-babyquip-title">The End of an Era\. The Beginning of Another\.<\/h5>/);
  assert.match(g, /<p class="ml-split-h">To BabyQuip<\/p>[\s\S]*<p class="ml-split-h">Still Tot Squad<\/p>/);
  assert.match(g, /<aside class="ml-mf" aria-labelledby="ml-motherfund-title">/); assert.ok(g.indexOf('ml-motherfund-title') > at('ml-2020') && g.indexOf('ml-motherfund-title') < at('ml-2025'));
  assert.equal((g.match(/<article class="ml-clip(?: is-lead)?">/g) || []).length, m.headlines.length); assert.equal((g.match(/<article class="ml-clip is-lead">/g) || []).length, m.headlines.filter(h => h.lead).length);
  assert.ok(g.indexOf('ml-clips-lead') < g.indexOf('class="ml-clips"')); // the lead clippings first
  assert.match(g, /<p class="ml-clip-mast">The Pitch<\/p>[\s\S]*?Listen to the interview/); assert.match(g, /<p class="ml-clip-mast">MSNBC · Your Business<\/p>[\s\S]*?Watch the segment/);
  assert.match(g, new RegExp(`The press archive <span class="count">${m.archive.length} more</span>`));
  assert.match(g, /Jun 24, 2010/); assert.match(g, /January 2015 \(from the article’s link/); // dates as published, inferred ones said so
  const achs = g.slice(at('ml-achievements')), items = achs.match(/<li class="ml-ach">[\s\S]*?<\/li>(?=<li class="ml-ach">|<\/ol>)/g) || [];
  assert.equal(items.length, m.achievements.length);
  for (const it of items) { assert.match(it, /<p class="ml-ach-date">[^<]+<\/p>/); assert.match(it, /class="ml-hop" href="#ml-/); } // a date and a way back to its record, every one
  assert.match(achs, /<h5 class="ml-ach-head">Spotless Strollers &amp; Seats wins the Kellogg Cup<\/h5><p class="ml-ach-date">June 2010<\/p>[\s\S]*?href="#ml-2009"/);
  assert.match(achs, /<h5 class="ml-ach-head">BabyQuip acquires the cleaning and repair business<\/h5><p class="ml-ach-date">Mar 31, 2020<\/p>[\s\S]*?href="#ml-babyquip"/);
  assert.match(achs, /<h5 class="ml-ach-head">Stroller cleaning makes The Wall Street Journal and The New York Times<\/h5><p class="ml-ach-date">Jan 2015 · Nov 4, 2016<\/p>/);
  assert.match(achs, /<h5 class="ml-ach-head">MotherFund gift cards come to Target baby registries<\/h5><p class="ml-ach-date">Mar 2026<\/p>[\s\S]*?href="#ml-2020"/);
  assert.match(g, /<p class="ml-huddle-note">The people behind these years have a chapter of their own\. <a class="ml-hop" href="#the-huddle" data-sb-link="the-huddle">Chapter 6: The Huddle/);
  assert.doesNotMatch(g, /data-photo=/); // text and links only: no photo records, even with the Huddle's photos approved
  assert.match(P.html('#photo-filters'), /<span class="sb-name">Memory Lane<\/span><\/button>/); // no count
  P.run(`photoFilter = 'all'; renderPhotos()`); for (const p of approved) assert.match(P.html('#photo-grid'), new RegExp(`data-photo="${p.id}"`)); // still in All photos
  P.run(`photoFilter = 'memory-lane'; photoQuery = 'Kellogg'; renderPhotos()`); assert.match(P.html('#photo-grid'), /Memory Lane is all stories, no photos\./); P.run(`photoQuery = ''`);
  const routes = JSON.parse(P.run('JSON.stringify(SB_ROUTES)'));
  for (const id of ['ml-timeline', 'ml-babyquip', 'ml-headlines', 'ml-press-archive', 'ml-achievements', 'ml-2009', 'ml-2025']) assert.deepEqual(routes[id], ['memory-lane', id], id);
  assert.deepEqual(routes['ml-before'], ['memory-lane', 'ml-timeline']); // the old Part I link
  for (const id of ['ml-huddle-diaries', 'ml-march', 'ml-boutique', 'ml-gear', 'ml-tuck-or-knot', 'ml-story-continues']) assert.deepEqual(routes[id], ['the-huddle', id], id); // until Chapter 6
}
console.log('PASS: Memory Lane as The Tot Squad Times: masthead, timeline, BabyQuip special edition, headlines, achievements, editorial only, links kept');

// Scrapbook integrity (Dec 4): a category the page doesn't know keeps the photo in All photos only, flagged; a chapter's
// order never decides where a photo belongs; coordinators see picks that aren't showing and what a refresh found; the
// content checker stops a photo being picked twice, a feature outside its section, a repeated link or an unsourced entry.
{
  const P = boot(undefined, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']]));
  const abc = P.run('abcIds()'), ml = JSON.parse(P.run('JSON.stringify(mlIds())'));
  const photos = [{ id: 'dr-0000000000aa', category: 'meet-the-squad', by: 'Zahra D.', portrait: true }, { id: 'sc-0000000000bb', category: 'squad-cup', caption: 'Cup' },
    { id: 'sc-0000000000cc', category: 'a-category-from-tomorrow', caption: 'New kind' }, ...ml.map(id => ({ id, category: 'uncategorized', caption: '' })), { id: abc[0], category: 'uncategorized', caption: '' }];
  P.run(`photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, photos })}; photoFilter = 'all'; renderPhotos()`);
  const where = () => JSON.parse(P.run('JSON.stringify(Object.fromEntries(photoList().map(p => [p.id, SB_BOOK.filter(c => c.photos(photoList(), true).some(x => x.id === p.id)).map(c => c.id)])))'));
  const before = where();
  assert.deepEqual(before['sc-0000000000cc'], []); assert.match(P.html('#photo-grid'), /New kind/); // in All photos, in no chapter
  assert.ok(Object.entries(before).every(([id, chs]) => chs.length <= 1), 'one chapter at most'); assert.equal(P.run('photoList().length'), photos.length); // nothing lost
  P.run('SB_BOOK.reverse()'); assert.deepEqual(where(), before); P.run('SB_BOOK.reverse()'); // numbering never decides a photo's chapter
  const g = P.html('#photo-grid');
  assert.match(g, new RegExp(`${new Set(abc).size - 1} photos picked for ABC Kids Expo 2026 aren’t showing: not approved yet, or no longer in the Photo Bucket\\.`));
  assert.doesNotMatch(g, /picked for (Memory Lane|The Huddle)/); assert.match(g, /1 approved photo isn’t in a scrapbook chapter yet/);
  P.run(`photoRefreshed = { ok: true, approved: 531, newFromDrive: 3, needsCategory: 1, notInDrive: 0, linked: 0 }; renderPhotos()`);
  assert.match(P.html('#photo-access'), /Refreshed: 531 approved\. 3 new photos from Drive are waiting for review\. 1 approved photo needs a category in the review sheet before it shows\.<\/span>/);
  assert.doesNotMatch(P.html('#photo-access'), /files no longer in Drive/);
  P.run(`photoRefreshed = { ok: false, error: 'Only coordinators can refresh.' }; renderPhotos()`); assert.match(P.html('#photo-access'), /role="status">Only coordinators can refresh\./);
  const S = boot(); S.run(`photoState = 'done'; photoLive = ${JSON.stringify({ ok: true, public: true, photos })}; photoFilter = 'all'; renderPhotos()`);
  assert.doesNotMatch(S.html('#photo-grid'), /sb-unplaced/); assert.doesNotMatch(S.html('#photo-access'), /Refresh/); // signed out: none of this
}
{
  const c = load(), first = c.abcExpo.sections[0].photos.flat()[0], j = JSON.parse(JSON.stringify(c));
  j.everydayJoys.sections[0].photos.push(first); j.huddle.sections.find(s => s.feature).feature.photo = 'dr-ffffffffffff';
  j.memoryLane.eras[1].id = j.memoryLane.eras[0].id; delete j.memoryLane.eras[2].entries[0].src; j.memoryLane.headlines[0].url = 'not a link';
  j.memoryLane.babyquip.body.push('The price was $10 million.'); j.abcExpo.held = ['dr-NOT-AN-ID'];
  j.memoryLane.achievements.push({ kind: 'Award', headline: 'Made up', from: 'no-such-record' }, { kind: 'Award', from: 'kellogg-cup' }); j.memoryLane.headlines[1].id = 'kellogg-cup';
  j.huddle.sections[1].photos.push(j.huddle.sections[0].photos[0]);
  const e = validate(j).join('\n');
  assert.match(e, new RegExp(`everydayJoys photo ${first}: is already picked for ABC Kids Expo 2026`)); assert.match(e, /feature photo dr-ffffffffffff must be one of this section's photos/);
  assert.match(e, /is also used in memoryLane: each link must be unique/); assert.match(e, /entry 1 .*needs a source/); assert.match(e, /headlines\[0\]: needs a full https:\/\/ link/);
  assert.match(e, /mentions money or deal terms/); assert.match(e, /"dr-NOT-AN-ID": is not a Photo Bucket ID/);
  assert.match(e, /achievements\[15\]: "from" names "no-such-record", which no timeline entry/); assert.match(e, /achievements\[16\]: needs a kind and a headline/);
  assert.match(e, /record "kellogg-cup": is used twice/); // Dec 4: achievements only point to records, and each record id is unique
  assert.deepEqual(validate(c), []);
}
console.log('PASS: Scrapbook integrity: unknown categories stay in All photos, order never decides a chapter, coordinator notes, refresh result, content checks');

// Signed in and signed out (Dec 3 review): the chapters show whatever name the Photo Bucket sends. Signed in, the
// request carries the member key and full names come back; signed out, no key and "First L.". Nothing in the chapters
// adds a name of its own beyond content.js's "First L." bylines.
{
  const c = boot(undefined, false, new Map()).run('content'), joyId = c.everydayJoys.sections[0].photos[0], cupId = c.squadCup.diaries[0].photos[0], findId = c.squadCup.hunts[0].clues[0].finds[0][0];
  const lib = (full, pub) => ({ ok: true, ...(pub ? { public: true } : {}), photos: [
    { id: 'dr-0000000000aa', category: 'meet-the-squad', by: full ? 'Zahra Delacroix' : 'Zahra D.', portrait: true },
    { id: cupId, category: 'scavenger-hunts', by: full ? 'Sydney Parker' : 'Sydney P.', caption: 'Hello Squad! ' + c.squadCup.diaries[0].quote },
    { id: findId, category: 'scavenger-hunts', by: full ? 'Donisha Kenner' : 'Donisha K.', caption: 'Found it' },
    { id: joyId, category: 'behind-the-scenes', by: full ? 'Kristin Jameson' : 'Kristin J.', caption: 'Meet my bunny' }] });
  for (const [signedIn, P] of [[true, boot()], [false, boot(undefined, false, new Map())]]) {
    const asked = []; P.ctx.fetch = async url => { asked.push(url); return { json: async () => ({ ok: true, thumbs: {} }) }; };
    P.run('loadPhotos(true)'); const libUrl = asked.find(u => /action=photo-library/.test(u));
    if (signedIn) assert.match(libUrl, /action=photo-library&key=/); else assert.match(libUrl, /action=photo-library$/);
    P.run(`photoState = 'done'; photoLive = ${JSON.stringify(lib(signedIn, !signedIn))}`);
    const html = f => { P.run(`photoFilter = '${f}'; photoQuery = ''; renderPhotos()`); return P.html('#photo-grid'); };
    const [one, two, three] = ['meet-the-squad', 'squad-cup', 'everyday-joys'].map(html);
    if (signedIn) { assert.match(one, /Zahra Delacroix/); assert.match(two, /Donisha Kenner/); assert.match(three, /Kristin Jameson/); }
    else { for (const g of [one, two, three]) assert.doesNotMatch(g, /Delacroix|Parker|Kenner|Jameson/); assert.match(one, /Zahra D\./); assert.match(three, /Kristin J\./); }
    for (const g of [one, two, three]) assert.doesNotMatch(g, /drive\.google|googleusercontent|driveFileId/); // never a Drive link or file ID
  }
}
console.log('PASS: Squad Scrapbook signed in and out: full names only from the signed-in reply, "First L." otherwise, no Drive IDs');

// The Squad Scrapbook strip (drafted Dec 1, finished Dec 2): 15 hand-picked Photo Bucket photos that drift and loop.
// Previews come from the existing photo-thumbs endpoint (approved photos only), never the whole gallery; each photo
// opens its chapter of the Photo Bucket; the still Polaroids stay if previews fail; the loop runs only when it moves.
(async () => {
  const IMG = 'data:image/jpeg;base64,AAAA', MISSING = 'sc-d4425df9f962'; // e.g. a photo declined since it was picked; the ABC Kids Expo (dr-) photos: not approved yet
  const thumbsFetch = asked => async url => { asked.push(url); const ids = new URL(url).searchParams.get('ids').split(','); return { json: async () => ({ ok: true, thumbs: Object.fromEntries(ids.filter(i => i !== MISSING && !i.startsWith('dr-')).map(i => [i, IMG])) }) }; };
  const T = boot(undefined, false, new Map()), asked = []; T.ctx.fetch = thumbsFetch(asked);
  assert.equal(T.html('#scrapbook-track'), ''); // nothing drawn until the strip is on screen (the page's four still Polaroids show)
  await T.run('loadScrapbook()'); await T.run('loadScrapbook()'); // a second call asks for nothing
  assert.equal(asked.length, 2); assert.ok(asked.every(u => /\?action=photo-thumbs&ids=sc-/.test(u))); // two requests (12 at most each), never the full list
  { const n = asked.map(u => new URL(u).searchParams.get('ids').split(',').length); assert.equal(n[0] + n[1], 20); assert.ok(n.every(x => x <= 12)); }
  assert.deepEqual(JSON.parse(T.run("JSON.stringify(SCRAPBOOK_PHOTOS.filter(([id]) => id.startsWith('dr-')).map(([, r]) => [r, sbLabel(r)]))")), [['abc-arrival', 'ABC Kids Expo 2026'], ['abc-sign', 'ABC Kids Expo 2026'], ['abc-finds', 'ABC Kids Expo 2026'], ['ml-march', 'The Huddle'], ['ml-boutique', 'The Huddle']]); // Dec 4: the Huddle's photos open its page until Chapter 6
  for (const [id, r] of JSON.parse(T.run('JSON.stringify(SCRAPBOOK_PHOTOS)'))) { const [ch, sec] = JSON.parse(T.run(`JSON.stringify(SB_ROUTES[${JSON.stringify(r)}])`)); // each photo is in the section it links to
    if (id.startsWith('dr-') && sec) assert.ok(T.run(`(content.${ch === 'abc-2026' ? 'abcExpo' : 'huddle'}.sections.find(s => s.id === ${JSON.stringify(sec)}).photos || []).flat().includes(${JSON.stringify(id)})`), id); }
  assert.equal(T.run('reelState'), 'done');
  const h = T.html('#scrapbook-track'), snaps = h.match(/<a class="reel-snap"[^>]*>/g);
  assert.equal(snaps.length, 28); assert.doesNotMatch(h, new RegExp(MISSING)); // 14 photos, twice over for the loop; the missing one drops out
  const [shown, copies] = [snaps.slice(0, 14), snaps.slice(14)];
  assert.match(shown[0], /href="photos\.html\?embed=1#welcome-hours" data-tool-page="photos\.html#welcome-hours" data-label="Photo Bucket"/); // the existing Photo Bucket panel, inside Disco too
  // Dec 3: each photo opens its own place in the scrapbook, named by chapter or section.
  assert.deepEqual(shown.map(a => a.match(/data-tool-page="photos\.html#([^"]+)"/)[1]), ['welcome-hours', 'flowers', 'memory-strip', 'meet-the-squad', 'squad-pets', 'welcome-hours', 'meet-the-squad', 'squad-pets', 'memory-strip', 'meet-the-squad', 'squad-pets', 'meet-the-squad', 'welcome-hours', 'meet-the-squad']);
  assert.ok(shown.every(a => T.run(`!!sbRoute(${JSON.stringify(a.match(/#([^"]+)"/)[1])})`))); // every one is a route the Photo Bucket knows
  assert.ok(shown.every(a => / aria-label="[^"]+: open in the Photo Bucket"/.test(a) && !/aria-hidden|tabindex/.test(a))); // one name each
  assert.ok(copies.every(a => /aria-hidden="true" tabindex="-1"/.test(a) && !/aria-label/.test(a))); // copies: clickable, never announced or tabbed to
  assert.equal((h.match(/ alt=""/g) || []).length, 28); // the link's name says it once; no second announcement from the picture
  assert.match(shown[3], /aria-label="Meet the Squad: open in the Photo Bucket"/); assert.match(h, /<small>Meet the Squad<\/small><\/a>/);
  assert.doesNotMatch(h, /\bby\b|Taylor|Vanbrook/); // no names on the public landing page: categories only
  // Previews that fail, or too few, leave the still Polaroids; bad data is never used.
  for (const f of [async () => { throw new Error('offline'); }, async () => ({ json: async () => ({ ok: true, thumbs: { 'sc-d575a4a1cdeb': IMG, 'sc-211e1eff97eb': 'javascript:alert(1)' } }) })]) {
    const F = boot(undefined, false, new Map()); F.ctx.fetch = f; await F.run('loadScrapbook()');
    assert.equal(F.run('reelState'), 'failed'); assert.equal(F.html('#scrapbook-track'), ''); assert.equal(F.run('Object.keys(reelSrc).length'), 0);
  }

  // Motion, with a stand-in strip: 30 Polaroids 206 px apart (a 3,090 px loop), a stand-in clock, frames and timers.
  const M = boot(undefined, false, new Map()); M.ctx.fetch = thumbsFetch([]);
  const fake = () => { const o = { h: {}, dataset: {}, classList: { toggle() {} }, addEventListener(t, f) { (o.h[t] ||= []).push(f); }, fire(t, e = {}) { (o.h[t] || []).forEach(f => f(e)); } }; return o; };
  const box = fake(), btn = fake(), doc = fake(), modalEl = M.el('#modal'), win = M.ctx.window;
  box.scrollLeft = 0; box.firstElementChild = { children: Array.from({ length: 30 }, (_, i) => ({ offsetLeft: 22 + i * 206 })) }; btn.textContent = 'Pause the photos'; win.addEventListener = () => {};
  let now = 0, frames = [], timers = [], observe, motion = false;
  modalEl.addEventListener = (t, f) => (modalEl.h ||= []).push(f);
  Object.assign(M.ctx, { requestAnimationFrame: f => frames.push(f), setTimeout: (f, ms) => timers.push([now + ms, f]), clearTimeout() {},
    IntersectionObserver: class { constructor(cb) { observe = cb; } observe() {} }, performance: { now: () => now }, matchMedia: () => ({ matches: motion }) });
  Object.assign(M.ctx.document, { getElementById: id => ({ 'scrapbook-reel': box, 'scrapbook-pause': btn })[id], hidden: false, addEventListener: doc.addEventListener });
  const run = ms => { for (const end = now + ms; now < end;) { now += 16; const due = timers.filter(([t]) => t <= now); timers = timers.filter(([t]) => t > now); due.forEach(([, f]) => f()); const fs = frames; frames = []; fs.forEach(f => f(now)); } };
  const moved = ms => { const a = box.scrollLeft; run(ms); return box.scrollLeft - a; };
  const idle = () => frames.length === 0; // no animation frame waiting: the loop has stopped altogether
  M.run('watchScrapbook()'); M.run('watchScrapbook()'); // once only
  assert.ok(idle()); assert.equal(M.run('reelState'), 'idle'); // off screen: nothing asked, nothing running
  observe([{ isIntersecting: true }]); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r));
  assert.equal(M.run('reelState'), 'done'); assert.equal(M.run('scrapbookReel.period'), 3090); assert.ok(!idle()); // measured once, on drawing
  run(32); assert.ok(Math.abs(moved(1000) - 28) < 1.5, 'about 28 px a second');
  // Seamless loop: through the loop point the position keeps its pace and wraps back by exactly one loop length.
  const seen = []; for (let i = 0; i < 7000; i++) { run(16); seen.push(box.scrollLeft); }
  assert.ok(seen.every(v => v >= 0 && v < 3090)); const wrap = seen.findIndex((v, i) => i && v < seen[i - 1]); assert.ok(wrap > 0);
  assert.ok(Math.abs(seen[wrap] + 3090 - seen[wrap - 1] - 0.448) < 0.01); // the same step as every other frame
  // Hover (mouse only) holds it; leaving carries on.
  box.fire('pointerenter', { pointerType: 'touch' }); assert.ok(moved(200) > 0);
  box.fire('pointerenter', { pointerType: 'mouse' }); run(16); assert.ok(idle()); assert.equal(moved(1000), 0);
  box.fire('pointerleave'); assert.ok(!idle()); assert.ok(moved(500) > 0);
  // A click or tap focuses a photo without holding the strip; keyboard focus holds it until focus leaves.
  box.fire('focusin', { target: { matches: () => false } }); assert.ok(moved(500) > 0);
  box.fire('focusin', { target: { matches: s => s === ':focus-visible' } }); run(16); assert.ok(idle()); assert.equal(moved(1000), 0);
  box.fire('focusout'); assert.ok(moved(500) > 0);
  // A press, wheel or key waits 4 seconds, then carries on by itself; a hand scroll carries on from where it was left.
  box.fire('pointerdown'); run(16); assert.ok(idle()); assert.equal(moved(3900), 0); run(200); assert.ok(moved(1000) > 20);
  box.scrollLeft = 1500; box.fire('scroll'); run(16); assert.ok(idle()); run(4100); assert.ok(Math.abs(box.scrollLeft - 1500) < 4); assert.ok(moved(1000) > 20);
  box.scrollLeft = 3200; box.fire('scroll'); run(200); assert.equal(box.scrollLeft, 110); // scrolled past the end by hand: wrapped round, out of sight
  run(4100);
  // The pause button stops it for good, and plays it again.
  btn.fire('click'); assert.equal(btn.textContent, 'Play the photos'); run(16); assert.ok(idle()); assert.equal(moved(10000), 0);
  btn.fire('click'); assert.equal(btn.textContent, 'Pause the photos'); assert.ok(moved(500) > 0);
  // Off screen, behind an open dialog (the Photo Bucket panel), in a hidden tab, or with reduced motion: the loop stops.
  observe([{ isIntersecting: false }]); run(16); assert.ok(idle()); assert.equal(moved(2000), 0); observe([{ isIntersecting: true }]); assert.ok(moved(500) > 0);
  modalEl.open = true; run(16); assert.ok(idle()); modalEl.open = false; modalEl.h.forEach(f => f()); assert.ok(moved(500) > 0);
  M.ctx.document.hidden = true; run(16); assert.ok(idle()); doc.fire('visibilitychange'); assert.ok(idle()); M.ctx.document.hidden = false; doc.fire('visibilitychange'); assert.ok(moved(500) > 0);
  motion = true; run(16); assert.ok(idle()); observe([{ isIntersecting: true }]); assert.ok(idle()); assert.equal(moved(2000), 0);
  M.run('drawScrapbook()'); assert.equal(M.el('#scrapbook-pause').hidden, true); // nothing moves, so no pause button
  console.log('PASS: Squad Scrapbook strip: previews, chapter links, names, fallback, loop, pausing, loop stops when idle');
})().catch(err => { console.error(err); process.exit(1); });

// B-roll speed (Dec 1): the browser keeps the last list for an hour, per view, so a repeat visit draws at once; the fresh
// list replaces it. Watch shows the clip's preview still until Drive's player has loaded.
(async () => {
  const store = new Map(), list = { ok: true, public: true, total: 1, folders: [{ name: 'Taylor', count: 1, clips: [{ title: 'Halo', category: 'nursery', thumbnail: 'https://lh3.googleusercontent.com/a=s400', length: '0:09' }] }] };
  const a = boot(undefined, false, store); a.ctx.fetch = async () => ({ json: async () => list });
  await a.run('loadBroll()'); assert.equal(a.run('brollState'), 'done');
  const saved = JSON.parse(store.get('totsquad-broll-v1')); assert.equal(saved.view, 'public'); assert.equal(saved.d.folders[0].name, 'Taylor');
  // Next visit: drawn from the saved list before the script answers (the request is still out).
  const b = boot(undefined, false, store); let asked = 0; b.ctx.fetch = () => { asked++; return new Promise(() => {}); };
  b.run('loadBroll()'); assert.equal(asked, 1); assert.equal(b.run('brollState'), 'done'); assert.match(b.html('#broll-folders'), /data-broll-folder="Taylor"/);
  // Drive unreachable: the saved list stays rather than an error.
  const c = boot(undefined, false, store); c.ctx.fetch = async () => { throw new Error('offline'); }; await c.run('loadBroll()'); assert.equal(c.run('brollState'), 'done');
  // Refresh from Drive (force) never uses it; an hour-old copy is ignored; a signed-in visitor never gets the signed-out copy, or the reverse.
  const d = boot(undefined, false, store); d.ctx.fetch = () => new Promise(() => {}); d.run('loadBroll(true, true)'); assert.equal(d.run('brollState'), 'loading');
  const g = boot(undefined, false, store); g.ctx.fetch = () => new Promise(() => {}); g.run('loadBroll(true)'); assert.equal(g.run('brollState'), 'done'); // the page's first load (forced past the busy check) still uses it
  store.set('totsquad-broll-v1', JSON.stringify({ ...saved, at: Date.now() - 3600001 })); const e = boot(undefined, false, store); e.ctx.fetch = () => new Promise(() => {}); e.run('loadBroll()'); assert.equal(e.run('brollState'), 'loading');
  store.set('totsquad-broll-v1', JSON.stringify({ ...saved, at: Date.now() }));
  const m = boot(undefined, false, new Map([...store, ['totsquad-mentor-key', 'acct.testaccount1.testsecretsecretsecretsecret']])); m.ctx.fetch = () => new Promise(() => {}); m.run('loadBroll()'); assert.equal(m.run('brollState'), 'loading');
  // Watch: a B-roll clip's preview still holds the player's place; Drive's player fades in once loaded.
  const me = boot();
  me.run(`brollLive = { ok: true, total: 1, folders: [{ name: 'Taylor', url: 'https://drive.google.com/drive/folders/t', count: 1, clips: [{ id: '1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im', title: 'Halo', category: 'nursery', url: 'https://drive.google.com/file/d/1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im/view', thumbnail: 'https://lh3.googleusercontent.com/h=s400' }] }] }; brollState = 'done'; brollPerson = 'Taylor'; renderBroll()`);
  assert.match(me.html('#broll-grid'), /data-watch-url="[^"]+" data-watch-poster="https:\/\/lh3\.googleusercontent\.com\/h=s400">Watch</);
  me.run("openPlayer('1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im', 'Halo', '', '', false, 'https://lh3.googleusercontent.com/h=s400')");
  assert.match(me.html('#modal-body'), /<img class="player-poster" src="https:\/\/lh3\.googleusercontent\.com\/h=s400" alt="" referrerpolicy="no-referrer"><iframe class="player-waiting" src="https:\/\/drive\.google\.com\/file\/d\/1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im\/preview"/);
  me.run("openPlayer('1kX2vbg7lZjkb65qQd6RMqxcW6tpfg6im', 'Halo', '', '', false, 'javascript:alert(1)')"); assert.doesNotMatch(me.html('#modal-body'), /player-poster|javascript:/); // only real image links
  console.log('PASS: B-roll speed: saved list per view, preview still while the player loads');
})().catch(err => { console.error(err); process.exit(1); });

// Creators Club audit fixes (Dec 2, 2026): who B-roll is credited to, the live roster for coordinators, password-manager
// fields, and signing in on the full page from inside Disco.
(async () => {
  const EP2 = 'https://script.google.com/macros/s/AKfyc-test_123/exec', sent = [];
  const roster = ['Atiba', 'Kristin Jessop', 'Summer Rowell', 'Taylor Vanbrook', 'Victoria Marlow'];
  const wire = P => { P.ctx.fetch = async (url, opts) => {
    if (/action=club/.test(String(url))) return { json: async () => ({ ok: true, roster }) };
    if (opts && opts.body) sent.push(JSON.parse(opts.body));
    return { json: async () => ({ ok: false, error: 'stop here' }) };
  }; };
  const send = async (P, set) => { // fill the form and press Upload; the request that starts the upload is what's checked
    set(P); P.el('#up-files').files = [{ name: 'clip.mov', type: 'video/mp4', size: 10 }];
    P.el('#up-0').querySelector = () => ({}); P.el('#up-0').classList = { add() {} };
    const before = sent.length; await P.run('runUpload()'); return sent.slice(before)[0];
  };
  // A signed-in member: credited to their account, no list to get stuck on, and someone else's clips still possible.
  const M = boot({ uploadEndpoint: EP2 }); wire(M);
  M.run("openPanel('upload',{dest:'broll'})"); let up = M.html('#modal-body');
  assert.match(up, /<p class="upload-as">Uploading as <strong>Taylor Vanbrook<\/strong><\/p>\s*<input id="up-name" type="hidden" value="Taylor Vanbrook">/);
  assert.doesNotMatch(up, /<select id="up-name"|Choose a name|Someone else/); assert.match(up, /data-upload-other>Uploading for someone else\?<\/button>/);
  let r = await send(M, P => { P.el('#up-name').value = 'Taylor Vanbrook'; P.el('#up-dest').value = 'broll'; });
  assert.equal(r.action, 'start'); assert.equal(r.key, 'acct.testaccount1.testsecretsecretsecretsecret'); // the script credits the account from the key
  M.run("openUpload({ dest: 'broll', open: true })"); up = M.html('#modal-body'); // "Uploading for someone else?"
  assert.match(up, /<p class="quiet">Name each clip Subject - What Happens, like <code>Stroller - One Hand Fold<\/code>, so it lands in the right shot category\.<\/p>/); // the open B-roll form: same tip, still optional
  assert.deepEqual([...up.matchAll(/<(?:input|select|textarea)[^>]*\bid="(up-[^"]+)"/g)].map(m => m[1]).filter(id => id !== 'up-name'), ['up-dest', 'up-files', 'up-agree']); // no new field
  assert.match(up, /Send B-roll for someone else/); assert.match(up, /<label for="up-name">Their name, as it appears in Disco<\/label>\s*<input id="up-name" type="text" autocomplete="off" maxlength="80" value="" required>/);
  r = await send(M, P => { P.el('#up-name').value = 'Lora Smith'; P.el('#up-dest').value = 'broll'; });
  assert.equal(r.action, 'broll-start'); assert.equal(r.name, 'Lora Smith'); assert.equal(M.run("storageGet(UPLOAD_NAME_KEY)"), null); // not remembered as this device's name
  assert.equal(r.onBehalf, true); assert.equal(r.key, 'acct.testaccount1.testsecretsecretsecretsecret'); // the script names the sender from the key
  // A coordinator: the live roster, so members missing from Meet the Squad (Victoria, Summer) are there, plus "Someone else".
  const C = boot({ uploadEndpoint: EP2 }, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']])); wire(C);
  C.run("openPanel('upload',{dest:'broll'})"); up = C.html('#modal-body');
  assert.match(up, /<label for="up-name">Whose clips are these\?<\/label>/); assert.match(up, /<option value="-">Someone else<\/option><\/select>/);
  assert.doesNotMatch(up, /Victoria Marlow/); // before the roster arrives: the Meet the Squad names stand in
  await C.run('loadUploadRoster()'); C.run("openPanel('upload',{dest:'broll'})"); up = C.html('#modal-body');
  assert.match(up, /<option value="">Choose a name<\/option><option>Atiba<\/option><option>Kristin Jessop<\/option><option>Summer Rowell<\/option><option>Taylor Vanbrook<\/option><option>Victoria Marlow<\/option><option value="-">Someone else<\/option>/);
  r = await send(C, P => { P.el('#up-name').value = 'Victoria Marlow'; P.el('#up-dest').value = 'broll'; }); assert.equal(r.action, 'start'); assert.equal(r.name, 'Victoria Marlow');
  r = await send(C, P => { P.el('#up-name').value = '-'; P.el('#up-other').value = '  Dana Cruz '; }); assert.equal(r.name, 'Dana Cruz'); // someone not on the roster
  assert.equal(await send(C, P => { P.el('#up-name').value = '-'; P.el('#up-other').value = ''; P.el('#up-other').focus = () => {}; }), undefined); assert.equal(C.el('#status').textContent, 'Add their name first.');
  assert.equal(await send(C, P => { P.el('#up-name').value = ''; P.el('#up-name').focus = () => {}; }), undefined); assert.equal(C.el('#status').textContent, 'Choose a name first.');
  // Signed out: no account, no list; the typed name is sent as is (the script matches it to the roster) and remembered.
  const O = boot({ uploadEndpoint: EP2 }, false, new Map()); wire(O);
  O.run("openPanel('upload',{dest:'broll'})"); up = O.html('#modal-body');
  assert.match(up, /<label for="up-name">Your name, as it appears in Disco<\/label>\s*<input id="up-name" type="text" autocomplete="name"/); assert.doesNotMatch(up, /Uploading as/);
  r = await send(O, P => { P.el('#up-name').value = 'kristin jessop'; P.el('#up-dest').value = 'broll'; });
  assert.equal(r.action, 'broll-start'); assert.equal(r.name, 'kristin jessop'); assert.equal(r.agreed, true); assert.equal(r.onBehalf, undefined); // their own clips
  // Password managers: sign-in fields say username / current-password; set-up saves the new password under the full name.
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /<input id="signin-name" class="signin-name" name="username" type="text" autocomplete="username"/);
  assert.match(html, /<input id="signin-key" name="password" type="password" autocomplete="current-password" required>/);
  const S = boot({ uploadEndpoint: EP2 }, false, new Map()); wire(S);
  ['#acct-claim', '#acct-last', '#acct-pw'].forEach(id => { S.el(id).focus = () => {}; });
  S.run("openAccountSetup('shared', 'Victoria Marlow')"); const setup = S.html('#modal-body');
  assert.ok(setup.indexOf('id="acct-username"') < setup.indexOf('id="acct-pw"')); // the name comes before the password
  assert.match(setup, /<input id="acct-username" class="pm-username" name="username" type="text" autocomplete="username" tabindex="-1" aria-hidden="true" value="Victoria Marlow">/);
  assert.match(setup, /<input id="acct-pw" name="new-password" type="password" autocomplete="new-password" minlength="8" required>/);
  assert.match(setup, /<input id="acct-pw2" name="confirm-password" type="password" autocomplete="new-password" required>/);
  S.el('#acct-claim').value = '-'; S.el('#acct-first').value = 'Summer'; S.el('#acct-last').value = 'Rowell'; S.el('#acct-last').oninput();
  assert.equal(S.el('#acct-username').value, 'Summer Rowell'); // follows what they type
  S.el('#acct-last').value = ''; S.el('#acct-last').oninput(); assert.equal(S.el('#acct-username').value, ''); // never a half name
  // Inside Disco (these tests run as ?embed=1): set-up offers the full page first, and the link goes to the real site.
  assert.ok(setup.indexOf('Set up in your browser') < setup.indexOf('id="acct-form"'));
  assert.match(setup, /<a class="button" href="https:\/\/t-vanderwolk\.github\.io\/totsquad-social-sharing\/#mentor-signin" target="_blank" rel="noopener" data-signin-browser>Set up in your browser<\/a>/);
  assert.doesNotMatch(setup + html, /Safari will|opens in Safari|opens Safari/); // no promise about which app opens it
  assert.equal(S.run("location.href = 'https://t-vanderwolk.github.io/totsquad-social-sharing/ideas.html?embed=1&panel=1#x'; standaloneSignin()"), 'https://t-vanderwolk.github.io/totsquad-social-sharing/#mentor-signin');
  assert.match(html, /<div class="signin-browser" id="signin-browser" hidden>\s*<a class="button" id="signin-browser-link" href="https:\/\/t-vanderwolk\.github\.io\/totsquad-social-sharing\/#mentor-signin" target="_blank" rel="noopener">Sign in in your browser<\/a>/);
  assert.ok(html.indexOf('id="signin-browser"') < html.indexOf('id="signin-form"')); // first, with the form in the frame below it
  console.log('PASS: Audit fixes: signed-in uploads credited to the account, live roster for coordinators, signed-out uploads, password fields, sign in from Disco');
})().catch(err => { console.error(err); process.exit(1); });

// Photo Bucket contributors (Dec 2, 2026): the same three ways as B-roll, from the same roster and account logic.
(async () => {
  const EP3 = 'https://script.google.com/macros/s/AKfyc-test_123/exec', sent = [];
  const roster = ['Kristin Jessop', 'Summer Rowell', 'Taylor Vanbrook', 'Victoria Marlow'];
  const wire = P => { P.ctx.fetch = async (url, opts) => {
    if (/action=club/.test(String(url))) return { json: async () => ({ ok: true, roster }) };
    if (opts && opts.body) sent.push(JSON.parse(opts.body));
    return { json: async () => ({ ok: false, error: 'stop here' }) };
  }; };
  const send = async (P, set) => {
    set(P); P.el('#up-cat').value = 'behind-the-scenes'; P.el('#up-caption').value = ''; P.el('#up-agree').checked = true; P.el('#up-consent').checked = true;
    P.el('#up-files').files = [{ name: 'IMG.jpg', type: 'image/jpeg', size: 10 }]; P.el('#up-0').querySelector = () => ({}); P.el('#up-0').classList = { add() {} };
    const before = sent.length; await P.run('runPhotoUpload()'); return sent.slice(before)[0];
  };
  // Signed-in member: "Uploading as", credited by the key, and "someone else" is self-reported.
  const M = boot({ uploadEndpoint: EP3 }); wire(M);
  M.run("openPanel('upload',{dest:'photos'})"); let f = M.html('#modal-body');
  assert.match(f, /<p class="upload-as">Uploading as <strong>Taylor Vanbrook<\/strong><\/p>/); assert.match(f, /Photos are credited to your account\. <button class="text-button" type="button" data-upload-other>Uploading for someone else\?<\/button>/);
  assert.doesNotMatch(f, /Who’s sharing|<select id="up-name"|<option>Taylor<\/option>/);
  assert.match(f, /id="up-cat"[\s\S]*Meet the Squad[\s\S]*Behind the Scenes/); assert.match(f, /id="up-agree"/); assert.match(f, /id="up-consent"/); // categories and permissions as before
  let r = await send(M, P => { P.el('#up-name').value = 'Taylor Vanbrook'; });
  assert.equal(r.action, 'photo-start'); assert.equal(r.key, 'acct.testaccount1.testsecretsecretsecretsecret'); assert.equal(r.onBehalf, undefined);
  M.run('openPhotoUpload({ open: true })'); f = M.html('#modal-body');
  assert.match(f, /Send photos for someone else\. They’re credited to the name you type, marked as sent by you/); assert.match(f, /Their name, as it appears in Disco/);
  r = await send(M, P => { P.el('#up-name').value = 'Dana Cruz'; }); assert.equal(r.name, 'Dana Cruz'); assert.equal(r.onBehalf, true);
  assert.equal(M.run('storageGet(UPLOAD_NAME_KEY)'), null);
  // Coordinator: the live roster (Victoria, Summer) plus "Someone else".
  const C = boot({ uploadEndpoint: EP3 }, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']])); wire(C);
  await C.run('loadUploadRoster()'); C.run("openPanel('upload',{dest:'photos'})"); f = C.html('#modal-body');
  assert.match(f, /<label for="up-name">Whose photos are these\?<\/label>/);
  assert.match(f, /<option>Summer Rowell<\/option><option>Taylor Vanbrook<\/option><option>Victoria Marlow<\/option><option value="-">Someone else<\/option>/);
  r = await send(C, P => { P.el('#up-name').value = 'Summer Rowell'; }); assert.equal(r.name, 'Summer Rowell'); assert.equal(r.onBehalf, undefined);
  r = await send(C, P => { P.el('#up-name').value = '-'; P.el('#up-other').value = 'Dana Cruz'; }); assert.equal(r.name, 'Dana Cruz');
  assert.equal(await send(C, P => { P.el('#up-name').value = '-'; P.el('#up-other').value = ' '; P.el('#up-other').focus = () => {}; }), undefined); assert.equal(C.el('#status').textContent, 'Add their name first.');
  // Signed out: typed, sent as typed (the script matches it to the roster), remembered for next time.
  const O = boot({ uploadEndpoint: EP3 }, false, new Map()); wire(O);
  O.run("openPanel('upload',{dest:'photos'})"); f = O.html('#modal-body');
  assert.match(f, /<label for="up-name">Your name, as it appears in Disco<\/label>\s*<input id="up-name" type="text" autocomplete="name"/); assert.doesNotMatch(f, /Uploading as/);
  r = await send(O, P => { P.el('#up-name').value = 'kristin jessop'; }); assert.equal(r.name, 'kristin jessop'); assert.equal(r.onBehalf, undefined);
  assert.equal(O.run('storageGet(UPLOAD_NAME_KEY)'), null); // the fake upload stopped before the photo went: not remembered yet
  console.log('PASS: Photo Bucket contributors: account name signed in, live roster for coordinators, someone else self-reported, signed out as before');
})().catch(err => { console.error(err); process.exit(1); });

// Navigation & experience, Phase 1 (Dec 5, 2026): one set of destinations for everyone, a short menu that keeps every
// account and community link, every old anchor still in place, My contributions folded into My commitments, Made by
// the Squad for members, and no empty Deadlines box.
{
  const fs = require('node:fs'), html = fs.readFileSync(root + '/index.html', 'utf8');
  const top = html.split('<nav class="section-nav" aria-label="Main">')[1].split('</ul>')[0];
  const label = aud => [...top.matchAll(new RegExp(`<li data-${aud}[^>]*><a [^>]*>([^<]+)</a></li>`, 'g'))].map(m => m[1]);
  assert.deepEqual(label('public'), ['Home', 'Opportunities', 'Ideas', 'Resources', 'Community']);
  assert.deepEqual(label('mentor'), ['Home', 'Opportunities', 'Ideas', 'Resources']);
  for (const [aud, href] of [['public', '#main'], ['public', '#casting'], ['public', '#squad-pitch'], ['public', '#guides'], ['mentor', '#dashboard'], ['mentor', '#dash-casting'], ['mentor', 'ideas.html'], ['mentor', '#toolkit']])
    assert.match(top, new RegExp(`<li data-${aud}><a href="${href.replace('.', '\\.')}"`), aud + ' ' + href);
  assert.doesNotMatch(top, />(Toolkit|Idea Bank|My ideas|B-roll|Dashboard)</); // one word per destination
  // Every anchor that links already point to is still on the page.
  for (const id of ['main', 'dashboard', 'casting', 'wanted', 'squad-pitch', 'made', 'scrapbook', 'community', 'join', 'squad', 'guides', 'toolkit', 'week', 'questions', 'participate', 'production'])
    assert.ok(html.includes(`id="${id}"`), id); // dash-projects, dash-casting and dash-ideas are drawn by club.js (checked below)
  // The menu: the same destinations, and every account link it had (profile, coordinator tools, sign out, This week).
  const menu = html.split('id="nav-menu"')[1].split('</nav>')[0];
  for (const x of ['data-action="profile"', 'data-action="coordinator" data-coordinator', 'data-signout', 'href="#week"', 'href="#dash-projects"', 'href="#mentor-signin"', 'data-action="apply"']) assert.ok(menu.includes(x), x);
  const M = boot(); M.run(fs.readFileSync(root + '/club.js', 'utf8'));
  M.run(`club = { ok:true, settings:{ creatorCircleUrl:'https://tot-squad-hub.disco.co/p/creator-circle' } }; renderMenu()`);
  const comm = M.html('#menu-tools');
  assert.match(comm, /href="https:\/\/tot-squad-hub\.disco\.co\/p\/creator-circle" target="_top">[\s\S]*Creator Circle/); assert.match(comm, /Squad group chat/); assert.match(comm, /data-action="guidelines"/);
  assert.equal((comm.match(/<a |<button /g) || []).length, 3); // three community links, not the 12 Resources tiles
  // Dashboard: My active projects, then Opportunities; posts and stories you log sit under My commitments as Recently logged.
  M.run(`storageSet(UPLOAD_NAME_KEY, 'Ana B'); liveIdeas = []; club = { ok:true, settings:{ requiredPosts:1, requiredStories:1 }, roster:['Ana B'], member:{ name:'Ana B', status:'Active' },
    submissions:[{ id:'s1', submitted:'2026-11-24T10:00:00Z', date:'2026-11-24', kind:'post', url:'https://www.instagram.com/reel/x/', status:'Counted' }],
    participation:{ standing:'Good', weeksMet:2, weeksFinished:3, monthsMet:1, monthsFinished:1, thisWeek:{ stories:0 }, thisMonth:{ posts:1 } } }; renderDashboard()`);
  const d = M.html('#club-dash');
  // Dec 8, 2026: four groups in reading order (the order they stack on a phone and in the Hub): My work (with #dash-projects
  // and #dash-ideas), Create with the Squad (the brief, then #dash-casting), My participation, Community and resources.
  const at = x => d.indexOf(x);
  assert.ok(at('id="g-work"') < at('id="dash-projects"') && at('id="dash-projects"') < at('id="dash-ideas"') && at('id="dash-ideas"') < at('id="g-create"') && at('id="g-create"') < at('brief-card') && at('brief-card') < at('id="dash-casting"') && at('id="dash-casting"') < at('id="g-part"') && at('id="g-part"') < at('club-commit') && at('club-commit') < at('id="g-comm"') && at('id="g-comm"') < at('club-links'));
  for (const g of ['My work', 'Create with the Squad', 'My participation', 'Community and resources']) assert.match(d, new RegExp(`<h3 id="g-[a-z]+">${g}</h3>`), g);
  // Logging is one tap from the top: the quick actions open the existing Log dialog, before any card.
  assert.ok(at('data-action="club-submit" data-kind="post">Log a post or story') > 0 && at('data-action="club-submit" data-kind="post">Log a post or story') < at('id="g-work"'));
  assert.equal((d.match(/id="dash-(projects|ideas|casting)"/g) || []).length, 3); // each anchor once
  assert.doesNotMatch(d, /My contributions|club-contrib/);
  const commit = d.split('club-commit')[1].split('</article>')[0];
  assert.match(commit, /<h4>Recently logged<\/h4><ul class="club-subs">[\s\S]*Feed post[\s\S]*Counted/); assert.match(commit, /Feed posts: 1 of 1 month · stories: 2 of 3 weeks since you joined\./);
  assert.match(commit, /data-action="club-submit" data-kind="post"/); assert.match(commit, /data-action="club-request" data-type="pause"/); assert.match(commit, /data-action="guidelines"/); // logging, pauses and the guidelines stay
  assert.match(d, /<p class="club-kicker">Opportunities/); assert.match(d, /<strong>Resources<\/strong>/); assert.doesNotMatch(d, /Creator resources/);
  // Deadlines: no empty box; it comes back as soon as there is a date.
  const N = boot({ upcomingDeadlines: [] }); N.run('renderDeadlines()'); assert.equal(N.el('#deadlines-box').hidden, true); assert.equal(N.html('#deadlines'), '');
  const Y = boot({ upcomingDeadlines: [{ id: 'd1', title: 'Gift guide Reel', date: '2099-02-01', url: '' }] }); Y.run('renderDeadlines()'); assert.equal(Y.el('#deadlines-box').hidden, false); assert.match(Y.html('#deadlines'), /Gift guide Reel/);
  // Wanted shots on the homepage; in the B-roll library they live in the toolkit's Shots we want (Dec 2026, Taylor's brief).
  assert.match(html, /<h2 id="wanted-title">Wanted shots<\/h2>/); assert.match(fs.readFileSync(root + '/b-roll.html', 'utf8'), /id="most-wanted" data-action="broll-shots"><span class="tool-icon" aria-hidden="true" data-tool-icon="film"><\/span><span class="tool-text"><strong>Shots we want<\/strong>/);
}
console.log('PASS: navigation and experience, Phase 1: one set of destinations, short menu, anchors kept, Recently logged, Made by the Squad for members, no empty deadlines');

// Private projects (Dec 5, 2026), page side. The server is the gate; these check the page puts private work only where
// it belongs, says what each action does, never keeps private text on the device, and drops it all on sign-out.
(async () => {
  const store = new Map([['totsquad-mentor-key', 'acct.testaccount1.testsecretsecretsecretsecret'], ['totsquad-account-name', 'Kristin Smith'], ['totsquad-account-claim', 'Kristin']]);
  const P = boot(null, false, store);
  P.run(require('node:fs').readFileSync(root + '/club.js', 'utf8'));
  P.ctx.document.getElementById = id => P.el('#' + id);
  P.run(`invitable = [{ id: 'a2', name: 'Ana Lopez' }, { id: 'a3', name: 'Dee Park' }, { id: 'a4', name: 'Lora Park' }]; privateOpen = true;`);
  const shared = { id: 'sh-1', title: 'Fold Race', series: 'reels', stage: 'idea', summary: 'Who folds fastest?', credit: ['Lora'], date: '2026-12-01' };
  const own = { id: 'pv-1', title: 'Secret Swap', series: 'reels', stage: 'idea', summary: 'Our pitch', credit: ['Kristin Smith'], visibility: 'private', role: 'owner',
    basedOn: 'sh-1', origin: { id: 'sh-1', title: 'Fold Race', credit: ['Lora'] }, team: { owner: { id: 'a1', name: 'Kristin Smith' }, members: [{ id: 'a2', name: 'Ana Lopez', joined: '' }], invites: [{ id: 'inv-9', to: { id: 'a3', name: 'Dee Park' }, by: { id: 'a1', name: 'Kristin Smith' }, sent: '2026-12-04T10:00:00Z' }] } };
  const joined = { id: 'pv-2', title: 'Team Car Seat', series: 'reels', stage: 'filming', summary: 'x', credit: ['Ana Lopez'], visibility: 'private', role: 'collaborator', team: { owner: { id: 'a2', name: 'Ana Lopez' }, members: [{ id: 'a1', name: 'Kristin Smith' }], invites: [] } };
  P.run(`liveIdeas = ${JSON.stringify([shared, own, joined])}; teamInvites = [{ id:'inv-1', ideaId:'pv-7', title:'Stroller <Secrets>', series:'reels', stage:'idea', pitch:'A pitch', from:'Lora Park', owner:'Lora Park', note:'Film it with me?', sent:'2026-12-05T09:00:00Z', basedOn:'' }]; renderIdeas();`);
  // 1. Never in the shared Idea Bank, its counts or the production board.
  assert.match(P.html('#idea-grid'), /Fold Race/); assert.doesNotMatch(P.html('#idea-grid'), /Secret Swap|Team Car Seat/);
  assert.match(P.el('#idea-summary').textContent, /^1 ideas? /);
  assert.doesNotMatch(JSON.stringify(P.run('productionItems()')), /Team Car Seat/);
  // 2. A shared idea someone else suggested: "Work on this privately", clearly a new linked project; your existing one is linked.
  P.run("openPanel('idea',{id:'sh-1'})"); let h = P.html('#modal-body');
  assert.match(h, /data-action="idea-private" data-base="sh-1">Work on this privately</); assert.match(h, /This creates a new project; this idea, its credit and its discussion stay/);
  assert.match(h, /Your private project: <button[^>]*data-id="pv-1">Secret Swap/);
  // An owner or lead of a shared idea sees "Invite collaborators" instead.
  P.run(`liveIdeas[0].lead = 'Kristin Smith'; openPanel('idea',{id:'sh-1'})`); assert.match(P.html('#modal-body'), /data-invite="1">Invite collaborators</); P.run(`liveIdeas[0].lead = ''`);
  // 3. The project view: Private, the team, a team discussion; no lead button, no casting call, no production thread set-up.
  P.run("openPanel('idea',{id:'pv-1'})"); h = P.html('#modal-body');
  assert.match(h, /chip private">Private</); assert.match(h, /<p class="private-note">Private collaboration: This project is visible only to you, your accepted collaborators and authorized Creators Club coordinators\.<\/p>/); assert.match(h, /Builds on <button[^>]*data-id="sh-1">“Fold Race”<\/button> from the Idea Bank, an idea by Lora/);
  assert.match(h, /Ana Lopez<\/strong>[^]*Collaborator[^]*data-team-op="remove"/); assert.match(h, /Dee Park[^]*Invited Dec 4, waiting[^]*data-team-op="withdraw"/);
  assert.match(h, /data-action="team-invite" data-id="pv-1"/); assert.match(h, /Team discussion/); assert.match(h, />Edit project</);
  assert.doesNotMatch(h, /data-idea-lead|data-action="call-new"|Set up the production thread|Leave project/);
  P.run("openPanel('idea',{id:'pv-2'})"); h = P.html('#modal-body'); // a collaborator: Leave, nothing to manage, no pending invites
  assert.match(h, /data-team-op="leave"/); assert.doesNotMatch(h, /Edit project|Delete project|data-action="team-invite"|data-team-op="remove"|Invited/);
  assert.match(h, /You collaborate/);
  // 4. Add an idea: three clear choices, shared by default; no lead for private work.
  P.run("openPanel('idea-new',{})"); h = P.html('#modal-body');
  assert.match(h, /value="shared" checked><span><strong>Share with the Idea Bank/); assert.match(h, /value="private"><span><strong>Keep it private</); assert.match(h, /value="invite"><span><strong>Keep it private and invite people/);
  assert.match(h, /Nothing is sent until you press Send invitations/); assert.match(h, />Add idea</);
  // 5. Starting private work: one request ID however many times you press Save; no lead, credit or team from the page; nothing on the device.
  const sent = []; P.ctx.__sent = sent;
  P.run(`uploadRequest = async req => { globalThis.__sent.push(JSON.parse(JSON.stringify(req))); return { ok: false, error: 'Offline' }; };`);
  P.run("openPanel('idea-private',{base:'sh-1'})"); h = P.html('#modal-body');
  assert.match(h, /This starts a new private project<\/strong> linked to “Fold Race”. The Idea Bank idea stays exactly as it is, still credited to Lora/); assert.match(h, />Start private project</);
  assert.doesNotMatch(h, /name="ie-vis"/);
  for (const [k, v] of Object.entries({ 'ie-title': 'My fold take', 'ie-series': 'reels', 'ie-lead': 'Lora', 'ie-summary': 'private words', 'ie-concept': '', 'ie-how': '', 'ie-guidance': '', 'ie-notes': '', 'ie-questions': '' })) Object.assign(P.el('#' + k), { value: v });
  Object.assign(P.el('#ie-save'), { disabled: false, textContent: 'Start private project' });
  await P.el('#idea-edit-form').onsubmit({ preventDefault() {} }); await P.el('#idea-edit-form').onsubmit({ preventDefault() {} });
  assert.equal(sent.length, 2); assert.equal(sent[0].idea.visibility, 'private'); assert.equal(sent[0].idea.basedOn, 'sh-1');
  assert.ok(sent[0].idea.requestId); assert.equal(sent[0].idea.requestId, sent[1].idea.requestId);
  for (const k of ['lead', 'credit', 'team']) assert.equal(sent[0].idea[k], undefined, k);
  P.run(`stash()`); assert.ok(store.size >= 3); assert.doesNotMatch(JSON.stringify([...store.values()]), /private words|My fold take/); // never on the device
  // 6. The invitation card and review: just what you need to decide, escaped; Accept and Decline right there.
  P.run(`storageSet(UPLOAD_NAME_KEY, 'Kristin Smith'); club = { ok:true, settings:{}, roster:['Kristin Smith'], member:{ name:'Kristin Smith', status:'Active' }, submissions:[], participation:{} }; renderDashboard();`);
  const d = P.html('#club-dash');
  assert.ok(d.indexOf('Collaboration invitations') > 0 && d.indexOf('Collaboration invitations') < d.indexOf('id="dash-projects"')); // above My work's card (My active projects until Dec 8, 2026)
  assert.match(d, /Stroller &lt;Secrets&gt;/); assert.doesNotMatch(d, /<Secrets>/); assert.match(d, /From Lora Park · Dec 5/);
  assert.match(d, /data-action="team-review" data-invite="inv-1"/); assert.match(d, /data-invite-answer="accept"/); assert.match(d, /data-invite-answer="decline"/);
  // My active projects: private work with its role and the Private label; the next step is about developing it together.
  assert.match(d, /Secret Swap<\/strong><span class="proj-tags"><span class="chip private">Private<\/span>/); assert.match(d, /You lead/); assert.match(d, /Team Car Seat[^]*You collaborate/);
  assert.match(d, /Develop the concept together in the team discussion/);
  // The invite picker lists members with accounts by account ID, minus the team and anyone already invited.
  P.run("openPanel('team-invite',{id:'pv-1'})"); h = P.html('#modal-body');
  assert.match(h, /value="a4" data-name="Lora Park"> Lora Park/); assert.doesNotMatch(h, /value="a2"|value="a3"|Kristin/);
  P.run("openPanel('team-review',{invite:'inv-1'})"); h = P.html('#modal-body');
  assert.match(h, /Lora Park<\/strong> invited you to collaborate on a private project/); assert.match(h, /Film it with me\?/); assert.doesNotMatch(h, /disc-area|Team discussion/);
  P.run(`teamInvites = []; renderDashboard();`); assert.doesNotMatch(P.html('#club-dash'), /Collaboration invitations/); // only when one is waiting
  // 7. My ideas: private projects by stage, labelled.
  P.run("openPanel('my-ideas',{})"); h = P.html('#modal-body'); assert.match(h, /Secret Swap<\/strong><span>Private · You lead/); assert.match(h, /Team Car Seat<\/strong><span>Private · You collaborate/);
  // Capacity: shown to the owner, counting the owner and waiting invitations (20 in all).
  assert.match(P.run("placesLine(findIdea('pv-1'))"), /^17 of 20 places left, counting you and anyone with an invitation waiting/);
  // 9. With the server's switch off: no way to start private work or invite, but existing projects still open, with Leave.
  P.run(`privateOpen = false`);
  P.run("openPanel('idea-new',{})"); assert.doesNotMatch(P.html('#modal-body'), /name="ie-vis"/);
  P.run("openPanel('idea',{id:'sh-1'})"); assert.doesNotMatch(P.html('#modal-body'), /idea-private|Work on this privately/);
  P.run("openPanel('idea',{id:'pv-1'})"); assert.doesNotMatch(P.html('#modal-body'), /data-action="team-invite"/); assert.match(P.html('#modal-body'), /visible only to you, your accepted collaborators and authorized Creators Club coordinators/);
  P.run("openPanel('idea',{id:'pv-2'})"); assert.match(P.html('#modal-body'), /data-team-op="leave"/);
  P.run(`privateOpen = true`);
  // The page asks for private records explicitly; older pages never do, so they never receive them.
  assert.match(require('node:fs').readFileSync(root + '/script.js', 'utf8'), /\?action=ideas&private=1&key=/);
  // 10. Signing in as someone else clears what the last account loaded before anything new arrives.
  P.ctx.fetch = () => new Promise(() => {}); P.ctx.document.documentElement = { classList: { remove() {}, add() {}, toggle() {} } };
  try { P.run("finishSignin({ key: 'acct.other.secretsecretsecretsecretsecr', name: 'Lora Park' })"); } catch (e) { /* the rest of sign-in needs a fuller page */ }
  assert.equal(P.run('liveIdeas'), null); assert.equal(P.run('teamInvites.length'), 0); assert.equal(P.run('invitable.length'), 0);
  P.run(`liveIdeas = ${JSON.stringify([shared, own, joined])}; teamInvites = [{ id:'inv-1' }];`);
  // 8. Sign-out drops everything loaded for the account at once.
  P.run(`storageSet('totsquad-claims', '[{"claimed":"Aly","name":"Aly Example"}]')`); P.run(`storageSet(BROLL_SAVED, '{"view":"member","d":{"folders":[{"name":"Aly Example"}]}}')`);
  P.ctx.location.href = ''; P.ctx.document.documentElement = { classList: { remove() {} } }; P.run("signOut()");
  assert.equal(P.run("storageGet('totsquad-claims')"), null); // Dec 8, 2026: the full-name claim list leaves the device too
  assert.equal(P.run('storageGet(BROLL_SAVED)'), null); // Dec 15, 2026: so does the signed-in B-roll list (full names, Drive links)
  assert.equal(P.run('liveIdeas'), null); assert.equal(P.run('teamInvites.length'), 0); assert.equal(P.run('Object.keys(ideaDrafts).length'), 0);
  console.log('PASS: private projects (page): kept out of the Idea Bank, clear choices, one request per project, invitations, roles, sign-out');
})().catch(e => { console.error(e); process.exit(1); });

// Choosing and sending files (Dec 5, 2026): drag and drop or Browse, a list to add to, remove from and clear, each file
// checked on its own, one Submit, files sent one at a time, a failed file retried alone and never a duplicate.
(async () => {
  const U = boot({ uploadEndpoint: 'https://script.google.com/macros/s/AKfyc-test_456/exec' });
  U.ctx.document.getElementById = id => U.el('#' + id); U.ctx.setTimeout = () => {};
  U.run(`liveCalls = ${JSON.stringify([
    { id:'call-h', title:'Headshots', audience:'network', media:'photo', description:'Headshots.', instructions:'Headshots.', steps:[], questions:['Coffee order?'], deadline:'', lead:'Kristin Jessop', open:true, status:'open', review:'', mine:false, responses:0 },
    { id:'call-m', title:'Say Hi', audience:'network', media:'both', description:'A hello.', instructions:'A photo or a 5-second hello.', steps:[], questions:[], deadline:'', lead:'Taylor Vanbrook', open:true, status:'open', review:'', mine:true, responses:0 }])}; castVideos = { ok:true, calls:[] }; castVideosState = 'done'; renderCasting();`);
  const f = (name, type, size = 3e6, lastModified = 1) => ({ name, type, size, lastModified });
  // The drop area wraps the real file input (so mobile, keyboard and screen readers keep the browser's picker).
  U.run("openUpload({ dest: 'broll' })"); let h = U.html('#modal-body');
  assert.match(h, /<div class="drop" id="up-drop"><label for="up-files">Videos or photos<\/label>\s*<input id="up-files" type="file" accept="video\/\*,image\/\*" multiple required>/);
  assert.match(h, /Drag and drop your files here, or browse your device\.[\s\S]*You can add more files before submitting\.[\s\S]*Choose one or more files from your device\. You can add more before submitting\.[\s\S]*>Browse files</);
  assert.doesNotMatch(h, /at once/);
  U.run("openCast('round-up-pointing', 3)"); assert.match(U.html('#modal-body'), /<div class="drop" id="cs-drop"><label for="cs-file">Your clips<\/label>\s*<input id="cs-file" type="file" accept="video\/\*" multiple required>/);
  assert.match(U.html('#modal-body'), /Drag and drop your videos here, or browse your device\./); assert.doesNotMatch(U.html('#modal-body'), /at once/);
  // Selecting: add, add more, the same file twice counts once, a wrong file is listed with why and never sent.
  U.run("openCast('call-h', 3)"); // a photo call
  const pick = files => { U.el('#cs-file').files = files; U.el('#cs-file').onchange(); };
  pick([f('a.jpg', 'image/jpeg'), f('b.png', 'image/png')]); pick([f('c.HEIC', ''), f('a.jpg', 'image/jpeg'), f('clip.mov', 'video/quicktime'), f('huge.jpg', 'image/jpeg', 30 * 1024 ** 2)]);
  let L = U.html('#cast-list');
  assert.match(L, /3 files selected · 9 MB/); assert.equal((L.match(/class="pick ready"/g) || []).length, 3); assert.equal((L.match(/class="pick invalid"/g) || []).length, 2);
  assert.match(L, /clip\.mov[\s\S]*Can’t send: clip\.mov can’t be sent\. This call takes photos/); assert.match(L, /huge\.jpg[\s\S]*Can’t send: huge\.jpg is too big\. Photos can be up to 25 MB each\./);
  assert.match(L, /aria-label="Remove b\.png">×<\/button>/); assert.match(L, /data-pick-clear=/);
  assert.equal(U.el('#cs-go').textContent, 'Submit 3 photos');
  // Remove one, then labels follow what's left; Clear empties the list and the button goes back.
  const key = "'cast:call-h'";
  U.run(`pickOf(${key}).items.splice(pickOf(${key}).items.findIndex(x => x.file.name === 'b.png'), 1); renderPicks(${key})`);
  assert.equal(U.el('#cs-go').textContent, 'Submit 2 photos'); assert.doesNotMatch(U.html('#cast-list'), /b\.png/);
  U.run(`pickOf(${key}).items = []; renderPicks(${key})`); assert.equal(U.html('#cast-list'), ''); assert.equal(U.el('#cs-go').textContent, 'Send my photos & answers');
  // Labels: Submit video, Submit 3 videos, Submit 5 photos, Submit 4 files.
  const items = list => JSON.stringify(list.map(([n, t]) => ({ file: { name: n, type: t, size: 1 }, state: 'ready' })));
  assert.equal(U.run(`pickLabel(${items([['a.mp4', 'video/mp4']])})`), 'Submit video');
  assert.equal(U.run(`pickLabel(${items([['a.mp4', 'video/mp4'], ['b.mov', 'video/quicktime'], ['c.mp4', 'video/mp4']])})`), 'Submit 3 videos');
  assert.equal(U.run(`pickLabel(${items([1, 2, 3, 4, 5].map(i => [i + '.jpg', 'image/jpeg']))})`), 'Submit 5 photos');
  assert.equal(U.run(`pickLabel(${items([['a.mp4', 'video/mp4'], ['b.jpg', 'image/jpeg'], ['c.jpg', 'image/jpeg'], ['d.mp4', 'video/mp4']])})`), 'Submit 4 files');
  // Sending a mix to a "Photos or videos" call: one at a time, each with its own type; one stops mid-way.
  const log = []; U.ctx.__log = log;
  U.run(`uploadRequest = async r => { if (r.action === 'upload-done') { __log.push(['done', r.fileId]); return { ok: true }; } __log.push(['start', r.action, r.fileName, r.type, r.project, r.name]); return { ok: true, uploadUrl: 'https://upload.example/' + r.fileName }; };
    putFile = async (url, file, onP, type, from = 0) => { __log.push(['put', file.name, type, from]); onP(0.5); if (file.name === 'two.mp4' && !globalThis.__retry) throw new Error('network'); return 'id-' + file.name; };
    uploadStatus = async url => { __log.push(['status', url]); return globalThis.__status || { fresh: true }; };`);
  U.run("castProject = ''; openCast('call-m', 2)"); Object.assign(U.el('#cs-name'), { value: 'Pat Lee' }); Object.assign(U.el('#cs-contact'), { value: '' }); U.el('#cs-agree').checked = true;
  U.el('#cs-file').files = [f('one.jpg', 'image/jpeg'), f('two.mp4', 'video/mp4', 5e7), f('three.HEIC', '')]; U.el('#cs-file').onchange();
  assert.equal(U.el('#cs-go').textContent, 'Submit 3 files');
  await U.run("sendCast(projectById('call-m'))");
  assert.deepEqual(log.filter(x => x[0] === 'start').map(x => [x[2], x[3], x[4], x[5]]), [['one.jpg', 'image/jpeg', 'Say Hi', 'Pat Lee'], ['two.mp4', 'video/mp4', 'Say Hi', 'Pat Lee'], ['three.HEIC', 'image/heic', 'Say Hi', 'Pat Lee']]);
  L = U.html('#cast-list');
  assert.match(L, /one\.jpg[\s\S]*Uploaded/); assert.match(L, /two\.mp4[\s\S]*Failed: Upload stopped\. Check your connection, then retry\.[\s\S]*data-pick-retry/); assert.doesNotMatch(L, /data-pick-fresh/); assert.match(L, /three\.HEIC[\s\S]*Uploaded/);
  assert.doesNotMatch(L, /aria-label="Remove one\.jpg"/); // a sent file can't be removed
  assert.match(U.el('#status').textContent, /^2 of 3 sent\. 1 file didn’t send: use Retry next to it, or the button below\. Files already sent won’t be sent again\./);
  assert.equal(U.el('#cs-go').textContent, 'Retry the failed video'); assert.equal(U.el('#cs-go').disabled, false);
  // Retry: only the failed file; Drive is asked about its old session first. Part-sent → it continues from there.
  log.length = 0; U.ctx.__retry = true; U.ctx.__status = { offset: 2e7 };
  await U.run("sendCast(projectById('call-m'))");
  assert.deepEqual(JSON.parse(JSON.stringify(log)), [['status', 'https://upload.example/two.mp4'], ['put', 'two.mp4', 'video/mp4', 2e7], ['done', 'id-two.mp4']]); // no new start, no other file again
  assert.match(U.html('#modal-body'), /<h3>Your submission is in!<\/h3><p>Thanks, Pat\. We have 3 files for Say Hi/);
  // A retry whose earlier upload had actually finished in Drive: counted, never sent twice.
  log.length = 0; U.ctx.__retry = false; U.ctx.__status = { done: true, id: 'already' };
  U.run("castProject = ''; openCast('call-m', 2)"); Object.assign(U.el('#cs-name'), { value: 'Pat Lee' }); U.el('#cs-agree').checked = true;
  U.el('#cs-file').files = [f('two.mp4', 'video/mp4', 5e7, 2)]; U.el('#cs-file').onchange();
  await U.run("sendCast(projectById('call-m'))"); assert.match(U.html('#cast-list'), /Failed/);
  log.length = 0; await U.run("sendCast(projectById('call-m'))");
  assert.deepEqual(JSON.parse(JSON.stringify(log)), [['status', 'https://upload.example/two.mp4'], ['done', 'already']]); assert.match(U.html('#modal-body'), /Your submission is in!/);
  // Can't reach Drive at all on retry: it stays Failed and nothing new starts.
  log.length = 0; U.ctx.__status = { offline: true };
  U.run("castProject = ''; openCast('call-m', 2)"); Object.assign(U.el('#cs-name'), { value: 'Pat Lee' }); U.el('#cs-agree').checked = true;
  U.el('#cs-file').files = [f('two.mp4', 'video/mp4', 5e7, 3)]; U.el('#cs-file').onchange();
  await U.run("sendCast(projectById('call-m'))"); log.length = 0; await U.run("sendCast(projectById('call-m'))");
  assert.deepEqual(JSON.parse(JSON.stringify(log)), [['status', 'https://upload.example/two.mp4']]); assert.match(U.html('#cast-list'), /Failed: Couldn’t reach Drive to check this upload\. Check your connection, then retry\./); assert.doesNotMatch(U.html('#cast-list'), /data-pick-fresh/);
  // An answer from Drive that doesn't say whether it finished: nothing new starts on its own; Send again is the person's choice.
  U.ctx.__status = { unknown: true }; log.length = 0; await U.run("sendCast(projectById('call-m'))");
  assert.deepEqual(JSON.parse(JSON.stringify(log)), [['status', 'https://upload.example/two.mp4']]);
  L = U.html('#cast-list'); assert.match(L, /Couldn’t confirm whether this upload finished, so it wasn’t sent again\. It may already be in Drive\. Retry checks again; Send again uploads it as a new file\./); assert.match(L, /data-pick-fresh="cast:call-m" data-i="0">Send again</);
  log.length = 0; await U.run("sendCast(projectById('call-m'))"); assert.deepEqual(JSON.parse(JSON.stringify(log)), [['status', 'https://upload.example/two.mp4']]); // Retry asks again, still no new upload
  U.ctx.__retry = true; log.length = 0; U.run("pickOf('cast:call-m').items[0].fresh = true"); await U.run("sendCast(projectById('call-m'), 0)"); // the person chose Send again
  assert.deepEqual(JSON.parse(JSON.stringify(log)).filter(x => x[0] !== 'done').map(x => x.slice(0, 3)), [['start', 'cast-start', 'two.mp4'], ['put', 'two.mp4', 'video/mp4']]); assert.match(U.html('#modal-body'), /Your submission is in!/);
  // A session Drive says is gone (expired): a new upload, which can't duplicate anything that session made.
  U.ctx.__retry = false; U.ctx.__status = { expired: true }; U.run("castProject = ''; openCast('call-m', 2)"); Object.assign(U.el('#cs-name'), { value: 'Pat Lee' }); U.el('#cs-agree').checked = true;
  U.el('#cs-file').files = [f('two.mp4', 'video/mp4', 5e7, 4)]; U.el('#cs-file').onchange(); await U.run("sendCast(projectById('call-m'))");
  U.ctx.__retry = true; log.length = 0; await U.run("sendCast(projectById('call-m'))");
  assert.deepEqual(JSON.parse(JSON.stringify(log)).filter(x => x[0] !== 'done').map(x => x.slice(0, 3)), [['status', 'https://upload.example/two.mp4'], ['start', 'cast-start', 'two.mp4'], ['put', 'two.mp4', 'video/mp4']]);
  U.ctx.__retry = false;
  // While sending: the button is off and a second press sends nothing.
  U.run("castProject = ''; openCast('call-m', 2)"); Object.assign(U.el('#cs-name'), { value: 'Pat Lee' }); U.el('#cs-agree').checked = true;
  U.run(`pickOf('cast:call-m').items = []; renderPicks('cast:call-m')`);
  let release; U.run("putFile = (url, file, onP) => new Promise(r => { globalThis.__release = () => r('id'); })");
  U.el('#cs-file').files = [f('slow.mp4', 'video/mp4')]; U.el('#cs-file').onchange(); log.length = 0;
  const first = U.run("sendCast(projectById('call-m'))"); await new Promise(r => setImmediate(r));
  assert.equal(U.el('#cs-go').disabled, true); assert.equal(U.el('#cs-go').textContent, 'Uploading…'); assert.match(U.el('#status').textContent, /^Keep this page open until your uploads are complete\.$/);
  await U.run("sendCast(projectById('call-m'))"); assert.equal(log.filter(x => x[0] === 'start').length, 1);
  U.ctx.__release(); await first; assert.match(U.html('#modal-body'), /Your submission is in!/);
  // B-roll: the same picker; the start request keeps its attribution and destination; a new destination starts fresh.
  log.length = 0; U.run("putFile = async (url, file) => { __log.push(['put', file.name]); return 'id'; }");
  U.run("openUpload({ dest: 'broll' })");
  // Dec 2026: an optional naming hint matching the toolkit's tip; no new field, nothing more to fill in.
  assert.match(U.html('#modal-body'), /<p class="quiet">Vertical \(9:16\) is best\. Up to 2 GB per file\. For B-roll, name each clip Subject - What Happens, like <code>Stroller - One Hand Fold<\/code>\.<\/p>/);
  assert.deepEqual([...U.html('#modal-body').matchAll(/<(?:input|select|textarea)[^>]*\bid="([^"]+)"/g)].map(m => m[1]).filter(id => id.startsWith('up-')), ['up-name', 'up-dest', 'up-files']);
  U.el('#up-name').value = 'Taylor Vanbrook'; U.el('#up-dest').value = 'broll'; U.el('#up-agree').checked = true;
  U.el('#up-files').files = [f('a.mov', 'video/quicktime'), f('b.jpg', 'image/jpeg')]; U.el('#up-files').onchange();
  assert.equal(U.el('#up-go').textContent, 'Submit 2 files');
  await U.run('runUpload()');
  assert.deepEqual(log.filter(x => x[0] === 'start').map(x => [x[1], x[2]]), [['start', 'a.mov'], ['start', 'b.jpg']]);
  assert.match(U.el('#status').innerHTML, /All set! Your files are in the Squad’s Drive\. A coordinator will check them, and they show in the library once they’re added\. Approval doesn’t guarantee a Reel\./); // Dec 7: sent, not yet approved assert.equal(U.html('#upload-list'), '');
  // The Photo Bucket keeps its own picker, unchanged.
  U.run('openPhotoUpload({})'); assert.doesNotMatch(U.html('#modal-body'), /class="drop"/); assert.match(U.html('#modal-body'), /<input id="up-files" type="file" accept="image\/jpeg,image\/png,image\/heic,image\/heif,image\/webp" multiple required>/);
  console.log('PASS: choosing and sending files: drop area, add/remove/clear, per-file checks, labels, one at a time, retry only what failed, no duplicates, no double submit');
})().catch(e => { console.error(e); process.exit(1); });

// Specialist landing page (Dec 7, 2026): the signed-out page in its approved order, the pitch form in its own dialog
// (one form, the old #squad-pitch links and address still open it), Add a memory through the existing photo form, and
// Meet the Squad credits that follow the public credit standard (first name and last initial, signed out).
(async () => {
  const html = fs.readFileSync(root + '/index.html', 'utf8');
  // The exact order of the public sections; members' sections keep their places between them.
  const pub = [...html.split('</main>')[0].matchAll(/<section class="([^"]*)"(?: id="([^"]+)")?[^>]*data-public>/g)].map(m => m[2] || m[1]);
  assert.deepEqual(pub, ['hero', 'participate', 'scrapbook', 'casting', 'wanted', 'community', 'squad', 'guides', 'questions']);
  const all = id => html.indexOf(`id="${id}"`);
  assert.ok(all('wanted') < all('made') && all('made') < all('community')); // Made by the Squad (shown to everyone) between them
  assert.ok(all('participate') < all('dashboard') && all('dashboard') < all('casting')); // members still start at their dashboard
  // Every way to the pitch form is a #squad-pitch link: the top bar, the menu and the Share an idea card.
  assert.equal((html.match(/<li data-public><a href="#squad-pitch">Ideas<\/a><\/li>/g) || []).length, 1);
  assert.match(html, /<a data-public href="#squad-pitch"><span aria-hidden="true">💡<\/span>Ideas<\/a>/);
  assert.match(html.split('id="participate"')[1].split('</section>')[0], /<h3>Share an idea<\/h3>[\s\S]*?<a class="text-button" href="#squad-pitch">Pitch an idea<\/a>/);
  // The Scrapbook keeps both buttons and adds one quiet link to the existing photo form (no new uploader).
  const scrap = html.slice(html.indexOf('<section class="section scrapbook"'), html.indexOf('</section>', all('scrapbook')));
  assert.match(scrap, />Explore the Photo Bucket<\/a><a class="button secondary"[^>]*>Meet the Squad<\/a><\/div>\s*<p class="scrapbook-add">Have a Squad moment to share\? <button class="text-button" type="button" data-action="upload" data-dest="photos" data-scrapbook-add>Add a memory<\/button><\/p>/);
  assert.doesNotMatch(scrap, /type="file"/);
  // Questions: membership isn't needed to take part, and what happens after B-roll or photos.
  const faq = html.split('id="questions"')[1].split('</section>')[0];
  assert.deepEqual([...faq.matchAll(/<summary>([^<]+)<\/summary>/g)].map(m => m[1]), ['Do I need to join the Creators Club to take part?', 'Where does everything happen?', 'What happens after I answer a casting call?', 'What happens after I send B-roll or photos?', 'How do I join the Creators Club?']);

  // The pitch dialog, signed out. A small stand-in for the page: the dialog, its fields, links and the address bar.
  const P = boot({ uploadEndpoint: 'https://script.google.com/macros/s/AKfyc-test_789/exec' }, false, new Map());
  const docClicks = [], winEvents = {}, focused = [];
  const node = (props = {}) => ({ isConnected: true, offsetParent: {}, focus() { focused.push(this); }, closest() { return null; }, ...props });
  const dialogEvents = {}, closeBtn = node();
  const dlg = { open: false, hidden: false, style: { removeProperty() {} }, offsetHeight: 400,
    showModal() { this.open = true; }, close() { if (!this.open) return; this.open = false; (dialogEvents.close || []).forEach(f => f()); },
    querySelector: sel => sel === '[data-pitch-close]' ? closeBtn : null, querySelectorAll: () => [], addEventListener(t, f) { (dialogEvents[t] = dialogEvents[t] || []).push(f); }, getBoundingClientRect: () => ({}) };
  const nameInput = node(), loc = P.ctx.location; loc.hash = ''; loc.href = 'https://example.test/totsquad/index.html';
  const history = []; P.ctx.history = { replaceState(s, t, url) { history.push(url); loc.hash = ''; loc.href = url; } };
  P.ctx.setTimeout = f => f(); P.ctx.addEventListener = (t, f) => { (winEvents[t] = winEvents[t] || []).push(f); };
  P.ctx.document.addEventListener = (t, f) => { if (t === 'click') docClicks.push(f); };
  P.ctx.document.getElementById = id => id === 'squad-pitch' ? dlg : id === 'sp-name' ? nameInput : P.el('#' + id);
  P.run('setupPitchDialog()');
  const click = target => { let prevented = false; const e = { target, button: 0, preventDefault() { prevented = true; } }; docClicks.forEach(f => f(e)); return prevented; };
  const link = (href, inMenu) => node({ closest: sel => sel === `a[href="${href}"]` || sel === 'a[href^="#"]' ? link.self : sel === '#nav-menu' ? inMenu || null : null });
  // 1. The Share an idea card: opens in place (no history step), focus goes to the first field, and back to the card on close.
  const card = link('#squad-pitch'); link.self = card;
  assert.equal(click(card), true); assert.equal(dlg.open, true); assert.equal(focused.at(-1), nameInput);
  closeBtn.onclick(); assert.equal(dlg.open, false); assert.equal(focused.at(-1), card); assert.deepEqual(history, []);
  // 2. Ideas in the open menu: the menu closes and focus returns to the Menu button.
  const menuBtn = node({ click() { menu.hidden = true; } }), menu = { hidden: false };
  P.ctx.document.getElementById = id => id === 'squad-pitch' ? dlg : id === 'sp-name' ? nameInput : id === 'menu-btn' ? menuBtn : P.el('#' + id);
  const ideas = link('#squad-pitch', menu); link.self = ideas;
  assert.equal(click(ideas), true); assert.equal(menu.hidden, true); assert.equal(dlg.open, true);
  dlg.close(); assert.equal(focused.at(-1), menuBtn);
  // 3. The old address (#squad-pitch, from the Idea Bank and B-roll pages, or Forward): opens; closing clears it from the address.
  loc.hash = '#squad-pitch'; winEvents.hashchange.forEach(f => f()); assert.equal(dlg.open, true);
  dlg.close(); assert.deepEqual(history, ['https://example.test/totsquad/index.html']); assert.equal(loc.hash, '');
  // Back from that address (to one without it) closes the dialog again, without pulling focus anywhere.
  loc.hash = '#squad-pitch'; winEvents.hashchange.forEach(f => f()); assert.equal(dlg.open, true); const before = focused.length;
  loc.hash = ''; winEvents.hashchange.forEach(f => f()); assert.equal(dlg.open, false); assert.equal(focused.length, before);
  // A link inside the dialog (after sending) goes on from here without pulling focus back.
  dlg.open = false; click(card); const n = focused.length;
  (dialogEvents.click || []).forEach(f => f({ target: { closest: sel => sel === 'a[href]' ? {} : null } }));
  assert.equal(dlg.open, false); assert.equal(focused.length, n);
  // 4. Modifier clicks and signed-in pages leave links alone.
  assert.equal(click({ ...card, closest: card.closest }), true); dlg.close();
  { let prevented = false; docClicks.forEach(f => f({ target: card, metaKey: true, button: 0, preventDefault() { prevented = true; } })); assert.equal(prevented, false); assert.equal(dlg.open, false); }
  { const S = boot(); S.ctx.document.getElementById = id => id === 'squad-pitch' ? dlg : null; S.run('openPitch()'); assert.equal(dlg.open, false); } // members: their own Ideas

  // Sending: the same request, the hidden field, one send at a time, and a thank-you that says nothing is posted yet.
  const sent = []; let release; P.ctx.__sent = sent; P.ctx.__wait = new Promise(r => { release = r; });
  P.run("uploadRequest = async req => { __sent.push(req); await __wait; return { ok: true }; }");
  const form = P.el('#sp-form'); P.ctx.document.getElementById = id => id === 'squad-pitch' ? dlg : P.el('#' + id);
  for (const [id, v] of [['sp-name', 'Pat Lee'], ['sp-contact', ''], ['sp-title-in', 'Stroller fold-off'], ['sp-series', ''], ['sp-idea', 'Two strollers, one timer.'], ['sp-website', '']]) Object.assign(P.el('#' + id), { value: v });
  Object.assign(P.el('#sp-series'), { options: [{}], insertAdjacentHTML() {} }); form.querySelector = () => null;
  P.run('setupSquadPitch()');
  const one = form.onsubmit({ preventDefault() {} }), two = form.onsubmit({ preventDefault() {} });
  release(); await one; await two;
  assert.equal(sent.length, 1); assert.equal(sent[0].action, 'squad-pitch'); assert.equal(sent[0].website, ''); assert.equal(sent[0].pitch.title, 'Stroller fold-off');
  assert.match(form.innerHTML, /<strong>Thanks, Pat!<\/strong> Your idea is with Sarah and Taylor\. They’ll reach out if it’s a fit\. Pitches aren’t posted anywhere until they add one to the Idea Bank\.<\/p><div class="button-row"><a class="button secondary" href="#casting">See current opportunities<\/a><\/div>/);
  // Missing fields keep the existing message.
  const Q = boot({ uploadEndpoint: 'https://script.google.com/macros/s/AKfyc-test_789/exec' }, false, new Map()); Q.ctx.document.getElementById = id => Q.el('#' + id);
  for (const [id, v] of [['sp-name', ''], ['sp-contact', ''], ['sp-title-in', ''], ['sp-series', ''], ['sp-idea', ''], ['sp-website', '']]) Object.assign(Q.el('#' + id), { value: v, focus() {} });
  Object.assign(Q.el('#sp-series'), { options: [{}], insertAdjacentHTML() {} }); Q.el('#squad-pitch').querySelector = () => ({}); Q.ctx.addEventListener = () => {}; Q.run('setupSquadPitch()');
  await Q.el('#sp-form').onsubmit({ preventDefault() {} }); assert.equal(Q.el('#sp-note').textContent, 'Add your name, an idea title and your idea.');

  // Add a memory from the homepage: the existing photo form, no category picked; the Photo Bucket page keeps its chapter.
  const A = boot(undefined, false, new Map()); const q = A.ctx.document.querySelector;
  A.ctx.document.querySelector = sel => sel === '#photo-grid' ? null : q(sel);
  A.run('openPhotoUpload()'); assert.match(A.html('#modal-body'), /<form id="photo-form" novalidate>/); assert.doesNotMatch(A.html('#modal-body'), /<option value="[^"]+" selected>/);
  A.ctx.document.querySelector = q; A.run('openPhotoUpload()'); assert.match(A.html('#modal-body'), /<option value="meet-the-squad" selected>/);

  // Meet the Squad credits: first name and last initial signed out, full names signed in.
  const bios = JSON.stringify([{ name: 'Aly Example', claimed: 'Aly', bio: 'Redmond mom of three.' }]), claims = JSON.stringify([{ claimed: 'Aly', name: 'Aly Example' }, { claimed: 'Constance', name: 'Constance Sample' }, { claimed: 'Sarah', name: 'Sarah Specimen' }]);
  const O = boot(undefined, false, new Map()); O.run(`liveBios = ${bios}; squadClaims = ${claims}; renderSquad()`);
  const out = O.html('#squad-grid');
  for (const n of ['Aly E.', 'Constance S.', 'Sarah S.']) assert.match(out, new RegExp(`<h3>${n.replace('.', '\\.')}</h3>`), n);
  assert.doesNotMatch(out, /Example|Sample|Specimen/); // fixtures use made-up surnames: this repository is public assert.match(out, /Redmond mom of three\./); assert.match(out, /Message on Disco/);
  const I = boot(); I.run(`liveBios = ${bios}; squadClaims = ${claims}; renderSquad()`); assert.match(I.html('#squad-grid'), /<h3>Aly Example<\/h3>/); assert.match(I.html('#squad-grid'), /<h3>Constance Sample<\/h3>/);
  assert.equal(O.run("publicName('Tré Mossley')"), 'Tré M.'); assert.equal(O.run("publicName('Jen')"), 'Jen'); assert.equal(O.run("publicName('  Jessica   Hartwell ')"), 'Jessica H.');

  // The claim and bio lists: the page asks for full names only when signed in (the script answers signed-out requests with short names).
  assert.equal(O.run('signedInKey()'), ''); assert.match(I.run('signedInKey()'), /^&key=acct\.testaccount1\./);
  for (const [B, want] of [[O, /action=claimed$/], [I, /action=claimed&key=acct\./]]) {
    const urls = []; B.ctx.fetch = async u => { urls.push(String(u)); return { json: async () => ({ ok: true, claimed: [], claims: [] }) }; };
    B.run("content.uploadEndpoint = 'https://script.google.com/macros/s/AKfyc-test_789/exec'"); await B.run('loadClaims()'); assert.match(urls[0], want);
  }
  // Deadlines name the time zone in words; Share says it brings the caption.
  const D = boot(); assert.match(D.run("dueRow({ submissionDeadline: '2026-12-13' })"), /Dec 13, 2026 \(Mountain Standard Time\)/); assert.doesNotMatch(D.run("dueRow({ submissionDeadline: '2026-12-13' })"), /America\/Phoenix/);
  assert.equal((D.html('#project-gallery').match(/data-action="reel-share"[^>]*>Share with caption</g) || []).length, 7); // + What Happens in the Baby Concierge (Dec 16), + Graduation Edition and ’Twas the Night Before Welcome Hours (Dec 23)
  console.log('PASS: specialist landing page: section order, pitch dialog and its old links, Add a memory, short public names, deadlines');
})().catch(e => { console.error(e); process.exit(1); });

// Member Workspace (Dec 8, 2026): My work, the four dashboard groups, the idea dialog's links, content history and one
// header on every page. Made-up people and records only; nothing here writes anywhere.
(async () => {
  const fs = require('node:fs');
  const W = boot(); W.run(fs.readFileSync(root + '/club.js', 'utf8')); // signed in as Taylor Vanbrook (claimed "Taylor")
  W.run(`liveIdeas = [
    { id:'w1', title:'Casting one', stage:'casting', credit:['Taylor'], lead:'Taylor Vanbrook', series:'reels' },
    { id:'w2', title:'Idea only', stage:'idea', credit:['Taylor'], lead:'', series:'reels' },
    { id:'w3', title:'Credited filming', stage:'filming', credit:['Kristin', 'Taylor'], lead:'Kristin', series:'reels' },
    { id:'w4', title:'Done reel', stage:'published', credit:['Taylor'], lead:'Taylor', series:'reels' },
    { id:'w5', title:'Not mine', stage:'editing', credit:['Lora'], lead:'Lora', series:'reels' },
    { id:'p1', title:'Private own', stage:'idea', visibility:'private', role:'owner', team:{ owner:{ name:'Taylor Vanbrook' }, members:[], invites:[] } },
    { id:'p2', title:'Private collab', stage:'filming', visibility:'private', role:'collaborator', team:{ owner:{ name:'Lora Park' }, members:[], invites:[] } }];
    liveCalls = [{ id:'c1', title:'Casting one call', ideaId:'w1', open:true, status:'open', mine:true, lead:'Taylor Vanbrook', audience:'network', deadline:'', steps:[], questions:[] },
      { id:'c2', title:'Old closed call', open:false, status:'closed', mine:true, lead:'Taylor Vanbrook', audience:'network', deadline:'', steps:[], questions:[] },
      { id:'c3', title:'Own boutique call', open:true, status:'open', mine:true, lead:'Taylor Vanbrook', audience:'network', deadline:'', steps:[], questions:[], responses:2 }];
    castVideos = { ok:true, calls:[{ title:'Casting one call', count:2, videos:[{ from:'Kristin' }, { from:'Lora' }] }, { title:'Meet the Squad, Part 2: Pass the Toy', count:1, videos:[{ from:'Taylor' }] }, { title:'Own boutique call', count:2, videos:[{ from:'Taylor' }, { from:'Lora' }] }] }; castVideosState = 'done';`);
  const once = (h, title) => (h.match(new RegExp(`<strong>${title}</strong>`, 'g')) || []).length;
  // 1. My work views: each item once, in the view it belongs to, with every role it has for you.
  W.run("openMyIdeas('progress')"); let h = W.html('#modal-body');
  for (const x of ['Casting one', 'Credited filming', 'Private collab', 'Own boutique call', 'Meet the Squad, Part 2: Pass the Toy']) assert.equal(once(h, x), 1, 'progress ' + x);
  // Dec 9, 2026 (found in production): your call for one of these ideas rides on the idea's row, not a second row; a call
  // of yours you also sent media to is one row with "You sent N", not also under "Casting calls you sent media to".
  assert.equal(once(h, 'Casting one call'), 0); assert.match(h, /Casting one<\/strong>[\s\S]*?<\/button><p class="my-idea-call quiet">Your casting call · No due date · 0 responses[^<]*<button type="button" class="text-button" data-action="call-edit" data-call="c1">Edit<\/button><\/p><\/li>/);
  assert.match(h, /Own boutique call<\/strong><span class="quiet">No due date · 2 responses · You sent 1<\/span>/); assert.ok(h.indexOf('Own boutique call') < h.indexOf('Casting calls you sent media to'));
  for (const x of ['Idea only', 'Done reel', 'Not mine', 'Old closed call', 'Private own']) assert.equal(once(h, x), 0, 'not in progress ' + x);
  assert.match(h, /Casting one<\/strong><span>Your idea · You lead/); assert.match(h, /Credited filming<\/strong><span>Your idea · /); assert.doesNotMatch(h, /Credited filming<\/strong><span>[^<]*You lead/);
  assert.match(h, /Private collab<\/strong><span>Private · You collaborate/); assert.match(h, /data-action="cast-videos" data-project="[^"]+">See what was sent/);
  W.run("openMyIdeas('ideas')"); h = W.html('#modal-body');
  assert.equal(once(h, 'Idea only'), 1); assert.match(h, /Private own<\/strong><span>Private · You lead/); assert.equal(once(h, 'Casting one'), 0); assert.equal(once(h, 'Done reel'), 0);
  W.run("openMyIdeas('done')"); h = W.html('#modal-body');
  assert.equal(once(h, 'Done reel'), 1); assert.equal(once(h, 'Old closed call'), 1); assert.equal(once(h, 'Casting one'), 0); assert.equal(once(h, 'Idea only'), 0);
  W.run("openMyIdeas('all')"); h = W.html('#modal-body');
  for (const x of ['Casting one', 'Idea only', 'Credited filming', 'Done reel', 'Private own', 'Private collab']) assert.equal(once(h, x), 1, 'all ' + x);
  assert.equal(once(h, 'Not mine'), 0); assert.match(h, /data-mywork-view="all" aria-pressed="true">All · 6</); assert.match(h, /No unsent drafts/);
  assert.equal(once(h, 'Casting one call'), 0); assert.equal(once(h, 'Own boutique call'), 1); assert.equal(once(h, 'Old closed call'), 1); assert.match(h, /data-call="c1">Edit/); // every call still editable, once
  // 2. The dashboard card: active work listed once, shared Idea-stage ideas counted (not listed), private work kept at any stage.
  const card = W.run('activeProjectsCard()');
  for (const x of ['Casting one', 'Credited filming', 'Private own', 'Private collab', 'Meet the Squad, Part 2: Pass the Toy']) assert.equal(once(card, x), 1, 'card ' + x);
  assert.equal(once(card, 'Idea only'), 0); assert.match(card, /1 of your Idea Bank ideas is still at the Idea stage/); assert.doesNotMatch(card, /Not mine|Done reel/);
  // Private work stays out of shared views.
  W.run('renderIdeas()'); assert.doesNotMatch(W.html('#idea-grid'), /Private own|Private collab/); W.run('renderProduction()'); assert.doesNotMatch(W.html('#production-board'), /Private collab/);
  // 3. The idea dialog: Next for your own ideas, what was sent to its call, and the Made by the Squad link when a Reel is linked.
  W.run("openIdea('w1')"); h = W.html('#modal-body');
  assert.match(h, /<p class="prod-next"><span>Next:<\/span> Collect what people send to the casting call\.<\/p>/);
  assert.match(h, /<strong>Media sent in<\/strong><button type="button" class="text-button" data-action="cast-videos" data-project="c1">2 videos sent in<\/button>/);
  assert.match(h, /data-action="cast" data-project="c1">View filming instructions/); // the existing casting link stays
  W.run("openIdea('w5')"); assert.doesNotMatch(W.html('#modal-body'), /prod-next/); // not yours: no "Next"
  W.run(`castVideos = { ok:true, public:true, calls:[{ title:'Casting one call', count:2, videos:[{ from:'K.' }] }] }; openIdea('w1')`); assert.doesNotMatch(W.html('#modal-body'), /Media sent in/); // links only from the signed-in answer
  W.run(`content.completedCollaborations[0].ideaId = 'w4'; openIdea('w4')`); h = W.html('#modal-body');
  assert.match(h, /is in <a href="#made">Made by the Squad<\/a> and has a published Reel/); assert.match(h, /See it in Made by the Squad/);
  W.run(`content.completedCollaborations[0].ideaId = ''`);
  // Private project: its stage and team next step, and still no casting, media or publication rows.
  W.run("openPanel('idea',{id:'p2'})"); h = W.html('#modal-body');
  assert.match(h, /<ol class="prod-track" aria-label="Production stages">[\s\S]*aria-current="step">Filming/); assert.match(h, /Film your part and share progress in the team discussion/);
  assert.doesNotMatch(h, /Media sent in|Casting call|Published Reel|data-action="cast/);
  // 4. Content history: what the dashboard already has, filtered, newest first by month, no coordinator names or notes.
  W.run(`club = { ok:true, settings:{ requiredPosts:1, requiredStories:1 }, roster:['Taylor Vanbrook'], member:{ name:'Taylor Vanbrook', status:'Active' }, participation:{ weeksMet:1, weeksFinished:2 },
    submissions:[{ id:'s1', date:'2026-12-02', kind:'post', url:'https://www.instagram.com/p/abc/', status:'Counted', briefTitle:'Hook up', reviewedBy:'Coordinator Person', note:'my own note' },
      { id:'s2', date:'2026-11-24', kind:'story', url:'https://www.instagram.com/stories/x/1/', status:'Submitted' }] }; storageSet(UPLOAD_NAME_KEY, 'Taylor Vanbrook'); renderDashboard()`);
  const dash = W.html('#club-dash'); assert.match(dash, /data-action="club-history">View all \(2\)<\/button>/);
  assert.match(dash, /<button class="button secondary" type="button" data-action="club-submit" data-kind="post">Log a post or story<\/button>/);
  W.run("openPanel('club-history')"); assert.equal(W.run('title.textContent'), 'My content history'); h = W.html('#modal-body');
  assert.ok(h.indexOf('December 2026') > 0 && h.indexOf('December 2026') < h.indexOf('November 2026'));
  assert.match(h, /1 feed post and 1 story logged/); assert.match(h, /logged for your membership\. Stories: 1 of 2 weeks since you joined\./); // a sentence starts with a capital (Dec 9, 2026) assert.match(h, /Feed post · Hook up/); assert.match(h, /Counted/); assert.match(h, /Story links stop working after a day/);
  assert.doesNotMatch(h, /Coordinator Person|my own note|Showing your|data-history-more/); // under 30: everything is here, nothing more to load assert.doesNotMatch(h, /\bReels?\b/); // feed posts stay feed posts
  W.run("historyView = 'story'; body.innerHTML = historyHTML()"); h = W.html('#modal-body'); assert.doesNotMatch(h, /Hook up/); assert.match(h, /data-history-view="story" aria-pressed="true">Stories · 1/);
  W.run(`club.submissions = Array.from({ length: 30 }, (_, i) => ({ id:'x' + i, date:'2026-11-0' + (1 + i % 9), kind:'post', url:'https://www.instagram.com/p/' + i + '/', status:'Submitted' })); historyView = 'all'; body.innerHTML = historyHTML()`);
  // Dec 8, 2026 (older history): the dashboard's 30 come first; Show older loads the rest from ?action=club-history, by the
  // id of the oldest log shown, until there's no more. Each log once, even if a page repeats one.
  assert.match(W.html('#modal-body'), /<button class="button secondary" type="button" data-history-more>Show older logs<\/button>/);
  assert.doesNotMatch(W.html('#modal-body'), /most recent 30|once your full history/); // the temporary notice is gone
  const asked = [], pages = [{ ok: true, total: 35, more: true, submissions: [{ id: 'x29', date: '2026-11-01', kind: 'post', url: 'https://www.instagram.com/p/x29/', status: 'Counted' }, ...Array.from({ length: 3 }, (_, i) => ({ id: 'o' + i, date: '2026-10-0' + (i + 1), kind: i ? 'post' : 'story', url: 'https://www.instagram.com/p/o' + i + '/', status: 'Counted', briefTitle: 'Older brief' }))] },
    { ok: true, total: 35, more: false, submissions: [{ id: 'o3', date: '2026-09-20', kind: 'post', url: 'https://www.instagram.com/p/o3/', status: 'Submitted' }, { id: 'o4', date: '2026-09-02', kind: 'story', url: '', status: 'Counted' }] }];
  W.ctx.fetch = async url => { asked.push(url); return { json: async () => pages.shift() }; };
  W.run(`title.textContent = 'My content history'`); await W.run('loadOlderHistory()');
  assert.match(asked[0], /\?action=club-history&key=[^&]+&after=x29$/); assert.doesNotMatch(asked[0], /name=/); // who you are comes from your key, on the server
  h = W.html('#modal-body'); assert.equal((h.match(/instagram\.com\/p\/29\//g) || []).length, 1); assert.doesNotMatch(h, /\/p\/x29\//); // the repeated log (id x29) shows once
  assert.match(h, /Showing your newest 33 of 35\./); assert.match(h, /October 2026/); assert.match(h, /Feed post · Older brief/); assert.match(h, /data-history-more>Show older logs/);
  await W.run('loadOlderHistory()'); assert.match(asked[1], /&after=o2$/);
  h = W.html('#modal-body'); assert.match(h, /September 2026/); assert.doesNotMatch(h, /Showing your newest|data-history-more/); assert.match(h, /That’s everything you’ve logged\./);
  assert.match(h, /data-history-view="story" aria-pressed="false">Stories · 2</); // filters cover the older logs too
  // The log it followed was removed: it starts over from the newest once, quietly. Not your own sign-in: says so. Offline: Try again.
  W.run(`historyOlder = []; historyMore = null; historyTotal = null; historyState = ''`);
  const again = [{ ok: false, restart: true }, { ok: true, total: 31, more: false, submissions: [{ id: 'n1', date: '2026-11-02', kind: 'post', url: 'https://www.instagram.com/p/n1/', status: 'Counted' }] }]; asked.length = 0;
  W.ctx.fetch = async url => { asked.push(url); return { json: async () => again.shift() }; }; await W.run('loadOlderHistory()');
  assert.match(asked[0], /&after=x29$/); assert.match(asked[1], /action=club-history&key=[^&]+$/); assert.match(W.html('#modal-body'), /instagram\.com\/p\/n1\//);
  W.run(`historyOlder = []; historyMore = null; historyState = ''`); W.ctx.fetch = async () => ({ json: async () => ({ ok: false, account: false }) }); await W.run('loadOlderHistory()');
  assert.match(W.html('#modal-body'), /Sign in with your own password to see your older logs\./);
  W.run(`historyState = ''`); W.ctx.fetch = async () => { throw new Error('offline'); }; await W.run('loadOlderHistory()');
  assert.match(W.html('#modal-body'), /Older logs didn’t load\. <button class="text-button" type="button" data-history-more>Try again<\/button>/);
  // A new dashboard load (after logging, say) starts the older pages again, after its own newest 30.
  W.ctx.fetch = async () => ({ json: async () => club0 }); const club0 = JSON.parse(JSON.stringify(W.run('club'))); await W.run('loadClub()');
  assert.equal(W.run('historyOlder.length'), 0); assert.equal(W.run('historyMore'), null);
  // 5. One header on every page: Home's four destinations, the bell and the menu, Home's links made absolute (Hub: ?embed=1).
  const classes = new Set(), hdr = { innerHTML: '', classList: { contains: c => classes.has(c), add: c => classes.add(c) } }, q = W.ctx.document.querySelector;
  W.ctx.document.querySelector = s => s === 'header.site-header' ? hdr : q(s);
  W.run('sharedHeader()'); const top = hdr.innerHTML; W.ctx.document.querySelector = q;
  assert.ok(classes.has('topbar'));
  for (const x of ['href="index.html?embed=1#dashboard">Home', 'href="index.html?embed=1#dash-casting">Opportunities', 'href="ideas.html?embed=1" aria-current="page">Ideas', 'href="index.html?embed=1#toolkit">Resources',
    'href="index.html?embed=1#main">Home', 'href="index.html?embed=1#casting">Opportunities', 'href="index.html?embed=1#mentor-signin"', 'id="bell-btn"', 'id="activity-list"', 'id="menu-btn"', 'id="nav-menu"', 'id="menu-tools"', 'data-action="profile"', 'data-signout', 'data-action="apply"', '#dash-projects'])
    assert.ok(top.includes(x), x);
  assert.doesNotMatch(top, /data-tool-page|data-action="coordinator"|Specialist Hub|Social &amp; Sharing/); // plain links; Coordinator tools stay on Home's menu
  hdr.innerHTML = 'unchanged'; W.ctx.document.querySelector = s => s === 'header.site-header' ? hdr : q(s); W.run('sharedHeader()'); W.ctx.document.querySelector = q; assert.equal(hdr.innerHTML, 'unchanged'); // once only
  for (const page of ['ideas.html', 'reels.html', 'b-roll.html', 'photos.html']) { const p = fs.readFileSync(root + '/' + page, 'utf8'); assert.doesNotMatch(p, /SPECIALIST HUB|Social &amp; Sharing/, page); assert.match(p, /<header class="site-header">/, page); }
  assert.match(fs.readFileSync(root + '/styles.css', 'utf8'), /body\.panel \.topbar\{display:none!important\}/); // inside the panel, Home's header is behind the dialog
  assert.match(fs.readFileSync(root + '/index.html', 'utf8'), /<header class="site-header topbar">\n  <a href="#main" class="brand" aria-label="Tot Squad Creators Club, top of page">/); // Home's own header is unchanged
  console.log('PASS: member workspace: My work views and roles, four dashboard groups, logging up top, idea links, private boundaries, content history with older pages, one header');
})().catch(err => { console.error(err); process.exit(1); });

// Privacy maintenance (Dec 9, 2026): Drive folder links stay out of the public Reels snapshot; signed-in creators get
// them from the live answer. The hourly sync drops them the same way, so the next sync can't put them back.
{
  const fs = require('node:fs');
  assert.doesNotMatch(fs.readFileSync(root + '/reels-data.js', 'utf8'), /folderUrl|drive\.google\.com\/drive\/folders/);
  assert.match(fs.readFileSync(root + '/scripts/sync-from-google.cjs', 'utf8'), /\.map\(\(\{ row, folderUrl, \.\.\.r \}\) => r\)/);
  console.log('PASS: public Reels snapshot: no Drive folder links, and the sync keeps it that way');
}

// Workspace Release 2 (Dec 9, 2026): a compact Opportunities preview, Meet the Squad for members, stages and In production
// in the Idea Bank, Resources in four groups, an optional idea on new casting calls, Applications in Coordinator tools.
// Made-up people and records only.
{
  const fs = require('node:fs');
  const R = boot(); R.run(fs.readFileSync(root + '/club.js', 'utf8'));
  // A. The Opportunities navigation arrives with every call showing; See all and Show fewer switch in place.
  R.run('castAll = false'); const before = R.run('castAll');
  R.run('showAllCasting(true)'); assert.equal(before, false); assert.equal(R.run('castAll'), true); R.run('showAllCasting(false)'); assert.equal(R.run('castAll'), false);
  assert.match(fs.readFileSync(root + '/club.js', 'utf8'), /closest\('a\[href\$="#dash-casting"\]'\)/); // every Opportunities link (menu and header) expands it
  assert.match(fs.readFileSync(root + '/index.html', 'utf8'), /<a data-mentor href="#dash-casting">/); // and those links still point at the card
  // B. Meet the Squad, signed in: the same cards with full names, Disco links and Edit my bio; ids not repeated; the Yearbook named.
  R.run(`liveBios = [{ name: 'Taylor Vanbrook', bio: 'Registry nerd.' }, { name: 'Riley Moss', bio: 'Stroller whisperer.' }]; storageSet(ACCOUNT_CLAIM_KEY, ''); openPanel('squad')`);
  let h = R.html('#modal-body'); assert.equal(R.run('title.textContent'), 'Meet the Squad');
  assert.match(h, /<h3>Riley Moss<\/h3>/); assert.match(h, /Message on Disco/); assert.match(h, /Yearbook in the Squad Scrapbook/); assert.doesNotMatch(h, / id="bio-\d+"/);
  assert.match(fs.readFileSync(root + '/club.js', 'utf8'), /data-action="squad"><span aria-hidden="true">👯<\/span><span><strong>Meet the Squad<\/strong>/);
  assert.match(fs.readFileSync(root + '/index.html', 'utf8'), /<section class="section squad-directory" id="squad" aria-labelledby="squad-title" data-public>/); // the signed-out section is unchanged
  // C. Idea Bank: the stage past Idea on each card; In production groups shared ideas by stage; private projects never.
  R.run(`liveIdeas = [{ id:'a', title:'Alpha', stage:'casting', series:'reels', credit:['Riley'] }, { id:'b', title:'Bravo', stage:'filming', series:'game-shows', credit:['Casey'] },
    { id:'c', title:'Charlie', stage:'idea', series:'reels', credit:['Taylor'] }, { id:'p', title:'Private pick', stage:'filming', visibility:'private', role:'owner', team:{ owner:{ name:'Taylor Vanbrook' }, members:[], invites:[] } }];
    ideaFilter = 'all'; renderIdeas()`);
  h = R.html('#idea-grid'); assert.match(h, /Alpha<\/strong>[\s\S]*?<span class="stage stage-casting">Casting<\/span>/); assert.doesNotMatch(h, /Charlie<\/strong>[^]*?class="stage stage-idea"/); assert.doesNotMatch(h, /Private pick/);
  assert.match(R.html('#idea-filters'), /data-filter="production" aria-pressed="false">In production <span class="count">2<\/span>/);
  R.run(`ideaFilter = 'production'; renderIdeas()`); h = R.html('#idea-grid');
  assert.ok(h.indexOf('aria-label="Casting"') < h.indexOf('aria-label="Filming"')); assert.match(h, /Alpha/); assert.match(h, /Bravo/); assert.doesNotMatch(h, /Charlie|Private pick/);
  assert.match(R.html('#idea-filters'), /data-filter="reels"/); R.run(`ideaFilter = 'all'`); // the series filters stay
  // D. Resources: four groups, the same tiles going to the same places (minus the coordinators' Applications tile).
  h = R.html('#resource-links');
  assert.deepEqual([...h.matchAll(/<h3 id="tg-[a-z]+">([^<]+)<\/h3>/g)].map(m => m[1]), ['Creative guides', 'Media libraries', 'Planning', 'Your tools']);
  const dest = x => [...x.matchAll(/(?:data-action|data-tool-page)="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(dest(h), JSON.parse(R.run('JSON.stringify(toolkitItems().map(r => r.page || r.action))')).sort());
  for (const d of ['brand', 'guide', 'checklist', 'guidelines', 'b-roll.html', 'photos.html', 'ideas.html', 'reels.html?view=board', 'reels.html?view=calendar', 'my-ideas']) assert.ok(dest(h).includes(d), d);
  assert.ok(h.indexOf('tg-media') < h.indexOf('b-roll.html') && h.indexOf('b-roll.html') < h.indexOf('tg-planning')); assert.ok(h.indexOf('tg-yours') < h.indexOf('data-action="my-ideas"'));
  // E. A new call from the dashboard can name an idea: shared, yours, at Idea or Casting, without an open call. Optional.
  R.run(`liveIdeas = [{ id:'m1', title:'Mine at idea', stage:'idea', series:'reels', credit:['Taylor Vanbrook'], concept:'The hook.', howItWorks:['Step one','Step two'] },
    { id:'m2', title:'Mine with a call', stage:'casting', series:'reels', credit:['Taylor Vanbrook'] }, { id:'o1', title:'Someone else', stage:'idea', series:'reels', credit:['Riley'] },
    { id:'m3', title:'Mine filming', stage:'filming', series:'reels', credit:['Taylor Vanbrook'] }, { id:'p1', title:'Private mine', stage:'idea', visibility:'private', role:'owner', team:{ owner:{ name:'Taylor Vanbrook' }, members:[], invites:[] } }];
    liveCalls = [{ id:'k2', title:'Mine with a call', ideaId:'m2', open:true, status:'open', mine:true }]; openPanel('call-new')`);
  h = R.html('#modal-body'); assert.match(h, /<label for="cf-idea">Which idea is this for\? <span class="quiet">\(optional\)<\/span><\/label><select id="cf-idea"><option value="">Not for an Idea Bank idea<\/option><option value="m1">Mine at idea<\/option><\/select>/);
  R.run(`openCallForm('', 'm1')`); assert.doesNotMatch(R.html('#modal-body'), /cf-idea/); // from the idea itself: already linked, no picker
  assert.match(fs.readFileSync(root + '/script.js', 'utf8'), /set\('cf-title', idea\.title\.slice\(0, 80\)\); set\('cf-desc', \(idea\.concept \|\| idea\.summary \|\| ''\)\.slice\(0, 600\)\); set\('cf-steps'/); // fills only what's empty
  // F. Applications: no Resources tile, and the bell's "See it" opens Coordinator tools at Applications on Home.
  const C = boot(undefined, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']])); C.run(fs.readFileSync(root + '/club.js', 'utf8'));
  assert.doesNotMatch(C.html('#resource-links'), /data-action="applications"/);
  C.run(`coordTab = 'roster'; openPanel('applications')`); assert.equal(C.run('title.textContent'), 'Coordinator tools'); assert.equal(C.run('coordTab'), 'applications');
  console.log('PASS: workspace release 2: Opportunities preview, Meet the Squad for members, Idea Bank stages and In production, Resources groups, an idea on new calls, Applications in Coordinator tools');
}

// Casting call contributor folders (Dec 9, 2026): a call's media opens as one folder per contributor, like the B-roll
// library. Made-up people. Files go together only when the script's opaque folder key (`who`) matches, never by the name
// shown, signed in or signed out.
{
  const fs = require('node:fs');
  const V = (id, from, who, title, sent, extra = {}) => ({ id: '1' + id.padEnd(27, 'a'), from, who, title, sent, url: `https://drive.google.com/file/d/1${id.padEnd(27, 'a')}/view`, thumbnail: '', length: '0:05', ...extra });
  const K = { jc: 'c0ffee00c0ffee01', jc2: 'c0ffee00c0ffee02', jh: 'beef0000beef0001', rm: 'f00d0000f00d0001', km: 'ab12ab12ab12ab12' };
  const setup = `liveIdeas = [{ id:'id-a', title:'Toss and Catch', stage:'casting', series:'reels', credit:['Riley Moss'] }, { id:'id-p', title:'Secret Swap', stage:'idea', visibility:'private', role:'owner', team:{ owner:{ name:'Taylor Vanbrook' }, members:[], invites:[] } }];
    liveCalls = [{ id:'call-f', title:'Toss and Catch', ideaId:'id-a', audience:'public', media:'both', description:'x', instructions:'Catch it.', steps:[], questions:[], deadline:'', lead:'Riley', open:true, status:'open' },
      { id:'call-q', title:'Quiet Call', ideaId:'id-p', audience:'network', media:'video', description:'x', instructions:'y', steps:[], questions:[], deadline:'', lead:'Riley', open:true, status:'open' },
      { id:'call-v', title:'Wave Only', audience:'network', media:'video', description:'x', instructions:'Wave.', steps:[], questions:[], deadline:'', lead:'Riley', open:true, status:'open' },
      { id:'call-p', title:'Headshots Only', audience:'network', media:'photo', description:'x', instructions:'Smile.', steps:[], questions:[], deadline:'', lead:'Riley', open:true, status:'open' }];`;
  const vids = [V('jc3', 'Jessie Carter', K.jc, 'Take 3', '2026-12-08T10:00:00Z', { thumbnail: 'https://lh3.googleusercontent.com/jc3=s400' }), V('jh1', 'Jessie Hart', K.jh, 'Wave', '2026-12-07T10:00:00Z'),
    V('jc1', 'Jessie Carter', K.jc, 'Take 1', '2026-12-01T10:00:00Z', { thumbnail: 'https://lh3.googleusercontent.com/jc1=s400' }),
    V('jcp', 'Jessie Carter', K.jc, 'Smile', '2026-12-05T10:00:00Z', { kind: 'photo', length: '', thumbnail: 'https://lh3.googleusercontent.com/jcp=s400' }),
    V('jx1', 'Jessie Carter', K.jc2, 'Second folder', '2026-12-04T10:00:00Z'), // another folder with the very same name: its own folder
    V('rm1', 'Riley Moss', K.rm, 'Toss', '2026-12-09T08:00:00Z'), V('rm2', 'Riley Moss', K.rm, 'Catch', '2026-12-02T08:00:00Z'), V('lo1', '', '', 'IMG 9', '2026-12-09T09:00:00Z'),
    V('jhp', 'Jessie Hart', K.jh, 'Portrait', '2026-12-03T10:00:00Z', { kind: 'photo', length: '' }), V('km1', 'Kim', K.km, 'Hi', '2026-11-30T10:00:00Z')];
  const me = boot(); me.run(setup + `castVideos = { ok:true, calls:[{ title:'Toss and Catch', media:'both', url:'https://drive.google.com/drive/folders/f', count:${vids.length}, videos:${JSON.stringify(vids)} },
    { title:'Wave Only', media:'video', count:2, videos:${JSON.stringify([V('wv1', 'Kim', K.km, 'Wave 2', '2026-12-06T10:00:00Z'), V('wv2', 'Kim', K.km, 'Wave 1', '2026-12-05T10:00:00Z')])} },
    { title:'Headshots Only', media:'photo', count:2, videos:${JSON.stringify([V('hs1', 'Riley Moss', K.rm, 'Headshot', '2026-12-06T10:00:00Z', { kind: 'photo', length: '' }), V('hs2', 'Kim', K.km, 'Headshot', '2026-12-04T10:00:00Z', { kind: 'photo', length: '' })])} }] }; castVideosState = 'done';`);
  // Folders by key: newest activity first, loose files last; repeat submissions in one folder; same-named folders apart.
  const folders = JSON.parse(me.run("JSON.stringify(castFolders(callVideos(projectById('call-f')).videos).map(f => [f.key, f.name, kindCount(f.items), f.items.map(x => x.title)]))"));
  assert.deepEqual(folders, [['w:' + K.rm, 'Riley Moss', '2 videos', ['Toss', 'Catch']], ['w:' + K.jc, 'Jessie Carter', '2 videos · 1 photo', ['Take 3', 'Smile', 'Take 1']],
    ['w:' + K.jh, 'Jessie Hart', '1 video · 1 photo', ['Wave', 'Portrait']], ['w:' + K.jc2, 'Jessie Carter', '1 video', ['Second folder']], ['w:' + K.km, 'Kim', '1 video', ['Hi']], ['loose', '', '1 video', ['IMG 9']]]);
  // The list: people and files counted apart (a folder is a person's folder; loose files aren't a person).
  me.run("openCastVideos('call-f')"); let b = me.html('#modal-body');
  assert.match(b, /5 specialists · 10 submissions sent in\. Open a folder to see what each person sent, newest first\./); // a mix: see, not watch
  assert.equal((b.match(/class="folder-tile"/g) || []).length, 6);
  assert.match(b, new RegExp(`data-action="cast-videos" data-project="call-f" data-who="w:${K.jc}" aria-label="Open Jessie Carter’s folder, 2 videos · 1 photo">`));
  assert.match(b, /<span class="folder-peek"><img src="https:\/\/lh3\.googleusercontent\.com\/jc3=s400"[^>]*><img src="https:\/\/lh3\.googleusercontent\.com\/jcp=s400"[^>]*><img src="https:\/\/lh3\.googleusercontent\.com\/jc1=s400"/);
  assert.match(b, /data-who="loose" aria-label="Open Not sorted yet, 1 video">[\s\S]*?<span class="folder-avatar" aria-hidden="true">\?<\/span><span><strong>Not sorted yet<\/strong>/);
  assert.match(b, /<button class="text-button" type="button" data-action="cast" data-project="call-f">See the casting call<\/button><button class="text-button" type="button" data-action="idea" data-id="id-a">Open the idea “Toss and Catch”<\/button>/);
  assert.doesNotMatch(b, /data-watch|data-copy/); // links only inside a folder
  // Video-only and photo-only calls.
  me.run("openCastVideos('call-v')"); b = me.html('#modal-body'); assert.match(b, /1 specialist · 2 videos sent in\. Open a folder to watch/); assert.match(b, /<strong>Kim<\/strong><small>2 videos<\/small>/);
  me.run("openCastVideos('call-p')"); b = me.html('#modal-body'); assert.match(b, /2 specialists · 2 photos sent in\. Open a folder to see/); assert.match(b, /<strong>Riley Moss<\/strong><small>1 photo<\/small>/);
  me.run(`openCastVideos('call-p', 'w:${K.rm}')`); assert.match(me.html('#modal-body'), /data-watch-photo [^>]*>View<\/button>/);
  // A folder: its own files, newest first, with Watch, View and Copy link; back to all folders.
  me.run(`openCastVideos('call-f', 'w:${K.jc}')`); b = me.html('#modal-body');
  assert.match(b, /<button type="button" class="text-button folder-back-link" data-action="cast-videos" data-project="call-f">← All folders<\/button>/);
  assert.match(b, /<h3>Jessie Carter’s folder<\/h3><p>2 videos · 1 photo, newest first<\/p>/);
  assert.deepEqual([...b.matchAll(/<h3>([^<]+)<\/h3><p>/g)].map(m => m[1]), ['Jessie Carter’s folder', 'Take 3', 'Smile', 'Take 1']);
  assert.match(b, /data-watch="1jcpaaaaaaaaaaaaaaaaaaaaaaaa" data-watch-photo [^>]*>View<\/button>/); assert.match(b, /data-copy="https:\/\/drive\.google\.com\/file\/d\/1jc3a+\/view" data-done="Video link copied\."/);
  assert.doesNotMatch(b, /Second folder|Jessie Hart|Wave|Portrait/); // never mixed with the other Jessie Carter folder or another Jessie
  me.run("openCastVideos('call-f', 'loose')"); b = me.html('#modal-body');
  assert.match(b, /<h3>Not sorted yet<\/h3><p>1 video, newest first\. These came in outside a contributor folder, so they aren’t credited to anyone yet\.<\/p>/);
  me.run("openCastVideos('call-f', 'w:nobody')"); assert.match(me.html('#modal-body'), /class="folder-grid cast-folders"/); // an unknown folder: the list
  // Watch inside a folder comes back to that folder.
  me.run(`openCastVideos('call-f', 'w:${K.rm}'); openPlayer('1rm1aaaaaaaaaaaaaaaaaaaaaaaa', 'Riley Moss', '', 'call-f')`);
  assert.match(me.html('#modal-body'), new RegExp(`data-project="call-f" data-who="w:${K.rm}">Back to Riley Moss’s folder</button>`));
  // While Drive is loading, no folder claims to be empty.
  me.run(`castVideosState = 'loading'; openCastVideos('call-f', 'w:${K.km}')`); assert.match(me.html('#modal-body'), /Loading the latest submissions from Drive…/); me.run("castVideosState = 'done'");
  // A call linked to a private project never offers it.
  me.run(`castVideos.calls.push({ title:'Quiet Call', media:'video', count:1, videos:[${JSON.stringify(V('qq1', 'Kim', K.km, 'Hi', '2026-12-01T10:00:00Z'))}] }); openCastVideos('call-q')`);
  assert.doesNotMatch(me.html('#modal-body'), /Secret Swap|data-action="idea"/);
  // An answer without keys (an older script): each file on its own, never grouped by its name; loose files stay loose.
  const old = JSON.parse(me.run("JSON.stringify(castFolders([{ from:'Pat Lee', sent:'2' }, { from:'Pat Lee', sent:'1' }, { from:'', sent:'3' }]).map(f => [f.key, f.name, f.items.length]))"));
  assert.deepEqual(old, [['u:0', 'Pat Lee', 1], ['u:1', 'Pat Lee', 1], ['loose', '', 1]]);
  // Signed out: two different people who are both "Jessie H." keep two folders; no links, no idea, no photos.
  const out = boot(undefined, false, new Map()); out.run(setup + `castVideos = { ok:true, public:true, calls:[{ title:'Toss and Catch', media:'both', count:5, videos:[
    { from:'Jessie C.', who:'${K.jc}', sent:'2026-12-08T10:00:00Z', length:'0:07', thumbnail:'https://lh3.googleusercontent.com/jc3=s400' }, { from:'Jessie H.', who:'${K.jh}', sent:'2026-12-07T10:00:00Z', length:'0:04', thumbnail:'' },
    { kind:'photo', from:'Jessie C.', who:'${K.jc}', sent:'2026-12-05T10:00:00Z' }, { from:'Jessie H.', who:'deaddeaddeaddead', sent:'2026-12-06T10:00:00Z', length:'0:03', thumbnail:'' },
    { from:'Riley M.', who:'${K.rm}', sent:'2026-12-09T08:00:00Z', length:'0:09', thumbnail:'' }] }] }; castVideosState = 'done';`);
  out.run("openCastVideos('call-f')"); b = out.html('#modal-body');
  assert.match(b, /4 specialists · 5 submissions sent in\. Creators Club members can see the submissions\. <a [^>]*>Sign in<\/a> to see them\./);
  assert.deepEqual([...b.matchAll(/<strong>([^<]+)<\/strong><small>([^<]+)<\/small>/g)].map(m => m[1] + ': ' + m[2]), ['Riley M.: 1 video', 'Jessie C.: 1 video · 1 photo', 'Jessie H.: 1 video', 'Jessie H.: 1 video']);
  assert.match(b, /data-who="w:deaddeaddeaddead"/); assert.match(b, new RegExp(`data-who="w:${K.jh}"`));
  assert.match(b, /data-action="cast" data-project="call-f">See the casting call<\/button>/); assert.doesNotMatch(b, /data-action="idea"|data-watch|data-copy|drive\.google/);
  out.run(`openCastVideos('call-f', 'w:${K.jh}')`); b = out.html('#modal-body');
  assert.match(b, /<h3>Jessie H\.’s folder<\/h3><p>1 video, newest first<\/p>/); assert.match(b, /<span class="clip-length">0:04<\/span>/); assert.doesNotMatch(b, /0:03/); // only this Jessie H.
  out.run(`openCastVideos('call-f', 'w:${K.jc}')`); b = out.html('#modal-body');
  assert.match(b, /<h3>Video<\/h3><p>/); assert.match(b, /<h3>Photo<\/h3><p>/); assert.match(b, /<span class="clip-length">0:07<\/span>/);
  assert.doesNotMatch(b, /data-watch|data-copy|drive\.google|Jessie H\./); assert.match(b, /clip-photo"><div class="clip-thumb" data-art="camera"><svg/); // video previews yes, photos never
  // Members-only calls stay off the signed-out page (the script never sends them; the page shows public calls only).
  assert.doesNotMatch(out.html('#casting-projects'), /Wave Only|Headshots Only|Quiet Call/);
  // The B-roll library's folder tile is unchanged by the shared helper.
  assert.equal(me.run(`folderTile({ name:'Pat Lee' }, [{ credit:'Pat Lee', thumbnail:'https://lh3.googleusercontent.com/b=s400' }, { credit:'Amy Moe', thumbnail:'' }])`),
    `<button type="button" class="folder-tile" data-broll-folder="Pat Lee" aria-label="Open Pat Lee’s folder, 1 clip">\n    <span class="folder-back"><span class="folder-peek"><img src="https://lh3.googleusercontent.com/b=s400" alt="" loading="lazy" referrerpolicy="no-referrer"></span></span>\n    <span class="folder-front"><span class="folder-avatar" aria-hidden="true">P</span><span><strong>Pat Lee</strong><small>1 clip</small></span></span></button>`);
  // A refresh while a folder is open stays in that folder; the entry points still open the same panel.
  const js = fs.readFileSync(root + '/script.js', 'utf8');
  assert.match(js, /openCastVideos\(castVideosOpen, castFolderOpen\); \/\/ only while that dialog is still showing, in the same folder/);
  assert.match(js, /if \(action === 'cast-videos'\) return openCastVideos\(data\.project, data\.who\);/);
  assert.match(fs.readFileSync(root + '/club.js', 'utf8'), /data-action="cast-videos" data-project="\$\{escapeHTML\(call\.id\)\}"/); // My work and the dashboard
  console.log('PASS: casting call contributor folders: one folder per contributor key, newest first, counts kept apart, names by sign-in');
}

// Starter guide (Dec 2026): the original four planning steps plus Content Creation 101, for every Baby Specialist,
// signed in or not. One dialog, a lesson directory, drawings with text descriptions, no outside images, and a private
// practice challenge that saves nothing.
{
  const fs = require('node:fs');
  const out = boot(undefined, false, new Map()), me = boot();
  out.run("openPanel('guide')"); const h = out.html('#modal-body');
  assert.equal(out.run('title.textContent'), 'Starter guide');
  me.run("openPanel('guide')"); assert.equal(me.html('#modal-body'), h); // members and non-members read the same guide
  // The original steps are kept, word for word.
  for (const s of ['<strong>Pick one person.</strong> Who do you want to help, and what are they wondering?', '<strong>Keep one clear takeaway.</strong> Choose a useful observation or a simple idea within your expertise.',
    '<strong>Make it feel like you.</strong> Use plain language, a warm tone, and a real point of view.', '<strong>Invite a conversation.</strong> End with a thoughtful question. Add captions to video and descriptive text to images.']) assert.ok(h.includes(s), s);
  // Ten lessons, the checklist and the closing note, each reachable from the directory.
  const ids = ['sg-plan', ...Array.from({ length: 10 }, (_, i) => 'sg-l' + (i + 1)), 'sg-record', 'sg-publish'];
  for (const id of ids) { assert.ok(h.includes(`id="${id}"`), id); assert.ok(h.includes(`data-sg-go="${id}"`), 'directory: ' + id); }
  // The directory is one ordered list in guide order: Plan your idea and the checklist unnumbered, lessons 1-10 numbered.
  const dirHTML = h.match(/<nav class="sg-dir"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...dirHTML.matchAll(/data-sg-go="([^"]+)"/g)].map(m => m[1]), ids);
  assert.deepEqual([...dirHTML.matchAll(/<span class="sg-n">(\d+)<\/span>/g)].map(m => +m[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal((dirHTML.match(/<span class="sg-n sg-n-open" aria-hidden="true"><\/span>/g) || []).length, 3); // Plan your idea, Before you hit record, From filming to publishing
  assert.match(h, /<h2 class="sg-part">Content Creation 101: getting comfortable on camera<\/h2>/);
  assert.deepEqual([...h.matchAll(/<h3 id="sg-l\d+-t" tabindex="-1"><span class="sg-n">(\d+)<\/span>([^<]+)<\/h3>/g)].map(m => +m[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.match(h, /<strong>You already know how to create educational content because you do it every time you conduct a Baby Concierge appointment\.<\/strong>/);
  assert.match(h, /You’re not learning how to be an expert\. You’re learning how to translate your expertise onto a screen\./);
  // Every drawing has a text description and a caption; good and bad examples say so in words, not only by color.
  const figs = [...h.matchAll(/<figure class="sg-fig[^"]*"><svg viewBox="[^"]+" role="img" aria-label="([^"]+)"/g)];
  assert.equal(figs.length, (h.match(/<figure /g) || []).length); assert.ok(figs.length >= 19, figs.length);
  assert.ok(figs.every(m => m[1].length > 20));
  assert.equal((h.match(/class="sg-fig sg-ok"/g) || []).length, (h.match(/<span class="sr-only">Do: <\/span>/g) || []).length);
  assert.equal((h.match(/class="sg-fig sg-no"/g) || []).length, (h.match(/<span class="sr-only">Avoid: <\/span>/g) || []).length);
  assert.doesNotMatch(h, /<img|https?:\/\//); // no photos and no outside images or links
  // Tables with header cells; the four delivery cards; the four script parts.
  assert.equal((h.match(/<table class="sg-table">/g) || []).length, 3); assert.equal((h.match(/<th scope="col">/g) || []).length, 6);
  assert.match(h, /You don’t need <strong>ALL<\/strong> of this baby gear\?!/); assert.match(h, /Book a FREE Baby Concierge appointment/);
  // Links into what already exists, rather than repeating it.
  assert.match(h, /data-action="checklist">Before you share<\/button>/); assert.match(h, /href="b-roll\.html[^"]*#broll-rules">Before you upload<\/a>/);
  // The practice challenge: six boxes, a count and a way to start over; it stores nothing.
  assert.equal((h.match(/<input type="checkbox" data-sg-check/g) || []).length, 6); assert.match(h, /<span aria-live="polite"><span data-sg-count>0<\/span> of 6 done<\/span>/); assert.match(h, /data-sg-reset>Start over</);
  const js = fs.readFileSync(root + '/script.js', 'utf8'), part = js.slice(js.indexOf('/* ---------- Starter guide (Dec 2026)'), js.indexOf('function openTemplates()'));
  assert.ok(part.length > 1000); assert.doesNotMatch(part, /storageSet|localStorage|sessionStorage|fetch\(|uploadRequest/);
  // Open to everyone: a public guide, with its tile.
  assert.equal(out.run("PUBLIC_GUIDES.includes('guide')"), true);
  assert.equal(out.run("toolkitItems().find(r => r.action === 'guide').desc"), 'Plan a Reel and feel at home on camera');
  out.run('renderGuides()'); assert.match(out.html('#public-guides'), /data-action="guide"/); // the landing page's Resources
  // Kristin's tips (Dec 2026): Lesson 7 gains rehearsal, hooks and the lead-in trick; Lesson 2 a teleprompter tip;
  // one closing section, From filming to publishing, with tools folded away. Credited by first name only, accounts and
  // apps named without links, and Kristin's own habits kept apart from platform facts.
  const l7 = h.slice(h.indexOf('id="sg-l7"'), h.indexOf('id="sg-l8"'));
  assert.match(l7, /Scripts, hooks and sounding natural<\/h3>/); assert.match(l7, /<h4>Hooks that stop the scroll<\/h4>/); assert.match(l7, /<strong>The lead-in trick<\/strong>/);
  assert.match(h.slice(h.indexOf('id="sg-l2"'), h.indexOf('id="sg-l3"')), /<strong>Using a teleprompter\?<\/strong>/);
  const pub = h.slice(h.indexOf('id="sg-publish"'), h.indexOf('class="sg-close"'));
  assert.ok(h.indexOf('id="sg-record"') < h.indexOf('id="sg-publish"'), 'publishing comes after Before you hit record');
  for (const t of ['Pick a format, and get three from one idea', 'Words you’ll hear', 'Make your profile clear', 'Grow a local following', 'After you post']) assert.ok(pub.includes(`<h4>${t}</h4>`), t);
  assert.match(pub, /<p class="quiet">With tips from Kristin\.<\/p>/); assert.doesNotMatch(pub, /Jenkins|kristinbabyregistryspecialist|canva\.com/i);
  assert.match(pub, /<details class="guide-fold"><summary>Tools and inspiration<\/summary>/); assert.match(pub, /<strong>@mosseri<\/strong> Adam Mosseri, head of Instagram/);
  assert.match(pub, /<h4>Worth testing<\/h4>\s*<p>What works for Kristin, not platform rules\./); assert.match(pub, /never your home/);
  assert.match(pub, /Never put client names, registries or private conversations into an AI tool\./);
  assert.doesNotMatch(pub.slice(0, pub.indexOf('<details')), /algorithm|guarantee|30 to 45|10,000|90 days/i); // timing, audio and resharing habits only under Worth testing
  console.log('PASS: starter guide: planning steps kept, ten lessons, drawings described, private practice, open to everyone, publishing section');
}

// B-roll toolkit (Dec 2026): Shots we want, Before you film and Before you upload, behind three cards under the
// library, in the Starter guide's dialog. The same for everyone, drawings only, a 24-shot checklist that saves nothing,
// and the library itself untouched.
{
  const fs = require('node:fs');
  const br = fs.readFileSync(root + '/b-roll.html', 'utf8');
  // The page: one compact toolkit where Wanted shots and Before you upload sat; the old anchors are its cards.
  assert.doesNotMatch(br, /class="broll-guide"|id="broll-wanted"/);
  assert.match(br, /<section class="section broll-toolkit" id="broll-toolkit" aria-labelledby="toolkit-title">\s*<h2 class="broll-head" id="toolkit-title">Your B-roll toolkit<\/h2>/);
  assert.deepEqual([...br.matchAll(/<button type="button" class="tool" id="([a-z-]+)" data-action="(broll-[a-z]+)">[\s\S]*?<strong>([^<]+)<\/strong>/g)].map(m => [m[1], m[2], m[3]]),
    [['most-wanted', 'broll-shots', 'Shots we want'], ['broll-film', 'broll-film', 'Before you film'], ['broll-rules', 'broll-upload', 'Before you upload']]);
  assert.ok(br.indexOf('id="broll-library"') < br.indexOf('id="broll-toolkit"')); // under the folders, as before
  for (const id of ['broll-folders', 'broll-filters', 'broll-grid', 'broll-add', 'broll-summary', 'broll-access']) assert.match(br, new RegExp(`id="${id}"`)); // the library is unchanged
  const out = boot(undefined, false, new Map()), me = boot();
  const open = (b, a) => { b.run(`openPanel('${a}')`); return [b.run('title.textContent'), b.html('#modal-body')]; };
  const panels = {};
  for (const [a, t] of [['broll-shots', 'Shots we want'], ['broll-film', 'Before you film'], ['broll-upload', 'Before you upload']]) {
    const [title, h] = open(out, a); assert.equal(title, t); assert.equal(open(me, a)[1], h, a + ': same for members and non-members');
    assert.doesNotMatch(h, /<img|https?:|drive\.google|data-url|data-file/, a + ': drawings only, no media or links out');
    for (const m of h.matchAll(/<svg [^>]*>/g)) assert.match(m[0], /role="img" aria-label="[^"]+"/, a + ': every drawing is described');
    panels[a] = h;
  }
  const S = panels['broll-shots'], F = panels['broll-film'], U = panels['broll-upload'];
  // Shots we want: six categories and two lists, each reachable from the directory and back.
  const sIds = ['bt-c1', 'bt-c2', 'bt-c3', 'bt-c4', 'bt-c5', 'bt-c6', 'bt-wh', 'bt-virt'];
  for (const id of sIds) { assert.ok(S.includes(`id="${id}"`), id); assert.ok(S.includes(`data-sg-go="${id}"`), 'directory: ' + id); }
  assert.deepEqual([...S.matchAll(/<h3 id="bt-c\d-t" tabindex="-1"><span class="sg-n">(\d)<\/span>([^<]+)<\/h3>/g)].map(m => m[2]),
    ['Set the scene', 'Baby gear in action', 'It’s all in the details', 'Show your personality', 'Behind the scenes', 'Behind the screen']);
  assert.equal((S.match(/data-sg-go="bt-top"/g) || []).length, 8);
  // The eight Wanted shots are all still there, marked, and the landing page's list is unchanged.
  const wanted = out.run('content.brollWanted.map(w => w.title)'); assert.equal(wanted.length, 8);
  for (const w of wanted) { const shot = out.run(`BT_WANTED[${JSON.stringify(w)}]`); assert.ok(shot, 'mapped: ' + w); assert.ok(new RegExp(`${shot}(<\/strong>)?[^]{0,200}?Most wanted`).test(S), 'marked: ' + shot); }
  assert.equal((S.match(/class="bt-tag">Most wanted</g) || []).length, 8);
  out.run('renderWanted()'); assert.match(out.html('#wanted-shots'), /Slow walk down the baby aisle, wide/); assert.match(out.html('#wanted-actions'), /#most-wanted/);
  // Personality: twelve reactions, each drawn, in the spotlight; a link to the Starter guide's Expressions lesson.
  const p4 = S.slice(S.indexOf('id="bt-c4"'), S.indexOf('id="bt-c5"'));
  assert.match(S, /<section class="sg-lesson bt-spotlight" id="bt-c4"/); assert.equal((p4.match(/<figure class="sg-fig">/g) || []).length, 12);
  assert.match(p4, /data-action="guide" data-part="sg-l3">Expressions and reactions</);
  // The Welcome Hours checklist: 24 boxes in four groups, a count, Start over and Copy; the virtual list is separate.
  const wh = S.slice(S.indexOf('id="bt-wh"'), S.indexOf('id="bt-virt"')), vt = S.slice(S.indexOf('id="bt-virt"'));
  assert.equal((wh.match(/<input type="checkbox" data-sg-check/g) || []).length, 24); assert.equal((vt.match(/type="checkbox"/g) || []).length, 0);
  assert.deepEqual([...wh.matchAll(/<legend class="bt-legend">([^<]+)<\/legend>/g)].map(m => m[1]), ['Getting started', 'Baby gear', 'Personality', 'Behind the scenes']);
  assert.match(wh, /<span data-sg-count>0<\/span> of 24 filmed/); assert.match(wh, /data-sg-reset>Start over</); assert.match(wh, /data-bt-copy="wh">Copy shot list</);
  assert.match(vt, /data-bt-copy="virtual">Copy virtual shot list</); assert.equal((vt.match(/<li>/g) || []).length, 6);
  const copy = out.run("btCopyText('wh')"), vcopy = out.run("btCopyText('virtual')");
  assert.equal((copy.match(/^\[ \] /gm) || []).length, 24); for (const g of ['Getting started', 'Baby gear', 'Personality', 'Behind the scenes']) assert.match(copy, new RegExp(`^${g}$`, 'm'));
  assert.match(copy, /^\[ \] Walking into Target$/m); assert.doesNotMatch(copy, /fictional registry/);
  assert.equal((vcopy.match(/^\[ \] /gm) || []).length, 6); assert.match(vcopy, /^\[ \] Working on a fictional registry$/m);
  // Before you film: five lessons, five shots of one fold, six movements, a timeline, settings and sixteen rules.
  for (const id of ['bt-f1', 'bt-f2', 'bt-f3', 'bt-f4', 'bt-f5', 'bt-more']) { assert.ok(F.includes(`id="${id}"`), id); assert.ok(F.includes(`data-sg-go="${id}"`), 'directory: ' + id); }
  assert.equal((F.slice(F.indexOf('id="bt-f1"'), F.indexOf('id="bt-f2"')).match(/<figure /g) || []).length, 5);
  assert.deepEqual([...F.slice(F.indexOf('id="bt-f2"'), F.indexOf('id="bt-f3"')).matchAll(/<figcaption><strong>([^<]+)<\/strong>/g)].map(m => m[1]), ['Static shot', 'Pan', 'Tilt', 'Push in', 'Pull back', 'Orbit']);
  assert.match(F, /<ol class="bt-timeline"[^>]*><li class="bt-t-pad"><strong>Before<\/strong>/);
  assert.match(F, /5 to 10 seconds\. That’s a filming target inside the library’s 3 to 15 seconds, not a new rule/);
  const f4 = F.slice(F.indexOf('id="bt-f4"'), F.indexOf('id="bt-f5"')); assert.equal((f4.match(/<tr><td>/g) || []).length, 8); assert.match(f4, /<td>Frame rate<\/td><td>30 fps for everyday filming<\/td>/);
  const f5 = F.slice(F.indexOf('id="bt-f5"'), F.indexOf('id="bt-more"')); assert.equal((f5.match(/<li>/g) || []).length, 16);
  const parts = out.run('SG_PARTS.map(p => p[0])');
  const links = [...F.matchAll(/data-action="guide" data-part="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(links, ['sg-l1', 'sg-l2', 'sg-l3', 'sg-l5', 'sg-l6', 'sg-l8']); for (const l of links) assert.ok(parts.includes(l), l);
  assert.match(F, /<strong>Film with an action in mind, not necessarily a whole Reel\.<\/strong>/);
  // Before you upload: the rules word for word as they were on the page, Add your clips, and the other two resources.
  for (const r of ['<strong>Film vertical</strong><span>9:16, steady, in good light. Reels crop everything else.</span>', '<strong>Keep it short</strong><span>3 to 15 seconds, with no talking or music, so anyone can reuse it.</span>',
    '<strong>Protect privacy</strong><span>Get permission from anyone on camera. Keep babies’ faces, client names, registries and order details out.</span>',
    '<strong>Send it with Add your clips</strong><span>Any specialist can, no password needed. A coordinator checks every clip before it joins the library.</span>',
    // Dec 2026 (Taylor): the naming tip is now Subject - What Happens, the pattern the library sorts by.
    '<strong>Name it Subject - What Happens</strong><span>For example <code>Stroller - One Hand Fold</code>, <code>Car Seat - Rotation Demo</code>, <code>Target - Baby Boutique Walkthrough</code>, <code>Personality - Side Eye Reaction</code> or <code>UPPAbaby Vista - Stroller Fold and Walk</code>. Add the brand and model when you’re sure of them. A clear name puts your clip in the right shot category in the library.</span>']) assert.ok(U.includes(r), r);
  assert.doesNotMatch(U, /category_what|strollers_one-hand-fold/); // the old pattern is gone
  for (const h of [S, U]) assert.match(h, /data-action="upload" data-dest="broll">Add your clips</);
  assert.match(U, /data-action="broll-shots">Shots we want</); assert.match(U, /data-action="broll-film">Before you film</);
  // Starter guide: opening at a lesson only takes a real lesson; the guide itself is unchanged.
  out.run("openPanel('guide', { part: 'sg-l6' })"); assert.equal(out.run('title.textContent'), 'Starter guide');
  assert.equal(out.run("SG_FACES.length"), 6);
  // Signed out, the three resources open like the public guides instead of asking for a sign-in.
  assert.match(fs.readFileSync(root + '/script.js', 'utf8'), /\.\.\.PUBLIC_GUIDES,\.\.\.Object\.keys\(BT_PANELS\)\]\.includes\(a\.dataset\.action\)\) \{ e\.preventDefault\(\); e\.stopImmediatePropagation\(\); askSignin\(\); \}/);
  assert.equal(out.run('JSON.stringify(Object.keys(BT_PANELS))'), '["broll-shots","broll-film","broll-upload"]');
  // Nothing saved, sent or tracked.
  const js = fs.readFileSync(root + '/script.js', 'utf8'), part = js.slice(js.indexOf('/* ---------- B-roll toolkit (Dec 2026)'), js.indexOf('function openTemplates()'));
  assert.ok(part.length > 1000); assert.doesNotMatch(part, /storageSet|localStorage|sessionStorage|fetch\(|uploadRequest|data-url/);
  console.log('PASS: B-roll toolkit: three resources for everyone, Wanted shots kept, drawings described, 24-shot checklist saves nothing, library untouched');
}

// Before you share (Dec 2026): "A thoughtful final check." grows into the last step of the learning path, in the
// Starter guide's dialog. The seven original questions lead their sections word for word, the same for everyone, and
// the 24-item checklist is a personal self-review that saves, sends and approves nothing.
{
  const fs = require('node:fs');
  const out = boot(undefined, false, new Map()), me = boot();
  out.run("openPanel('checklist')"); const h = out.html('#modal-body');
  assert.equal(out.run('title.textContent'), 'A thoughtful final check.');
  me.run("openPanel('checklist')"); assert.equal(me.html('#modal-body'), h); // members and non-members read the same check
  assert.equal(out.run("typeof info.checklist"), 'undefined'); // one check, not two
  // The original seven questions, word for word, each leading its section.
  const original = ['Is the idea clear, useful, and within your expertise?', 'Do you have permission to share the people, stories, and assets featured?', 'If a client’s registry, home or story appears, do you have their permission, with names and order details hidden?', 'Have you removed private family or client information?', 'Are captions, image descriptions, and text easy to read?', 'Are claims supported and any partnerships disclosed?', 'Has the team reviewed the content before publication?'];
  for (const q of original) assert.ok(h.includes(`<p class="bs-key"><strong>Key question</strong> ${q}</p>`) || h.includes(`<li>${q}</li>`) && /<div class="bs-key"><strong>Key questions<\/strong><ul>/.test(h), q);
  assert.equal((h.match(/class="bs-key"/g) || []).length, 5); // sections 1, 3 (three questions), 6, 7 and 9
  // Nine numbered sections and the checklist, each in the directory, each with a way back.
  const ids = ['bs-1', 'bs-2', 'bs-3', 'bs-4', 'bs-5', 'bs-6', 'bs-7', 'bs-8', 'bs-9', 'bs-check'];
  for (const id of ids) { assert.ok(h.includes(`id="${id}"`), id); assert.ok(h.includes(`data-sg-go="${id}"`), 'directory: ' + id); }
  assert.deepEqual([...h.matchAll(/<h3 id="bs-\d-t" tabindex="-1"><span class="sg-n">(\d)<\/span>/g)].map(m => +m[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal((h.match(/data-sg-go="bs-top"/g) || []).length, 10);
  // Wording swaps say it in words too; drawings are described; nothing from outside.
  assert.equal((h.match(/<div class="bs-swap">/g) || []).length, 6); assert.equal((h.match(/<span class="bs-k">Instead of<\/span>/g) || []).length, 4);
  for (const m of h.matchAll(/<svg [^>]*>/g)) assert.match(m[0], /role="img" aria-label="[^"]+"/);
  assert.equal((h.match(/<svg /g) || []).length, 12); // the background check, four readable-text pairs, three watches
  assert.equal((h.match(/<span class="sr-only">Do: <\/span>/g) || []).length, 4); assert.equal((h.match(/<span class="sr-only">Avoid: <\/span>/g) || []).length, 4);
  assert.doesNotMatch(h, /<img|https?:/);
  // The checklist: six groups of four, a count, a progress bar, Start over, Copy and a friendly note when all are ticked.
  const ck = h.slice(h.indexOf('id="bs-check"'));
  assert.equal((ck.match(/<input type="checkbox" data-sg-check/g) || []).length, 24);
  assert.deepEqual([...ck.matchAll(/<legend class="bt-legend">([^<]+)<\/legend>/g)].map(m => m[1]), ['Content', 'Accuracy and safety', 'Privacy and permissions', 'Presentation', 'Professionalism', 'Final review']);
  assert.match(ck, /<span data-sg-count>0<\/span> of 24 reviewed/); assert.match(ck, /data-sg-bar/); assert.match(ck, /data-sg-reset>Start over</); assert.match(ck, /data-bt-copy="share">Copy checklist</);
  assert.match(ck, /<p class="bs-done" data-sg-done role="status" hidden><strong>You’ve given your content a thoughtful final check!<\/strong> If any additional review or approval applies, make sure that’s complete before sharing\.<\/p>/);
  assert.match(ck, /finishing it isn’t an official approval or certification/); assert.match(ck, /If an item doesn’t apply to this post, tick it as reviewed/);
  const copy = out.run("btCopyText('share')"); assert.equal((copy.match(/^\[ \] /gm) || []).length, 24); assert.match(copy, /^Privacy and permissions$/m);
  // Connected to the rest of the learning path and the guidance it builds on; members' spaces named, not linked.
  for (const a of ['guide', 'broll-shots', 'broll-film', 'broll-upload', 'brand', 'guidelines']) assert.match(h, new RegExp(`data-action="${a}"`), a);
  assert.match(h, /<li aria-current="step"><strong>Before you share<\/strong>/);
  assert.doesNotMatch(h, /creatorCircle|ig\.me|disco\.co/);
  out.run("openPanel('guide')"); assert.match(out.html('#modal-body'), /data-action="checklist">Before you share<\/button>/); // the Starter guide's link stays
  out.run("openPanel('broll-film')"); assert.match(out.html('#modal-body'), /data-action="checklist">Before you share<\/button> check/);
  out.run("openPanel('brand')"); assert.match(out.html('#modal-body'), /data-action="checklist">Before you share<\/button> check/);
  assert.equal(out.run("toolkitItems().find(r => r.action === 'checklist').desc"), 'A thoughtful final check before you post'); assert.equal(out.run("PUBLIC_GUIDES.includes('checklist')"), true);
  assert.match(h, /<strong>Progress over perfection\. Intention over imitation\.<\/strong>/);
  // A self-review: no storage, requests or submissions.
  const js = fs.readFileSync(root + '/script.js', 'utf8'), part = js.slice(js.indexOf('/* ---------- Before you share (Dec 2026)'), js.indexOf('function openTemplates()'));
  assert.ok(part.length > 1000); assert.doesNotMatch(part, /storageSet|localStorage|sessionStorage|fetch\(|uploadRequest|clubRequest|data-action="(club-|upload)/);
  // Dec 2026 (Kristin's tips): one tip in section 7 on matching the call to action to the post's goal, framed as
  // something to try and compare, with no claim about how Instagram ranks posts.
  const s7 = h.slice(h.indexOf('id="bs-7"'), h.indexOf('id="bs-8"')); assert.match(s7, /<strong>Pick it for your goal<\/strong>[^<]*compare them in your Insights\./);
  assert.doesNotMatch(s7, /algorithm|reach new people|distribut/i);
  console.log('PASS: Before you share: seven questions kept, nine sections and a 24-item self-review, drawings described, same for everyone, nothing saved');
}

// A posted casting call's example link (Dec 10, 2026): content.callExamples by call id shows "Watch an example" on its card.
{
  const C = boot({ callExamples: { 'fx-call': 'https://www.instagram.com/reel/FIXTURE/' } }, false, new Map());
  C.run("liveCalls = [{ id: 'fx-call', title: 'Fixture call', audience: 'public', open: true, status: 'open', description: 'A made-up call.', steps: ['Film it'], questions: [], deadline: '' }, { id: 'fx-other', title: 'Other call', audience: 'public', open: true, status: 'open', steps: [], questions: [] }]");
  assert.equal(C.run("callProject(liveCalls[0]).exampleReelUrl"), 'https://www.instagram.com/reel/FIXTURE/');
  assert.equal(C.run("callProject(liveCalls[1]).exampleReelUrl"), ''); // only the call it names
  const D = boot({ callExamples: { 'fx-call': 'javascript:alert(1)' } }, false, new Map());
  D.run("liveCalls = [{ id: 'fx-call', title: 'Fixture call', open: true, steps: [], questions: [] }]"); assert.equal(D.run("callProject(liveCalls[0]).exampleReelUrl"), ''); // web links only
  const real = boot(undefined, false, new Map()).run("JSON.stringify(content.callExamples)");
  for (const u of Object.values(JSON.parse(real))) assert.match(u, /^https:\/\/www\.instagram\.com\/reel\//);
  console.log('PASS: posted casting calls: example link by call id, web links only');
}

// Meet the Squad, Part 2 after publication (Dec 11, 2026): the Reels page links the post, and the media sent in stays
// reachable from its Made by the Squad card, signed in only, through the same signed-in answer and dialog as before.
{
  const vid = (id, from, who) => ({ id, from, who, url: `https://drive.google.com/file/d/${id}/view`, sent: '2026-11-28T10:00:00Z', length: '0:05' });
  const SIGNED_IN = `castVideos = { ok:true, calls:[{ title:'Meet the Squad, Part 2: Pass the Toy', count:2, url:'https://drive.google.com/drive/folders/fxFolder0000000000000000001', videos:[${JSON.stringify(vid('1fxClipAAAAAAAAAAAAAAAAAAAAAA', 'Fixture One', 'aaaa1111bbbb2222'))}, ${JSON.stringify(vid('1fxClipBBBBBBBBBBBBBBBBBBBBBB', 'Fixture Two', 'cccc3333dddd4444'))}] }] }; castVideosState = 'done'; rerenderCastVideos();`;
  const part2 = h => h.split('<article').find(a => /Meet the Squad, Part 2: Pass the Toy/.test(a)) || '';
  // The Reels page: the live tracker row (Posted) picks up the title, the Watch link and the project
  const r = bootReal();
  r.run(`reelsData = buildReels([{title:'Pass the Toy - Fall Recruits', lead:'Kristin', prompt:'Intros passing the sunshine toy', deadline:'Friday 11/13', status:'POSTED', folderUrl:'https://drive.google.com/drive/folders/fxFolder0000000000000000002', row: 8}], true); reelsLive = true;`);
  const row = JSON.parse(r.run('JSON.stringify(reelsData[0])'));
  assert.equal(row.title, 'Meet the Squad, Part 2: Pass the Toy (Fall Recruits)'); assert.equal(row.status, 'posted');
  assert.equal(row.url, 'https://www.instagram.com/p/DgyB-c1ht5f/'); assert.equal(row.projectId, 'meet-the-squad-part-2');
  r.run(`reelsData = buildReels([{title:'Pass the Toy - Fall Recruits', lead:'Kristin', prompt:'', deadline:'Friday 11/13', status:''}], true)`); // the public copy's blank status
  assert.equal(r.run('reelsData[0].status'), 'posted'); assert.equal(r.run('reelsData[0].url'), 'https://www.instagram.com/p/DgyB-c1ht5f/');
  // Signed in: the card keeps a line to the media sent in; no other card gets one
  r.run(SIGNED_IN);
  const g = r.html('#project-gallery'), card = part2(g);
  assert.match(card, /<p class="quiet"><button type="button" class="text-button" data-action="cast-videos" data-project="meet-the-squad-part-2">View submissions \(2\)<\/button><\/p>/); // the real count, one compact link
  assert.doesNotMatch(card, /call-videos-peek|videos sent in/);
  assert.equal((g.match(/data-action="cast-videos"/g) || []).length, 1);
  r.run("openPanel('cast-videos',{project:'meet-the-squad-part-2'})"); let m = r.html('#modal-body');
  assert.match(m, /data-cast-videos-body/); assert.match(m, /Fixture One/); assert.match(m, /Fixture Two/);
  assert.doesNotMatch(m, /See the casting call|data-action="cast"/); // a finished call has no send flow
  assert.doesNotMatch(m, /data-cast-videos-refresh/); // coordinator tools stay with coordinators
  r.run("openCast('meet-the-squad-part-2', 1)"); assert.doesNotMatch(r.html('#modal-body'), /cast-form|Find the sunshine toy/);
  // Coordinator: the same card, the dialog with Refresh from Drive and the folder
  const c = bootReal(null, false, new Map([['totsquad-mentor-key', 'Coord-123'], ['totsquad-coordinator-code', 'Coord-123']]));
  c.run(SIGNED_IN); assert.match(part2(c.html('#project-gallery')), /data-action="cast-videos" data-project="meet-the-squad-part-2"/);
  c.run("openPanel('cast-videos',{project:'meet-the-squad-part-2'})"); m = c.html('#modal-body');
  assert.match(m, /data-cast-videos-refresh>Refresh from Drive/); assert.match(m, /href="https:\/\/drive\.google\.com\/drive\/folders\/fxFolder0000000000000000001"/);
  // Signed out: nothing, even with the public answer that names who sent footage
  const o = bootReal(undefined, false, new Map());
  o.run(`castVideos = { ok:true, public:true, calls:[{ title:'Meet the Squad, Part 2: Pass the Toy', count:2, videos:[{ from:'Fixture O.', who:'aaaa1111bbbb2222' }, { from:'Fixture T.', who:'cccc3333dddd4444' }] }] }; castVideosState = 'done'; rerenderCastVideos();`);
  assert.doesNotMatch(o.html('#project-gallery'), /call-videos|cast-videos|Fixture/);
  assert.match(part2(o.html('#project-gallery')), /Featuring Lindsay, Kaylee, Amy, Sarah, Kristin, Jessica, Lora, Melissa, Vi, Samantha, Atiba, Taylor/);
  // Its own cover, one file, used by the card and every Reels view; Part 1 keeps its cover
  assert.match(card, /<img src="images\/meet-the-squad-part-2\.jpg"/); assert.ok(fs.existsSync(root + '/images/meet-the-squad-part-2.jpg'));
  assert.match(g.split('<article').find(a => /<h3>Meet the Squad<\/h3>/.test(a)), /<img src="images\/meet-the-squad\.jpg"/);
  // Publication date (Dec 10) apart from the deadline (Nov 13), on the board, list, calendar and details; other Reels unchanged
  const D = bootReal(); D.run(`reelsData = buildReels([{title:'Pass the Toy', lead:'Kristin', prompt:'', deadline:'PAST DUE', status:'POSTED'}, {title:'Pass the Toy - Fall Recruits', lead:'Kristin', prompt:'', deadline:'Friday 11/13', status:'POSTED', row: 8}], true); reelsLive = true;`);
  const p2 = JSON.parse(D.run('JSON.stringify(reelsData[1])')), p1 = JSON.parse(D.run('JSON.stringify(reelsData[0])'));
  assert.equal(p2.posted, '2026-12-10'); assert.equal(p2.date, '2026-11-13'); assert.equal(p2.image, 'images/meet-the-squad-part-2.jpg');
  assert.equal(p1.posted, ''); assert.equal(p1.date, '2026-09-26'); assert.equal(p1.image, 'images/meet-the-squad.jpg');
  D.run("reelsView='board'; renderReels()"); let v = D.html('#reels-view');
  assert.match(v, /Fall Recruits\)<\/strong>\s*<span class="reel-card-meta">Kristin · <span>Posted Dec 10<\/span>/);
  assert.match(v, /\(Pass the Toy\)<\/strong>\s*<span class="reel-card-meta">Kristin · <span class="">Sep 26<\/span>/); // unchanged
  assert.ok(v.indexOf('Fall Recruits') < v.indexOf('(Pass the Toy)')); // newest post first
  D.run("reelsView='list'; renderReels()"); v = D.html('#reels-view');
  assert.match(v, /<time datetime="2026-12-10"><b>Dec<\/b>10<\/time><span class="reel-line-text"><strong>Meet the Squad, Part 2: Pass the Toy \(Fall Recruits\)<\/strong><span>Led by Kristin · Posted Dec 10<\/span>/);
  assert.match(v, /<time datetime="2026-09-26">/);
  D.run("reelsView='calendar'; reelsMonth = new Date(2026, 11, 1); renderReels()"); v = D.html('#reels-view');
  assert.match(v, /<h3>Due and posted in December<\/h3><ul><li>[\s\S]*?Fall Recruits[\s\S]*?<span>Posted Dec 10<\/span>/);
  D.run("reelsMonth = new Date(2026, 10, 1); renderReels()"); assert.doesNotMatch(D.html('#reels-view'), /Fall Recruits/); // not on its deadline
  D.run("reelsMonth = new Date(2026, 8, 1); renderReels()"); assert.match(D.html('#reels-view'), /<h3>Due in September<\/h3>[\s\S]*?\(Pass the Toy\)/);
  D.run("openReel(reelsData[1].id)"); v = D.html('#modal-body');
  assert.match(v, /<span>Posted December 10, 2026 · was due Friday, November 13<\/span>/); assert.match(v, /<img class="reel-detail-art" src="images\/meet-the-squad-part-2\.jpg"/);
  assert.match(v, /href="https:\/\/www\.instagram\.com\/p\/DgyB-c1ht5f\/"[^>]*>Watch/);
  D.run("openReel(reelsData[0].id)"); assert.match(D.html('#modal-body'), /<span>Posted September 26<\/span>/); // unchanged
  assert.ok(validate({ ...loadReal(), contentCalendar: [{ title: 'x', status: 'posted', posted: '12/10' }] }).some(e => /posted/.test(e)));
  console.log('PASS: Meet the Squad, Part 2 published: Reels row, Made by the Squad card, media sent in signed in only');
}

// Video pitches, Phase 1 (Dec 2026): an optional video on a shared idea. A small label on cards (no player), a Watch the
// pitch line beside the written concept, the presenter kept apart from who suggested it, the optional block on the
// form (500 MB, one video), the words saved first, and the same upload with Retry. Private projects: never.
(async () => {
  const me = boot(); // Taylor Vanbrook (claim Taylor), signed in
  const PF = '1PitchFixtureAbCdEfGhIjKlMnOpQr', PF2 = '1PitchFixtureZyXwVuTsRqPoNmLkJi';
  const fold = { id: 'fold', title: 'Stroller fold race', series: 'reels', stage: 'idea', summary: 'Who folds fastest?', credit: ['Taylor'], date: '2026-12-01', videoPitch: { file: PF, by: 'Lora Park', length: '0:48', added: '2026-12-15T18:00:00Z', mine: false } };
  const hers = { id: 'hers', title: 'Car seat myths', series: 'reels', stage: 'idea', summary: 'Three myths.', credit: ['Kristin'], date: '2026-12-02' };
  const led = { id: 'led', title: 'Registry roast', series: 'reels', stage: 'idea', summary: 'Gentle roasting.', credit: ['Kristin'], lead: 'Taylor Vanbrook', date: '2026-12-03' };
  const priv = { id: 'priv', title: 'Secret swap', visibility: 'private', role: 'owner', stage: 'idea', summary: 'Shh.', credit: ['Taylor'], team: { owner: { name: 'Taylor Vanbrook' }, members: [], invites: [] }, videoPitch: { file: PF2, by: 'Taylor' } };
  me.run(`liveIdeas = ${JSON.stringify([fold, hers, led, priv])}; ideasState = 'done'; privateOpen = true; pitchesOpen = true; renderIdeas()`);
  // Cards: a small label on the one with a pitch, inside the card (it opens the idea); never a player or a second button.
  const grid = me.html('#idea-grid'); assert.equal((grid.match(/class="vp-chip"/g) || []).length, 1);
  assert.match(grid, /data-id="fold">[\s\S]*?<span class="vp-chip"><span aria-hidden="true">▶<\/span> Watch the pitch<\/span>/); assert.doesNotMatch(grid, /data-watch|<iframe|<video/);
  // The idea: Watch the pitch beside the written concept; who presents it, apart from who suggested it; nothing loads yet.
  me.run("openIdea('fold')"); let b = me.html('#modal-body');
  assert.match(b, /<p class="lede">Who folds fastest\?<\/p>\s*<p class="vp-line"><button type="button" class="button secondary vp-watch" data-watch="1PitchFixtureAbCdEfGhIjKlMnOpQr" data-watch-title="Video pitch: Stroller fold race" data-watch-idea="fold"><span aria-hidden="true">▶<\/span> Watch the pitch<\/button><span class="vp-meta">0:48 · Presented by Lora Park<\/span><\/p>/);
  assert.match(b, /Original concept · Suggested by Taylor/); assert.doesNotMatch(b, /<iframe/);
  // Watch: Drive's player in the same dialog, with the way back to the idea.
  me.run("openPlayer.idea = 'fold'; openPlayer('1PitchFixtureAbCdEfGhIjKlMnOpQr', 'Video pitch: Stroller fold race')"); b = me.html('#modal-body');
  assert.match(b, /<iframe src="https:\/\/drive\.google\.com\/file\/d\/1PitchFixtureAbCdEfGhIjKlMnOpQr\/preview"/); assert.match(b, /data-action="idea" data-id="fold">Back to the idea<\/button>/);
  // No pitch: someone who can't manage it sees nothing; the creator or lead sees "Add a video pitch".
  me.run("openIdea('hers')"); assert.doesNotMatch(me.html('#modal-body'), /vp-line|video pitch/i);
  me.run("openIdea('led')"); assert.match(me.html('#modal-body'), /<p class="vp-line"><button type="button" class="text-button" data-action="idea-edit" data-id="led">Add a video pitch<\/button>/);
  // A private project never shows one, even if one arrived.
  me.run("openIdea('priv')"); assert.doesNotMatch(me.html('#modal-body'), /Watch the pitch|vp-line|1PitchFixtureZy/); assert.equal(me.run("hasPitch(findIdea('priv'))"), false);
  // The form: Taylor's wording, one video, 500 MB, the tip; hidden (with a note) when keeping it private.
  me.ctx.document.getElementById = () => null; me.el('#ie-title').focus = () => {};
  me.run("openIdeaEdit('')"); let f = me.html('#modal-body');
  assert.match(f, /<fieldset class="vp-block" id="ie-vp">\s*<legend>Add a video pitch <span class="quiet">\(optional\)<\/span><\/legend>\s*<p class="vp-intro">Have an idea that’s easier to explain out loud\? Record a quick video telling the Squad what you’re imagining\. You can talk to the camera, demonstrate a transition or walk us through your creative concept\. No editing necessary!<\/p>/);
  assert.match(f, /<input id="vp-file" type="file" accept="video\/\*">/); assert.doesNotMatch(f, /id="vp-file"[^>]*multiple/); assert.match(f, /One video, up to 500 MB\. It uploads when you save\./);
  assert.match(f, /Aim for 30 to 90 seconds\./); assert.match(f, /Your written concept stays the main description/);
  // Before choosing a file: who can see it, in Taylor's words. Nothing on the page calls a pitch private or members-only.
  assert.match(f, /<p class="vp-intro">[^<]*<\/p>\s*<p class="vp-notice">Video pitches are intended for sharing with the Squad\. Anyone who receives a forwarded video link may also be able to view and download the recording\. Only upload content you’re comfortable sharing\.<\/p>/);
  assert.ok(f.indexOf('vp-notice') < f.indexOf('id="vp-file"'));
  const said = JSON.stringify(me.run('content.videoPitch')) + me.run('PITCH_PRIVATE + PITCH_PENDING');
  assert.doesNotMatch(said.replace(/aren’t available for private projects yet, to keep your project’s work private/, '').replace(/private conversations/, ''), /private|members only|members-only|secure|restricted/i); assert.match(f, /id="ie-vp-off" hidden>Video pitches aren’t available for private projects yet/);
  assert.ok(f.indexOf('id="ie-vp"') < f.indexOf('id="ie-save"')); assert.ok(f.indexOf('id="ie-summary"') < f.indexOf('id="ie-vp"')); // the written concept comes first
  me.run("openIdeaEdit('', { vis: 'private' })"); f = me.html('#modal-body'); assert.match(f, /<fieldset class="vp-block" id="ie-vp" hidden>/); assert.match(f, /id="ie-vp-off">Video pitches aren’t available/);
  me.run("openIdeaEdit('', { base: 'fold' })"); assert.doesNotMatch(me.html('#modal-body'), /id="ie-vp"/); // Work on this privately: never
  me.run("openIdeaEdit('priv')"); assert.doesNotMatch(me.html('#modal-body'), /id="ie-vp"/);
  me.run("openIdeaEdit('fold')"); f = me.html('#modal-body'); // has one: who's in it, Replace and Remove; the picker waits behind Replace
  assert.match(f, /<legend>Video pitch <span class="quiet">\(optional\)<\/span><\/legend>/); assert.match(f, /0:48 · presented by Lora Park · added Dec 15/); assert.match(f, /data-vp-replace>Replace<\/button><button class="text-button" type="button" data-vp-remove>Remove/);
  assert.match(f, /<div id="vp-pick" hidden>/); assert.match(f, /Choose the new video/);
  // Signed out: no form at all.
  const out = boot(undefined, false, new Map()); out.run("openIdeaEdit('')"); assert.doesNotMatch(out.html('#modal-body'), /vp-block/);
  // Switched off on the server (VIDEO_PITCHES): no block and no "Add a video pitch"; adding and editing ideas are as before.
  me.run("pitchesOpen = false; openIdeaEdit('led')"); assert.doesNotMatch(me.html('#modal-body'), /vp-block|ie-vp/); assert.match(me.html('#modal-body'), /id="ie-save"/);
  me.run("openIdea('led')"); assert.doesNotMatch(me.html('#modal-body'), /Add a video pitch/); me.run('pitchesOpen = true');
  // Checks: videos only, up to 500 MB; one video at a time (a new choice replaces the last).
  assert.equal(me.run("pitchCheck({ name: 'a.jpg', type: 'image/jpeg', size: 10 })"), 'Choose a video file.');
  assert.match(me.run("pitchCheck({ name: 'a.mov', type: 'video/quicktime', size: 501 * 1024 * 1024 })"), /500 MB/); assert.equal(me.run("pitchCheck({ name: 'a.mov', type: 'video/quicktime', size: 80 * 1024 * 1024 })"), '');
  assert.equal(me.run("uploadCheck({ name: 'a.mov', type: 'video/quicktime', size: 1.5 * 1024 ** 3 })"), ''); // other uploads keep 2 GB
  me.run("pickOf('vp').items = []; pickOf('vp').conf.single = true; addPicks('vp', [{ name: 'one.mov', type: 'video/quicktime', size: 5 }, { name: 'two.mov', type: 'video/quicktime', size: 6 }], pitchCheck)");
  assert.deepEqual(JSON.parse(me.run("JSON.stringify(pickOf('vp').items.map(x => x.file.name))")), ['two.mov']);
  // Sending: start (kind, idea, 500 MB-checked), the same Drive upload, then attach with that upload's token and file. Never upload-done.
  const sent = []; me.ctx.__sent = sent; let attachReply = { ok: true, idea: { ...led, videoPitch: { file: PF, by: 'Taylor Vanbrook', length: '0:51', mine: true } } };
  me.ctx.__attach = () => attachReply;
  me.run(`uploadRequest = async p => { __sent.push(p); if (p.action === 'video-pitch-start') return { ok: true, uploadUrl: 'https://upload.example/s' + __sent.length, token: 'tok' + __sent.length }; if (p.action === 'video-pitch-attach') return __attach(); return { ok: true }; };
    putFile = async (url, file, onP) => { onP(0.5); onP(1); return '1DriveFileFixture0000000000001'; };`);
  me.run("pickOf('vp').items = []; pickOf('vp').busy = false; addPicks('vp', [{ name: 'pitch.mov', type: 'video/quicktime', size: 40 * 1024 * 1024 }], pitchCheck)");
  let r = await me.run("sendVideoPitch('idea', 'led')");
  assert.deepEqual(sent.map(x => x.action), ['video-pitch-start', 'video-pitch-attach']);
  assert.equal(sent[0].kind, 'idea'); assert.equal(sent[0].id, 'led'); assert.equal(sent[0].size, 40 * 1024 * 1024); assert.equal(sent[0].type, 'video/quicktime');
  assert.deepEqual([sent[1].token, sent[1].fileId], ['tok1', '1DriveFileFixture0000000000001']); assert.equal(r.idea.videoPitch.by, 'Taylor Vanbrook');
  assert.equal(me.run("pickOf('vp').items.length"), 0);
  // It uploaded but couldn't be linked: nothing is sent twice; the next try only links it.
  sent.length = 0; attachReply = { ok: false, error: 'Drive didn’t make the video playable yet. Try again in a minute.' };
  me.run("addPicks('vp', [{ name: 'pitch.mov', type: 'video/quicktime', size: 40 * 1024 * 1024 }], pitchCheck)");
  r = await me.run("sendVideoPitch('idea', 'led')"); assert.match(r.failed, /playable yet/); assert.equal(me.run("pickOf('vp').items[0].state"), 'uploaded');
  attachReply = { ok: true, idea: { ...led } }; sent.length = 0; r = await me.run("sendVideoPitch('idea', 'led')"); assert.ok(r.idea); assert.deepEqual(sent.map(x => x.action), ['video-pitch-attach']);
  // An expired upload starts a fresh one next time; a failed upload keeps its row with Retry, and the words are never lost.
  sent.length = 0; attachReply = { ok: false, error: 'That upload has expired. Choose the video again.' };
  me.run("addPicks('vp', [{ name: 'pitch.mov', type: 'video/quicktime', size: 40 * 1024 * 1024 }], pitchCheck)"); r = await me.run("sendVideoPitch('idea', 'led')");
  assert.match(r.failed, /expired/); assert.equal(me.run("pickOf('vp').items[0].state"), 'failed'); assert.equal(me.run("pickOf('vp').items[0].url"), '');
  attachReply = { ok: true, idea: { ...led } }; sent.length = 0; r = await me.run("sendVideoPitch('idea', 'led')"); assert.deepEqual(sent.map(x => x.action), ['video-pitch-start', 'video-pitch-attach']);
  me.run("putFile = async () => { throw new Error('network'); }"); sent.length = 0; me.run("addPicks('vp', [{ name: 'pitch.mov', type: 'video/quicktime', size: 40 * 1024 * 1024 }], pitchCheck)");
  r = await me.run("sendVideoPitch('idea', 'led')"); assert.match(r.failed, /Upload stopped/); assert.match(me.html('#vp-list'), /data-pick-retry="vp"/);
  assert.ok(!sent.some(x => x.action === 'upload-done')); assert.equal(me.run("pickOf('vp').target"), 'led');
  const src = fs.readFileSync(root + '/script.js', 'utf8');
  // It uploaded but didn't link: the row says Uploaded (no Retry), so the message points to the button that does retry (Dec 15 real-Drive test).
  assert.match(src, /status\.textContent = `Your idea is saved\. The video pitch didn’t go through: \$\{sent\.failed\} Save changes to try again\.`/);
  assert.match(src, /status\.textContent = `Your casting call is saved\. The video pitch didn’t go through: \$\{sent\.failed\} Save changes to try again\.`/);
  assert.doesNotMatch(src, /didn’t go through: \$\{sent\.failed\} Use Retry/);
  assert.match(src, /if \(key === 'vp'\) retryVideoPitch\(\);/); // Retry on the row sends the pitch again, not another upload form
  assert.match(src, /if \(wantPitch\) \{ \/\/ the words are saved; now the video/); assert.ok(src.indexOf("const res = await ideaRequest({ action:'idea-save', name, idea });") < src.indexOf('const sent = await sendVideoPitch(\'idea\', res.idea.id);'));
  console.log('PASS: video pitches (ideas): card label, Watch the pitch beside the concept, presenter apart from creator, the optional form block, 500 MB, one video, words first, Retry; never on private projects');
})().catch(e => { console.error(e); process.exit(1); });

// Video pitches, Phase 2 (Dec 2026): a casting call's host explains it. Three purposes, three labels (Watch the pitch,
// Watch an example, what was sent in); members only; the call form offers the idea's pitch only to the person in it.
(async () => {
  const me = boot(); me.ctx.document.getElementById = () => null; me.run(fs.readFileSync(root + '/club.js', 'utf8'));
  const PF = '1PitchFixtureAbCdEfGhIjKlMnOpQr', EX = '1ExampleFixtureAbCdEfGhIjKlMnOp';
  me.run(`liveIdeas = [{ id:'fold', title:'Stroller fold race', stage:'casting', series:'reels', credit:['Taylor Vanbrook'], videoPitch:{ file:'${PF}', by:'Taylor Vanbrook', length:'0:48', mine:true } },
      { id:'hers', title:'Car seat myths', stage:'idea', series:'reels', credit:['Taylor Vanbrook'], lead:'Lora Park', videoPitch:{ file:'${PF}', by:'Lora Park', length:'0:30', mine:false } }];
    content.projects = (content.projects || []); liveCalls = [{ id:'k1', title:'Fold race call', audience:'network', description:'Fastest fold wins.', instructions:'Film one fold.', steps:['Film one fold.'], questions:[], deadline:'', lead:'Taylor', open:true, status:'open', mine:true, ideaId:'fold',
      videoPitch:{ file:'${PF}', by:'Taylor Vanbrook', length:'0:48', mine:true } }, { id:'k2', title:'No pitch call', audience:'network', description:'x', instructions:'Film it.', steps:['Film it.'], questions:[], deadline:'', lead:'Riley', open:true, status:'open', mine:false }];
    content.callExamples = {}; pitchesOpen = true; renderCasting();`);
  // The card: Watch the pitch next to (and apart from) the example; a call without one shows nothing extra.
  let h = me.html('#casting-projects');
  assert.match(h, /<button class="text-button" type="button" data-watch="1PitchFixtureAbCdEfGhIjKlMnOpQr" data-watch-title="Video pitch: Fold race call" data-watch-call="k1"><span aria-hidden="true">▶<\/span> Watch the pitch<\/button>/);
  assert.equal((h.match(/Watch the pitch/g) || []).length, 1); assert.doesNotMatch(h, /<iframe|<video/);
  // The dashboard's call list (club.js) shows the same button.
  me.run('castAll = true'); assert.match(me.run("castingCard()"), /data-watch-call="k1"><span aria-hidden="true">▶<\/span> Watch the pitch/); // with every call showing
  // Inside the call: beside the written instructions, with who's in it.
  me.run("openCast('k1')"); h = me.html('#modal-body');
  assert.match(h, /<p>Fastest fold wins\.<\/p><p class="vp-line"><button class="button secondary" type="button" data-watch="1PitchFixtureAbCdEfGhIjKlMnOpQr"[^>]*data-watch-call="k1">[\s\S]*?Watch the pitch<\/button><span class="vp-meta">0:48 · Presented by Taylor Vanbrook<\/span><\/p>/);
  me.run(`openPlayer.call = 'k1'; openPlayer('${PF}', 'Video pitch: Fold race call')`); assert.match(me.html('#modal-body'), /data-action="cast" data-project="k1">Back to the casting call<\/button>/);
  // The example stays the example: its own label, its own button.
  me.run(`liveCalls[0].exampleVideo = '${EX}'; content.callExamples = {}; renderCasting()`);
  const ex = me.run(`exampleButton(Object.assign(callProject(liveCalls[0]), { exampleVideo: '${EX}' }))`); assert.match(ex, />Watch an example</); assert.doesNotMatch(ex, /pitch/i);
  // Signed out: never a pitch, even if one were in the data.
  const out = boot(undefined, false, new Map()); out.run(`liveCalls = [{ id:'k1', title:'Fold race call', audience:'public', description:'x', instructions:'Film it.', steps:['Film it.'], questions:[], deadline:'', lead:'Taylor', videoPitch:{ file:'${PF}', by:'Taylor' } }]; renderCasting(); openCast('k1')`);
  assert.doesNotMatch(out.html('#casting-projects') + out.html('#modal-body'), /Watch the pitch|1PitchFixture/);
  assert.match(out.html('#casting-projects'), /data-action="cast" data-project="k1"/); // signed-out participation is unchanged
  // The form, from an idea whose pitch is mine: the three choices, "use" first; the picker waits for "upload".
  me.run("openCallForm('', 'fold')"); h = me.html('#modal-body');
  assert.match(h, /<div id="cf-vp-slot"><fieldset class="vp-block" id="cf-vp">\s*<legend>Add a video pitch <span class="quiet">\(optional\)<\/span><\/legend>/);
  assert.deepEqual([...h.matchAll(/name="vp-use" value="(\w+)"( checked)?/g)].map(m => m[1] + (m[2] ? '*' : '')), ['reuse*', 'upload', 'none']);
  assert.match(h, /Use the video pitch from “Stroller fold race”<\/strong>0:48 · presented by you/); assert.match(h, /<div id="vp-pick" hidden>/);
  assert.match(h, /Tell the Squad about this casting call in your own words!/);
  // From an idea whose pitch is someone else's: no reuse, an honest note, and the picker for your own.
  me.run("openCallForm('', 'hers')"); h = me.html('#modal-body');
  assert.doesNotMatch(h, /name="vp-use"/); assert.match(h, /has a video pitch presented by Lora Park\. Only they can use it for a casting call/); assert.match(h, /<div id="vp-pick">/);
  // Editing a call that has one: Replace and Remove, like ideas.
  assert.match(h, /<p class="vp-notice">Video pitches are intended for sharing with the Squad\./);
  me.run("pitchesOpen = false; openCallForm('', 'fold')"); assert.match(me.html('#modal-body'), /<div id="cf-vp-slot"><\/div>/); me.run('pitchesOpen = true'); // switched off: posting a call is as before
  me.run("openCallForm('k1')"); h = me.html('#modal-body'); assert.match(h, /<legend>Video pitch <span class="quiet">\(optional\)<\/span><\/legend>/); assert.match(h, /0:48 · presented by Taylor Vanbrook/); assert.match(h, /data-vp-remove>Remove/);
  // Sending for a call uses kind "call", and Retry remembers which.
  const sent = []; me.ctx.__sent = sent;
  me.run(`uploadRequest = async p => { __sent.push(p); if (p.action === 'video-pitch-start') return { ok: true, uploadUrl: 'https://upload.example/s', token: 'tokC' }; if (p.action === 'video-pitch-attach') return { ok: true, call: Object.assign({}, liveCalls[1], { videoPitch: { file: '${PF}', by: 'Taylor Vanbrook', mine: true } }) }; return { ok: true }; };
    putFile = async () => '1DriveFileFixture0000000000002'; pickOf('vp').items = []; pickOf('vp').busy = false; addPicks('vp', [{ name: 'p.mov', type: 'video/quicktime', size: 1024 }], pitchCheck);`);
  const r = await me.run("sendVideoPitch('call', 'k2')"); assert.equal(r.ok, true); assert.equal(r.call.videoPitch.file, PF);
  assert.deepEqual(sent.map(x => [x.action, x.kind || '', x.id || '']), [['video-pitch-start', 'call', 'k2'], ['video-pitch-attach', '', '']]);
  assert.equal(me.run("pickOf('vp').kind"), 'call');
  const src = fs.readFileSync(root + '/script.js', 'utf8');
  assert.match(src, /if \(wantReuse\) \{ let r2; try \{ r2 = await ideaRequest\(\{ action: 'video-pitch-reuse', id: res\.call\.id \}\)/); // after the call is saved
  assert.ok(src.indexOf("const res = await ideaRequest({ action:'call-save', call });") < src.indexOf("const sent = await sendVideoPitch('call', res.call.id);"));
  console.log('PASS: video pitches (casting calls): Watch the pitch apart from the example, members only, the three choices for the person in the video, kind call, words first');
})().catch(e => { console.error(e); process.exit(1); });

// Made by the Squad (Dec 23, 2026): Reels coordinators add in the app join the built-in ones, signed in or out; the
// Coordinator tools tab lists, adds, edits, hides and shows them. Made-up Reels and covers only.
(async () => {
  const cover = 'data:image/jpeg;base64,' + 'QUFB'.repeat(50);
  const live = [
    { id: 'm-1', title: 'Fixture <Reel>', url: 'https://www.instagram.com/reel/FixtureReel01/', description: 'A made-up Reel.', featuring: ['Ana', 'Bo'], cover },
    { id: 'm-2', title: 'Already built in', url: 'https://www.instagram.com/p/DhBP-FhxY2n/', description: '', featuring: [], cover: '' }, // What Happens in the Baby Concierge
    { id: 'm-3', title: 'Not Instagram', url: 'https://example.com/reel/x/', description: '', featuring: [], cover: '' },
    { id: 'm-4', title: ' ', url: 'https://www.instagram.com/reel/FixtureReel04/', description: '', featuring: [], cover: '' },
    { id: 'm-5', title: 'Bad cover', url: 'https://www.instagram.com/reel/FixtureReel05/', description: '', featuring: [], cover: 'data:image/svg+xml;base64,PHN2Zz4=' }
  ];
  for (const signedIn of [false, true]) {
    const T = boot(undefined, false, signedIn ? undefined : new Map());
    const urls = []; T.ctx.fetch = async u => { urls.push(String(u)); return { json: async () => ({ ok: true, reels: live }) }; };
    T.run("content.uploadEndpoint = 'https://script.google.com/macros/s/AKfyc-test_789/exec'; madeState = 'idle'; renderGallery()");
    const before = (T.html('#project-gallery').match(/<article/g) || []).length;
    await T.run('loadMade()');
    assert.match(urls[0], /\?action=made$/); // no key: the published Reels are public
    const g = T.html('#project-gallery'), cards = g.split('<article').slice(1);
    assert.equal(cards.length, before + 2, 'two new cards: the fixture and the bad-cover one'); // twin, non-Instagram and untitled are left out
    const card = cards.find(c => c.includes('Fixture &lt;Reel&gt;'));
    assert.ok(card); assert.doesNotMatch(g, /Fixture <Reel>/);
    assert.ok(card.includes(cover)); assert.match(card, /Featuring Ana, Bo/); assert.match(card, /href="https:\/\/www\.instagram\.com\/reel\/FixtureReel01\/"[^>]*>Watch ↗/);
    assert.match(card, /data-action="reel-share" data-project="made-m-1"/);
    assert.ok(cards.indexOf(card) >= before); // after the built-in Reels
    const bad = cards.find(c => c.includes('Bad cover')); assert.doesNotMatch(bad, /svg\+xml|data:image/); assert.doesNotMatch(bad, /<img/);
    assert.equal(cards.filter(c => c.includes('DhBP-FhxY2n')).length, 1); assert.doesNotMatch(g, /Already built in/); // a Reel already built in isn't shown twice
    // Loading again replaces the live Reels rather than adding them twice.
    T.run("madeState = 'idle'"); await T.run('loadMade()'); assert.equal((T.html('#project-gallery').match(/<article/g) || []).length, before + 2);
    // A failed read leaves the built-in Reels as they are.
    const F = boot(undefined, false, signedIn ? undefined : new Map()); F.ctx.fetch = async () => { throw new Error('offline'); };
    F.run("content.uploadEndpoint = 'https://script.google.com/macros/s/AKfyc-test_789/exec'; madeState = 'idle'; renderGallery()"); const was = F.html('#project-gallery');
    await F.run('loadMade()'); assert.equal(F.html('#project-gallery'), was); assert.equal(F.run('madeState'), 'failed');
  }
  // Covers: only small JPEG image data, files in images/ or web addresses.
  const I = boot();
  assert.equal(I.run(`imageUrl('${cover}')`), cover);
  assert.equal(I.run("imageUrl('data:image/png;base64,AAAA')"), '');
  assert.equal(I.run(`imageUrl('data:image/jpeg;base64,' + 'A'.repeat(46000))`), '');
  assert.equal(I.run("imageUrl('data:image/jpeg;base64,AA\"><script>')"), '');

  // Coordinator tools: the tab, its list, the form, hide and show.
  const C = boot(); C.run(fs.readFileSync(root + '/club.js', 'utf8'));
  C.run(`coord = { applications:[], members:[], briefs:[], submissions:[], participation:[], calls:[], settings:{ requiredPosts:1, requiredStories:1 }, analytics:{}, current:'',
    made:[{ id:'m-1', status:'Published', title:'Fixture <Reel>', url:'https://www.instagram.com/reel/FixtureReel01/', description:'', featuring:['Ana'], posted:'2026-12-23', cover:'${cover}', updatedBy:'Taylor' },
          { id:'m-2', status:'Hidden', title:'Hidden one', url:'https://www.instagram.com/reel/FixtureReel02/', description:'', featuring:[], posted:'', cover:'', updatedBy:'Sarah' }] };
    coordTab = 'made'; madeDraft = null; renderCoord();`);
  let h = C.html('#modal-body');
  assert.match(h, /data-coord-tab="made"[^>]*>Made by the Squad/);
  assert.match(h, /data-coord-made-new>Add a published Reel/);
  assert.match(h, /Fixture &lt;Reel&gt;/); assert.doesNotMatch(h, /Fixture <Reel>/);
  assert.match(h, /On the page<\/span>/); assert.match(h, /Hidden<\/span>/);
  assert.match(h, /data-coord-made="hide" data-id="m-1">Hide/); assert.match(h, /data-coord-made="show" data-id="m-2">Show/);
  assert.match(h, /Posted Dec 23 · Featuring Ana · updated by Taylor/); assert.match(h, /No credits yet/);
  assert.doesNotMatch(h, /Delete/); // nothing is deleted
  C.run(`madeDraft = {}; renderCoord();`); h = C.html('#modal-body');
  assert.match(h, /data-coord-form="made"/); assert.match(h, /Add to Made by the Squad/);
  for (const n of ['url', 'title', 'description', 'featuring', 'posted']) assert.match(h, new RegExp(`name="${n}"`), n);
  assert.match(h, /type="file" accept="image\/jpeg,image\/png,image\/webp" data-made-cover/); assert.doesNotMatch(h, /made-cover-preview/);
  C.run(`madeDraft = { ...coord.made[0] }; renderCoord();`); h = C.html('#modal-body');
  assert.match(h, /Edit “Fixture &lt;Reel&gt;”/); assert.match(h, /value="Ana"/); assert.match(h, /Leave it empty to keep the cover it has/); assert.match(h, /class="made-cover-preview"/);
  // The other tabs still render.
  for (const tab of ['applications', 'roster', 'briefs', 'calls', 'content', 'participation', 'settings']) { C.run(`madeDraft = null; coordTab = '${tab}'; renderCoord();`); assert.ok(C.html('#modal-body').length > 100, tab); }
  console.log('PASS: Made by the Squad: Reels coordinators add join the built-in ones for everyone, no twins, safe covers; the Coordinator tools tab');
})().catch(e => { console.error(e); process.exit(1); });

// One name and one face per person (Dec 27, 2026): short names saved on older records show as the person's full name
// when exactly one known person fits; the yearbook portrait is their face. Fictional people only.
(async () => {
  const lib = { ok: true, photos: [
    { id: 'sc-0000000000a1', by: 'Robin Vale', portrait: true, category: 'meet-the-squad' },
    { id: 'sc-0000000000a2', by: 'Jordan Ames', portrait: true, category: 'meet-the-squad' },
    { id: 'sc-0000000000a3', by: 'Jordan Avila', portrait: true, category: 'meet-the-squad' },
    { id: 'sc-0000000000a4', by: 'Robin Vale', portrait: false, category: 'squad-cup' } ] };
  const face = 'data:image/jpeg;base64,' + 'RkFDRQ=='.repeat(4);
  const T = boot(); const asked = [];
  const noPhotoPage = X => { const q = X.ctx.document.querySelector; X.ctx.document.querySelector = s => s === '#photo-grid' ? null : q(s); X.ctx.CSS = { escape: String }; }; // the main page, not the Photo Bucket (CSS: as in a browser)
  noPhotoPage(T);
  T.ctx.fetch = async u => { u = String(u); asked.push(u);
    if (/action=photo-library/.test(u)) return { json: async () => lib };
    if (/action=photo-thumbs/.test(u)) return { json: async () => ({ ok: true, thumbs: { 'sc-0000000000a1': face } }) };
    return { json: async () => ({ ok: false }) }; };
  T.run("content.uploadEndpoint = 'https://script.google.com/macros/s/AKfyc-test_789/exec'; facesState = 'idle'");
  await T.run('loadFaces()');
  // Names: a short name becomes the full name only when one person fits; full names and unknown names stay as they are.
  assert.equal(T.run("fullName('Robin V.')"), 'Robin Vale');
  assert.equal(T.run("fullName('Robin')"), 'Robin'); // a first name alone is never matched to a portrait (nicknames)
  T.run("squadClaims = [{ claimed: 'Robin', name: 'Robin Vale' }, { claimed: 'Rob', name: 'Robert Vale' }]");
  assert.equal(T.run("fullName('Robin')"), 'Robin Vale'); // ...only to the person who claimed it
  assert.equal(T.run("fullName('Rob')"), 'Robert Vale');
  assert.equal(T.run("fullName('Robin Va.')"), 'Robin Vale');
  assert.equal(T.run("fullName('Jordan A.')"), 'Jordan A.'); // two people fit: never a guess
  assert.equal(T.run("fullName('Jordan Am.')"), 'Jordan Ames');
  assert.equal(T.run("fullName('Jordan')"), 'Jordan');
  assert.equal(T.run("fullName('Rob V.')"), 'Rob V.'); // "Robert Vale" claimed "Rob", but a short name matches the first name as written
  assert.equal(T.run("fullName('Robin Smith')"), 'Robin Smith'); // a full name is never changed
  assert.equal(T.run("fullName('Casey Q.')"), 'Casey Q.');
  assert.equal(T.run("personLabel('Robin V.')"), 'Robin Vale');
  // The feed: "Robin V." and "Robin Vale" read the same, with Robin's yearbook face.
  T.run(`activityItems = [{ when: new Date().toISOString(), type: 'edit', who: 'Robin V.', what: 'updated “A”', link: '' },
    { when: new Date().toISOString(), type: 'post', who: 'Robin Vale', what: 'shared a feed post', link: '' },
    { when: new Date().toISOString(), type: 'edit', who: 'Jordan A.', what: 'updated “B”', link: '' },
    { when: new Date().toISOString(), type: 'brief', who: '', what: 'New brief: “C”', link: '' }]; renderActivity();`);
  await new Promise(r => setTimeout(r, 20)); T.run('renderActivity()');
  const feed = T.html('#activity-list');
  assert.equal((feed.match(/<strong>Robin Vale<\/strong>/g) || []).length, 2); assert.doesNotMatch(feed, /Robin V\.</);
  assert.match(feed, /<strong>Jordan A\.<\/strong>/);
  assert.equal((feed.match(/class="activity-icon face"[^>]*><img src="data:image\/jpeg;base64,/g) || []).length, 2);
  assert.match(feed, /🗒️/); // no person: the icon stays
  assert.ok(asked.some(u => /photo-thumbs&ids=sc-0000000000a1/.test(u))); assert.ok(!asked.some(u => /sc-0000000000a4/.test(u))); // portraits only
  // Faces only for portraits: a person without one keeps the initials.
  assert.equal(T.run("portraitId('Robin')"), 'sc-0000000000a1'); // through Robin's claim assert.equal(T.run("portraitId('Casey Q.')"), '');
  assert.match(T.run("faceHTML('Casey Q.', 'avatar', 'CQ')"), /^<span class="avatar" aria-hidden="true">CQ<\/span>$/);
  // Signed out: "First L.", whatever the record says.
  const S = boot(undefined, false, new Map()); S.ctx.fetch = T.ctx.fetch; noPhotoPage(S);
  S.run("content.uploadEndpoint = 'https://script.google.com/macros/s/AKfyc-test_789/exec'; facesState = 'idle'");
  await S.run('loadFaces()');
  assert.equal(S.run("personLabel('Robin V.')"), 'Robin V.'); assert.equal(S.run("personLabel('Robin Vale')"), 'Robin V.');
  assert.match(asked.filter(u => /photo-library/.test(u)).pop(), /photo-library$/); // signed out: no key sent
  // Publication credits stay as the caption gives them.
  assert.equal(T.run("credits(['Robin'])[0]"), 'Robin');
  // Matched by hand (content.portraitMatches, by "First L." and photo ID; a Squad card's own portrait): only approved portraits.
  T.run("content.portraitMatches = { 'Jo A.': 'sc-0000000000a2', 'Kim B.': 'sc-0000000000ff' }");
  assert.equal(T.run("portraitId('Jo Ames')"), 'sc-0000000000a2'); assert.equal(T.run("portraitId('Kim Banks')"), ''); // not in the yearbook: nothing
  assert.equal(T.run("portraitId('Card', 'sc-0000000000a3')"), 'sc-0000000000a3'); assert.equal(T.run("portraitId('Card', 'sc-0000000000a4')"), ''); // a snapshot isn't a portrait
  assert.equal(S.run("content.portraitMatches = { 'Jo A.': 'sc-0000000000a2' }; portraitId('Jo Ames')"), 'sc-0000000000a2'); // signed out too
  { const real = bootReal(); assert.equal(real.run("content.portraitMatches['Aly G.']"), 'dr-624e1236eff1');
    assert.doesNotMatch(fs.readFileSync(root + '/content.js', 'utf8').match(/portraitMatches:[^\n]*/)[0], /Gilles|Alyson/); } // no full name in the public file
  console.log('PASS: one name and one face per person: full names signed in, "First L." signed out, yearbook faces, no guesses');
})().catch(e => { console.error(e); process.exit(1); });
