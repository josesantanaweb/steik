function deduplicateIncidents(incidents) {
  const unique = new Map();
  for (const incident of incidents) {
    const key = JSON.stringify(incident);
    if (!unique.has(key)) unique.set(key, incident);
  }
  return [...unique.values()];
}

function uniqueIncidentPlayers(incidents) {
  const players = new Map();
  for (const incident of incidents) {
    for (const player of incident.players) {
      if (!players.has(player.externalId))
        players.set(player.externalId, player);
    }
  }
  return players;
}

export async function importIncidents(db, matchId, sourceIncidents, teams) {
  await db.matchIncident.deleteMany({ where: { matchId } });

  const incidents = deduplicateIncidents(sourceIncidents);
  const players = uniqueIncidentPlayers(incidents);
  const playerIds = new Map();

  for (const player of players.values()) {
    const savedPlayer = await db.player.upsert({
      where: { externalId: player.externalId },
      create: { externalId: player.externalId, name: player.name },
      update: { name: player.name },
    });
    playerIds.set(player.externalId, savedPlayer.id);
  }

  for (const incident of incidents) {
    const savedIncident = await db.matchIncident.create({
      data: {
        matchId,
        teamId: incident.side ? teams[incident.side].id : null,
        minute: incident.minute,
        addedMinute: incident.addedMinute,
        period: incident.period,
        type: incident.type,
        description: incident.description,
      },
    });
    const participantRows = new Map();

    for (const player of incident.players) {
      const playerId = playerIds.get(player.externalId);
      const key = `${playerId}:${player.role}`;
      if (!participantRows.has(key)) {
        participantRows.set(key, {
          incidentId: savedIncident.id,
          playerId,
          role: player.role,
        });
      }
    }

    const rows = [...participantRows.values()];
    if (rows.length > 0) {
      await db.matchIncidentPlayer.createMany({ data: rows });
    }
  }

  return { incidents: incidents.length, incidentPlayers: players.size };
}
