import { PUBLISHED_CASES } from './cases.js';

/**
 * Case markup as a string, with no DOM involved.
 *
 * This runs in Node at build time (scripts/build-cases.mjs) so the text ships
 * inside the HTML the server sends. It used to run in the browser and build the
 * page with createElement, which meant a shared link previewed empty, search
 * engines saw nothing, and a failed bundle left a blank page.
 *
 * The markup here must stay identical to what the DOM version produced — the
 * stylesheet is unchanged, so any difference in tags or class names would show
 * up as a visual change.
 */

import { UI } from './ui.js';

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// The label set for the page currently being rendered. Held at module scope
// rather than threaded through a dozen functions: the build renders one page
// at a time, start to finish, so there is never a second locale in flight.
// renderCaseHtml sets it on entry.
let ui = UI.en;

// Set per page by renderCaseHtml. A case under NDA gets every figure marked,
// and the stylesheet blurs them.
//
// Worth being exact about what this is: a CSS filter over the element. The
// file behind it is served untouched and can still be fetched from its URL.
// It states an intention to a reader; it does not withhold anything from
// someone who looks. Redacting for real means re-encoding the source.
let confidential = false;

// Every case, in the language being rendered — what the "More work" list is
// built from. It defaults to the English data the module imports; the build
// hands over the translated set when it renders a Portuguese page. Without
// this the Portuguese page lists its sibling cases under English titles.
let allCases = PUBLISHED_CASES;

/** Figure classes, plus the confidentiality marker when the case carries one. */
const fig = (base) => (confidential ? `${base} is-confidential` : base);

/**
 * Wraps one media element in the opaque cover that hides it.
 *
 * A pseudo-element cannot be attached to <img> or <video>, so the cover needs
 * something of its own to sit in. The wrapper only appears on a confidential
 * case: every other page renders exactly the markup it did before, so this
 * cannot disturb a layout it is not needed in.
 */
const frost = (el) => (confidential ? `<span class="frost">${el}</span>` : el);

/** Label in the left gutter, content in the right column. */
const row = (label, body, className = '') =>
  `<section class="row${className ? ' ' + className : ''}">` +
  `<h2 class="row-label">${esc(label)}</h2>` +
  `<div class="row-body">${body}</div>` +
  `</section>`;

/**
 * One image at a given placement, or '' if that file has not been added yet.
 *
 * Per the brief: no frame, no shadow, no device mockup, no typographic overlay.
 */
function image(c, placement, resolve, { hero = false } = {}) {
  const spec = (c.images ?? []).find((i) => i.placement === placement);
  if (!spec) return '';
  if (spec.phones && !hero) return phones(c, spec, resolve);

  const url = resolve(c.slug, spec.src);
  if (!url) return ''; // not supplied yet — section simply omits it

  // The cover is above the fold on every case page; everything below is not.
  const eager = placement === 'after-cover';
  const width = spec.width && spec.width !== 'full' ? ` data-width="${esc(spec.width)}"` : '';
  const cls = fig(hero ? 'case-figure hero-media' : 'case-figure reveal');

  return (
    `<figure class="${cls}"${width}>` +
    frost(
      `<img src="${esc(url)}" data-media="${esc(spec.src)}" alt="${esc(spec.alt ?? '')}" ` +
        `loading="${eager ? 'eager' : 'lazy'}" decoding="async">`
    ) +
    (spec.caption ? `<figcaption>${esc(spec.caption)}</figcaption>` : '') +
    `</figure>`
  );
}

/**
 * A figure's phones, each its own picture (or clip) on the page's background,
 * cut out of the composed figure by scripts/extract-phones.py. Side by side as
 * they are; on a wide screen motion.js holds them beside the text and shows
 * them one at a time, and on a narrow one they scroll sideways.
 */
