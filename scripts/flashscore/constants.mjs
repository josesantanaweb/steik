export const SUPPORTED_FLASHSCORE_SCHEMA_VERSION = 4;
export const COMPATIBLE_FLASHSCORE_SCHEMA_VERSIONS = [2, 3, 4];
export const DEFAULT_TIME_ZONE = "America/Caracas";
export const FULL_TIME_PERIOD = "FULL_TIME";
export const MAIN_STATISTICS_SECTION = "Estadísticas principales";

export const ALLOWED_MATCH_STATISTICS = new Set([
  "posesion",
  "tarjetas-amarillas",
  "goles-esperados-xg",
  "remates-totales",
  "remates-a-puerta",
  "remates-fuera",
  "grandes-ocasiones",
  "corneres",
  "pases",
  "centros",
  "asistencias-esperadas-xa",
  "saques-de-banda",
  "faltas",
  "entradas",
  "duelos-ganados",
  "despejes",
  "intercepciones",
  "paradas",
  "saques-de-puerta",
]);

export const PERIOD_BY_SOURCE = {
  general: "FULL_TIME",
  partido: "FULL_TIME",
  "1er-tiempo": "FIRST_HALF",
  "primer-tiempo": "FIRST_HALF",
  "2do-tiempo": "SECOND_HALF",
  "segundo-tiempo": "SECOND_HALF",
  prorroga: "EXTRA_TIME",
  penaltis: "PENALTIES",
};
