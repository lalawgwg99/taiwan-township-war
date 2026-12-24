"use strict";
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/../data.js", "utf8") +
  ";this.TOWNS=TOWNS;this.COUNTIES=COUNTIES;this.FERRY=FERRY;this.MAP_VIEW=MAP_VIEW;", ctx);
const { TOWNS, COUNTIES, FERRY, MAP_VIEW } = ctx;
const Core = require("../game-core.js");

// data counts
assert.strictEqual(TOWNS.length, 368, "towns");
assert.strictEqual(COUNTIES.length, 22, "counties");
assert.strictEqual(new Set(TOWNS.map(t => t.id)).size, 368, "unique town ids");
COUNTIES.forEach((c, i) => assert.ok(TOWNS.some(t => t.c === i), c.name + " has towns"));

// adjacency: symmetric, no self, everyone reachable-ish (has neighbors)
TOWNS.forEach((t, i) => {
  assert.ok(t.nb.length > 0, t.county + t.name + " has neighbors");
  assert.ok(!t.nb.includes(i), "no self adjacency");
  t.nb.forEach(j => assert.ok(TOWNS[j].nb.includes(i), `adjacency symmetric ${i}<->${j}`));
});
const feng = TOWNS.find(t => t.county === "高雄市" && t.name === "鳳山區");
const fengNb = feng.nb.map(i => TOWNS[i].name).sort();
assert.strictEqual(JSON.stringify(fengNb),
  JSON.stringify(["三民區", "大寮區", "小港區", "前鎮區", "苓雅區", "鳥松區"].sort()),
  "鳳山區鄰居: " + fengNb.join(","));
// whole graph connected (ferry routes included)
const seen = new Set([0]), stack = [0];
while (stack.length) { const i = stack.pop(); TOWNS[i].nb.forEach(j => { if (!seen.has(j)) { seen.add(j); stack.push(j); } }); }
assert.strictEqual(seen.size, 368, "graph connected");

// core rules
let s = Core.createState(TOWNS);
const kaohsiung = feng.c;
const atk = Core.attackable(s, TOWNS, kaohsiung);
assert.ok(atk.length > 0 && atk.every(i => s.owner[i] !== kaohsiung), "attackable are enemy border towns");
const far = TOWNS.findIndex(t => t.county === "台北市" && t.name === "大安區");
assert.ok(!Core.isAttackable(s, TOWNS, kaohsiung, far), "non-adjacent town not attackable");
// capture
const target = atk[0];
let ev;
for (let n = 0; n < 40 && (!ev || ev.type !== "capture"); n++) ev = Core.applyHit(s, TOWNS, kaohsiung, target, 5, -1);
assert.strictEqual(ev.type, "capture");
assert.strictEqual(s.owner[target], kaohsiung);
// heal caps at 100, home heal 1.5x
s.hp[feng && TOWNS.indexOf(feng)] = 90;
ev = Core.applyHit(s, TOWNS, kaohsiung, TOWNS.indexOf(feng), 5, TOWNS.indexOf(feng));
assert.strictEqual(ev.hp, 98, "home heal 1.5x of 5 = 8 (rounded)");
// ranking sums to 368
assert.strictEqual(Core.ranking(s, COUNTIES).reduce((a, r) => a + r.towns, 0), 368);
// bots only capture across borders
for (let n = 0; n < 300; n++) Core.botStep(s, TOWNS, kaohsiung, Math.random);
assert.strictEqual(Core.ranking(s, COUNTIES).reduce((a, r) => a + r.towns, 0), 368);

console.log(`OK towns=368 counties=22 ferry=${FERRY.length} view=${MAP_VIEW.w}x${MAP_VIEW.h}`);
console.log("鳳山區鄰居:", feng.nb.map(i => TOWNS[i].county + TOWNS[i].name).join("、"));
console.log("高雄市開局可打接壤敵區:", atk.length, "個");
console.log("全部測試通過");