function phones(c, spec, resolve) {
  const items = spec.phones
    .map((p) => ({ p, url: resolve(c.slug, p.src ?? p.video) }))
    .filter((i) => i.url);
  if (!items.length) return '';
  const [sw, sh] = spec.size ?? [];

  const el = ({ p, url }) => {
    if (p.video) {
      return videoEl({
        src: url,
        poster: p.poster ? resolve(c.slug, p.poster) : null,
        alt: p.alt,
        width: p.w,
        height: p.h,
        media: p.video,
      })
        .replace('class="case-video"', 'class="case-video phone phone-video"')
        // Never drawn taller than the recording itself, which would blur it.
        .replace(' style="', ` style="max-height:${p.h}px;`);
    }
    const w = p.w ?? sw;
    const h = p.h ?? sh;
    return (
      `<img class="phone" src="${esc(url)}" data-media="${esc(p.src)}" alt="${esc(p.alt ?? '')}"` +
      (w && h ? ` width="${w}" height="${h}" style="max-height:${h}px"` : '') +
      ` loading="lazy" decoding="async">`
    );
  };

  return (
    `<figure class="${fig('case-figure phones-figure reveal')}" data-count="${items.length}">` +
    `<div class="phones">${items.map(el).join('')}</div>` +
    (spec.caption ? `<figcaption>${esc(spec.caption)}</figcaption>` : '') +
    `</figure>`
  );
}

/**
 * A looping walkthrough as an animated GIF.
 *
 * A GIF cannot be paused, so the only way to respect someone who has asked
 * their system for less motion is to serve a still instead. `<picture>` does
 * that natively, with no script: the media query is evaluated by the browser
 * before anything is fetched, so a reduced-motion visitor never downloads the
 * animation at all.
 */
function gif(c, placement, resolve) {
  const g = c.gif;
  if (!g || (g.placement ?? 'after-overview') !== placement) return '';

  const src = resolve(c.slug, g.src);
  if (!src) return '';
  const still = g.still ? resolve(c.slug, g.still) : null;

  // Explicit dimensions so the figure holds its space before the file lands.
  const dims = g.width && g.height ? ` width="${esc(g.width)}" height="${esc(g.height)}"` : '';
  const img =
    `<img src="${esc(src)}" alt="${esc(g.alt ?? '')}"${dims} loading="lazy" decoding="async">`;

  return (
    `<figure class="${fig('case-figure reveal')}">` +
    (still
      ? `<picture>` +
        `<source srcset="${esc(still)}" media="(prefers-reduced-motion: reduce)">` +
        img +
        `</picture>`
      : img) +
    (g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : '') +
    `</figure>`
  );
}

/**
 * The <video> element for a looping walkthrough, without the surrounding figure.
 *
 * These carry no visible control, by request. That is a real cost and worth
 * knowing about: an autoplaying loop with no pause is the accessibility barrier
 * the brief originally called out, and it is why video.js still refuses to
 * start anything when the visitor has asked for reduced motion, and stops a
 * clip the moment it scrolls out of view. Restoring a control means adding
 * `controls` here and bringing back the button in video.js.
 *
 * `preload="none"` because a case page can carry several of these; fetching
 * them all on load would cost tens of megabytes for clips most visitors never
 * scroll to. The poster is what holds the space and shows the first frame, so
 * nothing looks unloaded while waiting.
 */
