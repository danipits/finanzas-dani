# Finanzas Dani

App de finanzas personales para iPhone, Android y ordenador: gastos, ingresos, inversiones, patrimonio e informes.

- **Se instala desde el navegador** (PWA). No pasa por el App Store ni necesita cuenta de desarrollador de Apple.
- **Cada usuario tiene su cuenta** (email y contraseña) y sus datos se guardan en Supabase, en la UE (Frankfurt).
- **Sincroniza** entre el móvil y el ordenador, y **funciona sin conexión**: guarda una copia en el dispositivo y la sube cuando vuelve internet.
- **Vista de móvil y de ordenador** con el mismo enlace: desde 1000 px de ancho aparece el menú lateral y las tarjetas en columnas.
- **Color a elección de cada usuario**, guardado en su cuenta.
- **Presupuestos por categoría, movimientos recurrentes, previsión de fin de mes, metas de ahorro e importación de extractos CSV** del banco.
- **Iconos por categoría, bancos reconocibles, foto de perfil, deudas, etiquetas, comparación con el mes anterior, avisos y deshacer.**
- **Face ID / huella con PIN de respaldo** para abrir la app.
- **Acceso solo por invitación**: nadie puede registrarse por su cuenta.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html`, `styles.css`, `app.js` | La app |
| `extras.js` | Colores, presupuestos, recurrentes, metas e importación de extractos |
| `plus.js` | Iconos, bancos, perfil, deshacer, comparativa, deudas, avisos, etiquetas, tiques y baja |
| `privacidad.html` | Política de privacidad |
| `config.js` | Dirección del proyecto de Supabase y clave *publishable* (pública a propósito) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Lo que permite instalarla y abrirla sin conexión |
| `vendor/supabase.js` | Cliente oficial de Supabase (v2.121.0), incluido para no depender de terceros |
| `assets/fonts/` | Tipografía Plus Jakarta Sans (licencia OFL), servida desde la propia app y no desde Google (por el RGPD) |
| `supabase/schema.sql` | Tabla y reglas de seguridad de la base de datos |
| `supabase/plus.sql` | Opcional: fotos de tiques, eliminar cuenta y avisos |
| `supabase/functions/avisos/` | Opcional: envío diario de avisos al móvil |

## Puesta en marcha (una sola vez)

1. **Base de datos:** en Supabase, abre *SQL Editor → New query*, pega `supabase/schema.sql` y pulsa *Run*.
2. **Registro cerrado:** en *Authentication → Sign In / Providers*, desactiva *Allow new users to sign up*.
3. **Publicar la web:** en GitHub, *Settings → Pages → Deploy from a branch → main / (root)*.
4. **Direcciones de la app en Supabase:** en *Authentication → URL Configuration*, pon la dirección de la web como *Site URL* y añádela también en *Redirect URLs*.

## Funciones que hay que activar

Sin estos pasos la app funciona igual; simplemente no muestra esas opciones.

**Foto del tique y eliminar cuenta:** ejecuta `supabase/plus.sql` en *SQL Editor* y pon `nube2: true` en `config.js`.

**Política de privacidad:** rellena `responsable` y `contacto` en `config.js` (serán públicos). El enlace aparece en la entrada y en *Tu cuenta*. Es un texto base: conviene que lo revise un profesional antes de ofrecer la app a clientes.

**Avisos en el móvil** (recibo de mañana y presupuestos casi agotados):

1. Ejecuta `supabase/plus.sql`.
2. Genera las claves con `npx web-push generate-vapid-keys`. La pública va en `avisos` de `config.js`. La privada **nunca** se sube al repositorio.
3. En *Edge Functions*, crea la función `avisos` con los dos archivos de `supabase/functions/avisos/` y desactiva *Verify JWT* (se protege con su propia clave).
4. En *Edge Functions → Secrets*, añade `VAPID_PUBLIC`, `VAPID_PRIVATE`, `VAPID_CONTACTO` (`mailto:` y un email) y `CRON_SECRET` (una clave larga inventada).
5. En *Integrations → Cron*, crea una tarea diaria (`0 17 * * *`, hora UTC) que haga POST a la función con la cabecera `x-cron-secret` y esa misma clave.

En iPhone los avisos solo funcionan con la app instalada en la pantalla de inicio (iOS 16.4 o posterior).

## Dar de alta a un usuario

En Supabase: *Authentication → Users → Add user → Create new user*. Escribe su email y una contraseña provisional y marca *Auto Confirm User*. Pásale la dirección de la app y la contraseña; puede cambiarla en *Mi dinero → Tu cuenta*.

> *Invite user* también funciona, pero el servidor de correo gratuito de Supabase solo envía emails a los miembros de tu equipo y tiene un límite de pocos correos por hora. Para invitar a clientes por email hace falta configurar un servidor de correo propio (por ejemplo Resend o Brevo, ambos con plan gratuito) en *Authentication → Emails → SMTP Settings*.

## Seguridad

- Cada usuario solo puede leer y escribir su propia fila (Row Level Security). La clave de `config.js` no da acceso a los datos de nadie sin iniciar sesión.
- **Nunca** pongas en este repositorio la clave *secret* ni la *service_role* de Supabase.
- El service worker no guarda en caché ninguna respuesta de Supabase.
- Al cerrar sesión se borra la copia local de ese dispositivo.
