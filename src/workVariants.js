/**
 * SPIKE: three ways of making the Work section speak the language of the fur
 * words, picked with ?v=a, ?v=b or ?v=c (none = the current page). Throwaway,
 * for trying them side by side; whichever is kept gets rebuilt properly.
 *
 *  a  type only: the case titles set in the fur words' Archivo 800, expanded,
 *     huge, warped and frayed by an SVG filter; no table rules.
 *  b  a, plus the fur answers: hovering a case (on a phone, the case in the
 *     middle of the screen) turns WORK into that project's name.
 *  c  the cases are the fur: each case gets a screen of its own and the field
 *     spells its name; the HTML keeps only the year and the link.
 */
export const WORK_V = /^[abc]$/.test(new URLSearchParams(location.search).get('v') ?? '')
  ? new URLSearchParams(location.search).get('v')
  : null;

/** Variants where the field spells the cases. */
export const CASE_MODE = WORK_V === 'b' || WORK_V === 'c';

/** What the field spells for each case, in the list's order. */
export const CASE_PHRASES = ['PRÊMIOS', 'UNICLASS', 'MERCADO PLAY', 'RETIREE HUB', 'VANTAGENS'];

const FILTERS = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <filter id="fur-warp" x="-4%" y="-25%" width="108%" height="150%">
    <feTurbulence type="fractalNoise" baseFrequency="0.006 0.014" numOctaves="2" seed="4" result="warp"/>
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="16" xChannelSelector="R" yChannelSelector="G" result="bent"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="9" result="fray"/>
    <feDisplacementMap in="bent" in2="fray" scale="5" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="fur-warp-hot" x="-6%" y="-35%" width="112%" height="170%">
    <feTurbulence type="fractalNoise" baseFrequency="0.006 0.014" numOctaves="2" seed="4" result="warp">
      <animate attributeName="seed" values="4;5;6;7;8" dur="0.6s" repeatCount="indefinite"/>
    </feTurbulence>
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="30" xChannelSelector="R" yChannelSelector="G" result="bent"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="9" result="fray"/>
    <feDisplacementMap in="bent" in2="fray" scale="8" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
</svg>`;

/**
 * Call before createScrollWork(): it reads the section attributes set here.
 * Returns activeCase(viewH): the case the field should spell, or null.
 */
export function setupWorkVariant({ coarsePointer }) {
  addSwitcher();
  if (!WORK_V) return () => null;

  document.documentElement.dataset.workv = WORK_V;
  document.body.insertAdjacentHTML('afterbegin', FILTERS);

  const work = document.querySelector('.work');
  // How much WORK dims under the list: the fur has to stay visible to answer.
  if (WORK_V === 'b') work.dataset.softDim = '0.35';
  if (WORK_V === 'c') work.dataset.softDim = '0';

  const items = Array.from(document.querySelectorAll('.case'));
  if (WORK_V === 'c') {
    for (const li of items) {
      const a = li.querySelector('a');
      a.insertAdjacentHTML('beforeend', '<span class="case-open">View case →</span>');
    }
  }

  let hovered = null;
  if (WORK_V === 'b' && !coarsePointer) {
    items.forEach((li, i) => {
      const a = li.querySelector('a');
      const on = () => (hovered = i);
      const off = () => {
        if (hovered === i) hovered = null;
      };
      a.addEventListener('pointerenter', on);
      a.addEventListener('pointerleave', off);
      a.addEventListener('focus', on);
      a.addEventListener('blur', off);
    });
  }

  const byCentre = WORK_V === 'c' || coarsePointer;
  return (viewH) => {
    if (!CASE_MODE) return null;
    if (!byCentre) return hovered;
    const mid = viewH / 2;
    for (let i = 0; i < items.length; i++) {
      const r = items[i].getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) return i;
    }
    return null;
  };
}

function addSwitcher() {
  const bar = document.createElement('nav');
  bar.className = 'workv-switch';
  bar.setAttribute('aria-label', 'Work section prototypes');
  const opts = [
    ['', 'Atual'],
    ['a', 'A'],
    ['b', 'B'],
    ['c', 'C'],
  ];
  bar.innerHTML = opts
    .map(([v, label]) => {
      const href = `${location.pathname}${v ? `?v=${v}` : ''}#work`;
      const cur = (WORK_V ?? '') === v ? ' aria-current="page"' : '';
      return `<a href="${href}"${cur}>${label}</a>`;
    })
    .join('');
  document.body.appendChild(bar);
}
