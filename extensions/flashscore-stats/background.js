(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SteikFlashscoreBackground = api;

  if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
    api.createBackgroundController(chrome);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const NAVIGATION_TIMEOUT_MS = 45000;
  const EXTRACTION_TIMEOUT_MS = 30000;
  const CAPTURE_STEPS = [
    { id: "summary", label: "Resumen", path: "" },
    {
      id: "lineups",
      label: "Alineaciones",
      path: "resumen/alineaciones/",
      optional: true,
      timeoutMs: 5000,
    },
    {
      id: "general",
      label: "Estadísticas del partido",
      path: "resumen/estadisticas/general/",
    },
    {
      id: "1er-tiempo",
      label: "Estadísticas del primer tiempo",
      path: "resumen/estadisticas/1er-tiempo/",
    },
    {
      id: "2do-tiempo",
      label: "Estadísticas del segundo tiempo",
      path: "resumen/estadisticas/2do-tiempo/",
    },
    {
      id: "principales",
      label: "Estadísticas principales de jugadores",
      path: "resumen/estadisticas-jugadores/principales/",
    },
  ];

  function buildCapturePlan(pageUrl) {
    const url = new URL(pageUrl);
    const eventId = url.searchParams.get("mid");
    const summaryIndex = url.pathname.indexOf("/resumen/");

    const matchBase =
      summaryIndex === -1
        ? url.pathname.replace(/\/$/, "")
        : url.pathname.slice(0, summaryIndex);

    if (!eventId || !/^\/partido\/[^/]+\/[^/]+\/[^/]+$/.test(matchBase)) {
      throw new Error(
        "Abre un partido de Flashscore cuya URL identifique el encuentro y contenga el parámetro mid",
      );
    }
    const steps = CAPTURE_STEPS.map((step) => {
      const stepUrl = new URL(url.origin);
      stepUrl.pathname = `${matchBase}/${step.path}`;
      stepUrl.searchParams.set("mid", eventId);

      return { ...step, url: stepUrl.href };
    });

    const oddsUrl = new URL(url.origin);
    oddsUrl.pathname = `${matchBase}/cuotas/cuotas-1x2/tiempo-regular/`;
    oddsUrl.searchParams.set("mid", eventId);

    return { eventId, originalUrl: url.href, oddsUrl: oddsUrl.href, steps };
  }

  function waitForTabNavigation(
    chromeApi,
    tabId,
    url,
    timeoutMs = NAVIGATION_TIMEOUT_MS,
  ) {
    return new Promise((resolve, reject) => {
      let settled = false;

      const cleanup = () => {
        clearTimeout(timer);
        chromeApi.tabs.onUpdated.removeListener(onUpdated);
      };
      const finish = (callback, value) => {
        if (settled) return;
        settled = true;
        cleanup();
        callback(value);
      };
      const onUpdated = (updatedTabId, changeInfo) => {
        if (updatedTabId !== tabId || changeInfo.status !== "complete") return;
        finish(resolve);
      };
      const timer = setTimeout(() => {
        finish(
          reject,
          new Error("Flashscore tardó demasiado en cargar la vista"),
        );
      }, timeoutMs);

      chromeApi.tabs.onUpdated.addListener(onUpdated);

      let updateResult;
      try {
        updateResult = chromeApi.tabs.update(tabId, { url });
      } catch (error) {
        finish(reject, error);
        return;
      }

      Promise.resolve(updateResult)
        .then((updatedTab) => {
          if (updatedTab?.status === "complete") finish(resolve);
        })
        .catch((error) => {
          finish(reject, error);
        });
    });
  }

  function assertCompleteCapture(data) {
    const missing = [];

    if (!data?.summary) missing.push("resumen");
    for (const period of ["general", "1er-tiempo", "2do-tiempo"]) {
      if (!data?.statistics?.[period]) missing.push(period);
    }
    if (!data?.playerStatistics?.totalPlayers) {
      missing.push("estadísticas principales de jugadores");
    }

    if (missing.length) {
      throw new Error(`La captura quedó incompleta: ${missing.join(", ")}`);
    }
  }

  async function runAutoExport(chromeApi, job, plan) {
    try {
      for (const [index, step] of plan.steps.entries()) {
        job.status = "running";
        job.stepIndex = index;
        job.stepLabel = step.label;
        job.totalSteps = plan.steps.length;

        await waitForTabNavigation(chromeApi, job.tabId, step.url);
        const response = await chromeApi.tabs.sendMessage(job.tabId, {
          type: "STEIK_EXTRACT_FLASHSCORE_STATS",
          waitForData: true,
          timeoutMs: step.timeoutMs || EXTRACTION_TIMEOUT_MS,
        });

        if (!response?.success) {
          if (step.optional) {
            job.warnings = [
              ...(job.warnings || []),
              response?.error || `No se pudieron extraer ${step.label}`,
            ];
            continue;
          }
          throw new Error(
            response?.error || `No se pudieron extraer ${step.label}`,
          );
        }
        if (response.data.eventId !== plan.eventId) {
          throw new Error("Flashscore cambió el identificador del partido");
        }

        job.data = response.data;
      }

      assertCompleteCapture(job.data);
      job.status = "downloading";

      const json = JSON.stringify(job.data, null, 2);
      const url = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
      job.downloadId = await chromeApi.downloads.download({
        url,
        filename: `flashscore-${plan.eventId}-completo.json`,
        saveAs: true,
      });
      job.status = "completed";
      return job.data;
    } catch (error) {
      job.status = "error";
      job.error = error.message;
      throw error;
    } finally {
      try {
        await chromeApi.tabs.update(job.tabId, { url: plan.originalUrl });
        job.originalUrlRestored = true;
      } catch {
        job.originalUrlRestored = false;
      }
    }
  }

  function createBackgroundController(chromeApi) {
    let activeJob = null;
    let lastJob = null;

    const serializeJob = (job) => {
      if (!job) return { status: "idle" };
      const { data, ...publicJob } = job;
      return {
        ...publicJob,
        data: job.status === "completed" ? data : undefined,
      };
    };

    const start = async () => {
      if (activeJob) {
        throw new Error("Ya hay una captura automática en curso");
      }

      activeJob = { status: "starting" };

      try {
        const [tab] = await chromeApi.tabs.query({
          active: true,
          currentWindow: true,
        });

        if (!tab?.id || !tab.url) {
          throw new Error("No se encontró la pestaña activa de Flashscore");
        }

        const plan = buildCapturePlan(tab.url);
        const job = {
          ...activeJob,
          tabId: tab.id,
          eventId: plan.eventId,
          totalSteps: plan.steps.length,
        };
        activeJob = job;

        runAutoExport(chromeApi, job, plan)
          .catch(() => {})
          .finally(() => {
            lastJob = job;
            if (activeJob === job) activeJob = null;
          });

        return serializeJob(job);
      } catch (error) {
        activeJob = null;
        lastJob = { status: "error", error: error.message };
        throw error;
      }
    };

    chromeApi.runtime.onMessage.addListener(
      (message, _sender, sendResponse) => {
        if (message?.type === "STEIK_GET_FLASHSCORE_EXPORT_STATUS") {
          sendResponse({
            success: true,
            job: serializeJob(activeJob || lastJob),
          });
          return;
        }

        if (message?.type !== "STEIK_START_FLASHSCORE_EXPORT") return;

        start()
          .then((job) => sendResponse({ success: true, job }))
          .catch((error) => {
            sendResponse({ success: false, error: error.message });
          });
        return true;
      },
    );

    return { start, getJob: () => serializeJob(activeJob || lastJob) };
  }

  return {
    assertCompleteCapture,
    buildCapturePlan,
    createBackgroundController,
    runAutoExport,
    waitForTabNavigation,
  };
});
