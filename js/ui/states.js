/**
 * Helpers para os 4 estados de cada vista de dados:
 * carregamento (skeleton), vazio, erro (com botão "Tentar de novo") e sucesso.
 */

export function renderSkeleton(container, rows = 4, heightPx = 44) {
    if (!container) return;
    const items = Array.from({ length: rows })
      .map(
        () =>
          `<div class="skeleton-box" style="height: ${heightPx}px; width: 100%;" aria-hidden="true"></div>`
      )
      .join('');
  
    container.innerHTML = `<div style="display: flex; flex-direction: column; gap: 10px; padding: 16px;" aria-busy="true">${items}</div>`;
  }
  
  import { escapeHtml } from './formatters.js';

  export function renderEmptyState(container, message = 'Sem dados disponíveis para esta seleção.') {
    if (!container) return;
    container.innerHTML = `
      <div class="state-box" role="status">
        <span>${escapeHtml(message)}</span>
      </div>
    `;
  }
  
  export function renderErrorState(container, message, onRetry = null) {
    if (!container) return;
    const retryId = `retry-${Math.random().toString(36).slice(2, 9)}`;
    const btnHtml =
      typeof onRetry === 'function'
        ? `<button id="${retryId}" type="button" class="btn btn-secondary btn-sm">Tentar de novo</button>`
        : '';
  
    container.innerHTML = `
      <div class="state-box state-box-error" role="alert">
        <span>${escapeHtml(message || 'Ocorreu um erro ao carregar os dados.')}</span>
        ${btnHtml}
      </div>
    `;
  
    if (typeof onRetry === 'function') {
      document.getElementById(retryId)?.addEventListener('click', () => onRetry());
    }
  }