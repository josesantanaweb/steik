const extractButton = document.querySelector("#extract");
const status = document.querySelector("#status");

const setStatus = (message, isError = false) => {
  status.textContent = message;
  status.classList.toggle("error", isError);
};

const getSummaryMessage = (data) => {
  const parts = [];
  const periods = Object.values(data.statistics || {});
  const totalStatistics = periods.reduce(
    (total, period) =>
      total +
      period.sections.reduce(
        (periodTotal, section) => periodTotal + section.statistics.length,
        0,
      ),
    0,
  );

  if (data.summary) {
    parts.push(`resumen con ${data.summary.incidents.length} incidentes`);
  }
  if (periods.length) {
    parts.push(
      `${totalStatistics} estadísticas en ${periods.length} período${periods.length === 1 ? "" : "s"}`,
    );
  }
  if (data.playerStatistics) {
    const categories = Object.keys(data.playerStatistics.categories).length;
    parts.push(
      `${data.playerStatistics.totalPlayers} jugadores en ${categories} categoría${categories === 1 ? "" : "s"}`,
    );
  }

  return `JSON actualizado: ${parts.join(" · ")}.`;
};

extractButton.addEventListener("click", async () => {
  extractButton.disabled = true;
  setStatus("Leyendo la pestaña visible y combinando las capturas…");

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
      throw new Error(response?.error || "No se encontraron datos del partido");
    }

    const data = response.data;
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob);
    const eventId = data.eventId || "partido";

    try {
      await chrome.downloads.download({
        url: objectUrl,
        filename: `flashscore-${eventId}-completo.json`,
        saveAs: true,
      });
    } finally {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }

    setStatus(getSummaryMessage(data));
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    extractButton.disabled = false;
  }
});
