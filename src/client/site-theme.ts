// Runs in <head> before the first paint. The storage key is the dashboard's (next-themes), so one choice covers both.
const KEY = "theme";

function storedTheme(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // Storage can be blocked; the system theme still applies.
  }
}

function prefersDark(): boolean {
  const stored = storedTheme();
  if (stored === "dark" || stored === "light") return stored === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function apply(dark: boolean): void {
  document.documentElement.dataset.theme = dark ? "site-dark" : "site";
  document.querySelector("[data-theme-toggle]")?.setAttribute("aria-pressed", String(dark));
}

apply(prefersDark());

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  if (!toggle) return;
  toggle.hidden = false;
  apply(prefersDark());
  toggle.addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "site-dark";
    apply(dark);
    try {
      localStorage.setItem(KEY, dark ? "dark" : "light");
    } catch {
      // Not remembered, but the page still switches.
    }
  });
});
