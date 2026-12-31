# Finanzas Dani

App de finanzas personales para iPhone, Android y ordenador: gastos, ingresos, inversiones, patrimonio e informes.

- **Se instala desde el navegador** (PWA). No pasa por el App Store ni necesita cuenta de desarrollador de Apple.
- **Cada usuario tiene su cuenta** (email y contraseña) y sus datos se guardan en Supabase, en la UE (Frankfurt).
- **Sincroniza** entre el móvil y el ordenador, y **funciona sin conexión**: guarda una copia en el dispositivo y la sube cuando vuelve internet.
- **Vista de móvil y de ordenador** con el mismo enlace: desde 1000 px de ancho aparece el menú lateral y las tarjetas en columnas.
- **Color a elección de cada usuario**, guardado en su cuenta.
- **Presupuestos por categoría, movimientos recurrentes, previsión de fin de mes, metas de ahorro e importación de extractos CSV** del banco.
- **Face ID / huella con PIN de respaldo** para abrir la app.
- **Acceso solo por invitación**: nadie puede registrarse por su cuenta.

## Archivos

| Archivo | Qué es |
|---|---|
| `index.html`, `styles.css`, `app.js` | La app |
| `extras.js` | Colores, presupuestos, recurrentes, metas e importación de extractos |
| `config.js` | Dirección del proyecto de Supabase y clave *publishable* (pública a propósito) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Lo que permite instalarla y abrirla sin conexión |
| `vendor/supabase.js` | Cliente oficial de Supabase (v2.121.0), incluido para no depender de terceros |
| `assets/fonts/` | Tipografía Plus Jakarta Sans (licencia OFL), servida desde la propia app y no desde Google (por el RGPD) |
| `supabase/schema.sql` | Tabla y reglas de seguridad de la base de datos |

## Puesta en marcha (una sola vez)

1. **Base de datos:** en Supabase, abre *SQL Editor → New query*, pega `supabase/schema.sql` y pulsa *Run*.
2. **Registro cerrado:** en *Authentication → Sign In / Providers*, desactiva *Allow new users to sign up*.
3. **Publicar la web:** en GitHub, *Settings → Pages → Deploy from a branch → main / (root)*.
4. **Direcciones de la app en Supabase:** en *Authentication → URL Configuration*, pon la dirección de la web como *Site URL* y añádela también en *Redirect URLs*.

## Dar de alta a un usuario

En Supabase: *Authentication → Users → Add user → Create new user*. Escribe su email y una contraseña provisional y marca *Auto Confirm User*. Pásale la dirección de la app y la contraseña; puede cambiarla en *Mi dinero → Tu cuenta*.

> *Invite user* también funciona, pero el servidor de correo gratuito de Supabase solo envía emails a los miembros de tu equipo y tiene un límite de pocos correos por hora. Para invitar a clientes por email hace falta configurar un servidor de correo propio (por ejemplo Resend o Brevo, ambos con plan gratuito) en *Authentication → Emails → SMTP Settings*.

## Seguridad

- Cada usuario solo puede leer y escribir su propia fila (Row Level Security). La clave de `config.js` no da acceso a los datos de nadie sin iniciar sesión.
- **Nunca** pongas en este repositorio la clave *secret* ni la *service_role* de Supabase.
- El service worker no guarda en caché ninguna respuesta de Supabase.
- Al cerrar sesión se borra la copia local de ese dispositivo.
