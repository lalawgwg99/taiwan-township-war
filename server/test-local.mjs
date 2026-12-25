// Local harness: full-flow tests against WarRoom with stubbed DO storage/WS.
// Covers territory tiers, maintenance, abandon, alliance voting, invite settle.
import fs from "node:fs";

const src = fs.readFileSync(new URL("./worker-src.js", import.meta.url), "utf8")
  .replace("__MAP_DATA__", fs.readFileSync(new URL("./map-data.json", import.meta.url), "utf8"));
fs.writeFileSync("/tmp/worker-test.mjs", src);
const { WarRoom, balanceMult, isCleanText, battlePhaseAt, focusTownAt, debateTopicAt, pickDebatePair, DEBATE_TOPICS } = await import("/tmp/worker-test.mjs");

let assertCount = 0;
function ok(cond, label) {
  assertCount++;
  if (!cond) { console.error("FAIL:", label); process.exitCode = 1; }
  else console.log("ok:", label);
}

function makeRoom(saved) {
  const store = new Map();
  if (saved) store.set("room", saved);
  const state = {
    storage: {
      get: async k => store.get(k),
      put: async (k, v) => store.set(k, v),
    },
    acceptWebSocket() {},
  };
  const room = new WarRoom(state, {});
  room.battleOverride = true; // harness 視為主戰時段
  room._store = store;
  return room;
}
function fakeWs() {
  const ws = { msgs: [], send(m) { ws.msgs.push(JSON.parse(m)); },
    serializeAttachment(a) { ws._att = a; }, deserializeAttachment() { return ws._att; },
    close() {} };
  return ws;
}
async function connect(room, token, home, name, extra = "") {
  const ws = fakeWs();
  room.sessions.set(ws, {
    token, name, home, faction: JSON.parse(fs.readFileSync(new URL("./map-data.json", import.meta.url), "utf8")).towns[home][1],
    ipHash: "ip-" + token, spectator: false, lastSeq: 0, lastBatchAt: 0, clicks: [], shoutAt: 0,
  });
  await room.load();
  if (!room.players[token]) {
    room.players[token] = { name, home, season: room.season, contrib: 0, captures: {},
      coins: 50, exp: 0, titles: [], items: { heal: 1, double: 0 }, cosmetics: [],
      nightly: 0, lastNightly: null, battleDays: [], troops: 50, troopsAt: Date.now(),
      invites: 0, awards: {}, ipHash: "ip-" + token };
  }
  return ws;
}
const send = (room, ws, msg) => {
  if (msg.type === "hit" && !msg.keepCooldown && room.lastShotAt) room.lastShotAt = {};
  return room.webSocketMessage(ws, JSON.stringify(msg));
};
const last = (ws, type) => [...ws.msgs].reverse().find(m => m.type === type);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// --- 1. tiers: exclave detection ---
{
  const room = makeRoom();
  await room.load();
  // Kaohsiung faction = 7. Give it a far exclave: 台東市 area idx 0 (county 0)
  room.owner[0] = 7;
  const tiers = room.tiersOf(7);
  ok(tiers[0] === "exclave", "飛地判定：不相連領地=exclave");
  ok(Object.values(tiers).includes("core"), "核心判定存在");
  ok(Object.values(tiers).includes("border"), "邊境判定存在");
  const panel = room.countyPanel(7);
  ok(panel.exclave >= 1 && panel.dailyCost === Math.max(0, panel.territory - 38) * 2 + Math.min(Math.max(0, panel.territory - 38), 4), // +山區維護（高雄山區領地）
    "縣市面板：飛地數與維護成本公式");
  // exclave regen half vs core
  room.hp[0] = 50; room.lastHitAt[0] = Date.now() - 61000;
  const coreIdx = +Object.keys(tiers).find(i => tiers[i] === "core");
  room.hp[coreIdx] = 50; room.lastHitAt[coreIdx] = Date.now() - 61000;
  room.applyRegen(Date.now());
  ok(Math.abs(room.hp[0] - 50.55) < 0.01, "飛地回補減半×沿海補給1.1 (50->50.55): " + room.hp[0]);
  ok(room.hp[coreIdx] > room.hp[0], "核心回補快於飛地: " + room.hp[coreIdx]);
}

