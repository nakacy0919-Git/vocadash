// Set 01: recordings uploaded by the course author. Part 2 answer choices are
// reconstructed from session notes and MUST be confirmed before scored use.
const BASE='https://raw.githubusercontent.com/nakacy0919-Git/vocadash/audio-intake/audio-inbox/g3/set01/';
const part1=[
 ['ペンを借りる',0,'Sure, go ahead.'],
 ['宿題のお礼',1,'You are welcome.'],
 ['北海道旅行',2,'It was wonderful.'],
 ['買い物への誘い',0,'I would love to.'],
 ['なくした携帯電話',1,'Let me help you look for it.'],
 ['図書館までの時間',2,'About ten minutes.'],
 ['姉妹への誕生日プレゼント',0,'How about some flowers?'],
 ['頭痛と睡眠',1,'You should get some rest.'],
 ['雨の日のピクニック',2,"Let's watch a movie at my house."],
 ['英語の練習',0,'I talk with my friends in English.']
];
const part2=[
 '図書館で待ち合わせ','駅で待ち合わせ','コンサート','遅刻','週末の予定',
 '辞書の購入','図書館の本','レストラン','動物園','文化祭の準備'
];
const part3=[
 ['雨の日の通学','How did the speaker go to school today?',['By bike.','By bus.','By car.','On foot.'],2,'I usually ride my bike to school, but this morning it was raining. My father drove me to school instead.','instead＝代わりに。父親の車で通学しました。'],
 ['科学部の活動日','When will the science club meet this week?',['On Tuesday.','On Wednesday.','On Thursday.','On Friday.'],2,'The science club will meet in Room twelve on Thursday. We usually meet on Wednesday, but our teacher is busy that day.','普段は水曜日ですが、今週は木曜日。'],
 ['公園の清掃活動','What do people NOT need to bring?',['A bottle of water.','A hat.','Gloves.','A bottle.'],2,"Next Sunday, our town will hold a clean-up event in the park. Please bring a hat and a bottle of water. You don't need to bring gloves because we will give them to you.",'don’t need to＝～する必要がない。手袋は配布されます。'],
 ['パン屋の営業時間','What time does the bakery close today?',['At two.','At four.','At five.','At six.'],1,'There is a popular bakery near my house. It closes at six on weekdays and at four on Sundays. Today is Sunday, so I need to go there before four.','今日は日曜日なので4時閉店。'],
 ['洋服の買い物','What color shirt did Sara buy?',['Blue.','Red.','White.','Green.'],3,"Sara went shopping with her mother last Saturday. She wanted to buy a blue shirt, but the store didn't have her size. She found a nice green shirt and bought it instead.",'青ではなく緑のシャツを購入しました。'],
 ['農場見学','What should the students bring?',['Lunch.','A camera.','A bicycle.','A textbook.'],0,'Our class is going to visit a farm next Friday. We will leave school at nine and come back at three. We will learn how to grow vegetables and take care of animals. Please remember to bring your lunch.','remember to bring your lunch＝昼食を忘れずに。'],
 ['ピアノの練習','Why does Emily practice the piano every day?',['To become a music teacher.','To join the school music club.', "To play at her mother's birthday party.",'To teach her younger sister.'],2,"Emily started learning to play the piano three months ago. At first, it was difficult for her. Now, she practices for thirty minutes every day. She wants to play her favorite song at her mother's birthday party next month.",'お母さんの誕生日会で演奏するため。'],
 ['交換留学生','What does Jack enjoy doing the most in Japan?',['Playing soccer.','Learning Japanese history.','Visiting famous places.','Learning how to cook Japanese food.'],3,'Jack came to Japan from Australia two months ago. He is studying at a junior high school in Nagoya. He enjoys playing soccer with his classmates, but his favorite thing to do in Japan is learning how to cook Japanese food. Last weekend, he made sushi with his host family.','favorite thing＝最も好きなこと。日本料理を学ぶことです。'],
 ['図書館のボランティア','What does Lisa do in the afternoon?',['She reads stories to children.','She cleans the library.','She puts books back on the shelves.','She teaches English.'],0,'Lisa works as a volunteer at the town library every Saturday. She usually puts books back on the shelves in the morning. In the afternoon, she reads stories to young children. She likes seeing their happy faces.','午後は子どもたちに物語を読み聞かせます。'],
 ['環境を守る取り組み','What did the students buy with the money?',['New books.','Flowers.','Plastic bottles.','New school uniforms.'],1,'Last month, students at Green Hill Junior High School started a project to reduce waste. They collected old newspapers and used plastic bottles. They sold the newspapers to a recycling company and used the money to buy flowers for their school garden. Now, the garden is much more beautiful.','古新聞を売ったお金で花を購入しました。']
];
const make=(part,i,data)=>({id:'g3_s01_p'+part+'_'+String(i+1).padStart(2,'0'),part,number:(part-1)*10+i+1,src:BASE+'g3_s01_p'+part+'_'+String(i+1).padStart(2,'0')+'.wav',...data});
export const SET01=[
 ...part1.map(([topic,answer,correct],i)=>make(1,i,{topic,answer,correct,options:['1','2','3'],graded:true})),
 ...part2.map((topic,i)=>make(2,i,{topic,graded:false,options:[]})),
 ...part3.map(([topic,question,options,answer,script,explanation],i)=>make(3,i,{topic,question,options,answer,script,explanation,graded:true}))
];
export const scoredSet=SET01.filter(q=>q.graded);
