import {
    getRaceResultsByRound,
    getQualifyingByRound,
    getSprintByRound,
  } from './api/jolpica.js';
  import { getTeamColor } from './data/teams.js';
  import {
    escapeHtml,
    formatLisbonClock,
    formatLisbonDate,
    formatPosition,
    formatPoints,
  } from './ui/formatters.js';
  import {
    getDriverPhotoPath,
    getTeamLogoPath,
    bindImageFallbacks,
  } from './ui/assets.js';
  import { renderFlagSvg } from './ui/flags.js';
  import { renderSkeleton, renderEmptyState, renderErrorState } from './ui/states.js';
  import { initNavbarUX } from './motion/animations.js';
  import { initCommandPalette } from './ui/command-palette.js';
  import { initAccessibleTabs } from './ui/a11y.js';
  
  const state = {
    round: null,
    activeTab: 'race',
    raceData: null,
    qualiData: null,
    sprintData: null,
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
  
  function getPosClass(pos) {
    const n = Number(pos);
    if (n === 1) return 'pos-rank pos-rank--1';
    if (n === 2) return 'pos-rank pos-rank--2';
    if (n === 3) return 'pos-rank pos-rank--3';
    return 'pos-rank';
  }
  
  function renderHeader(baseRace) {
    const kickerEl = document.getElementById('race-page-kicker');
    const titleEl = document.getElementById('race-page-title');
    const metaEl = document.getElementById('race-page-meta');
    const actionsEl = document.getElementById('race-page-actions');
  
    if (!baseRace) return;
  
    document.title = `${baseRace.raceName} : APEX F1`;
    if (kickerEl) kickerEl.textContent = `ÉPOCA ${baseRace.season || '2026'} : RONDA ${baseRace.round}`;
    if (titleEl) titleEl.textContent = baseRace.raceName;
  
    const country = baseRace.Circuit?.Location?.country || '';
    const locality = baseRace.Circuit?.Location?.locality || '';
    const flag = renderFlagSvg(country, 'flag-svg flag-svg--inline');
  
    if (metaEl) {
      metaEl.innerHTML = `${flag}<span>${escapeHtml(baseRace.Circuit?.circuitName || '')} (${escapeHtml(locality)}, ${escapeHtml(country)}) • ${escapeHtml(formatLisbonDate(baseRace.date))}</span>`;
    }
  
    if (actionsEl) {
      const circuitId = baseRace.Circuit?.circuitId || '';
      const circuitBtn = circuitId
        ? `<a href="./circuit.html?id=${encodeURIComponent(circuitId)}" class="btn btn-secondary btn-sm">Ver Circuito</a>`
        : '';
      const telemetryBtn = baseRace.date
        ? `<a href="./telemetry.html?country=${encodeURIComponent(country)}&date=${encodeURIComponent(baseRace.date)}" class="btn btn-primary btn-sm">Abrir Telemetria</a>`
        : '';
      actionsEl.innerHTML = `${circuitBtn}${telemetryBtn}`;
    }
  }
  
  function renderPodium(results = []) {
    const container = document.getElementById('race-podium-container');
    if (!container) return;
  
    if (!results.length) {
      container.innerHTML = '';
      return;
    }
  
    const top3 = results.slice(0, 3);
    const posLabels = ['P1 : VENCEDOR', 'P2 : PÓDIO', 'P3 : PÓDIO'];
  
    container.innerHTML = top3
      .map((res, idx) => {
        const color = getTeamColor(res.Constructor?.constructorId);
        const time = escapeHtml(res.Time?.time || res.status || 'N/D');
        const driverId = res.Driver?.driverId || '';
        const driverNum = escapeHtml(res.Driver?.permanentNumber || res.number || '');
        const code = (res.Driver?.code || '').toUpperCase();
        const fullName = escapeHtml(
          `${res.Driver?.givenName || ''} ${res.Driver?.familyName || ''}`.trim()
        );
        const teamName = escapeHtml(res.Constructor?.name || '');
        const firstClass = idx === 0 ? 'podium-card--first' : '';
  
        const imgPriority = idx === 0 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
        const photoHtml = code
          ? `<img src="${getDriverPhotoPath(code)}" alt="${fullName}" class="podium-photo" ${imgPriority} data-hide-on-error="1" />`
          : '';
  
        const nameHtml = driverId
          ? `<a href="./driver.html?id=${encodeURIComponent(driverId)}" class="podium-name-link">${fullName}</a>`
          : fullName;
  
        return `
          <article class="podium-card ${firstClass}" style="--team-color: ${color};">
            <span class="podium-watermark" aria-hidden="true">${driverNum}</span>
            ${photoHtml}
            <div class="podium-header">
              <span class="podium-pos">${posLabels[idx]}</span>
              <span class="podium-time">${time}</span>
            </div>
            <div class="podium-driver">
              <span class="podium-team">
                <span class="team-dot" aria-hidden="true"></span>
                ${teamName}
              </span>
              <h2 class="podium-name">${nameHtml}</h2>
            </div>
          </article>
        `;
      })
      .join('');
  
    container.querySelectorAll('img[data-hide-on-error]').forEach((img) => {
      img.addEventListener('error', () => img.remove(), { once: true });
    });
  }
  
  function buildDriverCell(driver, teamColor) {
    const driverId = driver?.driverId || '';
    const code = (driver?.code || '').toUpperCase();
    const fullName = escapeHtml(`${driver?.givenName || ''} ${driver?.familyName || ''}`.trim());
    const photoSrc = getDriverPhotoPath(code);
    const fallback = code || escapeHtml(driver?.permanentNumber || '');
  
    const avatarHtml = photoSrc
      ? `<img src="${photoSrc}" alt="${fullName}" width="28" height="28" loading="lazy" data-fallback-text="${escapeHtml(fallback)}" />`
      : `<span class="asset-fallback">${escapeHtml(fallback)}</span>`;
  
    const link = driverId
      ? `<a href="./driver.html?id=${encodeURIComponent(driverId)}" class="table-entity-link"><strong>${fullName}</strong></a>`
      : `<strong>${fullName}</strong>`;
  
    return `
      <span class="table-avatar table-avatar--sm" style="--team-color: ${teamColor};" aria-hidden="true">${avatarHtml}</span>
      <span>${link}</span>
    `;
  }
  
  function buildTeamCell(constructor) {
    const teamId = constructor?.constructorId || '';
    const teamName = escapeHtml(constructor?.name || '-');
    const logoSrc = getTeamLogoPath(teamId);
    const logoHtml = logoSrc
      ? `<span class="table-logo-mini" aria-hidden="true"><img src="${logoSrc}" alt="" width="18" height="18" loading="lazy" data-fallback-text="" /></span>`
      : '';
    const link = teamId
      ? `<a href="./team.html?id=${encodeURIComponent(teamId)}" class="table-entity-link">${teamName}</a>`
      : teamName;
  
    return `<div class="entity-cell entity-cell--compact">${logoHtml}<span>${link}</span></div>`;
  }
  
  function renderRaceOrSprintTable(results = [], emptyMsg) {
    const panel = document.getElementById('race-table-panel');
    if (!panel) return;
  
    if (!results.length) {
      renderEmptyState(panel, emptyMsg);
      return;
    }
  
    const rowsHtml = results
      .map((res) => {
        const color = getTeamColor(res.Constructor?.constructorId);
        const timeOrStatus = escapeHtml(res.Time?.time || res.status || 'N/D');
        const isFastest = res.FastestLap?.rank === '1';
        const fastestBadge = isFastest
          ? `<span class="badge badge-fastest" title="Volta mais rápida: ${escapeHtml(res.FastestLap?.Time?.time || '')}">VMR</span>`
          : '';
  
        return `
          <tr style="--team-color: ${color};">
            <td class="font-mono"><span class="${getPosClass(res.position)}">${formatPosition(res.position)}</span></td>
            <td>
              <div class="entity-cell">
                ${buildDriverCell(res.Driver, color)}
                ${fastestBadge}
              </div>
            </td>
            <td class="col-hide-sm" style="color: var(--text-secondary);">${buildTeamCell(res.Constructor)}</td>
            <td class="col-num col-hide-sm" style="color: var(--text-muted);">${escapeHtml(res.grid || '-')}</td>
            <td class="col-num col-hide-sm" style="color: var(--text-muted);">${escapeHtml(res.laps || '-')}</td>
            <td class="col-num" style="color: var(--text-secondary);">${timeOrStatus}</td>
            <td class="col-num"><strong>${formatPoints(res.points)}</strong></td>
          </tr>
        `;
      })
      .join('');
  
    panel.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col" class="col-pos">Pos</th>
              <th scope="col">Piloto</th>
              <th scope="col" class="col-hide-sm">Equipa</th>
              <th scope="col" class="col-num col-hide-sm">Grelha</th>
              <th scope="col" class="col-num col-hide-sm">Voltas</th>
              <th scope="col" class="col-num">Tempo / Estado</th>
              <th scope="col" class="col-num">Pts</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  
    bindImageFallbacks(panel);
  }
  
  function renderQualifyingTable(results = []) {
    const panel = document.getElementById('race-table-panel');
    if (!panel) return;
  
    if (!results.length) {
      renderEmptyState(panel, 'Sem resultados de qualificação disponíveis para esta ronda.');
      return;
    }
  
    const rowsHtml = results
      .map((res) => {
        const color = getTeamColor(res.Constructor?.constructorId);
        const q1 = escapeHtml(res.Q1 || '—');
        const q2 = escapeHtml(res.Q2 || '—');
        const q3 = escapeHtml(res.Q3 || '—');
  
        return `
          <tr style="--team-color: ${color};">
            <td class="font-mono"><span class="${getPosClass(res.position)}">${formatPosition(res.position)}</span></td>
            <td>
              <div class="entity-cell">
                ${buildDriverCell(res.Driver, color)}
              </div>
            </td>
            <td class="col-hide-sm" style="color: var(--text-secondary);">${buildTeamCell(res.Constructor)}</td>
            <td class="col-num font-mono" style="color: var(--text-muted);">${q1}</td>
            <td class="col-num font-mono col-hide-sm" style="color: var(--text-secondary);">${q2}</td>
            <td class="col-num font-mono"><strong>${q3}</strong></td>
          </tr>
        `;
      })
      .join('');
  
    panel.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col" class="col-pos">Pos</th>
              <th scope="col">Piloto</th>
              <th scope="col" class="col-hide-sm">Equipa</th>
              <th scope="col" class="col-num">Q1</th>
              <th scope="col" class="col-num col-hide-sm">Q2</th>
              <th scope="col" class="col-num">Q3</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  
    bindImageFallbacks(panel);
  }
  
  function renderActiveTab() {
    if (state.activeTab === 'quali') {
      renderQualifyingTable(state.qualiData?.QualifyingResults || []);
    } else if (state.activeTab === 'sprint') {
      renderRaceOrSprintTable(
        state.sprintData?.SprintResults || [],
        'Esta ronda não teve corrida Sprint.'
      );
    } else {
      renderRaceOrSprintTable(
        state.raceData?.Results || [],
        'Os resultados da corrida ainda não estão disponíveis.'
      );
    }
  }
  
  function setActiveTab(tab) {
    state.activeTab = tab;
    const map = {
      race: document.getElementById('tab-race'),
      quali: document.getElementById('tab-quali'),
      sprint: document.getElementById('tab-sprint'),
    };
  
    Object.entries(map).forEach(([key, btn]) => {
      if (!btn) return;
      const active = key === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  
    renderActiveTab();
  }
  
  async function loadRoundData(forceRefresh = false) {
    const podiumEl = document.getElementById('race-podium-container');
    const panelEl = document.getElementById('race-table-panel');
    const sprintTab = document.getElementById('tab-sprint');
  
    if (!state.round) {
      renderEmptyState(panelEl, 'Ronda não especificada. Acede a partir do Calendário.');
      return;
    }
  
    renderSkeleton(podiumEl, 3, 140);
    renderSkeleton(panelEl, 10, 44);
  
    const [raceRes, qualiRes, sprintRes] = await Promise.allSettled([
      getRaceResultsByRound(state.round, { forceRefresh }),
      getQualifyingByRound(state.round, { forceRefresh }),
      getSprintByRound(state.round, { forceRefresh }),
    ]);
  
    if (raceRes.status === 'rejected' && qualiRes.status === 'rejected') {
      if (podiumEl) podiumEl.innerHTML = '';
      renderErrorState(panelEl, 'Não foi possível carregar os resultados deste Grande Prémio.', () =>
        loadRoundData(true)
      );
      return;
    }
  
    state.raceData = raceRes.status === 'fulfilled' ? raceRes.value : null;
    state.qualiData = qualiRes.status === 'fulfilled' ? qualiRes.value : null;
    state.sprintData = sprintRes.status === 'fulfilled' ? sprintRes.value : null;
  
    const baseRace = state.raceData || state.qualiData || state.sprintData;
    if (!baseRace) {
      if (podiumEl) podiumEl.innerHTML = '';
      renderEmptyState(panelEl, 'Ainda não existem resultados publicados para esta ronda.');
      return;
    }
  
    renderHeader(baseRace);
    renderPodium(state.raceData?.Results || []);
  
    const hasSprint = Boolean(state.sprintData?.SprintResults?.length);
    sprintTab?.classList.toggle('is-hidden', !hasSprint);
  
    renderActiveTab();
  }
  
  function bindEvents() {
    document.getElementById('tab-race')?.addEventListener('click', () => setActiveTab('race'));
    document.getElementById('tab-quali')?.addEventListener('click', () => setActiveTab('quali'));
    document.getElementById('tab-sprint')?.addEventListener('click', () => setActiveTab('sprint'));
  }
  
  function init() {
    startLisbonClock();
    initNavbarUX();
    initCommandPalette();
    initAccessibleTabs();
    bindEvents();
  
    const params = new URLSearchParams(window.location.search);
    state.round = (params.get('round') || '').trim() || null;
    loadRoundData();
  }
  
  init();