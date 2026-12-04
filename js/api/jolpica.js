import { fetchJson, DYNAMIC_STALE_MS } from './client.js';

const JOLPICA_BASE = 'https://api.jolpi.ca/ergast/f1';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findNextRace(races) {
  if (!Array.isArray(races) || !races.length) return null;
  const now = Date.now();
  return (
    races.find((race) => {
      const timePart = race.time || '14:00:00Z';
      const raceDate = new Date(`${race.date}T${timePart}`).getTime();
      return !Number.isNaN(raceDate) && raceDate > now;
    }) || null
  );
}

async function fetchJolpica(endpoint, mapFn, options = {}) {
  const { onRevalidate, ...rest } = options;
  const json = await fetchJson(`${JOLPICA_BASE}${endpoint}`, {
    maxStale: DYNAMIC_STALE_MS,
    ...rest,
    onRevalidate: typeof onRevalidate === 'function' ? (raw) => onRevalidate(mapFn(raw)) : null,
  });
  return mapFn(json);
}

export function getDriverStandings(options = {}) {
  const { season = 'current', ...rest } = options;
  return fetchJolpica(
    `/${encodeURIComponent(season)}/driverStandings.json`,
    (json) => json.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings || [],
    rest
  );
}

export function getConstructorStandings(options = {}) {
  const { season = 'current', ...rest } = options;
  return fetchJolpica(
    `/${encodeURIComponent(season)}/constructorStandings.json`,
    (json) => json.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings || [],
    rest
  );
}

export function getLastRaceResults(options = {}) {
  return fetchJolpica(
    '/current/last/results.json',
    (json) => json.MRData?.RaceTable?.Races?.[0] || null,
    options
  );
}

export function getSeasonSchedule(options = {}) {
  return fetchJolpica(
    '/current.json',
    (json) => json.MRData?.RaceTable?.Races || [],
    options
  );
}

export function getNextRace(options = {}) {
  const { onRevalidate, ...rest } = options;
  return getSeasonSchedule({
    ...rest,
    onRevalidate: typeof onRevalidate === 'function' ? (races) => onRevalidate(findNextRace(races)) : null,
  }).then(findNextRace);
}

export function getDriverSeasonResults(driverId, options = {}) {
  return fetchJolpica(
    `/current/drivers/${encodeURIComponent(driverId)}/results.json?limit=100`,
    (json) => json.MRData?.RaceTable?.Races || [],
    options
  );
}

export function getConstructorSeasonResults(constructorId, options = {}) {
  return fetchJolpica(
    `/current/constructors/${encodeURIComponent(constructorId)}/results.json?limit=100`,
    (json) => json.MRData?.RaceTable?.Races || [],
    options
  );
}

/**
 * Carrega todas as páginas de um endpoint paginado da Jolpica (results ou sprint)
 * usando MRData.total, de forma sequencial com pausa de 300ms (limite ~4 req/s).
 */
async function fetchAllPaginatedRaces(path, { onProgress, forceRefresh = false } = {}) {
  const limit = 100;
  const firstUrl = `${JOLPICA_BASE}${path}?limit=${limit}&offset=0`;
  const firstJson = await fetchJson(firstUrl, {
    ttl: 30 * 60 * 1000,
    maxStale: DYNAMIC_STALE_MS,
    forceRefresh,
  });

  const total = Number(firstJson.MRData?.total) || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const pages = [firstJson.MRData?.RaceTable?.Races || []];

  onProgress?.(1, totalPages);

  for (let page = 1; page < totalPages; page += 1) {
    await sleep(300);
    onProgress?.(page + 1, totalPages);
    const offset = page * limit;
    const json = await fetchJson(`${JOLPICA_BASE}${path}?limit=${limit}&offset=${offset}`, {
      ttl: 30 * 60 * 1000,
      maxStale: DYNAMIC_STALE_MS,
      forceRefresh,
    });
    pages.push(json.MRData?.RaceTable?.Races || []);
  }

  // Funde resultados da mesma ronda caso uma ronda seja dividida entre duas páginas
  const byRound = new Map();
  for (const raceList of pages) {
    for (const race of raceList) {
      const key = String(race.round);
      const resultKey = race.SprintResults ? 'SprintResults' : 'Results';
      const existing = byRound.get(key);
      if (!existing) {
        byRound.set(key, { ...race, [resultKey]: [...(race[resultKey] || [])] });
      } else {
        existing[resultKey] = [...(existing[resultKey] || []), ...(race[resultKey] || [])];
      }
    }
  }

  return Array.from(byRound.values()).sort((a, b) => Number(a.round) - Number(b.round));
}

export function getSeasonAllResults(options = {}) {
  const { season = 'current', ...rest } = options;
  return fetchAllPaginatedRaces(`/${encodeURIComponent(season)}/results.json`, rest);
}

export function getSeasonAllSprintResults(options = {}) {
  const { season = 'current', ...rest } = options;
  return fetchAllPaginatedRaces(`/${encodeURIComponent(season)}/sprint.json`, rest);
}


export function getCircuitWinners(circuitId, options = {}) {
  return fetchJolpica(
    `/circuits/${encodeURIComponent(circuitId)}/results/1.json?limit=100`,
    (json) => {
      const races = json.MRData?.RaceTable?.Races || [];
      return [...races].sort((a, b) => Number(b.season) - Number(a.season)).slice(0, 5);
    },
    options
  );
}

export function getRaceResultsByRound(round, options = {}) {
  return fetchJolpica(
    `/2026/${encodeURIComponent(round)}/results.json`,
    (json) => json.MRData?.RaceTable?.Races?.[0] || null,
    options
  );
}

export function getQualifyingByRound(round, options = {}) {
  return fetchJolpica(
    `/2026/${encodeURIComponent(round)}/qualifying.json`,
    (json) => json.MRData?.RaceTable?.Races?.[0] || null,
    options
  );
}

export function getSprintByRound(round, options = {}) {
  return fetchJolpica(
    `/2026/${encodeURIComponent(round)}/sprint.json`,
    (json) => json.MRData?.RaceTable?.Races?.[0] || null,
    options
  );
}

export function getConstructorSeasonQualifying(constructorId, options = {}) {
  return fetchJolpica(
    `/2026/constructors/${encodeURIComponent(constructorId)}/qualifying.json?limit=100`,
    (json) => json.MRData?.RaceTable?.Races || [],
    options
  );
}