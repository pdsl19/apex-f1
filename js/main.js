import { getOldestCacheTimestamp } from './api/client.js';
import {
  getDriverStandings,
  getConstructorStandings,
  getLastRaceResults,
  getSeasonSchedule,
  getNextRace,
  getSeasonAllResults,
  getSeasonAllSprintResults,
} from './api/jolpica.js';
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
import { renderLastRace, renderNextRace } from './ui/hero.js';
import { renderWeather, renderTelemetryComparison } from './ui/telemetry.js';
import { renderRaceCalendar } from './ui/calendar.js';
import { renderDriverStandings, renderConstructorStandings } from './ui/standings.js';
import { renderChampionshipEvolution } from './ui/championship-chart.js';
import {
  initSmoothScroll,
  stopSmoothScroll,
  startSmoothScroll,
  scrollToSection,
  playF1LightsIntro,
  initScrollReveal,
  initNavbarUX,
} from './motion/animations.js';
import { initCommandPalette } from './ui/command-palette.js';

const state = {
  lastRace: null,
  nextRace: null,
  schedule: [],
  driverStandings: [],
  constructorStandings: [],
  activeStandingsTab: 'drivers',
  evolutionLoaded: false,
  evolutionLoading: false,
  evolutionMode: 'drivers',
  allRacesResults: [],
  allSprintResults: [],
  sessions: [],
  sessionDrivers: [],
  selectedSessionKey: null,
  preferredDrivers: [null, null],
  lastComparison: null,
};

function hasDataChanged(prev, next) {
  try {
    return JSON.stringify(prev) !== JSON.stringify(next);
  } catch {
    return true;
  }
}

function readTelemetryUrlParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    gp: params.get('gp') ? Number(params.get('gp')) : null,
    d1: (params.get('d1') || '').toUpperCase() || null,
    d2: (params.get('d2') || '').toUpperCase() || null,
  };
}

function syncTelemetryUrl(sessionKey, driver1, driver2) {
  if (!sessionKey || !driver1 || !driver2) return;
  const url = new URL(window.location.href);
  url.searchParams.set('gp', String(sessionKey));
  url.searchParams.set('d1', driver1.name_acronym || String(driver1.driver_number));
  url.searchParams.set('d2', driver2.name_acronym || String(driver2.driver_number));
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

function updateTelemetryCacheAge(sessionKey, num1, num2) {
  const el = document.getElementById('cache-age-indicator');
  if (!el || !sessionKey || !num1 || !num2) return;
  const urls = getTelemetryUrls(sessionKey, num1, num2);
  const oldestTs = getOldestCacheTimestamp(urls);
  el.textContent = oldestTs ? formatCacheAge(oldestTs) : '';
}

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

async function loadJolpicaSections(forceRefresh = false) {
  const podiumEl = document.getElementById('last-race-container');
  const calendarEl = document.getElementById('race-calendar-container');
  const standingsBody = document.getElementById('standings-body');

  renderSkeleton(podiumEl, 3, 140);
  renderSkeleton(calendarEl, 6, 56);
  if (standingsBody) {
    standingsBody.innerHTML = `<tr><td colspan="5" style="padding: 16px;"><div class="skeleton-box" style="height: 220px;"></div></td></tr>`;
  }

  const [driversRes, constructorsRes, lastRaceRes, nextRaceRes, scheduleRes] =
    await Promise.allSettled([
      getDriverStandings({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(state.driverStandings, fresh)) {
            state.driverStandings = fresh;
            if (state.activeStandingsTab === 'drivers') renderDriverStandings(fresh);
          }
        },
      }),
      getConstructorStandings({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(state.constructorStandings, fresh)) {
            state.constructorStandings = fresh;
            if (state.activeStandingsTab === 'constructors') renderConstructorStandings(fresh);
          }
        },
      }),
      getLastRaceResults({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(state.lastRace, fresh)) {
            state.lastRace = fresh;
            renderLastRace(fresh);
          }
        },
      }),
      getNextRace({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(state.nextRace, fresh)) {
            state.nextRace = fresh;
            renderNextRace(fresh);
          }
        },
      }),
      getSeasonSchedule({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(state.schedule, fresh)) {
            state.schedule = fresh;
            renderRaceCalendar(fresh, handleSelectCalendarRace);
          }
        },
      }),
    ]);

  if (lastRaceRes.status === 'fulfilled') {
    state.lastRace = lastRaceRes.value;
    renderLastRace(lastRaceRes.value);
  } else {
    renderErrorState(podiumEl, 'Não foi possível carregar o resultado do último GP.', () =>
      loadJolpicaSections(true)
    );
  }

  if (nextRaceRes.status === 'fulfilled') {
    state.nextRace = nextRaceRes.value;
    renderNextRace(nextRaceRes.value);
  } else {
    renderNextRace(null);
  }

  if (scheduleRes.status === 'fulfilled') {
    state.schedule = scheduleRes.value;
    renderRaceCalendar(scheduleRes.value, handleSelectCalendarRace);
  } else {
    renderErrorState(calendarEl, 'Não foi possível carregar o calendário de 2026.', () =>
      loadJolpicaSections(true)
    );
  }

  state.driverStandings = driversRes.status === 'fulfilled' ? driversRes.value : [];
  state.constructorStandings = constructorsRes.status === 'fulfilled' ? constructorsRes.value : [];

  const standingsFailed =
    (state.activeStandingsTab === 'drivers' && driversRes.status === 'rejected') ||
    (state.activeStandingsTab === 'constructors' && constructorsRes.status === 'rejected');

  if (standingsFailed && standingsBody) {
    standingsBody.innerHTML = `<tr><td colspan="5" id="standings-error-cell"></td></tr>`;
    renderErrorState(
      document.getElementById('standings-error-cell'),
      'Não foi possível carregar a classificação do campeonato.',
      () => loadJolpicaSections(true)
    );
  } else if (state.activeStandingsTab === 'drivers') {
    renderDriverStandings(state.driverStandings);
  } else if (state.activeStandingsTab === 'constructors') {
    renderConstructorStandings(state.constructorStandings);
  }
}

