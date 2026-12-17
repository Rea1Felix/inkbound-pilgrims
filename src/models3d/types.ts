import type * as THREE from 'three';
import type {
  ActiveColorEvent,
  EnemyArtId,
  FadingStage,
  MapNodeType,
  TravelerId,
} from '../types/game';

export type InkModelCategory = 'traveler' | 'enemy' | 'landmark';

export type ModelAnimState =
  | 'idle'
  | 'walk'
  | 'cast'
  | 'attack_melee'
  | 'attack_skill'
  | 'combo_flurry'
  | 'hurt'
  | 'dodge'
  | 'pacify';

export type ModelRenderMode = 'sumi_npr' | 'wireframe' | 'clay';

export type SpeciesEarKind =
  | 'fox_pointed'
  | 'bird_none'
  | 'dragon_frill'
  | 'ram_droop'
  | 'yak_side'
  | 'wolf_upright'
  | 'panda_round'
  | 'rabbit_tall'
  | 'cat_wide'
  | 'faded_tuft'
  | 'dog_pointed';

export type SpeciesHornKind =
  | 'none'
  | 'dragon_curved'
  | 'ram_spiral'
  | 'yak_wide'
  | 'faded_crescent';

export type EyeRenderKind =
  | 'solid_dots'
  | 'half_closed'
  | 'white_in_dark'
  | 'panda_patches';

export type SignaturePropKind =
  | 'bell_staff'
  | 'feather_staff'
  | 'orb_staff'
  | 'skull_staff'
  | 'merchant_stick'
  | 'plain_staff'
  | 'bamboo_staff'
  | 'lantern_staff'
  | 'crescent_staff'
  | 'wrapped_staff'
  | 'none';

export type BackGearKind =
  | 'none'
  | 'bedroll_pack'
  | 'crossbody_satchel'
  | 'merchant_packs'
  | 'mail_satchel'
  | 'prayer_beads';

export type TailKind =
  | 'none'
  | 'fox_bushy'
  | 'dragon_spiked'
  | 'wolf_brush'
  | 'cat_slender'
  | 'rabbit_puff'
  | 'dog_curved';

export interface TravelerModelSpec {
  id: TravelerId;
  kind: 'traveler';
  name: string;
  subtitle: string;
  heightScale: number;
  bodyWidth: number;
  hasHood: boolean;
  darkBody: boolean;
  lightCloak: boolean;
  headRadii: [number, number, number];
  snout: { length: number; radius: number; drop: number } | null;
  beak: boolean;
  beard: boolean;
  shaggyBangs: boolean;
  earKind: SpeciesEarKind;
  hornKind: SpeciesHornKind;
  eyeKind: EyeRenderKind;
  propKind: SignaturePropKind;
  backGear: BackGearKind;
  tailKind: TailKind;
  starClasp: boolean;
  defaultPatchCount: number;
  facingYaw: number;
  seed: number;
}

export type EnemyArchetype =
  | 'hunched_walker'
  | 'segmented_leech'
  | 'paper_vortex'
  | 'hollow_cloak'
  | 'cult_monolith'
  | 'elder_boss'
  | 'abyssal_titan'
  | 'monk_boss'
  | 'traveler_echo';

export interface EnemyModelSpec {
  id: EnemyArtId;
  kind: 'enemy';
  name: string;
  subtitle: string;
  archetype: EnemyArchetype;
  scale: number;
  isBoss: boolean;
  seed: number;
}

export interface WorldLandmarkModelSpec {
  id: MapNodeType;
  kind: 'landmark';
  name: string;
  subtitle: string;
  sacredRole: 'none' | 'gold_well' | 'green_sprout';
  seed: number;
}

export type InkModelSpec =
  | TravelerModelSpec
  | EnemyModelSpec
  | WorldLandmarkModelSpec;

export interface BuildModelOptions {
  cloakPatchCount?: number;
  sourceTravelerId?: TravelerId;
  concealed?: boolean;
  pacified?: boolean;
  colorEvent?: ActiveColorEvent;
}

export interface RigSockets {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  cloakPivot?: THREE.Group;
  propPivot?: THREE.Group;
  tailPivot?: THREE.Group;
  orbitPivot?: THREE.Group;
  facialFeatures: THREE.Object3D[];
  inkMassMeshes: THREE.Mesh[];
  paperFillMeshes: THREE.Mesh[];
  outlineMeshes: THREE.Mesh[];
  eyeMeshes: THREE.Mesh[];
  patchMeshes: THREE.Object3D[];
  sacredMeshes: Array<{
    mesh: THREE.Mesh;
    event: Exclude<ActiveColorEvent, 'none'>;
  }>;
}

export interface ModelMeshStats {
  vertices: number;
  triangles: number;
  parts: number;
}

export interface BuiltInkModel {
  id: string;
  kind: InkModelCategory;
  name: string;
  subtitle: string;
  root: THREE.Group;
  sockets: RigSockets;
  stats: ModelMeshStats;
}

export interface ModelManifestItem {
  id: string;
  kind: InkModelCategory;
  name: string;
  subtitle: string;
  glbPath: string;
  byteLength: number;
  vertices: number;
  triangles: number;
  parts: number;
}

export interface ModelAssetManifest {
  version: string;
  totalModels: number;
  items: ModelManifestItem[];
}

export interface InkModelStageState {
  stage: FadingStage;
  inkRatio: number;
  anim: ModelAnimState;
  renderMode: ModelRenderMode;
  colorEvent: ActiveColorEvent;
}
