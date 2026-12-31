
window.addEventListener('error', function (e) { var v = document.getElementById('view'); if (v && !v.innerHTML.trim()) v.innerHTML = '<div style="margin:24px 16px;padding:18px;border-radius:16px;background:#fff;color:#0A1511;font:15px/1.4 -apple-system,sans-serif"><b>No se pudo abrir la app en este navegador.</b><br>Abre el enlace en Safari (iPhone) o Chrome (Android) y actualiza el sistema si es antiguo.<br><small style="color:#5A6B63">Detalle: ' + String(e.message).replace(/</g, '') + '</small></div>'; });
/* ===== Núcleo: estado, cálculos, formato, gráficos ===== */
const SEED = null; /* sin datos de ejemplo: cada usuario empieza vacío */
let KEY = 'fd_local'; /* se cambia a fd_<usuario> al entrar */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const CATMAP = {};

let S = null;
let storageOK = true;
function save() {
  const sg = syncSig(); if (sg !== SY.sig) { S.rev = Date.now(); SY.sig = sg; syncSoon(); }
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { storageOK = false; }
}
function buildCats(movs) {
  const c = {
    fijo: ['Alquiler o hipoteca', 'Luz', 'Agua', 'Gas', 'Internet y móvil', 'Comunidad', 'Seguros', 'Gasolina', 'Transporte', 'Cuota coche', 'Suscripciones', 'Impuestos'],
    ocio: ['Restaurantes', 'Supermercado', 'Compras', 'Ocio', 'Viajes', 'Regalos', 'Salud', 'Deporte', 'Bizum', 'Otros'],
    ingreso: ['Nómina', 'Alquileres', 'Dividendos', 'Intereses', 'Bizum', 'Regalos', 'Otros']
  };
  movs.forEach(m => {
    if (m.type === 'gasto') { const l = c[m.group === 'ocio' ? 'ocio' : 'fijo']; if (!l.includes(m.cat)) l.push(m.cat); }
    if (m.type === 'ingreso' && !c.ingreso.includes(m.cat)) c.ingreso.push(m.cat);
  });
  return c;
}
function freshState() {
  if (!SEED) { const e = { accounts: [], investments: [], snapshots: [], movements: [], assets: [], settings: { theme: 'auto', hide: false, name: '', lock: null }, v: 1, fresh: true }; e.cats = buildCats([]); return e; }
  const s = JSON.parse(JSON.stringify(SEED));
  s.movements.forEach(m => { if (CATMAP[m.cat]) m.cat = CATMAP[m.cat]; });
  s.cats = buildCats(s.movements);
  s.settings = { theme: 'auto', hide: false, name: '', lock: null };
  s.v = 1;
  return s;
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) { S = JSON.parse(raw); if (S && S.accounts) { ensureExtras(S); return; } } } catch (e) { storageOK = false; }
  S = ensureExtras(freshState());
}

/* ---- formato ---- */
const nf2 = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
function eur(v, o = {}) {
  if (S.settings.hide) return '•••• €';
  const f = nf2.format(Math.abs(v) < 0.005 ? 0 : v);
  return o.sign && v > 0 ? '+' + f : f;
}
function pct(v, o = {}) { if (!isFinite(v)) return '—'; const s = (v * 100).toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %'; return o.sign && v > 0 ? '+' + s : s; }
function short(v) { const a = Math.abs(v); if (a >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + ' M'; if (a >= 1e4) return Math.round(v / 1e3) + ' k'; if (a >= 1e3) return (v / 1e3).toFixed(1).replace('.', ',') + ' k'; return String(Math.round(v)); }
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const p2 = n => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${p2(m + 1)}-${p2(d)}`;
function todayStr() { const d = new Date(); return ymd(d.getFullYear(), d.getMonth(), d.getDate()); }
function dayLabel(s) { const [y, m, d] = s.split('-').map(Number); const dt = new Date(y, m - 1, d); const t = dt.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); }
const monthStart = (y, m) => ymd(y, m, 1);
function addMonths(y, m, n) { const t = y * 12 + m + n; return [Math.floor(t / 12), ((t % 12) + 12) % 12]; }

/* ---- periodos (mes / trimestre / semestre / año) ---- */
function periodRange(P) {
  const span = { M: 1, T: 3, S: 6, A: 12 }[P.mode];
  const m0 = P.mode === 'M' ? P.m : Math.floor(P.m / span) * span;
  const [ey, em] = addMonths(P.y, m0, span);
  let label;
  if (P.mode === 'M') label = MONTHS[P.m] + ' ' + P.y;
  else if (P.mode === 'T') label = 'T' + (m0 / 3 + 1) + ' ' + P.y + ' · ' + MS[m0] + '–' + MS[m0 + 2];
  else if (P.mode === 'S') label = 'S' + (m0 / 6 + 1) + ' ' + P.y + ' · ' + MS[m0] + '–' + MS[m0 + 5];
  else label = 'Año ' + P.y;
  return { from: monthStart(P.y, m0), to: monthStart(ey, em), label, months: span, y: P.y, m0 };
}
function shiftP(P, dir) {
  const span = { M: 1, T: 3, S: 6, A: 12 }[P.mode];
  const [y, m] = addMonths(P.y, P.m, dir * span); P.y = y; P.m = m;
}
function refMonth() {
  let max = '';
  S.movements.forEach(m => { if (m.date > max) max = m.date; });
  S.snapshots.forEach(m => { if (m.date > max) max = m.date; });
  if (!max) max = todayStr();
  return [Number(max.slice(0, 4)), Number(max.slice(5, 7)) - 1];
}
function refEnd() { const [y, m] = refMonth(); const [ey, em] = addMonths(y, m, 1); return monthStart(ey, em); }
function firstMonth() {
  let min = '9999';
  S.movements.forEach(m => { if (m.date < min) min = m.date; });
  S.snapshots.forEach(m => { if (m.date < min) min = m.date; });
  if (min === '9999') return refMonth();
  return [Number(min.slice(0, 4)), Number(min.slice(5, 7)) - 1];
}
function monthsBetween(a, b) { const out = []; let [y, m] = a; while (y * 12 + m <= b[0] * 12 + b[1]) { out.push([y, m]); [y, m] = addMonths(y, m, 1); } return out; }

/* ---- cálculos ---- */
const inR = (d, r) => d >= r.from && d < r.to;
const accById = id => S.accounts.find(a => a.id === id);
const invById = id => S.investments.find(a => a.id === id);
function accBal(a, upto = '9999') {
  let b = a.opening || 0;
  S.movements.forEach(m => {
    if (m.date >= upto) return;
    if (m.type === 'ingreso' && m.acc === a.id) b += m.amount;
    else if (m.type === 'gasto' && m.acc === a.id) b -= m.amount;
    else if (m.type === 'inversion' && m.acc === a.id) b += m.cat === 'Reembolso' ? m.amount : -m.amount;
    else if (m.type === 'traspaso') { if (m.acc === a.id) b -= m.amount; if (m.acc2 === a.id) b += m.amount; }
  });
  return b;
}
const netContrib = m => (m.cat === 'Reembolso' ? -m.amount : m.amount);
function invValue(inv, upto = '9999') {
  if (upto <= inv.start) return 0;
  let s = null;
  S.snapshots.forEach(x => { if (x.inv === inv.id && x.date < upto && (!s || x.date >= s.date)) s = x; });
  let v = s ? s.value : inv.open_val;
  S.movements.forEach(m => { if (m.type === 'inversion' && m.inv === inv.id && m.date < upto && (!s || m.date > s.date)) v += netContrib(m); });
  return v;
}
function invInvested(inv, upto = '9999') {
  if (upto <= inv.start) return 0;
  let v = inv.open_inv;
  S.movements.forEach(m => { if (m.type === 'inversion' && m.inv === inv.id && m.date < upto) v += netContrib(m); });
  return v;
}
/* nº de acciones o participaciones: las del producto + las compradas en aportaciones */
function invShares(inv, upto = '9999') { let n = inv.shares || 0; S.movements.forEach(m => { if (m.type === 'inversion' && m.inv === inv.id && m.date < upto && m.shares) n += m.cat === 'Reembolso' ? -m.shares : m.shares; }); return n; }
function invFlows(inv, from, to) { let v = 0; S.movements.forEach(m => { if (m.type === 'inversion' && m.inv === inv.id && m.date >= from && m.date < to) v += netContrib(m); }); return v; }
/* ganancia entre dos fechas = variación de valor - aportaciones netas */
function invGain(inv, from, to) {
  const started = from > inv.start;
  const v0 = started ? invValue(inv, from) : 0, base = started ? v0 : inv.open_inv, v1 = invValue(inv, to), fl = invFlows(inv, from, to);
  return { gain: v1 - base - fl, v0: base, v1, flows: fl };
}
const sum = (arr, f) => arr.reduce((t, x) => t + f(x), 0);
function liquid(upto = '9999') { return sum(S.accounts, a => accBal(a, upto)) + sum(S.investments, i => invValue(i, upto)); }
const bienes = () => sum(S.assets, a => a.value);
function movsIn(r, f, all) { return S.movements.filter(m => inR(m.date, r) && (all || !m.nc) && (!f || f(m))); }
function totals(r) {
  const ms = movsIn(r);
  const ing = sum(ms.filter(m => m.type === 'ingreso'), m => m.amount);
  const fijo = sum(ms.filter(m => m.type === 'gasto' && m.group !== 'ocio'), m => m.amount);
  const ocio = sum(ms.filter(m => m.type === 'gasto' && m.group === 'ocio'), m => m.amount);
  const inv = sum(ms.filter(m => m.type === 'inversion'), netContrib);
  return { ing, fijo, ocio, gas: fijo + ocio, inv, bal: ing - fijo - ocio - inv };
}
function groupBy(ms, keyf, valf = m => m.amount) { const o = {}; ms.forEach(m => { const k = keyf(m); (o[k] = o[k] || { label: k, value: 0, count: 0 }); o[k].value += valf(m); o[k].count++; }); return Object.values(o).sort((a, b) => b.value - a.value); }
function movTitle(m) {
  if (m.type === 'inversion') return (invById(m.inv) || { name: 'Inversión eliminada' }).name;
  if (m.type === 'traspaso') return 'Traspaso';
  return m.cat;
}
function movSub(m) {
  const a = accById(m.acc);
  if (m.type === 'traspaso') return (a ? a.name : '?') + ' → ' + ((accById(m.acc2) || {}).name || '?');
  if (m.type === 'inversion') return m.cat + ' · ' + (a ? a.name : '?');
  return (m.note ? m.note + ' · ' : '') + (a ? a.name : 'Sin cuenta');
}
const tagTxt = m => m.tags && m.tags.length ? ' · ' + m.tags.map(t => '#' + t).join(' ') : '';

/* ---- colores de gráficos ---- */
function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
const palette = () => [1, 2, 3, 4, 5, 6, 7, 8].map(i => css('--c' + i));
function colorFor(name) { let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0; return 'var(--c' + (h % 8 + 1) + ')'; }
function icon(name, big) { const k = iconKey(name); if (k) return icKey(k); const c = colorFor(name); return `<span class="ic" style="background:color-mix(in srgb,${c} 18%,transparent);color:${c}">${esc(name.trim().charAt(0).toUpperCase())}</span>`; }

/* ---- gráficos SVG interactivos ---- */
function niceScale(min, max, n = 4) {
  if (min === max) { max = min + 1; }
  const span = max - min, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(x => x * mag).find(s => s >= raw);
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const t = []; for (let v = lo; v <= hi + step / 2; v += step) t.push(v);
  return { lo, hi, ticks: t };
}
function tipShow(host, html, x, y) {
  let t = host.querySelector('.tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; host.appendChild(t); }
  t.innerHTML = html; t.style.left = Math.max(60, Math.min(host.clientWidth - 60, x)) + 'px'; t.style.top = Math.max(34, y) + 'px';
}
function tipHide(host) { const t = host.querySelector('.tip'); if (t) t.remove(); }

function lineChart(host, cfg) {
  const W = host.clientWidth || 340, H = cfg.h || 190, pl = 44, pr = 10, pt = 10, pb = 24;
  const n = cfg.labels.length; if (!n) { host.innerHTML = '<div class="empty">Sin datos</div>'; return; }
  const all = cfg.series.flatMap(s => s.vals);
  const sc = niceScale(Math.min(0, ...all), Math.max(...all, 100));
  const x = i => pl + (n === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1));
  const y = v => pt + (1 - (v - sc.lo) / (sc.hi - sc.lo)) * (H - pt - pb);
  let g = '';
  const tc = cfg.dark ? css('--hero-mut') : css('--muted'), gc = cfg.dark ? 'rgba(255,255,255,.14)' : css('--line');
  sc.ticks.forEach(t => { g += `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" stroke="${gc}" stroke-width="1"/><text x="${pl - 6}" y="${y(t) + 4}" text-anchor="end" font-size="10.5" fill="${tc}">${S.settings.hide ? '' : short(t)}</text>`; });
  const step = Math.ceil(n / 6);
  cfg.labels.forEach((l, i) => { if ((i % step === 0 && n - 1 - i >= Math.ceil(step / 2)) || i === n - 1) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="${tc}">${esc(l)}</text>`; });
  cfg.series.forEach((s, k) => {
    const pts = s.vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
    if (s.area) g += `<polygon points="${x(0)},${y(sc.lo)} ${pts.join(' ')} ${x(n - 1)},${y(sc.lo)}" fill="${s.color}" opacity=".13"/>`;
    g += `<polyline points="${pts.join(' ')}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
    g += `<circle cx="${x(n - 1)}" cy="${y(s.vals[n - 1])}" r="4" fill="${s.color}" stroke="${css('--surface')}" stroke-width="2"/>`;
  });
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(cfg.title || 'Gráfico de líneas')}">${g}<line id="cx" y1="${pt}" y2="${H - pb}" stroke="${css('--muted')}" stroke-dasharray="3 3" opacity="0"/><g id="dots"></g></svg>` +
    (cfg.series.length > 1 ? `<div class="legend">${cfg.series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : '');
  const svg = host.querySelector('svg'), cx = svg.querySelector('#cx'), dots = svg.querySelector('#dots');
  const move = e => {
    const r = svg.getBoundingClientRect(); const px = (e.clientX - r.left) * (W / r.width);
    const i = Math.max(0, Math.min(n - 1, Math.round((px - pl) / ((W - pl - pr) / Math.max(1, n - 1)))));
    cx.setAttribute('x1', x(i)); cx.setAttribute('x2', x(i)); cx.setAttribute('opacity', 1);
    dots.innerHTML = cfg.series.map(s => `<circle cx="${x(i)}" cy="${y(s.vals[i])}" r="4.5" fill="${s.color}" stroke="${css('--surface')}" stroke-width="2"/>`).join('');
    tipShow(host, `<b>${esc(cfg.labels[i])}</b>` + cfg.series.map(s => `${esc(s.name)}: ${eur(s.vals[i])}`).join('<br>'), x(i) * r.width / W, y(Math.max(...cfg.series.map(s => s.vals[i]))) * r.height / H - 8);
  };
  svg.addEventListener('pointerdown', move); svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) move(e); });
  svg.addEventListener('pointerleave', () => { cx.setAttribute('opacity', 0); dots.innerHTML = ''; tipHide(host); });
}

function barChart(host, cfg) {
  const W = host.clientWidth || 340, H = cfg.h || 200, pl = 44, pr = 8, pt = 10, pb = 24;
  const n = cfg.labels.length; if (!n) { host.innerHTML = '<div class="empty">Sin datos</div>'; return; }
  const all = cfg.series.flatMap(s => s.vals);
  const sc = niceScale(Math.min(0, ...all), Math.max(0, ...all, 100));
  const y = v => pt + (1 - (v - sc.lo) / (sc.hi - sc.lo)) * (H - pt - pb);
  const gw = (W - pl - pr) / n, k = cfg.series.length, bw = Math.min(26, gw * 0.76 / k), gap = 2;
  let g = '';
  sc.ticks.forEach(t => { g += `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" stroke="${css('--line')}"/><text x="${pl - 6}" y="${y(t) + 4}" text-anchor="end" font-size="10.5" fill="${css('--muted')}">${S.settings.hide ? '' : short(t)}</text>`; });
  const step = Math.ceil(n / 8);
  cfg.labels.forEach((l, i) => {
    const cx0 = pl + gw * i + gw / 2;
    if (i % step === 0) g += `<text x="${cx0}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="${css('--muted')}">${esc(l)}</text>`;
    cfg.series.forEach((s, j) => {
      const v = s.vals[i], bx = cx0 - (k * bw + (k - 1) * gap) / 2 + j * (bw + gap), y0 = y(0), y1 = y(v);
      g += `<rect data-i="${i}" x="${bx}" y="${Math.min(y0, y1)}" width="${bw}" height="${Math.max(1, Math.abs(y1 - y0))}" rx="4" fill="${s.color}"/>`;
    });
  });
  g += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="${css('--muted')}" opacity=".5"/>`;
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(cfg.title || 'Gráfico de barras')}">${g}</svg>` + (k > 1 ? `<div class="legend">${cfg.series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>` : '');
  const svg = host.querySelector('svg');
  const sel = e => {
    const r = svg.getBoundingClientRect(); const px = (e.clientX - r.left) * (W / r.width);
    const i = Math.floor((px - pl) / gw); if (i < 0 || i >= n) return tipHide(host);
    svg.querySelectorAll('rect').forEach(b => b.setAttribute('opacity', b.dataset.i == i ? 1 : .35));
    const top = Math.min(...cfg.series.map(s => y(Math.max(0, s.vals[i]))));
    tipShow(host, `<b>${esc(cfg.labels[i])}</b>` + cfg.series.map(s => `${esc(s.name)}: ${eur(s.vals[i])}`).join('<br>'), (pl + gw * i + gw / 2) * r.width / W, top * r.height / H - 6);
  };
  svg.addEventListener('pointerdown', sel); svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') sel(e); });
  svg.addEventListener('pointerleave', () => { svg.querySelectorAll('rect').forEach(b => b.setAttribute('opacity', 1)); tipHide(host); });
}

function donut(host, items, cfg = {}) {
  const pal = palette(); const total = sum(items, i => i.value);
  if (!items.length || total <= 0) { host.innerHTML = '<div class="empty">Sin datos en este periodo</div>'; return; }
  let list = items.slice(0, 7); const rest = items.slice(7);
  if (rest.length) list.push({ label: 'Otros', value: sum(rest, i => i.value), count: sum(rest, i => i.count || 0) });
  list = list.map((it, i) => ({ ...it, color: it.label === 'Otros' && rest.length ? pal[6] : pal[i % 8] }));
  const R = 70, r = 46, C = 80; let a0 = -Math.PI / 2; let paths = '';
  const pt = (rad, a) => [C + rad * Math.cos(a), C + rad * Math.sin(a)];
  list.forEach((it, i) => {
    const frac = it.value / total, a1 = a0 + frac * Math.PI * 2 - (list.length > 1 ? 0.025 : 0);
    const large = (a1 - a0) > Math.PI ? 1 : 0, [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r, a1), [x3, y3] = pt(r, a0);
    paths += list.length === 1 ? `<circle data-i="${i}" cx="${C}" cy="${C}" r="${(R + r) / 2}" fill="none" stroke="${it.color}" stroke-width="${R - r}"/>` :
      `<path data-i="${i}" d="M${x0},${y0} A${R},${R} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 ${large} 0 ${x3},${y3}Z" fill="${it.color}"/>`;
    a0 += frac * Math.PI * 2;
  });
  host.innerHTML = `<div class="row" style="align-items:center;gap:14px"><svg viewBox="0 0 160 160" style="width:150px;flex:none" role="img" aria-label="${esc(cfg.title || 'Reparto')}">${paths}<text id="dl" x="80" y="76" text-anchor="middle" font-size="9.5" font-weight="700" fill="${css('--muted')}">${esc(cfg.center || 'Total')}</text><text id="dv" x="80" y="94" text-anchor="middle" font-size="${eur(total).length > 11 ? 10.5 : 12.5}" font-weight="800" fill="${css('--fg')}">${eur(total)}</text></svg>
  <div class="grow list" style="gap:0">${list.map((it, i) => `<button class="row sm" data-i="${i}" style="padding:5px 0;justify-content:space-between;text-align:left"><span class="row" style="gap:7px;min-width:0"><i style="width:10px;height:10px;border-radius:3px;background:${it.color};flex:none"></i><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.label)}</span></span><b class="num">${(it.value / total * 100).toFixed(0)}%</b></button>`).join('')}</div></div>`;
  const dl = host.querySelector('#dl'), dv = host.querySelector('#dv');
  const pick = i => {
    host.querySelectorAll('path,circle[data-i]').forEach(p => p.setAttribute('opacity', p.dataset.i == i ? 1 : .3));
    const it = list[i]; dl.textContent = it.label.length > 14 ? it.label.slice(0, 13) + '…' : it.label; dv.textContent = S.settings.hide ? '••••' : eur(it.value);
    dv.setAttribute('font-size', '12');
  };
  host.querySelectorAll('[data-i]').forEach(el => el.addEventListener('click', () => pick(el.dataset.i)));
}

