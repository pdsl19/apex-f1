import { getOldestCacheTimestamp } from './api/client.js';
import {
  getTelemetryUrls,
  getRaceSessions,
  getQualifyingSessions,
  getSessionDrivers,
  getSessionWeather,
  getDriverLaps,
  getDriverStints,
  getDriverPits,
  getSafetyCarEvents,
  getDriverCarData,
  getDriverLocation,
} from './api/openf1.js';
import { renderTrackDominance } from './ui/track-dominance.js';
import { escapeHtml, formatLisbonClock, formatCacheAge } from './ui/formatters.js';
import { renderSkeleton, renderEmptyState, renderErrorState } from './ui/states.js';
import { renderWeather, renderTelemetryComparison, findBestLap } from './ui/telemetry.js';
import {
  getLapTimeWindow,
  renderSpeedTrace,
  destroySpeedTraceChart,
} from './ui/speed-trace.js';
import { initNavbarUX } from './motion/animations.js';
import { initCommandPalette } from './ui/command-palette.js';
import { initAccessibleTabs } from './ui/a11y.js';
import { getFavorites } from './ui/favorites.js';

const state = {
  sessionType: 'race',
  activeChartTab: 'laps',
  sessions: [],
  sessionDrivers: [],
  selectedSessionKey: null,
  selectedCountry: null,
  preferredDrivers: [null, null],
  lastComparison: null,
  speedTraceKey: null,
};

function startLisbonClock() {
  const timeEl = document.getElementById('lisbon-clock');
  const tzEl = document.getElementById('lisbon-tz');
  if (!timeEl) return;

  const update = () => {
    const { time, tz } = formatLisbonClock(new Date());
    timeEl.textContent = time;
    if (tzEl) tzEl.textContent = tz;
  };

  update();
  setInterval(update, 1000);
}
function clearOpenF1LiveLock() {
  const main = document.getElementById('main-content');
  main?.classList.remove('is-openf1-locked');
  document.getElementById('telemetry-live-lock')?.remove();
}

function showOpenF1LiveLock(detailText, onRetry) {
  const main = document.getElementById('main-content');
  if (!main) return;

  main.classList.add('is-openf1-locked');

  let lockEl = document.getElementById('telemetry-live-lock');
  if (!lockEl) {
    lockEl = document.createElement('section');
    lockEl.id = 'telemetry-live-lock';
    lockEl.className = 'live-lock-screen';
    main.appendChild(lockEl);
  }

  lockEl.innerHTML = `
    <div class="panel live-lock-card live-lock-card--full" role="status">
      <div class="live-lock-head">
        <span class="live-lock-dot" aria-hidden="true"></span>
        <span class="live-lock-kicker">Pit Wall Data · Sessão em Direto</span>
      </div>
      <h1 class="live-lock-title">Telemetria Temporariamente Indisponível</h1>
      <p class="live-lock-text">
        ${escapeHtml(detailText)} A OpenF1 restringe o acesso gratuito (incluindo sessões anteriores) enquanto decorre uma sessão oficial de Fórmula 1 em pista. Volta a abrir automaticamente assim que a sessão terminar.
      </p>
      <div class="live-lock-actions">
        <button type="button" class="btn btn-primary btn-sm" data-retry-openf1>Tentar de novo</button>
        <a href="./calendar.html" class="btn btn-secondary btn-sm">Calendário e Resultados</a>
        <a href="./standings.html" class="btn btn-secondary btn-sm">Classificação</a>
        <a href="./grid.html" class="btn btn-secondary btn-sm">Grelha 2026</a>
      </div>
    </div>
  `;

  lockEl.querySelector('[data-retry-openf1]')?.addEventListener('click', () => {
    clearOpenF1LiveLock();
    if (typeof onRetry === 'function') onRetry();
  });
}
function readTelemetryUrlParams() {
  
  const params = new URLSearchParams(window.location.search);
  const rawType = (params.get('type') || '').toLowerCase();
  return {
    type: rawType === 'qualifying' ? 'qualifying' : 'race',
    gp: params.get('gp') ? Number(params.get('gp')) : null,
    d1: (params.get('d1') || '').toUpperCase() || null,
    d2: (params.get('d2') || '').toUpperCase() || null,
    date: (params.get('date') || '').trim() || null,
    country: (params.get('country') || '').trim() || null,
  };
}

