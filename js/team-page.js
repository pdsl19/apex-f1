import {
  getConstructorStandings,
  getConstructorSeasonResults,
  getConstructorSeasonQualifying,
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
import { renderFlagSvg } from './ui/flags.js';
import { renderSkeleton, renderEmptyState, renderErrorState } from './ui/states.js';

import { initCommandPalette } from './ui/command-palette.js';

function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;

  btn.addEventListener('click', () => {
    const isOpen = !menu.classList.toggle('is-hidden');
    btn.setAttribute('aria-expanded', String(isOpen));
  });
}

import { initCommandPalette } from './ui/command-palette.js';

function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;

  btn.addEventListener('click', () => {
    const isOpen = !menu.classList.toggle('is-hidden');
    btn.setAttribute('aria-expanded', String(isOpen));
  });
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

function getCurrentTeamPair(races = []) {
  if (!races.length) return [];

  const sorted = [...races].sort((a, b) => Number(b.round) - Number(a.round));
  const latestResults = sorted[0]?.Results || [];
  const pair = [];

  for (const res of latestResults) {
    if (res.Driver?.driverId && !pair.some((d) => d.driverId === res.Driver.driverId)) {
      pair.push(res.Driver);
    }
    if (pair.length === 2) break;
  }

  if (pair.length < 2) {
    const counts = new Map();
    const byId = new Map();
    for (const race of races) {
      for (const res of race.Results || []) {
        const id = res.Driver?.driverId;
        if (!id) continue;
        byId.set(id, res.Driver);
        counts.set(id, (counts.get(id) || 0) + 1);
      }
    }
    const ranked = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    for (const [id] of ranked) {
      if (pair.length === 2) break;
      if (!pair.some((d) => d.driverId === id)) {
        pair.push(byId.get(id));
      }
    }
  }

  return pair.slice(0, 2);
}

function computeHeadToHead(driverA, driverB, races = [], qualifying = []) {
  const idA = driverA.driverId;
  const idB = driverB.driverId;

  let raceA = 0;
  let raceB = 0;
  let raceShared = 0;
  let ptsA = 0;
  let ptsB = 0;

  for (const race of races) {
    const list = race.Results || [];
    const resA = list.find((r) => r.Driver?.driverId === idA);
    const resB = list.find((r) => r.Driver?.driverId === idB);

    if (resA) ptsA += Number(resA.points) || 0;
    if (resB) ptsB += Number(resB.points) || 0;

    if (resA && resB) {
      const posA = Number(resA.position);
      const posB = Number(resB.position);
      if (Number.isFinite(posA) && Number.isFinite(posB) && posA !== posB) {
        raceShared += 1;
        if (posA < posB) raceA += 1;
        else raceB += 1;
      }
    }
  }

  let qualiA = 0;
  let qualiB = 0;
  let qualiShared = 0;

  for (const qRace of qualifying) {
    const list = qRace.QualifyingResults || [];
    const resA = list.find((r) => r.Driver?.driverId === idA);
    const resB = list.find((r) => r.Driver?.driverId === idB);

    if (resA && resB) {
      const posA = Number(resA.position);
      const posB = Number(resB.position);
      if (Number.isFinite(posA) && Number.isFinite(posB) && posA !== posB) {
        qualiShared += 1;
        if (posA < posB) qualiA += 1;
        else qualiB += 1;
      }
    }
  }

  return { raceA, raceB, raceShared, qualiA, qualiB, qualiShared, ptsA, ptsB };
}

function renderH2HBar(label, valA, valB, formatFn = (v) => String(v)) {
  const total = valA + valB;
  const pctA = total > 0 ? Math.round((valA / total) * 100) : 50;
  const pctB = total > 0 ? 100 - pctA : 50;
  const aWins = valA > valB;
  const bWins = valB > valA;

  return `
    <div class="h2h-metric">
      <div class="h2h-metric-head">
        <strong class="h2h-val ${aWins ? 'is-leading' : ''}">${escapeHtml(formatFn(valA))}</strong>
        <span class="h2h-label">${escapeHtml(label)}</span>
        <strong class="h2h-val ${bWins ? 'is-leading' : ''}">${escapeHtml(formatFn(valB))}</strong>
      </div>
      <div class="h2h-track" aria-hidden="true">
        <div class="h2h-fill h2h-fill--left ${aWins ? 'is-leading' : ''}" style="width: ${pctA}%;"></div>
        <div class="h2h-fill h2h-fill--right ${bWins ? 'is-leading' : ''}" style="width: ${pctB}%;"></div>
      </div>
    </div>
  `;
}

