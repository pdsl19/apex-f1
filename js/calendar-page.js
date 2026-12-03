import { getSeasonSchedule } from './api/jolpica.js';
import { formatLisbonClock } from './ui/formatters.js';
import { renderSkeleton, renderErrorState } from './ui/states.js';
import { renderRaceCalendar } from './ui/calendar.js';
import { initNavbarUX } from './motion/animations.js';
import { initCommandPalette } from './ui/command-palette.js';

let currentSchedule = [];

function hasDataChanged(prev, next) {
  try {
    return JSON.stringify(prev) !== JSON.stringify(next);
  } catch {
    return true;
  }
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

function handleOpenTelemetry({ country, date }) {
  const params = new URLSearchParams();
  if (date) params.set('date', date);
  if (country) params.set('country', country);
  window.location.href = `./telemetry.html?${params.toString()}`;
}

async function loadCalendar(forceRefresh = false) {
  const calendarEl = document.getElementById('race-calendar-container');
  renderSkeleton(calendarEl, 8, 60);

  try {
    const races = await getSeasonSchedule({
      forceRefresh,
      onRevalidate: (fresh) => {
        if (hasDataChanged(currentSchedule, fresh)) {
          currentSchedule = fresh;
          renderRaceCalendar(fresh, handleOpenTelemetry);
        }
      },
    });

    currentSchedule = races;
    renderRaceCalendar(races, handleOpenTelemetry);
  } catch {
    renderErrorState(calendarEl, 'Não foi possível carregar o calendário de 2026.', () =>
      loadCalendar(true)
    );
  }
}

startLisbonClock();
initNavbarUX();
initCommandPalette();
loadCalendar();