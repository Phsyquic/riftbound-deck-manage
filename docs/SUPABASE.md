# Supabase: esquema C01, autenticación C02, mazos remotos C03, seguridad C04 y transferencia C05

C01 creó el esquema y la RPC transaccional; C02 conectó Supabase Auth; C03 integra los mazos remotos; C04 verifica y refuerza su seguridad; C05 permite una transferencia local voluntaria y explícita. Dexie continúa almacenando mazos cuando no hay sesión y siempre conserva el catálogo, imágenes y los mazos locales originales. Iniciar o cerrar sesión no vincula, sube, elimina ni sobrescribe la colección local.

## Autenticación C02

La integración usa `@supabase/supabase-js` y `@supabase/ssr` con PKCE y sesiones en cookies. `src/lib/supabase/browser.ts` crea el cliente para componentes cliente y `src/lib/supabase/server.ts` crea uno nuevo por petición para Server Components, Server Actions y Route Handlers. `proxy.ts` ejecuta `getClaims()` en cada petición aplicable, renueva tokens, propaga cookies y aplica `private, no-store`; no se usa `getSession()` para autorizar. `src/lib/auth.ts` vuelve a verificar los claims en servidor antes de entregar una identidad o una página protegida.

Las rutas incorporadas son:

- `/cuenta`: registro, inicio de sesión y estado autenticado.
- `/auth/confirm`: intercambio de código PKCE o `token_hash`, con destinos internos validados.
- `/cuenta/recuperar` y `/cuenta/restablecer`: recuperación y actualización de contraseña.
- `/cuenta/seguridad`: página mínima realmente protegida; no lee ni escribe mazos.
- `/api/auth/status`: estado verificado en servidor para el indicador de la interfaz, siempre sin caché privada compartida.

El cierre de sesión elimina la sesión de Auth pero no abre ni modifica IndexedDB. Los errores visibles son deliberadamente genéricos: no exponen tokens, contraseñas ni permiten distinguir de forma fiable si una cuenta existe. No se registran credenciales. No se usa `service_role`; las operaciones ordinarias usan exclusivamente la clave pública y conservan las políticas RLS de C01.

### Variables de entorno

La aplicación completa continúa funcionando sin variables de Supabase y muestra “Modo local”. Para validar Auth contra la pila local, copia `.env.example` a `.env.local` y sustituye únicamente `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` por `PUBLISHABLE_KEY` de `supabase status`:

```text
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<clave publicable local>
NEXT_PUBLIC_APP_URL=http://localhost:5173
```

Todo valor `NEXT_PUBLIC_*` termina en el bundle del navegador. Nunca se debe colocar ahí `SECRET_KEY`, `SERVICE_ROLE_KEY`, `JWT_SECRET`, contraseñas o tokens. `.env.local` está excluido de Git.

`supabase/config.jsonc` habilita confirmación de correo, contraseñas de al menos ocho caracteres, rotación de refresh tokens, Mailpit y únicamente redirecciones locales exactas. Las plantillas versionadas de confirmación y recuperación apuntan a `/auth/confirm`. Tras cambiar esa configuración hay que reiniciar `supabase stop` / `supabase start`.

### Validación local de Auth

1. Inicia Docker y ejecuta `supabase start`.
2. Configura `.env.local` solo con la URL y clave publicable locales.
3. Ejecuta `npm run build` y después `$env:PLAYWRIGHT_PRODUCTION='1'; npm run test:e2e` en PowerShell. El E2E crea un usuario sintético único, obtiene confirmación y recuperación desde Mailpit, y comprueba credenciales erróneas, persistencia tras recarga, cierre, página protegida y selección de la colección remota al iniciar sesión.
4. Revisa manualmente el correo local en `http://127.0.0.1:54324` si necesitas inspeccionar un flujo.
5. Ejecuta `supabase db reset` y `supabase test db` para confirmar que Auth no ha alterado la migración ni las 26 pruebas RLS de C01.
6. Termina con `supabase stop` si ya no necesitas la pila local.

