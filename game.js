/* =====================================================================
   CALI SORT CLUB - game.js
   Vanilla JavaScript, no dependencies, fully static.

   Sections
     1. CONFIG        - timings and scoring numbers (easy to tweak)
     2. DATA          - drinks with structured attributes
     3. RULES         - rule engine (categories + classify functions)
     4. HELPERS       - shuffle / fair picking
     5. GENERATOR     - builds rounds (sort, three-way, combo, flip, speed, odd one out, memory)
     6. ENGINE        - DOM-free game state machine: timers, scoring, phases
     7. ART           - inline SVG drinks
     8. STORAGE       - best score (localStorage with fallback)
     9. UI            - screens, rendering, events, animation loop
   ===================================================================== */
(function (root) {
  'use strict';

  /* ===================================================================
     1. CONFIG
     =================================================================== */
  var CONFIG = {
    clockMs: 50000,          // total PLAY time (pauses during banners / feedback)
    introMs: 1200,           // round banner
    memorizeMs: 3200,        // memory round: time to look at the drinks
    flipMs: 1000,            // flip banner
    feedbackMs: 200,         // short input lock after an answer (also blocks double taps)
    timeoutFeedbackMs: 450,
    basePoints: 100,
    timeBonusMax: 50,        // extra points for answering quickly
    wrongPenalty: 30,        // mild: you never lose more than this per mistake
    comboStep: 5,            // multiplier goes up every 5 correct in a row
    maxMult: 3,
    speedMult: 1.5,          // speed round bonus
    perfectBonus: 120,
    perfectBonusSpecial: 250,
    itemsPerRound: { basic: 5, three: 6, combo: 5, flip: 6, speed: 7, odd: 4, memory: 6 }
  };

  /* ===================================================================
     2. DATA - every object has clearly defined attributes
        temp: 'hot' | 'cold'       caffeine: boolean      milk: boolean
        flavor: 'coffee' | 'fruity' | 'creamy' | null (null = not used in the flavor rule)
        base:   'coffee' | 'tea' | 'neither'   | null (null = ambiguous, not used)
     =================================================================== */
  var DRINKS = [
    { id: 'espresso', name: 'Espresso', temp: 'hot', caffeine: true, milk: false, flavor: 'coffee', base: 'coffee', art: { v: 'espresso', c: '#3b2314', top: 'crema' } },
    { id: 'americano', name: 'Americano', temp: 'hot', caffeine: true, milk: false, flavor: 'coffee', base: 'coffee', art: { v: 'mug', c: '#4e2f1c' } },
    { id: 'cappuccino', name: 'Cappuccino', temp: 'hot', caffeine: true, milk: true, flavor: 'creamy', base: 'coffee', art: { v: 'mug', c: '#a8734a', top: 'foam' } },
    { id: 'latte', name: 'Latte', temp: 'hot', caffeine: true, milk: true, flavor: 'creamy', base: 'coffee', art: { v: 'mug', c: '#c89a6a', top: 'foam' } },
    { id: 'flat_white', name: 'Flat White', temp: 'hot', caffeine: true, milk: true, flavor: 'creamy', base: 'coffee', art: { v: 'mug', c: '#b98558', top: 'foam' } },
    { id: 'mocha', name: 'Mocha', temp: 'hot', caffeine: true, milk: true, flavor: 'creamy', base: 'coffee', art: { v: 'mug', c: '#6a3c28', top: 'cream' } },
    { id: 'hot_choc', name: 'Hot Chocolate', temp: 'hot', caffeine: false, milk: true, flavor: 'creamy', base: 'neither', art: { v: 'mug', c: '#7a4a35', top: 'marsh' } },
    { id: 'chai', name: 'Chai Latte', temp: 'hot', caffeine: true, milk: true, flavor: 'creamy', base: null, art: { v: 'mug', c: '#c08a52', top: 'foam' } },
    { id: 'green_tea', name: 'Green Tea', temp: 'hot', caffeine: true, milk: false, flavor: null, base: 'tea', art: { v: 'mug', c: '#b9cf6a', extra: 'leaf' } },
    { id: 'mint_tea', name: 'Mint Tea', temp: 'hot', caffeine: false, milk: false, flavor: null, base: 'tea', art: { v: 'mug', c: '#d6e8a8', extra: 'leaf' } },

    { id: 'iced_latte', name: 'Iced Latte', temp: 'cold', caffeine: true, milk: true, flavor: 'creamy', base: 'coffee', art: { v: 'glass', c: '#caa27a', c2: '#f6ead6', ice: true, straw: '#ff6b57' } },
    { id: 'iced_coffee', name: 'Iced Coffee', temp: 'cold', caffeine: true, milk: false, flavor: 'coffee', base: 'coffee', art: { v: 'glass', c: '#5a3a24', ice: true, straw: '#2cc6b8' } },
    { id: 'cold_brew', name: 'Cold Brew', temp: 'cold', caffeine: true, milk: false, flavor: 'coffee', base: 'coffee', art: { v: 'glass', c: '#2f1b10', ice: true } },
    { id: 'frappe', name: 'Frappé', temp: 'cold', caffeine: true, milk: true, flavor: 'creamy', base: 'coffee', art: { v: 'tall', c: '#d3ab82', top: 'cream', straw: '#ff6b57' } },
    { id: 'matcha', name: 'Iced Matcha', temp: 'cold', caffeine: true, milk: true, flavor: 'creamy', base: null, art: { v: 'glass', c: '#97c75e', c2: '#f4f0dc', ice: true, straw: '#ffd04a' } },
    { id: 'peach_tea', name: 'Peach Iced Tea', temp: 'cold', caffeine: true, milk: false, flavor: 'fruity', base: 'tea', art: { v: 'glass', c: '#f7a35c', ice: true, extra: 'slice', slice: '#ffb27a' } },
    { id: 'lemonade', name: 'Lemonade', temp: 'cold', caffeine: false, milk: false, flavor: 'fruity', base: 'neither', art: { v: 'glass', c: '#ffe45c', ice: true, extra: 'slice', slice: '#ffd21f' } },
    { id: 'orange_juice', name: 'Orange Juice', temp: 'cold', caffeine: false, milk: false, flavor: 'fruity', base: 'neither', art: { v: 'glass', c: '#ffa31a', straw: '#2cc6b8', extra: 'slice', slice: '#ff8a00' } },
    { id: 'strawberry_smoothie', name: 'Strawberry Smoothie', temp: 'cold', caffeine: false, milk: false, flavor: 'fruity', base: 'neither', art: { v: 'tall', c: '#ff6f91', straw: '#ffd04a', extra: 'berry' } },
    { id: 'mango_smoothie', name: 'Mango Smoothie', temp: 'cold', caffeine: false, milk: false, flavor: 'fruity', base: 'neither', art: { v: 'tall', c: '#ffb62e', straw: '#ff6b57', extra: 'slice', slice: '#ffc94d' } },
    { id: 'banana_shake', name: 'Banana Shake', temp: 'cold', caffeine: false, milk: true, flavor: 'creamy', base: 'neither', art: { v: 'tall', c: '#f6e0a0', top: 'cream', straw: '#2cc6b8' } },
    { id: 'coconut_water', name: 'Coconut Water', temp: 'cold', caffeine: false, milk: false, flavor: null, base: 'neither', art: { v: 'glass', c: '#f2efe3', straw: '#6ccf6a' } },
    { id: 'sparkling_water', name: 'Sparkling Water', temp: 'cold', caffeine: false, milk: false, flavor: null, base: 'neither', art: { v: 'glass', c: '#cdeff6', bubbles: true } }
  ];

  /* ===================================================================
     3. RULES - categories and the rule engine
        classify(obj) returns the ONE correct category id, or null when the
        object is not suitable for that rule (it is then never used).
     =================================================================== */
  var CATS = {
    hot: { label: 'HOT', icon: '🔥', color: 'coral' },
    cold: { label: 'COLD', icon: '🧊', color: 'turq' },
    caf: { label: 'CAFFEINE', icon: '⚡', color: 'orange' },
    nocaf: { label: 'NO CAFFEINE', icon: '😴', color: 'green' },
    milk: { label: 'WITH MILK', icon: '🥛', color: 'yellow' },
    nomilk: { label: 'NO MILK', icon: '🚫', color: 'brown' },
    coffee: { label: 'COFFEE', icon: '☕', color: 'brown' },
    fruity: { label: 'FRUITY', icon: '🍓', color: 'coral' },
    creamy: { label: 'CREAMY', icon: '🥛', color: 'yellow' },
    hotbuzz: { label: 'HOT BUZZ', icon: '🔥', color: 'coral' },
    coldbuzz: { label: 'COLD BUZZ', icon: '🧊', color: 'turq' },
    nobuzz: { label: 'NO BUZZ', icon: '😴', color: 'green' },
    tea: { label: 'TEA', icon: '🍵', color: 'green' },
    neither: { label: 'NEITHER', icon: '🥤', color: 'orange' },
    yes: { label: 'YES', icon: '✓', color: 'green' },
    no: { label: 'NO', icon: '✗', color: 'coral' },
    seen: { label: 'SEEN', icon: '👀', color: 'turq' },
    'new': { label: 'NEW', icon: '✨', color: 'orange' }
  };

  function yesNo(b) { return b ? 'yes' : 'no'; }

  var RULES = {
    // ---- Basic, 2 categories ----
    temp: { id: 'temp', kind: 'basic', title: 'HOT or COLD?', hint: 'How is it served?', cats: ['hot', 'cold'],
      classify: function (o) { return o.temp; } },
    caffeine: { id: 'caffeine', kind: 'basic', title: 'Has CAFFEINE?', hint: 'Is there caffeine inside?', cats: ['caf', 'nocaf'],
      classify: function (o) { return o.caffeine ? 'caf' : 'nocaf'; } },
    milk: { id: 'milk', kind: 'basic', title: 'Any MILK in it?', hint: 'Milk or no milk?', cats: ['milk', 'nomilk'],
      classify: function (o) { return o.milk ? 'milk' : 'nomilk'; } },

    // ---- Three categories ----
    flavor: { id: 'flavor', kind: 'three', title: 'What is the VIBE?', hint: 'Coffee, fruity or creamy?', cats: ['coffee', 'fruity', 'creamy'],
      classify: function (o) { return o.flavor; } },
    buzz: { id: 'buzz', kind: 'three', title: 'Caffeine BUZZ check', hint: 'Buzz = has caffeine', cats: ['hotbuzz', 'coldbuzz', 'nobuzz'],
      classify: function (o) { return !o.caffeine ? 'nobuzz' : (o.temp === 'hot' ? 'hotbuzz' : 'coldbuzz'); } },
    base: { id: 'base', kind: 'three', title: 'Made from...?', hint: 'Coffee, tea or neither?', cats: ['coffee', 'tea', 'neither'],
      classify: function (o) { return o.base; } },

    // ---- Combined conditions (DOUBLE TROUBLE): YES only when BOTH are true ----
    coldCaf: { id: 'coldCaf', kind: 'combo', title: 'COLD + CAFFEINE?', hint: 'YES only if BOTH are true', cats: ['yes', 'no'],
      classify: function (o) { return yesNo(o.temp === 'cold' && o.caffeine); } },
    hotMilk: { id: 'hotMilk', kind: 'combo', title: 'HOT + MILK?', hint: 'YES only if BOTH are true', cats: ['yes', 'no'],
      classify: function (o) { return yesNo(o.temp === 'hot' && o.milk); } },
    coldFruity: { id: 'coldFruity', kind: 'combo', title: 'COLD + FRUITY?', hint: 'YES only if BOTH are true', cats: ['yes', 'no'],
      classify: function (o) { return yesNo(o.temp === 'cold' && o.flavor === 'fruity'); } },
    hotNoMilk: { id: 'hotNoMilk', kind: 'combo', title: 'HOT + NO MILK?', hint: 'YES only if BOTH are true', cats: ['yes', 'no'],
      classify: function (o) { return yesNo(o.temp === 'hot' && !o.milk); } }
  };

  function poolFor(rule) {
    return DRINKS.filter(function (o) { return rule.classify(o) != null; });
  }

  /** Data self-check: used by tests and logged (never thrown) in the browser. */
  function validateData() {
    var errs = [], ids = {};
    if (DRINKS.length < 20) errs.push('fewer than 20 objects');
    if (Object.keys(RULES).length < 8) errs.push('fewer than 8 rules');
    DRINKS.forEach(function (o) {
      if (ids[o.id]) errs.push('duplicate id ' + o.id);
      ids[o.id] = true;
      if (o.temp !== 'hot' && o.temp !== 'cold') errs.push(o.id + ': bad temp');
      if (typeof o.caffeine !== 'boolean') errs.push(o.id + ': bad caffeine');
      if (typeof o.milk !== 'boolean') errs.push(o.id + ': bad milk');
      if (!o.art) errs.push(o.id + ': no art');
    });
    Object.keys(RULES).forEach(function (k) {
      var r = RULES[k], pool = poolFor(r);
      r.cats.forEach(function (c) {
        if (!CATS[c]) errs.push(k + ': unknown category ' + c);
        var n = pool.filter(function (o) { return r.classify(o) === c; }).length;
        if (n < 3) errs.push(k + '/' + c + ' has only ' + n + ' objects');
      });
      pool.forEach(function (o) {
        if (r.cats.indexOf(r.classify(o)) < 0) errs.push(k + ': ' + o.id + ' classified outside its categories');
      });
    });
    return errs;
  }

  /* ===================================================================
     4. HELPERS
     =================================================================== */
  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pickRandom(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }

  /** Pick n objects from list, preferring the ones seen least recently in this session. */
  function pickFresh(list, n, ctx) {
    var ordered = shuffle(list, ctx.rng).sort(function (a, b) {
      var la = ctx.last[a.id] === undefined ? -1 : ctx.last[a.id];
      var lb = ctx.last[b.id] === undefined ? -1 : ctx.last[b.id];
      return la - lb;
    });
    var out = [];
    for (var i = 0; i < n; i++) {
      var o = ordered[i % ordered.length];
      ctx.last[o.id] = ++ctx.counter;
      out.push(o);
    }
    return out;
  }

  /** No same object back to back, and no more than 3 identical answers in a row. */
  function orderOk(items) {
    var run = 1, i;
    for (i = 1; i < items.length; i++) {
      if (items[i].obj.id === items[i - 1].obj.id) return false;
      run = items[i].answer === items[i - 1].answer ? run + 1 : 1;
      if (run > 3) return false;
    }
    return true;
  }
  function orderItems(items, rng) {
    var best = items;
    for (var t = 0; t < 40; t++) {
      best = shuffle(items, rng);
      if (orderOk(best)) return best;
    }
    return best;
  }

  /* ===================================================================
     5. CHALLENGE GENERATOR
     =================================================================== */

  /** Items for a sorting rule, with every category represented. */
  function makeSortItems(rule, n, ctx) {
    var pool = poolFor(rule), cats = rule.cats, k = cats.length, counts = {}, items = [];
    cats.forEach(function (c) { counts[c] = Math.floor(n / k); });
    shuffle(cats, ctx.rng).slice(0, n % k).forEach(function (c) { counts[c]++; });
    cats.forEach(function (c) {
      var cand = pool.filter(function (o) { return rule.classify(o) === c; });
      pickFresh(cand, counts[c], ctx).forEach(function (o) { items.push({ obj: o, answer: c }); });
    });
    return orderItems(items, ctx.rng);
  }

  /* Odd one out: 3 cards, exactly one differs on a NAMED attribute. */
  var ODD_ATTRS = [
    { key: 'temp', vals: ['hot', 'cold'], get: function (o) { return o.temp; },
      ask: { hot: 'Which is the only HOT one?', cold: 'Which is the only COLD one?' } },
    { key: 'caffeine', vals: ['yes', 'no'], get: function (o) { return yesNo(o.caffeine); },
      ask: { yes: 'Which is the only one WITH CAFFEINE?', no: 'Which is the only CAFFEINE-FREE one?' } },
    { key: 'milk', vals: ['yes', 'no'], get: function (o) { return yesNo(o.milk); },
      ask: { yes: 'Which is the only one WITH MILK?', no: 'Which is the only one with NO MILK?' } }
  ];

  function buildOdd(n, ctx) {
    var items = [], prevKey = null;
    for (var q = 0; q < n; q++) {
      var attrs = ODD_ATTRS.filter(function (a) { return a.key !== prevKey; });
      var at = pickRandom(attrs, ctx.rng);
      var w = pickRandom(at.vals, ctx.rng);
      var v = at.vals[0] === w ? at.vals[1] : at.vals[0];
      var minority = pickFresh(DRINKS.filter(function (o) { return at.get(o) === w; }), 1, ctx)[0];
      var majority = pickFresh(DRINKS.filter(function (o) { return at.get(o) === v; }), 2, ctx);
      items.push({ cards: shuffle([minority].concat(majority), ctx.rng), answer: minority.id, prompt: at.ask[w], attr: at.key, odd: w });
      prevKey = at.key;
    }
    return items;
  }

  /* Memory mix: 3 drinks are shown, then 6 drinks (3 seen + 3 new) must be called SEEN or NEW. */
  function buildMemory(ctx) {
    var seen = pickFresh(DRINKS, 3, ctx);
    var rest = DRINKS.filter(function (o) { return seen.indexOf(o) < 0; });
    var fresh = pickFresh(rest, 3, ctx);
    var items = seen.map(function (o) { return { obj: o, answer: 'seen' }; })
      .concat(fresh.map(function (o) { return { obj: o, answer: 'new' }; }));
    return { memorize: seen, items: orderItems(items, ctx.rng) };
  }

  var SPECIAL = { flip: true, speed: true, odd: true, memory: true, combo: true };
  var TAGS = { flip: 'SPECIAL · FLIP MODE', speed: 'SPECIAL · SPEED ROUND', odd: 'SPECIAL · ODD ONE OUT', memory: 'SPECIAL · MEMORY MIX', combo: 'DOUBLE TROUBLE' };
  var EXPLAIN = {
    basic: 'Tap the right side',
    three: 'Three choices this time',
    combo: 'Both must be true for YES',
    flip: 'Halfway through, the sides SWAP!',
    speed: 'Faster! Points x1.5',
    odd: 'Tap the card that does not fit',
    memory: 'Remember 3 drinks, then spot them'
  };

  /** Build one full round of a given type. */
  function buildRound(type, ruleId, idx, ctx) {
    var d = Math.min(idx, 12);
    var baseMs = Math.max(2400, 4600 - d * 220);   // gets tighter as the game goes on
    var n = CONFIG.itemsPerRound[type];
    var round = { type: type, ruleId: ruleId, idx: idx, special: !!SPECIAL[type], tag: TAGS[type] || '', explain: EXPLAIN[type],
      cats: [], items: [], itemMs: baseMs, flipAt: null, memorize: null };

    if (type === 'odd') {
      round.title = 'ODD ONE OUT';
      round.hint = '';
      round.itemMs = baseMs + 1000;
      round.items = buildOdd(n, ctx);
    } else if (type === 'memory') {
      var m = buildMemory(ctx);
      round.title = 'Was it on the tray?';
      round.hint = 'SEEN = one of the 3 you memorized';
      round.cats = ['seen', 'new'];
      round.itemMs = baseMs + 600;
      round.memorize = m.memorize;
      round.items = m.items;
    } else {
      var rule = RULES[ruleId];
      round.title = rule.title;
      round.hint = rule.hint;
      round.cats = rule.cats.slice();
      round.items = makeSortItems(rule, n, ctx);
      if (rule.kind === 'three') round.itemMs += 600;
      if (rule.kind === 'combo') round.itemMs += 500;
      if (type === 'flip') round.flipAt = Math.floor(n / 2);
      if (type === 'speed') round.itemMs = Math.max(1700, Math.round(baseMs * 0.5));
    }
    return round;
  }

  var OPENING = ['basic', 'basic', 'three', 'flip', 'combo', 'odd', 'speed', 'memory'];
  var WEIGHTS = { basic: 1, three: 2, combo: 2, flip: 1, speed: 1, odd: 1, memory: 1 };
  var RULE_KINDS = { basic: ['basic'], flip: ['basic'], three: ['three'], combo: ['combo'], speed: ['basic', 'three'] };

  /** Decide the type + rule of the next round (never the same rule/type twice in a row after the opening). */
  function planRound(idx, ctx) {
    var type;
    if (idx < OPENING.length) {
      type = OPENING[idx];
    } else {
      var bag = [];
      Object.keys(WEIGHTS).forEach(function (t) {
        if (t === ctx.prevType) return;
        if (t === 'memory' && ctx.memoryUsed) return;
        for (var i = 0; i < WEIGHTS[t]; i++) bag.push(t);
      });
      type = pickRandom(bag, ctx.rng);
    }
    var ruleId;
    if (RULE_KINDS[type]) {
      var cands = Object.keys(RULES).filter(function (id) {
        return RULE_KINDS[type].indexOf(RULES[id].kind) >= 0 && id !== ctx.prevRuleId;
      });
      if (idx === 0) cands = ['temp', 'caffeine'];   // friendliest start
      ruleId = pickRandom(cands, ctx.rng);
    } else {
      ruleId = type;                                 // 'odd' / 'memory'
    }
    return { type: type, ruleId: ruleId };
  }

  function nextRound(idx, ctx) {
    var plan = planRound(idx, ctx);
    var round = buildRound(plan.type, plan.ruleId, idx, ctx);
    ctx.prevType = plan.type;
    ctx.prevRuleId = plan.ruleId;
    if (plan.type === 'memory') ctx.memoryUsed = true;
    return round;
  }

  /* ===================================================================
     6. ENGINE - pure game logic. No DOM, no setTimeout: all timing is driven
        by tick(dt), so pausing and replaying cannot create timer races.
        Phases: idle > intro > (memorize) > play <-> feedback (> flip) ... > over
     =================================================================== */
  function createEngine(hooks, rng) {
    var H = {
      onRound: function () {}, onMemorize: function () {}, onItem: function () {}, onFlip: function () {},
      onFeedback: function () {}, onBonus: function () {}, onEnd: function () {}
    };
    var k;
    for (k in (hooks || {})) { if (hooks.hasOwnProperty(k)) H[k] = hooks[k]; }
    rng = rng || Math.random;

    var s = {};
    var ctx = null;

    function reset() {
      ctx = { rng: rng, last: {}, counter: 0, prevRuleId: null, prevType: null, memoryUsed: false };
      s.phase = 'idle'; s.paused = false;
      s.score = 0; s.combo = 0; s.mult = 1; s.bestCombo = 0;
      s.correct = 0; s.wrong = 0; s.missed = 0; s.roundsDone = 0;
      s.roundIdx = -1; s.round = null; s.item = null; s.itemIdx = 0;
      s.itemLeft = 0; s.itemMax = 1; s.phaseLeft = 0; s.phaseMax = 1;
      s.clock = CONFIG.clockMs; s.order = []; s.flipped = false; s.roundMistakes = 0;
    }

    function multFor(combo) { return Math.min(CONFIG.maxMult, 1 + Math.floor(combo / CONFIG.comboStep)); }

    function startRound() {
      s.roundIdx++;
      s.round = nextRound(s.roundIdx, ctx);
      s.itemIdx = 0; s.item = null; s.flipped = false; s.roundMistakes = 0;
      s.order = s.round.cats.slice();
      s.phase = 'intro'; s.phaseLeft = s.phaseMax = CONFIG.introMs;
      H.onRound(s.round, s.roundIdx, s.order);
    }

    function beginMemorize() {
      s.phase = 'memorize'; s.phaseLeft = s.phaseMax = CONFIG.memorizeMs;
      H.onMemorize(s.round.memorize);
    }

    function beginItem() {
      s.item = s.round.items[s.itemIdx];
      s.itemLeft = s.itemMax = s.round.itemMs;
      s.phase = 'play';
      H.onItem(s.item, s.itemIdx, s.round.items.length, s.order);
    }

    function completeRound() {
      s.roundsDone++;
      if (s.roundMistakes === 0) {
        var b = s.round.special ? CONFIG.perfectBonusSpecial : CONFIG.perfectBonus;
        s.score += b;
        H.onBonus(b, 'PERFECT ROUND');
      }
      startRound();
    }

    function advance() {
      var r = s.round;
      if (s.itemIdx >= r.items.length) { completeRound(); return; }
      if (r.flipAt !== null && !s.flipped && s.itemIdx === r.flipAt) {
        s.flipped = true;
        s.order = s.order.slice().reverse();
        s.phase = 'flip'; s.phaseLeft = s.phaseMax = CONFIG.flipMs;
        H.onFlip(s.order);
        return;
      }
      beginItem();
    }

    function feedback(f) {
      s.itemIdx++;
      s.phase = 'feedback';
      s.phaseLeft = s.phaseMax = f.timeout ? CONFIG.timeoutFeedbackMs : CONFIG.feedbackMs;
      f.combo = s.combo; f.mult = s.mult;
      H.onFeedback(f);
    }

    function timeout() {
      s.combo = 0; s.mult = 1; s.missed++; s.roundMistakes++;
      feedback({ ok: false, timeout: true, delta: 0, chosen: null, answer: s.item.answer });
    }

    function finish() {
      s.phase = 'over';
      var total = s.correct + s.wrong + s.missed;
      H.onEnd({
        score: s.score, correct: s.correct, wrong: s.wrong, missed: s.missed, total: total,
        accuracy: total ? Math.round(100 * s.correct / total) : 0,
        bestCombo: s.bestCombo, rounds: s.roundsDone
      });
    }

    /** Player answers with a category id (or a card id in odd-one-out). Returns true if it was counted. */
    function answer(id) {
      if (s.phase !== 'play' || s.paused || s.clock <= 0 || !s.item) return false;
      var it = s.item;
      var valid = it.cards ? it.cards.some(function (c) { return c.id === id; }) : s.order.indexOf(id) >= 0;
      if (!valid) return false;
      var ok = id === it.answer, delta = 0;
      if (ok) {
        var tb = Math.round(CONFIG.timeBonusMax * Math.max(0, s.itemLeft) / s.itemMax);
        delta = Math.round((CONFIG.basePoints + tb) * multFor(s.combo) * (s.round.type === 'speed' ? CONFIG.speedMult : 1));
        s.score += delta; s.combo++; s.correct++;
        if (s.combo > s.bestCombo) s.bestCombo = s.combo;
        s.mult = multFor(s.combo);
      } else {
        var before = s.score;
        s.score = Math.max(0, s.score - CONFIG.wrongPenalty);
        delta = s.score - before;
        s.combo = 0; s.mult = 1; s.wrong++; s.roundMistakes++;
      }
      feedback({ ok: ok, timeout: false, delta: delta, chosen: id, answer: it.answer });
      return true;
    }

    function tick(dt) {
      if (s.paused || s.phase === 'idle' || s.phase === 'over') return;
      dt = Math.min(Math.max(dt, 0), 100);   // a long frame (tab switch) never skips time
      switch (s.phase) {
        case 'play':
          s.clock -= dt;
          if (s.clock <= 0) { s.clock = 0; finish(); return; }
          s.itemLeft -= dt;
          if (s.itemLeft <= 0) timeout();
          break;
        case 'intro':
          s.phaseLeft -= dt;
          if (s.phaseLeft <= 0) { if (s.round.type === 'memory') beginMemorize(); else beginItem(); }
          break;
        case 'memorize':
        case 'flip':
          s.phaseLeft -= dt;
          if (s.phaseLeft <= 0) beginItem();
          break;
        case 'feedback':
          s.phaseLeft -= dt;
          if (s.phaseLeft <= 0) advance();
          break;
      }
    }

    reset();
    return {
      state: s,
      start: function () { reset(); startRound(); },
      tick: tick,
      answer: answer,
      pause: function () { if (s.phase !== 'idle' && s.phase !== 'over') s.paused = true; },
      resume: function () { s.paused = false; },
      skip: function () { if (!s.paused && (s.phase === 'intro' || s.phase === 'memorize' || s.phase === 'flip')) s.phaseLeft = 0; },
      abort: function () { s.phase = 'idle'; s.paused = false; }
    };
  }

  /* ===================================================================
     7. ART - inline SVG drinks (no external images)
     =================================================================== */
  var svgUid = 0;
  function drinkSVG(a) {
    var INK = '#4a2e20';
    var o = ['<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">'];
    var i;

    if (a.v === 'mug' || a.v === 'espresso') {
      var small = a.v === 'espresso';
      var x = small ? 40 : 30, w = small ? 40 : 60, y = small ? 66 : 52, h = small ? 30 : 46, hw = small ? 13 : 18;
      o.push('<ellipse cx="60" cy="' + (y + h + 3) + '" rx="' + (w / 2 + 18) + '" ry="7" fill="#f6d98c" stroke="' + INK + '" stroke-width="3"/>');
      o.push('<path d="M' + (x + w - 2) + ' ' + (y + 6) + ' q' + hw + ' 0 ' + hw + ' ' + (h * 0.3) + ' q0 ' + (h * 0.3) + ' -' + hw + ' ' + (h * 0.3) + '" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>');
      o.push('<path d="M' + x + ' ' + y + ' H' + (x + w) + ' V' + (y + h - 14) + ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - 14) + ' ' + (y + h) + ' H' + (x + 14) + ' Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - 14) + ' Z" fill="#fff6e5" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>');
      o.push('<ellipse cx="60" cy="' + (y + 1) + '" rx="' + (w / 2 - 2) + '" ry="6" fill="' + a.c + '" stroke="' + INK + '" stroke-width="2.5"/>');
      if (a.top === 'foam') o.push('<ellipse cx="60" cy="' + (y + 1) + '" rx="' + (w / 2 - 9) + '" ry="3" fill="#f8ecd6"/>');
      if (a.top === 'crema') o.push('<ellipse cx="60" cy="' + (y + 1) + '" rx="' + (w / 2 - 8) + '" ry="3" fill="#c58a52"/>');
      if (a.top === 'cream') o.push('<path d="M46 ' + y + ' q14 -20 28 0 q-14 7 -28 0z" fill="#fff" stroke="#d9c3a0" stroke-width="2"/>');
      if (a.top === 'marsh') {
        o.push('<rect x="46" y="' + (y - 8) + '" width="11" height="11" rx="3" fill="#fff" stroke="#d9c3a0" stroke-width="2"/>');
        o.push('<rect x="60" y="' + (y - 6) + '" width="11" height="11" rx="3" fill="#ffd9e2" stroke="#d9c3a0" stroke-width="2"/>');
      }
      if (a.extra === 'leaf') o.push('<path d="M' + (x - 14) + ' ' + (y + h + 2) + ' q8 -16 22 -6 q-10 14 -22 6z" fill="#6fbf4a" stroke="' + INK + '" stroke-width="2"/>');
      // steam = "hot" cue
      o.push('<g fill="none" stroke="#e8905a" stroke-width="3" stroke-linecap="round" opacity=".75">' +
        '<path d="M' + (x + 6) + ' ' + (y - 8) + ' q-6 -7 0 -14 q6 -7 0 -14"/>' +
        '<path d="M' + (x + w - 6) + ' ' + (y - 8) + ' q-6 -7 0 -14 q6 -7 0 -14"/></g>');
    } else {
      var tall = a.v === 'tall';
      var top = tall ? 18 : 28, bot = 106, wt = tall ? 52 : 60, wb = tall ? 40 : 44;
      var L = 60 - wt / 2, R = 60 + wt / 2, bl = 60 - wb / 2, br = 60 + wb / 2;
      var shape = 'M' + L + ' ' + top + ' L' + R + ' ' + top + ' L' + br + ' ' + bot + ' L' + bl + ' ' + bot + ' Z';
      var id = 'cl' + (++svgUid);
      var fillY = top + (tall ? 12 : 14);
      o.push('<defs><clipPath id="' + id + '"><path d="' + shape + '"/></clipPath></defs>');
      o.push('<path d="' + shape + '" fill="#ffffff" fill-opacity=".55"/>');
      o.push('<g clip-path="url(#' + id + ')">');
      o.push('<rect x="0" y="' + fillY + '" width="120" height="120" fill="' + a.c + '"/>');
      if (a.c2) o.push('<rect x="0" y="' + fillY + '" width="120" height="' + (tall ? 22 : 18) + '" fill="' + a.c2 + '"/>');
      if (a.ice) {
        o.push('<rect x="40" y="' + (fillY + 6) + '" width="15" height="15" rx="3" transform="rotate(-12 47 ' + (fillY + 13) + ')" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>');
        o.push('<rect x="62" y="' + (fillY + 16) + '" width="15" height="15" rx="3" transform="rotate(14 69 ' + (fillY + 23) + ')" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>');
        o.push('<rect x="48" y="' + (fillY + 34) + '" width="15" height="15" rx="3" transform="rotate(-6 55 ' + (fillY + 41) + ')" fill="#fff" fill-opacity=".5" stroke="#fff" stroke-opacity=".8" stroke-width="2"/>');
      }
      if (a.bubbles) {
        var bx = [48, 62, 55, 70, 50, 66], by = [90, 84, 70, 62, 52, 96];
        for (i = 0; i < bx.length; i++) o.push('<circle cx="' + bx[i] + '" cy="' + by[i] + '" r="3.5" fill="#fff" fill-opacity=".85"/>');
      }
      o.push('</g>');
      if (a.straw) o.push('<line x1="72" y1="' + (top - 14) + '" x2="60" y2="' + (bot - 20) + '" stroke="' + a.straw + '" stroke-width="6" stroke-linecap="round"/>');
      o.push('<path d="' + shape + '" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>');
      if (a.top === 'cream') o.push('<path d="M40 ' + (top + 1) + ' q20 -26 40 0 q-20 9 -40 0z" fill="#fff" stroke="#d9c3a0" stroke-width="2"/>');
      if (a.extra === 'slice') o.push('<g transform="translate(' + (R - 4) + ' ' + (top + 2) + ')"><circle r="13" fill="' + a.slice + '" stroke="' + INK + '" stroke-width="2.5"/><circle r="8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/></g>');
      if (a.extra === 'berry') o.push('<g transform="translate(' + (R - 2) + ' ' + (top + 2) + ')"><circle r="10" fill="#e63950" stroke="' + INK + '" stroke-width="2.5"/><path d="M-6 -8 l6 -7 l6 7" fill="#3aa655" stroke="' + INK + '" stroke-width="2"/></g>');
    }
    o.push('</svg>');
    return o.join('');
  }

  /* ===================================================================
     8. STORAGE - best score. Works even if localStorage is blocked.
     =================================================================== */
  function makeStore() {
    var KEY = 'cali_sort_club_best_v1', mem = 0;
    return {
      get: function () {
        try { var v = parseInt(root.localStorage.getItem(KEY), 10); return isFinite(v) ? v : mem; }
        catch (e) { return mem; }
      },
      set: function (v) {
        mem = v;
        try { root.localStorage.setItem(KEY, String(v)); } catch (e) { /* ignore: game still works */ }
      }
    };
  }

  /* ===================================================================
     9. UI
     =================================================================== */
  function initUI() {
    var doc = root.document;
    function $(id) { return doc.getElementById(id); }
    var E = {
      home: $('screen-home'), game: $('screen-game'), end: $('screen-end'), pause: $('pause'),
      hud: $('hud'), score: $('hud-score'), combo: $('hud-combo'), mult: $('hud-mult'), time: $('hud-time'),
      clockFill: $('clock-fill'), itemFill: $('item-fill'),
      ruleTag: $('rule-tag'), ruleTitle: $('rule-title'), ruleHint: $('rule-hint'), ruleCount: $('rule-count'),
      stage: $('stage'), card: $('card'), cardArt: $('card-art'), cardName: $('card-name'), oddq: $('odd-q'), memo: $('memo'),
      float: $('float'), banner: $('banner'), bLabel: $('b-label'), bTag: $('b-tag'), bTitle: $('b-title'), bText: $('b-text'),
      answers: $('answers')
    };
    var store = makeStore();
    var cache = {};
    var raf = 0, lastT = 0, endLockUntil = 0;
    var currentRound = null;

    var errs = validateData();
    if (errs.length && root.console) root.console.warn('CALI SORT CLUB data problems:', errs);

    /* ---- small helpers ---- */
    function setText(el, key, val) { if (cache[key] !== val) { cache[key] = val; el.textContent = val; } }
    function showScreen(name) {
      ['home', 'game', 'end'].forEach(function (n) { E[n].classList.toggle('active', n === name); });
    }
    function setStage(mode) {
      E.card.hidden = mode !== 'card';
      E.oddq.hidden = mode !== 'odd';
      E.memo.hidden = mode !== 'memo';
      E.banner.hidden = mode !== 'banner';
    }
    function retrigger(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
    function floatText(text, cls) {
      E.float.innerHTML = '';
      var sp = doc.createElement('span');
      sp.className = cls; sp.textContent = text;
      E.float.appendChild(sp);
    }
    function ratingFor(score) {
      if (score < 2000) return 'Warm-up Sipper';
      if (score < 4000) return 'Sunny Sorter';
      if (score < 7000) return 'Barista Brain';
      return 'CALI Legend';
    }
    function updateBest() {
      var b = String(store.get());
      $('home-best').textContent = b;
    }

    /* ---- rendering ---- */
    function setRule(round) {
      E.ruleTitle.textContent = round.title;
      E.ruleHint.textContent = round.hint || '';
      E.ruleTag.hidden = !round.tag;
      E.ruleTag.textContent = round.tag;
      E.ruleCount.textContent = '';
    }
    function showBanner(label, tag, title, text) {
      E.bLabel.textContent = label;
      E.bTag.hidden = !tag; E.bTag.textContent = tag;
      E.bTitle.textContent = title;
      E.bText.textContent = text;
      setStage('banner');
      retrigger(E.banner, 'pop');
    }
    function renderAnswers(order) {
      var box = E.answers;
      box.className = 'answers n' + order.length + (cache.phase === 'play' ? '' : ' locked');
      box.style.setProperty('--n', order.length);
      box.innerHTML = order.map(function (id) {
        var c = CATS[id];
        return '<button type="button" class="ans c-' + c.color + '" data-id="' + id + '">' +
          '<span class="ic" aria-hidden="true">' + c.icon + '</span><span class="lb">' + c.label + '</span></button>';
      }).join('');
    }
    function renderOddAnswers(cards) {
      var box = E.answers;
      box.className = 'answers odd' + (cache.phase === 'play' ? '' : ' locked');
      box.innerHTML = cards.map(function (o) {
        return '<button type="button" class="ans card-ans" data-id="' + o.id + '">' + drinkSVG(o.art) +
          '<span class="lb">' + o.name + '</span></button>';
      }).join('');
    }
    function renderMemo(objs) {
      E.memo.innerHTML = '<h4>MEMORIZE THESE 3!</h4><div class="row">' + objs.map(function (o) {
        return '<div class="mini-card">' + drinkSVG(o.art) + '<span>' + o.name + '</span></div>';
      }).join('') + '</div>';
    }

    /* ---- engine hooks ---- */
    var engine = createEngine({
      onRound: function (round, idx, order) {
        currentRound = round;
        setRule(round);
        if (round.type === 'odd') { E.answers.className = 'answers locked'; E.answers.innerHTML = ''; }
        else renderAnswers(order);
        showBanner('ROUND ' + (idx + 1), round.tag, round.title, round.explain);
      },
      onMemorize: function (objs) {
        renderMemo(objs);
        setStage('memo');
      },
      onItem: function (item, i, n, order) {
        E.float.innerHTML = '';
        E.ruleCount.textContent = (i + 1) + ' / ' + n;
        E.card.className = 'card'; E.oddq.className = 'odd-q';
        if (item.cards) {
          E.oddq.textContent = item.prompt;
          setStage('odd');
          retrigger(E.oddq, 'pop');
          renderOddAnswers(item.cards);
        } else {
          E.cardArt.innerHTML = drinkSVG(item.obj.art);
          E.cardName.textContent = item.obj.name;
          setStage('card');
          retrigger(E.card, 'pop');
          var marked = E.answers.querySelectorAll('.right,.wrong');
          for (var k = 0; k < marked.length; k++) marked[k].classList.remove('right', 'wrong');
        }
      },
      onFlip: function (order) {
        renderAnswers(order);
        showBanner('FLIP!', '', 'SIDES SWAPPED', 'Check the colors!');
      },
      onFeedback: function (f) {
        var target = currentRound && currentRound.type === 'odd' ? E.oddq : E.card;
        target.classList.add(f.ok ? 'ok' : 'bad');
        var right = E.answers.querySelector('[data-id="' + f.answer + '"]');
        if (right) right.classList.add('right');
        if (!f.ok && f.chosen) {
          var wrong = E.answers.querySelector('[data-id="' + f.chosen + '"]');
          if (wrong) wrong.classList.add('wrong');
        }
        if (f.ok) floatText('+' + f.delta, 'good');
        else if (f.timeout) floatText('TOO SLOW', 'bad');
        else floatText(f.delta ? String(f.delta) : 'OOPS', 'bad');
        if (!f.ok && root.navigator && root.navigator.vibrate) { try { root.navigator.vibrate(25); } catch (e) { /* ignore */ } }
      },
      onBonus: function (b, label) { floatText(label + ' +' + b, 'bonus'); },
      onEnd: function (sum) {
        var prev = store.get();
        var isBest = sum.score > prev && sum.score > 0;
        if (isBest) store.set(sum.score);
        $('end-score').textContent = String(sum.score);
        $('end-rating').textContent = ratingFor(sum.score);
        $('end-newbest').hidden = !isBest;
        $('end-best').textContent = String(Math.max(prev, sum.score));
        $('end-acc').textContent = sum.accuracy + '%';
        $('end-combo').textContent = String(sum.bestCombo);
        $('end-rounds').textContent = String(sum.rounds);
        endLockUntil = root.performance.now() + 800;   // stops late taps hitting the end buttons
        E.pause.hidden = true;
        showScreen('end');
      }
    }, Math.random);

    /* ---- per-frame HUD update ---- */
    function render() {
      var s = engine.state;
      setText(E.score, 'score', String(s.score));
      setText(E.combo, 'combo', String(s.combo));
      setText(E.mult, 'mult', 'x' + s.mult);
      setText(E.time, 'time', String(Math.ceil(s.clock / 1000)));
      E.clockFill.style.transform = 'scaleX(' + Math.max(0, s.clock / CONFIG.clockMs) + ')';
      var ratio = 1;
      if (s.phase === 'play') ratio = s.itemLeft / s.itemMax;
      else if (s.phase === 'memorize') ratio = s.phaseLeft / s.phaseMax;
      else if (s.phase === 'feedback') ratio = cache.ratio === undefined ? 1 : cache.ratio;
      ratio = Math.max(0, Math.min(1, ratio));
      if (s.phase !== 'feedback') cache.ratio = ratio;
      E.itemFill.style.transform = 'scaleX(' + ratio + ')';
      E.itemFill.classList.toggle('low', s.phase === 'play' && ratio < 0.3);
      E.hud.classList.toggle('urgent', s.clock < 10000 && s.phase !== 'idle');
      if (cache.phase !== s.phase) {
        cache.phase = s.phase;
        E.answers.classList.toggle('locked', s.phase !== 'play');
      }
    }

    /* ---- loop (single rAF, always cancelled before restart) ---- */
    function stopLoop() { if (raf) root.cancelAnimationFrame(raf); raf = 0; }
    function frame(t) {
      raf = root.requestAnimationFrame(frame);
      var dt = lastT ? t - lastT : 16;
      lastT = t;
      engine.tick(dt);
      render();
      if (engine.state.phase === 'over') stopLoop();
    }
    function startLoop() { stopLoop(); lastT = 0; raf = root.requestAnimationFrame(frame); }

    /* ---- flow ---- */
    function startGame() {
      stopLoop();
      E.pause.hidden = true;
      cache.phase = null; cache.ratio = undefined;
      showScreen('game');
      engine.start();
      render();
      startLoop();
    }
    function goHome() {
      stopLoop();
      engine.abort();
      E.pause.hidden = true;
      updateBest();
      showScreen('home');
    }
    function pauseGame() {
      var p = engine.state.phase;
      if (p === 'idle' || p === 'over') return;
      engine.pause();
      E.pause.hidden = false;
    }

    /* ---- events ---- */
    E.answers.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button[data-id]') : null;
      if (b) engine.answer(b.getAttribute('data-id'));
    });
    E.banner.addEventListener('click', function () { engine.skip(); });
    E.memo.addEventListener('click', function () { engine.skip(); });
    $('btn-play').addEventListener('click', startGame);
    $('btn-again').addEventListener('click', function () { if (root.performance.now() >= endLockUntil) startGame(); });
    $('btn-home').addEventListener('click', function () { if (root.performance.now() >= endLockUntil) goHome(); });
    $('btn-pause').addEventListener('click', pauseGame);
    $('btn-resume').addEventListener('click', function () { E.pause.hidden = true; engine.resume(); });
    $('btn-quit').addEventListener('click', goHome);
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) pauseGame(); });

    /* ---- initial paint ---- */
    $('demo-art').innerHTML = drinkSVG(DRINKS.filter(function (o) { return o.id === 'iced_latte'; })[0].art);
    updateBest();
  }

  /* ===================================================================
     EXPORTS + BOOT
     =================================================================== */
  var API = {
    CONFIG: CONFIG, DRINKS: DRINKS, CATS: CATS, RULES: RULES,
    validateData: validateData, createEngine: createEngine,
    planRound: planRound, buildRound: buildRound, nextRound: nextRound, drinkSVG: drinkSVG, ODD_ATTRS: ODD_ATTRS
  };
  if (typeof module === 'object' && module.exports) { module.exports = API; }
  else { root.CaliSort = API; }

  if (root.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', initUI);
    else initUI();
  }
})(typeof window !== 'undefined' ? window : globalThis);
