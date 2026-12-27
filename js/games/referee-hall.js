var RefereeHall = {
  targetCorrect: 4,
  phase: "idle",
  index: 0,
  correctCount: 0,
  feedback: "",
  feedbackColor: "#12b886",
  lockUntil: 0,
  timeLimit: 5000,
  questionStartedAt: 0,
  resultAt: 0,
  _buttons: [],
  _audioCtx: null,

  scenarios: [
    {
      badge: "LET 擦網燈",
      kind: "net",
      situation: "發球擦網後落在對方桌面！快吹哨判決：",
      options: ["重發一次", "對手直接得分", "發球方扣 1 分"],
      answer: 0
    },
    {
      badge: "10 : 10 延長",
      kind: "deuce",
      situation: "比數追平來到 10:10！接下來怎麼輪換發球？",
      options: ["每人發 1 球輪替", "每人發 2 球輪替", "直接抽籤決定"],
      answer: 0
    },
    {
      badge: "11 : 9 局末",
      kind: "win",
      situation: "單打先達 11 分且領先 2 分！這局怎麼判？",
      options: ["繼續打到 21 分", "該局結束、得分方勝", "雙方平手重賽"],
      answer: 1
    },
    {
      badge: "FAULT 違例",
      kind: "fault",
      situation: "發球時球被手掌遮擋、未垂直拋高！",
      options: ["重發不算分", "接發方得 1 分", "暫停比賽 1 分鐘"],
      answer: 1
    },
    {
      badge: "OUT 出界燈",
      kind: "out",
      situation: "對手回球直接飛出球桌沒碰到桌面！",
      options: ["我方得 1 分", "重打這一球", "對手得 1 分"],
      answer: 0
    }
  ],

  getAudioCtx: function () {
    if (!this._audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this._audioCtx = new Ctx();
    }
    if (this._audioCtx && this._audioCtx.state === "suspended") {
      this._audioCtx.resume();
    }
    return this._audioCtx;
  },

  playWhistle: function (ok) {
    var ctx = this.getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = ok ? "triangle" : "square";
    osc.frequency.setValueAtTime(ok ? 1120 : 240, now);
    if (ok) osc.frequency.exponentialRampToValueAtTime(1480, now + 0.14);
    else osc.frequency.setValueAtTime(170, now + 0.1);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  },

  isActive: function () {
    return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 2;
  },

  start: function () {
    this.phase = "playing";
    this.index = 0;
    this.correctCount = 0;
    this.feedback = "";
    this.lockUntil = 0;
    this.questionStartedAt = millis();
    this.resultAt = 0;
    this._buttons = [];
  },

  choose: function (optIdx) {
    if (this.phase !== "playing" || millis() < this.lockUntil) return;
    var cur = this.scenarios[this.index % this.scenarios.length];
    if (optIdx === cur.answer) {
      this.correctCount += 1;
      this.feedback = "哨音精準！(" + this.correctCount + "/" + this.targetCorrect + ")";
      this.feedbackColor = "#12b886";
      this.playWhistle(true);
      if (this.correctCount >= this.targetCorrect) {
        this.lockUntil = millis() + 700;
        this.phase = "won";
        this.resultAt = millis();
        if (Array.isArray(GameState.stamps)) GameState.stamps[2] = true;
        if (typeof GameState.completeHall === "function") GameState.completeHall(2);
        return;
      }
    } else {
      this.feedback = "判錯了！扣 1 顆愛心";
      this.feedbackColor = "#e03131";
      this.playWhistle(false);
      if (typeof GameState.loseLife === "function") GameState.loseLife();
      if (GameState.lives <= 0) {
        this.phase = "lost";
        return;
      }
    }
    this.index += 1;
    this.lockUntil = millis() + 750;
    this.questionStartedAt = this.lockUntil;
  },

  handleClick: function (x, y) {
    if (!this.isActive()) return false;
    this.getAudioCtx();
    for (var i = this._buttons.length - 1; i >= 0; i -= 1) {
      var b = this._buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.action.indexOf("ref-opt-") === 0) this.choose(Number(b.action.replace("ref-opt-", "")));
        else if (b.action === "ref-retry") this.start();
        return true;
      }
    }
    return false;
  },

  update: function () {
    if (!this.isActive()) return;
    if (this.phase === "idle") this.start();

    if (this.phase === "playing" && millis() >= this.lockUntil) {
      var elapsed = millis() - this.questionStartedAt;
      if (elapsed >= this.timeLimit) {
        this.feedback = "超時未吹哨！扣 1 顆愛心";
        this.feedbackColor = "#e03131";
        this.playWhistle(false);
        this.index += 1;
        this.lockUntil = millis() + 750;
        this.questionStartedAt = this.lockUntil;
        if (typeof GameState.loseLife === "function") GameState.loseLife();
        if (GameState.lives <= 0) {
          this.phase = "lost";
          return;
        }
      }
    }

    if (this.phase === "won" && millis() - this.resultAt >= 1400) {
      this.phase = "idle";
      GameState.scene = "lobby";
      GameState.feedbackMessage = "已獲得「球路印章」！";
      GameState.transition = { startedAt: millis(), duration: 450 };
    }
  },

  drawScoreBoard: function (bx, by, leftScore, rightScore, tagText, tagColor, serveSide) {
    fill("#0d1b2a");
    rect(bx + 188, by + 14, 144, 34);
    stroke(tagColor);
    strokeWeight(2);
    noFill();
    rect(bx + 188, by + 14, 144, 34);
    noStroke();
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(16);
    text(leftScore + "  :  " + rightScore, bx + 260, by + 31);

    fill(tagColor);
    rect(bx + 344, by + 16, 156, 30);
    fill("#ffffff");
    textSize(13);
    text(tagText, bx + 422, by + 31);

    if (serveSide) {
      var blink = Math.sin(millis() * 0.01) > 0;
      fill(blink ? "#ffd43b" : "#6c757d");
      var sx = serveSide === "left" ? bx + 136 : bx + 368;
      rect(sx, by + 56, 16, 16);
    }
  },

  drawSignalBoard: function (cur) {
    var bx = 220, by = 152, bw = 520, bh = 122;
    var elapsed = Math.max(0, millis() - this.questionStartedAt);
    var t = constrain(elapsed / 1200, 0, 1);

    noStroke();
    fill("#0a1226");
    rect(bx + 4, by + 4, bw, bh);
    fill("#143652");
    rect(bx, by, bw, bh);
    stroke("#f4b942");
    strokeWeight(3);
    noFill();
    rect(bx, by, bw, bh);
    noStroke();

    // 燈號徽章
    fill(cur.kind === "fault" || cur.kind === "out" ? "#e03131" : "#12b886");
    rect(bx + 18, by + 16, 152, 30);
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(14);
    text(cur.badge, bx + 94, by + 31);

    // 球桌與球網
    var tableX = bx + 120, tableY = by + 84, tableW = 280;
    var netX = tableX + tableW / 2;
    fill("#2b6cb0");
    rect(tableX, tableY, tableW, 12);
    fill("#e9ecef");
    rect(netX - 2, tableY - 30, 4, 30);

    if (cur.kind === "net") {
      // 擦網：球碰網頂亮火花，再掉進右側桌面
      var ballX = tableX + 12 + t * (tableW - 36);
      var ballY = t < 0.5
        ? lerp(tableY - 22, tableY - 30, t * 2)
        : lerp(tableY - 30, tableY - 6, (t - 0.5) * 2);
      if (t >= 0.42 && t <= 0.65) {
        fill("#ffd43b");
        rect(netX - 14, tableY - 44, 28, 28);
        fill("#ff6b6b");
        rect(netX - 6, tableY - 36, 12, 12);
      }
      fill("#fff3bf");
      rect(ballX - 7, ballY - 7, 14, 14);
    } else if (cur.kind === "deuce") {
      // 10:10 延長：顯示比數與 1 球輪替燈號
      var side = Math.floor(millis() / 650) % 2 === 0 ? "left" : "right";
      this.drawScoreBoard(bx, by, 10, 10, "1球輪替", "#f59f00", side);
      var bxPos = side === "left" ? tableX + 35 + t * 95 : tableX + tableW - 35 - t * 95;
      var byPos = tableY - 12 - Math.sin(t * Math.PI) * 26;
      fill("#ffe066");
      rect(bxPos - 7, byPos - 7, 14, 14);
    } else if (cur.kind === "win") {
      // 11:9 局末：顯示局末比數與得分落點
      this.drawScoreBoard(bx, by, 11, 9, "局末點", "#12b886", null);
      var wx = tableX + 30 + t * (tableW - 55);
      var wy = tableY - 8 - Math.sin(t * Math.PI) * 32;
      fill("#69db7c");
      rect(wx - 7, wy - 7, 14, 14);
    } else if (cur.kind === "fault") {
      // 遮擋違例：發球手掌擋住球並畫紅叉
      var handX = tableX + 36;
      var handY = tableY - 40;
      fill("#f3c69f");
      rect(handX - 18, handY - 14, 36, 28);
      stroke("#ff6b6b");
      strokeWeight(4);
      line(handX - 24, handY - 20, handX + 24, handY + 20);
      line(handX + 24, handY - 20, handX - 24, handY + 20);
      noStroke();
      var fy = handY + constrain(t * 24, 0, 18);
      fill("#ffe066");
      rect(handX - 6, fy - 6, 12, 12);
    } else {
      // OUT 出界：球一路飛出右邊底線外
      var ox = tableX + 30 + t * (tableW + 48);
      var oy = tableY - 16 - Math.sin(t * Math.PI * 0.72) * 38;
      fill("#ff8787");
      rect(ox - 7, oy - 7, 14, 14);
      if (t > 0.75) {
        fill("#e03131");
        rect(tableX + tableW + 8, tableY - 42, 54, 24);
        fill("#ffffff");
        textSize(12);
        text("OUT", tableX + tableW + 35, tableY - 30);
      }
    }
  },

  addBtn: function (label, action, x, y, w, h, bg) {
    this._buttons.push({ label: label, action: action, x: x, y: y, w: w, h: h });
    noStroke();
    fill("#0a1226");
    rect(x + 3, y + 3, w, h);
    fill(bg || "#1f4d86");
    rect(x, y, w, h);
    stroke("#ffffff");
    strokeWeight(2.5);
    noFill();
    rect(x, y, w, h);
    noStroke();
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(16);
    text(label, x + w / 2, y + h / 2);
  },

  draw: function () {
    this._buttons = [];
    noStroke();
    fill("#1d2b4f");
    rect(0, 0, 960, 640);

    fill("#fffdf5");
    rect(120, 74, 720, 502);
    stroke("#16264a");
    strokeWeight(4);
    noFill();
    rect(120, 74, 720, 502);
    noStroke();

    fill("#16264a");
    textAlign(LEFT, CENTER);
    textSize(18);
    text("球路反應室｜達標：" + this.correctCount + " / " + this.targetCorrect, 152, 112);
    textAlign(RIGHT, CENTER);
    text("愛心：" + ("♥".repeat(Math.max(0, GameState.lives || 0)) || "0"), 808, 112);

    var cur = this.scenarios[this.index % this.scenarios.length];
    this.drawSignalBoard(cur);

    // 倒數計時條
    var remain = this.phase === "playing" && millis() >= this.lockUntil
      ? constrain(1 - (millis() - this.questionStartedAt) / this.timeLimit, 0, 1)
      : 1;
    fill("#dbe4ee");
    rect(220, 290, 520, 14);
    fill(remain > 0.35 ? "#12b886" : "#e03131");
    rect(220, 290, 520 * remain, 14);

    fill("#16264a");
    textAlign(CENTER, CENTER);
    textSize(20);
    text(cur.situation, 160, 320, 640, 56);

    for (var i = 0; i < cur.options.length; i += 1) {
      this.addBtn(cur.options[i], "ref-opt-" + i, 210, 392 + i * 52, 540, 44, "#2c5fa3");
    }

    if (this.feedback && millis() < this.lockUntil + 300) {
      fill(this.feedbackColor);
      textSize(16);
      text(this.feedback, 480, 554);
    }

    if (this.phase === "won") {
      fill("#fffdf5");
      rect(240, 220, 480, 160);
      stroke("#16264a");
      strokeWeight(4);
      noFill();
      rect(240, 220, 480, 160);
      noStroke();
      fill("#12b886");
      textSize(30);
      text("獲得球路印章！", 480, 298);
    }
  }
};