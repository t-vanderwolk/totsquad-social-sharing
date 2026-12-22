# Working in this repository

Read "How we build" in README.md first: it applies to every change across the Creators Club. The guiding principle is
mandatory for all current and future work: **Improve functionality while maintaining simplicity. Reuse before
rebuilding.** Simplify and consolidate before adding; never trade usability or security for simplicity; preserve what
works (test it for regressions); document decisions and safeguards; get Taylor's approval before significant
architectural changes or a wider scope. Verify before deploying.

Standing rules:
- Never push or deploy without Taylor's approval. Keep unrelated changes in separate commits.
- Never silently discard approved content, and never silently bypass a deployment safeguard (the pre-push check
  included: no --no-verify).
- Run `node scripts/validate-content.cjs`, `node tests/content.test.cjs` and `node tests/apps-script.test.cjs` before
  every commit. Never remove, weaken or skip a test to make a change pass.
- Content goes in `content.js`; `script.js` renders it. Don't add systems, endpoints, sheet columns, admin tools,
  dependencies or navigation when existing ones can do the job.
- No Drive, Sheets or Apps Script changes, and no hosting or credential changes, without approval. Test accounts only;
  never reveal or change real passwords, keys or tokens.
- Photo Bucket: only coordinators approve photos, one at a time. Don't change photo metadata, approvals or folder IDs.
  Never publish personal or third-party images to this public repository.
- Everything here is public: no Drive IDs, private Huddle conversations, full names for signed-out visitors, or
  acquisition terms.
- Video pitches are shared through unlisted Drive links: never describe them as private or restricted to members, and
  never offer them on private projects (README, Video pitches).
- Educational guides: credit a contributor by first name only unless they agree to more, and only with their permission.
  Keep platform facts, dated features and personal experiments apart: posting times, audio, resharing and engagement
  tactics are experiments, never rules, and make no claims about how a platform ranks posts. Verify tools and accounts
  before publishing (README, Starter guide).
