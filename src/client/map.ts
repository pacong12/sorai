import L from "leaflet";
import { MAP_ATTRIBUTION, MAP_TILES } from "../domain/map-point";

const STREET_ZOOM = 16;

/** One pin on a map that lets the page scroll past it. */
export function showMap(place: HTMLElement, latitude: number, longitude: number, label: string): void {
  const map = L.map(place, { scrollWheelZoom: false, dragging: !L.Browser.mobile }).setView([latitude, longitude], STREET_ZOOM);
  map.attributionControl.setPrefix(false);
  L.tileLayer(`${MAP_TILES}/{z}/{x}/{y}.png`, { maxZoom: 19, attribution: MAP_ATTRIBUTION }).addTo(map);
  L.marker([latitude, longitude], { icon: L.divIcon({ className: "map-pin", iconSize: [28, 28], iconAnchor: [14, 34] }), alt: label, title: label, keyboard: false }).addTo(map);
}
