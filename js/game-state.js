var GameState = {
  scene: "welcome",
  rulesIndex: 0,
  lives: GameConfig.initialLives,
  stamps: [],
  hallIndex: 0,
  hallIntroIndex: 0,
  feedbackMessage: "",
  avatar: null,
  player: { x: 340, y: 450 },
  doorTransition: null,
  transition: null,

  resetHalls: function () {
    if (typeof Scenes !== "undefined") {
      Scenes._activeHallIndex = -1;
      Scenes._awardStartedAt = 0;
      Scenes._awardDoneAt = 0;
      Scenes._fireworks = [];
    }
    if (typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.phase = "idle";
      EncyclopediaHall.walkDir = 0;
    }
    if (typeof EnergyHall !== "undefined") {
      EnergyHall.phase = "idle";
      EnergyHall.caught = 0;
      EnergyHall.items = [];
      EnergyHall.popups = [];
    }
    if (typeof RefereeHall !== "undefined") {
      RefereeHall.phase = "idle";
      RefereeHall.index = 0;
      RefereeHall.correctCount = 0;
      RefereeHall.feedback = "";
    }
    if (typeof WorkshopHall !== "undefined") {
      WorkshopHall.phase = "idle";
      WorkshopHall.draggingId = null;
      WorkshopHall.checked = false;
    }
    if (typeof RallyHall !== "undefined") {
      RallyHall.phase = "idle";
    }
  },

  reset: function () {
    this.resetHalls();
    this.scene = "welcome";
    this.rulesIndex = 0;
    this.lives = GameConfig.initialLives;
    this.stamps = GameConfig.halls.map(function () { return false; });
    this.hallIndex = 0;
    this.hallIntroIndex = 0;
    this.feedbackMessage = "";
    this.avatar = Avatar.defaultAppearance();
    this.player = { x: 340, y: 450 };
    this.doorTransition = null;
    this.transition = null;
  },

  loseLife: function () {
    this.lives = Math.max(0, this.lives - 1);
    if (this.lives === 0) this.scene = "failure";
  },

  completeHall: function (hallIndex) {
    if (!Array.isArray(this.stamps)) return;
    if (hallIndex >= 0 && hallIndex < this.stamps.length) {
      this.stamps[hallIndex] = true;
    }
  },

  startDoorTransition: function (roomIndex) {
    if (this.doorTransition || this.transition) return;
    this.doorTransition = { roomIndex: roomIndex, startedAt: millis(), duration: 1250 };
  },

  update: function () {
    if (this.doorTransition) {
      var dt = this.doorTransition;
      if (millis() - dt.startedAt >= dt.duration) {
        var roomIndex = dt.roomIndex;
        this.doorTransition = null;
        this.hallIndex = roomIndex;
        this.hallIntroIndex = 0;
        this.scene = "roomIntro";
        this.feedbackMessage = "";
        this.transition = { startedAt: millis(), duration: 450 };
        Chat.add("event", "球館動態", "你進入了「" + GameConfig.halls[roomIndex].name + "」。");
      }
    }
    if (this.transition && millis() - this.transition.startedAt >= this.transition.duration) {
      this.transition = null;
    }
  },

  handleAction: function (action) {
    if (!action || typeof action !== "string") return;

    if (action.indexOf("avatar:") === 0) {
      var setting = action.split(":");
      var value = setting[2];
      if (value === undefined) return;
      if (setting[1] === "hairStyle") this.avatar.hairStyle = value;
      else if (setting[1] === "hairColor") this.avatar.hairColor = value;
      else if (setting[1] === "topStyle") this.avatar.topStyle = value;
      else if (setting[1] === "topColor") this.avatar.topColor = value;
      else if (setting[1] === "bottomStyle") this.avatar.bottomStyle = value;
      else if (setting[1] === "bottomColor") this.avatar.bottomColor = value;
      else if (setting[1] === "headwear") this.avatar.headwear = value;
      else if (setting[1] === "backpack") this.avatar.backpack = value;
      else if (setting[1] === "pet") this.avatar.pet = value;
      return;
    }
    if (action === "next-rule") {
      if (this.rulesIndex < GameConfig.rules.length - 1) this.rulesIndex += 1;
      return;
    }
    if (action === "start") {
      this.scene = "dressing";
      return;
    }
    if (action === "enter-lobby") {
      this.scene = "lobby";
      this.feedbackMessage = "";
      this.player = { x: 340, y: 450 };
      this.doorTransition = null;
      this.transition = null;
      this.resetHalls();
      return;
    }
    if (action.indexOf("open-room-") === 0) {
      var roomIndex = Number(action.slice("open-room-".length));
      if (roomIndex < 0 || roomIndex >= GameConfig.halls.length || this.stamps[roomIndex]) return;
      this.startDoorTransition(roomIndex);
      return;
    }
    if (action === "next-hall-intro") {
      var introLines = GameConfig.halls[this.hallIndex].introLines;
      if (this.hallIntroIndex < introLines.length - 1) this.hallIntroIndex += 1;
      else this.scene = "hall";
      return;
    }
    if (action === "begin-hall") {
      this.scene = "hall";
      this.feedbackMessage = "";
      return;
    }
    if (action === "correct-answer") {
      this.stamps[this.hallIndex] = true;
      this.feedbackMessage = "答對了！取得「" + GameConfig.halls[this.hallIndex].name + "」印章！";
      Feedback.trigger("correct");
      Chat.add("event", "球館動態", "你在「" + GameConfig.halls[this.hallIndex].name + "」集得一枚印章！");
      return;
    }
    if (action === "wrong-answer") {
      this.lives = Math.max(0, this.lives - 1);
      this.feedbackMessage = this.lives === 0 ? "愛心用完了，先到休息室整裝！" : "答錯了，再想一想！";
      Feedback.trigger("wrong");
      if (this.lives === 0) this.scene = "failure";
      return;
    }
    if (action === "enc-left" && typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.setWalkDir(-1);
      return true;
    }
    if (action === "enc-right" && typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.setWalkDir(1);
      return true;
    }
    if (action === "enc-stop" && typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.setWalkDir(0);
      return true;
    }
    if (action === "enc-jump" && typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.jump();
      return true;
    }
    if (action === "enc-hint" && typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.callPetHint();
      return true;
    }
    if (action === "enc-enter-door" && typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.winGame();
      return true;
    }
    if (action.indexOf("enc-ans-") === 0 && typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.answerOption(Number(action.replace("enc-ans-", "")));
      return true;
    }
    if (action === "enc-retry" && typeof EncyclopediaHall !== "undefined") {
      EncyclopediaHall.start();
      return true;
    }
    if (action === "back-to-lobby") {
      this.scene = "lobby";
      this.feedbackMessage = "";
      this.player = { x: 340, y: 450 };
      this.transition = { startedAt: millis(), duration: 450 };
      this.resetHalls();
      return;
    }
    if (action === "pet-hint") {
      this.feedbackMessage = Avatar.hintForHall(this.hallIndex);
      return;
    }
    if (action === "chat-toggle") {
      Chat.expanded = !Chat.expanded;
      if (Chat.expanded) Chat.unread = 0;
      if (!Chat.expanded && Chat.input) Chat.input.blur();
      return;
    }
    if (action === "chat-greet") {
      Chat.sendQuick("你好！第一次來球館，請多指教！");
      return;
    }
    if (action === "chat-move") {
      Chat.sendQuick("請問要怎麼移動？");
      return;
    }
    if (action === "chat-room") {
      Chat.sendQuick("館室在哪裡？");
      return;
    }
    if (action === "chat-hint") {
      Chat.sendQuick("寵物夥伴，請給我提示！");
      return;
    }
    if (action.indexOf("chat:") === 0) {
      Chat.send(action.slice("chat:".length));
      return;
    }
    if (action === "claim-award") {
      if (this.stamps.every(Boolean)) {
        this.scene = "success";
        Feedback.trigger("celebrate");
      }
      return;
    }
    if (action === "rally-restart" && typeof RallyHall !== "undefined" && typeof RallyHall.start === "function") {
      RallyHall.start();
      return true;
    }
    if (action === "restart") this.reset();
  }
};