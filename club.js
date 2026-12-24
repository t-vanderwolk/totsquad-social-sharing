/* Creators Club 2.0 in the app: the member dashboard, briefs (every other week), logged posts and stories, pause requests
   and coordinator tools. Loaded after script.js on the landing page; uses its helpers ($, body, showModal…).
   Data comes from apps-script/club.gs through the same web app (content.uploadEndpoint). Creators sign in with
   their own name and password (script.js), so the dashboard is theirs; coordinators sign in with the coordinator
   password, pick their name here, and the script checks the code for every coordinator action. */
let club = null, clubBusy = false, coord = null, coordTab = 'applications', coordFilter = 'open', briefDraft = null, briefView = null, madeDraft = null;

const clubName = () => storageGet(UPLOAD_NAME_KEY) || '';
const firstName = n => String(n || '').split(/\s+/)[0];
const plural = (n, word, many = word + 's') => `${n} ${n === 1 ? word : many}`;
function weekRange(b) {
  if (!b || !dateValid(b.weekStart)) return '';
  const a = fmt(b.weekStart, { month: 'short', day: 'numeric' });
  return dateValid(b.weekEnd) && b.weekEnd !== b.weekStart ? `${a} – ${fmt(b.weekEnd, b.weekEnd.slice(5, 7) === b.weekStart.slice(5, 7) ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}` : a;
}
// Plain text from the sheet, with line breaks kept and https links made clickable.
function richText(t) {
  return escapeHTML(String(t || '')).replace(/https:\/\/[^\s<]+/g, u => { const safe = publicUrl(u.replace(/&amp;/g, '&')); return safe ? `<a href="${escapeHTML(safe)}" target="_blank" rel="noopener noreferrer">${u}</a>` : u; }).replace(/\n/g, '<br>');
}
const clubCircle = () => publicUrl((club && club.settings && club.settings.creatorCircleUrl) || content.creatorCircleUrl);
const isMember = m => !!m && ['Active', 'Needs Check-In'].includes(m.status);