// --- 2. maintenance deduction + decay when treasury short ---
{
  const room = makeRoom();
  await room.load();
  // Inflate Kaohsiung territory to 60 towns
  let given = 0;
  for (let i = 0; i < 368 && given < 25; i++) if (room.owner[i] !== 7) { room.owner[i] = 7; given++; }
  const cost = room.maintenanceCost(7);
  ok(cost > 0, "領地擴張後維護成本>0: " + cost);
  room.treasury[7] = cost + 100;
  room.lastMaintenance = "2000-01-01";
  room.settleNightly();
  // settleNightly skips during 20-22 Taipei; force by checking treasury change or note
  const tpeHour = new Date(Date.now() + 8 * 3600e3).getUTCHours();
  if (tpeHour >= 20 && tpeHour < 22) console.log("skip maintenance (battle hours)");
  else {
    ok(room.treasury[7] === 100, "維護費從金庫扣除: 剩 " + room.treasury[7]);
    // now short treasury -> border decay, not confiscation
    room.treasury[7] = 0; room.lastMaintenance = "2000-01-02";
    const tiers = room.tiersOf(7);
    const borderIdx = +Object.keys(tiers).find(i => tiers[i] === "border");
    room.hp[borderIdx] = 80;
    const ownerBefore = room.owner[borderIdx];
    room.settleNightly();
    ok(room.hp[borderIdx] === 70, "付不起維護：邊境守軍衰弱 -10");
    ok(room.owner[borderIdx] === ownerBefore, "衰弱不沒收領地");
    ok(room.events.some(e => e.kind === "maintenance-short"), "維護不足事件播報");
  }
}

// --- 3. abandon flow + cooldown ---
{
  const room = makeRoom();
  await room.load();
  const ws = await connect(room, "ab1", 185, "放棄甲"); // 鳳山 高雄
  // capture 萬丹(8) for Kaohsiung first (set owner directly, border town)
  room.owner[8] = 7; room.hp[8] = 55;
  ok(room.tierOf(8) === "border" || room.tierOf(8) === "exclave", "萬丹為邊境/飛地可放棄");
  await send(room, ws, { type: "abandon", idx: 8 });
  ok(last(ws, "abandoned")?.idx === 8, "放棄成功回覆");
  ok(room.owner[8] === 1, "放棄後歸還原縣市屏東");
  await sleep(1000);
  await send(room, ws, { type: "hit", seq: 1, idx: 8, count: 1 });
  ok(last(ws, "reject")?.reason === "abandon-cooldown", "放棄冷卻期內不可重攻");
  // core town cannot abandon
  const tiers = room.tiersOf(7);
  const coreIdx = +Object.keys(tiers).find(i => tiers[i] === "core");
  await send(room, ws, { type: "abandon", idx: coreIdx });
  ok(last(ws, "reject")?.reason === "core-town", "核心區不可放棄");
}

// --- 4. alliance full flow: propose -> ceasefire -> both vote -> formed -> attack blocked ---
{
  const room = makeRoom();
  await room.load();
  // seed 5 eligible voters each side (contrib>0, battle record)
  const khHomes = [185, 186, 190, 17, 155];       // 高雄 towns
  const ptHomes = [8, 117, 120, 128, 172];        // 屏東 towns
  const khWs = [], ptWs = [];
  for (let i = 0; i < 5; i++) {
    const ws = await connect(room, "kh" + i, khHomes[i], "高雄" + i);
    room.players["kh" + i].contrib = 20; room.players["kh" + i].battleDays = ["2026-12-25"];
    khWs.push(ws);
    const ws2 = await connect(room, "pt" + i, ptHomes[i], "屏東" + i);
    room.players["pt" + i].contrib = 20; room.players["pt" + i].battleDays = ["2026-12-25"];
    ptWs.push(ws2);
  }
  await send(room, khWs[0], { type: "ally-propose", to: 1 });
  const proposed = last(khWs[0], "ally-proposed");
  ok(!!proposed?.id, "聯盟提案成立待投票");
  // ceasefire during voting: kh attacks 萬丹(8, Pingtung) blocked
  await sleep(1000);
  await send(room, khWs[0], { type: "hit", seq: 1, idx: 8, count: 1 });
  ok(last(khWs[0], "reject")?.reason === "ceasefire", "投票期間雙方停火");
  // ineligible voter (no battle record)
  const newWs = await connect(room, "newbie", 185, "新手");
  await send(room, newWs, { type: "ally-vote", id: proposed.id, yes: true });
  ok(last(newWs, "reject")?.reason === "no-battle-record", "無出戰紀錄不能投票");
  for (const ws of khWs) await send(room, ws, { type: "ally-vote", id: proposed.id, yes: true });
  for (const ws of ptWs) await send(room, ws, { type: "ally-vote", id: proposed.id, yes: true });
  ok(room.alliances.length === 1 && room.alliances[0].members.includes(7) &&
     room.alliances[0].members.includes(1), "雙方過半+達門檻，聯盟成立");
  ok(room.events.some(e => e.kind === "ally-formed"), "聯盟成立事件");
  await sleep(1000);
  await send(room, khWs[0], { type: "hit", seq: 2, idx: 8, count: 1 });
  ok(last(khWs[0], "reject")?.reason === "ally", "盟友互不攻擊（系統擋下）");
  // exit too young
  await send(room, khWs[0], { type: "ally-exit" });
  ok(last(khWs[0], "reject")?.reason === "ally-too-young", "聯盟最短維持48小時不可退出");
}

