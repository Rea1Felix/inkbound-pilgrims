// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Ink Road Map Generator & Travel Engine
// Owned exclusively by @gameplay.
// ============================================================================

import {
  FADING_STAGE_META,
  FadingStage,
  MAP_NODE_META,
  MapNode,
  MapNodeType,
  NarrativeEvent,
  StoryAct,
  TravelerId,
  TravelerState,
} from '../types/game';
import { getFadingStage } from './combatEngine';
import { getSynergyTravelDiscount } from './synergies';

export const LANTERN_REVEAL_INK_COST = 6;

export interface TravelCostBreakdown {
  baseCost: number;
  totalCost: number;
  discount: number;
  reasons: string[];
}

export interface LanternRevealResult {
  success: boolean;
  nodes: MapNode[];
  travelers: Record<TravelerId, TravelerState>;
  revealedNodeIds: string[];
  revealedNodeNames: string[];
  inkCost: number;
  message: string;
  previousStage?: FadingStage;
  newStage?: FadingStage;
  stageDeepened: boolean;
}

export interface LanternAvailability {
  canUse: boolean;
  hasDeng: boolean;
  inkCost: number;
  dengInk: number;
  hiddenAheadCount: number;
  reason?: string;
}

export interface ScoutPreviewInfo {
  hasScout: boolean;
  dangerLevel: 1 | 2 | 3;
  dangerLabel: string;
  hasCombat: boolean;
  hasEvent: boolean;
  isClimax: boolean;
  hintText: string;
  tags: string[];
}

// ============================================================================
// Deterministic Seeded PRNG (Mulberry32)
// ============================================================================

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function jitter(rng: () => number, amount: number): number {
  return Math.round(((rng() * 2 - 1) * amount) * 10) / 10;
}

const DANGER_LABELS: Record<1 | 2 | 3, string> = {
  1: '平靜',
  2: '微險',
  3: '危途',
};

const FADING_RANK: Record<FadingStage, number> = {
  vivid: 0,
  pale: 1,
  missing: 2,
  outline: 3,
  white: 4,
};

// ============================================================================
// 3-Act Branching Ink Road Generator (Coordinates normalized 0..100)
// ============================================================================

