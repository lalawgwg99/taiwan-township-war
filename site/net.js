// Multiplayer client layer (small-scale test). Connects to the WarRoom DO,
// server state wins; if connection fails the game stays single-player and says so.
(function () {
  "use strict";
  const WS_URL = "wss://taiwan-township-war-room.lalawgwg99.workers.dev/ws";
  let ws = null, seq = 0, connected = false, spectator = false, everConnected = false;
  let pending = {}; // townIdx -> clicks queued (persisted, replayed on reconnect)
  try {
    const savedQ = JSON.parse(localStorage.getItem("ttw-pending") || "null");
    if (savedQ && Date.now() - savedQ.at < 10 * 60 * 1000) pending = savedQ.map || {};
  } catch (e) { /* private mode */ }
  function saveQueue() {
    try {
      const total = Object.values(pending).reduce((s, v) => s + v, 0);
      if (total > 0) localStorage.setItem("ttw-pending",
        JSON.stringify({ map: pending, at: Date.now() }));
      else localStorage.removeItem("ttw-pending");
    } catch (e) { /* ignore */ }
  }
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
  function setNetState(mode) {
    // mode: online | spectator | offline. Never-connected is trial mode
    // (not a fault); only a drop after a real connection says reconnecting.
    if (mode === "online") setLabel("連線版測試中・真人對戰");
    else if (mode === "spectator") setLabel("連線版測試中・人數已滿先觀戰");
    else if (everConnected && reconnects < 5) {
      setLabel("連線中斷・重連中…");
      const on = document.querySelector(".online-soon");
      if (on) on.textContent = "真人在線：重連中（不顯示假人數）";
    } else if (everConnected) {
      setLabel("試玩模式・每晚 21:00 開放真人會戰");
      const on = document.querySelector(".online-soon");
      if (on) on.textContent = "真人會戰每晚 21:00–21:45";
    } else {
      setLabel("試玩模式・每晚 21:00 開放真人會戰");
      const on = document.querySelector(".online-soon");
      if (on) on.textContent = "真人會戰每晚 21:00–21:45";
    }
    document.querySelectorAll("[data-net-note]").forEach(el => {
      el.textContent = mode === "offline"
        ? (everConnected
          ? "連線不穩，你點的先記在手機上（最多 64 下、10 分鐘內有效），恢復後自動送出；重連前先單人練習。"
          : "現在是試玩模式：先單人練習（電腦只防守不主動攻擊），真人會戰每晚 21:00–21:45 主戰場。連上伺服器後在線人數顯示真實數字。")
        : "連線版小規模測試中：現在是真人對戰，在線人數是伺服器真實數字；連不上會退回試玩模式並明示。";
    });
  }
  function setOnline(o) {
    const el = document.querySelector(".online-soon");
    if (el && o) el.textContent = `在線 全台 ${o.total}・縣市 ${o.county}・同鄉 ${o.town}`;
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
    const inv = (typeof pendingInvite !== "undefined" && pendingInvite && pendingInvite.code) || "";
    ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token())}&home=${homeIdx}&name=${encodeURIComponent(name)}${inv ? "&inv=" + encodeURIComponent(inv) : ""}`);
    ws.onopen = () => { connected = true; reconnects = 0; };
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch (err) { return; }
      if (m.type === "snapshot") {
        everConnected = true;
        spectator = !!m.spectator;
        state.owner = m.owner.slice();
        state.hp = m.hp.slice();
        if (typeof protectedUntil !== "undefined" && Array.isArray(m.protected)) {
          const nowS = typeof elapsed !== "undefined" ? elapsed : 0;
          m.protected.forEach(p => {
            protectedUntil[p.idx] = nowS + Math.max(0, Math.ceil((p.until - (m.serverTime || Date.now())) / 1000));
          });
        }
        if (typeof renderTowns === "function") renderTowns();
        if (typeof renderPanel === "function") renderPanel();
        setNetState(spectator ? "spectator" : "online");
        setOnline(m.online);
        if (m.scores) window.TTW_SCORES = m.scores;
        if (m.declarations) window.TTW_DECLARATIONS = m.declarations;
        if (m.battle) window.TTW_BATTLE = m.battle;
        if (m.lastNight) window.TTW_LASTNIGHT = m.lastNight;
        if (m.declarationWall) window.TTW_DECL_WALL = m.declarationWall;
        if (m.reservations) window.TTW_RESERVATIONS = m.reservations;
        if (m.metrics) window.TTW_METRICS = m.metrics;
        if (window.renderHall) window.renderHall();
        if (spectator) { pending = {}; saveQueue(); }
        else if (Object.keys(pending).length) {
          feed("連線恢復，剛才記在手機上的攻擊正在自動送出。", "good", "系統");
          ensureFlushTimer(); flush();
        }
        myCoins = (m.you && m.you.coins) || 0;
        if (m.you && m.you.rank) {
          const nm = document.getElementById("charName");
          if (nm && !nm.textContent.includes("・")) nm.textContent += "・" + m.you.rank;
          const on = document.querySelector(".online-soon");
          if (on) on.textContent += `｜兵力 ${m.you.troops}/${m.you.troopCap}`;
          const ll = document.getElementById("legionLine");
          if (ll) ll.textContent = `軍階 ${m.you.rank}・帶兵 ${m.you.troops}/${m.you.troopCap}（上限隨軍階增加，新兵 50 → 軍團長 1000；攻城消耗兵力、約 1 小時補滿）。`;
        }
        shopUI();
        govUI();
        weatherUI(m.weather);
        if (m.seasonEndsAt) seasonInfo = { label: m.seasonLabel, seasonEndsAt: m.seasonEndsAt, weeklyEndsAt: m.weeklyEndsAt };
        if (m.countyPanel) renderGov(m.countyPanel);
        if (m.ally) renderAlly(m.ally);
        if (typeof char !== "undefined" && char && char.inviteCode)
          ws.send(JSON.stringify({ type: "invite-register", code: char.inviteCode }));
        if (m.you && m.you.goldBorder && typeof feed === "function")
          feed("你是上季冠軍縣市成員，主城旗幟金邊掛一季。", "good", "榮譽");
        paintTiers();
        if (typeof feed === "function") {
          feed(spectator ? "連線成功，人數已滿，先觀戰。" : `連線成功！全台真人在線 ${m.online.total} 人。`, "good", "系統");
          (m.report || []).forEach(r =>
            feed(`你離線時，${r.town}被${r.byCounty}的${r.by}攻下，搶回來！`, "bad", "戰報"));
        }
      } else if (m.type === "delta") {
        applyChanged(m.changed);
        setOnline(m.online);
        if (m.scores) window.TTW_SCORES = m.scores;
        if (m.declarations) window.TTW_DECLARATIONS = m.declarations;
        (m.events || []).forEach(ev => {
          if (typeof feed !== "function") return;
          if (ev.kind === "capture") {
            feed(`${ev.to}的${ev.by}攻下${ev.town}（原屬${ev.from}）`, "info", "戰況");
            if (typeof protectedUntil !== "undefined" && typeof ev.idx === "number" &&
                typeof elapsed !== "undefined")
              protectedUntil[ev.idx] = elapsed + 30;
          }
          else if (ev.kind === "ally-formed") feed(`聯盟成立：${ev.members.join("＋")}，盟友互不攻擊。`, "good", "聯盟");
          else if (ev.kind === "ally-propose") feed(`${ev.from}提案與${ev.to}聯盟，投票期間停火，快去聯盟面板投票。`, "info", "聯盟");
          else if (ev.kind === "ally-rejected") feed(`${ev.from}與${ev.to}聯盟提案未通過。`, "info", "聯盟");
          else if (ev.kind === "ally-exit") feed(`${ev.from}退出聯盟，24 小時停火緩衝。`, "info", "聯盟");
          else if (ev.kind === "maintenance-short") feed(`${ev.county}金庫付不起領地維護，邊境守軍衰弱中，快存金幣進金庫。`, "bad", "治理");
          else if (ev.kind === "abandon") feed(`${ev.from}放棄${ev.town}，收縮防線。`, "info", "戰況");
          else if (ev.kind === "full-county") feed(`${ev.to}拿下整個${ev.county}，治理加成生效！`, "good", "治理");
          else if (ev.kind === "weekly-settled") feed(`每週小結算完成（${ev.week} 那週），獎勵已入帳。`, "good", "結算");
          else if (ev.kind === "invite-settled") feed(`${ev.inviter}邀請的朋友完成第一場，雙方獎勵到帳。`, "good", "招募");
          else if (ev.kind === "declaration") feed(`${ev.by}在${ev.town}插旗：「${ev.text}」`, "info", "宣言");
          else if (ev.kind === "declaration-hidden") feed(`${ev.town}的宣言被檢舉隱藏了。`, "info", "宣言");
          else if (ev.kind === "focus-capture") feed(`焦點事件：${ev.to}的${ev.by}攻下${ev.town}！`, "good", "焦點");
          else if (ev.kind === "night-settled") feed(`封盤結算：今晚冠軍${ev.champion}，戰報已出。`, "good", "結算");
        });
        if (m.countyPanel) renderGov(m.countyPanel);
        if (m.ally) renderAlly(m.ally);
        paintTiers();
      } else if (m.type === "bought") {
        myCoins = m.coins;
        const c = document.getElementById("ttwCoins");
        if (c) c.textContent = "金幣 " + myCoins;
        if (typeof say === "function") say("買好了，剩 " + myCoins + " 金幣。");
      } else if (m.type === "reject" && (m.reason === "no-coins" || m.reason === "item-cap")) {
        if (typeof say === "function") say(m.reason === "no-coins" ? "金幣不夠，打下鄉鎮和每晚結算都能賺。" : "這個已經買滿了。");
      } else if (m.type === "invite-settled") {
        myCoins = m.coins;
        if (typeof feed === "function") feed("邀請獎勵伺服器結算到帳：金幣 +100、補血包 +2、加倍卡 +1。", "good", "招募");
        if (typeof say === "function") say("邀請獎勵到帳了！");
      } else if (m.type === "deposited" || m.type === "abandoned") {
        if (m.coins !== undefined) myCoins = m.coins;
        if (m.countyPanel) renderGov(m.countyPanel);
        if (typeof say === "function") say(m.type === "deposited" ? "已存入金庫，維護費有著落。" : `已放棄${m.town}，1 小時內不能重攻。`);
        paintTiers();
      } else if (m.type === "governor-ok") {
        if (typeof say === "function") say(`你任${m.town}守將，在線時守軍回補 +5/秒。`);
      } else if (m.type === "ally-proposed" || m.type === "ally-voted") {
        if (m.ally) renderAlly(m.ally);
        if (typeof say === "function") say(m.type === "ally-proposed" ? "提案送出，雙方投票期間停火。" : "投票完成，票數即時公開。");
      } else if (m.type === "reserved") {
        window.TTW_RESERVATIONS = { count: m.count, mine: m.mine, date: m.date };
        if (window.renderHall) window.renderHall();
        say(`預約好了，今晚已有 ${m.count} 人集火。`);
      } else if (m.type === "reject" && ["ally","ceasefire","abandon-cooldown","core-town","no-battle-record","proposal-pending","ally-too-young","rank-too-low","same-ip-vote","typhoon-ceasefire","bad-words","not-your-town","bad-declaration","off-hours","cooldown"].includes(m.reason)) {
        const notes = { ally: "那是盟友的領地，系統擋下不能打。", ceasefire: "雙方停火中（投票/緩衝期），不能打。",
          "bad-words": "這句不能用：罵人、政治、歧視、網址、電話都不行。",
          "off-hours": "現在非主戰時段，正式版圖不動；試玩沙盒隨便打，主戰 21:00–21:45。",
          "cooldown": "重擊充能中，2 秒一發。",
          "not-your-town": "要先攻下這個鄉鎮才能插旗。", "bad-declaration": "宣言要 1 到 15 個字。",
          "typhoon-ceasefire": "該縣市陣風達颱風級，停戰保護中，領地不會掉。",
          "abandon-cooldown": "剛放棄的鄉鎮冷卻中，1 小時內不能重攻。", "core-town": "核心區不能放棄，只能放邊境或飛地。",
          "no-battle-record": "要有出戰紀錄才能投票聯盟。", "proposal-pending": "已有待投票提案，先投完這個。",
          "ally-too-young": "聯盟最短維持 48 小時，還不能退出。", "rank-too-low": "連長以上才能任守將，先打仗升軍階。",
          "same-ip-vote": "同 IP 多帳號只算一票。" };
        if (typeof say === "function") say(notes[m.reason] || m.reason);
      } else if (m.type === "shout") {
        if (typeof feed === "function")
          feed(`${m.by}喊話：${m.town}告急，守軍剩 ${m.hp}，同鄉快來支援！`, "bad", "求援");
        if (typeof say === "function") say(`${m.town}告急，同鄉${m.by}在喊支援。`);
      }
    };
    ws.onclose = () => {
      connected = false;
      setNetState("offline");
      if (reconnects < 5) { reconnects++; setTimeout(connect, 2000 * reconnects); }
    };
    ws.onerror = () => { try { ws.close(); } catch (e) { /* noop */ } };
  }

  function flush() {
    // Paced replay: server allows 8 clicks/sec and one batch per 900ms,
    // so send at most 8 clicks per flush and keep the rest queued.
    if (!connected || spectator || !ws || ws.readyState !== 1) return;
    // 冷卻重擊：一次送一發，間隔 2.1 秒不撞伺服器冷卻
    const first = Object.entries(pending)[0];
    if (first) {
      const [idx, count] = first;
      ws.send(JSON.stringify({ type: "hit", seq: ++seq, idx: +idx, count: 1 }));
      pending[idx] = count - 1;
      if (pending[idx] <= 0) delete pending[idx];
      saveQueue();
    }
  }
  function ensureFlushTimer() {
    if (!flushTimer) flushTimer = setInterval(flush, 2100);
  }

  // Wrap playerHit: local optimistic FX stays, intent goes to server in 1s batches.
  function hook() {
    if (typeof playerHit !== "function") { setTimeout(hook, 500); return; }
    const orig = playerHit;
    window.playerHit = function () {
      const before = (typeof state !== "undefined" && state) ? state.clicks : 0;
      orig();
      if (typeof selected === "number" && selected >= 0 &&
          state && state.clicks > before) {
        // 白天試玩沙盒不排隊（不改正式版圖）；主戰斷線才記佇列重送。
        const inBattle = window.TTW_BATTLE && window.TTW_BATTLE.phase !== "hall";
        const total = Object.values(pending).reduce((s, v) => s + v, 0);
        if (inBattle && total < 64) {
          pending[selected] = (pending[selected] || 0) + 1;
          saveQueue();
        }
        ensureFlushTimer();
        if (connected && !spectator) flush();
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


  // --- 真實天氣：戰場小標示＋治理頁各縣市表（來源與更新時間明示） ---
  let lastWeather = null;
  function weatherEffect(w) {
    if (!w) return "暫無資料";
    if (w.typhoon) return "陣風達颱風級・停戰保護";
    if (w.rain) return "雨・傷害與回補 -10%";
    return "無影響";
  }
  function weatherUI(weather) {
    lastWeather = weather || null;
    let chip = document.getElementById("ttwWeather");
    if (!chip) {
      chip = document.createElement("div");
      chip.id = "ttwWeather";
      chip.style.cssText = "position:absolute;z-index:15;left:8px;top:calc(66px + env(safe-area-inset-top,0px));" +
        "background:rgba(13,22,36,.62);color:#dfe6ee;font-size:11px;font-weight:800;padding:3px 8px;" +
        "border-left:3px solid #5ec8ff;pointer-events:none;max-width:min(58vw,340px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      const stage = document.querySelector(".stage");
      if (stage) stage.appendChild(chip);
    }
    if (!weather || !weather.mine) {
      chip.textContent = "天氣資料暫時拿不到（不影響戰鬥）";
      return;
    }
    const t = new Date(weather.at);
    const hh = String(t.getHours()).padStart(2, "0"), mm = String(t.getMinutes()).padStart(2, "0");
    chip.textContent = `${weather.mine.county} ${weather.mine.label}・${weatherEffect(weather.mine)}（${weather.source} ${hh}:${mm} 更新）`;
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
    btn.style.cssText = "display:none";
    const panel = document.createElement("div");
    panel.id = "ttwShop";
    panel.style.cssText = "background:#161b22;color:#f6f2e9;border:1px solid #e0b354;border-radius:6px;padding:14px";
    panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>軍需商店</strong><span id="ttwCoins"></span><button type="button" data-panel-close aria-label="關閉" style="min-width:48px;min-height:48px;font-size:20px;font-weight:900;background:#f6f2e9;color:#161b22;border:0;border-radius:10px;cursor:pointer;flex:none">✕</button></div>' +
      '<p style="font-size:13px;opacity:.8;margin:6px 0">金幣伺服器結算。只賣消耗品與外觀，不賣攻擊力、不賣貢獻。</p>' +
      SHOP.map(([id, name, price]) =>
        `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-top:1px solid #333"><span>${name}</span><button type="button" data-buy="${id}" style="min-height:44px;padding:0 16px;background:#b82920;color:#fff;border:0;border-radius:4px">${price} 金幣</button></div>`).join("");
    document.body.appendChild(btn);
    const shopPage = document.getElementById("page-shop");
    if (shopPage) { const n = shopPage.querySelector(".page-note"); if (n) n.remove(); shopPage.appendChild(panel); }
    else document.body.appendChild(panel);
    const c = document.getElementById("ttwCoins");
    if (c) c.textContent = "金幣 " + myCoins;
    btn.onclick = () => { if (window.ttwPanel) window.ttwPanel.toggle("ttwShop"); };
    panel.querySelector("[data-panel-close]").onclick = () => {
      if (window.ttwPanel) window.ttwPanel.close();
    };
    panel.querySelectorAll("[data-buy]").forEach(b => {
      b.onclick = () => {
        if (!connected || !ws || ws.readyState !== 1) { if (typeof say === "function") say("連線中才能買，稍等一下。"); return; }
        ws.send(JSON.stringify({ type: "buy", item: b.dataset.buy }));
      };
    });
  }

  // --- 領地治理面板：金庫/維護/核心邊境飛地/放棄/守將 ---
  let govPanel = null;
  let seasonInfo = null;
  function countdownText() {
    if (!seasonInfo) return "";
    const days = ms => Math.max(0, Math.ceil((ms - Date.now()) / 86400e3));
    return `賽季 ${seasonInfo.label}（一季一個月）：距週結算 ${days(seasonInfo.weeklyEndsAt)} 天・距季末大結算 ${days(seasonInfo.seasonEndsAt)} 天<br>`;
  }
  function govUI() {
    if (document.getElementById("ttwGovBtn")) return;
    const btn = document.createElement("button");
    btn.id = "ttwGovBtn"; btn.type = "button"; btn.textContent = "領地治理";
    btn.style.cssText = "display:none";
    govPanel = document.createElement("div");
    govPanel.id = "ttwGov";
    govPanel.style.cssText = "background:#161b22;color:#f6f2e9;border:1px solid #e0b354;border-radius:6px;padding:14px;font-size:14px;line-height:1.6";
    document.body.appendChild(btn);
    const govPage = document.getElementById("page-gov");
    if (govPage) { const n = govPage.querySelector(".page-note"); if (n) n.remove(); govPage.prepend(govPanel); }
    else document.body.appendChild(govPanel);
    btn.onclick = () => { if (window.ttwPanel) window.ttwPanel.toggle("ttwGov"); };
  }
  function renderGov(cp) {
    if (!govPanel) return;
    govPanel.innerHTML =
      `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><strong>${cp.county}領地治理</strong>` +
      `<button type="button" data-panel-close aria-label="關閉" style="min-width:48px;min-height:48px;font-size:20px;font-weight:900;background:#f6f2e9;color:#161b22;border:0;border-radius:10px;cursor:pointer;flex:none">✕</button></div>` +
      countdownText() +
      `領地 ${cp.territory} 區：核心 ${cp.core}・邊境 ${cp.border}・飛地 ${cp.exclave}<br>` +
      `縣市金庫 ${cp.treasury} 金幣・每日維護 ${cp.dailyCost}<br>` +
      `<details style="margin-top:6px"><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer">治理說明</summary>` +
      `<span style="opacity:.85">領地越多維護越高，付不起邊境守軍衰弱。飛地跟主領地不相連，補給線中斷、回補減半；連成一片才守得住。` +
      (cp.fullCounties.length ? `已治理整縣市：${cp.fullCounties.join("、")}（守軍回補 +10%）。` : "") +
      (cp.allies.length ? `盟友：${cp.allies.join("、")}。` : "") + `</span></details>` +
      (lastWeather && lastWeather.all
        ? `<details style="margin-top:6px"><summary style="min-height:44px;display:flex;align-items:center;cursor:pointer">各縣市天氣與影響（${lastWeather.source}）</summary>` +
          lastWeather.all.map(w => `${w.county} ${w.label}・${weatherEffect(w)}`).join("<br>") + `</details>`
        : `<div style="opacity:.8;margin-top:6px">天氣資料暫時拿不到，不影響戰鬥。</div>`) +
      `<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">` +
      `<button type="button" id="ttwDeposit" style="min-height:48px;padding:0 14px;background:#b82920;color:#fff;border:0;border-radius:4px;white-space:nowrap">存 50 金幣入金庫</button>` +
      `<button type="button" id="ttwAbandon" style="min-height:48px;padding:0 14px;background:#333;color:#f6f2e9;border:1px solid #e0b354;border-radius:4px;white-space:nowrap">放棄選取的邊境區</button>` +
      `<button type="button" id="ttwGovernor" style="min-height:48px;padding:0 14px;background:#333;color:#f6f2e9;border:1px solid #e0b354;border-radius:4px;white-space:nowrap">任選取區守將</button></div>`;
    govPanel.querySelector("[data-panel-close]").onclick = () => {
      if (window.ttwPanel) window.ttwPanel.close();
    };
    const sendMsg = o => { if (connected && ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
    govPanel.querySelector("#ttwDeposit").onclick = () => sendMsg({ type: "deposit", amount: 50 });
    govPanel.querySelector("#ttwAbandon").onclick = () => {
      if (typeof selected === "number" && selected >= 0) sendMsg({ type: "abandon", idx: selected });
      else if (typeof say === "function") say("先點選要放棄的邊境鄉鎮。");
    };
    govPanel.querySelector("#ttwGovernor").onclick = () => {
      if (typeof selected === "number" && selected >= 0) sendMsg({ type: "governor", idx: selected });
    };
  }

  // --- 聯盟面板接線（伺服器結算投票） ---
  function renderAlly(ally) {
    const list = document.getElementById("allyList");
    if (list) {
      const mine = ally.alliances.find(a => a.members.length > 1);
      list.textContent = ally.alliances.length
        ? ally.alliances.map(a => a.members.join("＋")).join("；")
        : "尚無盟友";
    }
    const sel = document.getElementById("allyCounty");
    if (sel) sel.disabled = false;
    document.querySelectorAll("#allyDrawer button").forEach(b => {
      if (b.textContent.includes("提案聯盟")) {
        b.disabled = false; b.textContent = "提案聯盟";
        b.onclick = () => {
          if (connected && ws && ws.readyState === 1 && sel)
            ws.send(JSON.stringify({ type: "ally-propose", to: +sel.value }));
        };
      }
      if (b.textContent.startsWith("同意") || b.textContent.startsWith("反對")) {
        const yes = b.textContent.startsWith("同意");
        const p = ally.proposals[0];
        b.disabled = !p;
        b.textContent = p
          ? `${yes ? "同意" : "反對"}（${p.from}＋${p.to}，我方同意 ${yes ? "" : ""}${p.votes.from.yes}/${p.votes.from.eligible}）`
          : (yes ? "同意（無提案）" : "反對（無提案）");
        b.onclick = () => {
          if (p && connected && ws && ws.readyState === 1)
            ws.send(JSON.stringify({ type: "ally-vote", id: p.id, yes }));
        };
      }
    });
    const notice = document.querySelector("#allyDrawer .notice");
    if (notice) notice.textContent = ally.proposals.length
      ? `投票進行中：${ally.proposals[0].from} 與 ${ally.proposals[0].to}，雙方停火。兩邊都過半且達門檻才成立。`
      : "聯盟投票由伺服器結算：雙方各自投票、兩邊過半才成立；只有有出戰紀錄的真人能投，電腦不投票。";
  }

  // --- 領地分層視覺：核心/邊境/飛地 + 補給線虛線 ---
  function paintTiers() {
    if (typeof state === "undefined" || !state || typeof paths === "undefined" ||
        typeof player !== "number") return;
    if (!document.getElementById("ttwTierStyle")) {
      const st = document.createElement("style");
      st.id = "ttwTierStyle";
      st.textContent = ".town.tier-exclave{stroke:#e0b354;stroke-width:2.6;stroke-dasharray:5 4}" +
        ".town.tier-border{stroke-width:2.2}" +
        ".supply-line{stroke:#e0b354;stroke-width:1.6;stroke-dasharray:6 5;opacity:.75;pointer-events:none}";
      document.head.appendChild(st);
    }
    const owned = [];
    state.owner.forEach((o, i) => { if (o === player) owned.push(i); });
    const ownedSet = new Set(owned), seen = new Set();
    let main = new Set();
    for (const start of owned) {
      if (seen.has(start)) continue;
      const comp = new Set([start]), stack = [start];
      seen.add(start);
      while (stack.length) {
        const cur = stack.pop();
        (TOWNS[cur].nb || []).forEach(j => {
          if (ownedSet.has(j) && !seen.has(j)) { seen.add(j); comp.add(j); stack.push(j); }
        });
      }
      if (comp.size > main.size) main = comp;
    }
    const exclaves = [];
    owned.forEach(i => {
      const isEx = !main.has(i);
      const isBorder = !isEx && (TOWNS[i].nb || []).some(j => state.owner[j] !== player);
      paths[i].classList.toggle("tier-exclave", isEx);
      paths[i].classList.toggle("tier-border", isBorder);
      if (isEx) exclaves.push(i);
    });
    // 補給線：飛地連到最近的主領地鄉鎮（虛線，提醒補給中斷）
    const svg = paths[0] && paths[0].ownerSVGElement;
    if (!svg) return;
    let layer = svg.querySelector("#supplyLayer");
    if (!layer) {
      layer = document.createElementNS("http://www.w3.org/2000/svg", "g");
      layer.id = "supplyLayer";
      svg.appendChild(layer);
    }
    layer.innerHTML = exclaves.slice(0, 30).map(i => {
      let best = -1, bd = 1e18;
      main.forEach(j => {
        const d = (TOWNS[i].x - TOWNS[j].x) ** 2 + (TOWNS[i].y - TOWNS[j].y) ** 2;
        if (d < bd) { bd = d; best = j; }
      });
      return best >= 0
        ? `<line class="supply-line" x1="${TOWNS[i].x}" y1="${TOWNS[i].y}" x2="${TOWNS[best].x}" y2="${TOWNS[best].y}"/>`
        : "";
    }).join("");
  }

  window.TTW_NET = {
    get connected() { return connected; },
    get spectator() { return spectator; },
    declare(idx, text) {
      if (connected && ws && ws.readyState === 1)
        ws.send(JSON.stringify({ type: "declare", idx, text }));
    },
    reportDeclaration(idx) {
      if (connected && ws && ws.readyState === 1)
        ws.send(JSON.stringify({ type: "report-declaration", idx }));
    },
    reserve() {
      if (connected && ws && ws.readyState === 1)
        ws.send(JSON.stringify({ type: "reserve" }));
    },
    card(action) {
      if (connected && ws && ws.readyState === 1)
        ws.send(JSON.stringify({ type: "card", action }));
    },
  };
  hook();
  connect();
})();
