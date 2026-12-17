import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { getFadingStage } from '../engine';
import {
  SUMI_HEX,
  animateInkModel,
  applyFadingStageToModel,
  buildEnemyModel,
  buildTravelerModel,
  buildWorldLandmarkModel,
  createSumiPalette,
  type BuiltInkModel,
  type ModelAnimState,
} from '../models3d';
import type {
  CombatState,
  FadingStage,
  GameState,
  MapNodeType,
  TravelerId,
} from '../types/game';

export interface CombatStage3DProps {
  state: GameState;
  combat: CombatState;
  activeTravelerId: TravelerId | null;
  selectedEnemyId: string | null;
  onSelectEnemy?: (enemyInstanceId: string) => void;
}

function disposeTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      mesh.geometry.dispose();
    }
  });
}

function createInkRingMesh(innerR: number, outerR: number, dashed = false): THREE.Mesh {
  const geom = new THREE.RingGeometry(innerR, outerR, dashed ? 18 : 36);
  geom.rotateX(-Math.PI * 0.5);
  const mat = new THREE.MeshBasicMaterial({
    color: SUMI_HEX.inkDeep,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geom, mat);
}

export const CombatStage3D: React.FC<CombatStage3DProps> = ({
  state,
  combat,
  activeTravelerId,
  selectedEnemyId,
  onSelectEnemy,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const currentNodeType: MapNodeType = useMemo(() => {
    const node = state.mapNodes.find((n) => n.id === state.currentNodeId);
    if (node) return node.type;
    if (combat.isBoss && state.act === 3) return 'well';
    if (state.act === 2) return 'cult_territory';
    return 'wasteland';
  }, [state.mapNodes, state.currentNodeId, state.act, combat.isBoss]);

  const enemyRosterKey = useMemo(
    () =>
      combat.enemies
        .map((e) => `${e.instanceId}:${e.artId}:${e.sourceTravelerId ?? ''}`)
        .join('|'),
    [combat.enemies]
  );

  const partyRosterKey = useMemo(() => {
    return state.activePartyIds
      .map((id) => `${id}:${state.travelers[id]?.cloakPatches.length ?? 0}`)
      .join('|');
  }, [state.activePartyIds, state.travelers]);

  const liveRef = useRef({
    state,
    combat,
    activeTravelerId,
    selectedEnemyId,
    onSelectEnemy,
  });
  liveRef.current = {
    state,
    combat,
    activeTravelerId,
    selectedEnemyId,
    onSelectEnemy,
  };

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
      setWebglUnavailable(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(SUMI_HEX.xuanPaper, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(27, 3, 0.1, 60);
    camera.position.set(0, 1.88, 6.35);
    camera.lookAt(0, 0.86, -0.25);

    const ambient = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.35);
    keyLight.position.set(3.5, 5.8, 4.5);
    scene.add(keyLight);

    const backLight = new THREE.DirectionalLight(0xf3efe4, 0.5);
    backLight.position.set(-4.0, 2.8, -3.5);
    scene.add(backLight);

    const palette = createSumiPalette(liveRef.current.state.activeColorEvent);

    const backdrop = buildWorldLandmarkModel(currentNodeType, palette, {
      colorEvent: liveRef.current.state.activeColorEvent,
    });
    backdrop.root.position.set(0, -0.04, -2.55);
    backdrop.root.scale.setScalar(1.22);
    scene.add(backdrop.root);

    const allySlots: Array<[number, number]> = [
      [-1.95, 0.52],
      [-3.18, -0.16],
      [-4.28, 0.42],
    ];

    const allyActors: Array<{
      id: TravelerId;
      model: BuiltInkModel;
      ring: THREE.Mesh;
    }> = [];

    liveRef.current.state.activePartyIds.forEach((id, idx) => {
      const patches = liveRef.current.state.travelers[id]?.cloakPatches.length;
      const model = buildTravelerModel(id, palette, { cloakPatchCount: patches });
      const [sx, sz] = allySlots[idx] ?? [-2.2 - idx * 0.6, 0.2 * idx];
      model.root.position.set(sx, 0, sz);
      model.root.rotation.y = Math.PI * 0.38;
      scene.add(model.root);

      const ring = createInkRingMesh(0.46, 0.54);
      ring.position.set(sx, 0.02, sz);
      scene.add(ring);
      allyActors.push({ id, model, ring });
    });

    const enemySlots: Array<[number, number]> = [
      [1.98, 0.48],
      [3.24, -0.18],
      [4.32, 0.42],
    ];

    const enemyActors: Array<{
      instanceId: string;
      model: BuiltInkModel;
      ring: THREE.Mesh;
    }> = [];

    liveRef.current.combat.enemies.forEach((enemy, idx) => {
      const model = buildEnemyModel(enemy.artId, palette, {
        sourceTravelerId: enemy.sourceTravelerId,
      });
      const isSingleBoss = enemy.isBoss && liveRef.current.combat.enemies.length === 1;
      const [sx, sz] = isSingleBoss
        ? [1.95, 0.12]
        : enemySlots[idx] ?? [2.1 + idx * 0.65, 0.2 * idx];
      model.root.position.set(sx, 0, sz);
      model.root.rotation.y = -Math.PI * 0.38;
      model.root.userData.enemyInstanceId = enemy.instanceId;
      scene.add(model.root);

      const ringR = enemy.isBoss ? 0.76 : 0.52;
      const ring = createInkRingMesh(ringR, ringR + 0.08, true);
      ring.position.set(sx, 0.02, sz);
      scene.add(ring);
      enemyActors.push({ instanceId: enemy.instanceId, model, ring });
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onCanvasClick = (ev: MouseEvent) => {
      if (!liveRef.current.onSelectEnemy) return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      for (const actor of enemyActors) {
        const enemyState = liveRef.current.combat.enemies.find(
          (e) => e.instanceId === actor.instanceId
        );
        if (!enemyState || enemyState.defeated || enemyState.pacified) continue;
        const hits = raycaster.intersectObject(actor.model.root, true);
        if (hits.length > 0) {
          liveRef.current.onSelectEnemy(actor.instanceId);
          break;
        }
      }
    };
    renderer.domElement.addEventListener('click', onCanvasClick);

    const syncSize = () => {
      if (!container) return;
      const w = Math.max(200, container.clientWidth);
      const h = Math.max(120, container.clientHeight);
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

    const tick = (nowMs: number) => {
      const elapsed = (nowMs - startMs) / 1000;
      const nowWall = Date.now();
      const {
        state: curState,
        combat: curCombat,
        activeTravelerId: curActiveAlly,
        selectedEnemyId: curTargetEnemy,
      } = liveRef.current;
      const reduced = Boolean(curState.settings?.reducedMotion);
      const latestVfx = curCombat.recentVfx[curCombat.recentVfx.length - 1] ?? null;
      const vfxFresh = latestVfx ? nowWall - latestVfx.timestamp < 950 : false;

      applyFadingStageToModel(
        backdrop,
        palette,
        'vivid',
        'sumi_npr',
        curState.activeColorEvent
      );
      animateInkModel(backdrop, 'idle', 'vivid', elapsed, 0, reduced);

      allyActors.forEach((actor, idx) => {
        const tState = curState.travelers[actor.id];
        const stage: FadingStage = tState
          ? getFadingStage(tState.ink, tState.maxInk)
          : 'vivid';
        applyFadingStageToModel(
          actor.model,
          palette,
          stage,
          'sumi_npr',
          curState.activeColorEvent
        );

        let anim: ModelAnimState = 'idle';
        if (vfxFresh && latestVfx) {
          const hitThisAlly =
            latestVfx.targetSide === 'all_allies' ||
            (latestVfx.targetSide === 'ally' && latestVfx.targetId === actor.id);
          if (hitThisAlly && (latestVfx.kind === 'hurt' || latestVfx.kind === 'slash')) {
            anim = 'hurt';
          } else if (actor.id === curActiveAlly && (latestVfx.kind === 'feed' || latestVfx.kind === 'pacify')) {
            anim = 'pacify';
          } else if (actor.id === curActiveAlly) {
            anim = 'cast';
          }
        }

        animateInkModel(actor.model, anim, stage, elapsed, idx * 0.7, reduced);
        actor.ring.visible = actor.id === curActiveAlly && curCombat.phase === 'player_turn';
        if (actor.ring.visible && !reduced) {
          const pulse = 1 + Math.sin(elapsed * 4.2) * 0.06;
          actor.ring.scale.set(pulse, 1, pulse);
        }
      });

      enemyActors.forEach((actor, idx) => {
        const eState = curCombat.enemies.find((e) => e.instanceId === actor.instanceId);
        if (!eState) return;
        const isGone = eState.defeated || eState.pacified;
        actor.model.root.visible = !isGone;
        actor.ring.visible = !isGone && eState.instanceId === curTargetEnemy;
        if (isGone) return;

        const enemyStage: FadingStage = eState.concealed
          ? 'outline'
          : getFadingStage(eState.ink, eState.maxInk);

        applyFadingStageToModel(
          actor.model,
          palette,
          enemyStage,
          'sumi_npr',
          curState.activeColorEvent
        );

        let anim: ModelAnimState = eState.staggered ? 'hurt' : 'idle';
        if (vfxFresh && latestVfx) {
          const hitEnemy =
            latestVfx.targetSide === 'all_enemies' ||
            (latestVfx.targetSide === 'enemy' && latestVfx.targetId === actor.instanceId);
          if (hitEnemy) {
            if (latestVfx.kind === 'feed' || latestVfx.kind === 'pacify') {
              anim = 'pacify';
            } else {
              anim = 'hurt';
            }
          }
        } else if (curCombat.phase === 'enemy_turn') {
          anim = 'cast';
        }

        animateInkModel(actor.model, anim, enemyStage, elapsed, idx * 0.9 + 0.4, reduced);
        if (actor.ring.visible && !reduced) {
          actor.ring.rotation.y = elapsed * 0.8;
        }
      });

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('click', onCanvasClick);
      disposeTree(backdrop.root);
      allyActors.forEach((a) => {
        disposeTree(a.model.root);
        a.ring.geometry.dispose();
        (a.ring.material as THREE.Material).dispose();
      });
      enemyActors.forEach((e) => {
        disposeTree(e.model.root);
        e.ring.geometry.dispose();
        (e.ring.material as THREE.Material).dispose();
      });
      Object.values(palette).forEach((m) => {
        if (m && typeof m.dispose === 'function') m.dispose();
      });
      renderer.dispose();
    };
  }, [currentNodeType, partyRosterKey, enemyRosterKey]);

  if (webglUnavailable) return null;

  return (
    <div className="combat-3d-diorama-wrap">
      <div
        ref={containerRef}
        className="combat-3d-diorama-canvas"
        role="img"
        aria-label="3D 水墨立體戰鬥舞台"
      />
      <div className="combat-3d-diorama-caption">
        <span>立體墨境舞台 · 點選敵影模型可直接鎖定目標</span>
      </div>
    </div>
  );
};
