// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Tactical 3v3 Ink Combat Engine
// Owned exclusively by @gameplay.
// ============================================================================

import {
  ActiveColorEvent,
  CloakPatch,
  CombatActionBeat,
  CombatChoreographyKind,
  CombatEncounterDefinition,
  CombatEnemyState,
  CombatLogEntry,
  CombatRewards,
  CombatState,
  CombatVfxEvent,
  EnemyDefinition,
  EnemyIntent,
  FADING_STAGE_META,
  FadedEchoRecord,
  FadingStage,
  FeedInkPreview,
  MetaProgress,
  SkillDefinition,
  SkillPreviewResult,
  SoundCue,
  StoryAct,
  SynergyId,
  TravelerId,
  TravelerState,
} from '../types/game';
import {
  SYNERGY_DEFINITIONS,
  evaluateSkillSynergyModifiers,
  getActiveSynergyIds,
  getSynergyOpeningInkRecovery,
} from './synergies';

export type { FeedInkPreview };

export const DEFAULT_FEED_INK_AMOUNT = 6;

const RANGED_CASTER_IDS = new Set<TravelerId>(['yuan', 'haiweng', 'zhou']);

function classifyPlayerSkillChoreography(
  casterId: TravelerId,
  skill: SkillDefinition,
  pacifiedAny: boolean
): CombatChoreographyKind {
  if (pacifiedAny) return 'pacify_ascend';
  if (skill.type === 'bell') return 'bell_wave';
  if (skill.type === 'lantern') return 'lantern_flare';
  if (skill.type === 'curse' || skill.type === 'steal') return 'curse_siphon';
  if (skill.type === 'feed') return 'feed_ink';
  if (skill.type === 'guard' || skill.type === 'heal') return 'guard_mend';
  if (
    RANGED_CASTER_IDS.has(casterId) ||
    skill.icon === 'orb' ||
    (skill.icon === 'feather' && skill.targetType === 'all_enemies')
  ) {
    return 'ranged_orb';
  }
  return 'melee_slash';
}

function appendCombatBeat(
  existingBeats: CombatActionBeat[] | undefined,
  nextSeq: number,
  beat: Omit<CombatActionBeat, 'id' | 'seq'>
): { beats: CombatActionBeat[]; nextSeq: number } {
  const full: CombatActionBeat = {
    ...beat,
    id: `beat_${nextSeq}`,
    seq: nextSeq,
  };
  const merged = [...(existingBeats ?? []), full];
  return {
    beats: merged.length > 18 ? merged.slice(merged.length - 18) : merged,
    nextSeq: nextSeq + 1,
  };
}

const TRAVELER_NAMES: Record<TravelerId, string> = {
  ling: '鈴',
  yu: '羽',
  yuan: '圓',
  haiweng: '骸翁',
  tuo: '馱',
  ying: '影',
  shou: '守',
  deng: '燈',
  zhou: '咒',
  jiao: '角',
  zhong: '忠',
};

const FADING_RANK: Record<FadingStage, number> = {
  vivid: 0,
  pale: 1,
  missing: 2,
  outline: 3,
  white: 4,
};

export interface FadingModifiers {
  stage: FadingStage;
  damageMultiplier: number;
  evadeBonusChance: number;
  incomingDamageMultiplier: number;
  immuneToFadingPenalty: boolean;
  vulnerableToBellLantern: boolean;
  description: string;
}

export interface FadingStageTransition {
  travelerId: TravelerId;
  from: FadingStage;
  to: FadingStage;
}

export interface CombatActionResult {
  combat: CombatState;
  travelers: Record<TravelerId, TravelerState>;
  soundCues: SoundCue[];
  inkSpent: number;
  colorEvent?: ActiveColorEvent;
  fadingStageChanged?: FadingStageTransition[];
  error?: string;
}

export interface FeedInkResult extends CombatActionResult {
  pacifiedNow: boolean;
  returnedName?: string;
}

// ============================================================================
// Internal Runtime Cache for Enemy Intents & Rewards (with localStorage fallback)
// ============================================================================

interface CachedEncounterRuntime {
  victoryFlag?: string;
  victoryEventId?: string;
  enemyDefsByInstance: Record<string, EnemyDefinition>;
}

const encounterRuntimeCache = new Map<string, CachedEncounterRuntime>();
let uidCounter = 1;

function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function dedupeStrings(arr: string[]): string[] {
  return Array.from(new Set(arr));
}

function isEnemyActive(enemy: CombatEnemyState): boolean {
  return !enemy.defeated && !enemy.pacified;
}

function buildFallbackIntents(enemy: CombatEnemyState): EnemyIntent[] {
  const baseDmg = enemy.isBoss ? 10 : Math.max(5, Math.round(enemy.maxInk * 0.2));
  if (enemy.isBoss) {
    return [
      {
        type: 'drain_ink',
        label: '汲墨重壓',
        value: baseDmg,
        description: `吸取單名旅人 ${baseDmg} 點墨量並回復自身。`,
      },
      {
        type: 'summon_mist',
        label: '白霧瀰漫',
        value: Math.max(4, Math.round(baseDmg * 0.6)),
        targetAll: true,
        description: '以白霧隱去身形，並令全隊染上淡寒。',
      },
      {
        type: 'devour_name',
        label: '吞名巨口',
        value: baseDmg + 4,
        description: `鎖定目標猛烈吞噬 ${baseDmg + 4} 點墨量，可用鈴聲打斷！`,
      },
    ];
  }
  return [
    {
      type: 'drain_ink',
      label: '汲墨爪影',
      value: baseDmg,
      description: `奪取 ${baseDmg} 點墨量。`,
    },
    {
      type: 'heavy_blot',
      label: '空墨撲擊',
      value: baseDmg + 2,
      description: `造成 ${baseDmg + 2} 點墨損。`,
    },
  ];
}

function buildFallbackEchoEnemy(echo: FadedEchoRecord, act: StoryAct): EnemyDefinition {
  const scaledInk = 24 + act * 8;
  return {
    id: `echo_${echo.travelerId}_c${echo.cycleLost}`,
    name: `殘影・${echo.name}`,
    subtitle: `第 ${echo.cycleLost} 輪褪色的同行者`,
    artId: 'faded_echo',
    act,
    maxInk: scaledInk,
    isBlankBeast: true,
    startsConcealed: false,
    fedThreshold: 16 + act * 4,
    inkReward: 9 + act * 2,
    pacifyRewardName: `${echo.name}（第${echo.cycleLost}輪）`,
    lore: `第 ${echo.cycleLost} 輪旅途中於第 ${echo.actLost} 幕褪色成白的旅人殘影。「${echo.lastWords}」`,
    defeatText: `殘影無聲碎裂，紙面只餘一圈淺淺水漬。`,
    pacifyText: `溫熱的墨跡填回空缺的五官，「${echo.name}」似乎輕輕點了頭，含笑歸白。`,
    intents: [
      {
        type: 'drain_ink',
        label: '無聲伸手',
        value: 5 + act * 2,
        description: `渴望地汲取 ${5 + act * 2} 點墨量。`,
      },
      {
        type: 'conceal',
        label: '退入留白',
        value: 5,
        description: '身影漸淡隱入白紙，並獲得護盾。',
      },
      {
        type: 'heavy_blot',
        label: '遺忘呼喚',
        value: 7 + act * 2,
        description: `向旅人傾瀉 ${7 + act * 2} 點墨損。`,
      },
    ],
  };
}

// ============================================================================
// Four-Stage Fading Math (褪色五階：滿 / 淡 / 缺 / 輪 / 白)
// ============================================================================

export function getFadingStage(ink: number, maxInk: number): FadingStage {
  if (ink <= 0) return 'white';
  const safeMax = Math.max(1, maxInk);
  const ratio = ink / safeMax;
  if (ratio > 0.75) return 'vivid';
  if (ratio > 0.5) return 'pale';
  if (ratio > 0.25) return 'missing';
  return 'outline';
}

export function getFadingModifiers(
  stage: FadingStage,
  travelerId: TravelerId
): FadingModifiers {
  if (stage === 'white') {
    return {
      stage,
      damageMultiplier: 0,
      evadeBonusChance: 0,
      incomingDamageMultiplier: 1,
      immuneToFadingPenalty: travelerId === 'jiao',
      vulnerableToBellLantern: travelerId === 'jiao',
      description: '已徹底褪色成白，無法繼續戰鬥。',
    };
  }

  // 角 (Horned Faded): uniquely immune to fading penalties, sharpens near outline,
  // vulnerable to Bell/Lantern resonance (synergizing with 鈴 & 燈).
  if (travelerId === 'jiao') {
    return {
      stage,
      damageMultiplier: stage === 'outline' ? 1.18 : stage === 'missing' ? 1.08 : 1.0,
      evadeBonusChance: stage === 'outline' ? 0.18 : stage === 'missing' ? 0.1 : 0.05,
      incomingDamageMultiplier: 1.0,
      immuneToFadingPenalty: true,
      vulnerableToBellLantern: true,
      description:
        stage === 'outline'
          ? '角本就生於殘輪之中：免疫褪色減益，反而在殘輪時力道更凝（+18%），且與鈴燈共鳴。'
          : '角免疫褪色減益，但對鈴聲與燈火格外敏感（同隊共鳴時反獲振奮）。',
    };
  }

  // 圓 (Dragon Ink-Blood Mage): burning own ink-blood intensifies output at higher risk
  if (travelerId === 'yuan') {
    switch (stage) {
      case 'vivid':
        return {
          stage,
          damageMultiplier: 1.0,
          evadeBonusChance: 0,
          incomingDamageMultiplier: 1.0,
          immuneToFadingPenalty: false,
          vulnerableToBellLantern: false,
          description: '墨源血脈充盈，法術穩健。',
        };
      case 'pale':
        return {
          stage,
          damageMultiplier: 1.06,
          evadeBonusChance: 0.04,
          incomingDamageMultiplier: 1.06,
          immuneToFadingPenalty: false,
          vulnerableToBellLantern: false,
          description: '淡墨湧動：墨源血脈微燃，術法威力 +6%。',
        };
      case 'missing':
        return {
          stage,
          damageMultiplier: 1.12,
          evadeBonusChance: 0.08,
          incomingDamageMultiplier: 1.14,
          immuneToFadingPenalty: false,
          vulnerableToBellLantern: false,
          description: '缺顏灼墨：以自身褪色換取高傷（威力 +12%，受損 +14%）。',
        };
      case 'outline':
        return {
          stage,
          damageMultiplier: 1.22,
          evadeBonusChance: 0.14,
          incomingDamageMultiplier: 1.24,
          immuneToFadingPenalty: false,
          vulnerableToBellLantern: false,
          description: '殘輪燃盡：最後墨血傾瀉（威力 +22%，受損 +24%，閃避 +14%）。',
        };
    }
  }

  // Standard travelers
  switch (stage) {
    case 'vivid':
      return {
        stage,
        damageMultiplier: 1.0,
        evadeBonusChance: 0,
        incomingDamageMultiplier: 1.0,
        immuneToFadingPenalty: false,
        vulnerableToBellLantern: false,
        description: '濃墨飽滿，力道與心神皆處最佳狀態。',
      };
    case 'pale':
      return {
        stage,
        damageMultiplier: 0.94,
        evadeBonusChance: 0.05,
        incomingDamageMultiplier: 1.05,
        immuneToFadingPenalty: false,
        vulnerableToBellLantern: false,
        description: '淡墨微淺：輸出略降（-6%），身形稍輕（閃避 +5%）。',
      };
    case 'missing':
      return {
        stage,
        damageMultiplier: 0.85,
        evadeBonusChance: 0.11,
        incomingDamageMultiplier: 1.12,
        immuneToFadingPenalty: false,
        vulnerableToBellLantern: false,
        description: '五官漸隱：輸出下降（-15%）、受損略增，但較難被鎖定（閃避 +11%）。',
      };
    case 'outline':
      return {
        stage,
        damageMultiplier: 0.78,
        evadeBonusChance: 0.22,
        incomingDamageMultiplier: 1.2,
        immuneToFadingPenalty: false,
        vulnerableToBellLantern: false,
        description: '僅餘輪廓與雙眼：墨力微弱（-22%），瀕危間偶可遁入留白閃避（+22%）。',
      };
  }
}

