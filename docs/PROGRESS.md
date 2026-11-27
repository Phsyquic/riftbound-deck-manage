# Progreso

## Alcance vigente

Fases A, B, C y E están completadas y aprobadas. D01 y D02 están completadas y aprobadas. En D03 están aprobados el saneamiento y la preparación local, GitHub privado, Actions remoto, Supabase remoto y el Preview protegido de Vercel. El usuario aprueba todo el sistema de autenticación y excluye expresamente nuevas pruebas o cambios de Auth. Siguen pendientes la matriz funcional desplegada no cubierta por esa aprobación y una vía practicable de acceso/demostración para evaluadores. La autorización de Riot continúa pendiente y separada del cumplimiento técnico. E06 se autorizó y cerró de forma exclusiva; F sigue sin autorización.

| Tarea | Estado | Evidencia / siguiente paso |
| --- | --- | --- |
| A01 | Completada | Testing PASS; instalación aislada correcta; commit base `a028894`. |
| A02 | Completada y aprobada | Carga y ejecución nativa de `develop` y `testing` verificadas; marcadores efectivos confirmados y Testing PASS. Evidencia en `agent-runs/A02.md`. |
| A03 | Completada y aprobada | Testing PASS tras dos ciclos; lint, typecheck, 71 tests y build verdes. Implementación `0d4eb58`; evidencia en `agent-runs/A03.md`. |
| B01 | Completada y aprobada | Testing independiente PASS: instalación limpia, lint, typecheck, 71 tests, build y 8 E2E de producción. Implementación `adf6ef4`; evidencia en `agent-runs/B01.md`. |
| B02 | Completada y aprobada | Testing independiente PASS tras dos ciclos: lint, typecheck, 71 tests, build y 13 E2E de producción. Implementación `6a9ad63`; evidencia en `agent-runs/B02.md`. |
| B03 | Completada y aprobada | Testing independiente PASS: lint, typecheck, 71 tests, build y 13 E2E de producción; OCR directo desde `/importar` y recursos locales verificados. Implementación `5158464`; evidencia en `agent-runs/B03.md`. |
| C01 | Completada y aprobada | Testing independiente PASS: migración y seed aplicados localmente, 26/26 pgTAP, integridad, atomicidad y RLS verdes. Implementación `27dcd97`; corrección/configuración `f0cef3a`; evidencia en `agent-runs/C01.md`. |
| C02 | Completada y aprobada | Testing independiente PASS: Auth local completo, 77/77 unitarios, 14/14 E2E autenticados, 13/13 E2E sin Auth y 26/26 pgTAP. Implementación `1c211e5`; evidencia en `agent-runs/C02.md`. |
| C03 | Completada y aprobada | Testing independiente PASS tras dos ciclos: 85/85 unitarios, 16/16 E2E Supabase, 13/13 E2E locales y 35/35 pgTAP. Implementación `c04287b`; evidencia en `agent-runs/C03.md`. |
| C04 | Completada y aprobada | Testing independiente PASS final: 86/86 unitarios, 17/17 E2E locales autenticados, 44/44 pgTAP y matriz de autorización/secretos aprobada. Implementación `38d06a9`; evidencia en `agent-runs/C04.md`. |
| C05 | Completada y aprobada | Testing independiente PASS: 90/90 unitarios, 18/18 E2E locales autenticados, 13/13 E2E locales y 49/49 pgTAP. Implementación `8d8e542`; evidencia en `agent-runs/C05.md`. |
| D01 | Completada y aprobada | Testing PASS tras dos ciclos: build real, Chromium administrado, 90/90 unitarios, 49/49 pgTAP, 18/18 E2E autenticados y 13/13 locales con 5 omisiones. Implementación `0b644e5`; corrección `b6d2a4d`; evidencia en `agent-runs/D01.md`. |
| D02 | Completada y aprobada | Testing PASS independiente desde copia aislada: documentación, enlaces, seguridad y batería completa verificados. Implementación `a189441`; evidencia en `agent-runs/D02.md`. |
| D03 | Infraestructura remota aprobada; cierre bloqueado | Commit desplegado `5055b56`; Actions `45993290937` SUCCESS; Supabase `ACTIVE_HEALTHY`; Preview Vercel protegido `READY`. Auth queda aprobado por el usuario y no se repetirá. Pendientes: matriz funcional desplegada restante y acceso/demostración para evaluadores. Riot sigue pendiente. Evidencia documental revisada `00e38e8`; registro en `agent-runs/D03.md`. |
| E04 | Completada y aprobada; complemento PASS | Overlay de cartas y mejoras de interfaz, UX y accesibilidad. Complemento de títulos y validación de nombre aprobado por Testing sobre `214f6ec`; evidencia en `agent-runs/E04-complemento.md`. Incluido en la preview protegida E03 `dpl_H1dMTFkRVcFkkPfPdjFxRXAZRxXV`. No incluye Auth, persistencia, proveedor, E03 ni otras tareas E/F. |
| E03 | Completada y aprobada | Caché de imágenes robustecida sin cambiar Auth ni flujos de mazos. Testing PASS: 127/127 unitarias, lint, typecheck, build y visor/overlay 1/1. Implementación `33baced`; evidencia en `agent-runs/E03.md`; preview protegida `READY` `dpl_H1dMTFkRVcFkkPfPdjFxRXAZRxXV`. |
| E01 | Completada y aprobada | Parser, fechas y backups robustecidos. Testing PASS tras una corrección: 133/133 unitarias, lint, typecheck y build verdes. Implementación `c8ff88b`; evidencia `agent-runs/E01.md`; preview protegida `READY` `dpl_JDWBSYRWAeJvxdCGqLSsme6LedWZ`. |
| E02 | Completada y aprobada | OCR/importación robustecidos: no sobrescribe texto manual, cancelación/timeout cubren bitmap, worker y reconocimiento, y resultados tardíos se descartan. Testing PASS tras dos correcciones: 140/140 unitarias, lint, typecheck, build y 6/6 E2E OCR locales. Implementación `08b1a62`; evidencia `agent-runs/E02.md`; preview protegida `READY` `dpl_HrMVKZ4k3eC3LVF55J3TaEj39voG`. |
| E05 | Completada y aprobada | Especificación versionada para Standard Constructed 1v1, con fuentes oficiales vigentes, estados legal/ilegal/indeterminable, datos faltantes y matriz E06. Testing PASS tras dos correcciones documentales; evidencia `agent-runs/E05.md`. |
| E06 | Completada y aprobada | Validador Standard 1v1 versionado e independiente, resultado `legal`/`illegal`/`indeterminate`, diagnósticos estructurados y UI derivada sin bloquear borradores. Testing independiente PASS: 18/18 focales, 158/158 unitarias y diff limpio; Preview protegida READY `dpl_H7HsnD9HcpFMZBw2z9qrBjJbRswq`; evidencia `agent-runs/E06.md`. |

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