/* ---------- Member dashboard ---------- */
async function loadClub() {
  if (!has('#club-dash') || !UPLOAD_ON() || !mentorKey() || typeof fetch !== 'function') return;
  clubBusy = true; renderDashboard();
  try {
    const res = await fetch(`${publicUrl(content.uploadEndpoint)}?action=club&key=${encodeURIComponent(mentorKey())}&name=${encodeURIComponent(clubName())}`);
    club = await res.json();
  } catch { club = { ok: false }; }
  historyOlder = []; historyMore = null; historyTotal = null; historyState = ''; // older pages follow the newest 30 they were loaded after
  clubBusy = false; renderDashboard();
  if (typeof focusDashboard === 'function') focusDashboard(); // just signed in: focus moves to the dashboard heading
}
// Roster names win: a placeholder first name ("Taylor") drops out once the roster has that person's full name (first and last).
function clubNames() {
  const roster = (club && club.roster) || [], first = n => String(n).trim().split(/\s+/)[0];
  const placeholder = n => !/\s/.test(String(n).trim()) && roster.some(r => /\s/.test(String(r).trim()) && sameName(first(r), n) && squadClaims.some(c => sameName(c.claimed, n)));
  return [...new Set([...squadNames(), ...roster])].filter(n => !placeholder(n)).sort();
}
function namePickerHTML(id, label) {
  if (typeof isAccount === 'function' && isAccount()) return `<p class="club-who"><span>Signed in as</span><button type="button" class="text-button" data-action="profile">${escapeHTML(clubName())}</button></p>`;
  const saved = clubName();
  return `<label class="club-who" for="${id}"><span>${escapeHTML(label)}</span><select id="${id}" data-club-name><option value="">Choose your name</option>${clubNames().map(n => `<option${n === saved ? ' selected' : ''}>${escapeHTML(n)}</option>`).join('')}</select></label>`;
}
// Redraws keep keyboard focus on the dashboard heading when it was there (after signing in, data arrives in parts).
function renderDashboard() {
  const keep = typeof document !== 'undefined' && document.activeElement && document.activeElement.id === 'dash-title';
  drawDashboard();
  if (typeof renderMenu === 'function') renderMenu(); // the menu's Creator Circle link arrives with the dashboard data
  const h = keep && document.getElementById('dash-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}
function drawDashboard() {
  if (!has('#club-dash')) return; const box = $('#club-dash');
  if (!club) { box.innerHTML = `<p class="quiet">${clubBusy ? 'Loading your Creators Club…' : ''}</p>`; return; }
  if (!club.ok) { box.innerHTML = '<p class="quiet">Your Creators Club dashboard couldn’t load right now. Try again in a minute.</p>'; return; }
  const name = clubName(), m = club.member, b = club.brief;
  const logs = !!m && isMember(m) && m.status !== 'Paused'; // Dec 8, 2026: logging sits with the quick actions, not 4,000 px down on a phone
  const quick = `<div class="club-quick" role="group" aria-label="Quick actions"><button class="button" type="button" data-action="idea-new">Add an idea</button><button class="button secondary" type="button" data-action="call-new">Post a casting call</button>${UPLOAD_ON() ? '<button class="button secondary" type="button" data-action="upload" data-dest="collab">Upload clips</button>' : ''}${logs ? '<button class="button secondary" type="button" data-action="club-submit" data-kind="post">Log a post or story</button>' : ''}</div>`;
  const head = `<div class="club-head"><div><h2 id="dash-title">${name ? `Hi, ${escapeHTML(firstName(name))}!` : 'Your Creators Club'}</h2><p>${m ? escapeHTML(memberLine(m)) : 'Your brief, casting calls, ideas and standing, all in one place.'}</p></div>${namePickerHTML('club-name', name ? 'Not you?' : 'Who are you?')}</div>${name ? quick : ''}`;
  if (!name) { box.innerHTML = head + `<p class="quiet">Choose your name to see the current brief and your commitments.</p>`; return; }
  if (!m || ['Inactive', 'Alumni'].includes(m.status)) { box.innerHTML = head + outsiderCard(m) + `<div class="club-stack">${dashGroup('My work', 'g-work', invitationsCard() + activeProjectsCard())}${dashGroup('Create with the Squad', 'g-create', castingCard(), ideaBankLink())}</div>`; return; }
  const part = club.participation || {}, week = part.thisWeek || { stories: 0 }, month = part.thisMonth || { posts: 0 };
  const req = club.settings || {}, need = n => Math.max(0, Number(n) || 0);
  const paused = m.status === 'Paused';
  const brief = `<article class="club-card brief-card">${b ? `
      <p class="club-kicker">Current brief${weekRange(b) ? ` · ${escapeHTML(weekRange(b))}` : ''}</p>
      <h3>${escapeHTML(b.title || b.theme)}</h3>
      ${b.theme && b.title && b.theme !== b.title ? `<p class="brief-theme">${escapeHTML(b.theme)}</p>` : ''}
      <dl class="brief-facts">${[['Format', b.format], ['Length', b.length], ['Publish', b.window], ['CTA', b.cta]].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHTML(v)}</dd></div>`).join('')}</dl>
      ${b.direction ? `<p class="brief-direction">${escapeHTML(b.direction.length > 220 ? b.direction.slice(0, 220).trim() + '…' : b.direction)}</p>` : ''}
      <div class="button-row"><button class="button" type="button" data-action="club-brief">Read the full brief</button></div>`
      : `<p class="club-kicker">Brief</p><h3>Coming soon</h3><p>A new brief with trending audios, hooks and ideas lands here every other week. Meanwhile, pick an idea from the Idea Bank or join a casting call.</p>`}
    </article>`;
  const commit = `<article class="club-card club-commit">
      <p class="club-kicker">My commitments</p>
      ${paused ? `<p class="standing standing-paused">Paused${m.requestUntil ? ` until ${escapeHTML(shortDate(m.requestUntil))}` : ''}</p><p>Your history is saved. Come back whenever you’re ready.</p><div class="button-row"><button class="button secondary" type="button" data-action="club-request" data-type="resume">I’m back</button></div>` : `
      <ul class="club-progress">
        ${need(req.requiredPosts) ? progressItem(month.posts, need(req.requiredPosts), 'Feed post this month', 'reel, carousel or collab') : ''}
        ${need(req.requiredStories) ? progressItem(week.stories, need(req.requiredStories), 'Story this week', 'Monday to Sunday') : ''}
      </ul>
      ${standingNote(part, m)}
      <div class="button-row"><button class="button" type="button" data-action="club-submit" data-kind="post">Log a feed post</button><button class="button secondary" type="button" data-action="club-submit" data-kind="story">Log a story</button></div>`}
      ${m.request ? `<p class="quiet">Your “${escapeHTML(m.request.toLowerCase())}” request is with the coordinators.</p>` : paused ? '' : `<p class="quiet club-pause"><button class="text-button" type="button" data-action="club-request" data-type="pause">Need a break? Request a pause</button></p>`}
      ${recentlyLogged(part)}
    </article>`;
  const links = `<article class="club-card club-links" aria-labelledby="g-comm">
      ${clubCircle() ? `<a href="${escapeHTML(clubCircle())}" target="_top"><span aria-hidden="true">🔒</span><span><strong>Creator Circle</strong>Our private channel in Disco</span></a>` : ''}
      ${publicUrl(content.squadChatUrl) ? `<a href="${escapeHTML(publicUrl(content.squadChatUrl))}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">💬</span><span><strong>Squad group chat</strong>Our open Instagram chat</span></a>` : ''}
      <a href="#made"><span aria-hidden="true">🎬</span><span><strong>Made by the Squad</strong>Published Squad Reels to watch and share</span></a>
      <a href="#toolkit"><span aria-hidden="true">📖</span><span><strong>Resources</strong>Guides, libraries and planning tools</span></a>
      <a href="#week"><span aria-hidden="true">🗓️</span><span><strong>This week</strong>Huddles and events</span></a>
      <button type="button" data-action="squad"><span aria-hidden="true">👯</span><span><strong>Meet the Squad</strong>Every Specialist’s bio and Disco link</span></button>
      <button type="button" data-action="profile"><span aria-hidden="true">🙋</span><span><strong>Edit my bio</strong>How the Squad sees you</span></button>
    </article>`;
  /* Dec 8, 2026: four groups, built from the same cards. My work and Create with the Squad on the left; My participation
     and Community and resources on the right. On narrow screens they stack in that order. */
  box.innerHTML = head + `<div class="club-grid"><div class="club-main">
    ${dashGroup('My work', 'g-work', invitationsCard() + activeProjectsCard())}
    ${dashGroup('Create with the Squad', 'g-create', brief + castingCard(), ideaBankLink())}
    </div><div class="club-side">
    ${dashGroup('My participation', 'g-part', commit)}
    ${dashGroup('Community and resources', 'g-comm', links)}
  </div></div>${(club.upcoming || []).length ? `<p class="quiet club-next">Coming up: ${club.upcoming.map(u => `${escapeHTML(u.title || u.theme)} (${escapeHTML(weekRange(u))})`).join(' · ')}</p>` : ''}`;
}
// One labelled group of dashboard cards (Dec 8, 2026). The heading names the group; the cards inside are unchanged.
function dashGroup(label, id, inner, extra = '') {
  return `<section class="dash-group" aria-labelledby="${id}"><div class="dash-group-head"><h3 id="${id}">${escapeHTML(label)}</h3>${extra}</div>${inner}</section>`;
}
const ideaBankLink = () => `<a class="text-button" href="${escapeHTML(pageUrl('ideas.html'))}" data-tool-page="ideas.html" data-label="Idea Bank">Open the Idea Bank</a>`;
/* My active projects: what you're working on and what to do next, built only from what the hub already knows:
   ideas you're credited on or lead that are in production, casting calls you posted, and calls you sent footage for.
   Nothing here is a new record or a progress estimate; every row links to the existing idea, call or videos. */
// NEXT_STEP and PRIVATE_NEXT live in script.js (Dec 8, 2026): the idea dialog uses them on every page.
// "3 videos", "1 photo", "2 submissions": named by what was actually sent (script.js sentNoun), or what the call asks for.
const sentCount = (p, v) => typeof sentNoun === 'function' ? sentNoun(p, v.videos || []).n(v.count) : (v.count === 1 ? '1 video' : v.count + ' videos');
const sentKind = (p, v) => typeof sentNoun === 'function' ? MEDIA[sentNoun(p, v.videos || []).k] : { watch: 'Watch', one: 'video', many: 'videos' };
// Collaboration invitations: only when one is waiting. Review shows what you need to decide; nothing more.
function invitationsCard() {
  const list = typeof teamInvites !== 'undefined' ? teamInvites : []; if (!list.length) return '';
  return `<article class="club-card club-invites" id="dash-invites"><p class="club-kicker">Collaboration invitations <span class="count">${list.length}</span></p>
    <ul class="proj-list">${list.map(v => `<li class="proj-row"><div class="proj-top"><strong>${escapeHTML(v.title)}</strong><span class="chip private">Private</span></div>
      <span class="quiet">${escapeHTML(['From ' + (v.from || v.owner), dateValid(String(v.sent).slice(0, 10)) ? shortDate(String(v.sent).slice(0, 10)) : ''].filter(Boolean).join(' · '))}</span>
      <div class="proj-links"><button class="text-button" type="button" data-action="team-review" data-invite="${escapeHTML(v.id)}">Review</button><button class="button" type="button" data-invite-answer="accept" data-invite="${escapeHTML(v.id)}">Accept</button><button class="button secondary" type="button" data-invite-answer="decline" data-invite="${escapeHTML(v.id)}">Decline</button></div></li>`).join('')}</ul>
  </article>`;
}
function activeProjects() {
  if (typeof ideas !== 'function' || typeof liveIdeas === 'undefined' || !liveIdeas) return null; // still loading
  const rows = [], seenCalls = new Set();
  const vids = c => (typeof callVideos === 'function' ? callVideos({ title: c.title }) : { count: 0, videos: [] });
  ideas().filter(i => isMine(i) && (stageKey(i.stage) !== 'idea' || iLead(i)) && stageKey(i.stage) !== 'published').forEach(i => {
    const stage = stageKey(i.stage), call = ideaCall(i), url = productionUrl(i); if (call) seenCalls.add(call.id);
    const v = call ? vids(call) : { count: 0 };
    rows.push({ title: i.title, stage, role: iLead(i) ? 'You lead' : 'Your idea', next: NEXT_STEP[stage], due: call && dateValid(call.deadline) ? call.deadline : '',
      links: [`<button class="text-button" type="button" data-action="idea" data-id="${escapeHTML(i.id)}">Open the idea</button>`,
        url ? externalLink(url, 'Production thread', 'text-button') : '',
        call && call.open !== false ? `<button class="text-button" type="button" data-action="cast" data-project="${escapeHTML(call.id)}">Casting call</button>` : '',
        v.count ? `<button class="text-button" type="button" data-action="cast-videos" data-project="${escapeHTML(call.id)}">${sentCount(call, v)} sent in</button>` : ''] });
  });
  if (typeof myProjects === 'function') myProjects().filter(i => stageKey(i.stage) !== 'published').forEach(i => {
    const stage = stageKey(i.stage), url = productionUrl(i);
    rows.push({ title: i.title, stage, private: true, role: i.role === 'owner' ? 'You lead' : 'You collaborate', next: PRIVATE_NEXT[stage], due: '',
      links: [`<button class="text-button" type="button" data-action="idea" data-id="${escapeHTML(i.id)}">Open the project</button>`, url ? externalLink(url, 'Production thread', 'text-button') : ''] });
  });
  // Calls you posted (by name: for coordinators every call is "mine" because they can edit any call).
  myCalls().filter(c => !seenCalls.has(c.id) && c.status !== 'closed' && c.open !== false && c.lead && isMe(c.lead)).forEach(c => {
    seenCalls.add(c.id); const v = vids(c);
    const k = sentKind(c, v);
    rows.push({ title: c.title, stage: 'casting', role: 'Your casting call', next: v.count ? `${k.watch === 'Watch' ? 'Watch' : 'See'} what’s come in so far.` : `Share it in the Squad chat to get your first ${k.one}.`, due: dateValid(c.deadline) ? c.deadline : '',
      links: [v.count ? `<button class="text-button" type="button" data-action="cast-videos" data-project="${escapeHTML(c.id)}">${k.watch} ${sentCount(c, v)}</button>` : '', `<button class="text-button" type="button" data-action="call-edit" data-call="${escapeHTML(c.id)}">Edit the call</button>`] });
  });
  if (typeof memberVideos === 'function' && memberVideos()) castingProjects().filter(p => !seenCalls.has(p.id) && vids(p).videos.some(x => isMe(x.from))).forEach(p => {
    const k = sentKind(p, vids(p)), mine = vids(p).videos.filter(x => isMe(x.from)), photos = mine.length && mine.every(x => x.kind === 'photo');
    rows.push({ title: p.title, stage: 'casting', role: photos ? 'You sent photos' : mine.some(x => x.kind === 'photo') ? 'You sent a submission' : 'You sent footage', next: `${photos ? 'Your photos are' : mine.some(x => x.kind === 'photo') ? 'Your submission is' : 'Your video is'} in. The team will reach out if they need anything.`, due: dateValid(p.submissionDeadline) ? p.submissionDeadline : '',
      links: [`<button class="text-button" type="button" data-action="cast-videos" data-project="${escapeHTML(p.id)}">See the ${k.many}</button>`] });
  });
  return rows;
}
/* My work (Dec 8, 2026): one card in place of My active projects and the My ideas card, which showed the same ideas
   twice. In progress: the same rows as before (activeProjects), with every role kept; private projects stay at any
   stage because a team is working on them. Shared ideas still at the Idea stage are counted, not listed again, with a
   way to see them in My work (the existing My ideas panel). The summary underneath keeps the #dash-ideas anchor. */
function activeProjectsCard() {
  const rows = activeProjects();
  const shown = rows === null ? null : rows.filter(r => r.stage !== 'idea' || r.private);
  const ideaCount = typeof isMine === 'function' && liveIdeas ? (typeof allIdeas === 'function' ? allIdeas() : ideas()).filter(i => isMine(i) && !isPrivateIdea(i) && stageKey(i.stage) === 'idea').length : 0;
  const fold = ideaCount ? `<p class="work-fold"><span>${ideaCount === 1 ? '1 of your Idea Bank ideas is' : `${ideaCount} of your Idea Bank ideas are`} still at the Idea stage.</span> <button class="text-button" type="button" data-action="my-ideas" data-view="ideas">See them in My work</button></p>` : '';
  const body = shown === null ? '<p class="quiet" role="status">Loading your projects…</p>'
    : shown.length ? `<ul class="proj-list">${shown.map(r => `<li class="proj-row"><div class="proj-top"><strong>${escapeHTML(r.title)}</strong>${r.private ? `<span class="proj-tags"><span class="chip private">Private</span><span class="stage stage-${r.stage}">${STAGES[r.stage]}</span></span>` : `<span class="stage stage-${r.stage}">${STAGES[r.stage]}</span>`}</div>
        <span class="quiet">${escapeHTML([r.role, r.due ? 'Due ' + shortDate(r.due) : ''].filter(Boolean).join(' · '))}</span>
        <p class="proj-next"><span>Next:</span> ${escapeHTML(r.next)}</p><div class="proj-links">${r.links.filter(Boolean).join('')}</div></li>`).join('')}</ul>${fold}`
    : `<p class="quiet">Nothing in progress yet. Pick an opportunity below, or lead an idea from the Idea Bank.</p>${fold}<div class="button-row"><a class="button secondary" href="#dash-casting">Browse opportunities</a><a class="text-button" href="${escapeHTML(pageUrl('ideas.html'))}" data-tool-page="ideas.html" data-label="Idea Bank">Open the Idea Bank</a></div>`;
  return `<article class="club-card club-projects" id="dash-projects"><p class="club-kicker">Active now</p>${body}${myIdeasCard()}</article>`;
}
// Casting calls for you: every open call (the Squad's and those creators posted), with its action right here.
function castingCard() {
  if (typeof castingProjects !== 'function') return '';
  const list = castingProjects();
  const row = p => `<li class="cast-row"><div><span class="cast-who">${whoLabel(p)}</span><strong>${escapeHTML(p.title)}</strong>
      <span class="quiet">${escapeHTML([p.lead ? `${p.posted ? 'Posted' : 'Led'} by ${p.lead}` : '', dateValid(p.submissionDeadline) ? 'Due ' + shortDate(p.submissionDeadline) : ''].filter(Boolean).join(' · '))}</span>
      ${p.instructions ? `<span class="cast-what">${escapeHTML(p.instructions)}</span>` : ''}${typeof castVideoStrip === 'function' ? castVideoStrip(p) : ''}</div>
    <div class="cast-acts">${p.openCall && UPLOAD_ON() ? `<button class="button" type="button" data-action="cast" data-project="${escapeHTML(p.id)}">${typeof castCta === 'function' ? castCta(p) : 'Send your video'}</button>` : `<button class="button" type="button" data-action="collab" data-project="${escapeHTML(p.id)}">I’m interested</button>`}${typeof pitchButton === 'function' ? pitchButton(p) : ''}${typeof exampleButton === 'function' ? exampleButton(p) : ''}${p.posted && p.call.mine ? `<button class="text-button" type="button" data-action="call-edit" data-call="${escapeHTML(p.id)}">Edit</button>` : ''}</div></li>`;
  // Compact preview (Release 2, Dec 9, 2026): the first two calls and the count; See all opens the rest in place, and the
  // Opportunities navigation (#dash-casting) arrives with every call showing. Every call keeps its card and actions.
  const all = castAll || list.length <= CAST_PREVIEW, shown = all ? list : list.slice(0, CAST_PREVIEW);
  return `<article class="club-card club-casting" id="dash-casting">
    <div class="card-head"><p class="club-kicker">Opportunities${list.length ? ` <span class="count">${list.length}</span>` : ''}</p><button class="text-button" type="button" data-action="call-new">Post a casting call</button></div>
    ${list.length ? `<p class="quiet club-sub">${list.length === 1 ? '1 casting call is' : `${list.length} casting calls are`} open now</p><ul class="cast-list" id="cast-list">${shown.map(row).join('')}</ul>
    ${list.length > CAST_PREVIEW ? `<p class="club-all"><button class="button secondary" type="button" data-cast-all aria-controls="cast-list" aria-expanded="${all}">${all ? 'Show fewer' : `See all ${list.length} opportunities`}</button></p>` : ''}` : '<p class="quiet">No casting calls are open right now. Post one to find creators for your idea.</p>'}
  </article>`;
}
const CAST_PREVIEW = 2;
let castAll = typeof location !== 'undefined' && location.hash === '#dash-casting';
function showAllCasting(on, focus) {
  castAll = on; if (typeof renderDashboard === 'function') renderDashboard();
  const b = document.querySelector && document.querySelector('[data-cast-all]'); if (focus && b && b.focus) b.focus();
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => {
  const t = e.target && e.target.closest; if (!t) return;
  if (e.target.closest('[data-cast-all]')) { showAllCasting(!castAll, true); return; }
  const nav = e.target.closest('a[href$="#dash-casting"]'); // the Opportunities navigation: every call, not the preview
  if (nav && !castAll) { castAll = true; if (typeof renderDashboard === 'function') renderDashboard(); }
});
if (typeof addEventListener === 'function') addEventListener('hashchange', () => { if (location.hash === '#dash-casting' && !castAll) showAllCasting(true); });
// All my work (Dec 8, 2026: the summary at the foot of My work, formerly the My ideas card): every idea credited to
// you, led by you or private with you, by stage, and your casting calls, with the full list one tap away (script.js).
function myIdeasCard() {
  if (typeof isMine !== 'function') return '';
  const mine = (typeof allIdeas === 'function' ? allIdeas() : ideas()).filter(isMine), calls = myCalls().filter(c => c.status !== 'closed' && c.open !== false);
  const waiting = calls.filter(c => c.audience === 'public' && c.review === 'waiting').length, responses = calls.reduce((n, c) => n + (c.responses || 0), 0);
  return `<div class="club-ideas work-all" id="dash-ideas">
    <div class="club-ideas-head"><p class="club-sub">All my work: ${mine.length ? plural(mine.length, 'idea') : liveIdeas ? 'no ideas yet' : 'loading…'} <button class="text-button" type="button" data-action="my-ideas">Open My work</button></p>
      ${mine.length ? '' : `<p class="quiet">${liveIdeas ? 'Add an idea, or take the lead on one in the Idea Bank, and it shows up here.' : 'Loading your ideas…'}</p>`}</div>
    <ol class="stage-track" aria-label="Your ideas by stage">${STAGE_ORDER.map(st => `<li class="stage-step stage-step-${st}"><b>${mine.filter(i => stageKey(i.stage) === st).length}</b><span>${STAGES[st]}</span></li>`).join('')}</ol>
    <p class="quiet">${calls.length ? `You have ${plural(calls.length, 'casting call')} open${waiting ? `, ${waiting} waiting for public approval` : ''} · ${plural(responses, 'response')} so far.` : 'You have no casting calls open. Post one to find creators for your idea.'}</p>
  </div>`;
}
// Recently logged (Dec 5, 2026): the posts and stories you log for your membership, with your history. Footage and
// ideas you contribute to Squad Reels show under My active projects and My ideas, not here: a creative contribution
// never becomes a membership obligation.
function recentlyLogged(part) {
  const subs = (club.submissions || []).slice(0, 5), hist = part.weeksFinished || part.monthsFinished ? `<p class="quiet">${[part.monthsFinished ? `Feed posts: ${part.monthsMet} of ${plural(part.monthsFinished, 'month')}` : '', part.weeksFinished ? `stories: ${part.weeksMet} of ${plural(part.weeksFinished, 'week')}` : ''].filter(Boolean).join(' · ')} since you joined.</p>` : '';
  const total = (club.submissions || []).length, all = total ? `<p class="quiet club-all"><button class="text-button" type="button" data-action="club-history">View all (${total})</button></p>` : ''; // Dec 8, 2026: the full history
  return `<div class="club-logged"><h4>Recently logged</h4>${subs.length ? `<ul class="club-subs">${subs.map(subRow).join('')}</ul>` : '<p class="quiet">Nothing yet. Posts and stories you log for your membership show up here.</p>'}${all}${hist}
    <p class="quiet"><button class="text-button" type="button" data-action="guidelines">Read the Creators Club guidelines</button></p></div>`;
}
function memberLine(m) {
  const bits = [m.status === 'Active' ? 'Creators Club member' : m.status === 'Needs Check-In' ? 'Creators Club member · check-in pending' : `Creators Club · ${m.status}`, m.market, m.joined ? `since ${shortDate(m.joined)}` : ''];
  return bits.filter(Boolean).join(' · ');
}
function progressItem(n, need, label, hint) {
  const done = n >= need;
  return `<li class="${done ? 'done' : ''}"><span>${done ? '✓' : ''}</span><div>${escapeHTML(label)}<small>${escapeHTML(hint)}</small></div><em>${Math.min(n, need)} of ${need}</em></li>`;
}
function standingNote(part, m) {
  const s = part && part.standing;
  if (m.status === 'Needs Check-In') return `<p class="standing standing-review">A coordinator will check in with you soon. If life got busy, that’s okay: just let us know.</p>`;
  if (s === 'Needs review') return `<p class="standing standing-review">It’s been a while since your last ${part.missedMonths >= part.missedWeeks / 4 && part.missedMonths ? 'feed post' : 'story'}. A coordinator will check in, or request a pause if you need time away.</p>`;
  if (s === 'Reminder') return `<p class="standing standing-reminder">Friendly reminder: ${part.missedMonths ? 'last month didn’t get a feed post' : `no story for ${plural(part.missedWeeks, 'week')}`}. No stress: consistency, not perfection.</p>`;
  return `<p class="standing standing-good">You’re on track. Thanks for showing up!</p>`;
}
const subLabel = s => s.kind === 'story' ? 'Story' : s.briefTitle ? `Feed post · ${s.briefTitle}` : 'Feed post';
function subRow(s) {
  const st = { Counted: 'counted', 'Needs changes': 'changes' }[s.status] || 'sent';
  return `<li><span class="sub-dot sub-${st}" aria-hidden="true"></span><span><strong>${escapeHTML(subLabel(s))}</strong>${escapeHTML(shortDate(s.date || (s.submitted || '').slice(0, 10)))} · ${escapeHTML(s.status)}</span>${externalLink(s.url, 'View', 'text-button')}</li>`;
}
function outsiderCard(m) {
  const a = club.application;
  if (m) return `<div class="club-card club-outside"><h3>Welcome back anytime</h3><p>You’re listed as ${escapeHTML(m.status.toLowerCase())}. Your history is saved, and the Idea Bank, casting calls and resources are always open to you.</p><div class="button-row">${m.request ? `<p class="quiet">Your rejoin request is with the coordinators.</p>` : `<button class="button" type="button" data-action="club-request" data-type="rejoin">Ask to rejoin</button>`}</div></div>`;
  // Signed in with the creator password, so no "Apply to join" here: just where they stand.
  if (!a) return ''; // not on the roster and no application: nothing to nag about
  const line = !a ? ''
    : { 'Submitted': 'Your application is in. A coordinator will review it soon.', 'Under Review': 'Your application is being reviewed. A coordinator will reach out in Disco.', 'Waitlisted': 'You’re on the waitlist. We’ll reach out as soon as a spot opens.', 'Declined': 'Your application wasn’t approved this round. Reach out to a coordinator anytime.', 'Approved': 'You’re approved! Your dashboard appears as soon as a coordinator adds you to the roster.' }[a.status] || '';
  return `<div class="club-card club-outside"><p class="club-kicker">${a ? `Application · ${escapeHTML(a.status)}` : 'Almost there'}</p><p>${escapeHTML(line)}</p><div class="button-row"><a class="button secondary" href="#dash-casting">Opportunities</a><a class="button secondary" href="#toolkit">Resources</a></div></div>`;
}

/* ---------- Brief, submissions and requests ---------- */
function openClubAction(action, data) {
  if (action === 'club-brief') return openClubBrief();
  if (action === 'club-submit') return openClubSubmit(data.kind, !!data.brief);
  if (action === 'club-request') return openClubRequest(data.type);
  if (action === 'coordinator') return openCoordinator();
  if (action === 'club-history') return openClubHistory();
}
/* My content history (Dec 8, 2026): the newest 30 the dashboard already has (club.submissions, the member's own rows
   only), then older ones a page at a time from ?action=club-history (club.gs clubHistory: your own sign-in only, newest
   first, paged by the id of the oldest log shown so a log added meanwhile can't repeat or skip a row). In the existing
   dialog. Feed posts stay "feed posts": a reel, a carousel or a collab. No coordinator names or notes, no new fields. */
const HISTORY_CAP = 30; // apps-script/club.gs clubForCreator: subs.slice(-30)
let historyView = 'all', historyOlder = [], historyMore = null, historyTotal = null, historyState = '';
function historyRows() { // the dashboard's newest 30, then the older pages, each log once
  const seen = new Set(); return [...((club && club.submissions) || []), ...historyOlder].filter(s => s && !seen.has(s.id) && seen.add(s.id));
}
function historyHTML() {
  const all = historyRows(), posts = all.filter(s => s.kind !== 'story'), stories = all.filter(s => s.kind === 'story');
  const list = historyView === 'post' ? posts : historyView === 'story' ? stories : all, part = (club && club.participation) || {};
  const months = []; list.forEach(s => { const ym = String(s.date || s.submitted || '').slice(0, 7); const g = months.find(x => x[0] === ym); if (g) g[1].push(s); else months.push([ym, [s]]); });
  const monthName = ym => /^\d{4}-\d{2}$/.test(ym) ? fmt(ym + '-15', { month: 'long', year: 'numeric' }) : 'Date not given';
  const tab = (v, label, n) => `<button type="button" data-history-view="${v}" aria-pressed="${historyView === v}">${label} · ${n}</button>`;
  const met = [part.monthsFinished ? `Feed posts: ${part.monthsMet} of ${plural(part.monthsFinished, 'month')}` : '', part.weeksFinished ? `${part.monthsFinished ? 's' : 'S'}tories: ${part.weeksMet} of ${plural(part.weeksFinished, 'week')}` : ''].filter(Boolean).join(' · '); // a sentence starts with a capital
  return `<div class="history">
    <p>${all.length ? `${plural(posts.length, 'feed post')} and ${plural(stories.length, 'story', 'stories')} logged for your membership.` : 'Nothing logged yet.'}${met ? ` ${escapeHTML(met)} since you joined.` : ''}</p>
    ${historyTotal > all.length ? `<p class="quiet">Showing your newest ${all.length} of ${historyTotal}.</p>` : ''}
    ${all.length ? `<div class="view-switch" role="group" aria-label="Show">${tab('all', 'All', all.length)}${tab('post', 'Feed posts', posts.length)}${tab('story', 'Stories', stories.length)}</div>` : ''}
    ${months.map(([ym, rows]) => `<h3 class="cal-head">${escapeHTML(monthName(ym))}</h3><ul class="club-subs">${rows.map(subRow).join('')}</ul>`).join('') || (all.length ? '<p class="quiet">None of this kind yet.</p>' : '<p class="quiet">Posts and stories you log for your membership show up here.</p>')}
    ${historyFoot(all)}
    ${stories.length ? '<p class="quiet">Story links stop working after a day on Instagram; your log still counts.</p>' : ''}
    <p class="quiet">This is what you logged for your membership. Footage you sent to casting calls or the B-roll library is in the casting galleries and the library.</p>
  </div>`;
}
function historyFoot(all) {
  const more = historyMore === null ? ((club && club.submissions) || []).length >= HISTORY_CAP : historyMore;
  if (historyState === 'loading') return '<p class="quiet club-all" role="status">Loading older logs…</p>';
  if (historyState === 'account') return '<p class="flow-note" role="note">Sign in with your own password to see your older logs.</p>';
  if (historyState === 'error') return '<p class="flow-note club-all" role="alert">Older logs didn’t load. <button class="text-button" type="button" data-history-more>Try again</button></p>';
  return more ? '<p class="club-all"><button class="button secondary" type="button" data-history-more>Show older logs</button></p>' : historyOlder.length ? '<p class="quiet club-all" role="status">That’s everything you’ve logged.</p>' : '';
}
async function loadOlderHistory(fresh) {
  if (historyState === 'loading' || typeof fetch !== 'function') return;
  const all = historyRows(), last = fresh ? null : all[all.length - 1];
  historyState = 'loading'; redrawHistory();
  try {
    const r = await (await fetch(`${publicUrl(content.uploadEndpoint)}?action=club-history&key=${encodeURIComponent(mentorKey())}${last ? `&after=${encodeURIComponent(last.id)}` : ''}`)).json();
    if (r && r.ok) { historyOlder = historyOlder.concat(r.submissions || []); historyMore = !!r.more; historyTotal = r.total; historyState = ''; }
    else if (r && r.restart && !fresh) { historyState = ''; historyOlder = []; return loadOlderHistory(true); } // the log it followed was removed: start over from the newest
    else historyState = r && r.account === false ? 'account' : 'error';
  } catch { historyState = 'error'; }
  redrawHistory(true);
}
function redrawHistory(loaded) {
  if (!title || title.textContent !== 'My content history') return;
  body.innerHTML = historyHTML();
  const next = loaded && body.querySelector && (body.querySelector('[data-history-more]') || body.querySelector('[data-history-view][aria-pressed="true"]')); if (next && next.focus) next.focus();
}
function openClubHistory() {
  historyView = 'all'; title.textContent = 'My content history'; body.innerHTML = historyHTML(); showModal();
}
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('[data-history-more]')) { loadOlderHistory(); return; }
  const b = e.target.closest && e.target.closest('[data-history-view]'); if (!b) return;
  historyView = b.dataset.historyView; body.innerHTML = historyHTML();
  const again = body.querySelector && body.querySelector(`[data-history-view="${historyView}"]`); if (again && again.focus) again.focus();
});
/* The Weekly Brief reader uses the existing sheet fields; no new fields or schema changes. */
function renderBriefHooks(value) {
  const text = String(value || '');
  const lines = text.split(/\r?\n/);
  const hooks = [];
  const intro = [];
  const talking = [];
  let current = null, talkingMode = false;
  lines.forEach(line => {
    const match = line.match(/^\s*(?:🎣\s*)?HOOK\s*#(\d+)\s*[—:\-]\s*(.*)$/i);
    if (match) {
      current = { number: match[1], title: match[2].trim(), lines: [] };
      hooks.push(current);
      talkingMode = false;
    } else if (/^\s*Talking points to build on\s*:/i.test(line)) {
      current = null;
      talkingMode = true;
    } else if (talkingMode) talking.push(line);
    else if (current) current.lines.push(line);
    else intro.push(line);
  });
  if (!hooks.length) return '<div class="weekly-brief-copy">' + richText(text) + '</div>';
  const top = intro.join('\n').trim();
  const cards = hooks.map(hook => {
    const paragraphs = hook.lines.join('\n').trim().split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
    const quote = paragraphs.shift() || '';
    return '<article class="weekly-brief-hook-card"><div class="weekly-brief-hook-top"><span class="weekly-brief-hook-num">HOOK ' + escapeHTML(hook.number.padStart(2, '0')) + '</span><span aria-hidden="true">🎣</span></div>' +
      '<h4>' + escapeHTML(hook.title) + '</h4>' +
      (quote ? '<blockquote class="weekly-brief-hook-quote">' + richText(quote) + '</blockquote>' : '') +
      (paragraphs.length ? '<p class="weekly-brief-hook-extra">' + richText(paragraphs.join('\n\n')) + '</p>' : '') +
      '</article>';
  }).join('');
  const extra = talking.join('\n').trim();
  return (top ? '<p class="weekly-brief-hook-intro">' + richText(top) + '</p>' : '') +
    '<div class="weekly-brief-hook-grid">' + cards + '</div>' +
    (extra ? '<div class="weekly-brief-talking"><strong>Talking points to build on</strong><p>' + richText(extra) + '</p></div>' : '');
}
function briefSections(b) {
  const parts = [['Theme', b.theme], ['Trending audios', b.audios], ['Hooks & talking points', b.hooks], ['Creative direction', b.direction], ['Upcoming launches', b.launches], ['Format', [b.format, b.length].filter(Boolean).join(' · ')], ['Deliverables', b.deliverables], ['Publishing window', b.window], ['Call to action', b.cta], ['Assets & resources', b.resources], ['Brand & product guidelines', b.guidelines]];
  return '<div class="weekly-brief-sections">' + parts.filter(x => x[1]).map(([label, value]) => {
    const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const content = slug === 'hooks-talking-points'
      ? renderBriefHooks(value)
      : '<div class="weekly-brief-copy">' + richText(value) + '</div>';
    return '<section class="weekly-brief-section weekly-brief-' + slug + '"><h3>' + escapeHTML(label) + '</h3>' + content + '</section>';
  }).join('') + '</div>';
}
function openClubBrief() {
  const b = club && club.brief; if (!b) return;
  title.textContent = b.title || b.theme;
  const facts = [['Format', b.format], ['Length', b.length], ['Publish', b.window], ['CTA', b.cta]].filter(x => x[1])
    .map(([name, value]) => '<div><dt>' + escapeHTML(name) + '</dt><dd>' + escapeHTML(value) + '</dd></div>').join('');
  body.innerHTML = '<div class="weekly-brief-view">' +
    '<header class="weekly-brief-hero"><p class="weekly-brief-eyebrow">CREATORS CLUB · ' + escapeHTML(weekRange(b)) + '</p>' +
    (b.theme ? '<p class="weekly-brief-lede">' + escapeHTML(b.theme) + '</p>' : '') +
    (facts ? '<dl class="weekly-brief-facts">' + facts + '</dl>' : '') + '</header>' +
    briefSections(b) +
    '<nav class="weekly-brief-links" aria-label="Creative resources"><strong>Ready to create?</strong><p>Choose your favorite hook, browse inspiration, and put your own spin on it.</p><div class="button-row">' +
    '<a class="button secondary" href="' + escapeHTML(pageUrl('ideas.html')) + '">Explore the Idea Bank</a>' +
    '<a class="button secondary" href="' + escapeHTML(pageUrl('b-roll.html')) + '">Browse B-roll</a></div></nav>' +
    '<p class="flow-note weekly-brief-note">These hooks are inspiration, not a required script. Make your Reel sound like you! A post from this brief can count toward your feed-post commitment.</p>' +
    '<div class="button-row weekly-brief-actions">' +
    (isMember(club.member) ? '<button class="button" type="button" data-action="club-submit" data-kind="post" data-brief="1">Log a feed post</button>' : '') +
    uploadButton('Upload clips', 'collab', b.title || b.theme, 'button secondary') +
    '</div></div>';
  showModal();
}

// Log a feed post (the link is required) or a story (stories disappear after a day, so the link is optional).
function openClubSubmit(kind = 'post', fromBrief = false) {
  const b = club && club.brief, name = clubName(), k = kind === 'story' ? 'story' : 'post', today = new Date().toLocaleDateString('en-CA');
  title.textContent = k === 'story' ? 'Log a story' : 'Log a feed post';
  if (!isMember(club && club.member)) { body.innerHTML = '<p>Logging posts is for active Creators Club members.</p>'; return showModal(); }
  body.innerHTML = `<form id="club-submit-form" novalidate>
      <fieldset class="choices"><legend>What did you share?</legend>
        <label class="check"><input type="radio" name="cs-kind" value="post"${k === 'post' ? ' checked' : ''}>A feed post: a reel, carousel or collab post</label>
        <label class="check"><input type="radio" name="cs-kind" value="story"${k === 'story' ? ' checked' : ''}>An Instagram story</label>
      </fieldset>
      <label for="cs-date">When did it go up?</label>
      <input id="cs-date" type="date" max="${today}" value="${today}">
      <label for="cs-url" id="cs-url-label">${k === 'story' ? 'Link to the story (optional)' : 'Link to your post'}</label>
      <input id="cs-url" type="url" inputmode="url" maxlength="500" placeholder="https://www.instagram.com/${k === 'story' ? 'stories' : 'reel'}/…">
      ${b ? `<label class="check" id="cs-brief-row"${k === 'story' ? ' hidden' : ''}><input type="checkbox" id="cs-brief"${fromBrief ? ' checked' : ''}>It’s for the brief “${escapeHTML(b.title || b.theme)}”</label>` : ''}
      <label for="cs-note">Anything the coordinators should know? (optional)</label>
      <textarea id="cs-note" maxlength="500" placeholder="For example: collab with Lora, or a story about car seat checks."></textarea>
      <p class="quiet">Logging as ${escapeHTML(name)}. It counts as soon as you send it.</p>
      <div class="form-actions"><button class="button" type="submit" id="cs-go">Log it</button></div>
    </form>`;
  const kindNow = () => (document.querySelector('input[name="cs-kind"]:checked') || {}).value || 'post';
  document.querySelectorAll('input[name="cs-kind"]').forEach(r => { r.onchange = () => {
    const story = kindNow() === 'story'; title.textContent = story ? 'Log a story' : 'Log a feed post';
    document.getElementById('cs-url-label').textContent = story ? 'Link to the story (optional)' : 'Link to your post';
    document.getElementById('cs-url').placeholder = `https://www.instagram.com/${story ? 'stories' : 'reel'}/…`;
    const row = document.getElementById('cs-brief-row'); if (row) row.hidden = story;
  }; });
  $('#club-submit-form').onsubmit = async ev => {
    ev.preventDefault();
    const kindVal = kindNow(), url = document.getElementById('cs-url').value.trim(), date = document.getElementById('cs-date').value || today;
    if (kindVal === 'post' && !/^https:\/\/\S+$/.test(url)) { status.textContent = 'Paste the full link to your post. It starts with https://'; return document.getElementById('cs-url').focus(); }
    if (url && !/^https:\/\/\S+$/.test(url)) { status.textContent = 'Links start with https://'; return document.getElementById('cs-url').focus(); }
    const briefBox = document.getElementById('cs-brief');
    const go = document.getElementById('cs-go'); go.disabled = true; go.textContent = 'Sending…'; status.textContent = '';
    try {
      const res = await uploadRequest({ action: 'club-submit', name, kind: kindVal, date, briefId: kindVal === 'post' && b && briefBox && briefBox.checked ? b.id : '', url, note: document.getElementById('cs-note').value.trim() });
      if (!res.ok) throw new Error(res.error || '');
      body.innerHTML = `<p><strong>Logged, thank you!</strong> Your ${kindVal === 'story' ? 'story' : 'feed post'} counts toward your ${kindVal === 'story' ? 'week' : 'month'}. While you’re here, go cheer on a few other creators: real comments and story replies make the Club work.</p>`;
      loadClub();
    } catch (err) { status.textContent = err.message || 'That didn’t send. Try again in a minute.'; go.disabled = false; go.textContent = 'Log it'; }
  };
  showModal();
}
function openClubRequest(type) {
  const name = clubName(), copy = {
    pause: ['Request a pause', 'Take the time you need. Your history stays, and a coordinator will confirm.', true],
    resume: ['Back from your pause?', 'We’ll let the coordinators know you’re ready for the next brief.', false],
    rejoin: ['Ask to rejoin', 'A coordinator will review it and reach out in Disco.', false] }[type];
  if (!copy || !name) return;
  title.textContent = copy[0];
  body.innerHTML = `<form id="club-req-form" novalidate><p>${escapeHTML(copy[1])}</p>
    ${copy[2] ? `<label for="cr-until">Back around (optional)</label><input id="cr-until" type="date">` : ''}
    <label for="cr-note">Note for the coordinators (optional)</label><textarea id="cr-note" maxlength="500"></textarea>
    <div class="form-actions"><button class="button" type="submit" id="cr-go">Send request</button></div></form>`;
  $('#club-req-form').onsubmit = async ev => {
    ev.preventDefault(); const go = document.getElementById('cr-go'); go.disabled = true; status.textContent = '';
    try {
      const res = await uploadRequest({ action: 'club-request', name, type, until: copy[2] ? document.getElementById('cr-until').value : '', note: document.getElementById('cr-note').value.trim() });
      if (!res.ok) throw new Error(res.error || '');
      body.innerHTML = '<p><strong>Sent.</strong> A coordinator will take it from here.</p>'; loadClub();
    } catch (err) { status.textContent = err.message || 'That didn’t send. Try again in a minute.'; go.disabled = false; }
  };
  showModal();
}