El test Auth se omite con un motivo explícito si la aplicación se construye sin configuración Supabase; esto representa el modo local soportado, no una validación de Auth. La revisión completa de C02 debe ejecutarlo con la pila configurada.

## Repositorios y modos C03

`src/services/deck-repository.ts` define un contrato común para listar, consultar, guardar, eliminar, duplicar, importar, exportar, buscar y ordenar mazos. `localDeckRepository` lo implementa sobre la tabla Dexie existente y `createRemoteDeckRepository` lo implementa sobre `/api/decks`. La validación estructural de `deck-validation.ts` es compartida por ambos repositorios y por el servidor; no comprueba legalidad competitiva de Riftbound.

La aplicación elige una sola colección:

- sin sesión usa exclusivamente los mazos de IndexedDB;
- con una identidad verificada usa exclusivamente sus mazos remotos privados;
- catálogo, metadatos e imágenes continúan en IndexedDB en ambos modos;
- las colecciones no se mezclan ni se transfieren automáticamente;
- cerrar sesión vuelve a mostrar la colección local sin modificarla;
- los borradores de sesión remotos se separan por `userId`, y la colección en memoria se invalida antes de cargar otra identidad.

La interfaz indica “Modo local” o “Modo remoto”, y las copias JSON operan únicamente sobre la colección activa. Importar un archivo en modo remoto es una acción explícita; no constituye sincronización ni migración automática.

## API privada de mazos

Los Route Handlers `GET/POST /api/decks` y `GET/DELETE /api/decks/[id]` vuelven a verificar los claims en servidor y usan el cliente Supabase de la sesión con la clave publicable. No aceptan ni construyen un `owner_id`: RLS y `auth.uid()` delimitan todas las filas. Las respuestas privadas incluyen `Cache-Control: private, no-store`.

Los guardados invocan una sola vez `public.save_deck`; la cabecera y todas las entradas se confirman o revierten juntas. Crear, editar, duplicar e importar usan IDs generados en cliente para que el upsert sea idempotente. El repositorio comparte una promesa para pulsaciones concurrentes de la misma operación y nunca comunica éxito tras una respuesta fallida. Las eliminaciones usan la tabla `decks`; la cascada aprobada en C01 elimina sus entradas.

La importación de una colección completa usa `POST /api/decks/import` y la RPC `public.import_decks(jsonb)` añadida por la migración C03. Esta pieza SQL mínima es necesaria porque varias llamadas HTTP a `save_deck` no pueden compartir una transacción: una caída o un error intermedio dejaría mazos anteriores confirmados. `import_decks` valida la identidad con `auth.uid()`, no acepta `owner_id`, compone la RPC `save_deck` para cada mazo y ejecuta todo el lote en una sola transacción PostgreSQL. Solo `authenticated` puede ejecutarla; no usa `service_role`. Cualquier error revierte también los mazos procesados antes del fallo.

Las respuestas distinguen sesión caducada, permiso denegado, entrada inválida, fallo de red y fallo remoto sin exponer detalles de Postgres. La validación conserva IDs, secciones, cantidades, orden, referencias opcionales de cartas, fechas, notas, texto original y texto fuente multilínea.

El estado de autenticación tiene tres resultados efectivos: verificado local, verificado remoto o indeterminado/error. Un fallo de `/api/auth/status` nunca se interpreta como ausencia de sesión: la colección queda bloqueada, se descartan datos privados remotos en memoria y se ofrece un reintento. La tabla local de mazos solo se consulta después de recibir explícitamente un estado válido no autenticado; así un fallo transitorio no puede mostrar ni operar accidentalmente la colección Dexie de ese navegador.

### Validación local de C03

Con la pila local iniciada y `.env.local` configurado solo con valores públicos:

