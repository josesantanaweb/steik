export function createFlashscorePayload() {
  return {
    source: "flashscore",
    schemaVersion: 2,
    eventId: "6PURSlmI",
    url: "https://www.flashscore.es/partido/6PURSlmI/",
    extractedAt: "2025-11-27T10:00:00.000Z",
    league: {
      name: "Champions League",
      slug: "champions-league",
      url: "https://www.flashscore.es/futbol/europa/champions-league/",
    },
    teams: {
      home: {
        externalId: "W8mj7MDD",
        name: "Real Madrid",
        slug: "real-madrid",
        logo: "https://static.flashscore.com/real-madrid.png",
      },
      away: {
        externalId: "CfGfA0gO",
        name: "PSV",
        slug: "psv",
        logo: "https://static.flashscore.com/psv.png",
      },
    },
    score: { raw: "5-1", home: 5, away: 1 },
    status: "Finalizado",
    startTime: {
      raw: "26.11.2025 21:00",
      local: "2025-11-26T21:00:00",
    },
    summary: {
      extractedAt: "2025-11-27T09:00:00.000Z",
      matchInfo: {
        referee: { name: "Árbitro Principal", country: "España" },
        venue: { name: "Santiago Bernabéu", city: "Madrid" },
      },
      incidents: [
        {
          period: "FIRST_HALF",
          periodName: "1er Tiempo",
          minute: 30,
          addedMinute: null,
          side: "HOME",
          type: "GOAL",
          score: { raw: "1-0", home: 1, away: 0 },
          reason: null,
          description: "Gol de Jugador Uno",
          players: [
            {
              externalId: "player-1",
              name: "Jugador Uno",
              slug: "jugador-uno",
              role: "MAIN",
            },
            {
              externalId: "assist-1",
              name: "Jugador Asistencia",
              slug: "jugador-asistencia",
              role: "ASSIST",
            },
          ],
        },
        {
          period: "SECOND_HALF",
          periodName: "2do Tiempo",
          minute: 60,
          addedMinute: 2,
          side: "AWAY",
          type: "SUBSTITUTION",
          score: null,
          reason: "Cambio táctico",
          description: "Sustitución",
          players: [
            {
              externalId: "player-out",
              name: "Jugador Sale",
              slug: "jugador-sale",
              role: "OUT",
            },
            {
              externalId: "player-in",
              name: "Jugador Entra",
              slug: "jugador-entra",
              role: "IN",
            },
          ],
        },
      ],
      periods: [
        {
          key: "FIRST_HALF",
          name: "1er Tiempo",
          score: { raw: "0-1", home: 0, away: 1 },
        },
        {
          key: "SECOND_HALF",
          name: "2do Tiempo",
          score: { raw: "5-0", home: 5, away: 0 },
        },
      ],
    },
    statistics: {
      general: {
        period: "general",
        extractedAt: "2025-11-27T09:30:00.000Z",
        sections: [
          {
            name: "Pases",
            statistics: [
              {
                key: "pases",
                name: "Pases",
                home: {
                  value: 97,
                  completed: 38,
                  attempts: 39,
                },
                away: {
                  value: 80,
                  completed: 20,
                  attempts: 25,
                },
              },
            ],
          },
        ],
      },
    },
    playerStatistics: {
      players: [
        {
          externalId: "player-1",
          name: "Jugador Uno",
          position: "Delantero",
          photo: "https://static.flashscore.com/player-1.png",
          team: { externalId: "W8mj7MDD", side: "HOME" },
          statistics: {
            PASSES_ACCURATE: {
              key: "PASSES_ACCURATE",
              name: "Pases precisos",
              value: 97,
              completed: 38,
              attempts: 39,
            },
            SHOTS_TOTAL: {
              key: "SHOTS_TOTAL",
              name: "Remates",
              value: null,
              completed: null,
              attempts: null,
            },
            FS_RATING: {
              key: "FS_RATING",
              name: "Rating",
              value: 9.7,
              completed: null,
              attempts: null,
            },
          },
        },
      ],
      totalPlayers: 1,
      extractedAt: "2025-11-27T09:45:00.000Z",
    },
  };
}
