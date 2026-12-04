import { CIRCUITS_DB } from '../data/circuits.js';
import { getDriverStandings, getConstructorStandings } from '../api/jolpica.js';
import { escapeHtml } from './formatters.js';
import { initPreferences } from './preferences.js';

const PAGE_COMMANDS = [
  { label: 'Início : Último GP e Resumo', tag: 'Página', url: './index.html' },
  { label: 'Grelha 2026 : Equipas e Pilotos', tag: 'Página', url: './grid.html' },
  { label: 'Calendário 2026', tag: 'Página', url: './calendar.html' },
  { label: 'Classificação e Evolução', tag: 'Página', url: './standings.html' },
  { label: 'Telemetria e Comparador', tag: 'Página', url: './telemetry.html' },
];

function ensurePaletteMarkup() {
  let backdrop = document.getElementById('cmd-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'cmd-backdrop';
    backdrop.className = 'cmd-backdrop is-hidden';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Navegação rápida');
    backdrop.innerHTML = `
      <div class="cmd-dialog">
        <input
          id="cmd-input"
          type="search"
          class="cmd-input"
          placeholder="Pesquisar página, piloto, equipa ou circuito (ex: Leclerc, Ferrari, Monza)..."
          autocomplete="off"
        />
        <div id="cmd-list" class="cmd-list" data-lenis-prevent></div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }
  return backdrop;
}

export function initCommandPalette({ onOpen, onClose } = {}) {
  initPreferences();
  const backdrop = ensurePaletteMarkup();
  const dialog = backdrop.querySelector('.cmd-dialog');
  const input = document.getElementById('cmd-input');
  const listEl = document.getElementById('cmd-list');
  const triggerBtn = document.getElementById('cmd-trigger-btn');

  if (!dialog || !input || !listEl) return;

  const circuitCommands = Object.entries(CIRCUITS_DB)
    .filter(([id]) => id !== 'madrid')
    .map(([id, info]) => ({
      label: `${info.name} (${info.locality})`,
      tag: 'Circuito',
      url: `./circuit.html?id=${encodeURIComponent(id)}`,
    }));

  let dynamicCommands = [];
  let dynamicLoaded = false;
  let dynamicLoading = false;

  const getAllCommands = () => [...PAGE_COMMANDS, ...dynamicCommands, ...circuitCommands];

  let visibleMatches = [];
  let activeIndex = 0;
  let lastFocused = null;

  const isOpen = () => !backdrop.classList.contains('is-hidden');

  const updateActiveItem = () => {
    const items = listEl.querySelectorAll('.cmd-item');
    items.forEach((btn, idx) => {
      const active = idx === activeIndex;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
      if (active) {
        btn.scrollIntoView({ block: 'nearest' });
      }
    });
  };

  const close = () => {
    if (!isOpen()) return;
    backdrop.classList.add('is-hidden');
    input.value = '';
    onClose?.();
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
    lastFocused = null;
  };

  const executeCommand = (cmd) => {
    if (!cmd?.url) return;
    close();
    window.location.href = cmd.url;
  };

  const renderList = (query = '') => {
    const q = query.trim().toLowerCase();
    const allCommands = getAllCommands();
    const matches = q
      ? allCommands.filter(
          (c) =>
            c.label.toLowerCase().includes(q) ||
            c.tag.toLowerCase().includes(q) ||
            (c.keywords && c.keywords.toLowerCase().includes(q))
        )
      : allCommands;

    visibleMatches = matches.slice(0, 12);
    activeIndex = 0;

    if (!visibleMatches.length) {
      listEl.innerHTML = `<div class="state-box">Sem resultados para "${escapeHtml(query)}".</div>`;
      return;
    }

    listEl.innerHTML = visibleMatches
      .map(
        (cmd, idx) => `
          <button
            type="button"
            role="option"
            aria-selected="${idx === 0 ? 'true' : 'false'}"
            class="cmd-item ${idx === 0 ? 'is-active' : ''}"
            data-cmd-idx="${idx}"
          >
            <span>${escapeHtml(cmd.label)}</span>
            <span class="cmd-item-tag">${escapeHtml(cmd.tag)}</span>
          </button>
        `
      )
      .join('');

    listEl.querySelectorAll('.cmd-item').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        activeIndex = Number(btn.dataset.cmdIdx);
        updateActiveItem();
      });
      btn.addEventListener('click', () => {
        executeCommand(visibleMatches[Number(btn.dataset.cmdIdx)]);
      });
    });
  };

  const loadDynamicEntities = async () => {
    if (dynamicLoaded || dynamicLoading) return;
    dynamicLoading = true;

    try {
      const [driversRes, constructorsRes] = await Promise.allSettled([
        getDriverStandings(),
        getConstructorStandings(),
      ]);

      const drivers = driversRes.status === 'fulfilled' ? driversRes.value : [];
      const constructors = constructorsRes.status === 'fulfilled' ? constructorsRes.value : [];

      const driverCommands = drivers
        .filter((entry) => entry?.Driver?.driverId)
        .map((entry) => {
          const d = entry.Driver;
          const teamList = entry.Constructors || [];
          const team = teamList[teamList.length - 1] || teamList[0];
          const fullName = `${d.givenName || ''} ${d.familyName || ''}`.trim();
          const code = (d.code || '').toUpperCase();
          return {
            label: code ? `${fullName} (${code})` : fullName,
            tag: 'Piloto',
            keywords: `${code} ${team?.name || ''}`,
            url: `./driver.html?id=${encodeURIComponent(d.driverId)}`,
          };
        });

      const teamCommands = constructors
        .filter((entry) => entry?.Constructor?.constructorId)
        .map((entry) => {
          const c = entry.Constructor;
          return {
            label: c.name || c.constructorId,
            tag: 'Equipa',
            keywords: c.constructorId,
            url: `./team.html?id=${encodeURIComponent(c.constructorId)}`,
          };
        });

      dynamicCommands = [...driverCommands, ...teamCommands];
      dynamicLoaded = true;

      if (isOpen()) {
        renderList(input.value);
      }
    } finally {
      dynamicLoading = false;
    }
  };

  const open = () => {
    lastFocused = document.activeElement;
    backdrop.classList.remove('is-hidden');
    onOpen?.();
    renderList('');
    input.focus();
    loadDynamicEntities();
  };

  triggerBtn?.addEventListener('click', open);
  input.addEventListener('input', (e) => renderList(e.target.value));

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (isOpen()) {
        close();
      } else {
        open();
      }
      return;
    }

    if (!isOpen()) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }

    if (e.key === 'ArrowDown' && visibleMatches.length) {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % visibleMatches.length;
      updateActiveItem();
      return;
    }

    if (e.key === 'ArrowUp' && visibleMatches.length) {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + visibleMatches.length) % visibleMatches.length;
      updateActiveItem();
      return;
    }

    if (e.key === 'Enter' && visibleMatches.length) {
      e.preventDefault();
      executeCommand(visibleMatches[activeIndex]);
      return;
    }

    if (e.key === 'Tab') {
      const focusables = Array.from(dialog.querySelectorAll('input, button:not([disabled])'));
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
}