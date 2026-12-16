import type {
  ActDefinition,
  CodexLoreEntry,
  EndingDefinition,
  EndingId,
  MetaProgress,
  NamelessLetterStage,
  StoryAct,
  StorySceneBeat,
} from '../types/game';

export { TRAVELER_EPILOGUES, getTravelerEpilogue } from './characters';

export const PROLOGUE_BEATS: StorySceneBeat[] = [
  {
    id: 'pro_1',
    speaker: 'narrator',
    text: '白境沒有盡頭，也沒有天空的顏色。山巒是幾筆沉墨，荒原是幾撇枯草，沒人記得的地方，會一天比一天淡，最後變回最初的純白。',
    soundCue: 'brush',
  },
  {
    id: 'pro_2',
    speaker: 'narrator',
    text: '起點驛站的四面木牆釘滿了泛黃的信封。那全是在半途失了收件人的信——信還在，等信的人卻已經褪進紙裡，彷彿從未存在。',
    soundCue: 'page_turn',
  },
  {
    id: 'pro_3',
    speaker: 'zhong',
    speakerName: '忠・退役老信使',
    portraitTravelerId: 'zhong',
    text: '老犬沒有持杖，只將一件綴滿白線大補丁的黑斗篷裹緊。他盯著櫃檯上新收的那封信，眉頭皺了很久，久得像在認一張早已模糊的舊臉。',
  },
  {
    id: 'pro_4',
    speaker: 'zhong',
    speakerName: '忠・退役老信使',
    portraitTravelerId: 'zhong',
    text: '「沒有收件人，也沒有寄件人。連火漆都是空的。可你瞧——昨天信封上的筆畫還算清楚，今早醒來，又淡了一層。」',
    soundCue: 'whisper',
  },
  {
    id: 'pro_5',
    speaker: 'ling',
    speakerName: '鈴・狐狸信使',
    portraitTravelerId: 'ling',
    text: '鈴接過信封。指尖觸到紙面時，她心口無端泛起一陣細微的酸澀，像聽見誰在很遠的地方，用極輕的聲音喚過她。',
  },
  {
    id: 'pro_6',
    speaker: 'zhong',
    speakerName: '忠・退役老信使',
    portraitTravelerId: 'zhong',
    text: '「公會判過了。無主之信，歸處只有世界盡頭的『源頭之井』。……小鈴，別讓它比妳先變白。」',
    emphasis: true,
  },
  {
    id: 'pro_7',
    speaker: 'yu',
    speakerName: '羽・斥候小鳥',
    portraitTravelerId: 'yu',
    text: '門檻外，一隻背著捲毯包的小鳥把繫羽木杖往白地一頓：「前面三里還有舊路標。雖然我飛不起來，但替妳探路綽綽有餘。」',
  },
  {
    id: 'pro_8',
    speaker: 'deng',
    speakerName: '燈・持燈兔',
    portraitTravelerId: 'deng',
    text: '長耳兔子點燃丫枝上的小鐵燈，耳尖微偏，聽向門外無垠的留白：「我也同行吧。風裡有很多迷路的人在說話，沒有燈，紙上會藏住路。」',
    soundCue: 'lantern',
  },
  {
    id: 'pro_9',
    speaker: 'ling',
    speakerName: '鈴・狐狸信使',
    portraitTravelerId: 'ling',
    text: '鈴扶正破斗篷，輕輕搖響枯枝杖頭的小銅鈴。清越一聲掠過滿牆無主舊信，落在門外尚未變白的墨途上。',
    emphasis: true,
    soundCue: 'bell',
  },
];

/**
 * 依輪迴次數與跨輪記憶生成起點驛站序章。
 * - 第 1 輪：完整保留初啟原版序章（PROLOGUE_BEATS）。
 * - 第 2 輪起：織入忠與鈴的既視感、已歸還之名在木牆上的微光餘溫、前輪結局殘夢，
 *   以及對上一輪褪色隊友（化為荒原空白獸殘影）令人心碎的溫柔感應。
 */
