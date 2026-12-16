// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Hand-Inked Blank Beast & Boss Art
// Owned exclusively by @art-audio
// Custom animated woodblock/sumi-e SVG illustrations matching the exact dry-brush
// nib aesthetic of the 11 animal traveler portraits. Zero color.
// Supports concealed-in-white shimmer, bell-stagger tremble, peaceful feed-ink
// transformation, and actual hollowed previous-cycle Traveler Echoes!
// ============================================================================

import React, { useEffect, useId, useMemo } from 'react';
import {
  TRAVELER_PORTRAIT_PATHS,
  resolveAssetUrl,
  type CombatVfxEvent,
  type EnemyInkArtProps,
} from '../types/game';
import { PORTRAIT_CALIBRATION } from './FadingPortrait';

const ENEMY_KEYFRAMES_ID = 'ip-enemy-ink-keyframes';

function ensureEnemyKeyframes(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(ENEMY_KEYFRAMES_ID)) return;
  const style = document.createElement('style');
  style.id = ENEMY_KEYFRAMES_ID;
  style.textContent = `
    @keyframes ip-enemy-hover {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-4px); }
    }
    @keyframes ip-enemy-stagger {
      0%, 100% { transform: translate(0, 0) rotate(0deg); }
      20% { transform: translate(-4px, -1px) rotate(-1.8deg); }
      40% { transform: translate(4px, 1px) rotate(1.6deg); }
      60% { transform: translate(-3px, 1px) rotate(-1.1deg); }
      80% { transform: translate(2px, -1px) rotate(0.9deg); }
    }
    @keyframes ip-titan-orbit {
      0%, 100% { transform: translate(0px, 0px); }
      50% { transform: translate(4px, -6px); }
    }
    @keyframes ip-titan-orbit-rev {
      0%, 100% { transform: translate(0px, 0px); }
      50% { transform: translate(-5px, 5px); }
    }
    @keyframes ip-conceal-drift {
      0%, 100% { transform: translateX(-6px); opacity: 0.55; }
      50% { transform: translateX(8px); opacity: 0.85; }
    }
    @keyframes ip-pacify-petal {
      0% { transform: translateY(10px) scale(0.6); opacity: 0; }
      25% { opacity: 0.72; }
      100% { transform: translateY(-38px) scale(0.2); opacity: 0; }
    }
    @keyframes ip-enemy-recoil {
      0%, 100% { transform: translateX(0); }
      22% { transform: translateX(8px) rotate(1.8deg); }
      50% { transform: translateX(-5px) rotate(-1.1deg); }
    }
    @keyframes ip-enemy-vfx-ring {
      0% { transform: scale(0.35); opacity: 0.9; }
      100% { transform: scale(1.6); opacity: 0; }
    }
    @keyframes ip-enemy-slash {
      0% { stroke-dashoffset: 200; opacity: 0.95; }
      60% { stroke-dashoffset: 0; opacity: 0.95; }
      100% { stroke-dashoffset: -30; opacity: 0; }
    }
    @keyframes ip-enemy-val {
      0% { transform: translate(-50%, 6px) scale(0.85); opacity: 0; }
      25% { transform: translate(-50%, -10px) scale(1.08); opacity: 1; }
      100% { transform: translate(-50%, -34px) scale(0.95); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}

const SIZE_MAP: Record<NonNullable<EnemyInkArtProps['size']>, { w: number; h: number }> = {
  sm: { w: 120, h: 136 },
  md: { w: 176, h: 196 },
  lg: { w: 236, h: 256 },
};

/** Minimalist horizontal dry-brush ground line & sparse grass matching the 11 character illustrations */
const GroundTufts: React.FC<{ y?: number }> = ({ y = 178 }) => (
  <g stroke="#141414" strokeLinecap="round" fill="none">
    <path d={`M24 ${y} C58 ${y - 2} 102 ${y + 2} 156 ${y - 1}`} strokeWidth="2.1" />
    <path d={`M42 ${y + 5} C76 ${y + 4} 110 ${y + 6} 142 ${y + 4}`} strokeWidth="1.2" opacity="0.65" />
    <path d={`M14 ${y + 2} h12 M154 ${y + 3} h14`} strokeWidth="1.1" opacity="0.5" />
    {/* Left sparse grass tuft */}
    <path d={`M36 ${y - 1} l-4 -10 M38 ${y - 1} l0 -13 M40 ${y - 1} l5 -8`} strokeWidth="1.4" />
    {/* Right sparse grass tuft */}
    <path d={`M144 ${y - 1} l-3 -8 M146 ${y - 1} l3 -12 M148 ${y - 1} l6 -6`} strokeWidth="1.4" />
  </g>
);

const EnemyVfxLayer: React.FC<{ vfx: CombatVfxEvent }> = ({ vfx }) => {
  const sign =
    vfx.kind === 'feed' || vfx.kind === 'pacify'
      ? '度 +'
      : vfx.kind === 'hurt' || vfx.kind === 'slash'
      ? '-'
      : '';
  return (
    <div
      key={vfx.id}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: -10,
        pointerEvents: 'none',
        zIndex: 8,
        overflow: 'visible',
      }}
    >
      {vfx.kind === 'bell' && (
        <svg viewBox="0 0 180 180" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          {[0, 0.16, 0.34].map((d, i) => (
            <circle
              key={i}
              cx="90"
              cy="86"
              r="38"
              fill="none"
              stroke="#111111"
              strokeWidth={2.5 - i * 0.6}
              strokeDasharray={i === 1 ? '12 7' : undefined}
              style={{
                transformOrigin: '90px 86px',
                animation: `ip-enemy-vfx-ring 0.9s ease-out ${d}s forwards`,
              }}
            />
          ))}
        </svg>
      )}

      {vfx.kind === 'lantern' && (
        <div
          style={{
            position: 'absolute',
            inset: 2,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(250,248,243,0.45) 55%, rgba(250,248,243,0) 80%)',
            boxShadow: 'inset 0 0 0 2px rgba(17,17,17,0.28)',
            animation: 'ip-enemy-vfx-ring 0.95s ease-out forwards',
          }}
        />
      )}

      {(vfx.kind === 'slash' || vfx.kind === 'hurt') && (
        <svg viewBox="0 0 180 180" style={{ width: '100%', height: '100%' }}>
          <path
            d="M32 38 C76 74, 114 106, 152 140"
            fill="none"
            stroke="#111111"
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeDasharray="200"
            style={{ animation: 'ip-enemy-slash 0.48s ease-out forwards' }}
          />
          <path
            d="M48 30 C86 64, 122 94, 146 122"
            fill="none"
            stroke="#111111"
            strokeWidth="1.6"
            strokeDasharray="200"
            opacity="0.6"
            style={{ animation: 'ip-enemy-slash 0.54s ease-out 0.05s forwards' }}
          />
        </svg>
      )}

      {(vfx.kind === 'feed' || vfx.kind === 'pacify') && (
        <svg viewBox="0 0 180 180" style={{ width: '100%', height: '100%' }}>
          <circle
            cx="90"
            cy="90"
            r="44"
            fill="none"
            stroke="#161616"
            strokeWidth="1.8"
            strokeDasharray="6 6"
            style={{
              transformOrigin: '90px 90px',
              animation: 'ip-enemy-vfx-ring 1.05s ease-out forwards',
            }}
          />
          {[56, 78, 102, 124].map((x, idx) => (
            <circle
              key={idx}
              cx={x}
              cy={118 - (idx % 2) * 14}
              r={3.2}
              fill="#141414"
              style={{ animation: `ip-pacify-petal 1.0s ease-out ${idx * 0.08}s forwards` }}
            />
          ))}
        </svg>
      )}

      {vfx.kind === 'curse' && (
        <svg viewBox="0 0 180 180" style={{ width: '100%', height: '100%' }}>
          <path
            d="M42 126 Q90 36 138 118 Q90 150 48 76"
            fill="none"
            stroke="#111111"
            strokeWidth="2.8"
            strokeDasharray="200"
            style={{ animation: 'ip-enemy-slash 0.78s ease-out forwards' }}
          />
        </svg>
      )}

      {typeof vfx.value === 'number' && vfx.value !== 0 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '20%',
            fontFamily: '"Noto Serif TC", serif',
            fontWeight: 800,
            fontSize: '1.15rem',
            color: '#111111',
            textShadow: '0 0 6px #faf8f3, 0 0 10px #faf8f3',
            whiteSpace: 'nowrap',
            animation: 'ip-enemy-val 1.05s ease-out forwards',
          }}
        >
          {sign}
          {Math.abs(vfx.value)}
        </div>
      )}
    </div>
  );
};

export const EnemyInkArt: React.FC<EnemyInkArtProps> = ({
  artId,
  ink,
  maxInk,
  concealed = false,
  staggered = false,
  pacified = false,
  fedRatio = 0,
  vfx = null,
  sourceTravelerId,
  size = 'md',
  className = '',
}) => {
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);

  useEffect(() => {
    ensureEnemyKeyframes();
  }, []);

  const dims = SIZE_MAP[size];
  const inkRatio = maxInk > 0 ? Math.max(0, Math.min(1, ink / maxInk)) : 0;
  const clampedFed = Math.max(0, Math.min(1, fedRatio));
  const roughFilterId = `ip-nib-rough-${uid}`;
  const echoOutlineId = `ip-echo-outline-${uid}`;

  const isHit = vfx && (vfx.kind === 'slash' || vfx.kind === 'hurt' || vfx.kind === 'curse');
  const baseOpacity = pacified ? 0.42 : concealed ? 0.24 : 0.45 + inkRatio * 0.55;

  const renderArtwork = () => {
    // SPECIAL ROGUELITE CLOSURE: Previous-cycle faded traveler rendered as a hollowed Blank Beast echo!
    if (artId === 'faded_echo' && sourceTravelerId) {
      const portraitSrc = resolveAssetUrl(TRAVELER_PORTRAIT_PATHS[sourceTravelerId]);
      const cal = PORTRAIT_CALIBRATION[sourceTravelerId];
      // Exact 2:3 image box sized proportionally to EnemyInkArt viewport
      const echoImgW = Math.round(dims.w * 1.44);
      const echoImgH = Math.round(echoImgW * 1.5);
      const echoLeft = (dims.w - echoImgW) / 2;
      const echoTop = dims.h * 0.5 - echoImgH * 0.51;
      return (
        <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
          <svg
            aria-hidden="true"
            style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
          >
            <defs>
              <filter id={echoOutlineId} colorInterpolationFilters="sRGB" x="-8%" y="-8%" width="116%" height="116%">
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
                <feMorphology in="inkAlpha" operator="erode" radius="2.0" result="eroded" />
                <feComposite in="inkAlpha" in2="eroded" operator="out" result="edge" />
                <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="7" result="noise" />
                <feDisplacementMap in="edge" in2="noise" scale="2.2" />
              </filter>
            </defs>
          </svg>
          <div
            style={{
              position: 'absolute',
              left: echoLeft,
              top: echoTop,
              width: echoImgW,
              height: echoImgH,
              transform: 'scaleX(-1)',
              transformOrigin: 'center center',
            }}
          >
            <img
              src={portraitSrc}
              alt="faded echo"
              draggable={false}
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                objectFit: 'fill',
                filter: `url(#${echoOutlineId})`,
                opacity: 0.84,
              }}
            />
            {cal && (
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
                }}
              >
                {cal.eyes.map((eye, idx) => (
                  <g key={idx}>
                    <circle
                      cx={eye.x}
                      cy={eye.y * 1.5}
                      r={(eye.r ?? 1.2) * 1.9}
                      fill={cal.darkFace ? 'rgba(17,17,17,0.28)' : 'rgba(250,248,243,0.9)'}
                    />
                    <circle
                      cx={eye.x}
                      cy={eye.y * 1.5}
                      r={(eye.r ?? 1.2) * 1.08}
                      fill={cal.darkFace ? '#faf8f3' : '#111111'}
                    />
                  </g>
                ))}
              </svg>
            )}
          </div>
          {/* Eerie unraveling ink-void wisps around the fallen companion */}
          <svg
            viewBox="0 0 180 200"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          >
            <path
              d="M44 132 C34 102, 44 68, 60 44 M134 130 C144 96, 134 64, 118 44"
              fill="none"
              stroke="#141414"
              strokeWidth="1.5"
              strokeDasharray="6 5"
              opacity="0.65"
            />
            <GroundTufts y={178} />
          </svg>
        </div>
      );
    }

    return (
      <svg
        viewBox="0 0 180 200"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
        aria-hidden="true"
      >
        <defs>
          {/* Hand-inked dry-brush nib contour roughness */}
          <filter id={roughFilterId} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="11" result="turb" />
            <feDisplacementMap in="SourceGraphic" in2="turb" scale={pacified ? '0.8' : '2.0'} />
          </filter>
        </defs>

        <g filter={`url(#${roughFilterId})`} strokeLinecap="round" strokeLinejoin="round">
          {artId === 'faceless_walker' && (
            /* 無面行者 — Tall hunched ragged ink cloak enclosing a stark blank white face void */
            <g>
              {/* Ragged floating cloak mass */}
              <path
                d="M90 36 C68 38 54 58 50 86 L40 152 L54 142 L60 162 L74 148 L84 166 L98 150 L110 164 L120 144 L138 154 L128 84 C124 56 112 38 90 36 Z"
                fill="#121212"
                stroke="#121212"
                strokeWidth="2.4"
              />
              {/* Dry-brush inner vertical tatters */}
              <path
                d="M66 104 L62 146 M82 108 L80 154 M104 106 L108 148 M116 96 L124 140"
                stroke="#faf8f3"
                strokeWidth="1.6"
                opacity="0.45"
              />
              {/* Unsettling stark blank oval where a face once lived */}
              <ellipse
                cx="89"
                cy="72"
                rx="17"
                ry="21"
                fill="#faf8f3"
                stroke="#121212"
                strokeWidth="2.4"
              />
              {/* Faint broken scratch lines inside blank face (erased identity) */}
              <path d="M80 68 h18 M84 76 h10" stroke="#121212" strokeWidth="1.1" strokeDasharray="2 3" opacity="0.35" />
              {/* Unraveling upward memory threads */}
              <path
                d="M68 42 C64 26 72 18 70 10 M92 34 C94 20 88 12 94 6 M112 44 C118 30 114 20 120 14"
                fill="none"
                stroke="#141414"
                strokeWidth="1.6"
                strokeDasharray="5 3"
              />
              {/* Thin trembling legs */}
              <path d="M78 158 L76 176 M102 158 L104 176" stroke="#121212" strokeWidth="2.4" />
            </g>
          )}

          {artId === 'ink_leech' && (
            /* 墨蛭 — Coiling segmented sumi-blot leech dripping stolen ink with hollow ring maw */
            <g>
              <path
                d="M44 136 C36 106 58 76 86 72 C112 68 126 48 142 62 C156 76 144 108 122 122 C100 136 86 154 64 152 C52 150 47 144 44 136 Z"
                fill="#131313"
                stroke="#111111"
                strokeWidth="2.6"
              />
              {/* Bristly dry-brush spines along arched back */}
              <path
                d="M52 94 L42 84 M66 80 L58 66 M84 72 L80 56 M104 66 L104 52 M122 58 L128 46"
                stroke="#141414"
                strokeWidth="2.0"
              />
              {/* White ring maw with ink nib teeth */}
              <ellipse cx="134" cy="78" rx="11" ry="13" fill="#faf8f3" stroke="#111111" strokeWidth="2.4" />
              <ellipse cx="134" cy="78" rx="5.5" ry="7" fill="#121212" />
              <path
                d="M126 70 L130 74 M142 70 L138 74 M126 86 L130 82 M142 86 L138 82"
                stroke="#111111"
                strokeWidth="1.4"
              />
              {/* Two frantic tiny white pinprick eyes */}
              <circle cx="113" cy="76" r="2.2" fill="#faf8f3" />
              <circle cx="104" cy="84" r="1.8" fill="#faf8f3" />
              {/* Dripping stolen ink globules */}
              <path
                d="M68 152 C66 160 66 166 68 168 C70 166 70 160 68 152 Z M96 144 C94 154 94 162 96 164 C98 162 98 154 96 144 Z"
                fill="#141414"
              />
              <circle cx="122" cy="148" r="2.5" fill="#141414" />
              <circle cx="82" cy="168" r="1.8" fill="#141414" />
            </g>
          )}

          {artId === 'torn_whisper' && (
            /* 殘頁低語 — Floating torn strips of xuan-paper manuscripts swirling around whispering ink glyphs */
            <g>
              {/* Left fluttering torn scroll */}
              <path
                d="M36 52 L66 44 L72 138 L60 130 L52 142 L42 132 Z"
                fill="#faf8f3"
                stroke="#141414"
                strokeWidth="2.2"
              />
              <path d="M50 60 V118 M59 56 V108" stroke="#141414" strokeWidth="1.6" strokeDasharray="6 4 2 4" />

              {/* Center haunting ink-heart manuscript */}
              <path
                d="M74 30 L110 38 L104 152 L92 140 L84 156 L72 142 Z"
                fill="#faf8f3"
                stroke="#111111"
                strokeWidth="2.5"
              />
              {/* Dark ink stain & hollow staring eye-dots on center scroll */}
              <path
                d="M80 62 C88 54 102 58 100 84 C98 102 82 104 80 86 Z"
                fill="#141414"
              />
              <circle cx="86" cy="76" r="2.2" fill="#faf8f3" />
              <circle cx="95" cy="78" r="2.2" fill="#faf8f3" />
              <path d="M84 110 V134 M94 106 V132" stroke="#141414" strokeWidth="1.5" strokeDasharray="4 3" />

              {/* Right angled torn page */}
              <path
                d="M116 54 L146 66 L132 146 L122 136 L114 148 Z"
                fill="#faf8f3"
                stroke="#141414"
                strokeWidth="2.1"
              />
              <path d="M128 74 L122 124 M136 78 L131 116" stroke="#141414" strokeWidth="1.4" strokeDasharray="5 4" />

              {/* Swirling whisper ribbon connecting the pages */}
              <path
                d="M26 98 C56 78, 122 118, 156 92"
                fill="none"
                stroke="#141414"
                strokeWidth="1.5"
                strokeDasharray="8 5"
                opacity="0.7"
              />
            </g>
          )}

          {artId === 'hollow_pilgrim' && (
            /* 空殼旅人 — Tragic hollow-contour chibi pilgrim with broken staff & lonely dot eyes */
            <g>
              {/* Broken crooked pilgrim staff */}
              <path d="M44 46 L52 176" stroke="#141414" strokeWidth="3.2" />
              <path d="M44 46 L36 34 M44 46 L52 38" stroke="#141414" strokeWidth="2.0" />
              {/* Hollow double-inked hood & tattered cloak outline (white interior!) */}
              <path
                d="M96 42 C72 44 62 66 64 88 C52 104 48 134 50 160 L66 150 L76 164 L92 152 L106 164 L118 150 L132 158 C130 132 124 104 114 88 C118 66 112 44 96 42 Z"
                fill="#faf8f3"
                stroke="#121212"
                strokeWidth="2.8"
                strokeDasharray="16 3 8 2"
              />
              {/* Little hollow ear contours */}
              <path d="M74 48 L68 30 L84 42 M104 44 L116 30 L114 50" fill="#faf8f3" stroke="#121212" strokeWidth="2.3" />
              {/* Inner cloak seam & empty square where a patch faded away */}
              <path d="M72 90 C84 96 102 96 114 90" fill="none" stroke="#121212" strokeWidth="1.8" />
              <rect
                x="88"
                y="114"
                width="16"
                height="16"
                fill="none"
                stroke="#121212"
                strokeWidth="1.4"
                strokeDasharray="3 2.5"
              />
              {/* Lonely dot eyes gazing out from hollow face */}
              <circle cx="82" cy="74" r="3.1" fill="#111111" />
              <circle cx="101" cy="74" r="3.1" fill="#111111" />
              {/* Small feet */}
              <path d="M80 162 L78 176 M104 162 L106 176" stroke="#121212" strokeWidth="2.4" />
            </g>
          )}

          {artId === 'cult_acolyte' && (
            /* 骸教執杖者 — Unpatched dark Skull Cult zealot wielding a tall horned skull-staff */
            <g>
              {/* Tall skull-tipped ritual staff on left */}
              <path d="M46 54 L54 176" stroke="#111111" strokeWidth="3.4" />
              <path
                d="M36 42 C28 36 26 24 34 22 C38 22 41 28 42 33 M56 42 C64 36 66 24 58 22 C54 22 51 28 50 33"
                fill="none"
                stroke="#111111"
                strokeWidth="2.4"
              />
              <path
                d="M38 30 C43 26 49 26 54 30 L52 49 C48 53 44 53 40 49 Z"
                fill="#faf8f3"
                stroke="#111111"
                strokeWidth="2.3"
              />
              <circle cx="43" cy="39" r="1.8" fill="#111111" />
              <circle cx="49" cy="39" r="1.8" fill="#111111" />
              {/* Fluttering ritual bone ribbon */}
              <path d="M48 58 C36 66 32 82 36 96" fill="none" stroke="#111111" strokeWidth="1.6" />

              {/* Pointed dark cult hood & smooth UNPATCHED ceremonial mantle */}
              <path
                d="M102 36 L80 62 C68 88 60 128 62 164 L82 158 L98 168 L118 158 L138 166 C134 128 128 88 120 62 Z"
                fill="#131313"
                stroke="#111111"
                strokeWidth="2.5"
              />
              {/* Stark white skeletal mask tucked inside hood */}
              <path
                d="M86 68 C94 62 108 62 114 68 L110 92 C104 97 96 97 90 92 Z"
                fill="#faf8f3"
                stroke="#111111"
                strokeWidth="2.0"
              />
              <circle cx="95" cy="79" r="2.6" fill="#111111" />
              <circle cx="106" cy="79" r="2.6" fill="#111111" />
              {/* Vertical ritual stole stripe (zero patches!) */}
              <path d="M100 98 L100 160" stroke="#faf8f3" strokeWidth="2.0" opacity="0.55" />
              <path d="M88 164 L86 176 M112 164 L114 176" stroke="#111111" strokeWidth="2.6" />
            </g>
          )}

          {artId === 'skull_elder_haiweng' && (
            /* 骸翁 (Boss/Encounter) — Towering horned ram-priest with ancient skull staff & swirling runes */
            <g>
              {/* Towering skull ritual staff */}
              <path d="M38 56 L48 176" stroke="#111111" strokeWidth="3.8" />
              <path
                d="M28 38 C16 32 16 18 28 18 C34 18 36 26 36 30 M50 38 C62 32 62 18 50 18 C44 18 42 26 42 30"
                fill="none"
                stroke="#111111"
                strokeWidth="2.6"
              />
              <path d="M31 24 C36 20 42 20 47 24 L45 50 C41 55 37 55 33 50 Z" fill="#faf8f3" stroke="#111111" strokeWidth="2.4" />
              <circle cx="36" cy="36" r="2.1" fill="#111111" />
              <circle cx="42" cy="36" r="2.1" fill="#111111" />
              <path d="M41 58 C28 68 24 88 28 106 M44 62 C52 72 54 84 50 96" fill="none" stroke="#111111" strokeWidth="1.5" />

              {/* Grand curving ribbed ram horns */}
              <path
                d="M84 62 C64 46 58 64 68 82 C73 88 80 86 82 80"
                fill="#161616"
                stroke="#111111"
                strokeWidth="3.2"
              />
              <path
                d="M116 62 C142 42 154 68 136 90 C128 98 118 92 118 82"
                fill="#161616"
                stroke="#111111"
                strokeWidth="3.2"
              />
              {/* Horn rib highlights */}
              <path d="M68 62 L75 66 M66 72 L74 74 M134 58 L126 64 M138 72 L128 74" stroke="#faf8f3" strokeWidth="1.5" />

              {/* Elder bearded white face & deep unpatched ceremonial cloak */}
              <path
                d="M72 92 L58 164 L82 156 L100 170 L118 156 L142 166 L126 92 Z"
                fill="#131313"
                stroke="#111111"
                strokeWidth="2.6"
              />
              <path
                d="M78 64 C90 54 112 54 122 66 C122 86 112 104 100 124 C88 104 78 86 78 64 Z"
                fill="#faf8f3"
                stroke="#111111"
                strokeWidth="2.3"
              />
              <circle cx="91" cy="79" r="3.1" fill="#111111" />
              <circle cx="109" cy="79" r="3.1" fill="#111111" />
              {/* Long brush beard strokes */}
              <path d="M94 98 L92 118 M100 96 L100 124 M106 98 L108 116" stroke="#111111" strokeWidth="1.4" />
              {/* Swirling cult ink aura ring */}
              <ellipse
                cx="100"
                cy="112"
                rx="54"
                ry="14"
                fill="none"
                stroke="#141414"
                strokeWidth="1.4"
                strokeDasharray="10 6"
                opacity="0.55"
              />
            </g>
          )}

          {artId === 'unnamed_titan' && (
            /* 巨大空白獸「未名」 — Multi-part eerie shifting ink-void colossus boss! */
            <g>
              {/* Back layer: Floating fractured antler-crown & hollow orbs (animated independently) */}
              <g style={{ animation: 'ip-titan-orbit 4.6s ease-in-out infinite' }}>
                <path
                  d="M52 54 C30 34 26 14 44 10 M38 28 L20 22 M128 54 C150 34 154 14 136 10 M142 28 L160 22"
                  fill="none"
                  stroke="#111111"
                  strokeWidth="3.0"
                />
                <circle cx="28" cy="76" r="9" fill="#faf8f3" stroke="#111111" strokeWidth="2.2" />
                <circle cx="28" cy="76" r="2.6" fill="#111111" />
              </g>
              <g style={{ animation: 'ip-titan-orbit-rev 5.2s ease-in-out infinite' }}>
                <circle cx="152" cy="70" r="10.5" fill="#faf8f3" stroke="#111111" strokeWidth="2.2" />
                <circle cx="152" cy="70" r="3.0" fill="#111111" />
                <circle cx="90" cy="18" r="7" fill="#111111" />
                <circle cx="90" cy="18" r="2.4" fill="#faf8f3" />
              </g>

              {/* Massive hunched ink-ribbed void body */}
              <path
                d="M90 36 C54 38 34 66 36 106 L28 164 L48 150 L62 170 L82 152 L98 172 L116 152 L134 168 L152 154 L144 104 C146 66 126 38 90 36 Z"
                fill="#111111"
                stroke="#111111"
                strokeWidth="3.0"
              />

              {/* Cavernous white void chest filled with stolen swirling calligraphy fragments */}
              <path
                d="M90 88 C68 90 58 112 64 136 C74 148 106 148 116 136 C122 112 112 90 90 88 Z"
                fill="#faf8f3"
                stroke="#111111"
                strokeWidth="2.6"
              />
              {/* Jagged ink ribs clasping the void */}
              <path
                d="M54 102 L74 108 M52 118 L70 120 M56 134 L74 132 M126 102 L106 108 M128 118 L110 120 M124 134 L106 132"
                stroke="#111111"
                strokeWidth="2.8"
              />
              {/* Ghostly stolen names drifting inside chest */}
              <path
                d="M82 102 V132 M90 98 V136 M98 104 V130"
                stroke="#141414"
                strokeWidth="1.5"
                strokeDasharray="4 3 2 4"
                opacity="0.65"
              />

              {/* Piercing twin white hollow eyes burning inside the shadowed crown */}
              <ellipse cx="75" cy="66" rx="6.5" ry="4.5" fill="#faf8f3" />
              <circle cx="76" cy="66" r="2.0" fill="#111111" />
              <ellipse cx="105" cy="66" rx="6.5" ry="4.5" fill="#faf8f3" />
              <circle cx="104" cy="66" r="2.0" fill="#111111" />
              {/* Third subtle vertical slit eye */}
              <path d="M90 50 L92 58 L90 64 L88 58 Z" fill="#faf8f3" />
            </g>
          )}

          {artId === 'well_keeper_shou' && (
            /* 守井人「守」 — Serene panda-monk guardian over rippling black mirror-pool reflections */
            <g>
              {/* Calm concentric black mirror ripples beneath feet */}
              <ellipse cx="90" cy="172" rx="64" ry="12" fill="#141414" fillOpacity="0.14" stroke="#141414" strokeWidth="1.6" />
              <ellipse cx="90" cy="172" rx="40" ry="7" fill="none" stroke="#141414" strokeWidth="1.3" opacity="0.6" />

              {/* Tall bamboo staff with tassel */}
              <path d="M132 34 L128 172" stroke="#111111" strokeWidth="3.8" />
              <path d="M126 66 H136 M125 104 H135 M124 140 H134" stroke="#111111" strokeWidth="2.2" />
              <path d="M133 58 C144 62 148 76 144 92" fill="none" stroke="#111111" strokeWidth="1.8" />
              <path d="M144 90 L138 106 L149 104 Z" fill="#141414" />

              {/* Round panda ears */}
              <circle cx="64" cy="52" r="11" fill="#111111" />
              <circle cx="110" cy="50" r="11" fill="#111111" />
              {/* Large chibi panda head */}
              <ellipse cx="87" cy="70" rx="28" ry="24" fill="#faf8f3" stroke="#111111" strokeWidth="2.8" />
              {/* Classic panda ink eye patches & quiet dot eyes */}
              <ellipse cx="75" cy="76" rx="8" ry="6.5" transform="rotate(-18 75 76)" fill="#111111" />
              <ellipse cx="99" cy="75" rx="8" ry="6.5" transform="rotate(14 99 75)" fill="#111111" />
              <circle cx="76" cy="75" r="1.4" fill="#faf8f3" />
              <circle cx="98" cy="74" r="1.4" fill="#faf8f3" />
              <path d="M85 83 Q87 86 89 83" fill="none" stroke="#111111" strokeWidth="1.8" />

              {/* Monk robe + diagonal prayer beads */}
              <path
                d="M64 94 L52 162 L120 164 L110 94 Z"
                fill="#faf8f3"
                stroke="#111111"
                strokeWidth="2.6"
              />
              <path d="M68 96 L96 128 M106 96 L78 128 M56 128 C78 134 100 134 116 128" stroke="#111111" strokeWidth="2.0" />
              {/* Prayer beads */}
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <circle
                  key={i}
                  cx={70 + i * 6.4}
                  cy={98 + Math.sin((i / 6) * Math.PI) * 26}
                  r="3.2"
                  fill="#faf8f3"
                  stroke="#111111"
                  strokeWidth="1.7"
                />
              ))}
              {/* Calm dark paw sleeves */}
              <ellipse cx="60" cy="120" rx="9" ry="12" fill="#111111" />
              <ellipse cx="122" cy="116" rx="9" ry="12" fill="#111111" />
            </g>
          )}

          {artId === 'faded_echo' && !sourceTravelerId && (
            /* Generic previous-cycle faded traveler silhouette when no specific travelerId is bound */
            <g>
              <path
                d="M90 38 C68 40 56 62 58 88 L46 158 L64 148 L78 164 L96 150 L114 164 L132 154 L120 88 C122 62 112 40 90 38 Z"
                fill="#faf8f3"
                stroke="#141414"
                strokeWidth="2.5"
                strokeDasharray="12 4"
              />
              <path d="M68 48 L60 26 L78 40 M106 42 L120 26 L116 50" fill="#faf8f3" stroke="#141414" strokeWidth="2.2" />
              <circle cx="80" cy="72" r="3.2" fill="#111111" />
              <circle cx="100" cy="72" r="3.2" fill="#111111" />
              <path d="M40 52 L48 176" stroke="#141414" strokeWidth="2.4" strokeDasharray="8 3" />
            </g>
          )}

          {/* Sparse dry-brush ground below every creature */}
          {artId !== 'well_keeper_shou' && <GroundTufts y={178} />}
        </g>

        {/* Peaceful Feed-Ink progress halo growing serenely around base */}
        {clampedFed > 0 && (
          <g>
            <ellipse
              cx="90"
              cy="178"
              rx="66"
              ry="11"
              fill="none"
              stroke="#141414"
              strokeWidth="2.0"
              strokeDasharray={`${Math.round(clampedFed * 255)} 260`}
              opacity={0.35 + clampedFed * 0.55}
            />
          </g>
        )}

        {/* Bell-stagger resonance rings */}
        {staggered && !pacified && (
          <g stroke="#141414" fill="none" opacity="0.62">
            <ellipse cx="90" cy="78" rx="58" ry="20" strokeWidth="1.6" strokeDasharray="8 6" />
            <ellipse cx="90" cy="78" rx="44" ry="13" strokeWidth="1.1" strokeDasharray="5 5" />
          </g>
        )}

        {/* Pacified peaceful ascending ink petals */}
        {pacified && (
          <g fill="#141414">
            {[54, 76, 94, 118, 134].map((x, idx) => (
              <circle
                key={idx}
                cx={x}
                cy={138 - (idx % 3) * 18}
                r={2.5}
                style={{
                  animation: `ip-pacify-petal ${2.2 + idx * 0.35}s ease-out ${idx * 0.25}s infinite`,
                }}
              />
            ))}
          </g>
        )}
      </svg>
    );
  };

  return (
    <div
      className={`ip-enemy-art ip-enemy-${artId} ${concealed ? 'ip-enemy-concealed' : ''} ${
        staggered ? 'ip-enemy-staggered' : ''
      } ${pacified ? 'ip-enemy-pacified' : ''} ${className}`.trim()}
      data-enemy-art={artId}
      style={{
        position: 'relative',
        width: dims.w,
        height: dims.h,
        display: 'inline-block',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      {/* Main animated creature body */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          opacity: baseOpacity,
          filter: concealed ? 'blur(1.4px)' : undefined,
          transition: 'opacity 0.5s ease, filter 0.45s ease',
          animation: isHit
            ? 'ip-enemy-recoil 0.44s ease-out'
            : staggered && !pacified
            ? 'ip-enemy-stagger 0.36s steps(2, end) infinite'
            : 'ip-enemy-hover 4.4s ease-in-out infinite',
        }}
      >
        {renderArtwork()}
      </div>

      {/* Concealed-in-white shimmering fog bands */}
      {concealed && !pacified && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
          }}
        >
          {[22, 48, 70].map((topPct, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: '-12%',
                right: '-12%',
                top: `${topPct}%`,
                height: 22,
                background:
                  'linear-gradient(90deg, rgba(250,248,243,0) 0%, rgba(250,248,243,0.88) 50%, rgba(250,248,243,0) 100%)',
                animation: `ip-conceal-drift ${3.4 + i * 0.7}s ease-in-out ${i * 0.4}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Live combat VFX overlay */}
      {vfx && <EnemyVfxLayer vfx={vfx} />}
    </div>
  );
};
