/* ===== Plus: iconos, bancos, foto de perfil, animaciones, deshacer, comparativa, deudas, avisos, etiquetas, tiques y baja =====
   Se carga antes que app.js: aquí solo hay definiciones que usan sus funciones más tarde. */

function ensurePlus(s) {
  if (!Array.isArray(s.debts)) s.debts = [];
  if (!s.icons || typeof s.icons !== 'object') s.icons = {};
  if (typeof s.photo !== 'string') s.photo = '';
  return s;
}
const safeImg = u => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u || '') ? u : '';

/* ---------- iconos ---------- [nombre, color de la paleta, trazos] */
const ICONS = {
  home: ['Casa', 1, '<path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/>'],
  bolt: ['Luz', 3, '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'],
  drop: ['Agua', 4, '<path d="M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z"/>'],
  flame: ['Gas', 5, '<path d="M12 22a7 7 0 0 0 7-7c0-5-4-6-4-11-4 2-5 5-5 8-1-1-1.5-2-1.5-3.5C6 10.5 5 13 5 15a7 7 0 0 0 7 7z"/>'],
  wifi: ['Internet', 4, '<path d="M2 9a15 15 0 0 1 20 0M5.5 13a10 10 0 0 1 13 0M9 16.5a5 5 0 0 1 6 0"/><path d="M12 20h.01"/>'],
  building: ['Edificio', 7, '<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17M3 21h18M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>'],
  shield: ['Seguro', 4, '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4"/>'],
  fuel: ['Gasolina', 5, '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 13h2a2 2 0 0 1 2 2v2a1.5 1.5 0 0 0 3 0V9l-3-3"/>'],
  bus: ['Transporte', 4, '<rect x="4" y="3" width="16" height="15" rx="2"/><path d="M4 11h16M7 18v3M17 18v3M8 14.5h.01M16 14.5h.01"/>'],
  car: ['Coche', 7, '<path d="M4 16v-4l2-5a2 2 0 0 1 2-1h8a2 2 0 0 1 2 1l2 5v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 12h16M6 17v2M18 17v2M7.5 14.5h.01M16.5 14.5h.01"/>'],
  repeat: ['Suscripción', 6, '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>'],
  bank: ['Impuestos', 7, '<path d="M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18"/>'],
  food: ['Restaurante', 5, '<path d="M6 2v7a3 3 0 0 0 6 0V2M9 2v20M18 22V2c-2.5 1.5-4 5-4 9h4"/>'],
  cart: ['Súper', 2, '<path d="M2 3h3l2.5 12h11L21 7H6"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>'],
  bag: ['Compras', 8, '<path d="M5 8h14l1 13H4zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/>'],
  film: ['Ocio', 6, '<path d="M3 9V6h18v3a3 3 0 0 0 0 6v3H3v-3a3 3 0 0 0 0-6zM14 6v2M14 11v2M14 16v2"/>'],
  plane: ['Viajes', 4, '<path d="M21 3L3 10l7 3 3 7zM10 13l11-10"/>'],
  gift: ['Regalo', 8, '<path d="M4 12h16v9H4zM3 8h18v4H3zM12 8v13M12 8c-5 0-6-5-3-5 2 0 3 5 3 5zM12 8c5 0 6-5 3-5-2 0-3 5-3 5z"/>'],
  heart: ['Salud', 5, '<path d="M12 20.5S3 15 3 8.800A4.8 4.8 0 0 1 12 6.5a4.8 4.8 0 0 1 9 2.300c0 6.2-9 11.7-9 11.700z"/>'],
  gym: ['Deporte', 2, '<path d="M6 6v12M3 9v6M18 6v12M21 9v6M6 12h12"/>'],
  phone: ['Bizum', 2, '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18.5h2M9.5 10h5M12.5 8l2 2-2 2"/>'],
  work: ['Nómina', 2, '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12.5h18"/>'],
  key: ['Llave', 3, '<circle cx="8" cy="15" r="4.5"/><path d="M11.5 11.5L20 3M16 7l3 3"/>'],
  chart: ['Inversión', 2, '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'],
  percent: ['Intereses', 3, '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'],
  swap: ['Traspaso', 7, '<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>'],
  paw: ['Mascota', 3, '<path d="M12 12c-3 0-5.5 3-5.5 5.5 0 1.8 1.3 2.5 2.5 2.5s2-.7 3-.7 1.8.7 3 .7 2.5-.7 2.5-2.5C17.5 15 15 12 12 12z"/><circle cx="5" cy="11" r="1.5"/><circle cx="9.5" cy="6.5" r="1.5"/><circle cx="14.5" cy="6.5" r="1.5"/><circle cx="19" cy="11" r="1.5"/>'],
  baby: ['Hijos', 8, '<circle cx="12" cy="12" r="9"/><path d="M9 10.5h.01M15 10.5h.01M9 14.5a4 4 0 0 0 6 0M12 3c-1 1.5 0 3 1.5 2.5"/>'],
  book: ['Estudios', 4, '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>'],
  shirt: ['Ropa', 6, '<path d="M8 3L2 7l3 4 2-1v11h10V10l2 1 3-4-6-4a4 4 0 0 1-8 0z"/>'],
  scissors: ['Belleza', 8, '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8.5 8L20 19M8.5 16L20 5"/>'],
  game: ['Juegos', 6, '<path d="M7 7h10a5 5 0 0 1 5 5.5c0 5-3 6-5 3.5l-1-1H8l-1 1c-2 2.5-5 1.5-5-3.5A5 5 0 0 1 7 7zM7 10v3M5.5 11.5h3M15.5 11.5h.01M18 11.5h.01"/>'],
  coffee: ['Café', 3, '<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h2a2.5 2.5 0 0 1 0 5h-2M8 2v3M12 2v3"/>'],
  tools: ['Arreglos', 7, '<path d="M20.5 6.5a5 5 0 0 1-6.5 6L6.5 20A2 2 0 0 1 4 17.5L11.5 10a5 5 0 0 1 6-6.5L14.5 6.5l3 3z"/>'],
  coins: ['Ahorro', 3, '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'],
  card: ['Tarjeta', 6, '<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>'],
  pie: ['Presupuesto', 2, '<path d="M21 12a9 9 0 1 1-9-9v9zM16 3.5A9 9 0 0 1 20.5 8H16z"/>'],
  flag: ['Meta', 5, '<path d="M5 22V4M5 4c5-3 8 3 14 0v10c-6 3-9-3-14 0"/>'],
  upload: ['Importar', 4, '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>'],
  tag: ['Etiqueta', 7, '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM7.5 7.5h.01"/>'],
  dots: ['Otros', 7, '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>'],
  bell: ['Avisos', 3, '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>'],
  camera: ['Foto', 7, '<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>']
};
const PICK = Object.keys(ICONS).filter(k => !['swap', 'upload', 'bell', 'camera', 'pie'].includes(k));
const ICON_RULES = [[/hipoteca|vivienda|\bcasa\b|\bpiso\b|inmueble|hogar|alquiler\b/, 'home'], [/alquileres/, 'key'], [/\bluz\b|electric/, 'bolt'], [/\bagua\b/, 'drop'], [/gasolina|combustible|di[eé]sel/, 'fuel'], [/\bgas\b|calefac/, 'flame'], [/internet|m[oó]vil|tel[eé]fono|fibra/, 'wifi'], [/comunidad/, 'building'], [/seguro|emergencia/, 'shield'], [/coche|veh[ií]culo|moto|taller|parking/, 'car'], [/transporte|metro|\bbus|\btren\b|taxi/, 'bus'], [/suscrip|recurrente/, 'repeat'], [/impuesto|hacienda|tasas|multas/, 'bank'], [/restaurante|comida|cena/, 'food'], [/s[uú]per|alimentaci/, 'cart'], [/ropa|zapat/, 'shirt'], [/compras|amazon/, 'bag'], [/juego/, 'game'], [/\bocio\b|cine|concierto|teatro/, 'film'], [/viaje|vacacion|hotel|vuelo/, 'plane'], [/regalo|navidad|boda/, 'gift'], [/salud|m[eé]dic|farmacia|dentista/, 'heart'], [/deporte|gimnasio|\bgym/, 'gym'], [/bizum/, 'phone'], [/n[oó]mina|sueldo|trabajo|salario|paga/, 'work'], [/dividendo|inversi/, 'chart'], [/inter[eé]s/, 'percent'], [/mascota|perro|gato|veterin/, 'paw'], [/hij[oa]|beb[eé]|guarder|ni[ñn]o/, 'baby'], [/estudio|curso|colegio|universi|libro|formaci/, 'book'], [/peluquer|belleza|est[eé]tica/, 'scissors'], [/caf[eé]|bar\b/, 'coffee'], [/reforma|arreglo|repara|ajuste/, 'tools'], [/deuda|pr[eé]stamo|tarjeta/, 'card'], [/presupuesto/, 'pie'], [/\bmetas?\b/, 'flag'], [/ahorro/, 'coins'], [/importar/, 'upload'], [/^otros?$|^varios$/, 'dots']];
const svgI = (k, w = 20) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k][2]}</svg>`;
function iconKey(name) { const o = S.icons[name]; if (o && ICONS[o]) return o; const t = String(name).toLowerCase(), r = ICON_RULES.find(x => x[0].test(t)); return r ? r[1] : ''; }
function icKey(k, cls = '') { const c = `var(--c${ICONS[k][1]})`; return `<span class="ic ${cls}" style="background:color-mix(in srgb,${c} 18%,transparent);color:${c}">${svgI(k, cls ? 14 : 20)}</span>`; }
const miniIcon = name => { const k = iconKey(name); return k ? icKey(k, 'mini') : ''; };
const INV_IC = { Fondo: 'chart', Acciones: 'chart', Plan: 'coins', Broker: 'work', 'Renta fija': 'percent', 'Cuenta remunerada': 'percent', Cripto: 'coins' };
const invIcon = i => i ? icKey(INV_IC[i.kind] || 'chart') : icKey('chart');
const movIcon = m => m.type === 'inversion' ? invIcon(invById(m.inv)) : m.type === 'traspaso' ? icKey('swap') : icon(m.cat);
const assetIcon = a => icKey(iconKey(a.name) || (a.kind === 'Inmueble' ? 'home' : a.kind === 'Vehículo' ? 'car' : 'tag'));

/* ---------- bancos: color aproximado e iniciales (no se usan logotipos) ---------- */
const BANKS = [[/santander/, '#EC0000', 'S'], [/bbva/, '#072146', 'BB'], [/caixa ?bank|la caixa/, '#007EAE', 'CB'], [/imagin/, '#1B1B1B', 'im'], [/sabadell/, '#006DFF', 'BS'], [/\bing\b/, '#FF6200', 'ING'], [/bankinter/, '#FF7300', 'bk'], [/openbank/, '#D6002A', 'OB'], [/unicaja/, '#00793D', 'U'], [/kutxa/, '#C8102E', 'K'], [/abanca/, '#3E7FC1', 'A'], [/ibercaja/, '#0A6EB4', 'iC'], [/cajamar/, '#00798C', 'CM'], [/laboral/, '#0B6B4F', 'LK'], [/evo\b/, '#4A2A7B', 'EVO'], [/revolut/, '#191C1F', 'R'], [/n26/, '#2E8B7A', 'N26'], [/wise/, '#9FE870', 'W'], [/myinvestor/, '#10263F', 'MI'], [/trade republic/, '#111111', 'TR'], [/degiro/, '#009FDF', 'DG'], [/indexa/, '#1C6FB5', 'IX'], [/paypal/, '#003087', 'PP'], [/efectivo|cartera|met[aá]lico/, '#2F7D57', '€']];
function accIcon(a) {
  const img = safeImg(a.img); if (img) return `<span class="ic bk"><img src="${img}" alt=""></span>`;
  const b = BANKS.find(x => x[0].test(a.name.toLowerCase()));
  if (!b) { const c = colorFor(a.name), w = a.name.trim().split(/\s+/); return `<span class="ic bk" style="background:color-mix(in srgb,${c} 20%,transparent);color:${c}">${esc((w[0][0] + (w[1] ? w[1][0] : '')).toUpperCase())}</span>`; }
  return `<span class="ic bk" style="background:${b[1]};color:${contrast(b[1], '#ffffff') >= 2.8 ? '#fff' : '#10210A'};font-size:${b[2].length > 2 ? 11 : 15}px">${b[2]}</span>`;
}

/* ---------- imágenes: se reducen en el dispositivo antes de guardarlas ---------- */
function imgCanvas(file, max, square) {
  return new Promise((ok, ko) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('img')); };
    im.onload = () => {
      URL.revokeObjectURL(u); const w = im.naturalWidth, h = im.naturalHeight, m = Math.min(w, h), c = document.createElement('canvas'), k = Math.min(1, max / Math.max(w, h));
      c.width = square ? max : Math.round(w * k); c.height = square ? max : Math.round(h * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      if (square) g.drawImage(im, (w - m) / 2, (h - m) / 2, m, m, 0, 0, max, max); else g.drawImage(im, 0, 0, c.width, c.height);
      ok(c);
    };
    im.src = u;
  });
}

/* ---------- perfil ---------- */
function avatar(cls = '') { const p = safeImg(S.photo), n = (S.settings.name || '').trim(); return `<span class="av ${cls}">${p ? `<img src="${p}" alt="">` : n ? esc(n[0].toUpperCase()) : svgI('camera', cls === 'big' ? 34 : 18)}</span>`; }
function profileForm() {
  return head('Tu perfil') + `<div style="display:flex;flex-direction:column;align-items:center;gap:12px">${avatar('big')}<div class="row" style="gap:8px"><label class="btn sm filebtn">${S.photo ? 'Cambiar foto' : 'Elegir foto'}<input type="file" id="phf" accept="image/*"></label>${S.photo ? '<button class="btn ghost sm" data-act="photoDel">Quitar</button>' : ''}</div></div>
  <div class="field"><label for="pn">Tu nombre</label><input class="inp" id="pn" data-in="name" value="${esc(S.settings.name)}"></div><div class="hint">La foto se reduce en tu dispositivo y se guarda en tu cuenta. Solo la ves tú.</div><button class="btn block" data-act="closeSheet">Listo</button>`;
}

/* ---------- animaciones ---------- */
const calm = () => window.matchMedia('(prefers-reduced-motion:reduce)').matches;
let FXT = 0;
function enterFx() {
  if (calm()) return;
  document.body.classList.add('enter'); clearTimeout(FXT); FXT = setTimeout(() => document.body.classList.remove('enter'), 1000);
  const e = $('.hero .big'); if (!e || S.settings.hide) return;
  const end = e.textContent, v = numES(end); if (!(Math.abs(v) >= 1)) return;
  const t0 = performance.now(), step = t => { if (!e.isConnected) return; const p = Math.min(1, (t - t0) / 650); e.textContent = p < 1 ? eur(v * (1 - Math.pow(1 - p, 3))) : end; if (p < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); setTimeout(() => { if (e.isConnected) e.textContent = end; }, 900);
}
function party() {
  if (calm()) return; const d = document.createElement('div'); d.className = 'party'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:var(--c${i % 8 + 1});animation-delay:${(i % 9) * 60}ms"></i>`).join('');
  document.body.appendChild(d); setTimeout(() => d.remove(), 2600);
}

