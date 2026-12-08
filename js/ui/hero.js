import { getTeamColor } from '../data/teams.js';
import { DEFAULT_SEASON } from '../config.js';
import {
  escapeHtml,
  formatLisbonDate,
  formatLisbonDateTime,
  formatLisbonSessionTime,
  formatPosition,
  formatPoints,
} from './formatters.js';
import { getDriverPhotoPath, bindImageFallbacks } from './assets.js';
import { renderFlagSvg } from './flags.js';
import { renderEmptyState } from './states.js';

let countdownInterval = null;

function renderFullLastRaceTable(results) {
  const wrap = document.getElementById('last-race-full-wrap');
  const toggleBtn = document.getElementById('toggle-last-race-btn');
  const tbody = document.getElementById('last-race-full-body');

  if (!wrap || !toggleBtn || !tbody) return;

  if (!Array.isArray(results) || !results.length) {
    toggleBtn.classList.add('is-hidden');
    wrap.classList.add('is-hidden');
    return;
  }

  toggleBtn.classList.remove('is-hidden');

  tbody.innerHTML = results
    .map((res) => {
      const color = getTeamColor(res.Constructor?.constructorId);
      const driverName = escapeHtml(
        `${res.Driver?.givenName || ''} ${res.Driver?.familyName || ''}`.trim()
      );
      const rawCode = (res.Driver?.code || '').toUpperCase();
      const driverId = res.Driver?.driverId || '';
      const teamId = res.Constructor?.constructorId || '';
      const teamName = escapeHtml(res.Constructor?.name || '-');
      const timeOrStatus = escapeHtml(res.Time?.time || res.status || 'N/D');
      const isFastest = res.FastestLap?.rank === '1';
      const fastestBadge = isFastest
        ? `<span class="badge badge-fastest" title="Volta mais rápida: ${escapeHtml(res.FastestLap?.Time?.time || '')}">VMR</span>`
        : '';

      const photoSrc = getDriverPhotoPath(rawCode);
      const fallback = rawCode || escapeHtml(res.Driver?.permanentNumber || '');
      const avatarHtml = photoSrc
        ? `<img src="${photoSrc}" alt="${driverName}" width="28" height="28" loading="lazy" data-fallback-text="${escapeHtml(fallback)}" />`
        : `<span class="asset-fallback">${escapeHtml(fallback)}</span>`;

      const driverHtml = driverId
        ? `<a href="./driver.html?id=${encodeURIComponent(driverId)}" class="table-entity-link"><strong>${driverName}</strong></a>`
        : `<strong>${driverName}</strong>`;

      const teamHtml = teamId
        ? `<a href="./team.html?id=${encodeURIComponent(teamId)}" class="table-entity-link">${teamName}</a>`
        : teamName;

      return `
        <tr style="--team-color: ${color};">
          <td class="font-mono" style="font-weight: 700; color: var(--text-muted);">${formatPosition(res.position)}</td>
          <td>
            <div class="entity-cell">
              <span class="table-avatar table-avatar--sm" aria-hidden="true">${avatarHtml}</span>
              <span>${driverHtml}</span>
              ${fastestBadge}
            </div>
          </td>
          <td class="col-hide-sm" style="color: var(--text-secondary);">${teamHtml}</td>
          <td class="col-num col-hide-sm" style="color: var(--text-muted);">${escapeHtml(res.grid || '-')}</td>
          <td class="col-num col-hide-sm" style="color: var(--text-muted);">${escapeHtml(res.laps || '-')}</td>
          <td class="col-num" style="color: var(--text-secondary);">${timeOrStatus}</td>
          <td class="col-num"><strong>${formatPoints(res.points)}</strong></td>
        </tr>
      `;
    })
    .join('');

  bindImageFallbacks(tbody);

  if (!toggleBtn.dataset.bound) {
    toggleBtn.dataset.bound = '1';
    toggleBtn.addEventListener('click', () => {
      const hidden = wrap.classList.toggle('is-hidden');
      toggleBtn.setAttribute('aria-expanded', String(!hidden));
      toggleBtn.textContent = hidden ? 'Ver resultado completo' : 'Ocultar resultado completo';
    });
  }
}

