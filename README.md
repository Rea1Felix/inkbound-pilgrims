# 《墨途：白境旅人》 Inkbound Pilgrims

<p align="center">
  <strong>在一張無邊的白紙世界裡，帶著一群小動物旅人，把散落的「墨」——名字、記憶、未送達的信——送回世界盡頭的源頭之井，趕在自己褪色成白之前。</strong>
</p>

<p align="center">
  <em>A hand-inked 2D narrative roguelite journey rendered in stark sumi black ink on warm xuan rice paper, where ink is life, currency, and memory—and only two sacred moments of color exist in the entire world.</em>
</p>

<p align="center">
  <a href="https://rea1felix.github.io/inkbound-pilgrims/"><strong>▶ 立即線上遊玩 Play Live on GitHub Pages</strong></a>
  &nbsp;·&nbsp;
  <a href="./docs/STORY_AND_WORLD_BIBLE.md"><strong>世界觀與劇情聖經 Story & World Bible</strong></a>
  &nbsp;·&nbsp;
  <a href="./GAME_DESIGN.md"><strong>遊戲設計書 Game Design</strong></a>
  &nbsp;·&nbsp;
  <a href="./LICENSE"><strong>MIT License</strong></a>
</p>

---

## 實機畫面 Showcase Gallery

| 扉頁長卷 · Title Scroll | 墨途與無名之信 · Ink Road & Nameless Letter |
| :---: | :---: |
| ![扉頁長卷](docs/screenshots/01-title.png) | ![墨途與無名之信](docs/screenshots/02-map-letter.png) |
| **四階段動態褪色戰鬥 · Fading Combat** | **營地實景斗篷補丁 · Stitched Cloak Patches** |
| ![四階段動態褪色戰鬥](docs/screenshots/03-combat-fading.png) | ![營地實景斗篷補丁](docs/screenshots/04-camp-cloak.png) |
| **金色一瞬 · Sacred Gold Return** | **白紙生綠 · Hidden Companionship Ending** |
| ![金色一瞬](docs/screenshots/05-gold-return.png) | ![白紙生綠](docs/screenshots/06-green-ending.png) |

---

## 核心設計支柱 Core Design Pillars

1. **墨量三合一（Three-in-One Ink Economy）**
   墨是白境裡唯一的物質，同時作為旅人的**血量、貨幣、行路補給與技能資源**。點亮燈籠照路、於市集贖回名字，或施放強大術法，都是在燃燒自己的存在。
2. **褪色四階段（Four-Stage Visual Fading）**
   隨角色墨量耗損，立繪會即時從 **濃墨（滿）→ 淡墨（淡）→ 缺顏（缺）→ 殘輪（輪）→ 歸白（白）** 動態轉變；瀕臨遺忘時五官消融，只餘顫抖墨線與兩點微光般的雙眼，並觸發對應褪色囈語與戰術變異。
3. **純黑白留白與唯二色彩事件（Strict Monochrome & Sacred Color Discipline）**
   全作恪守宣紙白底（`#faf8f3`）、手繪黑墨與侘寂留白，僅在兩處情感重錘綻放色彩：
   - **金色一瞬（Gold `#d4a238`）**：將遺忘的名字、記憶與無名之信歸還源頭之井時。
   - **白紙生綠（Green `#3b7a4c`）**：隱藏結局「陪伴結局」中，於廢村種下角行囊裡的那顆種子時。
4. **空白獸度化、無名之信與輪迴閉環（Mercy, Mystery & Roguelite Echoes）**
   面對渴望他人墨跡的空白獸，可憑「鈴聲」呼喚震懾、「燈火」照破隱白，或選擇以自身之墨**餵墨度化**喚回牠們遺失的名字。三幕主線（**第壹幕・無名之信 → 第貳幕・教團與名冊 → 第參幕・井邊**）交織 11 位旅人命運、跨輪迴記憶覺察台詞、個人化終幕後記與 **4 種截然不同的結局**（送達、教團、陪伴、褪色）；上一輪歸白的小隊更將化為下一輪荒原上徘徊的空白獸殘響。
5. **斗篷補丁成長與行旅書籤紀念（Visual Cloak Growth & Keepsake Bookmark）**
   每經歷夜話、度化或抉擇獲得的記憶補丁，都會親手縫在旅人的實景手繪斗篷上；抵達終局後可一鍵繪製 **900×1600 高解析宣紙「行旅書籤 PNG」** 收藏與分享，並支援 JSON 墨卷存檔匯出／匯入。

---

## 旅人羈絆共鳴 Companion Synergies

於營地「行隊編制」中將以下配對旅人同時編入 3 人出戰小隊，即可於戰鬥與旅途中自動觸發共鳴：

| 共鳴名稱 | 旅人配對 | 戰術與行旅效果 |
| --- | --- | --- |
| **救命之鈴** | **鈴 × 影** | 鈴施放鈴類招式後，影下一次攻擊耗墨 `-1` 且傷害 `+30%` |
| **唯耳聽見** | **燈 × 角** | 燈燃燈照亮全場時，角反受鼓舞獲得 `+6` 墨護與下擊強化 |
| **老信使步調** | **鈴 × 忠** | 每戰首回合全隊回墨 `+2`，全路線行路耗墨額外減免 |
| **名冊舊怨** | **咒 × 骸翁** | 施放詛咒與偷墨技能時，額外粉碎敵方護盾並施加破防 |
| **井脈同源** | **圓 × 守** | 圓施放高耗墨爆發技後，守為其凝回部分溢散之墨並疊加護盾 |

