import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CombatEnemyState,
  CombatViewProps,
  CombatVfxEvent,
  EnemyIntentType,
  FADING_STAGE_META,
  InkSymbolId,
  SkillDefinition,
  SkillPreviewResult,
  SkillTargetType,
  TravelerId,
} from '../types/game';
import { TRAVELERS } from '../data';
import {
  DEFAULT_FEED_INK_AMOUNT,
  getActiveSynergies,
  getFadingModifiers,
  getFadingStage,
  previewFeedInkOutcome,
  previewSkillOutcome,
} from '../engine';
import { EnemyInkArt, FadingPortrait, InkSymbol } from '../visuals';
import { inkAudio } from '../audio/inkAudio';

const LazyCombatStage3D = lazy(() =>
  import('../visuals/CombatStage3D').then((m) => ({ default: m.CombatStage3D }))
);

const TARGET_LABELS: Record<SkillTargetType, string> = {
  single_enemy: '單敵',
  all_enemies: '全敵',
  single_ally: '單友',
  all_allies: '全隊',
  self: '自身',
};

function getIntentSymbol(type: EnemyIntentType): InkSymbolId {
  switch (type) {
    case 'drain_ink':
      return 'ink_drop';
    case 'heavy_blot':
      return 'wolf_blade';
    case 'conceal':
    case 'summon_mist':
      return 'unwritten';
    case 'curse':
      return 'crescent';
    case 'devour_name':
      return 'skull';
    case 'ward':
      return 'shield';
    case 'ritual':
      return 'orb';
    default:
      return 'eye';
  }
}

function getLatestVfxForUnit(
  vfxList: CombatVfxEvent[],
  side: 'ally' | 'enemy',
  unitId: string
): CombatVfxEvent | null {
  for (let i = vfxList.length - 1; i >= 0; i -= 1) {
    const ev = vfxList[i];
    if (side === 'ally') {
      if (ev.targetSide === 'all_allies' || (ev.targetSide === 'ally' && ev.targetId === unitId)) {
        return ev;
      }
    } else if (
      ev.targetSide === 'all_enemies' ||
      (ev.targetSide === 'enemy' && ev.targetId === unitId)
    ) {
      return ev;
    }
  }
  return null;
}

