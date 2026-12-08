import { fetchJson, IMMUTABLE_STALE_MS } from './client.js';
import { getCircuitInfo } from '../data/circuits.js';

const GEOJSON_BASE = 'https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits';
const TRACK_TTL_MS = 24 * 60 * 60 * 1000; // 24 horas

const TRACK_OVERRIDES = {
  marina_bay: { reverse: true },
  monaco: { startOffset: 0.75 }, // Ajusta entre 0.0 e 0.99 até começar na reta da meta
};

function geoJsonToSvgPath(geojson, width = 400, height = 260, padding = 24, override = {}) {
  const feature = geojson?.features?.[0];
  if (!feature?.geometry?.coordinates) return null;

  let coords =
    feature.geometry.type === 'MultiLineString'
      ? feature.geometry.coordinates.flat()
      : [...feature.geometry.coordinates];

  if (!coords.length) return null;

  // Remove o ponto final duplicado para rodar o loop sem criar saltos
  if (coords.length > 2) {
    const first = coords[0];
    const last = coords[coords.length - 1];
    if (first[0] === last[0] && first[1] === last[1]) {
      coords.pop();
    }
  }

  if (override.reverse) {
    coords.reverse();
  }

  if (typeof override.startOffset === 'number' && override.startOffset > 0 && override.startOffset < 1) {
    const shift = Math.floor(coords.length * override.startOffset);
    coords = [...coords.slice(shift), ...coords.slice(0, shift)];
  }

  const lats = coords.map((c) => c[1]);
  const avgLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const cosLat = Math.cos((avgLat * Math.PI) / 180);

  const projected = coords.map(([lon, lat]) => ({
    x: lon * cosLat,
    y: -lat,
  }));

  const xs = projected.map((p) => p.x);
  const ys = projected.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;

  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;

  const d = projected
    .map((p, i) => {
      const sx = ((p.x - minX) * scale + offsetX).toFixed(2);
      const sy = ((p.y - minY) * scale + offsetY).toFixed(2);
      return `${i === 0 ? 'M' : 'L'} ${sx} ${sy}`;
    })
    .join(' ');

  return `${d} Z`;
}

export async function fetchRealTrackPath(circuitId) {
  const info = getCircuitInfo(circuitId);
  if (!info.file) return info.fallbackPath || null;

  try {
    const geojson = await fetchJson(`${GEOJSON_BASE}/${info.file}.geojson`, {
      ttl: TRACK_TTL_MS,
      maxStale: IMMUTABLE_STALE_MS,
      retries: 1,
    });
    const override = TRACK_OVERRIDES[circuitId] || {};
    const path = geoJsonToSvgPath(geojson, 400, 260, 24, override);
    if (path) return path;
  } catch {
    // Cai no fallbackPath se o circuito ainda não existir no repositório
  }

  return info.fallbackPath || null;
}