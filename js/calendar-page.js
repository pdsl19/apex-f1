import { getSeasonSchedule } from './api/jolpica.js';
import { formatLisbonClock } from './ui/formatters.js';
import { renderSkeleton, renderErrorState } from './ui/states.js';
import { renderRaceCalendar } from './ui/calendar.js';
import { initNavbarUX } from './motion/animations.js';
import { initCommandPalette } from './ui/command-palette.js';
import { SCHEDULE_2027_FALLBACK } from './data/circuits.js';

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
      document.title = `Calendário ${activeSeason} : APEX F1`;

      loadCalendar();
    });
  });
}

async function loadCalendar(forceRefresh = false) {
  const seasonToLoad = activeSeason;
  const calendarEl = document.getElementById('race-calendar-container');
  renderSkeleton(calendarEl, 8, 60);

  try {
    const apiRaces = await getSeasonSchedule({
      season: seasonToLoad,
      forceRefresh,
      onRevalidate: (fresh) => {
        const resolved = fresh?.length ? fresh : seasonToLoad === '2027' ? SCHEDULE_2027_FALLBACK : [];
        if (seasonToLoad === activeSeason && hasDataChanged(currentSchedule, resolved)) {
          currentSchedule = resolved;
          renderRaceCalendar(resolved, handleOpenTelemetry, seasonToLoad);
        }
      },
    });

    if (seasonToLoad !== activeSeason) return;
    const races = apiRaces?.length ? apiRaces : seasonToLoad === '2027' ? SCHEDULE_2027_FALLBACK : [];
    currentSchedule = races;
    renderRaceCalendar(races, handleOpenTelemetry, seasonToLoad);
  } catch {
    if (seasonToLoad !== activeSeason) return;
    if (seasonToLoad === '2027') {
      currentSchedule = SCHEDULE_2027_FALLBACK;
      renderRaceCalendar(SCHEDULE_2027_FALLBACK, handleOpenTelemetry, seasonToLoad);
      return;
    }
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