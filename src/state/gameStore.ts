import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ActiveColorEvent,
  CloakPatch,
  CodexTab,
  EndingId,
  FactionId,
  GameState,
  MapNode,
  MetaProgress,
  NarrativeEvent,
  RunStats,
  SkillDefinition,
  StoryAct,
  TravelerId,
  TravelerState,
} from '../types/game';
import {
  CAMP_DIALOGUES,
  ENCOUNTERS,
  ENEMIES,
  ENDINGS,
  EVENT_LIST,
  STORY_ACTS,
  TRAVELER_LIST,
  TRAVELERS,
  createEchoEnemyDefinition,
  getEventById,
} from '../data';
import {
  activateLanternReveal,
  calculateTravelInkCost,
  createCombatState,
  createInitialMetaProgress,
  executeEnemyTurn,
  executeFeedInk,
  executePlayerSkill,
  finalizeCycleMeta,
  generateActMap,
  generateMarketInventory,
  getReachableNodeIds,
  performCampRest,
  purchaseMarketItem,
  selectEventForNode,
  skipTravelerTurn,
} from '../engine';
import { inkAudio } from '../audio/inkAudio';

const META_STORAGE_KEY = 'inkbound_pilgrims_meta_v1';
const RUN_STORAGE_KEY = 'inkbound_pilgrims_run_v1';

// ============================================================================
// Persistence Helpers
// ============================================================================

function loadSavedMeta(): MetaProgress {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return createInitialMetaProgress();
    const parsed = JSON.parse(raw) as Partial<MetaProgress>;
    const base = createInitialMetaProgress();
    return {
      ...base,
      ...parsed,
      returnedNames: Array.isArray(parsed.returnedNames) ? parsed.returnedNames : base.returnedNames,
      unlockedTravelers: Array.isArray(parsed.unlockedTravelers)
        ? parsed.unlockedTravelers
        : base.unlockedTravelers,
      unlockedEndings: Array.isArray(parsed.unlockedEndings)
        ? parsed.unlockedEndings
        : base.unlockedEndings,
      previousFadedEchoes: Array.isArray(parsed.previousFadedEchoes)
        ? parsed.previousFadedEchoes
        : base.previousFadedEchoes,
      codexEntries: Array.isArray(parsed.codexEntries) ? parsed.codexEntries : base.codexEntries,
    };
  } catch {
    return createInitialMetaProgress();
  }
}

function saveMeta(meta: MetaProgress): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota / private browsing errors
  }
}

function loadSavedRun(meta: MetaProgress): GameState | null {
  try {
    const raw = localStorage.getItem(RUN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed || !parsed.hasActiveRun || !parsed.travelers || !parsed.mapNodes) {
      return null;
    }
    return {
      ...(parsed as GameState),
      meta,
      screen: 'title', // Always open cleanly on title so player chooses Continue or New Run
      activeColorEvent: 'none',
      colorEventBannerText: null,
      showCodex: false,
      toastMessage: null,
    };
  } catch {
    return null;
  }
}