La primera ejecución local detectó dos fallos: el fixture SQL serializaba `\\n` como barra+n donde esperaba un LF real. Develop (`/root/c01_fix_develop`) confirmó que `save_deck` y la extracción JSON conservaban correctamente el dato recibido, corrigió el fixture sin tocar la RPC y añadió una regresión independiente para la secuencia literal barra+n. También incorporó `supabase/config.jsonc` y `.gitignore`, formato nativo de Supabase CLI 3.4.0, sin secretos.

Testing (`/root/c01_fix_testing`) revisó independientemente `f0cef3a` y emitió **PASS**. `npx supabase db reset` aplicó la migración y el seed en `127.0.0.1:54322`; `npx supabase test db` superó 26/26 pruebas. Quedaron verificados conservación exacta y orden, restricciones, integridad, atomicidad/rollback, cascada, privilegios, acceso anónimo y RLS entre propietarios. `npm run lint`, `npm run typecheck`, `npm test` (71/71), `npm run build` y `git diff --check` también pasaron. No se usaron bases remotas, secretos ni datos personales. C01 queda cerrada; no iniciar C02–C05 sin autorización posterior.

## C02 — Autenticación mediante Supabase Auth

Develop (`/root/c02_develop`) integró `@supabase/supabase-js` y `@supabase/ssr` con clientes diferenciados, proxy Next 16, cookies renovables y verificación de claims en servidor. Implementó registro/confirmación por Mailpit, login/logout, recuperación/restablecimiento, indicador de estado, errores/carga y `/cuenta/seguridad` protegida. Los redirects se limitan al origen, las respuestas privadas usan `no-store` y `.env.example` solo documenta URL/clave publicable local. IndexedDB sigue siendo la única persistencia de mazos; cerrar sesión no la modifica y la interfaz no anuncia nube disponible.

