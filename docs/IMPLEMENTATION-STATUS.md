# Estado de implementación — 2026-10-31

## Hitos

### Accesos de clientes desde administración

Las altas, activaciones, transferencias y sustituciones de contraseña requieren una casilla de confirmación en el panel. Se verificó en Chromium que el botón queda deshabilitado hasta marcarla.

En `/admin`, Accesos permite buscar por correo o abrir Gestionar acceso desde una invitación. El servidor revalida el rol de administrador y distingue altas, activaciones pendientes y restablecimientos explícitos. Usa Supabase Auth Admin con la configuración privada existente. La clave aleatoria se muestra en el mensaje para copiar durante cinco minutos como máximo. El mensaje incluye las vistas privadas disponibles y el panel de respuestas. El cliente puede cambiarla en Mi perfil. La auditoría guarda la operación y los identificadores, sin clave ni correo.

La vinculación transfiere únicamente borradores propios sin pedidos, publicaciones, archivos, invitados ni diseños exclusivos. Las cuentas ya vinculadas mantienen sus invitaciones. No se modifican pagos ni el estado de publicación. La prueba `tests/e2e/access.spec.ts` cubre el flujo local en Chromium, permisos, portapapeles, cambio de contraseña, vinculación y auditoría. La activación real depende de la sesión de administración y de Supabase.

| Hito | Implementación | Evidencia disponible |
|---|---|---|
| Base, identidad y catálogo | Next.js/React/TypeScript; tokens Pixvo, logos propios, landing, planes sin precios inventados, filtros por URL y 27 previews | Catálogo visible y responsive probado en Chromium |
| Editor y persistencia | Documento versionado; cinco composiciones; formularios de evento/estilo/bloques, medios privados, historial 50 pasos, autosave con revisión, recuperación, comparación | Tests de conflictos, persistencia y recuperación de red; capturas desktop/móvil |
| Publicación y RSVP | Snapshots inmutables, derechos por plan, enlaces abiertos/personales, cupos, sí/no, actualización por token, CSV, QR e ICS | Servicios PostgreSQL y recorridos de navegador; QR decodificado |
| Pagos | Checkout Pro Orders API y webhook firmado; consulta al proveedor, validación de order/vendedor/importe/moneda/entorno, idempotencia | Migración SQL 004 y sandbox externo pendientes; ver MERCADOPAGO.md |
| Administración | Planes/precios/beneficios, disponibilidad de templates, pausa de eventos, pagos verificados, encargos y auditoría | Acceso por rol y cambios auditados probados |
| Operación y QA | Migraciones, seed, env example, lockfile, runtime, guía de staging/rollback y CI | Verificado localmente; CI preparado |

## Límites confirmados

- No hay credenciales de Supabase ni Mercado Pago aportadas al entorno. La app muestra configuración pendiente, sin fingir correo, checkout o aprobación.
- Se usa PGlite/PostgreSQL persistente en desarrollo. RLS se prueba con roles separados y dos usuarios de fixture. Falta repetirlo con dos usuarios reales de Supabase alojado y con Storage real.
- Las pruebas de publicación usan órdenes ficticias preparadas solo en la base aislada de tests. No son pagos de sandbox del proveedor y no hay endpoint de bypass en la aplicación.
- El hito inicial se verificó localmente. La actualización a Hostinger fue autorizada después por el titular; ver registro al final. No se ejecutaron cobros reales ni se afirma paridad con paneles privados del competidor.
- Fuentes locales con fallbacks explícitos; sin archivos de fuentes ni fotos/música ajenas redistribuidas. research/media no se importa en la app.
- Video/audio se inspeccionan por firma/tamaño; no se transcodifican ni analizan con antivirus. Imágenes sí se decodifican, optimizan y se eliminan metadatos.
- Limpieza irreversible de medios y retención requieren política del titular. Las referencias de snapshots se conservan.
- Privacidad/condiciones, contacto, adicionales y permanencia comercial definitivos pendientes antes de habilitar ventas. Los tres precios base fueron aprobados después por el titular; ver actualización de precios al final.
- El remoto de aplicación es público. Durante la tarea se publicó main en 8c07bd7 con el historial previo del kit. La rama codex/pixvo-platform retira research/media del árbol distribuido y conserva las copias locales ignoradas. No reescribe el historial ya publicado.

## Verificación

- 23 pruebas de dominio/servicios pasaron, incluyendo crear/editar/publicar los 27 presets, RLS, acceso ajeno, medios, firma, checkout/webhook con stub, duplicados concurrentes, snapshot, rollback, RSVP/cupos, CSV e ICS.
- Los siete recorridos E2E pasaron tras npm ci: responsive, selección a través del registro, editor/undo/template/publicación/QR/RSVP/CSV, accesibilidad/teclado, propietarios, red/recuperación/conflicto y administración.
- Build de producción: PASS, sin advertencias de trazado. Lint: PASS sin advertencias. Typecheck: PASS con next typegen. npm ci: PASS sobre Node 24.22.2. Bundle cliente sin referencias a Somos Web, research/media ni variable service-role.
- Auditoría inicial: npm audit --omit=dev sin vulnerabilidades; auditoría completa con 16 moderadas de ESLint/minimatch. Corregidas posteriormente en la actualización de dependencias registrada al final; no se aplicó un downgrade mayor automático.

Comandos ejecutados: npm ci; npm run lint; npm run typecheck; npm test (23/23); npm run build; npm run test:e2e (7/7); npm audit --omit=dev; python scripts/validate.py. Evidencias: docs/qa/verification.txt y siete capturas en docs/qa/. CI en GitHub se define en .github/workflows/checks.yml; su ejecución remota se consulta en el PR. Ver README.md y DEPLOYMENT.md para reproducir instalación, staging y rollback.

## Actualización autorizada a Hostinger — 2026-10-31

El titular informó que Hostinger despliega automáticamente `main` a https://invitaciones.pixvo.tech y solicitó expresamente el push de actualización. Se integra la aplicación completa de la rama anterior y se agregan cinco muestras XV en /personalizadas, con creación editable y solicitudes a medida que conservan la selección.

La integración usa el documento v1 con `theme.sampleStyle` opcional y enum seguro: compatible con documentos y snapshots anteriores. No requiere nuevas tablas ni migraciones de base de datos. La muestra elegida se valida en servidor al crear; el cambio de estilo conserva datos, bloques y medios. El catálogo original mantiene sus 27 presets.

Pruebas: lint, typecheck y build pasan; 26 tests de servicios pasan (incluyen crear, publicar y responder RSVP para las cinco muestras). El nuevo E2E local pasó: cinco estilos en 360/390/768/1440 px, axe WCAG A/AA, selección a través del login, autosave/reapertura/cambio de estilo, encargo persistente y rechazo de estilos inválidos. Se revisaron visualmente las cinco capturas móviles y la galería. Evidencias: docs/qa/muestras-xv.png y docs/qa/muestra-sobre-premium-mobile.png. Origen y adaptación del ZIP: assets/custom-samples/SOURCE.md.