function buildAct1Nodes(rng: () => number, storyFlags: string[]): MapNode[] {
  const revealAll = storyFlags.includes('reveal_act1_unwritten');

  return [
    // Col 0 — Starting Station
    {
      id: 'act1_c0_station',
      act: 1,
      col: 0,
      row: 1,
      x: 7,
      y: 50,
      type: 'station',
      name: '起點驛站',
      subtitle: '忠守著掛滿舊信的木牆',
      hiddenUntilLit: false,
      revealed: true,
      visited: true,
      nextIds: ['act1_c1_wasteland', 'act1_c1_outpost'],
      baseInkCost: 0,
      dangerLevel: 1,
      scoutHint: '墨途起點，牆上仍留著未送達的信件與舊地圖。',
    },

    // Col 1 — Opening Fork
    {
      id: 'act1_c1_wasteland',
      act: 1,
      col: 1,
      row: 0,
      x: 23 + jitter(rng, 1.5),
      y: 28 + jitter(rng, 2.5),
      type: 'wasteland',
      name: '白草荒野',
      subtitle: '薄墨枯草間有空殼徘徊',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c2_ruins', 'act1_c2_camp'],
      baseInkCost: 4,
      combatEncounterId: 'act1_wasteland_walkers',
      dangerLevel: 1,
      scoutHint: '前方有空白獸遊蕩；可用鈴聲驅散，或餵墨度化喚回名字。',
    },
    {
      id: 'act1_c1_outpost',
      act: 1,
      col: 1,
      row: 2,
      x: 23 + jitter(rng, 1.5),
      y: 72 + jitter(rng, 2.5),
      type: 'station',
      name: '斷橋信亭',
      subtitle: '半褪色的路碑與避風旅人',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c2_camp', 'act1_c2_market'],
      baseInkCost: 3,
      dangerLevel: 1,
      scoutHint: '信亭下似有獨行旅人駐足，或許能結識同伴或探得行路情報。',
    },

    // Col 2 — Three Distinct Lanes
    {
      id: 'act1_c2_ruins',
      act: 1,
      col: 2,
      row: 0,
      x: 41 + jitter(rng, 1.5),
      y: 21 + jitter(rng, 2),
      type: 'ruined_village',
      name: '舊墨碑林',
      subtitle: '傾倒的石碑間傳來殘頁低語',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c3_unwritten', 'act1_c3_leech'],
      baseInkCost: 4,
      combatEncounterId: 'act1_whisper_ruins',
      dangerLevel: 2,
      scoutHint: '殘頁低語盤踞石碑之間，戰勝或度化皆可收穫濃墨。',
    },
    {
      id: 'act1_c2_camp',
      act: 1,
      col: 2,
      row: 1,
      x: 41 + jitter(rng, 1.5),
      y: 51 + jitter(rng, 2),
      type: 'camp',
      name: '枯井小營',
      subtitle: '背風岩縫，適合生燈補墨',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c3_unwritten', 'act1_c3_leech', 'act1_c3_valley'],
      baseInkCost: 2,
      dangerLevel: 1,
      scoutHint: '安全營地：可補墨休整、調整三人出戰陣容並聆聽夜話。',
    },
    {
      id: 'act1_c2_market',
      act: 1,
      col: 2,
      row: 2,
      x: 41 + jitter(rng, 1.5),
      y: 80 + jitter(rng, 2),
      type: 'market',
      name: '馱的草市',
      subtitle: '行商帆棚在白原邊緣搖曳',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c3_leech', 'act1_c3_valley'],
      baseInkCost: 3,
      dangerLevel: 1,
      scoutHint: '行商市集：可購買墨瓶、失落名卷與行路遺物（馱同行享折扣）。',
    },

    // Col 3 — Hidden Unwritten Shortcut + Main Hazards
    {
      id: 'act1_c3_unwritten',
      act: 1,
      col: 3,
      row: 0,
      x: 59 + jitter(rng, 1.2),
      y: 18 + jitter(rng, 1.8),
      type: 'unwritten',
      name: '未寫之處・古紙隙',
      subtitle: '白霧覆蓋的秘徑，隱有古墨微香',
      hiddenUntilLit: true,
      revealed: revealAll,
      visited: false,
      nextIds: ['act1_c4_camp', 'act1_c5_danshui'],
      baseInkCost: 2,
      combatEncounterId: 'act1_unwritten_hollow',
      dangerLevel: 2,
      scoutHint: '【未寫秘徑】點燈顯形之捷徑，可直抵淡水村並藏有古代殘墨。',
    },
    {
      id: 'act1_c3_leech',
      act: 1,
      col: 3,
      row: 1,
      x: 59 + jitter(rng, 1.5),
      y: 50 + jitter(rng, 2),
      type: 'wasteland',
      name: '墨蛭澤地',
      subtitle: '紙面滲出微濕墨漬，隱白伏伺',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c4_camp', 'act1_c4_ruins'],
      baseInkCost: 5,
      combatEncounterId: 'act1_leech_ambush',
      dangerLevel: 2,
      scoutHint: '墨蛭擅長「隱白」伏擊，建議攜帶燈光揭露或以鈴聲震懾。',
    },
    {
      id: 'act1_c3_valley',
      act: 1,
      col: 3,
      row: 2,
      x: 59 + jitter(rng, 1.5),
      y: 80 + jitter(rng, 2),
      type: 'wasteland',
      name: '無聲風谷',
      subtitle: '風中飄蕩零碎的名字與舊紙片',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c4_camp', 'act1_c4_ruins'],
      baseInkCost: 4,
      dangerLevel: 1,
      scoutHint: '風谷偶有奇遇與迷途旅人，亦可能拾得殘缺名字。',
    },

    // Col 4 — Pre-Climax Preparation
    {
      id: 'act1_c4_camp',
      act: 1,
      col: 4,
      row: 0,
      x: 76 + jitter(rng, 1.2),
      y: 33 + jitter(rng, 2),
      type: 'camp',
      name: '村外燈坪',
      subtitle: '淡水村前最後一盞溫暖營火',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c5_danshui'],
      baseInkCost: 2,
      dangerLevel: 1,
      scoutHint: '淡水村前最後營地，建議在此補墨、編隊並開啟營地夜話。',
    },
    {
      id: 'act1_c4_ruins',
      act: 1,
      col: 4,
      row: 2,
      x: 76 + jitter(rng, 1.2),
      y: 69 + jitter(rng, 2),
      type: 'ruined_village',
      name: '渡口殘坊',
      subtitle: '乾涸河床邊僅餘輪廓的舊渡舟',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act1_c5_danshui'],
      baseInkCost: 3,
      dangerLevel: 2,
      scoutHint: '淡水村舊渡口，殘留著村莊褪色前的記憶與線索。',
    },

    // Col 5 — Act 1 Climax: 淡水村
    {
      id: 'act1_c5_danshui',
      act: 1,
      col: 5,
      row: 1,
      x: 92,
      y: 50,
      type: 'ruined_village',
      name: '廢村「淡水村」',
      subtitle: '整村僅餘輪廓，村長守著最後一個名字',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: [],
      baseInkCost: 3,
      eventId: 'act1_danshui_village',
      dangerLevel: 2,
      isActClimax: true,
      scoutHint: '第一幕終點：整座村莊即將歸白，等待信使完成首次「歸還」。',
    },
  ];
}

