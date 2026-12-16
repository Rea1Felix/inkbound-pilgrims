// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Companion Synergy Resonance Engine
// 5 canonical pairings drawn from GAME_DESIGN.md's character web.
// ============================================================================

import {
  ActiveSynergyState,
  CombatState,
  SkillDefinition,
  SynergyDefinition,
  SynergyId,
  TravelerId,
  TravelerState,
} from '../types/game';

export const SYNERGY_DEFINITIONS: Record<SynergyId, SynergyDefinition> = {
  ling_ying: {
    id: 'ling_ying',
    name: '救命之鈴',
    subtitle: '鈴 × 影',
    pair: ['ling', 'ying'],
    shortEffect: '鈴施鈴技後，影下擊耗墨 -1、傷害 +30%',
    description:
      '鈴施放鈴類技能後，喚起影對當年荒原鈴聲的記憶——影下一次攻擊耗墨 -1 且傷害 +30%。',
    loreLine: '「那晚荒原上的一聲鈴，替他多留了十年輪廓。」',
    icon: 'bell',
  },
  deng_jiao: {
    id: 'deng_jiao',
    name: '唯耳聽見',
    subtitle: '燈 × 角',
    pair: ['deng', 'jiao'],
    shortEffect: '燈照亮全場時，角免扣墨反獲 +6 護盾與振奮 +6',
    description:
      '燈舉燈照亮紙面時，角不再因光灼扣墨，反而獲得 +6 墨護與下一次行動振奮 +6。',
    loreLine: '「他已看不見紙面，唯獨能聽見她燈芯微爆的暖聲。」',
    icon: 'lantern',
  },
  ling_zhong: {
    id: 'ling_zhong',
    name: '老信使步調',
    subtitle: '鈴 × 忠',
    pair: ['ling', 'zhong'],
    shortEffect: '開戰全隊回墨 +2，行路耗墨再 -1',
    description:
      '兩代信使並肩上路：每場戰鬥開始時全隊回復 +2 墨量，且全地圖行路耗墨額外減免 -1（最低 1 墨）。',
    loreLine: '「四十年舊路與一雙新足，一前一後踏過白邊。」',
    icon: 'envelope',
  },
  zhou_haiweng: {
    id: 'zhou_haiweng',
    name: '名冊舊怨',
    subtitle: '咒 × 骸翁',
    pair: ['zhou', 'haiweng'],
    shortEffect: '詛咒／偷墨額外破盾 -4、削弱 +1、破防 +3 傷',
    description:
      '咒或骸翁施展詛咒與偷墨技能時，舊帳相激：額外粉碎目標 4 點護盾、追加 1 回合削弱並附加 +3 破防墨損。',
    loreLine: '「逃走的書記與守冊的長老，字跡裡仍纏著同一筆舊帳。」',
    icon: 'skull',
  },
  yuan_shou: {
    id: 'yuan_shou',
    name: '井脈同源',
    subtitle: '圓 × 守',
    pair: ['yuan', 'shou'],
    shortEffect: '圓耗墨 ≥4 爆發後，守自動補墨 +2~3 並疊 +5 盾',
    description:
      '圓施放高耗墨術法（耗墨 ≥ 4）爆發後，守承接其溢散井脈之墨，立即為圓補回半數散墨（至少 +2）並疊加 +5 護盾。',
    loreLine: '「龍血本自井脈溢出，老僧掌心一托，散墨便重聚成形。」',
    icon: 'bamboo',
  },
};

export const SYNERGY_LIST: SynergyDefinition[] = [
  SYNERGY_DEFINITIONS.ling_ying,
  SYNERGY_DEFINITIONS.deng_jiao,
  SYNERGY_DEFINITIONS.ling_zhong,
  SYNERGY_DEFINITIONS.zhou_haiweng,
  SYNERGY_DEFINITIONS.yuan_shou,
];

function isPairMemberPresent(
  id: TravelerId,
  partyIds: TravelerId[],
  travelers?: Record<TravelerId, TravelerState>
): boolean {
  if (!partyIds.includes(id)) return false;
  if (!travelers) return true;
  const t = travelers[id];
  return Boolean(t && t.ink > 0);
}

/**
 * Returns the IDs of all synergies currently active for the given active squad.
 * If `travelers` is provided, requires both pair members to still hold Ink (> 0).
 */
export function getActiveSynergyIds(
  partyIds: TravelerId[],
  travelers?: Record<TravelerId, TravelerState>
): SynergyId[] {
  return SYNERGY_LIST.filter((def) =>
    def.pair.every((id) => isPairMemberPresent(id, partyIds, travelers))
  ).map((def) => def.id);
}