Testing (`/root/c02_testing`) emitió **PASS** independiente sobre la implementación `1c211e5`: lint, typecheck y build verdes; 77/77 unitarios; 14/14 E2E con Supabase/Mailpit local; modo sin variables con 13/13 E2E heredados y Auth omitido explícitamente; `db reset` y 26/26 pgTAP. Verificó además renovación forzada con refresh válido, rechazo de sesiones expiradas/inválidas, página protegida, caché privada, open redirects, ausencia de claves privadas en Git/bundle y conservación de un mazo sintético local tras logout. No hubo defectos finales; durante Develop se corrigió únicamente un selector E2E ambiguo por el anunciador de Next.

Limitaciones: Windows/Edge headless y datos sintéticos; inspección visual funcional, no pixel-perfect; renovación acelerada modificando la metadata de expiración en una cookie aislada; ningún proyecto remoto por restricción. C02 queda cerrada. No iniciar C03–C05 sin autorización posterior.

## C03 — Repositorio remoto de mazos

Develop (`/root/c03_develop`) introdujo un contrato común de repositorio con implementaciones Dexie y Supabase, validación estructural compartida, mapeo sin pérdida y API privada autenticada. Sin sesión se usa exclusivamente IndexedDB; con sesión se usa exclusivamente la colección remota del usuario. Catálogo, imágenes y OCR siguen locales. No se suben, mezclan, sincronizan ni eliminan colecciones locales al iniciar/cerrar sesión o cambiar de cuenta.

Los guardados individuales usan `save_deck`; la importación remota multi-mazo exigió una ampliación SQL mínima y justificada, `import_decks(jsonb)`, que compone `save_deck` dentro de una sola transacción, deriva `auth.uid()` y conserva RLS y privilegios restrictivos. No acepta `owner_id` ni usa `service_role`. La interfaz bloquea todas las colecciones si el estado Auth es indeterminado y permite reintentar sin caer a Dexie.

Testing (`/root/c03_testing`) emitió FAIL en el primer ciclo por dos defectos altos: importación multi-mazo parcialmente confirmada y caída insegura a modo local ante un fallo de `/api/auth/status`. Develop añadió la RPC batch con rollback y el estado Auth bloqueado; Testing repitió la revisión y emitió **PASS**. Resultado final: lint, typecheck y build PASS; 85/85 unitarios; 16/16 E2E con Supabase/Mailpit local; 13/13 E2E sin variables y 3 omisiones Supabase esperadas; `db reset` y 35/35 pgTAP; `git diff --check` PASS.

Limitaciones: Supabase exclusivamente local, Windows/Edge headless, usuarios y perfiles sintéticos. La importación de una colección es transaccional, pero no existe sincronización automática ni transferencia local-remota. Legalidad competitiva, C04, C05, proyectos remotos y publicación quedan fuera de alcance. Implementación `c04287b`; evidencia `agent-runs/C03.md`. C03 queda cerrada y el trabajo se detiene aquí.

## C04 — Seguridad, autorización y aislamiento

Testing (`/root/c04_testing`) inició la tarea revisando las evidencias C01–C03 y ejecutando la matriz A/B/anónimo. RLS, las RPC, los privilegios y el aislamiento directo ya funcionaban, pero una escritura autenticada aceptaba un origen ajeno; también faltaban límites defensivos suficientes, una regresión de petición pendiente durante A→B y opciones de cookie explícitas.