// --- 5. invite settle + self-invite rejection ---
{
  const room = makeRoom();
  await room.load();
  const inviter = await connect(room, "inviter1", 185, "邀請者");
  await send(room, inviter, { type: "invite-register", code: "twtest123" });
  ok(last(inviter, "invite-registered")?.code === "twtest123", "邀請碼註冊");
  const invitee = await connect(room, "invitee1", 185, "被邀者");
  await send(room, invitee, { type: "invite-claim", code: "twtest123" });
  ok(!!last(invitee, "invite-claimed"), "被邀者登記待結算");
  const coinsBefore = room.players.invitee1.coins;
  // invitee captures 萬丹 (weaken it first)
  room.hp[8] = 5;
  await sleep(1000);
  await send(room, invitee, { type: "hit", seq: 1, idx: 8, count: 8 });
  ok(room.owner[8] === 7, "被邀者完成第一場攻下萬丹");
  ok(room.players.invitee1.coins >= coinsBefore + 100, "被邀者獎勵到帳 +100");
  ok(room.players.inviter1.coins === 150, "邀請者獎勵到帳 50->150: " + room.players.inviter1.coins);
  ok(room.players.inviter1.invites === 1, "邀請人數累計 1");
  ok(room.players.inviter1.titles.includes("招募者"), "里程碑稱號招募者");
  ok(!!last(invitee, "invite-settled"), "結算通知送達");
  // reclaim award: invitee captured Pingtung town, not reclaim. Capture back own county:
  room.owner[186] = 1; room.hp[186] = 5; // 大寮被屏東佔，搶回
  await sleep(1000);
  await send(room, invitee, { type: "hit", seq: 2, idx: 186, count: 8 });
  ok(room.owner[186] === 7 && room.players.invitee1.awards.reclaim >= 1, "搶回獎判定");
  // self invite same IP
  const self1 = await connect(room, "self1", 185, "自邀甲");
  room.players.self1.ipHash = "same-ip";
  room.sessions.get(self1).ipHash = "same-ip";
  await send(room, self1, { type: "invite-register", code: "twself99" });
  const self2 = await connect(room, "self2", 185, "自邀乙");
  room.players.self2.ipHash = "same-ip";
  room.sessions.get(self2).ipHash = "same-ip";
  await send(room, self2, { type: "invite-claim", code: "twself99" });
  room.hp[117] = 5; // 屏東市? borders? use 萬丹 neighbor owned... 萬丹 now KH, 117 borders 8
  await sleep(1000);
  await send(room, self2, { type: "hit", seq: 1, idx: 117, count: 8 });
  ok(room.players.self1.invites === 0, "同IP自邀不發獎不計人數");
}

