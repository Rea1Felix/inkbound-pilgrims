import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FACTION_META,
  FactionId,
  MAP_NODE_META,
  MapNode,
  RouteMapViewProps,
} from '../types/game';
import { STORY_ACTS, TRAVELERS, getNamelessLetterStage } from '../data';
import {
  calculateTravelInkCost,
  canUseLanternReveal,
  getReachableNodeIds,
  getScoutPreview,
} from '../engine/mapGenerator';
import { FadingPortrait, InkSymbol, NamelessLetterArt } from '../visuals';
import { inkAudio } from '../audio/inkAudio';

const LazyInkModelViewer3D = lazy(() =>
  import('../visuals/InkModelViewer3D').then((m) => ({ default: m.InkModelViewer3D }))
);

const FACTION_ORDER: FactionId[] = ['couriers', 'cult', 'merchants', 'monks'];

function buildInkPathD(from: MapNode, to: MapNode): string {
  const x1 = from.x * 10;
  const y1 = from.y * 5;
  const x2 = to.x * 10;
  const y2 = to.y * 5;
  const dx = (x2 - x1) * 0.48;
  // Subtle organic curve offset so hand-inked roads feel painterly rather than mechanical
  const bow = ((from.row - to.row) * 8) + ((from.col % 2 === 0 ? 1 : -1) * 6);
  const cx1 = x1 + dx;
  const cy1 = y1 + bow;
  const cx2 = x2 - dx;
  const cy2 = y2 - bow * 0.6;
  return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
}

