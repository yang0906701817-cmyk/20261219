// 獨立像素配樂與音效管理器（支援 BGM 音量、SFX 音量、靜音與 localStorage 記憶）
var AudioManager = {
  ctx: null,
  bgmGain: null,
  sfxGain: null,
  bgmVolume: 0.35,
  sfxVolume: 0.6,
  muted: false,
  currentMode: null, // "lobby" | "hall" | null
  timerId: null,
  step: 0,
  panelOpen: false,
  _buttons: [],

  lobbyMelody: [
    523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
    523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 0
  ],
  hallMelody: [
    523.25, 0, 659.25, 783.99, 1046.5, 0, 880.0, 783.99,
    698.46, 0, 880.0, 1046.5, 987.77, 0, 783.99, 0,
    587.33, 0, 783.99, 987.77, 1174.66, 0, 1046.5, 880.0,
    783.99, 659.25, 783.99, 880.0, 1046.5, 0, 783.99, 0
  ],

  init: function () {
    this.loadSettings();
    if (typeof window === "undefined") return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(function () {});
    }
  },

  loadSettings: function () {
    try {
      var raw = localStorage.getItem("tt_audio_settings_v1");
      if (!raw) return;
      var s = JSON.parse(raw);
      if (typeof s.bgmVolume === "number") this.bgmVolume = Math.max(0, Math.min(1, s.bgmVolume));
      if (typeof s.sfxVolume === "number") this.sfxVolume = Math.max(0, Math.min(1, s.sfxVolume));
      if (typeof s.muted === "boolean") this.muted = s.muted;
    } catch (e) {}
  },

  saveSettings: function () {
    try {
      localStorage.setItem("tt_audio_settings_v1", JSON.stringify({
        bgmVolume: this.bgmVolume,
        sfxVolume: this.sfxVolume,
        muted: this.muted
      }));
    } catch (e) {}
  },

  applyVolumes: function () {
    if (!this.ctx || !this.bgmGain || !this.sfxGain) return;
    var now = this.ctx.currentTime;
    this.bgmGain.gain.setTargetAtTime(this.muted ? 0 : this.bgmVolume * 0.25, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxVolume * 0.45, now, 0.03);
  },

  setBgmVolume: function (v) {
    this.bgmVolume = Math.max(0, Math.min(1, Number(v) || 0));
    this.saveSettings();
    this.applyVolumes();
  },

  setSfxVolume: function (v) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(v) || 0));
    this.saveSettings();
    this.applyVolumes();
  },

  toggleMute: function () {
    this.muted = !this.muted;
    this.saveSettings();
    this.applyVolumes();
  },

  playBgm: function (mode) {
    if (this.currentMode === mode && this.timerId) return;
    this.currentMode = mode;
    this.step = 0;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    var self = this;
    var tempoMs = mode === "hall" ? 165 : 220;
    this.timerId = setInterval(function () {
      if (!self.ctx || self.ctx.state !== "running" || self.muted || self.bgmVolume <= 0) return;
      var seq = mode === "hall" ? self.hallMelody : self.lobbyMelody;
      var freq = seq[self.step % seq.length];
      self.step += 1;
      if (!freq) return;
      var osc = self.ctx.createOscillator();
      var g = self.ctx.createGain();
      osc.type = mode === "hall" ? "square" : "triangle";
      osc.frequency.setValueAtTime(freq, self.ctx.currentTime);
      g.gain.setValueAtTime(0.35, self.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, self.ctx.currentTime + tempoMs / 1000 * 0.85);
      osc.connect(g);
      g.connect(self.bgmGain);
      osc.start();
      osc.stop(self.ctx.currentTime + tempoMs / 1000 * 0.9);
    }, tempoMs);
  },

  playSfx: function (kind) {
    this.init();
    if (!this.ctx || this.muted || this.sfxVolume <= 0) return;
    var now = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    if (kind === "jump") {
      osc.type = "square";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.12);
      g.gain.setValueAtTime(0.4, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(now); osc.stop(now + 0.15);
    } else if (kind === "correct") {
      osc.type = "square";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      g.gain.setValueAtTime(0.4, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(now); osc.stop(now + 0.24);
    } else if (kind === "wrong") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(120, now + 0.22);
      g.gain.setValueAtTime(0.45, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g); g.connect(this.sfxGain);
      osc.start(now); osc.stop(now + 0.25);
    } else if (kind === "win") {
      var notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach(function (n, idx) {
        var o = this.ctx.createOscillator();
        var gg = this.ctx.createGain();
        o.type = "square";
        o.frequency.setValueAtTime(n, now + idx * 0.09);
        gg.gain.setValueAtTime(0.35, now + idx * 0.09);
        gg.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.18);
        o.connect(gg); gg.connect(this.sfxGain);
        o.start(now + idx * 0.09); o.stop(now + idx * 0.09 + 0.2);
      }, this);
    }
  },

  // 畫出右上角 ⚙ 設定按鈕與彈出面板（虛擬座標 960x640）
  drawGearAndPanel: function () {
    this._buttons = [];
    var gx = 746, gy = 10, gw = 44, gh = 40;
    this._buttons.push({ id: "toggle", x: gx, y: gy, w: gw, h: gh });
    noStroke();
    fill("#1f2f56");
    rect(gx, gy, gw, gh, 8);
    stroke("#ffd43b");
    strokeWeight(2);
    noFill();
    rect(gx, gy, gw, gh, 8);
    noStroke();
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(18);
    text("⚙", gx + gw / 2, gy + gh / 2 + 1);

    if (!this.panelOpen) return;
    var px = 640, py = 58, pw = 300, ph = 178;
    fill(18, 28, 52, 244);
    rect(px, py, pw, ph, 12);
    stroke("#ffd43b");
    strokeWeight(2);
    noFill();
    rect(px, py, pw, ph, 12);
    noStroke();

    fill("#ffffff");
    textAlign(LEFT, CENTER);
    textSize(15);
    text("音量設定", px + 16, py + 24);

    // 配樂音量條
    textSize(13);
    text("配樂：" + Math.round(this.bgmVolume * 100) + "%", px + 16, py + 58);
    this.drawSlider("bgm", px + 16, py + 74, 268, 16, this.bgmVolume, "#4dabf7");

    // 音效音量條
    text("音效：" + Math.round(this.sfxVolume * 100) + "%", px + 16, py + 106);
    this.drawSlider("sfx", px + 16, py + 122, 268, 16, this.sfxVolume, "#51cf66");

    // 靜音切換鈕
    var mbx = px + 16, mby = py + 144, mbw = 120, mbh = 24;
    this._buttons.push({ id: "mute", x: mbx, y: mby, w: mbw, h: mbh });
    fill(this.muted ? "#e03131" : "#2b8a3e");
    rect(mbx, mby, mbw, mbh, 6);
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(12);
    text(this.muted ? "已靜音（點解除）" : "靜音開關", mbx + mbw / 2, mby + mbh / 2);
  },

  drawSlider: function (id, x, y, w, h, val, col) {
    this._buttons.push({ id: "slider:" + id, x: x, y: y - 4, w: w, h: h + 8 });
    fill("#334155");
    rect(x, y, w, h, 6);
    fill(col);
    rect(x, y, w * val, h, 6);
  },

  handleClick: function (vx, vy) {
    this.init();
    for (var i = this._buttons.length - 1; i >= 0; i -= 1) {
      var b = this._buttons[i];
      if (vx >= b.x && vx <= b.x + b.w && vy >= b.y && vy <= b.y + b.h) {
        if (b.id === "toggle") {
          this.panelOpen = !this.panelOpen;
          return true;
        }
        if (b.id === "mute") {
          this.toggleMute();
          return true;
        }
        if (b.id.indexOf("slider:") === 0) {
          var ratio = Math.max(0, Math.min(1, (vx - b.x) / b.w));
          if (b.id === "slider:bgm") this.setBgmVolume(ratio);
          else this.setSfxVolume(ratio);
          return true;
        }
      }
    }
    return false;
  }
};