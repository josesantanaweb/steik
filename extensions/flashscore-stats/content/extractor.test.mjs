import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import extractor from "./extractor.js";

const { extractMatchStats, parseValue, slugify } = extractor;
const pageUrl =
  "https://www.flashscore.com.ve/partido/futbol/psv-M9UEHJWi/real-madrid-W8mj7MDD/resumen/estadisticas/general/?mid=6PURSlmI";

const statistic = (name, home, away) => `
  <div data-testid="wcl-statistics">
    <div>
      <div><div>${home}</div></div>
      <div><span class="wcl-name_test">${name}</span></div>
      <div><div>${away}</div></div>
    </div>
  </div>
`;

const html = `
  <div id="detail">
    <div class="duelParticipant__home">
      <span class="participant__participantName">Real Madrid</span>
    </div>
    <div class="duelParticipant__away">
      <span class="participant__participantName">PSV</span>
    </div>
    <div class="detailScore__wrapper">5-1</div>
    <div class="detailScore__status">Finalizado</div>
    <div class="section">
      <div class="sectionHeader">Estadísticas principales</div>
      ${statistic("Posesión", "61%", "39%")}
    </div>
    <div class="section">
      <div class="sectionHeader">Pases</div>
      ${statistic(
        "Pases",
        "90%<span>(571/632)</span>",
        "<span>(318/388)</span>82%",
      )}
    </div>
  </div>
`;

const createDocument = (content = html) =>
  new JSDOM(content).window.document;

describe("extractMatchStats", () => {
  it("extracts match metadata and all visible sections", () => {
    const result = extractMatchStats(createDocument(), pageUrl);

    expect(result).toMatchObject({
      source: "flashscore",
      eventId: "6PURSlmI",
      period: "general",
      homeTeam: "Real Madrid",
      awayTeam: "PSV",
      score: { raw: "5-1", home: 5, away: 1 },
      status: "Finalizado",
      totalStatistics: 2,
    });
    expect(result.sections.map((section) => section.name)).toEqual([
      "Estadísticas principales",
      "Pases",
    ]);
  });

  it("normalizes labels and parses percentages with attempts", () => {
    const result = extractMatchStats(createDocument(), pageUrl);
    const possession = result.sections[0].statistics[0];
    const passes = result.sections[1].statistics[0];

    expect(possession).toMatchObject({
      key: "posesion",
      home: { raw: "61%", value: 61, unit: "percent" },
      away: { raw: "39%", value: 39, unit: "percent" },
    });
    expect(passes.home).toEqual({
      raw: "90% (571/632)",
      value: 90,
      unit: "percent",
      completed: 571,
      attempts: 632,
    });
    expect(passes.away).toEqual({
      raw: "82% (318/388)",
      value: 82,
      unit: "percent",
      completed: 318,
      attempts: 388,
    });
  });

  it("returns no statistics when the tab has not rendered", () => {
    const result = extractMatchStats(
      createDocument('<div id="detail"></div>'),
      pageUrl,
    );

    expect(result.sections).toEqual([]);
    expect(result.totalStatistics).toBe(0);
  });
});

describe("parseValue", () => {
  it("parses decimal and negative values", () => {
    expect(parseValue("-0,07")).toMatchObject({
      value: -0.07,
      unit: "number",
    });
  });

  it("keeps non-numeric values as raw text", () => {
    expect(parseValue("-")).toMatchObject({ raw: "-", value: null });
  });
});

describe("slugify", () => {
  it("creates stable keys from Spanish labels", () => {
    expect(slugify("Goles esperados (xG)")).toBe("goles-esperados-xg");
    expect(slugify("Toques en el área rival")).toBe("toques-en-el-area-rival");
  });
});
