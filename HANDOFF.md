# Handoff: redesign the HSC Question Bank site

You are the next shift manager for the **HSC Question Bank** (repo `timliniscool/hsc`, live at https://timliniscool.github.io/hsc/, local folder `T:\RecallHSC\hsc`). Your job: **redesign the site** so it feels like a polished, professional product of its own, not a page lifted out of another app.

## What it is
- HSC Mathematics practice questions by course, topic and difficulty: Advanced (~1,830), Extension 1 (~1,915), Extension 2 (~2,315), H3 (212, standalone), Integration Bee (4,690 integrals, levels 1–6, standalone).
- Pick courses, topics and subtopics, and levels (each with counts), then generate N random questions (default 1). A balanced mix of shapes (mc, short, multi, long); multiple choice is a bit rarer in sets of 1–3.
- Each question shows: "Question n", the exact wording rendered with KaTeX, the source in subdued grey italics, then a course · topic · subtopic · level line. A small red "Out of syllabus" banner sits at the top when relevant. Out-of-syllabus questions come up at half the probability under "all", but always when their topic is chosen explicitly.
- Tick off (never shown again) and Flag (has its own tab). Here they're kept in localStorage (`hscqb.marks`), with no sync.
- "Try" opens a full-screen handwriting pad (`js/maths/pad.js`): the question is pinned on top and can be written on, the page below is unlimited, and ink is saved per question.
- Group by topic / by difficulty for long mixed lists. No sideways scrolling: wide maths scales or breaks to fit.
- Font: STIX Two Text (`fonts/stix`, OFL subset) for question text, with the long italic f. KaTeX 0.16.11 is vendored.

## How the code is laid out
- `index.html`: the new shell. It has its own header and hero, light and dark palettes as CSS variables, and a tiny shim that defines the globals the engine expects (`SET`, `saveSettings`, `toast`, `announce`), then lazy-loads the engine.
- `js/maths/maths.js` (UI), `js/maths/select.js` (picking and drawing), `js/maths/pad.js`, `css/maths.css`, `js/lazy.js`: copied from RecallHSC's Maths add-on (`T:\RecallHSC\main-wt\app`, branch `music-addon`, repo `timliniscool/recallhsc`). The engine still uses `#maths/...` hashes and `mx-` class names.
- `maths/`: `bank-*.json`, `banks.json`, `fig/` (SVG diagrams). They are **built in the RecallHSC repo**:
  - `tools/maths-bank.cjs` builds Adv, Ext 1 and Ext 2. Its sources are the .tex books, the trial CSVs, `tools/maths-extra/*.json`, `tools/maths-overrides.json`, `tools/maths-levels.json` and `tools/maths-split.json`.
  - `tools/maths-h3.cjs` and `tools/maths-ib.cjs` build H3 and the Integration Bee.
  - After rebuilding there, copy `app/maths/` over here.
- RecallHSC still has the Maths add-on and now links here from its sidebar ("HSC Question Bank ↗").

## What to do
1. Redesign the shell and the question UI: layout, typography, colour, picker, cards, empty states, mobile and iPad. It should be calm, elegant and professional. Keep KaTeX and STIX, and keep transform/opacity-only motion that respects reduced motion.
2. Consider dropping the leftover RecallHSC phrasing and the `#maths` prefix in favour of clean routes (`#flagged`, `#ib`, …).
3. Add a service worker for offline use (stale-while-revalidate for `maths/`), a favicon or app icon, and meta and social tags.
4. Test in a real browser at 375 px, 768 px and 1280 px, light and dark. Never say something works unless you tested it on the real flow.

## Rules from the user
- Token use must be **very low**: the weekly usage was nearly gone. Work lean, with few screenshots and no wide agent fan-outs.
- Pushing to `main` of either repo needs the user's yes in chat. The exception is Maths question-content fixes, which may be pushed after checks.
- No `Co-Authored-By` or "Generated with" lines in commits or PRs.
- Report failures honestly, with output. Use "the student" or "the writer", never gendered pronouns.
- Never commit secrets, the student's music samples or scanned PDFs.
- Open item: the user thinks the question levels are poor and wants a careful re-evaluation later. Grade from each question's full text, anchored to real HSC examples, and spot-check a sample with the user before pushing.