export const RouteMapView: React.FC<RouteMapViewProps> = ({
  state,
  onSelectNode,
  onUseLantern,
  onOpenCampQuickView,
  onOpenCodex,
  onOpenLetter,
  onToggleMute,
  onReturnTitle,
}) => {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [localLetterOpen, setLocalLetterOpen] = useState(false);
  const prevRevealedRef = useRef<Set<string>>(new Set());
  const [freshRevealedIds, setFreshRevealedIds] = useState<Set<string>>(new Set());
  const reducedMotion = Boolean(state.settings?.reducedMotion);

  const handleOpenLetter = useCallback(() => {
    inkAudio.unlock();
    inkAudio.play('page_turn');
    if (onOpenLetter) {
      onOpenLetter();
    } else {
      setLocalLetterOpen(true);
    }
  }, [onOpenLetter]);

  // Track newly revealed 未寫之處 nodes to play lantern-bloom animation
  useEffect(() => {
    const currentRevealed = new Set(
      state.mapNodes.filter((n) => n.hiddenUntilLit && n.revealed).map((n) => n.id)
    );
    const newlyLit = new Set<string>();
    for (const id of currentRevealed) {
      if (!prevRevealedRef.current.has(id)) {
        newlyLit.add(id);
      }
    }
    prevRevealedRef.current = currentRevealed;
    if (newlyLit.size > 0) {
      setFreshRevealedIds(newlyLit);
      const timer = window.setTimeout(() => setFreshRevealedIds(new Set()), 1200);
      return () => window.clearTimeout(timer);
    }
  }, [state.mapNodes]);

  const reachableIds = useMemo(
    () => getReachableNodeIds(state.mapNodes, state.currentNodeId),
    [state.mapNodes, state.currentNodeId]
  );
  const reachableSet = useMemo(() => new Set(reachableIds), [reachableIds]);

  const nodeById = useMemo(
    () => new Map(state.mapNodes.map((n) => [n.id, n])),
    [state.mapNodes]
  );

  const lanternStatus = useMemo(
    () => canUseLanternReveal(state.mapNodes, state.currentNodeId, state.travelers),
    [state.mapNodes, state.currentNodeId, state.travelers]
  );

  // Compute all edges between nodes
  const edges = useMemo(() => {
    const list: Array<{
      key: string;
      from: MapNode;
      to: MapNode;
      kind: 'visited' | 'reachable' | 'unvisited' | 'hidden';
    }> = [];
    for (const from of state.mapNodes) {
      for (const nextId of from.nextIds) {
        const to = nodeById.get(nextId);
        if (!to) continue;
        let kind: 'visited' | 'reachable' | 'unvisited' | 'hidden' = 'unvisited';
        if ((from.hiddenUntilLit && !from.revealed) || (to.hiddenUntilLit && !to.revealed)) {
          kind = 'hidden';
        } else if (from.visited && to.visited) {
          kind = 'visited';
        } else if (from.id === state.currentNodeId && reachableSet.has(to.id)) {
          kind = 'reachable';
        }
        list.push({ key: `${from.id}->${to.id}`, from, to, kind });
      }
    }
    return list;
  }, [state.mapNodes, nodeById, state.currentNodeId, reachableSet]);

  // Node shown in the Scout Preview panel (hovered node, or default first reachable node)
  const previewNode = useMemo(() => {
    if (hoveredNodeId) {
      const hovered = nodeById.get(hoveredNodeId);
      if (hovered && hovered.revealed) return hovered;
    }
    if (reachableIds.length > 0) {
      return nodeById.get(reachableIds[0]) ?? null;
    }
    return state.currentNodeId ? nodeById.get(state.currentNodeId) ?? null : null;
  }, [hoveredNodeId, nodeById, reachableIds, state.currentNodeId]);

  const previewScout = useMemo(
    () => (previewNode ? getScoutPreview(previewNode, state.activePartyIds) : null),
    [previewNode, state.activePartyIds]
  );

  const previewTravelCost = useMemo(
    () =>
      previewNode
        ? calculateTravelInkCost(previewNode, state.activePartyIds, state.travelers)
        : null,
    [previewNode, state.activePartyIds, state.travelers]
  );

  // Distance to Well progress across all 3 Acts (each act has cols 0..5)
  const currentNode = state.currentNodeId ? nodeById.get(state.currentNodeId) ?? null : null;
  const maxColInAct = Math.max(1, ...state.mapNodes.map((n) => n.col));
  const actFraction = currentNode ? currentNode.col / maxColInAct : 0;
  const overallProgressPct = Math.round(((state.act - 1 + actFraction) / 3) * 100);

  const totalPatchesCount = useMemo(() => {
    const unique = new Set<string>();
    for (const p of state.runStats.patchesEarnedThisRun) unique.add(p.id);
    for (const t of Object.values(state.travelers)) {
      for (const p of t.cloakPatches) unique.add(p.id);
    }
    return unique.size;
  }, [state.runStats.patchesEarnedThisRun, state.travelers]);

  // Keyboard shortcuts
  useEffect(() => {
    if (state.showCodex || state.letterModalOpen || localLetterOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.key === 'l' || e.key === 'L') && lanternStatus.canUse) {
        e.preventDefault();
        onUseLantern();
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        handleOpenLetter();
      } else if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        onOpenCodex('travelers');
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        onToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state.showCodex,
    state.letterModalOpen,
    localLetterOpen,
    lanternStatus.canUse,
    onUseLantern,
    handleOpenLetter,
    onOpenCodex,
    onToggleMute,
  ]);

  const actInfo = STORY_ACTS[state.act];
  const returnedCount = state.meta.returnedNames.length;
  const letterStage = getNamelessLetterStage(state.act);
  const letterTruthRevealed =
    state.storyFlags.includes('well_keeper_passed') ||
    state.seenEventIds.includes('act3_well_reckoning') ||
    currentNode?.type === 'well';

  return (
    <section className="route-map-view anim-fade-in" aria-label="墨途長卷地圖">
      {/* TOP HUD */}
      <header className="map-hud">
        {/* Act, Day, Ink Reserve, Clickable Nameless Letter */}
        <div className="map-hud-group">
          <div className="map-act-badge">
            <span className="map-act-title">
              第{actInfo?.numeral ?? state.act}幕・{actInfo?.title ?? '墨途'}
            </span>
            <span className="map-act-sub">
              <span>第 {state.meta.cycleNumber} 輪</span>
              <span>·</span>
              <span>第 {state.day} 日</span>
              <span>·</span>
              <span>距井 {100 - overallProgressPct}%</span>
            </span>
          </div>

          <div className="hud-stat-chip" title="公用墨壺：趕路、事件與市集交易優先消耗；不足時將動用旅人自身墨量">
            <InkSymbol id="ink_drop" size={14} />
            <span>
              墨壺 <strong>{state.inkReserve}</strong>/{state.maxInkReserve}
            </span>
          </div>

          <button
            type="button"
            className="hud-stat-chip hud-stat-chip--interactive"
            onClick={handleOpenLetter}
            aria-label="檢閱無名之信"
            title="檢閱無名之信 [N]：拆閱信紙檢視當前墨跡與漸現伏筆"
          >
            <InkSymbol id="envelope" size={14} />
            <span>
              信墨 <strong>{state.letterInk}%</strong>
            </span>
            <span className="ink-kbd">N</span>
          </button>
        </div>

        {/* Party Ink Strip with live mini FadingPortraits */}
        <div className="hud-party-strip" aria-label="出戰小隊墨量">
          {state.activePartyIds.map((id) => {
            const tState = state.travelers[id];
            const tDef = TRAVELERS[id];
            if (!tState || !tDef) return null;
            const pct = tState.maxInk > 0 ? Math.max(0, Math.min(100, (tState.ink / tState.maxInk) * 100)) : 0;
            return (
              <button
                key={id}
                type="button"
                className="hud-party-chip"
                onClick={onOpenCampQuickView}
                title={`${tDef.name}（${tDef.title}）· ${tDef.passive.name}：${tDef.passive.description}（點擊檢視營帳整裝）`}
              >
                <FadingPortrait
                  travelerId={id}
                  ink={tState.ink}
                  maxInk={tState.maxInk}
                  size="xs"
                  reducedMotion={reducedMotion}
                  showStageSeal
                />
                <div className="hud-party-info">
                  <div className="hud-party-top">
                    <span>{tDef.name}</span>
                    <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--ink-pale)' }}>
                      {tState.ink}/{tState.maxInk}
                    </span>
                  </div>
                  <div className="ink-bar" style={{ height: 6 }}>
                    <div className="ink-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Faction Seals, Returned Names, Patches, Utility Buttons */}
        <div className="map-hud-group">
          <div className="hud-factions" aria-label="四大陣營印信">
            {FACTION_ORDER.map((fid) => {
              const fm = FACTION_META[fid];
              const val = state.factions[fid] ?? 0;
              return (
                <span
                  key={fid}
                  className="hud-faction-pill"
                  title={`${fm.name}（${val >= 0 ? `+${val}` : val}）：${fm.creed}`}
                >
                  <InkSymbol id={fm.symbol} size={13} />
                  <span>{val >= 0 ? `+${val}` : val}</span>
                </span>
              );
            })}
          </div>

          <button
            type="button"
            className={`hud-stat-chip ${returnedCount > 0 ? 'hud-stat-chip--gold' : ''}`}
            style={{ cursor: 'pointer' }}
            onClick={() => onOpenCodex('names')}
            title="已歸還源頭之井的名字"
          >
            <InkSymbol id="well" size={14} gold={returnedCount > 0} />
            <span>歸還 {returnedCount}</span>
          </button>

          <button
            type="button"
            className="hud-stat-chip"
            style={{ cursor: 'pointer' }}
            onClick={onOpenCampQuickView}
            title="檢視營帳編隊、夜話與斗篷補丁"
          >
            <InkSymbol id="patch" size={14} />
            <span>補丁 {totalPatchesCount}</span>
          </button>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={onOpenCampQuickView}
              title="打開隨行營帳檢視編隊、羈絆共鳴與補丁"
            >
              <span>行隊</span>
            </button>
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={() => onOpenCodex('chronicle')}
              title="檢視本輪行旅手記"
            >
              <span>手記</span>
            </button>
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={() => onOpenCodex('travelers')}
            >
              <span>圖鑑</span>
            </button>
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={() => onOpenCodex('settings')}
              title="墨卷設定與存檔管理"
            >
              <span>設定</span>
            </button>
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={onToggleMute}
              title="切換聲律（M）"
            >
              <span>{state.audioMuted ? '靜' : '律'}</span>
            </button>
            <button
              type="button"
              className="ink-btn ink-btn--ghost ink-btn--sm"
              onClick={onReturnTitle}
            >
              <span>扉頁</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN HORIZONTAL SCROLL INK ROAD MAP (墨途長卷) */}
      <div className="map-scroll-container">
        <div className="map-scroll-canvas" role="region" aria-label="墨途路線節點">
          {/* Hand-inked SVG Paths */}
          <svg
            className="map-svg-edges"
            viewBox="0 0 1000 500"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {edges.map(({ key, from, to, kind }) => (
              <path
                key={key}
                d={buildInkPathD(from, to)}
                className={
                  kind === 'visited'
                    ? 'map-edge-visited'
                    : kind === 'reachable'
                      ? 'map-edge-reachable'
                      : kind === 'hidden'
                        ? 'map-edge-hidden'
                        : 'map-edge-unvisited'
                }
              />
            ))}
          </svg>

          {/* Map Nodes */}
          {state.mapNodes.map((node) => {
            const isCurrent = node.id === state.currentNodeId;
            const isReachable = reachableSet.has(node.id);
            const isHiddenMist = node.hiddenUntilLit && !node.revealed;
            const isFreshLit = freshRevealedIds.has(node.id);
            const meta = MAP_NODE_META[node.type];
            const travelCost = isReachable
              ? calculateTravelInkCost(node, state.activePartyIds, state.travelers)
              : null;

            return (
              <div
                key={node.id}
                className={`map-node-anchor ${
                  isCurrent || isReachable ? 'map-node-anchor--active' : ''
                }`}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
              >
                {isHiddenMist ? (
                  <div
                    className="map-node-mist"
                    title="未寫之處：空白迷霧覆蓋的隱藏捷徑，需持燈人「燈」燃墨照顯"
                  >
                    <InkSymbol id="unwritten" size={20} />
                    <span>未寫之處</span>
                    <span style={{ fontSize: '0.66rem', opacity: 0.78 }}>白霧未顯</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={[
                      'map-node-btn',
                      isCurrent ? 'map-node-btn--current' : '',
                      !isCurrent && node.visited ? 'map-node-btn--visited' : '',
                      isReachable ? 'map-node-btn--reachable' : '',
                      node.isActClimax || node.type === 'well' ? 'map-node-btn--climax' : '',
                      isFreshLit ? 'map-node-btn--revealed-fresh' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    disabled={!isReachable}
                    onMouseEnter={() => {
                      setHoveredNodeId(node.id);
                      if (isReachable) inkAudio.play('brush');
                    }}
                    onFocus={() => setHoveredNodeId(node.id)}
                    onClick={() => {
                      if (isReachable) {
                        onSelectNode(node.id);
                      }
                    }}
                    aria-label={`${node.name}（${meta.label}）${
                      isReachable && travelCost ? `，耗墨 ${travelCost.totalCost}` : ''
                    }`}
                  >
                    {isCurrent && <span className="map-node-current-pin">所在</span>}
                    {isReachable && travelCost && (
                      <span className="map-node-cost-tag">耗墨 {travelCost.totalCost}</span>
                    )}

                    <InkSymbol
                      id={meta.symbol}
                      size={node.isActClimax || node.type === 'well' ? 26 : 21}
                    />
                    <span className="map-node-name">{node.name}</span>
                    <span className="map-node-type">
                      {node.visited && !isCurrent
                        ? '已行'
                        : node.isActClimax
                          ? '幕末終點'
                          : meta.label}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* BOTTOM DOCK: 燈's Lantern Reveal | Distance to Well | 羽's Scout Preview */}
      <footer className="map-bottom-dock">
        {/* 燈's Lantern Control */}
        <div className="ink-frame map-lantern-card">
          {lanternStatus.hasDeng ? (
            <FadingPortrait
              travelerId="deng"
              ink={state.travelers.deng.ink}
              maxInk={state.travelers.deng.maxInk}
              size="xs"
              reducedMotion={reducedMotion}
              showStageSeal
            />
          ) : (
            <InkSymbol id="lantern" size={28} />
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
              持燈照顯・未寫之處
              {lanternStatus.hiddenAheadCount > 0 && (
                <span className="seal-stamp" style={{ marginLeft: 6, fontSize: '0.68rem', padding: '1px 5px' }}>
                  霧中 {lanternStatus.hiddenAheadCount} 處
                </span>
              )}
            </div>
            <div style={{ fontSize: '0.73rem', color: 'var(--ink-pale)', maxWidth: 235, lineHeight: 1.45 }}>
              {lanternStatus.canUse
                ? `點燃燈火照散白霧，揭開隱藏捷徑（燈燃自身 ${lanternStatus.inkCost} 墨）`
                : lanternStatus.reason}
            </div>
          </div>

          <button
            type="button"
            className={`ink-btn ink-btn--sm ${lanternStatus.canUse ? 'ink-btn--primary' : ''}`}
            disabled={!lanternStatus.canUse}
            onClick={onUseLantern}
          >
            <InkSymbol id="lantern" size={14} />
            <span>燃燈</span>
            <span className="ink-kbd">L</span>
          </button>
        </div>

        {/* Distance to Well Progress */}
        <div className="map-progress-track" aria-label="前往源頭之井進度">
          <div className="map-progress-acts">
            <span className={state.act === 1 ? 'map-progress-act--current' : ''}>
              壹・淡水村
            </span>
            <span className={state.act === 2 ? 'map-progress-act--current' : ''}>
              貳・骸原
            </span>
            <span className={state.act === 3 ? 'map-progress-act--current' : ''}>
              參・源頭之井
            </span>
          </div>
          <div className="ink-bar">
            <div className="ink-bar-fill" style={{ width: `${Math.max(4, overallProgressPct)}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--ink-pale)' }}>
            <span>點選虛線相連的前方節點啟程</span>
            <span>源頭之井進度 {overallProgressPct}%</span>
          </div>
        </div>

        {/* 羽's Scout Preview Panel */}
        <div className="ink-frame--soft map-scout-panel" aria-live="polite">
          {previewNode && previewScout ? (
            <div className="map-scout-with-3d">
              <button
                type="button"
                className="map-scout-3d-thumb"
                onClick={() => onOpenCodex('models')}
                title="開啟 3D 立體墨模工坊檢視地標建模"
              >
                <Suspense fallback={<div className="ink-model-fallback" style={{ height: 76 }} />}>
                  <LazyInkModelViewer3D
                    category="landmark"
                    modelId={previewNode.type}
                    colorEvent={state.activeColorEvent}
                    interactive={false}
                    autoRotate={!reducedMotion}
                    reducedMotion={reducedMotion}
                    height={76}
                  />
                </Suspense>
              </button>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div className="map-scout-header">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <InkSymbol id={MAP_NODE_META[previewNode.type].symbol} size={15} />
                    <span>{previewNode.name}</span>
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    {previewTravelCost && reachableSet.has(previewNode.id) && (
                      <span className="seal-stamp" style={{ fontSize: '0.7rem' }}>
                        耗墨 {previewTravelCost.totalCost}
                      </span>
                    )}
                    <span className="seal-stamp seal-stamp--pale" style={{ fontSize: '0.7rem' }}>
                      {previewScout.dangerLabel}
                    </span>
                  </div>
                </div>

                <div className="map-scout-body">
                  {previewScout.hasScout ? (
                    <div className="map-scout-yu-tip">
                      <strong>【羽・斥候預見】</strong>
                      {previewScout.hintText}
                    </div>
                  ) : (
                    <span>{previewScout.hintText}</span>
                  )}
                </div>

                {previewTravelCost && previewTravelCost.reasons.length > 0 && reachableSet.has(previewNode.id) && (
                  <div style={{ fontSize: '0.71rem', color: 'var(--ink-mid)' }}>
                    減耗生效：{previewTravelCost.reasons.join(' · ')}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="map-scout-body">
              將游標移至前方節點以預覽路途耗墨與見聞。
            </div>
          )}
        </div>
      </footer>

      {/* Standalone fallback Nameless Letter Overlay (used only if App did not pass onOpenLetter) */}
      {localLetterOpen && !onOpenLetter && (
        <div
          className="letter-modal-backdrop anim-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="無名之信"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLocalLetterOpen(false);
          }}
        >
          <div className="letter-modal-shell">
            <NamelessLetterArt
              act={state.act}
              letterInk={state.letterInk}
              stage={letterStage}
              truthRevealed={letterTruthRevealed}
              cycleNumber={state.meta.cycleNumber}
              onClose={() => setLocalLetterOpen(false)}
            />
          </div>
        </div>
      )}
    </section>
  );
};

export default RouteMapView;
