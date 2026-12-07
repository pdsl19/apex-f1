import {
  getDriverStandings,
  getConstructorStandings,
  getSeasonSchedule,
  getSeasonAllResults,
  getSeasonAllSprintResults,
} from './api/jolpica.js';
import { formatLisbonClock } from './ui/formatters.js';
import { renderSkeleton, renderEmptyState, renderErrorState } from './ui/states.js';
import { renderDriverStandings, renderConstructorStandings } from './ui/standings.js';
import { renderChampionshipEvolution } from './ui/championship-chart.js';
import { initChampionshipSimulator } from './ui/championship-simulator.js';
import { initNavbarUX } from './motion/animations.js';
import { initCommandPalette } from './ui/command-palette.js';
import { initAccessibleTabs } from './ui/a11y.js';
import { DEFAULT_SEASON } from './config.js';

const state = {
  season: DEFAULT_SEASON,
  driverStandings: [],
  constructorStandings: [],
  activeTab: 'drivers',
  evolutionLoaded: false,
  evolutionLoading: false,
  evolutionMode: 'drivers',
  allRacesResults: [],
  allSprintResults: [],
  schedule: [],
  simulatorLoaded: false,
};

function hasDataChanged(prev, next) {
  try {
    return JSON.stringify(prev) !== JSON.stringify(next);
  } catch {
    return true;
  }
}

function startLisbonClock() {
  const clockEl = document.getElementById('lisbon-clock');
  const tzEl = document.getElementById('lisbon-tz');
  if (!clockEl) return;

  const update = () => {
    const { time, tz } = formatLisbonClock();
    clockEl.textContent = time;
    if (tzEl && tz) tzEl.textContent = tz;
  };

  update();
  setInterval(update, 1000);
}

function drawEvolutionChart() {
  const canvas = document.getElementById('evolution-chart');
  if (!canvas || !state.allRacesResults.length) return;

  renderChampionshipEvolution({
    canvas,
    races: state.allRacesResults,
    sprintRaces: state.allSprintResults,
    mode: state.evolutionMode,
    driverStandings: state.driverStandings,
    constructorStandings: state.constructorStandings,
  });
}

async function loadEvolutionData(forceRefresh = false) {
  const stateEl = document.getElementById('evolution-state');
  const canvasWrap = document.getElementById('evolution-canvas-wrap');
  const statusEl = document.getElementById('evolution-status');

  if (!forceRefresh && state.evolutionLoaded && state.allRacesResults.length) {
    drawEvolutionChart();
    return;
  }

  if (state.evolutionLoading) return;
  state.evolutionLoading = true;

  canvasWrap?.classList.add('is-hidden');
  if (statusEl) statusEl.textContent = 'A carregar histórico de rondas...';
  if (stateEl) renderSkeleton(stateEl, 2, 120);

  try {
    const [racesRes, sprintsRes] = await Promise.allSettled([
      getSeasonAllResults({ season: state.season, forceRefresh }),
      getSeasonAllSprintResults({ season: state.season, forceRefresh }),
    ]);

    const races = racesRes.status === 'fulfilled' ? racesRes.value : [];
    const sprints = sprintsRes.status === 'fulfilled' ? sprintsRes.value : [];

    if (!races.length) {
      if (statusEl) statusEl.textContent = '';
      renderEmptyState(stateEl, 'Sem resultados suficientes para gerar a evolução do campeonato.');
      return;
    }

    state.allRacesResults = races;
    state.allSprintResults = sprints;
    state.evolutionLoaded = true;

    if (stateEl) stateEl.innerHTML = '';
    if (statusEl) statusEl.textContent = `${races.length} rondas processadas`;
    canvasWrap?.classList.remove('is-hidden');
    drawEvolutionChart();
  } catch {
    if (statusEl) statusEl.textContent = '';
    renderErrorState(stateEl, 'Não foi possível carregar os dados de evolução.', () =>
      loadEvolutionData(true)
    );
  } finally {
    state.evolutionLoading = false;
  }
}

async function loadSimulatorData() {
  const simView = document.getElementById('simulator-view');
  if (!simView) return;

  if (state.simulatorLoaded && state.schedule.length) {
    return;
  }

  renderSkeleton(simView, 3, 90);

  try {
    const res = await getSeasonSchedule();
    const schedule = Array.isArray(res) ? res : res?.data || [];
    state.schedule = schedule;
    state.simulatorLoaded = true;

    initChampionshipSimulator({
      container: simView,
      drivers: state.driverStandings,
      schedule: state.schedule,
    });
  } catch {
    renderErrorState(simView, 'Não foi possível carregar o calendário para o simulador.', () => {
      state.simulatorLoaded = false;
      loadSimulatorData();
    });
  }
}

