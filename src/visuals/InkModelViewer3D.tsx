import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { inkAudio } from '../audio/inkAudio';
import { TRAVELER_LIST } from '../data';
import {
  ALL_ENEMY_SPECS,
  ALL_TRAVELER_SPECS,
  ALL_WORLD_LANDMARK_SPECS,
  buildInkModel,
} from '../models3d/registry';
import { CombatArenaDirector, type ArenaCalloutState } from '../models3d/combatVfx3d';
import { animateInkModel, applyFadingStageToModel } from '../models3d/rigAnimator';
import {
  SUMI_HEX,
  createSumiPalette,
  disposeInkModel,
  disposeSumiPalette,
  type SumiPalette,
} from '../models3d/sumiMaterials';
import type {
  BuiltInkModel,
  InkModelCategory,
  ModelAnimState,
  ModelMeshStats,
  ModelRenderMode,
} from '../models3d/types';
import {
  FADING_STAGE_META,
  type ActiveColorEvent,
  type CombatActionBeat,
  type CombatChoreographyKind,
  type FadingStage,
  type GameState,
  type TravelerId,
} from '../types/game';
import { InkSymbol } from './InkSymbols';

export interface InkModelViewer3DProps {
  category: InkModelCategory;
  modelId: string;
  stage?: FadingStage;
  anim?: ModelAnimState;
  renderMode?: ModelRenderMode;
  colorEvent?: ActiveColorEvent;
  cloakPatchCount?: number;
  sourceTravelerId?: TravelerId;
  duelMode?: boolean;
  duelOpponentId?: string;
  autoRotate?: boolean;
  interactive?: boolean;
  reducedMotion?: boolean;
  height?: number | string;
  initialYaw?: number;
  initialPitch?: number;
  zoomMultiplier?: number;
  onStatsReady?: (stats: ModelMeshStats) => void;
  className?: string;
}

function buildDuelExchangeBeat(
  stepIdx: number,
  category: InkModelCategory,
  modelId: string,
  seq: number
): CombatActionBeat {
  const isTravelerLead = category !== 'enemy';
  const allyId = isTravelerLead ? modelId : 'ying';
  const enemyId = isTravelerLead ? 'spar_foe' : modelId;

  const signatureMove: { choreography: CombatChoreographyKind; label: string; dmg: number } =
    allyId === 'ling'
      ? { choreography: 'bell_wave', label: '清鈴破白', dmg: 11 }
      : allyId === 'deng'
        ? { choreography: 'lantern_flare', label: '燃燈照影', dmg: 10 }
        : allyId === 'yuan'
          ? { choreography: 'ranged_orb', label: '墨源爆湧', dmg: 18 }
          : allyId === 'zhou' || allyId === 'haiweng'
            ? { choreography: 'curse_siphon', label: '弦月奪墨', dmg: 13 }
            : { choreography: 'melee_slash', label: '踏步疾斬', dmg: 14 };

  const phase = stepIdx % 4;
  if (phase === 0) {
    return {
      id: `duel_${seq}`,
      seq,
      actorSide: 'ally',
      actorId: allyId,
      targetSide: 'enemy',
      targetIds: [enemyId],
      choreography: 'melee_slash',
      label: '突進揮斬',
      totalDamage: 12,
      timestamp: Date.now(),
    };
  }
  if (phase === 1) {
    return {
      id: `duel_${seq}`,
      seq,
      actorSide: 'enemy',
      actorId: enemyId,
      targetSide: 'ally',
      targetIds: [allyId],
      choreography: 'melee_slash',
      label: '空白撲噬',
      evadedTargetIds: [allyId],
      timestamp: Date.now(),
    };
  }
  if (phase === 2) {
    return {
      id: `duel_${seq}`,
      seq,
      actorSide: 'ally',
      actorId: allyId,
      targetSide: 'enemy',
      targetIds: [enemyId],
      choreography: signatureMove.choreography,
      label: signatureMove.label,
      totalDamage: signatureMove.dmg,
      timestamp: Date.now(),
    };
  }
  return {
    id: `duel_${seq}`,
    seq,
    actorSide: 'enemy',
    actorId: enemyId,
    targetSide: 'ally',
    targetIds: [allyId],
    choreography: enemyId === 'unnamed_titan' ? 'curse_siphon' : 'ranged_orb',
    label: '墨霧反撲',
    totalDamage: 7,
    timestamp: Date.now(),
  };
}