1. Ejecuta `npx supabase db reset` y `npx supabase test db`; deben superar las 35 pruebas pgTAP de esquema, RLS, atomicidad y rollback, incluidas las 9 de importación batch C03.
2. Ejecuta `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`.
3. Ejecuta `$env:PLAYWRIGHT_PRODUCTION='1'; npm run test:e2e`. El escenario C03 crea usuarios sintéticos únicos, guarda y recupera mazos remotos, comprueba exportación sin pérdida, fallo de red sin falso éxito, aislamiento entre cuentas, segundo contexto de navegador y rechazo del API sin sesión.
4. Repite los E2E sin variables públicas para comprobar el modo Dexie heredado. Los escenarios que requieren Supabase se omiten explícitamente y el resto debe continuar verde.

Los tests no usan proyectos remotos, datos personales ni perfiles persistentes del navegador.

## Correspondencia con los modelos

`decks` conserva `Deck.id`, `name`, `legend`, `notes`, `sourceText`, `createdAt` y `updatedAt`. `deck_entries` conserva cada `DeckEntry.id`, `section`, `quantity`, `name`, `cardId` y `original`; `position` reconstruye exactamente el orden del array `entries`. Los nombres SQL usan `snake_case` y el límite futuro debe mapearlos a los nombres TypeScript `camelCase`.

Los IDs de mazo y entrada son `text`, no UUID, porque el backup v1 acepta identificadores heredados arbitrarios. `owner_id` sí es UUID y referencia `auth.users`. La clave del mazo es `(owner_id, id)`: dos usuarios pueden importar el mismo backup sin colisionar. La FK compuesta de las entradas impide asociar una entrada y su mazo a propietarios distintos.

Las secciones permitidas reflejan `SECTIONS`; las cantidades mantienen el intervalo 1–999 del editor y del validador de backups. Se conservan notas, texto fuente, líneas originales, IDs opcionales del catálogo y fechas. No se añaden tablas de catálogo, perfiles o caché.

## Seguridad y operaciones

RLS está habilitado desde la primera migración. `anon` y `public` no reciben permisos; `authenticated` solo recibe CRUD y cada política compara `owner_id` con `auth.uid()`. Las políticas de actualización aplican `USING` y `WITH CHECK`, por lo que un usuario no puede adoptar un mazo ajeno ni cambiar el propietario del suyo. La FK a `auth.users` elimina los mazos al eliminar definitivamente al usuario. La clave de servicio de Supabase omite RLS por diseño y nunca debe estar en el navegador.

Para un guardado completo, C03 invoca `public.save_deck` una vez con los campos del mazo y el array JSON `entries`. La función deriva el propietario de la sesión (no acepta `owner_id`), hace upsert del mazo y reemplaza sus entradas dentro de la misma transacción PostgreSQL. Cualquier error revierte todos esos cambios. Las eliminaciones borran `decks`; `ON DELETE CASCADE` elimina sus entradas. C03 no sustituye Dexie ni implementa sincronización bidireccional.

### Refuerzo C04

Las escrituras `POST /api/decks`, `POST /api/decks/import` y `DELETE /api/decks/[id]` exigen una sesión verificada y origen coincidente. Los POST aceptan exclusivamente JSON y todos los cuerpos se leen con un máximo de 25 MiB antes de analizarlos. La validación compartida limita una importación a 1.000 mazos, cada mazo a 500 entradas y aplica cotas UTF-8 a IDs y textos. La migración `20261125000300_c04_security_limits.sql` replica las cotas persistentes esenciales mediante restricciones y validaciones RPC, por lo que el acceso directo autenticado tampoco las elude.

El repositorio remoto queda ligado al `userId` verificado que lo creó. Al cambiar de cuenta se abortan las peticiones pendientes, se descarta el estado anterior y el servidor rechaza identidades distintas. Las cookies SSR usan `HttpOnly`, `SameSite=Lax`, `Path=/` y `Secure` en HTTPS; la renovación, PKCE y recuperación continúan operativas. Las API privadas responden `private, no-store`, `Pragma: no-cache`, `Expires: 0` y `Vary: Cookie`. La página protegida también es `private, no-store`; Next administra sus valores `Vary` de RSC.

