# Supabase: esquema C01 y autenticación C02

C01 prepara persistencia remota futura. C02 conecta exclusivamente Supabase Auth; `src/services/database.ts` y Dexie siguen siendo la única persistencia de mazos y la caché no cambia. Iniciar o cerrar sesión no vincula, migra ni elimina la colección local. La persistencia de mazos en Supabase no está disponible todavía.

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
3. Ejecuta `npm run build` y después `$env:PLAYWRIGHT_PRODUCTION='1'; npm run test:e2e` en PowerShell. El E2E crea un usuario sintético único, obtiene confirmación y recuperación desde Mailpit, y comprueba credenciales erróneas, persistencia tras recarga, cierre, página protegida y que la biblioteca local continúa accesible.
4. Revisa manualmente el correo local en `http://127.0.0.1:54324` si necesitas inspeccionar un flujo.
5. Ejecuta `supabase db reset` y `supabase test db` para confirmar que Auth no ha alterado la migración ni las 26 pruebas RLS de C01.
6. Termina con `supabase stop` si ya no necesitas la pila local.

El test Auth se omite con un motivo explícito si la aplicación se construye sin configuración Supabase; esto representa el modo local soportado, no una validación de Auth. La revisión completa de C02 debe ejecutarlo con la pila configurada.

## Correspondencia con los modelos

`decks` conserva `Deck.id`, `name`, `legend`, `notes`, `sourceText`, `createdAt` y `updatedAt`. `deck_entries` conserva cada `DeckEntry.id`, `section`, `quantity`, `name`, `cardId` y `original`; `position` reconstruye exactamente el orden del array `entries`. Los nombres SQL usan `snake_case` y el límite futuro debe mapearlos a los nombres TypeScript `camelCase`.

Los IDs de mazo y entrada son `text`, no UUID, porque el backup v1 acepta identificadores heredados arbitrarios. `owner_id` sí es UUID y referencia `auth.users`. La clave del mazo es `(owner_id, id)`: dos usuarios pueden importar el mismo backup sin colisionar. La FK compuesta de las entradas impide asociar una entrada y su mazo a propietarios distintos.

Las secciones permitidas reflejan `SECTIONS`; las cantidades mantienen el intervalo 1–999 del editor y del validador de backups. Se conservan notas, texto fuente, líneas originales, IDs opcionales del catálogo y fechas. No se añaden tablas de catálogo, perfiles o caché.

## Seguridad y operaciones

RLS está habilitado desde la primera migración. `anon` y `public` no reciben permisos; `authenticated` solo recibe CRUD y cada política compara `owner_id` con `auth.uid()`. Las políticas de actualización aplican `USING` y `WITH CHECK`, por lo que un usuario no puede adoptar un mazo ajeno ni cambiar el propietario del suyo. La FK a `auth.users` elimina los mazos al eliminar definitivamente al usuario. La clave de servicio de Supabase omite RLS por diseño y nunca debe estar en el navegador.

Para un guardado completo, la integración futura debe invocar `public.save_deck` una vez con los campos del mazo y el array JSON `entries`. La función deriva el propietario de la sesión (no acepta `owner_id`), hace upsert del mazo y reemplaza sus entradas dentro de la misma transacción PostgreSQL. Cualquier error revierte todos esos cambios. Las eliminaciones simples pueden borrar `decks`; `ON DELETE CASCADE` elimina sus entradas. C02 o una fase posterior decidirá el cliente y la sincronización; C01 no sustituye Dexie.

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
6. C02 permite configurar URL y clave publicable para Auth. No copies claves secretas y no conectes todavía el CRUD de mazos: esa integración pertenece a C03 o tareas posteriores.

Si Docker o el CLI no están disponibles, los pasos 2–4 de la validación local quedan pendientes; la inspección estática y los controles npm no equivalen a haber ejecutado la migración.
