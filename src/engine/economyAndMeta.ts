// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Market, Campfire, Endings & Roguelite Meta
// Owned exclusively by @gameplay.
// ============================================================================

import {
  CampDialogue,
  CloakPatch,
  DEFAULT_USER_SETTINGS,
  EndingId,
  FadedEchoRecord,
  GameState,
  MarketItem,
  MetaProgress,
  RunStats,
  SaveExportPayload,
  SoundCue,
  StoryAct,
  TextSpeed,
  TravelerId,
  TravelerState,
  UserSettings,
} from '../types/game';
import { revealAllNodesForAct } from './mapGenerator';
import { getActiveSynergies } from './synergies';

const TRAVELER_META_INFO: Record<TravelerId, { name: string; lastWords: string }> = {
  ling: { name: '鈴', lastWords: '「這封信……記得幫我送去井邊……」' },
  yu: { name: '羽', lastWords: '「前面的路我探好了，只是飛不起來了……」' },
  yuan: { name: '圓', lastWords: '「最後一點墨血，就留在這張紙上吧。」' },
  haiweng: { name: '骸翁', lastWords: '「寧可隨墨同淡，也不交給冷井。」' },
  tuo: { name: '馱', lastWords: '「客官……要是記得我的名字，別告訴我。」' },
  ying: { name: '影', lastWords: '「別回頭。往墨濃的地方走。」' },
  shou: { name: '守', lastWords: '「三百年了，井水終於安靜下來……」' },
  deng: { name: '燈', lastWords: '「燈快滅了……哥，這次換我只剩聲音了嗎？」' },
  zhou: { name: '咒', lastWords: '「名冊別還回去……讓我好好睡一覺……」' },
  jiao: { name: '角', lastWords: '「……包裡的東西……還沒種下去……」' },
  zhong: { name: '忠', lastWords: '「老狗跑不動了，鈴，信袋交給妳了。」' },
};

export interface MarketGenerationResult {
  items: MarketItem[];
  priceMultiplier: number;
  moodLabel: string;
  moodDescription: string;
}

export interface MarketAffordability {
  canAfford: boolean;
  effectivePrice: number;
  fromReserve: number;
  fromParty: number;
  hasMerchantDiscount: boolean;
}

export interface MarketPurchaseResult {
  success: boolean;
  nextState: GameState;
  message: string;
  soundCue?: SoundCue;
}

export interface CampMendBreakdown {
  baseAmount: number;
  shouBonus: number;
  totalAmount: number;
  reserveGain: number;
  hasShouBonus: boolean;
  bonusLabel?: string;
}

export interface CampRestResult {
  rested: boolean;
  nextState: GameState;
  inkRestored: number;
  reserveGained: number;
  revivedIds: TravelerId[];
  message: string;
  soundCue: SoundCue;
}

