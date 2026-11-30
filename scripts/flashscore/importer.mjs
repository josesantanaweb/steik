import { MatchStatus } from "@prisma/client";
import { DEFAULT_TIME_ZONE, FULL_TIME_PERIOD } from "./constants.mjs";
import { importIncidents } from "./incidents.mjs";
import { parseFlashscoreMatch } from "./schema.mjs";
import { getSeasonFromLocalDate, zonedDateTimeToUtc } from "./utils/date.mjs";
import {
  flattenMatchStatistics,
  flattenPlayerStatistics,
} from "./utils/statistics.mjs";

const normalizeText = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

export function normalizeMatchStatus(sourceStatus) {
  const status = normalizeText(sourceStatus);
  const statuses = new Map([
    ["finalizado", MatchStatus.FINISHED],
    ["finished", MatchStatus.FINISHED],
    ["aplazado", MatchStatus.POSTPONED],
    ["postponed", MatchStatus.POSTPONED],
    ["cancelado", MatchStatus.CANCELLED],
    ["cancelled", MatchStatus.CANCELLED],
    ["programado", MatchStatus.SCHEDULED],
    ["scheduled", MatchStatus.SCHEDULED],
    ["no iniciado", MatchStatus.SCHEDULED],
    ["not started", MatchStatus.SCHEDULED],
    ["en vivo", MatchStatus.LIVE],
    ["live", MatchStatus.LIVE],
    ["descanso", MatchStatus.LIVE],
    ["halftime", MatchStatus.LIVE],
    ["1er tiempo", MatchStatus.LIVE],
    ["primer tiempo", MatchStatus.LIVE],
    ["2do tiempo", MatchStatus.LIVE],
    ["segundo tiempo", MatchStatus.LIVE],
    ["prorroga", MatchStatus.LIVE],
    ["extra time", MatchStatus.LIVE],
  ]);

  const normalized = statuses.get(status);
  if (!normalized) {
    throw new Error(`No se reconoce el estado del partido: ${sourceStatus}`);
  }
  return normalized;
}

function normalizeOptions(options, data) {
  if (!options.league && !data.league) {
    throw new Error(
      "El JSON no incluye la liga; vuelve a exportarlo o indica --league",
    );
  }

  return {
    ...options,
    timeZone: options.timeZone?.trim() || DEFAULT_TIME_ZONE,
    season:
      options.season?.trim() || getSeasonFromLocalDate(data.startTime.local),
    round: options.round?.trim() || data.round || undefined,
  };
}

function validatePlayers(data) {
  if (!data.playerStatistics) return;

  for (const player of data.playerStatistics.players) {
    const side = player.team.side.toLowerCase();
    const expectedTeam = data.teams[side];
    if (player.team.externalId !== expectedTeam.externalId) {
      throw new Error(
        `El jugador ${player.name} no pertenece al equipo ${player.team.side} del partido`,
      );
    }
  }
}

async function resolveLeague(db, reference, sourceLeague) {
  const directReference = reference || sourceLeague?.slug;
  const league = await db.league.findFirst({
    where: {
      OR: [
        { id: directReference },
        { slug: directReference },
        { externalId: directReference },
      ],
    },
  });

  if (league) return league;
  if (reference) {
    throw new Error(`La liga "${reference}" no está registrada`);
  }

  const normalizedName = normalizeText(sourceLeague.name).replace(
    /[^a-z0-9]/g,
    "",
  );
  const leagues = await db.league.findMany();
  const matches = leagues.filter(
    (candidate) =>
      normalizeText(candidate.name).replace(/[^a-z0-9]/g, "") ===
      normalizedName,
  );

  if (matches.length === 1) return matches[0];
  if (matches.length > 1) {
    throw new Error(
      `La liga "${sourceLeague.name}" es ambigua; indica --league`,
    );
  }
  throw new Error(
    `La liga "${sourceLeague.name}" no está registrada; indica --league`,
  );
}

async function resolveTeam(db, sourceTeam, side, reference) {
  let team;

  if (reference) {
    team = await db.team.findFirst({
      where: {
        OR: [{ id: reference }, { slug: reference }, { externalId: reference }],
      },
    });
    if (!team) {
      throw new Error(
        `No se encontró el equipo ${side} indicado: "${reference}"`,
      );
    }
    if (team.externalId && team.externalId !== sourceTeam.externalId) {
      throw new Error(
        `El equipo ${side} "${reference}" ya está vinculado a otro externalId`,
      );
    }
    return team;
  }

  team = await db.team.findUnique({
    where: { externalId: sourceTeam.externalId },
  });

  if (!team) {
    const teamBySlug = await db.team.findUnique({
      where: { slug: sourceTeam.slug },
    });
    if (
      teamBySlug &&
      (!teamBySlug.externalId ||
        teamBySlug.externalId === sourceTeam.externalId)
    ) {
      team = teamBySlug;
    }
  }

  if (!team) {
    throw new Error(
      `El equipo ${side} "${sourceTeam.name}" (${sourceTeam.externalId}) no está registrado`,
    );
  }

  return team;
}

