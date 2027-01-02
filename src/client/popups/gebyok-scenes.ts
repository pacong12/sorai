import { type BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, NoColorSpace, type Texture, TextureLoader } from "three";
import { beside } from "../lazy";
import { carved, shadowOf } from "../tours/gebyok-kit";
import { paint, random, range } from "../tours/kit";
import { tools } from "../tours/tools";
import type { Stage } from "./stage";

/**
 * T-143: what the four pop-ups of the Gebyok theme (gebyok.ts) are drawn with: puppets of the shadow play, the painted
 * places of the scroll, and the three patterns of the batik. All of it is drawn here; only the carving is a picture.
 */
type Ink = CanvasRenderingContext2D;
/** `cut` is the color of what a knife takes away; without one it becomes a hole. */
type Look = { fill: string; line?: string | undefined; cut?: string | undefined; second?: string };
const TURN = Math.PI * 2;

const TONES = { cloth: "#0b3a2e", fold: "#0f4a3b", red: "#9b2a2c", teak: "#5a2d17", dark: "#1f0e07", gold: "#d9a03f", glow: "#f0a44c" };
type Tones = typeof TONES;
/** The theme comes in three colors of batik. */
export function tonesOf(page: HTMLElement): Tones {
  const look = getComputedStyle(page);
  return Object.fromEntries(Object.entries(TONES).map(([name, usual]) => [name, look.getPropertyValue(`--d-${name}`).trim() || usual])) as Tones;
}

