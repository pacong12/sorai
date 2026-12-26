import { loadScript } from "./lazy";

const KEY = "said-yes";

/** T-077: a guest who says yes gets confetti once the answer is saved. The answer comes back as a new page, so it is remembered for that one step. */
export function setupJoy(calm: boolean): void {
  let saidYes = false;
  try {
    saidYes = sessionStorage.getItem(KEY) !== null;
    sessionStorage.removeItem(KEY);
    document.addEventListener("submit", (event) => {
      if (!(event.target instanceof HTMLFormElement) || !event.target.action.endsWith("/rsvp")) return;
      if (new FormData(event.target).get("attendance") === "yes") sessionStorage.setItem(KEY, "1");
    });
  } catch {
    // Storage is blocked: the answer is saved all the same.
  }
  if (!saidYes || calm || !document.querySelector("[data-answered] .alert-success")) return;
  void loadScript<typeof import("./confetti")>("confetti.js").then(({ celebrate }) => celebrate(), () => undefined);
}