/* ===== Pantallas ===== */
const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/></svg>',
  inv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  rep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
  wal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1.2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.3 4.2M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
const UI = { tab: 'home', home: null, mov: null, inv: { range: 'M3' }, rep: null };
function initUI() {
  const [y, m] = refMonth();
  UI.home = { y, m, mode: 'M' };
  UI.mov = { y, m, mode: 'M', type: 'gasto', q: '' };
  UI.rep = { kind: 'gasto', by: 'cat', mode: 'A', y, m, chart: 'bar', from: ymd(y, 0, 1), to: ymd(y, m, 28) };
}
let mounts = [];
const mount = f => mounts.push(f);
function sign(v) { return v > 0.005 ? 'up' : v < -0.005 ? 'dn' : 'fl'; }
function gainBadge(v, base) { const c = sign(v); const p = base > 0 ? ' ' + pct(v / base, { sign: 1 }) : ''; return `<span class="badge ${c}">${c === 'up' ? '▲' : c === 'dn' ? '▼' : '■'}${p}</span>`; }
function pnav(P, cb) {
  const r = periodRange(P);
  return `<div class="pnav"><button class="iconbtn" data-act="pshift" data-w="${cb}" data-d="-1" aria-label="Periodo anterior">${I.left}</button><b>${esc(r.label)}</b><button class="iconbtn" data-act="pshift" data-w="${cb}" data-d="1" aria-label="Periodo siguiente">${I.right}</button></div>
  <div class="seg" role="tablist">${[['M', 'Mes'], ['T', 'Trimestre'], ['S', 'Semestre'], ['A', 'Año']].map(([k, l]) => `<button class="${P.mode === k ? 'on' : ''}" data-act="pmode" data-w="${cb}" data-v="${k}">${l}</button>`).join('')}</div>`;
}
function installHint() {
  
  try { if (localStorage.getItem('fd_hint')) return ''; } catch (e) { }
  const ua = navigator.userAgent || '', ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  if (standalone) return '';
  const inApp = /Instagram|FBAN|FBAV|Line\/|MicroMessenger|Snapchat/i.test(ua);
  const txt = inApp ? 'Abre este enlace en Safari o Chrome para poder instalar la app.' : ios ? 'Instálala: pulsa Compartir y luego "Añadir a pantalla de inicio".' : (window.__installEvt ? 'Instala la app en tu móvil para abrirla como cualquier otra.' : 'Instálala desde el menú del navegador: "Instalar app" o "Añadir a pantalla de inicio".');
  return `<div class="card row between" style="gap:10px"><div class="grow"><b>Usa Finanzas como una app</b><div class="hint">${txt}</div></div>${window.__installEvt ? '<button class="btn sm" data-act="installApp">Instalar</button>' : ''}<button class="iconbtn" style="flex:none;width:32px;height:32px" data-act="hideHint" aria-label="Cerrar aviso">${I.x}</button></div>`;
}
function topbar(title, sub, extra = '', lead = '') { return `<div class="top"><div class="row" style="gap:11px">${lead}<div class="grow"><small>${esc(sub || '')}</small><h1>${esc(title)}</h1></div></div><div class="row" style="gap:8px">${extra}</div></div>`; }

/* ---------- INICIO ---------- */
function viewHome() {
  if (!S.movements.length) return homeEmpty();
  const P = UI.home, R = periodRange(P), T = totals(R);
  const cmpH = compareCard(P), liq = liquid(), bi = bienes(), deu = deudas(), tot = liq + bi - deu;
  const prevEnd = monthStart(...refMonth()); const prevLiq = liquid(prevEnd), d = liq - prevLiq;
  const cash = sum(S.accounts, a => accBal(a)), invs = sum(S.investments, i => invValue(i));
  const meses = monthsBetween(firstMonth(), refMonth()).slice(-12);
  const last3 = meses.slice(-3).map(([y, m]) => totals(periodRange({ mode: 'M', y, m })));
  const avgG = last3.length ? sum(last3, t => t.gas) / last3.length : 0;
  const cush = avgG > 0 ? cash / avgG : 0;
  const nwPts = meses.map(([y, m]) => { const [ey, em] = addMonths(y, m, 1); return liquid(monthStart(ey, em)); });
  const base = T.ing || 0;
  const rule = [['Fijos', T.fijo, .5, 'var(--c1)'], ['Ocio', T.ocio, .3, 'var(--c3)'], ['Inversión', T.inv, .2, 'var(--c4)']];
  mount(() => {
    lineChart($('#ch-nw'), { labels: meses.map(([y, m]) => MS[m] + ' ' + String(y).slice(2)), series: [{ name: 'Patrimonio líquido', color: css('--hero-line'), vals: nwPts, area: true }], h: 150, dark: true });
    barChart($('#ch-ig'), { labels: meses.map(([y, m]) => MS[m]), series: [{ name: 'Ingresos', color: css('--c2'), vals: meses.map(([y, m]) => totals(periodRange({ mode: 'M', y, m })).ing) }, { name: 'Gastos', color: css('--c5'), vals: meses.map(([y, m]) => totals(periodRange({ mode: 'M', y, m })).gas) }], h: 190 });
    donut($('#ch-cat'), groupBy(movsIn(R, m => m.type === 'gasto'), m => m.cat), { center: 'Gastos' });
  });
  return topbar(S.settings.name ? 'Hola, ' + S.settings.name : 'Hola', 'Tu resumen', `${bellBtn()}<button class="iconbtn" data-act="hide" aria-label="Ocultar importes">${S.settings.hide ? I.eyeoff : I.eye}</button>`, `<button data-act="profile" aria-label="Tu perfil">${avatar()}</button>`) + `<main>
  <section class="hero split-hero"><div class="lbl">Patrimonio total</div><div class="big num">${eur(tot)}</div>
   <div class="row" style="gap:8px;flex-wrap:wrap"><span class="pill">${d >= 0 ? '▲' : '▼'} ${eur(d, { sign: 1 })} este mes</span><span class="sub">líquido ${eur(liq)}</span></div>
   <div class="split ${deu > 0 ? 'two' : ''}"><div><b class="num">${eur(cash)}</b><span>En cuentas</span></div><div><b class="num">${eur(invs)}</b><span>Inversiones</span></div><div><b class="num">${eur(bi)}</b><span>Bienes</span></div>${deu > 0 ? `<div><b class="num">−${eur(deu)}</b><span>Deudas</span></div>` : ''}</div>
   <div id="ch-nw" class="chart" style="margin-top:6px;--c:#fff"></div></section>
  ${pnav(P, 'home')}
  <div class="kpis s8"><div class="kpi"><div class="l">Ingresos</div><div class="v num pos">${eur(T.ing)}</div></div><div class="kpi"><div class="l">Gastos</div><div class="v num neg">${eur(T.gas)}</div></div><div class="kpi"><div class="l">Invertido</div><div class="v num">${eur(T.inv)}</div></div></div>
  <div class="card row between s4"><div><div class="muted sm">Balance del periodo</div><div style="font-size:22px;font-weight:800" class="num ${T.bal >= 0 ? 'pos' : 'neg'}">${eur(T.bal, { sign: 1 })}</div></div><div class="sm muted" style="text-align:right">Ingresos − gastos<br>− inversión</div></div>
  ${budgetCard(R)}${cmpH}
  <div class="card ${cmpH ? 's12' : ''}"><h2>Regla 50 / 30 / 20</h2><div class="list" style="gap:14px">${rule.map(([n, v, t, c]) => { const real = base > 0 ? v / base : 0; return `<div><div class="row between sm"><b>${n}</b><span class="num"><b>${pct(real)}</b> <span class="muted">de ${Math.round(t * 100)} % · ${eur(v)}</span></span></div><div class="bar" style="margin-top:6px"><i style="width:${Math.min(100, real * 100)}%;background:${c}"></i><u style="left:${t * 100}%"></u></div></div>`; }).join('')}</div><div class="hint" style="margin-top:10px">La marca vertical es el objetivo teórico sobre tus ingresos del periodo.</div></div>
  <div class="card s7"><h2>Ingresos y gastos por mes</h2><div id="ch-ig" class="chart"></div></div>
  <div class="card s5"><h2>Gastos por categoría · ${esc(R.label)}</h2><div id="ch-cat" class="chart"></div></div>
  ${upcomingCard()}${goalsCard()}${forecastCard(P)}
  <div class="card row between"><div><div class="muted sm">Colchón de seguridad</div><div style="font-size:22px;font-weight:800" class="num">${cush.toFixed(1).replace('.', ',')} meses</div></div><div class="sm muted" style="text-align:right">Efectivo en cuentas ÷<br>gasto medio (3 meses)</div></div>
  </main>`;
}

