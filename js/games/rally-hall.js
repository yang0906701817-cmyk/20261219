// 第 5 關：實戰對打室（高強度來回廝殺 AI + 拖曳揮拍殺球 + 圓形球拍 + 暫停選單）
var RallyHall = {
  winScore: 11,
  phase: "menu", // "menu" | "ready" | "playing" | "paused" | "won" | "lost"
  prevPhase: "ready",
  difficulty: "normal", // "easy" | "normal" | "hard" | "expert"
  difficulties: {
    easy:   { label: "簡單", aiSpeed: 0.10, aiSaveBase: 0.72, aiReach: 82,  baseFlight: 0.96, minFlight: 0.62, angleSpread: 0.52, aiSmashChance: 0.06, smartAim: 0.20, smashPenalty: 0.28, rallyDecay: 0.030 },
    normal: { label: "普通", aiSpeed: 0.18, aiSaveBase: 0.88, aiReach: 102, baseFlight: 0.82, minFlight: 0.48, angleSpread: 0.70, aiSmashChance: 0.18, smartAim: 0.48, smashPenalty: 0.20, rallyDecay: 0.018 },
    hard:   { label: "困難", aiSpeed: 0.36, aiSaveBase: 1.00, aiReach: 145, baseFlight: 0.64, minFlight: 0.34, angleSpread: 0.86, aiSmashChance: 0.42, smartAim: 0.80, smashPenalty: 0.12, rallyDecay: 0.008 },
    expert: { label: "專家", aiSpeed: 0.54, aiSaveBase: 1.00, aiReach: 175, baseFlight: 0.52, minFlight: 0.28, angleSpread: 0.94, aiSmashChance: 0.62, smartAim: 0.95, smashPenalty: 0.05, rallyDecay: 0.004 }
  },

  playerScore: 0,
  aiScore: 0,
  livesAtStart: 3,
  hits: 0,
  misses: 0,
  rallyCount: 0,

  paddleX: 480,
  paddleY: 515,
  targetPaddleX: 480,
  targetPaddleY: 515,
  _prevPaddleX: 480,
  _prevPaddleY: 515,
  paddleVx: 0,
  paddleVy: 0,
  paddleSwing: 0,
  dragging: false,
  dragStartY: 515,
  _hasPointerInput: false,

  ball: null,
  serveDelay: 0,
  server: "player",
  flash: 0,
  shake: 0,
  resultText: "",
  resultAt: 0,
  trail: [],
  ripples: [],
  confetti: [],
  hitPopups: [],
  dust: [],
  bannerText: "",
  bannerUntil: 0,
  _audioCtx: null,

  table: {
    topY: 196,
    bottomY: 512,
    topHalf: 168,
    bottomHalf: 276,
    netY: 344
  },
  paddle: { radius: 34, hitHalfW: 68 },
  robot: { x: 480, y: 158, aimX: 480, prevX: 480, swing: 0, walkPhase: 0 },

  uiRects: {
    pauseBtn: { x: 886, y: 18, w: 46, h: 42 },
    diffBtns: [
      { key: "easy",   x: 318, y: 276, w: 76, h: 36 },
      { key: "normal", x: 400, y: 276, w: 76, h: 36 },
      { key: "hard",   x: 482, y: 276, w: 76, h: 36 },
      { key: "expert", x: 564, y: 276, w: 76, h: 36 }
    ],
    startBtn:      { x: 332, y: 330, w: 296, h: 46 },
    resumeBtn:     { x: 340, y: 282, w: 280, h: 46 },
    restartBtn:    { x: 340, y: 342, w: 132, h: 40 },
    lobbyBtn:      { x: 488, y: 342, w: 132, h: 40 },
    changeDiffBtn: { x: 400, y: 396, w: 160, h: 32 }
  },

  isActive: function () {
    return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 4;
  },

  getDiff: function () {
    return this.difficulties[this.difficulty] || this.difficulties.normal;
  },

  isDeuce: function () {
    return this.playerScore >= 10 && this.aiScore >= 10;
  },

  hitRect: function (x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  },

  ensureAudio: function () {
    if (typeof window === "undefined") return null;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this._audioCtx) this._audioCtx = new AudioCtx();
    if (this._audioCtx.state === "suspended") {
      this._audioCtx.resume().catch(function () {});
    }
    return this._audioCtx;
  },

  playBounceSound: function () {
    var ctx = this.ensureAudio();
    if (ctx) {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.05);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.06);
    }
  },

  playHitSound: function (pitchBoost) {
    var ctx = this.ensureAudio();
    var base = 740 + Math.min(pitchBoost || 0, 10) * 36;
    if (ctx) {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.5, now + 0.065);
      gain.gain.setValueAtTime(0.19, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.075);
    }
  },

  playScoreSound: function (isPlayer) {
    var ctx = this.ensureAudio();
    if (ctx) {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = isPlayer ? "triangle" : "sawtooth";
      if (isPlayer) {
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.setValueAtTime(990, now + 0.08);
      } else {
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.18);
      }
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.22);
    }
  },

  start: function () {
    this.livesAtStart = typeof GameState.lives === "number" ? GameState.lives : 3;
    this.resetMatchState();
    this.phase = "menu";
  },

  beginMatch: function () {
    this.resetMatchState();
    this.phase = "ready";
    this.setBanner(this.getDiff().label + "模式 · 點擊發球，拖曳或上推滑鼠殺球！", 1500);
  },

  resetMatchState: function () {
    this.playerScore = 0;
    this.aiScore = 0;
    this.hits = 0;
    this.misses = 0;
    this.rallyCount = 0;
    this.server = "player";
    this.paddleX = 480;
    this.paddleY = 515;
    this.targetPaddleX = 480;
    this.targetPaddleY = 515;
    this._prevPaddleX = 480;
    this._prevPaddleY = 515;
    this.paddleVx = 0;
    this.paddleVy = 0;
    this.paddleSwing = 0;
    this.dragging = false;
    this._hasPointerInput = false;
    this.ball = null;
    this.serveDelay = 620;
    this.flash = 0;
    this.shake = 0;
    this.resultText = "";
    this.resultAt = 0;
    this.trail = [];
    this.ripples = [];
    this.confetti = [];
    this.hitPopups = [];
    this.dust = [];
    this.robot.aimX = 480;
    this.robot.prevX = 480;
    this.robot.swing = 0;
    this.robot.walkPhase = 0;
  },

  togglePause: function () {
    if (this.phase === "playing" || this.phase === "ready") {
      this.prevPhase = this.phase;
      this.phase = "paused";
    } else if (this.phase === "paused") {
      this.phase = this.prevPhase || "ready";
    }
  },

  setBanner: function (text, ms) {
    this.bannerText = text;
    this.bannerUntil = millis() + (ms || 1100);
  },

  pointerDown: function (x, y) {
    if (!this.isActive()) return false;
    this.ensureAudio();

    if (this.phase === "menu") {
      for (var i = 0; i < this.uiRects.diffBtns.length; i += 1) {
        var b = this.uiRects.diffBtns[i];
        if (this.hitRect(x, y, b)) {
          this.difficulty = b.key;
          this.playBounceSound();
          return true;
        }
      }
      if (this.hitRect(x, y, this.uiRects.startBtn)) {
        this.playHitSound(2);
        this.beginMatch();
        return true;
      }
      return true;
    }

    if (this.phase === "paused") {
      if (this.hitRect(x, y, this.uiRects.resumeBtn) || this.hitRect(x, y, this.uiRects.pauseBtn)) {
        this.togglePause();
        return true;
      }
      if (this.hitRect(x, y, this.uiRects.restartBtn)) {
        this.beginMatch();
        return true;
      }
      if (this.hitRect(x, y, this.uiRects.lobbyBtn)) {
        this.returnToLobby(false);
        return true;
      }
      if (this.hitRect(x, y, this.uiRects.changeDiffBtn)) {
        this.phase = "menu";
        return true;
      }
      return true;
    }

    if ((this.phase === "ready" || this.phase === "playing") && this.hitRect(x, y, this.uiRects.pauseBtn)) {
      this.togglePause();
      return true;
    }

    if (this.phase === "won" || this.phase === "lost" || this.phase === "idle") return false;

    this.dragging = true;
    this.dragStartY = y;
    this._hasPointerInput = true;
    this.setPaddleTarget(x, y);
    if (this.phase === "ready" && this.server === "player") {
      this.launchBall(false);
    }
    return true;
  },

  pointerMove: function (x, y) {
    if (!this.isActive()) return;
    if (this.phase === "ready" || this.phase === "playing") {
      this._hasPointerInput = true;
      this.setPaddleTarget(x, y);
    }
  },

  pointerUp: function () {
    this.dragging = false;
  },

  setPaddleTarget: function (x, y) {
    var minX = 480 - this.table.bottomHalf - 34;
    var maxX = 480 + this.table.bottomHalf + 34;
    this.targetPaddleX = constrain(x, minX, maxX);
    if (typeof y === "number") {
      this.targetPaddleY = constrain(y, 444, 572);
    }
  },

  update: function () {
    if (!this.isActive()) return;

    // 將 p5 實際畫布像素座標 (mouseX, mouseY) 換算回 960x640 遊戲邏輯座標
    if ((this.phase === "ready" || this.phase === "playing") && typeof mouseX === "number" && typeof mouseY === "number") {
      if (mouseX !== 0 || mouseY !== 0 || this._hasPointerInput) {
        var logicalX = (typeof width === "number" && width > 0) ? (mouseX * 960 / width) : mouseX;
        var logicalY = (typeof height === "number" && height > 0) ? (mouseY * 640 / height) : mouseY;
        this.setPaddleTarget(logicalX, logicalY);
      }
    }

    if (this.phase === "menu" || this.phase === "paused") return;

    var dt = Math.min(deltaTime || 16, 40);

    // 1:1 即時跟手移動，消除拖曳延遲與卡頓感
    this.paddleX = this.targetPaddleX;
    this.paddleY = this.targetPaddleY;

    var instVx = (this.paddleX - this._prevPaddleX) / Math.max(dt, 1);
    var instVy = (this.paddleY - this._prevPaddleY) / Math.max(dt, 1);
    this.paddleVx = lerp(this.paddleVx, instVx, 0.55);
    this.paddleVy = lerp(this.paddleVy, instVy, 0.55);
    this._prevPaddleX = this.paddleX;
    this._prevPaddleY = this.paddleY;

    // 若持續按住滑鼠且向下拉回，自動更新起點方便下一拍上推殺球
    if (this.dragging && this.paddleY > this.dragStartY) {
      this.dragStartY = this.paddleY;
    }

    this.flash = Math.max(0, this.flash - dt / 240);
    this.shake = Math.max(0, this.shake - dt / 24);
    this.paddleSwing = Math.max(0, this.paddleSwing - dt / 150);
    this.robot.swing = Math.max(0, this.robot.swing - dt / 150);

    if (this.phase === "ready") {
      if (this.server === "ai") {
        this.serveDelay -= dt;
        if (this.serveDelay <= 0) this.launchBall(false);
      }
    } else if (this.phase === "playing" && this.ball) {
      this.updateBall(dt);
    } else if (this.phase === "won") {
      if (millis() - this.resultAt >= 1500) this.returnToLobby(true);
    }

    // AI 動態跟球與積極預判回位
    var diff = this.getDiff();
    var targetX = 480;
    if (this.ball && this.ball.direction === "toAi") {
      targetX = this.ball.targetX;
    } else if (this.ball) {
      targetX = lerp(480, this.ballXAt(this.ball.t), 0.5);
    } else {
      targetX = lerp(480, this.paddleX, 0.3);
    }
    var minAiX = 480 - this.table.topHalf - 16;
    var maxAiX = 480 + this.table.topHalf + 16;
    targetX = constrain(targetX, minAiX, maxAiX);

    this.robot.prevX = this.robot.aimX;
    this.robot.aimX = lerp(this.robot.aimX, targetX, diff.aiSpeed);
    var aiMove = Math.abs(this.robot.aimX - this.robot.prevX);
    if (aiMove > 0.2) this.robot.walkPhase += dt * 0.018 * Math.min(aiMove, 6);

    this.updateEffects(dt);
  },

  returnToLobby: function (won) {
    this.phase = "idle";
    this.ball = null;
    if (typeof GameState !== "undefined") {
      GameState.scene = "lobby";
      if (won) GameState.feedbackMessage = "第 5 關挑戰成功！已獲得「實戰印章」。";
      if (typeof GameState.sync === "function") GameState.sync();
    }
  },

  launchBall: function (isSmash) {
    this.rallyCount = 0;
    var diff = this.getDiff();
    var startNorm = this.server === "ai" ? random(-0.22, 0.22) : constrain((this.paddleX - 480) / this.table.bottomHalf, -0.75, 0.75);
    var targetNorm = random(-diff.angleSpread * 0.8, diff.angleSpread * 0.8);
    this.ball = {
      direction: this.server === "ai" ? "toPlayer" : "toAi",
      t: 0,
      flight: isSmash ? diff.baseFlight * 0.72 : diff.baseFlight,
      startX: 480 + startNorm * (this.server === "ai" ? this.table.topHalf : this.table.bottomHalf),
      targetX: 480 + targetNorm * (this.server === "ai" ? this.table.bottomHalf : this.table.topHalf),
      bounced: false,
      hit: false,
      isSmash: !!isSmash
    };
    this.phase = "playing";
    if (this.ball.direction === "toAi") {
      this.paddleSwing = 1;
      this.playHitSound(isSmash ? 6 : 0);
    } else {
      this.robot.swing = 1;
      this.playBounceSound();
    }
  },

  updateBall: function (dt) {
    var b = this.ball;
    b.t += dt / (b.flight * 1000);
    var k = Math.min(1, b.t);

    if (k > 0.54 && !b.bounced) {
      b.bounced = true;
      this.playBounceSound();
      var bx = this.ballXAt(k), by = this.ballSurfaceYAt(k);
      this.ripples.push({ x: bx, y: by, r: 6, life: 22 });
      this.spawnDust(bx, by);
    }

    var x = this.ballXAt(k), y = this.ballYAt(k);
    this.trail.push({ x: x, y: y, life: 12, smash: b.isSmash });
    if (this.trail.length > 16) this.trail.shift();

    if (b.direction === "toPlayer" && !b.hit && b.t >= 0.88 && this.paddleVy < -0.25) {
      if (Math.abs(x - this.paddleX) <= this.paddle.hitHalfW && Math.abs(y - this.paddleY) <= 56) {
        b.hit = true;
        this.resolvePlayerHit(x, true);
        return;
      }
    }

    if (b.t >= 1 && !b.hit) {
      b.hit = true;
      if (b.direction === "toPlayer") this.resolvePlayerHit(x, false);
      else this.resolveAiReturn(x);
    }
  },

  ballXAt: function (t) {
    return lerp(this.ball.startX, this.ball.targetX, Math.min(1, t));
  },

  ballSurfaceYAt: function (t) {
    var k = Math.min(1, t);
    if (this.ball.direction === "toPlayer") return lerp(this.table.topY + 14, this.table.bottomY + 6, k);
    return lerp(this.table.bottomY + 6, this.table.topY + 14, k);
  },

  ballYAt: function (t) {
    var k = Math.min(1, t);
    var surfaceY = this.ballSurfaceYAt(k);
    var lift = Math.sin(k * Math.PI) * (this.ball.isSmash ? 24 : 34);
    if (k > 0.54) {
      var k2 = (k - 0.54) / 0.46;
      lift = Math.sin(k2 * Math.PI) * (this.ball.isSmash ? 14 : 18);
    }
    return surfaceY - lift;
  },

  resolvePlayerHit: function (ballX, earlySwing) {
    var diff = this.getDiff();
    if (Math.abs(ballX - this.paddleX) <= this.paddle.hitHalfW) {
      this.hits += 1;
      this.rallyCount += 1;
      this.flash = 0.65;
      this.paddleSwing = 1;

      var pulledUp = this.dragging && (this.dragStartY - this.paddleY > 22);
      var isSmash = earlySwing || pulledUp || this.paddleVy < -0.22;
      this.playHitSound(this.rallyCount + (isSmash ? 6 : 0));

      if (isSmash) {
        this.shake = 5;
        this.hitPopups.push({ text: "⚡ 殺球！", x: ballX, y: this.paddleY - 48, life: 24, color: "#f59e0b", pill: false });
      }
      this.spawnSparks(ballX, this.paddleY - 12);

      var hitOffset = constrain((ballX - this.paddleX) / this.paddle.hitHalfW, -1, 1);
      var swipeAim = constrain(this.paddleVx * 1.4, -0.65, 0.65);
      var tableOffset = (this.paddleX - 480) / this.table.bottomHalf;
      var aiTargetNorm = constrain(-tableOffset * 0.45 + hitOffset * 0.45 + swipeAim + random(-0.14, 0.14), -0.92, 0.92);
      var aiTargetX = 480 + aiTargetNorm * this.table.topHalf;

      var speedMult = isSmash ? 0.68 : 0.90;
      var nextFlight = Math.max(diff.minFlight * (isSmash ? 0.86 : 1), diff.baseFlight * speedMult - Math.min(this.rallyCount, 8) * 0.028);

      this.ball = {
        direction: "toAi",
        t: 0,
        flight: nextFlight,
        startX: ballX,
        targetX: aiTargetX,
        bounced: false,
        hit: false,
        isSmash: isSmash
      };
    } else {
      this.ball = null;
      this.scoreAi(ballX);
    }
  },

  resolveAiReturn: function (ballX) {
    var diff = this.getDiff();
    var dist = Math.abs(this.robot.aimX - ballX);
    var isCornerShot = Math.abs(ballX - 480) > this.table.topHalf * 0.72;
    var isSmash = !!(this.ball && this.ball.isSmash);

    var aiSaves = false;
    if (this.difficulty === "hard" || this.difficulty === "expert") {
      if (dist <= diff.aiReach) {
        if (!isSmash) {
          aiSaves = true;
        } else {
          var penalty = isCornerShot ? diff.smashPenalty * 1.8 : diff.smashPenalty;
          var saveChance = Math.max(0.55, diff.aiSaveBase - penalty - Math.max(0, this.rallyCount - 3) * diff.rallyDecay);
          aiSaves = random() < saveChance;
        }
      }
    } else {
      var smashPen = isSmash ? diff.smashPenalty : 0;
      var chance = Math.max(0.28, diff.aiSaveBase - this.rallyCount * diff.rallyDecay - smashPen);
      aiSaves = dist <= diff.aiReach && random() < chance;
    }

    if (aiSaves) {
      this.rallyCount += 1;
      this.robot.swing = 1;
      var aiSmash = random() < diff.aiSmashChance;
      this.playHitSound(this.rallyCount + (aiSmash ? 5 : 0));

      var playerSide = (this.paddleX - 480) / this.table.bottomHalf;
      var smartTarget = constrain(-playerSide * diff.angleSpread + random(-0.22, 0.22), -diff.angleSpread, diff.angleSpread);
      var randomTarget = random(-diff.angleSpread, diff.angleSpread);
      var playerTargetNorm = random() < diff.smartAim ? smartTarget : randomTarget;
      var playerTargetX = 480 + playerTargetNorm * this.table.bottomHalf;

      var nextFlight = Math.max(diff.minFlight, (aiSmash ? diff.baseFlight * 0.72 : diff.baseFlight * 0.92) - Math.min(this.rallyCount, 10) * 0.028);
      if (aiSmash) {
        this.hitPopups.push({ text: "AI 殺球！", x: ballX, y: this.table.topY + 26, life: 22, color: "#ef4444", pill: false });
      }

      this.ball = {
        direction: "toPlayer",
        t: 0,
        flight: nextFlight,
        startX: ballX,
        targetX: playerTargetX,
        bounced: false,
        hit: false,
        isSmash: aiSmash
      };
    } else {
      this.ball = null;
      this.scorePlayer(ballX);
    }
  },

  rotateServerIfNeeded: function () {
    var total = this.playerScore + this.aiScore;
    var step = this.isDeuce() ? 1 : 2;
    if (total > 0 && total % step === 0) {
      this.server = this.server === "player" ? "ai" : "player";
    }
  },

  scorePlayer: function (x) {
    this.playerScore += 1;
    this.flash = 0.6;
    this.playScoreSound(true);
    this.hitPopups.push({ text: "得分 +1", x: constrain(x, 300, 660), y: this.table.topY + 42, life: 40, color: "#16a34a", pill: true });
    this.spawnSparks(x, this.table.topY + 24);
    this.rotateServerIfNeeded();

    if (this.playerScore >= this.winScore && this.playerScore - this.aiScore >= 2) {
      this.winGame();
    } else {
      this.phase = "ready";
      this.serveDelay = 720;
    }
  },

  scoreAi: function (ballX) {
    this.aiScore += 1;
    this.misses += 1;
    this.shake = 10;
    this.playScoreSound(false);
    this.hitPopups.push({ text: "漏接", x: constrain(ballX, 240, 720), y: this.table.bottomY - 22, life: 40, color: "#334155", pill: true });
    this.rotateServerIfNeeded();

    if (this.aiScore >= this.winScore && this.aiScore - this.playerScore >= 2) {
      this.loseGame();
    } else {
      this.phase = "ready";
      this.serveDelay = 820;
    }
  },

  spawnSparks: function (x, y) {
    for (var i = 0; i < 10; i += 1) {
      var a = random(0, Math.PI * 2);
      this.dust.push({ x: x, y: y, vx: Math.cos(a) * 2.5, vy: Math.sin(a) * 2.0 - 1.0, life: 20, size: random(3, 5), color: "#fde047" });
    }
  },

  spawnDust: function (x, y) {
    for (var i = 0; i < 5; i += 1) {
      this.dust.push({ x: x, y: y, vx: random(-1.4, 1.4), vy: random(-1.0, -0.2), life: 16, size: random(2, 4), color: "#ffffff" });
    }
  },

  winGame: function () {
    GameState.lives = this.livesAtStart;
    this.phase = "won";
    this.resultText = this.getDiff().label + "模式 · " + this.playerScore + " : " + this.aiScore + " 獲勝！";
    this.resultAt = millis();
    if (!GameState.stamps[4]) GameState.stamps[4] = true;
    if (typeof GameState.completeHall === "function") GameState.completeHall(4);
    for (var i = 0; i < 70; i += 1) {
      this.confetti.push({
        x: random(180, 780), y: random(-60, 120),
        vx: random(-2.2, 2.2), vy: random(1.5, 4.5),
        rot: random(0, Math.PI * 2), spin: random(-0.2, 0.2),
        color: random(["#ffd43b", "#ff6b6b", "#4dabf7", "#69db7c", "#da77f2", "#ffffff"])
      });
    }
  },

  loseGame: function () {
    GameState.lives = this.livesAtStart;
    this.phase = "lost";
    this.resultAt = millis();
  },

  updateEffects: function (dt) {
    var k = dt / 16;
    for (var i = this.trail.length - 1; i >= 0; i -= 1) {
      this.trail[i].life -= k;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }
    for (var r = this.ripples.length - 1; r >= 0; r -= 1) {
      this.ripples[r].r += 1.4 * k;
      this.ripples[r].life -= k;
      if (this.ripples[r].life <= 0) this.ripples.splice(r, 1);
    }
    for (var j = this.hitPopups.length - 1; j >= 0; j -= 1) {
      this.hitPopups[j].y -= 0.45 * k;
      this.hitPopups[j].life -= k;
      if (this.hitPopups[j].life <= 0) this.hitPopups.splice(j, 1);
    }
    for (var d = this.dust.length - 1; d >= 0; d -= 1) {
      this.dust[d].x += this.dust[d].vx * k;
      this.dust[d].y += this.dust[d].vy * k;
      this.dust[d].vy += 0.06 * k;
      this.dust[d].life -= k;
      if (this.dust[d].life <= 0) this.dust.splice(d, 1);
    }
    for (var c = this.confetti.length - 1; c >= 0; c -= 1) {
      this.confetti[c].x += this.confetti[c].vx * k;
      this.confetti[c].y += this.confetti[c].vy * k;
      this.confetti[c].rot += this.confetti[c].spin * k;
      if (this.confetti[c].y > 660) this.confetti.splice(c, 1);
    }
  },

  draw: function () {
    push();
    if (this.shake > 0.5) {
      translate(random(-this.shake, this.shake) * 0.45, random(-this.shake, this.shake) * 0.45);
    }
    this.drawArenaFloor();
    this.drawRobot();
    this.drawTable();
    this.drawRipples();
    this.drawTrail();
    this.drawBall();
    this.drawNetOverlay();
    this.drawPaddle();
    this.drawEffects();
    pop();

    this.drawHud();
    if (this.phase === "menu") {
      this.drawMenuOverlay();
    } else if (this.phase === "paused") {
      this.drawPauseOverlay();
    } else if (this.phase === "won") {
      this.drawWinOverlay();
    } else if (this.phase === "lost") {
      this.drawResult();
    } else {
      this.drawBanner();
    }

    if (this.flash > 0) {
      noStroke();
      fill(255, 255, 255, 26 * this.flash);
      rect(0, 0, 960, 640);
    }
  },

  drawArenaFloor: function () {
    noStroke();
    fill("#24364a");
    rect(0, 0, 960, 178);
    fill("#9e563f");
    rect(0, 178, 960, 462);
    stroke(120, 60, 42, 70);
    strokeWeight(2);
    for (var gy = 202; gy < 640; gy += 28) line(0, gy, 960, gy);
    noStroke();
  },

  drawTable: function () {
    var t = this.table;
    noStroke();
    fill(30, 18, 12, 95);
    quad(480 - t.bottomHalf + 18, t.bottomY + 10, 480 + t.bottomHalf - 18, t.bottomY + 10, 480 + t.bottomHalf + 14, t.bottomY + 95, 480 - t.bottomHalf - 14, t.bottomY + 95);
    fill("#1e293b");
    rect(480 - t.bottomHalf + 54, t.bottomY + 6, 14, 96);
    rect(480 + t.bottomHalf - 68, t.bottomY + 6, 14, 96);

    fill("#1e4e79");
    quad(480 - t.bottomHalf, t.bottomY, 480 + t.bottomHalf, t.bottomY, 480 + t.bottomHalf, t.bottomY + 14, 480 - t.bottomHalf, t.bottomY + 14);
    fill("#2b6cb0");
    quad(480 - t.topHalf, t.topY, 480 + t.topHalf, t.topY, 480 + t.bottomHalf, t.bottomY, 480 - t.bottomHalf, t.bottomY);

    stroke("#ffffff");
    strokeWeight(4);
    noFill();
    quad(480 - t.topHalf, t.topY, 480 + t.topHalf, t.topY, 480 + t.bottomHalf, t.bottomY, 480 - t.bottomHalf, t.bottomY);
    strokeWeight(2.5);
    line(480, t.topY, 480, t.bottomY);

    noStroke();
    fill(255, 255, 255, 24);
    rect(480 - t.bottomHalf - 28, 456, (t.bottomHalf + 28) * 2, 114, 6);
    stroke(255, 255, 255, 110);
    strokeWeight(2);
    drawingContext.setLineDash([6, 6]);
    noFill();
    rect(480 - t.bottomHalf - 28, 456, (t.bottomHalf + 28) * 2, 114, 6);
    drawingContext.setLineDash([]);
    noStroke();
  },

  drawNetOverlay: function () {
    var t = this.table;
    var netHalf = (t.topHalf + t.bottomHalf) * 0.5 + 14;
    noStroke();
    fill("#1e293b");
    rect(480 - netHalf - 6, t.netY - 28, 8, 36);
    rect(480 + netHalf - 2, t.netY - 28, 8, 36);

    stroke(255, 255, 255, 115);
    strokeWeight(1.5);
    for (var x = -netHalf; x <= netHalf; x += 12) line(480 + x, t.netY - 24, 480 + x, t.netY + 4);
    for (var y = -20; y <= 2; y += 6) line(480 - netHalf, t.netY + y, 480 + netHalf, t.netY + y);
    stroke("#ffffff");
    strokeWeight(4);
    line(480 - netHalf - 2, t.netY - 25, 480 + netHalf + 2, t.netY - 25);
    noStroke();
  },

  drawRobot: function () {
    var x = this.robot.aimX;
    var bob = Math.sin(this.robot.walkPhase) * 2.5;
    var y = this.robot.y + bob + this.robot.swing * 9;
    var legStep = Math.sin(this.robot.walkPhase) * 5;
    noStroke();
    fill("#d49c6a");
    rect(x - 20, y + 18 + legStep * 0.4, 12, 34, 4);
    rect(x + 8, y + 18 - legStep * 0.4, 12, 34, 4);
    fill("#2b4162");
    rect(x - 24, y + 2, 48, 22, 4);
    fill("#ecc94b");
    rect(x - 28, y - 44, 56, 48, 8);
    fill("#d49c6a");
    rect(x - 36, y - 34, 11, 32, 4);
    rect(x + 25, y - 34, 11, 32, 4);
    fill("#d49c6a");
    ellipse(x, y - 60, 30, 32);
    fill("#744210");
    arc(x, y - 63, 32, 26, PI, TWO_PI);
    var side = x >= 480 ? -1 : 1;
    var px = x + side * (34 - this.robot.swing * 14);
    var py = y + 2 + this.robot.swing * 8;
    fill("#9c6644");
    rect(px - 3, py + 8, 6, 14, 2);
    fill("#1e293b");
    ellipse(px, py, 24, 24);
  },

  drawRipples: function () {
    noFill();
    for (var i = 0; i < this.ripples.length; i += 1) {
      var rp = this.ripples[i];
      stroke(255, 255, 255, rp.life * 9);
      strokeWeight(2);
      ellipse(rp.x, rp.y, rp.r * 2, rp.r * 1.1);
    }
    noStroke();
  },

  drawTrail: function () {
    noStroke();
    for (var i = 0; i < this.trail.length; i += 1) {
      var p = this.trail[i];
      var s = Math.max(4, p.life * (p.smash ? 1.05 : 0.8));
      if (p.smash) fill(253, 224, 71, p.life * 14);
      else fill(255, 248, 214, p.life * 10);
      ellipse(p.x, p.y, s, s);
    }
  },

  drawBall: function () {
    if (!this.ball) return;
    var b = this.ball, k = Math.min(1, b.t);
    var x = this.ballXAt(k), y = this.ballYAt(k), surfaceY = this.ballSurfaceYAt(k);
    var depthScale = b.direction === "toPlayer" ? k : (1 - k);
    var size = 12 + depthScale * 10;

    noStroke();
    fill(10, 20, 35, 90);
    ellipse(x, surfaceY, size * 1.1, size * 0.55);
    fill(b.isSmash ? "#fde047" : "#fffdf7");
    ellipse(x, y, size, size);
  },

  drawPaddle: function () {
    var tilt = constrain(this.paddleVx * 0.35, -0.32, 0.32);
    var kickY = this.paddleSwing * 18;
    var r = this.paddle.radius;

    push();
    translate(this.paddleX, this.paddleY - kickY);
    rotate(tilt);
    noStroke();

    fill(10, 18, 30, 65);
    ellipse(4, 14, r * 1.9, r * 1.5);

    fill("#b7794b");
    rect(-7, r - 6, 14, 34, 4);
    fill("#d4a373");
    rect(-3, r - 4, 6, 28, 2);

    fill("#e2c091");
    ellipse(0, 0, r * 2 + 5, r * 2 + 5);
    fill("#c53030");
    ellipse(0, 0, r * 2, r * 2);
    fill(255, 255, 255, 28);
    arc(0, 0, r * 1.75, r * 1.75, PI + 0.3, TWO_PI - 0.3);
    pop();
  },

  drawEffects: function () {
    noStroke();
    for (var i = 0; i < this.dust.length; i += 1) {
      var d = this.dust[i];
      fill(d.color);
      ellipse(d.x, d.y, d.size, d.size);
    }
    textAlign(CENTER, CENTER);
    for (var j = 0; j < this.hitPopups.length; j += 1) {
      var h = this.hitPopups[j];
      if (!h.text) continue;
      if (h.pill) {
        fill(h.color);
        rect(h.x - 42, h.y - 16, 84, 32, 16);
        fill("#ffffff");
        textSize(14);
        text(h.text, h.x, h.y);
      } else {
        textSize(20);
        fill(h.color);
        text(h.text, h.x, h.y);
      }
    }
    for (var c = 0; c < this.confetti.length; c += 1) {
      var f = this.confetti[c];
      push(); translate(f.x, f.y); rotate(f.rot);
      fill(f.color); rect(-5, -3, 10, 6);
      pop();
    }
  },

  drawHud: function () {
    noStroke();
    fill(255, 255, 255, 235);
    rect(24, 16, 178, 66, 12);
    textAlign(LEFT, CENTER);
    textSize(14);
    fill("#eab308");
    rect(38, 28, 12, 12, 3);
    fill("#334155");
    text("AI (" + this.getDiff().label + ")", 58, 34);
    textAlign(RIGHT, CENTER);
    textSize(18);
    fill("#0f172a");
    text(this.aiScore, 186, 34);

    textAlign(LEFT, CENTER);
    textSize(14);
    fill("#dc2626");
    rect(38, 52, 12, 12, 3);
    fill("#334155");
    text("你" + (this.server === "player" ? " · 發球" : ""), 58, 58);
    textAlign(RIGHT, CENTER);
    textSize(18);
    fill("#0f172a");
    text(this.playerScore, 186, 58);

    if (this.phase === "ready" || this.phase === "playing" || this.phase === "paused") {
      var pb = this.uiRects.pauseBtn;
      fill(255, 255, 255, 238);
      rect(pb.x, pb.y, pb.w, pb.h, 10);
      fill("#1e293b");
      if (this.phase === "paused") {
        triangle(pb.x + 18, pb.y + 12, pb.x + 18, pb.y + 30, pb.x + 33, pb.y + 21);
      } else {
        rect(pb.x + 15, pb.y + 12, 5, 18, 2);
        rect(pb.x + 26, pb.y + 12, 5, 18, 2);
      }
    }
  },

  drawMenuOverlay: function () {
    noStroke();
    fill(15, 23, 42, 115);
    rect(0, 0, 960, 640);

    fill("#ffffff");
    rect(288, 198, 384, 248, 18);

    textAlign(CENTER, CENTER);
    fill("#1e293b");
    textSize(28);
    text("桌球", 480, 240);

    for (var i = 0; i < this.uiRects.diffBtns.length; i += 1) {
      var b = this.uiRects.diffBtns[i];
      var selected = this.difficulty === b.key;
      fill(selected ? "#3b82f6" : "#f1f5f9");
      rect(b.x, b.y, b.w, b.h, 8);
      fill(selected ? "#ffffff" : "#475569");
      textSize(14);
      text(this.difficulties[b.key].label, b.x + b.w / 2, b.y + b.h / 2);
    }

    var sb = this.uiRects.startBtn;
    fill("#3b82f6");
    rect(sb.x, sb.y, sb.w, sb.h, 10);
    fill("#ffffff");
    textSize(17);
    text("開始", sb.x + sb.w / 2, sb.y + sb.h / 2);

    fill("#64748b");
    textSize(13);
    text("移動滑鼠控拍，拖曳或向上甩拍可打出高速殺球。", 480, 412);
  },

  drawPauseOverlay: function () {
    noStroke();
    fill(15, 23, 42, 125);
    rect(0, 0, 960, 640);

    fill("#ffffff");
    rect(300, 206, 360, 238, 18);

    textAlign(CENTER, CENTER);
    fill("#1e293b");
    textSize(26);
    text("已暫停", 480, 248);

    var rb = this.uiRects.resumeBtn;
    fill("#3b82f6");
    rect(rb.x, rb.y, rb.w, rb.h, 10);
    fill("#ffffff");
    textSize(16);
    text("繼續", rb.x + rb.w / 2, rb.y + rb.h / 2);

    var rsb = this.uiRects.restartBtn;
    fill("#f1f5f9");
    rect(rsb.x, rsb.y, rsb.w, rsb.h, 8);
    fill("#334155");
    textSize(14);
    text("重新開始", rsb.x + rsb.w / 2, rsb.y + rsb.h / 2);

    var lb = this.uiRects.lobbyBtn;
    fill("#f1f5f9");
    rect(lb.x, lb.y, lb.w, lb.h, 8);
    fill("#334155");
    textSize(14);
    text("返回島嶼", lb.x + lb.w / 2, lb.y + lb.h / 2);

    var cdb = this.uiRects.changeDiffBtn;
    fill("#3b82f6");
    textSize(14);
    text("更改難度", cdb.x + cdb.w / 2, cdb.y + cdb.h / 2);
  },

  drawBanner: function () {
    if (millis() > this.bannerUntil || !this.bannerText) return;
    textAlign(CENTER, CENTER);
    textSize(15);
    var tw = textWidth(this.bannerText) + 40;
    noStroke();
    fill(255, 255, 255, 235);
    rect(480 - tw / 2, 92, tw, 34, 17);
    fill("#1e293b");
    text(this.bannerText, 480, 109);
  },

  drawWinOverlay: function () {
    noStroke();
    fill(15, 23, 42, 130);
    rect(0, 0, 960, 640);
    fill("#ffffff");
    rect(260, 210, 440, 170, 18);
    textAlign(CENTER, CENTER);
    fill("#10b981");
    textSize(30);
    text("挑戰成功！", 480, 260);
    fill("#1e293b");
    textSize(18);
    text(this.resultText, 480, 306);
    fill("#64748b");
    textSize(14);
    text("已獲得「實戰印章」，正在返回島嶼...", 480, 342);
  },

  drawResult: function () {
    if (millis() - this.resultAt < 650) return;
    if (this.phase === "lost") {
      noStroke();
      fill(15, 23, 42, 165);
      rect(0, 0, 960, 640);
      fill("#ffffff");
      rect(250, 170, 460, 260, 18);
      fill("#1e293b");
      textAlign(CENTER, CENTER);
      textSize(28);
      text("挑戰失敗", 480, 218);
      fill("#dc2626");
      textSize(17);
      text("對方先拿下 " + this.winScore + " 分（" + this.playerScore + " : " + this.aiScore + "）", 480, 258);
      fill("#64748b");
      textSize(14);
      text("累計回擊 " + this.hits + " 球，調整手感再戰！", 480, 290);
      UI.button("再挑戰一次", "rally-restart", 268, 340, 200, 44);
      UI.button("返回島嶼", "back-to-lobby", 492, 340, 200, 44, "secondary");
    }
  }
};