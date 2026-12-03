// The 28 original VocaDash portraits are stored in a 7 x 4 WebP sprite.
const rows=[
 ['owl','学者フクロウ','animal'],['fox','探検キツネ','animal'],['cat','読書ネコ','animal'],['bear','冒険クマ','animal'],['rabbit','勉強ウサギ','animal'],['dog','スポーツイヌ','animal'],['penguin','ペンギン先生','animal'],
 ['robot','ロボットくん','robot'],['space-cat','宇宙ネコ','animal'],['frog','忍者カエル','animal'],['panda','侍パンダ','animal'],['parrot','海賊オウム','animal'],['sheep','魔法ヒツジ','animal'],['dragon','ドラゴンくん','monster'],
 ['monster','モンスターくん','monster'],['slime','スライム','monster'],['onigiri','おにぎりくん','unique'],['burger','ハンバーガーくん','unique'],['egg','たまご先生','unique'],['pencil','えんぴつくん','unique'],['apple','りんごちゃん','unique'],
 ['kappa','カッパくん','monster'],['shark','サメくん','animal'],['octopus','タコせんぱい','animal'],['yeti','イエティ','monster'],['ufo','UFOくん','robot'],['alien','うちゅう人','monster'],['ghost','おばけくん','monster']
];
export const BATTLE_CHARACTERS=Object.freeze(rows.map(([id,name,category],index)=>Object.freeze({id,name,category,index})));
export const CHARACTER_FILTERS=[['all','すべて'],['animal','動物'],['monster','モンスター'],['robot','ロボット'],['unique','ユニーク']];
export const battleCharacter=id=>BATTLE_CHARACTERS.find(c=>c.id===id)||null;
export function characterName(id,players=[]){
 const c=battleCharacter(id);if(!c)return '';
 let name=c.name,n=2;while(players.some(p=>p.name===name))name=c.name+' '+n++;
 return name;
}
export function characterPosition(index){return ((index%7)/6*100)+'% '+(Math.floor(index/7)/3*100)+'%';}
