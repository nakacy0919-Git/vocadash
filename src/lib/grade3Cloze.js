const data=[
  [
    "vocabulary",
    "Mina wants to learn more about the stars. She borrowed a book about ( ) from the school library.",
    [
      "sports",
      "music",
      "space",
      "history"
    ],
    2,
    "星について学びたいので、宇宙（space）についての本を借りました。"
  ],
  [
    "vocabulary",
    "Our town has a swimming ( ) near the station. Many children go there to swim during summer vacation.",
    [
      "pool",
      "bridge",
      "field",
      "factory"
    ],
    0,
    "swimming pool は「プール」。次の文の swim が手がかりです。"
  ],
  [
    "vocabulary",
    "Ken could not carry all the boxes by himself. His brother offered to give him some ( ).",
    [
      "news",
      "food",
      "sleep",
      "help"
    ],
    3,
    "give someone some help は「人を手伝う」。一人で箱を運べない状況です。"
  ],
  [
    "vocabulary",
    "The train was so ( ) that Yuki could not find a seat. She had to stand all the way to school.",
    [
      "quiet",
      "crowded",
      "slow",
      "early"
    ],
    1,
    "座席が見つからないほど混んでいたので crowded（混雑した）が適切です。"
  ],
  [
    "vocabulary",
    "The soccer game was canceled because of the heavy rain. All the players were very ( ) because they had practiced for weeks.",
    [
      "healthy",
      "hungry",
      "disappointed",
      "famous"
    ],
    2,
    "何週間も練習してきた試合が中止になり、がっかりした（disappointed）という文脈です。"
  ],
  [
    "vocabulary",
    "Lisa works at a flower shop. She sometimes gives her customers ( ) about how to take care of plants.",
    [
      "tickets",
      "advice",
      "money",
      "letters"
    ],
    1,
    "give advice about ～ は「～について助言する」。植物の世話の仕方についてです。"
  ],
  [
    "vocabulary",
    "We had a school trip to a farm yesterday. I had a chance to feed the animals, and it was a wonderful ( ) for me.",
    [
      "experience",
      "subject",
      "message",
      "machine"
    ],
    0,
    "実際に動物に餌をやったことは experience（経験）です。"
  ],
  [
    "phrase",
    "Aki was going to buy a new dictionary, but she found one at home. She decided to use it ( ) buying another one.",
    [
      "because of",
      "as for",
      "in front of",
      "instead of"
    ],
    3,
    "instead of ～ing は「～する代わりに」。新しく買わず家にある辞書を使います。"
  ],
  [
    "phrase",
    "Taro is not at home now. He went to the station to ( ) his aunt, who is coming from Osaka by train.",
    [
      "turn off",
      "pick up",
      "put on",
      "give up"
    ],
    1,
    "pick up 人 は「人を迎えに行く」。電車で来るおばを駅で迎えます。"
  ],
  [
    "phrase",
    "My little sister wants to join the tennis club. She is looking ( ) to playing with her friends after school.",
    [
      "up",
      "back",
      "around",
      "forward"
    ],
    3,
    "look forward to ～ing は「～することを楽しみにする」。"
  ],
  [
    "phrase",
    "When you finish using the scissors, please put them ( ) in the box. Other students will need them later.",
    [
      "away from",
      "out of",
      "back",
      "across"
    ],
    2,
    "put ～ back は「～を元の場所に戻す」。他の生徒も使うので箱に戻します。"
  ],
  [
    "grammar",
    "I started learning the guitar last year. I have practiced it every day ( ) then.",
    [
      "since",
      "until",
      "before",
      "during"
    ],
    0,
    "since then は「それ以来」。現在完了と組み合わせて過去から今までの継続を表します。"
  ],
  [
    "grammar",
    "The cake on the table looks delicious. It was ( ) by my younger brother this morning.",
    [
      "makes",
      "making",
      "make",
      "made"
    ],
    3,
    "was made は受け身。ケーキは弟によって作られました。"
  ],
  [
    "grammar",
    "I want to visit the new museum this weekend. Do you know ( ) it opens on Sundays?",
    [
      "which",
      "who",
      "when",
      "whose"
    ],
    2,
    "when it opens は「何時に開くか」という間接疑問文です。"
  ],
  [
    "grammar",
    "My cousin gave me a book for my birthday. It is the most interesting story that I have ever ( ).",
    [
      "to read",
      "read",
      "reading",
      "reads"
    ],
    1,
    "have ever read は「これまで読んだことがある」。read の過去分詞も read と書きます。"
  ]
];
const base=data.map(([kind,prompt,choices,answer,explanation],i)=>({id:'g3-cloze-v2-'+String(i+1).padStart(2,'0'),kind,question:[prompt,choices,answer,explanation]}));


