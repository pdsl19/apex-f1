import { getOldestCacheTimestamp } from './api/client.js';
import {
  getTelemetryUrls,
  getRaceSessions,
  getSessionDrivers,
  getSessionWeather,
  getDriverLaps,
  getDriverStints,
} from './api/openf1.js';
import { escapeHtml, formatLisbonClock, formatCacheAge } from './ui/formatters.js';
import { renderSkeleton, renderEmptyState, renderErrorState } from './ui/states.js';
import { renderWeather, renderTelemetryComparison } from './ui/telemetry.js';
import { initNavbarUX } from './motion/animations.js';
import { initCommandPalette } from './ui/command-palette.js';

const state = {
  sessions: [],
  sessionDrivers: [],
  selectedSessionKey: null,
  preferredDrivers: [null, null],
  lastComparison: null,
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

function readTelemetryUrlParams() {
  const params = new URLSearchParams(window.location.search);
  return {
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
  url.searchParams.set('gp', String(sessionKey));
  url.searchParams.set('d1', driver1.name_acronym || String(driver1.driver_number));
  url.searchParams.set('d2', driver2.name_acronym || String(driver2.driver_number));
  window.history.replaceState({}, '', `${url.pathname}${url.search}`);
}

function updateTelemetryCacheAge(sessionKey, num1, num2) {
  const el = document.getElementById('cache-age-indicator');
  if (!el || !sessionKey || !num1 || !num2) return;
  const urls = getTelemetryUrls(sessionKey, num1, num2);
  const oldestTs = getOldestCacheTimestamp(urls);
  el.textContent = oldestTs ? formatCacheAge(oldestTs) : '';
}

function resolveInitialSession(completed, urlState) {
  if (urlState.gp && completed.some((s) => Number(s.session_key) === urlState.gp)) {
    return { key: urlState.gp, notFoundMessage: null };
  }

  if (urlState.date || urlState.country) {
    const byDate = urlState.date
      ? completed.find((s) => (s.date_start || '').slice(0, 10) === urlState.date)
      : null;

    const byCountry =
      !byDate && urlState.country
        ? completed.find((s) =>
            (s.country_name || '').toLowerCase().includes(urlState.country.toLowerCase())
          )
        : null;

    const matched = byDate || byCountry;
    if (matched) {
      return { key: Number(matched.session_key), notFoundMessage: null };
    }

    return {
      key: Number(completed[0].session_key),
      notFoundMessage: 'Telemetria indisponível para a corrida pedida. A mostrar o GP mais recente.',
    };
  }

  return { key: Number(completed[0].session_key), notFoundMessage: null };
}

async function loadTelemetrySessions(forceRefresh = false) {
  const raceSelect = document.getElementById('race-select');
  const statusEl = document.getElementById('telemetry-status');
  const faceoffEl = document.getElementById('faceoff-container');

  if (!raceSelect) return;
  if (statusEl) statusEl.textContent = 'A carregar sessões...';

  try {
    const sessions = await getRaceSessions(2026, {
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
                `<option value="${s.session_key}" data-date="${escapeHtml((s.date_start || '').slice(0, 10))}">${escapeHtml(s.country_name)} : ${escapeHtml(s.circuit_short_name)}</option>`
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
      renderEmptyState(faceoffEl, 'Ainda não existem sessões de corrida disponíveis na OpenF1.');
      return;
    }

    raceSelect.innerHTML = completed
      .map(
        (s) =>
          `<option value="${s.session_key}" data-date="${escapeHtml((s.date_start || '').slice(0, 10))}">${escapeHtml(s.country_name)} : ${escapeHtml(s.circuit_short_name)}</option>`
      )
      .join('');

    const urlState = readTelemetryUrlParams();
    const { key, notFoundMessage } = resolveInitialSession(completed, urlState);

    raceSelect.value = String(key);
    await loadSession(key, urlState, notFoundMessage);
  } catch {
    renderErrorState(faceoffEl, 'Não foi possível carregar as sessões de telemetria.', () =>
      loadTelemetrySessions(true)
    );
    if (statusEl) statusEl.textContent = 'Erro ao carregar sessões';
  }
}

async function loadSession(sessionKey, urlOverride = null, customNotice = null) {
  const d1Select = document.getElementById('driver1-select');
  const d2Select = document.getElementById('driver2-select');
  const statusEl = document.getElementById('telemetry-status');
  const faceoffEl = document.getElementById('faceoff-container');

  state.selectedSessionKey = sessionKey;
  if (statusEl) statusEl.textContent = 'A carregar pilotos e meteorologia...';
  renderSkeleton(faceoffEl, 3, 120);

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

    const hasPref1 = list.some((d) => String(d.driver_number) === String(state.preferredDrivers[0]));
    const hasPref2 = list.some((d) => String(d.driver_number) === String(state.preferredDrivers[1]));

    d1Select.value = urlD1
      ? String(urlD1.driver_number)
      : hasPref1
      ? state.preferredDrivers[0]
      : String(list[0].driver_number);

    d2Select.value = urlD2
      ? String(urlD2.driver_number)
      : hasPref2
      ? state.preferredDrivers[1]
      : String(list[1].driver_number);

    await runComparison(customNotice);
  } catch {
    renderErrorState(faceoffEl, 'Falha ao carregar os dados desta sessão.', () =>
      loadSession(sessionKey)
    );
    if (statusEl) statusEl.textContent = 'Erro na sessão';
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

  if (statusEl) statusEl.textContent = 'A carregar voltas e stints...';
  renderSkeleton(faceoffEl, 3, 120);
  renderSkeleton(stintsEl, 2, 32);

  try {
    const [laps1, laps2, stints1, stints2] = await Promise.all([
      getDriverLaps(state.selectedSessionKey, num1),
      getDriverLaps(state.selectedSessionKey, num2),
      getDriverStints(state.selectedSessionKey, num1),
      getDriverStints(state.selectedSessionKey, num2),
    ]);

    state.lastComparison = { driver1, driver2, laps1, laps2, stints1, stints2 };

    renderTelemetryComparison({
      ...state.lastComparison,
      hideOutliers: Boolean(outlierCheck?.checked),
    });

    syncTelemetryUrl(state.selectedSessionKey, driver1, driver2);
    updateTelemetryCacheAge(state.selectedSessionKey, num1, num2);
    if (statusEl) statusEl.textContent = customNotice || 'Telemetria sincronizada';
  } catch {
    renderErrorState(faceoffEl, 'Erro ao obter voltas dos pilotos na OpenF1.', () =>
      runComparison()
    );
    if (statusEl) statusEl.textContent = 'Erro ao comparar';
  }
}

function bindEvents() {
  document.getElementById('race-select')?.addEventListener('change', (e) => {
    const key = Number(e.target.value);
    if (key) loadSession(key);
  });

  document.getElementById('compare-btn')?.addEventListener('click', () => runComparison());

  document.getElementById('filter-outliers')?.addEventListener('change', (e) => {
    if (!state.lastComparison) return;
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

startLisbonClock();
initNavbarUX();
initCommandPalette();
bindEvents();
loadTelemetrySessions();