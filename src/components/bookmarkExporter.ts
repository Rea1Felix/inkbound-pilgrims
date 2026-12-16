import { EndingDefinition, GameState } from '../types/game';
import { TRAVELER_LIST, TRAVELERS } from '../data';

const BOOKMARK_WIDTH = 900;
const BOOKMARK_HEIGHT = 1600;

// Strict Monochrome + Sacred Gold/Green Palette ONLY
const PALETTE = {
  paper: '#faf8f3',
  paperWarm: '#f4f1ea',
  paperWash: '#eae5da',
  inkDeep: '#111111',
  ink: '#1e1d1b',
  inkMid: '#3f3d39',
  inkPale: '#6d6960',
  inkFaint: '#9b958b',
  inkHairline: '#d4cfc4',
  sacredGold: '#d4a238',
  sacredGoldDeep: '#966b14',
  sacredGreen: '#3b7a4c',
  sacredGreenDeep: '#255232',
} as const;

const SERIF_FONT =
  '"Noto Serif TC", "Songti TC", "PMingLiU", "Noto Serif CJK TC", Georgia, serif';
const SANS_FONT =
  '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';

function toCycleNumeral(n: number): string {
  const numerals = ['', '壹', '貳', '參', '肆', '伍', '陸', '柒', '捌', '玖', '拾'];
  if (n >= 1 && n < numerals.length) return `第 ${numerals[n]} 輪`;
  return `第 ${n} 輪`;
}

function wrapCjkLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const lines: string[] = [];
  let current = '';
  for (const ch of text) {
    if (ch === '\n') {
      if (current) lines.push(current);
      current = '';
      continue;
    }
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current);
      current = ch;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawInkWashHills(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  // Distant pale wash ridge
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, height - 220);
  ctx.bezierCurveTo(width * 0.24, height - 305, width * 0.56, height - 210, width, height - 275);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = 'rgba(17, 17, 17, 0.045)';
  ctx.fill();

  // Closer sumi contour stroke
  ctx.beginPath();
  ctx.moveTo(0, height - 155);
  ctx.bezierCurveTo(width * 0.3, height - 210, width * 0.68, height - 125, width, height - 185);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fillStyle = 'rgba(17, 17, 17, 0.06)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(46, height - 158);
  ctx.bezierCurveTo(width * 0.3, height - 208, width * 0.68, height - 128, width - 46, height - 184);
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.2)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawSacredEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ending: EndingDefinition
): void {
  const isGold = ending.colorEvent === 'gold_return';
  const isGreen = ending.colorEvent === 'green_sprout';
  const stroke = isGold
    ? PALETTE.sacredGoldDeep
    : isGreen
      ? PALETTE.sacredGreenDeep
      : PALETTE.inkDeep;
  const accent = isGold
    ? PALETTE.sacredGold
    : isGreen
      ? PALETTE.sacredGreen
      : PALETTE.inkMid;

  ctx.save();

  // Soft ceremonial halo (only Gold/Green or faint ink ring)
  if (isGold || isGreen) {
    const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 110);
    grad.addColorStop(
      0,
      isGold ? 'rgba(212, 162, 56, 0.22)' : 'rgba(59, 122, 76, 0.20)'
    );
    grad.addColorStop(1, 'rgba(250, 248, 243, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer woodblock circle
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 68, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isGold
    ? 'rgba(212, 162, 56, 0.45)'
    : isGreen
      ? 'rgba(59, 122, 76, 0.45)'
      : 'rgba(17, 17, 17, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 58, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = stroke;
  ctx.fillStyle = accent;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isGreen) {
    // Sacred Sprout rising from blank paper
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 28);
    ctx.quadraticCurveTo(cx, cy + 22, cx + 28, cy + 28);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy + 24);
    ctx.quadraticCurveTo(cx - 2, cy - 2, cx + 1, cy - 26);
    ctx.stroke();

    // Left leaf
    ctx.beginPath();
    ctx.moveTo(cx - 1, cy + 2);
    ctx.bezierCurveTo(cx - 26, cy - 4, cx - 30, cy - 26, cx - 4, cy - 18);
    ctx.bezierCurveTo(cx - 10, cy - 6, cx - 5, cy - 1, cx - 1, cy + 2);
    ctx.fill();
    ctx.stroke();

    // Right leaf
    ctx.beginPath();
    ctx.moveTo(cx + 1, cy - 8);
    ctx.bezierCurveTo(cx + 26, cy - 16, cx + 28, cy - 34, cx + 4, cy - 25);
    ctx.bezierCurveTo(cx + 9, cy - 16, cx + 5, cy - 11, cx + 1, cy - 8);
    ctx.fill();
    ctx.stroke();
  } else if (isGold) {
    // Sacred Bell & Golden Well Ripples
    ctx.beginPath();
    ctx.ellipse(cx, cy + 20, 32, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 8);
    ctx.bezierCurveTo(cx - 16, cy - 18, cx - 8, cy - 28, cx, cy - 28);
    ctx.bezierCurveTo(cx + 8, cy - 28, cx + 16, cy - 18, cx + 18, cy + 8);
    ctx.closePath();
    ctx.fillStyle = 'rgba(212, 162, 56, 0.24)';
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy + 12, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = stroke;
    ctx.fill();
  } else {
    // Monochrome Ink Well / Faded Horizon Circle
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 30, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 16, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.quadraticCurveTo(cx + 10, cy - 10, cx, cy - 2);
    ctx.quadraticCurveTo(cx - 10, cy - 10, cx, cy - 26);
    ctx.fill();
  }

  ctx.restore();
}

