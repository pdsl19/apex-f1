import { escapeHtml } from './formatters.js';
import { updateChartA11y } from './a11y.js';

let lapChartInstance = null;

function formatLapTime(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return 'N/D';
  const mins = Math.floor(seconds / 60);
  const rem = seconds - mins * 60;
  const secStr = rem.toFixed(3).padStart(6, '0');
  return mins > 0 ? `${mins}:${secStr}` : `${rem.toFixed(3)}s`;
}

function formatSector(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return 'N/D';
  return `${seconds.toFixed(3)}s`;
}

function formatDelta(seconds) {
  if (!Number.isFinite(seconds)) return 'N/D';
  const sign = seconds >= 0 ? '+' : '-';
  return `${sign}${Math.abs(seconds).toFixed(3)}s`;
}

function normalizeColor(hex) {
  if (!hex) return '#E10600';
  const clean = String(hex).trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(clean) ? `#${clean}` : '#E10600';
}

function getMedian(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function findBestLap(laps = []) {
  const valid = laps.filter(
    (l) => Number.isFinite(l.lap_duration) && l.lap_duration > 0 && !l.is_pit_out_lap
  );
  const pool = valid.length
    ? valid
    : laps.filter((l) => Number.isFinite(l.lap_duration) && l.lap_duration > 0);

  if (!pool.length) return null;
  return pool.reduce((best, cur) => (cur.lap_duration < best.lap_duration ? cur : best), pool[0]);
}

function computeDriverStats(laps = [], { hideOutliers = true, isQualifying = false } = {}) {
  const validLaps = laps.filter((l) => Number.isFinite(l.lap_duration) && l.lap_duration > 0);
  const bestLapObj = findBestLap(laps);
  const bestLap = bestLapObj ? bestLapObj.lap_duration : null;

  const s1Vals = laps
    .map((l) => l.duration_sector_1)
    .filter((v) => Number.isFinite(v) && v > 0);
  const s2Vals = laps
    .map((l) => l.duration_sector_2)
    .filter((v) => Number.isFinite(v) && v > 0);
  const s3Vals = laps
    .map((l) => l.duration_sector_3)
    .filter((v) => Number.isFinite(v) && v > 0);
  const speeds = laps.map((l) => l.st_speed).filter((v) => Number.isFinite(v) && v > 0);

  let chartLaps = validLaps;

  if (isQualifying) {
    // Na qualificacao, mantemos apenas voltas lancadas validas (sem out-laps nem in-laps lentas)
    const flyingThreshold = bestLap ? bestLap * 1.12 : Infinity;
    chartLaps = validLaps.filter((l) => !l.is_pit_out_lap && l.lap_duration <= flyingThreshold);
    if (!chartLaps.length && bestLapObj) {
      chartLaps = [bestLapObj];
    }
  } else if (hideOutliers && validLaps.length) {
    const median = getMedian(validLaps.map((l) => l.lap_duration));
    const cutoff = median ? median * 1.07 : Infinity;
    chartLaps = validLaps.filter((l) => !l.is_pit_out_lap && l.lap_duration <= cutoff);
  }

  const avgPace =
    !isQualifying && chartLaps.length
      ? chartLaps.reduce((sum, l) => sum + l.lap_duration, 0) / chartLaps.length
      : null;

  return {
    bestLapObj,
    bestLap,
    bestS1: s1Vals.length ? Math.min(...s1Vals) : null,
    bestS2: s2Vals.length ? Math.min(...s2Vals) : null,
    bestS3: s3Vals.length ? Math.min(...s3Vals) : null,
    maxSpeed: speeds.length ? Math.max(...speeds) : null,
    avgPace,
    chartLaps,
  };
}

export function renderWeather(weatherList = []) {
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
    rainEl.classList.remove('weather-dry', 'weather-wet');
    return;
  }

  const latest = weatherList[weatherList.length - 1];
  const hadRain = weatherList.some((w) => Number(w.rainfall) > 0);

  trackEl.textContent = Number.isFinite(latest.track_temperature)
    ? `${latest.track_temperature.toFixed(1)}°C`
    : '--°C';
  airEl.textContent = Number.isFinite(latest.air_temperature)
    ? `${latest.air_temperature.toFixed(1)}°C`
    : '--°C';
  humEl.textContent = Number.isFinite(latest.humidity)
    ? `${Math.round(latest.humidity)}%`
    : '--%';

  rainEl.classList.remove('weather-dry', 'weather-wet');
  if (hadRain) {
    rainEl.textContent = 'Chuva';
    rainEl.classList.add('weather-wet');
  } else {
    rainEl.textContent = 'Seco';
    rainEl.classList.add('weather-dry');
  }
}