function syncTelemetryUrl(sessionKey, driver1, driver2) {
  if (!sessionKey || !driver1 || !driver2) return;
  const url = new URL(window.location.href);
  url.searchParams.delete('date');
  url.searchParams.delete('country');
  if (state.sessionType === 'qualifying') {
    url.searchParams.set('type', 'qualifying');
  } else {
    url.searchParams.delete('type');
  }
  url.searchParams.set('gp', String(sessionKey));
  url.searchParams.set('d1', driver1.name_acronym || String(driver1.driver_number));
  url.searchParams.set('d2', driver2.name_acronym || String(driver2.driver_number));
  window.history.replaceState({}, '', `${url.pathname}${url.search}`);
}

function updateTelemetryCacheAge(sessionKey, num1, num2) {
  const el = document.getElementById('cache-age-indicator');
  if (!el || !sessionKey || !num1 || !num2) return;
  const urls = getTelemetryUrls(sessionKey, num1, num2, state.sessionType);
  const oldestTs = getOldestCacheTimestamp(urls);
  el.textContent = oldestTs ? formatCacheAge(oldestTs) : '';
}

function updateSessionTypeUI() {
  const raceBtn = document.getElementById('session-type-race');
  const qualiBtn = document.getElementById('session-type-quali');
  const filterWrap = document.getElementById('filter-outliers-wrap');
  const isQuali = state.sessionType === 'qualifying';

  raceBtn?.classList.toggle('is-active', !isQuali);
  raceBtn?.setAttribute('aria-pressed', String(!isQuali));
  qualiBtn?.classList.toggle('is-active', isQuali);
  qualiBtn?.setAttribute('aria-pressed', String(isQuali));
  filterWrap?.classList.toggle('is-hidden', isQuali);
}

function resolveInitialSession(completed, urlState) {
  if (urlState?.gp && completed.some((s) => Number(s.session_key) === urlState.gp)) {
    return { key: urlState.gp, notFoundMessage: null };
  }

  const targetCountry = urlState?.country || state.selectedCountry;
  const targetDate = urlState?.date || null;

  if (targetDate || targetCountry) {
    const byDate = targetDate
      ? completed.find((s) => (s.date_start || '').slice(0, 10) === targetDate)
      : null;

    const byCountry =
      !byDate && targetCountry
        ? completed.find((s) =>
            (s.country_name || '').toLowerCase().includes(targetCountry.toLowerCase())
          )
        : null;

    const matched = byDate || byCountry;
    if (matched) {
      return { key: Number(matched.session_key), notFoundMessage: null };
    }

    return {
      key: Number(completed[0].session_key),
      notFoundMessage: 'Sessão indisponível para o GP pedido. A mostrar o GP mais recente.',
    };
  }

  return { key: Number(completed[0].session_key), notFoundMessage: null };
}

async function loadTelemetrySessions(forceRefresh = false, urlOverride = null) {
  const raceSelect = document.getElementById('race-select');
  const statusEl = document.getElementById('telemetry-status');
  const faceoffEl = document.getElementById('faceoff-container');

  if (!raceSelect) return;
  clearOpenF1LiveLock();
  updateSessionTypeUI();
  if (statusEl) {
    statusEl.textContent =
      state.sessionType === 'qualifying'
        ? 'A carregar sessões de qualificação...'
        : 'A carregar sessões de corrida...';
  }

  const fetchSessions =
    state.sessionType === 'qualifying' ? getQualifyingSessions : getRaceSessions;

  try {
    const sessions = await fetchSessions(2026, {
      forceRefresh,
      onRevalidate: (fresh) => {
        const now = Date.now();
        const freshCompleted = fresh
          .filter((s) => new Date(s.date_start).getTime() <= now)
          .reverse();
        if (freshCompleted.length > state.sessions.length) {
          const currentVal = raceSelect.value;
          state.sessions = freshCompleted;
          raceSelect.innerHTML = freshCompleted
            .map(
              (s) =>
                `<option value="${s.session_key}" data-country="${escapeHtml(s.country_name || '')}" data-date="${escapeHtml((s.date_start || '').slice(0, 10))}">${escapeHtml(s.country_name)} : ${escapeHtml(s.circuit_short_name)}</option>`
            )
            .join('');
          raceSelect.value = currentVal;
        }
      },
    });

    const now = Date.now();
    const completed = sessions.filter((s) => new Date(s.date_start).getTime() <= now).reverse();
    state.sessions = completed;

    if (!completed.length) {
      raceSelect.innerHTML = `<option value="">Sem sessões disponíveis</option>`;
      renderEmptyState(faceoffEl, 'Ainda não existem sessões deste tipo disponíveis na OpenF1.');
      return;
    }

    raceSelect.innerHTML = completed
      .map(
        (s) =>
          `<option value="${s.session_key}" data-country="${escapeHtml(s.country_name || '')}" data-date="${escapeHtml((s.date_start || '').slice(0, 10))}">${escapeHtml(s.country_name)} : ${escapeHtml(s.circuit_short_name)}</option>`
      )
      .join('');

    const { key, notFoundMessage } = resolveInitialSession(completed, urlOverride);

    raceSelect.value = String(key);
    await loadSession(key, urlOverride, notFoundMessage);
  } catch {
    showOpenF1LiveLock('Não foi possível obter a lista de sessões.', () =>
      loadTelemetrySessions(true, urlOverride)
    );
  }
}

