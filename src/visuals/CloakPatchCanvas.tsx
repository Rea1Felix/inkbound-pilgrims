// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Interactive Hand-Inked Cloak Patch Canvas
// Owned exclusively by @polish-art
// Realizes the signature visual progression of Inkbound Pilgrims:
//   「斗篷上的補丁數量＝經歷過的事件數，視覺成長。」
// Renders Ling's frayed ink-drawn traveler's cloak with each earned CloakPatch
// stitched onto a distinct anatomical position using perpendicular hand-sewn
// threads and bespoke monochrome emblems. Strict monochrome sumi-ink discipline.
// ============================================================================

import React, { useId, useMemo, useState } from 'react';
import type { CloakPatch, CloakPatchCanvasProps } from '../types/game';

interface CloakSlot {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
}

/** 14 distinct anatomical stitch positions draped naturally across Ling's cloak */
const CLOAK_SLOTS: CloakSlot[] = [
  { x: 132, y: 146, w: 36, h: 34, rot: -6 },  // Left shoulder
  { x: 226, y: 148, w: 36, h: 34, rot: 5 },   // Right collarbone
  { x: 179, y: 176, w: 38, h: 36, rot: -2 },  // Upper sternum fold
  { x: 118, y: 204, w: 38, h: 36, rot: 4 },   // Mid-left lapel
  { x: 240, y: 206, w: 38, h: 36, rot: -5 },  // Mid-right flank
  { x: 176, y: 232, w: 40, h: 36, rot: 3 },   // Center heart panel
  { x: 112, y: 266, w: 40, h: 38, rot: -4 },  // Lower-left skirt
  { x: 246, y: 268, w: 40, h: 38, rot: 6 },   // Lower-right skirt
  { x: 174, y: 294, w: 40, h: 36, rot: -3 },  // Lower-center hem panel
  { x: 126, y: 322, w: 36, h: 32, rot: 5 },   // Left frayed hem corner
  { x: 230, y: 324, w: 36, h: 32, rot: -6 },  // Right frayed hem corner
  { x: 152, y: 118, w: 30, h: 28, rot: -4 },  // Collar lapel left
  { x: 206, y: 120, w: 30, h: 28, rot: 4 },   // Collar lapel right
  { x: 206, y: 264, w: 34, h: 32, rot: -2 },  // Inner right fold
];

type PatchEmblemKind =
  | 'river'
  | 'stamp'
  | 'bamboo'
  | 'feather'
  | 'skull'
  | 'lantern'
  | 'seed'
  | 'well'
  | 'knot'
  | 'scale'
  | 'star'
  | 'horizon'
  | 'compass'
  | 'weave';

function resolveEmblemKind(patch: CloakPatch): PatchEmblemKind {
  const id = patch.id.toLowerCase();
  if (id.includes('danshui') || id.includes('river')) return 'river';
  if (id.includes('zhong') || id.includes('mailbox') || id.includes('seal')) return 'stamp';
  if (id.includes('bamboo') || id.includes('shou')) return 'bamboo';
  if (id.includes('feather') || id.includes('yu_')) return 'feather';
  if (id.includes('bone') || id.includes('haiyuan') || id.includes('unnamed')) return 'skull';
  if (id.includes('wick') || id.includes('deng') || id.includes('lantern')) return 'lantern';
  if (id.includes('sprout') || id.includes('seed')) return 'seed';
  if (id.includes('well') || id.includes('yuan') || id.includes('ripple')) return 'well';
  if (id.includes('knot') || id.includes('ying') || id.includes('jiao')) return 'knot';
  if (id.includes('scale') || id.includes('receipt') || id.includes('tuo') || id.includes('satchel')) return 'scale';
  if (id.includes('star') || id.includes('zhou')) return 'star';
  if (id.includes('horizon') || id.includes('footstep') || id.includes('milestone')) return 'horizon';
  if (id.includes('compass') || id.includes('hollow')) return 'compass';

  switch (patch.motif) {
    case 'envelope':
    case 'station':
    case 'scroll':
      return 'stamp';
    case 'bamboo':
      return 'bamboo';
    case 'feather':
      return 'feather';
    case 'skull':
    case 'cult':
      return 'skull';
    case 'lantern':
      return 'lantern';
    case 'seed':
      return 'seed';
    case 'well':
    case 'orb':
    case 'ink_drop':
      return 'well';
    case 'wolf_blade':
    case 'horns':
    case 'bell':
      return 'knot';
    case 'satchel':
    case 'market':
      return 'scale';
    case 'crescent':
      return 'star';
    case 'wasteland':
    case 'village':
      return 'horizon';
    case 'unwritten':
    case 'eye':
      return 'compass';
    default:
      return 'weave';
  }
}

