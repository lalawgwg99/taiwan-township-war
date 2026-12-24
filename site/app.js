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
  if (wasTap && downTown !== null) select(downTown);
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
let state, player, homeIdx, selected = -1, timeLeft = 600, timer = null, lastHitAt = 0, over = false;
const defaultHome = TOWNS.findIndex(t => t.county === "高雄市" && t.name === "鳳山區");
setPicker(defaultHome);

function say(s) { $("msg").textContent = s; }
function renderTowns(changed) {
  const atk = new Set(GameCore.attackable(state, TOWNS, player));
  TOWNS.forEach((t, i) => {
    if (changed && !changed.has(i) && i !== selected) {
      paths[i].classList.toggle("atk", atk.has(i));
      return;
    }
    paths[i].setAttribute("fill", COUNTIES[state.owner[i]].color);
    paths[i].classList.toggle("atk", atk.has(i));
    paths[i].classList.toggle("sel", i === selected);
    paths[i].classList.toggle("home", i === homeIdx);
  });
}
function renderPanel() {
  const mine = state.owner.filter(o => o === player).length;
  $("land").textContent = mine;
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
      ? `我方領地，血量 ${state.hp[selected]}。按下面按鈕補強。`
      : `${COUNTIES[own].name}領地，血量 ${state.hp[selected]}。` +
        (GameCore.isAttackable(state, TOWNS, player, selected)
          ? "跟我方接壤，可以打。" : "沒跟我方接壤，先打下它旁邊的鄉鎮。");
    $("hpFill").style.width = state.hp[selected] + "%";
    selLabel.setAttribute("x", t.x); selLabel.setAttribute("y", t.y - 8);
    selLabel.textContent = t.name;
    const act = $("act");
    if (over) { act.disabled = true; act.textContent = "本季結束，開始新的一季再戰"; }
    else if (own === player) { act.disabled = false; act.textContent = `補強${t.name}（連點）`; }
    else if (GameCore.isAttackable(state, TOWNS, player, selected)) {
      act.disabled = false; act.textContent = `攻擊${t.name}（連點）`;
    } else { act.disabled = true; act.textContent = "沒接壤，打不到"; }
  }
}
function select(i) { selected = i; renderTowns(new Set([i])); renderPanel(); }

function start() {
  homeIdx = +townSel.value;
  player = TOWNS[homeIdx].c;
  state = GameCore.createState(TOWNS);
  timeLeft = 600; over = false;
  selected = homeIdx;
  renderTowns(null); renderPanel();
  zoomToTown(homeIdx, 2.4);
  say(`開戰！你是${COUNTIES[player].name}，家鄉${TOWNS[homeIdx].name}。閃爍邊框的敵區可以打，先守住家鄉周邊。`);
  clearInterval(timer);
  timer = setInterval(tick, 1000);
}
function tick() {
  if (over) return;
  timeLeft--;
  for (let n = 0; n < 3; n++) {
    const ev = GameCore.botStep(state, TOWNS, player);
    if (ev && ev.type === "capture") {
      if (ev.from === player) {
        state.losses++;
        say(`${TOWNS[ev.idx].county}${TOWNS[ev.idx].name}被${COUNTIES[ev.to].name}攻陷了，快奪回來！`);
      }
      renderTowns(new Set([ev.idx]));
    }
  }
  if (timeLeft <= 0) {
    over = true;
    clearInterval(timer);
    const rank = GameCore.ranking(state, COUNTIES);
    const myRank = rank.findIndex(r => r.county === player) + 1;
    say(`結算：冠軍是${rank[0].name}（${rank[0].towns} 區），我方${COUNTIES[player].name}第 ${myRank} 名。正式版 7 晚累積，今晚輸了明晚討回來。`);
  }
  renderPanel();
}
$("start").onclick = start;

$("act").onclick = () => {
  if (over || selected < 0) return;
  const now = performance.now();
  if (now - lastHitAt < 125) return; // 每秒最多算 8 下，跟正式版同規則
  lastHitAt = now;
  state.clicks++;
  const ev = GameCore.applyHit(state, TOWNS, player, selected, 5, homeIdx);
  if (ev.type === "capture") {
    state.captures++;
    say(`攻下${TOWNS[selected].county}${TOWNS[selected].name}了！新接壤的敵區已經亮起來。`);
    renderTowns(new Set([selected]));
  } else if (ev.type === "heal") {
    say(`${TOWNS[selected].name}補強到 ${ev.hp}。`);
  }
  renderPanel();
};

$("share").onclick = async () => {
  const mine = state ? state.owner.filter(o => o === player).length : 0;
  const home = TOWNS[homeIdx];
  const txt = `${home.county}${home.name}告急！我們${home.county}只剩 ${mine} 個鄉鎮，今晚八點開戰，快來幫忙守家鄉——點開就能玩，不用註冊。`;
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
homeIdx = defaultHome; player = TOWNS[homeIdx].c;
state = GameCore.createState(TOWNS);
fitMain(); selected = homeIdx; renderTowns(null); renderPanel();
{ const r = svg.getBoundingClientRect(); lastMapSize = { w: r.width, h: r.height }; }