El primer CI de muestras (41219421644) pasó los siete recorridos previos y falló por opacidad heredada que reducía el contraste del rótulo RSVP de Romántica. Se corrigió en 5b8c55e y la prueba local ya pasa. Reproducir: `npm run test:e2e -- --grep "cinco muestras XV"`; diagnóstico inicial: regla axe `color-contrast`, selector `#confirmacion > .inv-eyebrow`. El primer intento local de la suite no pudo arrancar porque un servidor de desarrollo del mismo checkout mantenía `.next/dev/lock`; detener ese servidor antes de ejecutar Playwright resolvió el arranque.

CI Linux final aprobado para el código 5b8c55e: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41219758420. Instalación limpia, lint, typecheck, 26/26 tests, build y 8/8 E2E pasan. La prueba nueva local pasó en 51,1 s; suite completa en CI en 1,1 min. El servidor local habitual se restauró en http://localhost:3000 después de las pruebas.

Push autorizado completado: main avanzó sin force-push de 8c07bd7 a 47255eb26d326050b0c1bee5d265aae52d91a4d8. Se confirmó el SHA remoto mediante la API de GitHub. Incluye la plataforma completa y las cinco muestras. Los commits posteriores a ese SHA solo actualizan evidencias y estado del despliegue.

Hostinger no dispone de herramientas MCP conectadas en esta sesión. Se reutilizó el auto-despliegue indicado por el titular, sin cambiar hosting, DNS, variables ni credenciales. El dominio devolvía 403 antes de la actualización y, tras el push y una segunda comprobación en navegador, sigue devolviendo `403 Forbidden / Access to this resource on the server is denied!`; `/personalizadas` devuelve 404. Ambas respuestas vienen de `hcdn` y no muestran la aplicación. No se afirma despliegue finalizado ni se atribuye el error a una causa no inspeccionada.

Reproducción HTTP: `curl.exe -I https://invitaciones.pixvo.tech/` y `curl.exe -I https://invitaciones.pixvo.tech/personalizadas`; también se verificaron solicitudes GET y el navegador. Bloqueo externo concreto: no hay acceso al estado ni al log del despliegue de Hostinger; GitHub no expone deployments del proveedor. En hPanel, revisar el despliegue asociado a main y su log, confirmar que la aplicación esté configurada para Node.js/Next.js con `npm ci`, `npm run build` y `npm start`, y verificar las variables/migraciones indicadas en DEPLOYMENT.md. El 403 por sí solo no permite determinar si el proceso de construcción falló, no comenzó o si el dominio está sirviendo otro directorio.

## Precios comerciales aprobados — 2026-10-31

Básica $35.000 ARS, Interactiva $60.000 ARS y Premium $100.000 ARS, con descripciones aportadas por el titular y nota de adicionales según funcionalidades extra. La landing y /precios comparten el mismo componente; el editor/checkout lee esos planes desde PostgreSQL. Se mantienen IDs internos y snapshots previos; migración 202610310003 para instalaciones existentes y seed con los importes aprobados para bases nuevas. Básica habilita audio autorizado conforme a la descripción. El catálogo identifica los niveles con los nuevos nombres.

Google Sheets se muestra como integración pendiente: no hay conector implementado ni se finge sincronización. El registro RSVP persistente y CSV permanecen disponibles. WhatsApp sigue siendo un complemento configurable. Diseño personalizado/exclusivo corresponde al servicio de Pixvo; no se afirma generación automática de diseños a medida. No se habilitan pagos ni se ejecutan cobros al configurar estos valores.

Verificación local: lint y typecheck pasan; 27/27 tests de servicios pasan, incluyendo actualización de precios heredados, ejecución única de la migración, conservación de ajustes administrativos posteriores y snapshots de órdenes sin cambios. El recorrido E2E de landing/catálogo/precios pasó en 32,4 s: importes y nombres en / y /precios, sin desborde en 360/390/768/1440 px y axe WCAG A/AA en precios. Capturas desktop y móvil revisadas en docs/qa/precios-*.png. El servidor habitual se restauró en localhost:3000 y la página de precios se verificó contra la base persistente local.

CI Linux aprobado para 2d5570d: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41220596116. `npm ci`, lint, typecheck, 27/27 tests, build y 8/8 E2E pasan. No hay DATABASE_URL ni configuración de Supabase en el entorno local; la migración de precios no se ejecutó contra producción. Para aplicar los importes al checkout de una base existente usar el runner documentado en README/DEPLOYMENT con credenciales del entorno correspondiente. Publicar código no habilita Mercado Pago ni integra Google Sheets.

## Inicialización de Supabase y error de renderizado — 2026-10-31

Después de que el titular configurara una Web App y sus variables, el dominio pasó a devolver un error de la aplicación: portada y `/api/plans` responden HTTP 500. La consola muestra React 441, que corresponde a un fallo de renderizado de Server Components con detalles ocultos en producción. Se verificó con una lectura pública de la API de Supabase que `public.plans` devuelve 404/PGRST205 (tabla no encontrada en schema cache). Esto confirma que el esquema no está disponible para la aplicación; falta comprobar con los logs privados si hay además un problema de conexión PostgreSQL. No se accedió a secretos ni se ejecutó SQL remoto.

Se agrega `supabase/bootstrap.sql`, generado desde las migraciones existentes y el catálogo saneado, para que el titular pueda inicializar desde SQL Editor sin compartir credenciales. Incluye las tres migraciones, políticas por propietario, bucket privado, 27 templates y los tres precios aprobados; conserva ajustes y datos en repeticiones y aborta ante un esquema previo sin historial. El botón Reintentar usa `retry()` conforme a la guía local de Next 16.4 para volver a solicitar los datos del servidor.

Verificación local: lint y typecheck pasan; 29/29 tests pasan. Dos pruebas nuevas ejecutan el SQL completo sobre PostgreSQL/PGlite con schemas auth/storage simulados, verifican seed, bucket privado, permisos, repetición y rollback ante una base ajena. También se comprobó la generación reproducible con saltos de línea Windows/Linux. Esto no sustituye la ejecución en Supabase alojado: aún debe realizarla el titular o un entorno autorizado con conexión privada. Se entregó el artefacto probado para SQL Editor y se solicitó el resultado y el log de servidor para comprobar después las rutas reales.

CI Linux final aprobado para 8d33a1b: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41236146426. Instalación limpia, lint, typecheck, 29/29 tests, build y 8/8 E2E pasan. El CI inicial de esta actualización también pasó (68ba494, run 41236003935). No hay credenciales privadas locales ni herramientas de Hostinger/Supabase operativas para ejecutar la migración remotamente; producción queda pendiente de la ejecución del SQL y nueva verificación HTTP, no se marca resuelta con el CI.

## CA PostgreSQL en Hostinger — 2026-10-31

