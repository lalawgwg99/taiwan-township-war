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
// Attack-effects layer on top of towns (projectiles, impact rings, damage numbers).
const fxLayer = document.createElementNS(NS, "g");
fxLayer.setAttribute("class", "fx-layer");
g.appendChild(fxLayer);

// ---------- view (pan / zoom) ----------
let view = { x: 0, y: 0, k: 1 };
function applyView() {
  g.setAttribute("transform", `translate(${view.x} ${view.y}) scale(${view.k})`);
  const fs = Math.max(7, 17 / Math.sqrt(Math.max(view.k, 0.35)));
  document.querySelectorAll(".county-label").forEach(el => el.style.fontSize = fs + "px");
  selLabel.style.fontSize = Math.max(8, 19 / Math.sqrt(Math.max(view.k, 0.35))) + "px";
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
  view.x = r.width / 2 - TOWNS[i].x * view.k;
  view.y = r.height / 2 - TOWNS[i].y * view.k;
  applyView();
}
$("zin").onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1.45); };
$("zout").onclick = () => { const r = svg.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1 / 1.45); };
$("zfit").onclick = fit;
$("zhome").onclick = () => zoomToTown(homeIdx, 3.2);

const pointers = new Map();
let dragMoved = 0, lastPinch = 0, lastMid = null, downTown = null;
svg.addEventListener("pointerdown", e => {
  // Record the tapped town BEFORE setPointerCapture: capture retargets
  // pointerup to the <svg> itself, so e.target.dataset.i is lost there.
  downTown = (e.target.dataset && e.target.dataset.i !== undefined) ? +e.target.dataset.i : null;
  svg.setPointerCapture(e.pointerId);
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
  if (wasTap && downTown !== null) tapTown(downTown);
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
function feed(text, kind) {
  const ul = $("feedList");
  const li = document.createElement("li");
  if (kind) li.className = kind;
  li.innerHTML = `<span class="t">${clockStr()}</span>`;
  li.appendChild(document.createTextNode(text));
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
  return atk.reduce((best, i) => state.hp[i] < state.hp[best] ? i : best, atk[0]);
}
function renderTowns(changed) {
  const atk = new Set(GameCore.attackable(state, TOWNS, player));
  recoIdx = recommended();
  TOWNS.forEach((t, i) => {
    paths[i].classList.toggle("atk", atk.has(i));
    paths[i].classList.toggle("reco", i === recoIdx);
    paths[i].classList.toggle("threat",
      state.owner[i] === player && state.hp[i] < 45 && t.nb.some(j => state.owner[j] !== player));
    if (changed && !changed.has(i) && i !== selected) return;
    paths[i].setAttribute("fill", COUNTIES[state.owner[i]].color);
    paths[i].classList.toggle("sel", i === selected);
    paths[i].classList.toggle("home", i === homeIdx);
  });
  const reco = $("reco");
  if (recoIdx >= 0 && !over) {
    reco.disabled = false;
    reco.textContent = `打推薦目標：${TOWNS[recoIdx].county}${TOWNS[recoIdx].name}（血量 ${state.hp[recoIdx]}，最弱）`;
  } else { reco.disabled = true; reco.textContent = "目前沒有可打的接壤敵區"; }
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
  $("loss").textContent = state.losses;
  $("clicks").textContent = state.clicks;
  const mm = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const ss = String(timeLeft % 60).padStart(2, "0");
  $("clock").textContent = over ? "結算" : `${mm}:${ss}`;
  $("rank").innerHTML = GameCore.ranking(state, COUNTIES).slice(0, 8).map(r =>
    `<li class="${r.county === player ? "me" : ""}"><span class="dot" style="background:${COUNTIES[r.county].color}"></span><span class="n">${r.name}${r.county === player ? "（我方）" : ""}</span><span class="v">${r.towns} 區</span></li>`
  ).join("");
  if (selected >= 0) {
    const t = TOWNS[selected], own = state.owner[selected];
    $("selName").textContent = t.county + t.name + (selected === homeIdx ? "（家鄉）" : "");
    $("selInfo").textContent = own === player
      ? `我方領地，血量 ${state.hp[selected]}。點它或按住按鈕補強。`
      : `${COUNTIES[own].name}領地，血量 ${state.hp[selected]}。` +
        (GameCore.isAttackable(state, TOWNS, player, selected)
          ? "跟我方接壤，點它直接打！" : "沒跟我方接壤，先打下它旁邊的鄉鎮。");
    $("hpFill").style.width = state.hp[selected] + "%";
    selLabel.setAttribute("x", t.x); selLabel.setAttribute("y", t.y - 8);
    selLabel.textContent = t.name;
    const act = $("act");
    if (over) { act.disabled = true; act.textContent = "本季結束，開始新的一季再戰"; }
    else if (own === player) { act.disabled = false; act.textContent = `補強${t.name}（按住連打）`; }
    else if (GameCore.isAttackable(state, TOWNS, player, selected)) {
      act.disabled = false;
      act.textContent = `攻擊${t.name}（按住連打）` + (combo >= 5 ? ` 連擊 x${combo}` : "");
    } else { act.disabled = true; act.textContent = "沒接壤，打不到"; }
  }
  updateAlarm();
}
function updateAlarm() {
  const alarm = $("alarm");
  if (over) { alarm.hidden = true; return; }
  const homeHp = state.hp[homeIdx], homeOwned = state.owner[homeIdx] === player;
  const weakest = TOWNS.map((t, i) => i)
    .filter(i => state.owner[i] === player && state.hp[i] < 40 &&
      TOWNS[i].nb.some(j => state.owner[j] !== player))
    .sort((a, b) => state.hp[a] - state.hp[b])[0];
  if (!homeOwned) {
    $("alarmText").textContent = `家鄉${TOWNS[homeIdx].name}被攻陷了，搶回來有 1.5 倍！`;
    alarm.hidden = false;
  } else if (homeHp < 60) {
    $("alarmText").textContent = `家鄉${TOWNS[homeIdx].name}告急，血量只剩 ${homeHp}！`;
    alarm.hidden = false;
  } else if (weakest !== undefined) {
    $("alarmText").textContent = `${TOWNS[weakest].county}${TOWNS[weakest].name}快守不住了，血量 ${state.hp[weakest]}！`;
    alarm.hidden = false;
  } else alarm.hidden = true;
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
  const dmg = (9 + (combo >= 10 ? 3 : 0)) * (frenzy ? 2 : 1);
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
    feed(`你攻下${TOWNS[selected].county}${TOWNS[selected].name}！`, "good");
    say(`攻下${TOWNS[selected].county}${TOWNS[selected].name}了！新接壤的敵區已經亮起來，推薦目標也換了。`);
    renderTowns(new Set([selected]));
  }
  renderPanel();
}
// Hold the button to keep firing (still capped at 8 hits/sec).
let holdTimer = null;
$("act").addEventListener("pointerdown", e => {
  e.preventDefault();
  playerHit();
  clearInterval(holdTimer);
  holdTimer = setInterval(playerHit, 130);
});
["pointerup", "pointerleave", "pointercancel"].forEach(ev =>
  $("act").addEventListener(ev, () => clearInterval(holdTimer)));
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
        state.losses++;
        buzz([40, 40, 40]);
        beep(196, .22, "sawtooth");
        feed(`我方${TOWNS[dst].name}被${COUNTIES[ev.to].name}攻陷！`, "bad");
        say(`${TOWNS[dst].county}${TOWNS[dst].name}被${COUNTIES[ev.to].name}攻陷了，看地圖上的紅色警報，點它奪回來！`);
      } else if (ev.to !== player && Math.random() < .5) {
        feed(`${COUNTIES[ev.to].name}攻下${TOWNS[dst].name}（原屬${COUNTIES[ev.from].name}）`);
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
  selected = homeIdx;
  $("feedList").innerHTML = "";
  fxLayer.innerHTML = "";
  renderTowns(null); renderPanel();
  zoomToTown(homeIdx, innerWidth >= 900 ? 1.55 : 2.4);
  feed(`開戰！你是${COUNTIES[player].name}，守住${TOWNS[homeIdx].name}。`, "good");
  feed("電腦軍團多路進攻中，紅框敵區點下去直接打。");
  say(`開戰！你是${COUNTIES[player].name}，家鄉${TOWNS[homeIdx].name}。點閃爍邊框的敵區直接攻擊，按住攻擊鈕連打。`);
  clearInterval(timer); clearInterval(botTimer);
  timer = setInterval(tick, 1000);
  botTimer = setInterval(botVolley, 420);
  setTimeout(botVolley, 350); // war is already happening when the page opens
  setTimeout(botVolley, 800);
}
function tick() {
  if (over) return;
  timeLeft--; elapsed++;
  const chip = $("eventChip");
  if (elapsed >= nextFrenzyAt && elapsed >= frenzyUntil) {
    frenzyUntil = elapsed + 20;
    nextFrenzyAt = elapsed + 95;
    feed("狂熱時段！20 秒內你的攻擊加倍！", "good");
    beep(990, .18, "triangle");
  }
  if (elapsed < frenzyUntil) {
    chip.textContent = `狂熱加倍 ${frenzyUntil - elapsed}s`;
    chip.classList.add("frenzy");
  } else {
    chip.textContent = `狂熱 ${nextFrenzyAt - elapsed}s`;
    chip.classList.remove("frenzy");
  }
  if (timeLeft <= 0) {
    over = true;
    clearInterval(timer); clearInterval(botTimer);
    const rank = GameCore.ranking(state, COUNTIES);
    const myRank = rank.findIndex(r => r.county === player) + 1;
    feed(`結算：冠軍${rank[0].name}，我方第 ${myRank} 名。`, "good");
    say(`結算：冠軍是${rank[0].name}（${rank[0].towns} 區），我方${COUNTIES[player].name}第 ${myRank} 名。正式版 7 晚累積，今晚輸了明晚討回來。`);
  }
  renderPanel();
}
function openSheet(id) {
  $("drawer").hidden = id !== "drawer";
  $("info").hidden = id !== "info";
  $("scrim").hidden = !id;
}
$("menuBtn").onclick = () => openSheet("drawer");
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
});
// Open straight into the war: no dead map waiting for a start button.
homeIdx = defaultHome; player = TOWNS[homeIdx].c;
state = GameCore.createState(TOWNS);
fitMain();
start();
{ const r = svg.getBoundingClientRect(); lastMapSize = { w: r.width, h: r.height }; }
