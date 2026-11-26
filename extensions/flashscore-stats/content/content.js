chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "STEIK_EXTRACT_FLASHSCORE_STATS") {
    return;
  }

  try {
    const data = globalThis.SteikFlashscoreExtractor.extractMatchStats(
      document,
      window.location.href,
    );

    if (data.totalStatistics === 0) {
      sendResponse({
        success: false,
        error:
          "No encontré estadísticas. Abre la pestaña Estadísticas y espera a que cargue la tabla.",
      });
      return;
    }

    sendResponse({ success: true, data });
  } catch (error) {
    sendResponse({
      success: false,
      error: `No se pudieron extraer las estadísticas: ${error.message}`,
    });
  }
});
