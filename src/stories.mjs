const sum = list => list.reduce((a,b)=>a+b,0);

// 每通过两条主线航路收到一张明信片。scene：主岛、横向位置、大小、是否带上邮机。
export const postcards = [
  {title:'风车醒来', biome:'emerald', scene:['island_hub',50,82,0], text:['风车转第一圈时，','邮局的灯还没有熄。','有人在信封背面写：早安。']},
  {title:'花院来信', biome:'emerald', scene:['island_village',38,78,1], text:['她把花籽夹进信纸，','寄给没有泥土的岛。','第二年，云上开了花。']},
  {title:'第一座灯塔', biome:'emerald', scene:['island_lighthouse',62,92,1], text:['守塔人不问信从哪里来。','他只把灯拨亮一格，','让回去的路短一些。']},
  {title:'落日特急', biome:'sunset', scene:['island_village',68,72,1], text:['信上只有一行字：','“趁天还没黑。”','邮机比晚霞先到。']},
  {title:'集市收摊', biome:'sunset', scene:['island_hub',34,84,0], text:['卖橘子的人留了一只，','放在邮筒顶上。','说是给风的邮费。']},
  {title:'候鸟借宿', biome:'sunset', scene:['island_fuel',58,86,1], text:['油罐岛的风向袋里，','住过一只迷路的燕子。','它走时，风正好朝南。']},
  {title:'雷声以北', biome:'storm', scene:['island_lighthouse',36,96,0], text:['雷响的时候，','全岛的孩子都在数数。','数到七，灯塔就亮了。']},
  {title:'断桥守夜人', biome:'storm', scene:['island_fuel',66,82,1], text:['风桥只肯往一边吹。','他每晚把信送过去，','再绕很远的路回家。']},
  {title:'雨停之前', biome:'storm', scene:['island_village',48,80,0], text:['信纸湿了一个角，','刚好是署名的位置。','可她一眼就认出了字。']},
  {title:'石门低语', biome:'aurora', scene:['island_portal',50,88,0], text:['对着风涡说一句话，','会在另一座岛上听见。','大家都只说：晚安。']},
  {title:'借一束极光', biome:'aurora', scene:['island_hub',66,80,1], text:['邮局停电的那个冬天，','极光替他们照了一夜。','分好的信一封没错。']},
  {title:'群岛亮灯', biome:'aurora', scene:['island_lighthouse',44,98,1], text:['最后一封信没有地址。','飞到哪里，哪里就亮灯。','原来是写给所有人的。']}
];
export const earned = (save,index) => save.stars[index*2+1]>0;

export const achievements = [
  {id:'first', name:'首封送达', goal:'完成任意一次投递', now:s=>[s.stats.deliveries,1]},
  {id:'tail', name:'乘风而行', goal:'在送达的航程中顺风滑翔 20 次', now:s=>[s.stats.tail,20]},
  {id:'storm', name:'穿雷而过', goal:'在送达的航程中穿越雷暴 15 次', now:s=>[s.stats.storm,15]},
  {id:'portal', name:'风涡旅人', goal:'在送达的航程中穿过风涡 12 次', now:s=>[s.stats.portal,12]},
  {id:'express', name:'特急必达', goal:'准时送出 10 封特急信', now:s=>[s.stats.express,10]},
  {id:'thrifty', name:'滴油不剩', goal:'以零余油取得三星', now:s=>[s.stats.thrifty,1]},
  {id:'chapter', name:'章节满贯', goal:'任意一章集齐 18 颗星', now:s=>[Math.max(...[0,6,12,18].map(i=>sum(s.stars.slice(i,i+6)))),18]},
  {id:'streak', name:'连环准点', goal:'无尽巡航连续准点 6 区', now:s=>[s.best.streak,6]},
  {id:'voyage', name:'远洋领航员', goal:'无尽巡航抵达第 10 区', now:s=>[s.best.sector,10]},
  {id:'light', name:'群岛之光', goal:'集齐全部 72 颗主线星', now:s=>[sum(s.stars),72]}
];
export const reached = (save,item) => { const [now,goal]=item.now(save); return now>=goal; };
