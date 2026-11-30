import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseScrapeCliArguments, resolveChromePath } from "./scrape-cli.mjs";

describe("parseScrapeCliArguments", () => {
  it("uses the default output directory without importing", () => {
    const command = parseScrapeCliArguments(["./partidos.json"]);

    expect(command.filePath).toBe(`${process.cwd()}/partidos.json`);
    expect(command.options).toMatchObject({
      outputDir: `${process.cwd()}/output/flashscore`,
      import: false,
      timeZone: "America/Caracas",
    });
  });

  it("parses batch output, Chrome and importer options", () => {
    const command = parseScrapeCliArguments([
      "--",
      "./partidos.json",
      "--import",
      "--output-dir",
      "./salida",
      "--chrome-path",
      "./chrome",
      "--season",
      "2026-2027",
      "--timezone",
      "Europe/Madrid",
    ]);

    expect(command.options).toMatchObject({
      import: true,
      outputDir: `${process.cwd()}/salida`,
      chromePath: `${process.cwd()}/chrome`,
      season: "2026-2027",
      timeZone: "Europe/Madrid",
    });
  });

  it("validates required files and option values", () => {
    expect(() => parseScrapeCliArguments([])).toThrow("archivo JSON");
    expect(() =>
      parseScrapeCliArguments(["./partidos.json", "--output-dir"]),
    ).toThrow("Falta el valor");
  });
});

describe("resolveChromePath", () => {
  it("accepts an existing explicit executable path", () => {
    expect(resolveChromePath(fileURLToPath(import.meta.url))).toBe(
      fileURLToPath(import.meta.url),
    );
  });

  it("explains how to configure Chrome when no executable exists", () => {
    expect(() => resolveChromePath("/ruta/inexistente/chrome")).toThrow(
      "No se encontró Chrome",
    );
  });
});
