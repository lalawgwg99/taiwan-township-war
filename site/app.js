"use strict";
const $ = id => document.getElementById(id);
const svg = $("map");
const NS = "http://www.w3.org/2000/svg";

// ---------- build map ----------
const g = document.createElementNS(NS, "g");
svg.appendChild(g);
FERRY.forEach(([a, b]) => {
  const line = document.createElementNS(NS, "line");
  line.setAttribute("x1", TOWNS[a].x); line.setAttribute("y1", TOWNS[a].y);
  line.setAttribute("x2", TOWNS[b].x); line.setAttribute("y2", TOWNS[b].y);
  line.setAttribute("class", "ferry");
  g.appendChild(line);
});
const paths = TOWNS.map((t, i) => {
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", t.d);
  p.setAttribute("class", "town");
  p.dataset.i = i;
  const title = document.createElementNS(NS, "title");
  title.textContent = t.county + t.name;
  p.appendChild(title);
  g.appendChild(p);
  return p;
});
// county labels at mean centroid of its towns
COUNTIES.forEach((c, ci) => {
  const ts = TOWNS.filter(t => t.c === ci);
  const x = ts.reduce((s, t) => s + t.x, 0) / ts.length;
  const y = ts.reduce((s, t) => s + t.y, 0) / ts.length;
  const el = document.createElementNS(NS, "text");
  el.setAttribute("x", x); el.setAttribute("y", y);
  el.setAttribute("class", "county-label");
  el.textContent = c.name.replace(/[市縣]$/, "");
  g.appendChild(el);
});
const selLabel = document.createElementNS(NS, "text");
selLabel.setAttribute("class", "sel-label-svg");
g.appendChild(selLabel);
const questArrow = document.createElementNS(NS, "text");
questArrow.setAttribute("class", "quest-arrow");
questArrow.textContent = "▼ 先打這個";
questArrow.style.display = "none";
g.appendChild(questArrow);
// Attack-effects layer on top of towns (projectiles, impact rings, damage numbers).
const fxLayer = document.createElementNS(NS, "g");
fxLayer.setAttribute("class", "fx-layer");
g.appendChild(fxLayer);
// Gemini art direction: semantic faction colouring. Attackable front-line
// towns get a red hatch overlay; player towns are navy shaded by HP;
// non-front enemy towns are desaturated so the front reads instantly.
const defs = document.createElementNS(NS, "defs");
defs.innerHTML = `<pattern id="hatch" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="rgba(184,41,32,.16)"/><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(184,41,32,.75)" stroke-width="2.4"/></pattern>`;
svg.appendChild(defs);
const hatchLayer = document.createElementNS(NS, "g");
hatchLayer.setAttribute("pointer-events", "none");
g.insertBefore(hatchLayer, fxLayer);
const townLabels = TOWNS.map(t => {
  const el = document.createElementNS(NS, "text");
  el.setAttribute("x", t.x); el.setAttribute("y", t.y);
  el.setAttribute("class", "town-label");
  el.textContent = t.name;
  g.insertBefore(el, fxLayer);
  return el;
});
const homeFlag = document.createElementNS(NS, "path");
homeFlag.setAttribute("class", "home-flag");
homeFlag.setAttribute("fill", "#c9973f");
homeFlag.setAttribute("stroke", "#5c430f");
homeFlag.setAttribute("stroke-width", "1.4");
g.appendChild(homeFlag);
g.appendChild(questArrow); // keep quest marker above town labels
function placeHomeFlag() {
  const t = TOWNS[homeIdx], s = 14 / Math.sqrt(Math.max(view.k, .5));
  homeFlag.setAttribute("d",
    `M ${t.x} ${t.y} l 0 ${-s} l ${s * .95} ${s * .28} l ${-s * .34} ${s * .24} l ${s * .34} ${s * .24} l ${-s * .95} ${s * .28} Z`);
}

// ---------- living battlefield: troop pawns + home castle ----------
// The map is not just coloured cells: soldier pawns march between border
// towns and trade fire, so the warzone feels inhabited. Pure SVG shapes,
// capped count, transform-only animation.
const unitLayer = document.createElementNS(NS, "g");
unitLayer.setAttribute("class", "unit-layer");
g.insertBefore(unitLayer, fxLayer);
function pawnSVG(color, flagColor) {
  return `<ellipse cx="0" cy="0" rx="3.4" ry="1.1" fill="rgba(0,0,0,.35)"/>
    <path d="M-2.2 0 L-1.4 -4.6 L1.4 -4.6 L2.2 0 Z" fill="${color}" stroke="rgba(8,16,28,.7)" stroke-width=".5"/>
    <circle cx="0" cy="-5.8" r="1.55" fill="#f2d5b8" stroke="rgba(8,16,28,.7)" stroke-width=".5"/>
    <path d="M-1.7 -6.6 Q0 -8.3 1.7 -6.6 L1.7 -6.1 L-1.7 -6.1 Z" fill="${color}"/>
    <line x1="1.9" y1="0" x2="1.9" y2="-9.4" stroke="#e8e2d2" stroke-width=".55"/>
    <path d="M1.9 -9.4 L5.6 -8.4 L1.9 -7.3 Z" fill="${flagColor}"/>
    <line x1="2.6" y1="-3.6" x2="5.2" y2="-4.4" stroke="#2b2b2b" stroke-width=".8" stroke-linecap="round"/>
    <circle class="muzzle" cx="5.8" cy="-4.6" r="1.15" fill="#ffd76a" opacity="0"/>`;
}
const castle = document.createElementNS(NS, "g");
castle.setAttribute("class", "castle");
castle.innerHTML = `
  <ellipse cx="0" cy="1" rx="7" ry="1.8" fill="rgba(0,0,0,.4)"/>
  <path d="M-6 0 L-6 -7 L-4.4 -7 L-4.4 -5.6 L-2.8 -5.6 L-2.8 -7 L2.8 -7 L2.8 -5.6 L4.4 -5.6 L4.4 -7 L6 -7 L6 0 Z"
    fill="#3d4c63" stroke="#e0b354" stroke-width=".8"/>
  <path d="M-1.6 0 L-1.6 -3.4 Q0 -4.8 1.6 -3.4 L1.6 0 Z" fill="#141f30"/>
  <line x1="0" y1="-7" x2="0" y2="-11.5" stroke="#e8e2d2" stroke-width=".7"/>
  <path d="M0 -11.5 L4.6 -10.3 L0 -9.1 Z" fill="#e0b354"/>`;
