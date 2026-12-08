/**
 * The tuning panel, as in the Cream v3 proof. Open the page with #ajuste in the
 * address to get it; nobody else ever loads it, because Tweakpane is imported
 * only then.
 *
 * Every control writes straight into the live uniforms or the tuning object
 * main.js reads each frame, so changes show on the next frame. "Copiar preset"
 * puts the current values on the clipboard as JSON, ready to be made the new
 * defaults in code. "Salvar neste navegador" keeps them for the next visits to
 * #ajuste on this browser only.
 */

import { STROKE_KEEP } from './ParticleField.js';

const STORE_KEY = 'gg-preset-v1';

export function readSavedPreset() {
  if (!/ajuste/.test(location.hash)) return null;
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

/** Snapshot of everything the panel can change, in one flat object per group. */
export function snapshot({ tune, fieldDefaults, field, post, dust }) {
  const vu = field.velVar.material.uniforms;
  const pu = field.material.uniforms;
  return {
    field: {
      opacity: fieldDefaults.opacity,
      spring: vu.uSpring.value,
      damping: vu.uDamping.value,
      turbulence: vu.uTurbulence.value,
      repel: vu.uRepel.value,
      radius: vu.uRadius.value,
      fluidForce: vu.uFluidForce.value,
      dof: pu.uDof.value,
      size: pu.uSize.value,
      sizeVar: pu.uSizeVar.value,
      minSize: pu.uMinSize.value,
      volume: pu.uVolume.value,
      lines: pu.uLines.value,
      lineLen: pu.uLineLen.value,
      lineKeep: pu.uLineKeep.value,
      lenVar: pu.uLenVar.value,
      thick: pu.uThick.value,
      taper: pu.uTaper.value,
      curve: pu.uCurve.value,
      scatter: pu.uScatter.value,
      flowScale: pu.uFlowScale.value,
      flowSeed: pu.uFlowSeed.value,
      fur: pu.uFur.value,
      furSens: pu.uFurSens.value,
      colorScale: pu.uColorScale.value,
      colorSpread: pu.uColorSpread.value,
      noiseScale: vu.uNoiseScale.value,
      flow: vu.uFlow.value,
    },
    post: {
      bloom: post.bloom.strength,
      bloomRadius: post.bloom.radius,
      threshold: post.bloom.threshold,
      grain: post.grain.uniforms.uGrain.value,
      vignette: post.grain.uniforms.uVignette.value,
    },
    motion: { ...tune },
    dust: { shift: dust.material.uniforms.uFluidShift.value },
  };
}

/** Write a preset (or part of one) back into the live scene. */
export function applyPreset(preset, { tune, fieldDefaults, field, post, dust }) {
  if (!preset) return;
  const vu = field.velVar.material.uniforms;
  const pu = field.material.uniforms;
  const f = preset.field ?? {};
  if (f.opacity !== undefined) fieldDefaults.opacity = f.opacity;
  if (f.spring !== undefined) vu.uSpring.value = f.spring;
  if (f.damping !== undefined) vu.uDamping.value = f.damping;
  if (f.turbulence !== undefined) vu.uTurbulence.value = f.turbulence;
  if (f.repel !== undefined) vu.uRepel.value = f.repel;
  if (f.radius !== undefined) vu.uRadius.value = f.radius;
  if (f.fluidForce !== undefined) vu.uFluidForce.value = f.fluidForce;
  if (f.dof !== undefined) pu.uDof.value = f.dof;
  if (f.size !== undefined) pu.uSize.value = f.size;
  if (f.sizeVar !== undefined) pu.uSizeVar.value = f.sizeVar;
  if (f.minSize !== undefined) pu.uMinSize.value = f.minSize;
  if (f.volume !== undefined) pu.uVolume.value = f.volume;
  if (f.lines !== undefined) pu.uLines.value = f.lines;
  if (f.lineLen !== undefined) pu.uLineLen.value = f.lineLen;
  if (f.lineKeep !== undefined) pu.uLineKeep.value = f.lineKeep;
  for (const [key, u] of [
    ['lenVar', 'uLenVar'], ['thick', 'uThick'], ['taper', 'uTaper'], ['curve', 'uCurve'],
    ['scatter', 'uScatter'], ['flowScale', 'uFlowScale'], ['flowSeed', 'uFlowSeed'],
    ['fur', 'uFur'], ['furSens', 'uFurSens'],
  ]) {
    if (f[key] !== undefined) pu[u].value = f[key];
  }
  if (f.colorScale !== undefined) pu.uColorScale.value = f.colorScale;
  if (f.colorSpread !== undefined) pu.uColorSpread.value = f.colorSpread;
  if (f.noiseScale !== undefined) vu.uNoiseScale.value = f.noiseScale;
  if (f.flow !== undefined) vu.uFlow.value = f.flow;
  const p = preset.post ?? {};
  if (p.bloom !== undefined) post.bloom.strength = p.bloom;
  if (p.bloomRadius !== undefined) post.bloom.radius = p.bloomRadius;
  if (p.threshold !== undefined) post.bloom.threshold = p.threshold;
  if (p.grain !== undefined) post.grain.uniforms.uGrain.value = p.grain;
  if (p.vignette !== undefined) post.grain.uniforms.uVignette.value = p.vignette;
  Object.assign(tune, preset.motion ?? {});
  if (preset.dust?.shift !== undefined) dust.material.uniforms.uFluidShift.value = preset.dust.shift;
}

export async function attachTuning(ctx) {
  const { Pane } = await import('tweakpane');
  const state = snapshot(ctx);
  const pane = new Pane({ title: 'Ajuste' });
  pane.element.parentElement.style.zIndex = '50';
  // Taller than a laptop screen once folders open: it scrolls on its own.
  Object.assign(pane.element.parentElement.style, { maxHeight: 'calc(100vh - 16px)', overflowY: 'auto', width: '340px' });

  const sync = () => applyPreset(state, ctx);

  const stats = { nivel: ctx.level(), fps: 60 };
  pane.addBinding(stats, 'nivel', { readonly: true, format: (v) => v.toFixed(0) });
  pane.addBinding(stats, 'fps', { readonly: true, view: 'graph', min: 0, max: 120 });
  let last = performance.now();
  const tick = (now) => {
    stats.fps = Math.round(1000 / Math.max(now - last, 1));
    stats.nivel = ctx.level();
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // The hairs that make up the words. Every control is live; "Gerar
  // variação" rolls a new combination inside ranges that still read as
  // letters, and the approval below works for these values like any other.
  const KEEP_MAX = STROKE_KEEP * 3;
  const LINE_RANGES = {
    lineLen: { label: 'comprimento', min: 4, max: 40, gen: [10, 30] },
    lenVar: { label: 'variação de comprimento', min: 0, max: 1.8, gen: [0.2, 1.4] },
    lineKeep: { label: 'quantidade', min: 0.01, max: KEEP_MAX, gen: [STROKE_KEEP * 0.5, STROKE_KEEP * 2] },
    thick: { label: 'espessura', min: 0.3, max: 4, gen: [0.6, 2] },
    taper: { label: 'afinar a ponta', min: 0, max: 1, gen: [0, 0.9] },
    curve: { label: 'curvatura', min: 0, max: 1.5, gen: [0, 0.9] },
    scatter: { label: 'desalinhamento', min: 0, max: 1.6, gen: [0.03, 0.5] },
    flowScale: { label: 'tamanho dos redemoinhos (menor = maiores)', min: 0.05, max: 1.5, gen: [0.12, 0.7] },
    flowSeed: { label: 'padrão', min: 0, max: 100, step: 0.01, gen: [0, 100] },
    fur: { label: 'reação ao mouse', min: 0, max: 1, gen: [0.6, 1] },
    furSens: { label: 'sensibilidade (menor = mais sensível)', min: 0.02, max: 0.6, gen: [0.06, 0.25] },
  };
  const lines = pane.addFolder({ title: 'Linhas (gerativo)', expanded: true });
  const lineRows = Object.entries(LINE_RANGES).map(([key, r]) =>
    lines.addBinding(state.field, key, { label: r.label, min: r.min, max: r.max, ...(r.step ? { step: r.step } : {}) })
  );
  const locks = Object.fromEntries(Object.keys(LINE_RANGES).map((k) => [k, false]));
  const lockFolder = lines.addFolder({ title: 'Travar ao gerar', expanded: false });
  for (const [key, r] of Object.entries(LINE_RANGES)) lockFolder.addBinding(locks, key, { label: r.label });
  const history = [];
  lines.addButton({ title: 'Gerar variação' }).on('click', () => {
    history.push(structuredClone(state.field));
    for (const [key, r] of Object.entries(LINE_RANGES)) {
      if (locks[key]) continue;
      const [a, b] = r.gen;
      state.field[key] = +(a + Math.random() * (b - a)).toFixed(3);
    }
    sync();
    for (const row of lineRows) row.refresh();
  });
  lines.addButton({ title: 'Desfazer geração' }).on('click', () => {
    const prev = history.pop();
    if (!prev) return;
    Object.assign(state.field, prev);
    sync();
    for (const row of lineRows) row.refresh();
  });

  const field = pane.addFolder({ title: 'Partículas', expanded: false });
  field.addBinding(state.field, 'opacity', { label: 'brilho', min: 0.1, max: 1 });
  // Size, by the numbers. `px` is the particle's diameter in device pixels at
  // the phrase's own distance (type a value, or drag), the same quantity as the
  // slider beneath it, which is in world units and what presets store.
  const pu = ctx.field.material.uniforms;
  const toPx = (w) => (w * pu.uPixelScale.value) / pu.uFocus.value;
  const fromPx = (px) => (px * pu.uFocus.value) / pu.uPixelScale.value;
  const sizing = { px: toPx(state.field.size) };
  const pxRow = field.addBinding(sizing, 'px', { label: 'tamanho (px)', step: 0.05, min: 0.2 });
  const worldRow = field.addBinding(state.field, 'size', { label: 'tamanho (mundo)', min: 0.002, max: 0.03 });
  pxRow.on('change', (ev) => {
    state.field.size = fromPx(sizing.px);
    sync();
    worldRow.refresh();
  });
  worldRow.on('change', () => {
    sizing.px = toPx(state.field.size);
    pxRow.refresh();
  });
  field.addBinding(state.field, 'sizeVar', { label: 'variação de tamanho', min: 0, max: 1, step: 0.01 });
  field.addBinding(state.field, 'lines', { label: 'linhas (0 = pontos)', min: 0, max: 1, step: 0.05 });
  field.addBinding(state.field, 'volume', { label: 'volume (esfera)', min: 0, max: 1, step: 0.05 });
  field.addBinding(state.field, 'minSize', { label: 'tamanho mínimo (px)', min: 0.5, max: 4, step: 0.1 });
  field.addBinding(state.field, 'spring', { label: 'mola', min: 2, max: 30 });
  field.addBinding(state.field, 'damping', { label: 'amortecimento', min: 0.8, max: 0.99 });
  field.addBinding(state.field, 'turbulence', { label: 'turbulência', min: 0, max: 1 });
  field.addBinding(state.field, 'dof', { label: 'desfoque de profundidade', min: 0, max: 1.2 });
  field.addBinding(state.field, 'noiseScale', { label: 'tamanho dos redemoinhos', min: 0.05, max: 1 });
  field.addBinding(state.field, 'flow', { label: 'correnteza', min: 0, max: 0.3 });
  field.addBinding(state.field, 'colorScale', { label: 'tamanho das manchas de cor', min: 0.2, max: 3 });
  field.addBinding(state.field, 'colorSpread', { label: 'variação de cor', min: 0, max: 3 });

  const mouse = pane.addFolder({ title: 'Mouse e fluido' });
  mouse.addBinding(state.field, 'fluidForce', { label: 'força do fluido', min: 0, max: 30 });
  mouse.addBinding(state.motion, 'fluidPointer', { label: 'empurrão do mouse', min: 0, max: 30 });
  mouse.addBinding(state.motion, 'fluidScroll', { label: 'empurrão da rolagem', min: 0, max: 1 });
  mouse.addBinding(state.motion, 'dissipation', { label: 'dissipação', min: 0.9, max: 0.995 });
  mouse.addBinding(state.field, 'repel', { label: 'afastar', min: 0, max: 20 });
  mouse.addBinding(state.field, 'radius', { label: 'raio de afastar', min: 0.2, max: 4 });

  const post = pane.addFolder({ title: 'Luz' });
  post.addBinding(state.post, 'bloom', { label: 'brilho difuso', min: 0, max: 2 });
  post.addBinding(state.post, 'bloomRadius', { label: 'raio', min: 0, max: 1 });
  post.addBinding(state.post, 'threshold', { label: 'limiar', min: 0, max: 1 });
  post.addBinding(state.post, 'grain', { label: 'grão', min: 0, max: 0.08 });
  post.addBinding(state.post, 'vignette', { label: 'vinheta', min: 0, max: 1 });
  post.addBinding(state.dust, 'shift', { label: 'poeira no fluido', min: 0, max: 0.2 });

  // Approval. `baseline` is what the page ships with right now; the form
  // lists what differs from it, lets the visitor flip back to it to compare, and
  // "Aprovar" produces only the changed values, ready to become the new defaults.
  const baseline = structuredClone(ctx.baseline ?? snapshot(ctx));
  const flat = (o) => Object.entries(o).flatMap(([g, v]) => Object.entries(v).map(([k, n]) => [`${g}.${k}`, n]));
  const diff = () => flat(state).filter(([k, n]) => {
    const [g, key] = k.split('.');
    return Math.abs(n - baseline[g][key]) > 1e-9;
  });
  const review = pane.addFolder({ title: 'Aprovação', expanded: true });
  const status = { mudou: '0 valores', estado: 'ajustado' };
  const changed = review.addBinding(status, 'mudou', { readonly: true, label: 'diferente do atual' });
  const lista = review.addBinding(status, 'estado', { readonly: true, label: 'mostrando' });
  const refresh = () => {
    const d = diff();
    status.mudou = `${d.length} ${d.length === 1 ? 'valor' : 'valores'}`;
    busy = true;
    changed.refresh();
    busy = false;
  };
  let busy = false;
  let showing = 'ajustado';
  let mine = null;
  const show = (preset) => {
    for (const [k, n] of flat(preset)) {
      const [g, key] = k.split('.');
      state[g][key] = n;
    }
    applyPreset(state, ctx);
    busy = true;
    pane.refresh();
    busy = false;
  };
  review.addButton({ title: 'Comparar com o atual (alternar)' }).on('click', () => {
    if (showing === 'ajustado') {
      mine = structuredClone(state);
      show(baseline);
      showing = 'atual';
    } else {
      show(mine);
      showing = 'ajustado';
    }
    status.estado = showing;
    busy = true;
    lista.refresh();
    busy = false;
    refresh();
  });
  const approve = review.addButton({ title: 'Aprovar para a próxima atualização' });
  approve.on('click', async () => {
    if (showing === 'atual') return;
    const out = {};
    for (const [k, n] of diff()) {
      const [g, key] = k.split('.');
      (out[g] ??= {})[key] = +n.toFixed(4);
    }
    const text = JSON.stringify(out, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      approve.title = 'Aprovado: copiado, cole no chat';
    } catch {
      approve.title = 'Aprovado: copie do console';
    }
    console.log('Preset aprovado:\n' + text);
    window.__approvedPreset = out;
  });

  // Refreshing a read-only row fires 'change' too, so ignore those and any
  // re-entry.
  pane.on('change', (ev) => {
    if (busy || ev.target === changed || ev.target === lista) return;
    busy = true;
    sync();
    refresh();
    busy = false;
  });


  pane.addButton({ title: 'Copiar preset' }).on('click', () => {
    navigator.clipboard?.writeText(JSON.stringify(state, null, 2));
  });
  pane.addButton({ title: 'Salvar neste navegador' }).on('click', () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable */
    }
  });
  pane.addButton({ title: 'Voltar ao padrão' }).on('click', () => {
    try {
      localStorage.removeItem(STORE_KEY);
    } catch {
      /* storage unavailable */
    }
    location.reload();
  });
}
