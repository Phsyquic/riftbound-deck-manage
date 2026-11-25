# Supabase: esquema C01

C01 prepara persistencia remota futura sin conectarla todavía a la aplicación. `src/services/database.ts` y Dexie siguen siendo la persistencia local y la caché no cambia.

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
6. No copies todavía URL o claves al cliente: la configuración, Auth UI y CRUD pertenecen a C02–C05 y requieren autorización independiente.

Si Docker o el CLI no están disponibles, los pasos 2–4 de la validación local quedan pendientes; la inspección estática y los controles npm no equivalen a haber ejecutado la migración.