g.insertBefore(castle, fxLayer);
function placeCastle() {
  if (typeof homeIdx !== "number" || homeIdx < 0) return;
  const t = TOWNS[homeIdx], sc = 1.55 / Math.sqrt(Math.max(view.k, .5));
  castle.setAttribute("transform", `translate(${t.x} ${t.y + 4}) scale(${sc})`);
  homeFlag.style.display = "none";
}
const units = [];
function borderPairs() {
  const pairs = [];
  TOWNS.forEach((t, i) => t.nb.forEach(j => {
    if (state.owner[i] !== state.owner[j]) pairs.push([i, j]);
  }));
  return pairs;
}
function assignUnit(u) {
  const pairs = borderPairs();
  if (!pairs.length) { u.el.style.display = "none"; return; }
  // Mostly fight on the player's front so the warzone the camera watches
  // is alive; some distant fronts keep the whole island breathing.
  const mine = pairs.filter(([a, b]) => state.owner[a] === player || state.owner[b] === player);
  const pool = mine.length && Math.random() < .78 ? mine : pairs;
  const [a, b] = pool[Math.floor(Math.random() * pool.length)];
  u.from = a; u.to = b; u.t = Math.random() * .5;
  u.speed = .16 + Math.random() * .14; // fraction of route per second
  u.phase = Math.random() * 6.28;
  const mineSide = state.owner[a] === player;
  u.el.innerHTML = pawnSVG(mineSide ? "#2f7fd0" : "#8a4a3a",
                           mineSide ? "#4da3ff" : "#ff5a3c");
  u.el.style.display = "";
}
function ensureUnits() {
  if (!state) return;
  while (units.length < 24) {
    const el = document.createElementNS(NS, "g");
    el.setAttribute("class", "unit");
    unitLayer.appendChild(el);
    const u = { el, from: 0, to: 0, t: 0, speed: .2, phase: 0 };
    units.push(u);
    assignUnit(u);
  }
  units.forEach(u => { if (state.owner[u.from] === state.owner[u.to]) assignUnit(u); });
}
let lastUnitFrame = 0;
function unitLoop(ts) {
  requestAnimationFrame(unitLoop);
  if (!state || !units.length) return;
  const dt = Math.min(.05, (ts - lastUnitFrame) / 1000 || .016);
  lastUnitFrame = ts;
  const sc = 1.75 / Math.sqrt(Math.max(view.k, .5));
  units.forEach(u => {
    if (!reducedMotion) u.t += u.speed * dt;
    if (u.t >= 1) { assignUnit(u); return; }
    const a = TOWNS[u.from], b = TOWNS[u.to];
    // March most of the way, then hold and trade fire at the border.
    const prog = Math.min(u.t / .72, 1) * .82;
    const x = a.x + (b.x - a.x) * prog;
    const bob = reducedMotion ? 0 : Math.abs(Math.sin(ts / 130 + u.phase)) * .7;
    const y = a.y + (b.y - a.y) * prog - bob;
    const flip = b.x < a.x ? -1 : 1;
    u.el.setAttribute("transform", `translate(${x} ${y}) scale(${sc * flip} ${sc})`);
    const mz = u.el.querySelector(".muzzle");
    if (mz) mz.setAttribute("opacity",
      !reducedMotion && u.t > .72 && Math.random() < .3 ? .95 : 0);
  });
}
requestAnimationFrame(unitLoop);
// Capture charge: a squad rushes from the attacking town into the captured one.
function chargeFx(fromIdx, toIdx) {
  if (reducedMotion || fromIdx === null || fromIdx === toIdx) return;
  const a = TOWNS[fromIdx], b = TOWNS[toIdx];
  const sc = 1.75 / Math.sqrt(Math.max(view.k, .5));
  for (let n = 0; n < 6; n++) {
    const el = document.createElementNS(NS, "g");
    el.setAttribute("class", "unit");
    el.innerHTML = pawnSVG("#2f7fd0", "#4da3ff");
    unitLayer.appendChild(el);
    const off = (n - 2.5) * 3.2, flip = b.x < a.x ? -1 : 1;
    const anim = el.animate([
      { transform: `translate(${a.x + off * .4}px,${a.y + Math.abs(off) * .5}px) scale(${sc * flip},${sc})` },
      { transform: `translate(${b.x + off}px,${b.y + Math.abs(off) * .6}px) scale(${sc * flip},${sc})` },
    ], { duration: 620, delay: n * 55, easing: "ease-out", fill: "backwards" });
    anim.onfinish = () => el.remove();
  }
}
function hurtFlash() {
  const el = $("hurt");
  el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
}

// ---------- view (pan / zoom) ----------
let view = { x: 0, y: 0, k: 1 };
function applyView() {
  g.setAttribute("transform", `translate(${view.x} ${view.y}) scale(${view.k})`);
  const fs = Math.max(6, 15 / Math.sqrt(Math.max(view.k, 0.35)));
  document.querySelectorAll(".county-label").forEach(el => el.style.fontSize = fs + "px");
  selLabel.style.fontSize = Math.max(5, 10.5 / Math.sqrt(Math.max(view.k, 0.35))) + "px";
  questArrow.style.fontSize = Math.max(6, 10 / Math.sqrt(Math.max(view.k, 0.35))) + "px";
  if (typeof drawMinimap === "function") drawMinimap();
  svg.classList.toggle("zoomed", view.k > 2.1);
  svg.style.setProperty("--town-label-fs",
    Math.max(4.5, 7.2 / Math.sqrt(Math.max(view.k, 0.35))) + "px");
  if (typeof homeIdx === "number" && homeIdx >= 0) { placeHomeFlag(); placeCastle(); }
}
function fitBox(minx, miny, maxx, maxy) {
  const r = svg.getBoundingClientRect();
  const k = Math.min(r.width / (maxx - minx), r.height / (maxy - miny)) * 0.98;
  view = { k, x: (r.width - (maxx + minx) * k) / 2, y: (r.height - (maxy + miny) * k) / 2 };
  applyView();
}
function fit() { fitBox(0, 0, MAP_VIEW.w, MAP_VIEW.h); }
// Default frame: main island + Penghu. Kinmen/Matsu are far west/north and would
// shrink the main island to half the phone screen; 「全台」button shows everything.
function fitMain() {
  const ts = TOWNS.filter(t => t.county !== "金門縣" && t.county !== "連江縣");
  const xs = ts.map(t => t.x), ys = ts.map(t => t.y);
  fitBox(Math.min(...xs) - 70, Math.min(...ys) - 45, Math.max(...xs) + 55, Math.max(...ys) + 45);
}
function zoomAt(cx, cy, factor) {
  const r = svg.getBoundingClientRect();
  const k2 = Math.max(0.2, Math.min(14, view.k * factor));
  const f = k2 / view.k;
  view.x = cx - (cx - view.x) * f;
  view.y = cy - (cy - view.y) * f;
  view.k = k2;
  applyView();
  void r;
}
function zoomToTown(i, k) {
  const r = svg.getBoundingClientRect();
  view.k = k || Math.max(view.k, 2.6);
  // Centre in the visible map area: below topbar/goalbar/feed, above the dock,
  // so the target is never hidden under the bottom controls.
  let top = r.top + 70;
  const qw = document.querySelector(".quest-wrap");
  if (qw) top = Math.max(top, qw.getBoundingClientRect().bottom + 6);
  const bottom = r.bottom - 150; // avatar / target / skill clusters
  view.x = r.width * (innerWidth >= 900 ? .5 : .44) - TOWNS[i].x * view.k;
  view.y = (top + bottom) / 2 - r.top - TOWNS[i].y * view.k;
  applyView();
}
// Minimap: whole-island situation at a glance; tap to see all of Taiwan,
// tap again to dive back into the home warzone.
let minimapGlobal = false, lastMinimapAt = 0;
function drawMinimap() {
  const cv = $("minimap");
  if (!cv || !state) return;
  const now = performance.now();
  if (now - lastMinimapAt < 400) return;
  lastMinimapAt = now;
  const ctx = cv.getContext("2d"), W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  TOWNS.forEach((t, i) => {
    ctx.fillStyle = state.owner[i] === player ? "#4da3ff"
      : mixColor(COUNTIES[state.owner[i]].color, "#5d6a72", .45);
    ctx.fillRect(t.x / MAP_VIEW.w * W - 3.5, t.y / MAP_VIEW.h * H - 3.5, 7, 7);
  });
  const r = svg.getBoundingClientRect();
  const vx = (-view.x / view.k) / MAP_VIEW.w * W, vy = (-view.y / view.k) / MAP_VIEW.h * H;
  const vw = (r.width / view.k) / MAP_VIEW.w * W, vh = (r.height / view.k) / MAP_VIEW.h * H;
  ctx.strokeStyle = "#e0b354"; ctx.lineWidth = 2.5;
  ctx.strokeRect(vx, vy, vw, vh);
}
$("minimap").onclick = () => {
  minimapGlobal = !minimapGlobal;
  if (minimapGlobal) { fitMain(); $("minimapLabel").textContent = "點小地圖回戰區"; }
  else { zoomToTown(homeIdx, warzoneK()); $("minimapLabel").textContent = "全台戰況"; }
};
function warzoneK() { return innerWidth >= 900 ? 2.9 : 3.4; }

