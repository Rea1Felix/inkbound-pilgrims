import * as THREE from 'three';
import type { CombatActionBeat, CombatChoreographyKind } from '../types/game';
import { createDeterministicRng, createTaperedTubeGeometry } from './primitives';
import type { SumiPalette } from './sumiMaterials';
import type { ModelAnimState } from './types';

export interface ArenaFighterRegistration {
  key: string;
  side: 'ally' | 'enemy';
  id: string;
  homePos: THREE.Vector3;
  homeYaw: number;
  isBoss?: boolean;
}

export interface ArenaActorPose {
  key: string;
  position: THREE.Vector3;
  yaw: number;
  scale: number;
  visible: boolean;
  anim: ModelAnimState;
  animProgress?: number;
}

export type ArenaCalloutState = {
  label: string;
  actorSide: 'ally' | 'enemy';
  impactText?: string;
} | null;

export interface ArenaCameraFrame {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

export interface ArenaStepResult {
  actors: Map<string, ArenaActorPose>;
  camera: ArenaCameraFrame;
  callout: ArenaCalloutState;
  isPlayingBeat: boolean;
  hitStopActive: boolean;
}

interface FighterDissolveState {
  kind: 'defeat' | 'pacify';
  elapsed: number;
  duration: number;
  completed: boolean;
  originPos: THREE.Vector3;
  originYaw: number;
  recoilDir: THREE.Vector3;
}

interface FighterInternal {
  key: string;
  side: 'ally' | 'enemy';
  id: string;
  homePos: THREE.Vector3;
  homeYaw: number;
  isBoss: boolean;
  dissolve: FighterDissolveState | null;
}

interface ActiveBeatRuntime {
  beat: CombatActionBeat;
  elapsed: number;
  duration: number;
  fireT: number;
  impactT: number;
  fireTriggered: boolean;
  impactTriggered: boolean;
  dustStepsTriggered: number;
  seed: number;
  actorKey: string | null;
  targetKeys: string[];
  strikePos: THREE.Vector3;
  attackDir: THREE.Vector3;
  faceTargetYaw: number;
}

interface ActiveVfxNode {
  object: THREE.Object3D;
  age: number;
  duration: number;
  ownedGeometries: THREE.BufferGeometry[];
  ownedMaterials: THREE.Material[];
  update: (u: number, dt: number) => void;
}

interface SharedVfxGeometries {
  droplet: THREE.BufferGeometry;
  shard: THREE.BufferGeometry;
  dustStroke: THREE.BufferGeometry;
  flatRing: THREE.BufferGeometry;
  torus: THREE.BufferGeometry;
  pillar: THREE.BufferGeometry;
  wardFrame: THREE.BufferGeometry;
  wardFace: THREE.BufferGeometry;
}

const HIT_STOP_DURATION = 0.055;
const DEFEAT_DISSOLVE_DURATION = 0.72;
const PACIFY_DISSOLVE_DURATION = 0.8;
const SHAKE_DURATION = 0.18;
const SHAKE_BASE_AMP = 0.09;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) * 0.5;
}

function easeOutQuad(t: number): number {
  const x = clamp01(t);
  return 1 - (1 - x) * (1 - x);
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = (b - a + Math.PI) % (Math.PI * 2);
  if (diff < 0) diff += Math.PI * 2;
  diff -= Math.PI;
  return a + diff * clamp01(t);
}

function yawBetween(from: THREE.Vector3, to: THREE.Vector3, fallback: number): number {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  if (dx * dx + dz * dz < 1e-6) return fallback;
  return Math.atan2(dx, dz);
}

function hashStringSeed(text: string, base = 2166136261): number {
  let h = base >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1337;
}

function hashBeatSeed(beat: CombatActionBeat): number {
  const composite = `${beat.id}|${beat.seq}|${beat.actorSide}:${beat.actorId}|${beat.choreography}|${beat.targetIds.join(',')}`;
  return hashStringSeed(composite);
}

function getChoreographyTiming(kind: CombatChoreographyKind): {
  duration: number;
  fireT: number;
  impactT: number;
} {
  switch (kind) {
    case 'melee_slash':
      return { duration: 0.94, fireT: 0.2, impactT: 0.46 };
    case 'ranged_orb':
      return { duration: 0.98, fireT: 0.3, impactT: 0.62 };
    case 'curse_siphon':
      return { duration: 1.02, fireT: 0.26, impactT: 0.54 };
    case 'bell_wave':
      return { duration: 0.96, fireT: 0.26, impactT: 0.46 };
    case 'lantern_flare':
      return { duration: 0.95, fireT: 0.34, impactT: 0.46 };
    case 'guard_mend':
      return { duration: 0.9, fireT: 0.3, impactT: 0.42 };
    case 'feed_ink':
      return { duration: 0.96, fireT: 0.28, impactT: 0.56 };
    case 'pacify_ascend':
      return { duration: 1.04, fireT: 0.24, impactT: 0.46 };
  }
}

function fighterMatchesIds(fighter: FighterInternal, ids: string[] | undefined): boolean {
  if (!ids || ids.length === 0) return false;
  return ids.includes(fighter.id) || ids.includes(fighter.key);
}

function isFriendlyOrSelfBeat(beat: CombatActionBeat): boolean {
  if (beat.targetSide === 'self') return true;
  if (beat.actorSide === 'ally') {
    return beat.targetSide === 'ally' || beat.targetSide === 'all_allies';
  }
  return beat.targetSide === 'enemy' || beat.targetSide === 'all_enemies';
}

export function isOffensiveBeat(beat: CombatActionBeat): boolean {
  if (isFriendlyOrSelfBeat(beat)) return false;
  if (
    beat.choreography === 'melee_slash' ||
    beat.choreography === 'ranged_orb' ||
    beat.choreography === 'curse_siphon' ||
    beat.choreography === 'bell_wave'
  ) {
    return true;
  }
  if (beat.choreography === 'lantern_flare') {
    return (beat.totalDamage ?? 0) > 0;
  }
  return false;
}

function buildImpactCalloutText(beat: CombatActionBeat): string | undefined {
  const parts: string[] = [];
  const evadedCount = beat.evadedTargetIds?.length ?? 0;
  const targetCount = Math.max(1, beat.targetIds.length);

  if (evadedCount > 0 && (!beat.totalDamage || evadedCount >= targetCount)) {
    parts.push('閃避');
  }
  if (beat.totalDamage && beat.totalDamage > 0) {
    parts.push(`-${beat.totalDamage} 墨`);
  }
  if (beat.shieldGain && beat.shieldGain > 0) {
    parts.push(`護盾 +${beat.shieldGain}`);
  }
  if (beat.inkHeal && beat.inkHeal > 0) {
    parts.push(`補墨 +${beat.inkHeal}`);
  }
  if (
    (beat.pacifiedTargetIds && beat.pacifiedTargetIds.length > 0) ||
    beat.choreography === 'pacify_ascend'
  ) {
    parts.push('安撫歸靜');
  } else if (beat.choreography === 'feed_ink') {
    parts.push('餵墨平息');
  }
  if (beat.defeatedTargetIds && beat.defeatedTargetIds.length > 0) {
    parts.push('墨碎擊破');
  }

  return parts.length > 0 ? parts.join(' · ') : undefined;
}

function createSharedGeometries(): SharedVfxGeometries {
  const droplet = new THREE.IcosahedronGeometry(1, 1);
  droplet.scale(0.86, 1.24, 0.86);
  droplet.computeVertexNormals();

  const shard = new THREE.ConeGeometry(0.45, 1.75, 4);
  shard.scale(1, 1, 0.28);
  shard.computeVertexNormals();

  const dustStroke = new THREE.BoxGeometry(1, 0.045, 0.14);

  const flatRing = new THREE.RingGeometry(0.76, 1, 32);
  flatRing.rotateX(-Math.PI * 0.5);

  const torus = new THREE.TorusGeometry(1, 0.045, 10, 36);

  const pillar = new THREE.CylinderGeometry(0.36, 0.56, 3.1, 20, 1, true);

  const wardFrame = new THREE.BoxGeometry(0.34, 0.5, 0.036);
  const wardFace = new THREE.BoxGeometry(0.26, 0.4, 0.044);

  return {
    droplet,
    shard,
    dustStroke,
    flatRing,
    torus,
    pillar,
    wardFrame,
    wardFace,
  };
}

export class CombatArenaDirector {
  private readonly vfxRoot: THREE.Group;
  private readonly palette: SumiPalette;
  private readonly sharedGeometries: SharedVfxGeometries;
  private readonly fighters = new Map<string, FighterInternal>();
  private fighterOrder: string[] = [];
  private externallyGoneKeys = new Set<string>();
  private readonly beatQueue: CombatActionBeat[] = [];
  private activeBeat: ActiveBeatRuntime | null = null;
  private readonly activeVfx: ActiveVfxNode[] = [];
  private lastSeenSeq = 0;
  private hitStopRemaining = 0;
  private shakeElapsed = SHAKE_DURATION;
  private shakeAmp = 0;
  private shakePhase = 0;
  private readonly smoothedCamPos = new THREE.Vector3();
  private readonly smoothedLookAt = new THREE.Vector3();
  private cameraInitialized = false;
  private hasSteppedOnce = false;
  private justMarkedInitialSeen = false;
  private disposed = false;

  constructor(vfxRoot: THREE.Group, palette: SumiPalette) {
    this.vfxRoot = vfxRoot;
    this.palette = palette;
    this.sharedGeometries = createSharedGeometries();
  }

  setFighters(fighters: ArenaFighterRegistration[]): void {
    const nextKeys = new Set<string>();
    const nextOrder: string[] = [];

    for (const reg of fighters) {
      nextKeys.add(reg.key);
      nextOrder.push(reg.key);
      const existing = this.fighters.get(reg.key);
      if (existing) {
        existing.side = reg.side;
        existing.id = reg.id;
        existing.homePos.copy(reg.homePos);
        existing.homeYaw = reg.homeYaw;
        existing.isBoss = Boolean(reg.isBoss);
      } else {
        this.fighters.set(reg.key, {
          key: reg.key,
          side: reg.side,
          id: reg.id,
          homePos: reg.homePos.clone(),
          homeYaw: reg.homeYaw,
          isBoss: Boolean(reg.isBoss),
          dissolve: null,
        });
      }
    }

    for (const key of Array.from(this.fighters.keys())) {
      if (!nextKeys.has(key)) {
        this.fighters.delete(key);
      }
    }

    this.fighterOrder = nextOrder;
  }

  syncBeats(beats: CombatActionBeat[] | undefined, markInitialAsSeen = false): void {
    if (!beats || beats.length === 0) {
      if (this.beatQueue.length === 0 && !this.activeBeat) {
        this.lastSeenSeq = 0;
      }
      return;
    }

    let maxSeq = 0;
    for (const b of beats) {
      if (b.seq > maxSeq) maxSeq = b.seq;
    }

    if (markInitialAsSeen) {
      if (maxSeq > this.lastSeenSeq) {
        this.lastSeenSeq = maxSeq;
      }
      this.justMarkedInitialSeen = true;
      return;
    }

    if (maxSeq < this.lastSeenSeq && this.beatQueue.length === 0 && !this.activeBeat) {
      this.lastSeenSeq = 0;
    }

    const fresh = beats
      .filter((b) => b.seq > this.lastSeenSeq)
      .sort((a, b) => a.seq - b.seq);

    for (const beat of fresh) {
      this.lastSeenSeq = Math.max(this.lastSeenSeq, beat.seq);
      this.beatQueue.push(beat);
    }
  }

