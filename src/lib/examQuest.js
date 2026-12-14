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
export const STAGES=[['vocab','Vocabulary Island','画像・語彙','▧'],['speak','Speaking Forest','音読','♫'],['grammar','Grammar Castle','文法','◇'],['reading','Reading Valley','長文読解','▤'],['listening','Listening Ocean','リスニング','◉'],['writing','Writing Tower','英作文','✎']];
export function localDay(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');}
export function xpFor(correct){return correct?10:2;}
export function wordQuestions(words,offset=0,count=5){
 const unique=[...new Map(words.filter(w=>w.word&&w.meaning).map(w=>[w.word.toLowerCase(),w])).values()];
 if(unique.length<4)return [];
 const ordered=unique.slice(offset%unique.length).concat(unique.slice(0,offset%unique.length));
 return ordered.slice(0,count).map((w,i)=>{const opts=[w.meaning,...new Set(ordered.filter(x=>x.meaning!==w.meaning).map(x=>x.meaning))].slice(0,4);if(opts.length<4)return null;const correct=(i+offset)%4;[opts[0],opts[correct]]=[opts[correct],opts[0]];return {word:w,question:[w.word,opts,correct,w.english||w.meaning]};}).filter(Boolean);
}
