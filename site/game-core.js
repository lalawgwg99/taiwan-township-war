// Core rules for Taiwan township territory game. Pure logic, shared by page + tests.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GameCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var MAX_HP = 100, CAPTURE_HP = 55;

  function createState(towns) {
    return {
      owner: towns.map(function (t) { return t.c; }),
      hp: towns.map(function () { return MAX_HP; }),
      clicks: 0, captures: 0, losses: 0,
    };
  }

  // Enemy towns that border territory owned by `faction`.
  function attackable(state, towns, faction) {
    var set = {};
    towns.forEach(function (t, i) {
      if (state.owner[i] !== faction) return;
      t.nb.forEach(function (j) {
        if (state.owner[j] !== faction) set[j] = true;
      });
    });
    return Object.keys(set).map(Number);
  }

  function isAttackable(state, towns, faction, idx) {
    if (state.owner[idx] === faction) return false;
    return towns[idx].nb.some(function (j) { return state.owner[j] === faction; });
  }

  // One hit by `faction` on town idx. Caller checks adjacency for attacks.
  function applyHit(state, towns, faction, idx, dmg, homeIdx, multOverride) {
    if (state.owner[idx] === faction) {
      var heal = idx === homeIdx ? Math.round(dmg * 1.5) : dmg;
      state.hp[idx] = Math.min(MAX_HP, state.hp[idx] + heal);
      return { type: "heal", idx: idx, hp: state.hp[idx] };
    }
    var mult = typeof multOverride === "number" ? multOverride
      : (towns[idx].c === faction ? 1.5 : 1); // reclaiming home-county land
    state.hp[idx] -= Math.round(dmg * mult);
    if (state.hp[idx] <= 0) {
      var from = state.owner[idx];
      state.owner[idx] = faction;
      state.hp[idx] = CAPTURE_HP;
      return { type: "capture", idx: idx, from: from, to: faction };
    }
    return { type: "hit", idx: idx, hp: state.hp[idx] };
  }

  // One computer-army hit. Biases toward the player so defence matters.
  function botStep(state, towns, playerFaction, rng) {
    rng = rng || Math.random;
    var pairs = [];
    towns.forEach(function (t, i) {
      t.nb.forEach(function (j) {
        if (state.owner[i] !== state.owner[j]) pairs.push([state.owner[i], j]);
      });
    });
    if (!pairs.length) return null;
    var vsPlayer = pairs.filter(function (p) { return state.owner[p[1]] === playerFaction; });
    var pool = vsPlayer.length && rng() < 0.4 ? vsPlayer : pairs;
    var pick = pool[Math.floor(rng() * pool.length)];
    return applyHit(state, towns, pick[0], pick[1], 3 + Math.floor(rng() * 4), -1);
  }

  function ranking(state, counties) {
    var counts = counties.map(function () { return 0; });
    state.owner.forEach(function (o) { counts[o]++; });
    return counties.map(function (c, i) { return { county: i, name: c.name, towns: counts[i] }; })
      .sort(function (a, b) { return b.towns - a.towns; });
  }

  return { MAX_HP: MAX_HP, CAPTURE_HP: CAPTURE_HP, createState: createState,
           attackable: attackable, isAttackable: isAttackable, applyHit: applyHit,
           botStep: botStep, ranking: ranking };
});
