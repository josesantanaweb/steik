import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMatch,
  deleteMatch,
  getMatchById,
  getMatches,
  getTeamMatches,
  updateMatch,
} from "./actions";

const mocks = vi.hoisted(() => ({
  matchCount: vi.fn(),
  matchFindMany: vi.fn(),
  matchFindUnique: vi.fn(),
  matchCreate: vi.fn(),
  matchUpdate: vi.fn(),
  matchDelete: vi.fn(),
  leagueFindUnique: vi.fn(),
  teamFindFirst: vi.fn(),
  teamFindMany: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  db: {
    match: {
      count: mocks.matchCount,
      findMany: mocks.matchFindMany,
      findUnique: mocks.matchFindUnique,
      create: mocks.matchCreate,
      update: mocks.matchUpdate,
      delete: mocks.matchDelete,
    },
    league: { findUnique: mocks.leagueFindUnique },
    team: {
      findFirst: mocks.teamFindFirst,
      findMany: mocks.teamFindMany,
    },
    $transaction: mocks.transaction,
  },
  isPrismaError: (error: unknown) =>
    typeof error === "object" && error !== null && "code" in error,
}));

const leagueId = "550e8400-e29b-41d4-a716-446655440000";
const homeTeamId = "550e8400-e29b-41d4-a716-446655440001";
const awayTeamId = "550e8400-e29b-41d4-a716-446655440002";
const match = {
  id: "match-1",
  externalId: null,
  kickoff: new Date("2026-04-28T13:00:00.000Z"),
  status: "SCHEDULED",
  season: "2025-2026",
  round: null,
  homeScore: null,
  awayScore: null,
  leagueId,
  homeTeamId,
  awayTeamId,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
  league: { id: leagueId, name: "La Liga" },
  homeTeam: { id: homeTeamId, name: "Real Madrid" },
  awayTeam: { id: awayTeamId, name: "Roma" },
};
const validMatch = {
  kickoff: "2026-04-28T13:00:00.000Z",
  season: "2025-2026",
  leagueId,
  homeTeamId,
  awayTeamId,
};

describe("matches actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects an invalid status filter", async () => {
    const result = await getMatches(new URLSearchParams({ status: "UNKNOWN" }));

    expect(result).toMatchObject({ success: false, status: 400 });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("lists matches filtered by team and status", async () => {
    mocks.transaction.mockResolvedValue([1, [match]]);

    const result = await getMatches(
      new URLSearchParams({ teamId: homeTeamId, status: "SCHEDULED" }),
    );

    expect(mocks.matchFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: "SCHEDULED",
          AND: [{ OR: [{ homeTeamId }, { awayTeamId: homeTeamId }] }],
        },
      }),
    );
    expect(result).toMatchObject({
      success: true,
      data: { data: [match], total: 1 },
    });
  });

  it("lists complete matches for a team id or slug", async () => {
    const team = {
      id: homeTeamId,
      name: "Real Madrid",
      slug: "real-madrid",
    };
    mocks.teamFindFirst.mockResolvedValue(team);
    mocks.transaction.mockResolvedValue([1, [match]]);

    const result = await getTeamMatches(
      "real-madrid",
      new URLSearchParams({ limit: "5" }),
    );

    expect(mocks.teamFindFirst).toHaveBeenCalledWith({
      where: { OR: [{ id: "real-madrid" }, { slug: "real-madrid" }] },
    });
    expect(mocks.matchFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { OR: [{ homeTeamId }, { awayTeamId: homeTeamId }] },
        orderBy: { kickoff: "desc" },
        take: 5,
      }),
    );
    expect(mocks.matchFindMany.mock.calls[0][0].include).toEqual(
      expect.objectContaining({
        statistics: expect.any(Object),
        players: expect.any(Object),
        incidents: expect.any(Object),
      }),
    );
    expect(result).toMatchObject({
      success: true,
      status: 200,
      data: { team, data: [match], total: 1, limit: 5 },
    });
  });

  it("returns not found when listing matches for an unknown team", async () => {
    mocks.teamFindFirst.mockResolvedValue(null);

    const result = await getTeamMatches("unknown", new URLSearchParams());

    expect(result).toMatchObject({ success: false, status: 404 });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("gets a match with its relations", async () => {
    mocks.matchFindUnique.mockResolvedValue(match);

    const result = await getMatchById(match.id);

    expect(result).toMatchObject({ success: true, status: 200, data: match });
    const include = mocks.matchFindUnique.mock.calls[0][0].include;
    expect(include).toEqual(
      expect.objectContaining({
        statistics: expect.any(Object),
        players: expect.any(Object),
        incidents: expect.any(Object),
        markets: expect.any(Object),
      }),
    );
    expect(include.incidents.include.players.include.player).toBe(true);
    expect(include.statistics.include).toBeUndefined();
    expect(
      include.markets.include.oddsSnapshot.include.quotes.include.bookmaker,
    ).toBe(true);
  });

  it("rejects a match with the same home and away team", async () => {
    const result = await createMatch({ ...validMatch, awayTeamId: homeTeamId });

    expect(result).toMatchObject({ success: false, status: 400 });
    expect(mocks.matchCreate).not.toHaveBeenCalled();
  });

  it("rejects teams outside the selected league", async () => {
    mocks.leagueFindUnique.mockResolvedValue({ id: leagueId });
    mocks.teamFindMany.mockResolvedValue([
      { id: homeTeamId, leagueId },
      { id: awayTeamId, leagueId: "another-league" },
    ]);

    const result = await createMatch(validMatch);

    expect(result).toMatchObject({ success: false, status: 400 });
    expect(mocks.matchCreate).not.toHaveBeenCalled();
  });

  it("creates a match after validating its relations", async () => {
    mocks.leagueFindUnique.mockResolvedValue({ id: leagueId });
    mocks.teamFindMany.mockResolvedValue([
      { id: homeTeamId, leagueId },
      { id: awayTeamId, leagueId },
    ]);
    mocks.matchCreate.mockResolvedValue(match);

    const result = await createMatch(validMatch);

    expect(result).toMatchObject({ success: true, status: 201, data: match });
  });

  it("validates merged teams when updating a match", async () => {
    mocks.matchFindUnique.mockResolvedValue(match);

    const result = await updateMatch(match.id, { awayTeamId: homeTeamId });

    expect(result).toMatchObject({ success: false, status: 400 });
    expect(mocks.matchUpdate).not.toHaveBeenCalled();
  });

  it("returns not found when deleting a missing match", async () => {
    mocks.matchDelete.mockRejectedValue({ code: "P2025" });

    const result = await deleteMatch(match.id);

    expect(result).toMatchObject({ success: false, status: 404 });
  });
});
