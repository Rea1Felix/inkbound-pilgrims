// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Tactile Fading Nameless Letter Visual
// Owned exclusively by @polish-art
// Hand-inked folded xuan-paper envelope & calligraphy sheet whose physical ink
// density reflects letterInk (100% crisp sumi ink → 20% pale ghost brushstrokes),
// complete with fading seal, act fragments, and Act 3 Source Well brushstroke
// inspection revealing Ling's unmistakable handwriting. Strict monochrome.
// ============================================================================

import React, { useEffect, useId, useMemo, useState } from 'react';
import type { NamelessLetterArtProps, StoryAct } from '../types/game';

const ACT_NUMERAL: Record<StoryAct, string> = {
  1: '第壹幕',
  2: '第貳幕',
  3: '第參幕',
};

function describeInkDensity(letterInk: number): string {
  if (letterInk >= 78) return '墨跡尚濃・筆鋒清晰';
  if (letterInk >= 52) return '墨色轉淺・字緣微散';
  if (letterInk >= 30) return '字跡將湮・僅存殘劃';
  return '幾近歸白・唯餘紙痕';
}

export const NamelessLetterArt: React.FC<NamelessLetterArtProps> = ({
  act,
  letterInk,
  stage,
  truthRevealed = false,
  cycleNumber = 1,
  onClose,
  className = '',
}) => {
  const rawUid = useId();
  const uid = useMemo(() => rawUid.replace(/[^a-zA-Z0-9_-]/g, ''), [rawUid]);
  const [inspectBrush, setInspectBrush] = useState<boolean>(truthRevealed);

  useEffect(() => {
    if (truthRevealed) {
      setInspectBrush(true);
    }
  }, [truthRevealed]);

  useEffect(() => {
    if (!onClose || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const clampedInk = Math.max(0, Math.min(100, Math.round(letterInk)));
  const inkRatio = clampedInk / 100;
  // Calligraphy body physically fades with letterInk while preserving dignified legibility
  const bodyInkOpacity = Number((0.36 + inkRatio * 0.6).toFixed(3));
  const sealOpacity = Number((0.28 + inkRatio * 0.68).toFixed(3));
  const dryBlurPx = inkRatio < 0.45 ? Number(((0.45 - inkRatio) * 0.72).toFixed(2)) : 0;

  const canInspectBrush = truthRevealed || act === 3;
  const showBrushDetail = truthRevealed || inspectBrush;
  const roughId = `ip-letter-rough-${uid}`;
  const sealGlyph = truthRevealed ? '鈴' : act === 1 ? '封' : act === 2 ? '殘' : '無';
  const fullSealText = (stage.sealText || '無名之印').trim();

  return (
    <article
      className={`ip-nameless-letter ${className}`.trim()}
      data-act={act}
      data-letter-ink={clampedInk}
      data-truth-revealed={truthRevealed ? 'true' : 'false'}
      aria-label={`無名之信・${stage.title}`}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: 560,
        margin: '0 auto',
        backgroundColor: '#faf8f3',
        backgroundImage:
          'linear-gradient(180deg, rgba(255,255,255,0.6) 0%, rgba(250,248,243,0.95) 38%, rgba(243,239,230,0.98) 100%)',
        border: '1.5px solid rgba(17, 17, 17, 0.72)',
        boxShadow:
          '0 14px 40px rgba(17, 17, 17, 0.16), inset 0 0 0 4px #faf8f3, inset 0 0 0 5px rgba(17, 17, 17, 0.16)',
        borderRadius: 3,
        color: '#141414',
        fontFamily: '"Noto Serif TC", "Songti TC", serif',
        overflow: 'hidden',
      }}
    >
      {/* Top folded envelope flap & wax/ink seal SVG */}
      <div style={{ position: 'relative', borderBottom: '1px dashed rgba(17, 17, 17, 0.22)' }}>
        <svg
          viewBox="0 0 520 116"
          aria-hidden="true"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        >
          <defs>
            <filter id={roughId} x="-4%" y="-6%" width="108%" height="112%">
              <feTurbulence type="fractalNoise" baseFrequency="0.038" numOctaves="2" seed="9" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.15" />
            </filter>
          </defs>

          {/* Subtle paper background wash */}
          <rect x="0" y="0" width="520" height="116" fill="#f6f2e9" />

          {/* Diagonal folded envelope triangle flap */}
          <g filter={`url(#${roughId})`} strokeLinecap="round" strokeLinejoin="round">
            <path
              d="M12 10 L260 80 L508 10"
              fill="#faf8f3"
              stroke="#141414"
              strokeWidth="1.6"
              opacity={0.45 + inkRatio * 0.45}
            />
            <path
              d="M12 108 L184 58 M508 108 L336 58"
              fill="none"
              stroke="#141414"
              strokeWidth="1.05"
              opacity="0.22"
            />
            {/* Rough hemp-twine binding cord wrapping the envelope */}
            <path
              d="M0 72 C110 68, 176 74, 232 76 M288 76 C348 74, 412 68, 520 73"
              fill="none"
              stroke="#1c1c1c"
              strokeWidth="1.35"
              strokeDasharray="7 3 2 3"
              opacity="0.48"
            />
            {/* Faded address lines (sender & recipient rubbed blank) */}
            <g stroke="#141414" strokeWidth="1.15" opacity={0.14 + inkRatio * 0.2}>
              <line x1="42" y1="28" x2="118" y2="28" strokeDasharray="14 5 6 5" />
              <line x1="42" y1="40" x2="96" y2="40" strokeDasharray="8 6" />
              <line x1="404" y1="28" x2="478" y2="28" strokeDasharray="10 6 4 6" />
              <line x1="424" y1="40" x2="478" y2="40" strokeDasharray="6 6" />
            </g>

            {/* Traditional 1-character square monochrome chop inside outer wax-seal ring */}
            <g transform="translate(260, 74)" opacity={sealOpacity}>
              <circle
                cx="0"
                cy="0"
                r="24"
                fill="#faf8f3"
                stroke="#141414"
                strokeWidth="1.75"
                strokeDasharray={inkRatio < 0.45 ? '9 3 5 3' : undefined}
              />
              <rect
                x="-15"
                y="-15"
                width="30"
                height="30"
                rx="1.8"
                fill={inkRatio > 0.55 ? '#141414' : 'rgba(17, 17, 17, 0.14)'}
                stroke="#141414"
                strokeWidth="1.45"
              />
              <text
                x="0"
                y="1"
                textAnchor="middle"
                dominantBaseline="central"
                fill={inkRatio > 0.55 ? '#faf8f3' : '#141414'}
                fontFamily='"Noto Serif TC", serif'
                fontSize="16"
                fontWeight="700"
              >
                {sealGlyph}
              </text>
            </g>
          </g>

          {/* Left corner Act stamp */}
          <text
            x="22"
            y="102"
            fill="#4a4a4a"
            fontFamily='"Noto Serif TC", serif'
            fontSize="11"
            letterSpacing="0.16em"
          >
            {ACT_NUMERAL[act]}・無名之信
          </text>

          {/* Right corner cycle fold-crease watermark on Cycle 2+ */}
          {cycleNumber > 1 && (
            <text
              x="498"
              y="102"
              textAnchor="end"
              fill="#666666"
              fontFamily='"Noto Serif TC", serif'
              fontSize="10.5"
              letterSpacing="0.12em"
            >
              第 {cycleNumber} 輪・舊摺痕猶存
            </text>
          )}
        </svg>

        {/* Wide envelope seal inscription banner — displays full stage.sealText with ample breathing room */}
        <div
          className="ip-letter-seal-band"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '7px 18px 8px',
            backgroundColor: 'rgba(246, 242, 233, 0.92)',
            borderTop: '1px solid rgba(17, 17, 17, 0.1)',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '2px 12px',
              border: '1px solid rgba(17, 17, 17, 0.34)',
              borderRadius: 2,
              backgroundColor: 'rgba(250, 248, 243, 0.94)',
              fontSize: '0.76rem',
              letterSpacing: '0.14em',
              color: '#1c1c1c',
              opacity: Math.max(0.58, sealOpacity),
              lineHeight: 1.5,
              textAlign: 'center',
            }}
          >
            {fullSealText}
          </span>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="收起無名之信"
            style={{
              position: 'absolute',
              top: 10,
              right: 12,
              padding: '4px 10px',
              backgroundColor: 'rgba(250, 248, 243, 0.94)',
              border: '1px solid rgba(17, 17, 17, 0.52)',
              borderRadius: 2,
              color: '#141414',
              fontFamily: '"Noto Serif TC", serif',
              fontSize: '0.76rem',
              letterSpacing: '0.1em',
              cursor: 'pointer',
            }}
          >
            掩信 [Esc]
          </button>
        )}
      </div>

      {/* Unfolded xuan-paper calligraphy sheet body */}
      <div
        style={{
          position: 'relative',
          padding: '22px 26px 20px',
          backgroundImage:
            'repeating-linear-gradient(90deg, transparent 0px, transparent 35px, rgba(17, 17, 17, 0.055) 35px, rgba(17, 17, 17, 0.055) 36px)',
        }}
      >
        {/* Subtle horizontal paper-fold shadow crease across sheet center */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            top: '50%',
            height: 1,
            background:
              'linear-gradient(90deg, rgba(17,17,17,0) 0%, rgba(17,17,17,0.12) 25%, rgba(17,17,17,0.12) 75%, rgba(17,17,17,0) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Letter Header & Physical Ink-Density Gauge */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 14,
            paddingBottom: 10,
            borderBottom: '1px solid rgba(17, 17, 17, 0.14)',
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: '1.08rem',
              fontWeight: 700,
              letterSpacing: '0.16em',
              color: '#141414',
            }}
          >
            {stage.title}
          </h3>
          <span
            style={{
              fontSize: '0.74rem',
              color: '#555555',
              letterSpacing: '0.08em',
            }}
          >
            信墨 {clampedInk}% · {describeInkDensity(clampedInk)}
          </span>
        </div>

        {/* Hand-inked brush ink-density bar */}
        <div
          aria-label={`信墨餘量 ${clampedInk}%`}
          style={{
            position: 'relative',
            height: 6,
            width: '100%',
            backgroundColor: 'rgba(17, 17, 17, 0.08)',
            border: '1px solid rgba(17, 17, 17, 0.22)',
            borderRadius: 2,
            marginBottom: 18,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${clampedInk}%`,
              height: '100%',
              background:
                'linear-gradient(90deg, #111111 0%, #242424 72%, rgba(17, 17, 17, 0.35) 100%)',
              transition: 'width 0.45s ease',
            }}
          />
        </div>

        {/* Calligraphic letter lines whose ink density physically responds to letterInk */}
        <div
          className="ip-letter-lines"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
            padding: '14px 18px',
            backgroundColor: 'rgba(250, 248, 243, 0.84)',
            border: '1px solid rgba(17, 17, 17, 0.12)',
            borderRadius: 2,
          }}
        >
          {stage.lines.map((line, idx) => {
            // Outer lines fade slightly faster at low ink, mimicking sumi moisture drying from edges
            const edgeAttenuation =
              inkRatio < 0.6 && (idx === 0 || idx === stage.lines.length - 1) ? 0.86 : 1;
            const lineAlpha = Math.max(0.32, Math.min(0.96, bodyInkOpacity * edgeAttenuation));
            return (
              <p
                key={idx}
                style={{
                  margin: 0,
                  fontSize: '0.96rem',
                  lineHeight: 1.92,
                  letterSpacing: inkRatio < 0.45 ? '0.13em' : '0.09em',
                  color: '#121212',
                  opacity: lineAlpha,
                  filter: dryBlurPx > 0 ? `blur(${dryBlurPx}px)` : undefined,
                  textIndent: idx > 0 ? '1em' : undefined,
                  transition: 'opacity 0.4s ease, letter-spacing 0.4s ease',
                }}
              >
                {line}
              </p>
            );
          })}

          {/* Faint ghost brushstroke signature flourish at bottom-right of sheet */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: 8,
              marginTop: 4,
              opacity: Math.max(0.3, bodyInkOpacity * 0.9),
            }}
          >
            <svg viewBox="0 0 116 34" width="96" height="28" aria-hidden="true">
              <path
                d="M10 22 C28 19, 44 10, 56 17 C66 23, 76 11, 90 14 C98 16, 102 24, 108 12"
                fill="none"
                stroke="#141414"
                strokeWidth={1.1 + inkRatio * 1.1}
                strokeLinecap="round"
                strokeDasharray={inkRatio < 0.35 ? '9 4 3 4' : undefined}
              />
              <circle cx="106" cy="24" r="1.4" fill="#141414" opacity="0.72" />
            </svg>
          </div>
        </div>

        {/* Act 3 / Source Well Interactive Brushstroke Inspection Detail */}
        {canInspectBrush && (
          <div
            style={{
              marginTop: 14,
              padding: '12px 14px',
              backgroundColor: 'rgba(17, 17, 17, 0.035)',
              border: '1px solid rgba(17, 17, 17, 0.24)',
              borderRadius: 2,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  letterSpacing: '0.12em',
                  color: '#141414',
                }}
              >
                {truthRevealed ? '源頭之井・筆跡既明' : '細察信末殘筆'}
              </span>
              {!truthRevealed && (
                <button
                  type="button"
                  onClick={() => setInspectBrush((prev) => !prev)}
                  style={{
                    padding: '3px 10px',
                    backgroundColor: showBrushDetail ? '#141414' : '#faf8f3',
                    color: showBrushDetail ? '#faf8f3' : '#141414',
                    border: '1px solid #141414',
                    borderRadius: 2,
                    fontFamily: '"Noto Serif TC", serif',
                    fontSize: '0.74rem',
                    letterSpacing: '0.08em',
                    cursor: 'pointer',
                  }}
                >
                  {showBrushDetail ? '收起驗筆' : '對照鈴之筆鋒'}
                </button>
              )}
            </div>

            {showBrushDetail && (
              <div style={{ marginTop: 10 }}>
                {stage.revealedTruthLines && stage.revealedTruthLines.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      marginBottom: 10,
                      paddingBottom: 10,
                      borderBottom: '1px dashed rgba(17, 17, 17, 0.2)',
                    }}
                  >
                    {stage.revealedTruthLines.map((line, i) => (
                      <p
                        key={i}
                        style={{
                          margin: 0,
                          fontSize: '0.88rem',
                          lineHeight: 1.75,
                          color: '#141414',
                          letterSpacing: '0.06em',
                        }}
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                )}

                {/* Paired Brushstroke Verification SVG: Letter Signature vs Ling's Own Hand */}
                <svg
                  viewBox="0 0 460 72"
                  role="img"
                  aria-label="信末落款筆鋒與鈴本人手跡對照圖，起筆微顫與收鋒撇鉤完全重合"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                >
                  {/* Left: Faded Letter Signature Stroke */}
                  <rect
                    x="4"
                    y="6"
                    width="196"
                    height="58"
                    rx="2"
                    fill="#faf8f3"
                    stroke="rgba(17,17,17,0.28)"
                    strokeWidth="1"
                  />
                  <text x="14" y="21" fontSize="9.5" fill="#555555" fontFamily='"Noto Serif TC", serif'>
                    信末殘筆
                  </text>
                  <path
                    d="M36 46 C52 28, 66 26, 74 44 M44 38 H66 M55 30 V54 C55 56, 62 54, 68 48 M92 28 L82 42 M92 28 L104 40 M88 42 H100 M94 42 V54 C94 56, 102 53, 114 44"
                    fill="none"
                    stroke="#141414"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={Math.max(0.45, bodyInkOpacity)}
                  />
                  <circle cx="126" cy="49" r="1.8" fill="#141414" opacity="0.6" />
                  <path
                    d="M138 48 C152 46, 166 40, 182 32"
                    fill="none"
                    stroke="#141414"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                    opacity="0.55"
                  />

                  {/* Center alignment mark */}
                  <g stroke="#141414" opacity="0.65">
                    <line x1="210" y1="31" x2="250" y2="31" strokeWidth="1.2" strokeDasharray="3 3" />
                    <line x1="210" y1="39" x2="250" y2="39" strokeWidth="1.2" strokeDasharray="3 3" />
                    <text
                      x="230"
                      y="24"
                      textAnchor="middle"
                      fontSize="9"
                      fill="#141414"
                      stroke="none"
                      fontFamily='"Noto Serif TC", serif'
                    >
                      重合
                    </text>
                  </g>

                  {/* Right: Ling's Own Unmistakable Brushstroke Signature */}
                  <rect
                    x="260"
                    y="6"
                    width="196"
                    height="58"
                    rx="2"
                    fill="#faf8f3"
                    stroke="#141414"
                    strokeWidth="1.25"
                  />
                  <text x="270" y="21" fontSize="9.5" fill="#141414" fontFamily='"Noto Serif TC", serif' fontWeight="700">
                    鈴之手跡
                  </text>
                  <path
                    d="M292 46 C308 28, 322 26, 330 44 M300 38 H322 M311 30 V54 C311 56, 318 54, 324 48 M348 28 L338 42 M348 28 L360 40 M344 42 H356 M350 42 V54 C350 56, 358 53, 370 44"
                    fill="none"
                    stroke="#111111"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="382" cy="49" r="2.0" fill="#111111" />
                  <path
                    d="M394 48 C408 46, 422 40, 438 32"
                    fill="none"
                    stroke="#111111"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>

                <div
                  style={{
                    marginTop: 6,
                    fontSize: '0.76rem',
                    color: '#444444',
                    lineHeight: 1.55,
                    fontStyle: 'italic',
                  }}
                >
                  起筆微顫、末鉤上挑——那不是陌生人的委託，而是尚未忘記鈴聲之前的你，寫給自己的路標。
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footnote hint */}
        <div
          style={{
            marginTop: 14,
            fontSize: '0.78rem',
            color: '#555555',
            lineHeight: 1.6,
            letterSpacing: '0.05em',
            textAlign: 'center',
          }}
        >
          {stage.inkHint}
        </div>
      </div>
    </article>
  );
};