El log aportado por el titular confirma `self-signed certificate in certificate chain` en pg-pool al cargar datos; el aviso sobre `sslmode=require` es una deprecación distinta de ese fallo. El titular aportó el certificado CA público descargado de Supabase: Root 2021 CA, válido hasta abril de 2031. Su procedencia y fingerprint están en certs/README.md. Se integra automáticamente solo en los hosts PostgreSQL de Supabase, con validación de cadena y hostname. La opción `DATABASE_SSL_CA` permite una sustitución autorizada en una rotación. Runtime, migraciones y seed comparten configuración; Next incluye el certificado en el artefacto del servidor y el CI comprueba el trazado.

Se comprobó un handshake real contra el pooler de la región del proyecto: `authorized=true`, con CA/hostname verificados, sin enviar usuario, contraseña ni SQL. Es una prueba de transporte, no de autenticación a la base. Cinco tests nuevos cubren selección restringida de CA, parser de pg, valores inválidos, negociación SSLRequest, rechazo de CA desconocida y hostname incorrecto. El primer test TLS genérico fue interceptado por el software de inspección TLS local; se verificó la diferencia de certificado y se ajustó el test al protocolo SSLRequest real que utiliza PostgreSQL. No se deshabilitó el antivirus ni la verificación TLS.

CI Linux aprobado para cdc6142: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41238714543. Instalación limpia, lint, tipos, 34/34 tests, build, comprobación del certificado en el trazado de producción y 8/8 E2E pasan. Local: 34/34 tests, lint y tipos pasan; los cinco tests TLS se repitieron tras la corrección final. El primer CI (41238567366) detectó TS2339 en el fixture de red al asumir Buffer en vez de string | Buffer; se agregó una comprobación explícita antes de equals, sin cambiar el comportamiento productivo. El build local previo encontró el mismo error antes de la corrección; el build final comprobado es el de Linux. La inicialización SQL y verificación de aplicación remota siguen pendientes; no se afirma acceso autenticado a PostgreSQL ni solución de producción basándose solo en CI o TLS.

## Sitio operativo y acceso Google — 2026-10-31

El titular confirmó la ejecución del bootstrap con 27/3/3 y corrigió la contraseña de DATABASE_URL en Hostinger. Comprobación HTTP posterior: portada, login y `/api/plans` devuelven 200, con los tres planes aprobados. La configuración pública de Supabase Auth devuelve `external.google=false`: el proveedor está desactivado y falta configurar su cliente OAuth. No se usaron claves privadas ni se inició sesión con una cuenta real durante el diagnóstico.

Una prueba de inicio de OAuth sin completar el login confirmó HTTP200, proveedor Google, PKCE S256 y cookie del verificador; también detectó `//auth/confirm` porque la variable canónica tiene barra final. Se comparte un constructor URL entre Google, confirmación por correo y recuperación para admitir ambas formas y preservar `next`. Se refuerza la validación de destinos locales frente a normalización de controles por URL. La guía GOOGLE-AUTH.md describe los callbacks distintos de Google/Supabase/Pixvo y la activación pendiente; las credenciales OAuth se configuran solo en Supabase.

Verificación local: lint y tipos pasan; 37/37 tests pasan. Tres tests nuevos cubren barra final, selección de invitación/recuperación, destinos externos y generación de URL/cookie PKCE con el SDK real sin credenciales ni login externo. Las pruebas específicas se repitieron tras reforzar la validación de destinos. CI Linux aprobado para 34dacb5: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41246379374. Instalación limpia, lint, tipos, 37/37 tests, build, trazado del certificado y 8/8 E2E pasan. El acceso completo con Google requiere activar/configurar el proveedor y probar con una cuenta autorizada; no se declara finalizado con un stub ni con la URL de inicio.

## Dependencias minimatch — 2026-10-31

Se verificó CVE-2026-118764 en las dos versiones que muestra Hostinger: 3.1.5 y 10.2.6, incluidas por ESLint/plugins. npm agrupa 16 alertas moderadas por dependencias afectadas. Se fija minimatch 11.0.1 y se adaptan los consumidores antiguos sin quitar reglas ni modificar el matcher. La adaptación es versionada, idempotente y exige revisión si cambia un consumidor. Se documenta su retirada futura y el aviso de soporte de ESLint 9 en SECURITY-MAINTENANCE.md. CI incorpora auditoría completa obligatoria.

La instalación limpia y las auditorías completa/producción devuelven cero vulnerabilidades. Se detectó una omisión de binarios opcionales de npm al generar el lock sobre dependencias instaladas; se contrastó con una resolución aislada y se conservaron los metadatos originales de Windows/Linux. La instalación limpia corregida pasa en ambas plataformas. Local Windows: cuatro pruebas específicas, lint y tipos pasan; una segunda ejecución del adaptador no escribe archivos. CI Linux aprobado para 59d6e1d: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41249329193. npm ci, npm audit, lint, tipos, 41/41 tests, build, trazado de CA y 8/8 E2E pasan. Los correos aportados corresponden a commits históricos 61d0867/53496f7; el último main previo 4654f62 también tiene CI aprobado (41246685193). Queda pendiente verificar el escaneo privado de Hostinger tras desplegar este parche; no se afirma que su lista ya esté actualizada.

## Checkout Pro con Orders — 2026-11-01

El panel aportado por el titular advierte que Preferences será discontinuada pronto. Se corrige la recomendación previa: las aplicaciones nuevas deben seleccionar Checkout Pro → API de Orders. No se deduce una fecha de retirada del aviso.

El checkout usa POST /v1/orders, montos decimales string, external_reference, X-Idempotency-Key y config.online para retornos normalizados. Persiste un ID único de order y su entorno; no guarda client_token ni payloads completos. El webhook Order verifica HMAC y consulta GET /v1/orders/:id antes de acreditar. Verifica vendedor y tipo de cuenta con users/me, asociación persistida, moneda, importe y total acreditado. Solo processed/accredited otorga derechos. Credenciales de producción en sandbox se rechazan antes de crear el checkout. La compatibilidad payment queda restringida a órdenes previas; no acredita órdenes de Orders.

Las notificaciones se procesan bajo bloqueo, con deduplicación y descarte de estados anteriores. Un registro agregado por order evita que una devolución deje un intento aprobado independiente. Devoluciones totales/parciales y contracargos pausan para revisión sin borrar versiones ni RSVP. Los checkouts Preferences previos se conservan y requieren reconciliación, sin abrir otro cobro automáticamente. No hay modificaciones de variables de Hostinger ni activación de pagos.

Migración aditiva 202611010004_mercadopago_orders.sql y bootstrap regenerado (27/3/4). Se comprueba actualización desde tres migraciones, preservación del historial y restricciones de unicidad/entorno. Guía de campos, credenciales y Webhooks en MERCADOPAGO.md. Pendientes externos: aplicar SQL remoto, cargar credenciales privadas del entorno correcto y probar una compra y notificaciones reales de prueba. Las pruebas aisladas no certifican la integración externa.

Validación local inicial: 45/45 tests pasan, lint y typecheck pasan. El test adicional de upgrade primero falló por buscar el delimitador interno en vez de pixvo_apply_3; se corrigió el fixture y sus tres pruebas pasan. No hubo un fallo de aplicación de la migración. La verificación final de Linux se registra después del CI.

