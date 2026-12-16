# Ink Animal Traveler — 黑墨小動物旅人風格（sref 1189221747）

## Use it when

- Felix 要生成這種風格的圖：黑墨白底、單隻小動物旅人、破斗篷、長杖、大量留白。
- Felix 說「sref 1189221747」「黑墨小動物」「墨水旅人風」或貼同風格的圖要照著做。
- 要寫 Midjourney 或其他文生圖模型的提示詞來復刻這個風格時，直接套下面的模板。

## Source and credit

- 風格來源：@sergeantsref（Sgt Sref，專門探索 Midjourney Style References 的帳號）2026-12-15 的貼文，Midjourney `--sref 1189221747`，共 19 張樣本圖（896×1344 直式）。
- 蒸餾方式：2026-12-16 用 Colab L4 跑 Qwen3-VL-8B-Instruct 分析 8 張代表圖，產出原文存 `references/qwen-distillation.md`；本檔在 Qwen 產出基礎上經人工對照原圖校正（校正處已標明）。
- 8 張代表圖存 `references/`，19 張全圖在 `~/workspace/sref-1189221747/`。

## Style spec（Qwen 蒸餾＋人工校正）

一句話定義：粗獷手繪的黑白奇幻角色插畫，簡潔有力的線條加高對比，童趣與神秘感混合。

### 媒材與筆觸

- 線條粗、強烈手繪／雕刻感，邊緣常有斷裂、毛刺、墨跡不均，不是光滑機械線。
- 墨色極端二分：近乎實心黑的塊面 vs 紙的白。中間層次靠排線密度，不靠平滑漸變，也幾乎不用灰階水洗。
- 毛髮、服裝褶皺處有明顯乾筆／飛白，粗糙原始。
- 排線是短促隨意的點狀或短線，方向不一，用於毛髮、衣紋、陰影。

### 色彩與明暗

- 只有黑、白，灰僅由排線密度形成。
- 背景純白或極淺灰白，無紋理無雜色。白佔畫面約八成以上（人工校正：Qwen 未給比例，依原圖估）。

### 構圖

- 直式 2:3（896×1344）。（人工校正：Qwen 誤判為 1:1，模板已改 `--ar 2:3`。）
- 單一角色置於畫面中段，角色高度只佔畫面約 35–45%，上下留白極大，空曠孤寂。（人工校正：Qwen 一度寫「幾乎填滿中央」，與原圖不符。）
- 平視或略仰視，全身或近全身，站立／行走／靜止，動作簡潔。
- 地面只有幾筆水平短線加稀疏草叢示意，無真實光影、無投影塊面，頂多腳下幾筆重量感。

### 角色設計規律

- 動物擬人化：兔、氂牛、羊、貓、狼、狗、熊貓等，保留物種特徵（長耳、彎角、尖耳、吻部）。
- 頭大身小，Q 版卡通比例，但不賣萌過頭。
- 眼睛簡潔：多為實心黑圓點或橢圓，偶有半閉眼（貓）、黑臉上兩點白眼（角獸）。（人工校正：不是「大眼加高光」的日系畫法。）
- 服裝：破斗篷、長袍、披風，有破洞、縫補、不規則下擺，流浪／戰鬥經歷感；偶有斜背包、背包捲毯。
- 道具：多數角色手持高過頭的長杖／棍，杖頭有燈籠、骷髏、羽毛、鈴鐺等小裝飾，是身份象徵；但不是每隻都有（氂牛是斜背包、狗無道具），可依角色取捨。

### 氛圍與題材

- 童真＋奇幻＋冒險＋孤獨＋神秘。可愛外表下暗示艱辛經歷或特殊使命。
- 題材：奇幻冒險者、流浪旅人、神職／法師。適合遊戲、漫畫、貼紙、插畫收藏。

### 必須有／絕對不能有

必須有：黑白高對比單色調、粗獷手繪線條、純白或極淺灰背景、單一動物擬人角色、簡化地面短線、簡潔圓點眼睛、大量留白。
絕對不能有：彩色、漸變、光滑機械線、複雜背景或環境、多角色、寫實細節、3D 渲染感、文字／logo／浮水印、過度動態姿勢。

## Prompt templates

### Midjourney 版

```
<subject: a small anthropomorphic [animal] traveler>, black ink illustration on plain white background, rough hand-drawn linework, dry-brush texture, bold black masses vs white negative space, chibi proportions, simple solid black dot eyes, tattered cloak with patches, holding a tall wooden staff, minimal ground line with sparse grass tufts, huge empty margins, cute yet melancholic dark-fantasy storybook mood --sref 1189221747 --ar 2:3 --style raw
```

換主體時只改 `<subject>` 與道具／服裝細節，其餘不動。`--sw`（style weight）預設即可，想更貼原風格可加 `--sw 200`–`400`；`--v` 用當下最新版，不必鎖版號。

### 通用文生圖版（英文完整描述）

```
A minimalist black ink drawing on plain white paper: a single small anthropomorphic [animal] traveler standing in the middle of the frame, occupying only about 40% of the image height with vast empty white margins above and below. Rough, expressive hand-drawn linework with dry-brush texture and broken, uneven ink edges; solid black masses against white negative space, no gray wash, no color. Chibi proportions with a large head, simple solid black dot eyes, wearing a tattered patched cloak, holding a tall wooden staff. Ground suggested by a few short horizontal strokes and sparse grass tufts, no background, no shadows. Cute yet melancholic dark-fantasy storybook mood, indie game concept art.
```

### 負面提示詞

```
color, gradient, gray wash, smooth clean lines, vector art, anime, photorealistic, 3D render, detailed background, scenery, multiple characters, crowd, text, logo, watermark, signature
```

（人工校正：Qwen 原版負面詞含 `shading, shadows, texture, cartoonish`，會誤殺墨的質感與 Q 版比例，已移除。）

## Examples（Qwen 產出，參數已校正）

- 鳥：`a small bird-like creature with large round eyes, holding a staff topped with a feather, wearing a patched cloak` ＋ Midjourney 模板後半段。
- 龍：`a small dragon-like creature, holding a staff with a small orb, wearing a tattered robe` ＋ 模板後半段。（原版寫 glowing orb——黑白風格裡「發光」易引出彩色光暈，改 plain orb。）
- 狐狸：`a fox-like creature, holding a staff with a bell, wearing a fur-lined cloak` ＋ 模板後半段。

## Verify before delivering

- 生成後對照 `references/` 樣本檢查：是否純黑白、角色是否只佔中段約四成高、眼睛是否圓點、線條是否粗糙乾筆、背景是否全白無景。
- 出現彩色、灰階水洗、角色填滿畫面、背景有景物，任一項即不合格，調整提示詞重生。
