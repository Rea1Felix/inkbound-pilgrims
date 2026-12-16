import { describe, expect, it } from 'vitest';
import {
  CAMP_DIALOGUES,
  ENCOUNTERS,
  ENEMIES,
  NAMELESS_LETTER_STAGES,
  PROLOGUE_BEATS,
  TRAVELER_EPILOGUES,
  TRAVELER_LIST,
  TRAVELERS,
  createEchoEnemyDefinition,
  getPrologueBeatsForCycle,
} from '../../data';
import {
  DEFAULT_USER_SETTINGS,
  EndingId,
  GameState,
  MapNode,
  MetaProgress,
  StoryAct,
  TravelerId,
  TravelerState,
} from '../../types/game';
import {
  LANTERN_REVEAL_INK_COST,
  SYNERGY_LIST,
  activateLanternReveal,
  applyCombatStartSynergies,
  buildSaveExportPayload,
  calculateCampMendAmount,
  calculateTravelInkCost,
  createCombatState,
  createInitialMetaProgress,
  evaluateAvailableEndings,
  executeEnemyTurn,
  executeFeedInk,
  executePlayerSkill,
  finalizeCycleMeta,
  generateActMap,
  generateMarketInventory,
  getActiveSynergies,
  getActiveSynergyIds,
  getEffectiveItemPrice,
  getFadingModifiers,
  getFadingStage,
  getReachableNodeIds,
  parseSaveImportPayload,
  performCampRest,
  previewFeedInkOutcome,
  previewSkillOutcome,
  purchaseMarketItem,
  revealAllNodesForAct,
  sanitizeUserSettings,
} from '../index';

function buildTravelersRecord(
  partyIds: TravelerId[] = ['ling', 'yu', 'deng'],
  inkOverrides: Partial<Record<TravelerId, number>> = {}
): Record<TravelerId, TravelerState> {
  const rec = {} as Record<TravelerId, TravelerState>;
  for (const def of TRAVELER_LIST) {
    const inParty = partyIds.includes(def.id);
    rec[def.id] = {
      id: def.id,
      ink: inkOverrides[def.id] ?? def.startingInk,
      maxInk: def.maxInk,
      shield: 0,
      evadeTurns: 0,
      inspiredBonus: 0,
      cursedTurns: 0,
      recruited: inParty || def.startsRecruited,
      inParty,
      cloakPatches: [],
      personalQuestStage: 0,
      fadedCount: 0,
    };
  }
  return rec;
}

function buildMinimalGameState(overrides: Partial<GameState> = {}): GameState {
  const activePartyIds = overrides.activePartyIds ?? ['ling', 'yu', 'deng'];
  const travelers = overrides.travelers ?? buildTravelersRecord(activePartyIds);
  const act: StoryAct = overrides.act ?? 1;
  const mapNodes = overrides.mapNodes ?? generateActMap(act, 42, []);
  const startNode = mapNodes.find((n) => n.col === 0) ?? mapNodes[0];
  const meta = overrides.meta ?? createInitialMetaProgress();
  const market = generateMarketInventory(act, [], activePartyIds);

  return {
    screen: 'map',
    hasActiveRun: true,
    act,
    day: 1,
    letterInk: 96,
    inkReserve: 24,
    maxInkReserve: 45,
    travelers,
    activePartyIds,
    factions: { couriers: 2, cult: 0, merchants: 1, monks: 0 },
    mapNodes,
    currentNodeId: startNode?.id ?? null,
    activeEvent: null,
    combat: null,
    marketItems: market.items,
    marketPriceMultiplier: market.priceMultiplier,
    storyFlags: [],
    seenEventIds: [],
    seenDialogueIds: [],
    activeCampDialogueId: null,
    journalNotes: [],
    journeyLog: [],
    activeSynergies: getActiveSynergies(activePartyIds, travelers, null),
    settings: { ...DEFAULT_USER_SETTINGS },
    letterModalOpen: false,
    combatImpact: null,
    activeColorEvent: 'none',
    colorEventBannerText: null,
    currentEndingId: null,
    runStats: {
      nodesVisited: 1,
      combatsWon: 0,
      beastsPacified: 0,
      beastsDefeated: 0,
      inkSpentTotal: 0,
      namesReturnedThisRun: [],
      patchesEarnedThisRun: [],
      hiddenNodesLit: 0,
    },
    meta,
    audioMuted: false,
    showCodex: false,
    codexInitialTab: 'travelers',
    toastMessage: null,
    ...overrides,
  };
}