const additional=[
  [
    [
      "vocabulary",
      "My father is a ( ). He makes bread and cakes at a shop near our house.",
      [
        "farmer",
        "pilot",
        "baker",
        "driver"
      ],
      2,
      "パンやケーキを作る職業は baker（パン職人）。"
    ],
    [
      "vocabulary",
      "We cannot see the mountains from our hotel today. There are thick ( ) in the sky.",
      [
        "clouds",
        "stars",
        "leaves",
        "shadows"
      ],
      0,
      "空に厚い雲（clouds）があるため山が見えません。"
    ],
    [
      "vocabulary",
      "My aunt sent me a birthday card from Canada. I was happy to ( ) it yesterday.",
      [
        "choose",
        "borrow",
        "carry",
        "receive"
      ],
      3,
      "送られたカードを受け取る receive。"
    ],
    [
      "vocabulary",
      "The library is a good place to study. We must keep ( ) so that other people can read.",
      [
        "busy",
        "quiet",
        "warm",
        "early"
      ],
      1,
      "他の人が読書できるよう静かにする keep quiet。"
    ],
    [
      "vocabulary",
      "Please write your name and ( ) on this form. We will send the tickets to your home.",
      [
        "address",
        "hobby",
        "height",
        "subject"
      ],
      0,
      "自宅にチケットを送るため住所 address が必要。"
    ],
    [
      "vocabulary",
      "The bus was late this morning, so I almost ( ) the first class at school.",
      [
        "finished",
        "joined",
        "missed",
        "taught"
      ],
      2,
      "遅刻して授業に間に合わない miss a class。"
    ],
    [
      "vocabulary",
      "My sister is good at taking pictures. She won first ( ) in a photo contest last month.",
      [
        "price",
        "prize",
        "point",
        "page"
      ],
      1,
      "コンテストの賞は prize。win first prize。"
    ],
    [
      "phrase",
      "It was cold outside, so my mother told me to ( ) my coat before leaving the house.",
      [
        "turn down",
        "take off",
        "look for",
        "put on"
      ],
      3,
      "外出前にコートを着る put on。"
    ],
    [
      "phrase",
      "I have a lot of homework tonight. Could you ( ) your little brother while I study?",
      [
        "run away from",
        "get out of",
        "take care of",
        "look forward to"
      ],
      2,
      "弟の世話をする take care of。"
    ],
    [
      "phrase",
      "We planned to play baseball, but the game was canceled ( ) the rain.",
      [
        "because of",
        "in front of",
        "next to",
        "as well as"
      ],
      0,
      "名詞 the rain の前で理由を表す because of。"
    ],
    [
      "phrase",
      "The room was dark when I got home. I ( ) the light and started doing my homework.",
      [
        "took out",
        "picked up",
        "gave up",
        "turned on"
      ],
      3,
      "電気をつける turn on。"
    ],
    [
      "grammar",
      "My uncle lives in London. He ( ) there for ten years and still works there.",
      [
        "lived",
        "has lived",
        "will live",
        "is living"
      ],
      1,
      "for ten years と現在までの継続を表す現在完了。"
    ],
    [
      "grammar",
      "This is the bicycle ( ) my grandfather gave me last week. I ride it to school every day.",
      [
        "where",
        "who",
        "which",
        "when"
      ],
      2,
      "先行詞 bicycle を修飾する目的格の関係代名詞 which。"
    ],
    [
      "grammar",
      "My brother is only six, but he is already tall ( ) to reach the shelf.",
      [
        "such",
        "too",
        "very",
        "enough"
      ],
      3,
      "形容詞＋enough＋to で「～するのに十分…」。"
    ],
    [
      "grammar",
      "When I arrived at the station, my friends ( ) for me near the entrance.",
      [
        "were waiting",
        "wait",
        "are waiting",
        "will wait"
      ],
      0,
      "過去のある時点で進行中の動作は過去進行形。"
    ]
  ],
  [
    [
      "vocabulary",
      "We visited a small island during our vacation. The only way to get there was by ( ).",
      [
        "truck",
        "boat",
        "train",
        "bicycle"
      ],
      1,
      "島に渡るための乗り物は boat。"
    ],
    [
      "vocabulary",
      "My teacher asked us to write a ( ) about our school trip. I wrote about the museum we visited.",
      [
        "report",
        "receipt",
        "ticket",
        "map"
      ],
      0,
      "旅行について書く報告文 report。"
    ],
    [
      "vocabulary",
      "I was very ( ) after running five kilometers. I drank a glass of water as soon as I got home.",
      [
        "lonely",
        "sleepy",
        "thirsty",
        "careful"
      ],
      2,
      "水を飲んだことから喉が渇いた thirsty。"
    ],
    [
      "vocabulary",
      "We need to ( ) some money for our trip next summer. I will stop buying snacks every day.",
      [
        "spend",
        "save",
        "lose",
        "lend"
      ],
      1,
      "旅行のためにお金を貯める save money。"
    ],
    [
      "vocabulary",
      "The doctor told me to take this ( ) three times a day until I feel better.",
      [
        "picture",
        "message",
        "exercise",
        "medicine"
      ],
      3,
      "医師の指示で服用する薬 medicine。"
    ],
    [
      "vocabulary",
      "My cousin speaks English and French. She wants to learn another ( ) next year.",
      [
        "sport",
        "instrument",
        "language",
        "recipe"
      ],
      2,
      "英語・フランス語に続く言語 language。"
    ],
    [
      "vocabulary",
      "The soccer team has a new ( ). He teaches the players how to work together.",
      [
        "coach",
        "passenger",
        "customer",
        "guest"
      ],
      0,
      "選手を指導する coach。"
    ],
    [
      "phrase",
      "I could not understand this word. I decided to ( ) it in a dictionary.",
      [
        "get over",
        "turn off",
        "put away",
        "look up"
      ],
      3,
      "辞書で調べる look up。"
    ],
    [
      "phrase",
      "The meeting will begin at nine. Please arrive ( ) time so that we can start together.",
      [
        "at",
        "on",
        "of",
        "by"
      ],
      1,
      "時間どおりは on time。"
    ],
    [
      "phrase",
      "My brother likes playing the guitar. He practices every day and never wants to ( ).",
      [
        "come in",
        "sit down",
        "give up",
        "wake up"
      ],
      2,
      "諦める give up。"
    ],
    [
      "phrase",
      "My father is going to ( ) a new hobby when he retires. He wants to learn to paint.",
      [
        "take back",
        "take off",
        "take out",
        "take up"
      ],
      3,
      "新しい趣味を始める take up。"
    ],
    [
      "grammar",
      "I have never visited Australia, but I hope ( ) there with my family someday.",
      [
        "to go",
        "going",
        "went",
        "gone"
      ],
      0,
      "hope to do の形。"
    ],
    [
      "grammar",
      "This is the park ( ) we played soccer yesterday. It is near my house.",
      [
        "which",
        "who",
        "where",
        "whose"
      ],
      2,
      "場所を表す関係副詞 where。"
    ],
    [
      "grammar",
      "The windows were dirty, so they ( ) by the students after class.",
      [
        "were cleaned",
        "were cleaning",
        "have cleaned",
        "will clean"
      ],
      0,
      "窓が掃除されたので受け身の過去形。"
    ],
    [
      "grammar",
      "My mother asked me ( ) the door because it was cold outside.",
      [
        "close",
        "closed",
        "closing",
        "to close"
      ],
      3,
      "ask 人 to do で「人に～するよう頼む」。"
    ]
  ],
  [
    [
      "vocabulary",
      "The museum is usually closed on Mondays, but today is a national ( ), so it is open.",
      [
        "meeting",
        "holiday",
        "season",
        "lesson"
      ],
      1,
      "national holiday は祝日。"
    ],
    [
      "vocabulary",
      "I want to make curry tonight. I need to buy some ( ), such as onions and carrots.",
      [
        "flowers",
        "desserts",
        "drinks",
        "vegetables"
      ],
      3,
      "玉ねぎやニンジンは vegetables。"
    ],
    [
      "vocabulary",
      "My little brother cannot read the sign because the letters are too ( ). I will read it for him.",
      [
        "deep",
        "heavy",
        "small",
        "wide"
      ],
      2,
      "読みにくいほど文字が小さい small。"
    ],
    [
      "vocabulary",
      "The teacher asked a difficult question, but Emi knew the ( ). She raised her hand.",
      [
        "answer",
        "order",
        "secret",
        "reason"
      ],
      0,
      "質問に対する答え answer。"
    ],
    [
      "vocabulary",
      "My family moved to a new town last year. Our new ( ) often invite us to their house.",
      [
        "drivers",
        "parents",
        "visitors",
        "neighbors"
      ],
      3,
      "近所の人 neighbors。"
    ],
    [
      "vocabulary",
      "There was a fire in the kitchen, but everyone was able to leave the building ( ).",
      [
        "slowly",
        "safely",
        "angrily",
        "secretly"
      ],
      1,
      "全員が無事に避難した safely。"
    ],
    [
      "vocabulary",
      "We should ( ) the environment by using less plastic. Small changes can make a difference.",
      [
        "describe",
        "forget",
        "protect",
        "follow"
      ],
      2,
      "環境を守る protect。"
    ],
    [
      "phrase",
      "I was sick yesterday, so I could not go to school. My friend helped me ( ) with my homework.",
      [
        "get off",
        "break down",
        "go away",
        "catch up"
      ],
      3,
      "遅れを取り戻す catch up with。"
    ],
    [
      "phrase",
      "The train will leave soon. We should ( ) or we will miss it.",
      [
        "hurry up",
        "lie down",
        "grow up",
        "turn around"
      ],
      0,
      "電車に間に合うよう急ぐ hurry up。"
    ],
    [
      "phrase",
      "I am interested ( ) learning about different cultures. I want to travel around the world.",
      [
        "at",
        "on",
        "in",
        "to"
      ],
      2,
      "be interested in ～ing。"
    ],
    [
      "phrase",
      "My grandmother gave me this watch. I always ( ) it when I travel because it is special to me.",
      [
        "take along",
        "throw away",
        "give back",
        "put off"
      ],
      0,
      "持っていく take along。"
    ],
    [
      "grammar",
      "We were surprised ( ) that our team had won the contest. We did not expect to win.",
      [
        "hear",
        "heard",
        "hearing",
        "to hear"
      ],
      3,
      "感情の原因を示す不定詞。be surprised to hear。"
    ],
    [
      "grammar",
      "This bag is much ( ) than the one I bought last year. It is easier to carry.",
      [
        "light",
        "lighter",
        "lightest",
        "more light"
      ],
      1,
      "比較級 lighter。"
    ],
    [
      "grammar",
      "I do not know ( ) to use this machine. Could you show me the steps?",
      [
        "how",
        "what",
        "who",
        "whose"
      ],
      0,
      "how to do で「～する方法」。"
    ],
    [
      "grammar",
      "The girl ( ) under the tree is my sister. She is reading a book about animals.",
      [
        "sits",
        "sat",
        "sitting",
        "to sitting"
      ],
      2,
      "現在分詞 sitting が girl を後ろから修飾。"
    ]
  ],
  [
    [
      "vocabulary",
      "The weather was bad, so our teacher decided to ( ) the school picnic until next Friday.",
      [
        "postpone",
        "repeat",
        "record",
        "describe"
      ],
      0,
      "予定を次の金曜日まで延期する postpone。"
    ],
    [
      "vocabulary",
      "The restaurant was full when we arrived. We had to wait for a ( ) to become free.",
      [
        "meal",
        "menu",
        "plate",
        "table"
      ],
      3,
      "満席の店で空くのを待つテーブル table。"
    ],
    [
      "vocabulary",
      "My friend gave me some useful ( ) before the speech contest. It helped me feel less nervous.",
      [
        "equipment",
        "advice",
        "traffic",
        "weather"
      ],
      1,
      "スピーチ前の有益な助言 advice。"
    ],
    [
      "vocabulary",
      "We use a ( ) to find the meaning of words. I often use one on my tablet.",
      [
        "camera",
        "calendar",
        "dictionary",
        "calculator"
      ],
      2,
      "単語の意味を調べる辞書 dictionary。"
    ],
    [
      "vocabulary",
      "The park is a popular ( ) for tourists in spring. Many people come to see the flowers.",
      [
        "rule",
        "habit",
        "skill",
        "place"
      ],
      3,
      "観光客が訪れる場所 place。"
    ],
    [
      "vocabulary",
      "I bought a new jacket, but it was too large. I went back to the shop to ( ) it for a smaller one.",
      [
        "exchange",
        "collect",
        "repair",
        "wash"
      ],
      0,
      "別のサイズに交換する exchange A for B。"
    ],
    [
      "vocabulary",
      "I could not hear the announcement clearly because there was too much ( ) in the station.",
      [
        "light",
        "space",
        "noise",
        "heat"
      ],
      2,
      "アナウンスが聞こえないほどの騒音 noise。"
    ],
    [
      "phrase",
      "Before we leave for the airport, please ( ) sure that you have your passport.",
      [
        "make",
        "take",
        "give",
        "have"
      ],
      0,
      "make sure that ～ は「～を確認する」。"
    ],
    [
      "phrase",
      "The teacher was absent today, so Mr. Brown taught our class ( ) her.",
      [
        "according to",
        "away from",
        "in addition to",
        "instead of"
      ],
      3,
      "先生の代わりに instead of。"
    ],
    [
      "phrase",
      "My parents are proud ( ) my sister because she passed a difficult exam.",
      [
        "at",
        "of",
        "for",
        "with"
      ],
      1,
      "be proud of ～ は「～を誇りに思う」。"
    ],
    [
      "phrase",
      "I found an old photograph while I was cleaning my room. It ( ) me of my childhood.",
      [
        "reminded",
        "heard",
        "waited",
        "thought"
      ],
      0,
      "remind 人 of ～ は「人に～を思い出させる」。"
    ],
    [
      "grammar",
      "It has been raining since this morning. I wonder ( ) it will stop before the soccer game.",
      [
        "who",
        "which",
        "if",
        "whose"
      ],
      2,
      "wonder if ～ は「～かどうかと思う」。"
    ],
    [
      "grammar",
      "My brother enjoys ( ) music while he does his homework. His favorite singer is from Korea.",
      [
        "listen to",
        "listening to",
        "listened to",
        "to listening"
      ],
      1,
      "enjoy の後は動名詞。listen to music。"
    ],
    [
      "grammar",
      "The song ( ) by the students at the festival was very beautiful. Everyone enjoyed it.",
      [
        "sings",
        "singing",
        "sang",
        "sung"
      ],
      3,
      "過去分詞 sung が song を修飾する。"
    ],
    [
      "grammar",
      "I will call you as soon as I ( ) at the hotel. Please wait for my message.",
      [
        "arrived",
        "will arrive",
        "arrive",
        "am arrived"
      ],
      2,
      "時を表す副詞節では未来のことも現在形。"
    ]
  ]
];
export const GRADE3_SETS=[base,...additional.map((rows,j)=>rows.map(([kind,prompt,choices,answer,explanation],i)=>({id:'g3-cloze-set'+String(j+2).padStart(2,'0')+'-'+String(i+1).padStart(2,'0'),kind,question:[prompt,choices,answer,explanation]})))];
export const GRADE3_CLOZE=GRADE3_SETS.flat();
export const GRADE3_CLOZE_QUESTIONS=GRADE3_CLOZE.map(item=>item.question);
export function grade3Set(index=0){return GRADE3_SETS[Math.max(0,Math.min(GRADE3_SETS.length-1,Math.floor(Number(index)||0)))];}