/* ---------- MOVIMIENTOS ---------- */
function viewMov() {
  const P = UI.mov, R = periodRange(P);
  let ms = movsIn(R, null, true);
  const tp = P.type; if (tp !== 'todo') ms = ms.filter(m => m.type === tp);
  const q = P.q.trim().toLowerCase();
  if (q) ms = ms.filter(m => (movTitle(m) + ' ' + movSub(m) + ' ' + m.note + tagTxt(m)).toLowerCase().includes(q));
  const cms = ms.filter(m => !m.nc);
  const tot = sum(cms, m => m.type === 'inversion' ? netContrib(m) : (m.type === 'traspaso' ? 0 : m.amount));
  const color = { gasto: 'var(--neg)', ingreso: 'var(--pos)', inversion: 'var(--fg)', todo: 'var(--fg)' }[tp];
  const sgn = { gasto: '−', ingreso: '+', inversion: '', todo: '' }[tp];
  const groups = {}; ms.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).forEach(m => (groups[m.date] = groups[m.date] || []).push(m));
  const mo = monthsBetween([R.y, R.m0], addMonths(R.y, R.m0, R.months - 1));
  mount(() => {
    if ($('#mv-bar')) barChart($('#mv-bar'), { labels: mo.map(([y, m]) => MS[m]), series: [{ name: { gasto: 'Gastos', ingreso: 'Ingresos', inversion: 'Inversión' }[tp], color: tp === 'gasto' ? css('--c5') : tp === 'ingreso' ? css('--c2') : css('--c4'), vals: mo.map(([y, m]) => sum(cms.filter(x => x.date.slice(0, 7) === y + '-' + p2(m + 1)), x => x.type === 'inversion' ? netContrib(x) : x.amount)) }], h: 150 });
    if ($('#mv-don')) donut($('#mv-don'), groupBy(cms, m => m.type === 'inversion' ? movTitle(m) : m.cat, m => m.type === 'inversion' ? netContrib(m) : m.amount), { center: { gasto: 'Gastos', ingreso: 'Ingresos', inversion: 'Inversión' }[tp] });
  });
  const dayHtml = Object.keys(groups).map(d => `<div class="day">${esc(dayLabel(d))}</div><div class="card" style="padding:4px 14px"><div class="list">${groups[d].map(m => {
    const out = m.type === 'gasto' || (m.type === 'inversion' && m.cat !== 'Reembolso'); const cl = m.type === 'ingreso' || (m.type === 'inversion' && m.cat === 'Reembolso') ? 'pos' : m.type === 'gasto' ? 'neg' : '';
    return `<button class="item" data-act="editMov" data-id="${m.id}" ${m.nc ? 'style="opacity:.55"' : ''}>${movIcon(m)}<span class="grow"><div class="t">${esc(movTitle(m))}</div><div class="s">${m.att ? svgI('camera', 13) + ' ' : ''}${esc(movSub(m) + tagTxt(m))}${m.nc ? ' · <b>No computable</b>' : ''}</div></span><span class="a num ${cl}">${m.type === 'traspaso' ? '' : out ? '−' : '+'}${eur(m.amount)}</span></button>`; }).join('')}</div></div>`).join('');
  return topbar('Movimientos', 'Gastos, ingresos e inversión') + `<main>${pnav(P, 'mov')}
  <div class="seg">${[['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['inversion', 'Inversión'], ['todo', 'Todo']].map(([k, l]) => `<button class="${tp === k ? 'on' : ''}" data-act="movType" data-v="${k}">${l}</button>`).join('')}</div>
  ${tp === 'todo' ? (() => { const T = totals(R); return `<div class="kpis"><div class="kpi"><div class="l">Ingresos</div><div class="v num pos">${eur(T.ing)}</div></div><div class="kpi"><div class="l">Gastos</div><div class="v num neg">${eur(T.gas)}</div></div><div class="kpi"><div class="l">Invertido</div><div class="v num">${eur(T.inv)}</div></div></div>`; })() :
      `<div class="card"><div class="muted sm">Total ${{ gasto: 'gastado', ingreso: 'ingresado', inversion: 'invertido' }[tp]}</div><div style="font-size:30px;font-weight:800;color:${color}" class="num">${sgn}${eur(tot)}</div>${R.months > 1 ? '<div id="mv-bar" class="chart" style="margin-top:8px"></div>' : ''}<div id="mv-don" class="chart" style="margin-top:12px"></div></div>`}
  <div class="mv-list"><input class="inp" id="q" type="search" placeholder="Buscar movimiento, nota o cuenta" value="${esc(P.q)}" data-in="movq" aria-label="Buscar">${tagBar(P.q)}
  ${dayHtml || `<div class="card">${q ? emptyBox('tag', 'Sin resultados', 'Prueba con otra palabra u otro periodo.') : emptyBox('cart', 'Nada en este periodo', 'Apunta un movimiento o importa los de tu banco.', 'newMov', 'Añadir movimiento')}</div>`}</div></main>`;
}

/* ---------- INVERSIONES ---------- */
const RANGES = { M1: ['1M', 1], M3: ['3M', 3], M6: ['6M', 6], A1: ['1A', 12], T: ['Total', 0] };
function viewInv() {
  const end = refEnd(); const [ry, rm] = refMonth();
  const k = UI.inv.range, n = RANGES[k][1];
  const from = n ? monthStart(...addMonths(ry, rm, -(n - 1))) : '0000-00-00';
  const rows = S.investments.map(inv => {
    const v = invValue(inv, end), inv$ = invInvested(inv, end), g = invGain(inv, from, end), tg = v - inv$;
    return { inv, v, inv$, g, tg };
  });
  const V = sum(rows, r => r.v), Iv = sum(rows, r => r.inv$), TG = V - Iv;
  const PG = n ? sum(rows, r => r.g.gain) : TG, PB = n ? sum(rows, r => r.g.v0 + Math.max(0, r.g.flows)) : Iv;
  const ms = monthsBetween(n ? addMonths(ry, rm, -n) : firstMonth(), [ry, rm]);
  const vals = ms.map(([y, m]) => { const [ey, em] = addMonths(y, m, 1), e = monthStart(ey, em); return [sum(S.investments, i => invValue(i, e)), sum(S.investments, i => invInvested(i, e))]; });
  mount(() => lineChart($('#ch-inv'), { labels: ms.map(([y, m]) => MS[m] + ' ' + String(y).slice(2)), series: [{ name: 'Valor', color: css('--c2'), vals: vals.map(x => x[0]), area: true }, { name: 'Aportado', color: css('--muted'), vals: vals.map(x => x[1]), dash: true }], h: 190 }));
  const plats = [...new Set(rows.map(r => r.inv.platform))];
  const m0 = monthStart(ry, rm), pend = S.investments.filter(i => i.start < end && !S.snapshots.some(x => x.inv === i.id && x.date >= m0 && x.date < end)).length;
  return topbar('Inversiones', 'Cartera y rentabilidad', `<button class="iconbtn" data-act="newInv" aria-label="Añadir inversión">${I.plus}</button>`) + `<main>
  <section class="hero"><div class="lbl">Valor de la cartera</div><div class="big num">${eur(V)}</div>
   <div class="row" style="gap:8px;flex-wrap:wrap"><span class="pill">${TG >= 0 ? '▲' : '▼'} ${eur(TG, { sign: 1 })} · ${pct(Iv > 0 ? TG / Iv : 0, { sign: 1 })} total</span></div>
   <div class="split"><div><b class="num">${eur(Iv)}</b><span>Aportado</span></div><div><b class="num">${eur(PG, { sign: 1 })}</b><span>Ganancia ${RANGES[k][0] === 'Total' ? 'total' : 'últimos ' + RANGES[k][0]}</span></div><div><b class="num">${pct(PB > 0 ? PG / PB : 0, { sign: 1 })}</b><span>Rentabilidad</span></div></div><div style="height:8px"></div></section>
  <div class="card row between"><div><b>Valores de ${MONTHS[rm]}</b><div class="hint">${pend ? 'Faltan ' + pend + ' por actualizar' : 'Todos al día'}</div></div><button class="btn sm" data-act="monthVals">Actualizar valores</button></div>
  <div class="chips">${Object.entries(RANGES).map(([kk, [l]]) => `<button class="chip ${k === kk ? 'on' : ''}" data-act="invRange" data-v="${kk}">${l}</button>`).join('')}</div>
  <div class="card s12"><h2>Valor frente a aportado</h2><div id="ch-inv" class="chart"></div></div>
  ${S.investments.length ? '' : `<div class="card s12">${emptyBox('chart', 'Aún no tienes inversiones', 'Añade fondos, acciones o tu plan de pensiones y sigue cuánto ganas.', 'newInv', 'Añadir inversión')}</div>`}
  ${plats.map(pl => { const rs = rows.filter(r => r.inv.platform === pl); const pv = sum(rs, r => r.v), pi = sum(rs, r => r.inv$);
    return `<div class="card"><div class="row between" style="margin-bottom:4px"><div><b>${esc(pl)}</b><div class="xs muted">${rs.length} producto${rs.length > 1 ? 's' : ''}</div></div><div style="text-align:right"><b class="num">${eur(pv)}</b><div>${gainBadge(pv - pi, pi)}</div></div></div><div class="list">${rs.map(r => `<button class="item" data-act="invDetail" data-id="${r.inv.id}">${invIcon(r.inv)}<span class="grow"><div class="t">${esc(r.inv.name)}</div><div class="s">${esc(r.inv.kind)} · ${RANGES[k][0]}: <span class="${r.g.gain >= 0 ? 'pos' : 'neg'}">${eur(r.g.gain, { sign: 1 })}</span></div></span>${spark(r.inv)}<span class="a"><div class="num">${eur(r.v)}</div>${gainBadge(r.tg, r.inv$)}</span></button>`).join('')}</div></div>`; }).join('')}
  </main>`;
}

/* ---------- INFORMES ---------- */
const KINDS = { gasto: 'Gastos', ingreso: 'Ingresos', inversion: 'Inversión aportada', resumen: 'Resumen mensual', patrimonio: 'Patrimonio', rentabilidad: 'Rentabilidad' };
const BYS = { cat: 'Categoría', month: 'Mes', acc: 'Cuenta', group: 'Fijo / ocio' };
const PRESETS = [
  ['Gastos por categoría', { kind: 'gasto', by: 'cat', chart: 'donut' }], ['Ingresos por origen', { kind: 'ingreso', by: 'cat', chart: 'donut' }],
  ['Resumen mensual', { kind: 'resumen', by: 'month', chart: 'bar' }], ['Evolución del patrimonio', { kind: 'patrimonio', by: 'month', chart: 'line' }],
  ['Rentabilidad por inversión', { kind: 'rentabilidad', by: 'cat', chart: 'bar' }], ['Gasto fijo vs ocio', { kind: 'gasto', by: 'group', chart: 'donut' }]];