/** Crisp miniature hand-inked monochrome emblem rendered inside a 24x24 patch inner coordinate space */
const PatchEmblem: React.FC<{ kind: PatchEmblemKind; stroke: string }> = ({ kind, stroke }) => {
  switch (kind) {
    case 'river':
      // 淡水村 rippling river waves
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <path d="M-8 -4 Q-4 -7 0 -4 T8 -4" />
          <path d="M-8 1 Q-4 -2 0 1 T8 1" />
          <path d="M-6 6 Q-2 3 2 6 T7 5.5" opacity="0.75" />
        </g>
      );

    case 'stamp':
      // Courier postal seal & folded envelope
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-8" y="-5.5" width="16" height="11" rx="0.8" />
          <path d="M-7.5 -5 L0 1 L7.5 -5" />
          <circle cx="0" cy="1.8" r="1.8" fill={stroke} stroke="none" />
        </g>
      );

    case 'bamboo':
      // Segmented bamboo staff & swaying tassel
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <path d="M-2 -8.5 L-1 8.5" />
          <path d="M-4.5 -3 H1.5 M-4.2 3 H1.8" strokeWidth="1.3" />
          <path d="M-1 -4.5 Q5 -4 6 1.5" />
          <path d="M6 1.5 L4 6 M6 1.5 L8 5.5" strokeWidth="1.2" />
          <circle cx="-5.5" cy="1" r="1.2" />
        </g>
      );

    case 'feather':
      // Scout quill feather
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.45" strokeLinecap="round">
          <path d="M-7 7 C-2 2, 3 -3, 7 -7.5" />
          <path d="M7 -7.5 C2 -7.2, -3.5 -4.2, -5.5 2.5 C-1 2.2, 4.5 -1.8, 7 -7.5 Z" fill={stroke} fillOpacity="0.14" />
          <path d="M-1 -1.5 L-3.2 0.5 M2.5 -4.5 L0.5 -2.2" strokeWidth="1.1" />
        </g>
      );

    case 'skull':
      // Miniature horned ram skull stitch
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-3.5 -2 C-8.5 -3.5, -9 -7.5, -5.5 -7.5 M3.5 -2 C8.5 -3.5, 9 -7.5, 5.5 -7.5" />
          <path d="M-4 -4.5 C-1 -6 1 -6 4 -4.5 L2.8 5.5 C1 6.8 -1 6.8 -2.8 5.5 Z" />
          <circle cx="-1.6" cy="-0.5" r="1.1" fill={stroke} stroke="none" />
          <circle cx="1.6" cy="-0.5" r="1.1" fill={stroke} stroke="none" />
        </g>
      );

    case 'lantern':
      // Braided lantern wick & monochrome rays
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.4" strokeLinecap="round">
          <path d="M0 -8.5 V-6 M-3.5 -5.5 H3.5" />
          <path d="M-4.2 -5 L-5.2 4.2 Q0 5.8 5.2 4.2 L4.2 -5 Z" fill={stroke} fillOpacity="0.12" />
          <path d="M0 -2.4 C1.3 -0.6, 1.3 1.5, 0 2.6 C-1.3 1.5, -1.3 -0.6, 0 -2.4 Z" fill={stroke} stroke="none" />
          <path d="M-8.2 0 H-6.8 M6.8 0 H8.2 M-2.5 6.8 H2.5" strokeWidth="1.2" />
        </g>
      );

    case 'seed':
      // Monochrome twin-leaf sprout seed mark
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-7 6.8 Q0 5.8 7 6.8" />
          <path d="M0 6.2 Q0 0 0.6 -4.5" />
          <path d="M0.2 0.2 C-4.2 -0.6, -6.2 -3.2, -5.4 -6.4 C-2 -6.2, 0.2 -3.6, 0.2 0.2 Z" fill={stroke} fillOpacity="0.15" />
          <path d="M0.5 -1.4 C4.4 -2.2, 6.4 -4.8, 5.8 -7.6 C2.4 -7.2, 0.5 -4.6, 0.5 -1.4 Z" fill={stroke} fillOpacity="0.22" />
        </g>
      );

    case 'well':
      // Concentric mirror well ripples
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.35" strokeLinecap="round">
          <ellipse cx="0" cy="0" rx="8" ry="4.8" />
          <ellipse cx="0" cy="0" rx="4.6" ry="2.6" strokeDasharray="3 2" />
          <circle cx="0" cy="0" r="1.4" fill={stroke} stroke="none" />
        </g>
      );

    case 'knot':
      // Woven wasteland grass knot / twin bell ribbon
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.5" strokeLinecap="round">
          <path d="M-7 -3.5 C-3 -7.5, 3 7.5, 7 3.5" />
          <path d="M-7 3.5 C-3 7.5, 3 -7.5, 7 -3.5" />
          <circle cx="0" cy="0" r="2.2" fill={stroke} fillOpacity="0.2" />
        </g>
      );

    case 'scale':
      // Merchant copper balance beam
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.4" strokeLinecap="round">
          <path d="M0 -7.5 V6.8 M-4.5 6.8 H4.5 M-7.5 -4.5 H7.5" />
          <path d="M-7.5 -4.5 L-9 1 H-6 Z M7.5 -4.5 L6 1 H9 Z" fill={stroke} fillOpacity="0.14" />
        </g>
      );

    case 'star':
      // Crescent & tiny stitched star button
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 -7 C-4.5 -7.2, -7.5 -2, -6 3.5 C-4.5 7.2, 1.5 8, 5 5.2 C1.5 5.6, -2 3.2, -2 -0.6 C-2 -3.8, -0.2 -5.8, 2 -7 Z" fill={stroke} fillOpacity="0.16" />
          <path d="M4.5 -3.5 V1.5 M2 -1 H7" strokeWidth="1.3" />
        </g>
      );

    case 'horizon':
      // Minimalist wasteland horizon & bent grass blades
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.45" strokeLinecap="round">
          <path d="M-8.5 4.2 Q0 3.2 8.5 4.4" />
          <path d="M-4.5 3.8 L-6 -2.2 M-3.2 3.8 L-2.6 -4.4 M-1.8 3.8 L0.4 -1.4" />
          <path d="M4.2 4 L3.4 -1.8 M5.5 4 L7.2 -2.4" />
          <path d="M-5 -6.2 H5" strokeWidth="1.1" strokeDasharray="3 2.5" opacity="0.65" />
        </g>
      );

    case 'compass':
      // Broken pilgrim compass & mist circle
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.35" strokeLinecap="round">
          <circle cx="0" cy="0" r="7.2" strokeDasharray="3.5 2.5" />
          <path d="M-4.5 4.5 L4.5 -4.5" strokeWidth="1.6" />
          <path d="M1.2 -4.5 H4.5 V-1.2" />
          <circle cx="0" cy="0" r="1.4" fill={stroke} stroke="none" />
        </g>
      );

    case 'weave':
    default:
      // Traditional hand-woven cloth cross-stitch
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.4" strokeLinecap="round">
          <path d="M-5.5 -5.5 L5.5 5.5 M5.5 -5.5 L-5.5 5.5" />
          <path d="M-7 0 H7 M0 -7 V7" opacity="0.45" strokeWidth="1.1" />
        </g>
      );
  }
};

