import { getSeasonSchedule } from './api/jolpica.js';
import { formatLisbonClock } from './ui/formatters.js';
import { renderSkeleton, renderErrorState } from './ui/states.js';
import { renderRaceCalendar } from './ui/calendar.js';
import { initNavbarUX } from './motion/animations.js';
import { initCommandPalette } from './ui/command-palette.js';

let currentSchedule = [];
let activeSeason = '2027';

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

function bindSeasonToggle() {
  const toggleEl = document.getElementById('calendar-season-toggle');
  if (!toggleEl || toggleEl.dataset.bound) return;
  toggleEl.dataset.bound = '1';

  toggleEl.querySelectorAll('button[data-season]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextSeason = btn.dataset.season;
      if (!nextSeason || nextSeason === activeSeason) return;

      activeSeason = nextSeason;
      toggleEl.querySelectorAll('button[data-season]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.season === activeSeason);
      });

      const kicker = document.getElementById('calendar-kicker');
      if (kicker) kicker.textContent = `Race Schedule ${activeSeason}`;

      loadCalendar();
    });
  });
}

async function loadCalendar(forceRefresh = false) {
  const seasonToLoad = activeSeason;
  const calendarEl = document.getElementById('race-calendar-container');
  renderSkeleton(calendarEl, 8, 60);

  try {
    const races = await getSeasonSchedule({
      season: seasonToLoad,
      forceRefresh,
      onRevalidate: (fresh) => {
        if (seasonToLoad === activeSeason && hasDataChanged(currentSchedule, fresh)) {
          currentSchedule = fresh;
          renderRaceCalendar(fresh, handleOpenTelemetry, seasonToLoad);
        }
      },
    });

    if (seasonToLoad !== activeSeason) return;
    currentSchedule = races;
    renderRaceCalendar(races, handleOpenTelemetry, seasonToLoad);
  } catch {
    if (seasonToLoad !== activeSeason) return;
    renderErrorState(calendarEl, `Não foi possível carregar o calendário de ${seasonToLoad}.`, () =>
      loadCalendar(true)
    );
  }
}

startLisbonClock();
initNavbarUX();
initCommandPalette();
bindSeasonToggle();
loadCalendar();