function reportRange(R) {
  if (R.mode === 'ALL') return { from: '0000', to: '9999', label: 'Todo el histórico' };
  if (R.mode === 'CUSTOM') return { from: R.from, to: R.to > R.from ? (() => { const [y, m, d] = R.to.split('-').map(Number); const dt = new Date(y, m - 1, d + 1); return ymd(dt.getFullYear(), dt.getMonth(), dt.getDate()); })() : R.from, label: R.from + ' → ' + R.to };
  return periodRange(R);
}
function buildReport(R) {
  const rg = reportRange(R), rk = R.kind;
  const mlist = () => { const a = rg.from < '1000' ? firstMonth() : [Number(rg.from.slice(0, 4)), Number(rg.from.slice(5, 7)) - 1]; const lastIn = R.mode === 'CUSTOM' ? [Number(R.to.slice(0, 4)), Number(R.to.slice(5, 7)) - 1] : rg.to > '9990' ? refMonth() : addMonths(Number(rg.to.slice(0, 4)), Number(rg.to.slice(5, 7)) - 1, -1); const rm = refMonth(); return monthsBetween(a, (lastIn[0] * 12 + lastIn[1] > rm[0] * 12 + rm[1]) ? rm : lastIn); };
  const mkey = ([y, m]) => { const r0 = periodRange({ mode: 'M', y, m }); return { key: y + '-' + p2(m + 1), label: MS[m] + ' ' + String(y).slice(2), r: { from: r0.from > rg.from ? r0.from : rg.from, to: r0.to < rg.to ? r0.to : rg.to } }; };
  let head, rows, chart;
  if (rk === 'resumen') {
    head = ['Mes', 'Ingresos', 'Gastos', 'Inversión', 'Balance'];
    rows = mlist().map(mkey).map(o => { const t = totals(o.r); return [o.label, t.ing, t.gas, t.inv, t.bal]; });
    chart = { labels: rows.map(r => r[0]), series: [['Ingresos', 1, '--c2'], ['Gastos', 2, '--c5'], ['Inversión', 3, '--c4']].map(([n, i, c]) => ({ name: n, color: css(c), vals: rows.map(r => r[i]) })) };
  } else if (rk === 'patrimonio') {
    const hd = S.debts.length ? 1 : 0; head = ['Mes', 'Cuentas', 'Inversiones', 'Bienes', ...(hd ? ['Deudas'] : []), 'Total'];
    rows = mlist().map(mkey).map(o => { const e = o.r.to; const c = sum(S.accounts, a => accBal(a, e)), i = sum(S.investments, x => invValue(x, e)), b = bienes(); const de = deudas(e); return hd ? [o.label, c, i, b, -de, c + i + b - de] : [o.label, c, i, b, c + i + b]; });
    chart = { labels: rows.map(r => r[0]), series: [['Total', 4 + hd, '--c1'], ['Cuentas', 1, '--c2'], ['Inversiones', 2, '--c4']].map(([n, i, c]) => ({ name: n, color: css(c), vals: rows.map(r => r[i]), area: i === 4 + hd })) };
  } else if (rk === 'rentabilidad') {
    head = ['Inversión', 'Valor inicial', 'Aportado', 'Valor final', 'Ganancia', '%'];
    const to = rg.to > '9990' ? refEnd() : rg.to;
    rows = S.investments.map(inv => { const g = invGain(inv, rg.from < '1000' ? '0000' : rg.from, to); const base = g.v0 + Math.max(0, g.flows); return [inv.name, g.v0, g.flows, g.v1, g.gain, base > 0 ? g.gain / base : 0]; }).sort((a, b) => b[4] - a[4]);
    chart = { labels: rows.map(r => r[0]), series: [{ name: 'Ganancia', color: css('--c2'), vals: rows.map(r => r[4]) }] };
  } else {
    const ms = movsIn(rg, m => m.type === rk);
    const val = m => rk === 'inversion' ? netContrib(m) : m.amount;
    const by = R.by === 'group' && rk !== 'gasto' ? 'cat' : R.by;
    const keyf = { cat: m => rk === 'inversion' ? movTitle(m) : m.cat, month: m => m.date.slice(0, 7), acc: m => (accById(m.acc) || { name: 'Sin cuenta' }).name, group: m => m.group === 'ocio' ? 'Ocio' : 'Fijos' }[by];
    let g = groupBy(ms, keyf, val);
    if (by === 'month') { g.sort((a, b) => a.label.localeCompare(b.label)); g.forEach(x => { const [y, m] = x.label.split('-').map(Number); x.label = MS[m - 1] + ' ' + String(y).slice(2); }); }
    const tot = sum(g, x => x.value) || 1;
    head = [BYS[by], 'Total', '%', 'Nº'];
    rows = g.map(x => [x.label, x.value, x.value / tot, x.count]);
    chart = { labels: g.map(x => x.label), series: [{ name: KINDS[rk], color: rk === 'gasto' ? css('--c5') : rk === 'ingreso' ? css('--c2') : css('--c4'), vals: g.map(x => x.value) }], donut: g };
  }
  return { head, rows, chart, rg };
}
const fmtCell = (v, j, kind) => {
  if (typeof v === 'string') return esc(v);
  if (['gasto', 'ingreso', 'inversion'].includes(kind)) return j === 1 ? eur(v) : j === 2 ? pct(v) : String(v);
  if (kind === 'rentabilidad' && j === 5) return pct(v, { sign: 1 });
  return eur(v);
};
function viewRep() {
  const R = UI.rep, rep = buildReport(R);
  const ownBy = ['gasto', 'ingreso', 'inversion'].includes(R.kind);
  const tot = ownBy ? sum(rep.rows, r => r[1]) : null;
  const canDonut = ownBy && R.by !== 'month';
  const chartType = R.chart === 'donut' && !canDonut ? 'bar' : (R.chart === 'line' && !(R.kind === 'patrimonio' || R.kind === 'resumen' || (ownBy && R.by === 'month')) ? 'bar' : R.chart);
  mount(() => {
    const h = $('#rp-ch'); if (!h) return;
    if (!rep.rows.length) { h.innerHTML = emptyBox('chart', 'Sin datos', 'No hay nada para esos filtros. Prueba con otro periodo.'); return; }
    if (chartType === 'donut') donut(h, rep.chart.donut.map(x => ({ label: x.label, value: x.value, count: x.count })), { center: KINDS[R.kind] });
    else if (chartType === 'line') lineChart(h, { ...rep.chart, h: 200 });
    else barChart(h, { ...rep.chart, h: 210 });
  });
  const sel = (id, opts, cur, w) => `<div class="field"><label for="${id}">${w}</label><select class="inp" id="${id}" data-in="${id}">${Object.entries(opts).map(([k, l]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
  return topbar('Informes', 'Pide los datos que quieras') + `<main>
  <div class="chips">${PRESETS.map(([l], i) => `<button class="chip" data-act="preset" data-v="${i}">${l}</button>`).join('')}</div>
  <div class="card s4" style="display:flex;flex-direction:column;gap:12px"><div class="grid2">${sel('rp-kind', KINDS, R.kind, 'Datos')}${ownBy ? sel('rp-by', BYS, R.by === 'group' && R.kind !== 'gasto' ? 'cat' : R.by, 'Agrupar por') : '<div></div>'}</div>
   <div class="grid2">${sel('rp-mode', { M: 'Mes', T: 'Trimestre', S: 'Semestre', A: 'Año', ALL: 'Todo', CUSTOM: 'Fechas' }, R.mode, 'Periodo')}${sel('rp-chart', { bar: 'Barras', line: 'Líneas', donut: 'Anillo' }, chartType, 'Gráfico')}</div>
   ${['M', 'T', 'S', 'A'].includes(R.mode) ? pnav(R, 'rep').replace(/<div class="seg"[\s\S]*$/, '') : ''}
   ${R.mode === 'CUSTOM' ? `<div class="grid2"><div class="field"><label for="rp-from">Desde</label><input class="inp" id="rp-from" type="date" value="${R.from}" data-in="rp-from"></div><div class="field"><label for="rp-to">Hasta</label><input class="inp" id="rp-to" type="date" value="${R.to}" data-in="rp-to"></div></div>` : ''}</div>
  <div class="card s8"><h2>${esc(KINDS[R.kind])} · ${esc(rep.rg.label)}</h2>${tot !== null ? `<div style="font-size:26px;font-weight:800" class="num">${eur(tot)}</div>` : ''}<div id="rp-ch" class="chart" style="margin-top:10px"></div></div>
  <div class="card s12"><div class="scroll-x"><table class="t"><thead><tr>${rep.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rep.rows.map(r => `<tr>${r.map((v, j) => `<td class="num">${fmtCell(v, j, R.kind)}</td>`).join('')}</tr>`).join('')}</tbody>${tot !== null ? `<tfoot><tr><td>Total</td><td class="num">${eur(tot)}</td><td></td><td class="num">${sum(rep.rows, r => r[3])}</td></tr></tfoot>` : ''}</table></div>
   <div class="row" style="gap:10px;margin-top:14px"><button class="btn grow" data-act="repCopy">Copiar CSV</button></div></div></main>`;
}
function reportCSV() {
  const rep = buildReport(UI.rep); const q = v => '"' + String(v).replace(/"/g, '""') + '"';
  const money = j => ['gasto', 'ingreso', 'inversion'].includes(UI.rep.kind) ? j === 1 : !(UI.rep.kind === 'rentabilidad' && j === 5);
  const cell = (v, j) => typeof v === 'number' ? (money(j) ? fmtIn(v) : String(Math.round(v * 1e4) / 1e4).replace('.', ',')) : q(v);
  return [rep.head.map(q).join(';'), ...rep.rows.map(r => r.map(cell).join(';'))].join('\n');
}

/* ---------- CUENTAS ---------- */
function viewCuentas() {
  const cash = sum(S.accounts, a => accBal(a)), invs = sum(S.investments, i => invValue(i)), bi = bienes();
  return topbar('Mi dinero', 'Bancos, fondos y ajustes') + `<main>
  <section class="hero"><div class="lbl">Patrimonio total</div><div class="big num">${eur(cash + invs + bi - deudas())}</div><div class="sub">Cuentas + inversiones + bienes${S.debts.length ? ' − deudas' : ''}</div><div style="height:6px"></div></section>
  <div class="card"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Bancos y cuentas</h2><button class="btn sm" data-act="newAcc">${I.plus.replace('<svg', '<svg width="15" height="15"')} Añadir</button></div><div class="list">${S.accounts.map(a => `<button class="item" data-act="editAcc" data-id="${a.id}">${accIcon(a)}<span class="grow"><div class="t">${esc(a.name)}</div><div class="s">${esc(a.kind || 'Cuenta')}</div></span><span class="a num ${accBal(a) < 0 ? 'neg' : ''}">${eur(accBal(a))}</span></button>`).join('') || emptyBox('bank', 'Añade tu primer banco', 'Con su saldo actual ya puedes empezar.')}</div></div>
  <div class="card"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Fondos e inversiones</h2><button class="btn sm" data-act="newInv">${I.plus.replace('<svg', '<svg width="15" height="15"')} Añadir</button></div><div class="list">${S.investments.map(i => `<button class="item" data-act="invDetail" data-id="${i.id}">${invIcon(i)}<span class="grow"><div class="t">${esc(i.name)}</div><div class="s">${esc(i.platform)}</div></span><span class="a num">${eur(invValue(i))}</span></button>`).join('') || '<div class="hint">Fondos, acciones, planes de pensiones…</div>'}</div></div>
  <div class="card"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Bienes</h2><button class="btn sm" data-act="newAsset">${I.plus.replace('<svg', '<svg width="15" height="15"')} Añadir</button></div><div class="list">${S.assets.map(a => `<button class="item" data-act="editAsset" data-id="${a.id}">${assetIcon(a)}<span class="grow"><div class="t">${esc(a.name)}</div><div class="s">${esc(a.kind)}</div></span><span class="a num">${eur(a.value)}</span></button>`).join('') || '<div class="hint">Casa, coche u otras cosas de valor.</div>'}</div></div>
  ${debtsCard()}
  ${planCard()}
  <div class="card"><h2>Categorías</h2><div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn ghost sm" data-act="manageCats">Gestionar categorías</button></div></div>
  <div class="card" style="display:flex;flex-direction:column;gap:12px"><h2 style="margin:0">Ajustes</h2>
   <div><div class="sm muted" style="margin-bottom:6px">Apariencia</div><div class="seg">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([k, l]) => `<button class="${S.settings.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}">${l}</button>`).join('')}</div></div>
   ${lookPicker()}
   <button class="item" data-act="profile" style="padding:4px 0">${avatar()}<span class="grow"><div class="t">${esc(S.settings.name || 'Tu nombre')}</div><div class="s">Foto y nombre</div></span><span class="muted" style="width:18px">${I.right}</span></button>
   <div class="row between"><span>Ocultar importes</span><button class="chip ${S.settings.hide ? 'on' : ''}" data-act="hide">${S.settings.hide ? 'Activado' : 'Desactivado'}</button></div></div>
  <div class="card"><div class="row between"><div><b>Bloqueo de la app</b><div class="hint">Face ID o huella, con PIN de respaldo</div></div><button class="chip ${S.settings.lock ? 'on' : ''}" data-act="lockToggle">${S.settings.lock ? 'Activado' : 'Desactivado'}</button></div></div>
  <div class="card" style="display:flex;flex-direction:column;gap:10px"><h2 style="margin:0">Copia de seguridad</h2><div class="hint">Tus datos se guardan en tu cuenta y se comparten entre tu móvil y tu ordenador. Exporta una copia de vez en cuando por si acaso.</div><div class="row between"><span class="sm muted">Estado</span><b class="sm" id="syncl">${syncLabel()}</b></div>
   <div class="row" style="gap:10px"><button class="btn ghost grow" data-act="exportData">Exportar</button><button class="btn ghost grow" data-act="importData">Importar</button></div>
</div>
  ${accountCard()}</main>`;
}

/* ---------- router ---------- */
const TABS = [['home', 'Inicio', I.home, viewHome], ['mov', 'Movimientos', I.list, viewMov], ['inv', 'Inversiones', I.inv, viewInv], ['rep', 'Informes', I.rep, viewRep], ['wal', 'Mi dinero', I.wal, viewCuentas]];
function render(keepScroll) {
  const y = window.scrollY; mounts = [];
  const t = TABS.find(x => x[0] === UI.tab);
  const act = document.activeElement && document.activeElement.id;
  const pos = act && document.activeElement.selectionStart;
  document.body.dataset.tab = UI.tab;
  $('#view').innerHTML = t[3]();
  $('#nav').innerHTML = TABS.map(([k, l, ic]) => `<button class="${k === UI.tab ? 'on' : ''}" data-act="tab" data-v="${k}" aria-label="${l}">${ic}${l}</button>`).join('') + `<button class="nav-user" data-act="profile" aria-label="Tu perfil">${avatar()}<span class="cut">${esc(S.settings.name || 'Tu perfil')}</span></button>`;
  mounts.forEach(f => f());
  if (keepScroll) window.scrollTo(0, y);
  if (act === 'q') { const e = $('#q'); if (e) { e.focus(); e.setSelectionRange(pos, pos); } }
}

/* ===== Bloqueo (Face ID / huella con PIN de respaldo) y bienvenida ===== */
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let lockedAt = 0, failN = 0, lockUntil = 0, entered = '';
const canBio = () => !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && window.isSecureContext);
async function pinHash(pin, salt) { const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)); return b64(d); }
async function bioRegister() {
  const cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Finanzas' }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'finanzas', displayName: S.settings.name || 'Finanzas' }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, timeout: 60000, attestation: 'none' } });
  return b64(cred.rawId);
}
async function bioCheck(id) {
  const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64(id), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
  return !!a;
}
function lockHtml() {
  const L = S.settings.lock, key = k => `<button data-act="lkey" data-v="${k}" aria-label="${k === 'b' ? 'Borrar' : k}">${k === 'b' ? '⌫' : k}</button>`;
  return `<div class="lk"><div class="lk-t">Finanzas</div><div class="lk-s" id="lmsg">Introduce tu PIN</div><div class="lk-dots" id="ldots">${Array.from({ length: L.len }, (_, i) => `<i class="${i < entered.length ? 'on' : ''}"></i>`).join('')}</div>
  <div class="pad lk-pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', L.cred ? 'F' : '', '0', 'b'].map(k => k === 'F' ? '<button data-act="lbio" aria-label="Usar Face ID o huella">◉</button>' : k === '' ? '<span></span>' : key(k)).join('')}</div>${L.cred ? '<button class="lk-bio" data-act="lbio">Usar Face ID / huella</button>' : ''}</div>`;
}
function showLock() {
  if ($('#lock') || !S.settings.lock) return;
  entered = ''; const d = document.createElement('div'); d.id = 'lock'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'App bloqueada'); d.innerHTML = lockHtml();
  document.body.appendChild(d); document.body.style.overflow = 'hidden';
  if (S.settings.lock.cred) setTimeout(() => lockBio(true), 350);
}
function unlock() { const d = $('#lock'); if (d) d.remove(); document.body.style.overflow = ''; failN = 0; entered = ''; render(true); runPending(); if (SY.ready) maybeWelcome(); }
async function lockBio(auto) {
  const L = S.settings.lock; if (!L || !L.cred) return;
  try { if (await bioCheck(L.cred)) unlock(); } catch (e) { if (!auto) { const m = $('#lmsg'); if (m) m.textContent = 'No se pudo verificar. Usa tu PIN.'; } }
}
async function lockKey(k) {
  const L = S.settings.lock; if (!L) return; const m = $('#lmsg');
  if (Date.now() < lockUntil) { m.textContent = 'Espera unos segundos…'; return; }
  if (k === 'b') entered = entered.slice(0, -1); else if (entered.length < L.len) entered += k;
  $('#ldots').innerHTML = Array.from({ length: L.len }, (_, i) => `<i class="${i < entered.length ? 'on' : ''}"></i>`).join('');
  if (entered.length === L.len) {
    if (await pinHash(entered, L.salt) === L.pin) return unlock();
    failN++; entered = ''; $('#ldots').innerHTML = Array.from({ length: L.len }, () => '<i></i>').join('');
    if (failN >= 5) { lockUntil = Date.now() + 30000; failN = 0; m.textContent = 'Demasiados intentos. Espera 30 s.'; } else m.textContent = 'PIN incorrecto';
  }
}
function lockSetup() { FORM = { pin: '', bio: canBio() }; reopen(lockForm); }
function lockForm() {
  return (head('Activar bloqueo') + '<div class="hint">Se pedirá al abrir la app y tras 30 segundos en segundo plano. El PIN es el respaldo si Face ID falla.</div>' +
    `<div class="field"><label for="lp">PIN de 4 a 6 números</label><input class="inp" id="lp" type="password" inputmode="numeric" maxlength="6" autocomplete="off" data-f="pin" value="${esc(FORM.pin)}"></div>` +
    (canBio() ? `<div class="row between card" style="padding:12px 14px"><div><b>Face ID / huella</b><div class="hint">Usa el desbloqueo biométrico del móvil</div></div><button class="chip ${FORM.bio ? 'on' : ''}" data-act="lockBioTog">${FORM.bio ? 'Sí' : 'No'}</button></div>` : '<div class="hint">Este navegador no ofrece Face ID aquí. Se usará solo el PIN.</div>') +
    '<button class="btn block" data-act="lockSave">Activar bloqueo</button>');
}
async function lockSave() {
  if (!/^\d{4,6}$/.test(FORM.pin || '')) return toast('El PIN debe tener 4 a 6 números');
  const salt = b64(crypto.getRandomValues(new Uint8Array(12))); const L = { salt, len: FORM.pin.length, pin: await pinHash(FORM.pin, salt), cred: null };
  let msg = 'Bloqueo activado';
  if (FORM.bio && canBio()) { try { L.cred = await bioRegister(); msg = 'Bloqueo con Face ID activado'; } catch (e) { msg = 'Activado solo con PIN: no se pudo registrar Face ID'; } }
  S.settings.lock = L; save(); closeSheet(); toast(msg);
}
function lockOff() { reopen(() => head('Bloqueo de la app') + '<div class="hint">¿Quieres quitar el bloqueo? Cualquiera con tu móvil desbloqueado podrá abrir la app.</div><button class="btn danger block" data-act="lockDisable">Desactivar bloqueo</button>'); }
function welcome() {
  FORM = { name: '', bank: '', bal: '' };
  reopen(() => '<div style="padding-top:18px"><h3 style="font-size:26px">Bienvenido</h3><div class="hint" style="margin-top:6px">Configura tu app en un minuto. Podrás cambiarlo cuando quieras.</div></div>' + field('w1', '¿Cómo te llamas?', FORM.name, { f: 'name' }) + field('w2', 'Tu banco principal', FORM.bank, { f: 'bank', ph: 'Ej. BBVA' }) + field('w3', 'Saldo actual (€)', FORM.bal, { f: 'bal', mode: 'decimal' }) + '<button class="btn block" data-act="welcomeSave">Empezar</button>', true);
}
function welcomeSave() {
  S.settings.name = FORM.name.trim(); if (FORM.bank.trim()) S.accounts.push({ id: uid('a'), name: FORM.bank.trim(), kind: 'Cuenta', opening: num2(FORM.bal) });
  S.fresh = false; save(); closeSheet(); toast('Todo listo');
}