`save_deck` e `import_decks` siguen siendo `SECURITY INVOKER`, fijan `search_path = ''`, obtienen la propiedad de `auth.uid()` y solo conceden ejecución a `authenticated`. RLS protege SELECT/INSERT/UPDATE/DELETE en ambas tablas; `anon` no recibe acceso y ninguna operación ordinaria usa `service_role`.

### Validación local de C04

1. Ejecuta `npx supabase db reset` y `npx supabase test db`; C04 espera 44 pruebas pgTAP, incluida la matriz A/B/anónimo, privilegios, `search_path`, límites y rollback.
2. Ejecuta `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`; el cierre aprobado obtuvo 86/86 unitarios.
3. Con Supabase y Mailpit locales configurados, ejecuta `$env:PLAYWRIGHT_PRODUCTION='1'; npm run test:e2e`; el cierre obtuvo 17/17 y cubre origen ajeno, payloads, sesiones, cambio A→B, caché y aislamiento.
4. Comprueba que `.env.local` continúa ignorado y que el bundle público y el historial no contienen claves secretas ni `service_role`. No imprimas valores de credenciales durante esta revisión.

## Transferencia local voluntaria C05

La pantalla `/datos` muestra el panel de transferencia únicamente cuando existe una identidad remota verificada. La persona debe cargar la vista previa, seleccionar los mazos importables y confirmar explícitamente el lote. Los mazos nuevos aparecen seleccionados por defecto; una colisión de ID o un posible duplicado de contenido se deshabilita y explica. La autenticación por sí sola nunca inicia una transferencia.

La vista previa lee Dexie directamente sin incorporarlo a la colección remota activa. La escritura reutiliza la validación compartida, `DeckRepository.importDecks` y `POST /api/decks/import`; no existe sincronización posterior. Éxito, lote vacío, cancelación y error producen estados explícitos, y un fallo permite reintentar. Cambiar de cuenta aborta las peticiones de la identidad anterior e invalida la vista previa, confirmación y resumen anteriores.

La migración `20261125000400_c05_non_overwriting_import.sql` sustituye de forma mínima `public.import_decks(jsonb)` para prevalidar todo el lote y rechazar IDs ya existentes para el usuario o repetidos dentro de la petición. Conserva `SECURITY INVOKER`, `search_path = ''`, propiedad mediante `auth.uid()`, RLS y ejecución exclusiva de `authenticated`. La comprobación y la escritura ocurren en una transacción: una carrera, entrada inválida o fallo revierte el lote completo y nunca sobrescribe un mazo remoto.

### Validación local de C05

1. Ejecuta `npx supabase db reset` y `npx supabase test db`; deben superar 49 pruebas pgTAP, incluidas colisiones, IDs repetidos y rollback C05.
2. Ejecuta `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`; el cierre aprobado obtuvo 90/90 unitarios.
3. Con Supabase y Mailpit locales configurados, ejecuta `$env:PLAYWRIGHT_PRODUCTION='1'; npm run test:e2e`; el cierre obtuvo 18/18 y cubre transferencia selectiva, cancelación, repetición, red/reintento, conservación local, recarga y segundo contexto.
4. Repite build y E2E sin variables Supabase; deben pasar los 13 escenarios locales y omitir explícitamente los 5 que necesitan Supabase.

Las pruebas usan exclusivamente usuarios, mazos y perfiles sintéticos. PostgreSQL puede normalizar dos representaciones textuales equivalentes de `timestamptz`; el instante de `createdAt` y `updatedAt` se conserva. C05 no usa proyectos remotos ni datos personales.

## Aplicación local reproducible

Requisitos: Docker en ejecución y Supabase CLI. No se deben usar una base remota ni datos personales para esta validación.

