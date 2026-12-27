// 第 1 關：桌球百科室（像素精靈版：瑪利歐式平台跳躍 + 磚塊上教練 + 5 題作答 + 通關門）
var EncyclopediaHall = {
  totalReferees: 5,
  phase: "idle", // idle | playing | quiz | won | lost
  playerX: 140,
  playerY: 468,
  playerVy: 0,
  grounded: true,
  cameraX: 0,
  walkDir: 0,
  courseLength: 3200,
  groundY: 468,

  platforms: [],
  obstacles: [],
  referees: [],
  currentRefIndex: 0,
  doorOpen: false,
  doorX: 3020,
  doorY: 468,

  invulnUntil: 0,
  livesAtStart: 3,
  activeQuestion: null,
  usedQuestionIds: {},
  showHint: false,
  petBounce: 0,
  feedbackText: "",
  feedbackColor: "#12b886",
  feedbackUntil: 0,
  locked: false,
  resultAt: 0,
  resultText: "",
  _buttons: [],

  questionBank: [
  { id: 1, question: "正式桌球比賽中，單打一局通常先拿到幾分算贏？", options: ["A: 11分", "B: 15分", "C: 21分", "D: 25分"], answer: 0, level: "易", hint: "國際桌總改制後的單局局分，不是以前羽球或排球制喔！" },
  { id: 2, question: "下列哪一種情況屬於「合法得分」而不是犯規？", options: ["A: 看對手不爽故意把球拍丟出去打中對方", "B: 球先碰到自己桌面再過網落到對方桌面", "C: 站在球桌上一直說緊繃緊繃", "D: 發球時把球藏在身體後方"], answer: 1, level: "易", hint: "先彈自己、再過網彈對方，這就是最標準的好球！" },
  { id: 3, question: "正式比賽中，發球往上拋起的高度至少要幾公分？", options: ["A: 3公分，意思意思拋一下", "B: 16公分，剛剛好的高度", "C: 100公分，直接挑戰天花板", "D: 50公分，讓球體驗自由落體"], answer: 1, level: "中", hint: "國際桌球規則規定垂直拋起至少 16 公分，不能偷懶只抖一點點。" },
  { id: 4, question: "雙打比賽時，如何發球才是正確的？", options: ["A: 看隊友不爽直接打隊友", "B: 從自己的右半區斜線發到對方右半區", "C: 從隊友那邊發球，走自己的路讓別人無路可走", "D: 對準球網中央，祈禱球自己找到方向"], answer: 1, level: "中", hint: "雙打發球有對角線規定，先看右邊那格。" },
  { id: 5, question: "在桌球術語中，「推擋」比較常出現在哪一種打法或情境？", options: ["A: 防守與控制落點，穩穩守住陣地", "B: 跑去擋住裁判視線", "C: 推對手並擋住他的視線", "D: 開推土機上場，把球桌一起推走"], answer: 0, level: "中", hint: "站在球桌附近穩穩擋回去、控制角度，就是推擋的強項。" },
  { id: 6, question: "球拍兩面的膠皮顏色在國際規則中有什麼規定？", options: ["A: 兩面都必須是紅色", "B: 兩面都必須是黑色", "C: 一面暗紅、另一面為不同顏色", "D: 可以隨意貼同色"], answer: 2, level: "易", hint: "讓對手能分辨正反手膠皮，兩面不能完全一樣。" },
  { id: 7, question: "遇到對方的下旋球（切球）時，回擊角度通常要怎麼調整？", options: ["A: 往裁判的方向調整，讓球直接飛向裁判", "B: 拍面稍微打開或向上帶", "C: 球拍往下壓，讓球掛網", "D: 不用揮拍，等待奇蹟發生"], answer: 1, level: "中", hint: "球往下沉的時候，需要給它一點向上的力量才過得去。" },
  { id: 8, question: "比賽中「暫停」每次最長可以休息多久？", options: ["A: 30秒，喝水還要用跑的", "B: 1分鐘，短暫充電再出發", "C: 10分鐘，來一個高效小睡", "D: 5分鐘，順便煮個泡麵"], answer: 1, level: "中", hint: "教練或選手喊暫停的時間很短，剛好喝口水、聽戰術。" },
  { id: 9, question: "當比賽打到 10:10 平手時，接下來要如何繼續？", options: ["A: 每人發1球，直到分出勝負", "B: 直接跟對手說拜託主人喵喵就贏了", "C: 用剪刀石頭布決定勝負", "D: 直接站在球桌上不說話"], answer: 0, level: "中", hint: "追平進入延長後，節奏會變得更緊張，一人一球！" },
  { id: 10, question: "發球時，球應該放在哪裡並往上拋起？", options: ["A: 手掌攤平、球靜止在手心上", "B: 放在裁判頭上", "C: 放在球拍上", "D: 放在對手頭上"], answer: 0, level: "易", hint: "裁判最常看發球有沒有先讓球停在手心再拋高。" },
  { id: 11, question: "桌球比賽中，每幾分會輪換一次發球權？", options: ["A: 對方得1分", "B: 每2分", "C: 每3分", "D: 每5分"], answer: 1, level: "易", hint: "兩球一換發，跟排球、羽球不太一樣喔。" },
  { id: 12, question: "比賽中如果發球擦網但成功落在對方桌面，應該怎麼判？", options: ["A: 對方得1分", "B: 算犯規重發一次，還要罰站三分鐘", "C: 重新發球，不計分", "D: 直接判定發球方輸球"], answer: 2, level: "易", hint: "擦網不扣分，只要落在對方檯面就重發一次。" },
],

  start: function () {
    this.phase = "playing";
    this.playerX = 140;
    this.playerY = this.groundY;
    this.playerVy = 0;
    this.grounded = true;
    this.cameraX = 0;
    this.walkDir = 0;
    this.currentRefIndex = 0;
    this.doorOpen = false;
    this.invulnUntil = 0;
    this.livesAtStart = typeof GameState.lives === "number" ? GameState.lives : 3;
    this.activeQuestion = null;
    this.usedQuestionIds = {};
    this.showHint = false;
    this.petBounce = 0;
    this.feedbackText = "";
    this.feedbackUntil = 0;
    this.locked = false;
    this.resultAt = 0;
    this.resultText = "";
    this._buttons = [];

    this.platforms = [
      { x: 520, y: 376, w: 192, h: 32 },
      { x: 1140, y: 356, w: 224, h: 32 },
      { x: 1760, y: 376, w: 192, h: 32 },
      { x: 2380, y: 352, w: 224, h: 32 }
    ];

    this.obstacles = [
      { x: 360, w: 46, h: 46, kind: "cone" },
      { x: 860, w: 64, h: 48, kind: "fence" },
      { x: 1480, w: 72, h: 44, kind: "table" },
      { x: 2080, w: 46, h: 46, kind: "cone" },
      { x: 2740, w: 64, h: 48, kind: "fence" }
    ];

    this.referees = [
      { id: 1, x: 310, y: this.groundY, cleared: false, onBrick: false },
      { id: 2, x: 616, y: 376, cleared: false, onBrick: true },
      { id: 3, x: 1030, y: this.groundY, cleared: false, onBrick: false },
      { id: 4, x: 1856, y: 376, cleared: false, onBrick: true },
      { id: 5, x: 2610, y: this.groundY, cleared: false, onBrick: false }
    ];
  },

  setWalkDir: function (dir) {
    if (this.phase === "playing") this.walkDir = dir;
  },

  jump: function () {
    if (this.phase === "idle") this.start();
    if (this.phase !== "playing" || !this.grounded) return;
    this.playerVy = -760;
    this.grounded = false;
    if (typeof AudioManager !== "undefined" && AudioManager.playSfx) {
      AudioManager.playSfx("jump");
    } else if (typeof Feedback !== "undefined" && Feedback.tone) {
      Feedback.tone(560, 0.06, 0.08);
    }
  },

  callPetHint: function () {
    this.showHint = true;
    this.petBounce = 1;
    if (typeof Feedback !== "undefined" && Feedback.tone) Feedback.tone(760, 0.06, 0.08);
  },

  answerOption: function (idx) {
    if (this.phase !== "quiz" || this.locked || !this.activeQuestion) return;
    this.locked = true;
    if (idx === this.activeQuestion.answer) {
      this.feedbackText = "答對了！這位教練已通過";
      this.feedbackColor = "#12b886";
      if (typeof AudioManager !== "undefined" && AudioManager.playSfx) {
        AudioManager.playSfx("correct");
      } else if (typeof Feedback !== "undefined" && Feedback.tone) {
        Feedback.tone(920, 0.08, 0.12);
      }
    } else {
      this.feedbackText = "答錯了！扣 1 顆愛心，可呼叫隨身寵物看提示";
      this.feedbackColor = "#e03131";
      if (typeof AudioManager !== "undefined" && AudioManager.playSfx) {
        AudioManager.playSfx("wrong");
      } else if (typeof Feedback !== "undefined" && Feedback.tone) {
        Feedback.tone(180, 0.15, 0.08);
      }
      this.damageLife();
    }
    this.feedbackUntil = millis() + 850;
  },

  damageLife: function () {
    if (typeof GameState.loseLife === "function") {
      GameState.loseLife();
    } else {
      GameState.lives = Math.max(0, GameState.lives - 1);
    }
  },

  pickRandomQuestion: function () {
    var unused = this.questionBank.filter(function (q) { return !this.usedQuestionIds[q.id]; }, this);
    if (unused.length === 0) {
      this.usedQuestionIds = {};
      unused = this.questionBank.slice();
    }
    var chosen = unused[Math.floor(Math.random() * unused.length)];
    this.usedQuestionIds[chosen.id] = true;
    return chosen;
  },

  handleKeyPressed: function (key, keyCode) {
    if (GameState.scene !== "hall" || GameState.hallIndex !== 0) return false;
    if (this.phase === "idle") this.start();
    if (this.phase !== "playing") return false;
    if (key === " " || keyCode === 32 || keyCode === UP_ARROW || keyCode === 87) {
      this.jump();
      return true;
    }
    if (keyCode === LEFT_ARROW || keyCode === 65) {
      this.setWalkDir(-1);
      return true;
    }
    if (keyCode === RIGHT_ARROW || keyCode === 68) {
      this.setWalkDir(1);
      return true;
    }
    return false;
  },

  handleClick: function (x, y) {
    if (GameState.scene !== "hall" || GameState.hallIndex !== 0) return false;
    for (var i = this._buttons.length - 1; i >= 0; i -= 1) {
      var b = this._buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.action === "enc-left") this.setWalkDir(-1);
        else if (b.action === "enc-right") this.setWalkDir(1);
        else if (b.action === "enc-stop") this.setWalkDir(0);
        else if (b.action === "enc-jump") this.jump();
        else if (b.action === "enc-hint") this.callPetHint();
        else if (b.action === "enc-retry") this.start();
        else if (b.action === "enc-enter-door") this.winGame();
        else if (b.action.indexOf("enc-ans-") === 0) {
          this.answerOption(Number(b.action.replace("enc-ans-", "")));
        }
        return true;
      }
    }
    return false;
  },

  update: function () {
    if (GameState.scene !== "hall" || GameState.hallIndex !== 0) return;
    if (this.phase === "idle") {
      this.start();
    }
    var dt = Math.min(deltaTime || 16, 50);
    var sec = dt / 1000;
    this.petBounce = Math.max(0, this.petBounce - dt / 260);

    if (this.phase === "playing") {
      var keyDir = 0;
      var hasKeyInput = false;
      if (typeof keyIsDown === "function") {
        if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) {
          keyDir += 1;
          hasKeyInput = true;
        }
        if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) {
          keyDir -= 1;
          hasKeyInput = true;
        }
        if (!hasKeyInput && this.walkDir === 0) {
          keyDir = 0;
        } else if (hasKeyInput) {
          this.walkDir = 0;
        }
      }
      var dir = hasKeyInput ? keyDir : this.walkDir;

      var prevY = this.playerY;
      this.playerX = constrain(this.playerX + dir * 270 * sec, 80, this.courseLength - 80);

      this.playerVy += 1950 * sec;
      this.playerY += this.playerVy * sec;
      this.grounded = false;

      if (this.playerVy >= 0) {
        for (var p = 0; p < this.platforms.length; p += 1) {
          var plat = this.platforms[p];
          var overPlat = this.playerX >= plat.x - 16 && this.playerX <= plat.x + plat.w + 16;
          if (overPlat && prevY <= plat.y + 8 && this.playerY >= plat.y) {
            this.playerY = plat.y;
            this.playerVy = 0;
            this.grounded = true;
            break;
          }
        }
      }

      if (this.playerY >= this.groundY) {
        this.playerY = this.groundY;
        this.playerVy = 0;
        this.grounded = true;
      }

      if (millis() > this.invulnUntil) {
        for (var o = 0; o < this.obstacles.length; o += 1) {
          var ob = this.obstacles[o];
          var hitX = Math.abs(this.playerX - ob.x) < ob.w * 0.5 + 16;
          var hitY = this.playerY > this.groundY - ob.h + 8;
          if (hitX && hitY) {
            this.invulnUntil = millis() + 1000;
            this.playerVy = -450;
            this.grounded = false;
            this.damageLife();
            if (typeof AudioManager !== "undefined" && AudioManager.playSfx) {
              AudioManager.playSfx("wrong");
            } else if (typeof Feedback !== "undefined" && Feedback.tone) {
              Feedback.tone(160, 0.14, 0.09);
            }
            if (GameState.lives <= 0) {
              this.phase = "lost";
              this.resultAt = millis();
              return;
            }
            break;
          }
        }
      }

      for (var r = 0; r < this.referees.length; r += 1) {
        var ref = this.referees[r];
        if (!ref.cleared && Math.abs(this.playerX - ref.x) < 42 && Math.abs(this.playerY - ref.y) < 46) {
          this.walkDir = 0;
          this.currentRefIndex = r;
          this.phase = "quiz";
          this.locked = false;
          this.showHint = false;
          this.feedbackText = "";
          this.activeQuestion = this.pickRandomQuestion();
          break;
        }
      }

      if (this.doorOpen && Math.abs(this.playerX - this.doorX) < 44) {
        this.winGame();
      }

      var targetCam = constrain(this.playerX - 240, 0, Math.max(0, this.courseLength - 960));
      this.cameraX = lerp(this.cameraX, targetCam, 0.14);
    } else if (this.phase === "quiz" && this.locked && millis() >= this.feedbackUntil) {
      var ok = this.feedbackColor === "#12b886";
      this.locked = false;
      if (!ok && GameState.lives <= 0) {
        this.phase = "lost";
        this.resultAt = millis();
        return;
      }
      if (ok) {
        this.referees[this.currentRefIndex].cleared = true;
        var clearedCount = this.referees.filter(function (x) { return x.cleared; }).length;
        if (clearedCount >= this.totalReferees) {
          this.doorOpen = true;
        }
        this.activeQuestion = null;
        this.showHint = false;
        this.feedbackText = "";
        this.phase = "playing";
      } else {
        this.feedbackText = "";
      }
    } else if (this.phase === "won" && millis() - this.resultAt >= 1500) {
      this.returnToLobby();
    }
  },

  winGame: function () {
    if (this.phase === "won") return;
    GameState.lives = this.livesAtStart;
    this.phase = "won";
    this.resultText = "5 位教練全數通關，已獲得「百科印章」（未扣愛心）！";
    this.resultAt = millis();
    if (Array.isArray(GameState.stamps)) GameState.stamps[0] = true;
    if (typeof GameState.completeHall === "function") GameState.completeHall(0);
    if (typeof AudioManager !== "undefined" && AudioManager.playSfx) {
      AudioManager.playSfx("win");
    } else if (typeof Feedback !== "undefined" && Feedback.trigger) {
      Feedback.trigger("celebrate");
    }
  },

  returnToLobby: function () {
    this.phase = "idle";
    if (typeof GameState !== "undefined") {
      GameState.scene = "lobby";
      GameState.feedbackMessage = "第 1 關「桌球百科室」通關！已獲得「百科印章」。";
      if (typeof GameState.sync === "function") GameState.sync();
    }
  },

  addBtn: function (label, action, x, y, w, h, primary) {
    this._buttons.push({ label: label, action: action, x: x, y: y, w: w, h: h, primary: !!primary });
    noStroke();
    fill(primary ? "#146c94" : "#ffffff");
    rect(x, y, w, h, 6);
    stroke(primary ? "#0d4766" : "#334155");
    strokeWeight(2);
    noFill();
    rect(x, y, w, h, 6);
    noStroke();
    fill(primary ? "#ffffff" : "#16264a");
    textAlign(CENTER, CENTER);
    textSize(14);
    text(label, x + w / 2, y + h / 2);
  },

  draw: function () {
    if (this.phase === "idle") {
      this.start();
    }
    this._buttons = [];
    background("#5c94fc");

    push();
    translate(-this.cameraX, 0);
    this.drawWorld();
    pop();

    this.drawHud();

    if (this.phase === "playing") {
      this.addBtn("← 左", "enc-left", 180, 588, 76, 40, false);
      this.addBtn("停", "enc-stop", 262, 588, 60, 40, false);
      this.addBtn("右 →", "enc-right", 328, 588, 76, 40, false);
      this.addBtn("跳躍 (↑ / Space)", "enc-jump", 414, 588, 176, 40, true);
      if (this.doorOpen) {
        this.addBtn("進入大門通關", "enc-enter-door", 602, 588, 150, 40, true);
      }
    } else if (this.phase === "quiz") {
      this.drawQuizModal();
    } else if (this.phase === "won") {
      this.drawWinModal();
    } else if (this.phase === "lost") {
      this.drawLostModal();
    }
  },

  drawWorld: function () {
    var hasSprites = typeof PixelSprites !== "undefined";
    var tile = 32;

    var cloudParallax = this.cameraX * 0.55;
    var cloudDefs = [
      { x: 150, y: 118, s: 1.05, v: 0 },
      { x: 470, y: 152, s: 0.85, v: 2 },
      { x: 790, y: 108, s: 1.15, v: 1 },
      { x: 1140, y: 144, s: 0.95, v: 0 },
      { x: 1490, y: 112, s: 1.1, v: 1 },
      { x: 1850, y: 156, s: 0.85, v: 2 },
      { x: 2210, y: 116, s: 1.15, v: 0 },
      { x: 2580, y: 146, s: 0.95, v: 1 },
      { x: 2920, y: 114, s: 1.05, v: 2 }
    ];
    for (var c = 0; c < cloudDefs.length; c += 1) {
      var cd = cloudDefs[c];
      var drift = Math.sin(millis() * 0.0006 + c * 1.7) * 8;
      var drawX = cd.x + cloudParallax + drift;
      if (hasSprites && PixelSprites.drawPixelCloud) {
        PixelSprites.drawPixelCloud(drawX, cd.y, cd.s, cd.v);
      }
    }

    for (var gx = 0; gx < this.courseLength; gx += tile) {
      if (hasSprites && PixelSprites.drawGrassTile) {
        PixelSprites.drawGrassTile(gx, this.groundY, tile);
      } else {
        fill("#51cf66");
        rect(gx, this.groundY, tile, tile);
      }
      for (var gy = this.groundY + tile; gy < 640; gy += tile) {
        if (hasSprites && PixelSprites.drawBrickTile) {
          PixelSprites.drawBrickTile(gx, gy, tile);
        } else {
          fill("#c85a32");
          rect(gx, gy, tile, tile);
        }
      }
    }

    for (var p = 0; p < this.platforms.length; p += 1) {
      var plat = this.platforms[p];
      for (var px = plat.x; px < plat.x + plat.w; px += tile) {
        if (hasSprites && PixelSprites.drawBrickTile) {
          PixelSprites.drawBrickTile(px, plat.y, Math.min(tile, plat.x + plat.w - px));
        } else {
          fill("#b5651d");
          rect(px, plat.y, Math.min(tile, plat.x + plat.w - px), plat.h);
        }
      }
    }

    for (var o = 0; o < this.obstacles.length; o += 1) {
      var ob = this.obstacles[o];
      if (hasSprites && PixelSprites.drawObstacle) {
        PixelSprites.drawObstacle(ob.kind, ob.x, this.groundY, ob.w, ob.h);
      } else {
        fill("#f76707");
        rect(ob.x - ob.w / 2, this.groundY - ob.h, ob.w, ob.h);
      }
    }

    for (var r = 0; r < this.referees.length; r += 1) {
      var ref = this.referees[r];
      if (hasSprites && PixelSprites.drawCoach) {
        PixelSprites.drawCoach(ref.x, ref.y, ref.cleared);
      } else {
        fill(ref.cleared ? "#12b886" : "#ffd43b");
        rect(ref.x - 20, ref.y - 64, 40, 64);
      }
      fill("#16264a");
      textAlign(CENTER, CENTER);
      textSize(12);
      text("教練" + (r + 1) + (ref.cleared ? "✓" : ""), ref.x, ref.y - 84);
    }

    fill(this.doorOpen ? "#12b886" : "#64748b");
    rect(this.doorX - 32, this.doorY - 104, 64, 104, 6);
    fill("#fff3bf");
    textAlign(CENTER, CENTER);
    textSize(13);
    text(this.doorOpen ? "出口門" : "未解鎖", this.doorX, this.doorY - 120);

    var blink = millis() < this.invulnUntil && Math.floor(millis() / 80) % 2 === 0;
    if (hasSprites && PixelSprites.drawLockerPlayer) {
      PixelSprites.drawLockerPlayer(this.playerX, this.playerY, blink);
    } else if (!blink) {
      fill("#364fc7");
      rect(this.playerX - 18, this.playerY - 52, 36, 52);
    }
    if (hasSprites && PixelSprites.drawPetDog) {
      PixelSprites.drawPetDog(this.playerX - 42, this.playerY - 22, this.petBounce);
    } else {
      fill("#ffd43b");
      circle(this.playerX - 42, this.playerY - 30 - this.petBounce * 16, 24);
    }
  },

  drawHud: function () {
    var cleared = this.referees.filter(function (x) { return x.cleared; }).length;
    fill(255, 255, 255, 238);
    rect(24, 16, 660, 48, 12);
    fill("#16264a");
    textAlign(LEFT, CENTER);
    textSize(15);
    text("第 1 關 桌球百科室 ｜ 教練：" + cleared + " / 5 ｜ → 移動、↑ 跳躍", 38, 40);
    fill("#e03131");
    textAlign(RIGHT, CENTER);
    text("生命：" + ("♥".repeat(Math.max(0, GameState.lives || 0)) || "0"), 668, 40);
  },

  drawQuizModal: function () {
    var q = this.activeQuestion;
    if (!q) return;
    fill(8, 16, 34, 180);
    rect(0, 0, 960, 640);
    fill(255, 255, 255, 250);
    rect(110, 78, 740, 496, 16);

    fill("#4f6490");
    textAlign(LEFT, TOP);
    textSize(14);
    text("教練 " + (this.currentRefIndex + 1) + " 提問（難度：" + q.level + "）", 140, 102);
    fill("#16264a");
    textSize(20);
    text(q.question, 140, 130, 680, 62);

    for (var i = 0; i < q.options.length; i += 1) {
      this.addBtn(q.options[i], "enc-ans-" + i, 150, 202 + i * 52, 660, 44, false);
    }

    this.addBtn("呼叫隨身寵物提示", "enc-hint", 150, 422, 210, 44, true);
    if (this.showHint) {
      fill("#fff9db");
      rect(376, 422, 434, 64, 12);
      fill("#7c5800");
      textSize(14);
      text("提示：" + q.hint, 390, 432, 406, 46);
    }

    if (this.feedbackText && millis() < this.feedbackUntil) {
      fill(this.feedbackColor);
      textAlign(CENTER, CENTER);
      textSize(17);
      text(this.feedbackText, 480, 532);
    }
  },

  drawWinModal: function () {
    fill(255, 255, 255, 250);
    rect(210, 180, 540, 220, 16);
    fill("#12b886");
    textAlign(CENTER, CENTER);
    textSize(30);
    text("闖關成功！", 480, 240);
    fill("#16264a");
    textSize(18);
    text(this.resultText, 480, 300);
  },

  drawLostModal: function () {
    fill(255, 255, 255, 250);
    rect(210, 175, 540, 250, 16);
    fill("#c92a2a");
    textAlign(CENTER, CENTER);
    textSize(28);
    text("挑戰失敗", 480, 232);
    this.addBtn("重新挑戰", "enc-retry", 375, 340, 210, 48, true);
  }
};