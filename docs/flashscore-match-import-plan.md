# Plan de importación de partidos y estadísticas de Flashscore

## Objetivo

Usar un JSON por partido como fuente original para crear o actualizar el partido,
sus estadísticas por equipo y las estadísticas de sus jugadores. La importación
debe ser idempotente: procesar varias veces el mismo `eventId` no puede duplicar
partidos ni estadísticas.

Las estadísticas agregadas de los equipos se calcularán desde los partidos
guardados. No se acumularán manualmente durante cada importación.

## Datos que captura la extensión

La extensión funciona sobre las pestañas renderizadas de Flashscore y combina las
capturas en un único JSON por `eventId`. Las capturas se conservan localmente en
`chrome.storage.local`; volver a capturar una pestaña actualiza sus datos sin
duplicar períodos, jugadores ni métricas.

### Uso

1. Abrir cualquier vista del partido y pulsar **Extraer todo y descargar JSON**.
2. La extensión recorre automáticamente `Resumen`, `Alineaciones`, los períodos
   `general`, `1er-tiempo` y `2do-tiempo` de `Estadísticas`, y la categoría
   `principales` de `Estadísticas de jugador`.
3. El proceso espera a que cada tabla termine de cargar, combina las seis vistas
   y muestra su progreso. No hay que cambiar las pestañas manualmente.
4. Al completar las cinco capturas obligatorias descarga una sola vez
   `flashscore-<eventId>-completo.json` y restaura la URL original del partido.

Solo se captura la categoría `principales` de jugadores; no se visitan las
categorías de remates, ataque, pases, defensa, paradas ni general. Las
alineaciones son opcionales: si todavía no están publicadas se omite esa vista y
el resto continúa. El proceso continúa en segundo plano si se cierra el popup.
Si una vista obligatoria falla, el error indica la captura que no pudo
completarse y no se descarga un JSON marcado como completo.

El marcador del primer tiempo se obtiene de `summary.periods`. Las estadísticas
de equipos por mitades se capturan automáticamente en `1er-tiempo` y
`2do-tiempo`.

### Resumen

- Liga: nombre, slug y URL de la competición.
- Equipos local y visitante: nombre, slug, ID externo y escudo.
- Marcador y estado.
- Fecha y hora local mostradas por Flashscore.
- Árbitro y país.
- Estadio y ciudad.
- Incidentes: período, minuto, equipo, tipo, descripción y jugadores.

La fecha conserva el texto original y un valor local normalizado. La importación
usa `America/Caracas` por defecto; `--timezone` permite indicar otra zona si la
captura se hizo con una configuración horaria distinta.

### Alineaciones

- Formación de cada equipo cuando está disponible.
- Titulares, suplentes y ausentes con ID externo y nombre mostrado.
- Número de camiseta, capitán, portero y orden de aparición.
- Ausencias normalizadas como `INJURY`, `SUSPENSION`, `ILLNESS`, `OTHER` o
  `UNKNOWN`, conservando además el texto original de Flashscore.
- No se guardan las banderas de nacionalidad como fotografías ni se incluyen
  entrenadores como jugadores.

El bloque `lineups` se importa en modelos separados de `MatchPlayer`. Si no está
presente, las alineaciones anteriores se conservan; si solo incluye un equipo,
el otro no se modifica.

### Cuotas finales

- El scraper descubre los mercados y períodos enlazados por Flashscore, sin
  generar combinaciones que no estén publicadas.
- Guarda 1X2, totales, hándicaps, ambos marcan, doble oportunidad, empate no
  válido, marcador correcto, Descanso/Final y Par/Impar cuando estén disponibles.
- Cada mercado se identifica por tipo, período y línea. Las líneas se conservan
  como texto para admitir hándicaps compuestos como `-0.5, -1`.
- Cada casa tiene un `externalId` estable. Cada cuota conserva opción, valor,
  estado `ACTIVE` o `WITHDRAWN` y `capturedAt`.
- Solo se guarda una captura final por mercado; reimportar reemplaza ese alcance
  sin crear un histórico de movimientos.

### Estadísticas del partido

- Período visible: general, primer tiempo o segundo tiempo.
- Secciones y nombres de las métricas.
- Valores de local y visitante.
- Valores numéricos, porcentajes, completados e intentos.
- Una lista cerrada de 19 métricas útiles; el resto se descarta antes de generar
  el JSON.