// ---- Drawings. Each is 1 high; its foot is at 0, 0 and y goes up.
const cutting = (c: Ink, look: Look, draw: () => void) => {
  c.save();
  if (look.cut) c.fillStyle = c.strokeStyle = look.cut;
  else c.globalCompositeOperation = "destination-out";
  draw();
  c.restore();
};
const filled = (c: Ink, look: Look, tone = look.fill) => {
  c.fillStyle = tone;
  c.fill();
  if (!look.line) return;
  c.strokeStyle = look.line;
  c.lineWidth = 0.008;
  c.stroke();
};
const both = (c: Ink, draw: () => void) => {
  draw();
  c.save();
  c.scale(-1, 1);
  draw();
  c.restore();
};
/** A vine that winds itself up, with leaves on its outside. */
function vine(c: Ink, x: number, y: number, r: number, angle: number, side: 1 | -1) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(1, side);
  const at = (u: number) => {
    const a = -Math.PI / 2 + u * TURN * 1.3;
    const reach = r * (1 - u * 0.8);
    return [Math.cos(a) * reach, r + Math.sin(a) * reach, a] as const;
  };
  c.lineWidth = r * 0.2;
  c.lineCap = "round";
  c.beginPath();
  for (const i of range(28)) c.lineTo(...(at(i / 27).slice(0, 2) as [number, number]));
  c.stroke();
  for (const i of range(7)) {
    const [px, py, a] = at(i / 9);
    c.beginPath();
    c.ellipse(px + Math.cos(a) * r * 0.3, py + Math.sin(a) * r * 0.3, r * 0.34, r * 0.14, a + 0.7, 0, TURN);
    c.fill();
  }
  c.beginPath();
  c.arc(0, r, r * 0.2, 0, TURN);
  c.fill();
  c.restore();
}
const leafLine = (c: Ink, k = 1) => {
  c.beginPath();
  c.moveTo(0, 1);
  for (const e of [1, -1]) {
    const way: [number, number, number, number, number, number][] = [[0.03, 0.86, 0.35, 0.6, 0.36, 0.36], [0.365, 0.24, 0.22, 0.24, 0.22, 0.13], [0.22, 0.07, 0.3, 0.06, 0.26, 0]];
    if (e > 0) for (const [a, b, d, f, g, h] of way) c.bezierCurveTo(a * k, b, d * k, f, g * k, h);
    else {
      c.lineTo(-0.26 * k, 0);
      c.bezierCurveTo(-0.3 * k, 0.06, -0.22 * k, 0.07, -0.22 * k, 0.13);
      c.bezierCurveTo(-0.22 * k, 0.24, -0.365 * k, 0.24, -0.36 * k, 0.36);
      c.bezierCurveTo(-0.35 * k, 0.6, -0.03 * k, 0.86, 0, 1);
    }
  }
  c.closePath();
};
/** Gunungan, the mountain and tree of life that opens and closes every shadow play. */
export function gunungan(c: Ink, look: Look) {
  leafLine(c);
  filled(c, look);
  c.save();
  c.translate(0, 0.045);
  c.scale(0.86, 0.88);
  leafLine(c);
  c.restore();
  cutting(c, look, () => c.fill());
  c.save();
  leafLine(c);
  c.clip();
  c.fillStyle = c.strokeStyle = look.second ?? look.fill;
  c.lineWidth = 0.03;
  c.beginPath();
  c.moveTo(0, 0.24);
  c.lineTo(0, 0.95);
  c.stroke();
  both(c, () => {
    for (const [x, y, r, a] of [[0, 0.33, 0.085, 0.5], [0, 0.5, 0.075, 0.6], [0, 0.65, 0.055, 0.7], [0, 0.77, 0.036, 0.8], [0.17, 0.42, 0.055, 0.2], [0.13, 0.6, 0.04, 0.5]] as const) vine(c, x, y, r, a, 1);
    for (const i of range(5)) {
      c.beginPath();
      c.ellipse(0.05 + i * 0.012, 0.44 + i * 0.09, 0.05, 0.016, 0.9, 0, TURN);
      c.fill();
    }
    // A wing of the guardian beside the gate.
    for (const i of range(4)) {
      c.beginPath();
      c.ellipse(0.17 + i * 0.012, 0.1 + i * 0.035, 0.07, 0.013, 0.35 + i * 0.22, 0, TURN);
      c.fill();
    }
  });
  // The house with its stairs.
  c.fillStyle = look.fill;
  c.fillRect(-0.115, 0.04, 0.23, 0.13);
  c.beginPath();
  for (const [x, y] of [[-0.17, 0.165], [-0.08, 0.215], [-0.05, 0.275], [0.05, 0.275], [0.08, 0.215], [0.17, 0.165]] as const) c.lineTo(x, y);
  c.fill();
  c.restore();
  cutting(c, look, () => {
    for (const e of [-1, 1]) c.fillRect(e * 0.075 - 0.018, 0.07, 0.036, 0.075);
    c.fillRect(-0.03, 0.045, 0.06, 0.105);
    leafLine(c);
    c.clip();
    for (const i of range(34)) {
      const u = i / 33;
      for (const e of [-1, 1]) {
        c.beginPath();
        // Along the edge, small drops.
        const y = 0.16 + u * 0.72;
        const half = y < 0.36 ? 0.22 + 0.14 * Math.sin(((y - 0.13) / 0.23) * 1.57) : 0.355 * Math.cos(((y - 0.36) / 0.64) * 1.5) ** 0.8;
        c.arc(e * (half - 0.018), y, 0.006, 0, TURN);
        c.fill();
      }
    }
  });
}
/** Joglo: the house with the high roof. */
export function joglo(c: Ink, look: Look) {
  const roof = (points: readonly (readonly [number, number])[], tone: string) => {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    filled(c, look, tone);
  };
  const tile = look.second ?? look.fill;
  c.fillStyle = look.fill;
  c.fillRect(-0.49, 0, 0.98, 0.04);
  c.fillRect(-0.44, 0.04, 0.88, 0.03);
  for (const i of range(8)) c.fillRect(-0.42 + i * 0.117, 0.07, 0.02, 0.32);
  c.fillRect(-0.43, 0.36, 0.86, 0.035);
  roof([[-0.5, 0.38], [-0.24, 0.58], [0.24, 0.58], [0.5, 0.38]], tile);
  roof([[-0.235, 0.58], [-0.14, 0.87], [0.14, 0.87], [0.235, 0.58]], tile);
  roof([[-0.16, 0.86], [-0.17, 0.93], [-0.12, 0.895], [0.12, 0.895], [0.17, 0.93], [0.16, 0.86]], look.fill);
  both(c, () => vine(c, 0, 0.9, 0.022, 1.2, 1));
  cutting(c, look, () => {
    c.lineWidth = 0.006;
    for (const [y, a, b, d] of [[0.43, 0.43, 0.2, 9], [0.49, 0.35, 0.2, 9], [0.54, 0.285, 0.2, 9], [0.65, 0.205, 0.2, 7], [0.73, 0.18, 0.2, 7], [0.81, 0.15, 0.2, 7]] as const) {
      c.setLineDash([0.03, 0.012 * (b + d * 0.02)]);
      c.beginPath();
      c.moveTo(-a, y);
      c.lineTo(a, y);
      c.stroke();
    }
    c.setLineDash([]);
  });
}
export function banyan(c: Ink, look: Look) {
  c.fillStyle = c.strokeStyle = look.fill;
  c.beginPath();
  c.moveTo(-0.16, 0);
  c.quadraticCurveTo(-0.05, 0.1, -0.055, 0.45);
  c.lineTo(0.055, 0.45);
  c.quadraticCurveTo(0.05, 0.1, 0.17, 0);
  c.fill();
  c.lineWidth = 0.009;
  for (const i of range(9)) {
    c.beginPath();
    c.moveTo(-0.3 + i * 0.075, 0.5);
    c.lineTo(-0.3 + i * 0.075 + Math.sin(i) * 0.02, 0.2 + (i % 3) * 0.06);
    c.stroke();
  }
  for (const [x, y, r] of [[-0.3, 0.55, 0.13], [0.3, 0.55, 0.13], [-0.17, 0.66, 0.15], [0.17, 0.67, 0.15], [0, 0.6, 0.15], [-0.07, 0.8, 0.13], [0.09, 0.82, 0.12], [0, 0.9, 0.09]] as const) {
    c.beginPath();
    for (const i of range(37)) {
      const a = (i / 36) * TURN;
      const own = r * (1 + 0.07 * Math.abs(Math.sin(a * 6)));
      c.lineTo(x + Math.cos(a) * own, y + Math.sin(a) * own);
    }
    filled(c, look, look.second ?? look.fill);
    cutting(c, look, () => {
      for (const i of range(9)) {
        c.beginPath();
        c.ellipse(x + Math.cos(i * 2.4) * r * 0.1 * i ** 0.9, y + Math.sin(i * 2.4) * r * 0.1 * i ** 0.9, r * 0.14, r * 0.05, i * 2.4, 0, TURN);
        c.fill();
      }
    });
  }
}
export function palm(c: Ink, look: Look) {
  c.strokeStyle = look.fill;
  c.lineWidth = 0.026;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(0.07, 0.4, 0, 0.78);
  c.stroke();
  for (const i of range(9)) {
    const a = -0.35 + (i / 8) * 3.85;
    const [x, y] = [Math.cos(a) * 0.3, Math.sin(a) * 0.17];
    c.beginPath();
    c.moveTo(0, 0.78);
    c.quadraticCurveTo(x * 0.6, 0.83 + y * 1.5, x, 0.72 + y);
    c.quadraticCurveTo(x * 0.5, 0.76 + y * 1.1, 0, 0.78);
    filled(c, { ...look, line: undefined }, look.second ?? look.fill);
  }
}
export function bird(c: Ink, look: Look) {
  c.beginPath();
  c.moveTo(-0.48, 0.62);
  c.quadraticCurveTo(-0.2, 0.72, 0, 0.5);
  c.quadraticCurveTo(0.2, 0.74, 0.48, 0.66);
  c.quadraticCurveTo(0.18, 0.56, 0.05, 0.36);
  c.quadraticCurveTo(0, 0.32, -0.05, 0.36);
  c.quadraticCurveTo(-0.18, 0.56, -0.48, 0.62);
  filled(c, look);
}
export function peacock(c: Ink, look: Look) {
  const tail = look.second ?? look.fill;
  for (const i of range(9)) {
    c.save();
    c.translate(-0.02, 0.33);
    c.rotate(2.45 + i * 0.1);
    c.beginPath();
    c.ellipse(0.24, 0, 0.25 + (i % 2) * 0.02, 0.035, 0, 0, TURN);
    filled(c, look, tail);
    cutting(c, look, () => {
      c.beginPath();
      c.ellipse(0.43, 0, 0.03, 0.018, 0, 0, TURN);
      c.fill();
    });
    c.restore();
  }
  c.beginPath();
  c.moveTo(-0.1, 0.33);
  c.bezierCurveTo(-0.02, 0.16, 0.2, 0.2, 0.2, 0.4);
  c.bezierCurveTo(0.2, 0.52, 0.12, 0.6, 0.18, 0.7);
  c.bezierCurveTo(0.2, 0.75, 0.27, 0.74, 0.34, 0.7);
  c.bezierCurveTo(0.27, 0.68, 0.25, 0.62, 0.27, 0.5);
  c.bezierCurveTo(0.34, 0.24, 0.16, 0.1, 0, 0.18);
  c.bezierCurveTo(-0.07, 0.22, -0.12, 0.28, -0.1, 0.33);
  filled(c, look);
  c.strokeStyle = look.fill;
  c.lineWidth = 0.014;
  for (const x of [0.05, 0.11]) {
    c.beginPath();
    c.moveTo(x, 0.2);
    c.lineTo(x + 0.02, 0.01);
    c.lineTo(x + 0.07, 0);
    c.stroke();
  }
  c.lineWidth = 0.008;
  for (const i of range(3)) {
    c.beginPath();
    c.moveTo(0.22, 0.73);
    c.lineTo(0.15 + i * 0.045, 0.82);
    c.stroke();
    c.beginPath();
    c.arc(0.15 + i * 0.045, 0.825, 0.013, 0, TURN);
    c.fillStyle = tail;
    c.fill();
  }
}
/** Payung agung, umbrellas of honor. */
export function umbrella(c: Ink, look: Look) {
  c.fillStyle = look.fill;
  c.fillRect(-0.012, 0, 0.024, 0.98);
  for (const [y, w, h] of [[0.5, 0.3, 0.14], [0.68, 0.22, 0.11], [0.83, 0.14, 0.09]] as const) {
    c.beginPath();
    c.moveTo(-w, y);
    c.quadraticCurveTo(-w * 0.45, y + h * 0.95, 0, y + h * 1.25);
    c.quadraticCurveTo(w * 0.45, y + h * 0.95, w, y);
    filled(c, look, look.second ?? look.fill);
    for (const i of range(9)) {
      c.beginPath();
      c.arc(-w + (i / 8) * w * 2, y - 0.012, 0.013, 0, TURN);
      c.fillStyle = look.fill;
      c.fill();
    }
  }
}
/** The towers of Prambanan. */
function temple(c: Ink, look: Look) {
  for (const [x, s] of [[-0.3, 0.62], [0.3, 0.62], [0, 1]] as const) {
    for (const i of range(9)) {
      const w = (0.15 - i * 0.0155) * s;
      c.beginPath();
      c.rect(x - w, i * 0.098 * s, w * 2, 0.1 * s);
      filled(c, look, i % 2 ? (look.second ?? look.fill) : look.fill);
      for (const e of [-1, 0, 1]) {
        c.beginPath();
        c.arc(x + e * w * 0.9, (i + 1) * 0.098 * s, 0.018 * s, 0, TURN);
        filled(c, look);
      }
    }
    c.beginPath();
    c.ellipse(x, 0.92 * s, 0.025 * s, 0.08 * s, 0, 0, TURN);
    filled(c, look);
    cutting(c, { ...look, cut: look.cut ?? look.line }, () => c.fillRect(x - 0.022 * s, 0.03 * s, 0.044 * s, 0.12 * s));
  }
}
/** Gongs on their carved stand. */
function gongs(c: Ink, look: Look, brass: string) {
  c.beginPath();
  c.rect(-0.48, 0, 0.96, 0.06);
  c.rect(-0.46, 0, 0.045, 0.86);
  c.rect(0.415, 0, 0.045, 0.86);
  c.rect(-0.5, 0.8, 1, 0.055);
  filled(c, look);
  c.strokeStyle = c.fillStyle = look.fill;
  both(c, () => {
    vine(c, 0.04, 0.85, 0.045, 0.15, 1);
    vine(c, 0.2, 0.85, 0.035, 0.1, 1);
    vine(c, 0.36, 0.85, 0.035, 0.1, 1);
  });
  for (const [x, y, r] of [[-0.21, 0.42, 0.19], [0.2, 0.46, 0.15]] as const) {
    c.lineWidth = 0.008;
    c.strokeStyle = look.line ?? look.fill;
    for (const e of [-1, 1]) {
      c.beginPath();
      c.moveTo(x + e * r * 0.4, 0.8);
      c.lineTo(x + e * r * 0.5, y + r * 0.8);
      c.stroke();
    }
    for (const [k, tone] of [[1, brass], [0.82, look.fill], [0.78, brass], [0.3, look.fill], [0.27, "#f7d98a"]] as const) {
      c.beginPath();
      c.arc(x, y, r * k, 0, TURN);
      filled(c, look, tone);
    }
  }
}
/** Mega mendung, the cloud of Cirebon: the same line again and again, lighter to the inside. */
function cloud(c: Ink, x: number, y: number, s: number, tones: readonly string[]) {
  tones.forEach((tone, n) => {
    c.beginPath();
    const k = 1 - n * 0.17;
    for (const [dx, dy, r] of [[-0.2, 0, 0.055], [-0.11, 0.03, 0.08], [0.01, 0.05, 0.1], [0.12, 0.02, 0.075], [0.2, -0.005, 0.05]] as const) {
      c.moveTo(x + (dx + r * k) * s, y + dy * s * k);
      c.arc(x + dx * s, y + dy * s * k, r * k * s, 0, TURN);
    }
    c.fillStyle = tone;
    c.fill();
  });
}
function hills(c: Ink, tone: string, line: string | undefined, y: number, tall: number, waves: number, phase: number) {
  c.beginPath();
  c.moveTo(-0.5, -0.02);
  for (const i of range(41)) {
    const u = i / 40;
    c.lineTo(u - 0.5, y + tall * (0.5 + 0.35 * Math.sin(u * waves * TURN + phase) + 0.15 * Math.sin(u * waves * 15 + phase)));
  }
  c.lineTo(0.5, -0.02);
  filled(c, { fill: tone, line });
}
const disc = (c: Ink, x: number, y: number, r: number, tone: string) => {
  for (const [k, strength] of [[2.4, 0.12], [1.8, 0.16], [1.35, 0.25], [1, 1]] as const) {
    c.globalAlpha = strength;
    c.fillStyle = tone;
    c.beginPath();
    c.arc(x, y, r * k, 0, TURN);
    c.fill();
  }
  c.globalAlpha = 1;
};
const put = (c: Ink, x: number, y: number, s: number, draw: () => void, flip = 1) => {
  c.save();
  c.translate(x, y);
  c.scale(s * flip, s);
  draw();
  c.restore();
};
function blossoms(c: Ink, count: number, y: number, tones: readonly string[], leaf: string) {
  for (const i of range(count)) {
    const x = -0.48 + ((i + 0.5) / count) * 0.96;
    const [py, r] = [y + Math.sin(i * 2.1) * 0.025, 0.03 + (i % 3) * 0.008];
    c.fillStyle = leaf;
    for (const e of [-1, 1]) {
      c.beginPath();
      c.ellipse(x + e * r * 1.3, py - r * 0.6, r * 1.1, r * 0.4, e * 0.6, 0, TURN);
      c.fill();
    }
    for (const k of range(6)) {
      c.beginPath();
      c.ellipse(x + Math.cos(k * 1.047) * r * 0.6, py + Math.sin(k * 1.047) * r * 0.6, r * 0.55, r * 0.34, k * 1.047, 0, TURN);
      c.fillStyle = tones[i % tones.length] ?? "#fff";
      c.fill();
    }
    c.fillStyle = "#f6cf6a";
    c.beginPath();
    c.arc(x, py, r * 0.26, 0, TURN);
    c.fill();
  }
}

