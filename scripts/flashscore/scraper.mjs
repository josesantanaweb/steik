import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import background from "../../extensions/flashscore-stats/background.js";
import extractor from "../../extensions/flashscore-stats/content/extractor.js";

const EXTRACTOR_PATH = resolve(
  process.cwd(),
  "extensions/flashscore-stats/content/extractor.js",
);
const DEFAULT_NAVIGATION_TIMEOUT_MS = 45000;
const DEFAULT_EXTRACTION_TIMEOUT_MS = 30000;
const POLL_INTERVAL_MS = 250;

function isNavigationRace(error) {
  return [
    "detached Frame",
    "Execution context was destroyed",
    "Cannot find context with specified id",
  ].some((message) => error.message.includes(message));
}

export async function capturePageWhenReady(
  page,
  { timeoutMs = DEFAULT_EXTRACTION_TIMEOUT_MS } = {},
) {
  const deadline = Date.now() + timeoutMs;
  let validationError = null;
  let navigationError = null;
  let scriptLoaded = false;

  do {
    try {
      if (!scriptLoaded) {
        await page.addScriptTag({ path: EXTRACTOR_PATH });
        scriptLoaded = true;
      }
      const result = await page.evaluate(() => {
        try {
          const api = globalThis.SteikFlashscoreExtractor;
          if (!api) return { fatalError: "No se pudo cargar el extractor" };
          const capture = api.extractMatchPage(document, window.location.href);
          return {
            capture,
            validationError: api.validateCapture(capture, document),
          };
        } catch (error) {
          return { fatalError: error.message };
        }
      });

      if (result.fatalError) {
        const error = new Error(result.fatalError);
        if (!isNavigationRace(error)) throw error;
        navigationError = error;
        scriptLoaded = false;
      } else {
        navigationError = null;
        if (result.capture && !result.validationError) return result.capture;
        validationError = result.validationError;
      }
    } catch (error) {
      if (!isNavigationRace(error)) throw error;
      navigationError = error;
      scriptLoaded = false;
    }
    await delay(navigationError ? 500 : POLL_INTERVAL_MS);
  } while (Date.now() < deadline);

  throw new Error(
    validationError ||
      navigationError?.message ||
      "La vista no terminó de cargar sus datos",
  );
}

async function captureRouteWithRetry(page, url, options = {}) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: options.navigationTimeoutMs || DEFAULT_NAVIGATION_TIMEOUT_MS,
      });
      return await capturePageWhenReady(page, {
        timeoutMs: options.timeoutMs || DEFAULT_EXTRACTION_TIMEOUT_MS,
      });
    } catch (error) {
      if (attempt === 1 || !isNavigationRace(error)) throw error;
      await delay(500);
    }
  }
  throw new Error("No se pudo capturar la ruta");
}

export async function scrapeOddsPages(page, startUrl, options = {}) {
  const eventId = new URL(startUrl).searchParams.get("mid");
  const pending = [startUrl];
  const visited = new Set();
  const warnings = [];
  let data = null;

  while (pending.length > 0) {
    const url = pending.shift();
    if (visited.has(url)) continue;
    visited.add(url);
    options.onProgress?.({ type: "ODDS_STARTED", eventId, url });

    try {
      const capture = await captureRouteWithRetry(page, url, options);
      if (capture.data.eventId !== eventId) {
        throw new Error("Flashscore cambió el identificador del partido");
      }
      data = extractor.mergeMatchData(data, capture.data);
      visited.add(page.url());

      let discovered;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          discovered = await page.evaluate(() =>
            globalThis.SteikFlashscoreExtractor.discoverOddsPages(
              document,
              window.location.href,
            ),
          );
          break;
        } catch (error) {
          if (attempt === 1 || !isNavigationRace(error)) throw error;
          await delay(500);
        }
      }
      for (const discoveredUrl of discovered) {
        if (!visited.has(discoveredUrl)) pending.push(discoveredUrl);
      }
      options.onProgress?.({
        type: "ODDS_CAPTURED",
        eventId,
        url: page.url(),
        markets: capture.data.oddsMarkets.length,
      });
    } catch (error) {
      warnings.push(`Cuotas (${url}): ${error.message}`);
      options.onProgress?.({
        type: "ODDS_SKIPPED",
        eventId,
        url,
        error: error.message,
      });
    }
  }

  return { data, warnings };
}