export function hasActiveSynergy(
  id: SynergyId,
  partyIds: TravelerId[],
  travelers?: Record<TravelerId, TravelerState>
): boolean {
  const def = SYNERGY_DEFINITIONS[id];
  return def.pair.every((memberId) => isPairMemberPresent(memberId, partyIds, travelers));
}

/**
 * Builds rich `ActiveSynergyState[]` for UI badges (CampView, CombatView, Codex).
 */
export function getActiveSynergies(
  partyIds: TravelerId[],
  travelers?: Record<TravelerId, TravelerState>,
  combat?: CombatState | null
): ActiveSynergyState[] {
  const activeIds = getActiveSynergyIds(partyIds, travelers);
  const triggeredList = combat?.synergyTriggeredThisTurn ?? [];

  return activeIds.map((id) => {
    const definition = SYNERGY_DEFINITIONS[id];
    let readyLabel: string | undefined;

    if (id === 'ling_ying' && combat?.yingBellSynergyCharged) {
      readyLabel = '影下擊耗墨 -1・傷害 +30%（已蓄勢）';
    } else if (id === 'deng_jiao' && combat?.jiaoLanternSynergyCharged) {
      readyLabel = '角受燈護持・下擊強化（已蓄勢）';
    } else if (id === 'ling_zhong') {
      readyLabel = '首回合全隊 +2 墨・行路再 -1 墨';
    } else if (id === 'zhou_haiweng') {
      readyLabel = '詛咒／偷墨破防生效中';
    } else if (id === 'yuan_shou') {
      readyLabel = '圓高耗爆發由守托墨回補';
    }

    return {
      id,
      definition,
      active: true,
      triggeredThisTurn: triggeredList.includes(id),
      readyLabel,
    };
  });
}

/**
 * Lists all 5 synergies with their activation status (helpful in Camp squad builder
 * so players can see which pairings they could activate with recruited companions).
 */
export function getAllSynergyStates(
  partyIds: TravelerId[],
  travelers?: Record<TravelerId, TravelerState>,
  combat?: CombatState | null
): ActiveSynergyState[] {
  const activeMap = new Map(
    getActiveSynergies(partyIds, travelers, combat).map((s) => [s.id, s])
  );
  return SYNERGY_LIST.map((def) => {
    const existing = activeMap.get(def.id);
    if (existing) return existing;
    return {
      id: def.id,
      definition: def,
      active: false,
      triggeredThisTurn: false,
    };
  });
}

// ============================================================================
// Travel & Combat-Start Synergy Hooks
// ============================================================================

export function getSynergyTravelDiscount(
  partyIds: TravelerId[],
  travelers: Record<TravelerId, TravelerState>
): { discount: number; reason?: string } {
  if (hasActiveSynergy('ling_zhong', partyIds, travelers)) {
    return {
      discount: 1,
      reason: '鈴×忠・老信使步調（-1 墨）',
    };
  }
  return { discount: 0 };
}

export function getSynergyOpeningInkRecovery(
  partyIds: TravelerId[],
  travelers: Record<TravelerId, TravelerState>
): { amount: number; synergyId?: SynergyId; logText?: string } {
  if (hasActiveSynergy('ling_zhong', partyIds, travelers)) {
    return {
      amount: 2,
      synergyId: 'ling_zhong',
      logText: '【共鳴・老信使步調】鈴與忠並肩而行，全隊開戰穩息回墨 +2！',
    };
  }
  return { amount: 0 };
}

// ============================================================================
// Per-Skill Synergy Evaluation (Shared by Preview & Combat Execution!)
// ============================================================================

export interface SkillSynergyEvaluation {
  effectiveInkCost: number;
  inkCostDiscount: number;
  damageMultiplier: number;
  armorBreakShield: number;
  extraWeakenTurns: number;
  extraFlatDamage: number;
  yuanShouRecoverInk: number;
  yuanShouShield: number;
  dengJiaoProtectAndBuff: boolean;
  triggersYingBellCharge: boolean;
  consumesYingBellCharge: boolean;
  consumesJiaoLanternCharge: boolean;
  triggeredSynergyId?: SynergyId;
  synergyBonusLabel?: string;
}