/* ===== Inversiones: ficha por producto y valores del mes (como las hojas mensuales del Excel) ===== */
let DET = { id: '', range: 'A', del: false, open: false };
let MV = { y: 0, m: 0, set: false };
const nextDayKey = d => d + '~';
function monthEndDate(y, m) { const last = new Date(y, m + 1, 0).getDate(); const d = ymd(y, m, last); return d > todayStr() && todayStr() >= monthStart(y, m) ? todayStr() : d; }
function invMonthRows(inv, ms) {
  return ms.map(([y, m]) => {
    const s = monthStart(y, m), [ey, em] = addMonths(y, m, 1), e = monthStart(ey, em), g = invGain(inv, s, e);
    const snap = S.snapshots.filter(x => x.inv === inv.id && x.date >= s && x.date < e).sort((a, b) => b.date.localeCompare(a.date))[0];
    return { y, m, label: MS[m] + ' ' + String(y).slice(2), v: invValue(inv, e), inv: invInvested(inv, e), gain: g.gain, pct: g.v0 > 0 ? g.gain / g.v0 : null, flows: g.flows, date: snap ? snap.date : monthEndDate(y, m), has: !!snap };
  });
}
function invStartMonths(inv) {
  const [fy, fm] = firstMonth(); const sy = Number(inv.start.slice(0, 4)), sm = Number(inv.start.slice(5, 7)) - 1;
  const a = (sy * 12 + sm > fy * 12 + fm) ? [sy, sm] : [fy, fm];
  return monthsBetween(a, refMonth());
}
function invDetail(id) {
  const inv = invById(id); if (!inv) return closeSheet();
  DET.id = id; const end = refEnd(), [ry, rm] = refMonth();
  const v = invValue(inv, end), ii = invInvested(inv, end), g = v - ii;
  const yg = invGain(inv, monthStart(ry, 0), end);
  let ms = invStartMonths(inv); const yms = ms.filter(([y]) => y === ry);
  if (DET.range === 'A') ms = yms; else if (DET.range === 'S') ms = ms.slice(-6);
  const rows = invMonthRows(inv, ms);
  const shN = invShares(inv, end);
  const avg = yms.length ? yg.gain / yms.length : 0, ybase = yg.v0 + Math.max(0, yg.flows);
  const fn = () => head(inv.name) + `<div class="hint" style="margin-top:-8px;text-align:center">${esc(inv.platform)} · ${esc(inv.kind)}</div>
    <div class="grid2"><div class="kpi"><div class="l">Valor actual</div><div class="v num">${eur(v)}</div></div><div class="kpi"><div class="l">Aportado</div><div class="v num">${eur(ii)}</div></div>
    <div class="kpi"><div class="l">Ganancia total</div><div class="v num ${g >= 0 ? 'pos' : 'neg'}">${eur(g, { sign: 1 })}</div><div style="margin-top:4px">${gainBadge(g, ii)}</div></div>
    <div class="kpi"><div class="l">Ganancia ${ry}</div><div class="v num ${yg.gain >= 0 ? 'pos' : 'neg'}">${eur(yg.gain, { sign: 1 })}</div><div style="margin-top:4px">${gainBadge(yg.gain, ybase)}</div></div></div>
    ${shN > 0 ? `<div class="card" style="padding:12px 14px"><div class="grid2" style="gap:6px 10px"><div><div class="xs muted">Nº de acciones</div><b class="num">${shN.toLocaleString('es-ES', { maximumFractionDigits: 4 })}</b></div><div><div class="xs muted">Valor por acción</div><b class="num">${eur(v / shN)}</b></div><div><div class="xs muted">Precio medio de compra</div><b class="num">${eur(ii / shN)}</b></div><div><div class="xs muted">Crecimiento por acción</div><b class="num ${v >= ii ? 'pos' : 'neg'}">${pct(ii > 0 ? v / ii - 1 : 0, { sign: 1 })}</b></div></div></div>` : ''}
    <div class="card row between"><span class="muted sm">Ganancia media mensual ${ry}</span><b class="num ${avg >= 0 ? 'pos' : 'neg'}">${eur(avg, { sign: 1 })}</b></div>
    <div class="grid2"><button class="btn" data-act="updVal" data-id="${id}">Actualizar valor</button><button class="btn ghost" data-act="aportar" data-id="${id}">Registrar aportación</button></div>
    <div class="seg">${[['S', '6 meses'], ['A', 'Año ' + ry], ['T', 'Todo']].map(([k, l]) => `<button class="${DET.range === k ? 'on' : ''}" data-act="detRange" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="card"><h2>Valor frente a aportado</h2><div id="ds-ch" class="chart"></div></div>
    <div class="card"><h2>Ganancia de cada mes</h2><div id="ds-bar" class="chart"></div></div>
    <div class="card"><h2>Mes a mes</h2><div class="scroll-x"><table class="t"><thead><tr><th>Mes</th><th>Aportado</th><th>Valor</th><th>Ganancia</th><th>%</th></tr></thead><tbody>${rows.slice().reverse().map(r => `<tr data-act="editVal" data-id="${id}" data-d="${r.date}" style="cursor:pointer"><td>${r.label}${r.has ? '' : ' <span class="xs muted">· sin valor</span>'}</td><td class="num">${eur(r.inv)}</td><td class="num">${eur(r.v)}</td><td class="num ${r.gain >= 0 ? 'pos' : 'neg'}">${eur(r.gain, { sign: 1 })}</td><td class="num">${r.pct === null ? '—' : pct(r.pct, { sign: 1 })}</td></tr>`).join('')}</tbody></table></div><div class="hint" style="margin-top:8px">Toca un mes para escribir o corregir su valor.</div></div>
    <div class="grid2"><button class="btn ghost" data-act="editInv" data-id="${id}">Editar datos</button><button class="btn danger" data-act="delInv" data-id="${id}">${DET.del ? 'Confirmar borrado' : 'Eliminar'}</button></div>`;
  fn.mount = s => {
    lineChart(s.querySelector('#ds-ch'), { labels: rows.map(r => r.label), series: [{ name: 'Valor', color: css('--c2'), vals: rows.map(r => r.v), area: true }, { name: 'Aportado', color: css('--muted'), vals: rows.map(r => r.inv), dash: true }], h: 180 });
    barChart(s.querySelector('#ds-bar'), { labels: rows.map(r => MS[r.m]), series: [{ name: 'Ganancia', color: css('--c2'), vals: rows.map(r => r.gain) }], h: 160 });
  };
  reopen(fn, true);
}
function updValForm(id, date, after) {
  const inv = invById(id), d = date || todayStr();
  const ex = S.snapshots.find(x => x.inv === id && x.date === d);
  FORM = { id, date: d, val: fmtIn(invValue(inv, nextDayKey(d))), ex: !!ex };
  const amt = after ? after : 0;
  reopen(() => head('Actualizar valor') + `<div class="hint">${amt ? `Has registrado una aportación de ${eur(amt)} y el valor ya la incluye. Si ${esc(inv.name)} vale otra cantidad ahora, corrígela.` : `Escribe cuánto vale ${esc(inv.name)} en esa fecha. El valor sube con tus aportaciones hasta que lo corrijas; la ganancia descuenta lo aportado.`}</div>` + field('uv1', 'Fecha', FORM.date, { f: 'date', type: 'date' }) + field('uv2', 'Valor (€)', FORM.val, { f: 'val', mode: 'decimal' }) + '<button class="btn block" data-act="saveVal">Guardar</button>' + (FORM.ex ? '<button class="btn danger block" data-act="delVal">Borrar este valor</button>' : '') + (amt ? '<button class="btn ghost block" data-act="closeSheet">Omitir por ahora</button>' : ''));
}
function monthVals() {
  if (!MV.set) { [MV.y, MV.m] = refMonth(); MV.set = true; }
  reopen(monthValsForm, true);
}
function monthValsForm() {
  const s = monthStart(MV.y, MV.m), [ey, em] = addMonths(MV.y, MV.m, 1), e = monthStart(ey, em);
  const list = S.investments.filter(i => i.start < e);
  const rows = list.map(i => { const has = S.snapshots.some(x => x.inv === i.id && x.date >= s && x.date < e); return `<div class="field"><label for="mv-${i.id}">${esc(i.name)} <span class="xs">· ${esc(i.platform)}${has ? '' : ' · pendiente'}</span></label><input class="inp" id="mv-${i.id}" inputmode="decimal" value="${fmtIn(invValue(i, e))}"></div>`; }).join('');
  return head('Valores del mes') + `<div class="pnav"><button class="iconbtn" data-act="mvShift" data-d="-1" aria-label="Mes anterior">${I.left}</button><b>${MONTHS[MV.m]} ${MV.y}</b><button class="iconbtn" data-act="mvShift" data-d="1" aria-label="Mes siguiente">${I.right}</button></div>
    <div class="hint">Escribe cuánto vale hoy cada inversión. Las aportaciones suben el valor hasta que lo corrijas aquí.</div>${rows || '<div class="empty">Aún no hay inversiones.</div>'}${rows ? '<button class="btn block" data-act="mvSave">Guardar valores</button>' : ''}`;
}
function mvSave() {
  const s = monthStart(MV.y, MV.m), [ey, em] = addMonths(MV.y, MV.m, 1), e = monthStart(ey, em), d = monthEndDate(MV.y, MV.m);
  let n = 0;
  S.investments.filter(i => i.start < e).forEach(i => {
    const el = document.getElementById('mv-' + i.id); if (!el || el.value.trim() === '') return;
    S.snapshots = S.snapshots.filter(x => !(x.inv === i.id && x.date >= s && x.date < e));
    S.snapshots.push({ inv: i.id, date: d < i.start ? i.start : d, value: num2(el.value) }); n++;
  });
  save(); jumpTo(d); closeSheet(); toast(n + ' valores guardados');
}
function spark(inv) {
  const ms = invStartMonths(inv).slice(-9); if (ms.length < 2) return '';
  const vals = ms.map(([y, m]) => { const [ey, em] = addMonths(y, m, 1); return invValue(inv, monthStart(ey, em)); });
  const mn = Math.min(...vals), mx = Math.max(...vals), sp = mx - mn || 1;
  const pts = vals.map((x, i) => `${(i * 52 / (vals.length - 1)).toFixed(1)},${(20 - (x - mn) / sp * 18).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 52 22" width="52" height="22" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${vals[vals.length - 1] >= vals[0] ? 'var(--pos)' : 'var(--neg)'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/* ===== Hojas (formularios), acciones y arranque ===== */
let FORM = {}, SHEETFN = null;
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
function sheet(html, full) {
  const had = !!$('#sheetwrap');
  closeSheet(true);
  const d = document.createElement('div'); d.id = 'sheetwrap';
  d.innerHTML = `<div class="scrim" data-act="closeSheet"></div><div class="sheet ${full ? 'full' : ''} ${had ? '' : 'anim'}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(d); document.body.style.overflow = 'hidden';
  return d.querySelector('.sheet');
}
function closeSheet(silent) { const d = $('#sheetwrap'); if (d) d.remove(); document.body.style.overflow = ''; if (!silent) { SHEETFN = null; DET.open = false; render(true); } }
function reopen(fn, full) { const keep = $('#sheetwrap .sheet'); const sc = keep ? keep.scrollTop : 0; SHEETFN = fn; const h = fn(); const s = sheet(h, full); s.scrollTop = sc; if (SHEETFN === fn && fn.mount) fn.mount(s); }
function copyText(t, ok = 'Copiado') {
  const fb = () => { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast(ok); } catch (e) { toast('Selecciona y copia el texto'); } ta.remove(); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => toast(ok)).catch(fb); else fb();
}
function download(name, text, type) {
  try { const u = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('Archivo descargado'); }
  catch (e) { copyText(text, 'Copiado al portapapeles'); }
}
const head = (title, extra = '') => `<div class="row between"><button class="iconbtn" data-act="closeSheet" aria-label="Cerrar">${I.x}</button><h3>${esc(title)}</h3><div style="min-width:38px">${extra}</div></div>`;
const field = (id, label, val, o = {}) => `<div class="field"><label for="${id}">${label}</label><input class="inp" id="${id}" data-f="${o.f || id}" value="${esc(val)}" ${o.type ? `type="${o.type}"` : ''} ${o.ph ? `placeholder="${esc(o.ph)}"` : ''} ${o.mode ? `inputmode="${o.mode}"` : ''} ${o.list ? `list="${o.list}"` : ''}></div>`;
const num = s => parseFloat(String(s).replace(/\./g, '').replace(',', '.')) || 0;
const num2 = s => numES(s) || 0;
/* participaciones: aquí el punto es decimal (3.4567), salvo que haya también coma */
const numSh = s => /,/.test(String(s)) ? num2(s) : parseFloat(s) || 0;
const fmtIn = v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
const fmtSh = v => String(Math.round(v * 1e8) / 1e8).replace('.', ',');
function jumpTo(date) { const y = Number(date.slice(0, 4)), m = Number(date.slice(5, 7)) - 1; UI.home.y = UI.mov.y = y; UI.home.m = UI.mov.m = m; }

/* ---------- añadir / editar movimiento (estilo Fintonic) ---------- */
let F = null;
function openMov(id, pre) {
  if (!S.accounts.length) { UI.tab = 'wal'; render(); return toast('Añade primero un banco'); }
  const m = id && S.movements.find(x => x.id === id);
  F = m ? { id: m.id, type: m.type, group: m.group || 'fijo', raw: fmtIn(m.amount), cat: m.cat, acc: m.acc, acc2: m.acc2 || '', inv: m.inv || '', date: m.date, note: m.note || '', nc: !!m.nc, del: false, sh: m.shares ? fmtSh(m.shares) : '', tags: (m.tags || []).join(', '), att: m.att || '', att0: m.att || '', debt: m.debt || '', int: m.debt ? cents(m.amount - (m.prin || 0)) : null }
    : { type: 'gasto', group: 'fijo', raw: '', cat: '', acc: (S.accounts[0] || {}).id || '', acc2: '', inv: '', date: todayStr(), note: '', nc: false, del: false, ...pre };
  reopen(addForm, true);
}
function addForm() {
  const t = F.type, col = t === 'gasto' ? 'neg' : t === 'ingreso' ? 'pos' : '';
  const catsFor = t === 'gasto' ? S.cats[F.group] : S.cats.ingreso;
  const chipsAcc = (key, label) => `<div><div class="sm muted" style="margin-bottom:6px;font-weight:700">${label}</div><div class="chips">${S.accounts.map(a => `<button class="chip ${F[key] === a.id ? 'on' : ''}" data-act="fset" data-k="${key}" data-v="${a.id}">${esc(a.name)}</button>`).join('') || '<span class="hint">Añade una cuenta en Mi dinero</span>'}</div></div>`;
  let mid = '';
  if (t === 'gasto' || t === 'ingreso') {
    mid = (t === 'gasto' ? `<div class="seg"><button class="${F.group === 'fijo' ? 'on' : ''}" data-act="fset" data-k="group" data-v="fijo" data-reset="1">Fijos</button><button class="${F.group === 'ocio' ? 'on' : ''}" data-act="fset" data-k="group" data-v="ocio" data-reset="1">Ocio</button></div>` : '') +
      `<div class="cats">${catsFor.map(c => `<button class="cat ${F.cat === c ? 'on' : ''}" data-act="fset" data-k="cat" data-v="${esc(c)}">${icon(c)}<span>${esc(c)}</span></button>`).join('')}<button class="cat ${F.newCat ? 'on' : ''}" data-act="newCat"><span class="ic" style="background:var(--surface2);color:var(--muted)">+</span><span>Nueva</span></button></div>` +
      (F.newCat ? `<div class="row" style="gap:8px"><input class="inp" id="ncat" placeholder="Nombre de la categoría" data-f="ncat"><button class="btn" data-act="addCat">Añadir</button></div>` : '') + chipsAcc('acc', t === 'gasto' ? 'Pagado desde' : 'Ingresado en');
  } else if (t === 'inversion') {
    mid = `<div class="seg"><button class="${F.cat !== 'Reembolso' ? 'on' : ''}" data-act="fset" data-k="cat" data-v="Aportación">Aportación</button><button class="${F.cat === 'Reembolso' ? 'on' : ''}" data-act="fset" data-k="cat" data-v="Reembolso">Reembolso</button></div>
      <div class="cats">${S.investments.map(i => `<button class="cat ${F.inv === i.id ? 'on' : ''}" data-act="fset" data-k="inv" data-v="${i.id}">${invIcon(i)}<span>${esc(i.name)}</span></button>`).join('')}</div>` + `<div class="field"><label for="fsh">Acciones o participaciones ${F.cat === 'Reembolso' ? 'vendidas' : 'compradas'} (opcional)</label><input class="inp" id="fsh" inputmode="decimal" value="${esc(F.sh || '')}" data-f="sh"></div>` + chipsAcc('acc', F.cat === 'Reembolso' ? 'Ingresar en' : 'Pagado desde');
  } else mid = chipsAcc('acc', 'Desde') + chipsAcc('acc2', 'Hacia');
  const key = k => `<button data-act="key" data-v="${k}" aria-label="${k === 'b' ? 'Borrar' : k}">${k === 'b' ? '⌫' : k}</button>`;
  return head(F.id ? 'Editar movimiento' : 'Nuevo movimiento', F.id ? `<button class="iconbtn" data-act="${F.del ? 'delMov' : 'askDel'}" aria-label="Eliminar" style="${F.del ? 'background:var(--neg);color:#fff' : ''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>` : '') + (F.del ? '<div class="hint neg" style="text-align:center">Pulsa de nuevo la papelera para eliminar</div>' : '') +
    `<div class="seg">${[['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['inversion', 'Inversión'], ['traspaso', 'Traspaso']].map(([k, l]) => `<button class="${t === k ? 'on' : ''}" data-act="ftype" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="amount num ${col}" aria-live="polite">${t === 'gasto' ? '−' : t === 'ingreso' ? '+' : ''}${esc(F.raw || '0')} €</div>
    <div class="pad">${['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'b'].map(key).join('')}</div>${mid}
    <div class="grid2"><div class="field"><label for="fd">Fecha</label><input class="inp" id="fd" type="date" value="${F.date}" data-f="date"></div><div class="field"><label for="fn">Nota</label><input class="inp" id="fn" value="${esc(F.note)}" data-f="note" placeholder="Opcional"></div></div>
    ${F.debt && t === 'gasto' && debtById(F.debt) ? `<div class="hint">Cuota de <b>${esc(debtById(F.debt).name)}</b>: al guardar, baja lo que debes.</div>` : ''}${tagField()}${attField()}
    ${t === 'gasto' || t === 'ingreso' ? `<div class="row between card" style="padding:12px 14px"><div><b>No computable</b><div class="hint">Cuenta en el saldo, pero no en estadísticas ni informes</div></div><button class="chip ${F.nc ? 'on' : ''}" data-act="toggleNC" aria-pressed="${!!F.nc}">${F.nc ? 'Sí' : 'No'}</button></div>` : ''}
    ${!F.id && t !== 'traspaso' ? `<div><div class="sm muted" style="margin-bottom:6px;font-weight:700">Se repite</div><div class="chips">${[['', 'No'], ...Object.entries(EVERY)].map(([k, l]) => `<button class="chip ${(F.rep || '') === k ? 'on' : ''}" data-act="fset" data-k="rep" data-v="${k}">${l}</button>`).join('')}</div></div>` : ''}
    <button class="btn block" data-act="saveMov">Guardar</button>`;
}
function saveMov() {
  const amount = Math.round(num2(F.raw) * 100) / 100; const t = F.type;
  if (!(amount > 0)) return toast('Escribe un importe');
  if (!F.acc) return toast('Elige una cuenta');
  if ((t === 'gasto' || t === 'ingreso') && !F.cat) return toast('Elige una categoría');
  if (t === 'inversion' && !F.inv) return toast('Elige la inversión');
  if (t === 'traspaso' && (!F.acc2 || F.acc2 === F.acc)) return toast('Elige dos cuentas distintas');
  const m = { id: F.id || uid('m'), date: F.date || todayStr(), type: t, amount, note: F.note.trim(), acc: F.acc, cat: t === 'traspaso' ? 'Traspaso' : t === 'inversion' ? (F.cat === 'Reembolso' ? 'Reembolso' : 'Aportación') : F.cat };
  if (F.nc && (t === 'gasto' || t === 'ingreso')) m.nc = true;
  if (t === 'gasto') m.group = F.group; if (t === 'inversion') { m.inv = F.inv; if (numSh(F.sh) > 0) m.shares = numSh(F.sh); } if (t === 'traspaso') m.acc2 = F.acc2;
  const tg = parseTags(F.tags); if (tg.length) m.tags = tg; if (F.att) m.att = F.att;
  const i = S.movements.findIndex(x => x.id === m.id), dbt = t === 'gasto' && F.debt && debtById(F.debt); if (i >= 0) S.movements.splice(i, 1);
  if (dbt) debtSplit(m, dbt, F.id ? F.int : null);
  if (i >= 0) S.movements.splice(i, 0, m); else S.movements.push(m);
  if (F.file) attUpload(m.id, F.file, F.att0); else if (F.att0 && !F.att) attRemove([F.att0]);
  if (!F.id && F.rep && t !== 'traspaso') S.recurring.push(recFromMov(m, F.rep));
  save(); jumpTo(m.date); UI.mov.type = t === 'traspaso' ? 'todo' : t; closeSheet(); toast('Guardado');
  if (t === 'inversion' && m.cat !== 'Reembolso') setTimeout(() => updValForm(m.inv, m.date, m.amount), 250);
}

/* ---------- bancos ---------- */
function openAcc(id) {
  const a = id && accById(id);
  FORM = a ? { id, name: a.name, kind: a.kind || 'Cuenta', bal: fmtIn(accBal(a)), cur: accBal(a), img: a.img || '', del: false } : { name: '', kind: 'Cuenta', bal: '0', img: '', del: false };
  reopen(accForm);
}
function accForm() {
  const n = FORM.id ? S.movements.filter(m => m.acc === FORM.id || m.acc2 === FORM.id).length : 0;
  return head(FORM.id ? 'Editar banco' : 'Añadir banco') + `<div class="row" style="gap:10px"><span id="accic">${accIcon({ name: FORM.name.trim() || '·', img: FORM.img })}</span><label class="btn ghost sm filebtn">${FORM.img ? 'Cambiar imagen' : 'Poner una imagen'}<input type="file" id="acf" accept="image/*"></label>${FORM.img ? '<button class="btn ghost sm" data-act="accImgDel">Quitar</button>' : ''}</div>` + field('an', 'Nombre', FORM.name, { f: 'name', ph: 'Ej. Santander' }) + field('ak', 'Tipo', FORM.kind, { f: 'kind', ph: 'Cuenta corriente, ahorro…' }) +
    field('ab', FORM.id ? 'Saldo actual (€)' : 'Saldo actual (€)', FORM.bal, { f: 'bal', mode: 'decimal' }) + (FORM.id ? '<div class="hint">Si cambias el saldo, se crea un movimiento de ajuste con la diferencia.</div>' : '') +
    '<button class="btn block" data-act="saveAcc">Guardar</button>' +
    (FORM.id ? `<button class="btn danger block" data-act="delAcc">${FORM.del ? `Confirmar: borrar banco y sus ${n} movimientos` : 'Eliminar banco'}</button>` : '');
}
function saveAcc() {
  const name = FORM.name.trim(); if (!name) return toast('Pon un nombre');
  const bal = num2(FORM.bal);
  if (FORM.id) {
    const a = accById(FORM.id); a.name = name; a.kind = FORM.kind.trim() || 'Cuenta'; if (FORM.img) a.img = FORM.img; else delete a.img;
    const diff = Math.round((bal - accBal(a)) * 100) / 100;
    if (Math.abs(diff) >= 0.01) S.movements.push({ id: uid('m'), date: todayStr(), type: diff > 0 ? 'ingreso' : 'gasto', group: diff > 0 ? undefined : 'fijo', cat: 'Ajuste de saldo', note: 'Ajuste manual', amount: Math.abs(diff), acc: a.id });
  } else S.accounts.push({ id: uid('a'), name, kind: FORM.kind.trim() || 'Cuenta', opening: bal, ...(FORM.img ? { img: FORM.img } : {}) });
  save(); closeSheet(); toast('Guardado');
}

/* ---------- inversiones ---------- */
const KINDS_INV = ['Fondo', 'Acciones', 'Plan', 'Broker', 'Renta fija', 'Cuenta remunerada', 'Cripto', 'Otro'];
function openNewInv() {
  FORM = { name: '', platform: '', kind: 'Fondo', val: '', inv: '', start: todayStr() };
  reopen(newInvForm);
}
function newInvForm() {
  return head('Añadir inversión o fondo') + field('in1', 'Nombre', FORM.name, { f: 'name', ph: 'Ej. Fondo Indexado' }) + field('in2', 'Plataforma o banco', FORM.platform, { f: 'platform', ph: 'Ej. MyInvestor', list: 'plats' }) +
    `<datalist id="plats">${[...new Set(S.investments.map(i => i.platform))].map(p => `<option value="${esc(p)}">`).join('')}</datalist>
    <div class="field"><label for="in3">Tipo</label><select class="inp" id="in3" data-f="kind">${KINDS_INV.map(k => `<option ${k === FORM.kind ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
    <div class="grid2">${field('in4', 'Valor actual (€)', FORM.val, { f: 'val', mode: 'decimal' })}${field('in5', 'Total aportado (€)', FORM.inv, { f: 'inv', mode: 'decimal', ph: 'Igual al valor' })}</div>
    ${field('in7', 'Nº de acciones (opcional)', FORM.shares || '', { f: 'shares', mode: 'decimal' })}${field('in6', 'Fecha de inicio', FORM.start, { f: 'start', type: 'date' })}<button class="btn block" data-act="saveNewInv">Añadir</button>`;
}
function saveNewInv() {
  const name = FORM.name.trim(); if (!name) return toast('Pon un nombre');
  const val = num2(FORM.val), inv = FORM.inv === '' ? val : num2(FORM.inv), start = FORM.start || todayStr();
  const o = { id: uid('i'), name, platform: FORM.platform.trim() || 'Sin plataforma', kind: FORM.kind, open_val: val, open_inv: inv, start };
  if (FORM.shares) o.shares = numSh(FORM.shares);
  S.investments.push(o); S.snapshots.push({ inv: o.id, date: start, value: val });
  save(); jumpTo(start); closeSheet(); toast('Inversión añadida');
}
function editInvForm(id) {
  const inv = invById(id); FORM = { id, name: inv.name, platform: inv.platform, kind: inv.kind, shares: invShares(inv) ? fmtSh(invShares(inv)) : '', oinv: fmtIn(invInvested(inv)) };
  reopen(() => head('Editar inversión') + field('ei1', 'Nombre', FORM.name, { f: 'name' }) + field('ei2', 'Plataforma', FORM.platform, { f: 'platform', list: 'plats2' }) + `<datalist id="plats2">${[...new Set(S.investments.map(i => i.platform))].map(p => `<option value="${esc(p)}">`).join('')}</datalist><div class="field"><label for="ei3">Tipo</label><select class="inp" id="ei3" data-f="kind">${[...new Set([...KINDS_INV, FORM.kind])].map(k => `<option ${k === FORM.kind ? 'selected' : ''}>${k}</option>`).join('')}</select></div>` + field('ei4', 'Nº de acciones o participaciones (total)', FORM.shares, { f: 'shares', mode: 'decimal', ph: 'Opcional' }) + field('ei5', 'Total aportado (€)', FORM.oinv, { f: 'oinv', mode: 'decimal' }) + '<div class="hint">Con el total aportado y el nº de acciones se calcula cuánto crece el producto. Si los corriges, la app ajusta el resto para que cuadren; las aportaciones nuevas se suman solas.</div><button class="btn block" data-act="saveEditInv">Guardar</button>');
}

/* ---------- bienes ---------- */
function openAsset(id) {
  const a = id && S.assets.find(x => x.id === id);
  FORM = a ? { id, name: a.name, kind: a.kind, val: fmtIn(a.value), del: false } : { name: '', kind: 'Inmueble', val: '', del: false };
  reopen(assetForm);
}
function assetForm() {
  return head(FORM.id ? 'Editar bien' : 'Añadir bien') + field('as1', 'Nombre', FORM.name, { f: 'name' }) + `<div class="field"><label for="as2">Tipo</label><select class="inp" id="as2" data-f="kind">${['Inmueble', 'Vehículo', 'Otro'].map(k => `<option ${k === FORM.kind ? 'selected' : ''}>${k}</option>`).join('')}</select></div>` + field('as3', 'Valor estimado (€)', FORM.val, { f: 'val', mode: 'decimal' }) + '<button class="btn block" data-act="saveAsset">Guardar</button>' + (FORM.id ? `<button class="btn danger block" data-act="delAsset">${FORM.del ? 'Confirmar borrado' : 'Eliminar'}</button>` : '');
}

/* ---------- categorías ---------- */
function manageCats() {
  FORM = { nc: '', ng: 'fijo' };
  const sec = (k, t) => `<div class="card"><h2>${t}</h2><div class="row" style="flex-wrap:wrap;gap:8px">${S.cats[k].map(c => `<span class="chip row" style="gap:6px"><button class="row" style="gap:6px" data-act="catIcon" data-v="${esc(c)}" aria-label="Cambiar icono de ${esc(c)}">${miniIcon(c)}${esc(c)}</button><button data-act="rmCat" data-g="${k}" data-v="${esc(c)}" aria-label="Quitar ${esc(c)}" style="display:grid;color:var(--muted)">${I.x.replace('<svg', '<svg width="13" height="13"')}</button></span>`).join('')}</div><div class="row" style="gap:8px;margin-top:10px"><input class="inp" id="nc-${k}" placeholder="Nueva categoría" data-f="nc-${k}"><button class="btn sm" data-act="addCatG" data-g="${k}">Añadir</button></div></div>`;
  reopen(() => head('Categorías') + '<div class="hint">Toca una categoría para cambiar su icono. Quitarla no borra los movimientos que ya la usan.</div>' + sec('fijo', 'Gastos fijos') + sec('ocio', 'Gastos de ocio') + sec('ingreso', 'Ingresos'), true);
}

/* ---------- copia de seguridad ---------- */
function exportData() { const txt = JSON.stringify(S); FORM = {}; reopen(() => head('Exportar datos') + '<div class="hint">Guarda este texto en un lugar seguro. Para restaurar, usa Importar.</div><textarea class="inp" id="ex" readonly>' + esc(txt) + '</textarea><div class="grid2"><button class="btn" data-act="downExport">Descargar archivo</button><button class="btn ghost" data-act="copyExport">Copiar texto</button></div>'); }
function importData() { FORM = { txt: '' }; reopen(() => head('Importar datos') + '<div class="hint">Pega aquí la copia exportada o elige el archivo. Se sustituirán los datos actuales.</div><textarea class="inp" id="im" data-f="txt" placeholder="Pega la copia"></textarea><input type="file" id="imf" accept=".json,application/json" class="inp"><button class="btn block" data-act="doImport">Importar</button>'); }
function applyImport(txt) {
  try {
    const d = JSON.parse(txt); if (!d || !Array.isArray(d.accounts) || !Array.isArray(d.movements)) throw 0;
    const keep = S.settings || {};
    d.settings = Object.assign({ theme: 'auto', hide: false, name: '' }, d.settings || {}, { lock: keep.lock || null });
    ['investments', 'snapshots', 'assets'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; });
    if (!d.cats) d.cats = buildCats(d.movements);
    ensureExtras(d); delete d.fresh; delete d.base; d.rev = 0;
    S = d; save(); if (!S.rev) { S.rev = Date.now(); storeLocal(); syncSoon(); }
    applyTheme(); initUI(); closeSheet(); toast('Datos importados');
  } catch (e) { toast('La copia no es válida'); }
}

/* ---------- acciones ---------- */
function setThemeAttr() { const t = S.settings.theme; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); }
function applyTheme() { setThemeAttr(); applyLook(); document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.content = css('--bg'); }); }
const ACT = {
  tab: d => { UI.tab = d.v; window.scrollTo(0, 0); render(); enterFx(); },
  pshift: d => { shiftP(UI[d.w], Number(d.d)); render(true); },
  pmode: d => { UI[d.w].mode = d.v; render(true); },
  hide: () => { S.settings.hide = !S.settings.hide; save(); render(true); },
  theme: d => { S.settings.theme = d.v; save(); applyTheme(); render(true); },
  movType: d => { UI.mov.type = d.v; render(true); },
  invRange: d => { UI.inv.range = d.v; render(true); },
  preset: d => { Object.assign(UI.rep, PRESETS[d.v][1]); render(true); },
  repCopy: () => copyText(reportCSV(), 'CSV copiado'),
  repDown: () => download('informe-' + UI.rep.kind + '.csv', '﻿' + reportCSV(), 'text/csv'),
  newMov: () => openMov(), editMov: d => openMov(d.id),
  closeSheet: () => { DET.open = false; closeSheet(); },
  detRange: d => { DET.range = d.v; invDetail(DET.id); },
  editVal: d => { DET.open = true; updValForm(d.id, d.d); },
  delVal: () => { S.snapshots = S.snapshots.filter(x => !(x.inv === FORM.id && x.date === FORM.date)); save(); toast('Valor borrado'); if (DET.open) invDetail(FORM.id); else closeSheet(); },
  monthVals: () => monthVals(),
  mvShift: d => { const [ey, em] = addMonths(MV.y, MV.m, Number(d.d)); const [ry, rm] = refMonth(), t = new Date(); const mx = Math.max(ry * 12 + rm, t.getFullYear() * 12 + t.getMonth()); if (ey * 12 + em > mx) return; MV.y = ey; MV.m = em; monthValsForm.keep = 1; reopen(monthValsForm, true); },
  mvSave: () => mvSave(),
  fset: (d, el) => { F[d.k] = d.v; if (d.k === 'group') F.cat = ''; if (d.k === 'acc' && F.acc2 === d.v) F.acc2 = ''; reopen(addForm, true); },
  ftype: d => { F.type = d.v; F.cat = d.v === 'inversion' ? 'Aportación' : ''; F.inv = ''; reopen(addForm, true); },
  key: d => { const k = d.v; if (k === 'b') F.raw = F.raw.slice(0, -1); else if (k === ',') { if (!F.raw.includes(',')) F.raw = (F.raw || '0') + ','; } else if (!/,\d\d$/.test(F.raw) && F.raw.length < 9) F.raw = (F.raw === '0' ? '' : F.raw) + k; reopen(addForm, true); },
  newCat: () => { F.newCat = !F.newCat; reopen(addForm, true); if (F.newCat) setTimeout(() => { const e = $('#ncat'); if (e) e.focus(); }, 30); },
  addCat: () => { const n = (F.ncat || '').trim(); if (!n) return; const l = F.type === 'gasto' ? S.cats[F.group] : S.cats.ingreso; if (!l.includes(n)) l.push(n); F.cat = n; F.newCat = false; F.ncat = ''; save(); reopen(addForm, true); },
  lkey: d => lockKey(d.v), lbio: () => lockBio(false), lockToggle: () => (S.settings.lock ? lockOff() : lockSetup()),
  lockBioTog: () => { FORM.bio = !FORM.bio; reopen(lockForm); },
  lockSave: () => lockSave(), lockDisable: () => { S.settings.lock = null; save(); closeSheet(); toast('Bloqueo desactivado'); }, welcomeSave: () => welcomeSave(),
  hideHint: () => { try { localStorage.setItem('fd_hint', '1'); } catch (e) { } render(true); },
  installApp: () => { const p = window.__installEvt; if (p) { p.prompt(); window.__installEvt = null; render(true); } },
  saveMov: () => saveMov(),
  toggleNC: () => { F.nc = !F.nc; reopen(addForm, true); },
  askDel: () => { F.del = true; reopen(addForm, true); },
  delMov: () => { S.movements = S.movements.filter(m => m.id !== F.id); save(); closeSheet(); toast('Movimiento eliminado'); },
  newAcc: () => openAcc(), editAcc: d => openAcc(d.id), saveAcc: () => saveAcc(),
  delAcc: () => { if (!FORM.del) { FORM.del = true; return reopen(accForm); } S.movements = S.movements.filter(m => m.acc !== FORM.id && m.acc2 !== FORM.id); S.accounts = S.accounts.filter(a => a.id !== FORM.id); save(); closeSheet(); toast('Banco eliminado'); },
  newInv: () => openNewInv(), saveNewInv: () => saveNewInv(), invDetail: d => { DET = { id: d.id, range: 'A', del: false, open: true }; invDetail(d.id); },
  updVal: d => { updValForm(d.id); },
  saveVal: () => { const v = num2(FORM.val), d = FORM.date || todayStr(); S.snapshots = S.snapshots.filter(x => !(x.inv === FORM.id && x.date === d)); S.snapshots.push({ inv: FORM.id, date: d, value: v }); save(); jumpTo(d); toast('Valor actualizado'); if (DET.open) invDetail(FORM.id); else closeSheet(); },
  aportar: d => { DET.open = false; openMov(null, { type: 'inversion', cat: 'Aportación', inv: d.id }); },
  editInv: d => editInvForm(d.id),
  saveEditInv: () => { const i = invById(FORM.id); i.name = FORM.name.trim() || i.name; i.platform = FORM.platform.trim() || i.platform; i.kind = FORM.kind; i.shares = FORM.shares === '' ? 0 : numSh(FORM.shares) - (invShares(i) - (i.shares || 0)); if (FORM.oinv !== '') i.open_inv = num2(FORM.oinv) - (invInvested(i) - i.open_inv); save(); closeSheet(); toast('Guardado'); },
  delInv: d => { if (!DET.del) { DET.del = true; return invDetail(d.id); } DET.del = false; DET.open = false; S.investments = S.investments.filter(i => i.id !== d.id); S.snapshots = S.snapshots.filter(x => x.inv !== d.id); save(); closeSheet(); toast('Inversión eliminada'); },
  newAsset: () => openAsset(), editAsset: d => openAsset(d.id),
  saveAsset: () => { const n = FORM.name.trim(); if (!n) return toast('Pon un nombre'); const v = num2(FORM.val); if (FORM.id) Object.assign(S.assets.find(a => a.id === FORM.id), { name: n, kind: FORM.kind, value: v }); else S.assets.push({ id: uid('b'), name: n, kind: FORM.kind, value: v }); save(); closeSheet(); toast('Guardado'); },
  delAsset: () => { if (!FORM.del) { FORM.del = true; return reopen(assetForm); } S.assets = S.assets.filter(a => a.id !== FORM.id); save(); closeSheet(); toast('Bien eliminado'); },
  manageCats: () => manageCats(),
  rmCat: d => { S.cats[d.g] = S.cats[d.g].filter(c => c !== d.v); save(); manageCats(); },
  addCatG: d => { const n = (FORM['nc-' + d.g] || '').trim(); if (!n) return; if (!S.cats[d.g].includes(n)) S.cats[d.g].push(n); save(); manageCats(); },
  exportData: () => exportData(), copyExport: () => copyText($('#ex').value, 'Copia copiada'), downExport: () => download('finanzas-copia-' + todayStr() + '.json', $('#ex').value, 'application/json'),
  importData: () => importData(), doImport: () => applyImport(FORM.txt || '')
};

Object.assign(ACT, ACT_EXTRA, ACT_PLUS);
function boot() {
  bootExtras(); bootPlus();
  load(); applyTheme(); initUI(); render(); enterFx(); if (S.settings.lock) showLock();
  document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el) return; const f = ACT[el.dataset.act]; if (f) f(el.dataset, el, e); });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.f) { FORM[t.dataset.f] = t.value; if (F && ['date', 'note', 'ncat', 'sh', 'tags'].includes(t.dataset.f)) F[t.dataset.f] = t.value; if (t.dataset.f === 'txt') FORM.txt = t.value; }
    const w = t.dataset.in; if (!w) return;
    if (w === 'movq') { UI.mov.q = t.value; render(true); }
    else if (w === 'name') { S.settings.name = t.value; save(); }
    else if (w === 'rp-kind') { UI.rep.kind = t.value; if (t.value === 'patrimonio') UI.rep.chart = 'line'; else if (UI.rep.chart === 'line' && t.value !== 'resumen') UI.rep.chart = 'bar'; render(true); }
    else if (w === 'rp-by') { UI.rep.by = t.value; if (t.value === 'month') UI.rep.chart = 'bar'; render(true); }
    else if (w === 'rp-mode') { UI.rep.mode = t.value; render(true); }
    else if (w === 'rp-chart') { UI.rep.chart = t.value; render(true); }
    else if (w === 'rp-from') { UI.rep.from = t.value; render(true); }
    else if (w === 'rp-to') { UI.rep.to = t.value; render(true); }
  });
  document.addEventListener('change', e => { const t = e.target; if (t.id === 'imf' && t.files[0]) { const r = new FileReader(); r.onload = () => applyImport(String(r.result)); r.readAsText(t.files[0]); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) lockedAt = Date.now(); else if (S.settings.lock && Date.now() - lockedAt > 30000) showLock(); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!$('#sheetwrap')) render(true); }, 150); });
  const mq = window.matchMedia('(prefers-color-scheme: dark)'); (mq.addEventListener ? mq.addEventListener('change', () => { applyTheme(); render(true); }) : 0);
}