  enqueueBeat(beat: CombatActionBeat, options?: { trackSequence?: boolean }): void {
    if (options?.trackSequence && beat.seq > this.lastSeenSeq) {
      this.lastSeenSeq = beat.seq;
    }
    this.beatQueue.push(beat);
  }

  markExternallyGone(keys: Set<string>): void {
    this.externallyGoneKeys = new Set(keys);
    for (const fighter of this.fighters.values()) {
      if (!this.externallyGoneKeys.has(fighter.key) && fighter.dissolve?.completed) {
        if (!this.hasPendingFateInBeats(fighter)) {
          fighter.dissolve = null;
        }
      }
    }
  }

  step(
    dtSec: number,
    defaultCamPos: THREE.Vector3,
    defaultLookAt: THREE.Vector3,
    reducedMotion = false
  ): ArenaStepResult {
    const rawDt = Number.isFinite(dtSec) ? Math.min(0.12, Math.max(0, dtSec)) : 0;

    if (!this.cameraInitialized) {
      this.smoothedCamPos.copy(defaultCamPos);
      this.smoothedLookAt.copy(defaultLookAt);
      this.cameraInitialized = true;
    }

    if (!this.activeBeat && this.beatQueue.length > 0) {
      const nextBeat = this.beatQueue.shift();
      if (nextBeat) {
        this.activeBeat = this.startBeatRuntime(nextBeat);
      }
    }

    this.reconcileExternallyGoneBeforeStep();

    let hitStopJustTriggered = false;
    let beatDt = rawDt;

    if (reducedMotion) {
      this.hitStopRemaining = 0;
    } else if (this.hitStopRemaining > 0) {
      if (rawDt <= this.hitStopRemaining) {
        this.hitStopRemaining -= rawDt;
        beatDt = 0;
      } else {
        beatDt = rawDt - this.hitStopRemaining;
        this.hitStopRemaining = 0;
      }
    }

    if (this.activeBeat) {
      const runtime = this.activeBeat;
      runtime.elapsed += beatDt;
      const prevT = clamp01((runtime.elapsed - beatDt) / runtime.duration);
      const currT = clamp01(runtime.elapsed / runtime.duration);

      this.processBeatEvents(runtime, prevT, currT, reducedMotion, () => {
        hitStopJustTriggered = true;
      });
    }

    const hitStopActive =
      !reducedMotion && (hitStopJustTriggered || this.hitStopRemaining > 0);

    const vfxDt = hitStopActive && !hitStopJustTriggered ? rawDt * 0.14 : rawDt;
    this.stepActiveVfx(vfxDt);
    this.stepDissolves(beatDt);

    const actors = this.computeActorPoses();
    const callout = this.computeCallout();
    const isPlayingBeat = this.activeBeat !== null;
    const camera = this.computeCameraFrame(
      rawDt,
      defaultCamPos,
      defaultLookAt,
      actors,
      reducedMotion
    );

    if (this.activeBeat && this.activeBeat.elapsed >= this.activeBeat.duration) {
      this.activeBeat = null;
    }

    this.hasSteppedOnce = true;
    this.justMarkedInitialSeen = false;

    return {
      actors,
      camera,
      callout,
      isPlayingBeat,
      hitStopActive,
    };
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    for (const node of this.activeVfx) {
      this.vfxRoot.remove(node.object);
      for (const geom of node.ownedGeometries) {
        geom.dispose();
      }
      for (const mat of node.ownedMaterials) {
        mat.dispose();
      }
    }
    this.activeVfx.length = 0;
    this.beatQueue.length = 0;
    this.activeBeat = null;

    this.sharedGeometries.droplet.dispose();
    this.sharedGeometries.shard.dispose();
    this.sharedGeometries.dustStroke.dispose();
    this.sharedGeometries.flatRing.dispose();
    this.sharedGeometries.torus.dispose();
    this.sharedGeometries.pillar.dispose();
    this.sharedGeometries.wardFrame.dispose();
    this.sharedGeometries.wardFace.dispose();
  }

  private resolveFighter(side: 'ally' | 'enemy', idOrKey: string): FighterInternal | null {
    const composite = `${side}:${idOrKey}`;
    const directComposite = this.fighters.get(composite);
    if (directComposite) return directComposite;

    const directKey = this.fighters.get(idOrKey);
    if (directKey) return directKey;

    for (const f of this.fighters.values()) {
      if (f.side === side && f.id === idOrKey) return f;
    }
    for (const f of this.fighters.values()) {
      if (f.id === idOrKey) return f;
    }
    return null;
  }

  private resolveTargetsForBeat(
    beat: CombatActionBeat,
    actor: FighterInternal | null
  ): FighterInternal[] {
    const inferredSide: 'ally' | 'enemy' =
      beat.targetSide === 'enemy' || beat.targetSide === 'all_enemies'
        ? 'enemy'
        : beat.targetSide === 'ally' || beat.targetSide === 'all_allies'
          ? 'ally'
          : beat.actorSide;

    const resolved: FighterInternal[] = [];
    const seen = new Set<string>();

    for (const tid of beat.targetIds) {
      const f = this.resolveFighter(inferredSide, tid);
      if (f && !seen.has(f.key)) {
        seen.add(f.key);
        resolved.push(f);
      }
    }

    if (resolved.length > 0) return resolved;

    if (beat.targetSide === 'self' && actor) {
      return [actor];
    }

    if (beat.targetSide === 'all_enemies' || beat.targetSide === 'enemy') {
      const pool = this.getSideFighters('enemy', beat.targetSide === 'all_enemies');
      return beat.targetSide === 'all_enemies' ? pool : pool.slice(0, 1);
    }

    if (beat.targetSide === 'all_allies' || beat.targetSide === 'ally') {
      const pool = this.getSideFighters('ally', beat.targetSide === 'all_allies');
      return beat.targetSide === 'all_allies' ? pool : pool.slice(0, 1);
    }

    return actor ? [actor] : [];
  }

  private getSideFighters(side: 'ally' | 'enemy', all: boolean): FighterInternal[] {
    const alive: FighterInternal[] = [];
    const fallback: FighterInternal[] = [];

    for (const key of this.fighterOrder) {
      const f = this.fighters.get(key);
      if (!f || f.side !== side) continue;
      fallback.push(f);
      if (!f.dissolve?.completed) {
        alive.push(f);
      }
    }

    const list = alive.length > 0 ? alive : fallback;
    return all ? list : list.slice(0, 1);
  }

  private hasPendingFateInBeats(fighter: FighterInternal): boolean {
    if (this.activeBeat && !this.activeBeat.impactTriggered) {
      const b = this.activeBeat.beat;
      if (
        fighterMatchesIds(fighter, b.defeatedTargetIds) ||
        fighterMatchesIds(fighter, b.pacifiedTargetIds) ||
        (this.externallyGoneKeys.has(fighter.key) &&
          this.activeBeat.targetKeys.includes(fighter.key))
      ) {
        return true;
      }
    }

    for (const b of this.beatQueue) {
      if (
        fighterMatchesIds(fighter, b.defeatedTargetIds) ||
        fighterMatchesIds(fighter, b.pacifiedTargetIds)
      ) {
        return true;
      }
      if (
        this.externallyGoneKeys.has(fighter.key) &&
        (b.targetIds.includes(fighter.id) ||
          b.targetIds.includes(fighter.key) ||
          (b.targetSide === 'all_enemies' && fighter.side === 'enemy') ||
          (b.targetSide === 'all_allies' && fighter.side === 'ally'))
      ) {
        return true;
      }
    }

    return false;
  }

  private reconcileExternallyGoneBeforeStep(): void {
    for (const fighter of this.fighters.values()) {
      if (!this.externallyGoneKeys.has(fighter.key)) continue;
      if (fighter.dissolve) continue;
      if (this.hasPendingFateInBeats(fighter)) continue;

      if (!this.hasSteppedOnce || this.justMarkedInitialSeen) {
        fighter.dissolve = {
          kind: 'defeat',
          elapsed: DEFEAT_DISSOLVE_DURATION,
          duration: DEFEAT_DISSOLVE_DURATION,
          completed: true,
          originPos: fighter.homePos.clone(),
          originYaw: fighter.homeYaw,
          recoilDir: new THREE.Vector3(fighter.side === 'enemy' ? 1 : -1, 0, 0),
        };
      } else {
        this.triggerFighterDissolve(
          fighter,
          'defeat',
          fighter.homePos,
          new THREE.Vector3(fighter.side === 'enemy' ? 1 : -1, 0, 0),
          false,
          hashStringSeed(fighter.key)
        );
      }
    }
  }

  private startBeatRuntime(beat: CombatActionBeat): ActiveBeatRuntime {
    const timing = getChoreographyTiming(beat.choreography);
    const seed = hashBeatSeed(beat);
    const actor = this.resolveFighter(beat.actorSide, beat.actorId);
    const targets = this.resolveTargetsForBeat(beat, actor);

    if (actor && !this.externallyGoneKeys.has(actor.key)) {
      actor.dissolve = null;
    }
    for (const target of targets) {
      if (!this.externallyGoneKeys.has(target.key)) {
        target.dissolve = null;
      }
    }

    const actorHome = actor
      ? actor.homePos.clone()
      : new THREE.Vector3(beat.actorSide === 'ally' ? -2 : 2, 0, 0);
    const actorYaw = actor
      ? actor.homeYaw
      : beat.actorSide === 'ally'
        ? Math.PI * 0.5
        : -Math.PI * 0.5;

    const targetCentroid = new THREE.Vector3();
    if (targets.length > 0) {
      for (const t of targets) {
        targetCentroid.add(t.homePos);
      }
      targetCentroid.multiplyScalar(1 / targets.length);
    } else {
      targetCentroid.set(beat.actorSide === 'ally' ? 1.8 : -1.8, 0, 0);
    }

    const attackDir = new THREE.Vector3().subVectors(targetCentroid, actorHome);
    attackDir.y = 0;
    if (attackDir.lengthSq() < 1e-6) {
      attackDir.set(beat.actorSide === 'ally' ? 1 : -1, 0, 0);
    } else {
      attackDir.normalize();
    }

    const strikePos = actorHome.clone();
    if (beat.choreography === 'melee_slash') {
      const primaryTarget = targets[0];
      if (targets.length > 1) {
        const vanguardSign =
          Math.abs(targetCentroid.x - actorHome.x) > 0.1
            ? Math.sign(targetCentroid.x - actorHome.x)
            : beat.actorSide === 'ally'
              ? 1
              : -1;
        strikePos.set(vanguardSign * 0.55, 0, 0.15);
      } else if (primaryTarget) {
        const toTarget = new THREE.Vector3().subVectors(primaryTarget.homePos, actorHome);
        toTarget.y = 0;
        const dist = toTarget.length();
        if (dist > 0.01) {
          toTarget.normalize();
          strikePos
            .copy(primaryTarget.homePos)
            .addScaledVector(toTarget, -1.05);
          strikePos.y = primaryTarget.homePos.y;
        } else {
          strikePos.copy(actorHome).addScaledVector(attackDir, 1.2);
        }
      } else {
        strikePos.copy(actorHome).addScaledVector(attackDir, 2.2);
      }
    } else if (beat.choreography === 'bell_wave') {
      strikePos.copy(actorHome).addScaledVector(attackDir, 0.85);
    } else if (
      beat.choreography === 'feed_ink' ||
      beat.choreography === 'pacify_ascend'
    ) {
      strikePos.copy(actorHome).addScaledVector(attackDir, 0.8);
    } else if (beat.choreography === 'lantern_flare') {
      strikePos.copy(actorHome).addScaledVector(attackDir, 0.55);
    } else if (beat.choreography === 'ranged_orb') {
      strikePos.copy(actorHome).addScaledVector(attackDir, 0.35);
    } else if (beat.choreography === 'curse_siphon') {
      strikePos.copy(actorHome).addScaledVector(attackDir, 0.32);
    } else if (beat.choreography === 'guard_mend') {
      const selfOnly =
        targets.length === 0 || (targets.length === 1 && targets[0]?.key === actor?.key);
      const stepDist = selfOnly ? 0.16 : 0.24;
      const forwardSign = beat.actorSide === 'ally' ? 1 : -1;
      const stepVec = selfOnly ? new THREE.Vector3(forwardSign, 0, 0) : attackDir;
      strikePos.copy(actorHome).addScaledVector(stepVec, stepDist);
    }

    const faceTargetYaw =
      targets.length === 1 && targets[0]?.key === actor?.key
        ? actorYaw
        : yawBetween(actorHome, targetCentroid, actorYaw);

    return {
      beat,
      elapsed: 0,
      duration: timing.duration,
      fireT: timing.fireT,
      impactT: timing.impactT,
      fireTriggered: false,
      impactTriggered: false,
      dustStepsTriggered: 0,
      seed,
      actorKey: actor ? actor.key : null,
      targetKeys: targets.map((t) => t.key),
      strikePos,
      attackDir,
      faceTargetYaw,
    };
  }

