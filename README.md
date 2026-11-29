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