// --- 6. deposit + governor ---
{
  const room = makeRoom();
  await room.load();
  const ws = await connect(room, "gov1", 185, "守將甲");
  room.players.gov1.coins = 200;
  await send(room, ws, { type: "deposit", amount: 80 });
  ok(last(ws, "deposited")?.amount === 80 && room.treasury[7] === 80, "金幣存入金庫");
  await send(room, ws, { type: "governor", idx: 185 });
  ok(last(ws, "reject")?.reason === "rank-too-low", "軍階不足不能任守將");
  room.players.gov1.contrib = 300;
  room.players.gov1.battleDays = ["a", "b", "c"];
  await send(room, ws, { type: "governor", idx: 185 });
  ok(!!last(ws, "governor-ok"), "連長以上任守將成功");
}

console.log("TOTAL ASSERTS", assertCount, process.exitCode ? "WITH FAILURES" : "ALL PASS");

// --- 7. monthly season + weekly settlement ---
{
  const room = makeRoom();
  await room.load();
  const ws = await connect(room, "wk1", 185, "週結算甲");
  const snap = room.snapshotFor(room.sessions.get(ws));
  ok(/^\d{4}-\d{2}$/.test(snap.seasonLabel), "賽季標籤自然月: " + snap.seasonLabel);
  ok(snap.seasonEndsAt > Date.now() && snap.seasonEndsAt - Date.now() <= 31 * 86400e3,
    "距季末在一個月內");
  ok(snap.weeklyEndsAt > Date.now() && snap.weeklyEndsAt - Date.now() <= 7 * 86400e3,
    "距週結算在一週內");
  room.players.wk1.weekly = 40;
  const coinsBefore = room.players.wk1.coins;
  room.lastWeekly = "2000-01-03"; // pretend last week not settled
  room.settleNightly();
  const tpeHour = new Date(Date.now() + 8 * 3600e3).getUTCHours();
  if (tpeHour >= 20 && tpeHour < 22) console.log("skip weekly (battle hours)");
  else {
    ok(room.players.wk1.coins === coinsBefore + 40 + 100,
      "週結算發獎+週MVP: " + room.players.wk1.coins);
    ok(room.players.wk1.weekly === 0, "週貢獻歸零");
    const c2 = room.players.wk1.coins;
    room.settleNightly();
    ok(room.players.wk1.coins === c2, "週結算冪等不重發");
  }
}
console.log("SEASON ASSERTS DONE", process.exitCode ? "WITH FAILURES" : "ALL PASS");

// --- 8. real weather: rain factor 0.9 + typhoon ceasefire (simulated flag) ---
{
  const mkWeather = (rain, typhoon) => ({
    at: Date.now(), source: "test-override",
    counties: Array.from({ length: 22 }, (_, i) => ({
      county: "c" + i, code: rain ? 61 : 0, precip: rain ? 1 : 0, gust: typhoon ? 130 : 10,
      label: rain ? "雨" : "晴", rain: i === 1 && rain, typhoon: i === 1 && typhoon,
    })),
  });
  async function attackWandan(weather) {
    const room = makeRoom();
    await room.load();
    room.weatherOverride = weather;
    await room.refreshWeather();
    const ws = await connect(room, "wx1", 185, "天氣甲"); // 鳳山 高雄, 萬丹 idx8 屏東接壤
    room.players.wx1.troops = 0;
    room.hp[8] = 100;
    await send(room, ws, { type: "hit", seq: 1, idx: 8, count: 1 });
    return { room, ws, hp: room.hp[8] };
  }
  const dry = await attackWandan(mkWeather(false, false));
  const wet = await attackWandan(mkWeather(true, false));
  const dryDmg = 100 - dry.hp, wetDmg = 100 - wet.hp;
  ok(dryDmg > 0 && Math.abs(wetDmg / dryDmg - 0.9) < 0.001,
    `雨天傷害降一成 dry=${dryDmg.toFixed(2)} wet=${wetDmg.toFixed(2)}`);
  const ty = await attackWandan(mkWeather(false, true));
  ok(last(ty.ws, "reject")?.reason === "typhoon-ceasefire" && ty.hp === 100,
    "颱風級強風停戰：攻擊被擋、領地血量不掉");
  ok(wet.room.weatherFactor(8) === 0.9 && dry.room.weatherFactor(8) === 1,
    "天氣係數封頂一成（雨0.9/晴1）");
}
console.log("WEATHER ASSERTS DONE", process.exitCode ? "WITH FAILURES" : "ALL PASS");