  private processBeatEvents(
    runtime: ActiveBeatRuntime,
    _prevT: number,
    currT: number,
    reducedMotion: boolean,
    onHitStopTriggered: () => void
  ): void {
    const { beat } = runtime;
    const actor = runtime.actorKey ? this.fighters.get(runtime.actorKey) ?? null : null;
    const targets = runtime.targetKeys
      .map((k) => this.fighters.get(k))
      .filter((f): f is FighterInternal => Boolean(f));

    if (beat.choreography === 'melee_slash') {
      const checkpoints = [0.23, 0.31, 0.39];
      while (runtime.dustStepsTriggered < checkpoints.length) {
        const cp = checkpoints[runtime.dustStepsTriggered];
        if (cp === undefined || currT < cp) break;
        runtime.dustStepsTriggered += 1;
        const dashP = clamp01((cp - 0.2) / 0.26);
        const actorHome = actor ? actor.homePos : new THREE.Vector3();
        const dustPos = new THREE.Vector3().lerpVectors(
          actorHome,
          runtime.strikePos,
          easeOutQuad(dashP)
        );
        dustPos.y = actorHome.y;
        this.spawnDashDustStrokes(
          dustPos,
          runtime.attackDir,
          runtime.seed + runtime.dustStepsTriggered * 97
        );
      }
    }

    if (!runtime.fireTriggered && currT >= runtime.fireT) {
      runtime.fireTriggered = true;
      const flightSec = Math.max(0.05, (runtime.impactT - currT) * runtime.duration);
      this.onBeatFirePhase(runtime, actor, targets, flightSec);
    }

    if (!runtime.impactTriggered && currT >= runtime.impactT) {
      runtime.impactTriggered = true;
      this.onBeatImpactPhase(runtime, actor, targets, reducedMotion, onHitStopTriggered);
    }
  }

  private onBeatFirePhase(
    runtime: ActiveBeatRuntime,
    actor: FighterInternal | null,
    targets: FighterInternal[],
    flightSec: number
  ): void {
    const { beat } = runtime;
    const actorOrigin = actor ? runtime.strikePos.clone() : new THREE.Vector3();
    const targetList =
      targets.length > 0
        ? targets
        : [
            {
              key: '__virtual_target__',
              side: beat.actorSide === 'ally' ? 'enemy' : 'ally',
              id: '__virtual__',
              homePos: actorOrigin.clone().addScaledVector(runtime.attackDir, 3),
              homeYaw: -runtime.faceTargetYaw,
              isBoss: false,
              dissolve: null,
            } satisfies FighterInternal,
          ];

    if (beat.choreography === 'ranged_orb') {
      const launchBase = actorOrigin
        .clone()
        .addScaledVector(runtime.attackDir, 0.36)
        .add(new THREE.Vector3(0, 1.05, 0));
      targetList.forEach((target, idx) => {
        const dest = target.homePos.clone().add(new THREE.Vector3(0, 0.78, 0));
        this.spawnInkMeteorOrb(
          launchBase,
          dest,
          flightSec,
          runtime.seed + idx * 131,
          Boolean(beat.sacredGold)
        );
      });
    } else if (beat.choreography === 'curse_siphon') {
      const launchBase = actorOrigin
        .clone()
        .addScaledVector(runtime.attackDir, 0.34)
        .add(new THREE.Vector3(0, 0.96, 0));
      targetList.forEach((target, idx) => {
        const dest = target.homePos.clone().add(new THREE.Vector3(0, 0.78, 0));
        const lateralSign = idx % 2 === 0 ? 1 : -1;
        this.spawnSpinningCrescentBlade(
          launchBase,
          dest,
          lateralSign,
          flightSec,
          runtime.seed + idx * 193
        );
      });
    } else if (beat.choreography === 'bell_wave') {
      const centroid = this.computeTargetCentroid(targetList, actorOrigin, runtime.attackDir);
      const bellOrigin = runtime.strikePos.clone().add(new THREE.Vector3(0, 0.88, 0));
      this.spawnBellSonicWaves(bellOrigin, centroid, Boolean(beat.sacredGold));
    } else if (beat.choreography === 'lantern_flare') {
      const centroid = this.computeTargetCentroid(targetList, actorOrigin, runtime.attackDir);
      this.spawnLanternFlarePillar(runtime.strikePos, centroid, runtime.seed + 59);
    } else if (beat.choreography === 'guard_mend') {
      const wardTargets = targets.length > 0 ? targets : actor ? [actor] : [];
      wardTargets.forEach((t, idx) => {
        this.spawnWardShieldsAndHealRing(t.homePos, runtime.seed + idx * 211);
      });
    } else if (
      beat.choreography === 'feed_ink' ||
      beat.choreography === 'pacify_ascend'
    ) {
      const handOrigin = runtime.strikePos
        .clone()
        .addScaledVector(runtime.attackDir, 0.3)
        .add(new THREE.Vector3(0, 0.84, 0));
      const primary = targetList[0];
      if (primary) {
        const heartDest = primary.homePos.clone().add(new THREE.Vector3(0, 0.82, 0));
        this.spawnWarmFeedDroplets(
          handOrigin,
          heartDest,
          12,
          flightSec,
          runtime.seed + 307,
          Boolean(beat.sacredGold)
        );
      }
    }
  }

  private onBeatImpactPhase(
    runtime: ActiveBeatRuntime,
    actor: FighterInternal | null,
    targets: FighterInternal[],
    reducedMotion: boolean,
    onHitStopTriggered: () => void
  ): void {
    const { beat } = runtime;
    const isOffensive = isOffensiveBeat(beat);

    const anyBossTarget = targets.some((t) => t.isBoss);

    if (!reducedMotion && (isOffensive || beat.choreography === 'pacify_ascend')) {
      if (isOffensive) {
        this.hitStopRemaining = HIT_STOP_DURATION;
        onHitStopTriggered();
      }
      const amp = isOffensive
        ? anyBossTarget
          ? SHAKE_BASE_AMP * 1.18
          : SHAKE_BASE_AMP
        : SHAKE_BASE_AMP * 0.45;
      this.triggerCameraShake(amp, runtime.seed);
    }

    if (beat.choreography === 'melee_slash') {
      if (targets.length > 1) {
        const centroid = this.computeTargetCentroid(
          targets,
          runtime.strikePos,
          runtime.attackDir
        );
        const arcCenter = centroid.clone().add(new THREE.Vector3(0, 0.78, 0));
        this.spawnCrescentSlashArc(
          arcCenter,
          runtime.faceTargetYaw,
          0.16,
          1.45,
          Boolean(beat.sacredGold),
          runtime.seed + 11
        );
        this.spawnGroundShockwaveRing(centroid, 0.25, 1.85, 0.4, false);
        this.spawnInkSplatterDroplets(
          arcCenter,
          18,
          runtime.attackDir,
          0.48,
          runtime.seed + 29
        );
      } else {
        const target = targets[0];
        const impactBase = target
          ? target.homePos.clone()
          : runtime.strikePos.clone().addScaledVector(runtime.attackDir, 1.05);
        const arcCenter = impactBase.clone().add(new THREE.Vector3(0, 0.78, 0));
        const arcRadius = target?.isBoss ? 1.24 : 0.98;
        this.spawnCrescentSlashArc(
          arcCenter,
          runtime.faceTargetYaw,
          -0.46,
          arcRadius,
          Boolean(beat.sacredGold),
          runtime.seed + 17
        );
        this.spawnGroundShockwaveRing(
          impactBase,
          0.18,
          target?.isBoss ? 1.65 : 1.38,
          0.38,
          false
        );
        this.spawnInkSplatterDroplets(
          arcCenter,
          18,
          runtime.attackDir,
          0.48,
          runtime.seed + 41
        );
      }
    } else if (beat.choreography === 'ranged_orb') {
      targets.forEach((target, idx) => {
        const center = target.homePos.clone().add(new THREE.Vector3(0, 0.78, 0));
        this.spawnOrbImpactBurst(
          center,
          target.homePos,
          target.isBoss ? 1.3 : 1,
          runtime.seed + idx * 71
        );
        this.spawnInkSplatterDroplets(
          center,
          14,
          runtime.attackDir,
          0.46,
          runtime.seed + idx * 83 + 5
        );
      });
    } else if (beat.choreography === 'curse_siphon') {
      const casterChest = (actor ? actor.homePos : runtime.strikePos)
        .clone()
        .add(new THREE.Vector3(0, 0.86, 0));
      const perTargetSiphon = Math.max(8, Math.ceil(8 / Math.max(1, targets.length)));

      targets.forEach((target, idx) => {
        const center = target.homePos.clone().add(new THREE.Vector3(0, 0.78, 0));
        this.spawnCrescentSlashArc(
          center,
          runtime.faceTargetYaw,
          idx % 2 === 0 ? 0.58 : -0.58,
          0.86,
          false,
          runtime.seed + idx * 53
        );
        this.spawnOrbImpactBurst(center, target.homePos, 0.88, runtime.seed + idx * 67);
        this.spawnInkSplatterDroplets(
          center,
          12,
          runtime.attackDir,
          0.44,
          runtime.seed + idx * 97
        );
        this.spawnSiphonDroplets(
          center,
          casterChest,
          perTargetSiphon,
          runtime.seed + idx * 149
        );
      });
    } else if (beat.choreography === 'bell_wave') {
      targets.forEach((target) => {
        this.spawnGroundShockwaveRing(target.homePos, 0.16, 1.15, 0.36, true);
      });
    } else if (beat.choreography === 'lantern_flare') {
      targets.forEach((target) => {
        this.spawnGroundShockwaveRing(target.homePos, 0.2, 1.25, 0.42, true);
      });
    } else if (beat.choreography === 'feed_ink') {
      targets.forEach((target) => {
        this.spawnGroundShockwaveRing(target.homePos, 0.18, 1.1, 0.46, true);
      });
    }

    for (const target of targets) {
      const evaded = fighterMatchesIds(target, beat.evadedTargetIds);
      if (evaded) {
        this.spawnGroundShockwaveRing(target.homePos, 0.22, 0.92, 0.4, true);
      }

      const hasExplicitPacifiedIds =
        Array.isArray(beat.pacifiedTargetIds) && beat.pacifiedTargetIds.length > 0;
      const isPacified = hasExplicitPacifiedIds
        ? fighterMatchesIds(target, beat.pacifiedTargetIds)
        : beat.choreography === 'pacify_ascend' && this.externallyGoneKeys.has(target.key);
      const isDefeated = fighterMatchesIds(target, beat.defeatedTargetIds);

      if (isPacified) {
        this.triggerFighterDissolve(
          target,
          'pacify',
          target.homePos,
          runtime.attackDir,
          Boolean(beat.sacredGold),
          runtime.seed + hashStringSeed(target.key)
        );
      } else if (isDefeated) {
        this.triggerFighterDissolve(
          target,
          'defeat',
          target.homePos,
          runtime.attackDir,
          Boolean(beat.sacredGold),
          runtime.seed + hashStringSeed(target.key)
        );
      } else if (
        this.externallyGoneKeys.has(target.key) &&
        !this.hasRemainingQueuedFateFor(target)
      ) {
        this.triggerFighterDissolve(
          target,
          beat.choreography === 'feed_ink' || beat.choreography === 'pacify_ascend'
            ? 'pacify'
            : 'defeat',
          target.homePos,
          runtime.attackDir,
          Boolean(beat.sacredGold),
          runtime.seed + hashStringSeed(target.key)
        );
      } else if (isOffensive && !evaded) {
        this.spawnDashDustStrokes(
          target.homePos,
          runtime.attackDir.clone().negate(),
          runtime.seed + hashStringSeed(target.key) + 19
        );
      }
    }
  }

