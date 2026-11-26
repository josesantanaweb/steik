const extractButton = document.querySelector("#extract");
const status = document.querySelector("#status");

const setStatus = (message, isError = false) => {
  status.textContent = message;
  status.classList.toggle("error", isError);
};

extractButton.addEventListener("click", async () => {
  extractButton.disabled = true;
  setStatus("Leyendo las estadísticas visibles…");

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (!tab?.id) {
      throw new Error("No se encontró la pestaña activa");
    }

    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, {
        type: "STEIK_EXTRACT_FLASHSCORE_STATS",
      });
    } catch {
      throw new Error(
        "Recarga la pestaña de Flashscore después de instalar la extensión y vuelve a intentarlo",
      );
    }

    if (!response?.success) {
      throw new Error(response?.error || "No se encontraron estadísticas");
    }

    const data = response.data;
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob);
    const eventId = data.eventId || "partido";
    const period = data.period || "estadisticas";

    try {
      await chrome.downloads.download({
        url: objectUrl,
        filename: `flashscore-${eventId}-${period}.json`,
        saveAs: true,
      });
    } finally {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }

    setStatus(
      `${data.totalStatistics} estadísticas extraídas de ${data.sections.length} secciones.`,
    );
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    extractButton.disabled = false;
  }
});
