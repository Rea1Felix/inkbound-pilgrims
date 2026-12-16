// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — 4-Stage Dynamic Fading Portrait
// Owned exclusively by @art-audio
// Signature visual mechanic: transforms the real hand-inked character .webp
// portraits dynamically across 滿 (vivid) → 淡 (pale) → 缺 (missing face) →
// 輪 (hollow trembling outline + dot eyes) → 白 (whispered trace in paper),
// plus live combat VFX directly on the character stage.
// ============================================================================

import React, { useEffect, useId, useMemo } from 'react';
import {
  FADING_STAGE_META,
  TRAVELER_PORTRAIT_PATHS,
  resolveAssetUrl,
  type CombatVfxEvent,
  type FadingPortraitProps,
  type FadingStage,
  type TravelerId,
} from '../types/game';

/** Calibrated face center & eye positions (% of uncropped 2:3 896x1344 character illustration) */
export interface PortraitCalibration {
  faceX: number;
  faceY: number;
  faceR: number;
  eyes: Array<{ x: number; y: number; r?: number }>;
  darkFace?: boolean; // Jiao has white dot-eyes inside a black furry head
}

export const PORTRAIT_CALIBRATION: Record<TravelerId, PortraitCalibration> = {
  ling: {
    faceX: 54.6,
    faceY: 46.2,
    faceR: 11.8,
    eyes: [
      { x: 52.2, y: 46.7, r: 1.25 },
      { x: 58.5, y: 46.2, r: 1.15 },
    ],
  },
  yu: {
    faceX: 46.0,
    faceY: 46.5,
    faceR: 12.2,
    eyes: [
      { x: 41.8, y: 46.6, r: 1.15 },
      { x: 50.4, y: 46.4, r: 1.2 },
    ],
  },
  yuan: {
    faceX: 44.6,
    faceY: 47.4,
    faceR: 11.6,
    eyes: [
      { x: 41.0, y: 47.6, r: 1.1 },
      { x: 48.0, y: 47.7, r: 1.2 },
    ],
  },
  haiweng: {
    faceX: 47.0,
    faceY: 47.1,
    faceR: 11.2,
    eyes: [
      { x: 43.8, y: 47.3, r: 1.1 },
      { x: 50.4, y: 46.8, r: 1.2 },
    ],
  },
  tuo: {
    faceX: 46.2,
    faceY: 52.6,
    faceR: 11.2,
    eyes: [
      { x: 41.4, y: 52.7, r: 1.15 },
      { x: 50.8, y: 52.8, r: 1.2 },
    ],
  },
  ying: {
    faceX: 54.6,
    faceY: 42.5,
    faceR: 10.2,
    eyes: [{ x: 54.6, y: 42.4, r: 1.2 }],
  },
  shou: {
    faceX: 47.2,
    faceY: 47.6,
    faceR: 12.8,
    eyes: [
      { x: 42.6, y: 48.6, r: 1.25 },
      { x: 51.6, y: 47.5, r: 1.3 },
    ],
  },
  deng: {
    faceX: 53.2,
    faceY: 47.0,
    faceR: 10.4,
    // Side-profile rabbit facing right: single visible eye (no floating dot on muzzle)
    eyes: [{ x: 52.3, y: 47.1, r: 1.2 }],
  },
  zhou: {
    faceX: 54.8,
    faceY: 50.0,
    faceR: 11.5,
    eyes: [
      { x: 50.6, y: 49.7, r: 1.2 },
      { x: 60.1, y: 51.0, r: 1.15 },
    ],
  },
  jiao: {
    faceX: 53.6,
    faceY: 46.2,
    faceR: 11.4,
    eyes: [
      { x: 49.8, y: 46.3, r: 1.2 },
      { x: 57.7, y: 46.3, r: 1.2 },
    ],
    darkFace: true,
  },
  zhong: {
    faceX: 41.6,
    faceY: 44.5,
    faceR: 10.2,
    eyes: [{ x: 41.9, y: 44.6, r: 1.2 }],
  },
};