/* ---------- deshacer un borrado ---------- */
let UNDO = null;
function undoable(f) {
  return (...a) => {
    const before = JSON.stringify(SKEYS.map(k => S[k])), sig = syncSig(); f(...a);
    if (syncSig() === sig) return;
    const all = [...document.querySelectorAll('.toast')], last = all.pop(), msg = last ? last.textContent : 'Eliminado'; if (last) last.remove();
    dropUndo(); const t = document.createElement('div'); t.className = 'toast undo'; t.setAttribute('role', 'status'); t.innerHTML = `<span>${esc(msg)}</span><button data-act="undo">Deshacer</button>`; document.body.appendChild(t);
    UNDO = { before, sig: syncSig(), t, timer: setTimeout(dropUndo, 8000) };
  };
}
function dropUndo() { if (!UNDO) return; const u = UNDO; UNDO = null; clearTimeout(u.timer); u.t.remove(); const old = JSON.parse(u.before)[SKEYS.indexOf('movements')]; attRemove(old.filter(m => m.att && !S.movements.some(x => x.att === m.att)).map(m => m.att)); }
function undo() {
  if (!UNDO) return; const u = UNDO; UNDO = null; clearTimeout(u.timer); u.t.remove();
  if (syncSig() !== u.sig) return toast('Ya hay cambios posteriores: no se puede deshacer');
  JSON.parse(u.before).forEach((v, i) => { S[SKEYS[i]] = v; }); save(); applyTheme(); closeSheet(); toast('Recuperado');
}