// ============================================================================
// Combat Initialization (with Previous-Cycle Faded Echoes!)
// ============================================================================

export function createCombatState(
  encounter: CombatEncounterDefinition,
  enemiesData: Record<string, EnemyDefinition>,
  partyIds: TravelerId[],
  meta: MetaProgress,
  act: StoryAct,
  createEchoFn?: (echo: FadedEchoRecord, act: StoryAct) => EnemyDefinition
): CombatState {
  const enemyDefsByInstance: Record<string, EnemyDefinition> = {};
  const enemies: CombatEnemyState[] = [];
  const log: CombatLogEntry[] = [
    {
      id: nextUid('log'),
      turn: 1,
      text: `${encounter.title}——${encounter.description}`,
      tone: 'neutral',
    },
  ];

  encounter.enemyIds.forEach((defId, idx) => {
    const def = enemiesData[defId];
    if (!def) return;
    const instanceId = `${encounter.id}_${defId}_${idx}`;
    const firstIntent = def.intents[0] ?? {
      type: 'drain_ink',
      label: '汲墨',
      value: 6,
      description: '吸取旅人的墨量。',
    };
    enemyDefsByInstance[instanceId] = def;
    enemies.push({
      instanceId,
      definitionId: def.id,
      name: def.name,
      subtitle: def.subtitle,
      artId: def.artId,
      ink: def.maxInk,
      maxInk: def.maxInk,
      shield: 0,
      concealed: Boolean(def.startsConcealed),
      staggered: false,
      weakenedTurns: 0,
      fedProgress: 0,
      fedThreshold: def.fedThreshold,
      pacified: false,
      defeated: false,
      isBlankBeast: def.isBlankBeast,
      isBoss: def.isBoss,
      intentIndex: 0,
      currentIntent: firstIntent,
    });
  });

  // Roguelite Narrative Loop: inject a Previous-Cycle Faded Traveler Echo!
  if (
    encounter.allowEchoInjection &&
    !encounter.isBossEncounter &&
    meta.previousFadedEchoes.length > 0 &&
    enemies.length < 3
  ) {
    const matchingActEcho = meta.previousFadedEchoes.find((e) => e.actLost === act);
    const chosenEcho =
      matchingActEcho ??
      meta.previousFadedEchoes[(meta.cycleNumber + encounter.id.length) % meta.previousFadedEchoes.length];

    if (chosenEcho) {
      const echoDef = createEchoFn
        ? createEchoFn(chosenEcho, act)
        : buildFallbackEchoEnemy(chosenEcho, act);
      const echoInstanceId = `${encounter.id}_echo_${chosenEcho.travelerId}`;
      enemyDefsByInstance[echoInstanceId] = echoDef;

      enemies.push({
        instanceId: echoInstanceId,
        definitionId: echoDef.id,
        name: echoDef.name,
        subtitle: echoDef.subtitle,
        artId: 'faded_echo',
        ink: echoDef.maxInk,
        maxInk: echoDef.maxInk,
        shield: 0,
        concealed: Boolean(echoDef.startsConcealed),
        staggered: false,
        weakenedTurns: 0,
        fedProgress: 0,
        fedThreshold: echoDef.fedThreshold,
        pacified: false,
        defeated: false,
        isBlankBeast: true,
        isBoss: false,
        isPreviousCycleEcho: true,
        sourceTravelerId: chosenEcho.travelerId,
        intentIndex: 0,
        currentIntent: echoDef.intents[0] ?? {
          type: 'drain_ink',
          label: '無聲伸手',
          value: 6 + act * 2,
          description: '伸出空洞的輪廓，渴望曾經熟悉的墨跡。',
        },
      });

      log.push({
        id: nextUid('log'),
        turn: 1,
        text: `白霧深處浮現一道似曾相識的輪廓——那是第 ${chosenEcho.cycleLost} 輪褪色的「${chosenEcho.name}」！`,
        tone: 'fading',
      });
    }
  }

  // Fallback enemy if encounter had no valid enemy IDs (prevents softlock)
  if (enemies.length === 0) {
    const fallbackDef: EnemyDefinition = {
      id: 'fallback_walker',
      name: '無面行者',
      subtitle: '徘徊於白原邊緣的殘影',
      artId: 'faceless_walker',
      act,
      maxInk: 22 + act * 6,
      isBlankBeast: true,
      fedThreshold: 18,
      inkReward: 8,
      pacifyRewardName: '遺忘旅人',
      lore: '在白紙上漫無目的行走的褪色殘影。',
      defeatText: '殘影在墨風裡散開。',
      pacifyText: '吸飽溫熱的墨跡後，它安靜地化作一筆墨香散去。',
      intents: [
        {
          type: 'drain_ink',
          label: '汲墨',
          value: 5 + act * 2,
          description: `奪取 ${5 + act * 2} 點墨量。`,
        },
      ],
    };
    const instanceId = `${encounter.id}_fallback_0`;
    enemyDefsByInstance[instanceId] = fallbackDef;
    enemies.push({
      instanceId,
      definitionId: fallbackDef.id,
      name: fallbackDef.name,
      subtitle: fallbackDef.subtitle,
      artId: fallbackDef.artId,
      ink: fallbackDef.maxInk,
      maxInk: fallbackDef.maxInk,
      shield: 0,
      concealed: false,
      staggered: false,
      weakenedTurns: 0,
      fedProgress: 0,
      fedThreshold: fallbackDef.fedThreshold,
      pacified: false,
      defeated: false,
      isBlankBeast: true,
      intentIndex: 0,
      currentIntent: fallbackDef.intents[0],
    });
  }

  encounterRuntimeCache.set(encounter.id, {
    victoryFlag: encounter.victoryFlag,
    victoryEventId: encounter.victoryEventId,
    enemyDefsByInstance,
  });

  if (enemies.some((e) => e.concealed)) {
    log.push({
      id: nextUid('log'),
      turn: 1,
      text: '有敵影正「隱白」於紙面，常規攻擊減半；以燈光照明或鈴聲可逼出真身！',
      tone: 'warning',
    });
  }

  const activeSynergies = getActiveSynergyIds(partyIds);
  if (activeSynergies.length > 0) {
    const names = activeSynergies
      .map((id) => `${SYNERGY_DEFINITIONS[id].subtitle}「${SYNERGY_DEFINITIONS[id].name}」`)
      .join('、');
    log.push({
      id: nextUid('log'),
      turn: 1,
      text: `隊伍羈絆共鳴就緒：${names}。`,
      tone: 'mercy',
    });
  }

  return {
    encounterId: encounter.id,
    title: encounter.title,
    description: encounter.description,
    isBoss: Boolean(encounter.isBossEncounter),
    turn: 1,
    phase: 'player_turn',
    activeTravelerIndex: 0,
    actedTravelerIds: [],
    enemies,
    log,
    recentVfx: [],
    actionBeats: [],
    nextBeatSeq: 1,
    activeSynergies,
    bellRungThisTurn: false,
    yingBellSynergyCharged: false,
    lanternLitThisTurn: false,
    jiaoLanternSynergyCharged: false,
    yuanBurstTriggeredThisTurn: false,
    synergyTriggeredThisTurn: [],
  };
}

/**
 * Applies battle-opening companion synergies (e.g. 鈴×忠「老信使步調」+2 Ink to living squad).
 */
export function applyCombatStartSynergies(
  combat: CombatState,
  travelers: Record<TravelerId, TravelerState>,
  activePartyIds: TravelerId[]
): {
  combat: CombatState;
  travelers: Record<TravelerId, TravelerState>;
  soundCues: SoundCue[];
} {
  const activeSynergies = getActiveSynergyIds(activePartyIds, travelers);
  const opening = getSynergyOpeningInkRecovery(activePartyIds, travelers);
  if (opening.amount <= 0) {
    return {
      combat: { ...combat, activeSynergies },
      travelers,
      soundCues: [],
    };
  }

  const nextTravelers: Record<TravelerId, TravelerState> = { ...travelers };
  const now = Date.now();
  const vfx: CombatVfxEvent[] = [...combat.recentVfx];
  let anyRecovered = false;

  for (const id of activePartyIds) {
    const t = nextTravelers[id];
    if (!t || t.ink <= 0) continue;
    const nextInk = clamp(t.ink + opening.amount, 0, t.maxInk);
    if (nextInk > t.ink) anyRecovered = true;
    nextTravelers[id] = {
      ...t,
      ink: nextInk,
    };
    vfx.push({
      id: nextUid('vfx'),
      kind: 'heal',
      targetSide: 'ally',
      targetId: id,
      value: opening.amount,
      timestamp: now,
    });
  }

  const nextTriggered: SynergyId[] = opening.synergyId
    ? (dedupeStrings([...(combat.synergyTriggeredThisTurn ?? []), opening.synergyId]) as SynergyId[])
    : (combat.synergyTriggeredThisTurn ?? []);

  return {
    combat: {
      ...combat,
      activeSynergies,
      synergyTriggeredThisTurn: nextTriggered,
      recentVfx: vfx,
      log: opening.logText
        ? appendLog(combat.log, combat.turn, opening.logText, 'mercy')
        : combat.log,
    },
    travelers: nextTravelers,
    soundCues: anyRecovered ? ['ink_mend'] : [],
  };
}

// ============================================================================
// Pre-Cast Skill & Feed-Ink Preview (Three-in-One Ink Economy Warning!)
// ============================================================================

