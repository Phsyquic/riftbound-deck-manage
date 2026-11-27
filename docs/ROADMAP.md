# Roadmap

Referencia de alcance: `AUDITORIA_Y_PLAN_RIFTBOUND.txt`. Estado y bloqueos: `PROGRESS.md`.

| Fase / tarea | Objetivo | Estado |
| --- | --- | --- |
| A01 | Git local, exclusiones, entorno e instalación reproducible, commit base | Completada |
| A02 | Orquestador, Develop y Testing; configuración nativa y evidencia real | Completada y aprobada; Testing PASS |
| A03 | ESLint, typecheck ampliado y controles verdes mediante agentes configurados | Completada y aprobada; Testing PASS, implementación `0d4eb58` |
| B01 | Migrar arranque, layout y CSS a Next.js App Router | Completada y aprobada; Testing PASS, 71 tests y 8 E2E de producción; implementación `adf6ef4` |
| B02 | Introducir rutas funcionales de biblioteca, nuevo, importar, detalle y editar | Completada y aprobada; Testing PASS, 71 tests y 13 E2E de producción; implementación `6a9ad63` |
| B03 | Adaptación completa del navegador/OCR, incluidas subrutas | Completada y aprobada; Testing PASS, 71 tests y 13 E2E de producción; implementación `5158464` |
| C01 | Diseñar e implementar el esquema inicial de Supabase | Completada y aprobada; Testing PASS, 26 pruebas pgTAP |
| C02 | Autenticación mediante Supabase Auth | Completada y aprobada; Testing PASS, 77 tests, 14 E2E autenticados y 26 pruebas pgTAP |
| C03 | Repositorio remoto de mazos e integración con la aplicación | Completada y aprobada; Testing PASS, implementación `c04287b` |
| C04 | Verificación y refuerzo de seguridad, autorización y aislamiento de usuarios | Completada y aprobada; Testing PASS, implementación `38d06a9` |
| C05 | Vinculación, transferencia y migración de datos | Completada y aprobada; Testing PASS, implementación `8d8e542` |
| D01 | E2E contra build de producción y automatización CI | Completada y aprobada; Testing PASS, implementación `0b644e5`, corrección `b6d2a4d` |
| D02 | README, arquitectura, demo y evidencia de agentes | Completada y aprobada; Testing PASS, implementación `a189441` |
| D03 | Publicación y verificación remota | GitHub/Actions, Supabase y Preview Vercel aprobados; Auth aprobado por el usuario; matriz desplegada restante y acceso evaluador pendientes; no completada |
| E04 | Mejoras de interfaz, experiencia de usuario y accesibilidad | Completada y aprobada; Testing PASS, implementaciones `7bd81f7` y `65f6681` |
| E03 | Optimización y robustez de imágenes y caché | Completada y aprobada; Testing PASS, implementación `33baced` |
| E01 | Correcciones de producto y legalidad | Completada y aprobada; Testing PASS, implementación `c8ff88b` |
| E02 | Robustez del OCR e importación de imágenes | Completada y aprobada; Testing PASS, implementación `08b1a62` |
| E05 | Especificación de reglas oficiales de construcción | Completada y aprobada; Testing PASS, documentación `docs/rules.md` |
| E06 | Implementación del validador versionado de legalidad de mazos | Completada y aprobada; Testing PASS, implementación `4f59523`, correcciones `a023a61`, `0f98a58`, `d498a8b`, pruebas `da8538e` |
| F01–F04 | Diferenciación y evolución opcional | No autorizada |

## Cierre de E06 y Fase E

E06 incorpora el validador independiente y versionado de Standard Constructed
1v1, sus diagnósticos estructurados y su presentación derivada en creación,
revisión de importación, edición y visor. La evaluación nunca altera ni bloquea
el guardado del mazo. Testing independiente emitió PASS final sobre `da8538e`;
la evidencia completa está en `agent-runs/E06.md`. La Fase E queda cerrada.