CI Linux aprobado para d0b6fc7: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41283811708. npm ci, npm audit (0 vulnerabilidades), lint, typecheck, 46/46 pruebas, build, trazado de CA y 8/8 E2E pasan. Evidencia completa de CI descargada localmente en .data/ci-orders.log (ignorada por Git); no contiene credenciales reales ni demuestra una compra externa. La base remota requiere aplicar la migración 004 antes de habilitar pagos.

## Respuesta de checkout incompatible — 2026-11-01

El titular reporta Respuesta de checkout incompatible después de configurar Producción. Ese punto del código solo se alcanza tras verificar la cuenta del token y recibir HTTP exitoso de POST /v1/orders; no prueba una transacción pagada. El campo exacto de la respuesta real que se rechazó no estaba registrado y no se afirma conocerlo. Se detectó que la creación reutilizaba el schema completo de liquidación, exigiendo total_paid_amount, status_detail, last_updated_date y estructura de transacciones que no son necesarios para obtener un enlace.

Se separan contratos: POST valida id/checkout_url, luego GET verifica identidad comercial y asociación a la orden local antes de persistir. El webhook conserva validación completa y exclusividad para otorgar derechos. Se reproducen respuestas iniciales mínimas/metadatos nulos con proveedor aislado. Se rechazan ID, referencia externa, vendedor, moneda e importe ajenos por GET; no se guarda enlace ni se otorgan derechos y se conserva la misma clave idempotente para reintentar. No se añadieron fallbacks a Preferences, aprobaciones manuales ni pagos por retorno del navegador.

El diagnóstico de respuestas inválidas muestra solo campos permitidos, etapa y código; pruebas verifican que no aparezcan cuerpos, URLs, client_token, valores privados ni campos arbitrarios. Local: npm test 50/50, npm run lint y npm run typecheck pasan. No hay cambios de dependencias, SQL, variables del hosting ni cobros. Pendiente confirmar CI, despliegue y reintento real con la cuenta del titular; un stub no certifica que el rechazo externo ya esté resuelto.

CI Linux aprobado para 462a23d: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41288865968. npm ci, npm audit (0 vulnerabilidades), lint, typecheck, 50/50 pruebas, build, CA incluida y 8/8 E2E pasan. Contratos del proveedor probados con stub; no hay confirmación todavía del reintento real. El webhook remoto sin firma ya responde 401 en lugar de 503 de configuración; esto no prueba una notificación auténtica ni un pago. No requiere una nueva migración ni cambiar claves.

## Reproducción y reemplazo de video — 2026-11-01

Se reprodujo una falla del renderer: después de seleccionar un segundo video en el editor, el navegador conservaba `currentSrc` del primero. El test con dos videos originales grabados desde canvas falló con `Expected substring: <segundo archivo>; Received string: /api/media/<primer archivo>`. No se inspeccionó ni se obtuvo el video privado del titular; esta reproducción prueba el defecto del componente, no el codec de ese archivo concreto.

El video ahora recibe `src` directamente y el reproductor reinicia sus estados al cambiar de archivo o contexto privado/público. La portada reserva espacio para los controles nativos y usa capas explícitas; el oscurecimiento no tapa esos controles. El recorte del video respeta el foco horizontal/vertical. Se informa un archivo incompatible o no disponible, con opción de abrirlo por separado, y el estado vuelve a reproducción detenida cuando falla. Sigue requiriendo un gesto; no se agrega autoplay ni se transcodifican archivos.

Prueba E2E nueva con WebM/VP8 generado en el navegador: subida real, avance de tiempo y decodificación de fotogramas, pausa, reemplazo sin recarga, acceso a controles, preview, error de red y recuperación al cambiar de archivo, publicación local y reproducción anónima por slug. Se verifica que el archivo sustituido y las URL sin autorización no se expongan. El fixture de pagos es exclusivamente de tests; no se crean órdenes ni cobros externos. La primera ejecución dirigida del arreglo pasó 1/1; la verificación final se registra con su CI al cerrar el cambio.

Compatibilidad pendiente de comprobar con el archivo original y navegadores físicos iOS/Android; MP4/WebM son contenedores y no garantizan por sí solos un codec reproducible. Referencias oficiales: [video y eventos](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video), [recarga del medio](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/load). Sin cambios de SQL, dependencias, permisos, variables del hosting ni configuración de pagos.

Verificación final del cambio a70606e: `npm run lint`, `npm run typecheck` y `npm test` pasan localmente (50/50). ESLint también pasó sobre los tres archivos TypeScript modificados tras el ajuste final del estado de error. `npm run test:e2e` pasó 9/9 (2,9 min), incluyendo reproducción con Quince Disco, el diseño del caso reportado. La primera prueba dirigida también pasó con la familia ornamental.

CI Linux aprobado: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41316873299. Instalación limpia, auditoría, lint, tipos, 50 pruebas, compilación, verificación del certificado y nueve recorridos E2E pasan. Esto verifica el código y la reproducción con videos de prueba; el MP4 privado del titular y los dispositivos físicos siguen pendientes de reintento. El cambio no requiere SQL ni nuevas variables. El titular ya confirmó anteriormente que abre el checkout de Producción con el precio aprobado; esta corrección no modifica los pagos ni afirma que exista un pago acreditado.

## Guía de videos, límites de subida y favicon — 2026-11-01

La guía se muestra junto a Video de fondo y en Archivos: MP4 H.264/AAC recomendado, WebM alternativo, tamaños vertical/horizontal, 30 FPS, SDR, peso y recomendaciones de duración/recorte. Los videos nuevos se limitan a 10 MB; se conservan 10 MB para imágenes y 15 MB para MP3, con cuota de 250 MB por evento. El navegador rechaza antes de enviar, muestra un mensaje preciso y reinicia el selector para permitir reintentos; el servidor detecta el formato real y rechaza incluso un MP4 sobredimensionado declarado como audio. Los límites del archivo, del parser multipart y del buffer de Next usan la misma política. No se migran ni eliminan archivos existentes.

Favicon original de Pixvo.Tech incorporado sin alterar su PNG de 96 × 96. Se sirve mediante icon.png y favicon.ico; el generador empaqueta el mismo PNG en ICO y registra procedencia/hash. Se verifica tanto el enlace del documento como respuestas PNG/ICO. No hay nuevas dependencias ni credenciales.

El titular reportó que su video original sigue sin visualizarse tras la corrección anterior. La regresión de cambio de archivo tiene prueba reproducible y corrección verificada; la causa del archivo concreto sigue pendiente de diagnóstico. Se solicitó el comportamiento al pulsar Reproducir y la ruta del archivo original para comprobar la codificación. Los videos no se transcodifican; no se afirma que bajar el límite de peso resuelva ese reporte. La verificación final de este cambio se registra con el CI correspondiente.