function computePredictedEnemyHit(
  caster: TravelerState,
  enemy: CombatEnemyState,
  skill: SkillDefinition,
  damageMultiplierFromSynergy: number,
  armorBreakShield: number,
  extraFlatDamage: number
): {
  totalDamage: number;
  projectedInk: number;
  willRevealConcealed: boolean;
  willStagger: boolean;
  willPacify: boolean;
  projectedFed: number;
} {
  const preStage = getFadingStage(caster.ink, caster.maxInk);
  const casterMods = getFadingModifiers(preStage, caster.id);
  const effects = skill.effects;

  const willRevealByLantern = Boolean(
    enemy.concealed && (effects.revealConcealed || skill.type === 'lantern')
  );
  const willRevealByBell = Boolean(
    enemy.concealed && enemy.isBlankBeast && (effects.staggerBlankBeast || skill.type === 'bell')
  );
  const willRevealConcealed = willRevealByLantern || willRevealByBell;

  let willStagger = false;
  if ((effects.staggerBlankBeast || skill.type === 'bell') && enemy.isBlankBeast) {
    if (!enemy.isBoss) {
      willStagger = true;
    } else {
      willStagger =
        enemy.currentIntent.type === 'devour_name' ||
        enemy.currentIntent.type === 'ritual' ||
        enemy.currentIntent.type === 'conceal';
    }
  }

  let workingShield = Math.max(0, enemy.shield - armorBreakShield);
  let workingInk = enemy.ink;
  let totalDamage = 0;

  const simHit = (
    rawAmount: number,
    options?: { ignoreConceal?: boolean; bonusIfRevealed?: boolean }
  ) => {
    let dmg = Math.max(
      1,
      Math.round(rawAmount * casterMods.damageMultiplier * damageMultiplierFromSynergy) +
        caster.inspiredBonus
    );
    if (caster.cursedTurns > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.85));
    }
    const stillConcealed = enemy.concealed && !willRevealConcealed;
    if (stillConcealed && !options?.ignoreConceal) {
      dmg = Math.max(1, Math.floor(dmg * 0.5));
    } else if (options?.bonusIfRevealed) {
      dmg = Math.round(dmg * 1.3);
    }

    let remaining = dmg;
    if (workingShield > 0) {
      const absorbed = Math.min(workingShield, remaining);
      workingShield -= absorbed;
      remaining -= absorbed;
    }
    workingInk = Math.max(0, workingInk - remaining);
    totalDamage += remaining;
  };

  if (effects.damage && effects.damage > 0) {
    simHit(effects.damage, {
      ignoreConceal: Boolean(
        effects.revealConcealed || skill.type === 'lantern' || skill.type === 'bell'
      ),
      bonusIfRevealed: willRevealByLantern,
    });
  }

  if (effects.stealInk && effects.stealInk > 0 && workingInk > 0) {
    simHit(effects.stealInk, { ignoreConceal: true });
  }

  if (extraFlatDamage > 0 && workingInk > 0) {
    const pierced = Math.min(workingInk, extraFlatDamage);
    workingInk = Math.max(0, workingInk - pierced);
    totalDamage += pierced;
  }

  let projectedFed = enemy.fedProgress;
  let willPacify = false;
  if (effects.feedAmount && effects.feedAmount > 0 && enemy.fedThreshold > 0 && workingInk > 0) {
    const feedGain = effects.feedAmount + caster.inspiredBonus;
    projectedFed = Math.min(enemy.fedThreshold, enemy.fedProgress + feedGain);
    willPacify = projectedFed >= enemy.fedThreshold;
  }

  return {
    totalDamage,
    projectedInk: workingInk,
    willRevealConcealed,
    willStagger,
    willPacify,
    projectedFed,
  };
}

export function previewSkillOutcome(
  skill: SkillDefinition,
  caster: TravelerState,
  combat?: CombatState,
  targetEnemy?: CombatEnemyState,
  partyIds?: TravelerId[],
  travelers?: Record<TravelerId, TravelerState>
): SkillPreviewResult {
  const currentStage = getFadingStage(caster.ink, caster.maxInk);
  const synergyMods = evaluateSkillSynergyModifiers(caster.id, skill, combat, partyIds, travelers);
  const inkCost = synergyMods.effectiveInkCost;
  const rawPostCastInk = Math.max(0, caster.ink - inkCost);
  const projectedInk =
    caster.ink >= inkCost && synergyMods.yuanShouRecoverInk > 0
      ? clamp(rawPostCastInk + synergyMods.yuanShouRecoverInk, 0, caster.maxInk)
      : rawPostCastInk;
  const projectedStage = getFadingStage(projectedInk, caster.maxInk);
  const willDeepenFade = FADING_RANK[projectedStage] > FADING_RANK[currentStage];
  const willFadeToWhite = projectedStage === 'white' && currentStage !== 'white';

  if (caster.ink <= 0) {
    return {
      canCast: false,
      reason: '此旅人已徹底歸白，無法行動。',
      casterId: caster.id,
      inkCost,
      currentInk: caster.ink,
      projectedInk: 0,
      currentStage,
      projectedStage: 'white',
      willDeepenFade: false,
      willFadeToWhite: false,
      synergyBonusLabel: synergyMods.synergyBonusLabel,
    };
  }

  if (combat) {
    if (combat.phase !== 'player_turn') {
      return {
        canCast: false,
        reason: '目前非旅人行動回合。',
        casterId: caster.id,
        inkCost,
        currentInk: caster.ink,
        projectedInk,
        currentStage,
        projectedStage,
        willDeepenFade,
        willFadeToWhite,
        synergyBonusLabel: synergyMods.synergyBonusLabel,
      };
    }
    if (combat.actedTravelerIds.includes(caster.id)) {
      return {
        canCast: false,
        reason: '本回合已行動完畢。',
        casterId: caster.id,
        inkCost,
        currentInk: caster.ink,
        projectedInk,
        currentStage,
        projectedStage,
        willDeepenFade,
        willFadeToWhite,
        synergyBonusLabel: synergyMods.synergyBonusLabel,
      };
    }
  }

  if (inkCost > 0 && caster.ink < inkCost) {
    return {
      canCast: false,
      reason: `墨量不足（需 ${inkCost} 墨，目前僅餘 ${caster.ink} 墨）`,
      casterId: caster.id,
      inkCost,
      currentInk: caster.ink,
      projectedInk: caster.ink,
      currentStage,
      projectedStage: currentStage,
      willDeepenFade: false,
      willFadeToWhite: false,
      synergyBonusLabel: synergyMods.synergyBonusLabel,
    };
  }

  let warningText: string | undefined;
  if (willFadeToWhite) {
    warningText = '⚠ 危險：將燃盡最後殘墨，施放後立即進入「白」階倒下！';
  } else if (willDeepenFade) {
    warningText = `⚠ 施放後進入「${FADING_STAGE_META[projectedStage].char}」階段（墨量 ${caster.ink} → ${projectedInk}）`;
  }

  // Compute tactical target prediction fields
  let estimatedDamageMin: number | undefined;
  let estimatedDamageMax: number | undefined;
  let willStagger = false;
  let willRevealConcealed = false;
  let willPacify = false;
  let projectedTargetInk: number | undefined;
  let projectedTargetFed: number | undefined;

  const activeEnemies = combat ? combat.enemies.filter(isEnemyActive) : [];
  const candidateTargets: CombatEnemyState[] =
    skill.targetType === 'all_enemies'
      ? activeEnemies
      : skill.targetType === 'single_enemy'
        ? targetEnemy && isEnemyActive(targetEnemy)
          ? [targetEnemy]
          : activeEnemies[0]
            ? [activeEnemies[0]]
            : []
        : [];

  if (candidateTargets.length > 0) {
    const preds = candidateTargets.map((enemy) =>
      computePredictedEnemyHit(
        caster,
        enemy,
        skill,
        synergyMods.damageMultiplier,
        synergyMods.armorBreakShield,
        synergyMods.extraFlatDamage
      )
    );
    const hasDamagePotential =
      (skill.effects.damage ?? 0) > 0 ||
      (skill.effects.stealInk ?? 0) > 0 ||
      synergyMods.extraFlatDamage > 0;
    if (hasDamagePotential) {
      estimatedDamageMin = Math.min(...preds.map((p) => p.totalDamage));
      estimatedDamageMax = Math.max(...preds.map((p) => p.totalDamage));
    }
    willStagger = preds.some((p) => p.willStagger);
    willRevealConcealed = preds.some((p) => p.willRevealConcealed);
    willPacify = preds.some((p) => p.willPacify);

    const primaryIdx = targetEnemy
      ? Math.max(0, candidateTargets.findIndex((e) => e.instanceId === targetEnemy.instanceId))
      : 0;
    projectedTargetInk = preds[primaryIdx]?.projectedInk;
    projectedTargetFed = preds[primaryIdx]?.projectedFed;
  } else if (skill.effects.revealConcealed && activeEnemies.some((e) => e.concealed)) {
    willRevealConcealed = true;
  }

  const estimatedHealInk =
    skill.effects.healInk && skill.effects.healInk > 0
      ? Math.max(1, Math.round(skill.effects.healInk + caster.inspiredBonus * 0.5))
      : synergyMods.yuanShouRecoverInk > 0
        ? synergyMods.yuanShouRecoverInk
        : undefined;

  const estimatedShield =
    (skill.effects.shield ?? 0) + synergyMods.yuanShouShield > 0
      ? (skill.effects.shield ?? 0) + synergyMods.yuanShouShield
      : undefined;

  return {
    canCast: true,
    casterId: caster.id,
    inkCost,
    currentInk: caster.ink,
    projectedInk,
    currentStage,
    projectedStage,
    willDeepenFade,
    willFadeToWhite,
    warningText,
    estimatedDamageMin,
    estimatedDamageMax,
    estimatedHealInk,
    estimatedShield,
    willStagger,
    willRevealConcealed,
    willPacify,
    projectedTargetInk,
    projectedTargetFed,
    synergyBonusLabel: synergyMods.synergyBonusLabel,
  };
}

export function previewFeedInkOutcome(
  caster: TravelerState,
  target: CombatEnemyState,
  combat?: CombatState,
  amount: number = DEFAULT_FEED_INK_AMOUNT
): FeedInkPreview {
  const currentStage = getFadingStage(caster.ink, caster.maxInk);

  if (target.fedThreshold <= 0) {
    return {
      canFeed: false,
      reason: `${target.name}無法以餵墨度化。`,
      inkCost: 0,
      projectedInk: caster.ink,
      projectedStage: currentStage,
      willDeepenFade: false,
      feedGain: 0,
      willPacify: false,
      projectedTargetInk: target.ink,
      projectedTargetFed: target.fedProgress,
    };
  }

  if (!isEnemyActive(target)) {
    return {
      canFeed: false,
      reason: '目標已離場或已度化。',
      inkCost: 0,
      projectedInk: caster.ink,
      projectedStage: currentStage,
      willDeepenFade: false,
      feedGain: 0,
      willPacify: false,
      projectedTargetInk: target.ink,
      projectedTargetFed: target.fedProgress,
    };
  }

  if (combat && (combat.phase !== 'player_turn' || combat.actedTravelerIds.includes(caster.id))) {
    return {
      canFeed: false,
      reason: '目前無法行動。',
      inkCost: 0,
      projectedInk: caster.ink,
      projectedStage: currentStage,
      willDeepenFade: false,
      feedGain: 0,
      willPacify: false,
      projectedTargetInk: target.ink,
      projectedTargetFed: target.fedProgress,
    };
  }

  if (caster.ink <= 1) {
    return {
      canFeed: false,
      reason: '自身僅餘 1 滴殘墨，無法再分墨餵予空白獸。',
      inkCost: 0,
      projectedInk: caster.ink,
      projectedStage: currentStage,
      willDeepenFade: false,
      feedGain: 0,
      willPacify: false,
      projectedTargetInk: target.ink,
      projectedTargetFed: target.fedProgress,
    };
  }

  const inkCost = Math.min(amount, caster.ink - 1);
  const projectedInk = caster.ink - inkCost;
  const projectedStage = getFadingStage(projectedInk, caster.maxInk);
  const willDeepenFade = FADING_RANK[projectedStage] > FADING_RANK[currentStage];
  const affinityBonus =
    caster.id === 'ling' || caster.id === 'shou' || caster.id === 'jiao' ? 3 : 0;
  const feedGain = inkCost * 2 + affinityBonus + caster.inspiredBonus;
  const projectedTargetFed = Math.min(target.fedThreshold, target.fedProgress + feedGain);
  const willPacify = projectedTargetFed >= target.fedThreshold;

  const warningText = willDeepenFade
    ? `⚠ 餵墨後進入「${FADING_STAGE_META[projectedStage].char}」階段（墨量 ${caster.ink} → ${projectedInk}）`
    : undefined;

  return {
    canFeed: true,
    inkCost,
    projectedInk,
    projectedStage,
    willDeepenFade,
    feedGain,
    willPacify,
    projectedTargetInk: target.ink,
    projectedTargetFed,
    warningText,
  };
}

// ============================================================================
// Rewards & Turn Lifecycle Helpers
// ============================================================================