## Aceptación de Fase A

- A01: exclusiones y candidatos revisados; `.env.example` sin secretos; versiones/comandos documentados; `npm ci` comprobado en aislamiento; commit inicial local, sin remotos publicados.
- A02: archivos solicitados existentes; configuración compatible con Codex instalado; instrucciones cargadas y subagentes ejecutados realmente. Si se requiere reiniciar, documentar el punto de parada sin simular cumplimiento.
- A03: lint, typecheck (aplicación/tests/configuraciones), tests y build aprobados por Testing independiente; correcciones acotadas, sin modificar funcionalidades injustificadamente.

La aprobación de Fase A no autoriza Fase B. El flujo se documenta por tarea y conserva las limitaciones que no puedan verificarse.

Autorización posterior explícita: ejecutar únicamente B01. Criterios verificables y evidencia en `agent-runs/B01.md`; conservar los 71 tests, validar producción y flujos existentes mediante Testing independiente y proteger el origen/datos de IndexedDB.

Fase A cerrada el 2026-11-25: carga nativa real de ambos agentes, dos ciclos A03 y controles independientes verdes (71 tests). La limitación heredada de ESLint 9/override se resuelve posteriormente en B01. Evidencias: `agent-runs/A02.md` y `agent-runs/A03.md`.

## Cierre de B01

Next.js 16.4.6 App Router, React 19.3.1, Node 24.22.3 LTS portable, TypeScript 5.9.3 y ESLint 10.15.0. Testing PASS independiente en instalación limpia, lint/typecheck, 71 tests, build/start y 8 E2E de producción. Se conserva la aplicación, su diseño, servicios y datos; solo arranque/configuración y URL OCR cambian. Evidencia completa y commit de implementación: `agent-runs/B01.md`.

B02 partió del layout y ruta raíz existentes. B03 tiene OCR y almacenamiento verificados en las rutas actuales; su adaptación completa continúa pendiente. Sin bloqueos B01.

## Cierre de B02

La navegación usa Next.js App Router para `/biblioteca`, `/importar`, `/mazos/nuevo`, `/mazos/[id]`, `/mazos/[id]/editar` y `/datos`, conservando `/` como biblioteca. Los identificadores forman parte de las rutas dinámicas; acceso directo, recarga, Atrás/Adelante, mazos inexistentes, errores de IndexedDB y protección de cambios sin guardar quedaron verificados. Testing independiente aprobó lint, typecheck, 71 tests unitarios, build y 13 E2E de producción (8 existentes y 5 de navegación). Evidencia: `agent-runs/B02.md`.

B03 fue autorizada posteriormente de forma exclusiva. Las fases posteriores permanecen sin autorización; no se integraron Supabase, autenticación ni funcionalidades nuevas.

## Cierre de B03 y Fase B

B01/B02 ya cubrían el aislamiento cliente para SSR, prerenderizado e hidratación, el acceso seguro a APIs del navegador, la persistencia y el esquema Dexie, el catálogo/caché y el OCR local bajo `next start`. B03 no reimplementó ese trabajo: añadió evidencia reproducible del OCR real desde acceso directo a `/importar` y de los recursos locales de Tesseract servidos desde `/ocr/`.

Testing independiente aprobó lint, typecheck, 71/71 tests unitarios, build y 13/13 E2E de producción. También comprobó la integridad de worker, idioma y 18 artefactos core JS/WASM. No hubo cambios funcionales, de configuración, dependencias ni esquema. La estructura es razonablemente compatible con un futuro despliegue en Vercel, que no se ejecutó ni certificó. Evidencia: `agent-runs/B03.md`.

Fase B completada y cerrada. Fase C y posteriores no están autorizadas; no iniciar Supabase ni publicación.

## Cierre de C01

