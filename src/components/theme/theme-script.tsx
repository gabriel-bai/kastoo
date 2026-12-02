/**
 * Applies the stored theme before first paint (no flash). Static content only.
 * Theme values: "light" | "dark" | "system" (default), stored in localStorage "kastoo-theme".
 */
export const THEME_STORAGE_KEY = "kastoo-theme";

const script = `(()=>{try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t==="dark"||((t===null||t==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light"}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
