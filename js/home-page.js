import {
    getDriverStandings,
    getConstructorStandings,
    getLastRaceResults,
    getNextRace,
  } from './api/jolpica.js';
  import { getTeamColor } from './data/teams.js';
  import {
    escapeHtml,
    formatLisbonClock,
    formatPosition,
    formatPoints,
  } from './ui/formatters.js';
  import {
    getDriverPhotoPath,
    getTeamLogoPath,
    bindImageFallbacks,
  } from './ui/assets.js';
  import { renderSkeleton, renderEmptyState, renderErrorState } from './ui/states.js';
  import { renderLastRace, renderNextRace } from './ui/hero.js';
  import {
    initSmoothScroll,
    stopSmoothScroll,
    startSmoothScroll,
    playF1LightsIntro,
    initScrollReveal,
    initNavbarUX,
  } from './motion/animations.js';
  import { initCommandPalette } from './ui/command-palette.js';
  
  const homeState = {
    lastRace: null,
    nextRace: null,
    drivers: [],
    constructors: [],
  };
  
  function hasDataChanged(prev, next) {
    try {
      return JSON.stringify(prev) !== JSON.stringify(next);
    } catch {
      return true;
    }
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
  
  function renderTopDriversSummary(standings = []) {
    const container = document.getElementById('home-drivers-summary');
    if (!container) return;
  
    if (!standings.length) {
      renderEmptyState(container, 'Classificação de pilotos indisponível.');
      return;
    }
  
    container.innerHTML = standings
      .slice(0, 5)
      .map((entry) => {
        const teamList = entry.Constructors || [];
        const team = teamList[teamList.length - 1] || teamList[0];
        const color = getTeamColor(team?.constructorId);
        const driverId = entry.Driver?.driverId || '';
        const code = (entry.Driver?.code || '').toUpperCase();
        const name = escapeHtml(
          `${entry.Driver?.givenName || ''} ${entry.Driver?.familyName || ''}`.trim()
        );
        const teamName = escapeHtml(team?.name || '-');
        const photoSrc = getDriverPhotoPath(code);
        const fallback = code || escapeHtml(entry.Driver?.permanentNumber || '');
  
        const avatarHtml = photoSrc
          ? `<img src="${photoSrc}" alt="${name}" width="36" height="36" loading="lazy" data-fallback-text="${escapeHtml(fallback)}" />`
          : `<span class="asset-fallback">${escapeHtml(fallback)}</span>`;
  
        const nameHtml = driverId
          ? `<a href="./driver.html?id=${encodeURIComponent(driverId)}" class="table-entity-link"><strong>${name}</strong></a>`
          : `<strong>${name}</strong>`;
  
        return `
          <div class="summary-row" style="--team-color: ${color};">
            <div class="summary-row-left">
              <span class="summary-pos">${formatPosition(entry.position)}</span>
              <span class="summary-avatar" aria-hidden="true">${avatarHtml}</span>
              <div class="summary-text">
                ${nameHtml}
                <span class="summary-sub">${teamName}</span>
              </div>
            </div>
            <span class="summary-pts">${formatPoints(entry.points)} pts</span>
          </div>
        `;
      })
      .join('');
  
    bindImageFallbacks(container);
  }
  
  function renderTopConstructorsSummary(standings = []) {
    const container = document.getElementById('home-constructors-summary');
    if (!container) return;
  
    if (!standings.length) {
      renderEmptyState(container, 'Classificação de construtores indisponível.');
      return;
    }
  
    container.innerHTML = standings
      .slice(0, 5)
      .map((entry) => {
        const id = entry.Constructor?.constructorId || '';
        const color = getTeamColor(id);
        const name = escapeHtml(entry.Constructor?.name || '');
        const wins = Number(entry.wins) || 0;
        const winsLabel = wins === 1 ? '1 vitória' : `${wins} vitórias`;
        const logoSrc = getTeamLogoPath(id);
        const fallback = (entry.Constructor?.name || '').slice(0, 3).toUpperCase();
  
        const logoHtml = logoSrc
          ? `<img src="${logoSrc}" alt="${name}" width="22" height="22" loading="lazy" data-fallback-text="${escapeHtml(fallback)}" />`
          : `<span class="asset-fallback">${escapeHtml(fallback)}</span>`;
  
        return `
          <div class="summary-row" style="--team-color: ${color};">
            <div class="summary-row-left">
              <span class="summary-pos">${formatPosition(entry.position)}</span>
              <span class="summary-logo-box" aria-hidden="true">${logoHtml}</span>
              <div class="summary-text">
                <a href="./team.html?id=${encodeURIComponent(id)}" class="table-entity-link"><strong>${name}</strong></a>
                <span class="summary-sub">${escapeHtml(winsLabel)}</span>
              </div>
            </div>
            <span class="summary-pts">${formatPoints(entry.points)} pts</span>
          </div>
        `;
      })
      .join('');
  
    bindImageFallbacks(container);
  }
  
  async function loadHomeData(forceRefresh = false) {
    const podiumEl = document.getElementById('last-race-container');
    const driversEl = document.getElementById('home-drivers-summary');
    const constructorsEl = document.getElementById('home-constructors-summary');
  
    renderSkeleton(podiumEl, 3, 140);
    renderSkeleton(driversEl, 5, 44);
    renderSkeleton(constructorsEl, 5, 44);
  
    const [lastRaceRes, nextRaceRes, driversRes, constructorsRes] = await Promise.allSettled([
      getLastRaceResults({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(homeState.lastRace, fresh)) {
            homeState.lastRace = fresh;
            renderLastRace(fresh);
          }
        },
      }),
      getNextRace({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(homeState.nextRace, fresh)) {
            homeState.nextRace = fresh;
            renderNextRace(fresh);
          }
        },
      }),
      getDriverStandings({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(homeState.drivers, fresh)) {
            homeState.drivers = fresh;
            renderTopDriversSummary(fresh);
          }
        },
      }),
      getConstructorStandings({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(homeState.constructors, fresh)) {
            homeState.constructors = fresh;
            renderTopConstructorsSummary(fresh);
          }
        },
      }),
    ]);
  
    if (lastRaceRes.status === 'fulfilled') {
      homeState.lastRace = lastRaceRes.value;
      renderLastRace(lastRaceRes.value);
    } else {
      renderErrorState(podiumEl, 'Não foi possível carregar o resultado do último GP.', () =>
        loadHomeData(true)
      );
    }
  
    if (driversRes.status === 'fulfilled') {
      homeState.drivers = driversRes.value;
      renderTopDriversSummary(driversRes.value);
    } else {
      renderErrorState(driversEl, 'Erro ao carregar pilotos.', () => loadHomeData(true));
    }

    if (constructorsRes.status === 'fulfilled') {
      homeState.constructors = constructorsRes.value;
      renderTopConstructorsSummary(constructorsRes.value);
    } else {
      renderErrorState(constructorsEl, 'Erro ao carregar equipas.', () => loadHomeData(true));
    }

    if (nextRaceRes.status === 'fulfilled') {
      homeState.nextRace = nextRaceRes.value;
      renderNextRace(nextRaceRes.value, homeState);
    } else {
      homeState.nextRace = null;
      renderNextRace(null, homeState);
    }
  }
  
  function init() {
    startLisbonClock();
    initSmoothScroll();
    initNavbarUX();
    initCommandPalette({
      onOpen: () => stopSmoothScroll(),
      onClose: () => startSmoothScroll(),
    });
  
    loadHomeData();
  
    playF1LightsIntro(() => {
      initScrollReveal();
    });
  }
  
  init();