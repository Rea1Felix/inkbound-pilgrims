import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  FADING_STAGE_META,
  TitleScreenProps,
  TravelerId,
} from '../types/game';
import { STORY_ACTS, TRAVELERS } from '../data';
import { FadingPortrait, InkSymbol } from '../visuals';
import { inkAudio } from '../audio/inkAudio';

const LazyInkModelViewer3D = lazy(() =>
  import('../visuals/InkModelViewer3D').then((m) => ({ default: m.InkModelViewer3D }))
);

function hasWebGLSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    ('WebGL2RenderingContext' in window || 'WebGLRenderingContext' in window)
  );
}

const SHOWCASE_ORDER: TravelerId[] = ['yu', 'deng', 'ling', 'yuan', 'jiao'];

function toCycleLabel(n: number): string {
  const numerals = ['', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖', '拾'];
  if (n >= 1 && n < numerals.length) return `第 ${numerals[n]} 輪`;
  return `第 ${n} 輪`;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  state,
  onStartNewRun,
  onContinueRun,
  onOpenCodex,
  onToggleMute,
}) => {
  const [selectedId, setSelectedId] = useState<TravelerId>('ling');
  const [confirmReset, setConfirmReset] = useState(false);
  const [showcaseMode, setShowcaseMode] = useState<'duel' | '3d' | '2d'>(() =>
    hasWebGLSupport() ? 'duel' : '2d'
  );

  const reducedMotion = Boolean(state.settings?.reducedMotion);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(reducedMotion);
  }, [reducedMotion]);

  const selectedDef = TRAVELERS[selectedId];

  // Showcase travelers: show Ling + 4 iconic companions, rendering unlocked ones vivid and unseen ones subtly pale
  const showcaseTravelers = useMemo(() => {
    return SHOWCASE_ORDER.map((id) => {
      const def = TRAVELERS[id];
      const unlocked =
        id === 'ling' ||
        def.startsRecruited ||
        state.meta.unlockedTravelers.includes(id) ||
        state.travelers[id]?.recruited;
      return {
        id,
        def,
        unlocked,
        previewInk: unlocked ? def.maxInk : Math.round(def.maxInk * 0.45),
      };
    });
  }, [state.meta.unlockedTravelers, state.travelers]);

  // Keyboard shortcuts for crisp UX
  useEffect(() => {
    if (state.showCodex) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter' && !confirmReset) {
        e.preventDefault();
        if (state.hasActiveRun) {
          onContinueRun();
        } else {
          onStartNewRun();
        }
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        onOpenCodex('travelers');
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        onOpenCodex('models');
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        onToggleMute();
      } else if (e.key === 'Escape' && confirmReset) {
        setConfirmReset(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.showCodex, state.hasActiveRun, confirmReset, onContinueRun, onStartNewRun, onOpenCodex, onToggleMute]);

  const activePartyNames = state.activePartyIds
    .map((id) => TRAVELERS[id]?.name)
    .filter(Boolean)
    .join('・');

  const actInfo = STORY_ACTS[state.act];
  const returnedCount = state.meta.returnedNames.length;
  const endingsCount = state.meta.unlockedEndings.length;

  const handleSelectPilgrim = (id: TravelerId) => {
    inkAudio.unlock();
    inkAudio.play(id === 'ling' ? 'bell' : 'brush');
    setSelectedId(id);
  };

  const handleNewRunClick = () => {
    inkAudio.unlock();
    if (state.hasActiveRun && !confirmReset) {
      inkAudio.play('page_turn');
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    onStartNewRun();
  };

  return (
    <section className="title-screen anim-fade-in" aria-label="墨途：白境旅人 扉頁">
      {/* Top Bar: Cycle Seal, Progress Pills, Audio & Settings Controls */}
      <header className="title-topbar">
        <div className="title-cycle-cluster">
          <span className="seal-stamp seal-stamp--inverted">
            {toCycleLabel(state.meta.cycleNumber)}墨途
          </span>
          {returnedCount > 0 && (
            <button
              type="button"
              className="seal-stamp seal-stamp--gold"
              style={{ cursor: 'pointer' }}
              onClick={() => onOpenCodex('names')}
              title="檢視已歸還的名字"
            >
              <InkSymbol id="well" size={14} gold />
              <span>已歸還之名 {returnedCount}</span>
            </button>
          )}
          <button
            type="button"
            className="title-meta-pill"
            style={{ cursor: 'pointer' }}
            onClick={() => onOpenCodex('endings')}
          >
            <InkSymbol id="scroll" size={14} />
            <span>終局 {endingsCount} / 4</span>
          </button>
        </div>

        <div className="title-cycle-cluster">
          <button
            type="button"
            className="ink-btn ink-btn--ghost ink-btn--sm"
            onClick={() => onOpenCodex('rules')}
          >
            <InkSymbol id="envelope" size={14} />
            <span>墨途守則</span>
          </button>
          <button
            type="button"
            className="ink-btn ink-btn--ghost ink-btn--sm"
            onClick={() => onOpenCodex('settings')}
            title="調整聲律音量、文字流速與匯出／匯入墨卷存檔"
          >
            <InkSymbol id="scroll" size={14} />
            <span>墨卷設定</span>
          </button>
          <button
            type="button"
            className="ink-btn ink-btn--ghost ink-btn--sm"
            onClick={onToggleMute}
            aria-pressed={state.audioMuted}
          >
            <InkSymbol id="bell" size={14} />
            <span>{state.audioMuted ? '聲律：靜' : '聲律：啟'}</span>
            <span className="ink-kbd">M</span>
          </button>
        </div>
      </header>

      {/* Main Asymmetric Centerpiece */}
      <div className="title-main">
        {/* Left: Calligraphic Title & Menu */}
        <div className="title-left">
          <div className="title-calligraphy-group">
            <div className="title-vertical-stamp" aria-hidden="true">
              白境行記
            </div>
            <div className="title-heading-block">
              <h1 className="title-cn">墨途：白境旅人</h1>
              <p className="title-en">INKBOUND PILGRIMS</p>
            </div>
          </div>

          <p className="title-tagline">
            在一張無邊的白紙世界裡，帶著一群小動物旅人，把散落的名字、記憶與未送達的信送回源頭之井——趕在自己褪色成白之前。
          </p>

          <nav className="title-actions" aria-label="主選單">
            {state.hasActiveRun ? (
              <>
                <button
                  type="button"
                  className="ink-btn ink-btn--primary ink-btn--lg"
                  onClick={onContinueRun}
                >
                  <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                    <span>續行墨途</span>
                    <span className="title-continue-meta">
                      第{actInfo?.numeral ?? state.act}幕・第 {state.day} 日・{activePartyNames}
                    </span>
                  </span>
                  <span className="ink-kbd">Enter</span>
                </button>

                {confirmReset ? (
                  <div className="ink-frame title-confirm-box anim-fade-in">
                    <span>已有行進中的墨途，確定重啟新途？（已歸還的名字與圖鑑仍會永久保留）</span>
                    <div className="title-confirm-actions">
                      <button
                        type="button"
                        className="ink-btn ink-btn--primary ink-btn--sm"
                        onClick={handleNewRunClick}
                      >
                        <span>確認重啟</span>
                      </button>
                      <button
                        type="button"
                        className="ink-btn ink-btn--sm"
                        onClick={() => setConfirmReset(false)}
                      >
                        <span>留步</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="ink-btn"
                    onClick={handleNewRunClick}
                  >
                    <span>另啟新途</span>
                    <InkSymbol id="bell" size={16} />
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                className="ink-btn ink-btn--primary ink-btn--lg"
                onClick={handleNewRunClick}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <InkSymbol id="bell" size={18} />
                  <span>踏上墨途</span>
                </span>
                <span className="ink-kbd">Enter</span>
              </button>
            )}

            <div className="title-sub-actions">
              <button
                type="button"
                className="ink-btn ink-btn--sm"
                onClick={() => onOpenCodex('travelers')}
              >
                <InkSymbol id="scroll" size={15} />
                <span>旅人圖鑑</span>
                <span className="ink-kbd">C</span>
              </button>
              <button
                type="button"
                className="ink-btn ink-btn--sm"
                onClick={() => onOpenCodex('models')}
              >
                <InkSymbol id="eye" size={15} />
                <span>立體墨模</span>
                <span className="ink-kbd">V</span>
              </button>
              <button
                type="button"
                className="ink-btn ink-btn--sm"
                onClick={() => onOpenCodex('names')}
              >
                <InkSymbol id="well" size={15} gold={returnedCount > 0} />
                <span>記憶名錄</span>
              </button>
            </div>
          </nav>
        </div>

        {/* Right: Illustrated Pilgrim Showcase over Ink Horizon */}
        <div className="title-showcase">
          <div className="title-showcase-mode-bar">
            <button
              type="button"
              className={`ink-btn ink-btn--sm ${showcaseMode === 'duel' ? 'ink-btn--primary' : 'ink-btn--ghost'}`}
              onClick={() => setShowcaseMode('duel')}
            >
              <span>3D 對招演武</span>
            </button>
            <button
              type="button"
              className={`ink-btn ink-btn--sm ${showcaseMode === '3d' ? 'ink-btn--primary' : 'ink-btn--ghost'}`}
              onClick={() => setShowcaseMode('3d')}
            >
              <span>3D 單模轉盤</span>
            </button>
            <button
              type="button"
              className={`ink-btn ink-btn--sm ${showcaseMode === '2d' ? 'ink-btn--primary' : 'ink-btn--ghost'}`}
              onClick={() => setShowcaseMode('2d')}
            >
              <span>2D 原畫立繪</span>
            </button>
          </div>

          {(showcaseMode === 'duel' || showcaseMode === '3d') && (
            <div className="title-3d-stage-card ink-frame--soft">
              <Suspense
                fallback={
                  <div className="ink-model-fallback" style={{ height: 236 }}>
                    <span>正在展開 3D 水墨演武台…</span>
                  </div>
                }
              >
                <LazyInkModelViewer3D
                  category="traveler"
                  modelId={selectedId}
                  stage={
                    showcaseTravelers.find((t) => t.id === selectedId)?.unlocked
                      ? 'vivid'
                      : 'missing'
                  }
                  anim="attack_melee"
                  duelMode={showcaseMode === 'duel'}
                  autoRotate={!reducedMotion}
                  reducedMotion={reducedMotion}
                  height={236}
                />
              </Suspense>
              <div className="title-3d-pilgrim-tabs" role="list" aria-label="切換 3D 預覽旅人">
                {showcaseTravelers.map(({ id, def, unlocked }) => (
                  <button
                    key={id}
                    type="button"
                    role="listitem"
                    className={`ink-btn ink-btn--sm ${
                      id === selectedId ? 'ink-btn--primary' : ''
                    }`}
                    onClick={() => handleSelectPilgrim(id)}
                  >
                    <span>
                      {def.name}
                      {!unlocked ? '・淡' : ''}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {showcaseMode === '2d' && (
            <div className="title-pilgrim-stage" role="list" aria-label="白境旅人剪影">
              {showcaseTravelers.map(({ id, def, unlocked, previewInk }) => {
                const isLead = id === 'ling';
                const isSelected = id === selectedId;
                return (
                  <button
                    key={id}
                    type="button"
                    role="listitem"
                    className={`title-pilgrim-btn ${isLead ? 'title-pilgrim-btn--lead' : ''} ${
                      isSelected ? 'title-pilgrim-btn--selected' : ''
                    }`}
                    onClick={() => handleSelectPilgrim(id)}
                    title={`${def.name} — ${def.title}`}
                  >
                    <FadingPortrait
                      travelerId={id}
                      ink={previewInk}
                      maxInk={def.maxInk}
                      size={isLead ? 'md' : 'sm'}
                      active={isSelected}
                      unmet={!unlocked}
                      reducedMotion={reducedMotion}
                      showStageSeal={false}
                    />
                    <span className="title-pilgrim-name">
                      {def.name}
                      {!unlocked && <span style={{ opacity: 0.5 }}>・淡</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="title-horizon-line" aria-hidden="true" />

          {selectedDef && (
            <div className="ink-frame--soft title-whisper-box anim-fade-in" key={selectedDef.id}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  marginBottom: 4,
                  fontWeight: 700,
                  color: 'var(--ink-deep)',
                }}
              >
                <InkSymbol id={selectedDef.symbol} size={15} />
                <span>
                  {selectedDef.name} · {selectedDef.species}／{selectedDef.role}
                </span>
                <span className="seal-stamp" style={{ fontSize: '0.7rem', padding: '1px 5px' }}>
                  {selectedDef.signatureItem}
                </span>
              </div>
              <div>「{selectedDef.storyHook}」</div>
            </div>
          )}
        </div>
      </div>

      {/* Footer: Returned Names Ribbon & Roguelite Echo Notice */}
      <footer className="title-footer">
        <div className="title-returned-strip">
          {returnedCount > 0 ? (
            <>
              <span>井畔永存之名：</span>
              {state.meta.returnedNames.slice(0, 6).map((name) => (
                <span key={name} className="seal-stamp seal-stamp--gold">
                  {name}
                </span>
              ))}
              {returnedCount > 6 && <span>等 {returnedCount} 處記憶</span>}
            </>
          ) : (
            <span>
              褪色四階：{FADING_STAGE_META.pale.char} → {FADING_STAGE_META.missing.char} →{' '}
              {FADING_STAGE_META.outline.char} → {FADING_STAGE_META.white.char} · 墨即是血，亦是行資
            </span>
          )}
        </div>

        {state.meta.previousFadedEchoes.length > 0 ? (
          <div className="title-echo-whisper">
            上輪歸白的「
            {state.meta.previousFadedEchoes
              .slice(0, 3)
              .map((e) => e.name)
              .join('、')}
            」正化作空白獸徘徊於白境……
          </div>
        ) : (
          <div className="title-echo-whisper">
            全卷黑墨白紙・唯歸還之金與萌芽之綠破墨而生
          </div>
        )}
      </footer>
    </section>
  );
};

export default TitleScreen;