export async function scrapeMatch(page, url, options = {}) {
  const plan = background.buildCapturePlan(url);
  let data = null;
  const warnings = [];

  for (const [index, step] of plan.steps.entries()) {
    options.onProgress?.({
      type: "STEP_STARTED",
      eventId: plan.eventId,
      step,
      stepIndex: index,
      totalSteps: plan.steps.length,
      url,
    });

    try {
      const capture = await captureRouteWithRetry(page, step.url, {
        navigationTimeoutMs: options.navigationTimeoutMs,
        timeoutMs: step.timeoutMs || DEFAULT_EXTRACTION_TIMEOUT_MS,
      });
      if (capture.data.eventId !== plan.eventId) {
        throw new Error("Flashscore cambió el identificador del partido");
      }
      data = extractor.mergeMatchData(data, capture.data);
    } catch (error) {
      if (!step.optional) {
        throw new Error(`${step.label}: ${error.message}`);
      }
      warnings.push(`${step.label}: ${error.message}`);
      options.onProgress?.({
        type: "STEP_SKIPPED",
        eventId: plan.eventId,
        step,
        stepIndex: index,
        totalSteps: plan.steps.length,
        url,
        error: error.message,
      });
    }
  }

  if (options.captureOdds !== false) {
    const odds = await scrapeOddsPages(page, plan.oddsUrl, options);
    if (odds.data) data = extractor.mergeMatchData(data, odds.data);
    warnings.push(...odds.warnings);
  }

  background.assertCompleteCapture(data);
  return { data, eventId: plan.eventId, warnings };
}

export async function scrapeBatch({
  browser,
  urls,
  outputDir,
  importMatch,
  onProgress,
  navigationTimeoutMs,
  captureOdds,
}) {
  await mkdir(outputDir, { recursive: true });
  const results = [];

  for (const [index, url] of urls.entries()) {
    let eventId = null;
    let filePath = null;
    let page = null;

    try {
      page = await browser.newPage();
      await page.setViewport({ width: 1440, height: 1000 });
      await page.setExtraHTTPHeaders({ "Accept-Language": "es-VE,es;q=0.9" });
      await page.emulateTimezone("America/Caracas");
      const result = await scrapeMatch(page, url, {
        navigationTimeoutMs,
        captureOdds,
        onProgress: (event) =>
          onProgress?.({
            ...event,
            matchIndex: index,
            totalMatches: urls.length,
          }),
      });
      eventId = result.eventId;
      filePath = join(outputDir, `flashscore-${eventId}-completo.json`);
      await writeFile(filePath, `${JSON.stringify(result.data, null, 2)}\n`);

      if (importMatch) await importMatch(result.data);

      results.push({
        url,
        eventId,
        filePath,
        status: importMatch ? "IMPORTED" : "COMPLETED",
        warnings: result.warnings,
      });
      onProgress?.({
        type: "MATCH_COMPLETED",
        matchIndex: index,
        totalMatches: urls.length,
        url,
        eventId,
        filePath,
        imported: Boolean(importMatch),
        warnings: result.warnings,
      });
    } catch (error) {
      results.push({
        url,
        eventId,
        filePath,
        status: "FAILED",
        error: error.message,
      });
      onProgress?.({
        type: "MATCH_FAILED",
        matchIndex: index,
        totalMatches: urls.length,
        url,
        eventId,
        filePath,
        error: error.message,
      });
    } finally {
      if (page) await page.close();
    }
  }

  return results;
}
