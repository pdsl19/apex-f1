/**
 * Utilitarios de acessibilidade WAI-ARIA:
 * - Navegacao por teclado (Setas, Home, End) em grupos role="tablist"
 * - Descricoes textuais dinamicas para graficos <canvas> (leitores de ecra)
 */

export function initAccessibleTabs(root = document) {
    const tablists = root.querySelectorAll('[role="tablist"]');
  
    tablists.forEach((tablist) => {
      if (tablist.dataset.a11yBound === '1') return;
      tablist.dataset.a11yBound = '1';
  
      const getTabs = () => Array.from(tablist.querySelectorAll('[role="tab"]'));
  
      const syncTabIndex = () => {
        const tabs = getTabs();
        tabs.forEach((tab) => {
          const selected = tab.getAttribute('aria-selected') === 'true';
          tab.setAttribute('tabindex', selected ? '0' : '-1');
        });
      };
  
      syncTabIndex();
  
      tablist.addEventListener('click', () => {
        queueMicrotask(syncTabIndex);
      });
  
      tablist.addEventListener('keydown', (e) => {
        const tabs = getTabs();
        if (!tabs.length) return;
  
        const currentIdx = tabs.indexOf(document.activeElement);
        if (currentIdx === -1) return;
  
        let nextIdx = currentIdx;
        if (e.key === 'ArrowRight') {
          nextIdx = (currentIdx + 1) % tabs.length;
        } else if (e.key === 'ArrowLeft') {
          nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
        } else if (e.key === 'Home') {
          nextIdx = 0;
        } else if (e.key === 'End') {
          nextIdx = tabs.length - 1;
        } else {
          return;
        }
  
        e.preventDefault();
        const target = tabs[nextIdx];
        target.click();
        target.focus();
        syncTabIndex();
      });
    });
  }
  
  export function updateChartA11y(canvas, summaryText) {
    if (!canvas || !summaryText) return;
  
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', summaryText);
  
    const summaryId = `${canvas.id || 'chart'}-sr-summary`;
    let srEl = document.getElementById(summaryId);
  
    if (!srEl) {
      srEl = document.createElement('p');
      srEl.id = summaryId;
      srEl.className = 'sr-only';
      srEl.setAttribute('aria-live', 'polite');
      canvas.insertAdjacentElement('afterend', srEl);
    }
  
    srEl.textContent = summaryText;
  }