function videoEl({ src, poster, alt, width, height, contentWidth, media, hold, scrub }) {
  // The box has to be right before anything loads, and `preload="none"` means
  // nothing loads until the clip is scrolled to. The width/height attributes
  // alone are not enough: the stylesheet gives these a definite width and lets
  // the height follow, and a width attribute does not drive that — so the ratio
  // is stated as `aspect-ratio` too. Without it the element sits at the default
  // 300x150 (or collapses to nothing inside a shrink-to-fit wrapper) and the
  // page jumps when the poster finally decodes.
  const dims = width && height ? ` width="${esc(width)}" height="${esc(height)}"` : '';

  // `--content-w` is the share of the frame the interface occupies. Several of
  // these were captured with the phone centred in a wider dark surround, and
  // the amount varies per clip, so without this the same phone comes out at a
  // different size in each — which ruins a side-by-side meant to differ only
  // in the design. The stylesheet scales by its reciprocal.
  const styles = [
    width && height ? `aspect-ratio:${esc(width)}/${esc(height)}` : '',
    // The same ratio as a number, for a width capped by the screen's height.
    width && height ? `--ar:${(width / height).toFixed(4)}` : '',
    // Never drawn wider than the recording itself, which would blur it.
    width ? `max-width:${esc(width)}px` : '',
    contentWidth && contentWidth < 1 ? `--content-w:${esc(contentWidth)}` : '',
  ].filter(Boolean);
  const ratio = styles.length ? ` style="${styles.join(';')}"` : '';

  return frost(
    `<video class="case-video" src="${esc(src)}"` +
    (media ? ` data-media="${esc(media)}"` : '') +
    // A clip with a hold rests on its last frame that many seconds before it
    // starts again; video.js does the waiting, so it ships without `loop`.
    (hold ? ` data-hold="${esc(hold)}"` : '') +
    // The encode motion.js swaps in to follow the scroll. Named here, rather
    // than derived from src at run time, so the build carries it and gives it
    // its hashed name (vite.config.js lists the attribute).
    (scrub ? ` data-scrub-src="${esc(scrub)}"` : '') +
    (poster ? ` poster="${esc(poster)}"` : '') +
    dims +
    ratio +
    ` autoplay${hold ? '' : ' loop'} muted playsinline preload="none" ` +
    `aria-label="${esc(alt ?? '')}"></video>`
  );
}

/**
 * The looping walkthroughs at a given placement.
 *
 * More than one at the same placement is not a list of clips, it is one piece
 * of evidence with two parts — the page the benefit is stated on and the panel
 * that totals it, or the declined and approved ends of the same fork. So they
 * share a single figure and sit side by side, rather than stacking into two
 * screens of scrolling that read as unrelated.
 */
function video(c, placement, resolve) {
  const items = (c.videos ?? [])
    .filter((v) => v.placement === placement)
    .map((spec) => ({ spec, src: resolve(c.slug, spec.src) }))
    .filter((i) => i.src); // not supplied yet — the page simply omits it

  if (!items.length) return '';
  if (items.length === 1 && items[0].spec.phones && placement !== 'after-cover') {
    return phones(c, items[0].spec, resolve);
  }

  const hero = placement === 'after-cover';
  const cls = fig(hero ? 'case-figure video-figure hero-media' : 'case-figure video-figure reveal');

  const el = ({ spec, src }) =>
    videoEl({
      src,
      poster: spec.poster ? resolve(c.slug, spec.poster) : null,
      alt: spec.alt,
      width: spec.w,
      height: spec.h,
      contentWidth: spec.contentWidth,
      media: spec.src,
      hold: spec.hold,
      scrub: resolve(c.slug, spec.src.replace(/\.mp4$/, '-scrub.mp4')),
    });

  const caption = (text) => (text ? `<figcaption>${esc(text)}</figcaption>` : '');

  if (items.length === 1) {
    const { spec } = items[0];
    const width = spec.width && spec.width !== 'full' ? ` data-width="${esc(spec.width)}"` : '';
    return `<figure class="${cls}"${width}>` + el(items[0]) + caption(spec.caption) + `</figure>`;
  }

  // No data-width on the pair: the columns already hold each clip well inside
  // the width a lone phone capture is given.
  return (
    `<figure class="${cls}">` +
    `<div class="video-row">${items.map(el).join('')}</div>` +
    caption(items.map((i) => i.spec.caption).filter(Boolean).join(' ')) +
    `</figure>`
  );
}

/**
 * Two versions of the same screen, side by side with a label above each.
 *
 * Not the draggable divider used for the before/after stills: dragging a split
 * between two clips that are both moving gives you two half-legible videos and
 * no comparison. Two whole frames, each labelled, is the readable form.
 */
