import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CampDialogue,
  CampViewProps,
  CloakPatch,
  FADING_STAGE_META,
  MarketItem,
  TravelerId,
} from '../types/game';
import { CAMP_DIALOGUES, TRAVELER_LIST, TRAVELERS } from '../data';
import {
  calculateCampMendAmount,
  canAffordMarketItem,
  getAllSynergyStates,
  getEligibleCampDialogues,
  getFadingStage,
  hasRestedAtCurrentCamp,
} from '../engine';
import { CloakPatchCanvas, FadingPortrait, InkSymbol } from '../visuals';
import { inkAudio } from '../audio/inkAudio';

type CampTab = 'rest' | 'dialogues' | 'roster' | 'patches' | 'market';

const CATEGORY_LABELS: Record<MarketItem['category'], string> = {
  ink_vial: '墨瓶',
  name_scroll: '名卷',
  relic: '行具',
  intel: '情報',
};

function isTravelerId(speaker?: string): speaker is TravelerId {
  return Boolean(speaker && speaker in TRAVELERS);
}

export const CampView: React.FC<CampViewProps> = ({
  state,
  mode,
  onRestAndMend,
  onTogglePartyMember,
  onStartDialogue,
  onCompleteDialogue,
  onCloseDialogue,
  onPurchaseItem,
  onLeaveCamp,
  onOpenLetter,
}) => {
  const [activeTab, setActiveTab] = useState<CampTab>(mode === 'market' ? 'market' : 'rest');
  const [lineIndex, setLineIndex] = useState(0);
  const [selectedPatchId, setSelectedPatchId] = useState<string | null>(null);
  const reducedMotion = Boolean(state.settings?.reducedMotion);

  useEffect(() => {
    setActiveTab(mode === 'market' ? 'market' : 'rest');
  }, [mode]);

  const currentNode = useMemo(
    () => state.mapNodes.find((n) => n.id === state.currentNodeId) ?? null,
    [state.mapNodes, state.currentNodeId]
  );

  const isDedicatedCamp = currentNode?.type === 'camp' || currentNode?.type === 'station';
  const alreadyRested = hasRestedAtCurrentCamp(state);
  const isFreeCampRest = isDedicatedCamp && !alreadyRested;

  const mendBreakdown = useMemo(
    () => calculateCampMendAmount(state.activePartyIds, state.travelers),
    [state.activePartyIds, state.travelers]
  );

  const eligibleDialogues = useMemo(
    () => getEligibleCampDialogues(CAMP_DIALOGUES, state),
    [state]
  );

  const activeDialogue: CampDialogue | null = useMemo(
    () =>
      state.activeCampDialogueId
        ? CAMP_DIALOGUES.find((d) => d.id === state.activeCampDialogueId) ?? null
        : null,
    [state.activeCampDialogueId]
  );

  useEffect(() => {
    setLineIndex(0);
  }, [activeDialogue?.id]);

  const recruitedTravelers = useMemo(
    () => TRAVELER_LIST.filter((def) => state.travelers[def.id]?.recruited),
    [state.travelers]
  );

  const allSynergies = useMemo(
    () => getAllSynergyStates(state.activePartyIds, state.travelers),
    [state.activePartyIds, state.travelers]
  );

  const activeSynergyCount = useMemo(
    () => allSynergies.filter((s) => s.active).length,
    [allSynergies]
  );

  // Deduplicated Cloak Patches gallery across party + runStats
  const allPatches = useMemo(() => {
    const map = new Map<string, { patch: CloakPatch; ownerName: string }>();
    for (const def of TRAVELER_LIST) {
      const t = state.travelers[def.id];
      if (!t) continue;
      for (const p of t.cloakPatches) {
        if (!map.has(p.id)) {
          map.set(p.id, { patch: p, ownerName: def.name });
        }
      }
    }
    for (const p of state.runStats.patchesEarnedThisRun) {
      if (!map.has(p.id)) {
        map.set(p.id, { patch: p, ownerName: '鈴' });
      }
    }
    return Array.from(map.values());
  }, [state.travelers, state.runStats.patchesEarnedThisRun]);

  const patchList = useMemo(() => allPatches.map((entry) => entry.patch), [allPatches]);

  useEffect(() => {
    if (allPatches.length === 0) {
      setSelectedPatchId(null);
    } else if (!selectedPatchId || !allPatches.some((x) => x.patch.id === selectedPatchId)) {
      setSelectedPatchId(allPatches[0].patch.id);
    }
  }, [allPatches, selectedPatchId]);

  const handleAdvanceDialogue = useCallback(() => {
    if (!activeDialogue) return;
    if (lineIndex < activeDialogue.lines.length - 1) {
      inkAudio.play('page_turn');
      setLineIndex((i) => i + 1);
    } else {
      onCompleteDialogue(activeDialogue.id);
    }
  }, [activeDialogue, lineIndex, onCompleteDialogue]);

  // Keyboard shortcuts
  useEffect(() => {
    if (state.showCodex || state.letterModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (activeDialogue) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleAdvanceDialogue();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onCloseDialogue();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onLeaveCamp();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state.showCodex,
    state.letterModalOpen,
    activeDialogue,
    handleAdvanceDialogue,
    onCloseDialogue,
    onLeaveCamp,
  ]);

  const switchTab = (next: CampTab) => {
    inkAudio.play('page_turn');
    setActiveTab(next);
  };

  const hasTuoDiscount =
    state.activePartyIds.includes('tuo') ||
    Boolean(state.travelers.tuo?.recruited && state.travelers.tuo.ink > 0);

  const expectedHealAmount = isFreeCampRest
    ? mendBreakdown.totalAmount
    : 10 + Math.floor(mendBreakdown.shouBonus * 0.5);

  const anyPartyNeedsInk = state.activePartyIds.some((id) => {
    const t = state.travelers[id];
    return t && t.ink < t.maxInk;
  });

  const canPerformMend = isFreeCampRest || (anyPartyNeedsInk && state.inkReserve >= 6);

  return (
    <section
      className="camp-view anim-fade-in"
      aria-label={mode === 'market' ? '行商市集' : '墨途營地'}
    >
      {/* HEADER */}
      <header className="camp-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span className="seal-stamp seal-stamp--inverted">
            {mode === 'market' ? '行商市集' : isDedicatedCamp ? '營地燈火' : '隨行整裝'}
          </span>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', letterSpacing: '0.12em' }}>
              {currentNode?.name ?? (mode === 'market' ? '馱的市集' : '墨途小營')}
            </h2>
            <div style={{ fontSize: '0.76rem', color: 'var(--ink-pale)' }}>
              公用墨壺 {state.inkReserve} / {state.maxInkReserve} · 出戰小隊{' '}
              {state.activePartyIds.length} / 3 人 · 羈絆共鳴 {activeSynergyCount} · 斗篷補丁{' '}
              {allPatches.length} 塊
            </div>
          </div>

          <nav className="camp-tabs" aria-label="營地分頁">
            {mode === 'market' ? (
              <button
                type="button"
                className={`camp-tab ${activeTab === 'market' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('market')}
              >
                行商貨架
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={`camp-tab ${activeTab === 'rest' ? 'camp-tab--active' : ''}`}
                  onClick={() => switchTab('rest')}
                >
                  補墨休整
                </button>
                <button
                  type="button"
                  className={`camp-tab ${activeTab === 'dialogues' ? 'camp-tab--active' : ''}`}
                  onClick={() => switchTab('dialogues')}
                >
                  營地夜話 {eligibleDialogues.length > 0 ? `(${eligibleDialogues.length})` : ''}
                </button>
              </>
            )}
            <button
              type="button"
              className={`camp-tab ${activeTab === 'roster' ? 'camp-tab--active' : ''}`}
              onClick={() => switchTab('roster')}
            >
              行隊編制 ({recruitedTravelers.length})
            </button>
            <button
              type="button"
              className={`camp-tab ${activeTab === 'patches' ? 'camp-tab--active' : ''}`}
              onClick={() => switchTab('patches')}
            >
              斗篷補丁 ({allPatches.length})
            </button>
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {onOpenLetter && (
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={() => {
                inkAudio.play('page_turn');
                onOpenLetter();
              }}
              title="於燈下拆閱無名之信"
            >
              <InkSymbol id="envelope" size={14} />
              <span>信墨 {state.letterInk}%</span>
            </button>
          )}
          <button
            type="button"
            className="ink-btn ink-btn--primary ink-btn--sm"
            onClick={onLeaveCamp}
          >
            <span>{mode === 'market' ? '離開市集' : '熄燈續行'}</span>
            <span className="ink-kbd">Esc</span>
          </button>
        </div>
      </header>

      {/* BODY */}
      <div className="camp-content">
        {/* ACTIVE CAMP DIALOGUE READER OVERLAY */}
        {activeDialogue ? (
          <article className="ink-frame--double dialogue-reader-stage anim-fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="seal-stamp seal-stamp--inverted">營地夜話</span>
                <strong style={{ fontSize: '1.1rem', letterSpacing: '0.1em' }}>
                  {activeDialogue.title}
                </strong>
                <span className="seal-stamp seal-stamp--pale">
                  {activeDialogue.relationshipTag}
                </span>
              </div>
              <button
                type="button"
                className="ink-btn ink-btn--ghost ink-btn--sm"
                onClick={onCloseDialogue}
              >
                <span>暫離夜話</span>
                <span className="ink-kbd">Esc</span>
              </button>
            </div>

            {/* Dual Participant Portraits */}
            <div className="dialogue-speakers-row">
              {activeDialogue.participants.map((pid) => {
                const currentLine = activeDialogue.lines[lineIndex];
                const isSpeaking = currentLine?.speaker === pid;
                const tState = state.travelers[pid];
                const tDef = TRAVELERS[pid];
                if (!tDef) return null;
                return (
                  <div
                    key={pid}
                    className={`dialogue-speaker-slot ${
                      isSpeaking ? 'dialogue-speaker-slot--speaking' : ''
                    }`}
                  >
                    <FadingPortrait
                      travelerId={pid}
                      ink={tState?.ink ?? tDef.maxInk}
                      maxInk={tState?.maxInk ?? tDef.maxInk}
                      size="md"
                      active={isSpeaking}
                      reducedMotion={reducedMotion}
                      showStageSeal={false}
                    />
                    <span className="seal-stamp">{tDef.name}</span>
                  </div>
                );
              })}
            </div>

            {/* Current Dialogue Line */}
            {activeDialogue.lines[lineIndex] && (() => {
              const line = activeDialogue.lines[lineIndex];
              const speakerName =
                line.speakerName ??
                (isTravelerId(line.speaker)
                  ? `${TRAVELERS[line.speaker].name}・${TRAVELERS[line.speaker].role}`
                  : '營火旁');
              return (
                <div
                  className="dialogue-line-box"
                  onClick={handleAdvanceDialogue}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleAdvanceDialogue();
                    }
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="seal-stamp">{speakerName}</span>
                    <span style={{ fontSize: '0.76rem', color: 'var(--ink-pale)' }}>
                      {lineIndex + 1} / {activeDialogue.lines.length}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '1.04rem', lineHeight: 1.95, color: 'var(--ink-deep)' }}>
                    {line.text}
                  </p>
                </div>
              );
            })()}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--ink-pale)' }}>
                {activeDialogue.unlocksPatch && (
                  <span className="seal-stamp">
                    <InkSymbol id={activeDialogue.unlocksPatch.motif} size={13} /> 縫補丁：{activeDialogue.unlocksPatch.name}
                  </span>
                )}
                {activeDialogue.inkBonus && activeDialogue.inkBonus > 0 && (
                  <span className="seal-stamp">回墨 +{activeDialogue.inkBonus}</span>
                )}
              </div>

              <button
                type="button"
                className="ink-btn ink-btn--primary"
                onClick={handleAdvanceDialogue}
              >
                <span>
                  {lineIndex < activeDialogue.lines.length - 1 ? '續聽下一句' : '結束夜話並留存記憶'}
                </span>
                <span className="ink-kbd">Enter</span>
              </button>
            </div>
          </article>
        ) : (
          <>
            {/* TAB: CAMP REST & MEND + QUICK NIGHT TALKS */}
            {activeTab === 'rest' && mode === 'camp' && (
              <div className="camp-grid-two">
                {/* Left: Mend & Rest */}
                <section className="ink-frame camp-section">
                  <h3 className="camp-section-title">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <InkSymbol id="camp" size={18} />
                      <span>燃燈補墨</span>
                    </span>
                    <span className="seal-stamp">
                      {isFreeCampRest ? '營地免費休整' : '墨壺分墨 (-6 儲墨)'}
                    </span>
                  </h3>

                  {mendBreakdown.hasShouBonus && mendBreakdown.bonusLabel && (
                    <div className="ink-frame--soft" style={{ padding: '8px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <InkSymbol id="bamboo" size={16} />
                      <strong>{mendBreakdown.bonusLabel}</strong>
                    </div>
                  )}

                  <p style={{ margin: 0, fontSize: '0.84rem', lineHeight: 1.7, color: 'var(--ink-mid)' }}>
                    {isFreeCampRest
                      ? `在此處營火靜坐，可為所有已同行旅人補墨 +${mendBreakdown.totalAmount}（並補充公用墨壺 +${mendBreakdown.reserveGain}，重描已歸白同伴的輪廓）。`
                      : `已於此處休整過（或正於旅途整裝）。可消耗公用墨壺 6 滴，為出戰小隊臨時補墨 +${expectedHealAmount}。`}
                  </p>

                  <div className="camp-mend-list">
                    {state.activePartyIds.map((id) => {
                      const t = state.travelers[id];
                      const def = TRAVELERS[id];
                      if (!t || !def) return null;
                      const beforeStage = getFadingStage(t.ink, t.maxInk);
                      const projectedInk =
                        t.ink <= 0 && isFreeCampRest
                          ? Math.max(10, Math.round(t.maxInk * 0.42))
                          : Math.min(t.maxInk, t.ink + expectedHealAmount);
                      const afterStage = getFadingStage(projectedInk, t.maxInk);
                      return (
                        <div key={id} className="camp-mend-row">
                          <FadingPortrait
                            travelerId={id}
                            ink={t.ink}
                            maxInk={t.maxInk}
                            size="xs"
                            reducedMotion={reducedMotion}
                            showStageSeal
                          />
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                              <strong>{def.name}</strong>
                              <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.78rem' }}>
                                {t.ink} → <strong>{projectedInk}</strong> / {t.maxInk}
                              </span>
                            </div>
                            <div className="ink-bar">
                              <div
                                className="ink-bar-fill"
                                style={{ width: `${(t.ink / Math.max(1, t.maxInk)) * 100}%` }}
                              />
                            </div>
                          </div>
                          <span className="seal-stamp" style={{ fontSize: '0.72rem' }}>
                            {FADING_STAGE_META[beforeStage].char} → {FADING_STAGE_META[afterStage].char}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="ink-btn ink-btn--primary"
                    disabled={!canPerformMend}
                    onClick={onRestAndMend}
                  >
                    <InkSymbol id="ink_drop" size={16} />
                    <span>
                      {isFreeCampRest
                        ? `圍燈休整（全隊 +${mendBreakdown.totalAmount} 墨）`
                        : `墨壺補墨（耗 6 儲墨，小隊 +${expectedHealAmount} 墨）`}
                    </span>
                  </button>
                </section>

                {/* Right: Night Talks Preview */}
                <section className="ink-frame camp-section">
                  <h3 className="camp-section-title">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <InkSymbol id="lantern" size={18} />
                      <span>營地夜話</span>
                    </span>
                    <span className="seal-stamp seal-stamp--pale">
                      可聽 {eligibleDialogues.length} 段
                    </span>
                  </h3>

                  {eligibleDialogues.length > 0 ? (
                    <div className="dialogue-list">
                      {eligibleDialogues.slice(0, 4).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          className="dialogue-item-btn"
                          onClick={() => onStartDialogue(d.id)}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <strong style={{ fontSize: '0.92rem' }}>{d.title}</strong>
                            <span style={{ fontSize: '0.75rem', color: 'var(--ink-pale)' }}>
                              {d.relationshipTag}
                              {d.advancesQuestFor === 'jiao' ? ' · 【隱藏心願線索】' : ''}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            {d.unlocksPatch && (
                              <span className="seal-stamp" style={{ fontSize: '0.7rem' }}>
                                補丁
                              </span>
                            )}
                            <span className="seal-stamp seal-stamp--inverted" style={{ fontSize: '0.72rem' }}>
                              傾聽
                            </span>
                          </div>
                        </button>
                      ))}
                      {eligibleDialogues.length > 4 && (
                        <button
                          type="button"
                          className="ink-btn ink-btn--ghost ink-btn--sm"
                          onClick={() => switchTab('dialogues')}
                        >
                          <span>檢視全部 {eligibleDialogues.length} 段夜話</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="ink-frame--soft" style={{ padding: 20, textAlign: 'center', fontSize: '0.84rem', color: 'var(--ink-pale)', lineHeight: 1.75 }}>
                      燈火靜燃，此刻無人開口。<br />
                      隨著旅途深入與更多旅人同行，新的夜話與斗篷補丁將陸續浮現。
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB: ALL CAMP DIALOGUES */}
            {activeTab === 'dialogues' && (
              <section className="ink-frame camp-section">
                <h3 className="camp-section-title">
                  <span>營地夜話錄（傾聽旅人心事以獲得補丁與線索）</span>
                  <span className="seal-stamp">已聽 {state.seenDialogueIds.length} 段</span>
                </h3>
                {eligibleDialogues.length > 0 ? (
                  <div className="dialogue-list">
                    {eligibleDialogues.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="dialogue-item-btn"
                        onClick={() => onStartDialogue(d.id)}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {d.participants.map((pid) => (
                              <FadingPortrait
                                key={pid}
                                travelerId={pid}
                                ink={state.travelers[pid]?.ink ?? 30}
                                maxInk={state.travelers[pid]?.maxInk ?? 30}
                                size="xs"
                                reducedMotion={reducedMotion}
                                showStageSeal={false}
                              />
                            ))}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <strong style={{ fontSize: '0.96rem' }}>{d.title}</strong>
                            <span style={{ fontSize: '0.78rem', color: 'var(--ink-pale)' }}>
                              {d.relationshipTag}
                              {d.unlocksPatch ? ` · 獎勵斗篷補丁「${d.unlocksPatch.name}」` : ''}
                              {d.inkBonus ? ` · 回墨 +${d.inkBonus}` : ''}
                            </span>
                          </div>
                        </div>
                        <span className="seal-stamp seal-stamp--inverted">入座傾聽</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--ink-pale)', fontSize: '0.88rem' }}>
                    目前隊伍成員的夜話皆已聆聽完畢。招募新旅人或邁入下一幕可解鎖更多夜話。
                  </div>
                )}
              </section>
            )}

            {/* TAB: MARKET (馱's 行商市集) */}
            {activeTab === 'market' && mode === 'market' && (
              <>
                <div className="ink-frame market-merchant-banner">
                  <FadingPortrait
                    travelerId="tuo"
                    ink={TRAVELERS.tuo.maxInk}
                    maxInk={TRAVELERS.tuo.maxInk}
                    size="sm"
                    reducedMotion={reducedMotion}
                    showStageSeal={false}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '1.08rem', letterSpacing: '0.1em' }}>
                        馱・行商貨車
                      </strong>
                      <span className="seal-stamp">
                        市價波動 {Math.round(state.marketPriceMultiplier * 100)}%
                      </span>
                      {hasTuoDiscount && (
                        <span className="seal-stamp seal-stamp--inverted">
                          【馱・行商交情】全場 75 折
                        </span>
                      )}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-mid)', lineHeight: 1.65 }}>
                      「什麼都賣——濃墨、古卷、失落的名字、炭拓密圖。唯獨不賣我自己的名字，因為我早就忘了。」
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-pale)' }}>公用墨壺</div>
                    <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>
                      {state.inkReserve} <span style={{ fontSize: '0.82rem', fontWeight: 400 }}>墨</span>
                    </div>
                  </div>
                </div>

                <div className="market-grid" data-count={state.marketItems.length}>
                  {state.marketItems.map((item) => {
                    const aff = canAffordMarketItem(state, item);
                    const sold = Boolean(item.purchased);
                    const isNameScroll = Boolean(item.effect.returnName);

                    return (
                      <div
                        key={item.id}
                        className={`market-item-card ${sold ? 'market-item-card--sold' : ''}`}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: '0.96rem' }}>
                              <InkSymbol id={item.icon} size={18} />
                              <span>{item.name}</span>
                            </span>
                            <span className={`seal-stamp ${isNameScroll ? 'seal-stamp--inverted' : 'seal-stamp--pale'}`}>
                              {CATEGORY_LABELS[item.category]}
                            </span>
                          </div>

                          <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.65, color: 'var(--ink-mid)' }}>
                            {item.description}
                          </p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {!sold && aff.canAfford && aff.fromParty > 0 && (
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                              ⚠ 墨壺不足，將額外自旅人分墨 {aff.fromParty} 點
                            </div>
                          )}

                          <button
                            type="button"
                            className={`ink-btn ${!sold && aff.canAfford ? 'ink-btn--primary' : ''}`}
                            disabled={sold || !aff.canAfford}
                            onClick={() => onPurchaseItem(item.id)}
                          >
                            <span>
                              {sold
                                ? '已售罄'
                                : aff.canAfford
                                  ? `以 ${aff.effectivePrice} 墨換取`
                                  : `墨量不足（需 ${aff.effectivePrice} 墨）`}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB: SQUAD ROSTER + COMPANION SYNERGY BADGES */}
            {activeTab === 'roster' && (
              <section className="ink-frame camp-section">
                <h3 className="camp-section-title">
                  <span>行隊編制（最多三人出戰，其餘同伴留守營車同行）</span>
                  <span className="seal-stamp">
                    出戰 {state.activePartyIds.length} / 3
                  </span>
                </h3>

                {/* Companion Synergy Resonance Preview & Active Badges */}
                <div className="synergy-panel" aria-label="旅人羈絆共鳴">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: '0.88rem', fontWeight: 700, letterSpacing: '0.1em' }}>
                      旅人羈絆共鳴（同時編入出戰即自動啟用）
                    </span>
                    <span className={`seal-stamp ${activeSynergyCount > 0 ? 'seal-stamp--inverted' : 'seal-stamp--pale'}`}>
                      已啟用 {activeSynergyCount} / {allSynergies.length}
                    </span>
                  </div>

                  <div className="synergy-grid">
                    {allSynergies.map((syn) => {
                      const [a, b] = syn.definition.pair;
                      const bothRecruited =
                        Boolean(state.travelers[a]?.recruited) &&
                        Boolean(state.travelers[b]?.recruited);
                      const missingNames = syn.definition.pair
                        .filter((pid) => !state.travelers[pid]?.recruited)
                        .map((pid) => TRAVELERS[pid]?.name ?? pid);

                      return (
                        <div
                          key={syn.id}
                          className={`synergy-card ${
                            syn.active
                              ? 'synergy-card--active'
                              : bothRecruited
                                ? 'synergy-card--ready'
                                : ''
                          }`}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.84rem' }}>
                              <InkSymbol id={syn.definition.icon} size={14} />
                              <span>
                                {syn.definition.subtitle} · {syn.definition.name}
                              </span>
                            </span>
                            <span
                              className={`seal-stamp ${
                                syn.active
                                  ? 'seal-stamp--inverted'
                                  : bothRecruited
                                    ? ''
                                    : 'seal-stamp--pale'
                              }`}
                              style={{ fontSize: '0.66rem', padding: '1px 5px' }}
                            >
                              {syn.active
                                ? '共鳴生效'
                                : bothRecruited
                                  ? '可編隊啟用'
                                  : `需招募 ${missingNames.join('、')}`}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.75rem', lineHeight: 1.5 }}>
                            {syn.definition.shortEffect}
                          </div>
                          {syn.active && (
                            <div style={{ fontSize: '0.72rem', fontStyle: 'italic', color: 'var(--ink-pale)' }}>
                              {syn.definition.loreLine}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="camp-roster-grid">
                  {recruitedTravelers.map((def) => {
                    const t = state.travelers[def.id];
                    const inParty = state.activePartyIds.includes(def.id);
                    const stage = getFadingStage(t.ink, t.maxInk);

                    return (
                      <div
                        key={def.id}
                        className={`roster-card ${inParty ? 'roster-card--active' : ''}`}
                      >
                        <FadingPortrait
                          travelerId={def.id}
                          ink={t.ink}
                          maxInk={t.maxInk}
                          size="sm"
                          active={inParty}
                          reducedMotion={reducedMotion}
                          showStageSeal
                        />
                        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>{def.name}</strong>
                            <span style={{ fontSize: '0.72rem', color: 'var(--ink-pale)' }}>
                              {def.role}
                            </span>
                          </div>
                          <div style={{ fontFamily: 'var(--font-sans)', fontSize: '0.74rem', color: 'var(--ink-mid)' }}>
                            墨量 {t.ink}/{t.maxInk}（{FADING_STAGE_META[stage].name}）
                          </div>
                          <div style={{ fontSize: '0.73rem', color: 'var(--ink-pale)', lineHeight: 1.4 }}>
                            {def.passive.name}：{def.passive.description}
                          </div>
                          <button
                            type="button"
                            className={`ink-btn ink-btn--sm ${inParty ? 'ink-btn--primary' : ''}`}
                            onClick={() => onTogglePartyMember(def.id)}
                          >
                            <span>{inParty ? '出戰中（撤下）' : '編入出戰'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* TAB: INTERACTIVE STITCHED CLOAK PATCHES CANVAS & GALLERY */}
            {activeTab === 'patches' && (
              <section className="ink-frame camp-section">
                <h3 className="camp-section-title">
                  <span>斗篷補丁履歷（每一塊補丁，皆是一段被記住的經歷）</span>
                  <span className="seal-stamp">共 {allPatches.length} 塊</span>
                </h3>

                <div className="cloak-showcase-layout">
                  <div className="cloak-canvas-frame">
                    <CloakPatchCanvas
                      patches={patchList}
                      selectedPatchId={selectedPatchId}
                      onSelectPatch={(patch) => {
                        inkAudio.play('brush');
                        setSelectedPatchId(patch.id);
                      }}
                    />
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-pale)', textAlign: 'center', lineHeight: 1.55 }}>
                      {allPatches.length > 0
                        ? '點選或懸停斗篷上的手縫補丁，重溫該段歸還與同行記憶。'
                        : '鈴的舊斗篷尚且素淨，靜候第一段旅途記憶落針成紋。'}
                    </div>
                  </div>

                  {allPatches.length > 0 ? (
                    <div className="patch-grid">
                      {allPatches.map(({ patch, ownerName }) => {
                        const isSelected = patch.id === selectedPatchId;
                        return (
                          <button
                            key={patch.id}
                            type="button"
                            className={`patch-card patch-card--interactive ${
                              isSelected ? 'patch-card--selected' : ''
                            }`}
                            onClick={() => {
                              inkAudio.play('brush');
                              setSelectedPatchId(patch.id);
                            }}
                            onMouseEnter={() => setSelectedPatchId(patch.id)}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.88rem' }}>
                                <InkSymbol id={patch.motif} size={16} />
                                <span>{patch.name}</span>
                              </span>
                              <span style={{ fontSize: '0.68rem', color: 'var(--ink-pale)' }}>
                                {ownerName}
                              </span>
                            </div>
                            <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--ink-mid)', lineHeight: 1.55 }}>
                              {patch.description}
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--ink-pale)', marginTop: 2, gap: 6, flexWrap: 'wrap' }}>
                              <span>{patch.earnedFrom}</span>
                              {patch.bonusText && <strong>{patch.bonusText}</strong>}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="ink-frame--soft" style={{ padding: 24, textAlign: 'center', color: 'var(--ink-pale)', fontSize: '0.86rem', lineHeight: 1.8 }}>
                      斗篷尚且素淨。<br />
                      完成營地夜話、以墨度化空白獸，或在市集與旅途事件中作出抉擇，皆會於斗篷上縫下屬於你們的手繪記憶補丁。
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default CampView;