const pointers = new Map();
let dragMoved = 0, lastPinch = 0, lastMid = null, downTown = null, downXY = null;
svg.addEventListener("pointerdown", e => {
  // Record the tapped town BEFORE setPointerCapture: capture retargets
  // pointerup to the <svg> itself, so e.target.dataset.i is lost there.
  downTown = (e.target.dataset && e.target.dataset.i !== undefined) ? +e.target.dataset.i : null;
  downXY = { x: e.clientX, y: e.clientY };
  try { svg.setPointerCapture(e.pointerId); } catch (err) { /* synthetic/old pointer */ }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  dragMoved = pointers.size === 2 ? 99 : 0;
  if (pointers.size === 2) { lastPinch = 0; lastMid = null; }
});
svg.addEventListener("pointermove", e => {
  if (!pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    dragMoved += Math.abs(dx) + Math.abs(dy);
    if (dragMoved > 4) { view.x += dx; view.y += dy; applyView(); }
  } else if (pointers.size === 2) {
    const [p1, p2] = [...pointers.values()];
    const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    const r = svg.getBoundingClientRect();
    const mid = { x: (p1.x + p2.x) / 2 - r.left, y: (p1.y + p2.y) / 2 - r.top };
    if (lastPinch && lastMid) {
      // Pan by midpoint movement first, then zoom around the midpoint,
      // so the map point under the fingers stays under the fingers.
      view.x += mid.x - lastMid.x;
      view.y += mid.y - lastMid.y;
      zoomAt(mid.x, mid.y, d / lastPinch);
    }
    lastPinch = d;
    lastMid = mid;
    dragMoved = 99;
  }
});
function endPointer(e) {
  const wasTap = pointers.size === 1 && dragMoved <= 6;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) { lastPinch = 0; lastMid = null; }
  if (wasTap && downTown !== null) {
    // Magnetic hit test: small townships are hard to tap, so a tap near an
    // attackable enemy snaps to it instead of selecting a dead-end town.
    let target = downTown;
    if (state && !over && state.owner[target] !== player &&
        !GameCore.isAttackable(state, TOWNS, player, target) && downXY) {
      const r = svg.getBoundingClientRect();
      let best = -1, bestD = 48;
      GameCore.attackable(state, TOWNS, player).forEach(i => {
        const sx = TOWNS[i].x * view.k + view.x + r.left;
        const sy = TOWNS[i].y * view.k + view.y + r.top;
        const d = Math.hypot(sx - downXY.x, sy - downXY.y);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best >= 0) target = best;
    }
    tapTown(target);
  }
  if (pointers.size === 0) { dragMoved = 0; downTown = null; }
}
svg.addEventListener("pointerup", endPointer);
svg.addEventListener("pointercancel", e => {
  pointers.delete(e.pointerId);
  lastPinch = 0; lastMid = null;
  if (pointers.size === 0) { dragMoved = 0; downTown = null; }
});
svg.addEventListener("wheel", e => {
  e.preventDefault();
  const r = svg.getBoundingClientRect();
  zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.18 : 1 / 1.18);
}, { passive: false });

// ---------- home picker ----------
const countySel = $("countySel"), townSel = $("townSel");
COUNTIES.forEach((c, i) => countySel.add(new Option(c.name, i)));
function fillTowns(ci) {
  townSel.innerHTML = "";
  TOWNS.forEach((t, i) => { if (t.c === ci) townSel.add(new Option(t.name, i)); });
}
countySel.onchange = () => fillTowns(+countySel.value);
const dl = $("townlist");
TOWNS.forEach(t => dl.appendChild(new Option(t.county + t.name)));
function pickTown(i) {
  $("candidates").innerHTML = "";
  setPicker(i); select(i); zoomToTown(i, 3.2);
}
let lastSearchV = "";
$("search").addEventListener("change", e => {
  const v = e.target.value.trim();
  if (v === lastSearchV) return; // blur re-fires change; don't rebuild candidates mid-click
  lastSearchV = v;
  const box = $("candidates");
  box.innerHTML = "";
  if (!v) return;
  const exact = TOWNS.findIndex(t => t.county + t.name === v);
  if (exact >= 0) { pickTown(exact); return; }
  const hits = TOWNS.map((t, i) => i).filter(i => TOWNS[i].name === v);
  if (hits.length === 1) { pickTown(hits[0]); return; }
  if (hits.length > 1) {
    // Same town name in several counties (e.g. 東區 x4): let the player choose.
    const label = document.createElement("p");
    label.className = "cand-label";
    label.textContent = `有 ${hits.length} 個「${v}」，你找的是哪一個？`;
    box.appendChild(label);
    hits.forEach(i => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cand";
      b.textContent = TOWNS[i].county + TOWNS[i].name;
      b.onclick = () => pickTown(i);
      box.appendChild(b);
    });
    return;
  }
  say(`找不到「${v}」，換個寫法試試，例如「高雄市鳳山區」。`);
});
function setPicker(i) {
  countySel.value = TOWNS[i].c;
  fillTowns(TOWNS[i].c);
  townSel.value = i;
}

// ---------- game ----------
// Real-time feel, learned from territorial.io (map always changing colour),
// Plague Inc. (news ticker narrates the war), Claim Your Country / 台灣368
// (red flashing border = attackable, computer legions fill quiet hours,
// timed frenzy events). Single-player prototype: enemy is computer legions.
let state, player, homeIdx, selected = -1, timeLeft = 600, elapsed = 0;
let timer = null, botTimer = null, lastHitAt = 0, over = false;
let combo = 0, lastComboAt = 0, frenzyUntil = -1, nextFrenzyAt = 60;
let recoIdx = -1, soundOn = false, audioCtx = null, lastLand = -1;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const defaultHome = TOWNS.findIndex(t => t.county === "高雄市" && t.name === "鳳山區");
setPicker(defaultHome);

function say(s) { $("msg").textContent = s; }
function clockStr() {
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
// Live war ticker (Plague Inc. news-headline trick): the war narrates itself.
function feed(text, kind, tag) {
  const ul = $("feedList");
  const li = document.createElement("li");
  if (kind) li.className = kind;
  li.innerHTML = `<span class="t">${clockStr()}</span>`;
  li.appendChild(document.createTextNode(`[${tag || "戰況"}] ${text}`));
  ul.prepend(li);
  while (ul.children.length > 6) ul.lastChild.remove();
}
function beep(freq, dur, type) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), gn = audioCtx.createGain();
    o.type = type || "square"; o.frequency.value = freq;
    gn.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(gn).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* sound is optional */ }
}
function buzz(ms) { if (!reducedMotion && navigator.vibrate) navigator.vibrate(ms); }

// ---------- attack visuals ----------
// Projectile flies from attacker town to target, impact ring + damage number
// on hit, expanding ring + flag on capture. Effects are capped and use
// transform/opacity only, so 368 SVG paths stay smooth on cheap phones.
function fxNode(el) {
  fxLayer.appendChild(el);
  while (fxLayer.children.length > 42) fxLayer.firstChild.remove();
  return el;
}
function impactFx(idx, color, dmgText, big) {
  const t = TOWNS[idx];
  paths[idx].classList.add("hitflash");
  setTimeout(() => paths[idx].classList.remove("hitflash"), reducedMotion ? 500 : 160);
  if (reducedMotion) return; // static border flash is the reduced-motion substitute
  const ring = document.createElementNS(NS, "circle");
  ring.setAttribute("cx", t.x); ring.setAttribute("cy", t.y);
  ring.setAttribute("r", big ? 16 : 10);
  ring.setAttribute("class", "fx-ring");
  ring.setAttribute("stroke", color);
  ring.setAttribute("stroke-width", big ? 5 : 3.5);
  fxNode(ring);
  ring.animate(
    [{ transform: "scale(.25)", opacity: .95 }, { transform: `scale(${big ? 3.4 : 2.2})`, opacity: 0 }],
    { duration: big ? 700 : 450, easing: "ease-out" }).onfinish = () => ring.remove();
  if (dmgText) {
    const txt = document.createElementNS(NS, "text");
    txt.setAttribute("x", t.x); txt.setAttribute("y", t.y - 10);
    txt.setAttribute("class", "fx-dmg");
    txt.setAttribute("fill", color);
    txt.style.fontSize = (big ? 30 : 21) / Math.sqrt(Math.max(view.k, .5)) + "px";
    txt.textContent = dmgText;
    fxNode(txt);
    txt.animate(
      [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-34px)", opacity: 0 }],
      { duration: 750, easing: "ease-out" }).onfinish = () => txt.remove();
  }
  if (big) {
    const flag = document.createElementNS(NS, "text");
    flag.setAttribute("x", t.x); flag.setAttribute("y", t.y + 8);
    flag.setAttribute("class", "fx-flag");
    flag.setAttribute("fill", color);
    flag.style.fontSize = 34 / Math.sqrt(Math.max(view.k, .5)) + "px";
    flag.textContent = "⚑";
    fxNode(flag);
    flag.animate(
      [{ transform: "scale(.4)", opacity: 0 }, { transform: "scale(1.25)", opacity: 1, offset: .35 },
       { transform: "scale(1)", opacity: 1, offset: .6 }, { transform: "scale(1)", opacity: 0 }],
      { duration: 1300, easing: "ease-out" }).onfinish = () => flag.remove();
  }
}
function attackFx(fromIdx, toIdx, color, dmgText, big) {
  if (reducedMotion || fromIdx === null || fromIdx === toIdx) {
    impactFx(toIdx, color, dmgText, big);
    return;
  }
  const a = TOWNS[fromIdx], b = TOWNS[toIdx];
  const trail = document.createElementNS(NS, "line");
  trail.setAttribute("x1", a.x); trail.setAttribute("y1", a.y);
  trail.setAttribute("x2", b.x); trail.setAttribute("y2", b.y);
  trail.setAttribute("class", "fx-trail");
  trail.setAttribute("stroke", color);
  trail.setAttribute("stroke-width", 3);
  trail.setAttribute("stroke-dasharray", "7 6");
  fxNode(trail);
  trail.animate([{ opacity: .85 }, { opacity: 0 }], { duration: 420 }).onfinish = () => trail.remove();
  const shot = document.createElementNS(NS, "circle");
  shot.setAttribute("r", big ? 7 : 5);
  shot.setAttribute("class", "fx-proj");
  shot.setAttribute("fill", color);
  shot.setAttribute("stroke", "#fffdf7");
  shot.setAttribute("stroke-width", 2);
  fxNode(shot);
  const arc = Math.min(46, Math.hypot(b.x - a.x, b.y - a.y) * .28);
  const anim = shot.animate(
    [{ transform: `translate(${a.x}px,${a.y}px)` },
     { transform: `translate(${(a.x + b.x) / 2}px,${(a.y + b.y) / 2 - arc}px)`, offset: .55 },
     { transform: `translate(${b.x}px,${b.y}px)` }],
    { duration: 300, easing: "ease-in" });
  anim.onfinish = () => { shot.remove(); impactFx(toIdx, color, dmgText, big); };
}
// Nearest town owned by `faction` bordering idx — where the shot comes from.
function sourceTown(faction, idx) {
  const nb = TOWNS[idx].nb.filter(j => state.owner[j] === faction);
  return nb.length ? nb[0] : null;
}

