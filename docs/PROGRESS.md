# Progreso

## Alcance vigente

Fases A y B completadas y aprobadas. La autorización vigente cubre exclusivamente C01: diseño e implementación del esquema de Supabase. C01 está implementada, pero la revisión independiente permanece bloqueada hasta ejecutar migraciones y pruebas SQL en un entorno Supabase local desechable. C02–C05 y fases posteriores no están autorizadas; sin autenticación de interfaz, sustitución de IndexedDB, migración de datos personales ni publicación.

| Tarea | Estado | Evidencia / siguiente paso |
| --- | --- | --- |
| A01 | Completada | Testing PASS; instalación aislada correcta; commit base `a028894`. |
| A02 | Completada y aprobada | Carga y ejecución nativa de `develop` y `testing` verificadas; marcadores efectivos confirmados y Testing PASS. Evidencia en `agent-runs/A02.md`. |
| A03 | Completada y aprobada | Testing PASS tras dos ciclos; lint, typecheck, 71 tests y build verdes. Implementación `0d4eb58`; evidencia en `agent-runs/A03.md`. |
| B01 | Completada y aprobada | Testing independiente PASS: instalación limpia, lint, typecheck, 71 tests, build y 8 E2E de producción. Implementación `adf6ef4`; evidencia en `agent-runs/B01.md`. |
| B02 | Completada y aprobada | Testing independiente PASS tras dos ciclos: lint, typecheck, 71 tests, build y 13 E2E de producción. Implementación `6a9ad63`; evidencia en `agent-runs/B02.md`. |
| B03 | Completada y aprobada | Testing independiente PASS: lint, typecheck, 71 tests, build y 13 E2E de producción; OCR directo desde `/importar` y recursos locales verificados. Implementación `5158464`; evidencia en `agent-runs/B03.md`. |
| C01 | Implementada; validación SQL bloqueada | Esquema, RLS, RPC transaccional, seed y 25 pruebas pgTAP en `27dcd97`. Testing: BLOCKED porque no existen Docker, Supabase CLI ni `psql`; controles npm verdes e inspección sin defectos reproducibles. Evidencia en `agent-runs/C01.md`. |

Los subagentes de arranque de A01 fueron procesos reales, distintos de los agentes personalizados. En la sesión reanudada se invocaron los roles nativos `develop` y `testing`; ambos confirmaron sus marcadores desde las instrucciones efectivas antes de leer archivos.

## Cierre de Fase A

Fase A completada. Develop implementó y corrigió; Testing revisó independientemente ambos ciclos; el Orquestador aprobó A02 y A03. `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`: código 0. TypeScript estricto cubre aplicación, tests (incluido E2E) y configuraciones. Sin acceso a la colección local ni cambios funcionales injustificados.

Al cerrar Fase A, los siete avisos moderados introducidos por lint se resolvieron mediante un override acotado y validado; `npm audit --json`: código 0, cero vulnerabilidades. Quedó pendiente actualizar ESLint 9 sin soporte junto con Node 20.17; B01 resuelve esa limitación y retira el override. E2E de navegador no se ejecutó ni se exigía para A03.

## Cierre de B01

Develop migró el arranque a Next.js 16.4.6 App Router y React 19.3.1, con Node 24.22.3 LTS portable/npm 11.19.1, TypeScript 5.9.3 y ESLint 10.15.0. App/CSS/componentes/modelos/esquema Dexie intactos; servicios conservados salvo URL base OCR. Puerto normal `http://localhost:5173`; README documenta mismo origen/perfil y backup/recuperación. Sin acceso ni cambios a datos personales.

Testing obtuvo baseline Vite 6/6 E2E y revisó independientemente una copia limpia: `npm ci`, lint, typecheck, 71/71 tests, build y 8/8 E2E mediante `next start`, todos correctos; lockfile inalterado y audit sin vulnerabilidades. Verificó CRUD, importación/exportación/restauración, persistencia, catálogo, OCR real sin red externa, BD preexistente, carga/hidratación y seis capturas sin regresión visual evidente. El Orquestador aprueba tras PASS; evidencia y commit de implementación en `agent-runs/B01.md`.

Defectos corregidos por Develop: tipos del plugin hooks con ESLint 10; selector de alerta E2E ambiguo por anunciador Next; carrera del fixture al sembrar IndexedDB antes de cargar App. Sin reducir las 71 pruebas ni las aserciones previas.

Sin bloqueos pendientes. Límites: Edge/Windows y datos sintéticos; catálogo externo simulado en E2E, sin certificar disponibilidad del servicio remoto; comparación visual manual, no snapshots deterministas. Los datos locales requieren JavaScript y la aplicación se carga en cliente; la shell se sirve con Next. Node del sistema sigue intacto: activar Node 24 portable como indica README antes de ejecutar comandos.

