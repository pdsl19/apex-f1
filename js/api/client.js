/**
 * Cliente HTTP único com:
 * - Cache em memória + localStorage com stale-while-revalidate
 * - maxStale configurável por pedido (1h por defeito, 24h para dados imutáveis)
 * - Limpeza automática de entradas antigas em caso de quota cheia
 * - Deduplicação de pedidos simultâneos por URL
 * - Timeout via AbortController e retry com backoff (apenas 429, 5xx e timeout)
 */

const memoryCache = new Map();
const inFlightRequests = new Map();
const CACHE_PREFIX = 'apex_api_';
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutos (fresco)
const DEFAULT_MAX_STALE_MS = 60 * 60 * 1000; // 1 hora (calendário, classificações, sessões)
const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_RETRIES = 2;

export const IMMUTABLE_STALE_MS = 24 * 60 * 60 * 1000; // 24 horas (voltas, stints, GeoJSON)
export const DYNAMIC_STALE_MS = 60 * 60 * 1000; // 1 hora

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readFromStorage(key, maxStale = DEFAULT_MAX_STALE_MS) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') return null;

    if (navigator.onLine && Date.now() - parsed.ts > maxStale) {
      localStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function pruneOldestStorageEntries(count = 12) {
  try {
    const entries = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || '{}');
        entries.push({ key: k, ts: parsed.ts || 0 });
      } catch {
        entries.push({ key: k, ts: 0 });
      }
    }
    entries.sort((a, b) => a.ts - b.ts);
    entries.slice(0, count).forEach((item) => localStorage.removeItem(item.key));
  } catch {
    // Ignora falhas de storage
  }
}

function writeToStorage(key, data, ttl) {
  const payload = JSON.stringify({ ts: Date.now(), ttl, data });
  try {
    localStorage.setItem(key, payload);
  } catch {
    pruneOldestStorageEntries(12);
    try {
      localStorage.setItem(key, payload);
    } catch {
      // Ignora se continuar sem espaço
    }
  }
}

export function getLastCacheTimestamp(url) {
  const key = `${CACHE_PREFIX}${url}`;
  const mem = memoryCache.get(key);
  if (mem?.ts) return mem.ts;
  const stored = readFromStorage(key, IMMUTABLE_STALE_MS);
  return stored?.ts || null;
}

export function getOldestCacheTimestamp(urls = []) {
  let oldest = Infinity;
  for (const url of urls) {
    const ts = getLastCacheTimestamp(url);
    if (typeof ts === 'number' && ts > 0 && ts < oldest) {
      oldest = ts;
    }
  }
  return Number.isFinite(oldest) ? oldest : null;
}

export function getLatestCacheTimestamp() {
  let latest = 0;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      const parsed = JSON.parse(localStorage.getItem(k) || '{}');
      if (typeof parsed.ts === 'number' && parsed.ts > latest) {
        latest = parsed.ts;
      }
    }
  } catch {
    // Ignora falhas de storage
  }
  return latest || null;
}

export function clearApiCache(prefix = CACHE_PREFIX) {
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) memoryCache.delete(key);
  }
  try {
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) localStorage.removeItem(k);
    }
  } catch {
    // Ignora
  }
}

let jolpicaQueue = Promise.resolve();
const JOLPICA_MIN_GAP_MS = 280;

function paceJolpicaRequest(url) {
  if (!url.includes('api.jolpi.ca')) return Promise.resolve();
  const prev = jolpicaQueue;
  let release;
  jolpicaQueue = new Promise((resolve) => {
    release = resolve;
  });
  return prev.then(() => {
    setTimeout(release, JOLPICA_MIN_GAP_MS);
  });
}

async function networkFetch(url, cacheKey, { ttl, timeout, retries }) {
  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    let lastError = null;

    for (let attempt = 0; attempt <= retries; attempt += 1) {
      await paceJolpicaRequest(url);

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeout);

      try {
        const response = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);

        if (response.status === 429 && attempt < retries) {
          const retryAfter = Number(response.headers.get('Retry-After'));
          const waitMs =
            Number.isFinite(retryAfter) && retryAfter > 0
              ? retryAfter * 1000
              : 700 * Math.pow(2, attempt) + Math.floor(Math.random() * 250);
          await sleep(waitMs);
          continue;
        }

        if (!response.ok) {
          const httpError = new Error(`Erro HTTP ${response.status} ao contactar a API.`);
          httpError.status = response.status;
          throw httpError;
        }

        const data = await response.json();
        const now = Date.now();
        memoryCache.set(cacheKey, { ts: now, ttl, data });
        writeToStorage(cacheKey, data, ttl);
        return data;
      } catch (err) {
        clearTimeout(timer);
        const isClientError = err.status >= 400 && err.status < 500 && err.status !== 429;
        lastError =
          err.name === 'AbortError'
            ? new Error('Tempo limite excedido ao carregar os dados.')
            : err;

        if (isClientError) {
          throw lastError;
        }

        if (attempt < retries) {
          await sleep(700 * Math.pow(2, attempt) + Math.floor(Math.random() * 250));
        }
      }
    }

    throw lastError || new Error('Falha ao obter dados da API.');
  })();

  inFlightRequests.set(cacheKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

export async function fetchJson(url, options = {}) {
  const {
    ttl = DEFAULT_TTL_MS,
    maxStale = DEFAULT_MAX_STALE_MS,
    timeout = DEFAULT_TIMEOUT_MS,
    retries = DEFAULT_RETRIES,
    forceRefresh = false,
    onRevalidate = null,
  } = options;

  const cacheKey = `${CACHE_PREFIX}${url}`;

  if (!forceRefresh) {
    const now = Date.now();
    const memEntry = memoryCache.get(cacheKey);

    if (memEntry && now - memEntry.ts <= memEntry.ttl) {
      return memEntry.data;
    }

    const stored = readFromStorage(cacheKey, maxStale);
    if (stored) {
      memoryCache.set(cacheKey, { ts: stored.ts, ttl: stored.ttl || ttl, data: stored.data });

      const isFresh = now - stored.ts <= (stored.ttl || ttl);
      if (!isFresh) {
        networkFetch(url, cacheKey, { ttl, timeout, retries })
          .then((freshData) => {
            if (typeof onRevalidate === 'function') {
              onRevalidate(freshData);
            }
          })
          .catch(() => {
            // Falha silenciosa na revalidação em segundo plano
          });
      }

      return stored.data;
    }
  }

  return networkFetch(url, cacheKey, { ttl, timeout, retries });
}