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

export function getTelemetryUrls(sessionKey, driver1Num, driver2Num, sessionType = 'race') {
  const base = [
    `${OPENF1_BASE}/weather?session_key=${sessionKey}`,
    `${OPENF1_BASE}/laps?session_key=${sessionKey}&driver_number=${driver1Num}`, `${OPENF1_BASE}/laps?session_key=${sessionKey}&driver_number=${driver2Num}`,
    `${OPENF1_BASE}/stints?session_key=${sessionKey}&driver_number=${driver1Num}`, `${OPENF1_BASE}/stints?session_key=${sessionKey}&driver_number=${driver2Num}`,
  ];

  if (sessionType === 'race') {
    base.push(
      `${OPENF1_BASE}/pit?session_key=${sessionKey}&driver_number=${driver1Num}`, `${OPENF1_BASE}/pit?session_key=${sessionKey}&driver_number=${driver2Num}`,
      `${OPENF1_BASE}/race_control?session_key=${sessionKey}&category=SafetyCar`
    );
  }

  return base;
}

export function getRaceSessions(year = 2026, options = {}) {
  return fetchOpenF1List(`/sessions?session_type=Race&year=${year}`, options, DYNAMIC_STALE_MS); }  export function getQualifyingSessions(year = 2026, options = {}) { return fetchOpenF1List( `/sessions?session_type=Qualifying&year=${year}`,
    options,
    DYNAMIC_STALE_MS
  );
}

export function getSessionDrivers(sessionKey, options = {}) {
  return fetchOpenF1List(`/drivers?session_key=${sessionKey}`, options, IMMUTABLE_STALE_MS); }  export function getSessionWeather(sessionKey, options = {}) { return fetchOpenF1List(`/weather?session_key=${sessionKey}`, options, IMMUTABLE_STALE_MS);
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

export function getDriverPits(sessionKey, driverNumber, options = {}) {
  return fetchOpenF1List(
    `/pit?session_key=${sessionKey}&driver_number=${driverNumber}`,
    options,
    IMMUTABLE_STALE_MS
  );
}

export function getSafetyCarEvents(sessionKey, options = {}) {
  return fetchOpenF1List(
    `/race_control?session_key=${sessionKey}&category=SafetyCar`,
    options,
    IMMUTABLE_STALE_MS
  );
}

/**
 * Obtém telemetria de carro (velocidade) apenas na janela de tempo da volta.
 * Codifica sempre os valores de date>= e date<= com encodeURIComponent
 * para preservar o "+" de fusos horarios (+00:00).
 */
export function getDriverCarData(sessionKey, driverNumber, startIso, endIso, options = {}) {
  const startParam = encodeURIComponent(startIso);
  const endParam = encodeURIComponent(endIso);
  return fetchOpenF1List(
    `/car_data?session_key=${sessionKey}&driver_number=${driverNumber}&date>=${startParam}&date<=${endParam}`,
    {
      ttl: 60 * 60 * 1000,
      timeout: 15000,
      ...options,
    },
    IMMUTABLE_STALE_MS
  );
}
export function getDriverLocation(sessionKey, driverNumber, startIso, endIso, options = {}) {
  const params = new URLSearchParams({
    session_key: String(sessionKey),
    driver_number: String(driverNumber),
  });
  const query = `/location?${params.toString()}&date>=${encodeURIComponent(startIso)}&date<=${encodeURIComponent(endIso)}`;
  return fetchOpenF1List(query, options, IMMUTABLE_STALE_MS);
}