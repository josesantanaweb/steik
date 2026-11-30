import { z } from "zod";
import { COMPATIBLE_FLASHSCORE_SCHEMA_VERSIONS } from "./constants.mjs";

const requiredText = z.string().trim().min(1);
const nullableText = z.string().trim().min(1).nullable();
const nullableUrl = z.string().url().nullable();
const isoDate = z.string().datetime({ offset: true });
const nullableNumber = z.number().finite().nullable();
const nullableCount = z.number().int().nonnegative().nullable();
const scoreSchema = z.object({
  raw: z.string(),
  home: nullableCount,
  away: nullableCount,
});

const statisticValueSchema = z.object({
  value: nullableNumber,
  completed: nullableCount,
  attempts: nullableCount,
});

const metricSchema = statisticValueSchema.extend({
  key: requiredText,
  name: requiredText,
});

const teamSchema = z.object({
  externalId: requiredText,
  name: requiredText,
  slug: requiredText,
  logo: nullableUrl,
});

const matchStatisticSchema = z.object({
  key: requiredText,
  name: requiredText,
  home: statisticValueSchema,
  away: statisticValueSchema,
});

const matchPeriodSchema = z.object({
  period: requiredText,
  extractedAt: isoDate,
  sections: z.array(
    z.object({
      name: requiredText,
      statistics: z.array(matchStatisticSchema),
    }),
  ),
});

const playerSchema = z.object({
  externalId: requiredText,
  name: requiredText,
  position: nullableText,
  photo: nullableUrl,
  team: z.object({
    externalId: requiredText,
    side: z.enum(["HOME", "AWAY"]),
  }),
  statistics: z.record(metricSchema),
});

const lineupSchema = z.object({
  side: z.enum(["HOME", "AWAY"]),
  formation: nullableText,
  players: z.array(
    z.object({
      externalId: requiredText,
      name: requiredText,
      role: z.enum(["STARTER", "SUBSTITUTE", "ABSENT"]),
      shirtNumber: nullableCount,
      isCaptain: z.boolean(),
      isGoalkeeper: z.boolean(),
      lineupOrder: z.number().int().nonnegative(),
      absenceReason: z
        .enum(["INJURY", "SUSPENSION", "ILLNESS", "OTHER", "UNKNOWN"])
        .nullable(),
      absenceDetail: nullableText,
    }),
  ),
});

const oddsMarketSchema = z.object({
  key: requiredText,
  type: z.enum([
    "FULL_TIME_RESULT",
    "DOUBLE_CHANCE",
    "TOTAL_GOALS",
    "ASIAN_HANDICAP",
    "BOTH_TEAMS_SCORE",
    "EUROPEAN_HANDICAP",
    "DRAW_NO_BET",
    "CORRECT_SCORE",
    "HALF_TIME_FULL_TIME",
    "ODD_EVEN",
  ]),
  name: requiredText,
  period: z.enum(["FULL_TIME", "FIRST_HALF", "SECOND_HALF"]),
  line: nullableText,
  eventStatus: requiredText,
  capturedAt: isoDate,
  options: z.array(
    z.object({
      code: requiredText,
      label: requiredText,
      sortOrder: z.number().int().nonnegative(),
    }),
  ),
  quotes: z.array(
    z.object({
      bookmaker: z.object({
        externalId: requiredText,
        name: requiredText,
        logo: nullableUrl,
      }),
      optionCode: requiredText,
      odds: z.number().finite().positive(),
      status: z.enum(["ACTIVE", "WITHDRAWN"]),
    }),
  ),
});

const matchInfoSchema = z.object({
  referee: z.object({ name: nullableText, country: nullableText }).nullable(),
  venue: z.object({ name: nullableText, city: nullableText }).nullable(),
});

const incidentSchema = z.object({
  period: requiredText,
  minute: nullableCount,
  addedMinute: nullableCount,
  side: z.enum(["HOME", "AWAY"]).nullable(),
  type: requiredText,
  description: nullableText,
  players: z.array(
    z.object({
      externalId: requiredText,
      name: requiredText,
      role: z.enum(["MAIN", "ASSIST", "IN", "OUT"]),
    }),
  ),
});