function buildAct2Nodes(rng: () => number, storyFlags: string[]): MapNode[] {
  const revealAll = storyFlags.includes('reveal_act2_unwritten');
  const hasJiaoHint = storyFlags.includes('jiao_seed_discovered');

  return [
    // Col 0 — Border Station
    {
      id: 'act2_c0_station',
      act: 2,
      col: 0,
      row: 1,
      x: 7,
      y: 50,
      type: 'station',
      name: '界碑驛站',
      subtitle: '骨幡現於地平線，教團已開始攔截信使',
      hiddenUntilLit: false,
      revealed: true,
      visited: true,
      nextIds: ['act2_c1_market', 'act2_c1_cult_gate'],
      baseInkCost: 0,
      dangerLevel: 1,
      scoutHint: '第二幕起點：可往北入行商市集，或直面骸原邊哨。',
    },

    // Col 1 — Market vs Cult Outpost
    {
      id: 'act2_c1_market',
      act: 2,
      col: 1,
      row: 0,
      x: 22 + jitter(rng, 1.5),
      y: 28 + jitter(rng, 2.5),
      type: 'market',
      name: '行商市集・百名攤',
      subtitle: '墨價起伏，名字與皮毛的黑市交會處',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c2_unwritten', 'act2_c2_wasteland'],
      baseInkCost: 3,
      dangerLevel: 1,
      scoutHint: '馱的主場市集：可探聽名字買家情報並交易稀缺墨卷。',
    },
    {
      id: 'act2_c1_cult_gate',
      act: 2,
      col: 1,
      row: 2,
      x: 22 + jitter(rng, 1.5),
      y: 72 + jitter(rng, 2.5),
      type: 'cult_territory',
      name: '骨幡哨口',
      subtitle: '骷髏教團截留信使的第一道關卡',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c2_wasteland', 'act2_c2_cult_camp'],
      baseInkCost: 4,
      combatEncounterId: 'act2_cult_patrol',
      dangerLevel: 2,
      scoutHint: '教團巡哨盤查來客，敵人擅長詛咒與奪墨。',
    },

    // Col 2 — Unwritten Grave, Crack-Paper Wasteland, Register Tent
    {
      id: 'act2_c2_unwritten',
      act: 2,
      col: 2,
      row: 0,
      x: 39 + jitter(rng, 1.2),
      y: 17 + jitter(rng, 1.8),
      type: 'unwritten',
      name: '未寫之處・無名荒塚',
      subtitle: '白霧深處留有微弱的角獸足跡',
      hiddenUntilLit: true,
      revealed: revealAll,
      visited: false,
      nextIds: ['act2_c3_unwritten_seed', 'act2_c3_camp'],
      baseInkCost: 2,
      combatEncounterId: 'act2_unwritten_echoes',
      dangerLevel: 2,
      scoutHint: '【未寫秘徑】可繞過教團主道，並藏有過往旅人的殘響與古墨。',
    },
    {
      id: 'act2_c2_wasteland',
      act: 2,
      col: 2,
      row: 1,
      x: 39 + jitter(rng, 1.5),
      y: 50 + jitter(rng, 2),
      type: 'wasteland',
      name: '裂紙荒原',
      subtitle: '飢渴的空白獸群在白原成群遊蕩',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c3_unwritten_seed', 'act2_c3_camp', 'act2_c3_cult_altar'],
      baseInkCost: 5,
      combatEncounterId: 'act2_wasteland_pack',
      dangerLevel: 2,
      scoutHint: '荒原耗墨較重（影同行可減耗），前方有空白獸群聚集。',
    },
    {
      id: 'act2_c2_cult_camp',
      act: 2,
      col: 2,
      row: 2,
      x: 39 + jitter(rng, 1.5),
      y: 81 + jitter(rng, 2),
      type: 'cult_territory',
      name: '抄名帳篷',
      subtitle: '骷髏教團抄錄褪色者名冊的營地',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c3_camp', 'act2_c3_cult_altar'],
      baseInkCost: 4,
      dangerLevel: 2,
      scoutHint: '教團領地事件：似有叛逃者與遺失名冊的蹤跡。',
    },

    // Col 3 — Jiao's Unwritten Relic, Shelter Camp, Cult Altar
    {
      id: 'act2_c3_unwritten_seed',
      act: 2,
      col: 3,
      row: 0,
      x: 57 + jitter(rng, 1.2),
      y: 18 + jitter(rng, 1.8),
      type: 'unwritten',
      name: '未寫之處・舊囊遺址',
      subtitle: '白紙夾縫中埋著無人記得的信物',
      hiddenUntilLit: true,
      revealed: revealAll,
      visited: false,
      nextIds: ['act2_c4_market', 'act2_c4_camp'],
      baseInkCost: 2,
      dangerLevel: 1,
      scoutHint: hasJiaoHint
        ? '【未寫秘徑】角行囊中的微動正指向此處，隱藏結局的關鍵就在霧後！'
        : '【未寫秘徑】燈火能照出一段被抹去的舊路，似與褪色者「角」有所牽連。',
    },
    {
      id: 'act2_c3_camp',
      act: 2,
      col: 3,
      row: 1,
      x: 57 + jitter(rng, 1.5),
      y: 51 + jitter(rng, 2),
      type: 'camp',
      name: '避風骨棚',
      subtitle: '遠離祭壇的簡陋營地，燈火尚暖',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c4_market', 'act2_c4_camp', 'act2_c4_zealots'],
      baseInkCost: 2,
      dangerLevel: 1,
      scoutHint: '安全營地：可休整補墨、編排戰隊並觸發深入夜話。',
    },
    {
      id: 'act2_c3_cult_altar',
      act: 2,
      col: 3,
      row: 2,
      x: 57 + jitter(rng, 1.5),
      y: 80 + jitter(rng, 2),
      type: 'cult_territory',
      name: '收名祭壇',
      subtitle: '插滿骷髏杖的平原儀場，空氣沉重如濃墨',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c4_camp', 'act2_c4_zealots'],
      baseInkCost: 4,
      dangerLevel: 3,
      scoutHint: '教團深處事件：你的抉擇將牽動教團、行商與信使的立場。',
    },

    // Col 4 — Pre-Haiyuan Approaches
    {
      id: 'act2_c4_market',
      act: 2,
      col: 4,
      row: 0,
      x: 75 + jitter(rng, 1.2),
      y: 23 + jitter(rng, 1.8),
      type: 'market',
      name: '荒原黑市',
      subtitle: '骸原邊緣的秘貨車隊，售賣稀罕墨卷',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c5_haiyuan'],
      baseInkCost: 3,
      dangerLevel: 1,
      scoutHint: '骸原前最後市集，可添置濃墨與護身遺物以備強敵。',
    },
    {
      id: 'act2_c4_camp',
      act: 2,
      col: 4,
      row: 1,
      x: 75 + jitter(rng, 1.2),
      y: 52 + jitter(rng, 1.8),
      type: 'camp',
      name: '骸原前營',
      subtitle: '遙望骸原深處巨影的最後營火',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c5_haiyuan'],
      baseInkCost: 2,
      dangerLevel: 1,
      scoutHint: '決戰前最後營地，強烈建議補滿墨量並檢視陣容。',
    },
    {
      id: 'act2_c4_zealots',
      act: 2,
      col: 4,
      row: 2,
      x: 75 + jitter(rng, 1.2),
      y: 80 + jitter(rng, 1.8),
      type: 'cult_territory',
      name: '執杖者陣列',
      subtitle: '骸翁麾下的精銳執杖者封鎖前路',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act2_c5_haiyuan'],
      baseInkCost: 4,
      combatEncounterId: 'act2_haiyuan_zealots',
      dangerLevel: 3,
      scoutHint: '高危戰鬥：突破執杖者防線可奪回被囚名字與豐厚墨量。',
    },

    // Col 5 — Act 2 Climax: 骸原深處 (骸翁 & 未名)
    {
      id: 'act2_c5_haiyuan',
      act: 2,
      col: 5,
      row: 1,
      x: 92,
      y: 50,
      type: 'cult_territory',
      name: '骸原深處・未名之檻',
      subtitle: '骸翁與被圈養的巨大空白獸「未名」在此等候',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: [],
      baseInkCost: 4,
      eventId: 'act2_haiyuan_climax',
      combatEncounterId: 'boss_unnamed_titan',
      dangerLevel: 3,
      isActClimax: true,
      scoutHint: '第二幕終點：直面骸翁的詰問，以及吞噬萬名的巨獸「未名」。',
    },
  ];
}

