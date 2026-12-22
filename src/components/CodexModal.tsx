import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  CloakPatch,
  CodexModalProps,
  CodexTab,
  EndingId,
  FACTION_META,
  FADING_STAGE_META,
  FadingStage,
  JourneyLogCategory,
  TextSpeed,
  TravelerId,
} from '../types/game';
import { CODEX_LORE_ENTRIES, ENDINGS, STORY_ACTS, TRAVELER_LIST, TRAVELERS } from '../data';
import { TOTAL_INK_MODEL_COUNT } from '../models3d/catalog';
import type { InkModelCategory } from '../models3d/types';
import { CloakPatchCanvas, FadingPortrait, InkSymbol } from '../visuals';
import { inkAudio } from '../audio/inkAudio';

const LazyInkModelStudioPanel = lazy(() =>
  import('../visuals/InkModelViewer3D').then((m) => ({ default: m.InkModelStudioPanel }))
);

const ENDING_ORDER: EndingId[] = ['delivery', 'cult', 'companionship', 'faded'];
const FADING_STAGES: FadingStage[] = ['vivid', 'pale', 'missing', 'outline', 'white'];

const CHRONICLE_CATEGORY_LABELS: Record<JourneyLogCategory | 'all', string> = {
  all: '全部',
  return: '歸還',
  recruit: '同行',
  event: '見聞',
  combat: '墨戰',
  camp: '營地',
  travel: '行路',
  ending: '終局',
};

const TEXT_SPEED_OPTIONS: Array<{ value: TextSpeed; label: string; desc: string }> = [
  { value: 'normal', label: '緩', desc: '慢墨逐字' },
  { value: 'fast', label: '疾', desc: '快筆疾書' },
  { value: 'instant', label: '瞬', desc: '即刻成卷' },
];