/** Puppets side by side in one picture, 4 across and 2 down; cells count from the lower left. */
export const PUPPETS = { gunungan: 0, joglo: 1, banyan: 2, palm: 3, bird: 4, peacock: 5, umbrella: 6, gate: 7 } as const;
export const puppets = (look: Look) => {
  const texture = paint(2048, 1024, (c) => {
    const draw = [gunungan, joglo, banyan, palm, bird, peacock, umbrella, temple];
    draw.forEach((own, i) => {
      c.save();
      c.translate(((i % 4) + 0.5) * 512, 1024 - Math.floor(i / 4) * 512 - 24);
      c.scale(464, -464);
      own(c, look);
      c.restore();
    });
  });
  return texture;
};

// ---- The places on the scroll: four layers each, in the four quarters of one picture: sky, far, near, in front.
type Layers = readonly [sky: (c: Ink) => void, far: (c: Ink) => void, near: (c: Ink) => void, front: (c: Ink) => void];
const LINE = "#3a1c0c";
const places = ({ cloth, red, gold }: Tones): Record<string, Layers> => {
  const sky = (top: string, low: string, more: (c: Ink) => void = () => {}) => (c: Ink) => {
    const wash = c.createLinearGradient(0, 1, 0, 0);
    wash.addColorStop(0.05, top);
    wash.addColorStop(0.8, low);
    c.fillStyle = wash;
    c.fillRect(-0.5, 0, 1, 1);
    more(c);
  };
  const house: Look = { fill: "#7a3d1c", line: LINE, second: "#b5532f", cut: "#e9b264" };
  const tree: Look = { fill: "#5f3a20", line: LINE, second: "#3f7046", cut: "#a9c06a" };
  const pale = ["#3f6f8f", "#6d9ab0", "#a5c4cc", "#e2eee6"];
  const warm = ["#a8483a", "#d0765a", "#eeaa83", "#fbe3c4"];
  const stars = (c: Ink) => {
    c.fillStyle = "#ffeec0";
    for (const i of range(46)) c.fillRect(((i * 0.618) % 1) - 0.5, 0.42 + (Math.abs(Math.sin(i * 91.7)) * 43.7 % 1) * 0.56, 0.006, 0.006);
  };
  return {
    morning: [
      sky("#f2b27a", "#fff0cc", (c) => {
        disc(c, 0.06, 0.6, 0.11, "#e0562f");
        cloud(c, -0.27, 0.77, 0.9, warm);
        cloud(c, 0.3, 0.86, 0.7, warm);
      }),
      (c) => {
        c.beginPath();
        for (const [x, y] of [[-0.5, 0.1], [-0.34, 0.24], [-0.13, 0.6], [-0.05, 0.57], [0.02, 0.6], [0.26, 0.26], [0.5, 0.12], [0.5, 0], [-0.5, 0]] as const) c.lineTo(x, y);
        filled(c, { fill: "#6b7fa0", line: LINE });
        hills(c, "#86a56a", LINE, 0.12, 0.14, 1.3, 1);
      },
      (c) => {
        put(c, 0.18, 0.08, 0.42, () => joglo(c, house));
        put(c, -0.3, 0.06, 0.55, () => palm(c, tree));
        put(c, -0.14, 0.05, 0.42, () => palm(c, tree), -1);
        hills(c, "#5f8a4a", LINE, 0.04, 0.07, 2, 2);
      },
      (c) => {
        hills(c, cloth, LINE, 0, 0.07, 2.6, 0);
        blossoms(c, 9, 0.06, ["#fff4dc", "#e9a98a", "#c94a3c"], "#2f6a3c");
        put(c, -0.2, 0.6, 0.12, () => bird(c, { fill: LINE }));
        put(c, -0.05, 0.68, 0.09, () => bird(c, { fill: LINE }));
      },
    ],
    hall: [
      sky("#c96a4a", "#ffd9a0", (c) => {
        disc(c, -0.28, 0.7, 0.07, "#fff0c0");
        cloud(c, 0.28, 0.8, 0.9, warm);
      }),
      (c) => {
        hills(c, "#8a5a70", LINE, 0.16, 0.2, 1.1, 3);
        for (const x of [-0.42, 0.42]) put(c, x, 0.1, 0.66, () => banyan(c, tree));
      },
      (c) => put(c, 0, 0.07, 0.84, () => joglo(c, house)),
      (c) => {
        for (const e of [-1, 1]) put(c, e * 0.36, 0.03, 0.56, () => umbrella(c, { fill: gold, line: LINE, second: red }));
        c.fillStyle = LINE;
        c.fillRect(-0.5, 0, 1, 0.045);
        blossoms(c, 10, 0.06, ["#fff4dc", "#f0c674"], "#2f6a3c");
      },
    ],
    temple: [
      sky("#274a7a", "#f6b98a", (c) => {
        disc(c, 0.26, 0.76, 0.08, "#fff3cf");
        cloud(c, -0.27, 0.66, 0.95, pale);
        stars(c);
      }),
      (c) => {
        hills(c, "#5a5f8c", LINE, 0.14, 0.18, 1.2, 0.6);
        put(c, -0.38, 0.12, 0.42, () => temple(c, { fill: "#77748c", line: LINE, second: "#8a86a0" }));
      },
      (c) => put(c, 0.06, 0.06, 0.82, () => temple(c, { fill: "#9a8574", line: LINE, second: "#b59f88" })),
      (c) => {
        hills(c, "#33543a", LINE, 0, 0.08, 1.6, 2);
        put(c, -0.42, 0.02, 0.6, () => palm(c, tree));
        blossoms(c, 8, 0.05, ["#f5d9c4", "#d9745c"], "#2f6a3c");
      },
    ],
    fields: [
      sky("#8fc0c0", "#fff3cc", (c) => {
        cloud(c, -0.26, 0.82, 0.9, pale);
        cloud(c, 0.24, 0.72, 1, pale);
      }),
      (c) => {
        hills(c, "#6f95a0", LINE, 0.38, 0.2, 1, 2);
        hills(c, "#8cb06a", LINE, 0.3, 0.1, 1.4, 0);
      },
      (c) => {
        for (const i of range(5)) {
          hills(c, i % 2 ? "#9cc257" : "#78a945", LINE, 0.26 - i * 0.055, 0.06, 1 + i * 0.25, i * 1.3);
          c.strokeStyle = "rgba(255,255,220,.45)";
          c.lineWidth = 0.004;
        }
        put(c, 0.26, 0.24, 0.27, () => joglo(c, house));
      },
      (c) => {
        put(c, -0.36, 0, 0.72, () => palm(c, tree));
        for (const i of range(26)) {
          c.strokeStyle = i % 2 ? "#d9b04a" : "#7fa03c";
          c.lineWidth = 0.007;
          const x = -0.48 + i * 0.038;
          c.beginPath();
          c.moveTo(x, 0);
          c.quadraticCurveTo(x, 0.1, x + 0.03 * (i % 3 ? 1 : -1), 0.13 + (i % 4) * 0.012);
          c.stroke();
        }
        for (const [x, y, s] of [[0.1, 0.62, 0.1], [0.2, 0.68, 0.08], [0.02, 0.7, 0.07]] as const) put(c, x, y, s, () => bird(c, { fill: "#fffaf0", line: LINE }));
      },
    ],
    garden: [
      sky("#f0c58c", "#fff6dc", (c) => {
        disc(c, 0, 0.56, 0.2, "#ffe09a");
        cloud(c, 0.32, 0.88, 0.7, warm);
      }),
      (c) => {
        hills(c, "#a7b978", LINE, 0.12, 0.12, 1.4, 1);
        for (const x of [-0.36, 0.36]) put(c, x, 0.08, 0.5, () => banyan(c, { ...tree, second: "#6c9160" }));
      },
      (c) => put(c, 0, 0.06, 0.92, () => banyan(c, tree)),
      (c) => {
        hills(c, "#3c6b3f", LINE, 0, 0.06, 2, 0);
        for (const e of [-1, 1]) put(c, e * -0.24, 0.04, 0.46, () => peacock(c, { fill: "#1d5f8a", line: LINE, second: "#2d8a6a", cut: "#f6cf6a" }), e);
        blossoms(c, 11, 0.045, ["#fff4dc", "#e98a8a", "#c94a3c"], "#2f6a3c");
      },
    ],
    music: [
      sky("#5f1d22", "#d98a4a", (c) => {
        for (const i of range(5)) put(c, -0.4 + i * 0.2, 0.44, 0.5, () => {
          c.fillStyle = "rgba(255,214,140,.16)";
          leafLine(c, 0.6);
          c.fill();
        });
      }),
      (c) => {
        for (const e of [-1, 1]) put(c, e * 0.37, 0.05, 0.9, () => gunungan(c, { fill: gold, line: LINE, second: gold, cut: red }));
      },
      (c) => put(c, 0, 0.08, 0.72, () => gongs(c, { fill: "#8a3a22", line: LINE }, "#dca33e")),
      (c) => {
        // Bonang: small kettles in a row.
        c.beginPath();
        c.rect(-0.4, 0.02, 0.8, 0.07);
        filled(c, { fill: "#9b4a26", line: LINE });
        for (const i of range(7)) {
          const x = -0.33 + i * 0.11;
          c.beginPath();
          c.arc(x, 0.095, 0.045, 0, Math.PI);
          filled(c, { fill: "#e3ad48", line: LINE });
          c.beginPath();
          c.arc(x, 0.145, 0.013, 0, TURN);
          filled(c, { fill: "#f7d98a", line: LINE });
        }
      },
    ],
    night: [
      sky("#101c44", "#4a4a7c", (c) => {
        disc(c, 0.2, 0.74, 0.1, "#fff3cf");
        stars(c);
        cloud(c, -0.25, 0.7, 0.9, ["#22346a", "#344a84", "#5a70a4", "#8fa0c8"]);
      }),
      (c) => {
        hills(c, "#232f5c", LINE, 0.22, 0.16, 1.2, 4);
        put(c, -0.24, 0.2, 0.4, () => joglo(c, { ...house, cut: "#ffd27a" }));
        put(c, 0.34, 0.18, 0.5, () => palm(c, { ...tree, second: "#274a44" }));
      },
      (c) => {
        // The river, and the way of the moon on it.
        c.fillStyle = "#1c3a66";
        c.fillRect(-0.5, 0, 1, 0.23);
        for (const i of range(26)) {
          c.fillStyle = i % 3 ? "rgba(255,225,150,.5)" : "rgba(140,170,220,.5)";
          c.fillRect(0.2 - 0.07 * (1 + (i % 5) * 0.3) + Math.sin(i * 3) * 0.05 - (i % 3 ? 0 : 0.3), 0.01 + (i / 26) * 0.2, 0.06 + (i % 4) * 0.03, 0.006);
        }
      },
      (c) => {
        for (const [x, y, s] of [[-0.3, 0.1, 1], [-0.05, 0.05, 1.3], [0.28, 0.08, 1.1], [0.12, 0.16, 0.7], [-0.16, 0.17, 0.6]] as const) {
          disc(c, x, y + 0.035 * s, 0.026 * s, "#ffd27a");
          c.beginPath();
          for (const [dx, dy] of [[-0.06, 0.015], [-0.03, -0.012], [0.03, -0.012], [0.06, 0.015]] as const) c.lineTo(x + dx * s, y + dy * s);
          filled(c, { fill: "#4f7a3c", line: LINE });
        }
      },
    ],
    seat: [
      sky(cloth, red, (c) => {
        for (const i of range(24)) {
          c.beginPath();
          c.moveTo(0, 0.45);
          const a = (i / 24) * TURN;
          for (const d of [-0.05, 0.05]) c.lineTo(Math.cos(a + d), 0.45 + Math.sin(a + d));
          c.fillStyle = "rgba(255,214,140,.2)";
          c.fill();
        }
      }),
      (c) => {
        for (const e of [-1, 1]) put(c, e * 0.36, 0.06, 0.66, () => gunungan(c, { fill: gold, line: LINE, second: gold, cut: cloth }));
      },
      (c) => put(c, 0, 0.05, 0.92, () => gunungan(c, { fill: "#f0c05a", line: LINE, second: "#f0c05a", cut: red })),
      (c) => {
        for (const e of [-1, 1]) put(c, e * 0.3, 0.02, 0.44, () => umbrella(c, { fill: gold, line: LINE, second: "#fff0cf" }));
        blossoms(c, 12, 0.05, ["#fff4dc", "#e9a98a", "#c94a3c"], "#2f6a3c");
        blossoms(c, 9, 0.11, ["#fff4dc", "#f0c674"], "#2f6a3c");
      },
    ],
  };
};
export const ORDER = ["morning", "hall", "temple", "fields", "garden", "music", "night"] as const;
export const painted = (tones: Tones, name: string) => {
  const layers = places(tones)[name];
  return paint(1024, 1024, (c) => layers?.forEach((draw, i) => {
    c.save();
    c.beginPath();
    c.rect((i % 2) * 512, Math.floor(i / 2) * 512, 512, 512);
    c.clip();
    c.translate((i % 2) * 512 + 256, Math.floor(i / 2) * 512 + 508);
    c.scale(504, -504);
    draw(c);
    c.restore();
  }));
};

