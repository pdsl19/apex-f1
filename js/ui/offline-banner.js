import { getLatestCacheTimestamp } from '../api/client.js';

function formatCacheDate(ts) {
  if (!ts) return null;
  try {
    return new Intl.DateTimeFormat('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Lisbon',
    }).format(new Date(ts));
  } catch {
    return null;
  }
}

export function initOfflineBanner() {
  if (document.getElementById('offline-banner')) return;

  const banner = document.createElement('div');
  banner.id = 'offline-banner';
  banner.className = 'offline-banner is-hidden';
  banner.setAttribute('role', 'status');
  banner.setAttribute('aria-live', 'polite');
  document.body.appendChild(banner);

  let hideTimer = null;

  const showOffline = () => {
    clearTimeout(hideTimer);
    const updated = formatCacheDate(getLatestCacheTimestamp());
    const suffix = updated ? ` · Atualizado em ${updated}` : '';
    banner.className = 'offline-banner offline-banner--offline';
    banner.textContent = `MODO OFFLINE · A mostrar dados em cache${suffix}`;
  };

  const showOnline = () => {
    clearTimeout(hideTimer);
    banner.className = 'offline-banner offline-banner--online';
    banner.textContent = 'LIGAÇÃO RESTABELECIDA · Dados em tempo real disponíveis';
    hideTimer = setTimeout(() => {
      banner.className = 'offline-banner is-hidden';
    }, 3000);
  };

  window.addEventListener('offline', showOffline);
  window.addEventListener('online', showOnline);

  if (!navigator.onLine) {
    showOffline();
  }
}