export const CodexModal: React.FC<CodexModalProps> = ({
  state,
  initialTab,
  onClose,
  onUpdateSettings,
  onExportSave,
  onImportSave,
}) => {
  const [tab, setTab] = useState<CodexTab>(initialTab);
  const [selectedTravelerId, setSelectedTravelerId] = useState<TravelerId>('ling');
  const [studioTarget, setStudioTarget] = useState<{
    category: InkModelCategory;
    modelId: string;
  }>({ category: 'traveler', modelId: 'ling' });
  const [selectedPatchId, setSelectedPatchId] = useState<string | null>(null);
  const [chronicleFilter, setChronicleFilter] = useState<JourneyLogCategory | 'all'>('all');
  const [saveJsonText, setSaveJsonText] = useState<string>('');
  const [saveFeedback, setSaveFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const settings = state.settings;
  const reducedMotion = Boolean(settings?.reducedMotion);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const switchTab = (next: CodexTab) => {
    inkAudio.play('page_turn');
    setTab(next);
  };

  const selectedDef = TRAVELERS[selectedTravelerId];
  const selectedState = state.travelers[selectedTravelerId];

  const isTravelerKnown = (id: TravelerId): boolean =>
    id === 'ling' ||
    TRAVELERS[id].startsRecruited ||
    state.travelers[id]?.recruited ||
    state.meta.unlockedTravelers.includes(id);

  // Deduplicated patches for CloakPatchCanvas inside Codex
  const allPatches = useMemo(() => {
    const map = new Map<string, CloakPatch>();
    for (const def of TRAVELER_LIST) {
      const t = state.travelers[def.id];
      if (!t) continue;
      for (const p of t.cloakPatches) {
        if (!map.has(p.id)) map.set(p.id, p);
      }
    }
    for (const p of state.runStats.patchesEarnedThisRun) {
      if (!map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [state.travelers, state.runStats.patchesEarnedThisRun]);

  useEffect(() => {
    if (allPatches.length === 0) {
      setSelectedPatchId(null);
    } else if (!selectedPatchId || !allPatches.some((p) => p.id === selectedPatchId)) {
      setSelectedPatchId(allPatches[0].id);
    }
  }, [allPatches, selectedPatchId]);

  const filteredChronicle = useMemo(() => {
    const entries = state.journeyLog ?? [];
    const list =
      chronicleFilter === 'all'
        ? entries
        : entries.filter((item) => item.category === chronicleFilter);
    return [...list].reverse();
  }, [state.journeyLog, chronicleFilter]);

  const handleExportSave = () => {
    inkAudio.unlock();
    inkAudio.play('brush');
    const json = onExportSave
      ? onExportSave()
      : JSON.stringify(
          {
            version: '1.0.0',
            exportedAt: new Date().toISOString(),
            meta: state.meta,
            activeRun: state.hasActiveRun ? state : null,
            settings: state.settings,
          },
          null,
          2
        );
    setSaveJsonText(json);

    // Trigger instant JSON file download
    try {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inkbound-pilgrims-save-cycle${state.meta.cycleNumber}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch {
      // Clipboard & textarea still hold the exported JSON cleanly
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(json).catch(() => {});
    }

    setSaveFeedback({
      ok: true,
      text: `已匯出墨卷存檔 JSON（第 ${state.meta.cycleNumber} 輪・已歸還 ${state.meta.returnedNames.length} 名・已解鎖 ${state.meta.unlockedEndings.length}/4 終局），並已自動下載檔案。`,
    });
  };

  const handleImportSaveText = (raw: string) => {
    inkAudio.unlock();
    const trimmed = raw.trim();
    if (!trimmed) {
      setSaveFeedback({ ok: false, text: '請先貼上或選取墨卷存檔 JSON 內容。' });
      return;
    }
    if (!onImportSave) {
      setSaveFeedback({ ok: false, text: '目前檢視模式未啟用存檔匯入接口。' });
      return;
    }
    const result = onImportSave(trimmed);
    inkAudio.play(result.ok ? 'bell' : 'brush');
    setSaveFeedback({ ok: result.ok, text: result.message });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setSaveJsonText(content);
      handleImportSaveText(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="codex-backdrop anim-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="旅人與記憶圖鑑"
      onClick={onClose}
    >
      <div
        className="ink-frame--double codex-dialog anim-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header & Tabs */}
        <header className="codex-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.12rem', letterSpacing: '0.14em' }}>
              墨途圖鑑
            </h2>
            <nav className="camp-tabs" aria-label="圖鑑分頁">
              <button
                type="button"
                className={`camp-tab ${tab === 'travelers' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('travelers')}
              >
                旅人名錄 ({TRAVELER_LIST.length})
              </button>
              <button
                type="button"
                className={`camp-tab ${tab === 'models' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('models')}
              >
                立體墨模 ({TOTAL_INK_MODEL_COUNT})
              </button>
              <button
                type="button"
                className={`camp-tab ${tab === 'names' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('names')}
              >
                歸還之名 ({state.meta.returnedNames.length})
              </button>
              <button
                type="button"
                className={`camp-tab ${tab === 'endings' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('endings')}
              >
                終局碎片 ({state.meta.unlockedEndings.length}/4)
              </button>
              <button
                type="button"
                className={`camp-tab ${tab === 'chronicle' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('chronicle')}
              >
                行旅手記 ({state.journeyLog?.length ?? 0})
              </button>
              <button
                type="button"
                className={`camp-tab ${tab === 'rules' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('rules')}
              >
                墨途守則
              </button>
              <button
                type="button"
                className={`camp-tab ${tab === 'settings' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('settings')}
              >
                墨卷設定
              </button>
            </nav>
          </div>

          <button
            type="button"
            className="ink-btn ink-btn--sm"
            onClick={onClose}
          >
            <span>闔卷</span>
            <span className="ink-kbd">Esc</span>
          </button>
        </header>

        {/* Body */}
        <div className="codex-body">
          {tab === 'models' && (
            <Suspense
              fallback={
                <div className="ink-model-fallback" style={{ height: 352 }}>
                  <span>正在載入 3D 水墨立體工坊…</span>
                </div>
              }
            >
              <LazyInkModelStudioPanel
                state={state}
                initialCategory={studioTarget.category}
                initialModelId={studioTarget.modelId}
              />
            </Suspense>
          )}

          {/* TAB 1: 11 TRAVELERS */}
          {tab === 'travelers' && (
            <div className="codex-travelers-layout">
              <div className="codex-traveler-grid" role="listbox" aria-label="十一位旅人">
                {TRAVELER_LIST.map((def) => {
                  const known = isTravelerKnown(def.id);
                  const recruited = Boolean(state.travelers[def.id]?.recruited);
                  return (
                    <button
                      key={def.id}
                      type="button"
                      role="option"
                      aria-selected={def.id === selectedTravelerId}
                      className={`codex-traveler-tile ${
                        def.id === selectedTravelerId ? 'codex-traveler-tile--selected' : ''
                      }`}
                      onClick={() => {
                        inkAudio.play('brush');
                        setSelectedTravelerId(def.id);
                      }}
                    >
                      <FadingPortrait
                        travelerId={def.id}
                        ink={known ? def.maxInk : Math.round(def.maxInk * 0.35)}
                        maxInk={def.maxInk}
                        size="sm"
                        unmet={!known}
                        reducedMotion={reducedMotion}
                        showStageSeal={false}
                      />
                      <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>{def.name}</span>
                      <span style={{ fontSize: '0.68rem', color: 'var(--ink-pale)' }}>
                        {recruited ? '本輪同行' : known ? def.role : '未遇'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedDef && (
                <div className="codex-traveler-detail" key={selectedDef.id}>
                  <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                    <FadingPortrait
                      travelerId={selectedDef.id}
                      ink={
                        selectedState?.recruited
                          ? selectedState.ink
                          : isTravelerKnown(selectedDef.id)
                            ? selectedDef.maxInk
                            : Math.round(selectedDef.maxInk * 0.45)
                      }
                      maxInk={selectedDef.maxInk}
                      size="lg"
                      unmet={!isTravelerKnown(selectedDef.id)}
                      reducedMotion={reducedMotion}
                      showStageSeal={Boolean(selectedState?.recruited)}
                    />
                    <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontSize: '1.35rem', letterSpacing: '0.12em' }}>
                          {selectedDef.name}
                        </h3>
                        <span className="seal-stamp">{selectedDef.title}</span>
                        {selectedDef.faction !== 'none' && (
                          <span className="seal-stamp seal-stamp--pale">
                            {FACTION_META[selectedDef.faction].name}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--ink-pale)' }}>
                        物種：{selectedDef.species} · 定位：{selectedDef.role} · 標誌：{selectedDef.signatureItem} · 滿墨：{selectedDef.maxInk}
                      </div>
                      <p style={{ margin: '4px 0 0', fontSize: '0.9rem', lineHeight: 1.75 }}>
                        {selectedDef.bio}
                      </p>
                      <div style={{ fontSize: '0.84rem', fontStyle: 'italic', color: 'var(--ink-mid)' }}>
                        「{selectedDef.storyHook}」
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <button
                          type="button"
                          className="ink-btn ink-btn--sm"
                          onClick={() => {
                            inkAudio.play('page_turn');
                            setStudioTarget({ category: 'traveler', modelId: selectedDef.id });
                            setTab('models');
                          }}
                        >
                          <InkSymbol id={selectedDef.symbol} size={13} />
                          <span>檢視 {selectedDef.name} 3D 立體墨模與匯出 .glb</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Passive */}
                  <div className="ink-frame--soft" style={{ padding: '10px 14px' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 3 }}>
                      旅人天賦・{selectedDef.passive.name}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-mid)', lineHeight: 1.55 }}>
                      {selectedDef.passive.description}
                    </div>
                  </div>

                  {/* Skills */}
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6, letterSpacing: '0.1em' }}>
                      墨藝招式
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 8 }}>
                      {selectedDef.skills.map((sk) => (
                        <div
                          key={sk.id}
                          style={{
                            padding: '8px 10px',
                            background: 'var(--paper)',
                            border: '1px solid var(--ink-hairline)',
                            borderRadius: 3,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', fontWeight: 700 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <InkSymbol id={sk.icon} size={14} />
                              {sk.name}
                            </span>
                            <span className="skill-cost-stamp">耗墨 {sk.costInk}</span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--ink-mid)', lineHeight: 1.45 }}>
                            {sk.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Fading Barks */}
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6, letterSpacing: '0.1em' }}>
                      褪色囈語
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      {(['pale', 'missing', 'outline'] as const).map((stage) => (
                        <div
                          key={stage}
                          style={{
                            display: 'flex',
                            alignItems: 'baseline',
                            gap: 8,
                            fontSize: '0.8rem',
                            color: 'var(--ink-mid)',
                          }}
                        >
                          <span className="seal-stamp seal-stamp--sq" style={{ flexShrink: 0 }}>
                            {FADING_STAGE_META[stage].char}
                          </span>
                          <span>「{selectedDef.fadingBarks[stage]}」</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: RETURNED NAMES MEMORIAL, INTERACTIVE CLOAK PATCH CANVAS & FADED ECHOES */}
          {tab === 'names' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', letterSpacing: '0.12em' }}>
                  已歸還之名（永不褪色）
                </h3>
                <p style={{ margin: '0 0 12px', fontSize: '0.84rem', color: 'var(--ink-pale)' }}>
                  投入源頭之井或以墨度化喚回的名字，將跨越所有輪迴留駐白境，閃耀全卷唯一之金。
                </p>
                {state.meta.returnedNames.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                    {state.meta.returnedNames.map((name) => (
                      <span
                        key={name}
                        className="seal-stamp seal-stamp--gold"
                        style={{ padding: '6px 14px', fontSize: '0.94rem' }}
                      >
                        <InkSymbol id="well" size={16} gold />
                        <span>{name}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="ink-frame--soft" style={{ padding: 20, textAlign: 'center', color: 'var(--ink-pale)', fontSize: '0.88rem' }}>
                    井水尚寂，未錄一名。抵達第一幕「淡水村」或以「餵墨度化」安撫空白獸，即可銘刻最初的金色記憶。
                  </div>
                )}
              </div>

              <hr className="ink-divider" />

              {/* Interactive Stitched Cloak Patch Canvas */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', letterSpacing: '0.12em' }}>
                    本輪斗篷記憶補丁（共 {allPatches.length} 塊）
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-pale)' }}>
                    點選斗篷上的補丁以細讀記憶
                  </span>
                </div>
                <div className="cloak-showcase-layout">
                  <div className="cloak-canvas-frame">
                    <CloakPatchCanvas
                      patches={allPatches}
                      selectedPatchId={selectedPatchId}
                      onSelectPatch={(patch) => {
                        inkAudio.play('brush');
                        setSelectedPatchId(patch.id);
                      }}
                      compact
                    />
                  </div>
                  {allPatches.length > 0 ? (
                    <div className="patch-grid">
                      {allPatches.map((patch) => (
                        <button
                          key={patch.id}
                          type="button"
                          className={`patch-card patch-card--interactive ${
                            patch.id === selectedPatchId ? 'patch-card--selected' : ''
                          }`}
                          onClick={() => {
                            inkAudio.play('brush');
                            setSelectedPatchId(patch.id);
                          }}
                          onMouseEnter={() => setSelectedPatchId(patch.id)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: '0.86rem' }}>
                            <InkSymbol id={patch.motif} size={15} />
                            <span>{patch.name}</span>
                          </div>
                          <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--ink-mid)', lineHeight: 1.5 }}>
                            {patch.description}
                          </p>
                          <div style={{ fontSize: '0.7rem', color: 'var(--ink-pale)' }}>
                            {patch.earnedFrom}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="ink-frame--soft" style={{ padding: 20, fontSize: '0.84rem', color: 'var(--ink-pale)', lineHeight: 1.75 }}>
                      目前斗篷尚無補丁。於旅途事件、市集或營地夜話收穫的每一塊補丁，皆會一針一線縫在這件舊斗篷上。
                    </div>
                  )}
                </div>
              </div>

              <hr className="ink-divider" />

              <div>
                <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', letterSpacing: '0.12em' }}>
                  歷輪失落殘影（空白獸之源）
                </h3>
                {state.meta.previousFadedEchoes.length > 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 10 }}>
                    {state.meta.previousFadedEchoes.map((echo, idx) => (
                      <div key={`${echo.travelerId}-${idx}`} className="ink-frame--soft" style={{ padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'center' }}>
                        <FadingPortrait
                          travelerId={echo.travelerId}
                          ink={0}
                          maxInk={30}
                          size="xs"
                          reducedMotion={reducedMotion}
                          showStageSeal={false}
                        />
                        <div style={{ fontSize: '0.8rem' }}>
                          <div style={{ fontWeight: 700 }}>{echo.name}（第 {echo.cycleLost} 輪・第 {echo.actLost} 幕）</div>
                          <div style={{ color: 'var(--ink-pale)', fontStyle: 'italic', marginTop: 2 }}>
                            「{echo.lastWords}」
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.84rem', color: 'var(--ink-pale)' }}>
                    尚無旅人歸白失落。若小隊墨盡，其輪廓將於下一輪化為徘徊荒原的空白獸。
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: 4 ENDINGS */}
          {tab === 'endings' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: '0.86rem', color: 'var(--ink-mid)' }}>
                已見證終局：<strong>{state.meta.unlockedEndings.length} / 4</strong>
              </div>
              <div className="codex-endings-grid">
                {ENDING_ORDER.map((eid) => {
                  const def = ENDINGS[eid];
                  if (!def) return null;
                  const unlocked = state.meta.unlockedEndings.includes(eid);
                  const isGold = unlocked && def.colorEvent === 'gold_return';
                  const isGreen = unlocked && def.colorEvent === 'green_sprout';

                  return (
                    <div
                      key={eid}
                      className={`codex-ending-card ${
                        unlocked ? 'codex-ending-card--unlocked' : ''
                      } ${isGold ? 'codex-ending-card--gold' : ''} ${
                        isGreen ? 'codex-ending-card--green' : ''
                      }`}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: '1.04rem', letterSpacing: '0.1em' }}>
                          {unlocked ? def.title : '未見之終局'}
                        </strong>
                        <span
                          className={`seal-stamp ${
                            isGold
                              ? 'seal-stamp--gold'
                              : isGreen
                                ? 'seal-stamp--green'
                                : unlocked
                                  ? 'seal-stamp--inverted'
                                  : 'seal-stamp--pale'
                          }`}
                        >
                          {unlocked ? '已見證' : '未解鎖'}
                        </span>
                      </div>

                      {unlocked ? (
                        <>
                          <div style={{ fontSize: '0.8rem', color: 'var(--ink-pale)' }}>{def.subtitle}</div>
                          <div style={{ fontSize: '0.84rem', fontStyle: 'italic', color: 'var(--ink-mid)' }}>
                            「{def.epigraph}」
                          </div>
                          <div style={{ fontSize: '0.82rem', lineHeight: 1.65, color: 'var(--ink)' }}>
                            {def.epilogueSummary}
                          </div>
                        </>
                      ) : (
                        <div style={{ fontSize: '0.82rem', color: 'var(--ink-pale)', lineHeight: 1.65 }}>
                          線索：{def.unlockHint}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: JOURNEY CHRONICLE (行旅手記) */}
          {tab === 'chronicle' && (
            <div>
              <div className="chronicle-toolbar">
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.02rem', letterSpacing: '0.12em' }}>
                    行旅手記（第 {state.meta.cycleNumber} 輪墨途紀事）
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-pale)', marginTop: 2 }}>
                    依時序紀錄本輪每一步抉擇、歸還的名字、同行夥伴與白境遭遇（最新置頂）
                  </div>
                </div>

                <div className="chronicle-filter-row" role="group" aria-label="篩選手記類別">
                  {(['all', 'return', 'recruit', 'event', 'combat', 'camp', 'travel'] as const).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`camp-tab ${chronicleFilter === cat ? 'camp-tab--active' : ''}`}
                        style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                        onClick={() => {
                          inkAudio.play('brush');
                          setChronicleFilter(cat);
                        }}
                      >
                        {CHRONICLE_CATEGORY_LABELS[cat]}
                      </button>
                    )
                  )}
                </div>
              </div>

              {filteredChronicle.length > 0 ? (
                <div className="chronicle-timeline">
                  {filteredChronicle.map((entry) => {
                    const actNumeral = STORY_ACTS[entry.act]?.numeral ?? String(entry.act);
                    return (
                      <article
                        key={entry.id}
                        className={`chronicle-entry ${
                          entry.sacredGold
                            ? 'chronicle-entry--gold'
                            : entry.sacredGreen
                              ? 'chronicle-entry--green'
                              : ''
                        }`}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                            <span
                              className={`seal-stamp ${
                                entry.sacredGold
                                  ? 'seal-stamp--gold'
                                  : entry.sacredGreen
                                    ? 'seal-stamp--green'
                                    : ''
                              }`}
                              style={{ fontSize: '0.68rem', padding: '1px 6px' }}
                            >
                              {CHRONICLE_CATEGORY_LABELS[entry.category] ?? '記行'}
                            </span>
                            <strong style={{ fontSize: '0.92rem', color: 'var(--ink-deep)' }}>
                              {entry.title}
                            </strong>
                          </div>
                          <span style={{ fontFamily: 'var(--font-sans)', fontSize: '0.72rem', color: 'var(--ink-pale)' }}>
                            第{actNumeral}幕 · 第 {entry.day} 日
                          </span>
                        </div>
                        <div style={{ fontSize: '0.82rem', lineHeight: 1.65, color: 'var(--ink-mid)' }}>
                          {entry.detail}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="ink-frame--soft" style={{ padding: 26, textAlign: 'center', color: 'var(--ink-pale)', fontSize: '0.86rem', lineHeight: 1.8 }}>
                  {state.journeyLog && state.journeyLog.length > 0
                    ? '此類別尚無手記紀錄，請切換至「全部」瀏覽完整行旅軌跡。'
                    : '手記尚白。踏出起點驛站後，每處踏足之地、歸還之名與夜話抉擇，皆將自動落筆於此卷。'}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: IN-WORLD RULES & LORE */}
          {tab === 'rules' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="ink-frame--soft" style={{ padding: '14px 18px' }}>
                <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 6, letterSpacing: '0.1em' }}>
                  褪色五階（墨量即生命、亦即貨幣與施法之源）
                </div>
                <div className="fading-scale-strip">
                  {FADING_STAGES.map((st, idx) => (
                    <div
                      key={st}
                      className="fading-scale-cell"
                      style={{ opacity: Math.max(0.45, 1 - idx * 0.13) }}
                    >
                      <div className="seal-stamp seal-stamp--sq" style={{ margin: '0 auto 4px' }}>
                        {FADING_STAGE_META[st].char}
                      </div>
                      <div style={{ fontWeight: 700 }}>{FADING_STAGE_META[st].name}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--ink-pale)', marginTop: 2 }}>
                        {FADING_STAGE_META[st].summary}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="codex-rules-grid">
                <div className="codex-rule-card">
                  <strong>墨量三合一</strong>
                  <span style={{ fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--ink-mid)' }}>
                    趕路、市集交易與施放技能皆須消耗墨量。每次揮墨皆讓旅人漸淡；營地補墨即是療傷。
                  </span>
                </div>
                <div className="codex-rule-card">
                  <strong>鈴聲、燈火與度化</strong>
                  <span style={{ fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--ink-mid)' }}>
                    「鈴」的銅鈴能震懾空白獸；「燈」燃墨可照顯地圖上的「未寫之處」與隱形之敵；面對空白獸時，你亦可選擇「餵墨度化」，喚回牠曾遺忘的名字。
                  </span>
                </div>
                <div className="codex-rule-card">
                  <strong>操作捷徑</strong>
                  <span style={{ fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--ink-mid)' }}>
                    數字鍵 <span className="ink-kbd">1</span>–<span className="ink-kbd">4</span> 選技或抉擇 ·{' '}
                    <span className="ink-kbd">N</span> 拆閱無名之信 ·{' '}
                    <span className="ink-kbd">L</span> 燃燈照顯 ·{' '}
                    <span className="ink-kbd">Enter</span> 推進對話 ·{' '}
                    <span className="ink-kbd">Esc</span> 闔卷返回。
                  </span>
                </div>

                {CODEX_LORE_ENTRIES.map((entry) => (
                  <div key={entry.id} className="codex-rule-card">
                    <strong>{entry.title}</strong>
                    <span style={{ fontSize: '0.82rem', lineHeight: 1.7, color: 'var(--ink-mid)' }}>
                      {entry.body}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: INK SETTINGS & SAVE EXPORT/IMPORT (墨卷設定) */}
          {tab === 'settings' && (
            <div className="settings-grid">
              {/* Audio, Text Speed & Accessibility */}
              <section className="settings-card" aria-label="聲律與書卷顯示設定">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', letterSpacing: '0.12em' }}>
                    聲律與書卷偏好
                  </h3>
                  <span className="seal-stamp">自動儲存</span>
                </div>

                {/* BGM Volume */}
                <div className="settings-row">
                  <div className="settings-row-head">
                    <label htmlFor="ink-bgm-volume">背景五聲古琴／荒原氛圍（BGM）</label>
                    <span style={{ fontFamily: 'var(--font-sans)' }}>
                      {Math.round((settings?.bgmVolume ?? 0.65) * 100)}%
                    </span>
                  </div>
                  <input
                    id="ink-bgm-volume"
                    type="range"
                    className="ink-range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round((settings?.bgmVolume ?? 0.65) * 100)}
                    onChange={(e) => {
                      const val = Number(e.target.value) / 100;
                      inkAudio.unlock();
                      inkAudio.setBgmVolume?.(val);
                      onUpdateSettings?.({ bgmVolume: val });
                    }}
                  />
                </div>

                {/* SFX Volume */}
                <div className="settings-row">
                  <div className="settings-row-head">
                    <label htmlFor="ink-sfx-volume">銅鈴、燈火與筆墨音效（SFX）</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontFamily: 'var(--font-sans)' }}>
                        {Math.round((settings?.sfxVolume ?? 0.85) * 100)}%
                      </span>
                      <button
                        type="button"
                        className="ink-btn ink-btn--ghost ink-btn--sm"
                        style={{ padding: '2px 8px', fontSize: '0.74rem' }}
                        onClick={() => {
                          inkAudio.unlock();
                          inkAudio.play('bell');
                        }}
                      >
                        <span>試鈴</span>
                      </button>
                    </div>
                  </div>
                  <input
                    id="ink-sfx-volume"
                    type="range"
                    className="ink-range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round((settings?.sfxVolume ?? 0.85) * 100)}
                    onChange={(e) => {
                      const val = Number(e.target.value) / 100;
                      inkAudio.unlock();
                      inkAudio.setSfxVolume?.(val);
                      onUpdateSettings?.({ sfxVolume: val });
                    }}
                  />
                </div>

                {/* Typewriter Text Speed */}
                <div className="settings-row">
                  <div className="settings-row-head">
                    <span>文字顯現流速</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--ink-pale)' }}>
                      影響序章、幕間題記、事件書頁與結局
                    </span>
                  </div>
                  <div className="ink-segment-group" role="radiogroup" aria-label="文字顯現流速">
                    {TEXT_SPEED_OPTIONS.map((opt) => {
                      const isActive = (settings?.textSpeed ?? 'normal') === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={isActive}
                          className={`ink-segment-btn ${isActive ? 'ink-segment-btn--active' : ''}`}
                          onClick={() => {
                            inkAudio.play('brush');
                            onUpdateSettings?.({ textSpeed: opt.value });
                          }}
                        >
                          <div>{opt.label}</div>
                          <div style={{ fontSize: '0.68rem', opacity: 0.78 }}>{opt.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reduced Motion */}
                <div className="settings-row">
                  <div className="settings-row-head">
                    <span>減少動態效果（護眼靜墨模式）</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={reducedMotion}
                      className={`ink-btn ink-btn--sm ${reducedMotion ? 'ink-btn--primary' : ''}`}
                      onClick={() => {
                        const next = !reducedMotion;
                        inkAudio.play('brush');
                        document.documentElement.dataset.reducedMotion = String(next);
                        onUpdateSettings?.({ reducedMotion: next });
                      }}
                    >
                      <span>{reducedMotion ? '已啟用' : '已關閉'}</span>
                    </button>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--ink-pale)', lineHeight: 1.55 }}>
                    啟用後將停用畫面微震、墨暈轉場與殘輪顫動，並讓敘事段落即時顯現。
                  </div>
                </div>
              </section>

              {/* Save Export / Import JSON */}
              <section className="settings-card" aria-label="墨卷存檔匯出與匯入">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: '1rem', letterSpacing: '0.12em' }}>
                    墨卷存檔備份（JSON）
                  </h3>
                  <span className="seal-stamp seal-stamp--pale">
                    第 {state.meta.cycleNumber} 輪
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.65, color: 'var(--ink-mid)' }}>
                  可將目前輪迴進度、已歸還之名、已解鎖終局與現行旅途匯出為 JSON 檔案備份，或於其他裝置貼上／上傳匯入。
                </p>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="ink-btn ink-btn--primary ink-btn--sm"
                    onClick={handleExportSave}
                  >
                    <InkSymbol id="scroll" size={14} />
                    <span>匯出墨卷存檔 JSON</span>
                  </button>

                  <button
                    type="button"
                    className="ink-btn ink-btn--sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <InkSymbol id="envelope" size={14} />
                    <span>選取 JSON 檔案匯入</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    style={{ display: 'none' }}
                    onChange={handleImportFile}
                  />
                </div>

                <div className="settings-row">
                  <label htmlFor="ink-save-json-input" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                    存檔 JSON 檢視／貼上區
                  </label>
                  <textarea
                    id="ink-save-json-input"
                    className="settings-textarea"
                    placeholder="點擊「匯出墨卷存檔 JSON」將顯示於此；或貼上已備份的 JSON 後點擊「匯入墨卷存檔 JSON」。"
                    value={saveJsonText}
                    onChange={(e) => setSaveJsonText(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="ink-btn ink-btn--sm"
                    onClick={() => handleImportSaveText(saveJsonText)}
                  >
                    <span>匯入墨卷存檔 JSON</span>
                  </button>
                </div>

                {saveFeedback && (
                  <div
                    className="save-feedback-box anim-fade-in"
                    role="status"
                    aria-live="polite"
                    style={{
                      borderStyle: saveFeedback.ok ? 'solid' : 'dashed',
                    }}
                  >
                    <strong>{saveFeedback.ok ? '墨卷同步：' : '校驗提示：'}</strong>
                    {saveFeedback.text}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CodexModal;