---

## 十一位旅人 The Eleven Pilgrims

| 旅人 | 物種／職業 | 標誌與定位 |
| --- | --- | --- |
| **鈴** | 狐狸／信使 | 鈴鐺杖・驅散空白獸、振奮全隊，攜帶一封沒有收件人的無名之信 |
| **羽** | 小鳥／斥候 | 羽毛杖・偵查前方節點危度與事件、高閃避 |
| **燈** | 兔子／持燈人 | 燈籠杖・燃燒身墨照顯「未寫之處」隱藏捷徑，聽得見褪色者低語 |
| **圓** | 小龍／法師 | 圓球杖・墨源血脈，以身墨換取高額爆發 |
| **馱** | 氂牛／行商 | 斜背貨包・市集交易 75 折、堅實護盾與情報來源 |
| **影** | 狼／遊俠 | 素杖兜帽・荒原路線減耗、精準單體斬擊 |
| **咒** | 貓／咒術師 | 月牙杖・教團叛逃者，詛咒並竊取敵方墨量 |
| **角** | 角獸／褪色者 | 僅餘輪廓與雙白眼・免疫褪色懲罰，隱藏「陪伴結局」關鍵旅人 |
| **忠** | 狗／退役信使 | 四十年舊信袋・鈴的師父輩，全地圖行路耗墨減免 |
| **骸翁** | 公羊／祭司 | 骷髏杖・骷髏教團長老，詛咒獻祭與記憶歸屬的對立哲學 |
| **守** | 熊貓／武僧 | 竹杖念珠・三百年守井僧團最後一人，營地補墨加成與守護者 |

> 完整人物誌、四陣營理念、三幕劇情與四結局觸發指南，請參閱 [《墨途：白境旅人》世界觀與劇情聖經](docs/STORY_AND_WORLD_BIBLE.md)。

---

## 操作與快捷鍵 Controls & Shortcuts

全面支援桌面鍵鼠、鍵盤快捷鍵與行動裝置觸控（Desktop / Tablet / Mobile 響應式適配）：

| 畫面 | 快捷鍵 | 功能 |
| --- | --- | --- |
| **扉頁 / 對話 / 事件** | `Enter` / `Space` | 開始／續行、即刻顯字或推進下一段 |
| **全局** | `C` / `M` / `Esc` | 開啟墨途圖鑑（含行旅手記與設定）／靜音切換／關閉視窗或返回 |
| **墨途長卷地圖** | `N` / `L` | 拆閱「無名之信」檢視漸褪筆跡／發動燈的「燃燈照顯」揭示未寫之處 |
| **3v3 墨境戰鬥** | `1` `2` `3` / `4` / `5` / `Tab` | 施放招式（懸停即時預覽傷害與褪色）／餵墨度化／凝墨守神／切換鎖定敵人 |

---

## 專案架構 Architecture

```text
inkbound-pilgrims/
├── .github/workflows/
│   ├── ci.yml                      # Push / PR 自動執行 typecheck、Vitest 與 build
│   └── deploy-pages.yml            # 自動以 VITE_BASE_PATH=/inkbound-pilgrims/ 部署 GitHub Pages
├── docs/
│   ├── STORY_AND_WORLD_BIBLE.md    # 完整世界觀規則、11 旅人人物誌、三幕劇情與四結局攻略
│   └── screenshots/                # 實機精選截圖（01-title.png .. 06-green-ending.png）
├── public/assets/characters/       # 11 位旅人黑墨立繪（01-fox-courier.webp .. 11-dog-courier.webp）
├── vite.config.ts                  # Vite 6 + React 19（支援任意 subpath 部署）
└── src/
    ├── types/game.ts               # 全域型別契約（旅人、羈絆、手記、設定、存檔、視覺與元件）
    ├── data/                       # 敘事內容：11 旅人與結局後記、跨輪迴序章、三幕無名信、事件與夜話
    ├── engine/                     # 核心引擎：分支墨途、3v3 戰鬥與預測、5 組羈絆共鳴、市集營地與 Vitest 測試
    ├── state/gameStore.ts          # 遊戲狀態、行旅手記、localStorage 跨輪迴持久化與 JSON 存檔匯出入
    ├── visuals/                    # 宣紙動態畫布、墨暈轉場、實景斗篷補丁、無名信書法視圖、四階褪色立繪
    ├── audio/inkAudio.ts           # Web Audio 三幕差異化五聲音階背景氛圍與獨立 BGM／SFX 音量控制
    ├── components/                 # 扉頁、序章、墨途長卷、戰鬥、事件、營地市集、結局與書籤 PNG 輸出、圖鑑設定
    └── styles/ink.css              # 宣紙紋理、毛筆邊框、印章排版、減少動態與三端響應式樣式
```

---

## 本地開發與測試 Quickstart & Testing

需求環境：Node.js 20+ / npm 10+

```bash
# 安裝相依套件
npm install

# 啟動本地開發伺服器 (http://localhost:5173)
npm run dev

# TypeScript 型別檢查
npm run typecheck

# 執行 Vitest 核心規則與全結局自動化測試
npm test

# 建置正式版靜態檔案（輸出至 dist/）
npm run build

# 模擬 GitHub Pages 子路徑建置
VITE_BASE_PATH=/inkbound-pilgrims/ npm run build

# 預覽正式版建置成果
npm run preview
```

---

## 授權 License

本專案採 [MIT License](./LICENSE) 釋出。