Las repeticiones entre `Estadísticas principales` y las secciones específicas se
eliminan por `key`. Si dos filas con la misma clave tienen valores distintos, la
captura debe rechazarse para no guardar una inconsistencia silenciosamente.

### Estadísticas de jugadores

- ID externo, nombre, posición y fotografía.
- Equipo y condición de local o visitante.
- Métricas visibles con sus códigos estables de Flashscore.
- Remates, xG, pases, toques, regates, duelos y demás columnas visibles.
- `FS_RATING` se excluye siempre, incluso de capturas guardadas por versiones
  anteriores de la extensión.
- Valores compuestos como `38/39 (97%)` separados en completados, intentos y
  porcentaje.

Los jugadores se combinan por ID externo y sus métricas por código. Cambiar de
categoría no vuelve a crear el jugador ni repite columnas ya capturadas; solo
añade o actualiza sus estadísticas.

## Formato lógico del JSON

```text
source / schemaVersion / eventId / url / extractedAt
league.name / league.slug / league.url
teams.home / teams.away
score / status / round
summary.matchInfo
summary.incidents
statistics[period].sections
lineups.home / lineups.away / players[]
oddsMarkets[].options / quotes / bookmaker / capturedAt
playerStatistics.players[].statistics[metricKey]
playerStatistics.totalPlayers
```

El archivo descargado conserva las capturas disponibles. La importación debe
exigir `eventId`, equipos, marcador, estado y fecha; los demás bloques son
opcionales para admitir tanto un JSON completo como uno que solo contenga
estadísticas de jugadores.

## Inventario del JSON final analizado

El archivo de referencia contiene un partido, dos equipos y el bloque
`playerStatistics` con 32 jugadores. La categoría `principales` aporta siete
métricas por jugador: `SHOTS_TOTAL`, `EXPECTED_GOALS`, `PASSES_ACCURATE`,
`TOUCHES_TOTAL`, `TOUCHES_BOX_OPPOSITE`, `DRIBBLES_WON` y `DUELS_TOTAL`. Esto
produce 224 valores de jugador, incluidos los valores ausentes con `value` nulo.

Este JSON concreto **no contiene `summary` ni `statistics` de equipos**. Por
tanto, árbitro, estadio, incidentes y estadísticas de equipos no se importarán
desde este archivo, aunque el importador los aceptará cuando aparezcan en otras
capturas.

### Correspondencia de campos

| JSON                            | Destino                                         | Decisión                                                  |
| ------------------------------- | ----------------------------------------------- | --------------------------------------------------------- |
| `league.name` / `slug`          | Resolución de `League`                          | Buscar por slug, ID externo o nombre normalizado.         |
| `eventId`                       | `Match.externalId`                              | Ya existe; clave del upsert.                              |
| `score.home` / `score.away`     | `Match.homeScore` / `awayScore`                 | Ya existen. Validar contra `score.raw`.                   |
| `status`                        | `Match.status`                                  | Ya existe; `Finalizado` se convierte a `FINISHED`.        |
| `status` original               | No se persiste por separado                     | Se utiliza para normalizar `Match.status`.                |
| `startTime.local`               | `Match.kickoff`                                 | Convertir a UTC con la zona horaria indicada.             |
| `startTime.raw`                 | No se persiste por separado                     | `startTime.local` contiene el valor normalizado.          |
| `source`                        | Validación                                      | Debe ser `flashscore`.                                    |
| `url`                           | Validación                                      | Identifica la captura de origen.                          |
| `schemaVersion`                 | Validación                                      | Debe ser una versión compatible.                          |
| `extractedAt`                   | Validación                                      | Fecha general de la captura; no se persiste por separado. |
| `teams.*.externalId`            | `Team.externalId`                               | Ya existe; resolver antes de crear relaciones.            |
| `teams.*.name`                  | `Team.name`                                     | Actualizar solo la entidad resuelta.                      |
| `teams.*.slug`                  | Resolución de `Team`                            | Respaldar la búsqueda sin cambiar el slug interno.        |
| `teams.*.logo`                  | No se guarda directamente                       | Conservar el escudo local; la URL externa solo es fuente. |
| `summary.periods[FIRST_HALF]`   | `Match.homeHalfTimeScore` / `awayHalfTimeScore` | Marcador parcial del primer tiempo.                       |
| `players[]`                     | `Player` + `MatchPlayer`                        | Modelos nuevos para identidad y participación.            |
| `players[].statistics`          | `MatchPlayerStatistic`                          | Modelo nuevo, una fila por métrica.                       |
| `playerStatistics.totalPlayers` | Conteo de `MatchPlayer`                         | No duplicar como columna; validar que coincida con 32.    |

