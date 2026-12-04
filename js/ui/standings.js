import { getTeamColor } from '../data/teams.js';
import { escapeHtml, formatPosition, formatPoints } from './formatters.js';
import {
  getDriverPhotoPath,
  getTeamLogoPath,
  bindImageFallbacks,
} from './assets.js';
import { renderFlagSvg } from './flags.js';
import { isFavoriteDriver, isFavoriteTeam } from './favorites.js';

let showAllDrivers = false;
let showAllConstructors = false;

function getPosClass(pos) {
  const n = Number(pos);
  if (n === 1) return 'pos-rank pos-rank--1';
  if (n === 2) return 'pos-rank pos-rank--2';
  if (n === 3) return 'pos-rank pos-rank--3';
  return 'pos-rank';
}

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
      <th scope="col" class="col-pos">Pos</th>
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
      const teamList = entry.Constructors || [];
      const constructor = teamList[teamList.length - 1] || teamList[0];
      const color = getTeamColor(constructor?.constructorId);
      const pct = Math.max(2, (Number(entry.points) / maxPoints) * 100);
      const driverId = entry.Driver?.driverId || '';
      const teamId = constructor?.constructorId || '';
      const name = escapeHtml(
        `${entry.Driver?.givenName || ''} ${entry.Driver?.familyName || ''}`.trim()
      );
      const rawCode = (entry.Driver?.code || '').toUpperCase();
      const code = escapeHtml(rawCode);
      const teamName = escapeHtml(constructor?.name || '-');
      const photoSrc = getDriverPhotoPath(rawCode);
      const logoSrc = getTeamLogoPath(teamId);
      const fallback = rawCode || escapeHtml(entry.Driver?.permanentNumber || '');

      const avatarHtml = photoSrc
        ? `<img src="${photoSrc}" alt="${name}" width="32" height="32" loading="lazy" data-fallback-text="${escapeHtml(fallback)}" />`
        : `<span class="asset-fallback">${escapeHtml(fallback)}</span>`;

      const teamLogoHtml = logoSrc
        ? `<span class="table-logo-mini" aria-hidden="true"><img src="${logoSrc}" alt="" width="18" height="18" loading="lazy" data-fallback-text="" /></span>`
        : '';

      const driverLink = driverId
        ? `<a href="./driver.html?id=${encodeURIComponent(driverId)}" class="table-entity-link"><strong>${name}</strong></a>`
        : `<strong>${name}</strong>`;

      const teamLink = teamId
        ? `<a href="./team.html?id=${encodeURIComponent(teamId)}" class="table-entity-link">${teamName}</a>`
        : teamName;

      const isFav = isFavoriteDriver(driverId, rawCode);
      const favStar = isFav ? `<span class="fav-star-inline" title="Piloto favorito" aria-label="Piloto favorito">★</span>` : '';

      return `
        <tr class="${isFav ? 'is-fav-row' : ''}" style="--team-color: ${color};">
          <td class="font-mono"><span class="${getPosClass(entry.position)}">${formatPosition(entry.position)}</span></td>
          <td>
            <div class="entity-cell">
              <span class="table-avatar" aria-hidden="true">${avatarHtml}</span>
              <span>
                ${driverLink}
                ${favStar}
                ${code ? `<span class="table-driver-code">${code}</span>` : ''}
              </span>
            </div>
          </td>
          <td class="col-hide-sm" style="color: var(--text-secondary);">
            <div class="entity-cell entity-cell--compact">
              ${teamLogoHtml}
              <span>${teamLink}</span>
            </div>
          </td>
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

  bindImageFallbacks(tbody);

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
      <th scope="col" class="col-pos">Pos</th>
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
      const natRaw = entry.Constructor?.nationality || '-';
      const nat = escapeHtml(natRaw);
      const logoSrc = getTeamLogoPath(id);
      const fallback = (entry.Constructor?.name || '').slice(0, 3).toUpperCase();
      const flagHtml = renderFlagSvg(natRaw, 'flag-svg flag-svg--sm');

      const logoHtml = logoSrc
        ? `<img src="${logoSrc}" alt="${name}" loading="lazy" data-fallback-text="${escapeHtml(fallback)}" />`
        : `<span class="asset-fallback">${escapeHtml(fallback)}</span>`;

      const isFav = isFavoriteTeam(id);
      const favStar = isFav ? `<span class="fav-star-inline" title="Equipa favorita" aria-label="Equipa favorita">★</span>` : '';

      return `
        <tr class="${isFav ? 'is-fav-row' : ''}" style="--team-color: ${color};">
          <td class="font-mono"><span class="${getPosClass(entry.position)}">${formatPosition(entry.position)}</span></td>
          <td>
            <div class="entity-cell">
              <span class="table-logo-badge" aria-hidden="true">${logoHtml}</span>
              <a href="./team.html?id=${encodeURIComponent(id)}" class="table-entity-link"><strong>${name}</strong></a>
              ${favStar}
            </div>
          </td>
          <td class="col-hide-sm" style="color: var(--text-secondary);">
            <span class="nat-cell">${flagHtml}<span>${nat}</span></span>
          </td>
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

  bindImageFallbacks(tbody);

  updateToggleButton(standings.length, showAllConstructors, () => {
    showAllConstructors = !showAllConstructors;
    renderConstructorStandings(standings);
  });
}