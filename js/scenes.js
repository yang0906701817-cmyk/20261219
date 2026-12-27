var Scenes = {
  PIXEL_FONT: "'FusionPixel', monospace",
  _activeHallIndex: -1,
  _fireworks: [],
  _awardStartedAt: 0,

  ensureFontStyle: function () {
    if (typeof textFont === "function") {
      try {
        textFont(this.PIXEL_FONT);
      } catch (e) {}
    }
    if (typeof document === "undefined") return;
    var styleId = "fusionPixelFontStyle";
    if (document.getElementById(styleId)) return;
    var style = document.createElement("style");
    style.id = styleId;
    style.textContent =
      "#dressingDropdowns select.dressing-select, #paletteOverlay, #paletteOverlay * {" +
      "font-family: " + this.PIXEL_FONT + " !important;" +
      "letter-spacing: 0.04em;" +
      "}";
    document.head.appendChild(style);
  },

  draw: function () {
    this.ensureFontStyle();
    var scene = GameState.scene;
    if (scene !== "success") {
      this._awardStartedAt = 0;
      this._fireworks = [];
    }
    if (scene === "welcome") this.drawWelcome();
    else if (scene === "dressing") this.drawDressingRoom();
    else if (scene === "lobby") this.drawLobby();
    else if (scene === "roomIntro") this.drawRoomIntro();
    else if (scene === "hall") this.drawHall();
    else if (scene === "success") this.drawSuccess();
    else if (scene === "failure") this.drawFailure();
    this.drawTransition();
    this.syncDropdowns();
    this.syncPalette();
  },

  drawTransition: function () {
    var t = GameState.transition;
    if (!t) return;
    var progress = constrain((millis() - t.startedAt) / t.duration, 0, 1);
    var alpha = (1 - progress) * 255;
    noStroke();
    fill(16, 26, 54, alpha);
    rect(0, 0, width, height);
  },

  drawBackdrop: function (c1, c2) {
    noStroke();
    var bands = 16;
    for (var i = 0; i < bands; i += 1) {
      fill(lerpColor(color(c1), color(c2), i / (bands - 1)));
      rect(0, i * (height / bands), width, height / bands + 1);
    }
    fill(255, 255, 255, 14);
    for (var gx = 0; gx < width; gx += 32) {
      rect(gx, 0, 2, height);
    }
    for (var gy = 0; gy < height; gy += 32) {
      rect(0, gy, width, 2);
    }
    fill(255, 255, 255, 22);
    rect(88, 72, 128, 64);
    rect(width - 240, height - 150, 168, 84);
  },

  glassCard: function (x, y, w, h, r, alpha, tint) {
    noStroke();
    fill(10, 18, 38, 130);
    rect(x + 6, y + 6, w, h);
    fill(255, 253, 245, alpha || 242);
    rect(x, y, w, h);
    if (tint) {
      fill(tint);
      rect(x + 6, y + 6, w - 12, h - 12);
    }
    fill(255, 255, 255, 120);
    rect(x + 6, y + 6, w - 12, Math.min(14, h * 0.1));
    stroke("#16264a");
    strokeWeight(4);
    noFill();
    rect(x, y, w, h);
    noStroke();
  },

  label: function (str, x, y, of) {
    textAlign(CENTER, of || CENTER);
    noStroke();
    text(str, x, y);
  },

  title: function (str, x, y, size, col) {
    textAlign(CENTER, CENTER);
    textSize(size);
    fill("#0a1226");
    text(str, x + 3, y + 3);
    fill(col || "#18213d");
    text(str, x, y);
  },

  drawHud: function (opts) {
    var hideLives = !!(opts && opts.hideLives);
    noStroke();

    if (!hideLives) {
      fill("#0a1226");
      rect(22, 12, 214, 44);
      fill("#fffdf5");
      rect(18, 8, 214, 44);
      stroke("#16264a");
      strokeWeight(3);
      noFill();
      rect(18, 8, 214, 44);
      noStroke();

      textAlign(LEFT, CENTER);
      textSize(15);
      fill("#16264a");
      text("生命", 34, 31);
      for (var i = 0; i < GameConfig.initialLives; i += 1) {
        fill(i < GameState.lives ? "#e8486a" : "#c7d2e3");
        textSize(22);
        text(i < GameState.lives ? "♥" : "♡", 84 + i * 28, 31);
      }
    }

    fill("#0a1226");
    rect(806, 12, 140, 44);
    fill("#fffdf5");
    rect(802, 8, 140, 44);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(802, 8, 140, 44);
    noStroke();

    textAlign(CENTER, CENTER);
    fill("#16264a");
    textSize(15);
    text("集章 " + GameState.stamps.filter(Boolean).length + " / " + GameConfig.stampCount, 872, 31);
  },

  drawWelcome: function () {
    this.drawBackdrop("#1d3a70", "#3b6db3");
    this.glassCard(96, 62, 768, 516, 0, 245);
    this.title(GameConfig.title, 480, 132, 48, "#16264a");
    fill("#3f5c8f");
    textAlign(CENTER, CENTER);
    textSize(18);
    text("[ 挑戰五個主題館室，收集五枚印章成為集章王者 ]", 480, 186);

    this.glassCard(186, 224, 588, 150, 0, 245, "#e1ecf9");
    fill("#1f3a68");
    textSize(21);
    this.label(GameConfig.rules[GameState.rulesIndex], 480, 300);
    fill("#4f6490");
    textSize(14);
    this.label("規則說明 " + (GameState.rulesIndex + 1) + " / " + GameConfig.rules.length, 480, 354);

    for (var d = 0; d < GameConfig.rules.length; d += 1) {
      var active = d === GameState.rulesIndex;
      var sz = active ? 16 : 11;
      fill(d <= GameState.rulesIndex ? "#f4b942" : "#b9c8de");
      rect(426 + d * 32 - sz / 2, 402 - sz / 2, sz, sz);
      stroke("#16264a");
      strokeWeight(2);
      noFill();
      rect(426 + d * 32 - sz / 2, 402 - sz / 2, sz, sz);
      noStroke();
    }
    if (GameState.rulesIndex === GameConfig.rules.length - 1) {
      UI.button("開始挑戰", "start", 345, 452, 270, 62);
    } else {
      UI.button("下一步", "next-rule", 345, 452, 270, 62);
    }
  },

  dropdownSpec: [
    { key: "hairStyle", label: "髮型", list: "hairStyles" },
    { key: "hairColor", label: "髮色", list: "hairColors" },
    { key: "topStyle", label: "上衣款式", list: "topStyles" },
    { key: "topColor", label: "上衣顏色", list: "colors" },
    { key: "bottomStyle", label: "下身款式", list: "bottomStyles" },
    { key: "bottomColor", label: "下身顏色", list: "colors" },
    { key: "headwear", label: "頭飾配件", list: "headwears" },
    { key: "backpack", label: "背包配件", list: "backpacks" },
    { key: "pet", label: "隨身寵物", list: "pets" }
  ],
  dropdownLayout: [
    { x: 56, y: 204, w: 184, h: 36 },
    { x: 252, y: 204, w: 184, h: 36 },
    { x: 56, y: 264, w: 184, h: 36 },
    { x: 252, y: 264, w: 184, h: 36 },
    { x: 56, y: 324, w: 184, h: 36 },
    { x: 252, y: 324, w: 184, h: 36 },
    { x: 56, y: 384, w: 184, h: 36 },
    { x: 252, y: 384, w: 184, h: 36 },
    { x: 56, y: 444, w: 380, h: 36 }
  ],
  dropdowns: null,
  paletteOpen: null,
  paletteBackup: null,

  drawDressingRoom: function () {
    noStroke();
    var bands = 16;
    for (var i = 0; i < bands; i += 1) {
      fill(lerpColor(color("#e6d6bf"), color("#f8f0e3"), i / (bands - 1)));
      rect(0, i * (height / bands), width, height / bands + 1);
    }
    for (var k = 0; k < 20; k += 1) {
      var gy = 20 + ((k * 37) % 560);
      fill(169, 129, 93, 45);
      rect((k * 173) % 860, gy, 112, 6);
    }
    fill("#a9815d");
    rect(0, 594, width, 10);
    fill("#c39a74");
    rect(0, 604, width, 36);

    this.drawHud({ hideLives: true });

    fill("#0a1226");
    rect(42, 72, 424, 62);
    fill("#fffdf5");
    rect(38, 68, 424, 62);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(38, 68, 424, 62);
    noStroke();

    fill("#1f3a68");
    textAlign(LEFT, CENTER);
    textSize(26);
    text("選手更衣室", 56, 88);
    fill("#4f6490");
    textSize(13);
    text("選出你的專屬造型，寵物會跟著你進入球館", 56, 113);

    this.glassCard(38, 146, 424, 436, 0, 245);
    for (var r = 0; r < this.dropdownSpec.length; r += 1) {
      var spec = this.dropdownSpec[r];
      var box = this.dropdownLayout[r];
      fill("#1f3a68");
      textAlign(LEFT, CENTER);
      textSize(13);
      text(spec.label, box.x, box.y - 13);
      noStroke();
      fill("#0a1226");
      rect(box.x + 3, box.y + 3, box.w, box.h);
      fill("#ffffff");
      rect(box.x, box.y, box.w, box.h);
      stroke("#16264a");
      strokeWeight(2.5);
      noFill();
      rect(box.x, box.y, box.w, box.h);
      noStroke();
    }

    var look = GameState.avatar;
    this.glassCard(478, 146, 444, 436, 0, 240, "#dbe9fb");
    fill("#1f3a68");
    textAlign(CENTER, CENTER);
    textSize(18);
    text("選手預覽", 700, 176);

    fill("#eef5ff");
    rect(532, 206, 336, 312);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(532, 206, 336, 312);
    noStroke();

    fill("#a9815d");
    rect(556, 492, 288, 22);
    fill("#c39a74");
    rect(556, 484, 288, 12);

    Avatar.draw(664, 496, 1.95, look, { noPet: true });
    Avatar.drawPet(796, 496, 1.15, look.pet, {});

    fill("#1f3a68");
    textAlign(CENTER, CENTER);
    textSize(15);
    text(Avatar.petName(look.pet) + " 會陪伴你挑戰", 700, 550);

    UI.button("前往主場館大廳  →", "enter-lobby", 620, 594, 300, 44);
  },

  canvasScreenRect: function () {
    var s = min(width / 960, height / 640);
    return {
      left: (windowWidth - 960 * s) / 2,
      top: (windowHeight - 640 * s) / 2,
      scale: s
    };
  },

  syncDropdowns: function () {
    if (typeof document === "undefined") return;
    if (!this.dropdowns) this.buildDropdowns();
    var box = this.canvasScreenRect();
    var active = GameState.scene === "dressing";
    for (var i = 0; i < this.dropdownSpec.length; i += 1) {
      var spec = this.dropdownSpec[i];
      var layout = this.dropdownLayout[i];
      var el = this.dropdowns[spec.key];
      if (!el) continue;
      el.style.display = active ? "block" : "none";
      if (!active) continue;
      el.style.left = (box.left + layout.x * box.scale) + "px";
      el.style.top = (box.top + layout.y * box.scale) + "px";
      el.style.width = (layout.w * box.scale) + "px";
      el.style.height = (layout.h * box.scale) + "px";
      el.style.fontSize = Math.max(11, 14 * box.scale) + "px";
      el.style.paddingLeft = Math.max(6, 10 * box.scale) + "px";
      if (document.activeElement !== el) el.value = String(GameState.avatar[spec.key]);
    }
  },

  buildDropdowns: function () {
    var wrap = document.getElementById("dressingDropdowns");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "dressingDropdowns";
      wrap.className = "dressing-dropdowns";
      document.body.appendChild(wrap);
    }
    this.dropdowns = {};
    for (var i = 0; i < this.dropdownSpec.length; i += 1) {
      var spec = this.dropdownSpec[i];
      var options = GameConfig.avatarOptions[spec.list] || [];
      var el = document.createElement("select");
      el.id = "dd-" + spec.key;
      el.className = "dressing-select";
      el.setAttribute("aria-label", spec.label);
      for (var o = 0; o < options.length; o += 1) {
        var item = options[o];
        var id = item.id !== undefined ? item.id : item.value;
        var opt = document.createElement("option");
        opt.value = String(id);
        opt.textContent = item.label || item.name || String(id);
        el.appendChild(opt);
      }
      el.value = String(GameState.avatar[spec.key]);
      (function (key, select) {
        select.addEventListener("change", function () {
          GameState.handleAction("avatar:" + key + ":" + select.value);
        });
      })(spec.key, el);
      wrap.appendChild(el);
      this.dropdowns[spec.key] = el;
    }
  },

  syncPalette: function () {
    if (typeof document === "undefined") return;
    var el = document.getElementById("paletteOverlay");
    if (!el) {
      el = document.createElement("div");
      el.id = "paletteOverlay";
      el.className = "palette-overlay";
      el.innerHTML =
        '<div class="palette-card" role="dialog" aria-label="自由調色盤">' +
        '<div class="palette-title">🎨 自由調色盤</div>' +
        '<div class="palette-field" id="paletteField"></div>' +
        '<label class="palette-row"><span>色相</span><input id="paletteHue" type="range" min="0" max="359" step="1"></label>' +
        '<label class="palette-row"><span>飽和</span><input id="paletteSat" type="range" min="0" max="100" step="1"></label>' +
        '<label class="palette-row"><span>明度</span><input id="paletteVal" type="range" min="0" max="100" step="1"></label>' +
        '<label class="palette-row"><span>色碼</span><input id="paletteHex" type="text" maxlength="7" spellcheck="false"></label>' +
        '<div class="palette-swatches" id="paletteSwatches"></div>' +
        '<div class="palette-actions">' +
        '<button type="button" class="palette-btn" id="paletteCancel">取消</button>' +
        '<button type="button" class="palette-btn primary" id="paletteDone">完成</button>' +
        '</div></div>';
      document.body.appendChild(el);
      this.bindPalette(el);
    }
    var open = GameState.scene === "dressing" && !!this.paletteOpen;
    el.style.display = open ? "flex" : "none";
    if (open) this.updatePaletteUI();
  },

  bindPalette: function (el) {
    var self = this;
    var hue = el.querySelector("#paletteHue");
    var sat = el.querySelector("#paletteSat");
    var val = el.querySelector("#paletteVal");
    var hexInput = el.querySelector("#paletteHex");
    var done = el.querySelector("#paletteDone");
    var cancel = el.querySelector("#paletteCancel");
    var swatches = el.querySelector("#paletteSwatches");
    var syncFromSliders = function () {
      var h = Number(hue.value);
      var s = Number(sat.value) / 100;
      var v = Number(val.value) / 100;
      var hex = self.hsvToHex(h, s, v);
      hexInput.value = hex.toUpperCase();
      self.setPaletteColor(hex);
    };
    hue.addEventListener("input", syncFromSliders);
    sat.addEventListener("input", syncFromSliders);
    val.addEventListener("input", syncFromSliders);
    hexInput.addEventListener("change", function () {
      var v = hexInput.value.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(v)) {
        if (v.charAt(0) !== "#") v = "#" + v;
        self.setPaletteColor(v);
      }
    });
    done.addEventListener("click", function () {
      self.closePalette(true);
    });
    cancel.addEventListener("click", function () {
      self.closePalette(false);
    });
    var quick = ["#e85d75", "#f4a6b8", "#f28c45", "#f4b942", "#b8d96b", "#49a783",
      "#7fd6c0", "#7cc4e8", "#3d8fd1", "#36548c", "#8c68bd", "#b9a3e3",
      "#c9a27e", "#3b3f4a", "#f2efe8", "#392b36", "#8b5e3c", "#e8bd55"];
    for (var i = 0; i < quick.length; i += 1) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "palette-swatch";
      b.style.background = quick[i];
      b.setAttribute("aria-label", quick[i]);
      (function (hex) {
        b.addEventListener("click", function () {
          self.setPaletteColor(hex);
        });
      })(quick[i]);
      swatches.appendChild(b);
    }
  },

  setPaletteColor: function (hex) {
    if (!this.paletteOpen) return;
    GameState.avatar[this.paletteOpen] = hex;
    this.updatePaletteUI();
  },

  hsvToHex: function (h, s, v) {
    var rgb = this.hsvToRgb(h, s, v);
    return "#" + hex(Math.round(rgb[0]), 2) + hex(Math.round(rgb[1]), 2) + hex(Math.round(rgb[2]), 2);
  },

  hsvToRgb: function (h, s, v) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(1, s));
    v = Math.max(0, Math.min(1, v));
    var c = v * s;
    var x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    var m = v - c;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  },

  updatePaletteUI: function () {
    var el = document.getElementById("paletteOverlay");
    if (!el || !this.paletteOpen) return;
    var key = this.paletteOpen;
    var value = GameState.avatar[key];
    var label = key === "hairColor" ? "髮色" : (key === "topColor" ? "上衣顏色" : "下身顏色");
    var field = el.querySelector("#paletteField");
    if (field) field.textContent = label;
    var h = 0, s = 0, v = 0;
    var parsed = this.hexToHsv(value);
    if (parsed) { h = parsed[0]; s = parsed[1]; v = parsed[2]; }
    el.querySelector("#paletteHue").value = Math.round(h);
    el.querySelector("#paletteSat").value = Math.round(s * 100);
    el.querySelector("#paletteVal").value = Math.round(v * 100);
    var hexInput = el.querySelector("#paletteHex");
    if (document.activeElement !== hexInput) hexInput.value = String(value).toUpperCase();
  },

  hexToHsv: function (hex) {
    var m = /^#?([0-9a-fA-F]{6})$/.exec(String(hex || ""));
    if (!m) return null;
    var n = parseInt(m[1], 16);
    var r = ((n >> 16) & 255) / 255;
    var g = ((n >> 8) & 255) / 255;
    var b = (n & 255) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var d = max - min;
    var hh = 0;
    if (d !== 0) {
      if (max === r) hh = ((g - b) / d) % 6;
      else if (max === g) hh = (b - r) / d + 2;
      else hh = (r - g) / d + 4;
      hh *= 60;
      if (hh < 0) hh += 360;
    }
    return [hh, max === 0 ? 0 : d / max, max];
  },

  openPalette: function (key) {
    this.paletteBackup = { key: key, value: GameState.avatar[key] };
    this.paletteOpen = key;
  },

  closePalette: function (commit) {
    if (!commit && this.paletteBackup) {
      GameState.avatar[this.paletteBackup.key] = this.paletteBackup.value;
    }
    this.paletteBackup = null;
    this.paletteOpen = null;
  },

  drawLobby: function () {
    Arena.draw();
    this.drawHud({ hideLives: true });
    if (GameState.stamps.every(Boolean)) {
      UI.button("前往頒獎台", "claim-award", 300, 590, 220, 38);
    }
  },

  drawRoomIntro: function () {
    this.drawBackdrop("#1d3a70", "#3b6db3");
    var hall = GameConfig.halls[GameState.hallIndex];
    var isBossHall = GameState.hallIndex === 4;
    this.drawHud({ hideLives: isBossHall });
    this.glassCard(100, 84, 760, 496, 0, 245);
    noStroke();
    fill(hall.color);
    rect(100, 84, 760, 14);
    rect(124, 124, 52, 52);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(124, 124, 52, 52);
    noStroke();
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(24);
    text(String(GameState.hallIndex + 1), 150, 151);
    this.title(hall.name, 480, 142, 38, "#16264a");
    fill("#3f5c8f");
    textAlign(CENTER, CENTER);
    textSize(17);
    text("學習主題：" + hall.topic, 480, 190);

    this.glassCard(178, 232, 604, 156, 0, 245, "#e1ecf9");
    fill("#1f3a68");
    textAlign(CENTER, CENTER);
    textSize(23);
    var introLine = hall.introLines[GameState.hallIntroIndex];
    if (introLine.length > 20) textSize(19);
    this.label(introLine, 480, 310);
    fill("#4f6490");
    textSize(14);
    this.label("館室說明 " + (GameState.hallIntroIndex + 1) + " / " + hall.introLines.length, 480, 366);
    for (var d = 0; d < hall.introLines.length; d += 1) {
      var active = d === GameState.hallIntroIndex;
      var sz = active ? 16 : 10;
      fill(d <= GameState.hallIntroIndex ? hall.color : "#b9c8de");
      rect(456 + d * 24 - sz / 2, 416 - sz / 2, sz, sz);
      stroke("#16264a");
      strokeWeight(2);
      noFill();
      rect(456 + d * 24 - sz / 2, 416 - sz / 2, sz, sz);
      noStroke();
    }
    if (GameState.hallIntroIndex === hall.introLines.length - 1) {
      UI.button("開始挑戰", "begin-hall", 345, 466, 270, 58);
    } else {
      UI.button("下一步", "next-hall-intro", 345, 466, 270, 58);
    }
    UI.button("返回島嶼", "back-to-lobby", 80, 590, 150, 40, "secondary");
  },

  drawHall: function () {
    var idx = GameState.hallIndex;
    if (this._activeHallIndex !== idx) {
      this._activeHallIndex = idx;
      if (idx === 0 && typeof EncyclopediaHall !== "undefined") EncyclopediaHall.phase = "idle";
      if (idx === 1 && typeof EnergyHall !== "undefined") EnergyHall.phase = "idle";
      if (idx === 2 && typeof RefereeHall !== "undefined") RefereeHall.phase = "idle";
      if (idx === 3 && typeof WorkshopHall !== "undefined") {
        WorkshopHall.phase = "idle";
        WorkshopHall.draggingId = null;
      }
      if (idx === 4 && typeof RallyHall !== "undefined") RallyHall.phase = "idle";
    }

    if (idx === 0 && typeof EncyclopediaHall !== "undefined") {
      if (EncyclopediaHall.phase === "idle") EncyclopediaHall.start();
      EncyclopediaHall.update();
      EncyclopediaHall.draw();
      UI.button("返回島嶼", "back-to-lobby", 24, 592, 140, 36, "secondary");
      return;
    }
    if (idx === 1 && typeof EnergyHall !== "undefined") {
      if (EnergyHall.phase === "idle") EnergyHall.start();
      EnergyHall.update();
      EnergyHall.draw();
      UI.button("返回島嶼", "back-to-lobby", 24, 592, 140, 36, "secondary");
      return;
    }
    if (idx === 2 && typeof RefereeHall !== "undefined") {
      if (RefereeHall.phase === "idle") RefereeHall.start();
      RefereeHall.update();
      RefereeHall.draw();
      UI.button("返回島嶼", "back-to-lobby", 24, 592, 140, 36, "secondary");
      return;
    }
    if (idx === 3 && typeof WorkshopHall !== "undefined") {
      if (WorkshopHall.phase === "idle") WorkshopHall.start();
      WorkshopHall.update();
      WorkshopHall.draw();
      UI.button("返回島嶼", "back-to-lobby", 24, 592, 140, 36, "secondary");
      return;
    }
    if (idx === 4 && typeof RallyHall !== "undefined") {
      if (RallyHall.phase === "idle") RallyHall.start();
      RallyHall.update();
      RallyHall.draw();
      UI.button("返回島嶼", "back-to-lobby", 24, 592, 140, 36, "secondary");
      return;
    }

    this.drawBackdrop("#1d3a70", "#3b6db3");
    var hall = GameConfig.halls[idx];
    this.drawHud({ hideLives: false });
    this.glassCard(100, 84, 760, 496, 0, 245);
    this.title(hall ? hall.name : "館室", 480, 142, 38, "#16264a");
    UI.button("返回島嶼", "back-to-lobby", 390, 500, 180, 44, "secondary");
  },

  spawnFireworkBurst: function () {
    var palette = ["#ffd43b", "#ff6b6b", "#4dabf7", "#69db7c", "#da77f2", "#ffffff"];
    var cx = random(180, 780);
    var cy = random(110, 250);
    for (var i = 0; i < 26; i += 1) {
      var ang = (TWO_PI * i) / 26 + random(-0.08, 0.08);
      var spd = random(1.8, 5.2);
      this._fireworks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: random(42, 75),
        color: palette[Math.floor(random(palette.length))]
      });
    }
  },

  drawSuccess: function () {
    var now = millis();
    if (!this._awardStartedAt) {
      this._awardStartedAt = now;
      this._fireworks = [];
      this.spawnFireworkBurst();
      this.spawnFireworkBurst();
    }
    var elapsed = now - this._awardStartedAt;
    if (elapsed < 2600 && frameCount % 28 === 0) {
      this.spawnFireworkBurst();
    }

    this.drawBackdrop("#142b3b", "#1e5b52");
    this.drawHud({ hideLives: true });
    this.glassCard(130, 76, 700, 512, 0, 248);
    this.title("全館制霸！集章王者", 480, 136, 40, "#16264a");
    fill("#2b6e56");
    textAlign(CENTER, CENTER);
    textSize(18);
    this.label("恭喜完成全部五個主題館室挑戰！", 480, 188);

    noStroke();
    for (var i = this._fireworks.length - 1; i >= 0; i -= 1) {
      var f = this._fireworks[i];
      f.x += f.vx;
      f.y += f.vy;
      f.vy += 0.07;
      f.life -= 1;
      fill(f.color);
      rect(f.x - 4, f.y - 4, 8, 8);
      if (f.life <= 0) this._fireworks.splice(i, 1);
    }

    if (typeof Avatar !== "undefined") {
      Avatar.draw(445, 445, 1.75, GameState.avatar, { facing: 1, walk: now / 220, noPet: true });
      Avatar.drawPet(575, 445, 1.15, GameState.avatar.pet, { walk: now / 180 });
    }

    var fireworksDone = elapsed >= 3200 && this._fireworks.length === 0;
    if (fireworksDone || elapsed >= 5200) {
      UI.button("再玩一次", "restart", 345, 512, 270, 56);
    } else {
      fill("#4f6490");
      textSize(15);
      this.label("頒獎煙火施放中...", 480, 536);
    }
  },

  drawFailure: function () {
    // 失敗後直接補滿愛心並返回 3D 島嶼（保留目前印章進度，不跳回舊版規則頁）
    GameState.lives = (typeof GameConfig !== "undefined" && GameConfig.initialLives) ? GameConfig.initialLives : 3;
    GameState.doorTransition = null;
    this._activeHallIndex = -1;
    GameState.scene = "lobby";
    if (typeof VoxelSea !== "undefined" && typeof VoxelSea.showToast === "function") {
      VoxelSea.showToast("愛心用完了！已直接返回島嶼並補滿愛心");
    }
  },

  handleAction: function (action) {
    if (action.indexOf("palette:") === 0) {
      this.openPalette(action.slice("palette:".length));
      return true;
    }
    if (action === "palette-close") {
      this.closePalette(true);
      return true;
    }
    return false;
  },

  hitArea: function (action, x, y, w, h) {
    UI.hitArea(action, x, y, w, h);
  }
};