import { describe, expect, it, vi } from "vitest";
import { importFlashscoreMatch, normalizeMatchStatus } from "./importer.mjs";
import { createFlashscorePayload } from "./test/fixture.mjs";

const options = {
  league: "champions-league",
  season: "2025-2026",
  timeZone: "Europe/Madrid",
  round: "Jornada 5",
};

function createDbMock() {
  const teams = [
    {
      id: "home-team-id",
      externalId: "W8mj7MDD",
      slug: "real-madrid",
      logo: "real-madrid.png",
    },
    {
      id: "away-team-id",
      externalId: "CfGfA0gO",
      slug: "psv",
      logo: "psv.png",
    },
  ];
  const transaction = {
    league: {
      findFirst: vi.fn().mockResolvedValue({ id: "league-id" }),
      findMany: vi.fn().mockResolvedValue([]),
    },
    team: {
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn(({ where }) => {
        if (where.externalId) {
          return Promise.resolve(
            teams.find((team) => team.externalId === where.externalId) || null,
          );
        }
        return Promise.resolve(
          teams.find((team) => team.slug === where.slug) || null,
        );
      }),
      update: vi.fn(({ where, data }) =>
        Promise.resolve({
          ...teams.find((team) => team.id === where.id),
          ...data,
        }),
      ),
    },
    match: {
      upsert: vi.fn().mockResolvedValue({ id: "match-id" }),
    },
    matchIncident: {
      deleteMany: vi.fn().mockResolvedValue({ count: 2 }),
      create: vi.fn(({ data }) =>
        Promise.resolve({ id: `incident-${data.minute}` }),
      ),
    },
    matchIncidentPlayer: {
      createMany: vi.fn(({ data }) => Promise.resolve({ count: data.length })),
    },
    matchStatistic: {
      deleteMany: vi.fn().mockResolvedValue({ count: 2 }),
      createMany: vi.fn(({ data }) => Promise.resolve({ count: data.length })),
    },
    matchPlayer: {
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      upsert: vi.fn(({ where }) =>
        Promise.resolve({
          id: `participation-${where.matchId_playerId.playerId}`,
        }),
      ),
    },
    matchPlayerStatistic: {
      createMany: vi.fn(({ data }) => Promise.resolve({ count: data.length })),
    },
    market: {
      upsert: vi.fn(({ where }) =>
        Promise.resolve({ id: `market-${where.type}` }),
      ),
    },
    matchMarket: {
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      create: vi.fn(({ data }) =>
        Promise.resolve({ id: `match-market-${data.key}` }),
      ),
    },
    matchMarketOption: {
      create: vi.fn(({ data }) =>
        Promise.resolve({ id: `option-${data.code}` }),
      ),
    },
    matchOddsSnapshot: {
      create: vi.fn(({ data }) =>
        Promise.resolve({ id: `snapshot-${data.matchMarketId}` }),
      ),
    },
    matchOddsQuote: {
      createMany: vi.fn(({ data }) => Promise.resolve({ count: data.length })),
    },
    bookmaker: {
      upsert: vi.fn(({ where }) =>
        Promise.resolve({ id: `bookmaker-${where.externalId}` }),
      ),
    },
    matchLineup: {
      upsert: vi.fn(({ where }) =>
        Promise.resolve({
          id: `lineup-${where.matchId_teamId.teamId}`,
        }),
      ),
    },
    matchLineupPlayer: {
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      createMany: vi.fn(({ data }) => Promise.resolve({ count: data.length })),
    },
    player: {
      upsert: vi.fn(({ where }) =>
        Promise.resolve({ id: `player-${where.externalId}` }),
      ),
    },
  };
  const db = {
    $transaction: vi.fn((callback) => callback(transaction)),
  };

  return { db, transaction };
}

