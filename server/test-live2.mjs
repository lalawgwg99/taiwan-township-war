// Live smoke test pack2: snapshot fields, deposit, invite settle (2 clients).
import fs from "node:fs";
const MAP = JSON.parse(fs.readFileSync(new URL("./map-data.json", import.meta.url), "utf8"));
const BASE = "wss://taiwan-township-war-room.lalawgwg99.workers.dev/ws";
const sleep = ms => new Promise(r => setTimeout(r, ms));
function client(token, home, name) {
  const ws = new WebSocket(`${BASE}?token=${token}&home=${home}&name=${encodeURIComponent(name)}`);
  const c = { ws, msgs: [], waiters: [] };
  ws.onmessage = e => { const m = JSON.parse(e.data); c.msgs.push(m);
    c.waiters = c.waiters.filter(w => !w(m)); };
  c.wait = (pred, timeout = 9000) => new Promise((res, rej) => {
    const hit = c.msgs.find(pred); if (hit) return res(hit);
    const t = setTimeout(() => rej(new Error("timeout")), timeout);
    c.waiters.push(m => { if (pred(m)) { clearTimeout(t); res(m); return true; } return false; });
  });
  c.open = new Promise(r => ws.onopen = r);
  return c;
}
const stamp = Date.now().toString(36);
const A = client("p2A" + stamp, 185, "二包甲");
const B = client("p2B" + stamp, 185, "二包乙");
await Promise.all([A.open, B.open]);
const snap = await A.wait(m => m.type === "snapshot");
console.log("season", snap.seasonLabel, "endsAt", new Date(snap.seasonEndsAt).toISOString(),
  "weeklyEndsAt", new Date(snap.weeklyEndsAt).toISOString());
console.log("countyPanel", JSON.stringify(snap.countyPanel));
console.log("ally", JSON.stringify(snap.ally));
console.log("you invites/awards/goldBorder", snap.you.invites, JSON.stringify(snap.you.awards), snap.you.goldBorder);

// deposit
A.ws.send(JSON.stringify({ type: "deposit", amount: 10 }));
console.log("deposit:", JSON.stringify(await A.wait(m => m.type === "deposited" || m.type === "reject")));

// invite register + claim + settle by capturing a border town
const code = "tw" + stamp.slice(-8);
A.ws.send(JSON.stringify({ type: "invite-register", code }));
console.log("invite-register:", (await A.wait(m => m.type === "invite-registered" || m.type === "reject")).type);
B.ws.send(JSON.stringify({ type: "invite-claim", code }));
console.log("invite-claim:", (await B.wait(m => m.type === "invite-claimed" || m.type === "reject")).type);
const snapB = await B.wait(m => m.type === "snapshot");
const owner = snapB.owner, hp = snapB.hp;
let target = -1, bestHp = 1e9;
for (let i = 0; i < 368; i++) {
  if (owner[i] === 7) continue;
  if (MAP.towns[i][2].some(j => owner[j] === 7) && hp[i] < bestHp) { bestHp = hp[i]; target = i; }
}
console.log("target", target, MAP.towns[target][0], "hp", bestHp);
let seq = 0, settled = false;
for (let r = 0; r < 10 && !settled; r++) {
  B.ws.send(JSON.stringify({ type: "hit", seq: ++seq, idx: target, count: 8 }));
  await sleep(1100);
  settled = B.msgs.some(m => m.type === "invite-settled");
  const rej = [...B.msgs].reverse().find(m => m.type === "reject");
  console.log("round", r, "settled", settled, "lastReject", rej?.reason || "-");
  if (rej && (rej.reason === "ally" || rej.reason === "ceasefire")) break;
}
console.log("invite settled live:", settled);
console.log("A got settled note:", A.msgs.some(m => m.type === "invite-settled"));
A.ws.close(); B.ws.close();
console.log("LIVE2 DONE");