/* ---------- comparación con el periodo anterior ---------- */
function compareData(P) {
  const R = periodRange(P), Q = { ...P }; shiftP(Q, -1); const A = periodRange(Q), t = todayStr(), live = t >= R.from && t < R.to; let to = A.to;
  const next = (d, n) => { const x = new Date(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8)) + n); return ymd(x.getFullYear(), x.getMonth(), x.getDate()); };
  if (live) { const days = Math.round((Date.parse(t) - Date.parse(R.from)) / 864e5) + 1; to = next(A.from, days); if (to > A.to || next(t, 1) >= R.to) to = A.to; }
  const ex = m => m.type === 'gasto', now = movsIn(R, ex), old = movsIn({ from: A.from, to }, ex); if (!old.length || !now.length) return null;
  const o = {}; now.forEach(m => { (o[m.cat] = o[m.cat] || [0, 0])[0] += m.amount; }); old.forEach(m => { (o[m.cat] = o[m.cat] || [0, 0])[1] += m.amount; });
  const rows = Object.entries(o).map(([cat, [a, b]]) => ({ cat, d: cents(a - b), a, b })).filter(r => Math.abs(r.d) >= 1).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 4);
  const name = P.mode === 'M' ? MONTHS[A.m0] : A.label;
  return { rows, a: sum(now, m => m.amount), b: sum(old, m => m.amount), name, part: to < A.to ? Number(next(to, -1).slice(8)) : 0, mode: P.mode };
}
function compareCard(P) {
  const c = compareData(P); if (!c) return ''; const d = cents(c.a - c.b), ref = c.part ? (c.mode === 'M' ? `del 1 al ${c.part} de ${c.name}` : `las mismas fechas de ${c.name}`) : c.name;
  return `<div class="card s6"><h2>Comparado con ${esc(c.name)}</h2><div style="font-weight:700;margin-bottom:10px">${Math.abs(d) < 1 ? 'Gastas prácticamente lo mismo' : `Has gastado <span class="num ${d > 0 ? 'neg' : 'pos'}">${eur(Math.abs(d))} ${d > 0 ? 'más' : 'menos'}</span>`} <span class="muted sm" style="font-weight:600">que ${esc(ref)}</span></div><div class="list" style="gap:10px">${c.rows.map(r => `<div class="row between sm"><span class="row" style="gap:8px">${miniIcon(r.cat)}<b>${esc(r.cat)}</b></span><span class="num ${r.d > 0 ? 'neg' : 'pos'}" style="font-weight:700">${r.d > 0 ? '▲ +' : '▼ −'}${eur(Math.abs(r.d))}</span></div>`).join('')}</div></div>`;
}