function recommended() {
  const atk = GameCore.attackable(state, TOWNS, player);
  if (!atk.length) return -1;
  // Weak AND near home: a mountain-border town on the far side of the island
  // may be weakest on paper but a new player will never find it.
  const home = TOWNS[homeIdx];
  const score = i => state.hp[i] +
    Math.hypot(TOWNS[i].x - home.x, TOWNS[i].y - home.y) * 1.25;
  return atk.reduce((best, i) => score(i) < score(best) ? i : best, atk[0]);
}
function mixColor(hex, target, amt) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const t = [1, 3, 5].map(i => parseInt(target.slice(i, i + 2), 16));
  return "#" + c.map((v, i) => Math.round(v + (t[i] - v) * amt)
    .toString(16).padStart(2, "0")).join("");
}
function townFill(i, atk) {
  // Dusk war-table palette: player territory glows navy-blue by HP,
  // attackable front towns burn red-orange, the rest of the island
  // falls back to muted warm slate so the front reads at a glance.
  if (state.owner[i] === player)
    return mixColor("#7fb2e0", "#1d5fa8", Math.max(0, Math.min(1, state.hp[i] / 100)));
  const base = COUNTIES[state.owner[i]].color;
  return atk.has(i) ? mixColor(base, "#c22e22", .36) : mixColor(base, "#5d6a72", .62);
}
function renderTowns(changed) {
  const atk = new Set(GameCore.attackable(state, TOWNS, player));
  recoIdx = recommended();
  ensureQuest();
  if (questIdx >= 0 && !over) {
    questArrow.style.display = "";
    questArrow.setAttribute("x", TOWNS[questIdx].x);
    questArrow.setAttribute("y", TOWNS[questIdx].y - 16);
  } else questArrow.style.display = "none";
  TOWNS.forEach((t, i) => {
    paths[i].classList.toggle("atk", atk.has(i));
    paths[i].classList.toggle("reco", i === recoIdx);
    paths[i].classList.toggle("threat",
      state.owner[i] === player && state.hp[i] < 45 && t.nb.some(j => state.owner[j] !== player));
    paths[i].classList.toggle("shielded", i === homeIdx && elapsed < shieldUntil);
    paths[i].classList.toggle("boss-target", i === bossTarget && elapsed < bossUntil);
    paths[i].classList.toggle("protected", elapsed < (protectedUntil[i] || 0));
    townLabels[i].classList.toggle("front",
      atk.has(i) || i === homeIdx || i === selected || i === questIdx);
    if (changed && !changed.has(i) && i !== selected && !atk.has(i) && state.owner[i] !== player) return;
    paths[i].setAttribute("fill", townFill(i, atk));
    paths[i].classList.toggle("sel", i === selected);
    paths[i].classList.toggle("home", i === homeIdx);
  });
  hatchLayer.innerHTML = [...atk].map(i => `<path d="${TOWNS[i].d}" fill="url(#hatch)"/>`).join("");
  if (units.length) ensureUnits();
  placeHomeFlag();
  const reco = $("reco");
  if (recoIdx >= 0 && !over) {
    reco.disabled = false;
    reco.textContent = `鎖定前線：${TOWNS[recoIdx].name}`;
  } else { reco.disabled = true; reco.textContent = "無可打敵區"; }
}
function renderPanel() {
  const mine = state.owner.filter(o => o === player).length;
  const landEl = $("land");
  if (mine !== lastLand) {
    landEl.textContent = mine;
    if (lastLand >= 0 && !reducedMotion) {
      landEl.classList.remove("pop"); void landEl.offsetWidth; landEl.classList.add("pop");
    }
    lastLand = mine;
  }
  $("caps").textContent = state.captures;
  $("coins").textContent = char.coins;
  updateGoalbar();
  $("clicks").textContent = state.clicks;
  $("homeHpFill").style.width =
    (state.owner[homeIdx] === player ? state.hp[homeIdx] : 0) + "%";
  drawMinimap();
  const mm = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const ss = String(timeLeft % 60).padStart(2, "0");
  $("clock").textContent = over ? "結算" : `${mm}:${ss}`;
  const fullRank = GameCore.ranking(state, COUNTIES);
  const myRankNow = fullRank.findIndex(r => r.county === player) + 1;
  $("rankMini").innerHTML = fullRank.slice(0, 3).map((r, i) =>
    `<div class="${r.county === player ? "me" : ""}">${i + 1}. <span class="dot" style="background:${COUNTIES[r.county].color}"></span>${r.name} ${r.towns}區</div>`
  ).join("") + (myRankNow > 3
    ? `<div class="me">${myRankNow}. ${COUNTIES[player].name} ${fullRank[myRankNow - 1].towns}區（我方）</div>` : "");
  $("rank").innerHTML = fullRank.slice(0, 8).map(r =>
    `<li class="${r.county === player ? "me" : ""}"><span class="dot" style="background:${COUNTIES[r.county].color}"></span><span class="n">${r.name}${r.county === player ? "（我方）" : ""}</span><span class="v">${r.towns} 區</span></li>`
  ).join("");
  if (selected >= 0) {
    const t = TOWNS[selected], own = state.owner[selected];
    $("selName").textContent = t.county + t.name + (selected === homeIdx ? "（家鄉）" : "");
    $("selInfo").textContent = own === player
      ? `我方領地，血量 ${state.hp[selected]}。點它或按住按鈕幫它補血。`
      : `${COUNTIES[own].name}領地，血量 ${state.hp[selected]}。` +
        (GameCore.isAttackable(state, TOWNS, player, selected)
          ? "跟我方接壤，點它直接打！" : "沒跟我方接壤，先打下它旁邊的鄉鎮。");
    $("hpFill").style.width = state.hp[selected] + "%";
    selLabel.setAttribute("x", t.x); selLabel.setAttribute("y", t.y - 8);
    selLabel.textContent = t.name;
    const act = $("act");
    if (over) { act.disabled = true; act.textContent = "結算"; }
    else if (own === player) { act.disabled = false; act.textContent = "補血"; }
    else if (GameCore.isAttackable(state, TOWNS, player, selected)) {
      act.disabled = false;
      act.textContent = combo >= 5 ? `攻擊 x${combo}` : "攻擊";
    } else { act.disabled = true; act.textContent = "打不到"; }
    act.title = `目標 ${t.county}${t.name}，按住連打`;
  }
  updateAlarm();
}
function updateAlarm() {
  const alarm = $("alarm");
  if (over) { alarm.hidden = true; return; }
  const homeHp = state.hp[homeIdx], homeOwned = state.owner[homeIdx] === player;
  const weakest = TOWNS.map((t, i) => i)
    .filter(i => state.owner[i] === player && state.hp[i] < 20 &&
      TOWNS[i].nb.some(j => state.owner[j] !== player))
    .sort((a, b) => state.hp[a] - state.hp[b])[0];
  if (!homeOwned) {
    $("alarmText").textContent = `家鄉${TOWNS[homeIdx].name}被攻陷了，搶回來有 1.5 倍！`;
    alarm.hidden = false;
  } else if (homeHp < 60) {
    $("alarmText").textContent = `家鄉${TOWNS[homeIdx].name}告急，血量只剩 ${homeHp}！`;
    alarm.hidden = false;
  } else if (weakest !== undefined) {
    const atkF = TOWNS[weakest].nb.map(j => state.owner[j]).find(o => o !== player);
    $("alarmText").textContent =
      `${COUNTIES[atkF].name}正在打${TOWNS[weakest].name}，血量只剩 ${state.hp[weakest]}！`;
    alarm.hidden = false;
  } else alarm.hidden = true;
  // Alarm sits under the clock (CSS), no JS pinning needed.
}
$("defendBtn").onclick = () => {
  let target = homeIdx;
  if (state.owner[homeIdx] === player && state.hp[homeIdx] >= 60) {
    const weak = TOWNS.map((t, i) => i)
      .filter(i => state.owner[i] === player && TOWNS[i].nb.some(j => state.owner[j] !== player))
      .sort((a, b) => state.hp[a] - state.hp[b])[0];
    if (weak !== undefined) target = weak;
  }
  select(target); zoomToTown(target, 3.2);
};
function select(i) { selected = i; renderTowns(new Set([i])); renderPanel(); }
// Tap a town: attackable enemy or own town = hit it right away (one step,
// like Claim Your Country). Non-adjacent enemy just gets selected/inspected.
function tapTown(i) {
  select(i);
  if (over) return;
  if (state.owner[i] === player || GameCore.isAttackable(state, TOWNS, player, i)) playerHit();
}
$("reco").onclick = () => {
  if (recoIdx < 0) return;
  select(recoIdx); zoomToTown(recoIdx, 3.0);
  say(`推薦目標：${TOWNS[recoIdx].county}${TOWNS[recoIdx].name}，血量 ${state.hp[recoIdx]}，點它或按住攻擊鈕連打。`);
};
$("soundBtn").onclick = () => {
  soundOn = !soundOn;
  $("soundBtn").textContent = soundOn ? "音效開" : "音效關";
  $("soundBtn").setAttribute("aria-pressed", String(soundOn));
  if (soundOn) beep(660, .12, "triangle");
};