function buildCombatRewards(combat: CombatState): CombatRewards {
  const runtime = encounterRuntimeCache.get(combat.encounterId);
  let inkGained = 0;
  const returnedNames: string[] = [];
  const patchesEarned: CloakPatch[] = [];
  let pacifiedCount = 0;
  let defeatedCount = 0;

  for (const enemy of combat.enemies) {
    const def = runtime?.enemyDefsByInstance[enemy.instanceId];
    const baseInk = def ? def.inkReward : enemy.isBoss ? 18 : Math.max(6, Math.round(enemy.maxInk * 0.3));

    if (enemy.pacified) {
      pacifiedCount += 1;
      inkGained += Math.max(4, Math.round(baseInk * 0.85));
      const rewardName =
        def?.pacifyRewardName ??
        (enemy.isPreviousCycleEcho ? enemy.name.replace(/^殘影・/, '') : `${enemy.name}的殘名`);
      if (rewardName) returnedNames.push(rewardName);
      if (def?.pacifyPatch) {
        patchesEarned.push(def.pacifyPatch);
      }
    } else if (enemy.defeated) {
      defeatedCount += 1;
      inkGained += baseInk;
    }
  }

  const dedupedNames = dedupeStrings(returnedNames);
  let summaryText = '';
  if (pacifiedCount > 0 && defeatedCount === 0) {
    summaryText = `以溫墨度化全數空白獸，喚回 ${dedupedNames.length} 個遺忘的名字，墨紙重歸清朗。`;
  } else if (pacifiedCount > 0) {
    summaryText = `平息阻途之影，度化 ${pacifiedCount} 隻空白獸並收回 ${inkGained} 滴墨跡。`;
  } else {
    summaryText = `擊散阻途敵影，自殘墨中凝聚回 ${inkGained} 滴可用之墨。`;
  }

  return {
    inkGained,
    returnedNames: dedupedNames,
    patchesEarned,
    pacifiedCount,
    defeatedCount,
    summaryText,
    victoryFlag: runtime?.victoryFlag,
    followUpEventId: runtime?.victoryEventId,
  };
}

function appendLog(
  logs: CombatLogEntry[],
  turn: number,
  text: string,
  tone: CombatLogEntry['tone'] = 'neutral'
): CombatLogEntry[] {
  const next = [...logs, { id: nextUid('log'), turn, text, tone }];
  return next.length > 30 ? next.slice(next.length - 30) : next;
}

export function advanceOrEndPlayerTurn(
  combat: CombatState,
  travelers: Record<TravelerId, TravelerState>,
  activePartyIds: TravelerId[]
): CombatState {
  // 1. Victory check always comes first
  const allEnemiesDone = combat.enemies.every((e) => !isEnemyActive(e));
  if (allEnemiesDone) {
    const rewards = combat.rewards ?? buildCombatRewards(combat);
    return {
      ...combat,
      phase: 'victory',
      rewards,
      log: appendLog(combat.log, combat.turn, rewards.summaryText, rewards.pacifiedCount > 0 ? 'gold' : 'action'),
    };
  }

  // 2. Defeat check (all active party members faded to white)
  const livingPartyIds = activePartyIds.filter((id) => (travelers[id]?.ink ?? 0) > 0);
  if (livingPartyIds.length === 0) {
    return {
      ...combat,
      phase: 'defeat',
      log: appendLog(
        combat.log,
        combat.turn,
        '小隊全體褪色歸白，輪廓散入無邊紙面……',
        'fading'
      ),
    };
  }

  // 3. Find next living traveler who has not acted this turn
  const nextIndex = activePartyIds.findIndex(
    (id) => (travelers[id]?.ink ?? 0) > 0 && !combat.actedTravelerIds.includes(id)
  );

  if (nextIndex !== -1) {
    return {
      ...combat,
      phase: 'player_turn',
      activeTravelerIndex: nextIndex,
    };
  }

  // 4. All living travelers have acted -> hand over to enemy turn
  return {
    ...combat,
    phase: 'enemy_turn',
  };
}

// ============================================================================
// Player Skill Execution
// ============================================================================