/* ===== Sincronización con la nube (Supabase): un documento por usuario, protegido por RLS ===== */
const SKEYS = ['accounts', 'investments', 'snapshots', 'movements', 'assets', 'cats', 'look', 'budgets', 'recurring', 'goals', 'debts', 'icons', 'photo'];
const SY = { state: 'local', sig: '', busy: false, dirty: false, timer: null, retry: null, ready: false, lastPull: 0 };
const syncSig = () => { try { return JSON.stringify([SKEYS.map(k => S[k]), S.settings ? S.settings.name : '']); } catch (e) { return ''; } };
function syncLabel() { return { local: 'Solo en este dispositivo', conectando: 'Sincronizando…', ok: 'Sincronizado', error: 'Sin conexión con la nube: trabajas en local y se reintentará' }[SY.state] || ''; }
function setSync(st) { SY.state = st; const e = $('#syncl'); if (e) e.textContent = syncLabel(); }
function syncPayload() { const d = {}; SKEYS.forEach(k => { d[k] = S[k]; }); d.name = S.settings.name || ''; return d; }
function storeLocal() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { storageOK = false; } }
function applyRemote(r) {
  const d = r.data || {};
  SKEYS.forEach(k => { if (d[k] !== undefined) S[k] = d[k]; });
  if (!S.cats) S.cats = buildCats(S.movements || []);
  if (typeof d.name === 'string') S.settings.name = d.name;
  ensureExtras(S); applyTheme();
  S.rev = r.rev; S.base = r.rev; delete S.fresh; SY.sig = syncSig(); storeLocal();
  if (!$('#sheetwrap')) render(true);
}
async function syncPull() {
  const { data, error } = await SB.from('finanzas').select('data,rev').eq('user_id', USER.id).maybeSingle();
  if (error) throw error;
  SY.lastPull = Date.now();
  return data;
}
function syncSoon() { if (!USER) return; clearTimeout(SY.timer); SY.timer = setTimeout(syncPush, 900); }
async function syncPush() {
  if (!USER || !SY.ready) return;
  if (SY.busy) { SY.dirty = true; return; }
  SY.busy = true; setSync('conectando');
  try {
    const rev = S.rev || Date.now();
    const { error } = await SB.from('finanzas').upsert({ user_id: USER.id, data: syncPayload(), rev });
    if (error) {
      if (/stale/i.test(error.message || '')) {
        /* otro dispositivo guardó algo más reciente: se carga lo de la nube */
        const r = await syncPull(); if (r) applyRemote(r); toast('Había cambios más recientes en otro dispositivo y se han cargado');
      } else throw error;
    } else { S.base = rev; storeLocal(); }
    setSync('ok');
  } catch (e) { setSync('error'); clearTimeout(SY.retry); SY.retry = setTimeout(syncPush, 20000); }
  finally { SY.busy = false; if (SY.dirty) { SY.dirty = false; syncSoon(); } }
}
async function syncInit() {
  SY.sig = syncSig(); setSync('conectando');
  try {
    const r = await syncPull();
    SY.ready = true;
    if (!r) {
      if (!S.fresh) { S.rev = S.rev || Date.now(); await syncPush(); } else setSync('ok');
    } else if (!S.base || r.rev > (S.rev || 0)) {
      /* dispositivo nuevo o datos de la nube más recientes */
      applyRemote(r); setSync('ok');
    } else if (r.rev < (S.rev || 0)) { await syncPush(); }
    else setSync('ok');
  } catch (e) {
    setSync('error'); clearTimeout(SY.retry); SY.retry = setTimeout(syncInit, 20000);
  }
  if (SY.ready) runRecurring();
  maybeWelcome();
}
/* al volver a la app, trae los cambios hechos en otro dispositivo */
async function syncCheck() {
  if (!USER || !SY.ready || SY.busy || Date.now() - SY.lastPull < 15000) return;
  try { const r = await syncPull(); if (r && r.rev > (S.rev || 0)) applyRemote(r); setSync('ok'); runRecurring(); } catch (e) { setSync('error'); }
}
function maybeWelcome() { if (S.fresh && !S.settings.name && !$('#lock') && !$('#auth') && !$('#sheetwrap')) welcome(); }