async function loadEvolutionData(forceRefresh = false) {
  if (state.evolutionLoading) return;
  if (state.evolutionLoaded && !forceRefresh) {
    drawEvolutionChart();
    return;
  }

  const statusEl = document.getElementById('evolution-status');
  const stateEl = document.getElementById('evolution-state');
  const canvasWrap = document.getElementById('evolution-canvas-wrap');

  state.evolutionLoading = true;
  canvasWrap?.classList.add('is-hidden');
  renderSkeleton(stateEl, 3, 72);

  try {
    const races = await getSeasonAllResults({
      forceRefresh,
      onProgress: (cur, tot) => {
        if (statusEl) statusEl.textContent = `A carregar corridas (${cur} de ${tot})...`;
      },
    });

    const sprints = await getSeasonAllSprintResults({
      forceRefresh,
      onProgress: (cur, tot) => {
        if (statusEl) statusEl.textContent = `A carregar sprints (${cur} de ${tot})...`;
      },
    }).catch(() => []);

    state.allRacesResults = races;
    state.allSprintResults = sprints;
    state.evolutionLoaded = true;

    if (!races.length) {
      if (statusEl) statusEl.textContent = 'Sem rondas concluídas';
      renderEmptyState(stateEl, 'Ainda não existem corridas suficientes para traçar a evolução.');
      return;
    }

    if (stateEl) stateEl.innerHTML = '';
    canvasWrap?.classList.remove('is-hidden');
    if (statusEl) statusEl.textContent = `${races.length} rondas acumuladas`;
    drawEvolutionChart();
  } catch {
    if (statusEl) statusEl.textContent = 'Erro ao carregar evolução';
    renderErrorState(stateEl, 'Não foi possível carregar o histórico de pontos por ronda.', () =>
      loadEvolutionData(true)
    );
  } finally {
    state.evolutionLoading = false;
  }
}

function drawEvolutionChart() {
  const canvas = document.getElementById('evolution-chart');
  renderChampionshipEvolution({
    canvas,
    races: state.allRacesResults,
    sprintRaces: state.allSprintResults,
    mode: state.evolutionMode,
    driverStandings: state.driverStandings,
    constructorStandings: state.constructorStandings,
  });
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
        const freshCompleted = fresh.filter((s) => new Date(s.date_start).getTime() <= now).reverse();
        if (freshCompleted.length > state.sessions.length) {
          // Atualiza apenas a lista de opções mantendo a seleção atual do utilizador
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
    const completed = sessions
      .filter((s) => new Date(s.date_start).getTime() <= now)
      .reverse();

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
    const matchedSession =
      urlState.gp && completed.some((s) => Number(s.session_key) === urlState.gp)
        ? urlState.gp
        : Number(completed[0].session_key);

    raceSelect.value = String(matchedSession);
    await loadSession(matchedSession, urlState);
  } catch {
    renderErrorState(faceoffEl, 'Não foi possível carregar as sessões de telemetria.', () =>
      loadTelemetrySessions(true)
    );
    if (statusEl) statusEl.textContent = 'Erro ao carregar sessões';
  }
}

