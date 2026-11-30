import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import puppeteer from "puppeteer-core";
import { DEFAULT_TIME_ZONE } from "./constants.mjs";
import { importFlashscoreMatch } from "./importer.mjs";
import { scrapeBatch } from "./scraper.mjs";

const USAGE = `Uso:
  pnpm flashscore:scrape -- <urls.json> [opciones]

El archivo debe contener un array de URLs de partidos de Flashscore.
Cada partido se guarda inmediatamente como flashscore-<eventId>-completo.json.

Opciones:
  --output-dir <directorio>       Destino de los JSON (output/flashscore)
  --import                        Importar cada JSON después de guardarlo
  --chrome-path <ruta>            Ejecutable de Chrome; también admite CHROME_PATH
  --league <id-slug-o-externalId> Liga manual para todos los partidos
  --season <temporada>            Temporada manual para todos los partidos
  --timezone <zona-IANA>          Zona horaria de las capturas
  --round <jornada>               Jornada manual para todos los partidos
  --home-team <equipo>            Equipo local registrado
  --away-team <equipo>            Equipo visitante registrado

Ejemplo:
  pnpm flashscore:scrape -- ./partidos.json --import`;

export function parseScrapeCliArguments(args) {
  let filePath;
  const options = {
    outputDir: resolve("output/flashscore"),
    import: false,
    timeZone: DEFAULT_TIME_ZONE,
  };

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--") continue;
    if (argument === "--help" || argument === "-h") return { help: true };
    if (argument === "--import") {
      options.import = true;
      continue;
    }

    if (argument.startsWith("--")) {
      const optionNames = {
        "--output-dir": "outputDir",
        "--chrome-path": "chromePath",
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

    if (filePath) throw new Error("Solo puedes indicar un archivo de URLs");
    filePath = argument;
  }

  if (!filePath) throw new Error("Debes indicar el archivo JSON con las URLs");

  return {
    filePath: resolve(filePath),
    options: {
      ...options,
      outputDir: resolve(options.outputDir),
      chromePath: options.chromePath ? resolve(options.chromePath) : undefined,
    },
  };
}

export function resolveChromePath(explicitPath) {
  const candidates = (
    explicitPath
      ? [explicitPath]
      : [
          process.env.CHROME_PATH,
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
          "/Applications/Chromium.app/Contents/MacOS/Chromium",
          "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
          "/usr/bin/google-chrome",
          "/usr/bin/chromium",
        ]
  ).filter(Boolean);
  const executablePath = candidates.find((candidate) => existsSync(candidate));

  if (!executablePath) {
    throw new Error(
      "No se encontró Chrome. Indica --chrome-path o configura CHROME_PATH",
    );
  }
  return executablePath;
}

async function readUrls(filePath) {
  let input;
  try {
    input = JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    throw new Error(`No se pudo leer ${filePath}: ${error.message}`);
  }

  if (
    !Array.isArray(input) ||
    input.length === 0 ||
    input.some((url) => typeof url !== "string" || !url.trim())
  ) {
    throw new Error("El archivo debe contener un array de URLs no vacío");
  }
  return [...new Set(input.map((url) => url.trim()))];
}

function printProgress(event) {
  const match = `Partido ${event.matchIndex + 1}/${event.totalMatches}`;
  if (event.type === "STEP_STARTED") {
    console.log(
      `[${match}] ${event.step.label} (${event.stepIndex + 1}/${event.totalSteps})`,
    );
  } else if (event.type === "STEP_SKIPPED") {
    console.warn(`[${match}] Vista opcional omitida: ${event.error}`);
  } else if (event.type === "ODDS_STARTED") {
    const route = new URL(event.url).pathname.split("/cuotas/")[1];
    console.log(`[${match}] Capturando cuotas: ${route}`);
  } else if (event.type === "ODDS_SKIPPED") {
    console.warn(`[${match}] Cuotas omitidas: ${event.error}`);
  } else if (event.type === "MATCH_COMPLETED") {
    console.log(
      `[${match}] ${event.imported ? "Guardado e importado" : "Guardado"}: ${event.filePath}`,
    );
  } else if (event.type === "MATCH_FAILED") {
    console.error(`[${match}] Error: ${event.error}`);
  }
}

async function main() {
  const command = parseScrapeCliArguments(process.argv.slice(2));
  if (command.help) {
    console.log(USAGE);
    return;
  }

  const urls = await readUrls(command.filePath);
  let db = null;
  let browser = null;

  try {
    if (command.options.import) {
      dotenv.config({ path: [".env.local", ".env"], quiet: true });
      if (!process.env.DATABASE_URL) {
        throw new Error("DATABASE_URL no está definida para usar --import");
      }
      db = new PrismaClient({
        adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
      });
    }

    browser = await puppeteer.launch({
      executablePath: resolveChromePath(command.options.chromePath),
      headless: true,
    });
    const results = await scrapeBatch({
      browser,
      urls,
      outputDir: command.options.outputDir,
      importMatch: db
        ? (data) =>
            importFlashscoreMatch(db, data, {
              league: command.options.league,
              season: command.options.season,
              timeZone: command.options.timeZone,
              round: command.options.round,
              homeTeam: command.options.homeTeam,
              awayTeam: command.options.awayTeam,
            })
        : undefined,
      onProgress: printProgress,
    });
    const completed = results.filter(
      (result) => result.status !== "FAILED",
    ).length;
    console.log(
      `Lote finalizado: ${completed} completados, ${results.length - completed} fallidos.`,
    );
    if (completed !== results.length) process.exitCode = 1;
  } finally {
    await browser?.close();
    await db?.$disconnect();
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  main().catch((error) => {
    console.error(`Error al iniciar el scraper: ${error.message}`);
    process.exitCode = 1;
  });
}
