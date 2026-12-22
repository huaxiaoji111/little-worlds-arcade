/* Star Harbor Guild — independent deterministic shift logistics game. */
(function(g){
'use strict';
const V=g.SkyVoyage, R=V.random, H=V.hash,own=(o,k)=>o&&Object.hasOwn(o,k),obj=x=>x&&typeof x==='object'&&!Array.isArray(x),integer=(n,a,b,d=a)=>Number.isSafeInteger(n)?Math.max(a,Math.min(b,n)):d;
const GOODS=[
 {id:'wood',name:'云木',art:'voyage-supply5',price:3},{id:'ore',name:'星晶',art:'voyage-supply4',price:4},
 {id:'fruit',name:'星果',art:'voyage-supply7',price:3},{id:'kits',name:'补缀箱',art:'voyage-supply1',price:9},
 {id:'lenses',name:'透镜',art:'voyage-supply6',price:10},{id:'rations',name:'云粮',art:'voyage-supply0',price:8}
], GOODS_BY=Object.fromEntries(GOODS.map((x,i)=>[x.id,{...x,index:i}]));
const WEATHER=[
 {name:'晴朗',yield:[4,4,4],fuel:1,price:0},{name:'潮雾',yield:[3,4,5],fuel:1,price:1},
 {name:'雪风',yield:[4,3,4],fuel:2,price:1},{name:'星潮',yield:[5,5,3],fuel:1,price:-1},
 {name:'雷雨',yield:[3,3,4],fuel:2,price:1}
];
const RECIPES=[{id:'kits',name:'补缀组装台',input:[2,1,0],out:2},{id:'lenses',name:'星晶研磨台',input:[1,2,0],out:2},{id:'rations',name:'云粮烘制台',input:[1,0,2],out:2}];
const SCENARIOS=V.ROUTES.map((q,i)=>({id:q.id,name:['晨岛粮秣','云峡修造','霜海冬储','遗迹测绘','珊礁补给','蚀星旗舰'][i],art:q.art,desc:['新手补给计划','高风航段，保留燃料','寒潮下的库存调拨','高价值透镜订单','交错目的地','终极全链履约'][i],index:i}));
const SCENARIO=Object.fromEntries(SCENARIOS.map(x=>[x.id,x])),MODES={casual:{name:'新手工署',actions:5,target:6,cash:10,bonus:0,reserve:0},normal:{name:'标准工署',actions:4,target:7,cash:25,bonus:1,reserve:0},expert:{name:'大师工署',actions:4,target:8,cash:35,bonus:3,reserve:2}};
const DAYS=8,MAX_LOG=100,MAX_STOCK=26;
function recipe(k){return RECIPES.find(r=>r.id===k)}
function capacity(s){return s.stock.reduce((a,b)=>a+b,0)}
function canAdd(s,n){return capacity(s)+n<=MAX_STOCK}
function weather(s){return WEATHER[s.plan.weather[s.day-1]]}
function plan(seed,rid){
 let q=SCENARIO[rid],r=R(H(seed+':port:'+rid)),primary=[],optional=[],weather=[],witness=[];
 for(let d=1;d<=DAYS;d++){
  let w=Math.floor(r()*WEATHER.length);weather.push(w);
  const id=RECIPES[(Math.floor(r()*3)+q.index+d)%3].id,ship=(d+q.index)%3,early=d>1&&r()<.7;
  let pay=15+q.index*2+Math.floor(r()*4),order={id:'p'+d,good:id,n:2,dest:ship,open:early?d-1:d,deadline:d,pay,primary:true};
  primary.push(order);let other=GOODS[Math.floor(r()*3)].id;
  if(d%2===0||q.index>=4){optional.push({id:'b'+d,good:other,n:2+(q.index>=3?1:0),dest:(ship+1)%3,open:d,deadline:Math.min(DAYS,d+1),pay:8+q.index*2,primary:false})}
  let rec=recipe(id),required=rec.input.map((n,i)=>n>0?i:-1).filter(i=>i>=0);
  // Witness: collect both inputs, transform and dispatch, each in one available action.
  witness.push([...required.map(i=>['gather',i]),['make',id],['ship',order.id],['end']]);
 }
 return {primary,optional,orders:[...primary,...optional],weather,productionTemplate:witness}
}
function spec(x){return obj(x)&&own(SCENARIO,x.scenario)&&own(MODES,x.mode)&&Number.isSafeInteger(x.seed)&&x.seed>=0&&x.seed<=0xffffffff?{scenario:x.scenario,mode:x.mode,seed:x.seed}:null}
function initialize(raw){
 let s=spec(raw);if(!s)return null;return {spec:s,plan:plan(s.seed,s.scenario),day:1,phase:'work',moves:MODES[s.mode].actions,stock:[1,1,1,0,0,0],cash:24,rep:0,fuel:12,delivered:[],missed:[],optional:0,notes:[],spent:0,earned:0,recycled:0,score:0,won:false,peak:3};
}
function note(s,t){s.notes.push(t);if(s.notes.length>6)s.notes.shift()}
function available(s){return s.plan.orders.filter(o=>o.open<=s.day&&s.day<=o.deadline&&!s.delivered.includes(o.id)&&!s.missed.includes(o.id))}
function price(s,k){let a=GOODS_BY[k];return a?Math.max(1,a.price+weather(s).price):0}
function result(s){let m=MODES[s.spec.mode],main=s.delivered.filter(k=>k.startsWith('p')).length;return {main,optional:s.optional,cash:s.cash,fuel:s.fuel,reputation:s.rep,won:main>=m.target&&s.cash>=m.cash&&s.optional>=m.bonus&&s.fuel>=m.reserve,score:Math.max(0,main*110+s.optional*65+s.cash*2+s.rep*12+s.fuel*3-s.missed.filter(k=>k.startsWith('p')).length*25-s.recycled*2)}}
function consume(s){s.moves--;s.peak=Math.max(s.peak,capacity(s))}
function end(s){
 for(let o of s.plan.orders.filter(o=>o.deadline===s.day&&!s.delivered.includes(o.id)&&!s.missed.includes(o.id))){s.missed.push(o.id);if(o.primary){s.rep=Math.max(0,s.rep-1);note(s,'未及时发送：'+o.id)}}
 // Harvest surplus fruit spoils a little; keep processed food stable.
 if(s.stock[2]>4){s.stock[2]--;note(s,'星果久存，损耗 1')}
 if(s.day===DAYS){let r=result(s);s.phase=r.won?'won':'lost';s.won=r.won;s.score=r.score;return true}
 s.day++;s.moves=MODES[s.spec.mode].actions;return true
}
function apply(s,a){
 if(s.phase!=='work'||!Array.isArray(a)||a.length<1||a.length>2)return false;let [op,k]=a;
 if(op==='end'&&a.length===1)return end(s);if(s.moves<=0||a.length!==2)return false;
 if(op==='gather'&&Number.isInteger(k)&&k>=0&&k<3){let n=Math.min(weather(s).yield[k],MAX_STOCK-capacity(s));if(n<=0)return false;s.stock[k]+=n;consume(s);note(s,GOODS[k].name+' +'+n);return true}
 if(op==='make'&&recipe(k)){let r=recipe(k),ix=GOODS_BY[k].index;if(r.input.some((n,i)=>s.stock[i]<n)||capacity(s)-r.input.reduce((a,b)=>a+b,0)+r.out>MAX_STOCK)return false;for(let i=0;i<3;i++)s.stock[i]-=r.input[i];s.stock[ix]+=r.out;consume(s);note(s,GOODS[ix].name+' +'+r.out);return true}
 if(op==='buy'&&own(GOODS_BY,k)){let p=price(s,k)*2,ix=GOODS_BY[k].index;if(s.cash<p||!canAdd(s,2))return false;s.cash-=p;s.spent+=p;s.stock[ix]+=2;consume(s);return true}
 if(op==='sell'&&own(GOODS_BY,k)){let ix=GOODS_BY[k].index,p=Math.max(1,price(s,k)-2);if(s.stock[ix]<2)return false;s.stock[ix]-=2;s.cash+=p*2;s.earned+=p*2;consume(s);return true}
 if(op==='recycle'&&own(GOODS_BY,k)){let ix=GOODS_BY[k].index;if(!s.stock[ix])return false;let count=Math.min(3,s.stock[ix]);s.stock[ix]-=count;s.recycled+=count;consume(s);return true}
 if(op==='fuel'&&k===0){if(s.cash<5||s.fuel>10)return false;s.cash-=5;s.spent+=5;s.fuel+=4;consume(s);return true}
 if(op==='ship'){let o=available(s).find(o=>o.id===k),ix=o&&GOODS_BY[o.good].index,cost=weather(s).fuel+(o?.dest===2?1:0);if(!o||s.stock[ix]<o.n||s.fuel<cost)return false;s.fuel-=cost;s.stock[ix]-=o.n;s.cash+=o.pay;s.earned+=o.pay;s.rep+=o.primary?2:1;s.delivered.push(o.id);if(!o.primary)s.optional++;consume(s);note(s,'已发运 '+o.id+'，星币 +'+o.pay);return true}
 return false
}
function replay(run){if(!obj(run)||!Array.isArray(run.log)||run.log.length>MAX_LOG)return null;let s=initialize(run.spec);if(!s)return null;for(let a of run.log)if(!apply(s,a))return null;return s}
function normalize(raw){
 let r={serial:0,points:0,history:[],records:Object.fromEntries(SCENARIOS.map(q=>[q.id,Object.fromEntries(Object.keys(MODES).map(k=>[k,{best:0,stars:0,wins:0}]))])),active:null};
 if(!obj(raw))return r;r.serial=integer(raw.serial,0,999999);r.points=integer(raw.points,0,99999);
 for(let q of SCENARIOS)for(let k of Object.keys(MODES)){let v=raw.records?.[q.id]?.[k];r.records[q.id][k]={best:integer(v?.best,0,9999999),stars:integer(v?.stars,0,3),wins:integer(v?.wins,0,9999)}}
 if(Array.isArray(raw.history))r.history=raw.history.filter(h=>obj(h)&&own(SCENARIO,h.scenario)&&own(MODES,h.mode)).slice(0,12).map(h=>({scenario:h.scenario,mode:h.mode,score:integer(h.score,0,9999999),won:h.won===true,main:integer(h.main,0,8),optional:integer(h.optional,0,8),stars:integer(h.stars,0,3)}));
 if(obj(raw.active)&&raw.active.id===r.serial&&r.serial>0){let s=replay(raw.active);if(s?.phase==='work')r.active={id:r.serial,spec:s.spec,log:raw.active.log.map(a=>a.slice())}}
 return r
}
function init(record){record.starharbor=normalize(record.starharbor);return record}
function unlock(r,id){let q=SCENARIO[id];return !!q&&(q.index===0||Object.values(r.records[SCENARIOS[q.index-1].id]).some(m=>m.wins>0))}
function begin(record,scenario,mode,seed){let r=record.starharbor;if(r.active||!unlock(r,scenario)||!own(MODES,mode))return false;let s=spec({scenario,mode,seed:seed===undefined?H('starharbor:'+r.serial+':'+scenario+':'+mode):seed});if(!s)return false;r.serial++;r.active={id:r.serial,spec:s,log:[]};return true}
function settle(record,s,abandon=false){let r=record.starharbor,x=result(s);if(abandon)x.won=false;let n=x.won?1+(x.main===8?1:0)+(x.optional>=MODES[s.spec.mode].bonus+1&&x.fuel>=3?1:0):0,row=r.records[s.spec.scenario][s.spec.mode];let rewards=0;if(x.won){row.wins=Math.min(9999,row.wins+1);rewards=3+Math.max(0,n-row.stars)*4;row.stars=Math.max(n,row.stars);r.points=Math.min(99999,r.points+rewards)}row.best=Math.max(row.best,x.score);let h={scenario:s.spec.scenario,mode:s.spec.mode,won:x.won,score:x.score,main:x.main,optional:x.optional,stars:n};r.history.unshift(h);r.history=r.history.slice(0,12);r.active=null;return {...h,points:rewards,cash:x.cash,fuel:x.fuel}}
function action(record,a){let r=record.starharbor;if(!r.active||r.active.log.length>=MAX_LOG)return null;let s=replay(r.active);if(!s||!apply(s,a))return null;r.active.log.push(a.slice());if(s.phase!=='work')return {state:s,result:settle(record,s)};return {state:s,result:null}}
function abandon(record){let s=replay(record.starharbor.active);return s?settle(record,s,true):null}
g.StarHarbor={GOODS,GOODS_BY,WEATHER,RECIPES,SCENARIOS,SCENARIO,MODES,DAYS,MAX_LOG,MAX_STOCK,capacity,weather,plan,initialize,available,price,result,apply,replay,normalize,init,unlock,begin,action,abandon};
})(typeof window==='undefined'?globalThis:window);
