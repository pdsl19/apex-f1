import { getTeamColor } from '../data/teams.js';
import { escapeHtml, formatPosition, formatPoints } from './formatters.js';

let showAllDrivers = false;
let showAllConstructors = false;

function updateToggleButton(totalCount, isExpanded, onToggle) {
  const btn = document.getElementById('toggle-standings-btn');
  if (!btn) return;

  if (totalCount <= 11) {
    btn.classList.add('is-hidden');
    btn.onclick = null;
    return;
  }

  btn.classList.remove('is-hidden');
  btn.textContent = isExpanded
    ? `Mostrar apenas Top 10 (ocultar ${totalCount - 10})`
    : `Ver grelha completa (+${totalCount - 10} posições)`;

  btn.onclick = () => onToggle();
}

export function renderDriverStandings(standings = []) {
  const titleEl = document.getElementById('standings-title');
  const thead = document.getElementById('standings-head');
  const tbody = document.getElementById('standings-body');

  if (!thead || !tbody) return;
  if (titleEl) titleEl.textContent = 'Classificação de Pilotos';

  thead.innerHTML = `
    <tr>
      <th scope="col" style="width: 60px;">Pos</th>
      <th scope="col">Piloto</th>
      <th scope="col" class="col-hide-sm">Equipa</th>
      <th scope="col" class="col-num">Vitórias</th>
      <th scope="col" class="col-num" style="width: 170px;">Pontos</th>
    </tr>
  `;

  if (!standings.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="section-subtitle" style="padding: 24px;">Classificação indisponível.</td></tr>`;
    updateToggleButton(0, false, () => {});
    return;
  }

  const maxPoints = Number(standings[0].points) || 1;
  const visible = standings.length <= 11 || showAllDrivers ? standings : standings.slice(0, 10);

  tbody.innerHTML = visible
    .map((entry) => {
      const constructor = entry.Constructors?.[0];
      const color = getTeamColor(constructor?.constructorId);
      const pct = Math.max(2, (Number(entry.points) / maxPoints) * 100);
      const driverId = entry.Driver?.driverId || '';
      const teamId = constructor?.constructorId || '';
      const name = escapeHtml(
        `${entry.Driver?.givenName || ''} ${entry.Driver?.familyName || ''}`.trim()
      );
      const code = escapeHtml(entry.Driver?.code || '');
      const teamName = escapeHtml(constructor?.name || '-');

      const driverLink = driverId
        ? `<a href="./driver.html?id=${encodeURIComponent(driverId)}" class="table-entity-link"><strong>${name}</strong></a>`
        : `<strong>${name}</strong>`;
      const teamLink = teamId
        ? `<a href="./team.html?id=${encodeURIComponent(teamId)}" class="table-entity-link">${teamName}</a>`
        : teamName;

      return `
        <tr style="--team-color: ${color};">
          <td class="font-mono" style="font-weight: 700; color: var(--text-muted);">${formatPosition(entry.position)}</td>
          <td>
            <div class="entity-cell">
              <span class="team-stripe" aria-hidden="true"></span>
              <span>
                ${driverLink}
                <span class="font-mono" style="margin-left: 8px; font-size: 11px; color: var(--text-muted);">${code}</span>
              </span>
            </div>
          </td>
          <td class="col-hide-sm" style="color: var(--text-secondary);">${teamLink}</td>
          <td class="col-num" style="color: var(--text-muted);">${escapeHtml(entry.wins)}</td>
          <td class="col-num">
            <div class="points-bar-wrap">
              <div class="points-track" aria-hidden="true">
                <div class="points-fill" style="width: ${pct}%;"></div>
              </div>
              <strong style="min-width: 36px;">${formatPoints(entry.points)}</strong>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  updateToggleButton(standings.length, showAllDrivers, () => {
    showAllDrivers = !showAllDrivers;
    renderDriverStandings(standings);
  });
}

export function renderConstructorStandings(standings = []) {
  const titleEl = document.getElementById('standings-title');
  const thead = document.getElementById('standings-head');
  const tbody = document.getElementById('standings-body');

  if (!thead || !tbody) return;
  if (titleEl) titleEl.textContent = 'Classificação de Construtores';

  thead.innerHTML = `
    <tr>
      <th scope="col" style="width: 60px;">Pos</th>
      <th scope="col">Equipa</th>
      <th scope="col" class="col-hide-sm">Nacionalidade</th>
      <th scope="col" class="col-num">Vitórias</th>
      <th scope="col" class="col-num" style="width: 170px;">Pontos</th>
    </tr>
  `;

  if (!standings.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="section-subtitle" style="padding: 24px;">Classificação indisponível.</td></tr>`;
    updateToggleButton(0, false, () => {});
    return;
  }

  const maxPoints = Number(standings[0].points) || 1;
  const visible =
    standings.length <= 11 || showAllConstructors ? standings : standings.slice(0, 10);

  tbody.innerHTML = visible
    .map((entry) => {
      const id = entry.Constructor?.constructorId || '';
      const color = getTeamColor(id);
      const pct = Math.max(2, (Number(entry.points) / maxPoints) * 100);
      const name = escapeHtml(entry.Constructor?.name || '');
      const nat = escapeHtml(entry.Constructor?.nationality || '-');
      const logoPath = `./assets/teams/${encodeURIComponent(id)}.png`;

      return `
        <tr style="--team-color: ${color};">
          <td class="font-mono" style="font-weight: 700; color: var(--text-muted);">${formatPosition(entry.position)}</td>
          <td>
            <div class="entity-cell">
              <span class="team-stripe" aria-hidden="true"></span>
              <span class="team-logo-box">
                <img
                  src="${logoPath}"
                  alt="${name}"
                  width="20"
                  height="20"
                  loading="lazy"
                  data-hide-parent-on-error="1"
                />
              </span>
              <a href="./team.html?id=${encodeURIComponent(id)}" class="table-entity-link"><strong>${name}</strong></a>
            </div>
          </td>
          <td class="col-hide-sm" style="color: var(--text-secondary);">${nat}</td>
          <td class="col-num" style="color: var(--text-muted);">${escapeHtml(entry.wins)}</td>
          <td class="col-num">
            <div class="points-bar-wrap">
              <div class="points-track" aria-hidden="true">
                <div class="points-fill" style="width: ${pct}%;"></div>
              </div>
              <strong style="min-width: 36px;">${formatPoints(entry.points)}</strong>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('img[data-hide-parent-on-error]').forEach((img) => {
    img.addEventListener(
      'error',
      () => {
        if (img.parentElement) img.parentElement.style.display = 'none';
      },
      { once: true }
    );
  });

  updateToggleButton(standings.length, showAllConstructors, () => {
    showAllConstructors = !showAllConstructors;
    renderConstructorStandings(standings);
  });
}