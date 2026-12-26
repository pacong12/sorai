import { loadScript, loadStyles } from "./lazy";

/** T-079: nothing is asked of OpenStreetMap before the guest wants the map. Without this script the button is a link to the same place there. */
export function setupVenueMaps(): void {
  document.addEventListener("click", async (event) => {
    if (!(event.target instanceof Element) || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = event.target.closest<HTMLAnchorElement>("a[data-map]");
    if (!link) return;
    event.preventDefault();
    const [latitude, longitude] = (link.dataset.map ?? "").split(",").map(Number);
    if (latitude === undefined || longitude === undefined) return;
    try {
      const [{ showMap }] = await Promise.all([loadScript<typeof import("./map")>("map.js"), loadStyles("map.css")]);
      const place = document.createElement("div");
      place.className = "venue-map";
      link.replaceWith(place);
      showMap(place, latitude, longitude, link.dataset.mapLabel ?? "");
    } catch {
      window.location.assign(link.href);
    }
  });
}