function saveActiveRun(state: GameState): void {
  try {
    if (!state.hasActiveRun || state.screen === 'ending') {
      localStorage.removeItem(RUN_STORAGE_KEY);
      return;
    }
    const snapshot: GameState = {
      ...state,
      activeColorEvent: 'none',
      colorEventBannerText: null,
      showCodex: false,
      toastMessage: null,
    };
    localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

// ============================================================================
// Initial State Builders
// ============================================================================

function createInitialRunStats(): RunStats {
  return {
    nodesVisited: 1,
    combatsWon: 0,
    beastsPacified: 0,
    beastsDefeated: 0,
    inkSpentTotal: 0,
    namesReturnedThisRun: [],
    patchesEarnedThisRun: [],
    hiddenNodesLit: 0,
  };
}

function createInitialTravelers(meta: MetaProgress): {
  travelers: Record<TravelerId, TravelerState>;
  activePartyIds: TravelerId[];
} {
  const travelers = {} as Record<TravelerId, TravelerState>;
  const recruitedOrder: TravelerId[] = [];

  for (const def of TRAVELER_LIST) {
    const isStarter = def.id === 'ling' || def.startsRecruited;
    const isMetaUnlocked = meta.cycleNumber > 1 && meta.unlockedTravelers.includes(def.id);
    const recruited = isStarter || isMetaUnlocked;
    if (recruited) {
      recruitedOrder.push(def.id);
    }
    travelers[def.id] = {
      id: def.id,
      ink: def.startingInk,
      maxInk: def.maxInk,
      shield: 0,
      evadeTurns: 0,
      inspiredBonus: 0,
      cursedTurns: 0,
      recruited,
      inParty: false,
      cloakPatches: [],
      personalQuestStage: 0,
      fadedCount: 0,
    };
  }

  // Ensure Ling is always first in active squad (up to 3 travelers)
  const prioritized = [
    'ling' as TravelerId,
    ...recruitedOrder.filter((id) => id !== 'ling'),
  ].slice(0, 3);

  for (const id of prioritized) {
    travelers[id].inParty = true;
  }

  return { travelers, activePartyIds: prioritized };
}

function buildActMapState(act: StoryAct, storyFlags: string[]): {
  mapNodes: MapNode[];
  startNodeId: string | null;
} {
  const rawNodes = generateActMap(act, Date.now() % 100000, storyFlags);
  const startNode = rawNodes.find((n) => n.col === 0) ?? rawNodes[0] ?? null;
  const mapNodes = rawNodes.map((n) =>
    startNode && n.id === startNode.id
      ? { ...n, revealed: true, visited: true }
      : n
  );
  return {
    mapNodes,
    startNodeId: startNode ? startNode.id : null,
  };
}

function createFreshRunState(meta: MetaProgress, audioMuted: boolean): GameState {
  const { travelers, activePartyIds } = createInitialTravelers(meta);
  const { mapNodes, startNodeId } = buildActMapState(1, []);
  const market = generateMarketInventory(1, [], activePartyIds);

  return {
    screen: 'prologue',
    hasActiveRun: true,
    act: 1,
    day: 1,
    letterInk: 100,
    inkReserve: 24,
    maxInkReserve: 45,
    travelers,
    activePartyIds,
    factions: {
      couriers: 2,
      cult: 0,
      merchants: 1,
      monks: 0,
    },
    mapNodes,
    currentNodeId: startNodeId,
    activeEvent: null,
    combat: null,
    marketItems: market.items,
    marketPriceMultiplier: market.priceMultiplier,
    storyFlags: [],
    seenEventIds: [],
    seenDialogueIds: [],
    activeCampDialogueId: null,
    journalNotes: ['自起點驛站接過一封沒有收件人的信。墨跡每日漸淡，須趕在歸白前送抵源頭之井。'],
    activeColorEvent: 'none',
    colorEventBannerText: null,
    currentEndingId: null,
    runStats: createInitialRunStats(),
    meta,
    audioMuted,
    showCodex: false,
    codexInitialTab: 'travelers',
    toastMessage: null,
  };
}

function createInitialBootState(): GameState {
  const meta = loadSavedMeta();
  const saved = loadSavedRun(meta);
  if (saved) {
    return saved;
  }
  const fresh = createFreshRunState(meta, false);
  return {
    ...fresh,
    screen: 'title',
    hasActiveRun: false,
  };
}

// ============================================================================
// Pure State Helpers
// ============================================================================

function dedupeStrings(arr: string[]): string[] {
  return Array.from(new Set(arr));
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function spendInkFromReserveOrParty(
  inkReserve: number,
  travelers: Record<TravelerId, TravelerState>,
  activePartyIds: TravelerId[],
  cost: number
): {
  inkReserve: number;
  travelers: Record<TravelerId, TravelerState>;
  actualSpent: number;
} {
  if (cost <= 0) {
    return { inkReserve, travelers, actualSpent: 0 };
  }
  let remaining = cost;
  let nextReserve = inkReserve;
  const fromReserve = Math.min(nextReserve, remaining);
  nextReserve -= fromReserve;
  remaining -= fromReserve;

  const nextTravelers: Record<TravelerId, TravelerState> = { ...travelers };
  if (remaining > 0) {
    const livingIds = activePartyIds.filter((id) => nextTravelers[id].ink > 0);
    if (livingIds.length > 0) {
      let idx = 0;
      while (remaining > 0) {
        const candidateId = livingIds[idx % livingIds.length];
        if (nextTravelers[candidateId].ink > 0) {
          nextTravelers[candidateId] = {
            ...nextTravelers[candidateId],
            ink: Math.max(0, nextTravelers[candidateId].ink - 1),
          };
          remaining -= 1;
        }
        idx += 1;
        if (idx > cost * 4 + 20) break;
        if (livingIds.every((id) => nextTravelers[id].ink <= 0)) break;
      }
    }
  }

  return {
    inkReserve: nextReserve,
    travelers: nextTravelers,
    actualSpent: cost - remaining,
  };
}

function areAllActiveFaded(
  travelers: Record<TravelerId, TravelerState>,
  activePartyIds: TravelerId[]
): boolean {
  if (activePartyIds.length === 0) return true;
  return activePartyIds.every((id) => travelers[id].ink <= 0);
}

function resetCombatBuffs(
  travelers: Record<TravelerId, TravelerState>
): Record<TravelerId, TravelerState> {
  const next = { ...travelers };
  for (const id of Object.keys(next) as TravelerId[]) {
    next[id] = {
      ...next[id],
      shield: 0,
      evadeTurns: 0,
      inspiredBonus: 0,
      cursedTurns: 0,
    };
  }
  return next;
}

function pickEventForNode(node: MapNode, state: GameState): NarrativeEvent | null {
  if (node.isActClimax) {
    const climaxId = node.eventId ?? STORY_ACTS[state.act]?.climaxEventId;
    if (climaxId) {
      const climaxEvent = getEventById(climaxId);
      if (climaxEvent) return climaxEvent;
    }
  }

  return selectEventForNode(
    node,
    EVENT_LIST,
    state.seenEventIds,
    state.storyFlags,
    state.travelers
  );
}

function pickFallbackEncounterId(act: StoryAct, nodeType: MapNode['type']): string | null {
  const preferred: Record<StoryAct, string[]> = {
    1: ['act1_wasteland_walkers', 'act1_leech_ambush', 'act1_whisper_ruins', 'act1_unwritten_hollow'],
    2: ['act2_cult_patrol', 'act2_wasteland_pack', 'act2_haiyuan_zealots', 'act2_unwritten_echoes'],
    3: ['act3_white_margin', 'act3_hollow_choir', 'act3_unwritten_memory'],
  };
  const candidates = preferred[act] ?? [];
  if (nodeType === 'unwritten') {
    const unw = candidates.find((id) => id.includes('unwritten') && ENCOUNTERS[id]);
    if (unw) return unw;
  }
  if (nodeType === 'cult_territory') {
    const cult = candidates.find((id) => (id.includes('cult') || id.includes('haiyuan')) && ENCOUNTERS[id]);
    if (cult) return cult;
  }
  return candidates.find((id) => Boolean(ENCOUNTERS[id])) ?? Object.keys(ENCOUNTERS)[0] ?? null;
}

// ============================================================================
// Context Contract
// ============================================================================

export interface GameContextValue {
  state: GameState;
  startNewRun: () => void;
  continueRun: () => void;
  returnToTitle: () => void;
  completePrologue: () => void;
  selectNode: (nodeId: string) => void;
  useLantern: () => void;
  openCampQuickView: () => void;
  chooseEventOption: (choiceId: string) => void;
  continueAfterEventOutcome: () => void;
  completeActTransition: () => void;
  castSkill: (casterId: TravelerId, skill: SkillDefinition, targetId?: string) => void;
  feedInk: (casterId: TravelerId, enemyInstanceId: string) => void;
  skipTurn: (casterId: TravelerId) => void;
  finishCombat: () => void;
  triggerFadedDefeat: () => void;
  restAndMend: () => void;
  togglePartyMember: (travelerId: TravelerId) => void;
  startCampDialogue: (dialogueId: string) => void;
  completeCampDialogue: (dialogueId: string) => void;
  closeCampDialogue: () => void;
  purchaseItem: (itemId: string) => void;
  leaveCamp: () => void;
  triggerEnding: (endingId: EndingId) => void;
  startNextCycle: () => void;
  openCodex: (tab?: CodexTab) => void;
  closeCodex: () => void;
  toggleMute: () => void;
  clearColorEvent: () => void;
  dismissToast: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<GameState>(() => createInitialBootState());

  // Persist active run & meta whenever relevant state changes
  useEffect(() => {
    saveMeta(state.meta);
  }, [state.meta]);

  useEffect(() => {
    saveActiveRun(state);
  }, [
    state.hasActiveRun,
    state.screen,
    state.act,
    state.day,
    state.letterInk,
    state.inkReserve,
    state.travelers,
    state.activePartyIds,
    state.factions,
    state.mapNodes,
    state.currentNodeId,
    state.combat,
    state.activeEvent,
    state.marketItems,
    state.storyFlags,
    state.seenEventIds,
    state.seenDialogueIds,
    state.runStats,
  ]);

  // Auto-dismiss toast notifications cleanly (React 19 concurrent-safe)
  useEffect(() => {
    if (!state.toastMessage) return;
    const message = state.toastMessage;
    const timer = window.setTimeout(() => {
      setState((prev) => (prev.toastMessage === message ? { ...prev, toastMessage: null } : prev));
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [state.toastMessage]);

  // Automatic enemy turn resolution after brief theatrical beat
  useEffect(() => {
    if (state.screen !== 'combat' || !state.combat || state.combat.phase !== 'enemy_turn') {
      return;
    }
    const timer = window.setTimeout(() => {
      setState((prev) => {
        if (!prev.combat || prev.combat.phase !== 'enemy_turn') return prev;
        const result = executeEnemyTurn(prev.combat, prev.travelers, prev.activePartyIds);
        for (const cue of result.soundCues) {
          inkAudio.play(cue);
        }
        return {
          ...prev,
          combat: result.combat,
          travelers: result.travelers,
        };
      });
    }, 520);

    return () => window.clearTimeout(timer);
  }, [state.screen, state.combat?.phase, state.combat?.turn]);

  const enterEndingState = useCallback((prev: GameState, endingId: EndingId): GameState => {
    const endingDef = ENDINGS[endingId];
    const nextMeta = finalizeCycleMeta(
      prev.meta,
      endingId,
      prev.runStats,
      prev.travelers,
      prev.act
    );
    saveMeta(nextMeta);
    try {
      localStorage.removeItem(RUN_STORAGE_KEY);
    } catch {
      // ignore
    }

    const colorEvent: ActiveColorEvent = endingDef?.colorEvent ?? 'none';
    if (colorEvent === 'gold_return') {
      inkAudio.play('gold_return');
    } else if (colorEvent === 'green_sprout') {
      inkAudio.play('green_sprout');
    } else {
      inkAudio.play('whisper');
    }

    return {
      ...prev,
      screen: 'ending',
      hasActiveRun: false,
      activeEvent: null,
      combat: null,
      currentEndingId: endingId,
      activeColorEvent: colorEvent,
      colorEventBannerText:
        colorEvent === 'gold_return'
          ? '金色一瞬・名字歸還源頭之井'
          : colorEvent === 'green_sprout'
            ? '白境初萌・紙上第一抹綠'
            : null,
      meta: nextMeta,
    };
  }, []);

  const launchCombatOnState = useCallback((prev: GameState, encounterId: string): GameState => {
    const encounter = ENCOUNTERS[encounterId];
    if (!encounter) {
      return {
        ...prev,
        screen: 'map',
        toastMessage: '前路無恙，風聲靜止。',
      };
    }
    const combat = createCombatState(
      encounter,
      ENEMIES,
      prev.activePartyIds,
      prev.meta,
      prev.act,
      createEchoEnemyDefinition
    );
    inkAudio.play('whisper');
    return {
      ...prev,
      screen: 'combat',
      activeEvent: null,
      combat,
    };
  }, []);

  // ==========================================================================
  // Public Actions
  // ==========================================================================

  const startNewRun = useCallback(() => {
    inkAudio.unlock();
    inkAudio.play('bell');
    setState((prev) => createFreshRunState(prev.meta, prev.audioMuted));
  }, []);

  const continueRun = useCallback(() => {
    inkAudio.unlock();
    inkAudio.play('page_turn');
    setState((prev) => {
      if (!prev.hasActiveRun) {
        return createFreshRunState(prev.meta, prev.audioMuted);
      }
      if (prev.combat && prev.combat.phase !== 'victory' && prev.combat.phase !== 'defeat') {
        return { ...prev, screen: 'combat' };
      }
      if (prev.activeEvent) {
        return { ...prev, screen: 'event' };
      }
      return { ...prev, screen: 'map' };
    });
  }, []);

  const returnToTitle = useCallback(() => {
    inkAudio.play('page_turn');
    setState((prev) => ({
      ...prev,
      screen: 'title',
      showCodex: false,
    }));
  }, []);

  const completePrologue = useCallback(() => {
    inkAudio.unlock();
    inkAudio.play('bell');
    setState((prev) => ({
      ...prev,
      screen: 'map',
    }));
  }, []);

  const selectNode = useCallback((nodeId: string) => {
    inkAudio.unlock();
    setState((prev) => {
      const targetNode = prev.mapNodes.find((n) => n.id === nodeId);
      if (!targetNode || !targetNode.revealed) return prev;

      const reachable = getReachableNodeIds(prev.mapNodes, prev.currentNodeId);
      if (!reachable.includes(nodeId)) return prev;

      const travelCost = calculateTravelInkCost(
        targetNode,
        prev.activePartyIds,
        prev.travelers
      );

      const { inkReserve, travelers, actualSpent } = spendInkFromReserveOrParty(
        prev.inkReserve,
        prev.travelers,
        prev.activePartyIds,
        travelCost.totalCost
      );

      inkAudio.play('brush');

      const nextNodes = prev.mapNodes.map((n) =>
        n.id === nodeId ? { ...n, visited: true, revealed: true } : n
      );

      const nextStateBase: GameState = {
        ...prev,
        day: prev.day + 1,
        letterInk: Math.max(8, prev.letterInk - 4),
        inkReserve,
        travelers,
        mapNodes: nextNodes,
        currentNodeId: nodeId,
        activeEvent: null,
        combat: null,
        activeCampDialogueId: null,
        runStats: {
          ...prev.runStats,
          nodesVisited: prev.runStats.nodesVisited + 1,
          inkSpentTotal: prev.runStats.inkSpentTotal + actualSpent,
        },
      };

      if (areAllActiveFaded(nextStateBase.travelers, nextStateBase.activePartyIds)) {
        return enterEndingState(nextStateBase, 'faded');
      }

      // 1. Act climax or explicit event on node
      if (targetNode.isActClimax || targetNode.eventId) {
        const event = pickEventForNode(targetNode, nextStateBase);
        if (event) {
          return {
            ...nextStateBase,
            screen: 'event',
            seenEventIds: dedupeStrings([...nextStateBase.seenEventIds, event.id]),
            activeEvent: { event },
          };
        }
      }

      // 2. Camp node (trigger unseen unique camp story event first, e.g. Act 3 Camp Eve, whose choice opens camp)
      if (targetNode.type === 'camp') {
        const campEvent = pickEventForNode(targetNode, nextStateBase);
        if (campEvent && campEvent.unique && !nextStateBase.seenEventIds.includes(campEvent.id)) {
          return {
            ...nextStateBase,
            screen: 'event',
            seenEventIds: dedupeStrings([...nextStateBase.seenEventIds, campEvent.id]),
            activeEvent: { event: campEvent },
          };
        }
        inkAudio.play('camp_fire');
        return {
          ...nextStateBase,
          screen: 'camp',
        };
      }

      // 3. Market node (trigger unseen unique market event first, e.g. Tuo recruitment / Name Auction, which transitions into open_market)
      if (targetNode.type === 'market') {
        const market = generateMarketInventory(
          nextStateBase.act,
          nextStateBase.storyFlags,
          nextStateBase.activePartyIds
        );
        const marketEvent = pickEventForNode(targetNode, nextStateBase);
        if (marketEvent && marketEvent.unique && !nextStateBase.seenEventIds.includes(marketEvent.id)) {
          return {
            ...nextStateBase,
            screen: 'event',
            marketItems: market.items,
            marketPriceMultiplier: market.priceMultiplier,
            seenEventIds: dedupeStrings([...nextStateBase.seenEventIds, marketEvent.id]),
            activeEvent: { event: marketEvent },
          };
        }
        inkAudio.play('bell');
        return {
          ...nextStateBase,
          screen: 'market',
          marketItems: market.items,
          marketPriceMultiplier: market.priceMultiplier,
        };
      }

      // 4. Unwritten hidden node (prioritize unseen unique recruitment / Jiao seed events before hidden combat)
      if (targetNode.type === 'unwritten') {
        const unwrittenEvent = pickEventForNode(targetNode, nextStateBase);
        if (
          unwrittenEvent &&
          unwrittenEvent.unique &&
          !nextStateBase.seenEventIds.includes(unwrittenEvent.id)
        ) {
          return {
            ...nextStateBase,
            screen: 'event',
            seenEventIds: dedupeStrings([...nextStateBase.seenEventIds, unwrittenEvent.id]),
            activeEvent: { event: unwrittenEvent },
          };
        }
      }

      // 5. Explicit combat encounter node
      if (targetNode.combatEncounterId && ENCOUNTERS[targetNode.combatEncounterId]) {
        return launchCombatOnState(nextStateBase, targetNode.combatEncounterId);
      }

      // 6. Narrative event matched to node type
      const matchedEvent = pickEventForNode(targetNode, nextStateBase);
      if (matchedEvent) {
        return {
          ...nextStateBase,
          screen: 'event',
          seenEventIds: dedupeStrings([...nextStateBase.seenEventIds, matchedEvent.id]),
          activeEvent: { event: matchedEvent },
        };
      }

      // 6. Guaranteed non-dead-end fallback
      const fallbackEncounter = pickFallbackEncounterId(nextStateBase.act, targetNode.type);
      if (fallbackEncounter && (targetNode.type === 'wasteland' || targetNode.type === 'cult_territory')) {
        return launchCombatOnState(nextStateBase, fallbackEncounter);
      }
      return {
        ...nextStateBase,
        screen: 'camp',
      };
    });
  }, [enterEndingState, launchCombatOnState]);

  const useLantern = useCallback(() => {
    inkAudio.unlock();
    setState((prev) => {
      const result = activateLanternReveal(
        prev.mapNodes,
        prev.currentNodeId,
        prev.travelers
      );
      if (result.revealedNodeIds.length === 0) {
        return result.message ? { ...prev, toastMessage: result.message } : prev;
      }
      inkAudio.play('lantern');
      return {
        ...prev,
        mapNodes: result.nodes,
        travelers: result.travelers,
        toastMessage: result.message || prev.toastMessage,
        runStats: {
          ...prev.runStats,
          hiddenNodesLit: prev.runStats.hiddenNodesLit + result.revealedNodeIds.length,
          inkSpentTotal: prev.runStats.inkSpentTotal + result.inkCost,
        },
      };
    });
  }, []);

  const openCampQuickView = useCallback(() => {
    inkAudio.unlock();
    inkAudio.play('camp_fire');
    setState((prev) => ({
      ...prev,
      screen: 'camp',
      activeCampDialogueId: null,
    }));
  }, []);

  const chooseEventOption = useCallback((choiceId: string) => {
    inkAudio.unlock();
    setState((prev) => {
      if (!prev.activeEvent || prev.activeEvent.resolvedChoiceId) return prev;
      const choice = prev.activeEvent.event.choices.find((c) => c.id === choiceId);
      if (!choice) return prev;

      const summary: string[] = [];
      let inkReserve = prev.inkReserve;
      let letterInk = prev.letterInk;
      let travelers = { ...prev.travelers };
      let activePartyIds = [...prev.activePartyIds];
      const factions = { ...prev.factions };
      let storyFlags = [...prev.storyFlags];
      const journalNotes = [...prev.journalNotes];
      let meta = { ...prev.meta };
      let runStats = {
        ...prev.runStats,
        namesReturnedThisRun: [...prev.runStats.namesReturnedThisRun],
        patchesEarnedThisRun: [...prev.runStats.patchesEarnedThisRun],
      };
      let activeColorEvent = prev.activeColorEvent;
      let colorEventBannerText = prev.colorEventBannerText;

      // Pay ink cost
      if (choice.inkCost && choice.inkCost > 0) {
        const spent = spendInkFromReserveOrParty(
          inkReserve,
          travelers,
          activePartyIds,
          choice.inkCost
        );
        inkReserve = spent.inkReserve;
        travelers = spent.travelers;
        runStats.inkSpentTotal += spent.actualSpent;
        summary.push(`消耗墨量 -${choice.inkCost}`);
        inkAudio.play('ink_spend');
      } else {
        inkAudio.play('brush');
      }

      const reward = choice.reward;
      if (reward) {
        if (reward.inkDelta) {
          inkReserve = clamp(inkReserve + reward.inkDelta, 0, prev.maxInkReserve);
          summary.push(reward.inkDelta > 0 ? `墨壺補墨 +${reward.inkDelta}` : `墨壺耗墨 ${reward.inkDelta}`);
          if (reward.inkDelta > 0) inkAudio.play('ink_mend');
        }

        if (reward.partyInkDelta) {
          for (const id of activePartyIds) {
            const t = travelers[id];
            travelers[id] = {
              ...t,
              ink: clamp(t.ink + reward.partyInkDelta, 0, t.maxInk),
            };
          }
          summary.push(
            reward.partyInkDelta > 0
              ? `全隊補墨 +${reward.partyInkDelta}`
              : `全隊墨量 ${reward.partyInkDelta}`
          );
          if (reward.partyInkDelta > 0) inkAudio.play('ink_mend');
        }

        if (reward.letterInkDelta) {
          letterInk = clamp(letterInk + reward.letterInkDelta, 0, 100);
          summary.push(
            reward.letterInkDelta > 0
              ? `信封墨跡回深 +${reward.letterInkDelta}`
              : `信封墨跡漸淡 ${reward.letterInkDelta}`
          );
        }

        if (reward.recruitTraveler) {
          const rid = reward.recruitTraveler;
          const def = TRAVELERS[rid];
          if (def && !travelers[rid].recruited) {
            const joinActive = activePartyIds.length < 3;
            travelers[rid] = {
              ...travelers[rid],
              recruited: true,
              inParty: joinActive,
            };
            if (joinActive && !activePartyIds.includes(rid)) {
              activePartyIds.push(rid);
            }
            meta = {
              ...meta,
              unlockedTravelers: dedupeStrings([...meta.unlockedTravelers, rid]) as TravelerId[],
            };
            summary.push(
              joinActive
                ? `新旅人同行出戰：${def.name}（${def.title}）`
                : `新旅人入隊（營地可編隊）：${def.name}（${def.title}）`
            );
            inkAudio.play('bell');
          }
        }

        if (reward.returnName) {
          runStats.namesReturnedThisRun = dedupeStrings([
            ...runStats.namesReturnedThisRun,
            reward.returnName,
          ]);
          meta = {
            ...meta,
            returnedNames: dedupeStrings([...meta.returnedNames, reward.returnName]),
          };
          summary.push(`歸還名字：「${reward.returnName}」`);
          if (reward.triggerColorEvent !== 'gold_return') {
            inkAudio.play('bell');
          }
        }

        if (reward.triggerColorEvent && reward.triggerColorEvent !== 'none') {
          activeColorEvent = reward.triggerColorEvent;
          if (reward.triggerColorEvent === 'gold_return') {
            colorEventBannerText = reward.returnName
              ? `金色一瞬・歸還名字「${reward.returnName}」`
              : '金色一瞬・名字被記住了';
            inkAudio.play('gold_return');
          } else if (reward.triggerColorEvent === 'green_sprout') {
            colorEventBannerText = '白境初萌・紙上第一抹綠';
            inkAudio.play('green_sprout');
          }
        }

        if (reward.grantPatch) {
          const patch: CloakPatch = reward.grantPatch;
          const ling = travelers.ling;
          const alreadyHas = ling.cloakPatches.some((p) => p.id === patch.id);
          if (!alreadyHas) {
            const bonus = patch.inkBonus ?? 0;
            travelers.ling = {
              ...ling,
              maxInk: ling.maxInk + bonus,
              ink: ling.ink + bonus,
              cloakPatches: [...ling.cloakPatches, patch],
            };
            runStats.patchesEarnedThisRun.push(patch);
            summary.push(`縫上斗篷補丁：「${patch.name}」`);
          }
        }

        if (reward.setFlags && reward.setFlags.length > 0) {
          storyFlags = dedupeStrings([...storyFlags, ...reward.setFlags]);
        }

        if (reward.advanceQuestFor) {
          const qid = reward.advanceQuestFor;
          const nextStage = travelers[qid].personalQuestStage + 1;
          travelers[qid] = {
            ...travelers[qid],
            personalQuestStage: nextStage,
          };
          if (qid === 'jiao' && nextStage >= 2) {
            storyFlags = dedupeStrings([...storyFlags, 'jiao_quest_complete']);
            summary.push('角的行囊秘密已解開（開啟隱藏結局線索）');
          }
        }

        if (reward.factionChanges) {
          for (const [fid, delta] of Object.entries(reward.factionChanges) as [FactionId, number][]) {
            if (!delta) continue;
            factions[fid] = clamp(factions[fid] + delta, -10, 10);
          }
        }

        if (reward.addJournalNote) {
          journalNotes.push(reward.addJournalNote);
        }
      }

      return {
        ...prev,
        inkReserve,
        letterInk,
        travelers,
        activePartyIds,
        factions,
        storyFlags,
        journalNotes,
        meta,
        runStats,
        activeColorEvent,
        colorEventBannerText,
        activeEvent: {
          ...prev.activeEvent,
          resolvedChoiceId: choice.id,
          outcomeText: choice.outcomeText,
          outcomeSpeaker: choice.outcomeSpeaker,
          appliedRewardSummary: summary,
          pendingAction: choice.nextNodeAction ?? 'return_to_map',
          pendingCombatId: choice.combatEncounterId,
          pendingChainEventId: choice.chainEventId,
          pendingEndingId: choice.endingId,
        },
      };
    });
  }, []);

  const continueAfterEventOutcome = useCallback(() => {
    inkAudio.play('page_turn');
    setState((prev) => {
      const active = prev.activeEvent;
      if (!active) return { ...prev, screen: 'map' };

      const action = active.pendingAction ?? 'return_to_map';

      if (action === 'trigger_ending') {
        return enterEndingState(prev, active.pendingEndingId ?? 'delivery');
      }

      if (areAllActiveFaded(prev.travelers, prev.activePartyIds)) {
        return enterEndingState(prev, 'faded');
      }

      if (action === 'chain_event' && active.pendingChainEventId) {
        const nextEvent = getEventById(active.pendingChainEventId);
        if (nextEvent) {
          return {
            ...prev,
            screen: 'event',
            seenEventIds: dedupeStrings([...prev.seenEventIds, nextEvent.id]),
            activeEvent: { event: nextEvent },
          };
        }
      }

      if (action === 'start_combat' && active.pendingCombatId) {
        return launchCombatOnState(prev, active.pendingCombatId);
      }

      if (action === 'open_camp') {
        inkAudio.play('camp_fire');
        return {
          ...prev,
          screen: 'camp',
          activeEvent: null,
        };
      }

      if (action === 'open_market') {
        const market = generateMarketInventory(prev.act, prev.storyFlags, prev.activePartyIds);
        return {
          ...prev,
          screen: 'market',
          activeEvent: null,
          marketItems: market.items,
          marketPriceMultiplier: market.priceMultiplier,
        };
      }

      if (action === 'advance_act') {
        if (prev.act < 3) {
          const nextAct = (prev.act + 1) as StoryAct;
          const { mapNodes, startNodeId } = buildActMapState(nextAct, prev.storyFlags);
          const market = generateMarketInventory(nextAct, prev.storyFlags, prev.activePartyIds);
          inkAudio.play('bell');
          return {
            ...prev,
            act: nextAct,
            screen: 'act_transition',
            activeEvent: null,
            mapNodes,
            currentNodeId: startNodeId,
            marketItems: market.items,
            marketPriceMultiplier: market.priceMultiplier,
            inkReserve: clamp(prev.inkReserve + 8, 0, prev.maxInkReserve),
          };
        }
        return enterEndingState(prev, 'delivery');
      }

      return {
        ...prev,
        screen: 'map',
        activeEvent: null,
      };
    });
  }, [enterEndingState, launchCombatOnState]);

  const completeActTransition = useCallback(() => {
    inkAudio.play('brush');
    setState((prev) => ({
      ...prev,
      screen: 'map',
    }));
  }, []);

  // ==========================================================================
  // Combat Actions
  // ==========================================================================

  const castSkill = useCallback(
    (casterId: TravelerId, skill: SkillDefinition, targetId?: string) => {
      inkAudio.unlock();
      setState((prev) => {
        if (!prev.combat || prev.combat.phase !== 'player_turn') return prev;
        const result = executePlayerSkill(
          prev.combat,
          prev.travelers,
          prev.activePartyIds,
          casterId,
          skill,
          targetId
        );
        for (const cue of result.soundCues) {
          inkAudio.play(cue);
        }
        return {
          ...prev,
          combat: result.combat,
          travelers: result.travelers,
          activeColorEvent:
            result.colorEvent && result.colorEvent !== 'none'
              ? result.colorEvent
              : prev.activeColorEvent,
          runStats: {
            ...prev.runStats,
            inkSpentTotal: prev.runStats.inkSpentTotal + result.inkSpent,
          },
        };
      });
    },
    []
  );

  const feedInk = useCallback((casterId: TravelerId, enemyInstanceId: string) => {
    inkAudio.unlock();
    setState((prev) => {
      if (!prev.combat || prev.combat.phase !== 'player_turn') return prev;
      const result = executeFeedInk(
        prev.combat,
        prev.travelers,
        prev.activePartyIds,
        casterId,
        enemyInstanceId
      );
      for (const cue of result.soundCues) {
        inkAudio.play(cue);
      }

      let meta = prev.meta;
      let runStats = {
        ...prev.runStats,
        inkSpentTotal: prev.runStats.inkSpentTotal + result.inkSpent,
      };
      let activeColorEvent = prev.activeColorEvent;
      let colorEventBannerText = prev.colorEventBannerText;

      if (result.pacifiedNow && result.returnedName) {
        const pacifiedEnemy = result.combat.enemies.find(
          (e) => e.instanceId === enemyInstanceId
        );
        runStats = {
          ...runStats,
          namesReturnedThisRun: dedupeStrings([
            ...runStats.namesReturnedThisRun,
            result.returnedName,
          ]),
        };
        meta = {
          ...meta,
          returnedNames: dedupeStrings([...meta.returnedNames, result.returnedName]),
        };
        if (pacifiedEnemy?.isBoss || pacifiedEnemy?.isPreviousCycleEcho) {
          activeColorEvent = 'gold_return';
          colorEventBannerText = `金色一瞬・喚回名字「${result.returnedName}」`;
          inkAudio.play('gold_return');
        } else {
          inkAudio.play('bell');
        }
      }

      return {
        ...prev,
        combat: result.combat,
        travelers: result.travelers,
        meta,
        runStats,
        activeColorEvent,
        colorEventBannerText,
      };
    });
  }, []);

  const skipTurn = useCallback((casterId: TravelerId) => {
    inkAudio.unlock();
    inkAudio.play('page_turn');
    setState((prev) => {
      if (!prev.combat || prev.combat.phase !== 'player_turn') return prev;
      const result = skipTravelerTurn(
        prev.combat,
        prev.travelers,
        prev.activePartyIds,
        casterId
      );
      return {
        ...prev,
        combat: result.combat,
        travelers: result.travelers,
      };
    });
  }, []);

  const finishCombat = useCallback(() => {
    inkAudio.play('page_turn');
    setState((prev) => {
      const combat = prev.combat;
      if (!combat || combat.phase !== 'victory') {
        return { ...prev, screen: 'map', combat: null };
      }

      const encounterDef = ENCOUNTERS[combat.encounterId];
      const rewards = combat.rewards;
      const travelers = resetCombatBuffs(prev.travelers);
      let inkReserve = prev.inkReserve;
      let storyFlags = [...prev.storyFlags];
      let meta = { ...prev.meta };
      const runStats: RunStats = {
        ...prev.runStats,
        combatsWon: prev.runStats.combatsWon + 1,
        beastsPacified: prev.runStats.beastsPacified + (rewards?.pacifiedCount ?? 0),
        beastsDefeated: prev.runStats.beastsDefeated + (rewards?.defeatedCount ?? 0),
        namesReturnedThisRun: [...prev.runStats.namesReturnedThisRun],
        patchesEarnedThisRun: [...prev.runStats.patchesEarnedThisRun],
      };

      if (rewards) {
        inkReserve = clamp(inkReserve + rewards.inkGained, 0, prev.maxInkReserve);
        if (rewards.returnedNames.length > 0) {
          runStats.namesReturnedThisRun = dedupeStrings([
            ...runStats.namesReturnedThisRun,
            ...rewards.returnedNames,
          ]);
          meta = {
            ...meta,
            returnedNames: dedupeStrings([...meta.returnedNames, ...rewards.returnedNames]),
          };
        }
        if (rewards.patchesEarned.length > 0) {
          for (const patch of rewards.patchesEarned) {
            if (!travelers.ling.cloakPatches.some((p) => p.id === patch.id)) {
              const bonus = patch.inkBonus ?? 0;
              travelers.ling = {
                ...travelers.ling,
                maxInk: travelers.ling.maxInk + bonus,
                ink: travelers.ling.ink + bonus,
                cloakPatches: [...travelers.ling.cloakPatches, patch],
              };
              runStats.patchesEarnedThisRun.push(patch);
            }
          }
        }
      }

      const victoryFlag = rewards?.victoryFlag ?? encounterDef?.victoryFlag;
      if (victoryFlag) {
        storyFlags = dedupeStrings([...storyFlags, victoryFlag]);
      }

      const nextBase: GameState = {
        ...prev,
        inkReserve,
        travelers,
        storyFlags,
        meta,
        runStats,
        combat: null,
      };

      const followUpEventId = rewards?.followUpEventId ?? encounterDef?.victoryEventId;
      if (followUpEventId) {
        const followUp = getEventById(followUpEventId);
        if (followUp) {
          return {
            ...nextBase,
            screen: 'event',
            seenEventIds: dedupeStrings([...nextBase.seenEventIds, followUp.id]),
            activeEvent: { event: followUp },
          };
        }
      }

      return {
        ...nextBase,
        screen: 'map',
      };
    });
  }, []);

  const triggerFadedDefeat = useCallback(() => {
    setState((prev) => enterEndingState(prev, 'faded'));
  }, [enterEndingState]);

  // ==========================================================================
  // Camp & Market Actions
  // ==========================================================================

  const restAndMend = useCallback(() => {
    inkAudio.unlock();
    setState((prev) => {
      const result = performCampRest(prev);
      inkAudio.play(result.soundCue);
      return result.message
        ? { ...result.nextState, toastMessage: result.message }
        : result.nextState;
    });
  }, []);

  const togglePartyMember = useCallback((travelerId: TravelerId) => {
    inkAudio.play('brush');
    setState((prev) => {
      const target = prev.travelers[travelerId];
      if (!target || !target.recruited) return prev;

      const isCurrentlyIn = prev.activePartyIds.includes(travelerId);
      if (isCurrentlyIn) {
        if (prev.activePartyIds.length <= 1) {
          return { ...prev, toastMessage: '墨途至少須有一名旅人同行。' };
        }
        const nextParty = prev.activePartyIds.filter((id) => id !== travelerId);
        const hasRemainingLiving = nextParty.some((id) => prev.travelers[id].ink > 0);
        if (!hasRemainingLiving) {
          return {
            ...prev,
            toastMessage: '出戰小隊至少須保留一名仍有墨跡的旅人，請先補墨或替換其他同伴。',
          };
        }
        return {
          ...prev,
          activePartyIds: nextParty,
          travelers: {
            ...prev.travelers,
            [travelerId]: { ...target, inParty: false },
          },
        };
      }

      if (prev.activePartyIds.length >= 3) {
        return {
          ...prev,
          toastMessage: '出戰小隊最多三人，請先請一位旅人退回營地休整。',
        };
      }

      const nextParty = [...prev.activePartyIds, travelerId];
      return {
        ...prev,
        activePartyIds: nextParty,
        travelers: {
          ...prev.travelers,
          [travelerId]: { ...target, inParty: true },
        },
      };
    });
  }, []);

  const startCampDialogue = useCallback((dialogueId: string) => {
    inkAudio.play('page_turn');
    setState((prev) => ({
      ...prev,
      activeCampDialogueId: dialogueId,
    }));
  }, []);

  const completeCampDialogue = useCallback((dialogueId: string) => {
    setState((prev) => {
      const dialogue = CAMP_DIALOGUES.find((d) => d.id === dialogueId);
      if (!dialogue) {
        return { ...prev, activeCampDialogueId: null };
      }
      const alreadySeen = prev.seenDialogueIds.includes(dialogueId);
      if (alreadySeen) {
        return { ...prev, activeCampDialogueId: null };
      }

      const travelers = { ...prev.travelers };
      let storyFlags = [...prev.storyFlags];
      const patchesEarnedThisRun = [...prev.runStats.patchesEarnedThisRun];
      const notes: string[] = [];

      if (dialogue.inkBonus && dialogue.inkBonus > 0) {
        for (const pid of dialogue.participants) {
          if (travelers[pid]) {
            travelers[pid] = {
              ...travelers[pid],
              ink: clamp(travelers[pid].ink + dialogue.inkBonus, 0, travelers[pid].maxInk),
            };
          }
        }
        notes.push(`夜話回墨 +${dialogue.inkBonus}`);
        inkAudio.play('ink_mend');
      }

      if (dialogue.unlocksPatch) {
        const patch = dialogue.unlocksPatch;
        const ownerId: TravelerId = dialogue.participants[0] ?? 'ling';
        const owner = travelers[ownerId];
        if (!owner.cloakPatches.some((p) => p.id === patch.id)) {
          const bonus = patch.inkBonus ?? 0;
          travelers[ownerId] = {
            ...owner,
            maxInk: owner.maxInk + bonus,
            ink: owner.ink + bonus,
            cloakPatches: [...owner.cloakPatches, patch],
          };
          patchesEarnedThisRun.push(patch);
          notes.push(`獲得斗篷補丁「${patch.name}」`);
        }
      }

      if (dialogue.unlocksFlag) {
        storyFlags = dedupeStrings([...storyFlags, dialogue.unlocksFlag]);
      }

      if (dialogue.advancesQuestFor) {
        const qid = dialogue.advancesQuestFor;
        const nextStage = travelers[qid].personalQuestStage + 1;
        travelers[qid] = {
          ...travelers[qid],
          personalQuestStage: nextStage,
        };
        if (qid === 'jiao' && nextStage >= 2) {
          storyFlags = dedupeStrings([...storyFlags, 'jiao_quest_complete']);
          notes.push('角的行囊秘密已揭曉');
        }
      }

      const toast = notes.length > 0 ? notes.join('・') : `完成夜話「${dialogue.title}」`;

      return {
        ...prev,
        travelers,
        storyFlags,
        seenDialogueIds: dedupeStrings([...prev.seenDialogueIds, dialogueId]),
        activeCampDialogueId: null,
        toastMessage: toast,
        runStats: {
          ...prev.runStats,
          patchesEarnedThisRun,
        },
      };
    });
  }, []);

  const closeCampDialogue = useCallback(() => {
    setState((prev) => ({
      ...prev,
      activeCampDialogueId: null,
    }));
  }, []);

  const purchaseItem = useCallback((itemId: string) => {
    inkAudio.unlock();
    setState((prev) => {
      const result = purchaseMarketItem(prev, itemId);
      if (result.soundCue) {
        inkAudio.play(result.soundCue);
      }
      return result.message
        ? { ...result.nextState, toastMessage: result.message }
        : result.nextState;
    });
  }, []);

  const leaveCamp = useCallback(() => {
    inkAudio.play('brush');
    setState((prev) => ({
      ...prev,
      screen: 'map',
      activeCampDialogueId: null,
    }));
  }, []);

  // ==========================================================================
  // Endings, Codex, Audio, Overlays
  // ==========================================================================

  const triggerEnding = useCallback(
    (endingId: EndingId) => {
      setState((prev) => enterEndingState(prev, endingId));
    },
    [enterEndingState]
  );

  const startNextCycle = useCallback(() => {
    inkAudio.unlock();
    inkAudio.play('bell');
    setState((prev) => createFreshRunState(prev.meta, prev.audioMuted));
  }, []);

  const openCodex = useCallback((tab: CodexTab = 'travelers') => {
    inkAudio.play('page_turn');
    setState((prev) => ({
      ...prev,
      showCodex: true,
      codexInitialTab: tab,
    }));
  }, []);

  const closeCodex = useCallback(() => {
    inkAudio.play('page_turn');
    setState((prev) => ({
      ...prev,
      showCodex: false,
    }));
  }, []);

  const toggleMute = useCallback(() => {
    inkAudio.unlock();
    const nextMuted = inkAudio.toggleMute();
    setState((prev) => ({
      ...prev,
      audioMuted: nextMuted,
    }));
  }, []);

  const clearColorEvent = useCallback(() => {
    setState((prev) => {
      // Keep the Companionship Ending's sacred Green Sprout gently visible on the ending canvas
      if (prev.screen === 'ending' && prev.currentEndingId === 'companionship') {
        return prev;
      }
      return {
        ...prev,
        activeColorEvent: 'none',
        colorEventBannerText: null,
      };
    });
  }, []);

  const dismissToast = useCallback(() => {
    setState((prev) => ({ ...prev, toastMessage: null }));
  }, []);

  const value = useMemo<GameContextValue>(
    () => ({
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
      triggerEnding,
      startNextCycle,
      openCodex,
      closeCodex,
      toggleMute,
      clearColorEvent,
      dismissToast,
    }),
    [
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
      triggerEnding,
      startNextCycle,
      openCodex,
      closeCodex,
      toggleMute,
      clearColorEvent,
      dismissToast,
    ]
  );

  return React.createElement(GameContext.Provider, { value }, children);
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used inside <GameProvider>');
  }
  return ctx;
}
