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
    parts.push(`${data.playerStatistics.totalPlayers} jugadores`);
  }
  if (data.lineups) {
    const lineupPlayers = [data.lineups.home, data.lineups.away].reduce(
      (total, lineup) => total + (lineup?.players.length || 0),
      0,
    );
    parts.push(`alineaciones con ${lineupPlayers} registros`);
  }

  return `JSON generado: ${parts.join(" · ")}.`;
};

const renderJob = (job) => {
  const isRunning = ["starting", "running", "downloading"].includes(
    job?.status,
  );
  extractButton.disabled = isRunning;
  extractButton.textContent = isRunning
    ? "Capturando…"
    : "Extraer todo y descargar JSON";

  if (!job || job.status === "idle") return;

  if (job.status === "starting") {
    setStatus("Preparando la captura automática…");
  } else if (job.status === "running") {
    setStatus(
      `${job.stepLabel} (${job.stepIndex + 1}/${job.totalSteps}). No cambies de vista en esta pestaña.`,
    );
  } else if (job.status === "downloading") {
    setStatus("Las capturas obligatorias están listas. Generando el JSON…");
  } else if (job.status === "completed") {
    setStatus(`Captura completa. ${getSummaryMessage(job.data)}`);
  } else if (job.status === "error") {
    setStatus(job.error, true);
  }
};

const refreshStatus = async () => {
  try {
    const response = await chrome.runtime.sendMessage({
      type: "STEIK_GET_FLASHSCORE_EXPORT_STATUS",
    });
    if (response?.success) renderJob(response.job);
  } catch (error) {
    setStatus(error.message, true);
  }
};

extractButton.addEventListener("click", async () => {
  extractButton.disabled = true;
  setStatus("Iniciando la captura automática…");

  try {
    const response = await chrome.runtime.sendMessage({
      type: "STEIK_START_FLASHSCORE_EXPORT",
    });

    if (!response?.success) {
      throw new Error(response?.error || "No se pudo iniciar la captura");
    }

    renderJob(response.job);
    await refreshStatus();
  } catch (error) {
    setStatus(error.message, true);
    extractButton.disabled = false;
    extractButton.textContent = "Extraer todo y descargar JSON";
  }
});

refreshStatus();
setInterval(refreshStatus, 500);
