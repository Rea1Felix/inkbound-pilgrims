import React, { useCallback, useEffect, useState } from 'react';
import { PrologueViewProps, StorySceneBeat, TravelerId } from '../types/game';
import { TRAVELERS } from '../data';
import { FadingPortrait, InkSymbol } from '../visuals';
import { inkAudio } from '../audio/inkAudio';

const FALLBACK_BEATS: StorySceneBeat[] = [
  {
    id: 'fallback_1',
    speaker: 'zhong',
    speakerName: '忠・退役信使',
    portraitTravelerId: 'zhong',
    text: '起點驛站的牆上，掛滿了數十年沒送出去的信。今晨有人留下一封無名之信，信封上的墨正一日日變淡。',
    soundCue: 'page_turn',
  },
  {
    id: 'fallback_2',
    speaker: 'ling',
    speakerName: '鈴・狐狸信使',
    portraitTravelerId: 'ling',
    text: '「地址指向源頭之井……好。我這就帶著鈴鐺上路，趕在信與我們都褪成白紙之前。」',
    emphasis: true,
    soundCue: 'bell',
  },
];

function isTravelerId(speaker?: string): speaker is TravelerId {
  return Boolean(speaker && speaker in TRAVELERS);
}

export const PrologueView: React.FC<PrologueViewProps> = ({
  beats,
  cycleNumber,
  returnedNamesCount,
  textSpeed = 'normal',
  reducedMotion = false,
  onComplete,
  onSkip,
}) => {
  const safeBeats = beats.length > 0 ? beats : FALLBACK_BEATS;
  const [beatIndex, setBeatIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);

  const currentBeat = safeBeats[Math.min(beatIndex, safeBeats.length - 1)];
  const fullText = currentBeat.text;
  const isInstant = textSpeed === 'instant' || reducedMotion;
  const isFullyRevealed = isInstant || visibleChars >= fullText.length;
  const isLastBeat = beatIndex >= safeBeats.length - 1;

  // Typewriter reveal per beat
  useEffect(() => {
    setVisibleChars(isInstant ? fullText.length : 0);
    if (currentBeat.soundCue) {
      inkAudio.play(currentBeat.soundCue);
    }
  }, [beatIndex, currentBeat.soundCue, fullText.length, isInstant]);

  useEffect(() => {
    if (isInstant || visibleChars >= fullText.length) return;
    const step = textSpeed === 'fast' ? 4 : 2;
    const delay = textSpeed === 'fast' ? 12 : 20;
    const timer = window.setTimeout(() => {
      setVisibleChars((c) => Math.min(fullText.length, c + step));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [visibleChars, fullText, isInstant, textSpeed]);

  const handleAdvance = useCallback(() => {
    inkAudio.unlock();
    if (!isFullyRevealed) {
      setVisibleChars(fullText.length);
      return;
    }
    if (isLastBeat) {
      onComplete();
      return;
    }
    inkAudio.play('page_turn');
    setBeatIndex((i) => Math.min(safeBeats.length - 1, i + 1));
  }, [isFullyRevealed, fullText.length, isLastBeat, onComplete, safeBeats.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAdvance, onSkip]);

  const portraitId =
    currentBeat.portraitTravelerId ??
    (isTravelerId(currentBeat.speaker) ? currentBeat.speaker : undefined);

  const speakerLabel =
    currentBeat.speakerName ??
    (isTravelerId(currentBeat.speaker)
      ? `${TRAVELERS[currentBeat.speaker].name}・${TRAVELERS[currentBeat.speaker].title}`
      : currentBeat.speaker === 'elder'
        ? '驛站老者'
        : '白境手記');

  return (
    <section
      className="prologue-view anim-fade-in"
      onClick={handleAdvance}
      aria-label="序章：起點驛站"
    >
      <header className="prologue-header" onClick={(e) => e.stopPropagation()}>
        <div className="prologue-location">
          <span className="seal-stamp seal-stamp--inverted">序章</span>
          <InkSymbol id="station" size={16} />
          <span>起點驛站 · 第 {cycleNumber} 輪墨途</span>
          {returnedNamesCount > 0 && (
            <span className="seal-stamp seal-stamp--gold">
              記憶猶存 {returnedNamesCount}
            </span>
          )}
        </div>

        <button
          type="button"
          className="ink-btn ink-btn--ghost ink-btn--sm"
          onClick={onSkip}
        >
          <span>跳過序章</span>
          <span className="ink-kbd">Esc</span>
        </button>
      </header>

      <article className="ink-frame--double prologue-stage anim-fade-in" key={currentBeat.id}>
        <div className="prologue-portrait-box">
          {portraitId ? (
            <>
              <FadingPortrait
                travelerId={portraitId}
                ink={TRAVELERS[portraitId].maxInk}
                maxInk={TRAVELERS[portraitId].maxInk}
                size="lg"
                active
                reducedMotion={reducedMotion}
                showStageSeal={false}
              />
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-pale)', letterSpacing: '0.14em' }}>
                {TRAVELERS[portraitId].species}／{TRAVELERS[portraitId].role}
              </span>
            </>
          ) : (
            <div
              className="ink-frame--soft"
              style={{
                width: 140,
                height: 168,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                padding: 16,
              }}
            >
              <InkSymbol id="envelope" size={56} />
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-pale)', letterSpacing: '0.16em' }}>
                無名之信
              </span>
            </div>
          )}
        </div>

        <div>
          <div className="prologue-speaker-plaque">
            <span className="seal-stamp">{speakerLabel}</span>
            <span style={{ fontSize: '0.76rem', color: 'var(--ink-faint)' }}>
              {beatIndex + 1} / {safeBeats.length}
            </span>
          </div>

          <p
            className={`prologue-text ${currentBeat.emphasis ? 'prologue-text--emphasis' : ''}`}
          >
            {fullText.slice(0, visibleChars)}
            {!isFullyRevealed && <span style={{ opacity: 0.4 }}>▍</span>}
          </p>
        </div>
      </article>

      <footer className="prologue-footer" onClick={(e) => e.stopPropagation()}>
        <div className="prologue-dots" aria-hidden="true">
          {safeBeats.map((b, i) => (
            <span
              key={b.id}
              className={`prologue-dot ${
                i === beatIndex
                  ? 'prologue-dot--active'
                  : i < beatIndex
                    ? 'prologue-dot--done'
                    : ''
              }`}
            />
          ))}
        </div>

        {isLastBeat && isFullyRevealed ? (
          <button
            type="button"
            className="ink-btn ink-btn--primary ink-btn--lg"
            onClick={onComplete}
          >
            <InkSymbol id="bell" size={18} />
            <span>搖響銅鈴，踏入墨途</span>
            <span className="ink-kbd">Enter</span>
          </button>
        ) : (
          <button
            type="button"
            className="ink-btn"
            onClick={handleAdvance}
          >
            <span>{isFullyRevealed ? '續讀下頁' : '立即顯字'}</span>
            <span className="ink-kbd">Enter</span>
          </button>
        )}
      </footer>
    </section>
  );
};

export default PrologueView;
