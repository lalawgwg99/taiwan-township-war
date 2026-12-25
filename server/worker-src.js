// Taiwan township war — multiplayer room (small-scale test).
// Server-authoritative: adjacency, damage, multipliers, anti-cheat all here.
// Frontend only sends intent. No fake online counts: counts are real sockets.
const MAP = __MAP_DATA__;
const COUNTIES = MAP.counties;               // 22 names
const TOWNS = MAP.towns;                     // [name, countyIdx, [neighbors]]
const N = TOWNS.length;                      // 368
const MAX_HP = 100, CAPTURE_HP = 55;
const MAX_PLAYERS = 200;                     // small-scale cap; beyond = spectator
const MAX_PER_IP = 5;
const MAX_CLICKS_PER_SEC = 8;
const MAX_BATCH = 32;
const MIN_BATCH_MS = 900;
const PROTECTION_MS = 8000;
const SHOUT_COOLDOWN_MS = 60000;
const CONTRIB_CAP = 1000;
// 軍階：累計貢獻＋出戰天數雙門檻，掛機不算（出戰日=當天有有效攻擊/防守）
const RANKS = [
  { name: "新兵", contrib: 0, days: 0, troops: 50 },
  { name: "伍長", contrib: 50, days: 1, troops: 100 },
  { name: "士官長", contrib: 150, days: 2, troops: 200 },
  { name: "連長", contrib: 300, days: 3, troops: 350 },
  { name: "營長", contrib: 600, days: 5, troops: 500 },
  { name: "旅長", contrib: 1000, days: 7, troops: 700 },
  { name: "師長", contrib: 1500, days: 10, troops: 850 },
  { name: "軍團長", contrib: 2500, days: 14, troops: 1000 },
];
function rankOf(rec) {
  let r = RANKS[0];
  for (const k of RANKS) if ((rec.contrib||0) >= k.contrib && (rec.battleDays||[]).length >= k.days) r = k;
  return r;
}
function taipeiDate() { return new Date(Date.now() + 8*3600e3).toISOString().slice(0,10); }
const BASE_DMG = 12;

