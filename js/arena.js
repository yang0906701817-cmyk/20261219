var Arena = {
  portals: [
    { x: 110, y: 400, w: 128, h: 172, kind: "wood", side: false },
    { x: 345, y: 400, w: 128, h: 172, kind: "revolving", side: false },
    { x: 580, y: 400, w: 128, h: 172, kind: "swing", side: false },
    { x: 816, y: 412, w: 146, h: 172, kind: "sliding", side: true },
    { x: 816, y: 588, w: 146, h: 112, kind: "glass", side: true }
  ],
  doors: [
    { title: "桌球百科室", sub: "木質單開推門", kind: "wood", color: "#c9915a" },
    { title: "體能補給站", sub: "旋轉門", kind: "revolving", color: "#49a783" },
    { title: "球路反應室", sub: "雙開彈簧門", kind: "swing", color: "#f4b942" },
    { title: "球拍修復工坊", sub: "工坊橫拉門", kind: "sliding", color: "#e85d75" },
    { title: "實戰對打室", sub: "玻璃雙開拉門", kind: "glass", color: "#5fb8e8" }
  ],
  joystick: { x: 86, y: 548, radius: 46, active: false, dx: 0, dy: 0 },
  nearPortal: -1,
  enterCooldownUntil: 0,
  playerFacing: 1,
  playerWalk: 0,
  petPos: { x: 270, y: 452 },
  petWasMoving: false,

  update: function () {
    if (GameState.scene !== "lobby") return;
    if (GameState.doorTransition) return;
    var left = 0;
    var top = 0;
    if (!Chat.isInputFocused()) {
      left = (keyIsDown(LEFT_ARROW) || keyIsDown(65) ? -1 : 0) +
        (keyIsDown(RIGHT_ARROW) || keyIsDown(68) ? 1 : 0);
      top = (keyIsDown(UP_ARROW) || keyIsDown(87) ? -1 : 0) +
        (keyIsDown(DOWN_ARROW) || keyIsDown(83) ? 1 : 0);
    }
    left += this.joystick.dx;
    top += this.joystick.dy;
    var magnitude = Math.sqrt(left * left + top * top);
    if (magnitude > 1) {
      left /= magnitude;
      top /= magnitude;
    }
    var distance = Math.min(deltaTime || 16, 50) * 0.22;
    GameState.player.x = constrain(GameState.player.x + left * distance, 60, 760);
    GameState.player.y = constrain(GameState.player.y + top * distance, 436, 576);
    for (var j = 0; j < this.portals.length; j += 1) {
      var q = this.portals[j];
      if (q.side) {
        if (GameState.player.x > q.x - q.w / 2 - 14 && GameState.player.y < q.y + 20) {
          GameState.player.y = q.y + 20;
        }
      } else if (Math.abs(GameState.player.x - q.x) < q.w / 2 + 10 && GameState.player.y < q.y + 34) {
        GameState.player.y = q.y + 34;
      }
    }
    if (Math.abs(left) > 0.08) this.playerFacing = left > 0 ? 1 : -1;
    if (magnitude > 0.1) this.playerWalk += Math.min(deltaTime || 16, 50) / 1000;
    this.updatePet();

    this.nearPortal = -1;
    var best = 9999;
    for (var i = 0; i < this.portals.length; i += 1) {
      if (GameState.stamps[i]) continue;
      var portal = this.portals[i];
      var cx = portal.x;
      var cy = portal.y + 26;
      var d = Math.hypot(GameState.player.x - cx, GameState.player.y - cy);
      if (d < (portal.side ? 96 : 110) && d < best) {
        best = d;
        this.nearPortal = i;
      }
    }
  },

  confirmNearPortal: function () {
    if (GameState.scene !== "lobby" || GameState.doorTransition) return false;
    if (this.nearPortal < 0) return false;
    if (millis() < this.enterCooldownUntil) return true;
    this.enterCooldownUntil = millis() + 900;
    GameState.handleAction("open-room-" + this.nearPortal);
    return true;
  },

  updatePet: function () {
    var p = GameState.player;
    var targetX = p.x - this.playerFacing * 50;
    var targetY = Math.min(p.y + 6, 575);
    var px = this.petPos.x;
    var py = this.petPos.y;
    var dx = targetX - px;
    var dy = targetY - py;
    var d = Math.hypot(dx, dy);
    this.petWasMoving = d > 2;
    if (d > 0.5) {
      var step = Math.min(d, d * 0.12 + 0.35);
      this.petPos.x = px + dx / d * step;
      this.petPos.y = py + dy / d * step;
    }
  },

  enterFromClick: function (x, y) {
    if (GameState.scene !== "lobby" || GameState.doorTransition) return false;
    for (var i = 0; i < this.portals.length; i += 1) {
      if (GameState.stamps[i]) continue;
      var p = this.portals[i];
      if (x >= p.x - p.w / 2 && x <= p.x + p.w / 2 && y >= p.y - p.h - 36 && y <= p.y + 12) {
        if (millis() < this.enterCooldownUntil) return true;
        this.enterCooldownUntil = millis() + 900;
        GameState.handleAction("open-room-" + i);
        return true;
      }
    }
    return false;
  },

  pointerDown: function (x, y) {
    var joystick = this.joystick;
    if (dist(x, y, joystick.x, joystick.y) > joystick.radius + 24) return false;
    joystick.active = true;
    this.pointerMove(x, y);
    return true;
  },

  pointerMove: function (x, y) {
    var joystick = this.joystick;
    if (!joystick.active) return;
    var dx = x - joystick.x;
    var dy = y - joystick.y;
    var magnitude = Math.sqrt(dx * dx + dy * dy);
    if (magnitude > joystick.radius) {
      dx = dx / magnitude * joystick.radius;
      dy = dy / magnitude * joystick.radius;
    }
    joystick.dx = dx / joystick.radius;
    joystick.dy = dy / joystick.radius;
  },

  pointerUp: function () {
    this.joystick.active = false;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
  },

  draw: function () {
    rectMode(CORNER);
    noStroke();
    this.drawGym();
    this.drawWallDecor();
    this.drawRoomSign();
    this.drawDoors();
    this.drawPlayerAndPet();
    this.drawInteractionHint();
    this.drawJoystick();
    this.drawDoorTransition();
  },

  softShadow: function (x, y, w, h, r, strength) {
    noStroke();
    var s = strength || 1;
    fill(10, 18, 38, Math.min(165, Math.round(95 * s)));
    rect(x + 5, y + 5, w, h);
  },

  glassCard: function (x, y, w, h, r, alpha, tint) {
    this.softShadow(x, y, w, h, 0, 1);
    noStroke();
    fill(255, 253, 245, alpha || 240);
    rect(x, y, w, h);
    if (tint) {
      fill(tint);
      rect(x + 4, y + 4, w - 8, h - 8);
    }
    fill(255, 255, 255, 110);
    rect(x + 4, y + 4, w - 8, Math.min(12, h * 0.2));
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(x, y, w, h);
    noStroke();
  },

  drawGym: function () {
    noStroke();
    var i;
    var bands = 8;
    for (i = 0; i < bands; i += 1) {
      fill(lerpColor(color("#fffdf6"), color("#dbe9fb"), i / (bands - 1)));
      rect(0, i * (66 / bands), 960, 66 / bands + 1);
    }
    for (i = 0; i < 16; i += 1) {
      fill("#b8cbe2");
      rect(i * 64, 0, 4, 58);
    }
    var lights = [[70, 20, 190], [356, 20, 190], [640, 20, 150]];
    for (i = 0; i < lights.length; i += 1) {
      var l = lights[i];
      fill("#16264a");
      rect(l[0] - 2, l[1] - 2, l[2] + 4, 14);
      fill("#fff6cc");
      rect(l[0], l[1], l[2], 10);
    }
    fill("#9db6d6");
    rect(0, 58, 960, 8);

    for (i = 0; i < 8; i += 1) {
      fill(lerpColor(color("#dcebfa"), color("#c3dbf5"), i / 7));
      rect(0, 66 + i * 29.5, 960, 30);
    }
    fill(255, 255, 255, 42);
    quad(300, 66, 420, 66, 300, 302, 190, 302);
    fill(255, 255, 255, 28);
    quad(450, 66, 520, 66, 400, 302, 340, 302);

    fill("#9b7550");
    rect(0, 296, 960, 8);
    for (i = 0; i < 15; i += 1) {
      var px = i * 46;
      fill(i % 2 === 0 ? "#d2a87b" : "#dfb78b");
      rect(px, 304, 46, 92);
      fill("#a9815d");
      rect(px, 304, 4, 92);
      fill("#e8c8a2");
      rect(px + 8, 312, 32, 8);
    }
    fill("#8b6543");
    rect(0, 395, 960, 6);

    fill("#d4e4f7");
    quad(690, 66, 960, 30, 960, 302, 690, 302);
    for (i = 0; i < 7; i += 1) {
      fill(i % 2 === 0 ? "#cfa579" : "#dcb488");
      quad(690 + i * 39, 302, 690 + i * 39 + 39, 302, 690 + i * 39 + 39, 396.4, 690 + i * 39, 400);
      fill("#9b7550");
      quad(690 + i * 39, 302, 690 + i * 39 + 4, 302, 690 + i * 39 + 4, 400, 690 + i * 39, 400);
    }

    fill("#1e4e7d");
    rect(0, 400, 960, 240);
    for (var r = 0; r < 6; r += 1) {
      for (var c = 0; c < 12; c += 1) {
        var base = (r + c) % 2 === 0 ? "#3f86c8" : "#3377b6";
        fill("#1b456e");
        rect(c * 80, 400 + r * 40, 80, 40);
        fill(base);
        rect(c * 80 + 3, 400 + r * 40 + 3, 74, 34);
        fill(255, 255, 255, 28);
        rect(c * 80 + 6, 400 + r * 40 + 6, 68, 6);
      }
    }
    fill(255, 255, 255, 185);
    rect(0, 424, 690, 4);
    rect(0, 590, 690, 4);
    rect(56, 424, 3, 170);
    rect(634, 424, 3, 170);
    stroke(255, 255, 255, 165);
    strokeWeight(4);
    noFill();
    rect(255, 472, 180, 72);
    noStroke();
  },

  drawWallDecor: function () {
    noStroke();
    fill("#0a1226");
    rect(624, 226, 56, 56);
    fill("#ffffff");
    rect(621, 223, 56, 56);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(621, 223, 56, 56);
    noStroke();
    fill("#1f4d86");
    rect(647, 232, 4, 22);
    rect(649, 249, 16, 4);
    fill("#e85d75");
    rect(646, 248, 6, 6);

    fill("#8f6b4a");
    rect(744, 322, 170, 10);
    stroke("#16264a");
    strokeWeight(2);
    noFill();
    rect(744, 322, 170, 10);
    noStroke();
    fill("#ffd43b");
    rect(774, 294, 20, 24);
    fill("#ffffff");
    rect(836, 296, 20, 22);
    fill("#3d8fd1");
    rect(876, 300, 16, 18);

    fill("#0a1226");
    rect(714, 210, 96, 82);
    fill("#2f66ac");
    rect(710, 206, 96, 82);
    stroke("#ffffff");
    strokeWeight(3);
    noFill();
    rect(710, 206, 96, 82);
    noStroke();
    fill("#ffe08a");
    textAlign(CENTER, CENTER);
    textSize(11);
    text("[ 活力桌球 ]", 758, 224);
    fill("#e85d75");
    rect(728, 240, 22, 26);
    fill("#f4b942");
    rect(768, 242, 18, 18);

    fill("#0a1226");
    rect(28, 400, 42, 8);
    fill("#c98a5a");
    rect(26, 366, 40, 36);
    stroke("#16264a");
    strokeWeight(2.5);
    noFill();
    rect(26, 366, 40, 36);
    noStroke();
    fill("#3f9474");
    rect(20, 336, 52, 32);
    fill("#55ab88");
    rect(26, 342, 22, 16);

    fill("#0a1226");
    rect(628, 384, 62, 22);
    fill("#26375c");
    rect(624, 380, 62, 22);
    fill("#e85d75");
    rect(634, 372, 42, 10);
  },

  drawRoomSign: function () {
    noStroke();
    fill("#16264a");
    rect(110, 58, 5, 22);
    rect(476, 58, 5, 22);

    this.softShadow(30, 76, 500, 106, 0, 1.2);
    fill("#1f4d86");
    rect(30, 76, 500, 106);
    stroke("#ffffff");
    strokeWeight(4);
    noFill();
    rect(30, 76, 500, 106);
    noStroke();
    fill(255, 255, 255, 32);
    rect(38, 84, 484, 18);

    textAlign(CENTER, CENTER);
    textSize(30);
    fill("#0a1226");
    text("製霸球館 · 桌球夢工廠", 283, 121);
    fill("#ffe08a");
    text("製霸球館 · 桌球夢工廠", 280, 118);
    fill("#cfe4ff");
    textSize(13);
    text("TABLE TENNIS DREAM FACTORY  [ 主場館大廳 ]", 280, 154);

    fill("#e85d75");
    rect(50, 122, 18, 24);
    fill("#f4b942");
    rect(478, 116, 14, 14);

    this.glassCard(546, 74, 142, 104, 0, 245, "#16264a");
    fill("#ff9db0");
    textAlign(CENTER, CENTER);
    textSize(11);
    text("今日挑戰進度", 617, 96);
    fill("#fff6e0");
    textSize(26);
    text(GameState.stamps.filter(Boolean).length + " / " + GameConfig.stampCount, 617, 124);
    for (var s = 0; s < GameConfig.stampCount; s += 1) {
      var sx = 574 + s * 20;
      fill(GameState.stamps[s] ? "#ffd95a" : "#2b4270");
      rect(sx - 6, 146, 12, 12);
      stroke("#16264a");
      strokeWeight(2);
      noFill();
      rect(sx - 6, 146, 12, 12);
      noStroke();
    }

    stroke("#ffffff");
    strokeWeight(3);
    line(700, 60, 960, 44);
    noStroke();
    var colors = ["#e85d75", "#f4b942", "#49a783", "#3d8fd1", "#8c68bd", "#f28c45", "#5fb8e8", "#e85d75"];
    for (var f = 0; f < 8; f += 1) {
      var fx = 712 + f * 31;
      var fy = 60 - f * 2;
      fill(colors[f]);
      triangle(fx, fy, fx + 20, fy - 1, fx + 8, fy + 22);
    }
  },

  drawDoors: function () {
    var transition = GameState.doorTransition;
    for (var i = 0; i < this.portals.length; i += 1) {
      var p = this.portals[i];
      var info = this.doors[i];
      var complete = GameState.stamps[i];
      var reveal = 0;
      if (transition && transition.roomIndex === i) {
        reveal = constrain((millis() - transition.startedAt - 180) / 620, 0, 1);
      }
      var hover = this.nearPortal === i ? 1 : 0;
      if (p.side) this.drawSideDoor(p, info, reveal, hover, complete);
      else this.drawBackDoor(p, info, reveal, hover, complete);
    }
  },

  drawNameplate: function (cx, y, w, title, complete, pulse) {
    noStroke();
    fill("#0a1226");
    rect(cx - w / 2 + 3, y + 3, w, 28);
    fill(complete ? "#32805b" : (pulse ? "#2c5fa3" : "#1f4d86"));
    rect(cx - w / 2, y, w, 28);
    stroke("#ffffff");
    strokeWeight(2.5);
    noFill();
    rect(cx - w / 2, y, w, 28);
    noStroke();
    fill("#ffffff");
    textAlign(CENTER, CENTER);
    textSize(13);
    text(complete ? title + " ✓" : title, cx, y + 14);
  },

  drawBackDoor: function (p, info, reveal, hover, complete) {
    var w = p.w;
    var h = p.h;
    var x = p.x - w / 2;
    var base = p.y;
    var top = base - h + 4;
    var innerH = h - 8;
    noStroke();
    fill("#0a1226");
    rect(x - 2, base + 7, w + 8, 12);
    fill("#fffdf5");
    rect(x - 4, base + 5, w + 8, 12);
    this.softShadow(x - 10, top - 8, w + 20, innerH + 16, 0, 1.3);
    fill(hover ? "#fff3c4" : "#ffffff");
    rect(x - 10, top - 8, w + 20, innerH + 16);
    fill("#9db6d6");
    rect(x - 4, top - 2, w + 8, innerH + 4);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(x - 10, top - 8, w + 20, innerH + 16);
    noStroke();

    fill(complete ? "#bde8d0" : "#fff8d6");
    rect(x, top + 4, w, innerH - 8);
    if (reveal > 0) {
      fill("#fffdf0");
      rect(x + 6, top + 10, w - 12, innerH - 20);
    }
    if (info.kind === "glass") this.drawGlassDoors(x, top + 4, w, innerH - 8, reveal);
    else if (info.kind === "wood") this.drawWoodDoor(x, top + 4, w, innerH - 8, reveal);
    else this.drawRevolvingDoor(x, top + 4, w, innerH - 8, reveal);
    if (complete) {
      fill(255, 255, 255, 195);
      rect(x, top + 4, w, innerH - 8);
      fill("#1f6b4a");
      textAlign(CENTER, CENTER);
      textSize(15);
      text("✓ 已集章", p.x, top + innerH / 2);
    }
    this.drawNameplate(p.x, top - 38, w + 8, info.title, complete, hover);
    textSize(11);
    var subW = textWidth(info.sub) + 18;
    fill("#fffdf5");
    rect(p.x - subW / 2, base + 6, subW, 16);
    stroke("#16264a");
    strokeWeight(2);
    noFill();
    rect(p.x - subW / 2, base + 6, subW, 16);
    noStroke();
    fill("#1f4d86");
    textAlign(CENTER, CENTER);
    text(info.sub, p.x, base + 14);
  },

  drawGlassDoors: function (x, y, w, h, reveal) {
    var slide = reveal * (w / 2 - 12);
    this.drawGlassPanel(x + 3 - slide, y + 3, w / 2 - 6, h - 6, 1);
    this.drawGlassPanel(x + w / 2 + 3 + slide, y + 3, w / 2 - 6, h - 6, -1);
  },

  drawGlassPanel: function (x, y, w, h, dir) {
    noStroke();
    fill(150, 210, 245, 185);
    rect(x, y, w, h);
    fill(255, 255, 255, 120);
    rect(x + 5, y + 8, w - 12, 18);
    stroke("#2b5d8c");
    strokeWeight(3);
    noFill();
    rect(x, y, w, h);
    noStroke();
    fill("#16264a");
    rect(dir > 0 ? x + w - 12 : x + 6, y + h / 2 - 16, 6, 32);
    fill("#f28c45");
    rect(x + w / 2 - 8, y + 26, 16, 16);
  },

  drawWoodDoor: function (x, y, w, h, reveal) {
    var skew = -reveal * 30;
    noStroke();
    fill("#8b5e3c");
    rect(x, y, w, h);
    fill("#c9915a");
    quad(x + 4, y + 4, x + w - 4, y + 4 + skew, x + w - 4, y + h - 4 + skew, x + 4, y + h - 4);
    stroke("#16264a");
    strokeWeight(2.5);
    noFill();
    quad(x + 4, y + 4, x + w - 4, y + 4 + skew, x + w - 4, y + h - 4 + skew, x + 4, y + h - 4);
    noStroke();
    fill("#f4b942");
    rect(x + w - 22, y + h / 2 - 6 + skew / 2, 10, 12);
    fill("#f5f2e9");
    rect(x + w / 2 - 16, y + 30 + skew / 2, 32, 24);
    fill("#1f4d86");
    textAlign(CENTER, CENTER);
    textSize(13);
    text("百", x + w / 2, y + 42 + skew / 2);
  },

  drawRevolvingDoor: function (x, y, w, h, reveal) {
    var cx = x + w / 2;
    var cy = y + h / 2;
    var r = w / 2 - 8;
    noStroke();
    fill("#d8eefc");
    rect(x + 6, y + 10, w - 12, h - 20);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(x + 6, y + 10, w - 12, h - 20);
    noStroke();
    push();
    translate(cx, cy);
    rotate(reveal * 1.6);
    for (var i = 0; i < 3; i += 1) {
      push();
      rotate(i * TWO_PI / 3);
      fill(73, 167, 131, 210);
      rect(-4, -r + 8, 8, r * 2 - 16);
      pop();
    }
    fill("#f4b942");
    rect(-8, -8, 16, 16);
    pop();
  },

  drawSideDoor: function (p, info, reveal, hover, complete) {
    var w = p.w;
    var h = p.h;
    var x = p.x - w / 2;
    var base = p.y;
    var top = base - h + 6;
    var innerH = h - 10;
    noStroke();
    fill("#fffdf5");
    rect(x - 4, base + 7, w + 8, 12);
    this.softShadow(x - 11, top - 7, w + 22, innerH + 18, 0, 1.2);
    fill(hover ? "#fff3c4" : "#ffffff");
    rect(x - 11, top - 7, w + 22, innerH + 18);
    fill("#9db6d6");
    rect(x - 5, top - 1, w + 10, innerH + 6);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(x - 11, top - 7, w + 22, innerH + 18);
    noStroke();

    fill("#fff8d6");
    rect(x, top + 5, w, innerH - 10);
    if (info.kind === "swing") this.drawSwingDoors(x + 6, top + 8, w - 12, innerH - 16, reveal);
    else this.drawSlidingDoor(x + 6, top + 8, w - 12, innerH - 16, reveal);
    if (complete) {
      fill(255, 255, 255, 195);
      rect(x, top + 5, w, innerH - 10);
      fill("#1f6b4a");
      textAlign(CENTER, CENTER);
      textSize(15);
      text("✓ 已集章", p.x, top + innerH / 2);
    }
    this.drawNameplate(p.x, top - 36, w + 12, info.title, complete, hover);
    textSize(11);
    var subW = textWidth(info.sub) + 18;
    fill("#fffdf5");
    rect(p.x - subW / 2, base + 6, subW, 16);
    stroke("#16264a");
    strokeWeight(2);
    noFill();
    rect(p.x - subW / 2, base + 6, subW, 16);
    noStroke();
    fill("#1f4d86");
    textAlign(CENTER, CENTER);
    text(info.sub, p.x, base + 14);
  },

  drawSwingDoors: function (x, y, w, h, reveal) {
    var half = w / 2;
    noStroke();
    var lw = half * (1 - reveal * 0.74);
    fill("#f4b942");
    quad(x, y, x + lw, y + reveal * 12, x + lw, y + h - reveal * 10, x, y + h);
    var rw = half * (1 - reveal * 0.74);
    var rx = x + w - rw;
    fill("#f4b942");
    quad(rx, y + reveal * 12, x + w, y, x + w, y + h, rx, y + h - reveal * 10);
    stroke("#16264a");
    strokeWeight(2.5);
    noFill();
    quad(x, y, x + lw, y + reveal * 12, x + lw, y + h - reveal * 10, x, y + h);
    quad(rx, y + reveal * 12, x + w, y, x + w, y + h, rx, y + h - reveal * 10);
    noStroke();
  },

  drawSlidingDoor: function (x, y, w, h, reveal) {
    var shift = reveal * (w * 0.42);
    noStroke();
    fill("#16264a");
    rect(x - 6, y - 8, w + 12, 7);
    fill("#e07a8e");
    rect(x - shift, y, w / 2 + 4, h);
    fill("#fff3f5");
    textAlign(CENTER, CENTER);
    textSize(12);
    text("修復", x + w / 4 - shift, y + h / 2);
    fill("#e07a8e");
    rect(x + w / 2 - 4 + shift, y, w / 2 + 4, h);
    fill("#fff3f5");
    text("工坊", x + w * 3 / 4 + shift, y + h / 2);
    stroke("#16264a");
    strokeWeight(2.5);
    noFill();
    rect(x - shift, y, w / 2 + 4, h);
    rect(x + w / 2 - 4 + shift, y, w / 2 + 4, h);
    noStroke();
  },

  drawPlayerAndPet: function () {
    noStroke();
    var p = GameState.player;
    fill(10, 18, 38, 120);
    rect(p.x - 28, p.y - 4, 56, 12);
    Avatar.draw(p.x, p.y, 0.95, GameState.avatar, {
      facing: this.playerFacing,
      walk: this.playerWalk,
      noPet: true
    });

    var pet = this.petPos;
    var moving = this.petWasMoving;
    fill(10, 18, 38, 100);
    rect(pet.x - 16, pet.y - 2, 32, 8);
    push();
    var hop = moving ? Math.abs(Math.sin(millis() / 110)) * 6 : 0;
    translate(pet.x, pet.y - hop);
    scale(this.playerFacing, 1);
    if (typeof PixelSprites !== "undefined" && PixelSprites.drawPetDog) {
      PixelSprites.drawPetDog(0, -14, moving ? 0.4 : 0);
    } else {
      Avatar.drawPet(0, 0, 0.8, GameState.avatar.pet, { walk: moving ? millis() / 140 : 0 });
    }
    pop();

    textAlign(CENTER, CENTER);
    textSize(12);
    var name = Avatar.petName(GameState.avatar.pet);
    var nw = textWidth(name) + 20;
    fill("#0a1226");
    rect(pet.x - nw / 2 + 2, pet.y - 52, nw, 20);
    fill("#fffdf5");
    rect(pet.x - nw / 2, pet.y - 54, nw, 20);
    stroke("#16264a");
    strokeWeight(2);
    noFill();
    rect(pet.x - nw / 2, pet.y - 54, nw, 20);
    noStroke();
    fill("#1f4d86");
    text(name, pet.x, pet.y - 44);

    var label = "你";
    var lw = textWidth(label) + 20;
    fill("#0a1226");
    rect(p.x - lw / 2 + 2, p.y - 126, lw, 22);
    fill("#1f4d86");
    rect(p.x - lw / 2, p.y - 128, lw, 22);
    stroke("#ffffff");
    strokeWeight(2);
    noFill();
    rect(p.x - lw / 2, p.y - 128, lw, 22);
    noStroke();
    fill("#ffffff");
    text(label, p.x, p.y - 117);
  },

  drawInteractionHint: function () {
    if (this.nearPortal < 0 || GameState.doorTransition) return;
    var p = this.portals[this.nearPortal];
    var info = this.doors[this.nearPortal];
    var label = "進入「" + info.title + "」";
    var sub = "點擊這扇門・空白鍵／Enter 進入";
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(14);
    var tw = Math.max(textWidth(label) + 66, textWidth(sub) + 30);
    var hx = constrain(p.x, tw / 2 + 10, 650 - tw / 2);
    var hy = p.side ? p.y + 44 : p.y + 46;
    if (hy + 36 > 636) hy = 636 - 36;
    fill("#0a1226");
    rect(hx - tw / 2 + 3, hy - 14, tw, 44);
    fill("#fffdf5");
    rect(hx - tw / 2, hy - 17, tw, 44);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(hx - tw / 2, hy - 17, tw, 44);
    noStroke();
    fill("#1f4d86");
    rect(hx - tw / 2 + 10, hy - 8, 22, 22);
    fill("#ffffff");
    textSize(12);
    text("→", hx - tw / 2 + 21, hy + 3);
    fill("#1f4d86");
    textSize(14);
    text(label, hx + 10, hy + 1);
    fill("#5b6b88");
    textSize(10);
    text(sub, hx, hy + 19);
  },

  drawJoystick: function () {
    var joystick = this.joystick;
    noStroke();
    fill("#0a1226");
    rect(joystick.x - joystick.radius - 8, joystick.y - joystick.radius - 8, joystick.radius * 2 + 22, joystick.radius * 2 + 22);
    fill("#fffdf5");
    rect(joystick.x - joystick.radius - 12, joystick.y - joystick.radius - 12, joystick.radius * 2 + 24, joystick.radius * 2 + 24);
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(joystick.x - joystick.radius - 12, joystick.y - joystick.radius - 12, joystick.radius * 2 + 24, joystick.radius * 2 + 24);
    noStroke();
    var kx = joystick.x + joystick.dx * joystick.radius * 0.55;
    var ky = joystick.y + joystick.dy * joystick.radius * 0.55;
    fill("#b87f14");
    rect(kx - 17, ky - 14, 34, 34);
    fill("#f4b942");
    rect(kx - 17, ky - 17, 34, 34);
    stroke("#16264a");
    strokeWeight(2.5);
    noFill();
    rect(kx - 17, ky - 17, 34, 34);
    noStroke();
    textAlign(CENTER, CENTER);
    textSize(13);
    fill("#ffffff");
    text("拖曳移動", joystick.x, joystick.y + joystick.radius + 24);
    var tip = "方向鍵／WASD 移動 空白鍵／Enter 進門";
    textSize(12);
    var tw = textWidth(tip) + 26;
    fill("#0a1226");
    rect(640 - tw / 2 + 2, 620, tw, 22);
    fill("#fffdf5");
    rect(640 - tw / 2, 617, tw, 22);
    stroke("#16264a");
    strokeWeight(2.5);
    noFill();
    rect(640 - tw / 2, 617, tw, 22);
    noStroke();
    fill("#1f4d86");
    text(tip, 640, 628);
  },

  drawDoorTransition: function () {
    var t = GameState.doorTransition;
    if (!t) return;
    var elapsed = millis() - t.startedAt;
    var alpha = constrain((elapsed - 260) / 860, 0, 1);
    noStroke();
    fill(16, 26, 54, alpha * 255);
    rect(0, 0, 960, 640);
    if (alpha > 0.12) {
      var cardAlpha = constrain((elapsed - 360) / 500, 0, 1);
      var cx = 480;
      var cy = 320;
      var card = this.doors[t.roomIndex];
      fill(10, 18, 38, cardAlpha * 180);
      rect(cx - 185, cy - 49, 380, 108);
      fill(255, 253, 245, cardAlpha * 245);
      rect(cx - 190, cy - 54, 380, 108);
      stroke(card.color);
      strokeWeight(4);
      noFill();
      rect(cx - 190, cy - 54, 380, 108);
      noStroke();
      fill(card.color);
      rect(cx - 8, cy - 38, 16, 16);
      fill(31, 77, 134, cardAlpha * 255);
      textAlign(CENTER, CENTER);
      textSize(28);
      text(card.title, cx, cy - 4);
      fill(100, 120, 152, cardAlpha * 255);
      textSize(13);
      text(card.sub + " 推開門，準備進入挑戰……", cx, cy + 28);
    }
  }
};