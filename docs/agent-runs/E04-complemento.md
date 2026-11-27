# E04 — complemento de títulos y nombre de mazo

- ID: E04-complemento-2026-11-27
- Objetivo: retirar puntos finales decorativos de encabezados principales y validar el nombre al guardar sin deshabilitar el botón.
- Criterios: mensaje exacto bajo el campo, borde de error, foco, limpieza al escribir un nombre válido; validaciones y anti-duplicado conservados; alcance común a nuevo/importar/editar.
- Participantes: Orquestador; Develop; Testing independiente.
- Implementación: `f1fd12a`, `ad0bcf6`, `e9d9031`, `214f6ec`.
- Cambios: `src/App.tsx`, `src/components/DeckEditor.tsx`, `src/styles.css`, `tests/e2e/app.spec.ts`.
- Verificación Testing: PASS final sobre `214f6ec`; regresión focalizada 1 passed; `npm run lint`, `npm run typecheck` y `npm run build` PASS; `git diff --check` PASS.
- Defectos/correcciones: faltaba borde visual (`ad0bcf6`); selector E2E corrupto (`e9d9031`); fixture sin catálogo válido (`214f6ec`).
- Despliegue: pendiente de publicar la revisión protegida; no se modificó autenticación ni datos.
