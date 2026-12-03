/**
 * Theme switching. The theme lives on <html data-theme="…"> and is saved in
 * localStorage; an inline script in the layout's <head> restores it before
 * the first paint so there is no flash of the wrong theme.
 */

const STORAGE_KEY = "theme";

export function initThemePicker() {
  const root = document.documentElement;
  const menu = document.getElementById("theme-menu");
  const label = document.querySelector<HTMLElement>("[data-theme-label]");
  const swatch = document.querySelector<HTMLElement>("[data-theme-swatch]");
  const options = [...document.querySelectorAll<HTMLButtonElement>("[data-theme-option]")];
  if (!menu || !options.length) return;

  const sync = () => {
    const current =
      options.find((o) => o.dataset.themeOption === root.dataset.theme) ?? options[0];
    for (const option of options) {
      option.setAttribute("aria-checked", String(option === current));
    }
    if (label) label.textContent = current.dataset.themeName ?? "";
    if (swatch) swatch.setAttribute("style", current.dataset.swatch ?? "");
  };

  for (const option of options) {
    option.addEventListener("click", () => {
      const theme = option.dataset.themeOption!;
      root.dataset.theme = theme;
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch {
        // storage blocked (private mode etc.): the theme still applies for this visit
      }
      sync();
      menu.hidePopover();
    });
  }

  sync();
}
