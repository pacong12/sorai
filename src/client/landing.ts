import { startBillDemo } from "./bill-demo";
import { startCardDemos } from "./card-demo";
import { startLandingMotion } from "./landing-motion";

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  startLandingMotion();
  startCardDemos();
  startBillDemo();
}
