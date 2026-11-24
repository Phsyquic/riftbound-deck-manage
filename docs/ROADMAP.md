# Roadmap

Referencia de alcance: `AUDITORIA_Y_PLAN_RIFTBOUND.txt`. Estado y bloqueos: `PROGRESS.md`.

| Fase / tarea | Objetivo | Estado inicial |
| --- | --- | --- |
| A01 | Git local, exclusiones, entorno e instalación reproducible, commit base | Completada |
| A02 | Orquestador, Develop y Testing; configuración nativa y evidencia real | Completada y aprobada; Testing PASS |
| A03 | ESLint, typecheck ampliado y controles verdes mediante agentes configurados | En curso mediante Develop → Testing → Orquestador |
| B01–B03 | Next.js, rutas y adaptación del navegador/OCR | No autorizada |
| C01–C05 | Supabase, acceso y migración de datos | No autorizada |
| D01–D03 | CI, documentación de entrega y publicación | No autorizada |
| E01–E06 | Correcciones de producto y legalidad | No autorizada |
| F01–F04 | Diferenciación y evolución opcional | No autorizada |

## Aceptación de Fase A

- A01: exclusiones y candidatos revisados; `.env.example` sin secretos; versiones/comandos documentados; `npm ci` comprobado en aislamiento; commit inicial local, sin remotos publicados.
- A02: archivos solicitados existentes; configuración compatible con Codex instalado; instrucciones cargadas y subagentes ejecutados realmente. Si se requiere reiniciar, documentar el punto de parada sin simular cumplimiento.
- A03: lint, typecheck (aplicación/tests/configuraciones), tests y build aprobados por Testing independiente; correcciones acotadas, sin modificar funcionalidades injustificadamente.

La aprobación de Fase A no autoriza Fase B. El flujo se documenta por tarea y conserva las limitaciones que no puedan verificarse.
