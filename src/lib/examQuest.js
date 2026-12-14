// Original practice material; not an official exam or a pass prediction.
export const BANK={
 eiken_4:{
  grammar:[
   ['My brother ( ) soccer every Sunday.',['play','plays','playing','played'],1,'三人称単数の現在形は plays。'],
   ['I went to the library ( ) study English.',['to','at','on','with'],0,'目的を表す to + 動詞の原形。']],
  reading:[{text:'Mika likes animals. Every Saturday, she helps at an animal shelter. Last week, she washed three dogs. This week, she will take pictures of the cats. Her friend Tom will help her.',qs:[['When does Mika help at the shelter?',['Every Monday','Every Saturday','Every morning','Every Friday'],1,'Every Saturday とあります。'],['What will Mika do this week?',['Wash dogs','Buy a cat','Take pictures','Visit Tom’s school'],2,'写真を撮る予定です。']]}],
  listening:[
   ['The train leaves at ten thirty. Please come to the station ten minutes early.','What time should you come?',['10:00','10:20','10:30','10:40'],1,'10時30分の10分前。'],
   ['I wanted to play tennis, but it rained. So I watched a movie at home.','What did the speaker do?',['Played tennis','Watched a movie','Went shopping','Played soccer'],1,'雨で映画を見ました。']],
  writing: null
 },
 eiken_3:{
  grammar:[
   ['Have you ever ( ) to Kyoto?',['be','been','being','was'],1,'現在完了の経験：have + 過去分詞。'],
   ['This book was ( ) by a Japanese writer.',['write','wrote','written','writing'],2,'受け身：be + 過去分詞。'],
   ['I was tired, ( ) I finished my homework.',['but','because','if','when'],0,'疲れていたが終えた、という逆接。']],
  reading:[{text:'Last spring, a junior high school in Japan started a small vegetable garden. At first, only five students joined the garden club. They planted tomatoes and carrots behind the school. When the weather became hot, they had to water the plants before classes. Other students saw their work and decided to help. In July, the club gave some vegetables to a local children’s cafeteria. Now the students want to grow more vegetables next year.',qs:[['Why did the students water the plants before classes?',['The garden was closed later.','The weather became hot.','They wanted to leave school early.','They had no classes.'],1,'気温が高くなったためです。'],['What did the club do in July?',['Started a new school','Bought vegetables','Gave vegetables to a cafeteria','Stopped growing plants'],2,'最後から2文目が根拠です。'],['What is the club’s plan for next year?',['Grow more vegetables','Move to another school','Sell all the plants','Change its name'],0,'最後の文に書かれています。']]}],
  listening:[
   ['I usually ride my bike to school, but this morning it was raining. My father drove me to school instead.','How did the speaker go to school today?',['By bike','By bus','By car','On foot'],2,'My father drove me が根拠。'],
   ['The science club will meet in Room 12 on Thursday. We usually meet on Wednesday, but our teacher is busy that day.','When will the club meet this week?',['Tuesday','Wednesday','Thursday','Friday'],2,'変更後は Thursday。'],
   ['Next Sunday, our town will hold a clean-up event in the park. Bring a hat and a bottle of water. Gloves will be provided.','What does the speaker say participants do not need to bring?',['Water','A hat','Gloves','A bottle'],2,'Gloves will be provided.']],
  writing:{prompt:'Do you like studying English with your friends? Write your opinion and two reasons.（25〜35語を目安に）',sample:'Yes, I do. I have two reasons. First, my friends help me when I have questions. Second, studying together is fun, so I can study English for a long time.',min:25,max:35}
 },
 eiken_pre2:{
  grammar:[
   ['I am looking forward to ( ) you again.',['see','seeing','saw','seen'],1,'look forward to の to は前置詞。'],
   ['The city has introduced a new system ( ) reduce waste.',['in order to','instead of','because of','according to'],0,'目的を表す in order to。'],
   ['The woman ( ) helped us was a volunteer.',['which','whose','who','where'],2,'人を修飾する主格の関係代名詞 who。']],
  reading:[{text:'Many people in a small town used to throw away old bicycles. A local repair shop decided to offer free workshops where residents could learn how to fix them. At first, the shop owner worried that fewer people would pay for repairs. However, the workshops attracted new customers who wanted to buy tools and spare parts. They also gave teenagers a chance to learn practical skills from older residents. The project reduced waste and brought people of different ages together. Other towns are now interested in starting similar workshops.',qs:[['What worried the shop owner at first?',['The cost of a new building','A possible loss of repair customers','The lack of old bicycles','A shortage of teenagers'],1,'有料修理の利用者が減ることを心配していました。'],['What was one benefit of the workshops?',['Teenagers learned practical skills.','People bought more new bicycles.','The town closed its repair shops.','Residents stopped buying tools.'],0,'世代間の技術交流が生まれました。'],['What is the main idea?',['Repairing bicycles is always expensive.','A local project helped both the environment and the community.','Only older people can repair bicycles.','Bicycles should be replaced every year.'],1,'廃棄物削減と地域交流が主題です。']]}],
  listening:[
   ['The museum offers free admission on the first Sunday of each month. However, visitors must reserve a ticket online by the previous Friday.','What must visitors do to enter for free?',['Pay on Sunday','Reserve by Friday','Call the museum on Saturday','Buy a membership'],1,'前の金曜日までの予約が必要。'],
   ['Our school planned to hold the sports festival outside. Because of the heavy rain expected tomorrow, some events will take place in the gym instead.','Why was the plan changed?',['The gym was closed.','Many students were absent.','Heavy rain was expected.','The festival ended early.'],2,'予想される大雨が理由。']],
  writing:{prompt:'Do you think students should take part in volunteer activities? Give two reasons.（50〜60語を目安に）',sample:'I think students should take part in volunteer activities. First, they can learn about problems in their community and discover ways to help other people. Second, working with different people helps them develop communication skills. These experiences can teach students important lessons that they cannot always learn in a classroom.',min:50,max:60}
 }
};
export const LEVELS=[['eiken_4','検定四級'],['eiken_3','検定三級'],['eiken_pre2','検定準二級']];
export const STAGES=[['vocab','Vocabulary Island','画像・語彙','▧'],['speak','Speaking Forest','音読','♫'],['grammar','Grammar Castle','文法','◇'],['reading','Reading Valley','長文読解','▤'],['listening','Listening Ocean','リスニング','◉'],['writing','Writing Tower','意見英作文','✎'],['email','Mail Station','Eメール英作文','✉'],['dialogue','Conversation Bridge','会話文空所補充','◇']];
export function localDay(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
export function xpFor(correct){return correct?10:2;}
export function wordQuestions(words,offset=0,count=5){
 const unique=[...new Map(words.filter(w=>w.word&&w.meaning).map(w=>[w.word.toLowerCase(),w])).values()];
 if(unique.length<4)return [];
 const ordered=unique.slice(offset%unique.length).concat(unique.slice(0,offset%unique.length));
 return ordered.slice(0,count).map((w,i)=>{const opts=[w.meaning,...new Set(ordered.filter(x=>x.meaning!==w.meaning).map(x=>x.meaning))].slice(0,4);if(opts.length<4)return null;const correct=(i+offset)%4;[opts[0],opts[correct]]=[opts[correct],opts[0]];return {word:w,question:[w.word,opts,correct,w.english||w.meaning]};}).filter(Boolean);
}

 // Grade 3 original expansion: everyday language and middle-school grammar.
 BANK.eiken_3.grammar.push(
 ['My sister has lived here ( ) 2020.',['for','since','during','until'],1,'起点を表す since。'],
 ['There ( ) many books on the desk.',['is','are','be','was'],1,'many books は複数なので are。'],
 ['This bag is ( ) than mine.',['heavy','heavier','heaviest','heavily'],1,'than があるので比較級。'],
 ['I enjoy ( ) pictures of birds.',['take','taking','took','taken'],1,'enjoy の後ろは動名詞。'],
 ['My mother asked me ( ) the window.',['open','opening','to open','opened'],2,'ask 人 to do の形。'],
 ['If it rains tomorrow, we ( ) at home.',['stayed','stay yesterday','will stay','have stayed'],2,'if 節は現在形、主節は未来の will。'],
 ['The boy ( ) is playing the guitar is my cousin.',['who','which','where','when'],0,'人を修飾する主格の関係代名詞 who。'],
 ['I have never ( ) this movie before.',['see','saw','seen','seeing'],2,'have never + 過去分詞。'],
 ['Could you tell me ( ) the station is?',['who','where','what','which'],1,'間接疑問文 where the station is。'],
 ['We must ( ) our classroom after school.',['clean','cleaned','cleaning','cleans'],0,'助動詞 must の後ろは原形。'],
 ['My father gave ( ) a new notebook.',['I','my','me','mine'],2,'give 人 物：目的格 me。'],
 ['I was watching TV when the phone ( ).',['rings','rang','ringing','ring'],1,'過去の出来事なので rang。']);
 BANK.eiken_3.dialogue=[
 ['A: Would you like some tea? B: ( )',['Yes, please.','It is blue.','At six.','I was there.'],0,'申し出への自然な返答。'],
 ['A: How long does it take to get there? B: ( )',['About twenty minutes.','Next Monday.','By my sister.','Two dollars.'],0,'所要時間を聞いています。'],
 ['A: I lost my notebook. B: ( )',['That is too bad.','Happy birthday.','It is sunny.','You are welcome.'],0,'困っている相手への共感。'],
 ['A: Could you help me carry this box? B: ( )',['Of course.','It was yesterday.','I like apples.','At the library.'],0,'依頼を受ける返答。'],
 ['A: What are you going to do this weekend? B: ( )',['I visited my aunt.','I am going to practice dancing.','It is ten o’clock.','I have two brothers.'],1,'これからの予定を答えます。']
 ];
 BANK.eiken_3.reading.push(
 {text:'SUMMER LIBRARY EVENT\nSaturday, July 18, 10 a.m.–12 p.m.\nMake a bookmark and listen to stories in English.\nFor students aged 10–15. Please bring colored pencils. Participation is free, but you must sign up at the library by July 15.',qs:[
 ['What should students bring?',['A dictionary','Colored pencils','A lunch box','A storybook'],1,'Please bring colored pencils.'],
 ['When is the last day to sign up?',['July 10','July 12','July 15','July 18'],2,'by July 15 が締切です。'],
 ['Who can join the event?',['Only adults','Children under five','Students aged 10–15','Only teachers'],2,'対象年齢は10〜15歳。']]},
 {text:'Hi Emma,\nI joined a dance club last month. We practice on Tuesdays and Fridays. Next week, we will perform at the school festival. My sister will make our costumes. I am a little nervous, but my friends say we are ready. Can you come to watch us on Saturday? The show starts at two.\nSee you,\nYuki',qs:[
 ['When does Yuki usually practice?',['Mondays and Thursdays','Tuesdays and Fridays','Only Saturdays','Every morning'],1,'Tuesdays and Fridays。'],
 ['Who will make the costumes?',['Emma','The teacher','Yuki’s sister','Yuki’s father'],2,'My sister will make our costumes.'],
 ['Why did Yuki write to Emma?',['To ask her to watch the show','To borrow a costume','To cancel the festival','To ask her to join a club'],0,'Can you come to watch us?']]},
 {text:'Ken used to buy a plastic bottle of water every day. One day, his science teacher showed the class pictures of plastic waste in the ocean. Ken decided to bring his own water bottle to school. His friends noticed the change and began to bring their own bottles, too. Later, the class made posters about reducing waste. Ken was happy that a small change could help others think about the environment.',qs:[
 ['What made Ken change his habit?',['A new school rule','Pictures of plastic waste','A sports event','A broken water bottle'],1,'先生が見せた海のプラスチックごみの写真です。'],
 ['What did his class make later?',['Water bottles','Science books','Posters','Plastic bags'],2,'made posters about reducing waste。'],
 ['What did Ken learn?',['Small changes can influence others.','Plastic bottles are always cheaper.','Science is not useful.','His friends disliked his idea.'],0,'最後の文が根拠です。']]}
 );
 BANK.eiken_3.listening.push(
 ['A: Can I borrow your pen? B: Sure. Here you are.','What does the boy offer?',['A pencil case','A pen','A notebook','A ruler'],1,'pen を貸しています。','dialogue'],
 ['A: What time shall we meet? B: At three in front of the station.','Where will they meet?',['At school','At the park','In front of the station','At the library'],2,'in front of the station。','dialogue'],
 ['A: Did you enjoy the concert? B: Yes. The last song was my favorite.','What did the girl like best?',['The first song','The last song','The food','The tickets'],1,'The last song。','dialogue'],
 ['A: Why are you late? B: I missed the bus.','Why was the boy late?',['He missed the bus.','He lost his book.','He woke up early.','He walked his dog.'],0,'I missed the bus.','dialogue'],
 ['A: Are you free on Friday? B: Sorry, I have piano practice. How about Saturday?','When does the girl suggest meeting?',['Thursday','Friday','Saturday','Sunday'],2,'How about Saturday?','dialogue'],
 ['A: May I use your computer?','Choose the best response.',['Sure, go ahead.','It is raining.','I am thirteen.','At the station.'],0,'許可を求める表現への返答。','response'],
 ['A: Thank you for helping me.','Choose the best response.',['You are welcome.','I am sorry.','It is eight.','No, I am not.'],0,'お礼への返答。','response'],
 ['A: How was your trip?','Choose the best response.',['It was wonderful.','It is on the table.','I am going tomorrow.','Yes, I can.'],0,'過去の旅行の感想。','response'],
 ['A: Would you like to go shopping with me?','Choose the best response.',['I would love to.','It is my bag.','I went yesterday.','It is red.'],0,'誘いへの返答。','response'],
 ['A: I cannot find my phone.','Choose the best response.',['Let me help you look for it.','It tastes good.','I am from Japan.','Happy New Year.'],0,'相手を助ける返答。','response'],
 ['The bakery closes at six on weekdays and at four on Sundays. Today is Sunday.','When does the bakery close today?',['At two','At four','At five','At six'],1,'Sunday は4時閉店。','monologue'],
 ['Sara wanted to buy a blue shirt, but the store did not have her size. She bought a green one instead.','What color shirt did Sara buy?',['Blue','Red','Green','White'],2,'green one instead。','monologue'],
 ['Our class is going to visit a farm. We will leave school at nine and return at three. Please bring lunch.','What should the students bring?',['Lunch','A camera','A bicycle','A textbook'],0,'Please bring lunch.','monologue']
 );
 BANK.eiken_3.email=[
 {prompt:'Hi! I heard you joined a new club. What club did you join? When do you practice?\nYour friend, Alex\n\n2つの質問に答える返信を書こう。（15〜25語）',sample:'I joined the dance club last month. We practice after school on Tuesdays and Fridays. I really enjoy dancing with my friends.',min:15,max:25},
 {prompt:'Hi! I want to visit your town. What place do you recommend? What can I do there?\nYour friend, Sam\n\n2つの質問に答えよう。（15〜25語）',sample:'I recommend the park near my school. You can ride a bike and enjoy the beautiful flowers there with your family.',min:15,max:25},
 {prompt:'Hi! I heard you bought a new book. What is it about? Where did you buy it?\nYour friend, Kim\n\n2つの質問に答えよう。（15〜25語）',sample:'My new book is about animals around the world. I bought it at a bookstore near the station last Saturday.',min:15,max:25}
 ];
 BANK.eiken_3.opinion=[BANK.eiken_3.writing,
 {prompt:'Do you think students should read books every day? Give two reasons.（25〜35語）',sample:'Yes, I do. First, reading books helps students learn many new words. Second, they can learn about different people and places. Reading is also a good way to relax.',min:25,max:35},
 {prompt:'Which do you like better, summer or winter? Give two reasons.（25〜35語）',sample:'I like summer better. First, I can swim with my friends when it is hot. Second, I have a long vacation, so I can travel with my family.',min:25,max:35}];
 export function readingItems(bank){return bank.reading.flatMap(p=>p.qs.map(q=>({passage:p.text,question:q})));}
 export function dailyWriting(bank,stage,day){const list=stage==='email'?bank.email:bank.opinion||[bank.writing];return list?.[Number(day.slice(-2))%list.length];}