describe('Map Generator & DAG Connectivity (Acts 1–3)', () => {
  it.each([1, 2, 3] as StoryAct[])(
    'Act %i map forms a valid connected DAG from col 0 to climax node without dead ends',
    (act) => {
      const nodes = generateActMap(act, 100 + act, []);
      const byId = new Map<string, MapNode>(nodes.map((n) => [n.id, n]));
      const start = nodes.find((n) => n.col === 0);
      const climax = nodes.find((n) => n.isActClimax);

      expect(start).toBeDefined();
      expect(climax).toBeDefined();

      // Every non-climax node has valid outgoing edges strictly forward in column
      for (const node of nodes) {
        if (node.isActClimax) {
          expect(node.nextIds.length).toBe(0);
        } else {
          expect(node.nextIds.length).toBeGreaterThan(0);
          for (const nextId of node.nextIds) {
            const target = byId.get(nextId);
            expect(target).toBeDefined();
            expect(target!.col).toBeGreaterThan(node.col);
          }
        }
      }

      // BFS from start using ONLY initially revealed nodes must still reach climax (no lantern softlock)
      const visited = new Set<string>([start!.id]);
      const queue = [start!.id];
      while (queue.length > 0) {
        const cur = byId.get(queue.shift()!)!;
        for (const nextId of cur.nextIds) {
          const next = byId.get(nextId);
          if (next && next.revealed && !visited.has(nextId)) {
            visited.add(nextId);
            queue.push(nextId);
          }
        }
      }
      expect(visited.has(climax!.id)).toBe(true);

      // Hidden unwritten nodes exist and can be revealed cleanly
      const hidden = nodes.filter((n) => n.hiddenUntilLit && !n.revealed);
      expect(hidden.length).toBeGreaterThan(0);
      const revealedAll = revealAllNodesForAct(nodes);
      expect(revealedAll.every((n) => n.revealed)).toBe(true);
    }
  );

  it('Lantern Reveal spends Deng ink, reveals hidden Unwritten nodes, and unlocks them as reachable', () => {
    const nodes = generateActMap(1, 77, []);
    const travelers = buildTravelersRecord(['ling', 'yu', 'deng']);
    const startNode = nodes.find((n) => n.col === 0)!;
    const beforeDengInk = travelers.deng.ink;

    const result = activateLanternReveal(nodes, startNode.id, travelers);
    expect(result.success).toBe(true);
    expect(result.revealedNodeIds.length).toBeGreaterThan(0);
    expect(result.inkCost).toBe(LANTERN_REVEAL_INK_COST);
    expect(result.travelers.deng.ink).toBe(beforeDengInk - LANTERN_REVEAL_INK_COST);

    // Verify revealed node is marked revealed in returned map
    for (const revId of result.revealedNodeIds) {
      const node = result.nodes.find((n) => n.id === revId);
      expect(node?.revealed).toBe(true);
    }
    expect(getReachableNodeIds(result.nodes, startNode.id).length).toBeGreaterThan(0);
  });
});

