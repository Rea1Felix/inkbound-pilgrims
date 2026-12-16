// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Procedural Rice-Paper World &
// Sacred Color Event Cinema (Gold Return & Green Sprout)
// Owned exclusively by @art-audio
// Strict monochrome sumi ink on warm xuan rice paper (#faf8f3) across the
// entire game, except ONLY the two sacred color events:
//   1. gold_return  (#d4a238 / #f0c95e) — 金色一瞬
//   2. green_sprout (#3b7a4c / #5ca46a) — 陪伴結局之綠芽
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import type {
  ActiveColorEvent,
  CombatImpactType,
  GameScreen,
  InkPaperCanvasProps,
  MapNodeType,
  StoryAct,
} from '../types/game';

interface InkMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  isLetterSlip?: boolean;
  rot?: number;
  vRot?: number;
}

interface WaterRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  maxRx: number;
}

interface ColorParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
  life: number;
  maxLife: number;
}

interface BranchCrack {
  points: Array<{ x: number; y: number }>;
  delay: number;
}

const CANVAS_KEYFRAMES_ID = 'ip-paper-canvas-keyframes';

function ensureCanvasKeyframes(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(CANVAS_KEYFRAMES_ID)) return;
  const style = document.createElement('style');
  style.id = CANVAS_KEYFRAMES_ID;
  style.textContent = `
    @keyframes ip-sacred-banner-in {
      0% { opacity: 0; transform: translate(-50%, -44%) scale(0.95); letter-spacing: 0.28em; visibility: visible; }
      20% { opacity: 1; transform: translate(-50%, -50%) scale(1); letter-spacing: 0.22em; visibility: visible; }
      76% { opacity: 1; transform: translate(-50%, -50%) scale(1); letter-spacing: 0.22em; visibility: visible; }
      100% { opacity: 0; transform: translate(-50%, -54%) scale(1.02); letter-spacing: 0.26em; visibility: hidden; }
    }
    @keyframes ip-green-banner-in {
      0% { opacity: 0; transform: translate(-50%, -42%) scale(0.96); letter-spacing: 0.26em; visibility: visible; }
      20% { opacity: 1; transform: translate(-50%, -50%) scale(1); letter-spacing: 0.22em; visibility: visible; }
      74% { opacity: 1; transform: translate(-50%, -50%) scale(1); letter-spacing: 0.22em; visibility: visible; }
      100% { opacity: 0; transform: translate(-50%, -56%) scale(1.01); letter-spacing: 0.24em; visibility: hidden; }
    }
    @keyframes ip-impact-bell-ripple {
      0% { transform: scale(0.16); opacity: 0.52; }
      35% { opacity: 0.34; }
      100% { transform: scale(1.32); opacity: 0; }
    }
    @keyframes ip-impact-lantern-pulse {
      0% { transform: scale(0.45); opacity: 0; }
      24% { opacity: 0.85; }
      100% { transform: scale(1.22); opacity: 0; }
    }
    @keyframes ip-impact-boss-frame {
      0% { opacity: 0.52; transform: translate3d(0, 0, 0); }
      22% { opacity: 0.44; transform: translate3d(-4px, 2px, 0); }
      46% { opacity: 0.32; transform: translate3d(4px, -2px, 0); }
      72% { opacity: 0.16; transform: translate3d(-2px, 1px, 0); }
      100% { opacity: 0; transform: translate3d(0, 0, 0); }
    }
    @keyframes ip-impact-boss-reduced {
      0% { opacity: 0.36; }
      100% { opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}

/** Generates a lightweight reusable 256x256 warm xuan-paper fiber grain tile */
function createRicePaperTile(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 256;
  tile.height = 256;
  const ctx = tile.getContext('2d');
  if (!ctx) return null;

  // Warm tactile rice-paper base
  ctx.fillStyle = '#faf8f3';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle paper tooth micro-specks
  let seed = 11892217;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const shade = rand() > 0.5 ? 'rgba(17,17,17,0.022)' : 'rgba(255,255,255,0.28)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 1 + rand() * 1.4, 1 + rand() * 1.4);
  }

  // Organic mulberry paper fibers (ultra-delicate short curved hairlines)
  ctx.lineWidth = 0.65;
  for (let i = 0; i < 95; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 5 + rand() * 16;
    const angle = rand() * Math.PI * 2;
    const cx = x + Math.cos(angle + 0.35) * (len * 0.5);
    const cy = y + Math.sin(angle + 0.35) * (len * 0.5);
    const ex = x + Math.cos(angle) * len;
    const ey = y + Math.sin(angle) * len;
    ctx.strokeStyle = rand() > 0.35 ? 'rgba(24,22,19,0.032)' : 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();
  }

  return tile;
}

/** Deterministic ridge height function for atmospheric sumi-e mountain silhouettes */
function ridgeY(x: number, baseH: number, amp: number, freq: number, shift: number): number {
  return (
    baseH -
    (Math.sin(x * freq + shift) * 0.52 +
      Math.sin(x * freq * 2.13 + shift * 1.7) * 0.28 +
      Math.cos(x * freq * 0.47 - shift * 0.6) * 0.2) *
      amp
  );
}

/** Draws a single subtle planted skull-staff silhouette for Act 2 / 骸原 */
function drawDistantSkullStaff(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  h: number,
  tilt: number,
  alpha: number
): void {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.rotate(tilt);
  ctx.strokeStyle = `rgba(17,17,17,${alpha})`;
  ctx.fillStyle = `rgba(17,17,17,${alpha})`;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';

  // Staff pole
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(0, -h);
  ctx.stroke();

  // Miniature ram skull + curved horns silhouette
  const sy = -h - 3;
  ctx.beginPath();
  ctx.arc(0, sy, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-2, sy - 1);
  ctx.quadraticCurveTo(-8, sy - 5, -6, sy + 2);
  ctx.moveTo(2, sy - 1);
  ctx.quadraticCurveTo(8, sy - 5, 6, sy + 2);
  ctx.stroke();

  // Fluttering wind ribbon
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.8);
  ctx.quadraticCurveTo(7, -h * 0.74, 11, -h * 0.65);
  ctx.stroke();
  ctx.restore();
}

/** Draws a quiet fading ruined-village roof silhouette for Act 1 / 廢村 */
function drawFadingRuinRoof(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  alpha: number
): void {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);
  ctx.strokeStyle = `rgba(17,17,17,${alpha})`;
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Sloping traditional eaves
  ctx.moveTo(-22, -16);
  ctx.quadraticCurveTo(-8, -22, 0, -28);
  ctx.quadraticCurveTo(8, -22, 22, -16);
  // Broken pillars
  ctx.moveTo(-14, -17);
  ctx.lineTo(-14, 0);
  ctx.moveTo(14, -17);
  ctx.lineTo(14, -6);
  ctx.stroke();
  ctx.restore();
}

/** Generates delicate organic kintsugi gold-leaf vein paths radiating from bottom-center */
function buildGoldenVeins(w: number, h: number): BranchCrack[] {
  const cx = w * 0.5;
  const cy = h * 0.62;
  const angles = [-2.55, -2.15, -1.78, -1.36, -0.98, -0.58, 0.35, 2.75];
  return angles.map((ang, idx) => {
    const pts: Array<{ x: number; y: number }> = [{ x: cx, y: cy }];
    let px = cx;
    let py = cy;
    let curAng = ang;
    const steps = 11;
    const stepLen = Math.min(w, h) * 0.048;
    for (let s = 0; s < steps; s++) {
      curAng += Math.sin(idx * 3.1 + s * 1.4) * 0.24;
      px += Math.cos(curAng) * stepLen * (0.85 + (s % 3) * 0.14);
      py += Math.sin(curAng) * stepLen * (0.85 + ((s + 1) % 3) * 0.12);
      pts.push({ x: px, y: py });
    }
    return { points: pts, delay: idx * 0.045 };
  });
}

/** Draws a delicate curved botanical leaf at position (x, y) oriented along angle */
function drawSproutLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  length: number,
  alpha: number
): void {
  if (length <= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = `rgba(92, 164, 106, ${alpha * 0.36})`;
  ctx.strokeStyle = `rgba(59, 122, 76, ${alpha * 0.92})`;
  ctx.lineWidth = 1.65;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.32, -length * 0.36, length * 0.78, -length * 0.28, length, 0);
  ctx.bezierCurveTo(length * 0.78, length * 0.28, length * 0.32, length * 0.36, 0, 0);
  ctx.fill();
  ctx.stroke();

  // Midrib vein
  ctx.lineWidth = 0.95;
  ctx.strokeStyle = `rgba(59, 122, 76, ${alpha * 0.68})`;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(length * 0.82, 0);
  ctx.stroke();
  ctx.restore();
}

export const InkPaperCanvas: React.FC<InkPaperCanvasProps> = ({
  act,
  screen,
  nodeType,
  colorEvent,
  colorEventBannerText = null,
  averageInkRatio = 1,
  impactEffect = null,
  reducedMotion = false,
  onColorEventComplete,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastImpactSeqRef = useRef<number>(-1);

  const [activeImpact, setActiveImpact] = useState<{
    type: Exclude<CombatImpactType, 'none'>;
    seq: number;
  } | null>(null);

  // Keep latest props accessible inside single persistent rAF loop without recreating canvas
  const stateRef = useRef<{
    act: StoryAct;
    screen: GameScreen;
    nodeType?: MapNodeType;
    colorEvent: ActiveColorEvent;
    targetInkRatio: number;
    smoothInkRatio: number;
    pointerX: number;
    pointerY: number;
    reducedMotion: boolean;
    bossShakeUntilTs: number;
    bossShakeStartTs: number;
  }>({
    act,
    screen,
    nodeType,
    colorEvent,
    targetInkRatio: averageInkRatio,
    smoothInkRatio: averageInkRatio,
    pointerX: 0,
    pointerY: 0,
    reducedMotion,
    bossShakeUntilTs: 0,
    bossShakeStartTs: 0,
  });

  stateRef.current.act = act;
  stateRef.current.screen = screen;
  stateRef.current.nodeType = nodeType;
  stateRef.current.colorEvent = colorEvent;
  stateRef.current.targetInkRatio = Math.max(0.08, Math.min(1, averageInkRatio));
  stateRef.current.reducedMotion = reducedMotion;

  const completeCallbackRef = useRef(onColorEventComplete);
  completeCallbackRef.current = onColorEventComplete;

  const [bannerVisible, setBannerVisible] = useState(false);

  useEffect(() => {
    ensureCanvasKeyframes();
  }, []);

  useEffect(() => {
    if (!impactEffect || impactEffect.type === 'none') return;
    if (impactEffect.seq === lastImpactSeqRef.current) return;
    lastImpactSeqRef.current = impactEffect.seq;

    const kind = impactEffect.type;
    if (kind === 'boss_shake' && !stateRef.current.reducedMotion) {
      const now = performance.now();
      stateRef.current.bossShakeStartTs = now;
      stateRef.current.bossShakeUntilTs = now + 240;
    }

    setActiveImpact({ type: kind, seq: impactEffect.seq });
    const durMs = kind === 'boss_shake' ? 280 : kind === 'bell_wave' ? 820 : 760;
    const timer = window.setTimeout(() => {
      setActiveImpact((prev) => (prev && prev.seq === impactEffect.seq ? null : prev));
    }, durMs);
    return () => window.clearTimeout(timer);
  }, [impactEffect]);

  useEffect(() => {
    if (colorEvent === 'none' || !colorEventBannerText) {
      setBannerVisible(false);
      return;
    }
    setBannerVisible(true);
    const timer = window.setTimeout(() => {
      setBannerVisible(false);
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [colorEvent, colorEventBannerText]);

  // --------------------------------------------------------------------------
  // 1. Persistent Monochrome Rice-Paper & Sumi-e Landscape Backdrop Canvas
  // --------------------------------------------------------------------------
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tile = createRicePaperTile();
    let paperPattern: CanvasPattern | null = tile ? ctx.createPattern(tile, 'repeat') : null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (tile) {
        paperPattern = ctx.createPattern(tile, 'repeat');
      }
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      stateRef.current.pointerX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      stateRef.current.pointerY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Seed floating ink motes + occasional drifting blank-letter slips
    const motes: InkMote[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: 0.12 + Math.random() * 0.28,
      vy: -0.06 - Math.random() * 0.14,
      r: 0.9 + Math.random() * 1.9,
      alpha: 0.08 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      isLetterSlip: i < 4,
      rot: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 0.012,
    }));

    const ripples: WaterRipple[] = [];
    let nextRippleAt = 0.6;
    let rafId = 0;
    const startTs = performance.now();

    const renderFrame = (now: number) => {
      const st = stateRef.current;
      const t = st.reducedMotion ? 0 : (now - startTs) * 0.001;

      // Smoothly ease world whiteness based on party ink ratio
      st.smoothInkRatio += (st.targetInkRatio - st.smoothInkRatio) * 0.03;
      const inkDensity = 0.28 + st.smoothInkRatio * 0.72; // Low ink -> starker white realm!

      const isWell =
        st.colorEvent !== 'green_sprout' &&
        (st.nodeType === 'well' ||
          (st.act === 3 && (st.screen === 'ending' || st.screen === 'combat')) ||
          (st.act === 3 && st.screen === 'event'));
      const isCult = st.nodeType === 'cult_territory' || (st.act === 2 && st.screen !== 'camp' && st.screen !== 'market');
      const isUnwritten = st.nodeType === 'unwritten';
      const isCamp = st.screen === 'camp' || st.nodeType === 'camp' || st.screen === 'market';
      const isAct1Wind = st.act === 1 || st.nodeType === 'station' || st.nodeType === 'ruined_village';

      const px = st.reducedMotion ? 0 : st.pointerX * 14;
      const py = st.reducedMotion ? 0 : st.pointerY * 6;

      // Damped 240ms boss-hit micro-shake directly on backdrop transform
      let shakeX = 0;
      let shakeY = 0;
      if (!st.reducedMotion && now < st.bossShakeUntilTs) {
        const elapsedMs = now - st.bossShakeStartTs;
        const p = Math.max(0, Math.min(1, elapsedMs / 240));
        const damp = (1 - p) * (1 - p);
        shakeX = Math.sin(elapsedMs * 0.085) * 4.5 * damp;
        shakeY = Math.cos(elapsedMs * 0.11) * 2.8 * damp;
      }

      ctx.save();
      if (shakeX !== 0 || shakeY !== 0) {
        ctx.translate(shakeX, shakeY);
      }

      // 1. Tactile Xuan Rice-Paper Base
      if (paperPattern) {
        ctx.fillStyle = paperPattern;
        ctx.fillRect(-10, -10, width + 20, height + 20);
      } else {
        ctx.fillStyle = '#faf8f3';
        ctx.fillRect(-10, -10, width + 20, height + 20);
      }

      // Fade toward stark pure white paper when party ink is dangerously low
      if (st.smoothInkRatio < 0.7) {
        const whiteWash = (0.7 - st.smoothInkRatio) * 0.65;
        ctx.fillStyle = `rgba(255, 255, 255, ${whiteWash.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
      }

      // Soft monochrome atmospheric depth vignette (stronger at camp/well for intimate stillness)
      const vigStrength = isCamp ? 0.11 : isWell ? 0.09 : 0.055;
      const vig = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        Math.min(width, height) * 0.25,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.76
      );
      vig.addColorStop(0, 'rgba(255,255,255,0)');
      vig.addColorStop(1, `rgba(17,17,17,${(vigStrength * inkDensity).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, width, height);

      // 2. Parallax Sumi-e Mountain Ranges (farthest = palest into white paper)
      const drawMountainLayer = (
        baseYFrac: number,
        amp: number,
        freq: number,
        shift: number,
        fillAlpha: number,
        strokeAlpha: number,
        parallaxScale: number
      ) => {
        const baseH = height * baseYFrac + py * parallaxScale;
        const offsetX = t * (3.2 * parallaxScale) + px * parallaxScale;

        ctx.beginPath();
        ctx.moveTo(-20, height + 20);
        const step = Math.max(16, Math.floor(width / 54));
        for (let x = -20; x <= width + 30; x += step) {
          const y = ridgeY(x + offsetX, baseH, amp, freq, shift);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width + 30, height + 20);
        ctx.closePath();

        // Mountain ink wash fading softly into white paper toward its base
        const grad = ctx.createLinearGradient(0, baseH - amp, 0, baseH + amp * 1.9);
        grad.addColorStop(0, `rgba(17,17,17,${(fillAlpha * inkDensity).toFixed(4)})`);
        grad.addColorStop(0.7, `rgba(17,17,17,${(fillAlpha * 0.25 * inkDensity).toFixed(4)})`);
        grad.addColorStop(1, 'rgba(250,248,243,0)');
        ctx.fillStyle = grad;
        ctx.fill();

        // Crisp delicate ridge brush contour
        ctx.beginPath();
        for (let x = -20; x <= width + 30; x += step) {
          const y = ridgeY(x + offsetX, baseH, amp, freq, shift);
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(17,17,17,${(strokeAlpha * inkDensity).toFixed(4)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      };

      // Far ghostly white-faded peaks
      drawMountainLayer(0.66, height * 0.085, 0.0032, 0.7, 0.032, 0.055, 0.35);
      // Mid sumi-e mountains
      drawMountainLayer(0.75, height * 0.068, 0.0046, 2.4, 0.052, 0.095, 0.65);

      // 3. Act / Node-Specific Silhouette Props on the Mid-Ground Ridge
      if (isCult && !isWell) {
        // 骸原 — Planted Skull-Staffs along the distant desolate ridge
        const staffPositions = [0.12, 0.21, 0.34, 0.67, 0.79, 0.88];
        const midBase = height * 0.77 + py * 0.65;
        staffPositions.forEach((frac, idx) => {
          const sx = width * frac + px * 0.75;
          const sy = ridgeY(sx + t * 2.0, midBase, height * 0.05, 0.0046, 2.4) + 12;
          const h = 24 + (idx % 3) * 11;
          const tilt = (idx % 2 === 0 ? -1 : 1) * (0.06 + (idx % 3) * 0.04);
          drawDistantSkullStaff(ctx, sx, sy, h, tilt, 0.17 * inkDensity);
        });
      } else if (isAct1Wind && !isWell && !isCamp) {
        // Act 1 — Sparse fading ruined village eaves in the distant mist
        const ruinXs = [0.16, 0.81];
        const midBase = height * 0.76 + py * 0.65;
        ruinXs.forEach((frac, idx) => {
          const rx = width * frac + px * 0.65;
          const ry = ridgeY(rx + t * 1.8, midBase, height * 0.045, 0.0046, 2.4) + 14;
          drawFadingRuinRoof(ctx, rx, ry, idx === 0 ? 0.95 : 0.72, 0.13 * inkDensity);
        });
      }

      // 4. Lower Horizon: Either Reflective Black Mirror Pool (源頭之井) OR Minimal Dry-Brush Ground & Grass
      if (isWell) {
        // 源頭之井 — THE ONLY REFLECTIVE BLACK SURFACE IN THE ENTIRE WORLD!
        const waterTop = height * 0.79;
        const poolGrad = ctx.createLinearGradient(0, waterTop, 0, height);
        poolGrad.addColorStop(0, `rgba(17,17,17,${(0.08 * inkDensity).toFixed(3)})`);
        poolGrad.addColorStop(0.14, `rgba(16,16,16,${(0.76 * inkDensity).toFixed(3)})`);
        poolGrad.addColorStop(0.42, `rgba(12,12,12,${(0.9 * inkDensity).toFixed(3)})`);
        poolGrad.addColorStop(1, `rgba(8,8,8,${(0.95 * inkDensity).toFixed(3)})`);
        ctx.fillStyle = poolGrad;
        ctx.fillRect(0, waterTop, width, height - waterTop);

        // Crisp glossy pale specular mirror band across the black water
        const sheen = ctx.createLinearGradient(0, waterTop, 0, waterTop + (height - waterTop) * 0.45);
        sheen.addColorStop(0, 'rgba(250,248,243,0.42)');
        sheen.addColorStop(0.35, 'rgba(250,248,243,0.1)');
        sheen.addColorStop(1, 'rgba(250,248,243,0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, waterTop, width, (height - waterTop) * 0.45);

        // Subtle shimmering vertical mirror reflection streaks
        ctx.strokeStyle = 'rgba(250,248,243,0.14)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 12; i++) {
          const rx = ((i + 0.5) / 12) * width + Math.sin(t * 0.7 + i) * 14;
          const ry = waterTop + 14 + (i % 4) * 18;
          const rw = 26 + Math.sin(t * 1.4 + i * 1.7) * 12;
          ctx.beginPath();
          ctx.moveTo(rx - rw, ry);
          ctx.lineTo(rx + rw, ry);
          ctx.stroke();
        }

        // Expanding concentric mirror ripples
        if (t >= nextRippleAt) {
          ripples.push({
            x: width * (0.2 + Math.random() * 0.6),
            y: waterTop + 18 + Math.random() * Math.max(24, height - waterTop - 36),
            age: 0,
            maxAge: 3.6 + Math.random() * 1.8,
            maxRx: 68 + Math.random() * 88,
          });
          nextRippleAt = t + 1.4 + Math.random() * 1.4;
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.age += 0.016;
          if (rp.age >= rp.maxAge) {
            ripples.splice(i, 1);
            continue;
          }
          const p = rp.age / rp.maxAge;
          const rx = rp.maxRx * p;
          const ry = rx * 0.21;
          const alpha = (1 - p) * 0.34;
          ctx.strokeStyle = `rgba(250,248,243,${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.25 - p * 0.6;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Minimal dry-brush horizon line & swaying sparse grass tufts
        const groundY = height * 0.91 + py * 0.9;
        ctx.strokeStyle = `rgba(17,17,17,${(0.16 * inkDensity).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(width * 0.04, groundY);
        ctx.bezierCurveTo(
          width * 0.32,
          groundY - 4,
          width * 0.68,
          groundY + 5,
          width * 0.96,
          groundY - 2
        );
        ctx.stroke();

        // Broken secondary dry-brush stroke
        ctx.strokeStyle = `rgba(17,17,17,${(0.09 * inkDensity).toFixed(3)})`;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(width * 0.14, groundY + 7);
        ctx.lineTo(width * 0.44, groundY + 6);
        ctx.moveTo(width * 0.58, groundY + 8);
        ctx.lineTo(width * 0.85, groundY + 6);
        ctx.stroke();

        // Sparse swaying grass clusters matching the animal traveler portraits
        const tufts = [0.08, 0.19, 0.33, 0.69, 0.83, 0.92];
        const windAmp = isCult ? 5.2 : isAct1Wind ? 3.8 : 2.1;
        ctx.strokeStyle = `rgba(17,17,17,${(0.2 * inkDensity).toFixed(3)})`;
        ctx.lineWidth = 1.3;
        tufts.forEach((frac, idx) => {
          const gx = width * frac + px * 0.9;
          const sway = Math.sin(t * (1.3 + (idx % 3) * 0.25) + idx * 1.4) * windAmp;
          const blades = [
            { dx: -5, h: 11 + (idx % 2) * 4 },
            { dx: 0, h: 16 + (idx % 3) * 4 },
            { dx: 5, h: 10 + ((idx + 1) % 2) * 5 },
          ];
          blades.forEach((b) => {
            ctx.beginPath();
            ctx.moveTo(gx + b.dx * 0.35, groundY);
            ctx.quadraticCurveTo(
              gx + b.dx * 0.8 + sway * 0.5,
              groundY - b.h * 0.55,
              gx + b.dx + sway,
              groundY - b.h
            );
            ctx.stroke();
          });
        });
      }

      // 5. 未寫之處 — Drifting White Paper Fog Veils
      if (isUnwritten) {
        for (let i = 0; i < 4; i++) {
          const fogY = height * (0.24 + i * 0.18);
          const drift = Math.sin(t * 0.35 + i * 1.8) * width * 0.12;
          const fg = ctx.createRadialGradient(
            width * (0.28 + (i % 2) * 0.44) + drift,
            fogY,
            10,
            width * (0.28 + (i % 2) * 0.44) + drift,
            fogY,
            width * 0.36
          );
          fg.addColorStop(0, 'rgba(255,255,255,0.68)');
          fg.addColorStop(0.55, 'rgba(250,248,243,0.34)');
          fg.addColorStop(1, 'rgba(250,248,243,0)');
          ctx.fillStyle = fg;
          ctx.fillRect(0, fogY - width * 0.22, width, width * 0.44);
        }
      }

      // 6. Drifting Ink Motes & Occasional Tumbling Undelivered Letter Slips
      const windSpeed = st.reducedMotion
        ? 0.08
        : isCult
        ? 1.8
        : isAct1Wind
        ? 1.25
        : isCamp
        ? 0.55
        : 0.9;
      motes.forEach((m) => {
        if (!st.reducedMotion) {
          m.x += m.vx * windSpeed + Math.sin(t * 0.6 + m.phase) * 0.14;
          m.y += isCamp ? m.vy * 1.6 : m.vy + Math.cos(t * 0.5 + m.phase) * 0.08;
        }

        if (m.x > width + 24) m.x = -20;
        if (m.x < -24) m.x = width + 20;
        if (m.y < -20) m.y = height + 16;
        if (m.y > height + 20) m.y = -16;

        const a = m.alpha * inkDensity;
        if (m.isLetterSlip && isAct1Wind && !isWell) {
          // Tiny tumbling white xuan-paper letter slip outlined in thin ink
          if (!st.reducedMotion) {
            m.rot = (m.rot ?? 0) + (m.vRot ?? 0.008);
          }
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(m.rot ?? 0);
          ctx.fillStyle = `rgba(250,248,243,${(a * 2.2).toFixed(3)})`;
          ctx.strokeStyle = `rgba(17,17,17,${(a * 1.15).toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.fillRect(-5, -3.2, 10, 6.4);
          ctx.strokeRect(-5, -3.2, 10, 6.4);
          ctx.restore();
        } else {
          ctx.fillStyle = `rgba(17,17,17,${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      ctx.restore();

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  // --------------------------------------------------------------------------
  // 2. Sacred Color Event Cinema Overlay Canvas (Gold Return & Green Sprout)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (colorEvent === 'none') return;
    const canvas = fxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let completed = false;
    const startTs = performance.now();

    const veins = colorEvent === 'gold_return' ? buildGoldenVeins(width, height) : [];
    const particles: ColorParticle[] = Array.from(
      { length: colorEvent === 'gold_return' ? 56 : 36 },
      () => ({
        x:
          colorEvent === 'gold_return'
            ? width * (0.28 + Math.random() * 0.44)
            : width * (0.14 + Math.random() * 0.72),
        y:
          colorEvent === 'gold_return'
            ? height * (0.45 + Math.random() * 0.35)
            : height * (0.62 + Math.random() * 0.36),
        vx: (Math.random() - 0.5) * 0.75,
        vy: -0.55 - Math.random() * 1.2,
        r: 1.4 + Math.random() * 2.8,
        alpha: 0.45 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        life: Math.random() * 0.4,
        maxLife: 2.2 + Math.random() * 1.8,
      })
    );

    const renderColorEvent = (now: number) => {
      const elapsed = (now - startTs) * 0.001;
      ctx.clearRect(0, 0, width, height);

      if (colorEvent === 'gold_return') {
        // SACRED COLOR 1: 「金色一瞬」 — Luminous Gold-Leaf Return Bloom (3.9s)
        const duration = 3.9;
        const p = Math.min(1, elapsed / duration);
        // Smooth envelope: gentle fast rise -> held golden stillness -> tranquil dissolve
        const env =
          p < 0.18
            ? p / 0.18
            : p < 0.68
            ? 1
            : Math.max(0, 1 - (p - 0.68) / 0.32);

        const cx = width * 0.5;
        const cy = height * 0.58;

        // Warm golden ivory radial bloom across the xuan paper
        const bloom = ctx.createRadialGradient(
          cx,
          cy,
          12,
          cx,
          cy,
          Math.max(width, height) * (0.42 + p * 0.38)
        );
        bloom.addColorStop(0, `rgba(240, 201, 94, ${(0.34 * env).toFixed(3)})`);
        bloom.addColorStop(0.45, `rgba(212, 162, 56, ${(0.16 * env).toFixed(3)})`);
        bloom.addColorStop(1, 'rgba(212, 162, 56, 0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, width, height);

        // Expanding concentric kintsugi well rings
        [0, 0.22, 0.46].forEach((delay, idx) => {
          const rp = Math.max(0, Math.min(1, (elapsed - delay) / 2.2));
          if (rp <= 0) return;
          const r = rp * Math.max(width, height) * 0.56;
          const ringAlpha = (1 - rp) * env * (0.72 - idx * 0.15);
          ctx.strokeStyle = idx === 0 ? `rgba(240,201,94,${ringAlpha.toFixed(3)})` : `rgba(212,162,56,${ringAlpha.toFixed(3)})`;
          ctx.lineWidth = 2.6 - idx * 0.6;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        });

        // Hairline kintsugi gold-leaf veins mending the white paper
        veins.forEach((v) => {
          const vp = Math.max(0, Math.min(1, (elapsed - v.delay) / 1.15));
          if (vp <= 0) return;
          const segCount = Math.floor(vp * (v.points.length - 1));
          ctx.strokeStyle = `rgba(212, 162, 56, ${(0.62 * env).toFixed(3)})`;
          ctx.lineWidth = 1.65;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(v.points[0].x, v.points[0].y);
          for (let i = 1; i <= segCount; i++) {
            ctx.lineTo(v.points[i].x, v.points[i].y);
          }
          ctx.stroke();
        });

        // Ascending golden leaf motes (remembered names!)
        particles.forEach((pt) => {
          pt.x += pt.vx + Math.sin(elapsed * 2.2 + pt.phase) * 0.45;
          pt.y += pt.vy;
          const a = pt.alpha * env;
          ctx.fillStyle = `rgba(240, 201, 94, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(212, 162, 56, ${(a * 0.65).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        });

        if (elapsed >= duration && !completed) {
          completed = true;
          completeCallbackRef.current?.();
          return;
        }
      } else if (colorEvent === 'green_sprout') {
        // SACRED COLOR 2: 「陪伴結局」 — Living Botanical Green Sprouts on White Paper!
        const stayAliveOnEnding = stateRef.current.screen === 'ending';
        const nonEndingDuration = 5.4;
        const fadeOut = stayAliveOnEnding
          ? 1
          : elapsed < 4.2
          ? 1
          : Math.max(0, 1 - (elapsed - 4.2) / 1.2);

        // Soft botanical emerald-white horizon glow at bottom edge
        const baseGlow = ctx.createLinearGradient(0, height * 0.68, 0, height);
        baseGlow.addColorStop(0, 'rgba(92, 164, 106, 0)');
        baseGlow.addColorStop(1, `rgba(92, 164, 106, ${(0.14 * Math.min(1, elapsed / 1.6) * fadeOut).toFixed(3)})`);
        ctx.fillStyle = baseGlow;
        ctx.fillRect(0, height * 0.68, width, height * 0.32);

        // Organic arching sprouts framing the left/right flanks & low bottom edge so center prose & CTA stay unobstructed
        const sprouts = [
          { x: width * 0.08, maxH: Math.min(240, height * 0.32), bend: 36, delay: 0.25, leaves: 5 },
          { x: width * 0.17, maxH: Math.min(165, height * 0.21), bend: 24, delay: 0.55, leaves: 4 },
          { x: width * 0.92, maxH: Math.min(235, height * 0.31), bend: -34, delay: 0.35, leaves: 5 },
          { x: width * 0.83, maxH: Math.min(160, height * 0.2), bend: -22, delay: 0.65, leaves: 4 },
          { x: width * 0.33, maxH: Math.min(62, height * 0.075), bend: -14, delay: 0.9, leaves: 2 },
          { x: width * 0.67, maxH: Math.min(64, height * 0.078), bend: 14, delay: 1.0, leaves: 2 },
          { x: width * 0.5, maxH: Math.min(30, height * 0.038), bend: 6, delay: 0.15, leaves: 1 },
        ];

        sprouts.forEach((sp, idx) => {
          const gp = Math.max(0, Math.min(1, (elapsed - sp.delay) / 2.2));
          if (gp <= 0) return;
          // Smooth ease-out botanical growth
          const ease = 1 - Math.pow(1 - gp, 3);
          const sway = Math.sin(elapsed * 1.15 + idx * 1.3) * 6 * ease;
          const h = sp.maxH * ease;

          const startX = sp.x;
          const startY = height + 4;
          const ctrlX = startX + sp.bend * 0.45 + sway * 0.4;
          const ctrlY = startY - h * 0.55;
          const tipX = startX + sp.bend * ease + sway;
          const tipY = startY - h;

          // Hand-inked green stem
          ctx.strokeStyle = `rgba(59, 122, 76, ${(0.92 * fadeOut).toFixed(3)})`;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
          ctx.stroke();

          // Unfurling paired leaves along the stem
          for (let l = 1; l <= sp.leaves; l++) {
            const frac = l / (sp.leaves + 0.3);
            if (ease < frac * 0.75) continue;
            const leafGrow = Math.min(1, (ease - frac * 0.75) / 0.35);
            const u = frac;
            const lx = (1 - u) * (1 - u) * startX + 2 * (1 - u) * u * ctrlX + u * u * tipX;
            const ly = (1 - u) * (1 - u) * startY + 2 * (1 - u) * u * ctrlY + u * u * tipY;
            const side = l % 2 === 0 ? 1 : -1;
            const leafLen = (18 + (1 - frac) * 14) * leafGrow;
            const angle = -Math.PI / 2 + side * (0.72 + Math.sin(elapsed * 1.4 + l) * 0.05);
            drawSproutLeaf(ctx, lx, ly, angle, leafLen, fadeOut);
          }

          // Crown bud at the tip
          drawSproutLeaf(ctx, tipX, tipY, -Math.PI / 2 + (sp.bend > 0 ? 0.2 : -0.2), 16 * ease, fadeOut);
        });

        // Floating gentle spring pollen / leaf-light motes
        particles.forEach((pt) => {
          pt.x += pt.vx * 0.65 + Math.sin(elapsed * 1.4 + pt.phase) * 0.35;
          pt.y += pt.vy * 0.62;
          if (pt.y < height * 0.15) {
            pt.y = height + 8;
            pt.x = width * (0.1 + Math.random() * 0.8);
          }
          const a = pt.alpha * 0.75 * Math.min(1, elapsed / 1.5) * fadeOut;
          ctx.fillStyle = `rgba(92, 164, 106, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
        });

        if (!stayAliveOnEnding && elapsed >= nonEndingDuration && !completed) {
          completed = true;
          completeCallbackRef.current?.();
          return;
        }
      }

      rafId = window.requestAnimationFrame(renderColorEvent);
    };

    rafId = window.requestAnimationFrame(renderColorEvent);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [colorEvent]);

  return (
    <>
      {/* Persistent monochrome sumi-e rice-paper backdrop */}
      <canvas
        ref={bgCanvasRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Lightweight transient monochrome combat kinesthetics overlay (unmounts when idle) */}
      {activeImpact && (
        <div
          key={`impact-${activeImpact.seq}`}
          aria-hidden="true"
          data-combat-impact={activeImpact.type}
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 55,
            overflow: 'hidden',
          }}
        >
          {activeImpact.type === 'bell_wave' && (
            <svg
              viewBox="0 0 1000 1000"
              preserveAspectRatio="xMidYMid slice"
              style={{ width: '100%', height: '100%', display: 'block' }}
            >
              {(reducedMotion ? [0] : [0, 0.14, 0.28]).map((delay, idx) => (
                <circle
                  key={idx}
                  cx="500"
                  cy="480"
                  r={320 + idx * 35}
                  fill="none"
                  stroke="#111111"
                  strokeWidth={2.4 - idx * 0.55}
                  strokeDasharray={idx === 1 ? '18 10 6 10' : idx === 2 ? '8 12' : undefined}
                  style={{
                    transformOrigin: '500px 480px',
                    animation: `ip-impact-bell-ripple 760ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}s forwards`,
                  }}
                />
              ))}
            </svg>
          )}

          {activeImpact.type === 'lantern_flash' && (
            <div
              style={{
                position: 'absolute',
                inset: '-10%',
                borderRadius: '50%',
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255, 255, 255, 0.78) 0%, rgba(250, 248, 243, 0.42) 38%, rgba(250, 248, 243, 0) 72%)',
                boxShadow: 'inset 0 0 0 1.5px rgba(17, 17, 17, 0.16)',
                animation: `ip-impact-lantern-pulse ${reducedMotion ? 360 : 700}ms ease-out forwards`,
              }}
            />
          )}

          {activeImpact.type === 'boss_shake' && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                boxShadow: 'inset 0 0 90px rgba(17, 17, 17, 0.36)',
                border: '2px solid rgba(17, 17, 17, 0.22)',
                animation: reducedMotion
                  ? 'ip-impact-boss-reduced 220ms ease-out forwards'
                  : 'ip-impact-boss-frame 240ms ease-out forwards',
              }}
            />
          )}
        </div>
      )}

      {/* Elevated Sacred Color Cinema overlay (STRICTLY ONLY for gold_return or green_sprout) */}
      {colorEvent !== 'none' && (
        <div
          aria-live="polite"
          data-color-event={colorEvent}
          style={{
            position: 'fixed',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 80,
          }}
        >
          <canvas
            ref={fxCanvasRef}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100vw',
              height: '100vh',
              pointerEvents: 'none',
            }}
          />

          {/* Poetic calligraphic banner for Gold Return / Green Sprout (fades cleanly after 3.8s) */}
          {bannerVisible && colorEventBannerText && (
            <div
              key={`${colorEvent}-${colorEventBannerText}`}
              style={{
                position: 'absolute',
                left: '50%',
                top: '46%',
                transform: 'translate(-50%, -50%)',
                padding: '16px 36px',
                backgroundColor: 'rgba(250, 248, 243, 0.94)',
                border:
                  colorEvent === 'gold_return'
                    ? '1.5px solid #d4a238'
                    : '1.5px solid #3b7a4c',
                boxShadow:
                  colorEvent === 'gold_return'
                    ? '0 0 36px rgba(240, 201, 94, 0.45), inset 0 0 0 4px rgba(212, 162, 56, 0.18)'
                    : '0 0 28px rgba(92, 164, 106, 0.34), inset 0 0 0 4px rgba(59, 122, 76, 0.14)',
                fontFamily: '"Noto Serif TC", serif',
                fontWeight: 700,
                fontSize: 'clamp(1.05rem, 2.2vw, 1.55rem)',
                letterSpacing: '0.22em',
                color: colorEvent === 'gold_return' ? '#9e721a' : '#2d633b',
                textAlign: 'center',
                whiteSpace: 'nowrap',
                animation:
                  colorEvent === 'gold_return'
                    ? 'ip-sacred-banner-in 3.8s ease-in-out forwards'
                    : 'ip-green-banner-in 3.8s ease-in-out forwards',
              }}
            >
              {colorEventBannerText}
            </div>
          )}
        </div>
      )}
    </>
  );
};
