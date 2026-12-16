// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Hand-Inked Calligraphic SVG Symbols
// Owned exclusively by @art-audio
// Strict monochrome ink discipline (currentColor) with ONLY two sacred color
// flags: gold (歸還之金 #d4a238) and green (陪伴之綠 #3b7a4c).
// ============================================================================

import React from 'react';
import type { InkSymbolProps } from '../types/game';

const GOLD_PRIMARY = '#d4a238';
const GOLD_GLOW = '#f0c95e';
const GREEN_PRIMARY = '#3b7a4c';
const GREEN_GLOW = '#5ca46a';

export const InkSymbol: React.FC<InkSymbolProps> = ({
  id,
  size = 24,
  className = '',
  gold = false,
  green = false,
}) => {
  const strokeColor = green
    ? GREEN_PRIMARY
    : gold
    ? GOLD_PRIMARY
    : 'currentColor';
  const accentColor = green
    ? GREEN_GLOW
    : gold
    ? GOLD_GLOW
    : 'currentColor';

  const renderGlyph = () => {
    switch (id) {
      case 'bell':
        // Ling's courier bell with hanging cord and subtle acoustic ring arcs
        return (
          <>
            <path
              d="M15.8 5.2c.2-1.4 1.3-2 2.2-1.2"
              strokeWidth="1.5"
            />
            <path
              d="M16 6.5c-4.3 0-6.8 3.2-7.1 7.6-.2 2.8-1.2 4.6-2.4 5.9 3.6.9 15.4.9 19 0-1.2-1.3-2.2-3.1-2.4-5.9-.3-4.4-2.8-7.6-7.1-7.6Z"
              fill={strokeColor}
              fillOpacity="0.14"
              strokeWidth="2.1"
            />
            <path d="M10.8 18.2c3.2.5 7.2.5 10.4 0" strokeWidth="1.2" />
            <circle cx="16" cy="23.2" r="1.9" fill={strokeColor} stroke="none" />
            <path d="M16 20.5v2.2" strokeWidth="1.5" />
            <path d="M16 25.1c-.4 1.4.8 2.2.3 3.4" strokeWidth="1.2" />
            <path d="M5.4 10.4c-1.4 2-1.6 4.7-.4 6.9" strokeWidth="1.2" opacity="0.65" />
            <path d="M26.6 10.4c1.4 2 1.6 4.7.4 6.9" strokeWidth="1.2" opacity="0.65" />
          </>
        );

      case 'feather':
        // Yu's rough dry-brush quill feather tied to a twig
        return (
          <>
            <path
              d="M6.5 26.5C11.2 21.8 17.5 13 26.2 5.4"
              strokeWidth="2.1"
            />
            <path
              d="M26.2 5.4c-5.8.2-11.2 3.1-14.4 8.2-1.2 2-2.1 4.4-2.4 6.8 3.2.1 6.7-.8 9.6-2.8 4.1-2.9 6.5-7.4 7.2-12.2Z"
              fill={strokeColor}
              fillOpacity="0.14"
              strokeWidth="1.8"
            />
            <path d="M15.4 10.2l-1.9 3.6M19.8 7.5l-1.5 3.1M11.8 15.8l4.2-.8M15.2 18.4l-2.8.6" strokeWidth="1.2" />
          </>
        );

      case 'orb':
        // Yuan's ink-source plain orb cradled by a crooked staff fork
        return (
          <>
            <circle cx="16" cy="11.8" r="6.3" fill={strokeColor} fillOpacity="0.1" strokeWidth="2.1" />
            <path d="M13.3 10.2c1.2-1.6 3.7-2 5.1-.5" strokeWidth="1.3" opacity="0.7" />
            <circle cx="17.8" cy="13.4" r="1.1" fill={accentColor} stroke="none" />
            <path d="M11.6 17.4c1.3 1.4 2.7 2.2 4.4 2.4 1.7-.2 3.1-1 4.4-2.4" strokeWidth="1.8" />
            <path d="M16 19.8c-.3 3.4-.1 6.2.4 8.7" strokeWidth="2.2" />
            <path d="M13.5 21.2l5-.6M13.8 23.2l4.4-.5" strokeWidth="1.3" />
          </>
        );

      case 'skull':
        // Haiweng's horned ram skull talisman
        return (
          <>
            <path
              d="M11.2 12.2C6.8 10.4 4.2 6.8 5.8 4.4c1.5-2.1 4.7-.5 5.4 2.2M20.8 12.2c4.4-1.8 7-5.4 5.4-7.8-1.5-2.1-4.7-.5-5.4 2.2"
              strokeWidth="2.0"
            />
            <path
              d="M11.3 9.2c2.5-1.5 6.9-1.5 9.4 0 .9 2.4.7 6.3-.9 9.2-.7 1.3-1.4 3.4-1.6 5.4-.9.7-3.5.7-4.4 0-.2-2-.9-4.1-1.6-5.4-1.6-2.9-1.8-6.8-.9-9.2Z"
              fill={strokeColor}
              fillOpacity="0.12"
              strokeWidth="2.0"
            />
            <circle cx="13.4" cy="14.2" r="1.4" fill={strokeColor} stroke="none" />
            <circle cx="18.6" cy="14.2" r="1.4" fill={strokeColor} stroke="none" />
            <path d="M16 17.8l-.8 2.2h1.6l-.8-2.2Z" fill={strokeColor} stroke="none" />
            <path d="M16 24.4v3.4" strokeWidth="1.4" />
          </>
        );

      case 'satchel':
        // Tuo's stitched travel satchel with flap and diagonal strap
        return (
          <>
            <path d="M9.5 11.4c1.2-5 4.2-7.1 6.5-7.1s5.3 2.1 6.5 7.1" strokeWidth="1.8" />
            <path
              d="M6.4 11.8c6-.8 13.2-.8 19.2 0l.8 12.6c-.2 1.8-1.4 2.7-3.2 2.8-4.7.3-9.7.3-14.4 0-1.8-.1-3-1-3.2-2.8l.8-12.6Z"
              fill={strokeColor}
              fillOpacity="0.12"
              strokeWidth="2.0"
            />
            <path d="M6.5 13.6c4.2 3.8 14.8 3.8 19 0" strokeWidth="1.8" />
            <rect x="14.2" y="15.2" width="3.6" height="4.2" rx="0.8" strokeWidth="1.6" />
            <path d="M9.6 22.8h2.6M20.2 22.8h2.2" strokeWidth="1.2" opacity="0.65" />
          </>
        );

      case 'wolf_blade':
        // Ying's jagged dry-brush ranger staff & swift ink strike
        return (
          <>
            <path d="M21.8 4.2L10.4 27.6" strokeWidth="2.3" />
            <path d="M21.8 4.2l1.8 3.5-2.6 2.8" strokeWidth="1.7" />
            <path
              d="M6.2 12.5c5.8-2.6 13.4-2.1 19.6 1.6-6.2-.9-12.7-.2-17.8 2.6"
              strokeWidth="1.8"
            />
            <path d="M13.5 18.8l3.8 1.5M12.2 21.4l3.5 1.3" strokeWidth="1.3" />
          </>
        );

      case 'bamboo':
        // Shou's segmented bamboo monk staff with tassel and prayer beads
        return (
          <>
            <path d="M14.5 4.2c-.3 7.8-.2 15.8.2 23.8" strokeWidth="2.3" />
            <path d="M12.4 10.6h4.2M12.3 17.8h4.2M12.5 24.2h4.2" strokeWidth="1.6" />
            <path d="M15.8 9.2c3.2-.6 5.6 1.2 6.6 4.2" strokeWidth="1.5" />
            <path
              d="M22.4 13.4c-1.8 2.5-2.4 5.2-1.8 7.6 1.6-.6 3.1-1.9 3.6-3.7.4-1.5-.3-2.9-1.8-3.9Z"
              fill={strokeColor}
              fillOpacity="0.16"
              strokeWidth="1.5"
            />
            <circle cx="9.6" cy="14.2" r="1.6" strokeWidth="1.4" />
            <circle cx="8.6" cy="18.2" r="1.6" strokeWidth="1.4" />
            <circle cx="10.2" cy="21.8" r="1.6" strokeWidth="1.4" />
          </>
        );

      case 'lantern':
        // Deng's crooked-hook paper lantern with warm inner wick & light strokes
        return (
          <>
            <path d="M16 4.2v3.2M11.6 8.2h8.8" strokeWidth="2.0" />
            <path
              d="M11.2 9.4l-1.4 11.4c2.4 1.2 10 1.2 12.4 0L20.8 9.4c-2.6-.7-7-.7-9.6 0Z"
              fill={strokeColor}
              fillOpacity="0.11"
              strokeWidth="2.0"
            />
            <path d="M11.2 21.6h9.6M13.5 24.2h5" strokeWidth="1.7" />
            <path
              d="M16 12.2c1.4 1.8 1.4 4.2 0 5.4-1.4-1.2-1.4-3.6 0-5.4Z"
              fill={accentColor}
              strokeWidth="1.2"
            />
            <path d="M5.2 14.8h2.6M24.2 14.8h2.6M6.8 9.8l1.9 1.4M25.2 9.8l-1.9 1.4" strokeWidth="1.3" opacity="0.7" />
          </>
        );

      case 'crescent':
        // Zhou's upturned crescent moon staff-head with hanging tiny star
        return (
          <>
            <path
              d="M19.8 6.4c-5.4-.4-9.8 3.6-10 9-.2 5.2 4 9.5 9.3 9.7 2.4.1 4.6-.7 6.3-2.1-2.8.8-5.9-.3-7.6-2.7-1.9-2.8-1.4-6.7 1.1-8.9 1.4-1.2 3.1-1.8 4.8-1.7-1.1-1.9-2.4-3-3.9-3.3Z"
              fill={strokeColor}
              fillOpacity="0.16"
              strokeWidth="2.0"
            />
            <path d="M22.2 12.2v5.4" strokeWidth="1.2" />
            <path
              d="M22.2 17.8l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3.9-1.8Z"
              fill={accentColor}
              strokeWidth="1.1"
            />
          </>
        );

      case 'horns':
        // Jiao's curved twin horns & dark ink face with two glowing paper-dot eyes
        return (
          <>
            <path
              d="M11.2 14.4C6.4 11.8 4.8 7.2 7.6 4.4c1.2 2.9 3.1 4.9 5.6 5.8"
              strokeWidth="2.1"
            />
            <path
              d="M20.8 14.4c4.8-2.6 6.4-7.2 3.6-10-1.2 2.9-3.1 4.9-5.6 5.8"
              strokeWidth="2.1"
            />
            <path
              d="M10.4 12.8c3.6-1.4 7.6-1.4 11.2 0 2.2 3.4 2.4 8.6.2 12.2-3.4 1.6-8.2 1.6-11.6 0-2.2-3.6-2-8.8.2-12.2Z"
              fill={strokeColor}
              strokeWidth="1.8"
            />
            <circle cx="13.4" cy="18.2" r="1.35" fill="#faf8f3" stroke="none" />
            <circle cx="18.6" cy="18.2" r="1.35" fill="#faf8f3" stroke="none" />
          </>
        );

      case 'envelope':
        // The nameless fading letter sealed with rough twine
        return (
          <>
            <path
              d="M4.8 8.8c7.4-.5 15-.5 22.4 0 .4 4.8.4 9.8 0 14.6-7.4.5-15 .5-22.4 0-.4-4.8-.4-9.8 0-14.6Z"
              fill={strokeColor}
              fillOpacity="0.1"
              strokeWidth="2.0"
            />
            <path d="M5.4 9.6l10.6 8.2 10.6-8.2" strokeWidth="1.8" />
            <path d="M5.6 22.6l6.2-5.4M26.4 22.6l-6.2-5.4" strokeWidth="1.3" opacity="0.6" />
            <circle cx="16" cy="17.5" r="2.1" fill={accentColor} strokeWidth="1.2" />
          </>
        );

      case 'ink_drop':
        // Rich calligraphic drop of pure sumi ink with splatter flicks
        return (
          <>
            <path
              d="M16 4.4C13 9.8 8.4 14.8 8.4 19.6c0 4.3 3.4 7.8 7.6 7.8s7.6-3.5 7.6-7.8c0-4.8-4.6-9.8-7.6-15.2Z"
              fill={strokeColor}
              fillOpacity="0.88"
              strokeWidth="1.8"
            />
            <path d="M12.6 19.8c0 2 1.2 3.6 3.1 4.1" stroke="#faf8f3" strokeWidth="1.4" opacity="0.7" />
            <circle cx="24.8" cy="10.2" r="1.2" fill={strokeColor} stroke="none" />
            <circle cx="7.4" cy="11.8" r="0.9" fill={strokeColor} stroke="none" />
          </>
        );

      case 'seed':
        // Jiao's hidden seed sprouting into the second sacred color (green)
        return (
          <>
            <path d="M5.5 25.8c6.8-.7 14.2-.7 21 0" strokeWidth="1.7" />
            <path
              d="M16 25.4c-.3-4.6.2-8.8 1.2-12.6"
              stroke={green ? GREEN_PRIMARY : strokeColor}
              strokeWidth="2.0"
            />
            <path
              d="M16.8 15.8c-4.2-1-6.8-3.8-6.4-7.4 4.1-.4 7 2 7.2 6.2"
              fill={green ? GREEN_GLOW : strokeColor}
              fillOpacity={green ? 0.35 : 0.14}
              stroke={green ? GREEN_PRIMARY : strokeColor}
              strokeWidth="1.8"
            />
            <path
              d="M17.2 13.6c3.8-1.4 6.8-4.2 6.6-7.8-4-.2-6.8 2.2-7.2 6.4"
              fill={green ? GREEN_GLOW : strokeColor}
              fillOpacity={green ? 0.45 : 0.16}
              stroke={green ? GREEN_PRIMARY : strokeColor}
              strokeWidth="1.8"
            />
            <ellipse
              cx="16"
              cy="25.6"
              rx="3.4"
              ry="2.0"
              fill={strokeColor}
              fillOpacity="0.24"
              strokeWidth="1.6"
            />
          </>
        );

      case 'well':
        // The Source Well — stone rim framing mirror-black rippling ink
        return (
          <>
            <ellipse cx="16" cy="14.5" rx="11.2" ry="5.6" fill={strokeColor} fillOpacity="0.86" strokeWidth="2.0" />
            <ellipse cx="16" cy="14.5" rx="6.6" ry="2.8" stroke="#faf8f3" strokeWidth="1.1" opacity="0.72" />
            <ellipse cx="16" cy="14.5" rx="2.6" ry="1.1" stroke={gold ? GOLD_GLOW : '#faf8f3'} strokeWidth="1.2" />
            <path d="M5.2 15.2l1.2 8.2c3.2 2.4 16 2.4 19.2 0l1.2-8.2" strokeWidth="2.0" />
            <path d="M11 20.6v3.6M21 20.6v3.6" strokeWidth="1.3" opacity="0.65" />
          </>
        );

      case 'camp':
        // Restful crossed hearth logs, soft flame, and curled smoke wisp
        return (
          <>
            <path d="M7.2 25.2l17.6-4.4M7.2 20.8l17.6 4.4" strokeWidth="2.1" />
            <path
              d="M16 9.8c3.6 3.4 4.6 7.4 2.2 10.6-1.4 1.2-3 1.2-4.4 0-2.4-3.2-1.4-7.2 2.2-10.6Z"
              fill={strokeColor}
              fillOpacity="0.16"
              strokeWidth="1.9"
            />
            <path d="M16 14.8c1 1.4 1 3 0 4.2-1-1.2-1-2.8 0-4.2Z" fill={accentColor} stroke="none" />
            <path d="M14.2 7.6c-.8-1.4.4-2.8 1.6-3.4M18.4 8.2c.9-1.2.4-2.6-.5-3.4" strokeWidth="1.2" opacity="0.65" />
          </>
        );

      case 'market':
        // Merchant caravan awning & hanging scale pouch
        return (
          <>
            <path d="M5.2 12.2L16 5.6l10.8 6.6" strokeWidth="2.1" />
            <path
              d="M6.4 12.4c2.4 2 4.8 2 6.4 0 2 2 4.4 2 6.4 0 1.6 2 4 2 6.4 0"
              strokeWidth="1.8"
            />
            <path d="M8.6 14v11.6M23.4 14v11.6M5.4 25.8h21.2" strokeWidth="1.9" />
            <path
              d="M13.2 18.8h5.6l.8 4.8c-1.8.8-5.4.8-7.2 0l.8-4.8Z"
              fill={strokeColor}
              fillOpacity="0.18"
              strokeWidth="1.5"
            />
          </>
        );

      case 'wasteland':
        // Stark horizon brush stroke, bent grass tufts, lonely drifting wind
        return (
          <>
            <path d="M3.8 22.8c8.4-.9 16.4-.5 24.4.4" strokeWidth="2.0" />
            <path d="M8.5 22.4l-2.4-5.4M9.4 22.3l.8-6.4M10.4 22.4l3-4.2" strokeWidth="1.5" />
            <path d="M22.2 22.6l-1.5-4.4M23.2 22.6l2.4-4.8" strokeWidth="1.5" />
            <path d="M7.2 10.6c5.4-1.8 11.2-1.8 16.8-.4" strokeWidth="1.3" strokeDasharray="4 3" opacity="0.7" />
            <path d="M12.4 14.8c4.4-.9 8.8-.8 12.8.4" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.55" />
          </>
        );

      case 'village':
        // Fading ruined village eaves half-dissolved into dotted outlines
        return (
          <>
            <path d="M4.6 15.8L15.8 7.4l11.6 8.4" strokeWidth="2.1" />
            <path d="M8.4 14.2v11.4M23.4 14.2v5.4" strokeWidth="1.9" />
            <path d="M23.4 20.6v5" strokeWidth="1.6" strokeDasharray="2 2.4" opacity="0.55" />
            <path d="M13.2 25.6v-6.4h5.4v6.4" strokeWidth="1.6" />
            <path d="M4.4 25.8h23.2" strokeWidth="1.8" />
          </>
        );

      case 'unwritten':
        // Broken ghostly circle enclosing blank mist — revealed only by lantern
        return (
          <>
            <circle
              cx="16"
              cy="16"
              r="10.4"
              strokeWidth="1.8"
              strokeDasharray="4.2 3.2"
              opacity="0.82"
            />
            <path
              d="M9.8 14.4c2.4-1.6 4.8-1.6 7.2 0s4.8 1.6 6.2 0"
              strokeWidth="1.4"
              opacity="0.6"
            />
            <path
              d="M9.4 19.2c2.2-1.2 4.6-1.2 6.8 0 2 .9 4.2.9 6.2-.2"
              strokeWidth="1.3"
              opacity="0.45"
            />
            <circle cx="16" cy="11.2" r="1.2" fill={strokeColor} stroke="none" opacity="0.6" />
          </>
        );

      case 'station':
        // Courier waystation wooden post with hanging undelivered letters
        return (
          <>
            <path d="M10.2 5.4v21.8M7.4 10.6h16.4" strokeWidth="2.2" />
            <path d="M10.2 15.4l4.8-4.8" strokeWidth="1.5" />
            <rect
              x="16.4"
              y="12.6"
              width="7.2"
              height="5.2"
              fill={strokeColor}
              fillOpacity="0.14"
              strokeWidth="1.6"
            />
            <path d="M16.6 13.1l3.4 2.6 3.4-2.6" strokeWidth="1.2" />
            <path d="M5.4 27.2h14.4" strokeWidth="1.8" />
          </>
        );

      case 'cult':
        // Three skull-tipped ritual staffs planted on the barren plains of 骸原
        return (
          <>
            <path d="M4.4 26.2c7.6-.8 15.6-.8 23.2 0" strokeWidth="1.9" />
            <path d="M16 9.8v16M8.8 14.2l1.2 11.6M23.2 14.2l-1.2 11.6" strokeWidth="1.9" />
            <circle cx="16" cy="7.6" r="2.7" fill={strokeColor} fillOpacity="0.16" strokeWidth="1.7" />
            <circle cx="8.6" cy="12.2" r="2.0" fill={strokeColor} fillOpacity="0.14" strokeWidth="1.5" />
            <circle cx="23.4" cy="12.2" r="2.0" fill={strokeColor} fillOpacity="0.14" strokeWidth="1.5" />
            <path d="M13 6.2c-1.8-.8-2.6-2-2-3M19 6.2c1.8-.8 2.6-2 2-3" strokeWidth="1.4" />
          </>
        );

      case 'patch':
        // Hand-stitched square cloak patch with cross-stitch marks along all 4 sides
        return (
          <>
            <path
              d="M8.6 8.8c4.8-.6 9.8-.5 14.8.2.5 4.8.5 9.6-.2 14.4-4.8.5-9.8.5-14.6-.2-.5-4.8-.5-9.6 0-14.4Z"
              fill={strokeColor}
              fillOpacity="0.1"
              strokeWidth="1.8"
            />
            <path
              d="M11.8 6.8v3.6M16 6.6v3.6M20.2 7v3.6M11.8 21.6v3.6M16 21.8v3.6M20.2 21.6v3.6M6.8 12.2h3.6M6.6 16.2h3.6M6.8 20.2h3.6M21.6 12.2h3.6M21.8 16.2h3.6M21.6 20.2h3.6"
              strokeWidth="1.35"
            />
          </>
        );

      case 'scroll':
        // Unrolled xuan-paper chronicle scroll with vertical ink columns
        return (
          <>
            <rect x="6.6" y="5.8" width="18.8" height="20.4" rx="1.2" fill={strokeColor} fillOpacity="0.08" strokeWidth="1.9" />
            <path d="M4.8 5.8h22.4M4.8 26.2h22.4" strokeWidth="2.3" />
            <path d="M20.2 10v11.5M16 10v9.2M11.8 10v12.2" strokeWidth="1.4" strokeDasharray="3 1.8" />
          </>
        );

      case 'shield':
        // Hand-inked protective cloak-ward seal
        return (
          <>
            <path
              d="M16 4.8c4.2 2 8.2 2.4 10.2 2.6-.2 7.8-2.6 14.4-10.2 19.6C8.4 21.8 6 15.2 5.8 7.4c2-.2 6-.6 10.2-2.6Z"
              fill={strokeColor}
              fillOpacity="0.12"
              strokeWidth="2.0"
            />
            <path d="M16 8.8v13.2M11.2 13.8h9.6" strokeWidth="1.4" opacity="0.72" />
          </>
        );

      case 'eye':
        // Haunting minimalist scout/reveal ink eye
        return (
          <>
            <path
              d="M4.2 16c3.4-5.4 7.6-7.8 11.8-7.8S24.4 10.6 27.8 16c-3.4 5.4-7.6 7.8-11.8 7.8S7.6 21.4 4.2 16Z"
              fill={strokeColor}
              fillOpacity="0.08"
              strokeWidth="2.0"
            />
            <circle cx="16" cy="16" r="3.6" fill={strokeColor} stroke="none" />
            <circle cx="17.2" cy="14.8" r="1.0" fill="#faf8f3" stroke="none" />
            <path d="M16 5.2v1.6M9.6 7.2l1 1.4M22.4 7.2l-1 1.4" strokeWidth="1.3" opacity="0.65" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke={strokeColor}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0,
        filter: gold
          ? 'drop-shadow(0 0 5px rgba(212, 162, 56, 0.55))'
          : green
          ? 'drop-shadow(0 0 5px rgba(59, 122, 76, 0.5))'
          : undefined,
      }}
    >
      {renderGlyph()}
    </svg>
  );
};
