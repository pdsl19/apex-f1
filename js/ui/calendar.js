import { CANCELLED_ROUNDS_2026, isSprintRace } from '../data/circuits.js';
import { escapeHtml, formatLisbonDate } from './formatters.js';
import { renderFlagSvg } from './flags.js';
import { renderEmptyState } from './states.js';
import { downloadRaceIcs } from './ics.js';

let activeFilter = 'all';
let latestRaces = [];
let latestOnSelectRace = null;
let latestSeason = '2026';

export function renderRaceCalendar(races = [], onSelectRace = null, season = '2026') {
  const container = document.getElementById('race-calendar-container');
  if (!container) return;

  latestRaces = races;
  latestOnSelectRace = onSelectRace;
  latestSeason = String(season);

  const is2026 = latestSeason === '2026';
  const cancelledIds = is2026 ? new Set(CANCELLED_ROUNDS_2026.map((c) => c.circuitId)) : new Set();

  const entries = races
    .filter((race) => !cancelledIds.has((race.Circuit?.circuitId || '').toLowerCase()))
    .map((race) => {
      const timePart = race.time || '14:00:00Z';
      const eventTime = new Date(`${race.date}T${timePart}`).getTime();
      const isPast = !Number.isNaN(eventTime) && eventTime <= Date.now();

      return {
        type: 'race',
        rawRace: race,
        sortDate: eventTime || new Date(race.date).getTime(),
        round: race.round,
        raceName: race.raceName,
        circuitId: race.Circuit?.circuitId || '',
        circuitName: race.Circuit?.circuitName || '',
        country: race.Circuit?.Location?.country || '',
        locality: `${race.Circuit?.Location?.locality || ''}, ${race.Circuit?.Location?.country || ''}`,
        date: race.date,
        isSprint: is2026 ? isSprintRace(race) : Boolean(race?.Sprint && Object.keys(race.Sprint).length > 0),
        isPast,
      };
    });

  const cancelledEntries = is2026
    ? CANCELLED_ROUNDS_2026.map((item) => ({
        type: 'cancelled',
        sortDate: new Date(`${item.date}T14:00:00Z`).getTime(),
        round: item.round,
        circuitId: item.circuitId,
        raceName: item.raceName,
        circuitName: item.circuitName,
        country: item.locality || '',
        locality: item.locality,
        date: item.date,
        reason: item.reason,
        isSprint: false,
        isPast: true,
      }))
    : [];

  const merged = [...entries, ...cancelledEntries].sort((a, b) => a.sortDate - b.sortDate);
  const nextRaceEntry = merged.find((item) => item.type === 'race' && !item.isPast);
  const nextRoundKey = nextRaceEntry ? String(nextRaceEntry.round) : null;

  const filterBar = document.getElementById('calendar-filters');
  if (filterBar) {
    const cancelledBtn = filterBar.querySelector('button[data-cal-filter="cancelled"]');
    if (cancelledBtn) cancelledBtn.classList.toggle('is-hidden', !is2026);
    if (!is2026 && activeFilter === 'cancelled') {
      activeFilter = 'all';
      filterBar.querySelectorAll('button[data-cal-filter]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.calFilter === 'all');
      });
    }

    if (!filterBar.dataset.bound) {
      filterBar.dataset.bound = '1';
      filterBar.querySelectorAll('button[data-cal-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeFilter = btn.dataset.calFilter;
          filterBar.querySelectorAll('button[data-cal-filter]').forEach((b) => {
            b.classList.toggle('is-active', b.dataset.calFilter === activeFilter);
          });
          renderRaceCalendar(latestRaces, latestOnSelectRace, latestSeason);
        });
      });
    }
  }

  const filtered = merged.filter((item) => {
    if (activeFilter === 'sprint') return item.isSprint;
    if (activeFilter === 'upcoming') return item.type === 'race' && !item.isPast;
    if (activeFilter === 'cancelled') return item.type === 'cancelled';
    return true;
  });

  if (!filtered.length) {
    container.classList.remove('calendar-grid');
    renderEmptyState(container, 'Nenhuma corrida corresponde ao filtro selecionado.');
    return;
  }

  container.classList.add('calendar-grid');

  container.innerHTML = filtered
    .map((item) => {
      const roundLabel = escapeHtml(item.type === 'cancelled' ? item.round : `R${item.round}`);
      const watermark = escapeHtml(
        item.type === 'cancelled' ? 'XX' : String(item.round).padStart(2, '0')
      );
      const raceName = escapeHtml(item.raceName);
      const circuitName = escapeHtml(item.circuitName);
      const locality = escapeHtml(item.locality);
      const dateStr = escapeHtml(formatLisbonDate(item.date));
      const rawDate = escapeHtml(item.date);
      const flagHtml = renderFlagSvg(item.country || item.locality);

      if (item.type === 'cancelled') {
        return `
          <article class="panel calendar-card calendar-card--cancelled">
            <span class="calendar-card-watermark" aria-hidden="true">${watermark}</span>
            <div class="calendar-card-top">
              <span class="round-tag">${roundLabel}</span>
              <div class="calendar-card-badges">
                <span class="badge badge-cancelled">Cancelado</span>
              </div>
            </div>
            <div class="calendar-card-body">
              <div class="calendar-card-location">
                ${flagHtml}
                <span>${locality}</span>
              </div>
              <h2 class="calendar-card-title">${raceName}</h2>
              <p class="calendar-card-circuit">${circuitName}</p>
              <p class="calendar-card-reason">${escapeHtml(item.reason)}</p>
            </div>
            <div class="calendar-card-footer">
              <span class="race-date">${dateStr}</span>
            </div>
          </article>
        `;
      }

      const isNext = nextRoundKey !== null && String(item.round) === nextRoundKey;
      const cardMod = isNext
        ? 'calendar-card--next'
        : item.isPast
        ? 'calendar-card--past'
        : '';

      const sprintBadge = item.isSprint ? `<span class="badge badge-sprint">Sprint</span>` : '';
      const statusBadge = isNext
        ? `<span class="badge badge-next">Seguinte</span>`
        : item.isPast
        ? `<span class="badge badge-done">Concluída</span>`
        : `<span class="badge badge-upcoming">Próxima</span>`;

      const circuitLink = item.circuitId
        ? `<a href="./circuit.html?id=${encodeURIComponent(item.circuitId)}" class="btn btn-secondary btn-sm">Circuito</a>`
        : '';

      const icsAction = !item.isPast
        ? `<button type="button" data-download-ics="${escapeHtml(item.round)}" class="btn btn-secondary btn-sm">Calendário .ics</button>`
        : '';

      const resultsAction = item.isPast
        ? `<a href="./race.html?round=${encodeURIComponent(item.round)}" class="btn btn-secondary btn-sm">Resultados</a>`
        : '';

      const telemetryAction = item.isPast
        ? `<button type="button" data-open-telemetry="${escapeHtml(item.country)}" data-race-date="${rawDate}" class="btn btn-primary btn-sm">Telemetria</button>`
        : '';

      return `
        <article class="panel calendar-card ${cardMod}">
          <span class="calendar-card-watermark" aria-hidden="true">${watermark}</span>
          <div class="calendar-card-top">
            <span class="round-tag">${roundLabel}</span>
            <div class="calendar-card-badges">
              ${sprintBadge}
              ${statusBadge}
            </div>
          </div>

          <div class="calendar-card-body">
            <div class="calendar-card-location">
              ${flagHtml}
              <span>${locality}</span>
            </div>
            <h2 class="calendar-card-title">${raceName}</h2>
            <p class="calendar-card-circuit">${circuitName}</p>
          </div>

          <div class="calendar-card-footer">
            <span class="race-date">${dateStr}</span>
            <div class="calendar-card-actions">
              ${circuitLink}
              ${resultsAction}
              ${icsAction}
              ${telemetryAction}
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  container.querySelectorAll('button[data-download-ics]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = filtered.find(
        (it) => it.type === 'race' && String(it.round) === String(btn.dataset.downloadIcs)
      );
      if (found?.rawRace) {
        downloadRaceIcs(found.rawRace);
      }
    });
  });

  if (typeof onSelectRace === 'function') {
    container.querySelectorAll('button[data-open-telemetry]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onSelectRace({
          country: btn.dataset.openTelemetry,
          date: btn.dataset.raceDate,
        });
      });
    });
  }
}