// --- 9. terrain: mountain/coast/plain factors, plain->mountain -10%, cap 20% ---
{
  const room = makeRoom(); await room.load();
  ok(room.terrainOf(185) === 0 && room.regenFactor(185) === 1, "平原鳳山回補係數1");
  const mIdx = 11; // 南庄鄉 山區
  ok(room.terrainOf(mIdx) === 1 && Math.abs(room.regenFactor(mIdx) - 1.2) < 1e-9,
    `山區守軍回補+20% factor=${room.regenFactor(mIdx)}`);
  ok(room.terrainOf(0) === 2 && Math.abs(room.regenFactor(0) - 1.1) < 1e-9,
    "沿海成功鎮補給+10%");
  async function attackFrom(home, idx) {
    const r = makeRoom(); await r.load();
    const ws = await connect(r, "ter1", home, "地形甲");
    r.players.ter1.troops = 0; r.hp[idx] = 100;
    await send(r, ws, { type: "hit", seq: 1, idx, count: 1 });
    return 100 - r.hp[idx];
  }
  const dmgPlain = await attackFrom(10, 9);   // 峨眉(平原)->三灣(平原)
  const dmgMount = await attackFrom(10, 11);  // 峨眉(平原)->南庄(山區)
  ok(dmgPlain > 0 && Math.abs(dmgMount / dmgPlain - 0.9) < 0.001,
    `平原打進山區傷害-10% plain=${dmgPlain.toFixed(2)} mount=${dmgMount.toFixed(2)}`);
}
console.log("TERRAIN ASSERTS DONE", process.exitCode ? "WITH FAILURES" : "ALL PASS");

// --- 10. balance mult + 30s protection ---
{
  ok(balanceMult(38, 38, true).mult === 1.5, "奪回故土1.5倍");
  ok(balanceMult(3, 38, true).mult === 3, "瀕臨亡國(領地3)奪回自家縣市3倍");
  ok(balanceMult(0, 38, true).mult === 3, "亡國3倍不與奪回疊加");
  ok(balanceMult(38, 61, false).mult === 1.5, "打大帝國(對方61區)1.5倍");
  ok(Math.abs(balanceMult(81, 38, false).mult - 0.7) < 1e-9, "自己81區擴張x0.7");
  ok(balanceMult(81, 38, true).mult === 1.5, "自己81區奪回故土不遞減");
  ok(balanceMult(3, 100, true).mult === 4.5, "瀕亡3x帝國1.5=4.5封頂");
  ok(balanceMult(0, 100, true).mult === 4.5, "亡國3x帝國1.5封頂4.5不超");
  const room = makeRoom(); await room.load();
  const ws = await connect(room, "prot1", 185, "保護甲");
  room.players.prot1.troops = 0;
  const target = 186; // 大寮區, borders Kaohsiung
  room.owner[target] = 1; room.hp[target] = 5;
  await send(room, ws, { type: "hit", seq: 1, idx: target, count: 8 });
  ok(room.owner[target] === 7, "攻下大寮");
  const left = room.protectedUntil[target] - Date.now();
  ok(left > 25000 && left <= 30000, `易主保護30秒 left=${left}ms`);
  // enemy cannot hit back during protection
  const ws2 = await connect(room, "prot2", 117, "保護乙"); // 屏東市 home, faction 1
  room.players.prot2.troops = 0;
  await send(room, ws2, { type: "hit", seq: 1, idx: target, count: 8 });
  ok(last(ws2, "reject")?.reason === "protected" && room.owner[target] === 7,
    "保護中敵方攻擊被擋");
}
console.log("BALANCE ASSERTS DONE", process.exitCode ? "WITH FAILURES" : "ALL PASS");

