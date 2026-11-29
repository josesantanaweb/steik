import { describe, expect, it, vi } from "vitest";
import background from "./background.js";

const {
  assertCompleteCapture,
  buildCapturePlan,
  runAutoExport,
  waitForTabNavigation,
} = background;

const originalUrl =
  "https://www.flashscore.com.ve/partido/futbol/rcd-espanyol-QFfPdh1J/real-madrid-W8mj7MDD/resumen/alineaciones/?mid=l8fgco7b";
const eventId = "l8fgco7b";
const completeData = {
  eventId,
  summary: { incidents: [] },
  statistics: {
    general: { sections: [] },
    "1er-tiempo": { sections: [] },
    "2do-tiempo": { sections: [] },
  },
  playerStatistics: { totalPlayers: 32, players: [] },
};

const createChromeApi = () => {
  const listeners = new Set();
  let currentUrl = originalUrl;
  const api = {
    tabs: {
      onUpdated: {
        addListener: (listener) => listeners.add(listener),
        removeListener: (listener) => listeners.delete(listener),
      },
      update: vi.fn(async (tabId, { url }) => {
        currentUrl = url;
        queueMicrotask(() => {
          for (const listener of listeners) {
            listener(tabId, { status: "complete" }, { id: tabId, url });
          }
        });
        return { id: tabId, url };
      }),
      sendMessage: vi.fn(async () => ({
        success: true,
        data: completeData,
      })),
    },
    downloads: {
      download: vi.fn(async () => 17),
    },
  };

  return { api, getCurrentUrl: () => currentUrl };
};

describe("buildCapturePlan", () => {
  it("builds the five required captures from the visible match tab", () => {
    const plan = buildCapturePlan(originalUrl);

    expect(plan.eventId).toBe(eventId);
    expect(plan.originalUrl).toBe(originalUrl);
    expect(plan.steps.map((step) => new URL(step.url).pathname)).toEqual([
      "/partido/futbol/rcd-espanyol-QFfPdh1J/real-madrid-W8mj7MDD/",
      "/partido/futbol/rcd-espanyol-QFfPdh1J/real-madrid-W8mj7MDD/resumen/estadisticas/general/",
      "/partido/futbol/rcd-espanyol-QFfPdh1J/real-madrid-W8mj7MDD/resumen/estadisticas/1er-tiempo/",
      "/partido/futbol/rcd-espanyol-QFfPdh1J/real-madrid-W8mj7MDD/resumen/estadisticas/2do-tiempo/",
      "/partido/futbol/rcd-espanyol-QFfPdh1J/real-madrid-W8mj7MDD/resumen/estadisticas-jugadores/principales/",
    ]);
    expect(
      plan.steps.every(
        (step) => new URL(step.url).searchParams.get("mid") === eventId,
      ),
    ).toBe(true);
    expect(plan.steps.map((step) => step.id)).not.toContain("remates");
    expect(plan.steps.map((step) => step.id)).not.toContain("pases");
  });

  it("accepts the default match URL without a resumen segment", () => {
    const defaultUrl =
      "https://www.flashscore.com.ve/partido/futbol/rcd-espanyol-QFfPdh1J/real-madrid-W8mj7MDD/?mid=l8fgco7b";
    const plan = buildCapturePlan(defaultUrl);

    expect(plan.steps).toHaveLength(5);
    expect(plan.steps[0].url).toBe(defaultUrl);
    expect(plan.steps[1].url).toContain("/resumen/estadisticas/general/");
    expect(plan.steps[4].url).toContain(
      "/resumen/estadisticas-jugadores/principales/",
    );
  });

  it("rejects pages that cannot identify the match", () => {
    expect(() =>
      buildCapturePlan("https://www.flashscore.com.ve/partido/futbol/equipo/"),
    ).toThrow("parámetro mid");
  });
});

describe("waitForTabNavigation", () => {
  it("accepts completion when Flashscore normalizes the requested subview", async () => {
    let listener;
    const api = {
      tabs: {
        onUpdated: {
          addListener: (callback) => {
            listener = callback;
          },
          removeListener: vi.fn(),
        },
        update: vi.fn(async () => {
          queueMicrotask(() => {
            listener(23, { status: "complete" }, { url: originalUrl });
          });
          return { status: "loading" };
        }),
      },
    };
    const summaryUrl = buildCapturePlan(originalUrl).steps[0].url;

    await expect(
      waitForTabNavigation(api, 23, summaryUrl, 50),
    ).resolves.toBeUndefined();
  });

  it("finishes when the tab had already completed before the update promise resolved", async () => {
    const api = {
      tabs: {
        onUpdated: {
          addListener: vi.fn(),
          removeListener: vi.fn(),
        },
        update: vi.fn(async () => ({ status: "complete" })),
      },
    };

    await expect(
      waitForTabNavigation(api, 23, originalUrl, 50),
    ).resolves.toBeUndefined();
  });
});

describe("runAutoExport", () => {
  it("captures sequentially, downloads once and restores the original URL", async () => {
    const { api, getCurrentUrl } = createChromeApi();
    const plan = buildCapturePlan(originalUrl);
    const job = { tabId: 23 };

    await runAutoExport(api, job, plan);

    expect(api.tabs.sendMessage).toHaveBeenCalledTimes(5);
    expect(api.tabs.update).toHaveBeenCalledTimes(6);
    expect(api.downloads.download).toHaveBeenCalledTimes(1);
    expect(api.downloads.download).toHaveBeenCalledWith({
      url: expect.stringMatching(/^data:application\/json;charset=utf-8,/),
      filename: "flashscore-l8fgco7b-completo.json",
      saveAs: true,
    });
    expect(
      api.tabs.sendMessage.mock.calls.every(
        ([tabId, message]) =>
          tabId === 23 &&
          message.waitForData === true &&
          message.timeoutMs === 30000,
      ),
    ).toBe(true);
    expect(job).toMatchObject({
      status: "completed",
      downloadId: 17,
      stepIndex: 4,
      totalSteps: 5,
      originalUrlRestored: true,
    });
    expect(getCurrentUrl()).toBe(originalUrl);
  });

  it("does not download an incomplete file and restores the URL after an error", async () => {
    const { api, getCurrentUrl } = createChromeApi();
    api.tabs.sendMessage.mockResolvedValueOnce({
      success: false,
      error: "No cargaron las estadísticas",
    });
    const job = { tabId: 23 };

    await expect(
      runAutoExport(api, job, buildCapturePlan(originalUrl)),
    ).rejects.toThrow("No cargaron las estadísticas");

    expect(api.downloads.download).not.toHaveBeenCalled();
    expect(job.status).toBe("error");
    expect(getCurrentUrl()).toBe(originalUrl);
  });
});

describe("assertCompleteCapture", () => {
  it("requires all three match periods and only the main player capture", () => {
    expect(() => assertCompleteCapture(completeData)).not.toThrow();

    expect(() =>
      assertCompleteCapture({
        ...completeData,
        statistics: {
          general: completeData.statistics.general,
          "1er-tiempo": completeData.statistics["1er-tiempo"],
        },
      }),
    ).toThrow("2do-tiempo");
  });
});
