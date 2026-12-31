// Envía los avisos del día. La llama el programador de Supabase una vez al día (ver README).
// Secretos necesarios: VAPID_PUBLIC, VAPID_PRIVATE, VAPID_CONTACTO (mailto:...) y CRON_SECRET.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import { avisosDe, hoyMadrid, pendiente } from './logica.js';

Deno.serve(async (req) => {
  const clave = Deno.env.get('CRON_SECRET');
  if (!clave || req.headers.get('x-cron-secret') !== clave) return new Response('no', { status: 401 });
  webpush.setVapidDetails(Deno.env.get('VAPID_CONTACTO')!, Deno.env.get('VAPID_PUBLIC')!, Deno.env.get('VAPID_PRIVATE')!);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const hoy = hoyMadrid();
  const { data: subs, error } = await db.from('avisos').select('endpoint,user_id,sub,ultimo');
  if (error) return new Response('error', { status: 500 });
  let enviados = 0;
  for (const uid of new Set(subs.map((s) => s.user_id))) {
    const { data: fila } = await db.from('finanzas').select('data').eq('user_id', uid).maybeSingle();
    if (!fila) continue;
    const aviso = avisosDe(fila.data, hoy);
    for (const s of subs.filter((x) => x.user_id === uid)) {
      const p = pendiente(aviso, s.ultimo);
      if (!p) continue;
      try {
        await webpush.sendNotification(s.sub, JSON.stringify({ t: p.t, b: p.b }), { TTL: 43200 });
        await db.from('avisos').update({ ultimo: p.ultimo }).eq('endpoint', s.endpoint);
        enviados++;
      } catch (e) {
        if ([404, 410].includes((e as { statusCode?: number }).statusCode ?? 0)) await db.from('avisos').delete().eq('endpoint', s.endpoint);
      }
    }
  }
  return Response.json({ enviados });
});