/* ---------- deudas ---------- la deuda baja con la parte de capital de cada cuota (m.prin) */
const DEBT_KINDS = { Hipoteca: ['home', 'Alquiler o hipoteca'], Coche: ['car', 'Cuota coche'], 'Préstamo personal': ['coins', 'Préstamos'], Tarjeta: ['card', 'Préstamos'], Estudios: ['book', 'Préstamos'], Otro: ['dots', 'Préstamos'] };
const debtById = id => S.debts.find(d => d.id === id);
const debtPaid = (d, upto = '9999') => sum(S.movements.filter(m => m.debt === d.id && m.date < upto), m => m.prin || 0);
const debtBal = (d, upto) => Math.max(0, cents(d.bal - debtPaid(d, upto)));
const deudas = upto => sum(S.debts, d => debtBal(d, upto));
const debtInt = d => cents(debtBal(d) * (d.rate || 0) / 1200);
function debtSplit(m, d, int) { m.debt = d.id; m.prin = cents(Math.min(debtBal(d), Math.max(0, m.amount - (int == null ? debtInt(d) : int)))); }
function debtEnd(d) {
  let b = debtBal(d), n = 0; const r = (d.rate || 0) / 1200; if (b <= 0) return '¡Pagada!'; if (!(d.fee > 0)) return 'Sin cuota indicada';
  if (d.fee <= b * r) return 'Con esa cuota la deuda no baja'; while (b > 0.005 && n < 900) { b = b * (1 + r) - d.fee; n++; }
  const t = new Date(), [y, m] = addMonths(t.getFullYear(), t.getMonth(), n); return `Acabas en ${MS[m]} ${y} · ${n} ${n > 1 ? 'cuotas' : 'cuota'}`;
}
const debtLine = d => { const b = debtBal(d), p = d.orig > 0 ? Math.min(1, Math.max(0, 1 - b / d.orig)) : 0; return `<button class="goal row" data-act="debtEdit" data-id="${d.id}">${icKey((DEBT_KINDS[d.kind] || DEBT_KINDS.Otro)[0])}<span class="grow"><span class="row between sm"><b class="cut">${esc(d.name)}</b><b class="num neg">−${eur(b)}</b></span><span class="bar" style="display:block;margin:6px 0 4px"><i style="width:${p * 100}%"></i></span><span class="xs muted">${Math.floor(p * 100)} % pagado · ${debtEnd(d)}</span></span></button>`; };
function debtsCard() { return `<div class="card"><div class="row between" style="margin-bottom:10px"><h2 style="margin:0">Deudas y préstamos</h2><button class="btn sm" data-act="debtNew">${I.plus.replace('<svg', '<svg width="15" height="15"')} Añadir</button></div>${S.debts.length ? `<div class="list" style="gap:14px">${S.debts.map(debtLine).join('')}</div>${S.debts.some(d => d.kind === 'Hipoteca') && !S.assets.some(a => a.kind === 'Inmueble') ? '<div class="hint" style="margin-top:12px">Añade también tu casa en Bienes con lo que vale: si no, tu patrimonio sale más bajo de lo real.</div>' : ''}` : '<div class="hint">Hipoteca, coche o tarjeta: lo que debes se resta de tu patrimonio.</div>'}</div>`; }
function debtForm() {
  const d = FORM.id && debtById(FORM.id);
  return head(d ? 'Editar deuda' : 'Añadir deuda') + field('db1', 'Nombre', FORM.name, { f: 'name', ph: 'Ej. Hipoteca del piso' }) + `<div class="field"><label for="db2">Tipo</label><select class="inp" id="db2" data-f="kind">${Object.keys(DEBT_KINDS).map(k => `<option ${k === FORM.kind ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
  <div class="grid2">${field('db3', 'Te queda por pagar (€)', FORM.bal, { f: 'bal', mode: 'decimal' })}${field('db4', 'Importe inicial (€)', FORM.orig, { f: 'orig', mode: 'decimal', ph: 'Opcional' })}</div>
  <div class="grid2">${field('db5', 'Cuota al mes (€)', FORM.fee, { f: 'fee', mode: 'decimal', ph: 'Opcional' })}${field('db6', 'Interés anual (%)', FORM.rate, { f: 'rate', mode: 'decimal', ph: '0' })}</div>
  <div class="hint">Al registrar una cuota se apunta el gasto y la deuda baja solo por la parte que no son intereses. Es una estimación: corrige aquí lo que queda cuando te lo diga tu banco.</div><button class="btn block" data-act="debtSave">Guardar</button>${d ? `${debtBal(d) > 0 ? '<button class="btn ghost block" data-act="debtPay">Registrar cuota</button>' : ''}<button class="btn danger block" data-act="debtDel">${FORM.del ? 'Confirmar borrado' : 'Eliminar deuda'}</button>` : ''}`;
}
function debtSave() {
  const name = FORM.name.trim(), bal = numES(FORM.bal), v = k => String(FORM[k] || '').trim() ? numES(FORM[k]) : 0, orig = v('orig'), fee = v('fee'), rate = v('rate');
  if (!name) return toast('Pon un nombre'); if (!(bal >= 0)) return toast('Escribe cuánto te queda por pagar');
  if (![orig, fee, rate].every(x => x >= 0) || rate > 100) return toast('Revisa los importes y el interés');
  const old = FORM.id && debtById(FORM.id), o = { id: FORM.id || uid('d'), name, kind: FORM.kind, bal: cents(bal + (old ? debtPaid(old) : 0)), orig: cents(Math.max(orig, bal)), fee: cents(fee), rate };
  if (old) S.debts[S.debts.indexOf(old)] = o; else S.debts.push(o); save(); closeSheet(); toast('Guardado');
}
function debtPay() {
  const d = debtById(FORM.id), c = (DEBT_KINDS[d.kind] || DEBT_KINDS.Otro)[1]; if (!S.cats.fijo.includes(c)) S.cats.fijo.push(c);
  openMov(null, { type: 'gasto', group: 'fijo', cat: c, raw: d.fee ? fmtIn(d.fee) : '', debt: d.id, note: d.name });
}

/* ---------- avisos dentro de la app ---------- */
function alertsList() {
  const n = new Date(), y = n.getFullYear(), m = n.getMonth(), R = periodRange({ mode: 'M', y, m }), out = [], x = new Date(y, m, n.getDate() + 3), mk = R.from.slice(0, 7);
  budgetRows(R).forEach(r => { const over = r.spent > r.max; if (over || r.spent >= r.max * .8) out.push({ id: 'b' + mk + r.cat + (over ? 2 : 1), ic: icon(r.cat), t: over ? `Te has pasado en ${r.cat}` : `${r.cat}: casi en el límite`, s: over ? `${eur(r.spent - r.max)} por encima de ${eur(r.max)}` : `Te quedan ${eur(r.max - r.spent)} de ${eur(r.max)}`, a: 'budgets' }); });
  upcoming(ymd(x.getFullYear(), x.getMonth(), x.getDate())).forEach(u => out.push({ id: 'r' + u.r.id + u.date, ic: movIcon(u.r), t: `${movTitle(u.r)}: ${eur(u.r.amount)}`, s: (u.r.type === 'ingreso' ? 'Cobro' : 'Pago') + ' previsto el ' + shortDate(u.date), a: 'recs' }));
  S.accounts.forEach(a => { const b = accBal(a); if (b < -0.005) out.push({ id: 'n' + a.id + mk, ic: accIcon(a), t: `${a.name} está en negativo`, s: eur(b), a: 'editAcc', d: a.id }); });
  return out;
}
const seenKey = () => 'fd_seen' + KEY;
function newAlerts() { let s = []; try { s = JSON.parse(localStorage.getItem(seenKey()) || '[]'); } catch (e) { } return alertsList().filter(a => !s.includes(a.id)).length; }
function bellBtn() { const n = newAlerts(); return `<button class="iconbtn bell" data-act="alerts" aria-label="Avisos${n ? ': ' + n + ' sin ver' : ''}">${svgI('bell')}${n ? `<i>${n > 9 ? '9+' : n}</i>` : ''}</button>`; }
function alertsForm() {
  const l = alertsList(); return head('Avisos') + (l.length ? `<div class="card" style="padding:4px 14px"><div class="list">${l.map(a => `<button class="item" data-act="${a.a}" ${a.d ? `data-id="${a.d}"` : ''}>${a.ic}<span class="grow"><div class="t">${esc(a.t)}</div><div class="s">${esc(a.s)}</div></span></button>`).join('')}</div></div>` : emptyBox('bell', 'Todo en orden', 'Aquí verás los recibos de los próximos días y los presupuestos que se acaben.')) + pushBox();
}

/* avisos en el móvil: solo si está configurada la clave pública de avisos (ver README) */
const pushOK = () => !!(CFG.avisos && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
let PUSH = false;
function pushBox() {
  if (!CFG.avisos) return ''; if (!pushOK()) return '<div class="hint">Para recibir avisos en el iPhone, instala primero la app en la pantalla de inicio.</div>';
  return `<div class="card row between"><div><b>Avisos en este dispositivo</b><div class="hint">Recibo de mañana y presupuestos casi agotados. No muestran importes.</div></div><button class="chip ${PUSH ? 'on' : ''}" data-act="push">${PUSH ? 'Activado' : 'Desactivado'}</button></div>`;
}
const pushSub = async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? r.pushManager.getSubscription() : null; };
async function pushOff() { if (!pushOK()) return; try { const s = await pushSub(); if (!s) return; await SB.from('avisos').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); } catch (e) { } PUSH = false; }
async function pushToggle() {
  try {
    if (PUSH) { await pushOff(); } else {
      if (await Notification.requestPermission() !== 'granted') return toast('Permite las notificaciones en los ajustes del móvil');
      const reg = await navigator.serviceWorker.ready, k = Uint8Array.from(atob(CFG.avisos.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
      const { error } = await SB.from('avisos').upsert({ endpoint: s.endpoint, user_id: USER.id, sub: s.toJSON() }); if (error) { await s.unsubscribe(); throw error; } PUSH = true;
    }
    reopen(alertsForm); toast(PUSH ? 'Avisos activados' : 'Avisos desactivados');
  } catch (e) { toast('No se pudo cambiar. Inténtalo de nuevo.'); }
}

/* ---------- etiquetas ---------- */
const parseTags = t => [...new Set(String(t || '').split(/[,#]/).map(x => x.trim().toLowerCase()).filter(Boolean))].slice(0, 8);
const allTags = () => { const o = {}; S.movements.forEach(m => (m.tags || []).forEach(t => { o[t] = (o[t] || 0) + 1; })); return Object.keys(o).sort((a, b) => o[b] - o[a]); };
function tagField() {
  const on = parseTags(F.tags), l = allTags().slice(0, 8);
  return `<div class="field"><label for="ftg">Etiquetas</label><input class="inp" id="ftg" data-f="tags" value="${esc(F.tags || '')}" placeholder="Opcional. Ej. boda, verano 2027">${l.length ? `<div class="chips">${l.map(t => `<button class="chip ${on.includes(t) ? 'on' : ''}" data-act="tagTog" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}</div>`;
}
function tagBar(q) { const l = allTags().slice(0, 12); return l.length ? `<div class="chips" aria-label="Filtrar por etiqueta">${l.map(t => `<button class="chip ${q === '#' + t ? 'on' : ''}" data-act="tagFil" data-v="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''; }

/* ---------- foto del tique (almacén privado de Supabase) ---------- */
const BUCKET = 'tiques';
function attField() { return CFG.nube2 ? `<div class="row between card" style="padding:12px 14px"><div><b>Foto del tique</b><div class="hint">${F.file ? 'Se subirá al guardar' : F.att ? 'Guardada en tu cuenta' : 'Opcional'}</div></div><div class="row" style="gap:8px">${F.att && !F.file ? `<button class="btn ghost sm" data-act="attView">Ver</button>` : ''}<label class="btn ghost sm filebtn">${F.att || F.file ? 'Cambiar' : 'Añadir'}<input type="file" id="tqf" accept="image/*"></label>${F.att || F.file ? '<button class="btn ghost sm" data-act="attDel">Quitar</button>' : ''}</div></div>` : ''; }
async function attUpload(id, blob, old) {
  const path = USER.id + '/' + uid('t') + '.jpg';
  try {
    const { error } = await SB.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' }); if (error) throw error;
    const m = S.movements.find(x => x.id === id); if (!m) return attRemove([path]); m.att = path; save(); if (old) attRemove([old]); toast('Foto guardada');
  } catch (e) { toast('No se pudo subir la foto. El movimiento sí está guardado.'); }
}
function attRemove(l) { if (l.length && CFG.nube2) SB.storage.from(BUCKET).remove(l).catch(() => { }); }
async function attView() {
  try {
    const { data, error } = await SB.storage.from(BUCKET).download(F.att); if (error) throw error;
    const u = URL.createObjectURL(data), d = document.createElement('div'); d.id = 'pic'; d.dataset.act = 'picClose'; d.dataset.u = u; d.innerHTML = `<img src="${u}" alt="Foto del tique"><button class="iconbtn" data-act="picClose" aria-label="Cerrar">${I.x}</button>`; document.body.appendChild(d);
  } catch (e) { toast('No se pudo abrir la foto'); }
}
function picClose() { const d = $('#pic'); if (d) { URL.revokeObjectURL(d.dataset.u); d.remove(); } }

/* ---------- categorías con icono ---------- */
function catIconForm() {
  const cur = iconKey(FORM.cat);
  return head(FORM.cat) + `<div class="hint">Elige el icono de esta categoría.</div><div class="icpick">${PICK.map(k => `<button class="${cur === k ? 'on' : ''}" data-act="icSet" data-v="${k}" aria-label="${ICONS[k][0]}" title="${ICONS[k][0]}">${icKey(k)}</button>`).join('')}</div>`;
}

/* ---------- pantallas vacías y primeros pasos ---------- */
function emptyBox(ic, t, s, act, l) { return `<div class="emptybox"><span class="eb">${svgI(ic, 30)}</span><b>${t}</b><div class="hint">${s}</div>${act ? `<button class="btn sm" data-act="${act}">${l}</button>` : ''}</div>`; }
function homeEmpty() {
  const st = [[S.accounts.length, 'bank', 'Añade tu banco', 'Con el saldo que tienes ahora', 'newAcc'], [0, 'cart', 'Apunta tu primer gasto', 'Tardas unos segundos', 'newMov'], [0, 'upload', 'O importa los de tu banco', 'Con el extracto en CSV', 'imp'], [Object.keys(S.budgets).length, 'pie', 'Ponte un límite', 'Presupuesto por categoría', 'budgets'], [S.photo || S.look.accent, 'heart', 'Hazla tuya', 'Tu foto y tu color', 'goLook']];
  const cash = sum(S.accounts, a => accBal(a)), invs = sum(S.investments, i => invValue(i));
  return topbar(S.settings.name ? 'Hola, ' + S.settings.name : 'Hola', 'Tu resumen', '', `<button data-act="profile" aria-label="Tu perfil">${avatar()}</button>`) + `<main><section class="hero"><div class="lbl">Patrimonio total</div><div class="big num">${eur(cash + invs + bienes() - deudas())}</div><div class="sub">En cuanto añadas movimientos verás aquí tu evolución</div><div style="height:8px"></div></section>
  <div class="card s12"><h2>Primeros pasos</h2><div class="list">${st.map(([ok, ic, t, s, a]) => `<button class="item" data-act="${a}">${ok ? '<span class="ic okk">✓</span>' : icKey(ic)}<span class="grow"><div class="t">${t}</div><div class="s">${ok ? 'Hecho' : s}</div></span><span class="muted" style="width:18px">${I.right}</span></button>`).join('')}</div></div></main>`;
}

/* ---------- eliminar la cuenta ---------- */
const privLink = () => CFG.responsable && CFG.contacto ? '<a class="plink" href="privacidad.html" target="_blank" rel="noopener">Política de privacidad</a>' : '';
function byeForm() {
  return head('Eliminar cuenta') + `<div class="hint">Se borrarán <b>para siempre</b> tu usuario, tus movimientos, tus fotos y todo lo demás, en todos tus dispositivos. No se puede deshacer.</div><button class="btn ghost block" data-act="exportData">Antes, guardar una copia</button>
  <div class="field"><label for="by1">Tu contraseña</label><input class="inp" id="by1" type="password" autocomplete="current-password" data-f="pw"></div>${field('by2', 'Escribe ELIMINAR para confirmar', FORM.w || '', { f: 'w' })}<button class="btn danger block" data-act="bye">Eliminar mi cuenta</button>`;
}
async function bye() {
  if ((FORM.w || '').trim().toUpperCase() !== 'ELIMINAR') return toast('Escribe ELIMINAR para confirmar'); if (FORM.busy) return; FORM.busy = 1; const pw = FORM.pw || '';
  try {
    const a = await SB.auth.signInWithPassword({ email: USER.email, password: pw }); if (a.error) { FORM.busy = 0; return toast(authErr(a.error)); }
    clearTimeout(SY.timer); clearTimeout(SY.retry); SY.ready = false;
    for (let i = 0; i < 100; i++) { const { data, error } = await SB.storage.from(BUCKET).list(USER.id, { limit: 100 }); if (error) throw error; if (!data.length) break; const r = await SB.storage.from(BUCKET).remove(data.map(f => USER.id + '/' + f.name)); if (r.error) throw r.error; if (r.data && !r.data.length) throw new Error('fotos'); }
    await pushOff(); const { error } = await SB.rpc('eliminar_mi_cuenta'); if (error) throw error;
    try { localStorage.removeItem(KEY); localStorage.removeItem(seenKey()); } catch (e) { }
    try { await SB.auth.signOut({ scope: 'local' }); } catch (e) { } location.reload();
  } catch (e) { SY.ready = true; FORM.busy = 0; toast('No se pudo eliminar la cuenta. Inténtalo de nuevo.'); }
}

/* ---------- acciones ---------- */
const ACT_PLUS = {
  profile: () => reopen(profileForm), photoDel: () => { S.photo = ''; save(); reopen(profileForm); },
  goLook: () => { UI.tab = 'wal'; render(); const e = $('.looks'); if (e) e.scrollIntoView({ block: 'center' }); },
  undo: () => undo(),
  debtNew: () => { FORM = { name: '', kind: 'Hipoteca', bal: '', orig: '', fee: '', rate: '' }; reopen(debtForm); },
  debtEdit: d => { const x = debtById(d.id); FORM = { id: x.id, name: x.name, kind: x.kind, bal: fmtIn(debtBal(x)), orig: fmtIn(x.orig), fee: x.fee ? fmtIn(x.fee) : '', rate: x.rate ? fmtSh(x.rate) : '' }; reopen(debtForm); },
  debtSave: () => debtSave(), debtPay: () => debtPay(),
  debtDel: () => { if (!FORM.del) { FORM.del = true; return reopen(debtForm); } S.debts = S.debts.filter(d => d.id !== FORM.id); save(); closeSheet(); toast('Deuda eliminada'); },
  alerts: () => { try { localStorage.setItem(seenKey(), JSON.stringify(alertsList().map(a => a.id))); } catch (e) { } reopen(alertsForm); if (pushOK()) pushSub().then(s => { if (PUSH !== !!s) { PUSH = !!s; if (SHEETFN === alertsForm) reopen(alertsForm); } }).catch(() => { }); },
  push: () => pushToggle(),
  tagTog: d => { const l = parseTags(F.tags); F.tags = (l.includes(d.v) ? l.filter(t => t !== d.v) : [...l, d.v]).join(', '); reopen(addForm, true); },
  tagFil: d => { const P = UI.mov, off = P.q === '#' + d.v; if (off) { P.q = ''; if (P.m1) P.mode = P.m1; P.m1 = ''; } else { if (P.q[0] !== '#') P.m1 = P.mode; P.q = '#' + d.v; P.mode = 'A'; } render(true); },
  attView: () => attView(), attDel: () => { F.file = null; F.att = ''; reopen(addForm, true); }, picClose: () => picClose(),
  accImgDel: () => { FORM.img = ''; reopen(accForm); },
  catIcon: d => { FORM = { cat: d.v }; reopen(catIconForm); }, icSet: d => { S.icons[FORM.cat] = d.v; save(); manageCats(); },
  byeAsk: () => { FORM = { w: '', pw: '' }; reopen(byeForm); }, bye: () => bye()
};
function bootPlus() {
  ['delMov', 'delAcc', 'delInv', 'delAsset', 'delVal', 'goalDel', 'recDel', 'debtDel', 'rmCat'].forEach(k => { ACT[k] = undoable(ACT[k]); });
  document.addEventListener('change', async e => {
    const t = e.target, f = t.files && t.files[0]; if (!f || !['phf', 'tqf', 'acf'].includes(t.id)) return;
    try {
      if (t.id === 'phf') { S.photo = (await imgCanvas(f, 192, true)).toDataURL('image/jpeg', .82); save(); reopen(profileForm); }
      else if (t.id === 'acf') { const F0 = FORM, u = (await imgCanvas(f, 96, true)).toDataURL('image/jpeg', .85); if (FORM === F0 && SHEETFN === accForm) { FORM.img = u; reopen(accForm); } }
      else { const F0 = F, b = await new Promise((ok, ko) => imgCanvas(f, 1400).then(c => c.toBlob(x => x ? ok(x) : ko(), 'image/jpeg', .72), ko)); if (F === F0 && SHEETFN === addForm) { F.file = b; reopen(addForm, true); } }
    } catch (x) { toast('No se pudo leer esa imagen'); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#pic')) { e.stopPropagation(); picClose(); } }, true);
}
