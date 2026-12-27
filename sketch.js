let pixelFont = null;
let lastTouchAt = 0;
let mouseJoystickActive = false;
let touchJoystickActive = false;
let rallyPointerActive = false;
let workshopPointerActive = false;

function preload() {
  if (typeof loadFont === "function") {
    try {
      pixelFont = loadFont("assets/fonts/fusion-pixel.otf", function () {}, function () {
        pixelFont = null;
      });
    } catch (e) {
      pixelFont = null;
    }
  }
}

function applyPixelFont() {
  if (pixelFont) {
    textFont(pixelFont);
  } else if (typeof Scenes !== "undefined" && Scenes.PIXEL_FONT) {
    textFont(Scenes.PIXEL_FONT);
  }
}

function forceLobbyStart() {
  if (typeof GameState !== "undefined") {
    GameState.scene = "lobby";
    GameState.showIntro = false;
    GameState.showDressing = false;
    GameState.doorTransition = null;
  }
}

function isVoxelSeaActive() {
  return (
    typeof VoxelSea !== "undefined" &&
    VoxelSea.initialized &&
    VoxelSea.overlayEl &&
    VoxelSea.overlayEl.style.display !== "none"
  );
}

function isBackToLobbyButton(btn) {
  if (!btn) return false;
  var label = String(btn.label || btn.text || btn.title || "").trim();
  return label === "返回大廳" || label === "回大廳";
}

function stripLobbyButtonsFromHallUI() {
  if (typeof GameState === "undefined" || GameState.scene !== "hall") return;
  if (typeof UI === "undefined" || !UI) return;

  if (Array.isArray(UI.buttons)) {
    UI.buttons = UI.buttons.filter(function (b) {
      return !isBackToLobbyButton(b);
    });
  }
  if (Array.isArray(UI.items)) {
    UI.items = UI.items.filter(function (b) {
      return !isBackToLobbyButton(b);
    });
  }
}

function shouldBlockHallLobbyClick(point) {
  if (typeof GameState === "undefined" || GameState.scene !== "hall") return false;
  if (typeof UI === "undefined" || !UI) return false;
  var list = Array.isArray(UI.buttons) ? UI.buttons : (Array.isArray(UI.items) ? UI.items : []);
  for (var i = 0; i < list.length; i += 1) {
    var b = list[i];
    if (!isBackToLobbyButton(b)) continue;
    if (
      typeof b.x === "number" && typeof b.y === "number" &&
      typeof b.w === "number" && typeof b.h === "number" &&
      point.x >= b.x && point.x <= b.x + b.w &&
      point.y >= b.y && point.y <= b.y + b.h
    ) {
      return true;
    }
  }
  return false;
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  applyPixelFont();
  textAlign(CENTER, CENTER);
  if (typeof PixelSprites !== "undefined" && PixelSprites.loadAll) {
    PixelSprites.loadAll();
  }
  if (typeof AudioManager !== "undefined" && AudioManager.init) {
    AudioManager.init();
  }
  GameState.reset();
  forceLobbyStart();
  Feedback.setup();
  Chat.setup();
}

