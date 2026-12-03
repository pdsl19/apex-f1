import { escapeHtml } from './formatters.js';
import { updateChartA11y } from './a11y.js';

let speedChartInstance = null;

function normalizeColor(hex) {
  if (!hex) return '#E10600';
  const clean = String(hex).trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(clean) ? `#${clean}` : '#E10600';
}

export function getLapTimeWindow(lap) {
  if (!lap?.date_start || !Number.isFinite(lap?.lap_duration) || lap.lap_duration <= 0) {
    return null;
  }

  const startMs = new Date(lap.date_start).getTime();
  if (Number.isNaN(startMs)) return null;

  const endMs = startMs + Math.ceil(lap.lap_duration * 1000);
  return {
    startMs,
    endMs,
    startIso: lap.date_start,
    endIso: new Date(endMs).toISOString(),
  };
}

/**
 * Decima e normaliza as amostras de velocidade para 101 pontos (0% a 100% da volta),
 * reduzindo o volume de dados no grafico e alinhando ambos os pilotos no eixo X.
 */
function sampleSpeedSeries(carData = [], windowInfo, buckets = 100) {
  if (!Array.isArray(carData) || !carData.length || !windowInfo) return [];

  const duration = windowInfo.endMs - windowInfo.startMs;
  if (duration <= 0) return [];

  const points = [];
  for (const sample of carData) {
    const speed = Number(sample.speed);
    const ts = new Date(sample.date).getTime();
    if (!Number.isFinite(speed) || Number.isNaN(ts)) continue;
    const pct = ((ts - windowInfo.startMs) / duration) * 100;
    if (pct >= -1 && pct <= 101) {
      points.push({ pct: Math.min(100, Math.max(0, pct)), speed });
    }
  }

  if (!points.length) return [];
  points.sort((a, b) => a.pct - b.pct);

  const series = new Array(buckets + 1).fill(null);
  let cursor = 0;

  for (let i = 0; i <= buckets; i += 1) {
    const targetPct = (i / buckets) * 100;
    while (cursor < points.length - 1 && points[cursor + 1].pct < targetPct) {
      cursor += 1;
    }

    const curr = points[cursor];
    const next = points[Math.min(cursor + 1, points.length - 1)];

    if (Math.abs(curr.pct - targetPct) <= Math.abs(next.pct - targetPct)) {
      series[i] = curr.speed;
    } else {
      series[i] = next.speed;
    }
  }

  return series;
}

export function destroySpeedTraceChart() {
  if (speedChartInstance) {
    speedChartInstance.destroy();
    speedChartInstance = null;
  }
}

export function renderSpeedTrace({
  canvas,
  summaryEl,
  driver1,
  driver2,
  carData1,
  carData2,
  window1,
  window2,
  lapNum1,
  lapNum2,
}) {
  destroySpeedTraceChart();

  if (!canvas || typeof Chart === 'undefined') return false;

  const series1 = sampleSpeedSeries(carData1, window1, 100);
  const series2 = sampleSpeedSeries(carData2, window2, 100);

  if (!series1.length && !series2.length) {
    return false;
  }

  const color1 = normalizeColor(driver1?.team_colour);
  const rawColor2 = normalizeColor(driver2?.team_colour);
  const sameTeam = color1.toLowerCase() === rawColor2.toLowerCase();
  const color2 = sameTeam ? '#FFFFFF' : rawColor2;

  const code1 = driver1.name_acronym || `#${driver1.driver_number}`;
  const code2 = driver2.name_acronym || `#${driver2.driver_number}`;

  if (summaryEl) {
    const statsText = (code, series, lapNum, color) => {
      const vals = series.filter((v) => Number.isFinite(v));
      if (!vals.length) return '';
      const maxV = Math.round(Math.max(...vals));
      const avgV = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
      return `
        <div class="speed-summary-pill" style="--swatch-color: ${color};">
          <span class="speed-summary-dot"></span>
          <strong>${escapeHtml(code)}</strong>
          <span>V${escapeHtml(lapNum)} · Máx ${maxV} km/h · Média ${avgV} km/h</span>
        </div>
      `;
    };

    summaryEl.innerHTML =
      statsText(code1, series1, lapNum1, color1) + statsText(code2, series2, lapNum2, color2);
  }

  const labels = Array.from({ length: 101 }, (_, idx) => `${idx}%`);

  speedChartInstance = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: `${code1} (V${lapNum1})`,
          data: series1,
          borderColor: color1,
          backgroundColor: color1,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.15,
        },
        {
          label: `${code2} (V${lapNum2})`,
          data: series2,
          borderColor: color2,
          backgroundColor: color2,
          borderWidth: 2,
          borderDash: sameTeam ? [6, 4] : [],
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.15,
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
            title: (items) => `Progresso da volta: ${items[0]?.label || ''}`,
            label: (ctx) => `${ctx.dataset.label}: ${Math.round(ctx.parsed.y)} km/h`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            color: '#949498',
            font: { family: 'JetBrains Mono', size: 11 },
            maxTicksLimit: 11,
          },
          grid: { color: 'rgba(56, 56, 63, 0.35)' },
        },
        y: {
          title: {
            display: true,
            text: 'km/h',
            color: '#949498',
            font: { family: 'JetBrains Mono', size: 11 },
          },
          ticks: { color: '#949498', font: { family: 'JetBrains Mono', size: 11 } },
          grid: { color: 'rgba(56, 56, 63, 0.35)' },
        },
      },
    },
  });

  const max1 = Math.round(Math.max(0, ...series1.filter(Number.isFinite)));
  const max2 = Math.round(Math.max(0, ...series2.filter(Number.isFinite)));
  updateChartA11y(
    canvas,
    `Traçado de velocidade da melhor volta entre ${code1} (máxima ${max1} km/h) e ${code2} (máxima ${max2} km/h).`
  );



  return true;
}