# Especificación de legalidad de mazos Riftbound

> Estado: especificación para E06; no implementa validación.
> Versión de datos de reglas: `riftbound-standard-constructed-1v1/2026-11-23.2`.
> Consultada: 2026-11-27. Una comprobación de legalidad siempre debe guardar la
> versión y fecha efectiva usadas; nunca debe convertir un resultado anterior en
> actual al actualizar la lista de baneos.

## Alcance y fuentes normativas

El objetivo de E06 será **Standard Constructed 1v1 competitivo**, no Limited,
2v2 ni juego casual. Es el formato Constructed primario de Riftbound; el Rules
Hub declara legales todos los sets producidos actualmente y anuncia rotación de
Standard a partir de 2028. Aun sin rotación hoy, TR 601.2.a–c exige comprobar
la elegibilidad de set, equivalencia de nombre y fecha/región de lanzamiento;
la ausencia de una rotación no permite omitir esa comprobación.

Fuentes oficiales vigentes, por orden de prevalencia para esta especificación:

1. [Rules Hub](https://playriftbound.com/en-us/rules-hub/) — consultado
   2026-11-27; lista de legalidad Standard Constructed actualizada el
   2026-11-23, y enlaces a los documentos actuales.
2. [Core Rules PDF](https://cmsassets.rgpub.io/sanity/files/dsfx7636/news_live/5c7946f7c3b8c6e0faff85ab6dadc6d2e721ea94.pdf)
   — `Last Updated 2026-10-09`: CR 000 (texto de carta prevalece), CR 101–103
   (construcción), CR 132 (nombre) y CR 487–488 (1v1).
3. [Tournament Rules PDF](https://cmsassets.rgpub.io/sanity/files/dsfx7636/news_live/861752822d217edf37d9febaeaf77a7d924c1bb6.pdf)
   — Rules Hub: `last updated 2026-10-09`; reglas de Constructed, registro y
   sideboard (TR 601.1.c.1: 10 o menos) y elegibilidad de carta (TR
   601.2.a–c y 601.3). Es normativa adicional en evento competitivo.
4. [Radiance ban-list update](https://playriftbound.com/en-us/news/announcements/radiance-ban-list-updates-effective-november-23-2026/)
   — publicado 2026-11-13, efectivo 2026-11-23; corroborado contra la lista
   vigente del Rules Hub.
5. [Radiance errata](https://playriftbound.com/en-us/news/announcements/radiance-errata-updates/)
   — 2026-10-09. Las erratas alteran texto/reglas de carta, no añaden una regla
   general de construcción. El catálogo debe reflejar texto/atributos vigentes
   antes de hacer validaciones dependientes de ellos.

Si una futura carta contradice una regla, CR 002 hace prevalecer su texto. Las
excepciones de texto de carta o de addendum específico de torneo no se deben
inferir: requieren datos explícitos y versión propia.

## Contrato versionado para E06

La fuente de configuración debe ser un artefacto de datos versionado e
inmutable por revisión, p. ej. `formatId`, `rulesVersion`, `effectiveFrom`,
`sources[]`, `bannedOracleIds`, `bannedBattlefieldOracleIds`, y parámetros de
formato. El selector por defecto será:

| Campo | Valor |
| --- | --- |
| `formatId` | `standard-constructed-1v1` |
| `rulesVersion` | `2026-11-23.2` |
| `effectiveFrom` | `2026-11-23` |
| Main Deck | exactamente 40 cartas, incluido el Chosen Champion |
| Legend | exactamente 1 Champion Legend |
| Champion | exactamente 1 Chosen Champion, unidad Champion compatible |
| Rune Deck | exactamente 12 Rune cards |
| Battlefields | exactamente 3, nombres distintos |
| Sideboard | sólo si el evento lo permite: hasta 10 cartas válidas de Main Deck; sin política de evento, 0 es evaluable y >0 indeterminado |
| Copias | máximo 3 de cada nombre; Main + sideboard en conjunto |

La UI debe mostrar la fecha/versión de la evaluación y ofrecer reevaluar con
la revisión nueva. Una configuración sin fecha efectiva, fuente oficial o
identificadores estables se considera **indeterminada**, no legal.

La configuración debe incluir `sideboardAllowed: true | false | undefined`,
`eventAddendumId`, fuente y fecha efectiva. TR 601.1.c se aplica sólo a las
competiciones que permitan sideboard: si `true`, son 0–10 cartas; si `false`,
cualquier carta de sideboard es ilegal; si no está definido, un sideboard vacío
se puede evaluar pero uno con cartas es **indeterminate**, no ilegal.

La revisión actual debe registrar como sets Standard los códigos oficiales
`OGS`, `OGN`, `SFD`, `UNL`, `VEN` y `RAD`, con los intervalos/fechas oficiales
de TR 601.3 por región. Es una tabla de datos fechada, no una lista codificada
en la lógica: la declaración del Rules Hub de que todos los sets producidos son
legales no reemplaza los límites de lanzamiento regional del TR.

## Reglas evaluables

Los ejemplos suponen que todas las cartas citadas son legales y que no existe
una excepción de su texto, salvo que se indique lo contrario.

| Regla y condición | Resultado válido / inválido | Diagnóstico propuesto |
| --- | --- | --- |
| **Legend**: 1 Champion Legend (CR 103.2). Sus dominios forman la Domain Identity. | 1 Legend Champion; / ninguna, dos, o una Legend no Champion. | `El mazo debe incluir exactamente una Champion Legend.` |
| **Chosen Champion**: 1 unidad con supertipo Champion y Champion tag igual al de la Legend (CR 103.3.a). | Jinx Legend + Jinx, Rebel; / Tibbers Signature no puede ser Champion, o tag distinto. | `El Chosen Champion debe ser una unidad Champion con el tag de tu Legend.` |
| **Main Deck**: en competitivo Constructed, exactamente 40, contando el Chosen Champion (TR Constructed; CR 103.3.a y 103.3.b.1). | 39 cartas en Main + Champion separado = 40; / 40 más Champion = 41. | `El Main Deck debe tener 40 cartas contando el Chosen Champion; ahora tiene {n}.` |
| **Copias**: máximo 3 de una carta del mismo nombre; incluye el Chosen Champion (CR 103.3.b). TR aplica el límite a Main + sideboard. | Champion + 2 copias Main = 3; / Champion + 3 Main = 4. | `“{name}” suma {n} copias; el máximo es 3 contando Champion y sideboard.` |
| **Nombre y versiones**: traducciones de la misma carta cuentan como el mismo nombre; nombre incluye subtítulo (CR 132.3–132.4). | 3 Kai'Sa, Evolutionary y 3 Kai'Sa, Survivor; / una impresión inglesa y una traducida de la misma carta se suman. | `Las versiones alternativas de “{name}” cuentan juntas.` |
| **Domains**: cada Main card debe estar enteramente dentro de los dominios de la Legend; sin dominio se permite; las cartas multicolor requieren todos sus dominios (CR 103.2.b.1–b.6, 103.3.c). | Legend Fury/Calm + carta Fury/Calm o neutral; / carta Fury/Chaos. | `“{name}” requiere {domains}; la identidad de tu Legend es {identity}.` |
| **Signature**: máximo 3 Signature en total y todas con Champion tag de la Legend; no son Champion units (CR 103.3.d). | 3 Signature con tag Jinx; / 4 en total o una Signature de otro tag. | `Las Signature deben sumar como máximo 3 y coincidir con el tag de la Legend.` |
| **Runes**: exactamente 12; todas Rune y compatibles con Domain Identity (CR 103.4; TR Constructed). | 12 runes Fury para Legend Fury; / 11, 13 o Rune Chaos en identidad Fury. | `El Rune Deck debe tener 12 Runes compatibles con la identidad de dominios.` |
| **Battlefields**: exactamente 3 de nombres diferentes; respetan dominio si lo tienen (CR 103.5; TR Constructed; CR 487/488). | 3 Battlefields con nombres distintos; / 2 o dos “Zaun”. | `Debes registrar 3 Battlefields de nombres distintos.` |
| **Sideboard**: sólo en una competición que lo permita, TR 601.1.c.1 permite 10 o menos Main Deck cards. Puede incluir una Unit Champion; TR 601.1.c.4 permite intercambiar el Chosen Champion por una Champion Unit compatible de Main/sideboard. Sus copias cuentan junto al Main. Entre partidas se intercambia 1:1; Legend, Runes y Battlefields no cambian. | con addendum `allowed`, 0–10 Units/Gear/Spells o Champion compatible; / 11, Rune, Legend, Battlefield o Champion de tag/tipo no compatible. Sin política, 0 evaluable y >0 indeterminado. | `El sideboard del evento permite hasta 10 cartas válidas de Main Deck; ahora tiene {n}.` / `No se conoce si este evento permite sideboard; no se puede evaluar {n} cartas.` |
| **Elegibilidad de set e impresión**: una carta debe ser legal para el formato en la fecha y región del evento; TR 601.2.a–c y 601.3 gobiernan set, equivalencias de nombre/reimpresión, numeración normal y lanzamiento regional. La revisión actual lista OGS, OGN, SFD, UNL, VEN y RAD; el Rules Hub dice que todos los sets producidos son legales, sujeto a esas condiciones. Un collector fuera de numeración normal no es ilegal por sí mismo: no permite inferir elegibilidad desde el set y requiere set legal o equivalencia versionada. | impresión normal de set elegible, lanzada en la región antes del evento; / set no Standard o lanzamiento posterior; / collector no normal sin evidencia: indeterminado. | `No se puede usar “{name}”: su set no es elegible para este formato/evento.` / `No se puede confirmar la elegibilidad de “{name}”: falta evidencia de set legal o equivalencia de esta impresión.` |
| **Baneos/legality**: carta o Battlefield no puede figurar en la prohibición vigente del formato (CR 103.3.e; Rules Hub). | carta no baneada; / una copia de una baneada en Main, Champion, sideboard o Battlefields. | `“{name}” está prohibida en Standard Constructed desde 2026-11-23.` |

`Champion` no es una sección adicional que se excluya de todos los conteos: es
la carta elegida de la configuración de Main Deck y cuenta para sus 40 y para
el máximo de copias. La representación actual con sección `champion` deberá
normalizar esa elección antes de contar; no basta con sumar sólo `main`.

### Excepciones y límites deliberados

- Un efecto de carta puede permitir cartas fuera de Domain Identity (CR
  103.2.b.6); E06 sólo puede aceptarlo con una excepción declarada por carta y
  versión, nunca mediante coincidencia de texto libre.
- Neeko, Blending In permite elegir hasta tres Legends adicionales, distintas
  por nombre, al construir el mazo; es una elección asociada a la carta, no
  Legends adicionales de la configuración inicial. La errata vigente cambió
  “3” por “up to 3”. Este proyecto no posee ese dato estructurado: hasta que lo
  posea, no validar esas elecciones y marcar la regla como indeterminada si se
  pretende registrarlas.
- Addenda de evento pueden cambiar Battlefields legales. E06 debe poder recibir
  una lista/addendum identificada; sin ella sólo valida la lista global del
  formato. Un addendum también determina si hay sideboard y sus condiciones:
  debe estar identificado con fuente, fecha efectiva y `formatId`. Sin ese
  addendum, no se presupone el máximo de 10 ni se rechaza un sideboard positivo:
  se marca indeterminado.
- Las reglas de precon en bajo OPL y Limited no pertenecen a este formato.
  En particular, la excepción TR 601.2.d.2 para preconstruidos con baneadas a
  bajo OPL queda fuera del formato competitivo seleccionado. No se debe usar
  para declarar legal un mazo Standard competitivo.

## Prohibiciones vigentes

Para `standard-constructed-1v1/2026-11-23.1`, el Rules Hub enumera:

- Cartas: Called Shot; Ekko, Recurrent; Draven, Vanquisher; Fight or Flight;
  Scrapheap; Stealthy Pursuer; Stacked Deck; Riven, Broken Blade; Zhonya’s
  Hourglass; Stellacorn Herder; Nocturne, Horrifying; Rhasa the Sunderer;
  Brynhir Thundersong; Dazzling Aurora; Baited Hook.
- Battlefields: The Arena’s Greatest; Aspirant’s Climb; Dreaming Tree; Obelisk
  of Power; Reaver’s Row; Star Spring; Emperor’s Dais.

Esta lista es específica de Constructed sancionado 1v1. La lista 2v2 vigente
incluye además la Legend Master Yi, Wuju Bladesman y no enumera Fight or
Flight; no debe reutilizarse para 1v1. No se documenta ninguna categoría de
“restricted” (permitida con límite distinto) en el Rules Hub vigente: el
estado del conjunto de restricciones de este formato es vacío, no desconocido.

## Legalidad: estados y datos necesarios

E06 debe devolver `legal`, `illegal` o `indeterminate` y una lista estable de
violaciones/advertencias. `legal` exige identidad estable y metadatos completos
para cada regla aplicable; una carta sólo reconocida por nombre no debe pasar
como legal. `illegal` se usa cuando un hecho verificable infringe una regla,
aun si hay también datos desconocidos. `indeterminate` se usa cuando no hay
infracción comprobada pero falta información indispensable.

| Información requerida | Modelo/RiftHunt actual | Consecuencia |
| --- | --- | --- |
| identidad de carta estable para baneos/alternates | `Card.id` usa `oracle_id`; bueno para agrupar impresiones | Conservar el oracle ID y versionar la tabla de baneos por ese ID; nombres son sólo presentación. |
| tipo, supertipo, dominios | `Card.type`, `supertype`, `domains`; disponible | Permite tipo de sección y domains básicos, si el catálogo está actualizado. |
| Champion tag de Legend y Unit | ausente en `Card` | Champion compatible y Signature por tag: **indeterminate**. Añadir campo estructurado `championTags`. |
| clase Signature inequívoca | ausente; el texto no es fuente fiable | Límite/compatibilidad Signature: **indeterminate**. Añadir `isSignature` y tag. |
| nombre canónico por todas las impresiones/idiomas | se agrupa por `oracle_id`, pero sólo se conserva un `name` y aliases | Para mismas impresiones funciona; para traducciones/impresiones que tengan IDs distintos se requiere `canonicalNameId` o dato oficial de equivalencia. |
| nombre/subtítulo y tipo vigentes tras errata | `name`, `type`, `supertype`, texto de RiftHunt, sin versión/fecha de reglas | Mostrar fecha de catálogo y marcar **indeterminate** si no se puede vincular a revisión de reglas. |
| identidad y tipo del elemento `legend` de un Deck | `Deck.legend` es sólo texto, no `cardId`; sección `legend` puede coexistir | No se puede validar Legend/domains de forma fiable hasta enlazar la elección a catálogo. |
| Champion elegido y pertenencia a 40 | `DeckEntry.section === champion`, sin señal explícita de si ya se contó en Main | Normalizar una única selección y rechazar ambigüedad; sin ella, conteo **indeterminate**. |
| política de sideboard de evento | ausente | Añadir `sideboardAllowed`, `eventAddendumId`, fuente y fecha efectiva; sin política, 0 se evalúa y >0 queda **indeterminate**. |
| sideboard/sections | disponible como texto y `cardId` opcional | Validar conteo/tipo/Champion sólo para IDs reconocidos y una política de evento; entrada manual sin ID queda **indeterminate**. |
| baneos | no están en RiftHunt ni modelo | E06 necesita tabla oficial versionada `oracle_id` y reconciliación segura de nombres; sin ID, **indeterminate**, nunca “no baneada”. |
| elegibilidad TR 601.2.a–c / 601.3 | `Card` no tiene `setCode`, número de coleccionista/numeración normal, región ni fecha de lanzamiento; RiftHunt normalizado tampoco los conserva | Añadir identidad de set/printing, número de coleccionista, equivalencia oficial de reimpresión y tabla oficial versionada de sets Standard/fecha de lanzamiento por región; sin ello, la elegibilidad por formato es **indeterminate** incluso si no hay baneos. |

Los datos de usuario se deben conservar exactamente como están. E06 puede añadir
un informe derivado, nunca reescribir nombres/manuales, la importación OCR ni
los `original` de las entradas.

## Matriz mínima de pruebas y aceptación E06

| Caso | Resultado esperado |
| --- | --- |
| Configuración completa: 1 Legend, Champion compatible, 40 contando Champion, 12 Rune, 3 Battlefield únicos, 0 sideboard y datos completos | `legal`, versión de reglas visible. |
| 39 y 41 cartas contando Champion | `illegal`, mensaje de tamaño exacto con conteo. |
| Champion no Champion, tag distinto, o dos seleccionados | `illegal` cuando los datos lo prueban; ambigüedad de selección `indeterminate`. |
| Champion + 2 copias / Champion + 3 copias de igual nombre | primero válido / segundo `illegal`. |
| 2 copias Main + 2 sideboard del mismo nombre | `illegal` por 4 global. |
| carta mono/multidominio fuera de identidad, y neutral | ilegal / ilegal / permitido respectivamente. |
| cuatro Signature, Signature de tag ajeno, y datos de Signature ausentes | ilegal / ilegal / `indeterminate`. |
| 11, 12, 13 Runes; Rune fuera de identidad | ilegal / válido / ilegal; fuera de identidad ilegal. |
| 2 Battlefields, tres con duplicado, tres distintos | ilegal / ilegal / válido; aplicar ban a Battlefield. |
| evento con sideboard permitido: 0, 10, 11, 1 con Rune/Legend/Battlefield, o Champion no compatible | válido / válido / ilegal / ilegal / ilegal. |
| política de sideboard ausente: 0 y 1 carta | evaluable / `indeterminate`, con petición de addendum. |
| intercambio entre partidas de Chosen Champion por Champion compatible desde Main/sideboard | válido si coincide tipo/tag/identidad, conserva máximo global de tres y el intercambio 1:1; inválido si no. |
| cada baneo 1v1 en Main, Champion, sideboard y Battlefield | `illegal` con nombre y fecha efectiva. |
| Master Yi, Wuju Bladesman en 1v1 | no se marca baneada por la lista 2v2. |
| dos impresiones/idiomas del mismo canonical name totalizan cuatro | `illegal`; si no hay equivalencia estable, `indeterminate`. |
| set elegible lanzado en la región antes del evento; set no elegible o lanzamiento posterior | `legal` / `illegal` cuando los metadatos oficiales están presentes. |
| reimpresión de igual nombre, número de coleccionista fuera de numeración normal y lanzamiento regional de pre-release | aplicar equivalencia TR / resolver por set legal o equivalencia versionada; sin evidencia, `indeterminate` / `illegal` antes de la fecha regional; cubrir cada condición con metadatos oficiales. |
| carta sin setCode, printing/collector, equivalencia de reimpresión, fecha de lanzamiento o región verificables | `indeterminate`; nunca se infiere legalidad sólo porque el Rules Hub actual enumere sets producidos. |
| preconstruido de bajo OPL con carta baneada | fuera de alcance de este formato competitivo; no anula el baneo Standard. |
| carta con excepción explícita de dominios y sin excepción estructurada | válida sólo con excepción versionada / `indeterminate` sin ella. |
| mazo importado con texto manual no reconocido | no se altera; `indeterminate` con acción “vincula o corrige la carta”. |

Aceptación de E06: cada diagnóstico debe enlazarse a `ruleId`, fuente,
`rulesVersion`, sección/entrada afectada y valor observado; no hay falsos
`legal` por datos ausentes; las reglas de 2v2, Limited y casual no contaminan
el formato elegido; y actualizar baneos o rotación se limita a añadir una
nueva revisión de datos y sus pruebas de regresión.
