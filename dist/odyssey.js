(function(g){
'use strict';
// Each entry corresponds to a real modifier in that game's scenario implementation.
const Worlds={
starcore:{name:'深空星环',lore:'穿越破碎轨道，找回遗失的星核坐标。',relics:['星尘徽记','电磁棱镜','永恒星核'],stages:[
['初航校准',800,'击破10敌舰、生存14秒、移动400距离'],['彗尾追猎',1200,'击破18敌舰、生存22秒、移动700距离'],['紫电封锁',1800,'击破25敌舰、生存30秒、移动1000距离'],['裂隙讨伐',2400,'击破30敌舰及1首领、移动1400距离'],['星舰坟场',3200,'击破40敌舰、1首领、3精英；移动1800距离'],['终极星暴',4500,'击破50敌舰、2首领、5精英；移动2400距离']]},
alchemy:{name:'月夜集市',lore:'跟着猫咪店长，把魔药的香气带到每一盏路灯下。',relics:['星露水瓶','月光坩埚','满月秘方'],stages:[
['星露开张',550,'完整营业，至少9个完整订单'],['流星集市',850,'完整营业，至少12个完整订单'],['蜜糖盛宴',1050,'蜜糖委托；完整营业且至少13个订单'],['迷雾之夜',1400,'短耐心、四味药剂；完整营业且14个订单'],['皇室巡礼',1700,'贵客、加急；完整营业且16个订单'],['满月庆典',2000,'满月庆典；完整营业且18个订单']]},
reef:{name:'深蓝群岛',lore:'在不同洋流、遗迹和热泉之间，绘制深海探宝图。',relics:['珊瑚潜标','翡翠古币','深渊王冠'],stages:[
['珊瑚浅湾',300,'珊瑚浅湾；安全回航2次，入库珍稀品1件'],['翡翠洋流',450,'翡翠洋流；安全回航2次，入库珍稀品2件'],['海底遗迹',600,'海底遗迹；安全回航3次，入库珍稀品2件'],['极地冷泉',750,'极地冷泉；安全回航3次，入库珍稀品3件'],['星火热泉',900,'地热喷发；安全回航4次，入库珍稀品4件'],['深渊秘境',1100,'深渊守护者；安全回航4次，入库珍稀品5件']]},
garden:{name:'云上水路',lore:'沿着浮空水道复苏六片花海。',relics:['初绽花种','古老石闸','万花水晶'],stages:[
['蜿蜒溪谷',1,'4×4 蜿蜒水道'],['林间花径',1,'4×4 林间水路'],['湖心回环',1,'5×5 封闭环路，消除漏口'],['石闸阶田',1,'5×5 固定石闸机关'],['繁花迷宫',1,'6×6 复杂花园'],['星河水网',1,'大型水网，完整闭合回路']]},
train:{name:'霓虹都市',lore:'按时送达穿越都市的最后一班快递。',relics:['信标车票','蓝湾货箱','星环徽章'],stages:[
['暮光配送',350,'在至少2条车道完成投递'],['高架急行',650,'急件密集；在至少2条车道完成投递'],['蓝湾补给',900,'修理道具与电池；在至少2条车道投递'],['星环疾驰',1300,'加速与替代路线；在3条车道完成投递'],['极夜快线',1700,'移动信号、特殊快件；在3条车道投递'],['终点辉光',2300,'全城区与货运委托；在3条车道投递']]},
defense:{name:'长夜边境',lore:'从溪谷灯塔守到永夜深处，阻挡来袭的夜魅。',relics:['守夜灯芯','寒霜印玺','永夜圣焰'],stages:[
['青苔溪谷',3800,'完整守住6波，基础路线'],['双弯月径',5000,'完整守住7波，迂回路线、高速夜魅'],['寒雾边境',6000,'完整守住8波，霜塔增益、甲壳敌人'],['祭司古道',7500,'完整守住9波，治疗与护盾夜魅'],['雷鸣断桥',9000,'完整守住10波，雷击连锁、分裂怪'],['永夜王座',12000,'完整守住12波，三种首领']]},
pinball:{name:'星尘航线',lore:'让彗星穿透每一层水晶星图。',relics:['彗尾碎片','棱镜星砖','银河核心'],stages:[
['晨星试炼',2800,'完整清除2章，易碎砖阵'],['彗尾星群',5000,'完整清除3章，爆破砖星云'],['镜晶星港',7500,'完整清除3章，移动与装甲晶砖'],['星磁遗迹',12000,'完整清除4章，磁吸与棱镜'],['绯红核心',15000,'完整清除4章，多段核心守卫'],['银河尽头',19500,'完整清除5章，综合星图']]},
bakery:{name:'蜜香街区',lore:'为每一场集市和庆典烤制最美味的面包。',relics:['晨曦食谱','黄金烤模','月兔桂冠'],stages:[
['晨光开张',2400,'完整交付12单，完成率≥60%'],['赶集时分',3000,'完整交付16单，完成率≥60%'],['百味工坊',3500,'完整交付18单，9种配方；完成率≥60%'],['黄金火候',3700,'完整交付18单，至少12金黄；完成率≥60%'],['贵宾巡礼',4400,'完整交付20单，至少4贵宾/团购；完成率≥60%'],['星夜庆典',5500,'完整交付24单，至少12金黄；完成率≥60%']]},
camp:{name:'银松荒野',lore:'用一束灯火穿越雨林、山脊、雪夜和荒野。',relics:['银松指南针','萤光暖灯','幽谷地图'],stages:[
['银松初旅',2500,'生存8日且收齐4盏灯芯'],['雨雾湿原',3000,'生存10日且收齐5盏灯芯；雨水频繁'],['山脊寻光',3300,'生存10日且收齐6盏灯芯；山脊资源丰富'],['极寒长夜',3000,'生存10日且收齐5盏灯芯；寒夜考验'],['荒野长行',3600,'生存12日且收齐6盏灯芯'],['月影远征',4300,'生存14日且收齐8盏灯芯；混合天气']]},
crystal:{name:'幻晶龙窟',lore:'完成晶体工坊交付，破解一座座神秘棋盘。',relics:['幻晶原石','虹色宝钻','龙心晶冠'],stages:[
['晨露工坊',450,'5×5 刻纹；合成5次、制造Lv.3、交付1单',{merges:5,tier:3,orders:1}],['契约集市',800,'双晶订单；合成8次、制造Lv.3、交付1单',{merges:8,tier:3,orders:1}],['霜封矿井',1000,'冰岩矿井；合成10次、制造Lv.3、交付2单',{merges:10,tier:3,orders:2}],['六芒幻阵',1400,'6×6 幻阵；合成12次、制造Lv.4、交付2单',{merges:12,tier:4,orders:2}],['风暴熔炉',1700,'风暴生岩；合成14次、制造Lv.4、交付2单',{merges:14,tier:4,orders:2}],['龙晶圣庭',2200,'6×6 圣庭；合成17次、制造Lv.4、交付3单',{merges:17,tier:4,orders:3}]]},
rhythm:{name:'回声舞台',lore:'集齐节奏水晶，让整座星空一起摇摆。',relics:['回声唱片','节拍之翼','落日金曲'],stages:[
['落日序曲',8000,'原创暖场曲；准确率55%、命中率65%'],['蓝湾回音',10000,'回声音符；准确率58%、命中率68%'],['镜像霓虹',12000,'镜像与特殊音符；准确率60%、命中率70%'],['星桥双音',14500,'双音连击；准确率64%、命中率74%'],['森海热潮',16500,'金音与热潮；准确率68%、命中率78%'],['天穹终演',22000,'高速复合谱面；准确率72%、命中率82%']]},
detective:{name:'月影谜城',lore:'跟随蛛丝马迹，找出每个案件背后的真相。',relics:['银色线索笺','钟楼怀表','沉星档案'],stages:[
['码头失窃',300,'破解 1 起四人案件'],['钟楼密信',600,'破解 2 起四人案件'],['画廊幻影',760,'破解 2 起五人案件 · 两证一假'],['雨夜列车',900,'破解 2 起六人案件 · 三证一假'],['月馆谜案',1140,'破解 3 起五人案件 · 多证一假'],['沉星档案',1350,'破解 3 起六人案件 · 两组证词各一假']]},
tactics:{name:'星穹棋域',lore:'指挥小队跨越群星，夺回天空中的古老城邦。',relics:['先锋旗','星之棋徽','裂隙王冠'],stages:[
['前哨清剿',400,'消灭全部敌军'],['密林救援',650,'触及救援信标并让任意队员撤离'],['晶塔防线',800,'保护晶塔坚持5轮'],['陨石峡谷',1000,'击杀陨星统领'],['王庭远征',1300,'激活两个旧王印并消灭所有敌军'],['终焉裂隙',1700,'击败裂隙君主及全部守卫']]},
jump:{name:'浮空风谷',lore:'在风和云之间寻找失落的羽晶，直至极光之门。',relics:['轻羽风晶','云岛罗盘','极光之翼'],stages:[
['云端起航',700,'收集6风晶并登顶'],['流风峡湾',850,'收集7风晶并登顶；移动平台与风流'],['脆晶悬崖',1000,'收集8风晶并登顶；脆裂平台'],['飞羽矿岛',1150,'收集9风晶并登顶；羽翼二段跳'],['弦月风暴',1400,'收集10风晶并登顶；风暴珠'],['极光归门',1750,'收集12风晶并登顶；强风与综合机关']]},
factory:{name:'齿轮城邦',lore:'设计高效生产线，用星能点亮这座机械小镇。',relics:['铜芯齿轮','产线蓝图','星能终端'],stages:[
['晶矿试产',450,'12回合内完成3项合金订单'],['藻纤订单',510,'15回合内完成4项纤维与净水订单'],['双线生产',675,'18回合内完成5项合金和纤维订单；预约货车，每班最多发一份合同'],['精工模块',920,'22回合内完成5项订单，包含精工模块；预约货车与合同期限'],['智能终端',1200,'26回合内完成6项订单，包含智能终端；限时货运与生产留料'],['极光总装',1610,'30回合内完成7项订单；阴影班次减电；七项合同均须按独立期限发车']]},
sail:{"name":"翡翠海图","lore":"海风将你的航标带向遥远的彼岸。","relics":["晨风船帆","珊瑚罗盘","远洋星盘"],"stages":[["晨雾浅湾",650,"依序点亮4座灯标并驶入港口"],["珊瑚航道",840,"依序点亮5座灯标并驶入港口"],["流风群岛",1020,"依序点亮6座灯标并驶入港口"],["潮汐峡口",1210,"依序点亮7座灯标并驶入港口"],["雷云海峡",1410,"依序点亮8座灯标并驶入港口"],["极光远洋",1610,"依序点亮9座灯标并驶入港口"]]},
air:{"name":"浮云航空港","lore":"让天空中的每一段航迹平安抵达。","relics":["晴空飞翼","银翼塔台","云端指挥徽"],"stages":[["晨星小港",900,"安全引导全部6架飞机降落"],["双跑道进场",1220,"安全引导全部8架飞机降落"],["快客高峰",1530,"安全引导全部10架飞机降落"],["雨云绕行",1690,"安全引导全部11架飞机降落"],["夜航调度",1950,"安全引导全部13架飞机降落"],["极光枢纽",2280,"安全引导全部15架飞机降落"]]},
cards:{"name":"星灵秘境","lore":"在卡牌与古老星灵的契约中，写下你的胜利。","relics":["星萤符牌","月镀护符","苍穹牌匣"],"stages":[["星萤初试",700,"击败全部1位守卫"],["碎月护城",1250,"击败全部2位守卫"],["毒雾回廊",1300,"击败全部2位守卫"],["双生星塔",1900,"击败全部3位守卫"],["日蚀审判",1950,"击败全部3位守卫"],["苍穹终局",2200,"击败全部3位守卫（含苍穹之冠）"]]},
tea:{"name":"云雾茶岛","lore":"沿着山茶小路，调出一杯又一杯的温暖。","relics":["青瓷茶盏","云雾茶罐","月灯茶经"],"stages":[["晨雾新店",1200,"9班次内正确交付6杯、精酿3杯、2品类、信誉7、净赚105"],["山径旅客",1600,"12班次内正确交付8杯、精酿5杯、3品类、信誉9、净赚145"],["花香集市",2050,"14班次内正确交付10杯、精酿7杯、4品类、信誉11、净赚185；双茶拼配订单"],["雨夜暖茶",2300,"15班次内正确交付11杯、精酿8杯、5品类、信誉13、净赚220；混合比例与天气"],["雅客评鉴",2700,"17班次内正确交付13杯、精酿10杯、5品类、信誉15、净赚260；双比例拼配、独立库存"],["月灯茶会",3200,"20班次内正确交付15杯、精酿12杯、6品类、信誉17、净赚315；拼配交付按难度要求"]]},
rail:{"name":"天际站台","lore":"每一根轨道都通往新的光。","relics":["铜铃车票","月港时刻表","星轨信号印"],"stages":[["晨星始发",600,"3班列车·3轨5格"],["双站会车",820,"4班·3轨6格·首班途经星塔"],["月港换线",1020,"5班·4轨6格·2星塔及1班时窗"],["风雪闭塞",1020,"5班 · 双塔验证、封闭侧轨、3班时窗"],["星门调车",1240,"6班 · 三班双塔、两班停车检验"],["银河总调度",1440,"7班 · 五班双塔、三班停车、混合时窗"]]},
mosaic:{"name":"幻梦画廊","lore":"用一枚枚色块，复原被遗忘的梦境。","relics":["暖灯碎片","月影彩窗","永恒星图"],"stages":[["暖灯小屋",340,"提交完整的6×6唯一解图案"],["晨露花苞",470,"提交完整的7×7唯一解图案"],["月下飞鸟",610,"8×8 · 左右半区填色总数"],["灯塔微光",770,"9×9 · 多行分区与连续段混合"],["星环博物",960,"10×10 · 双向分区线索"],["梦境星图",1380,"12×12 · 双轴混合线索"]]},
orbit:{"name":"赤银星航","lore":"让引力成为远航的朋友。","relics":["晨星陀螺","脉冲罗盘","星渊航章"],"stages":[["晨星试航",750,"双行星 · 依序4个信标后进入跃迁门"],["双星回廊",880,"三重引力 · 依序5个信标后进入跃迁门"],["赤潮巨引",1010,"巨引力 · 依序6个信标后进入跃迁门"],["脉冲禁区",1010,"脉冲引力潮 · 依序6个信标后进入跃迁门"],["游星环廊",1140,"移动天体 · 依序7个信标后进入跃迁门"],["星渊归航",1270,"复合星群 · 依序8个信标后进入跃迁门"]]},
forge:{"name":"熔晶竞技场","lore":"穿过热焰，在竞技场夺得属于你的光焰。","relics":["火花勋片","赤晶球冠","熔核奖杯"],"stages":[["灰烬开球",590,"宽门 · 率先取得2球战胜对手"],["晶柱回弹",800,"双晶柱 · 率先取得3球战胜对手"],["流火挡阵",800,"横移护阵 · 率先取得3球战胜对手"],["旋涡风场",1010,"横风 · 率先取得4球战胜对手"],["换位龙门",1010,"移动龙门 · 率先取得4球战胜对手"],["熔核决赛",1220,"综合机关 · 率先取得5球战胜对手"]]},
ruins:{"name":"古森迷城","lore":"古代遗迹在萤火间苏醒，等待新探险者。","relics":["石门古钥","银叶护符","森灵宝匣"],"stages":[["绿荫石门",800,"收集2森晶、用钥匙开门并抵达归门"],["蘑雾回廊",1050,"收集3森晶、用钥匙开门并抵达归门"],["萤石古井",1250,"收集3森晶与1符文、开门并抵达归门；探索侧殿灵印"],["苔藓迷宫",1550,"收集4森晶与2符文、开门并抵达归门；按序点亮侧殿灵印"],["银叶神殿",1750,"收集4森晶与1符文、开门、击败首领并抵达归门；按序点亮侧殿灵印"],["森灵圣窟",2200,"收集5森晶与2符文、开门、击败首领并抵达归门；按序点亮全部侧殿灵印"]]},
gardenlife:{"name":"木叶田园","lore":"种一颗种子，让整个山谷四季丰收。","relics":["春芽种袋","露水风车","森林丰收冠"],"stages":[["春芽起垄",500,"季末前交付萝卜6、浆果6"],["雨季订单",700,"季末前交付萝卜8、茶叶8"],["炽阳山田",1050,"季末前交付浆果9、蘑菇8、萝卜6"],["霜露收成",1150,"季末前交付茶叶8、甜瓜9、浆果6"],["丰年集市",1500,"季末前交付甜瓜12、蘑菇10、茶叶8"],["林间盛宴",1950,"季末前交付萝卜8、浆果9、茶叶10、甜瓜15"]]}
};
const num=(v,d=0)=>Number.isFinite(Number(v))?Math.max(0,Math.floor(Number(v))):d;
for(const [key,def] of Object.entries(g.FrontierSpec||{}))Worlds[key]=def.world;
for(const [key,def] of Object.entries(g.ConstellationSpec||{}))Worlds[key]=def.world;
for(const [key,def] of Object.entries(g.HorizonSpec||{}))Worlds[key]=def.world;
for(const [key,def] of Object.entries(g.DreamSpec||{}))Worlds[key]=def.world;
for(const [key,def] of Object.entries(g.PromenadeSpec||{}))Worlds[key]=def.world;
const KEYS=Object.keys(Worlds);
// Permanent cross-world expeditions. Stage stars are the source of truth; claims are idempotent.
const TRAILS=[
 {id:'logic',title:'星纹解谜路',desc:'由光路与星弦走向桥群、数独和双月庭园。',color:'#b5dcf8',art:'sudoku',stages:[['prism',1,1],['constella',2,1],['bridges',1,2],['sudoku',3,2],['maze',3,2]],xp:250,coins:180},
 {id:'build',title:'万象筑造路',desc:'从工厂、推箱到电网与栖息地，用规划点亮世界。',color:'#b8ecd1',art:'gridpower',stages:[['factory',2,1],['cargo',2,1],['gridpower',2,2],['habitat',3,2],['balance',4,2]],xp:300,coins:220},
 {id:'journey',title:'雾雪巡旅路',desc:'走过岛链、矿层和霜原，最终穿越雾港。',color:'#bde5ff',art:'convoy',stages:[['post',2,1],['mine',2,1],['convoy',1,2],['beacon',2,2],['sail',3,2]],xp:280,coins:200},
 {id:'cosmos',title:'银月观星路',desc:'在长夜中探索引力、摄影、星庭与月舟。',color:'#d5caff',art:'lander',stages:[['orbit',2,1],['photo',2,1],['observatory',2,2],['lander',1,2],['shield',3,2]],xp:310,coins:235},
 {id:'wind',title:'风雨跃动路',desc:'用节奏与操作穿越冰湖、云廊和魔法雨幕。',color:'#ffdfa0',art:'sling',stages:[['glide',2,1],['curl',2,1],['sling',2,2],['rain',2,2],['archery',3,2]],xp:300,coins:220},
 {id:'horizon',title:'天穹终章',desc:'五座新世界的深幕试炼，要求专家三星。',color:'#ffd3ad',art:'horizon-map',stages:[['slide',6,3],['balance',6,3],['gridpower',6,3],['observatory',6,3],['beacon',6,3]],xp:750,coins:520},
 {id:'dreamlogic',title:'机巧织纹路',desc:'从光影拼合进入数织、双格染色和王冠排阵。',color:'#f7d0a1',art:'nonogram',stages:[['mosaic',2,1],['nonogram',1,2],['domino',2,2],['flood',3,2],['crown',4,2]],xp:310,coins:220},
 {id:'dreamcraft',title:'丰收钟港路',desc:'让世界的田地、工坊与海港运转起来。',color:'#aee4cf',art:'rotation',stages:[['gardenlife',1,1],['rotation',2,2],['auction',1,2],['clockwork',3,2],['dockyard',3,2]],xp:330,coins:240},
 {id:'dreamflight',title:'流光飞渡路',desc:'穿过星环，驶过风海，带伙伴回归。',color:'#c7caff',art:'orbitfall',stages:[['sling',1,1],['thread',1,2],['orbitfall',2,2],['windrace',3,2],['rescue',3,2]],xp:330,coins:240},
 {id:'dreammaster',title:'万界织梦终章',desc:'献给熟练冒险者的远征组合。',color:'#f4cae8',art:'dream-map',stages:[['sudoku',6,2],['crown',6,3],['clockwork',6,3],['orbitfall',6,3],['rescue',6,3]],xp:520,coins:400},
{id:'luminous-labyrinth',title:'灯纹回响',desc:'翻灯、巡渠、寻和、转纹与纸灯数织。',art:'luminaries',color:'#f5ce93',stages:[['luminaries',1,1],['crystalpath',2,1],['inksum',3,2],['mirrorloom',4,2],['nonogram',5,2]],xp:310,coins:260},
{id:'winter-provisions',title:'万象丰年',desc:'在邮栈、炉心、果园和宴厅之间建立繁荣。',art:'orchard',color:'#c9e998',stages:[['parcels',1,1],['tideforge',2,1],['orchard',3,2],['banquet',4,2],['rotation',5,2]],xp:310,coins:260},
{id:'celestial-festival',title:'天际礼花',desc:'穿门、跳石、随风、连锁星火，飞越遥远天幕。',art:'sparkfest',color:'#f2aafa',stages:[['cometcourier',1,1],['moonstone',2,1],['leafglider',3,2],['sparkfest',4,2],['thread',5,2]],xp:330,coins:290},
{id:'promenade-masters',title:'万象巡游大师',desc:'深入四座新世界与旧日星港的专家终章。',art:'promenade-map',color:'#c6b5ff',stages:[['mirrorloom',6,3],['tideforge',6,3],['orchard',6,3],['sparkfest',6,3],['rescue',6,3]],xp:560,coins:440}
];
function trails(r){return TRAILS.map(t=>{let stages=t.stages.map(([game,stage,need])=>{const stars=r.odyssey.maps[game]?.[stage-1]?.stars||0;return {game,stage,need,stars,complete:stars>=need,unlocked:unlocked(r,game,stage)}});let progress=stages.filter(s=>s.complete).length;return {...t,stages,progress,total:stages.length,done:progress===stages.length,claimed:r.odyssey.trailClaims?.[t.id]===true}})}
// Resume the most recent unfinished campaign, otherwise start an unvisited world.
const STAGE_MODES=['casual','normal','expert'];
function stageHistory(s){let rows={};for(let mode of STAGE_MODES){let x=s?.modes?.[mode];if(!x||typeof x!=='object')continue;let safe=n=>Math.min(1000000000,num(n)),tries=safe(x.tries),clears=Math.min(tries,safe(x.clears)),finishes=Math.max(clears,Math.min(tries,safe(x.finishes))),best=safe(x.best),bestClear=clears?Math.min(best,safe(x.bestClear)):0,legacy=x.legacy===true;if(tries||clears||best||legacy)rows[mode]={tries,finishes,clears,best,bestClear,legacy}}
 // Old star counts prove the highest cleared difficulty, not three separate runs or exact scores.
 let known=STAGE_MODES[Math.min(3,num(s?.stars))-1];if(known&&!rows[known]?.clears){let old=rows[known]||{tries:0,finishes:0,clears:0,best:0,bestClear:0,legacy:false};rows[known]={...old,legacy:true}}return rows}
function stageMode(s,mode){return stageHistory(s)[mode]||{tries:0,finishes:0,clears:0,best:0,bestClear:0,legacy:false}}
function modeSummary(r,k){let rows=k?r.odyssey.maps[k]:KEYS.flatMap(id=>r.odyssey.maps[id]);let result={};for(let mode of STAGE_MODES)result[mode]=rows.filter(s=>{let row=stageMode(s,mode);return row.clears>0||row.legacy}).length;return result}
function nextExpedition(r){const recent=(r.profile.history||[]).filter(h=>h.scenario&&KEYS.includes(h.game)).map(h=>h.game);const ordered=[...new Set([...recent,...Object.keys(g.PromenadeSpec||{}),...KEYS])];for(const game of ordered){let i=r.odyssey.maps[game]?.findIndex(s=>!s.stars);if(i>=0&&unlocked(r,game,i+1))return {game,stage:i+1}}for(const game of ordered){let i=r.odyssey.maps[game]?.findIndex(s=>s.stars>0&&s.stars<3);if(i>=0)return {game,stage:i+1,review:true,mode:STAGE_MODES[r.odyssey.maps[game][i].stars]}}let jobs=[];for(const game of ordered)if(g.QualityContracts?.keys.includes(game))r.odyssey.maps[game].forEach((s,i)=>{if(s.stars&&g.QualityContracts.count(s.contracts||0)<2)jobs.push({game,stage:i+1,tries:s.tries})});jobs.sort((a,b)=>a.tries-b.tries||a.stage-b.stage);return jobs.length?{game:jobs[0].game,stage:jobs[0].stage,review:true,mastery:true,mode:"normal"}:null}
function claimTrail(r,id){let t=trails(r).find(t=>t.id===id);if(!t||!t.done||t.claimed)return {ok:false,reason:t?.claimed?'星路奖励已经领取':'星路目标尚未全部完成'};let prev=g.ArcadeProgress.level(r.profile.xp).lv;r.odyssey.trailClaims[id]=true;r.profile.xp+=t.xp;r.profile.coins+=t.coins;r.profile.earned+=t.coins;return {ok:true,xp:t.xp,coins:t.coins,level:g.ArcadeProgress.level(r.profile.xp).lv>prev};}
const MASTERY_HALLS=[{name:'旅灯会馆',at:0,art:'mastery-hall-bronze'},{name:'银辉回廊',at:60,art:'mastery-hall-silver'},{name:'金辉殿堂',at:180,art:'mastery-hall-gold'},{name:'群星圣所',at:360,art:'mastery-hall-stars'},{name:'万界星冠殿',at:720,art:'mastery-hall-crown'}];
function masteryHall(r){let Q=g.QualityContracts,keys=Q?.keys||[],earned=keys.reduce((n,k)=>n+(r.odyssey.maps[k]||[]).reduce((m,s)=>m+Q.count(Q.mask(s.contracts,s.stars)),0),0),total=keys.length*12,tier=MASTERY_HALLS.reduce((n,t,i)=>earned>=t.at?i:n,0);return {earned,total,tier,name:MASTERY_HALLS[tier].name,art:MASTERY_HALLS[tier].art,next:MASTERY_HALLS[tier+1]||null}}
function init(r){
 const old=r.odyssey&&typeof r.odyssey==='object'?r.odyssey:{};
 let o={maps:{},weeks:old.weeks&&typeof old.weeks==='object'?old.weeks:{},opened:old.opened&&typeof old.opened==='object'?old.opened:{},totalAttempts:num(old.totalAttempts),trailClaims:Object.fromEntries(TRAILS.filter(t=>old.trailClaims?.[t.id]===true).map(t=>[t.id,true]))};
 for(const k of KEYS){let src=old.maps&&old.maps[k];o.maps[k]=Array.from({length:6},(_,i)=>{let s=src&&src[i]||{};return {stars:Math.min(3,num(s.stars)),best:num(s.best),tries:num(s.tries),clears:num(s.clears),modes:stageHistory(s),...(g.QualityContracts?.keys.includes(k)&&g.QualityContracts.mask(s.contracts,num(s.stars))?{contracts:s.contracts}:{})}})}
 r.odyssey=o;return r
}
// Additional rule explanations match the enforced wave-five mechanics, not score inflation.
const QUALITY_RULES={
 nonogram:['固定起始线索','金环必须标空','金环增多','金环增多','金环与有限操作','所有空格必须标 ×（不显示位置）'],
 domino:['库存组合','指定横／竖拼合','封闭连线与方向','更多封线','受限库存与方向','密集封线与操作预算'],
 flood:['基础扩散','大图染色','指定最终墨色','墨量与单祭坛','两座依序祭坛','三祭坛、限步与终色'],
 crown:['固定王冠与禁格','增大棋盘','深色格王冠配额','每个编号区仅一冠','区划、深格、禁格','综合区域与操作限制'],
 rotation:['土壤与水量','轮作与紧水量','部分干田耗水增加','干田禁浆果','轮作、休耕与限水','完整季节轮作与休耕'],
 auction:['收藏与预算','类别覆盖','稀有拍品要求','同印套装与留存预算','两套同印、分类配额和手续费','两套同印与全类别稀有配额'],
 clockwork:['工期窗口','设备与工期','停机检修格','共享动力与检修','共享动力和工单先后依赖','共享动力、检修及依赖'],
 dockyard:['载重与货类','多船调度','易碎舱位限制','独立冷藏资源与易碎位','指定封签目的船及冷舱','封签、冷链、易碎与载重'],
 archery:['基础瞄准','风向预判','星箭与木箭识别','护罩开放窗口','复杂护罩与风场','目标护罩与移动预判'],
 shield:['方向防御','连续流星','盾色选择','重型星流与修复','重星与混合盾色','密集重型多色防御'],
 curl:['基础力度','摩擦与轨迹','蓝金冰壶','粗冰与滑冰','限速门与冰面变化','窄环、限速门及落点'],
 inn:['基础房型匹配','班次与退房','清洁资源','房号预约与贵宾','预约、安静房与清洁','高密度预约与房间周转'],
 museum:['预算与藏品','主题呼应','时代种类','分厅时代要求','修复工具与预算','修复、时代与展品配额'],
 aqueduct:['基础分水','蓄水与收成','作物最低配额','保墒与作物配额','连灌收益与配额','满额作物、保墒及水储备'],
 lander:['软着陆 · 落点预判','下降控制 · 横向偏移','稳降进场 · 通过引导窗口','窄窗与软着陆','引导与留存燃油','窄窗、燃油余量与精确着陆'],
 sling:['基础摆荡','释放窗口','指定通过方向','方向窗口','金环路线配额','窄金环与定向释放'],
 rain:['颜色匹配','连续接露','双露二选一与三色订单','更多颜色配额','双露取舍与避雷','全订单及高密度双露'],
 beacon:['避光收集','路线规划','顺序珍珠与浮灯印','双光带及暗窗取舍','三枚浮灯印与灯带预告','双光带、编号收集与暗窗拓印'],
 thread:['单针预判','动态光环','快慢光针','匹配光针封印','交替速度预判','复合快慢光针'],
 orbitfall:['自由变轨','躲避碎石','相邻轨道与冷却','变轨节奏','预判冷却','高密度轨道与冷却'],
 windrace:['平稳转向','侧风预判','收帆过指定航标','按航标调整帆','窄航门与收帆','混合帆型与风海'],
 rescue:['对准伙伴落绳','预测漂浮伙伴','重绳与有限稳绳','区分救援绳型','漂移预判与绳速','重轻救援与风场']
};
function scenario(k,i){
 let w=Worlds[k],s=w&&w.stages[i-1];return s?{game:k,stage:i,name:s[0],goal:s[1],desc:s[2]+(QUALITY_RULES[k]?' · '+QUALITY_RULES[k][i-1]:''),rules:s[3]||{}}:null
}
function unlocked(r,k,i){return !!scenario(k,i)&&(i===1||r.odyssey.maps[k][i-2].stars>0)}
function stats(r,k){
 let rows=k?r.odyssey.maps[k]:KEYS.flatMap(id=>r.odyssey.maps[id]);return {clear:rows.filter(s=>s.stars>0).length,stars:rows.reduce((a,b)=>a+b.stars,0),gold:rows.filter(s=>s.stars===3).length,total:rows.length}
}
function weekKey(date){let d=new Date(date+'T12:00:00Z'),day=(d.getUTCDay()+6)%7;d.setUTCDate(d.getUTCDate()-day);return d.toISOString().slice(0,10)}
function week(r,date){let key=weekKey(date),w=r.odyssey.weeks[key];if(!w||typeof w!=='object')w=r.odyssey.weeks[key]={valid:0,games:[],clears:[],gold:[],claimed:{}};for(let k of ['games','clears','gold'])if(!Array.isArray(w[k]))w[k]=[];if(!w.claimed||typeof w.claimed!=='object')w.claimed={};return w}
function weeklyTasks(r,date){let w=week(r,date);return [
{id:'tour',title:'万象巡旅',desc:'本周在 5 款不同游戏中取得有效成绩',value:w.games.length,target:5,xp:90,coins:75},
{id:'explore',title:'远征先驱',desc:'本周通关 6 个不同的远征关卡（复刷也计入一次）',value:w.clears.length,target:6,xp:120,coins:110},
{id:'newfrontier',title:'新界先行者',desc:'本周在 6.0–11.0 扩展游戏中完成 4 个不同远征关卡',value:w.clears.filter(id=>KEYS.slice(15).includes(id.split(':')[0])).length,target:4,xp:110,coins:90},
{id:'gold',title:'极限收藏者',desc:'本周在 3 个不同远征关卡取得专家三星',value:w.gold.length,target:3,xp:170,coins:150}
].map(t=>({...t,value:Math.min(t.target,t.value),done:!!w.claimed[t.id]}))}
function relics(r,k){
 let w=Worlds[k],s=stats(r,k),m=r.stats[k].mastery||0;
 return [{name:w.relics[0],desc:'任意远征关卡首次通关',got:s.clear>=1,icon:'◇'},
 {name:w.relics[1],desc:'完成本世界前三项远征',got:r.odyssey.maps[k].slice(0,3).every(x=>x.stars>0),icon:'✧'},
 {name:w.relics[2],desc:'通关全部六项且熟练度 Lv.3',got:s.clear===6&&m>=90,icon:'✦'}]
}
function relicCount(r){return KEYS.reduce((n,k)=>n+relics(r,k).filter(x=>x.got).length,0)}
function start(r,k,sc,mode){if(sc&&unlocked(r,k,sc.stage)){let s=r.odyssey.maps[k][sc.stage-1];s.tries++;r.odyssey.totalAttempts++;if(STAGE_MODES.includes(mode)){s.modes=stageHistory(s);let x=s.modes[mode]||(s.modes[mode]=stageMode(s,mode));x.tries++}}}
function complete(r,k,sc,score,mode,date,base,qualification={}){
 let P=g.ArcadeProgress,w=week(r,date),out={...base,finished:[...(base.finished||[])],campaign:null};
 let priorLevel=P.level(r.profile.xp).lv;
 const add=(xp,coins)=>{r.profile.xp+=xp;r.profile.coins+=coins;r.profile.earned+=coins;out.xp+=xp;out.coins+=coins};
 if(base.qual&&!w.games.includes(k))w.games.push(k);
 if(sc&&unlocked(r,k,sc.stage)){
  const s=r.odyssey.maps[k][sc.stage-1],old=s.stars,passed=score>=sc.goal&&qualification.campaignQualified===true,earned=passed?({casual:1,normal:2,expert:3}[mode]||1):0;
  s.best=Math.max(s.best,num(score));let key=STAGE_MODES.includes(mode)?mode:'casual';s.modes=stageHistory(s);let row=s.modes[key]||(s.modes[key]=stageMode(s,key)),prior=row.bestClear,wasCleared=row.clears>0||row.legacy;
  // Compatibility callers without a mode in start still produce one valid completed attempt.
  if(row.tries<=row.finishes)row.tries=row.finishes+1;row.finishes++;row.best=Math.max(row.best,num(score));if(passed){row.clears++;row.bestClear=Math.max(row.bestClear,num(score));row.legacy=false}s.stars=Math.max(old,earned);
  let id=k+':'+sc.stage,extra=s.stars-old;
  if(passed){if(g.QualityContracts){let medals=g.QualityContracts.award(s,k,sc.stage,qualification.contractState,true,mode);out.finished.push(...medals.map(m=>'专精徽章 · '+m));if(medals.length){add(12*medals.length,6*medals.length);let hall=masteryHall(r);if(hall.tier>0&&hall.earned-medals.length<MASTERY_HALLS[hall.tier].at)out.finished.push('远征会馆已升级 · '+hall.name)}}s.clears++;if(!w.clears.includes(id))w.clears.push(id);if(earned===3&&!w.gold.includes(id))w.gold.push(id);if(!old){add(28+sc.stage*8,18+sc.stage*5);out.finished.push('远征首通 · '+sc.name)}if(extra){add(extra*10,extra*6);out.finished.push('远征新星章 ×'+extra)}}
  out.campaign={passed,earned,best:s.stars,stage:sc.stage,goal:sc.goal,score,bestScore:s.best,difficulty:key,modeBest:row.bestClear,modeClears:row.clears,modeNew:passed&&!wasCleared,modeFirstRecorded:passed&&wasCleared&&row.clears===1,modeRecord:passed&&row.bestClear>prior,reason:passed?'':qualification.campaignQualified!==true?(qualification.reason||'尚未完成本关玩法目标；仅有足够分数不能通关'):'本次分数未达到要求'};
 }
 for(let t of weeklyTasks(r,date)){if(!t.done&&t.value>=t.target){w.claimed[t.id]=true;add(t.xp,t.coins);out.finished.push('周委托 · '+t.title)}}
 const newLevel=P.level(r.profile.xp).lv;if(newLevel>priorLevel)out.level=newLevel;
 // Bonus currency and XP are included in the most recent shared journal entry.
 if(r.profile.history[0]){Object.assign(r.profile.history[0],{xp:out.xp,coins:out.coins,scenario:sc?sc.name:undefined,passed:sc?out.campaign?.passed:undefined})}
 let keys=Object.keys(r.odyssey.weeks).sort();for(let i=0;i<keys.length-16;i++)delete r.odyssey.weeks[keys[i]];
 return out
}
g.ArcadeOdyssey={Worlds,KEYS,init,scenario,unlocked,stats,weekKey,weeklyTasks,relics,relicCount,start,complete,TRAILS,trails,claimTrail,nextExpedition,STAGE_MODES,stageHistory,stageMode,modeSummary,masteryHall,MASTERY_HALLS};
})(typeof window==='undefined'?globalThis:window);
