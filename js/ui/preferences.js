const PREFS_KEY = 'apex-f1-prefs';

const DEFAULT_PREFS = {
  lightMode: false,
  highContrast: false,
  largeText: false,
  reducedMotion: false,
};

let initialized = false;

export function getPreferences() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return { ...DEFAULT_PREFS, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePreferences(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignora erros em modo privado
  }
}

export function applyPreferences(prefs = getPreferences()) {
  const root = document.documentElement;
  root.classList.toggle('pref-light-mode', Boolean(prefs.lightMode));
  root.classList.toggle('pref-high-contrast', Boolean(prefs.highContrast));
  root.classList.toggle('pref-large-text', Boolean(prefs.largeText));
  root.classList.toggle('pref-reduced-motion', Boolean(prefs.reducedMotion));
}

export function showToast(message) {
  if (!message) return;

  let region = document.getElementById('toast-region');
  if (!region) {
    region = document.createElement('div');
    region.id = 'toast-region';
    region.className = 'toast-region';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    document.body.appendChild(region);
  }

  const toast = document.createElement('div');
  toast.className = 'toast-item';
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  region.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('is-visible'));

  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 220);
  }, 2600);
}

function buildModal() {
  let overlay = document.getElementById('prefs-modal');
  if (overlay) return overlay;

  overlay = document.createElement('div');
  overlay.id = 'prefs-modal';
  overlay.className = 'prefs-overlay is-hidden';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'prefs-modal-title');

  overlay.innerHTML = `
    <div class="panel prefs-dialog">
      <div class="prefs-header">
        <div>
          <span class="section-kicker">Acessibilidade &amp; Ajuda</span>
          <h2 id="prefs-modal-title" class="prefs-title">Preferências e Guia Rápido</h2>
        </div>
        <button type="button" class="prefs-close" data-prefs-close aria-label="Fechar janela">✕</button>
      </div>

      <div class="prefs-section">
        <h3 class="prefs-section-title">Acessibilidade Visual</h3>
        <div class="prefs-toggles">
          <label class="prefs-toggle-row">
            <span>
              <strong>Modo Claro</strong>
              <small>Alterna entre o tema escuro F1 Carbon e o tema claro editorial.</small>
            </span>
            <input type="checkbox" id="pref-light-mode" />
          </label>

          <label class="prefs-toggle-row">
            <span>
              <strong>Alto Contraste</strong>
              <small>Reforça bordas, textos secundários e foco de teclado.</small>
            </span>
            <input type="checkbox" id="pref-high-contrast" />
          </label>

          <label class="prefs-toggle-row">
            <span>
              <strong>Texto Ampliado</strong>
              <small>Aumenta a escala base de leitura em toda a aplicação.</small>
            </span>
            <input type="checkbox" id="pref-large-text" />
          </label>

          <label class="prefs-toggle-row">
            <span>
              <strong>Reduzir Animações</strong>
              <small>Desativa transições e movimentos de interface.</small>
            </span>
            <input type="checkbox" id="pref-reduced-motion" />
          </label>
        </div>
        <button type="button" id="pref-reset-btn" class="btn btn-secondary btn-sm">Repor predefinições</button>
      </div>

      <div class="prefs-section">
        <h3 class="prefs-section-title">Atalhos de Teclado</h3>
        <ul class="prefs-list">
          <li><kbd>Ctrl+K</kbd> <span>Abrir pesquisa rápida de pilotos, equipas e circuitos</span></li>
          <li><kbd>←</kbd> <kbd>→</kbd> <span>Alternar entre separadores (tabs)</span></li>
          <li><kbd>Esc</kbd> <span>Fechar janelas e menus abertos</span></li>
        </ul>
      </div>

      <div class="prefs-section">
        <h3 class="prefs-section-title">Glossário F1</h3>
        <dl class="prefs-glossary">
          <div><dt>VMR</dt><dd>Volta Mais Rápida registada na corrida.</dd></div>
          <div><dt>Stint</dt><dd>Sequência de voltas feitas com o mesmo jogo de pneus.</dd></div>
          <div><dt>Outliers (&gt;107%)</dt><dd>Voltas lentas (boxes ou Safety Car) ocultadas para não distorcer o ritmo médio.</dd></div>
          <div><dt>S1 / S2 / S3</dt><dd>Os três setores cronometrados que compõem uma volta.</dd></div>
        </dl>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  return overlay;
}

export function initPreferences() {
  applyPreferences();
  if (initialized) return;
  initialized = true;

  const navActions = document.querySelector('.nav-actions');
  if (!navActions || document.getElementById('prefs-trigger-btn')) return;

  const btn = document.createElement('button');
  btn.id = 'prefs-trigger-btn';
  btn.type = 'button';
  btn.className = 'cmd-trigger';
  btn.setAttribute('aria-label', 'Acessibilidade e Ajuda');
  btn.setAttribute('title', 'Acessibilidade e Ajuda');
  btn.innerHTML = `
    <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path stroke-linecap="round" stroke-linejoin="round" d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5m0 3h.01" />
    </svg>
  `;

  const cmdBtn = document.getElementById('cmd-trigger-btn');
  if (cmdBtn) {
    cmdBtn.insertAdjacentElement('afterend', btn);
  } else {
    navActions.prepend(btn);
  }

  const overlay = buildModal();
  const chkLight = overlay.querySelector('#pref-light-mode');
  const chkContrast = overlay.querySelector('#pref-high-contrast');
  const chkText = overlay.querySelector('#pref-large-text');
  const chkMotion = overlay.querySelector('#pref-reduced-motion');
  const resetBtn = overlay.querySelector('#pref-reset-btn');

  const syncInputs = () => {
    const prefs = getPreferences();
    if (chkLight) chkLight.checked = prefs.lightMode;
    if (chkContrast) chkContrast.checked = prefs.highContrast;
    if (chkText) chkText.checked = prefs.largeText;
    if (chkMotion) chkMotion.checked = prefs.reducedMotion;
  };

  const openModal = () => {
    syncInputs();
    overlay.classList.remove('is-hidden');
    overlay.querySelector('[data-prefs-close]')?.focus();
  };

  const closeModal = () => {
    overlay.classList.add('is-hidden');
    btn.focus();
  };

  const updatePref = (key, value) => {
    const next = { ...getPreferences(), [key]: value };
    savePreferences(next);
    applyPreferences(next);
  };

  btn.addEventListener('click', openModal);
  overlay.querySelector('[data-prefs-close]')?.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.classList.contains('is-hidden')) {
      closeModal();
    }
  });

  chkLight?.addEventListener('change', (e) => updatePref('lightMode', e.target.checked));
  chkLight?.addEventListener('change', (e) => updatePref('lightMode', e.target.checked));
  chkContrast?.addEventListener('change', (e) => updatePref('highContrast', e.target.checked));
  chkText?.addEventListener('change', (e) => updatePref('largeText', e.target.checked));
  chkMotion?.addEventListener('change', (e) => updatePref('reducedMotion', e.target.checked));

  resetBtn?.addEventListener('click', () => {
    savePreferences(DEFAULT_PREFS);
    applyPreferences(DEFAULT_PREFS);
    syncInputs();
    showToast('Preferências repostas para o padrão');
  });
}