async function loadSession(sessionKey, urlOverride = null, customNotice = null) {
  const d1Select = document.getElementById('driver1-select');
  const d2Select = document.getElementById('driver2-select');
  const statusEl = document.getElementById('telemetry-status');
  const faceoffEl = document.getElementById('faceoff-container');

  state.selectedSessionKey = sessionKey;
  const currentSessionObj = state.sessions.find((s) => Number(s.session_key) === Number(sessionKey));
  if (currentSessionObj?.country_name) {
    state.selectedCountry = currentSessionObj.country_name;
  }

  if (statusEl) statusEl.textContent = 'A carregar pilotos e meteorologia...';
  renderSkeleton(faceoffEl, state.sessionType === 'qualifying' ? 2 : 3, 120);

  try {
    const [drivers, weather] = await Promise.all([
      getSessionDrivers(sessionKey),
      getSessionWeather(sessionKey),
    ]);

    renderWeather(weather);

    const uniqueMap = new Map();
    drivers.forEach((d) => {
      if (d.driver_number && !uniqueMap.has(d.driver_number)) {
        uniqueMap.set(d.driver_number, d);
      }
    });

    const list = Array.from(uniqueMap.values()).sort((a, b) =>
      (a.name_acronym || '').localeCompare(b.name_acronym || '')
    );
    state.sessionDrivers = list;

    if (list.length < 2) {
      renderEmptyState(faceoffEl, 'Dados de pilotos insuficientes nesta sessão.');
      return;
    }

    const optionsHtml = list
      .map(
        (d) =>
          `<option value="${d.driver_number}">${escapeHtml(d.name_acronym || `#${d.driver_number}`)} : ${escapeHtml(d.full_name || '')}</option>`
      )
      .join('');

    d1Select.innerHTML = optionsHtml;
    d2Select.innerHTML = optionsHtml;

    const findByAcronym = (code) =>
      code ? list.find((d) => (d.name_acronym || '').toUpperCase() === code) : null;

    const urlD1 = urlOverride ? findByAcronym(urlOverride.d1) : null;
    const urlD2 = urlOverride ? findByAcronym(urlOverride.d2) : null;
    const fav = getFavorites();
    const favD1 = fav.driverCode ? findByAcronym(fav.driverCode) : null;

    const hasPref1 = list.some((d) => String(d.driver_number) === String(state.preferredDrivers[0]));
    const hasPref2 = list.some((d) => String(d.driver_number) === String(state.preferredDrivers[1]));

    const picked1 = urlD1
      ? String(urlD1.driver_number)
      : hasPref1
      ? state.preferredDrivers[0]
      : favD1
      ? String(favD1.driver_number)
      : String(list[0].driver_number);

    const fallbackD2 = list.find((d) => String(d.driver_number) !== picked1) || list[1];
    const picked2 = urlD2
      ? String(urlD2.driver_number)
      : hasPref2 && state.preferredDrivers[1] !== picked1
      ? state.preferredDrivers[1]
      : String(fallbackD2.driver_number);

    d1Select.value = picked1;
    d2Select.value = picked2;

    await runComparison(customNotice);
  } catch {
    showOpenF1LiveLock('Não foi possível carregar os dados desta sessão.', () =>
      loadSession(sessionKey)
    );
  }
}

