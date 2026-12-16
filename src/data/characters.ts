import {
  TRAVELER_PORTRAIT_PATHS,
  type EndingId,
  type TravelerDefinition,
  type TravelerEpilogueMap,
  type TravelerId,
} from '../types/game';

export const TRAVELERS: Record<TravelerId, TravelerDefinition> = {
  ling: {
    id: 'ling',
    name: '鈴',
    title: '無名信的狐狸信使',
    species: '狐狸',
    role: '信使',
    signatureItem: '枯枝鈴鐺杖',
    portraitPath: TRAVELER_PORTRAIT_PATHS.ling,
    symbol: 'bell',
    faction: 'couriers',
    maxInk: 44,
    startingInk: 44,
    startsRecruited: true,
    unlockableFromStart: true,
    bio: '披著綴滿白補丁的舊斗篷，杖頭繫著一枚失了光澤的小銅鈴。她接下了一封沒有收件人、也沒有寄件人的信；每過一夜，信封上的墨跡便淡去一分。',
    storyHook: '鈴聲是她唯一記得的、關於寄信人的事。她以為自己只是替陌生人跑腿，卻不知那筆跡為何令她每看一眼都心口微酸。',
    passive: {
      id: 'passive_ling_bell',
      name: '呼名清鈴',
      description: '鈴聲模仿呼喚名字的韻律。鈴類技能對空白獸必定造成驚退，並安定同行者的墨跡。',
      effectTag: 'bell_dispel',
    },
    skills: [
      {
        id: 'ling_courier_stride',
        name: '點墨輕步',
        costInk: 0,
        type: 'attack',
        targetType: 'single_enemy',
        description: '以枯枝杖尖輕擊敵身。不耗己墨——信使上路前學會的第一課，是替明日留墨。',
        flavorQuote: '「路還很長，省著點用。」',
        icon: 'envelope',
        effects: {
          damage: 7,
        },
      },
      {
        id: 'ling_bell_call',
        name: '喚名鈴響',
        costInk: 2,
        type: 'bell',
        targetType: 'single_enemy',
        description: '輕搖杖頭銅鈴，清越一響直透白霧。造成傷害，若目標為空白獸則令其驚退一回合，並驅散隱白。',
        flavorQuote: '「聽見了嗎？你曾經也有名字。」',
        icon: 'bell',
        effects: {
          damage: 9,
          staggerBlankBeast: true,
          revealConcealed: true,
          resonanceWithJiao: true,
        },
      },
      {
        id: 'ling_warm_chime',
        name: '歸途清音',
        costInk: 4,
        type: 'bell',
        targetType: 'all_allies',
        description: '逐一輕喚同伴的名諱。為全隊補回墨跡、驅散詛咒，並令眾人下一次出手更具鋒芒。',
        flavorQuote: '「別散開，我還記得你們每個人的名字。」',
        icon: 'bell',
        effects: {
          healInk: 5,
          inspireBonus: 4,
          cleanse: true,
        },
      },
    ],
    fadingBarks: {
      pale: '杖頭的鈴聲還清亮著……只是我腳下的影子，比方才薄了一層。',
      missing: '風吹在臉上沒什麼感覺了。別回頭，信封上的字淡得比我更快。',
      outline: '我還記得要把信送到井邊……可寄信人的聲音，我剛剛忽然想不起來。',
      white: '……鈴，還在響嗎？誰來替我把這封信……',
    },
    combatQuotes: {
      turnStart: '鈴聲穩住呼吸，枯枝杖輕輕點地。',
      castSkill: '清越的銅鈴在白紙般的原野上盪開一圈微紋。',
      hurt: '斗篷一角飄散出細碎的墨塵，她緊緊護住了胸口的信封。',
      healed: '濃黑重新回到狐耳尖端，鈴輕輕吐出一口白氣。',
    },
  },

  yu: {
    id: 'yu',
    name: '羽',
    title: '畏高的徒步斥候',
    species: '小鳥',
    role: '斥候',
    signatureItem: '繫羽木杖與捲毯包',
    portraitPath: TRAVELER_PORTRAIT_PATHS.yu,
    symbol: 'feather',
    faction: 'couriers',
    maxInk: 36,
    startingInk: 36,
    startsRecruited: true,
    unlockableFromStart: true,
    bio: '圓滾滾的幼鳥旅人，背著整齊紮好的捲毯行囊，將一根褪剩半片墨色的長羽縛在杖尖。她怕高，卻是公會裡最敏銳的探路人。',
    storyHook: '她的一側翅膀早已褪成透明的白，再也飛不起來。於是她把天空折疊進腳步裡，一步一步替隊伍量出安穩的墨途。',
    passive: {
      id: 'passive_yu_scout',
      name: '低空探跡',
      description: '在地圖上預覽前方節點的事件徵兆與潛伏危險，先一步避開無謂的耗墨。',
      effectTag: 'scout_preview',
    },
    skills: [
      {
        id: 'yu_feather_dart',
        name: '拂羽試探',
        costInk: 0,
        type: 'attack',
        targetType: 'single_enemy',
        description: '以羽杖虛點便輕巧退開半步。不耗己墨，造成輕擊並為自身換取閃避姿態。',
        flavorQuote: '「雖然飛不起來，但躲得還算快喔。」',
        icon: 'feather',
        effects: {
          damage: 6,
          applyEvade: 1,
        },
      },
      {
        id: 'yu_wind_sweep',
        name: '殘翼掠風',
        costInk: 3,
        type: 'attack',
        targetType: 'all_enemies',
        description: '揮動羽杖掀開貼地墨風，劃傷全體敵人並吹散隱匿於白紙之中的身形。',
        flavorQuote: '「躲在白霧裡也沒有用，我看見草動了！」',
        icon: 'feather',
        effects: {
          damage: 8,
          revealConcealed: true,
        },
      },
      {
        id: 'yu_scout_step',
        name: '踏白輕身',
        costInk: 3,
        type: 'guard',
        targetType: 'self',
        description: '以細碎疾步繞開敵人視線。凝聚薄墨護盾、獲得兩次閃避並蓄起銳氣。',
        flavorQuote: '「別盯著天上看，路在腳底下。」',
        icon: 'shield',
        effects: {
          shield: 7,
          applyEvade: 2,
          inspireBonus: 4,
        },
      },
    ],
    fadingBarks: {
      pale: '沒事的，我本來就有一半翅膀是白的，多淡一點也沒差……大概吧。',
      missing: '前面那條岔路好像在發晃，我的眼睛是不是也開始褪色了？',
      outline: '腳步變得好輕……輕得好像快要飄起來了。可是，我明明最怕高啊。',
      white: '風好大……要是翅膀還在就好了……',
    },
    combatQuotes: {
      turnStart: '小鳥歪著頭豎起杖上的羽毛，聽著紙面風聲。',
      castSkill: '一縷殘羽掃過墨地，身形輕盈得像落在宣紙上的墨點。',
      hurt: '她踉蹌兩步抱緊捲毯包，羽毛落下一兩根細絲。',
      healed: '眼珠重新烏黑發亮，羽小聲啾了一聲，挺直了背。',
    },
  },

  deng: {
    id: 'deng',
    name: '燈',
    title: '聽語的燃墨持燈人',
    species: '兔子',
    role: '持燈人',
    signatureItem: '丫枝鐵提燈',
    portraitPath: TRAVELER_PORTRAIT_PATHS.deng,
    symbol: 'lantern',
    faction: 'none',
    maxInk: 38,
    startingInk: 38,
    startsRecruited: true,
    unlockableFromStart: true,
    bio: '墨尖長耳總是微微偏向無人的空白處。她肩上挑著一盞鐵皮提燈，燈芯燒的不是油，而是她自己的墨；燈照之處，紙上未曾寫就的秘徑便會浮現。',
    storyHook: '她的哥哥當年為了在白霧裡替商隊照路，把最後一滴墨都燃進燈裡。如今她走上墨途，只因長耳偶爾還能聽見空白處傳來哥哥溫柔的呼喚。',
    passive: {
      id: 'passive_deng_lantern',
      name: '燃墨顯白',
      description: '可在墨途地圖燃燒自身墨量，照亮隱藏的「未寫之處」捷徑；且唯有她能聽懂角與褪色者的低語。',
      effectTag: 'lantern_reveal',
    },
    skills: [
      {
        id: 'deng_gentle_wick',
        name: '微火安魂',
        costInk: 2,
        type: 'feed',
        targetType: 'single_enemy',
        description: '垂下微溫燈火，輕聲回應空白獸的呢喃。大幅推動度化進度，並安撫敵人下回攻勢。',
        flavorQuote: '「我聽見你了。別怕，這盞燈先借你靠一會兒。」',
        icon: 'lantern',
        effects: {
          feedAmount: 11,
          applyWeaken: 1,
        },
      },
      {
        id: 'deng_lantern_reveal',
        name: '燃墨照白',
        costInk: 3,
        type: 'lantern',
        targetType: 'all_enemies',
        description: '撥旺燈芯照徹紙面空白。驅散全場隱白、灼退敵影並削弱其攻勢，亦能喚起角的輪廓共鳴。',
        flavorQuote: '「只要光還亮著，沒人寫下的地方也能走過去。」',
        icon: 'lantern',
        effects: {
          damage: 7,
          revealConcealed: true,
          applyWeaken: 2,
          resonanceWithJiao: true,
        },
      },
      {
        id: 'deng_burn_self',
        name: '傾燈護途',
        costInk: 5,
        type: 'heal',
        targetType: 'all_allies',
        description: '毫不保留地燃燒己墨。為所有同伴補墨並覆上暖意燈盾——燈越亮，持燈人便越淡。',
        flavorQuote: '「哥哥以前也是這樣做的……再亮一點，就夠了。」',
        icon: 'lantern',
        effects: {
          healInk: 8,
          shield: 5,
          selfSacrifice: true,
        },
      },
    ],
    fadingBarks: {
      pale: '燈火亮起來的時候，耳朵尖會先變冷。這點代價，我早就習慣了。',
      missing: '周圍的低語越來越近……奇怪，我好像快聽見哥哥在叫我了。',
      outline: '提燈變重了……可只要這條路還沒黑透，我就不能先熄掉。',
      white: '哥哥……我走到光的外面了嗎……',
    },
    combatQuotes: {
      turnStart: '兔耳微轉，提燈在丫枝上輕輕搖晃出細長影子。',
      castSkill: '一縷如墨似火的微光潑開，白霧深處顯出顫抖的輪廓。',
      hurt: '燈罩叮噹一震，她伸手護住火苗，自己卻淡了一分。',
      healed: '新墨順著燈柄回流，鐵燈裡傳出輕微的劈啪暖響。',
    },
  },

  yuan: {
    id: 'yuan',
    name: '圓',
    title: '流墨血脈的幼龍法師',
    species: '小龍',
    role: '法師',
    signatureItem: '空環木杖',
    portraitPath: TRAVELER_PORTRAIT_PATHS.yuan,
    symbol: 'orb',
    faction: 'none',
    maxInk: 40,
    startingInk: 40,
    startsRecruited: false,
    unlockableFromStart: true,
    bio: '頭生彎角、拖著細長棘尾的小龍。杖頭鑲著一枚中空的樸素圓環，黑袍下擺總有細小墨滴不斷剝落。他天生流著源頭之井的墨血。',
    storyHook: '每一次施法都是以自身形體換取澎湃墨潮。他還沒看過源頭之井，卻在越靠近世界盡頭時，越聽得見體內墨水沸騰的回聲。',
    passive: {
      id: 'passive_yuan_blood',
      name: '墨源逆湧',
      description: '流淌源井之血。當圓處於淡／缺／輪階段時，他的墨術非但不衰，反而愈發鋒銳。',
      effectTag: 'ink_blood_surge',
    },
    skills: [
      {
        id: 'yuan_ink_spark',
        name: '空環點墨',
        costInk: 1,
        type: 'attack',
        targetType: 'single_enemy',
        description: '從杖頭圓環凝出一滴沉實濃墨彈射而出，精準洞穿敵人。',
        flavorQuote: '「一滴墨就夠寫一個句點了。」',
        icon: 'orb',
        effects: {
          damage: 10,
        },
      },
      {
        id: 'yuan_hollow_seal',
        name: '凝鋒圓訣',
        costInk: 4,
        type: 'attack',
        targetType: 'single_enemy',
        description: '抽離袖口將散的血墨聚於環心，對單一目標造成重創並削弱其氣焰。',
        flavorQuote: '「趁我還記得怎麼畫這個圓——接住！」',
        icon: 'orb',
        effects: {
          damage: 18,
          applyWeaken: 1,
        },
      },
      {
        id: 'yuan_source_surge',
        name: '血墨傾潮',
        costInk: 6,
        type: 'attack',
        targetType: 'all_enemies',
        description: '徹底喚醒源井血脈，傾瀉漆黑浪潮席捲全場。代價是自身形色驟然淡薄。',
        flavorQuote: '「別替我省著！這些墨本來就是從井裡借來的！」',
        icon: 'ink_drop',
        effects: {
          damage: 16,
          selfSacrifice: true,
        },
      },
    ],
    fadingBarks: {
      pale: '衣角又在滴墨了……沒事，這代表咒文寫得夠深。',
      missing: '頭頂的角好像有點透明了。如果我真的散成黑水，記得幫我看看井是什麼樣子。',
      outline: '胸口空的厲害，卻反而覺得全身都在發燙……這就是源頭之井的呼喚嗎？',
      white: '原來血乾了之後，真的什麼字都寫不出來了……',
    },
    combatQuotes: {
      turnStart: '小龍舉起空環木杖，袍角懸著幾滴欲落的濃墨。',
      castSkill: '圓環裡墨紋驟亮，粗獷筆鋒如墨瀑壓下。',
      hurt: '墨滴從小龍鱗角間飛濺而出，他咬牙沒有退後。',
      healed: '散去的墨氣重新聚回龍角，他長舒了一口氣。',
    },
  },

  tuo: {
    id: 'tuo',
    name: '馱',
    title: '賣掉名字的氂牛行商',
    species: '氂牛',
    role: '行商',
    signatureItem: '鼓脹貨囊與斜背包',
    portraitPath: TRAVELER_PORTRAIT_PATHS.tuo,
    symbol: 'satchel',
    faction: 'merchants',
    maxInk: 54,
    startingInk: 54,
    startsRecruited: false,
    unlockableFromStart: true,
    bio: '彎角高揚、蓬鬆長毛遮住大半眉眼的厚實氂牛。背上掛滿捲毯、藥瓶與墨袋，身旁插著一根繫了小秤的粗木棍。沿途驛站與市集，無處不見他沉穩的腳印。',
    storyHook: '他什麼都賣——松煙墨、古地圖、空白獸皮毛——唯獨不賣自己的名字。因為三十年前，他早就把名字賣掉了。沒人叫得出他的名，空白獸便尋不著他；代價是，也沒有任何活人會記得他的恩情。',
    passive: {
      id: 'passive_tuo_merchant',
      name: '無名算盤',
      description: '行商市集全部商品享七折優惠；且戰後總能從戰場細心收攏額外殘墨。',
      effectTag: 'merchant_discount',
    },
    skills: [
      {
        id: 'tuo_ledger_bash',
        name: '沉秤橫掃',
        costInk: 0,
        type: 'attack',
        targetType: 'single_enemy',
        description: '抄起掛著沉秤的行杖紮實一擊。不耗己墨，順勢替自己架起防備。',
        flavorQuote: '「欠墨還墨，這筆帳可得算清楚。」',
        icon: 'satchel',
        effects: {
          damage: 7,
          shield: 5,
        },
      },
      {
        id: 'tuo_pack_guard',
        name: '貨囊承重',
        costInk: 2,
        type: 'guard',
        targetType: 'all_allies',
        description: '把結實貨囊與寬厚牛角橫在前方，替全隊撐起一道厚重墨盾。',
        flavorQuote: '「躲我後頭！我這身毛厚，褪也褪得比你們慢。」',
        icon: 'shield',
        effects: {
          shield: 10,
        },
      },
      {
        id: 'tuo_ink_share',
        name: '賒墨救急',
        costInk: 4,
        type: 'heal',
        targetType: 'single_ally',
        description: '從貼身貨囊取出珍藏的松煙濃墨，替瀕淡的同伴大幅補墨並加上護盾。',
        flavorQuote: '「先記帳，等到了井邊再還——要是忘了欠誰，那也無所謂。」',
        icon: 'ink_drop',
        effects: {
          healInk: 13,
          shield: 5,
        },
      },
    ],
    fadingBarks: {
      pale: '哎呀，這趟買賣虧本了，連老牛自己的毛都開始發白。',
      missing: '包袱比剛才重了不少……看來不是貨多，是我快扛不住了。',
      outline: '真好笑，我早把名字賣光了，還以為自己永遠不會褪成這樣呢。',
      white: '帳本還在背包夾層裡……替我把最後那頁撕了吧……',
    },
    combatQuotes: {
      turnStart: '氂牛把大包往肩上一顛，長毛下的圓眼透著老練。',
      castSkill: '行杖沉沉落地，貨囊叮噹作響，替眾人撐出一片安穩。',
      hurt: '他悶哼一聲穩住蹄步，回頭先看隊友有沒有事。',
      healed: '馱拍了拍沾上新墨的袍角，低聲笑說：「好貨，夠濃。」',
    },
  },

  ying: {
    id: 'ying',
    name: '影',
    title: '只認路不認人的灰狼遊俠',
    species: '狼',
    role: '遊俠',
    signatureItem: '無飾素木杖',
    portraitPath: TRAVELER_PORTRAIT_PATHS.ying,
    symbol: 'wolf_blade',
    faction: 'none',
    maxInk: 42,
    startingInk: 42,
    startsRecruited: false,
    unlockableFromStart: true,
    bio: '總是側身望向荒原盡頭的狼族遊俠。兜帽低壓，補丁斗篷在白風裡獵獵翻飛，手裡握著一根毫無掛飾的素杖。他話極少，也不與人對視。',
    storyHook: '他曾是差一步便化白的褪色者，在無邊荒原裡失了五官，直到一聲清脆的小鈴將他從空白邊緣扯回來。他只認路，不認人——卻記得那聲鈴響的音高。',
    passive: {
      id: 'passive_ying_strider',
      name: '荒原識途',
      description: '熟稔每一道風蝕墨徑。行經「荒原」節點時，全隊移動耗墨顯著減免。',
      effectTag: 'wasteland_strider',
    },
    skills: [
      {
        id: 'ying_plain_strike',
        name: '素杖直刺',
        costInk: 0,
        type: 'attack',
        targetType: 'single_enemy',
        description: '沒有任何多餘起手式的一刺，精準擊中敵人輪廓最薄之處。',
        flavorQuote: '「廢話太多，容易迷路。」',
        icon: 'wolf_blade',
        effects: {
          damage: 9,
        },
      },
      {
        id: 'ying_trail_watch',
        name: '暗途伺隙',
        costInk: 2,
        type: 'guard',
        targetType: 'self',
        description: '沉腰壓低兜帽，看穿對手動作。獲得墨盾、閃避，並令下一擊威力大增。',
        flavorQuote: '「風偏了。牠要撲過來了。」',
        icon: 'eye',
        effects: {
          shield: 6,
          applyEvade: 1,
          inspireBonus: 6,
        },
      },
      {
        id: 'ying_wolf_cleave',
        name: '斷白孤斬',
        costInk: 4,
        type: 'attack',
        targetType: 'single_enemy',
        description: '將荒原獨行的孤寂壓入一擊之中，以極高單體傷害撕開敵人濃墨。',
        flavorQuote: '「別擋路。」',
        icon: 'wolf_blade',
        effects: {
          damage: 19,
        },
      },
    ],
    fadingBarks: {
      pale: '這種發冷的感覺……我以前嘗過一次。',
      missing: '快看不清前頭的地平線了。鈴，再響一聲吧。',
      outline: '又回到只剩輪廓的樣子了……至少這一次，身邊不是空的。',
      white: '……路，就在前面……別停……',
    },
    combatQuotes: {
      turnStart: '兜帽下的狼耳微動，素杖斜指白原。',
      castSkill: '一道乾脆凌厲的墨痕掠過紙面，不留餘墨。',
      hurt: '斗篷被撕開一道飛白，他連眉頭也沒皺一下。',
      healed: '他低下頭，對遞來墨水的人極輕地頷了頷首。',
    },
  },

  zhou: {
    id: 'zhou',
    name: '咒',
    title: '盜頁叛逃的倦眼咒術師',
    species: '貓',
    role: '咒術師',
    signatureItem: '星墜月牙杖與名冊殘頁',
    portraitPath: TRAVELER_PORTRAIT_PATHS.zhou,
    symbol: 'crescent',
    faction: 'cult',
    maxInk: 38,
    startingInk: 38,
    startsRecruited: false,
    unlockableFromStart: true,
    bio: '星扣黑袍、半閉著永遠睡不飽的疲倦貓眼，手中月牙杖懸著細碎星墜。她原是骷髏教團的抄名咒師，卻在某個無月之夜撕走教團「名冊」的一頁，踏上逃亡。',
    storyHook: '她不是愛犯睏，而是只要一闔眼，夢裡便擠滿所有曾被她以名冊束縛的聲音。那張偷來的殘頁裡，寫著教團圈養「未名」的秘密，也寫著馱失去的名字。',
    passive: {
      id: 'passive_zhou_siphon',
      name: '殘冊竊名',
      description: '精通以名馭墨之術。施展竊墨與詛咒時，可將敵人潰散的墨跡反哺自身。',
      effectTag: 'name_siphon',
    },
    skills: [
      {
        id: 'zhou_crescent_siphon',
        name: '殘月竊墨',
        costInk: 2,
        type: 'steal',
        targetType: 'single_enemy',
        description: '以月牙杖尖鉤斷敵人身上的游墨，造成傷害並將竊來的墨補回己身。',
        flavorQuote: '「借你幾滴墨醒醒神……反正你也記不得是自己的。」',
        icon: 'crescent',
        effects: {
          damage: 9,
          stealInk: 6,
        },
      },
      {
        id: 'zhou_register_hex',
        name: '名冊半咒',
        costInk: 3,
        type: 'curse',
        targetType: 'all_enemies',
        description: '低唸名冊殘頁上的斷字。震懾全場敵人、驅散隱白，並令其陷入兩回合虛弱。',
        flavorQuote: '「噓……聽見頁角翻動的聲音了嗎？那是欠債人的嘆氣。」',
        icon: 'scroll',
        effects: {
          damage: 7,
          applyWeaken: 2,
          revealConcealed: true,
        },
      },
      {
        id: 'zhou_sleepless_drain',
        name: '無眠反噬',
        costInk: 4,
        type: 'curse',
        targetType: 'single_enemy',
        description: '將漫長噩夢中的呢喃盡數傾注單一敵人，造成沉重咒傷、削弱並抽離墨量。',
        flavorQuote: '「既然我睡不著，你也別想安生。」',
        icon: 'crescent',
        effects: {
          damage: 14,
          stealInk: 5,
          applyWeaken: 2,
        },
      },
    ],
    fadingBarks: {
      pale: '哈欠……墨淡得這麼快，今天大概終於能睡個無夢的覺了。',
      missing: '夢裡那些人開始喊不出我的名字了……這算寬恕，還是懲罰？',
      outline: '月牙杖快握不住了。把殘頁收好，別再讓骸翁拿回去。',
      white: '終於……安靜下來了……晚安……',
    },
    combatQuotes: {
      turnStart: '黑貓倦懶地眨了下半閉的眼，星墜在杖尖輕晃。',
      castSkill: '紙頁無風自翻，幾道扭曲的墨字爬向對手輪廓。',
      hurt: '她嫌煩似地甩了甩尾巴，把懷裡的名冊殘頁按得更緊。',
      healed: '「……謝了。這下又得清醒好一陣子了。」',
    },
  },

  jiao: {
    id: 'jiao',
    name: '角',
    title: '守著未知行囊的褪色角獸',
    species: '角獸',
    role: '褪色者',
    signatureItem: '斜背舊皮囊與雙白眼',
    portraitPath: TRAVELER_PORTRAIT_PATHS.jiao,
    symbol: 'horns',
    faction: 'none',
    maxInk: 46,
    startingInk: 46,
    startsRecruited: false,
    unlockableFromStart: true,
    bio: '一團蓬鬆漆黑的毛羽輪廓，頭頂生著蒼白彎角，黑臉上只餘兩點清澈微亮的白眼。它已褪色至「輪」之境，卻沒有吞噬他人的墨，只是死死護著胸前一只磨損的舊斜背包。',
    storyHook: '它早就忘了自己的名字與面容，連包裡裝著什麼都記不清，只剩一個執念：要把這件東西送回某處。旁人聽它說話皆如枯草沙沙，唯有兔耳的燈能聽懂它溫柔的低語。',
    passive: {
      id: 'passive_jiao_faded',
      name: '已褪之身',
      description: '早已褪至輪廓，因此完全免疫各階段褪色減益；鈴聲與燈火會在戰場上與它產生奇異共鳴。',
      effectTag: 'faded_immunity',
    },
    skills: [
      {
        id: 'jiao_silent_horn',
        name: '無聲角撞',
        costInk: 0,
        type: 'attack',
        targetType: 'single_enemy',
        description: '低俯蒼白彎角直撞而上。既已無形可失，施展不耗分毫墨量。',
        flavorQuote: '……（白眼定定望著前方，護住胸前皮囊）',
        icon: 'horns',
        effects: {
          damage: 10,
        },
      },
      {
        id: 'jiao_kindred_hum',
        name: '同類低鳴',
        costInk: 2,
        type: 'feed',
        targetType: 'single_enemy',
        description: '發出唯有褪色者能懂的溫柔共鳴。極大幅度安撫並度化空白獸，並令其靜止驚退。',
        flavorQuote: '……（枯草般的低鳴裡，燈聽見他在說：「不要搶了，我們都會到家的。」）',
        icon: 'horns',
        effects: {
          feedAmount: 15,
          staggerBlankBeast: true,
        },
      },
      {
        id: 'jiao_satchel_shelter',
        name: '空殼庇蔭',
        costInk: 4,
        type: 'guard',
        targetType: 'all_allies',
        description: '張開漆黑蓬鬆的輪廓覆護同伴，在白紙荒原上替大家撐出一塊不會被風吹散的陰影。',
        flavorQuote: '……（他擋在最前頭，兩點白眼在濃黑裡靜靜發亮）',
        icon: 'shield',
        effects: {
          shield: 11,
          healInk: 4,
        },
      },
    ],
    fadingBarks: {
      pale: '……（黑毛邊緣略微散開，他只是更用力地按住皮囊扣環。）',
      missing: '……（燈聽見他輕聲說：沒關係，我早就沒有臉了，不疼的。）',
      outline: '……（兩點白眼微微閃爍，像快熄滅的螢火，仍執拗地望著遠方。）',
      white: '……（舊皮囊滑落在白紙上，一粒極細小的暗影滾出袋口……）',
    },
    combatQuotes: {
      turnStart: '黑影輕輕歪頭，雙角在白紙上劃出安靜的弧線。',
      castSkill: '濃黑毛羽無聲湧動，帶著出乎意料的溫柔與力道。',
      hurt: '幾縷黑絲散作輕煙，角第一時間確認懷裡皮囊完好無損。',
      healed: '兩點白眼柔和地彎了起來，像在道謝。',
    },
  },

  zhong: {
    id: 'zhong',
    name: '忠',
    title: '守驛四十年的退役信使',
    species: '狗',
    role: '退役信使',
    signatureItem: '四十年的舊信袋',
    portraitPath: TRAVELER_PORTRAIT_PATHS.zhong,
    symbol: 'envelope',
    faction: 'couriers',
    maxInk: 48,
    startingInk: 48,
    startsRecruited: false,
    unlockableFromStart: false,
    bio: '眉間總皺著溫柔憂慮的老犬。他不持長杖，暗色破斗篷上縫著粗密的白線大補丁，腰間始終斜掛一隻磨亮了邊角的皮信袋。',
    storyHook: '他跑了四十年墨途，退役後守著掛滿無主信件的起點驛站。信袋裡藏著一封四十年沒能送達的信——收件人早已褪成白紙，他卻捨不得把它掛上牆。',
    passive: {
      id: 'passive_zhong_veteran',
      name: '老途識風',
      description: '四十年墨途腳力猶存。全地圖所有節點的移動耗墨皆獲減免。',
      effectTag: 'veteran_road',
    },
    skills: [
      {
        id: 'zhong_old_stride',
        name: '穩步開途',
        costInk: 0,
        type: 'attack',
        targetType: 'single_enemy',
        description: '赤手沉肩破開阻路白影。不耗己墨，並以沉穩背影提振自身士氣。',
        flavorQuote: '「跟緊老頭子的腳印，這段路我閉著眼都認得。」',
        icon: 'envelope',
        effects: {
          damage: 8,
          inspireBonus: 3,
        },
      },
      {
        id: 'zhong_seal_mail',
        name: '火漆封緘',
        costInk: 3,
        type: 'guard',
        targetType: 'all_allies',
        description: '以公會最古老的封信之法護住全隊形神，賦予厚實墨盾並清除所有詛咒。',
        flavorQuote: '「只要火漆沒裂，信就不會散，人也一樣。」',
        icon: 'shield',
        effects: {
          shield: 11,
          cleanse: true,
        },
      },
      {
        id: 'zhong_forty_years',
        name: '四十載餘墨',
        costInk: 4,
        type: 'heal',
        targetType: 'all_allies',
        description: '取出信袋深處珍藏四十年的溫潤餘墨，撫平全隊褪色，亦讓周遭空白獸感受到久違的歸屬。',
        flavorQuote: '「送不出去的信，墨不能白費——拿去用吧，孩子們。」',
        icon: 'ink_drop',
        effects: {
          healInk: 9,
          feedAmount: 8,
        },
      },
    ],
    fadingBarks: {
      pale: '老骨頭跑了四十年，淡一點才合常理。別替我操心。',
      missing: '小鈴，路標要是看不清，就聞聞風裡的紙味。驛站在東邊。',
      outline: '原來褪色並不冷啊……只是覺得，好像終於可以卸下信袋了。',
      white: '那封信……這次，換妳幫師父走到頭吧……',
    },
    combatQuotes: {
      turnStart: '老犬按了按腰間舊信袋，神色平靜而篤定。',
      castSkill: '厚補丁斗篷揚起一陣沉穩墨風，宛如老屋遮雨的屋簷。',
      hurt: '他站得像一塊界碑，哪怕肩頭泛白也不曾挪開半寸。',
      healed: '眉間的皺紋稍稍舒展，忠溫和地點了點頭。',
    },
  },

  haiweng: {
    id: 'haiweng',
    name: '骸翁',
    title: '不縫補丁的骷髏教團長老',
    species: '公羊',
    role: '祭司',
    signatureItem: '羊骨骷髏杖',
    portraitPath: TRAVELER_PORTRAIT_PATHS.haiweng,
    symbol: 'skull',
    faction: 'cult',
    maxInk: 46,
    startingInk: 46,
    startsRecruited: false,
    unlockableFromStart: false,
    bio: '盤生巨角的蒼老白鬚公羊，手執繫著骨符的羊骨長杖。他的祭司長袍雖破舊，卻沒有任何一塊代表「歸還記憶」的補丁——因為他一生從未向源頭之井歸還過半滴墨。',
    storyHook: '他親眼見過摯愛之人將名字歸還入井後，因抵押記憶而再也不認得自己。從那日起，他認定源頭之井是掠奪活人溫度的冷酷高利貸，誓要讓墨永遠留在活人掌中。',
    passive: {
      id: 'passive_haiweng_cult',
      name: '骸原留墨',
      description: '拒絕向冷井交稅。以酷烈祭禮焚墨施咒，換取壓倒性的詛咒與壓制之力。',
      effectTag: 'cult_sacrifice',
    },
    skills: [
      {
        id: 'haiweng_skull_toll',
        name: '骸杖叩名',
        costInk: 2,
        type: 'curse',
        targetType: 'single_enemy',
        description: '以羊骨長杖頓地叩問，震裂敵人墨形並令其陷入兩回合虛弱。',
        flavorQuote: '「你的記憶，當真願意交給那口冷井嗎？」',
        icon: 'skull',
        effects: {
          damage: 11,
          applyWeaken: 2,
        },
      },
      {
        id: 'haiweng_bitter_vow',
        name: '拒井之誓',
        costInk: 3,
        type: 'guard',
        targetType: 'all_allies',
        description: '以教團不歸還之誓鎖住眾人墨氣。賦予全隊護盾並大幅鼓舞攻勢。',
        flavorQuote: '「寧可陪死者一起變淡，也不要活著卻忘了愛過誰。」',
        icon: 'skull',
        effects: {
          shield: 9,
          inspireBonus: 4,
        },
      },
      {
        id: 'haiweng_rite_of_ash',
        name: '留墨祭禮',
        costInk: 5,
        type: 'curse',
        targetType: 'all_enemies',
        description: '燃燒己身濃墨施展骸原古祭，重創全體敵人並強行抽回流散墨跡。',
        flavorQuote: '「墨該屬於活著的手，不屬於冰冷的黑水！」',
        icon: 'skull',
        effects: {
          damage: 15,
          stealInk: 5,
          selfSacrifice: true,
        },
      },
    ],
    fadingBarks: {
      pale: '哼，不過褪去幾分墨色，總好過把心掏空去換永恆。',
      missing: '袍子還乾乾淨淨，沒縫過一塊井的補丁……這就夠了。',
      outline: '連她的聲音也快散了嗎……也好，至少是我陪著她一起白。',
      white: '別把我的名字……投進那口井……',
    },
    combatQuotes: {
      turnStart: '羊骨杖輕輕頓地，骨符互擊發出乾枯低響。',
      castSkill: '蒼老低沉的祝禱捲起飛白，將執念凝成尖銳黑棘。',
      hurt: '骸翁不閃不避，只用那雙冷靜的黑點眼直視來者。',
      healed: '「留著這滴墨吧，小狐狸。我們還有筆長帳要論。」',
    },
  },

  shou: {
    id: 'shou',
    name: '守',
    title: '獨坐井畔三百載的守井僧',
    species: '熊貓',
    role: '武僧',
    signatureItem: '垂穗竹杖與古念珠',
    portraitPath: TRAVELER_PORTRAIT_PATHS.shou,
    symbol: 'bamboo',
    faction: 'monks',
    maxInk: 56,
    startingInk: 56,
    startsRecruited: false,
    unlockableFromStart: false,
    bio: '微垂著眼、身披百衲僧袍的熊貓武僧，頸間與腰際纏著溫潤念珠，手中竹杖繫著一束靜垂流蘇。他是守井僧團最後一名傳人。',
    storyHook: '他在會反光的黑井邊靜坐了三百年。他見證過無數信使完成歸還、含笑忘記所愛之人，然後獨自留下來，替那些遺忘者記住他們的眼淚。',
    passive: {
      id: 'passive_shou_camp',
      name: '井畔禪息',
      description: '三百年守井所得之靜氣。在營地休整時，全隊補墨量獲得顯著加成。',
      effectTag: 'camp_mend_bonus',
    },
    skills: [
      {
        id: 'shou_bamboo_calm',
        name: '竹杖定水',
        costInk: 0,
        type: 'attack',
        targetType: 'single_enemy',
        description: '如竹影拂過靜井水面。不耗己墨，造成沉穩打擊並兼守己身。',
        flavorQuote: '「心若不定，墨便自散。」',
        icon: 'bamboo',
        effects: {
          damage: 8,
          shield: 6,
        },
      },
      {
        id: 'shou_well_mend',
        name: '黑井回甘',
        costInk: 4,
        type: 'heal',
        targetType: 'all_allies',
        description: '以三百年禪息溫養同行者，為全隊補回豐厚墨量並滌淨一切詛咒。',
        flavorQuote: '「莫急，這口井等得起，你們先喘口氣。」',
        icon: 'well',
        effects: {
          healInk: 10,
          cleanse: true,
        },
      },
      {
        id: 'shou_three_centuries',
        name: '三百載禪壁',
        costInk: 4,
        type: 'guard',
        targetType: 'all_allies',
        description: '結出不動禪壁護持全隊，同時以慈悲佛意撫平周遭空白獸的饑渴。',
        flavorQuote: '「忘與不忘，皆是眾生之苦。先歇一歇吧。」',
        icon: 'bamboo',
        effects: {
          shield: 13,
          feedAmount: 8,
        },
      },
    ],
    fadingBarks: {
      pale: '三百年都坐過來了，衣袍微淡，亦是尋常。',
      missing: '念珠轉到最後一顆，好像也記不得上一位師兄的法號了。',
      outline: '若連守井人都散成白紙……這口井，便真的再無人替它嘆息了。',
      white: '善哉……原來到頭來，連我也該歸於一片空白……',
    },
    combatQuotes: {
      turnStart: '熊貓武僧微微頷首，竹杖上的流蘇靜止無風。',
      castSkill: '念珠輕撥一聲，沉墨如靜水無波卻重逾千鈞。',
      hurt: '他合十承下衝擊，神情依舊悲憫如初。',
      healed: '「多謝施墨。這一筆，貧僧記下了。」',
    },
  },
};