export function evaluateSkillSynergyModifiers(
  casterId: TravelerId,
  skill: SkillDefinition,
  combat?: CombatState,
  partyIds?: TravelerId[],
  travelers?: Record<TravelerId, TravelerState>
): SkillSynergyEvaluation {
  const baseCost = Math.max(0, skill.costInk);
  const activeSynergies: SynergyId[] = partyIds
    ? getActiveSynergyIds(partyIds, travelers)
    : (combat?.activeSynergies ?? []);

  const hasSynergy = (id: SynergyId): boolean => activeSynergies.includes(id);

  let inkCostDiscount = 0;
  let damageMultiplier = 1.0;
  let armorBreakShield = 0;
  let extraWeakenTurns = 0;
  let extraFlatDamage = 0;
  let yuanShouRecoverInk = 0;
  let yuanShouShield = 0;
  let dengJiaoProtectAndBuff = false;
  let triggersYingBellCharge = false;
  let consumesYingBellCharge = false;
  let consumesJiaoLanternCharge = false;
  let triggeredSynergyId: SynergyId | undefined;
  const labels: string[] = [];

  const isOffensiveSkill =
    (skill.effects.damage ?? 0) > 0 ||
    (skill.effects.stealInk ?? 0) > 0 ||
    skill.type === 'attack';

  // 1. 鈴 × 影 (救命之鈴)
  if (hasSynergy('ling_ying')) {
    if (casterId === 'ling' && (skill.type === 'bell' || skill.effects.staggerBlankBeast)) {
      triggersYingBellCharge = true;
      triggeredSynergyId = 'ling_ying';
      labels.push('救命之鈴：影下擊耗墨 -1、傷害 +30%');
    } else if (
      casterId === 'ying' &&
      isOffensiveSkill &&
      Boolean(combat?.yingBellSynergyCharged)
    ) {
      inkCostDiscount = Math.min(baseCost, 1);
      damageMultiplier = 1.3;
      consumesYingBellCharge = true;
      triggeredSynergyId = 'ling_ying';
      labels.push('救命之鈴：耗墨 -1・傷害 +30%');
    }
  }

  // 2. 燈 × 角 (唯耳聽見)
  if (hasSynergy('deng_jiao')) {
    if (
      casterId === 'deng' &&
      (skill.type === 'lantern' || skill.effects.revealConcealed || skill.effects.resonanceWithJiao)
    ) {
      dengJiaoProtectAndBuff = true;
      triggeredSynergyId = 'deng_jiao';
      labels.push('唯耳聽見：角免扣墨並獲 +6 盾、振奮 +6');
    } else if (
      casterId === 'jiao' &&
      isOffensiveSkill &&
      Boolean(combat?.jiaoLanternSynergyCharged)
    ) {
      consumesJiaoLanternCharge = true;
      triggeredSynergyId = 'deng_jiao';
      labels.push('唯耳聽見：燈暖振奮發動');
    }
  }

  // 3. 咒 × 骸翁 (名冊舊怨)
  const isCurseOrSteal =
    skill.type === 'curse' ||
    skill.type === 'steal' ||
    (skill.effects.stealInk ?? 0) > 0 ||
    (skill.effects.applyWeaken ?? 0) > 0;
  if (
    hasSynergy('zhou_haiweng') &&
    (casterId === 'zhou' || casterId === 'haiweng') &&
    isCurseOrSteal &&
    (skill.targetType === 'single_enemy' || skill.targetType === 'all_enemies')
  ) {
    armorBreakShield = 4;
    extraWeakenTurns = 1;
    extraFlatDamage = 3;
    triggeredSynergyId = 'zhou_haiweng';
    labels.push('名冊舊怨：破盾 -4・削弱 +1・破防 +3 傷');
  }

  const effectiveInkCost = Math.max(0, baseCost - inkCostDiscount);

  // 4. 圓 × 守 (井脈同源)
  if (hasSynergy('yuan_shou') && casterId === 'yuan' && effectiveInkCost >= 4) {
    yuanShouRecoverInk = Math.max(2, Math.floor(effectiveInkCost * 0.5));
    yuanShouShield = 5;
    triggeredSynergyId = 'yuan_shou';
    labels.push(`井脈同源：守補回 +${yuanShouRecoverInk} 墨並疊 +5 盾`);
  }

  return {
    effectiveInkCost,
    inkCostDiscount,
    damageMultiplier,
    armorBreakShield,
    extraWeakenTurns,
    extraFlatDamage,
    yuanShouRecoverInk,
    yuanShouShield,
    dengJiaoProtectAndBuff,
    triggersYingBellCharge,
    consumesYingBellCharge,
    consumesJiaoLanternCharge,
    triggeredSynergyId,
    synergyBonusLabel: labels.length > 0 ? labels.join('｜') : undefined,
  };
}