export const FlashscoreMatchSchema = z
  .object({
    source: z.literal("flashscore"),
    schemaVersion: z
      .number()
      .int()
      .refine(
        (version) => COMPATIBLE_FLASHSCORE_SCHEMA_VERSIONS.includes(version),
        "La versión del JSON de Flashscore no es compatible",
      ),
    eventId: requiredText,
    url: z.string().url(),
    extractedAt: isoDate,
    league: z
      .object({ name: requiredText, slug: requiredText, url: z.string().url() })
      .nullable()
      .optional(),
    teams: z.object({ home: teamSchema, away: teamSchema }),
    score: scoreSchema,
    status: requiredText,
    round: nullableText.optional(),
    startTime: z.object({ raw: requiredText, local: requiredText }),
    summary: z
      .object({
        extractedAt: isoDate,
        matchInfo: matchInfoSchema,
        incidents: z.array(incidentSchema).optional(),
        periods: z
          .array(z.object({ key: requiredText, score: scoreSchema.nullable() }))
          .optional(),
      })
      .optional(),
    statistics: z.record(matchPeriodSchema).optional(),
    oddsMarkets: z.array(oddsMarketSchema).optional(),
    lineups: z
      .object({
        extractedAt: isoDate,
        home: lineupSchema.nullable(),
        away: lineupSchema.nullable(),
      })
      .optional(),
    playerStatistics: z
      .object({
        players: z.array(playerSchema),
        totalPlayers: z.number().int().nonnegative(),
        extractedAt: isoDate,
      })
      .optional(),
  })
  .superRefine((data, context) => {
    if (data.teams.home.externalId === data.teams.away.externalId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["teams", "away", "externalId"],
        message: "Los equipos local y visitante deben ser distintos",
      });
    }

    const { home, away, raw } = data.score;
    if ((home === null) !== (away === null)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["score"],
        message: "El marcador debe incluir ambos equipos o ninguno",
      });
    }

    if (home !== null && away !== null) {
      const parsedScore = raw.match(/(\d+)\s*-\s*(\d+)/);
      if (
        !parsedScore ||
        Number(parsedScore[1]) !== home ||
        Number(parsedScore[2]) !== away
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["score"],
          message: "El marcador numérico no coincide con score.raw",
        });
      }
    }

    const marketKeys = new Set();
    data.oddsMarkets?.forEach((market, marketIndex) => {
      if (marketKeys.has(market.key)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["oddsMarkets", marketIndex, "key"],
          message: "El mercado aparece más de una vez",
        });
      }
      marketKeys.add(market.key);
      const optionCodes = new Set(market.options.map((option) => option.code));
      const quoteKeys = new Set();
      market.quotes.forEach((quote, quoteIndex) => {
        if (!optionCodes.has(quote.optionCode)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "oddsMarkets",
              marketIndex,
              "quotes",
              quoteIndex,
              "optionCode",
            ],
            message: "La cuota pertenece a una opción que no existe",
          });
        }
        const quoteKey = `${quote.bookmaker.externalId}:${quote.optionCode}`;
        if (quoteKeys.has(quoteKey)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["oddsMarkets", marketIndex, "quotes", quoteIndex],
            message: "La casa y la opción aparecen más de una vez",
          });
        }
        quoteKeys.add(quoteKey);
      });
    });

    const players = data.playerStatistics?.players;
    if (!players || !data.playerStatistics) return;

    if (players.length !== data.playerStatistics.totalPlayers) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["playerStatistics", "totalPlayers"],
        message: "totalPlayers no coincide con la cantidad de jugadores",
      });
    }

    const playerIds = new Set();
    players.forEach((player, index) => {
      if (playerIds.has(player.externalId)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["playerStatistics", "players", index, "externalId"],
          message: "El jugador aparece más de una vez",
        });
      }
      playerIds.add(player.externalId);

      for (const [key, statistic] of Object.entries(player.statistics)) {
        if (statistic.key !== key) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [
              "playerStatistics",
              "players",
              index,
              "statistics",
              key,
              "key",
            ],
            message: "La clave de la métrica no coincide con su contenido",
          });
        }
      }
    });
  });

export function parseFlashscoreMatch(input) {
  const result = FlashscoreMatchSchema.safeParse(input);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "JSON"}: ${issue.message}`)
      .join("\n");
    throw new Error(`El JSON de Flashscore no es válido:\n${details}`);
  }

  return result.data;
}