describe("importFlashscoreMatch", () => {
  it("imports match metadata, team statistics and players", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();
    payload.round = "Jornada 99";

    const result = await importFlashscoreMatch(db, payload, options);

    expect(result).toEqual({
      matchId: "match-id",
      externalId: "6PURSlmI",
      homeTeam: "Real Madrid",
      awayTeam: "PSV",
      teamStatistics: 2,
      players: 1,
      statistics: 2,
      lineups: 0,
      lineupPlayers: 0,
      oddsMarkets: 0,
      oddsQuotes: 0,
      bookmakers: 0,
      incidents: 2,
      incidentPlayers: 4,
    });
    expect(transaction.match.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { externalId: "6PURSlmI" },
        create: expect.objectContaining({
          kickoff: new Date("2025-11-26T20:00:00.000Z"),
          status: "FINISHED",
          season: "2025-2026",
          round: "Jornada 5",
          homeHalfTimeScore: 0,
          awayHalfTimeScore: 1,
          refereeName: "Árbitro Principal",
          venueName: "Santiago Bernabéu",
        }),
      }),
    );
    expect(transaction.matchStatistic.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ teamId: "home-team-id", value: 97 }),
        expect.objectContaining({ teamId: "away-team-id", value: 80 }),
      ]),
    });
    expect(
      transaction.matchPlayerStatistic.createMany.mock.calls[0][0].data,
    ).toHaveLength(2);
    expect(transaction.matchIncident.create).toHaveBeenCalledTimes(2);
    expect(transaction.matchIncident.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        matchId: "match-id",
        teamId: "away-team-id",
        minute: 60,
        addedMinute: 2,
        type: "SUBSTITUTION",
      }),
    });
    expect(
      transaction.matchIncidentPlayer.createMany.mock.calls.flatMap(
        ([call]) => call.data,
      ),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ role: "MAIN" }),
        expect.objectContaining({ role: "ASSIST" }),
        expect.objectContaining({ role: "IN" }),
        expect.objectContaining({ role: "OUT" }),
      ]),
    );
  });

  it("uses the JSON league, round, automatic season and Caracas time zone", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();
    payload.round = "Jornada 7";

    await importFlashscoreMatch(db, payload);

    expect(transaction.league.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [
          { id: "champions-league" },
          { slug: "champions-league" },
          { externalId: "champions-league" },
        ],
      },
    });
    expect(transaction.match.upsert.mock.calls[0][0].create).toEqual(
      expect.objectContaining({
        season: "2025-2026",
        round: "Jornada 7",
        kickoff: new Date("2025-11-27T01:00:00.000Z"),
      }),
    );
  });

  it("matches LaLiga against La Liga using normalized names", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();
    payload.league = {
      name: "LaLiga",
      slug: "laliga",
      url: "https://www.flashscore.es/futbol/espana/laliga/",
    };
    transaction.league.findFirst.mockResolvedValue(null);
    transaction.league.findMany.mockResolvedValue([
      { id: "la-liga-id", name: "La Liga", slug: "la-liga" },
    ]);

    await importFlashscoreMatch(db, payload);

    expect(transaction.match.upsert.mock.calls[0][0].create.leagueId).toBe(
      "la-liga-id",
    );
  });

  it("requires --league for an older JSON without league data", async () => {
    const { db } = createDbMock();
    const payload = createFlashscorePayload();
    delete payload.league;

    await expect(importFlashscoreMatch(db, payload)).rejects.toThrow(
      "El JSON no incluye la liga",
    );
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("imports separate statistics for both halves", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();
    payload.statistics["1er-tiempo"] = {
      ...structuredClone(payload.statistics.general),
      period: "1er-tiempo",
    };
    payload.statistics["2do-tiempo"] = {
      ...structuredClone(payload.statistics.general),
      period: "2do-tiempo",
    };

    const result = await importFlashscoreMatch(db, payload, options);

    expect(result.teamStatistics).toBe(6);
    expect(
      transaction.matchStatistic.deleteMany.mock.calls.map(
        ([call]) => call.where.period,
      ),
    ).toEqual(["FULL_TIME", "FIRST_HALF", "SECOND_HALF"]);
  });

  it("does not overwrite local team logos", async () => {
    const { db, transaction } = createDbMock();

    await importFlashscoreMatch(db, createFlashscorePayload(), options);

    for (const call of transaction.team.update.mock.calls) {
      expect(call[0].data).not.toHaveProperty("logo");
    }
  });

  it("imports final odds for every bookmaker and option", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();
    payload.schemaVersion = 4;
    payload.oddsMarkets = [
      {
        key: "FULL_TIME_RESULT:FULL_TIME:main",
        type: "FULL_TIME_RESULT",
        name: "1X2",
        period: "FULL_TIME",
        line: null,
        eventStatus: "FINISHED",
        capturedAt: "2025-11-27T09:20:00.000Z",
        options: [
          { code: "HOME", label: "1", sortOrder: 0 },
          { code: "AWAY", label: "2", sortOrder: 1 },
        ],
        quotes: [
          {
            bookmaker: {
              externalId: "749",
              name: "Casa",
              logo: "https://static.flashscore.com/749.png",
            },
            optionCode: "HOME",
            odds: 7,
            status: "ACTIVE",
          },
          {
            bookmaker: {
              externalId: "749",
              name: "Casa",
              logo: "https://static.flashscore.com/749.png",
            },
            optionCode: "AWAY",
            odds: 1.41,
            status: "WITHDRAWN",
          },
        ],
      },
    ];

    const result = await importFlashscoreMatch(db, payload, options);

    expect(result).toMatchObject({
      oddsMarkets: 1,
      oddsQuotes: 2,
      bookmakers: 1,
    });
    expect(transaction.matchMarket.deleteMany).toHaveBeenCalledWith({
      where: { matchId: "match-id" },
    });
    expect(transaction.matchMarket.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ status: "CLOSED", line: null }),
    });
    expect(transaction.matchOddsQuote.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          bookmakerId: "bookmaker-749",
          optionId: "option-HOME",
          odds: 7,
          status: "ACTIVE",
        }),
        expect.objectContaining({
          optionId: "option-AWAY",
          odds: 1.41,
          status: "WITHDRAWN",
        }),
      ],
    });
  });

  it("imports lineups without deleting player participation", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();
    payload.schemaVersion = 3;
    payload.lineups = {
      extractedAt: "2025-11-27T09:15:00.000Z",
      home: {
        side: "HOME",
        formation: "4-3-3",
        players: [
          {
            externalId: "lineup-player-1",
            name: "Jugador Ausente",
            role: "ABSENT",
            shirtNumber: null,
            isCaptain: false,
            isGoalkeeper: false,
            lineupOrder: 0,
            absenceReason: "SUSPENSION",
            absenceDetail: "Tarjeta roja",
          },
        ],
      },
      away: null,
    };

    const result = await importFlashscoreMatch(db, payload, options);

    expect(result).toMatchObject({ lineups: 1, lineupPlayers: 1 });
    expect(transaction.matchLineup.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          matchId_teamId: { matchId: "match-id", teamId: "home-team-id" },
        },
      }),
    );
    expect(transaction.matchLineupPlayer.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          playerId: "player-lineup-player-1",
          absenceReason: "SUSPENSION",
          absenceDetail: "Tarjeta roja",
        }),
      ],
    });
    expect(
      transaction.player.upsert.mock.calls.find(
        ([call]) => call.where.externalId === "lineup-player-1",
      )[0].update,
    ).toEqual({});
    expect(transaction.matchPlayer.deleteMany).toHaveBeenCalledTimes(1);
    expect(transaction.matchPlayerStatistic.createMany).toHaveBeenCalledTimes(
      1,
    );
  });

  it("replaces imported scopes when the same JSON is imported again", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();

    await importFlashscoreMatch(db, payload, options);
    await importFlashscoreMatch(db, payload, options);

    expect(transaction.match.upsert).toHaveBeenCalledTimes(2);
    expect(transaction.matchStatistic.deleteMany).toHaveBeenCalledTimes(2);
    expect(transaction.matchPlayer.deleteMany).toHaveBeenCalledTimes(2);
    expect(transaction.matchIncident.deleteMany).toHaveBeenCalledTimes(2);
    expect(transaction.player.upsert).toHaveBeenCalledTimes(10);
  });

  it("leaves optional blocks untouched when they are absent", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();
    delete payload.summary;
    delete payload.statistics;
    delete payload.playerStatistics;

    const result = await importFlashscoreMatch(db, payload, options);

    expect(result.teamStatistics).toBe(0);
    expect(result.players).toBe(0);
    expect(result.incidents).toBe(0);
    expect(transaction.matchStatistic.deleteMany).not.toHaveBeenCalled();
    expect(transaction.matchPlayer.deleteMany).not.toHaveBeenCalled();
    expect(transaction.matchIncident.deleteMany).not.toHaveBeenCalled();
    expect(transaction.matchLineup.upsert).not.toHaveBeenCalled();
    expect(transaction.matchLineupPlayer.deleteMany).not.toHaveBeenCalled();
    expect(transaction.matchMarket.deleteMany).not.toHaveBeenCalled();
    expect(transaction.match.upsert.mock.calls[0][0].update).not.toHaveProperty(
      "refereeName",
    );
    expect(transaction.match.upsert.mock.calls[0][0].update).not.toHaveProperty(
      "homeHalfTimeScore",
    );
  });

  it("deduplicates identical incidents before saving them", async () => {
    const { db, transaction } = createDbMock();
    const payload = createFlashscorePayload();
    payload.summary.incidents.push(payload.summary.incidents[0]);

    const result = await importFlashscoreMatch(db, payload, options);

    expect(result.incidents).toBe(2);
    expect(transaction.matchIncident.create).toHaveBeenCalledTimes(2);
  });

  it("rejects an unknown team before creating the match", async () => {
    const { db, transaction } = createDbMock();
    transaction.team.findUnique.mockImplementation(({ where }) => {
      if (where.externalId === "CfGfA0gO" || where.slug === "psv") {
        return Promise.resolve(null);
      }
      if (where.externalId === "W8mj7MDD") {
        return Promise.resolve({
          id: "home-team-id",
          externalId: "W8mj7MDD",
          slug: "real-madrid",
        });
      }
      return Promise.resolve(null);
    });

    await expect(
      importFlashscoreMatch(db, createFlashscorePayload(), options),
    ).rejects.toThrow('El equipo visitante "PSV"');
    expect(transaction.match.upsert).not.toHaveBeenCalled();
  });

  it("rejects a player assigned to the wrong team before opening a transaction", async () => {
    const { db } = createDbMock();
    const payload = createFlashscorePayload();
    payload.playerStatistics.players[0].team.externalId = "CfGfA0gO";

    await expect(importFlashscoreMatch(db, payload, options)).rejects.toThrow(
      "no pertenece al equipo HOME",
    );
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("links explicit team references when Flashscore uses different slugs", async () => {
    const { db, transaction } = createDbMock();
    transaction.team.findFirst.mockImplementation(({ where }) => {
      const reference = where.OR[1].slug;
      const teams = {
        espanyol: { id: "espanyol-id", externalId: null, slug: "espanyol" },
        "real-madrid": {
          id: "real-madrid-id",
          externalId: null,
          slug: "real-madrid",
        },
      };
      return Promise.resolve(teams[reference] || null);
    });
    const payload = createFlashscorePayload();
    payload.teams.home.slug = "rcd-espanyol";

    await importFlashscoreMatch(db, payload, {
      ...options,
      homeTeam: "espanyol",
      awayTeam: "real-madrid",
    });

    expect(transaction.team.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "espanyol-id" },
        data: expect.objectContaining({ externalId: "W8mj7MDD" }),
      }),
    );
    expect(transaction.team.findUnique).not.toHaveBeenCalled();
  });

  it("links a team found by slug when its externalId is not set", async () => {
    const { db, transaction } = createDbMock();
    transaction.team.findUnique.mockImplementation(({ where }) => {
      if (where.externalId) return Promise.resolve(null);
      const ids = { "real-madrid": "home-team-id", psv: "away-team-id" };
      return Promise.resolve({
        id: ids[where.slug],
        externalId: null,
        slug: where.slug,
      });
    });

    await importFlashscoreMatch(db, createFlashscorePayload(), options);

    expect(transaction.team.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "home-team-id" },
        data: expect.objectContaining({ externalId: "W8mj7MDD" }),
      }),
    );
  });
});

describe("normalizeMatchStatus", () => {
  it.each([
    ["Finalizado", "FINISHED"],
    ["En vivo", "LIVE"],
    ["Aplazado", "POSTPONED"],
    ["Cancelado", "CANCELLED"],
    ["Programado", "SCHEDULED"],
  ])("maps %s to %s", (source, expected) => {
    expect(normalizeMatchStatus(source)).toBe(expected);
  });

  it("rejects an unknown status", () => {
    expect(() => normalizeMatchStatus("Estado raro")).toThrow(
      "No se reconoce el estado del partido",
    );
  });
});
