/** Isometric projection for the engraved figures. */
export function iso(cx: number, cy: number) {
  return (x: number, y: number, z: number) =>
    `${(cx + (x - y) * 0.866).toFixed(1)} ${(cy + (x + y) * 0.5 - z).toFixed(1)}`;
}

export const PAPER = "#fffef8";