function extractSafetyCarPeriods(events = [], maxLap = 1) {
  if (!Array.isArray(events) || !events.length) return [];

  const sorted = [...events]
    .filter((e) => Number.isFinite(Number(e.lap_number)) && Number(e.lap_number) > 0)
    .sort((a, b) => new Date(a.date || 0).getTime() - new Date(b.date || 0).getTime());

  const periods = [];
  let active = null;

  for (const ev of sorted) {
    const lap = Number(ev.lap_number);
    const msg = String(ev.message || '').toUpperCase();
    const isVsc = msg.includes('VIRTUAL SAFETY CAR') || msg.includes('VSC');
    const isDeployed = msg.includes('DEPLOYED');
    const isEnding =
      msg.includes('ENDING') ||
      msg.includes('IN THIS LAP') ||
      msg.includes('TRACK CLEAR') ||
      msg.includes('WITHDRAWN');

    if (isDeployed) {
      if (active) {
        active.endLap = Math.max(active.startLap, lap);
        periods.push(active);
      }
      active = { type: isVsc ? 'VSC' : 'SC', startLap: lap, endLap: lap };
    } else if (isEnding) {
      if (active) {
        active.endLap = Math.max(active.startLap, lap);
        periods.push(active);
        active = null;
      } else {
        periods.push({ type: isVsc ? 'VSC' : 'SC', startLap: lap, endLap: lap });
      }
    }
  }

  if (active) {
    active.endLap = Math.min(maxLap, active.startLap + 2);
    periods.push(active);
  }

  return periods;
}

function getNearestLapIndex(allLaps, targetLap) {
  if (!allLaps.length) return -1;
  const exact = allLaps.indexOf(targetLap);
  if (exact !== -1) return exact;

  let closestIdx = 0;
  let minDiff = Infinity;
  for (let i = 0; i < allLaps.length; i += 1) {
    const diff = Math.abs(allLaps[i] - targetLap);
    if (diff < minDiff) {
      minDiff = diff;
      closestIdx = i;
    }
  }
  return closestIdx;
}

function createRaceEventsPlugin({ allLaps, scPeriods, pitLaps1, pitLaps2, color1, color2 }) {
  return {
    id: 'apexRaceEvents',
    beforeDatasetsDraw(chart) {
      if (!scPeriods.length || !allLaps.length) return;
      const { ctx, chartArea, scales } = chart;
      const xScale = scales.x;
      if (!xScale || !chartArea) return;

      ctx.save();
      for (const period of scPeriods) {
        const startIdx = getNearestLapIndex(allLaps, period.startLap);
        const endIdx = getNearestLapIndex(allLaps, period.endLap);
        if (startIdx < 0 || endIdx < 0) continue;

        const xStart = xScale.getPixelForValue(startIdx);
        const xEnd = xScale.getPixelForValue(endIdx);
        const minWidth = 10;
        const left = Math.min(xStart, xEnd) - minWidth / 2;
        const width = Math.max(minWidth, Math.abs(xEnd - xStart) + minWidth);

        const isVsc = period.type === 'VSC';
        ctx.fillStyle = isVsc ? 'rgba(255, 135, 0, 0.12)' : 'rgba(255, 196, 0, 0.14)';
        ctx.fillRect(left, chartArea.top, width, chartArea.bottom - chartArea.top);

        ctx.strokeStyle = isVsc ? '#FF8700' : '#FFC400';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(left, chartArea.top + 1);
        ctx.lineTo(left + width, chartArea.top + 1);
        ctx.stroke();

        ctx.fillStyle = isVsc ? '#FF8700' : '#FFC400';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(period.type, left + width / 2, chartArea.top + 13);
      }
      ctx.restore();
    },
    afterDatasetsDraw(chart) {
      if ((!pitLaps1.length && !pitLaps2.length) || !allLaps.length) return;
      const { ctx, chartArea, scales } = chart;
      const xScale = scales.x;
      if (!xScale || !chartArea) return;

      const drawPits = (laps, color, yOffset) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([3, 3]);

        for (const lap of laps) {
          const idx = getNearestLapIndex(allLaps, lap);
          if (idx < 0) continue;
          const x = xScale.getPixelForValue(idx);

          ctx.beginPath();
          ctx.moveTo(x, chartArea.top + 16);
          ctx.lineTo(x, chartArea.bottom);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('BOX', x, chartArea.bottom - yOffset);
          ctx.setLineDash([3, 3]);
        }
        ctx.restore();
      };

      drawPits(pitLaps1, color1, 6);
      drawPits(pitLaps2, color2, 18);
    },
  };
}