Develop (`/root/c04_develop` y `/root/c04_develop_cache`) corrigió solo esos riesgos: protección same-origin y `application/json` para escrituras, cuerpo máximo de 25 MiB, límites compartidos de colección/entradas/textos, restricciones SQL, peticiones abortables ligadas al usuario esperado, cookies `HttpOnly`/`SameSite=Lax`/`Secure` según origen y respuestas privadas no almacenables. Se conservaron `SECURITY INVOKER`, `search_path = ''`, privilegios mínimos, rollback y ausencia de `service_role`.

Testing final (`/root/c04_testing_final`) emitió **PASS**: lint, typecheck y build; 86/86 unitarios; 17/17 E2E de producción con Supabase/Mailpit local; `db reset` y 44/44 pgTAP; `git diff --check`; secretos ausentes del historial y bundle. Confirmó CRUD propio, bloqueo cruzado A/B y anónimo, IDs/propietarios manipulados, entradas ajenas, rollback de importación, sesiones ausentes/manipuladas, URL/API ajenas, carrera de cuenta, caché, origen, payloads, errores, privilegios y funciones. Next conserva sus discriminantes `Vary` RSC en la página protegida; `private, no-store` impide almacenar o reutilizar esa respuesta.

Limitaciones: Windows/Edge headless, usuarios y datos sintéticos, Supabase exclusivamente local y sin despliegue. C04 queda cerrada con implementación `38d06a9`; C05, proyectos remotos y publicación permanecen fuera de alcance.

## C05 — Transferencia voluntaria de la colección local

Develop (`/root/c05_develop`) implementó en `/datos` una vista previa de IndexedDB para usuarios autenticados, con selección de mazos, nuevos marcados por defecto, duplicados probables y colisiones deshabilitados con motivo, confirmación explícita, resumen, cancelación y reintento. La operación reutiliza la validación compartida, `DeckRepository` y la RPC batch de C03. Nunca borra ni modifica los mazos locales, no mezcla colecciones y no se inicia al autenticarse.

Una migración C05 mínima endurece `import_decks(jsonb)` para rechazar antes de escribir IDs remotos existentes o repetidos dentro del lote. Así, incluso una carrera entre la vista previa y la confirmación termina en rollback completo sin sobrescrituras ni escrituras parciales. El cambio de cuenta aborta la operación ligada a la identidad anterior e invalida la vista y el resultado.

Testing independiente (`/root/c05_testing`) emitió **PASS** sin defectos reproducibles: lint, typecheck y build verdes; 90/90 unitarios; 18/18 E2E de producción con Supabase/Mailpit local; 13/13 E2E sin configuración y 5 omisiones esperadas; `db reset` y 49/49 pgTAP; `git diff --check`. Cubrió colección vacía, uno/varios mazos, selección, conservación, colisiones/duplicados, repetición, cancelación, red/reintento, rollback, ausencia de sesión, cambio de cuenta, IndexedDB intacta, recarga, segundo contexto y ambos modos.

Limitaciones: Windows/Edge headless, usuarios y datos sintéticos, Supabase exclusivamente local; PostgreSQL normaliza la representación textual equivalente de `timestamptz`, conservando el instante. No hubo proyectos remotos, datos personales ni despliegue. Implementación `8d8e542`; evidencia `agent-runs/C05.md`. Fase C queda completada y cerrada. No iniciar Fase D ni posteriores sin autorización.

## D01 — E2E de producción y CI

Testing (`/root/d01_testing`) definió antes de implementar los criterios de checkout limpio, Linux, Chromium explícito, `next build` + `next start`, Supabase efímero, 49 pgTAP, ambas matrices E2E, artefactos limitados y ausencia de secretos. Develop (`/root/d01_develop`) eliminó la dependencia de Edge y del servidor de desarrollo, y creó `.github/workflows/ci.yml` con Node 24.22.3, `npm ci`, navegador/dependencias Linux, lint, typecheck, unitarios, Supabase CLI 3.4.0, migraciones/seed, pgTAP, dos builds y dos recorridos E2E.