function playerHit() {
  if (over || selected < 0) return;
  const now = performance.now();
  if (now - lastHitAt < 125) return; // 每秒最多算 8 下，跟正式版同規則
  lastHitAt = now;
  combo = now - lastComboAt < 1400 ? combo + 1 : 1;
  lastComboAt = now;
  state.clicks++;
  const frenzy = elapsed < frenzyUntil;
  const dmg = (12 + (char.lv - 1) * 2 + (combo >= 8 ? 3 : 0)) * (frenzy ? 2 : 1);
  const from = sourceTown(player, selected);
  const before = state.hp[selected];
  const ev = GameCore.applyHit(state, TOWNS, player, selected, dmg, homeIdx);
  const dealt = ev.type === "heal" ? ev.hp - before : before - Math.max(ev.hp, 0);
  attackFx(from, selected, COUNTIES[player].color,
    ev.type === "heal" ? `+${dealt}` : `-${Math.max(dealt, 1)}`, ev.type === "capture");
  beep(ev.type === "capture" ? 880 : 440 + Math.min(combo, 12) * 22, .09, "square");
  if (ev.type === "capture") {
    state.captures++;
    buzz(70);
    feed(`你攻下${TOWNS[selected].county}${TOWNS[selected].name}！`, "good", "陣營");
    say(`攻下${TOWNS[selected].county}${TOWNS[selected].name}了！新接壤的敵區已經亮起來，下一個目標也換了。`);
    chargeFx(from, selected);
    onPlayerCapture(selected);
    renderTowns(new Set([selected]));
  }
  renderPanel();
}
// Hold the button to keep firing (still capped at 8 hits/sec).
let holdTimer = null;
$("act").addEventListener("pointerdown", e => {
  e.preventDefault();
  // Capture the pointer so sliding off the button mid-hold keeps firing,
  // and suppress the iOS long-press menu (CSS -webkit-touch-callout:none).
  try { $("act").setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
  playerHit();
  clearInterval(holdTimer);
  holdTimer = setInterval(playerHit, 130);
});
["pointerup", "pointercancel"].forEach(ev =>
  $("act").addEventListener(ev, () => clearInterval(holdTimer)));
$("act").addEventListener("contextmenu", e => e.preventDefault());
$("act").addEventListener("click", e => { if (e.detail === 0) playerHit(); }); // keyboard

// Computer legions: several fronts at once, map never sits still.
function botVolley() {
  if (over) return;
  const fronts = Math.min(5 + Math.floor(elapsed / 30), 9);
  const changed = new Set();
  for (let n = 0; n < fronts; n++) {
    const pairs = [];
    TOWNS.forEach((t, i) => t.nb.forEach(j => {
      if (state.owner[i] !== state.owner[j]) pairs.push([i, j]);
    }));
    if (!pairs.length) break;
    const vsPlayer = pairs.filter(p => state.owner[p[1]] === player);
    let pool = vsPlayer.length && Math.random() < .12 ? vsPlayer : pairs;
    // Focus fire: half the time legions pile onto the weakest border towns,
    // so towns actually fall and the map visibly changes colour.
    if (Math.random() < .55)
      pool = [...pool].sort((a, b) => state.hp[a[1]] - state.hp[b[1]]).slice(0, 14);
    const [src, dst] = pool[Math.floor(Math.random() * pool.length)];
    if (dst === homeIdx && elapsed < shieldUntil) continue; // 護盾免疫
    if (elapsed < (protectedUntil[dst] || 0)) continue; // 剛易主保護期
    const attacker = state.owner[src];
    // Legions hit each other hard (map keeps changing) but pull punches on
    // the player, so defending is tense rather than hopeless.
    const dmg = state.owner[dst] === player
      ? 7 + Math.floor(Math.random() * 6)
      : 13 + Math.floor(Math.random() * 10);
    const ev = GameCore.applyHit(state, TOWNS, attacker, dst, dmg, -1);
    const nearPlayer = state.owner[dst] === player || ev.from === player ||
      TOWNS[dst].nb.some(j => state.owner[j] === player);
    if (nearPlayer || ev.type === "capture")
      attackFx(src, dst, COUNTIES[attacker].color, null, ev.type === "capture");
    if (ev.type === "capture") {
      changed.add(dst);
      if (ev.from === player) {
        buzz([40, 40, 40]); hurtFlash();
        if (dst === homeIdx) splash("家鄉被攻陷了！", "bad");
        beep(196, .22, "sawtooth");
        feed(`我方${TOWNS[dst].name}被${COUNTIES[ev.to].name}攻陷！`, "bad");
        say(`${TOWNS[dst].county}${TOWNS[dst].name}被${COUNTIES[ev.to].name}攻陷了，看地圖上的紅色警報，點它奪回來！`);
      } else if (ev.to !== player && Math.random() < .5) {
        feed(`${COUNTIES[ev.to].name}攻下${TOWNS[dst].name}（原屬${COUNTIES[ev.from].name}）`);
      }
    }
  }
  // Boss event: the invading legion focus-fires its target town.
  if (elapsed < bossUntil && bossTarget >= 0 && state.owner[bossTarget] === player &&
      elapsed >= (protectedUntil[bossTarget] || 0) &&
      !(bossTarget === homeIdx && elapsed < shieldUntil)) {
    for (let n = 0; n < 2; n++) {
      const ev = GameCore.applyHit(state, TOWNS, bossFaction, bossTarget,
        6 + Math.floor(Math.random() * 6), -1);
      attackFx(sourceTown(bossFaction, bossTarget), bossTarget,
        COUNTIES[bossFaction].color, null, ev.type === "capture");
      if (ev.type === "capture") {
        changed.add(bossTarget);
        buzz([40, 40, 40]);
        feed(`強敵攻陷${TOWNS[bossTarget].name}！`, "bad", "系統");
        break;
      }
    }
  }
  if (changed.size) renderTowns(changed);
  renderPanel();
}

function start() {
  homeIdx = +townSel.value;
  player = TOWNS[homeIdx].c;
  state = GameCore.createState(TOWNS);
  // Border towns start worn down unevenly, so the first captures land within
  // seconds of opening the page instead of minutes.
  TOWNS.forEach((t, i) => {
    if (t.nb.some(j => TOWNS[j].c !== t.c)) state.hp[i] = 48 + Math.floor(Math.random() * 48);
  });
  timeLeft = 600; elapsed = 0; over = false; combo = 0;
  frenzyUntil = -1; nextFrenzyAt = 60; lastLand = -1;
  questStep = 0; questIdx = -1; mainQuestIdx = 0;
  shieldUntil = -1; bossTarget = -1; bossUntil = -1; bossWarned = false;
  nextBossAt = 100; homeHeldSince = 0; protectedUntil = {}; nextAirdropAt = 75;
  selected = homeIdx;
  $("feedList").innerHTML = "";
  fxLayer.innerHTML = "";
  renderTowns(null); renderPanel();
  ensureUnits(); placeCastle();
  zoomToTown(homeIdx, warzoneK());
  feed(`開戰！你是${COUNTIES[player].name}，守住${TOWNS[homeIdx].name}。`, "good", "系統");
  feed("紅框閃爍的是敵區，點下去直接打。", null, "系統");
  say(`開戰！你是${COUNTIES[player].name}，家鄉${TOWNS[homeIdx].name}。點閃紅框的敵區直接攻擊，按住攻擊鈕連打。`);
  renderChar(); renderSkills(); renderQuestList();
  clearInterval(timer); clearInterval(botTimer); warRunning = false;
  let seen = false;
  try { seen = localStorage.getItem("ttw-guide-seen") === "1"; } catch (e) { /* private mode */ }
  if (!seen) showGuide(); else beginWar();
}
function tick() {
  if (over) return;
  timeLeft--; elapsed++;
  const chip = $("eventChip");
  if (elapsed >= nextFrenzyAt && elapsed >= frenzyUntil) {
    frenzyUntil = elapsed + 20;
    nextFrenzyAt = elapsed + 95;
    feed("攻擊加倍時間！20 秒內你打人變兩倍痛！", "good", "系統");
    beep(990, .18, "triangle");
  }
  if (elapsed < frenzyUntil) {
    chip.textContent = `攻擊加倍 ${frenzyUntil - elapsed}s`;
    chip.classList.add("frenzy");
  } else {
    chip.textContent = `攻擊加倍 ${nextFrenzyAt - elapsed}s後`;
    chip.classList.remove("frenzy");
  }
  bossTick();
  if (elapsed >= nextAirdropAt) {
    nextAirdropAt = elapsed + 90;
    const mine = TOWNS.map((t, i) => i).filter(i => state.owner[i] === player);
    if (mine.length) {
      const idx = mine[Math.floor(Math.random() * mine.length)];
      state.hp[idx] = Math.min(100, state.hp[idx] + 30);
      impactFx(idx, "#b8860b", "空投 +30", true);
      if (Math.random() < .5) { char.heal++; feed(`空投落在${TOWNS[idx].name}：補血 +30、補血包 +1。`, "good", "系統"); }
      else { addCoins(40); feed(`空投落在${TOWNS[idx].name}：補血 +30、金幣 +40。`, "good", "系統"); }
      saveChar(); renderChar(); renderSkills();
    }
  }
  checkMainQuests();
  renderSkills();
  if (timeLeft <= 0) {
    over = true;
    clearInterval(timer); clearInterval(botTimer);
    const rank = GameCore.ranking(state, COUNTIES);
    const myRank = rank.findIndex(r => r.county === player) + 1;
    feed(`結算：冠軍${rank[0].name}，我方第 ${myRank} 名。`, "good", "系統");
    splash(`結算第 ${myRank} 名`);
    say(`結算：冠軍是${rank[0].name}（${rank[0].towns} 區），我方${COUNTIES[player].name}第 ${myRank} 名。正式版每晚八點開戰、連打 7 晚累積，今晚輸了明晚討回來。`);
  }
  renderPanel();
}
function openSheet(id) {
  $("drawer").hidden = id !== "drawer";
  $("info").hidden = id !== "info";
  $("charDrawer").hidden = id !== "charDrawer";
  $("scrim").hidden = !id;
  if (id === "charDrawer") { renderChar(); renderQuestList(); }
}
$("menuBtn").onclick = () => openSheet("drawer");
$("charCard").onclick = () => openSheet("charDrawer");
$("replayGuide").onclick = () => { openSheet(null); showGuide(); };
$("infoBtn").onclick = () => openSheet("info");
$("scrim").onclick = () => openSheet(null);
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => openSheet(null));
$("start").onclick = () => { openSheet(null); start(); };

