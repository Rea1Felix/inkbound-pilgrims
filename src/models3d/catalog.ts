import type { EnemyArtId, MapNodeType, TravelerId } from '../types/game';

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

export const INK_MODEL_CATEGORY_COUNTS = {
  traveler: TRAVELER_MODEL_ORDER.length,
  enemy: ENEMY_MODEL_ORDER.length,
  landmark: WORLD_LANDMARK_ORDER.length,
} as const;

export const TOTAL_INK_MODEL_COUNT =
  INK_MODEL_CATEGORY_COUNTS.traveler +
  INK_MODEL_CATEGORY_COUNTS.enemy +
  INK_MODEL_CATEGORY_COUNTS.landmark;