  private hasRemainingQueuedFateFor(fighter: FighterInternal): boolean {
    for (const b of this.beatQueue) {
      if (
        fighterMatchesIds(fighter, b.defeatedTargetIds) ||
        fighterMatchesIds(fighter, b.pacifiedTargetIds) ||
        b.targetIds.includes(fighter.id) ||
        b.targetIds.includes(fighter.key)
      ) {
        return true;
      }
    }
    return false;
  }

  private triggerFighterDissolve(
    fighter: FighterInternal,
    kind: 'defeat' | 'pacify',
    originPos: THREE.Vector3,
    recoilDir: THREE.Vector3,
    sacredGold: boolean,
    seed: number
  ): void {
    if (fighter.dissolve) return;

    const dir = recoilDir.clone();
    dir.y = 0;
    if (dir.lengthSq() < 1e-6) {
      dir.set(fighter.side === 'enemy' ? 1 : -1, 0, 0);
    } else {
      dir.normalize();
    }

    const duration =
      kind === 'defeat' ? DEFEAT_DISSOLVE_DURATION : PACIFY_DISSOLVE_DURATION;

    fighter.dissolve = {
      kind,
      elapsed: 0,
      duration,
      completed: false,
      originPos: originPos.clone(),
      originYaw: fighter.homeYaw,
      recoilDir: dir,
    };

    if (kind === 'defeat') {
      this.spawnInkShatterDissolveVfx(originPos, dir, seed);
    } else {
      this.spawnAscendingRibbonDissolveVfx(originPos, sacredGold, seed);
    }
  }

  private stepDissolves(dt: number): void {
    if (dt <= 0) return;
    for (const fighter of this.fighters.values()) {
      const d = fighter.dissolve;
      if (!d || d.completed) continue;
      d.elapsed += dt;
      if (d.elapsed >= d.duration) {
        d.elapsed = d.duration;
        d.completed = true;
      }
    }
  }

  private computeActorPoses(): Map<string, ArenaActorPose> {
    const poses = new Map<string, ArenaActorPose>();
    const runtime = this.activeBeat;
    const t = runtime ? clamp01(runtime.elapsed / runtime.duration) : 0;

    for (const key of this.fighterOrder) {
      const fighter = this.fighters.get(key);
      if (!fighter) continue;

      if (fighter.dissolve) {
        poses.set(key, this.computeDissolvePose(fighter, fighter.dissolve));
        continue;
      }

      const pos = fighter.homePos.clone();
      let yaw = fighter.homeYaw;
      let scale = 1;
      let anim: ModelAnimState = 'idle';
      let animProgress: number | undefined;

      if (runtime) {
        if (runtime.actorKey === key) {
          const actorPose = this.computeActiveActorPose(fighter, runtime, t);
          pos.copy(actorPose.position);
          yaw = actorPose.yaw;
          scale = actorPose.scale;
          anim = actorPose.anim;
          animProgress = actorPose.animProgress;
        } else if (runtime.targetKeys.includes(key)) {
          const targetPose = this.computeActiveTargetPose(fighter, runtime, t);
          pos.copy(targetPose.position);
          yaw = targetPose.yaw;
          scale = targetPose.scale;
          anim = targetPose.anim;
          animProgress = targetPose.animProgress;
        }
      }

      poses.set(key, {
        key,
        position: pos,
        yaw,
        scale,
        visible: true,
        anim,
        animProgress,
      });
    }

    return poses;
  }

  private computeDissolvePose(
    fighter: FighterInternal,
    dissolve: FighterDissolveState
  ): ArenaActorPose {
    if (dissolve.completed) {
      return {
        key: fighter.key,
        position: dissolve.originPos.clone(),
        yaw: dissolve.originYaw,
        scale: 0.01,
        visible: false,
        anim: dissolve.kind === 'pacify' ? 'pacify' : 'hurt',
        animProgress: 1,
      };
    }

    const u = clamp01(dissolve.elapsed / dissolve.duration);

    if (dissolve.kind === 'defeat') {
      const slide = (fighter.isBoss ? 0.28 : 0.48) * easeOutCubic(u);
      const pos = dissolve.originPos
        .clone()
        .addScaledVector(dissolve.recoilDir, slide);
      const popY = Math.sin(Math.min(1, u * 3.2) * Math.PI) * 0.09;
      const sinkY = u * u * 0.56;
      pos.y = dissolve.originPos.y + popY - sinkY;

      const yaw =
        dissolve.originYaw + Math.sin(u * Math.PI * 3.5) * 0.16 * (1 - u);
      const stretch = u < 0.1 ? 1 + (u / 0.1) * 0.07 : 1.07 * (1 - Math.pow((u - 0.1) / 0.9, 1.38));
      const scale = Math.max(0.04, stretch);

      return {
        key: fighter.key,
        position: pos,
        yaw,
        scale,
        visible: true,
        anim: 'hurt',
        animProgress: clamp01(u * 1.25),
      };
    }

    const pos = dissolve.originPos.clone();
    const ascendU = clamp01((u - 0.18) / 0.82);
    pos.y = dissolve.originPos.y + Math.pow(ascendU, 1.55) * 0.68;
    const yaw = dissolve.originYaw + ascendU * 0.35;
    const scale = Math.max(0.04, 1 - Math.pow(u, 1.75) * 0.96);

    return {
      key: fighter.key,
      position: pos,
      yaw,
      scale,
      visible: true,
      anim: 'pacify',
      animProgress: u,
    };
  }