export interface EndingAvailability {
  endingId: EndingId;
  available: boolean;
  recommended?: boolean;
  reason: string;
  missingRequirements: string[];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function dedupeStrings<T extends string>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

// ============================================================================
// Market Economy (馱's Dynamic Ink Price Waves & Name Economy)
// ============================================================================

export function generateMarketInventory(
  act: StoryAct,
  storyFlags: string[],
  partyIds: TravelerId[]
): MarketGenerationResult {
  // Deterministic dynamic ink-price wave per act & story context
  const waveSeed = act * 3 + storyFlags.length + partyIds.length;
  const waveIndex = waveSeed % 3;

  let priceMultiplier = 1.0;
  let moodLabel = '市價平穩';
  let moodDescription = '墨途商路通暢，松煙與名字皆按常價流通。';

  if (waveIndex === 0) {
    priceMultiplier = 0.85;
    moodLabel = '墨潮豐沛（-15%）';
    moodDescription = '近來過客頗多，馱的貨車存墨充裕，正是補貨良機。';
  } else if (waveIndex === 2) {
    priceMultiplier = 1.15;
    moodLabel = '白荒墨貴（+15%）';
    moodDescription = '荒原褪色加劇，墨價上揚；若有馱同行可憑交情壓價。';
  }

  const patchByAct: Record<StoryAct, CloakPatch> = {
    1: {
      id: 'patch_market_act1_satchel',
      name: '行商麻布補丁',
      description: '馱從舊貨袋剪下的厚麻布，縫在斗篷內側可多藏幾滴備墨。',
      motif: 'satchel',
      earnedFrom: '第一幕・馱的草市',
      bonusText: '鈴最大墨量 +4',
      inkBonus: 4,
    },
    2: {
      id: 'patch_market_act2_fur',
      name: '白絨縫邊補丁',
      description: '以平和散去的空白獸餘絨織成，觸手微溫，能抵禦荒原寒意。',
      motif: 'patch',
      earnedFrom: '第二幕・行商市集',
      bonusText: '鈴最大墨量 +5',
      inkBonus: 5,
    },
    3: {
      id: 'patch_market_act3_wellsilk',
      name: '黑綃映水補丁',
      description: '浸過井畔寒霧的黑絲補丁，在極白之中仍保有清晰輪廓。',
      motif: 'well',
      earnedFrom: '第三幕・盡頭尾市',
      bonusText: '鈴最大墨量 +6',
      inkBonus: 6,
    },
  };

  const nameScrollByAct: Record<
    StoryAct,
    { id: string; name: string; desc: string; returnName: string; price: number }
  > = {
    1: {
      id: 'market_name_act1',
      name: '渡船夫舊名卷',
      desc: '馱從河口廢屋收來的發黃名帖——購下即可將「渡船夫・老白」記回名錄。',
      returnName: '渡船夫・老白',
      price: 10,
    },
    2: {
      id: 'market_name_act2',
      name: '拾紙童遺失名牌',
      desc: '險些被骷髏教團收走的木牌，刻著曾幫旅人撿信的孩子之名。',
      returnName: '拾紙童・阿硯',
      price: 12,
    },
    3: {
      id: 'market_name_act3',
      name: '古信使殘名封印',
      desc: '某位百年前止步於白邊的信使遺章，購回即可添入永久歸還名錄。',
      returnName: '古信使・長明',
      price: 14,
    },
  };

  const scroll = nameScrollByAct[act];
  const patch = patchByAct[act];

  const items: MarketItem[] = [
    {
      id: `market_ink_vial_a${act}`,
      name: act === 3 ? '玄霜濃墨瓶' : '松煙補墨瓶',
      category: 'ink_vial',
      description: `為全體出戰旅人回復 +${12 + act * 2} 墨量（營隊同伴回復一半），驅散淡色。`,
      baseInkPrice: 7 + act,
      icon: 'ink_drop',
      effect: {
        restorePartyInk: 12 + act * 2,
      },
      purchased: false,
    },
    {
      id: `market_max_ink_a${act}`,
      name: '沉墨鍛硯塊',
      category: 'relic',
      description: `凝實旅人筆觸：出戰小隊全員最大墨量與當前墨量永久 +${3 + act}，墨壺上限 +5。`,
      baseInkPrice: 11 + act * 2,
      icon: 'orb',
      effect: {
        maxInkBonus: 3 + act,
      },
      purchased: false,
    },
    {
      id: scroll.id,
      name: scroll.name,
      category: 'name_scroll',
      description: `${scroll.desc}（立即歸還名字「${scroll.returnName}」，信使公會好感 +1）`,
      baseInkPrice: scroll.price,
      icon: 'scroll',
      effect: {
        returnName: scroll.returnName,
        factionBoost: { faction: 'couriers', delta: 1 },
      },
      purchased: false,
    },
    {
      id: `market_lantern_map_a${act}`,
      name: '未寫之處炭拓圖',
      category: 'intel',
      description: '馱私藏的舊路炭拓：立即顯現本幕地圖上所有隱藏的「未寫之處」，無須耗費燈的身墨！',
      baseInkPrice: 8 + act,
      icon: 'lantern',
      effect: {
        revealAllActNodes: true,
        setFlag: `reveal_act${act}_unwritten`,
      },
      purchased: false,
    },
    {
      id: `market_patch_a${act}`,
      name: `縫製「${patch.name}」`,
      category: 'relic',
      description: `${patch.description}（${patch.bonusText}，行商好感 +1）`,
      baseInkPrice: 9 + act * 2,
      icon: patch.motif,
      effect: {
        grantPatch: patch,
        factionBoost: { faction: 'merchants', delta: 1 },
      },
      purchased: false,
    },
  ];

  return {
    items,
    priceMultiplier,
    moodLabel,
    moodDescription,
  };
}

export function getEffectiveItemPrice(
  item: MarketItem,
  priceMultiplier: number,
  partyIds: TravelerId[]
): number {
  const scaled = Math.max(2, Math.round(item.baseInkPrice * priceMultiplier));
  const hasTuo = partyIds.includes('tuo');
  if (hasTuo) {
    return Math.max(2, Math.floor(scaled * 0.75));
  }
  return scaled;
}

export function canAffordMarketItem(
  state: GameState,
  item: MarketItem
): MarketAffordability {
  const hasTuo =
    state.activePartyIds.includes('tuo') ||
    Boolean(state.travelers.tuo?.recruited && state.travelers.tuo.ink > 0);
  const pricePartyIds = hasTuo
    ? dedupeStrings([...state.activePartyIds, 'tuo'])
    : state.activePartyIds;
  const effectivePrice = getEffectiveItemPrice(item, state.marketPriceMultiplier, pricePartyIds);

  const fromReserve = Math.min(state.inkReserve, effectivePrice);
  const shortfall = effectivePrice - fromReserve;

  // Keep each active party traveler at >= 2 ink so market trading never kills anyone
  let sparePartyInk = 0;
  for (const id of state.activePartyIds) {
    const t = state.travelers[id];
    if (t && t.ink > 2) {
      sparePartyInk += t.ink - 2;
    }
  }

  return {
    canAfford: shortfall <= sparePartyInk,
    effectivePrice,
    fromReserve,
    fromParty: shortfall,
    hasMerchantDiscount: hasTuo,
  };
}

export function purchaseMarketItem(
  state: GameState,
  itemId: string
): MarketPurchaseResult {
  const item = state.marketItems.find((i) => i.id === itemId);
  if (!item) {
    return {
      success: false,
      nextState: state,
      message: '攤位上找不到這件貨品。',
      soundCue: 'whisper',
    };
  }

  if (item.purchased) {
    return {
      success: false,
      nextState: state,
      message: `「${item.name}」已售罄。`,
      soundCue: 'page_turn',
    };
  }

  const afford = canAffordMarketItem(state, item);
  if (!afford.canAfford) {
    return {
      success: false,
      nextState: state,
      message: `墨量不足（需 ${afford.effectivePrice} 墨，且須為旅人保留最低維生殘墨）。`,
      soundCue: 'whisper',
    };
  }

  // Deduct cost: inkReserve first, then gently from active party personal ink
  let nextReserve = state.inkReserve - afford.fromReserve;
  let nextMaxReserve = state.maxInkReserve;
  const nextTravelers: Record<TravelerId, TravelerState> = { ...state.travelers };

  let remainingShortfall = afford.fromParty;
  if (remainingShortfall > 0) {
    let safety = 0;
    while (remainingShortfall > 0 && safety < 200) {
      let progressed = false;
      for (const id of state.activePartyIds) {
        if (remainingShortfall <= 0) break;
        const t = nextTravelers[id];
        if (t && t.ink > 2) {
          nextTravelers[id] = { ...t, ink: t.ink - 1 };
          remainingShortfall -= 1;
          progressed = true;
        }
      }
      if (!progressed) break;
      safety += 1;
    }
  }

  let nextMapNodes = state.mapNodes;
  const nextFactions = { ...state.factions };
  let nextStoryFlags = [...state.storyFlags];
  let nextMeta = { ...state.meta };
  const nextJournal = [...state.journalNotes];
  const nextRunStats: RunStats = {
    ...state.runStats,
    inkSpentTotal: state.runStats.inkSpentTotal + afford.effectivePrice,
    namesReturnedThisRun: [...state.runStats.namesReturnedThisRun],
    patchesEarnedThisRun: [...state.runStats.patchesEarnedThisRun],
  };

  const effect = item.effect;
  const notes: string[] = [];

  if (effect.restorePartyInk && effect.restorePartyInk > 0) {
    for (const id of Object.keys(nextTravelers) as TravelerId[]) {
      const t = nextTravelers[id];
      if (!t.recruited) continue;
      const heal = state.activePartyIds.includes(id)
        ? effect.restorePartyInk
        : Math.ceil(effect.restorePartyInk * 0.5);
      nextTravelers[id] = {
        ...t,
        ink: clamp(t.ink + heal, 0, t.maxInk),
      };
    }
    notes.push(`全隊補墨 +${effect.restorePartyInk}`);
  }

  if (effect.maxInkBonus && effect.maxInkBonus > 0) {
    nextMaxReserve += 5;
    for (const id of state.activePartyIds) {
      const t = nextTravelers[id];
      if (!t) continue;
      nextTravelers[id] = {
        ...t,
        maxInk: t.maxInk + effect.maxInkBonus,
        ink: t.ink + effect.maxInkBonus,
      };
    }
    notes.push(`小隊最大墨量 +${effect.maxInkBonus}`);
  }

  if (effect.reserveInkGain && effect.reserveInkGain > 0) {
    nextReserve = clamp(nextReserve + effect.reserveInkGain, 0, nextMaxReserve);
    notes.push(`墨壺 +${effect.reserveInkGain}`);
  }

  if (effect.returnName) {
    nextRunStats.namesReturnedThisRun = dedupeStrings([
      ...nextRunStats.namesReturnedThisRun,
      effect.returnName,
    ]);
    nextMeta = {
      ...nextMeta,
      returnedNames: dedupeStrings([...nextMeta.returnedNames, effect.returnName]),
    };
    nextJournal.push(`於市集贖回名字「${effect.returnName}」，添入旅途歸還名冊。`);
    notes.push(`歸還名字「${effect.returnName}」`);
  }

  if (effect.revealAllActNodes) {
    const newlyLit = nextMapNodes.filter((n) => n.hiddenUntilLit && !n.revealed).length;
    nextMapNodes = revealAllNodesForAct(nextMapNodes);
    nextRunStats.hiddenNodesLit += newlyLit;
    notes.push(newlyLit > 0 ? `顯現 ${newlyLit} 處未寫秘徑` : '本幕秘徑皆已標記');
  }

  if (effect.factionBoost) {
    const { faction, delta } = effect.factionBoost;
    nextFactions[faction] = clamp(nextFactions[faction] + delta, -10, 10);
  }

  if (effect.grantPatch) {
    const patch = effect.grantPatch;
    const ling = nextTravelers.ling;
    if (ling && !ling.cloakPatches.some((p) => p.id === patch.id)) {
      const bonus = patch.inkBonus ?? 0;
      nextTravelers.ling = {
        ...ling,
        maxInk: ling.maxInk + bonus,
        ink: ling.ink + bonus,
        cloakPatches: [...ling.cloakPatches, patch],
      };
      nextRunStats.patchesEarnedThisRun.push(patch);
      notes.push(`縫上補丁「${patch.name}」`);
    }
  }

  if (effect.setFlag) {
    nextStoryFlags = dedupeStrings([...nextStoryFlags, effect.setFlag]);
  }

  const nextMarketItems = state.marketItems.map((i) =>
    i.id === itemId ? { ...i, purchased: true } : i
  );

  const nextState: GameState = {
    ...state,
    inkReserve: nextReserve,
    maxInkReserve: nextMaxReserve,
    travelers: nextTravelers,
    mapNodes: nextMapNodes,
    factions: nextFactions,
    storyFlags: nextStoryFlags,
    journalNotes: nextJournal,
    meta: nextMeta,
    runStats: nextRunStats,
    marketItems: nextMarketItems,
  };

  const partyCostNote = afford.fromParty > 0 ? `（含隊員分攤 ${afford.fromParty} 身墨）` : '';

  return {
    success: true,
    nextState,
    message: `購得「${item.name}」（耗墨 ${afford.effectivePrice}${partyCostNote}）：${notes.join('、') || '已收入行囊'}。`,
    soundCue: effect.returnName ? 'bell' : 'ink_mend',
  };
}

// ============================================================================
// Campfire Actions (Rest & Mend with 守's Bonus, Dialogues, Cloak Patches)
// ============================================================================

export function calculateCampMendAmount(
  partyIds: TravelerId[],
  travelers: Record<TravelerId, TravelerState>
): CampMendBreakdown {
  const baseAmount = 14;
  const shou = travelers.shou;
  const shouInParty = partyIds.includes('shou') && Boolean(shou && shou.ink > 0);
  const shouInCaravan = Boolean(shou && shou.recruited && shou.ink > 0);

  if (shouInParty) {
    return {
      baseAmount,
      shouBonus: 8,
      totalAmount: baseAmount + 8,
      reserveGain: 14,
      hasShouBonus: true,
      bonusLabel: '守・守井調息（全隊補墨額外 +8、墨壺 +4）',
    };
  }

  if (shouInCaravan) {
    return {
      baseAmount,
      shouBonus: 4,
      totalAmount: baseAmount + 4,
      reserveGain: 12,
      hasShouBonus: true,
      bonusLabel: '守・營地照看（全隊補墨額外 +4、墨壺 +2）',
    };
  }

  return {
    baseAmount,
    shouBonus: 0,
    totalAmount: baseAmount,
    reserveGain: 10,
    hasShouBonus: false,
  };
}

export function hasRestedAtCurrentCamp(state: GameState): boolean {
  const flagKey = `camp_rested_${state.currentNodeId ?? `act${state.act}_quick`}`;
  return state.storyFlags.includes(flagKey);
}

export function performCampRest(state: GameState): CampRestResult {
  const currentNode = state.mapNodes.find((n) => n.id === state.currentNodeId);
  const isDedicatedCamp = currentNode?.type === 'camp' || currentNode?.type === 'station';
  const restFlag = `camp_rested_${state.currentNodeId ?? `act${state.act}_quick`}`;
  const alreadyRested = state.storyFlags.includes(restFlag);
  const mend = calculateCampMendAmount(state.activePartyIds, state.travelers);

  // Free full rest once per Camp / Station node
  if (isDedicatedCamp && !alreadyRested) {
    const nextTravelers: Record<TravelerId, TravelerState> = { ...state.travelers };
    const revivedIds: TravelerId[] = [];

    for (const id of Object.keys(nextTravelers) as TravelerId[]) {
      const t = nextTravelers[id];
      if (!t.recruited) continue;

      if (t.ink <= 0) {
        const revivedInk = Math.max(10, Math.round(t.maxInk * 0.42));
        revivedIds.push(id);
        nextTravelers[id] = {
          ...t,
          ink: revivedInk,
          shield: 0,
          evadeTurns: 0,
          inspiredBonus: 0,
          cursedTurns: 0,
        };
      } else {
        nextTravelers[id] = {
          ...t,
          ink: clamp(t.ink + mend.totalAmount, 0, t.maxInk),
          shield: 0,
          evadeTurns: 0,
          inspiredBonus: 0,
          cursedTurns: 0,
        };
      }
    }

    const nextReserve = clamp(state.inkReserve + mend.reserveGain, 0, state.maxInkReserve);
    const nextState: GameState = {
      ...state,
      inkReserve: nextReserve,
      travelers: nextTravelers,
      storyFlags: dedupeStrings([...state.storyFlags, restFlag]),
    };

    const reviveNote =
      revivedIds.length > 0
        ? `並重新描回 ${revivedIds.map((id) => TRAVELER_META_INFO[id].name).join('、')} 的輪廓！`
        : '';

    const bonusNote = mend.hasShouBonus ? `（含守加成 +${mend.shouBonus}）` : '';

    return {
      rested: true,
      nextState,
      inkRestored: mend.totalAmount,
      reserveGained: nextReserve - state.inkReserve,
      revivedIds,
      message: `圍燈調息完畢：全隊補墨 +${mend.totalAmount}${bonusNote}，墨壺 +${mend.reserveGain}。${reviveNote}`,
      soundCue: 'ink_mend',
    };
  }

  // Secondary field mend (or repeat mend at same camp): convert 6 inkReserve into +10 party Ink
  const fieldCost = 6;
  const anyNeedsInk = state.activePartyIds.some((id) => {
    const t = state.travelers[id];
    return t && t.ink < t.maxInk;
  });

  if (!anyNeedsInk) {
    return {
      rested: false,
      nextState: state,
      inkRestored: 0,
      reserveGained: 0,
      revivedIds: [],
      message: '小隊墨跡皆已飽滿，無須再行補墨。',
      soundCue: 'camp_fire',
    };
  }

  if (state.inkReserve < fieldCost) {
    return {
      rested: false,
      nextState: state,
      inkRestored: 0,
      reserveGained: 0,
      revivedIds: [],
      message: alreadyRested
        ? `此處營火已休整過；若要額外補墨須消耗 ${fieldCost} 滴墨壺儲墨。`
        : `非營地節點須消耗 ${fieldCost} 滴墨壺儲墨方能臨時補墨（目前儲墨不足）。`,
      soundCue: 'whisper',
    };
  }

  const fieldHeal = 10 + Math.floor(mend.shouBonus * 0.5);
  const nextTravelers: Record<TravelerId, TravelerState> = { ...state.travelers };
  const revivedIds: TravelerId[] = [];

  for (const id of state.activePartyIds) {
    const t = nextTravelers[id];
    if (!t) continue;
    if (t.ink <= 0) revivedIds.push(id);
    nextTravelers[id] = {
      ...t,
      ink: clamp(t.ink + fieldHeal, 0, t.maxInk),
      cursedTurns: 0,
    };
  }

  return {
    rested: true,
    nextState: {
      ...state,
      inkReserve: state.inkReserve - fieldCost,
      travelers: nextTravelers,
      runStats: {
        ...state.runStats,
        inkSpentTotal: state.runStats.inkSpentTotal + fieldCost,
      },
    },
    inkRestored: fieldHeal,
    reserveGained: -fieldCost,
    revivedIds,
    message: `以墨壺分墨（-${fieldCost} 儲墨），出戰小隊全員補墨 +${fieldHeal}。`,
    soundCue: 'ink_mend',
  };
}

export function getEligibleCampDialogues(
  dialogues: CampDialogue[],
  state: GameState
): CampDialogue[] {
  const eligible = dialogues.filter((d) => {
    if (state.seenDialogueIds.includes(d.id)) return false;
    if (d.minAct && state.act < d.minAct) return false;
    if (d.requiresFlag && !state.storyFlags.includes(d.requiresFlag)) return false;
    if (d.forbidsFlag && state.storyFlags.includes(d.forbidsFlag)) return false;
    if (d.requiresQuestStage) {
      const target = state.travelers[d.requiresQuestStage.travelerId];
      if (!target || target.personalQuestStage < d.requiresQuestStage.stage) {
        return false;
      }
    }
    return d.participants.every((pid) => Boolean(state.travelers[pid]?.recruited));
  });

  // Surface personal-quest dialogues (especially 角's hidden seed arc!) & patch dialogues first
  return eligible.sort((a, b) => {
    const score = (d: CampDialogue): number => {
      let s = 0;
      if (d.advancesQuestFor === 'jiao' || d.unlocksFlag === 'jiao_quest_complete') s += 100;
      if (d.advancesQuestFor) s += 40;
      if (d.unlocksPatch) s += 20;
      if (d.minAct) s += d.minAct * 5;
      return s;
    };
    return score(b) - score(a);
  });
}

// ============================================================================
// Ending Eligibility Evaluation (All 4 Endings!)
// ============================================================================

export function evaluateAvailableEndings(state: GameState): EndingAvailability[] {
  const jiaoRecruited = Boolean(state.travelers.jiao?.recruited);
  const jiaoQuestDone =
    state.storyFlags.includes('jiao_quest_complete') ||
    (state.travelers.jiao?.personalQuestStage ?? 0) >= 2;
  const allActiveFaded =
    state.activePartyIds.length > 0 &&
    state.activePartyIds.every((id) => (state.travelers[id]?.ink ?? 0) <= 0);

  const companionshipMissing: string[] = [];
  if (!jiaoRecruited) {
    companionshipMissing.push('尚未招募褪色者「角」同行。');
  }
  if (!jiaoQuestDone) {
    companionshipMissing.push('尚未完成角的個人任務（攜帶燈與角觸發營地夜話，或於未寫之處尋獲行囊秘密）。');
  }

  const cultAvailable =
    state.factions.cult >= -2 ||
    state.storyFlags.includes('cult_pact') ||
    state.storyFlags.includes('haiweng_offer') ||
    state.storyFlags.includes('zhou_defected');

  return [
    {
      endingId: 'delivery',
      available: state.act === 3 && !allActiveFaded,
      recommended: !jiaoQuestDone,
      reason: '標準結局：將無名之信投入源頭之井，抵押記憶換取眾人不再褪色。',
      missingRequirements: state.act < 3 ? ['須抵達第三幕「源頭之井」。'] : [],
    },
    {
      endingId: 'cult',
      available: state.act === 3 && cultAvailable && !allActiveFaded,
      reason: '教團結局：將信與名冊交予骸翁，以「未名」吞井，由教團統轄世間所有記憶。',
      missingRequirements:
        state.act < 3
          ? ['須抵達第三幕「源頭之井」。']
          : !cultAvailable
            ? ['與骷髏教團關係徹底決裂，骸翁不再信任你。']
            : [],
    },
    {
      endingId: 'companionship',
      available: state.act === 3 && jiaoRecruited && jiaoQuestDone && !allActiveFaded,
      recommended: jiaoRecruited && jiaoQuestDone,
      reason: '隱藏真結局：不將信投入冷井，陪角回到淡水村種下行囊裡的種子——白境開出第一抹「綠」。',
      missingRequirements: [
        ...(state.act < 3 ? ['須抵達第三幕「源頭之井」。'] : []),
        ...companionshipMissing,
      ],
    },
    {
      endingId: 'faded',
      available: allActiveFaded || state.letterInk <= 0,
      reason: '褪色結局：全隊褪色僅餘輪廓，化作下一輪旅人將於荒原遭遇的空白獸殘影。',
      missingRequirements: [],
    },
  ];
}

// ============================================================================
// Roguelite Meta Progression & Cycle Transition
// ============================================================================

export function createInitialMetaProgress(): MetaProgress {
  return {
    cycleNumber: 1,
    returnedNames: [],
    unlockedTravelers: ['ling', 'yu', 'yuan', 'deng'],
    unlockedEndings: [],
    previousFadedEchoes: [],
    totalPatches: 0,
    totalRunsCompleted: 0,
    codexEntries: ['world_white_realm', 'rules_three_in_one', 'rules_fading'],
  };
}

export function finalizeCycleMeta(
  meta: MetaProgress,
  endingId: EndingId,
  runStats: RunStats,
  travelers: Record<TravelerId, TravelerState>,
  act: StoryAct
): MetaProgress {
  const returnedNames = dedupeStrings([
    ...meta.returnedNames,
    ...runStats.namesReturnedThisRun,
  ]);

  const unlockedEndings = dedupeStrings<EndingId>([
    ...meta.unlockedEndings,
    endingId,
  ]);

  const recruitedThisRun = (Object.keys(travelers) as TravelerId[]).filter(
    (id) => travelers[id]?.recruited
  );

  // Milestone character unlocks across Roguelite cycles
  const milestoneUnlocks: TravelerId[] = ['ling', 'yu', 'yuan', 'deng'];
  if (returnedNames.length >= 1) {
    milestoneUnlocks.push('tuo', 'ying');
  }
  if (returnedNames.length >= 3 || endingId === 'delivery') {
    milestoneUnlocks.push('zhong', 'shou');
  }
  if (endingId === 'cult') {
    milestoneUnlocks.push('zhou', 'haiweng');
  }
  if (endingId === 'companionship') {
    milestoneUnlocks.push('jiao', 'shou');
  }

  const unlockedTravelers = dedupeStrings<TravelerId>([
    ...meta.unlockedTravelers,
    ...recruitedThisRun,
    ...milestoneUnlocks,
  ]);

  // Previous-Cycle Faded Echoes: Roguelite Narrative Closure!
  let nextEchoes: FadedEchoRecord[] = [...meta.previousFadedEchoes];

  if (endingId === 'faded') {
    const fallenIds = (Object.keys(travelers) as TravelerId[]).filter(
      (id) => travelers[id]?.inParty || (travelers[id]?.recruited && travelers[id].ink <= 0)
    );
    const newEchoes: FadedEchoRecord[] = fallenIds.slice(0, 3).map((id) => ({
      travelerId: id,
      name: TRAVELER_META_INFO[id].name,
      cycleLost: meta.cycleNumber,
      actLost: act,
      lastWords: TRAVELER_META_INFO[id].lastWords,
    }));
    // Keep most recent 4 echoes so next cycle feels haunted by your actual fallen squad
    nextEchoes = [...newEchoes, ...nextEchoes].slice(0, 4);
  } else {
    // Also record any individual companion who faded to 0 ink during a victorious run
    const lostDuringRun = (Object.keys(travelers) as TravelerId[]).filter(
      (id) => travelers[id]?.recruited && (travelers[id].ink <= 0 || travelers[id].fadedCount > 0)
    );
    if (lostDuringRun.length > 0) {
      const additions: FadedEchoRecord[] = lostDuringRun.slice(0, 2).map((id) => ({
        travelerId: id,
        name: TRAVELER_META_INFO[id].name,
        cycleLost: meta.cycleNumber,
        actLost: act,
        lastWords: TRAVELER_META_INFO[id].lastWords,
      }));
      nextEchoes = [...additions, ...nextEchoes].slice(0, 4);
    } else if (endingId === 'delivery' || endingId === 'companionship') {
      // Returning names / sprouting green grants peace to the oldest echo
      nextEchoes = nextEchoes.slice(0, Math.max(0, nextEchoes.length - 1));
    }
  }

  const codexEntries = dedupeStrings([
    ...meta.codexEntries,
    `ending_${endingId}`,
    `cycle_${meta.cycleNumber}_complete`,
    ...(returnedNames.length > 0 ? ['world_source_well'] : []),
    ...(endingId === 'companionship' ? ['world_first_green'] : []),
  ]);

  return {
    cycleNumber: meta.cycleNumber + 1,
    returnedNames,
    unlockedTravelers,
    unlockedEndings,
    previousFadedEchoes: nextEchoes,
    totalPatches: meta.totalPatches + runStats.patchesEarnedThisRun.length,
    totalRunsCompleted: meta.totalRunsCompleted + 1,
    codexEntries,
  };
}

// ============================================================================
// Save Export / Import Validation & UserSettings Sanitization
// ============================================================================

export const SAVE_EXPORT_VERSION = '1.0.0';

const VALID_TRAVELER_IDS = new Set<TravelerId>([
  'ling',
  'yu',
  'yuan',
  'haiweng',
  'tuo',
  'ying',
  'shou',
  'deng',
  'zhou',
  'jiao',
  'zhong',
]);

const VALID_ENDING_IDS = new Set<EndingId>(['delivery', 'cult', 'companionship', 'faded']);
const VALID_TEXT_SPEEDS = new Set<TextSpeed>(['normal', 'fast', 'instant']);

export function sanitizeUserSettings(input?: Partial<UserSettings> | null): UserSettings {
  if (!input || typeof input !== 'object') {
    return { ...DEFAULT_USER_SETTINGS };
  }
  const bgmVolume =
    typeof input.bgmVolume === 'number' && Number.isFinite(input.bgmVolume)
      ? clamp(input.bgmVolume, 0, 1)
      : DEFAULT_USER_SETTINGS.bgmVolume;
  const sfxVolume =
    typeof input.sfxVolume === 'number' && Number.isFinite(input.sfxVolume)
      ? clamp(input.sfxVolume, 0, 1)
      : DEFAULT_USER_SETTINGS.sfxVolume;
  const textSpeed: TextSpeed =
    typeof input.textSpeed === 'string' && VALID_TEXT_SPEEDS.has(input.textSpeed as TextSpeed)
      ? (input.textSpeed as TextSpeed)
      : DEFAULT_USER_SETTINGS.textSpeed;
  const reducedMotion =
    typeof input.reducedMotion === 'boolean'
      ? input.reducedMotion
      : DEFAULT_USER_SETTINGS.reducedMotion;

  return {
    bgmVolume,
    sfxVolume,
    textSpeed,
    reducedMotion,
  };
}

export function buildSaveExportPayload(state: GameState): SaveExportPayload {
  const activeRun: GameState | null =
    state.hasActiveRun && state.screen !== 'ending'
      ? {
          ...state,
          activeColorEvent: 'none',
          colorEventBannerText: null,
          showCodex: false,
          letterModalOpen: false,
          combatImpact: null,
          toastMessage: null,
        }
      : null;

  return {
    version: SAVE_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    meta: state.meta,
    activeRun,
    settings: sanitizeUserSettings(state.settings),
  };
}

export type ParsedSaveImport =
  | { ok: true; payload: SaveExportPayload; message: string }
  | { ok: false; message: string };

export function parseSaveImportPayload(rawJson: string): ParsedSaveImport {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, message: '請貼上或選擇有效的墨卷存檔 JSON 內容。' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, message: '存檔格式無效：無法解析 JSON（請確認內容完整未截斷）。' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, message: '存檔格式無效：最外層必須為 JSON 物件。' };
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.version !== 'string' || obj.version.trim().length === 0) {
    return { ok: false, message: '存檔格式無效：缺少版本標記（version）。' };
  }

  const rawMeta = obj.meta as Record<string, unknown> | undefined;
  if (!rawMeta || typeof rawMeta !== 'object' || Array.isArray(rawMeta)) {
    return { ok: false, message: '存檔格式無效：缺少輪迴紀錄（meta）。' };
  }

  const cycleNumber = rawMeta.cycleNumber;
  if (typeof cycleNumber !== 'number' || !Number.isInteger(cycleNumber) || cycleNumber < 1) {
    return { ok: false, message: '存檔格式無效：輪迴次數（cycleNumber）不合法。' };
  }

  const baseMeta = createInitialMetaProgress();
  const returnedNames = Array.isArray(rawMeta.returnedNames)
    ? rawMeta.returnedNames.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];
  const unlockedTravelers = Array.isArray(rawMeta.unlockedTravelers)
    ? dedupeStrings<TravelerId>([
        'ling',
        ...rawMeta.unlockedTravelers.filter(
          (x): x is TravelerId => typeof x === 'string' && VALID_TRAVELER_IDS.has(x as TravelerId)
        ),
      ])
    : baseMeta.unlockedTravelers;
  const unlockedEndings = Array.isArray(rawMeta.unlockedEndings)
    ? dedupeStrings<EndingId>(
        rawMeta.unlockedEndings.filter(
          (x): x is EndingId => typeof x === 'string' && VALID_ENDING_IDS.has(x as EndingId)
        )
      )
    : [];
  const previousFadedEchoes: FadedEchoRecord[] = Array.isArray(rawMeta.previousFadedEchoes)
    ? rawMeta.previousFadedEchoes
        .filter((item): item is FadedEchoRecord => {
          if (!item || typeof item !== 'object') return false;
          const e = item as Record<string, unknown>;
          return (
            typeof e.travelerId === 'string' &&
            VALID_TRAVELER_IDS.has(e.travelerId as TravelerId) &&
            typeof e.name === 'string' &&
            typeof e.cycleLost === 'number' &&
            (e.actLost === 1 || e.actLost === 2 || e.actLost === 3) &&
            typeof e.lastWords === 'string'
          );
        })
        .slice(0, 6)
    : [];
  const codexEntries = Array.isArray(rawMeta.codexEntries)
    ? dedupeStrings(rawMeta.codexEntries.filter((x): x is string => typeof x === 'string'))
    : baseMeta.codexEntries;

  const meta: MetaProgress = {
    cycleNumber,
    returnedNames: dedupeStrings(returnedNames),
    unlockedTravelers,
    unlockedEndings,
    previousFadedEchoes,
    totalPatches:
      typeof rawMeta.totalPatches === 'number' && rawMeta.totalPatches >= 0
        ? Math.floor(rawMeta.totalPatches)
        : 0,
    totalRunsCompleted:
      typeof rawMeta.totalRunsCompleted === 'number' && rawMeta.totalRunsCompleted >= 0
        ? Math.floor(rawMeta.totalRunsCompleted)
        : 0,
    codexEntries,
  };

  const settings = sanitizeUserSettings(obj.settings as Partial<UserSettings> | undefined);

  let activeRun: GameState | null = null;
  if (obj.activeRun !== null && obj.activeRun !== undefined) {
    if (typeof obj.activeRun !== 'object' || Array.isArray(obj.activeRun)) {
      return { ok: false, message: '存檔格式無效：行旅進度（activeRun）損毀。' };
    }
    const run = obj.activeRun as Partial<GameState>;
    const validAct = run.act === 1 || run.act === 2 || run.act === 3;
    const validParty =
      Array.isArray(run.activePartyIds) &&
      run.activePartyIds.length > 0 &&
      run.activePartyIds.length <= 3 &&
      run.activePartyIds.every((id) => VALID_TRAVELER_IDS.has(id));
    const hasAllTravelers =
      Boolean(run.travelers) &&
      typeof run.travelers === 'object' &&
      Array.from(VALID_TRAVELER_IDS).every((id) => Boolean(run.travelers?.[id]));
    const validNodes = Array.isArray(run.mapNodes) && run.mapNodes.length > 0;

    if (!validAct || !validParty || !hasAllTravelers || !validNodes) {
      return {
        ok: false,
        message: '存檔格式無效：行旅進度缺少必要節點或旅人資料。',
      };
    }

    const travelers = run.travelers as Record<TravelerId, TravelerState>;
    const activePartyIds = run.activePartyIds as TravelerId[];

    activeRun = {
      ...(run as GameState),
      hasActiveRun: true,
      meta,
      settings,
      journeyLog: Array.isArray(run.journeyLog) ? run.journeyLog : [],
      activeSynergies: getActiveSynergies(activePartyIds, travelers, run.combat ?? null),
      letterModalOpen: false,
      combatImpact: null,
      activeColorEvent: 'none',
      colorEventBannerText: null,
      showCodex: false,
      toastMessage: null,
    };
  }

  return {
    ok: true,
    payload: {
      version: obj.version,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      meta,
      activeRun,
      settings,
    },
    message: activeRun
      ? `已載入第 ${meta.cycleNumber} 輪墨卷存檔（第 ${activeRun.act} 幕・已歸還 ${meta.returnedNames.length} 個名字）。`
      : `已載入第 ${meta.cycleNumber} 輪輪迴紀錄（已歸還 ${meta.returnedNames.length} 個名字、解鎖 ${meta.unlockedEndings.length} 個結局）。`,
  };
}
