// The Matte M as a real 3D centre-line, reconstructed from the isometric logo.
// Axes: +x runs down-right at 30°, +y runs down-left at 30°, +z runs straight up.
export type V3 = [number, number, number];
export const C30 = Math.cos(Math.PI / 6);

// Chain 1: small inner leg → left wall → top-left → long diagonal → into the right wall
export const CHAIN1: V3[] = [
  [0, 0, 0], [0, 0, -64], [0, 209.6, -64], [0, 209.6, 304], [0, 83.5, 304], [361.2, 83.5, 304], [361.2, -135.9, 304],
];
// Chain 2: free end (tucked behind) → top fold → right wall → base → right leg → back band → left wall
export const CHAIN2: V3[] = [
  [252.5, 94.4, 349.1], [252.5, -135.9, 349.1], [361.2, -135.9, 349.1], [361.2, -135.9, 37.1],
  [361.2, 59.3, 37.1], [361.2, 59.3, 248.9], [361.2, 215.05, 248.9], [5.4, 215.05, 248.9],
];
// screen position of [0,0,0] in the logo's 644×460 drawing
export const ORIGIN = [197, 300];

// round every corner with a small arc, like the logo's rounded joins
export function fillet(pts: V3[], r = 24, steps = 6): V3[] {
  const out: V3[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const da = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const dc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
    const rr = Math.min(r, da / 2, dc / 2);
    const p0 = b.map((v, k) => v + ((a[k] - v) * rr) / da) as V3;
    const p2 = b.map((v, k) => v + ((c[k] - v) * rr) / dc) as V3;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      out.push([0, 1, 2].map((k) => (1 - t) * (1 - t) * p0[k] + 2 * (1 - t) * t * b[k] + t * t * p2[k]) as V3);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
