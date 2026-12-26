/**
 * Thème du site : sombre par défaut (identité BKN Tech), clair au choix du visiteur.
 * Le choix est relu avant l'affichage par le petit script de index.html (pas de flash au chargement).
 */
const KEY = 'bkn-theme';
const BAR_COLOR = { dark: '#12131b', light: '#f4f4fb' };

export function getTheme() {
  return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function setTheme(theme) {
  if (theme === 'light') document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR_COLOR[theme]);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Stockage bloqué par le navigateur : le thème vaut pour cette visite seulement.
  }
}