export const TRAVELER_LIST: TravelerDefinition[] = [
  TRAVELERS.ling,
  TRAVELERS.yu,
  TRAVELERS.deng,
  TRAVELERS.yuan,
  TRAVELERS.tuo,
  TRAVELERS.ying,
  TRAVELERS.zhou,
  TRAVELERS.jiao,
  TRAVELERS.zhong,
  TRAVELERS.haiweng,
  TRAVELERS.shou,
];

export function getTravelerDef(id: TravelerId): TravelerDefinition {
  return TRAVELERS[id];
}

/**
 * 十一位旅人 × 四大結局的專屬終幕後記（共 44 則）。
 * 每則皆以兩句克制而溫柔的筆觸，交代該旅人於此結局中的歸宿。
 */
export const TRAVELER_EPILOGUES: TravelerEpilogueMap = {
  ling: {
    delivery:
      '她再也想不起這封無名之信最初是誰託付，卻仍總在夜風起時輕輕撫過斗篷上溫熱的補丁。如今小狐狸依舊搖著那枚銅鈴走在東歸的墨途上，而凡是鈴聲落處，名字便如新落松煙般不再淡去。',
    cult:
      '她留住了關於同行者的一切記憶，卻也必須在每個新月之夜，於骸原巨冊前滴下一點己墨為昨日續租。枯枝杖頭的小銅鈴不再替源頭之井報信，只在暗夜裡輕輕敲響，提醒忘記繳墨的旅人還曾有過家。',
    companionship:
      '她把上一輪自己寫下的信輕輕折好收入斗篷，在淡水村乾涸的河岸邊，看著第一抹嫩綠順著紙紋舒展葉脈。歷經無數輪迴後，小狐狸終於明白——原來不必抵押昨天，也能把身邊的人好好留到明天。',
    faded:
      '枯枝鈴鐺杖靜靜橫在雪白草線上，那封尚未寫完地址的無名信隨白風飄回遙遠驛站的門檻。迷霧深處仍偶爾傳來極細的一聲清響，等待下一隻拾起信封的小狐狸重新喚醒這條路。',
  },

  yu: {
    delivery:
      '金色一瞬掠過白境後，她早已褪白的半邊翅膀重新染回烏亮濃墨，可小鳥依舊習慣一步一步走在隊伍最前頭。她笑說自己還是怕高——只是偶爾會跳上路旁石碑，替身後同伴多望一眼更遠的地平線。',
    cult:
      '教團厚重如鐵的黑墨將她殘缺的羽翼死死封固，從此不再變淡，卻也再也抬不起半寸飛翔的輕盈。她仍背著捲毯包徒步穿梭於市集與驛站之間，行囊裡總多備一小瓶墨，好替沒錢續租記憶的路人墊付。',
    companionship:
      '淡水河谷吹起的第一陣暖風托住她重新飽滿的墨羽，怕高的小鳥竟忍不住張開雙翼，貼著新生的草尖輕盈掠過三尺低空。那高度恰好能看見整座甦醒的河谷，也恰好能隨時落回同伴肩頭。',
    faded:
      '她的腳步越來越輕，輕得連自己都快踩不住紙面，最終化作幾根飄散在荒原白風裡的殘羽。下一輪旅人行經岔路時，總會看見一道半透明的小鳥輪廓，仍固執地朝安全草跡點著枯枝杖。',
  },

  deng: {
    delivery:
      '歸還的金光為她那盞鐵皮提燈添上一星不必燃燒己墨的溫亮，長耳尖從此不再在夜裡發冷。某個返途的黃昏，她在風裡清清楚楚聽見哥哥的聲音——不再迷失於空白，只溫柔地說了一句：「回來就好。」',
    cult:
      '白霧凝固停歇後，世界不再吞噬迷途者，可她的鐵提燈也在骸原新曆裡顯得格外孤清。夜深時長耳兔子仍獨自提燈巡行紙緣，只為替那些交不起月租的窮苦人，偷偷聽住幾句快被冊子收回的故人低語。',
    companionship:
      '她將燃了半生的鐵皮提燈輕輕放在淡水村嫩綠的芽旁，第一次發現這張白紙不必靠誰燒盡自己也能發亮。河風拂過兩片新葉時，兔子微濕著眼眶笑了起來——哥哥的聲音彷彿正安靜停在這口甜潤的空氣裡。',
    faded:
      '為了替同伴照開最後三步白霧，她把燈芯撥到了從未有過的明亮，直到紙面上只剩一盞尚有餘溫的小鐵燈。此後在未寫之處的霧隙裡，常有一縷溫柔微光靜靜浮動，替素昧平生的後來者指明捷徑。',
  },

  yuan: {
    delivery:
      '源頭之井回贈的金色靜氣安撫了他體內躁動的井血，小龍黑袍下擺從此不再無端滴落黑漬。他神氣地舉起空環木杖，沿著回程的墨途替每一塊模糊路碑重新落筆，說這是自己寫給世界的回信。',
    cult:
      '當「未名」將黑井一飲而盡，他血脈裡原本溫熱奔流的源墨也隨之沉重如冰硯。小龍留在市集與廢村的交界，不聲不響地從袖口分出自己的井血，接濟那些在骸原名冊前差一滴墨便要忘記雙親的旅人。',
    companionship:
      '看見纖弱綠芽自行從白紙汲出濕意，小龍怔了半晌，終於放下「自己終須流回黑井」的心結。衣角不再滲墨的他哈哈大笑，用空環木杖在嫩芽四周歪歪扭扭畫了一圈黑籬笆，說要替這世界第一筆新綠擋風。',
    faded:
      '為了在白暴裡替隊友劈開生路，他將流淌在龍角與血脈裡的最後一道源墨傾瀉殆盡。下一輪荒原盡頭，常有旅人聽見一道帶著空環輪廓的少年低語：「如果你們能走到盡頭……記得替我看看黑井長什麼樣子。」',
  },

  tuo: {
    delivery:
      '金色浪潮席捲河谷的那一息，三十年前為救商隊賣掉的真名在風裡清亮地響了一次，身旁夥伴紅著眼眶一字不差地喊了出來。老氂牛笑著抹掉長毛後的眼淚，照舊扛起銅秤走商，只是從此對信使公會的小輩一律免收茶錢。',
    cult:
      '骸原新曆讓記憶與名字成了最昂貴的硬通貨，馱的商隊越做越大，可他每撥一次算盤心頭就沉一分。每逢新月前夕，總有貧困村莊在門檻撿到沒署名的松煙濃墨——老牛悶聲說，連人昨天都要抽稅的生意，遲早要賠掉良心。',
    companionship:
      '他在淡水村新綠漫開的河岸卸下沉重貨囊，忽然聽見有人在和風裡輕輕喚出他早已遺忘三十年的本名，厚實的肩頭頓時一僵。長毛遮住老牛泛紅的眼眶，他爽朗大笑，說陪這群小傢伙走這趟墨途，是這輩子最賺的一筆買賣。',
    faded:
      '鼓脹的貨囊終究壓彎了厚實的牛背，他在徹底化白前仍牢牢擋在風口，只把裝著松煙墨的夾層推向隊友。下一輪的迷霧商道上，偶爾會出現一頭拖著空包袱的彎角黑影，見著墨淺的旅人便安靜讓開大路。',
  },

  ying: {
    delivery:
      '白風不再抹去他身後的腳印，那匹曾從空白邊緣被拉回來的灰狼，終於不再把半張臉藏在低壓的兜帽下。他嘴上仍舊只說自己認路不認人，卻始終走在離鈴鐺杖兩步遠的身側，一步也沒有再偏離。',
    cult:
      '被粗重黑線鎖死的新世界再無變幻的白風可辨，曾經最熟悉荒原的遊俠反而像失了曠野。他提著無飾素杖獨守在骸原與驛站交界，沉默地盯著每支過路的執杖巡隊，絕不許任何人驚擾那枚救過他的小銅鈴。',
    companionship:
      '踏上淡水村重新濕潤的河泥時，灰狼放下手裡磨得發亮的素木杖，第一次沒有移開視線，平靜地記住了每一位同伴的眉眼。他折下一根帶著青氣的新草，細心替鈴重繫了鈴繩，低聲說這條路他不打算再走了。',
    faded:
      '那種從腳尖泛白上來的冷意他早嘗過一次，只是這一回倒在白雪裡時，身邊不再空無一人。下一輪荒原的岔口風勢仍緊，一道低戴兜帽的灰狼輪廓總靜靜佇立路側，用無聲杖尖替迷路者指開那條通往生路的方向。',
  },

  shou: {
    delivery:
      '獨坐黑井畔三百年，他見過無數信使笑著忘記摯愛，唯獨這一次，有人在離去前先替守井人的僧袍縫上了一塊溫熱補丁。熊貓老僧仍靜守著反光的黑水，只是撥動念珠的指節不再孤寂，因白境裡終於有人記得他名為「守」。',
    cult:
      '三百年的垂穗竹杖應聲而斷，源頭之井乾涸成一窪沉默黑坑，老僧沒有出手，只對著天地緩緩合十。他拾起斷竹走下井畔石階，在骸原陰影下的破廟裡支起茶壺，收留那些付不起續租之墨、正慢慢忘記至親的旅人。',
    companionship:
      '在反光的黑水邊靜坐了整整三百年後，守井僧團最後的傳人終於緩緩起身，拂去僧袍上積了數世的白塵，步履從容地走回人間。望著淡水村河岸破紙而出的那抹新綠，熊貓老僧含淚輕笑，知道這世間果真還有第三條路。',
    faded:
      '就連看透三百年聚散的老僧，也終究在最後一程隨眾人化作細微墨塵，只在白階上留下一串尚帶溫度的木念珠。下一輪逼近井畔的極白邊界時，一道盤坐如鐘的竹影總會靜候風中，先遞給疲憊旅人一息安神定氣的微風。',
  },

  zhou: {
    delivery:
      '當偷來的那頁名冊在金色一瞬中化作溫潤微塵，長年盤踞在她夢裡的數百道責問聲終於化作一聲聲輕嘆散去。永遠睡不飽的黑貓第一次把月牙杖靠在營石邊，蜷起尾巴，安安穩穩睡了一整夜沒有噩夢的好覺。',
    cult:
      '眼見骸原名冊疊得比骨林還高，她冷笑著折斷抄名毛筆，發誓此生不再替教團寫下任何一個名字。每逢無月之夜，星扣披風的黑影總悄然溜進名冊庫房，偷改貧苦人家的墨債期限，好讓夢裡的人別再哭得那麼吵。',
    companionship:
      '她將那張沾滿悔意與墨咒的名冊殘頁埋進淡水村嫩芽的根下，看著扭曲黑字在濕泥裡慢慢褪成滋養新葉的靜土。倦眼黑貓靠著月牙杖打了個漫長的哈欠，在沒人催債的河風裡，終於闔眼墜入無夢的淺眠。',
    faded:
      '月牙杖從疲憊的貓爪間輕輕滑落，腦海裡嘈雜了半生的呼喚竟隨著褪色一同安靜下來，像一場遲來的寬恕。下一輪的骸原外圍，一道半閉著眼、緊攥殘頁的貓影仍會在白霧裡低聲提醒過路信使：「別信長老的冊子。」',
  },

  jiao: {
    delivery:
      '源頭之井的金色一瞬拂過他濃黑蓬鬆的輪廓，雖然遺忘太久的五官未能重現，那兩點白眼卻透出前所未有的安寧。他依舊珍重地守著胸前磨破邊角的舊皮囊，每當晚風裡飄來甜水河氣息，便安靜朝東邊輕輕點頭。',
    cult:
      '教團凝固世界的新墨將他柔散的輪廓壓得生硬如鐵，黑臉上那兩點白眼在骨燈陰影下微微發顫。可無論骸原的規矩多嚴酷，角始終把舊斜背包護在懷裡最深處，安靜等著下一個聽得懂枯草低語的溫柔同行者。',
    companionship:
      '跪在淡水村純白的河泥上，他不再發抖地解開死守一生的舊斜背包，將那粒連自己名字都已遺忘的種子親手按入紙面。當兩片鮮明嫩綠在眼前舒展，燈替兩點彎成新月的白眼輕聲翻譯道：「風停了，我們終於到家了。」',
    faded:
      '蓬鬆的黑毛輪廓散作漫天輕煙，那只護了一輩子的舊斜背包滑落白紙，滾出一粒比墨點還小的暗色種子。下一輪霧隙深處，仍有一對清澈微亮的白眼靜靜守在斷舟旁，等著長耳持燈人再一次聽見他的約定。',
  },

  zhong: {
    delivery:
      '金色餘韻穿過萬里白原落回起點驛站時，他腰間信袋裡那封四十年沒能送出的舊信忽然回暖，自行封妥了裂開的火漆。老犬終於卸下風霜，在掛滿不再褪色舊信的木屋裡添火煮茶，迎候這群永遠會被記得的年輕信使歸來。',
    cult:
      '起點驛站的木牆從此不再泛白，可每一封蓋上教團骨印的來信都冷得像冬日紙灰。老忠始終沒解下那隻四十年的舊皮信袋，暗地裡替路過的年輕信使免費補鞋添墨，只低聲叮嚀：「靠租借留住的昨天，算不得回家。」',
    companionship:
      '站在淡水村泛起清濕綠意的河岸邊，跑了四十年墨途的老犬終於卸下舊信袋，眉間深鎖半生的皺紋頭一回徹底舒展開來。他把那封四十年的未寄之信輕輕壓在嫩芽旁的暖石下，笑說有些信，原只需等世界重新長出春天。',
    faded:
      '老骨頭終究走到了力竭之處，他在化入白紙前仍微笑著把信袋擋在徒弟身前，彷彿終於能安穩歇下四十年的腳步。待下一輪晨風吹開起點驛站的木門，門檻前仍會留著一抹老犬般的溫厚氣息，輕輕把無名信推向新啟的墨途。',
  },

  haiweng: {
    delivery:
      '他的祭司長袍上依舊固執地沒有縫上任何一塊井的補丁，可看見這群小信使在金光散盡後依然彼此緊靠，蒼老眸底終究軟了一分。老羊獨自走回骸原拆除了束縛「未名」的鎖鏈，低聲承認——原來並非每一次歸還，都只剩冰冷的遺忘。',
    cult:
      '站在骨林祭壇頂端看「未名」吞盡黑井，公羊長老贏得了畢生所求的永恆，卻在新月第一輪收墨時嘗到刺骨的荒涼。他披著依舊空無補丁的黑袍守著那本無止盡的租名巨冊，終於明白被關進鐵墨裡的愛，早已失去了活著的體溫。',
    companionship:
      '遠遠望見淡水河谷裡那莖鮮活的綠意竟筆直穿透了他懷裡無墨的名冊，一生與黑井為敵的骸原長老竟久久說不出半句話來。百年來頭一回，老羊緩緩垂下羊骨長杖，向身旁路過的小信使借了一根針線，替空蕩的長袍縫上第一塊補丁。',
    faded:
      '直到最後一息，他仍拒絕向那口冷井交出半滴墨水，任由盤角與白鬚陪著心裡不肯典當的舊人一同淡進白紙。下一輪極白迷霧裡，偶爾仍會響起羊骨杖頓地的低沉回音，冷靜而悲憫地叩問每一位旅人：「你真知道永恆的價碼嗎？」',
  },
};

export function getTravelerEpilogue(
  travelerId: TravelerId,
  endingId: EndingId,
): string {
  return TRAVELER_EPILOGUES[travelerId][endingId];
}

