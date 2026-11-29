/** localStorage key for the theme the reader picked ("light" or "dark"). */
export const THEME_KEY = "semilab-theme";

/**
 * Browser UI colour for a manual theme choice. The layout's own
 * <meta name="theme-color"> tags follow the system preference; a manual
 * choice adds one more tag at the very start of <head>, which wins because
 * browsers use the first matching tag. "system" removes it again.
 *
 * Self-contained (no outer variables) because THEME_SCRIPT inlines its
 * source. The colours are --bg from globals.css.
 */
export function syncThemeColor(theme: string | null) {
  const color: Record<string, string> = { light: "#f5f6fa", dark: "#0a0d14" };
  let meta = document.getElementById("warna-tema-manual") as HTMLMetaElement | null;
  if (theme !== "light" && theme !== "dark") {
    meta?.remove();
    return;
  }
  if (!meta) {
    meta = document.createElement("meta");
    meta.id = "warna-tema-manual";
    meta.name = "theme-color";
    document.head.prepend(meta);
  }
  meta.content = color[theme];
}

/**
 * Runs in <head> before the first paint (see app/layout.tsx), so a saved
 * choice never flashes the wrong theme. Keep it tiny and dependency-free.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);(${syncThemeColor.toString()})(t)}}catch(e){}})()`;
