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
export const GRADE3_CLOZE=data.map(([kind,prompt,choices,answer,explanation],i)=>({id:'g3-cloze-v2-'+String(i+1).padStart(2,'0'),kind,question:[prompt,choices,answer,explanation]}));
export const GRADE3_CLOZE_QUESTIONS=GRADE3_CLOZE.map(item=>item.question);