## Modelo de base de datos

### Campos que se añaden a los modelos existentes

En `Match` se añaden las relaciones nuevas:

```prisma
players        MatchPlayer[]
statistics     MatchStatistic[]
```

`Match.externalId`, `kickoff`, `status`, `homeScore`, `awayScore`, `homeTeamId`
y `awayTeamId` se reutilizan. `leagueId` se resuelve desde el bloque `league` o
`--league`; `season` se calcula desde la fecha local o se indica con `--season`.
`homeHalfTimeScore` y `awayHalfTimeScore` guardan el marcador de `FIRST_HALF`
cuando el resumen incluye períodos.

En `Team` se añade:

```prisma
matchPlayers MatchPlayer[]
```

Cuando exista `summary`, se añadirán también `refereeName`, `refereeCountry`,
`venueName` y `venueCity` a `Match`. No hacen falta entidades `Referee` o `Venue`
para la primera versión.

### Player

Guarda únicamente la identidad reutilizable del jugador. La posición, el equipo
y la fotografía pertenecen a su participación en un partido porque pueden
cambiar con el tiempo.

```prisma
model Player {
  id           String        @id @default(uuid())
  externalId   String        @unique
  name         String
  matchPlayers MatchPlayer[]
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt
}
```

### MatchPlayer y MatchTeamSide

`MatchPlayer` representa la participación del jugador en el partido. La
restricción única evita duplicarlo al reimportar o al capturar otra categoría.

```prisma
enum MatchTeamSide {
  HOME
  AWAY
}

model MatchPlayer {
  id         String        @id @default(uuid())
  matchId    String
  playerId   String
  teamId     String
  side       MatchTeamSide
  position   String?
  photo      String?
  match      Match         @relation(fields: [matchId], references: [id], onDelete: Cascade)
  player     Player        @relation(fields: [playerId], references: [id], onDelete: Restrict)
  team       Team          @relation(fields: [teamId], references: [id], onDelete: Restrict)
  statistics MatchPlayerStatistic[]
  createdAt  DateTime      @default(now())
  updatedAt  DateTime      @updatedAt

  @@unique([matchId, playerId])
  @@index([playerId])
  @@index([teamId])
}
```

El importador debe comprobar que `team.externalId` y `side` correspondan al
equipo local o visitante del partido; no debe crear una participación con un
equipo ajeno al encuentro.

### MatchLineup y MatchLineupPlayer

`MatchLineup` guarda `matchId`, `teamId`, `side`, `formation` y `extractedAt`,
con una restricción única por partido y equipo. `MatchLineupPlayer` guarda cada
titular, suplente o ausente con su `playerId`, dorsal, capitanía, condición de
portero, orden y datos de ausencia. Su restricción única es
`[lineupId, playerId]`.

Las relaciones usan cascada desde el partido y la alineación. Al reimportar un
equipo se actualiza su cabecera y se reemplazan únicamente sus integrantes; las
participaciones y estadísticas de `MatchPlayer` no se eliminan.

### Bookmaker, MatchOddsSnapshot y MatchOddsQuote

`Bookmaker` conserva la identidad reutilizable de cada casa. `MatchMarketOption`
define las opciones, mientras `MatchOddsSnapshot` guarda una única captura final
por `MatchMarket` y `MatchOddsQuote` relaciona captura, casa y opción con su
valor y estado. La API incluye esa captura como `markets[].oddsSnapshot`.

### MatchPlayerStatistic

Una fila por participación y métrica. `period` queda en `FULL_TIME` porque el
JSON final de jugadores no incluye períodos, pero permite ampliarlo después.

```prisma
model MatchPlayerStatistic {
  id            String      @id @default(uuid())
  matchPlayerId String
  key           String
  name          String
  period        String      @default("FULL_TIME")
  value         Decimal?    @db.Decimal(10, 4)
  completed     Int?
  attempts      Int?
  matchPlayer   MatchPlayer @relation(fields: [matchPlayerId], references: [id], onDelete: Cascade)
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  @@unique([matchPlayerId, key, period])
  @@index([key])
}
```

