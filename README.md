# Riftbound Deck Manager

Aplicación local para Windows, creada con Next.js App Router, React y TypeScript. Importa, revisa y organiza decklists de Riftbound TCG. Los mazos y el catálogo se guardan en IndexedDB mediante Dexie.js. No necesita cuentas, backend de datos ni servicios de pago.

## Instalación en Windows

Entorno de B01: **Node.js 24.22.3 LTS y npm 11.19.1**, Next.js 16.4.6, React 19.3.1 y TypeScript 5.9.3. Se necesita Microsoft Edge o Chrome actualizado. `package.json` limita Node a la rama 24 desde 24.22.3 y npm a la rama 11 desde 11.19.1; Node 20.17 ya no es el entorno admitido.

Puedes instalar Node 24 compatible o utilizar el ZIP portable oficial de [Node.js 24.22.3](https://nodejs.org/dist/v24.22.3/). Para el portable, descarga `node-v24.22.3-win-x64.zip`, verifica su SHA256 contra `SHASUMS256.txt` del mismo directorio y extráelo en `.cache/`. Actívalo solo en la sesión de PowerShell actual, sin modificar el PATH del sistema:

```powershell
$env:PATH = "$(Get-Location)\.cache\node-v24.22.3-win-x64;$env:PATH"
node --version
npm.cmd --version
```

Abre PowerShell en esta carpeta:

```powershell
npm ci
npm run dev
```

Abre **http://localhost:5173**. Si PowerShell impide ejecutar `npm.ps1`, utiliza `npm.cmd ci` y `npm.cmd run dev`.

`package-lock.json` se conserva en Git junto con `package.json`. Usa `npm ci` para instalar las versiones resueltas por el lockfile: sustituye `node_modules` y falla si ambos archivos no concuerdan, sin actualizar el lockfile. Reserva `npm install` para cambios intencionados de dependencias y revisa entonces ambos archivos. El comando documenta el procedimiento reproducible; su ejecución y los resultados de pruebas deben registrarse por separado.

La aplicación no necesita variables de entorno propias. `.env.example` documenta esta situación sin credenciales; los archivos `.env*` locales se excluyen de Git salvo esa plantilla. Nunca guardes secretos en variables `NEXT_PUBLIC_*`, porque se incluyen en el código servido al navegador. También se excluyen dependencias, recursos OCR generados, `.next`, cachés, temporales y resultados de pruebas; el código, la documentación, la configuración de agentes y el lockfile se versionan.

La instalación necesita Internet. El script `postinstall` copia el worker, los motores WASM y el idioma inglés de Tesseract a `public/ocr/`. Si instalaste con scripts desactivados, ejecuta:

```powershell
node scripts/prepare-ocr.mjs
```

Para ejecutar una compilación local:

```powershell
npm run build
npm run start
```

Detén el servidor de desarrollo con Ctrl+C antes de iniciar el servidor de producción: ambos utilizan el **mismo puerto 5173** y rechazan cambiar de puerto automáticamente para mantener el origen del almacenamiento. `npm run preview` es un alias de `npm run start`; producción necesita primero `npm run build`.

### Migración desde Vite (B01)

Antes de actualizar, exporta tu colección JSON desde **Datos y copias** y conserva el archivo fuera del navegador. Después inicia Next.js en **http://localhost:5173**, con el mismo perfil: el esquema, host y puerto deben coincidir exactamente. `https`, `127.0.0.1`, otro puerto o perfil tienen un almacenamiento distinto. B01 mantiene el nombre y las versiones del esquema Dexie; no mueve ni borra bases. La copia JSON contiene mazos, no catálogo ni imágenes. Importarla añade copias cuando ya existen sus identificadores: no es necesario reimportarla si la colección ya aparece.

Si la colección parece vacía, vuelve al origen y perfil anteriores (iniciando allí el servidor si hace falta), exporta el JSON e impórtalo en el destino. No borres los datos del sitio durante la recuperación.

`src/app/layout.tsx` conserva los metadatos, idioma, CSS y contenedor originales; `page.tsx` sirve la única ruta `/`. El envoltorio cliente carga `App` con `ssr: false` porque su árbol usa `navigator` e IndexedDB. La shell se sirve desde Next.js y los datos locales se leen únicamente en el navegador. Se conserva el límite de errores original y Strict Mode; no se han creado rutas funcionales nuevas. Los recursos OCR continúan en `public/ocr`, servidos desde `/ocr/` y generados por `postinstall`.

## Primer uso y funcionamiento sin Internet

1. Pulsa **Descargar catálogo** con conexión. Se consulta `https://api.rifthunt.com/bulk/cards` y se almacena el catálogo en una transacción de IndexedDB.
2. Importa texto o una imagen PNG, JPG o WebP. El OCR se ejecuta en un Web Worker local con el modelo inglés, correspondiente al idioma del catálogo.
3. Revisa las seis secciones: **Legend, Champion, Main Deck, Battlefields, Rune Pool y Sideboard**. Corrige cantidades, cambia cartas o muévelas de sección.
4. Indica un nombre y, opcionalmente, notas; después guarda.

Una vez descargado el catálogo, puedes desconectar Internet y seguir importando, usando OCR, buscando, editando y exportando. **El servidor local debe seguir en ejecución**: no se necesita conexión exterior, pero esta versión no instala un service worker ni se abre directamente con `file://`.

El catálogo se actualiza manualmente desde **Datos y copias**, como máximo una vez cada 24 horas, siguiendo la [guía de RiftHunt](https://rifthunt.com/api/). Una respuesta HTTP errónea, un fallo de red o un esquema inválido conservan íntegra la copia anterior. Se agrupan las impresiones por `oracle_id` y se conservan sus nombres alternativos. El catálogo incluye referencias a ilustraciones; los archivos de imagen se descargan solo al consultar los mazos visualmente.

## Formatos de importación

```text
Legend
1 Jinx, Loose Cannon

Champion
1 Jinx, Demolitionist

Main Deck
3 Get Excited!

Battlefields
1 Zaun

Rune Pool
6 Fury Rune
6 Chaos Rune

Sideboard
1 Get Excited!
```

Es un ejemplo de sintaxis, no un mazo completo ni una garantía de legalidad. También se admiten `3x Carta`, `3xCarta`, `Carta x3`, encabezados con conteos como `Main Deck (40)`, nombres de sección en español y líneas sin cantidad (se propone 1). Las líneas vacías y comentarios que comienzan por `//` se ignoran. Las demás líneas desconocidas se conservan para revisión, incluso si parecen títulos.

Puedes pegar listas con formato Markdown: `**Legend (1)**`, `**3x**Call to Glory`, `**3x Call to Glory**` o `__3x__Call to Glory`. Se retiran los marcadores de formato y las viñetas antes de leer las cantidades, conservando la línea original para la revisión. `Rune Deck (12)` se reconoce como **Rune Pool**. Un nombre mal escrito, como `Jarvaniv, Exemplar of Demacia`, queda pendiente con sugerencias del catálogo; la limpieza del formato no aplica correcciones dudosas de nombres.

También se admite que el portapapeles separe la cantidad y el nombre: una línea `3x` seguida de `Call to Glory` se importa como **3 Call to Glory**, incluso con líneas vacías entre ambas. Se conservan las dos líneas originales. Una cantidad aislada al final, antes de otra cantidad o de un encabezado queda pendiente de revisión: no se descarta ni se asocia a otra sección.

Sin encabezados se proponen secciones para Legend, Battlefield y Rune a partir de coincidencias exactas. Las demás cartas van a Main Deck: una unidad Champion puede estar allí y no se asume que sea el campeón elegido.

Solo se reconocen automáticamente nombres exactos normalizados en mayúsculas/minúsculas, espacios y puntuación tipográfica. Un nombre dudoso o ambiguo **no se sustituye automáticamente**. Las sugerencias se aplican al pulsarlas. Puedes conservar pendientes con una confirmación explícita en la revisión; se guarda el texto original. Cantidades vacías, cero, negativas o no enteras impiden guardar. Se permiten de 1 a 999 unidades por entrada.

El OCR funciona mejor con capturas nítidas de listas de texto. No identifica cartas por sus ilustraciones ni reconstruye con fiabilidad una cuadrícula de cartas. El texto extraído queda editable antes de la revisión. Límites: 20 MB y 40 megapíxeles por imagen; 120 segundos por operación, con cancelación.

## Biblioteca y copias de seguridad

- Buscar por nombre, leyenda o notas y ordenar por modificación o nombre.
- Editar, duplicar, eliminar con confirmación y exportar cada mazo como `.txt`.
- **Ver** abre un mazo sin modificarlo. Alterna entre **Vista visual** (ilustraciones, cantidades y ampliación al pulsar cada carta) y **Lista escrita** (texto seleccionable, copiar al portapapeles y descargar TXT). Ambas conservan las seis secciones. **Editar mazo** abre la revisión habitual.
- **Datos y copias → Exportar colección JSON** incluye todos los mazos, sus secciones, nombres, identificadores, notas, texto original y fechas.
- **Importar colección JSON** valida el archivo completo antes de escribir, muestra cuántos mazos se añadirán y realiza una transacción atómica. Si un identificador ya existe, crea una copia con otro identificador y el sufijo `(importado)`. Nunca reemplaza la colección existente.
- Las copias tienen `format: "riftbound-deck-manager"` y `version: 1`. Se rechazan versiones desconocidas, datos inválidos e identificadores repetidos dentro del mismo archivo. Límite de archivo: 25 MB. El catálogo y las imágenes no forman parte del backup; se descargan por separado.

### Ilustraciones y modo sin conexión

Si ya tenías el catálogo de la versión anterior, abre **Ver → Cargar catálogo con imágenes** una vez. Esta migración permite una actualización excepcional aunque aún no hayan pasado 24 horas; después se mantiene el límite habitual. Los mazos existentes se conservan.

La vista visual descarga progresivamente las imágenes visibles y guarda sus blobs en la tabla `images` de IndexedDB. Cuando el catálogo contiene `printing_id`, consulta los detalles de esa impresión para usar la imagen normal de RiftHunt, que permite descargas CORS. Las consultas se limitan a las cartas del mazo, con dos descargas simultáneas y una pausa entre ellas; no se recorre todo el catálogo. Las descargas repetidas se comparten y las imágenes guardadas se leen sin red.

**Guardar imágenes sin conexión** prepara todas las ilustraciones disponibles del mazo y muestra el número guardado y los fallos, si los hay. Hazlo con Internet antes de desconectarte. Las cartas desconocidas o sin imagen muestran su nombre y un marcador. Si el proveedor solo permite mostrar una imagen online o el navegador no permite guardarla, no se considera disponible sin conexión. Una ilustración corresponde a una impresión representativa de la carta; este MVP no incluye selección de artes alternativas.

IndexedDB conserva los datos al cerrar y volver a abrir el navegador. Usa siempre **el mismo perfil y http://localhost:5173**: `127.0.0.1`, otro puerto u otro navegador tienen un almacenamiento diferente. No uses navegación privada para tu colección habitual.

Puedes solicitar almacenamiento persistente en **Datos y copias**. El navegador decide si lo concede. Ningún almacenamiento web garantiza sobrevivir al borrado manual de datos, la eliminación del perfil o un fallo del disco: conserva copias JSON fuera del navegador.

## Organización y futura integración con Tauri

```text
src/
  app/              Shell App Router y límite de ejecución en navegador
  components/       Importación, revisión, visor visual/texto y confirmaciones
  models/types.ts   Cartas, mazos, secciones y versión del backup
  services/
    database.ts     Esquema Dexie versionado
    catalog.ts      Adaptador RiftHunt, coincidencias y sugerencias
    images.ts       Descargas limitadas y caché de ilustraciones en IndexedDB
    parser.ts       Interpretación de decklists y comprobación de tipos
    decks.ts        Repositorio de mazos
    backup.ts       Validación, restauración y exportaciones
    ocr.ts          Worker local de Tesseract
  App.tsx           Navegación y coordinación de pantallas
  styles.css        Tema oscuro y diseño responsive
scripts/
  prepare-ocr.mjs    Preparación de los recursos OCR locales
tests/
  core.test.ts      Parser, catálogo, persistencia y backups
  ocr.test.ts       Cancelación, timeout y validación de imágenes
  images.test.ts    Caché, referencias de imágenes y migración de IndexedDB
  e2e/app.spec.ts   Flujos reales en Edge y OCR sin red externa
  e2e/viewer.spec.ts Vistas, ampliación, copia, modo offline y datos sin cambios
```

Los modelos y los servicios no dependen de React. Esta versión utiliza un servidor Next.js local y genera `.next`; ya no genera el `dist` de Vite. Una futura integración con Tauri necesitará evaluar su empaquetado y servidor o exportación estática. La lógica de importación, validación y backups se conserva. Quedan para esa fase la configuración de Tauri/WebView2, los permisos de red y CSP del worker/WASM, y la integración opcional de archivos nativos.

IndexedDB en WebView2 pertenece a un origen/perfil distinto al navegador. La migración inicial a escritorio se realizará exportando e importando JSON; los datos del navegador no aparecen automáticamente en Tauri. No hay código de Tauri ni backend remoto en este MVP.

## Verificación

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

`lint` comprueba JavaScript, TypeScript y hooks de React en el código, las pruebas, los scripts y las configuraciones. `typecheck` comprueba la aplicación en modo estricto y, mediante `tsconfig.tooling.json`, las pruebas unitarias y E2E, los scripts y las configuraciones. Estos controles no ejecutan las pruebas de navegador; para ello se usa `test:e2e`.

ESLint 10.15.0, TypeScript ESLint 8.74.0 y React Hooks 7.1.1 sustituyen las herramientas anteriores, conservando las reglas de hooks existentes. Se elimina el override transitorio de `minimatch`. TypeScript 5.9.3 se mantiene dentro del rango compatible del parser (`>=4.8.4 <6.1.0`), sin adoptar TypeScript 7. Next.js requiere Node >=20.9 y ESLint 10 requiere ^20.19, ^22.13 o >=24; el entorno Node 24 satisface ambos. Referencias oficiales: [instalación Next.js](https://nextjs.org/docs/app/getting-started/installation), [soporte Next.js](https://nextjs.org/support-policy), [Node LTS](https://nodejs.org/en/about/previous-releases), [React](https://react.dev/versions), [ESLint 10](https://eslint.org/docs/latest/use/migrate-to-10.0.0) y [compatibilidad TypeScript ESLint](https://typescript-eslint.io/users/dependency-versions/).

`typecheck` genera primero los tipos de rutas con `next typegen`, por lo que también funciona antes de la primera compilación. Vite deja de ser el servidor y compilador de la aplicación; puede seguir apareciendo como dependencia interna de Vitest.

Para verificar el servidor de producción con los mismos tests E2E y perfiles aislados:

```powershell
npm run build
npm run test:e2e
```

Playwright ejecuta siempre el artefacto creado previamente por `next build` mediante `next start`; no existe una caída silenciosa al servidor de desarrollo. Inicia su propio servidor y falla si el puerto ya está ocupado, por lo que nunca reutiliza una aplicación abierta con datos personales.

Las pruebas de navegador usan el Chromium administrado por Playwright, en modo headless, sin depender de Edge ni de un navegador preinstalado. Instálalo una vez con `npx playwright install chromium`; en Linux limpio usa `npx playwright install --with-deps chromium`. Playwright inicia y detiene el servidor automáticamente cuando no existe uno en el puerto 5173. Las pruebas utilizan contextos temporales y no alteran tu perfil habitual.

El workflow `.github/workflows/ci.yml` reproduce en Linux la instalación con `npm ci`, lint, typecheck, unitarios, build, Supabase local con migraciones/seed y pgTAP, y ambos recorridos E2E de producción: autenticado y modo local. Solo usa la URL y clave publicable generadas por la pila Supabase local; no necesita secretos de GitHub ni proyectos remotos. Ante un fallo conserva durante siete días el informe HTML y capturas PNG sintéticas, pero no trazas, vídeos, variables de entorno, cookies, logs ni volcados de base de datos.

Se verifican el parser y sus casos ambiguos, la conservación del catálogo ante errores, las copias JSON, la persistencia tras recargar, las operaciones de biblioteca y el OCR con una imagen generada en un canvas, bloqueando peticiones fuera de localhost. Las capturas de las pruebas quedan en `test-results/`.

Este MVP no implementa estadísticas, metajuego, seguimiento de partidas, autenticación, sincronización ni un validador completo de reglas de construcción o legalidad competitiva.

Referencias: [RiftHunt API](https://rifthunt.com/api/), [Dexie + React](https://dexie.org/docs/Tutorial/React) y [Tesseract.js API](https://github.com/naptha/tesseract.js/blob/master/docs/api.md). Riftbound y las cartas pertenecen a sus respectivos titulares; esta herramienta no está afiliada a Riot Games.
