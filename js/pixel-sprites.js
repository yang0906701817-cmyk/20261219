// 依附圖像素精靈表建立的向量像素繪製器（已同步 VoxelSea 島嶼人物與寵物造型）
var PixelSprites = {
  textures: {},

  hexToCss: function (hex, fallback) {
    if (typeof hex === "number") {
      return "#" + ("000000" + hex.toString(16)).slice(-6);
    }
    return hex || fallback || "#ffffff";
  },

  // 若你有把附圖裁成獨立 PNG 放進 assets/sprites/，可在這裡登記檔名
  loadAll: function () {
    if (typeof loadImage !== "function") return;
    var files = {
      cloud: "assets/sprites/cloud.png",
      cone: "assets/sprites/cone.png",
      fence: "assets/sprites/fence.png",
      table: "assets/sprites/pingpong_table.png",
      coachNormal: "assets/sprites/coach_normal.png",
      coachOk: "assets/sprites/coach_ok.png",
      brick: "assets/sprites/brick.png",
      grass: "assets/sprites/grass.png",
      player: "assets/sprites/player.png",
      pet: "assets/sprites/pet.png"
    };
    Object.keys(files).forEach(function (k) {
      loadImage(
        files[k],
        function (img) { PixelSprites.textures[k] = img; },
        function () {}
      );
    });
  },

  drawPixelCloud: function (cx, cy, scale, variant) {
    var s = scale || 1;
    var v = variant || 0;
    if (this.textures.cloud) {
      image(this.textures.cloud, cx - 54 * s, cy - 26 * s, 108 * s, 52 * s);
      return;
    }

    var puffs =
      v === 1
        ? [
            { x: -34, y: 6, r: 16 },
            { x: -16, y: -6, r: 21 },
            { x: 6, y: -12, r: 24 },
            { x: 28, y: -2, r: 19 },
            { x: 44, y: 8, r: 13 }
          ]
        : v === 2
          ? [
              { x: -42, y: 10, r: 12 },
              { x: -22, y: 2, r: 17 },
              { x: 0, y: -8, r: 20 },
              { x: 22, y: 1, r: 16 },
              { x: 38, y: 9, r: 12 }
            ]
          : [
              { x: -26, y: 7, r: 15 },
              { x: -6, y: -7, r: 22 },
              { x: 18, y: -3, r: 18 },
              { x: 34, y: 7, r: 13 }
            ];

    var step = Math.max(2, Math.round(3 * s));
    var snap = function (n) { return Math.round(n / step) * step; };

    noStroke();
    fill("#3b5ea8");
    for (var i = 0; i < puffs.length; i += 1) {
      var p = puffs[i];
      rect(
        snap(cx + (p.x - p.r) * s - step),
        snap(cy + (p.y - p.r) * s - step),
        snap(p.r * 2 * s + step * 2),
        snap(p.r * 2 * s + step * 2)
      );
    }
    rect(snap(cx - 42 * s), snap(cy + 10 * s), snap(84 * s), snap(12 * s));

    fill("#b8d8f8");
    for (var j = 0; j < puffs.length; j += 1) {
      var p2 = puffs[j];
      rect(
        snap(cx + (p2.x - p2.r * 0.85) * s),
        snap(cy + (p2.y - p2.r * 0.65) * s),
        snap(p2.r * 1.7 * s),
        snap(p2.r * 1.55 * s)
      );
    }
    rect(snap(cx - 38 * s), snap(cy + 9 * s), snap(76 * s), snap(9 * s));

    fill("#f7fbff");
    for (var k = 0; k < puffs.length; k += 1) {
      var p3 = puffs[k];
      rect(
        snap(cx + (p3.x - p3.r * 0.72) * s),
        snap(cy + (p3.y - p3.r * 0.82) * s),
        snap(p3.r * 1.45 * s),
        snap(p3.r * 1.05 * s)
      );
    }
  },

  drawBrickTile: function (x, y, s) {
    if (this.textures.brick) {
      image(this.textures.brick, x, y, s, s);
      return;
    }
    noStroke();
    fill("#c85a32");
    rect(x, y, s, s);
    fill("#e07a4f");
    rect(x + 2, y + 2, s / 2 - 3, s / 2 - 3);
    rect(x + s / 2 + 1, y + s / 2 + 1, s / 2 - 3, s / 2 - 3);
    fill("#6e2c16");
    rect(x, y + s / 2 - 1, s, 2);
    rect(x + s / 2 - 1, y, 2, s / 2);
    rect(x + s / 4, y + s / 2, 2, s / 2);
  },

  drawGrassTile: function (x, y, s) {
    if (this.textures.grass) {
      image(this.textures.grass, x, y, s, s);
      return;
    }
    noStroke();
    fill("#7c4d2b");
    rect(x, y, s, s);
    fill("#51cf66");
    rect(x, y, s, Math.max(6, s * 0.28));
    fill("#2b8a3e");
    for (var i = 0; i < s; i += 8) rect(x + i, y + 4, 4, 4);
  },

  drawObstacle: function (kind, cx, bottomY, w, h) {
    if (kind === "cone" && this.textures.cone) {
      image(this.textures.cone, cx - w / 2, bottomY - h, w, h);
      return;
    }
    if (kind === "fence" && this.textures.fence) {
      image(this.textures.fence, cx - w / 2, bottomY - h, w, h);
      return;
    }
    if (kind === "table" && this.textures.table) {
      image(this.textures.table, cx - w / 2, bottomY - h, w, h);
      return;
    }
    noStroke();
    if (kind === "fence") {
      fill("#8b5a2b");
      rect(cx - w / 2, bottomY - h + 8, w, 8);
      rect(cx - w / 2, bottomY - h * 0.45, w, 8);
      for (var px = cx - w / 2 + 2; px < cx + w / 2 - 4; px += 12) {
        rect(px, bottomY - h, 8, h);
      }
      fill("#40c057");
      rect(cx - w / 2 + 4, bottomY - 12, 8, 12);
    } else if (kind === "table") {
      fill("#2f9e44");
      rect(cx - w / 2, bottomY - h + 10, w, 16, 2);
      fill("#495057");
      rect(cx - w / 2 + 6, bottomY - h + 26, 5, h - 26);
      rect(cx + w / 2 - 11, bottomY - h + 26, 5, h - 26);
      fill("#ffffff");
      rect(cx - 2, bottomY - h + 4, 4, 14);
    } else {
      fill("#f76707");
      triangle(cx, bottomY - h, cx - w / 2, bottomY - 6, cx + w / 2, bottomY - 6);
      fill("#ffffff");
      rect(cx - w * 0.24, bottomY - h * 0.56, w * 0.48, 7);
      fill("#343a40");
      rect(cx - w / 2 - 2, bottomY - 6, w + 4, 6);
    }
  },

  drawCoach: function (cx, bottomY, cleared) {
    var tex = cleared ? this.textures.coachOk : this.textures.coachNormal;
    if (tex) {
      image(tex, cx - 28, bottomY - 72, 56, 72);
      return;
    }
    noStroke();
    fill("#3b2f2f");
    rect(cx - 12, bottomY - 68, 24, 10);
    fill("#ffd8a8");
    rect(cx - 11, bottomY - 58, 22, 18);
    fill("#212529");
    rect(cx - 7, bottomY - 51, 4, 4);
    rect(cx + 3, bottomY - 51, 4, 4);
    fill(cleared ? "#2b8a3e" : "#fcc419");
    rect(cx - 14, bottomY - 40, 28, 24);
    fill("#343a40");
    rect(cx - 11, bottomY - 16, 9, 16);
    rect(cx + 2, bottomY - 16, 9, 16);
    if (cleared) {
      fill("#ffffff");
      rect(cx + 16, bottomY - 64, 20, 20, 3);
      stroke("#2b8a3e");
      strokeWeight(3);
      line(cx + 19, bottomY - 54, cx + 24, bottomY - 49);
      line(cx + 24, bottomY - 49, cx + 33, bottomY - 60);
      noStroke();
    }
  },

  // 與 3D 島嶼主角同步：衣服顏色、款式、頭飾、背後桌球拍
  drawLockerPlayer: function (cx, bottomY, blink) {
    if (blink) return;
    if (this.textures.player) {
      image(this.textures.player, cx - 24, bottomY - 60, 48, 60);
      return;
    }

    var vs = typeof VoxelSea !== "undefined" ? VoxelSea : null;
    var styleIdx = vs ? (vs.styleIndex || 0) : 0;
    var colObj = vs && vs.colors ? (vs.colors[vs.colorIndex || 0] || vs.colors[0]) : null;
    var hatObj = vs && vs.hats ? (vs.hats[vs.hatIndex || 0] || vs.hats[0]) : null;

    var shirtCol = colObj ? this.hexToCss(colObj.shirt, "#ff9ebb") : "#ff9ebb";
    var pantsCol = colObj ? this.hexToCss(colObj.pants, "#4a5d7c") : "#4a5d7c";
    var hatCol = hatObj ? this.hexToCss(hatObj.color, "#f4b942") : "#ffffff";
    var hatKind = hatObj ? hatObj.kind : "none";

    noStroke();

    // 1. 背後斜背的紅面木柄桌球拍
    fill("#8c583a");
    rect(cx - 19, bottomY - 26, 4, 12, 1);
    fill("#d9383a");
    ellipse(cx - 16, bottomY - 33, 14, 15);

    // 2. 雙腿與褲子
    fill(pantsCol);
    rect(cx - 10, bottomY - 16, 8, 12, 2);
    rect(cx + 2, bottomY - 16, 8, 12, 2);
    fill("#334155");
    rect(cx - 11, bottomY - 5, 9, 5, 2);
    rect(cx + 2, bottomY - 5, 9, 5, 2);

    // 3. 身體與上衣（依款式微調寬度/細節）
    var bodyW = styleIdx === 1 ? 28 : 24;
    fill(shirtCol);
    rect(cx - bodyW / 2, bottomY - 34, bodyW, 20, 5);

    // 外套拉鍊細節 / 吊帶細節
    if (styleIdx === 1) {
      fill("#f8fafc");
      rect(cx - 1, bottomY - 34, 2, 20);
    } else if (styleIdx === 2) {
      fill(pantsCol);
      rect(cx - 8, bottomY - 34, 3, 18);
      rect(cx + 5, bottomY - 34, 3, 18);
    }

    // 手臂
    fill("#f8d5b0");
    rect(cx - bodyW / 2 - 4, bottomY - 32, 5, 13, 3);
    rect(cx + bodyW / 2 - 1, bottomY - 32, 5, 13, 3);

    // 4. 頭部、頭髮與眼睛
    fill("#f8d5b0");
    ellipse(cx, bottomY - 45, 22, 21);

    // 棕色圓弧瀏海頭髮
    fill("#4a3728");
    arc(cx, bottomY - 46, 24, 22, PI, TWO_PI);
    rect(cx - 11, bottomY - 52, 22, 5, 2);

    // 眼睛與高光
    fill("#1e293b");
    ellipse(cx - 4.5, bottomY - 44, 3.5, 3.5);
    ellipse(cx + 4.5, bottomY - 44, 3.5, 3.5);
    fill("#ffffff");
    rect(cx - 5.5, bottomY - 45.5, 1.5, 1.5);
    rect(cx + 3.5, bottomY - 45.5, 1.5, 1.5);

    // 5. 頭飾配件
    if (hatKind === "beret") {
      fill(hatCol);
      rect(cx - 12, bottomY - 58, 24, 6, 3);
      rect(cx - 10, bottomY - 61, 20, 4, 2);
    } else if (hatKind === "band") {
      fill(hatCol);
      rect(cx - 11, bottomY - 55, 22, 4, 2);
      fill("#f59e0b");
      ellipse(cx + 7, bottomY - 56, 7, 7);
    } else if (hatKind === "crown") {
      fill(hatCol);
      triangle(cx - 8, bottomY - 55, cx - 5, bottomY - 64, cx - 1, bottomY - 55);
      triangle(cx - 3, bottomY - 55, cx, bottomY - 66, cx + 3, bottomY - 55);
      triangle(cx + 1, bottomY - 55, cx + 5, bottomY - 64, cx + 8, bottomY - 55);
      rect(cx - 8, bottomY - 57, 16, 3);
    }
  },

  // 與 3D 島嶼隨行寵物同步：dog / cat / bunny / turtle
  drawPetDog: function (cx, cy, bounce) {
    var py = cy - (bounce || 0) * 10;
    if (this.textures.pet) {
      image(this.textures.pet, cx - 18, py - 18, 36, 36);
      return;
    }

    var petType = typeof VoxelSea !== "undefined" && VoxelSea.petType ? VoxelSea.petType : "dog";
    noStroke();

    if (petType === "cat") {
      // 尖耳小貓
      fill("#e89c6c");
      ellipse(cx, py + 5, 22, 14);
      ellipse(cx + 4, py - 5, 18, 16);
      fill("#c97b4b");
      triangle(cx - 3, py - 11, cx - 1, py - 20, cx + 3, py - 12);
      triangle(cx + 6, py - 12, cx + 10, py - 20, cx + 12, py - 11);
      fill("#1e293b");
      ellipse(cx + 1, py - 6, 3, 3);
      ellipse(cx + 8, py - 6, 3, 3);
    } else if (petType === "bunny") {
      // 長耳白兔
      fill("#ffffff");
      ellipse(cx, py + 5, 22, 14);
      ellipse(cx + 4, py - 4, 17, 15);
      rect(cx - 1, py - 21, 5, 13, 3);
      rect(cx + 6, py - 21, 5, 13, 3);
      fill("#fce7f3");
      rect(cx, py - 19, 3, 9, 2);
      rect(cx + 7, py - 19, 3, 9, 2);
      fill("#1e293b");
      ellipse(cx + 1, py - 5, 3, 3);
      ellipse(cx + 8, py - 5, 3, 3);
    } else if (petType === "turtle") {
      // 海龜寶寶
      fill("#7c9a6e");
      arc(cx - 1, py + 8, 26, 22, PI, TWO_PI);
      fill("#52b788");
      ellipse(cx + 12, py + 3, 11, 10);
      rect(cx - 10, py + 7, 5, 5, 2);
      rect(cx + 3, py + 7, 5, 5, 2);
      fill("#1e293b");
      ellipse(cx + 14, py + 1, 2.8, 2.8);
    } else {
      // 垂耳小狗（預設）
      fill("#d89b66");
      ellipse(cx - 2, py + 5, 24, 15);
      ellipse(cx + 5, py - 5, 18, 17);
      fill("#7c4d2b");
      rect(cx - 4, py - 8, 5, 11, 3);
      rect(cx + 11, py - 8, 5, 11, 3);
      fill("#1e293b");
      ellipse(cx + 2, py - 6, 3, 3);
      ellipse(cx + 9, py - 6, 3, 3);
    }
  }
};