function renderMarkersLegend({ scPeriods, pitLaps1, pitLaps2, driver1, driver2, color1, color2 }) {
  const legendEl = document.getElementById('lap-chart-markers-legend');
  if (!legendEl) return;

  const hasSc = scPeriods.some((p) => p.type === 'SC');
  const hasVsc = scPeriods.some((p) => p.type === 'VSC');
  const hasPits1 = pitLaps1.length > 0;
  const hasPits2 = pitLaps2.length > 0;

  if (!hasSc && !hasVsc && !hasPits1 && !hasPits2) {
    legendEl.innerHTML = '';
    legendEl.classList.add('is-hidden');
    return;
  }

  const items = [];
  if (hasSc) {
    items.push(
      `<span class="marker-legend-item"><span class="marker-swatch marker-swatch--sc"></span>Safety Car</span>`
    );
  }
  if (hasVsc) {
    items.push(
      `<span class="marker-legend-item"><span class="marker-swatch marker-swatch--vsc"></span>Virtual Safety Car</span>`
    );
  }
  if (hasPits1) {
    items.push(
      `<span class="marker-legend-item"><span class="marker-swatch marker-swatch--pit" style="--swatch-color: ${color1};"></span>Boxes ${escapeHtml(driver1.name_acronym || '')} (${pitLaps1.length})</span>`
    );
  }
  if (hasPits2) {
    items.push(
      `<span class="marker-legend-item"><span class="marker-swatch marker-swatch--pit" style="--swatch-color: ${color2};"></span>Boxes ${escapeHtml(driver2.name_acronym || '')} (${pitLaps2.length})</span>`
    );
  }

  legendEl.classList.remove('is-hidden');
  legendEl.innerHTML = items.join('');
}

function renderStints({ driver1, driver2, stints1 = [], stints2 = [] }) {
  const stintsEl = document.getElementById('stints-container');
  if (!stintsEl) return;

  const compoundMeta = {
    SOFT: { code: 'S', cls: 'stint-soft' },
    MEDIUM: { code: 'M', cls: 'stint-medium' },
    HARD: { code: 'H', cls: 'stint-hard' },
    INTERMEDIATE: { code: 'I', cls: 'stint-inter' },
    WET: { code: 'W', cls: 'stint-wet' },
  };

  const rows = [
    { driver: driver1, stints: stints1 },
    { driver: driver2, stints: stints2 },
  ];

  const maxLap = Math.max(
    1,
    ...rows.flatMap((r) => r.stints.map((s) => Number(s.lap_end) || 0))
  );

  const hasAny = rows.some((r) => r.stints.length > 0);
  if (!hasAny) {
    stintsEl.innerHTML = `<p class="section-subtitle">Sem dados de estratégia de pneus para esta sessão.</p>`;
    return;
  }

  stintsEl.innerHTML = rows
    .map(({ driver, stints }) => {
      const code = escapeHtml(driver.name_acronym || `#${driver.driver_number}`);
      if (!stints.length) {
        return `
          <div class="stint-row">
            <span class="stint-driver">${code}</span>
            <span class="section-subtitle">Sem stints registados</span>
          </div>
        `;
      }

      const bars = stints
        .map((stint) => {
          const laps = Math.max(
            1,
            (Number(stint.lap_end) || 0) - (Number(stint.lap_start) || 1) + 1
          );
          const pct = Math.max(4, (laps / maxLap) * 100);
          const comp = String(stint.compound || 'UNKNOWN').toUpperCase();
          const meta = compoundMeta[comp] || { code: '?', cls: 'stint-unknown' };
          return `<div class="stint-bar ${meta.cls}" style="width: ${pct}%;" title="${escapeHtml(comp)}: ${laps} voltas">${meta.code} (${laps})</div>`;
        })
        .join('');

      return `
        <div class="stint-row">
          <span class="stint-driver">${code}</span>
          <div class="stint-track">${bars}</div>
        </div>
      `;
    })
    .join('');
}

