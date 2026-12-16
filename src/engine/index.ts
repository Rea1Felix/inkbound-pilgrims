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
  calculateCampMendAmount,
  canAffordMarketItem,
  createInitialMetaProgress,
  evaluateAvailableEndings,
  finalizeCycleMeta,
  generateMarketInventory,
  getEffectiveItemPrice,
  getEligibleCampDialogues,
  hasRestedAtCurrentCamp,
  performCampRest,
  purchaseMarketItem,
  type CampMendBreakdown,
  type CampRestResult,
  type EndingAvailability,
  type MarketAffordability,
  type MarketGenerationResult,
  type MarketPurchaseResult,
} from './economyAndMeta';