Autorización posterior explícita: ejecutar exclusivamente C01 y detenerse antes de C02–C05. Se crearon las tablas `decks` y `deck_entries`, la operación transaccional `save_deck`, RLS y políticas de propiedad, datos sintéticos y 26 pruebas pgTAP. IndexedDB y la caché local permanecen intactos. Implementación inicial: `27dcd97`; corrección y configuración reproducible: `f0cef3a`; evidencia: `agent-runs/C01.md`.

Un fixture JSON confundía un salto real con la secuencia literal `\n`; la RPC conservaba correctamente el valor recibido. Develop corrigió el fixture y añadió una regresión que distingue ambos valores. Testing ejecutó independientemente `supabase db reset` y `supabase test db` sobre la instancia local aislada: migración y seed correctos, 26/26 pruebas, integridad, atomicidad, rollback, cascada, privilegios y RLS verificados. Lint, typecheck, 71 tests y build también están verdes. C01 queda aprobada; no iniciar C02–C05.

## Cierre de C02

Autorización posterior explícita: ejecutar exclusivamente C02 y detenerse antes de C03–C05. Se integró Supabase Auth local con clientes browser/server, cookies SSR renovables, verificación de identidad en servidor, registro y confirmación por correo, login/logout, recuperación/restablecimiento, estado de interfaz y una página protegida. El modo sin cuenta y la persistencia IndexedDB continúan operativos; no existe CRUD remoto ni vinculación de datos locales.

Testing independiente emitió **PASS**: lint, typecheck, build, 77/77 tests unitarios, 14/14 E2E de producción con Supabase/Mailpit local, 13/13 E2E heredados sin configuración Auth y 26/26 pgTAP. También verificó renovación y expiración, caché privada, redirects internos, ausencia de secretos y conservación de IndexedDB tras logout. Implementación: `1c211e5`; evidencia: `agent-runs/C02.md`. C03–C05 permanecen sin autorización.

## Cierre de C03

Autorización posterior explícita: ejecutar exclusivamente C03 y detenerse antes de C04–C05. Se añadió un contrato común de repositorio, Dexie para el modo sin sesión y Supabase para la colección privada autenticada. CRUD, duplicación, importación, exportación, búsqueda y orden comparten el límite de persistencia; catálogo, imágenes y OCR permanecen en IndexedDB. Las colecciones no se mezclan, migran, sincronizan ni eliminan al cambiar de modo o cuenta.

Los guardados remotos verifican identidad en servidor, usan RLS y `save_deck`, y nunca aceptan un propietario aportado por el cliente. Una migración C03 mínima incorpora `import_decks(jsonb)` para garantizar rollback de importaciones multi-mazo en una sola transacción. Testing detectó en el primer ciclo una importación parcialmente confirmada y una caída insegura a Dexie cuando fallaba el estado Auth; Develop corrigió ambos defectos y añadió regresiones.

Testing independiente emitió **PASS** en el segundo ciclo: lint, typecheck y build verdes; 85/85 unitarios; 16/16 E2E con Supabase/Mailpit local; 13/13 E2E sin configuración con 3 omisiones esperadas; 35/35 pgTAP, incluidos rollback batch, privilegios y rechazo sin identidad. Implementación: `c04287b`; evidencia: `agent-runs/C03.md`. C04–C05 permanecen sin autorización.

## Cierre de C04

Autorización posterior explícita: ejecutar exclusivamente C04 y detenerse antes de C05. Testing comenzó con una revisión independiente de las protecciones y evidencias C01–C03. Confirmó RLS, RPC, privilegios y aislamiento básico, y detectó una escritura cross-origin autenticada reproducible, límites insuficientes de payload, una carrera de cambio A→B y cookies SSR sin endurecimiento explícito.

Develop añadió controles de origen y tipo, lectura acotada, límites compartidos en TypeScript/PostgreSQL, cancelación ligada a la identidad y cookies `HttpOnly`/`SameSite`. La migración C04 conserva RLS, `SECURITY INVOKER`, `search_path = ''`, privilegios restrictivos y rollback transaccional. Las respuestas privadas no se almacenan; las API también varían por cookie. Next gestiona el `Vary` RSC de la página protegida, cuya garantía observable es `private, no-store`.