Verificación local: lint y typecheck pasan, 60/60 pruebas pasan. Favicon PNG/ICO y guía/límites en navegador pasan 2/2; el recorrido de reproducción con WebM/VP8 pasó también con la nueva política. El primer intento de E2E agotó los 120 s de arranque; el log de Next registró Slow filesystem detected (1.520 ms), compilación del proxy a los 59 s y portada a los 81 s. Al repetir con caché preparada inició normalmente. El primer test de aviso tenía un selector ambiguo entre el alert del editor y el anunciador de rutas de Next; se acotó a .inspector y pasó. Evidencia reproducible con los comandos de este apartado; estos dos fallos no se declaran errores de subida de producción. La verificación de la suite completa y build se delega al CI de la rama antes de desplegar.

El titular precisó que al reproducir no avanza el tiempo y no aparece un mensaje. Se añade estado visible Cargando video, aviso tras 20 segundos sin empezar/recuperar reproducción y reintento que recarga el recurso. Se limpia la espera al reproducir, pausar, terminar, fallar o cambiar de archivo; un AbortError al cancelar una reproducción pendiente no tapa el aviso de espera. También funciona al usar los controles nativos. El test adicional deja la petición intencionalmente sin respuesta, verifica el aviso con reloj controlado, restablece la red y comprueba reproducción real tras reintentar; pasa junto al recorrido anterior (2/2 local). Esto corrige la falta de feedback ante una petición detenida, pero no identifica aún la causa del archivo del titular: su ruta sigue pendiente.

La versión de límites/favicon 7e8765a pasó el CI completo: https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41327606980. El código posterior de carga/reintento se verifica en una nueva ejecución antes de desplegar. No se realizaron pagos ni se sustituyó el archivo privado.

## Revisión integral y controles de video — 2026-11-01

El contador se adapta al ancho real de su contenedor, con cuatro columnas y tipografía reducida según la cantidad de dígitos. Se corrigió el recorte reproducido en el canvas móvil con navegador desktop; se verifican las cinco familias. El video usa play/pausa y sonido por íconos accesibles de 44 px, sin controles nativos. Estilo y diseño ofrece dos opciones independientes: Reproducción automática sin sonido y Reproducir video en bucle. Se guardan, se conservan al cambiar template y llegan a la proyección pública. Los documentos previos conservan false en ambas opciones. No se cambia la publicación activa al editar el borrador; hay que republicar para compartir esos cambios. No requiere SQL ni nuevas variables.

Se implementaron rangos de sufijo/abiertos y HEAD de medios, con privacidad y no-store también en errores; se corrigió la barra doble en enlaces/QR cuando APP_URL termina en `/`; el selector de archivos es operable con teclado. WebKit expuso diferencias de ICU entre servidor/navegador en el calendario: las fechas ahora usan partes numéricas y texto español explícito, manteniendo zona y horario de 24 horas. La suite detecta excepciones e hidratación, y el CI ejecuta Chromium, Firefox y WebKit en bases independientes.

También se bloquea la interacción del editor hasta conectar sus acciones, evitando que la primera edición visible en SSR se ignore. Un test retiene los scripts, comprueba el bloqueo y verifica el primer guardado al liberarlos. El acceso inicia un documento autenticado nuevo y la creación elimina un refresh redundante. La repetición de video se reinicia explícitamente al finalizar para evitar el fallo observado del bucle nativo en WebKit. Se conservan por separado los diagnósticos de navegación afectados por el defecto upstream de WebKit, con aserciones HTTP/funcionales completas.

Instalación limpia, auditoría sin vulnerabilidades, lint, tipos y 78 pruebas unitarias/de integración pasan localmente. La compilación inicial pasó; se comprueba nuevamente el conjunto final en CI antes de desplegar. Las regresiones de contador/rangos y video pasaron 4/4 en Chromium antes del agregado de bucle. Las primeras pasadas ampliadas revelaron fallos documentados en [QA-2026-11-01.md](QA-2026-11-01.md); no se declaran aprobadas hasta repetir con las correcciones. Los resultados finales se consultan en Checks del commit de esta revisión.

Producción inicial: 55/55 comprobaciones de humo. Prueba manual con cuenta de QA: creación, edición, deshacer/rehacer y persistencia al recargar de un borrador separado; RSVP ficticio guardado y actualizado sin duplicarse, visible en panel y exportación CSV. Se comprobó avance y segunda reproducción del MP4 existente en esa sesión. No se alteraron invitaciones existentes ni se realizaron cobros, y no se incorporaron datos personales o medios privados al repositorio. Pendiente externo: circuito real de pago y webhook autorizado por el titular, y dispositivos físicos iOS/Android. Detalle y comandos en el informe QA.

Verificación final del código 75c0de6: [CI Linux aprobado en los tres navegadores](https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41334082857). Instalación limpia, auditoría sin vulnerabilidades, lint, tipos, 78 tests, build y certificado pasan; 15 E2E por navegador, 45 en total. Chromium local Windows también pasa 15/15. WebKit Windows mantiene dos fallos de decodificación del fixture, documentados con reproducción y logs en el informe; los mismos casos pasan en CI Linux. La prueba manual también verificó subida a Storage y reproducción completa del WebM propio desde la cuenta de QA. Se mantienen explícitos los límites de dispositivos físicos y pago real. El rollback debe conservar el parser de las nuevas preferencias, como explica el informe.

