var Avatar = {
  PIXEL_UNIT: 3,

  hexToCss: function (hex, fallback) {
    if (typeof hex === "number") {
      return "#" + ("000000" + hex.toString(16)).slice(-6);
    }
    return hex || fallback || "#ffffff";
  },

  defaultAppearance: function () {
    return {
      hairStyle: "short",
      hairColor: "#4a3728",
      topStyle: "tee",
      topColor: "#ff9ebb",
      bottomStyle: "pants",
      bottomColor: "#4a5d7c",
      headwear: "none",
      hatColor: "#f4b942",
      backpack: "rackets",
      pet: "dog"
    };
  },

  // 自動同步 VoxelSea 3D 島嶼主角與寵物造型
  getSyncedLook: function (appearance) {
    var base = appearance || Avatar.defaultAppearance();
    var look = {
      hairStyle: base.hairStyle || "short",
      hairColor: base.hairColor || "#4a3728",
      topStyle: base.topStyle || "tee",
      topColor: base.topColor || "#ff9ebb",
      bottomStyle: base.bottomStyle || "pants",
      bottomColor: base.bottomColor || "#4a5d7c",
      headwear: base.headwear || "none",
      hatColor: base.hatColor || "#f4b942",
      backpack: base.backpack || "rackets",
      pet: base.pet || "dog"
    };

    if (typeof VoxelSea !== "undefined") {
      var colObj = VoxelSea.colors && VoxelSea.colors[VoxelSea.colorIndex || 0];
      if (colObj) {
        look.topColor = Avatar.hexToCss(colObj.shirt, look.topColor);
        look.bottomColor = Avatar.hexToCss(colObj.pants, look.bottomColor);
      }

      var sIdx = VoxelSea.styleIndex || 0;
      look.topStyle = sIdx === 1 ? "jacket" : (sIdx === 2 ? "overalls" : "tee");

      var hatObj = VoxelSea.hats && VoxelSea.hats[VoxelSea.hatIndex || 0];
      if (hatObj) {
        look.hatColor = Avatar.hexToCss(hatObj.color, "#f4b942");
        if (hatObj.kind === "beret") look.headwear = "cap";
        else if (hatObj.kind === "band") look.headwear = "sunflower_band";
        else if (hatObj.kind === "crown") look.headwear = "crown";
        else look.headwear = "none";
      }

      look.hairStyle = "short";
      look.hairColor = "#4a3728";
      look.backpack = "rackets";
      if (VoxelSea.petType) look.pet = VoxelSea.petType;
    }

    return look;
  },

  hasHeadwear: function (look) {
    return look.headwear && look.headwear !== "none" && look.headwear !== "false";
  },
  hasBackpack: function (look) {
    return look.backpack && look.backpack !== "none" && look.backpack !== "false";
  },

  snap: function (v) {
    var u = Avatar.PIXEL_UNIT;
    return Math.round(v / u) * u;
  },

  px: function (x, y, w, h, col) {
    var u = Avatar.PIXEL_UNIT;
    var sx = Math.round(x / u) * u;
    var sy = Math.round(y / u) * u;
    var sw = Math.max(u, Math.round(w / u) * u);
    var sh = Math.max(u, Math.round(h / u) * u);
    noStroke();
    fill(col);
    rect(sx, sy, sw, sh);
  },

  pxOutline: function (x, y, w, h, outlineCol) {
    var u = Avatar.PIXEL_UNIT;
    var sx = Math.round(x / u) * u;
    var sy = Math.round(y / u) * u;
    var sw = Math.max(u, Math.round(w / u) * u);
    var sh = Math.max(u, Math.round(h / u) * u);
    noFill();
    stroke(outlineCol || "#16264a");
    strokeWeight(Math.max(1.5, u * 0.65));
    rect(sx, sy, sw, sh);
    noStroke();
  },

  draw: function (x, y, zoom, appearance, options) {
    var look = Avatar.getSyncedLook(appearance);
    var s = zoom || 1;
    var opts = options || {};
    var walk = opts.walk || 0;
    var facing = opts.facing || 1;
    var bob = Avatar.snap(Math.sin(walk * 6) * 3);
    var legSwing = Math.sin(walk * 6) * 0.55;
    push();
    translate(Avatar.snap(x), Avatar.snap(y + bob));
    scale(s * facing, s);
    noStroke();

    Avatar.drawBackAccessory(look);

    var lx = Avatar.snap(-16 + legSwing * 6);
    var rx = Avatar.snap(3 - legSwing * 6);
    Avatar.px(lx, -9, 15, 9, "#16264a");
    Avatar.px(lx + 3, -9, 9, 6, "#2d3b5e");
    Avatar.px(rx, -9, 15, 9, "#16264a");
    Avatar.px(rx + 3, -9, 9, 6, "#2d3b5e");

    Avatar.drawLowerBody(look, legSwing);

    Avatar.px(-27, -75, 9, 21, "#f8d5b0");
    Avatar.pxOutline(-27, -75, 9, 21, "#16264a");
    Avatar.px(18, -75, 9, 21, "#f8d5b0");
    Avatar.pxOutline(18, -75, 9, 21, "#16264a");

    Avatar.drawTop(look);

    Avatar.px(-6, -93, 12, 12, "#e0b68e");
    Avatar.drawHairBack(look);
    Avatar.px(-18, -120, 36, 30, "#f8d5b0");
    Avatar.px(-15, -123, 30, 3, "#f8d5b0");
    Avatar.px(-15, -87, 30, 3, "#f8d5b0");
    Avatar.pxOutline(-18, -120, 36, 30, "#16264a");

    Avatar.drawFace();
    Avatar.drawHairFront(look);
    Avatar.drawHeadwear(look);
    pop();

    if (!opts.noPet) {
      Avatar.drawPet(x + 48 * s * facing, y, 0.68 * s, look.pet, { walk: walk });
    }
  },

  drawBackAccessory: function (look) {
    if (look.backpack === "schoolbag" || look.backpack === "true") {
      Avatar.px(18, -75, 15, 30, "#b8794c");
      Avatar.px(21, -66, 9, 6, "#e2ad69");
      Avatar.px(21, -81, 9, 6, "#f4b942");
      Avatar.pxOutline(18, -75, 15, 30, "#16264a");
    } else if (look.backpack === "rackets") {
      // 同步 3D 主角背後的紅面木柄桌球拍
      Avatar.px(21, -63, 6, 21, "#8c583a");
      Avatar.pxOutline(21, -63, 6, 21, "#16264a");
      Avatar.px(18, -87, 18, 24, "#d9383a");
      Avatar.px(21, -90, 12, 3, "#d9383a");
      Avatar.pxOutline(18, -87, 18, 24, "#16264a");
    } else if (look.backpack === "bottle") {
      Avatar.px(18, -60, 9, 24, "#49a783");
      Avatar.px(21, -66, 3, 6, "#d9f2e6");
      Avatar.pxOutline(18, -60, 9, 24, "#16264a");
    }
  },

  drawLowerBody: function (look, legSwing) {
    var style = look.bottomStyle;
    if (style === "skirt") {
      Avatar.px(-18, -48, 36, 12, look.bottomColor);
      Avatar.px(-24, -36, 48, 12, look.bottomColor);
      Avatar.pxOutline(-24, -48, 48, 24, "#16264a");
      Avatar.px(-12, -24, 9, 15, "#f8d5b0");
      Avatar.px(3, -24, 9, 15, "#f8d5b0");
    } else if (style === "shorts") {
      Avatar.px(-18, -48, 15, 21, look.bottomColor);
      Avatar.px(3, -48, 15, 21, look.bottomColor);
      Avatar.px(-15, -27, 9, 18, "#f8d5b0");
      Avatar.px(6, -27, 9, 18, "#f8d5b0");
    } else if (style === "leggings") {
      Avatar.px(-18, -48, 15, 39, look.bottomColor);
      Avatar.px(3, -48, 15, 39, look.bottomColor);
    } else {
      var lShift = Avatar.snap(legSwing * 6);
      Avatar.px(-18 + lShift, -48, 15, 33, look.bottomColor);
      Avatar.px(3 - lShift, -48, 15, 33, look.bottomColor);
      Avatar.px(-15 + lShift, -15, 9, 6, "#f8d5b0");
      Avatar.px(6 - lShift, -15, 9, 6, "#f8d5b0");
    }
  },

  drawTop: function (look) {
    var style = look.topStyle || "tee";
    Avatar.px(-21, -84, 42, 39, look.topColor);
    Avatar.pxOutline(-21, -84, 42, 39, "#16264a");

    if (style === "jacket") {
      // 桌球外套款：較寬版型 + 白色拉鍊中線
      Avatar.px(-24, -84, 48, 42, look.topColor);
      Avatar.pxOutline(-24, -84, 48, 42, "#16264a");
      Avatar.px(-3, -84, 6, 42, "#f8fafc");
      Avatar.px(-15, -66, 9, 6, "#f4b942");
      Avatar.px(6, -66, 9, 6, "#f4b942");
    } else if (style === "overalls") {
      // 海風吊帶款：褲色吊帶 + 胸口口袋
      Avatar.px(-15, -84, 6, 36, look.bottomColor);
      Avatar.px(9, -84, 6, 36, look.bottomColor);
      Avatar.px(-12, -63, 24, 18, look.bottomColor);
      Avatar.px(-6, -57, 12, 6, "#f8fafc");
    } else if (style === "jersey") {
      Avatar.px(-9, -87, 18, 6, "#f5f2e9");
      fill("#f5f2e9");
      textAlign(CENTER, CENTER);
      textSize(16);
      text("1", 0, -64);
    } else if (style === "hoodie") {
      Avatar.px(-24, -87, 48, 42, look.topColor);
      Avatar.pxOutline(-24, -87, 48, 42, "#16264a");
      Avatar.px(-3, -75, 6, 15, "#f5f2e9");
      Avatar.px(-12, -54, 24, 9, "#18213d");
    } else if (style === "polo") {
      Avatar.px(-9, -84, 18, 9, "#f5f2e9");
      Avatar.px(-3, -75, 6, 6, "#18213d");
    } else {
      Avatar.px(-9, -84, 18, 6, "#f5f2e9");
    }
  },

  drawHairBack: function (look) {
    var c = look.hairColor;
    if (look.hairStyle === "long") {
      Avatar.px(-24, -114, 48, 54, c);
    } else if (look.hairStyle === "ponytail") {
      Avatar.px(15, -114, 15, 24, c);
      Avatar.px(24, -99, 9, 15, c);
    } else if (look.hairStyle === "bob") {
      Avatar.px(-24, -114, 48, 30, c);
    }
  },

  drawHairFront: function (look) {
    var c = look.hairColor;
    if (look.hairStyle === "ponytail") {
      Avatar.px(-21, -126, 42, 12, c);
      Avatar.px(-21, -114, 9, 9, c);
      Avatar.px(12, -114, 9, 9, c);
    } else if (look.hairStyle === "curly") {
      Avatar.px(-24, -126, 18, 15, c);
      Avatar.px(-9, -132, 18, 15, c);
      Avatar.px(6, -126, 18, 15, c);
      Avatar.px(-24, -111, 9, 18, c);
      Avatar.px(15, -111, 9, 15, c);
    } else if (look.hairStyle === "bob") {
      Avatar.px(-24, -126, 48, 15, c);
      Avatar.px(-24, -111, 9, 24, c);
      Avatar.px(15, -111, 9, 24, c);
    } else if (look.hairStyle === "bang") {
      Avatar.px(-21, -126, 42, 15, c);
      Avatar.px(-21, -111, 42, 6, c);
    } else if (look.hairStyle === "spiky") {
      Avatar.px(-21, -132, 9, 15, c);
      Avatar.px(-6, -138, 12, 21, c);
      Avatar.px(12, -132, 9, 15, c);
      Avatar.px(-21, -120, 42, 9, c);
    } else if (look.hairStyle === "long") {
      Avatar.px(-21, -126, 42, 15, c);
      Avatar.px(-24, -111, 9, 45, c);
      Avatar.px(15, -111, 9, 45, c);
    } else {
      Avatar.px(-21, -126, 42, 15, c);
      Avatar.px(-21, -111, 12, 12, c);
      Avatar.px(12, -111, 9, 6, c);
    }
  },

  drawFace: function () {
    Avatar.px(-12, -105, 6, 6, "#16264a");
    Avatar.px(6, -105, 6, 6, "#16264a");
    Avatar.px(-12, -105, 3, 3, "#ffffff");
    Avatar.px(6, -105, 3, 3, "#ffffff");
    Avatar.px(-15, -99, 6, 3, "#ef9aa0");
    Avatar.px(9, -99, 6, 3, "#ef9aa0");
    Avatar.px(-6, -93, 12, 3, "#bd765e");
  },

  drawHeadwear: function (look) {
    if (!Avatar.hasHeadwear(look)) return;
    var type = look.headwear;
    var hc = look.hatColor || "#f4b942";
    if (type === "cap") {
      // 運動遮陽帽
      Avatar.px(-21, -132, 42, 12, hc);
      Avatar.px(-27, -123, 36, 6, "#d99a26");
      Avatar.pxOutline(-21, -132, 42, 12, "#16264a");
    } else if (type === "sunflower_band") {
      // 向日葵髮箍
      Avatar.px(-21, -123, 42, 6, hc);
      Avatar.px(9, -132, 12, 12, "#ffd166");
      Avatar.px(12, -129, 6, 6, "#92400e");
    } else if (type === "crown") {
      // 冠軍小皇冠
      Avatar.px(-15, -132, 30, 9, hc);
      Avatar.px(-15, -138, 6, 6, hc);
      Avatar.px(-3, -141, 6, 9, hc);
      Avatar.px(9, -138, 6, 6, hc);
      Avatar.pxOutline(-15, -132, 30, 9, "#16264a");
    } else if (type === "headband") {
      Avatar.px(-21, -120, 42, 6, "#49a783");
      Avatar.px(-6, -120, 12, 6, "#f5f2e9");
    } else if (type === "bow") {
      Avatar.px(-21, -135, 15, 12, "#e85d75");
      Avatar.px(6, -135, 15, 12, "#e85d75");
      Avatar.px(-6, -132, 12, 9, "#ffd43b");
    } else if (type === "headphones") {
      Avatar.px(-24, -132, 48, 6, "#26375c");
      Avatar.px(-27, -114, 9, 18, "#f4b942");
      Avatar.px(18, -114, 9, 18, "#f4b942");
    } else {
      Avatar.px(-21, -132, 42, 9, hc);
      Avatar.px(-6, -135, 12, 6, "#e85d75");
    }
  },

  drawPet: function (x, y, zoom, petId, options) {
    var activePet = (typeof VoxelSea !== "undefined" && VoxelSea.petType) ? VoxelSea.petType : petId;
    var opts = options || {};
    var hop = opts.walk ? Avatar.snap(Math.abs(Math.sin(opts.walk * 6)) * 6) : 0;
    var colors = { bunny: "#ffffff", cat: "#e89c6c", turtle: "#7c9a6e", dog: "#d89b66", hamster: "#e8c08a" };
    var col = colors[activePet] || colors.dog;
    push();
    translate(Avatar.snap(x), Avatar.snap(y - hop));
    scale(zoom);
    noStroke();
    Avatar.px(-15, -3, 30, 6, "rgba(10,18,38,0.45)");
    if (activePet === "bunny") {
      Avatar.px(-12, -36, 9, 15, col);
      Avatar.px(3, -36, 9, 15, col);
      Avatar.px(-9, -33, 3, 9, "#fce7f3");
      Avatar.px(6, -33, 3, 9, "#fce7f3");
      Avatar.px(-15, -21, 30, 18, col);
      Avatar.pxOutline(-15, -21, 30, 18, "#16264a");
    } else if (activePet === "cat") {
      Avatar.px(-15, -30, 9, 9, "#c97b4b");
      Avatar.px(6, -30, 9, 9, "#c97b4b");
      Avatar.px(-15, -21, 30, 18, col);
      Avatar.px(-24, -15, 9, 6, col);
      Avatar.pxOutline(-15, -21, 30, 18, "#16264a");
    } else if (activePet === "dog") {
      Avatar.px(-18, -24, 6, 12, "#7c4d2b");
      Avatar.px(12, -24, 6, 12, "#7c4d2b");
      Avatar.px(-15, -21, 30, 18, col);
      Avatar.px(-9, -12, 18, 9, "#f5e6d3");
      Avatar.pxOutline(-15, -21, 30, 18, "#16264a");
    } else if (activePet === "hamster") {
      Avatar.px(-15, -27, 9, 9, col);
      Avatar.px(6, -27, 9, 9, col);
      Avatar.px(-18, -21, 36, 18, col);
      Avatar.pxOutline(-18, -21, 36, 18, "#16264a");
    } else {
      Avatar.px(-18, -18, 36, 15, col);
      Avatar.px(15, -18, 9, 9, "#52b788");
      Avatar.px(-27, -12, 9, 6, col);
      Avatar.pxOutline(-18, -18, 36, 15, "#16264a");
    }
    Avatar.px(-9, -15, 3, 3, "#16264a");
    Avatar.px(6, -15, 3, 3, "#16264a");
    Avatar.px(-3, -12, 6, 3, "#ef8f9a");
    pop();
  },

  petName: function (petId) {
    var activePet = (typeof VoxelSea !== "undefined" && VoxelSea.petType) ? VoxelSea.petType : petId;
    for (var i = 0; i < GameConfig.avatarOptions.pets.length; i += 1) {
      if (GameConfig.avatarOptions.pets[i].id === activePet) return GameConfig.avatarOptions.pets[i].name;
    }
    return GameConfig.avatarOptions.pets[0].name;
  },

  labelFor: function (group, id) {
    var list = GameConfig.avatarOptions[group] || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) return list[i].label || list[i].name;
    }
    return "無";
  },

  hintForHall: function (hallIndex) {
    var hints = [
      "看清球的來向，把球拍移到球的落點再回擊。",
      "把題目中的關鍵字圈起來，逐一排除不可能的選項。",
      "運動前後補水與熱身，能讓身體保持最佳狀態。",
      "注意手掌的方向與手指數量，就能讀懂裁判手勢。",
      "球拍膠皮要保持清潔乾燥，收納時避免重壓。"
    ];
    var index = Math.max(0, Math.min(hints.length - 1, hallIndex));
    var petId = (typeof VoxelSea !== "undefined" && VoxelSea.petType) ? VoxelSea.petType : GameState.avatar.pet;
    return Avatar.petName(petId) + " 提醒你：「" + hints[index] + "」";
  }
};