  private computeActiveActorPose(
    fighter: FighterInternal,
    runtime: ActiveBeatRuntime,
    t: number
  ): {
    position: THREE.Vector3;
    yaw: number;
    scale: number;
    anim: ModelAnimState;
    animProgress?: number;
  } {
    const kind = runtime.beat.choreography;
    const home = fighter.homePos;
    const strike = runtime.strikePos;
    const pos = home.clone();
    let yaw = fighter.homeYaw;
    let scale = 1;
    let anim: ModelAnimState = 'idle';
    let animProgress: number | undefined;

    if (kind === 'melee_slash') {
      if (t < 0.2) {
        const p = clamp01(t / 0.2);
        pos.copy(home).addScaledVector(runtime.attackDir, -0.12 * Math.sin(p * Math.PI * 0.5));
        pos.y = home.y - 0.045 * Math.sin(p * Math.PI);
        yaw = lerpAngle(fighter.homeYaw, runtime.faceTargetYaw, easeOutQuad(p));
        scale = 1 - 0.03 * Math.sin(p * Math.PI);
        anim = 'attack_melee';
        animProgress = p * 0.24;
      } else if (t < 0.46) {
        const p = clamp01((t - 0.2) / 0.26);
        const startPos = home.clone().addScaledVector(runtime.attackDir, -0.12);
        pos.lerpVectors(startPos, strike, easeInOutCubic(p));
        pos.y = home.y + Math.sin(p * Math.PI) * 0.28;
        yaw = runtime.faceTargetYaw;
        anim = 'attack_melee';
        animProgress = 0.24 + p * 0.28;
      } else if (t < 0.54) {
        const p = clamp01((t - 0.46) / 0.08);
        pos.copy(strike).addScaledVector(runtime.attackDir, 0.08 * (1 - p));
        yaw = runtime.faceTargetYaw;
        scale = 1 + 0.035 * (1 - p);
        anim = 'attack_melee';
        animProgress = 0.52 + p * 0.28;
      } else {
        const p = clamp01((t - 0.54) / 0.46);
        const easeP = easeInOutCubic(p);
        pos.lerpVectors(strike, home, easeP);
        pos.y = home.y + Math.sin(p * Math.PI) * 0.34;
        yaw = lerpAngle(runtime.faceTargetYaw, fighter.homeYaw, easeP);
        anim = p < 0.78 ? 'dodge' : 'idle';
        animProgress = p < 0.78 ? clamp01(p / 0.78) : undefined;
      }
      return { position: pos, yaw, scale, anim, animProgress };
    }

    if (kind === 'ranged_orb' || kind === 'curse_siphon') {
      const fireT = runtime.fireT;
      const holdUntil = 0.68;
      if (t < fireT) {
        const p = clamp01(t / fireT);
        pos.lerpVectors(home, strike, easeOutCubic(p));
        pos.y = home.y + 0.07 * easeOutQuad(p);
        yaw = lerpAngle(fighter.homeYaw, runtime.faceTargetYaw, easeOutQuad(p));
        anim = 'attack_skill';
        animProgress = p * 0.48;
      } else if (t < holdUntil) {
        const p = clamp01((t - fireT) / (holdUntil - fireT));
        pos.copy(strike).addScaledVector(runtime.attackDir, -0.06 * Math.sin(p * Math.PI));
        pos.y = home.y + 0.07 * (1 - p * 0.6);
        yaw = runtime.faceTargetYaw;
        anim = 'attack_skill';
        animProgress = 0.48 + p * 0.44;
      } else {
        const p = clamp01((t - holdUntil) / (1 - holdUntil));
        const easeP = easeInOutCubic(p);
        pos.lerpVectors(strike, home, easeP);
        yaw = lerpAngle(runtime.faceTargetYaw, fighter.homeYaw, easeP);
        anim = p < 0.75 ? 'walk' : 'idle';
        animProgress = p < 0.75 ? p : undefined;
      }
      return { position: pos, yaw, scale, anim, animProgress };
    }

    if (kind === 'bell_wave') {
      if (t < 0.26) {
        const p = clamp01(t / 0.26);
        pos.lerpVectors(home, strike, easeOutCubic(p));
        pos.y = home.y + Math.sin(p * Math.PI) * 0.19;
        yaw = lerpAngle(fighter.homeYaw, runtime.faceTargetYaw, easeOutQuad(p));
        anim = 'attack_skill';
        animProgress = p * 0.44;
      } else if (t < 0.64) {
        const p = clamp01((t - 0.26) / 0.38);
        pos.copy(strike);
        pos.y = home.y + 0.06 * Math.sin(p * Math.PI);
        yaw = runtime.faceTargetYaw;
        anim = 'attack_skill';
        animProgress = 0.44 + p * 0.48;
      } else {
        const p = clamp01((t - 0.64) / 0.36);
        const easeP = easeInOutCubic(p);
        pos.lerpVectors(strike, home, easeP);
        pos.y = home.y + Math.sin(p * Math.PI) * 0.16;
        yaw = lerpAngle(runtime.faceTargetYaw, fighter.homeYaw, easeP);
        anim = p < 0.75 ? 'dodge' : 'idle';
        animProgress = p < 0.75 ? p : undefined;
      }
      return { position: pos, yaw, scale, anim, animProgress };
    }

    if (kind === 'lantern_flare') {
      if (t < 0.34) {
        const p = clamp01(t / 0.34);
        pos.lerpVectors(home, strike, easeOutCubic(p));
        yaw = lerpAngle(fighter.homeYaw, runtime.faceTargetYaw, easeOutQuad(p));
        anim = 'cast';
        animProgress = p * 0.5;
      } else if (t < 0.68) {
        const p = clamp01((t - 0.34) / 0.34);
        pos.copy(strike);
        pos.y = home.y + 0.05 * Math.sin(p * Math.PI);
        yaw = runtime.faceTargetYaw;
        anim = 'cast';
        animProgress = 0.5 + p * 0.45;
      } else {
        const p = clamp01((t - 0.68) / 0.32);
        const easeP = easeInOutCubic(p);
        pos.lerpVectors(strike, home, easeP);
        yaw = lerpAngle(runtime.faceTargetYaw, fighter.homeYaw, easeP);
        anim = p < 0.75 ? 'walk' : 'idle';
      }
      return { position: pos, yaw, scale, anim, animProgress };
    }

    if (kind === 'guard_mend') {
      if (t < 0.3) {
        const p = clamp01(t / 0.3);
        pos.lerpVectors(home, strike, easeOutCubic(p));
        pos.y = home.y - 0.025 * Math.sin(p * Math.PI);
        yaw = lerpAngle(fighter.homeYaw, runtime.faceTargetYaw, easeOutQuad(p));
        anim = 'cast';
        animProgress = p * 0.48;
      } else if (t < 0.66) {
        const p = clamp01((t - 0.3) / 0.36);
        pos.copy(strike);
        yaw = runtime.faceTargetYaw;
        anim = 'cast';
        animProgress = 0.48 + p * 0.46;
      } else {
        const p = clamp01((t - 0.66) / 0.34);
        const easeP = easeInOutCubic(p);
        pos.lerpVectors(strike, home, easeP);
        yaw = lerpAngle(runtime.faceTargetYaw, fighter.homeYaw, easeP);
        anim = 'idle';
      }
      return { position: pos, yaw, scale, anim, animProgress };
    }

    if (t < 0.24) {
      const p = clamp01(t / 0.24);
      pos.lerpVectors(home, strike, easeInOutCubic(p));
      pos.y = home.y + Math.abs(Math.sin(p * Math.PI * 2)) * 0.035;
      yaw = lerpAngle(fighter.homeYaw, runtime.faceTargetYaw, easeOutQuad(p));
      anim = 'walk';
      animProgress = p;
    } else if (t < 0.72) {
      const p = clamp01((t - 0.24) / 0.48);
      pos.copy(strike);
      yaw = runtime.faceTargetYaw;
      anim = 'pacify';
      animProgress = p;
    } else {
      const p = clamp01((t - 0.72) / 0.28);
      const easeP = easeInOutCubic(p);
      pos.lerpVectors(strike, home, easeP);
      yaw = lerpAngle(runtime.faceTargetYaw, fighter.homeYaw, easeP);
      anim = p < 0.8 ? 'walk' : 'idle';
      animProgress = p < 0.8 ? p : undefined;
    }

    return { position: pos, yaw, scale, anim, animProgress };
  }

  private computeActiveTargetPose(
    fighter: FighterInternal,
    runtime: ActiveBeatRuntime,
    t: number
  ): {
    position: THREE.Vector3;
    yaw: number;
    scale: number;
    anim: ModelAnimState;
    animProgress?: number;
  } {
    const home = fighter.homePos.clone();
    const yaw = fighter.homeYaw;

    if (t < runtime.impactT) {
      return { position: home, yaw, scale: 1, anim: 'idle' };
    }

    const { beat } = runtime;
    const postSpan = Math.max(0.15, 1 - runtime.impactT);
    const postP = clamp01((t - runtime.impactT) / postSpan);

    if (fighterMatchesIds(fighter, beat.evadedTargetIds)) {
      const dodgeWindow = clamp01((t - runtime.impactT) / Math.min(0.46, postSpan));
      const hop = Math.sin(dodgeWindow * Math.PI);
      const perp = new THREE.Vector3(-runtime.attackDir.z, 0, runtime.attackDir.x);
      if (perp.lengthSq() < 1e-6) {
        perp.set(0, 0, 1);
      } else {
        perp.normalize();
      }
      const sideSign = (hashStringSeed(fighter.key) & 1) === 0 ? 1 : -1;
      const pos = home
        .clone()
        .addScaledVector(perp, sideSign * 0.55 * hop)
        .addScaledVector(runtime.attackDir, 0.12 * hop);
      pos.y = home.y + 0.18 * hop;

      return {
        position: pos,
        yaw,
        scale: 1,
        anim: dodgeWindow < 0.95 ? 'dodge' : 'idle',
        animProgress: dodgeWindow < 0.95 ? dodgeWindow : undefined,
      };
    }

    if (beat.choreography === 'guard_mend') {
      const pulse = Math.sin(postP * Math.PI);
      return {
        position: home,
        yaw,
        scale: 1 + 0.032 * pulse,
        anim: 'idle',
      };
    }

    if (
      beat.choreography === 'feed_ink' ||
      beat.choreography === 'pacify_ascend'
    ) {
      return {
        position: home,
        yaw,
        scale: 1,
        anim: 'pacify',
        animProgress: postP,
      };
    }

    const hasOffensiveImpact = isOffensiveBeat(beat);

    if (!hasOffensiveImpact) {
      if (isFriendlyOrSelfBeat(beat)) {
        const pulse = Math.sin(postP * Math.PI);
        return {
          position: home,
          yaw,
          scale: 1 + 0.032 * pulse,
          anim: 'idle',
        };
      }
      return { position: home, yaw, scale: 1, anim: 'idle' };
    }

    const baseKnock =
      beat.choreography === 'melee_slash'
        ? 0.44
        : beat.choreography === 'bell_wave'
          ? 0.4
          : 0.36;
    const maxKnock = fighter.isBoss ? baseKnock * 0.56 : baseKnock;

    const snapOut = postP < 0.22 ? easeOutCubic(postP / 0.22) : 1 - easeInOutCubic((postP - 0.22) / 0.78);
    const pos = home.clone().addScaledVector(runtime.attackDir, maxKnock * snapOut);
    const hurtP = clamp01((t - runtime.impactT) / Math.min(0.38, postSpan));

    return {
      position: pos,
      yaw,
      scale: 1 - 0.03 * Math.sin(hurtP * Math.PI),
      anim: hurtP < 0.96 ? 'hurt' : 'idle',
      animProgress: hurtP < 0.96 ? hurtP : undefined,
    };
  }

  private computeCallout(): ArenaCalloutState {
    if (!this.activeBeat) return null;
    const { beat, impactTriggered } = this.activeBeat;
    const impactText = impactTriggered ? buildImpactCalloutText(beat) : undefined;
    return {
      label: beat.label,
      actorSide: beat.actorSide,
      ...(impactText ? { impactText } : {}),
    };
  }

  private triggerCameraShake(amplitude: number, seed: number): void {
    this.shakeElapsed = 0;
    this.shakeAmp = amplitude;
    this.shakePhase = (seed % 628) * 0.01;
  }

  private computeCameraFrame(
    dt: number,
    defaultCamPos: THREE.Vector3,
    defaultLookAt: THREE.Vector3,
    actors: Map<string, ArenaActorPose>,
    reducedMotion: boolean
  ): ArenaCameraFrame {
    if (reducedMotion) {
      this.smoothedCamPos.copy(defaultCamPos);
      this.smoothedLookAt.copy(defaultLookAt);
      this.shakeElapsed = SHAKE_DURATION;
      return {
        position: defaultCamPos.clone(),
        lookAt: defaultLookAt.clone(),
      };
    }

    const goalPos = defaultCamPos.clone();
    const goalLook = defaultLookAt.clone();

    if (this.activeBeat) {
      const runtime = this.activeBeat;
      const actorPose = runtime.actorKey ? actors.get(runtime.actorKey) : undefined;
      const attackerPos = actorPose ? actorPose.position : defaultLookAt;

      const targetCenter = new THREE.Vector3();
      let targetCount = 0;
      for (const tKey of runtime.targetKeys) {
        const tp = actors.get(tKey);
        if (tp) {
          targetCenter.add(tp.position);
          targetCount += 1;
        }
      }
      if (targetCount > 0) {
        targetCenter.multiplyScalar(1 / targetCount);
      } else {
        targetCenter.copy(attackerPos);
      }

      const clashMid = new THREE.Vector3()
        .addVectors(attackerPos, targetCenter)
        .multiplyScalar(0.5);
      const elevatedMid = new THREE.Vector3(
        clashMid.x,
        clashMid.y + 0.72,
        clashMid.z
      );

      goalPos.lerp(elevatedMid, 0.26);
      goalLook.lerp(
        new THREE.Vector3(
          clashMid.x,
          defaultLookAt.y * 0.6 + (clashMid.y + 0.72) * 0.4,
          clashMid.z
        ),
        0.38
      );
    }

    const alpha = dt > 0 ? 1 - Math.exp(-dt * 10.5) : 0.25;
    this.smoothedCamPos.lerp(goalPos, alpha);
    this.smoothedLookAt.lerp(goalLook, alpha);

    const outPos = this.smoothedCamPos.clone();
    const outLook = this.smoothedLookAt.clone();

    if (this.shakeElapsed < SHAKE_DURATION) {
      this.shakeElapsed += dt;
      const decay = Math.max(0, 1 - this.shakeElapsed / SHAKE_DURATION);
      const env = this.shakeAmp * decay * decay;
      const sx = Math.sin(this.shakeElapsed * 94 + this.shakePhase) * env;
      const sy = Math.cos(this.shakeElapsed * 121 + this.shakePhase * 1.7) * env * 0.78;
      const sz = Math.sin(this.shakeElapsed * 73 + this.shakePhase * 0.6) * env * 0.34;
      outPos.x += sx;
      outPos.y += sy;
      outPos.z += sz;
      outLook.x += sx * 0.45;
      outLook.y += sy * 0.45;
    }

    return {
      position: outPos,
      lookAt: outLook,
    };
  }

