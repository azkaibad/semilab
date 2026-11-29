/** localStorage key for the theme the reader picked ("light" or "dark"). */
export const THEME_KEY = "semilab-theme";

/**
 * Runs in <head> before the first paint (see app/layout.tsx), so a saved
 * choice never flashes the wrong theme. Keep it tiny and dependency-free.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;