function compareVideo(c, placement, resolve) {
  const spec = (c.compareVideos ?? []).find((v) => v.placement === placement);
  if (!spec) return '';

  const a = resolve(c.slug, spec.a);
  const b = resolve(c.slug, spec.b);
  if (!a || !b) return '';

  const side = (src, posterSrc, label, alt, w, h, contentWidth, media) =>
    `<div class="cv-side">` +
    `<p class="cv-label">${esc(label)}</p>` +
    videoEl({
      src,
      poster: posterSrc ? resolve(c.slug, posterSrc) : null,
      alt,
      width: w,
      height: h,
      contentWidth,
      media,
    }) +
    `</div>`;

  const alt = spec.alt ?? '';
  const la = spec.aLabel ?? 'A';
  const lb = spec.bLabel ?? 'B';

  return (
    `<figure class="${fig('case-figure compare-video reveal')}">` +
    `<div class="cv-pair">` +
    side(a, spec.aPoster, la, `${alt} — ${la.toLowerCase()}`.trim(), spec.aW, spec.aH, spec.aContentWidth, spec.a) +
    side(b, spec.bPoster, lb, `${alt} — ${lb.toLowerCase()}`.trim(), spec.bW, spec.bH, spec.bContentWidth, spec.b) +
    `</div>` +
    (spec.caption ? `<figcaption>${esc(spec.caption)}</figcaption>` : '') +
    `</figure>`
  );
}

/** Whatever media sits at this placement — at most one kind is ever present. */
const media = (c, placement, resolve) =>
  image(c, placement, resolve) +
  gif(c, placement, resolve) +
  video(c, placement, resolve) +
  compareVideo(c, placement, resolve);

function hero(c, resolve) {
  // A case leads with a still or with a looping clip, never both.
  const cover = image(c, 'after-cover', resolve, { hero: true }) || video(c, 'after-cover', resolve);

  const meta = [
    [ui.client, c.client],
    [ui.year, c.year],
    [ui.discipline, c.discipline],
    [ui.role, c.role],
    [ui.award, c.award, ' is-wide'],
  ]
    // Each pair is wrapped so it stays together as one grid cell. Loose dt/dd
    // children flow independently and split across rows once the column
    // narrows, putting a value under someone else's label.
    .filter(([, v]) => v)
    // is-wide: two cells, so a longer value (the award) keeps to one line.
    .map(([k, v, wide = '']) => `<div class="meta-pair${wide}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join('');

  return (
    `<header class="case-hero${cover ? (c.heroSide ? ' is-side' : '') : ' is-textonly'}">` +
    // No tag pill: the first column stays empty so the words line up with the
    // body's column below.
    `<h1 class="case-title">${esc(c.title)}</h1>` +
    `<p class="case-headline">${esc(c.headline)}</p>` +
    `<dl class="case-meta">${meta}</dl>` +
    cover +
    `</header>`
  );
}

/**
 * Before/after comparison. Only the markup lives here; the drag and keyboard
 * behaviour is attached in the browser by compare.js.
 */
function compare(c, resolve, placement) {
  const spec = c.compare;
  if (!spec || (spec.placement ?? 'after-hero') !== placement) return '';

  const before = resolve(c.slug, spec.before);
  const after = resolve(c.slug, spec.after);
  if (!before || !after) return '';

  const lb = spec.labelBefore ?? 'Before';
  const la = spec.labelAfter ?? 'After';
  const alt = spec.alt ?? '';

  return (
    `<figure class="compare reveal">` +
    `<div class="compare-frame" style="--pos:50%">` +
    `<img class="compare-img" src="${esc(before)}" ` +
    `alt="${esc(`${alt} — ${lb.toLowerCase()}`.trim())}" decoding="async">` +
    `<div class="compare-after">` +
    `<img class="compare-img" src="${esc(after)}" ` +
    `alt="${esc(`${alt} — ${la.toLowerCase()}`.trim())}" decoding="async">` +
    `</div>` +
    `<span class="compare-tag is-before">${esc(lb)}</span>` +
    `<span class="compare-tag is-after">${esc(la)}</span>` +
    // Rendered with its resting value so the control is complete and operable
    // before any script runs.
    `<button type="button" class="compare-handle" role="slider" ` +
    `aria-label="${esc(ui.compare(lb.toLowerCase(), la.toLowerCase()))}" ` +
    `aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" ` +
    `aria-valuetext="${esc(ui.compareValue(lb.toLowerCase(), la.toLowerCase()))}" ` +
    `aria-orientation="horizontal"></button>` +
    `</div>` +
    (spec.caption ? `<figcaption>${esc(spec.caption)}</figcaption>` : '') +
    `</figure>`
  );
}

