// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Shared Core Types & Contracts
// Owned exclusively by @architect. All modules conform 100% to these types.
// ============================================================================

export type TravelerId =
  | 'ling'    // 01 鈴 — 狐狸／信使
  | 'yu'      // 02 羽 — 小鳥／斥候
  | 'yuan'    // 03 圓 — 小龍／法師
  | 'haiweng' // 04 骸翁 — 公羊／祭司
  | 'tuo'     // 05 馱 — 氂牛／行商
  | 'ying'    // 06 影 — 狼／遊俠
  | 'shou'    // 07 守 — 熊貓／武僧
  | 'deng'    // 08 燈 — 兔子／持燈人
  | 'zhou'    // 09 咒 — 貓／咒術師
  | 'jiao'    // 10 角 — 角獸／褪色者
  | 'zhong';  // 11 忠 — 狗／退役信使

export const TRAVELER_PORTRAIT_PATHS: Record<TravelerId, string> = {
  ling: '/assets/characters/01-fox-courier.webp',
  yu: '/assets/characters/02-bird-scout.webp',
  yuan: '/assets/characters/03-dragon-mage.webp',
  haiweng: '/assets/characters/04-ram-priest.webp',
  tuo: '/assets/characters/05-yak-merchant.webp',
  ying: '/assets/characters/06-wolf-ranger.webp',
  shou: '/assets/characters/07-panda-monk.webp',
  deng: '/assets/characters/08-rabbit-lantern.webp',
  zhou: '/assets/characters/09-cat-warlock.webp',
  jiao: '/assets/characters/10-horned-faded.webp',
  zhong: '/assets/characters/11-dog-courier.webp',
};

