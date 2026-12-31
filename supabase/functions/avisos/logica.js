/* Decide qué avisar a un usuario. Sin importes: el texto se ve con el móvil bloqueado. */
export function hoyMadrid(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora);
}
export function avisosDe(d, hoy) {
  const [y, m, dd] = hoy.split('-').map(Number), man = new Date(Date.UTC(y, m - 1, dd + 1)).toISOString().slice(0, 10), mes = hoy.slice(0, 7), partes = [], firma = [];
  const cuentas = new Set((d.accounts || []).map(a => a.id));
  const rec = (d.recurring || []).filter(r => !r.off && r.next === man && cuentas.has(r.acc)).map(r => r.note || r.cat);
  if (rec.length) { partes.push('Mañana: ' + rec.slice(0, 3).join(', ') + (rec.length > 3 ? ' y más' : '')); firma.push(man + rec.join('|')); }
  const gasto = {};
  (d.movements || []).forEach(x => { if (x.type === 'gasto' && !x.nc && x.date.slice(0, 7) === mes) gasto[x.cat] = (gasto[x.cat] || 0) + x.amount; });
  const pas = [], casi = [];
  Object.entries(d.budgets || {}).forEach(([c, max]) => { const g = gasto[c] || 0; if (!(max > 0)) return; if (g > max) pas.push(c); else if (g >= max * 0.8) casi.push(c); });
  if (pas.length) partes.push('Presupuesto superado: ' + pas.slice(0, 3).join(', '));
  if (casi.length) partes.push('Presupuesto casi agotado: ' + casi.slice(0, 3).join(', '));
  if (pas.length || casi.length) firma.push(mes + '+' + pas.sort().join('|') + '~' + casi.sort().join('|'));
  return partes.length ? { t: 'Finanzas', b: partes.join('. '), presupuesto: firma.find(f => f.startsWith(mes + '+')) || '', recibos: rec.length ? firma[0] : '' } : null;
}
/* evita repetir: el recibo se avisa una vez y el presupuesto solo cuando cambia */
export function pendiente(aviso, ultimo) {
  if (!aviso) return null;
  const antes = String(ultimo || '').split('\n'), rec = aviso.recibos && !antes.includes(aviso.recibos), pre = aviso.presupuesto && !antes.includes(aviso.presupuesto);
  if (!rec && !pre) return null;
  const b = aviso.b.split('. ').filter(x => x.startsWith('Mañana') ? rec : pre).join('. ');
  return { t: aviso.t, b, ultimo: [aviso.recibos, aviso.presupuesto].filter(Boolean).join('\n') };
}