export function executePlayerSkill(
  combat: CombatState,
  travelers: Record<TravelerId, TravelerState>,
  activePartyIds: TravelerId[],
  casterId: TravelerId,
  skill: SkillDefinition,
  targetId?: string
): CombatActionResult {
  const caster = travelers[casterId];
  if (!caster) {
    return {
      combat,
      travelers,
      soundCues: [],
      inkSpent: 0,
      error: '找不到施法旅人。',
    };
  }

  const synergyMods = evaluateSkillSynergyModifiers(
    casterId,
    skill,
    combat,
    activePartyIds,
    travelers
  );
  const preview = previewSkillOutcome(skill, caster, combat, undefined, activePartyIds, travelers);
  if (!preview.canCast) {
    return {
      combat,
      travelers,
      soundCues: [],
      inkSpent: 0,
      error: preview.reason ?? '無法施放此技能。',
    };
  }

  const nextTravelers: Record<TravelerId, TravelerState> = { ...travelers };
  let nextEnemies: CombatEnemyState[] = combat.enemies.map((e) => ({ ...e }));
  let log = [...combat.log];
  const vfx: CombatVfxEvent[] = [];
  const soundCues: SoundCue[] = [];
  const fadingStageChanged: FadingStageTransition[] = [];
  let colorEvent: ActiveColorEvent | undefined;
  const now = Date.now();

  const casterName = TRAVELER_NAMES[casterId];
  const preStage = getFadingStage(caster.ink, caster.maxInk);
  const casterMods = getFadingModifiers(preStage, casterId);

  // Spend caster's Ink (Three-in-One Ink Economy + Synergy Cost Discounts)
  const inkSpent = preview.inkCost;
  const rawPostCastInk = Math.max(0, caster.ink - inkSpent);
  const postCastInk =
    synergyMods.yuanShouRecoverInk > 0 && nextTravelers.shou?.ink > 0
      ? clamp(rawPostCastInk + synergyMods.yuanShouRecoverInk, 0, caster.maxInk)
      : rawPostCastInk;
  const postStage = getFadingStage(postCastInk, caster.maxInk);
  const inspiredBonus = caster.inspiredBonus;

  nextTravelers[casterId] = {
    ...caster,
    ink: postCastInk,
    shield:
      synergyMods.yuanShouShield > 0 && nextTravelers.shou?.ink > 0
        ? caster.shield + synergyMods.yuanShouShield
        : caster.shield,
    inspiredBonus: 0, // Consume inspire bonus on action
    fadedCount: postCastInk === 0 && caster.ink > 0 ? caster.fadedCount + 1 : caster.fadedCount,
  };

  if (inkSpent > 0) {
    soundCues.push('ink_spend');
  }
  if (postStage !== preStage) {
    fadingStageChanged.push({ travelerId: casterId, from: preStage, to: postStage });
  }

  // Helper to deal ink damage to an enemy (respecting shield, concealment, fading, curse, synergy)
  const applyDamageToEnemy = (
    enemy: CombatEnemyState,
    rawAmount: number,
    options?: { ignoreConceal?: boolean; bonusIfRevealed?: boolean }
  ): { enemy: CombatEnemyState; inkDamage: number; wasConcealedReduced: boolean } => {
    let dmg = Math.max(
      1,
      Math.round(rawAmount * casterMods.damageMultiplier * synergyMods.damageMultiplier) +
        inspiredBonus
    );
    if (caster.cursedTurns > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.85));
    }
    let wasConcealedReduced = false;
    if (enemy.concealed && !options?.ignoreConceal) {
      dmg = Math.max(1, Math.floor(dmg * 0.5));
      wasConcealedReduced = true;
    } else if (options?.bonusIfRevealed) {
      dmg = Math.round(dmg * 1.3);
    }

    let shield = enemy.shield;
    let remaining = dmg;
    if (shield > 0) {
      const absorbed = Math.min(shield, remaining);
      shield -= absorbed;
      remaining -= absorbed;
    }

    const nextInk = Math.max(0, enemy.ink - remaining);
    const defeated = nextInk <= 0;

    return {
      enemy: {
        ...enemy,
        shield,
        ink: nextInk,
        defeated,
      },
      inkDamage: remaining,
      wasConcealedReduced,
    };
  };

  // Resolve target lists cleanly (never fail on stale/missing targetId)
  const activeEnemyList = nextEnemies.filter(isEnemyActive);
  const pickSingleEnemy = (): CombatEnemyState | undefined => {
    if (targetId) {
      const explicit = nextEnemies.find((e) => e.instanceId === targetId && isEnemyActive(e));
      if (explicit) return explicit;
    }
    return activeEnemyList[0];
  };

  const livingPartyIds = activePartyIds.filter((id) => nextTravelers[id].ink > 0);
  const pickSingleAlly = (): TravelerId => {
    if (targetId && activePartyIds.includes(targetId as TravelerId)) {
      const tId = targetId as TravelerId;
      if (nextTravelers[tId].ink > 0) return tId;
    }
    // Default to living party member with lowest ink percentage
    let lowest = livingPartyIds[0] ?? casterId;
    let lowestRatio = Infinity;
    for (const id of livingPartyIds) {
      const t = nextTravelers[id];
      const ratio = t.ink / Math.max(1, t.maxInk);
      if (ratio < lowestRatio) {
        lowestRatio = ratio;
        lowest = id;
      }
    }
    return lowest;
  };

  const effects = skill.effects;

  // Primary skill audio cue
  switch (skill.type) {
    case 'bell':
      soundCues.push('bell');
      break;
    case 'lantern':
      soundCues.push('lantern');
      break;
    case 'curse':
    case 'steal':
      soundCues.push('curse');
      break;
    case 'heal':
    case 'feed':
      soundCues.push('ink_mend');
      break;
    default:
      soundCues.push('brush');
      break;
  }

  const preEnemyDoneSet = new Set(
    combat.enemies.filter((e) => e.defeated || e.pacified).map((e) => e.instanceId)
  );
  let resolvedBeatTargets: string[] = [];
  let resolvedBeatTargetSide: CombatActionBeat['targetSide'] = 'enemy';

  // ---- ENEMY-TARGETED SKILLS ----
  if (skill.targetType === 'single_enemy' || skill.targetType === 'all_enemies') {
    const targets =
      skill.targetType === 'all_enemies'
        ? activeEnemyList
        : (() => {
            const one = pickSingleEnemy();
            return one ? [one] : [];
          })();
    resolvedBeatTargets = targets.map((t) => t.instanceId);
    resolvedBeatTargetSide = skill.targetType === 'all_enemies' ? 'all_enemies' : 'enemy';

    const targetIdSet = new Set(targets.map((t) => t.instanceId));
    let totalStolenInk = 0;

    nextEnemies = nextEnemies.map((enemy) => {
      if (!targetIdSet.has(enemy.instanceId)) return enemy;
      let updated = { ...enemy };
      const notes: string[] = [];

      // Lantern reveal strips concealment BEFORE damage!
      let revealedJustNow = false;
      if ((effects.revealConcealed || skill.type === 'lantern') && updated.concealed) {
        updated.concealed = false;
        updated.weakenedTurns = Math.max(updated.weakenedTurns, 2);
        revealedJustNow = true;
        notes.push('燈火破除「隱白」，弱點顯露');
        vfx.push({
          id: nextUid('vfx'),
          kind: 'lantern',
          targetSide: 'enemy',
          targetId: updated.instanceId,
          timestamp: now,
        });
      }

      // Bell stagger & dispel on Blank Beasts ("fear of being called by name")
      if (effects.staggerBlankBeast || skill.type === 'bell') {
        if (updated.isBlankBeast) {
          if (updated.concealed) {
            updated.concealed = false;
            notes.push('鈴聲震出隱白之影');
          }
          if (!updated.isBoss) {
            updated.staggered = true;
            notes.push('聞鈴驚懼，下回合無法行動');
          } else {
            const interruptible =
              updated.currentIntent.type === 'devour_name' ||
              updated.currentIntent.type === 'ritual' ||
              updated.currentIntent.type === 'conceal';
            if (interruptible) {
              updated.staggered = true;
              notes.push('鈴聲打斷首領蓄勢');
            } else {
              updated.weakenedTurns = Math.max(updated.weakenedTurns, 2);
              notes.push('鈴聲震懾首領（削弱 2 回合）');
            }
          }
        } else {
          updated.weakenedTurns = Math.max(updated.weakenedTurns, 1);
          notes.push('清鈴擾亂敵勢');
        }
        vfx.push({
          id: nextUid('vfx'),
          kind: 'bell',
          targetSide: 'enemy',
          targetId: updated.instanceId,
          timestamp: now,
        });
      }

      // Synergy: 咒 × 骸翁 (名冊舊怨) — break enemy shield before damage + extra weaken
      if (synergyMods.armorBreakShield > 0 && updated.shield > 0) {
        const broken = Math.min(updated.shield, synergyMods.armorBreakShield);
        updated.shield -= broken;
        notes.push(`名冊舊怨破盾 -${broken}`);
      }

      // Weaken / Curse debuff
      if (effects.applyWeaken && effects.applyWeaken > 0) {
        const totalWeaken = effects.applyWeaken + synergyMods.extraWeakenTurns;
        updated.weakenedTurns = Math.max(updated.weakenedTurns, totalWeaken);
        notes.push(`墨勢削弱 ${totalWeaken} 回合`);
        vfx.push({
          id: nextUid('vfx'),
          kind: 'curse',
          targetSide: 'enemy',
          targetId: updated.instanceId,
          timestamp: now,
        });
      } else if (synergyMods.extraWeakenTurns > 0) {
        updated.weakenedTurns = Math.max(updated.weakenedTurns, synergyMods.extraWeakenTurns + 1);
        notes.push(`名冊舊怨削弱 ${updated.weakenedTurns} 回合`);
      }

      // Direct damage
      if (effects.damage && effects.damage > 0) {
        const hit = applyDamageToEnemy(updated, effects.damage, {
          ignoreConceal: Boolean(effects.revealConcealed || skill.type === 'lantern' || skill.type === 'bell'),
          bonusIfRevealed: revealedJustNow,
        });
        updated = hit.enemy;
        notes.push(
          hit.wasConcealedReduced
            ? `隱白減傷，造成 ${hit.inkDamage} 墨損`
            : `造成 ${hit.inkDamage} 墨損`
        );
        vfx.push({
          id: nextUid('vfx'),
          kind: skill.type === 'curse' ? 'curse' : 'slash',
          targetSide: 'enemy',
          targetId: updated.instanceId,
          value: hit.inkDamage,
          timestamp: now,
        });
        soundCues.push('hit');
      }

      // Steal Ink (咒's signature)
      if (effects.stealInk && effects.stealInk > 0 && isEnemyActive(updated)) {
        const hit = applyDamageToEnemy(updated, effects.stealInk, { ignoreConceal: true });
        updated = hit.enemy;
        const gained = Math.max(2, Math.min(effects.stealInk, hit.inkDamage));
        totalStolenInk += gained;
        notes.push(`竊取 ${gained} 滴墨`);
        vfx.push({
          id: nextUid('vfx'),
          kind: 'curse',
          targetSide: 'enemy',
          targetId: updated.instanceId,
          value: gained,
          timestamp: now,
        });
      }

      // Synergy: 咒 × 骸翁 (名冊舊怨) — armor-piercing extra ink damage
      if (synergyMods.extraFlatDamage > 0 && isEnemyActive(updated)) {
        const pierced = Math.min(updated.ink, synergyMods.extraFlatDamage);
        updated = {
          ...updated,
          ink: Math.max(0, updated.ink - pierced),
          defeated: updated.ink - pierced <= 0,
        };
        notes.push(`舊怨破防 +${pierced} 墨損`);
        vfx.push({
          id: nextUid('vfx'),
          kind: 'curse',
          targetSide: 'enemy',
          targetId: updated.instanceId,
          value: pierced,
          timestamp: now,
        });
      }

      // Skill-based Feed Ink (if a skill grants feedAmount)
      if (effects.feedAmount && effects.feedAmount > 0 && updated.fedThreshold > 0 && isEnemyActive(updated)) {
        const feedGain = effects.feedAmount + inspiredBonus;
        updated.fedProgress = Math.min(updated.fedThreshold, updated.fedProgress + feedGain);
        updated.concealed = false;
        updated.weakenedTurns = Math.max(updated.weakenedTurns, 1);
        vfx.push({
          id: nextUid('vfx'),
          kind: 'feed',
          targetSide: 'enemy',
          targetId: updated.instanceId,
          value: feedGain,
          timestamp: now,
        });
        if (updated.fedProgress >= updated.fedThreshold) {
          updated.pacified = true;
          colorEvent = 'gold_return';
          notes.push('溫墨滿盈，已和平度化！');
          vfx.push({
            id: nextUid('vfx'),
            kind: 'pacify',
            targetSide: 'enemy',
            targetId: updated.instanceId,
            timestamp: now,
          });
        } else {
          notes.push(`度化進度 +${feedGain}（${updated.fedProgress}/${updated.fedThreshold}）`);
        }
      }

      if (updated.defeated) {
        notes.push('敵影已散');
      }

      log = appendLog(
        log,
        combat.turn,
        `${casterName}施展「${skill.name}」於${updated.name}：${notes.join('，')}。`,
        updated.pacified ? 'gold' : 'action'
      );

      return updated;
    });

    // Apply stolen ink back to caster (if still alive or revived by steal)
    if (totalStolenInk > 0 && nextTravelers[casterId].ink > 0) {
      const cur = nextTravelers[casterId];
      nextTravelers[casterId] = {
        ...cur,
        ink: clamp(cur.ink + totalStolenInk, 0, cur.maxInk),
      };
      vfx.push({
        id: nextUid('vfx'),
        kind: 'heal',
        targetSide: 'ally',
        targetId: casterId,
        value: totalStolenInk,
        timestamp: now,
      });
      soundCues.push('ink_mend');
    }

    // Secondary self/ally perks on offensive skills (e.g., 羽's evasive strike, 鈴's inspiring chime)
    if (effects.shield && effects.shield > 0 && nextTravelers[casterId].ink > 0) {
      nextTravelers[casterId] = {
        ...nextTravelers[casterId],
        shield: nextTravelers[casterId].shield + effects.shield,
      };
      vfx.push({
        id: nextUid('vfx'),
        kind: 'shield',
        targetSide: 'ally',
        targetId: casterId,
        value: effects.shield,
        timestamp: now,
      });
    }
    if (effects.applyEvade && effects.applyEvade > 0 && nextTravelers[casterId].ink > 0) {
      nextTravelers[casterId] = {
        ...nextTravelers[casterId],
        evadeTurns: Math.max(nextTravelers[casterId].evadeTurns, effects.applyEvade),
      };
    }
    if (effects.inspireBonus && effects.inspireBonus > 0) {
      for (const allyId of activePartyIds) {
        if (nextTravelers[allyId].ink > 0) {
          nextTravelers[allyId] = {
            ...nextTravelers[allyId],
            inspiredBonus: nextTravelers[allyId].inspiredBonus + effects.inspireBonus,
          };
        }
      }
      log = appendLog(
        log,
        combat.turn,
        `${casterName}的餘韻振奮全隊（下次行動威力 +${effects.inspireBonus}）。`,
        'mercy'
      );
    }
    if (effects.healInk && effects.healInk > 0 && nextTravelers[casterId].ink > 0) {
      const healVal = Math.max(1, Math.round(effects.healInk));
      nextTravelers[casterId] = {
        ...nextTravelers[casterId],
        ink: clamp(nextTravelers[casterId].ink + healVal, 0, nextTravelers[casterId].maxInk),
      };
      vfx.push({
        id: nextUid('vfx'),
        kind: 'heal',
        targetSide: 'ally',
        targetId: casterId,
        value: healVal,
        timestamp: now,
      });
    }
  } else {
    // ---- ALLY / SELF-TARGETED SKILLS ----
    const allyTargets: TravelerId[] =
      skill.targetType === 'self'
        ? [casterId]
        : skill.targetType === 'all_allies'
          ? activePartyIds.filter((id) => nextTravelers[id].ink > 0)
          : [pickSingleAlly()];
    resolvedBeatTargets = [...allyTargets];
    resolvedBeatTargetSide =
      skill.targetType === 'self'
        ? 'self'
        : skill.targetType === 'all_allies'
          ? 'all_allies'
          : 'ally';

    const summaryParts: string[] = [];

    for (const allyId of allyTargets) {
      const ally = nextTravelers[allyId];
      if (!ally || ally.ink <= 0) continue;

      let nextInk = ally.ink;
      let nextShield = ally.shield;
      let nextEvade = ally.evadeTurns;
      let nextInspired = ally.inspiredBonus;
      let nextCursed = ally.cursedTurns;

      if (effects.healInk && effects.healInk > 0) {
        const healAmt = Math.max(1, Math.round(effects.healInk + inspiredBonus * 0.5));
        nextInk = clamp(nextInk + healAmt, 0, ally.maxInk);
        vfx.push({
          id: nextUid('vfx'),
          kind: 'heal',
          targetSide: 'ally',
          targetId: allyId,
          value: healAmt,
          timestamp: now,
        });
        if (!summaryParts.includes(`補墨 +${healAmt}`)) summaryParts.push(`補墨 +${healAmt}`);
      }

      if (effects.shield && effects.shield > 0) {
        const shieldAmt = Math.max(1, Math.round(effects.shield));
        nextShield += shieldAmt;
        vfx.push({
          id: nextUid('vfx'),
          kind: 'shield',
          targetSide: 'ally',
          targetId: allyId,
          value: shieldAmt,
          timestamp: now,
        });
        if (!summaryParts.includes(`護盾 +${shieldAmt}`)) summaryParts.push(`護盾 +${shieldAmt}`);
      }

      if (effects.applyEvade && effects.applyEvade > 0) {
        nextEvade = Math.max(nextEvade, effects.applyEvade);
        if (!summaryParts.includes(`閃避 ${effects.applyEvade} 回合`)) {
          summaryParts.push(`閃避 ${effects.applyEvade} 回合`);
        }
      }

      if (effects.inspireBonus && effects.inspireBonus > 0) {
        nextInspired += effects.inspireBonus;
        if (!summaryParts.includes(`振奮 +${effects.inspireBonus}`)) {
          summaryParts.push(`振奮 +${effects.inspireBonus}`);
        }
      }

      if (effects.cleanse && nextCursed > 0) {
        nextCursed = 0;
        if (!summaryParts.includes('淨化詛咒')) summaryParts.push('淨化詛咒');
      }

      nextTravelers[allyId] = {
        ...ally,
        ink: nextInk,
        shield: nextShield,
        evadeTurns: nextEvade,
        inspiredBonus: nextInspired,
        cursedTurns: nextCursed,
      };
    }

    // Ally-targeted lantern/bell can STILL reveal concealed enemies!
    if (effects.revealConcealed) {
      let revealedAny = false;
      nextEnemies = nextEnemies.map((e) => {
        if (isEnemyActive(e) && e.concealed) {
          revealedAny = true;
          vfx.push({
            id: nextUid('vfx'),
            kind: 'lantern',
            targetSide: 'enemy',
            targetId: e.instanceId,
            timestamp: now,
          });
          return { ...e, concealed: false, weakenedTurns: Math.max(e.weakenedTurns, 1) };
        }
        return e;
      });
      if (revealedAny) summaryParts.push('照出隱白敵影');
    }

    const targetDesc =
      skill.targetType === 'all_allies'
        ? '全隊'
        : skill.targetType === 'self'
          ? '自身'
          : TRAVELER_NAMES[allyTargets[0] ?? casterId];

    log = appendLog(
      log,
      combat.turn,
      `${casterName}施展「${skill.name}」（${targetDesc}）：${summaryParts.join('、') || '穩住陣腳'}。`,
      'mercy'
    );
  }

  // ---- SIGNATURE SYNERGY: 燈 × 角 (唯耳聽見) & 角 Resonance with Bell/Lantern ----
  if (
    (skill.type === 'bell' || skill.type === 'lantern' || effects.resonanceWithJiao) &&
    casterId !== 'jiao' &&
    activePartyIds.includes('jiao') &&
    nextTravelers.jiao.ink > 0
  ) {
    const jiao = nextTravelers.jiao;
    if (synergyMods.dengJiaoProtectAndBuff) {
      // 燈 × 角（唯耳聽見）：免扣墨，反而獲 +6 墨護與 +6 振奮！
      nextTravelers.jiao = {
        ...jiao,
        shield: jiao.shield + 6,
        inspiredBonus: jiao.inspiredBonus + 6,
      };
      vfx.push({
        id: nextUid('vfx'),
        kind: 'lantern',
        targetSide: 'ally',
        targetId: 'jiao',
        value: 6,
        timestamp: now,
      });
      vfx.push({
        id: nextUid('vfx'),
        kind: 'shield',
        targetSide: 'ally',
        targetId: 'jiao',
        value: 6,
        timestamp: now,
      });
      log = appendLog(
        log,
        combat.turn,
        '【共鳴・唯耳聽見】燈火微爆的暖聲照亮全場，角未受光灼，反而獲得 +6 墨護與下擊振奮 +6！',
        'mercy'
      );
    } else {
      const flinchCost = jiao.ink > 2 ? 1 : 0;
      const resonanceBoost = effects.resonanceWithJiao ? 6 : 4;
      nextTravelers.jiao = {
        ...jiao,
        ink: jiao.ink - flinchCost,
        inspiredBonus: jiao.inspiredBonus + resonanceBoost,
      };
      vfx.push({
        id: nextUid('vfx'),
        kind: skill.type === 'lantern' ? 'lantern' : 'bell',
        targetSide: 'ally',
        targetId: 'jiao',
        timestamp: now,
      });
      log = appendLog(
        log,
        combat.turn,
        `${skill.type === 'lantern' ? '燈光' : '鈴聲'}掠過「角」的輪廓，他微顫一瞬${flinchCost > 0 ? '（-1 墨）' : ''}，殘存記憶被喚醒（振奮 +${resonanceBoost}）！`,
        'mercy'
      );
    }
  }

  // ---- SYNERGY LOGS & VFX: 鈴×影 (救命之鈴) & 圓×守 (井脈同源) ----
  if (synergyMods.triggersYingBellCharge) {
    vfx.push({
      id: nextUid('vfx'),
      kind: 'bell',
      targetSide: 'ally',
      targetId: 'ying',
      timestamp: now,
    });
    log = appendLog(
      log,
      combat.turn,
      '【共鳴・救命之鈴】鈴聲震盪荒原記憶，影下一次攻擊耗墨 -1 且傷害 +30%！',
      'mercy'
    );
  } else if (synergyMods.consumesYingBellCharge) {
    log = appendLog(
      log,
      combat.turn,
      '【共鳴・救命之鈴】影順著鈴音揮出疾斬（耗墨 -1・傷害 +30%）！',
      'mercy'
    );
  }

  if (synergyMods.yuanShouRecoverInk > 0 && nextTravelers.shou?.ink > 0) {
    vfx.push({
      id: nextUid('vfx'),
      kind: 'heal',
      targetSide: 'ally',
      targetId: 'yuan',
      value: synergyMods.yuanShouRecoverInk,
      timestamp: now,
    });
    vfx.push({
      id: nextUid('vfx'),
      kind: 'shield',
      targetSide: 'ally',
      targetId: 'yuan',
      value: synergyMods.yuanShouShield,
      timestamp: now,
    });
    soundCues.push('ink_mend');
    log = appendLog(
      log,
      combat.turn,
      `【共鳴・井脈同源】守掌心托起圓溢散之墨，為其補回 +${synergyMods.yuanShouRecoverInk} 墨並疊加 +${synergyMods.yuanShouShield} 護盾！`,
      'mercy'
    );
  }

  // Warn in combat log if caster deepened fading stage
  if (postStage !== preStage && FADING_RANK[postStage] > FADING_RANK[preStage]) {
    log = appendLog(
      log,
      combat.turn,
      postStage === 'white'
        ? `${casterName}燃盡最後墨跡，化作白紙倒下……`
        : `${casterName}的墨色褪入「${FADING_STAGE_META[postStage].char}」階段。`,
      'fading'
    );
  }

  const nextTriggeredSynergies: SynergyId[] = synergyMods.triggeredSynergyId
    ? (dedupeStrings([
        ...(combat.synergyTriggeredThisTurn ?? []),
        synergyMods.triggeredSynergyId,
      ]) as SynergyId[])
    : (combat.synergyTriggeredThisTurn ?? []);

  const nextYingCharged = synergyMods.triggersYingBellCharge
    ? true
    : synergyMods.consumesYingBellCharge
      ? false
      : Boolean(combat.yingBellSynergyCharged);

  const nextJiaoCharged = synergyMods.dengJiaoProtectAndBuff
    ? true
    : synergyMods.consumesJiaoLanternCharge
      ? false
      : Boolean(combat.jiaoLanternSynergyCharged);

  const newlyDefeatedEnemies = nextEnemies
    .filter((e) => e.defeated && !preEnemyDoneSet.has(e.instanceId))
    .map((e) => e.instanceId);
  const newlyPacifiedEnemies = nextEnemies
    .filter((e) => e.pacified && !preEnemyDoneSet.has(e.instanceId))
    .map((e) => e.instanceId);

  const skillDmgSum = vfx
    .filter((ev) => ev.timestamp === now && (ev.kind === 'slash' || ev.kind === 'curse'))
    .reduce((acc, ev) => acc + (ev.value ?? 0), 0);
  const skillHealSum = vfx
    .filter((ev) => ev.timestamp === now && ev.kind === 'heal')
    .reduce((acc, ev) => acc + (ev.value ?? 0), 0);
  const skillShieldSum = vfx
    .filter((ev) => ev.timestamp === now && ev.kind === 'shield')
    .reduce((acc, ev) => acc + (ev.value ?? 0), 0);

  const appendedPlayerBeat = appendCombatBeat(combat.actionBeats, combat.nextBeatSeq ?? 1, {
    actorSide: 'ally',
    actorId: casterId,
    targetSide: resolvedBeatTargetSide,
    targetIds: resolvedBeatTargets,
    choreography: classifyPlayerSkillChoreography(
      casterId,
      skill,
      newlyPacifiedEnemies.length > 0
    ),
    label: skill.name,
    totalDamage: skillDmgSum > 0 ? skillDmgSum : undefined,
    shieldGain: skillShieldSum > 0 ? skillShieldSum : undefined,
    inkHeal: skillHealSum > 0 ? skillHealSum : undefined,
    defeatedTargetIds: newlyDefeatedEnemies.length > 0 ? newlyDefeatedEnemies : undefined,
    pacifiedTargetIds: newlyPacifiedEnemies.length > 0 ? newlyPacifiedEnemies : undefined,
    sacredGold: colorEvent === 'gold_return',
    timestamp: now,
  });

  const updatedCombat: CombatState = {
    ...combat,
    enemies: nextEnemies,
    actedTravelerIds: dedupeStrings([...combat.actedTravelerIds, casterId]) as TravelerId[],
    log,
    recentVfx: vfx,
    actionBeats: appendedPlayerBeat.beats,
    nextBeatSeq: appendedPlayerBeat.nextSeq,
    activeSynergies: getActiveSynergyIds(activePartyIds, nextTravelers),
    bellRungThisTurn:
      Boolean(combat.bellRungThisTurn) || skill.type === 'bell' || Boolean(effects.staggerBlankBeast),
    yingBellSynergyCharged: nextYingCharged,
    lanternLitThisTurn:
      Boolean(combat.lanternLitThisTurn) ||
      skill.type === 'lantern' ||
      Boolean(effects.revealConcealed),
    jiaoLanternSynergyCharged: nextJiaoCharged,
    yuanBurstTriggeredThisTurn:
      Boolean(combat.yuanBurstTriggeredThisTurn) ||
      (synergyMods.yuanShouRecoverInk > 0 && nextTravelers.shou?.ink > 0),
    synergyTriggeredThisTurn: nextTriggeredSynergies,
  };

  const finalized = advanceOrEndPlayerTurn(updatedCombat, nextTravelers, activePartyIds);

  return {
    combat: finalized,
    travelers: nextTravelers,
    soundCues,
    inkSpent,
    colorEvent,
    fadingStageChanged: fadingStageChanged.length > 0 ? fadingStageChanged : undefined,
  };
}