  private computeTargetCentroid(
    targets: FighterInternal[],
    fallbackOrigin: THREE.Vector3,
    fallbackDir: THREE.Vector3
  ): THREE.Vector3 {
    if (targets.length === 0) {
      return fallbackOrigin.clone().addScaledVector(fallbackDir, 2.6);
    }
    const sum = new THREE.Vector3();
    for (const t of targets) {
      sum.add(t.homePos);
    }
    return sum.multiplyScalar(1 / targets.length);
  }

  private registerVfxNode(node: ActiveVfxNode): void {
    if (this.disposed) {
      for (const g of node.ownedGeometries) g.dispose();
      for (const m of node.ownedMaterials) m.dispose();
      return;
    }
    this.vfxRoot.add(node.object);
    node.update(0, 0);
    this.activeVfx.push(node);
  }

  private stepActiveVfx(dt: number): void {
    for (let i = this.activeVfx.length - 1; i >= 0; i -= 1) {
      const node = this.activeVfx[i];
      if (!node) continue;
      node.age += dt;
      if (node.age >= node.duration) {
        this.vfxRoot.remove(node.object);
        for (const geom of node.ownedGeometries) {
          geom.dispose();
        }
        for (const mat of node.ownedMaterials) {
          mat.dispose();
        }
        this.activeVfx.splice(i, 1);
      } else {
        node.update(clamp01(node.age / node.duration), dt);
      }
    }
  }

  private spawnCrescentSlashArc(
    center: THREE.Vector3,
    facingYaw: number,
    tiltAngle: number,
    radius: number,
    sacredGold: boolean,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    group.position.copy(center);
    group.rotation.order = 'YXZ';
    group.rotation.y = facingYaw;
    group.rotation.z = tiltAngle;
    group.rotation.x = 0.16;

    const arcSpan = Math.PI * 0.75;
    const steps = 9;
    const outerPts: THREE.Vector3[] = [];
    const innerPts: THREE.Vector3[] = [];
    const whiskerPts: THREE.Vector3[] = [];

    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const theta = -arcSpan * 0.5 + u * arcSpan;
      const jitter = (rng() - 0.5) * 0.025;
      const waveY = Math.sin((u - 0.5) * Math.PI) * 0.08;

      outerPts.push(
        new THREE.Vector3(
          Math.sin(theta) * (radius + jitter),
          waveY,
          Math.cos(theta) * (radius + jitter)
        )
      );

      const innerR = radius * 0.85;
      innerPts.push(
        new THREE.Vector3(
          Math.sin(theta) * innerR,
          waveY * 0.85,
          Math.cos(theta) * innerR - 0.012
        )
      );

      const whiskerR = radius * 1.08;
      whiskerPts.push(
        new THREE.Vector3(
          Math.sin(theta * 1.04) * whiskerR,
          waveY + 0.03,
          Math.cos(theta * 1.04) * whiskerR
        )
      );
    }

    const outerGeom = createTaperedTubeGeometry(
      outerPts,
      (t) =>
        Math.max(
          0.004,
          Math.sin(Math.pow(t, 0.82) * Math.PI) *
            0.098 *
            (1 + 0.16 * Math.sin(t * 21))
        ),
      26,
      8
    );
    const outerMat = sacredGold ? this.palette.sacredGold : this.palette.inkDark;
    const outerMesh = new THREE.Mesh(outerGeom, outerMat);
    outerMesh.scale.y = 0.36;
    group.add(outerMesh);

    const innerGeom = createTaperedTubeGeometry(
      innerPts,
      (t) => Math.max(0.003, Math.sin(t * Math.PI) * 0.045),
      22,
      6
    );
    const innerMesh = new THREE.Mesh(innerGeom, this.palette.paperCloth);
    innerMesh.scale.y = 0.42;
    group.add(innerMesh);

