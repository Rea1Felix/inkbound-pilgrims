import type { NarrativeEvent } from '../types/game';

export const EVENTS: Record<string, NarrativeEvent> = {
  // ==========================================================================
  // ACT 1 EXPLORATION & RECRUITMENT EVENTS
  // ==========================================================================
  event_act1_station_dragon: {
    id: 'event_act1_station_dragon',
    title: '屋簷下滴墨的小龍',
    subtitle: '外圍驛站・墨源血脈',
    act: 1,
    nodeTypes: ['station'],
    speaker: 'yuan',
    portraitTravelerId: 'yuan',
    unique: true,
    forbidsFlag: 'yuan_recruited',
    paragraphs: [
      '路旁的小木驛站裡沒有驛卒，只有一隻生著彎角的小龍抱著空環木杖蹲在乾涸墨桶旁。他黑袍下擺正一滴一滴往下滲著極濃的黑墨，在白地上暈出幾點不肯散去的黑斑。',
      '「別靠近我……我控制不住這身墨源血脈，剛才本來想幫驛站補寫路牌，結果把自己也弄淡了一塊。」他低頭望著顫抖的爪子，聲音小得像怕嚇跑路人，「可是，我好想親眼看看源頭之井到底長什麼樣子。」',
    ],
    choices: [
      {
        id: 'recruit_yuan',
        label: '邀請「圓」同行前往源頭之井',
        sublabel: '招募小龍法師「圓」，並替他包紮滲墨的袍角',
        inkCost: 2,
        traitTag: '【招募・圓】',
        outcomeSpeaker: 'yuan',
        outcomeText:
          '鈴遞出兩滴溫墨替他穩住散開的袍緣。小龍抬起烏黑的圓點眼，急忙把空環木杖握緊：「真的可以一起走嗎？我發誓，除非要保護大家，否則絕不亂燒自己的墨！」',
        reward: {
          recruitTraveler: 'yuan',
          setFlags: ['yuan_recruited'],
          factionChanges: { couriers: 1 },
          addJournalNote: '在外圍驛站遇見流淌源井血脈的小龍「圓」，他決定與我們同行至世界盡頭。',
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'share_bell_comfort',
        label: '輕搖銅鈴安撫他，並留下半瓶餘墨',
        sublabel: '贈予少許墨跡，仍邀請他隨行',
        traitTag: '【鈴・信使】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '清越的鈴聲讓四散的墨滴重新回攏進空環裡。圓驚訝地看著不再滴墨的衣角，立刻背起小斜包追上隊伍：「這聲音好神奇……請讓我跟在你們後面！」',
        reward: {
          recruitTraveler: 'yuan',
          setFlags: ['yuan_recruited'],
          partyInkDelta: 2,
          addJournalNote: '鈴的銅鈴安撫了躁動的源井血脈，小龍「圓」欣喜入隊。',
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act1_wasteland_wolf: {
    id: 'event_act1_wasteland_wolf',
    title: '白脊上的素杖灰狼',
    subtitle: '荒原岔路・只認路不認人',
    act: 1,
    nodeTypes: ['wasteland'],
    speaker: 'ying',
    portraitTravelerId: 'ying',
    unique: true,
    forbidsFlag: 'ying_recruited',
    paragraphs: [
      '前方的荒原被大風刮得只剩一條細如髮絲的墨線。一道戴著破兜帽的灰狼側立在風口，手中握著一根毫無裝飾的素木杖，連頭也沒回，只用杖尖點了點左側：「右邊三步外已經變白了。走左邊。」',
      '鈴下意識邁步時，枯枝杖頭的小銅鈴輕碰了一聲。那匹冷漠的狼耳尖極輕微地顫了一下，握杖的手指緩緩收緊。',
    ],
    choices: [
      {
        id: 'recruit_ying',
        label: '「謝謝指路。前面的荒原很長，要一起走嗎？」',
        sublabel: '招募灰狼遊俠「影」（穿越荒原時大幅減少耗墨）',
        traitTag: '【招募・影】',
        outcomeSpeaker: 'ying',
        outcomeText:
          '灰狼沉默了三息，依舊望著遠處地平線，卻已經邁開步子走到隊伍側翼：「……我叫影。只認路，不認人。只是這段荒原的風太大，你們需要一個開路的。」',
        reward: {
          recruitTraveler: 'ying',
          setFlags: ['ying_recruited'],
          partyInkDelta: 3,
          addJournalNote: '荒原風口的灰狼遊俠「影」加入了隊伍。聽到鈴聲時，他似乎想起過什麼。',
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'ying_ask_bell',
        label: '輕聲詢問他是否聽過這枚鈴的聲音',
        sublabel: '鈴與影之間泛起熟悉微瀾，並邀請同行',
        requiresTraveler: 'ling',
        traitTag: '【鈴・舊緣】',
        outcomeSpeaker: 'ying',
        outcomeText:
          '兜帽下的視線短暫停在銅鈴上一瞬，隨即移開。「……聽過一次。在快變白的時候。」他沒有多說，只把素杖扛上肩頭，靜靜跟在了鈴身後兩步遠處。',
        reward: {
          recruitTraveler: 'ying',
          setFlags: ['ying_recruited'],
          factionChanges: { couriers: 1 },
          addJournalNote: '影低聲承認曾在瀕臨褪色時聽過鈴聲，隨後沉默地成為我們的護路人。',
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act1_unwritten_jiao: {
    id: 'event_act1_unwritten_jiao',
    title: '渡口霧隙裡護著皮囊的黑影',
    subtitle: '廢村與未寫之處・不會搶墨的褪色者',
    act: 1,
    nodeTypes: ['unwritten', 'ruined_village'],
    speaker: 'jiao',
    portraitTravelerId: 'jiao',
    unique: true,
    forbidsFlag: 'jiao_recruited',
    paragraphs: [
      '提燈的光暈推開層層純白，顯出一小塊被世界遺漏的河岸凹地。一團長著蒼白彎角的濃黑輪廓正縮在斷舟旁，黑臉上只餘兩點清晰白眼——明明已褪至空白獸之境，卻沒有朝你們撲來，反而用身體死死護住胸前一只磨破邊角的斜背包。',
      '旁人只聽見枯草般的沙沙聲，唯有兔子「燈」猛地豎起長耳，眼底閃過柔和的驚訝：「等等，別舉杖！他沒有在討墨吃……他在說：『還沒送到……求求風不要把袋子吹開。』」',
    ],
    choices: [
      {
        id: 'recruit_jiao_deng',
        label: '請「燈」輕聲回應他，邀請這位沉默的角獸同行',
        sublabel: '招募褪色者「角」（免疫褪色減益，開啟隱藏結局之線！）',
        requiresTraveler: 'deng',
        traitTag: '【燈・聽語／招募・角】',
        outcomeSpeaker: 'deng',
        outcomeText:
          '燈垂下提燈，用極輕柔的嗓音重複了一遍他的話。那團濃黑毛影頓時靜了下來，兩點白眼小心翼翼望向你們，遲疑著站起身，拄起繫著小布籤的枯木棍，安靜地排進了隊伍最後。',
        reward: {
          recruitTraveler: 'jiao',
          setFlags: ['jiao_recruited'],
          grantPatch: {
            id: 'patch_jiao_ribbon',
            name: '白籤枯草補丁',
            description: '角從木棍上解下的一小條褪色布籤，繫在斗篷上時有種莫名的安心感。',
            motif: 'horns',
            earnedFrom: '在霧隙中結識「角」',
            bonusText: '旅途記憶＋1',
            inkBonus: 2,
          },
          addJournalNote: '在淡水村外的霧隙遇見早已褪至輪廓的角獸「角」。唯獨燈聽得懂他守護著胸前舊斜包的低語。',
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'recruit_jiao_ink',
        label: '將三滴溫墨輕輕滴在他腳邊，示意並無惡意',
        sublabel: '以善意結伴，招募「角」',
        inkCost: 3,
        traitTag: '【招募・角】',
        outcomeSpeaker: 'jiao',
        outcomeText:
          '……（他沒有急著舔舐那三滴墨，只是把黑臉貼近袋口確認完好，再抬起兩點白眼輕輕朝你點了點頭，安靜跟上了隊伍。）',
        reward: {
          recruitTraveler: 'jiao',
          setFlags: ['jiao_recruited'],
          addJournalNote: '以三滴溫墨換來沉默角獸「角」的信任，他護著神秘舊皮囊加入了隊伍。',
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act1_market_tuo: {
    id: 'event_act1_market_tuo',
    title: '貨車旁的無名氂牛',
    subtitle: '行商車隊・什麼都賣的商人',
    act: 'any',
    nodeTypes: ['market', 'station', 'wasteland'],
    speaker: 'tuo',
    portraitTravelerId: 'tuo',
    unique: true,
    forbidsFlag: 'tuo_recruited',
    paragraphs: [
      '數盞紙燈籠垂在停駐路旁的簡陋貨車上，一頭長毛遮眼、背滿鼓脹貨囊的厚實氂牛正撥著小銅秤。車側木牌寫著一行歪扭墨字：「松煙濃墨、舊途殘圖、失主乳名——童叟無欺，唯獨掌櫃之名概不出售。」',
      '看見鈴杖頭的小銅鈴，氂牛哈哈一笑，往茶碗裡添了半勺溫墨湯：「唷，信使公會的小丫頭！這趟往深處走？路上的空白獸越來越兇，要是缺個扛包袱兼砍價的老牛，不妨帶上我！」',
    ],
    choices: [
      {
        id: 'recruit_tuo_and_shop',
        label: '邀請「馱」加入隊伍，並順道逛逛他的行商貨車',
        sublabel: '招募氂牛行商「馱」（市集商品享七折，重盾護衛）並開啟市集',
        traitTag: '【招募・馱】',
        outcomeSpeaker: 'tuo',
        outcomeText:
          '馱乾脆地把貨棚收進大貨囊，順手把幾瓶松煙墨打了個七折塞到櫃面上：「成交！叫我『馱』就行——反正原本的名字我早就賣光啦，這綽號扛起貨來還挺順耳！」',
        reward: {
          recruitTraveler: 'tuo',
          setFlags: ['tuo_recruited'],
          factionChanges: { merchants: 2 },
          addJournalNote: '在墨途上結識賣掉自己名字的氂牛商人「馱」，他背著滿囊貨物成為可靠的護盾。',
        },
        nextNodeAction: 'open_market',
      },
      {
        id: 'just_browse_market',
        label: '先謝過好意，單純看看貨車上的補墨貨物',
        sublabel: '開啟行商市集採購墨瓶與情報',
        outcomeSpeaker: 'tuo',
        outcomeText:
          '「沒事沒事，買賣不成仁義在。挑挑看吧，墨價隨時會漲喔！」',
        reward: {
          factionChanges: { merchants: 1 },
        },
        nextNodeAction: 'open_market',
      },
    ],
  },

  event_act1_ruin_cradle: {
    id: 'event_act1_ruin_cradle',
    title: '無風自晃的半白搖籃',
    subtitle: '廢村巷口・度化或驅散的抉擇',
    act: 1,
    nodeTypes: ['ruined_village'],
    speaker: 'narrator',
    enemyArtId: 'faceless_walker',
    unique: true,
    paragraphs: [
      '半面褪成白紙的泥牆邊，一隻僅餘三四筆輪廓的木搖籃在無風處輕輕晃動。一名早已失去五官的空白獸跪在搖籃旁，伸出顫抖的雙臂想把自己的墨塗進空蕩的被褥，卻越塗越淡。',
      '牠察覺了你們身上濃黑的墨香，喉間發出既像哀求又像嘶鳴的紙裂聲。',
    ],
    choices: [
      {
        id: 'cradle_feed_mercy',
        label: '蹲下身，分出 5 點墨輕輕寫回搖籃上的小名「小滿」',
        sublabel: '不戰而度化，歸還一段名字並獲得斗篷補丁',
        inkCost: 5,
        traitTag: '【餵墨度化】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '濃墨落在空搖籃邊緣，勾出兩個拙樸小字。空白獸的肩頭驟然垮了下來，像終於卸下數十年的焦灼，輕輕向你們躬身一拜，隨即安詳散作一片溫柔墨霧，留下一角繡著小禾穗的襁褓布。',
        reward: {
          returnName: '搖籃小名・小滿',
          factionChanges: { couriers: 1, monks: 1 },
          grantPatch: {
            id: 'patch_cradle_grain',
            name: '小滿襁褓補丁',
            description: '從半白搖籃邊拾起的柔軟細布，縫上斗篷後彷彿能聽見極輕的搖籃曲。',
            motif: 'patch',
            earnedFrom: '度化廢村搖籃旁的空白獸',
            bonusText: '已歸還「小滿」之名',
            inkBonus: 2,
          },
          addJournalNote: '我們沒有驅趕搖籃旁的空白獸，而是替她補回了「小滿」這個名字。',
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'cradle_bell_dispel',
        label: '搖響銅鈴，令牠在記憶徹底腐壞前散去',
        sublabel: '不耗墨，收攏散落於搖籃下的殘墨',
        requiresTraveler: 'ling',
        traitTag: '【鈴・驅散】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '清越的鈴聲震散了白影。搖籃停住晃動，底下留有一小窪尚未乾涸的舊墨。鈴默默拾起，心裡卻莫名有些沉。',
        reward: {
          inkDelta: 8,
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'cradle_fight',
        label: '拔杖戒備，正面迎擊廢村裡的徘徊者',
        sublabel: '進入戰鬥（擊敗或戰場度化可獲戰利墨跡）',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '空洞的輪廓猛然轉身，巷口白霧裡又有幾張失主的殘頁飄然而起！',
        nextNodeAction: 'start_combat',
        combatEncounterId: 'act1_whisper_ruins',
      },
    ],
  },

  event_act1_wasteland_signpost: {
    id: 'event_act1_wasteland_signpost',
    title: '被白風磨平的路碑',
    subtitle: '荒原・替後來者重落一筆',
    act: 1,
    nodeTypes: ['wasteland'],
    speaker: 'narrator',
    unique: true,
    paragraphs: [
      '荒原中央矗立著一塊半人高的石碑，昔日刻寫著「往淡水村・十二里」的字跡幾乎已被白風吹淨，只剩兩三點模糊的黑渣。若沒人重描，再過兩日，連這條墨途也會從紙面上徹底消失。',
    ],
    choices: [
      {
        id: 'signpost_yu_scout',
        label: '讓「羽」貼地觀察草跡，順便抄近路省墨',
        sublabel: '斥候獨有：不耗墨，全隊回復些許行途餘墨',
        requiresTraveler: 'yu',
        traitTag: '【羽・斥候】',
        outcomeSpeaker: 'yu',
        outcomeText:
          '羽蹲在石碑腳下細看枯草倒伏的方向，開心地一拍翅膀：「這裡還有前人推車壓出來的淺印！照著這條弧線走，能省下半日腳程呢。」',
        reward: {
          partyInkDelta: 5,
          inkDelta: 4,
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'signpost_reink',
        label: '耗費 4 點墨，替後來的旅人重新寫上路碑之名',
        sublabel: '維護墨途：提升信使公會好感，獲得「碑文補丁」',
        inkCost: 4,
        traitTag: '【信使職責】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '鈴沾墨一筆一劃重新寫下「往淡水村」。石碑在白原上重新穩穩立住，風吹過碑面時，竟從碑座縫隙滾出一枚前任信使留給後來人的備用墨囊。',
        reward: {
          inkDelta: 10,
          factionChanges: { couriers: 2 },
          grantPatch: {
            id: 'patch_milestone',
            name: '重描路碑補丁',
            description: '以筆鋒穩健的橫豎線縫製，標誌著你曾替陌生旅人留住一條路。',
            motif: 'station',
            earnedFrom: '重寫荒原路碑',
            bonusText: '旅途記憶＋1',
            inkBonus: 2,
          },
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'signpost_deng_lantern',
        label: '請「燈」撥亮鐵燈，照看石碑背面是否藏著古字',
        sublabel: '持燈人獨有：發現前人留下的未寫捷徑線索',
        requiresTraveler: 'deng',
        traitTag: '【燈・照顯】',
        outcomeSpeaker: 'deng',
        outcomeText:
          '燈火映照之下，石碑純白的背面浮出一行極細的墨字——那是前代持燈人留下的補墨藏匿點！你們從碑底取出兩小瓶清澈濃墨。',
        reward: {
          inkDelta: 9,
          partyInkDelta: 3,
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act1_station_wall: {
    id: 'event_act1_station_wall',
    title: '無主信牆上仍溫熱的信',
    subtitle: '舊驛站・尚未變白的姓名',
    act: 1,
    nodeTypes: ['station'],
    speaker: 'narrator',
    unique: true,
    paragraphs: [
      '這座半廢的小驛站也掛著一面無主信牆。絕大多數信封早已淡得像雪，唯有最底排一封落款寫著「給北橋修傘匠・阿福」的信，邊角仍帶著一絲剛封上不久的濃黑。',
      '牆角坐著一位快要看不清嘴鼻的老驛卒，正無力地整理著乾涸硯台。',
    ],
    choices: [
      {
        id: 'wall_take_letter',
        label: '收下這封信，立誓將「阿福」的名字帶往源頭之井',
        sublabel: '歸還新名字，獲老驛卒贈予補墨並提升信使公會好感',
        traitTag: '【收錄姓名】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '老驛卒模糊的輪廓微微一震，將最後半壺硯水倒進你們的行囊：「謝謝……我走不動了。請務必讓這世界記得，北橋邊曾有一個很會補油紙傘的阿福。」',
        reward: {
          returnName: '北橋傘匠・阿福',
          partyInkDelta: 6,
          factionChanges: { couriers: 2 },
          addJournalNote: '從舊驛站收下了「北橋傘匠・阿福」的未寄家書，決意替他歸還入井。',
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'wall_rest_camp',
        label: '替老驛卒點起一盞小燈，就地生火休整片刻',
        sublabel: '小憩補墨並可進行營地夜話',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '驛站火塘重新亮起一星暖意，眾人趁機替斗篷補上針腳，靜靜歇了半晌。',
        reward: {
          partyInkDelta: 4,
        },
        nextNodeAction: 'open_camp',
      },
    ],
  },

  // ==========================================================================
  // ACT 1 CLIMAX — 廢村「淡水村」＆ 第一次金色一瞬！
  // ==========================================================================
  act1_danshui_village: {
    id: 'act1_danshui_village',
    title: '廢村「淡水村」・第一次歸還',
    subtitle: '第一幕終章・金色一瞬',
    act: 1,
    nodeTypes: ['ruined_village'],
    speaker: 'elder',
    portraitTravelerId: 'ling',
    isStoryBeat: true,
    unique: true,
    paragraphs: [
      '河谷裡沒有水聲，也沒有屋瓦。放眼望去，整座淡水村只剩數筆乾枯的屋簷輪廓、一口乾涸石井，以及幾十個靜靜坐在空氣門檻上的「人」——全村早已褪色至「輪」之境，只剩顫抖的墨線與兩點微弱的眼眸，手里還端著早就不存在的茶碗。',
      '僅餘三筆枯墨的老村長拄著無形拐杖走上前，聲音像薄紙在風裡輕輕摩擦：「二十個冬天沒有外人喚過我們的村名了……連我們自己，都快忘了『淡水』是因為河水清甜，還是因為我們早已淡得留不住。」',
      '老人顫抖的輪廓雙手捧出一塊仍凝著最後一點漆黑的木牌——那是整座村莊拼命守到今天的最後一滴墨。「小信使，我們走不到井邊了。請把『淡水村』這三個字帶走吧……只要它能被世界記住，我們明天就散成白紙，也沒關係了。」',
    ],
    choices: [
      {
        id: 'danshui_gold_return',
        label: '雙手接過木牌，搖響銅鈴立下公會「遙歸之誓」',
        sublabel: '歸還「淡水村」之名——觸發全遊戲首次【金色一瞬】，進入第二幕',
        traitTag: '【歸還姓名・金色一瞬】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '鈴跪在乾白的村口，舉杖清搖。銅鈴一響的瞬間，黑白無色的世界彷彿被春日的陽光輕輕劈開——一道溫熱、盛大、令眼眶發酸的純金光暈自木牌綻開，流過每一道空洞的村民輪廓。在金光消逝前的最後半息，所有失去五官的臉龐都柔和地揚起了微笑，像終於聽見遠方有人溫柔喊道：「淡水村，回來了。」隨後整座村莊安詳化作漫天金塵與白雪，只餘一塊帶著河水波紋的補丁，靜靜縫上了鈴的斗篷。',
        reward: {
          returnName: '淡水村',
          triggerColorEvent: 'gold_return',
          partyInkDelta: 10,
          inkDelta: 12,
          letterInkDelta: 10,
          factionChanges: { couriers: 2, monks: 1 },
          setFlags: ['danshui_returned'],
          grantPatch: {
            id: 'patch_danshui_river',
            name: '淡水河紋補丁',
            description: '淡水村歸還入井誓言後留下的河波紋布塊。湊近細聞，彷彿還能聞到甜水與濕泥的氣息。',
            motif: 'village',
            earnedFrom: '第一幕終章・歸還淡水村',
            bonusText: '全隊最大墨量＋3・金色記憶',
            inkBonus: 3,
          },
          addJournalNote: '第一幕終章：我們接過了淡水村的木牌。在那一瞬的金色裡，我第一次明白這趟墨途究竟為何而走。',
        },
        nextNodeAction: 'advance_act',
      },
      {
        id: 'danshui_deng_listen',
        label: '請「燈」俯身聽完每位村民最後想被記住的乳名，再行歸還',
        sublabel: '耗費 3 點墨換取更深的銘記，觸發【金色一瞬】並進入第二幕',
        inkCost: 3,
        requiresTraveler: 'deng',
        traitTag: '【燈・傾聽／金色一瞬】',
        outcomeSpeaker: 'deng',
        outcomeText:
          '燈燃起暖光，一戶戶走過早已消失的門檻，把鐵匠、織女、河邊摸魚孩童的乳名逐一唸給鈴聽。當鈴搖響銅鈴立下遙歸之誓，漫天金光比星火更溫柔地覆過整個河谷——老村長最後望著燈輕聲道謝：「還記得河岸上曾經有棵很香的樹嗎……可惜，種子被一個長角的孩子帶去躲風了。」金光散盡，河谷歸於寧靜。',
        reward: {
          returnName: '淡水村',
          triggerColorEvent: 'gold_return',
          partyInkDelta: 12,
          inkDelta: 15,
          letterInkDelta: 15,
          factionChanges: { couriers: 2, monks: 2 },
          setFlags: ['danshui_returned', 'danshui_seed_hint'],
          grantPatch: {
            id: 'patch_danshui_river',
            name: '淡水河紋補丁',
            description: '淡水村歸還入井誓言後留下的河波紋布塊。村長臨行前曾提及，有個長角的孩子帶走了一粒村裡的種子。',
            motif: 'village',
            earnedFrom: '第一幕終章・傾聽並歸還淡水村',
            bonusText: '全隊最大墨量＋3・金色記憶',
            inkBonus: 3,
          },
          addJournalNote: '燈替淡水村聽完了每一個乳名。老村長說，曾有個長角的孩子帶著村裡最後一粒種子去躲風了……',
        },
        nextNodeAction: 'advance_act',
      },
    ],
  },

  // ==========================================================================
  // ACT 2 EXPLORATION, RECRUITMENT & MORAL DILEMMA EVENTS
  // ==========================================================================
  event_act2_cult_zhou: {
    id: 'event_act2_cult_zhou',
    title: '抱著殘頁逃亡的倦眼黑貓',
    subtitle: '骸原外圍・名冊叛逃者',
    act: 2,
    nodeTypes: ['cult_territory', 'wasteland'],
    speaker: 'zhou',
    portraitTravelerId: 'zhou',
    unique: true,
    forbidsFlag: 'zhou_recruited',
    paragraphs: [
      '幾根插滿白坡的骷髏杖後方，一隻半閉著眼、斗篷扣著五角星扣的黑貓靠著斷碑猛打哈欠，懷裡卻死死攥著一張剛從厚冊上撕下、邊緣還滲著濕墨的羊皮紙。',
      '「喂，信使公會的小狐狸。」她懶洋洋舉起月牙杖指著身後逼近的白霧，「我從骷髏教團偷了半頁『名冊』出來——裡頭寫著骸翁打算怎麼拿買來的名字餵飽那頭大怪物。救我一程，這頁紙和我的咒術都歸你們，成交？」',
    ],
    choices: [
      {
        id: 'zhou_help_bell',
        label: '搖鈴驚散追來的白霧，立刻把「咒」拉進隊伍',
        sublabel: '招募咒術師「咒」（竊墨與名冊詛咒），立獲骸原真相線索',
        inkCost: 2,
        traitTag: '【招募・咒】',
        outcomeSpeaker: 'zhou',
        outcomeText:
          '鈴聲干擾了後方追兵的感應。黑貓利落地翻出石坡，揉著永遠睡不飽的眼角：「謝啦。我叫『咒』。對了——這頁名冊上好像還寫著你們行商熟人賣掉的名字，等紮營時我再慢慢念給你們聽。」',
        reward: {
          recruitTraveler: 'zhou',
          setFlags: ['zhou_recruited', 'zhou_defected'],
          factionChanges: { couriers: 1, cult: -1 },
          addJournalNote: '骷髏教團的叛逃咒師「咒」攜帶著偷來的名冊殘頁加入隊伍，揭露教團正在餵養巨獸「未名」。',
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'zhou_fight_pursuers',
        label: '迎戰緊追在後的骸教巡杖隊，護送「咒」脫身',
        sublabel: '招募「咒」並進入戰鬥（擊退教團巡兵）',
        traitTag: '【招募・咒／迎戰】',
        outcomeSpeaker: 'zhou',
        outcomeText:
          '「喲，挺講義氣嘛！」咒嘴角一勾，月牙杖上的星墜泛起冷墨：「那就讓長老的手下瞧瞧，撕了名冊的貓有多難纏。」',
        reward: {
          recruitTraveler: 'zhou',
          setFlags: ['zhou_recruited', 'zhou_defected'],
          factionChanges: { couriers: 2, cult: -2 },
          addJournalNote: '我們迎戰骸教追兵，救下攜帶名冊殘頁叛逃的咒術師「咒」。',
        },
        nextNodeAction: 'start_combat',
        combatEncounterId: 'act2_cult_patrol',
      },
    ],
  },

  event_act2_wasteland_jiao: {
    id: 'event_act2_wasteland_jiao',
    title: '白岩下獨行的雙角黑影',
    subtitle: '未寫秘徑與荒原・最後一次相逢',
    act: 2,
    nodeTypes: ['unwritten', 'wasteland', 'ruined_village'],
    speaker: 'jiao',
    portraitTravelerId: 'jiao',
    unique: true,
    forbidsFlag: 'jiao_recruited',
    paragraphs: [
      '一片被白風啃得只剩骨架的巨岩底下，一團頂著彎角的濃黑毛羽靜靜蜷著。兩點明亮白眼望向你們的營燈，它非但沒露出空白獸的貪婪，反而小心翼翼把一只舊斜背包推到胸口最裡面。',
      '燈立刻拉住鈴的袖子，長耳微顫：「我聽見他說話了！他在問……剛剛風裡飄過來的，是不是一條甜水河的味道？他是為了一個約定才撐到現在的！」',
    ],
    choices: [
      {
        id: 'act2_recruit_jiao',
        label: '邀請沉默的「角」與隊伍同行',
        sublabel: '招募褪色者「角」（開啟營地夜話與隱藏結局之線！）',
        traitTag: '【招募・角】',
        outcomeSpeaker: 'jiao',
        outcomeText:
          '……（聽見燈輕輕回應了那句關於甜水的低語，黑影緩緩起身，向眾人深深點了點頭，拄著舊木棍安靜走在燈與鈴之間。）',
        reward: {
          recruitTraveler: 'jiao',
          setFlags: ['jiao_recruited'],
          addJournalNote: '在白岩下收留了早已褪成輪廓、卻緊守斜背包的角獸「角」。',
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act2_unwritten_jiao_seed: {
    id: 'event_act2_unwritten_jiao_seed',
    title: '乾河舊稿與皮囊裡的秘密',
    subtitle: '未寫之處・角的個人線索',
    act: 2,
    nodeTypes: ['unwritten', 'ruined_village'],
    speaker: 'jiao',
    portraitTravelerId: 'jiao',
    unique: true,
    requiresFlag: 'jiao_recruited',
    forbidsFlag: 'jiao_seed_discovered',
    paragraphs: [
      '燈火照開這片未寫之處，純白紙面上緩緩浮現出一幅未曾畫完的河谷素描——歪斜的水車、岸邊老樹，竟與第一幕的淡水村如出一轍。',
      '一直安靜跟在隊伍後頭的角忽然停步，胸前舊斜背包微微發抖。他蹲下身，緩緩解開皮扣，從乾草葉裡托出一粒極小的暗色種子。燈紅著眼眶翻譯道：「他說……這就是他一直記得要送回去的東西。等風停了，要種回那條甜水河的岸邊。」',
    ],
    choices: [
      {
        id: 'jiao_seed_vow_now',
        label: '告訴角：「我們已經記住淡水村了——若井太冷，我們陪你回去種下它。」',
        sublabel: '完成「角」的心願約定（解鎖最終【陪伴結局】條件！）',
        traitTag: '【角・隱藏真結局解鎖】',
        outcomeSpeaker: 'deng',
        outcomeText:
          '角的兩點白眼亮得像黑紙上剛落下的星點。燈握緊提燈微笑著說：「他說，這是他褪色之後，第一次覺得前方的路不再那麼白了。」一塊繡著雙芽的補丁，被大家細心縫上了斗篷。',
        reward: {
          setFlags: ['jiao_seed_discovered', 'jiao_quest_complete'],
          advanceQuestFor: 'jiao',
          partyInkDelta: 6,
          grantPatch: {
            id: 'patch_unborn_sprout',
            name: '未萌之芽補丁',
            description: '在未寫之處許下約定後縫上的雙葉補丁，承載著角跨越遺忘守住的一粒種子。',
            motif: 'seed',
            earnedFrom: '未寫之處・角的約定',
            bonusText: '已解鎖「陪伴結局」',
            inkBonus: 3,
          },
          addJournalNote: '我們知道了角包裡裝的是淡水村最後一粒種子，並約定若源頭之井過於殘酷，便陪他轉身回去種下它。',
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act2_market_name_auction: {
    id: 'event_act2_market_name_auction',
    title: '燈籠下的名字拍賣',
    subtitle: '黑市秘攤・名字經濟',
    act: 2,
    nodeTypes: ['market', 'cult_territory'],
    speaker: 'stranger',
    portraitTravelerId: 'tuo',
    unique: true,
    paragraphs: [
      '骸原邊緣最喧鬧的野棚裡，一名戴著空白紙面的黑市販子正高舉一隻細頸玻璃瓶。瓶裡困著一團焦躁打轉的微弱黑霧——那是一個老渡夫在窮途末路時典當的真名：「擺渡人・老渡」。',
      '「十滴濃墨起標！」販子笑聲乾啞，「買回去可以餵給空白獸保命，也可以高價轉賣給骸原教團！或者……哪位旅人想把自己的舊記憶典當給我換墨，我也收喔！」',
    ],
    choices: [
      {
        id: 'auction_tuo_bargain',
        label: '讓「馱」揭穿黑市販子的假秤，以半價買回並歸還名字',
        sublabel: '花費 4 墨贖回「擺渡人・老渡」並進入市集',
        inkCost: 4,
        requiresTraveler: 'tuo',
        traitTag: '【馱・行商】',
        outcomeSpeaker: 'tuo',
        outcomeText:
          '馱抄起行杖敲響木檯，冷哼一聲：「拿注鉛的小秤騙外行？老牛在墨途跑四十年了！」販子臉色發白，只得乖乖交出玻璃瓶。瓶口打開時，那團黑霧向眾人輕輕一揖，化作清名歸入信袋。',
        reward: {
          returnName: '擺渡人・老渡',
          factionChanges: { couriers: 2, merchants: 1 },
          addJournalNote: '馱識破黑市伎倆，替我們贖回了老渡夫被典當的名字。',
        },
        nextNodeAction: 'open_market',
      },
      {
        id: 'auction_buy_fair',
        label: '支付 8 點墨買下玻璃瓶，歸還老渡夫的名字',
        sublabel: '歸還名字、提升信使公會好感並進入市集',
        inkCost: 8,
        traitTag: '【贖名歸還】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '你們湊足墨滴換過瓶子，拔開木塞。鈴輕喚一聲「老渡」，瓶裡的墨霧溫柔舒展成一道舟影，隨風飄往源頭之井。',
        reward: {
          returnName: '擺渡人・老渡',
          factionChanges: { couriers: 2 },
        },
        nextNodeAction: 'open_market',
      },
      {
        id: 'auction_sell_memory',
        label: '典當一段無關緊要的童年小名，換取大量備用墨',
        sublabel: '名字經濟：獲得 16 點公用墨，但心口空落一塊（公會好感下降）',
        traitTag: '【典當記憶】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '販子用細筆從你衣角刮下一縷清墨裝進小瓶，推來沉甸甸的墨囊。交易完成那一刻，你忽然忘記了小時候替自己繫過第一條圍巾的人長什麼樣子。',
        reward: {
          inkDelta: 16,
          factionChanges: { merchants: 2, couriers: -1 },
          addJournalNote: '為了走完墨途，我們在黑市賣掉了一段微小的童年記憶換墨。',
        },
        nextNodeAction: 'open_market',
      },
      {
        id: 'auction_skip_to_market',
        label: '不理會拍賣檯，直接走向正經行商攤位',
        sublabel: '直接開啟行商市集',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '你們穿過嘈雜人群，走到懸著平價布幡的行商攤前。',
        nextNodeAction: 'open_market',
      },
    ],
  },

  event_act2_station_zhong: {
    id: 'event_act2_station_zhong',
    title: '追上墨途的退役老犬',
    subtitle: '末段古亭與遺塚・四十年的舊信袋',
    act: 3,
    nodeTypes: ['station', 'ruined_village'],
    speaker: 'zhong',
    portraitTravelerId: 'zhong',
    unique: true,
    forbidsFlag: 'zhong_recruited',
    paragraphs: [
      '白霧中傳來熟悉的急促腳步聲——竟是背著那隻四十年舊皮信袋、一身粗補丁斗篷的老犬「忠」。他走得爪墊沾滿白塵，卻依舊沒帶長杖，只笑著放下兩壺溫熱的墨茶。',
      '「別那樣盯著老頭子瞧。」忠揉了揉小狐狸的耳朵，語氣裡藏著只有師父才有的執拗，「聽說妳們快走到源頭之井了，我關了起點驛站的大門，想說這把老骨頭至少還能替妳們省點路費、陪妳們看一眼那口黑井。」',
    ],
    choices: [
      {
        id: 'recruit_zhong',
        label: '紅著眼眶接過熱茶，請師父「忠」一同走向源頭之井',
        sublabel: '招募退役信使「忠」（全地圖所有路線行路耗墨減免！）',
        traitTag: '【招募・忠】',
        outcomeSpeaker: 'zhong',
        outcomeText:
          '忠爽朗地拍了拍腰間那隻裝著四十年舊信的皮袋：「好！有老頭子領路，從這兒到源頭之井，哪條坡道最平我閉著眼都知道。」',
        reward: {
          recruitTraveler: 'zhong',
          setFlags: ['zhong_recruited'],
          partyInkDelta: 6,
          factionChanges: { couriers: 2 },
          addJournalNote: '起點驛站的師父「忠」一路追上我們，重新踏上睽違多年的墨途。',
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act2_cult_bone_field: {
    id: 'event_act2_cult_bone_field',
    title: '骸原邊緣不肯歸還的母親',
    subtitle: '教團領地・兩種溫柔的衝突',
    act: 2,
    nodeTypes: ['cult_territory'],
    speaker: 'stranger',
    unique: true,
    paragraphs: [
      '插滿骷髏杖的斜坡旁，一名已淡至「缺」境的老婦抱著一條小孩的碎花墨巾，低聲祈禱著。幾名教團學徒沒有逼她，只是靜靜替她擋著風。',
      '看見信使公會的銅鈴，老婦慌張把墨巾藏進懷裡：「求求你們，別把我兒子的名字拿去歸還！教團的長老說了，如果投進井裡，我就得拿記住他的心事去抵押……我寧可陪著這條巾子一起變白，也不要活著卻忘了他笑起來的樣子！」',
    ],
    choices: [
      {
        id: 'bone_field_respect_cult',
        label: '收起銅鈴，留下兩滴溫墨陪她守住這條墨巾',
        sublabel: '尊重她的選擇（教團好感上升，理解骸翁的立場）',
        inkCost: 2,
        traitTag: '【體諒教團】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '老婦怔怔看著你退後半步，顫抖著將一枚骨珠護身符塞進你手裡：「謝謝你……原來信使裡，也有懂得活人捨不得的人。」',
        reward: {
          inkDelta: 6,
          factionChanges: { cult: 2, monks: 1 },
          addJournalNote: '在骸原遇見寧可一起褪色也不願忘記兒子的母親。骸翁的話，似乎不全是謊言。',
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'bone_field_zhou_lullaby',
        label: '讓「咒」輕聲唸出一段安魂的舊名，撫平墨巾上將散的墨氣',
        sublabel: '咒獨有：不剝奪她的記憶，亦穩定母子殘墨',
        requiresTraveler: 'zhou',
        traitTag: '【咒・安魂】',
        outcomeSpeaker: 'zhou',
        outcomeText:
          '咒垂下倦眼，以月牙杖點出半個殘月印，墨巾上的紋樣頓時清晰了一分。「放心，我不收名，也不歸井。這點小把戲至少能讓它多陪妳過一個冬天。」',
        reward: {
          partyInkDelta: 5,
          factionChanges: { cult: 1, couriers: 1 },
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'bone_field_courier_creed',
        label: '輕聲講述淡水村的金色一瞬，由她自己決定是否託付名字',
        sublabel: '堅守信使信念（公會好感上升，歸還孩童乳名「阿芽」）',
        traitTag: '【信使信念】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '聽見淡水村在金光中安然微笑的故事，老婦流下無墨的清淚，輕輕剪下一角巾尾遞給鈴：「那……請替我記住他叫『阿芽』。這條巾子留給我陪他，名字交給妳帶去見見世界吧。」',
        reward: {
          returnName: '骸原稚子・阿芽',
          factionChanges: { couriers: 2 },
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act2_wasteland_ying_storm: {
    id: 'event_act2_wasteland_ying_storm',
    title: '抹去地平線的白暴',
    subtitle: '中段荒原・過往迴聲',
    act: 2,
    nodeTypes: ['wasteland'],
    speaker: 'narrator',
    unique: true,
    paragraphs: [
      '突如其來的白風捲起漫天紙雪，不過十息，身後的腳印與前方的路標全被擦得乾乾淨淨。白霧中隱約浮現數頭焦躁的深白行者，正循著你們身上未乾的墨味圍上來。',
    ],
    choices: [
      {
        id: 'storm_ying_lead',
        label: '緊跟「影」的背影，從風眼底下的舊墨渠穿行',
        sublabel: '影獨有：零損避開白暴，並發現前人留下的濃墨瓶',
        requiresTraveler: 'ying',
        traitTag: '【影・識途】',
        outcomeSpeaker: 'ying',
        outcomeText:
          '影把素木杖往白雪裡一插，準確勾出一條深埋地下的乾渠。「別鬆開彼此的斗篷。」風歇時，他低聲補了一句：「當年我倒下的地方，就在這陣風往北兩里。」',
        reward: {
          inkDelta: 10,
          partyInkDelta: 4,
          setFlags: ['ying_past_revealed'],
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'storm_deng_burn',
        label: '由「燈」撥旺燈火，硬生生照出一條直線逃離白暴',
        sublabel: '消耗 4 點墨安全突圍',
        inkCost: 4,
        requiresTraveler: 'deng',
        traitTag: '【燈・開路】',
        outcomeSpeaker: 'deng',
        outcomeText:
          '鐵提燈在雪白風暴裡撐開一圈堅定的暖影。走出風眼時，燈的長耳淡了一寸，卻笑著指指前方完好無損的同伴。',
        reward: {
          factionChanges: { couriers: 1 },
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'storm_fight',
        label: '就地結陣，迎戰乘風襲來的深白獸群',
        sublabel: '進入戰鬥（擊敗或度化獲得豐厚墨跡）',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '漫天飛白中，饑渴的輪廓撲面而來！',
        nextNodeAction: 'start_combat',
        combatEncounterId: 'act2_wasteland_pack',
      },
    ],
  },

  event_act2_ruin_mirror_puddle: {
    id: 'event_act2_ruin_mirror_puddle',
    title: '照得出臉孔的雨窪',
    subtitle: '中段廢村・靜水墨鏡',
    act: 2,
    nodeTypes: ['ruined_village'],
    speaker: 'narrator',
    unique: true,
    paragraphs: [
      '一座廢棄水車下積著一窪奇異的漆黑雨水——在無光無影的白境裡，只有極接近源頭之井的水，才會微微反光。一名失去五官的空殼旅人正伏在水邊，拼命想在水面找回自己曾有過的眉眼。',
    ],
    choices: [
      {
        id: 'puddle_feed',
        label: '分予 5 點墨，替他在黑水面上重新描出溫和的眉眼',
        sublabel: '度化空殼旅人，歸還「照水人・阿青」並回復隊伍士氣',
        inkCost: 5,
        traitTag: '【餵墨度化】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '你的指尖在水面畫出兩點安靜的眼眸。空殼旅人望著倒影怔了許久，終於心滿意足地伏身輕觸水面——漣漪散開，他的名字化作清澈濃墨回流進你們的墨壺。',
        reward: {
          returnName: '照水人・阿青',
          partyInkDelta: 7,
          factionChanges: { monks: 1 },
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'puddle_gather',
        label: '趁他退開之際，掬起窪底沉澱的純淨黑水補墨',
        sublabel: '全隊大幅回復墨量',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '冰涼清冽的黑水沁入斗篷，讓眾人發淡的筆觸重新凝重。只是回頭看時，那道空殼已靜靜消失在霧裡。',
        reward: {
          partyInkDelta: 8,
          inkDelta: 6,
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act2_unwritten_ancient_ink: {
    id: 'event_act2_unwritten_ancient_ink',
    title: '紙褶深處的古畫師書齋',
    subtitle: '未寫之處・陳年松煙',
    act: 2,
    nodeTypes: ['unwritten'],
    speaker: 'narrator',
    unique: true,
    paragraphs: [
      '提燈照亮了地圖上一處被對折起來的空白。裡頭藏著一座只剩桌案的古畫師亭子：石硯裡凝著一塊歷經百年仍烏黑發亮的古松煙墨錠，旁側壓著半張標註著「源頭之井」潮汐規律的殘圖。',
      '然而亭外白霧湧動，兩道守護舊齋的遺響正緩緩轉過頭來。',
    ],
    choices: [
      {
        id: 'studio_claim_ink',
        label: '恭敬行禮，只取半錠古墨與殘圖便悄然退去',
        sublabel: '獲得豐厚墨量與「松煙古錠補丁」，免去無謂衝突',
        traitTag: '【敬墨而取】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '亭外白影聽見你們輕緩有禮的腳步，並未追擊。這半錠古墨質地醇厚，足以支撐你們穿越整個骸原。',
        reward: {
          inkDelta: 14,
          partyInkDelta: 5,
          grantPatch: {
            id: 'patch_pine_soot',
            name: '古松煙墨補丁',
            description: '從古畫師書齋拾得的陳年墨布，淡淡松木香氣讓褪色來得更慢。',
            motif: 'ink_drop',
            earnedFrom: '未寫之處・古畫師書齋',
            bonusText: '全隊最大墨量＋2',
            inkBonus: 2,
          },
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'studio_fight_echoes',
        label: '正面度化或擊敗舊齋遺響，將畫師之名帶往井邊',
        sublabel: '進入戰鬥（勝出可獲額外戰利墨跡）',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '殘影提起無毛舊筆，向闖入紙褶的旅人揮落漆黑筆鋒！',
        reward: {
          returnName: '古畫師・松煙子',
        },
        nextNodeAction: 'start_combat',
        combatEncounterId: 'act2_unwritten_echoes',
      },
    ],
  },

  // ==========================================================================
  // ACT 2 CLIMAX — 骸原深處（骸翁論辯、咒的揭露、巨獸「未名」）
  // ==========================================================================
  act2_haiyuan_climax: {
    id: 'act2_haiyuan_climax',
    title: '骸原深處・無補丁的長老與「未名」',
    subtitle: '第二幕終章・記憶歸誰所有',
    act: 2,
    nodeTypes: ['cult_territory'],
    speaker: 'haiweng',
    portraitTravelerId: 'haiweng',
    isStoryBeat: true,
    unique: true,
    paragraphs: [
      '成千上萬根骷髏長杖如林般插滿蒼白原野，每根杖下都埋著一位被教團攔下、不肯交予黑井的亡者。祭壇盡頭，巨角蒼鬚的公羊長老「骸翁」靜靜候著——他破舊的長袍上空空蕩蕩，沒有縫過任何一塊代表「歸還」的補丁。',
      '「小狐狸，把懷裡那封快要變白的信燒了吧。」骸翁的聲音沉痛而清亮，像一口敲裂的古鐘，「公會教你們說『送達即被記住』，可他們敢告訴你井邊的真相嗎？那口井從不白送永恆——歸還一滴墨，活人就得抵押一段記憶，徹底忘記曾愛過的人！歸還不是救贖，是把記憶從活人手裡活生生奪走！」',
      '話音未落，腳下白原劇烈震顫！被教團以無數買來、偷來的名字長年餵養的巨大空白獸「未名」掙裂骨林鎖鏈，從漆黑裂谷緩緩探出空洞無底的龐大輪廓——數百個名字在牠腹中同時哀鳴，其中竟隱約夾雜著馱三十年前賣掉的那聲舊名！',
    ],
    choices: [
      {
        id: 'haiyuan_zhou_disrupt',
        label: '展開「咒」偷來的名冊殘頁，撕碎鎖住「未名」的偽名咒印！',
        sublabel: '咒獨有：振奮全隊並補墨，直面巨獸「未名」',
        requiresTraveler: 'zhou',
        traitTag: '【咒・破冊／迎戰未名】',
        outcomeSpeaker: 'zhou',
        outcomeText:
          '咒冷笑著高舉殘頁，星扣在白風裡獵獵作響：「長老，你說不想讓井奪走記憶——可你把馱大叔跟這幾百個人的名字塞進怪物肚子裡，又有什麼分別？」殘頁化作墨刃斬斷鎖鏈，全隊氣勢大振，迎向狂怒的巨獸！',
        reward: {
          partyInkDelta: 8,
          factionChanges: { couriers: 2, cult: -1 },
          setFlags: ['zhou_defected', 'tuo_name_revealed'],
        },
        nextNodeAction: 'start_combat',
        combatEncounterId: 'boss_unnamed_titan',
      },
      {
        id: 'haiyuan_reject_fight',
        label: '「被關在怪物肚子裡的名字，也絕不是活著！」——迎戰「未名」',
        sublabel: '正面對決第二幕首領：巨大空白獸「未名」（可擊敗或餵墨度化）',
        traitTag: '【信使之怒／迎戰未名】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '鈴握緊枯枝鈴杖，無論前方井邊等著什麼代價，她絕不能讓這幾百個名字淪為教團吞井的飼料。若「咒」尚未入隊，此時一隻倦眼黑貓忽然翻落祭壇，扯出偷來的名冊殘頁並肩站到你們身旁！',
        reward: {
          recruitTraveler: 'zhou',
          setFlags: ['zhou_recruited', 'zhou_defected', 'tuo_name_revealed'],
          factionChanges: { couriers: 2 },
        },
        nextNodeAction: 'start_combat',
        combatEncounterId: 'boss_unnamed_titan',
      },
      {
        id: 'haiyuan_listen_pact',
        label: '沉默收下骸翁遞出的骨印，再聯手壓制失控暴走的「未名」',
        sublabel: '傾聽教團立場（大幅提升教團好感），隨後平息失控的「未名」',
        traitTag: '【骸教骨印／迎戰未名】',
        outcomeSpeaker: 'haiweng',
        outcomeText:
          '骸翁眼中掠過一絲意外的寬慰，將一枚溫熱羊骨印放入你掌心：「等你走到井邊看清代價，若回心轉意，舉起此印即可喚我。——眼下先合力摁住失控的未名吧！」',
        reward: {
          recruitTraveler: 'zhou',
          setFlags: ['zhou_recruited', 'zhou_defected', 'haiweng_pact_offered', 'tuo_name_revealed'],
          factionChanges: { cult: 3 },
          partyInkDelta: 6,
        },
        nextNodeAction: 'start_combat',
        combatEncounterId: 'boss_unnamed_titan',
      },
    ],
  },

  act2_haiyuan_aftermath: {
    id: 'act2_haiyuan_aftermath',
    title: '骸原餘燼・長老的目送',
    subtitle: '第二幕尾聲・邁向世界盡頭',
    act: 2,
    nodeTypes: ['cult_territory'],
    speaker: 'haiweng',
    portraitTravelerId: 'haiweng',
    isStoryBeat: true,
    unique: true,
    paragraphs: [
      '「未名」沉寂下來，骨林間飄散著被釋放的無數微弱名諱，像一場下不完的黑雪。馱仰頭聽著風裡極輕一聲早已陌生的呼喚，嘴角安靜地彎了一彎——三十年前賣給骸翁的那筆舊帳，終於算清了。',
      '骸翁沒有再阻攔。他拾起裂了一道細紋的羊骨杖，目光久久停在鈴胸口那封淡得幾乎透明的無名信上。',
      '「去吧，小狐狸。穿過這片骨原，再往西就是世界盡頭的反光黑井。等你聽守井的老熊貓說完一切、也看清那封信究竟是誰寫的之後……如果那時你仍覺得冷井配得上你們的眼淚，老夫無話可說。但如果你不甘心，骸原的燈火永遠為你留著。」',
    ],
    choices: [
      {
        id: 'haiyuan_advance_act3',
        label: '向骸原與過往道別，踏入通往「源頭之井」的極白邊界',
        sublabel: '全隊重整補墨，邁入第三幕・井邊',
        traitTag: '【前往第三幕】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '遠方刺目的白盡頭，第一次浮出一點極小卻清晰反光的黑。眾人相互理了理斗篷上的補丁，迎著無聲之風走向最後一段墨途。',
        reward: {
          partyInkDelta: 12,
          inkDelta: 14,
          letterInkDelta: 10,
          returnName: '骸原獲釋之百名',
          grantPatch: {
            id: 'patch_haiyuan_bone',
            name: '骸原釋名補丁',
            description: '離開骸原時縫上的粗麻補丁，提醒著你們：記憶不僅是名字，也是活人的溫度。',
            motif: 'skull',
            earnedFrom: '第二幕終章・穿越骸原',
            bonusText: '全隊最大墨量＋3',
            inkBonus: 3,
          },
          addJournalNote: '第二幕終章：我們穿越了骸原，也明白了骸翁為何憎恨黑井。前方就是世界盡頭的源頭之井。',
        },
        nextNodeAction: 'advance_act',
      },
    ],
  },

  // ==========================================================================
  // ACT 3 EXPLORATION & PRE-CLIMAX EVENTS
  // ==========================================================================
  event_act3_unwritten_danshui_echo: {
    id: 'event_act3_unwritten_danshui_echo',
    title: '極白盡頭的甜水殘頁',
    subtitle: '未寫之處與廢聚・命運的分岔',
    act: 3,
    nodeTypes: ['unwritten', 'ruined_village'],
    speaker: 'narrator',
    portraitTravelerId: 'jiao',
    unique: true,
    paragraphs: [
      '距離源頭之井僅剩數里之遙，提燈照開了全白境最後一道折疊起來的紙縫。裡頭飄浮著幾片未被抹淨的河谷濕泥氣息，以及半句上一輪旅人用抖顫筆跡刻下的感嘆：「如果井只能換來沒有臉的永恆，那活著的陪伴究竟算什麼？」',
    ],
    choices: [
      {
        id: 'act3_jiao_final_bond',
        label: '握住「角」護在胸前的斜背包，立誓無論井邊如何都陪他回淡水村',
        sublabel: '完成「角」的個人心願——正式解鎖隱藏【陪伴結局】！',
        requiresTraveler: 'jiao',
        forbidsFlag: 'jiao_quest_complete',
        traitTag: '【角・陪伴結局解鎖】',
        outcomeSpeaker: 'jiao',
        outcomeText:
          '……（在純白的紙縫裡，角打開舊斜背包，露出那粒來自淡水村的乾燥種子。兩點白眼溫柔望著你，彷彿整趟漫長無聲的旅途，就為了等這一句「我們陪你回去」。）',
        reward: {
          setFlags: ['jiao_seed_discovered', 'jiao_quest_complete'],
          advanceQuestFor: 'jiao',
          partyInkDelta: 8,
          grantPatch: {
            id: 'patch_unborn_sprout',
            name: '未萌之芽補丁',
            description: '在世界盡頭的紙縫裡縫上的雙葉針腳。你答應了角，要陪他把那粒種子帶回淡水村。',
            motif: 'seed',
            earnedFrom: '第三幕未寫之處・角的約定',
            bonusText: '已解鎖隱藏「陪伴結局」',
            inkBonus: 3,
          },
          addJournalNote: '在源頭之井外的紙縫裡，我們與角立下約定：若井的代價太過殘酷，便陪他把種子帶回淡水村。',
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'act3_take_prev_cycle_ink',
        label: '收下上一輪信使留在此處的濃墨與字條',
        sublabel: '大幅回復全隊墨量與公用墨',
        traitTag: '【前輪遺墨】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '鈴展開那張字條，指尖忽地一顫——上頭的字跡竟與自己胸口那封無名信極為相似，彷彿有人早在很久以前便走過同樣的路，並替她藏好了這壺最後的濃墨。',
        reward: {
          partyInkDelta: 10,
          inkDelta: 15,
          addJournalNote: '我在井邊紙縫裡拾到了上一輪信使藏好的墨壺，那字跡熟悉得令人心驚。',
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act3_wasteland_white_choir: {
    id: 'event_act3_wasteland_white_choir',
    title: '背對黑井而行的歸人列隊',
    subtitle: '極白邊界・抵押過記憶的人',
    act: 3,
    nodeTypes: ['wasteland'],
    speaker: 'narrator',
    enemyArtId: 'hollow_pilgrim',
    unique: true,
    paragraphs: [
      '一群衣著整潔、墨色濃黑得近乎不自然的旅人與你們擦肩而過。他們身上不曾褪色，卻每個人都眼神空茫，不停低聲自言自語：「我剛才送完一封很重要的信……可我忘了是要送給誰的。我住在哪裡來著？」',
      '他們是曾在源頭之井完成歸還的先驅者。其中兩道迷茫太久的身影忽然轉身，試圖從你們身上聞出回家的線索。',
    ],
    choices: [
      {
        id: 'choir_jiao_hum',
        label: '請「角」發出溫柔的低鳴，安撫這些失去記憶的先行者',
        sublabel: '角獨有：不戰而度化，歸還名字並獲全隊補墨',
        requiresTraveler: 'jiao',
        traitTag: '【角・同類低鳴】',
        outcomeSpeaker: 'jiao',
        outcomeText:
          '……（枯草般的低鳴迴盪在極白邊界。那些空茫的歸人停下腳步，彷彿從角的黑影裡感受到一種不求回報的溫柔，安靜讓出道路並留下一袋餘墨。）',
        reward: {
          returnName: '歸井先驅・白衣客',
          partyInkDelta: 7,
          inkDelta: 8,
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'choir_feed_comfort',
        label: '分出 5 點墨，替他們在衣角寫下起點驛站的方向',
        sublabel: '慈悲之舉：歸還名字並提升僧團與公會好感',
        inkCost: 5,
        traitTag: '【指引歸途】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '鈴在他們袖口細細寫下「往東，見老犬驛站即止」。為首的歸人望著墨字怔了半息，輕聲道了句謝，便帶領列隊朝東方的墨途慢慢走去。',
        reward: {
          returnName: '歸井先驅・白衣客',
          factionChanges: { couriers: 1, monks: 2 },
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'choir_fight',
        label: '列陣迎戰失控索問的井前空影',
        sublabel: '進入戰鬥',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '困惑終究化作對答案的饑渴，空影們高舉殘杖撲上紙面！',
        nextNodeAction: 'start_combat',
        combatEncounterId: 'act3_white_margin',
      },
    ],
  },

  event_act3_ruin_last_mailbox: {
    id: 'event_act3_ruin_last_mailbox',
    title: '世界邊緣最後一座木信箱',
    subtitle: '末站廢村・火漆餘溫',
    act: 3,
    nodeTypes: ['ruined_village'],
    speaker: 'narrator',
    unique: true,
    paragraphs: [
      '再往前走，便再也沒有屋舍與路碑。孤零零立在白雪裡的最後一座公會木信箱半掩著門，裡頭放著一卷尚未開封的舊火漆與幾瓶完好的松煙濃墨，信箱內壁刻著歷代抵達此處的信使所留的短句：',
      '「走到這裡，就算忘了是誰寫的信，別忘記跟你一起生過火的朋友。」',
    ],
    choices: [
      {
        id: 'mailbox_take_supplies',
        label: '取走備用濃墨，並在信箱內壁刻下全隊的名字',
        sublabel: '大幅補墨，獲得「末站火漆補丁」',
        traitTag: '【刻名留念】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '眾人輪流在粗糙木壁上刻下自己的名字——輪到角時，他不會寫字，便輕輕按下兩道小小的彎角印。背著滿溢的餘墨，你們望見了近在咫尺的黑井輪廓。',
        reward: {
          partyInkDelta: 9,
          inkDelta: 10,
          grantPatch: {
            id: 'patch_last_mailbox',
            name: '末站火漆補丁',
            description: '取自世界盡頭最後一座木信箱的舊封布，印著眾人並肩刻下的印記。',
            motif: 'envelope',
            earnedFrom: '末站木信箱留名',
            bonusText: '全隊最大墨量＋2',
            inkBonus: 2,
          },
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act3_station_monk_shrine: {
    id: 'event_act3_station_monk_shrine',
    title: '三百年不冷的竹茶亭',
    subtitle: '井前古亭・守井僧團遺址',
    act: 3,
    nodeTypes: ['station'],
    speaker: 'narrator',
    portraitTravelerId: 'shou',
    unique: true,
    paragraphs: [
      '通往源頭之井的最後一座休憩亭由細竹搭成，柱上掛著幾串磨得發亮的木念珠。石桌上擺著一壺仍在冒著微白熱氣的清茶，顯然守井的老僧每天都會走來替即將赴約的旅人溫一次水。',
    ],
    choices: [
      {
        id: 'shrine_yuan_resonate',
        label: '讓「圓」將空環木杖輕觸亭中井石，傾聽源井的脈動',
        sublabel: '圓獨有：源井血脈共鳴，大幅回復全隊墨量並獲僧團敬意',
        requiresTraveler: 'yuan',
        traitTag: '【圓・源井血脈】',
        outcomeSpeaker: 'yuan',
        outcomeText:
          '空環與古石相碰的剎那，圓眼中閃過一縷清澈墨光：「我聽見了……這口井並不是惡意的。它只是太孤獨，只能靠記住和忘記來維持這個世界的平衡。」全隊的疲憊在茶香與墨韻裡一掃而空。',
        reward: {
          partyInkDelta: 12,
          factionChanges: { monks: 3 },
          setFlags: ['well_lineage_awakened'],
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'shrine_drink_tea',
        label: '合十致意，共飲這壺守井人溫好的清茶',
        sublabel: '回復全隊墨量並提升守井僧團好感',
        traitTag: '【敬守井人】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '溫熱的茶湯落腹，連瀕淡的斗篷邊緣都重新染回沉黑。你們知道，前方坐著的那位老僧已等了三百年。',
        reward: {
          partyInkDelta: 9,
          factionChanges: { monks: 2 },
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_act3_camp_eve: {
    id: 'event_act3_camp_eve',
    title: '井前最後一夜',
    subtitle: '末途營地・傾訴心願之刻',
    act: 3,
    nodeTypes: ['camp'],
    speaker: 'ling',
    portraitTravelerId: 'ling',
    unique: true,
    paragraphs: [
      '再往前一步，便是源頭之井。今晚的營火顯得特別安靜，連風也似在屏息等待你們的決定。每個人斗篷上都縫滿了一路走來的補丁——有淡水村的河波，有度化空白獸留下的線腳，也有彼此在黑夜裡縫給對方的牽掛。',
      '「明天就要打開這封信了。」鈴抱著膝蓋輕聲說，「今晚，讓我們好好補一次墨，再把還沒說完的話說完吧。」',
    ],
    choices: [
      {
        id: 'eve_open_camp',
        label: '坐進營火光圈，休整補墨並聆聽最後的營地夜話',
        sublabel: '進入營地（完成未盡的夜話與約定，迎接終章）',
        traitTag: '【最後的營火】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '提燈垂亮，炭火微暖。在踏上最後那段反光石階前，所有旅人都緊緊靠在了一起。',
        reward: {
          partyInkDelta: 6,
        },
        nextNodeAction: 'open_camp',
      },
    ],
  },

  // ==========================================================================
  // ACT 3 CLIMAX PART 1 — 源頭之井與守的三百年守望
  // ==========================================================================
  act3_source_well: {
    id: 'act3_source_well',
    title: '源頭之井・三百年守望與代價真相',
    subtitle: '第三幕終章（上）・反光的黑水',
    act: 3,
    nodeTypes: ['well'],
    speaker: 'shou',
    portraitTravelerId: 'shou',
    isStoryBeat: true,
    unique: true,
    paragraphs: [
      '白紙的世界在這裡戛然而止。一道古樸石砌井欄靜靜嵌於純白盡頭，井內黑水沉靜無波，卻奇異地映照著光——那是全白境裡唯一能照見面容的鏡面。',
      '盤坐於石階前的熊貓武僧「守」緩緩睜眼，竹杖上的流蘇靜止不動，三百年的疲憊與慈悲全沉在他深黑的眼眶裡。',
      '「止步吧，年輕的信使。」守合十低語，「在你們把信投入黑水前，貧僧必須說出最後一個秘密——源頭之井從不白白賜予『被記住』。歸還多少墨，就必須由活人自願留下一段等重的記憶作抵押。抵押之後，你將徹底忘記那段記憶裡的人、忘記他的聲音，也忘記你為何走上這條墨途。三百年來，無數旅人含笑轉身，再也想不起自己曾愛過誰。……即便如此，你們仍要走到井邊嗎？」',
    ],
    choices: [
      {
        id: 'well_peaceful_yuan',
        label: '讓「圓」上前輕觸井畔石階，以源井血脈與三百年老僧對話',
        sublabel: '圓或僧團好感達標：免於一戰，守流淚側身讓出黑井',
        requiresTraveler: 'yuan',
        traitTag: '【圓・源井血脈】',
        outcomeSpeaker: 'shou',
        outcomeText:
          '守望見小龍袍角躍動的純正原墨，微微一震，隨即合十垂首：「原來三百年前溢出井欄的血脈，竟長得這麼大了。不必試劍了——帶著井血走過萬里而未曾迷失的孩子，已有資格看這面黑鏡。」他緩緩讓開石階。',
        reward: {
          factionChanges: { monks: 2 },
          setFlags: ['well_keeper_passed'],
        },
        nextNodeAction: 'chain_event',
        chainEventId: 'act3_well_reckoning',
      },
      {
        id: 'well_ring_bell_for_shou',
        label: '不舉兵刃——耗費 3 點墨，單獨為孤坐三百年的守井僧搖響一聲溫柔的鈴',
        sublabel: '喚起三百年無人呼喚的守井人，以慈悲通過井畔石階',
        inkCost: 3,
        traitTag: '【鈴・喚名於守】',
        outcomeSpeaker: 'shou',
        outcomeText:
          '清越而不帶敵意的鈴聲在水面盪開細紋。三百年來，從沒有旅人不是為了求永恆、而單純為了喚他一聲而停步。熊貓老僧閉目良久，輕輕收起橫在路中的竹杖：「善哉……三百年沒人替貧僧喚過名了。去吧，打開妳懷裡那封信，自己看看答案。」',
        reward: {
          factionChanges: { monks: 2 },
          setFlags: ['well_keeper_passed'],
        },
        nextNodeAction: 'chain_event',
        chainEventId: 'act3_well_reckoning',
      },
      {
        id: 'well_duel_shou',
        label: '「我們一路走到這裡，自有承擔一切代價的覺悟——請賜教！」',
        sublabel: '正面迎戰第三幕首領：守・三百年守井僧',
        traitTag: '【試煉之戰】',
        outcomeSpeaker: 'shou',
        outcomeText:
          '守緩緩起身，垂穗竹杖平舉胸前，黑水隨之生出細密波紋：「既如此，便讓貧僧親手秤一秤，你們這一路縫上的補丁，究竟有多沉吧。」',
        nextNodeAction: 'start_combat',
        combatEncounterId: 'boss_well_keeper',
      },
    ],
  },

  // ==========================================================================
  // ACT 3 CLIMAX PART 2 — 無名之信的驚人真相 ＆ 最終三大結局抉擇！
  // ==========================================================================
  act3_well_reckoning: {
    id: 'act3_well_reckoning',
    title: '黑鏡之前的筆跡・最終抉擇',
    subtitle: '第三幕終章（下）・無名之信的真相',
    act: 3,
    nodeTypes: ['well'],
    speaker: 'ling',
    portraitTravelerId: 'ling',
    isStoryBeat: true,
    unique: true,
    paragraphs: [
      '鈴踏上最後一級石階，低頭望向反光的黑井，終於拆開胸口那封一路漸漸變淡的無名信。',
      '黑水的微光映上信紙，淡如煙霧的墨痕驟然清晰了一息——鈴渾身一僵。每一筆收尾處那一點向左輕挑的小習慣、像跪在營火邊用柳炭急急寫就的筆壓……她太熟悉了。這封沒有收件人、也沒有寄件人的信，字跡分明是她自己的。',
      '信紙上只寫著短短幾行字：\n「給下一輪的我：若妳讀到這裡，代表上一次的我終究沒能走到井邊，或在井畔把一切都抵押給了遺忘。我不記得最初為何出發，只記得路上並肩走過的風、怕高卻愛探路的小鳥、燃燒自己的燈火、和每一塊縫上斗篷的補丁。如果有一天連我也褪成純白，別為我難過。把這封信投進井裡，換大家不再褪色——或者，如果妳遇見比永恆更值得陪在身邊的人，就別再問井要答案了。」',
      '黑井靜默如鏡。遠方骸原的骨燈仍在微閃。身後，一路同行的夥伴安靜站在白風裡，把最後一筆落墨的選擇，全然交到了鈴的掌心。',
    ],
    choices: [
      {
        id: 'ending_choice_companionship',
        label: '【陪伴結局・隱藏真結局】合上信封，轉身陪「角」回到淡水村，種下那粒種子',
        sublabel: '不問冷井，不從骸教——讓純白世界開出第一抹前所未見的「綠」',
        requiresTraveler: 'jiao',
        requiresFlag: 'jiao_quest_complete',
        traitTag: '【隱藏真結局・白紙生綠】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '鈴望著上一輪自己寫下的最後一句話，眼淚無聲滑過毛茸茸的狐狸臉頰。她輕輕折回信封收進懷裡，轉身牽起角溫柔的輪廓爪子：「我不投井了。我們回家，去淡水村把種子埋進土裡。」',
        reward: {
          triggerColorEvent: 'green_sprout',
          addJournalNote: '終章抉擇：我們拒絕了冷井與教團，陪角回到淡水村種下種子，見證白紙生綠。',
        },
        nextNodeAction: 'trigger_ending',
        endingId: 'companionship',
      },
      {
        id: 'ending_choice_delivery',
        label: '【送達結局】將無名之信投入源頭之井，以自己的回憶抵押全隊與萬名長存',
        sublabel: '履行信使之誓——喚起盛大【金色一瞬】，讓所有人與歸還之名永不褪色',
        traitTag: '【標準結局・金色一瞬】',
        outcomeSpeaker: 'ling',
        outcomeText:
          '鈴最後深深看了一眼並肩走來的夥伴，微笑著將自己上一輪的信送入黑鏡般的水面：「忘記為何出發也沒關係……只要你們的名字永遠留在這裡，就夠了。」',
        reward: {
          triggerColorEvent: 'gold_return',
          returnName: '無名之信・上一輪的鈴',
          addJournalNote: '終章抉擇：鈴將自己寫給自己的無名信投入源頭之井，以忘記起點換來眾人永恆不褪。',
        },
        nextNodeAction: 'trigger_ending',
        endingId: 'delivery',
      },
      {
        id: 'ending_choice_cult',
        label: '【教團結局】拒絕冷井的殘酷代價，將信與名冊交予骸翁，令「未名」吞井',
        sublabel: '終結褪色災難——世界永不變淡，但此後一切記憶皆須向教團租借',
        traitTag: '【教團結局・未名吞井】',
        outcomeSpeaker: 'haiweng',
        outcomeText:
          '鈴退離黑井一步，舉起名冊與無名信望向骸原盡頭。遠處傳來公羊長老蒼涼的呼應與巨獸翻湧之聲——從今日起，再沒有人會被迫忘記愛過誰，代價由整個世界共同償還。',
        reward: {
          addJournalNote: '終章抉擇：我們拒絕將記憶抵押給冷井，任由「未名」吞沒源頭之井，開啟了骸原新曆。',
        },
        nextNodeAction: 'trigger_ending',
        endingId: 'cult',
      },
    ],
  },

  // ==========================================================================
  // REPEATABLE AMBIENT FALLBACK EVENTS (act: 'any', unique: false)
  // ==========================================================================
  event_any_wasteland_drift: {
    id: 'event_any_wasteland_drift',
    title: '白原風起・浮墨拾遺',
    subtitle: '荒原行途・零散殘墨',
    act: 'any',
    nodeTypes: ['wasteland'],
    speaker: 'narrator',
    unique: false,
    paragraphs: [
      '白風掠過稀疏草線，捲起幾縷尚未徹底消散的古墨塵埃。遠處隱約有一道空白獸的輪廓駐足觀望，似在遲疑是否該靠近你們的鈴聲。',
    ],
    choices: [
      {
        id: 'drift_gather_quietly',
        label: '屏息收攏草叢裡殘留的微墨，緩步繞行',
        sublabel: '安穩補回些許公用墨與隊伍狀態',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '你們輕手輕腳將幾滴清墨收入行囊，避開了白霧深處那道孤獨的視線。',
        reward: {
          inkDelta: 6,
          partyInkDelta: 3,
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'drift_feed_passerby',
        label: '朝風口滴下 3 點溫墨，送給遠處不敢靠近的空白獸',
        sublabel: '微小的慈悲：獲得僧團好感與心神安定',
        inkCost: 3,
        traitTag: '【留墨予白】',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '那道遙遠的輪廓低頭輕觸你們留下的墨跡，靜靜站立片刻後，緩緩消融於和緩的白風之中。',
        reward: {
          partyInkDelta: 5,
          factionChanges: { monks: 1 },
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'drift_confront',
        label: '上前試探徘徊於荒原的空白獸',
        sublabel: '進入戰鬥',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '饑渴的輪廓被腳步聲驚動，自白原草線間撲了出來！',
        nextNodeAction: 'start_combat',
        combatEncounterId: 'act1_wasteland_walkers',
      },
    ],
  },

  event_any_ruin_hearth: {
    id: 'event_any_ruin_hearth',
    title: '無頂殘屋裡的冷灶',
    subtitle: '廢村偶遇・昔日煙火',
    act: 'any',
    nodeTypes: ['ruined_village'],
    speaker: 'narrator',
    unique: false,
    paragraphs: [
      '一座屋頂已經褪成白天的殘屋中央，只剩半圈黑線勾出的石灶。灶灰早已冰冷，旁邊卻整齊擺著兩隻完好無缺的小墨碗，彷彿主人只是臨時出門打水。',
    ],
    choices: [
      {
        id: 'hearth_rest_briefly',
        label: '靠著石灶短暫歇腳，整理斗篷與行囊',
        sublabel: '全隊回復墨量',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '片刻靜坐讓疲憊稍緩。臨走前，你們把兩隻小碗輕輕扣好，免得白風吹進灰塵。',
        reward: {
          partyInkDelta: 6,
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'hearth_search_ink',
        label: '細查灶台縫隙，尋找遺留的古墨錠',
        sublabel: '獲得公用墨儲備',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '你們在灶腳石塊下找到一小塊乾燥完好的舊墨條，恰好能供沿途應急。',
        reward: {
          inkDelta: 9,
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },

  event_any_station_kettle: {
    id: 'event_any_station_kettle',
    title: '無人亭下的溫水壺',
    subtitle: '墨途驛站・前人餘溫',
    act: 'any',
    nodeTypes: ['station'],
    speaker: 'narrator',
    unique: false,
    paragraphs: [
      '簡陋的驛亭柱上掛著一隻小鐵壺，底下壓著前一位路過信使寫的便條：「爐火剛滅不久，若後來人墨淺，壺裡尚餘半盞松煙茶，請自取。」',
    ],
    choices: [
      {
        id: 'kettle_drink',
        label: '共飲半盞松煙茶，再添上兩句祝福留給後來人',
        sublabel: '全隊回復墨量並獲信使公會好感',
        outcomeSpeaker: 'ling',
        outcomeText:
          '茶香帶著淡淡松煙味。鈴笑著在紙背補寫一句「一路順風」，把便條重新壓回壺底。',
        reward: {
          partyInkDelta: 7,
          inkDelta: 4,
          factionChanges: { couriers: 1 },
        },
        nextNodeAction: 'return_to_map',
      },
      {
        id: 'kettle_camp',
        label: '趁亭內避風，點燈紮營休整並聊一會兒夜話',
        sublabel: '進入營地休整',
        outcomeSpeaker: 'narrator',
        outcomeText:
          '亭外白風呼嘯，亭內小燈安穩如豆。',
        reward: {
          partyInkDelta: 3,
        },
        nextNodeAction: 'open_camp',
      },
    ],
  },

  event_any_unwritten_margin: {
    id: 'event_any_unwritten_margin',
    title: '純白頁緣的靜止墨露',
    subtitle: '未寫之處・遺落之墨',
    act: 'any',
    nodeTypes: ['unwritten'],
    speaker: 'narrator',
    unique: false,
    paragraphs: [
      '提燈的暖光穿透沒有落筆的空白紙層，照出幾顆懸停在半空的圓潤濃墨——那是世界在落筆之初不小心滴落在頁緣、從未被誰支取過的原初墨露。',
    ],
    choices: [
      {
        id: 'margin_collect_dew',
        label: '小心收攏這幾滴原初墨露，分與全隊潤墨',
        sublabel: '大幅補充隊伍墨量與公用墨',
        traitTag: '【未寫之惠】',
        outcomeSpeaker: 'deng',
        outcomeText:
          '墨露滑入行囊時清亮無聲，眾人發白的衣角與眉眼頓時濃重如新。',
        reward: {
          inkDelta: 12,
          partyInkDelta: 8,
        },
        nextNodeAction: 'return_to_map',
      },
    ],
  },
};

export const EVENT_LIST: NarrativeEvent[] = Object.values(EVENTS);

export function getEventById(id: string): NarrativeEvent | undefined {
  return EVENTS[id];
}
