const passages=[
  [
    "School Gardens",
    "Some students grow vegetables at school. They water the plants every morning and learn how food grows. They often give the vegetables to people in their town who need them.",
    "学校の菜園",
    "学校で野菜を育てる生徒たちがいます。毎朝植物に水をやり、食べ物が育つ仕組みを学びます。町で野菜を必要としている人たちによく届けます。"
  ],
  [
    "Reading Books",
    "Many children enjoy reading books before they go to bed. Books can teach them about other countries and interesting people. Some families visit their local library together every weekend.",
    "読書",
    "多くの子どもは寝る前に読書を楽しみます。本を通して他の国や興味深い人々について学べます。毎週末、家族で地域の図書館へ行く人もいます。"
  ],
  [
    "Bicycle Trips",
    "Riding a bicycle is a good way to enjoy the outdoors. People can visit places near their homes without using a car. They should wear helmets and follow traffic rules.",
    "自転車での外出",
    "自転車に乗ることは屋外を楽しむ良い方法です。車を使わずに家の近くの場所を訪れることができます。ヘルメットを着用し、交通ルールを守るべきです。"
  ],
  [
    "Cooking at Home",
    "Many people like cooking with their families on weekends. Children can learn how to make simple dishes by helping their parents. Cooking together is also a chance to talk.",
    "家庭での料理",
    "多くの人は週末に家族と料理をするのが好きです。子どもは親を手伝いながら簡単な料理の作り方を学べます。一緒に料理することは会話する機会にもなります。"
  ],
  [
    "Helping Visitors",
    "Every year, many visitors come to Japan from other countries. Some students help them find train stations and famous places. Speaking English can be useful when visitors need information.",
    "旅行者を助ける",
    "毎年、他の国から多くの旅行者が日本へ来ます。駅や有名な場所を探すのを手伝う生徒もいます。旅行者が情報を必要とするとき、英語を話すことが役立ちます。"
  ],
  [
    "Music Clubs",
    "Many schools have music clubs where students practice after class. They learn to play different instruments and listen carefully to each other. Sometimes they perform at events in their town.",
    "音楽部",
    "多くの学校には放課後に練習する音楽部があります。生徒たちはさまざまな楽器を演奏し、互いの音をよく聞くことを学びます。町の行事で演奏することもあります。"
  ],
  [
    "Saving Water",
    "Water is important in our daily lives. We can save water by turning off the tap when we brush our teeth. Even small changes at home can help the environment.",
    "節水",
    "水は日常生活で大切です。歯を磨くときに蛇口を閉めることで節水できます。家庭での小さな変化でも環境を守ることにつながります。"
  ],
  [
    "Animal Shelters",
    "Some people visit animal shelters to help take care of dogs and cats. They give the animals food and clean their rooms. They also help the animals find new homes.",
    "動物保護施設",
    "犬や猫の世話を手伝うため動物保護施設を訪れる人もいます。動物に餌をやり、部屋を掃除します。動物が新しい家を見つける手助けもします。"
  ],
  [
    "School Festivals",
    "Many students look forward to school festivals. They spend weeks making decorations and practicing for shows. At the festival, they can share their work with friends, teachers, and family members.",
    "文化祭",
    "多くの生徒は文化祭を楽しみにしています。何週間も飾りを作ったり発表の練習をしたりします。文化祭では友人、先生、家族に成果を見てもらえます。"
  ],
  [
    "Walking to School",
    "Some students walk to school every morning. Walking gives them a chance to enjoy fresh air and get exercise. They often meet their friends on the way and walk together.",
    "徒歩通学",
    "毎朝歩いて学校へ行く生徒もいます。歩くことは新鮮な空気を楽しみ、運動する機会になります。途中で友達に会い、一緒に歩くこともよくあります。"
  ]
];
export const GRADE3_INTERVIEW_PASSAGES=passages.map(([title,text,meaning,ja],i)=>({id:'g3-interview-read-'+String(i+1).padStart(2,'0'),word:title,meaning,english:title+'. '+text,japanese:ja,passage:text}));
export function interviewReadingWords(setIndex){return GRADE3_INTERVIEW_PASSAGES.slice(Math.max(0,Math.min(4,Math.floor(Number(setIndex)||0)))*2,Math.max(0,Math.min(4,Math.floor(Number(setIndex)||0)))*2+2);}