describe('Four-Stage Fading Thresholds & Character Modifiers', () => {
  it('computes exact fading stage boundaries (滿 >75%, 淡 50-75%, 缺 25-50%, 輪 1-25%, 白 0%)', () => {
    expect(getFadingStage(40, 40)).toBe('vivid');
    expect(getFadingStage(31, 40)).toBe('vivid'); // 77.5%
    expect(getFadingStage(30, 40)).toBe('pale'); // 75.0%
    expect(getFadingStage(21, 40)).toBe('pale'); // 52.5%
    expect(getFadingStage(20, 40)).toBe('missing'); // 50.0%
    expect(getFadingStage(11, 40)).toBe('missing'); // 27.5%
    expect(getFadingStage(10, 40)).toBe('outline'); // 25.0%
    expect(getFadingStage(1, 40)).toBe('outline'); // 2.5%
    expect(getFadingStage(0, 40)).toBe('white');
  });

  it('applies unique fading physics for Jiao (immune & sharpens at outline) and Yuan (blood surge)', () => {
    const lingOutline = getFadingModifiers('outline', 'ling');
    expect(lingOutline.damageMultiplier).toBeLessThan(1);
    expect(lingOutline.evadeBonusChance).toBeGreaterThan(0.15);

    const jiaoOutline = getFadingModifiers('outline', 'jiao');
    expect(jiaoOutline.immuneToFadingPenalty).toBe(true);
    expect(jiaoOutline.damageMultiplier).toBeGreaterThan(1.1);

    const yuanOutline = getFadingModifiers('outline', 'yuan');
    expect(yuanOutline.damageMultiplier).toBeGreaterThan(1.2);
    expect(yuanOutline.incomingDamageMultiplier).toBeGreaterThan(1.1);
  });
});