function seasonId(now) {
  // UTC+8, 7-day seasons anchored to epoch weeks in Taipei time.
  const tpe = now + 8 * 3600e3;
  return Math.floor(tpe / (7 * 86400e3));
}
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export class WarRoom {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.sessions = new Map(); // ws -> {token,name,home,faction,ipHash,spectator,lastSeq,lastBatchAt,clicks:[],shoutAt}
    this.loaded = null;
    this.dirty = new Set();
    this.events = [];
    this.msgCount = 0;
    this.broadcastTimer = null;
  }

  async load() {
    if (this.loaded) return this.loaded;
    this.loaded = (async () => {
      const saved = await this.state.storage.get("room");
      const sid = seasonId(Date.now());
      if (saved && saved.season === sid) {
        this.owner = saved.owner; this.hp = saved.hp;
        this.version = saved.version || 0;
        this.players = saved.players || {}; this.lossLog = saved.lossLog || [];
        this.settledSeason = saved.settledSeason ?? null;
      } else {
        // New season (or first run): settle previous season idempotently, reset map.
        if (saved && this.settledSeason !== saved.season) {
          await this.state.storage.put("settled:" + saved.season, {
            season: saved.season, at: Date.now(),
            ranking: this.rankingOf(saved.owner),
          });
        }
        this.owner = TOWNS.map(t => t[1]);
        this.hp = TOWNS.map(() => MAX_HP);
        this.version = 0;
        this.players = {}; this.lossLog = [];
        this.settledSeason = saved ? saved.season : null;
        await this.persist();
      }
      this.season = sid;
      this.lastHitAt = new Array(N).fill(0);
      this.attackSince = new Array(N).fill(0);
      this.protectedUntil = new Array(N).fill(0);
    })();
    return this.loaded;
  }

  rankingOf(owner) {
    const counts = new Array(COUNTIES.length).fill(0);
    owner.forEach(o => counts[o]++);
    return counts.map((towns, i) => ({ county: COUNTIES[i], towns }))
      .sort((a, b) => b.towns - a.towns);
  }

  async persist() {
    await this.state.storage.put("room", {
      season: this.season, owner: this.owner, hp: this.hp,
      version: this.version, players: this.players, lossLog: this.lossLog.slice(-200),
      settledSeason: this.settledSeason,
    });
  }

  onlineCounts() {
    let total = 0; const byCounty = {}, byTown = {};
    for (const s of this.sessions.values()) {
      if (s.spectator) continue;
      total++;
      byCounty[s.faction] = (byCounty[s.faction] || 0) + 1;
      byTown[s.home] = (byTown[s.home] || 0) + 1;
    }
    return { total, byCounty, byTown };
  }

  applyRegen(now) {
    // Offline garrisons slowly refill: 1 hp/s after 60s without attack, cap MAX_HP.
    for (let i = 0; i < N; i++) {
      if (this.hp[i] >= MAX_HP) continue;
      const idle = now - (this.lastHitAt[i] || 0);
      if (this.lastHitAt[i] && idle > 60000) {
        this.hp[i] = Math.min(MAX_HP, this.hp[i] + (idle - 60000) / 1000);
        this.lastHitAt[i] = now - 60000;
      }
    }
  }

  regenTroops(rec) {
    const cap = rankOf(rec).troops;
    const now = Date.now();
    const gained = Math.floor((now - (rec.troopsAt || now)) / 60000) * Math.ceil(cap / 60); // full refill ~1h
    rec.troops ??= cap;
    if (gained > 0) { rec.troops = Math.min(cap, rec.troops + gained); rec.troopsAt = now; }
    if (rec.troops > cap) rec.troops = cap;
    return rec.troops;
  }

  snapshotFor(sess) {
    this.applyRegen(Date.now());
    const oc = this.onlineCounts();
    return {
      type: "snapshot", version: this.version, season: this.season,
      owner: this.owner, hp: this.hp.map(v => Math.round(v)),
      online: { total: oc.total, county: oc.byCounty[sess.faction] || 0, town: oc.byTown[sess.home] || 0 },
      spectator: !!sess.spectator,
      you: { faction: sess.faction, home: sess.home, name: sess.name,
             contrib: (this.players[sess.token] || {}).contrib || 0,
             coins: (this.players[sess.token] || {}).coins || 0,
             exp: (this.players[sess.token] || {}).exp || 0,
             titles: (this.players[sess.token] || {}).titles || [],
             items: (this.players[sess.token] || {}).items || {},
             cosmetics: (this.players[sess.token] || {}).cosmetics || [],
             rank: rankOf(this.players[sess.token] || {}).name,
             troops: this.players[sess.token] ? this.regenTroops(this.players[sess.token]) : 0,
             troopCap: rankOf(this.players[sess.token] || {}).troops },
      ranking: this.rankingOf(this.owner).slice(0, 5),
      serverTime: Date.now(),
    };
  }

  async fetch(request) {
    await this.load();
    this.settleNightly();
    const url = new URL(request.url);
    if (url.pathname === "/snapshot") {
      const oc = this.onlineCounts();
      return new Response(JSON.stringify({
        version: this.version, season: this.season,
        owner: this.owner, hp: this.hp.map(v => Math.round(v)),
        onlineTotal: oc.total, ranking: this.rankingOf(this.owner).slice(0, 5),
      }), { headers: { "Content-Type": "application/json", ...CORS } });
    }
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("expected websocket", { status: 426, headers: CORS });
    }
    const token = (url.searchParams.get("token") || "").slice(0, 64);
    const home = Math.max(0, Math.min(N - 1, parseInt(url.searchParams.get("home") || "0", 10) || 0));
    let name = (url.searchParams.get("name") || "守護者").slice(0, 10).replace(/[<>&"]/g, "");
    if (!token) return new Response("token required", { status: 400, headers: CORS });
    const ipHash = url.searchParams.get("iph") || hashStr(request.headers.get("cf-connecting-ip") || "unknown");

    // Same token: kick old connection (one person, one seat).
    for (const [ws, s] of this.sessions) {
      if (s.token === token) { try { ws.close(4001, "replaced"); } catch {} this.sessions.delete(ws); }
    }
    const playerCount = [...this.sessions.values()].filter(s => !s.spectator).length;
    const ipCount = [...this.sessions.values()].filter(s => s.ipHash === ipHash && !s.spectator).length;
    const spectator = playerCount >= MAX_PLAYERS || ipCount >= MAX_PER_IP;

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const sess = {
      token, name, home, faction: TOWNS[home][1], ipHash, spectator,
      lastSeq: 0, lastBatchAt: 0, clicks: [], shoutAt: 0,
    };
    // Season hometown lock: first home this season wins.
    const rec = this.players[token];
    if (rec) { rec.coins ??= 50; rec.exp ??= 0; rec.titles ??= []; rec.items ??= { heal: 1, double: 0 }; rec.cosmetics ??= []; rec.nightly ??= 0; rec.battleDays ??= []; rec.troops ??= 50; rec.troopsAt ??= Date.now(); }
    if (rec && rec.season === this.season && rec.home !== home) {
      sess.home = rec.home; sess.faction = TOWNS[rec.home][1];
    } else if (!rec || rec.season !== this.season) {
      this.players[token] = { name, home, season: this.season, contrib: 0, captures: {}, coins: 50, exp: 0, titles: [], items: { heal: 1, double: 0 }, cosmetics: [], nightly: 0, lastNightly: null, battleDays: [], troops: 50, troopsAt: Date.now() };
    } else {
      rec.name = name;
    }
    this.state.acceptWebSocket(server);
    server.serializeAttachment({ token, name: sess.name, home: sess.home, faction: sess.faction, ipHash, spectator });
    this.sessions.set(server, sess);
    const snap = this.snapshotFor(sess);
    const rec2 = this.players[token];
    if (rec2 && rec2.lastSeen) {
      snap.report = this.lossLog.filter(e => e.faction === sess.faction && e.at > rec2.lastSeen).slice(-20);
    } else snap.report = [];
    if (rec2) rec2.lastSeen = Date.now();
    server.send(JSON.stringify(snap));
    this.scheduleBroadcast();
    return new Response(null, { status: 101, webSocket: client });
  }

  sessionOf(ws) {
    let s = this.sessions.get(ws);
    if (!s) {
      const a = ws.deserializeAttachment() || {};
      s = { ...a, lastSeq: 0, lastBatchAt: 0, clicks: [], shoutAt: 0 };
      this.sessions.set(ws, s);
    }
    return s;
  }

  async webSocketMessage(ws, raw) {
    await this.load();
    this.msgCount++;
    const sess = this.sessionOf(ws);
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === "ping") { ws.send(JSON.stringify({ type: "pong", t: Date.now() })); return; }
    if (sess.spectator) {
      ws.send(JSON.stringify({ type: "reject", reason: "spectator", note: "人數已滿，先觀戰" }));
      return;
    }
    if (msg.type === "hit") this.handleHit(ws, sess, msg);
    else if (msg.type === "shout") this.handleShout(ws, sess, msg);
    else if (msg.type === "buy") this.handleBuy(ws, sess, msg);
  }

  handleHit(ws, sess, msg) {
    const now = Date.now();
    const idx = msg.idx | 0;
    const count = msg.count | 0;
    const seq = msg.seq | 0;
    const reject = reason => ws.send(JSON.stringify({ type: "reject", reason, seq }));
    if (idx < 0 || idx >= N || count < 1) return reject("bad-target");
    if (count > MAX_BATCH) return reject("batch-too-big");
    if (seq <= sess.lastSeq) return reject("replay");
    if (now - sess.lastBatchAt < MIN_BATCH_MS && sess.lastBatchAt) return reject("too-fast");
    // Sliding window: max 8 clicks/sec.
    sess.clicks = sess.clicks.filter(t => now - t < 1000);
    const allowed = Math.max(0, MAX_CLICKS_PER_SEC - sess.clicks.length);
    const clicks = Math.min(count, allowed);
    sess.lastSeq = seq;
    sess.lastBatchAt = now;
    if (clicks === 0) return reject("rate-limit");
    for (let i = 0; i < clicks; i++) sess.clicks.push(now);

    const faction = sess.faction;
    const rec = this.players[sess.token];
    const territory = this.owner.filter(o => o === faction).length;

    if (this.owner[idx] === faction) {
      // Heal own town.
      const heal = BASE_DMG * clicks * (idx === sess.home ? 1.5 : 1);
      const before = this.hp[idx];
      this.hp[idx] = Math.min(MAX_HP, this.hp[idx] + heal);
      if (this.hp[idx] > before && rec && rec.contrib < CONTRIB_CAP) { rec.contrib += 1; rec.nightly = (rec.nightly||0)+1; }
      this.dirty.add(idx); this.version++;
      this.scheduleBroadcast();
      return;
    }
    // Attack: must border own territory (or be adjacent to home when亡國).
    const borders = TOWNS[idx][2].some(j => this.owner[j] === faction);
    const exile = territory === 0 && (idx === sess.home || TOWNS[idx][2].includes(sess.home));
    if (!borders && !exile) return reject("not-adjacent");
    if (now < this.protectedUntil[idx]) return reject("protected");

    // Computer pure defense: heal since last hit, weaker with more real defenders.
    const defender = this.owner[idx];
    const oc = this.onlineCounts();
    const defendersOnline = oc.byCounty[defender] || 0;
    const defTerritory = this.owner.filter(o => o === defender).length;
    if (!this.attackSince[idx] || now - this.lastHitAt[idx] > 4000) this.attackSince[idx] = now;
    const fatigue = now - this.attackSince[idx] > 30000 ? 0.35 : 1;
    const garrison = [...this.sessions.values()]
      .filter(x => !x.spectator && x.home === idx)
      .reduce((sum, x) => sum + Math.min(200, (this.players[x.token] || {}).troops || 0), 0);
    const healRate = (20 * Math.max(0, 1 - defendersOnline / 20) + Math.min(10, garrison / 50))
      * Math.max(0.55, Math.min(1.15, 38 / Math.max(1, defTerritory))) * fatigue;
    if (this.lastHitAt[idx]) {
      const elapsed = Math.min(1, (now - this.lastHitAt[idx]) / 1000);
      this.hp[idx] = Math.min(MAX_HP, this.hp[idx] + healRate * elapsed);
    }
    this.lastHitAt[idx] = now;

    // 軍團帶兵：攻城消耗兵力換傷害加成，封頂 +50%，老玩家不碾壓新人
    if (rec) {
      const d = taipeiDate();
      rec.battleDays ??= [];
      if (!rec.battleDays.includes(d)) rec.battleDays.push(d);
      this.regenTroops(rec);
      const spend = Math.min(rec.troops || 0, clicks * 2);
      rec.troops -= spend;
      var troopBonus = 1 + Math.min(0.5, spend / 100);
    }
    let mult = (typeof troopBonus === "number" ? troopBonus : 1);
    if (TOWNS[idx][1] === faction) mult *= 1.5;               // reclaim home county
    if (territory === 0) mult *= 3;                            // 亡國
    else if (territory < 38) mult *= 1 + (38 - territory) / 38 * 0.5; // weak-side
    this.hp[idx] -= BASE_DMG * clicks * mult;
    // Offline hometown shield: faction with zero real players online cannot
    // lose a registered player's hometown (border towns can still fall).
    const isSomeonesHome = Object.values(this.players).some(p => p.home === idx && p.season === this.season);
    if (isSomeonesHome && defendersOnline === 0 && this.hp[idx] < 1) this.hp[idx] = 1;
    this.dirty.add(idx); this.version++;

    if (this.hp[idx] <= 0) {
      const from = this.owner[idx];
      this.owner[idx] = faction;
      this.hp[idx] = CAPTURE_HP;
      this.protectedUntil[idx] = now + PROTECTION_MS;
      this.attackSince[idx] = 0;
      if (rec && rec.contrib < CONTRIB_CAP) {
        const n = (rec.captures[idx] || 0) + 1;
        rec.captures[idx] = n;
        const gain = Math.round(10 * Math.pow(0.5, n - 1));
        rec.contrib += gain; rec.nightly = (rec.nightly||0) + gain;
        rec.coins = (rec.coins||0) + 14; rec.exp = (rec.exp||0) + 20;
      }
      this.lossLog.push({ faction: from, idx, town: TOWNS[idx][0], by: sess.name, byCounty: COUNTIES[faction], at: now });
      if (this.lossLog.length > 200) this.lossLog.splice(0, this.lossLog.length - 200);
      this.events.push({
        kind: "capture", idx, town: TOWNS[idx][0],
        from: COUNTIES[from], to: COUNTIES[faction], by: sess.name, at: now,
      });
      this.persist();
    }
    this.scheduleBroadcast();
  }

  static SHOP = {
    heal:   { price: 30,  name: "補血包", cap: 5 },
    double: { price: 50,  name: "加倍卡", cap: 3 },
    rename: { price: 100, name: "改名一次（免等冷卻）", cap: 1 },
    flag:   { price: 200, name: "戰旗外觀", cap: 1 },
    frame:  { price: 200, name: "頭像框", cap: 1 },
    shoutFx:{ price: 80,  name: "喊話特效", cap: 1 },
    troops: { price: 40,  name: "補充兵力（每日上限3次）", cap: 99 },
  };

  handleBuy(ws, sess, msg) {
    const item = WarRoom.SHOP[msg.item];
    const rec = this.players[sess.token];
    if (!item || !rec) return ws.send(JSON.stringify({ type: "reject", reason: "bad-item" }));
    const owned = (msg.item === "heal" || msg.item === "double")
      ? (rec.items[msg.item] || 0)
      : (rec.cosmetics.includes(msg.item) ? 1 : 0);
    if (owned >= item.cap) return ws.send(JSON.stringify({ type: "reject", reason: "item-cap" }));
    if ((rec.coins || 0) < item.price) return ws.send(JSON.stringify({ type: "reject", reason: "no-coins" }));
    if (msg.item === "troops") {
      const d = taipeiDate();
      if (rec.troopBuyDate !== d) { rec.troopBuyDate = d; rec.troopBuyCount = 0; }
      if ((rec.troopBuyCount || 0) >= 3) return ws.send(JSON.stringify({ type: "reject", reason: "item-cap" }));
      rec.troopBuyCount++;
      rec.coins -= item.price;
      this.regenTroops(rec);
      rec.troops = Math.min(rankOf(rec).troops, (rec.troops || 0) + Math.ceil(rankOf(rec).troops / 2));
      this.persist();
      return ws.send(JSON.stringify({ type: "bought", item: "troops", coins: rec.coins, troops: rec.troops, troopCap: rankOf(rec).troops }));
    }
    rec.coins -= item.price;
    if (msg.item === "heal" || msg.item === "double") rec.items[msg.item] = owned + 1;
    else if (msg.item === "rename") rec.renameCredit = (rec.renameCredit || 0) + 1;
    else rec.cosmetics.push(msg.item);
    this.persist();
    ws.send(JSON.stringify({ type: "bought", item: msg.item, coins: rec.coins, items: rec.items, cosmetics: rec.cosmetics }));
  }

  // Nightly settlement (lazy, idempotent per Taipei date): players with
  // nightly contrib >= 10 earn coins/exp; winning county members get honor.
  settleNightly() {
    const tpe = new Date(Date.now() + 8 * 3600e3);
    const dateKey = tpe.toISOString().slice(0, 10);
    const hour = tpe.getUTCHours();
    if (hour < 22 && hour >= 20) return; // battle in progress
    let changed = false;
    const ranking = this.rankingOf(this.owner);
    const winner = ranking[0].county;
    for (const rec of Object.values(this.players)) {
      if (rec.lastNightly === dateKey) continue;
      if ((rec.nightly || 0) >= 10) {
        rec.coins = (rec.coins || 0) + rec.nightly * 2;
        rec.exp = (rec.exp || 0) + rec.nightly * 3;
        if (COUNTIES[TOWNS[rec.home][1]] === winner) {
          const title = dateKey.slice(5) + " 戰役勝方";
          if (!rec.titles.includes(title)) rec.titles.push(title);
        }
        changed = true;
      }
      rec.nightly = 0;
      rec.lastNightly = dateKey;
    }
    if (changed) this.persist();
  }

  handleShout(ws, sess, msg) {
    const now = Date.now();
    if (now - sess.shoutAt < SHOUT_COOLDOWN_MS) {
      ws.send(JSON.stringify({ type: "reject", reason: "shout-cooldown",
        remainMs: SHOUT_COOLDOWN_MS - (now - sess.shoutAt) }));
      return;
    }
    sess.shoutAt = now;
    const idx = Math.max(0, Math.min(N - 1, msg.idx | 0));
    const note = {
      type: "shout", idx, town: TOWNS[idx][0], county: COUNTIES[sess.faction],
      hp: Math.round(this.hp[idx]), by: sess.name, at: now,
    };
    for (const [peer, s] of this.sessions) {
      if (s.faction === sess.faction && peer !== ws) {
        try { peer.send(JSON.stringify(note)); } catch {}
      }
    }
    ws.send(JSON.stringify({ type: "shout-ok", cooldownMs: SHOUT_COOLDOWN_MS }));
  }

  scheduleBroadcast() {
    if (this.broadcastTimer) return;
    this.broadcastTimer = setTimeout(() => {
      this.broadcastTimer = null;
      this.broadcast();
    }, 1000);
  }

  broadcast() {
    if (!this.dirty.size && !this.events.length && this.sessions.size === 0) return;
    const oc = this.onlineCounts();
    const changed = [...this.dirty].map(i => [i, this.owner[i], Math.round(this.hp[i])]);
    const events = this.events.splice(0);
    this.dirty.clear();
    for (const [ws, s] of this.sessions) {
      try {
        ws.send(JSON.stringify({
          type: "delta", version: this.version, changed, events,
          online: { total: oc.total, county: oc.byCounty[s.faction] || 0, town: oc.byTown[s.home] || 0 },
          ranking: this.rankingOf(this.owner).slice(0, 5),
        }));
      } catch { this.sessions.delete(ws); }
    }
  }

  async webSocketClose(ws) {
    const s = this.sessions.get(ws);
    if (s && this.players[s.token]) { this.players[s.token].lastSeen = Date.now(); this.persist(); }
    this.sessions.delete(ws);
    this.scheduleBroadcast();
  }
  async webSocketError(ws) {
    this.sessions.delete(ws);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    const stub = env.WAR_ROOM.get(env.WAR_ROOM.idFromName("taiwan-season-room"));
    if (url.pathname === "/snapshot") {
      // Spectator snapshot via edge cache (10s) — spectators don't hit the DO.
      const cache = caches.default;
      const cacheKey = new Request(url.origin + "/snapshot", request);
      let resp = await cache.match(cacheKey);
      if (!resp) {
        resp = await stub.fetch(request);
        resp = new Response(resp.body, resp);
        resp.headers.set("Cache-Control", "public, max-age=10");
        ctx.waitUntil(cache.put(cacheKey, resp.clone()));
      }
      return resp;
    }
    if (url.pathname === "/ws" || url.pathname === "/health") {
      if (url.pathname === "/health") {
        return new Response(JSON.stringify({ ok: true, room: "taiwan-season-room", cap: MAX_PLAYERS, iph: hashStr(request.headers.get("cf-connecting-ip") || "unknown") }),
          { headers: { "Content-Type": "application/json", ...CORS } });
      }
      const u = new URL(request.url);
      u.searchParams.set("iph", hashStr(request.headers.get("cf-connecting-ip") || "unknown"));
      return stub.fetch(new Request(u, request));
    }
    return new Response(JSON.stringify({
      service: "taiwan-township-war multiplayer (small-scale test)",
      endpoints: ["/ws?token=&home=&name=", "/snapshot", "/health"],
      cap: MAX_PLAYERS,
    }), { headers: { "Content-Type": "application/json", ...CORS } });
  },
};