/**
 * A live, embedded prototype (a Figma prototype embed URL). The iframe loads
 * lazily, so the page does not pay for it until a reader scrolls near it, and
 * the link under it opens the same prototype full screen in a new tab.
 *
 * The embed only works for viewers who can open the file: the Figma file has
 * to be shared as "anyone with the link" for visitors to see anything.
 */
function prototype(c) {
  const p = c.prototype;
  if (!p?.embed) return '';
  // A full-width panel like the other figures, not a row: in the narrow row
  // column a portrait phone sat squeezed against one side.
  return (
    `<figure class="case-figure proto reveal">` +
    `<div class="proto-stage">` +
    `<figcaption class="proto-text">` +
    `<span class="proto-label">${esc(ui.prototype)}</span>` +
    (p.caption ? `<span class="proto-caption">${esc(p.caption)}</span>` : '') +
    (p.href
      ? `<a class="proto-open" href="${esc(p.href)}" target="_blank" rel="noopener">${esc(p.open ?? 'Open full screen')}</a>`
      : '') +
    `</figcaption>` +
    `<div class="proto-frame">` +
    `<iframe src="${esc(p.embed)}" title="${esc(p.title ?? c.title)}" ` +
    `loading="lazy" allowfullscreen></iframe>` +
    `</div>` +
    `</div>` +
    `</figure>`
  );
}

const listRow = (label, items) =>
  items?.length
    ? row(label, `<ul class="did-list">${items.map((i) => `<li class="reveal">${esc(i)}</li>`).join('')}</ul>`)
    : '';

function outcomes(c) {
  // No figures, no section — an "Outcomes" label over empty space reads as a
  // page that failed to load rather than as a deliberate omission.
  if (!c.outcomes?.length) return '';

  const cells = c.outcomes
    .map(
      (o) =>
        `<div class="outcome reveal">` +
        `<p class="outcome-figure">` +
        (o.prefix ? `<span class="outcome-prefix">${esc(o.prefix)}</span>` : '') +
        `<span class="outcome-value">${esc(o.value)}</span>` +
        (o.unit ? `<span class="outcome-unit">${esc(o.unit)}</span>` : '') +
        `</p>` +
        `<p class="outcome-caption">${esc(o.caption)}</p>` +
        `</div>`
    )
    .join('');

  return row(ui.outcomes, `<div class="outcomes">${cells}</div>`);
}

const prose = (paras) =>
  `<div class="prose">${(paras ?? []).map((p) => `<p class="reveal">${esc(p)}</p>`).join('')}</div>`;

function takeaways(c, resolve) {
  const list = c.takeaways ?? [];
  if (!list.length) return '';

  // No index of the chapters up front: it only repeated their titles.
  let out = '';

  for (const t of list) {
    const sections = (t.sections ?? [])
      .map((s) => {
        // Sections may omit the gutter sub-title; an empty h3 would still
        // occupy the column and misalign the prose beside it.
        const sub = s.title ? `<h3 class="chapter-sub reveal">${esc(s.title)}</h3>` : '';

        // Supporting figures, deliberately smaller than the Outcomes numerals:
        // these are evidence for the point just made, not headline results.
        const stats = s.stats?.length
          ? `<dl class="stat-list reveal">` +
            s.stats
              .map(
                (st) =>
                  `<div class="stat">` +
                  `<dt class="stat-value">${esc(st.value)}</dt>` +
                  `<dd class="stat-label">${esc(st.label)}</dd>` +
                  `</div>`
              )
              .join('') +
            `</dl>`
          : '';

        const quote = s.quote
          ? `<figure class="inline-quote reveal">` +
            `<blockquote>${esc(`“${s.quote.text}”`)}</blockquote>` +
            `<figcaption>${esc(s.quote.name)}</figcaption>` +
            `</figure>`
          : '';

        return `<div class="chapter-section">${sub}${prose(s.body)}${stats}${quote}</div>`;
      })
      .join('');

    out +=
      `<section class="chapter">` +
      `<div class="chapter-head reveal">` +
      `<h2 class="chapter-title">${esc(t.title)}</h2>` +
      `</div>` +
      sections +
      `</section>`;

    // Each chapter is followed by its own image, so the imagery reads as
    // evidence for the point just made rather than as a gallery at the end.
    out += media(c, `after-takeaway-${t.index}`, resolve);
  }

  return out;
}

