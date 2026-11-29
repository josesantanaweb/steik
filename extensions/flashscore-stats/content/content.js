const validateCapture = ({ captureType, data }) => {
  if (captureType === "STATISTICS") {
    const period = Object.values(data.statistics)[0];
    const totalStatistics =
      period?.sections.reduce(
        (total, section) => total + section.statistics.length,
        0,
      ) || 0;
    if (totalStatistics === 0) {
      return "No encontré estadísticas. Abre la pestaña Estadísticas y espera a que cargue la tabla.";
    }
  }

  if (captureType === "PLAYERS" && data.playerStatistics.totalPlayers === 0) {
    return "No encontré jugadores. Abre Estadísticas de jugador y espera a que cargue la tabla.";
  }

  if (
    captureType === "SUMMARY" &&
    (!data.teams.home.name || !data.teams.away.name)
  ) {
    return "No encontré el resumen del partido. Recarga la página y vuelve a intentarlo.";
  }

  return null;
};

const captureAndStore = async () => {
  const capture = globalThis.SteikFlashscoreExtractor.extractMatchPage(
    document,
    window.location.href,
  );
  const validationError = validateCapture(capture);

  if (validationError) {
    return { validationError };
  }

  const storageKey = `steik_flashscore_${capture.data.eventId}`;
  const stored = await chrome.storage.local.get(storageKey);
  const data = globalThis.SteikFlashscoreExtractor.mergeMatchData(
    stored[storageKey],
    capture.data,
  );

  await chrome.storage.local.set({ [storageKey]: data });
  return { success: true, captureType: capture.captureType, data };
};

const captureWhenReady = async ({ waitForData, timeoutMs }) => {
  const timeout = Math.min(Math.max(Number(timeoutMs) || 30000, 1000), 60000);
  const deadline = Date.now() + timeout;
  let result;

  do {
    result = await captureAndStore();
    if (result.success || !waitForData) return result;
    await new Promise((resolve) => setTimeout(resolve, 250));
  } while (Date.now() < deadline);

  throw new Error(
    result?.validationError || "La vista no terminó de cargar sus datos",
  );
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "STEIK_EXTRACT_FLASHSCORE_STATS") {
    return;
  }

  captureWhenReady(message)
    .then((result) => {
      if (result.validationError) throw new Error(result.validationError);
      sendResponse(result);
    })
    .catch((error) => {
      sendResponse({
        success: false,
        error: `No se pudo extraer el partido: ${error.message}`,
      });
    });

  return true;
});