// ============================================================================
// Peaceful Mercy Mechanic: Feed Ink (餵墨度化)
// ============================================================================

export function executeFeedInk(
  combat: CombatState,
  travelers: Record<TravelerId, TravelerState>,
  activePartyIds: TravelerId[],
  casterId: TravelerId,
  targetEnemyInstanceId: string,
  amount: number = DEFAULT_FEED_INK_AMOUNT
): FeedInkResult {
  const caster = travelers[casterId];
  const target = combat.enemies.find((e) => e.instanceId === targetEnemyInstanceId);

  if (!caster || !target) {
    return {
      combat,
      travelers,
      soundCues: [],
      inkSpent: 0,
      pacifiedNow: false,
      error: '找不到餵墨對象。',
    };
  }

  const preview = previewFeedInkOutcome(caster, target, combat, amount);
  if (!preview.canFeed) {
    return {
      combat: {
        ...combat,
        log: appendLog(combat.log, combat.turn, preview.reason ?? '無法餵墨。', 'warning'),
      },
      travelers,
      soundCues: [],
      inkSpent: 0,
      pacifiedNow: false,
      error: preview.reason,
    };
  }

  const now = Date.now();
  const casterName = TRAVELER_NAMES[casterId];
  const preStage = getFadingStage(caster.ink, caster.maxInk);
  const nextInk = caster.ink - preview.inkCost;
  const postStage = getFadingStage(nextInk, caster.maxInk);

  const nextTravelers: Record<TravelerId, TravelerState> = {
    ...travelers,
    [casterId]: {
      ...caster,
      ink: nextInk,
      inspiredBonus: 0,
    },
  };

  let pacifiedNow = false;
  let returnedName: string | undefined;
  const soundCues: SoundCue[] = ['ink_spend', 'ink_mend'];
  const vfx: CombatVfxEvent[] = [
    {
      id: nextUid('vfx'),
      kind: 'feed',
      targetSide: 'enemy',
      targetId: target.instanceId,
      value: preview.feedGain,
      timestamp: now,
    },
  ];
  let log = [...combat.log];

  const runtime = encounterRuntimeCache.get(combat.encounterId);
  const enemyDef = runtime?.enemyDefsByInstance[target.instanceId];

  const nextEnemies = combat.enemies.map((enemy) => {
    if (enemy.instanceId !== targetEnemyInstanceId) return enemy;
    const newProgress = Math.min(enemy.fedThreshold, enemy.fedProgress + preview.feedGain);
    const becamePacified = newProgress >= enemy.fedThreshold;

    if (becamePacified) {
      pacifiedNow = true;
      returnedName =
        enemyDef?.pacifyRewardName ??
        (enemy.isPreviousCycleEcho
          ? enemy.name.replace(/^殘影・/, '')
          : `${enemy.name}的殘名`);
      soundCues.push('bell');
      vfx.push({
        id: nextUid('vfx'),
        kind: 'pacify',
        targetSide: 'enemy',
        targetId: enemy.instanceId,
        timestamp: now,
      });

      const flavor =
        enemyDef?.pacifyText ??
        `${enemy.name}吸飽了溫熱的墨跡，五官短暫重現微笑，化作歸名「${returnedName}」散入紙間。`;

      log = appendLog(
        log,
        combat.turn,
        enemy.isBlankBeast
          ? `${casterName}分出 ${preview.inkCost} 滴身墨度化${enemy.name}——${flavor}`
          : `${casterName}誠心分予 ${preview.inkCost} 滴身墨予${enemy.name}——${flavor}`,
        'gold'
      );
    } else {
      log = appendLog(
        log,
        combat.turn,
        enemy.isBlankBeast
          ? `${casterName}將 ${preview.inkCost} 滴墨滴向${enemy.name}（度化 ${newProgress}/${enemy.fedThreshold}），空白獸的躁動稍稍平息。`
          : `${casterName}將 ${preview.inkCost} 滴溫墨遞向${enemy.name}（感化 ${newProgress}/${enemy.fedThreshold}），對方的攻勢略微動搖。`,
        'mercy'
      );
    }

    return {
      ...enemy,
      concealed: false,
      weakenedTurns: Math.max(enemy.weakenedTurns, 1),
      fedProgress: newProgress,
      pacified: becamePacified,
    };
  });

  if (postStage !== preStage && FADING_RANK[postStage] > FADING_RANK[preStage]) {
    log = appendLog(
      log,
      combat.turn,
      `${casterName}因分墨度化，身形褪入「${FADING_STAGE_META[postStage].char}」階。`,
      'fading'
    );
  }

  const feedBeat = appendCombatBeat(combat.actionBeats, combat.nextBeatSeq ?? 1, {
    actorSide: 'ally',
    actorId: casterId,
    targetSide: 'enemy',
    targetIds: [targetEnemyInstanceId],
    choreography: pacifiedNow ? 'pacify_ascend' : 'feed_ink',
    label: pacifiedNow ? '度化歸名' : '分墨餵養',
    inkHeal: preview.inkCost,
    pacifiedTargetIds: pacifiedNow ? [targetEnemyInstanceId] : undefined,
    sacredGold: pacifiedNow,
    timestamp: now,
  });

  const updatedCombat: CombatState = {
    ...combat,
    enemies: nextEnemies,
    actedTravelerIds: dedupeStrings([...combat.actedTravelerIds, casterId]) as TravelerId[],
    log,
    recentVfx: vfx,
    actionBeats: feedBeat.beats,
    nextBeatSeq: feedBeat.nextSeq,
  };

  const finalized = advanceOrEndPlayerTurn(updatedCombat, nextTravelers, activePartyIds);

  return {
    combat: finalized,
    travelers: nextTravelers,
    soundCues,
    inkSpent: preview.inkCost,
    pacifiedNow,
    returnedName,
    colorEvent: pacifiedNow ? 'gold_return' : undefined,
    fadingStageChanged:
      postStage !== preStage ? [{ travelerId: casterId, from: preStage, to: postStage }] : undefined,
  };
}

