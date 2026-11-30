import { describe, expect, it } from "vitest";
import { createFlashscorePayload } from "./test/fixture.mjs";
import { FlashscoreMatchSchema, parseFlashscoreMatch } from "./schema.mjs";

describe("FlashscoreMatchSchema", () => {
  it("accepts the JSON produced by the extension", () => {
    const result = FlashscoreMatchSchema.safeParse(createFlashscorePayload());

    expect(result.success).toBe(true);
  });

  it("accepts a match without optional statistics blocks", () => {
    const payload = createFlashscorePayload();
    delete payload.summary;
    delete payload.statistics;
    delete payload.playerStatistics;

    const result = parseFlashscoreMatch(payload);

    expect(result.statistics).toBeUndefined();
    expect(result.playerStatistics).toBeUndefined();
  });

  it("accepts optional lineups in schema version 3", () => {
    const payload = createFlashscorePayload();
    payload.schemaVersion = 3;
    payload.lineups = {
      extractedAt: "2025-11-27T09:15:00.000Z",
      home: {
        side: "HOME",
        formation: "4-3-3",
        players: [
          {
            externalId: "absent-1",
            name: "Jugador Ausente",
            role: "ABSENT",
            shirtNumber: null,
            isCaptain: false,
            isGoalkeeper: false,
            lineupOrder: 0,
            absenceReason: "INJURY",
            absenceDetail: "Lesión - rodilla",
          },
        ],
      },
      away: null,
    };

    const result = parseFlashscoreMatch(payload);

    expect(result.lineups.home.players[0].absenceReason).toBe("INJURY");
  });

  it("rejects an unsupported schema version", () => {
    const payload = createFlashscorePayload();
    payload.schemaVersion = 1;

    expect(() => parseFlashscoreMatch(payload)).toThrow(
      "El JSON de Flashscore no es válido",
    );
  });

  it("rejects a score that contradicts its raw value", () => {
    const payload = createFlashscorePayload();
    payload.score.home = 4;

    expect(() => parseFlashscoreMatch(payload)).toThrow(
      "El marcador numérico no coincide con score.raw",
    );
  });

  it("rejects duplicate players and an inconsistent totalPlayers", () => {
    const payload = createFlashscorePayload();
    payload.playerStatistics.players.push(payload.playerStatistics.players[0]);

    expect(() => parseFlashscoreMatch(payload)).toThrow(
      "totalPlayers no coincide con la cantidad de jugadores",
    );
  });

  it("rejects a metric whose object key and key field differ", () => {
    const payload = createFlashscorePayload();
    payload.playerStatistics.players[0].statistics.PASSES_ACCURATE.key =
      "OTHER_KEY";

    expect(() => parseFlashscoreMatch(payload)).toThrow(
      "La clave de la métrica no coincide con su contenido",
    );
  });

  it("rejects an unknown incident player role", () => {
    const payload = createFlashscorePayload();
    payload.summary.incidents[0].players[0].role = "UNKNOWN";

    expect(() => parseFlashscoreMatch(payload)).toThrow(
      "El JSON de Flashscore no es válido",
    );
  });
});