/* ===== Cuenta: acceso con email y contraseña ===== */
const CFG = window.FD_CONFIG || {};
const SB = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'fd_auth' } });
const URLTYPE = (location.hash.match(/type=(invite|recovery)/) || [])[1] || '';
let USER = null, BOOTED = false;
const AUTH = { mode: 'login', msg: '', err: false, busy: false, email: '' };
const authErr = e => {
  const m = (e && e.message) || '';
  if (/invalid login credentials/i.test(m)) return 'Email o contraseña incorrectos';
  if (/email not confirmed/i.test(m)) return 'Tu cuenta aún no está confirmada. Revisa tu email.';
  if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera unos minutos.';
  if (/should be different/i.test(m)) return 'La contraseña nueva debe ser distinta de la anterior';
  if (/password/i.test(m) && /least|weak|short/i.test(m)) return 'La contraseña es demasiado débil: usa al menos 8 caracteres';
  if (/fetch|network|failed/i.test(m)) return 'Sin conexión. Inténtalo cuando tengas internet.';
  return 'No se pudo completar. Inténtalo de nuevo.';
};
function authHtml() {
  const A = AUTH, msg = A.msg ? `<div class="au-msg ${A.err ? 'err' : ''}" role="status">${esc(A.msg)}</div>` : '';
  const btn = l => `<button class="btn block au-btn" type="submit" ${A.busy ? 'disabled' : ''}>${A.busy ? 'Un momento…' : l}</button>`;
  let body;
  if (A.mode === 'forgot') body = `<div class="lk-s">Te enviaremos un enlace para crear una contraseña nueva.</div>
    <form class="au-form" data-auth="forgot"><input class="inp" type="email" name="email" autocomplete="email" placeholder="Tu email" required value="${esc(A.email)}" aria-label="Email">${btn('Enviar enlace')}</form>
    <button class="au-link" data-auth-go="login" type="button">Volver a entrar</button>`;
  else if (A.mode === 'setpw') body = `<div class="lk-s">${URLTYPE === 'invite' ? 'Bienvenido. Crea tu contraseña para entrar.' : 'Crea tu contraseña nueva.'}</div>
    <form class="au-form" data-auth="setpw"><input class="inp" type="password" name="p1" autocomplete="new-password" placeholder="Contraseña nueva (mín. 8)" minlength="8" required aria-label="Contraseña nueva"><input class="inp" type="password" name="p2" autocomplete="new-password" placeholder="Repítela" minlength="8" required aria-label="Repite la contraseña">${btn('Guardar contraseña')}</form>`;
  else body = `<div class="lk-s">Entra con tu cuenta</div>
    <form class="au-form" data-auth="login"><input class="inp" type="email" name="email" autocomplete="username" placeholder="Email" required value="${esc(A.email)}" aria-label="Email"><input class="inp" type="password" name="password" autocomplete="current-password" placeholder="Contraseña" required aria-label="Contraseña">${btn('Entrar')}</form>
    <button class="au-link" data-auth-go="forgot" type="button">¿Has olvidado la contraseña?</button>
    <div class="au-note">El acceso es solo por invitación.</div>${privLink()}`;
  return `<div class="lk au"><div class="au-logo" aria-hidden="true">${I.inv}</div><div class="lk-t">Finanzas</div>${msg}${body}</div>`;
}
function showAuth(mode, msg, err) {
  Object.assign(AUTH, { mode, msg: msg || '', err: !!err, busy: false });
  let d = $('#auth');
  if (!d) {
    d = document.createElement('div'); d.id = 'auth'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Acceso');
    d.addEventListener('submit', e => { e.preventDefault(); authSubmit(e.target); });
    d.addEventListener('click', e => { const g = e.target.closest('[data-auth-go]'); if (g) showAuth(g.dataset.authGo); });
    document.body.appendChild(d);
  }
  d.innerHTML = authHtml(); document.body.style.overflow = 'hidden';
  const f = d.querySelector('input'); if (f && !('ontouchstart' in window)) f.focus();
}
function hideAuth() { const d = $('#auth'); if (d) d.remove(); document.body.style.overflow = ''; }
function authBusy(b) { AUTH.busy = b; const btn = document.querySelector('#auth .au-btn'); if (btn) { btn.disabled = b; btn.textContent = b ? 'Un momento…' : btn.dataset.l || btn.textContent; } }
async function authSubmit(form) {
  if (AUTH.busy) return;
  const fd = new FormData(form), kind = form.dataset.auth;
  const b = form.querySelector('.au-btn'); if (b) b.dataset.l = b.textContent;
  authBusy(true);
  try {
    if (kind === 'login') {
      AUTH.email = String(fd.get('email') || '').trim();
      const { data, error } = await SB.auth.signInWithPassword({ email: AUTH.email, password: String(fd.get('password') || '') });
      if (error) throw error;
      hideAuth(); enterApp(data.user);
    } else if (kind === 'forgot') {
      AUTH.email = String(fd.get('email') || '').trim();
      const { error } = await SB.auth.resetPasswordForEmail(AUTH.email, { redirectTo: location.origin + location.pathname });
      if (error) throw error;
      showAuth('login', 'Si el email tiene cuenta, te llegará un enlace en unos minutos. Revisa también el spam.');
    } else if (kind === 'setpw') {
      const p1 = String(fd.get('p1') || ''), p2 = String(fd.get('p2') || '');
      if (p1.length < 8) throw { message: 'password least' };
      if (p1 !== p2) { authBusy(false); return showAuth('setpw', 'Las contraseñas no coinciden', true); }
      const { error } = await SB.auth.updateUser({ password: p1 });
      if (error) throw error;
      try { history.replaceState(null, '', location.pathname); } catch (e) { }
      hideAuth(); toast('Contraseña guardada'); if (!$('#lock')) maybeWelcome();
    }
  } catch (e) { showAuth(AUTH.mode, authErr(e), true); }
}
function enterApp(user) {
  USER = user; KEY = 'fd_' + user.id;
  if (!BOOTED) { BOOTED = true; boot(); setTimeout(hashGo, 400); }
  syncInit();
}
async function authStart() {
  let session = null;
  try { const r = await SB.auth.getSession(); session = r.data && r.data.session; } catch (e) { }
  SB.auth.onAuthStateChange((ev, s) => {
    if (ev === 'PASSWORD_RECOVERY') showAuth('setpw');
    else if (ev === 'SIGNED_OUT' && USER) location.reload();
  });
  if (!session) return showAuth('login', URLTYPE ? 'El enlace ha caducado o ya se usó. Pide uno nuevo.' : '', !!URLTYPE);
  enterApp(session.user);
  if (URLTYPE === 'invite' || URLTYPE === 'recovery') showAuth('setpw');
}
function accountCard() {
  return `<div class="card" style="display:flex;flex-direction:column;gap:10px"><h2 style="margin:0">Tu cuenta</h2><div class="row between"><span class="sm muted">Email</span><b class="sm" style="overflow:hidden;text-overflow:ellipsis">${esc(USER ? USER.email : '')}</b></div>
   <div class="row" style="gap:10px"><button class="btn ghost grow" data-act="changePw">Cambiar contraseña</button><button class="btn danger grow" data-act="logout">${FORM.lo ? 'Confirmar' : 'Cerrar sesión'}</button></div>
   <div class="hint">Al cerrar sesión se borra la copia guardada en este dispositivo. Tus datos siguen en tu cuenta.</div>${CFG.nube2 ? '<button class="plink" data-act="byeAsk">Eliminar mi cuenta y todos mis datos</button>' : ''}${privLink()}</div>`;
}
function pwForm() {
  return head('Cambiar contraseña') + '<div class="hint">Usa al menos 8 caracteres. Se cambiará en todos tus dispositivos.</div>' +
    `<div class="field"><label for="pw1">Contraseña nueva</label><input class="inp" id="pw1" type="password" autocomplete="new-password" data-f="pw1"></div>` +
    `<div class="field"><label for="pw2">Repítela</label><input class="inp" id="pw2" type="password" autocomplete="new-password" data-f="pw2"></div>` +
    '<button class="btn block" data-act="savePw">Guardar contraseña</button>';
}
Object.assign(ACT, {
  changePw: () => { FORM = { pw1: '', pw2: '' }; reopen(pwForm); },
  savePw: async () => {
    const p1 = FORM.pw1 || '', p2 = FORM.pw2 || '';
    if (p1.length < 8) return toast('Usa al menos 8 caracteres');
    if (p1 !== p2) return toast('Las contraseñas no coinciden');
    const { error } = await SB.auth.updateUser({ password: p1 });
    if (error) return toast(authErr(error));
    closeSheet(); toast('Contraseña cambiada');
  },
  logout: async () => {
    if (!FORM.lo) { FORM.lo = 1; render(true); setTimeout(() => { if (FORM.lo) { FORM.lo = 0; render(true); } }, 4000); return; }
    clearTimeout(SY.timer); if (SY.ready && S.rev && S.rev !== S.base) { try { await syncPush(); } catch (e) { } }
    try { localStorage.removeItem(KEY); } catch (e) { }
    await pushOff(); await SB.auth.signOut(); location.reload();
  }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncCheck(); });
window.addEventListener('online', () => { if (USER && SY.state === 'error') { SY.ready ? syncPush() : syncInit(); } });

/* Atajos del widget: #nuevo-gasto, #nuevo-ingreso, #nuevo-inversion abren la hoja de nuevo movimiento */
let PENDING = null;
function runPending() { if (!PENDING || $('#lock')) return; const t = PENDING; PENDING = null; openMov(null, { type: t }); }
function hashGo() { const t = { 'nuevo-gasto': 'gasto', 'nuevo-ingreso': 'ingreso', 'nuevo-inversion': 'inversion' }[location.hash.slice(1)]; if (!t) return; try { location.hash = ''; } catch (e) { } PENDING = t; runPending(); }
window.addEventListener('hashchange', hashGo);
authStart();
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

