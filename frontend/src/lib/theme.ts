export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "undercut-theme";

/**
 * Runs synchronously in <head> before first paint. A stored "light" or "dark" is applied as data-theme;
 * a stored "system" (picked in settings) resolves from the operating system once per load. With nothing
 * stored the attribute stays unset and the dark default applies.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="system"){t=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t)}}catch(e){}})();`;

export function readStoredTheme(): Theme | null {
  try {
    const t = window.localStorage.getItem(THEME_STORAGE_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
}

export function storeTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be blocked (private mode); the choice then lasts for this page only.
  }
}

export function currentTheme(): Theme {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "light" ? "light" : "dark";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  storeTheme(theme);
}
