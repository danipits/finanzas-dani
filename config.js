/* Conexión con Supabase.
   La clave "publishable" es pública a propósito: va dentro de la app.
   Los datos están protegidos por las reglas de la base de datos (RLS): cada usuario solo puede leer y escribir lo suyo.
   NUNCA pongas aquí la clave "secret" ni la "service_role". */
window.FD_CONFIG = {
  url: 'https://pwsisgjatmeuateehrfz.supabase.co',
  key: 'sb_publishable_Ru6LwaPbmtGCWFuRPdPVRg_p7D1C1JP',

  /* Pasos opcionales (ver README, «Funciones que hay que activar») */
  nube2: false,      /* true después de ejecutar supabase/plus.sql: foto del tique y eliminar cuenta */
  avisos: '',        /* clave PÚBLICA de avisos (VAPID); vacía = sin avisos en el móvil */
  responsable: '',   /* nombre o empresa que sale en la política de privacidad */
  contacto: ''       /* email público de contacto para privacidad */
};