1. Desde la raíz, ejecuta `supabase init` solo si todavía no existe `supabase/config.jsonc` (el CLI conserva `migrations/`, `tests/` y `seed.sql`). Supabase CLI 3.4.0 genera `config.jsonc`; `supabase init --force` elimina configuraciones antiguas `config.toml`/`config.json`, por lo que `config.jsonc` es la configuración versionada y reproducible de este proyecto.
2. Ejecuta `supabase start`.
3. Ejecuta `supabase db reset`. Recrea la base local, aplica por orden `supabase/migrations/*.sql` y después carga `supabase/seed.sql`.
4. Ejecuta `supabase test db`. La prueba pgTAP verifica estructura, restricciones, atomicidad, cascada, permisos anónimos, RLS entre dos usuarios y protección de `owner_id`.
5. Al terminar, ejecuta `supabase stop`. `supabase db reset` es destructivo únicamente para la base local administrada por ese proyecto.

También deben ejecutarse `npm run lint`, `npm run typecheck`, `npm test` y `npm run build` para confirmar que los archivos añadidos no alteran la aplicación.

## Datos sintéticos

`supabase/seed.sql` crea dos usuarios reservados `@example.invalid`, un mazo y dos entradas sin información personal. Incluye un ID heredado no UUID, una carta resuelta, una pendiente, texto multilínea y todas las clases de metadatos que deben conservarse. Las pruebas distinguen explícitamente un salto de línea real de la secuencia literal `\n` para evitar pérdidas durante la serialización JSON. Es solo para desarrollo local; no se debe ejecutar sobre producción.

## Aplicación posterior a un proyecto Supabase

Solo después de validar localmente y recibir autorización para usar un proyecto remoto:

1. Crea un proyecto Supabase gratuito y conserva la contraseña de base de datos fuera de Git.
2. En la raíz, autentica el CLI con `supabase login` y enlaza el proyecto con `supabase link --project-ref <PROJECT_REF>`.
3. Revisa el destino con `supabase migration list`.
4. Aplica únicamente las migraciones versionadas con `supabase db push`; no ejecutes `seed.sql` en remoto.
5. En el Dashboard, comprueba en **Database > Tables** que `decks` y `deck_entries` muestran RLS habilitado y revisa sus políticas. No edites el esquema manualmente.
6. Configura únicamente la URL y clave publicable para Auth y CRUD de C03. No copies claves secretas. La creación o conexión de un proyecto remoto requiere autorización posterior; C03 se valida exclusivamente contra Supabase local.

Si Docker o el CLI no están disponibles, los pasos 2–4 de la validación local quedan pendientes; la inspección estática y los controles npm no equivalen a haber ejecutado la migración.

## Automatización local de D01

`.github/workflows/ci.yml` inicia una pila Supabase efímera en Linux, aplica las cuatro migraciones y `seed.sql`, ejecuta 49 pruebas pgTAP y construye la aplicación con la URL y clave publicable de esa pila antes de los 18 E2E autenticados. Después elimina `.next`, reconstruye sin variables Supabase y ejecuta los 13 E2E locales con 5 omisiones justificadas. Ambos recorridos usan `next start` y Chromium instalado explícitamente por Playwright.

Supabase CLI 3.4.0 puede imprimir claves locales completas al iniciar o consultar la pila. Por ello el workflow captura stdout y stderr de `start`, `status` y `stop` en temporales eliminados siempre; solo extrae la clave publicable, la enmascara antes de incorporarla al entorno y nunca muestra el contenido capturado. `db reset` y `test db` conservan su salida de migraciones y resultados. La automatización no usa `service_role`, proyectos remotos, datos reales ni secretos de GitHub.

La equivalencia local y el YAML Linux quedaron validados en D01. No existe todavía una ejecución remota de GitHub Actions porque el repositorio no se publicó; esa comprobación corresponde a D03.
