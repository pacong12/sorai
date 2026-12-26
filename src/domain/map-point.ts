/** T-079: the map of OpenStreetMap. Its tiles and its search are only asked for after someone presses a button. */
export const MAP_TILES = "https://tile.openstreetmap.org";
export const MAP_SEARCH = "https://nominatim.openstreetmap.org";
export const MAP_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

export type MapPoint = { latitude: number; longitude: number };

/** Both numbers or neither: half a point is no place. */
export const mapPoint = (latitude: number | null, longitude: number | null): MapPoint | null => (latitude === null || longitude === null ? null : { latitude, longitude });