// ---- Batik: what is drawn with wax (red), and the two dyes between the lines (green and blue).
const KINDS = ["kawung", "parang", "ceplok"] as const;
export const wax = () => KINDS.map((kind) => {
  const texture = paint(512, 512, (c) => {
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#000";
    c.fillRect(0, 0, 512, 512);
    c.globalCompositeOperation = "lighter";
    const shape = (draw: () => void, dye: string, width = 5) => {
      draw();
      c.fillStyle = dye;
      c.fill();
      c.strokeStyle = "#f00";
      c.lineWidth = width;
      c.stroke();
    };
    const dots = (x: number, y: number, r: number) => {
      c.beginPath();
      c.arc(x, y, r, 0, TURN);
      c.fillStyle = "#f00";
      c.fill();
    };
    const around = (each: (x: number, y: number) => void) => {
      for (const x of [0, 256, 512]) for (const y of [0, 256, 512]) if ((x + y) % 512 === 0) each(x, y);
    };
    if (kind === "kawung") for (const [ox, oy] of [[0, 0], [256, 0], [0, 256], [256, 256], [512, 0], [0, 512], [512, 512], [256, 512], [512, 256]] as const) {
      for (const turn of range(4)) {
        c.save();
        c.translate(ox, oy);
        c.rotate(turn * 1.5708 + 0.7854);
        shape(() => {
          c.beginPath();
          c.ellipse(92, 0, 76, 42, 0, 0, TURN);
        }, "#0f0");
        c.beginPath();
        c.ellipse(92, 0, 56, 26, 0, 0, TURN);
        c.lineWidth = 3;
        c.stroke();
        for (const x of [70, 114]) dots(x, 0, 6);
        c.restore();
      }
      shape(() => {
        c.beginPath();
        c.arc(ox, oy, 15, 0, TURN);
      }, "#00f", 4);
    }
    if (kind === "parang") {
      // Rows of blades on a slant, like waves against a rock, with a string of diamonds between them.
      const [ROW, STEP] = [512 / Math.SQRT2 / 2, 512 / Math.SQRT2 / 4];
      c.save();
      c.rotate(-Math.PI / 4);
      for (const row of range(7)) for (const k of range(11)) {
        c.save();
        c.translate((k - 5) * STEP, row * ROW);
        shape(() => {
          c.beginPath();
          c.moveTo(-40, 74);
          c.bezierCurveTo(-52, 30, 8, 24, -4, -12);
          c.bezierCurveTo(-12, -38, 2, -66, 30, -74);
          c.lineTo(62, -74);
          c.bezierCurveTo(30, -56, 30, -34, 38, -14);
          c.bezierCurveTo(50, 22, -6, 30, -6, 74);
          c.closePath();
        }, k % 2 ? "#0f0" : "#00f");
        dots(18, -12, 5);
        dots(20, -40, 4);
        dots(-14, 40, 4);
        shape(() => {
          c.beginPath();
          for (const [dx, dy] of [[0, -7], [15, 0], [0, 7], [-15, 0]] as const) c.lineTo(dx + STEP / 2, ROW / 2 + dy);
          c.closePath();
        }, "#00f", 3);
        c.restore();
      }
      c.restore();
    }
    if (kind === "ceplok") {
      around((x, y) => {
        for (const k of range(8)) {
          c.save();
          c.translate(x, y);
          c.rotate(k * 0.7854);
          shape(() => {
            c.beginPath();
            c.moveTo(16, 0);
            c.quadraticCurveTo(58, -40, 116, 0);
            c.quadraticCurveTo(58, 40, 16, 0);
          }, k % 2 ? "#00f" : "#0f0");
          for (const d of [40, 62, 84]) dots(d, 0, 4);
          dots(138, 0, 5);
          c.restore();
        }
        shape(() => {
          c.beginPath();
          c.arc(x, y, 18, 0, TURN);
        }, "#00f");
      });
      for (const [x, y] of [[256, 0], [0, 256], [256, 512], [512, 256]] as const) {
        shape(() => {
          c.beginPath();
          for (const [dx, dy] of [[0, -74], [74, 0], [0, 74], [-74, 0]] as const) c.lineTo(x + dx, y + dy);
          c.closePath();
        }, "#00f");
        for (const k of range(4)) for (const d of [22, 44]) dots(x + Math.cos(k * 1.571) * d, y + Math.sin(k * 1.571) * d, 5);
      }
    }
  });
  texture.colorSpace = NoColorSpace;
  return texture;
});