export function getPrologueBeatsForCycle(
  cycleNumber: number,
  meta: MetaProgress,
): StorySceneBeat[] {
  if (cycleNumber <= 1) {
    return PROLOGUE_BEATS;
  }

  const returnedNames = meta?.returnedNames ?? [];
  const unlockedEndings = meta?.unlockedEndings ?? [];
  const previousFadedEchoes = meta?.previousFadedEchoes ?? [];
  const totalPatches = meta?.totalPatches ?? 0;

  // 1. 牆上已歸還之名的微光
  const wallBeatText =
    returnedNames.length > 0
      ? (() => {
          const sample = returnedNames
            .slice(0, 3)
            .map((name) => `「${name}」`)
            .join('、');
          const countTail =
            returnedNames.length > 3 ? `等 ${returnedNames.length} 個名字` : '';
          return `起點驛站的四面木牆依舊釘滿無主舊信，唯獨${sample}${countTail}的墨跡在泛黃紙面上透著一層溫潤微光——誰也想不起是哪位信使替它們走完那趟路，可白風怎麼吹，都再也吹不淡那幾行字。`;
        })()
      : '起點驛站的四面木牆釘滿了泛黃的信封。它們安靜得像一場重演過的夢——信還在，等信的人已褪進紙裡，連牆角被白風吹皺的紙頁，都折在與記憶分毫不差的位置。';

  // 2. 忠對前輪結局與再次遞信的既視感
  let zhongDejaVuLine: string;
  if (unlockedEndings.includes('companionship')) {
    zhongDejaVuLine =
      '「沒有收件人，也沒寫寄件人，天一亮又淡了一層。……真怪，小鈴，老頭子剛才遞信時爪心一酸，總覺得這封一模一樣的信我早交給過妳——昨夜還夢見乾河岸上鑽出一抹既非黑、亦非白的嫩芽。」';
  } else if (unlockedEndings.includes('delivery')) {
    zhongDejaVuLine =
      '「沒有收件人，也沒寫寄件人，天一亮又淡了一層。……怪得很，小鈴，我總覺得自己已經站在這張櫃檯後，把這封信交給過妳一遍；醒來時耳畔還留著一陣像金色落日般的清亮鈴聲。」';
  } else if (unlockedEndings.includes('cult')) {
    zhongDejaVuLine =
      '「沒有收件人，也沒寫寄件人，天一亮又淡了一層。……遞出它的那一息，老頭子背脊莫名發涼，像在夢裡見過一本比骸原還高的黑冊子，壓得整片白紙都透不過氣。」';
  } else {
    zhongDejaVuLine =
      '「沒有收件人，也沒有寄件人，連火漆都是空的。……可今晨白風把信吹回門檻前時，我竟覺得這股松煙味、這道折痕，還有妳伸手來接的模樣，老頭子早就見過不只一回了。」';
  }

  // 3. 燈聽見上一輪褪色隊友（空白獸殘影）在荒原的低語
  const hasFadedEchoes = previousFadedEchoes.length > 0;
  let dengBeatText: string;
  if (hasFadedEchoes) {
    const uniqueNames = Array.from(
      new Set(previousFadedEchoes.map((e) => e.name).filter(Boolean)),
    );
    const echoLabel =
      uniqueNames.slice(0, 3).map((n) => `「${n}」`).join('、') +
      (uniqueNames.length > 3 ? `等 ${uniqueNames.length} 位故人` : '');
    const latestEcho = previousFadedEchoes[previousFadedEchoes.length - 1];
    const lastWhisper = latestEcho?.lastWords
      ? `風裡還飄著一句細得發抖的回音：「${latestEcho.lastWords}」`
      : '他們還留在白霧裡，等一聲溫柔的鈴響或幾滴溫墨，把名字重新喚回家。';
    dengBeatText = `長耳兔子剛點燃丫枝上的小鐵燈，墨尖雙耳卻驀地一顫，朝門外蒼茫白霧輕聲低語：「等等……前方的荒原裡有熟悉的聲音在喚我們。我聽見了${echoLabel}——上一輪褪成空白獸的同伴，還在路上等我們去認出他們。${lastWhisper}」`;
  } else {
    dengBeatText =
      '長耳兔子點燃丫枝上的小鐵燈，耳尖微偏，聽向門外無垠的留白：「我也同行吧。今天的白風比尋常溫柔許多，像有誰早已先我們一步走過，在荒原裡悄悄留了幾點未冷的燈灰。」';
  }

  // 4. 鈴啟程時肩頭殘留的補丁記憶
  const lingDepartText =
    totalPatches > 0
      ? `鈴扶正破斗篷——肩頭明明尚未縫上新布，卻彷彿仍壓著往昔 ${totalPatches} 塊補丁的暖重。她輕輕搖響枯枝杖頭的小銅鈴，清越一聲再一次掠過滿牆舊信，落在前方的墨途上。`
      : '鈴扶正破斗篷，將心頭那陣說不清的酸澀收進胸口，輕輕搖響枯枝杖頭的小銅鈴。清越一聲再一次掠過滿牆無主舊信，落在門外尚未變白的墨途上。';

  return [
    {
      id: `pro_c${cycleNumber}_1`,
      speaker: 'narrator',
      text: `白境沒有盡頭，也沒有天空的顏色。只是今日推開木門時，驛站外本該被白風抹平的墨途上，仍隱約留著幾串極淺的舊印——彷彿這第 ${cycleNumber} 輪啟程之前，早有人踩著相同的步距走過一遍。`,
      soundCue: 'brush',
    },
    {
      id: `pro_c${cycleNumber}_2`,
      speaker: 'narrator',
      text: wallBeatText,
      soundCue: 'page_turn',
    },
    {
      id: `pro_c${cycleNumber}_3`,
      speaker: 'zhong',
      speakerName: '忠・退役老信使',
      portraitTravelerId: 'zhong',
      text: '老犬沒有持杖，只將一件綴滿白線大補丁的黑斗篷裹緊。他盯著櫃檯上新收的那封信，爪心卻忽地極輕一顫——連信封左下角那道折痕，都與他掌心磨出的舊繭嚴絲合縫。',
    },
    {
      id: `pro_c${cycleNumber}_4`,
      speaker: 'zhong',
      speakerName: '忠・退役老信使',
      portraitTravelerId: 'zhong',
      text: zhongDejaVuLine,
      soundCue: 'whisper',
    },
    {
      id: `pro_c${cycleNumber}_5`,
      speaker: 'ling',
      speakerName: '鈴・狐狸信使',
      portraitTravelerId: 'ling',
      text: '鈴接過信封。指尖觸到紙面的那一刻，一陣近乎令人屏息的熟悉感漫上心口——不只像遠方有誰輕喚過她，更像她自己的手腕仍記得每一筆落墨的輕重，以及收筆處向左輕挑的弧度。',
    },
    {
      id: `pro_c${cycleNumber}_6`,
      speaker: 'zhong',
      speakerName: '忠・退役老信使',
      portraitTravelerId: 'zhong',
      text: '「公會仍判它歸往世界盡頭的『源頭之井』。……小鈴，不管這條路我們已經重走過幾回，都別讓它比妳先變白。」',
      emphasis: true,
    },
    {
      id: `pro_c${cycleNumber}_7`,
      speaker: 'yu',
      speakerName: '羽・斥候小鳥',
      portraitTravelerId: 'yu',
      text: '門檻外，背著捲毯包的小鳥把繫羽木杖往白地一頓，歪著圓腦袋細看門前淺印：「前面三里還有舊路標……咦，真奇怪，這串沒被吹平的小腳印，步距怎麼跟我們幾個走起來一模一樣？」',
    },
    {
      id: `pro_c${cycleNumber}_8`,
      speaker: 'deng',
      speakerName: '燈・持燈兔',
      portraitTravelerId: 'deng',
      text: dengBeatText,
      emphasis: hasFadedEchoes,
      soundCue: hasFadedEchoes ? 'whisper' : 'lantern',
    },
    {
      id: `pro_c${cycleNumber}_9`,
      speaker: 'ling',
      speakerName: '鈴・狐狸信使',
      portraitTravelerId: 'ling',
      text: lingDepartText,
      emphasis: true,
      soundCue: 'bell',
    },
  ];
}

