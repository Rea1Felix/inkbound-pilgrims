import React, { useEffect, useMemo } from 'react';
import { useGame } from './state/gameStore';
import { ENDINGS, PROLOGUE_BEATS, STORY_ACTS } from './data';
import { InkPaperCanvas } from './visuals';
import { inkAudio } from './audio/inkAudio';
import {
  CampView,
  CodexModal,
  CombatView,
  EndingCinema,
  EventModal,
  PrologueView,
  RouteMapView,
  TitleScreen,
} from './components';
import { AmbienceMood } from './types/game';

export const App: React.FC = () => {
  const {
    state,
    startNewRun,
    continueRun,
    returnToTitle,
    completePrologue,
    selectNode,
    useLantern,
    openCampQuickView,
    chooseEventOption,
    continueAfterEventOutcome,
    completeActTransition,
    castSkill,
    feedInk,
    skipTurn,
    finishCombat,
    triggerFadedDefeat,
    restAndMend,
    togglePartyMember,
    startCampDialogue,
    completeCampDialogue,
    closeCampDialogue,
    purchaseItem,
    leaveCamp,
    startNextCycle,
    openCodex,
    closeCodex,
    toggleMute,
    clearColorEvent,
    dismissToast,
  } = useGame();

  // Unlock Web Audio cleanly on first user interaction
  useEffect(() => {
    const unlockOnce = () => {
      inkAudio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  const currentNode = useMemo(
    () => state.mapNodes.find((n) => n.id === state.currentNodeId) ?? null,
    [state.mapNodes, state.currentNodeId]
  );

  // Sync procedural Web Audio ambience with current screen & location
  useEffect(() => {
    let mood: AmbienceMood = 'road';
    if (state.screen === 'title' || state.screen === 'prologue') {
      mood = 'title';
    } else if (state.screen === 'combat') {
      mood = 'combat';
    } else if (state.screen === 'camp' || state.screen === 'market') {
      mood = 'camp';
    } else if (state.screen === 'ending' || currentNode?.type === 'well') {
      mood = 'well';
    } else {
      mood = 'road';
    }
    inkAudio.setAmbience(mood);
  }, [state.screen, currentNode?.type]);

  // Compute average active party Ink ratio to subtly shift world fading on InkPaperCanvas
  const averageInkRatio = useMemo(() => {
    if (state.activePartyIds.length === 0) return 1;
    let sum = 0;
    for (const id of state.activePartyIds) {
      const t = state.travelers[id];
      sum += t.maxInk > 0 ? t.ink / t.maxInk : 0;
    }
    return sum / state.activePartyIds.length;
  }, [state.activePartyIds, state.travelers]);

  const currentEnding = state.currentEndingId ? ENDINGS[state.currentEndingId] : ENDINGS.delivery;
  const currentActDef = STORY_ACTS[state.act];

  return (
    <div className="ink-app-shell" data-screen={state.screen} data-act={state.act}>
      <InkPaperCanvas
        act={state.act}
        screen={state.screen}
        nodeType={currentNode?.type}
        colorEvent={state.activeColorEvent}
        colorEventBannerText={state.colorEventBannerText}
        averageInkRatio={averageInkRatio}
        onColorEventComplete={clearColorEvent}
      />

      <main className="ink-stage">
        {state.screen === 'title' && (
          <TitleScreen
            state={state}
            onStartNewRun={startNewRun}
            onContinueRun={continueRun}
            onOpenCodex={openCodex}
            onToggleMute={toggleMute}
          />
        )}

        {state.screen === 'prologue' && (
          <PrologueView
            beats={PROLOGUE_BEATS}
            cycleNumber={state.meta.cycleNumber}
            returnedNamesCount={state.meta.returnedNames.length}
            onComplete={completePrologue}
            onSkip={completePrologue}
          />
        )}

        {state.screen === 'map' && (
          <RouteMapView
            state={state}
            onSelectNode={selectNode}
            onUseLantern={useLantern}
            onOpenCampQuickView={openCampQuickView}
            onOpenCodex={openCodex}
            onToggleMute={toggleMute}
            onReturnTitle={returnToTitle}
          />
        )}

        {(state.screen === 'event' || state.screen === 'act_transition') && (
          <EventModal
            state={state}
            actTransition={state.screen === 'act_transition' ? currentActDef : null}
            onChooseOption={chooseEventOption}
            onContinueAfterOutcome={continueAfterEventOutcome}
            onCompleteActTransition={completeActTransition}
          />
        )}

        {state.screen === 'combat' && state.combat && (
          <CombatView
            state={state}
            onCastSkill={castSkill}
            onFeedInk={feedInk}
            onSkipTurn={skipTurn}
            onFinishCombat={finishCombat}
            onFadedDefeat={triggerFadedDefeat}
          />
        )}

        {(state.screen === 'camp' || state.screen === 'market') && (
          <CampView
            state={state}
            mode={state.screen}
            onRestAndMend={restAndMend}
            onTogglePartyMember={togglePartyMember}
            onStartDialogue={startCampDialogue}
            onCompleteDialogue={completeCampDialogue}
            onCloseDialogue={closeCampDialogue}
            onPurchaseItem={purchaseItem}
            onLeaveCamp={leaveCamp}
          />
        )}

        {state.screen === 'ending' && currentEnding && (
          <EndingCinema
            state={state}
            ending={currentEnding}
            onStartNextCycle={startNextCycle}
            onReturnToTitle={returnToTitle}
          />
        )}
      </main>

      {state.showCodex && (
        <CodexModal
          state={state}
          initialTab={state.codexInitialTab}
          onClose={closeCodex}
        />
      )}

      {state.toastMessage && (
        <div
          className="ink-toast"
          role="status"
          aria-live="polite"
          onClick={dismissToast}
        >
          <span>{state.toastMessage}</span>
        </div>
      )}
    </div>
  );
};

export default App;