/** Two slopes of a roof and the like: four corners, lower left first, against the clock. */
export function slope(corners: readonly (readonly [number, number, number])[], shape: BufferGeometry, scale = 3): BufferGeometry {
  const [a, b, d, e] = corners;
  if (!a || !b || !d || !e) return shape;
  const wide = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * scale;
  const top = Math.hypot(d[0] - e[0], d[1] - e[1], d[2] - e[2]) * scale;
  const tall = Math.hypot((d[0] + e[0] - a[0] - b[0]) / 2, (d[1] + e[1] - a[1] - b[1]) / 2, (d[2] + e[2] - a[2] - b[2]) / 2) * scale;
  shape.setAttribute("position", new Float32BufferAttribute([...a, ...b, ...d, ...e], 3));
  shape.setAttribute("uv", new Float32BufferAttribute([-wide / 2, 0, wide / 2, 0, top / 2, tall, -top / 2, tall], 2));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  shape.computeVertexNormals();
  return shape;
}

/** Carved pictures have to be there before the first picture is drawn. */
async function reliefs(): Promise<Record<"door" | "crest" | "frieze", Texture>> {
  const loader = new TextureLoader();
  const [door, crest, frieze] = await Promise.all((["door", "crest", "frieze"] as const).map(async (name) => {
    const texture = await loader.loadAsync(beside(`gebyok/${name}.jpg`));
    texture.anisotropy = 8;
    return texture;
  })) as [Texture, Texture, Texture];
  return { door, crest, frieze };
}
export type Kit = Awaited<ReturnType<typeof craft>>;
export async function craft(stage: Stage, page: HTMLElement) {
  const made = tools(stage.time);
  const { std } = made;
  const tones = tonesOf(page);
  const pictures = await reliefs();
  const teak = std(made.wood, { color: new Color(1.9, 1.7, 1.55), roughness: 0.5, metalness: 0.05 });
  const gold = std(null, { color: new Color(tones.gold), roughness: 0.3, metalness: 0.9 });
  const dark = std(null, { color: new Color(tones.dark), roughness: 0.8 });
  const copper = std(null, { color: 0xb5623a, roughness: 0.3, metalness: 0.9 });
  const stone = std(null, { color: 0x8c8479, roughness: 0.9 });
  /** Shingles of ironwood. */
  const shingles = std(paint(512, 512, (c) => {
    c.fillStyle = "#2c150b";
    c.fillRect(0, 0, 512, 512);
    for (const row of range(8)) for (const i of range(9)) {
      const tone = 0.75 + random() * 0.5;
      c.fillStyle = `rgb(${112 * tone},${58 * tone},${34 * tone})`;
      c.beginPath();
      c.roundRect(i * 64 - (row % 2) * 32 + 2, 512 - (row + 1) * 64, 60, 61, [0, 0, 16, 16]);
      c.fill();
    }
  }), { roughness: 0.75, side: DoubleSide });
  /** Kawung with gold on the color of the page, for what is made of cloth. */
  const printed = (ground: string, size: number, line = "#dcae5e") => std(paint(512, 512, (c) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, 512, 512);
    const cell = 512 / size;
    for (const i of range(size * 2 + 1)) for (const k of range(size * 2 + 1)) if ((i + k) % 2 === 0) for (const turn of range(4)) {
      c.save();
      c.translate((i * cell) / 2, (k * cell) / 2);
      c.rotate(turn * 1.5708 + 0.7854);
      c.strokeStyle = line;
      c.lineWidth = cell * 0.018;
      for (const r of [0.15, 0.09]) {
        c.beginPath();
        c.ellipse(cell * 0.18, 0, cell * r, cell * r * 0.5, 0, 0, TURN);
        c.stroke();
      }
      c.fillStyle = line;
      c.beginPath();
      c.arc(cell * 0.18, 0, cell * 0.012, 0, TURN);
      c.fill();
      c.restore();
    }
  }), { roughness: 0.8, side: DoubleSide });
  const ways = (picture: Texture) => ({ look: carved(picture, true, 1.5), shadow: shadowOf(picture), solid: carved(picture, false, 1.5) });
  const open = { door: ways(pictures.door), crest: ways(pictures.crest), frieze: ways(pictures.frieze) };
  const ROUND = new CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0);
  return { ...made, tones, teak, gold, dark, copper, stone, shingles, printed, open, ROUND };
}
