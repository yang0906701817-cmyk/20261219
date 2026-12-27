console.log("[WorkshopHall loaded - v2 Redesigned Parts, Shuffled Decoys, Unified Racket]");

var WorkshopHall = {
  phase: "idle", // "introAnim" | "playing" | "cleaning" | "won"
  introStartedAt: 0,
  introDuration: 1850,
  draggingId: null,
  dragOffsetX: 0,
  dragOffsetY: 0,
  slots: { blade: null, rubber: null },
  feedback: "",
  feedbackColor: "#16264a",
  resultAt: 0,
  cleanProgress: 0,
  stains: [],
  sprayParticles: [],
  _buttons: [],

  // 8 個零件（2 正確 + 6 干擾物），每次開始會自動洗牌
  parts: [
    { id: "decoy-banana",    slot: "rubber", label: "香蕉皮",   correct: false, decoy: true,  x: 0, y: 0, w: 150, h: 82, kind: "decoy-banana" },
    { id: "blade-iron",      slot: "blade",  label: "生鐵重板", correct: false, decoy: true,  x: 0, y: 0, w: 150, h: 82, kind: "blade-iron" },
    { id: "rubber-spin",     slot: "rubber", label: "反膠套膠", correct: true,  decoy: false, x: 0, y: 0, w: 150, h: 82, kind: "rubber-spin" },
    { id: "decoy-shell",     slot: "rubber", label: "碎雞蛋殼", correct: false, decoy: true,  x: 0, y: 0, w: 150, h: 82, kind: "decoy-shell" },
    { id: "decoy-screw",     slot: "blade",  label: "生鏽螺絲", correct: false, decoy: true,  x: 0, y: 0, w: 150, h: 82, kind: "decoy-screw" },
    { id: "blade-wood",      slot: "blade",  label: "純木底板", correct: true,  decoy: false, x: 0, y: 0, w: 150, h: 82, kind: "blade-wood" },
    { id: "rubber-sand",     slot: "rubber", label: "粗糙砂紙", correct: false, decoy: true,  x: 0, y: 0, w: 150, h: 82, kind: "rubber-sand" },
    { id: "decoy-cardboard", slot: "blade",  label: "破紙板",   correct: false, decoy: true,  x: 0, y: 0, w: 150, h: 82, kind: "decoy-cardboard" }
  ],

  cleaner: { id: "cleaner-bottle", x: 736, y: 215, w: 82, h: 132 },

  // 2 排 x 4 格整齊排列
  _homeCoords: [
    [153, 336, 150, 82],
    [321, 336, 150, 82],
    [489, 336, 150, 82],
    [657, 336, 150, 82],
    [153, 428, 150, 82],
    [321, 428, 150, 82],
    [489, 428, 150, 82],
    [657, 428, 150, 82]
  ],

  isActive: function () {
    return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 3;
  },

  start: function () {
    this.phase = "introAnim";
    this.introStartedAt = millis();
    this.draggingId = null;
    this.slots = { blade: null, rubber: null };
    this.feedback = "有人把桌球拍打碎了！挑出正確底板與膠皮修復（小心干擾物）";
    this.feedbackColor = "#16264a";
    this.resultAt = 0;
    this.cleanProgress = 0;
    this.sprayParticles = [];
    this._buttons = [];
    this.shuffleParts();
    this.resetPartPositions();
    this.resetCleaner();
  },

  shuffleParts: function () {
    for (var i = this.parts.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = this.parts[i];
      this.parts[i] = this.parts[j];
      this.parts[j] = tmp;
    }
  },

  resetCleaner: function () {
    this.cleaner.x = 736;
    this.cleaner.y = 215;
  },

  resetPartPositions: function () {
    for (var i = 0; i < this.parts.length; i += 1) {
      var c = this._homeCoords[i];
      if (!c) continue;
      this.parts[i].x = c[0];
      this.parts[i].y = c[1];
      this.parts[i].w = c[2];
      this.parts[i].h = c[3];
    }
  },

  // 污漬全部對齊在旋轉後完整球拍的紅色拍面上
  initStains: function () {
    this.stains = [
      { x: 472, y: 192, r: 22, hp: 100 },
      { x: 534, y: 214, r: 24, hp: 100 },
      { x: 506, y: 264, r: 20, hp: 100 },
      { x: 454, y: 248, r: 18, hp: 100 }
    ];
    this.cleanProgress = 0;
  },

  findPart: function (id) {
    for (var i = 0; i < this.parts.length; i += 1) {
      if (this.parts[i].id === id) return this.parts[i];
    }
    return null;
  },

  overlaps: function (a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  },

  pointerDown: function (x, y) {
    if (!this.isActive()) return false;
    for (var i = this._buttons.length - 1; i >= 0; i -= 1) {
      var b = this._buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.action === "ws-skip") {
          this.phase = "playing";
          return true;
        }
        if (b.action === "ws-clear") {
          this.phase = "playing";
          this.draggingId = null;
          this.slots = { blade: null, rubber: null };
          this.shuffleParts();
          this.resetPartPositions();
          this.feedback = "已重設並洗牌！避開香蕉皮、蛋殼、螺絲等干擾物";
          this.feedbackColor = "#16264a";
          return true;
        }
        if (b.action === "ws-check") {
          this.verifyBuild();
          return true;
        }
      }
    }

    if (this.phase === "playing") {
      for (var p = this.parts.length - 1; p >= 0; p -= 1) {
        var part = this.parts[p];
        if (x >= part.x && x <= part.x + part.w && y >= part.y && y <= part.y + part.h) {
          this.draggingId = part.id;
          this.dragOffsetX = x - part.x;
          this.dragOffsetY = y - part.y;
          if (this.slots[part.slot] === part.id) this.slots[part.slot] = null;
          return true;
        }
      }
    } else if (this.phase === "cleaning") {
      var cl = this.cleaner;
      if (x >= cl.x && x <= cl.x + cl.w && y >= cl.y && y <= cl.y + cl.h) {
        this.draggingId = cl.id;
        this.dragOffsetX = x - cl.x;
        this.dragOffsetY = y - cl.y;
        this.sprayAt(cl.x + 12, cl.y + 24);
        return true;
      }
      if (x >= 350 && x <= 640 && y >= 130 && y <= 380) {
        this.sprayAt(x, y);
        return true;
      }
    }
    return false;
  },

  pointerMove: function (x, y) {
    if (!this.isActive() || !this.draggingId) return false;
    if (this.draggingId === "cleaner-bottle") {
      this.cleaner.x = constrain(x - this.dragOffsetX, 130, 845 - this.cleaner.w);
      this.cleaner.y = constrain(y - this.dragOffsetY, 120, 510 - this.cleaner.h);
      this.sprayAt(this.cleaner.x + 8, this.cleaner.y + 24);
      return true;
    }
    if (this.phase !== "playing") return false;
    var part = this.findPart(this.draggingId);
    if (!part) return false;
    part.x = constrain(x - this.dragOffsetX, 118, 842 - part.w);
    part.y = constrain(y - this.dragOffsetY, 116, 514 - part.h);
    return true;
  },

  pointerUp: function () {
    if (!this.isActive() || !this.draggingId) return false;
    var id = this.draggingId;
    this.draggingId = null;

    if (id === "cleaner-bottle") {
      this.resetCleaner();
      return true;
    }

    var part = this.findPart(id);
    if (!part) return false;

    var bladeSlot = { x: 215, y: 140, w: 220, h: 155 };
    var rubberSlot = { x: 525, y: 140, w: 220, h: 155 };
    var target = part.slot === "blade" ? bladeSlot : rubberSlot;

    if (this.overlaps(part, target)) {
      var prevId = this.slots[part.slot];
      if (prevId && prevId !== part.id) {
        var prev = this.findPart(prevId);
        if (prev) this.resetSinglePart(prev);
      }
      this.slots[part.slot] = part.id;
      part.x = target.x + (target.w - part.w) / 2;
      part.y = target.y + (target.h - part.h) / 2 + 6;
      this.feedback = part.decoy
        ? "注意！「" + part.label + "」好像不是合規球拍零件..."
        : "已放入「" + part.label + "」";
      this.feedbackColor = part.decoy ? "#d9480f" : "#16264a";
    } else {
      this.resetSinglePart(part);
    }
    return true;
  },

  handlePointerDown: function (x, y) { return this.pointerDown(x, y); },
  handlePointerMove: function (x, y) { return this.pointerMove(x, y); },
  handlePointerUp: function (x, y) { return this.pointerUp(x, y); },
  handleClick: function (x, y) { return this.pointerDown(x, y); },

  resetSinglePart: function (part) {
    var idx = this.parts.indexOf(part);
    var c = this._homeCoords[idx];
    if (c) {
      part.x = c[0];
      part.y = c[1];
      part.w = c[2];
      part.h = c[3];
    }
  },

  verifyBuild: function () {
    if (this.phase !== "playing") return;
    var blade = this.findPart(this.slots.blade);
    var rubber = this.findPart(this.slots.rubber);
    if (!blade || !rubber) {
      this.feedback = "底板槽跟膠皮槽都要放滿才能組裝喔！";
      this.feedbackColor = "#e03131";
      return;
    }
    if (blade.correct && rubber.correct) {
      this.phase = "cleaning";
      this.draggingId = null;
      this.initStains();
      this.resetCleaner();
      this.feedback = "組裝成功！拖曳或點擊「藍色球拍清潔劑」噴洗污漬";
      this.feedbackColor = "#1f4d86";
      if (typeof Feedback !== "undefined" && Feedback.trigger) Feedback.trigger("correct");
    } else {
      var bad = !blade.correct ? blade.label : rubber.label;
      this.feedback = "被「" + bad + "」干擾了！扣 1 顆愛心，請重新挑選";
      this.feedbackColor = "#e03131";
      this.draggingId = null;
      this.slots = { blade: null, rubber: null };
      this.resetPartPositions();
      if (typeof Feedback !== "undefined" && Feedback.trigger) Feedback.trigger("wrong");
      if (typeof GameState.loseLife === "function") GameState.loseLife();
    }
  },

  sprayAt: function (sx, sy) {
    for (var i = 0; i < 6; i += 1) {
      this.sprayParticles.push({
        x: sx + random(-8, 8),
        y: sy + random(-8, 8),
        vx: random(-3.5, -0.8),
        vy: random(-2.2, 2.2),
        life: 18
      });
    }
    var totalHp = 0;
    for (var s = 0; s < this.stains.length; s += 1) {
      var st = this.stains[s];
      if (st.hp > 0 && dist(sx, sy, st.x, st.y) < st.r + 58) {
        st.hp = Math.max(0, st.hp - 14);
      }
      totalHp += st.hp;
    }
    var maxHp = this.stains.length * 100;
    this.cleanProgress = Math.round(((maxHp - totalHp) / maxHp) * 100);
    if (this.cleanProgress >= 100) {
      this.phase = "won";
      this.resultAt = millis();
      this.feedback = "球拍修復並清洗完成！";
      this.feedbackColor = "#12b886";
      if (typeof GameState.completeHall === "function") GameState.completeHall(3);
      else if (Array.isArray(GameState.stamps)) GameState.stamps[3] = true;
      if (typeof Feedback !== "undefined" && Feedback.trigger) Feedback.trigger("celebrate");
    }
  },

  update: function () {
    if (!this.isActive()) return;
    if (this.phase === "idle") this.start();
    if (this.phase === "introAnim" && millis() - this.introStartedAt >= this.introDuration) {
      this.phase = "playing";
    }
    for (var i = this.sprayParticles.length - 1; i >= 0; i -= 1) {
      var pt = this.sprayParticles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.life -= 1;
      if (pt.life <= 0) this.sprayParticles.splice(i, 1);
    }
    if (this.phase === "won" && millis() - this.resultAt >= 1800) {
      this.phase = "idle";
      this.draggingId = null;
      GameState.scene = "lobby";
      GameState.feedbackMessage = "已獲得「修復印章」！";
      GameState.transition = { startedAt: millis(), duration: 450 };
    }
  },

  drawPixelMatrix: function (rows, palette, ox, oy, px) {
    noStroke();
    for (var r = 0; r < rows.length; r += 1) {
      var line = rows[r];
      for (var c = 0; c < line.length; c += 1) {
        var ch = line.charAt(c);
        if (ch === "." || ch === " ") continue;
        var col = palette[ch];
        if (!col) continue;
        fill(col);
        rect(ox + c * px, oy + r * px, px + 0.5, px + 0.5);
      }
    }
  },

  addBtn: function (label, action, x, y, w, h, bg) {
    this._buttons.push({ label: label, action: action, x: x, y: y, w: w, h: h });
    noStroke();
    fill("#120912");
    rect(x + 4, y + 4, w, h);
    fill(bg || "#1f4d86");
    rect(x, y, w, h);
    stroke("#2b151c");
    strokeWeight(3);
    noFill();
    rect(x, y, w, h);
    noStroke();
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(15);
    text(label, x + w / 2, y + h / 2);
  },

  draw: function () {
    try {
      this._drawInner();
    } catch (err) {
      noStroke();
      fill("#fffdf5");
      rect(110, 72, 740, 506);
      fill("#e03131");
      textAlign(LEFT, TOP);
      textSize(15);
      text("WorkshopHall 錯誤：\n" + (err && err.stack ? err.stack : String(err)), 135, 110, 690, 430);
    }
  },

  _drawInner: function () {
    this._buttons = [];
    noStroke();
    fill("#17121c");
    rect(0, 0, 960, 640);

    fill("#fffdf5");
    rect(110, 72, 740, 506);
    stroke("#16264a");
    strokeWeight(4);
    noFill();
    rect(110, 72, 740, 506);
    noStroke();

    fill("#16264a");
    textAlign(LEFT, CENTER);
    textSize(18);
    text("球拍修復工坊｜打碎重組＆清潔", 140, 108);
    textAlign(RIGHT, CENTER);
    text("愛心：" + ("♥".repeat(Math.max(0, GameState.lives || 0)) || "0"), 820, 108);

    if (this.phase === "introAnim") {
      this.drawSmashAnimation();
      return;
    }

    if (this.phase === "playing") {
      var bladeObj = this.findPart(this.slots.blade);
      var rubberObj = this.findPart(this.slots.rubber);
      this.drawSlotBox(215, 140, 220, 155, "底板槽", bladeObj ? bladeObj.label : null);
      this.drawSlotBox(525, 140, 220, 155, "膠皮槽", rubberObj ? rubberObj.label : null);
      this.drawCenterBall(480, 218);

      fill(this.feedbackColor);
      textAlign(CENTER, CENTER);
      textSize(15);
      text(this.feedback, 480, 316);

      for (var i = 0; i < this.parts.length; i += 1) {
        var p = this.parts[i];
        if (p.id === this.draggingId) continue;
        this.drawPartSprite(p);
      }
      if (this.draggingId && this.draggingId !== "cleaner-bottle") {
        var activePart = this.findPart(this.draggingId);
        if (activePart) this.drawPartSprite(activePart);
      }

      this.addBtn("重設零件", "ws-clear", 260, 524, 170, 38, "#5c677d");
      this.addBtn("完成組裝", "ws-check", 530, 524, 170, 38, "#12b886");
    } else if (this.phase === "cleaning") {
      this.drawFullRacket(486, 246, 1.0);
      this.drawStains();
      this.drawSprayParticles();
      this.drawCleanerBottle();

      fill("#16264a");
      textAlign(CENTER, CENTER);
      textSize(16);
      text("清潔進度：" + this.cleanProgress + "%  " + this.feedback, 480, 424);
    } else if (this.phase === "won") {
      this.drawFullRacket(480, 244, 1.05);
      fill("#12b886");
      textAlign(CENTER, CENTER);
      textSize(28);
      text("球拍修復並清潔完成！獲得印章", 480, 434);
    }
  },

  drawSmashAnimation: function () {
    var t = constrain((millis() - this.introStartedAt) / this.introDuration, 0, 1);
    var shake = t < 0.35 ? Math.sin(millis() * 0.09) * 14 : 0;
    var burst = t < 0.25 ? 0 : constrain((t - 0.25) / 0.75, 0, 1);

    noStroke();
    fill("#120912");
    rect(146, 134, 668, 364);

    var handlePalette = { o: "#2b151c", w: "#e2a868", d: "#9c6234", h: "#f7d49c" };
    var handleRows = [
      "....ooo",
      "...ohwo",
      "..ohwdo",
      ".ohwdo.",
      "ohwdo..",
      "owdo...",
      "odo....",
      "oo....."
    ];
    push();
    translate(375 + shake, 375 + burst * 28);
    rotate(-0.18 * burst);
    this.drawPixelMatrix(handleRows, handlePalette, -35, -35, 7);
    pop();

    var shardPalette = { o: "#2b151c", r: "#d62839", l: "#ff6b6b", k: "#8f1422", w: "#e5a96b" };
    this.drawPixelMatrix([
      "..ooooo..",
      ".olrrrrro",
      "olrrrrrro",
      "orrrrrrko",
      ".orrrkko.",
      "..owwwo.."
    ], shardPalette, 420 + shake + burst * 18, 178 - burst * 26, 10);
    this.drawPixelMatrix([
      ".ooo",
      "olro",
      "orko",
      ".oo."
    ], shardPalette, 560 + burst * 78, 195 - burst * 42, 9);
    this.drawPixelMatrix([
      ".oooo.",
      "owrrro",
      "orrrko",
      ".owko."
    ], shardPalette, 465 + burst * 52, 290 + burst * 54, 8);

    var ballPalette = { o: "#2b151c", b: "#ffffff", s: "#d8dee9" };
    this.drawPixelMatrix([
      ".oooo.",
      "obbsoo",
      "obssso",
      "osssso",
      ".oooo."
    ], ballPalette, 225 - burst * 48, 250 - burst * 12, 11);

    fill("#fffdf5");
    textAlign(CENTER, CENTER);
    textSize(24);
    text(burst < 0.2 ? "砰！！球拍被打碎了！" : "零件四散！準備挑選正確底板與膠皮修復", 480, 456);
    this.addBtn("跳過動畫", "ws-skip", 395, 514, 170, 38, "#e85d75");
  },

  drawSlotBox: function (x, y, w, h, title, filledLabel) {
    noStroke();
    fill("#120912");
    rect(x + 4, y + 4, w, h);
    fill("#f7efe4");
    rect(x, y, w, h);
    stroke("#2b151c");
    strokeWeight(3.5);
    noFill();
    rect(x, y, w, h);
    noStroke();
    fill("#2b151c");
    textAlign(CENTER, CENTER);
    textSize(14);
    text(title, x + w / 2, y + 18);
    textSize(12);
    fill("#5c4338");
    text(filledLabel ? "已裝：" + filledLabel : "拖曳零件到此", x + w / 2, y + h - 14);
  },

  drawCenterBall: function (cx, cy) {
    var p = { o: "#2b151c", w: "#ffffff", s: "#d8dee9" };
    this.drawPixelMatrix([
      ".ooo.",
      "owwso",
      "ossso",
      ".ooo."
    ], p, cx - 15, cy - 12, 6);
  },

  // 全新清楚辨識的零件圖示
  drawPartSprite: function (p) {
    var active = p.id === this.draggingId;
    var x = p.x;
    var y = p.y - (active ? 6 : 0);
    var w = p.w;
    var h = p.h;
    var cx = x + w / 2;
    var cy = y + (h - 22) / 2 + 2;

    noStroke();
    fill(active ? "#fff3bf" : "#f7f2e8");
    rect(x, y, w, h, 4);
    stroke(active ? "#f4b942" : "#2b151c");
    strokeWeight(active ? 3.5 : 2.5);
    noFill();
    rect(x, y, w, h, 4);

    push();
    translate(cx, cy);
    if (p.kind === "blade-wood") {
      // 純木底板（拍面 + 木柄 + 木紋）
      rotate(-0.35);
      stroke("#2b151c"); strokeWeight(2.5);
      fill("#c68642");
      quad(-5, 10, 5, 10, 8, 28, -8, 28);
      fill("#e8c088");
      ellipse(0, -4, 38, 36);
      noStroke();
      fill("#d4a36a");
      rect(-12, -10, 24, 2);
      rect(-14, -2, 28, 2);
      rect(-10, 6, 20, 2);
    } else if (p.kind === "rubber-spin") {
      // 反膠套膠（紅色圓形膠皮 + 反光）
      stroke("#2b151c"); strokeWeight(2.5);
      fill("#d62839");
      ellipse(0, 0, 42, 42);
      noStroke();
      fill("#ff6b6b");
      arc(0, 0, 32, 32, PI + 0.35, TWO_PI - 0.65);
      fill("#ffffff");
      ellipse(-8, -9, 6, 4);
    } else if (p.kind === "blade-iron") {
      // 生鐵重板（厚重灰鐵塊 + 四角鉚釘）
      stroke("#2b151c"); strokeWeight(2.5);
      fill("#6c757d");
      rect(-24, -17, 48, 34, 4);
      noStroke();
      fill("#adb5bd");
      rect(-20, -13, 40, 8, 2);
      fill("#343a40");
      ellipse(-18, -11, 4, 4); ellipse(18, -11, 4, 4);
      ellipse(-18, 11, 4, 4);  ellipse(18, 11, 4, 4);
    } else if (p.kind === "rubber-sand") {
      // 粗糙砂紙（棕黃色砂紙 + 顆粒 + 捲角）
      stroke("#2b151c"); strokeWeight(2.5);
      fill("#b08968");
      rect(-22, -16, 44, 32, 2);
      fill("#ddb892");
      triangle(10, 16, 22, 4, 22, 16);
      noStroke();
      fill("#582f0e");
      for (var s = -16; s <= 14; s += 8) {
        rect(s, -10, 3, 3);
        rect(s + 3, 0, 3, 3);
        rect(s - 2, 8, 3, 3);
      }
    } else if (p.kind === "decoy-screw") {
      // 生鏽螺絲（螺頭 + 螺紋 + 鏽斑）
      rotate(0.45);
      stroke("#2b151c"); strokeWeight(2.2);
      fill("#868e96");
      rect(-14, -20, 28, 9, 3);
      rect(-5, -11, 10, 30, 2);
      stroke("#495057"); strokeWeight(2);
      line(-5, -5, 5, -2);
      line(-5, 2, 5, 5);
      line(-5, 9, 5, 12);
      noStroke();
      fill("#c85a17");
      ellipse(3, -15, 6, 4);
      ellipse(-2, 4, 5, 5);
    } else if (p.kind === "decoy-shell") {
      // 碎雞蛋殼（兩半破蛋殼 + 鋸齒裂口 + 小碎片）
      stroke("#2b151c"); strokeWeight(2.2);
      fill("#fff9db");
      beginShape();
      vertex(-22, 2); vertex(-14, -14); vertex(-4, -8); vertex(-10, 2); vertex(-4, 12); vertex(-16, 14);
      endShape(CLOSE);
      fill("#f8f0cf");
      beginShape();
      vertex(4, -6); vertex(16, -14); vertex(24, 4); vertex(14, 14); vertex(4, 8); vertex(10, 0);
      endShape(CLOSE);
      fill("#ffe066");
      noStroke();
      ellipse(-1, 10, 10, 5);
    } else if (p.kind === "decoy-banana") {
      // 香蕉皮（三瓣黃色彎皮 + 棕色蒂頭）
      stroke("#2b151c"); strokeWeight(2.2);
      fill("#ffd43b");
      arc(-10, 12, 26, 30, PI, PI + 1.3, PIE);
      arc(10, 12, 26, 30, TWO_PI - 1.3, TWO_PI, PIE);
      fill("#fcc419");
      ellipse(0, 6, 14, 24);
      fill("#7c4d2b");
      rect(-3, -15, 6, 7, 1);
    } else if (p.kind === "decoy-cardboard") {
      // 破紙板（不規則撕裂紙箱 + 膠帶）
      stroke("#2b151c"); strokeWeight(2.2);
      fill("#bc8a5f");
      beginShape();
      vertex(-24, -14); vertex(20, -16); vertex(24, 6); vertex(10, 16); vertex(-20, 14); vertex(-26, 2);
      endShape(CLOSE);
      noStroke();
      fill("#e6ccb2");
      rect(-14, -15, 24, 6);
      fill("#8d5b34");
      rect(-18, 2, 32, 2);
      rect(-16, 7, 26, 2);
    }
    pop();

    noStroke();
    fill("#2b151c");
    rect(x + 4, y + h - 21, w - 8, 17, 2);
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(11);
    text(p.label, x + w / 2, y + h - 12);
  },

  // 修正：拍面、拍頸與喇叭木柄完整接合（統一 45 度旋轉）
  drawFullRacket: function (cx, cy, s) {
    push();
    translate(cx, cy);
    scale(s);
    rotate(-PI / 4);
    noStroke();

    // 1. 整體深色外框（拍面 + 拍頸 + 喇叭木柄）
    fill("#2b151c");
    quad(-20, 48, 20, 48, 28, 148, -28, 148);
    ellipse(0, -18, 176, 184);

    // 2. 木質底板與喇叭木柄
    fill("#d99b52");
    quad(-15, 48, 15, 48, 22, 142, -22, 142);
    fill("#f7d49c");
    quad(-6, 54, 6, 54, 9, 138, -9, 138);
    fill("#e5b16e");
    ellipse(0, -18, 164, 172);

    // 3. 紅色膠皮（貼合底板，底部留出木質拍頸）
    fill("#d62839");
    ellipse(0, -22, 156, 158);
    fill("#e5b16e");
    rect(-44, 42, 88, 22, 4);

    // 4. 拍面反光高光
    fill("#ff6b6b");
    ellipse(-32, -56, 44, 22);
    fill("#ffa8a8");
    ellipse(-42, -62, 16, 9);
    pop();
  },

  drawStains: function () {
    noStroke();
    for (var i = 0; i < this.stains.length; i += 1) {
      var st = this.stains[i];
      if (st.hp <= 0) continue;
      var alpha = map(st.hp, 0, 100, 0, 195);
      fill(48, 42, 46, alpha);
      ellipse(st.x, st.y, st.r * 1.4, st.r * 1.05);
      fill(86, 78, 82, alpha * 0.8);
      ellipse(st.x - 6, st.y - 4, st.r * 0.65, st.r * 0.45);
    }
  },

  drawSprayParticles: function () {
    noStroke();
    for (var i = 0; i < this.sprayParticles.length; i += 1) {
      var pt = this.sprayParticles[i];
      fill(116, 192, 252, map(pt.life, 0, 18, 0, 230));
      rect(pt.x, pt.y, 7, 7);
    }
  },

  drawCleanerBottle: function () {
    var cl = this.cleaner;
    push();
    translate(cl.x, cl.y);
    noStroke();
    fill("#120912");
    rect(4, 4, cl.w, cl.h);
    fill("#495057");
    rect(22, 0, 38, 22);
    rect(8, 8, 18, 10);
    fill("#1c7ed6");
    rect(12, 22, cl.w - 24, cl.h - 22);
    fill("#74c0fc");
    rect(18, 30, 12, cl.h - 38);
    fill("#ffffff");
    rect(16, 52, cl.w - 32, 34);
    fill("#1864ab");
    textAlign(CENTER, CENTER);
    textSize(10);
    text("CLEAN", cl.w / 2, 65);
    text("球拍洗", cl.w / 2, 77);
    stroke("#2b151c");
    strokeWeight(3);
    noFill();
    rect(12, 22, cl.w - 24, cl.h - 22);
    pop();
  }
};