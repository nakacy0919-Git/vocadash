import {DETAIL_LESSON_TOPICS} from './grammarLessonTopics.js';
// FACTBOOK grammar intent and search terminology. Keep vocabulary-only requests separate.
export const GRAMMAR_TOPICS = [
  [
    "主語",
    1,
    [
      "subject",
      "主部",
      "主語とは",
      "主語は何"
    ],
    [
      "主語"
    ]
  ],
  [
    "述語",
    1,
    [
      "predicate",
      "述部"
    ],
    [
      "述語",
      "主語"
    ]
  ],
  [
    "基本文型",
    1,
    [
      "sentence patterns",
      "文型",
      "五文型",
      "svoc",
      "svoo",
      "svc",
      "svo"
    ],
    [
      "基本文型",
      "説明型",
      "授与型",
      "自動型",
      "他動詞型",
      "目的語説明型"
    ]
  ],
  [
    "be動詞",
    1,
    [
      "be verb",
      "be動詞",
      "ビー動詞",
      "b動詞",
      "b 動詞",
      "be 動詞"
    ],
    [
      "be動詞"
    ]
  ],
  [
    "一般動詞",
    1,
    [
      "lexical verb",
      "一般動詞"
    ],
    [
      "一般動詞"
    ]
  ],
  [
    "三単現",
    1,
    [
      "三人称単数現在",
      "三単現のs",
      "third person singular"
    ],
    [
      "一般動詞の変化形",
      "三単現"
    ]
  ],
  [
    "使役動詞",
    1,
    [
      "causative verb",
      "使役",
      "使役構文"
    ],
    [
      "使役動詞",
      "目的語説明型"
    ]
  ],
  [
    "現在形",
    2,
    [
      "simple present",
      "present tense"
    ],
    [
      "現在形"
    ]
  ],
  [
    "過去形",
    2,
    [
      "simple past",
      "past tense"
    ],
    [
      "過去形"
    ]
  ],
  [
    "進行形",
    2,
    [
      "progressive tense",
      "continuous tense",
      "現在進行形",
      "過去進行形"
    ],
    [
      "進行形"
    ]
  ],
  [
    "現在完了進行形",
    2,
    [
      "present perfect continuous",
      "present perfect progressive"
    ],
    [
      "現在完了進行形"
    ]
  ],
  [
    "現在完了形",
    2,
    [
      "present perfect",
      "現在完了"
    ],
    [
      "完了形：経験",
      "完了形：継続",
      "完了形：結果",
      "現在完了"
    ]
  ],
  [
    "過去完了形",
    2,
    [
      "past perfect",
      "過去完了"
    ],
    [
      "過去完了"
    ]
  ],
  [
    "未来完了形",
    2,
    [
      "future perfect",
      "未来完了"
    ],
    [
      "未来完了"
    ]
  ],
  [
    "時制",
    2,
    [
      "tense",
      "時を表す表現",
      "時間表現"
    ],
    [
      "時制",
      "現在形",
      "過去形",
      "完了形",
      "進行形",
      "未来"
    ]
  ],
  [
    "助動詞",
    3,
    [
      "modal verb",
      "modal verbs",
      "auxiliary verb"
    ],
    [
      "助動詞",
      "must",
      "may",
      "will",
      "can",
      "should",
      "shall",
      "have to",
      "had better",
      "used to"
    ]
  ],
  [
    "受動態",
    4,
    [
      "passive voice",
      "受け身",
      "受身"
    ],
    [
      "受動態"
    ]
  ],
  [
    "不定詞",
    5,
    [
      "infinitive",
      "to不定詞",
      "to 不定詞",
      "トゥー不定詞"
    ],
    [
      "不定詞"
    ]
  ],
  [
    "動名詞",
    6,
    [
      "gerund",
      "gerunds"
    ],
    [
      "動名詞"
    ]
  ],
  [
    "現在分詞",
    7,
    [
      "present participle",
      "現在分子",
      "ing形",
      "ing 形"
    ],
    [
      "現在分詞",
      "名詞を修飾する",
      "動詞の-ing形"
    ]
  ],
  [
    "過去分詞",
    7,
    [
      "past participle",
      "過去分子"
    ],
    [
      "過去分詞"
    ]
  ],
  [
    "分詞構文",
    7,
    [
      "participial construction",
      "participle clause",
      "分詞構文"
    ],
    [
      "分詞構文",
      "文の修飾"
    ]
  ],
  [
    "分詞",
    7,
    [
      "participle",
      "分子"
    ],
    [
      "分詞"
    ]
  ],
  [
    "比較",
    8,
    [
      "comparison",
      "比較級",
      "原級",
      "最上級",
      "comparative",
      "superlative"
    ],
    [
      "比較",
      "原級",
      "最上級",
      "as ~ as"
    ]
  ],
  [
    "関係代名詞",
    9,
    [
      "relative pronoun",
      "relative pronouns",
      "関係代名詞",
      "関係代名詞節"
    ],
    [
      "関係代名詞",
      "先行詞"
    ]
  ],
  [
    "関係副詞",
    9,
    [
      "relative adverb",
      "relative adverbs"
    ],
    [
      "関係副詞"
    ]
  ],
  [
    "非制限用法",
    9,
    ["非制限的用法","継続用法","non-restrictive","nonrestrictive","non-defining","non defining relative clause"],
    ["非制限用法","非制限的用法","継続用法"]
  ],
  [
    "関係詞",
    9,
    [
      "relative clause",
      "relative clauses",
      "relative pronoun",
      "関係子",
      "関係詞節"
    ],
    [
      "関係詞",
      "関係代名詞",
      "関係副詞",
      "非制限用法"
    ]
  ],
  [
    "仮定法",
    10,
    [
      "家庭法",
      "仮定方",
      "家庭方",
      "subjunctive",
      "conditionals",
      "conditional sentence",
      "仮定法過去",
      "仮定法過去完了"
    ],
    [
      "仮定法",
      "反事実的な願望",
      "wish"
    ]
  ],
  [
    "否定",
    11,
    [
      "negation",
      "否定文"
    ],
    [
      "否定",
      "not"
    ]
  ],
  [
    "疑問詞",
    12,
    [
      "question words",
      "wh questions",
      "wh疑問文"
    ],
    [
      "疑問詞",
      "wh語"
    ]
  ],
  [
    "疑問文",
    12,
    [
      "question sentence",
      "interrogative"
    ],
    [
      "疑問文"
    ]
  ],
  [
    "強調",
    13,
    [
      "emphasis",
      "強調構文"
    ],
    [
      "強調"
    ]
  ],
  [
    "倒置",
    13,
    [
      "inversion"
    ],
    [
      "倒置"
    ]
  ],
  [
    "省略",
    13,
    [
      "ellipsis"
    ],
    [
      "省略",
      "代用"
    ]
  ],
  [
    "話法",
    13,
    [
      "reported speech",
      "direct speech",
      "indirect speech",
      "間接話法",
      "直接話法"
    ],
    [
      "話法"
    ]
  ],
  [
    "名詞",
    14,
    [
      "noun",
      "nouns"
    ],
    [
      "名詞"
    ]
  ],
  [
    "冠詞",
    14,
    [
      "article",
      "articles"
    ],
    [
      "a / an",
      "the",
      "限定詞"
    ]
  ],
  [
    "代名詞",
    14,
    [
      "pronoun",
      "pronouns"
    ],
    [
      "代名詞",
      "主格",
      "所有格",
      "目的格"
    ]
  ],
  [
    "形容詞",
    15,
    [
      "adjective",
      "adjectives",
      "形容子"
    ],
    [
      "形容詞"
    ]
  ],
  [
    "副詞",
    16,
    [
      "adverb",
      "adverbs",
      "副子"
    ],
    [
      "副詞"
    ]
  ],
  [
    "前置詞",
    17,
    [
      "preposition",
      "prepositions",
      "前置子"
    ],
    [
      "前置詞"
    ]
  ],
  [
    "接続詞",
    18,
    [
      "conjunction",
      "conjunctions",
      "接続子",
      "従属接続詞",
      "等位接続詞"
    ],
    [
      "接続詞",
      "従位接続",
      "等位接続"
    ]
  ]
];
GRAMMAR_TOPICS.push(...DETAIL_LESSON_TOPICS.map(([name,chapter,aliases])=>[name,chapter,aliases,[name]]));
export function normalizeGrammar(value){return String(value??"").normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim()}

