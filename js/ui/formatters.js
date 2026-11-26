/**
 * Formatação consistente de tempos de volta (m:ss.mmm),
 * datas/horas em Europe/Lisbon, deltas, posições e pontos.
 */

const LISBON_TZ = 'Europe/Lisbon';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatLapTime(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return 'N/D';
  }
  const totalMs = Math.round(seconds * 1000);
  const mins = Math.floor(totalMs / 60000);
  const remMs = totalMs % 60000;
  const secs = Math.floor(remMs / 1000);
  const ms = remMs % 1000;
  return `${mins}:${String(secs).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function formatSectorTime(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return 'N/D';
  }
  return `${seconds.toFixed(3)}s`;
}

export function formatDelta(diffSeconds) {
  if (typeof diffSeconds !== 'number' || !Number.isFinite(diffSeconds)) {
    return 'N/D';
  }
  const sign = diffSeconds > 0 ? '+' : '';
  return `${sign}${diffSeconds.toFixed(3)}s`;
}

export function formatLisbonDateTime(dateStr, timeStr = '14:00:00Z') {
  const dt = new Date(`${dateStr}T${timeStr}`);
  if (Number.isNaN(dt.getTime())) return dateStr || 'N/D';

  return dt.toLocaleString('pt-PT', {
    timeZone: LISBON_TZ,
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatLisbonDate(dateStr) {
  if (!dateStr) return 'N/D';
  const dt = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return dateStr;

  return dt
    .toLocaleDateString('pt-PT', {
      timeZone: LISBON_TZ,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
    .replace(/\bde\s+/g, '')
    .replace(/\./g, '');
}

export function formatLisbonClock(now = new Date()) {
  const time = now.toLocaleTimeString('pt-PT', {
    timeZone: LISBON_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LISBON_TZ,
    timeZoneName: 'short',
  }).formatToParts(now);

  const tz = parts.find((p) => p.type === 'timeZoneName')?.value || 'WET';
  return { time, tz };
}

export function formatPosition(pos) {
  const num = Number(pos);
  if (!Number.isFinite(num)) return String(pos || '-');
  return String(num).padStart(2, '0');
}

export function formatPoints(points) {
  const num = Number(points);
  if (!Number.isFinite(num)) return '0';
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

export function formatCacheAge(timestamp) {
  if (!timestamp || typeof timestamp !== 'number') return '';
  const diffMin = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMin < 1) return 'Dados atualizados agora';
  if (diffMin === 1) return 'Dados de há 1 min';
  if (diffMin < 60) return `Dados de há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  return diffHours === 1 ? 'Dados de há 1 h' : `Dados de há ${diffHours} h`;
}

export function formatLisbonSessionTime(dateStr, timeStr) {
  if (!dateStr) return 'N/D';
  const dt = new Date(`${dateStr}T${timeStr || '12:00:00Z'}`);
  if (Number.isNaN(dt.getTime())) return dateStr;

  const weekday = dt
    .toLocaleDateString('pt-PT', { timeZone: LISBON_TZ, weekday: 'short' })
    .replace(/\./g, '');
  const capDay = weekday.charAt(0).toUpperCase() + weekday.slice(1);

  if (!timeStr) return capDay;

  const hm = dt.toLocaleTimeString('pt-PT', {
    timeZone: LISBON_TZ,
    hour: '2-digit',
    minute: '2-digit',
  });

  return `${capDay} ${hm}`;
}