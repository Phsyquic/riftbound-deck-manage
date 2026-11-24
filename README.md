# Riftbound Deck Manager

Aplicación local para Windows, creada con React, TypeScript y Vite. Importa, revisa y organiza decklists de Riftbound TCG. Los mazos y el catálogo se guardan en IndexedDB mediante Dexie.js. No necesita cuentas, backend ni servicios de pago.

## Instalación en Windows

Entorno observado para esta base: **Node.js 20.17.0 y npm 10.8.2** (comprobados con `node --version` y `npm --version`). Se necesita Microsoft Edge o Chrome actualizado. Estas versiones documentan el entorno existente; no equivalen a recomendar Node 20 para instalaciones futuras ni a haber validado todas las versiones posteriores. La adopción de una LTS con soporte vigente queda pendiente de verificar con instalación limpia, pruebas y compilación.

Abre PowerShell en esta carpeta:

```powershell
npm ci
npm run dev
```

Abre **http://localhost:5173**. Si PowerShell impide ejecutar `npm.ps1`, utiliza `npm.cmd ci` y `npm.cmd run dev`.

`package-lock.json` se conserva en Git junto con `package.json`. Usa `npm ci` para instalar las versiones resueltas por el lockfile: sustituye `node_modules` y falla si ambos archivos no concuerdan, sin actualizar el lockfile. Reserva `npm install` para cambios intencionados de dependencias y revisa entonces ambos archivos. El comando documenta el procedimiento reproducible; su ejecución y los resultados de pruebas deben registrarse por separado.

La aplicación no necesita variables de entorno propias. `.env.example` documenta esta situación sin credenciales; los archivos `.env*` locales se excluyen de Git salvo esa plantilla. Nunca guardes secretos en variables `VITE_*`, porque se incluyen en el código servido al navegador. También se excluyen dependencias, recursos OCR generados, cachés, temporales y resultados de pruebas; el código, la documentación, la configuración de agentes y el lockfile se versionan.

La instalación necesita Internet. El script `postinstall` copia el worker, los motores WASM y el idioma inglés de Tesseract a `public/ocr/`. Si instalaste con scripts desactivados, ejecuta:

```powershell
node scripts/prepare-ocr.mjs
```

Para ejecutar una compilación local:

```powershell
npm run build
npm run preview
```

Detén el servidor de desarrollo con Ctrl+C antes de iniciar la vista de producción: ambos utilizan el **mismo puerto 5173** y rechazan cambiar de puerto automáticamente para mantener el origen del almacenamiento.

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

Los modelos y los servicios no dependen de React. `base: './'` genera recursos relativos y los archivos OCR se incluyen en `dist`. Para Tauri, el frontend puede apuntar a `dist` y utilizar `npm run dev` en desarrollo; la lógica de importación, validación y backups se reutiliza. Quedan para esa fase la configuración de Tauri/WebView2, los permisos de red y CSP del worker/WASM, y la integración opcional de archivos nativos.

IndexedDB en WebView2 pertenece a un origen/perfil distinto al navegador. La migración inicial a escritorio se realizará exportando e importando JSON; los datos del navegador no aparecen automáticamente en Tauri. No hay código de Tauri ni backend remoto en este MVP.

## Verificación

```powershell
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

`lint` comprueba JavaScript, TypeScript y hooks de React en el código, las pruebas, los scripts y las configuraciones. `typecheck` comprueba la aplicación en modo estricto y, mediante `tsconfig.tooling.json`, las pruebas unitarias y E2E, los scripts y las configuraciones. Estos controles no ejecutan las pruebas de navegador; para ello se usa `test:e2e`.

Para conservar compatibilidad con Node 20.17, las herramientas de lint tienen versiones fijadas. El override de `@typescript-eslint/typescript-estree@8.48.0` limita su dependencia `minimatch` a `11.0.1`, que corrige [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249). Se verificó la integración utilizada por el parser (`allowDefaultProject`, con coincidencias y rechazos). Revisa este override al actualizar TypeScript ESLint o Node; no se aplica a otras dependencias. ESLint 9 está fuera de soporte y deberá revisarse junto con el entorno.

Las pruebas de navegador usan Microsoft Edge instalado en Windows, en modo headless. Playwright inicia y detiene el servidor automáticamente cuando no existe uno en el puerto 5173. Las pruebas utilizan contextos temporales y no alteran tu perfil habitual.

Se verifican el parser y sus casos ambiguos, la conservación del catálogo ante errores, las copias JSON, la persistencia tras recargar, las operaciones de biblioteca y el OCR con una imagen generada en un canvas, bloqueando peticiones fuera de localhost. Las capturas de las pruebas quedan en `test-results/`.

Este MVP no implementa estadísticas, metajuego, seguimiento de partidas, autenticación, sincronización ni un validador completo de reglas de construcción o legalidad competitiva.

Referencias: [RiftHunt API](https://rifthunt.com/api/), [Dexie + React](https://dexie.org/docs/Tutorial/React) y [Tesseract.js API](https://github.com/naptha/tesseract.js/blob/master/docs/api.md). Riftbound y las cartas pertenecen a sus respectivos titulares; esta herramienta no está afiliada a Riot Games.
