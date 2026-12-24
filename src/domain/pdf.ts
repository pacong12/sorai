export const BLEED_MM = 3;
const POINTS_PER_MM = 72 / 25.4;

/** Eight-bit RGB rows for a PDF, without the alpha channel. Each byte is kept as the difference from the pixel on its left (PNG filter "Sub"), which compresses far better. */
export function rgbRows(rgba: Uint8ClampedArray, width: number, height: number): Uint8Array<ArrayBuffer> {
  const rowLength = width * 3 + 1;
  const rows = new Uint8Array(rowLength * height);
  for (let y = 0; y < height; y += 1) {
    let to = y * rowLength;
    rows[to++] = 1;
    let from = y * width * 4;
    for (let x = 0; x < width; x += 1, from += 4) {
      for (let channel = 0; channel < 3; channel += 1) rows[to++] = (rgba[from + channel] ?? 0) - (x ? (rgba[from + channel - 4] ?? 0) : 0);
    }
  }
  return rows;
}

type PicturePage = {
  /** rgbRows(), compressed with zlib. */
  data: Uint8Array<ArrayBuffer>;
  width: number;
  height: number;
  /** The paper after cutting; the picture reaches BLEED_MM past every edge of it. */
  paper: { width: number; height: number };
};

/** A PDF of one page filled by one picture. Viewers and home printers see the paper; a print shop also finds the bleed around it. */
export function picturePdf({ data, width, height, paper }: PicturePage): Blob {
  const points = (mm: number) => (mm * POINTS_PER_MM).toFixed(2);
  const pageWidth = points(paper.width + BLEED_MM * 2);
  const pageHeight = points(paper.height + BLEED_MM * 2);
  const cut = `[${points(BLEED_MM)} ${points(BLEED_MM)} ${points(paper.width + BLEED_MM)} ${points(paper.height + BLEED_MM)}]`;
  const media = `[0 0 ${pageWidth} ${pageHeight}]`;
  const content = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Card Do Q`;
  const objects: (string | Uint8Array<ArrayBuffer>)[][] = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [`<< /Type /Page /Parent 2 0 R /MediaBox ${media} /BleedBox ${media} /TrimBox ${cut} /CropBox ${cut} /Resources << /XObject << /Card 5 0 R >> >> /Contents 4 0 R >>`],
    [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`],
    [
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 /Columns ${width} >> /Length ${data.length} >>\nstream\n`,
      data,
      "\nendstream",
    ],
  ];
  const parts: (string | Uint8Array<ArrayBuffer>)[] = ["%PDF-1.4\n"];
  // Every text here is ASCII, so its length is its number of bytes.
  let position = 9;
  const add = (part: string | Uint8Array<ArrayBuffer>) => {
    parts.push(part);
    position += part.length;
  };
  const offsets = objects.map((body, index) => {
    const offset = position;
    for (const part of [`${index + 1} 0 obj\n`, ...body, "\nendobj\n"]) add(part);
    return offset;
  });
  const table = position;
  const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  add(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${entries}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
