import type { EnemyArtId, MapNodeType, TravelerId } from '../types/game';
import { TRAVELER_MODEL_SPECS, buildTravelerModel } from './characterModels';
import { ENEMY_MODEL_SPECS, buildEnemyModel } from './enemyModels';
import type { SumiPalette } from './sumiMaterials';
import type {
  BuildModelOptions,
  BuiltInkModel,
  EnemyModelSpec,
  InkModelCategory,
  InkModelSpec,
  TravelerModelSpec,
  WorldLandmarkModelSpec,
} from './types';
import { WORLD_LANDMARK_SPECS, buildWorldLandmarkModel } from './worldModels';

export const TRAVELER_MODEL_ORDER: TravelerId[] = [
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
];

export const ENEMY_MODEL_ORDER: EnemyArtId[] = [
  'faceless_walker',
  'ink_leech',
  'torn_whisper',
  'hollow_pilgrim',
  'cult_acolyte',
  'skull_elder_haiweng',
  'unnamed_titan',
  'well_keeper_shou',
  'faded_echo',
];

export const WORLD_LANDMARK_ORDER: MapNodeType[] = [
  'station',
  'wasteland',
  'ruined_village',
  'market',
  'cult_territory',
  'unwritten',
  'camp',
  'well',
];

export const ALL_TRAVELER_SPECS: TravelerModelSpec[] = TRAVELER_MODEL_ORDER.map(
  (id) => TRAVELER_MODEL_SPECS[id]
);

export const ALL_ENEMY_SPECS: EnemyModelSpec[] = ENEMY_MODEL_ORDER.map(
  (id) => ENEMY_MODEL_SPECS[id]
);

export const ALL_WORLD_LANDMARK_SPECS: WorldLandmarkModelSpec[] = WORLD_LANDMARK_ORDER.map(
  (id) => WORLD_LANDMARK_SPECS[id]
);

export const ALL_INK_MODEL_SPECS: InkModelSpec[] = [
  ...ALL_TRAVELER_SPECS,
  ...ALL_ENEMY_SPECS,
  ...ALL_WORLD_LANDMARK_SPECS,
];

export function listInkModelSpecsByCategory(category: InkModelCategory): InkModelSpec[] {
  if (category === 'traveler') return ALL_TRAVELER_SPECS;
  if (category === 'enemy') return ALL_ENEMY_SPECS;
  return ALL_WORLD_LANDMARK_SPECS;
}

export function buildInkModel(
  category: InkModelCategory,
  id: string,
  palette: SumiPalette,
  options?: BuildModelOptions
): BuiltInkModel {
  if (category === 'traveler') {
    const validId: TravelerId = id in TRAVELER_MODEL_SPECS ? (id as TravelerId) : 'ling';
    return buildTravelerModel(validId, palette, options);
  }
  if (category === 'enemy') {
    const validId: EnemyArtId = id in ENEMY_MODEL_SPECS ? (id as EnemyArtId) : 'faceless_walker';
    return buildEnemyModel(validId, palette, options);
  }
  const validNode: MapNodeType = id in WORLD_LANDMARK_SPECS ? (id as MapNodeType) : 'station';
  return buildWorldLandmarkModel(validNode, palette, options);
}
