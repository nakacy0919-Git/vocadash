import {FACTBOOK_BROWSE_CHAPTERS,browseFactbook} from './factbookSearch.js';
import {GRAMMAR_COMPARISONS} from './grammarComparisons.js';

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
137:['He sat reading a book.','彼は本を読みながら座っていた。','分詞句は動作に伴う状況などを補足することができる。'],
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
export const RELATION_LABELS={detail:'詳細項目',foundation:'基礎・上位',contrast:'比較・区別',structure:'構文・形のつながり',extension:'応用・発展',lesson:'個別解説動画',supplement:'補足・別解説'};
const coreNodes=FACTBOOK_BROWSE_CHAPTERS.filter(c=>c.chapter>0).flatMap(c=>{
 const [en,description,example,ja,symbol]=profiles[c.chapter];
 return [{id:'c'+c.chapter,chapter:c.chapter,label:c.category,en,description,example,ja,symbol,count:c.count},...c.topics.map(topic=>{
  const p=details[topic.start];return {id:'t'+topic.start,chapter:c.chapter,topic,label:topic.label,en,symbol,description:p?.[2]||'',example:p?.[0]||'',ja:p?.[1]||'',count:browseFactbook(c.chapter,topic).length};
 })];
});
// Only index identifiable lessons. A supplemental video is assigned by its explicit title.
const extraTargets={
 'XHJgLr0rWWg':298,'Y7Gah11QUVw':311,'pjH_929qRYc':88,'Xfnq90lk7JE':188,'h6jcLTMB17M':178,'LnAb6cqgBlo':153,'_1ooeJY1qnI':185,'W56crb6wZSI':125,'CD-ied_37xg':132,'-WtqcCCF2vU':220,
 'q6VkbsxRoRs':293,'PCWzyAdgBpA':296,'vmFXQky_G3o':298,'DCLFpKB7zxQ':58,'Arx_F-VK8Ac':302,'it7VV9RLks8':54,'4KswFGah4c8':295,'Crp_CsuqSdc':276,'BERJsnBmUX0':54,'G7vcQvKx050':54,'Woefw2TwWa4':282,'PdrdFncMiw4':294,'YYFCwYDvTeE':291,'ewjBa63L2fs':153,'7yovFukGG0Q':280,'Fpq8YPc9YTA':304,'9ciCBHIzBXg':278,'mk8YQvA5XhQ':59,'Q7tsbwW2s2A':300,'mDVOeIFWeQs':299,'-E1NfRKp5FA':279,'djLUcopJzC4':286,'EijuM6z7SfA':292,'qtiBqRUBcIg':284,'Er4AqDbtQOc':303,'PLF_7tUXMH0':277,'ebHvhPeVkvE':283,'drvbpzFiDa4':285,'WQlWyNDjGa8':288,'902ODisrUVo':290,'SB5ErLjyngM':163,'N_68E1T-dvM':307,'9kcRhoO68sg':283,'zwP6Q2KHNNQ':287
};
const numberTopics=coreNodes.filter(n=>n.topic);
const identifiable=v=>v.id&&!v.title.includes('題名に詳細なし');
const numbered=FACTBOOK_BROWSE_CHAPTERS.filter(c=>c.chapter>0).flatMap(c=>browseFactbook(c.chapter)).filter(identifiable);
const extra=browseFactbook(0).filter(v=>extraTargets[v.id]);
const toLesson=(v,topic)=>({id:'v:'+v.id,chapter:topic.chapter,topic:topic.topic,topicId:topic.id,video:v,kind:'video',label:v.title,en:profiles[topic.chapter][0],symbol:profiles[topic.chapter][4],description:v.summary||'',example:'',ja:'',count:1});
const lessons=[...numbered.map(v=>{const t=numberTopics.find(n=>n.chapter===v.chapter&&v.number>=n.topic.start&&v.number<=n.topic.end);return t?toLesson(v,t):null}),...extra.map(v=>{const t=numberTopics.find(n=>extraTargets[v.id]>=n.topic.start&&extraTargets[v.id]<=n.topic.end);return t?toLesson(v,t):null})].filter(Boolean);
export const GRAMMAR_NODES=[...coreNodes,...lessons];
export const GRAMMAR_BY_ID=new Map(GRAMMAR_NODES.map(n=>[n.id,n]));
const numberNodes=new Map();
for(const n of lessons.filter(n=>n.video.chapter&&n.video.number)){if(!numberNodes.has(n.video.number))numberNodes.set(n.video.number,n);}
export const GRAMMAR_VIDEO_COUNT=lessons.length;
export function grammarVideoNode(video){return video?.id?GRAMMAR_BY_ID.get('v:'+video.id):null;}
export function grammarNodeVideos(id){
 const node=GRAMMAR_BY_ID.get(id);
 if(!node)return [];
 if(node.video)return [node.video];
 return lessons.filter(n=>node.topic?n.topicId===node.id:n.chapter===node.chapter).map(n=>n.video);
}
const links=new Map(GRAMMAR_NODES.map(n=>[n.id,[]]));
function directed(a,b,type,reason,examples=null,comparison=null){if(!links.has(a)||!links.has(b)||a===b)return;const list=links.get(a),i=list.findIndex(x=>x.id===b);const edge={id:b,type,reason,examples,comparison};if(i<0)list.push(edge);else if(comparison)list[i]=edge;}
function connect(a,b,type,reason,examples=null,comparison=null){directed(a,b,type,reason,examples,comparison);directed(b,a,type,reason,examples?[...examples].reverse():null,comparison);}
for(const n of coreNodes.filter(n=>n.topic)){directed('c'+n.chapter,n.id,'detail','このカテゴリーの詳細テーマ');directed(n.id,'c'+n.chapter,'foundation','この項目の上位カテゴリー');}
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
['t111','t132','contrast','不定詞と分詞句による名詞修飾'],
['t111','t163','contrast','不定詞と関係節による名詞修飾'],
['t113','t314','contrast','目的を表す to不定詞と so that などの節'],
['t125','t132','contrast','動名詞と現在分詞の -ing の違い'],
['t125','t273','structure','前置詞の目的語に動名詞を使う'],
['t129','t93','structure','動名詞の受動態 being + 過去分詞'],
['t129','t53','structure','完了形と having + 過去分詞'],
['t132','t42','structure','be + 現在分詞で進行形'],
['t132','t53','structure','have + 過去分詞で完了形'],
['t132','t93','structure','be + 過去分詞で受動態'],
['t132','t163','contrast','分詞句と関係代名詞節で名詞を修飾'],
['t132','t258','structure','形容詞・分詞の後置修飾'],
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
// Cross-video links are authored from indexed titles, not inferred from a shared chapter alone.
// Example pairs are original teaching examples, not transcripts.
const lessonPairs=[
[1,106,'structure','主語には名詞だけでなく、to不定詞の句も置ける。文の話題が何かを見分けよう。',['English is useful.','To learn English is useful.']],
[1,125,'structure','動名詞の句も主語として一つの名詞相当のまとまりになる。',['Music is fun.','Playing music is fun.']],
[2,242,'structure','人称代名詞が主語になるときは主格を使う。',['Tom is here.','He is here.']],
[5,184,'structure','be動詞の否定はbeの後にnotを置く。一般動詞の否定とは異なる。',['She is happy.','She is not happy.']],
[5,183,'contrast','一般動詞の否定はdo/does/did + notと動詞の原形を使う。',['She likes tea.','She does not like tea.']],
[6,63,'structure','助動詞は主語の前に置いて疑問文を、後にnotを置いて否定文を作る。',['Can you swim?','I cannot swim.']],
[6,191,'extension','yes/noで答える疑問文から疑問詞を使う疑問文へ発展する。',['Did you buy a book?','What did you buy?']],
[7,242,'structure','主語の人称・数に応じてbe動詞が変化する。',['I am ready.','They are ready.']],
[8,36,'structure','習慣を表す現在形では三人称単数主語に-sを付ける。',['I play tennis.','She plays tennis.']],
[9,41,'structure','be動詞の過去形と一般動詞の過去形はともに過去の状況を表す。',['She was tired.','She walked home.']],
[10,41,'structure','一般動詞の過去形が過去時制を作る。'],
[11,125,'contrast','同じ-ing形が名詞として働く場合は動名詞となる。',['I enjoy swimming.','Swimming is good exercise.']],
[11,132,'contrast','-ing形が名詞を説明するときは現在分詞として働く。',['Swimming is fun.','Look at the swimming child.']],
[11,42,'structure','be + 現在分詞で進行形を作る。',['She reads every day.','She is reading now.']],
[12,93,'structure','受動態はbe + 過去分詞。過去分詞の形自体は過去時制を表さない。',['They built the bridge.','The bridge was built.']],
[12,54,'structure','完了形はhave + 過去分詞を使う。',['I visited Paris in 2020.','I have visited Paris twice.']],
[14,134,'structure','説明型の補語には形容詞や分詞が置ける。',['The game is fun.','The game is exciting.']],
[14,258,'structure','形容詞は名詞の修飾だけでなく補語として主語を説明する。',['a happy child','The child is happy.']],
[16,93,'structure','他動詞の目的語は多くの場合、受動態の主語になる。',['She wrote the letter.','The letter was written by her.']],
[17,19,'contrast','授与の意味をSVOOまたはto/forを伴うSVOで表す。',['She gave me a book.','She gave a book to me.']],
[17,100,'structure','授与型の目的語の一方を受動態の主語にできる。',['She gave me a book.','I was given a book.']],
[20,101,'structure','目的語説明型は受動態でも補語を残すことができる。',['They call him Ken.','He is called Ken.']],
[20,136,'structure','目的語の状態や動作を説明する補語には分詞も置ける。',['I found the door open.','I found the door locked.']],
[23,136,'contrast','have + 目的語 + 原形とhave + 目的語 + 過去分詞では関係が異なる。',['I had him repair it.','I had it repaired.']],
[25,26,'structure','目的語の後ろにto不定詞を置く構文を比較する。'],
[26,107,'contrast','wantはto不定詞を目的語に取る形と、目的語＋to不定詞を取る形がある。',['I want to leave.','I want you to leave.']],
[27,29,'extension','命令文の否定はDon’tやNeverを使う。',['Open the door.','Don’t open the door.']],
[33,196,'structure','that節を目的語とする文の内容を疑問詞で尋ねる。',['I think she bought a book.','What do you think she bought?']],
[33,215,'structure','伝え聞いた内容を節として述べる点で間接話法と共通する。'],
[39,317,'structure','未来の時を表すwhen副詞節では通常、現在形を使う。',['I will call you tomorrow.','I will call you when I arrive.']],
[39,309,'structure','未来の条件を表すif副詞節でも通常、現在形を使う。',['It may rain tomorrow.','If it rains tomorrow, we will stay home.']],
[40,51,'structure','確定した予定や時刻表には現在形を使うことがある。'],
[41,178,'contrast','過去形は過去の出来事だけでなく、事実と異なる仮定も表す。',['I lived there last year.','If I lived there, I would walk to work.']],
[42,59,'extension','進行形に完了を組み合わせ、過去からの継続を表す。',['She is studying now.','She has been studying for an hour.']],
[42,95,'structure','進行形の受動態ではbe being + 過去分詞を使う。',['They are repairing the road.','The road is being repaired.']],
[48,49,'contrast','willとbe going toは未来を表すが、判断・意図・根拠などに応じて使い分ける。'],
[48,73,'structure','未来予測のwillは助動詞として予測を表す働きの一例。'],
[49,50,'contrast','be going toと現在進行形はともに未来の予定を表せるがニュアンスが異なる。'],
[52,42,'structure','will be -ingは未来の時点で進行中の動作を表す。'],
[54,56,'contrast','現在完了の経験と結果では、過去の出来事を現在に結び付ける観点が違う。',['I have visited Rome twice.','I have lost my key.']],
[54,58,'extension','have + 過去分詞にwillを加えて未来の基準時点までの完了などを表す。'],
[54,119,'structure','完了不定詞to have + 過去分詞も完了の形を用いる。'],
[54,130,'structure','完了動名詞having + 過去分詞も完了の形を用いる。'],
[56,95,'structure','完了形の受動態はhave been + 過去分詞となる。'],
[58,52,'contrast','未来完了は未来の基準時点まで、未来進行はその時点で進行中の動作を示す。'],
[59,319,'structure','sinceは完了形・完了進行形の起点を表せる。',['I have lived here since 2020.','I have been working since nine.']],
[60,216,'structure','間接話法の主節が過去なら従属節の時制が変わることがある。',['She says she is tired.','She said she was tired.']],
[62,216,'contrast','時制の一致には普遍的事実などの例外もある。'],
[65,82,'contrast','mustとhave toは義務を表すが、否定形の意味が異なる。'],
[66,83,'contrast','must notは「禁止」、do not have toは「必要がない」。',['You must not enter.','You do not have to enter.']],
[67,79,'contrast','mustは強い勧め、shouldは助言などに使われる。'],
[68,72,'contrast','mustとmayは推量の確信度が異なる。',['She must be home.','She may be home.']],
[69,77,'contrast','mayとcanはいずれも許可を表せる。'],
[76,84,'structure','能力のcanはbe able toでも表現できる。助動詞を重ねられないときにも役立つ。'],
[79,85,'contrast','shouldとhad betterは助言だが、had betterは望ましくない結果への警告を含むことが多い。'],
[88,89,'structure','couldやwouldは依頼を控えめ・丁寧にする働きがある。'],
[88,178,'contrast','助動詞の過去形は丁寧さや仮定も表し、必ずしも過去時点を示さない。'],
[90,92,'contrast','助動詞 + have + 過去分詞で過去の推量や後悔などを表す。',['She may have missed the bus.','She should have left earlier.']],
[90,54,'structure','have + 過去分詞の完了形を助動詞の後ろに置く。'],
[93,96,'extension','助動詞の後ろにbe + 過去分詞を置いて受動態を作る。',['The room is cleaned.','The room must be cleaned.']],
[93,131,'structure','動名詞を受動態にするとbeing + 過去分詞となる。',['She is praised.','She enjoys being praised.']],
[93,132,'structure','受動態の過去分詞は名詞の説明にも使える。',['The window was broken.','a broken window']],
[95,59,'contrast','進行・完了を表す形と受動態のbe/been/beingの組み合わせを区別する。'],
[97,63,'structure','受動態に助動詞があれば助動詞で疑問・否定を作る。'],
[99,289,'structure','受動態では行為者をby + 名詞で表すことがある。'],
[103,275,'structure','句動詞の受動態では前置詞の目的語が主語になる場合がある。',['They talked about the plan.','The plan was talked about.']],
[106,125,'contrast','主語の位置にはto不定詞も動名詞も使える。意味・文脈による違いを考える。',['To learn a language takes time.','Learning a language takes time.']],
[106,109,'extension','長いto不定詞の主語を後ろに移し、形式主語itを用いることができる。',['To study English is fun.','It is fun to study English.']],
[107,126,'contrast','目的語にto不定詞を取る動詞と動名詞を取る動詞を区別する。',['I want to read.','I enjoy reading.']],
[108,127,'contrast','be動詞の補語としてto不定詞と動名詞を使う形を比較する。',['My goal is to travel abroad.','My hobby is traveling.']],
[109,250,'structure','どちらも形式主語itとto不定詞を扱う。内容上の主語は後ろの不定詞。',['It is important to listen.','It is easy to understand.']],
[110,250,'contrast','形式目的語itと形式主語itではitが占める文の位置が違う。',['I find it easy to read.','It is easy to read.']],
[111,132,'contrast','名詞の後ろから不定詞や分詞で説明できるが、意味関係は異なる。',['I need a book to read.','I found a book written in English.']],
[111,163,'contrast','名詞を説明する不定詞と関係詞節を比較する。'],
[113,314,'contrast','目的をto不定詞で表す方法とso that節で表す方法。節では主語を明示できる。',['I left early to catch the bus.','I left early so that I could catch the bus.']],
[115,129,'structure','準動詞の否定は通常、直前にnotを置く。',['I decided not to go.','I regretted not going.']],
[118,119,'structure','seem + 完了不定詞で、seemの時点より前の出来事を表す。',['She seems to know him.','She seems to have known him.']],
[120,191,'structure','疑問詞にto不定詞を組み合わせると、何をすべきかなどを表せる。',['What should I do?','I know what to do.']],
[121,258,'structure','形容詞にto不定詞を組み合わせて難易度や可能性を述べる。'],
[123,268,'structure','tooは程度を強め、too ... toでは過度であるため不可能などの意味を表す。',['It is too hot.','It is too hot to drink.']],
[125,132,'contrast','動名詞は名詞相当、現在分詞は名詞の説明などを担う。',['Reading is enjoyable.','The girl reading a book is my sister.']],
[126,275,'structure','動名詞は動詞だけでなく前置詞の目的語にもなれる。',['I enjoy reading.','I am interested in reading.']],
[130,142,'structure','having + 過去分詞は完了動名詞や完了の分詞構文で使われる。'],
[131,141,'structure','過去分詞の受動的な意味を動名詞や分詞構文でも利用する。'],
[132,163,'contrast','分詞句と関係詞節で同じ名詞を説明できる場合がある。',['The boy standing there is Ken.','The boy who is standing there is Ken.']],
[132,255,'structure','名詞の前に置く分詞と形容詞の働きは共通する。'],
[135,134,'structure','感情を表す分詞は補語になる。-ingは感情を起こさせる側、-edは感じる側を表すことが多い。',['The movie is exciting.','I am excited.']],
[136,20,'structure','分詞は目的語を説明する補語となる。'],
[137,139,'contrast','動詞句に伴う状況の説明と、文全体を修飾する分詞構文を区別する。'],
[139,313,'contrast','理由を表す分詞構文とbecause節。接続詞を使うと意味関係が明確になる。',['Feeling tired, I went home.','Because I felt tired, I went home.']],
[139,317,'contrast','分詞構文とwhen節による時間関係の説明を比較する。',['Walking home, I met Ken.','When I was walking home, I met Ken.']],
[142,115,'structure','準動詞の否定にはnotを使う。'],
[145,255,'structure','形容詞の原級・比較級・最上級で性質の程度を比較する。'],
[145,268,'structure','副詞も程度や動作の仕方を比較できる。'],
[146,147,'contrast','as ... asは同程度、not as ... asは同程度ではないことを示す。'],
[146,151,'extension','as ... asの比較対象に節を使うことができる。'],
[153,154,'structure','比較級にthanを加えると比較対象を明示できる。'],
[154,158,'extension','thanの後ろには語句だけでなく節も置ける。'],
[159,162,'contrast','最上級の意味を比較級や原級で言い換えることができる。',['She is the tallest in her class.','No one in her class is taller than she is.']],
[163,194,'contrast','whoが関係詞節の主語か、疑問文の主語かを見分ける。',['I know the woman who called.','Who called?']],
[164,169,'extension','目的格の関係代名詞は制限用法で省略できる場合がある。',['The book that I bought is new.','The book I bought is new.']],
[165,243,'structure','whoseは関係詞節で所有を表し、所有格の代名詞と共通する働きがある。'],
[166,193,'contrast','前置詞の目的語を関係詞にする場合と疑問詞にする場合を比較する。'],
[170,192,'contrast','whereは疑問詞にも関係副詞にもなる。',['Where do you live?','This is the town where I live.']],
[171,317,'contrast','whenは名詞を説明する関係副詞にも、時の副詞節を導く接続詞にもなる。',['I remember the day when we met.','Call me when you arrive.']],
[172,313,'contrast','whyは理由を説明する関係副詞、becauseは理由を示す接続詞。'],
[167,33,'contrast','関係代名詞thatは節内の役割を持ち、接続詞thatは内容節を導く。',['The book that I bought is new.','I think that the book is new.']],
[177,175,'extension','非制限用法のwhichは前の文の内容全体を受けることもある。'],
[178,309,'contrast','通常の条件と事実に反する仮定を区別する。',['If I have time, I will help.','If I had time, I would help.']],
[178,180,'extension','wish + 過去形は現在の事実と異なる願望を表す。',['If I were rich, I would travel.','I wish I were rich.']],
[180,181,'contrast','現在の願望は過去形、過去に対する願望は過去完了形で表す。',['I wish I knew the answer.','I wish I had known the answer.']],
[182,63,'structure','助動詞の直後にnotを置く。'],
[183,201,'contrast','do/does/didは一般動詞の否定にも肯定文の強調にも使う。',['I do not like tea.','I do like tea.']],
[185,235,'contrast','notで語句を否定する場合と限定詞noで名詞を否定する場合を比べる。'],
[186,207,'extension','否定的な表現が文頭に出る場合、主語と助動詞の倒置が起きることがある。',['I have never seen it.','Never have I seen it.']],
[188,199,'contrast','否定疑問文と付加疑問文の応答は質問の意図と文の極性に注意する。'],
[191,120,'extension','疑問詞をto不定詞と組み合わせることができる。'],
[194,206,'contrast','主語を尋ねる疑問文では通常の疑問文のような助動詞倒置は起こらない。',['Who saw you?','Who did you see?']],
[196,219,'structure','間接疑問では疑問詞の後ろが通常の主語＋動詞の語順となる。',['Where is he?','I asked where he was.']],
[195,237,'structure','How much/how manyは不可算・可算の数量と関係する。'],
[201,206,'contrast','強調のdoと倒置のdoはいずれも助動詞だが、文中の位置と役割が異なる。'],
[203,207,'extension','否定の強調に伴って文頭の否定語が倒置を引き起こすことがある。'],
[209,250,'contrast','強調構文のitと形式主語itを区別する。',['It was Ken that called me.','It is important to call him.']],
[210,195,'contrast','Howを用いる感嘆文と疑問文では語順と伝える目的が異なる。'],
[211,252,'structure','oneは名詞の繰り返しを避ける代用表現の一つ。'],
[212,200,'structure','助動詞の後ろの動詞句を省略する応答がある。'],
[215,216,'extension','直接話法を間接話法にすると時制が変わることがある。'],
[215,217,'structure','間接話法では発話者の視点に合わせて人称代名詞を変える。'],
[215,218,'structure','間接話法では時・場所の表現を状況に合わせて変える。'],
[220,229,'structure','単数可算名詞の不特定のものにはa/anを使う。'],
[220,237,'structure','many/fewは可算名詞、much/littleは不可算名詞と組み合わせる。',['many books','much water']],
[222,7,'structure','主語の単数・複数とbe動詞の一致。'],
[224,255,'extension','the + 形容詞である集団を表すことがある。'],
[228,229,'contrast','theは特定、a/anは不特定の単数可算名詞を示すことが多い。'],
[230,231,'contrast','someとanyは肯定・疑問・否定など文脈で使い分ける。'],
[232,233,'contrast','allは全体、everyは個々に着目して全体を指す。'],
[235,236,'structure','noとneitherは対象を否定する限定詞・代名詞の働きを持つ。'],
[238,248,'structure','指示語や代名詞は前の文脈を参照する。'],
[240,295,'structure','ofは部分や所有などの関係を作る。'],
[242,244,'contrast','主格は主語、目的格は動詞や前置詞の目的語などに使う。',['She knows me.','I know her.']],
[243,245,'contrast','所有格は名詞を修飾し、所有代名詞は名詞句の代わりになる。',['This is my book.','This book is mine.']],
[244,275,'structure','前置詞の後ろには人称代名詞の目的格を使う。'],
[247,249,'extension','itは指示対象が明確でない天候・時間の表現にも使われる。'],
[255,258,'contrast','形容詞は名詞の前にも補語の位置にも置ける。'],
[255,264,'contrast','形容詞は名詞、副詞は動詞などを修飾する。',['a careful driver','She drives carefully.']],
[258,132,'structure','形容詞の補語用法と分詞の説明機能を比較する。'],
[262,317,'contrast','時の情報を副詞と接続詞の節で表す方法を比べる。'],
[263,274,'contrast','場所の情報を副詞と前置詞句で表す。'],
[266,268,'structure','程度副詞は形容詞や副詞などの程度を示す。'],
[270,68,'contrast','確信の程度を副詞と助動詞で表現する方法を比べる。'],
[273,275,'foundation','前置詞とその目的語が一つの前置詞句を作る。'],
[274,264,'structure','前置詞句は副詞と同様に動作の状況を説明できる。'],
[279,285,'contrast','afterとbeforeは時間や順序の逆方向を示す。'],
[284,293,'contrast','atは点、inは範囲・内部という空間イメージで区別する。'],
[284,296,'contrast','at/in/onは場所や時刻・日付の捉え方で使い分ける。'],
[290,318,'contrast','duringの後は名詞句、whileの後は節が基本。',['during the lesson','while we were studying']],
[291,319,'contrast','forは期間、sinceは起点を表す。',['I have lived here for three years.','I have lived here since 2020.']],
[292,299,'contrast','fromは起点、toは到達点を表すことが多い。'],
[293,294,'contrast','inは内部の位置、intoは内部へ向かう移動を表す。',['She is in the room.','She went into the room.']],
[296,297,'contrast','onは接触、overは上方などの空間関係を表す。'],
[298,278,'contrast','throughは内部を通過、acrossは面などの一方から他方へ移動する。'],
[302,304,'contrast','withとwithoutは伴うものの有無などを対照的に示す。'],
[305,307,'contrast','andは追加、butは対照などを表す等位接続詞。'],
[306,313,'contrast','soは結果、becauseは理由を導く。',['It rained, so I stayed home.','I stayed home because it rained.']],
[308,310,'structure','orは選択を表し、whether ... orは間接的な二択を表す。'],
[309,310,'contrast','条件のifと「〜かどうか」のifは節の働きが異なる。',['If it rains, I will stay home.','I wonder if it will rain.']],
[309,312,'contrast','ifとas long asは条件を示すが、後者は条件が満たされる範囲を強調することがある。'],
[313,320,'structure','asには理由を示す接続詞としての用法がある。'],
[314,113,'contrast','so thatの目的節と目的のto不定詞を比較する。'],
[316,318,'contrast','whileは対比と同時進行の時を表せる。'],
[317,322,'contrast','whenは時、as soon asは直後の時を示す。'],
[319,54,'structure','sinceは現在完了形と組み合わせて過去の起点を示せる。'],
[320,321,'contrast','接続詞asと「〜として」の前置詞asは後続要素が異なる。']
];
for(const [a,b,type,reason,examples] of lessonPairs){const x=numberNodes.get(a),y=numberNodes.get(b);if(x&&y)connect(x.id,y.id,type,reason,examples||null);}
for(const [a,b,type,reason,common,difference,first,second,rewrite] of GRAMMAR_COMPARISONS){const x=numberNodes.get(a),y=numberNodes.get(b);if(x&&y)connect(x.id,y.id,type,reason,[first,second],{common,difference,rewrite,sourceA:x.label,sourceB:y.label,first,second});}
// Same-number variants may share a title, but the exact video contents have not been compared.
for(const n of lessons.filter(n=>n.video.chapter&&n.video.number)){const first=numberNodes.get(n.video.number);if(first&&first.id!==n.id)connect(first.id,n.id,'supplement','同じ番号・文法テーマの別動画です。内容の一致は未確認です。');}
for(const n of lessons){
 const t=GRAMMAR_BY_ID.get(n.topicId);
 directed(t.id,n.id,'lesson','「'+n.label+'」は「'+t.label+'」の具体的な学習動画。索引上のテーマに基づく分類です。');
 directed(n.id,t.id,'foundation','「'+n.label+'」を理解する上で、上位テーマ「'+t.label+'」の全体像を確認できます。');
 if(!n.video.chapter){
  const target=numberNodes.get(extraTargets[n.video.id]);
  if(target)connect(n.id,target.id,'supplement','「'+n.label+'」と「'+target.label+'」は関連する学習テーマです。タイトルを手掛かりにした補足候補であり、同じ内容の動画とは限りません。');
 }
}
// Ordered links to individual videos. Same-topic suggestions are explicitly labelled as such.
export function grammarRelatedVideos(id){
 const n=GRAMMAR_BY_ID.get(id);if(!n)return [];
 const result=[],seen=new Set(n.video?[n.video.id]:[]);
 const add=(candidate,edge)=>{if(!candidate?.video||seen.has(candidate.video.id))return;seen.add(candidate.video.id);result.push({node:candidate,video:candidate.video,...edge});};
 const edges=grammarRelations(id);
 for(const e of [...edges].sort((a,b)=>Number(Boolean(b.comparison))-Number(Boolean(a.comparison))))if(e.node.video&&e.type!=='lesson')add(e.node,e);
 const ownTopic=n.video?n.topicId:n.topic?n.id:null;
 if(!n.video){
  const children=lessons.filter(v=>ownTopic?v.topicId===ownTopic:v.chapter===n.chapter);
  for(const child of children)for(const e of grammarRelations(child.id).filter(e=>e.node.video&&e.type!=='lesson'&&e.type!=='supplement'&&(ownTopic?e.node.topicId!==ownTopic:e.node.chapter!==n.chapter))){
   add(e.node,{type:e.type,reason:'「'+child.label+'」とのつながり：'+e.reason,examples:e.examples,comparison:e.comparison||null});
  }
 }
 if(ownTopic)for(const c of lessons.filter(v=>v.topicId===ownTopic))add(c,{type:'lesson',reason:'同じ詳細テーマ「'+GRAMMAR_BY_ID.get(ownTopic).label+'」に属する動画です。',examples:null});
 else if(!n.video)for(const c of lessons.filter(v=>v.chapter===n.chapter))add(c,{type:'lesson',reason:'同じ章「'+n.label+'」の個別解説です。',examples:null});
 // Recommend from explicitly connected detailed themes, not arbitrary distant chapters.
 const topicLinks=ownTopic?grammarRelations(ownTopic):edges;
 for(const e of topicLinks.filter(e=>e.node.topic&&!e.node.video&&['contrast','structure','extension'].includes(e.type)))for(const c of lessons.filter(v=>v.topicId===e.node.id))add(c,{type:e.type,reason:'テーマ間のつながり：'+e.reason+'。この動画は関連テーマ「'+e.node.label+'」の解説です。',examples:null});
 return result.sort((a,b)=>Number(Boolean(b.comparison))-Number(Boolean(a.comparison)));
}
export function grammarRelations(id){return (links.get(id)||[]).map(edge=>({...edge,node:GRAMMAR_BY_ID.get(edge.id)}));}
export function findGrammarNodes(query){const q=query.trim().toLowerCase().replace(/[\s　]/g,'');if(!q)return [];return GRAMMAR_NODES.filter(n=>[n.label,n.topic?'':n.en,n.symbol,n.video?.number?'No.'+n.video.number:''].some(s=>s.toLowerCase().replace(/[\s　]/g,'').includes(q))).slice(0,40);}

export function grammarComparisonStats(){const numbered=lessons.filter(n=>n.video.chapter),seen=new Set(),detailed=new Set();let unlinked=0;for(const n of numbered){const edges=grammarRelations(n.id).filter(e=>e.node.video?.chapter);if(!edges.length)unlinked++;for(const e of edges){const key=[n.id,e.id].sort().join('|');seen.add(key);if(e.comparison)detailed.add(key);}}return {numbered:numbered.length,directPairs:seen.size,detailedPairs:detailed.size,unlinked};}
