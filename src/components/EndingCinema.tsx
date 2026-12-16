import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { EndingCinemaProps, TravelerId } from '../types/game';
import { TRAVELER_EPILOGUES, TRAVELER_LIST, TRAVELERS } from '../data';
import { FadingPortrait, InkSymbol } from '../visuals';
import { inkAudio } from '../audio/inkAudio';
import { downloadBookmarkPng } from './bookmarkExporter';

function isTravelerId(speaker?: string): speaker is TravelerId {
  return Boolean(speaker && speaker in TRAVELERS);
}

export const EndingCinema: React.FC<EndingCinemaProps> = ({
  state,
  ending,
  onStartNextCycle,
  onReturnToTitle,
}) => {
  const textSpeed = state.settings?.textSpeed ?? 'normal';
  const reducedMotion = Boolean(state.settings?.reducedMotion);
  const isInstantText = textSpeed === 'instant' || reducedMotion;

  const [beatIndex, setBeatIndex] = useState(0);
  const [visibleChars, setVisibleChars] = useState(0);
  const [showLedger, setShowLedger] = useState(ending.beats.length === 0);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const [bookmarkStatus, setBookmarkStatus] = useState<string | null>(null);

  const isGold = ending.colorEvent === 'gold_return';
  const isGreen = ending.colorEvent === 'green_sprout';
  const isFaded = ending.id === 'faded';

  const currentBeat = ending.beats[Math.min(beatIndex, Math.max(0, ending.beats.length - 1))];
  const fullText = currentBeat?.text ?? '';
  const isRevealed = !currentBeat || isInstantText || visibleChars >= fullText.length;

  useEffect(() => {
    setBeatIndex(0);
    setVisibleChars(0);
    setShowLedger(ending.beats.length === 0);
    setBookmarkStatus(null);
  }, [ending.id, ending.beats.length]);

  useEffect(() => {
    if (showLedger || !currentBeat) return;
    setVisibleChars(isInstantText ? fullText.length : 0);
    if (currentBeat.soundCue) {
      inkAudio.play(currentBeat.soundCue);
    }
  }, [showLedger, beatIndex, currentBeat, isInstantText, fullText.length]);

  useEffect(() => {
    if (showLedger || !currentBeat || isInstantText || visibleChars >= fullText.length) return;
    const step = textSpeed === 'fast' ? 4 : 2;
    const delay = textSpeed === 'fast' ? 12 : 22;
    const timer = window.setTimeout(() => {
      setVisibleChars((c) => Math.min(fullText.length, c + step));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [showLedger, currentBeat, visibleChars, fullText.length, isInstantText, textSpeed]);

  const handleAdvanceBeat = useCallback(() => {
    inkAudio.unlock();
    if (!isRevealed) {
      setVisibleChars(fullText.length);
      return;
    }
    if (beatIndex < ending.beats.length - 1) {
      inkAudio.play('page_turn');
      setBeatIndex((i) => i + 1);
    } else {
      inkAudio.play(isGold ? 'gold_return' : isGreen ? 'green_sprout' : 'bell');
      setShowLedger(true);
    }
  }, [isRevealed, fullText.length, beatIndex, ending.beats.length, isGold, isGreen]);

  useEffect(() => {
    if (state.showCodex) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!showLedger) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleAdvanceBeat();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setShowLedger(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.showCodex, showLedger, handleAdvanceBeat]);

  const traveledCompanions = useMemo(() => {
    const recruited = TRAVELER_LIST.filter((def) => state.travelers[def.id]?.recruited);
    if (recruited.length > 0) return recruited;
    return state.activePartyIds
      .map((id) => TRAVELERS[id])
      .filter((def): def is NonNullable<typeof def> => Boolean(def));
  }, [state.travelers, state.activePartyIds]);

  const handleDownloadBookmark = useCallback(async () => {
    if (bookmarkBusy) return;
    inkAudio.unlock();
    inkAudio.play('brush');
    setBookmarkBusy(true);
    try {
      const res = await downloadBookmarkPng(state, ending);
      setBookmarkStatus(
        `已繪製並下載宣紙行旅書籤（${res.width}×${res.height} PNG · ${res.filename}）`
      );
    } catch {
      setBookmarkStatus('行旅書籤繪製失敗，請再試一次。');
    } finally {
      setBookmarkBusy(false);
    }
  }, [bookmarkBusy, state, ending]);

  // Stage 1: Cinematic Story Beats
  if (!showLedger && currentBeat) {
    const portraitId =
      currentBeat.portraitTravelerId ??
      (isTravelerId(currentBeat.speaker) ? currentBeat.speaker : undefined);

    const cardToneClass = isGold
      ? 'ending-beat-card--gold'
      : isGreen
        ? 'ending-beat-card--green'
        : '';

    return (
      <section className="ending-cinema anim-fade-in" aria-label={`終局：${ending.title}`}>
        <article
          className={`ink-frame--double ending-beat-card ${cardToneClass} anim-fade-in`}
          onClick={handleAdvanceBeat}
          key={currentBeat.id}
        >
          <span
            className={`seal-stamp ${
              isGold
                ? 'seal-stamp--gold'
                : isGreen
                  ? 'seal-stamp--green'
                  : 'seal-stamp--inverted'
            }`}
          >
            {ending.title} · {beatIndex + 1} / {ending.beats.length}
          </span>

          {/* Sacred Emblem or Portrait */}
          {isGreen && beatIndex === ending.beats.length - 1 ? (
            <div className="ending-sprout-emblem">
              <InkSymbol id="seed" size={38} green />
            </div>
          ) : isGold && beatIndex === ending.beats.length - 1 ? (
            <div className="ending-gold-emblem">
              <InkSymbol id="bell" size={36} gold />
            </div>
          ) : isFaded ? (
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
              {state.activePartyIds.map((id) => (
                <FadingPortrait
                  key={id}
                  travelerId={id}
                  ink={0}
                  maxInk={state.travelers[id]?.maxInk ?? 30}
                  size="md"
                  reducedMotion={reducedMotion}
                  showStageSeal={false}
                />
              ))}
            </div>
          ) : portraitId ? (
            <FadingPortrait
              travelerId={portraitId}
              ink={TRAVELERS[portraitId].maxInk}
              maxInk={TRAVELERS[portraitId].maxInk}
              size="lg"
              reducedMotion={reducedMotion}
              showStageSeal={false}
            />
          ) : (
            <InkSymbol
              id={isGreen ? 'seed' : isGold ? 'well' : ending.id === 'cult' ? 'skull' : 'well'}
              size={52}
              gold={isGold}
              green={isGreen}
            />
          )}

          {currentBeat.speakerName && (
            <div style={{ fontSize: '0.84rem', color: 'var(--ink-pale)', letterSpacing: '0.18em' }}>
              {currentBeat.speakerName}
            </div>
          )}

          <p
            style={{
              margin: 0,
              fontSize: currentBeat.emphasis ? '1.24rem' : '1.08rem',
              fontWeight: currentBeat.emphasis ? 700 : 400,
              lineHeight: 2.05,
              color: 'var(--ink-deep)',
              minHeight: 88,
              whiteSpace: 'pre-line',
            }}
          >
            {fullText.slice(0, visibleChars)}
          </p>

          <div
            style={{
              width: '100%',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: 8,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={() => setShowLedger(true)}
            >
              <span>直赴終局銘記</span>
              <span className="ink-kbd">Esc</span>
            </button>

            <button
              type="button"
              className="ink-btn ink-btn--primary"
              onClick={handleAdvanceBeat}
            >
              <span>
                {!isRevealed
                  ? '顯字'
                  : beatIndex < ending.beats.length - 1
                    ? '續讀'
                    : '銘記此輪墨途'}
              </span>
              <span className="ink-kbd">Enter</span>
            </button>
          </div>
        </article>
      </section>
    );
  }

  // Stage 2: Memorial Ledger, Traveler Epilogues & Keepsake Bookmark Exporter
  const { runStats, meta } = state;
  const nextCycle = meta.cycleNumber;
  const unlockedNames =
    ending.unlocksOnNextCycle?.travelers
      ?.map((id) => TRAVELERS[id]?.name)
      .filter(Boolean) ?? [];

  return (
    <section className="ending-cinema anim-fade-in" aria-label="終局銘記">
      <div
        className={`ink-frame--double ending-ledger anim-fade-in ${
          isGold ? 'ending-beat-card--gold' : isGreen ? 'ending-beat-card--green' : ''
        }`}
      >
        <header style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          {isGreen && (
            <div className="ending-sprout-emblem">
              <InkSymbol id="seed" size={34} green />
            </div>
          )}
          {isGold && (
            <div className="ending-gold-emblem">
              <InkSymbol id="well" size={34} gold />
            </div>
          )}

          <span
            className={`seal-stamp ${
              isGold
                ? 'seal-stamp--gold'
                : isGreen
                  ? 'seal-stamp--green'
                  : 'seal-stamp--inverted'
            }`}
          >
            終局見證 · 已解鎖 {meta.unlockedEndings.length} / 4
          </span>

          <h2 style={{ margin: 0, fontSize: '2rem', fontWeight: 900, letterSpacing: '0.18em' }}>
            {ending.title}
          </h2>
          <div style={{ fontSize: '0.9rem', color: 'var(--ink-pale)', letterSpacing: '0.14em' }}>
            {ending.subtitle}
          </div>
          <p className="act-epigraph">「{ending.epigraph}」</p>
          <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.85, maxWidth: 660, color: 'var(--ink-mid)' }}>
            {ending.epilogueSummary}
          </p>
        </header>

        <hr className="ink-divider" />

        {/* Run Stats */}
        <div className="ending-stats-grid">
          <div className="ending-stat-cell">
            <div className="ending-stat-num">{state.day}</div>
            <div className="ending-stat-label">行旅日數</div>
          </div>
          <div className="ending-stat-cell">
            <div className="ending-stat-num">{runStats.nodesVisited}</div>
            <div className="ending-stat-label">踏足節點</div>
          </div>
          <div className="ending-stat-cell">
            <div className="ending-stat-num">{runStats.beastsPacified}</div>
            <div className="ending-stat-label">以墨度化</div>
          </div>
          <div className="ending-stat-cell">
            <div className="ending-stat-num">{runStats.beastsDefeated}</div>
            <div className="ending-stat-label">驅散敵影</div>
          </div>
          <div className="ending-stat-cell">
            <div className="ending-stat-num">{runStats.hiddenNodesLit}</div>
            <div className="ending-stat-label">照顯未寫之處</div>
          </div>
          <div className="ending-stat-cell">
            <div className="ending-stat-num">{runStats.inkSpentTotal}</div>
            <div className="ending-stat-label">燃耗總墨</div>
          </div>
        </div>

        {/* Personalized Traveler Epilogues for recruited companions */}
        {traveledCompanions.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, letterSpacing: '0.12em' }}>
                同行旅人終幕後記（{traveledCompanions.length} 人）
              </span>
              <span style={{ fontSize: '0.74rem', color: 'var(--ink-pale)' }}>
                此輪共行白境之夥伴歸宿
              </span>
            </div>
            <div className="ending-epilogues-grid">
              {traveledCompanions.map((def) => {
                const epilogue = TRAVELER_EPILOGUES[def.id]?.[ending.id];
                const tState = state.travelers[def.id];
                if (!epilogue) return null;
                return (
                  <article key={def.id} className="ending-epilogue-card">
                    <FadingPortrait
                      travelerId={def.id}
                      ink={isFaded ? 0 : Math.max(tState?.ink ?? def.maxInk, Math.round(def.maxInk * 0.6))}
                      maxInk={def.maxInk}
                      size="xs"
                      reducedMotion={reducedMotion}
                      showStageSeal={false}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '0.92rem' }}>{def.name}</strong>
                        <span style={{ fontSize: '0.72rem', color: 'var(--ink-pale)' }}>
                          {def.title}
                        </span>
                      </div>
                      <p className="ending-epilogue-text">{epilogue}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* Returned Names Memorial (Sacred Gold) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.12em' }}>
            源頭之井永存名冊（共 {meta.returnedNames.length} 名）
          </div>
          {meta.returnedNames.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {meta.returnedNames.map((name) => (
                <span key={name} className="seal-stamp seal-stamp--gold">
                  <InkSymbol id="well" size={13} gold />
                  <span>{name}</span>
                </span>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-pale)' }}>
              此輪尚無歸還之名入井，墨跡仍散落於白紙遠方。
            </div>
          )}
        </div>

        {/* Cloak Patches Earned */}
        {runStats.patchesEarnedThisRun.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, letterSpacing: '0.12em' }}>
              本輪縫於斗篷的記憶補丁
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {runStats.patchesEarnedThisRun.map((p) => (
                <span key={p.id} className="seal-stamp">
                  <InkSymbol id={p.motif} size={13} />
                  <span>{p.name}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Cycle Closure & Legacy Note */}
        <div className="ink-frame--soft" style={{ padding: '12px 16px', fontSize: '0.85rem', lineHeight: 1.75, color: 'var(--ink-mid)' }}>
          {isFaded ? (
            <div>
              <strong>輪迴閉環：</strong>
              此輪歸白的旅人並未真正消失——他們已化為空白獸殘影，將在下一輪墨途的荒原與未寫之處與新旅人重逢。
            </div>
          ) : (
            <div>
              <strong>留墨予後來者：</strong>
              已歸還的名字與終局碎片已銘刻於源頭之井。
              {unlockedNames.length > 0 && (
                <span> 下一輪啟程時，{unlockedNames.join('、')} 將回應你的鈴聲同行。</span>
              )}
              {ending.unlocksOnNextCycle?.codexTitle && (
                <span> 解鎖銘文：「{ending.unlocksOnNextCycle.codexTitle}」。</span>
              )}
            </div>
          )}
        </div>

        {bookmarkStatus && (
          <div className="bookmark-export-status anim-fade-in" role="status" aria-live="polite">
            {bookmarkStatus}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
          <button
            type="button"
            className="ink-btn ink-btn--lg"
            disabled={bookmarkBusy}
            onClick={handleDownloadBookmark}
          >
            <InkSymbol id="scroll" size={18} gold={isGold} green={isGreen} />
            <span>{bookmarkBusy ? '研墨繪製中……' : '繪製行旅書籤 PNG'}</span>
          </button>
          <button
            type="button"
            className="ink-btn ink-btn--primary ink-btn--lg"
            onClick={onStartNextCycle}
          >
            <InkSymbol id="bell" size={18} />
            <span>踏上第 {nextCycle} 輪墨途</span>
          </button>
          <button
            type="button"
            className="ink-btn ink-btn--lg"
            onClick={onReturnToTitle}
          >
            <span>返回扉頁</span>
          </button>
        </div>
      </div>
    </section>
  );
};

export default EndingCinema;
