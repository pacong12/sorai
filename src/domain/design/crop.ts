import type { Point } from "./geometry";
import type { PhotoElement } from "./model";
import { roomIn } from "./style";

export type PhotoSize = { width: number; height: number };

/** Where the whole photo lies, measured from the corner of its frame, also the part that is cut off. The same sum the browser does for photoStyle. */
export function photoPlace(element: PhotoElement, { width, height }: PhotoSize) {
  const room = roomIn(element);
  const [across, down] = [room.w / width, room.h / height];
  const scale = (element.fit === "whole" ? Math.min(across, down) : Math.max(across, down)) * element.zoom;
  const [w, h] = [width * scale, height * scale];
  return { x: room.x + ((room.w - w) * element.focusX) / 100, y: room.y + ((room.h - h) * element.focusY) / 100, w, h, room };
}

const within = (value: number) => Math.min(100, Math.max(0, Math.round(value * 10) / 10));

/** The photo follows the pointer inside its frame, as far as it reaches; a turned frame has turned directions. */
export function slidePhoto(element: PhotoElement, size: PhotoSize, by: Point): Pick<PhotoElement, "focusX" | "focusY"> {
  const { w, h, room } = photoPlace(element, size);
  const angle = (-element.rotate * Math.PI) / 180;
  const [dx, dy] = [by.x * Math.cos(angle) - by.y * Math.sin(angle), by.x * Math.sin(angle) + by.y * Math.cos(angle)];
  const move = (focus: number, moved: number, spare: number) => (Math.abs(spare) < 1 ? focus : within(focus + (moved / spare) * 100));
  return { focusX: move(element.focusX, dx, room.w - w), focusY: move(element.focusY, dy, room.h - h) };
}