Testing independiente emitió **PASS** final: lint, typecheck y build verdes; 86/86 unitarios; 17/17 E2E locales autenticados; 44/44 pgTAP; matriz A/B/anónimo, acceso ajeno, sesiones manipuladas, carrera de cuenta, CSRF/origen, límites, caché, secretos, privilegios y `search_path` verificados. Implementación: `38d06a9`; evidencia: `agent-runs/C04.md`. C05 y fases posteriores permanecen sin autorización.

## Cierre de C05 y Fase C

Autorización posterior explícita: ejecutar exclusivamente C05. La pantalla `/datos` permite a una persona autenticada revisar su colección IndexedDB, seleccionar mazos importables y confirmar voluntariamente un único lote transaccional hacia su cuenta Supabase. Los duplicados probables y las colisiones de identificador se omiten por defecto con su motivo; la colección local nunca se modifica, elimina, mezcla ni sincroniza.

La migración C05 mínima refuerza `import_decks(jsonb)` para rechazar atómicamente identificadores remotos existentes o repetidos en el lote, incluida una carrera posterior a la vista previa. Testing independiente emitió **PASS**: lint, typecheck y build; 90/90 unitarios; 18/18 E2E locales autenticados; 13/13 E2E del modo local con 5 omisiones esperadas; 49/49 pgTAP. Verificó selección, conservación de datos, cancelación, reintento, rollback, cambio de cuenta, repetición segura, persistencia y ausencia de regresiones. Implementación: `8d8e542`; evidencia: `agent-runs/C05.md`.

Fase C queda completada y cerrada. D01 fue autorizada posteriormente de forma exclusiva.

## Cierre de D01

Playwright usa Chromium administrado y ejecuta siempre el artefacto previo de `next build` mediante `next start`; ya no depende de Edge, Windows ni del servidor de desarrollo. El workflow de GitHub Actions reproduce en Linux la instalación, lint, typecheck, 90 unitarios, Supabase local con migraciones/seed, 49 pgTAP y las dos pasadas E2E de producción: 18/18 autenticadas y 13/13 locales con 5 omisiones Supabase justificadas.

Testing detectó en el primer ciclo que `supabase start` imprimía credenciales efímeras locales en el log. Develop encapsuló `start`, `status` y `stop` con temporales eliminados siempre, salida sensible suprimida y fallos propagados; Testing verificó la corrección y emitió **PASS** final. Implementación: `0b644e5`; corrección: `b6d2a4d`; evidencia: `agent-runs/D01.md`.

La validación independiente se ejecutó localmente en Windows con Chromium administrado. El workflow Linux fue inspeccionado y sus comandos reproducidos, pero GitHub Actions remoto no se ejecutó porque el repositorio no se publicó; no se declara CI remoto verde. Esa comprobación queda pendiente para D03.

## Cierre de D02

El README orientado al evaluador, la arquitectura, la demo local reproducible, la evidencia real de agentes y el checklist de Speed Paradigm se actualizaron sin modificar funcionalidad, dependencias, datos ni infraestructura. La documentación diferencia resultados locales verificados de publicación, CI remoto, cuenta demo y despliegue pendientes.

Testing siguió el README desde una copia aislada y emitió **PASS**: `npm ci`, lint, typecheck, build, 90/90 unitarios, cuatro migraciones y seed, 49/49 pgTAP, 18/18 E2E autenticados y 13/13 E2E locales con cinco omisiones esperadas. También contrastó arquitectura, demo, enlaces, hashes, evidencia A02/C04/C05/D01 y ausencia de secretos o datos personales. Implementación: `a189441`; evidencia: `agent-runs/D02.md`.