function buildAct3Nodes(rng: () => number, storyFlags: string[]): MapNode[] {
  const revealAll = storyFlags.includes('reveal_act3_unwritten');
  const hasJiaoComplete = storyFlags.includes('jiao_quest_complete');

  return [
    // Col 0 — Final Border Station
    {
      id: 'act3_c0_station',
      act: 3,
      col: 0,
      row: 1,
      x: 7,
      y: 50,
      type: 'station',
      name: '末站・白邊碑',
      subtitle: '墨途最後一處界碑，前方幾乎已無墨跡',
      hiddenUntilLit: false,
      revealed: true,
      visited: true,
      nextIds: ['act3_c1_margin', 'act3_c1_ruins'],
      baseInkCost: 0,
      dangerLevel: 1,
      scoutHint: '第三幕起點：源頭之井已在極白彼端，步步皆須珍惜殘墨。',
    },

    // Col 1 — White Margin vs Ancient Courier Cairn
    {
      id: 'act3_c1_margin',
      act: 3,
      col: 1,
      row: 0,
      x: 23 + jitter(rng, 1.5),
      y: 29 + jitter(rng, 2.2),
      type: 'wasteland',
      name: '極白邊界',
      subtitle: '天地融成無邊白紙，每一步都極耗墨跡',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act3_c2_unwritten', 'act3_c2_choir'],
      baseInkCost: 6,
      combatEncounterId: 'act3_white_margin',
      dangerLevel: 3,
      scoutHint: '極耗墨的極白荒原（影與忠可大幅減耗），前路有高階空白獸。',
    },
    {
      id: 'act3_c1_ruins',
      act: 3,
      col: 1,
      row: 2,
      x: 23 + jitter(rng, 1.5),
      y: 72 + jitter(rng, 2.2),
      type: 'ruined_village',
      name: '古信使遺塚',
      subtitle: '歷代未能抵井的信使留下的石堆與殘信',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act3_c2_choir', 'act3_c2_market'],
      baseInkCost: 4,
      dangerLevel: 2,
      scoutHint: '遺塚藏著過往輪迴的隻字片語，或可尋獲舊信使留下的殘墨。',
    },

    // Col 2 — Ancient Ink Ruins (Unwritten), Hollow Choir, End Market
    {
      id: 'act3_c2_unwritten',
      act: 3,
      col: 2,
      row: 0,
      x: 41 + jitter(rng, 1.2),
      y: 18 + jitter(rng, 1.8),
      type: 'unwritten',
      name: '未寫之處・初墨遺址',
      subtitle: '白紙深處的古老墨井殘跡，靜默回響',
      hiddenUntilLit: true,
      revealed: revealAll,
      visited: false,
      nextIds: ['act3_c3_unwritten_shortcut', 'act3_c3_camp'],
      baseInkCost: 2,
      combatEncounterId: 'act3_unwritten_memory',
      dangerLevel: 3,
      scoutHint: '【未寫秘徑】照亮可探訪初墨古跡，藏有極稀有的古代墨源。',
    },
    {
      id: 'act3_c2_choir',
      act: 3,
      col: 2,
      row: 1,
      x: 41 + jitter(rng, 1.5),
      y: 50 + jitter(rng, 2),
      type: 'wasteland',
      name: '空殼歌坪',
      subtitle: '無數褪色輪廓面向井的方向無聲低吟',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act3_c3_unwritten_shortcut', 'act3_c3_camp', 'act3_c3_echo_ruins'],
      baseInkCost: 5,
      combatEncounterId: 'act3_hollow_choir',
      dangerLevel: 3,
      scoutHint: '成群高階空白獸聚集於此，善用鈴聲與餵墨可減少傷亡。',
    },
    {
      id: 'act3_c2_market',
      act: 3,
      col: 2,
      row: 2,
      x: 41 + jitter(rng, 1.5),
      y: 80 + jitter(rng, 2),
      type: 'market',
      name: '盡頭尾市',
      subtitle: '世界盡頭最後一頂搖晃的行商帳篷',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act3_c3_camp', 'act3_c3_echo_ruins'],
      baseInkCost: 3,
      dangerLevel: 1,
      scoutHint: '旅途最後市集：可換取終幕濃墨、古卷與探路燈圖。',
    },

    // Col 3 — Secret Shortcut to Well, Quiet Camp, Echo Ruins
    {
      id: 'act3_c3_unwritten_shortcut',
      act: 3,
      col: 3,
      row: 0,
      x: 59 + jitter(rng, 1.2),
      y: 19 + jitter(rng, 1.8),
      type: 'unwritten',
      name: '未寫之處・舊信捷徑',
      subtitle: '似乎是上一輪自己親手留下的微淡腳印',
      hiddenUntilLit: true,
      revealed: revealAll,
      visited: false,
      nextIds: ['act3_c4_vigil_camp', 'act3_c5_well'],
      baseInkCost: 1,
      dangerLevel: 1,
      scoutHint: '【未寫秘徑】幾乎不耗墨的秘密古道，直通井畔營地或源頭之井。',
    },
    {
      id: 'act3_c3_camp',
      act: 3,
      col: 3,
      row: 1,
      x: 59 + jitter(rng, 1.5),
      y: 51 + jitter(rng, 2),
      type: 'camp',
      name: '白霧靜營',
      subtitle: '遠方已能聽見黑井微弱的水聲',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act3_c4_vigil_camp', 'act3_c4_monolith'],
      baseInkCost: 2,
      dangerLevel: 1,
      scoutHint: '靜謐營地：可休整補墨並完成旅人們尚未說完的夜話。',
    },
    {
      id: 'act3_c3_echo_ruins',
      act: 3,
      col: 3,
      row: 2,
      x: 59 + jitter(rng, 1.5),
      y: 80 + jitter(rng, 2),
      type: 'ruined_village',
      name: '回聲廢聚',
      subtitle: '被遺忘的小屋裡仍迴盪著曾經的呼喚',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act3_c4_vigil_camp', 'act3_c4_monolith'],
      baseInkCost: 4,
      dangerLevel: 2,
      scoutHint: '廢聚事件：潛藏著關於歸還代價與角的秘密碎片。',
    },

    // Col 4 — Final Vigil Camp & 300-Year Stone Seat
    {
      id: 'act3_c4_vigil_camp',
      act: 3,
      col: 4,
      row: 0,
      x: 76 + jitter(rng, 1.2),
      y: 33 + jitter(rng, 2),
      type: 'camp',
      name: '井畔燈營',
      subtitle: '抵達源頭之井前最後一次圍燈夜坐',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act3_c5_well'],
      baseInkCost: 2,
      dangerLevel: 1,
      scoutHint: hasJiaoComplete
        ? '最終營地：角的心願已明，整裝後即可步向源頭之井迎向抉擇。'
        : '最終營地：請務必在此補滿墨量、確認隊友夜話，再踏入源頭之井。',
    },
    {
      id: 'act3_c4_monolith',
      act: 3,
      col: 4,
      row: 2,
      x: 76 + jitter(rng, 1.2),
      y: 69 + jitter(rng, 2),
      type: 'station',
      name: '三百年石座',
      subtitle: '守靜坐三百年的舊石碑，刻著歸還代價的殘句',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: ['act3_c5_well'],
      baseInkCost: 3,
      dangerLevel: 2,
      scoutHint: '守井僧團留下的古石座，記載著源頭之井不為人知的秘密。',
    },

    // Col 5 — Final Destination: 源頭之井
    {
      id: 'act3_c5_well',
      act: 3,
      col: 5,
      row: 1,
      x: 92,
      y: 50,
      type: 'well',
      name: '源頭之井',
      subtitle: '世界盡頭唯一會反光的黑井，守正靜候於此',
      hiddenUntilLit: false,
      revealed: true,
      visited: false,
      nextIds: [],
      baseInkCost: 3,
      eventId: 'act3_source_well',
      combatEncounterId: 'boss_well_keeper',
      dangerLevel: 3,
      isActClimax: true,
      scoutHint: '旅途終點：揭開無名之信的真相，決定白境與眾人的命運。',
    },
  ];
}