async function loadSession(sessionKey, urlOverride = null) {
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

    await runComparison();
  } catch {
    renderErrorState(faceoffEl, 'Falha ao carregar os dados desta sessão.', () =>
      loadSession(sessionKey)
    );
    if (statusEl) statusEl.textContent = 'Erro na sessão';
  }
}

async function runComparison() {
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
    if (statusEl) statusEl.textContent = 'Telemetria sincronizada';
  } catch {
    renderErrorState(faceoffEl, 'Erro ao obter voltas dos pilotos na OpenF1.', () =>
      runComparison()
    );
    if (statusEl) statusEl.textContent = 'Erro ao comparar';
  }
}

async function handleSelectCalendarRace({ country, date }) {
  const raceSelect = document.getElementById('race-select');
  const statusEl = document.getElementById('telemetry-status');
  if (!raceSelect) return;

  const options = Array.from(raceSelect.options);
  const byDate = date ? options.find((opt) => opt.dataset.date === date) : null;
  const byCountry =
    !byDate && country
      ? options.find((opt) => opt.textContent.toLowerCase().includes(country.toLowerCase()))
      : null;
  const targetOption = byDate || byCountry;

  scrollToSection('#telemetry');

  if (targetOption) {
    raceSelect.value = targetOption.value;
    await loadSession(Number(targetOption.value));
  } else if (statusEl) {
    statusEl.textContent = 'Telemetria ainda indisponível na OpenF1 para esta corrida.';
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

  const tabDrivers = document.getElementById('tab-drivers');
  const tabConstructors = document.getElementById('tab-constructors');
  const tabEvolution = document.getElementById('tab-evolution');
  const tableView = document.getElementById('standings-table-view');
  const evoView = document.getElementById('evolution-view');
  const titleEl = document.getElementById('standings-title');

  const switchStandingsTab = (tab) => {
    state.activeStandingsTab = tab;
    [
      [tabDrivers, 'drivers'],
      [tabConstructors, 'constructors'],
      [tabEvolution, 'evolution'],
    ].forEach(([btn, key]) => {
      if (!btn) return;
      const active = key === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (tab === 'evolution') {
      tableView?.classList.add('is-hidden');
      evoView?.classList.remove('is-hidden');
      if (titleEl) titleEl.textContent = 'Evolução do Campeonato';
      loadEvolutionData();
    } else {
      evoView?.classList.add('is-hidden');
      tableView?.classList.remove('is-hidden');
      if (tab === 'drivers') {
        renderDriverStandings(state.driverStandings);
      } else {
        renderConstructorStandings(state.constructorStandings);
      }
    }
  };

  tabDrivers?.addEventListener('click', () => switchStandingsTab('drivers'));
  tabConstructors?.addEventListener('click', () => switchStandingsTab('constructors'));
  tabEvolution?.addEventListener('click', () => switchStandingsTab('evolution'));

  const evoDriversBtn = document.getElementById('evo-mode-drivers');
  const evoConstructorsBtn = document.getElementById('evo-mode-constructors');

  evoDriversBtn?.addEventListener('click', () => {
    state.evolutionMode = 'drivers';
    evoDriversBtn.classList.add('is-active');
    evoConstructorsBtn?.classList.remove('is-active');
    drawEvolutionChart();
  });

  evoConstructorsBtn?.addEventListener('click', () => {
    state.evolutionMode = 'constructors';
    evoConstructorsBtn.classList.add('is-active');
    evoDriversBtn?.classList.remove('is-active');
    drawEvolutionChart();
  });

  const copyBtn = document.getElementById('copy-link-btn');
  copyBtn?.addEventListener('click', async () => {
    const shareUrlObj = new URL(window.location.href);
    shareUrlObj.hash = 'telemetry';
    const shareUrl = shareUrlObj.toString();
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
  initSmoothScroll();
  initNavbarUX();
  initCommandPalette({
    onNavigateSection: (target) => scrollToSection(target),
    onOpen: () => stopSmoothScroll(),
    onClose: () => startSmoothScroll(),
  });
  bindEvents();

  loadJolpicaSections();
  loadTelemetrySessions();

  playF1LightsIntro(() => {
    initScrollReveal();
  });
}

init();