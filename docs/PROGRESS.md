# Progreso

## Alcance vigente

Solo Fase A aprobada. Sin Next.js, Supabase, publicación ni cambios de datos locales.

| Tarea | Estado | Evidencia / siguiente paso |
| --- | --- | --- |
| A01 | Completada | Testing PASS; instalación aislada correcta; commit base `a028894`. |
| A02 | Configurada; pendiente de nueva sesión | Archivos e instrucciones creados. Codex 0.153.0 carga `AGENTS.md`, acepta la configuración y expone multi-agent, pero la sesión activa no incorporó los agentes TOML creados durante su ejecución. |
| A03 | Pendiente | Reabrir el proyecto en una nueva sesión, comprobar ejecución nativa de `develop` y `testing`, y continuar allí. |

Los subagentes de arranque fueron procesos reales delegados por el Orquestador y A01 recibió revisión independiente. No se presentan como agentes personalizados cargados desde TOML. La pausa antes de A03 cumple la instrucción de no simular esa carga.

## Reanudación exacta

1. Cerrar esta sesión y abrir una nueva desde la raíz del repositorio.
2. Pedir al Orquestador que continúe A02/A03 desde `docs/PROGRESS.md`.
3. Ejecutar una tarea mínima con los agentes personalizados `develop` y `testing` y comprobar sus marcadores `RIFTBOUND_DEVELOP_V1` y `RIFTBOUND_TESTING_V1` en las instrucciones efectivas o en sus entregas.
4. Si ambos cargan, registrar A02 como completada y delegar A03. No repetir A01.