export function renderLastRace(race) {
  const container = document.getElementById('last-race-container');
  const badge = document.getElementById('season-badge');
  const heroTitle = document.getElementById('hero-race-title');
  const heroMeta = document.getElementById('hero-circuit-meta');

  if (!container) return;

  if (!race || !Array.isArray(race.Results) || !race.Results.length) {
    if (heroTitle) heroTitle.textContent = 'Último Grande Prémio';
    if (heroMeta) heroMeta.textContent = 'Sem resultados disponíveis de momento.';
    renderEmptyState(container, 'Sem dados da última corrida.');
    renderFullLastRaceTable([]);
    return;
  }

  if (badge) badge.textContent = `ÉPOCA ${race.season} : R${race.round}`;
  if (heroTitle) heroTitle.textContent = race.raceName;
  if (heroMeta) {
    const flag = renderFlagSvg(race.Circuit?.Location?.country, 'flag-svg flag-svg--inline');
    heroMeta.innerHTML = `${flag}<span>RONDA ${escapeHtml(race.round)} • ${escapeHtml(race.Circuit.circuitName)} • ${escapeHtml(formatLisbonDate(race.date))}</span>`;
  }

  const top3 = race.Results.slice(0, 3);
  const posLabels = ['P1 : VENCEDOR', 'P2 : PÓDIO', 'P3 : PÓDIO'];

  container.innerHTML = top3
    .map((res, idx) => {
      const color = getTeamColor(res.Constructor?.constructorId);
      const time = escapeHtml(res.Time?.time || res.status || 'N/D');
      const driverId = res.Driver?.driverId || '';
      const driverNum = escapeHtml(res.Driver?.permanentNumber || res.number || '');
      const code = (res.Driver?.code || '').toUpperCase();
      const given = escapeHtml(res.Driver?.givenName || '');
      const family = escapeHtml(res.Driver?.familyName || '');
      const fullName = `${given} ${family}`.trim();
      const teamName = escapeHtml(res.Constructor?.name || '');
      const firstClass = idx === 0 ? 'podium-card--first' : '';

      const imgPriority = idx === 0 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
      const photoHtml = code
        ? `<img
            src="./assets/drivers/${encodeURIComponent(code)}.png"
            alt="${fullName}"
            class="podium-photo"
            ${imgPriority}
            data-hide-on-error="1"
          />`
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

  renderFullLastRaceTable(race.Results);
}

function renderWeekendSchedule(race) {
  const scheduleEl = document.getElementById('next-race-schedule');
  if (!scheduleEl) return;

  if (!race) {
    scheduleEl.innerHTML = '';
    scheduleEl.classList.add('is-hidden');
    return;
  }

  const defs = [
    { key: 'FirstPractice', label: 'TL1' },
    { key: 'SecondPractice', label: 'TL2' },
    { key: 'ThirdPractice', label: 'TL3' },
    { key: 'SprintQualifying', label: 'Quali Sprint' },
    { key: 'Sprint', label: 'Sprint' },
    { key: 'Qualifying', label: 'Qualificação' },
  ];

  const sessions = [];
  for (const def of defs) {
    const slot = race[def.key];
    if (slot?.date) {
      const ts = new Date(`${slot.date}T${slot.time || '12:00:00Z'}`).getTime();
      sessions.push({
        label: def.label,
        date: slot.date,
        time: slot.time || '',
        ts: Number.isNaN(ts) ? 0 : ts,
      });
    }
  }

  if (race.date) {
    const raceTs = new Date(`${race.date}T${race.time || '14:00:00Z'}`).getTime();
    sessions.push({
      label: 'Corrida',
      date: race.date,
      time: race.time || '14:00:00Z',
      ts: Number.isNaN(raceTs) ? 0 : raceTs,
    });
  }

  sessions.sort((a, b) => a.ts - b.ts);

  if (!sessions.length) {
    scheduleEl.classList.add('is-hidden');
    return;
  }

  const now = Date.now();
  const nextIdx = sessions.findIndex((s) => s.ts > now);

  scheduleEl.classList.remove('is-hidden');
  scheduleEl.innerHTML = sessions
    .map((s, idx) => {
      const isNext = idx === nextIdx;
      const isPast = s.ts > 0 && s.ts <= now;
      const cls = isNext ? 'session-chip is-next' : isPast ? 'session-chip is-past' : 'session-chip';

      return `
        <div class="${cls}">
          <span class="session-chip-label">${escapeHtml(s.label)}</span>
          <span class="session-chip-time">${escapeHtml(formatLisbonSessionTime(s.date, s.time))}</span>
        </div>
      `;
    })
    .join('');
}

function renderSeasonFinaleSummary(summary) {
  const finaleEl = document.getElementById('season-finale-summary');
  if (!finaleEl) return;

  const drivers = summary?.drivers || [];
  const constructors = summary?.constructors || [];
  const lastRace = summary?.lastRace || null;

  if (!drivers.length && !constructors.length) {
    finaleEl.innerHTML = '';
    finaleEl.classList.add('is-hidden');
    return;
  }

  const wdc = drivers[0];
  const wcc = constructors[0];
  const runnerUp = drivers[1];

  const wdcTeamList = wdc?.Constructors || [];
  const wdcTeam = wdcTeamList[wdcTeamList.length - 1] || wdcTeamList[0];
  const wdcColor = getTeamColor(wdcTeam?.constructorId);
  const wdcName = wdc
    ? escapeHtml(`${wdc.Driver?.givenName || ''} ${wdc.Driver?.familyName || ''}`.trim())
    : 'N/D';
  const wdcId = wdc?.Driver?.driverId || '';
  const wdcPts = wdc ? formatPoints(wdc.points) : '0';
  const wdcWins = Number(wdc?.wins) || 0;

  const wccColor = getTeamColor(wcc?.Constructor?.constructorId);
  const wccName = wcc ? escapeHtml(wcc.Constructor?.name || 'N/D') : 'N/D';
  const wccId = wcc?.Constructor?.constructorId || '';
  const wccPts = wcc ? formatPoints(wcc.points) : '0';
  const wccWins = Number(wcc?.wins) || 0;

  const totalRounds = Number(lastRace?.round) || '—';
  const titleMargin =
    wdc && runnerUp ? Math.max(0, Number(wdc.points) - Number(runnerUp.points)) : null;

  const top3Html = drivers
    .slice(0, 3)
    .map((entry, idx) => {
      const tList = entry.Constructors || [];
      const team = tList[tList.length - 1] || tList[0];
      const color = getTeamColor(team?.constructorId);
      const name = escapeHtml(
        `${entry.Driver?.givenName || ''} ${entry.Driver?.familyName || ''}`.trim()
      );
      const id = entry.Driver?.driverId || '';
      const link = id
        ? `<a href="./driver.html?id=${encodeURIComponent(id)}" class="table-entity-link"><strong>${name}</strong></a>`
        : `<strong>${name}</strong>`;

      return `
        <div class="finale-top3-row" style="--team-color: ${color};">
          <span class="finale-top3-pos">P${idx + 1}</span>
          <span class="finale-top3-name">${link}</span>
          <span class="finale-top3-pts">${formatPoints(entry.points)} pts</span>
        </div>
      `;
    })
    .join('');

  finaleEl.classList.remove('is-hidden');
  finaleEl.innerHTML = `
    <div class="finale-grid">
      <div class="finale-card" style="--team-color: ${wdcColor};">
        <span class="finale-kicker">Campeão de Pilotos</span>
        <h3 class="finale-title">
          ${wdcId ? `<a href="./driver.html?id=${encodeURIComponent(wdcId)}" class="table-entity-link">${wdcName}</a>` : wdcName}
        </h3>
        <p class="finale-sub">${escapeHtml(wdcTeam?.name || '-')} • ${wdcPts} pts • ${wdcWins} vitórias</p>
      </div>

      <div class="finale-card" style="--team-color: ${wccColor};">
        <span class="finale-kicker">Campeão de Construtores</span>
        <h3 class="finale-title">
          ${wccId ? `<a href="./team.html?id=${encodeURIComponent(wccId)}" class="table-entity-link">${wccName}</a>` : wccName}
        </h3>
        <p class="finale-sub">${wccPts} pts • ${wccWins} vitórias</p>
      </div>

      <div class="finale-card finale-card--top3">
        <span class="finale-kicker">Top 3 Final</span>
        <div class="finale-top3-list">${top3Html}</div>
      </div>
    </div>

    <div class="finale-stats">
      <div class="finale-stat">
        <span class="finale-stat-val">${escapeHtml(String(totalRounds))}</span>
        <span class="finale-stat-label">Grandes Prémios</span>
      </div>
      <div class="finale-stat">
        <span class="finale-stat-val">${wdcWins}</span>
        <span class="finale-stat-label">Vitórias do Campeão</span>
      </div>
      <div class="finale-stat">
        <span class="finale-stat-val">${titleMargin !== null ? `+${formatPoints(titleMargin)} pts` : '—'}</span>
        <span class="finale-stat-label">Margem P1 → P2</span>
      </div>
    </div>
  `;
}

export function renderNextRace(race, seasonSummary = null) {
  const panelEl = document.getElementById('next-race-panel');
  const kickerEl = panelEl?.querySelector('.section-kicker');
  const countdownEl = panelEl?.querySelector('.countdown-grid');
  const finaleEl = document.getElementById('season-finale-summary');
  const nameEl = document.getElementById('next-race-name');
  const metaEl = document.getElementById('next-race-meta');
  const dEl = document.getElementById('cd-days');
  const hEl = document.getElementById('cd-hours');
  const mEl = document.getElementById('cd-mins');
  const sEl = document.getElementById('cd-secs');

  if (!nameEl || !dEl) return;

  if (countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }

  if (!race) {
    const preSeasonTarget = new Date('2027-02-24T07:00:00Z');
    renderWeekendSchedule(null);
    renderSeasonFinaleSummary(seasonSummary);

    if (preSeasonTarget.getTime() > Date.now()) {
      if (kickerEl) kickerEl.textContent = 'Pré-Época 2027';
      nameEl.textContent = 'Testes de Pré-Época : Bahrain';
      if (metaEl) {
        const flag = renderFlagSvg('bahrain', 'flag-svg flag-svg--inline');
        metaEl.innerHTML = `${flag}<span>Bahrain International Circuit (Sakhir) • 24–27 Fev 2027 (07:00 Lisboa)</span>`;
      }
      countdownEl?.classList.remove('is-hidden');

      const tickPreSeason = () => {
        const diff = preSeasonTarget.getTime() - Date.now();
        if (diff <= 0) {
          [dEl, hEl, mEl, sEl].forEach((el) => {
            el.textContent = '00';
          });
          clearInterval(countdownInterval);
          countdownInterval = null;
          return;
        }
        dEl.textContent = String(Math.floor(diff / (1000 * 60 * 60 * 24))).padStart(2, '0');
        hEl.textContent = String(Math.floor((diff / (1000 * 60 * 60)) % 24)).padStart(2, '0');
        mEl.textContent = String(Math.floor((diff / (1000 * 60)) % 60)).padStart(2, '0');
        sEl.textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
      };

      tickPreSeason();
      countdownInterval = setInterval(tickPreSeason, 1000);
      return;
    }

    if (kickerEl) kickerEl.textContent = 'Fim de Época';
    nameEl.textContent = `Época ${DEFAULT_SEASON} Concluída`;
    if (metaEl) metaEl.textContent = 'Todas as corridas programadas da época foram disputadas.';
    countdownEl?.classList.add('is-hidden');
    return;
  }

  if (kickerEl) kickerEl.textContent = 'Próxima Corrida';
  countdownEl?.classList.remove('is-hidden');
  finaleEl?.classList.add('is-hidden');

  const targetDate = new Date(`${race.date}T${race.time || '14:00:00Z'}`);
  const formatted = formatLisbonDateTime(race.date, race.time || '14:00:00Z');
  const circuitId = race.Circuit?.circuitId || '';
  const flag = renderFlagSvg(race.Circuit?.Location?.country, 'flag-svg flag-svg--inline');

  nameEl.textContent = `R${race.round} : ${race.raceName}`;
  if (metaEl) {
    const circuitLink = circuitId
      ? ` <a href="./circuit.html?id=${encodeURIComponent(circuitId)}" class="next-circuit-link">Ver circuito →</a>`
      : '';
    metaEl.innerHTML = `${flag}<span>${escapeHtml(race.Circuit.circuitName)} (${escapeHtml(race.Circuit.Location.locality)}, ${escapeHtml(race.Circuit.Location.country)}) : ${escapeHtml(formatted)} (Lisboa)</span>${circuitLink}`;
  }

  renderWeekendSchedule(race);

  const tick = () => {
    const diff = targetDate.getTime() - Date.now();
    if (diff <= 0) {
      [dEl, hEl, mEl, sEl].forEach((el) => {
        el.textContent = '00';
      });
      clearInterval(countdownInterval);
      countdownInterval = null;
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    dEl.textContent = String(days).padStart(2, '0');
    hEl.textContent = String(hours).padStart(2, '0');
    mEl.textContent = String(mins).padStart(2, '0');
    sEl.textContent = String(secs).padStart(2, '0');
  };

  tick();
  countdownInterval = setInterval(tick, 1000);
}