export const InkModelViewer3D: React.FC<InkModelViewer3DProps> = ({
  category,
  modelId,
  stage = 'vivid',
  anim = 'idle',
  renderMode = 'sumi_npr',
  colorEvent = 'none',
  cloakPatchCount,
  sourceTravelerId = 'ling',
  duelMode = false,
  duelOpponentId,
  autoRotate = true,
  interactive = true,
  reducedMotion = false,
  height = 360,
  initialYaw = 0.42,
  initialPitch = 0.2,
  zoomMultiplier = 1,
  onStatsReady,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [duelCallout, setDuelCallout] = useState<ArenaCalloutState>(null);

  const canDuel = duelMode && category !== 'landmark';

  const orbitRef = useRef({
    yaw: canDuel ? 0.06 : initialYaw,
    pitch: canDuel ? 0.24 : initialPitch,
    zoom: zoomMultiplier,
    dragging: false,
    lastX: 0,
    lastY: 0,
    baseRadius: 3.2,
    targetY: 0.8,
  });

  const livePropsRef = useRef({
    stage,
    anim,
    renderMode,
    colorEvent,
    autoRotate,
    reducedMotion,
  });
  livePropsRef.current = {
    stage,
    anim,
    renderMode,
    colorEvent,
    autoRotate,
    reducedMotion,
  };

  const onStatsReadyRef = useRef(onStatsReady);
  onStatsReadyRef.current = onStatsReady;

  const hostRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    contentGroup: THREE.Group;
  } | null>(null);

  const runtimeRef = useRef<{
    primary: BuiltInkModel;
    opponent: BuiltInkModel | null;
    director: CombatArenaDirector | null;
    palette: SumiPalette;
    vfxGroup: THREE.Group;
    canDuel: boolean;
    category: InkModelCategory;
    modelId: string;
    allyKey: string;
    enemyKey: string;
    duelStepIdx: number;
    duelSeq: number;
    idleCooldown: number;
    lastCalloutKey: string;
    cleanup: () => void;
  } | null>(null);

  useEffect(() => {
    orbitRef.current.yaw = canDuel ? 0.06 : initialYaw;
    orbitRef.current.pitch = canDuel ? 0.24 : initialPitch;
    orbitRef.current.zoom = zoomMultiplier;
  }, [category, modelId, canDuel, initialYaw, initialPitch, zoomMultiplier]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(SUMI_HEX.xuanPaper, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

    const ambient = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.35);
    keyLight.position.set(3.4, 5.2, 4.1);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf3efe4, 0.55);
    rimLight.position.set(-3.2, 2.4, -3.0);
    scene.add(rimLight);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    hostRef.current = { renderer, scene, camera, contentGroup };

    const syncSize = () => {
      if (!container) return;
      const w = Math.max(120, container.clientWidth);
      const h = Math.max(100, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    syncSize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    resizeObserver?.observe(container);

    let rafId = 0;
    const startMs = performance.now();
    let prevMs = startMs;
    const orbitCamPos = new THREE.Vector3();
    const orbitLookAt = new THREE.Vector3();

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - prevMs) / 1000);
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;
      const live = livePropsRef.current;
      const orb = orbitRef.current;
      const rt = runtimeRef.current;

      if (rt) {
        if (live.autoRotate && !live.reducedMotion && !orb.dragging && !rt.canDuel) {
          orb.yaw += dt * 0.38;
        }

        const dist = orb.baseRadius * orb.zoom;
        const cosP = Math.cos(orb.pitch);
        orbitCamPos.set(
          Math.sin(orb.yaw) * cosP * dist,
          orb.targetY + Math.sin(orb.pitch) * dist,
          Math.cos(orb.yaw) * cosP * dist
        );
        orbitLookAt.set(0, orb.targetY, 0);

        if (rt.canDuel && rt.director && rt.opponent) {
          const frame = rt.director.step(dt, orbitCamPos, orbitLookAt, live.reducedMotion);
          if (!frame.isPlayingBeat) {
            rt.idleCooldown -= dt;
            if (rt.idleCooldown <= 0) {
              rt.director.enqueueBeat(
                buildDuelExchangeBeat(rt.duelStepIdx, rt.category, rt.modelId, rt.duelSeq)
              );
              rt.duelStepIdx += 1;
              rt.duelSeq += 1;
              rt.idleCooldown = 0.28;
            }
          }

          const allyModel = rt.category === 'traveler' ? rt.primary : rt.opponent;
          const enemyModel = rt.category === 'traveler' ? rt.opponent : rt.primary;
          const allyStage = rt.category === 'traveler' ? live.stage : 'vivid';
          const enemyStage = rt.category === 'enemy' ? live.stage : 'vivid';

          const allyPose = frame.actors.get(rt.allyKey);
          if (allyPose) {
            allyModel.root.position.copy(allyPose.position);
            allyModel.root.rotation.y = allyPose.yaw;
            allyModel.root.scale.setScalar(allyPose.scale);
            animateInkModel(
              allyModel,
              allyPose.anim,
              allyStage,
              elapsed,
              0,
              live.reducedMotion,
              allyPose.animProgress
            );
          }

          const enemyPose = frame.actors.get(rt.enemyKey);
          if (enemyPose) {
            enemyModel.root.position.copy(enemyPose.position);
            enemyModel.root.rotation.y = enemyPose.yaw;
            enemyModel.root.scale.setScalar(enemyPose.scale);
            animateInkModel(
              enemyModel,
              enemyPose.anim,
              enemyStage,
              elapsed,
              0.5,
              live.reducedMotion,
              enemyPose.animProgress
            );
          }

          const cKey = frame.callout
            ? `${frame.callout.actorSide}:${frame.callout.label}:${frame.callout.impactText ?? ''}`
            : '';
          if (cKey !== rt.lastCalloutKey) {
            rt.lastCalloutKey = cKey;
            setDuelCallout(frame.callout);
          }

          if (orb.dragging) {
            camera.position.copy(orbitCamPos);
            camera.lookAt(orbitLookAt);
          } else {
            camera.position.copy(frame.camera.position);
            camera.lookAt(frame.camera.lookAt);
          }
        } else {
          animateInkModel(rt.primary, live.anim, live.stage, elapsed, 0, live.reducedMotion);
          camera.position.copy(orbitCamPos);
          camera.lookAt(orbitLookAt);
        }

        renderer.render(scene, camera);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      runtimeRef.current?.cleanup();
      hostRef.current = null;
      renderer.dispose();
      renderer.forceContextLoss();
      container.innerHTML = '';
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const palette = createSumiPalette(livePropsRef.current.colorEvent);
    const primary = buildInkModel(category, modelId, palette, {
      cloakPatchCount,
      sourceTravelerId,
      colorEvent: livePropsRef.current.colorEvent,
    });
    host.contentGroup.add(primary.root);

    let opponent: BuiltInkModel | null = null;
    let director: CombatArenaDirector | null = null;
    const vfxGroup = new THREE.Group();
    host.contentGroup.add(vfxGroup);

    const allyKey = category !== 'enemy' ? `ally:${modelId}` : 'ally:ying';
    const enemyKey = category !== 'enemy' ? 'enemy:spar_foe' : `enemy:${modelId}`;

    if (canDuel) {
      if (category === 'traveler') {
        const foeArt = duelOpponentId ?? 'cult_acolyte';
        opponent = buildInkModel('enemy', foeArt, palette, {
          colorEvent: livePropsRef.current.colorEvent,
        });
      } else {
        const heroId = duelOpponentId ?? 'ying';
        opponent = buildInkModel('traveler', heroId, palette, {
          colorEvent: livePropsRef.current.colorEvent,
        });
      }
      host.contentGroup.add(opponent.root);

      director = new CombatArenaDirector(vfxGroup, palette);
      const allyHome = new THREE.Vector3(-1.42, 0, 0.08);
      const enemyHome = new THREE.Vector3(1.42, 0, -0.06);
      const allyYaw = Math.PI * 0.42;
      const enemyYaw = -Math.PI * 0.42;

      if (category === 'traveler') {
        primary.root.position.copy(allyHome);
        primary.root.rotation.y = allyYaw;
        opponent.root.position.copy(enemyHome);
        opponent.root.rotation.y = enemyYaw;
      } else {
        opponent.root.position.copy(allyHome);
        opponent.root.rotation.y = allyYaw;
        primary.root.position.copy(enemyHome);
        primary.root.rotation.y = enemyYaw;
      }

      director.setFighters([
        {
          key: allyKey,
          side: 'ally',
          id: category !== 'enemy' ? modelId : 'ying',
          homePos: allyHome,
          homeYaw: allyYaw,
        },
        {
          key: enemyKey,
          side: 'enemy',
          id: category !== 'enemy' ? 'spar_foe' : modelId,
          homePos: enemyHome,
          homeYaw: enemyYaw,
          isBoss: modelId === 'unnamed_titan' || modelId === 'skull_elder_haiweng',
        },
      ]);

      orbitRef.current.targetY = 0.88;
      orbitRef.current.baseRadius = modelId === 'unnamed_titan' ? 6.4 : 5.25;
    } else {
      primary.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(primary.root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      primary.root.position.x -= center.x;
      primary.root.position.z -= center.z;
      const maxDim = Math.max(size.x, size.y, size.z, 0.8);
      orbitRef.current.targetY = size.y * 0.48 + Math.max(0, box.min.y);
      orbitRef.current.baseRadius = maxDim * (category === 'landmark' ? 1.55 : 1.78);
      setDuelCallout(null);
    }

    applyFadingStageToModel(
      primary,
      palette,
      livePropsRef.current.stage,
      livePropsRef.current.renderMode,
      livePropsRef.current.colorEvent
    );
    if (opponent) {
      applyFadingStageToModel(
        opponent,
        palette,
        'vivid',
        livePropsRef.current.renderMode,
        livePropsRef.current.colorEvent
      );
    }

    let duelStepIdx = 0;
    let duelSeq = 1;
    if (canDuel && director) {
      director.enqueueBeat(buildDuelExchangeBeat(0, category, modelId, 1));
      duelStepIdx = 1;
      duelSeq = 2;
    }

    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      if (runtimeRef.current?.cleanup === cleanup) {
        runtimeRef.current = null;
      }
      host.contentGroup.remove(primary.root);
      if (opponent) host.contentGroup.remove(opponent.root);
      host.contentGroup.remove(vfxGroup);
      director?.dispose();
      disposeInkModel(primary.root, palette);
      if (opponent) disposeInkModel(opponent.root, palette);
      disposeSumiPalette(palette);
    };

    runtimeRef.current = {
      primary,
      opponent,
      director,
      palette,
      vfxGroup,
      canDuel,
      category,
      modelId,
      allyKey,
      enemyKey,
      duelStepIdx,
      duelSeq,
      idleCooldown: 0.22,
      lastCalloutKey: '',
      cleanup,
    };

    onStatsReadyRef.current?.(primary.stats);

    return cleanup;
  }, [category, modelId, cloakPatchCount, sourceTravelerId, canDuel, duelOpponentId]);

  useEffect(() => {
    const current = runtimeRef.current;
    if (!current) return;
    applyFadingStageToModel(current.primary, current.palette, stage, renderMode, colorEvent);
    if (current.opponent) {
      applyFadingStageToModel(current.opponent, current.palette, 'vivid', renderMode, colorEvent);
    }
  }, [stage, renderMode, colorEvent]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive) return;
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [interactive]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!interactive || !orbitRef.current.dragging) return;
      const dx = e.clientX - orbitRef.current.lastX;
      const dy = e.clientY - orbitRef.current.lastY;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      orbitRef.current.yaw -= dx * 0.011;
      orbitRef.current.pitch = Math.max(
        -0.18,
        Math.min(1.05, orbitRef.current.pitch + dy * 0.009)
      );
    },
    [interactive]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    orbitRef.current.dragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (!interactive) return;
      e.stopPropagation();
      const next = orbitRef.current.zoom + (e.deltaY > 0 ? 0.09 : -0.09);
      orbitRef.current.zoom = Math.max(0.58, Math.min(1.75, next));
    },
    [interactive]
  );

  if (webglFailed) {
    return (
      <div
        className={`ink-model-fallback ${className}`}
        style={{ height }}
        role="img"
        aria-label={`${modelId} 3D 墨模檢視`}
      >
        <span>此環境未啟用 WebGL，請使用「匯出 .glb」於外部 3D 工具檢視。</span>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <div
        ref={containerRef}
        className={`ink-model-viewport ${interactive ? 'ink-model-viewport--interactive' : ''} ${className}`}
        style={{ height }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        role="img"
        aria-label={`${modelId} 3D 水墨立體模型`}
      />
      {canDuel && duelCallout && (
        <div
          className={`combat-3d-callout ${
            duelCallout.actorSide === 'enemy' ? 'combat-3d-callout--enemy' : ''
          }`}
        >
          <strong>{duelCallout.label}</strong>
          {duelCallout.impactText && <span>{duelCallout.impactText}</span>}
        </div>
      )}
    </div>
  );
};

const FADING_ORDER: FadingStage[] = ['vivid', 'pale', 'missing', 'outline', 'white'];

const ANIM_OPTIONS: Array<{ id: ModelAnimState; label: string }> = [
  { id: 'attack_melee', label: '突進揮斬' },
  { id: 'combo_flurry', label: '三連擊演武' },
  { id: 'attack_skill', label: '蓄力術法' },
  { id: 'dodge', label: '閃避側跳' },
  { id: 'hurt', label: '受擊硬直' },
  { id: 'walk', label: '踏途疾行' },
  { id: 'idle', label: '呼吸待機' },
  { id: 'cast', label: '施法吟誦' },
  { id: 'pacify', label: '禮敬度化' },
];

const RENDER_MODE_OPTIONS: Array<{ id: ModelRenderMode; label: string }> = [
  { id: 'sumi_npr', label: '宣紙水墨' },
  { id: 'wireframe', label: '拓撲線框' },
  { id: 'clay', label: '素體白模' },
];

export interface InkModelStudioPanelProps {
  state: GameState;
  initialCategory?: InkModelCategory;
  initialModelId?: string;
}

export const InkModelStudioPanel: React.FC<InkModelStudioPanelProps> = ({
  state,
  initialCategory = 'traveler',
  initialModelId = 'ling',
}) => {
  const [category, setCategory] = useState<InkModelCategory>(initialCategory);
  const [selectedId, setSelectedId] = useState<string>(initialModelId);
  const [stage, setStage] = useState<FadingStage>('vivid');
  const [anim, setAnim] = useState<ModelAnimState>('attack_melee');
  const [duelMode, setDuelMode] = useState<boolean>(initialCategory !== 'landmark');
  const [renderMode, setRenderMode] = useState<ModelRenderMode>('sumi_npr');
  const [colorEvent, setColorEvent] = useState<ActiveColorEvent>('none');
  const [autoRotate, setAutoRotate] = useState<boolean>(!state.settings.reducedMotion);
  const [patchOverride, setPatchOverride] = useState<number | null>(null);
  const [echoSourceId, setEchoSourceId] = useState<TravelerId>('ling');
  const [stats, setStats] = useState<ModelMeshStats | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setCategory(initialCategory);
    setSelectedId(initialModelId);
    setDuelMode(initialCategory !== 'landmark');
    setPatchOverride(null);
  }, [initialCategory, initialModelId]);

  const currentSpecs = useMemo(() => {
    if (category === 'traveler') return ALL_TRAVELER_SPECS;
    if (category === 'enemy') return ALL_ENEMY_SPECS;
    return ALL_WORLD_LANDMARK_SPECS;
  }, [category]);

  const activeSpec = useMemo(
    () => currentSpecs.find((s) => s.id === selectedId) ?? currentSpecs[0],
    [currentSpecs, selectedId]
  );

  const effectivePatchCount = useMemo(() => {
    if (category !== 'traveler') return undefined;
    if (patchOverride !== null) return patchOverride;
    const tState = state.travelers[activeSpec.id as TravelerId];
    if (tState && tState.cloakPatches.length > 0) return tState.cloakPatches.length;
    const tSpec = ALL_TRAVELER_SPECS.find((s) => s.id === activeSpec.id);
    return tSpec?.defaultPatchCount ?? 2;
  }, [category, patchOverride, state.travelers, activeSpec.id]);

  const supportsSacredGold =
    (category === 'landmark' && activeSpec.id === 'well') ||
    (category === 'enemy' && activeSpec.id === 'well_keeper_shou');

  const supportsSacredGreen =
    (category === 'landmark' && activeSpec.id === 'ruined_village') ||
    (category === 'traveler' && activeSpec.id === 'jiao');

  const handleSelectCategory = (next: InkModelCategory) => {
    inkAudio.play('page_turn');
    setCategory(next);
    setPatchOverride(null);
    setColorEvent('none');
    setDuelMode(next !== 'landmark');
    if (next === 'traveler') setSelectedId('ling');
    else if (next === 'enemy') setSelectedId('unnamed_titan');
    else setSelectedId('well');
  };

  const handleExportGlb = async () => {
    if (exporting) return;
    inkAudio.unlock();
    inkAudio.play('brush');
    setExporting(true);
    let palette: SumiPalette | null = null;
    let built: BuiltInkModel | null = null;
    try {
      const { downloadGlbInBrowser, exportInkModelToGlbBytes } = await import(
        '../models3d/glbExporter'
      );
      palette = createSumiPalette(colorEvent);
      built = buildInkModel(category, activeSpec.id, palette, {
        cloakPatchCount: effectivePatchCount,
        sourceTravelerId: echoSourceId,
        colorEvent,
      });
      const bytes = await exportInkModelToGlbBytes(built);
      downloadGlbInBrowser(bytes, `inkbound-${category}-${activeSpec.id}.glb`);
    } finally {
      if (built) disposeInkModel(built.root, palette ?? undefined);
      if (palette) disposeSumiPalette(palette);
      setExporting(false);
    }
  };

  return (
    <div className="model-studio-shell">
      <div className="model-studio-top-strip">
        <div className="model-studio-cat-tabs" role="tablist" aria-label="3D 建模分類">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'traveler'}
            className={`ink-btn ink-btn--sm ${category === 'traveler' ? 'ink-btn--primary' : ''}`}
            onClick={() => handleSelectCategory('traveler')}
          >
            <InkSymbol id="bell" size={14} />
            <span>旅人角色建模 ({ALL_TRAVELER_SPECS.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={category === 'enemy'}
            className={`ink-btn ink-btn--sm ${category === 'enemy' ? 'ink-btn--primary' : ''}`}
            onClick={() => handleSelectCategory('enemy')}
          >
            <InkSymbol id="skull" size={14} />
            <span>空白獸與首領建模 ({ALL_ENEMY_SPECS.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={category === 'landmark'}
            className={`ink-btn ink-btn--sm ${category === 'landmark' ? 'ink-btn--primary' : ''}`}
            onClick={() => handleSelectCategory('landmark')}
          >
            <InkSymbol id="well" size={14} />
            <span>墨途地標場景建模 ({ALL_WORLD_LANDMARK_SPECS.length})</span>
          </button>
        </div>

        <button
          type="button"
          className="ink-btn ink-btn--primary ink-btn--sm"
          onClick={handleExportGlb}
          disabled={exporting}
        >
          <InkSymbol id="scroll" size={14} />
          <span>{exporting ? '封裝 9 段動畫 GLB…' : `匯出 ${activeSpec.name} (.glb 含 9 段動畫)`}</span>
        </button>
      </div>

      <div className="model-studio-grid">
        <aside className="model-studio-roster" role="listbox" aria-label="3D 模型清單">
          {currentSpecs.map((spec) => {
            const selected = spec.id === activeSpec.id;
            return (
              <button
                key={spec.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`model-studio-item ${selected ? 'model-studio-item--active' : ''}`}
                onClick={() => {
                  inkAudio.play('brush');
                  setSelectedId(spec.id);
                  setPatchOverride(null);
                }}
              >
                <span className="model-studio-item-name">{spec.name}</span>
                <span className="model-studio-item-sub">{spec.subtitle}</span>
              </button>
            );
          })}
        </aside>

        <div className="model-studio-stage-card ink-frame">
          <div className="model-studio-stage-head">
            <div>
              <strong style={{ fontSize: '1.05rem', letterSpacing: '0.1em' }}>
                {activeSpec.name}
              </strong>
              <span style={{ marginLeft: 8, fontSize: '0.78rem', color: 'var(--ink-pale)' }}>
                {activeSpec.subtitle}
              </span>
            </div>
            {stats && (
              <div className="model-studio-telemetry">
                <span className="seal-stamp seal-stamp--pale">
                  {stats.triangles.toLocaleString()} 三角面
                </span>
                <span className="seal-stamp seal-stamp--pale">9 段動畫軌</span>
                <span className="seal-stamp seal-stamp--pale">{stats.parts} 部件</span>
              </div>
            )}
          </div>

          <InkModelViewer3D
            category={category}
            modelId={activeSpec.id}
            stage={stage}
            anim={anim}
            duelMode={duelMode && category !== 'landmark'}
            renderMode={renderMode}
            colorEvent={colorEvent}
            cloakPatchCount={effectivePatchCount}
            sourceTravelerId={echoSourceId}
            autoRotate={autoRotate}
            reducedMotion={Boolean(state.settings.reducedMotion)}
            height={352}
            onStatsReady={setStats}
          />

          <div className="model-studio-hint">
            <span>
              {duelMode && category !== 'landmark'
                ? '雙模實戰對招演武中 · 可隨時拖曳 360° 環繞觀戰 · 匯出 .glb 內含全部 9 段動作軌道'
                : '單模檢視模式 · 拖曳旋轉 360° · 滾輪縮放 · 匯出 .glb 內含全部 9 段動作軌道'}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              {category !== 'landmark' && (
                <button
                  type="button"
                  className={`ink-btn ink-btn--sm ${duelMode ? 'ink-btn--primary' : ''}`}
                  onClick={() => {
                    inkAudio.play('brush');
                    setDuelMode((v) => !v);
                  }}
                >
                  <span>{duelMode ? '對招演武：啟' : '對招演武：閉'}</span>
                </button>
              )}
              {(!duelMode || category === 'landmark') && (
                <button
                  type="button"
                  className="ink-btn ink-btn--ghost ink-btn--sm"
                  onClick={() => setAutoRotate((v) => !v)}
                >
                  <span>{autoRotate ? '轉盤：旋' : '轉盤：止'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="model-studio-controls ink-frame--soft">
          {category !== 'landmark' && (
            <div className="model-control-group">
              <span className="model-control-label">演武模式切換</span>
              <div className="model-pill-row">
                <button
                  type="button"
                  className={`ink-btn ink-btn--sm ${duelMode ? 'ink-btn--primary' : ''}`}
                  onClick={() => {
                    inkAudio.play('brush');
                    setDuelMode(true);
                  }}
                >
                  <span>雙模實戰對打</span>
                </button>
                <button
                  type="button"
                  className={`ink-btn ink-btn--sm ${!duelMode ? 'ink-btn--primary' : ''}`}
                  onClick={() => {
                    inkAudio.play('brush');
                    setDuelMode(false);
                  }}
                >
                  <span>單模招式拆解</span>
                </button>
              </div>
            </div>
          )}

          <div className="model-control-group">
            <span className="model-control-label">
              {duelMode && category !== 'landmark'
                ? '單模武術動作（點擊切換至單模拆解）'
                : '武術與骨架動作（共 9 段，皆寫入 .glb）'}
            </span>
            <div className="model-pill-row">
              {ANIM_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`ink-btn ink-btn--sm ${!duelMode && anim === opt.id ? 'ink-btn--primary' : ''}`}
                  onClick={() => {
                    inkAudio.play('brush');
                    setDuelMode(false);
                    setAnim(opt.id);
                  }}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="model-control-group">
            <span className="model-control-label">渲染檢視模式</span>
            <div className="model-pill-row">
              {RENDER_MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`ink-btn ink-btn--sm ${renderMode === opt.id ? 'ink-btn--primary' : ''}`}
                  onClick={() => {
                    inkAudio.play('brush');
                    setRenderMode(opt.id);
                  }}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="model-control-group">
            <span className="model-control-label">褪色五階檢驗</span>
            <div className="model-pill-row">
              {FADING_ORDER.map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`ink-btn ink-btn--sm ${stage === st ? 'ink-btn--primary' : ''}`}
                  onClick={() => {
                    inkAudio.play('brush');
                    setStage(st);
                  }}
                  title={FADING_STAGE_META[st].summary}
                >
                  <span>
                    {FADING_STAGE_META[st].char}・{FADING_STAGE_META[st].name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {category === 'traveler' && activeSpec.id !== 'haiweng' && (
            <div className="model-control-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <span className="model-control-label">斗篷縫補丁數</span>
                <span>{effectivePatchCount ?? 0} 塊</span>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={1}
                value={effectivePatchCount ?? 0}
                onChange={(e) => setPatchOverride(Number(e.target.value))}
                aria-label="斗篷縫補丁數"
              />
            </div>
          )}

          {category === 'enemy' && activeSpec.id === 'faded_echo' && (
            <div className="model-control-group">
              <span className="model-control-label">前輪歸白殘響旅人</span>
              <div className="model-pill-row">
                {TRAVELER_LIST.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`ink-btn ink-btn--sm ${echoSourceId === t.id ? 'ink-btn--primary' : ''}`}
                    onClick={() => setEchoSourceId(t.id)}
                  >
                    <span>{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {(supportsSacredGold || supportsSacredGreen) && (
            <div className="model-control-group">
              <span className="model-control-label">唯二色彩事件檢驗</span>
              <div className="model-pill-row">
                <button
                  type="button"
                  className={`ink-btn ink-btn--sm ${colorEvent === 'none' ? 'ink-btn--primary' : ''}`}
                  onClick={() => setColorEvent('none')}
                >
                  <span>純黑白常態</span>
                </button>
                {supportsSacredGold && (
                  <button
                    type="button"
                    className={`ink-btn ink-btn--sm ${colorEvent === 'gold_return' ? 'ink-btn--primary' : ''}`}
                    onClick={() => {
                      inkAudio.play('gold_return');
                      setColorEvent('gold_return');
                    }}
                  >
                    <span>金色一瞬</span>
                  </button>
                )}
                {supportsSacredGreen && (
                  <button
                    type="button"
                    className={`ink-btn ink-btn--sm ${colorEvent === 'green_sprout' ? 'ink-btn--primary' : ''}`}
                    onClick={() => {
                      inkAudio.play('green_sprout');
                      setColorEvent('green_sprout');
                    }}
                  >
                    <span>白紙生綠</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
