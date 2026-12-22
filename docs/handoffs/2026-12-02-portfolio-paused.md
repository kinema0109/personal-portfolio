# Handoff: portfolio work paused

Date: 2026-12-02 · PR #6, branch `kinema0109/pixel-art-roguelike-portfolio` · **Not merged**

The owner paused this work because the portfolio is low priority now. The PR is at a safe point.

## Done

- The Ember skin is the default. `?skin=classic` shows the old look.
- The site URLs use https://www.kinema.sbs.
- Character design E1 is in (`be961ac`): new figure, legs, lower chair and 24x32 portrait.
- The portrait frame is 76x100 px, so the art shows at 72x96 px on a 1440x900 screen.
- The dialogue box was measured at 9 screen sizes, from 360x640 to 1920x1080, on the home, project and
  archive pages. Nothing overflows. The portrait is hidden on phones, as before.
- `verify-portrait.mjs` checks 24x32, the 72x96 art size and that the portrait stays in the box.
- `docs/DESIGN_CONTRACT.md` records the E1 approval. The old outfit and body briefs are removed.

## Checks

Passed after the E1 integration: `npm test` (31), the build, and these verify scripts: portrait,
interactions, hover, energy, pylon, recruiter-path, quick-view.

**Not run since E1**: room (needs port 5179), reference-refresh, daylight, case-studies, album,
project-screens, fan, fumo, slime, sunflower, sunshroom, zombie.

## How the figure looks at real size

- Desktop 1440x900: he reads as sitting, not kneeling. The face, arms and overshirt are clear.
- Phone 390 px: the dark grey legs and knee blend into the chair and the PC tower.
- He sits near the right edge of the seat, close to the PC tower.

## Left

1. Possible changes from the owner's feedback: the legs are slightly small, and the head is slightly
   round. Lighter trousers would also help on the phone. Ask the owner before starting Codex.
2. Run the verify scripts listed above as not run.
3. At 1920x1080 the site scales up, so the portrait art is 97.3x129.3 px. That is not a whole number
   of pixels per unit. Decide whether it matters.
4. Update the review page. It still shows the red and blue hoodie and the body mockup:
   https://claude.ai/artifact/779TfHwxv8A5ofYcAgWGy2
5. The owner merges PR #6.

## How to resume

1. Check out the branch, then run `npm install` and `npm install --no-save playwright`.
2. Run `npx vite --port 5181 --strictPort --host 127.0.0.1`.
3. Take pictures with `node scripts/capture-character.mjs http://127.0.0.1:5181 artifacts/character after`
   and `CAPTURE_PROJECT=cbpo node scripts/capture-skins.mjs http://127.0.0.1:5181 artifacts/skin-review/shots`.
4. `artifacts/` is ignored by git. It holds the local captures, the review page source and the E1
   concepts. Do not delete it. The review page must be published with its URL above to keep the link.
