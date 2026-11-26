import { CANCELLED_ROUNDS_2026, isSprintRace } from '../data/circuits.js';
import { escapeHtml, formatLisbonDate } from './formatters.js';
import { renderEmptyState } from './states.js';
import { downloadRaceIcs } from './ics.js';
let activeFilter = 'all';

export function renderRaceCalendar(races = [], onSelectRace = null) {
  const container = document.getElementById('race-calendar-container');
  if (!container) return;

  const cancelledIds = new Set(CANCELLED_ROUNDS_2026.map((c) => c.circuitId));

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
        isSprint: isSprintRace(race),
        isPast,
      };
  });

  const cancelledEntries = CANCELLED_ROUNDS_2026.map((item) => ({
    type: 'cancelled',
    sortDate: new Date(`${item.date}T14:00:00Z`).getTime(),
    round: item.round,
    circuitId: item.circuitId,
    raceName: item.raceName,
    circuitName: item.circuitName,
    country: '',
    locality: item.locality,
    date: item.date,
    reason: item.reason,
    isSprint: false,
    isPast: true,
  }));

  const merged = [...entries, ...cancelledEntries].sort((a, b) => a.sortDate - b.sortDate);

  const filterBar = document.getElementById('calendar-filters');
  if (filterBar && !filterBar.dataset.bound) {
    filterBar.dataset.bound = '1';
    filterBar.querySelectorAll('button[data-cal-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.calFilter;
        filterBar.querySelectorAll('button[data-cal-filter]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.calFilter === activeFilter);
        });
        renderRaceCalendar(races, onSelectRace);
      });
    });
  }

  const filtered = merged.filter((item) => {
    if (activeFilter === 'sprint') return item.isSprint;
    if (activeFilter === 'upcoming') return item.type === 'race' && !item.isPast;
    if (activeFilter === 'cancelled') return item.type === 'cancelled';
    return true;
  });

  if (!filtered.length) {
    renderEmptyState(container, 'Nenhuma corrida corresponde ao filtro selecionado.');
    return;
  }

  container.innerHTML = filtered
    .map((item) => {
      const roundLabel = escapeHtml(item.type === 'cancelled' ? item.round : `R${item.round}`);
      const raceName = escapeHtml(item.raceName);
      const circuitName = escapeHtml(item.circuitName);
      const locality = escapeHtml(item.locality);
      const dateStr = escapeHtml(formatLisbonDate(item.date));
      const rawDate = escapeHtml(item.date);

      if (item.type === 'cancelled') {
        return `
          <article class="calendar-row calendar-row--cancelled">
            <div class="calendar-row-main">
              <span class="round-tag">${roundLabel}</span>
              <div>
                <div class="race-title-line">
                  <span class="race-name">${raceName}</span>
                  <span class="badge badge-cancelled">Cancelado</span>
                </div>
                <p class="race-sub">${circuitName} • ${escapeHtml(item.reason)}</p>
              </div>
            </div>
            <div class="calendar-row-actions">
              <span class="race-date">${dateStr}</span>
            </div>
          </article>
        `;
      }

      const sprintBadge = item.isSprint ? `<span class="badge badge-sprint">Sprint</span>` : '';
      const statusBadge = item.isPast
        ? `<span class="badge badge-done">Concluída</span>`
        : `<span class="badge badge-upcoming">Próxima</span>`;

      const circuitLink = item.circuitId
        ? `<a href="./circuit.html?id=${encodeURIComponent(item.circuitId)}" class="btn btn-secondary btn-sm">Circuito</a>`
        : '';

      const icsAction = !item.isPast
        ? `<button type="button" data-download-ics="${escapeHtml(item.round)}" class="btn btn-secondary btn-sm">Calendário .ics</button>`
        : '';

      const telemetryAction = item.isPast
        ? `<button type="button" data-open-telemetry="${escapeHtml(item.country)}" data-race-date="${rawDate}" class="btn btn-primary btn-sm">Ver Telemetria</button>`
        : '';

      return `
        <article class="calendar-row">
          <div class="calendar-row-main">
            <span class="round-tag">${roundLabel}</span>
            <div>
              <div class="race-title-line">
                <span class="race-name">${raceName}</span>
                ${sprintBadge}
                ${statusBadge}
              </div>
              <p class="race-sub">${circuitName} (${locality})</p>
            </div>
          </div>
          <div class="calendar-row-actions">
            ${circuitLink}
            ${icsAction}
            ${telemetryAction}
            <span class="race-date">${dateStr}</span>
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