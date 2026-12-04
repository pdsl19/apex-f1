const STORAGE_KEY = 'apex-f1-favorites';

export function getFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      driverId: parsed.driverId || null,
      driverCode: parsed.driverCode || null,
      teamId: parsed.teamId || null,
    };
  } catch {
    return { driverId: null, driverCode: null, teamId: null };
  }
}

function saveFavorites(favs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favs));
  } catch {
    // Ignora erros de quota ou modo privado
  }
}

export function isFavoriteDriver(driverId, driverCode = '') {
  const fav = getFavorites();
  if (driverId && fav.driverId && fav.driverId === driverId) return true;
  if (driverCode && fav.driverCode && fav.driverCode === driverCode.toUpperCase()) return true;
  return false;
}

export function isFavoriteTeam(teamId) {
  if (!teamId) return false;
  return getFavorites().teamId === teamId;
}

export function toggleFavoriteDriver(driverId, driverCode = '') {
  const fav = getFavorites();
  const code = String(driverCode || '').toUpperCase();
  const alreadyFav = isFavoriteDriver(driverId, code);

  if (alreadyFav) {
    fav.driverId = null;
    fav.driverCode = null;
  } else {
    fav.driverId = driverId || null;
    fav.driverCode = code || null;
  }

  saveFavorites(fav);
  return fav;
}

export function toggleFavoriteTeam(teamId) {
  const fav = getFavorites();
  fav.teamId = fav.teamId === teamId ? null : teamId || null;
  saveFavorites(fav);
  return fav;
}