$("share").onclick = async () => {
  const mine = state ? state.owner.filter(o => o === player).length : 0;
  const home = TOWNS[homeIdx];
  const txt = `${home.county}${home.name}告急！我們${home.county}只剩 ${mine} 個鄉鎮，今晚八點開戰，快來幫忙守家鄉——點開就能玩，不用註冊。`;
  openSheet(null);
  try {
    await navigator.clipboard.writeText(txt);
    say("求援文已複製，貼到 Threads 或 LINE 就能拉人。正式版會自動附上遊戲連結和戰況圖。");
  } catch (e) { say(txt); }
};

let lastMapSize = null;
window.addEventListener("resize", () => {
  // Keep the current view centre and zoom; only the first load fits the map.
  const r = svg.getBoundingClientRect();
  if (lastMapSize && (r.width !== lastMapSize.w || r.height !== lastMapSize.h)) {
    const cx = (lastMapSize.w / 2 - view.x) / view.k;
    const cy = (lastMapSize.h / 2 - view.y) / view.k;
    view.x = r.width / 2 - cx * view.k;
    view.y = r.height / 2 - cy * view.k;
    applyView();
  }
  lastMapSize = { w: r.width, h: r.height };
  if (state) { updateAlarm(); lastMinimapAt = 0; drawMinimap(); }
});
// ---------- MMO RPG layer ----------
// Character, levels, skills, quests, loot, boss events. Still a single-player
// prototype: the world channel is system/faction war reports from computer
// legions, never fake human chat. Progress persists in localStorage.
let questStep = 0, questIdx = -1, mainQuestIdx = 0, homeHeldSince = 0;
let shieldUntil = -1, bossTarget = -1, bossFaction = -1, bossUntil = -1;
let protectedUntil = {}, nextAirdropAt = 75;
let nextBossAt = 100, bossWarned = false, warRunning = false;
const TITLES = [[8, "王者"], [5, "領主"], [3, "守護者"], [2, "守衛"], [1, "新兵"]];
const char = { name: "守護者", lv: 1, exp: 0, coins: 0, heal: 1, boost: 0,
               contrib: 0, daily: null };
try {
  const saved = JSON.parse(localStorage.getItem("ttw-char") || "null");
  if (saved) Object.assign(char, saved);
} catch (e) { /* private mode: play session-only */ }
function saveChar() {
  try { localStorage.setItem("ttw-char", JSON.stringify(char)); } catch (e) { /* ignore */ }
}
function expNeed(lv) { return 60 + (lv - 1) * 70; }
function titleOf(lv) { return TITLES.find(([n]) => lv >= n)[1]; }
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }
function daily() {
  if (!char.daily || char.daily.date !== todayStr())
    char.daily = { date: todayStr(), captures: 0, skills: 0, claimed: {} };
  return char.daily;
}
daily();

