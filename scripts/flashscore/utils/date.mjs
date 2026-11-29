const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/;

function getZonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  return Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
}

function toTimestamp(parts) {
  return Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
}

export function getSeasonFromLocalDate(local) {
  const match = DATE_TIME_PATTERN.exec(local);
  if (!match) throw new Error(`La fecha local no es válida: ${local}`);

  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 7 ? `${year}-${year + 1}` : `${year - 1}-${year}`;
}

export function zonedDateTimeToUtc(local, timeZone) {
  const match = DATE_TIME_PATTERN.exec(local);
  if (!match) {
    throw new Error(`La fecha local no es válida: ${local}`);
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format();
  } catch {
    throw new Error(`La zona horaria no es válida: ${timeZone}`);
  }

  const localParts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6]),
  };
  const localTimestamp = toTimestamp(localParts);
  const calendarDate = new Date(localTimestamp);

  if (
    calendarDate.getUTCFullYear() !== localParts.year ||
    calendarDate.getUTCMonth() + 1 !== localParts.month ||
    calendarDate.getUTCDate() !== localParts.day ||
    localParts.hour > 23 ||
    localParts.minute > 59 ||
    localParts.second > 59
  ) {
    throw new Error(`La fecha local no es válida: ${local}`);
  }

  let timestamp = localTimestamp;
  for (let iteration = 0; iteration < 4; iteration += 1) {
    const offset =
      toTimestamp(getZonedParts(new Date(timestamp), timeZone)) - timestamp;
    const nextTimestamp = localTimestamp - offset;
    if (nextTimestamp === timestamp) break;
    timestamp = nextTimestamp;
  }

  const result = new Date(timestamp);
  const resultParts = getZonedParts(result, timeZone);
  if (toTimestamp(resultParts) !== localTimestamp) {
    throw new Error(
      `La fecha ${local} no existe en la zona horaria ${timeZone}`,
    );
  }

  return result;
}
