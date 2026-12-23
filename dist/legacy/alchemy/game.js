(() => {
'use strict';
const $=id=>document.getElementById(id), show=(id,on)=>$(id).classList.toggle('hidden',!on), game=new window.AlchemyEngine(), DATA=window.AlchemyEngine.DATA;
const ingredients=Object.fromEntries(DATA.ingredients.map(v=>[v.id,v])), recipes=Object.fromEntries(DATA.recipes.map(v=>[v.id,v])), patrons=Object.fromEntries(DATA.patrons.map(v=>[v.id,v])), perks=Object.fromEntries(DATA.perks.map(v=>[v.id,v]));
const money=n=>Math.floor(n).toLocaleString('zh-CN'), fmt=t=>{t=Math.max(0,Math.ceil(t));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}, sig=arr=>arr.slice().sort().join('|');
const sfx=n=>window.SFX?.play(n);
let previousPhase='',orderKey='',selectionKey='',perkKey='',focused=null,lastEvent=0,paused=false,last=performance.now(),lastRender=0,toastTimer=0,bubbleTimer=0,record={coins:0,combo:0,found:[]},lastPatronCount=0,previousOrderIds=new Set();
try{const r=JSON.parse(localStorage.getItem('midnight-elixirs-record-v1')||'{}');record={coins:Number(r.coins)||0,combo:Number(r.combo)||0,found:Array.isArray(r.found)?r.found.filter(id=>recipes[id]):[]};}catch{}
let nextDifficulty='normal',nextScenario=null,reported=false,pausedByArcade=false,pausedByVisibility=false;
const difficulties={casual:'休闲',normal:'标准',expert:'高手'};
function emit(type,data={}){if(window.parent!==window)window.parent.postMessage({type,game:'alchemy',...data},'*');}
window.addEventListener('message',e=>{
 if(e.source!==window.parent||window.parent===window)return;
 const m=e.data;if(!m||typeof m!=='object')return;
 if(m.type==='arcade:config'){
   if(Object.hasOwn(difficulties,m.difficulty))nextDifficulty=m.difficulty;
   if('scenario' in m){const stage=Math.floor(Number(m.scenario?.stage));nextScenario=stage>=1&&stage<=6?{stage,goal:Number(m.scenario.goal)||[550,850,1050,1400,1700,2000][stage-1]}:null;game.setScenario(nextScenario)}
   $('difficultyNote').textContent='当前难度 · '+difficulties[nextDifficulty]+(nextScenario?' · 远征第 '+nextScenario.stage+' 夜 · 目标 '+nextScenario.goal+' G':' · 六夜经营');
   if(typeof m.sound==='boolean'&&window.SFX&&window.SFX.enabled!==m.sound){window.SFX.toggle();audio();}
 }else if(m.type==='arcade:pause'&&game.state.phase==='playing'){if(!paused){pausedByArcade=true;pause()}else if(pausedByVisibility)pausedByArcade=true;}
 else if(m.type==='arcade:resume'&&pausedByArcade){if(paused)resume();pausedByArcade=false;}
});
function saveRecord(){try{localStorage.setItem('midnight-elixirs-record-v1',JSON.stringify(record))}catch{}}
function codex(){const list=$('recipeBook');list.innerHTML=DATA.recipes.map(r=>{const found=record.found.includes(r.id);return '<div class="recipe-entry'+(found?' found':'')+'"><span style="color:'+r.color+'">✦</span><div><b>'+(found?r.name:'尚未发现 · '+r.name)+'</b><small>第 '+r.night+' 夜 · '+r.price+'G'+(found?' · '+r.ingredients.map(id=>ingredients[id].name).join(' / '):' · 完成此订单解锁配方')+'</small></div></div>'}).join('');$('codexOpen').textContent='魔药图鉴 '+record.found.length+'/'+DATA.recipes.length; }
function best(){ $('menuBest').textContent=money(record.coins)+' G';$('menuCombo').textContent=record.combo;codex(); }best();
$('codexOpen').onclick=()=>{codex();show('codex',true)};$('codexClose').onclick=()=>show('codex',false);
function audio(){const on=window.SFX?.enabled!==false;$('menuSound').textContent=on?'♪ 音效开启':'♪ 音效关闭';$('sound').textContent=on?'♪':'×';$('menuSound').setAttribute('aria-pressed',String(on));$('sound').setAttribute('aria-pressed',String(on));}
function toggleSound(){window.SFX?.toggle();audio();}
$('menuSound').onclick=toggleSound;$('sound').onclick=toggleSound;audio();
function tell(msg,type=''){const el=$('toast');el.textContent=msg;el.className='toast show '+type;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.className='toast';},1800);}
function animateBrew(type,msg){const stage=$('brewFeedback').parentElement;stage.classList.remove('success','error');void stage.offsetWidth;stage.classList.add(type);$('brewFeedback').textContent=msg;clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>{stage.classList.remove('success','error');$('brewFeedback').textContent='准备调配';},900);}
function floating(msg,kind,anchor){
 const layer=$('floating'),r=anchor?.getBoundingClientRect?.()||$('coins').getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.35;
 const el=document.createElement('div');el.className='float-msg '+(kind||'');el.textContent=msg;el.style.left=Math.max(10,x-34)+'px';el.style.top=Math.max(30,y)+'px';layer.appendChild(el);setTimeout(()=>el.remove(),950);
 if(kind!=='error')for(let i=0;i<13;i++){const p=document.createElement('span'),a=i/13*Math.PI*2,n=35+Math.random()*65;p.className='spark';p.style.left=x+'px';p.style.top=y+'px';p.style.setProperty('--sx',Math.cos(a)*n+'px');p.style.setProperty('--sy',Math.sin(a)*n+'px');layer.appendChild(p);setTimeout(()=>p.remove(),750);}
}
function art(item,extra=''){
 return '<span class="item-art '+extra+'" aria-label="'+item.name+'" title="'+item.name+'" style="--item-x:'+(item.index%4)*100/3+'%;--item-y:'+Math.floor(item.index/4)*100+'%;--item-color:'+item.color+'"></span>';
}
function buildIngredients(){
 const root=$('ingredients');root.innerHTML='';
 DATA.ingredients.forEach((i,index)=>{const b=document.createElement('button');b.type='button';b.className='ingredient';b.id='ingredient-'+i.id;b.setAttribute('aria-label','加入'+i.name+'，快捷键'+(index+1));b.innerHTML='<span class="ingredient-key">'+(index+1)+'</span>'+art(i)+'<span class="ingredient-name">'+i.name+'</span><span class="ingredient-dot" style="--item-color:'+i.color+'"></span>';b.onclick=()=>act('add',i.id);root.appendChild(b);});
}
buildIngredients();
function start(){window.SFX?.init();pausedByArcade=false;pausedByVisibility=false;reported=false;paused=false;focused=null;previousOrderIds=new Set();lastPatronCount=0;orderKey='';selectionKey=null;perkKey=null;previousPhase='';game.setDifficulty(nextDifficulty);game.setScenario(nextScenario);game.start();emit('arcade:start');last=performance.now();render(true);sfx('select');}
function title(){pausedByArcade=false;pausedByVisibility=false;paused=false;focused=null;game.reset();previousPhase='';orderKey='';selectionKey=null;render(true);best();}
function pause(origin){if(game.state.phase!=='playing'||paused)return;paused=true;pausedByVisibility=origin==='visibility';show('pauseOverlay',true);}
function resume(){if(!paused)return;pausedByArcade=false;pausedByVisibility=false;paused=false;show('pauseOverlay',false);last=performance.now();}
$('start').onclick=start;$('again').onclick=start;$('restart').onclick=start;$('quit').onclick=title;$('back').onclick=title;$('pause').onclick=pause;$('resume').onclick=resume;
$('settle').onclick=()=>{if(paused){paused=false;game.settle();handleEvent();render(true)}};$('finishNight').onclick=()=>{if(game.state.phase==='intermission'){game.settle();handleEvent();render(true)}};$('undo').onclick=()=>act('undo');$('clear').onclick=()=>act('clear');$('brew').onclick=()=>act('brew');$('freeze').onclick=()=>act('cast');$('stabilize').onclick=()=>act('stabilize');
function act(action,arg){
 if(paused||game.state.phase!=='playing')return;
 if(action==='add')game.add(arg);
 else if(action==='undo')game.undo();
 else if(action==='remove')game.removeAt(arg);
 else if(action==='clear')game.clear();
 else if(action==='brew'){if(game.state.selected.length>=2)sfx('brew');game.brew();}
 else if(action==='cast')game.cast();else if(action==='stabilize')game.stabilize(focused);
 handleEvent();
 render();
}
function handleEvent(){
 const e=game.state.lastEvent;if(!e||lastEvent===e.seq)return;lastEvent=e.seq;
 switch(e.type){
 case 'selected':sfx('add');break;
 case 'cleared':sfx('undo');break;
 case 'served':{
   const card=$('card-'+e.orderId);
   sfx('serve');floating('+'+e.amount+' G'+(e.combo>=4?' · '+e.combo+' 连击':''),'',card);
   animateBrew('success',e.commissionBonus?'✦ 委托完成！':'✦ 完美调配！');tell(e.message,'success');if(e.commissionBonus)sfx('upgrade');if(focused===e.orderId)focused=null;break;
 }
 case 'wrong':sfx('error');animateBrew('error','💨 调配失败！');floating('配方错误','error',$('brew'));tell(e.message,'error');break;
 case 'stabilize':tell(e.message,'success');sfx('select');break;
 case 'expired':sfx('error');tell(e.message,'error');floating('信誉 −'+e.count,'error',$('hearts'));if(e.orderIds?.includes(focused))focused=null;break;
 case 'freeze':sfx('freeze');tell(e.message,'success');break;
 case 'full':case 'need':case 'wait':sfx('error');tell(e.message,'error');break;
 case 'start':tell(e.message);sfx('arrive');break;
 case 'investment':case 'perk':sfx('upgrade');tell(e.message,'success');break;
 case 'won':sfx('win');break;
 case 'lost':sfx('lose');break;
 }
}
function renderOrders(s,force){
 const key=s.orders.map(o=>o.id).join(',')+'-'+s.maxOrders;
 const selected=s.selected,selectedCounts=selected.reduce((a,b)=>(a[b]=(a[b]||0)+1,a),{});
 if(force||orderKey!==key){
   const old=lastPatronCount;lastPatronCount=s.orders.length;orderKey=key;
   if(focused&&!s.orders.some(o=>o.id===focused))focused=null;
   $('orders').innerHTML='';
   for(const o of s.orders){
     const rec=recipes[o.recipeId],pat=patrons[o.patronId],card=document.createElement('button');
     card.type='button';card.id='card-'+o.id;card.className='order-card'+(o.bonus?' vip':'')+(o.rush?' rush-order':'')+(!previousOrderIds.has(o.id)?' arriving':'');card.setAttribute('aria-label',pat.name+'，'+rec.name+'，材料 '+rec.ingredients.map(id=>ingredients[id].name).join('、'));
     const face=pat.index>=0?'<span class="portrait" aria-label="'+pat.name+'" style="--face-x:'+(pat.index%3)*50+'%;--face-y:'+Math.floor(pat.index/3)*100+'%"></span>':'<span class="portrait special-face" aria-label="'+pat.name+'">'+pat.emoji+'</span>';
     card.innerHTML='<div class="order-top">'+face+'<div class="order-top-text"><div class="customer-name">'+pat.name+'</div><div class="recipe-name"><i style="width:7px;height:7px;flex-shrink:0;border-radius:50%;background:'+rec.color+'"></i>'+rec.name+(o.rush?' <span class="vip-chip rush-chip">急件</span>':o.bonus?' <span class="vip-chip">加赏</span>':'')+'</div></div><div class="order-price">'+(rec.price+o.bonus)+' <small>G</small></div></div><div class="order-recipe">'+rec.ingredients.map((id,i)=>'<div class="recipe-item" id="recipe-'+o.id+'-'+i+'">'+art(ingredients[id])+'<span>'+ingredients[id].name+'</span></div>').join('')+'</div><div class="patience-label"><span>剩余耐心</span><span id="time-'+o.id+'"></span></div><div class="patience"><i id="bar-'+o.id+'"></i></div>';
     card.onclick=()=>{focused=focused===o.id?null:o.id;render();};
     $('orders').appendChild(card);
   }
   for(let i=s.orders.length;i<4;i++){const e=document.createElement('div');e.className='empty-order';e.innerHTML='<span>'+(i<s.maxOrders?'☾':'✧')+'</span><small>'+(i<s.maxOrders?'等待新客人':'下一夜开放')+'</small>';$('orders').appendChild(e);}
   previousOrderIds=new Set(s.orders.map(o=>o.id));if(s.orders.length>old&&previousPhase==='playing'&&!force)sfx('arrive');
 }
 $('orderCount').textContent=s.orders.length+'/'+s.maxOrders;
 let focusOrder=s.orders.find(o=>o.id===focused),guide=focusOrder?recipes[focusOrder.recipeId]:null;
 for(const order of s.orders){
   const card=$('card-'+order.id);if(!card)continue;
   const rec=recipes[order.recipeId],ratio=Math.max(0,order.remaining/order.maxPatience),exact=sig(selected)===sig(rec.ingredients);
   card.classList.toggle('commission-order',!s.commission.done&&rec.ingredients.includes(s.commission.ingredient));card.classList.toggle('ready',exact);card.classList.toggle('urgent',ratio<.25&&s.frozen<=0);card.classList.toggle('selected',order.id===focused);card.classList.toggle('stabilized',!!order.stabilized);
   $('time-'+order.id).textContent=s.frozen>0?'❄ '+Math.ceil(order.remaining)+'s':Math.ceil(order.remaining)+'s';$('bar-'+order.id).style.width=100*ratio+'%';
   const counts={...selectedCounts};rec.ingredients.forEach((id,i)=>{const used=(counts[id]||0)>0;$('recipe-'+order.id+'-'+i).classList.toggle('picked',used);if(used)counts[id]--;});
 }
 for(const i of DATA.ingredients){const b=$('ingredient-'+i.id);b.setAttribute('aria-pressed',String(selected.includes(i.id)));b.classList.toggle('selected-ingredient',selected.includes(i.id));b.classList.toggle('highlight',!!guide&&guide.ingredients.filter(x=>x===i.id).length>(selectedCounts[i.id]||0));}
}
function renderSlots(s){
 const key=s.selected.join(',');if(selectionKey===key&&$('slots').children.length===s.maxSlots)return;
 selectionKey=key;$('slots').innerHTML='';$('slots').style.gridTemplateColumns='repeat('+s.maxSlots+',minmax(0,1fr))';
 for(let i=0;i<s.maxSlots;i++){
   const id=s.selected[i],slot=document.createElement('button');slot.type='button';slot.className='slot'+(id?' filled':'');slot.innerHTML=id?art(ingredients[id]):'＋';slot.disabled=!id;slot.setAttribute('aria-label',id?'取出 '+ingredients[id].name:'空材料槽');
   // Each slot removes its own ingredient, preserving other selections.
   slot.onclick=()=>act('remove',i);$('slots').appendChild(slot);
 }
}
function renderPerks(s){const key=s.perks.join(',');if(perkKey===key)return;perkKey=key;$('perkList').innerHTML=s.perks.map(id=>'<span class="perk-pill" title="'+perks[id].description+'">'+perks[id].emoji+' '+perks[id].name+'</span>').join('');}
function showShop(s){$('shopMoney').textContent=s.moonstones+' 月石';$('shopCards').innerHTML='';for(const u of DATA.investments){let lv=s.shop[u.id]||0;const b=document.createElement('button');b.type='button';b.className='shop-card';b.disabled=lv>=u.max||s.moonstones<u.cost;b.innerHTML='<span>'+u.emoji+'</span><div><strong>'+u.name+' Lv.'+lv+'</strong><small>'+u.desc+'</small></div><b>'+(lv>=u.max?'满级':u.cost+'✦')+'</b>';b.onclick=()=>{if(game.invest(u.id)){handleEvent();showShop(s)}};$('shopCards').appendChild(b)}}
function phaseChange(s){
 const phase=s.phase;
 show('menu',phase==='menu');show('play',phase!=='menu');show('pauseOverlay',paused);show('intermission',phase==='intermission');show('result',phase==='won'||phase==='lost');
 if(phase==='intermission'){
   const r=s.nightResult; $('nightTitle').textContent='第 '+s.night+' 夜 · 打烊';
   $('nightSummary').textContent='本夜营收 '+money(r.revenue)+' / '+r.goal+' G · 完成 '+r.served+' 单'+(r.metGoal?' · 达标奖金 +'+r.bonus+' G':' · 下一夜再努力')+(r.commissionComplete?' · 月夜委托已完成':' · 月夜委托未完成')+'。';
   showShop(s);$('perkCards').innerHTML='';
   for(const p of s.choices){
     const el=document.createElement('button');el.type='button';el.className='perk-card';el.innerHTML='<span class="perk-icon" style="color:'+p.color+'">'+p.emoji+'</span><strong>'+p.name+'</strong><span>'+p.description+'</span>';
     el.onclick=()=>{if(game.choosePerk(p.id)){focused=null;orderKey='';handleEvent();render(true);last=performance.now();}};$('perkCards').appendChild(el);
   }
 }else if(phase==='won'||phase==='lost'){
   const isRecord=!nextScenario&&(s.coins>record.coins||s.bestCombo>record.combo);
   if(!reported){reported=true;emit('arcade:result',{score:Math.max(0,Math.floor(s.coins)),campaignQualified:!nextScenario||s.campaignQualified,contractState:{recipes:s.foundRecipes.length,commissions:s.commissions},reason:nextScenario&&!s.campaignQualified?(s.settled?'提前打烊，不计远征通关':s.hearts<=0?'信誉耗尽，未完成当夜营业':'需完整营业、达到营收和订单目标'):undefined,stats:[['完成订单',String(s.served)],['最高连击',String(s.bestCombo)],['完整夜晚',String(s.nightComplete)+'/'+s.totalNights],['月夜委托',String(s.commissions)+'/'+s.totalNights],['急件完成',String(s.rushed)]]});}
   $('resultExtra').textContent='月夜委托 '+s.commissions+'/'+s.totalNights+' · 急件交付 '+s.rushed+' 单 · 发现配方 '+s.foundRecipes.length+' 种';
   if(!nextScenario){record.coins=Math.max(record.coins,s.coins);record.combo=Math.max(record.combo,s.bestCombo);saveRecord();}
   $('resultOverline').textContent=phase==='won'?(s.settled?'提前结算':nextScenario&&!s.campaignQualified?'远征未完成':s.nightComplete>=s.totalNights?'营业圆满结束':'已结算'):'今夜暂时打烊';$('resultTitle').textContent=phase==='won'?(nextScenario?(s.campaignQualified?'远征成功！':'远征结束'):s.nightComplete>=s.totalNights&&s.nightHistory.every(r=>r.metGoal)?'传奇炼金师！':'平安打烊！'):'小店关门了';$('resultText').textContent=phase==='won'?(nextScenario?(s.campaignQualified?'达成营收目标，回到游乐场领取远征奖励。':'需完整营业并达到营收与订单目标，继续磨练吧！'):'月亮落下，你的魔药小铺已赢得小镇的口碑。'):'客人有些失望，但是明晚的月光仍然会亮起。';
   $('finalCoins').textContent=money(s.coins)+' G';$('finalServed').textContent=s.served;$('finalCombo').textContent=s.bestCombo;$('finalNight').textContent=s.night;show('recordNotice',isRecord);best();
 }
 previousPhase=phase;
}
function render(force=false){
 const s=game.state;$('play').classList.toggle('late-night',s.night>=3);$('stabilize').hidden=s.night<3;$('stabilize').disabled=!game.canStabilize(focused);if(s.foundRecipes.some(id=>!record.found.includes(id))){record.found=[...new Set([...record.found,...s.foundRecipes])];saveRecord();}
 if(previousPhase!==s.phase||force)phaseChange(s);
 if(s.phase==='menu')return;
 $('night').textContent=s.night;$('nightTotal').textContent=s.totalNights===1?'远征夜':'共 '+s.totalNights+' 夜';$('nightEvent').textContent=s.event.name+' · '+s.event.desc;$('clock').textContent=fmt(s.time);$('timeBar').style.width=100*s.time/s.duration+'%';$('clock').style.color=s.time<12?'#ffa5b3':'';
 $('coins').innerHTML=money(s.coins)+' <small>G</small>';$('goalText').textContent=money(s.nightCoins)+'/'+s.goal+' G';$('goalOrders').textContent=s.requiredOrders?'完整营业 · 订单 '+s.nightServed+'/'+s.requiredOrders:'';$('goalBar').style.width=Math.min(100,s.nightCoins/s.goal*100)+'%';
 $('hearts').innerHTML=Array.from({length:s.maxHearts},(_,i)=>i<s.hearts?'♥':'<span class="empty">♥</span>').join('');$('hearts').setAttribute('aria-label',s.hearts+'/'+s.maxHearts+' 信誉');$('comboText').textContent=s.combo>=4?'✦ '+s.combo+' 连续订单':s.combo+' 连续订单';
 $('selectedCount').textContent=s.selected.length+' / '+s.maxSlots;$('undo').disabled=s.selected.length===0;$('clear').disabled=s.selected.length===0;$('brew').disabled=s.selected.length<2;
 $('powerText').textContent=s.frozen>0?'❄ '+Math.ceil(s.frozen)+'s':Math.floor(s.power)+'%';$('powerBar').style.width=(s.frozen>0?s.frozen/(s.perks.includes('winter')?9:6)*100:s.power)+'%';
 $('magicOrb').classList.toggle('ready',s.power>=100||s.frozen>0);$('freeze').disabled=s.power<100||s.frozen>0;$('powerHint').textContent=s.frozen>0?'客人的耐心已停止流逝！':s.power>=100?'魔法已准备好！按 F 冻结耐心 '+(s.perks.includes('winter')?9:6)+' 秒。':'完成订单充能；冻结耐心 '+(s.perks.includes('winter')?9:6)+' 秒。';
 const c=s.commission;
 $('commissionText').textContent=c.done?'✓ 月夜委托完成 · 奖金 +'+c.reward+' G':'月夜委托 · 含'+ingredients[c.ingredient].name+'的药剂 '+c.progress+'/'+c.target;
 $('commissionReward').textContent=c.done?'任务达成':'奖励 +'+c.reward+' G';$('commissionFill').style.width=(c.progress/c.target*100)+'%';
 $('commission').classList.toggle('complete',c.done);
 renderOrders(s,force);renderSlots(s);renderPerks(s);
 const matched=s.orders.find(o=>sig(s.selected)===sig(recipes[o.recipeId].ingredients));
 const prefix=s.orders.some(o=>{const remaining=recipes[o.recipeId].ingredients.slice();return s.selected.every(id=>{const i=remaining.indexOf(id);if(i<0)return false;remaining.splice(i,1);return true;});});
 $('hint').className='hint'+(matched?' match':s.selected.length&&!prefix?' warning':'');
 $('hint').textContent=matched?'✓ '+recipes[matched.recipeId].name+' · 可以交付！':!s.selected.length?'按客人的配方选材料':!prefix?'配方不匹配，可撤销或清空':s.selected.length===1?'再选一种材料':'继续加入材料完成配方';
}
window.addEventListener('keydown',e=>{
 const key=e.key.toLowerCase();if(e.repeat)return;
 if([' ','backspace','escape','enter'].includes(key))e.preventDefault();
 if(key==='escape'){if(paused)resume();else pause();return;}
 if(game.state.phase==='menu'&&key==='enter'){start();return;}
 if((game.state.phase==='won'||game.state.phase==='lost')&&key==='enter'){start();return;}
 if(paused||game.state.phase!=='playing')return;
 if(/^[1-8]$/.test(key))act('add',DATA.ingredients[+key-1].id);
 else if(key===' ')act('brew');else if(key==='backspace')act('undo');else if(key==='c')act('clear');else if(key==='f')act('cast');else if(key==='q')act('stabilize');
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause('visibility');});
function frame(now){let dt=Math.max(0,Math.min(.25,(now-last)/1000));last=now;
 if(game.state.phase==='playing'&&!paused){game.tick(dt);handleEvent();if(now-lastRender>75||previousPhase!==game.state.phase){render();lastRender=now;}}
 requestAnimationFrame(frame);
}
render(true);emit('arcade:ready',{best:Math.max(0,Math.floor(record.coins))});requestAnimationFrame(frame);
})();