let splashTimer = null;
function splash(text, kind) {
  const el = $("splash");
  el.textContent = text;
  el.className = "splash show" + (kind ? " " + kind : "");
  clearTimeout(splashTimer);
  splashTimer = setTimeout(() => { el.className = "splash"; }, reducedMotion ? 1600 : 1500);
}
function gainExp(n, why) {
  char.exp += n;
  while (char.exp >= expNeed(char.lv)) {
    char.exp -= expNeed(char.lv);
    char.lv++;
    splash(`升級！Lv${char.lv} ${titleOf(char.lv)}`, "level");
    feed(`你升到 Lv${char.lv}，攻擊力變強了！`, "good", "系統");
    beep(1175, .25, "triangle"); buzz([60, 40, 60]);
    const unlocked = SKILLS.find(sk => sk.unlock === char.lv);
    if (unlocked) setTimeout(() => splash(`學會新技能：${unlocked.name}！`), 1600);
  }
  if (why) feed(`經驗 +${n}（${why}）`, null, "系統");
  saveChar(); renderChar();
}
function addCoins(n) {
  char.coins += n; saveChar(); renderChar();
  const el = $("coins");
  el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
}
function renderChar() {
  const initial = COUNTIES[player].name[0];
  $("charBadge").textContent = initial;
  $("charBadge").style.background = COUNTIES[player].color;
  $("charBadge2").textContent = initial;
  $("charBadge2").style.background = COUNTIES[player].color;
  $("charName").textContent = char.name;
  $("charName2").textContent = char.name;
  $("charLv").textContent = "Lv" + char.lv;
  $("charTitle").textContent = titleOf(char.lv);
  const pct = Math.min(100, char.exp / expNeed(char.lv) * 100) + "%";
  $("expFill").style.width = pct;
  $("expFill2").style.width = pct;
  $("charSub").textContent =
    `Lv${char.lv}・經驗 ${char.exp}/${expNeed(char.lv)}・攻擊力 ${12 + (char.lv - 1) * 2}`;
  $("charFaction").textContent =
    `陣營：${COUNTIES[player].name}・貢獻 ${char.contrib}・金幣 ${char.coins}`;
  $("bagLine").textContent =
    `補血包 ${char.heal}・攻擊加倍卡 ${char.boost}（在地圖下方快捷欄點了就用）`;
  $("coins").textContent = char.coins;
}
$("nameSave").onclick = () => {
  const v = $("nameInput").value.trim().slice(0, 10);
  if (!v) return;
  char.name = v; saveChar(); renderChar();
  feed(`你改名為「${v}」。`, null, "系統");
};

// --- quests ---
function ensureQuest() {
  if (!state || questStep >= 3) { if (questStep >= 3) questIdx = -1; return; }
  if (questIdx < 0 || state.owner[questIdx] === player ||
      !GameCore.isAttackable(state, TOWNS, player, questIdx))
    questIdx = recommended();
}
const MAIN_QUESTS = [
  { id: "cap3", text: () => `攻下指定鄉鎮（${questStep}/3）`, done: () => questStep >= 3, exp: 0, coins: 0 },
  { id: "land45", text: () => `領地擴張到 45 區（目前 ${landCount()}）`, done: () => landCount() >= 45, exp: 60, coins: 50 },
  { id: "home3", text: () => `守住家鄉 3 分鐘（${Math.min(180, elapsed - homeHeldSince)} 秒）`,
    done: () => state.owner[homeIdx] === player && elapsed - homeHeldSince >= 180, exp: 80, coins: 60 },
  { id: "lv3", text: () => `升到 Lv3 學護盾（目前 Lv${char.lv}）`, done: () => char.lv >= 3, exp: 50, coins: 50 },
  { id: "land60", text: () => `領地擴張到 60 區（目前 ${landCount()}）`, done: () => landCount() >= 60, exp: 120, coins: 100 },
];
const DAILY_QUESTS = [
  { id: "d-cap5", text: () => `今日攻下 5 個鄉鎮（${daily().captures}/5）`,
    done: () => daily().captures >= 5, exp: 60, coins: 60 },
  { id: "d-skill3", text: () => `今日施放技能 3 次（${daily().skills}/3）`,
    done: () => daily().skills >= 3, exp: 40, coins: 40 },
];
function landCount() { return state ? state.owner.filter(o => o === player).length : 0; }
function checkMainQuests() {
  if (state.owner[homeIdx] !== player) homeHeldSince = elapsed;
  while (mainQuestIdx < MAIN_QUESTS.length && MAIN_QUESTS[mainQuestIdx].done()) {
    const q = MAIN_QUESTS[mainQuestIdx++];
    if (q.exp || q.coins) {
      splash("主線任務完成！");
      feed(`主線任務完成，獎勵經驗 ${q.exp}、金幣 ${q.coins}。`, "good", "系統");
      addCoins(q.coins); gainExp(q.exp, "主線任務");
    }
    renderQuestList();
  }
  DAILY_QUESTS.forEach(q => {
    if (q.done() && !daily().claimed[q.id]) {
      daily().claimed[q.id] = 1; saveChar();
      splash("每日任務完成！");
      feed(`每日任務完成，獎勵經驗 ${q.exp}、金幣 ${q.coins}。`, "good", "系統");
      addCoins(q.coins); gainExp(q.exp, "每日任務");
      renderQuestList();
    }
  });
}
function renderQuestList() {
  const rows = MAIN_QUESTS.map((q, i) =>
    `<li><span class="tag">主線</span><span class="${i < mainQuestIdx ? "done" : ""}">${q.text()}</span>` +
    `<span class="rw">${i < mainQuestIdx ? "完成" : `經驗${q.exp}・金幣${q.coins}`}</span></li>`);
  DAILY_QUESTS.forEach(q => {
    const done = !!daily().claimed[q.id];
    rows.push(`<li><span class="tag">每日</span><span class="${done ? "done" : ""}">${q.text()}</span>` +
      `<span class="rw">${done ? "完成" : `經驗${q.exp}・金幣${q.coins}`}</span></li>`);
  });
  $("questList").innerHTML = rows.join("");
}
let lastGoalText = "";
function updateGoalbar() {
  const bar = $("goalbar");
  const rank = GameCore.ranking(state, COUNTIES);
  const myRank = rank.findIndex(r => r.county === player) + 1;
  let text, boss = false;
  if (elapsed < bossUntil && bossTarget >= 0) {
    text = `強敵入侵：守住${TOWNS[bossTarget].name} ${bossUntil - elapsed} 秒！`;
    boss = true;
  } else if (questStep < 3 && questIdx >= 0) {
    text = `任務 ${questStep + 1}/3：攻下${TOWNS[questIdx].county}${TOWNS[questIdx].name}` +
           `（血量 ${state.hp[questIdx]}）｜第 ${myRank} 名`;
  } else if (mainQuestIdx < MAIN_QUESTS.length) {
    text = `主線：${MAIN_QUESTS[mainQuestIdx].text()}｜第 ${myRank} 名・佔全台 ${Math.round(landCount() / 368 * 100)}%`;
  } else {
    const diff = myRank > 1 ? rank[myRank - 2].towns - landCount() + 1 : 0;
    text = `目標：攻下更多鄉鎮，守住${TOWNS[homeIdx].name}｜第 ${myRank} 名・佔全台 ` +
           `${Math.round(landCount() / 368 * 100)}%` + (diff ? `・再攻 ${diff} 區追上第 ${myRank - 1} 名` : "・守住領先！");
  }
  if (text !== lastGoalText) { bar.textContent = text; lastGoalText = text; }
  bar.classList.toggle("boss", boss);
}

// --- loot on capture ---
function onPlayerCapture(idx) {
  protectedUntil[idx] = elapsed + 8; // 剛攻下有 8 秒保護，電腦軍團打不回來
  char.contrib += 10;
  daily().captures++;
  const coins = 10 + Math.floor(Math.random() * 16);
  addCoins(coins);
  let drop = `金幣 +${coins}`;
  const roll = Math.random();
  if (roll < .35) { char.heal++; drop += "、補血包 +1"; }
  else if (roll < .55) { char.boost++; drop += "、攻擊加倍卡 +1"; }
  feed(`掉落：${drop}`, "good", "系統");
  gainExp(30, "攻下鄉鎮");
  if (idx === questIdx && questStep < 3) {
    questStep++; questIdx = -1;
    splash(`任務完成！攻下${TOWNS[idx].name}！`);
    gainExp(40, "新手任務");
    if (questStep >= 3) setTimeout(() => splash("新手任務全完成，繼續擴張！"), 1600);
  } else {
    splash(`攻下${TOWNS[idx].name}！`);
  }
  saveChar(); renderChar(); renderSkills(); renderQuestList();
}

