import { getCompoundColor } from '../data/teams.js';
import {
  escapeHtml,
  formatLapTime,
  formatSectorTime,
  formatDelta,
} from './formatters.js';
import { renderEmptyState } from './states.js';

let lapChartInstance = null;

function resolveDriverColor(driver, fallback) {
  const raw = String(driver?.team_colour || '').trim();
  if (/^#?[0-9a-fA-F]{6}$/.test(raw)) {
    return raw.startsWith('#') ? raw : `#${raw}`;
  }
  return fallback;
}

function getMedian(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function filterValidLaps(laps, hideOutliers) {
  const clean = laps.filter(
    (l) => typeof l.lap_duration === 'number' && Number.isFinite(l.lap_duration) && l.lap_duration > 0
  );
  if (!hideOutliers || !clean.length) return clean;

  const median = getMedian(clean.map((l) => l.lap_duration));
  const limit = median * 1.07;
  return clean.filter((l) => l.lap_duration <= limit);
}

function getBestMetric(laps, field) {
  const vals = laps
    .map((l) => l[field])
    .filter((v) => typeof v === 'number' && Number.isFinite(v) && v > 0);
  if (!vals.length) return null;
  return field === 'st_speed' ? Math.max(...vals) : Math.min(...vals);
}

function getAverageLap(laps) {
  if (!laps.length) return null;
  const sum = laps.reduce((acc, l) => acc + l.lap_duration, 0);
  return sum / laps.length;
}

export function renderWeather(weatherList) {
  const trackEl = document.getElementById('wx-track');
  const airEl = document.getElementById('wx-air');
  const humEl = document.getElementById('wx-humidity');
  const rainEl = document.getElementById('wx-rain');

  if (!trackEl || !airEl || !humEl || !rainEl) return;

  if (!Array.isArray(weatherList) || !weatherList.length) {
    trackEl.textContent = '--°C';
    airEl.textContent = '--°C';
    humEl.textContent = '--%';
    rainEl.textContent = 'N/D';
    rainEl.className = 'weather-val';
    return;
  }

  const latest = weatherList[weatherList.length - 1];
  const hasRain = Number(latest.rainfall) > 0;

  trackEl.textContent =
    typeof latest.track_temperature === 'number' ? `${latest.track_temperature.toFixed(1)}°C` : '--°C';
  airEl.textContent =
    typeof latest.air_temperature === 'number' ? `${latest.air_temperature.toFixed(1)}°C` : '--°C';
  humEl.textContent =
    typeof latest.humidity === 'number' ? `${Math.round(latest.humidity)}%` : '--%';

  rainEl.textContent = hasRain ? 'CHUVA' : 'SECO';
  rainEl.className = `weather-val ${hasRain ? 'weather-wet' : 'weather-dry'}`;
}

export function renderTelemetryComparison({
  driver1,
  driver2,
  laps1,
  laps2,
  stints1,
  stints2,
  hideOutliers,
}) {
  const faceoffEl = document.getElementById('faceoff-container');
  const stintsEl = document.getElementById('stints-container');
  const canvas = document.getElementById('lap-chart');

  const valid1 = filterValidLaps(laps1, hideOutliers);
  const valid2 = filterValidLaps(laps2, hideOutliers);

  if (!valid1.length && !valid2.length) {
    renderEmptyState(faceoffEl, 'Sem voltas válidas disponíveis para os pilotos selecionados.');
    renderEmptyState(stintsEl, 'Sem dados de stints disponíveis.');
    if (lapChartInstance) {
      lapChartInstance.destroy();
      lapChartInstance = null;
    }
    return;
  }

  const color1 = resolveDriverColor(driver1, '#E10600');
  let color2 = resolveDriverColor(driver2, '#38BDF8');
  if (color1.toLowerCase() === color2.toLowerCase()) {
    color2 = '#FFFFFF';
  }

  const stats1 = {
    bestLap: getBestMetric(valid1, 'lap_duration'),
    avgLap: getAverageLap(valid1),
    s1: getBestMetric(valid1, 'duration_sector_1'),
    s2: getBestMetric(valid1, 'duration_sector_2'),
    s3: getBestMetric(valid1, 'duration_sector_3'),
    speed: getBestMetric(valid1, 'st_speed'),
  };

  const stats2 = {
    bestLap: getBestMetric(valid2, 'lap_duration'),
    avgLap: getAverageLap(valid2),
    s1: getBestMetric(valid2, 'duration_sector_1'),
    s2: getBestMetric(valid2, 'duration_sector_2'),
    s3: getBestMetric(valid2, 'duration_sector_3'),
    speed: getBestMetric(valid2, 'st_speed'),
  };

  const avgDelta =
    stats1.avgLap !== null && stats2.avgLap !== null ? stats1.avgLap - stats2.avgLap : null;

  const fasterCode =
    avgDelta === null
      ? 'N/D'
      : avgDelta < 0
      ? escapeHtml(driver1.name_acronym)
      : escapeHtml(driver2.name_acronym);

  const renderDriverCard = (driver, stats, otherStats, color) => {
    const code = escapeHtml(driver.name_acronym || `#${driver.driver_number}`);
    const fullName = escapeHtml(driver.full_name || code);
    const num = escapeHtml(driver.driver_number);
    const photoSrc = `./assets/drivers/${encodeURIComponent(driver.name_acronym || '')}.png`;

    const isBest = (mine, theirs, higherIsBetter = false) => {
      if (mine === null) return '';
      if (theirs === null) return 'metric-purple';
      return (higherIsBetter ? mine > theirs : mine < theirs) ? 'metric-purple' : '';
    };

    return `
      <article class="panel driver-panel" style="--team-color: ${color};">
        <div class="driver-head">
          <div class="driver-avatar">
            <img
              src="${photoSrc}"
              alt="${fullName}"
              width="64"
              height="64"
              loading="lazy"
              data-fallback-text="${num}"
            />
          </div>
          <div>
            <div class="driver-code">${code}</div>
            <div class="driver-fullname">${fullName}</div>
          </div>
        </div>

        <div class="driver-metrics">
          <div class="metric-cell">
            <div class="metric-label">Melhor Volta</div>
            <div class="metric-val ${isBest(stats.bestLap, otherStats.bestLap)}">${formatLapTime(stats.bestLap)}</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Speed Trap</div>
            <div class="metric-val ${isBest(stats.speed, otherStats.speed, true)}">${stats.speed ? `${Math.round(stats.speed)} km/h` : 'N/D'}</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Setor 1</div>
            <div class="metric-val ${isBest(stats.s1, otherStats.s1)}">${formatSectorTime(stats.s1)}</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Setor 2</div>
            <div class="metric-val ${isBest(stats.s2, otherStats.s2)}">${formatSectorTime(stats.s2)}</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Setor 3</div>
            <div class="metric-val ${isBest(stats.s3, otherStats.s3)}">${formatSectorTime(stats.s3)}</div>
          </div>
          <div class="metric-cell">
            <div class="metric-label">Ritmo Médio</div>
            <div class="metric-val">${formatLapTime(stats.avgLap)}</div>
          </div>
        </div>
      </article>
    `;
  };

  if (faceoffEl) {
    faceoffEl.innerHTML = `
      ${renderDriverCard(driver1, stats1, stats2, color1)}
      <div class="panel delta-center">
        <span class="section-kicker">Delta Médio</span>
        <div class="delta-value">${formatDelta(avgDelta)}</div>
        <span class="section-subtitle">Mais rápido: ${fasterCode}</span>
      </div>
      ${renderDriverCard(driver2, stats2, stats1, color2)}
    `;

    faceoffEl.querySelectorAll('img[data-fallback-text]').forEach((img) => {
      img.addEventListener('error', () => {
        img.replaceWith(document.createTextNode(img.dataset.fallbackText || ''));
      }, { once: true });
    });
  }

  renderLapChart(canvas, { driver1, driver2, valid1, valid2, color1, color2 });
  renderStints(stintsEl, { driver1, driver2, stints1, stints2 });
}

function renderLapChart(canvas, { driver1, driver2, valid1, valid2, color1, color2 }) {
  if (!canvas || typeof Chart === 'undefined') return;

  if (lapChartInstance) {
    lapChartInstance.destroy();
  }

  const allLapNumbers = Array.from(
    new Set([...valid1.map((l) => l.lap_number), ...valid2.map((l) => l.lap_number)])
  ).sort((a, b) => a - b);

  const map1 = new Map(valid1.map((l) => [l.lap_number, l.lap_duration]));
  const map2 = new Map(valid2.map((l) => [l.lap_number, l.lap_duration]));

  lapChartInstance = new Chart(canvas, {
    type: 'line',
    data: {
      labels: allLapNumbers.map((n) => `V${n}`),
      datasets: [
        {
          label: driver1.name_acronym || `#${driver1.driver_number}`,
          data: allLapNumbers.map((n) => map1.get(n) ?? null),
          borderColor: color1,
          backgroundColor: color1,
          borderWidth: 2,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.2,
          spanGaps: true,
        },
        {
          label: driver2.name_acronym || `#${driver2.driver_number}`,
          data: allLapNumbers.map((n) => map2.get(n) ?? null),
          borderColor: color2,
          backgroundColor: color2,
          borderWidth: 2,
          pointRadius: 2,
          pointHoverRadius: 5,
          tension: 0.2,
          spanGaps: true,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          labels: {
            color: '#D0D0D2',
            font: { family: 'JetBrains Mono', size: 12 },
          },
        },
        tooltip: {
          backgroundColor: '#101017',
          borderColor: '#38383F',
          borderWidth: 1,
          titleColor: '#FFFFFF',
          bodyColor: '#D0D0D2',
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${formatLapTime(ctx.parsed.y)}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: '#949498', font: { family: 'JetBrains Mono', size: 11 } },
          grid: { color: 'rgba(56, 56, 63, 0.35)' },
        },
        y: {
          ticks: {
            color: '#949498',
            font: { family: 'JetBrains Mono', size: 11 },
            callback: (val) => formatLapTime(Number(val)),
          },
          grid: { color: 'rgba(56, 56, 63, 0.35)' },
        },
      },
    },
  });
}