export function renderBookmarkToCanvas(
  state: GameState,
  ending: EndingDefinition
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = BOOKMARK_WIDTH;
  canvas.height = BOOKMARK_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const isGold = ending.colorEvent === 'gold_return';
  const isGreen = ending.colorEvent === 'green_sprout';

  // 1. Warm Xuan Rice Paper Base
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, BOOKMARK_WIDTH, BOOKMARK_HEIGHT);

  // Subtle paper-fiber horizontal grain lines (pure monochrome)
  ctx.save();
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.024)';
  ctx.lineWidth = 1;
  for (let y = 18; y < BOOKMARK_HEIGHT; y += 22) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(BOOKMARK_WIDTH - 24, y + ((y % 44 === 0) ? 1.5 : -1.5));
    ctx.stroke();
  }
  ctx.restore();

  // Bottom ink-wash landscape silhouette
  drawInkWashHills(ctx, BOOKMARK_WIDTH, BOOKMARK_HEIGHT);

  // 2. Woodblock Double Frame
  ctx.strokeStyle = isGold
    ? PALETTE.sacredGold
    : isGreen
      ? PALETTE.sacredGreen
      : PALETTE.inkDeep;
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, BOOKMARK_WIDTH - 80, BOOKMARK_HEIGHT - 80);

  ctx.strokeStyle = 'rgba(17, 17, 17, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(54, 54, BOOKMARK_WIDTH - 108, BOOKMARK_HEIGHT - 108);

  // Bookmark top ribbon perforation eyelet
  ctx.save();
  ctx.beginPath();
  ctx.arc(BOOKMARK_WIDTH / 2, 92, 14, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.paperWarm;
  ctx.fill();
  ctx.strokeStyle = PALETTE.inkMid;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // 3. Top Header Calligraphy
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.inkPale;
  ctx.font = `500 20px ${SERIF_FONT}`;
  ctx.fillText('INKBOUND PILGRIMS · 白境行旅書籤', BOOKMARK_WIDTH / 2, 152);

  ctx.fillStyle = PALETTE.inkDeep;
  ctx.font = `900 54px ${SERIF_FONT}`;
  ctx.fillText('墨途：白境旅人', BOOKMARK_WIDTH / 2, 224);

  // Cycle & Act subtitle pill
  const displayCycle = Math.max(1, state.meta.cycleNumber - (state.screen === 'ending' && state.meta.cycleNumber > 1 ? 1 : 0));
  const metaLine = `${toCycleNumeral(displayCycle)} · 行旅 ${state.day} 日 · 終局見證 ${state.meta.unlockedEndings.length} / 4`;
  ctx.fillStyle = PALETTE.inkMid;
  ctx.font = `500 22px ${SANS_FONT}`;
  ctx.fillText(metaLine, BOOKMARK_WIDTH / 2, 268);

  // Brush divider
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(160, 298);
  ctx.lineTo(BOOKMARK_WIDTH - 160, 298);
  ctx.stroke();

  // 4. Sacred / Monochrome Ending Emblem
  drawSacredEmblem(ctx, BOOKMARK_WIDTH / 2, 412, ending);

  // Ending Seal Stamp
  const sealText = isGold
    ? '金色一瞬 · 歸還之終'
    : isGreen
      ? '白紙生綠 · 陪伴之終'
      : ending.id === 'cult'
        ? '淡色安息 · 教團之終'
        : '墨盡歸白 · 輪迴之終';

  ctx.font = `700 20px ${SERIF_FONT}`;
  const sealW = Math.max(220, ctx.measureText(sealText).width + 44);
  ctx.fillStyle = isGold
    ? 'rgba(212, 162, 56, 0.14)'
    : isGreen
      ? 'rgba(59, 122, 76, 0.12)'
      : PALETTE.inkDeep;
  ctx.fillRect(BOOKMARK_WIDTH / 2 - sealW / 2, 504, sealW, 40);
  ctx.strokeStyle = isGold
    ? PALETTE.sacredGold
    : isGreen
      ? PALETTE.sacredGreen
      : PALETTE.inkDeep;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(BOOKMARK_WIDTH / 2 - sealW / 2, 504, sealW, 40);

  ctx.fillStyle = isGold
    ? PALETTE.sacredGoldDeep
    : isGreen
      ? PALETTE.sacredGreenDeep
      : PALETTE.paper;
  ctx.fillText(sealText, BOOKMARK_WIDTH / 2, 531);

  // Ending Title & Subtitle
  ctx.fillStyle = PALETTE.inkDeep;
  ctx.font = `900 46px ${SERIF_FONT}`;
  ctx.fillText(ending.title, BOOKMARK_WIDTH / 2, 608);

  ctx.fillStyle = PALETTE.inkPale;
  ctx.font = `500 22px ${SERIF_FONT}`;
  ctx.fillText(ending.subtitle, BOOKMARK_WIDTH / 2, 648);

  // 5. Poetic Epigraph Quote Box
  ctx.fillStyle = PALETTE.paperWarm;
  ctx.fillRect(104, 682, BOOKMARK_WIDTH - 208, 134);
  ctx.strokeStyle = PALETTE.inkHairline;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(104, 682, BOOKMARK_WIDTH - 208, 134);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = `italic 25px ${SERIF_FONT}`;
  const epigraphLines = wrapCjkLines(ctx, `「${ending.epigraph}」`, BOOKMARK_WIDTH - 268).slice(0, 3);
  const epigraphStartY = 748 - ((epigraphLines.length - 1) * 36) / 2;
  epigraphLines.forEach((line, idx) => {
    ctx.fillText(line, BOOKMARK_WIDTH / 2, epigraphStartY + idx * 38);
  });

  // 6. Journey Stats Grid (2 rows x 3 cols)
  const uniquePatchCount = new Set([
    ...state.runStats.patchesEarnedThisRun.map((p) => p.id),
    ...Object.values(state.travelers).flatMap((t) => t.cloakPatches.map((p) => p.id)),
  ]).size;

  const stats: Array<{ label: string; value: string }> = [
    { label: '行旅日數', value: `${state.day} 日` },
    { label: '踏足節點', value: `${state.runStats.nodesVisited} 處` },
    { label: '以墨度化', value: `${state.runStats.beastsPacified} 隻` },
    { label: '照顯秘徑', value: `${state.runStats.hiddenNodesLit} 處` },
    { label: '斗篷補丁', value: `${uniquePatchCount} 塊` },
    { label: '歸還之名', value: `${state.meta.returnedNames.length} 名` },
  ];

  const gridLeft = 104;
  const gridWidth = BOOKMARK_WIDTH - 208;
  const colGap = 16;
  const rowGap = 16;
  const cellW = (gridWidth - colGap * 2) / 3;
  const cellH = 88;
  const gridTop = 846;

  stats.forEach((item, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = gridLeft + col * (cellW + colGap);
    const y = gridTop + row * (cellH + rowGap);

    ctx.fillStyle = PALETTE.paper;
    ctx.fillRect(x, y, cellW, cellH);
    ctx.strokeStyle = PALETTE.inkHairline;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y, cellW, cellH);

    ctx.fillStyle = PALETTE.inkDeep;
    ctx.font = `800 28px ${SERIF_FONT}`;
    ctx.fillText(item.value, x + cellW / 2, y + 42);

    ctx.fillStyle = PALETTE.inkPale;
    ctx.font = `500 17px ${SANS_FONT}`;
    ctx.fillText(item.label, x + cellW / 2, y + 70);
  });

  // 7. Recruited Companions Line
  const companions = TRAVELER_LIST.filter((d) => state.travelers[d.id]?.recruited).map(
    (d) => d.name
  );
  const companionText =
    companions.length > 0
      ? `同行旅人：${companions.join(' ・ ')}`
      : `同行旅人：${state.activePartyIds.map((id) => TRAVELERS[id]?.name).filter(Boolean).join(' ・ ')}`;

  ctx.fillStyle = PALETTE.inkMid;
  ctx.font = `600 22px ${SERIF_FONT}`;
  ctx.fillText(companionText, BOOKMARK_WIDTH / 2, 1084);

  // 8. Returned Names Memorial Seals (Sacred Gold if returned)
  ctx.fillStyle = PALETTE.inkDeep;
  ctx.font = `700 21px ${SERIF_FONT}`;
  ctx.fillText('── 源頭之井永存名冊 ──', BOOKMARK_WIDTH / 2, 1142);

  const displayNames = state.meta.returnedNames.slice(0, 8);
  if (displayNames.length > 0) {
    ctx.font = `700 20px ${SERIF_FONT}`;
    const pillPadX = 20;
    const pillH = 42;
    const rowMaxW = BOOKMARK_WIDTH - 192;

    // Group pills into balanced centered rows
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentRowW = 0;
    for (const name of displayNames) {
      const w = ctx.measureText(name).width + pillPadX * 2;
      if (currentRow.length > 0 && currentRowW + 12 + w > rowMaxW) {
        rows.push(currentRow);
        currentRow = [name];
        currentRowW = w;
      } else {
        currentRow.push(name);
        currentRowW += (currentRow.length > 1 ? 12 : 0) + w;
      }
    }
    if (currentRow.length > 0) rows.push(currentRow);

    rows.slice(0, 3).forEach((row, rIdx) => {
      const widths = row.map((name) => ctx.measureText(name).width + pillPadX * 2);
      const totalW = widths.reduce((a, b) => a + b, 0) + (row.length - 1) * 12;
      let cursorX = (BOOKMARK_WIDTH - totalW) / 2;
      const y = 1170 + rIdx * 54;

      row.forEach((name, idx) => {
        const w = widths[idx];
        ctx.fillStyle = 'rgba(212, 162, 56, 0.14)';
        ctx.fillRect(cursorX, y, w, pillH);
        ctx.strokeStyle = PALETTE.sacredGold;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(cursorX, y, w, pillH);

        ctx.fillStyle = PALETTE.sacredGoldDeep;
        ctx.fillText(name, cursorX + w / 2, y + 28);
        cursorX += w + 12;
      });
    });

    if (state.meta.returnedNames.length > 8) {
      ctx.fillStyle = PALETTE.inkPale;
      ctx.font = `500 17px ${SANS_FONT}`;
      ctx.fillText(
        `以及其餘 ${state.meta.returnedNames.length - 8} 處永不褪色之名`,
        BOOKMARK_WIDTH / 2,
        1344
      );
    }
  } else {
    ctx.fillStyle = PALETTE.inkPale;
    ctx.font = `500 20px ${SERIF_FONT}`;
    ctx.fillText(
      '此輪尚無歸還之名入井，墨跡仍待下輪旅人尋回。',
      BOOKMARK_WIDTH / 2,
      1210
    );
  }

  // 9. Footer Stamp & Playable URL
  ctx.strokeStyle = 'rgba(17, 17, 17, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(140, 1438);
  ctx.lineTo(BOOKMARK_WIDTH - 140, 1438);
  ctx.stroke();

  const dateStamp = new Date().toISOString().slice(0, 10);
  ctx.fillStyle = PALETTE.inkMid;
  ctx.font = `600 19px ${SERIF_FONT}`;
  ctx.fillText('墨既是血，亦是行資・記住即是永存', BOOKMARK_WIDTH / 2, 1476);

  ctx.fillStyle = PALETTE.inkPale;
  ctx.font = `500 17px ${SANS_FONT}`;
  ctx.fillText(
    `https://rea1felix.github.io/inkbound-pilgrims/  ·  ${dateStamp}`,
    BOOKMARK_WIDTH / 2,
    1512
  );

  return canvas;
}

export interface BookmarkExportResult {
  filename: string;
  dataUrl: string;
  width: number;
  height: number;
}

export async function downloadBookmarkPng(
  state: GameState,
  ending: EndingDefinition
): Promise<BookmarkExportResult> {
  const canvas = renderBookmarkToCanvas(state, ending);
  const filename = `inkbound-pilgrims-${ending.id}-cycle${state.meta.cycleNumber}.png`;
  const dataUrl = canvas.toDataURL('image/png');

  const triggerDownload = (href: string, revokeAfter: boolean) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (revokeAfter) {
      window.setTimeout(() => URL.revokeObjectURL(href), 2000);
    }
  };

  if (typeof canvas.toBlob === 'function') {
    await new Promise<void>((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          triggerDownload(url, true);
        } else {
          triggerDownload(dataUrl, false);
        }
        resolve();
      }, 'image/png');
    });
  } else {
    triggerDownload(dataUrl, false);
  }

  return {
    filename,
    dataUrl,
    width: canvas.width,
    height: canvas.height,
  };
}
