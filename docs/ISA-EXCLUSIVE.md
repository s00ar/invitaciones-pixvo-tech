# Invitación exclusiva y Save the Date

La composición exclusiva usa el documento v1 de Pixvo y el mismo servicio de RSVP, propietario, borrador, snapshot publicado y exportación CSV que las demás invitaciones. El Save the Date es una ruta independiente y utiliza una sola foto del bloque de galería. Las fotos y los datos del cliente se guardan fuera de Git.

## Preparar vista previa local

1. Crear `.data/isa/manifest.json` como arreglo JSON de cinco rutas absolutas a las fotos originales, en este orden: portada, retrato, sección de vestimenta, cierre, foto de los globos. El archivo está ignorado por Git.
2. Crear `.data/isa/brief.json` con un `InvitationDocument` v1 válido. Partir de `makeDocument("pixvo-free-xv")` y completar evento, `hero`, `countdown`, `venues`, `dressCode`, `rsvp`, `gifts` y `gallery`. El cierre de RSVP es el instante de las 00:00 del día posterior al último día admitido. Mantener el número de WhatsApp vacío hasta recibirlo. Este archivo privado no se distribuye.
3. Ejecutar `npx tsx scripts/prepare-isa.ts` para optimizar las cinco imágenes en WebP dentro de `.data/isa/`. No modifica los originales.
4. Copiar los MP3 aportados a `.data/isa/invitation.mp3` y `.data/isa/save-the-date.mp3`. Son archivos privados ignorados por Git. En la vista local se sirven solo con `PIXVO_LOCAL_DEV=1` y admiten solicitudes de rango.
5. Ejecutar `npm run dev:local`. Abrir `/exclusivas/isa-xv/preview` y `/exclusivas/isa-xv/preview?piece=save-the-date`. Estas rutas locales muestran la pieza completa y el Save the Date, pero deshabilitan el envío de RSVP. Cada control de música inicia su pista después de una acción del visitante.

## Preparar el evento alojado

1. Aplicar `202612180001_isa_exclusive.sql` mediante el runner de migraciones o regenerar y ejecutar `supabase/bootstrap.sql`. No hay migración automática al iniciar la app.
2. Crear la cuenta propietaria en Pixvo y configurar en el entorno privado `ISA_OWNER_EMAIL`, `ISA_BRIEF_FILE` e `ISA_PHOTO_MANIFEST`. Ejecutar `npx tsx scripts/prepare-isa.ts` con credenciales autorizadas. El script valida el documento, crea el borrador y sube cinco WebP por el servicio de medios privados. Repetirlo conserva un borrador ya preparado y no publica ni acredita pagos.
3. Configurar `ISA_AUDIO_FILE` y `ISA_SAVE_AUDIO_FILE` con las rutas absolutas de los dos MP3/M4A autorizados y ejecutar de nuevo. El script los sube por separado a Storage privado y conserva sus referencias en el mismo borrador versionado. La invitación y el Save the Date usan cada uno su pista; ambas requieren un gesto del visitante para reproducir. Si falta una pista, esa pieza informa configuración pendiente. Confirmar los derechos de uso antes de publicar.
4. Cuando se confirme el número, establecer `ISA_NOTIFY_WHATSAPP` en formato internacional con `+` y ejecutar de nuevo el script. Si el evento ya existe y pertenece a la misma cuenta, actualiza solamente ese número; si la variable permanece vacía, conserva un número previamente configurado. Sin número, el RSVP se guarda en Pixvo y no se genera enlace a WhatsApp.
5. El propietario revisa el borrador en `/exclusivas/isa-xv/preview`. La publicación se realiza por el flujo de Pixvo con derecho verificado; el script no la ejecuta. Tras publicar, `/exclusivas/isa-xv` y `/exclusivas/isa-xv/save-the-date` muestran el snapshot activo. Las confirmaciones se consultan y exportan desde el panel del propietario.

No se ejecutaron cobros, SQL remoto ni publicación por preparar estas piezas. Las rutas alojadas necesitan base, cuenta y medios configurados. La vista previa local se limita al equipo de desarrollo.
