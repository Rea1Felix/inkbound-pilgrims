# 《墨途：白境旅人》 Inkbound Pilgrims

> **在一張無邊的白紙世界裡，帶著一群小動物旅人，把散落的「墨」——名字、記憶、未送達的信——送回世界盡頭的源頭之井，趕在自己褪色成白之前。**
>
> *A hand-inked 2D narrative roguelite journey rendered in stark sumi black ink on warm xuan paper, where ink is life, currency, and memory—and only two sacred moments of color exist in the entire world.*

---

## 核心設計支柱 Core Pillars

1. **墨量三合一（Three-in-One Ink Economy）**
   墨是白境裡唯一的物質，同時作為旅人的**血量、貨幣、行路補給與技能資源**。點亮燈籠照路、於市集贖回名字，或施放強大術法，都是在燃燒自己的存在。
2. **褪色四階段（Four-Stage Visual Fading）**
   隨角色墨量耗損，立繪會即時從**濃墨（滿）→ 淡墨（淡）→ 缺顏（缺）→ 殘輪（輪）→ 歸白（白）**動態轉變；瀕臨遺忘時五官消融，只餘顫抖墨線與兩點微光般的雙眼。
3. **純黑白留白與唯二色彩事件（Monochrome Discipline & Sacred Color）**
   全作恪守宣紙白底、手繪黑墨與侘寂留白，僅在兩處情感重錘綻放色彩：
   - **金色一瞬（Gold）**：將遺忘的名字、記憶與無名之信歸還源頭之井時。
   - **白紙生綠（Green）**：隱藏結局「陪伴結局」中，於廢村種下角行囊裡的那顆種子時。
4. **空白獸度化與三幕四結局（Mercy vs. Combat & Roguelite Closure）**
   面對渴望他人墨跡的空白獸，可憑「鈴聲」呼喚震懾、「燈火」照破隱白，或選擇以自身之墨**餵墨度化**喚回牠們遺失的名字。三幕主線（**第壹幕・無名之信 → 第貳幕・教團與名冊 → 第參幕・井邊**）交織 11 位旅人命運與 4 種截然不同的結局（**送達、教團、陪伴、褪色**）；前輪褪色的小隊更將化為下一輪旅途上的空白獸殘響。

---

## 專案架構 Directory Architecture

```text
inkbound-pilgrims/
├── GAME_DESIGN.md                  # 完整世界觀、角色、三幕劇情與四結局設定書
├── ink-animal-traveler-skill/      # 手繪小動物旅人風格參考與美術規範
├── public/assets/characters/       # 11 位旅人黑墨立繪（01-fox-courier.webp .. 11-dog-courier.webp）
├── index.html                      # 繁體中文字體（Noto Serif TC / Noto Sans TC）與水墨圖示
├── vite.config.ts                  # Vite 6 + React 19 分塊建置設定
└── src/
    ├── types/game.ts               # 全域型別契約（旅人、褪色階、戰鬥、地圖、劇情、輪迴進度）
    ├── data/                       # 敘事內容：11 旅人、三幕主線、29 遭遇事件、16 營地夜話、敵人與四結局
    ├── engine/                     # 核心規則：分支墨途地圖生成、3v3 回合戰鬥、市集／營地／輪迴結算
    ├── state/gameStore.ts          # 遊戲狀態管理與 localStorage 跨輪迴存檔
    ├── visuals/                    # 宣紙動態畫布、四階段動態褪色立繪、空白獸手繪 SVG、墨印符號
    ├── audio/inkAudio.ts           # Web Audio 程序化古琴／風聲環境音與鈴聲／燈火／金綠彩事件音效
    ├── components/                 # 標題、序章、墨途長卷地圖、戰鬥舞台、事件書頁、營地市集、結局與圖鑑
    └── styles/ink.css              # 宣紙紋理、毛筆邊框、印章排版與響應式樣式
```

---

## 快速開始 Quickstart

需求環境：Node.js 20+ / npm 10+

```bash
# 安裝相依套件
npm install

# 啟動本地開發伺服器 (http://localhost:5173)
npm run dev

# 型別檢查
npm run typecheck

# 建置正式版靜態檔案（輸出至 dist/）
npm run build

# 預覽正式版建置成果
npm run preview
```

---

## 旅人名錄 The Eleven Pilgrims

| 旅人 | 物種／職業 | 標誌與定位 |
| --- | --- | --- |
| **鈴** | 狐狸／信使 | 鈴鐺杖・驅散空白獸、振奮全隊，攜帶一封沒有收件人的無名之信 |
| **羽** | 小鳥／斥候 | 羽毛杖・偵查前方節點危度與事件、高閃避 |
| **燈** | 兔子／持燈人 | 燈籠杖・燃燒身墨照顯「未寫之處」隱藏捷徑，聽得見褪色者低語 |
| **圓** | 小龍／法師 | 圓球杖・墨源血脈，以身墨換取高額爆發 |
| **馱** | 氂牛／行商 | 斜背貨包・市集交易折扣、堅實護盾與情報來源 |
| **影** | 狼／遊俠 | 素杖兜帽・荒原路線減耗、精準單體斬擊 |
| **咒** | 貓／咒術師 | 月牙杖・教團叛逃者，詛咒並竊取敵方墨量 |
| **角** | 角獸／褪色者 | 僅餘輪廓與雙白眼・免疫褪色懲罰，隱藏「陪伴結局」關鍵旅人 |
| **忠** | 狗／退役信使 | 四十年舊信袋・鈴的師父輩，全地圖行路耗墨減免 |
| **骸翁** | 公羊／祭司 | 骷髏杖・骷髏教團長老，詛咒獻祭與記憶歸屬的對立哲學 |
| **守** | 熊貓／武僧 | 竹杖念珠・三百年守井僧團最後一人，營地補墨加成與守護者 |