interface SizeConfig {
  boxW: number;
  boxH: number;
  imgW: number;
  imgH: number;
  focusY: number; // % from top of 2:3 image centered in box
  erodeRadius: number;
}

const SIZE_CONFIG: Record<NonNullable<FadingPortraitProps['size']>, SizeConfig> = {
  xs: { boxW: 48, boxH: 48, imgW: 106, imgH: 159, focusY: 0.465, erodeRadius: 1.1 },
  sm: { boxW: 80, boxH: 96, imgW: 116, imgH: 174, focusY: 0.51, erodeRadius: 1.25 },
  md: { boxW: 140, boxH: 172, imgW: 196, imgH: 294, focusY: 0.515, erodeRadius: 1.55 },
  lg: { boxW: 188, boxH: 228, imgW: 258, imgH: 387, focusY: 0.515, erodeRadius: 1.8 },
  xl: { boxW: 244, boxH: 308, imgW: 324, imgH: 486, focusY: 0.51, erodeRadius: 1.95 },
};

const PORTRAIT_KEYFRAMES_ID = 'ip-fading-portrait-keyframes';

function ensurePortraitKeyframes(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(PORTRAIT_KEYFRAMES_ID)) return;
  const style = document.createElement('style');
  style.id = PORTRAIT_KEYFRAMES_ID;
  style.textContent = `
    @keyframes ip-breathe {
      0%, 100% { transform: translateY(0px) scale(1); }
      50% { transform: translateY(-2.5px) scale(1.008); }
    }
    @keyframes ip-ghost-tremble {
      0%, 100% { transform: translate(0px, 0px); }
      20% { transform: translate(-0.8px, -0.5px); }
      40% { transform: translate(0.9px, 0.4px); }
      60% { transform: translate(-0.5px, 0.7px); }
      80% { transform: translate(0.6px, -0.6px); }
    }
    @keyframes ip-mote-rise {
      0% { transform: translate(0px, 6px) scale(0.7); opacity: 0; }
      25% { opacity: 0.55; }
      100% { transform: translate(var(--mx, 6px), -28px) scale(0.2); opacity: 0; }
    }
    @keyframes ip-bell-ring {
      0% { transform: scale(0.35); opacity: 0.85; }
      100% { transform: scale(1.55); opacity: 0; }
    }
    @keyframes ip-lantern-halo {
      0% { transform: scale(0.65); opacity: 0; }
      30% { opacity: 0.92; }
      100% { transform: scale(1.25); opacity: 0; }
    }
    @keyframes ip-slash-sweep {
      0% { stroke-dashoffset: 180; opacity: 0.95; }
      55% { stroke-dashoffset: 0; opacity: 0.95; }
      100% { stroke-dashoffset: -30; opacity: 0; }
    }
    @keyframes ip-ink-drop-splash {
      0% { transform: translate(0, 0) scale(1); opacity: 0.9; }
      100% { transform: translate(var(--dx, 14px), var(--dy, -18px)) scale(0.2); opacity: 0; }
    }
    @keyframes ip-recoil-shake {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-7px) rotate(-1.6deg); }
      45% { transform: translateX(5px) rotate(1.1deg); }
      75% { transform: translateX(-2px); }
    }
    @keyframes ip-float-value {
      0% { transform: translate(-50%, 6px) scale(0.85); opacity: 0; }
      22% { transform: translate(-50%, -10px) scale(1.06); opacity: 1; }
      100% { transform: translate(-50%, -34px) scale(0.95); opacity: 0; }
    }
    @keyframes ip-brush-underline {
      0% { stroke-dashoffset: 160; opacity: 0.4; }
      100% { stroke-dashoffset: 0; opacity: 0.92; }
    }
    @keyframes ip-eye-pulse {
      0%, 100% { opacity: 0.92; transform: scale(1); }
      50% { opacity: 0.58; transform: scale(1.14); }
    }
  `;
  document.head.appendChild(style);
}