describe('All 5 Companion Synergies (旅人羈絆共鳴)', () => {
  it('detects all 5 canonical synergy pairings accurately', () => {
    expect(SYNERGY_LIST).toHaveLength(5);
    expect(getActiveSynergyIds(['ling', 'ying', 'yu'])).toEqual(['ling_ying']);
    expect(getActiveSynergyIds(['deng', 'jiao', 'ling'])).toEqual(['deng_jiao']);
    expect(getActiveSynergyIds(['ling', 'zhong', 'tuo'])).toEqual(['ling_zhong']);
    expect(getActiveSynergyIds(['zhou', 'haiweng', 'ling'])).toEqual(['zhou_haiweng']);
    expect(getActiveSynergyIds(['yuan', 'shou', 'ling'])).toEqual(['yuan_shou']);
  });

  it('1. 鈴 × 影 (救命之鈴): Bell charges Ying next attack for -1 Ink cost and +30% damage', () => {
    const party: TravelerId[] = ['ling', 'ying', 'yu'];
    const travelers = buildTravelersRecord(party);
    const meta = createInitialMetaProgress();
    const combat = createCombatState(ENCOUNTERS.act1_wasteland_walkers, ENEMIES, party, meta, 1);

    const bellSkill = TRAVELERS.ling.skills.find((s) => s.id === 'ling_bell_call')!;
    const cleaveSkill = TRAVELERS.ying.skills.find((s) => s.id === 'ying_wolf_cleave')!;
    combat.enemies[0] = { ...combat.enemies[0], ink: 40, maxInk: 40 };
    const target = combat.enemies[0];

    // Baseline preview for Ying before Bell is rung
    const baselinePreview = previewSkillOutcome(
      cleaveSkill,
      travelers.ying,
      combat,
      target,
      party,
      travelers
    );
    expect(baselinePreview.inkCost).toBe(cleaveSkill.costInk);

    // Ling rings Bell -> charges Ying!
    const afterBell = executePlayerSkill(
      combat,
      travelers,
      party,
      'ling',
      bellSkill,
      target.instanceId
    );
    expect(afterBell.combat.bellRungThisTurn).toBe(true);
    expect(afterBell.combat.yingBellSynergyCharged).toBe(true);
    expect(afterBell.combat.synergyTriggeredThisTurn).toContain('ling_ying');

    // Charged preview for Ying shows -1 cost, higher damage, and synergy label
    const targetAfterBell = afterBell.combat.enemies[0];
    const chargedPreview = previewSkillOutcome(
      cleaveSkill,
      afterBell.travelers.ying,
      afterBell.combat,
      targetAfterBell,
      party,
      afterBell.travelers
    );
    expect(chargedPreview.inkCost).toBe(cleaveSkill.costInk - 1);
    expect(chargedPreview.estimatedDamageMax!).toBeGreaterThan(baselinePreview.estimatedDamageMax!);
    expect(chargedPreview.synergyBonusLabel).toContain('救命之鈴');

    // Execute Ying's attack and verify exact parity with preview
    const yingInkBefore = afterBell.travelers.ying.ink;
    const enemyInkBefore = targetAfterBell.ink;
    const afterYing = executePlayerSkill(
      afterBell.combat,
      afterBell.travelers,
      party,
      'ying',
      cleaveSkill,
      targetAfterBell.instanceId
    );
    expect(afterYing.inkSpent).toBe(cleaveSkill.costInk - 1);
    expect(afterYing.travelers.ying.ink).toBe(yingInkBefore - (cleaveSkill.costInk - 1));
    expect(afterYing.combat.yingBellSynergyCharged).toBe(false);
    expect(afterYing.combat.enemies[0].ink).toBe(chargedPreview.projectedTargetInk);
    expect(enemyInkBefore - afterYing.combat.enemies[0].ink).toBe(
      Math.min(enemyInkBefore, chargedPreview.estimatedDamageMax!)
    );
  });

  it('2. 燈 × 角 (唯耳聽見): Lantern protects Jiao from flinch Ink loss and grants +6 Shield & +6 Inspire', () => {
    const party: TravelerId[] = ['ling', 'deng', 'jiao'];
    const travelers = buildTravelersRecord(party);
    const meta = createInitialMetaProgress();
    const combat = createCombatState(ENCOUNTERS.act1_whisper_ruins, ENEMIES, party, meta, 1);

    const lanternSkill = TRAVELERS.deng.skills.find((s) => s.id === 'deng_lantern_reveal')!;
    const jiaoInkBefore = travelers.jiao.ink;

    const afterLantern = executePlayerSkill(combat, travelers, party, 'deng', lanternSkill);
    expect(afterLantern.combat.lanternLitThisTurn).toBe(true);
    expect(afterLantern.combat.jiaoLanternSynergyCharged).toBe(true);
    expect(afterLantern.combat.synergyTriggeredThisTurn).toContain('deng_jiao');
    expect(afterLantern.travelers.jiao.ink).toBe(jiaoInkBefore); // 0 Ink lost!
    expect(afterLantern.travelers.jiao.shield).toBe(6);
    expect(afterLantern.travelers.jiao.inspiredBonus).toBeGreaterThanOrEqual(6);
    // Lantern also revealed concealed enemies
    expect(afterLantern.combat.enemies.every((e) => !e.concealed)).toBe(true);
  });

  it('3. 鈴 × 忠 (老信使步調): grants +2 opening combat Ink recovery and extra -1 travel Ink discount (min 1)', () => {
    const party: TravelerId[] = ['ling', 'zhong', 'yu'];
    const travelers = buildTravelersRecord(party, { ling: 20, zhong: 20, yu: 18 });
    const meta = createInitialMetaProgress();
    const combat = createCombatState(ENCOUNTERS.act1_wasteland_walkers, ENEMIES, party, meta, 1);

    const started = applyCombatStartSynergies(combat, travelers, party);
    expect(started.travelers.ling.ink).toBe(22);
    expect(started.travelers.zhong.ink).toBe(22);
    expect(started.travelers.yu.ink).toBe(20);
    expect(started.combat.synergyTriggeredThisTurn).toContain('ling_zhong');

    // Travel discount: baseCost 6 wasteland -> Zhong (-2) + 鈴×忠 (-1) = 3 total
    const act3Nodes = generateActMap(3, 55, []);
    const expensiveNode = act3Nodes.find((n) => n.baseInkCost >= 6)!;
    const costWithSynergy = calculateTravelInkCost(expensiveNode, party, travelers);
    const costWithoutLing = calculateTravelInkCost(expensiveNode, ['zhong', 'yu'], travelers);
    expect(costWithSynergy.totalCost).toBe(costWithoutLing.totalCost - 1);
    expect(costWithSynergy.reasons.some((r) => r.includes('老信使步調'))).toBe(true);

    // Never below 1 on non-zero cost routes
    const cheapNode: MapNode = { ...expensiveNode, baseInkCost: 2 };
    const cheapCost = calculateTravelInkCost(cheapNode, party, travelers);
    expect(cheapCost.totalCost).toBe(1);
  });

  it('4. 咒 × 骸翁 (名冊舊怨): Curse & Steal skills shatter 4 enemy Shield, extend weaken, and deal +3 piercing damage', () => {
    const party: TravelerId[] = ['ling', 'zhou', 'haiweng'];
    const travelers = buildTravelersRecord(party);
    const meta = createInitialMetaProgress();
    const combat = createCombatState(ENCOUNTERS.act2_cult_patrol, ENEMIES, party, meta, 2);
    combat.enemies[0] = { ...combat.enemies[0], shield: 6, ink: 40, maxInk: 40 };

    const siphon = TRAVELERS.zhou.skills.find((s) => s.id === 'zhou_crescent_siphon')!;
    const preview = previewSkillOutcome(
      siphon,
      travelers.zhou,
      combat,
      combat.enemies[0],
      party,
      travelers
    );
    expect(preview.synergyBonusLabel).toContain('名冊舊怨');

    const res = executePlayerSkill(
      combat,
      travelers,
      party,
      'zhou',
      siphon,
      combat.enemies[0].instanceId
    );
    const hitEnemy = res.combat.enemies[0];
    expect(hitEnemy.shield).toBe(0); // 4 broken before hit, remaining 2 absorbed by siphon
    expect(hitEnemy.weakenedTurns).toBeGreaterThanOrEqual(2);
    expect(hitEnemy.ink).toBe(preview.projectedTargetInk);
    expect(res.combat.synergyTriggeredThisTurn).toContain('zhou_haiweng');
  });

  it('5. 圓 × 守 (井脈同源): Shou catches spilled Ink (+3 Ink, +5 Shield) after Yuan high-cost burst', () => {
    const party: TravelerId[] = ['ling', 'yuan', 'shou'];
    const travelers = buildTravelersRecord(party, { yuan: 20 });
    const meta = createInitialMetaProgress();
    const combat = createCombatState(ENCOUNTERS.act2_wasteland_pack, ENEMIES, party, meta, 2);

    const surge = TRAVELERS.yuan.skills.find((s) => s.id === 'yuan_source_surge')!; // costInk 6
    const preview = previewSkillOutcome(
      surge,
      travelers.yuan,
      combat,
      combat.enemies[0],
      party,
      travelers
    );
    expect(preview.synergyBonusLabel).toContain('井脈同源');
    expect(preview.projectedInk).toBe(20 - 6 + 3); // 17 net Ink!
    expect(preview.estimatedShield).toBe(5);

    const res = executePlayerSkill(combat, travelers, party, 'yuan', surge);
    expect(res.travelers.yuan.ink).toBe(17);
    expect(res.travelers.yuan.shield).toBe(5);
    expect(res.combat.yuanBurstTriggeredThisTurn).toBe(true);
    expect(res.combat.synergyTriggeredThisTurn).toContain('yuan_shou');
  });
});

