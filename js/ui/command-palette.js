import { CIRCUITS_DB } from '../data/circuits.js';
import { escapeHtml } from './formatters.js';

const SECTION_COMMANDS = [
  { label: '01 Último GP e Pódio', tag: 'Secção', action: { type: 'section', target: '#hero' } },
  { label: '02 Telemetria e Comparador', tag: 'Secção', action: { type: 'section', target: '#telemetry' } },
  { label: '03 Calendário 2026', tag: 'Secção', action: { type: 'section', target: '#calendar' } },
  { label: '04 Classificação do Campeonato', tag: 'Secção', action: { type: 'section', target: '#standings' } },
];

export function initCommandPalette({ onNavigateSection, onOpen, onClose } = {}) {
  const backdrop = document.getElementById('cmd-backdrop');
  const dialog = backdrop?.querySelector('.cmd-dialog');
  const input = document.getElementById('cmd-input');
  const listEl = document.getElementById('cmd-list');
  const triggerBtn = document.getElementById('cmd-trigger-btn');

  if (!backdrop || !dialog || !input || !listEl) return;

  const circuitCommands = Object.entries(CIRCUITS_DB)
    .filter(([id]) => id !== 'madrid')
    .map(([id, info]) => ({
      label: `${info.name} (${info.locality})`,
      tag: 'Circuito',
      action: { type: 'url', target: `./circuit.html?id=${encodeURIComponent(id)}` },
    }));

  const allCommands = [...SECTION_COMMANDS, ...circuitCommands];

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
    if (!cmd) return;
    close();
    if (cmd.action.type === 'section') {
      onNavigateSection?.(cmd.action.target);
    } else {
      window.location.href = cmd.action.target;
    }
  };

  const renderList = (query = '') => {
    const q = query.trim().toLowerCase();
    const matches = q
      ? allCommands.filter(
          (c) => c.label.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q)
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

  const open = () => {
    lastFocused = document.activeElement;
    backdrop.classList.remove('is-hidden');
    onOpen?.();
    renderList('');
    input.focus();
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

    // Mantém o foco preso dentro do modal (Tab / Shift+Tab)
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