export function phraseHas(hay,needle){const a=normalizeGrammar(hay),b=normalizeGrammar(needle);if(!b)return false;if(/^[a-z0-9' -]+$/i.test(b)){const escaped=b.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return new RegExp("(^|[^a-z0-9])"+escaped+"($|[^a-z0-9])","i").test(a)}return a.includes(b)}

export function matchGrammarTopics(value){const s=normalizeGrammar(value);const found=[];for(const [name,chapter,aliases,terms] of GRAMMAR_TOPICS){const matches=[name,...aliases].filter(a=>phraseHas(s,a));if(matches.length)found.push({name,chapter,terms,match:matches.sort((a,b)=>b.length-a.length)[0]})}const nonRestrictive=found.some(t=>t.name==='非制限用法'||t.name==='非制限用法のwhich');const filtered=found.filter(t=>!(nonRestrictive&&t.name==='制限用法'));filtered.sort((a,b)=>b.match.length-a.match.length);return filtered.filter((x,i)=>!filtered.slice(0,i).some(y=>y.match!==x.match&&phraseHas(y.match,x.match)))}

export function parseGrammarCommand(raw){const s=normalizeGrammar(raw).replace(/^(?:hey\s+dash|dash(?:\s+assistant)?|(?:ねえ)?ダッシュ)[\s、,:，]*/i,"").replace(/(?:えっと|えーと|あのー)/g," ").trim();if(!s)return null;const explicit=/(?:英文法|文法(?:の)?(?:動画|解説|検索)|factbook|grammar(?:\s+(?:video|lesson|search|example|explanation))?)/i.test(s);const matches=matchGrammarTopics(s);const ambiguous=new Set(["subject","predicate","tense","noun","article","comparison","pronoun","participle","conditionals","inversion","emphasis","modifier","modification","complement","antecedent","determiner","quantifier","parenthesis","substitution","apposition"]);const natural=matches.some(t=>/[ぁ-んァ-ヶ一-龯]/.test(t.match)||!ambiguous.has(t.match)||/\b(?:explain|how|difference|video|lesson|grammar)\b/i.test(s));if(!explicit&&!natural)return null;let value=s.replace(/(?:を|が)?(?:動画で|文法動画で|英文法動画で)?(?:教えて(?:ください)?|解説して(?:ください)?|見せて(?:ください)?|表示して(?:ください)?|検索して(?:ください)?|知りたい|わからない|分からない|わかんない)(?:です)?[。？！!?]*$/,"").replace(/^(?:show me|explain|find|search for|tell me about|what is|what are)\s+/i,"").replace(/^(?:factbook|英文法(?:動画)?|文法動画|grammar(?:\s+(?:video|lesson|search|example|explanation))?)[\s:：をでの]*(?:for\s+|about\s+|using\s+)?/i,"").replace(/[。？！!?]+$/,"").trim();return {kind:"grammar",value:value||matches[0]?.name||""}}