/* ---------- Coordinator tools ----------
   Coordinators (Taylor, Sarah, Linden) sign in on the landing page with the coordinator password instead of
   the creator password. That signs them in as creators too, and the script checks it again for every coordinator action. */
const coordCode = () => storageGet(COORD_CODE_KEY) || '';
async function coordRequest(action, extra = {}) {
  const res = await uploadRequest({ action, coordKey: coordCode(), coordName: clubName() || 'Coordinator', ...extra });
  if (res && res.coordLocked) setCoordinator('');
  return res;
}
function openCoordinator() {
  modal.classList.toggle('coord', true);
  if (!coordCode()) return coordGone();
  title.textContent = 'Coordinator tools';
  if (!coord) body.innerHTML = '<p class="quiet">Loading…</p>';
  else renderCoord();
  showModal();
  refreshCoord();
}
async function refreshCoord(action = 'admin-data', extra = {}, done = '') {
  status.textContent = action === 'admin-data' ? '' : 'Saving…';
  try {
    const res = await coordRequest(action, extra);
    if (res.coordLocked) { status.textContent = ''; return coordGone(); }
    if (!res.ok) throw new Error(res.error || '');
    coord = res; if (title.textContent === 'Coordinator tools') renderCoord(); status.textContent = done;
    if (has('#club-dash')) loadClub();
    return res;
  } catch (err) { status.textContent = err.message || 'That didn’t save. Try again in a minute.'; }
}
// The coordinator password changed (or was never entered here): sign out and back in with the new one.
function coordGone() {
  title.textContent = 'Coordinator tools';
  body.innerHTML = `<p>Coordinator tools open when you sign in with the coordinator password. If it changed, sign out and sign back in with the new one.</p><div class="button-row"><button class="button" type="button" data-signout>Sign out</button></div>`;
  if (!modal.open) showModal();
}
const COORD_TABS = [['applications', 'Applications'], ['roster', 'Roster'], ['briefs', 'Briefs'], ['calls', 'Casting calls'], ['made', 'Made by the Squad'], ['content', 'Content'], ['participation', 'Participation'], ['analytics', 'Analytics'], ['settings', 'Settings']];
function renderCoord() {
  const c = coord; if (!c) return;
  const openApps = c.applications.filter(a => ['Submitted', 'Under Review'].includes(a.status)).length;
  const flags = c.participation.filter(p => p.standing === 'Needs review').length + c.members.filter(m => m.request).length;
  const waitingCalls = (c.calls || []).filter(x => x.audience === 'public' && x.review === 'waiting' && x.status !== 'closed').length;
  const badge = { applications: openApps, participation: flags, calls: waitingCalls };
  body.innerHTML = `<nav class="flow-nav coord-tabs" aria-label="Coordinator tools">${COORD_TABS.map(([id, label]) => `<button type="button" class="flow-tab${coordTab === id ? ' selected' : ''}" data-coord-tab="${id}"${coordTab === id ? ' aria-current="true"' : ''}>${label}${badge[id] ? ` <span class="nav-badge">${badge[id]}</span>` : ''}</button>`).join('')}</nav>
    <div class="coord-body">${({ applications: coordApps, roster: coordRoster, briefs: coordBriefs, calls: coordCalls, made: coordMade, content: coordContent, participation: coordParticipation, analytics: coordAnalytics, settings: coordSettings })[coordTab](c)}</div>`;
}
const selectHTML = (attr, list, value) => `<select ${attr}>${list.map(x => `<option${x === value ? ' selected' : ''}>${escapeHTML(x)}</option>`).join('')}</select>`;
function coordApps(c) {
  const filters = [['open', 'To review'], ['Waitlisted', 'Waitlisted'], ['Approved', 'Approved'], ['Declined', 'Declined'], ['all', 'All']];
  const list = c.applications.filter(a => coordFilter === 'all' ? true : coordFilter === 'open' ? ['Submitted', 'Under Review'].includes(a.status) : a.status === coordFilter);
  return `<div class="view-switch">${filters.map(([id, l]) => `<button type="button" aria-selected="${coordFilter === id}" data-coord-filter="${id}">${l}</button>`).join('')}</div>
    ${list.length ? list.map(a => `<form class="coord-card" data-coord-form="app" data-id="${escapeHTML(a.id)}">
      <div class="app-top"><strong>${escapeHTML(a.name)}</strong><span class="quiet">${escapeHTML([a.market || a.region, a.submitted ? 'applied ' + shortDate(a.submitted.slice(0, 10)) : ''].filter(Boolean).join(' · '))}</span></div>
      <dl class="coord-facts">${[['Roles', a.roles], ['Interests', a.interests], ['Experience', a.experience], ['On camera', a.camera], ['Capacity', a.capacity], ['Why', a.why]].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHTML(v)}</dd></div>`).join('')}</dl>
      <div class="trk-links">${/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email || '') ? `<a class="text-button" href="mailto:${escapeHTML(a.email)}">${escapeHTML(a.email)}</a>` : ''}${instagramLink(a.instagram)}${externalLink(a.example, 'Their work', 'text-button')}</div>
      <div class="coord-row"><label>Status ${selectHTML('name="status"', ['Submitted', 'Under Review', 'Approved', 'Waitlisted', 'Declined'], a.status)}</label><label class="grow">Notes (coordinators only)<input name="notes" type="text" maxlength="1000" value="${escapeHTML(a.notes || '')}"></label><button class="button" type="submit">Save</button></div>
      ${a.reviewedBy ? `<p class="quiet">Last reviewed by ${escapeHTML(a.reviewedBy)}</p>` : ''}
    </form>`).join('') : '<p class="quiet">Nothing here right now.</p>'}
    <p class="quiet">Approving adds the person to the roster as Active. Follower count is never a factor.</p>`;
}
function coordRoster(c) {
  const part = n => c.participation.find(p => p.name === n) || {};
  const seed = baseSquadNames().filter(n => !c.members.some(m => m.name.toLowerCase() === n.toLowerCase()) && !(c.accounts || []).some(a => a.hasPassword && sameName(a.claimed, n)));
  return `${coordClaims(c)}${seed.length ? `<div class="flow-note"><strong>${c.members.length ? 'Add the rest of the current Squad?' : 'Start the roster'}</strong><p>${escapeHTML(seed.join(', '))} ${seed.length === 1 ? 'isn’t' : 'aren’t'} on the roster yet. Add them as Active founding members?</p><button class="button" type="button" data-coord-seed>Add ${plural(seed.length, 'founding member')}</button></div>` : ''}
    ${c.members.map(m => `<form class="coord-card" data-coord-form="member" data-name="${escapeHTML(m.name)}">
      <div class="app-top"><strong>${escapeHTML(m.name)}</strong><span class="stage ${standingClass(part(m.name).standing)}">${escapeHTML(part(m.name).standing || m.status)}</span></div>
      <p class="quiet">${escapeHTML([m.market, m.roles, m.joined ? 'joined ' + shortDate(m.joined) : ''].filter(Boolean).join(' · '))}</p>
      ${m.request ? `<p class="coord-request"><strong>${escapeHTML(m.request)} requested</strong>${m.requestUntil ? ` until ${escapeHTML(shortDate(m.requestUntil))}` : ''}${m.requestNote ? `: “${escapeHTML(m.requestNote)}”` : ''} <button class="text-button" type="button" data-coord-request="${escapeHTML(m.name)}" data-to="${m.request === 'Pause' ? 'Paused' : 'Active'}">${m.request === 'Pause' ? 'Approve pause' : 'Set Active'}</button><button class="text-button" type="button" data-coord-request="${escapeHTML(m.name)}" data-to="">Dismiss</button></p>` : ''}
      <div class="coord-row"><label>Status ${selectHTML('name="status"', ['Active', 'Paused', 'Needs Check-In', 'Inactive', 'Alumni'], m.status)}</label><label class="grow">Notes (coordinators only)<input name="notes" type="text" maxlength="1000" value="${escapeHTML(m.notes || '')}"></label><button class="button" type="submit">Save</button></div>
    </form>`).join('') || '<p class="quiet">No members yet.</p>'}
    ${coordAccounts(c)}
    <form class="coord-card coord-add" data-coord-form="member-new"><label class="grow">Add someone to the roster<input name="name" type="text" maxlength="80" placeholder="Name as it appears in Disco" required></label><button class="button secondary" type="submit">Add</button></form>
    <p class="quiet">Nobody is removed automatically. Inactive members and alumni keep their history and the open Social & Sharing resources.</p>`;
}
// Creators' own passwords and bios: a coordinator can reset a forgotten password or take a bio down.
// Before launch: who on the current Squad list has claimed their name and set their password.
function coordClaims(c) {
  const list = c.accounts || [], base = baseSquadNames();
  const holder = n => list.find(a => a.hasPassword && (sameName(a.claimed, n) || sameName(a.name, n)));
  // The current Squad by first name, plus everyone else on the roster (approved applicants) by the name they applied with.
  const isBaseClaim = m => base.some(b => sameName(b, m) || (holder(b) && sameName(holder(b).name, m)));
  const squad = [...base, ...c.members.filter(m => !['Inactive', 'Alumni'].includes(m.status) && !isBaseClaim(m.name)).map(m => m.name)];
  const done = squad.filter(holder).length;
  return `<div class="coord-card claims"><div class="app-top"><h3>Profiles claimed</h3><span class="stage ${done === squad.length ? 'stage-published' : 'stage-filming'}">${done} of ${squad.length}</span></div>
    <p class="quiet">Everyone on the roster, including approved applicants, signs in once with the creator password, claims their name (adding their last name if it’s missing) and sets a password. Their roster row switches to their full name.</p>
    <ul class="claim-list">${squad.map(n => { const a = holder(n), match = !a && list.find(x => x.hasPassword && !x.claimed && sameName(String(x.name).split(/\s+/)[0], n));
      return `<li class="${a ? 'done' : ''}"><span aria-hidden="true">${a ? '✓' : ''}</span><strong>${escapeHTML(n)}</strong>${a ? `<span class="quiet">${escapeHTML(a.name) + (a.bioSet && a.bio ? ' · bio added' : ' · no bio yet')}</span>`
        : match ? `<button class="text-button" type="button" data-coord-account="claim" data-name="${escapeHTML(match.name)}" data-claim="${escapeHTML(n)}">Link ${escapeHTML(match.name)}</button>` : '<span class="quiet">Not yet</span>'}</li>`; }).join('')}</ul></div>`;
}
function coordAccounts(c) {
  const list = c.accounts || []; if (!list.length) return '';
  return `<div class="coord-card"><h3>Passwords and bios</h3><p class="quiet">Creators set up their own password with the creator password. If someone forgets theirs, reset it and they set a new one the same way.</p>
    <ul class="acct-list">${list.map(a => `<li><span><strong>${escapeHTML(a.name)}</strong><span class="quiet">${escapeHTML([a.hasPassword ? (a.lastSignIn && dateValid(a.lastSignIn.slice(0, 10)) ? 'last signed in ' + shortDate(a.lastSignIn.slice(0, 10)) : 'password set') : 'reset, waiting for a new password', a.bioSet ? (a.bio ? 'wrote a bio' : 'deleted their bio') : ''].filter(Boolean).join(' · '))}</span>${a.bio ? `<span class="acct-bio">“${escapeHTML(a.bio)}”</span>` : ''}</span>
      <span class="acct-actions">${a.hasPassword ? `<button class="text-button" type="button" data-coord-account="reset" data-name="${escapeHTML(a.name)}">Reset password</button>` : ''}${a.bio ? `<button class="text-button danger" type="button" data-coord-account="clear-bio" data-name="${escapeHTML(a.name)}">Take bio down</button>` : ''}</span></li>`).join('')}</ul></div>`;
}
const standingClass = s => ({ 'On track': 'stage-published', 'Reminder': 'stage-filming', 'Needs review': 'stage-casting stage-alert', 'Paused': 'stage-idea' })[s] || 'stage-idea';
/* The bi-weekly brief template: every brief has the same parts, in this order, each with what to write and an example.
   [key, label, type, example (placeholder), what to write (hint)] */
const BRIEF_PARTS = [
  ['Brief at a glance', 'These show at the top of the brief and on each creator’s dashboard card: a creator should get the whole idea from them alone.', [
    ['title', 'Brief title', 'text', 'Holiday Registry Rush', 'A short campaign name, 2–5 words'],
    ['theme', 'Theme or concept', 'text', 'Help families sort what’s worth registering for before the holidays', 'One sentence: the idea and who it helps'],
    ['weekStart', 'Starts', 'date', '', 'The Monday the brief begins, right after the last brief ends'],
    ['weekEnd', 'Ends', 'date', '', 'Leave blank for two weeks'],
    ['format', 'Format', 'text', 'Reel or carousel', 'Reel, carousel or story'],
    ['length', 'Length', 'text', 'About 15–30 seconds', 'A target runtime or slide count'],
    ['window', 'Publishing window', 'text', 'Anytime these two weeks', 'When to post within the two weeks'],
    ['cta', 'Call to action', 'text', 'Explore the free Baby Concierge service', 'One action, tied to the theme']]],
  ['Concepts & creative direction', 'Two or three ways into the theme, one per line, plus what a strong post looks like. The first 220 characters show on the dashboard card, so lead with the best concept. Keep babies’ faces, clients’ details and other shoppers out of frame.', [
    ['direction', 'Concepts & creative direction', 'textarea', '1. “Register for this, skip that”: one swap per clip.\n2. Your three must-haves under $50, in-store.\n3. Answer the registry question you hear most this month.\nGood looks like a friendly expert in the aisle: real products, quick reasons, no hard sell.']]],
  ['Trending audios', 'Two to four audios, one per line. Check each link opens and the audio is available to the account creators post from (some aren’t available to business accounts).', [
    ['audios', 'Trending audios', 'textarea', 'Audio name — link — how to use it with the theme']]],
  ['Hooks & talking points', 'Three to five hooks for the first three seconds, written the way someone would say them out loud, then two or three talking points checked against the brand’s own materials.', [
    ['hooks', 'Hooks & talking points', 'textarea', 'Hook: “Three things I’d never put on my registry.”\nHook: “A baby gear specialist’s holiday registry rules.”\nTalking point: a checked fact or tip']]],
  ['Upcoming launches', 'Only launches that are already public, each with a date and a source link. Leave blank when there’s nothing to share.', [
    ['launches', 'Upcoming launches', 'textarea', 'Product — launch date — why it matters to families — source link']]],
  ['Deliverables', 'What a post from this brief looks like and how it fits the commitments: one feed post a month, one story a week. Briefs are inspiration, so word it as an option, not an assignment.', [
    ['deliverables', 'Deliverables', 'textarea', 'A reel or carousel from this brief can be your feed post for the month. For a story, share one registry swap with a poll sticker. Log either one from your dashboard once it’s live.']]],
  ['Assets, resources & guidelines', 'Only links Creators Club members can open. Product and brand rules go in guidelines. Never promise payment, brand deals, exposure or acceptance.', [
    ['resources', 'Assets & resources (links welcome)', 'textarea', 'B-roll library → Registry clips; Brand & voice guide'],
    ['guidelines', 'Brand or product guidelines', 'textarea', 'Use product names exactly as the brand writes them; share prices only from the retailer’s current listing.']]]
];
const BRIEF_FIELDS = BRIEF_PARTS.flatMap(p => p[2]);
// Checked before Save & publish (not saved anywhere; it's a last look).
const BRIEF_CHECKS = ['Title, theme, dates, format, length, window and call to action are filled in', 'The start date follows the last brief’s end, with no gap or overlap', 'Every audio and resource link opens for a Creators Club member', 'Launches are public and have a source', 'No babies’ faces, client details or private information in examples or assets', 'No promises of payment, brand deals, exposure or acceptance', 'Previewed: it reads well as creators will see it'];
const isoPlus = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
// A new brief starts the day after the latest brief ends (a brief with no end runs two weeks), else next Monday.
function nextBriefStart(briefs) {
  const ends = (briefs || []).filter(b => b.weekStart).map(b => b.weekEnd || isoPlus(b.weekStart, 13)).sort();
  if (ends.length) return isoPlus(ends[ends.length - 1], 1);
  const t = new Date().toLocaleDateString('en-CA'), dow = new Date(t + 'T12:00:00Z').getUTCDay();
  return isoPlus(t, ((8 - dow) % 7) || 7);
}
function briefField([k, label, type, ph, hint], b, solo = false) {
  const id = 'bf-' + k, hid = hint ? ` aria-describedby="${id}-h"` : '', place = ph ? ` placeholder="${escapeHTML(ph)}"` : '';
  const control = type === 'textarea' ? `<textarea id="${id}" name="${k}" maxlength="3000"${place}${hid}>${escapeHTML(b[k] || '')}</textarea>`
    : `<input id="${id}" name="${k}" type="${type}" maxlength="300" value="${escapeHTML(b[k] || '')}"${place}${hid}>`;
  return `<div class="${type === 'textarea' ? 'wide' : ''}"><label for="${id}"${solo ? ' class="sr-only"' : ''}>${label}</label>${control}${hint ? `<span class="brief-hint" id="${id}-h">${escapeHTML(hint)}</span>` : ''}</div>`;
}
// Briefs: create, preview, edit, duplicate, publish/unpublish, archive and delete.
const briefStage = (b, c) => `<span class="stage ${b.status === 'Published' ? 'stage-published' : b.status === 'Draft' ? 'stage-filming' : 'stage-idea'}">${b.id === c.current ? 'Current' : escapeHTML(b.status)}</span>`;
function coordBriefs(c) {
  if (briefDraft) {
    const b = briefDraft, live = b.status === 'Published';
    return `<form class="coord-card brief-editor" data-coord-form="brief"><h3>${b.id ? `Edit “${escapeHTML(b.title || b.theme || 'brief')}”` : 'New brief'}</h3>
      <p class="quiet">Every brief follows this template, so creators always know where to look. Give direction, not a script: same strategy, room for each creator’s voice. Leave a part blank rather than writing “TBD”; blank parts don’t show to creators.${live ? ' This brief is live: changes show to creators as soon as you save.' : ''}</p>
      ${BRIEF_PARTS.map(([name, about, fields], i) => `<fieldset class="brief-part-edit"><legend><span class="brief-step">${i + 1}</span>${escapeHTML(name)}</legend>${fields.length > 1 ? `<p class="brief-about">${escapeHTML(about)}</p>` : ''}
        <div class="brief-fields">${fields.map(f => fields.length > 1 ? briefField(f, b) : briefField([f[0], f[1], f[2], f[3], about], b, true)).join('')}</div></fieldset>`).join('')}
      ${live ? '' : `<fieldset class="brief-part-edit brief-checks"><legend>Before you publish</legend>${BRIEF_CHECKS.map((x, i) => `<label class="check"><input type="checkbox" data-brief-check="${i}"><span>${escapeHTML(x)}</span></label>`).join('')}</fieldset>`}
      <div class="form-actions"><button class="button" type="submit">${live ? 'Save changes' : 'Save draft'}</button>${live ? '' : '<button class="button secondary" type="submit" data-publish>Save &amp; publish</button>'}<button class="button secondary" type="button" data-coord-cancel>Cancel</button>${b.id ? `<button class="text-button danger" type="button" data-coord-brief-del="${escapeHTML(b.id)}">Delete</button>` : ''}</div></form>`;
  }
  const v = briefView && c.briefs.find(b => b.id === briefView.id);
  if (v && briefView.mode === 'preview') return `<div class="coord-card brief-preview"><div class="app-top"><p class="club-kicker">${escapeHTML(weekRange(v) || 'No dates yet')} · Brief preview</p>${briefStage(v, c)}</div>
      <h3>${escapeHTML(v.title || v.theme || 'Untitled')}</h3>${briefSections(v) || '<p class="quiet">Nothing in this brief yet.</p>'}
      <div class="button-row"><button class="button" type="button" data-coord-edit="${escapeHTML(v.id)}">Edit</button><button class="button secondary" type="button" data-coord-back>Back to briefs</button></div></div>`;
  return `<div class="button-row"><button class="button" type="button" data-coord-new-brief>New brief</button></div>
    ${c.briefs.length ? `<ul class="coord-list">${c.briefs.map(b => {
      const confirm = briefView && briefView.mode === 'delete' && briefView.id === b.id;
      return `<li class="coord-card"><div class="app-top"><strong>${escapeHTML(b.title || b.theme || 'Untitled')}</strong>${briefStage(b, c)}</div>
      <p class="quiet">${escapeHTML([weekRange(b) || 'No dates yet', b.format, b.updatedBy ? 'updated by ' + b.updatedBy : ''].filter(Boolean).join(' · '))}</p>
      ${confirm ? `<div class="coord-confirm"><p><strong>Delete “${escapeHTML(b.title || b.theme || 'this brief')}”?</strong> It comes out of the app and the program sheet.${b.status === 'Published' ? ' Creators stop seeing it right away.' : ''} Posts already logged for it keep its name.</p>
        <div class="button-row"><button class="button danger" type="button" data-coord-brief="delete" data-id="${escapeHTML(b.id)}">Delete</button><button class="button secondary" type="button" data-coord-back>Keep it</button></div></div>`
      : `<div class="trk-links"><button class="text-button" type="button" data-coord-preview="${escapeHTML(b.id)}">Preview</button><button class="text-button" type="button" data-coord-edit="${escapeHTML(b.id)}">Edit</button><button class="text-button" type="button" data-coord-brief="duplicate" data-id="${escapeHTML(b.id)}">Duplicate for the next brief</button>${b.status === 'Published' ? `<button class="text-button" type="button" data-coord-brief="unpublish" data-id="${escapeHTML(b.id)}">Unpublish</button>` : `<button class="text-button" type="button" data-coord-brief="publish" data-id="${escapeHTML(b.id)}">Publish</button>`}${b.status !== 'Archived' ? `<button class="text-button" type="button" data-coord-brief="archive" data-id="${escapeHTML(b.id)}">Archive</button>` : ''}<button class="text-button danger" type="button" data-coord-brief-del="${escapeHTML(b.id)}">Delete</button></div>`}</li>`; }).join('')}</ul>`
      : emptyState('No briefs yet.', 'Create the first brief: trending audios, hooks, concepts or upcoming launches. One every other week; it stays a draft until you publish it.', '', ICON.spark)}
    <p class="quiet">You can also edit briefs right in the “Creators Club program” sheet in the shared drive.</p>`;
}
/* Casting calls creators posted. Public ones wait here: approve them for the public page, or keep them in the Creators Club. */
function coordCalls(c) {
  const calls = c.calls || [], waits = x => x.audience === 'public' && x.review === 'waiting' && x.status !== 'closed';
  const card = x => { const [cls, label] = callState(x); return `<li class="coord-card">
    <div class="app-top"><strong>${escapeHTML(x.title)}</strong><span class="quiet">${escapeHTML([x.lead ? 'Posted by ' + x.lead : '', x.posted ? shortDate(x.posted.slice(0, 10)) : ''].filter(Boolean).join(' · '))}</span></div>
    <p>${escapeHTML(x.description)}</p>
    <dl class="coord-facts">${[['People submit', { video: 'Videos', photo: 'Photos', both: 'Photos or videos' }[mediaKey(x)]], [{ video: 'What to film', photo: 'What to photograph', both: 'What to send' }[mediaKey(x)], x.instructions], [MEDIA[mediaKey(x)].how, (x.steps || []).join(' / ')], ['Questions', (x.questions || []).join(' / ')], ['Due', x.deadline ? shortDate(x.deadline) : ''], ['Responses', String(x.responses || 0)]].filter(f => f[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHTML(v)}</dd></div>`).join('')}</dl>
    ${waits(x) ? `<div class="coord-row"><label class="grow">Note to ${escapeHTML(String(x.lead || 'the poster').split(/\s+/)[0])} (optional)<input type="text" maxlength="300" data-call-note="${escapeHTML(x.id)}"></label></div>
      <div class="button-row"><button class="button" type="button" data-coord-call="${escapeHTML(x.id)}" data-decision="approve">Approve for the public page</button><button class="button secondary" type="button" data-coord-call="${escapeHTML(x.id)}" data-decision="club">Keep it in the Creators Club</button></div>`
      : `<div class="coord-row"><span class="call-state call-${cls}">${label}</span><button class="text-button" type="button" data-action="call-edit" data-call="${escapeHTML(x.id)}">Edit</button><button class="text-button" type="button" data-coord-call="${escapeHTML(x.id)}" data-decision="${x.status === 'closed' ? 'open' : 'close'}">${x.status === 'closed' ? 'Reopen' : 'Close'}</button></div>`}
  </li>`; };
  const waiting = calls.filter(waits), rest = calls.filter(x => !waits(x));
  return `<p class="quiet">Any creator can post a casting call. Creators Club calls go live right away; public calls wait here until one of you approves them.</p>
    <h3 class="cal-head">Waiting for public approval</h3>${waiting.length ? `<ul class="coord-list">${waiting.map(card).join('')}</ul>` : '<p class="quiet">Nothing waiting.</p>'}
    <h3 class="cal-head">All casting calls</h3>${rest.length ? `<ul class="coord-list">${rest.map(card).join('')}</ul>` : '<p class="quiet">No casting calls posted yet.</p>'}`;
}
/* Made by the Squad (Dec 23, 2026): add a Reel once it's live on Instagram, and it shows in Made by the Squad for everyone.
   Edit, hide or show it again here. The cover is made on this device: cropped to 4:5 and made small (360 × 450 JPEG). */