/** The images that followed each note, without the notes themselves. */
function notesMedia(c, resolve) {
  return (c.notes ?? []).map((_, i) => media(c, `after-notes-${i + 1}`, resolve)).join('');
}

/**
 * A set of images presented as one block. The tall piece leads and the wider
 * ones stack beside it, so three different aspect ratios read as a single
 * composition instead of three unrelated bands. No caption and no label — the
 * images speak for themselves; alt text carries them for anyone who cannot.
 */
function group(c, resolve) {
  const g = c.group;
  if (!g) return '';

  const lead = resolve(c.slug, g.lead);
  if (!lead) return '';

  const shot = (src, alt) =>
    `<img src="${esc(src)}" alt="${esc(alt ?? '')}" loading="lazy" decoding="async">`;

  const rest = (g.rest ?? [])
    .map((r) => {
      const u = resolve(c.slug, r.src);
      return u ? shot(u, r.alt) : '';
    })
    .join('');

  // Two images of very different proportions do not split into columns well —
  // equalising their heights would leave one of them tiny. Below three, stack.
  const count = 1 + (g.rest?.length ?? 0);

  return (
    `<figure class="${fig('case-figure gallery-figure reveal')}">` +
    `<div class="gallery" data-count="${count}">` +
    `<div class="gallery-lead">${shot(lead, g.leadAlt)}</div>` +
    (rest ? `<div class="gallery-stack">${rest}</div>` : '') +
    `</div>` +
    `</figure>`
  );
}

function more(current) {
  // In list order, by number, whatever order the cases sit in cases.js.
  const items = [...allCases].sort((a, b) => a.index.localeCompare(b.index))
    .filter((c) => c.slug !== current.slug)
    .map(
      (c) =>
        `<li class="more-item reveal">` +
        `<a href="./${esc(c.slug)}.html">` +
        `<span class="more-title">${esc(c.title)}</span>` +
        `<span class="more-meta">${esc(c.discipline)}</span>` +
        `</a></li>`
    )
    .join('');

  return row(ui.moreWork, `<ol class="more-list">${items}</ol>`, 'row-more');
}

/**
 * The full contents of the #case container, as a string.
 *
 * `lang` picks the label set only. The case prose comes from whichever object
 * is passed as `c` — the caller hands over the English or the Portuguese entry
 * and the two must agree, which build-cases.mjs checks before getting here.
 */
export function renderCaseHtml(c, resolve, lang = 'en', all = PUBLISHED_CASES) {
  ui = UI[lang] ?? UI.en;
  confidential = Boolean(c.confidential);
  allCases = all.filter((x) => !x.hidden);

  // The two bullet lists (what we did, what made it work) are not rendered:
  // they repeat the overview and the chapters. The data stays in cases.js.
  // Page order is fixed by the brief; images sit between sections rather than
  // inside them, so they run the full width of the container.
  const body = [
    // A case's main visual when it stands on its own under the header rather
    // than beside it.
    media(c, 'after-hero', resolve),
    compare(c, resolve, 'after-hero'),
    outcomes(c),
    media(c, 'before-overview', resolve),
    row(ui.overview, prose(c.overview)),
    media(c, 'after-overview', resolve),
    compare(c, resolve, 'after-overview'),
    takeaways(c, resolve),
    prototype(c),
    // The closing notes and the get-in-touch row are not rendered (the page
    // ends on the work); the notes' images stay.
    notesMedia(c, resolve),
    media(c, 'closing', resolve),
    group(c, resolve),
    more(c),
  ].join('');

  return hero(c, resolve) + `<main class="case-body">${body}</main>`;
}
