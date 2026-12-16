import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EventChoice,
  EventModalProps,
  EventNextAction,
  FACTION_META,
  MAP_NODE_META,
  TravelerId,
} from '../types/game';
import { TRAVELERS } from '../data';
import { EnemyInkArt, FadingPortrait, InkSymbol } from '../visuals';
import { inkAudio } from '../audio/inkAudio';

function isTravelerId(speaker?: string): speaker is TravelerId {
  return Boolean(speaker && speaker in TRAVELERS);
}

function getActionCtaLabel(action?: EventNextAction): string {
  switch (action) {
    case 'start_combat':
      return '提杖迎戰';
    case 'open_camp':
      return '點燈入營';
    case 'open_market':
      return '步入市集';
    case 'advance_act':
      return '邁入下一幕';
    case 'trigger_ending':
      return '見證終局';
    case 'chain_event':
      return '續寫後事';
    default:
      return '收卷續行';
  }
}

function getSpeakerLabel(speaker?: string): string {
  if (isTravelerId(speaker)) {
    const def = TRAVELERS[speaker];
    return `${def.name}・${def.title}`;
  }
  if (speaker === 'elder') return '村長殘影';
  if (speaker === 'stranger') return '白境行客';
  return '墨途見聞';
}

export const EventModal: React.FC<EventModalProps> = ({
  state,
  actTransition,
  onChooseOption,
  onContinueAfterOutcome,
  onCompleteActTransition,
}) => {
  const textSpeed = state.settings?.textSpeed ?? 'normal';
  const reducedMotion = Boolean(state.settings?.reducedMotion);
  const isInstantText = textSpeed === 'instant' || reducedMotion;

  // ---- Act Transition Mode ----
  const [actBeatIdx, setActBeatIdx] = useState(0);
  const [actChars, setActChars] = useState(0);

  useEffect(() => {
    setActBeatIdx(0);
    setActChars(0);
  }, [actTransition?.act]);

  const actBeats = actTransition?.introBeats ?? [];
  const currentActBeat = actBeats[Math.min(actBeatIdx, Math.max(0, actBeats.length - 1))];
  const actFullText = currentActBeat?.text ?? '';
  const actBeatDone = !currentActBeat || isInstantText || actChars >= actFullText.length;

  useEffect(() => {
    if (!actTransition || !currentActBeat) return;
    setActChars(isInstantText ? actFullText.length : 0);
    if (currentActBeat.soundCue) {
      inkAudio.play(currentActBeat.soundCue);
    }
  }, [actTransition, actBeatIdx, currentActBeat, isInstantText, actFullText.length]);

  useEffect(() => {
    if (!actTransition || !currentActBeat || isInstantText || actChars >= actFullText.length) return;
    const step = textSpeed === 'fast' ? 4 : 2;
    const delay = textSpeed === 'fast' ? 10 : 18;
    const t = window.setTimeout(() => {
      setActChars((c) => Math.min(actFullText.length, c + step));
    }, delay);
    return () => window.clearTimeout(t);
  }, [actTransition, currentActBeat, actChars, actFullText.length, isInstantText, textSpeed]);

  const handleAdvanceAct = useCallback(() => {
    if (!actTransition) return;
    inkAudio.unlock();
    if (!actBeatDone) {
      setActChars(actFullText.length);
      return;
    }
    if (actBeatIdx < actBeats.length - 1) {
      inkAudio.play('page_turn');
      setActBeatIdx((i) => i + 1);
    } else {
      onCompleteActTransition();
    }
  }, [actTransition, actBeatDone, actFullText.length, actBeatIdx, actBeats.length, onCompleteActTransition]);

  // ---- Narrative Event Mode ----
  const activeEvent = state.activeEvent;
  const event = activeEvent?.event;
  const [revealedParagraphs, setRevealedParagraphs] = useState(1);
  const outcomeRef = useRef<HTMLDivElement | null>(null);

  const totalParagraphs = event?.paragraphs.length ?? 0;

  useEffect(() => {
    setRevealedParagraphs(isInstantText ? Math.max(1, totalParagraphs) : 1);
  }, [event?.id, isInstantText, totalParagraphs]);

  useEffect(() => {
    if (!activeEvent?.resolvedChoiceId) return;
    const raf = window.requestAnimationFrame(() => {
      outcomeRef.current?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
      });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeEvent?.resolvedChoiceId, reducedMotion]);

  const allParagraphsRevealed = isInstantText || revealedParagraphs >= totalParagraphs;

  useEffect(() => {
    if (!event || activeEvent?.resolvedChoiceId || allParagraphsRevealed) return;
    const delay = textSpeed === 'fast' ? 140 : 340;
    const timer = window.setTimeout(() => {
      setRevealedParagraphs((n) => Math.min(totalParagraphs, n + 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [event, activeEvent?.resolvedChoiceId, allParagraphsRevealed, totalParagraphs, revealedParagraphs, textSpeed]);

  // Compute total spendable ink (reserve + active party body ink)
  const totalPartyBodyInk = useMemo(() => {
    return state.activePartyIds.reduce((sum, id) => sum + (state.travelers[id]?.ink ?? 0), 0);
  }, [state.activePartyIds, state.travelers]);

  const totalSpendableInk = state.inkReserve + totalPartyBodyInk;

  // Evaluate visible choices & lock reasons
  const evaluatedChoices = useMemo(() => {
    if (!event) return [];
    return event.choices
      .filter((choice) => {
        if (choice.forbidsFlag && state.storyFlags.includes(choice.forbidsFlag)) return false;
        if (choice.requiresFlag && !state.storyFlags.includes(choice.requiresFlag)) return false;
        return true;
      })
      .map((choice) => {
        let lockedReason: string | null = null;
        if (choice.requiresTraveler) {
          const tState = state.travelers[choice.requiresTraveler];
          const hasTraveler =
            state.activePartyIds.includes(choice.requiresTraveler) || Boolean(tState?.recruited);
          if (!hasTraveler) {
            lockedReason = `需同行旅人：${TRAVELERS[choice.requiresTraveler]?.name ?? choice.requiresTraveler}`;
          }
        }
        if (!lockedReason && choice.requiresMinStanding) {
          const { faction, min } = choice.requiresMinStanding;
          const standing = state.factions[faction] ?? 0;
          if (standing < min) {
            lockedReason = `需 ${FACTION_META[faction].name} 好感 ≥ ${min}（目前 ${standing}）`;
          }
        }
        if (!lockedReason && choice.inkCost && choice.inkCost > totalSpendableInk) {
          lockedReason = `總墨量不足（需 ${choice.inkCost}）`;
        }
        const usesBodyInk = Boolean(choice.inkCost && choice.inkCost > state.inkReserve);
        return { choice, lockedReason, usesBodyInk };
      });
  }, [event, state.storyFlags, state.travelers, state.activePartyIds, state.factions, state.inkReserve, totalSpendableInk]);

  const handleSelectChoice = useCallback(
    (choice: EventChoice, lockedReason: string | null) => {
      if (lockedReason) return;
      inkAudio.unlock();
      onChooseOption(choice.id);
    },
    [onChooseOption]
  );

  // Keyboard shortcuts (1-4 for choices, Enter/Space to reveal or continue)
  useEffect(() => {
    if (state.showCodex) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (actTransition) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleAdvanceAct();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onCompleteActTransition();
        }
        return;
      }

      if (!activeEvent) return;

      if (activeEvent.resolvedChoiceId) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onContinueAfterOutcome();
        }
        return;
      }

      if (!allParagraphsRevealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealedParagraphs(totalParagraphs);
        return;
      }

      const num = Number(e.key);
      if (num >= 1 && num <= evaluatedChoices.length) {
        const entry = evaluatedChoices[num - 1];
        if (entry && !entry.lockedReason) {
          e.preventDefault();
          handleSelectChoice(entry.choice, entry.lockedReason);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state.showCodex,
    actTransition,
    handleAdvanceAct,
    onCompleteActTransition,
    activeEvent,
    allParagraphsRevealed,
    totalParagraphs,
    evaluatedChoices,
    handleSelectChoice,
    onContinueAfterOutcome,
  ]);

  // ---- Render Act Transition ----
  if (actTransition) {
    const beatPortraitId =
      currentActBeat?.portraitTravelerId ??
      (isTravelerId(currentActBeat?.speaker) ? currentActBeat.speaker : undefined);

    return (
      <div className="event-modal-backdrop anim-fade-in" onClick={handleAdvanceAct}>
        <section
          className="ink-frame--double act-transition-card anim-fade-in"
          aria-label={`第${actTransition.numeral}幕 ${actTransition.title}`}
        >
          <span className="act-numeral-seal">
            第 {actTransition.numeral} 幕 · {actTransition.locationLabel}
          </span>
          <h2 className="act-transition-title">{actTransition.title}</h2>
          <p className="act-epigraph">「{actTransition.epigraph}」</p>

          <hr className="ink-divider" />

          {beatPortraitId && (
            <FadingPortrait
              travelerId={beatPortraitId}
              ink={state.travelers[beatPortraitId]?.ink ?? TRAVELERS[beatPortraitId].maxInk}
              maxInk={state.travelers[beatPortraitId]?.maxInk ?? TRAVELERS[beatPortraitId].maxInk}
              size="md"
              reducedMotion={reducedMotion}
              showStageSeal={false}
            />
          )}

          {currentActBeat && (
            <p
              style={{
                margin: 0,
                fontSize: '1.05rem',
                lineHeight: 1.95,
                color: 'var(--ink-deep)',
                maxWidth: 580,
                minHeight: 74,
              }}
            >
              {actFullText.slice(0, actChars)}
            </p>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              marginTop: 8,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={onCompleteActTransition}
            >
              <span>略過題記</span>
              <span className="ink-kbd">Esc</span>
            </button>

            <button
              type="button"
              className="ink-btn ink-btn--primary"
              onClick={handleAdvanceAct}
            >
              <span>
                {!actBeatDone
                  ? '顯字'
                  : actBeatIdx < actBeats.length - 1
                    ? '續讀'
                    : '展開墨途長卷'}
              </span>
              <span className="ink-kbd">Enter</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!activeEvent || !event) return null;

  const isResolved = Boolean(activeEvent.resolvedChoiceId);
  const currentNode = state.mapNodes.find((n) => n.id === state.currentNodeId);
  const nodeMeta = currentNode ? MAP_NODE_META[currentNode.type] : null;

  const displaySpeaker = isResolved
    ? activeEvent.outcomeSpeaker ?? event.speaker
    : event.speaker;

  const portraitTravelerId: TravelerId | undefined =
    (isResolved && isTravelerId(activeEvent.outcomeSpeaker)
      ? activeEvent.outcomeSpeaker
      : undefined) ??
    event.portraitTravelerId ??
    (isTravelerId(event.speaker) ? event.speaker : undefined);

  const portraitState = portraitTravelerId ? state.travelers[portraitTravelerId] : null;
  const portraitDef = portraitTravelerId ? TRAVELERS[portraitTravelerId] : null;

  const isGoldOutcome =
    state.activeColorEvent === 'gold_return' ||
    Boolean(activeEvent.appliedRewardSummary?.some((s) => s.includes('歸還名字')));
  const isGreenOutcome = state.activeColorEvent === 'green_sprout';

  return (
    <div className="event-modal-backdrop anim-fade-in">
      <article className="ink-frame--double event-book anim-fade-in" aria-label={event.title}>
        {/* Left Folio: Illustration, Speaker, Resource Reminder */}
        <aside className="event-folio-left">
          {event.isStoryBeat && (
            <span className="seal-stamp seal-stamp--inverted">主線篇章</span>
          )}

          {portraitTravelerId && portraitDef ? (
            <FadingPortrait
              travelerId={portraitTravelerId}
              ink={portraitState?.recruited ? portraitState.ink : portraitDef.maxInk}
              maxInk={portraitState?.recruited ? portraitState.maxInk : portraitDef.maxInk}
              size="lg"
              active
              reducedMotion={reducedMotion}
              showStageSeal={Boolean(portraitState?.recruited)}
            />
          ) : event.enemyArtId ? (
            <EnemyInkArt
              artId={event.enemyArtId}
              ink={30}
              maxInk={30}
              size="lg"
            />
          ) : (
            <div
              className="ink-frame--soft"
              style={{
                width: 148,
                height: 168,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
              }}
            >
              <InkSymbol
                id={isGreenOutcome ? 'seed' : nodeMeta?.symbol ?? 'scroll'}
                size={54}
                gold={isGoldOutcome}
                green={isGreenOutcome}
              />
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-pale)', letterSpacing: '0.16em' }}>
                {nodeMeta?.label ?? '白境記行'}
              </span>
            </div>
          )}

          <div>
            <div className="seal-stamp">{getSpeakerLabel(displaySpeaker)}</div>
            {currentNode && (
              <div style={{ marginTop: 6, fontSize: '0.76rem', color: 'var(--ink-pale)' }}>
                {currentNode.name}・第 {state.day} 日
              </div>
            )}
          </div>

          <hr className="ink-divider" />

          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              fontSize: '0.78rem',
              color: 'var(--ink-mid)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>公用墨壺</span>
              <strong>
                {state.inkReserve} / {state.maxInkReserve}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>無名之信墨跡</span>
              <strong>{state.letterInk}%</strong>
            </div>
          </div>
        </aside>

        {/* Right Folio: Reading Prose & Choices / Outcome */}
        <div className="event-folio-right">
          <header className="event-header">
            <h2 className="event-title">{event.title}</h2>
            {event.subtitle && <div className="event-subtitle">{event.subtitle}</div>}
          </header>

          <hr className="ink-divider" style={{ margin: '4px 0' }} />

          {/* Narrative Paragraphs */}
          <div
            className="event-prose"
            onClick={() => {
              if (!allParagraphsRevealed) {
                setRevealedParagraphs(totalParagraphs);
              }
            }}
            title={!allParagraphsRevealed ? '點擊立即展開全文' : undefined}
          >
            {event.paragraphs
              .slice(0, isResolved ? totalParagraphs : revealedParagraphs)
              .map((para, idx) => (
                <p key={idx} className="anim-fade-in">
                  {para}
                </p>
              ))}
            {!isResolved && !allParagraphsRevealed && (
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-faint)' }}>
                （點擊卷面可即刻顯字……）
              </span>
            )}
          </div>

          {/* Choices OR Outcome */}
          {!isResolved ? (
            <div className="event-choices" role="group" aria-label="抉擇選項">
              {evaluatedChoices.map(({ choice, lockedReason, usesBodyInk }, idx) => {
                const disabled = Boolean(lockedReason);
                return (
                  <button
                    key={choice.id}
                    type="button"
                    className="event-choice-btn"
                    disabled={disabled}
                    onClick={() => handleSelectChoice(choice, lockedReason)}
                  >
                    <div className="event-choice-top">
                      <span className="event-choice-label">
                        <span className="ink-kbd">{idx + 1}</span>
                        <span>{choice.label}</span>
                      </span>

                      <span className="event-choice-tags">
                        {choice.traitTag && (
                          <span className="seal-stamp" style={{ fontSize: '0.72rem' }}>
                            {choice.traitTag}
                          </span>
                        )}
                        {choice.inkCost && choice.inkCost > 0 && (
                          <span className="skill-cost-stamp">
                            耗墨 {choice.inkCost}
                          </span>
                        )}
                      </span>
                    </div>

                    {(choice.sublabel || lockedReason || usesBodyInk) && (
                      <div className="event-choice-sub">
                        {lockedReason ? (
                          <span>無法選擇：{lockedReason}</span>
                        ) : (
                          <>
                            {choice.sublabel}
                            {usesBodyInk && (
                              <span style={{ marginLeft: 8, fontWeight: 700, color: 'var(--ink-deep)' }}>
                                ⚠ 墨壺不足，將動用旅人自身墨量
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div
              ref={outcomeRef}
              className={`event-outcome-box anim-fade-in ${
                isGoldOutcome
                  ? 'event-outcome-box--gold'
                  : isGreenOutcome
                    ? 'event-outcome-box--green'
                    : ''
              }`}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  className={`seal-stamp ${
                    isGoldOutcome
                      ? 'seal-stamp--gold'
                      : isGreenOutcome
                        ? 'seal-stamp--green'
                        : ''
                  }`}
                >
                  {isGoldOutcome ? '金色一瞬' : isGreenOutcome ? '白紙生綠' : '落筆成章'}
                </span>
                {activeEvent.outcomeSpeaker && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-pale)' }}>
                    {getSpeakerLabel(activeEvent.outcomeSpeaker)}
                  </span>
                )}
              </div>

              <p style={{ margin: 0, lineHeight: 1.9, fontSize: '0.96rem', color: 'var(--ink-deep)' }}>
                {activeEvent.outcomeText}
              </p>

              {activeEvent.appliedRewardSummary && activeEvent.appliedRewardSummary.length > 0 && (
                <div className="event-reward-chips">
                  {activeEvent.appliedRewardSummary.map((line, i) => {
                    const isGoldLine = line.includes('歸還名字');
                    return (
                      <span
                        key={i}
                        className={`seal-stamp ${isGoldLine ? 'seal-stamp--gold' : ''}`}
                      >
                        {isGoldLine && <InkSymbol id="well" size={13} gold />}
                        <span>{line}</span>
                      </span>
                    );
                  })}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
                <button
                  type="button"
                  className="ink-btn ink-btn--primary"
                  onClick={onContinueAfterOutcome}
                >
                  <span>{getActionCtaLabel(activeEvent.pendingAction)}</span>
                  <span className="ink-kbd">Enter</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
};

export default EventModal;