describe('Combat Mechanics: Feed Ink Pacification, Bell Stagger & Enemy Turn Cycling', () => {
  it('Feed Ink previews & executes peaceful Blank Beast pacification with gold_return and returned name', () => {
    const party: TravelerId[] = ['ling', 'yu', 'deng'];
    const travelers = buildTravelersRecord(party);
    const meta = createInitialMetaProgress();
    const combat = createCombatState(ENCOUNTERS.act1_wasteland_walkers, ENEMIES, party, meta, 1);

    // Pre-feed near threshold so one Feed Ink pacifies
    const target = {
      ...combat.enemies[0],
      fedProgress: Math.max(0, combat.enemies[0].fedThreshold - 10),
    };
    combat.enemies[0] = target;

    const preview = previewFeedInkOutcome(travelers.ling, target, combat);
    expect(preview.canFeed).toBe(true);
    expect(preview.willPacify).toBe(true);
    expect(preview.projectedTargetFed).toBe(target.fedThreshold);

    const res = executeFeedInk(combat, travelers, party, 'ling', target.instanceId);
    expect(res.pacifiedNow).toBe(true);
    expect(res.returnedName).toBeTruthy();
    expect(res.colorEvent).toBe('gold_return');
    expect(res.combat.enemies[0].pacified).toBe(true);
  });

  it('Bell staggers non-boss Blank Beasts so they skip their action during enemy turn', () => {
    const party: TravelerId[] = ['ling'];
    const travelers = buildTravelersRecord(party);
    const meta = createInitialMetaProgress();
    const combat = createCombatState(ENCOUNTERS.act1_wasteland_walkers, ENEMIES, party, meta, 1);
    combat.enemies = [combat.enemies[0]];

    const bellSkill = TRAVELERS.ling.skills.find((s) => s.id === 'ling_bell_call')!;
    const preview = previewSkillOutcome(bellSkill, travelers.ling, combat, combat.enemies[0]);
    expect(preview.willStagger).toBe(true);

    const afterBell = executePlayerSkill(
      combat,
      travelers,
      party,
      'ling',
      bellSkill,
      combat.enemies[0].instanceId
    );
    expect(afterBell.combat.phase).toBe('enemy_turn');
    expect(afterBell.combat.enemies[0].staggered).toBe(true);

    const lingInkBeforeEnemyTurn = afterBell.travelers.ling.ink;
    const afterEnemy = executeEnemyTurn(afterBell.combat, afterBell.travelers, party);
    expect(afterEnemy.combat.phase).toBe('player_turn');
    expect(afterEnemy.combat.turn).toBe(2);
    expect(afterEnemy.travelers.ling.ink).toBe(lingInkBeforeEnemyTurn); // Took 0 damage!
    expect(afterEnemy.combat.enemies[0].staggered).toBe(false);
    expect(afterEnemy.combat.bellRungThisTurn).toBe(false);
  });
});

