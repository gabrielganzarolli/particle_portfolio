# Uniclass case: loose components in a moving mosaic

## Intent

The Itaú acquisition landing pages case (`work/uniclass-card-first-acquisition.html`)
shows its work only as screen recordings in phone frames. They are flat and soft,
because the source recordings are 554–742px wide. Gabriel wants the case to feel more
cinematic: more motion, sharper, more visually intriguing. The case should open with
more impact for whoever is judging the portfolio.

The references are Work & Co's Hippo case and Gautier Maillard's SCHEV case. Both
compose the work as a design system:
- tiles of colour in a bento mosaic;
- loose components (options, cards, buttons, icons) shown large and on their own;
- a phone in perspective instead of flat and frontal.

## Goals

- A new mosaic section: real components of the Uniclass landing page, rebuilt in
  HTML/CSS so they are sharp at any size, set on tiles in the brand's dark blue.
- Real motion. Tiles enter on scroll, the card turns in 3D, and one component plays
  its own interaction (the savings accordion opens and closes).
- The card as the centrepiece: the Uniclass Black card turning slowly inside a cloud
  of blue particles, in the spirit of the portfolio's own particle field.

## Non-goals

- No new copy for the case's text. The takeaways stay as they are.
- No other case changes.
- The Personnalité studies video (closing) stays.

## Anti-goals (a failure even if it works)

- Components that differ from the real screens: invented text, numbers, icons or
  states. Every word and figure comes from the recordings.
- AI-generated images or video of the UI.
- Third-party images (the blog photo with the Alta Renda watermark), stock photos from
  the landing page, or partner logos (Google Gemini, Uber, Itaú Live) used as
  decoration.
- Content in the side margins. The mosaic stays on the figures' columns (`2 / -2`).
- A heavy page. The particle card must not slow the case down or drain a phone.

## Approaches

- **A. Rebuild the components in code (chosen by Gabriel).** HTML/CSS components that
  match the real screens, plus a 3D card with particles. Sharp at any size, real
  motion, light. Fidelity has to be checked side by side with the recordings.
- **B. Export the pieces from the project's Figma.** Exact, but needs access to the
  file. Motion is limited to parallax and video, and the card still needs an image
  without a watermark.
- **Dropped: upscaling the current recordings.** Still soft, so it defeats the goal.

## Design

### Where it goes

The mosaic replaces the benefits-and-decline video (`06-benefits-and-decline.mp4`,
placement `after-takeaway-01`). That takeaway is "One system, from design to
development", so the mosaic sits right after the text that names the system. The
pieces of that video (savings panel, benefits, Signature card with its limit) all
appear in the mosaic as components. *My call; Gabriel can ask to keep the video as
well.*

The cover video at the top stays.

### Tiles (desktop, 12-column grid inside `2 / -2`)

```
┌──────────────────────────┬─────────────┐
│ 1 Card in particles      │ 2 Headline  │
│   (wide, tall)           │   + CPF +   │
│                          │   button    │
├─────────────┬────────────┴─────────────┤
│ 3 Benefit   │ 4 Savings panel          │
│   rows      │   (accordion loops)      │
├─────────────┴──────────────┬───────────┤
│ 5 Signature card + limit   │ 6 Phone   │
│   on Uniclass blue         │  tilted   │
└────────────────────────────┴───────────┘
```

1. **Card.** The Uniclass Black card: black body, rounded corners, a thin blue edge
   glow, the blue "itaú" square, the chip, and "Uniclass" in blue. It turns slowly,
   following the scroll and leaning toward the pointer on desktop, inside a cloud of
   blue particles. Built as a CSS 3D object, so the text and edges stay crisp, over a
   small canvas of particles. *My call over three.js: the case pages do not load
   three.js, and this avoids adding it.*
2. **Headline and form.** "Tenha até 2,5 pontos por dólar gasto e 4 acessos à Sala
   VIP", the white card with the "Digite seu CPF" field, and the blue button "Pedir
   cartão Uniclass Black". The field types a masked CPF once when the tile enters.
3. **Benefit rows.** The dark stacked rows with their icons: "Cartão sem
   mensalidade", "Até 2,5 pontos por dólar", "Acesso a salas VIP", "Virar fatura".
   Text and icons only, no photos.
4. **Savings panel.** "Economia real. Uma conta completa." above the glass panel:
   - "Você economiza até R$ 370,00 / mês";
   - rows: Cashback R$ 200,00, Minhas Vantagens R$ 90,00, Mensalidade grátis do
     cartão R$ 80,00.

   "Minhas Vantagens" opens and closes on a slow loop, as in the recording, showing
   its description text verbatim.
5. **Signature.** The Uniclass blue background, "O Uniclass Signature tem benefícios
   ideais para você", the blue Visa Signature card lying in perspective, and the pill
   "Limite de até R$ 9.000,00". This is the decline story's offer.
6. **Phone.** The live landing page recording (`00-landing-page.mov`, already in the
   project's sources) in a phone tilted in perspective, shown no larger than the
   recording's own width so it stays sharp.

### Look

- Tiles use the dark navy and blue glow of the landing page, sampled from the
  recordings, with the same corner radius on every tile. Tile 5 is the one bright
  tile.
- Captions stay the case's own (small, grey, under the mosaic). Nothing goes inside
  the side margins.
- Type inside the components: Itaú's own typeface if Gabriel can provide it.
  Otherwise the closest open font, compared side by side with the recordings before
  it is accepted.

### Motion

- Tiles rise and fade in with a short stagger when the mosaic enters the viewport,
  using the case's existing reveal.
- The card's rotation follows the scroll position. Particles drift and react to the
  pointer on desktop.
- The CPF typing and the accordion loop play only while their tile is on screen.
- `prefers-reduced-motion`: everything is shown still, in its final state; the card
  rests at a slight angle.
- Animations pause off screen. The particle canvas stops when it is not visible.

### Phones and tablets

- Below 1000px the mosaic becomes 2 columns.
- At 720px and below it becomes one column. The card tile comes first, at a square
  ratio.
- The particle count is lower on phones.

### Accessibility

Each component is real text, so it can be read. The mosaic as a whole has a short
description for screen readers. The animated parts are decorative (`aria-hidden`
where they repeat).

## Builder's notes

- The case is built by `scripts/build-cases.mjs` from `src/case/cases.js` and
  `renderHtml.js`. The mosaic is a new media kind, placed with
  `placement: 'after-takeaway-01'`.
- Behaviour goes in a new module under `src/case/`, loaded from `main.js`, idle until
  the mosaic is near the viewport.
- Icons are redrawn as SVG to match the recordings.
- Before calling it done, check at 1440, 2000 and 390px wide. Make side-by-side
  crops of each component against its recording frame, and check that the frame rate
  holds on the card while scrolling.

## Open, for Gabriel

- Itaú's typeface files, if he has them, for exact type.
- Whether the benefits-and-decline video should stay alongside the mosaic.
