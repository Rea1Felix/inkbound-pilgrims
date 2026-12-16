import React, { useEffect, useState } from 'react';
import {
  CodexModalProps,
  CodexTab,
  EndingId,
  FACTION_META,
  FADING_STAGE_META,
  FadingStage,
  TravelerId,
} from '../types/game';
import { CODEX_LORE_ENTRIES, ENDINGS, TRAVELER_LIST, TRAVELERS } from '../data';
import { FadingPortrait, InkSymbol } from '../visuals';
import { inkAudio } from '../audio/inkAudio';

const ENDING_ORDER: EndingId[] = ['delivery', 'cult', 'companionship', 'faded'];
const FADING_STAGES: FadingStage[] = ['vivid', 'pale', 'missing', 'outline', 'white'];

export const CodexModal: React.FC<CodexModalProps> = ({
  state,
  initialTab,
  onClose,
}) => {
  const [tab, setTab] = useState<CodexTab>(initialTab);
  const [selectedTravelerId, setSelectedTravelerId] = useState<TravelerId>('ling');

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
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem', letterSpacing: '0.14em' }}>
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
                className={`camp-tab ${tab === 'rules' ? 'camp-tab--active' : ''}`}
                onClick={() => switchTab('rules')}
              >
                墨途守則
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

          {/* TAB 2: RETURNED NAMES MEMORIAL & FADED ECHOES */}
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

          {/* TAB 4: IN-WORLD RULES & LORE */}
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
                    <span className="ink-kbd">Enter</span> / <span className="ink-kbd">Space</span> 推進對話 ·{' '}
                    <span className="ink-kbd">Esc</span> 關閉視窗或取消選取。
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
        </div>
      </div>
    </div>
  );
};

export default CodexModal;