export function generateActMap(
  act: StoryAct,
  seed?: number,
  storyFlags: string[] = []
): MapNode[] {
  const effectiveSeed = seed ?? act * 7919 + 1337;
  const rng = createRng(effectiveSeed);

  if (act === 1) return buildAct1Nodes(rng, storyFlags);
  if (act === 2) return buildAct2Nodes(rng, storyFlags);
  return buildAct3Nodes(rng, storyFlags);
}

// ============================================================================
// Reachability & Travel Cost
// ============================================================================

export function getReachableNodeIds(
  nodes: MapNode[],
  currentNodeId: string | null
): string[] {
  if (nodes.length === 0) return [];
  const byId = new Map<string, MapNode>(nodes.map((n) => [n.id, n]));

  if (!currentNodeId) {
    return nodes
      .filter((n) => n.col === 0 && n.revealed)
      .map((n) => n.id);
  }

  const current = byId.get(currentNodeId);
  if (!current) return [];

  return current.nextIds.filter((nextId) => {
    const target = byId.get(nextId);
    return Boolean(target && target.revealed && !target.visited);
  });
}

export function calculateTravelInkCost(
  node: MapNode,
  partyIds: TravelerId[],
  travelers: Record<TravelerId, TravelerState>
): TravelCostBreakdown {
  const baseCost = Math.max(0, node.baseInkCost);
  if (baseCost === 0) {
    return { baseCost: 0, totalCost: 0, discount: 0, reasons: [] };
  }

  let discount = 0;
  const reasons: string[] = [];

  const isActiveAndAlive = (id: TravelerId): boolean =>
    partyIds.includes(id) && Boolean(travelers[id]) && travelers[id].ink > 0;

  // 影：荒原路線減耗 -2
  if (node.type === 'wasteland' && isActiveAndAlive('ying')) {
    discount += 2;
    reasons.push('影・荒原識途（-2 墨）');
  }

  // 忠：退役信使老手，全地圖減耗 -2（若在隊中）或 -1（若在營隊同行）
  if (isActiveAndAlive('zhong')) {
    discount += 2;
    reasons.push('忠・四十年墨途（-2 墨）');
  } else if (travelers.zhong?.recruited && travelers.zhong.ink > 0) {
    discount += 1;
    reasons.push('忠・舊路指引（-1 墨）');
  }

  // 燈：走入已點亮的「未寫之處」減耗 -1
  if (node.type === 'unwritten' && isActiveAndAlive('deng')) {
    discount += 1;
    reasons.push('燈・提燈引路（-1 墨）');
  }

  // 鈴 × 忠（老信使步調）：行路耗墨再減 -1（最低 1 墨）
  const synergyDiscount = getSynergyTravelDiscount(partyIds, travelers);
  if (synergyDiscount.discount > 0 && synergyDiscount.reason) {
    discount += synergyDiscount.discount;
    reasons.push(synergyDiscount.reason);
  }

  const totalCost = Math.max(1, baseCost - discount);
  const actualDiscount = Math.max(0, baseCost - totalCost);

  return {
    baseCost,
    totalCost,
    discount: actualDiscount,
    reasons,
  };
}

