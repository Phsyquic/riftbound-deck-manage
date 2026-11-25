# Progreso

## Alcance vigente

Fase A completada y aprobada. El usuario autoriza exclusivamente B01: migración a Next.js App Router conservando funcionalidades y datos. Sin Supabase, autenticación, rediseño ni publicación; B02/B03 no se ejecutan salvo ajustes mínimos imprescindibles para B01.

| Tarea | Estado | Evidencia / siguiente paso |
| --- | --- | --- |
| A01 | Completada | Testing PASS; instalación aislada correcta; commit base `a028894`. |
| A02 | Completada y aprobada | Carga y ejecución nativa de `develop` y `testing` verificadas; marcadores efectivos confirmados y Testing PASS. Evidencia en `agent-runs/A02.md`. |
| A03 | Completada y aprobada | Testing PASS tras dos ciclos; lint, typecheck, 71 tests y build verdes. Implementación `0d4eb58`; evidencia en `agent-runs/A03.md`. |
| B01 | Completada y aprobada | Testing independiente PASS: instalación limpia, lint, typecheck, 71 tests, build y 8 E2E de producción. Implementación `adf6ef4`; evidencia en `agent-runs/B01.md`. |

Los subagentes de arranque de A01 fueron procesos reales, distintos de los agentes personalizados. En la sesión reanudada se invocaron los roles nativos `develop` y `testing`; ambos confirmaron sus marcadores desde las instrucciones efectivas antes de leer archivos.

## Cierre de Fase A

Fase A completada. Develop implementó y corrigió; Testing revisó independientemente ambos ciclos; el Orquestador aprobó A02 y A03. `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`: código 0. TypeScript estricto cubre aplicación, tests (incluido E2E) y configuraciones. Sin acceso a la colección local ni cambios funcionales injustificados.

Al cerrar Fase A, los siete avisos moderados introducidos por lint se resolvieron mediante un override acotado y validado; `npm audit --json`: código 0, cero vulnerabilidades. Quedó pendiente actualizar ESLint 9 sin soporte junto con Node 20.17; B01 resuelve esa limitación y retira el override. E2E de navegador no se ejecutó ni se exigía para A03.

## Cierre de B01

Develop migró el arranque a Next.js 16.4.6 App Router y React 19.3.1, con Node 24.22.3 LTS portable/npm 11.19.1, TypeScript 5.9.3 y ESLint 10.15.0. App/CSS/componentes/modelos/esquema Dexie intactos; servicios conservados salvo URL base OCR. Puerto normal `http://localhost:5173`; README documenta mismo origen/perfil y backup/recuperación. Sin acceso ni cambios a datos personales.

Testing obtuvo baseline Vite 6/6 E2E y revisó independientemente una copia limpia: `npm ci`, lint, typecheck, 71/71 tests, build y 8/8 E2E mediante `next start`, todos correctos; lockfile inalterado y audit sin vulnerabilidades. Verificó CRUD, importación/exportación/restauración, persistencia, catálogo, OCR real sin red externa, BD preexistente, carga/hidratación y seis capturas sin regresión visual evidente. El Orquestador aprueba tras PASS; evidencia y commit de implementación en `agent-runs/B01.md`.

Defectos corregidos por Develop: tipos del plugin hooks con ESLint 10; selector de alerta E2E ambiguo por anunciador Next; carrera del fixture al sembrar IndexedDB antes de cargar App. Sin reducir las 71 pruebas ni las aserciones previas.

Sin bloqueos pendientes. Límites: Edge/Windows y datos sintéticos; catálogo externo simulado en E2E, sin certificar disponibilidad del servicio remoto; comparación visual manual, no snapshots deterministas. Los datos locales requieren JavaScript y la aplicación se carga en cliente; la shell se sirve con Next. Node del sistema sigue intacto: activar Node 24 portable como indica README antes de ejecutar comandos.

B02 dispone de la base App Router, pero la navegación funcional permanece en App. B03 conserva OCR operativo en `/` y deberá validar las futuras subrutas cuando se autorice. Ninguna de ambas tareas está ejecutada ni autorizada. No se publica; detenerse aquí.

No repetir tareas aprobadas. La autorización posterior se limita a B01; B02, B03 y fases posteriores permanecen pendientes de autorización. No se publica.