export const CombatView: React.FC<CombatViewProps> = ({
  state,
  onCastSkill,
  onFeedInk,
  onSkipTurn,
  onFinishCombat,
  onFadedDefeat,
  onTriggerImpact,
}) => {
  const combat = state.combat;
  const reducedMotion = Boolean(state.settings?.reducedMotion);
  const [selectedEnemyId, setSelectedEnemyId] = useState<string | null>(null);
  const [pendingAllySkill, setPendingAllySkill] = useState<SkillDefinition | null>(null);
  const [hoveredSkill, setHoveredSkill] = useState<SkillDefinition | null>(null);
  const [hoveringFeed, setHoveringFeed] = useState<boolean>(false);
  const [show3DStage, setShow3DStage] = useState<boolean>(true);
  const logContainerRef = useRef<HTMLElement | null>(null);

  const livingEnemies = useMemo(
    () => (combat ? combat.enemies.filter((e) => !e.defeated && !e.pacified) : []),
    [combat]
  );

  // Keep a valid living enemy targeted automatically
  useEffect(() => {
    if (!combat) return;
    if (livingEnemies.length === 0) {
      setSelectedEnemyId(null);
      return;
    }
    if (!selectedEnemyId || !livingEnemies.some((e) => e.instanceId === selectedEnemyId)) {
      setSelectedEnemyId(livingEnemies[0].instanceId);
    }
  }, [combat, livingEnemies, selectedEnemyId]);

  // Clear pending ally target mode & hover previews when active turn changes
  useEffect(() => {
    setPendingAllySkill(null);
    setHoveredSkill(null);
    setHoveringFeed(false);
  }, [combat?.activeTravelerIndex, combat?.turn, combat?.phase]);

  // Auto-scroll ONLY the combat log container directly (never scroll outer combat-stage on mobile)
  useEffect(() => {
    const el = logContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [combat?.log.length]);

  const activeTravelerId: TravelerId | null = useMemo(() => {
    if (!combat || combat.phase !== 'player_turn') return null;
    const indexed = state.activePartyIds[combat.activeTravelerIndex];
    if (
      indexed &&
      state.travelers[indexed]?.ink > 0 &&
      !combat.actedTravelerIds.includes(indexed)
    ) {
      return indexed;
    }
    return (
      state.activePartyIds.find(
        (id) => state.travelers[id]?.ink > 0 && !combat.actedTravelerIds.includes(id)
      ) ?? null
    );
  }, [combat, state.activePartyIds, state.travelers]);

  const activeTraveler = activeTravelerId ? state.travelers[activeTravelerId] : null;
  const activeTravelerDef = activeTravelerId ? TRAVELERS[activeTravelerId] : null;

  const selectedEnemy: CombatEnemyState | null = useMemo(() => {
    if (!combat) return null;
    return (
      combat.enemies.find((e) => e.instanceId === selectedEnemyId && !e.defeated && !e.pacified) ??
      livingEnemies[0] ??
      null
    );
  }, [combat, selectedEnemyId, livingEnemies]);

  const activeSynergies = useMemo(
    () => (combat ? getActiveSynergies(state.activePartyIds, state.travelers, combat) : []),
    [state.activePartyIds, state.travelers, combat]
  );

  const feedPreview = useMemo(() => {
    if (!combat || !activeTraveler || !selectedEnemy) return null;
    return previewFeedInkOutcome(activeTraveler, selectedEnemy, combat, DEFAULT_FEED_INK_AMOUNT);
  }, [combat, activeTraveler, selectedEnemy]);

  const hoveredSkillPreview = useMemo(() => {
    if (!combat || !activeTraveler || !hoveredSkill) return null;
    return previewSkillOutcome(
      hoveredSkill,
      activeTraveler,
      combat,
      selectedEnemy ?? undefined,
      state.activePartyIds,
      state.travelers
    );
  }, [combat, activeTraveler, hoveredSkill, selectedEnemy, state.activePartyIds, state.travelers]);

  const hoveredInkCost = useMemo(() => {
    if (hoveringFeed && feedPreview?.canFeed) return feedPreview.inkCost;
    if (hoveredSkillPreview?.canCast) return hoveredSkillPreview.inkCost;
    return 0;
  }, [hoveringFeed, feedPreview, hoveredSkillPreview]);

  const handleActivateSkill = useCallback(
    (skill: SkillDefinition) => {
      if (!combat || !activeTraveler || !activeTravelerId || combat.phase !== 'player_turn') return;
      const preview = previewSkillOutcome(
        skill,
        activeTraveler,
        combat,
        selectedEnemy ?? undefined,
        state.activePartyIds,
        state.travelers
      );
      if (!preview.canCast) return;

      if (skill.targetType === 'single_ally') {
        inkAudio.play('brush');
        setPendingAllySkill((prev) => (prev?.id === skill.id ? null : skill));
        return;
      }

      // Subtle screen shake for non-boss heavy bursts (bell/lantern/boss handled in store)
      if (
        !combat.isBoss &&
        skill.type !== 'bell' &&
        skill.type !== 'lantern' &&
        (skill.effects.damage ?? 0) >= 14
      ) {
        onTriggerImpact?.('boss_shake');
      }

      if (skill.targetType === 'single_enemy') {
        if (!selectedEnemy) return;
        onCastSkill(activeTravelerId, skill, selectedEnemy.instanceId);
        return;
      }

      onCastSkill(activeTravelerId, skill, activeTravelerId);
    },
    [
      combat,
      activeTraveler,
      activeTravelerId,
      selectedEnemy,
      state.activePartyIds,
      state.travelers,
      onCastSkill,
      onTriggerImpact,
    ]
  );

  const handleChooseAllyTarget = useCallback(
    (allyId: TravelerId) => {
      if (!pendingAllySkill || !activeTravelerId) return;
      onCastSkill(activeTravelerId, pendingAllySkill, allyId);
      setPendingAllySkill(null);
    },
    [pendingAllySkill, activeTravelerId, onCastSkill]
  );

  const handleFeedInk = useCallback(() => {
    if (!activeTravelerId || !selectedEnemy || !feedPreview?.canFeed) return;
    setPendingAllySkill(null);
    if (feedPreview.willPacify) {
      onTriggerImpact?.('bell_wave');
    }
    onFeedInk(activeTravelerId, selectedEnemy.instanceId);
  }, [activeTravelerId, selectedEnemy, feedPreview, onFeedInk, onTriggerImpact]);

  // Keyboard shortcuts: 1-3 skills, 4 feed ink, 5 skip, Tab cycle target, Esc cancel ally target, Enter finish summary
  useEffect(() => {
    if (!combat || state.showCodex) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (combat.phase === 'victory' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onFinishCombat();
        return;
      }
      if (combat.phase === 'defeat' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onFadedDefeat();
        return;
      }

      if (combat.phase !== 'player_turn' || !activeTravelerDef || !activeTravelerId) return;

      if (e.key === 'Escape' && pendingAllySkill) {
        e.preventDefault();
        setPendingAllySkill(null);
        return;
      }

      if (e.key === 'Tab' && livingEnemies.length > 1) {
        e.preventDefault();
        const curIdx = livingEnemies.findIndex((en) => en.instanceId === selectedEnemy?.instanceId);
        const nextEnemy = livingEnemies[(curIdx + 1) % livingEnemies.length];
        if (nextEnemy) {
          inkAudio.play('brush');
          setSelectedEnemyId(nextEnemy.instanceId);
        }
        return;
      }

      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const sk = activeTravelerDef.skills[Number(e.key) - 1];
        if (sk) {
          e.preventDefault();
          handleActivateSkill(sk);
        }
      } else if (e.key === '4') {
        e.preventDefault();
        handleFeedInk();
      } else if (e.key === '5') {
        e.preventDefault();
        setPendingAllySkill(null);
        onSkipTurn(activeTravelerId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    combat,
    state.showCodex,
    activeTravelerDef,
    activeTravelerId,
    pendingAllySkill,
    livingEnemies,
    selectedEnemy,
    handleActivateSkill,
    handleFeedInk,
    onSkipTurn,
    onFinishCombat,
    onFadedDefeat,
  ]);

  if (!combat) return null;

  const isPlayerTurn = combat.phase === 'player_turn';
  const activeStage = activeTraveler ? getFadingStage(activeTraveler.ink, activeTraveler.maxInk) : null;
  const activeModifiers =
    activeStage && activeTravelerId ? getFadingModifiers(activeStage, activeTravelerId) : null;

  return (
    <section className="combat-view anim-fade-in" aria-label={`戰鬥：${combat.title}`}>
      {/* TOP COMBAT HEADER */}
      <header className="combat-header">
        <div className="combat-title-wrap">
          <span className="seal-stamp seal-stamp--inverted">
            {combat.isBoss ? '首領對決' : '墨境遭遇'}
          </span>
          <h2 className="combat-title">{combat.title}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--ink-pale)' }}>
            {combat.description}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {activeSynergies.length > 0 && (
            <div className="combat-synergy-strip" aria-label="生效中之旅人羈絆共鳴">
              {activeSynergies.map((syn) => {
                const isLit = Boolean(
                  syn.triggeredThisTurn || syn.readyLabel?.includes('已蓄勢')
                );
                return (
                  <span
                    key={syn.id}
                    className={`combat-synergy-pill ${
                      isLit ? 'combat-synergy-pill--triggered' : ''
                    }`}
                    title={`${syn.definition.name}（${syn.definition.subtitle}）：${syn.definition.description}${
                      syn.readyLabel ? `｜${syn.readyLabel}` : ''
                    }`}
                  >
                    <InkSymbol id={syn.definition.icon} size={12} />
                    <span>
                      {syn.definition.subtitle}・{syn.definition.name}
                    </span>
                  </span>
                );
              })}
            </div>
          )}

          <button
            type="button"
            className={`ink-btn ink-btn--sm ${show3DStage ? 'ink-btn--primary' : 'ink-btn--ghost'}`}
            onClick={() => {
              inkAudio.play('brush');
              setShow3DStage((v) => !v);
            }}
            aria-pressed={show3DStage}
          >
            <InkSymbol id="eye" size={13} />
            <span>{show3DStage ? '立體戰場：啟' : '立體戰場：閉'}</span>
          </button>

          <span className="seal-stamp">第 {combat.turn} 回合</span>
          <span className="seal-stamp seal-stamp--pale">
            {combat.phase === 'player_turn'
              ? '旅人回合'
              : combat.phase === 'enemy_turn'
                ? '敵影逼近……'
                : combat.phase === 'victory'
                  ? '塵埃落定'
                  : '墨盡歸白'}
          </span>
        </div>
      </header>

      {show3DStage && (
        <Suspense
          fallback={
            <div
              className="combat-3d-diorama-wrap"
              style={{ minHeight: 160, display: 'grid', placeItems: 'center' }}
            >
              <span style={{ fontSize: '0.8rem', color: 'var(--ink-pale)' }}>
                正在展開 3D 水墨演武場…
              </span>
            </div>
          }
        >
          <LazyCombatStage3D
            state={state}
            combat={combat}
            activeTravelerId={activeTravelerId}
            selectedEnemyId={selectedEnemy?.instanceId ?? null}
            onSelectEnemy={(id) => {
              inkAudio.play('brush');
              setSelectedEnemyId(id);
            }}
          />
        </Suspense>
      )}

      {/* CENTER 3v3 INK STAGE */}
      <div className="combat-stage">
        {/* LEFT SIDE: ACTIVE PARTY (3 TRAVELERS) */}
        <div className="combat-side" aria-label="我方旅人">
          <div className="combat-side-label">
            <span>墨途小隊</span>
            <span>墨量即血・耗墨漸淡</span>
          </div>

          {state.activePartyIds.map((id) => {
            const tState = state.travelers[id];
            const tDef = TRAVELERS[id];
            if (!tState || !tDef) return null;

            const stage = getFadingStage(tState.ink, tState.maxInk);
            const stageMeta = FADING_STAGE_META[stage];
            const isActive = isPlayerTurn && id === activeTravelerId;
            const hasActed = combat.actedTravelerIds.includes(id);
            const isFaded = tState.ink <= 0;
            const isAllyTargetable = Boolean(pendingAllySkill && !isFaded);
            const pct = tState.maxInk > 0 ? Math.max(0, Math.min(100, (tState.ink / tState.maxInk) * 100)) : 0;

            // Cost preview band & fading warning on active traveler's Ink Bar
            const costPreviewWidth =
              isActive && hoveredInkCost > 0 && tState.maxInk > 0
                ? Math.min(pct, (hoveredInkCost / tState.maxInk) * 100)
                : 0;
            const costPreviewLeft = Math.max(0, pct - costPreviewWidth);

            const allyPreviewProjection = isActive
              ? hoveringFeed && feedPreview?.canFeed
                ? {
                    inkCost: feedPreview.inkCost,
                    projectedInk: feedPreview.projectedInk,
                    projectedStage: feedPreview.projectedStage,
                    willDeepenFade: feedPreview.willDeepenFade,
                    willFadeToWhite: feedPreview.projectedStage === 'white',
                  }
                : hoveredSkillPreview?.canCast && hoveredSkillPreview.inkCost > 0
                  ? {
                      inkCost: hoveredSkillPreview.inkCost,
                      projectedInk: hoveredSkillPreview.projectedInk,
                      projectedStage: hoveredSkillPreview.projectedStage,
                      willDeepenFade: hoveredSkillPreview.willDeepenFade,
                      willFadeToWhite: hoveredSkillPreview.willFadeToWhite,
                    }
                  : null
              : null;

            const allyVfx = getLatestVfxForUnit(combat.recentVfx, 'ally', id);
            const bark = stage !== 'vivid' ? tDef.fadingBarks[stage] : null;

            return (
              <div
                key={id}
                role={isAllyTargetable ? 'button' : undefined}
                tabIndex={isAllyTargetable ? 0 : undefined}
                onClick={isAllyTargetable ? () => handleChooseAllyTarget(id) : undefined}
                onKeyDown={
                  isAllyTargetable
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleChooseAllyTarget(id);
                        }
                      }
                    : undefined
                }
                className={[
                  'combat-ally-card',
                  isActive ? 'combat-ally-card--active' : '',
                  hasActed && !isFaded ? 'combat-ally-card--acted' : '',
                  isFaded ? 'combat-ally-card--faded' : '',
                  isAllyTargetable ? 'combat-ally-card--targetable' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <FadingPortrait
                  travelerId={id}
                  ink={tState.ink}
                  maxInk={tState.maxInk}
                  size="sm"
                  active={isActive}
                  reducedMotion={reducedMotion}
                  vfx={allyVfx}
                  showStageSeal
                />

                <div className="combat-unit-info">
                  <div className="combat-unit-header">
                    <span className="combat-unit-name">
                      <InkSymbol id={tDef.symbol} size={15} />
                      <span>{tDef.name}</span>
                      <span style={{ fontSize: '0.73rem', fontWeight: 400, color: 'var(--ink-pale)' }}>
                        {tDef.role}
                      </span>
                    </span>
                    <span className="combat-ink-numbers">
                      墨量 {tState.ink} / {tState.maxInk}
                    </span>
                  </div>

                  <div className="ink-bar ink-bar--lg" title={`${stageMeta.name}：${stageMeta.summary}`}>
                    <div
                      className={`ink-bar-fill ${
                        stage !== 'vivid' ? `ink-bar-fill--${stage}` : ''
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                    {costPreviewWidth > 0 && (
                      <div
                        className="ink-bar-cost-preview"
                        style={{
                          left: `${costPreviewLeft}%`,
                          width: `${costPreviewWidth}%`,
                        }}
                      />
                    )}
                  </div>

                  {allyPreviewProjection && (
                    <div className="combat-ally-preview-line" aria-live="polite">
                      <span>
                        預計 -{allyPreviewProjection.inkCost} 墨 → 餘 {allyPreviewProjection.projectedInk}
                      </span>
                      {allyPreviewProjection.willFadeToWhite ? (
                        <span>⚠ 將歸白倒下</span>
                      ) : allyPreviewProjection.willDeepenFade ? (
                        <span>
                          ⚠ {stageMeta.char} → {FADING_STAGE_META[allyPreviewProjection.projectedStage].char}
                        </span>
                      ) : (
                        <span>維持「{FADING_STAGE_META[allyPreviewProjection.projectedStage].char}」</span>
                      )}
                    </div>
                  )}

                  <div className="combat-badges">
                    <span className={`combat-mini-badge ${stage === 'outline' || stage === 'white' ? 'combat-mini-badge--dark' : ''}`}>
                      {stageMeta.char}・{stageMeta.name}
                    </span>
                    {tState.shield > 0 && (
                      <span className="combat-mini-badge">
                        <InkSymbol id="shield" size={11} /> 護盾 {tState.shield}
                      </span>
                    )}
                    {tState.evadeTurns > 0 && (
                      <span className="combat-mini-badge">閃避 {tState.evadeTurns}</span>
                    )}
                    {tState.inspiredBonus > 0 && (
                      <span className="combat-mini-badge">振奮 +{tState.inspiredBonus}</span>
                    )}
                    {tState.cursedTurns > 0 && (
                      <span className="combat-mini-badge combat-mini-badge--dark">
                        受咒 {tState.cursedTurns}
                      </span>
                    )}
                    {hasActed && !isFaded && (
                      <span className="combat-mini-badge" style={{ opacity: 0.65 }}>
                        已行動
                      </span>
                    )}
                    {isAllyTargetable && (
                      <span className="combat-mini-badge combat-mini-badge--dark">
                        點選施放「{pendingAllySkill?.name}」
                      </span>
                    )}
                  </div>

                  {bark && <div className="combat-bark">「{bark}」</div>}
                </div>
              </div>
            );
          })}
        </div>

        {/* CENTER: FLOATING MINIMALIST INK LOG */}
        <aside
          ref={logContainerRef}
          className="combat-center-log"
          aria-label="墨戰紀事"
          aria-live="polite"
        >
          <div className="combat-log-title">墨戰紀事</div>
          {combat.log.slice(-8).map((entry) => (
            <div
              key={entry.id}
              className={`combat-log-entry combat-log-entry--${entry.tone}`}
            >
              {entry.text}
            </div>
          ))}
        </aside>

        {/* RIGHT SIDE: ENEMIES / BLANK BEASTS */}
        <div className="combat-side" aria-label="敵方空白獸與對手">
          <div className="combat-side-label">
            <span>點選鎖定目標（Tab 切換）</span>
            <span>敵影陣列</span>
          </div>

          {combat.enemies.map((enemy) => {
            const isGone = enemy.defeated || enemy.pacified;
            const isSelected = selectedEnemy?.instanceId === enemy.instanceId && !isGone;
            const inkPct = enemy.maxInk > 0 ? Math.max(0, Math.min(100, (enemy.ink / enemy.maxInk) * 100)) : 0;
            const fedRatio =
              enemy.fedThreshold > 0
                ? Math.max(0, Math.min(1, enemy.fedProgress / enemy.fedThreshold))
                : 0;
            const fedPct = fedRatio * 100;

            // Compute live tactical hover preview for this specific enemy
            let enemySkillPreview: SkillPreviewResult | null = null;
            if (
              isPlayerTurn &&
              !isGone &&
              hoveredSkill &&
              activeTraveler &&
              ((hoveredSkill.targetType === 'single_enemy' && isSelected) ||
                hoveredSkill.targetType === 'all_enemies')
            ) {
              const p = previewSkillOutcome(
                hoveredSkill,
                activeTraveler,
                combat,
                enemy,
                state.activePartyIds,
                state.travelers
              );
              if (p.canCast) {
                enemySkillPreview = p;
              }
            }

            const isFeedPreviewTarget = Boolean(
              isPlayerTurn && !isGone && isSelected && hoveringFeed && feedPreview?.canFeed
            );

            const isPreviewTarget = Boolean(enemySkillPreview || isFeedPreviewTarget);

            // Damage preview segment on enemy's Ink bar
            const projectedEnemyInk = enemySkillPreview?.projectedTargetInk;
            const damagePreviewWidth =
              projectedEnemyInk !== undefined && projectedEnemyInk < enemy.ink && enemy.maxInk > 0
                ? Math.min(inkPct, ((enemy.ink - projectedEnemyInk) / enemy.maxInk) * 100)
                : 0;
            const damagePreviewLeft = Math.max(0, inkPct - damagePreviewWidth);

            // Projected Feed segment on enemy's Feed bar
            const projectedFedValue = isFeedPreviewTarget && feedPreview
              ? Math.min(enemy.fedThreshold, enemy.fedProgress + feedPreview.feedGain)
              : enemySkillPreview?.projectedTargetFed ?? enemy.fedProgress;
            const projectedFedPct =
              enemy.fedThreshold > 0
                ? Math.min(100, (projectedFedValue / enemy.fedThreshold) * 100)
                : 0;
            const addedFedPreviewWidth = Math.max(0, projectedFedPct - fedPct);

            const hasDamagePrediction = Boolean(
              enemySkillPreview && (enemySkillPreview.estimatedDamageMax ?? 0) > 0
            );
            const hasPreviewDetails = Boolean(
              isFeedPreviewTarget ||
                hasDamagePrediction ||
                enemySkillPreview?.willStagger ||
                enemySkillPreview?.willRevealConcealed ||
                enemySkillPreview?.willPacify ||
                addedFedPreviewWidth > 0
            );

            const enemyVfx = getLatestVfxForUnit(combat.recentVfx, 'enemy', enemy.instanceId);
            const artSize = enemy.isBoss && combat.enemies.length === 1 ? 'md' : 'sm';

            return (
              <div
                key={enemy.instanceId}
                role={!isGone ? 'button' : undefined}
                tabIndex={!isGone ? 0 : undefined}
                onClick={() => {
                  if (!isGone) {
                    inkAudio.play('brush');
                    setSelectedEnemyId(enemy.instanceId);
                  }
                }}
                onKeyDown={(e) => {
                  if (!isGone && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    inkAudio.play('brush');
                    setSelectedEnemyId(enemy.instanceId);
                  }
                }}
                className={[
                  'combat-enemy-card',
                  isSelected ? 'combat-enemy-card--selected' : '',
                  isPreviewTarget ? 'combat-enemy-card--preview-target' : '',
                  isGone ? 'combat-enemy-card--gone' : '',
                  enemy.isBoss ? 'combat-enemy-card--boss' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <div className="combat-unit-info">
                  {/* Next-Turn Intent Telegraph */}
                  {!isGone && (
                    <div
                      className={`combat-intent-row ${
                        enemy.staggered ? 'combat-intent-row--staggered' : ''
                      }`}
                      title={enemy.currentIntent.description}
                    >
                      <InkSymbol id={getIntentSymbol(enemy.currentIntent.type)} size={13} />
                      <span>
                        下回意圖：{enemy.currentIntent.label}
                        {enemy.currentIntent.value > 0 ? ` ${enemy.currentIntent.value}` : ''}
                        {enemy.currentIntent.targetAll ? '（全體）' : ''}
                      </span>
                    </div>
                  )}

                  <div className="combat-unit-header">
                    <span className="combat-unit-name">
                      <span>{enemy.name}</span>
                      {isSelected && (
                        <span className="seal-stamp seal-stamp--inverted" style={{ fontSize: '0.66rem', padding: '1px 5px' }}>
                          鎖定
                        </span>
                      )}
                    </span>
                    <span className="combat-ink-numbers">
                      {enemy.pacified
                        ? '已度化'
                        : enemy.defeated
                          ? '已驅散'
                          : `${enemy.ink} / ${enemy.maxInk}`}
                    </span>
                  </div>

                  {/* Enemy Ink Bar with Hover Damage Preview */}
                  <div className="ink-bar">
                    <div className="ink-bar-fill" style={{ width: `${inkPct}%` }} />
                    {damagePreviewWidth > 0 && (
                      <div
                        className="ink-bar-damage-preview"
                        style={{
                          left: `${damagePreviewLeft}%`,
                          width: `${damagePreviewWidth}%`,
                        }}
                      />
                    )}
                  </div>

                  {/* Peaceful Feed-Ink Progress Gauge with Projected Fill Segment */}
                  {enemy.fedThreshold > 0 && !enemy.defeated && (
                    <div className="combat-feed-wrap">
                      <div className="combat-feed-label">
                        <span>{enemy.isBlankBeast ? '度化進度（餵墨安撫）' : '感化進度（分墨止戈）'}</span>
                        <span>
                          {enemy.fedProgress}
                          {addedFedPreviewWidth > 0 ? ` → ${projectedFedValue}` : ''} / {enemy.fedThreshold}
                        </span>
                      </div>
                      <div className="feed-bar">
                        <div className="feed-bar-fill" style={{ width: `${fedPct}%` }} />
                        {addedFedPreviewWidth > 0 && (
                          <div
                            className="feed-bar-preview"
                            style={{
                              left: `${fedPct}%`,
                              width: `${addedFedPreviewWidth}%`,
                            }}
                          />
                        )}
                      </div>
                    </div>
                  )}

                  {/* Live Tactical Hover Prediction Summary */}
                  {hasPreviewDetails && (
                    <div className="combat-preview-row" aria-live="polite">
                      {hasDamagePrediction && enemySkillPreview && (
                        <strong>
                          預計 -
                          {enemySkillPreview.estimatedDamageMin === enemySkillPreview.estimatedDamageMax
                            ? enemySkillPreview.estimatedDamageMin
                            : `${enemySkillPreview.estimatedDamageMin}~${enemySkillPreview.estimatedDamageMax}`}{' '}
                          墨
                          {enemySkillPreview.projectedTargetInk === 0 ? '（將驅散）' : ''}
                        </strong>
                      )}
                      {enemySkillPreview?.willStagger && (
                        <span className="combat-mini-badge combat-mini-badge--dark">驚退</span>
                      )}
                      {enemySkillPreview?.willRevealConcealed && (
                        <span className="combat-mini-badge combat-mini-badge--dark">破隱</span>
                      )}
                      {isFeedPreviewTarget && feedPreview && (
                        <>
                          <strong>度化 +{feedPreview.feedGain}</strong>
                          {feedPreview.willPacify && (
                            <span className="combat-mini-badge combat-mini-badge--dark">
                              即刻度化
                            </span>
                          )}
                        </>
                      )}
                      {!isFeedPreviewTarget && enemySkillPreview?.willPacify && (
                        <span className="combat-mini-badge combat-mini-badge--dark">
                          即刻度化
                        </span>
                      )}
                    </div>
                  )}

                  {/* Status Tags */}
                  <div className="combat-badges">
                    {enemy.isPreviousCycleEcho && (
                      <span className="combat-mini-badge combat-mini-badge--dark">
                        上輪旅人殘影
                      </span>
                    )}
                    {enemy.concealed && !isGone && (
                      <span className="combat-mini-badge combat-mini-badge--dark">
                        隱於白紙・需燈照顯
                      </span>
                    )}
                    {enemy.staggered && !isGone && (
                      <span className="combat-mini-badge combat-mini-badge--dark">
                        鈴聲震懾・停滯
                      </span>
                    )}
                    {enemy.shield > 0 && !isGone && (
                      <span className="combat-mini-badge">護盾 {enemy.shield}</span>
                    )}
                    {enemy.weakenedTurns > 0 && !isGone && (
                      <span className="combat-mini-badge">衰弱 {enemy.weakenedTurns}</span>
                    )}
                    {enemy.pacified && (
                      <span className="combat-mini-badge">含笑歸白・名字已喚回</span>
                    )}
                  </div>
                </div>

                <EnemyInkArt
                  artId={enemy.artId}
                  ink={enemy.ink}
                  maxInk={enemy.maxInk}
                  concealed={enemy.concealed}
                  staggered={enemy.staggered}
                  pacified={enemy.pacified}
                  fedRatio={fedRatio}
                  vfx={enemyVfx}
                  sourceTravelerId={enemy.sourceTravelerId}
                  size={artSize}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM TACTILE CALLIGRAPHIC SKILL DECK */}
      <footer className="combat-deck-panel" aria-label="墨藝招式列">
        <div className="combat-deck-top">
          {activeTraveler && activeTravelerDef && activeStage ? (
            <div className="combat-active-banner">
              <span className="seal-stamp seal-stamp--inverted">輪到行動</span>
              <InkSymbol id={activeTravelerDef.symbol} size={17} />
              <strong>{activeTravelerDef.name}</strong>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-mid)' }}>
                墨量 {activeTraveler.ink}/{activeTraveler.maxInk}（{FADING_STAGE_META[activeStage].name}）
              </span>
              {activeModifiers && (
                <span style={{ fontSize: '0.76rem', color: 'var(--ink-pale)' }}>
                  · {activeModifiers.description}
                </span>
              )}
            </div>
          ) : (
            <div className="combat-active-banner">
              <span className="seal-stamp">
                {combat.phase === 'enemy_turn' ? '空白獸正在逼近……' : '戰局結束'}
              </span>
            </div>
          )}

          {pendingAllySkill && (
            <div className="combat-ally-pick-banner">
              <span>請點選左側隊友施放「{pendingAllySkill.name}」</span>
              <button
                type="button"
                className="ink-btn ink-btn--sm"
                style={{ padding: '2px 8px' }}
                onClick={() => setPendingAllySkill(null)}
              >
                <span>取消 (Esc)</span>
              </button>
            </div>
          )}
        </div>

        {/* 3 Skills + Feed Ink + Skip Turn */}
        {activeTraveler && activeTravelerDef && activeTravelerId && (
          <div className="combat-skills-row">
            {activeTravelerDef.skills.slice(0, 3).map((skill, idx) => {
              const preview = previewSkillOutcome(
                skill,
                activeTraveler,
                combat,
                selectedEnemy ?? undefined,
                state.activePartyIds,
                state.travelers
              );
              const isSelectedAllySkill = pendingAllySkill?.id === skill.id;
              const needsEnemy = skill.targetType === 'single_enemy' && !selectedEnemy;
              const disabled = !isPlayerTurn || !preview.canCast || needsEnemy;
              const hasCostDiscount = preview.inkCost < skill.costInk;

              return (
                <button
                  key={skill.id}
                  type="button"
                  disabled={disabled}
                  className={[
                    'skill-card',
                    isSelectedAllySkill ? 'skill-card--selected' : '',
                    preview.willDeepenFade || preview.willFadeToWhite ? 'skill-card--danger' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onMouseEnter={() => {
                    if (!disabled) {
                      setHoveringFeed(false);
                      setHoveredSkill(skill);
                    }
                  }}
                  onMouseLeave={() => setHoveredSkill(null)}
                  onFocus={() => {
                    if (!disabled) {
                      setHoveringFeed(false);
                      setHoveredSkill(skill);
                    }
                  }}
                  onBlur={() => setHoveredSkill(null)}
                  onClick={() => handleActivateSkill(skill)}
                  title={preview.reason ?? skill.flavorQuote ?? skill.description}
                >
                  <div>
                    <div className="skill-card-head">
                      <span className="skill-card-title">
                        <span className="ink-kbd">{idx + 1}</span>
                        <InkSymbol id={skill.icon} size={15} />
                        <span>{skill.name}</span>
                      </span>
                      <span
                        className={`skill-cost-stamp ${
                          preview.inkCost <= 0 ? 'skill-cost-stamp--free' : ''
                        }`}
                      >
                        {preview.inkCost > 0
                          ? `耗墨 ${preview.inkCost}${hasCostDiscount ? '↓' : ''}`
                          : '無耗墨'}
                      </span>
                    </div>
                    <p className="skill-card-desc" style={{ marginTop: 5 }}>
                      {skill.description}
                    </p>
                  </div>

                  <div>
                    {preview.synergyBonusLabel && preview.canCast && (
                      <div className="skill-synergy-tag">
                        <span>共鳴・{preview.synergyBonusLabel}</span>
                      </div>
                    )}
                    {preview.warningText && preview.canCast && (
                      <div className="fading-warning-banner">{preview.warningText}</div>
                    )}
                    {!preview.canCast && preview.reason && (
                      <div style={{ fontSize: '0.72rem', color: 'var(--ink-pale)', marginTop: 4 }}>
                        {preview.reason}
                      </div>
                    )}
                    <div className="skill-card-foot">
                      <span style={{ fontSize: '0.7rem', color: 'var(--ink-pale)' }}>
                        目標：{TARGET_LABELS[skill.targetType]}
                        {(preview.estimatedDamageMax ?? 0) > 0 && preview.canCast
                          ? ` · 傷 ${preview.estimatedDamageMin}${
                              preview.estimatedDamageMax! > preview.estimatedDamageMin!
                                ? `~${preview.estimatedDamageMax}`
                                : ''
                            }`
                          : ''}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--ink-faint)' }}>
                        {preview.canCast ? `餘墨 ${preview.projectedInk}` : '無法施放'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Signature Mercy Option: 餵墨度化 (Feed Ink) */}
            <button
              type="button"
              disabled={!isPlayerTurn || !feedPreview?.canFeed}
              className={`skill-card skill-card--mercy ${
                feedPreview?.willDeepenFade ? 'skill-card--danger' : ''
              }`}
              onMouseEnter={() => {
                if (feedPreview?.canFeed) {
                  setHoveredSkill(null);
                  setHoveringFeed(true);
                }
              }}
              onMouseLeave={() => setHoveringFeed(false)}
              onFocus={() => {
                if (feedPreview?.canFeed) {
                  setHoveredSkill(null);
                  setHoveringFeed(true);
                }
              }}
              onBlur={() => setHoveringFeed(false)}
              onClick={handleFeedInk}
              title={feedPreview?.reason ?? '分予自身墨跡，安撫空白獸或感化可度化之敵'}
            >
              <div>
                <div className="skill-card-head">
                  <span className="skill-card-title">
                    <span className="ink-kbd">4</span>
                    <InkSymbol id="ink_drop" size={15} />
                    <span>餵墨度化</span>
                  </span>
                  <span className="skill-cost-stamp">
                    耗墨 {feedPreview?.canFeed ? feedPreview.inkCost : DEFAULT_FEED_INK_AMOUNT}
                  </span>
                </div>
                <p className="skill-card-desc" style={{ marginTop: 5 }}>
                  {selectedEnemy && selectedEnemy.fedThreshold > 0
                    ? `分墨予「${selectedEnemy.name}」，推進${
                        selectedEnemy.isBlankBeast ? '度化' : '感化'
                      } +${feedPreview?.feedGain ?? 0}。${
                        feedPreview?.willPacify
                          ? selectedEnemy.isBlankBeast
                            ? '【此舉即可度化喚名！】'
                            : '【此舉即可止戈感化！】'
                          : ''
                      }`
                    : '此目標無法以餵墨度化。'}
                </p>
              </div>

              <div>
                {feedPreview?.canFeed && feedPreview.warningText && (
                  <div className="fading-warning-banner">{feedPreview.warningText}</div>
                )}
                {!feedPreview?.canFeed && feedPreview?.reason && (
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-pale)', marginTop: 4 }}>
                    {feedPreview.reason}
                  </div>
                )}
                <div className="skill-card-foot">
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-pale)' }}>慈悲之道</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--ink-faint)' }}>
                    {feedPreview?.willPacify ? '可即刻度化' : '和平安撫'}
                  </span>
                </div>
              </div>
            </button>

            {/* Skip Turn / Rest */}
            <button
              type="button"
              className="ink-btn combat-skip-btn"
              disabled={!isPlayerTurn}
              onClick={() => {
                setPendingAllySkill(null);
                onSkipTurn(activeTravelerId);
              }}
              title="凝墨守神：本回合不施放招式，回復 +3 墨量並獲得 +3 護盾"
            >
              <span className="ink-kbd">5</span>
              <span style={{ fontSize: '0.86rem' }}>凝墨守神</span>
              <span style={{ fontSize: '0.68rem', opacity: 0.72 }}>+3墨 +3盾</span>
            </button>
          </div>
        )}
      </footer>

      {/* VICTORY SUMMARY OVERLAY */}
      {combat.phase === 'victory' && combat.rewards && (
        <div className="combat-overlay anim-fade-in" role="dialog" aria-modal="true" aria-label="戰果結算">
          <div className="ink-frame--double combat-summary-card anim-fade-in">
            <span
              className={`seal-stamp ${
                combat.rewards.returnedNames.length > 0
                  ? 'seal-stamp--gold'
                  : 'seal-stamp--inverted'
              }`}
            >
              {combat.rewards.pacifiedCount > 0 && combat.rewards.defeatedCount === 0
                ? '慈悲度化・全數安息'
                : '墨戰告捷'}
            </span>

            <h3 style={{ margin: 0, fontSize: '1.5rem', letterSpacing: '0.14em' }}>
              風止紙靜，前路復明
            </h3>

            <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.85, color: 'var(--ink-mid)' }}>
              {combat.rewards.summaryText}
            </p>

            <div className="combat-summary-rewards">
              <span className="seal-stamp">
                <InkSymbol id="ink_drop" size={14} /> 墨壺 +{combat.rewards.inkGained}
              </span>
              {combat.rewards.pacifiedCount > 0 && (
                <span className="seal-stamp">度化 {combat.rewards.pacifiedCount} 隻</span>
              )}
              {combat.rewards.defeatedCount > 0 && (
                <span className="seal-stamp seal-stamp--pale">
                  驅散 {combat.rewards.defeatedCount} 隻
                </span>
              )}
              {combat.rewards.returnedNames.map((name) => (
                <span key={name} className="seal-stamp seal-stamp--gold">
                  <InkSymbol id="well" size={14} gold /> 歸還之名：{name}
                </span>
              ))}
              {combat.rewards.patchesEarned.map((patch) => (
                <span key={patch.id} className="seal-stamp">
                  <InkSymbol id={patch.motif} size={14} /> 補丁：{patch.name}
                </span>
              ))}
            </div>

            <button
              type="button"
              className="ink-btn ink-btn--primary ink-btn--lg"
              onClick={onFinishCombat}
            >
              <span>收筆續行</span>
              <span className="ink-kbd">Enter</span>
            </button>
          </div>
        </div>
      )}

      {/* DEFEAT (FADED TO WHITE) OVERLAY */}
      {combat.phase === 'defeat' && (
        <div className="combat-overlay anim-fade-in" role="dialog" aria-modal="true" aria-label="全隊歸白">
          <div className="ink-frame--double combat-summary-card anim-fade-in">
            <span className="seal-stamp seal-stamp--pale">墨盡・歸白</span>
            <h3 style={{ margin: 0, fontSize: '1.5rem', letterSpacing: '0.16em' }}>
              輪廓散入無邊白紙……
            </h3>
            <p style={{ margin: 0, fontSize: '0.92rem', lineHeight: 1.85, color: 'var(--ink-mid)' }}>
              最後一滴墨也乾涸了。你們的名字隨風剝落，但這條路不會因此斷絕——下一輪旅人，或許會在白原裡再次遇見你們的輪廓。
            </p>
            <button
              type="button"
              className="ink-btn ink-btn--primary ink-btn--lg"
              onClick={onFadedDefeat}
            >
              <span>步入褪色終局</span>
              <span className="ink-kbd">Enter</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default CombatView;