/** Computes slot geometry for any patch index (supports 1..20+ patches gracefully) */
function getSlotForIndex(index: number): CloakSlot {
  if (index < CLOAK_SLOTS.length) {
    return CLOAK_SLOTS[index];
  }
  const extra = index - CLOAK_SLOTS.length;
  const col = extra % 4;
  const row = Math.floor(extra / 4);
  return {
    x: 118 + col * 42,
    y: 344 - row * 24,
    w: 32,
    h: 28,
    rot: (extra % 2 === 0 ? -1 : 1) * 4,
  };
}

export const CloakPatchCanvas: React.FC<CloakPatchCanvasProps> = ({
  patches,
  selectedPatchId = null,
  onSelectPatch,
  compact = false,
  className = '',
}) => {
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const roughFilterId = `ip-cloak-nib-${uid}`;
  const cloakGradId = `ip-cloak-wash-${uid}`;

  const activePatch = useMemo(() => {
    if (hoveredId) {
      const h = patches.find((p) => p.id === hoveredId);
      if (h) return h;
    }
    if (selectedPatchId) {
      const s = patches.find((p) => p.id === selectedPatchId);
      if (s) return s;
    }
    return patches.length > 0 ? patches[patches.length - 1] : null;
  }, [hoveredId, selectedPatchId, patches]);

  const emptyGuideCount = Math.max(0, 6 - patches.length);

  return (
    <div
      className={`ip-cloak-patch-canvas ${compact ? 'ip-cloak-patch-canvas--compact' : ''} ${className}`.trim()}
      data-patch-count={patches.length}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: '100%',
        maxWidth: compact ? 256 : 348,
        margin: '0 auto',
        userSelect: 'none',
      }}
    >
      <svg
        viewBox="0 0 360 404"
        role="img"
        aria-label={`鈴的旅人斗篷，目前已縫上 ${patches.length} 塊記憶補丁`}
        style={{
          width: '100%',
          height: 'auto',
          display: 'block',
          overflow: 'visible',
        }}
      >
        <defs>
          <filter id={roughFilterId} x="-6%" y="-6%" width="112%" height="112%">
            <feTurbulence type="fractalNoise" baseFrequency="0.042" numOctaves="2" seed="19" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.25" />
          </filter>
          <linearGradient id={cloakGradId} x1="0" y1="0" x2="0.18" y2="1">
            <stop offset="0%" stopColor="#1e1e1e" />
            <stop offset="52%" stopColor="#151515" />
            <stop offset="100%" stopColor="#111111" />
          </linearGradient>
        </defs>

        {/* Subtle circular xuan-paper sumi wash halo behind cloak */}
        <circle
          cx="180"
          cy="206"
          r="152"
          fill="rgba(17, 17, 17, 0.032)"
          stroke="rgba(17, 17, 17, 0.12)"
          strokeWidth="1"
          strokeDasharray="6 6"
        />

        {/* Hand-inked dry-brush ground line & grass tufts matching traveler illustrations */}
        <g stroke="#141414" fill="none" strokeLinecap="round" opacity="0.72">
          <path d="M54 382 C126 379, 232 385, 306 381" strokeWidth="1.9" />
          <path d="M90 388 C156 387, 218 389, 272 387" strokeWidth="1.1" opacity="0.52" />
          <path d="M74 381 l-4 -10 M77 381 l1 -13 M80 381 l5 -8" strokeWidth="1.3" />
          <path d="M282 381 l-3 -9 M285 381 l2 -12 M288 381 l5 -7" strokeWidth="1.3" />
        </g>

        {/* Main frayed sumi-ink traveler cloak silhouette */}
        <g filter={`url(#${roughFilterId})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Back inner hood depth */}
          <path
            d="M140 72 C152 38, 208 38, 220 72 C214 96, 146 96, 140 72 Z"
            fill="#faf8f3"
            stroke="#141414"
            strokeWidth="2.4"
          />
          <path
            d="M148 74 C158 50, 202 50, 212 74 C202 90, 158 90, 148 74 Z"
            fill="#141414"
            fillOpacity="0.16"
          />

          {/* Flowing ragged traveler's cloak mantle */}
          <path
            d="
              M136 86
              C102 104, 82 146, 72 206
              L56 346
              L78 336
              L92 358
              L116 344
              L134 362
              L160 348
              L182 366
              L208 350
              L230 364
              L252 346
              L274 358
              L286 338
              L306 348
              L288 204
              C278 144, 258 104, 224 86
              C206 98, 154 98, 136 86 Z
            "
            fill={`url(#${cloakGradId})`}
            stroke="#111111"
            strokeWidth="2.6"
          />

          {/* Draped traveler cowl collar & shoulder seams */}
          <path
            d="M126 92 C148 118, 212 118, 234 92 C248 104, 254 118, 246 130 C216 146, 144 146, 114 130 C106 118, 112 104, 126 92 Z"
            fill="#222222"
            stroke="#111111"
            strokeWidth="2.2"
          />
          {/* Subtle xuan-paper highlight creases inside cloak folds */}
          <path
            d="M134 114 C158 128, 202 128, 226 114"
            fill="none"
            stroke="#faf8f3"
            strokeWidth="1.2"
            opacity="0.32"
          />
          <path
            d="M106 154 C94 218, 86 278, 82 332 M162 144 C156 218, 154 282, 152 346 M206 144 C212 216, 216 284, 220 348 M256 154 C268 216, 276 276, 282 334"
            fill="none"
            stroke="#faf8f3"
            strokeWidth="1.25"
            opacity="0.18"
          />

          {/* Frayed dangling loose hem threads */}
          <path
            d="M92 358 L90 370 M134 362 L137 372 M182 366 L180 377 M230 364 L233 373 M274 358 L276 368"
            fill="none"
            stroke="#141414"
            strokeWidth="1.2"
            opacity="0.7"
          />

          {/* Ling's small brass/ink courier bell clasp hanging on left collar */}
          <g transform="translate(124, 108)">
            <path d="M0 -8 Q-5 -2 -4 6" fill="none" stroke="#faf8f3" strokeWidth="1.3" opacity="0.82" />
            <path
              d="M-4 6 C-8.5 6, -10.5 10.5, -11 16 C-6.5 17.5, -1.5 17.5, 3 16 C2.5 10.5, 0.5 6, -4 6 Z"
              fill="#faf8f3"
              stroke="#111111"
              strokeWidth="1.6"
            />
            <circle cx="-4" cy="18.2" r="1.7" fill="#faf8f3" stroke="#111111" strokeWidth="1.2" />
          </g>
        </g>

        {/* Faint dotted ghost-guides on unsewn slots (anticipating memories yet to be stitched) */}
        {Array.from({ length: emptyGuideCount }, (_, i) => {
          const slot = CLOAK_SLOTS[patches.length + i];
          if (!slot) return null;
          return (
            <g
              key={`guide-${i}`}
              transform={`translate(${slot.x}, ${slot.y}) rotate(${slot.rot})`}
              opacity="0.2"
              aria-hidden="true"
            >
              <rect
                x={-slot.w / 2}
                y={-slot.h / 2}
                width={slot.w}
                height={slot.h}
                rx="1.5"
                fill="none"
                stroke="#faf8f3"
                strokeWidth="1.1"
                strokeDasharray="3.5 3.5"
              />
            </g>
          );
        })}

        {/* Hand-sewn earned CloakPatches stitched onto the cloak */}
        {patches.map((patch, idx) => {
          const slot = getSlotForIndex(idx);
          const isSelected = selectedPatchId === patch.id;
          const isHovered = hoveredId === patch.id;
          const emblemKind = resolveEmblemKind(patch);
          const hw = slot.w / 2;
          const hh = slot.h / 2;

          const swatchFill = isSelected ? '#141414' : '#faf8f3';
          const swatchStroke = isSelected ? '#faf8f3' : '#141414';
          const emblemStroke = isSelected ? '#faf8f3' : '#141414';
          const stitchColor = isSelected ? '#faf8f3' : '#ece7dc';

          return (
            <g
              key={patch.id}
              className={`ip-cloak-patch-node ${isSelected ? 'ip-cloak-patch-node--selected' : ''}`}
              data-patch-id={patch.id}
              role={onSelectPatch ? 'button' : 'img'}
              tabIndex={onSelectPatch ? 0 : undefined}
              aria-label={`${patch.name}（${patch.earnedFrom}）`}
              aria-pressed={onSelectPatch ? isSelected : undefined}
              transform={`translate(${slot.x}, ${slot.y}) rotate(${slot.rot}) scale(${
                isHovered || isSelected ? 1.09 : 1
              })`}
              style={{
                cursor: onSelectPatch ? 'pointer' : 'default',
                transition: 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
                outline: 'none',
              }}
              onMouseEnter={() => setHoveredId(patch.id)}
              onMouseLeave={() => setHoveredId((prev) => (prev === patch.id ? null : prev))}
              onFocus={() => setHoveredId(patch.id)}
              onBlur={() => setHoveredId((prev) => (prev === patch.id ? null : prev))}
              onClick={() => onSelectPatch?.(patch)}
              onKeyDown={(e) => {
                if (onSelectPatch && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onSelectPatch(patch);
                }
              }}
            >
              {/* Selection / hover outer halo ring */}
              {(isSelected || isHovered) && (
                <rect
                  x={-hw - 4.5}
                  y={-hh - 4.5}
                  width={slot.w + 9}
                  height={slot.h + 9}
                  rx="2.5"
                  fill="none"
                  stroke="#faf8f3"
                  strokeWidth={isSelected ? '1.6' : '1.1'}
                  strokeDasharray={isSelected ? undefined : '3 2.5'}
                  opacity={isSelected ? 0.92 : 0.72}
                />
              )}

              {/* Hand-cut slightly irregular cloth swatch */}
              <path
                d={`M${-hw + 0.8} ${-hh} L${hw} ${-hh + 0.7} L${hw - 0.6} ${hh} L${-hw} ${hh - 0.8} Z`}
                fill={swatchFill}
                stroke={swatchStroke}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />

              {/* Inner cloth weave hairline */}
              <rect
                x={-hw + 3}
                y={-hh + 3}
                width={slot.w - 6}
                height={slot.h - 6}
                fill="none"
                stroke={emblemStroke}
                strokeWidth="0.65"
                opacity="0.26"
              />

              {/* Authentic perpendicular hand-sewn cross-stitch threads on all 4 edges */}
              <g stroke={stitchColor} strokeWidth="1.35" strokeLinecap="round" opacity="0.92">
                {/* Top edge stitches */}
                <line x1={-hw * 0.56} y1={-hh - 2.6} x2={-hw * 0.52} y2={-hh + 2.4} />
                <line x1={0} y1={-hh - 2.8} x2={0.3} y2={-hh + 2.4} />
                <line x1={hw * 0.55} y1={-hh - 2.4} x2={hw * 0.51} y2={-hh + 2.5} />
                {/* Bottom edge stitches */}
                <line x1={-hw * 0.54} y1={hh - 2.4} x2={-hw * 0.58} y2={hh + 2.6} />
                <line x1={-0.2} y1={hh - 2.4} x2={0.2} y2={hh + 2.8} />
                <line x1={hw * 0.54} y1={hh - 2.5} x2={hw * 0.58} y2={hh + 2.5} />
                {/* Left edge stitches */}
                <line x1={-hw - 2.6} y1={-hh * 0.42} x2={-hw + 2.4} y2={-hh * 0.38} />
                <line x1={-hw - 2.6} y1={hh * 0.4} x2={-hw + 2.4} y2={hh * 0.44} />
                {/* Right edge stitches */}
                <line x1={hw - 2.4} y1={-hh * 0.4} x2={hw + 2.6} y2={-hh * 0.44} />
                <line x1={hw - 2.4} y1={hh * 0.42} x2={hw + 2.6} y2={hh * 0.38} />
              </g>

              {/* Unique monochrome emblem stitched onto cloth */}
              <g transform={`scale(${Math.min(slot.w, slot.h) / 36})`}>
                <PatchEmblem kind={emblemKind} stroke={emblemStroke} />
              </g>
            </g>
          );
        })}

        {/* Vertical ink seal badge showing stitched patch tally */}
        <g transform="translate(310, 44)" aria-hidden="true">
          <rect
            x="-15"
            y="-18"
            width="30"
            height="68"
            rx="1.5"
            fill="#faf8f3"
            stroke="#141414"
            strokeWidth="1.4"
          />
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fill="#141414"
            fontFamily='"Noto Serif TC", serif'
            fontSize="11"
            fontWeight="700"
          >
            補丁
          </text>
          <line x1="-8" y1="8" x2="8" y2="8" stroke="#141414" strokeWidth="0.8" opacity="0.45" />
          <text
            x="0"
            y="28"
            textAnchor="middle"
            fill="#141414"
            fontFamily='"Noto Serif TC", serif'
            fontSize="14"
            fontWeight="800"
          >
            {patches.length}
          </text>
          <text
            x="0"
            y="42"
            textAnchor="middle"
            fill="#555555"
            fontFamily='"Noto Serif TC", serif'
            fontSize="9"
          >
            塊
          </text>
        </g>
      </svg>

      {/* Serene caption footer displaying hovered / selected patch memory */}
      <div
        style={{
          marginTop: compact ? 6 : 10,
          width: '100%',
          padding: compact ? '7px 10px' : '9px 14px',
          backgroundColor: 'rgba(250, 248, 243, 0.92)',
          border: '1px solid rgba(17, 17, 17, 0.18)',
          borderRadius: 3,
          textAlign: 'center',
          fontFamily: '"Noto Serif TC", serif',
        }}
      >
        {activePatch ? (
          <>
            <div
              style={{
                fontSize: compact ? '0.8rem' : '0.88rem',
                fontWeight: 700,
                color: '#141414',
                letterSpacing: '0.08em',
              }}
            >
              {activePatch.name}
            </div>
            <div
              style={{
                marginTop: 2,
                fontSize: compact ? '0.7rem' : '0.76rem',
                color: '#555555',
                lineHeight: 1.45,
              }}
            >
              {activePatch.earnedFrom}
              {!compact && activePatch.bonusText ? ` · ${activePatch.bonusText}` : ''}
            </div>
          </>
        ) : (
          <div
            style={{
              fontSize: compact ? '0.74rem' : '0.8rem',
              color: '#555555',
              lineHeight: 1.55,
              fontStyle: 'italic',
            }}
          >
            斗篷尚未縫上新補丁——每一段被記住的路，都會在此留下一針。
          </div>
        )}
      </div>
    </div>
  );
};