Testing emitió **FAIL** en el primer ciclo porque Supabase CLI imprimía `service_role` y otras credenciales efímeras durante `supabase start`. Develop corrigió el workflow en `b6d2a4d`: `start`, `status` y `stop` capturan stdout/stderr en temporales eliminados mediante `trap`, no muestran el contenido y conservan códigos de fallo. La clave publicable se valida y enmascara antes de escribirla en `GITHUB_ENV`. Testing reprodujo éxito, error y limpieza, y emitió **PASS** final.

Evidencia independiente final: instalación aislada y lockfile idéntico; lint, typecheck y build PASS; 90/90 unitarios; reset con cuatro migraciones y seed; 49/49 pgTAP; 18/18 E2E autenticados sin omisiones y 13/13 E2E locales con exactamente 5 omisiones justificadas, siempre contra `next start`; `git diff --check` y estado Git limpios. Se cubren Auth, CRUD remoto, aislamiento/RLS, transferencia selectiva, conservación local, OCR, recursos, navegación y recargas.

Limitación: la ejecución independiente fue local en Windows con Chromium administrado. El workflow para `ubuntu-latest` fue inspeccionado y sus comandos reproducidos, pero no se ejecutó en GitHub Actions porque el repositorio no se publicó. No se declara CI remoto aprobado; queda pendiente para D03.

## D02 — README, arquitectura, demo y evidencia de agentes

Testing definió los criterios antes de implementar. Develop (`/root/d02_develop`) reescribió el README para un evaluador externo y añadió documentación de arquitectura, demo local reproducible, evidencia real de agentes y checklist de Speed Paradigm. Se contrastaron los casos A02, C04, C05 y D01 con sus registros y commits; no se inventaron conversaciones, ejecuciones ni resultados.

Testing (`/root/d02_testing`) revisó `a189441` desde una copia aislada y emitió **PASS** sin defectos reproducibles. Ejecutó `npm ci`, lint, typecheck, 90/90 unitarios, build local, Supabase local con cuatro migraciones y seed, 49/49 pgTAP, build autenticado, 18/18 E2E autenticados, reconstrucción local y 13/13 E2E con cinco omisiones esperadas. Verificó además enlaces relativos, hashes, diagramas, rutas/etiquetas de demo, ausencia de secretos/PII y correspondencia entre arquitectura y código.

No hubo cambios funcionales, de dependencias, esquema o datos. El recorrido manual no se repitió clic por clic además de su equivalente E2E; Linux/Actions remoto, GitHub, Supabase/Vercel remotos, cuenta demo y URL pública siguen pendientes de D03. D02 queda cerrada; no iniciar D03 ni fases posteriores sin autorización expresa.

## D03 — saneamiento local previo a publicación

Autorizado exclusivamente para correcciones y validación locales. La
publicación, despliegue y creación de recursos remotos continúan prohibidos.
La publicación con recursos Riot está además bloqueada: no se ha verificado una
licencia escrita ni una clave API específica. RiftHunt permite su API, pero sus
términos declaran que no concede los derechos de Riot.

Se preparan avisos legales y OCR, acceso acotado al catálogo mediante servidor
Next.js, saneamiento del historial y trazabilidad old→new. Testing independiente
debe auditar el resultado y ejecutar todas las baterías. D03 no se declara
completada aunque las correcciones locales obtengan PASS.

Testing detectó en el ciclo 3 tres snapshots históricos corruptos por dos
reescrituras concurrentes que compartieron índice temporal. Develop preservó
el estado D03 en un bundle privado verificado y reconstruyó los 28 commits
desde el espejo original con índices exclusivos; la auditoría previa al cambio
de `main` aceptó 33/33 árboles y metadatos.

