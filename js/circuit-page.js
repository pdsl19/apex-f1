import { getCircuitInfo } from './data/circuits.js';
import { fetchRealTrackPath } from './api/tracks.js';
import { formatLisbonClock } from './ui/formatters.js';
import { initCommandPalette } from './ui/command-palette.js';

function initMobileMenu() {
  const btn = document.getElementById('mobile-menu-btn');
  const menu = document.getElementById('mobile-menu');
  if (!btn || !menu) return;

  btn.addEventListener('click', () => {
    const isOpen = !menu.classList.toggle('is-hidden');
    btn.setAttribute('aria-expanded', String(isOpen));
  });
}


import { renderErrorState } from './ui/states.js';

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

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function initCircuitPage() {
  startLisbonClock();
  initMobileMenu();
  initCommandPalette();
  initMobileMenu();
  initCommandPalette();

  const params = new URLSearchParams(window.location.search);
  const circuitId = (params.get('id') || 'vegas').toLowerCase();
  const info = getCircuitInfo(circuitId);

  document.title = `${info.name} : APEX F1`;
  document.getElementById('circuit-name').textContent = info.name;
  document.getElementById('circuit-location').textContent = `${info.locality}, ${info.country}`;
  document.getElementById('spec-length').textContent = info.length;
  document.getElementById('spec-laps').textContent = info.laps;
  document.getElementById('spec-corners').textContent = info.corners;
  document.getElementById('spec-drs').textContent = info.drsZones;
  document.getElementById('spec-record').textContent = info.lapRecord;

  const stage = document.getElementById('circuit-map-stage');
  const ghost = document.getElementById('track-ghost');
  const glow = document.getElementById('track-glow');
  const main = document.getElementById('track-main');
  const replayBtn = document.getElementById('replay-trace-btn');

  const playTrackDraw = () => {
    if (!main || !main.getAttribute('d')) return;
    const len = main.getTotalLength();

    if (prefersReducedMotion() || typeof gsap === 'undefined') {
      [glow, main].forEach((p) => {
        p.style.strokeDasharray = 'none';
        p.style.strokeDashoffset = '0';
      });
      return;
    }

    [glow, main].forEach((p) => {
      p.style.strokeDasharray = String(len);
      p.style.strokeDashoffset = String(len);
    });

    gsap.killTweensOf([glow, main]);
    gsap.to([glow, main], {
      strokeDashoffset: 0,
      duration: 2.1,
      ease: 'power2.inOut',
    });
  };

  const loadTrack = async () => {
    const path = await fetchRealTrackPath(circuitId);
    if (!path) {
      renderErrorState(stage, 'Não foi possível carregar o traçado deste circuito.', () =>
        window.location.reload()
      );
      return;
    }
    [ghost, glow, main].forEach((p) => p.setAttribute('d', path));
    playTrackDraw();
  };

  replayBtn?.addEventListener('click', playTrackDraw);
  loadTrack();
}

initCircuitPage();