// --- 11. 區・時 lazy accrual: idempotent, migration, week reset ---
{
  const room = makeRoom(); await room.load();
  const t0 = Math.floor(Date.now() / 600000) * 600000;
  room.scoreLastAt = t0; room.scoreWeekKey = null;
  room.scoreWeek = new Array(22).fill(0); room.scoreSeason = new Array(22).fill(0);
  const kaohsiung = room.owner.filter(o => o === 7).length;
  ok(room.accrueScores(t0 + 20 * 60000) === 2, "補算2個10分鐘區間");
  ok(room.scoreSeason[7] === kaohsiung * 2, `區・時累積 ${room.scoreSeason[7]}=${kaohsiung}x2`);
  ok(room.accrueScores(t0 + 20 * 60000) === 0 && room.scoreSeason[7] === kaohsiung * 2,
    "區・時冪等不重複累積");
  ok(room.accrueScores(t0 + 25 * 60000) === 0, "未滿10分鐘不累積");
  // migration: old save without score fields
  const old = makeRoom({ season: room.season, owner: room.owner, hp: room.hp, players: {} });
  await old.load();
  ok(Array.isArray(old.scoreSeason) && old.scoreSeason.every(v => v === 0) && old.declarations,
    "舊存檔遷移預設0分/空宣言");
  const snap = old.snapshotFor({ token: "x", faction: 7, home: 185, name: "甲", spectator: false });
  ok(Array.isArray(snap.scores) && snap.scores.length === 22 && Array.isArray(snap.declarations),
    "snapshot帶區・時分數與宣言清單");
}
// --- 12. 社群護欄 + 宣言檢舉隱藏 ---
{
  ok(!isCleanText("幹你娘") && !isCleanText("加我賴 http://x.com") &&
     !isCleanText("打給我0912345678") && !isCleanText("台獨萬歲") &&
     !isCleanText("番仔") && isCleanText("鳳山人來了") && isCleanText("今晚八點見"),
    "敏感詞過濾：罵人/網址/電話/政治/歧視擋、正常句放行");
  const room = makeRoom(); await room.load();
  const ws = await connect(room, "decl1", 185, "宣言甲");
  await send(room, ws, { type: "declare", idx: 185, text: "鳳山人來了" });
  ok(room.liveDeclarations().some(d => d.idx === 185 && d.text === "鳳山人來了"), "插旗宣言上架");
  await send(room, ws, { type: "declare", idx: 185, text: "幹你娘" });
  ok(last(ws, "reject")?.reason === "bad-words", "宣言敏感詞伺服器擋下");
  await send(room, ws, { type: "declare", idx: 117, text: "我來了" });
  ok(last(ws, "reject")?.reason === "not-your-town", "非自己領地不能插旗");
  for (const tok of ["rep1", "rep1", "rep2"]) {
    const w = await connect(room, tok, 117, "檢舉者");
    await send(room, w, { type: "report-declaration", idx: 185 });
  }
  ok(room.liveDeclarations().some(d => d.idx === 185), "同一人重複檢舉只算一次(2人未隱藏)");
  const w3 = await connect(room, "rep3", 117, "檢舉者三");
  await send(room, w3, { type: "report-declaration", idx: 185 });
  ok(!room.liveDeclarations().some(d => d.idx === 185), "3人檢舉自動隱藏");
  room.declarations[185].hidden = false;
  room.declarations[185].expiresAt = Date.now() - 1;
  ok(!room.liveDeclarations().some(d => d.idx === 185), "宣言10分鐘過期消失");
}
console.log("SCORE+DECLARATION ASSERTS DONE", process.exitCode ? "WITH FAILURES" : "ALL PASS");