describe('Camp Rest, Market Economy & All 4 Endings Eligibility', () => {
  it('Shou boosts camp rest healing and Tuo grants 25% market discount + name scroll return', () => {
    const withShou = buildTravelersRecord(['ling', 'shou', 'deng'], { ling: 10 });
    const withoutShou = buildTravelersRecord(['ling', 'yu', 'deng'], { ling: 10 });
    expect(calculateCampMendAmount(['ling', 'shou', 'deng'], withShou).totalAmount).toBeGreaterThan(
      calculateCampMendAmount(['ling', 'yu', 'deng'], withoutShou).totalAmount
    );

    const campState = buildMinimalGameState({
      activePartyIds: ['ling', 'tuo', 'deng'],
      travelers: buildTravelersRecord(['ling', 'tuo', 'deng'], { ling: 15 }),
      inkReserve: 30,
    });
    const campNode = campState.mapNodes.find((n) => n.type === 'camp')!;
    const restResult = performCampRest({ ...campState, currentNodeId: campNode.id });
    expect(restResult.rested).toBe(true);
    expect(restResult.nextState.travelers.ling.ink).toBeGreaterThan(15);

    const nameScroll = campState.marketItems.find((i) => i.category === 'name_scroll')!;
    const discounted = getEffectiveItemPrice(nameScroll, 1.0, ['ling', 'tuo']);
    const full = getEffectiveItemPrice(nameScroll, 1.0, ['ling', 'yu']);
    expect(discounted).toBeLessThan(full);

    const buyResult = purchaseMarketItem(campState, nameScroll.id);
    expect(buyResult.success).toBe(true);
    expect(buyResult.nextState.meta.returnedNames).toContain(nameScroll.effect.returnName);
  });

  it('evaluates exact unlock conditions for all 4 Endings (delivery, cult, companionship, faded)', () => {
    // 1. Standard Act 3 without Jiao quest -> delivery & cult available, companionship locked
    const act3Standard = buildMinimalGameState({
      act: 3,
      activePartyIds: ['ling', 'yu', 'deng'],
      travelers: buildTravelersRecord(['ling', 'yu', 'deng']),
      factions: { couriers: 3, cult: 0, merchants: 1, monks: 1 },
    });
    const evalStandard = evaluateAvailableEndings(act3Standard);
    expect(evalStandard.find((e) => e.endingId === 'delivery')?.available).toBe(true);
    expect(evalStandard.find((e) => e.endingId === 'cult')?.available).toBe(true);
    expect(evalStandard.find((e) => e.endingId === 'companionship')?.available).toBe(false);
    expect(evalStandard.find((e) => e.endingId === 'faded')?.available).toBe(false);

    // 2. Cult hostile (-5 standing, no pact) -> cult locked
    const act3AntiCult = buildMinimalGameState({
      act: 3,
      factions: { couriers: 4, cult: -5, merchants: 1, monks: 1 },
    });
    expect(
      evaluateAvailableEndings(act3AntiCult).find((e) => e.endingId === 'cult')?.available
    ).toBe(false);

    // 3. Jiao recruited + jiao_quest_complete -> Hidden Green Companionship Ending unlocked!
    const travelersWithJiao = buildTravelersRecord(['ling', 'deng', 'jiao']);
    travelersWithJiao.jiao.personalQuestStage = 2;
    const act3True = buildMinimalGameState({
      act: 3,
      activePartyIds: ['ling', 'deng', 'jiao'],
      travelers: travelersWithJiao,
      storyFlags: ['jiao_quest_complete'],
    });
    const evalTrue = evaluateAvailableEndings(act3True);
    expect(evalTrue.find((e) => e.endingId === 'companionship')?.available).toBe(true);
    expect(evalTrue.find((e) => e.endingId === 'companionship')?.recommended).toBe(true);

    // 4. All active party at 0 Ink -> Faded Ending available
    const allFaded = buildMinimalGameState({
      act: 2,
      activePartyIds: ['ling', 'yu', 'deng'],
      travelers: buildTravelersRecord(['ling', 'yu', 'deng'], { ling: 0, yu: 0, deng: 0 }),
    });
    expect(evaluateAvailableEndings(allFaded).find((e) => e.endingId === 'faded')?.available).toBe(
      true
    );
  });
});

