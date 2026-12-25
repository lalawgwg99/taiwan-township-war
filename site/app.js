"use strict";
const $ = id => document.getElementById(id);
const svg = $("map");
const NS = "http://www.w3.org/2000/svg";

// ---------- build map ----------
const g = document.createElementNS(NS, "g");
svg.appendChild(g);
const ferryLines = FERRY.map(([a, b]) => {
  const line = document.createElementNS(NS, "line");
  line.setAttribute("x1", TOWNS[a].x); line.setAttribute("y1", TOWNS[a].y);
  line.setAttribute("x2", TOWNS[b].x); line.setAttribute("y2", TOWNS[b].y);
  line.setAttribute("class", "ferry");
  g.appendChild(line);
  return { line, a, b };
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
// county labels at mean centroid; small northern/adjacent counties get
// hand offsets so labels never stack on each other at whole-island zoom
const LABEL_OFF = {
  "基隆市": [30, -16], "台北市": [-4, -18], "新北市": [-26, 22],
  "桃園市": [-14, 14], "新竹市": [-28, -10], "新竹縣": [16, 16],
  "嘉義市": [38, 2], "嘉義縣": [-34, 4],
};
COUNTIES.forEach((c, ci) => {
  const ts = TOWNS.filter(t => t.c === ci);
  const off = LABEL_OFF[c.name] || [0, 0];
  const x = ts.reduce((s, t) => s + t.x, 0) / ts.length + off[0];
  const y = ts.reduce((s, t) => s + t.y, 0) / ts.length + off[1];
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
defs.innerHTML = `<pattern id="mountain" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M1 10 L8 2 L15 10" fill="none" stroke="rgba(240,230,205,.7)" stroke-width="2.2"/></pattern><pattern id="hatch" width="7" height="7" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="rgba(184,41,32,.16)"/><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(184,41,32,.75)" stroke-width="2.4"/></pattern>`;
svg.appendChild(defs);
const mountainLayer = document.createElementNS(NS, "g");
mountainLayer.setAttribute("pointer-events", "none");
mountainLayer.setAttribute("class", "terrain-mountain");
g.insertBefore(mountainLayer, fxLayer);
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
const homeLabel = document.createElementNS(NS, "text");
homeLabel.setAttribute("class", "home-label");
g.appendChild(homeLabel);
function placeHomeLabel() {
  if (typeof homeIdx !== "number" || homeIdx < 0) return;
  const t = TOWNS[homeIdx];
  homeLabel.textContent = `家鄉・${t.name}`;
  homeLabel.setAttribute("x", t.x);
  // Sit above the castle flag so the home name is never covered by the icon.
  homeLabel.setAttribute("y", t.y - 12.5 / Math.sqrt(Math.max(view.k, .5)));
}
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
  // 戰區模式只看「誰打我」：部隊全派在我方邊境；全台模式才看各地混戰。
  const pool = viewMode === "zone" ? mine
    : (mine.length && Math.random() < .78 ? mine : pairs);
  if (!pool.length) { u.el.style.display = "none"; return; }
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
  units.forEach(u => {
    const stale = state.owner[u.from] === state.owner[u.to] ||
      (viewMode === "zone" && state.owner[u.from] !== player && state.owner[u.to] !== player);
    if (stale) assignUnit(u);
  });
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
    if (viewMode === "zone" && state.owner[u.from] !== player && state.owner[u.to] !== player) {
      u.el.style.display = "none"; return;
    }
    const a = TOWNS[u.from], b = TOWNS[u.to];
    // March most of the way, then hold and trade fire at the border.
    const prog = Math.min(u.t / .72, 1) * .82;
    const x = a.x + (b.x - a.x) * prog;
    const bob = reducedMotion ? 0 : Math.abs(Math.sin(ts / 130 + u.phase)) * .7;
    const y = a.y + (b.y - a.y) * prog - bob;
    const flip = b.x < a.x ? -1 : 1;
    u.el.setAttribute("transform", `translate(${x} ${y}) scale(${sc * flip} ${sc})`);
    const mz = u.el.querySelector(".muzzle");
    if (mz) mz.setAttribute("opacity", 0); // 電腦只防守巡邏，不開火
  });
}
requestAnimationFrame(unitLoop);
// Capture charge: a squad rushes from the attacking town into the captured one.
function chargeFx(fromIdx, toIdx) {
  if (reducedMotion || fromIdx === null || fromIdx === toIdx) return;
  if (viewMode === "zone" && !zoneSet.has(toIdx)) return;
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
// 戰區專注模式（預設）：只顯示我方領地＋接壤敵區＋往外一圈，鏡頭鎖在
// 戰區附近；點「看全台戰況」才切全台混戰，再點「回我的戰區」回原位。
let viewMode = "zone", savedZoneView = null;
let zoneSet = new Set(), zoneBox = null;
function computeZone() {
  if (!state) return;
  const mine = new Set(), ring1 = new Set(), ring2 = new Set();
  TOWNS.forEach((t, i) => { if (state.owner[i] === player) mine.add(i); });
  mine.forEach(i => TOWNS[i].nb.forEach(j => { if (!mine.has(j)) ring1.add(j); }));
  ring1.forEach(i => TOWNS[i].nb.forEach(j => {
    if (!mine.has(j) && !ring1.has(j)) ring2.add(j);
  }));
  zoneSet = new Set([...mine, ...ring1, ...ring2]);
  // 家鄉、任務目標、Boss 目標永遠在顯示範圍內
  [homeIdx, questIdx, bossTarget].forEach(i => { if (i >= 0) zoneSet.add(i); });
  if (!mine.size && homeIdx >= 0) { // 流亡軍團：戰區以家鄉周邊為準
    zoneSet.add(homeIdx);
    TOWNS[homeIdx].nb.forEach(j => {
      zoneSet.add(j);
      TOWNS[j].nb.forEach(k => zoneSet.add(k));
    });
  }
  const xs = [...zoneSet].map(i => TOWNS[i].x), ys = [...zoneSet].map(i => TOWNS[i].y);
  zoneBox = { minx: Math.min(...xs), maxx: Math.max(...xs),
              miny: Math.min(...ys), maxy: Math.max(...ys) };
}
function zoneMinK() {
  const r = svg.getBoundingClientRect();
  if (!zoneBox) return 0.2;
  const bw = zoneBox.maxx - zoneBox.minx + 110, bh = zoneBox.maxy - zoneBox.miny + 110;
  return Math.min(r.width / bw, r.height / bh) * 0.92;
}
function clampView() {
  if (viewMode !== "zone" || !zoneBox) return;
  const r = svg.getBoundingClientRect();
  view.k = Math.max(zoneMinK(), Math.min(14, view.k));
  // 鏡頭中心鎖在戰區範圍附近，一滑不會跑去看全台混戰
  const cx = Math.max(zoneBox.minx - 45,
    Math.min(zoneBox.maxx + 45, (r.width / 2 - view.x) / view.k));
  const cy = Math.max(zoneBox.miny - 45,
    Math.min(zoneBox.maxy + 45, (r.height / 2 - view.y) / view.k));
  view.x = r.width / 2 - cx * view.k;
  view.y = r.height / 2 - cy * view.k;
}
let viewAnim = null;
function animateViewTo(target) {
  cancelAnimationFrame(viewAnim);
  if (reducedMotion) { view = { ...target }; applyView(); return; }
  const from = { ...view }, t0 = performance.now(), dur = 450;
  const step = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    view = { x: from.x + (target.x - from.x) * e,
             y: from.y + (target.y - from.y) * e,
             k: from.k + (target.k - from.k) * e };
    applyView();
    if (p < 1) viewAnim = requestAnimationFrame(step);
  };
  viewAnim = requestAnimationFrame(step);
}
let view = { x: 0, y: 0, k: 1 };
function applyView() {
  clampView();
  g.setAttribute("transform", `translate(${view.x} ${view.y}) scale(${view.k})`);
  const fs = Math.max(6, 13 / Math.sqrt(Math.max(view.k, 0.35)));
  document.querySelectorAll(".county-label").forEach(el => el.style.fontSize = fs + "px");
  selLabel.style.fontSize = Math.max(5, 10.5 / Math.sqrt(Math.max(view.k, 0.35))) + "px";
  questArrow.style.fontSize = Math.max(6, 10 / Math.sqrt(Math.max(view.k, 0.35))) + "px";
  if (typeof drawMinimap === "function") drawMinimap();
  svg.classList.toggle("zoomed", view.k > 2.1);
  svg.style.setProperty("--town-label-fs",
    Math.max(4.5, 7.2 / Math.sqrt(Math.max(view.k, 0.35))) + "px");
  homeLabel.style.fontSize = Math.max(5.5, 11 / Math.sqrt(Math.max(view.k, 0.35))) + "px";
  if (typeof homeIdx === "number" && homeIdx >= 0) { placeHomeFlag(); placeCastle(); placeHomeLabel(); }
}
function fitBox(minx, miny, maxx, maxy, animate) {
  const r = svg.getBoundingClientRect();
  const k = Math.min(r.width / (maxx - minx), r.height / (maxy - miny)) * 0.98;
  const target = { k, x: (r.width - (maxx + minx) * k) / 2,
                   y: (r.height - (maxy + miny) * k) / 2 };
  if (animate) animateViewTo(target);
  else { view = target; applyView(); }
}
function fit() { fitBox(0, 0, MAP_VIEW.w, MAP_VIEW.h); }
// Default frame: main island + Penghu. Kinmen/Matsu are far west/north and would
// shrink the main island to half the phone screen; 「全台」button shows everything.
function fitMain(animate) {
  const ts = TOWNS.filter(t => t.county !== "金門縣" && t.county !== "連江縣");
  const xs = ts.map(t => t.x), ys = ts.map(t => t.y);
  fitBox(Math.min(...xs) - 70, Math.min(...ys) - 45, Math.max(...xs) + 55, Math.max(...ys) + 45, animate);
}
function zoomAt(cx, cy, factor) {
  const r = svg.getBoundingClientRect();
  const kMin = viewMode === "zone" ? zoneMinK() : 0.2;
  const k2 = Math.max(kMin, Math.min(14, view.k * factor));
  const f = k2 / view.k;
  view.x = cx - (cx - view.x) * f;
  view.y = cy - (cy - view.y) * f;
  view.k = k2;
  applyView();
  void r;
}
function zoomToTown(i, k, instant) {
  const r = svg.getBoundingClientRect();
  const nk = k || Math.max(view.k, 2.6);
  // Centre in the visible map area: below topbar/goalbar/feed, above the dock,
  // so the target is never hidden under the bottom controls.
  let top = r.top + 70;
  const qw = document.querySelector(".quest-wrap");
  if (qw) top = Math.max(top, qw.getBoundingClientRect().bottom + 6);
  const bottom = r.bottom - 150; // avatar / target / skill clusters
  const target = {
    k: nk,
    x: r.width * (innerWidth >= 900 ? .5 : .44) - TOWNS[i].x * nk,
    y: (top + bottom) / 2 - r.top - TOWNS[i].y * nk,
  };
  if (instant) { view = target; applyView(); }
  else animateViewTo(target);
}
// Minimap: whole-island situation at a glance; tap to see all of Taiwan,
// tap again to dive back into the home warzone.
let lastMinimapAt = 0;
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
function setMode(mode) {
  if (mode === viewMode) return;
  const btn = $("modeToggle");
  if (mode === "global") {
    savedZoneView = { ...view };
    viewMode = "global";
    document.body.classList.remove("zone-mode");
    document.body.classList.add("global-mode");
    btn.textContent = "回我的戰區";
    btn.setAttribute("aria-pressed", "true");
    renderTowns(null);
    fitMain(true);
    say("全台戰況，點「回我的戰區」回去專心打。");
  } else {
    viewMode = "zone";
    document.body.classList.add("zone-mode");
    document.body.classList.remove("global-mode");
    btn.textContent = "看全台戰況";
    btn.setAttribute("aria-pressed", "false");
    computeZone();
    if (selected >= 0 && !zoneSet.has(selected))
      selected = questIdx >= 0 ? questIdx : homeIdx;
    renderTowns(null); renderPanel();
    if (savedZoneView) animateViewTo(savedZoneView);
    else frameZone(false);
    say("回到你的戰區，只看誰打你、你打誰。");
  }
  units.forEach(u => assignUnit(u));
}
$("minimap").onclick = () => setMode(viewMode === "zone" ? "global" : "zone");
$("modeToggle").onclick = () => setMode(viewMode === "zone" ? "global" : "zone");
function warzoneK() { return innerWidth >= 900 ? 2.9 : 3.4; }
// Initial / return-to-zone camera. Desktop: frame the whole warzone inside
// the area left of the right HUD column (was centred on home alone, leaving
// the left/bottom sea empty). Mobile: keep the close-up zoom, centred
// between home and the quest target so both are on screen.
function frameZone(instant) {
  computeZone();
  const r = svg.getBoundingClientRect();
  const home = TOWNS[homeIdx];
  let k, cx, cy, sx, sy;
  if (innerWidth >= 900 && zoneBox) {
    const bw = zoneBox.maxx - zoneBox.minx, bh = zoneBox.maxy - zoneBox.miny;
    k = Math.min((r.width - 330) / (bw + 36), (r.height - 170) / (bh + 36)) * 1.38;
    k = Math.max(2.5, Math.min(3.4, k));
    cx = (zoneBox.minx + zoneBox.maxx) / 2 * .55 + home.x * .45;
    cy = (zoneBox.miny + zoneBox.maxy) / 2 * .45 + home.y * .55;
    sx = (r.width - 300) / 2; sy = r.height / 2;
  } else {
    k = warzoneK();
    const q = questIdx >= 0 ? TOWNS[questIdx] : home;
    cx = home.x * .62 + q.x * .38;
    cy = home.y * .62 + q.y * .38;
    sx = r.width / 2; sy = (r.height - 58) / 2 - 24;
  }
  const target = { k, x: sx - cx * k, y: sy - cy * k };
  if (instant) { view = target; applyView(); }
  else animateViewTo(target);
}

const pointers = new Map();
let dragMoved = 0, lastPinch = 0, lastMid = null, downTown = null, downXY = null;
const DRAG_PX = 10; // 手指微移不算拖地圖，超過 10px 才開始拖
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
    if (downXY) dragMoved = Math.max(dragMoved,
      Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y));
    if (dragMoved > DRAG_PX) { cancelAnimationFrame(viewAnim); view.x += dx; view.y += dy; applyView(); }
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
  const wasTap = pointers.size === 1 && dragMoved <= DRAG_PX;
  pointers.delete(e.pointerId);
  if (pointers.size < 2) { lastPinch = 0; lastMid = null; }
  if (wasTap && downTown !== null) {
    // Magnetic hit test: small townships are hard to tap, so a tap near an
    // attackable enemy snaps to it instead of selecting a dead-end town.
    let target = downTown;
    if (viewMode === "zone" && !zoneSet.has(target)) target = null;
    if (target === null) { if (pointers.size === 0) { dragMoved = 0; downTown = null; } return; }
    if (state && !over && state.owner[target] !== player &&
        !isMyAttackable(target) && downXY) {
      const r = svg.getBoundingClientRect();
      let best = -1, bestD = 48;
      myAttackable().forEach(i => {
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
// 邀請落地：帶 inv/from/home 參數進站，預選邀請者的家鄉同隊。
// 邀請獎勵由伺服器結算；離線時先本地顯示，連上後以伺服器為準。
const inviteLanding = (() => {
  try {
    const q = new URLSearchParams(location.search);
    const code = (q.get("inv") || "").trim();
    const home = parseInt(q.get("home"), 10);
    if (!/^[A-Za-z0-9-]{4,24}$/.test(code)) return null;
    if (!(home >= 0 && home < TOWNS.length)) return null;
    const from = (q.get("from") || "鄉親").replace(/[<>&"']/g, "").slice(0, 10) || "鄉親";
    return { code, from, home };
  } catch (e) { return null; }
})();
let pendingInvite = inviteLanding;
if (!pendingInvite) {
  try {
    const saved = JSON.parse(localStorage.getItem("ttw-invite-pending") || "null");
    if (saved && /^[A-Za-z0-9-]{4,24}$/.test(saved.code) &&
        saved.home >= 0 && saved.home < TOWNS.length) pendingInvite = saved;
  } catch (e) { /* private mode */ }
}
if (pendingInvite) {
  try { localStorage.setItem("ttw-invite-pending", JSON.stringify(pendingInvite)); }
  catch (e) { /* ignore */ }
}
const defaultHome = pendingInvite ? pendingInvite.home
  : TOWNS.findIndex(t => t.county === "高雄市" && t.name === "鳳山區");
setPicker(defaultHome);

function say(s) { $("msg").textContent = s; }
function clockStr() {
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
// Live war ticker (Plague Inc. news-headline trick): the war narrates itself.
function feed(text, kind, tag, scope) {
  const ul = $("feedList");
  const li = document.createElement("li");
  // scope "world" = 其他縣市互打，戰區模式不播（CSS 隱藏），切全台才看
  li.className = [kind || "", scope === "world" ? "world" : ""].join(" ").trim();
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
function fxVisible(idx) { return viewMode === "global" || zoneSet.has(idx); }
function impactFx(idx, color, dmgText, big) {
  if (!fxVisible(idx)) return;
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
  if (!fxVisible(toIdx)) return;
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

// 流亡軍團保底：領地全丟時可從家鄉與周邊任一區反攻，不會卡死。
function isExiled() { return state && !state.owner.includes(player); }
function myAttackable() {
  if (isExiled()) return [homeIdx, ...TOWNS[homeIdx].nb];
  return GameCore.attackable(state, TOWNS, player);
}
function isMyAttackable(i) {
  return state.owner[i] !== player && myAttackable().includes(i);
}
// 兵力＝真實遊戲數據：我方守軍＝我方鄉鎮血量總和，敵軍＝接壤敵區血量總和。
// （真人在線人數由 net.js 顯示伺服器真實數字，絕不填假數字冒充。）
function forceCounts() {
  let me = 0, foe = 0;
  const atk = new Set(myAttackable());
  TOWNS.forEach((t, i) => {
    if (state.owner[i] === player) me += state.hp[i];
    else if (atk.has(i)) foe += state.hp[i];
  });
  return { me, foe };
}
let rallyUntil = -1, shoutReadyAt = 0, lastActionAt = 0;
function recommended() {
  const atk = myAttackable();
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
  computeZone(); // 領地擴張，戰區範圍跟著長大
  const atk = new Set(myAttackable());
  ensureQuest();
  // 鎖定前線＝任務目標：箭頭、左上任務、鎖定鈕永遠指向同一個鄉鎮。
  recoIdx = (questStep < 3 && questIdx >= 0) ? questIdx : recommended();
  const homeLost = state.owner[homeIdx] !== player;
  const arrowIdx = homeLost ? homeIdx : questIdx;
  if (arrowIdx >= 0 && !over) {
    questArrow.style.display = "";
    questArrow.textContent = homeLost ? "▼ 搶回家鄉" : "▼ 先打這個";
    questArrow.setAttribute("x", TOWNS[arrowIdx].x);
    questArrow.setAttribute("y", TOWNS[arrowIdx].y - 16);
  } else questArrow.style.display = "none";
  castle.style.opacity = homeLost ? .35 : 1; // 主城淪陷變暗，搶回重新升起
  TOWNS.forEach((t, i) => {
    const fogged = viewMode === "zone" && !zoneSet.has(i);
    paths[i].classList.toggle("fogged", fogged);
    paths[i].classList.toggle("atk", !fogged && atk.has(i));
    paths[i].classList.toggle("reco", i === recoIdx);
    paths[i].classList.toggle("threat",
      state.owner[i] === player && state.hp[i] < 45 && t.nb.some(j => state.owner[j] !== player));
    paths[i].classList.toggle("shielded", i === homeIdx && elapsed < shieldUntil);
    paths[i].classList.toggle("boss-target", i === bossTarget && elapsed < bossUntil);
    paths[i].classList.toggle("protected", elapsed < (protectedUntil[i] || 0));
    townLabels[i].classList.toggle("front",
      !fogged && i !== homeIdx && i !== selected && (i === questIdx || i === recoIdx));
    if (changed && !changed.has(i) && i !== selected && !atk.has(i) && state.owner[i] !== player) return;
    paths[i].setAttribute("fill", townFill(i, atk));
    paths[i].classList.toggle("sel", i === selected);
    paths[i].classList.toggle("home", i === homeIdx);
  });
  mountainLayer.innerHTML = TOWNS.map((t, i) => i)
    .filter(i => TERRAIN[i] === 1 && (viewMode === "global" || zoneSet.has(i)))
    .map(i => `<path d="${TOWNS[i].d}" fill="url(#mountain)"/>`).join("");
  hatchLayer.innerHTML = [...atk]
    .filter(i => viewMode === "global" || zoneSet.has(i))
    .map(i => `<path d="${TOWNS[i].d}" fill="url(#hatch)"/>`).join("");
  ferryLines.forEach(({ line, a, b }) => {
    line.style.display = (viewMode === "zone" && !(zoneSet.has(a) && zoneSet.has(b))) ? "none" : "";
  });
  if (units.length) ensureUnits();
  placeHomeFlag(); placeHomeLabel();
  const reco = $("reco");
  if (recoIdx >= 0 && !over) {
    reco.disabled = false;
    reco.textContent = "鎖定前線";
    reco.title = `鎖定最近前線：${TOWNS[recoIdx].county}${TOWNS[recoIdx].name}`;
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
  const fc = forceCounts();
  $("forceMe").textContent = `守軍 ${Math.round(fc.me)}`;
  $("forceFoe").textContent = `敵軍 ${Math.round(fc.foe)}`;
  $("forceFill").style.width = (fc.me + fc.foe ? fc.me / (fc.me + fc.foe) * 100 : 50) + "%";
  const shoutLeft = Math.ceil(shoutReadyAt - elapsed);
  [$("shoutBtn"), $("alarmShout")].forEach(b => {
    if (!b) return;
    b.disabled = shoutLeft > 0 || over;
    b.textContent = shoutLeft > 0 ? `喊話冷卻 ${shoutLeft}s` : "喊話支援";
  });
  $("alarmShout").classList.toggle("urgent", state.owner[homeIdx] !== player);
  $("caps").textContent = state.captures;
  $("coins").textContent = char.coins;
  syncSideChar();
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
  const scores = window.TTW_SCORES;
  $("rank").innerHTML = (scores && scores.length
    ? scores.slice(0, 8).map(r =>
      `<li class="${r.county === player ? "me" : ""}"><span class="dot" style="background:${COUNTIES[r.county].color}"></span><span class="n">${r.name}${r.county === player ? "（我方）" : ""}</span><span class="v">${r.seasonScore} 區・時（目前 ${r.towns} 區）</span></li>`)
    : fullRank.slice(0, 8).map(r =>
      `<li class="${r.county === player ? "me" : ""}"><span class="dot" style="background:${COUNTIES[r.county].color}"></span><span class="n">${r.name}${r.county === player ? "（我方）" : ""}</span><span class="v">${r.towns} 區（連線後累積區・時）</span></li>`)
  ).join("");
  if (selected >= 0) {
    const t = TOWNS[selected], own = state.owner[selected];
    $("selName").textContent = t.county + t.name;
    const TERRAIN_TXT = ["平原・攻下金幣多", "山區・回補+20%", "沿海・空投多"];
    const terrainTxt = TERRAIN_TXT[TERRAIN[selected] || 0];
    $("selInfo").textContent = own === player
      ? `我方領地，守軍 ${Math.round(state.hp[selected])}。點它或按住按鈕幫它補血。`
      : `${COUNTIES[own].name}領地，敵軍 ${Math.round(state.hp[selected])}。` +
        (selected === homeIdx ? "這是你的家鄉，打它傷害 1.5 倍，搶回來！"
          : isExiled() && isMyAttackable(selected) ? "流亡軍團反攻，傷害 3 倍，點它直接打！"
          : isMyAttackable(selected)
            ? "跟我方接壤，點它直接打！" : "沒跟我方接壤，先打下它旁邊的鄉鎮。");

    $("hpFill").style.width = state.hp[selected] + "%";
    const chip = document.querySelector(".target-chip");
    chip.classList.toggle("own", own === player);
    chip.classList.toggle("enemy", own !== player);
    const protLeft = protectionLeft(selected);
    $("selHp").textContent =
      (selected === homeIdx ? "家鄉・" : own === player ? "我方・" : "敵區・") +
      (own === player ? "守軍 " : "敵軍 ") + Math.round(state.hp[selected]) +
      "・" + terrainTxt +
      (protLeft > 0 ? `・保護中剩 ${protLeft} 秒` : "") +
      (own !== player && balanceMultFor(selected).reasons.length
        ? "・" + balanceMultFor(selected).reasons.join("、") : "");
    // Selected name sits below the town (arrow above, castle at centre);
    // home already has its own label, so no duplicate there.
    const decl = declarationOf(selected);
    const declEl = $("selDecl");
    if (decl) {
      declEl.hidden = false;
      declEl.textContent = `「${decl.text}」— ${decl.by}${decl.online ? "" : "（單人呈現）"}`;
      if (decl.by !== char.name) {
        const rb = document.createElement("button");
        rb.type = "button"; rb.textContent = "檢舉";
        rb.onclick = () => {
          if (decl.online && window.TTW_NET && window.TTW_NET.reportDeclaration) {
            window.TTW_NET.reportDeclaration(selected);
            say("已檢舉，3 人檢舉會自動隱藏。");
          } else if (localDeclarations[selected]) {
            localDeclarations[selected].reports.add("me");
            say("已檢舉，3 人檢舉會自動隱藏。");
          }
        };
        declEl.appendChild(rb);
      }
    } else declEl.hidden = true;
    selLabel.style.display = selected === homeIdx ? "none" : "";
    selLabel.setAttribute("x", t.x);
    selLabel.setAttribute("y", t.y + 13 / Math.sqrt(Math.max(view.k, .5)));
    selLabel.textContent = t.name;
    const act = $("act");
    act.classList.toggle("heal", !over && own === player);
    if (over) { act.disabled = true; act.textContent = "結算"; }
    else if (own === player) {
      const wait = shotReadyIn();
      act.disabled = wait > 0;
      act.textContent = wait > 0 ? `充能 ${(wait / 1000).toFixed(1)}s` : "補強";
    }
    else if (isMyAttackable(selected) && protectionLeft(selected) > 0) {
      act.disabled = true;
      act.textContent = `保護中 ${protectionLeft(selected)}s`;
    } else if (isMyAttackable(selected)) {
      const wait = shotReadyIn();
      act.disabled = wait > 0;
      act.textContent = wait > 0 ? `充能 ${(wait / 1000).toFixed(1)}s` : "重擊";
    } else { act.disabled = true; act.textContent = "打不到"; }
    act.title = own === player
      ? `幫${t.county}${t.name}補強，按住連按`
      : `攻擊${t.county}${t.name}，按住連打`;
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
  const skillHint = () => {
    const shield = SKILLS.find(sk => sk.id === "shield");
    const supply = SKILLS.find(sk => sk.id === "supply");
    if (char.lv >= 3 && elapsed >= shield.readyAt) return "快開護盾！";
    if (char.lv >= 2 && elapsed >= supply.readyAt) return "快用補給！";
    return "喊話支援集結鄉親！";
  };
  if (isExiled()) {
    $("alarmText").textContent = `領地全丟，流亡軍團集結！從${TOWNS[homeIdx].name}周邊反攻，傷害 3 倍！`;
    alarm.hidden = false;
  } else if (!homeOwned) {
    $("alarmText").textContent = `家鄉${TOWNS[homeIdx].name}被攻陷了！搶回來傷害 1.5 倍，${skillHint()}`;
    alarm.hidden = false;
  } else if (homeHp < 30) {
    $("alarmText").textContent = `家鄉${TOWNS[homeIdx].name}危急，守軍只剩 ${homeHp}！${skillHint()}`;
    alarm.hidden = false;
  } else if (homeHp < 60) {
    $("alarmText").textContent = `家鄉${TOWNS[homeIdx].name}告急，守軍只剩 ${homeHp}！`;
    alarm.hidden = false;
  } else if (weakest !== undefined) {
    const atkF = TOWNS[weakest].nb.map(j => state.owner[j]).find(o => o !== player);
    $("alarmText").textContent =
      `${COUNTIES[atkF].name}正在打${TOWNS[weakest].name}，血量只剩 ${Math.round(state.hp[weakest])}！`;
    alarm.hidden = false;
  } else alarm.hidden = true;
  // Alarm sits under the clock (CSS), no JS pinning needed.
}
$("defendBtn").onclick = () => {
  let target = homeIdx;
  if (!isExiled() && state.owner[homeIdx] === player && state.hp[homeIdx] >= 60) {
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
  if (state.owner[i] === player || isMyAttackable(i)) playerHit();
}
$("reco").onclick = () => {
  if (recoIdx < 0) return;
  select(recoIdx); zoomToTown(recoIdx, 3.0);
  say(`推薦目標：${TOWNS[recoIdx].county}${TOWNS[recoIdx].name}，血量 ${Math.round(state.hp[recoIdx])}，點它或按住攻擊鈕連打。`);
};
$("soundBtn").onclick = () => {
  soundOn = !soundOn;
  $("soundBtn").textContent = soundOn ? "音效開" : "音效關";
  $("soundBtn").setAttribute("aria-pressed", String(soundOn));
  if (soundOn) beep(660, .12, "triangle");
};

let lastShotMs = 0;
const SHOT_COOLDOWN_MS = 2000;
function shotReadyIn() {
  return Math.max(0, SHOT_COOLDOWN_MS - (performance.now() - lastShotMs));
}
function playerHit() {
  if (over || selected < 0) return;
  if (shotReadyIn() > 0) return; // 冷卻重擊：2 秒一發（伺服器也驗）
  if (state.owner[selected] !== player && protectionLeft(selected) > 0) {
    say(`${TOWNS[selected].name}剛易主，保護中還剩 ${protectionLeft(selected)} 秒，先打別區。`);
    return;
  }
  lastActionAt = elapsed;
  const now = performance.now();
  lastShotMs = now;
  lastHitAt = now;
  combo = 0;
  state.clicks++;
  maybeUnlockTabs();
  const frenzy = elapsed < frenzyUntil;
  const bal = state.owner[selected] !== player ? balanceMultFor(selected) : { mult: 1 };
  // 一發重擊 = 舊版 6 下傷害，攻下一區時間同量級
  const dmg = Math.round((12 + (char.lv - 1) * 2) * 6 * (frenzy ? 2 : 1) *
    (elapsed < rallyUntil ? 1.5 : 1));
  const from = sourceTown(player, selected);
  const before = state.hp[selected];
  const ev = GameCore.applyHit(state, TOWNS, player, selected, dmg, homeIdx, bal.mult);
  if (ev.type !== "heal") markAttacked(selected);
  // 防守貢獻：幫被打的邊境鄉鎮補血才算，純連點空打不算
  if (ev.type === "heal" && before < 80 &&
      TOWNS[selected].nb.some(j => state.owner[j] !== player))
    addContrib(1, selected);
  const dealt = ev.type === "heal" ? ev.hp - before : before - Math.max(ev.hp, 0);
  attackFx(from, selected, COUNTIES[player].color,
    ev.type === "heal" ? `+${dealt}` : `-${Math.max(dealt, 1)}`, ev.type === "capture");
  beep(ev.type === "capture" ? 880 : 440 + Math.min(combo, 12) * 22, .09, "square");
  if (ev.type === "capture") {
    state.captures++;
    buzz(70);
    feed(`${char.name}攻下${TOWNS[selected].county}${TOWNS[selected].name}！`, "good", "陣營");
    say(`攻下${TOWNS[selected].county}${TOWNS[selected].name}了！新接壤的敵區已經亮起來，下一個目標也換了。`);
    chargeFx(from, selected);
    const captured = selected;
    onPlayerCapture(captured);
    showDeclareBar(captured);
    renderTowns(new Set([captured]));
    // 攻下後自動鎖下一個任務目標：大鈕維持「攻擊」，不會變成幫新領地補血。
    const next = (questStep < 3 && questIdx >= 0) ? questIdx : recoIdx;
    if (next >= 0 && next !== captured) {
      selected = next;
      renderTowns(new Set([captured, next]));
    }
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
  holdTimer = setInterval(playerHit, 250); // 按住也只會在充能完成時發射
});
["pointerup", "pointercancel"].forEach(ev =>
  $("act").addEventListener(ev, () => clearInterval(holdTimer)));
$("act").addEventListener("contextmenu", e => e.preventDefault());
$("act").addEventListener("click", e => { if (e.detail === 0) playerHit(); }); // keyboard

// 電腦平衡規則：電腦永不主動攻擊、不擴張，只在被攻擊時防守。
// 參數：玩家基準 DPS＝12 傷 × 5 下/秒＝60；電腦防守回血 20/秒＝33%，
// 連打一定打得下來，只是多花幾下。連線版依真人數遞減（見 MULTIPLAYER-DESIGN.md）。
const DEFENSE = { healPerSec: 20, tickMs: 420, adjacentPerTick: 2,
                  activeWindowSec: 4, bossMultiplier: 2 };
const attackedTowns = new Map(); // idx -> {at:最後被打, since:連續被打起點}
function markAttacked(idx) {
  const rec = attackedTowns.get(idx);
  if (rec && elapsed - rec.at <= DEFENSE.activeWindowSec) rec.at = elapsed;
  else attackedTowns.set(idx, { at: elapsed, since: elapsed });
}
// 弱勢加成：領地越少攻擊越痛（38 區為基準，亡國 3 倍另計）
function weakMult() {
  const land = landCount();
  if (!land) return 1;
  return land < 38 ? 1 + (38 - land) / 38 * 0.5 : 1;
}
// 平衡倍率（與伺服器 balanceMult 同規則，封頂 4.5）：奪回故土 1.5、
// 瀕臨亡國（領地≤3）奪回自家縣市 3、亡國 3、弱勢取高、打大帝國
// （對方領地>60）1.5、自己領地>80 擴張非故土 ×0.7。
function balanceMultFor(idx) {
  const territory = landCount();
  const defenderTerritory = state.owner.filter(o => o === state.owner[idx]).length;
  const isHomeCounty = TOWNS[idx].c === player;
  let mult = 1; const reasons = [];
  if (territory === 0) { mult = 3; reasons.push("亡國反攻 3 倍"); }
  else if (isHomeCounty && territory <= 3) { mult = 3; reasons.push("瀕臨亡國，奪回自家縣市 3 倍"); }
  else if (isHomeCounty) { mult = 1.5; reasons.push("奪回故土 1.5 倍"); }
  if (territory > 0 && territory < 38 && !(isHomeCounty && territory <= 3)) {
    mult = Math.max(mult, weakMult()); reasons.push("弱勢加成");
  }
  if (defenderTerritory > 60) { mult *= 1.5; reasons.push("對方領地過大，你打它 1.5 倍"); }
  if (territory > 80 && !isHomeCounty) { mult *= 0.7; reasons.push("我方領地過大，擴張傷害 ×0.7"); }
  return { mult: Math.min(4.5, mult), reasons };
}
function protectionLeft(idx) {
  return Math.max(0, Math.ceil((protectedUntil[idx] || 0) - elapsed));
}
// 領地越多邊境守軍越薄：防守回血依守方領地數遞減
function spreadFactor(faction) {
  const land = state.owner.filter(o => o === faction).length;
  return Math.max(0.55, Math.min(1.15, 38 / Math.max(land, 1)));
}
function botVolley() { // 名稱保留，行為已改為純防守
  if (over) return;
  let defended = false;
  for (const [idx, rec] of [...attackedTowns]) {
    if (elapsed - rec.at > DEFENSE.activeWindowSec || state.owner[idx] === player) {
      attackedTowns.delete(idx); continue;
    }
    // 防守體力上限：被連續久打回補變慢，30 秒後降到 35%
    const stamina = Math.max(0.35, 1 - (elapsed - rec.since) / 30 * 0.65);
    const mult = ((idx === bossTarget && elapsed < bossUntil) ? DEFENSE.bossMultiplier : 1) *
      stamina * spreadFactor(state.owner[idx]);
    const heal = Math.max(1, Math.round(DEFENSE.healPerSec * DEFENSE.tickMs / 1000 * mult));
    if (state.hp[idx] < 100) {
      state.hp[idx] = Math.min(100, state.hp[idx] + heal);
      impactFx(idx, "#3ddc84", `守軍 +${heal}`, false);
      defended = true;
    }
    // 增援接壤守軍（同陣營鄰鎮小幅回血）
    TOWNS[idx].nb.forEach(j => {
      if (state.owner[j] === state.owner[idx] && state.hp[j] < 100)
        state.hp[j] = Math.min(100, state.hp[j] + DEFENSE.adjacentPerTick * mult);
    });
  }
  if (defended) renderPanel();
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
  rallyUntil = -1; shoutReadyAt = 0;
  nextBossAt = 100; homeHeldSince = 0; protectedUntil = {}; nextAirdropAt = 75;
  selected = homeIdx; // renderTowns 後改選任務敵區，開局大鈕就是「攻擊」
  viewMode = "zone"; savedZoneView = null;
  document.body.classList.add("zone-mode");
  document.body.classList.remove("global-mode");
  $("modeToggle").textContent = "看全台戰況";
  $("modeToggle").setAttribute("aria-pressed", "false");
  $("feedList").innerHTML = "";
  fxLayer.innerHTML = "";
  renderTowns(null);
  if (questIdx >= 0) selected = questIdx;
  else if (recoIdx >= 0) selected = recoIdx;
  renderTowns(null); renderPanel();
  ensureUnits(); placeCastle(); placeHomeLabel();
  frameZone(true);
  feed(`開戰！你是${COUNTIES[player].name}，守住${TOWNS[homeIdx].name}。`, "good", "系統");
  feed("紅框閃爍的是敵區，點下去直接打。", null, "系統");
  say(`開戰！你是${COUNTIES[player].name}，家鄉${TOWNS[homeIdx].name}。點閃紅框的敵區直接攻擊，按住攻擊鈕連打。`);
  renderChar(); renderSkills(); renderQuestList();
  clearInterval(timer); clearInterval(botTimer); warRunning = false;
  let seen = false;
  try { seen = localStorage.getItem("ttw-guide-seen") === "1"; } catch (e) { /* private mode */ }
  // 帶邀請進站：就算看過引導也要先看到邀請橫幅，確認跟誰同隊
  if (pendingInvite && pendingInvite.code === char.inviteCode) clearPendingInvite();
  if (!seen || pendingInvite) showGuide(); else beginWar();
}
function tick() {
  if (over) return;
  timeLeft--; elapsed++;
  maybeUnlockTabs();
  const chip = $("eventChip");
  if (elapsed >= nextFrenzyAt && elapsed >= frenzyUntil) {
    frenzyUntil = elapsed + 20;
    nextFrenzyAt = elapsed + 95;
    feed("攻擊加倍時間！20 秒內你打人變兩倍痛！", "good", "系統");
    beep(990, .18, "triangle");
  }
  if (elapsed < frenzyUntil) {
    chip.textContent = `加倍中${frenzyUntil - elapsed}s`;
    chip.classList.add("frenzy");
  } else {
    chip.textContent = `加倍${nextFrenzyAt - elapsed}s後`;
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
  // 離線家鄉護盾（原型呈現）：60 秒沒操作視同離線，家鄉護盾亮起；
  // 電腦本來就不主動攻擊，連線版規則是離線期間家鄉不可被攻陷。
  const idleShield = elapsed - lastActionAt >= 60 && state.owner[homeIdx] === player;
  $("homeShieldLine").textContent = idleShield ? "家鄉護盾開啟（離線保護）" : "";
  paths[homeIdx].classList.toggle("shielded", idleShield || elapsed < shieldUntil);
  if (timeLeft <= 0) {
    over = true;
    clearInterval(timer); clearInterval(botTimer);
    const rank = GameCore.ranking(state, COUNTIES);
    const myRank = rank.findIndex(r => r.county === player) + 1;
    feed(`結算：冠軍${rank[0].name}，我方第 ${myRank} 名。`, "good", "系統");
    splash(`結算第 ${myRank} 名`);
    say(`結算：冠軍是${rank[0].name}（${rank[0].towns} 區），我方${COUNTIES[player].name}第 ${myRank} 名。正式版每晚九點開戰、一季一個月累積，今晚輸了明晚討回來。`);
  }
  renderPanel();
}
// 底部五分頁：戰場（地圖）/軍團/治理/聯盟/商店。非戰場頁是全頁專屬畫面，
// 不再疊面板在地圖上；切頁不動地圖與戰鬥狀態，回戰場原樣繼續。
const TAB_PAGES = { legion: "page-legion", gov: "page-gov", ally: "page-ally", shop: "page-shop" };
const SHEET_TAB = { charDrawer: "legion", info: "legion", drawer: "gov", ttwGov: "gov",
  allyDrawer: "ally", inviteDrawer: "ally", ttwShop: "shop" };
let currentTab = "battle";
// 把原抽屜搬進分頁容器（一次），分頁內全部攤開、不再疊面板
(function mountTabPages() {
  const move = (id, pageId) => {
    const el = $(id), page = $(pageId);
    if (el && page && el.parentNode !== page) { el.hidden = false; page.appendChild(el); }
  };
  move("charDrawer", "page-legion");
  move("info", "page-legion");
  move("drawer", "page-gov");
  move("allyDrawer", "page-ally");
  move("inviteDrawer", "page-ally");
  const note = (pageId, text) => {
    const page = $(pageId);
    if (page && !page.querySelector(".page-note")) {
      const p = document.createElement("p");
      p.className = "page-note"; p.textContent = text;
      page.prepend(p);
    }
  };
  note("page-gov", "領地治理的金庫、維護與守將由伺服器結算；下方可選家鄉與看縣市排行。");
  note("page-shop", "軍需商店金幣由伺服器結算，連上後才能購買。");
})();
// 漸進式露出：新玩家前 30 秒/打滿 10 下前只聚焦戰場；老玩家不鎖回去。
let tabsUnlocked = (() => {
  try {
    if (localStorage.getItem("ttw-unlocked") === "1") return true;
    if (localStorage.getItem("ttw-char") && !localStorage.getItem("ttw-first-at"))
      return true; // 舊版老玩家（無首訪標記）不鎖回去
  } catch (e) { /* private mode */ }
  return false;
})();
function applyTabLock() {
  document.querySelectorAll(".tabbar button[data-tab]").forEach(b => {
    const locked = !tabsUnlocked && b.dataset.tab !== "battle";
    b.classList.toggle("locked", locked);
    b.setAttribute("aria-disabled", String(locked));
  });
  const more = $("moreBtn");
  if (more) {
    more.classList.toggle("locked", !tabsUnlocked);
    more.setAttribute("aria-disabled", String(!tabsUnlocked));
  }
}
function maybeUnlockTabs() {
  if (tabsUnlocked) return;
  if ((state && state.clicks >= 10) || elapsed >= 30) {
    tabsUnlocked = true;
    try { localStorage.setItem("ttw-unlocked", "1"); } catch (e) { /* ignore */ }
    applyTabLock();
    say("軍團、治理、聯盟、商店都解鎖了，點下方分頁看看。");
  }
}
function switchTab(tab) {
  if (!tabsUnlocked && tab !== "battle") {
    say("先專心打：打滿 10 下或玩 30 秒，軍團/治理/聯盟/商店就解鎖。");
    tab = "battle";
  }
  currentTab = tab;
  Object.entries(TAB_PAGES).forEach(([t, pid]) => { $(pid).hidden = t !== tab; });
  document.querySelectorAll(".tabbar button").forEach(b => {
    const on = b.dataset.tab === tab;
    b.classList.toggle("on", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  $("scrim").hidden = true;
  applyTabLock();
  if (tab === "legion") { renderChar(); renderQuestList(); }
  if (tab === "ally") renderInvite();
  const page = TAB_PAGES[tab] && $(TAB_PAGES[tab]);
  if (page) page.scrollTop = 0;
}
document.querySelectorAll(".tabbar button[data-tab]").forEach(b => b.onclick = () => {
  $("moreMenu").hidden = true;
  $("moreBtn").setAttribute("aria-expanded", "false");
  switchTab(b.dataset.tab);
});
$("moreBtn").onclick = () => {
  if (!tabsUnlocked) {
    say("先專心打：打滿 10 下或玩 30 秒，軍團/治理/聯盟/商店就解鎖。");
    return;
  }
  const menu = $("moreMenu");
  menu.hidden = !menu.hidden;
  $("moreBtn").setAttribute("aria-expanded", String(!menu.hidden));
};
applyTabLock();
// 桌機側邊欄角色摘要同步：與左下角色簇共用同一份 state，renderPanel
// 每次異動都呼叫（初始 render 也算），不再出現「領地 –」。
function syncSideChar() {
  const n = $("sideCharName"), l = $("sideCharLine");
  if (!n || !l) return;
  n.textContent = $("charName").textContent;
  l.textContent = `領地 ${$("land").textContent}・攻下 ${$("caps").textContent}・金幣 ${$("coins").textContent}`;
}
setInterval(syncSideChar, 1000);
// 舊面板入口相容：開某面板＝切到它所在分頁；關閉＝回戰場
function openSheet(id) { switchTab(id ? (SHEET_TAB[id] || "battle") : "battle"); }
window.ttwPanel = {
  open: openSheet,
  close: () => switchTab("battle"),
  toggle: id => switchTab(currentTab === SHEET_TAB[id] ? "battle" : (SHEET_TAB[id] || "battle")),
  isOpen: id => currentTab === SHEET_TAB[id],
  switchTab,
};
$("menuBtn").onclick = () => switchTab("gov");
$("allyBtn").onclick = () => switchTab("ally");
$("inviteBtn").onclick = () => switchTab("ally");
COUNTIES.forEach((c, i) => $("allyCounty").add(new Option(c.name, i)));
$("charCard").onclick = () => switchTab("legion");
$("replayGuide").onclick = () => { switchTab("battle"); showGuide(); };
$("infoBtn").onclick = () => switchTab("legion");
$("scrim").onclick = () => switchTab("battle");
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => switchTab("battle"));
$("start").onclick = () => { switchTab("battle"); start(); };

$("share").onclick = async () => {
  const mine = state ? state.owner.filter(o => o === player).length : 0;
  const home = TOWNS[homeIdx];
  const hpPct = Math.max(0, Math.round(state.hp[homeIdx]));
  const txt = `${home.name}告急！剩 ${hpPct}% 血，我們${home.county}還有 ${mine} 個鄉鎮，今晚九點開戰，${home.county}人快來救——點開就能玩，不用註冊：${inviteLink()}`;
  try {
    await navigator.clipboard.writeText(txt);
    say("求援文已複製（含專屬邀請連結），貼到 Threads 或 LINE 就能拉人。");
  } catch (e) { say(txt); }
};

let lastMapSize = null;
// 鎖定初始高度：iOS 工具列收合不讓 HUD 與鏡頭跳位；轉向才更新
function lockAppHeight() {
  document.documentElement.style.setProperty("--app-h", innerHeight + "px");
}
lockAppHeight();
window.addEventListener("orientationchange", () => setTimeout(lockAppHeight, 60));
window.addEventListener("resize", () => {
  const r = svg.getBoundingClientRect();
  // 高度小幅變化多半是 iOS 工具列收合：不重算中心，畫面完全不動。
  // 寬度變化或高度大變（轉向/視窗縮放）才保持中心校正。
  const bigChange = lastMapSize && (r.width !== lastMapSize.w ||
    Math.abs(r.height - lastMapSize.h) > 150);
  if (bigChange) {
    if (Math.abs(r.height - lastMapSize.h) > 150) lockAppHeight();
    const cx = (lastMapSize.w / 2 - view.x) / view.k;
    const cy = (lastMapSize.h / 2 - view.y) / view.k;
    view.x = r.width / 2 - cx * view.k;
    view.y = r.height / 2 - cy * view.k;
    applyView();
    lastMapSize = { w: r.width, h: r.height };
  }
  if (state) { updateAlarm(); lastMinimapAt = 0; drawMinimap(); }
});
// ---------- MMO RPG layer ----------
// Character, levels, skills, quests, loot, boss events. Online play is
// layered on by net.js (server state wins); offline it falls back to
// single-player practice. War reports are system/faction reports and real
// player shouts, never fake human chat. Progress persists in localStorage.
let questStep = 0, questIdx = -1, mainQuestIdx = 0, homeHeldSince = 0;
let shieldUntil = -1, bossTarget = -1, bossFaction = -1, bossUntil = -1;
let protectedUntil = {}, nextAirdropAt = 75;
let nextBossAt = 100, bossWarned = false, warRunning = false;
const TITLES = [[8, "王者"], [5, "領主"], [3, "守護者"], [2, "守衛"], [1, "新兵"]];
const char = { name: "守護者", lv: 1, exp: 0, coins: 0, heal: 1, boost: 0,
               contrib: 0, daily: null, contribByTown: {}, nameChangedAt: 0, nameSet: false,
               inviteCode: "", invites: 0, inviteClaimed: {} };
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

// ---------- 邀請福利 ----------
// 福利給面子與方便，不給攻擊力、不灌貢獻；招募榜與貢獻榜分開。
// 邀請人數與獎勵由伺服器確認朋友完成第一場後結算；離線時先本地
// 顯示，連上後以伺服器紀錄為準。
const INVITE_REWARD = { coins: 100, heal: 2, boost: 1 };
const INVITE_MILESTONES = [
  [1, "稱號「招募者」＋專屬戰旗樣式"],
  [3, "喊話支援冷卻 60 秒縮短為 40 秒"],
  [5, "名字金框＋排行榜招募標記"],
  [10, "家鄉主城旗幟升級外觀"],
];
if (!char.inviteCode) {
  char.inviteCode = "tw" + Math.random().toString(36).slice(2, 8) +
    Math.random().toString(36).slice(2, 5);
  saveChar();
}
if (!char.inviteClaimed) char.inviteClaimed = {};
function shoutCooldownSec() { return (char.invites || 0) >= 3 ? 40 : 60; }
function inviteLink() {
  const base = location.origin && location.origin !== "null"
    ? location.origin + location.pathname
    : location.href.split(/[?#]/)[0];
  return `${base}?inv=${char.inviteCode}&from=${encodeURIComponent(char.name)}&home=${homeIdx}`;
}
function inviteText() {
  const home = TOWNS[homeIdx];
  return `我在守${home.name}，今晚九點開戰，點進來跟我同隊守${COUNTIES[player].name}——不用註冊，完成第一場我們各得金幣、補血包和加倍卡：${inviteLink()}`;
}
function clearPendingInvite() {
  pendingInvite = null;
  try { localStorage.removeItem("ttw-invite-pending"); } catch (e) { /* ignore */ }
}
function renderInvite() {
  const linkEl = $("inviteLink");
  if (!linkEl || typeof player !== "number") return;
  linkEl.value = inviteLink();
  const n = char.invites || 0;
  $("inviteCountLine").textContent =
    `已成功邀請 ${n} 人（朋友完成第一場才算，伺服器結算）`;
  $("inviteMileFill").style.width = Math.min(100, n / 10 * 100) + "%";
  $("inviteMileList").innerHTML = INVITE_MILESTONES.map(([need, label]) =>
    `<li class="${n >= need ? "done" : ""}"><span class="tag">邀 ${need} 人</span>` +
    `<span>${label}</span><span class="rw">${n >= need ? "已解鎖" : `還差 ${need - n} 人`}</span></li>`
  ).join("");
  $("recruitBoard").innerHTML =
    `<li class="me"><span class="n">1. ${char.name}（你）${n >= 1 ? "・招募者" : ""}</span>` +
    `<span class="v">成功邀請 ${n} 人</span></li>` +
    `<li><span class="n">全縣市招募排名</span><span class="v">尚未開放</span></li>`;
}
async function shareInvite(copyOnly) {
  const txt = inviteText();
  if (!copyOnly) {
    try {
      if (navigator.share) {
        await navigator.share({ text: txt });
        say("邀請已分享出去，朋友完成第一場你們各得獎勵！");
        return;
      }
      throw new Error("no share");
    } catch (e) { if (e && e.name === "AbortError") return; }
  }
  try {
    await navigator.clipboard.writeText(txt);
    say("邀請文已複製，貼到 Threads 或 LINE 揪朋友一起守家鄉！");
  } catch (e) { say(txt); }
}
$("inviteShare").onclick = () => shareInvite(false);
$("inviteCopy").onclick = () => shareInvite(true);
$("inviteRewardOk").onclick = () => {
  $("inviteReward").hidden = true;
  document.body.classList.remove("guide-open");
};
// 被邀者完成第一場（攻下任一鄉鎮或完成任務 1）→ 獎勵到帳呈現
function maybeClaimInviteReward() {
  if (!pendingInvite) return;
  if (pendingInvite.code === char.inviteCode) { clearPendingInvite(); return; }
  if (char.inviteClaimed[pendingInvite.code]) { clearPendingInvite(); return; }
  const from = pendingInvite.from;
  char.inviteClaimed[pendingInvite.code] = Date.now();
  char.heal += INVITE_REWARD.heal;
  char.boost += INVITE_REWARD.boost;
  clearPendingInvite();
  saveChar();
  addCoins(INVITE_REWARD.coins);
  renderChar(); renderSkills();
  $("inviteRewardText").textContent =
    `你完成第一場了！${from} 邀請你的獎勵到帳，${from} 也會得到同樣的獎勵。`;
  openSheet(null);
  $("inviteReward").hidden = false;
  document.body.classList.add("guide-open");
  feed(`邀請獎勵到帳：金幣 +${INVITE_REWARD.coins}、補血包 +${INVITE_REWARD.heal}、加倍卡 +${INVITE_REWARD.boost}。`, "good", "系統");
  beep(1175, .3, "triangle"); buzz([80, 50, 80]);
}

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
const CONTRIB_TITLES = [[600, "柱石"], [300, "功臣"], [150, "先鋒"], [50, "守衛"], [0, "鄉親"]];
function contribTitle() { return CONTRIB_TITLES.find(([n]) => char.contrib >= n)[1]; }
// 貢獻防刷：同一鄉鎮反覆攻防遞減（第 n 次 ×0.5^(n-1)）
function addContrib(base, townIdx) {
  let gain = base;
  if (townIdx !== undefined && townIdx >= 0) {
    const n = char.contribByTown[townIdx] || 0;
    gain = Math.max(1, Math.round(base * Math.pow(0.5, n)));
    char.contribByTown[townIdx] = n + 1;
  }
  char.contrib += gain;
  saveChar();
  return gain;
}
function renderCountyBoard() {
  const el = $("countyBoard");
  if (!el || !state) return;
  $("countyBoardTitle").textContent = `${COUNTIES[player].name}貢獻榜`;
  // 電腦軍團列：以邊境守軍兵力換算，標明是軍團，不冒充真人
  const border = TOWNS.map((t, i) => i).filter(i =>
    state.owner[i] === player && TOWNS[i].nb.some(j => state.owner[j] !== player));
  const legions = border.slice(0, 4).map(i => ({
    name: `${TOWNS[i].name}守軍（電腦軍團）`,
    contrib: Math.round(state.hp[i] / 2), me: false,
  }));
  const rows = [{ name: `${char.name}（你）・${contribTitle()}`, contrib: char.contrib, me: true },
                ...legions].sort((a, b) => b.contrib - a.contrib);
  el.innerHTML = rows.map((r, i) =>
    `<li class="${r.me ? "me" : ""}"><span class="n">${i + 1}. ${r.name}</span>` +
    // 邀 5 人里程碑：排行榜招募標記（只標記，不灌貢獻）
    (r.me && (char.invites || 0) >= 5 ? `<span class="recruit-tag">招募</span>` : "") +
    `<span class="v">貢獻 ${r.contrib}</span></li>`).join("");
}
function renderChar() {
  const initial = COUNTIES[player].name[0];
  $("charBadge").textContent = initial;
  $("charBadge").style.background = COUNTIES[player].color;
  $("charBadge2").textContent = initial;
  $("charBadge2").style.background = COUNTIES[player].color;
  // 邀請里程碑外觀：邀1稱號招募者＋戰旗、邀5名字金框、邀10主城旗幟升級
  const invN = char.invites || 0;
  $("charName").textContent = `${char.name}・${contribTitle()}${invN >= 1 ? "・招募者" : ""}`;
  $("charName").classList.toggle("gold-name", invN >= 5);
  $("charBadge").classList.toggle("gold-ring", invN >= 5);
  castle.classList.toggle("flag-up", invN >= 1);
  castle.classList.toggle("castle-up", invN >= 10);
  $("charName2").textContent = char.name;
  $("charLv").textContent = "Lv" + char.lv;
  $("charTitle").textContent = titleOf(char.lv);
  const pct = Math.min(100, char.exp / expNeed(char.lv) * 100) + "%";
  $("expFill").style.width = pct;
  $("expFill2").style.width = pct;
  $("charSub").textContent =
    `Lv${char.lv}・經驗 ${char.exp}/${expNeed(char.lv)}・攻擊力 ${12 + (char.lv - 1) * 2}`;
  $("charFaction").textContent =
    `陣營：${COUNTIES[player].name}・貢獻 ${char.contrib}（${contribTitle()}）・金幣 ${char.coins}`;
  renderCountyBoard();
  $("bagLine").textContent =
    `補血包 ${char.heal}・攻擊加倍卡 ${char.boost}（在地圖下方快捷欄點了就用）`;
  $("coins").textContent = char.coins;
  renderInvite();
}
// 社群護欄（與伺服器 isCleanText 同清單；伺服器端也會擋，前端先提示）
const BLOCK_WORDS = ["幹你娘","幹你","靠北","靠腰","三小","白癡","白痴","智障","去死","王八蛋","賤人","婊子",
  "fuck","shit","bitch","asshole","台獨","統一台灣","武統","共產黨","民進黨","國民黨","民眾黨",
  "習近平","蔡英文","賴清德","柯文哲","韓國瑜","番仔","外省豬","本省豬","支那","黑鬼","死外勞",
  "原住民都","客家人都","系統管理員","官方客服","管理員","系統","官方","admin"];
function isCleanText(text) {
  const raw = String(text || "");
  const norm = raw.toLowerCase().replace(/[\s\-_.·・*＊]/g, "");
  if (BLOCK_WORDS.some(w => norm.includes(w))) return false;
  if (/https?:|www\.|\.com|\.tw|\.net|\.org|line\.me|t\.me\//i.test(raw)) return false;
  if (/09\d{8}/.test(norm) || /\d{8,}/.test(norm)) return false;
  return true;
}
function validName(v) {
  if (v.length < 2 || v.length > 10) return "名字要 2 到 10 個字。";
  if (!isCleanText(v)) return "這個名字不能用，換一個。";
  return null;
}
$("nameSave").onclick = () => {
  const v = $("nameInput").value.trim();
  const err = validName(v);
  if (err) { say(err); return; }
  const waitH = 24 - (Date.now() - (char.nameChangedAt || 0)) / 3600000;
  if (char.nameSet && waitH > 0) {
    say(`改名冷卻中，還要等約 ${Math.ceil(waitH)} 小時。`);
    return;
  }
  char.name = v; char.nameSet = true; char.nameChangedAt = Date.now();
  saveChar(); renderChar();
  feed(`你改名為「${v}」。`, null, "系統");
  say(`名字改好了：${v}`);
};

// --- quests ---
function ensureQuest() {
  if (!state || questStep >= 3) { if (questStep >= 3) questIdx = -1; return; }
  if (questIdx < 0 || state.owner[questIdx] === player ||
      !isMyAttackable(questIdx))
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
      splash("主線任務完成！"); addContrib(15);
      feed(`主線任務完成，獎勵經驗 ${q.exp}、金幣 ${q.coins}。`, "good", "系統");
      addCoins(q.coins); gainExp(q.exp, "主線任務");
    }
    renderQuestList();
  }
  DAILY_QUESTS.forEach(q => {
    if (q.done() && !daily().claimed[q.id]) {
      daily().claimed[q.id] = 1; saveChar();
      splash("每日任務完成！"); addContrib(15);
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
  if (isExiled()) {
    text = `流亡軍團：${TOWNS[homeIdx].name}周邊反攻・3 倍！`;
    boss = true;
  } else if (state.owner[homeIdx] !== player) {
    text = `搶回${TOWNS[homeIdx].name}・敵軍 ${Math.round(state.hp[homeIdx])}・1.5 倍`;
    boss = true;
  } else if (elapsed < bossUntil && bossTarget >= 0) {
    text = `攻堅：${bossUntil - elapsed} 秒攻下${TOWNS[bossTarget].name}！`;
    boss = true;
  } else if (questStep < 3 && questIdx >= 0) {
    text = `任務 ${questStep + 1}/3 攻下${TOWNS[questIdx].name}`;
  } else if (mainQuestIdx < MAIN_QUESTS.length) {
    text = `主線：${MAIN_QUESTS[mainQuestIdx].text()}`;
  } else {
    const diff = myRank > 1 ? rank[myRank - 2].towns - landCount() + 1 : 0;
    text = `第 ${myRank} 名・佔全台 ${Math.round(landCount() / 368 * 100)}%` +
           (diff ? `・再攻 ${diff} 區追上前一名` : "・守住領先！");
  }
  if (text !== lastGoalText) { bar.textContent = text; bar.title = text; lastGoalText = text; }
  bar.classList.toggle("boss", boss);
}

// --- loot on capture ---
function onPlayerCapture(idx) {
  protectedUntil[idx] = elapsed + 30; // 易主保護 30 秒（單人/連線一致），期間打不回來
  addContrib(10, idx);
  if (idx === homeIdx) {
    splash(`搶回家鄉${TOWNS[idx].name}了！`, "level");
    feed(`家鄉${TOWNS[idx].name}奪回！主城旗幟重新升起，獎勵經驗 80、金幣 80。`, "good", "陣營");
    state.hp[idx] = 85; // 家鄉血厚：搶回後守軍直接補到 85
    addCoins(80); gainExp(80, "搶回家鄉");
    buzz([80, 50, 80]); beep(1175, .3, "triangle");
    placeCastle();
  }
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
  maybeClaimInviteReward(); // 攻下第一區＝完成第一場，邀請獎勵到帳
}

// --- 插旗宣言：攻下留一句，10 分鐘消失；連線伺服器權威，單人本地呈現 ---
let localDeclarations = {}; // idx -> {text, by, expiresAt(elapsed), reports:Set, hidden}
let declareIdx = -1, declareTimer = null;
function declarationOf(idx) {
  const net = (window.TTW_DECLARATIONS || []).find(d => d.idx === idx);
  if (net) return { ...net, online: true };
  const local = localDeclarations[idx];
  if (local && !local.hidden && elapsed < local.expiresAt)
    return { idx, text: local.text, by: local.by, online: false };
  return null;
}
function showDeclareBar(idx) {
  declareIdx = idx;
  const home = TOWNS[homeIdx];
  $("declareTitle").textContent =
    `攻下${TOWNS[idx].name}！留一句插旗宣言（15 字內，10 分鐘消失）`;
  const presets = [`${home.name}人來了`, `守住${home.name}`, "今晚九點見", "鄉親集結，守家鄉"];
  $("declarePresets").innerHTML = "";
  presets.forEach(txt => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = txt;
    b.onclick = () => submitDeclaration(txt);
    $("declarePresets").appendChild(b);
  });
  $("declareInput").value = "";
  $("declareBar").hidden = false;
  clearTimeout(declareTimer);
  declareTimer = setTimeout(() => { $("declareBar").hidden = true; }, 20000);
}
function submitDeclaration(raw) {
  const text = String(raw || "").trim().slice(0, 15);
  if (!text || declareIdx < 0) return;
  if (!isCleanText(text)) { say("這句不能用：罵人、政治、歧視、網址、電話都不行，換一句。"); return; }
  const idx = declareIdx;
  $("declareBar").hidden = true;
  if (window.TTW_NET && window.TTW_NET.connected && window.TTW_NET.declare) {
    window.TTW_NET.declare(idx, text);
    feed(`你在${TOWNS[idx].name}插旗：「${text}」`, "good", "宣言");
  } else {
    localDeclarations[idx] = { text, by: char.name, expiresAt: elapsed + 600,
      reports: new Set(), hidden: false };
    feed(`你在${TOWNS[idx].name}插旗：「${text}」（單人呈現，10 分鐘消失）`, "good", "宣言");
  }
  renderPanel();
}
$("declareSend").onclick = () => submitDeclaration($("declareInput").value);
$("declareSkip").onclick = () => { $("declareBar").hidden = true; };

// --- 喊話支援：求援文分享＋遊戲內集結效果 ---
async function shoutForHelp() {
  if (over || elapsed < shoutReadyAt) return;
  shoutReadyAt = elapsed + shoutCooldownSec(); // 邀 3 人里程碑：60→40 秒
  rallyUntil = elapsed + 20;
  // 集結：邊境鄉鎮立刻補血，20 秒攻擊提升 1.5 倍
  let healed = 0;
  TOWNS.forEach((t, i) => {
    if (state.owner[i] === player && t.nb.some(j => state.owner[j] !== player)) {
      state.hp[i] = Math.min(100, state.hp[i] + 12); healed++;
    }
  });
  addContrib(5);
  splash("喊話支援！鄉親集結！");
  feed(`你喊話支援，${healed} 個邊境鄉鎮補血，20 秒攻擊提升。`, "good", "陣營");
  beep(880, .2, "triangle"); buzz(60);
  const home = TOWNS[homeIdx], mine = landCount();
  const homeLost = state.owner[homeIdx] !== player;
  // 攻打方：家鄉淪陷看佔領者；還守著看接壤敵區裡領地最大的縣市。
  const attacker = homeLost ? COUNTIES[state.owner[homeIdx]].name
    : (() => {
        const foes = [...new Set(home.nb.map(j => state.owner[j]).filter(o => o !== player))];
        if (!foes.length) return "敵軍";
        return COUNTIES[foes.sort((a, b) =>
          state.owner.filter(o => o === b).length - state.owner.filter(o => o === a).length)[0]].name;
      })();
  const hpPct = Math.max(0, Math.round(state.hp[homeIdx]));
  const txt = homeLost
    ? `${home.name}被攻陷了！${attacker}打進來了，我們${home.county}只剩 ${mine} 個鄉鎮，${home.county}人快來救，搶回家鄉——點開就能玩，不用註冊：${inviteLink()}`
    : `${home.name}告急！${attacker}打進來了，剩 ${hpPct}% 血，${home.county}人快來救——點開就能玩，不用註冊：${inviteLink()}`;
  renderPanel();
  try {
    if (navigator.share) { await navigator.share({ text: txt }); say("求援文已分享出去，鄉親集結中！"); }
    else throw new Error("no share");
  } catch (e) {
    try {
      await navigator.clipboard.writeText(txt);
      say("求援文已複製，貼到 Threads 或 LINE 拉鄉親來支援！");
    } catch (e2) { say(txt); }
  }
}
$("shoutBtn").onclick = shoutForHelp;
$("alarmShout").onclick = shoutForHelp;

// --- skills & items ---
const SKILLS = [
  { id: "cannon", name: "炮擊", sub: "大傷害", unlock: 1, cd: 20, readyAt: 0,
    cast() {
      const target = (selected >= 0 && state.owner[selected] !== player &&
        isMyAttackable(selected)) ? selected : questIdx;
      if (target < 0) { say("炮擊要先選一個打得到的敵區，或先接任務目標。"); return false; }
      if (protectionLeft(target) > 0) {
        say(`${TOWNS[target].name}保護中還剩 ${protectionLeft(target)} 秒，炮擊先留著。`);
        return false;
      }
      select(target);
      const ev = GameCore.applyHit(state, TOWNS, player, target, 45 + char.lv * 5, homeIdx,
        balanceMultFor(target).mult);
      if (ev.type !== "heal") markAttacked(target);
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
    feed("敵軍守備集結中，15 秒後攻堅挑戰開始！", "bad", "系統");
    splash("攻堅挑戰將開始…", "bad");
    beep(220, .3, "sawtooth");
  }
  if (elapsed >= nextBossAt && bossTarget < 0) {
    // 電腦只防守：Boss 是攻堅挑戰——目標敵區守軍回血加倍，
    // 45 秒內攻下有大獎勵，攻不下也不會丟領地。
    const target = recommended();
    if (target >= 0) {
      bossTarget = target;
      bossFaction = state.owner[target];
      bossUntil = elapsed + 45;
      splash(`攻堅挑戰！攻下${TOWNS[bossTarget].name}！`, "bad");
      feed(`${COUNTIES[bossFaction].name}守軍集結${TOWNS[bossTarget].county}${TOWNS[bossTarget].name}，防守回血加倍，45 秒內攻下獎勵經驗 80、金幣 80！`, "bad", "系統");
      beep(196, .4, "sawtooth"); buzz([80, 50, 80]);
      select(bossTarget); // 不自動移鏡頭
      renderTowns(new Set([bossTarget]));
    } else nextBossAt = elapsed + 60;
  }
  if (bossTarget >= 0 && elapsed >= bossUntil) {
    if (state.owner[bossTarget] === player) {
      splash("攻堅成功！");
      feed(`攻下${TOWNS[bossTarget].name}，獎勵經驗 80、金幣 80、補血包 +1。`, "good", "系統");
      char.heal++; addCoins(80); gainExp(80, "攻堅挑戰");
    } else {
      splash("攻堅未果，再接再厲");
      feed(`${TOWNS[bossTarget].name}守軍撐過挑戰，領地沒有損失。`, null, "系統");
    }
    renderTowns(new Set([bossTarget]));
    bossTarget = -1; bossUntil = -1; bossWarned = false;
    nextBossAt = elapsed + 180;
    renderSkills();
  }
}

// --- onboarding guide / war start gate ---
function showGuide() {
  try {
    if (!localStorage.getItem("ttw-first-at"))
      localStorage.setItem("ttw-first-at", String(Date.now()));
  } catch (e) { /* private mode */ }
  openSheet(null);
  $("guideCounty").textContent = COUNTIES[player].name;
  $("guideHome").textContent = TOWNS[homeIdx].name;
  const inv = $("guideInvite");
  if (pendingInvite && pendingInvite.code !== char.inviteCode &&
      !char.inviteClaimed[pendingInvite.code]) {
    inv.hidden = false;
    inv.textContent = `${pendingInvite.from} 邀請你一起守${COUNTIES[player].name}！` +
      `家鄉已預選${TOWNS[homeIdx].name}，站在邀請者戰區旁。` +
      `完成第一場（攻下一個鄉鎮），你們各得金幣 100、補血包 2 個、加倍卡 1 張。`;
  } else inv.hidden = true;
  $("guide").hidden = false;
  document.body.classList.add("guide-open");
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
  const v = $("guideName").value.trim();
  if (v && !validName(v)) {
    char.name = v; char.nameSet = true; char.nameChangedAt = Date.now();
    saveChar(); renderChar();
  }
  $("guide").hidden = true;
  document.body.classList.remove("guide-open");
  try { localStorage.setItem("ttw-guide-seen", "1"); } catch (e) { /* ignore */ }
  beginWar();
};

// Open straight into the war: no dead map waiting for a start button.
homeIdx = defaultHome; player = TOWNS[homeIdx].c;
// ---------- 白天戰報館＋封盤圖卡＋主戰階段 ----------
function taipeiMins() {
  const t = new Date(Date.now() + 8 * 3600e3);
  return t.getUTCHours() * 60 + t.getUTCMinutes();
}
function localPhase() {
  const q = new URLSearchParams(location.search).get("preview");
  if (q === "hall") return "hall";
  if (q === "battle") return "opening";
  if (window.TTW_BATTLE && window.TTW_BATTLE.phase) return window.TTW_BATTLE.phase;
  const m = taipeiMins();
  if (m < 1260 || m >= 1305) return "hall";
  if (m < 1280) return "opening";
  if (m < 1295) return "focus";
  return "decisive";
}
function drawOwnerMap(canvas, owner) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#101a29"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const xs = TOWNS.map(t => t.x), ys = TOWNS.map(t => t.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const sx = canvas.width / (maxX - minX), sy = canvas.height / (maxY - minY);
  const s = Math.min(sx, sy) * 0.92;
  const ox = (canvas.width - (maxX - minX) * s) / 2, oy = (canvas.height - (maxY - minY) * s) / 2;
  TOWNS.forEach((t, i) => {
    ctx.fillStyle = COUNTIES[owner ? owner[i] : t.c].color;
    ctx.beginPath();
    ctx.arc(ox + (t.x - minX) * s, oy + (t.y - minY) * s, Math.max(5, s * 12), 0, 7);
    ctx.fill();
  });
}
function renderHall() {
  const phase = localPhase();
  const trial = sessionStorage.getItem("ttw-trial") === "1";
  const show = phase === "hall" && !trial;
  $("hall").hidden = !show;
  const bar = $("phaseBar");
  if (phase !== "hall") {
    const focus = window.TTW_BATTLE && window.TTW_BATTLE.focusTown;
    bar.hidden = false;
    bar.textContent = phase === "opening" ? "第一幕・開局搶地（21:20 焦點事件）"
      : phase === "focus" ? `第二幕・焦點事件：集火${focus || "交通樞紐"}！攻下額外獎勵`
      : "第三幕・決戰（21:45 封盤）";
  } else bar.hidden = true;
  if (!show) return;
  const last = window.TTW_LASTNIGHT;
  if (last && last.owner) {
    $("hallTitle").textContent = `昨晚冠軍：${last.champion}`;
    $("hallSub").textContent =
      `${last.date} 封盤版圖，${last.champion}拿下 ${last.championTowns} 區` +
      (last.mvp ? `；MVP ${last.mvp}（${last.mvpTown}）` : "") + "。今晚九點討回來。";
    $("hallEmpty").hidden = true;
    drawOwnerMap($("hallMap"), last.owner);
  } else {
    $("hallEmpty").hidden = false;
    drawOwnerMap($("hallMap"), null);
  }
  const wall = window.TTW_DECL_WALL || (last && last.declarations) || [];
  $("hallWall").innerHTML = wall.length
    ? wall.map(d => `<span>${d.town}「${d.text}」— ${d.by}</span>`).join("")
    : "<span>宣言牆還空著，今晚攻下敵區插第一支旗</span>";
  const res = window.TTW_RESERVATIONS;
  $("hallReserve").textContent = res
    ? `今晚集火預約：${res.count} 人${res.mine ? "（你已預約）" : ""}`
    : "今晚集火預約：連上伺服器後顯示真實人數";
  const metrics = window.TTW_METRICS || [];
  $("hallMetrics").textContent = metrics.length
    ? "驗證計數（匿名聚合）：" + metrics.map(m =>
      `${m.date} 參戰 ${m.players} 人・圖卡 ${m.cards}・分享 ${m.shares}` +
      (m.returnRate === null ? "" : `・次晚回訪 ${m.returnRate}%`)).join("；")
    : "";
  const m = taipeiMins();
  const wait = m < 1260 ? 1260 - m : 1260 + 1440 - m;
  $("hallCountdown").textContent =
    `距離今晚 21:00 開戰還有 ${Math.floor(wait / 60)} 小時 ${wait % 60} 分`;
}
window.renderHall = renderHall;
setInterval(renderHall, 30000);
$("hallTrialBtn").onclick = () => {
  sessionStorage.setItem("ttw-trial", "1");
  renderHall();
  say("試玩沙盒：隨便打，不計正式版圖。主戰每晚 21:00–21:45。");
};
$("hallReserveBtn").onclick = () => {
  if (window.TTW_NET && window.TTW_NET.connected && window.TTW_NET.reserve)
    window.TTW_NET.reserve();
  else say("連不上伺服器，預約沒送出——不灌假人數，連上再按一次。");
};
$("hallCopyBtn").onclick = async () => {
  const home = TOWNS[homeIdx];
  const res = window.TTW_RESERVATIONS;
  const txt = `今晚九點開戰！${home.county}${home.name}需要鄉親集結守家鄉` +
    (res && res.count ? `，已有 ${res.count} 人預約` : "") +
    `——45 分鐘定勝負，點開就能玩，不用註冊：${inviteLink()}`;
  try {
    await navigator.clipboard.writeText(txt);
    say("揪人文已複製，貼到 Threads 拉鄉親。");
  } catch (e) { say(txt); }
};
// 封盤戰報圖卡 1080x1350，canvas 程式繪字不亂碼
let cardBlob = null;
function makeWarCard() {
  const last = window.TTW_LASTNIGHT;
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#101a29"; ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#e0b354"; ctx.font = "900 44px sans-serif";
  ctx.fillText("台灣鄉鎮領土戰・封盤戰報", 64, 96);
  ctx.fillStyle = "#f4ead2"; ctx.font = "900 84px sans-serif";
  ctx.fillText(last ? `冠軍 ${last.champion}` : "今晚九點開戰", 64, 200);
  ctx.font = "700 40px sans-serif"; ctx.fillStyle = "#c8d4e2";
  ctx.fillText(last ? `${last.date}・${last.championTowns} 區` +
    (last.mvp ? `・MVP ${last.mvp}（${last.mvpTown}）` : "") : "21:00–21:45・45 分鐘定勝負", 64, 262);
  const map = document.createElement("canvas");
  map.width = 952; map.height = 760;
  drawOwnerMap(map, last ? last.owner : null);
  ctx.drawImage(map, 64, 300);
  const quote = (window.TTW_DECL_WALL || (last && last.declarations) || [])[0];
  ctx.fillStyle = "#e0b354"; ctx.font = "900 46px sans-serif";
  ctx.fillText(quote ? `「${quote.text}」— ${quote.by}・${quote.town}` : "守住你的家鄉！", 64, 1150);
  ctx.fillStyle = "#f4ead2"; ctx.font = "700 38px sans-serif";
  ctx.fillText("每晚 21:00–21:45 開戰・不用註冊", 64, 1230);
  ctx.font = "600 32px sans-serif"; ctx.fillStyle = "#8fa3ba";
  ctx.fillText("taiwan-township-war.pages.dev", 64, 1290);
  return canvas;
}
$("hallCardBtn").onclick = () => {
  const canvas = makeWarCard();
  canvas.toBlob(blob => {
    cardBlob = blob;
    $("hallCardImg").src = URL.createObjectURL(blob);
    $("hallCardBox").hidden = false;
    if (window.TTW_NET && window.TTW_NET.card) window.TTW_NET.card("make");
  }, "image/png");
};
$("hallCardSave").onclick = () => {
  if (!cardBlob) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(cardBlob);
  a.download = "township-war-report.png";
  a.click();
};
$("hallCardShare").onclick = async () => {
  if (!cardBlob) return;
  const file = new File([cardBlob], "township-war-report.png", { type: "image/png" });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], text: "今晚九點開戰，守家鄉！" });
      if (window.TTW_NET && window.TTW_NET.card) window.TTW_NET.card("share");
    } else $("hallCardSave").click();
  } catch (e) { /* user cancelled */ }
};

state = GameCore.createState(TOWNS);
// ---------- 全台劃線：每日一題二選一（HTTP 投票，不用高頻 WS） ----------
const DEBATE_API = "https://taiwan-township-war-room.lalawgwg99.workers.dev";
let debateState = null, debateSide = 0, debateMode = "color";
function debateToken() {
  let tok = localStorage.getItem("ttw-token");
  if (!tok) {
    tok = "u" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { localStorage.setItem("ttw-token", tok); } catch (e) { /* ignore */ }
  }
  return tok;
}
TOWNS.forEach((t, i) => $("debateTown").add(new Option(t.county + t.name, i)));
$("debateTown").value = String(homeIdx);
function drawDebateMap() {
  const canvas = $("debateMap"), ctx = canvas.getContext("2d");
  ctx.fillStyle = "#101a29"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const xs = TOWNS.map(t => t.x), ys = TOWNS.map(t => t.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const s = Math.min(canvas.width / (maxX - minX), canvas.height / (maxY - minY)) * 0.92;
  const ox = (canvas.width - (maxX - minX) * s) / 2, oy = (canvas.height - (maxY - minY) * s) / 2;
  TOWNS.forEach((t, i) => {
    const info = debateState && debateState.towns[i];
    let color = "#33465e";
    if (info) {
      if (debateMode === "quote") color = info.top ? (info.top.side === 0 ? "#e07b39" : "#3f8fd2") : "#33465e";
      else color = info.a === info.b ? "#8a7a4a" : info.a > info.b ? "#e07b39" : "#3f8fd2";
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (t.x - minX) * s, oy + (t.y - minY) * s, Math.max(5, s * 12), 0, 7);
    ctx.fill();
  });
}
function renderDebate() {
  if (!debateState) { drawDebateMap(); return; }
  const { topic, counts, golden, topToday } = debateState;
  $("debateTopic").textContent = `今日：${topic.a} vs ${topic.b}`;
  $("debateSideA").textContent = `${topic.a}（${counts[0]} 人）`;
  $("debateSideB").textContent = `${topic.b}（${counts[1]} 人）`;
  $("debateSideA").classList.toggle("picked", debateSide === 0);
  $("debateSideB").classList.toggle("picked", debateSide === 1);
  const mine = debateState.towns[$("debateTown").value];
  $("debateEmpty").textContent = mine && mine.top
    ? `${TOWNS[$("debateTown").value].name}頭條：「${mine.top.text}」`
    : "本區尚無宣言，來搶頭香。";
  $("debateGolden").innerHTML = (golden && golden.length)
    ? golden.map(g => `<li>${g.county}${g.town}「${g.text}」（${g.wins} 勝）</li>`).join("")
    : "<li>金句榜還空著，明天換題後昨日勝句會上榜。</li>";
  drawDebateMap();
}
async function loadDebate() {
  try {
    const r = await fetch(DEBATE_API + "/debate/state");
    debateState = await r.json();
  } catch (e) { debateState = null; }
  renderDebate();
  loadDebatePair();
}
async function loadDebatePair() {
  const box = $("debatePair");
  try {
    const r = await fetch(DEBATE_API + "/debate/pair?token=" + encodeURIComponent(debateToken()));
    const data = await r.json();
    if (!data.pair) {
      box.innerHTML = "<p class=\"hall-empty\">宣言還不夠配對，先留一句搶頭香。</p>";
      return;
    }
    box.innerHTML = "";
    data.pair.forEach(d => {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = "";
      b.appendChild(document.createTextNode(`「${d.text}」`));
      const small = document.createElement("small");
      small.textContent = `${d.county}${d.town}・${d.side === 0 ? debateState.topic.a : debateState.topic.b}・點我勝出`;
      b.appendChild(small);
      b.onclick = async () => {
        const resp = await fetch(DEBATE_API + "/debate/vote", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: debateToken(), pairId: data.pairId, winnerId: d.id }),
        });
        const out = await resp.json();
        if (out.state) { debateState = out.state; renderDebate(); }
        else say("這組已經投過了，換下一組。");
        loadDebatePair();
      };
      box.appendChild(b);
    });
  } catch (e) {
    box.innerHTML = "<p class=\"hall-empty\">連不上伺服器，邊界審判暫停。</p>";
  }
}
$("debateSideA").onclick = () => { debateSide = 0; renderDebate(); };
$("debateSideB").onclick = () => { debateSide = 1; renderDebate(); };
$("debateTown").onchange = renderDebate;
$("debateModeColor").onclick = () => { debateMode = "color"; renderDebate(); };
$("debateModeQuote").onclick = () => { debateMode = "quote"; renderDebate(); };
$("debateSubmit").onclick = async () => {
  const text = $("debateText").value.trim().slice(0, 15);
  if (!text) { say("先寫一句 15 字內的嗆聲。"); return; }
  if (!isCleanText(text)) { say("這句不能用：罵人、政治、歧視、網址、電話都不行。"); return; }
  try {
    const r = await fetch(DEBATE_API + "/debate/declare", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: debateToken(), town: +$("debateTown").value,
        side: debateSide, text }),
    });
    const out = await r.json();
    if (out.state) {
      debateState = out.state; renderDebate(); loadDebatePair();
      say("站隊成功！你的嗆聲已釘上地圖，晚上九點回來打仗。");
    } else say(out.error === "bad-words" ? "這句被護欄擋下了，換一句。" : "送出失敗，稍後再試。");
  } catch (e) { say("連不上伺服器，宣言沒送出。"); }
};
$("debateCardBtn").onclick = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 1080; canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#101a29"; ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#e0b354"; ctx.font = "900 44px sans-serif";
  ctx.fillText("全台劃線・文化邊界", 64, 96);
  ctx.fillStyle = "#f4ead2"; ctx.font = "900 64px sans-serif";
  const topic = debateState ? debateState.topic : { a: "肉燥飯", b: "滷肉飯" };
  ctx.fillText(`${topic.a} vs ${topic.b}`, 64, 190);
  ctx.font = "700 38px sans-serif"; ctx.fillStyle = "#c8d4e2";
  ctx.fillText(debateState ? `${debateState.date}・${topic.a} ${debateState.counts[0]} 人／${topic.b} ${debateState.counts[1]} 人` : "", 64, 252);
  const map = document.createElement("canvas");
  map.width = 952; map.height = 700;
  const keep = $("debateMap");
  drawDebateMap();
  ctx.drawImage(keep, 64, 290, 952, 700);
  const top = debateState && debateState.topToday && debateState.topToday[0];
  ctx.fillStyle = "#e0b354"; ctx.font = "900 44px sans-serif";
  ctx.fillText(top ? `金句「${top.text}」— ${top.county}${top.town}` : "來搶頭香，留你的嗆聲", 64, 1080);
  ctx.fillStyle = "#f4ead2"; ctx.font = "700 38px sans-serif";
  ctx.fillText("白天吵題目・晚上 21:00 打仗", 64, 1160);
  ctx.font = "600 32px sans-serif"; ctx.fillStyle = "#8fa3ba";
  ctx.fillText("taiwan-township-war.pages.dev", 64, 1230);
  canvas.toBlob(blob => {
    cardBlob = blob;
    $("hallCardImg").src = URL.createObjectURL(blob);
    $("hallCardBox").hidden = false;
    $("hallCardBox").scrollIntoView();
    if (window.TTW_NET && window.TTW_NET.card) window.TTW_NET.card("make");
  }, "image/png");
};
loadDebate();

start();
renderHall();
{ const r = svg.getBoundingClientRect(); lastMapSize = { w: r.width, h: r.height }; }
