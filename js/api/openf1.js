import { fetchJson, DYNAMIC_STALE_MS, IMMUTABLE_STALE_MS } from './client.js';

const OPENF1_BASE = 'https://api.openf1.org/v1';

async function fetchOpenF1List(endpoint, options = {}, defaultMaxStale = IMMUTABLE_STALE_MS) {
  const { onRevalidate, ...rest } = options;
  const mapList = (data) => (Array.isArray(data) ? data : []);

  try {
    const data = await fetchJson(`${OPENF1_BASE}${endpoint}`, {
      maxStale: defaultMaxStale,
      ...rest,
      onRevalidate: typeof onRevalidate === 'function' ? (raw) => onRevalidate(mapList(raw)) : null,
    });
    return mapList(data);
  } catch (err) {
    if (err.status === 404) {
      return [];
    }
    throw err;
  }
}

export function getTelemetryUrls(sessionKey, driver1Num, driver2Num) {
  return [
    `${OPENF1_BASE}/weather?session_key=${sessionKey}`,
    `${OPENF1_BASE}/laps?session_key=${sessionKey}&driver_number=${driver1Num}`,
    `${OPENF1_BASE}/laps?session_key=${sessionKey}&driver_number=${driver2Num}`,
    `${OPENF1_BASE}/stints?session_key=${sessionKey}&driver_number=${driver1Num}`,
    `${OPENF1_BASE}/stints?session_key=${sessionKey}&driver_number=${driver2Num}`,
  ];
}

export function getRaceSessions(year = 2026, options = {}) {
  return fetchOpenF1List(`/sessions?session_type=Race&year=${year}`, options, DYNAMIC_STALE_MS);
}

export function getSessionDrivers(sessionKey, options = {}) {
  return fetchOpenF1List(`/drivers?session_key=${sessionKey}`, options, IMMUTABLE_STALE_MS);
}

export function getSessionWeather(sessionKey, options = {}) {
  return fetchOpenF1List(`/weather?session_key=${sessionKey}`, options, IMMUTABLE_STALE_MS);
}

export function getDriverLaps(sessionKey, driverNumber, options = {}) {
  return fetchOpenF1List(
    `/laps?session_key=${sessionKey}&driver_number=${driverNumber}`,
    options,
    IMMUTABLE_STALE_MS
  );
}

export function getDriverStints(sessionKey, driverNumber, options = {}) {
  return fetchOpenF1List(
    `/stints?session_key=${sessionKey}&driver_number=${driverNumber}`,
    options,
    IMMUTABLE_STALE_MS
  );
}