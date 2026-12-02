# Handoff: make Thọ's body readable

Owner: Hoàng Công Thọ · Date: 2026-12-02 · Status: **brief, waiting for the size decision, then Codex**
Branch: `kinema0109/pixel-art-roguelike-portfolio` (PR #6). Do not push to `main` or merge.
Model: `gpt-6-astra`, effort `low`, per AGENTS.md.

Read first: `AGENTS.md`, `docs/DESIGN_CONTRACT.md`, `docs/handoffs/2026-12-02-ember-outfit.md`.
This brief replaces that one's body and shading instructions. Its identity and no-brand rules stay.

## What is wrong now (commit 77dcbf2)

Judge at 1x: `artifacts/character/body-before-figure-1x.png` and `body-before-portrait-1x.png`.

1. The chair back starts at y=90, so only about 18 rows of torso show. He reads as shoulders on a box.
2. The red/blue seam is not one line. At y 80-85 a red strip crosses onto the blue side.
3. Each side is nearly one flat colour. The collar and hood blend into one blue bar.
4. The left arm is one dark block beside the torso, with no shoulder, elbow or gap.
5. The typing arm joins the back with no edge, and the hand is a plain rectangle.
6. Nothing outlines him, so his dark pixels sink into the wall.
7. The portrait has four torso rows (y 20-23). Neck, hood, seam and tee do not fit.

## Sizes

If no change is approved, keep the current sizes (portrait 24x24, chair back at y=90).
Two proposals, shown in `artifacts/character/body-mock-*`. They are layout only; grey blocks are not art.

- **S1, chair back 10 units lower.** In `chair`, the rects at y=90 and y=92 move to y=100 and y=102, and
  the 26-tall back becomes 16 tall. The seat, column, base and castors do not move. Visible torso grows
  from 18 to 28 rows. The figure's size, place and hotspot (`SPEAKER_BOX`) do not change.
- **S2, portrait 24x32, shown at 72x96 px.** Eight more rows below the face on the same 3 px grid. The
  dialogue box stays 178 px tall at 1440x900. The face and `THO_MOUTH` keep their coordinates.

Both need approval. Do either one only if the start message says so.

## Draw

Arrays: `developerBody`, `developerArm`, `handA`, `handB` in `src/art/ApartmentScene.tsx`, and `THO` in
`src/art/Portrait.tsx`. Keep those names: the hover rim, breathing, glow and charge all use them.

- **Silhouette**: head, neck, sloped shoulders, upper arm, elbow, forearm and hand can each be told
  apart even when filled solid black. Leave a one-unit dark gap between the torso and each arm.
- **Outline**: one unit of `C.ink` around the outside, inside the current footprint. Lines inside the
  body use the shade colour of their own area.
- **Three tones per area**, lamp from above and slightly left:

| area | lit | base | shade |
| --- | --- | --- | --- |
| red side | `#ff8a6b` | `#e8573f` | `#8f3344` |
| blue side | `#62b8e0` | `#3a8fc4` | `#2a5880` |
| tee (portrait) | `C.cream` | `C.creamDim` | `#9a8c70` |
| skin in the room | `#dfac8e` | `C.skin` | `C.skinShade` |

- **Seam**: one straight vertical line down the back, one unit wide. Red never crosses it.
- **Hood**: folded behind the neck, with a lit edge on top and a shade line below.
- **Arms**: the left arm is red and bends behind the chair. The right arm is blue and reaches the
  keyboard. Cuffs are one unit of shade. The gold rim is one unit, on the lit shoulder only.
- **Hands**: a thumb step and knuckle pixels, inside the current 6x4 boxes of `handA` and `handB`.
- **Portrait torso**: neck, hood, open hoodie edges and cream tee are separate shapes. The two round
  button dots sit on the tee, one red and one blue, with cream around each.
- **Legs**: not drawn. The contract rejected them on 2026-09-16, and the chair hides them. Add legs
  only if the start message says the owner asked for them.
- **Keep**: face, hair, glasses, pose, no brand, no lettering, no career signals. Locked items and the
  rest of the room stay untouched.

## Reference principles (no copying)

| visualRefId | source | what makes a small body readable |
| --- | --- | --- |
| vr-sephiria-field-05 | Steam 2436940, sp-5 | Full dark outline. Pale body on a mid-tone floor. Body and weapon are separate shapes. |
| vr-sephiria-cave-02 | Steam 2436940, sp-2 | A light outline marks the active figure on a dark floor. |
| vr-dungreed-cave-05 | Steam 753420, dg-5 | Dark outline on every figure. Each garment is one hue in a few flat tones. |

Use the outline, separate masses and flat tones. Do not take any character, costume or proportion.

## Acceptance

1. At 1x a viewer can point to the head, neck, hood, both shoulders, typing arm, elbow, hand and the
   straight seam. In the portrait: neck, hoodie, tee and two dots.
2. Filled with one solid colour, the arrays still read as a seated man reaching to the right.
3. The face in `THO` (y 0-17) is unchanged.
4. Flat blocks only: no dithering and no single-pixel noise.

## Checks and delivery

Run `npm test` and `npm run build`. With the dev server on 5181, run `verify-portrait`,
`verify-interactions`, `verify-hover`, `verify-energy`, `verify-pylon` and `verify-reference-refresh`.
Then run `verify-room`, which needs port 5179. With S2, update the 24x24 check in
`verify-portrait.mjs` to 24x32. Add a dated note to `docs/DESIGN_CONTRACT.md`. Make one commit, push it
to the branch and report the SHA.
