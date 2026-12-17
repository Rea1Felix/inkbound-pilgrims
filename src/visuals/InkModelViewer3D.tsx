import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { inkAudio } from '../audio/inkAudio';
import { TRAVELER_LIST } from '../data';
import {
  ALL_ENEMY_SPECS,
  ALL_TRAVELER_SPECS,
  ALL_WORLD_LANDMARK_SPECS,
  SUMI_HEX,
  animateInkModel,
  applyFadingStageToModel,
  buildInkModel,
  createSumiPalette,
  downloadGlbInBrowser,
  exportObjectToGlbBytes,
  type BuiltInkModel,
  type InkModelCategory,
  type ModelAnimState,
  type ModelMeshStats,
  type ModelRenderMode,
} from '../models3d';
import {
  FADING_STAGE_META,
  type ActiveColorEvent,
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

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry) {
      mesh.geometry.dispose();
    }
  });
}

function disposePalette(palette: ReturnType<typeof createSumiPalette>): void {
  Object.values(palette).forEach((mat) => {
    if (mat && typeof mat.dispose === 'function') {
      mat.dispose();
    }
  });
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

  const orbitRef = useRef({
    yaw: initialYaw,
    pitch: initialPitch,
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

  const builtRef = useRef<{
    model: BuiltInkModel;
    palette: ReturnType<typeof createSumiPalette>;
  } | null>(null);

  useEffect(() => {
    orbitRef.current.yaw = initialYaw;
    orbitRef.current.pitch = initialPitch;
    orbitRef.current.zoom = zoomMultiplier;
  }, [category, modelId, initialYaw, initialPitch, zoomMultiplier]);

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(SUMI_HEX.xuanPaper, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

    const ambient = new THREE.AmbientLight(0xffffff, 0.78);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.35);
    keyLight.position.set(3.4, 5.2, 4.1);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf3efe4, 0.55);
    rimLight.position.set(-3.2, 2.4, -3.0);
    scene.add(rimLight);

    const palette = createSumiPalette(livePropsRef.current.colorEvent);
    const built = buildInkModel(category, modelId, palette, {
      cloakPatchCount,
      sourceTravelerId,
      colorEvent: livePropsRef.current.colorEvent,
    });
    scene.add(built.root);
    builtRef.current = { model: built, palette };

    built.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(built.root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    built.root.position.x -= center.x;
    built.root.position.z -= center.z;
    const maxDim = Math.max(size.x, size.y, size.z, 0.8);
    orbitRef.current.targetY = size.y * 0.48 + Math.max(0, box.min.y);
    orbitRef.current.baseRadius = maxDim * (category === 'landmark' ? 1.55 : 1.78);

    applyFadingStageToModel(
      built,
      palette,
      livePropsRef.current.stage,
      livePropsRef.current.renderMode,
      livePropsRef.current.colorEvent
    );

    if (onStatsReady) {
      onStatsReady(built.stats);
    }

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

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - prevMs) / 1000);
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;
      const live = livePropsRef.current;
      const orb = orbitRef.current;

      if (live.autoRotate && !live.reducedMotion && !orb.dragging) {
        orb.yaw += dt * 0.38;
      }

      animateInkModel(built, live.anim, live.stage, elapsed, 0, live.reducedMotion);

      const dist = orb.baseRadius * orb.zoom;
      const cosP = Math.cos(orb.pitch);
      camera.position.set(
        Math.sin(orb.yaw) * cosP * dist,
        orb.targetY + Math.sin(orb.pitch) * dist,
        Math.cos(orb.yaw) * cosP * dist
      );
      camera.lookAt(0, orb.targetY, 0);

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      builtRef.current = null;
      disposeObjectTree(built.root);
      disposePalette(palette);
      renderer.dispose();
    };
  }, [category, modelId, cloakPatchCount, sourceTravelerId, onStatsReady]);

  useEffect(() => {
    const current = builtRef.current;
    if (!current) return;
    applyFadingStageToModel(current.model, current.palette, stage, renderMode, colorEvent);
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
  );
};

const FADING_ORDER: FadingStage[] = ['vivid', 'pale', 'missing', 'outline', 'white'];

const ANIM_OPTIONS: Array<{ id: ModelAnimState; label: string }> = [
  { id: 'idle', label: '待機' },
  { id: 'walk', label: '行路' },
  { id: 'cast', label: '施術' },
  { id: 'hurt', label: '受創' },
  { id: 'pacify', label: '禮敬' },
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
  const [anim, setAnim] = useState<ModelAnimState>('idle');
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
    if (next === 'traveler') setSelectedId('ling');
    else if (next === 'enemy') setSelectedId('unnamed_titan');
    else setSelectedId('well');
  };

  const handleExportGlb = async () => {
    if (exporting) return;
    inkAudio.unlock();
    inkAudio.play('brush');
    setExporting(true);
    try {
      const palette = createSumiPalette(colorEvent);
      const built = buildInkModel(category, activeSpec.id, palette, {
        cloakPatchCount: effectivePatchCount,
        sourceTravelerId: echoSourceId,
        colorEvent,
      });
      const bytes = await exportObjectToGlbBytes(built.root);
      downloadGlbInBrowser(bytes, `inkbound-${category}-${activeSpec.id}.glb`);
      disposeObjectTree(built.root);
      disposePalette(palette);
    } finally {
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
          <span>{exporting ? '封裝 GLB 中…' : `匯出 ${activeSpec.name} (.glb)`}</span>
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
                <span className="seal-stamp seal-stamp--pale">
                  {stats.vertices.toLocaleString()} 頂點
                </span>
                <span className="seal-stamp seal-stamp--pale">{stats.parts} 部件</span>
              </div>
            )}
          </div>

          <InkModelViewer3D
            category={category}
            modelId={activeSpec.id}
            stage={stage}
            anim={anim}
            renderMode={renderMode}
            colorEvent={colorEvent}
            cloakPatchCount={effectivePatchCount}
            sourceTravelerId={echoSourceId}
            autoRotate={autoRotate}
            reducedMotion={Boolean(state.settings.reducedMotion)}
            height={340}
            onStatsReady={setStats}
          />

          <div className="model-studio-hint">
            <span>拖曳旋轉 360° 視角 · 滾輪縮放遠近 · 支援直接匯出標準 glTF 2.0 (.glb)</span>
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={() => setAutoRotate((v) => !v)}
            >
              <span>{autoRotate ? '轉盤：旋' : '轉盤：止'}</span>
            </button>
          </div>
        </div>

        <div className="model-studio-controls ink-frame--soft">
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
            <span className="model-control-label">骨架動作預覽</span>
            <div className="model-pill-row">
              {ANIM_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`ink-btn ink-btn--sm ${anim === opt.id ? 'ink-btn--primary' : ''}`}
                  onClick={() => {
                    inkAudio.play('brush');
                    setAnim(opt.id);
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
