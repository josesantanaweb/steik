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

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "STEIK_EXTRACT_FLASHSCORE_STATS") {
    return;
  }

  (async () => {
    const capture = globalThis.SteikFlashscoreExtractor.extractMatchPage(
      document,
      window.location.href,
    );
    const validationError = validateCapture(capture);

    if (validationError) {
      throw new Error(validationError);
    }

    const storageKey = `steik_flashscore_${capture.data.eventId}`;
    const stored = await chrome.storage.local.get(storageKey);
    const data = globalThis.SteikFlashscoreExtractor.mergeMatchData(
      stored[storageKey],
      capture.data,
    );

    await chrome.storage.local.set({ [storageKey]: data });
    return { success: true, captureType: capture.captureType, data };
  })()
    .then(sendResponse)
    .catch((error) => {
      sendResponse({
        success: false,
        error: `No se pudo extraer el partido: ${error.message}`,
      });
    });

  return true;
});