La limpieza de reproductores en tests pasó dos verificaciones consecutivas completas: [db3553d](https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41335312778) y [046bbd7](https://github.com/s00ar/invitaciones-pixvo-tech/actions/runs/41335405662), con los tres navegadores aprobados en cada una. Tras el despliegue 7ce1c32, el humo volvió a pasar 55/55 y los logs recientes no mostraron errores. En producción se comprobaron opciones guardadas/reabiertas, autoplay silenciado, bucle y ausencia de controles nativos; en la invitación original se verificaron avance y pausa del MP4 y contador completo en canvas móvil, manteniendo su revisión. La actualización posterior solo cambia documentación y limpieza de tests.

## Tamaño de botones configurable — 2026-11-01

Estilo y diseño incorpora Tamaño de botones, de 70% a 125%, con vista inmediata y autosave. Ajusta relleno, texto e íconos de la invitación, incluidos play/pausa y sonido; las herramientas de la plataforma conservan su tamaño. Mantiene una altura mínima de 32 px. Las cinco familias y cinco muestras respetan el control. El documento valida `theme.buttonScale` en servidor, usa 100% para documentos anteriores y conserva la preferencia al cambiar template o muestra. Preview y publicación usan el mismo renderer. El borrador debe republicarse para actualizar la URL activa. No requiere SQL, variables ni nuevas dependencias.

Verificación local: lint y tipos pasan; 80/80 pruebas unitarias/de integración. Pasan los cinco recorridos existentes de contador, medios y video y el nuevo recorrido de tamaño en Chromium, que comprueba reducción real, independencia de las herramientas del editor, persistencia y preview. La primera aserción del test exigía menor ancho incluso en la columna estrecha de Editorial; se corrigió para comprobar menor alto/relleno y ancho no creciente (109,73 px en ambas variantes de ese contenedor). Reproducción: `npm run test:e2e -- --browser=chromium tests/e2e/edge.spec.ts -g "tamaño de botones"`; resultado 1/1. CI completo por navegador queda registrado en Checks del commit. Un rollback debe conservar el parser de `buttonScale` para aceptar documentos ya guardados con ese campo.


## Primera exclusiva floral — 2026-11-02 (desplegada; publicación verificada)

Diseño de sobre marfil/oro y tarjeta transparente, fondo original optimizado y fuente local OFL. Rutas exclusivas con preview protegido por propietario, grupos familiares sin cupo comercial, RSVP existente con nombres en mensaje y alimentación, canciones, calendario, mapa y alias. Los datos reales y el audio permanecen fuera del repositorio público. Aprovisionamiento explícito para cuenta existente; sin publicar ni fabricar pagos. WhatsApp es manual: botón posterior al guardado con mensaje preparado, que el invitado debe enviar. Correo preparado con cola transaccional privada y Resend; estado pendiente visible si falta configuración.

Trabajo aislado desde main 75f5db5 para conservar arreglos de video/botones y no incorporar la edición de Básica sin música del otro chat. Ver docs/EXCLUSIVES.md. Local: 84/84 tests (12 archivos), lint y build con TypeScript pasan. Pruebas nuevas: asignación idempotente a cuenta existente, borrador no público, rechazo de otro propietario, familias de 35/40 personas, conservación de cupos de otros eventos, cola por versión sin duplicar reenvíos idénticos, RLS y estados del proveedor sin envíos reales. Chromium integrado: apertura, música avanzando a 22 s y pausa; formulario a 390 px sin desborde y sin max comercial. No se afirma prueba en dispositivos físicos.

El equipo local ejecutó Node 24.6.0 y npm informó la diferencia frente al Node 24.22.2 fijado; el build y las pruebas citadas pasaron con ese runtime. Verificar además CI con el runtime fijado antes de promover. Primer test falló por cantidad de migraciones esperada y lint detectó un enlace interno HTML; ambos corregidos. Primer generador SQL falló por uv_os_get_passwd/ENOMEM en entorno restringido; repetición autorizada pasó, sin conectar a base remota.

Migraciones 006/007 aplicadas y borrador registrado en la cuenta existente; verificación SQL de propietario, estado draft y ausencia de versión publicada. Audio AAC privado subido y asociado sin recodificación. Hostinger confirmó despliegue completed de 5722daf; CI 41449101802 aprobado. La comprobación anónima detectó error genérico de autenticación en preview, corregido para usar el acceso seguro existente y conservar la ruta de retorno. Hostinger no tiene RESEND_API_KEY/NOTIFICATION_FROM_EMAIL/RSVP_NOTIFICATIONS_ENABLED configurados. OAuth de Supabase se recuperó reiniciando desde una URL de acceso limpia. El titular confirmó visibilidad en la cuenta propietaria. Con autorización explícita posterior se registró un pago recibido fuera del checkout y se publicó el evento mediante una operación auditada, sin generar cobros. Acceso público anónimo y reproducción real de música verificados (tiempo avanzando, readyState 4, sin error). Pendiente: configuración del proveedor de correo; no se afirma entrega de notificaciones.

## Pagos manuales desde administración — 2026-11-02

El administrador puede registrar un pago recibido fuera del checkout o marcar como pagada una orden pendiente/rechazada. La operación exige rol admin vigente en servidor, importe positivo para órdenes nuevas, medio, referencia y confirmación explícita; conserva importe y snapshot en órdenes existentes. Crea un registro identificado como manual, sin llamar al proveedor ni simular una transacción de Mercado Pago. La auditoría conserva actor, medio, referencia, importe y fecha. No admite reaprobar reembolsos/contracargos ni reemplazar otro derecho asignado. Reintentos de la misma solicitud no duplican pago, auditoría o vigencia. No requiere cambios del esquema.

Registrar un pago habilita el plan; la publicación sigue siendo una acción separada. Compartir incorpora «Publicar y compartir» para una invitación con pago registrado y conserva validaciones de propietario, revisión, medios, vigencia y límites. El registro manual no expone endpoints para visitantes o propietarios sin rol admin.

Pruebas locales: 86/86 unitarias/integración, lint y build con TypeScript pasan. Incluyen rechazo de propietario y rol admin revocado/simulado, importe inválido, falta de confirmación, idempotencia, snapshot de orden, bloqueo de reembolsos y publicación autorizada posterior. Chromium: 1/1 recorrido de pago manual, auditoría y publicación desde Compartir aprobado. Se corrigieron dos selectores ambiguos del test y el marcado del aviso antes de completarlo. Datos reales de clientes permanecen fuera del código y de este documento.

## Calendario precargado y apertura de WhatsApp — 2026-11-02

En las exclusivas, «Agendar este día» abre Google Calendar con título, inicio y fin, zona del evento, descripción, vestimenta y salón/dirección; el visitante guarda el evento en su calendario. Se usan instantes UTC y zona explícita para conservar eventos que terminan al día siguiente independientemente de la zona del dispositivo. Los datos se obtienen del documento, sin incorporar datos reales al código.

Confirmar asistencia guarda la respuesta y su recibo antes de navegar directamente al enlace WhatsApp devuelto por el servidor. Se elimina el segundo botón de aviso; la navegación en la misma pestaña evita depender de ventanas emergentes después de la petición asíncrona. El invitado sigue tocando Enviar dentro de WhatsApp: no se afirma envío automático. Ante error del guardado no navega.

Validación: 2 pruebas de calendario (evento nocturno, zona, datos y bloques deshabilitados) y 1 E2E Chromium de calendario/RSVP pasan. El E2E verifica error de guardado sin navegación, guardado real en la base local y apertura posterior de WhatsApp interceptado; no envía mensajes ni respuestas de prueba a clientes reales.

## Invitados: asistencia individual, edición y eliminación — 2026-11-02

La exclusiva permite dejar integrantes vacío al confirmar una sola persona; el campo continúa obligatorio para grupos de más de una. La validación y el guardado mantienen el nombre de quien confirma sin duplicarlo en el mensaje. No se modificaron respuestas reales del cliente.

Respuestas e invitados incorpora edición de nombre/grupo, respuesta, cantidad, alimentación e integrantes/mensaje, y eliminación con confirmación explícita. Las operaciones verifican propietario y pertenencia del grupo en servidor, serializan con el evento para respetar capacidad y rechazan versiones de respuesta desactualizadas. Conservan cupos individuales y grupos sin límite. Los totales y el CSV se calculan sobre los datos actualizados. La eliminación retira respuesta, grupo y avisos asociados y revoca su enlace; queda auditoría sin copiar datos personales. No se puede deshacer desde la aplicación. La edición no genera notificaciones nuevas y descarta avisos pendientes obsoletos; no se permite editar/eliminar durante un envío en curso.

Sin cambios de esquema. Pasan 7/7 pruebas dirigidas de exclusiva, lint y build/tipos. Chromium 1/1 verifica campo vacío para una persona, requisito para grupos, guardado/WhatsApp, edición persistente, cancelación de eliminación y eliminación confirmada persistente. Pruebas de servidor verifican aislamiento por propietario/evento, cupos, versiones, limpieza de cola, eliminación de pendientes y rechazo del recibo eliminado. Se utilizaron únicamente datos ficticios locales.

## Sobre curvo con ramo seco — 2026-11-02
La apertura exclusiva incorpora sobre vertical marfil con solapa curva, nombre y fecha dorados, ramo original de gypsophila y gramíneas con transparencia, cordón fino y sello con inicial dinámica. Mantiene botón accesible, apertura, música por gesto y reduced-motion. Recurso WebP con origen registrado en SOURCE.md. Verificación local: lint, build/tipos y E2E Chromium aprobados; capturas móvil 390 px y escritorio 1440 px, sin desborde horizontal. Sin cambios de datos ni respuestas.

### Acabado del sello — 2026-11-02
Sello con textura original de lacre oro champán, doble aro, ramita y corazón en relieve; inicial dinámica con efecto de estampado. Mantiene el botón de apertura y su nombre accesible. Recurso transparente WebP de 320 px con procedencia registrada.
Validación: lint y E2E Chromium 1/1 aprobados; revisión visual de captura móvil, sin desborde. Cambio limitado a CSS y recurso decorativo.

### Portada simple sin flores — 2026-11-02
Se retiró el ramo del sobre y el fondo floral de la apertura. Se mantienen solapa curva, cordón, sello de lacre e inicial; fondo marfil realizado con CSS. Lint y E2E Chromium 1/1 aprobados, captura móvil inspeccionada. Sin cambios en los datos del evento ni en los formularios.

### Primera apertura móvil — 2026-11-02
El desplazamiento se realiza tras revelar el contenido y resolver las fuentes, midiendo su posición real. Se elimina el temporizador fijo y el scroll-padding global de 90px solo en la exclusiva. Respeta movimiento reducido y mantiene audio dentro del gesto del usuario. Lint, build/tipos y WebKit 2/2 aprobados; regresión móvil390 con tipografía demorada exige contenido alineado a menos de 2px del inicio. Captura local inspeccionada.

### Detalles ornamentales — 2026-11-02
Corona original SVG sobre el nombre en sobre e interior, fecha con mes arriba/día protagonista y líneas laterales, mariposas doradas decorativas en la tarjeta. Por confirmación explícita se repone solo el ramo conectado al sello; fondo exterior conserva marfil simple. Lint, build/tipos y WebKit 2/2 aprobados, incluyendo regresión de primera apertura móvil y capturas inspeccionadas. Sin cambios de datos del evento.

### Frase inicial dorada — 2026-11-02
Frase introductoria en dorado del diseño y Times New Roman/Times italic, similar a referencia serif cursiva; tamaño adaptable20–26px y líneas equilibradas. Solo CSS, sin descarga de fuentes. WebKit2/2 aprobado y captura móvil inspeccionada; conserva apertura inicial y formularios.

### Tipografía unificada Bodoni Moda Italic — 2026-11-02
Toda la exclusiva usa Bodoni Moda Italic, alojada localmente con su licencia SIL OFL. Se unifican nombres, textos, sellos, botones y formularios; tamaños de nombre/navegación ajustados y campos de16px para legibilidad móvil. Fuente original de Google Fonts, 176300 bytes, sin dependencia externa al navegar.
Validación: lint aprobado; captura móvil con fuente nueva inspeccionada y regresión de primera apertura WebKit aprobada. E2E completo pendiente: espera de guardado RSVP excedió15s en entorno local lento; no se modificó lógica de guardado. Se amplió solo temporalmente el arranque local y se restauró la configuración.

### Nombre en mayúsculas — 2026-11-03
Todas las apariciones del nombre con azul-name se muestran en mayúsculas, manteniendo Bodoni Moda Italic. Cambio exclusivamente de presentación CSS.

### Simplificación de contenido — 2026-11-03
Se retiran introducción sobre el sobre, panel ornamental de ubicación, frases secundarias marcadas y adorno del pie. Dress code Elegante y los colores en negrita; ubicación centrada. La música se gestiona en almacenamiento privado y versiones de datos, fuera del repositorio público. Validación: lint y build con TypeScript aprobados.

### Fondo interior liso — 2026-11-03
Se elimina stationery.webp de todas las reglas CSS de la exclusiva, incluida la portada interior. Fondo marfil con var(--paper). Verificación de ausencia de referencias y diff check; no cambia lógica ni datos.

## Neón Costero · 2026-11-22

Dos presets editables para XV y 18 con ilustraciones originales, incorporados en portada, catálogo y precios. Interactiva y Premium son los planes compatibles. La validación de servidor aplica también al uso de estas portadas como fondo de otros presets.

En producción, el catálogo y la primera creación desde estas vistas previas registran las dos filas faltantes con el rol de servicio. La inserción conserva los estados de disponibilidad existentes y los ajustes de otros templates y planes. El seed y el bootstrap también incluyen ambos presets.

## Orden del catálogo — 2026-11-22

Las plantillas Neón Costero aparecen primero en /templates cuando coinciden con los filtros y están activas. Se conserva el orden relativo del resto del catálogo. El recorrido E2E del catálogo comprueba las primeras dos tarjetas.

## Exclusiva Isa — 2026-12-18

La invitación y el Save the Date tienen rutas separadas, composición adaptable, animaciones, fotos privadas, control de música independiente y RSVP en la plataforma. Los dos MP3 se cargan por el servicio de medios y se reproducen solo tras una acción del visitante. El Save the Date usa una sola foto. `saveAudioId` forma parte del documento, de la proyección pública y de la validación de medios. La migración amplía los diseños exclusivos admitidos a `isa`.

La vista previa local fue revisada en móvil y escritorio en el entorno de trabajo original. En la rama de publicación se verificaron typecheck, lint, build y las pruebas de bootstrap; el resto de las pruebas se vuelven a ejecutar antes de integrar. La versión alojada requiere aplicar la migración, configurar la cuenta propietaria, cargar los medios privados y publicar mediante un derecho de pago verificado. No se asignó un pago ni se inventó un contacto.

La primera ejecución de CI de esta rama encontró avisos nuevos de seguridad en dependencias anteriores al cambio. Se actualizó el lockfile con versiones corregidas de minimatch, cross-spawn, semver y Vite; se alineó playwright-core para evitar tipos duplicados y se mantuvo el adaptador de consumidores de minimatch. Una instalación limpia informó cero vulnerabilidades; lint, typecheck, 90 pruebas y build volvieron a pasar localmente. La CI remota se repite con este lockfile.

Se sumaron dos bucles de video proporcionados y autorizados por el cliente: bola plateada en portada y luces de bolas disco en la sección de fecha. Los MP4 preparados pesan menos de 1 MB cada uno, están fuera de Git y se cargan al Storage privado junto con el resto de medios. El documento y la proyección pública conservan ambos identificadores; validación y duplicación los tratan como video. El movimiento se desactiva con la preferencia del dispositivo. La CI se repite tras este cambio.

La CI previa completó build, tipos, lint y pruebas unitarias, pero un E2E heredado exigía `Content-Length` en HEAD. Next.js 16 omite ese encabezado al entregar la respuesta aunque la ruta lo declare; HTTP permite omitirlo. La prueba ahora valida el valor cuando está presente, conserva la verificación de cuerpo vacío, tipo y aislamiento. El caso se ejecutó en Chromium local y pasó.

La rama `codex/isa-publish` pasó la CI completa en Chromium, Firefox y WebKit (run 50372147003): instalación limpia, auditoría sin vulnerabilidades, lint, tipos, 91 pruebas, build y 19 E2E por navegador. Se acotó un falso positivo de WebKit cuando se cancela una petición del dashboard durante navegación; las demás excepciones siguen comprobándose. El commit `a8e4691` se envió a `main` por fast-forward para el auto-despliegue autorizado. Esto publica código, no crea ni publica el evento: la migración alojada, la carga de medios privados, la cuenta propietaria y la orden de pago deben verificarse en producción. El cliente confirmó cobro externo y plan Personalizado, pero no proporcionó importe; no se registró monto ni derecho ficticio. La ruta pública de Isa permanecía 404 antes de ejecutar la provisión. No se afirma despliegue completado sin verificar el proveedor.

A pedido posterior, el bucle de luces de bolas disco se usa también como superposición tenue sobre la fotografía de portada, detrás del texto y sin sonido. Se conserva la bola individual, la fotografía original y la preferencia de movimiento reducido. La vista local móvil mostró ambos videos cargados y reproduciéndose, sin ocultar el rostro. Lint y tipos aprobados; la URL pública sigue requiriendo la provisión del evento y no se realizaron confirmaciones ficticias.

CI del overlay (run 50374588101): Chromium y Firefox aprobaron la suite completa. WebKit falló dos veces en `video.spec.ts` por timeout al cerrar el contexto del navegador con media en reproducción; no falló una aserción de Isa. Es el caso intermitente ya registrado en noviembre y pasó en el run anterior 50372147003. No se afirma suite global verde para el commit del overlay. La comprobación de la portada local confirmó `readyState=4`, reproducción activa y silencio de ambos bucles en Chromium.

El punto decorativo tras ISA se veía como un cuadrado por el tamaño y la fuente de la portada. Se retiró y se comprobó visualmente en la vista previa móvil que el título muestra solo ISA, centrado y sin el cuadrado. Lint y tipos aprobados; no cambia contenido del evento ni RSVP.

## Vistas previas administrativas

El panel `/admin` lista todas las invitaciones y distingue el catálogo de templates de los eventos reales. Cada invitación tiene una vista previa del borrador, reservada al rol admin verificado en servidor. Las exclusivas usan su renderer original y, para Isa, se incluye el acceso al Save the Date. El enlace publicado solo aparece si existe una versión publicada vigente. La lectura administrativa de medios se limita a archivos referenciados por el borrador; los usuarios comunes conservan el aislamiento. La vista previa se abre sin slug público y no habilita RSVP ni publicación. La publicación continúa requiriendo un derecho asociado a una orden aprobada.

Pruebas locales: 91 pruebas unitarias, dos E2E administrativos (registro de pago, vista previa privada, medios y rechazo de publicación sin pago), lint y tipos aprobados.

## Provisión de Isa en producción

La cuenta Auth de Mariana ya existía aunque el correo no estuviera confirmado; esa confirmación no impide crear la invitación a su nombre. Se aplicó la migración del diseño `isa` en Supabase y se creó el borrador `isa-xv` con su evento exclusivo. Se cargaron y registraron en Storage privado las cinco fotos optimizadas, los dos MP3 y los dos bucles MP4. El borrador referencia los nueve medios y quedó en revisión 4. La vista previa alojada exige iniciar sesión como propietaria o admin.

La invitación aún no está publicada ni recibe RSVP público. El flujo de publicación requiere una orden aprobada con importe positivo; el cliente confirmó un cobro externo y el plan Personalizado, pero no aportó el importe. No se creó una orden ni se asignó un pago ficticio. Debe resolverse el registro auditable del cobro antes de publicar y probar la confirmación web en producción.

## Apertura adicional de Isa

Se agregó una pantalla inicial a la invitación definitiva, antes de la portada fotográfica. Usa el bucle de bolas disco ya almacenado, sin sonido, con el nombre Isa y un acceso directo a la portada. El Save the Date conserva su estructura separada. No se incorporaron las mariposas de la referencia, de acuerdo con la estética confirmada. El video se omite si el dispositivo prefiere reducir el movimiento.

Verificación local: lint, typecheck y build aprobados. En la vista previa se revisaron las composiciones de escritorio y 390 px, se comprobó el enlace de apertura y se verificó que el Save the Date no muestra la pantalla nueva. El ajuste de posición del encabezado en modo vista previa evita que se superponga con su aviso.

## Acceso de Mariana, panel y mantenimiento — 2026-12-20

La cuenta de Mariana quedó activada como propietaria de la exclusiva Isa. El panel de administración permite activar cuentas y restablecer claves temporales tras una confirmación explícita; la clave solo se muestra durante la operación y no se conserva en el repositorio. La invitación y el Save the Date tienen vistas previas separadas. El dashboard del propietario ahora muestra ambos enlaces en la tarjeta de Isa. La prueba E2E inicia sesión con la cuenta recién activada y comprueba los dos destinos.

Se actualizaron Next.js y eslint-config-next a 16.5.3 para resolver los avisos de seguridad de la versión anterior. La auditoría local de dependencias informa cero vulnerabilidades. Se sustituyeron las contraseñas constantes de cuentas ficticias en los E2E por valores aleatorios generados para cada ejecución. El aviso de GitGuardian apuntaba a una de esas constantes en un commit anterior; no era una credencial de producción. El historial conserva aquel commit, sin reescritura.

Se corrigió el estado de guardado del editor para que una respuesta de una revisión anterior no anuncie que los cambios más recientes ya están guardados. Las pruebas E2E esperan la respuesta del guardado antes de navegar. Verificaciones locales: build, typecheck, lint, 95 pruebas unitarias y prueba E2E de acceso en Chromium aprobados. La suite completa de navegadores se vuelve a ejecutar en CI tras integrar estos cambios.

El commit 44a5740 fue desplegado por Hostinger y su escaneo Node.js del 2026-12-20 18:50 informó cero vulnerabilidades. En CI Chromium y Firefox aprobaron; WebKit falló en el test de video al reanudarse un bucle justo después de pulsar pausa. Se añadió una intención explícita de reproducción al control para que una transición asíncrona de fin de bucle no deshaga la pausa. Lint, tipos y el recorrido de video en Chromium aprobaron localmente. La corrección requiere repetir CI en Linux.

Resultado final de la corrección: commit 9df78f1 desplegado como actual por Hostinger; nuevo escaneo Node.js del 2026-12-20 18:56 sin vulnerabilidades. La CI de ese commit pasó en Chromium, Firefox y WebKit (run 50659662244), con instalación limpia, audit, lint, tipos, 95 pruebas unitarias, build y 21 E2E por navegador.