Testing emitió **PASS** final tras cuatro ciclos. Comparó 28/28 commits contra
el espejo privado (2.341 archivos y 275 transformaciones autorizadas), sin
discrepancias de contenido, padres, secuencia, autoría, fechas o mensajes.
También verificó 20/20 recursos OCR, 97 referencias documentales, límites y
caché del catálogo, ausencia de proxy abierto, una única `main`, cero remotos,
`fsck`, árbol limpio y ausencia de PII, secretos u objetos originales.

La regresión acumulada quedó verde: lint, typecheck, build, 95/95 unitarios,
49/49 pgTAP, 18/18 E2E autenticados y 13/13 E2E locales con cinco omisiones
Supabase esperadas. El saneamiento local queda validado, pero D03 no está
completada: no hubo publicación, despliegue ni recursos remotos, y el bloqueo
legal permanece.

## D03 — continuación para entrega técnica

El 2026-11-26 se autorizó continuar D03 con la aplicación Riftbound real, sin
modalidad genérica ni catálogo ficticio. Develop preparó un interruptor de
build reversible que conserva el proveedor por defecto y, al desactivarlo,
bloquea catálogo e imágenes nuevas sin borrar mazos ni caché IndexedDB. También
actualizó el estado legal pendiente y el runbook ordenado para GitHub Free,
Actions, Supabase Free y una preview Vercel Hobby con Standard Protection.

Testing detectó primero un fallback `<img>` que aún solicitaba una imagen
remota con el proveedor apagado. Develop condicionó ese fallback y añadió la
regresión; Testing repitió Chromium y emitió **PASS** en el segundo ciclo: cero
solicitudes externas, placeholder para imágenes no cacheadas, blob local para
las cacheadas, comportamiento online preservado, 97/97 unitarios, lint,
typecheck, builds en ambos estados y rutas 503 `no-store`.

Este PASS aprueba la preparación local, no completa D03. No se ha creado ni
publicado todavía ningún repositorio, proyecto Supabase o despliegue Vercel, y
no se declara CI remoto verde. Esas operaciones requieren las autenticaciones
del propietario. La autorización de Riot sigue pendiente; un futuro PASS
técnico no implica aprobación legal. E/F no se han iniciado.

## D03 — estado residual de cierre (2026-11-27)

Testing verificó por lectura la infraestructura del commit
`5055b565550546d3eccd655d269d1611b72a8844`: GitHub Actions run
`45993290937` terminó `completed/success` con 123 unitarios, 49 pgTAP, 18 E2E
autenticados y 13 E2E locales con cinco omisiones esperadas; el repositorio
permanece privado y con permisos Actions de solo lectura. Supabase continúa
`ACTIVE_HEALTHY`, con cuatro migraciones, ocho policies, RLS en ambas tablas,
dos RPC `SECURITY INVOKER`, una clave publicable moderna y cero claves secretas.
Vercel sirve el Preview inmutable protegido
`https://riftbound-deck-manage-rlmeurtko-phsyquics-projects.vercel.app`,
deployment `dpl_9SXGT7yVipozM7HqeTpoo9Ljay8z`, `READY`, sin Production, alias,
bypass ni integración Git.

El usuario aprobó expresamente registro, inicio y cierre de sesión,
recuperación de contraseña y redirecciones. Esa aprobación levanta el bloqueo
owner de Auth registrado por Testing y prohíbe repetir o modificar esos flujos;
no se presenta como una nueva ejecución independiente. Siguen sin evidencia
en el Preview actual los demás puntos de la matriz desplegada (catálogo,
imágenes/OCR, colección local/remota, aislamiento/transferencia, navegación y
revisión responsive/teclado) y no hay una vía de acceso para evaluadores
confirmada fuera de la cuenta owner de Vercel. La demo local continúa
documentada como alternativa, pero no sustituye una entrega remota accesible.

Por estos criterios bloqueantes, D03 y la Fase D permanecen abiertas. La
autorización escrita o clave específica de Riot continúa pendiente y debe
mantenerse visible; no invalida la infraestructura técnica ya aprobada, pero
impide afirmar autorización legal. No se han iniciado E/F ni el overlay de
cartas.
