import { isCurrency } from "../domain/regions";
import { formatMoney } from "../domain/money";
import { isLocale } from "../i18n/locales";

const LINE_MS = 750;
const COUNT_MS = 450;
const START_MS = 500;
const HOLD_MS = 6000;

/** The example bill adds itself up, line by line, next to the prices each line comes from. */
export function startBillDemo(): void {
  const bill = document.querySelector<HTMLElement>("[data-bill]");
  const example = bill?.querySelector<HTMLElement>("[data-bill-example]");
  const total = bill?.querySelector<HTMLElement>("[data-bill-total]");
  const currency = bill?.dataset.currency ?? "";
  const locale = document.documentElement.lang;
  if (!bill || !example || !total || !isCurrency(currency) || !isLocale(locale)) return;
  const lines = [...example.querySelectorAll<HTMLElement>("[data-bill-line]")];
  const real = total.textContent;
  const show = (amount: number) => {
    total.textContent = formatMoney(Math.round(amount), currency, locale);
  };
  let round = 0;

  const light = (line?: HTMLElement) => {
    for (const lit of bill.querySelectorAll("[data-on]")) lit.removeAttribute("data-on");
    if (!line) return;
    for (const part of [line, bill.querySelector(`[data-bill-extra="${line.dataset.billLine}"]`)]) part?.toggleAttribute("data-on", true);
  };
  const count = (from: number, to: number, mine: number) => {
    const start = performance.now();
    const step = (now: number) => {
      if (mine !== round) return;
      const t = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      show(from + (to - from) * t);
      if (t < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  };
  const stop = () => {
    round += 1;
    light();
    for (const line of lines) line.removeAttribute("data-off");
    total.textContent = real;
  };
  const play = async () => {
    const mine = (round += 1);
    const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(() => mine === round && done(), ms));
    for (;;) {
      for (const line of lines) line.toggleAttribute("data-off", true);
      show(0);
      await wait(START_MS);
      let sum = 0;
      for (const line of lines) {
        const next = sum + Number(line.dataset.amount);
        line.removeAttribute("data-off");
        light(line);
        count(sum, next, mine);
        sum = next;
        await wait(LINE_MS);
      }
      light();
      total.textContent = real;
      await wait(HOLD_MS);
    }
  };
  new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) void play();
      else stop();
    },
    { threshold: 0.4 },
  ).observe(example);
}