Un valor ausente (`-`) se representa con `value`, `completed` y `attempts` nulos; no
se convierte en cero. Los porcentajes conservan simultáneamente `value`, `completed`
y `attempts`.

### MatchStatistic para capturas que incluyan `statistics`

Un registro por partido, equipo, métrica y período:

```prisma
model MatchStatistic {
  id         String   @id @default(uuid())
  matchId    String
  teamId     String
  key        String
  name       String
  section    String
  period     String   @default("FULL_TIME")
  value      Decimal? @db.Decimal(10, 4)
  completed  Int?
  attempts   Int?
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt

  match Match @relation(fields: [matchId], references: [id], onDelete: Cascade)
  team  Team  @relation(fields: [teamId], references: [id], onDelete: Cascade)

  @@unique([matchId, teamId, key, period])
  @@index([teamId, key])
}
```

También se añadirá `matchStatistics MatchStatistic[]` a `Team`. Este modelo no
generará registros al importar el JSON de referencia porque ese bloque está
ausente.

### MatchIncident para capturas que incluyan `summary.incidents`

Guarda minuto, minuto añadido, período, equipo, tipo y descripción. La relación
`MatchIncidentPlayer` permite varios jugadores por incidente y distingue `MAIN`,
`ASSIST`, `IN` y `OUT`; así una sustitución conserva quién entra y quién sale.

```prisma
model MatchIncident {
  id          String                @id @default(uuid())
  matchId     String
  teamId      String?
  minute      Int?
  addedMinute Int?
  period      String
  type        String
  description String?
  match       Match                 @relation(fields: [matchId], references: [id], onDelete: Cascade)
  team        Team?                 @relation(fields: [teamId], references: [id], onDelete: Cascade)
  players     MatchIncidentPlayer[]
  createdAt   DateTime              @default(now())
  updatedAt   DateTime              @updatedAt

  @@index([matchId])
  @@index([teamId])
}

model MatchIncidentPlayer {
  id         String                 @id @default(uuid())
  incidentId String
  playerId   String
  role       MatchIncidentPlayerRole
  incident   MatchIncident          @relation(fields: [incidentId], references: [id], onDelete: Cascade)
  player     Player                 @relation(fields: [playerId], references: [id], onDelete: Restrict)
  createdAt  DateTime               @default(now())

  @@unique([incidentId, playerId, role])
  @@index([playerId])
}
```

Al importar `summary`, los incidentes anteriores se reemplazan por los de la nueva
captura. Los jugadores mencionados se crean o actualizan por `externalId`.

## Resolución de entidades

El orden para equipos y jugadores será:

1. ID externo de Flashscore.
2. Slug cuando esté disponible.
3. Nombre normalizado solo como respaldo revisable.

No crear automáticamente equipos, ligas o jugadores con coincidencias ambiguas.
El importador debe informar qué entidad falta y no guardar cambios parciales.

La competición se resuelve desde `league` por slug, ID externo o nombre
normalizado; `--league` queda como respaldo. La temporada se calcula desde la fecha
local del partido con corte en julio y `--season` permite sobrescribirla. La jornada
se extrae del texto `Jornada N` de la competición y `--round` permite
sobrescribirla.

## Importador

Requisitos: aplicar las migraciones, registrar la liga y tener ambos equipos en
`Team`. Los equipos se buscan por `externalId`; si todavía no lo tienen, se puede
resolver una coincidencia única por `slug` y se guarda el ID externo. Si el slug es
distinto, se puede indicar el equipo registrado con `--home-team` o `--away-team`.
No se crean equipos ni ligas automáticamente.

```bash
pnpm flashscore:import -- ./flashscore-l8fgco7b-completo.json
```

La liga se toma del JSON, la temporada se calcula desde la fecha del partido y la
zona horaria predeterminada es `America/Caracas`. Los JSON generados antes de
incorporar `league` necesitan `--league` o una nueva exportación.

Opciones para excepciones:

- `--league`: ID, slug o ID externo de una liga existente.
- `--season`: temporada manual, por ejemplo `2026-2027`.
- `--timezone`: otra zona horaria IANA usada durante la captura.
- `--round`: sobrescribe la jornada del JSON; si ninguna fuente la incluye, una
  reimportación conserva la jornada previa.
- `--home-team` / `--away-team`: ID, slug o ID externo del equipo ya registrado;
  permiten vincularlo manualmente cuando el slug del JSON difiere.