function renderStints(container, { driver1, driver2, stints1, stints2 }) {
  if (!container) return;

  const hasData = (stints1 && stints1.length) || (stints2 && stints2.length);
  if (!hasData) {
    renderEmptyState(container, 'Sem dados de estratégia de pneus para esta sessão.');
    return;
  }

  const maxLap = Math.max(
    1,
    ...[...stints1, ...stints2].map((s) => Number(s.lap_end) || 0)
  );

  const buildRow = (driver, stints) => {
    const code = escapeHtml(driver.name_acronym || `#${driver.driver_number}`);
    const segments = (stints || [])
      .map((s) => {
        const start = Number(s.lap_start) || 1;
        const end = Number(s.lap_end) || start;
        const laps = Math.max(1, end - start + 1);
        const pct = (laps / maxLap) * 100;
        const comp = escapeHtml((s.compound || 'N/D').toUpperCase());
        const bg = getCompoundColor(comp);
        const shortLabel = comp.charAt(0);
        return `
          <div
            class="stint-seg"
            style="width: ${pct}%; background-color: ${bg};"
            title="${comp}: Voltas ${start} a ${end} (${laps} voltas)"
          >
            ${shortLabel} (${laps})
          </div>
        `;
      })
      .join('');

    return `
      <div class="stint-row">
        <span class="font-mono" style="font-weight: 700;">${code}</span>
        <div class="stint-bar">${segments || '<span class="section-subtitle" style="padding: 4px 8px;">Sem dados</span>'}</div>
      </div>
    `;
  };

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 12px;">
      ${buildRow(driver1, stints1)}
      ${buildRow(driver2, stints2)}
    </div>
    <div class="stints-legend" aria-label="Legenda de compostos">
      <span class="stints-legend-item"><span class="stints-legend-swatch" style="background: ${getCompoundColor('SOFT')};"></span>SOFT</span>
      <span class="stints-legend-item"><span class="stints-legend-swatch" style="background: ${getCompoundColor('MEDIUM')};"></span>MEDIUM</span>
      <span class="stints-legend-item"><span class="stints-legend-swatch" style="background: ${getCompoundColor('HARD')};"></span>HARD</span>
      <span class="stints-legend-item"><span class="stints-legend-swatch" style="background: ${getCompoundColor('INTERMEDIATE')};"></span>INTER</span>
      <span class="stints-legend-item"><span class="stints-legend-swatch" style="background: ${getCompoundColor('WET')};"></span>WET</span>
    </div>
  `;
}