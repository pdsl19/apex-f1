import { getDriverStandings, getDriverSeasonResults } from './api/jolpica.js';
import { getTeamColor } from './data/teams.js';
import {
  escapeHtml,
  formatLisbonClock,
  formatPosition,
  formatPoints,
} from './ui/formatters.js';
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

async function loadDriverPage(forceRefresh = false) {
  const headerEl = document.getElementById('driver-profile-header');
  const resultsPanel = document.getElementById('driver-results-panel');
  const tbody = document.getElementById('driver-results-body');

  const params = new URLSearchParams(window.location.search);
  const driverId = (params.get('id') || '').trim();

  if (!driverId) {
    renderEmptyState(headerEl, 'Piloto não especificado no endereço.');
    renderEmptyState(resultsPanel, 'Volta à classificação e seleciona um piloto.');
    return;
  }

  renderSkeleton(headerEl, 2, 48);
  if (tbody) {
    tbody.innerHTML = `<tr><td colspan="6" style="padding: 16px;"><div class="skeleton-box" style="height: 180px;"></div></td></tr>`;
  }

  try {
    const [standings, races] = await Promise.all([
      getDriverStandings({ forceRefresh }),
      getDriverSeasonResults(driverId, { forceRefresh }),
    ]);

    const entry = standings.find((s) => s.Driver?.driverId === driverId);
    const driver = entry?.Driver || races[0]?.Results?.[0]?.Driver;
    const team = entry?.Constructors?.[0] || races[0]?.Results?.[0]?.Constructor;

    if (!driver) {
      renderEmptyState(headerEl, 'Piloto não encontrado na época atual.');
      renderEmptyState(resultsPanel, 'Sem resultados disponíveis para este piloto.');
      return;
    }

    const fullName = `${driver.givenName || ''} ${driver.familyName || ''}`.trim();
    const code = driver.code || '';
    const num = driver.permanentNumber || '';
    const teamColor = getTeamColor(team?.constructorId);
    const teamLink = team?.constructorId
      ? `<a href="./team.html?id=${encodeURIComponent(team.constructorId)}" class="table-entity-link">${escapeHtml(team.name)}</a>`
      : escapeHtml(team?.name || 'Equipa N/D');

    document.title = `${fullName} : APEX F1`;
    headerEl.style.setProperty('--team-color', teamColor);

    headerEl.innerHTML = `
      <div class="profile-identity">
        <div class="profile-avatar">
          <img
            src="./assets/drivers/${encodeURIComponent(code)}.png"
            alt="${escapeHtml(fullName)}"
            width="88"
            height="88"
            loading="lazy"
            data-fallback-text="${escapeHtml(num || code)}"
          />
        </div>
        <div>
          <span class="section-kicker">${escapeHtml(driver.nationality || 'F1')} ${num ? `• #${escapeHtml(num)}` : ''}</span>
          <h1 id="driver-page-name" class="section-title">${escapeHtml(fullName)}</h1>
          <p class="section-subtitle">${teamLink}</p>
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

    const avatarImg = headerEl.querySelector('img[data-fallback-text]');
    avatarImg?.addEventListener(
      'error',
      () => {
        avatarImg.replaceWith(document.createTextNode(avatarImg.dataset.fallbackText || ''));
      },
      { once: true }
    );

    if (!races.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="section-subtitle" style="padding: 24px;">Sem corridas registadas nesta época.</td></tr>`;
      return;
    }

    tbody.innerHTML = races
      .map((race) => {
        const res = race.Results?.[0];
        if (!res) return '';
        const circuitId = race.Circuit?.circuitId || '';
        const raceLabel = circuitId
          ? `<a href="./circuit.html?id=${encodeURIComponent(circuitId)}" class="table-entity-link">${escapeHtml(race.raceName)}</a>`
          : escapeHtml(race.raceName);

        return `
          <tr>
            <td class="font-mono" style="color: var(--text-muted);">R${escapeHtml(race.round)}</td>
            <td><strong>${raceLabel}</strong></td>
            <td class="col-num col-hide-sm" style="color: var(--text-muted);">${escapeHtml(res.grid || '-')}</td>
            <td class="col-num"><strong>P${formatPosition(res.position)}</strong></td>
            <td class="col-num col-hide-sm" style="color: var(--text-secondary);">${escapeHtml(res.Time?.time || res.status || 'N/D')}</td>
            <td class="col-num"><strong>${formatPoints(res.points)}</strong></td>
          </tr>
        `;
      })
      .join('');
  } catch {
    renderErrorState(headerEl, 'Não foi possível carregar os dados do piloto.', () =>
      loadDriverPage(true)
    );
    renderErrorState(resultsPanel, 'Erro ao obter resultados por ronda.', () =>
      loadDriverPage(true)
    );
  }
}

startLisbonClock();
initMobileMenu();
initCommandPalette();
initMobileMenu();
initCommandPalette();
loadDriverPage();