// --- 13. 主戰時段/三幕/焦點/冷卻重擊/預約去重/封盤戰報 ---
{
  const tpe = (h, m) => Date.UTC(2026, 11, 25, h - 8, m);
  ok(battlePhaseAt(tpe(20, 59)) === "hall" && battlePhaseAt(tpe(21, 0)) === "opening" &&
     battlePhaseAt(tpe(21, 20)) === "focus" && battlePhaseAt(tpe(21, 35)) === "decisive" &&
     battlePhaseAt(tpe(21, 45)) === "hall", "三幕時段 21:00開局/21:20焦點/21:35決戰/21:45封盤");
  ok([291, 323, 355].includes(focusTownAt(tpe(21, 22))), "焦點鄉鎮為中正/烏日/左營之一");
  ok(focusTownAt(tpe(21, 10)) === -1, "開局幕無焦點");
  // off-hours reject
  const room = makeRoom(); room.battleOverride = false; await room.load();
  const ws = await connect(room, "off1", 185, "白天甲");
  await send(room, ws, { type: "hit", seq: 1, idx: 186, count: 1 });
  ok(last(ws, "reject")?.reason === "off-hours", "非主戰時段攻擊被擋(不偷改版圖)");
  // cooldown: script spam blocked, normal after 2s ok
  const r2 = makeRoom(); await r2.load();
  const w2 = await connect(r2, "cd1", 185, "冷卻甲");
  r2.players.cd1.troops = 0; r2.hp[117] = 100; // 屏東市(非故土)
  await send(r2, w2, { type: "hit", seq: 1, idx: 117, count: 32, keepCooldown: true });
  const hpAfterShot = r2.hp[117];
  ok(hpAfterShot < 100 && hpAfterShot > 0, `一發重擊傷害同量級 hp=${hpAfterShot.toFixed(1)}`);
  await send(r2, w2, { type: "hit", seq: 2, idx: 117, count: 32, keepCooldown: true });
  ok(last(w2, "reject")?.reason === "cooldown" && r2.hp[117] === hpAfterShot,
    "腳本連送被冷卻擋下(count放大無效)");
  r2.lastShotAt.cd1 = Date.now() - 2100;
  await send(r2, w2, { type: "hit", seq: 3, idx: 117, count: 1, keepCooldown: true });
  ok(r2.owner[117] === 7, "冷卻後正常發射並攻下");
  // reservations dedup token+ip, daily reset
  const r3 = makeRoom(); await r3.load();
  const wa = await connect(r3, "res1", 185, "預約甲");
  await send(r3, wa, { type: "reserve" });
  await send(r3, wa, { type: "reserve" });
  ok(last(wa, "reserved")?.count === 1, "預約同一token去重");
  const wb = await connect(r3, "res2", 185, "預約乙");
  r3.sessions.get(wb).ipHash = r3.sessions.get(wa).ipHash;
  await send(r3, wb, { type: "reserve" });
  ok(last(wb, "reserved")?.count === 1, "預約同IP去重");
  r3.reservations.date = "2000-01-01";
  ok(r3.reservationState(null).count === 0, "預約每日重置");
  // metrics + lastNight settle snapshot
  await send(r3, wa, { type: "card", action: "make" });
  await send(r3, wa, { type: "card", action: "share" });
  const sum = r3.metricsSummary();
  ok(sum.length >= 1 && sum[sum.length-1].cards === 1 && sum[sum.length-1].shares === 1,
    "匿名計數:圖卡/分享聚合");
  r3.players.res1.nightly = 50;
  r3.settleNightly();
  ok(r3.lastNight && r3.lastNight.owner.length === 368 && r3.lastNight.champion,
    "封盤存昨晚最終版圖+冠軍");
  const snap = r3.snapshotFor({ token: "res1", faction: 7, home: 185, name: "甲", spectator: false, ipHash: "x" });
  ok(snap.battle && snap.lastNight && snap.reservations && Array.isArray(snap.metrics),
    "snapshot帶主戰/戰報/預約/計數");
}
console.log("BATTLE ASSERTS DONE", process.exitCode ? "WITH FAILURES" : "ALL PASS");

// --- 14. 觀戰席上限實測（harness 模擬滿房） ---
{
  const room = makeRoom(); await room.load();
  room.weatherOverride = { at: Date.now(), byCounty: {} };
  for (let i = 0; i < 200; i++)
    room.sessions.set(fakeWs(), { token: "p" + i, spectator: false, ipHash: "ip" + i, faction: 7, home: 185 });
  for (let i = 0; i < 200; i++)
    room.sessions.set(fakeWs(), { token: "s" + i, spectator: true, ipHash: "sip" + i, faction: 7, home: 185 });
  const resp = await room.fetch(new Request(
    "https://x/ws?token=newcomer&home=185&name=新人&iph=newip",
    { headers: { Upgrade: "websocket" } }));
  ok(resp.status === 503, `遊玩200+觀戰200滿房回503 status=${resp.status}`);
  const snapResp = await room.fetch(new Request("https://x/snapshot"));
  const snapJson = await snapResp.json();
  ok(snapResp.status === 200 && snapJson.owner.length === 368, "觀戰snapshot可讀(邊緣快取10秒)");
}
console.log("SPECTATOR ASSERTS DONE", process.exitCode ? "WITH FAILURES" : "ALL PASS");

