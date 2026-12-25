// Starts Paddle.js on /pay. It finds ?_ptxn= in the address by itself and opens that checkout.
type PaddleGlobal = {
  Environment: { set(name: "sandbox"): void };
  Initialize(options: { token: string; checkout: { settings: { displayMode: "overlay"; theme: "light" | "dark"; locale: string; successUrl: string } } }): void;
};

const root = document.querySelector<HTMLElement>("[data-pay]");
const paddle = (window as Window & { Paddle?: PaddleGlobal }).Paddle;

/** Our languages by Paddle's names; it has no Indonesian, Malay or Hindi checkout, which then opens in English. */
const PADDLE_LOCALES: Record<string, string> = { es: "es", pt: "pt", fr: "fr", de: "de", ar: "ar", zh: "zh-Hans", ja: "ja", ko: "ko" };

// Blocked by an extension or offline: the way back is already on the page.
if (root && paddle) {
  const { token = "", sandbox, back = "/app", locale = "en" } = root.dataset;
  if (sandbox) paddle.Environment.set("sandbox");
  const theme = document.documentElement.dataset.theme === "site-dark" ? "dark" : "light";
  paddle.Initialize({ token, checkout: { settings: { displayMode: "overlay", theme, locale: PADDLE_LOCALES[locale] ?? "en", successUrl: back } } });
}