async function updateTeam(db, team, sourceTeam) {
  return db.team.update({
    where: { id: team.id },
    data: {
      externalId: sourceTeam.externalId,
      name: sourceTeam.name,
    },
  });
}

function getMatchData(data, options, league, homeTeam, awayTeam) {
  const summary = data.summary?.matchInfo;
  const halfTimeScore = data.summary?.periods?.find(
    (period) => period.key === "FIRST_HALF",
  )?.score;
  const base = {
    externalId: data.eventId,
    kickoff: zonedDateTimeToUtc(data.startTime.local, options.timeZone),
    status: normalizeMatchStatus(data.status),
    season: options.season,
    homeScore: data.score.home,
    awayScore: data.score.away,
    leagueId: league.id,
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
  };

  return {
    create: {
      ...base,
      round: options.round ?? null,
      homeHalfTimeScore: halfTimeScore?.home ?? null,
      awayHalfTimeScore: halfTimeScore?.away ?? null,
      refereeName: summary?.referee?.name ?? null,
      refereeCountry: summary?.referee?.country ?? null,
      venueName: summary?.venue?.name ?? null,
      venueCity: summary?.venue?.city ?? null,
    },
    update: {
      ...base,
      ...(options.round !== undefined ? { round: options.round } : {}),
      ...(data.summary
        ? {
            homeHalfTimeScore: halfTimeScore?.home ?? null,
            awayHalfTimeScore: halfTimeScore?.away ?? null,
            refereeName: summary?.referee?.name ?? null,
            refereeCountry: summary?.referee?.country ?? null,
            venueName: summary?.venue?.name ?? null,
            venueCity: summary?.venue?.city ?? null,
          }
        : {}),
    },
  };
}

async function importTeamStatistics(db, matchId, periods, teams) {
  let count = 0;

  for (const period of periods) {
    await db.matchStatistic.deleteMany({
      where: { matchId, period: period.period },
    });

    const rows = period.rows.map((row) => ({
      matchId,
      teamId: teams[row.side].id,
      key: row.key,
      name: row.name,
      section: row.section,
      period: period.period,
      value: row.value,
      completed: row.completed,
      attempts: row.attempts,
    }));

    if (rows.length > 0) {
      const result = await db.matchStatistic.createMany({ data: rows });
      count += result.count;
    }
  }

  return count;
}

async function importLineups(db, matchId, lineups, teams) {
  let lineupCount = 0;
  let playerCount = 0;

  for (const side of ["HOME", "AWAY"]) {
    const source = lineups[side.toLowerCase()];
    if (!source) continue;
    if (source.side !== side) {
      throw new Error(`La alineación ${side} tiene un side inconsistente`);
    }

    const lineup = await db.matchLineup.upsert({
      where: { matchId_teamId: { matchId, teamId: teams[side].id } },
      create: {
        matchId,
        teamId: teams[side].id,
        side,
        formation: source.formation,
        extractedAt: lineups.extractedAt,
      },
      update: {
        side,
        formation: source.formation,
        extractedAt: lineups.extractedAt,
      },
    });
    await db.matchLineupPlayer.deleteMany({ where: { lineupId: lineup.id } });

    const rows = [];
    for (const player of source.players) {
      const savedPlayer = await db.player.upsert({
        where: { externalId: player.externalId },
        create: { externalId: player.externalId, name: player.name },
        update: {},
      });
      rows.push({
        lineupId: lineup.id,
        playerId: savedPlayer.id,
        role: player.role,
        shirtNumber: player.shirtNumber,
        isCaptain: player.isCaptain,
        isGoalkeeper: player.isGoalkeeper,
        lineupOrder: player.lineupOrder,
        absenceReason: player.absenceReason,
        absenceDetail: player.absenceDetail,
      });
    }

    if (rows.length > 0) {
      await db.matchLineupPlayer.createMany({ data: rows });
    }
    lineupCount += 1;
    playerCount += rows.length;
  }

  return { lineups: lineupCount, lineupPlayers: playerCount };
}

async function importPlayers(db, matchId, playerStatistics) {
  await db.matchPlayer.deleteMany({ where: { matchId } });

  const participationIds = new Map();
  for (const player of playerStatistics.players) {
    const savedPlayer = await db.player.upsert({
      where: { externalId: player.externalId },
      create: { externalId: player.externalId, name: player.name },
      update: { name: player.name },
    });
    const participation = await db.matchPlayer.upsert({
      where: {
        matchId_playerId: { matchId, playerId: savedPlayer.id },
      },
      create: {
        matchId,
        playerId: savedPlayer.id,
        teamId: player.team.id,
        side: player.team.side,
        position: player.position,
        photo: player.photo,
      },
      update: {
        teamId: player.team.id,
        side: player.team.side,
        position: player.position,
        photo: player.photo,
      },
    });
    participationIds.set(player.externalId, participation.id);
  }

  const statisticRows = flattenPlayerStatistics(playerStatistics.players).map(
    (statistic) => ({
      matchPlayerId: participationIds.get(statistic.playerExternalId),
      key: statistic.key,
      name: statistic.name,
      period: FULL_TIME_PERIOD,
      value: statistic.value,
      completed: statistic.completed,
      attempts: statistic.attempts,
    }),
  );
  if (statisticRows.length > 0) {
    await db.matchPlayerStatistic.createMany({ data: statisticRows });
  }

  return {
    players: playerStatistics.players.length,
    statistics: statisticRows.length,
  };
}