function draw() {
  if (GameState.scene === "intro" || GameState.scene === "dressing") {
    forceLobbyStart();
  }

  GameState.update();
  if (GameState.scene === "lobby" && !isVoxelSeaActive()) {
    Arena.update();
  }
  Chat.update();
  background("#101a36");

  const scaleFactor = min(width / 960, height / 640);
  const offsetX = (width - 960 * scaleFactor) / 2;
  const offsetY = (height - 640 * scaleFactor) / 2;

  push();
  translate(offsetX, offsetY);
  scale(scaleFactor);

  if (isRallyHallActive()) {
    textFont("sans-serif");
  } else {
    applyPixelFont();
  }

  UI.beginFrame();
  if (GameState.scene !== "lobby") {
    Scenes.draw();
  }
  stripLobbyButtonsFromHallUI();
  Chat.draw();
  Feedback.draw();

  // 設定面板只在關卡外顯示；配樂與海浪音效交由 VoxelSea（關卡外統一、五關各異）
  if (typeof AudioManager !== "undefined" && GameState.scene === "lobby" && !isVoxelSeaActive()) {
    AudioManager.playBgm("lobby");
    AudioManager.drawGearAndPanel();
  }
  pop();
  stripLobbyButtonsFromHallUI();
  UI.afterDraw();
  Chat.setInputVisible();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function isRallyHallActive() {
  return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 4 && typeof RallyHall !== "undefined";
}
function isEncyclopediaHallActive() {
  return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 0 && typeof EncyclopediaHall !== "undefined";
}
function isEnergyHallActive() {
  return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 1 && typeof EnergyHall !== "undefined";
}
function isRefereeHallActive() {
  return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 2 && typeof RefereeHall !== "undefined";
}
function isWorkshopHallActive() {
  return typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 3 && typeof WorkshopHall !== "undefined";
}

function callWorkshopDown(x, y) {
  if (typeof WorkshopHall.pointerDown === "function") return WorkshopHall.pointerDown(x, y);
  if (typeof WorkshopHall.handlePointerDown === "function") return WorkshopHall.handlePointerDown(x, y);
  return false;
}
function callWorkshopMove(x, y) {
  if (typeof WorkshopHall.pointerMove === "function") return WorkshopHall.pointerMove(x, y);
  if (typeof WorkshopHall.handlePointerMove === "function") return WorkshopHall.handlePointerMove(x, y);
  return false;
}
function callWorkshopUp(x, y) {
  if (typeof WorkshopHall.pointerUp === "function") return WorkshopHall.pointerUp(x, y);
  if (typeof WorkshopHall.handlePointerUp === "function") return WorkshopHall.handlePointerUp(x, y);
  return false;
}

function callRallyDown(x, y) {
  if (typeof RallyHall.onPointerDown === "function") return RallyHall.onPointerDown(x, y);
  if (typeof RallyHall.pointerDown === "function") return RallyHall.pointerDown(x, y);
  return false;
}
function callRallyMove(x, y) {
  if (typeof RallyHall.onPointerMove === "function") RallyHall.onPointerMove(x, y);
  else if (typeof RallyHall.pointerMove === "function") RallyHall.pointerMove(x, y);
}
function callRallyUp(x, y) {
  if (typeof RallyHall.onPointerUp === "function") return RallyHall.onPointerUp(x, y);
  if (typeof RallyHall.pointerUp === "function") return RallyHall.pointerUp(x, y);
  return false;
}

function mousePressed() {
  if (millis() - lastTouchAt < 500) return;
  if (GameState.scene === "lobby" && isVoxelSeaActive()) return;

  var point = screenToVirtual(mouseX, mouseY);
  if (shouldBlockHallLobbyClick(point)) return false;
  if (GameState.scene === "lobby" && typeof AudioManager !== "undefined" && AudioManager.handleClick(point.x, point.y)) return false;
  if (isEncyclopediaHallActive() && typeof EncyclopediaHall.handleClick === "function" && EncyclopediaHall.handleClick(point.x, point.y)) return false;
  if (isEnergyHallActive() && typeof EnergyHall.handleClick === "function" && EnergyHall.handleClick(point.x, point.y)) return false;
  if (isRefereeHallActive() && typeof RefereeHall.handleClick === "function" && RefereeHall.handleClick(point.x, point.y)) return false;
  if (isWorkshopHallActive() && callWorkshopDown(point.x, point.y)) {
    workshopPointerActive = true;
    return false;
  }
  if (isRallyHallActive() && callRallyDown(point.x, point.y)) {
    rallyPointerActive = true;
    return false;
  }
  if (GameState.scene === "lobby") {
    if (Arena.pointerDown(point.x, point.y)) {
      mouseJoystickActive = true;
      return false;
    }
    if (Arena.enterFromClick(point.x, point.y)) return false;
  }
  activateAt(mouseX, mouseY);
}

function touchStarted() {
  if (touches.length > 0) {
    lastTouchAt = millis();
    if (GameState.scene === "lobby" && isVoxelSeaActive()) return false;

    var point = screenToVirtual(touches[0].x, touches[0].y);
    if (shouldBlockHallLobbyClick(point)) return false;
    if (GameState.scene === "lobby" && typeof AudioManager !== "undefined" && AudioManager.handleClick(point.x, point.y)) return false;
    if (isEncyclopediaHallActive() && typeof EncyclopediaHall.handleClick === "function" && EncyclopediaHall.handleClick(point.x, point.y)) return false;
    if (isEnergyHallActive() && typeof EnergyHall.handleClick === "function" && EnergyHall.handleClick(point.x, point.y)) return false;
    if (isRefereeHallActive() && typeof RefereeHall.handleClick === "function" && RefereeHall.handleClick(point.x, point.y)) return false;
    if (isWorkshopHallActive() && callWorkshopDown(point.x, point.y)) {
      workshopPointerActive = true;
      return false;
    }
    if (isRallyHallActive() && callRallyDown(point.x, point.y)) {
      rallyPointerActive = true;
      return false;
    }
    if (GameState.scene === "lobby" && Arena.pointerDown(point.x, point.y)) {
      touchJoystickActive = true;
    } else if (GameState.scene === "lobby" && Arena.enterFromClick(point.x, point.y)) {
      return false;
    } else {
      activateAt(touches[0].x, touches[0].y);
    }
  }
  return false;
}

function touchMoved() {
  if (workshopPointerActive && touches.length > 0 && typeof WorkshopHall !== "undefined") {
    var wsPoint = screenToVirtual(touches[0].x, touches[0].y);
    callWorkshopMove(wsPoint.x, wsPoint.y);
    return false;
  }
  if (rallyPointerActive && touches.length > 0 && typeof RallyHall !== "undefined") {
    var rallyPoint = screenToVirtual(touches[0].x, touches[0].y);
    callRallyMove(rallyPoint.x, rallyPoint.y);
    return false;
  }
  if (touchJoystickActive && touches.length > 0) {
    var point = screenToVirtual(touches[0].x, touches[0].y);
    Arena.pointerMove(point.x, point.y);
  }
  return false;
}

function touchEnded() {
  if (workshopPointerActive) {
    workshopPointerActive = false;
    var wsPoint = touches.length > 0 ? screenToVirtual(touches[0].x, touches[0].y) : screenToVirtual(mouseX, mouseY);
    if (typeof WorkshopHall !== "undefined") callWorkshopUp(wsPoint.x, wsPoint.y);
  }
  if (rallyPointerActive) {
    rallyPointerActive = false;
    var rallyPoint = touches.length > 0 ? screenToVirtual(touches[0].x, touches[0].y) : screenToVirtual(mouseX, mouseY);
    if (typeof RallyHall !== "undefined") callRallyUp(rallyPoint.x, rallyPoint.y);
  }
  if (touchJoystickActive) {
    touchJoystickActive = false;
    Arena.pointerUp();
  }
  return false;
}

function mouseDragged() {
  if (workshopPointerActive && typeof WorkshopHall !== "undefined") {
    var wsPoint = screenToVirtual(mouseX, mouseY);
    callWorkshopMove(wsPoint.x, wsPoint.y);
    return false;
  }
  if (rallyPointerActive && typeof RallyHall !== "undefined") {
    var rallyPoint = screenToVirtual(mouseX, mouseY);
    callRallyMove(rallyPoint.x, rallyPoint.y);
    return false;
  }
  if (mouseJoystickActive) {
    var point = screenToVirtual(mouseX, mouseY);
    Arena.pointerMove(point.x, point.y);
    return false;
  }
}

function mouseReleased() {
  if (workshopPointerActive) {
    workshopPointerActive = false;
    var wsPoint = screenToVirtual(mouseX, mouseY);
    if (typeof WorkshopHall !== "undefined") callWorkshopUp(wsPoint.x, wsPoint.y);
  }
  if (rallyPointerActive) {
    rallyPointerActive = false;
    var rallyPoint = screenToVirtual(mouseX, mouseY);
    if (typeof RallyHall !== "undefined") callRallyUp(rallyPoint.x, rallyPoint.y);
  }
  if (mouseJoystickActive) {
    mouseJoystickActive = false;
    Arena.pointerUp();
  }
}

function keyPressed(event) {
  if (isEncyclopediaHallActive() && typeof EncyclopediaHall.handleKeyPressed === "function") {
    if (EncyclopediaHall.handleKeyPressed(key, keyCode)) {
      if (event && event.preventDefault) event.preventDefault();
      return false;
    }
  }
  if (isEnergyHallActive() && typeof EnergyHall.handleKeyPressed === "function") {
    if (EnergyHall.handleKeyPressed(key, keyCode)) {
      if (event && event.preventDefault) event.preventDefault();
      return false;
    }
  }
  if (GameState.scene !== "lobby" || Chat.isInputFocused()) return;
  if (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW || keyCode === UP_ARROW || keyCode === DOWN_ARROW) {
    if (event && event.preventDefault) event.preventDefault();
    return false;
  }
  if (GameState.scene === "lobby" && !isVoxelSeaActive() && (key === " " || keyCode === 32 || key === "Enter" || keyCode === ENTER)) {
    if (event && event.preventDefault) event.preventDefault();
    Arena.confirmNearPortal();
    return false;
  }
}

function activateAt(x, y) {
  if (typeof userStartAudio === "function") userStartAudio();
  var point = screenToVirtual(x, y);
  if (shouldBlockHallLobbyClick(point)) return;
  UI.activateAt(point.x, point.y);
}

function screenToVirtual(x, y) {
  const scaleFactor = min(width / 960, height / 640);
  const offsetX = (width - 960 * scaleFactor) / 2;
  const offsetY = (height - 640 * scaleFactor) / 2;
  return { x: (x - offsetX) / scaleFactor, y: (y - offsetY) / scaleFactor };
}

function virtualToScreenRect(x, y, w, h) {
  const scaleFactor = min(width / 960, height / 640);
  const offsetX = (width - 960 * scaleFactor) / 2;
  const offsetY = (height - 640 * scaleFactor) / 2;
  return {
    left: offsetX + x * scaleFactor,
    top: offsetY + y * scaleFactor,
    width: w * scaleFactor,
    height: h * scaleFactor
  };
}