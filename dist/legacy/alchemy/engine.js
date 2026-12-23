/* Midnight Elixirs — independent, DOM-free arcade game simulation. */
(() => {
  "use strict";

  const ingredients = [
    { id: "berry", name: "绯红莓", emoji: "🍓", color: "#ff6f92", index: 0 },
    { id: "dew", name: "星露水", emoji: "💧", color: "#64d9ff", index: 1 },
    { id: "mint", name: "幽光薄荷", emoji: "🌿", color: "#7deeaf", index: 2 },
    { id: "star", name: "碎星晶", emoji: "⭐", color: "#ffd469", index: 3 },
    { id: "moon", name: "月光石", emoji: "🌙", color: "#bfb4ff", index: 4 },
    { id: "mushroom", name: "梦境菇", emoji: "🍄", color: "#c18afa", index: 5 },
    { id: "honey", name: "蜜金浆", emoji: "🍯", color: "#ffbc55", index: 6 },
    { id: "rose", name: "绮梦花瓣", emoji: "🌸", color: "#f5a8d3", index: 7 }
  ];

  const recipes = [
    { id: "ruby", name: "莓果星露", ingredients: ["berry", "dew"], price: 24, night: 1, color: "#ff6f9b" },
    { id: "breeze", name: "清风药剂", ingredients: ["mint", "dew"], price: 24, night: 1, color: "#63e5b4" },
    { id: "starlight", name: "星辉精酿", ingredients: ["star", "dew"], price: 28, night: 1, color: "#ffd469" },
    { id: "lullaby", name: "月下安眠", ingredients: ["moon", "mushroom"], price: 29, night: 1, color: "#b49eff" },
    { id: "nectar", name: "暖心蜜露", ingredients: ["honey", "berry"], price: 27, night: 1, color: "#ffae6b" },
    { id: "rosewater", name: "玫瑰魔咒", ingredients: ["rose", "moon"], price: 30, night: 1, color: "#f9a6d7" },
    { id: "aurora", name: "极光甘露", ingredients: ["dew", "mint", "star"], price: 39, night: 2, color: "#66f0df" },
    { id: "velvet", name: "丝绒梦饮", ingredients: ["moon", "mushroom", "rose"], price: 43, night: 2, color: "#c19cfd" },
    { id: "golden", name: "蜜金晨曦", ingredients: ["berry", "honey", "star"], price: 43, night: 2, color: "#ffcb79" },
    { id: "moss", name: "森林密语", ingredients: ["mushroom", "mint", "dew"], price: 38, night: 2, color: "#a3f191" },
    { id: "nebula", name: "星云奇迹", ingredients: ["star", "moon", "dew"], price: 48, night: 3, color: "#9dc5ff" },
    { id: "blossom", name: "绮梦繁花", ingredients: ["rose", "berry", "honey"], price: 46, night: 3, color: "#ff91cd" },
    { id: "phantom", name: "幻影微光", ingredients: ["mushroom", "star", "mint"], price: 48, night: 3, color: "#a3e8ad" },
    { id: "eclipse", name: "月蚀之宴", ingredients: ["moon", "berry", "rose"], price: 49, night: 3, color: "#dc90fa" },
    { id: "mist", name: "迷雾林泉", ingredients: ["dew","mushroom","mint","moon"], price: 63, night: 4, color: "#a4eebd" },
    { id: "opal", name: "蛋白石秘酿", ingredients: ["star","honey","dew","rose"], price: 65, night: 4, color: "#fbd5af" },
    { id: "dream", name: "梦旅琥珀", ingredients: ["honey","mushroom","moon"], price: 57, night: 4, color: "#efd5ff" },
    { id: "sun", name: "曙光金釜", ingredients: ["star","berry","mint","honey"], price: 66, night: 4, color: "#ffc878" },
    { id: "crown", name: "星冠佳酿", ingredients: ["moon","star","rose","dew"], price: 79, night: 5, color: "#daf5ff" },
    { id: "charmed", name: "千花灵露", ingredients: ["rose","berry","mint","dew"], price: 74, night: 5, color: "#ffb2d0" },
    { id: "truffle", name: "蜜晶松露", ingredients: ["honey","mushroom","berry","star"], price: 74, night: 5, color: "#e9c2ff" },
    { id: "silver", name: "银月薄雾", ingredients: ["moon","dew","mint"], price: 65, night: 5, color: "#d6e2ff" },
    { id: "royale", name: "满月星河", ingredients: ["moon","honey","dew","star"], price: 95, night: 6, color: "#ffe4a1" },
    { id: "seraph", name: "天穹之吻", ingredients: ["rose","star","mint","moon"], price: 92, night: 6, color: "#afa9ff" },
    { id: "solstice", name: "冬至雪晶", ingredients: ["mushroom","mint","honey","dew"], price: 87, night: 6, color: "#91f0ff" },
    { id: "eternity", name: "永恒梦境", ingredients: ["rose","mushroom","moon","honey"], price: 90, night: 6, color: "#ffb8e3" }
  ];

  const patrons = [
    { id: "knight", name: "橘猫骑士", index: 0, emoji: "🐱", description: "赶着参加下一场冒险。" },
    { id: "witch", name: "兔兔魔女", index: 1, emoji: "🐰", description: "今天的占卜似乎需要一点灵感。" },
    { id: "noble", name: "黑猫伯爵", index: 2, emoji: "🐈‍⬛", description: "对精致的魔药十分讲究。" },
    { id: "raccoon", name: "狸狸冒险家", index: 3, emoji: "🦝", description: "背包里总藏着稀奇古怪的宝物。" },
    { id: "owl", name: "猫头鹰学者", index: 4, emoji: "🦉", description: "打算再通宵读一本古老的书。" },
    { id: "fox", name: "狐狐公主", index: 5, emoji: "🦊", description: "偷偷从城堡溜出来寻找甜甜的魔药。" },
    { id: "moth", name: "月蛾信使", index: -1, emoji: "🦋", description: "从第四夜开始拜访，会留下金币小费。", night: 4, patience: -2, bonus: 6 },
    { id: "dragon", name: "幼龙商人", index: -1, emoji: "🐲", description: "携带珍稀金币，喜欢高阶魔药。", night: 4, patience: 2, bonus: 8 },
    { id: "unicorn", name: "银角幻兽", index: -1, emoji: "🦄", description: "皇室的访客，耐心很高。", night: 5, patience: 6, bonus: 12 },
    { id: "deer", name: "星鹿贤者", index: -1, emoji: "🦌", description: "庆典稀客，只出现在第六夜。", night: 6, patience: 4, bonus: 18 }
  ];

  const perks = [
    { id: "tip", name: "黄金茶杯", emoji: "🪙", description: "每份订单额外获得 8 枚金币。", color: "#ffd36d" },
    { id: "hourglass", name: "月砂沙漏", emoji: "⌛", description: "每位客人的耐心延长 5 秒。", color: "#b7a4ff" },
    { id: "heart", name: "温柔魔法", emoji: "💖", description: "口碑上限 +1，立刻恢复最多 2 颗心。", color: "#ff85b3" },
    { id: "spark", name: "星辉魔杖", emoji: "✨", description: "每次正确调配额外充能 10%，更快发动时间魔法。", color: "#78e5ff" },
    { id: "forager", name: "采药古谱", emoji: "📜", description: "委托药剂额外金币 +6，奖励更高。", color: "#9df5a7" },
    { id: "streak", name: "连击聆铃", emoji: "🔔", description: "连击每次多赚 2 G，上限提高至 32 G。", color: "#fff0a3" },
    { id: "lucky", name: "幸运月兔", emoji: "🍀", description: "每交付 6 单，恢复 1 点信誉。", color: "#72f5d8" },
    { id: "winter", name: "雪晶时钟", emoji: "❄️", description: "时间魔法从 6 秒延长至 9 秒。", color: "#a5d7ff" }
  ];

  for (const r of recipes) Object.freeze(r.ingredients);
  const investments=[
    {id:'ledger',name:'鎏金柜台',emoji:'🪙',cost:2,desc:'未来每单营收 +4 G',max:3},
    {id:'lamp',name:'暖光候客灯',emoji:'🏮',cost:2,desc:'客人初始耐心 +3 秒',max:3},
    {id:'cauldron',name:'银月坩埚',emoji:'⚗️',cost:3,desc:'每次调配额外充能 8%',max:2},
    {id:'bell',name:'迎宾铃铛',emoji:'🔔',cost:2,desc:'客流间隔缩短 8%',max:2}
  ];
  const DATA = Object.freeze({
    ingredients: Object.freeze(ingredients.map(Object.freeze)),
    recipes: Object.freeze(recipes.map(Object.freeze)),
    patrons: Object.freeze(patrons.map(Object.freeze)),
    perks: Object.freeze(perks.map(Object.freeze)), investments:Object.freeze(investments.map(Object.freeze))
  });

  const NIGHTS = [
    { duration: 60, goal: 180, cap: 3, interval: 4.5, patience: 25 },
    { duration: 70, goal: 320, cap: 4, interval: 3.9, patience: 22 },
    { duration: 80, goal: 470, cap: 4, interval: 3.3, patience: 19 },
    { duration: 80, goal: 610, cap: 4, interval: 3.2, patience: 21 },
    { duration: 85, goal: 800, cap: 4, interval: 3.0, patience: 20 },
    { duration: 90, goal: 1000, cap: 4, interval: 2.8, patience: 19 }
  ];
  const DIFFICULTIES = {
    casual: { hearts: 6, patience: 6, interval: 1.18, goal: .82, rush: .10 },
    normal: { hearts: 5, patience: 0, interval: 1, goal: 1, rush: .20 },
    expert: { hearts: 4, patience: -4, interval: .82, goal: 1.2, rush: .30 }
  };
  const COMMISSIONS = [
    { ingredient: "dew", target: 4, reward: 70 },
    { ingredient: "star", target: 5, reward: 100 },
    { ingredient: "honey", target: 5, reward: 130 },
    { ingredient: "mint", target: 6, reward: 165 },
    { ingredient: "rose", target: 6, reward: 200 },
    { ingredient: "star", target: 7, reward: 250 }
  ];
  const SCENARIO_ORDERS=[9,12,13,14,16,18];
  const EVENTS=[
    {name:'星露开张',desc:'星露药剂更常出现 · 顾客耐心 +4 秒',ingredient:'dew',patience:4,tip:0,goal:550},
    {name:'流星集市',desc:'快速来客 · 二阶配方丰收',interval:.75,tip:0,goal:850},
    {name:'蜜糖盛宴',desc:'蜜金药剂更常出现 · 每单赏 5 G',ingredient:'honey',tip:5,goal:1050},
    {name:'迷雾之夜',desc:'耐心减少 3 秒 · 四味秘酿解锁',patience:-3,tip:8,goal:1400},
    {name:'皇室巡礼',desc:'贵客加赏 · 急件概率增加',rush:.18,tip:12,goal:1700},
    {name:'满月庆典',desc:'混合配方 · 双重奖赏 · 快速来客',tip:17,interval:.85,goal:2000}
  ];
  const ingById = new Map(ingredients.map(item => [item.id, item]));
  const recipeById = new Map(recipes.map(item => [item.id, item]));
  const signature = list => list.slice().sort().join("|");
  const recipeSig = new Map(recipes.map(r => [r.id, signature(r.ingredients)]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  class AlchemyEngine {
    static DATA = DATA;
    constructor(rng = Math.random) {
      this._rng = typeof rng === "function" ? rng : Math.random;
      this._eventSeq = 0;
      this._orderSeq = 0;
      this._difficulty = 'normal';this._scenario=null;
      this.reset();
    }
    get data() { return DATA; }
    setDifficulty(id) {
      if (Object.hasOwn(DIFFICULTIES,id)) this._difficulty=id;
    }
    setScenario(data){const stage=Math.floor(Number(data?.stage));this._scenario=stage>=1&&stage<=6?{stage,goal:Number(data.goal)>0?Math.floor(Number(data.goal)):EVENTS[stage-1].goal}:null;}
    _eventCfg(night){return EVENTS[night-1];}
    _cfg(night) {
      const base=NIGHTS[night-1],diff=DIFFICULTIES[this.state?.difficulty||this._difficulty];
      const event=this._eventCfg(night),shop=this.state?.shop||{};
      return {...base,patience:base.patience+diff.patience+(event.patience||0),interval:base.interval*diff.interval*(event.interval||1)*Math.pow(.92,shop.bell||0),
        goal:this._scenario?.stage===night?this._scenario.goal:Math.round(base.goal*diff.goal),rush:Math.min(.6,diff.rush+(event.rush||0)),tip:event.tip||0};
    }
    _event(type, message, fields = {}) {
      this.state.lastEvent = { type, message, ...fields, seq: ++this._eventSeq };
      return this.state.lastEvent;
    }
    _pick(items) {
      if (!items.length) return undefined;
      const rand = clamp(this._rng(), 0, 0.9999999999);
      return items[Math.floor(rand * items.length)];
    }
    _has(id) { return this.state.perks.includes(id); }
    reset() {
      this._spawnIn = 0;
      const diff=DIFFICULTIES[this._difficulty];
      this.state = {
        difficulty: this._difficulty,
        night: 1, phase: "menu", time: 0, duration: NIGHTS[0].duration,
        coins: 0, nightCoins: 0, goal: Math.round(NIGHTS[0].goal*diff.goal),
        served: 0, nightServed: 0, hearts: diff.hearts, maxHearts: diff.hearts,
        combo: 0, bestCombo: 0, power: 0, frozen: 0,
        orders: [], selected: [], perks: [], choices: [],
        lastEvent: null, nightResult: null, nightHistory: [],
        missed: 0, wrong: 0, missedTonight: 0, maxOrders: NIGHTS[0].cap,
        nightComplete: 0, totalNights:this._scenario?1:6, startNight:this._scenario?.stage||1, maxSlots:3, moonstones:0, shop:{}, foundRecipes:[], event:EVENTS[0], commission: {...COMMISSIONS[0],progress:0,done:false}, commissions:0, rushed:0, campaignQualified:false, settled:false,stabilized:0
      };
      this._event("reset", "欢迎来到喵术炼金铺！");
      return this.state;
    }
    start() {
      this.reset();
      return this._beginNight(this._scenario?.stage||1);
    }
    _beginNight(night) {
      const s = this.state;
      const cfg = this._cfg(night);
      s.night = night; s.phase = "playing"; s.time = cfg.duration; s.duration = cfg.duration;
      s.goal = cfg.goal;s.requiredOrders=this._scenario?SCENARIO_ORDERS[night-1]:0; s.nightCoins = 0; s.nightServed = 0; s.missedTonight = 0;
      s.combo = 0; s.frozen = 0; s.orders = []; s.selected = []; s.choices = []; s.nightResult = null;
      s.commission={...COMMISSIONS[night-1],progress:0,done:false};
      s.maxOrders = cfg.cap;s.event=this._eventCfg(night);s.maxSlots=night>=4?4:3;
      this._spawnIn = cfg.interval;
      this._spawn();
      this._spawn();
      this._event("start", "第 " + night + " 个魔法之夜，营业开始！", { night });
      return s;
    }
    _spawn() {
      const s = this.state;
      const cfg = this._cfg(s.night);
      if (s.phase !== "playing" || s.orders.length >= cfg.cap || s.time <= 1) return null;
      let pool = recipes.filter(r => r.night === s.night || (s.night >= 3 && r.night === s.night-1));
      if(s.night===6)pool=recipes.filter(r=>r.night>=3);
      const featured=pool.filter(r=>s.event.ingredient&&r.ingredients.includes(s.event.ingredient));
      if(featured.length&&this._rng()<.60)pool=featured;
      if (s.night === 1 && s.nightServed < 2) pool = pool.slice(0, 3);
      // Variety first. Identical recipes remain legal and are resolved by urgency.
      const unused = pool.filter(r => !s.orders.some(o => o.recipeId === r.id));
      const recipe = this._pick(unused.length ? unused : pool);
      const eligible=patrons.filter(p=>!p.night||p.night<=s.night);
      const available = eligible.filter(p => !s.orders.some(o => o.patronId === p.id));
      const patron = this._pick(available.length ? available : eligible);
      if (!recipe || !patron) return null;
      const variance = Math.floor(this._rng() * 5) - 2;
      const modifier = patron.id === "knight" ? -3 : patron.id === "owl" ? 3 : patron.patience||0;
      const rush = s.nightServed>=2 && this._rng()<cfg.rush;
      const basePatience=cfg.patience+variance+modifier;
      const maxPatience = Math.max(8,Math.round(basePatience*(rush?.68:1))) + (this._has("hourglass") ? 5 : 0)+(s.shop.lamp||0)*3;
      const bonus = (rush ? 15+s.night*3 : this._rng() < (s.night >= 3 ? 0.28 : 0.18) ? 8 + s.night * 2 : 0)+(patron.bonus||0);
      const order = {
        id: "order-" + (++this._orderSeq), recipeId: recipe.id, patronId: patron.id,
        remaining: maxPatience, maxPatience, bonus, rush,stabilized:false
      };
      s.orders.push(order);
      return order;
    }
    _closeNight() {
      const s = this.state;
      const metGoal = s.nightCoins >= s.goal;
      const completeOrders=!this._scenario||s.nightServed>=SCENARIO_ORDERS[s.night-1];
      s.campaignQualified=!!this._scenario&&metGoal&&completeOrders&&s.hearts>0;
      const bonus = metGoal ? 25 + 15 * s.night : 0;
      s.coins += bonus;
      s.nightResult = Object.freeze({
        night: s.night, metGoal, completeOrders, revenue: s.nightCoins, goal: s.goal,
        bonus, served: s.nightServed, missed: s.missedTonight, commissionComplete: s.commission.done
      });
      s.nightHistory.push(s.nightResult);
      s.nightComplete++;s.moonstones+=metGoal?3:1;if(s.commission.done)s.moonstones+=2;
      s.orders = []; s.selected = []; s.time = 0; s.frozen = 0;
      if (this._scenario || s.night === NIGHTS.length) {
        s.phase = "won";
        this._event("won", "魔法营业圆满结束！", {
          ...s.nightResult, coins: s.coins, totalServed: s.served
        });
      } else {
        s.phase = "intermission";
        const remaining = perks.filter(p => !s.perks.includes(p.id));
        s.choices=[];const choices=remaining.slice();while(s.choices.length<4&&choices.length){const choice=this._pick(choices);s.choices.push(choice);choices.splice(choices.indexOf(choice),1)}
        this._event("intermission", metGoal ? "达成营收目标！" : "今晚辛苦啦，明夜继续！", {
          ...s.nightResult
        });
      }
    }
    _lose() {
      const s = this.state;
      s.hearts = 0; s.phase = "lost"; s.selected = []; s.frozen = 0;
      this._event("lost", "店铺口碑已耗尽，别气馁，再试一次！", {
        night: s.night, coins: s.coins, totalServed: s.served
      });
    }
    tick(dt) {
      const s = this.state;
      if (s.phase !== "playing" || !Number.isFinite(dt) || dt <= 0) return s;
      // Substeps maintain consistent pacing even when the rendering frame is slow.
      let left = dt;
      while (left > 1e-7 && s.phase === "playing") {
        const step = Math.min(0.2, left, s.time);
        if (step <= 1e-7) { this._closeNight(); break; }
        left -= step;
        s.time = Math.max(0, s.time - step);
        if (s.time <= 1e-7) { this._closeNight(); break; }
        const frozenFor = Math.min(s.frozen, step);
        s.frozen = Math.max(0, s.frozen - step);
        const patienceStep = step - frozenFor;
        if (patienceStep > 0) for (const order of s.orders) {
          order.remaining = Math.max(0, order.remaining - patienceStep);
        }
        const expired = s.orders.filter(o => o.remaining <= 1e-7);
        if (expired.length) {
          const expiredIds = new Set(expired.map(o => o.id));
          s.orders = s.orders.filter(o => !expiredIds.has(o.id));
          s.missed += expired.length; s.missedTonight += expired.length;
          s.hearts = Math.max(0, s.hearts - expired.length);
          s.combo = 0;
          this._event("expired", expired.length === 1 ? "客人等待太久，口碑 -1" : "有 " + expired.length + " 位客人失望离开，口碑 -" + expired.length, {
            count: expired.length, orderIds: [...expiredIds], orderId: expired[0].id, patronId: expired[0].patronId
          });
          if (s.hearts <= 0) { this._lose(); break; }
          this._spawnIn = Math.min(this._spawnIn, 1.2);
        }
        this._spawnIn -= step;
        if (this._spawnIn <= 0) {
          const made = this._spawn();
          if (made) this._spawnIn = this._cfg(s.night).interval;
          else this._spawnIn = 0.5;
        }
      }
      return s;
    }
    add(id) {
      const s = this.state;
      if (s.phase !== "playing" || !ingById.has(id)) return false;
      // Every published recipe uses distinct ingredients. Re-tapping one removes it.
      const picked=s.selected.indexOf(id);
      if(picked>=0)return this.removeAt(picked);
      if (s.selected.length >= s.maxSlots) {
        this._event("full", "坩埚只能装下 "+s.maxSlots+" 种材料。");
        return false;
      }
      s.selected.push(id);
      this._event("selected", "加入" + ingById.get(id).name, { ingredientId: id });
      return true;
    }
    undo() { return this.removeAt(this.state.selected.length-1); }
    removeAt(index) {
      const s=this.state;
      if(s.phase!=="playing"||!Number.isInteger(index)||index<0||index>=s.selected.length)return false;
      const [id]=s.selected.splice(index,1);
      this._event("cleared", "已移除" + ingById.get(id).name, { ingredientId: id });
      return true;
    }
    clear() {
      const s = this.state;
      if (s.phase !== "playing" || !s.selected.length) return false;
      s.selected = [];
      this._event("cleared", "坩埚已清空");
      return true;
    }
    brew() {
      const s = this.state;
      if (s.phase !== "playing") return false;
      if (s.selected.length < 2) {
        this._event("need", "先放入至少 2 种材料哦。");
        return false;
      }
      const wanted = signature(s.selected);
      // Always serve the most urgent customer first if recipes are identical.
      const order = s.orders.filter(o => recipeSig.get(o.recipeId) === wanted)
        .sort((a, b) => a.remaining - b.remaining)[0];
      if (!order) {
        s.combo = 0; s.wrong++;
        s.power = Math.max(0, s.power - 8);
        s.selected = [];
        this._event("wrong", "噗！配方不对，连击中断。再看看客人的订单。");
        return false;
      }
      const recipe = recipeById.get(order.recipeId);
      s.selected = [];
      s.orders = s.orders.filter(o => o.id !== order.id);
      s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo);
      s.served++; s.nightServed++;if(!s.foundRecipes.includes(recipe.id))s.foundRecipes.push(recipe.id);if(this._has("lucky")&&s.served%6===0)s.hearts=Math.min(s.maxHearts,s.hearts+1);
      const comboBonus = Math.min(this._has("streak")?32:16, Math.max(0, s.combo - 1) * (this._has("streak")?4:2));
      const speedy = order.remaining / order.maxPatience >= 0.55 ? 5 : 0;
      const perkBonus = (this._has("tip") ? 8 : 0)+(this._has("forager")&&recipe.ingredients.includes(s.commission.ingredient)?6:0)+(s.shop.ledger||0)*4+this._cfg(s.night).tip;
      let commissionBonus=0;
      if(order.rush)s.rushed++;
      const commission=s.commission;
      if(!commission.done&&recipe.ingredients.includes(commission.ingredient)){
        commission.progress++;
        if(commission.progress>=commission.target){commission.done=true;s.commissions++;commissionBonus=commission.reward;}
      }
      const amount = recipe.price + order.bonus + comboBonus + speedy + perkBonus + commissionBonus;
      s.coins += amount; s.nightCoins += amount;
      s.power = clamp(s.power + 22 + (this._has("spark") ? 10 : 0)+(commissionBonus?25:0)+(s.shop.cauldron||0)*8, 0, 100);
      // Sustained fast play attracts new customers quickly, but preserves an upper cap.
      this._spawnIn = Math.min(this._spawnIn, s.orders.length===0?2.1:(s.orders.length===1?2.5:3.0));
      this._event("served", commissionBonus?'✦ 月夜委托完成！额外 +'+commissionBonus+' G':"完美！" + recipe.name + " · +" + amount + " 金币", {
        orderId: order.id, recipeId: recipe.id, patronId: order.patronId,
        amount, price: recipe.price, bonus: order.bonus, comboBonus, speedy, perkBonus, commissionBonus,
        combo: s.combo, power: s.power
      });
      // A campaign shift must reach its natural closing time; score alone is not a clearance.
      return true;
    }
    canStabilize(id){let s=this.state,o=s.orders.find(v=>v.id===id);return s.phase==='playing'&&s.night>=3&&s.power>=40&&s.frozen<=0&&!!o&&!o.stabilized&&o.remaining<=o.maxPatience*.6;}
    stabilize(id){let s=this.state;if(!this.canStabilize(id))return false;let o=s.orders.find(v=>v.id===id);s.power-=40;const gain=Math.min(o.maxPatience-o.remaining,s.difficulty==='casual'?9:s.difficulty==='expert'?6:7.5);o.remaining+=gain;o.stabilized=true;s.stabilized++;this._event('stabilize','安抚魔法 · 此客人耐心 +'+gain.toFixed(1)+' 秒',{orderId:id,duration:gain});return true}
    cast() {
      const s = this.state;
      if (s.phase !== "playing") return false;
      if (s.power < 100) {
        this._event("wait", "时间魔法尚未充满能量。");
        return false;
      }
      if (s.frozen > 0) {
        this._event("wait", "时间魔法正在持续中。");
        return false;
      }
      s.power = 0; s.frozen = this._has("winter")?9:6;
      this._event("freeze", "时间凝结！客人耐心将暂停 "+s.frozen+" 秒。", { duration: s.frozen });
      return true;
    }
    invest(id){
      const s=this.state,item=investments.find(x=>x.id===id);
      if(s.phase!=='intermission'||!item||s.moonstones<item.cost||(s.shop[id]||0)>=item.max)return false;
      s.moonstones-=item.cost;s.shop[id]=(s.shop[id]||0)+1;this._event('investment','购置「'+item.name+'」Lv.'+s.shop[id]+'！',{id});return true;
    }
    settle(){if(!['playing','intermission'].includes(this.state.phase))return false;const s=this.state;s.campaignQualified=false;s.settled=true;s.phase='won';s.orders=[];s.selected=[];s.frozen=0;this._event('settled','小店平安打烊，统计已保存。');return true;}
    choosePerk(id) {
      const s = this.state;
      if (s.phase !== "intermission" || !s.choices.some(p => p.id === id)) return false;
      const perk = s.choices.find(p => p.id === id);
      if (s.perks.includes(id)) return false;
      s.perks.push(id);
      if (id === "heart") {
        s.maxHearts++;
        s.hearts = Math.min(s.maxHearts, s.hearts + 2);
      } else {
        s.hearts = Math.min(s.maxHearts, s.hearts + 1);
      }
      const newNight = s.night + 1;
      this._beginNight(newNight);
      this._event("perk", "获得「" + perk.name + "」！第 " + newNight + " 夜营业开始。", { perkId: id, night: newNight });
      return true;
    }
  }

  // Standalone website, file:// use, and deterministic Node tests.
  const root = typeof window !== "undefined" ? window : globalThis;
  root.AlchemyEngine = AlchemyEngine;
  if (typeof module === "object" && module.exports) module.exports = AlchemyEngine;
})();