// ============================================================================
// 燈's Lantern Reveal Mechanic (未寫之處)
// ============================================================================

function findHiddenNodesAhead(nodes: MapNode[], currentNodeId: string | null): MapNode[] {
  const byId = new Map<string, MapNode>(nodes.map((n) => [n.id, n]));
  const current = currentNodeId ? byId.get(currentNodeId) ?? null : null;

  if (!current) {
    return nodes.filter((n) => n.hiddenUntilLit && !n.revealed);
  }

  // Priority 1: directly adjacent unrevealed hidden nodes (1 hop)
  const direct = current.nextIds
    .map((id) => byId.get(id))
    .filter((n): n is MapNode => Boolean(n && n.hiddenUntilLit && !n.revealed));
  if (direct.length > 0) {
    return direct;
  }

  // Priority 2: reachable within 2 hops forward
  const twoHopSet = new Set<string>();
  const twoHop: MapNode[] = [];
  for (const nextId of current.nextIds) {
    const hop1 = byId.get(nextId);
    if (!hop1) continue;
    for (const hop2Id of hop1.nextIds) {
      const hop2 = byId.get(hop2Id);
      if (hop2 && hop2.hiddenUntilLit && !hop2.revealed && !twoHopSet.has(hop2.id)) {
        twoHopSet.add(hop2.id);
        twoHop.push(hop2);
      }
    }
  }
  if (twoHop.length > 0) {
    return twoHop;
  }

  // Priority 3: any remaining hidden node further ahead in this act (nearest column first)
  const ahead = nodes
    .filter((n) => n.hiddenUntilLit && !n.revealed && n.col > current.col)
    .sort((a, b) => a.col - b.col);

  if (ahead.length > 0) {
    const nearestCol = ahead[0].col;
    return ahead.filter((n) => n.col === nearestCol);
  }

  return [];
}