// --- 15. 全台劃線：題庫/防刷/分層曝光/護欄/換題清空 ---
{
  ok(DEBATE_TOPICS.length === 14 && debateTopicAt("2026-12-25").a &&
     debateTopicAt("2027-01-08").idx === debateTopicAt("2026-12-25").idx,
     "14天題庫循環輪替");
  const room = makeRoom(); await room.load();
  room.weatherOverride = { at: Date.now(), byCounty: {} };
  const post = async (path, body, ip="ipA") => {
    const r = await room.fetch(new Request("https://x" + path + "?iph=" + ip,
      { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body) }));
    return { status: r.status, json: await r.json() };
  };
  const get = async path => {
    const r = await room.fetch(new Request("https://x" + path));
    return { status: r.status, json: await r.json() };
  };
  let r = await post("/debate/declare", { token:"d1", town:185, side:0, text:"鳳山肉燥飯最讚" });
  ok(r.status === 200 && r.json.ok, "宣言上架");
  r = await post("/debate/declare", { token:"d2", town:117, side:1, text:"幹你娘" });
  ok(r.status === 400 && r.json.error === "bad-words", "宣言敏感詞伺服器擋");
  await post("/debate/declare", { token:"d2", town:117, side:1, text:"屏東滷肉飯才是王" });
  await post("/debate/declare", { token:"d3", town:291, side:0, text:"台北也吃肉燥" });
  // pair + vote + repeat vote blocked
  let pair = (await get("/debate/pair?token=voter1")).json;
  ok(pair.pair && pair.pair.length === 2 && pair.pair[0].county !== pair.pair[1].county,
    "配對兩句不同縣市");
  r = await post("/debate/vote", { token:"voter1", pairId:pair.pairId, winnerId:pair.pair[0].id });
  ok(r.status === 200, "投票成功");
  r = await post("/debate/vote", { token:"voter1", pairId:pair.pairId, winnerId:pair.pair[0].id });
  ok(r.status === 409, "同一配對不可重複投");
  r = await post("/debate/vote", { token:"voter2", pairId:pair.pairId, winnerId:pair.pair[0].id });
  ok(r.status === 400, "別人配對不能代投");
  r = await post("/debate/vote", { token:"voter1", pairId:"fake:pair", winnerId:1 });
  ok(r.status === 400, "偽造配對被擋");
  // declare rate limit (script flood)
  let limited = false;
  for (let i=0;i<12;i++) {
    const rr = await post("/debate/declare", { token:"spam"+i, town:185, side:0, text:"灌水句"+i }, "sameIP");
    if (rr.status === 429) limited = true;
  }
  ok(limited, "同IP宣言灌水速率限制");
  // report hide
  const target = room.debate.decls.find(d=>d.token==="d3");
  for (const tok of ["r1","r2","r3"])
    r = await post("/debate/report", { token:tok, id:target.id });
  ok(r.json.hidden === true, "3人檢舉下架");
  // stratified exposure: 100 Kaohsiung decls vs 2 each other counties
  const decls = [];
  for (let i=0;i<100;i++) decls.push({ id:i, town:185, side:i%2, text:"高", exposures:0, hidden:false });
  const otherTowns=[117,291,323,8,0,56,150,209];
  otherTowns.forEach((town,k)=>{ for(let i=0;i<2;i++)
    decls.push({ id:1000+k*10+i, town, side:i, text:"他", exposures:0, hidden:false }); });
  let kaohsiungExposure=0, total=0;
  let seed=42; const rng=()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
  for (let i=0;i<200;i++){
    const pr=pickDebatePair(decls,rng); if(!pr) continue;
    pr.forEach(d=>{ d.exposures++; total++; if(d.town===185) kaohsiungExposure++; });
  }
  const share=kaohsiungExposure/total;
  ok(share < 0.35, `分層曝光:高雄留言佔86%但曝光僅${Math.round(share*100)}%不洗版`);
  // daily reset keeps golden only
  room.debate.date = "2000-01-01";
  const st = room.debateState();
  ok(st.counts[0]+st.counts[1] === 0 && Array.isArray(st.golden), "換題清空昨日宣言只留金句榜");
}
console.log("DEBATE ASSERTS DONE", process.exitCode ? "WITH FAILURES" : "ALL PASS");