/**
 * 鈴所攜帶「無名之信」於三幕間的漸褪殘字，以及源頭之井黑水映照後的完整真相。
 * 玩家可隨時點擊頂部「信墨 %」印記拆閱，細讀暗藏於紙面的第三幕伏筆。
 */
const WELL_REVEALED_TRUTH_LINES: string[] = [
  '給下一輪的我：若妳讀到這裡，代表上一次的我終究沒能走到井邊，或在井畔把一切都抵押給了遺忘。',
  '我不記得最初為何出發，只記得路上並肩走過的風、怕高卻愛探路的小鳥、燃燒自己的燈火、和每一塊縫上斗篷的補丁。',
  '別替淡水村哭太久；河水乾了，名字還會留在補丁裡。',
  '若遇見只剩兩點白眼的角獸，聽燈的話——他包裡藏著這片白紙從未寫過的一種顏色。',
  '把這封信投進井裡，換大家不再褪色——或者，如果妳遇見比永恆更值得陪在身邊的人，就別再問井要答案了。',
  '寫信人：還沒忘記鈴聲的你（筆鋒收尾向左輕挑，與鈴分毫不差）',
];

export const NAMELESS_LETTER_STAGES: Record<StoryAct, NamelessLetterStage> = {
  1: {
    act: 1,
    title: '無名之信・初啟殘墨',
    sealText: '歸處：源頭之井（墨跡尚溫）',
    lines: [
      '收件人：〔已被白風擦淨，僅留微凹紙紋〕',
      '……別替淡水村哭太久。河水乾了，名字還會留在補丁裡。',
      '若遇見怕高卻總走在前頭的小鳥，替她看著身後的路；',
      '長耳的提燈人總把燈芯撥太亮，記得替她留半瓶松煙墨。',
      '寫信人：……還沒忘記鈴聲的□□',
    ],
    revealedTruthLines: WELL_REVEALED_TRUTH_LINES,
    inkHint:
      '信紙邊角尚帶著一點松煙餘溫。每行收筆處向左輕挑的小習慣，令鈴越看越覺得心口發酸。',
  },
  2: {
    act: 2,
    title: '無名之信・骸風漸薄',
    sealText: '……源頭……（空火漆已裂）',
    lines: [
      '收件人：〔紙面已白〕',
      '……別全信公會，也別全恨那位不縫補丁的公羊老人……',
      '黑井從不白送永恆，它會向活人討一段最捨不得忘的事作抵押。',
      '若在白霧裡遇見只剩兩點白眼的角獸，別舉杖，聽燈的話——',
      '他斜包裡守著這張白紙從未寫過的一種顏色。',
      '寫信人：收筆向左輕挑的……妳',
    ],
    revealedTruthLines: WELL_REVEALED_TRUTH_LINES,
    inkHint:
      '穿越骸原的白風將中段墨色吹得近乎透明，唯獨關於黑井代價與雙白眼角獸的叮囑仍固執不散。',
  },
  3: {
    act: 3,
    title: '無名之信・井前將白',
    sealText: '無名・無印（幾近歸白）',
    lines: [
      '……給下□□的我：',
      '字快全白了……這是我最後兩滴墨……',
      '走到反光的黑井前，別怕那個獨坐三百年的老僧。',
      '若遇見比永恆更值得陪在身邊的人，就別再問井要答案了。',
      '別忘記斗篷上每一塊補丁的溫度。',
      '寫信人：還沒忘記鈴聲的你',
    ],
    revealedTruthLines: WELL_REVEALED_TRUTH_LINES,
    inkHint:
      '字跡已淡如冬雪。唯有靠近反光的源頭之井，黑水映照信紙之際，每一筆與鈴分毫不差的筆鋒才會驟然清晰。',
  },
};

