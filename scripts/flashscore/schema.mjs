import { z } from "zod";
import { SUPPORTED_FLASHSCORE_SCHEMA_VERSION } from "./constants.mjs";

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
    schemaVersion: z.literal(SUPPORTED_FLASHSCORE_SCHEMA_VERSION),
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