const MADE_COVER_W = 360, MADE_COVER_H = 450, MADE_COVER_MAX = 44000;
function madeCoverFrom(file) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return reject(new Error('Use a JPEG, PNG or WebP image.'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That image didn’t open. Try a JPEG or PNG.')); };
    img.onload = () => {
      URL.revokeObjectURL(url);
      const ratio = MADE_COVER_W / MADE_COVER_H, w = img.naturalWidth, h = img.naturalHeight;
      const sw = w / h > ratio ? h * ratio : w, sh = w / h > ratio ? h : w / ratio; // the middle of the image, at 4:5
      for (const scale of [1, 0.8]) {
        const c = document.createElement('canvas'); c.width = Math.round(MADE_COVER_W * scale); c.height = Math.round(MADE_COVER_H * scale);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, c.width, c.height);
        for (const q of [0.85, 0.75, 0.65, 0.55, 0.45]) { const d = c.toDataURL('image/jpeg', q); if (d.length <= MADE_COVER_MAX) return resolve(d); }
      }
      reject(new Error('That image is too detailed to use as a cover. Try a simpler frame.'));
    };
    img.src = url;
  });
}
const madeStage = m => `<span class="stage ${m.status === 'Published' ? 'stage-published' : 'stage-idea'}">${m.status === 'Published' ? 'On the page' : 'Hidden'}</span>`;
function coordMade(c) {
  const list = c.made || [];
  if (madeDraft) {
    const m = madeDraft, id = 'mf-', cover = m.coverNew || m.cover || '';
    const field = (k, label, type, extra = '', hint = '') => `<div${type === 'textarea' ? ' class="wide"' : ''}><label for="${id}${k}">${label}</label>${type === 'textarea'
      ? `<textarea id="${id}${k}" name="${k}" maxlength="300"${extra}>${escapeHTML(m[k] || '')}</textarea>`
      : `<input id="${id}${k}" name="${k}" type="${type}" value="${escapeHTML(Array.isArray(m[k]) ? m[k].join(', ') : m[k] || '')}"${extra}>`}${hint ? `<span class="brief-hint">${escapeHTML(hint)}</span>` : ''}</div>`;
    return `<form class="coord-card brief-editor" data-coord-form="made"><h3>${m.id ? `Edit “${escapeHTML(m.title || 'Reel')}”` : 'Add a published Reel'}</h3>
      <p class="quiet">Add a Squad Reel once it’s live on Instagram. It shows in Made by the Squad for everyone, with Watch and Share with caption.</p>
      <div class="brief-fields">
        ${field('url', 'Instagram link', 'url', ' required maxlength="500" inputmode="url" placeholder="https://www.instagram.com/reel/…"', 'Open the Reel on Instagram, tap Share, then Copy link.')}
        ${field('title', 'Title', 'text', ' required maxlength="120"')}
        ${field('description', 'What it’s about', 'textarea', ' placeholder="One or two sentences families will see on the card."')}
        ${field('featuring', 'Featuring', 'text', ' maxlength="400" placeholder="Kristin, Lora, Taylor"', 'First names from the caption, in its order, separated by commas. Leave it blank if you’re not sure.')}
        ${field('posted', 'Posted on', 'date', ' max="' + escapeHTML(new Date().toLocaleDateString('en-CA')) + '"')}
        <div class="wide"><label for="${id}cover">Cover</label><input id="${id}cover" type="file" accept="image/jpeg,image/png,image/webp" data-made-cover aria-describedby="${id}cover-h">
          <span class="brief-hint" id="${id}cover-h">A frame from the Reel or its cover, saved to your phone or computer. It’s cropped to 4:5 and made small.${m.id && m.cover ? ' Leave it empty to keep the cover it has.' : ''}</span>
          ${cover ? `<img class="made-cover-preview" src="${escapeHTML(imageUrl(cover))}" alt="Cover preview" width="120" height="150">` : ''}</div>
      </div>
      <div class="form-actions"><button class="button" type="submit">${m.id ? 'Save changes' : 'Add to Made by the Squad'}</button><button class="button secondary" type="button" data-coord-cancel>Cancel</button></div></form>`;
  }
  return `<div class="button-row"><button class="button" type="button" data-coord-made-new>Add a published Reel</button></div>
    <p class="quiet">Reels you add show in Made by the Squad for everyone, after the ones already there. Hide one to take it off the page; it stays here, and nothing is deleted.</p>
    ${list.length ? `<ul class="coord-list">${list.map(m => `<li class="coord-card made-row">${m.cover ? `<img src="${escapeHTML(imageUrl(m.cover))}" alt="" width="60" height="75" loading="lazy">` : ''}<div>
      <div class="app-top"><strong>${escapeHTML(m.title)}</strong>${madeStage(m)}</div>
      <p class="quiet">${escapeHTML([m.posted ? 'Posted ' + shortDate(m.posted) : '', m.featuring && m.featuring.length ? 'Featuring ' + m.featuring.join(', ') : 'No credits yet', m.updatedBy ? 'updated by ' + m.updatedBy : ''].filter(Boolean).join(' · '))}</p>
      <div class="trk-links">${externalLink(m.url, 'Open on Instagram', 'text-button')}<button class="text-button" type="button" data-coord-made-edit="${escapeHTML(m.id)}">Edit</button><button class="text-button" type="button" data-coord-made="${m.status === 'Published' ? 'hide' : 'show'}" data-id="${escapeHTML(m.id)}">${m.status === 'Published' ? 'Hide' : 'Show'}</button></div></div></li>`).join('')}</ul>`
      : emptyState('No Reels added here yet.', 'When the Squad posts a new Reel, add it here and it shows in Made by the Squad right away.', '', ICON.play)}
    <p class="quiet">Reels added before Dec 23, 2026 are built into the page and aren’t listed here. You can also edit this list in the “Made by the Squad” tab of the program sheet.</p>`;
}
const madeChanged = () => { if (typeof loadMade === 'function') { madeState = 'idle'; loadMade(); } };
function coordContent(c) {
  return c.submissions.length ? `<ul class="coord-list">${c.submissions.map(s => `<li class="coord-card coord-sub"><div class="app-top"><strong>${escapeHTML(s.name)}</strong><span class="quiet">${escapeHTML(shortDate(s.date || s.submitted.slice(0, 10)))}</span></div>
      <p>${escapeHTML(subLabel(s))}${s.note ? ` · “${escapeHTML(s.note)}”` : ''}</p>
      <div class="coord-row">${externalLink(s.url, 'Open the post', 'text-button')}<label>Status ${selectHTML(`data-coord-sub="${escapeHTML(s.id)}"`, ['Submitted', 'Counted', 'Needs changes'], s.status)}</label></div></li>`).join('')}</ul>`
    : emptyState('Nothing logged yet.', 'Feed posts and stories creators log show up here.', '', ICON.play);
}
function coordParticipation(c) {
  const order = { 'Needs review': 0, 'Reminder': 1, 'On track': 2, 'Paused': 3 }, st = c.settings;
  const rows = c.participation.slice().sort((a, b) => (order[a.standing] ?? 4) - (order[b.standing] ?? 4));
  const dots = (list, label, tip) => list.length ? `<p class="week-dots" aria-label="${label}"><span class="dots-label">${label}</span>${list.slice().reverse().map(h => `<span class="${!h.finished ? 'now' : h.met ? 'met' : 'miss'}" title="${escapeHTML(tip(h) + ': ' + (h.finished ? (h.met ? 'met' : 'missed') : 'in progress'))}">${!h.finished ? '…' : h.met ? '✓' : '·'}</span>`).join('')}</p>` : '';
  return `<p class="quiet">From the guidelines: ${plural(st.requiredPosts, 'feed post')} a month and ${plural(st.requiredStories, 'story', 'stories')} a week. Reminder after ${plural(st.storyReminderWeeks, 'week')} without a story or ${plural(st.postReminderMonths, 'month')} without a feed post; check-in after ${st.storyReviewWeeks} weeks or ${st.postReviewMonths} months. Suggestions only: nothing changes until you update someone on the Roster tab.</p>
    ${rows.length ? `<ul class="coord-list">${rows.map(p => `<li class="coord-card"><div class="app-top"><strong>${escapeHTML(p.name)}</strong><span class="stage ${standingClass(p.standing)}">${escapeHTML(p.standing)}</span></div>
      <p class="quiet">${[p.monthsFinished ? `feed posts ${p.monthsMet} of ${plural(p.monthsFinished, 'month')}` : '', p.weeksFinished ? `stories ${p.weeksMet} of ${plural(p.weeksFinished, 'week')}` : '', p.missedMonths ? `no feed post for ${plural(p.missedMonths, 'month')}` : '', p.missedWeeks ? `no story for ${plural(p.missedWeeks, 'week')}` : ''].filter(Boolean).join(' · ') || 'No finished weeks yet'}</p>
      ${dots(p.months || [], 'Months', h => h.month)}${dots(p.weeks || [], 'Weeks', h => 'Week of ' + shortDate(h.weekStart))}
      ${p.standing === 'Needs review' && p.status !== 'Needs Check-In' ? `<button class="text-button" type="button" data-coord-request="${escapeHTML(p.name)}" data-to="Needs Check-In" data-keep>Mark “Needs Check-In”</button>` : ''}</li>`).join('')}</ul>` : '<p class="quiet">Add members on the Roster tab to start tracking.</p>'}`;
}
function coordAnalytics(c) {
  const a = { lastWeek: {}, lastMonth: {}, thisWeek: {}, thisMonth: {}, ...c.analytics }, tile = (n, label, note = '') => `<div class="stat-tile"><strong>${n}</strong><span>${label}</span>${note ? `<em>${note}</em>` : ''}</div>`;
  const pct = r => r && r.rate != null ? r.rate + '%' : '—';
  const monthName = ym => ym ? new Date(ym + '-15T12:00:00Z').toLocaleDateString('en-US', { month: 'long' }) : '';
  return `<div class="stat-grid">
    ${tile(a.activeCreators, 'Active creators')}
    ${tile(pct(a.lastWeek), 'Shared a story last week', a.lastWeek.eligible ? `${a.lastWeek.met} of ${a.lastWeek.eligible}` : 'No finished weeks yet')}
    ${tile(pct(a.lastMonth), `Posted to their feed in ${escapeHTML(monthName(a.lastMonth.month))}`, a.lastMonth.eligible ? `${a.lastMonth.met} of ${a.lastMonth.eligible}` : 'No finished months yet')}
    ${tile(a.thisWeek.stories, 'Stories this week', `${plural(a.thisWeek.creators, 'creator')} so far`)}
    ${tile(a.thisMonth.posts, 'Feed posts this month', `${plural(a.thisMonth.creators, 'creator')} so far`)}
    ${tile(a.publishedLinks, 'Links shared')}
    ${tile(publishedProjects().length, 'Squad Reels published', 'From Made by the Squad')}
    ${tile(a.briefsRun, 'Briefs sent')}
  </div>
  <p class="flow-note"><strong>Reach and engagement aren’t tracked yet.</strong> They need a verified source (like Instagram insights shared by each creator). Until then, nothing here estimates or invents them. Community engagement (comments, likes, story replies) isn’t tracked either.</p>`;
}
function coordSettings(c) {
  const s = c.settings, num = (k, label) => `<label>${label}<input name="${k}" type="number" min="0" max="20" value="${escapeHTML(String(s[k]))}"></label>`;
  return `<form class="coord-card" data-coord-form="settings"><h3>Commitments</h3><p class="quiet">Set from the Creators Club guidelines. Changes apply right away.</p>
    <div class="brief-fields">${num('requiredPosts', 'Feed posts each month')}${num('requiredStories', 'Stories each week')}${num('storyReminderWeeks', 'Weeks without a story before a reminder')}${num('storyReviewWeeks', 'Weeks without a story before a check-in')}${num('postReminderMonths', 'Months without a feed post before a reminder')}${num('postReviewMonths', 'Months without a feed post before a check-in')}${num('briefEveryWeeks', 'Weeks between briefs')}
    <label class="wide">Creator Circle link<input name="creatorCircleUrl" type="url" value="${escapeHTML(s.creatorCircleUrl || content.creatorCircleUrl || '')}" placeholder="https://tot-squad-hub.disco.co/channel/…"></label></div>
    <div class="form-actions"><button class="button" type="submit">Save settings</button></div></form>
    <form class="coord-card" data-coord-form="creator-password"><h3>Creator password</h3><p class="quiet">The shared password new and reset members use once, to set up their own. It can’t sign anyone in or open any data by itself. Changing it doesn’t affect anyone who already has their own password.</p>
    <div class="brief-fields"><label class="wide">New creator password<input name="creatorPassword" type="text" minlength="8" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="At least 8 characters"></label></div>
    <div class="form-actions"><button class="button" type="submit">Change the creator password</button></div></form>
    <div class="flow-note"><strong>Coming later: brand partnerships.</strong><p>Briefs are all voluntary community content today. Sponsored campaigns, paid UGC, licensing and compensation would be a separate brief type with its own consent and disclosure steps, and aren’t live.</p></div>
`;
}
const formData = f => Object.fromEntries([...f.querySelectorAll('input[name],select[name],textarea[name]')].map(el => [el.name, el.value.trim()]));
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.matches && t.matches('[data-club-name]')) { storageSet(UPLOAD_NAME_KEY, t.value); club = null; loadClub(); return; }
    if (t.matches && t.matches('[data-coord-sub]')) refreshCoord('admin-sub', { id: t.dataset.coordSub, status: t.value }, 'Saved.');
    if (t.matches && t.matches('[data-made-cover]') && madeDraft) {
      const form = t.closest('form'), keep = formData(form); status.textContent = 'Making the cover…';
      madeCoverFrom(t.files && t.files[0]).then(d => { madeDraft = { ...madeDraft, ...keep, coverNew: d }; status.textContent = ''; renderCoord(); body.querySelector('[data-made-cover]')?.focus(); })
        .catch(err => { status.textContent = err.message; t.value = ''; });
    }
  });
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-coord-made],[data-coord-made-new],[data-coord-made-edit],[data-coord-call],[data-coord-tab],[data-coord-filter],[data-coord-seed],[data-coord-request],[data-coord-new-brief],[data-coord-edit],[data-coord-brief],[data-coord-cancel],[data-coord-account],[data-coord-preview],[data-coord-brief-del],[data-coord-back]');
    if (!t || !coord) return;
    const d = t.dataset;
    if (d.coordCall) { const note = document.querySelector(`[data-call-note="${CSS.escape(d.coordCall)}"]`); refreshCoord('admin-call', { id: d.coordCall, decision: d.decision, note: note ? note.value : '' }, { approve: 'Approved. It’s on the public page now.', club: 'Kept in the Creators Club. It stays live for creators.', close: 'Closed.', open: 'Reopened.' }[d.decision] || 'Saved.').then(() => { if (typeof loadCalls === 'function') loadCalls(); }); return; }
    if (d.coordTab) { coordTab = d.coordTab; briefDraft = null; briefView = null; madeDraft = null; status.textContent = ''; renderCoord(); return; }
    if ('coordMadeNew' in d) { madeDraft = {}; renderCoord(); body.querySelector('#mf-url')?.focus(); return; }
    if (d.coordMadeEdit) { madeDraft = { ...((coord.made || []).find(m => m.id === d.coordMadeEdit) || {}) }; renderCoord(); return; }
    if (d.coordMade) { refreshCoord('admin-made', { op: d.coordMade, reel: { id: d.id } }, d.coordMade === 'hide' ? 'Hidden. It’s off the page now.' : 'It’s back on the page.').then(r => { if (r) madeChanged(); }); return; }
    if (d.coordFilter) { coordFilter = d.coordFilter; renderCoord(); return; }
    if ('coordSeed' in d) { const people = [content.leader, ...(content.featuredSpecialists || [])].filter(p => p && p.name).map(p => ({ name: p.name, market: p.region || '', instagram: p.instagram || '' })); refreshCoord('admin-seed', { members: people }, 'Roster updated.'); return; }
    if ('coordRequest' in d) { refreshCoord('admin-member', { name: d.coordRequest, ...(d.to ? { status: d.to } : {}), ...('keep' in d ? {} : { clearRequest: true }) }, 'Saved.'); return; }
    if ('coordNewBrief' in d) { briefDraft = { weekStart: nextBriefStart(coord.briefs) }; briefView = null; renderCoord(); return; }
    if (d.coordEdit) { briefDraft = { ...(coord.briefs.find(b => b.id === d.coordEdit) || {}) }; briefView = null; renderCoord(); return; }
    if ('coordCancel' in d || 'coordBack' in d) { briefDraft = null; briefView = null; madeDraft = null; status.textContent = ''; renderCoord(); return; }
    if (d.coordPreview) { briefView = { id: d.coordPreview, mode: 'preview' }; renderCoord(); return; }
    if (d.coordBriefDel) { briefDraft = null; briefView = { id: d.coordBriefDel, mode: 'delete' }; renderCoord(); return; }
    if (d.coordAccount) { refreshCoord('admin-account', { name: d.name, op: d.coordAccount, claim: d.claim || '' }, d.coordAccount === 'reset' ? `Password reset. ${d.name} can set a new one with the creator password.` : d.coordAccount === 'claim' ? `${d.name} now has ${d.claim} on the roster.` : 'Bio taken down.'); return; }
    if (d.coordBrief) { briefView = null; refreshCoord('admin-brief', { op: d.coordBrief, brief: { id: d.id } }, { duplicate: 'Copied as a draft for the next brief.', publish: 'Published. Creators see it now.', unpublish: 'Back to draft.', archive: 'Archived.', delete: 'Brief deleted.' }[d.coordBrief]); return; }
  });
  document.addEventListener('submit', async e => {
    const f = e.target.closest && e.target.closest('[data-coord-form]'); if (!f) return;
    e.preventDefault(); const v = formData(f), kind = f.dataset.coordForm;
    if (kind === 'app') refreshCoord('admin-app', { id: f.dataset.id, status: v.status, notes: v.notes }, v.status === 'Approved' ? 'Approved and added to the roster.' : 'Saved.');
    if (kind === 'member') refreshCoord('admin-member', { name: f.dataset.name, status: v.status, notes: v.notes }, 'Saved.');
    if (kind === 'member-new') refreshCoord('admin-member', { name: v.name, status: 'Active' }, 'Added.');
    if (kind === 'settings') refreshCoord('admin-settings', { settings: v }, 'Settings saved.');
    if (kind === 'creator-password') { if (String(v.creatorPassword || '').length < 8) return toast('Use at least 8 characters.'); refreshCoord('admin-settings', { settings: {}, creatorPassword: v.creatorPassword }, 'Creator password changed. Share the new one privately, like in the Creator Circle.'); }
    if (kind === 'brief') { const publish = !!(e.submitter && 'publish' in e.submitter.dataset), live = briefDraft && briefDraft.status === 'Published';
      if (publish) { const open = [...f.querySelectorAll('[data-brief-check]')].find(x => !x.checked); if (open) { status.textContent = 'Check each item under “Before you publish” first, or save it as a draft.'; open.focus(); return; } }
      const res = await refreshCoord('admin-brief', { op: 'save', publish, brief: { ...v, id: briefDraft && briefDraft.id || '' } }, publish ? 'Saved and published. Creators see it now.' : live ? 'Saved. Creators see the changes now.' : 'Saved as a draft. Publish it when it’s ready.');
      if (res) { briefDraft = null; briefView = null; renderCoord(); } }
    if (kind === 'made') {
      const twin = !madeDraft.id && typeof postId === 'function' && allProjects.some(p => !p.live && postId(p.publishedReelUrl) && postId(p.publishedReelUrl) === postId(v.url));
      if (!REEL_LINK.test(v.url)) { status.textContent = 'Use the Reel’s Instagram link, like https://www.instagram.com/reel/…'; return f.querySelector('[name="url"]').focus(); }
      if (twin) { status.textContent = 'That Reel is already in Made by the Squad.'; return f.querySelector('[name="url"]').focus(); }
      if (!v.title) { status.textContent = 'Give the Reel a title.'; return f.querySelector('[name="title"]').focus(); }
      const res = await refreshCoord('admin-made', { op: 'save', reel: { ...v, id: madeDraft.id || '', cover: madeDraft.coverNew || '' } }, madeDraft.id ? 'Saved. Made by the Squad shows the change.' : 'Added. It’s in Made by the Squad now.');
      if (res) { madeDraft = null; renderCoord(); madeChanged(); } }
  });
}
if (typeof modal !== 'undefined' && modal.addEventListener) modal.addEventListener('close', () => modal.classList.toggle('coord', false));
if (has('#club-dash')) loadClub();
