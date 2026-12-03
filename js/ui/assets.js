const TEAM_LOGO_MAP = {
    alpine: 'alpine',
    aston_martin: 'aston_martin',
    audi: 'audi',
    sauber: 'audi',
    kick_sauber: 'audi',
    cadillac: 'cadillac',
    ferrari: 'ferrari',
    haas: 'haas',
    haas_f1_team: 'haas',
    mclaren: 'mclaren',
    mercedes: 'mercedes',
    rb: 'rb',
    racing_bulls: 'rb',
    alphatauri: 'rb',
    red_bull: 'red_bull',
    williams: 'williams',
  };
  
  export function getTeamLogoPath(constructorId) {
    const key = String(constructorId || '').toLowerCase().trim();
    const slug = TEAM_LOGO_MAP[key];
    return slug ? `./assets/teams/${slug}.png` : '';
  }
  
  export function getDriverPhotoPath(driverCode) {
    const code = String(driverCode || '').toUpperCase().trim();
    return code ? `./assets/drivers/${encodeURIComponent(code)}.png` : '';
  }
  
  export function bindImageFallbacks(root = document) {
    if (!root) return;
    root.querySelectorAll('img[data-fallback-text]').forEach((img) => {
      if (img.dataset.fallbackBound === '1') return;
      img.dataset.fallbackBound = '1';
      img.addEventListener(
        'error',
        () => {
          const span = document.createElement('span');
          span.className = img.dataset.fallbackClass || 'asset-fallback';
          span.textContent = img.dataset.fallbackText || '';
          img.replaceWith(span);
        },
        { once: true }
      );
    });
  }