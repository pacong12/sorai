import { startLandingMotion } from "./landing-motion";

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) startLandingMotion();