// --- skills & items ---
const SKILLS = [
  { id: "cannon", name: "炮擊", sub: "大傷害", unlock: 1, cd: 20, readyAt: 0,
    cast() {
      const target = (selected >= 0 && state.owner[selected] !== player &&
        GameCore.isAttackable(state, TOWNS, player, selected)) ? selected : questIdx;
      if (target < 0) { say("炮擊要先選一個打得到的敵區，或先接任務目標。"); return false; }
      select(target);
      const ev = GameCore.applyHit(state, TOWNS, player, target, 45 + char.lv * 5, homeIdx);
      // Barrage: shells rain in from every nearby friendly town.
      const guns = TOWNS.map((t, i) => i)
        .filter(i => state.owner[i] === player)
        .sort((a, b) => Math.hypot(TOWNS[a].x - TOWNS[target].x, TOWNS[a].y - TOWNS[target].y) -
                        Math.hypot(TOWNS[b].x - TOWNS[target].x, TOWNS[b].y - TOWNS[target].y))
        .slice(0, 7);
      guns.forEach((src, n) => setTimeout(() =>
        attackFx(src, target, "#ffb35c", n === 0 ? `-${45 + char.lv * 5}` : null,
                 ev.type === "capture" && n === guns.length - 1), n * 110));
      if (ev.type === "capture") chargeFx(homeIdx, target);
      splash(`炮擊${TOWNS[target].name}！`);
      beep(140, .3, "sawtooth"); buzz(90);
      if (ev.type === "capture") { state.captures++; onPlayerCapture(target); }
      renderTowns(new Set([target])); renderPanel();
      return true;
    } },
  { id: "supply", name: "補給", sub: "全線回血", unlock: 2, cd: 35, readyAt: 0,
    cast() {
      let n = 0;
      TOWNS.forEach((t, i) => {
        if (state.owner[i] === player && state.hp[i] < 100) {
          state.hp[i] = Math.min(100, state.hp[i] + 18);
          if (n < 10) impactFx(i, "#3ddc84", "+18", false);
          n++;
        }
      });
      splash("全線補給！");
      feed(`補給送達，${n} 個鄉鎮回血。`, "good", "陣營");
      beep(784, .2, "triangle"); buzz(50);
      renderPanel();
      return true;
    } },
  { id: "shield", name: "護盾", sub: "家鄉免疫", unlock: 3, cd: 45, readyAt: 0,
    cast() {
      shieldUntil = elapsed + 15;
      impactFx(homeIdx, "#5ec8ff", "護盾", true);
      if (!reducedMotion) {
        const t = TOWNS[homeIdx];
        const dome = document.createElementNS(NS, "ellipse");
        dome.setAttribute("cx", t.x); dome.setAttribute("cy", t.y);
        dome.setAttribute("rx", 26); dome.setAttribute("ry", 17);
        dome.setAttribute("class", "fx-ring");
        dome.setAttribute("stroke", "#5ec8ff");
        dome.setAttribute("stroke-width", 2.4);
        dome.setAttribute("fill", "rgba(94,200,255,.14)");
        fxNode(dome);
        dome.animate([{ opacity: 0 }, { opacity: 1, offset: .15 },
                      { opacity: .75, offset: .7 }, { opacity: 0 }],
                     { duration: 3000, easing: "ease-out" }).onfinish = () => dome.remove();
      }
      splash(`${TOWNS[homeIdx].name}護盾開啟！`);
      feed(`家鄉${TOWNS[homeIdx].name}護盾 15 秒，敵人打不進來。`, "good", "陣營");
      beep(1047, .25, "sine"); buzz(50);
      renderTowns(new Set([homeIdx])); renderPanel();
      return true;
    } },
];
function useItem(kind) {
  if (over) return;
  if (kind === "heal") {
    if (char.heal <= 0) return;
    const target = (selected >= 0 && state.owner[selected] === player) ? selected : homeIdx;
    if (state.owner[target] !== player) { say("家鄉被攻陷了，補血包用不上，先搶回來！"); return; }
    char.heal--;
    state.hp[target] = Math.min(100, state.hp[target] + 40);
    impactFx(target, "#2f855a", "+40", false);
    splash(`${TOWNS[target].name}補血 +40`);
    beep(659, .18, "triangle");
  } else {
    if (char.boost <= 0) return;
    char.boost--;
    frenzyUntil = Math.max(frenzyUntil, elapsed + 20);
    splash("攻擊加倍 20 秒！");
    feed("你用了攻擊加倍卡，20 秒內打人變兩倍痛！", "good", "系統");
    beep(990, .2, "triangle");
  }
  saveChar(); renderChar(); renderSkills(); renderPanel();
}
function renderSkills() {
  const row = $("skillRow");
  if (!row) return;
  const btns = SKILLS.map(sk => {
    const locked = char.lv < sk.unlock;
    const left = Math.ceil(sk.readyAt - elapsed);
    const dis = locked || left > 0 || over;
    const sub = locked ? `Lv${sk.unlock} 解鎖` : left > 0 ? `冷卻 ${left}s` : sk.sub;
    return `<button type="button" data-skill="${sk.id}" ${dis ? "disabled" : ""} ` +
      `class="${!dis ? "ready" : ""}">${sk.name}<small>${sub}</small></button>`;
  });
  btns.push(`<button type="button" data-item="heal" ${char.heal <= 0 || over ? "disabled" : ""}>補血包<small>x${char.heal}</small></button>`);
  btns.push(`<button type="button" data-item="boost" ${char.boost <= 0 || over ? "disabled" : ""}>加倍卡<small>x${char.boost}</small></button>`);
  row.innerHTML = btns.join("");
  row.querySelectorAll("[data-skill]").forEach(b => b.onclick = () => {
    const sk = SKILLS.find(x => x.id === b.dataset.skill);
    if (sk.cast()) {
      sk.readyAt = elapsed + sk.cd;
      daily().skills++; saveChar();
      checkMainQuests(); renderSkills(); renderQuestList();
    }
  });
  row.querySelectorAll("[data-item]").forEach(b => b.onclick = () => useItem(b.dataset.item));
}

// --- boss / world event ---
function bossTick() {
  if (elapsed >= nextBossAt - 15 && elapsed < nextBossAt && !bossWarned) {
    bossWarned = true;
    feed("強敵軍團集結中，15 秒後入侵邊境！", "bad", "系統");
    splash("強敵集結中…", "bad");
    beep(220, .3, "sawtooth");
  }
  if (elapsed >= nextBossAt && bossTarget < 0) {
    const borders = TOWNS.map((t, i) => i).filter(i =>
      state.owner[i] === player && TOWNS[i].nb.some(j => state.owner[j] !== player));
    if (borders.length) {
      bossTarget = borders.sort((a, b) => state.hp[a] - state.hp[b])[0];
      bossFaction = TOWNS[bossTarget].nb.map(j => state.owner[j]).find(o => o !== player);
      bossUntil = elapsed + 45;
      splash(`強敵入侵！守住${TOWNS[bossTarget].name}！`, "bad");
      feed(`${COUNTIES[bossFaction].name}軍團集結，猛攻${TOWNS[bossTarget].county}${TOWNS[bossTarget].name}，守住 45 秒有大獎勵！`, "bad", "系統");
      beep(196, .4, "sawtooth"); buzz([80, 50, 80]);
      select(bossTarget); zoomToTown(bossTarget, 3.0);
      renderTowns(new Set([bossTarget]));
    } else nextBossAt = elapsed + 60;
  }
  if (bossTarget >= 0 && elapsed >= bossUntil) {
    if (state.owner[bossTarget] === player) {
      splash("守住了！強敵退散！");
      feed(`守住${TOWNS[bossTarget].name}，獎勵經驗 80、金幣 80、補血包 +1。`, "good", "系統");
      char.heal++; addCoins(80); gainExp(80, "擊退強敵");
    } else {
      splash("邊境失守…", "bad");
      feed(`${TOWNS[bossTarget].name}被強敵攻陷，整軍再戰。`, "bad", "系統");
    }
    renderTowns(new Set([bossTarget]));
    bossTarget = -1; bossUntil = -1; bossWarned = false;
    nextBossAt = elapsed + 180;
    renderSkills();
  }
}

// --- onboarding guide / war start gate ---
function showGuide() {
  $("guideCounty").textContent = COUNTIES[player].name;
  $("guideHome").textContent = TOWNS[homeIdx].name;
  $("guide").hidden = false;
  clearInterval(timer); clearInterval(botTimer); warRunning = false;
}
function beginWar() {
  if (warRunning || over) return;
  warRunning = true;
  timer = setInterval(tick, 1000);
  botTimer = setInterval(botVolley, 420);
  setTimeout(botVolley, 350);
  setTimeout(botVolley, 800);
}
$("guideStart").onclick = () => {
  $("guide").hidden = true;
  try { localStorage.setItem("ttw-guide-seen", "1"); } catch (e) { /* ignore */ }
  beginWar();
};

// Open straight into the war: no dead map waiting for a start button.
homeIdx = defaultHome; player = TOWNS[homeIdx].c;
state = GameCore.createState(TOWNS);
start();
{ const r = svg.getBoundingClientRect(); lastMapSize = { w: r.width, h: r.height }; }
