# Steik

Registro personal de apuestas deportivas. Web app mobile-first e instalable (PWA), sin tienda de aplicaciones.

## Funcionalidades previstas

- Registro de apuestas (ganadas, perdidas, pendientes, anuladas) sin ejecutarlas en ninguna casa de apuestas.
- Dashboard con balance, ROI, rendimiento y proyecciones.
- Equipos de fútbol cargados manualmente, con pestaña de favoritos.
- Próximos partidos de los equipos favoritos, con cuotas por mercado.
- Historial de apuestas.

## Requisitos

- Node.js 20+
- pnpm
- PostgreSQL

## Configuración

Crea un archivo `.env` con al menos:

```bash
DATABASE_URL="postgresql://..."
AUTH_SECRET="cambia-esto"
```

## Comandos

```bash
pnpm dev
pnpm build
pnpm lint
pnpm test:run
pnpm prisma:db:push
pnpm prisma:migrate
```

## Capturar varios partidos de Flashscore

Crea un JSON con un array de URLs; puedes copiar
`scripts/flashscore/partidos.example.json`. Después ejecuta desde la raíz:

```bash
pnpm flashscore:scrape -- ./partidos.json
```

El scraper usa Chrome mediante Puppeteer y guarda cada partido en
`output/flashscore/flashscore-<eventId>-completo.json` antes de continuar. Un
partido fallido no detiene el lote. Las alineaciones se guardan cuando están
publicadas y su ausencia no invalida el resto de la captura. También descubre
los mercados de cuotas disponibles y sus períodos, y guarda una captura final
por mercado con todas las casas, opciones y líneas.

Para guardar e importar cada partido en la misma ejecución:

```bash
pnpm flashscore:scrape -- ./partidos.json --import
```

Chrome se detecta automáticamente en las rutas habituales. También puedes usar
`--chrome-path <ruta>` o `CHROME_PATH`. Consulta todas las opciones con
`pnpm flashscore:scrape -- --help`.

## Importar un partido de Flashscore

Guarda el JSON descargado por la extensión y ejecuta desde la raíz:

```bash
pnpm flashscore:import -- ./flashscore-l8fgco7b-completo.json
```

La liga se obtiene del JSON, la temporada se calcula desde la fecha y la zona
horaria predeterminada es `America/Caracas`. La liga y ambos equipos deben estar
registrados. Si tu JSON fue generado antes de incorporar `league`, vuelve a
exportarlo con la extensión actualizada o añade `--league la-liga`.

Consulta reimportaciones, overrides y resolución de equipos en
`docs/flashscore-match-import-plan.md`.

## API de partidos

- `GET /api/teams/[id]/matches`: partidos de un equipo por ID o slug, con
  paginación opcional (`limit`, `offset`).
- `GET /api/matches/[id]`: detalle completo del partido.

Ambas respuestas incluyen equipos, liga, marcador final y del primer tiempo,
fecha, temporada, jornada, árbitro, estadio, estadísticas de equipos y jugadores,
incidentes con sus jugadores, mercados y cuotas. Las estadísticas usan `teamId`
sin repetir el objeto completo del equipo.

## Estructura

Ver `AGENTS.md` (arquitectura, convenciones y diseño) y `docs/overview.md`.