async function runComparison(customNotice = null) {
  const d1Select = document.getElementById('driver1-select');
  const d2Select = document.getElementById('driver2-select');
  const outlierCheck = document.getElementById('filter-outliers');
  const statusEl = document.getElementById('telemetry-status');
  const faceoffEl = document.getElementById('faceoff-container');
  const stintsEl = document.getElementById('stints-container');

  const num1 = Number(d1Select.value);
  const num2 = Number(d2Select.value);
  state.preferredDrivers = [String(num1), String(num2)];

  const driver1 = state.sessionDrivers.find((d) => Number(d.driver_number) === num1);
  const driver2 = state.sessionDrivers.find((d) => Number(d.driver_number) === num2);

  if (!driver1 || !driver2 || !state.selectedSessionKey) return;

  const isRace = state.sessionType === 'race';
  if (statusEl) statusEl.textContent = 'A carregar voltas e stints...';
  renderSkeleton(faceoffEl, isRace ? 3 : 2, 120);
  renderSkeleton(stintsEl, 2, 32);

  try {
    const requests = [
      getDriverLaps(state.selectedSessionKey, num1),
      getDriverLaps(state.selectedSessionKey, num2),
      getDriverStints(state.selectedSessionKey, num1),
      getDriverStints(state.selectedSessionKey, num2),
    ];

    if (isRace) {
      requests.push(
        getDriverPits(state.selectedSessionKey, num1).catch(() => []),
        getDriverPits(state.selectedSessionKey, num2).catch(() => []),
        getSafetyCarEvents(state.selectedSessionKey).catch(() => [])
      );
    }

    const [laps1, laps2, stints1, stints2, pits1 = [], pits2 = [], safetyCarEvents = []] =
      await Promise.all(requests);

    state.lastComparison = {
      driver1,
      driver2,
      laps1,
      laps2,
      stints1,
      stints2,
      pits1,
      pits2,
      safetyCarEvents,
      sessionType: state.sessionType,
    };
    state.speedTraceKey = null;

    renderTelemetryComparison({
      ...state.lastComparison,
      hideOutliers: Boolean(outlierCheck?.checked),
    });

    syncTelemetryUrl(state.selectedSessionKey, driver1, driver2);
    updateTelemetryCacheAge(state.selectedSessionKey, num1, num2);
    if (statusEl) statusEl.textContent = customNotice || 'Telemetria sincronizada';

    if (state.activeChartTab === 'speed') {
      await loadSpeedTrace();
    } else if (state.activeChartTab === 'dominance') {
      await loadTrackDominance();
    } else if (state.activeChartTab === 'dominance') {
      await loadTrackDominance();
    }
  } catch {
    showOpenF1LiveLock('Não foi possível obter os tempos por volta e stints.', () =>
      runComparison()
    );
  }
}