export function getNamelessLetterStage(act: StoryAct): NamelessLetterStage {
  return NAMELESS_LETTER_STAGES[act];
}

export const STORY_ACTS: Record<StoryAct, ActDefinition> = {
  1: {
    act: 1,
    numeral: '壹',
    title: '無名之信',
    subtitle: '起點驛站至廢村「淡水村」',
    locationLabel: '外圍墨途・淡水河谷',
    epigraph: '遺忘從不喧嘩；它只是在沒人再喚起某個名字的夜裡，輕輕把墨擦薄。',
    climaxEventId: 'act1_danshui_village',
    climaxNodeName: '廢村「淡水村」',
    introBeats: [
      {
        id: 'act1_intro_1',
        speaker: 'narrator',
        text: '驛站的燈火退成紙角一點。身後是你們新踩出的黑印，前方是隨時會被白風抹平的舊途。',
        soundCue: 'brush',
      },
      {
        id: 'act1_intro_2',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '「花掉的墨就是自己的形神，走每一步路、放每一道術，都要記得留回家的餘墨。走吧，先去前頭的淡水河谷看看。」',
        soundCue: 'bell',
      },
    ],
  },

  2: {
    act: 2,
    numeral: '貳',
    title: '教團與名冊',
    subtitle: '行商市集至教團領地「骸原」',
    locationLabel: '中段墨途・市集與骸原',
    epigraph: '若永恆的代價是忘記活著的溫度，那究竟誰才是掠奪記憶的賊？',
    climaxEventId: 'act2_haiyuan_climax',
    climaxNodeName: '骸原深處・骨林祭壇',
    introBeats: [
      {
        id: 'act2_intro_1',
        speaker: 'narrator',
        text: '淡水村那轉瞬即逝的金色餘溫，仍留在鈴斗篷新縫上的補丁裡。可愈往深處走，白原上開始出現不屬於信使的腳印。',
        soundCue: 'brush',
      },
      {
        id: 'act2_intro_2',
        speaker: 'narrator',
        text: '一根根頂著獸骨的長杖插在風口，像拒絕被寫完的墓碑。市集裡開始流傳：骷髏教團正在高價收購褪色者的名字——不是為了歸還，而是為了餵養某個沉睡在骸原底下的龐然空洞。',
        soundCue: 'whisper',
      },
      {
        id: 'act2_intro_3',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '胸口那封無名信又淡了一筆。她按緊信封，望向骸原盡頭翻湧的白霧：「無論他們在藏什麼，我們都得穿過那片骨林。」',
        emphasis: true,
        soundCue: 'bell',
      },
    ],
  },

  3: {
    act: 3,
    numeral: '參',
    title: '井邊',
    subtitle: '極白邊界至世界盡頭「源頭之井」',
    locationLabel: '世界盡頭・源頭之井',
    epigraph: '那口黑井會映出你的臉，也會映出你即將失去的模樣。',
    climaxEventId: 'act3_source_well',
    climaxNodeName: '源頭之井',
    introBeats: [
      {
        id: 'act3_intro_1',
        speaker: 'narrator',
        text: '越過骸原，連荒草都幾乎不再落筆。地平線與天際融成同一片刺眼的白，唯有前方極遠處，隱約浮現一道漆黑反光的微點。',
        soundCue: 'whisper',
      },
      {
        id: 'act3_intro_2',
        speaker: 'narrator',
        text: '那是世界盡頭的源頭之井——全白境裡唯一能照出倒影的黑水。而在井沿石階旁，一個孤獨的身影已經靜坐了三百年。',
        soundCue: 'brush',
      },
      {
        id: 'act3_intro_3',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '無名信上的字跡幾乎只剩幾道淺痕。鈴輕聲對身邊所有同行者說：「不管井邊等著什麼真相，這一程，謝謝你們一直沒有放手。」',
        emphasis: true,
        soundCue: 'bell',
      },
    ],
  },
};