D02 queda completada y aprobada. Posteriormente se autorizó solo el saneamiento local de D03: no se publicó GitHub, no se ejecutó Actions remoto, no se crearon proyectos o cuentas remotos y no se desplegó en Vercel.

## D03 — saneamiento local previo a publicación

Se autorizó exclusivamente el saneamiento y la validación local, incluida la
reescritura controlada de los 28 commits originales para retirar datos
privados. No se autorizaron GitHub, recursos remotos, Vercel, contrataciones ni
las fases E/F. D03 no puede declararse completada.

La revisión legal de 2026-11-25 confirma que Riot exige licencia escrita o
clave API específica y registro para una aplicación Riftbound. RiftHunt permite
su API sin clave bajo límites y caché, pero no concede derechos sobre cartas,
texto o arte de Riot. La publicación con esos recursos permanece bloqueada.
Estado y fuentes: `LEGAL.md`. OCR y licencias: `../THIRD_PARTY_NOTICES.md`.

Testing independiente emitió **PASS** tras cuatro ciclos: correspondencia
28/28 contra el espejo privado, 95 unitarios, 49 pgTAP, 18 E2E autenticados y
13 E2E locales con cinco omisiones esperadas. El saneamiento local está
validado, pero D03 permanece no completada y no autoriza publicación,
despliegue ni recursos remotos.

Autorización posterior del 2026-11-26: continuar D03 para la entrega técnica
manteniendo la aplicación Riftbound real y la autorización de Riot como estado
legal pendiente. La preparación local del interruptor reversible del proveedor,
el runbook de servicios gratuitos y la opción de preview restringido obtuvo
Testing **PASS** en el segundo ciclo (97 unitarios, lint, typecheck, ambos
builds, 503 no cacheable y cero solicitudes remotas con el proveedor apagado).
En ese punto GitHub/Actions, Supabase remoto, Vercel y la matriz desplegada
seguían pendientes. Su ejecución posterior se reconcilia en el estado de cierre
siguiente; D03 no se completa por adelantado y E/F no se inician.

## Estado de cierre D03 y Fase D — 2026-11-27

La infraestructura remota del commit
`5055b565550546d3eccd655d269d1611b72a8844` está aprobada: repositorio GitHub
privado, Actions run `45993290937` verde, Supabase `ACTIVE_HEALTHY` y Preview
Vercel protegido `READY` en
`https://riftbound-deck-manage-rlmeurtko-phsyquics-projects.vercel.app`.
El usuario aprueba Auth completo y ordena no repetirlo ni modificarlo.

D03 no puede cerrarse todavía porque la matriz funcional desplegada restante
no está acreditada en ese Preview y el acceso de evaluadores continúa limitado
por Vercel Authentication, sin una vía compartida confirmada. Se conserva la
demo local como alternativa documentada. La autorización de Riot permanece
pendiente y separada del PASS técnico. En consecuencia, la Fase D sigue
abierta; E/F y el overlay de cartas no se inician.

## Cierre de E01

Autorización posterior explícita: ejecutar exclusivamente E01 tras E03. El
parser trata encabezados, Markdown, espacios Unicode, «Campeón» y cantidades
alternativas sin crear secciones inválidas; las líneas no interpretables se
conservan para revisión manual. Las fechas se normalizan a ISO UTC, se
rechazan fechas de calendario imposibles y la ordenación cronológica es
determinista. Backup, exportación y restauración comparten límites explícitos
(25 MiB y 1.000 mazos), validan antes de escribir y conservan la transacción
local; un backup que la aplicación exporta es restaurable.

Testing independiente encontró inicialmente que `Date.parse` aceptaba el 30 de
febrero. Develop añadió validación ISO-calendario compartida y su regresión.
Testing emitió **PASS** final: 76 pruebas focalizadas, 133/133 unitarias, lint,
typecheck, build y `git diff --check` verdes. Implementación `c8ff88b`;
evidencia `agent-runs/E01.md`. E02 y tareas posteriores permanecen fuera de
alcance.
