import { escapeHtml } from './formatters.js';
import { updateChartA11y } from './a11y.js';

let speedChartInstance = null;
let pedalsChartInstance = null;
let gearChartInstance = null;

function normalizeColor(hex) {
  if (!hex) return '#E10600';
  const clean = String(hex).trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{6}$/.test(clean) ? `#${clean}` : '#E10600';
}

function hexToRgba(hex, alpha = 0.16) {
  const clean = normalizeColor(hex).slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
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
 * Decima e normaliza qualquer canal de /car_data para 101 pontos (0% a 100% da volta),
 * alinhando ambos os pilotos no eixo X.
 */
function sampleChannelSeries(carData = [], windowInfo, field, transform = (v) => v, buckets = 100) {
  if (!Array.isArray(carData) || !carData.length || !windowInfo) return [];

  const duration = windowInfo.endMs - windowInfo.startMs;
  if (duration <= 0) return [];

  const points = [];
  for (const sample of carData) {
    const rawVal = Number(sample[field]);
    const ts = new Date(sample.date).getTime();
    if (!Number.isFinite(rawVal) || Number.isNaN(ts)) continue;
    const pct = ((ts - windowInfo.startMs) / duration) * 100;
    if (pct >= -1 && pct <= 101) {
      points.push({ pct: Math.min(100, Math.max(0, pct)), val: transform(rawVal) });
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

    series[i] =
      Math.abs(curr.pct - targetPct) <= Math.abs(next.pct - targetPct) ? curr.val : next.val;
  }

  return series;
}

export function destroySpeedTraceChart() {
  if (speedChartInstance) {
    speedChartInstance.destroy();
    speedChartInstance = null;
  }
  if (pedalsChartInstance) {
    pedalsChartInstance.destroy();
    pedalsChartInstance = null;
  }
  if (gearChartInstance) {
    gearChartInstance.destroy();
    gearChartInstance = null;
  }
}

function getBaseTooltipOptions(valueFormatter) {
  return {
    backgroundColor: '#101017',
    borderColor: '#38383F',
    borderWidth: 1,
    titleColor: '#FFFFFF',
    bodyColor: '#D0D0D2',
    callbacks: {
      title: (items) => `Progresso da volta: ${items[0]?.label || ''}`,
      label: (ctx) => valueFormatter(ctx),
    },
  };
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

  const speed1 = sampleChannelSeries(carData1, window1, 'speed');
  const speed2 = sampleChannelSeries(carData2, window2, 'speed');

  if (!speed1.length && !speed2.length) {
    return false;
  }

  const throttle1 = sampleChannelSeries(carData1, window1, 'throttle');
  const throttle2 = sampleChannelSeries(carData2, window2, 'throttle');
  const brake1 = sampleChannelSeries(carData1, window1, 'brake', (v) => (v > 0 ? 100 : 0));
  const brake2 = sampleChannelSeries(carData2, window2, 'brake', (v) => (v > 0 ? 100 : 0));
  const gear1 = sampleChannelSeries(carData1, window1, 'n_gear');
  const gear2 = sampleChannelSeries(carData2, window2, 'n_gear');

  const color1 = normalizeColor(driver1?.team_colour);
  const rawColor2 = normalizeColor(driver2?.team_colour);
  const sameTeam = color1.toLowerCase() === rawColor2.toLowerCase();
  const color2 = sameTeam ? '#FFFFFF' : rawColor2;

  const code1 = driver1.name_acronym || `#${driver1.driver_number}`;
  const code2 = driver2.name_acronym || `#${driver2.driver_number}`;

  if (summaryEl) {
    const statsText = (code, speedSeries, throttleSeries, lapNum, color) => {
      const vals = speedSeries.filter((v) => Number.isFinite(v));
      if (!vals.length) return '';
      const maxV = Math.round(Math.max(...vals));
      const avgV = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);

      const tVals = throttleSeries.filter((v) => Number.isFinite(v));
      const fullThrottlePct = tVals.length
        ? Math.round((tVals.filter((v) => v >= 99).length / tVals.length) * 100)
        : null;
      const throttlePart = fullThrottlePct !== null ? ` · Fundo ${fullThrottlePct}%` : '';

      return `
        <div class="speed-summary-pill" style="--swatch-color: ${color};">
          <span class="speed-summary-dot"></span>
          <strong>${escapeHtml(code)}</strong>
          <span>V${escapeHtml(lapNum)} · Máx ${maxV} km/h · Média ${avgV} km/h${throttlePart}</span>
        </div>
      `;
    };

    summaryEl.innerHTML =
      statsText(code1, speed1, throttle1, lapNum1, color1) +
      statsText(code2, speed2, throttle2, lapNum2, color2);
  }

  const labels = Array.from({ length: 101 }, (_, idx) => `${idx}%`);
  const xAxisConfig = {
    ticks: {
      color: '#949498',
      font: { family: 'JetBrains Mono', size: 11 },
      maxTicksLimit: 11,
    },
    grid: { color: 'rgba(56, 56, 63, 0.35)' },
  };

  // 1. Gráfico de Velocidade
  speedChartInstance = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: `${code1} (V${lapNum1})`,
          data: speed1,
          borderColor: color1,
          backgroundColor: color1,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.15,
        },
        {
          label: `${code2} (V${lapNum2})`,
          data: speed2,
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
        tooltip: getBaseTooltipOptions((ctx) => `${ctx.dataset.label}: ${Math.round(ctx.parsed.y)} km/h`),
      },
      scales: {
        x: xAxisConfig,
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

  // 2. Gráfico de Acelerador (%) & Travão
  const pedalsCanvas = document.getElementById('throttle-brake-chart');
  if (pedalsCanvas) {
    pedalsChartInstance = new Chart(pedalsCanvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: `${code1} Acel.`,
            data: throttle1,
            borderColor: color1,
            backgroundColor: color1,
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 3,
            tension: 0.1,
          },
          {
            label: `${code2} Acel.`,
            data: throttle2,
            borderColor: color2,
            backgroundColor: color2,
            borderWidth: 2,
            borderDash: sameTeam ? [6, 4] : [],
            pointRadius: 0,
            pointHoverRadius: 3,
            tension: 0.1,
          },
          {
            label: `${code1} Travão`,
            data: brake1,
            borderColor: hexToRgba(color1, 0.75),
            backgroundColor: hexToRgba(color1, 0.14),
            borderWidth: 1.25,
            borderDash: [2, 2],
            stepped: true,
            fill: true,
            pointRadius: 0,
          },
          {
            label: `${code2} Travão`,
            data: brake2,
            borderColor: hexToRgba(color2, 0.75),
            backgroundColor: hexToRgba(color2, 0.12),
            borderWidth: 1.25,
            borderDash: [2, 2],
            stepped: true,
            fill: true,
            pointRadius: 0,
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
              font: { family: 'JetBrains Mono', size: 11 },
              boxWidth: 14,
            },
          },
          tooltip: getBaseTooltipOptions((ctx) => {
            const val = Math.round(ctx.parsed.y);
            if (ctx.dataset.label.includes('Travão')) {
              return `${ctx.dataset.label}: ${val > 0 ? 'ON' : 'OFF'}`;
            }
            return `${ctx.dataset.label}: ${val}%`;
          }),
        },
        scales: {
          x: xAxisConfig,
          y: {
            min: 0,
            max: 105,
            ticks: {
              color: '#949498',
              font: { family: 'JetBrains Mono', size: 11 },
              stepSize: 50,
              callback: (v) => (v <= 100 ? `${v}%` : ''),
            },
            grid: { color: 'rgba(56, 56, 63, 0.35)' },
          },
        },
      },
    });
  }

  // 3. Gráfico de Mudanças (1 a 8)
  const gearCanvas = document.getElementById('gear-chart');
  if (gearCanvas) {
    gearChartInstance = new Chart(gearCanvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: `${code1} Mudança`,
            data: gear1,
            borderColor: color1,
            backgroundColor: color1,
            borderWidth: 2,
            stepped: true,
            pointRadius: 0,
            pointHoverRadius: 3,
          },
          {
            label: `${code2} Mudança`,
            data: gear2,
            borderColor: color2,
            backgroundColor: color2,
            borderWidth: 2,
            borderDash: sameTeam ? [6, 4] : [],
            stepped: true,
            pointRadius: 0,
            pointHoverRadius: 3,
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
              font: { family: 'JetBrains Mono', size: 11 },
              boxWidth: 14,
            },
          },
          tooltip: getBaseTooltipOptions((ctx) => `${ctx.dataset.label}: ${Math.round(ctx.parsed.y)}ª`),
        },
        scales: {
          x: xAxisConfig,
          y: {
            min: 1,
            max: 8,
            ticks: {
              color: '#949498',
              font: { family: 'JetBrains Mono', size: 11 },
              stepSize: 1,
            },
            grid: { color: 'rgba(56, 56, 63, 0.35)' },
          },
        },
      },
    });
  }

  const max1 = Math.round(Math.max(0, ...speed1.filter(Number.isFinite)));
  const max2 = Math.round(Math.max(0, ...speed2.filter(Number.isFinite)));
  updateChartA11y(
    canvas,
    `Traçado de velocidade, acelerador, travão e mudanças da melhor volta entre ${code1} (máxima ${max1} km/h) e ${code2} (máxima ${max2} km/h).`
  );

  return true;
}