function switchTab(tab) {
  state.activeTab = tab;
  const tabDrivers = document.getElementById('tab-drivers');
  const tabConstructors = document.getElementById('tab-constructors');
  const tabEvolution = document.getElementById('tab-evolution');
  const tabSimulator = document.getElementById('tab-simulator');
  const tableView = document.getElementById('standings-table-view');
  const evoView = document.getElementById('evolution-view');
  const simView = document.getElementById('simulator-view');
  const titleEl = document.getElementById('standings-title');

  [
    [tabDrivers, 'drivers'],
    [tabConstructors, 'constructors'],
    [tabEvolution, 'evolution'],
    [tabSimulator, 'simulator'],
  ].forEach(([btn, key]) => {
    if (!btn) return;
    const active = key === tab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  tableView?.classList.toggle('is-hidden', tab === 'evolution' || tab === 'simulator');
  evoView?.classList.toggle('is-hidden', tab !== 'evolution');
  simView?.classList.toggle('is-hidden', tab !== 'simulator');

  if (tab === 'evolution') {
    if (titleEl) titleEl.textContent = 'Evolução do Campeonato';
    loadEvolutionData();
  } else if (tab === 'simulator') {
    if (titleEl) titleEl.textContent = 'Simulador do Mundial';
    loadSimulatorData();
  } else if (tab === 'drivers') {
    if (titleEl) titleEl.textContent = 'Classificação de Pilotos';
    renderDriverStandings(state.driverStandings);
  } else {
    if (titleEl) titleEl.textContent = 'Classificação de Construtores';
    renderConstructorStandings(state.constructorStandings);
  }
}

async function loadStandings(forceRefresh = false) {
  const standingsBody = document.getElementById('standings-body');
  if (standingsBody) {
    standingsBody.innerHTML = `<tr><td colspan="5" style="padding: 16px;"><div class="skeleton-box" style="height: 260px;"></div></td></tr>`;
  }

  const [driversRes, constructorsRes] = await Promise.allSettled([
    getDriverStandings({
      season: state.season,
      forceRefresh,
      onRevalidate: (fresh) => {
        if (hasDataChanged(state.driverStandings, fresh)) {
          state.driverStandings = fresh;
          if (state.activeTab === 'drivers') renderDriverStandings(fresh);
        }
      },
    }),
    getConstructorStandings({
      season: state.season,
      forceRefresh,
      onRevalidate: (fresh) => {
        if (hasDataChanged(state.constructorStandings, fresh)) {
          state.constructorStandings = fresh;
          if (state.activeTab === 'constructors') renderConstructorStandings(fresh);
        }
      },
    }),
  ]);

  state.driverStandings = driversRes.status === 'fulfilled' ? driversRes.value : [];
  state.constructorStandings = constructorsRes.status === 'fulfilled' ? constructorsRes.value : [];

  const failed =
    (state.activeTab === 'drivers' && driversRes.status === 'rejected') ||
    (state.activeTab === 'constructors' && constructorsRes.status === 'rejected');

  if (failed && standingsBody) {
    standingsBody.innerHTML = `<tr><td colspan="5" id="standings-error-cell"></td></tr>`;
    renderErrorState(
      document.getElementById('standings-error-cell'),
      'Não foi possível carregar a classificação do campeonato.',
      () => loadStandings(true)
    );
    return;
  }

  switchTab(state.activeTab);
}

function bindEvents() {
  document.getElementById('tab-drivers')?.addEventListener('click', () => switchTab('drivers'));
  document.getElementById('tab-constructors')?.addEventListener('click', () => switchTab('constructors'));
  document.getElementById('tab-evolution')?.addEventListener('click', () => switchTab('evolution'));
  document.getElementById('tab-simulator')?.addEventListener('click', () => switchTab('simulator'));

  document.getElementById('season-select')?.addEventListener('change', (e) => {
    state.season = e.target.value || DEFAULT_SEASON;
    state.evolutionLoaded = false;
    state.allRacesResults = [];
    state.allSprintResults = [];

    const simTabBtn = document.getElementById('tab-simulator');
    const isCurrent = state.season === DEFAULT_SEASON;
    simTabBtn?.classList.toggle('is-hidden', !isCurrent);

    if (!isCurrent && state.activeTab === 'simulator') {
      state.activeTab = 'drivers';
    }

    loadStandings(false);
  });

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
}

function init() {
  startLisbonClock();
  initNavbarUX();
  initCommandPalette();
  initAccessibleTabs();
  bindEvents();
  loadStandings();
}

document.addEventListener('DOMContentLoaded', init);