async function importOddsMarkets(db, matchId, markets) {
  await db.matchMarket.deleteMany({ where: { matchId } });
  const bookmakers = new Map();
  let quoteCount = 0;

  for (const source of markets) {
    const market = await db.market.upsert({
      where: { type: source.type },
      create: { type: source.type, name: source.name },
      update: { name: source.name },
    });
    const matchMarket = await db.matchMarket.create({
      data: {
        key: source.key,
        line: source.line,
        period: source.period,
        status: source.eventStatus === "FINISHED" ? "CLOSED" : "OPEN",
        matchId,
        marketId: market.id,
      },
    });
    const snapshot = await db.matchOddsSnapshot.create({
      data: {
        matchMarketId: matchMarket.id,
        capturedAt: source.capturedAt,
        eventStatus: source.eventStatus,
      },
    });
    const options = new Map();

    for (const option of source.options) {
      const savedOption = await db.matchMarketOption.create({
        data: {
          code: option.code,
          label: option.label,
          sortOrder: option.sortOrder,
          matchMarketId: matchMarket.id,
        },
      });
      options.set(option.code, savedOption.id);
    }

    const rows = [];
    for (const quote of source.quotes) {
      let bookmaker = bookmakers.get(quote.bookmaker.externalId);
      if (!bookmaker) {
        bookmaker = await db.bookmaker.upsert({
          where: { externalId: quote.bookmaker.externalId },
          create: quote.bookmaker,
          update: {
            name: quote.bookmaker.name,
            logo: quote.bookmaker.logo,
          },
        });
        bookmakers.set(quote.bookmaker.externalId, bookmaker);
      }
      rows.push({
        snapshotId: snapshot.id,
        bookmakerId: bookmaker.id,
        optionId: options.get(quote.optionCode),
        odds: quote.odds,
        status: quote.status,
      });
    }

    if (rows.length > 0) {
      await db.matchOddsQuote.createMany({ data: rows });
      quoteCount += rows.length;
    }
  }

  return {
    oddsMarkets: markets.length,
    oddsQuotes: quoteCount,
    bookmakers: bookmakers.size,
  };
}

export async function importFlashscoreMatch(db, input, options = {}) {
  const data = parseFlashscoreMatch(input);
  const resolvedOptions = normalizeOptions(options, data);
  validatePlayers(data);
  const periods = data.statistics
    ? flattenMatchStatistics(data.statistics)
    : [];

  return db.$transaction(
    async (transaction) => {
      const league = await resolveLeague(
        transaction,
        resolvedOptions.league,
        data.league,
      );
      const resolvedHomeTeam = await resolveTeam(
        transaction,
        data.teams.home,
        "local",
        resolvedOptions.homeTeam,
      );
      const resolvedAwayTeam = await resolveTeam(
        transaction,
        data.teams.away,
        "visitante",
        resolvedOptions.awayTeam,
      );
      const homeTeam = await updateTeam(
        transaction,
        resolvedHomeTeam,
        data.teams.home,
      );
      const awayTeam = await updateTeam(
        transaction,
        resolvedAwayTeam,
        data.teams.away,
      );
      const matchData = getMatchData(
        data,
        resolvedOptions,
        league,
        homeTeam,
        awayTeam,
      );
      const match = await transaction.match.upsert({
        where: { externalId: data.eventId },
        create: matchData.create,
        update: matchData.update,
      });

      const teams = { HOME: homeTeam, AWAY: awayTeam };
      const enrichedPlayers = data.playerStatistics
        ? {
            ...data.playerStatistics,
            players: data.playerStatistics.players.map((player) => ({
              ...player,
              team: {
                ...player.team,
                id: teams[player.team.side].id,
              },
            })),
          }
        : null;
      const teamStatistics = data.statistics
        ? await importTeamStatistics(transaction, match.id, periods, teams)
        : 0;
      const players = enrichedPlayers
        ? await importPlayers(transaction, match.id, enrichedPlayers)
        : { players: 0, statistics: 0 };
      const lineupResult = data.lineups
        ? await importLineups(transaction, match.id, data.lineups, teams)
        : { lineups: 0, lineupPlayers: 0 };
      const oddsResult = data.oddsMarkets
        ? await importOddsMarkets(transaction, match.id, data.oddsMarkets)
        : { oddsMarkets: 0, oddsQuotes: 0, bookmakers: 0 };
      const incidentResult = data.summary
        ? await importIncidents(
            transaction,
            match.id,
            data.summary.incidents ?? [],
            teams,
          )
        : { incidents: 0, incidentPlayers: 0 };

      return {
        matchId: match.id,
        externalId: data.eventId,
        homeTeam: homeTeam.name,
        awayTeam: awayTeam.name,
        teamStatistics,
        ...players,
        ...lineupResult,
        ...oddsResult,
        ...incidentResult,
      };
    },
    { timeout: 30000 },
  );
}
