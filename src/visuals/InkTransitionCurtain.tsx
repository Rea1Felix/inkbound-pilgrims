// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Organic Sumi-e Ink Transition Curtain
// Owned exclusively by @polish-art
// Lightweight 420ms GPU-composited sumi-e ink-wash / xuan-paper curtain
// triggered on screen changes. Zero pointer-event blocking; unmounts when idle.
// Strict monochrome: pure sumi ink washes on warm xuan rice paper (#faf8f3).
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import type { InkTransitionCurtainProps } from '../types/game';

const CURTAIN_KEYFRAMES_ID = 'ip-ink-transition-curtain-keyframes';

function ensureCurtainKeyframes(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(CURTAIN_KEYFRAMES_ID)) return;
  const style = document.createElement('style');
  style.id = CURTAIN_KEYFRAMES_ID;
  style.textContent = `
    @keyframes ip-curtain-paper-veil {
      0% { opacity: 0; }
      24% { opacity: 0.86; }
      56% { opacity: 0.56; }
      100% { opacity: 0; }
    }
    @keyframes ip-curtain-paper-reduced {
      0% { opacity: 0.42; }
      100% { opacity: 0; }
    }
    @keyframes ip-curtain-wash-sweep {
      0% {
        opacity: 0;
        transform: translate3d(-4%, 0, 0) scaleX(0.96);
      }
      28% {
        opacity: 0.24;
        transform: translate3d(0%, 0, 0) scaleX(1.01);
      }
      72% {
        opacity: 0.09;
        transform: translate3d(3%, 0, 0) scaleX(1.03);
      }
      100% {
        opacity: 0;
        transform: translate3d(6%, 0, 0) scaleX(1.05);
      }
    }
    @keyframes ip-curtain-brush-line {
      0% {
        opacity: 0;
        transform: scaleX(0.2);
      }
      30% {
        opacity: 0.34;
        transform: scaleX(1);
      }
      100% {
        opacity: 0;
        transform: scaleX(1.08);
      }
    }
  `;
  document.head.appendChild(style);
}

function prefersSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const InkTransitionCurtain: React.FC<InkTransitionCurtainProps> = ({
  transitionKey,
  reducedMotion = false,
  durationMs = 420,
}) => {
  const prevKeyRef = useRef<string>(transitionKey);
  const [burstSeq, setBurstSeq] = useState<number>(0);
  const [visible, setVisible] = useState<boolean>(false);

  useEffect(() => {
    ensureCurtainKeyframes();
  }, []);

  useEffect(() => {
    if (prevKeyRef.current === transitionKey) return;
    prevKeyRef.current = transitionKey;

    const effectiveReduced = reducedMotion || prefersSystemReducedMotion();
    const effectiveDuration = effectiveReduced ? Math.min(180, durationMs) : Math.max(200, durationMs);

    setBurstSeq((s) => s + 1);
    setVisible(true);

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, effectiveDuration + 35);

    return () => window.clearTimeout(timer);
  }, [transitionKey, reducedMotion, durationMs]);

  if (!visible || burstSeq === 0) {
    return null;
  }

  const effectiveReduced = reducedMotion || prefersSystemReducedMotion();
  const effectiveDuration = effectiveReduced ? Math.min(180, durationMs) : Math.max(200, durationMs);

  return (
    <div
      key={burstSeq}
      className="ip-ink-transition-curtain"
      data-transition-key={transitionKey}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 65,
        pointerEvents: 'none',
        overflow: 'hidden',
        willChange: 'opacity',
      }}
    >
      {/* Warm xuan rice-paper wash veil */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 48%, rgba(250, 248, 243, 0.96) 0%, rgba(246, 243, 235, 0.9) 58%, rgba(236, 232, 222, 0.86) 100%)',
          animation: effectiveReduced
            ? `ip-curtain-paper-reduced ${effectiveDuration}ms ease-out forwards`
            : `ip-curtain-paper-veil ${effectiveDuration}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
          willChange: 'opacity',
        }}
      />

      {/* Organic horizontal sumi-e ink-wash brush sweep (skipped when reducedMotion) */}
      {!effectiveReduced && (
        <>
          <svg
            viewBox="0 0 1440 900"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: '-4%',
              width: '108%',
              height: '108%',
              animation: `ip-curtain-wash-sweep ${effectiveDuration}ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
              willChange: 'transform, opacity',
            }}
          >
            <defs>
              <linearGradient id="ip-curtain-grad-top" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#141414" stopOpacity="0" />
                <stop offset="28%" stopColor="#141414" stopOpacity="0.45" />
                <stop offset="68%" stopColor="#1c1c1c" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#141414" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="ip-curtain-bloom" cx="50%" cy="50%" r="52%">
                <stop offset="0%" stopColor="#111111" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#1c1c1c" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#faf8f3" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Soft atmospheric sumi bloom across center */}
            <ellipse cx="720" cy="450" rx="680" ry="300" fill="url(#ip-curtain-bloom)" />

            {/* Dry-brush calligraphy ink-wash ribbons */}
            <path
              d="M-40 240 C260 198, 590 278, 940 226 C1170 194, 1340 240, 1480 218 L1480 264 C1220 296, 860 250, 520 292 C240 326, 70 282, -40 296 Z"
              fill="url(#ip-curtain-grad-top)"
              opacity="0.38"
            />
            <path
              d="M-40 612 C320 658, 690 582, 1040 634 C1240 662, 1380 622, 1480 644 L1480 688 C1220 660, 860 712, 480 666 C230 638, 80 680, -40 664 Z"
              fill="url(#ip-curtain-grad-top)"
              opacity="0.32"
            />
          </svg>

          {/* Subtle center hairline ink stroke echoing a brush passing over paper */}
          <div
            style={{
              position: 'absolute',
              left: '14%',
              right: '14%',
              top: '50%',
              height: 1.5,
              background:
                'linear-gradient(90deg, rgba(17,17,17,0) 0%, rgba(17,17,17,0.42) 32%, rgba(17,17,17,0.52) 50%, rgba(17,17,17,0.38) 68%, rgba(17,17,17,0) 100%)',
              transformOrigin: 'center center',
              animation: `ip-curtain-brush-line ${effectiveDuration}ms ease-out forwards`,
              willChange: 'transform, opacity',
            }}
          />
        </>
      )}
    </div>
  );
};