describe('Roguelite Cycle N+1 Echo Inheritance & Narrative Continuity', () => {
  it('records fallen companions as previousFadedEchoes and injects them as Blank Beast echoes in Cycle 2', () => {
    const meta1 = createInitialMetaProgress();
    const fallenTravelers = buildTravelersRecord(['ling', 'yu', 'deng'], {
      ling: 0,
      yu: 0,
      deng: 0,
    });
    const runStats = {
      nodesVisited: 6,
      combatsWon: 2,
      beastsPacified: 1,
      beastsDefeated: 2,
      inkSpentTotal: 40,
      namesReturnedThisRun: ['淡水村'],
      patchesEarnedThisRun: [],
      hiddenNodesLit: 1,
    };

    const meta2: MetaProgress = finalizeCycleMeta(meta1, 'faded', runStats, fallenTravelers, 2);
    expect(meta2.cycleNumber).toBe(2);
    expect(meta2.returnedNames).toContain('淡水村');
    expect(meta2.unlockedEndings).toContain('faded');
    expect(meta2.previousFadedEchoes.length).toBeGreaterThan(0);

    // Cycle 2 encounter with allowEchoInjection spawns a previous-cycle faded echo!
    const cycle2Combat = createCombatState(
      ENCOUNTERS.act1_wasteland_walkers,
      ENEMIES,
      ['ling', 'yu', 'deng'],
      meta2,
      1,
      createEchoEnemyDefinition
    );
    const echoEnemy = cycle2Combat.enemies.find((e) => e.isPreviousCycleEcho);
    expect(echoEnemy).toBeDefined();
    expect(echoEnemy?.artId).toBe('faded_echo');

    // Cycle 2+ Prologue reflects meta-awareness & returned names / echoes
    const cycle1Beats = getPrologueBeatsForCycle(1, meta1);
    const cycle2Beats = getPrologueBeatsForCycle(2, meta2);
    expect(cycle1Beats).toEqual(PROLOGUE_BEATS);
    expect(cycle2Beats).not.toEqual(cycle1Beats);
    const cycle2Text = cycle2Beats.map((b) => b.text).join('\n');
    expect(cycle2Text).toContain('淡水村');
  });

  it('provides complete Nameless Letter stages (Acts 1–3) and 44 Traveler Epilogues (11 × 4)', () => {
    for (const act of [1, 2, 3] as StoryAct[]) {
      const stage = NAMELESS_LETTER_STAGES[act];
      expect(stage.act).toBe(act);
      expect(stage.lines.length).toBeGreaterThan(0);
      expect(stage.revealedTruthLines?.length ?? 0).toBeGreaterThan(0);
    }

    const endings: EndingId[] = ['delivery', 'cult', 'companionship', 'faded'];
    for (const def of TRAVELER_LIST) {
      for (const ending of endings) {
        expect(TRAVELER_EPILOGUES[def.id][ending].trim().length).toBeGreaterThan(10);
      }
    }
    expect(CAMP_DIALOGUES.length).toBeGreaterThan(0);
  });
});