/** Canonical 5-tier fading stage calculation matching src/types/game.ts */
export function computeFadingStage(ink: number, maxInk: number): FadingStage {
  const ratio = maxInk > 0 ? Math.max(0, ink) / maxInk : 0;
  if (ratio <= 0) return 'white';
  if (ratio <= 0.25) return 'outline';
  if (ratio <= 0.5) return 'missing';
  if (ratio <= 0.75) return 'pale';
  return 'vivid';
}

const MOTE_SEEDS = [
  { left: '16%', top: '58%', delay: '0s', dur: '3.4s', mx: '-7px', sz: 2.2 },
  { left: '82%', top: '54%', delay: '0.9s', dur: '3.9s', mx: '8px', sz: 2.0 },
  { left: '22%', top: '72%', delay: '1.6s', dur: '3.1s', mx: '-5px', sz: 2.1 },
  { left: '76%', top: '70%', delay: '0.4s', dur: '3.6s', mx: '6px', sz: 1.9 },
  { left: '28%', top: '78%', delay: '2.1s', dur: '3.3s', mx: '-6px', sz: 1.8 },
  { left: '71%', top: '76%', delay: '1.2s', dur: '4.1s', mx: '5px', sz: 1.8 },
];

const SPLASH_VECTORS = [
  { dx: '-24px', dy: '-22px', r: 4.5 },
  { dx: '22px', dy: '-26px', r: 3.5 },
  { dx: '-28px', dy: '6px', r: 3.0 },
  { dx: '26px', dy: '10px', r: 4.0 },
  { dx: '6px', dy: '-30px', r: 2.8 },
  { dx: '-10px', dy: '22px', r: 2.6 },
];