    const whiskerGeom = createTaperedTubeGeometry(
      whiskerPts,
      (t) => Math.max(0.002, Math.sin(t * Math.PI) * 0.024),
      18,
      5
    );
    const whiskerMesh = new THREE.Mesh(whiskerGeom, this.palette.dryBrushWood);
    whiskerMesh.scale.y = 0.35;
    group.add(whiskerMesh);

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: 0.36,
      ownedGeometries: [outerGeom, innerGeom, whiskerGeom],
      ownedMaterials: [],
      update: (u) => {
        group.rotation.y = facingYaw + (u - 0.25) * 0.56;
        const expand = 0.86 + 0.34 * easeOutCubic(u);
        const thickness =
          u < 0.24 ? 0.55 + (u / 0.24) * 0.45 : Math.max(0.02, 1 - (u - 0.24) / 0.76);
        group.scale.set(expand, thickness, expand);
      },
    });
  }

  private spawnInkSplatterDroplets(
    origin: THREE.Vector3,
    count: number,
    forwardDir: THREE.Vector3,
    duration: number,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();

    const particles: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      baseScale: number;
      rotSpeed: number;
    }> = [];

    for (let i = 0; i < count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const radialSpeed = 1.4 + rng() * 3.1;
      const forwardBias = 0.8 + rng() * 1.7;
      const vx = Math.cos(angle) * radialSpeed + forwardDir.x * forwardBias;
      const vz = Math.sin(angle) * radialSpeed + forwardDir.z * forwardBias;
      const vy = 1.3 + rng() * 2.9;
      const baseScale = 0.036 + rng() * 0.048;

      const mat = i % 4 === 0 ? this.palette.dryBrushWood : this.palette.inkDark;
      const mesh = new THREE.Mesh(this.sharedGeometries.droplet, mat);
      mesh.position.copy(origin);
      mesh.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      group.add(mesh);

      particles.push({
        mesh,
        vx,
        vy,
        vz,
        baseScale,
        rotSpeed: (rng() - 0.5) * 14,
      });
    }

    const gravity = -9.4;

    this.registerVfxNode({
      object: group,
      age: 0,
      duration,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const elapsed = u * duration;
        const fade = u < 0.62 ? 1 : Math.max(0.02, 1 - (u - 0.62) / 0.38);

        for (const p of particles) {
          const x = origin.x + p.vx * elapsed;
          const z = origin.z + p.vz * elapsed;
          const rawY = origin.y + p.vy * elapsed + 0.5 * gravity * elapsed * elapsed;

          if (rawY <= 0.018) {
            p.mesh.position.set(x, 0.018, z);
            p.mesh.rotation.set(0, p.mesh.rotation.y, 0);
            const blot = p.baseScale * fade;
            p.mesh.scale.set(blot * 1.75, Math.max(0.004, blot * 0.16), blot * 1.75);
          } else {
            p.mesh.position.set(x, rawY, z);
            p.mesh.rotation.x += p.rotSpeed * 0.02;
            p.mesh.rotation.z += p.rotSpeed * 0.016;
            const s = Math.max(0.004, p.baseScale * fade);
            p.mesh.scale.set(s * 0.85, s * 1.35, s * 0.85);
          }
        }
      },
    });
  }

  private spawnGroundShockwaveRing(
    center: THREE.Vector3,
    startRadius: number,
    endRadius: number,
    duration: number,
    includePaperEcho: boolean
  ): void {
    const group = new THREE.Group();
    group.position.set(center.x, center.y + 0.022, center.z);

    const outerRing = new THREE.Mesh(this.sharedGeometries.flatRing, this.palette.inkDark);
    group.add(outerRing);

    let paperRing: THREE.Mesh | null = null;
    if (includePaperEcho) {
      paperRing = new THREE.Mesh(this.sharedGeometries.flatRing, this.palette.paperCloth);
      paperRing.position.y = 0.004;
      group.add(paperRing);
    }

    this.registerVfxNode({
      object: group,
      age: 0,
      duration,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const r = startRadius + (endRadius - startRadius) * easeOutCubic(u);
        const taper = Math.max(0.02, 1 - Math.pow(u, 1.4));
        outerRing.scale.set(r, taper, r);
        if (paperRing) {
          const innerR = Math.max(0.05, r * 0.78);
          paperRing.scale.set(innerR, taper, innerR);
        }
      },
    });
  }

  private spawnDashDustStrokes(
    footPos: THREE.Vector3,
    moveDir: THREE.Vector3,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    group.position.set(footPos.x, footPos.y + 0.025, footPos.z);

    const backYaw = Math.atan2(-moveDir.x, -moveDir.z);
    const strokes: Array<{
      mesh: THREE.Mesh;
      drift: THREE.Vector3;
      len: number;
    }> = [];

    for (let i = 0; i < 3; i += 1) {
      const mat = i === 1 ? this.palette.inkDark : this.palette.dryBrushWood;
      const mesh = new THREE.Mesh(this.sharedGeometries.dustStroke, mat);
      const spreadYaw = backYaw + (i - 1) * 0.28 + (rng() - 0.5) * 0.14;
      mesh.rotation.y = spreadYaw + Math.PI * 0.5;
      mesh.position.set(
        (rng() - 0.5) * 0.22,
        i * 0.014,
        (rng() - 0.5) * 0.22
      );
      group.add(mesh);

      strokes.push({
        mesh,
        drift: new THREE.Vector3(
          Math.sin(spreadYaw) * (0.55 + rng() * 0.35),
          0.08 + rng() * 0.08,
          Math.cos(spreadYaw) * (0.55 + rng() * 0.35)
        ),
        len: 0.34 + rng() * 0.24,
      });
    }

    const duration = 0.32;
    this.registerVfxNode({
      object: group,
      age: 0,
      duration,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const ease = easeOutQuad(u);
        const fade = Math.max(0.02, 1 - u);
        for (const s of strokes) {
          s.mesh.position.set(
            s.drift.x * ease * 0.45,
            0.01 + s.drift.y * ease,
            s.drift.z * ease * 0.45
          );
          s.mesh.scale.set(s.len * (0.65 + ease * 0.65), fade, fade);
        }
      },
    });
  }

  private spawnInkMeteorOrb(
    startPos: THREE.Vector3,
    endPos: THREE.Vector3,
    flightDuration: number,
    seed: number,
    sacredGold: boolean
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    group.position.copy(startPos);

    const coreMat = sacredGold ? this.palette.sacredGold : this.palette.inkDark;
    const core = new THREE.Mesh(this.sharedGeometries.droplet, coreMat);
    core.scale.set(0.18, 0.16, 0.18);
    group.add(core);

    const paperRing = new THREE.Mesh(this.sharedGeometries.torus, this.palette.paperCloth);
    paperRing.scale.setScalar(0.28);
    paperRing.rotation.x = Math.PI * 0.35;
    group.add(paperRing);

    const brushRing = new THREE.Mesh(
      this.sharedGeometries.torus,
      this.palette.dryBrushWood
    );
    brushRing.scale.setScalar(0.22);
    brushRing.rotation.y = Math.PI * 0.4;
    group.add(brushRing);

    const apex = new THREE.Vector3()
      .addVectors(startPos, endPos)
      .multiplyScalar(0.5);
    apex.y = Math.max(startPos.y, endPos.y) + 0.78 + (rng() - 0.5) * 0.16;

    let moteTimer = 0;

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: flightDuration,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u, dt) => {
        const inv = 1 - u;
        group.position.set(
          inv * inv * startPos.x + 2 * inv * u * apex.x + u * u * endPos.x,
          inv * inv * startPos.y + 2 * inv * u * apex.y + u * u * endPos.y,
          inv * inv * startPos.z + 2 * inv * u * apex.z + u * u * endPos.z
        );

        paperRing.rotation.z += dt * 13;
        paperRing.rotation.x += dt * 7;
        brushRing.rotation.y -= dt * 11;
        core.rotation.y += dt * 8;

        moteTimer += dt;
        if (moteTimer >= 0.032) {
          moteTimer = 0;
          this.spawnTrailingInkMote(group.position, 0.055 + rng() * 0.025);
        }
      },
    });
  }

  private spawnTrailingInkMote(pos: THREE.Vector3, radius: number): void {
    const mesh = new THREE.Mesh(this.sharedGeometries.droplet, this.palette.inkDark);
    mesh.position.copy(pos);

    this.registerVfxNode({
      object: mesh,
      age: 0,
      duration: 0.24,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const s = Math.max(0.003, radius * (1 - u));
        mesh.scale.setScalar(s);
        mesh.position.y = pos.y + u * 0.09;
      },
    });
  }

  private spawnOrbImpactBurst(
    center: THREE.Vector3,
    groundPos: THREE.Vector3,
    scaleMult: number,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    group.position.copy(center);

    const ringA = new THREE.Mesh(this.sharedGeometries.torus, this.palette.inkDark);
    ringA.rotation.set(0.5 + rng() * 0.5, rng() * Math.PI, 0.4);
    group.add(ringA);

    const ringB = new THREE.Mesh(this.sharedGeometries.torus, this.palette.paperCloth);
    ringB.rotation.set(-0.6, rng() * Math.PI, -0.5);
    group.add(ringB);

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: 0.38,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const r = (0.18 + 0.96 * easeOutCubic(u)) * scaleMult;
        const thin = Math.max(0.02, 1 - u);
        ringA.scale.set(r, r, thin);
        ringB.scale.set(r * 0.82, r * 0.82, thin);
      },
    });

    this.spawnGroundShockwaveRing(
      groundPos,
      0.16,
      1.25 * scaleMult,
      0.36,
      true
    );
  }

  private spawnSpinningCrescentBlade(
    startPos: THREE.Vector3,
    endPos: THREE.Vector3,
    lateralSign: number,
    flightDuration: number,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    group.position.copy(startPos);

    const bladePts: THREE.Vector3[] = [];
    const innerPts: THREE.Vector3[] = [];
    const span = Math.PI * 0.82;
    const bladeRadius = 0.36;

    for (let i = 0; i <= 8; i += 1) {
      const u = i / 8;
      const a = -span * 0.5 + u * span;
      bladePts.push(
        new THREE.Vector3(Math.sin(a) * bladeRadius, 0, Math.cos(a) * bladeRadius)
      );
      innerPts.push(
        new THREE.Vector3(
          Math.sin(a) * bladeRadius * 0.8,
          0,
          Math.cos(a) * bladeRadius * 0.8
        )
      );
    }

    const bladeGeom = createTaperedTubeGeometry(
      bladePts,
      (t) => Math.max(0.003, Math.sin(t * Math.PI) * 0.048),
      18,
      6
    );
    const bladeMesh = new THREE.Mesh(bladeGeom, this.palette.inkDark);
    bladeMesh.scale.y = 0.34;
    group.add(bladeMesh);

    const edgeGeom = createTaperedTubeGeometry(
      innerPts,
      (t) => Math.max(0.002, Math.sin(t * Math.PI) * 0.024),
      14,
      5
    );
    const edgeMesh = new THREE.Mesh(edgeGeom, this.palette.paperBone);
    edgeMesh.scale.y = 0.4;
    group.add(edgeMesh);

    group.rotation.z = lateralSign * 0.38;

    const dir = new THREE.Vector3().subVectors(endPos, startPos);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    if (perp.lengthSq() > 1e-6) perp.normalize();

    const control = new THREE.Vector3()
      .addVectors(startPos, endPos)
      .multiplyScalar(0.5)
      .addScaledVector(perp, lateralSign * (0.58 + rng() * 0.18));
    control.y = Math.max(startPos.y, endPos.y) + 0.44;

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: flightDuration,
      ownedGeometries: [bladeGeom, edgeGeom],
      ownedMaterials: [],
      update: (u, dt) => {
        const inv = 1 - u;
        group.position.set(
          inv * inv * startPos.x + 2 * inv * u * control.x + u * u * endPos.x,
          inv * inv * startPos.y + 2 * inv * u * control.y + u * u * endPos.y,
          inv * inv * startPos.z + 2 * inv * u * control.z + u * u * endPos.z
        );
        group.rotation.y += dt * 22 * lateralSign;
      },
    });
  }

  private spawnSiphonDroplets(
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    count: number,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();

    const dir = new THREE.Vector3().subVectors(toPos, fromPos);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    if (perp.lengthSq() > 1e-6) perp.normalize();

    const drops: Array<{
      mesh: THREE.Mesh;
      delay: number;
      flight: number;
      ctrl: THREE.Vector3;
      size: number;
    }> = [];

    for (let i = 0; i < count; i += 1) {
      const mat = i % 3 === 0 ? this.palette.dryBrushWood : this.palette.inkDark;
      const mesh = new THREE.Mesh(this.sharedGeometries.droplet, mat);
      mesh.position.copy(fromPos);
      mesh.visible = false;
      group.add(mesh);

      const ctrl = new THREE.Vector3()
        .addVectors(fromPos, toPos)
        .multiplyScalar(0.5)
        .addScaledVector(perp, (rng() - 0.5) * 0.95);
      ctrl.y = Math.max(fromPos.y, toPos.y) + 0.85 + rng() * 0.55;

      drops.push({
        mesh,
        delay: i * 0.02,
        flight: 0.34,
        ctrl,
        size: 0.045 + rng() * 0.025,
      });
    }

    const totalDuration = 0.34 + count * 0.02 + 0.04;

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: totalDuration,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const tSec = u * totalDuration;
        for (const d of drops) {
          const local = (tSec - d.delay) / d.flight;
          if (local < 0 || local >= 1) {
            d.mesh.visible = false;
            continue;
          }
          d.mesh.visible = true;
          const inv = 1 - local;
          d.mesh.position.set(
            inv * inv * fromPos.x + 2 * inv * local * d.ctrl.x + local * local * toPos.x,
            inv * inv * fromPos.y + 2 * inv * local * d.ctrl.y + local * local * toPos.y,
            inv * inv * fromPos.z + 2 * inv * local * d.ctrl.z + local * local * toPos.z
          );
          const env = Math.sin(local * Math.PI);
          const s = Math.max(0.005, d.size * (0.45 + 0.75 * env));
          d.mesh.scale.set(s * 0.85, s * 1.45, s * 0.85);
        }
      },
    });
  }

  private spawnBellSonicWaves(
    originPos: THREE.Vector3,
    targetCentroid: THREE.Vector3,
    sacredGold: boolean
  ): void {
    const group = new THREE.Group();
    const sweepEnd = new THREE.Vector3(
      targetCentroid.x,
      originPos.y * 0.85,
      targetCentroid.z
    );
    const waveYaw = yawBetween(originPos, sweepEnd, 0);

    const waves: Array<{ mesh: THREE.Mesh; delay: number }> = [];
    for (let i = 0; i < 3; i += 1) {
      const mat =
        i === 1
          ? this.palette.paperCloth
          : sacredGold
            ? this.palette.sacredGold
            : this.palette.inkDark;
      const mesh = new THREE.Mesh(this.sharedGeometries.torus, mat);
      mesh.rotation.y = waveYaw;
      mesh.visible = false;
      group.add(mesh);
      waves.push({ mesh, delay: i * 0.06 });
    }

    const duration = 0.62;
    this.registerVfxNode({
      object: group,
      age: 0,
      duration,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const tSec = u * duration;
        for (const w of waves) {
          const local = (tSec - w.delay) / (duration - 0.12);
          if (local < 0 || local >= 1) {
            w.mesh.visible = false;
            continue;
          }
          w.mesh.visible = true;
          const ease = easeOutCubic(local);
          w.mesh.position.lerpVectors(originPos, sweepEnd, ease * 0.92);
          const radius = 0.26 + ease * 2.45;
          const thin = Math.max(0.03, 1 - Math.pow(local, 1.5));
          w.mesh.scale.set(radius, radius * 0.84, thin);
        }
      },
    });
  }

  private spawnLanternFlarePillar(
    casterPos: THREE.Vector3,
    targetCentroid: THREE.Vector3,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    const center = new THREE.Vector3().lerpVectors(casterPos, targetCentroid, 0.34);
    group.position.set(center.x, casterPos.y, center.z);

    const pillar = new THREE.Mesh(this.sharedGeometries.pillar, this.palette.paperCloth);
    pillar.position.y = 1.55;
    group.add(pillar);

    const ribs: THREE.Mesh[] = [];
    for (let r = 0; r < 4; r += 1) {
      const rib = new THREE.Mesh(this.sharedGeometries.dustStroke, this.palette.inkDark);
      const a = (r / 4) * Math.PI * 2;
      rib.position.set(Math.cos(a) * 0.44, 1.55, Math.sin(a) * 0.44);
      rib.rotation.z = Math.PI * 0.5;
      rib.scale.set(3.05, 0.7, 0.45);
      group.add(rib);
      ribs.push(rib);
    }

    const rayPivot = new THREE.Group();
    group.add(rayPivot);

    const rays: Array<{ mesh: THREE.Mesh; angle: number; tilt: number }> = [];
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const mat = i % 2 === 0 ? this.palette.inkDark : this.palette.paperBone;
      const ray = new THREE.Mesh(this.sharedGeometries.dustStroke, mat);
      const tilt = 0.14 + (rng() - 0.5) * 0.08;
      ray.rotation.y = -angle;
      ray.rotation.z = tilt;
      rayPivot.add(ray);
      rays.push({ mesh: ray, angle, tilt });
    }

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: 0.6,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const open = u < 0.22 ? easeOutCubic(u / 0.22) : Math.max(0.02, 1 - (u - 0.22) / 0.78);
        pillar.scale.set(open, 0.75 + 0.35 * easeOutQuad(u), open);

        for (let r = 0; r < ribs.length; r += 1) {
          const rib = ribs[r];
          if (!rib) continue;
          const a = (r / 4) * Math.PI * 2 + u * 0.6;
          rib.position.set(Math.cos(a) * 0.44 * open, 1.55, Math.sin(a) * 0.44 * open);
          rib.scale.set(3.05, open, open * 0.5);
        }

        rayPivot.rotation.y = u * 1.15;
        const reach = 0.55 + easeOutCubic(u) * 2.45;
        const rayLen = 0.9 + easeOutQuad(u) * 1.35;

        for (const item of rays) {
          item.mesh.position.set(
            Math.cos(item.angle) * reach * 0.55,
            0.22 + u * 0.45,
            Math.sin(item.angle) * reach * 0.55
          );
          item.mesh.scale.set(rayLen, open * 1.2, open * 0.85);
        }
      },
    });
  }

  private spawnWardShieldsAndHealRing(targetPos: THREE.Vector3, seed: number): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    group.position.copy(targetPos);

    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 0.78;
    group.add(orbitGroup);

    const plates: Array<{ holder: THREE.Group; baseAngle: number }> = [];
    for (let i = 0; i < 3; i += 1) {
      const holder = new THREE.Group();
      const frame = new THREE.Mesh(this.sharedGeometries.wardFrame, this.palette.inkDark);
      const face = new THREE.Mesh(this.sharedGeometries.wardFace, this.palette.paperCloth);
      const glyph = new THREE.Mesh(this.sharedGeometries.dustStroke, this.palette.inkDark);
      glyph.rotation.z = Math.PI * 0.5;
      glyph.position.z = 0.028;
      glyph.scale.set(0.24, 0.6, 0.35);

      holder.add(frame);
      holder.add(face);
      holder.add(glyph);
      orbitGroup.add(holder);

      plates.push({ holder, baseAngle: (i / 3) * Math.PI * 2 });
    }

    const healRing = new THREE.Mesh(this.sharedGeometries.torus, this.palette.inkDark);
    healRing.rotation.x = Math.PI * 0.5;
    group.add(healRing);

    const innerHealRing = new THREE.Mesh(
      this.sharedGeometries.torus,
      this.palette.paperCloth
    );
    innerHealRing.rotation.x = Math.PI * 0.5;
    group.add(innerHealRing);

    const motes: Array<{ mesh: THREE.Mesh; angle: number; speed: number }> = [];
    for (let m = 0; m < 6; m += 1) {
      const mote = new THREE.Mesh(this.sharedGeometries.droplet, this.palette.inkDark);
      group.add(mote);
      motes.push({
        mesh: mote,
        angle: (m / 6) * Math.PI * 2 + rng() * 0.4,
        speed: 0.9 + rng() * 0.5,
      });
    }

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: 0.64,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const pop =
          u < 0.18
            ? easeOutCubic(u / 0.18)
            : u > 0.74
              ? Math.max(0.02, 1 - (u - 0.74) / 0.26)
              : 1;
        const orbitRadius = 0.64;

        for (const p of plates) {
          const a = p.baseAngle + u * Math.PI * 1.35;
          p.holder.position.set(
            Math.cos(a) * orbitRadius,
            Math.sin(u * Math.PI * 2 + p.baseAngle) * 0.06,
            Math.sin(a) * orbitRadius
          );
          p.holder.rotation.y = -a + Math.PI * 0.5;
          p.holder.scale.setScalar(pop);
        }

        const ringY = 0.08 + easeOutQuad(u) * 1.42;
        const ringR = 0.56 + Math.sin(u * Math.PI) * 0.14;
        const ringThin = Math.max(0.03, 1 - Math.pow(u, 1.5));
        healRing.position.y = ringY;
        healRing.scale.set(ringR, ringR, ringThin);
        innerHealRing.position.y = ringY + 0.03;
        innerHealRing.scale.set(ringR * 0.84, ringR * 0.84, ringThin);

        for (const m of motes) {
          const a = m.angle + u * 1.6;
          m.mesh.position.set(
            Math.cos(a) * 0.46,
            0.15 + u * 1.35 * m.speed,
            Math.sin(a) * 0.46
          );
          m.mesh.scale.setScalar(Math.max(0.004, 0.042 * (1 - u)));
        }
      },
    });
  }

  private spawnWarmFeedDroplets(
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    count: number,
    flightWindow: number,
    seed: number,
    sacredGold: boolean
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();

    const dir = new THREE.Vector3().subVectors(toPos, fromPos);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    if (perp.lengthSq() > 1e-6) perp.normalize();

    const drops: Array<{
      mesh: THREE.Mesh;
      delay: number;
      flight: number;
      ctrl: THREE.Vector3;
      radius: number;
    }> = [];

    const totalDuration = Math.max(0.32, flightWindow + 0.14);
    const perFlight = Math.max(0.2, totalDuration * 0.68);
    const maxDelay = Math.max(0.02, totalDuration - perFlight);

    for (let i = 0; i < count; i += 1) {
      const mat =
        i % 4 === 3
          ? this.palette.paperCloth
          : sacredGold
            ? this.palette.sacredGold
            : this.palette.inkDark;
      const mesh = new THREE.Mesh(this.sharedGeometries.droplet, mat);
      mesh.visible = false;
      group.add(mesh);

      const ctrl = new THREE.Vector3()
        .addVectors(fromPos, toPos)
        .multiplyScalar(0.5)
        .addScaledVector(perp, Math.sin(i * 1.3) * (0.24 + rng() * 0.2));
      ctrl.y = Math.max(fromPos.y, toPos.y) + 0.48 + rng() * 0.28;

      drops.push({
        mesh,
        delay: (i / Math.max(1, count - 1)) * maxDelay,
        flight: perFlight,
        ctrl,
        radius: 0.042 + rng() * 0.022,
      });
    }

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: totalDuration,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u) => {
        const tSec = u * totalDuration;
        for (const d of drops) {
          const local = (tSec - d.delay) / d.flight;
          if (local < 0 || local >= 1) {
            d.mesh.visible = false;
            continue;
          }
          d.mesh.visible = true;
          const inv = 1 - local;
          d.mesh.position.set(
            inv * inv * fromPos.x + 2 * inv * local * d.ctrl.x + local * local * toPos.x,
            inv * inv * fromPos.y + 2 * inv * local * d.ctrl.y + local * local * toPos.y,
            inv * inv * fromPos.z + 2 * inv * local * d.ctrl.z + local * local * toPos.z
          );
          const pulse = Math.sin(local * Math.PI);
          const s = Math.max(0.005, d.radius * (0.5 + 0.65 * pulse));
          d.mesh.scale.set(s * 0.9, s * 1.25, s * 0.9);
        }
      },
    });
  }

  private spawnInkShatterDissolveVfx(
    targetPos: THREE.Vector3,
    recoilDir: THREE.Vector3,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    const burstOrigin = targetPos.clone().add(new THREE.Vector3(0, 0.74, 0));

    const shards: Array<{
      mesh: THREE.Mesh;
      startOffset: THREE.Vector3;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      rz: number;
      baseScale: number;
    }> = [];

    for (let i = 0; i < 22; i += 1) {
      const mat = i % 3 === 0 ? this.palette.dryBrushWood : this.palette.inkDark;
      const mesh = new THREE.Mesh(this.sharedGeometries.shard, mat);
      const angle = (i / 22) * Math.PI * 2 + (rng() - 0.5) * 0.25;
      const speed = 1.6 + rng() * 2.9;
      const recoilBoost = 0.7 + rng() * 1.6;

      const startOffset = new THREE.Vector3(
        (rng() - 0.5) * 0.36,
        (rng() - 0.5) * 0.58,
        (rng() - 0.5) * 0.36
      );
      mesh.position.copy(burstOrigin).add(startOffset);
      mesh.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      group.add(mesh);

      shards.push({
        mesh,
        startOffset,
        vx: Math.cos(angle) * speed + recoilDir.x * recoilBoost,
        vy: 1.5 + rng() * 3.1,
        vz: Math.sin(angle) * speed + recoilDir.z * recoilBoost,
        rx: (rng() - 0.5) * 18,
        ry: (rng() - 0.5) * 18,
        rz: (rng() - 0.5) * 18,
        baseScale: 0.085 + rng() * 0.085,
      });
    }

    const gravity = -9.6;
    const duration = DEFEAT_DISSOLVE_DURATION;

    this.registerVfxNode({
      object: group,
      age: 0,
      duration,
      ownedGeometries: [],
      ownedMaterials: [],
      update: (u, dt) => {
        const elapsed = u * duration;
        const shrink = u < 0.45 ? 1 : Math.max(0.02, 1 - (u - 0.45) / 0.55);

        for (const s of shards) {
          const x = burstOrigin.x + s.startOffset.x + s.vx * elapsed;
          const z = burstOrigin.z + s.startOffset.z + s.vz * elapsed;
          const rawY =
            burstOrigin.y +
            s.startOffset.y +
            s.vy * elapsed +
            0.5 * gravity * elapsed * elapsed;

          s.mesh.position.set(x, Math.max(0.02, rawY), z);
          if (rawY > 0.02) {
            s.mesh.rotation.x += s.rx * dt;
            s.mesh.rotation.y += s.ry * dt;
            s.mesh.rotation.z += s.rz * dt;
          }
          s.mesh.scale.setScalar(Math.max(0.004, s.baseScale * shrink));
        }
      },
    });

    this.spawnGroundShockwaveRing(targetPos, 0.22, 1.55, 0.5, false);
  }

  private spawnAscendingRibbonDissolveVfx(
    targetPos: THREE.Vector3,
    sacredGold: boolean,
    seed: number
  ): void {
    const rng = createDeterministicRng(seed);
    const group = new THREE.Group();
    group.position.copy(targetPos);

    const primaryMat = sacredGold ? this.palette.sacredGold : this.palette.inkDark;
    const ownedGeometries: THREE.BufferGeometry[] = [];
    const ribbons: THREE.Mesh[] = [];

    for (let r = 0; r < 3; r += 1) {
      const phase = (r / 3) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      const segments = 16;

      for (let i = 0; i <= segments; i += 1) {
        const u = i / segments;
        const angle = phase + u * Math.PI * 3.4;
        const rad = (0.58 - u * 0.42) * (0.92 + rng() * 0.14);
        pts.push(
          new THREE.Vector3(
            Math.cos(angle) * rad,
            0.08 + u * 2.15,
            Math.sin(angle) * rad
          )
        );
      }

      const geom = createTaperedTubeGeometry(
        pts,
        (t) => Math.max(0.003, Math.sin(Math.pow(t, 0.78) * Math.PI) * 0.046),
        28,
        6
      );
      ownedGeometries.push(geom);

      const mat = r === 2 ? this.palette.paperCloth : primaryMat;
      const ribbon = new THREE.Mesh(geom, mat);
      group.add(ribbon);
      ribbons.push(ribbon);
    }

    const motes: Array<{
      mesh: THREE.Mesh;
      angle: number;
      radius: number;
      heightSpeed: number;
    }> = [];
    for (let m = 0; m < 10; m += 1) {
      const mat = m % 3 === 0 ? this.palette.paperCloth : primaryMat;
      const mote = new THREE.Mesh(this.sharedGeometries.droplet, mat);
      group.add(mote);
      motes.push({
        mesh: mote,
        angle: (m / 10) * Math.PI * 2 + rng() * 0.3,
        radius: 0.25 + rng() * 0.35,
        heightSpeed: 1.4 + rng() * 0.9,
      });
    }

    this.registerVfxNode({
      object: group,
      age: 0,
      duration: PACIFY_DISSOLVE_DURATION,
      ownedGeometries,
      ownedMaterials: [],
      update: (u) => {
        group.rotation.y = u * Math.PI * 1.45;
        group.position.y = targetPos.y + easeOutQuad(u) * 0.38;

        const ribbonScale =
          u < 0.2
            ? easeOutCubic(u / 0.2)
            : Math.max(0.02, 1 - Math.pow((u - 0.2) / 0.8, 1.35));
        for (const rib of ribbons) {
          rib.scale.set(ribbonScale, 0.7 + u * 0.55, ribbonScale);
        }

        for (const m of motes) {
          const a = m.angle + u * 2.4;
          const r = m.radius * (1 - u * 0.65);
          m.mesh.position.set(
            Math.cos(a) * r,
            0.12 + u * m.heightSpeed,
            Math.sin(a) * r
          );
          m.mesh.scale.setScalar(Math.max(0.004, 0.044 * (1 - u)));
        }
      },
    });

    this.spawnGroundShockwaveRing(targetPos, 0.2, 1.25, 0.56, true);
  }
}