describe('Save Export / Import Roundtrip & Settings Sanitization', () => {
  it('roundtrips full active run + meta + settings cleanly and rejects corrupted payloads', () => {
    const state = buildMinimalGameState({
      act: 2,
      day: 7,
      letterInk: 72,
      activePartyIds: ['ling', 'ying', 'deng'],
      travelers: buildTravelersRecord(['ling', 'ying', 'deng']),
      settings: {
        bgmVolume: 0.4,
        sfxVolume: 0.9,
        textSpeed: 'fast',
        reducedMotion: true,
      },
      meta: {
        ...createInitialMetaProgress(),
        cycleNumber: 3,
        returnedNames: ['淡水村', '渡船夫・老白'],
        unlockedEndings: ['delivery'],
      },
    });

    const exportedJson = JSON.stringify(buildSaveExportPayload(state));
    const imported = parseSaveImportPayload(exportedJson);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.payload.meta.cycleNumber).toBe(3);
      expect(imported.payload.meta.returnedNames).toEqual(['淡水村', '渡船夫・老白']);
      expect(imported.payload.settings).toEqual(state.settings);
      expect(imported.payload.activeRun?.act).toBe(2);
      expect(imported.payload.activeRun?.day).toBe(7);
      expect(imported.payload.activeRun?.activeSynergies.some((s) => s.id === 'ling_ying')).toBe(
        true
      );
    }

    // Invalid payloads are safely rejected
    expect(parseSaveImportPayload('').ok).toBe(false);
    expect(parseSaveImportPayload('{broken json').ok).toBe(false);
    expect(parseSaveImportPayload(JSON.stringify({ version: '1.0.0' })).ok).toBe(false);
    expect(
      parseSaveImportPayload(
        JSON.stringify({ version: '1.0.0', meta: { cycleNumber: 0 } })
      ).ok
    ).toBe(false);

    // Out-of-bounds settings clamp cleanly
    const clean = sanitizeUserSettings({
      bgmVolume: 99,
      sfxVolume: -5,
      textSpeed: 'invalid' as 'normal',
      reducedMotion: true,
    });
    expect(clean.bgmVolume).toBe(1);
    expect(clean.sfxVolume).toBe(0);
    expect(clean.textSpeed).toBe('normal');
    expect(clean.reducedMotion).toBe(true);
  });
});