export function canUseLanternReveal(
  nodes: MapNode[],
  currentNodeId: string | null,
  travelers: Record<TravelerId, TravelerState>
): LanternAvailability {
  const deng = travelers.deng;
  const hiddenAhead = findHiddenNodesAhead(nodes, currentNodeId);

  if (!deng || !deng.recruited) {
    return {
      canUse: false,
      hasDeng: false,
      inkCost: LANTERN_REVEAL_INK_COST,
      dengInk: 0,
      hiddenAheadCount: hiddenAhead.length,
      reason: '隊伍中尚未招募持燈人「燈」。',
    };
  }

  if (hiddenAhead.length === 0) {
    return {
      canUse: false,
      hasDeng: true,
      inkCost: LANTERN_REVEAL_INK_COST,
      dengInk: deng.ink,
      hiddenAheadCount: 0,
      reason: '前方白霧之中已無尚未顯形的「未寫之處」。',
    };
  }

  if (deng.ink <= LANTERN_REVEAL_INK_COST) {
    return {
      canUse: false,
      hasDeng: true,
      inkCost: LANTERN_REVEAL_INK_COST,
      dengInk: deng.ink,
      hiddenAheadCount: hiddenAhead.length,
      reason: `燈的墨跡過淡（需高於 ${LANTERN_REVEAL_INK_COST} 墨方能舉燈，以免如兄長般燃盡）。`,
    };
  }

  return {
    canUse: true,
    hasDeng: true,
    inkCost: LANTERN_REVEAL_INK_COST,
    dengInk: deng.ink,
    hiddenAheadCount: hiddenAhead.length,
  };
}

export function activateLanternReveal(
  nodes: MapNode[],
  currentNodeId: string | null,
  travelers: Record<TravelerId, TravelerState>
): LanternRevealResult {
  const check = canUseLanternReveal(nodes, currentNodeId, travelers);
  if (!check.canUse) {
    return {
      success: false,
      nodes,
      travelers,
      revealedNodeIds: [],
      revealedNodeNames: [],
      inkCost: 0,
      message: check.reason ?? '此刻無法點燈探路。',
      stageDeepened: false,
    };
  }

  const toReveal = findHiddenNodesAhead(nodes, currentNodeId);
  const revealIdSet = new Set(toReveal.map((n) => n.id));
  const nextNodes = nodes.map((n) =>
    revealIdSet.has(n.id) ? { ...n, revealed: true } : n
  );

  const deng = travelers.deng;
  const previousStage = getFadingStage(deng.ink, deng.maxInk);
  const nextInk = Math.max(1, deng.ink - LANTERN_REVEAL_INK_COST);
  const newStage = getFadingStage(nextInk, deng.maxInk);
  const stageDeepened = FADING_RANK[newStage] > FADING_RANK[previousStage];

  const nextTravelers: Record<TravelerId, TravelerState> = {
    ...travelers,
    deng: {
      ...deng,
      ink: nextInk,
    },
  };

  const revealedNodeIds = toReveal.map((n) => n.id);
  const revealedNodeNames = toReveal.map((n) => n.name);

  const fadeNote = stageDeepened
    ? `（燈燃墨 -${LANTERN_REVEAL_INK_COST}，褪入「${FADING_STAGE_META[newStage].char}」階）`
    : `（燈燃墨 -${LANTERN_REVEAL_INK_COST}）`;

  const message = `燈火照散白霧，顯現秘徑「${revealedNodeNames.join('、')}」！${fadeNote}`;

  return {
    success: true,
    nodes: nextNodes,
    travelers: nextTravelers,
    revealedNodeIds,
    revealedNodeNames,
    inkCost: LANTERN_REVEAL_INK_COST,
    message,
    previousStage,
    newStage,
    stageDeepened,
  };
}