// ============================================================================
// Skip / Steady Ink (Zero-Softlock Safeguard: 凝墨守神)
// ============================================================================

export function skipTravelerTurn(
  combat: CombatState,
  travelers: Record<TravelerId, TravelerState>,
  activePartyIds: TravelerId[],
  travelerId: TravelerId
): CombatActionResult {
  if (combat.phase !== 'player_turn' || combat.actedTravelerIds.includes(travelerId)) {
    return { combat, travelers, soundCues: [], inkSpent: 0 };
  }

  const t = travelers[travelerId];
  if (!t || t.ink <= 0) {
    const advanced = advanceOrEndPlayerTurn(combat, travelers, activePartyIds);
    return { combat: advanced, travelers, soundCues: [], inkSpent: 0 };
  }

  const recovered = Math.min(3, t.maxInk - t.ink);
  const nextTravelers: Record<TravelerId, TravelerState> = {
    ...travelers,
    [travelerId]: {
      ...t,
      ink: clamp(t.ink + 3, 0, t.maxInk),
      shield: t.shield + 3,
    },
  };

  const now = Date.now();
  const vfx: CombatVfxEvent[] = [
    {
      id: nextUid('vfx'),
      kind: 'shield',
      targetSide: 'ally',
      targetId: travelerId,
      value: 3,
      timestamp: now,
    },
  ];

  const log = appendLog(
    combat.log,
    combat.turn,
    `${TRAVELER_NAMES[travelerId]}收斂心神、凝墨守勢（${recovered > 0 ? `回墨 +${recovered}、` : ''}護盾 +3）。`,
    'neutral'
  );

  const skipBeat = appendCombatBeat(combat.actionBeats, combat.nextBeatSeq ?? 1, {
    actorSide: 'ally',
    actorId: travelerId,
    targetSide: 'self',
    targetIds: [travelerId],
    choreography: 'guard_mend',
    label: '凝墨守勢',
    shieldGain: 3,
    inkHeal: recovered > 0 ? recovered : undefined,
    timestamp: now,
  });

  const updatedCombat: CombatState = {
    ...combat,
    actedTravelerIds: dedupeStrings([...combat.actedTravelerIds, travelerId]) as TravelerId[],
    log,
    recentVfx: vfx,
    actionBeats: skipBeat.beats,
    nextBeatSeq: skipBeat.nextSeq,
  };

  return {
    combat: advanceOrEndPlayerTurn(updatedCombat, nextTravelers, activePartyIds),
    travelers: nextTravelers,
    soundCues: ['ink_mend'],
    inkSpent: 0,
  };
}

// ============================================================================
// Enemy Turn AI & Intent Cycling
// ============================================================================