export const ENDINGS: Record<EndingId, EndingDefinition> = {
  delivery: {
    id: 'delivery',
    title: '送達結局・金色一瞬',
    subtitle: '信入黑井，名字長存，唯獨忘了為何出發',
    colorEvent: 'gold_return',
    epigraph: '被記住的人不再褪色，而送達者將自己最輕的一段心事留在了井底。',
    epilogueSummary:
      '鈴將自己上一輪寫下的無名信投入源頭之井，並抵押了「為何踏上墨途」的記憶。金色一瞬漫過整片白境：淡水村、一路度化的名字與全隊旅人皆不再褪色。鈴不再記得寄信人是誰，卻記得同伴斗篷上每一塊補丁的溫度。',
    unlockHint: '抵達第三幕「源頭之井」，選擇將無名之信投入井中完成歸還。',
    unlocksOnNextCycle: {
      travelers: ['zhong', 'shou'],
      codexTitle: '殘記・送達者的空白頁',
    },
    beats: [
      {
        id: 'end_del_1',
        speaker: 'narrator',
        text: '鈴站在反光的黑井邊，最後看了一眼信紙上與自己分毫不差的筆鋒。她沒有哭，只是輕輕折好信紙，像替上一輪疲憊的自己蓋上一床薄毯。',
        soundCue: 'page_turn',
      },
      {
        id: 'end_del_2',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '「如果一定要有人把回憶留在這裡，才能讓大家的墨不再變淡……那就用我忘記上路的理由來換吧。」',
      },
      {
        id: 'end_del_3',
        speaker: 'narrator',
        text: '無名信離開狐狸掌心，輕飄飄墜入黑鏡般的井水。水面並未濺起水花，只盪開一圈極緩的漣漪——隨後，整片黑白無色的世界，被一道溫柔而盛大的金光淹沒。',
        emphasis: true,
        colorEvent: 'gold_return',
        soundCue: 'gold_return',
      },
      {
        id: 'end_del_4',
        speaker: 'narrator',
        text: '那抹金色掠過遠方空蕩的淡水河谷，掠過驛站牆上無數沉睡的舊信，也掠過每一個並肩而立的同伴。他們身上的墨跡重新濃重如新落之筆，再也不會被白風吹淡。',
      },
      {
        id: 'end_del_5',
        speaker: 'shou',
        speakerName: '守',
        portraitTravelerId: 'shou',
        text: '金光散盡，天地復歸黑白。三百年守井的老僧緩緩合十，看著小狐狸眼神裡那一瞬透明的茫然，低聲嘆道：「收妥了。一切皆已記住。」',
      },
      {
        id: 'end_del_6',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '鈴轉過身，望著眼前披著補丁斗篷的夥伴，微微歪頭，唇邊彎起一個乾乾淨淨的笑：「真奇怪……我好像忽然忘了，這封信最初是誰託我送來的。」',
      },
      {
        id: 'end_del_7',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '「不過沒關係。看看你們的斗篷——這一路，我們一定走得很好。」枯枝杖頭的小銅鈴最後清亮地響了一聲，迴盪在不再褪色的白境之上。',
        emphasis: true,
        soundCue: 'bell',
      },
    ],
  },

  cult: {
    id: 'cult',
    title: '教團結局・未名吞井',
    subtitle: '世界不再褪色，所有記憶皆須向教團租借',
    colorEvent: 'none',
    epigraph: '沒有人再被遺忘，也沒有人再真正擁有自己的昨天。',
    epilogueSummary:
      '鈴拒絕了冷井殘酷的抵押法則，將無名信與名冊殘頁交予骸翁。巨獸「未名」吞下源頭之井，白境從此凝固成永不淡去的濃墨；只是往後凡想留住摯愛記憶的人，皆須按月向骷髏教團繳墨續租。',
    unlockHint: '抵達第三幕「源頭之井」，拒絕冷井的代價，選擇喚來骸翁與「未名」。',
    unlocksOnNextCycle: {
      travelers: ['haiweng'],
      codexTitle: '殘記・骸原新曆與租名契約',
    },
    beats: [
      {
        id: 'end_cult_1',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '鈴望著黑水裡自己疲憊的倒影，緩緩退後一步，把即將變白的信封按回胸口。「如果記住的代價是忘記身旁的人……那這口井，我不要了。」',
        soundCue: 'whisper',
      },
      {
        id: 'end_cult_2',
        speaker: 'haiweng',
        speakerName: '骸翁',
        portraitTravelerId: 'haiweng',
        text: '白霧盡頭傳來骨杖頓地的低響。沒有補丁的公羊老祭司踏步而來，眼中泛起沉痛而熾熱的光：「我就知道，看清真相的信使，終究會走到我這邊。」',
        soundCue: 'curse',
      },
      {
        id: 'end_cult_3',
        speaker: 'narrator',
        text: '名冊展開，無名信化作引信。隨著一聲沉悶如天地撕裂的長嘯，龐大的「未名」自骸原彼端翻湧而至，俯身將整口源頭之井的黑水連同倒影一飲而盡。',
        emphasis: true,
        soundCue: 'brush',
      },
      {
        id: 'end_cult_4',
        speaker: 'narrator',
        text: '守井僧沒有阻攔，只是閉目垂首，三百年的竹杖應聲折斷。那一刻起，風停了，紙面不再泛白。世上所有的村莊、臉孔、舊信都被粗重如鐵的墨線死死鎖住。',
      },
      {
        id: 'end_cult_5',
        speaker: 'narrator',
        text: '再也不會有人無聲消失了。只是從今往後，每逢新月，旅人與村莊都必須前往骸原，在巨大的名冊前獻上一滴新墨，好替自己所愛之人的記憶續一個月的租期。',
      },
      {
        id: 'end_cult_6',
        speaker: 'haiweng',
        speakerName: '骸翁',
        portraitTravelerId: 'haiweng',
        text: '骸翁將手輕按在鈴的肩上，語氣近乎溫柔，卻冷得令人戰慄：「別怕，小狐狸。至少從今日起，再沒有人會被迫忘記愛過誰——只要他們付得起墨。」',
        emphasis: true,
      },
    ],
  },

  companionship: {
    id: 'companionship',
    title: '陪伴結局・白紙生綠',
    subtitle: '不問冷井，不從骸教；陪沉默的故人回到淡水村，種下一抹新綠',
    colorEvent: 'green_sprout',
    epigraph: '原來這世界不必只靠黑與白寫成；當有人願意為一粒種子轉身，白境便開始自己書寫自己。',
    epilogueSummary:
      '鈴合上自己的信，拒絕了源頭之井與骷髏教團。全隊轉身陪著角重返空寂的淡水村，將他遺忘名字卻死守一生的種子埋進乾涸河泥。在全黑白的世界裡，第一株「綠色」破紙而出——白境開始長出屬於自己的墨與生命。',
    unlockHint: '隱藏真結局：招募「角」，透過營地夜話或未寫之處揭開他背包裡的種子並許下約定，在源頭之井選擇轉身陪他回淡水村。',
    unlocksOnNextCycle: {
      travelers: ['zhong', 'shou', 'haiweng'],
      codexTitle: '殘記・第一筆不是黑色的畫',
    },
    beats: [
      {
        id: 'end_comp_1',
        speaker: 'narrator',
        text: '鈴看著井水裡的倒影，又回頭望了望身後。角靜靜站在白風裡，黑毛輪廓上的兩點白眼正安靜望著她，懷裡緊護著那只磨破邊角的舊斜背包。',
      },
      {
        id: 'end_comp_2',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '「上一輪的我寫過——如果遇見比永恆更值得陪在身邊的人，就別再問井要答案了。」她輕輕折回信封，收進斗篷深處。「走吧，我們回家。陪角去把那樣東西種下。」',
        emphasis: true,
        soundCue: 'bell',
      },
      {
        id: 'end_comp_3',
        speaker: 'shou',
        speakerName: '守',
        portraitTravelerId: 'shou',
        text: '三百年不曾動搖的老僧愣在井畔，看著這群小動物竟頭也不回地走離了永恆。許久，兩行溫熱的淚滑過熊貓深黑的眼眶，他低聲笑了：「……原來，還有第三條路啊。」',
      },
      {
        id: 'end_comp_4',
        speaker: 'narrator',
        text: '不知走了幾個白晝，眾人再度回到只餘寥寥幾筆山影的淡水村。屋舍已散，河床乾白，只有鈴斗篷上的補丁還記得這裡曾有甜水。',
        soundCue: 'brush',
      },
      {
        id: 'end_comp_5',
        speaker: 'deng',
        speakerName: '燈',
        portraitTravelerId: 'deng',
        text: '角跪在純白的河岸上，第一次不再發抖地解開斜背包。長耳兔子垂下提燈，眼角微亮，替他說出那句遲到太久的話：「角說——『就是這裡。風停了，雨會回來的。』」',
        soundCue: 'lantern',
      },
      {
        id: 'end_comp_6',
        speaker: 'narrator',
        text: '他們一同將那粒比墨點還小的種子按進乾涸紙面，沒有咒語，也沒有歸還儀式。沉默過去三息——純白的紙紋竟輕輕裂開一道細縫，鑽出一莖纖弱卻無比鮮明的「綠」。',
        emphasis: true,
        colorEvent: 'green_sprout',
        soundCue: 'green_sprout',
      },
      {
        id: 'end_comp_7',
        speaker: 'narrator',
        text: '不是黑墨，也不是轉瞬即逝的祭金。那是整個白境從未見過的第二種顏色。兩片嫩葉舒展開來，自行勾出葉脈，河床上的濕痕順著根鬚靜靜暈開——這張無邊的白紙，終於開始自己寫自己了。',
        emphasis: true,
      },
    ],
  },

  faded: {
    id: 'faded',
    title: '褪色結局・歸白成獸',
    subtitle: '最後一滴墨散入風中，化為下一輪旅人將遇見的輪廓',
    colorEvent: 'none',
    epigraph: '墨途從未真正中斷；只是這一次，我們成了路邊等待呼喚的影子。',
    epilogueSummary:
      '全隊墨量耗盡，在抵達井邊前徹底褪成純白與殘輪。無名之信隨風飄回起點驛站，而失落的隊員化作遊蕩的空白獸殘影——將在下一輪旅途中，與重新上路的信使再度相逢。',
    unlockHint: '當隊伍在墨途中全員墨量歸零、徹底褪色時觸發，並將失落隊員刻入下一輪的空白獸殘影。',
    beats: [
      {
        id: 'end_fade_1',
        speaker: 'narrator',
        text: '最先消失的是斗篷上的補丁，接著是眉眼與聲音。風吹過荒原時，已分不清哪裡是旅人，哪裡是紙面的留白。',
        soundCue: 'whisper',
      },
      {
        id: 'end_fade_2',
        speaker: 'ling',
        speakerName: '鈴',
        portraitTravelerId: 'ling',
        text: '枯枝杖倒在雪白的草線上。小銅鈴滾出半尺，最後輕碰出一道細得幾乎聽不見的尾音。',
        soundCue: 'bell',
      },
      {
        id: 'end_fade_3',
        speaker: 'narrator',
        text: '那封尚未寫完地址的信被白風捲起，越過荒原與廢村，悄無聲息地落回遙遠起點驛站的門檻前。老犬推開木門，皺眉拾起信封，又一次愣在當場。',
      },
      {
        id: 'end_fade_4',
        speaker: 'narrator',
        text: '而滯留在荒原上的你們並未死去——只剩顫抖的黑線輪廓與對溫暖的饑渴，在白霧裡徘徊，靜靜等待下一輪搖響銅鈴的旅人走來，把你們的名字重新喚醒。',
        emphasis: true,
      },
    ],
  },
};

