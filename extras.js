/* ===== Extras: colores, presupuestos, recurrentes, metas e importación de extractos =====
   Se carga antes que app.js: aquí solo hay definiciones que usan sus funciones más tarde. */

/* ---------- datos nuevos ---------- */
function ensureExtras(s) {
  if (!s.look || typeof s.look !== 'object') s.look = {};
  if (!s.budgets || typeof s.budgets !== 'object') s.budgets = {};
  if (!Array.isArray(s.recurring)) s.recurring = [];
  if (!Array.isArray(s.goals)) s.goals = [];
  ensurePlus(s);
  return s;
}
/* acepta 1.234,56 · 1234,56 · 1234.56 · 1,234.56 */
function numES(v) {
  let t = String(v == null ? '' : v).replace(/[^\d.,()\-−]/g, '').replace('−', '-');
  const neg = /-/.test(t) || /^\(.*\)$/.test(t); t = t.replace(/[()\-]/g, '');
  const c = t.lastIndexOf(','), d = t.lastIndexOf('.');
  if (c >= 0 && d >= 0) t = c > d ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (c >= 0) t = t.replace(/,(?=.*,)/g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = parseFloat(t); return isNaN(n) ? NaN : (neg ? -n : n);
}
const cents = v => Math.round(v * 100) / 100;

/* ---------- colores ---------- */
const LOOKS = [['', 'Verde', '#0E4A36'], ['#1D4E89', 'Azul', '#1D4E89'], ['#5B3E96', 'Morado', '#5B3E96'], ['#0F6E78', 'Turquesa', '#0F6E78'], ['#8A2846', 'Granate', '#8A2846'], ['#A84A14', 'Naranja', '#A84A14'], ['#B03A78', 'Rosa', '#B03A78'], ['#3A4250', 'Grafito', '#3A4250']];
function hex2hsl(h) {
  const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2; let H = 0;
  if (d) H = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [H * 60, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0, l * 100];
}
function hsl2hex(h, s, l) {
  s /= 100; l /= 100; const a = s * Math.min(l, 1 - l);
  return '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
}
function lum(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].reduce((t, c, i) => { c /= 255; return t + (c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)) * [.2126, .7152, .0722][i]; }, 0); }
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
/* mueve la luminosidad hasta que se lea bien sobre el fondo */
function readable(h, s, l, on, dir, min = 4.6) { let c = hsl2hex(h, s, l); while (contrast(c, on) < min && l > 2 && l < 98) { l += dir; c = hsl2hex(h, s, l); } return c; }
function lookVars(hex) {
  const [h, s, l] = hex2hsl(hex), t = Math.min(s, 24), hd = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  const near = (c, d) => s > 12 && hd(h, c) < 28 ? d : null;
  const brand = readable(h, s, Math.min(l, 48), '#ffffff', -1, 5.4), bl = hex2hsl(brand)[2];
  const surf = hsl2hex(h, t * .8, 6.5), acc = readable(h, Math.min(s, 75), 62, surf, 1, 6);
  const light = { bg: hsl2hex(h, t, 96), surface2: hsl2hex(h, t, 93), line: hsl2hex(h, t * .8, 88), fg: hsl2hex(h, t, 7), muted: readable(h, t * .4, 40, hsl2hex(h, t, 93), -1),
    brand, brand2: hsl2hex(h, s * .85, Math.min(bl + 12, 55)), accent: brand, 'accent-soft': hsl2hex(h, Math.min(s, 50), 91),
    hero: brand, hero2: hsl2hex(h, s, bl * .72), 'hero-mut': readable(h, Math.min(s, 45), 82, brand, 1), 'hero-line': readable(h, Math.min(s, 80), 78, brand, 1, 3.5), c1: brand };
  const dark = { surface: surf, surface2: hsl2hex(h, t * .8, 11), line: hsl2hex(h, t * .7, 14.5), muted: readable(h, t * .4, 60, surf, 1),
    brand: readable(h, Math.min(s, 65), 42, '#ffffff', -1), brand2: hsl2hex(h, Math.min(s, 60), 50), accent: acc, 'accent-soft': hsl2hex(h, t, 13),
    hero: hsl2hex(h, Math.min(s, 50), 15), hero2: hsl2hex(h, Math.min(s, 50), 8), 'hero-mut': hsl2hex(h, Math.min(s, 25), 70), 'hero-line': acc, c1: acc };
  /* si el color elegido se parece a otro de los gráficos, ese otro pasa a verde para que no se confundan */
  [[43, 'c3'], [210, 'c4'], [262, 'c6'], [326, 'c8']].forEach(([c, k]) => { if (near(c, 1)) { light[k] = '#1F6B50'; dark[k] = '#3FA57E'; } });
  return { light, dark };
}
function applyLook() {
  let st = document.getElementById('look'); const a = S && S.look && S.look.accent;
  if (!/^#[0-9a-f]{6}$/i.test(a || '')) { if (st) st.remove(); return; }
  if (!st) { st = document.createElement('style'); st.id = 'look'; document.head.appendChild(st); }
  const v = lookVars(a), css1 = o => Object.entries(o).map(([k, x]) => `--${k}:${x}`).join(';');
  st.textContent = `:root{${css1(v.light)}}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${css1(v.dark)};--bg:#000;--fg:#F3F4F6}}:root[data-theme="dark"]{${css1(v.dark)};--bg:#000;--fg:#F3F4F6}`;
}
function lookPicker() {
  const cur = (S.look.accent || '').toLowerCase(), own = cur && !LOOKS.some(x => x[0].toLowerCase() === cur);
  return `<div><div class="sm muted" style="margin-bottom:8px">Color de la app</div><div class="looks">${LOOKS.map(([v, n, c]) => `<button class="look ${v.toLowerCase() === cur ? 'on' : ''}" data-act="look" data-v="${v}" aria-pressed="${v.toLowerCase() === cur}"><i style="background:${c}"></i>${n}</button>`).join('')}<label class="look ${own ? 'on' : ''}"><i class="${own ? '' : 'any'}" style="${own ? 'background:' + cur : ''}"></i>A tu gusto<input type="color" id="lookc" data-in="look" value="${cur || '#0e4a36'}"></label></div><div class="hint" style="margin-top:8px">Se guarda en tu cuenta y se ajusta solo para que se lea bien en claro y en oscuro.</div></div>`;
}

/* ---------- presupuestos ---------- */
const expCats = () => [...new Set([...S.cats.fijo, ...S.cats.ocio, ...Object.keys(S.budgets)])];
function budgetRows(R) {
  const sp = {}; movsIn(R, m => m.type === 'gasto').forEach(m => { sp[m.cat] = (sp[m.cat] || 0) + m.amount; });
  return Object.keys(S.budgets).filter(c => S.budgets[c] > 0).map(c => ({ cat: c, max: S.budgets[c] * R.months, spent: sp[c] || 0 })).sort((a, b) => b.spent / b.max - a.spent / a.max);
}
function budgetCard(R) {
  const rows = budgetRows(R);
  if (!rows.length) return `<div class="card s6"><h2>Presupuestos</h2><div class="hint" style="margin-bottom:12px">Pon un límite mensual a cada categoría y mira cuánto te queda.</div><button class="btn sm" data-act="budgets">Crear presupuesto</button></div>`;
  const over = rows.filter(r => r.spent > r.max).length, close = rows.filter(r => r.spent <= r.max && r.spent >= r.max * .8).length;
  return `<div class="card s6"><div class="row between" style="margin-bottom:10px"><h2 style="margin:0">Presupuestos</h2><button class="btn ghost sm" data-act="budgets">Editar</button></div>
  ${over || close ? `<div class="sm" style="margin-bottom:10px;font-weight:700;color:var(${over ? '--neg' : '--warn'})">${over ? over + (over > 1 ? ' categorías pasadas' : ' categoría pasada') + ' del límite' : ''}${over && close ? ' · ' : ''}${close ? close + ' cerca del límite' : ''}</div>` : ''}
  <div class="list" style="gap:12px">${rows.map(r => { const p = r.spent / r.max, left = r.max - r.spent; return `<div><div class="row between sm"><span class="row" style="gap:7px">${miniIcon(r.cat)}<b>${esc(r.cat)}</b></span><span class="num"><b>${eur(r.spent)}</b> <span class="muted">de ${eur(r.max)}</span></span></div><div class="bar" style="margin:5px 0 3px"><i style="width:${Math.min(100, p * 100)}%;background:var(${p > 1 ? '--neg' : p >= .8 ? '--warn' : '--brand2'})"></i></div><div class="xs ${left < 0 ? 'neg' : 'muted'}">${left < 0 ? 'Te has pasado ' + eur(-left) : 'Te quedan ' + eur(left)}</div></div>`; }).join('')}</div></div>`;
}
function budgetsForm() {
  const now = new Date(), t0 = monthStart(...addMonths(now.getFullYear(), now.getMonth(), -3)), t1 = monthStart(now.getFullYear(), now.getMonth());
  const av = {}; movsIn({ from: t0, to: t1 }, m => m.type === 'gasto').forEach(m => { av[m.cat] = (av[m.cat] || 0) + m.amount / 3; });
  return head('Presupuestos') + `<div class="hint">Límite de gasto al mes. Deja en blanco las categorías que no quieras controlar.</div><div class="grid2">${expCats().map((c, i) => `<div class="field"><label for="bg${i}">${esc(c)}${av[c] ? ` <span class="xs">· media ${eur(av[c])}</span>` : ''}</label><input class="inp bg" id="bg${i}" data-c="${esc(c)}" inputmode="decimal" placeholder="Sin límite" value="${S.budgets[c] ? fmtIn(S.budgets[c]) : ''}"></div>`).join('')}</div><button class="btn block" data-act="budgetsSave">Guardar</button>`;
}

/* ---------- movimientos recurrentes ---------- */
const EVERY = { 1: 'Cada mes', 2: 'Cada 2 meses', 3: 'Cada 3 meses', 6: 'Cada 6 meses', 12: 'Cada año' };
function recNext(date, every, day) { const [y, m] = addMonths(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(every)); return ymd(y, m, Math.min(day, new Date(y, m + 1, 0).getDate())); }
function recFromMov(m, every) {
  const r = { id: uid('r'), type: m.type, cat: m.cat, amount: m.amount, acc: m.acc, note: m.note || '', every: Number(every), day: Number(m.date.slice(8)) };
  if (m.group) r.group = m.group; if (m.inv) r.inv = m.inv; if (m.nc) r.nc = true; if (m.debt) r.debt = m.debt; if (m.tags) r.tags = m.tags;
  r.next = recNext(m.date, r.every, r.day); while (r.next <= todayStr()) r.next = recNext(r.next, r.every, r.day);
  return r;
}
/* se ejecuta solo después de sincronizar; el id fijo evita duplicados */
function runRecurring() {
  const t = todayStr(); let n = 0;
  S.recurring.forEach(r => {
    if (r.off || !accById(r.acc) || (r.type === 'inversion' && !invById(r.inv))) return;
    for (let k = 0; r.next <= t && k < 60; k++) {
      const dbt = r.debt && debtById(r.debt); if (dbt && debtBal(dbt) <= 0) { r.off = true; n = n || -1; break; }
      const id = 'x' + r.id + r.next.replace(/-/g, '');
      if (!S.movements.some(m => m.id === id)) { const m = { id, date: r.next, type: r.type, amount: r.amount, note: r.note, acc: r.acc, cat: r.cat }; if (r.group) m.group = r.group; if (r.inv) m.inv = r.inv; if (r.nc) m.nc = true; if (r.tags) m.tags = r.tags; if (dbt) debtSplit(m, dbt); S.movements.push(m); n = Math.max(0, n) + 1; }
      r.next = recNext(r.next, r.every, r.day);
    }
  });
  if (n < 0) return save();
  if (n) { save(); if (!$('#sheetwrap')) render(true); toast(n > 1 ? n + ' movimientos recurrentes añadidos' : 'Movimiento recurrente añadido'); }
}
/* próximos cobros y pagos entre hoy y una fecha (sin incluirla) */
function upcoming(to) {
  const out = []; S.recurring.forEach(r => { if (r.off || !accById(r.acc)) return; let d = r.next; for (let k = 0; d < to && k < 24; k++) { out.push({ r, date: d }); d = recNext(d, r.every, r.day); } });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
const recLine = (r, sub) => { const inn = r.type === 'ingreso'; return `<button class="item" data-act="recEdit" data-id="${r.id}" ${r.off ? 'style="opacity:.55"' : ''}>${movIcon(r)}<span class="grow"><div class="t">${esc(movTitle(r))}</div><div class="s">${esc(sub)}</div></span><span class="a num ${inn ? 'pos' : r.type === 'gasto' ? 'neg' : ''}">${inn ? '+' : '−'}${eur(r.amount)}</span></button>`; };
const shortDate = d => Number(d.slice(8)) + ' ' + MS[Number(d.slice(5, 7)) - 1];
function upcomingCard() {
  const n = new Date(); n.setDate(n.getDate() + 31); const up = upcoming(ymd(n.getFullYear(), n.getMonth(), n.getDate()));
  if (!up.length) return '';
  return `<div class="card s6"><div class="row between" style="margin-bottom:6px"><h2 style="margin:0">Próximos 30 días</h2><button class="btn ghost sm" data-act="recs">Ver todos</button></div><div class="list">${up.slice(0, 5).map(u => recLine(u.r, shortDate(u.date) + (u.r.note ? ' · ' + u.r.note : ''))).join('')}</div>${up.length > 5 ? `<div class="hint">Y ${up.length - 5} más</div>` : ''}</div>`;
}
function recsForm() {
  const act = S.recurring.filter(r => !r.off && r.type === 'gasto'), mes = sum(act, r => r.amount / r.every);
  return head('Recurrentes') + `<div class="hint">Se apuntan solos en su fecha, al abrir la app. Para crear uno, añade un movimiento y elige cada cuánto se repite.</div>${act.length ? `<div class="grid2"><div class="kpi"><div class="l">Pagos fijos al mes</div><div class="v num">${eur(mes)}</div></div><div class="kpi"><div class="l">Al año</div><div class="v num">${eur(mes * 12)}</div></div></div>` : ''}
  ${S.recurring.length ? `<div class="card" style="padding:4px 14px"><div class="list">${S.recurring.slice().sort((a, b) => a.next.localeCompare(b.next)).map(r => recLine(r, EVERY[r.every] + ' · ' + (r.off ? 'en pausa' : 'próximo ' + shortDate(r.next)) + (r.note ? ' · ' + r.note : ''))).join('')}</div></div>` : `<div class="card">${emptyBox('repeat', 'Aún no tienes ninguno', 'Nómina, alquiler, suscripciones…')}</div>`}<button class="btn block" data-act="recNew">Añadir movimiento recurrente</button>`;
}
function recForm() {
  const r = S.recurring.find(x => x.id === FORM.id); if (!r) return recsForm();
  return head(movTitle(r)) + field('rc1', 'Importe (€)', FORM.amount, { f: 'amount', mode: 'decimal' }) + field('rc2', 'Próxima fecha', FORM.next, { f: 'next', type: 'date' }) + `<div class="field"><label for="rc3">Se repite</label><select class="inp" id="rc3" data-f="every">${Object.entries(EVERY).map(([k, l]) => `<option value="${k}" ${String(FORM.every) === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` + field('rc4', 'Nota', FORM.note, { f: 'note' }) +
    `<button class="btn block" data-act="recSave">Guardar</button><div class="grid2"><button class="btn ghost" data-act="recPause">${r.off ? 'Reanudar' : 'Pausar'}</button><button class="btn danger" data-act="recDel">${FORM.del ? 'Confirmar' : 'Eliminar'}</button></div><div class="hint">Al eliminarlo no se borran los movimientos que ya apuntó.</div>`;
}

/* ---------- previsión de fin de mes ---------- */
function forecastCard(P) {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth();
  if (P.mode !== 'M' || P.y !== y || P.m !== m) return '';
  const T = totals(periodRange(P)), end = monthStart(...addMonths(y, m, 1)), days = new Date(y, m + 1, 0).getDate(), d = n.getDate(), up = upcoming(end).filter(u => !u.r.nc);
  const recO = sum(S.recurring.filter(r => !r.off && r.group === 'ocio'), r => sum(S.movements.filter(x => x.id.startsWith('x' + r.id) && x.date >= monthStart(y, m)), x => x.amount));
  const pace = Math.max(0, T.ocio - recO) / d * (days - d), g = sum(up.filter(u => u.r.type === 'gasto'), u => u.r.amount), i = sum(up.filter(u => u.r.type === 'ingreso'), u => u.r.amount), v = sum(up.filter(u => u.r.type === 'inversion'), u => u.r.cat === 'Reembolso' ? -u.r.amount : u.r.amount);
  const bal = T.bal + i - g - v - pace;
  return `<div class="card row between s6"><div><div class="muted sm">Previsión a fin de mes</div><div style="font-size:22px;font-weight:800" class="num ${bal >= 0 ? 'pos' : 'neg'}">${eur(bal, { sign: 1 })}</div></div><div class="sm muted" style="text-align:right">Balance de hoy, recurrentes<br>pendientes y ritmo de ocio</div></div>`;
}

/* ---------- metas de ahorro ---------- */
function goalInfo(g) {
  const left = Math.max(0, g.target - g.saved); if (!left) return '¡Conseguida!';
  if (!g.date) return 'Faltan ' + eur(left);
  const n = new Date(), months = (Number(g.date.slice(0, 4)) - n.getFullYear()) * 12 + Number(g.date.slice(5, 7)) - 1 - n.getMonth();
  return g.date < todayStr() ? 'Fecha pasada · faltan ' + eur(left) : 'Ahorra ' + eur(left / Math.max(1, months)) + ' al mes hasta ' + MS[Number(g.date.slice(5, 7)) - 1] + ' ' + g.date.slice(0, 4);
}
const goalLine = g => { const p = g.target > 0 ? Math.min(1, g.saved / g.target) : 0; return `<button class="goal row" data-act="goalEdit" data-id="${g.id}">${p >= 1 ? '<span class="ic okk">✓</span>' : icKey(iconKey(g.name) || 'flag')}<span class="grow"><span class="row between sm"><b>${esc(g.name)}</b><span class="num"><b>${eur(g.saved)}</b> <span class="muted">de ${eur(g.target)}</span></span></span><span class="bar" style="display:block;margin:6px 0 4px"><i style="width:${p * 100}%"></i></span><span class="xs muted">${Math.floor(p * 100)} % · ${goalInfo(g)}</span></span></button>`; };
function goalsCard() { return S.goals.length ? `<div class="card s6"><div class="row between" style="margin-bottom:10px"><h2 style="margin:0">Metas de ahorro</h2><button class="btn ghost sm" data-act="goalNew">Añadir</button></div><div class="list" style="gap:14px">${S.goals.map(goalLine).join('')}</div></div>` : ''; }
function goalsForm() { return head('Metas de ahorro') + '<div class="hint">Apunta cuánto llevas ahorrado para cada objetivo. No mueve dinero de tus cuentas.</div>' + (S.goals.length ? `<div class="card"><div class="list" style="gap:14px">${S.goals.map(goalLine).join('')}</div></div>` : `<div class="card">${emptyBox('flag', 'Ponte una meta', 'Vacaciones, coche o un fondo de emergencia.')}</div>`) + '<button class="btn block" data-act="goalNew">Nueva meta</button>'; }
function goalForm() {
  return head(FORM.id ? 'Editar meta' : 'Nueva meta') + field('gl1', 'Nombre', FORM.name, { f: 'name', ph: 'Ej. Vacaciones' }) + `<div class="grid2">${field('gl2', 'Objetivo (€)', FORM.target, { f: 'target', mode: 'decimal' })}${field('gl3', 'Ya ahorrado (€)', FORM.saved, { f: 'saved', mode: 'decimal' })}</div>` + field('gl4', 'Fecha límite (opcional)', FORM.date, { f: 'date', type: 'date' }) + (FORM.id ? field('gl5', 'Añadir ahora (€)', FORM.add, { f: 'add', mode: 'decimal', ph: 'Usa − para restar' }) : '') +
    '<button class="btn block" data-act="goalSave">Guardar</button>' + (FORM.id ? `<button class="btn danger block" data-act="goalDel">${FORM.del ? 'Confirmar borrado' : 'Eliminar meta'}</button>` : '');
}

/* ---------- importar extracto del banco (CSV) ---------- */
let IMP = null;
function parseCSV(t) {
  t = t.replace(/^\uFEFF/, ''); const first = t.split(/\r?\n/).slice(0, 12).join('\n'), cnt = c => first.split(c).length;
  const sep = [';', '\t', ','].sort((a, b) => cnt(b) - cnt(a))[0], rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell.trim()) { q = true; cell = ''; } else if (c === sep) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ''; } else cell += c;
  }
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); return rows;
}
function csvDate(v) {
  let y, m, d, x = String(v).trim().match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (x) [, y, m, d] = x; else { x = String(v).trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/); if (!x) return ''; [, d, m, y] = x; if (y.length === 2) y = '20' + y; }
  y = +y; m = +m; d = +d; const t = new Date(y, m - 1, d); return t.getFullYear() === y && t.getMonth() === m - 1 && t.getDate() === d ? ymd(y, m - 1, d) : '';
}
const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function csvColumns(rows) {
  const find = (h, re) => h.findIndex(c => re.test(plain(c)));
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const h = rows[i], date = find(h, /fecha|^date|f\. ?(oper|valor)/), amount = find(h, /importe|cantidad|amount|monto/), out = find(h, /cargo|debe|gasto/), inn = find(h, /abono|haber|ingreso/);
    if (date >= 0 && (amount >= 0 || (out >= 0 && inn >= 0))) { const text = find(h, /concepto|descripcion|description|movimiento|detalle|comercio/); return { start: i + 1, date, amount, out: amount >= 0 ? -1 : out, inn: amount >= 0 ? -1 : inn, text: text >= 0 ? text : h.findIndex((c, j) => ![date, amount, out, inn].includes(j)) }; }
  }
  return null;
}
const RULES = [[/mercadona|carrefour|lidl|aldi|\bdia\b|eroski|consum|alcampo|hipercor|supermerc/, 'Supermercado'], [/repsol|cepsa|moeve|galp|shell|\bbp\b|gasolin|ballenoil|plenoil/, 'Gasolina'], [/netflix|spotify|hbo|disney|prime|icloud|apple\.com|youtube/, 'Suscripciones'], [/movistar|vodafone|orange|yoigo|digi|masmovil|o2 /, 'Internet y móvil'], [/iberdrola|endesa|naturgy|holaluz|totalenergies/, 'Luz'], [/canal de isabel|aguas de|aqualia/, 'Agua'], [/alquiler|hipoteca/, 'Alquiler o hipoteca'], [/renfe|metro|\bemt\b|uber|cabify|taxi|parking/, 'Transporte'], [/farmacia|clinica|dental/, 'Salud'], [/restaurante|cafeter|glovo|just eat|burger|mcdonald|\bbar\b/, 'Restaurantes'], [/amazon|zara|el corte ingles|ikea|decathlon/, 'Compras'], [/seguro|mapfre|mutua|adeslas|sanitas/, 'Seguros'], [/nomina/, 'Nómina'], [/bizum/, 'Bizum'], [/hacienda|aeat|tributos|impuesto/, 'Impuestos']];
function guessCat(text, type) {
  const p = plain(text), key = p.replace(/[\d*#./-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (key.length > 3) for (let i = S.movements.length - 1; i >= 0; i--) { const m = S.movements[i]; if (m.type === type && m.note && plain(m.note).replace(/[\d*#./-]+/g, ' ').replace(/\s+/g, ' ').trim() === key) return type === 'gasto' ? (m.group || 'fijo') + '|' + m.cat : '|' + m.cat; }
  const r = RULES.find(x => x[0].test(p)), lists = type === 'gasto' ? ['fijo', 'ocio'] : ['ingreso'];
  if (r) for (const l of lists) if (S.cats[l].includes(r[1])) return (type === 'gasto' ? l : '') + '|' + r[1];
  return type === 'gasto' ? 'ocio|Otros' : '|Otros';
}
function impRead(text) {
  const rows = parseCSV(text), c = csvColumns(rows);
  if (!c) return toast('No encuentro las columnas de fecha e importe');
  const used = {}; S.movements.forEach(m => { if (m.type !== 'traspaso') { const k = m.acc + m.date + (m.type === 'ingreso' ? '' : '-') + cents(m.amount); used[k] = (used[k] || 0) + 1; } });
  const out = []; let bad = 0;
  rows.slice(c.start).forEach(r => {
    const date = csvDate(r[c.date] || ''); let v = c.amount >= 0 ? numES(r[c.amount]) : (Math.abs(numES(r[c.inn]) || 0) - Math.abs(numES(r[c.out]) || 0));
    if (!date || !v) { bad++; return; }
    v = cents(v); const type = v > 0 ? 'ingreso' : 'gasto', text = String(r[c.text] || '').replace(/\s+/g, ' ').slice(0, 80);
    out.push({ date, amount: Math.abs(v), type, text, cat: guessCat(text, type) });
  });
  if (!out.length) return toast('El archivo no tiene movimientos que se puedan leer');
  IMP = Object.assign(IMP, { all: out.slice(0, 1500), cut: Math.max(0, out.length - 1500), bad, used }); impMark(); reopen(impForm, true);
}
function impMark() { const left = Object.assign({}, IMP.used); IMP.all.forEach(r => { const k = IMP.acc + r.date + (r.type === 'ingreso' ? '' : '-') + r.amount; r.dup = left[k] > 0; if (r.dup) left[k]--; r.on = !r.dup; }); IMP.keep = !S.movements.some(m => m.acc === IMP.acc); }
function impForm() {
  if (!IMP.all) return head('Importar extracto') + `<div class="hint">Descarga los movimientos en la web de tu banco en formato CSV y elige aquí el archivo. Si solo te da Excel, ábrelo y guárdalo como CSV. El archivo se lee en tu dispositivo.</div><div><div class="sm muted" style="margin-bottom:6px;font-weight:700">Cuenta</div><div class="chips">${S.accounts.map(a => `<button class="chip ${IMP.acc === a.id ? 'on' : ''}" data-act="impAcc" data-v="${a.id}">${esc(a.name)}</button>`).join('')}</div></div><input type="file" class="inp" id="impf" accept=".csv,.txt,text/csv" aria-label="Archivo CSV">`;
  const opt = (g, l) => S.cats[l].map(c => ({ v: (l === 'ingreso' ? '' : l) + '|' + c, c, g })), G = [...opt('Fijos', 'fijo'), ...opt('Ocio', 'ocio')], N = opt('Ingresos', 'ingreso');
  const sel = (r, i) => { const L = r.type === 'gasto' ? G : N, has = L.some(o => o.v === r.cat); return `<select class="inp impc" data-i="${i}" aria-label="Categoría de ${esc(r.text)}">${has ? '' : `<option value="${esc(r.cat)}" selected>${esc(r.cat.split('|')[1])}</option>`}${[...new Set(L.map(o => o.g))].map(g => `<optgroup label="${g}">${L.filter(o => o.g === g).map(o => `<option value="${esc(o.v)}" ${o.v === r.cat ? 'selected' : ''}>${esc(o.c)}</option>`).join('')}</optgroup>`).join('')}</select>`; };
  const on = IMP.all.filter(r => r.on), dup = IMP.all.filter(r => r.dup).length, a = accById(IMP.acc);
  return head('Revisar movimientos') + `<div class="hint">${IMP.all.length} encontrados para ${esc(a.name)}${dup ? ` · ${dup} ya estaban y salen sin marcar` : ''}${IMP.bad ? ` · ${IMP.bad} ${IMP.bad > 1 ? 'líneas omitidas' : 'línea omitida'} por no tener fecha o importe` : ''}${IMP.cut ? ` · ${IMP.cut} no caben en esta tanda` : ''}. Revisa la categoría: la próxima vez la app recordará las que corrijas.</div>
  <div><div class="sm muted" style="margin-bottom:6px;font-weight:700">Saldo de la cuenta</div><div class="seg"><button class="${IMP.keep ? 'on' : ''}" data-act="impKeep" data-v="1">Dejarlo como está</button><button class="${IMP.keep ? '' : 'on'}" data-act="impKeep" data-v="">Sumar y restar</button></div><div class="hint" style="margin-top:6px">${IMP.keep ? 'Para movimientos antiguos: el saldo que ves ya los incluye.' : 'Para movimientos nuevos que el saldo aún no incluye.'}</div></div>
  <div class="card" style="padding:4px 14px"><div class="list">${IMP.all.map((r, i) => `<div class="item imp"><input type="checkbox" class="impk" data-i="${i}" ${r.on ? 'checked' : ''} aria-label="Importar ${esc(r.text)}"><span class="grow"><div class="t">${esc(r.text || 'Sin concepto')}</div><div class="s">${shortDate(r.date)} ${r.date.slice(0, 4)}${r.dup ? ' · ya existe' : ''}</div></span>${sel(r, i)}<span class="a num ${r.type === 'gasto' ? 'neg' : 'pos'}">${r.type === 'gasto' ? '−' : '+'}${eur(r.amount)}</span></div>`).join('')}</div></div>
  <button class="btn block impgo" data-act="impSave">Importar ${on.length}</button>`;
}
function impSave() {
  const rows = IMP.all.filter(r => r.on); if (!rows.length) return toast('No hay nada marcado');
  const a = accById(IMP.acc), before = accBal(a);
  rows.forEach(r => { const [g, c] = r.cat.split('|'), l = r.type === 'gasto' ? g : 'ingreso'; if (!S.cats[l].includes(c)) S.cats[l].push(c); const m = { id: uid('m'), date: r.date, type: r.type, amount: r.amount, note: r.text, acc: a.id, cat: c }; if (g) m.group = g; S.movements.push(m); });
  if (IMP.keep) a.opening = cents((a.opening || 0) - (accBal(a) - before));
  save(); const last = rows.map(r => r.date).sort().pop(); IMP = null; jumpTo(last); UI.tab = 'mov'; UI.mov.type = 'todo'; closeSheet(); toast(rows.length + ' movimientos importados');
}
function impFile(f) {
  const r = new FileReader(); r.onload = () => { let t; if (/^(PK|\u00d0\u00cf)/.test(String.fromCharCode(...new Uint8Array(r.result, 0, Math.min(2, r.result.byteLength))))) return toast('Es un Excel: guárdalo como CSV y vuelve a probar'); try { t = new TextDecoder('utf-8', { fatal: true }).decode(r.result); } catch (e) { t = new TextDecoder('windows-1252').decode(r.result); } impRead(t); };
  r.readAsArrayBuffer(f);
}

/* ---------- tarjeta de Mi dinero, acciones y teclado ---------- */
function planCard() {
  const b = Object.keys(S.budgets).length, r = S.recurring.length, g = S.goals.length, row = (act, t, s) => `<button class="item" data-act="${act}">${icon(t)}<span class="grow"><div class="t">${t}</div><div class="s">${s}</div></span><span class="muted" style="width:18px">${I.right}</span></button>`;
  return `<div class="card"><h2>Planificación</h2><div class="list">${row('budgets', 'Presupuestos', b ? b + ' con límite' : 'Límite mensual por categoría')}${row('recs', 'Recurrentes', r ? r + ' en total' : 'Recibos, nómina y suscripciones')}${row('goals', 'Metas de ahorro', g ? g + ' en marcha' : 'Vacaciones, coche, emergencias')}${row('imp', 'Importar extracto', 'Movimientos de tu banco en CSV')}</div></div>`;
}
const ACT_EXTRA = {
  look: d => { S.look = d.v ? { accent: d.v } : {}; save(); applyTheme(); render(true); },
  budgets: () => reopen(budgetsForm, true),
  budgetsSave: () => { const b = {}; let bad = 0; document.querySelectorAll('.bg').forEach(e => { if (!e.value.trim()) return; const v = numES(e.value); if (v > 0) b[e.dataset.c] = cents(v); else if (v !== 0) bad++; }); if (bad) return toast('Revisa los importes: hay alguno que no se entiende'); S.budgets = b; save(); closeSheet(); toast('Presupuestos guardados'); },
  recs: () => reopen(recsForm, true), recNew: () => openMov(null, { rep: '1' }),
  recEdit: d => { const r = S.recurring.find(x => x.id === d.id); FORM = { id: r.id, amount: fmtIn(r.amount), next: r.next, every: r.every, note: r.note || '' }; reopen(recForm); },
  recSave: () => { const r = S.recurring.find(x => x.id === FORM.id), v = numES(FORM.amount); if (!(v > 0)) return toast('Escribe un importe'); if (!FORM.next || FORM.next < todayStr()) return toast('La próxima fecha no puede ser pasada'); r.amount = cents(v); if (FORM.next !== r.next) { r.next = FORM.next; r.day = Number(FORM.next.slice(8)); } r.every = Number(FORM.every); r.note = FORM.note.trim(); save(); reopen(recsForm, true); runRecurring(); toast('Guardado'); },
  recPause: () => { const r = S.recurring.find(x => x.id === FORM.id); r.off = !r.off; while (!r.off && r.next < todayStr()) r.next = recNext(r.next, r.every, r.day); save(); reopen(recsForm, true); },
  recDel: () => { if (!FORM.del) { FORM.del = true; return reopen(recForm); } S.recurring = S.recurring.filter(x => x.id !== FORM.id); save(); reopen(recsForm, true); },
  goals: () => reopen(goalsForm, true), goalNew: () => { FORM = { name: '', target: '', saved: '', date: '' }; reopen(goalForm); },
  goalEdit: d => { const g = S.goals.find(x => x.id === d.id); FORM = { id: g.id, name: g.name, target: fmtIn(g.target), saved: fmtIn(g.saved), date: g.date || '', add: '' }; reopen(goalForm); },
  goalSave: () => { const name = FORM.name.trim(), t = numES(FORM.target), s = (numES(FORM.saved) || 0) + (numES(FORM.add || '') || 0); if (!name) return toast('Pon un nombre'); if (!(t > 0)) return toast('Escribe el objetivo'); const o = { id: FORM.id || uid('g'), name, target: cents(t), saved: Math.max(0, cents(s)), date: FORM.date || '' }, i = S.goals.findIndex(g => g.id === o.id), won = o.saved >= o.target && !(i >= 0 && S.goals[i].saved >= S.goals[i].target); if (i >= 0) S.goals[i] = o; else S.goals.push(o); save(); closeSheet(); toast(won ? '¡Meta conseguida!' : 'Guardado'); if (won) party(); },
  goalDel: () => { if (!FORM.del) { FORM.del = true; return reopen(goalForm); } S.goals = S.goals.filter(g => g.id !== FORM.id); save(); closeSheet(); toast('Meta eliminada'); },
  imp: () => { if (!S.accounts.length) return toast('Añade primero un banco'); IMP = { acc: S.accounts[0].id }; reopen(impForm, true); },
  impAcc: d => { IMP.acc = d.v; reopen(impForm, true); }, impKeep: d => { IMP.keep = !!d.v; reopen(impForm, true); }, impSave: () => impSave()
};
function bootExtras() {
  document.addEventListener('input', e => { if (e.target.dataset.in === 'look') { S.look = { accent: e.target.value }; applyTheme(); } });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.in === 'look') { S.look = { accent: t.value }; save(); applyTheme(); render(true); }
    else if (t.id === 'impf' && t.files[0]) impFile(t.files[0]);
    else if (t.classList.contains('impc')) IMP.all[t.dataset.i].cat = t.value;
    else if (t.classList.contains('impk')) { IMP.all[t.dataset.i].on = t.checked; const b = $('.impgo'); if (b) b.textContent = 'Importar ' + IMP.all.filter(r => r.on).length; }
  });
  /* teclado del ordenador: Escape cierra y los números escriben el importe */
  document.addEventListener('keydown', e => {
    if (!$('#sheetwrap') || $('#lock') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') return S.fresh && !S.settings.name ? 0 : ACT.closeSheet();
    if (SHEETFN !== addForm || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const k = /^\d$/.test(e.key) ? e.key : e.key === ',' || e.key === '.' ? ',' : e.key === 'Backspace' ? 'b' : ''; if (k) { e.preventDefault(); ACT.key({ v: k }); }
  });
}
