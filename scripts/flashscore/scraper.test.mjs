import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  capturePageWhenReady,
  scrapeBatch,
  scrapeMatch,
  scrapeOddsPages,
} from "./scraper.mjs";

const matchUrl =
  "https://www.flashscore.com.ve/partido/futbol/rcd-espanyol-QFfPdh1J/real-madrid-W8mj7MDD/?mid=l8fgco7b";

function createCapture(url) {
  const eventId = new URL(url).searchParams.get("mid");
  return {
    captureType: "SUMMARY",
    data: {
      source: "flashscore",
      schemaVersion: 3,
      eventId,
      url,
      extractedAt: "2026-11-29T20:00:00.000Z",
      league: null,
      teams: {
        home: { name: "Espanyol" },
        away: { name: "Real Madrid" },
      },
      score: { raw: "1-0", home: 1, away: 0 },
      status: "Finalizado",
      startTime: { raw: "22.08.2026 16:00", local: "2026-08-22T16:00:00" },
      summary: {
        extractedAt: "2026-11-29T20:00:00.000Z",
        incidents: [],
        matchInfo: { referee: null, venue: null },
        periods: [],
      },
      statistics: {
        general: { period: "general", sections: [] },
        "1er-tiempo": { period: "1er-tiempo", sections: [] },
        "2do-tiempo": { period: "2do-tiempo", sections: [] },
      },
      playerStatistics: {
        players: [],
        totalPlayers: 32,
        extractedAt: "2026-11-29T20:00:00.000Z",
      },
    },
  };
}

function createPage(evaluate) {
  let currentUrl = matchUrl;
  return {
    goto: vi.fn(async (url) => {
      currentUrl = url;
    }),
    addScriptTag: vi.fn(async () => {}),
    evaluate: vi.fn(
      evaluate ||
        (async () => ({
          capture: createCapture(currentUrl),
          validationError: null,
        })),
    ),
    setViewport: vi.fn(async () => {}),
    setExtraHTTPHeaders: vi.fn(async () => {}),
    emulateTimezone: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
  };
}

describe("capturePageWhenReady", () => {
  it("waits for rendered data instead of accepting an empty first capture", async () => {
    const capture = createCapture(matchUrl);
    const page = createPage();
    page.evaluate
      .mockResolvedValueOnce({
        capture,
        validationError: "Todavía cargando",
      })
      .mockResolvedValueOnce({ capture, validationError: null });

    const result = await capturePageWhenReady(page);

    expect(result).toEqual(capture);
    expect(page.evaluate).toHaveBeenCalledTimes(2);
  });

  it("retries when Flashscore detaches the frame during navigation", async () => {
    const page = createPage();
    page.addScriptTag.mockRejectedValueOnce(
      new Error("Attempted to use detached Frame 'frame-1'."),
    );

    const result = await capturePageWhenReady(page);

    expect(result.data.eventId).toBe("l8fgco7b");
    expect(page.addScriptTag).toHaveBeenCalledTimes(2);
    expect(page.evaluate).toHaveBeenCalledTimes(1);
  });
});

describe("scrapeMatch", () => {
  it("visits the shared six-step plan and combines the captures", async () => {
    const page = createPage();

    const result = await scrapeMatch(page, matchUrl, { captureOdds: false });

    expect(page.goto).toHaveBeenCalledTimes(6);
    expect(result.eventId).toBe("l8fgco7b");
    expect(result.data.playerStatistics.totalPlayers).toBe(32);
    expect(result.warnings).toEqual([]);
  });

  it("continues when the optional lineup view fails", async () => {
    let calls = 0;
    const page = createPage(async () => {
      calls += 1;
      if (calls === 2) return { fatalError: "Alineaciones no publicadas" };
      return { capture: createCapture(matchUrl), validationError: null };
    });

    const result = await scrapeMatch(page, matchUrl, { captureOdds: false });

    expect(result.eventId).toBe("l8fgco7b");
    expect(result.warnings).toEqual([
      "Alineaciones: Alineaciones no publicadas",
    ]);
  });
});

describe("scrapeOddsPages", () => {
  it("discovers nested periods without visiting duplicate routes", async () => {
    const start = `${matchUrl.replace("/?mid=", "/cuotas/cuotas-1x2/tiempo-regular/?mid=")}`;
    const market = start.replace(
      "cuotas-1x2/tiempo-regular",
      "doble-oportunidad",
    );
    const period = `${market.replace("/?mid=", "/tiempo-regular/?mid=")}`;
    let currentUrl = start;
    const discoveries = new Map([
      [start, [market]],
      [market, [period, period]],
      [period, []],
    ]);
    const page = createPage(async (callback) => {
      if (callback.toString().includes("discoverOddsPages")) {
        return discoveries.get(currentUrl) || [];
      }
      const capture = createCapture(currentUrl);
      capture.data.oddsMarkets = [
        {
          key: currentUrl,
          type: "FULL_TIME_RESULT",
          name: "1X2",
          period: "FULL_TIME",
          line: null,
          eventStatus: "FINISHED",
          capturedAt: "2026-11-29T20:00:00.000Z",
          options: [],
          quotes: [],
        },
      ];
      return { capture, validationError: null };
    });
    page.goto.mockImplementation(async (url) => {
      currentUrl = url;
    });
    page.url = () => currentUrl;

    const result = await scrapeOddsPages(page, start);

    expect(result.warnings).toEqual([]);
    expect(page.goto).toHaveBeenCalledTimes(3);
    expect(result.data.oddsMarkets).toHaveLength(3);
  });
});

describe("scrapeBatch", () => {
  it("continues after a failed URL, saves each match and imports optionally", async () => {
    await mkdir(join(process.cwd(), "output"), { recursive: true });
    const outputDir = await mkdtemp(join(process.cwd(), "output", "test-"));
    const page = createPage();
    const browser = { newPage: vi.fn(async () => page) };
    const importMatch = vi.fn(async () => {});
    const secondUrl = matchUrl.replace("l8fgco7b", "secondMatch");

    try {
      const results = await scrapeBatch({
        browser,
        urls: ["https://www.flashscore.com.ve/no-es-un-partido", secondUrl],
        outputDir,
        importMatch,
        captureOdds: false,
      });

      expect(results).toHaveLength(2);
      expect(results[0]).toMatchObject({ status: "FAILED" });
      expect(results[1]).toMatchObject({
        status: "IMPORTED",
        eventId: "secondMatch",
      });
      expect(importMatch).toHaveBeenCalledTimes(1);
      expect(browser.newPage).toHaveBeenCalledTimes(2);
      expect(page.close).toHaveBeenCalledTimes(2);
      const saved = JSON.parse(await readFile(results[1].filePath, "utf8"));
      expect(saved.eventId).toBe("secondMatch");
    } finally {
      await rm(outputDir, { recursive: true, force: true });
    }
  });
});
