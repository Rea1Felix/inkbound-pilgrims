// ============================================================================
// 《墨途：白境旅人》 Inkbound Pilgrims — Engine Barrel Exports
// Owned exclusively by @gameplay.
// ============================================================================

export {
  LANTERN_REVEAL_INK_COST,
  activateLanternReveal,
  calculateTravelInkCost,
  canUseLanternReveal,
  generateActMap,
  getReachableNodeIds,
  getScoutPreview,
  revealAllNodesForAct,
  selectEventForNode,
  type LanternAvailability,
  type LanternRevealResult,
  type ScoutPreviewInfo,
  type TravelCostBreakdown,
} from './mapGenerator';

export {
  DEFAULT_FEED_INK_AMOUNT,
  advanceOrEndPlayerTurn,
  applyCombatStartSynergies,
  createCombatState,
  executeEnemyTurn,
  executeFeedInk,
  executePlayerSkill,
  getFadingModifiers,
  getFadingStage,
  previewFeedInkOutcome,
  previewSkillOutcome,
  skipTravelerTurn,
  type CombatActionResult,
  type FadingModifiers,
  type FadingStageTransition,
  type FeedInkPreview,
  type FeedInkResult,
} from './combatEngine';

export {
  SYNERGY_DEFINITIONS,
  SYNERGY_LIST,
  evaluateSkillSynergyModifiers,
  getActiveSynergies,
  getActiveSynergyIds,
  getAllSynergyStates,
  getSynergyOpeningInkRecovery,
  getSynergyTravelDiscount,
  hasActiveSynergy,
  type SkillSynergyEvaluation,
} from './synergies';

export {
  SAVE_EXPORT_VERSION,
  buildSaveExportPayload,
  calculateCampMendAmount,
  canAffordMarketItem,
  createInitialMetaProgress,
  evaluateAvailableEndings,
  finalizeCycleMeta,
  generateMarketInventory,
  getEffectiveItemPrice,
  getEligibleCampDialogues,
  hasRestedAtCurrentCamp,
  parseSaveImportPayload,
  performCampRest,
  purchaseMarketItem,
  sanitizeUserSettings,
  type CampMendBreakdown,
  type CampRestResult,
  type EndingAvailability,
  type MarketAffordability,
  type MarketGenerationResult,
  type MarketPurchaseResult,
  type ParsedSaveImport,
} from './economyAndMeta';
