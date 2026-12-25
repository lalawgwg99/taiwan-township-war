// Live two-client test against deployed room.
const BASE = "wss://taiwan-township-war-room.lalawgwg99.workers.dev/ws";
const sleep = ms => new Promise(r => setTimeout(r, ms));
function client(token, home, name) {
  const ws = new WebSocket(`${BASE}?token=${token}&home=${home}&name=${encodeURIComponent(name)}`);
  const c = { ws, msgs: [], waiters: [] };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    c.msgs.push(m);
    c.waiters = c.waiters.filter(w => !w(m));
  };
  c.wait = (pred, timeout = 8000) => new Promise((res, rej) => {
    const hit = c.msgs.find(pred);
    if (hit) return res(hit);
    const t = setTimeout(() => rej(new Error("timeout waiting")), timeout);
    c.waiters.push(m => { if (pred(m)) { clearTimeout(t); res(m); return true; } return false; });
  });
  c.open = new Promise(r => ws.onopen = r);
  return c;
}
const stamp = Date.now().toString(36);
const A = client("testA" + stamp, 185, "測試甲"); // 鳳山區 高雄
const B = client("testB" + stamp, 8, "測試乙");   // 萬丹鄉 屏東
await Promise.all([A.open, B.open]);
const snapA = await A.wait(m => m.type === "snapshot");
const snapB = await B.wait(m => m.type === "snapshot");
console.log("snapshot A online", snapA.online, "spectator", snapA.spectator);
console.log("snapshot B online", snapB.online);

// Non-adjacent attack must reject (台北101 area idx 0 is 台東, not adjacent to Kaohsiung)
A.ws.send(JSON.stringify({ type: "hit", seq: 1, idx: 0, count: 1 }));
console.log("non-adjacent:", (await A.wait(m => m.type === "reject")).reason);
await sleep(1000);
// Replay same seq must reject
A.ws.send(JSON.stringify({ type: "hit", seq: 1, idx: 8, count: 8 }));
console.log("replay:", (await A.wait(m => m.type === "reject" && m.reason === "replay")).reason);
await sleep(1000);
// Batch too big
A.ws.send(JSON.stringify({ type: "hit", seq: 2, idx: 8, count: 99 }));
console.log("batch-too-big:", (await A.wait(m => m.type === "reject" && m.reason === "batch-too-big")).reason);
await sleep(1000);
// Real attack on 萬丹鄉 (8), count 8; B should see delta + capture event eventually
let seq = 3, captured = false;
for (let i = 0; i < 6 && !captured; i++) {
  A.ws.send(JSON.stringify({ type: "hit", seq: seq++, idx: 8, count: 8 }));
  await sleep(1100);
  captured = B.msgs.some(m => m.type === "delta" && m.events?.some(e => e.kind === "capture" && e.idx === 8));
  const d = [...B.msgs].reverse().find(m => m.type === "delta");
  console.log("attack round", i, "B delta changed", d?.changed, "online", d?.online);
}
console.log("B saw capture of 萬丹鄉:", captured);

// Shout from A (Kaohsiung) should NOT reach B (Pingtung); shout from B reaches nobody same-faction except self ok
B.ws.send(JSON.stringify({ type: "shout", idx: 117 }));
console.log("B shout:", (await B.wait(m => m.type === "shout-ok" || m.type === "reject")).type);
B.ws.send(JSON.stringify({ type: "shout", idx: 117 }));
console.log("B shout cooldown:", (await B.wait(m => m.type === "reject" && m.reason === "shout-cooldown")).reason);

// B goes offline; A captures 新園鄉 (172, borders 大寮186/萬丹8 now Kaohsiung)
B.ws.close();
await sleep(1500);
for (let i = 0; i < 6; i++) {
  A.ws.send(JSON.stringify({ type: "hit", seq: seq++, idx: 172, count: 8 }));
  await sleep(1100);
  if (A.msgs.some(m => m.type === "delta" && m.events?.some(e => e.kind === "capture" && e.idx === 172))) break;
}
console.log("A captured 新園鄉 while B offline:",
  A.msgs.some(m => m.type === "delta" && m.events?.some(e => e.kind === "capture" && e.idx === 172)));

// B reconnects: snapshot consistent + offline battle report contains 新園鄉 loss
const B2 = client("testB" + stamp, 8, "測試乙");
await B2.open;
const snapB2 = await B2.wait(m => m.type === "snapshot");
console.log("B reconnect owner[172] faction idx:", snapB2.owner[172], "report:", JSON.stringify(snapB2.report));
console.log("B reconnect online:", snapB2.online);
A.ws.close(); B2.ws.close();
console.log("TEST DONE");
