export type CropArea = { x: number; y: number; width: number; height: number };

/**
 * T-082: where to draw a photo so that only the chosen area lands on the picture. The area is measured on the photo after it was turned.
 * Origin is where the middle of the photo goes, before scaling.
 */
export function cropFrame(photoWidth: number, photoHeight: number, area: CropArea, rotation: number, maxSide: number) {
  const turned = (rotation * Math.PI) / 180;
  const [sin, cos] = [Math.abs(Math.sin(turned)), Math.abs(Math.cos(turned))];
  const boxWidth = photoWidth * cos + photoHeight * sin;
  const boxHeight = photoWidth * sin + photoHeight * cos;
  // Never larger than the photo is.
  const scale = Math.min(1, maxSide / Math.max(area.width, area.height));
  return {
    width: Math.max(1, Math.round(area.width * scale)),
    height: Math.max(1, Math.round(area.height * scale)),
    scale,
    originX: boxWidth / 2 - area.x,
    originY: boxHeight / 2 - area.y,
  };
}