B02 completa la navegación funcional con rutas para biblioteca, importación, creación manual, detalle y edición por identificador, además de conservar `/datos`. El acceso directo, recarga, historial del navegador, identificadores inexistentes, errores de almacenamiento y cambios sin guardar están cubiertos por E2E. B03 conserva OCR operativo en las rutas actuales y deberá abordar únicamente su alcance propio cuando se autorice. No se publica; detenerse aquí.

## Cierre de B02

Develop (`/root/b02_develop`) implementó las rutas y pruebas; Testing (`/root/b02_testing`) revisó de forma independiente. El primer ciclo obtuvo FAIL por mojibake visible en cadenas y aserciones nuevas; Develop corrigió únicamente la codificación UTF-8 y Testing confirmó PASS en el segundo ciclo. Resultado acumulado: lint y typecheck PASS, 71/71 tests unitarios, build PASS y 13/13 E2E de producción (8 heredados y 5 nuevos). Sin errores de consola o hidratación observados.

Se conservaron servicios, modelos, esquema Dexie, diseño y flujos de creación, edición, importación y persistencia. Los borradores de creación/importación usan almacenamiento temporal de sesión hasta guardarse. Limitaciones: Edge headless, datos sintéticos y revisión visual sin comparación pixel-perfect. Sin bloqueos pendientes.

No repetir tareas aprobadas. B03 fue autorizada posteriormente de forma exclusiva; las fases posteriores permanecen pendientes de autorización. No se publica.

## Cierre de B03 y Fase B

Develop (`/root/b03_develop`) identificó primero la cobertura heredada: B01 ya aislaba las APIs del navegador detrás del límite cliente, conservaba el esquema Dexie v1/v2 y preparaba los recursos locales de Tesseract; B02 ya verificaba acceso directo, recarga, rutas y fallos de IndexedDB. No se reimplementó ni modificó código funcional, configuración, dependencias, catálogo, caché o esquema.

La única brecha era de evidencia. El E2E existente de OCR ahora comienza directamente en `/importar`, impide red externa, comprueba worker, idioma y WASM bajo `/ocr/` y ejecuta OCR real con `next start`. Testing (`/root/b03_testing`) devolvió PASS independiente: lint y typecheck PASS, 71/71 unitarios, build PASS y 13/13 E2E de producción. Confirmó además que worker e idioma coinciden por SHA-256 con sus fuentes y que los 18/18 artefactos core JS/WASM no presentan discrepancias.

Fase B queda completada y cerrada sin defectos ni bloqueos. Límites: Windows/Edge headless, datos sintéticos y perfiles efímeros, catálogo remoto simulado y sin despliegue real en Vercel. La estructura `public/`, el `postinstall` y las rutas absolutas son razonablemente compatibles con un despliegue futuro, pero no lo certifican. No se accedió a datos personales. Fase C, Supabase y publicación permanecen sin autorización.

## C01 — Esquema inicial de Supabase

Develop (`/root/c01_develop`) implementó `decks`, `deck_entries` y `save_deck` en una migración versionada, con propiedad ligada a `auth.users`, claves compuestas, restricciones, índices, fechas, RLS y privilegios restrictivos. Los IDs textuales, orden, secciones, cantidades, notas, texto fuente, líneas originales, IDs opcionales de carta y fechas cubren los modelos TypeScript, Dexie y backup v1. El guardado completo reemplaza cabecera y entradas en una sola transacción y deriva el propietario de `auth.uid()`. No se modificaron `src/`, IndexedDB, caché ni dependencias.

Testing (`/root/c01_testing`) revisó independientemente `27dcd97` y no encontró defectos estáticos reproducibles críticos, altos o medios. `npm run lint`, `npm run typecheck`, `npm test` (71/71), `npm run build` y `git diff --check` pasaron. Las 25 pruebas pgTAP cubren estructura, conservación, restricciones, RLS, acceso anónimo y cruzado, falsificación de propietario, rollback y cascada.

Resultado de Testing: **BLOCKED**. Docker, Supabase CLI y `psql` no están disponibles; por tanto no se aplicaron realmente la migración y el seed ni se ejecutó `supabase test db`. Para desbloquear: instalar/iniciar Docker y Supabase CLI fuera de este encargo y ejecutar, desde la raíz, `supabase init` (solo mientras falte `supabase/config.toml`), `supabase start`, `supabase db reset`, `supabase test db` y `supabase stop`. Debe usarse solo la base local desechable. No aplicar a remoto ni iniciar C02–C05 hasta nueva autorización y PASS independiente.
