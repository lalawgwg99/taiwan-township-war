// Multiplayer client layer (small-scale test). Connects to the WarRoom DO,
// server state wins; if connection fails the game stays single-player and says so.
(function () {
  "use strict";
  const WS_URL = "wss://taiwan-township-war-room.lalawgwg99.workers.dev/ws";
  let ws = null, seq = 0, connected = false, spectator = false;
  let pending = {}; // townIdx -> clicks since last flush
  let flushTimer = null, reconnects = 0;

  function token() {
    let t = null;
    try { t = localStorage.getItem("ttw-token"); } catch (e) { /* private */ }
    if (!t) {
      t = "p" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      try { localStorage.setItem("ttw-token", t); } catch (e) { /* private */ }
    }
    return t;
  }
  function setLabel(text) {
    document.querySelectorAll(".proto").forEach(el => { el.textContent = text; });
  }
  function setOnline(o) {
    const el = document.querySelector(".online-soon");
    if (el && o) el.textContent = `真人在線：同鄉 ${o.town}・同縣市 ${o.county}・全台 ${o.total}`;
  }
  function applyChanged(changed) {
    if (!changed || typeof state === "undefined" || !state) return;
    const set = new Set();
    changed.forEach(([i, owner, hp]) => { state.owner[i] = owner; state.hp[i] = hp; set.add(i); });
    if (typeof renderTowns === "function") renderTowns(set);
    if (typeof renderPanel === "function") renderPanel();
  }

  function connect() {
    if (typeof state === "undefined" || !state || typeof homeIdx !== "number" || homeIdx < 0) {
      setTimeout(connect, 800);
      return;
    }
    const name = (typeof char !== "undefined" && char && char.name) || "守護者";
    ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token())}&home=${homeIdx}&name=${encodeURIComponent(name)}`);
    ws.onopen = () => { connected = true; reconnects = 0; };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (err) { return; }
      if (m.type === "snapshot") {
        spectator = !!m.spectator;
        state.owner = m.owner.slice();
        state.hp = m.hp.slice();
        if (typeof renderTowns === "function") renderTowns();
        if (typeof renderPanel === "function") renderPanel();
        setLabel(spectator ? "連線版測試中・人數已滿先觀戰" : "連線版小規模測試中・真人對戰");
        setOnline(m.online);
        myCoins = (m.you && m.you.coins) || 0;
        if (m.you && m.you.rank) {
          const nm = document.getElementById("charName");
          if (nm && !nm.textContent.includes("・")) nm.textContent += "・" + m.you.rank;
          const on = document.querySelector(".online-soon");
          if (on) on.textContent += `｜軍團兵力 ${m.you.troops}/${m.you.troopCap}`;
        }
        shopUI();
        if (typeof feed === "function") {
          feed(spectator ? "連線成功，人數已滿，先觀戰。" : `連線成功！全台真人在線 ${m.online.total} 人。`, "good", "系統");
          (m.report || []).forEach(r =>
            feed(`你離線時，${r.town}被${r.byCounty}的${r.by}攻下，搶回來！`, "bad", "戰報"));
        }
      } else if (m.type === "delta") {
        applyChanged(m.changed);
        setOnline(m.online);
        (m.events || []).forEach(ev => {
          if (typeof feed === "function")
            feed(`${ev.to}的${ev.by}攻下${ev.town}（原屬${ev.from}）`, "info", "戰況");
        });
      } else if (m.type === "bought") {
        myCoins = m.coins;
        const c = document.getElementById("ttwCoins");
        if (c) c.textContent = "金幣 " + myCoins;
        if (typeof say === "function") say("買好了，剩 " + myCoins + " 金幣。");
      } else if (m.type === "reject" && (m.reason === "no-coins" || m.reason === "item-cap")) {
        if (typeof say === "function") say(m.reason === "no-coins" ? "金幣不夠，打下鄉鎮和每晚結算都能賺。" : "這個已經買滿了。");
      } else if (m.type === "shout") {
        if (typeof feed === "function")
          feed(`${m.by}喊話：${m.town}告急，守軍剩 ${m.hp}，同鄉快來支援！`, "bad", "求援");
        if (typeof say === "function") say(`${m.town}告急，同鄉${m.by}在喊支援。`);
      }
    };
    ws.onclose = () => {
      connected = false;
      setLabel("連線中斷・單人原型模式");
      if (reconnects < 5) { reconnects++; setTimeout(connect, 2000 * reconnects); }
    };
    ws.onerror = () => { try { ws.close(); } catch (e) { /* noop */ } };
  }

  function flush() {
    if (!connected || !ws || ws.readyState !== 1) { pending = {}; return; }
    Object.entries(pending).forEach(([idx, count]) => {
      ws.send(JSON.stringify({ type: "hit", seq: ++seq, idx: +idx, count }));
    });
    pending = {};
  }

  // Wrap playerHit: local optimistic FX stays, intent goes to server in 1s batches.
  function hook() {
    if (typeof playerHit !== "function") { setTimeout(hook, 500); return; }
    const orig = playerHit;
    window.playerHit = function () {
      const before = (typeof state !== "undefined" && state) ? state.clicks : 0;
      orig();
      if (connected && !spectator && typeof selected === "number" && selected >= 0 &&
          state && state.clicks > before) {
        pending[selected] = (pending[selected] || 0) + 1;
        if (!flushTimer) flushTimer = setInterval(flush, 1000);
      }
    };
    // Shout: also notify same-faction real players via server.
    if (typeof shoutForHelp === "function") {
      const origShout = shoutForHelp;
      window.shoutForHelp = function () {
        if (connected && ws && ws.readyState === 1 && typeof homeIdx === "number")
          ws.send(JSON.stringify({ type: "shout", idx: homeIdx }));
        return origShout();
      };
    }
  }


  // --- 軍需商店 UI (injected; server validates balance) ---
  const SHOP = [
    ["heal", "補血包", 30], ["double", "加倍卡", 50], ["rename", "改名一次", 100],
    ["shoutFx", "喊話特效", 80], ["flag", "戰旗外觀", 200], ["frame", "頭像框", 200], ["troops", "補充兵力", 40],
  ];
  let myCoins = 0;
  function shopUI() {
    if (document.getElementById("ttwShopBtn")) return;
    const btn = document.createElement("button");
    btn.id = "ttwShopBtn"; btn.type = "button"; btn.textContent = "軍需商店";
    btn.style.cssText = "position:fixed;right:12px;bottom:196px;z-index:60;min-height:44px;padding:0 14px;background:#161b22;color:#f6f2e9;border:1px solid #e0b354;border-radius:4px;font-size:14px";
    const panel = document.createElement("div");
    panel.id = "ttwShop";
    panel.style.cssText = "position:fixed;inset:auto 12px 248px 12px;z-index:61;background:#161b22;color:#f6f2e9;border:1px solid #e0b354;border-radius:6px;padding:14px;display:none;max-width:420px;margin-left:auto";
    panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><strong>軍需商店</strong><span id="ttwCoins"></span></div>' +
      '<p style="font-size:13px;opacity:.8;margin:6px 0">金幣伺服器結算。只賣消耗品與外觀，不賣攻擊力、不賣貢獻。</p>' +
      SHOP.map(([id, name, price]) =>
        `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-top:1px solid #333"><span>${name}</span><button type="button" data-buy="${id}" style="min-height:44px;padding:0 16px;background:#b82920;color:#fff;border:0;border-radius:4px">${price} 金幣</button></div>`).join("");
    document.body.appendChild(btn);
    document.body.appendChild(panel);
    btn.onclick = () => {
      panel.style.display = panel.style.display === "none" ? "block" : "none";
      const c = document.getElementById("ttwCoins");
      if (c) c.textContent = "金幣 " + myCoins;
    };
    panel.querySelectorAll("[data-buy]").forEach(b => {
      b.onclick = () => {
        if (!connected || !ws || ws.readyState !== 1) { if (typeof say === "function") say("連線中才能買，稍等一下。"); return; }
        ws.send(JSON.stringify({ type: "buy", item: b.dataset.buy }));
      };
    });
  }

  window.TTW_NET = { get connected() { return connected; }, get spectator() { return spectator; } };
  hook();
  connect();
})();