const PortraitVfxOverlay: React.FC<{ vfx: CombatVfxEvent }> = ({ vfx }) => {
  const valuePrefix =
    vfx.kind === 'heal' || vfx.kind === 'shield'
      ? '+'
      : vfx.kind === 'hurt' || vfx.kind === 'slash'
      ? '-'
      : '';

  return (
    <div
      key={vfx.id}
      style={{
        position: 'absolute',
        inset: -12,
        pointerEvents: 'none',
        zIndex: 8,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      {/* Bell resonance ink rings */}
      {vfx.kind === 'bell' && (
        <svg viewBox="0 0 160 160" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          {[0, 0.16, 0.34].map((delay, idx) => (
            <circle
              key={idx}
              cx="80"
              cy="76"
              r="34"
              fill="none"
              stroke="#141414"
              strokeWidth={2.2 - idx * 0.5}
              strokeDasharray={idx === 1 ? '10 6' : undefined}
              style={{
                transformOrigin: '80px 76px',
                animation: `ip-bell-ring 0.95s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s forwards`,
              }}
            />
          ))}
        </svg>
      )}

      {/* Lantern pure monochrome light halo wash */}
      {vfx.kind === 'lantern' && (
        <div
          style={{
            position: 'absolute',
            inset: 4,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(255,255,255,0.92) 0%, rgba(250,248,243,0.55) 45%, rgba(250,248,243,0) 76%)',
            boxShadow: 'inset 0 0 0 1.5px rgba(17,17,17,0.22)',
            animation: 'ip-lantern-halo 1.15s ease-out forwards',
          }}
        />
      )}

      {/* Hurt or slash dry-brush stroke + ink scatter drops */}
      {(vfx.kind === 'hurt' || vfx.kind === 'slash') && (
        <>
          <svg viewBox="0 0 160 160" style={{ width: '100%', height: '100%' }}>
            <path
              d="M28 122 C60 88, 96 58, 134 32"
              fill="none"
              stroke="#111111"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeDasharray="180"
              style={{ animation: 'ip-slash-sweep 0.52s ease-out forwards' }}
            />
            <path
              d="M42 128 C72 96, 102 68, 126 48"
              fill="none"
              stroke="#111111"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray="180"
              opacity="0.6"
              style={{ animation: 'ip-slash-sweep 0.56s ease-out 0.05s forwards' }}
            />
          </svg>
          {SPLASH_VECTORS.map((sp, i) => (
            <span
              key={i}
              style={
                {
                  position: 'absolute',
                  left: '50%',
                  top: '48%',
                  width: sp.r * 2,
                  height: sp.r * 2,
                  borderRadius: '50%',
                  backgroundColor: '#121212',
                  '--dx': sp.dx,
                  '--dy': sp.dy,
                  animation: `ip-ink-drop-splash 0.62s ease-out ${i * 0.03}s forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </>
      )}

      {/* Ink mend / heal droplets coalescing */}
      {(vfx.kind === 'heal' || vfx.kind === 'feed') && (
        <svg viewBox="0 0 160 160" style={{ width: '100%', height: '100%' }}>
          <circle
            cx="80"
            cy="80"
            r="38"
            fill="none"
            stroke="#161616"
            strokeWidth="1.8"
            strokeDasharray="6 5"
            style={{
              transformOrigin: '80px 80px',
              animation: 'ip-bell-ring 0.9s ease-out forwards',
            }}
          />
          {[
            { cx: 58, cy: 102 },
            { cx: 80, cy: 112 },
            { cx: 102, cy: 98 },
            { cx: 70, cy: 86 },
          ].map((d, i) => (
            <path
              key={i}
              d={`M${d.cx} ${d.cy - 6} C${d.cx - 4} ${d.cy} ${d.cx - 4} ${d.cy + 5} ${d.cx} ${d.cy + 5} C${d.cx + 4} ${d.cy + 5} ${d.cx + 4} ${d.cy} ${d.cx} ${d.cy - 6}Z`}
              fill="#141414"
              style={
                {
                  '--mx': `${(i - 1.5) * 5}px`,
                  animation: `ip-mote-rise 0.95s ease-out ${i * 0.08}s forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </svg>
      )}

      {/* Shield calligraphic ward */}
      {vfx.kind === 'shield' && (
        <svg viewBox="0 0 160 160" style={{ width: '100%', height: '100%' }}>
          <path
            d="M44 46 C80 28, 116 46, 118 82 C118 112, 96 130, 80 138 C64 130, 42 112, 42 82 Z"
            fill="rgba(250,248,243,0.38)"
            stroke="#141414"
            strokeWidth="2.4"
            strokeDasharray="8 4"
            style={{
              transformOrigin: '80px 84px',
              animation: 'ip-lantern-halo 1.0s ease-out forwards',
            }}
          />
        </svg>
      )}

      {/* Curse jagged ink wisps */}
      {vfx.kind === 'curse' && (
        <svg viewBox="0 0 160 160" style={{ width: '100%', height: '100%' }}>
          <path
            d="M36 96 Q80 34 124 88 Q80 126 42 64"
            fill="none"
            stroke="#111111"
            strokeWidth="2.6"
            strokeDasharray="180"
            style={{ animation: 'ip-slash-sweep 0.85s ease-out forwards' }}
          />
        </svg>
      )}

      {/* Floating calligraphic numeric readout */}
      {typeof vfx.value === 'number' && vfx.value !== 0 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '22%',
            fontFamily: '"Noto Serif TC", serif',
            fontWeight: 800,
            fontSize: '1.15rem',
            letterSpacing: '0.04em',
            color: '#111111',
            textShadow: '0 0 6px #faf8f3, 0 0 10px #faf8f3',
            whiteSpace: 'nowrap',
            animation: 'ip-float-value 1.05s cubic-bezier(0.2, 0.8, 0.2, 1) forwards',
          }}
        >
          {valuePrefix}
          {Math.abs(vfx.value)} 墨
        </div>
      )}
    </div>
  );
};

export const FadingPortrait: React.FC<FadingPortraitProps> = ({
  travelerId,
  ink,
  maxInk,
  size = 'md',
  active = false,
  unmet = false,
  reducedMotion = false,
  vfx = null,
  showStageSeal = false,
  flipHorizontal = false,
  className = '',
}) => {
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  useEffect(() => {
    ensurePortraitKeyframes();
  }, []);

  const stage = computeFadingStage(ink, maxInk);
  const cfg = SIZE_CONFIG[size];
  const cal = PORTRAIT_CALIBRATION[travelerId];
  const src = resolveAssetUrl(TRAVELER_PORTRAIT_PATHS[travelerId]);
  const stageMeta = FADING_STAGE_META[stage];

  const filterAlphaId = `ip-ink-alpha-${uid}`;
  const filterPaleId = `ip-ink-pale-${uid}`;
  const filterMissingId = `ip-ink-missing-${uid}`;
  const filterOutlineId = `ip-ink-outline-${uid}`;
  const filterUnmetId = `ip-ink-unmet-${uid}`;

  const activeFilterUrl = unmet
    ? `url(#${filterUnmetId})`
    : stage === 'vivid'
    ? `url(#${filterAlphaId})`
    : stage === 'pale'
    ? `url(#${filterPaleId})`
    : stage === 'missing'
    ? `url(#${filterMissingId})`
    : `url(#${filterOutlineId})`;

  const isHurtVfx =
    !reducedMotion &&
    Boolean(vfx && (vfx.kind === 'hurt' || vfx.kind === 'slash' || vfx.kind === 'curse'));

  const stageOpacity = unmet
    ? 0.42
    : stage === 'vivid'
    ? 1
    : stage === 'pale'
    ? 0.72
    : stage === 'missing'
    ? 0.56
    : stage === 'outline'
    ? 0.78
    : 0.19;

  const imgLeft = (cfg.boxW - cfg.imgW) / 2;
  const imgTop = cfg.boxH / 2 - cfg.imgH * cfg.focusY;

  const showMotes =
    !unmet &&
    !reducedMotion &&
    (stage === 'pale' || stage === 'missing' || stage === 'outline') &&
    size !== 'xs' &&
    size !== 'sm';
  const showFaceErasure = !unmet && stage === 'missing';
  const showOutlineEyes = !unmet && (stage === 'outline' || stage === 'white');

  const motionAnimation = reducedMotion
    ? undefined
    : unmet
    ? undefined
    : stage === 'outline'
    ? 'ip-ghost-tremble 0.42s steps(2, end) infinite'
    : stage === 'white'
    ? 'ip-ghost-tremble 1.6s ease-in-out infinite'
    : 'ip-breathe 4.2s ease-in-out infinite';

  return (
    <div
      className={`ip-fading-portrait ip-stage-${stage} ${unmet ? 'ip-portrait-unmet' : ''} ${active ? 'ip-portrait-active' : ''} ${className}`.trim()}
      data-traveler={travelerId}
      data-fading-stage={stage}
      data-unmet={unmet ? 'true' : undefined}
      style={{
        position: 'relative',
        width: cfg.boxW,
        height: cfg.boxH,
        display: 'inline-block',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      {/* Hidden SVG filter definitions (never display:none so Chromium applies them reliably) */}
      <svg
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 0,
          height: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <defs>
          {/* Stage 0 (vivid): Pure sumi ink on transparent alpha (strips pure white paper cleanly) */}
          <filter id={filterAlphaId} colorInterpolationFilters="sRGB" x="-5%" y="-5%" width="110%" height="110%">
            <feColorMatrix
              type="matrix"
              values="
                0 0 0 0 0.06
                0 0 0 0 0.06
                0 0 0 0 0.06
                -0.36 -0.36 -0.36 0 1.04
              "
            />
          </filter>

          {/* Unmet Codex Silhouette: Serene misty ink wash without harsh face erasure or floating dots */}
          <filter id={filterUnmetId} colorInterpolationFilters="sRGB" x="-6%" y="-6%" width="112%" height="112%">
            <feColorMatrix
              type="matrix"
              values="
                0 0 0 0 0.14
                0 0 0 0 0.14
                0 0 0 0 0.14
                -0.33 -0.33 -0.33 0 0.94
              "
              result="sil"
            />
            <feGaussianBlur in="sil" stdDeviation="0.45" />
          </filter>

          {/* Stage 1 (pale / 淡): Washed charcoal ink, thinned dry-brush density */}
          <filter id={filterPaleId} colorInterpolationFilters="sRGB" x="-5%" y="-5%" width="110%" height="110%">
            <feColorMatrix
              type="matrix"
              values="
                0 0 0 0 0.16
                0 0 0 0 0.16
                0 0 0 0 0.16
                -0.34 -0.34 -0.34 0 0.94
              "
              result="washed"
            />
            <feComponentTransfer in="washed">
              <feFuncA type="linear" slope="0.85" intercept="-0.04" />
            </feComponentTransfer>
          </filter>

          {/* Stage 2 (missing / 缺): Eroded dry-brush density as features begin dissolving */}
          <filter id={filterMissingId} colorInterpolationFilters="sRGB" x="-5%" y="-5%" width="110%" height="110%">
            <feColorMatrix
              type="matrix"
              values="
                0 0 0 0 0.15
                0 0 0 0 0.15
                0 0 0 0 0.15
                -0.36 -0.36 -0.36 0 0.96
              "
              result="ink"
            />
            <feMorphology in="ink" operator="erode" radius={Math.max(0.5, cfg.erodeRadius * 0.45)} result="thinned" />
            <feComposite in="ink" in2="thinned" operator="arithmetic" k1="0" k2="0.62" k3="0.38" k4="0" />
          </filter>

          {/* Stage 3 & 4 (outline / 輪 & white / 白): Morphological hollow silhouette extraction */}
          <filter id={filterOutlineId} colorInterpolationFilters="sRGB" x="-8%" y="-8%" width="116%" height="116%">
            <feColorMatrix
              type="matrix"
              values="
                0 0 0 0 0.08
                0 0 0 0 0.08
                0 0 0 0 0.08
                -0.38 -0.38 -0.38 0 1.03
              "
              result="inkAlpha"
            />
            <feMorphology in="inkAlpha" operator="erode" radius={cfg.erodeRadius} result="eroded" />
            <feComposite in="inkAlpha" in2="eroded" operator="out" result="hollowEdge" />
            <feComponentTransfer in="hollowEdge">
              <feFuncA type="linear" slope="1.25" intercept="0" />
            </feComponentTransfer>
          </filter>
        </defs>
      </svg>

      {/* Clipped character viewport */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          animation: isHurtVfx ? 'ip-recoil-shake 0.44s ease-out' : undefined,
        }}
      >
        {/* Breathing / Ghost-tremble motion container */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            animation: motionAnimation,
          }}
        >
          {/* Exact 2:3 image coordinate space (aligns face veil & eyes identically at every size + flip) */}
          <div
            style={{
              position: 'absolute',
              left: imgLeft,
              top: imgTop,
              width: cfg.imgW,
              height: cfg.imgH,
              transform: flipHorizontal ? 'scaleX(-1)' : undefined,
              transformOrigin: 'center center',
            }}
          >
            <img
              src={src}
              alt={travelerId}
              draggable={false}
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                objectFit: 'fill',
                opacity: stageOpacity,
                filter:
                  !unmet && stage === 'white'
                    ? `${activeFilterUrl} blur(0.45px)`
                    : activeFilterUrl,
                transition: 'opacity 0.55s ease, filter 0.45s ease',
              }}
            />

            {/* Stage 2 (缺): Feathered radial rice-paper erasure veil directly over facial features */}
            {showFaceErasure && (
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: `${cal.faceX - cal.faceR}%`,
                  top: `${cal.faceY - cal.faceR * 0.67}%`,
                  width: `${cal.faceR * 2}%`,
                  height: `${cal.faceR * 1.34}%`,
                  borderRadius: '50%',
                  background:
                    'radial-gradient(circle, rgba(250,248,243,0.96) 0%, rgba(250,248,243,0.88) 42%, rgba(250,248,243,0.32) 72%, rgba(250,248,243,0) 100%)',
                  pointerEvents: 'none',
                }}
              />
            )}

            {/* Stage 3 & 4 (輪 / 白): Haunting pinpoint dot-eyes aligned 1:1 with exact 2:3 image coordinates */}
            {showOutlineEyes && (
              <svg
                viewBox="0 0 100 150"
                preserveAspectRatio="none"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                  opacity: stage === 'white' ? 0.3 : 0.94,
                }}
              >
                {cal.eyes.map((eye, idx) => {
                  const cx = eye.x;
                  const cy = eye.y * 1.5;
                  const sizeScale = size === 'xs' ? 1.22 : size === 'sm' ? 1.06 : 1.0;
                  const r = (eye.r ?? 1.2) * sizeScale;
                  return (
                    <g
                      key={idx}
                      style={{
                        transformBox: 'fill-box',
                        transformOrigin: 'center',
                        animation: reducedMotion ? undefined : 'ip-eye-pulse 2.4s ease-in-out infinite',
                      }}
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r * 1.95}
                        fill={cal.darkFace ? 'rgba(17,17,17,0.24)' : 'rgba(250,248,243,0.9)'}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={r}
                        fill={cal.darkFace ? '#faf8f3' : '#111111'}
                        stroke="#111111"
                        strokeWidth={cal.darkFace ? 0.55 : 0}
                      />
                    </g>
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        {/* Unmet Codex atmospheric xuan-paper bottom mist veil */}
        {unmet && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background:
                'linear-gradient(180deg, rgba(250,248,243,0.08) 0%, rgba(250,248,243,0) 44%, rgba(250,248,243,0.52) 86%, rgba(250,248,243,0.88) 100%)',
            }}
          />
        )}

        {/* Drifting ink specks rising off the outer cloak perimeter as memory evaporates */}
        {showMotes &&
          MOTE_SEEDS.slice(0, stage === 'pale' ? 4 : 6).map((m, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              style={
                {
                  position: 'absolute',
                  left: m.left,
                  top: m.top,
                  width: m.sz,
                  height: m.sz,
                  borderRadius: '50%',
                  backgroundColor: 'rgba(20, 20, 20, 0.42)',
                  pointerEvents: 'none',
                  '--mx': m.mx,
                  animation: `ip-mote-rise ${m.dur} ease-out ${m.delay} infinite`,
                } as React.CSSProperties
              }
            />
          ))}
      </div>

      {/* Active turn hand-inked brush underline */}
      {active && (
        <svg
          viewBox="0 0 160 22"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '6%',
            width: '88%',
            bottom: -6,
            height: size === 'xs' ? 8 : 16,
            pointerEvents: 'none',
            overflow: 'visible',
          }}
        >
          <path
            d="M8 12 C46 18, 114 6, 152 13"
            fill="none"
            stroke="#111111"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray="160"
            style={{ animation: 'ip-brush-underline 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
          />
          <path
            d="M24 16 C64 19, 108 13, 138 16"
            fill="none"
            stroke="#111111"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.45"
          />
        </svg>
      )}

      {/* Optional monochrome traditional stage seal stamp (滿 / 淡 / 缺 / 輪 / 白) */}
      {showStageSeal && (
        <span
          title={`${stageMeta.name}：${stageMeta.summary}`}
          style={{
            position: 'absolute',
            top: size === 'xs' ? -4 : 4,
            right: size === 'xs' ? -4 : 4,
            width: size === 'xs' ? 18 : 24,
            height: size === 'xs' ? 18 : 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: '"Noto Serif TC", serif',
            fontWeight: 700,
            fontSize: size === 'xs' ? '0.62rem' : '0.76rem',
            lineHeight: 1,
            borderRadius: '2px',
            backgroundColor: stage === 'vivid' ? '#141414' : '#faf8f3',
            color: stage === 'vivid' ? '#faf8f3' : '#141414',
            border:
              stage === 'outline' || stage === 'white'
                ? '1.5px dashed rgba(17,17,17,0.72)'
                : '1.5px solid #141414',
            opacity: stage === 'white' ? 0.55 : 0.94,
            boxShadow: '0 1px 2px rgba(17,17,17,0.12)',
            pointerEvents: 'none',
            zIndex: 6,
          }}
        >
          {stageMeta.char}
        </span>
      )}

      {/* Live combat VFX layer */}
      {vfx && <PortraitVfxOverlay vfx={vfx} />}
    </div>
  );
};