function renderHeadToHead(races = [], qualifying = [], teamColor) {
  const section = document.getElementById('team-h2h-section');
  const panel = document.getElementById('team-h2h-panel');
  const metaEl = document.getElementById('team-h2h-meta');

  if (!section || !panel) return;

  const pair = getCurrentTeamPair(races);
  if (pair.length < 2) {
    section.classList.add('is-hidden');
    return;
  }

  const [driverA, driverB] = pair;
  const stats = computeHeadToHead(driverA, driverB, races, qualifying);

  section.classList.remove('is-hidden');
  panel.style.setProperty('--team-color', teamColor);

  if (metaEl) {
    metaEl.textContent =
      stats.raceShared > 0
        ? `Baseado em ${stats.raceShared} ${stats.raceShared === 1 ? 'corrida' : 'corridas'} em conjunto`
        : 'Comparação da época atual';
  }

  const renderSide = (driver, alignRight = false) => {
    const code = (driver.code || '').toUpperCase();
    const fullName = escapeHtml(`${driver.givenName || ''} ${driver.familyName || ''}`.trim());
    const photoSrc = getDriverPhotoPath(code);
    const fallback = code || escapeHtml(driver.permanentNumber || '');

    const avatarHtml = photoSrc
      ? `<img src="${photoSrc}" alt="${fullName}" width="52" height="52" loading="lazy" data-fallback-text="${escapeHtml(fallback)}" />`
      : `<span class="asset-fallback">${escapeHtml(fallback)}</span>`;

    return `
      <a href="./driver.html?id=${encodeURIComponent(driver.driverId)}" class="h2h-driver ${alignRight ? 'h2h-driver--right' : ''}">
        <span class="h2h-avatar" aria-hidden="true">${avatarHtml}</span>
        <div class="h2h-driver-text">
          <span class="h2h-driver-code">${escapeHtml(code || `#${driver.permanentNumber || ''}`)}</span>
          <strong class="h2h-driver-name">${fullName}</strong>
        </div>
      </a>
    `;
  };

  panel.innerHTML = `
    <div class="h2h-header">
      ${renderSide(driverA, false)}
      <span class="h2h-vs" aria-hidden="true">VS</span>
      ${renderSide(driverB, true)}
    </div>
    <div class="h2h-bars">
      ${renderH2HBar('Qualificação', stats.qualiA, stats.qualiB)}
      ${renderH2HBar('Corrida', stats.raceA, stats.raceB)}
      ${renderH2HBar('Pontos na Equipa', stats.ptsA, stats.ptsB, (v) => formatPoints(v))}
    </div>
  `;

  bindImageFallbacks(panel);
}

async function loadTeamPage(forceRefresh = false) {
  const headerEl = document.getElementById('team-profile-header');
  const resultsPanel = document.getElementById('team-results-panel');
  const tbody = document.getElementById('team-results-body');

  const params = new URLSearchParams(window.location.search);
  const teamId = (params.get('id') || '').trim();

  if (!teamId) {
    renderEmptyState(headerEl, 'Equipa não especificada no endereço.');
    renderEmptyState(resultsPanel, 'Volta à classificação e seleciona uma equipa.');
    return;
  }

  renderSkeleton(headerEl, 2, 48);
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="4" style="padding: 16px;"><div class="skeleton-box" style="height: 180px;"></div></td></tr>`;
  }

  try {
    const [standings, races, qualiRes] = await Promise.all([
      getConstructorStandings({ forceRefresh }),
      getConstructorSeasonResults(teamId, { forceRefresh }),
      getConstructorSeasonQualifying(teamId, { forceRefresh }).catch(() => []),
    ]);

    const entry = standings.find((s) => s.Constructor?.constructorId === teamId);
    const team = entry?.Constructor || races[0]?.Results?.[0]?.Constructor;

    if (!team) {
      renderEmptyState(headerEl, 'Equipa não encontrada na época atual.');
      renderEmptyState(resultsPanel, 'Sem resultados disponíveis para esta equipa.');
      return;
    }

    const teamName = team.name || teamId;
    const teamColor = getTeamColor(team.constructorId);
    const logoSrc = getTeamLogoPath(team.constructorId);
    const flagHtml = renderFlagSvg(team.nationality, 'flag-svg flag-svg--inline');

    document.title = `${teamName} : APEX F1`;
    headerEl.style.setProperty('--team-color', teamColor);

    const logoHtml = logoSrc
      ? `<img src="${logoSrc}" alt="${escapeHtml(teamName)}" width="64" height="64" loading="lazy" data-fallback-text="${escapeHtml(teamName.slice(0, 3).toUpperCase())}" />`
      : `<span class="asset-fallback">${escapeHtml(teamName.slice(0, 3).toUpperCase())}</span>`;

    headerEl.innerHTML = `
      <div class="profile-identity">
        <div class="profile-avatar profile-avatar--logo">
          ${logoHtml}
        </div>
        <div>
          <span class="section-kicker">${flagHtml}${escapeHtml(team.nationality || 'Construtor F1')}</span>
          <h1 id="team-page-name" class="section-title">${escapeHtml(teamName)}</h1>
          <p class="section-subtitle">Campeonato de Construtores</p>
        </div>
      </div>

      <div class="profile-kpis">
        <div class="spec-box spec-box-center">
          <div class="metric-label">Posição</div>
          <div class="spec-val-lg">${entry ? `P${formatPosition(entry.position)}` : 'N/D'}</div>
        </div>
        <div class="spec-box spec-box-center">
          <div class="metric-label">Pontos</div>
          <div class="spec-val-lg">${entry ? formatPoints(entry.points) : '0'}</div>
        </div>
        <div class="spec-box spec-box-center">
          <div class="metric-label">Vitórias</div>
          <div class="spec-val-lg">${entry ? escapeHtml(entry.wins) : '0'}</div>
        </div>
      </div>
    `;

    bindImageFallbacks(headerEl);
    renderHeadToHead(races, qualiRes, teamColor);

    if (!races.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="section-subtitle" style="padding: 24px;">Sem corridas registadas nesta época.</td></tr>`;
      return;
    }

    tbody.innerHTML = races
      .map((race) => {
        const results = race.Results || [];
        const totalPts = results.reduce((acc, r) => acc + (Number(r.points) || 0), 0);
        const raceLabel = race.round
          ? `<a href="./race.html?round=${encodeURIComponent(race.round)}" class="table-entity-link">${escapeHtml(race.raceName)}</a>`
          : escapeHtml(race.raceName);

        const driversSummary = results
          .map((r) => {
            const dId = r.Driver?.driverId || '';
            const code = escapeHtml(r.Driver?.code || r.Driver?.familyName || '');
            const pos = `P${formatPosition(r.position)}`;
            return dId
              ? `<a href="./driver.html?id=${encodeURIComponent(dId)}" class="table-entity-link">${code} (${pos})</a>`
              : `${code} (${pos})`;
          })
          .join(' · ');

        return `
          <tr>
            <td class="font-mono" style="color: var(--text-muted);">R${escapeHtml(race.round)}</td>
            <td><strong>${raceLabel}</strong></td>
            <td class="font-mono" style="font-size: var(--text-xs); color: var(--text-secondary);">${driversSummary}</td>
            <td class="col-num"><strong>${formatPoints(totalPts)}</strong></td>
          </tr>
        `;
      })
      .join('');
  } catch {
    renderErrorState(headerEl, 'Não foi possível carregar os dados da equipa.', () =>
      loadTeamPage(true)
    );
    renderErrorState(resultsPanel, 'Erro ao obter resultados por ronda.', () =>
      loadTeamPage(true)
    );
  }
}

startLisbonClock();
initMobileMenu();
initCommandPalette();
initMobileMenu();
initCommandPalette();
loadTeamPage();