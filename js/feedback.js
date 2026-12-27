// 全域視覺與音效回饋：正確/答錯/集章慶祝特效與簡單合成音效
var Feedback = {
  effect: "",
  effectAt: 0,
  audioCtx: null,
  muted: false,

  // 初始化（建立音訊環境，若瀏覽器限制則等首次互動再建立）
  setup: function () {
    this.effect = "";
    this.effectAt = 0;
    this.ensureAudio();
  },

  ensureAudio: function () {
    if (this.audioCtx) return this.audioCtx;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      this.audioCtx = new Ctx();
    } catch (err) {
      this.audioCtx = null;
    }
    return this.audioCtx;
  },

  // 觸發特效："correct" 正確 / "wrong" 答錯 / "celebrate" 集章慶祝
  trigger: function (type) {
    this.effect = type;
    this.effectAt = millis();
    if (type === "correct") this.tone(660, 0.08, 0.09);
    else if (type === "wrong") this.tone(200, 0.18, 0.08);
    else if (type === "celebrate") {
      this.tone(523, 0.1, 0.09);
      this.tone(659, 0.1, 0.09, 0.1);
      this.tone(784, 0.16, 0.1, 0.2);
    }
  },

  // 播放單音（頻率、音量、長度秒數、延遲秒數）
  tone: function (freq, volume, duration, delay) {
    if (this.muted) return;
    var ctx = this.ensureAudio();
    if (!ctx) return;
    try {
      if (ctx.state === "suspended") ctx.resume();
      var start = ctx.currentTime + (delay || 0);
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume || 0.08, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + (duration || 0.1));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + (duration || 0.1) + 0.03);
    } catch (err) {
      // 音效失敗不影響遊戲
    }
  },

  // 每幀繪製特效（在縮放後的畫布座標 960x640 內）
  draw: function () {
    if (!this.effect) return;
    var elapsed = millis() - this.effectAt;
    if (elapsed > 1100) {
      this.effect = "";
      return;
    }
    var t = elapsed / 1100;
    push();
    rectMode(CORNER);
    noStroke();
    if (this.effect === "correct") {
      // 正確：綠色光暈 + 打勾
      var a = 1 - t;
      fill(73, 167, 131, 60 * a);
      rect(0, 0, 960, 640);
      fill(73, 167, 131, 255 * Math.min(1, a * 2));
      circle(480, 300, 150 + t * 60);
      noFill();
      stroke(255, 255, 255, 255 * a);
      strokeWeight(10);
      strokeCap(ROUND);
      var p = Math.min(1, t * 2.6);
      if (p < 0.4) {
        line(445, 300, 445 + 25 * (p / 0.4), 300 + 25 * (p / 0.4));
      } else {
        line(445, 300, 470, 325);
        var q = (p - 0.4) / 0.6;
        line(470, 325, 470 + 55 * q, 325 - 55 * q);
      }
    } else if (this.effect === "wrong") {
      // 答錯：紅色閃光 + 打叉
      var aw = 1 - t;
      fill(232, 93, 117, 90 * aw);
      rect(0, 0, 960, 640);
      fill(232, 93, 117, 255 * Math.min(1, aw * 2));
      circle(480, 300, 130 + t * 40);
      stroke(255, 255, 255, 255 * aw);
      strokeWeight(10);
      strokeCap(ROUND);
      var off = 26;
      line(480 - off, 300 - off, 480 + off, 300 + off);
      line(480 + off, 300 - off, 480 - off, 300 + off);
    } else if (this.effect === "celebrate") {
      // 集章慶祝：彩帶粒子
      var colors = ["#ffd166", "#e85d75", "#8bd3dd", "#b8e986", "#b9a3e3", "#ffffff"];
      for (var i = 0; i < 36; i += 1) {
        var seed = i * 137.5;
        var x = 480 + Math.cos(seed) * (80 + t * 420);
        var y = 300 + Math.sin(seed) * (60 + t * 300) + t * t * 240;
        fill(colors[i % colors.length]);
        push();
        translate(x, y);
        rotate(seed + t * 6);
        rect(-6, -3, 12, 6, 2);
        pop();
      }
    }
    pop();
  }
};
