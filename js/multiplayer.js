console.log("[Multiplayer loaded - Online List, Chatroom & Speedrun Leaderboard | 2026-12-28]");

var Multiplayer = {
  // 若要跨裝置連線 Node.js 伺服器：
  // 本機執行 node server.js 時填 "http://localhost:3000"；
  // 之後若部署到雲端，改成該平台的 https 網址即可。
  // 留空字串 "" 會自動使用「本機多分頁模式」，免架伺服器也能直接開多分頁測試。
  SERVER_URL: "",

  STORAGE_KEYS: {
    name: "tt_mp_nickname_v1",
    presence: "tt_mp_presence_v1",
    chat: "tt_mp_chat_v1",
    leaderboard: "tt_mp_lb_v1"
  },

  initialized: false,
  isOpen: false,
  activeTab: "online", // "online" | "chat" | "lb"
  mode: "local", // "local" | "socket"
  socket: null,
  channel: null,

  myId: "",
  myName: "",
  onlineList: [],
  chatList: [],
  leaderboard: [],
  unreadCount: 0,
  lastChatSentAt: 0,
  heartbeatTimer: null,

  toggleBtn: null,
  panelEl: null,
  statusEl: null,
  bodyEl: null,

  init: function () {
    if (this.initialized) return;
    this.initialized = true;

    this.myId = "p_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
    this.myName = this.loadNickname();

    this.injectStyles();
    this.buildPanel();
    this.mountToggleButton();

    if (this.SERVER_URL && this.SERVER_URL.trim()) {
      this.connectSocket(this.SERVER_URL.trim().replace(/\/+$/, ""));
    } else {
      this.startLocalMode();
    }

    var self = this;
    window.addEventListener("beforeunload", function () { self.cleanupLocalPresence(); });
    window.addEventListener("pagehide", function () { self.cleanupLocalPresence(); });
  },

  safeGet: function (key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  },

  safeSet: function (key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  },

  loadNickname: function () {
    try {
      var saved = localStorage.getItem(this.STORAGE_KEYS.name);
      if (saved && saved.trim()) return saved.trim().slice(0, 16);
    } catch (e) {}
    return "選手" + Math.floor(1000 + Math.random() * 9000);
  },

  saveNickname: function (rawName) {
    var clean = String(rawName || "").trim().slice(0, 16);
    if (!clean) return;
    var oldName = this.myName;
    this.myName = clean;
    try { localStorage.setItem(this.STORAGE_KEYS.name, clean); } catch (e) {}
    this.pushMyStatus();
    if (oldName !== clean) {
      this.sendSystemNotice("「" + oldName + "」改名為「" + clean + "」");
    }
  },

  formatTime: function (sec) {
    var totalTenths = Math.round(Math.max(0, Number(sec) || 0) * 10);
    var hrs = Math.floor(totalTenths / 36000);
    var mins = Math.floor((totalTenths % 36000) / 600);
    var tenths = totalTenths % 600;
    var whole = Math.floor(tenths / 10);
    var dec = tenths % 10;
    var pad = function (n) { return n < 10 ? "0" + n : String(n); };
    return hrs > 0
      ? (pad(hrs) + ":" + pad(mins) + ":" + pad(whole))
      : (pad(mins) + ":" + pad(whole) + "." + dec);
  },

  formatClock: function (ts) {
    var d = new Date(ts || Date.now());
    var pad = function (n) { return n < 10 ? "0" + n : String(n); };
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
  },

  getMyStatus: function () {
    var loc = "主島・桌球公園";
    var stamps = 0;
    if (typeof VoxelSea !== "undefined") {
      stamps = typeof VoxelSea.getFiveStampCount === "function" ? VoxelSea.getFiveStampCount() : 0;
      if (typeof GameState !== "undefined" && GameState.scene === "hall") {
        var hDef = (GameState.hallIndex >= 0 && VoxelSea.islandDefs) ? VoxelSea.islandDefs[GameState.hallIndex + 1] : null;
        loc = "闖關中・" + (hDef ? hDef.name : "主題關卡");
      } else if (VoxelSea.mode === "boat") {
        loc = "海域航行中";
      } else if (VoxelSea.islandDefs && VoxelSea.islandDefs[VoxelSea.currentIslandIdx]) {
        loc = VoxelSea.islandDefs[VoxelSea.currentIslandIdx].name;
      }
    }
    return { id: this.myId, name: this.myName, location: loc, stamps: stamps };
  },

  injectStyles: function () {
    if (document.getElementById("mp-style")) return;
    var st = document.createElement("style");
    st.id = "mp-style";
    st.textContent = [
      "#mp-toggle-btn { height: 30px; padding: 0 11px; background: #0f4c81; color: #fffdf7; border: 1px solid #093257; font-family: sans-serif; font-size: 12px; font-weight: 800; cursor: pointer; white-space: nowrap; }",
      "#mp-toggle-btn.has-unread { background: #d97706; border-color: #92400e; }",
      "#mp-panel { position: fixed; right: 12px; top: 56px; z-index: 88; width: min(330px, 88vw); max-height: calc(100vh - 74px); display: none; flex-direction: column; border-radius: 16px; border: 2px solid #0f4c81; background: rgba(255,253,247,0.97); color: #1e293b; font-family: sans-serif; box-shadow: 0 12px 30px rgba(0,0,0,0.28); overflow: hidden; }",
      "#mp-panel.open { display: flex; }",
      ".mp-head { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; background: #0f4c81; color: #fffdf7; font-size: 13px; font-weight: 800; }",
      ".mp-mode { font-size: 11px; padding: 2px 8px; border-radius: 999px; background: rgba(255,255,255,0.2); }",
      ".mp-nick-bar { display: flex; gap: 6px; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; }",
      ".mp-nick-bar input { flex: 1; min-width: 0; height: 28px; padding: 0 8px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 12px; }",
      ".mp-btn { height: 28px; padding: 0 10px; border: none; border-radius: 8px; background: #0f4c81; color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap; }",
      ".mp-tabs { display: flex; border-bottom: 1px solid #cbd5e1; background: #eef2f6; }",
      ".mp-tab { flex: 1; padding: 8px 4px; border: none; background: transparent; color: #475569; font-size: 12px; font-weight: 800; cursor: pointer; border-bottom: 2px solid transparent; }",
      ".mp-tab.active { color: #0f4c81; background: #fffdf7; border-bottom-color: #0f4c81; }",
      ".mp-body { flex: 1; min-height: 170px; max-height: 320px; overflow-y: auto; padding: 10px; font-size: 12px; }",
      ".mp-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 9px; margin-bottom: 6px; border-radius: 10px; background: #f1f5f9; }",
      ".mp-item.me { background: #dbeafe; border: 1px solid #60a5fa; }",
      ".mp-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: #22c55e; margin-right: 6px; }",
      ".mp-msg { margin-bottom: 7px; padding: 6px 9px; border-radius: 10px; background: #f1f5f9; word-break: break-word; line-height: 1.45; }",
      ".mp-msg.mine { background: #dcfce7; }",
      ".mp-msg.sys { background: #fef3c7; color: #92400e; font-size: 11px; text-align: center; }",
      ".mp-chat-bar { display: none; gap: 6px; padding: 8px 10px; border-top: 1px solid #e2e8f0; background: #f8fafc; }",
      ".mp-chat-bar.show { display: flex; }",
      ".mp-chat-bar input { flex: 1; min-width: 0; height: 30px; padding: 0 9px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 12px; }"
    ].join("\n");
    document.head.appendChild(st);
  },

  buildPanel: function () {
    var self = this;
    var panel = document.createElement("div");
    panel.id = "mp-panel";

    var head = document.createElement("div");
    head.className = "mp-head";
    var titleWrap = document.createElement("div");
    titleWrap.style.cssText = "display:flex;align-items:center;gap:6px;";
    var titleText = document.createElement("span");
    titleText.textContent = "多人互動中心";
    var statusBadge = document.createElement("span");
    statusBadge.className = "mp-mode";
    statusBadge.textContent = "本機多分頁";
    this.statusEl = statusBadge;
    titleWrap.appendChild(titleText);
    titleWrap.appendChild(statusBadge);

    var closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "✕";
    closeBtn.style.cssText = "border:none;background:transparent;color:#fff;font-size:15px;font-weight:900;cursor:pointer;";
    closeBtn.onclick = function () { self.togglePanel(false); };
    head.appendChild(titleWrap);
    head.appendChild(closeBtn);

    var nickBar = document.createElement("div");
    nickBar.className = "mp-nick-bar";
    var nickInput = document.createElement("input");
    nickInput.id = "mp-name-input";
    nickInput.type = "text";
    nickInput.maxLength = 16;
    nickInput.placeholder = "輸入你的暱稱";
    nickInput.value = this.myName;
    var nickBtn = document.createElement("button");
    nickBtn.type = "button";
    nickBtn.className = "mp-btn";
    nickBtn.textContent = "改名";
    var applyName = function () {
      self.saveNickname(nickInput.value);
      nickInput.value = self.myName;
    };
    nickBtn.onclick = applyName;
    nickInput.addEventListener("focus", function () { if (typeof VoxelSea !== "undefined") VoxelSea.keys = {}; });
    nickInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); applyName(); } });
    nickBar.appendChild(nickInput);
    nickBar.appendChild(nickBtn);

    var tabs = document.createElement("div");
    tabs.className = "mp-tabs";
    [
      { id: "online", label: "線上名單" },
      { id: "chat", label: "聊天室" },
      { id: "lb", label: "通關排行" }
    ].forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mp-tab" + (t.id === self.activeTab ? " active" : "");
      b.setAttribute("data-tab", t.id);
      b.textContent = t.label;
      b.onclick = function () { self.switchTab(t.id); };
      tabs.appendChild(b);
    });

    var body = document.createElement("div");
    body.className = "mp-body";
    this.bodyEl = body;

    var chatBar = document.createElement("div");
    chatBar.id = "mp-chat-bar";
    chatBar.className = "mp-chat-bar";
    var chatInput = document.createElement("input");
    chatInput.id = "mp-chat-input";
    chatInput.type = "text";
    chatInput.maxLength = 120;
    chatInput.placeholder = "輸入聊天訊息，按 Enter 送出...";
    var sendBtn = document.createElement("button");
    sendBtn.type = "button";
    sendBtn.className = "mp-btn";
    sendBtn.textContent = "送出";
    var doSend = function () {
      var txt = chatInput.value.trim();
      if (!txt) return;
      self.sendChat(txt);
      chatInput.value = "";
    };
    sendBtn.onclick = doSend;
    chatInput.addEventListener("focus", function () { if (typeof VoxelSea !== "undefined") VoxelSea.keys = {}; });
    chatInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doSend(); } });
    chatBar.appendChild(chatInput);
    chatBar.appendChild(sendBtn);

    panel.appendChild(head);
    panel.appendChild(nickBar);
    panel.appendChild(tabs);
    panel.appendChild(body);
    panel.appendChild(chatBar);

    ["pointerdown", "mousedown", "click", "touchstart", "wheel"].forEach(function (evt) {
      panel.addEventListener(evt, function (e) { e.stopPropagation(); });
    });

    document.body.appendChild(panel);
    this.panelEl = panel;
  },

  mountToggleButton: function () {
    var self = this;
    var tryMount = function () {
      if (typeof VoxelSea === "undefined" || !VoxelSea.topBarEl) return false;
      if (document.getElementById("mp-toggle-btn")) return true;
      var btn = document.createElement("button");
      btn.id = "mp-toggle-btn";
      btn.type = "button";
      btn.textContent = "多人 (1)";
      ["pointerdown", "mousedown", "click", "touchstart"].forEach(function (evt) {
        btn.addEventListener(evt, function (e) { e.stopPropagation(); });
      });
      btn.onclick = function () { self.togglePanel(); };
      VoxelSea.topBarEl.insertBefore(btn, VoxelSea.topBarEl.firstChild);
      self.toggleBtn = btn;
      self.updateToggleLabel();
      return true;
    };
    if (!tryMount()) {
      var retries = 0;
      var timer = setInterval(function () {
        retries += 1;
        if (tryMount() || retries >= 30) clearInterval(timer);
      }, 250);
    }
  },

  togglePanel: function (forceState) {
    this.isOpen = typeof forceState === "boolean" ? forceState : !this.isOpen;
    if (this.panelEl) this.panelEl.classList.toggle("open", this.isOpen);
    if (this.isOpen && this.activeTab === "chat") this.unreadCount = 0;
    this.updateToggleLabel();
    if (this.isOpen) this.renderActiveTab();
  },

  switchTab: function (tabId) {
    this.activeTab = tabId;
    var tabs = this.panelEl.querySelectorAll(".mp-tab");
    tabs.forEach(function (el) {
      el.classList.toggle("active", el.getAttribute("data-tab") === tabId);
    });
    var chatBar = document.getElementById("mp-chat-bar");
    if (chatBar) chatBar.classList.toggle("show", tabId === "chat");
    if (tabId === "chat") this.unreadCount = 0;
    this.updateToggleLabel();
    this.renderActiveTab();
  },

  updateToggleLabel: function () {
    if (!this.toggleBtn) return;
    var count = this.onlineList.length || 1;
    var unread = this.unreadCount > 0 ? "・新訊息" : "";
    this.toggleBtn.textContent = "多人 (" + count + ")" + unread;
    this.toggleBtn.classList.toggle("has-unread", this.unreadCount > 0);
  },

  // ===== 本機多分頁模式（BroadcastChannel + localStorage） =====
  startLocalMode: function () {
    this.mode = "local";
    if (this.statusEl) this.statusEl.textContent = "本機多分頁";
    this.chatList = this.safeGet(this.STORAGE_KEYS.chat, []);
    this.leaderboard = this.safeGet(this.STORAGE_KEYS.leaderboard, []);

    var self = this;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel("table_tennis_islands_mp");
        this.channel.onmessage = function (ev) {
          var d = ev.data || {};
          if (d.type === "presence") self.refreshLocalPresence();
          else if (d.type === "chat") {
            self.chatList = self.safeGet(self.STORAGE_KEYS.chat, []);
            if (!self.isOpen || self.activeTab !== "chat") self.unreadCount += 1;
            self.updateToggleLabel();
            if (self.isOpen && self.activeTab === "chat") self.renderChat();
          } else if (d.type === "leaderboard") {
            self.leaderboard = self.safeGet(self.STORAGE_KEYS.leaderboard, []);
            if (self.isOpen && self.activeTab === "lb") self.renderLeaderboard();
          }
        };
      } catch (e) {}
    }

    window.addEventListener("storage", function (e) {
      if (e.key === self.STORAGE_KEYS.presence) self.refreshLocalPresence();
      else if (e.key === self.STORAGE_KEYS.chat) {
        self.chatList = self.safeGet(self.STORAGE_KEYS.chat, []);
        if (!self.isOpen || self.activeTab !== "chat") self.unreadCount += 1;
        self.updateToggleLabel();
        if (self.isOpen && self.activeTab === "chat") self.renderChat();
      } else if (e.key === self.STORAGE_KEYS.leaderboard) {
        self.leaderboard = self.safeGet(self.STORAGE_KEYS.leaderboard, []);
        if (self.isOpen && self.activeTab === "lb") self.renderLeaderboard();
      }
    });

    this.pushMyStatus();
    this.heartbeatTimer = setInterval(function () { self.pushMyStatus(); }, 2500);
  },

  refreshLocalPresence: function () {
    var map = this.safeGet(this.STORAGE_KEYS.presence, {});
    var now = Date.now(), list = [];
    Object.keys(map).forEach(function (id) {
      if (map[id] && now - map[id].ts < 8000) list.push(map[id]);
    });
    this.onlineList = list;
    this.updateToggleLabel();
    if (this.isOpen && this.activeTab === "online") this.renderOnline();
  },

  cleanupLocalPresence: function () {
    if (this.mode !== "local") return;
    var map = this.safeGet(this.STORAGE_KEYS.presence, {});
    delete map[this.myId];
    this.safeSet(this.STORAGE_KEYS.presence, map);
    if (this.channel) try { this.channel.postMessage({ type: "presence" }); } catch (e) {}
  },

  // ===== Socket.io 伺服器模式 =====
  connectSocket: function (baseUrl) {
    var self = this;
    if (this.statusEl) this.statusEl.textContent = "連線中…";

    var boot = function () {
      if (typeof io !== "function") { self.startLocalMode(); return; }
      var sock = io(baseUrl, { transports: ["websocket", "polling"] });
      self.socket = sock;

      sock.on("connect", function () {
        self.mode = "socket";
        if (self.statusEl) this.statusText = "已連線", self.statusEl.textContent = "已連線伺服器";
        self.pushMyStatus();
      });

      sock.on("connect_error", function () {
        if (self.mode !== "socket") {
          sock.close();
          self.startLocalMode();
        }
      });

      sock.on("online:update", function (list) {
        self.onlineList = Array.isArray(list) ? list : [];
        self.updateToggleLabel();
        if (self.isOpen && self.activeTab === "online") self.renderOnline();
      });

      sock.on("chat:history", function (msgs) {
        self.chatList = Array.isArray(msgs) ? msgs : [];
        if (self.isOpen && self.activeTab === "chat") self.renderChat();
      });

      sock.on("chat:message", function (msg) {
        self.chatList.push(msg);
        if (self.chatList.length > 50) self.chatList.shift();
        if (msg.senderId !== self.myId && (!self.isOpen || self.activeTab !== "chat")) {
          self.unreadCount += 1;
          self.updateToggleLabel();
        }
        if (self.isOpen && self.activeTab === "chat") self.renderChat();
      });

      sock.on("leaderboard:update", function (rows) {
        self.leaderboard = Array.isArray(rows) ? rows : [];
        if (self.isOpen && self.activeTab === "lb") self.renderLeaderboard();
      });

      if (self.heartbeatTimer) clearInterval(self.heartbeatTimer);
      self.heartbeatTimer = setInterval(function () { self.pushMyStatus(); }, 3000);
    };

    if (typeof io === "function") {
      boot();
    } else {
      var s = document.createElement("script");
      s.src = baseUrl + "/socket.io/socket.io.js";
      s.onload = boot;
      s.onerror = function () { self.startLocalMode(); };
      document.head.appendChild(s);
    }
  },

  pushMyStatus: function () {
    var st = this.getMyStatus();
    if (this.mode === "socket" && this.socket && this.socket.connected) {
      this.socket.emit("player:update", st);
      return;
    }
    var map = this.safeGet(this.STORAGE_KEYS.presence, {});
    var now = Date.now();
    Object.keys(map).forEach(function (id) {
      if (!map[id] || now - map[id].ts >= 8000) delete map[id];
    });
    st.ts = now;
    map[this.myId] = st;
    this.safeSet(this.STORAGE_KEYS.presence, map);
    this.refreshLocalPresence();
    if (this.channel) try { this.channel.postMessage({ type: "presence" }); } catch (e) {}
  },

  sendChat: function (text) {
    var now = Date.now();
    if (now - this.lastChatSentAt < 400) return;
    this.lastChatSentAt = now;
    var clean = String(text || "").trim().slice(0, 120);
    if (!clean) return;

    if (this.mode === "socket" && this.socket && this.socket.connected) {
      this.socket.emit("chat:send", { name: this.myName, text: clean });
      return;
    }
    var msg = { type: "user", senderId: this.myId, name: this.myName, text: clean, ts: now };
    this.chatList.push(msg);
    if (this.chatList.length > 50) this.chatList.shift();
    this.safeSet(this.STORAGE_KEYS.chat, this.chatList);
    if (this.channel) try { this.channel.postMessage({ type: "chat" }); } catch (e) {}
    this.renderChat();
  },

  sendSystemNotice: function (text) {
    if (this.mode === "socket" && this.socket && this.socket.connected) return;
    var msg = { type: "system", text: text, ts: Date.now() };
    this.chatList.push(msg);
    if (this.chatList.length > 50) this.chatList.shift();
    this.safeSet(this.STORAGE_KEYS.chat, this.chatList);
    if (this.channel) try { this.channel.postMessage({ type: "chat" }); } catch (e) {}
    if (this.isOpen && this.activeTab === "chat") this.renderChat();
  },

  submitScore: function (timeSec) {
    var sec = Number(timeSec);
    if (!isFinite(sec) || sec <= 0 || sec >= 86400) return;

    if (this.mode === "socket" && this.socket && this.socket.connected) {
      this.socket.emit("leaderboard:submit", { name: this.myName, timeSec: sec });
      return;
    }
    var rows = this.safeGet(this.STORAGE_KEYS.leaderboard, []);
    rows.push({
      name: this.myName,
      timeSec: sec,
      date: new Date().toLocaleDateString("zh-TW")
    });
    rows.sort(function (a, b) { return a.timeSec - b.timeSec; });
    rows = rows.slice(0, 20);
    this.leaderboard = rows;
    this.safeSet(this.STORAGE_KEYS.leaderboard, rows);
    if (this.channel) try { this.channel.postMessage({ type: "leaderboard" }); } catch (e) {}
    this.sendSystemNotice("🏆「" + this.myName + "」以 " + this.formatTime(sec) + " 通關！");
    if (this.isOpen && this.activeTab === "lb") this.renderLeaderboard();
  },

  renderActiveTab: function () {
    if (this.activeTab === "online") this.renderOnline();
    else if (this.activeTab === "chat") this.renderChat();
    else this.renderLeaderboard();
  },

  renderOnline: function () {
    var body = this.bodyEl;
    if (!body) return;
    body.innerHTML = "";
    if (!this.onlineList.length) {
      var empty = document.createElement("div");
      empty.textContent = "目前沒有其他玩家上線。";
      body.appendChild(empty);
      return;
    }
    var self = this;
    this.onlineList.forEach(function (p) {
      var row = document.createElement("div");
      row.className = "mp-item" + (p.id === self.myId ? " me" : "");
      var left = document.createElement("div");
      var dot = document.createElement("span");
      dot.className = "mp-dot";
      var nm = document.createElement("strong");
      nm.textContent = (p.name || "匿名選手") + (p.id === self.myId ? "（你）" : "");
      var loc = document.createElement("div");
      loc.style.cssText = "color:#475569;font-size:11px;margin-top:2px;";
      loc.textContent = "📍 " + (p.location || "主島・桌球公園");
      left.appendChild(dot);
      left.appendChild(nm);
      left.appendChild(loc);

      var badge = document.createElement("span");
      badge.style.cssText = "font-size:11px;font-weight:800;color:#0f4c81;white-space:nowrap;";
      badge.textContent = (p.stamps || 0) + "/5 章";

      row.appendChild(left);
      row.appendChild(badge);
      body.appendChild(row);
    });
  },

  renderChat: function () {
    var body = this.bodyEl;
    if (!body) return;
    body.innerHTML = "";
    if (!this.chatList.length) {
      var tip = document.createElement("div");
      tip.style.cssText = "color:#64748b;text-align:center;margin-top:20px;";
      tip.textContent = "還沒有人發言，快打招呼吧！";
      body.appendChild(tip);
      return;
    }
    var self = this;
    this.chatList.forEach(function (m) {
      var box = document.createElement("div");
      if (m.type === "system") {
        box.className = "mp-msg sys";
        box.textContent = m.text;
      } else {
        box.className = "mp-msg" + (m.senderId === self.myId ? " mine" : "");
        var meta = document.createElement("div");
        meta.style.cssText = "font-size:11px;color:#475569;font-weight:700;margin-bottom:2px;";
        meta.textContent = (m.name || "匿名") + " · " + self.formatClock(m.ts);
        var txt = document.createElement("div");
        txt.textContent = m.text || "";
        box.appendChild(meta);
        box.appendChild(txt);
      }
      body.appendChild(box);
    });
    body.scrollTop = body.scrollHeight;
  },

  renderLeaderboard: function () {
    var body = this.bodyEl;
    if (!body) return;
    body.innerHTML = "";
    if (!this.leaderboard.length) {
      var empty = document.createElement("div");
      empty.style.cssText = "color:#64748b;text-align:center;margin-top:20px;";
      empty.textContent = "還沒有人通關！集滿 5 枚印章登上頒獎台就能上榜。";
      body.appendChild(empty);
      return;
    }
    var medals = ["🥇", "🥈", "🥉"];
    var self = this;
    this.leaderboard.forEach(function (row, idx) {
      var item = document.createElement("div");
      item.className = "mp-item" + (idx === 0 ? " me" : "");
      var left = document.createElement("div");
      var rank = document.createElement("strong");
      rank.textContent = (medals[idx] || "#" + (idx + 1)) + " " + (row.name || "匿名選手");
      var dt = document.createElement("div");
      dt.style.cssText = "font-size:11px;color:#64748b;";
      dt.textContent = row.date || "";
      left.appendChild(rank);
      left.appendChild(dt);

      var time = document.createElement("strong");
      time.style.cssText = "color:#0f4c81;font-variant-numeric:tabular-nums;";
      time.textContent = self.formatTime(row.timeSec);
      item.appendChild(left);
      item.appendChild(time);
      body.appendChild(item);
    });
  }
};

window.addEventListener("DOMContentLoaded", function () { Multiplayer.init(); });