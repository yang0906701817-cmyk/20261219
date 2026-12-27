var EnergyHall = {
  targetCount: 10,
  phase: "idle",
  basketX: 480,
  basketY: 536,
  basketW: 120,
  caught: 0,
  items: [],
  spawnTimer: 0,
  popups: [],
  flashColor: null,
  flashAlpha: 0,
  resultAt: 0,
  _buttons: [],
  _audioCtx: null,

  healthyDefs: [
    { kind: "healthy", id: "lettuce", label: "生菜" },
    { kind: "healthy", id: "banana", label: "香蕉" },
    { kind: "healthy", id: "apple", label: "蘋果" },
    { kind: "healthy", id: "strawberry", label: "草莓" },
    { kind: "healthy", id: "carrot", label: "胡蘿蔔" },
    { kind: "healthy", id: "milk", label: "牛奶" },
    { kind: "healthy", id: "pineapple", label: "鳳梨" }
  ],

  junkDefs: [
    { kind: "junk", id: "drumstick", label: "炸雞" },
    { kind: "junk", id: "cola", label: "可樂" },
    { kind: "junk", id: "fries", label: "薯條" },
    { kind: "junk", id: "pizza", label: "披薩" },
    { kind: "junk", id: "burger", label: "漢堡" }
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

  playErrorSfx: function () {
    if (typeof Feedback !== "undefined" && typeof Feedback.trigger === "function") {
      Feedback.trigger("wrong");
      return;
    }
    var ctx = this.getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.setValueAtTime(190, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  },

  playExplosionSfx: function () {
    var ctx = this.getAudioCtx();
    if (!ctx) return;
    var now = ctx.currentTime;

    // 低頻轟鳴
    var osc = ctx.createOscillator();
    var oscGain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.42);
    oscGain.gain.setValueAtTime(0.28, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    // 爆破白噪音
    var bufferSize = Math.floor(ctx.sampleRate * 0.36);
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    var noise = ctx.createBufferSource();
    noise.buffer = buffer;
    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.35);
    var nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.37);
  },

  isActive: function () {
    return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 1;
  },

  start: function () {
    this.phase = "playing";
    this.basketX = 480;
    this.caught = 0;
    this.items = [];
    this.popups = [];
    this.spawnTimer = 260;
    this.flashColor = null;
    this.flashAlpha = 0;
    this.resultAt = 0;
    this._buttons = [];
  },

  handleKeyPressed: function (key, keyCode) {
    if (!this.isActive() || this.phase !== "playing") return false;
    if (keyCode === LEFT_ARROW || keyCode === 65) {
      this.basketX = Math.max(115, this.basketX - 38);
      return true;
    }
    if (keyCode === RIGHT_ARROW || keyCode === 68) {
      this.basketX = Math.min(845, this.basketX + 38);
      return true;
    }
    return false;
  },

  handleClick: function (x, y) {
    if (!this.isActive()) return false;
    this.getAudioCtx();
    for (var i = this._buttons.length - 1; i >= 0; i -= 1) {
      var b = this._buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.action === "energy-retry") this.start();
        else if (b.action === "back-to-lobby" && typeof GameState !== "undefined") {
          GameState.handleAction("back-to-lobby");
        }
        return true;
      }
    }
    if (this.phase === "playing") {
      this.basketX = constrain(x, 115, 845);
      return true;
    }
    return false;
  },

  pickSpawnDef: function () {
    var r = random();
    if (r < 0.56) {
      return this.healthyDefs[Math.floor(random(this.healthyDefs.length))];
    }
    if (r < 0.82) {
      return this.junkDefs[Math.floor(random(this.junkDefs.length))];
    }
    return { kind: "bomb", id: "bomb", label: "炸彈" };
  },

  update: function () {
    if (!this.isActive()) return;
    if (this.phase === "idle") this.start();
    var dt = Math.min(deltaTime || 16, 50);
    var sec = dt / 1000;
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.45);

    if (this.phase === "playing") {
      if (typeof keyIsDown === "function") {
        if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) this.basketX -= 420 * sec;
        if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) this.basketX += 420 * sec;
      }
      if (typeof mouseIsPressed !== "undefined" && mouseIsPressed && mouseY > 110) {
        var scaleFactor = min(width / 960, height / 640);
        var offsetX = (width - 960 * scaleFactor) / 2;
        var vx = (mouseX - offsetX) / scaleFactor;
        this.basketX = lerp(this.basketX, constrain(vx, 115, 845), 0.25);
      }
      this.basketX = constrain(this.basketX, 115, 845);

      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        var def = this.pickSpawnDef();
        this.items.push({
          x: random(135, 825),
          y: 96,
          vy: random(185, 285),
          kind: def.kind,
          id: def.id,
          label: def.label,
          wobble: random(0, TWO_PI)
        });
        this.spawnTimer = random(430, 740);
      }

      for (var i = this.items.length - 1; i >= 0; i -= 1) {
        var it = this.items[i];
        it.y += it.vy * sec;
        it.wobble += sec * 4.5;
        var hitX = Math.abs(it.x - this.basketX) < this.basketW * 0.48 + 14;
        var hitY = it.y >= this.basketY - 12 && it.y <= this.basketY + 34;
        if (hitX && hitY) {
          this.items.splice(i, 1);
          if (it.kind === "healthy") {
            this.caught += 1;
            this.popups.push({ x: it.x, y: this.basketY - 34, text: "+1 " + it.label, color: "#69db7c", life: 38 });
            if (typeof Feedback !== "undefined" && Feedback.tone) Feedback.tone(820, 0.05, 0.08);
            if (this.caught >= this.targetCount) {
              this.winGame();
              return;
            }
          } else if (it.kind === "bomb") {
            this.flashColor = "#e03131";
            this.flashAlpha = 140;
            this.popups.push({ x: it.x, y: this.basketY - 34, text: "碰！爆炸扣心！", color: "#ff6b6b", life: 45 });
            this.playExplosionSfx();
            if (typeof GameState.loseLife === "function") GameState.loseLife();
            if (GameState.lives <= 0) {
              this.phase = "lost";
              this.resultAt = millis();
              return;
            }
          } else {
            this.flashColor = "#f08c00";
            this.flashAlpha = 90;
            this.popups.push({ x: it.x, y: this.basketY - 34, text: "垃圾食物扣心！", color: "#ffd43b", life: 42 });
            this.playErrorSfx();
            if (typeof GameState.loseLife === "function") GameState.loseLife();
            if (GameState.lives <= 0) {
              this.phase = "lost";
              this.resultAt = millis();
              return;
            }
          }
        } else if (it.y > 630) {
          this.items.splice(i, 1);
        }
      }
    } else if (this.phase === "won" && millis() - this.resultAt >= 1400) {
      this.returnToLobby();
    }

    for (var p = this.popups.length - 1; p >= 0; p -= 1) {
      this.popups[p].y -= 0.9;
      this.popups[p].life -= 1;
      if (this.popups[p].life <= 0) this.popups.splice(p, 1);
    }
  },

  winGame: function () {
    this.phase = "won";
    this.resultAt = millis();
    if (Array.isArray(GameState.stamps)) GameState.stamps[1] = true;
    if (typeof GameState.completeHall === "function") GameState.completeHall(1);
    if (typeof Feedback !== "undefined" && Feedback.trigger) Feedback.trigger("celebrate");
  },

  returnToLobby: function () {
    this.phase = "idle";
    if (typeof GameState !== "undefined") {
      GameState.scene = "lobby";
      GameState.feedbackMessage = "已獲得「補給印章」！";
      GameState.transition = { startedAt: millis(), duration: 450 };
    }
  },

  px: function (ox, oy, x, y, w, h, col) {
    fill(col);
    rect(ox + x, oy + y, w, h);
  },

  drawPixelItem: function (it) {
    var ox = it.x - 24;
    var oy = it.y - 24;
    var outline = "#3b231d";
    noStroke();

    if (it.id === "lettuce") {
      this.px(ox, oy, 6, 10, 36, 26, outline);
      this.px(ox, oy, 10, 6, 28, 34, "#5fa34e");
      this.px(ox, oy, 14, 12, 18, 22, "#95d16f");
      this.px(ox, oy, 18, 16, 10, 12, "#d8f5a2");
    } else if (it.id === "banana") {
      this.px(ox, oy, 28, 4, 8, 8, outline);
      this.px(ox, oy, 12, 12, 24, 24, outline);
      this.px(ox, oy, 6, 26, 26, 12, outline);
      this.px(ox, oy, 28, 6, 6, 6, "#8c5a2b");
      this.px(ox, oy, 16, 14, 16, 18, "#ffd43b");
      this.px(ox, oy, 9, 28, 20, 8, "#ffe066");
    } else if (it.id === "apple") {
      this.px(ox, oy, 22, 4, 6, 8, "#7c4a2d");
      this.px(ox, oy, 28, 6, 10, 8, "#51cf66");
      this.px(ox, oy, 8, 12, 32, 30, outline);
      this.px(ox, oy, 12, 15, 24, 24, "#e8594f");
      this.px(ox, oy, 15, 18, 6, 10, "#ff9aa2");
    } else if (it.id === "strawberry") {
      this.px(ox, oy, 12, 6, 24, 8, "#40916c");
      this.px(ox, oy, 10, 14, 28, 22, outline);
      this.px(ox, oy, 16, 36, 16, 8, outline);
      this.px(ox, oy, 13, 16, 22, 18, "#f05252");
      this.px(ox, oy, 19, 34, 10, 8, "#e03131");
      this.px(ox, oy, 17, 20, 4, 4, "#ffe066");
      this.px(ox, oy, 27, 22, 4, 4, "#ffe066");
      this.px(ox, oy, 22, 30, 4, 4, "#ffe066");
    } else if (it.id === "carrot") {
      this.px(ox, oy, 28, 2, 14, 12, "#40916c");
      this.px(ox, oy, 22, 12, 18, 12, outline);
      this.px(ox, oy, 14, 22, 16, 14, outline);
      this.px(ox, oy, 8, 32, 12, 12, outline);
      this.px(ox, oy, 24, 14, 14, 10, "#f78328");
      this.px(ox, oy, 16, 24, 12, 10, "#f78328");
      this.px(ox, oy, 10, 34, 8, 8, "#ffa94d");
    } else if (it.id === "milk") {
      this.px(ox, oy, 10, 4, 28, 40, outline);
      this.px(ox, oy, 13, 7, 22, 34, "#e7f5ff");
      this.px(ox, oy, 13, 14, 22, 14, "#74c0fc");
      this.px(ox, oy, 19, 28, 10, 10, "#3b231d");
      this.px(ox, oy, 21, 30, 6, 6, "#ffffff");
    } else if (it.id === "pineapple") {
      this.px(ox, oy, 14, 2, 20, 14, "#40916c");
      this.px(ox, oy, 10, 16, 28, 28, outline);
      this.px(ox, oy, 13, 19, 22, 22, "#f4b942");
      this.px(ox, oy, 17, 23, 6, 6, "#d9822b");
      this.px(ox, oy, 25, 29, 6, 6, "#d9822b");
    } else if (it.id === "drumstick") {
      this.px(ox, oy, 4, 30, 14, 12, "#f1f3f5");
      this.px(ox, oy, 14, 10, 28, 26, outline);
      this.px(ox, oy, 17, 13, 22, 20, "#c87d4b");
      this.px(ox, oy, 21, 16, 10, 8, "#e59f6b");
    } else if (it.id === "cola") {
      this.px(ox, oy, 12, 6, 24, 36, outline);
      this.px(ox, oy, 15, 9, 18, 30, "#e03131");
      this.px(ox, oy, 15, 9, 18, 6, "#ced4da");
      this.px(ox, oy, 15, 22, 18, 8, "#ffffff");
    } else if (it.id === "fries") {
      this.px(ox, oy, 14, 6, 6, 18, "#ffd43b");
      this.px(ox, oy, 22, 4, 6, 20, "#ffe066");
      this.px(ox, oy, 30, 8, 6, 16, "#ffd43b");
      this.px(ox, oy, 10, 20, 28, 22, outline);
      this.px(ox, oy, 13, 23, 22, 16, "#e03131");
      this.px(ox, oy, 21, 27, 6, 6, "#ffd43b");
    } else if (it.id === "pizza") {
      this.px(ox, oy, 6, 10, 38, 12, "#d99b66");
      this.px(ox, oy, 10, 20, 28, 14, "#ffd43b");
      this.px(ox, oy, 18, 34, 12, 10, "#ffd43b");
      this.px(ox, oy, 16, 22, 6, 6, "#e03131");
      this.px(ox, oy, 28, 24, 6, 6, "#e03131");
    } else if (it.id === "burger") {
      this.px(ox, oy, 8, 10, 32, 12, "#e09f5a");
      this.px(ox, oy, 6, 22, 36, 6, "#51cf66");
      this.px(ox, oy, 8, 28, 32, 8, "#8c4a27");
      this.px(ox, oy, 8, 36, 32, 8, "#d9914b");
    } else {
      // 炸彈 + 像素火花
      this.px(ox, oy, 32, 4, 12, 12, "#ffd43b");
      this.px(ox, oy, 28, 8, 6, 10, "#adb5bd");
      this.px(ox, oy, 8, 16, 30, 28, outline);
      this.px(ox, oy, 11, 19, 24, 22, "#3b3f4a");
      this.px(ox, oy, 15, 22, 6, 8, "#868e96");
    }
  },

  drawBasket: function () {
    var x = this.basketX - this.basketW / 2;
    var y = this.basketY;
    var w = this.basketW;
    var h = 56;
    var outline = "#3b231d";

    noStroke();
    rect(x + 24, y - 24, w - 48, 8);
    rect(x + 24, y - 24, 8, 24);
    rect(x + w - 32, y - 24, 8, 24);
    fill("#c98a52");
    rect(x + 32, y - 16, w - 64, 16);

    fill(outline);
    rect(x - 4, y - 4, w + 8, h + 8);
    fill("#c98a52");
    rect(x, y, w, h);
    fill("#a66938");
    for (var rx = x + 12; rx < x + w - 12; rx += 22) {
      rect(rx, y + 4, 10, h - 8);
    }
    fill("#fa5252");
    rect(x + 36, y + 14, 48, 42);
    fill("#fff5f5");
    rect(x + 48, y + 14, 12, 42);
    rect(x + 72, y + 14, 12, 42);
    rect(x + 36, y + 26, 48, 10);

    stroke(outline);
    strokeWeight(4);
    noFill();
    rect(x, y, w, h);
    noStroke();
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
    textSize(15);
    text(label, x + w / 2, y + h / 2);
  },

  draw: function () {
    this._buttons = [];
    noStroke();
    fill("#faf4e8");
    rect(0, 0, 960, 640);
    fill("#f1e7d5");
    for (var x = 0; x < 960; x += 48) rect(x, 0, 24, 640);

    fill("#fffdf5");
    rect(180, 16, 600, 52);
    stroke("#3b231d");
    strokeWeight(3);
    noFill();
    rect(180, 16, 600, 52);
    noStroke();
    fill("#3b231d");
    textAlign(LEFT, CENTER);
    textSize(16);
    text("體能補給站｜健康食物 " + this.caught + " / " + this.targetCount, 200, 42);
    textAlign(RIGHT, CENTER);
    text("愛心：" + ("♥".repeat(Math.max(0, GameState.lives || 0)) || "0"), 760, 42);

    for (var i = 0; i < this.items.length; i += 1) {
      this.drawPixelItem(this.items[i]);
    }

    this.drawBasket();

    for (var p = 0; p < this.popups.length; p += 1) {
      var pop = this.popups[p];
      fill(pop.color);
      textAlign(CENTER, CENTER);
      textSize(18);
      text(pop.text, pop.x, pop.y);
    }

    if (this.flashAlpha > 0 && this.flashColor) {
      fill(red(this.flashColor), green(this.flashColor), blue(this.flashColor), this.flashAlpha);
      rect(0, 0, 960, 640);
    }

    if (this.phase === "won") {
      fill("#fffdf5");
      rect(240, 210, 480, 180);
      stroke("#3b231d");
      strokeWeight(4);
      noFill();
      rect(240, 210, 480, 180);
      noStroke();
      fill("#2f9e44");
      textAlign(CENTER, CENTER);
      textSize(30);
      text("獲得補給印章！", 480, 275);
      fill("#3b231d");
      textSize(17);
      text("正在平滑返回島嶼...", 480, 330);
    }
  }
};