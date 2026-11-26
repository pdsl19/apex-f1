import { getConstructorStandings, getConstructorSeasonResults } from './api/jolpica.js';
import { getTeamColor } from './data/teams.js';
import {
  escapeHtml,
  formatLisbonClock,
  formatPosition,
  formatPoints,
} from './ui/formatters.js';
import { renderSkeleton, renderEmptyState, renderErrorState } from './ui/states.js';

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
    const [standings, races] = await Promise.all([
      getConstructorStandings({ forceRefresh }),
      getConstructorSeasonResults(teamId, { forceRefresh }),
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

    document.title = `${teamName} : APEX F1`;
    headerEl.style.setProperty('--team-color', teamColor);

    headerEl.innerHTML = `
      <div class="profile-identity">
        <div class="profile-avatar profile-avatar--logo">
          <img
            src="./assets/teams/${encodeURIComponent(team.constructorId)}.png"
            alt="${escapeHtml(teamName)}"
            width="64"
            height="64"
            loading="lazy"
            data-fallback-text="${escapeHtml(teamName.slice(0, 3).toUpperCase())}"
          />
        </div>
        <div>
          <span class="section-kicker">${escapeHtml(team.nationality || 'Construtor F1')}</span>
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

    const logoImg = headerEl.querySelector('img[data-fallback-text]');
    logoImg?.addEventListener(
      'error',
      () => {
        logoImg.replaceWith(document.createTextNode(logoImg.dataset.fallbackText || ''));
      },
      { once: true }
    );

    if (!races.length) {
      tbody.innerHTML = `<tr><td colspan="4" class="section-subtitle" style="padding: 24px;">Sem corridas registadas nesta época.</td></tr>`;
      return;
    }

    tbody.innerHTML = races
      .map((race) => {
        const results = race.Results || [];
        const totalPts = results.reduce((acc, r) => acc + (Number(r.points) || 0), 0);
        const circuitId = race.Circuit?.circuitId || '';
        const raceLabel = circuitId
          ? `<a href="./circuit.html?id=${encodeURIComponent(circuitId)}" class="table-entity-link">${escapeHtml(race.raceName)}</a>`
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
loadTeamPage();