async function loadSpeedTrace(forceRefresh = false) {
  const stateEl = document.getElementById('speed-trace-state');
  const summaryEl = document.getElementById('speed-trace-summary');
  const canvasWrap = document.getElementById('speed-canvas-wrap');
  const canvas = document.getElementById('speed-chart');

  if (!state.lastComparison || !state.selectedSessionKey) {
    canvasWrap?.classList.add('is-hidden');
    renderEmptyState(stateEl, 'Seleciona primeiro dois pilotos para ver o traçado de velocidade.');
    return;
  }

  const { driver1, driver2, laps1, laps2 } = state.lastComparison;
  const traceKey = `${state.selectedSessionKey}:${driver1.driver_number}:${driver2.driver_number}`;

  if (!forceRefresh && state.speedTraceKey === traceKey) {
    return;
  }

  const best1 = findBestLap(laps1);
  const best2 = findBestLap(laps2);
  const win1 = getLapTimeWindow(best1);
  const win2 = getLapTimeWindow(best2);

  if (summaryEl) summaryEl.innerHTML = '';
  canvasWrap?.classList.add('is-hidden');
  destroySpeedTraceChart();

  if (!win1 && !win2) {
    renderEmptyState(
      stateEl,
      'Não existem marcas temporais suficientes nas melhores voltas para obter a velocidade.'
    );
    return;
  }

  renderSkeleton(stateEl, 2, 120);

  try {
    const [carData1, carData2] = await Promise.all([
      win1
        ? getDriverCarData(
            state.selectedSessionKey,
            driver1.driver_number,
            win1.startIso,
            win1.endIso,
            { forceRefresh }
          )
        : Promise.resolve([]),
      win2
        ? getDriverCarData(
            state.selectedSessionKey,
            driver2.driver_number,
            win2.startIso,
            win2.endIso,
            { forceRefresh }
          )
        : Promise.resolve([]),
    ]);

    if (!carData1.length && !carData2.length) {
      renderEmptyState(stateEl, 'A OpenF1 não devolveu dados de velocidade para estas voltas.');
      return;
    }

    if (stateEl) stateEl.innerHTML = '';
    canvasWrap?.classList.remove('is-hidden');

    const rendered = renderSpeedTrace({
      canvas,
      summaryEl,
      driver1,
      driver2,
      carData1,
      carData2,
      window1: win1,
      window2: win2,
      lapNum1: best1?.lap_number || '-',
      lapNum2: best2?.lap_number || '-',
    });

    if (!rendered) {
      canvasWrap?.classList.add('is-hidden');
      renderEmptyState(stateEl, 'Sem amostras de velocidade válidas para desenhar o gráfico.');
      return;
    }

    state.lastSpeedPayload = {
      traceKey,
      driver1,
      driver2,
      win1,
      win2,
      carData1,
      carData2,
    };
    state.lastSpeedPayload = {
      traceKey,
      driver1,
      driver2,
      win1,
      win2,
      carData1,
      carData2,
    };
    state.speedTraceKey = traceKey;
  } catch {
    canvasWrap?.classList.add('is-hidden');
    renderErrorState(
      stateEl,
      'Telemetria de carro indisponível (a OpenF1 bloqueia pedidos durante sessões em direto).',
      () => loadSpeedTrace(true)
    );
  }
}

async function loadTrackDominance(forceRefresh = false) {
  const canvas = document.getElementById('dominance-canvas');
  const summaryEl = document.getElementById('dominance-summary');
  const legendEl = document.getElementById('dominance-legend');
  if (!canvas) return;

  if (summaryEl) {
    summaryEl.innerHTML = `<span class="section-subtitle">A carregar traçado GPS e dominância por setor...</span>`;
  }

  await loadSpeedTrace(forceRefresh);
  const payload = state.lastSpeedPayload;
  if (!payload) {
    if (summaryEl) {
      summaryEl.innerHTML = `<span class="section-subtitle">Sem dados de telemetria disponíveis para gerar o mapa de dominância.</span>`;
    }
    return;
  }

  const { traceKey, driver1, driver2, win1, win2, carData1, carData2 } = payload;
  if (!forceRefresh && state.dominanceKey === traceKey && state.lastLocationPoints?.length) {
    drawDominance(canvas, summaryEl, legendEl, state.lastLocationPoints, payload);
    return;
  }

  try {
    const refWin = win1 || win2;
    const refDriver = win1 ? driver1 : driver2;
    const locationPoints = refWin
      ? await getDriverLocation(
          state.selectedSessionKey,
          refDriver.driver_number,
          refWin.startIso,
          refWin.endIso,
          { forceRefresh }
        )
      : [];

    state.lastLocationPoints = locationPoints;
    state.dominanceKey = traceKey;
    drawDominance(canvas, summaryEl, legendEl, locationPoints, payload);
  } catch {
    if (summaryEl) {
      summaryEl.innerHTML = `<span class="section-subtitle">Dados GPS indisponíveis na OpenF1 para esta sessão.</span>`;
    }
  }
}

function drawDominance(canvas, summaryEl, legendEl, locationPoints, payload) {
  const { driver1, driver2, carData1, carData2 } = payload;
  const color1 = driver1?.team_colour ? `#${driver1.team_colour}` : '#e10600';
  let color2 = driver2?.team_colour ? `#${driver2.team_colour}` : '#38bdf8';
  if (color1.toLowerCase() === color2.toLowerCase()) {
    color2 = color1.toLowerCase() === '#38bdf8' ? '#f5a623' : '#38bdf8';
  }

  renderTrackDominance({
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
  });
}

