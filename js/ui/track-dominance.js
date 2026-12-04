import { escapeHtml } from './formatters.js';

function normalizeByTime(items, valueKey = null) {
  const valid = items
    .map((item) => ({
      ts: Date.parse(item.date),
      raw: item,
      val: valueKey ? Number(item[valueKey]) : null,
    }))
    .filter((item) => Number.isFinite(item.ts) && (valueKey === null || Number.isFinite(item.val)))
    .sort((a, b) => a.ts - b.ts);

  if (valid.length < 2) return [];
  const start = valid[0].ts;
  const span = valid[valid.length - 1].ts - start;
  if (span <= 0) return [];

  return valid.map((item) => ({
    t: (item.ts - start) / span,
    raw: item.raw,
    val: item.val,
  }));
}

function sampleSpeedAt(series, t, state) {
  while (state.idx < series.length - 2 && series[state.idx + 1].t < t) {
    state.idx += 1;
  }
  const a = series[state.idx];
  const b = series[state.idx + 1] || a;
  if (b.t === a.t) return a.val;
  const ratio = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
  return a.val + (b.val - a.val) * ratio;
}

export function renderTrackDominance({
  canvas,
  summaryEl,
  legendEl,
  locationPoints,
  carData1,
  carData2,
  driver1,
  driver2,
  color1,
  color2,
}) {
  if (!canvas) return;

  const cleanLoc = (locationPoints || []).filter(
    (p) => Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)) && !(Number(p.x) === 0 && Number(p.y) === 0)
  );

  const locSeries = normalizeByTime(cleanLoc);
  const speed1 = normalizeByTime(carData1 || [], 'speed');
  const speed2 = normalizeByTime(carData2 || [], 'speed');

  if (locSeries.length < 20 || speed1.length < 10 || speed2.length < 10) {
    if (summaryEl) {
      summaryEl.innerHTML = `<span class="section-subtitle">Dados GPS (/location) indisponíveis para esta volta na OpenF1.</span>`;
    }
    if (legendEl) legendEl.innerHTML = '';
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const ptr1 = { idx: 0 };
  const ptr2 = { idx: 0 };
  const segments = [];
  let count1 = 0;
  let count2 = 0;

  for (let i = 0; i < locSeries.length - 1; i += 1) {
    const pA = locSeries[i];
    const pB = locSeries[i + 1];
    const midT = (pA.t + pB.t) / 2;
    const v1 = sampleSpeedAt(speed1, midT, ptr1);
    const v2 = sampleSpeedAt(speed2, midT, ptr2);
    const diff = v1 - v2;

    let winner = 0;
    if (Math.abs(diff) > 1.5) {
      winner = diff > 0 ? 1 : 2;
      if (winner === 1) count1 += 1;
      else count2 += 1;
    }

    segments.push({
      x1: Number(pA.raw.x),
      y1: Number(pA.raw.y),
      x2: Number(pB.raw.x),
      y2: Number(pB.raw.y),
      winner,
    });
  }

  const totalDecided = Math.max(1, count1 + count2);
  const pct1 = Math.round((count1 / totalDecided) * 100);
  const pct2 = 100 - pct1;

  const code1 = escapeHtml(driver1?.name_acronym || 'P1');
  const code2 = escapeHtml(driver2?.name_acronym || 'P2');

  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="dominance-bar-wrap">
        <div class="dominance-bar-labels">
          <span style="color: ${color1}"><strong>${code1}</strong> ${pct1}% do traçado</span>
          <span style="color: ${color2}">${pct2}% do traçado <strong>${code2}</strong></span>
        </div>
        <div class="dominance-bar-track" aria-hidden="true">
          <div class="dominance-bar-fill" style="width: ${pct1}%; background-color: ${color1};"></div>
          <div class="dominance-bar-fill" style="width: ${pct2}%; background-color: ${color2};"></div>
        </div>
      </div>
    `;
  }

  if (legendEl) {
    legendEl.innerHTML = `
      <span class="dominance-legend-item"><i style="background:${color1}"></i> Mais rápido: ${code1}</span>
      <span class="dominance-legend-item"><i style="background:${color2}"></i> Mais rápido: ${code2}</span>
      <span class="dominance-legend-item"><i style="background:#6b7280"></i> Empate (&le; 1.5 km/h)</span>
    `;
  }

  const dpr = window.devicePixelRatio || 1;
  const width = canvas.parentElement?.clientWidth || 800;
  const height = 420;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const s of segments) {
    if (s.x1 < minX) minX = s.x1;
    if (s.x1 > maxX) maxX = s.x1;
    if (s.y1 < minY) minY = s.y1;
    if (s.y1 > maxY) maxY = s.y1;
  }

  const pad = 42;
  const rangeX = Math.max(1, maxX - minX);
  const rangeY = Math.max(1, maxY - minY);
  const scale = Math.min((width - pad * 2) / rangeX, (height - pad * 2) / rangeY);
  const offsetX = (width - rangeX * scale) / 2;
  const offsetY = (height - rangeY * scale) / 2;

  const toX = (x) => offsetX + (x - minX) * scale;
  const toY = (y) => height - (offsetY + (y - minY) * scale);

  const isLight = document.documentElement.classList.contains('pref-light-mode');
  const outlineColor = isLight ? 'rgba(21, 21, 30, 0.16)' : 'rgba(255, 255, 255, 0.12)';
  const tieColor = isLight ? '#9ca3af' : '#6b7280';

  // 1. Contorno base do circuito
  ctx.beginPath();
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = outlineColor;
  ctx.moveTo(toX(segments[0].x1), toY(segments[0].y1));
  for (const s of segments) {
    ctx.lineTo(toX(s.x2), toY(s.y2));
  }
  ctx.stroke();

  // 2. Segmentos coloridos por piloto dominante
  ctx.lineWidth = 5.5;
  for (const s of segments) {
    ctx.beginPath();
    ctx.strokeStyle = s.winner === 1 ? color1 : s.winner === 2 ? color2 : tieColor;
    ctx.moveTo(toX(s.x1), toY(s.y1));
    ctx.lineTo(toX(s.x2), toY(s.y2));
    ctx.stroke();
  }

  // 3. Marcador de Meta (Start/Finish)
  const startX = toX(segments[0].x1);
  const startY = toY(segments[0].y1);
  ctx.beginPath();
  ctx.arc(startX, startY, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#e10600';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.fillStyle = isLight ? '#15151e' : '#ffffff';
  ctx.fillText('META', startX + 10, startY + 4);
}