import {
    getConstructorStandings,
    getDriverStandings,
    getLastRaceResults,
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
  import { initNavbarUX } from './motion/animations.js';
  import { initCommandPalette } from './ui/command-palette.js';
import { showToast } from './ui/preferences.js';

import {
  isFavoriteDriver,
  isFavoriteTeam,
  toggleFavoriteDriver,
  toggleFavoriteTeam,
} from './ui/favorites.js';
  
  const state = {
    constructors: [],
    drivers: [],
    lastRace: null,
    sortBy: 'standings',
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
  
  function getCurrentLineups(drivers = [], lastRace = null) {
    const driverById = new Map();
    const standingsByTeam = new Map();
  
    drivers.forEach((entry) => {
      const driverId = entry.Driver?.driverId;
      if (driverId) driverById.set(driverId, entry);
  
      const list = entry.Constructors || [];
      const lastTeam = list[list.length - 1] || list[0];
      const teamId = lastTeam?.constructorId;
      if (!teamId) return;
      if (!standingsByTeam.has(teamId)) standingsByTeam.set(teamId, []);
      standingsByTeam.get(teamId).push(entry);
    });
  
    // 1. Prioridade: os 2 pilotos que correram pela equipa no ultimo GP
    const lineups = new Map();
    const latestResults = lastRace?.Results || [];
  
    latestResults.forEach((res) => {
      const teamId = res.Constructor?.constructorId;
      const driverId = res.Driver?.driverId;
      if (!teamId || !driverId) return;
  
      if (!lineups.has(teamId)) lineups.set(teamId, []);
      const arr = lineups.get(teamId);
  
      if (arr.length >= 2 || arr.some((d) => d.Driver?.driverId === driverId)) return;
  
      const standingEntry = driverById.get(driverId) || {
        Driver: res.Driver,
        Constructors: [res.Constructor],
        position: '-',
        points: '0',
      };
      arr.push(standingEntry);
    });
  
    // 2. Fallback: se alguma equipa teve menos de 2 carros no ultimo GP, completa pela classificacao
    standingsByTeam.forEach((teamDrivers, teamId) => {
      if (!lineups.has(teamId)) lineups.set(teamId, []);
      const arr = lineups.get(teamId);
  
      const sorted = [...teamDrivers].sort(
        (a, b) => Number(a.position || 99) - Number(b.position || 99)
      );
  
      for (const candidate of sorted) {
        if (arr.length >= 2) break;
        const cid = candidate.Driver?.driverId;
        if (!arr.some((d) => d.Driver?.driverId === cid)) {
          arr.push(candidate);
        }
      }
    });
  
    // 3. Ordena os 2 titulares pela melhor classificacao no campeonato
    lineups.forEach((arr, teamId) => {
      arr.sort((a, b) => Number(a.position || 99) - Number(b.position || 99));
      lineups.set(teamId, arr.slice(0, 2));
    });
  
    return lineups;
  }
  
  function renderGrid() {
    const container = document.getElementById('grid-teams-container');
    if (!container) return;
  
    if (!state.constructors.length) {
      renderEmptyState(container, 'Sem dados das equipas da época 2026 disponíveis.');
      return;
    }
  
    const driversByTeam = getCurrentLineups(state.drivers, state.lastRace);
    const teams = [...state.constructors];
  
    if (state.sortBy === 'alpha') {
      teams.sort((a, b) =>
        (a.Constructor?.name || '').localeCompare(b.Constructor?.name || '', 'pt-PT')
      );
    } else {
      teams.sort((a, b) => Number(a.position || 99) - Number(b.position || 99));
    }
  
    container.innerHTML = teams
      .map((entry) => {
        const teamId = entry.Constructor?.constructorId || '';
        const teamName = escapeHtml(entry.Constructor?.name || '');
        const color = getTeamColor(teamId);
        const logoSrc = getTeamLogoPath(teamId);
        const pos = formatPosition(entry.position);
        const pts = formatPoints(entry.points);
        const wins = Number(entry.wins) || 0;
        const winsLabel = wins === 1 ? '1 vitória' : `${wins} vitórias`;
        const teamDrivers = driversByTeam.get(teamId) || [];
  
        const logoHtml = logoSrc
          ? `<img src="${logoSrc}" alt="${teamName}" class="grid-team-logo" loading="lazy" data-fallback-text="${escapeHtml(teamName.slice(0, 3).toUpperCase())}" data-fallback-class="asset-fallback" />`
          : `<span class="asset-fallback">${escapeHtml(teamName.slice(0, 3).toUpperCase())}</span>`;
  
        const driversHtml = teamDrivers.length
          ? teamDrivers
              .map((d) => {
                const driverId = d.Driver?.driverId || '';
                const code = (d.Driver?.code || '').toUpperCase();
                const given = escapeHtml(d.Driver?.givenName || '');
                const family = escapeHtml(d.Driver?.familyName || '');
                const num = escapeHtml(d.Driver?.permanentNumber || '');
                const dPts = formatPoints(d.points);
                const dPos = formatPosition(d.position);
                const photoSrc = getDriverPhotoPath(code);
                const fallbackText = code || num || family.slice(0, 2).toUpperCase();
  
                const photoHtml = photoSrc
                  ? `<img src="${photoSrc}" alt="${given} ${family}" class="grid-driver-photo" loading="lazy" data-fallback-text="${escapeHtml(fallbackText)}" data-fallback-class="asset-fallback asset-fallback--lg" />`
                  : `<span class="asset-fallback asset-fallback--lg">${escapeHtml(fallbackText)}</span>`;
  
                  const isFavD = isFavoriteDriver(driverId, code);

                  return `
                    <div class="grid-driver-tile ${isFavD ? 'is-fav-card' : ''}">
                      <button
                        type="button"
                        class="fav-btn fav-btn--tile ${isFavD ? 'is-active' : ''}"
                        data-fav-driver-id="${escapeHtml(driverId)}"
                        data-fav-driver-code="${escapeHtml(code)}"
                        aria-pressed="${isFavD}"
                        aria-label="${isFavD ? 'Remover piloto favorito' : 'Marcar como piloto favorito'}"
                        title="${isFavD ? 'Piloto favorito' : 'Marcar como favorito'}"
                      >★</button>
                      <a href="./driver.html?id=${encodeURIComponent(driverId)}" class="grid-driver-link">
                        <div class="grid-driver-photo-wrap">
                          ${num ? `<span class="grid-driver-num" aria-hidden="true">${num}</span>` : ''}
                          ${photoHtml}
                        </div>
                        <div class="grid-driver-info">
                          <span class="grid-driver-given">${given}</span>
                          <strong class="grid-driver-family">${family}</strong>
                          <span class="grid-driver-meta">P${dPos} · ${dPts} pts</span>
                        </div>
                      </a>
                    </div>
                  `;
                })
                .join('')
            : `<div class="grid-driver-empty">Pilotos ainda não atribuídos na classificação.</div>`;
    
          const isFavT = isFavoriteTeam(teamId);
    
          return `
            <article class="panel grid-team-card ${isFavT ? 'is-fav-card' : ''}" style="--team-color: ${color};">
              <div class="grid-team-head">
                <a href="./team.html?id=${encodeURIComponent(teamId)}" class="grid-team-brand">
                  <span class="grid-team-pos">${pos}</span>
                  <div>
                    <h2 class="grid-team-name">${teamName}</h2>
                    <span class="grid-team-meta">${pts} pts · ${escapeHtml(winsLabel)}</span>
                  </div>
                </a>
                <div class="grid-team-head-right">
                  <button
                    type="button"
                    class="fav-btn ${isFavT ? 'is-active' : ''}"
                    data-fav-team-id="${escapeHtml(teamId)}"
                    aria-pressed="${isFavT}"
                    aria-label="${isFavT ? 'Remover equipa favorita' : 'Marcar como equipa favorita'}"
                    title="${isFavT ? 'Equipa favorita' : 'Marcar como favorita'}"
                  >★</button>
                  <a href="./team.html?id=${encodeURIComponent(teamId)}" class="grid-team-logo-box" aria-label="Ver equipa ${teamName}">
                    ${logoHtml}
                  </a>
                </div>
              </div>
    
              <div class="grid-drivers-row">
                ${driversHtml}
              </div>
            </article>
          `;
      })
      .join('');
  
    bindImageFallbacks(container);
  }
  
  async function loadGridData(forceRefresh = false) {
    const container = document.getElementById('grid-teams-container');
    renderSkeleton(container, 6, 210);
  
    const [constructorsRes, driversRes, lastRaceRes] = await Promise.allSettled([
      getConstructorStandings({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(state.constructors, fresh)) {
            state.constructors = fresh;
            renderGrid();
          }
        },
      }),
      getDriverStandings({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(state.drivers, fresh)) {
            state.drivers = fresh;
            renderGrid();
          }
        },
      }),
      getLastRaceResults({
        forceRefresh,
        onRevalidate: (fresh) => {
          if (hasDataChanged(state.lastRace, fresh)) {
            state.lastRace = fresh;
            renderGrid();
          }
        },
      }),
    ]);
  
    if (constructorsRes.status === 'rejected') {
      renderErrorState(container, 'Não foi possível carregar a grelha de 2026.', () =>
        loadGridData(true)
      );
      return;
    }
  
    state.constructors = constructorsRes.value || [];
    state.drivers = driversRes.status === 'fulfilled' ? driversRes.value || [] : [];
    state.lastRace = lastRaceRes.status === 'fulfilled' ? lastRaceRes.value : null;
    renderGrid();
  }
  
  function bindEvents() {
    const btnStandings = document.getElementById('grid-sort-standings');
    const btnAlpha = document.getElementById('grid-sort-alpha');
  
    const setSort = (mode) => {
      state.sortBy = mode;
      const isStandings = mode === 'standings';
      btnStandings?.classList.toggle('is-active', isStandings);
      btnStandings?.setAttribute('aria-pressed', String(isStandings));
      btnAlpha?.classList.toggle('is-active', !isStandings);
      btnAlpha?.setAttribute('aria-pressed', String(!isStandings));
      renderGrid();
    };
  
    btnStandings?.addEventListener('click', () => setSort('standings'));
    btnAlpha?.addEventListener('click', () => setSort('alpha'));
  
    document.getElementById('grid-teams-container')?.addEventListener('click', (e) => {
      const teamBtn = e.target.closest('button[data-fav-team-id]');
      if (teamBtn) {
        e.preventDefault();
        const fav = toggleFavoriteTeam(teamBtn.dataset.favTeamId);
        renderGrid();
        showToast(fav.teamId ? 'Equipa favorita guardada' : 'Equipa favorita removida');
        return;
      }
  
      const driverBtn = e.target.closest('button[data-fav-driver-id]');
      if (driverBtn) {
        e.preventDefault();
        const fav = toggleFavoriteDriver(driverBtn.dataset.favDriverId, driverBtn.dataset.favDriverCode);
        renderGrid();
        showToast(fav.driverId ? 'Piloto favorito guardado' : 'Piloto favorito removido');
      }
    });
  }
  
  startLisbonClock();
  initNavbarUX();
  initCommandPalette();
  bindEvents();
  loadGridData();