function switchChartTab(tab) {
  state.activeChartTab = tab;
  const lapsTabBtn = document.getElementById('chart-tab-laps');
  const speedTabBtn = document.getElementById('chart-tab-speed');
  const dominanceTabBtn = document.getElementById('chart-tab-dominance');
  const lapsPanel = document.getElementById('laps-chart-panel');
  const speedPanel = document.getElementById('speed-chart-panel');
  const dominancePanel = document.getElementById('dominance-chart-panel');
  const noteEl = document.getElementById('lap-chart-note');

  const isLaps = tab === 'laps';
  const isSpeed = tab === 'speed';
  const isDominance = tab === 'dominance';

  lapsTabBtn?.classList.toggle('is-active', isLaps);
  lapsTabBtn?.setAttribute('aria-selected', String(isLaps));
  speedTabBtn?.classList.toggle('is-active', isSpeed);
  speedTabBtn?.setAttribute('aria-selected', String(isSpeed));
  dominanceTabBtn?.classList.toggle('is-active', isDominance);
  dominanceTabBtn?.setAttribute('aria-selected', String(isDominance));

  lapsPanel?.classList.toggle('is-hidden', !isLaps);
  speedPanel?.classList.toggle('is-hidden', !isSpeed);
  dominancePanel?.classList.toggle('is-hidden', !isDominance);

  if (noteEl && !isLaps) noteEl.classList.add('is-hidden');
  if (noteEl && isLaps && state.sessionType === 'qualifying') {
    noteEl.classList.remove('is-hidden');
  }

  if (isSpeed) {
    loadSpeedTrace();
  } else if (isDominance) {
    loadTrackDominance();
  }
}

function bindEvents() {
  document.getElementById('session-type-race')?.addEventListener('click', () => {
    if (state.sessionType === 'race') return;
    state.sessionType = 'race';
    loadTelemetrySessions(false);
  });

  document.getElementById('session-type-quali')?.addEventListener('click', () => {
    if (state.sessionType === 'qualifying') return;
    state.sessionType = 'qualifying';
    loadTelemetrySessions(false);
  });

  document.getElementById('chart-tab-laps')?.addEventListener('click', () => switchChartTab('laps'));
  document.getElementById('chart-tab-speed')?.addEventListener('click', () => switchChartTab('speed'));
  document.getElementById('chart-tab-dominance')?.addEventListener('click', () => switchChartTab('dominance'));

  document.getElementById('race-select')?.addEventListener('change', (e) => {
    const key = Number(e.target.value);
    if (key) loadSession(key);
  });

  let compareLocked = false;
  document.getElementById('compare-btn')?.addEventListener('click', async (e) => {
    if (compareLocked) return;
    const btn = e.currentTarget;
    const originalText = btn.textContent;

    compareLocked = true;
    btn.disabled = true;
    btn.textContent = 'A carregar...';

    try {
      await runComparison();
    } finally {
      setTimeout(() => {
        compareLocked = false;
        btn.disabled = false;
        btn.textContent = originalText;
      }, 2000);
    }
  });

  document.getElementById('filter-outliers')?.addEventListener('change', (e) => {
    if (!state.lastComparison || state.sessionType === 'qualifying') return;
    renderTelemetryComparison({
      ...state.lastComparison,
      hideOutliers: Boolean(e.target.checked),
    });
  });

  const copyBtn = document.getElementById('copy-link-btn');
  copyBtn?.addEventListener('click', async () => {
    const shareUrl = window.location.href;
    const originalText = copyBtn.textContent;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const tmp = document.createElement('input');
        tmp.value = shareUrl;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      copyBtn.textContent = 'Link copiado';
      setTimeout(() => {
        copyBtn.textContent = originalText;
      }, 2000);
    } catch {
      copyBtn.textContent = 'Erro ao copiar';
      setTimeout(() => {
        copyBtn.textContent = originalText;
      }, 2000);
    }
  });
}

function init() {
  startLisbonClock();
  initNavbarUX();
  initCommandPalette();
  initAccessibleTabs();
  bindEvents();

  const urlState = readTelemetryUrlParams();
  state.sessionType = urlState.type;
  loadTelemetrySessions(false, urlState);
}

init();