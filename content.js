/* Public content only. See README.md before adding links, credits or dates.
   Run `node scripts/validate-content.cjs` after editing. */
window.HUB_CONTENT = {
  // A date-only deadline expires at the end of that day in this timezone.
  timeZone: 'America/Phoenix',
  appUrl: 'https://tot-squad-hub.disco.co/page-app/UHJvZHVjdEFwcDozODQzNTg=?u=8d8e2732-9268-481e-9d53-1363df5e83ca&drawerTab=analytics',
  discoUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx',
  // The Squad's open Instagram group chat (invite link). Shown on the landing page and the member dashboard.
  squadChatUrl: 'https://ig.me/j/hTZzg7b07ZRFT3eU/',
  // Private Creator Circle channel in Disco (coordinators can override it in Coordinator tools > Settings).
  creatorCircleUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjM0ODYw',
  // Tot Squad's Canva social templates (Instagram post, 4:5). Opening the link makes the viewer their own copy in Canva.
  socialTemplatesUrl: 'https://canva.link/ifqvvtay28yrfmk',
  // Creators Club guidelines (from "Tot Squad Creator's Club: Purpose, Expectations, & Community Guidelines").
  // Shown in the toolkit, on the application and when a creator sets up their password. The tracking in
  // apps-script/club.gs follows the expectations: 1 feed post a month, 1 story a week, a brief every other week.
  clubGuidelines: {
    purpose: 'The Creator’s Club exists to build mutual visibility, professional credibility, and genuine relationship-centered collaboration within Tot Squad.',
    goals: [
      ['Increase visibility', 'Help Tot Squad expand reach + establish ourselves as trusted voices in the baby gear industry'],
      ['Build community', 'Create genuine professional relationships to feel less isolated + accountable to show up consistently'],
      ['Share expertise', 'Exchange ideas + learn from one another’s unique expertise'],
      ['Encourage collaboration', 'Create opportunities for brand partnerships, guest features, shared content, referrals, + cross-promotion']
    ],
    membership: 'Being part of the Creator’s Club means being an active participant. This is not an artificial engagement inflation pod + we don’t expect anyone to be online 24/7, but we do expect consistency, reciprocity, and a willingness to contribute.',
    expectations: [
      ['1 feed post per month', 'Post at least one reel, carousel, or collab post per month that showcases your expertise as a Baby Specialist, a hot take for the baby gear industry, a unique perspective, promotion of Baby Concierge services, or even education about your specialty (babywearing, CPST, NCS, etc).'],
      ['1 story share per week', 'Share at least one Instagram story each week that highlights your work as a Baby Specialist, introduces your specialty, shares educational content, or connects your audience to something valuable.'],
      ['Community engagement', 'Engage with fellow members: make an effort to interact with other specialists’ content through meaningful comments, likes, shares, + story replies. Celebrate wins: support launches, milestones, new projects, professional achievements, + exciting opportunities.']
    ],
    briefs: 'Every other week, members will receive a brief containing trending audios, hooks, concepts, or upcoming launches for inspiration. Members are welcome to use any hooks, ideas, templates, or b-roll shared with the group.',
    principles: [
      ['Give as much as you take.', 'This community works best when everyone contributes + invests time in the group. Be intentional + take time to learn what other members do, what they’re working on + what makes their expert perspective unique. Follow through on commitments + collaborations you agree to participate in.'],
      ['Authenticity over obligation.', 'We want genuine engagement, not artificially inflated engagement or copy-and-paste comments. Interact because you find something genuinely valuable or interesting!'],
      ['Respect different specialties.', 'Everyone brings a different perspective, audience, experience, and area of expertise. There is no unnecessary competition here + plenty of room for all of us to succeed.'],
      ['Keep participation professional.', 'Be respectful of everyone’s time, expertise, + professional boundaries. Be constructive with feedback, not critical. Represent Tot Squad positively when interacting publicly.']
    ],
    accountability: 'Active participation is important to maintaining the value of this community. We recognize that life, work, and personal responsibilities fluctuate. The goal is consistency, not perfection.',
    accountabilityPoints: [
      'Members should communicate if they need to take a temporary break.',
      'Consistently inactive members may be contacted to check in about their continued participation.',
      'Repeatedly failing to meet membership expectations without communication may result in membership being reconsidered.',
      'We reserve the right to remove members who consistently disregard community guidelines or create an unwelcoming environment.'
    ],
    commitment: 'By joining the Creator’s Club, you’re agreeing to invest in something bigger than your own platform. We’re here to share knowledge, amplify Tot Squad, build meaningful professional relationships, + create opportunities that might not exist if we were working alone!'
  },
  submissionFolderUrl: 'https://drive.google.com/drive/folders/0ADqEscN50JTEUk9PVA',
  // Members' tools need a sign-in. Only the Creators Club script checks passwords: never put a password,
  // or a hash of one, in this file (the site and its repo are public).
  signInRequired: true,
  // Upload form (apps-script/upload.gs). Leave blank to send people to the Drive folders instead.
  uploadEndpoint: 'https://script.google.com/macros/s/AKfycbyJrEWbDp0vWGU__88IlgRf7HXfGXYt6Em1lWOcjFgQhOVY5NGBjjYriE12qVsmXbxMBw/exec',
  submissionInstructionsUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?streamMsgId=44d569be-13ea-47f5-b927-749d09323ad0-HDjH-thn3qn3ddof_GUCA',

  // Idea Bank groups. color: plum, teal, peach or linen.
  series: [
    { id: 'game-shows', label: 'Game Shows & Series', color: 'peach' },
    { id: 'reels', label: 'Content & Reels', color: 'teal' },
    { id: 'registry', label: 'Registry & Client Experience', color: 'plum' },
    { id: 'hub', label: 'Hub Improvements', color: 'linen' }
  ],

  /* Idea Bank. Source: Squad chat, Sep 2 – Nov 17, 2026. Leave date/credit blank when unknown.
     Fields: id, title, series, credit [names], date, summary, titleNote, howItWorks [],
     guidance [], variations [{title, text, credit, date}], notes [], altNames [], questions [],
     stage (idea|filming|editing|published), lead, dueDate, discussionUrl,
     image (optional photo in images/; otherwise the series illustration shows). Published ideas move to completedCollaborations. */
  // Ideas now live in the "Creators Club ideas" sheet (Creators Club folder) and are edited in the app.
  // This list is only the fallback if the sheet can't be reached.
  // Expanded concepts for the Idea Bank. They fill in an idea's concept, steps and filming tips until someone edits
  // that idea in the app. Creators' build-on notes are kept separately, so the original concept is never overwritten.
  ideaConcepts: {
    'baby-gear-game-shows': { concept: 'A recurring series that turns big baby-gear decisions into quick, playful game-show episodes. Each format puts real products in the spotlight, so families learn what matters while laughing along. One decision and one clear takeaway per episode.',
      howItWorks: ['Pick a format: Fund or No Fund, The Stroller Dating Game, Say Yes to the Stroller or a new one.', 'Choose one gear decision families struggle with.', 'Film a 30–60 second episode in store or on a call, ending with the specialist’s pick.', 'Post under one series name so episodes are easy to binge.'] },
    'fund-or-no-fund': { concept: 'A Deal or No Deal–style game. A contestant faces a lineup of covered gear while Jen, as the MotherFunder, calls in with offers. Every reveal teaches why an item is worth funding or not.',
      howItWorks: ['Line up 4–6 covered items.', 'The contestant opens them one at a time while a specialist explains what each one does.', 'Jen calls in as the MotherFunder: fund this item, or keep playing?', 'End with the final pick and why it’s worth it.'],
      guidance: ['Use display or demo items, and keep other shoppers out of the shot.'] },
    'stroller-dating-game': { concept: 'Three strollers are the contestants and a parent-to-be asks the questions. Each stroller “answers” in character through a specialist voice-over or on-screen text, and the parent picks a match for their lifestyle.',
      howItWorks: ['Pick three strollers with different strengths: travel, jogging and everyday.', 'Write three questions parents really ask, like fold, storage and weight.', 'Each stroller answers in character.', 'Reveal the match and why it fits.'] },
    'say-yes-to-the-stroller': { concept: 'A Say Yes to the Dress–style show. A family arrives with a wish list, the specialist pulls options, and the big moment is finding the one. The fun is in the reactions; the value is in the why.',
      howItWorks: ['Open with the family’s must-haves in one line.', 'Show 2–3 options with one quick test each: fold, push, fit in the trunk.', 'Capture the “yes” moment.', 'Close with the specialist’s reason it fits.'],
      guidance: ['Get permission from anyone on camera, and keep babies’ faces out of the shot.'] },
    'like-box-buzzers': { concept: 'Target’s “like” boxes become game-show buzzers. Specialists race to buzz in and answer baby-gear questions, giving the game-show series an easy in-store prop.',
      howItWorks: ['Set up two specialists, each with a box.', 'Ask quick-fire gear questions.', 'First to buzz answers; a wrong answer passes the turn.', 'Keep score on screen and crown a winner.'] },
    'registry-court': { concept: 'Registry choices go on trial. A specialist plays the judge, the item is the defendant, and the evidence is what families actually use. The verdict: keep it on the registry, or case dismissed.',
      howItWorks: ['Pick one item families debate.', 'Make the case for it, then the case against.', 'The judge delivers a verdict in one line.', 'Invite followers to appeal in the comments.'] },
    'love-is-blind-stroller': { concept: 'A Love Is Blind–style format: the parent hears about strollers before seeing them and chooses on features alone. Then the reveal shows whether the look and the specs still match.',
      howItWorks: ['Describe 2–3 strollers by features only, with the product hidden.', 'The parent picks one based on what matters to them.', 'Reveal the stroller.', 'Talk through whether the choice holds up in person.'] },
    'explains-it-all': { concept: 'A Clarissa Explains It All–style showcase. One specialist talks straight to camera about a single topic with a playful 90s feel. Short, punchy explainers families will want to save.',
      howItWorks: ['Pick one question families ask a lot.', 'Explain it straight to camera in under 60 seconds.', 'Add one prop or on-screen list to make it stick.', 'End with a quick tip or a “save this” prompt.'] },
    'anonymous-questions': { example: 'tot-squad-round-up', concept: 'Followers send questions anonymously and the Squad answers them on camera. It makes it easier for families to ask what they really want to know, and it gives the game-show formats a steady supply of questions.',
      howItWorks: ['Collect questions through an anonymous question box.', 'Pick the best few each week.', 'A specialist reads and answers each one in under 30 seconds.', 'Tag the specialist so families can book with them.'],
      guidance: ['Remove names or details that could identify the person who asked.'] },
    'stroll-with-us': { example: 'tot-squad-round-up', concept: 'A walk-and-talk series. A specialist pushes a stroller down the aisle or around the neighborhood and shares what they love about it, and what they don’t. It feels like strolling with a friend who knows gear.',
      howItWorks: ['Pick one stroller and one route.', 'Film vertical while walking, with the stroller in frame.', 'Share three real-life observations as you go.', 'Tag it #StrollWithUs so the series is easy to find.'] },
    'on-duty-off-duty': { example: 'day-in-the-life', concept: 'A carousel pairing each specialist’s on-duty look, in store and ready to help, with a glimpse of their off-duty life. It shows families the real people behind the expertise.',
      howItWorks: ['Each specialist sends two photos: one on duty, one off duty.', 'Add one line about what they love on and off the clock.', 'Build a carousel with one specialist per slide.', 'Tag everyone so families can find them.'] },
    'controversial-items-poll': { concept: 'The baby items people argue about most go to a vote, then specialists weigh in on the results. It sparks comments and helps families decide who an item is really for.',
      howItWorks: ['Choose 3–5 items families disagree on.', 'Run a poll in Stories.', 'Share the results in a Reel or carousel.', 'Add a specialist take on each: who it’s for, and who can skip it.'] },
    'trick-or-treat': { concept: 'A Halloween Reel with a gear twist: tricks are common myths or mistakes, and treats are favorite hacks and must-haves. Playful, seasonal and easy to film in costume.',
      howItWorks: ['List 2–3 tricks and 2–3 treats.', 'Film each as a quick cut, alternating trick and treat.', 'Add costumes or seasonal props if you like.', 'Post in October to ride the season.'] },
    'gotta-have': { example: 'tot-squad-round-up-favorites', concept: 'Baby gear sorted into three friendly tiers: Gotta Have, Nice to Have and Could Survive Without. It helps families prioritize without judgment and invites friendly debate in the comments.' },
    'twas-the-night-before': { example: 'twas-the-night-before-welcome-hours', concept: 'A cozy holiday montage narrated as a rhyme in the style of ’Twas the Night Before Christmas, about the night before Welcome Hours: specialists getting ready, families on their way, and the gear that makes it magic.',
      howItWorks: ['Write a short rhyming script about the night before Welcome Hours.', 'Each specialist films one line or one moment.', 'Cut it together as a montage.', 'Post in December.'] },
    'registry-not-roast': { concept: 'A kind take on registry reviews. Real registries are screen-shared on a group call and specialists sort each item into KEEP, SWAP or SKIP. Helpful and honest, never mean.' },
    'virtual-to-in-store': { concept: 'The full journey in one Reel: a family starts with a virtual appointment, then a specialist hands them off to an in-store visit to test what they shortlisted. It shows how virtual and in-store help work together.',
      howItWorks: ['Film a short moment from the virtual call.', 'Show the shortlist the family leaves with.', 'Film the in-store follow-up as they test those items.', 'End with the family’s final pick.'],
      guidance: ['Get the family’s permission, and keep babies’ faces, names and order details out.'] },
    'two-specialist-welcome-hours': { concept: 'Welcome Hours co-hosted by two specialists, each bringing their own strengths. Families get two perspectives, and specialists get to collaborate and cross-promote.',
      howItWorks: ['Pair specialists with different strengths.', 'Split the session into topics each one leads.', 'Take questions together.', 'Share a joint recap afterward.'] },
    'event-style-welcome-hours': { concept: 'Welcome Hours run as an event, with a theme, a simple schedule and something to look forward to, like a demo station or a live Q&A.',
      howItWorks: ['Pick a theme and a date.', 'Plan 2–3 segments, like a demo, a Q&A and a specialist spotlight.', 'Promote it a week ahead in the Hub and on social.', 'Capture clips during the event for a recap Reel.'] },
    'tipping-option': { concept: 'An easy way for families to say thank you: an optional tip in the survey they receive after an appointment.',
      howItWorks: ['Add an optional tip question to the post-appointment survey.', 'Keep it clearly optional, with a few preset amounts.', 'Send tips to the specialist who led the appointment.'] },
    'social-sharing-channel': { concept: 'One home for the Squad’s content work, which used to be spread across the Instagram chat, a Google Drive and the Hub. The Creators Club is the first version.',
      howItWorks: ['Pitch and browse ideas in the Idea Bank.', 'Join casting calls and upload clips in one place.', 'Track every Reel from casting to posted.'] },
    'specialist-finder': { concept: 'A way to find specialists by city or store, right in the Hub, so families and fellow specialists can connect with someone nearby.',
      howItWorks: ['Each specialist adds their city and store.', 'Search or filter by location.', 'Open a profile and message them directly.'] },
    'faster-notifications': { concept: 'Make sure Hub posts get noticed the day they go up, so time-sensitive asks like casting calls and deadlines aren’t missed.',
      howItWorks: ['Agree on which posts are time-sensitive.', 'Use push notifications or an @mention for those.', 'Post a short weekly recap of what’s new.'] }
  },
  // The Idea Bank is creators-only: its ideas live in the "Creators Club ideas" sheet and load after sign-in
  // (apps-script/upload.gs, ?action=ideas). Don't list ideas here: this file is public.
  ideas: [],

  // status: idea, casting, filming, editing, published; null = unverified. Optional: lead, exampleReelUrl,
  // exampleVideo (a Drive file ID shared "anyone with the link can view": plays in the app for every specialist),
  // contentType (what it makes, shown as Format: defaults to 'Instagram Reel'; later e.g. 'Website article', 'Product review').
  activeCollaborations: [
    { id: 'round-up-pointing', title: 'Tot Squad Round Up: Point & Answer', status: 'casting', lead: 'Kristin',
      description: 'Help us stock up for future Tot Squad Round Up posts! Film a few clips of you pointing up at the space above your head (that’s where your answer pops up in the Reel), then answer the Round Up questions so we can pair your clips with your picks.',
      instructions: 'Short clips of you pointing up 3–5 different ways with different expressions. Your Tot Squad shirt is best, and it doesn’t have to be filmed at Target.',
      thumbnail: 'images/round-up-strollers.jpg', exampleReelUrl: 'https://www.instagram.com/reel/DeIYf50zTwr/', exampleLabel: 'See a Round Up',
      exampleVideo: '1M6r5K0sg8wDCUZbZM521zxXAQV2PxvSh', // the example clip, open to every specialist
      // Casting card: no preview image (Taylor, Dec 5, 2026). cardArt without a photo means none; the thumbnail stays for other views.
      cardArt: { art: 'pointUp', tint: 'teal', steps: ['One hand', 'Both hands', 'Double point'] },
      submissionDeadline: '', discussionUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?streamMsgId=a92626f1-e32b-4c90-8cb2-d1fb97be5d93-L1Q8bG670t7qveiyVI5RD',
      publishedReelUrl: '', participatingSpecialists: [],
      // Open call: footage + answers to the Round Up questions (saved to the "Tot Squad Round Up answers" sheet), no password.
      openCall: {
        filmTitle: 'Film your pointing clips',
        steps: [
          'Wear your Tot Squad shirt if you can. Anywhere works: home, the office or Target, as long as the background is fairly plain and the light is good.',
          'Prop your phone up vertically (9:16) at chest height and leave some empty space above your head. That’s where your answer will go.',
          'Point up at that space a few different ways: right hand, left hand, both hands, a double point, a big “this one!” point.',
          'Change your expression each time: excited, “trust me,” surprised, laughing. 3 to 5 clips is perfect.',
          'Keep each clip about 2–3 seconds. No talking needed.'
        ],
        dont: 'No music or text on the clips, and keep shoppers’ and babies’ faces out of the shot.',
        questionsIntro: 'Answer as many as you like. We’ll use them for future Round Ups, so short and specific is perfect (brand + product name).',
        questions: [
          'Favorite stroller?', 'Favorite car seat?', 'Registry item you think is overrated?', 'Favorite newborn must-have?', 'Best baby shower gift?',
          'One registry item you couldn’t live without?', 'What item is worth the splurge?', 'Best registry advice?', 'What’s your coffee order?',
          'What’s always in your Target cart?', 'Favorite childhood movie?', 'What TV show are you currently binging?', 'Song you could listen to on repeat?'
        ]
      } }
  ],
  // These are known project titles, not verified completion or publication claims.
  completedCollaborations: [
    { id: 'meet-the-squad', title: 'Meet the Squad', status: 'published',
      description: 'A sunny introduction to the Tot Squad Baby Specialists and their free registry appointments at Target and online.',
      thumbnail: 'images/meet-the-squad.jpg', publishedReelUrl: 'https://www.instagram.com/reel/DdxH92sTWXo/',
      submissionDeadline: '', instructions: '', discussionUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?streamMsgId=44d569be-13ea-47f5-b927-749d09323ad0-paGvAFsgM4iy3UR6LCJ3-',
      participatingSpecialists: ['Kristin', 'Lora', 'Constance', 'Atiba', 'Aly', 'Taylor'] },
    { id: 'tot-squad-round-up', title: 'Tot Squad Round Up: Strollers', status: 'published',
      description: 'The Squad answers “What’s your go-to stroller?” There’s no one-size-fits-all registry.',
      thumbnail: 'images/round-up-strollers.jpg', publishedReelUrl: 'https://www.instagram.com/reel/DeIYf50zTwr/',
      submissionDeadline: '', instructions: '', discussionUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?streamMsgId=a92626f1-e32b-4c90-8cb2-d1fb97be5d93-L1Q8bG670t7qveiyVI5RD',
      participatingSpecialists: ['Kristin', 'Sarah', 'Lora', 'Constance', 'Aly', 'Taylor'] },
    { id: 'tot-squad-round-up-favorites', title: 'Tot Squad Round Up: Registry Favorites', status: 'published',
      description: 'The Squad answers “What’s one registry item you couldn’t live without?”',
      thumbnail: 'images/round-up-registry-favorites.jpg', publishedReelUrl: 'https://www.instagram.com/reel/DeuxzYWTQhv/',
      submissionDeadline: '', instructions: '', discussionUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?streamMsgId=a92626f1-e32b-4c90-8cb2-d1fb97be5d93-L1Q8bG670t7qveiyVI5RD',
      participatingSpecialists: [] },
    { id: 'day-in-the-life', title: 'A Day in the Life, Hour by Hour', status: 'published',
      description: 'The Squad sent photos all day to show how different our days are, from Target stores to virtual appointments.',
      thumbnail: 'images/day-in-the-life.jpg', publishedReelUrl: 'https://www.instagram.com/reel/DeUnaELy3Er/',
      submissionDeadline: '', instructions: '', discussionUrl: '',
      participatingSpecialists: ['Sarah', 'Lora', 'Atiba', 'Taylor', 'Kristin'] },
    // Posted Dec 10, 2026 (Taylor, Dec 11). Its casting call closed with it: the call leaves Opportunities, and its title stays
    // in OPEN_CASTING (Apps Script) so signed-in creators and coordinators keep the media sent in, from this card.
    // Credits are publication attribution from the published caption, in its order, first names only (Taylor, Dec 11):
    // text, never linked to member accounts, and not limited to the roster. Sending footage is not a credit. Three caption
    // credits are held until confirmed (assessment doc, section 23).
    { id: 'meet-the-squad-part-2', title: 'Meet the Squad, Part 2: Pass the Toy', status: 'published', lead: 'Kristin',
      description: 'The Squad’s newest specialists introduce themselves by passing the sunshine toy, just like the original Meet the Squad.',
      thumbnail: 'images/meet-the-squad-part-2.jpg', publishedReelUrl: 'https://www.instagram.com/p/DgyB-c1ht5f/', // cover: the Reel's opening frame, like the others (Dec 16, 2026)
      submissionDeadline: '', instructions: '', discussionUrl: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?streamMsgId=44d569be-13ea-47f5-b927-749d09323ad0-HDjH-thn3qn3ddof_GUCA',
      participatingSpecialists: ['Lindsay', 'Kaylee', 'Amy', 'Sarah', 'Kristin', 'Jessica', 'Lora', 'Melissa', 'Vi', 'Samantha', 'Atiba', 'Taylor'] },
    // Posted Dec 16, 2026 on Tot Squad's Instagram (Taylor, Dec 16). Standalone: no tracker row, idea or casting call. Credits
    // from the published caption, in its order, first names only: each tagged handle is that specialist's own (Meet the Squad).
    { id: 'baby-concierge', title: 'What Happens in the Baby Concierge', status: 'published',
      description: 'What really goes on in a Target Baby Concierge? A little of everything, from gear know-how and real mom insights to finding the right stroller.',
      thumbnail: 'images/baby-concierge.jpg', publishedReelUrl: 'https://www.instagram.com/p/DhBP-FhxY2n/',
      submissionDeadline: '', instructions: '', discussionUrl: '',
      participatingSpecialists: ['Taylor', 'Melissa', 'Kristin', 'Lora', 'Aly', 'Atiba'] },
    // Posted Dec 23, 2026 on @taylormadebabyco as a collab (Taylor, Dec 23). The caption names no specialists, so credits
    // wait for Taylor. Cover: a frame from the Reel's opening, cropped to 4:5.
    { id: 'graduation-edition', title: 'Meet the Squad: Graduation Edition', status: 'published',
      description: 'The Squad shares what year they graduated high school: nine Baby Specialists, twenty-two years, one soundtrack.',
      thumbnail: 'images/graduation-edition.jpg', publishedReelUrl: 'https://www.instagram.com/p/DhTHiUYAYMh/',
      submissionDeadline: '', instructions: '', discussionUrl: '',
      participatingSpecialists: [] },
    // Posted Dec 23, 2026 on Tot Squad's Instagram (Taylor, Dec 23), the Idea Bank's ’Twas the Night Before idea, made.
    // Credits wait for Taylor. Cover: a frame from the Reel's opening title, cropped to 4:5.
    { id: 'twas-the-night-before-welcome-hours', title: '’Twas the Night Before Welcome Hours', status: 'published',
      description: 'A holiday rhyme about Welcome Hours: Tot Squad on the floor in Target stores, Thursday through Sunday, helping families prepare for baby with less pressure and more cheer.',
      thumbnail: 'images/twas-the-night-before.jpg', publishedReelUrl: 'https://www.instagram.com/p/DhTwZvhvV0r/',
      submissionDeadline: '', instructions: '', discussionUrl: '',
      participatingSpecialists: [] }
  ],
  upcomingDeadlines: [],

  /* Content calendar + Reels tracker, copied from the Reels – Status Report (updated Nov 18, 2026).
     status: posted, editing, filming, casting, scheduled, idea. date: YYYY-MM-DD or '' when unknown (the sheet's deadline).
     posted: the day it actually went up, when known (Dec 11, 2026); the Reels views show it as the post date and keep date as the deadline.
     prompt: the sheet's prompt text. briefUrl: the prompt doc, if there is one. Uploads go to submissionFolderUrl.
     The Reels page (reels.html) reads the sheet live and falls back to this copy. sheetTitle: the row's title in the sheet,
     so live rows pick up this entry's nicer title, Watch link and project (cover and featured specialists). */
  reelsTrackerUrl: 'https://docs.google.com/spreadsheets/d/1jg1-socr0cbV6Gt9LdaNtJ1hNLq9pfN_vBVAPVBYMus/edit',
  contentCalendar: [
    { title: 'Meet the Squad (Pass the Toy)', sheetTitle: 'Pass the Toy', project: 'meet-the-squad', lead: 'Kristin', date: '2026-09-26', status: 'posted', prompt: 'Intros passing the sunshine toy', url: 'https://www.instagram.com/reel/DdxH92sTWXo/' },
    { title: 'Tot Squad Round Up #1: Strollers', sheetTitle: 'Tot Squad Round Up #1', project: 'tot-squad-round-up', lead: 'Kristin', date: '', status: 'posted', briefUrl: 'https://docs.google.com/document/d/1eiYurPKEKicMuBICFw52AjagtawhmNP_JL6sGaPT41Q/edit?usp=sharing', url: 'https://www.instagram.com/reel/DeIYf50zTwr/' },
    { title: 'Day in the Life', sheetTitle: 'Day in the Life', project: 'day-in-the-life', lead: 'Sarah', date: '', status: 'posted', prompt: 'Send photos throughout your day', url: 'https://www.instagram.com/reel/DeUnaELy3Er/' },
    { title: 'Tot Squad Round Up #2: Registry Favorites', sheetTitle: 'Tot Squad Round Up #2', project: 'tot-squad-round-up-favorites', lead: 'Kristin', date: '2026-10-18', status: 'posted', briefUrl: 'https://docs.google.com/document/d/1eiYurPKEKicMuBICFw52AjagtawhmNP_JL6sGaPT41Q/edit?usp=sharing', url: 'https://www.instagram.com/reel/DeuxzYWTQhv/' },
    { title: 'Daddy’s Home', sheetTitle: "Daddy's Home", lead: 'Sarah', date: '2026-10-25', status: 'editing', briefUrl: 'https://docs.google.com/document/d/1abzRnKbHdlLk1Himey9XHMZgq-7YdRcRVhVWYo3PF4I/edit?usp=sharing', url: '' },
    { title: 'Tot Squad Round Up #3', sheetTitle: 'Tot Squad Round Up #3', lead: 'Kristin', date: '2026-11-08', status: 'scheduled', briefUrl: 'https://docs.google.com/document/d/1eiYurPKEKicMuBICFw52AjagtawhmNP_JL6sGaPT41Q/edit?usp=sharing', url: '' },
    { title: 'Meet the Squad, Part 2: Pass the Toy (Fall Recruits)', sheetTitle: 'Pass the Toy - Fall Recruits', project: 'meet-the-squad-part-2', lead: 'Kristin', date: '2026-11-13', posted: '2026-12-10', status: 'posted', prompt: 'Intros passing the sunshine toy', url: '' },
  ],

  // weekday: 0 Sunday … 6 Saturday, or null when the schedule isn't set. time is optional text.
  eventsCalendarUrl: 'https://tot-squad-hub.disco.co/events-calendar',
  recurringEvents: [
    { id: 'mentor-huddle', title: 'Squad Cup Mentor Huddle', weekday: 3, time: '1:30–2:00 PM MST', description: '', url: 'https://tot-squad-hub.disco.co/events-calendar' },
    { id: 'pop-ins', title: 'Pop In With Us', weekday: 4, time: '1:00–1:30 PM MST', description: 'A specialist takes over Pop-Ins, answering anonymous follower questions.', url: 'https://tot-squad-hub.disco.co/events-calendar' },
    { id: 'lunch-and-learn', title: 'Lunch & Learn', weekday: null, scheduleNote: 'Dates to come', description: 'Certified specialists take turns teaching a skill. Grew from Taylor’s babywearing idea (Nov 14).', url: 'https://tot-squad-hub.disco.co/events-calendar' }
  ],

  waysOfWorking: [
    { id: 'one-lead', title: 'One lead per idea', text: 'Every idea gets one lead who keeps it moving.', credit: [] },
    { id: 'engagement-pact', title: 'The engagement pact', text: 'Post your Reel in the chat. Everyone watches, likes and reshares.', credit: ['Taylor'], date: '2026-11-13' },
    { id: 'reels-tracker', title: 'Reels tracker and concept template', text: 'Track every Reel in one place and shape new concepts with a shared template.', credit: ['Kristin'], date: '2026-10-20' },
    { id: 'ideas-doc', title: 'One shared home for ideas', text: 'So newer specialists can find a place to start. The Idea Bank is that home.', credit: ['Lindsay'], date: '2026-11-07' },
    { id: 'b-roll', title: 'Shared b-roll library', text: 'Clips anyone can reuse, kept in the shared Drive.', credit: [] }
  ],

  // Leader spotlight, shown above the squad cards. Same optional fields as specialists, plus title and aka.
  leader: { name: 'Jen', photo: 'images/squad-jen.jpg', title: 'Tot Squad CEO', aka: 'AKA The Queen', instagram: 'jenbsaxton' },

  // The Inner Squad: people who shaped Tot Squad's story, as yearbook spotlights in the Photo Bucket's Meet the Squad.
  // A scrapbook, not a staff directory: a spotlight stays when someone's role changes. Professional for now (Dec 1, 2026):
  // name, title and a short description. Personal stories and nicknames wait for approval and are kept outside this repo.
  // photo: the Photo Bucket ID of the person's own original portrait (never a stand-in).
  // title: an official title, as Tot Squad publishes it. focus: an area of work, for anyone without a published title.
  // about: one or two neutral sentences about their work at Tot Squad.
  // doodles: four to seven small drawings for the page corners and margins, never captioned or explained. Choose from
  //          crown rocket train star planner coffee checklist jeans gradcap clapper arrows heart note nametag carrier
  //          whistle family pennant brush card flower pancakes glove belt.
  // When approved, aka, emoji, headline, story, details, highlights, fun, timeline and note can be added back; the
  // spread already lays them out. simple: true keeps a spread to the story and timeline.
  innerSquad: [
    { id: 'jen', photo: 'dr-6bacf05d11b3', name: 'Jen Saxton', title: 'Founder & CEO',
      about: 'Jen founded Tot Squad and leads the company, setting its vision and strategy.',
      doodles: ['rocket', 'crown', 'train', 'star'] },
    { id: 'rachel', photo: 'dr-b36eeb332276', name: 'Rachel Szabo', title: 'Chief Operating Officer',
      about: 'Rachel helps lead Tot Squad as its Chief Operating Officer.',
      doodles: ['crown', 'planner', 'coffee', 'checklist', 'jeans'] },
    { id: 'mia', photo: 'dr-1d3e835db1c1', name: 'Mia Kennedy', title: 'General Manager, Target Baby Concierge', simple: true,
      about: 'Mia leads Target Baby Concierge, which is powered by Tot Squad experts.',
      doodles: ['gradcap', 'clapper', 'arrows', 'heart'] },
    { id: 'priscilla', photo: 'dr-7cebe1ab0ea0', name: 'Priscilla Chioy', focus: 'People & Talent',
      about: 'Priscilla’s work at Tot Squad focuses on people and talent.',
      doodles: ['note', 'nametag', 'checklist', 'carrier', 'whistle', 'family', 'pennant'] },
    { id: 'linden', photo: 'dr-2b6887ce2475', name: 'Linden Lehner', focus: 'Specialist Engagement & Marketing',
      about: 'Linden’s work at Tot Squad focuses on Specialist engagement and marketing.',
      doodles: ['brush', 'card', 'flower', 'pancakes'] },
    { id: 'angela', photo: 'dr-e2b350268b1f', name: 'Angela Fong-Habeger', focus: 'Babywearing Education & Events',
      about: 'Angela’s work at Tot Squad focuses on babywearing education and events.',
      doodles: ['glove', 'belt', 'star', 'carrier'] }
  ],

  // Approved first names.
  // region: East, Central or West (from the Squad Cup mentor sub-groups).
  // Optional: bio (one or two sentences), expertise, location, photo (https or images/ file), spotlight, link (https), instagram.
  // fullName: their first and last name, so the bio they write in the app lands on this card even if two people share a first name.
  // disco: the link from their Disco profile (open the profile in Disco, copy the address bar). Adds a "Disco profile" button
  // and "Message <name>" on the Reels they lead.
  /* The Squad Scrapbook, Chapter 2: The Squad Cup (Dec 2, 2026). Built from the Squad Cup archive (~/Desktop/yearbook,
     never published as files) and shown only through the Photo Bucket: every photo here is an approved Photo Bucket
     photo, found by its Photo ID, and anything no longer approved simply drops out. Names, dates and captions come from
     the Photo Bucket's own records (public visitors see "First L."), never from this file. A quote shows only while it
     is still word for word in the photo's own caption. Clues are the hunt posts’ own words (Nov 19–21); moments are
     taken from the Squad Cup and team channel posts (Nov 6–23).
     Teams are each contributor's verified Squad Cup team, never the channel a photo was posted in: named in a team's own
     results post (Round 1 or 2 MVPs and shout-outs), listed as that team's Squad Mentor, or credited with points for it.
       Eastern Explorers: Maureen L., Tré M., Kimberly P., Tara M., Trish H., Maricianna L., Janine H. (Round 2 results);
         Kristin J. (Round 1 shout-out); Lora G., Constance S. (mentors); Cassie J. (points); Jamie D. (Taylor named her
         team in the Hub on Nov 21: "you are an Eastern Explorers")
       Central Crawlers: Donisha K., Landra C., Samantha A. (Round 2 MVPs)
       Western Wanderers: Karina S., Sarah S., Sandra O., Sydney B. (Round 2 MVPs; Sarah is also a mentor); Annette M. (Round 1 shout-out)
     No team (All Squads only): Sydney P. (Squad Mentor for both Central and Western), Reagan H., Alexia Z., Amy M.
     A photo with no team here, including any new Squad Cup snapshot, shows under All Squads only. */
  squadCup: {
    teams: [
      { id: 'eastern', name: 'Eastern Explorers', icon: '🧭', region: 'Eastern Region' },
      { id: 'central', name: 'Central Crawlers', icon: '🐢', region: 'Central Region' },
      { id: 'western', name: 'Western Wanderers', icon: '🌵', region: 'Mountain & Pacific, including Alaska & Hawaii' }
    ],
    // The cover: one photo from each team, chosen from the chapter's own photos ([Photo ID, verified team]); it shows under every filter.
    // Sarah S. sits on top; Samantha A., Central's scavenger hunt champion (no Central photo here shows a Specialist); Tré M.
    cover: [['sc-d4425df9f962', 'western'], ['sc-d973e536a57f', 'central'], ['sc-9a83ccc8323a', 'eastern']],
    diaries: [
      { id: 'road-trip', layout: 'road', title: '84 miles, 3 stores', doodle: 'car', photos: ['sc-08b40b0ca747'],
        quote: 'I have 4 appointments, one set of Welcome hours and 84 miles between 3 stores-Yeehaw!' },
      { id: 'tidy-up', team: 'eastern', title: 'Scavenger hunt, Welcome Hours edition', doodle: 'magnifier', photos: ['sc-f91bb9d1c9a4', 'sc-4a6ec6a3dd5c', 'sc-957c6d222ec3', 'sc-e69a11c7d558'],
        quote: 'I had fun tidying the baby area with this scavenger hunt and connecting with guests.' },
      { id: 'ninety', team: 'western', title: 'The 90-90-90 rule', doodle: 'chair', ticket: 'Clue 6 · The Ergonomic Eating Expert', photos: ['sc-602940419f73'],
        quote: 'I liked learning the 90-90-90 rule, how the hips knees and ankles should naturally be bent at 90 degrees for stability' },
      { id: 'pics', team: 'central', layout: 'strip', title: 'Pics or it didn’t happen!', doodle: 'star', photos: ['sc-bdcded8afdbd', 'sc-f8e72eb9bd1f', 'sc-d37506cbe873'],
        quote: 'Hello here are my pics, this was fun! I hope I answered correctly. 😂' },
      { id: 'structure', team: 'western', title: 'Wraps, or a little more structure?', doodle: 'carrier', photos: ['sc-d4425df9f962'],
        quote: 'Love the wraps but sometimes you need a little more structure.' },
      { id: 'walk-away', team: 'eastern', title: 'The walk-away test', doodle: 'heart', ticket: 'Clue 10 · SensorSafe', photos: ['sc-4408d071d0d4', 'sc-071e247e1948'],
        quote: 'I made it to the front of the store before being notified and it was loud I love it!!!' },
      { id: 'first-hours', title: 'First Welcome Hours!', doodle: 'star', photos: ['sc-4853ee866011', 'sc-77941036f9c2', 'sc-7e18e164adb8'],
        quote: 'I had my first welcome hours yesterday. Spent most of my time tidying up the strollers & car seats!' }
    ],
    /* The Scavenger Hunt: the three hunts as posted in the Hub (Nov 19, 20 and 21), each clue in its own words and
       numbering, two bonus challenges included. finds: [Photo ID, verified team] for every approved photo a Specialist
       posted for that clue, named by the post itself (its caption, its clue number, or a post whose photos are labeled
       by clue in order). Unlabeled before-and-afters, unapproved photos and screenshots stay out. hint is a decorative
       emoji for the folded note. */
    hunts: [
      { n: 1, posted: '2026-11-19', title: 'This Week’s Welcome Hours Scavenger Hunt', clues: [
        { n: 1, hint: '🛒', title: 'Hood up, wheels straight.',
          text: [
          'Pull the canopy forward, straighten the front wheels, and buckle the harness on a display stroller.'],
          finds: [
          ['sc-ed77fe62cb52', 'eastern'], ['sc-b257321a978d', 'eastern'], ['sc-8d6bc06da316', 'eastern'], ['sc-0dd607b47f0e', 'eastern'],
          ['sc-4e77d5f18ec1', 'eastern'], ['sc-9f8373e9976f', 'eastern'], ['sc-3c88e804900a', 'central'], ['sc-d02c0d85f676', 'western'],
          ['sc-0731656bf4a4', 'western'], ['sc-4d24c835f0ac', 'eastern'], ['sc-d4a97f550f2a', 'eastern']
        ] },
        { n: 2, hint: '🏷️', title: 'Match the seat to the tag.',
          text: [
          'Line up the display car seats with their shelf tags and check that they’re evenly spaced.'],
          finds: [
          ['sc-c7a5b998df33', 'eastern'], ['sc-7c4f2403eebb', 'eastern'], ['sc-f590790e59ec', 'eastern'], ['sc-61dc58f2d8ce', 'eastern'],
          ['sc-605b323db38c', 'eastern'], ['sc-79561efe2fe9', 'central'], ['sc-8ac43f2c383f', 'western'], ['sc-3c0289bdc15b', 'western'],
          ['sc-74cb921e0465', 'western'], ['sc-524f72fc7e84', 'western'], ['sc-a43f406eb192', 'western'], ['sc-2966ee17c190', 'western'],
          ['sc-3e784dced004', 'eastern']
        ] },
        { n: 3, hint: '🧷', title: 'The great strap check.',
          text: [
          'Find a swing or activity gear display with an infant insert. Check that the straps sit on top of the insert and the harness is buckled.'],
          finds: [
          ['sc-173e48b7d2d0', 'central'], ['sc-0bec35148fe0', 'central'], ['sc-5cd983f0ce3e', 'eastern'], ['sc-44098d81a7b8', 'eastern'],
          ['sc-03146fa062ef', 'eastern'], ['sc-774db847c6cf', 'eastern'], ['sc-9d3300cc4159', 'eastern'], ['sc-5d0178f1dac8', 'eastern']
        ] },
        { n: 4, hint: '📱', title: 'Could a guest scan it?',
          text: [
          'Find a QR sign that’s tilted, tucked away, or blocked and make it easy to spot from the aisle.'],
          finds: [
          ['sc-0604ce12b477', 'central'], ['sc-053ba54432dc', 'central'], ['sc-0baf99cf2892', 'central'], ['sc-17928c505120', 'central'],
          ['sc-2696d89ba575', 'eastern'], ['sc-e7a4ecbb7a28', 'eastern'], ['sc-4359192b0593', 'eastern'], ['sc-045bc71f4009', 'eastern'],
          ['sc-2cc618915062', 'eastern'], ['sc-c736ba96849f', 'eastern']
        ] },
        { n: 5, hint: '🧸', title: 'Baby Boutique lost and found.',
          text: [
          'Find something a shopper left on a display and clear it away.'],
          finds: [
          ['sc-cab90a5ad7a9', 'eastern'], ['sc-7cc5f9a25382', 'eastern'], ['sc-3480fc4fba60', 'central'], ['sc-e4c31e266c19', 'central'],
          ['sc-549821fef900', 'central'], ['sc-ffb9f1c268a7', 'eastern'], ['sc-739f9758ba91', 'eastern'], ['sc-646c803f4a43', 'eastern'],
          ['sc-86d46f042e17', 'eastern'], ['sc-aa6005491902', 'eastern'], ['sc-0f5f299646a1', 'eastern'], ['sc-4ca330cb8e39', 'western'],
          ['sc-9350eacc45b2', 'eastern']
        ] },
        { bonus: 'b1', hint: '👀', title: 'Spot a Baby Concierge shelf sign',
          text: [
          'Bonus 👀 Spot a Baby Concierge shelf sign in home gear or car seats? Snap a pic and tell your Squad where you found it!'],
          finds: [
          ['sc-c6253dff326e', 'eastern'], ['sc-846a76d0542a', 'central'], ['sc-22d259e1716d', 'eastern'], ['sc-bbb056e57668', 'eastern'],
          ['sc-9cd5d90313c2', 'eastern']
        ] }
      ] },
      { n: 2, posted: '2026-11-20', title: 'Scavenger Hunt Part 2: Baby Gear Expert Edition!', clues: [
        { n: 6, hint: '🪑', title: 'The Ergonomic Eating Expert',
          text: [
          'Find a high chair with BOTH an adjustable seat and an adjustable footrest!',
          'But here’s the real question: What actually makes a high chair ergonomic?',
          'Hint: Think about how a child’s hips, knees, and ankles should be positioned while eating!',
          '📸 Show us the high chair and tell us why those adjustments matter.'],
          finds: [
          ['sc-602940419f73', 'western'], ['sc-30cbb0cae80b', 'western'], ['sc-d1bffcd57063', 'central'], ['sc-9528422100a6', 'central'],
          ['sc-be10140f10b9', 'central'], ['sc-d973e536a57f', 'central'], ['sc-da2b0d4f453d', 'eastern'], ['sc-c7372db133ba', 'eastern'],
          ['sc-4bb150ecbe23', 'eastern'], ['sc-3e78786d3a2c', 'eastern'], ['sc-790fc114793a', 'eastern'], ['sc-6e4046dbe195', 'eastern'],
          ['sc-4220cf87eb0c', 'eastern'], ['sc-ad5d74144233', 'eastern']
        ] },
        { n: 7, hint: '☀️', title: 'Growing Up, Not Just Out!',
          text: [
          'Find a stroller with a canopy that can actually move UP as the child gets taller!',
          'We’re not talking about a canopy that simply extends farther forward. We’re looking for one that adjusts in height to give a growing toddler more headroom!',
          '📸 Show us the stroller and explain how its canopy adjusts.'],
          finds: [
          ['sc-5d95c9ee8e47', 'western'], ['sc-a42450d9775d', 'western'], ['sc-c04b3dc437b3', 'western'], ['sc-cb1940a1533e', 'central'],
          ['sc-f8169244cf9a', 'central'], ['sc-051db28db8eb', 'central'], ['sc-e93c497dfc1d', 'central'], ['sc-a2db6ce6e7dc', 'eastern'],
          ['sc-0689b99fbe47', 'eastern'], ['sc-31dee217b014', 'eastern'], ['sc-2b79d2016810', 'eastern'], ['sc-90f00f3c5d8a', 'eastern'],
          ['sc-58a3cb5c3b39', 'eastern'], ['sc-d4d022bf8dd6', 'eastern'], ['sc-4a6bf296f677', 'eastern'], ['sc-90df70a5a04a', 'eastern']
        ] },
        { n: 8, hint: '🔄', title: 'Halfway Around the World',
          text: [
          'Find a rotating convertible car seat that rotates 180 degrees, NOT 360 degrees!',
          'Bonus question (just for fun!): Why might a manufacturer design a car seat to rotate only in rear-facing mode?',
          '📸 Show us what you found and explain how its rotation works!'],
          finds: [
          ['sc-df94919f70cc', 'western'], ['sc-c7b8352a7f0b', 'western'], ['sc-d49ac71a02f5', 'western'], ['sc-52b8fded2f59', 'western'],
          ['sc-0b316d7a47bc', 'central'], ['sc-e33a06215e9f', 'central'], ['sc-35c1032a2aa6', 'central'], ['sc-e01b993d8972', 'eastern'],
          ['sc-dbcbbe088728', 'eastern'], ['sc-98b5e8e72e0a', 'eastern'], ['sc-2f86d7b8ffb8', 'eastern'], ['sc-242b551eb2b6', 'eastern'],
          ['sc-f9d05ab9a039', 'eastern'], ['sc-9bd52c71d2bc', 'eastern']
        ] },
        { n: 9, hint: '🚗', title: 'No Adapters? No Problem!',
          text: [
          'Find a stroller that allows you to attach a compatible infant car seat directly to the stroller frame without purchasing or installing separate car seat adapters!',
          '📸 Tell us the stroller AND infant car seat model that work together!'],
          finds: [
          ['sc-2afda3ce8883', 'western'], ['sc-9b31f7826a3c', 'western'], ['sc-4582e6387659', 'western'], ['sc-0fae158c7e42', 'central'],
          ['sc-c11415b7c9e0', 'central'], ['sc-01a3b249a8b8', 'central'], ['sc-f25c74669a54', 'central'], ['sc-eae042aa63ec', 'eastern'],
          ['sc-75c7921f6a73', 'eastern'], ['sc-104e8bccaee7', 'eastern'], ['sc-9abe4578edc5', 'eastern'], ['sc-77f8c54d8566', 'eastern'],
          ['sc-87c975fe59c7', 'eastern'], ['sc-c6154cfca42e', 'eastern']
        ] },
        { n: 10, hint: '📱', title: 'The Smartest Chest Clip in the Boutique',
          text: [
          'Find a car seat featuring SensorSafe technology!',
          'What does SensorSafe monitor, and how does it communicate with a parent’s phone?',
          'Here’s the fun part: If your store has an approved working demo and you have permission, try connecting your phone using the manufacturer’s instructions and testing the walk-away alert with an empty seat.',
          'How far away were you when you received the notification?',
          '📸 Show us the car seat and share what you learned! If a working demonstration isn’t available, explain the alert instead.'],
          finds: [
          ['sc-8946d9b943ea', 'western'], ['sc-3b73498d7928', 'eastern'], ['sc-6375220ab489', 'eastern'], ['sc-2348b158439d', 'eastern'],
          ['sc-28b296cc6ccd', 'eastern'], ['sc-a31dd791f16e', 'eastern']
        ] },
        { bonus: 'b10', hint: '🚨', title: 'Bonus Challenge: SensorSafe Experiment!', note: 'Karina S. was the first Specialist to complete it (Taylor’s shout-out in the Hub).',
          text: [
          'Okay Squad, I’m making Clue #10 a little more interesting! 😂',
          'If your store has a compatible SensorSafe display available for demonstration, download the Evenflo app, pair your phone with the car seat using the manufacturer’s instructions, and test the walk-away alert!',
          'I’m curious to see how far you can get before your phone notifies you! 👀',
          'A couple of ground rules: Only use an approved working demo with store permission, test with an empty seat, and don’t open or pair with merchandise intended for sale.'],
          finds: [
          ['sc-4408d071d0d4', 'eastern'], ['sc-5dcd0df5c670', 'eastern'], ['sc-071e247e1948', 'eastern']
        ] }
      ] },
      { n: 3, posted: '2026-11-21', title: 'Scavenger Hunt Part 3: The Feature Finder!', clues: [
        { n: 11, hint: '🧠', title: 'A Stroller With a Memory?!',
          text: [
          'Find a stroller with memory buttons!',
          'What do those buttons actually do, and why might a parent appreciate them?',
          '📸 Show us where they’re located and explain how they work!'],
          finds: [
          ['sc-8a2bdac89252', 'western'], ['sc-8596c4c0c8ed', 'central'], ['sc-35717aa46e61', 'central'], ['sc-39e3eddb5f43', 'central'],
          ['sc-9ecdea65e004', 'eastern'], ['sc-3d88a975424d', 'eastern'], ['sc-dda458e9e025', 'eastern'], ['sc-32b9ffacf437', 'eastern']
        ] },
        { n: 12, hint: '✈️', title: 'The Ultimate Newborn Travel Hack',
          text: [
          'Find a travel stroller that’s compatible with a FOLDING bassinet and is designed to fit in an airplane’s overhead compartment with the bassinet folded!',
          'Yep, a bassinet that folds down with the stroller! 👀',
          '📸 Show us what you found and explain why this might be a game changer for traveling with a newborn!'],
          finds: [
          ['sc-11fce65cdd8d', 'central'], ['sc-c93b3d2f4fe2', 'central'], ['sc-4c86e239c706', 'central'], ['sc-6f192c56e33e', 'western'],
          ['sc-933f78fb9f9f', 'eastern']
        ] },
        { n: 13, hint: '🚗', title: 'Safety Is in the Details',
          text: [
          'Find the car seat company known for BOTH SafeCell technology and ClickTight installation!',
          'But don’t stop at naming the brand!',
          'What does each technology do, and how would you explain the difference to an expecting parent?',
          '📸 Show us a car seat featuring these technologies!'],
          finds: [] },
        { n: 14, hint: '🤱', title: 'One Carrier, Two Very Different Jobs',
          text: [
          'Find TWO structured baby carriers:',
          '👶 One designed for front carrying only.',
          '👶 One designed to grow from newborn through toddlerhood, with multiple carrying positions.',
          'Compare them! What differences do you notice in the straps, waistbands, support, adjustments, and carrying positions?',
          'And the real question… why might one family prefer the simpler carrier while another wants something more versatile?',
          '📸 Show us both carriers and tell us what you learned!'],
          finds: [
          ['sc-4f2e339a0063', 'western'], ['sc-e6a00cd0614d', 'western'], ['sc-d4425df9f962', 'western'], ['sc-f9259eaa8239', 'central'],
          ['sc-5c4dbc1359f3', 'central'], ['sc-ce49367bc904', 'central']
        ] },
        { n: 15, hint: '☀️', title: 'Wait… That’s a Convertible?!',
          text: [
          'Find a convertible car seat with a built-in canopy!',
          'Not an infant car seat. A convertible!',
          'Why might a manufacturer include a canopy on a seat that stays installed in the vehicle?',
          '📸 Show us what you found and explain how the canopy works!'],
          finds: [
          ['sc-40c4984d6644', 'eastern']
        ] }
      ] }
    ],
    // Notes on the hunt: Hub comments, word for word, with the writer's verified team.
    huntNotes: [
      { by: 'Donisha K.', team: 'central', date: '2026-11-20', text: 'The scavenger hunts are extremely helpful. 🥰🫶🏽' },
      { by: 'Kristin J.', team: 'eastern', date: '2026-11-20', text: 'Central Crawlers team is kicking our butt with these scavenger hunts 😮' }
    ],
    strip: [ // [Photo ID, verified team]
      ['sc-6b45f3f7b93b', 'western'], ['sc-03d8f6486f31', 'central'], // the fur babies moved to Chapter 3 on Dec 3: each photo lives in one chapter
      ['sc-2afda3ce8883', 'western'], ['sc-c93b3d2f4fe2', 'central'], ['sc-8946d9b943ea', 'western'],
      ['sc-2b0cd2406708', 'eastern'], ['sc-d973e536a57f', 'central'], ['sc-4f2e339a0063', 'western'],
      ['sc-4582e6387659', 'western'], ['sc-eae042aa63ec', 'eastern'], ['sc-4c86e239c706', 'central'], ['sc-7b7fe662d306', 'eastern'],
      ['sc-90df70a5a04a', 'eastern'], ['sc-6a6b6d12c803', 'eastern'], ['sc-35bc297d6979', 'eastern'] // the last two were on the cover until Dec 3
    ],
    moments: [
      { date: '2026-11-06', title: 'The Squad Cup gets a home', text: 'Each of the three regional Squads gets its own channel in the Hub, led by volunteer Squad Mentors.' },
      { date: '2026-11-09', title: 'Round 1: Put a face to the name', text: 'Profile pictures, Hub bios and introductions, so everyone could meet the person behind the picture.' },
      { date: '2026-11-19', title: 'Three hunts, 15 clues', text: 'Scavenger hunts posted Nov 19, 20 and 21, from tidy displays to SensorSafe alerts.' },
      { date: '2026-11-23', team: 'central', title: 'All 15 clues', text: 'Samantha A. and Donisha K. found every clue, the only two specialists in the whole Squad Cup to do it.' },
      { date: '2026-11-23', team: 'western', title: '13 clues and a SensorSafe ace', text: 'Karina S. found 13 scavenger hunt clues and aced the SensorSafe challenge.' },
      { date: '2026-11-23', team: 'eastern', title: 'Round 2 to the Explorers', text: 'The Eastern Explorers won Round 2 with 936 points.' },
      { date: '2026-11-23', title: '81 specialists', text: '81 specialists earned points in Round 2.' },
      { date: '2026-11-23', title: 'Plot twist: work together', text: 'In the Baby Concierge challenge, each Squad got a fictional family and worked out what to recommend, and why.' }
    ]
  },
  /* Squad Scrapbook, Chapter 3: Little Everyday Joys (Dec 3, 2026). The lives behind the Tot Squad lanyards: approved Photo
     Bucket photos by Photo ID (names, captions and dates come from their records). Each photo lives in one chapter;
     these left Chapter 2's memory strip when this chapter opened. prompt: the Hub post that started a section, word
     for word, with the writer's verified Squad Cup team. */
  /* Chapter 2, ABC Kids Expo 2026: the abc2026 folder in the Photo Bucket (59 photos, added Dec 3). IDs are the ones the
     Photo Bucket gives a file added in Drive ('dr-' + a hash of its Drive file ID), so a photo shows here the moment it's
     approved, and never before. No captions or names came with the files: none are made up here. Place and dates are
     from the show's own signage in the folder. A [list] is one moment taken several times: one shows, the rest open
     from it. note: a few handwritten words beside a section's name (facts from the signage, or plain labels: never
     a caption for someone's photo); the strip's note counts its own takes. cutout: the paper shape stuck on the page. held: in the folder but not placed in a section (see review); approved, they show under "More from the show". */
  abcExpo: {
    place: 'Mandalay Bay, Las Vegas', dates: 'May 13–15, 2026',
    sections: [
      { id: 'abc-arrival', note: 'Bayside E–F · May 13–15', cutout: 'rainbow', title: 'Welcome to ABC 2026', pill: 'gear', photos: ['dr-8e9adddd5ce5', 'dr-22e55adffb6d', 'dr-cbdd12e6da2e', 'dr-a7cfa24723a8'] },
      { id: 'abc-vegas', note: 'Mandalay Bay, Las Vegas', cutout: 'palm', title: 'The Squad takes Vegas', pill: 'toys', photos: [['dr-34fbf0eaafbc', 'dr-6c81e3d485f5'], 'dr-c66432b5e913', ['dr-75ea6bfcea6a', 'dr-302793ae1fa1', 'dr-78575a7050f8', 'dr-9e79aff551cb'], ['dr-a7e46174efa4', 'dr-73a05da7e092'], 'dr-b24c90265f30', 'dr-e226d5832d41', 'dr-eb8691298a10'] },
      { id: 'abc-sign', cutout: 'camera', title: 'Say “ABC”!', pill: 'furniture', photos: [['dr-f988f2560bf7', 'dr-12637eb46a83', 'dr-ceeedd19bedb', 'dr-50199fe8cd0b', 'dr-d64ad3bba971', 'dr-c2d993c03b4f', 'dr-d4386debf5cf', 'dr-52c093d1670b', 'dr-96580b2eed28'], ['dr-852b0c06d797', 'dr-1f8eaa78e7c1', 'dr-1dd6e1e98f22', 'dr-0c7c7d9d8e39', 'dr-d1c31fe0da38', 'dr-47a4683c0f75', 'dr-d87083672e5c', 'dr-99a1b1f197bf'], ['dr-416cb9ba09df', 'dr-242cc66767b8', 'dr-6f44ef0a206d', 'dr-26c74f09ff66']] },
      { id: 'abc-show-floor', note: 'booth to booth', cutout: 'stroller', title: 'Exploring the show floor', pill: 'feeding', photos: ['dr-9264452c2190', 'dr-11acd8ba13e0', 'dr-0ef0eaf142c6', 'dr-50c19e0bc20e', 'dr-dc687acd00a6', 'dr-e170e6b193fe', 'dr-91e93961fef9', 'dr-1ede25ff7dad', 'dr-19ca62f38faf', 'dr-e8262a302bc9', 'dr-45634df6254d', 'dr-454b40506b3e'] },
      { id: 'abc-finds', note: 'up close', cutout: 'bag', title: 'Favorite finds', pill: 'apparel', photos: ['dr-0d273a8b3bee', 'dr-a017d9130a3c', 'dr-e94713147e89', 'dr-24cc01f28189', ['dr-150a2128e6b0', 'dr-7cad7a22c04d']] },
    ],
    held: ['dr-a659ba0c0221', 'dr-f954c39aaa47', 'dr-66fcd1600377', 'dr-b767f0a2b950'], // 1 the show's own "I'm attending" graphic, 54 members of the public, 7 and 58 Instagram screenshots
    cover: ['dr-8e9adddd5ce5', 'dr-f988f2560bf7', 'dr-34fbf0eaafbc']
  },
  /* Chapter 5, Memory Lane: before the Hub. Photos saved from Huddle (the memory-lane folder in the Photo Bucket, added
     Dec 4, 2026), shown once approved, like every photo. IDs are the ones the Photo Bucket gives a file added in Drive.
     posted: the date in a file's Huddle name (when it was shared there, not necessarily taken), only where the name has
     one; nothing else is dated. No captions or names came with these files: none are written here. Sections run
     oldest first, by those dates. */
  memoryLane: {
    masthead: 'The Tot Squad Times', tagline: 'The story behind the Squad.',
    /* Memory Lane as The Tot Squad Times (Taylor, Dec 4, 2026): The Timeline (the eras, with the BabyQuip front page
       and MotherFund's story), The Squad in the Headlines and Achievements & Milestones. Editorial only: no photos. Researched Dec 4, 2026; every entry names its source and
       links it. Dates are publication dates unless an entry says it's the event's date ("when"), and an undated source
       says so. Summaries are ours; quotes are short, word for word and attributed, one per source. Press logos,
       screenshots and photos aren't reproduced (rights unknown): clippings are text that links to the original. No
       acquisition terms or fundraising figures. Not Photo Bucket records: never counted as photos. */
    eras: [
      { id: 'ml-2009', years: '2009–2010', title: 'It Started With an Idea',
        entries: [
          { when: '2009', text: 'Jen starts researching a business while studying for her MBA at Northwestern’s Kellogg School of Management. The spark: a car seat a parent couldn’t get clean, and nobody to call.',
            src: [{ outlet: 'Tot Squad press archive', title: 'Spotlight on CPS Business: Tot Squad', date: 'undated', url: 'https://totsquad.com/press/spotlight-on-cps-business-tot-squad' }, { outlet: 'Kellogg School of Management', title: 'Start me up: Jennifer Beall ’10', date: '2012-04-20', url: 'https://www.kellogg.northwestern.edu/news_articles/2012/start-me-up/' }] },
          { id: 'kellogg-cup', when: 'June 2010', text: 'Her team’s plan for a mobile, eco-friendly stroller and car seat cleaning service, then called Spotless Strollers & Seats, wins the Kellogg Cup business plan competition, from a field of 50 teams.',
            src: [{ outlet: 'Kellogg School of Management', title: 'Eternal sunshine of the spotless car seat', date: '2010-06-24', url: 'https://www.kellogg.northwestern.edu/news/blog/2010/06/24/eternal-sunshine-of-the-spotless-car-seat/' }] }
        ] },
      { id: 'ml-2011', years: '2011–2014', title: 'The CleanBeeBaby Days',
        entries: [
          { when: 'March 2011', text: 'CleanBeeBaby opens in Los Angeles, steam-cleaning strollers and car seats while parents wait. By 2012 it’s in about 25 West Coast children’s boutiques.',
            src: [{ outlet: 'Kellogg School of Management', title: 'Start me up: Jennifer Beall ’10', date: '2012-04-20', url: 'https://www.kellogg.northwestern.edu/news_articles/2012/start-me-up/' }] },
          { id: 'sofi', when: 'July 2014', text: 'SoFi names CleanBeeBaby its Entrepreneur Program “Startup of the Year,” and MSNBC’s “Your Business” features how partnering with Whole Foods, Nordstrom and Children’s Hospital Los Angeles helped it grow.',
            src: [{ outlet: 'SoFi', title: 'SoFi Announces CleanBeeBaby Awarded “Startup of the Year”', date: '2014-07-09', url: 'https://www.sofi.com/newsroom/sofi-announces-cleanbeebaby-awarded-startup-year/' }, { outlet: 'Kellogg School of Management', title: 'Video: CleanBeeBaby on MSNBC', date: '2014-07-15', url: 'https://www.kellogg.northwestern.edu/news_articles/2014/07152014-cleanbeebaby-msnbc/' }] },
          { when: 'November 1, 2014', text: 'CleanBeeBaby becomes Tot Squad: a name for health, safety and repair, not just cleaning.', big: true,
            src: [{ outlet: 'Kellogg School of Management', title: 'Video: CleanBeeBaby on MSNBC (update)', date: '2014-07-15', url: 'https://www.kellogg.northwestern.edu/news_articles/2014/07152014-cleanbeebaby-msnbc/' }] }
        ] },
      { id: 'ml-2015', years: '2015–2018', title: 'Building the Squad',
        entries: [
          { when: '2015', text: 'Tot Squad begins offering franchise licenses. By now the Squad doesn’t just clean and repair gear: it teaches car seat safety, too.',
            src: [{ outlet: 'Tot Squad press archive', title: 'Spotlight on CPS Business: Tot Squad', date: 'undated', url: 'https://totsquad.com/press/spotlight-on-cps-business-tot-squad' }] },
          { id: 'first-franchise', when: 'June 2016', text: 'The first franchise opens in Washington, D.C., joining Los Angeles, San Diego and New York.',
            src: [{ outlet: '1851 Franchise', title: 'Tot Squad Expands into Washington D.C. with its First Franchisee', date: '2016-10-21', url: 'https://1851franchise.com/tot-squad-expands-into-washington-dc-with-its-first-franchisee-6792' }] },
          { when: 'May 2017', text: 'Jen tells Voyage LA where she’s headed.', quote: { text: 'Our goal is to become the ‘Geek Squad’ of the baby industry.', by: 'Jen Saxton, 2017' },
            src: [{ outlet: 'Voyage LA', title: 'Meet Jennifer Saxton of Tot Squad', date: '2017-05-08', url: 'https://voyagela.com/interview/meet-jennifer-saxton-tot-squad-headquarters-culver-city-mobile-business-pop-events-different-retailer-daily-throughout-los-angeles-far-nort/' }] },
          { id: 'tory-burch', when: '2017', text: 'A big year: Jen becomes a Tory Burch Fellow, headquarters move to a Sherman Oaks storefront, a Manhattan spot opens inside buybuy BABY, and, by the team’s own count, the Squad grows from about a dozen full-timers to more than 300 people in 40-plus states.',
            src: [{ outlet: 'Tot Squad blog', title: 'Looking Back: 2017 Year in Review', date: 'early 2018 (undated)', url: 'https://totsquad.com/blog/looking-back-2017-year-in-review' }, { outlet: 'Tory Burch Foundation', title: 'Spotlight on 10 Ambitious Tory Burch Fellows', date: '2018-09-10', url: 'https://www.toryburchfoundation.org/resources/start-my-business/spotlight-on-10-ambitious-tory-burch-fellows/' }] },
          { when: 'July 2018', text: 'On the Franchise Rising podcast, Jen shares how a business-school idea about work-life balance became an emerging franchise.',
            src: [{ outlet: 'Franchise Rising', title: '#018: How to Build a Franchise Brand from the Ground Up ft. Jen Saxton', date: '2018-07-10', url: 'https://franchiserising.podbean.com/e/018-how-to-build-a-franchise-brand-from-the-ground-up-ft-jen-saxton-from-tot-squad/' }] }
        ] },
      { id: 'ml-2019', years: '2019–2020', title: 'The End of an Era. The Beginning of Another.',
        entries: [
          { when: 'September 2019', text: 'On The Pitch, Jen talks candidly about a years-long retail partnership that ended, a pivot toward selling car seat installation online, and how hard raising money as a founder and mom can be.',
            src: [{ outlet: 'The Pitch (podcast)', title: 'Raising Kids Is Hard. So Is Raising a Startup.', date: '2019-09-11', url: 'https://www.thepitch.show/71-raising-kids-is-hard-so-is-raising-a-startup' }] },
          { id: 'techstars', when: '2020', text: 'Tot Squad joins the 2020 Techstars Anywhere accelerator class.',
            src: [{ outlet: 'Techstars', title: 'Founders Come From All Over to be Part of Techstars Anywhere', date: '2020', url: 'https://www.techstars.com/newsroom/founders-come-from-all-over-to-be-part-of-techstars-anywhere' }] }
        ] },
      { id: 'ml-2020', years: '2020–2024', title: 'It Takes a Squad',
        entries: [
          { when: 'Spring 2020', text: 'Tot Squad relaunches as a place to find parenting help: sleep and lactation consultants, car seat technicians, babyproofers, much of it virtual at first.',
            src: [{ outlet: 'Walmart', title: 'It Takes a Squad: Tot Squad Helps Parents Find Support', date: '2022-03-09', url: 'https://corporate.walmart.com/news/2022/03/09/it-takes-a-squad-tot-squad-helps-parents-find-support' }] },
          { when: 'Motherhood', text: 'Jen becomes a mom about eight years after starting her first business, and learns firsthand how hard it is to find trusted help after the baby arrives.',
            quote: { text: 'There is no way to say what I am doing is easy.', by: 'Jen Saxton, 2022' },
            src: [{ outlet: 'Kellogg School of Management', title: 'Tilting the work-life scale back to balance', date: '2022-05-06', url: 'https://www.kellogg.northwestern.edu/news/blog/2022/05/06/work-life-balance-as-a-mom/' }] },
          { id: 'walmart', when: 'February 2022', text: 'Walmart becomes the first major retailer to offer Tot Squad services, on Walmart.com, in carts and on baby registries.',
            quote: { text: 'I want to normalize parents asking for support and help.', by: 'Jen Saxton, 2022' },
            src: [{ outlet: 'Walmart', title: 'It Takes a Squad: Tot Squad Helps Parents Find Support', date: '2022-03-09', url: 'https://corporate.walmart.com/news/2022/03/09/it-takes-a-squad-tot-squad-helps-parents-find-support' }, { outlet: 'Kellogg School of Management', title: 'Tilting the work-life scale back to balance', date: '2022-05-06', url: 'https://www.kellogg.northwestern.edu/news/blog/2022/05/06/work-life-balance-as-a-mom/' }] },
          { id: 'target-com', when: 'November 2023', text: 'Tot Squad services arrive on Target.com and Target baby registries, so parents can register for help, not just gear.',
            src: [{ outlet: 'PR Newswire', title: 'Tot Squad Announces New Parent Services Now Available at Target.com', date: '2023-11-01', url: 'https://www.prnewswire.com/news-releases/tot-squad-announces-new-parent-services-now-available-at-targetcom-301974107.html' }] }
        ] },
      { id: 'ml-2025', years: '2025–Present', title: 'A New Generation of Tot Squad',
        entries: [
          { id: 'gugu', when: 'July–August 2025', text: 'Tot Squad acquires the Gugu Concierge training program, used to train and certify registry consultants: the groundwork for hundreds of new Baby Specialists.',
            src: [{ outlet: 'EIN Presswire', title: 'Tot Squad Acquires Gugu Concierge Training Program', date: '2025-08-01', url: 'https://www.einpresswire.com/article/835974603/tot-squad-acquires-gugu-concierge-training-program-to-expand-baby-registry-consultation-services-at-target' }] },
          { id: 'baby-concierge', when: 'August 1, 2025', text: 'Target Baby Concierge starts online, with Tot Squad experts helping Target shoppers build registries. An in-store pilot was planned for 15 stores in Los Angeles and Minneapolis that September.', big: true,
            src: [{ outlet: 'EIN Presswire', title: 'Tot Squad Acquires Gugu Concierge Training Program', date: '2025-08-01', url: 'https://www.einpresswire.com/article/835974603/tot-squad-acquires-gugu-concierge-training-program-to-expand-baby-registry-consultation-services-at-target' }] },
          { id: 'baby-boutique', when: 'March 2026', text: 'Target opens its Baby Boutique in nearly 200 stores, and free Baby Concierge appointments with Tot Squad Baby Specialists go nationwide.', link: ['ml-march', 'One day in March, in photos'],
            src: [{ outlet: 'Target', title: 'Target Makes Baby Shopping Easier with a New Boutique Experience', date: '2026-03-03', url: 'https://corporate.target.com/news-features/article/2026/03/target-baby-boutique-2026-shopping-experience' }, { outlet: 'EIN Presswire', title: 'Tot Squad Launches Free Baby Concierge Appointments In Target Stores Nationwide', date: '2026-03-30', url: 'https://www.todayinparenting.com/article/902137506-tot-squad-launches-free-baby-concierge-appointments-in-target-stores-nationwide' }] },
          { when: 'May 2026', text: 'The Squad heads to ABC Kids Expo in Las Vegas.', link: ['abc-2026', 'Chapter 2: ABC Kids Expo 2026'] },
          { id: 'robyn', when: 'May 2026', text: 'Tot Squad acquires Robyn, an AI doula, to give moms around-the-clock guidance between appointments.', quote: { text: 'so moms don’t have to do it alone', by: 'Jen Saxton, 2026' },
            src: [{ outlet: 'Tot Squad press release', title: 'Tot Squad Acquires Maternal Health Startup Robyn', date: '2026-05-07', url: 'https://totsquad.com/press/tot-squad-acquires-maternal-health-startup-robyn' }] },
          { when: 'Fall 2026', text: 'The Squad Cup turns our community into three teams, and the Creators Club starts making content together.', link: ['squad-cup', 'Chapter 3: The Squad Cup'] },
          { when: 'Today', text: 'More than 300 Baby Specialists, in 200-plus Target stores and virtually nationwide. That’s us.', link: ['meet-the-squad', 'Chapter 1: Meet the Squad'],
            src: [{ outlet: 'Tot Squad', title: 'About Tot Squad', date: 'current', url: 'https://totsquad.com/about-us' }] }
        ] }
    ],
    // MotherFund's own story, told from the dated steps we could verify (no launch date was found: see the review notes).
    motherfund: {
      title: 'How MotherFund came to be',
      steps: [
        { when: 'Aug 2023', text: 'Jen compares registering for services to a honeymoon fund for weddings.', src: { outlet: 'Tiny Transitions (podcast)', date: '2023-08-16', url: 'https://tinytransitions.com/episode-135-welcome-jenn-saxton-ceo-of-tot-squad-these-new-cant-miss-places-to-get-parenting-support/' } },
        { when: 'Oct 2025', text: 'The Service Exchange turns Tot Squad gift cards into credit across a network of partners.', src: { outlet: 'EIN Presswire', date: '2025-10-02', url: 'https://totsquad.com/press/service-exchange-launch' } },
        { id: 'motherfund-target', when: 'Mar 2026', text: 'Target shoppers can add a MotherFund gift card to their registry, good for 18 kinds of services.', src: { outlet: 'EIN Presswire', date: '2026-03-30', url: 'https://www.todayinparenting.com/article/902137506-tot-squad-launches-free-baby-concierge-appointments-in-target-stores-nationwide' } },
        { when: 'Now', text: 'A virtual wallet where moms register for help like a night nanny or a prenatal massage, with 15 MotherFund Market partners.', src: { outlet: 'Tot Squad', date: 'current', url: 'https://totsquad.com/about-us' } }
      ]
    },
    // The featured milestone: Jen's own announcement first. Cleaning and repair were sold; Tot Squad was not.
    babyquip: {
      id: 'ml-babyquip', date: '2020-03-31', kicker: 'The Tot Squad Times · Special Edition · March 31, 2020',
      headline: 'The End of an Era. The Beginning of Another.',
      deck: 'BabyQuip acquires Tot Squad’s baby gear cleaning and repair business. Tot Squad itself carries on, in a new direction.',
      body: [
        'Nine years after the first stroller was steam-cleaned in Los Angeles, the business that started it all found a new home. BabyQuip, the baby gear rental company, took over Tot Squad’s cleaning and repair services and its team, renamed them BabyQuip Cleaning Services, and took on the Uber partnership in New York.',
        'The timing was the story, too. Talks had started in January 2020; by the time the deal was announced, the pandemic had everyone rethinking clean gear and in-person help. Tot Squad kept its car seat installations, sleep and lactation support and more, and moved much of it online.'
      ],
      quotes: [
        { text: 'We’re so thrilled to pass the baton to BabyQuip', by: 'Jen Saxton, March 31, 2020', src: 'PR Newswire' },
        { text: 'Tot Squad remains your source for expert parenting advice and services.', by: 'Jen Saxton, in her note to customers', src: 'Tot Squad blog' }
      ],
      moved: ['Cleaning and repair, in Los Angeles and Washington, D.C.', 'The cleaning team and the Sherman Oaks storefront', 'The Uber car seat partnership in New York'],
      kept: ['The Tot Squad name and mission', 'Car seat installation and babyproofing', 'Sleep, lactation and more, virtually at first'],
      src: [
        { outlet: 'Tot Squad blog (Jen’s note)', title: 'Tot Squad Cleaning & Repair Services Sold to BabyQuip', date: 'March 2020 (undated)', url: 'https://totsquad.com/blog/tot-squad-cleaning-repair-services-sold-to-babyquip' },
        { outlet: 'PR Newswire', title: 'BabyQuip Acquires Tot Squad’s Baby Gear Cleaning Services As COVID-19 Concerns Grow', date: '2020-03-31', url: 'https://www.prnewswire.com/news-releases/babyquip-acquires-tot-squads-baby-gear-cleaning-services-as-covid-19-concerns-grow-301032365.html' },
        { outlet: 'BabyQuip blog', title: 'BabyQuip Cleaning Services: Interview with CEO, Fran Maier', date: '2020-04-01', url: 'https://blog.babyquip.com/babyquip-cleaning-services' },
        { outlet: 'San Fernando Valley Business Journal', title: 'Tot Squad Sells Baby Equipment Cleaning Business', date: '2020-04-02', url: 'https://valley.labusinessjournal.com/services/tot-squad-sells-baby-equipment-cleaning-business/' }
      ]
    },
    // Part II: the main spread (featured) and the archive behind it. kind: clipping, broadcast, podcast, award, milestone.
    headlines: [
      { kind: 'award', date: '2010-06-24', outlet: 'Kellogg School of Management', title: 'Eternal sunshine of the spotless car seat', summary: 'A business plan for cleaning strollers and car seats wins the Kellogg Cup.', why: 'Where it all began.', url: 'https://www.kellogg.northwestern.edu/news/blog/2010/06/24/eternal-sunshine-of-the-spotless-car-seat/' },
      { id: 'msnbc-2014', lead: true, kind: 'broadcast', date: '2014-07-15', outlet: 'MSNBC · Your Business', title: 'CleanBeeBaby on MSNBC', summary: 'A national TV look at how a tiny startup grew by partnering with big brands.', why: 'CleanBeeBaby’s national TV moment.', url: 'https://www.kellogg.northwestern.edu/news_articles/2014/07152014-cleanbeebaby-msnbc/' },
      { id: 'wsj-2015', lead: true, kind: 'clipping', date: '2015-01', dateNote: 'January 2015 (from the article’s link; the page couldn’t be opened)', outlet: 'The Wall Street Journal', title: 'Baby Stroller Cleaning & Repair Services: Bringing Buggies Back to New', summary: 'A national look at stroller cleaning and repair services, kept in Tot Squad’s press archive.', why: 'Stroller care makes the business pages.', url: 'https://www.wsj.com/articles/baby-stroller-cleaning-and-repair-services-bringing-buggies-back-to-brand-new-1421887733' },
      { id: 'nyt-2016', lead: true, kind: 'clipping', date: '2016-11-04', outlet: 'The New York Times', title: 'As Strollers Roll Through New York City Grit and Muck, an Industry Is Born', summary: 'New York’s new stroller-cleaning trade, kept in Tot Squad’s press archive.', why: 'Proof the idea had become an industry.', url: 'https://www.nytimes.com/2016/11/04/nyregion/as-strollers-roll-through-new-york-city-grit-and-muck-an-industry-is-born.html' },
      { kind: 'clipping', date: '2017-05-08', outlet: 'Voyage LA', title: 'Meet Jennifer Saxton of Tot Squad', summary: 'Jen on starting at Kellogg and taking a mobile service to retailers across LA.', why: 'The “Geek Squad of the baby industry” vision.', url: 'https://voyagela.com/interview/meet-jennifer-saxton-tot-squad-headquarters-culver-city-mobile-business-pop-events-different-retailer-daily-throughout-los-angeles-far-nort/' },
      { kind: 'podcast', date: '2019-09-11', outlet: 'The Pitch', title: 'Raising Kids Is Hard. So Is Raising a Startup.', summary: 'Jen pitches live to investors after a big retail partnership ends.', why: 'An honest look at the hard part.', url: 'https://www.thepitch.show/71-raising-kids-is-hard-so-is-raising-a-startup' },
      { kind: 'milestone', date: '2020-03-31', outlet: 'PR Newswire', title: 'BabyQuip Acquires Tot Squad’s Baby Gear Cleaning Services', summary: 'The cleaning and repair business moves to BabyQuip.', why: 'The end of one era, the start of the next.', url: 'https://www.prnewswire.com/news-releases/babyquip-acquires-tot-squads-baby-gear-cleaning-services-as-covid-19-concerns-grow-301032365.html', link: 'ml-babyquip' },
      { kind: 'clipping', date: '2022-03-09', outlet: 'Walmart', title: 'It Takes a Squad: Tot Squad Helps Parents Find Support', summary: 'Tot Squad services land on Walmart.com and baby registries.', why: 'The first big retail partner for the new Tot Squad.', url: 'https://corporate.walmart.com/news/2022/03/09/it-takes-a-squad-tot-squad-helps-parents-find-support' },
      { kind: 'milestone', date: '2026-03-03', outlet: 'Target', title: 'Target Makes Baby Shopping Easier with a New Boutique Experience', summary: 'Target’s Baby Boutique launches with free Baby Concierge help from Tot Squad.', why: 'The program our Squad works in.', url: 'https://corporate.target.com/news-features/article/2026/03/target-baby-boutique-2026-shopping-experience' },
      { kind: 'clipping', date: '2026-04-21', outlet: 'Modern Retail', title: 'How Target plans to own the baby category', summary: 'How Baby Boutiques and Tot Squad’s Baby Concierges fit Target’s plans.', why: 'The industry takes notice.', url: 'https://www.modernretail.co/operations/how-target-plans-to-own-the-baby-category-as-it-rolls-out-new-in-store-displays/' }
    ],
    archive: [
      { date: '2012-04-20', outlet: 'Kellogg School of Management', title: 'Start me up: Jennifer Beall ’10', url: 'https://www.kellogg.northwestern.edu/news_articles/2012/start-me-up/' },
      { date: '2014-07-09', outlet: 'SoFi', title: 'SoFi Announces CleanBeeBaby Awarded “Startup of the Year”', url: 'https://www.sofi.com/newsroom/sofi-announces-cleanbeebaby-awarded-startup-year/' },
      { date: '2016-10-21', outlet: '1851 Franchise', title: 'Tot Squad Expands into Washington D.C. with its First Franchisee', url: 'https://1851franchise.com/tot-squad-expands-into-washington-dc-with-its-first-franchisee-6792' },
      { date: '2018', dateNote: 'early 2018 (undated)', outlet: 'Tot Squad blog', title: 'Looking Back: 2017 Year in Review', url: 'https://totsquad.com/blog/looking-back-2017-year-in-review' },
      { date: '2018-03-12', outlet: '1851 Franchise', title: 'Emerging to Established: Jennifer Beall Saxton of Tot Squad', url: 'https://1851franchise.com/Emerging-to-Established-Jennifer-Beall-Saxton-of-Tot-Squad-2705890' },
      { date: '2018-07-10', outlet: 'Franchise Rising (podcast)', title: 'How to Build a Franchise Brand from the Ground Up ft. Jen Saxton', url: 'https://franchiserising.podbean.com/e/018-how-to-build-a-franchise-brand-from-the-ground-up-ft-jen-saxton-from-tot-squad/' },
      { date: '2018-09-10', outlet: 'Tory Burch Foundation', title: 'Spotlight on 10 Ambitious Tory Burch Fellows (2017 class)', url: 'https://www.toryburchfoundation.org/resources/start-my-business/spotlight-on-10-ambitious-tory-burch-fellows/' },
      { date: '2020', outlet: 'Techstars', title: 'Founders Come From All Over to be Part of Techstars Anywhere', url: 'https://www.techstars.com/newsroom/founders-come-from-all-over-to-be-part-of-techstars-anywhere' },
      { date: '2020-04-01', outlet: 'BabyQuip blog', title: 'BabyQuip Cleaning Services: Interview with CEO, Fran Maier', url: 'https://blog.babyquip.com/babyquip-cleaning-services' },
      { date: '2020-04-02', outlet: 'San Fernando Valley Business Journal', title: 'Tot Squad Sells Baby Equipment Cleaning Business', url: 'https://valley.labusinessjournal.com/services/tot-squad-sells-baby-equipment-cleaning-business/' },
      { date: '2022-05-06', outlet: 'Kellogg School of Management', title: 'Tilting the work-life scale back to balance', url: 'https://www.kellogg.northwestern.edu/news/blog/2022/05/06/work-life-balance-as-a-mom/' },
      { date: '2023-08-16', outlet: 'Tiny Transitions (podcast)', title: 'Episode 135: Welcome Jenn Saxton, CEO of Tot Squad', url: 'https://tinytransitions.com/episode-135-welcome-jenn-saxton-ceo-of-tot-squad-these-new-cant-miss-places-to-get-parenting-support/' },
      { date: '2023-11-01', outlet: 'PR Newswire', title: 'Tot Squad Announces New Parent Services Now Available at Target.com', url: 'https://www.prnewswire.com/news-releases/tot-squad-announces-new-parent-services-now-available-at-targetcom-301974107.html' },
      { date: '2025-08-01', outlet: 'EIN Presswire', title: 'Tot Squad Acquires Gugu Concierge Training Program', url: 'https://www.einpresswire.com/article/835974603/tot-squad-acquires-gugu-concierge-training-program-to-expand-baby-registry-consultation-services-at-target' },
      { date: '2026-03-30', outlet: 'EIN Presswire', title: 'Tot Squad Launches Free Baby Concierge Appointments In Target Stores Nationwide', url: 'https://www.todayinparenting.com/article/902137506-tot-squad-launches-free-baby-concierge-appointments-in-target-stores-nationwide' },
      { date: '2026-05-07', outlet: 'Tot Squad press release', title: 'Tot Squad Acquires Maternal Health Startup Robyn', url: 'https://totsquad.com/press/tot-squad-acquires-maternal-health-startup-robyn' },
      { date: '', dateNote: 'undated on Tot Squad’s press page', outlet: 'CNBC', title: 'Guess What Franchise Concept Is Red Hot', url: 'http://www.cnbc.com/id/102516445' },
      { date: '', dateNote: 'undated on Tot Squad’s press page', outlet: 'TODAY', title: 'Founder Jen chats with TODAY on John Stamos and proper baby carrying', url: 'https://www.today.com/parents/john-stamos-gets-called-out-baby-carrier-fail-t133058' },
      { date: '', dateNote: 'undated on Tot Squad’s press page', outlet: 'The Doctors', title: 'Shocking Thing You Didn’t Know About Car Seats', url: 'http://www.thedoctorstv.com/videos/shocking-thing-you-didn-t-know-about-car-seats' },
      { date: '', dateNote: 'undated on Tot Squad’s press page', outlet: 'ABC7 New York', title: 'Stroller Cleaning Services Keeping Kids’ Rides Ready For City Streets', url: 'http://abc7ny.com/business/stroller-cleaning-services-keeping-kids-rides-ready-for-city-streets/1632669/' }
    ],
    /* Achievements & Milestones: what Tot Squad accomplished along the way. Each one only names the record it comes
       from (a timeline entry's id, a clipping's id, a MotherFund step's id or the BabyQuip front page), and the page
       takes the date, the sources and the link back to the timeline from there: nothing is written twice. */
    achievements: [
      { kind: 'Award', headline: 'Spotless Strollers & Seats wins the Kellogg Cup', from: 'kellogg-cup' },
      { kind: 'Award', headline: 'SoFi names CleanBeeBaby its Startup of the Year', from: 'sofi' },
      { kind: 'On national TV', headline: 'MSNBC’s “Your Business” tells the CleanBeeBaby story', from: 'msnbc-2014' },
      { kind: 'In the national press', headline: 'Stroller cleaning makes The Wall Street Journal and The New York Times', from: ['wsj-2015', 'nyt-2016'] },
      { kind: 'Expansion', headline: 'The first Tot Squad franchise opens in Washington, D.C.', from: 'first-franchise' },
      { kind: 'Fellowship', headline: 'Jen is named a Tory Burch Fellow', from: 'tory-burch' },
      { kind: 'Accelerator', headline: 'Tot Squad joins Techstars Anywhere', from: 'techstars' },
      { kind: 'Acquisition', headline: 'BabyQuip acquires the cleaning and repair business', from: 'ml-babyquip' },
      { kind: 'Retail partner', headline: 'Walmart becomes the first major retailer to offer Tot Squad services', from: 'walmart' },
      { kind: 'Retail partner', headline: 'Tot Squad services arrive on Target.com', from: 'target-com' },
      { kind: 'Acquisition', headline: 'Tot Squad acquires Gugu Concierge', from: 'gugu' },
      { kind: 'Launch', headline: 'Target Baby Concierge begins', from: 'baby-concierge' },
      { kind: 'MotherFund', headline: 'MotherFund gift cards come to Target baby registries', from: 'motherfund-target' },
      { kind: 'Expansion', headline: 'Baby Concierge goes nationwide in nearly 200 Target stores', from: 'baby-boutique' },
      { kind: 'Acquisition', headline: 'Tot Squad acquires Robyn, an AI doula', from: 'robyn' }
    ]
  },
  // Photos taken sideways, turned for display only (degrees clockwise). The files in Drive stay exactly as they are.
  photoTurns: { 'dr-e16d0ea7ffb7': 90, 'dr-1272c1adca39': 90, 'dr-ab550913ec32': 90 },
  /* Chapter 6, The Huddle (Dec 4, 2026): the people's story, page by page. Each section is one story, a scrapbook page
     with a date, a title, a handwritten note and a sticker (cutout), and any mix of:
       photos     piles of Photo IDs: a plain ID is one photo; [featured, …the rest of that post] is a pile, its first photo
                  on the page and the rest opened from it in the photo viewer
       postcards  { from, stamp, by, date, photos: [featured, …the rest], lines }
       pair       labels for the first two piles, shown as a before and after
       lines      what the Squad said: { by, date?, quote | told, photo?, likes? }. quote is word for word, told is retold
                  (no quote marks); photo makes a line that photo's handwritten caption; likes is the post's reactions.
       labels     a few handwritten words under a photo (a place or a name)
       intro      one neutral sentence under the title, so a page reads well before any conversation is cleared
     Only approved photos show, and a story or postcard with nothing approved and no lines stays off the page. A line goes
     in only after its contributor has agreed (the contributor checklist in the editorial review), and a new photo is
     approved in the index only then too; nothing else from the Huddle is published. Names follow the
     signed-out rule (First L.), places are city and state, and lines that criticize a store stay out.
     posted: the day a photo was posted, from its Huddle file name.
     A new memory is one more entry here, with its photos approved in the index: no code changes. */
  huddle: {
    title: 'The Huddle', tagline: 'Before the chapters, there were conversations.',
    intro: 'Memory Lane tells the story of the company that brought us together. This chapter is about the people who made it a community: first weekends, little fixes and inside jokes, the way the Squad shared them in the Huddle.',
    note: 'The people behind these years have a chapter of their own.',
    sections: [
      { id: 'ml-march', title: 'One Day in March', when: 'Mar 29–30, 2026', note: 'opening weekend', cutout: 'stroller', tone: 'peach',
        intro: 'The Baby Boutique opened on March 29 with a launch event, and the Squad spent its first weekend in stores across the country.',
        photos: ['dr-9a0a21d8b386', 'dr-00650e45a221', 'dr-22de0dad3626', 'dr-47bde975b0d9', 'dr-b7350d7b08f1', 'dr-18c6e71f9a6e',
          ['dr-dee91ca6a191', 'dr-45c272a1a91c', 'dr-a40e6e987b59', 'dr-e7273699df1b', 'dr-caf8c0892786', 'dr-e16d0ea7ffb7', 'dr-ab550913ec32', 'dr-1272c1adca39']],
        labels: { 'dr-b7350d7b08f1': 'Britt O.', 'dr-18c6e71f9a6e': 'Honolulu, HI', 'dr-dee91ca6a191': 'Honolulu, HI' },
        lines: [
          { by: 'Britt O.', photo: 'dr-b7350d7b08f1', told: 'Britt snapped a Baby Concierge sign during opening weekend.' },
          { by: 'Rina F.', quote: 'Gina and I completed our welcome hours yesterday at the Honolulu, Hawaii location.', likes: 3 },
          { by: 'Rina F.', told: 'Rina suggested taking postcards to local OB-GYN offices, where expectant families already are.' },
          { by: 'Mia K.', quote: 'Distributing postcards at local OBGYN offices is a fantastic idea to reach exactly the right audience.' },
          { by: 'Jen S.', quote: 'We are here to support all families who have questions about gear.' },
          { by: 'Rina F.', quote: 'a lot of people were asking us questions on all kind of baby items while we were there' }
        ] },
      { id: 'ml-boutique', title: 'Hello from…', when: 'Apr 4–12, 2026', note: 'first Welcome Hours', cutout: 'bag', tone: 'linen',
        intro: 'The first Welcome Hours weekends: the Squad on the floor of the new Baby Boutiques, from coast to coast.',
        photos: ['dr-3d572d6a0687', 'dr-e6ab3d9fb5f5', 'dr-2ab24aa13ad7', 'dr-058c158863cc'],
        postcards: [
          { from: 'Duluth, GA', stamp: 'GA', by: 'Kate K.', date: '2026-04-04', photos: ['dr-8fa8d10d58f2', 'dr-eb04d3cc9d74', 'dr-488db8e198b9'],
            lines: [{ by: 'Kate K.', quote: 'Hey! I’m at the Target in Duluth, GA today for welcome hours. Here’s a few pictures!' }] },
          { from: 'Georgia', stamp: 'GA', by: 'Brittany M.', date: '2026-04-04', photos: ['dr-98050c2a0f2c', 'dr-32c534e90549'],
            lines: [{ by: 'Brittany M.', quote: 'I had an awesome first day… Customers are saying it’s very helpful to have in-person assistance! Can’t wait to be back next weekend!' }] },
          { from: 'Maryland', stamp: 'MD', by: 'Hillary L.', date: '2026-04-04', photos: ['dr-5b20b5050736', 'dr-fd6dbc5f2019', 'dr-ec6339432146', 'dr-0bfa2436a26b', 'dr-42045345abbc'],
            lines: [{ by: 'Hillary L.', quote: 'Hello from Maryland! The setup here looks good overall.' }] },
          { from: 'Charlotte, NC', stamp: 'NC', by: 'Julia M.', date: '2026-04-04', photos: ['dr-e58fcbf19ef7', 'dr-b5d562d5d8d1'],
            lines: [{ by: 'Julia M.', quote: 'Most people who stopped to talk just wanted help finding baby Easter basket items lol' }] },
          { from: 'Roseville, CA', stamp: 'CA', by: 'Laura C.', date: '2026-04-04', photos: ['dr-3630355c3e3b', 'dr-7e72a98163fc', 'dr-9e041ec3c8ce'],
            lines: [{ by: 'Laura C.', quote: 'Hello from Roseville, CA 💜 I enjoyed Welcome Hours today!' }, { by: 'Laura C.', quote: 'Some said they wish it was like this when I had my 1st baby!' }, { by: 'Laura C.', quote: 'the Disney section right next to the baby boutique had some great songs on that made it fun!' }, { by: 'Jessica C.', quote: 'I love that yours has a Disney section next to it also!' }, { by: 'Nicole B.', quote: 'No Appointments yet but I’m ready! :)' }] },
          { from: 'Birmingham, AL', stamp: 'AL', by: 'Tiffany P.', date: '2026-04-12', photos: ['dr-3ba43b3c8d9a', 'dr-8c99e020d862', 'dr-03964a68a387', 'dr-d99597faf4d1', 'dr-23995bbc7c35', 'dr-1e2d030798a1', 'dr-c80416384914', 'dr-fa10443e894b'],
            lines: [{ by: 'Tiffany P.', quote: 'So many moms are walking in section totally shocked that Target carries the luxury brands they do now.' }] }
        ] },
      { id: 'ml-proud-fix', title: 'A Proud Fix', when: 'Apr 13–27, 2026', note: 'two weeks later', cutout: 'chair', tone: 'teal',
        intro: 'A display high chair, a little Squad know-how, and a fix two weeks later.',
        photos: [['dr-9567e595a9d8'], ['dr-a26a9a4e813d', 'dr-1c4394bb60fc', 'dr-3f05b5033646', 'dr-ab55c3d5e863']], pair: ['before', 'after'],
        lines: [
          { by: 'Laura C.', told: 'Laura asked the Squad why a display Tripp Trapp’s tray wouldn’t sit right.' },
          { by: 'Jill L.', quote: 'I can speak to the tray issue as a Tripp Trapp mom myself.' },
          { by: 'Jill L.', told: 'Jill then explained the right setup order.' },
          { by: 'Laura C.', quote: 'Yay! I had a proud moment fixing it' },
          { by: 'Jill L.', quote: 'YAY! So funny I did the same thing' },
          { by: 'Jill L.', quote: 'Great minds think alike :)' },
          { by: 'Laura C.', quote: 'Great minds do think alike 😃' }
        ] },
      { id: 'ml-gear', title: 'In our Squad gear', note: 'the grey tee', cutout: 'tee', tone: 'lavender', intro: 'The grey tee, the lanyard and the badge: the Squad’s uniform arrives.', photos: ['dr-d9238bbff880', 'dr-5e670f072428'] },
      /* A featured memory (Taylor, Dec 4, 2026): the story behind a photo, from its Huddle thread, which Taylor verified
         (the post and all 13 replies). One image with two photos in it, shown as the one print it is. Names follow the
         signed-out rule (First L.); quotes are word for word, and replies that weren't quoted are told, not quoted. The
         thread's link and the shirt-swap details stay out: the Hub is members-only, and support questions aren't
         memories. Not a poll: nobody counted votes. labels: what each photo shows, checked against the photos. */
      { id: 'ml-tuck-or-knot', title: 'Team Tuck or Team Knot?', cutout: 'tee', tone: 'lavender', photos: ['dr-154c2790d03e'],
        feature: {
          photo: 'dr-154c2790d03e', when: 'Nov 12–13, 2026', accent: 'The Great Squad Shirt Debate', source: 'From a Huddle thread · 13 replies',
          labels: { left: 'untucked', right: 'tucked!' },
          /* Every contributor said yes (Dec 5, 2026), so the whole approved conversation is back. */
          opening: { by: 'Samantha A.', quote: 'I got my Tot Squad mail, yay!' },
          knot: [{ by: 'Taylor V.', quote: 'Sooooo cute!! Can you knot it for the time being?' }, { by: 'Sydney P.', quote: 'I knot mine....' }, { by: 'Jen S.', quote: 'Knot! With high rise jeans 🔥' }, { by: 'Taylor V.', quote: 'Or leggings!!' }],
          tuck: [{ by: 'Kristin J.', told: 'thought it looked great tucked in' }, { by: 'Taylor V.', quote: 'Yeah I agree, tucked!!' }, { by: 'Angela F.', told: 'preferred tucking hers in' }],
          closing: { by: 'Samantha A.', quote: 'Haha I’ll have to post a photo of how I wear it my next shift!' },
          caption: 'Samantha’s Tot Squad mail arrived, and a simple shirt-size question turned into an unofficial Squad-wide styling debate! Sydney knotted hers, Angela preferred a tuck, and even Jen weighed in: “Knot! With high rise jeans 🔥”',
          kicker: 'A little everyday moment, full of Squad personality.'
        } },
      { id: 'ml-spreading-word', title: '“I did have one of them take this photo though 😂”', when: 'Nov 22 – Dec 1, 2026', note: 'ideas, passed around', cutout: 'camera', tone: 'peach',
        intro: 'Ideas from the Squad for spreading the word about Baby Concierge.',
        photos: ['dr-8f920c9e4ec1'], labels: { 'dr-8f920c9e4ec1': 'Summer R.' },
        lines: [
          { by: 'Summer R.', photo: 'dr-8f920c9e4ec1', told: 'Summer stopped by her local Target to get a feel for the layout, and got a team member to take her picture.', likes: 7 },
          { by: 'Summer R.', quote: 'I’m thinking of getting a Dot card (tap to someone’s phone and it gives them my info, QR code to schedule etc). Just brainstorming!' },
          { by: 'Sydney P.', quote: 'We utilized the TSquad marketing on Canva and created an 8 by 11 with our names on it, put it in a lucite frame' },
          { by: 'Vanessa F.', quote: 'How do I contact my baby specialist in the area to tag team info?' },
          { by: 'Sarah C.', quote: 'I connected the San Diego specialists in a group chat. I’m sure the mentor of your area could do the same!' }
        ] }
    ],
    closing: {
      id: 'ml-story-continues', headline: 'And the Best Part? We’re Still Writing the Story.',
      copy: 'From a simple idea to a growing community of people helping families navigate parenthood, Tot Squad has continued to evolve. The faces, uniforms, services, and spaces may have changed along the way, but the spirit of showing up for families remains. And now, we’re part of that story, too.',
      invite: 'Have a memory from Huddle, a store, or a shift? Add it to the Photo Bucket, and it could be the next page here.'
    },
    posted: { 'dr-9a0a21d8b386': '2026-03-30', 'dr-00650e45a221': '2026-03-30', 'dr-22de0dad3626': '2026-03-30', 'dr-47bde975b0d9': '2026-03-30', 'dr-3d572d6a0687': '2026-04-04', 'dr-d9238bbff880': '2026-10-21', 'dr-154c2790d03e': '2026-11-12' },
    cover: ['dr-00650e45a221', 'dr-d9238bbff880', 'dr-e6ab3d9fb5f5']
  },
  everydayJoys: {
    sections: [
      { id: 'squad-pets', note: '{n} and counting', cutout: 'paw', title: 'The fur (and feather) babies', doodle: 'heart',
        prompt: { by: 'Kristin J.', team: 'eastern', date: '2026-11-16', text: 'We talk about babies all the time, but was thinking this morning we could give some love to the fur babies in your life 🐱🐶🐰 Share a pic and show them off!' },
        photos: ['sc-403f3a9a4b29', 'sc-6278552873b8', 'sc-dc238c786dfd', 'sc-76166a9da008', 'sc-56dc1933d661', 'sc-cdb00eb08840', 'sc-14f613747bee', 'sc-49a77d778006',
          'sc-72b980a90d39', 'sc-b810fdba59e2', 'sc-20314e114daa', 'sc-d723e4d9e60f', 'sc-e7833ab6418f', 'sc-4c04ca4806f3', 'sc-abde2a3cb62d', 'sc-dfcd6238670c'] },
      { id: 'flowers', note: 'stop and smell them', cutout: 'flower', title: 'Flowers and fresh air', doodle: 'star',
        photos: ['sc-211e1eff97eb', 'sc-6cb610177720', 'sc-86c36a4bb569', 'sc-8bbdbf4fe282'] }
    ]
  },
  // Yearbook faces (Dec 27, 2026): a portrait matched by hand where the saved name and the yearbook's differ (Taylor,
  // Dec 27). Keyed by "First L." and by the yearbook photo ID, so no full name is written here. `portrait` on a Squad
  // card does the same for that card.
  portraitMatches: { 'Aly G.': 'dr-624e1236eff1' },
  featuredSpecialists: [
    { name: 'Kristin', region: 'East', photo: 'images/squad-kristin.jpg', 
      bio: 'Mom of three in Holly Springs, NC, and a former reality TV producer. Loves baking, all things Disney and musicals.',
      instagram: 'kristinbabyregistryspecialist',
      disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzQzMDk5NzQ0MDUxNDMzNDkx&profileSettingsTab=profile' }, { name: 'Taylor', region: 'West', photo: 'images/squad-taylor.jpg', 
      bio: 'Scottsdale-based baby gear expert with hands-on experience from Strolleria and Pottery Barn Kids. Certified Babywearing Educator and CPST, and the force behind Squad Cup.',
      instagram: 'taylormadebabyco', disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzE4OTcyMTMwODE4MTE1MzA4&profileSettingsTab=profile' }, { name: 'Lora', region: 'East', photo: 'images/squad-lora.jpg', 
      bio: 'East Coast mentor, mom of four boys, esthetician and former birth doula who loves helping families navigate their registries.',
      instagram: 'lora_thebabyspecialist', disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzI4MDAwODk4NzY0NzM2NTUx&profileSettingsTab=profile' }, { name: 'Lindsay', region: 'Central', photo: 'images/squad-lindsay.jpg', 
      bio: 'Serves North Denver-area Target stores, bringing social work, healthcare and postpartum-advocacy experience to zero-judgment registry help.',
      instagram: 'northdenverbabyspecialist',
      disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzUzMDE2MzU3ODQwOTA3MTI4&profileSettingsTab=profile' }, { name: 'Aly', region: 'West', photo: 'images/squad-aly.jpg', portrait: 'dr-624e1236eff1', 
      bio: 'Redmond, WA mom of three, including twins, with a background in medical support. Loves music, nature and shopping.',
      instagram: 'alygbabygoto',
      disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzMzODExNDk0MDM2NDIzMjEw&profileSettingsTab=profile' },
    { name: 'Jessica', region: 'East', photo: 'images/squad-jessica.jpg',
      bio: 'Greenville, SC-area mom of a fun 3-year-old with a lifelong customer service background. Loves helping local families navigate new parenthood.',
      instagram: 'registrywithjessica', disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzE5MTM0MjEyMzIzNDIzODUx&profileSettingsTab=profile' }, { name: 'Constance', region: 'East', photo: 'images/squad-constance.jpg', 
      bio: 'Charlotte, NC-based former critical care nurse who now runs a virtual practice for infant sleep and registry guidance. Certified CPST.',
      instagram: 'constance_babygearspecialist', disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzI4NTYzNTc1Nzc2MDYyMTQ1&profileSettingsTab=profile' }, { name: 'Sarah', region: 'West', photo: 'images/squad-sarah.jpg', 
      bio: 'San Diego-based creator of The Modern Nanny and the Nanny Census Report, building community for domestic workers with humor and heart.',
      instagram: 'sarahcarlislestewart',
      disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzMzNjYzMDAxNTQ5MzU5Mzcw&profileSettingsTab=profile' },
    { name: 'Atiba', region: 'Central', photo: 'images/squad-atiba.jpg',
      bio: 'St. Louis-area mom and former pre-K through 3rd grade teacher with a degree in early childhood education. One of the Squad’s most active specialists on social.',
      instagram: 'tiba.cooper', disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzI4NTk2OTQzMjk5NDU2Mjg2&profileSettingsTab=profile' },
    { name: 'Melissa', region: 'East', photo: 'images/squad-melissa.jpg', 
      bio: 'Mom of many, full-spectrum doula, newborn care specialist and pediatric sleep consultant who also co-owns a baby clothing brand.',
      instagram: 'melissababyconcierge',
      disco: 'https://tot-squad-hub.disco.co/channel/Q2hhdENoYW5uZWw6MjAwMDUx?drawerProfileId=VXNlcjozNzQzODAxMTk4ODEyOTYwNDkw&profileSettingsTab=profile' }
  ],

  /* B-roll library (b-roll.html). Signed-in creators see the APPROVED clips live from Drive: every specialist folder
     inside the B-Roll Library, synced by the Apps Script (?action=broll-library). Nothing to add here when a clip is approved.
     This file is public, so it holds no Drive links. For signed-out visitors it only lists:
     brollFolders: specialist names, shown as folders (no links), and
     brollClips: public preview stills { id, title, category, thumbnail ('images/…'), length ('0:08'), credit (first name) }.
     brollWanted is a starter shot list; edit it freely. Shots with a tip also appear on the landing page (the first three).
     still / stillCaption (Dec 16, 2026): that landing card's picture, a 4:3 crop of an approved B-Roll Library clip that shows
     exactly the shot, and its caption (what it shows · who filmed it).
     Shot-first library (Dec 2026): the page sorts every clip into the B-roll toolkit's six shot categories (bt-c1 Set the
     scene … bt-c6 Behind the screen) from its title. brollShotRules are tried in order and the first match wins: "subject"
     matches the start of the title (the words before " - "), "words" match anywhere in it. Word endings don't matter
     (fold, folding; rotate, rotation). A title no rule matches is "Not sorted yet": it stays under All and in search.
     To re-sort a clip, rename the file in Drive ("Subject - What Happens") rather than adding a rule for one title.
     brollNotes put a short note on any clip whose title has those words. They don't approve anything for publication. */
  brollFolders: [{ name: 'Taylor' }, { name: 'Sarah' }],
  brollCategories: [
    { id: 'aisles', label: 'In-store & aisles' }, { id: 'strollers', label: 'Strollers' }, { id: 'car-seats', label: 'Car seats' },
    { id: 'nursery', label: 'Nursery & sleep' }, { id: 'feeding', label: 'Feeding' }, { id: 'babywearing', label: 'Babywearing' },
    { id: 'registry', label: 'Registry moments' }, { id: 'squad', label: 'Squad life' }
  ],
  brollClips: [
    { id: 'entrance', title: 'Store entrance in a Tot Squad shirt', category: 'squad', shot: 'bt-c1', thumbnail: 'images/broll-entrance.jpg', length: '0:11', credit: 'Taylor' },
    { id: 'inside-target', title: 'Inside Target', category: 'aisles', shot: 'bt-c1', thumbnail: 'images/broll-inside-target.jpg', length: '0:13', credit: 'Taylor' },
    { id: 'lost', title: 'Lost in the aisles', category: 'aisles', shot: 'bt-c4', thumbnail: 'images/broll-lost.jpg', length: '0:21', credit: 'Taylor' },
    { id: 'wagons', title: 'Wagons', category: 'strollers', shot: 'bt-c1', thumbnail: 'images/broll-wagons.jpg', length: '0:11', credit: 'Taylor' },
    { id: 'halo', title: 'Halo bassinet', category: 'nursery', shot: 'bt-c1', thumbnail: 'images/broll-halo.jpg', length: '0:06', credit: 'Taylor' },
    { id: 'lalo-bibs', title: 'Lalo long-sleeve bibs', category: 'feeding', shot: 'bt-c1', thumbnail: 'images/broll-lalo-bibs.jpg', length: '0:09', credit: 'Taylor' },
    { id: 'live-demo', title: 'Live demo', category: 'squad', shot: 'bt-c5', thumbnail: 'images/broll-live-demo.jpg', length: '1:06', credit: 'Taylor' }
  ],
  brollShotRules: [
    { shot: 'bt-c4', subject: ['personality'] },
    { shot: 'bt-c5', subject: ['behind the scenes'] },
    { shot: 'bt-c6', subject: ['behind the screen'], words: ['laptop', 'computer', 'zoom', 'virtual appointment', 'desk', 'home office', 'registry on screen'] },
    { shot: 'bt-c5', words: ['with shoppers', 'with customers', 'welcome hours'] },
    { shot: 'bt-c1', words: ['sign', 'signage', 'shopping cart', 'cart pov'] },
    { shot: 'bt-c3', words: ['product box', 'packaging'] },
    { shot: 'bt-c2', words: ['demo', 'fold', 'unfold', 'rotation', 'recline', 'removal', 'attachment', 'maneuvering', 'push', 'adjusting', 'putting on', 'install'] },
    { shot: 'bt-c3', words: ['closeup', 'close up', 'detail', 'label'] },
    { shot: 'bt-c1', words: ['display', 'shelf', 'aisle', 'walkthrough', 'wide shot', 'entrance', 'pan', 'boutique'] }
  ],
  // Video pitches (Dec 2026): the optional block on Add an idea and Edit idea. Kept informal on purpose.
  videoPitch: {
    heading: 'Add a video pitch',
    intro: 'Have an idea that’s easier to explain out loud? Record a quick video telling the Squad what you’re imagining. You can talk to the camera, demonstrate a transition or walk us through your creative concept. No editing necessary!',
    notice: 'Video pitches are intended for sharing with the Squad. Anyone who receives a forwarded video link may also be able to view and download the recording. Only upload content you’re comfortable sharing.',
    callIntro: 'Tell the Squad about this casting call in your own words! Explain the idea, show the footage you’re after, or invite people to join in. No editing necessary!',
    tip: 'Aim for 30 to 90 seconds. Keep customer details, private conversations and music or clips you don’t have permission to share out of it. Your written concept stays the main description, so everyone can follow without sound. For quick tips, see Where to look and Voice, inflection and pacing in the Starter guide.'
  },
  brollNotes: [
    { words: ['with shoppers', 'with customers', 'customers in frame'], note: 'Customers in frame. Confirm permission before sharing.' }, // phrases: "shopping cart" is not a customer
    { words: ['black friday', 'price tag', 'sale price', 'clearance'], note: 'Contains past promotional pricing. Verify before sharing.' }
  ],
  brollWanted: [
    { title: 'Slow walk down the baby aisle, wide', category: 'aisles', tip: 'Walk slowly; keep the phone steady.', still: 'images/broll-wanted-aisle.jpg', stillCaption: 'Baby aisle walkthrough · Kristin' },
    { title: 'One-hand stroller fold, close-up', category: 'strollers', tip: 'Frame the hands and the fold.', still: 'images/broll-wanted-fold.jpg', stillCaption: 'Stroller fold demo · Sarah' },
    { title: 'Car seat clicking into its base', category: 'car-seats', tip: 'Hold still; catch the click.', still: 'images/broll-wanted-car-seat.jpg', stillCaption: 'Infant seat and base, close-up · Constance' },
    { title: 'Scanning an item with the Target app', category: 'registry' },
    { title: 'Bassinet or crib, wide and still', category: 'nursery' },
    { title: 'Bottles and pumps on the shelf', category: 'feeding' },
    { title: 'Putting on a carrier in a mirror', category: 'babywearing' },
    { title: 'A specialist waving hello', category: 'squad' }
  ],

  // Example Reels for casting calls posted on the site (the Casting calls sheet has no example column): call id → a public link.
  // The card and the send flow show it as "Watch an example". Remove a line to take its link down.
  callExamples: {
    'call-mxanhvqauyl9': 'https://www.instagram.com/reel/DWJfbHcE6iN/?jplx=emc2a3FyZTliNHRn' // Meet the Squad: Graduation Edition (Taylor, Dec 10, 2026)
  },

  // Only links that aren't already in Disco's sidebar.
  // Extra Toolkit tiles (the built-in ones are Brand & voice, Starter guide, Before you share, Upload clips, B-roll library, My drafts).
  // Pages in this site only, so everything stays in the app. desc: one short line. icon: board, calendar, film, palette, spark, check, upload, draft.
  resources: [
    { label: 'Reels tracker', page: 'reels.html?view=board', desc: 'Every Reel, from casting to posted', icon: 'board' },
    { label: 'Content calendar', page: 'reels.html?view=calendar', desc: 'What’s posting and when', icon: 'calendar' }
  ]
};