export function renderTelemetryComparison({
  driver1,
  driver2,
  laps1 = [],
  laps2 = [],
  stints1 = [],
  stints2 = [],
  pits1 = [],
  pits2 = [],
  safetyCarEvents = [],
  hideOutliers = true,
  sessionType = 'race',
}) {
  const faceoffEl = document.getElementById('faceoff-container');
  const canvas = document.getElementById('lap-chart');
  const chartNoteEl = document.getElementById('lap-chart-note');

  const isQualifying = sessionType === 'qualifying';
  const color1 = normalizeColor(driver1?.team_colour);
  const rawColor2 = normalizeColor(driver2?.team_colour);
  const sameTeam = color1.toLowerCase() === rawColor2.toLowerCase();
  const color2 = sameTeam ? '#FFFFFF' : rawColor2;

  const stats1 = computeDriverStats(laps1, { hideOutliers, isQualifying });
  const stats2 = computeDriverStats(laps2, { hideOutliers, isQualifying });

  const renderDriverCard = (driver, own, other, borderColor) => {
    const acronym = escapeHtml(driver.name_acronym || `#${driver.driver_number}`);
    const fullName = escapeHtml(driver.full_name || '');
    const num = escapeHtml(driver.driver_number || '');
    const photoSrc = `./assets/drivers/${encodeURIComponent(driver.name_acronym || '')}.png`;

    const isLowerBest = (a, b) => Number.isFinite(a) && (!Number.isFinite(b) || a < b);
    const isHigherBest = (a, b) => Number.isFinite(a) && (!Number.isFinite(b) || a > b);

    const avgPaceBlock = isQualifying
      ? ''
      : `
        <div class="driver-metric-box">
          <span class="metric-label">Ritmo Médio</span>
          <strong class="metric-val ${isLowerBest(own.avgPace, other.avgPace) ? 'is-best' : ''}">
            ${formatLapTime(own.avgPace)}
          </strong>
        </div>
      `;

    return `
      <article class="panel driver-card" style="--driver-color: ${borderColor};">
        <div class="driver-card-head">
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
            <h2 class="driver-card-code">${acronym}</h2>
            <p class="driver-card-name">${fullName}</p>
          </div>
        </div>

        <div class="driver-metrics-grid">
          <div class="driver-metric-box">
            <span class="metric-label">Melhor Volta</span>
            <strong class="metric-val ${isLowerBest(own.bestLap, other.bestLap) ? 'is-best' : ''}">
              ${formatLapTime(own.bestLap)}
            </strong>
          </div>
          <div class="driver-metric-box">
            <span class="metric-label">Speed Trap</span>
            <strong class="metric-val ${isHigherBest(own.maxSpeed, other.maxSpeed) ? 'is-best' : ''}">
              ${Number.isFinite(own.maxSpeed) ? `${Math.round(own.maxSpeed)} km/h` : 'N/D'}
            </strong>
          </div>
          <div class="driver-metric-box">
            <span class="metric-label">Setor 1</span>
            <strong class="metric-val ${isLowerBest(own.bestS1, other.bestS1) ? 'is-best' : ''}">
              ${formatSector(own.bestS1)}
            </strong>
          </div>
          <div class="driver-metric-box">
            <span class="metric-label">Setor 2</span>
            <strong class="metric-val ${isLowerBest(own.bestS2, other.bestS2) ? 'is-best' : ''}">
              ${formatSector(own.bestS2)}
            </strong>
          </div>
          <div class="driver-metric-box">
            <span class="metric-label">Setor 3</span>
            <strong class="metric-val ${isLowerBest(own.bestS3, other.bestS3) ? 'is-best' : ''}">
              ${formatSector(own.bestS3)}
            </strong>
          </div>
          ${avgPaceBlock}
        </div>
      </article>
    `;
  };

  if (faceoffEl) {
    faceoffEl.classList.toggle('faceoff-grid--quali', isQualifying);

    if (isQualifying) {
      faceoffEl.innerHTML = `
        ${renderDriverCard(driver1, stats1, stats2, color1)}
        ${renderDriverCard(driver2, stats2, stats1, color2)}
      `;
    } else {
      const hasBothPace = Number.isFinite(stats1.avgPace) && Number.isFinite(stats2.avgPace);
      const avgDelta = hasBothPace ? Math.abs(stats1.avgPace - stats2.avgPace) : NaN;
      const fasterCode = !hasBothPace
        ? 'N/D'
        : stats1.avgPace <= stats2.avgPace
        ? escapeHtml(driver1.name_acronym || '')
        : escapeHtml(driver2.name_acronym || '');

      faceoffEl.innerHTML = `
        ${renderDriverCard(driver1, stats1, stats2, color1)}
        <div class="panel delta-center">
          <span class="section-kicker">Delta Médio</span>
          <div class="delta-value">${formatDelta(avgDelta)}</div>
          <span class="section-subtitle">Mais rápido: ${fasterCode}</span>
        </div>
        ${renderDriverCard(driver2, stats2, stats1, color2)}
      `;
    }

    faceoffEl.querySelectorAll('img[data-fallback-text]').forEach((img) => {
      img.addEventListener(
        'error',
        () => {
          img.replaceWith(document.createTextNode(img.dataset.fallbackText || ''));
        },
        { once: true }
      );
    });
  }

  renderStints({ driver1, driver2, stints1, stints2 });

  if (chartNoteEl) {
    if (isQualifying) {
      chartNoteEl.textContent =
        'Modo Qualificação: exibidas apenas voltas lançadas válidas (out-laps e in-laps excluídas).';
      chartNoteEl.classList.remove('is-hidden');
    } else {
      chartNoteEl.textContent = '';
      chartNoteEl.classList.add('is-hidden');
    }
  }

  if (!canvas || typeof Chart === 'undefined') return;

  if (lapChartInstance) {
    lapChartInstance.destroy();
    lapChartInstance = null;
  }

  const map1 = new Map(stats1.chartLaps.map((l) => [Number(l.lap_number), l.lap_duration]));
  const map2 = new Map(stats2.chartLaps.map((l) => [Number(l.lap_number), l.lap_duration]));

  const allLaps = Array.from(new Set([...map1.keys(), ...map2.keys()])).sort((a, b) => a - b);
  const maxLapNum = allLaps.length ? allLaps[allLaps.length - 1] : 1;

  const scPeriods = isQualifying ? [] : extractSafetyCarPeriods(safetyCarEvents, maxLapNum);
  const pitLaps1 = isQualifying
    ? []
    : pits1.map((p) => Number(p.lap_number)).filter((n) => Number.isFinite(n) && n > 0);
  const pitLaps2 = isQualifying
    ? []
    : pits2.map((p) => Number(p.lap_number)).filter((n) => Number.isFinite(n) && n > 0);

  renderMarkersLegend({
    scPeriods,
    pitLaps1,
    pitLaps2,
    driver1,
    driver2,
    color1,
    color2,
  });

  const raceEventsPlugin = createRaceEventsPlugin({
    allLaps,
    scPeriods,
    pitLaps1,
    pitLaps2,
    color1,
    color2,
  });

  lapChartInstance = new Chart(canvas, {
    type: 'line',
    data: {
      labels: allLaps.map((n) => `V${n}`),
      datasets: [
        {
          label: driver1.name_acronym || `#${driver1.driver_number}`,
          data: allLaps.map((n) => map1.get(n) ?? null),
          borderColor: color1,
          backgroundColor: color1,
          borderWidth: isQualifying ? 0 : 2.2,
          showLine: !isQualifying,
          pointRadius: isQualifying ? 5.5 : 2.5,
          pointHoverRadius: 7,
          spanGaps: !isQualifying,
          tension: 0.18,
        },
        {
          label: driver2.name_acronym || `#${driver2.driver_number}`,
          data: allLaps.map((n) => map2.get(n) ?? null),
          borderColor: color2,
          backgroundColor: color2,
          borderWidth: isQualifying ? 0 : 2.2,
          borderDash: sameTeam && !isQualifying ? [6, 4] : [],
          showLine: !isQualifying,
          pointRadius: isQualifying ? 5.5 : 2.5,
          pointHoverRadius: 7,
          spanGaps: !isQualifying,
          tension: 0.18,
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
    plugins: [raceEventsPlugin],
  });

  const c1 = driver1.name_acronym || `#${driver1.driver_number}`;
  const c2 = driver2.name_acronym || `#${driver2.driver_number}`;
  const modeText = isQualifying ? 'voltas lançadas de qualificação' : 'tempos por volta em corrida';
  updateChartA11y(
    canvas,
    `Gráfico de ${modeText} entre ${c1} (melhor volta ${formatLapTime(stats1.bestLap)}) e ${c2} (melhor volta ${formatLapTime(stats2.bestLap)}).`
  );
}