export const CODEX_LORE_ENTRIES: CodexLoreEntry[] = [
  {
    id: 'lore_white_realm',
    title: '白境與墨',
    category: 'world',
    body: '世界是一張無邊的宣紙。山川、村莊、身體、姓名與記憶，全是由墨落筆而成。有人行走的路會留下濃跡；無人記起之處便會日漸轉淡，最終還原為一片彷彿從未存在過的純白。',
  },
  {
    id: 'lore_fading_stages',
    title: '褪色四階：淡・缺・輪・白',
    category: 'rules',
    body: '當旅人消耗墨量或遭受空白獸侵蝕，形神會歷經四個階段：墨色轉淺的「淡」、五官模糊的「缺」、僅餘輪廓與雙眼的「輪」，以及徹底消失於白紙的「白」。唯有早已褪至輪廓的「角」不受階段衰弱所困。',
  },
  {
    id: 'lore_ink_trinity',
    title: '墨量三合一',
    category: 'rules',
    body: '在墨途之上，墨同時是生命、貨幣與施法之源。向市集買一瓶藥、點亮提燈照開秘徑、或揮出一記重術，都是在切下自己的一段形神。善用零耗墨的基本招式與營地補墨，方能走到世界盡頭。',
  },
  {
    id: 'lore_bell_and_lantern',
    title: '鈴聲與燈火',
    category: 'rules',
    body: '空白獸並非天生的惡魔，而是褪色到一半的迷失者。牠們懼怕信使的「鈴聲」，因為那清響宛如被人呼喚姓名；持燈人的「燈火」燒的是自身墨跡，卻能照破隱白與未寫之處的秘徑。除了擊散，你也能以己墨「餵墨度化」牠們。',
  },
  {
    id: 'lore_name_economy',
    title: '名字經濟與斗篷補丁',
    category: 'world',
    body: '名字是白境最硬的通貨。賣掉名字的人不再會被空白獸呼喚，代價是世上再無人記得他。旅人斗篷上的每塊補丁都是一段被歸還的記憶；而骸翁的長袍上空無一塊，因為他一生拒絕向源頭之井低頭。',
  },
  {
    id: 'lore_factions',
    title: '墨途四勢力',
    category: 'factions',
    body: '信使公會堅信「送達即被記住」；骷髏教團主張「墨應陪活人與死者同行，不該交給冷井」；行商公會在白與黑之間秤量一切名字的市價；而守井僧團僅剩「守」一人，在反光的黑水邊靜候三百年。',
  },
  {
    id: 'lore_gold_and_well',
    title: '源頭之井與金色一瞬',
    category: 'world',
    body: '所有墨皆出於世界盡頭的源頭之井。每當失落的名字被真心歸還，黑白世界會綻放一息短暫而溫熱的金色——那是被世界重新記住的瞬間。然而，黑井從不免費賜予永恆。',
  },
  {
    id: 'lore_synergies',
    title: '旅人羈絆共鳴',
    category: 'rules',
    body: '在營地編組三人行隊時，若帶有宿緣的旅人並肩出陣，將喚醒五組戰術共鳴：鈴與影的「救命之鈴」、燈與角的「唯耳聽見」、鈴與忠的「老信使步調」、咒與骸翁的「名冊舊怨」，以及圓與守的「井脈同源」。',
  },
  {
    id: 'lore_cycles',
    title: '輪迴墨途與往輪殘影',
    category: 'world',
    body: '即便一輪旅途告終，曾歸還入井的名字仍會留在驛站記憶與新輪起點。而前一輪在路上耗盡墨量、徹底歸白的同伴不會憑空消逝——他們將化作荒原裡徘徊的「往輪殘影」，等待下一輪搖鈴而至的故人以溫墨度化喚回。',
  },
];
