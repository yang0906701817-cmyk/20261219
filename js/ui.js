var UI = {
  buttons: [],
  drawn: [],

  beginFrame: function () {
    this.buttons = [];
  },

  afterDraw: function () {
    if (this.buttons.length > 0) this.drawn = this.buttons;
  },

  register: function (action, x, y, w, h) {
    this.buttons.push({ action: action, x: x, y: y, w: w, h: h });
  },

  button: function (label, action, x, y, w, h, style) {
    var isSecondary = style === "secondary";
    var base = isSecondary ? "#2d446e" : "#f4b942";
    var dark = isSecondary ? "#1a2946" : "#b87f14";
    var textColor = isSecondary ? "#f5f7ff" : "#18213d";
    noStroke();
    fill("#0a1226");
    rect(x + 5, y + 5, w, h);
    fill(dark);
    rect(x, y + 4, w, h);
    fill(base);
    rect(x, y, w, h);
    fill(255, 255, 255, isSecondary ? 35 : 95);
    rect(x + 4, y + 4, w - 8, Math.max(6, h * 0.22));
    stroke("#16264a");
    strokeWeight(3);
    noFill();
    rect(x, y, w, h);
    noStroke();
    fill(textColor);
    textAlign(CENTER, CENTER);
    textSize(20);
    text(label, x + w / 2, y + h / 2 + 1);
    this.register(action, x, y, w, h);
  },

  optionButton: function (label, action, x, y, w, h, selected) {
    noStroke();
    fill("#0a1226");
    rect(x + 3, y + 3, w, h);
    fill(selected ? "#f4b942" : "#fffdf5");
    rect(x, y, w, h);
    if (selected) {
      fill(255, 255, 255, 85);
      rect(x + 4, y + 4, w - 8, Math.max(4, h * 0.24));
    }
    stroke("#16264a");
    strokeWeight(2.5);
    noFill();
    rect(x, y, w, h);
    noStroke();
    fill("#16264a");
    textAlign(CENTER, CENTER);
    textSize(13);
    text(label, x + w / 2, y + h / 2);
    this.register(action, x, y, w, h);
  },

  swatch: function (action, x, y, size, col, selected) {
    noStroke();
    fill("#0a1226");
    rect(x + 3, y + 3, size, size);
    fill(col);
    rect(x, y, size, size);
    fill(255, 255, 255, 90);
    rect(x + 3, y + 3, Math.max(4, size - 6), Math.max(4, size * 0.25));
    stroke(selected ? "#ffd43b" : "#16264a");
    strokeWeight(selected ? 4 : 2.5);
    noFill();
    rect(x, y, size, size);
    noStroke();
    this.register(action, x - 4, y - 4, size + 8, size + 8);
  },

  hitArea: function (action, x, y, w, h) {
    this.register(action, x, y, w, h);
  },

  activateAt: function (x, y) {
    var list = this.drawn.length > 0 ? this.drawn : this.buttons;
    for (var i = list.length - 1; i >= 0; i -= 1) {
      var button = list[i];
      if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) {
        if (Scenes.paletteOpen) {
          var inPalette = button.action.indexOf("avatar:") === 0 ||
            button.action === "palette-close";
          if (!inPalette) return;
        }
        if (Scenes.handleAction && Scenes.handleAction(button.action)) return;
        GameState.handleAction(button.action);
        return;
      }
    }
  }
};