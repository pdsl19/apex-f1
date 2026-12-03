import { getCircuitWinners } from './api/jolpica.js';
import { getTeamColor } from './data/teams.js';
import { escapeHtml } from './ui/formatters.js';
import { renderSkeleton, renderEmptyState, renderErrorState } from './ui/states.js';

async function loadCircuitWinners(forceRefresh = false) {
  const panel = document.getElementById('circuit-winners-panel');
  if (!panel) return;

  const params = new URLSearchParams(window.location.search);
  const circuitId = (params.get('id') || '').trim();

  if (!circuitId) {
    renderEmptyState(panel, 'Circuito não especificado para consultar o histórico.');
    return;
  }

  renderSkeleton(panel, 5, 44);

  try {
    const races = await getCircuitWinners(circuitId, { forceRefresh });

    if (!races.length) {
      renderEmptyState(panel, 'Sem histórico de vencedores registado para este circuito.');
      return;
    }

    const rowsHtml = races
      .map((race) => {
        const win = race.Results?.[0];
        if (!win) return '';

        const season = escapeHtml(race.season || '');
        const driverId = win.Driver?.driverId || '';
        const driverName = escapeHtml(
          `${win.Driver?.givenName || ''} ${win.Driver?.familyName || ''}`.trim()
        );
        const teamId = win.Constructor?.constructorId || '';
        const teamName = escapeHtml(win.Constructor?.name || '-');
        const teamColor = getTeamColor(teamId);
        const timeStr = escapeHtml(win.Time?.time || win.status || 'N/D');

        const driverHtml = driverId
          ? `<a href="./driver.html?id=${encodeURIComponent(driverId)}" class="table-entity-link"><strong>${driverName}</strong></a>`
          : `<strong>${driverName}</strong>`;

        const teamHtml = teamId
          ? `<a href="./team.html?id=${encodeURIComponent(teamId)}" class="table-entity-link">${teamName}</a>`
          : teamName;

        return `
          <tr style="--team-color: ${teamColor};">
            <td class="font-mono" style="font-weight: 700; color: var(--text-muted);">${season}</td>
            <td>
              <div class="entity-cell">
                <span class="team-stripe" aria-hidden="true"></span>
                <span>${driverHtml}</span>
              </div>
            </td>
            <td style="color: var(--text-secondary);">${teamHtml}</td>
            <td class="col-num col-hide-sm" style="color: var(--text-muted);">${timeStr}</td>
          </tr>
        `;
      })
      .join('');

    panel.innerHTML = `
      <div class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th scope="col" style="width: 80px;">Ano</th>
              <th scope="col">Vencedor</th>
              <th scope="col">Equipa</th>
              <th scope="col" class="col-num col-hide-sm">Tempo</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  } catch {
    renderErrorState(panel, 'Não foi possível carregar os vencedores anteriores deste circuito.', () =>
      loadCircuitWinners(true)
    );
  }
}

loadCircuitWinners();