`pnpm flashscore:import -- --help` muestra el uso. Los escudos locales no se
sobrescriben con URLs externas. Los bloques ausentes no borran datos importados
anteriormente; los bloques presentes reemplazan su alcance para admitir
correcciones sin duplicados. Si `summary` está presente, también se reemplazan sus
incidentes y se vinculan los jugadores correspondientes.

Flujo:

1. Validar el JSON con Zod y exigir los datos base del partido y sus equipos.
2. Comprobar `source`, `schemaVersion`, `eventId` y la coherencia del marcador.
3. Resolver la liga desde el JSON, calcular la temporada con corte en julio y usar
   `America/Caracas` salvo que se indiquen overrides; la jornada se toma del JSON
   cuando Flashscore la publica.
4. Resolver ambos equipos por `externalId` antes de modificar datos.
5. Crear o actualizar `Match` por `externalId`.
6. Si existe `statistics`, deduplicar y reemplazar las métricas del mismo período.
7. Si existe `playerStatistics`, hacer upsert de `Player` por `externalId` y de
   `MatchPlayer` por partido y jugador.
8. Guardar las métricas por `matchPlayerId`, `key` y `period`.
9. Si existe `lineups`, guardar las alineaciones separadamente de las
   participaciones y estadísticas.
10. Si existe `oddsMarkets`, reemplazar los mercados del partido y guardar sus
    capturas finales, casas, opciones y cuotas.
11. Si existe `summary`, guardar árbitro, estadio, marcador del primer tiempo e
    incidentes, incluidos sus jugadores.
12. Ejecutar todo en una transacción y validar `totalPlayers` antes de confirmar.
13. En reimportaciones, reemplazar los datos derivados del mismo alcance para
    admitir correcciones sin conservar métricas obsoletas.

## Estadísticas agregadas de equipos

Para xG, remates, córneres y métricas similares:

```text
media por partido = SUM(value) / cantidad de partidos
```

Para pases, centros, entradas y métricas con intentos:

```text
porcentaje agregado = SUM(completed) / SUM(attempts) * 100
```

No promediar directamente porcentajes con distintos volúmenes de intentos. La
posesión sí se calcula como promedio por partido. Los filtros deben permitir
temporada, competición, período y cantidad de partidos recientes.

El marcador importado también alimenta la forma: Real Madrid 5-1 PSV representa
una victoria para Real Madrid y una derrota para PSV.

## Verificación

Con el JSON final de referencia `6PURSlmI`, que contiene datos base y la
categoría principal de jugadores:

- Se crea o actualiza un `Match` y se resuelven sus dos `Team` sin duplicarlos.
- Se obtienen 32 `Player`, 32 `MatchPlayer` y 224 `MatchPlayerStatistic`.
- Reimportar no incrementa ninguna de esas cantidades.
- Las siete claves permitidas existen una sola vez por jugador.
- `FS_RATING` no se importa.
- Los valores `-` quedan nulos como valor numérico, no como cero.
- Los porcentajes con intentos conservan `value`, `completed` y `attempts`.
- Un equipo desconocido, una inconsistencia de `side` o un `totalPlayers` que no
  coincida revierte la transacción.

Para las capturas que incluyan estadísticas de equipos y resumen:

- Las 40 filas de equipos producen 34 métricas únicas y el filtro final conserva
  las 19 métricas seleccionadas por período.
- Esas métricas generan 38 registros entre ambos equipos.
- No existen claves duplicadas dentro de un equipo y período.
- Los incidentes duplicados del DOM se guardan una sola vez y conservan los roles
  `MAIN`, `ASSIST`, `IN` y `OUT` de sus jugadores.
- Un conflicto de valores revierte la transacción.
- El marcador produce la forma correcta para ambos equipos.

## Etapas

1. [x] Extensión: captura combinada de Resumen, Estadísticas y Jugadores.
2. [x] Prisma: campos y modelos para datos base, equipos, jugadores y
       estadísticas, con migración inicial de referencia y migración aplicada.
3. [x] Importador transaccional e idempotente.
4. [ ] Consultas agregadas y presentación en detalles de partido y equipo.
5. [ ] Interfaz de carga y resolución manual de entidades cuando sea necesaria.
6. [x] Scraper por lotes con alineaciones, jornada y cuotas finales por casa.
