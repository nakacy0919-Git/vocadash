import {FACTBOOK_BROWSE_CHAPTERS,browseFactbook} from './factbookSearch.js';

// Editorial grammar relationships; lesson mapping uses the existing numbered video catalogue.
const profiles={
1:['Sentence patterns','語の役割と語順を理解し、文の骨格を組み立てる。','She gave me a book.','彼女は私に本をくれた。','S V O C'],
2:['Tense & aspect','時点と、動作の進行・完了などの捉え方を表す。','I have lived here for three years.','私はここに3年間住んでいる。','TIME'],
3:['Modals','可能性・義務・推量など、話し手の判断を動詞に加える。','You should see a doctor.','医者に診てもらったほうがよい。','CAN'],
4:['Passive voice','動作を受ける側を主語にする。基本は be + 過去分詞。','The bridge was built in 1990.','その橋は1990年に建てられた。','BE + PP'],
5:['Infinitives','to + 動詞の原形を名詞・形容詞・副詞に相当する働きで使う。','I want to learn Spanish.','私はスペイン語を学びたい。','TO'],
6:['Gerunds','動詞の -ing 形を名詞に相当する働きで使う。','Learning languages takes time.','言語を学ぶには時間がかかる。','-ING'],
7:['Participles','現在分詞・過去分詞で名詞を修飾したり、節の内容を簡潔に表したりする。','The girl playing the piano is my sister.','ピアノを弾いている少女は私の姉妹だ。','V-ING / PP'],
8:['Comparison','程度や数量を比べ、同等・優劣・最上位を表す。','This book is more interesting than that one.','この本はあの本より面白い。','AS / THAN'],
9:['Relative clauses','関係詞を使って名詞などに説明を加える。','I know a girl who speaks French.','私はフランス語を話す少女を知っている。','WHO / WHICH'],
10:['Subjunctive & hypothetical','事実と異なる仮定や願望などを表す。','If I were you, I would try again.','もし私があなたなら、もう一度挑戦する。','IF / WOULD'],
11:['Negation','not や否定語を使い、文や一部の意味を否定する。','Not everyone agreed.','全員が賛成したわけではない。','NOT'],
12:['Questions','疑問詞や助動詞を使い、情報を尋ねる。','What did you buy yesterday?','昨日何を買いましたか。','WH?'],
13:['Emphasis & reporting','強調・倒置・省略・話法で伝え方を変える。','It was yesterday that I met her.','私が彼女に会ったのは昨日だった。','FOCUS'],
14:['Nouns & pronouns','人・物・概念を表し、冠詞や代名詞で指示対象を明確にする。','I bought a book. The book was useful.','本を買った。その本は役に立った。','NOUN'],
15:['Adjectives','名詞を説明し、補語として性質や状態を表す。','The soup smells delicious.','そのスープはおいしそうな香りがする。','ADJ'],
16:['Adverbs','動詞・形容詞・副詞・文などを修飾する。','She speaks English very fluently.','彼女は英語をとても流暢に話す。','ADV'],
17:['Prepositions','名詞句と組み合わせて、時・場所・方向などの関係を表す。','We arrived at the station.','私たちは駅に着いた。','IN / ON'],
18:['Conjunctions','語・句・節をつなぎ、論理関係を表す。','I stayed home because it was raining.','雨が降っていたので家にいた。','AND / IF']
};
const details={
106:['It is fun to learn English.','英語を学ぶのは楽しい。','to不定詞が名詞の働きをする。形式主語 it と組み合わせることもできる。'],
111:['I need something to drink.','何か飲むものが必要だ。','to不定詞が名詞・代名詞を後ろから説明する。'],
113:['I went to the library to study.','勉強するために図書館へ行った。','to不定詞が目的や理由などを補足する。'],
125:['I enjoy reading books.','私は読書を楽しむ。','動名詞は主語・目的語などになれる。動詞によって目的語に取る形が異なる。'],
132:['Look at the sleeping baby.','眠っている赤ちゃんを見て。','現在分詞は進行・能動的な関係、過去分詞は受動・完了的な関係を表すことが多い。'],
137:['The book written by her is popular.','彼女によって書かれた本は人気だ。','分詞句は名詞を後ろから説明できる。'],
139:['Feeling tired, I went to bed early.','疲れていたので早く寝た。','分詞構文は主節との意味関係を文脈で表す。'],
163:['The man who lives next door is kind.','隣に住んでいる男性は親切だ。','関係代名詞は先行詞を説明する節の中で主語や目的語などになる。'],
170:['This is the town where I grew up.','ここは私が育った町だ。','関係副詞は関係節の中で場所・時・理由などを表す。'],
178:['If I had known, I would have helped.','知っていたら手伝ったのに。','仮定法過去・過去完了は事実と異なる仮定などを表す。'],
53:['I have just finished my homework.','ちょうど宿題を終えたところだ。','完了形は have と過去分詞を組み合わせる。'],
42:['She is reading a book.','彼女は本を読んでいる。','進行形は be と現在分詞を組み合わせる。'],
93:['English is spoken here.','ここでは英語が話されている。','受動態は be と過去分詞が基本。時制・助動詞とも組み合わせられる。'],
247:['It is important to listen.','聞くことは重要だ。','it や one には文脈に応じた指示・代用などの働きがある。'],
309:['If it rains, we will stay home.','雨が降ったら家にいる。','条件・譲歩・理由などを表す従属接続詞で節をつなぐ。']
};
export const RELATION_LABELS={detail:'詳細項目',foundation:'基礎・上位',contrast:'比較・区別',structure:'構文・形のつながり',extension:'応用・発展'};
export const GRAMMAR_NODES=FACTBOOK_BROWSE_CHAPTERS.filter(c=>c.chapter>0).flatMap(c=>{
 const [en,description,example,ja,symbol]=profiles[c.chapter];
 return [{id:'c'+c.chapter,chapter:c.chapter,label:c.category,en,description,example,ja,symbol,count:c.count},...c.topics.map(topic=>{
  const p=details[topic.start];return {id:'t'+topic.start,chapter:c.chapter,topic,label:topic.label,en,symbol,description:p?.[2]||'',example:p?.[0]||'',ja:p?.[1]||'',count:browseFactbook(c.chapter,topic).length};
 })];
});
export const GRAMMAR_BY_ID=new Map(GRAMMAR_NODES.map(n=>[n.id,n]));
const links=new Map(GRAMMAR_NODES.map(n=>[n.id,[]]));
function directed(a,b,type,reason){if(!links.has(a)||!links.has(b)||a===b||links.get(a).some(x=>x.id===b))return;links.get(a).push({id:b,type,reason});}
function connect(a,b,type,reason){directed(a,b,type,reason);directed(b,a,type,reason);}
for(const n of GRAMMAR_NODES.filter(n=>n.topic)){directed('c'+n.chapter,n.id,'detail','このカテゴリーの詳細テーマ');directed(n.id,'c'+n.chapter,'foundation','この項目の上位カテゴリー');}
const cross=[
['c1','c4','structure','目的語を主語にする受動態と文型の関係'],
['c1','c5','structure','不定詞が主語・目的語・補語になる'],
['c1','c6','structure','動名詞が主語や目的語になる'],
['c1','c15','structure','形容詞が補語になる'],
['c1','c12','extension','基本語順から疑問文の語順へ'],
['c1','c11','extension','肯定文から否定文へ'],
['c1','c14','foundation','名詞・代名詞が主語や目的語になる'],
['c2','c3','structure','未来・推量を助動詞で表す'],
['c2','c7','structure','進行形・完了形で分詞を使う'],
['c2','c4','structure','受動態に時制や完了を組み合わせる'],
['c2','c10','contrast','過去形が時ではなく仮定を表すことがある'],
['c2','c13','extension','間接話法での時制の一致'],
['c3','c4','structure','助動詞 + be + 過去分詞'],
['c3','c10','structure','would / could で仮定の結果を表す'],
['c3','c11','structure','助動詞と not の組み合わせ'],
['c3','c12','structure','助動詞を使った疑問文'],
['c4','c7','structure','受動態で過去分詞を使う'],
['c4','c17','structure','行為者を示す by などの前置詞'],
['c5','c6','contrast','to do と doing の意味・働きの違い'],
['c5','c7','contrast','準動詞の働きと形の違い'],
['c5','c14','structure','形式主語 it と名詞的用法'],
['c5','c15','structure','名詞を説明する形容詞的用法'],
['c5','c16','structure','目的などを表す副詞的用法'],
['c5','c9','contrast','名詞を後ろから説明する異なる形'],
['c6','c7','contrast','同じ -ing 形でも名詞的用法と分詞は異なる'],
['c6','c17','structure','前置詞の後ろに動名詞を置く'],
['c7','c9','contrast','分詞句と関係節による後置修飾'],
['c7','c18','contrast','分詞構文と接続詞を使った副詞節'],
['c7','c15','structure','分詞と形容詞による名詞修飾'],
['c8','c15','structure','形容詞の比較級・最上級'],
['c8','c16','structure','副詞の比較級・最上級'],
['c8','c18','structure','as や than に続く節'],
['c9','c14','structure','先行詞と代名詞の働き'],
['c9','c12','contrast','who / which / where の疑問詞と関係詞の違い'],
['c9','c15','structure','名詞を修飾する節と形容詞'],
['c10','c18','contrast','現実的な条件と事実に反する仮定'],
['c11','c13','extension','否定語による倒置・強調'],
['c11','c12','structure','否定疑問文・付加疑問文'],
['c11','c16','structure','never などの否定・頻度の副詞'],
['c12','c13','extension','疑問文の直接話法・間接話法'],
['c13','c14','structure','強調構文の it と代名詞'],
['c14','c15','structure','限定詞・形容詞と名詞の組み立て'],
['c14','c17','structure','前置詞の目的語となる名詞句'],
['c15','c16','contrast','形容詞と副詞の修飾対象の違い'],
['c16','c17','contrast','副詞と前置詞句による修飾'],
['c17','c18','contrast','前置詞 + 名詞句と接続詞 + 節'],
['t106','t125','contrast','主語や目的語になる不定詞と動名詞'],
['t106','t247','structure','形式主語 it と to不定詞'],
['t111','t137','contrast','不定詞と分詞句による後置修飾'],
['t111','t163','contrast','不定詞と関係節による名詞修飾'],
['t113','t314','contrast','目的を表す to不定詞と so that などの節'],
['t125','t132','contrast','動名詞と現在分詞の -ing の違い'],
['t125','t273','structure','前置詞の目的語に動名詞を使う'],
['t129','t93','structure','動名詞の受動態 being + 過去分詞'],
['t129','t53','structure','完了形と having + 過去分詞'],
['t132','t42','structure','be + 現在分詞で進行形'],
['t132','t53','structure','have + 過去分詞で完了形'],
['t132','t93','structure','be + 過去分詞で受動態'],
['t137','t163','contrast','分詞句と関係代名詞節で名詞を修飾'],
['t137','t258','structure','形容詞・分詞の後置修飾'],
['t139','t309','contrast','分詞構文と理由・条件などの副詞節'],
['t139','t317','contrast','時を表す分詞構文と接続詞の節'],
['t178','t35','contrast','仮定法の過去形と通常の過去時制'],
['t178','t53','structure','仮定法過去完了と had + 過去分詞'],
['t178','t309','contrast','仮定法と通常の if 条件文'],
['t178','t73','structure','仮定法の would / could と助動詞'],
['t180','t178','extension','wish を使う仮定法へ'],
['t60','t215','structure','間接話法における時制の一致'],
['t170','t191','contrast','where / when / why の異なる働き'],
['t163','t191','contrast','who などの関係代名詞と疑問詞'],
['t191','t198','extension','疑問文から付加疑問へ'],
['t182','t129','structure','動名詞を否定する not'],
['t182','t113','structure','不定詞を否定する not to'],
['t206','t186','extension','否定語が文頭に来る場合の倒置'],
['t255','t266','structure','形容詞を程度の副詞で修飾する'],
['t273','t309','contrast','because of + 名詞句と because + 節']
];
for(const [a,b,type,reason] of cross)connect(a,b,type,reason);
export function grammarRelations(id){return (links.get(id)||[]).map(edge=>({...edge,node:GRAMMAR_BY_ID.get(edge.id)}));}
export function findGrammarNodes(query){const q=query.trim().toLowerCase().replace(/[\s　]/g,'');if(!q)return [];return GRAMMAR_NODES.filter(n=>[n.label,n.topic?'':n.en,n.symbol].some(s=>s.toLowerCase().replace(/[\s　]/g,'').includes(q))).slice(0,40);}