export function executeEnemyTurn(
  combat: CombatState,
  travelers: Record<TravelerId, TravelerState>,
  activePartyIds: TravelerId[]
): CombatActionResult {
  if (combat.phase !== 'enemy_turn') {
    return { combat, travelers, soundCues: [], inkSpent: 0 };
  }

  const nextTravelers: Record<TravelerId, TravelerState> = { ...travelers };
  let log = [...combat.log];
  const vfx: CombatVfxEvent[] = [];
  const soundCues: SoundCue[] = [];
  const fadingStageChanged: FadingStageTransition[] = [];
  const now = Date.now();
  const runtime = encounterRuntimeCache.get(combat.encounterId);
  let actionBeats = [...(combat.actionBeats ?? [])];
  let nextBeatSeq = combat.nextBeatSeq ?? 1;
  let currentBeatEvaded: string[] = [];

  const chooseTarget = (seedNum: number): TravelerId | null => {
    const living = activePartyIds.filter((id) => (nextTravelers[id]?.ink ?? 0) > 0);
    if (living.length === 0) return null;

    // Guarding allies (馱 / 守 / shielded) naturally draw aggro!
    const shielded = living.filter((id) => nextTravelers[id].shield > 0);
    if (shielded.length > 0) {
      return shielded[seedNum % shielded.length];
    }

    // Prefer healthier allies first slightly so low-ink outline units aren't unfairly sniped every turn
    const nonOutline = living.filter(
      (id) => getFadingStage(nextTravelers[id].ink, nextTravelers[id].maxInk) !== 'outline'
    );
    const pool = nonOutline.length > 0 && seedNum % 3 !== 0 ? nonOutline : living;
    return pool[seedNum % pool.length];
  };

  const applyHitToAlly = (
    allyId: TravelerId,
    rawDmg: number,
    enemyName: string,
    intentLabel: string,
    extraOptions?: { curseTurns?: number; unshieldedExtraDrain?: number }
  ): number => {
    const ally = nextTravelers[allyId];
    if (!ally || ally.ink <= 0) return 0;

    const allyName = TRAVELER_NAMES[allyId];
    const preStage = getFadingStage(ally.ink, ally.maxInk);
    const mods = getFadingModifiers(preStage, allyId);

    // 1. Guaranteed evade status (羽's dodge)
    if (ally.evadeTurns > 0) {
      log = appendLog(
        log,
        combat.turn,
        `${allyName}身形輕閃，靈巧避開了${enemyName}的「${intentLabel}」！`,
        'mercy'
      );
      soundCues.push('brush');
      currentBeatEvaded.push(allyId);
      return 0;
    }

    // 2. Desperation outline evasion chance (deterministic hash per turn+ally so predictable & fair)
    if (mods.evadeBonusChance > 0) {
      const roll = ((combat.turn * 37 + ally.ink * 13 + rawDmg * 7) % 100) / 100;
      if (roll < mods.evadeBonusChance) {
        log = appendLog(
          log,
          combat.turn,
          `${allyName}身形淡入白紙，竟擦身閃過${enemyName}的「${intentLabel}」！`,
          'mercy'
        );
        soundCues.push('brush');
        currentBeatEvaded.push(allyId);
        return 0;
      }
    }

    const scaledDmg = Math.max(1, Math.round(rawDmg * mods.incomingDamageMultiplier));
    let shield = ally.shield;
    let remaining = scaledDmg;
    const hadShield = shield > 0;

    if (shield > 0) {
      const absorbed = Math.min(shield, remaining);
      shield -= absorbed;
      remaining -= absorbed;
    }

    if (!hadShield && extraOptions?.unshieldedExtraDrain) {
      remaining += extraOptions.unshieldedExtraDrain;
    }

    const nextInk = Math.max(0, ally.ink - remaining);
    const postStage = getFadingStage(nextInk, ally.maxInk);
    const nextCursed = extraOptions?.curseTurns
      ? Math.max(ally.cursedTurns, extraOptions.curseTurns)
      : ally.cursedTurns;

    nextTravelers[allyId] = {
      ...ally,
      ink: nextInk,
      shield,
      cursedTurns: nextCursed,
      fadedCount: nextInk === 0 && ally.ink > 0 ? ally.fadedCount + 1 : ally.fadedCount,
    };

    if (remaining > 0) {
      soundCues.push('hit');
      vfx.push({
        id: nextUid('vfx'),
        kind: extraOptions?.curseTurns ? 'curse' : 'hurt',
        targetSide: 'ally',
        targetId: allyId,
        value: remaining,
        timestamp: now,
      });
      log = appendLog(
        log,
        combat.turn,
        `${enemyName}施展「${intentLabel}」，${allyName}損失 ${remaining} 墨${extraOptions?.curseTurns ? '並染上墨咒' : ''}。`,
        postStage === 'outline' || postStage === 'white' ? 'fading' : 'warning'
      );
    } else {
      soundCues.push('brush');
      vfx.push({
        id: nextUid('vfx'),
        kind: 'shield',
        targetSide: 'ally',
        targetId: allyId,
        timestamp: now,
      });
      log = appendLog(
        log,
        combat.turn,
        `${allyName}的護盾完全擋下了${enemyName}的「${intentLabel}」！`,
        'neutral'
      );
    }

    if (postStage !== preStage) {
      fadingStageChanged.push({ travelerId: allyId, from: preStage, to: postStage });
      if (postStage === 'white') {
        log = appendLog(
          log,
          combat.turn,
          `${allyName}的墨跡散盡，化作白紙輪廓倒下！`,
          'fading'
        );
      } else if (FADING_RANK[postStage] > FADING_RANK[preStage]) {
        log = appendLog(
          log,
          combat.turn,
          `${allyName}褪入「${FADING_STAGE_META[postStage].char}」階。`,
          'fading'
        );
      }
    }

    return remaining;
  };

  let nextEnemies = combat.enemies.map((enemy, eIdx) => {
    if (!isEnemyActive(enemy)) return enemy;

    // Reset enemy's previous shield at start of its own action
    let updated: CombatEnemyState = { ...enemy, shield: 0 };
    const enemyDef = runtime?.enemyDefsByInstance[enemy.instanceId];
    const intents = enemyDef?.intents && enemyDef.intents.length > 0
      ? enemyDef.intents
      : buildFallbackIntents(enemy);
    const intent = updated.currentIntent;

    // Advance intent helper
    const cycleIntent = (e: CombatEnemyState): CombatEnemyState => {
      const nextIdx = (e.intentIndex + 1) % intents.length;
      return {
        ...e,
        intentIndex: nextIdx,
        currentIntent: intents[nextIdx],
        weakenedTurns: Math.max(0, e.weakenedTurns - 1),
      };
    };

    if (updated.staggered) {
      log = appendLog(
        log,
        combat.turn,
        `${updated.name}仍為鈴聲所震懾，本回合錯失行動！`,
        'mercy'
      );
      return cycleIntent({ ...updated, staggered: false });
    }

    const weakenFactor = updated.weakenedTurns > 0 ? 0.7 : 1.0;
    const effectiveValue = Math.max(1, Math.round(intent.value * weakenFactor));
    const livingAllies = activePartyIds.filter((id) => (nextTravelers[id]?.ink ?? 0) > 0);
    if (livingAllies.length === 0) return cycleIntent(updated);

    currentBeatEvaded = [];
    const preVfxLen = vfx.length;
    let beatTargets: string[] = [];
    let beatTargetSide: CombatActionBeat['targetSide'] = 'ally';
    let beatChoreography: CombatChoreographyKind = 'melee_slash';

    switch (intent.type) {
      case 'drain_ink': {
        const targets = intent.targetAll
          ? livingAllies
          : [chooseTarget(combat.turn + eIdx)].filter((x): x is TravelerId => Boolean(x));
        beatTargets = [...targets];
        beatTargetSide = intent.targetAll ? 'all_allies' : 'ally';
        beatChoreography =
          intent.targetAll || updated.artId === 'torn_whisper' ? 'curse_siphon' : 'melee_slash';
        let totalDrained = 0;
        for (const tId of targets) {
          totalDrained += applyHitToAlly(tId, effectiveValue, updated.name, intent.label);
        }
        if (totalDrained > 0) {
          const heal = Math.min(6, Math.max(1, Math.floor(totalDrained * 0.35)));
          updated.ink = clamp(updated.ink + heal, 1, updated.maxInk);
        }
        break;
      }

      case 'heavy_blot': {
        const targets = intent.targetAll
          ? livingAllies
          : [chooseTarget(combat.turn * 2 + eIdx)].filter((x): x is TravelerId => Boolean(x));
        beatTargets = [...targets];
        beatTargetSide = intent.targetAll ? 'all_allies' : 'ally';
        beatChoreography = 'melee_slash';
        for (const tId of targets) {
          applyHitToAlly(tId, effectiveValue, updated.name, intent.label);
        }
        break;
      }

      case 'devour_name': {
        const targets = intent.targetAll
          ? livingAllies
          : [chooseTarget(combat.turn * 3 + eIdx)].filter((x): x is TravelerId => Boolean(x));
        beatTargets = [...targets];
        beatTargetSide = intent.targetAll ? 'all_allies' : 'ally';
        beatChoreography = 'curse_siphon';
        soundCues.push('whisper');
        for (const tId of targets) {
          applyHitToAlly(tId, effectiveValue, updated.name, intent.label, {
            curseTurns: 1,
          });
        }
        break;
      }

      case 'curse': {
        const targets = intent.targetAll
          ? livingAllies
          : [chooseTarget(combat.turn + eIdx + 1)].filter((x): x is TravelerId => Boolean(x));
        beatTargets = [...targets];
        beatTargetSide = intent.targetAll ? 'all_allies' : 'ally';
        beatChoreography = 'curse_siphon';
        soundCues.push('curse');
        for (const tId of targets) {
          applyHitToAlly(tId, effectiveValue, updated.name, intent.label, {
            curseTurns: 1,
          });
        }
        break;
      }

      case 'conceal': {
        beatTargets = [updated.instanceId];
        beatTargetSide = 'self';
        beatChoreography = 'guard_mend';
        updated.concealed = true;
        updated.shield += Math.max(4, effectiveValue);
        soundCues.push('whisper');
        log = appendLog(
          log,
          combat.turn,
          `${updated.name}施展「${intent.label}」，身影隱入白紙並凝出 ${updated.shield} 點墨盾！`,
          'warning'
        );
        break;
      }

      case 'summon_mist': {
        beatTargets = [...livingAllies];
        beatTargetSide = 'all_allies';
        beatChoreography = 'ranged_orb';
        updated.concealed = true;
        soundCues.push('whisper');
        const chillDmg = intent.targetAll
          ? effectiveValue
          : Math.max(2, Math.round(effectiveValue * 0.6));
        for (const tId of livingAllies) {
          applyHitToAlly(tId, chillDmg, updated.name, intent.label);
        }
        break;
      }

      case 'ward': {
        beatTargets = [updated.instanceId];
        beatTargetSide = 'self';
        beatChoreography = 'guard_mend';
        updated.shield += effectiveValue;
        const mend = Math.max(2, Math.floor(effectiveValue * 0.35));
        updated.ink = clamp(updated.ink + mend, 1, updated.maxInk);
        soundCues.push('ink_mend');
        log = appendLog(
          log,
          combat.turn,
          `${updated.name}結起「${intent.label}」（護盾 +${effectiveValue}、回墨 +${mend}）。`,
          'neutral'
        );
        break;
      }

      case 'ritual': {
        soundCues.push('whisper');
        if (intent.targetAll) {
          beatTargets = [...livingAllies];
          beatTargetSide = 'all_allies';
          beatChoreography = 'ranged_orb';
          for (const tId of livingAllies) {
            applyHitToAlly(tId, effectiveValue, updated.name, intent.label);
          }
          updated.shield += 4;
        } else {
          beatTargets = [updated.instanceId];
          beatTargetSide = 'self';
          beatChoreography = 'guard_mend';
          updated.shield += Math.max(4, Math.floor(effectiveValue * 0.6));
          const heal = Math.max(3, Math.floor(effectiveValue * 0.6));
          updated.ink = clamp(updated.ink + heal, 1, updated.maxInk);
          log = appendLog(
            log,
            combat.turn,
            `${updated.name}吟誦「${intent.label}」，凝聚濃墨準備下一次重擊（護盾 +${updated.shield}、回墨 +${heal}）！`,
            'warning'
          );
        }
        break;
      }
    }

    const enemyDmgDealt = vfx
      .slice(preVfxLen)
      .reduce((acc, ev) => acc + (ev.value ?? 0), 0);
    const appendedEnemyBeat = appendCombatBeat(actionBeats, nextBeatSeq, {
      actorSide: 'enemy',
      actorId: updated.instanceId,
      targetSide: beatTargetSide,
      targetIds: beatTargets,
      choreography: beatChoreography,
      label: intent.label,
      totalDamage: enemyDmgDealt > 0 ? enemyDmgDealt : undefined,
      shieldGain: updated.shield > 0 ? updated.shield : undefined,
      evadedTargetIds: currentBeatEvaded.length > 0 ? [...currentBeatEvaded] : undefined,
      timestamp: now + eIdx * 10,
    });
    actionBeats = appendedEnemyBeat.beats;
    nextBeatSeq = appendedEnemyBeat.nextSeq;

    return cycleIntent(updated);
  });

  // Apply end-of-round curse bleed & tick down evadeTurns, then reset ally shields for the new player round
  for (const allyId of activePartyIds) {
    const ally = nextTravelers[allyId];
    if (!ally || ally.ink <= 0) continue;

    let nextInk = ally.ink;
    let nextCursed = ally.cursedTurns;
    if (nextCursed > 0) {
      const bleed = 2;
      nextInk = Math.max(0, nextInk - bleed);
      nextCursed -= 1;
      vfx.push({
        id: nextUid('vfx'),
        kind: 'curse',
        targetSide: 'ally',
        targetId: allyId,
        value: bleed,
        timestamp: now,
      });
      log = appendLog(
        log,
        combat.turn,
        `${TRAVELER_NAMES[allyId]}體內墨咒侵蝕（-2 墨）。`,
        'fading'
      );
    }

    nextTravelers[allyId] = {
      ...ally,
      ink: nextInk,
      shield: 0, // Fresh tactical guard window each player turn
      evadeTurns: Math.max(0, ally.evadeTurns - 1),
      cursedTurns: nextCursed,
      fadedCount: nextInk === 0 && ally.ink > 0 ? ally.fadedCount + 1 : ally.fadedCount,
    };
  }

  // Check defeat or victory
  const allEnemiesDone = nextEnemies.every((e) => !isEnemyActive(e));
  const livingAfter = activePartyIds.filter((id) => (nextTravelers[id]?.ink ?? 0) > 0);

  if (allEnemiesDone) {
    const wonCombat: CombatState = {
      ...combat,
      enemies: nextEnemies,
      phase: 'victory',
      log,
      recentVfx: vfx,
      actionBeats,
      nextBeatSeq,
    };
    wonCombat.rewards = buildCombatRewards(wonCombat);
    return {
      combat: wonCombat,
      travelers: nextTravelers,
      soundCues,
      inkSpent: 0,
      fadingStageChanged: fadingStageChanged.length > 0 ? fadingStageChanged : undefined,
    };
  }

  if (livingAfter.length === 0) {
    return {
      combat: {
        ...combat,
        enemies: nextEnemies,
        phase: 'defeat',
        log: appendLog(log, combat.turn, '旅人們的墨跡終究散盡，白紙再次陷入寂靜……', 'fading'),
        recentVfx: vfx,
        actionBeats,
        nextBeatSeq,
      },
      travelers: nextTravelers,
      soundCues: [...soundCues, 'whisper'],
      inkSpent: 0,
      fadingStageChanged: fadingStageChanged.length > 0 ? fadingStageChanged : undefined,
    };
  }

  const firstLivingIdx = activePartyIds.findIndex((id) => (nextTravelers[id]?.ink ?? 0) > 0);

  return {
    combat: {
      ...combat,
      turn: combat.turn + 1,
      phase: 'player_turn',
      activeTravelerIndex: firstLivingIdx === -1 ? 0 : firstLivingIdx,
      actedTravelerIds: [],
      enemies: nextEnemies,
      log,
      recentVfx: vfx,
      actionBeats,
      nextBeatSeq,
      activeSynergies: getActiveSynergyIds(activePartyIds, nextTravelers),
      bellRungThisTurn: false,
      lanternLitThisTurn: false,
      yuanBurstTriggeredThisTurn: false,
      synergyTriggeredThisTurn: [],
    },
    travelers: nextTravelers,
    soundCues,
    inkSpent: 0,
    fadingStageChanged: fadingStageChanged.length > 0 ? fadingStageChanged : undefined,
  };
}