// ============================================================================
// 羽's Scout Preview
// ============================================================================

export function getScoutPreview(
  node: MapNode,
  partyIds: TravelerId[]
): ScoutPreviewInfo {
  const hasScout = partyIds.includes('yu');
  const dangerLevel: 1 | 2 | 3 = node.dangerLevel ?? 1;
  const dangerLabel = DANGER_LABELS[dangerLevel];
  const hasCombat = Boolean(node.combatEncounterId);
  const hasEvent = Boolean(node.eventId) || (!hasCombat && node.type !== 'camp' && node.type !== 'market');
  const isClimax = Boolean(node.isActClimax);

  const nodeMeta = MAP_NODE_META[node.type];

  if (!hasScout) {
    const basicTags: string[] = [nodeMeta.label];
    if (isClimax) basicTags.push('幕末關鍵');
    if (node.type === 'unwritten') basicTags.push('未寫秘徑');

    return {
      hasScout: false,
      dangerLevel,
      dangerLabel: isClimax ? '關鍵' : '未知',
      hasCombat,
      hasEvent,
      isClimax,
      hintText: isClimax
        ? node.scoutHint ?? nodeMeta.description
        : `${nodeMeta.description}（若帶斥候「羽」同行，可預覽危機與事件。）`,
      tags: basicTags,
    };
  }

  const tags: string[] = [nodeMeta.label, `危度・${dangerLabel}`];
  if (isClimax) tags.push('主線終點');
  if (hasCombat) tags.push(node.combatEncounterId?.startsWith('boss_') ? '首領決戰' : '敵影埋伏');
  if (node.type === 'camp') tags.push('補墨・夜話');
  if (node.type === 'market') tags.push('墨價・交易');
  if (node.type === 'unwritten') tags.push('隱藏捷徑');
  if (node.type === 'wasteland') tags.push('可度化空白獸');

  return {
    hasScout: true,
    dangerLevel,
    dangerLabel,
    hasCombat,
    hasEvent,
    isClimax,
    hintText: node.scoutHint ?? nodeMeta.description,
    tags,
  };
}

// ============================================================================
// Contextual Event Selector Helper (for map & test simulations)
// ============================================================================

export function selectEventForNode(
  node: MapNode,
  events: NarrativeEvent[],
  seenEventIds: string[],
  storyFlags: string[],
  travelers: Record<TravelerId, TravelerState>
): NarrativeEvent | null {
  if (node.eventId) {
    const exact = events.find((e) => e.id === node.eventId);
    if (exact) return exact;
  }

  const eligible = events.filter((ev) => {
    if (ev.isStoryBeat) return false;
    if (ev.act !== 'any' && ev.act !== node.act) return false;
    if (ev.nodeTypes && ev.nodeTypes.length > 0 && !ev.nodeTypes.includes(node.type)) {
      return false;
    }
    if (ev.requiresFlag && !storyFlags.includes(ev.requiresFlag)) return false;
    if (ev.forbidsFlag && storyFlags.includes(ev.forbidsFlag)) return false;
    if (ev.unique && seenEventIds.includes(ev.id)) return false;
    return true;
  });

  if (eligible.length === 0) return null;

  const unseen = eligible.filter((ev) => !seenEventIds.includes(ev.id));
  const pool = unseen.length > 0 ? unseen : eligible;

  // Prioritize events that recruit a missing companion or advance Jiao's quest
  const priority = pool.find((ev) =>
    ev.choices.some(
      (c) =>
        (c.reward?.recruitTraveler && !travelers[c.reward.recruitTraveler]?.recruited) ||
        c.reward?.advanceQuestFor === 'jiao'
    )
  );
  if (priority) return priority;

  const idx = (node.act * 13 + node.col * 5 + node.row * 3) % pool.length;
  return pool[idx];
}

export function revealAllNodesForAct(nodes: MapNode[]): MapNode[] {
  return nodes.map((n) => (n.hiddenUntilLit ? { ...n, revealed: true } : n));
}
