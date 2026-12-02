import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing } from 'remotion';
import { CHAIN1, CHAIN2, ORIGIN, C30, fillet, V3 } from './model';

const CH = [fillet(CHAIN1), fillet(CHAIN2)];
const len3 = (p: V3[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1], q[2] - p[i][2]), 0);
const L = CH.map(len3);
const TOTAL = L[0] + L[1];
// spin around the model's own vertical centre
const ALL = CH.flat();
const CX = (Math.min(...ALL.map((p) => p[0])) + Math.max(...ALL.map((p) => p[0]))) / 2;
const CY = (Math.min(...ALL.map((p) => p[1])) + Math.max(...ALL.map((p) => p[1]))) / 2;
const ease = Easing.bezier(0.65, 0, 0.35, 1);

export const Spin3D: React.FC<{ still?: number }> = ({ still }) => {
  const f = useCurrentFrame();
  const { durationInFrames: N, width: W, height: H } = useVideoConfig();
  const draw = still != null ? 1 : interpolate(f, [0, N * 0.45], [0, 1], { extrapolateRight: 'clamp', easing: ease });
  const erase = still != null ? 0 : interpolate(f, [N * 0.62, N], [0, 1], { extrapolateLeft: 'clamp', easing: ease });
  const deg = still != null ? still : interpolate(f, [0, N * 0.45, N * 0.62, N], [-100, 0, 0, 100], { easing: ease });
  const th = (deg * Math.PI) / 180;
  const D = 3400; // camera distance: mild perspective
  const S = 0.62; // drawing units → px

  const proj = ([x, y, z]: V3) => {
    const dx = x - CX, dy = y - CY;
    const rx = dx * Math.cos(th) - dy * Math.sin(th) + CX;
    const ry = dx * Math.sin(th) + dy * Math.cos(th) + CY;
    const sx = (rx - ry) * C30, sy = (rx + ry) * 0.5 - z;
    const depth = (rx - CX + ry - CY + z - 150) / Math.sqrt(3); // toward the viewer
    const k = D / (D - depth);
    // centre of the logo drawing (322,230) relative to origin
    const ox = ORIGIN[0] - 322, oy = ORIGIN[1] - 230;
    return [W / 2 + (sx + ox) * S * k, H / 2 + (sy + oy) * S * k];
  };

  let acc = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: '#08090A' }}>
      <svg width={W} height={H}>
        {CH.map((pts, i) => {
          const a = acc / TOTAL, b = (acc + L[i]) / TOTAL; acc += L[i];
          const on = Math.min(1, Math.max(0, (draw - a) / (b - a)));
          const off = Math.min(1, Math.max(0, (erase - a) / (b - a)));
          if (on - off <= 0.0005) return null;
          return (
            <polyline key={i} points={pts.map((p) => proj(p).map((n) => n.toFixed(2)).join(',')).join(' ')}
              fill="none" stroke="#FFFFFF" strokeWidth={31 * S} strokeLinecap="round" strokeLinejoin="round"
              pathLength={1} strokeDasharray={`${on - off} 2`} strokeDashoffset={-off} />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
