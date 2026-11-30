import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import { DEFAULT_TIME_ZONE } from "./constants.mjs";
import { importFlashscoreMatch } from "./importer.mjs";

const USAGE = `Uso:
  pnpm flashscore:import -- <archivo.json> [opciones]

La liga se obtiene del JSON, la temporada se calcula desde la fecha del partido
y la zona horaria predeterminada es America/Caracas.

Opciones:
  --league <id-slug-o-externalId>  Liga manual si no se puede resolver
  --season <temporada>            Temporada manual
  --timezone <zona-IANA>          Zona horaria de la captura
  --round <jornada>               Jornada del partido
  --home-team <equipo>            Equipo local registrado
  --away-team <equipo>            Equipo visitante registrado

Ejemplo:
  pnpm flashscore:import -- ./flashscore-l8fgco7b-completo.json`;

export function parseCliArguments(args) {
  let filePath;
  const options = { timeZone: DEFAULT_TIME_ZONE };

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--") continue;
    if (argument === "--help" || argument === "-h") {
      return { help: true };
    }

    if (argument.startsWith("--")) {
      const optionNames = {
        "--league": "league",
        "--season": "season",
        "--timezone": "timeZone",
        "--round": "round",
        "--home-team": "homeTeam",
        "--away-team": "awayTeam",
      };
      const option = optionNames[argument];
      const value = args[index + 1];
      if (!option) throw new Error(`Opción desconocida: ${argument}`);
      if (!value || value.startsWith("--")) {
        throw new Error(`Falta el valor de ${argument}`);
      }
      options[option] = value;
      index += 1;
      continue;
    }

    if (filePath) throw new Error("Solo puedes indicar un archivo JSON");
    filePath = argument;
  }

  if (!filePath) throw new Error("Debes indicar el archivo JSON");

  return { filePath: resolve(filePath), options };
}

async function main() {
  const command = parseCliArguments(process.argv.slice(2));
  if (command.help) {
    console.log(USAGE);
    return;
  }

  dotenv.config({ path: [".env.local", ".env"], quiet: true });
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL no está definida");
  }

  let input;
  try {
    input = JSON.parse(await readFile(command.filePath, "utf8"));
  } catch (error) {
    throw new Error(
      `No se pudo leer el JSON ${command.filePath}: ${error.message}`,
    );
  }

  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });

  try {
    const result = await importFlashscoreMatch(db, input, command.options);
    console.log(
      [
        `Partido importado: ${result.homeTeam} vs ${result.awayTeam} (${result.externalId})`,
        `Jugadores: ${result.players}`,
        `Estadísticas de jugador: ${result.statistics}`,
        `Estadísticas de equipo: ${result.teamStatistics}`,
        `Alineaciones: ${result.lineups}`,
        `Registros de alineaciones: ${result.lineupPlayers}`,
        `Mercados de cuotas: ${result.oddsMarkets}`,
        `Cuotas guardadas: ${result.oddsQuotes}`,
        `Casas de apuestas: ${result.bookmakers}`,
        `Incidentes: ${result.incidents}`,
        `Jugadores vinculados a incidentes: ${result.incidentPlayers}`,
      ].join("\n"),
    );
  } finally {
    await db.$disconnect();
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  main().catch((error) => {
    console.error(`Error al importar el partido: ${error.message}`);
    process.exitCode = 1;
  });
}
