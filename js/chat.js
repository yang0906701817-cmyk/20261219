var Chat = {
  entries: [
    { type: "event", name: "球館動態", message: "小羽加入了桌球夢工廠！" },
    { type: "event", name: "球館動態", message: "阿樂在桌球百科室集得一枚印章！" },
    { type: "npc", name: "教練小林", message: "嗨！走近任一扇門就能開始挑戰。" }
  ],
  input: null,
  nextEventAt: 0,
  eventIndex: 0,
  expanded: false,
  unread: 0,
  toggleBounceAt: 0,
  activities: [
    "小球加入了桌球夢工廠！",
    "米米在實戰對打室集得一枚印章！",
    "阿樂離開了球館。",
    "可可在裁判手勢模擬室集得一枚印章！",
    "小新加入了主場館！",
    "球球在球拍修復工坊集得一枚印章！",
    "小羽離開了球館。"
  ],
  quickMessages: [
    "你好！",
    "怎麼移動？",
    "館室在哪裡？",
    "寵物幫我！"
  ],
  panel: { x: 646, y: 10, w: 304, h: 620 },
  toggle: { x: 920, y: 10, w: 34, h: 34 },

  setup: function () {
    this.input = document.getElementById("chatInput");
    if (!this.input) return;
    this.input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        Chat.send(Chat.input.value);
      }
    });
  },

  update: function () {
    if (GameState.scene !== "lobby" || millis() < this.nextEventAt) return;
    var message = this.activities[this.eventIndex % this.activities.length];
    this.add("event", "球館動態", message);
    this.eventIndex += 1;
    this.nextEventAt = millis() + 6500;
  },

  isOpen: function () {
    return this.expanded && GameState.scene === "lobby";
  },

  setInputVisible: function () {
    if (!this.input) return;
    var visible = this.isOpen();
    this.input.style.display = visible ? "block" : "none";
    if (!visible) return;
    var rect = virtualToScreenRect(
      this.panel.x + 18, this.panel.y + this.panel.h - 56,
      this.panel.w - 36, 40
    );
    this.input.style.left = rect.left + "px";
    this.input.style.top = rect.top + "px";
    this.input.style.width = rect.width + "px";
    this.input.style.height = rect.height + "px";
    this.input.style.fontSize = Math.max(12, rect.height * 0.42) + "px";
  },

  isInputFocused: function () {
    return this.input && document.activeElement === this.input;
  },

  add: function (type, name, message) {
    this.entries.push({ type: type, name: name, message: message });
    if (this.entries.length > 40) this.entries.shift();
    if (!this.isOpen()) {
      this.unread += 1;
      this.toggleBounceAt = millis();
    }
  },

  send: function (message) {
    var text = String(message || "").trim();
    if (!text) return;
    this.add("self", "你", text.slice(0, 60));
    if (this.input) {
      this.input.value = "";
      this.input.focus();
    }
    this.reply(text);
  },

  sendQuick: function (message) {
    this.add("self", "你", message);
    this.reply(message);
  },

  reply: function (message) {
    if (message.indexOf("寵物") !== -1 || message.indexOf("提示") !== -1) {
      this.add("npc", Avatar.petName(GameState.avatar.pet),
        "我在這裡！挑戰時記得按「寵物提示」，我會陪你找線索。");
    } else if (message.indexOf("移動") !== -1) {
      this.add("npc", "教練小林", "用方向鍵或 WASD，也可以拖曳左下角的虛擬搖桿移動。");
    } else if (message.indexOf("館室") !== -1) {
      this.add("npc", "教練小林", "五扇門分別對應五個館室，點擊或走近就能進入。");
    } else if (message.indexOf("你好") !== -1 || message.indexOf("嗨") !== -1) {
      this.add("npc", "教練小林", "你好！你的寵物夥伴也準備好一起冒險了。");
    } else {
      this.add("npc", "教練小林", "收到！也可以走近館室入口，看看裡面的挑戰說明。");
    }
  },

  // ---------- 繪製 ----------
  draw: function () {
    if (GameState.scene !== "lobby") return;
    if (this.isOpen()) {
      this.drawPanel();
    }
    this.drawToggleButton();
  },

  drawToggleButton: function () {
    var t = this.toggle;
    var bounce = 0;
    if (millis() - this.toggleBounceAt < 350) {
      bounce = Math.sin((millis() - this.toggleBounceAt) / 350 * PI) * 4;
    }
    var open = this.isOpen();
    noStroke();
    fill(20, 40, 80, 55);
    circle(t.x + t.w / 2 + 1, t.y + t.h / 2 + 3 - bounce, t.w + 2);
    fill(255, 255, 255, 215);
    circle(t.x + t.w / 2, t.y + t.h / 2 - bounce, t.w);
    fill(255, 255, 255, 130);
    circle(t.x + t.w / 2 - 5, t.y + t.h / 2 - 7 - bounce, t.w * 0.38);
    fill("#1f4d86");
    if (open) {
      textAlign(CENTER, CENTER);
      textSize(22);
      text("×", t.x + t.w / 2, t.y + t.h / 2 - 1 - bounce);
    } else {
      rect(t.x + 7, t.y + 8 - bounce, 20, 15, 6);
      triangle(t.x + 11, t.y + 21 - bounce, t.x + 18, t.y + 21 - bounce, t.x + 11, t.y + 26 - bounce);
      fill("#f4b942");
      circle(t.x + 12, t.y + 15 - bounce, 3);
      circle(t.x + 17, t.y + 15 - bounce, 3);
      circle(t.x + 22, t.y + 15 - bounce, 3);
    }
    UI.hitArea("chat-toggle", t.x - 4, t.y - 4, t.w + 8, t.h + 8);
    if (this.unread > 0 && !open) {
      var label = this.unread > 99 ? "99+" : String(this.unread);
      textSize(12);
      var bw = Math.max(20, textWidth(label) + 12);
      fill(20, 40, 80, 40);
      rect(t.x + t.w - bw + 6, t.y - 5, bw, 20, 10);
      fill("#ff4f6d");
      rect(t.x + t.w - bw + 6, t.y - 7, bw, 20, 10);
      fill("#ffffff");
      textAlign(CENTER, CENTER);
      text(label, t.x + t.w - bw / 2 + 6, t.y + 3);
    }
  },

  drawPanel: function () {
    var p = this.panel;
    var x = p.x;
    var y = p.y;
    var w = p.w;
    var h = p.h;
    noStroke();
    // 毛玻璃面板
    fill(15, 30, 65, 60);
    rect(x + 3, y + 8, w, h, 24);
    fill(255, 255, 255, 220);
    rect(x, y, w, h, 24);
    fill(235, 244, 255, 170);
    rect(x + 3, y + 3, w - 6, h - 6, 21);
    fill(255, 255, 255, 120);
    rect(x + 10, y + 6, w - 20, 62, 18);
    // 標題列（避開右上收合鈕）
    fill("#1f4d86");
    textAlign(LEFT, CENTER);
    textSize(18);
    text("球館動態與聊天室", x + 20, y + 38);
    fill("#3f9a78");
    textSize(12);
    text("● 即時連線", x + 20, y + 62);

    // 訊息列表（由最新往回排）
    var listTop = y + 82;
    var listBottom = y + 448;
    var items = this.layoutEntries(x + 18, w - 36, listTop, listBottom);
    for (var i = 0; i < items.length; i += 1) {
      var item = items[i];
      var entry = item.entry;
      var badgeColor = entry.type === "self" ? "#e2a52c" :
        (entry.type === "event" ? "#3d8fd1" : "#3f9a78");
      textSize(11);
      var bw = textWidth(entry.name) + 14;
      fill(badgeColor);
      rect(item.x, item.y, bw, 18, 9);
      fill("#ffffff");
      textAlign(LEFT, CENTER);
      text(entry.name, item.x + 7, item.y + 9);
      fill("#26375c");
      textSize(13);
      for (var j = 0; j < item.lines.length; j += 1) {
        text(item.lines[j], item.x, item.y + 27 + j * 17);
      }
    }

    // 快捷訊息
    fill("#7b8caa");
    textAlign(LEFT, CENTER);
    textSize(12);
    text("快捷訊息", x + 20, y + 468);
    for (var q = 0; q < this.quickMessages.length; q += 1) {
      var msg = this.quickMessages[q];
      var qx = x + 18 + (q % 2) * 136;
      var qy = y + 482 + Math.floor(q / 2) * 30;
      UI.optionButton(msg, "chat:" + msg, qx, qy, 128, 25, false);
    }
    // 輸入框底
    fill("#ffffff");
    rect(x + 18, y + h - 56, w - 36, 40, 12);
    fill("#9aa8bf");
    textAlign(LEFT, CENTER);
    textSize(12);
    text("輸入訊息，和 NPC 聊聊（Enter 送出）", x + 30, y + h - 36);
  },

  wrapText: function (str, maxWidth, size) {
    textSize(size);
    var lines = [];
    var line = "";
    for (var i = 0; i < str.length; i += 1) {
      var next = line + str[i];
      if (textWidth(next) > maxWidth && line.length > 0) {
        lines.push(line);
        line = str[i];
      } else {
        line = next;
      }
    }
    if (line.length > 0) lines.push(line);
    return lines;
  },

  layoutEntries: function (x, maxWidth, top, bottom) {
    var items = [];
    var y = bottom;
    for (var i = this.entries.length - 1; i >= 0; i -= 1) {
      var entry = this.entries[i];
      var lines = this.wrapText(entry.message, maxWidth, 13);
      var height = 27 + lines.length * 17 + 10;
      if (y - height < top - 2) break;
      y -= height;
      items.unshift({ entry: entry, lines: lines, x: x, y: y });
    }
    return items;
  }
};
