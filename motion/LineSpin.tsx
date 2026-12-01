import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, Easing } from 'remotion';

const MARK = 'M531 0C541 0 550 2 558 7L616 41C633 51 643 66 643 85V354C643 375 633 392 615 402L523 453C515 457 507 459 498 459C468 459 443 437 443 408V296C443 292 441 291 438 293L351 345C334 355 311 353 293 342L31 183V405C31 423 48 434 66 423L171 360C178 356 182 348 182 339V291L212 309V340C212 361 204 378 186 389L80 453C71 458 62 458 53 458C23 458 0 437 0 409V127C0 108 9 91 25 80L85 41C105 28 129 24 150 36L419 193C431 200 444 199 456 192L598 106C613 97 613 77 598 68L544 36C535 31 524 30 515 35L350 135L318 118L496 10C507 3 519 0 531 0ZM31 127C31 117 35 110 44 104L103 67C114 60 127 60 138 66L402 220C424 234 449 232 471 219L612 134V354C612 364 607 372 599 377L516 423C497 434 474 423 474 404V291C474 266 451 252 430 262L340 315C330 321 320 321 310 315L54 159C39 150 31 142 31 127Z';
// centre-line of each part of the ribbon, used to "draw" the filled mark
type P = [number, number][];
const PARTS: { pts: P; z: number }[] = [
  { z: 36, pts: [[197,296],[197,352],[73,440],[38,446],[15,420],[15,125],[24,92],[94,54],[120,42],[144,51],[411,207],[463,205],[607,120]] },
  { z: -36, pts: [[627,70],[627,370],[607,385],[505,440],[480,446],[458,410],[458,290],[440,274],[345,330],[300,332],[42,168]] },
  { z: 0, pts: [[607,55],[551,22],[523,18],[334,126]] },
];
const len = (p: P) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const LENS = PARTS.map((p) => len(p.pts));
const TOTAL = LENS.reduce((a, b) => a + b, 0);
const ease = Easing.bezier(0.65, 0, 0.35, 1);

export const LineSpin: React.FC = () => {
  const f = useCurrentFrame();
  const { durationInFrames: N } = useVideoConfig();
  // 0–42%: draw in while turning to face us · 42–62%: hold · 62–100%: erase while turning away
  const draw = interpolate(f, [0, N * 0.42], [0, 1], { extrapolateRight: 'clamp', easing: ease });
  const erase = interpolate(f, [N * 0.62, N], [0, 1], { extrapolateLeft: 'clamp', easing: ease });
  const rotY = interpolate(f, [0, N * 0.42, N * 0.62, N], [-62, 0, 0, 62], { easing: ease });
  const rotX = interpolate(f, [0, N * 0.42, N * 0.62, N], [14, 0, 0, -14], { easing: ease });

  // spread the drawing across the parts in order, as one continuous line
  let acc = 0;
  const dash = LENS.map((L) => {
    const a = acc / TOTAL, b = (acc + L) / TOTAL; acc += L;
    const on = Math.min(1, Math.max(0, (draw - a) / (b - a)));
    const off = Math.min(1, Math.max(0, (erase - a) / (b - a)));
    return { on, off };
  });

  return (
    <AbsoluteFill style={{ backgroundColor: '#08090A', alignItems: 'center', justifyContent: 'center', perspective: 900 }}>
      <div style={{ width: 300, height: 214, position: 'relative', transformStyle: 'preserve-3d', transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)` }}>
        {PARTS.map((p, i) => {
          const L = LENS[i];
          const { on, off } = dash[i];
          const visible = Math.max(0, on - off);
          return (
            <svg key={i} viewBox="-30 -30 704 520" style={{ position: 'absolute', inset: '-10%', width: '120%', height: '120%', overflow: 'visible', transform: `translateZ(${p.z}px) scale(${(900 - p.z) / 900})` }}>
              <defs>
                <mask id={'m' + i} maskUnits="userSpaceOnUse" x={-40} y={-40} width={724} height={540}>
                  <polyline points={p.pts.map((q) => q.join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth={50} strokeLinecap="round" strokeLinejoin="round"
                    strokeDasharray={`${visible * L} ${L * 2}`} strokeDashoffset={-off * L} opacity={visible > 0.001 ? 1 : 0} />
                </mask>
              </defs>
              <path d={MARK} fill="#F7F8F8" fillRule="evenodd" mask={`url(#m${i})`} />
            </svg>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