/** Resolve public/ asset path against Vite BASE_URL (supports '/' and '/inkbound-pilgrims/') */
export function resolveAssetUrl(path: string): string {
  const base =
    (typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
    '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const trimmed = path.replace(/^\/+/, '');
  return `${normalizedBase}${trimmed}`;
}

/** 褪色五階（含滿墨狀態）：滿(>75%) → 淡(50-75%) → 缺(25-50%) → 輪(1-25%) → 白(0%) */
export type FadingStage = 'vivid' | 'pale' | 'missing' | 'outline' | 'white';

export const FADING_STAGE_META: Record<
  FadingStage,
  { char: string; name: string; summary: string }
> = {
  vivid: { char: '滿', name: '濃墨', summary: '墨跡飽滿，形神俱全。' },
  pale: { char: '淡', name: '淡墨', summary: '墨色轉淺，邊緣微散。' },
  missing: { char: '缺', name: '缺顏', summary: '五官漸隱，記憶開始剝落。' },
  outline: { char: '輪', name: '殘輪', summary: '僅餘輪廓與雙眼，瀕臨遺忘。' },
  white: { char: '白', name: '歸白', summary: '徹底褪色，宛若未曾存在。' },
};

export type FactionId = 'couriers' | 'cult' | 'merchants' | 'monks';

export const FACTION_META: Record<
  FactionId,
  { name: string; creed: string; symbol: InkSymbolId }
> = {
  couriers: {
    name: '信使公會',
    creed: '送達即被記住，墨途永不斷絕。',
    symbol: 'bell',
  },
  cult: {
    name: '骷髏教團',
    creed: '墨應陪主人淡去，不當交予冷井。',
    symbol: 'skull',
  },
  merchants: {
    name: '行商公會',
    creed: '墨是通貨，名字是最昂貴的貨物。',
    symbol: 'satchel',
  },
  monks: {
    name: '守井僧團',
    creed: '井不白贈永恆，一切記憶皆有代價。',
    symbol: 'bamboo',
  },
};

export type StoryAct = 1 | 2 | 3;

export type EndingId = 'delivery' | 'cult' | 'companionship' | 'faded';

export type GameScreen =
  | 'title'
  | 'prologue'
  | 'map'
  | 'event'
  | 'combat'
  | 'camp'
  | 'market'
  | 'act_transition'
  | 'ending';

/** 全遊戲僅有的兩處色彩事件：歸還之金、陪伴之綠 */
export type ActiveColorEvent = 'none' | 'gold_return' | 'green_sprout';

export type InkSymbolId =
  | 'bell'
  | 'feather'
  | 'orb'
  | 'skull'
  | 'satchel'
  | 'wolf_blade'
  | 'bamboo'
  | 'lantern'
  | 'crescent'
  | 'horns'
  | 'envelope'
  | 'ink_drop'
  | 'seed'
  | 'well'
  | 'camp'
  | 'market'
  | 'wasteland'
  | 'village'
  | 'unwritten'
  | 'station'
  | 'cult'
  | 'patch'
  | 'scroll'
  | 'shield'
  | 'eye';

export type SoundCue =
  | 'bell'
  | 'brush'
  | 'lantern'
  | 'whisper'
  | 'ink_mend'
  | 'ink_spend'
  | 'hit'
  | 'curse'
  | 'gold_return'
  | 'green_sprout'
  | 'page_turn'
  | 'camp_fire';

export type AmbienceMood = 'title' | 'road' | 'combat' | 'camp' | 'well' | 'silent';

// ============================================================================
// Skills, Travelers, Cloak Patches
// ============================================================================

export type SkillType =
  | 'bell'
  | 'lantern'
  | 'attack'
  | 'feed'
  | 'curse'
  | 'guard'
  | 'heal'
  | 'steal';

export type SkillTargetType =
  | 'single_enemy'
  | 'all_enemies'
  | 'single_ally'
  | 'all_allies'
  | 'self';

export interface SkillEffect {
  damage?: number;
  healInk?: number;
  feedAmount?: number;
  shield?: number;
  staggerBlankBeast?: boolean;
  revealConcealed?: boolean;
  stealInk?: number;
  applyWeaken?: number;
  applyEvade?: number;
  inspireBonus?: number;
  cleanse?: boolean;
  selfSacrifice?: boolean;
  resonanceWithJiao?: boolean;
}

export interface SkillDefinition {
  id: string;
  name: string;
  costInk: number;
  type: SkillType;
  targetType: SkillTargetType;
  description: string;
  flavorQuote?: string;
  icon: InkSymbolId;
  effects: SkillEffect;
}

export type TravelerPassiveTag =
  | 'bell_dispel'
  | 'scout_preview'
  | 'ink_blood_surge'
  | 'cult_sacrifice'
  | 'merchant_discount'
  | 'wasteland_strider'
  | 'camp_mend_bonus'
  | 'lantern_reveal'
  | 'name_siphon'
  | 'faded_immunity'
  | 'veteran_road';

export interface TravelerPassive {
  id: string;
  name: string;
  description: string;
  effectTag: TravelerPassiveTag;
}

export interface CloakPatch {
  id: string;
  name: string;
  description: string;
  motif: InkSymbolId;
  earnedFrom: string;
  bonusText?: string;
  inkBonus?: number;
}

export interface TravelerDefinition {
  id: TravelerId;
  name: string;
  title: string;
  species: string;
  role: string;
  signatureItem: string;
  portraitPath: string;
  symbol: InkSymbolId;
  faction: FactionId | 'none';
  maxInk: number;
  startingInk: number;
  startsRecruited: boolean;
  unlockableFromStart: boolean;
  bio: string;
  storyHook: string;
  passive: TravelerPassive;
  skills: SkillDefinition[];
  fadingBarks: Record<Exclude<FadingStage, 'vivid'>, string>;
  combatQuotes: {
    turnStart: string;
    castSkill: string;
    hurt: string;
    healed: string;
  };
}

export interface TravelerState {
  id: TravelerId;
  ink: number;
  maxInk: number;
  shield: number;
  evadeTurns: number;
  inspiredBonus: number;
  cursedTurns: number;
  recruited: boolean;
  inParty: boolean;
  cloakPatches: CloakPatch[];
  personalQuestStage: number;
  fadedCount: number;
}

// ============================================================================
// Enemies & Combat
// ============================================================================

export type EnemyArtId =
  | 'faceless_walker'
  | 'ink_leech'
  | 'torn_whisper'
  | 'hollow_pilgrim'
  | 'cult_acolyte'
  | 'skull_elder_haiweng'
  | 'unnamed_titan'
  | 'well_keeper_shou'
  | 'faded_echo';

export type EnemyIntentType =
  | 'drain_ink'
  | 'heavy_blot'
  | 'conceal'
  | 'curse'
  | 'summon_mist'
  | 'devour_name'
  | 'ward'
  | 'ritual';

export interface EnemyIntent {
  type: EnemyIntentType;
  label: string;
  value: number;
  targetAll?: boolean;
  description: string;
}

export interface EnemyDefinition {
  id: string;
  name: string;
  subtitle: string;
  artId: EnemyArtId;
  act: StoryAct;
  maxInk: number;
  isBlankBeast: boolean;
  isBoss?: boolean;
  startsConcealed?: boolean;
  fedThreshold: number;
  inkReward: number;
  pacifyRewardName?: string;
  pacifyPatch?: CloakPatch;
  lore: string;
  defeatText: string;
  pacifyText: string;
  intents: EnemyIntent[];
}

export interface CombatEnemyState {
  instanceId: string;
  definitionId: string;
  name: string;
  subtitle: string;
  artId: EnemyArtId;
  ink: number;
  maxInk: number;
  shield: number;
  concealed: boolean;
  staggered: boolean;
  weakenedTurns: number;
  fedProgress: number;
  fedThreshold: number;
  pacified: boolean;
  defeated: boolean;
  isBlankBeast: boolean;
  isBoss?: boolean;
  isPreviousCycleEcho?: boolean;
  sourceTravelerId?: TravelerId;
  intentIndex: number;
  currentIntent: EnemyIntent;
}

export interface CombatEncounterDefinition {
  id: string;
  title: string;
  act: StoryAct;
  description: string;
  enemyIds: string[];
  isBossEncounter?: boolean;
  allowEchoInjection?: boolean;
  victoryFlag?: string;
  victoryEventId?: string;
  backgroundMood?: MapNodeType;
}

export type SynergyId =
  | 'ling_ying'
  | 'deng_jiao'
  | 'ling_zhong'
  | 'zhou_haiweng'
  | 'yuan_shou';

export interface SynergyDefinition {
  id: SynergyId;
  name: string;
  subtitle: string;
  pair: [TravelerId, TravelerId];
  shortEffect: string;
  description: string;
  loreLine: string;
  icon: InkSymbolId;
}

export interface ActiveSynergyState {
  id: SynergyId;
  definition: SynergyDefinition;
  active: boolean;
  triggeredThisTurn?: boolean;
  readyLabel?: string;
}

export interface SkillPreviewResult {
  canCast: boolean;
  reason?: string;
  casterId: TravelerId;
  inkCost: number;
  currentInk: number;
  projectedInk: number;
  currentStage: FadingStage;
  projectedStage: FadingStage;
  willDeepenFade: boolean;
  willFadeToWhite: boolean;
  warningText?: string;
  // v1.0.0 expanded tactical hover prediction fields
  estimatedDamageMin?: number;
  estimatedDamageMax?: number;
  estimatedHealInk?: number;
  estimatedShield?: number;
  willStagger?: boolean;
  willRevealConcealed?: boolean;
  willPacify?: boolean;
  projectedTargetInk?: number;
  projectedTargetFed?: number;
  synergyBonusLabel?: string;
}

export interface FeedInkPreview {
  canFeed: boolean;
  reason?: string;
  inkCost: number;
  projectedInk: number;
  projectedStage: FadingStage;
  willDeepenFade: boolean;
  feedGain: number;
  willPacify: boolean;
  projectedTargetInk?: number;
  projectedTargetFed?: number;
  synergyBonusLabel?: string;
  warningText?: string;
}

export interface CombatVfxEvent {
  id: string;
  kind:
    | 'bell'
    | 'lantern'
    | 'slash'
    | 'feed'
    | 'curse'
    | 'heal'
    | 'shield'
    | 'hurt'
    | 'pacify';
  targetSide: 'ally' | 'enemy' | 'all_allies' | 'all_enemies';
  targetId?: string;
  value?: number;
  timestamp: number;
}

export interface CombatLogEntry {
  id: string;
  turn: number;
  text: string;
  tone: 'neutral' | 'action' | 'warning' | 'mercy' | 'fading' | 'gold';
}

export interface CombatRewards {
  inkGained: number;
  returnedNames: string[];
  patchesEarned: CloakPatch[];
  pacifiedCount: number;
  defeatedCount: number;
  summaryText: string;
  victoryFlag?: string;
  followUpEventId?: string;
}

export type CombatChoreographyKind =
  | 'melee_slash'
  | 'ranged_orb'
  | 'curse_siphon'
  | 'bell_wave'
  | 'lantern_flare'
  | 'guard_mend'
  | 'feed_ink'
  | 'pacify_ascend';

export interface CombatActionBeat {
  id: string;
  seq: number;
  actorSide: 'ally' | 'enemy';
  actorId: string;
  targetSide: 'ally' | 'enemy' | 'all_allies' | 'all_enemies' | 'self';
  targetIds: string[];
  choreography: CombatChoreographyKind;
  label: string;
  totalDamage?: number;
  shieldGain?: number;
  inkHeal?: number;
  evadedTargetIds?: string[];
  defeatedTargetIds?: string[];
  pacifiedTargetIds?: string[];
  sacredGold?: boolean;
  timestamp: number;
}

export interface CombatState {
  encounterId: string;
  title: string;
  description: string;
  isBoss: boolean;
  turn: number;
  phase: 'player_turn' | 'enemy_turn' | 'victory' | 'defeat';
  activeTravelerIndex: number;
  actedTravelerIds: TravelerId[];
  enemies: CombatEnemyState[];
  log: CombatLogEntry[];
  recentVfx: CombatVfxEvent[];
  actionBeats?: CombatActionBeat[];
  nextBeatSeq?: number;
  rewards?: CombatRewards;
  // v1.0.0 companion synergy combat flags
  activeSynergies?: SynergyId[];
  bellRungThisTurn?: boolean;
  yingBellSynergyCharged?: boolean;
  lanternLitThisTurn?: boolean;
  jiaoLanternSynergyCharged?: boolean;
  yuanBurstTriggeredThisTurn?: boolean;
  synergyTriggeredThisTurn?: SynergyId[];
}

// ============================================================================
// Map Nodes
// ============================================================================

export type MapNodeType =
  | 'station'
  | 'wasteland'
  | 'ruined_village'
  | 'market'
  | 'cult_territory'
  | 'unwritten'
  | 'camp'
  | 'well';

export const MAP_NODE_META: Record<
  MapNodeType,
  { label: string; symbol: InkSymbolId; description: string }
> = {
  station: { label: '驛站', symbol: 'station', description: '沿途信使落腳處，掛滿未送達的信。' },
  wasteland: { label: '荒原', symbol: 'wasteland', description: '墨跡稀薄的白原，空白獸時常出沒。' },
  ruined_village: { label: '廢村', symbol: 'village', description: '被遺忘的聚落，僅餘輪廓徘徊。' },
  market: { label: '行商市集', symbol: 'market', description: '馱的商隊所在，墨與名字皆有市價。' },
  cult_territory: { label: '教團領地', symbol: 'cult', description: '插滿骷髏杖的骸原，教團在此收名。' },
  unwritten: { label: '未寫之處', symbol: 'unwritten', description: '空白覆蓋的秘徑，須以燈火照顯。' },
  camp: { label: '營地', symbol: 'camp', description: '燃起一盞小燈，補墨、縫補丁、聽夜話。' },
  well: { label: '源頭之井', symbol: 'well', description: '世界盡頭反光的黑井，萬墨歸處。' },
};

export interface MapNode {
  id: string;
  act: StoryAct;
  col: number;
  row: number;
  x: number;
  y: number;
  type: MapNodeType;
  name: string;
  subtitle?: string;
  hiddenUntilLit: boolean;
  revealed: boolean;
  visited: boolean;
  nextIds: string[];
  baseInkCost: number;
  eventId?: string;
  combatEncounterId?: string;
  scoutHint?: string;
  dangerLevel?: 1 | 2 | 3;
  isActClimax?: boolean;
}

// ============================================================================
// Narrative Events, Story Acts, Camp Dialogues, Market, Endings
// ============================================================================

export interface EventReward {
  inkDelta?: number;
  partyInkDelta?: number;
  letterInkDelta?: number;
  recruitTraveler?: TravelerId;
  returnName?: string;
  triggerColorEvent?: ActiveColorEvent;
  grantPatch?: CloakPatch;
  setFlags?: string[];
  advanceQuestFor?: TravelerId;
  factionChanges?: Partial<Record<FactionId, number>>;
  addJournalNote?: string;
}

export type EventNextAction =
  | 'return_to_map'
  | 'start_combat'
  | 'open_camp'
  | 'open_market'
  | 'advance_act'
  | 'trigger_ending'
  | 'chain_event';

export interface EventChoice {
  id: string;
  label: string;
  sublabel?: string;
  inkCost?: number;
  requiresTraveler?: TravelerId;
  requiresFlag?: string;
  forbidsFlag?: string;
  requiresMinStanding?: { faction: FactionId; min: number };
  traitTag?: string;
  outcomeText: string;
  outcomeSpeaker?: TravelerId | 'narrator' | 'elder' | 'stranger';
  reward?: EventReward;
  nextNodeAction?: EventNextAction;
  combatEncounterId?: string;
  chainEventId?: string;
  endingId?: EndingId;
}

export interface NarrativeEvent {
  id: string;
  title: string;
  subtitle?: string;
  act: StoryAct | 'any';
  nodeTypes?: MapNodeType[];
  speaker?: TravelerId | 'narrator' | 'elder' | 'stranger';
  portraitTravelerId?: TravelerId;
  enemyArtId?: EnemyArtId;
  paragraphs: string[];
  isStoryBeat?: boolean;
  unique?: boolean;
  requiresFlag?: string;
  forbidsFlag?: string;
  choices: EventChoice[];
}

export interface StorySceneBeat {
  id: string;
  speaker?: TravelerId | 'narrator' | 'elder';
  speakerName?: string;
  portraitTravelerId?: TravelerId;
  text: string;
  emphasis?: boolean;
  soundCue?: SoundCue;
  colorEvent?: ActiveColorEvent;
}

export interface ActDefinition {
  act: StoryAct;
  numeral: string;
  title: string;
  subtitle: string;
  locationLabel: string;
  epigraph: string;
  introBeats: StorySceneBeat[];
  climaxEventId: string;
  climaxNodeName: string;
}

export interface CampDialogueLine {
  speaker: TravelerId | 'narrator';
  speakerName?: string;
  text: string;
}

export interface CampDialogue {
  id: string;
  title: string;
  participants: TravelerId[];
  minAct?: StoryAct;
  requiresFlag?: string;
  forbidsFlag?: string;
  requiresQuestStage?: { travelerId: TravelerId; stage: number };
  lines: CampDialogueLine[];
  unlocksPatch?: CloakPatch;
  unlocksFlag?: string;
  advancesQuestFor?: TravelerId;
  inkBonus?: number;
  relationshipTag: string;
}

export interface MarketItem {
  id: string;
  name: string;
  category: 'ink_vial' | 'name_scroll' | 'relic' | 'intel';
  description: string;
  baseInkPrice: number;
  icon: InkSymbolId;
  effect: {
    restorePartyInk?: number;
    maxInkBonus?: number;
    reserveInkGain?: number;
    returnName?: string;
    revealAllActNodes?: boolean;
    factionBoost?: { faction: FactionId; delta: number };
    grantPatch?: CloakPatch;
    setFlag?: string;
  };
  purchased?: boolean;
}

export interface EndingDefinition {
  id: EndingId;
  title: string;
  subtitle: string;
  colorEvent: ActiveColorEvent;
  epigraph: string;
  beats: StorySceneBeat[];
  epilogueSummary: string;
  unlockHint: string;
  unlocksOnNextCycle?: {
    travelers?: TravelerId[];
    codexTitle?: string;
  };
}

export interface CodexLoreEntry {
  id: string;
  title: string;
  category: 'world' | 'rules' | 'factions';
  body: string;
}

// ============================================================================
// Roguelite MetaProgress & Full GameState
// ============================================================================

export interface FadedEchoRecord {
  travelerId: TravelerId;
  name: string;
  cycleLost: number;
  actLost: StoryAct;
  lastWords: string;
}

export interface MetaProgress {
  cycleNumber: number;
  returnedNames: string[];
  unlockedTravelers: TravelerId[];
  unlockedEndings: EndingId[];
  previousFadedEchoes: FadedEchoRecord[];
  totalPatches: number;
  totalRunsCompleted: number;
  codexEntries: string[];
}

export interface RunStats {
  nodesVisited: number;
  combatsWon: number;
  beastsPacified: number;
  beastsDefeated: number;
  inkSpentTotal: number;
  namesReturnedThisRun: string[];
  patchesEarnedThisRun: CloakPatch[];
  hiddenNodesLit: number;
}

export interface ActiveEventState {
  event: NarrativeEvent;
  resolvedChoiceId?: string;
  outcomeText?: string;
  outcomeSpeaker?: TravelerId | 'narrator' | 'elder' | 'stranger';
  appliedRewardSummary?: string[];
  pendingAction?: EventNextAction;
  pendingCombatId?: string;
  pendingChainEventId?: string;
  pendingEndingId?: EndingId;
}

export type JourneyLogCategory =
  | 'travel'
  | 'event'
  | 'combat'
  | 'return'
  | 'recruit'
  | 'camp'
  | 'ending';

export interface JourneyLogEntry {
  id: string;
  act: StoryAct;
  day: number;
  category: JourneyLogCategory;
  title: string;
  detail: string;
  sacredGold?: boolean;
  sacredGreen?: boolean;
  timestamp?: number;
}

export type TextSpeed = 'normal' | 'fast' | 'instant';

export interface UserSettings {
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  textSpeed: TextSpeed;
  reducedMotion: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  bgmVolume: 0.65,
  sfxVolume: 0.85,
  textSpeed: 'normal',
  reducedMotion: false,
};

export interface NamelessLetterStage {
  act: StoryAct;
  title: string;
  sealText: string;
  lines: string[];
  revealedTruthLines?: string[];
  inkHint: string;
}

export type TravelerEpilogueMap = Record<TravelerId, Record<EndingId, string>>;

export interface SaveExportPayload {
  version: string;
  exportedAt: string;
  meta: MetaProgress;
  activeRun: GameState | null;
  settings?: UserSettings;
}

export interface SaveImportResult {
  ok: boolean;
  message: string;
}

export type CombatImpactType = 'bell_wave' | 'lantern_flash' | 'boss_shake' | 'none';

export interface CombatImpactEffect {
  type: CombatImpactType;
  seq: number;
}

export type CodexTab =
  | 'travelers'
  | 'models'
  | 'names'
  | 'endings'
  | 'rules'
  | 'chronicle'
  | 'settings';

export interface GameState {
  screen: GameScreen;
  hasActiveRun: boolean;
  act: StoryAct;
  day: number;
  letterInk: number;
  inkReserve: number;
  maxInkReserve: number;
  travelers: Record<TravelerId, TravelerState>;
  activePartyIds: TravelerId[];
  factions: Record<FactionId, number>;
  mapNodes: MapNode[];
  currentNodeId: string | null;
  activeEvent: ActiveEventState | null;
  combat: CombatState | null;
  marketItems: MarketItem[];
  marketPriceMultiplier: number;
  storyFlags: string[];
  seenEventIds: string[];
  seenDialogueIds: string[];
  activeCampDialogueId: string | null;
  journalNotes: string[];
  journeyLog: JourneyLogEntry[];
  activeSynergies: ActiveSynergyState[];
  settings: UserSettings;
  letterModalOpen: boolean;
  combatImpact?: CombatImpactEffect | null;
  activeColorEvent: ActiveColorEvent;
  colorEventBannerText: string | null;
  currentEndingId: EndingId | null;
  runStats: RunStats;
  meta: MetaProgress;
  audioMuted: boolean;
  showCodex: boolean;
  codexInitialTab: CodexTab;
  toastMessage: string | null;
}

// ============================================================================
// Component & Subsystem Contracts (Visuals, Audio, UI Screens)
// ============================================================================

export interface InkAudioController {
  unlock(): void;
  play(cue: SoundCue): void;
  setAmbience(mood: AmbienceMood, act?: StoryAct): void;
  setMuted(muted: boolean): void;
  isMuted(): boolean;
  toggleMute(): boolean;
  setVolume(vol: number): void;
  setBgmVolume?(vol: number): void;
  setSfxVolume?(vol: number): void;
}

export interface InkPaperCanvasProps {
  act: StoryAct;
  screen: GameScreen;
  nodeType?: MapNodeType;
  colorEvent: ActiveColorEvent;
  colorEventBannerText?: string | null;
  averageInkRatio?: number; // 0..1 controls world whiteness / fading intensity
  impactEffect?: CombatImpactEffect | null;
  reducedMotion?: boolean;
  onColorEventComplete?: () => void;
}

export interface InkTransitionCurtainProps {
  transitionKey: string;
  reducedMotion?: boolean;
  durationMs?: number;
}

export interface CloakPatchCanvasProps {
  patches: CloakPatch[];
  selectedPatchId?: string | null;
  onSelectPatch?: (patch: CloakPatch) => void;
  compact?: boolean;
  className?: string;
}

export interface NamelessLetterArtProps {
  act: StoryAct;
  letterInk: number;
  stage: NamelessLetterStage;
  truthRevealed?: boolean;
  cycleNumber?: number;
  onClose?: () => void;
  className?: string;
}

export interface FadingPortraitProps {
  travelerId: TravelerId;
  ink: number;
  maxInk: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  active?: boolean;
  unmet?: boolean;
  reducedMotion?: boolean;
  vfx?: CombatVfxEvent | null;
  showStageSeal?: boolean;
  flipHorizontal?: boolean;
  className?: string;
}

export interface EnemyInkArtProps {
  artId: EnemyArtId;
  ink: number;
  maxInk: number;
  concealed?: boolean;
  staggered?: boolean;
  pacified?: boolean;
  fedRatio?: number; // 0..1
  vfx?: CombatVfxEvent | null;
  sourceTravelerId?: TravelerId;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export interface InkSymbolProps {
  id: InkSymbolId;
  size?: number;
  className?: string;
  gold?: boolean;
  green?: boolean;
}

export interface TitleScreenProps {
  state: GameState;
  onStartNewRun: () => void;
  onContinueRun: () => void;
  onOpenCodex: (tab?: CodexTab) => void;
  onToggleMute: () => void;
}

export interface PrologueViewProps {
  beats: StorySceneBeat[];
  cycleNumber: number;
  returnedNamesCount: number;
  textSpeed?: TextSpeed;
  reducedMotion?: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

export interface RouteMapViewProps {
  state: GameState;
  onSelectNode: (nodeId: string) => void;
  onUseLantern: () => void;
  onOpenCampQuickView: () => void;
  onOpenCodex: (tab?: CodexTab) => void;
  onOpenLetter?: () => void;
  onToggleMute: () => void;
  onReturnTitle: () => void;
}

export interface CombatViewProps {
  state: GameState;
  onCastSkill: (casterId: TravelerId, skill: SkillDefinition, targetId?: string) => void;
  onFeedInk: (casterId: TravelerId, enemyInstanceId: string) => void;
  onSkipTurn: (casterId: TravelerId) => void;
  onFinishCombat: () => void;
  onFadedDefeat: () => void;
  onTriggerImpact?: (type: CombatImpactType) => void;
}

export interface EventModalProps {
  state: GameState;
  actTransition?: ActDefinition | null;
  onChooseOption: (choiceId: string) => void;
  onContinueAfterOutcome: () => void;
  onCompleteActTransition: () => void;
}

export interface CampViewProps {
  state: GameState;
  mode: 'camp' | 'market';
  onRestAndMend: () => void;
  onTogglePartyMember: (travelerId: TravelerId) => void;
  onStartDialogue: (dialogueId: string) => void;
  onCompleteDialogue: (dialogueId: string) => void;
  onCloseDialogue: () => void;
  onPurchaseItem: (itemId: string) => void;
  onLeaveCamp: () => void;
  onOpenLetter?: () => void;
}

export interface EndingCinemaProps {
  state: GameState;
  ending: EndingDefinition;
  onStartNextCycle: () => void;
  onReturnToTitle: () => void;
}

export interface CodexModalProps {
  state: GameState;
  initialTab: CodexTab;
  onClose: () => void;
  onUpdateSettings?: (patch: Partial<UserSettings>) => void;
  onExportSave?: () => string;
  onImportSave?: (rawJson: string) => SaveImportResult;
}
