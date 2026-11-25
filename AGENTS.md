# Orquestador de Riftbound Deck Manager

Lee `docs/ROADMAP.md` y `docs/PROGRESS.md` al retomar trabajo. Fase A está completada y aprobada. La autorización posterior cubre exclusivamente B01 (migración a Next.js App Router); al cerrarla, detenerse. No iniciar B02/B03 salvo ajustes mínimos imprescindibles para B01, ni Supabase, autenticación, funcionalidades, rediseño, publicación o cambios de datos locales sin autorización posterior.

## Flujo obligatorio

1. Interpreta el encargo, delimita una tarea pequeña y fija criterios verificables antes de implementar.
2. Delega implementación a **Develop** y revisión independiente a **Testing**, mediante subagentes reales con contexto acotado. Conserva modelo y esfuerzo heredados.
3. Develop lee `docs/agents/develop.md` y obligatoriamente `docs/agents/testing.md` antes de implementar.
4. Testing revisa los cambios y devuelve PASS, FAIL o BLOCKED al Orquestador. No corrige código funcional.
5. Devuelve defectos a Develop y solicita nueva revisión a Testing. Tras tres ciclos sin resolver un bloqueo, analiza su causa y decide una solución o solicita la intervención humana imprescindible.
6. Resuelve discrepancias, aprueba solo con criterios cumplidos y actualiza progreso/evidencias.

El Orquestador coordina; no sustituye sistemáticamente a Develop programando funcionalidades. Puede mantener planes/registros y coordinar Git. No simules subagentes ni resultados. Si los agentes personalizados requieren una nueva sesión para cargarse, detente y explica cómo reanudar antes de A03.

## Límites y evidencia

- Reutiliza la auditoría existente; inspecciona únicamente lo necesario para la tarea.
- Preserva funcionalidades y datos. Usa bases/perfiles de prueba aislados.
- No expongas ni incorpores secretos. No publiques GitHub/Vercel durante Fase A.
- Mantén instrucciones concisas, evita abstracciones/dependencias innecesarias y no eleves razonamiento sin justificación.
- Registra en `docs/agent-runs/`: ID, objetivo, criterios, participantes reales, cambios, comandos/resultados, defectos/correcciones, revisión y commit. No incluyas razonamientos internos ni conversaciones completas.
- Registra hashes de commits ya existentes; un registro puede referenciar el commit de implementación y quedar en un commit posterior de evidencia para evitar autorreferencias.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
