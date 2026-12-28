console.log("[VoxelSea loaded - Full Game Timer, Seamless Normal Waves, Volumetric Lighthouse & Fixed FPS Controls | 2026-12-27]");

var VoxelSea = {
  initialized: false,
  scene: null,
  camera: null,
  renderer: null,

  overlayEl: null,
  introCutsceneEl: null,
  fadeEl: null,
  topBarEl: null,
  timerEl: null,
  hudEl: null,
  interactEl: null,
  endingEl: null,
  failEndingEl: null,
  failEndingOpen: false,
  minimapEl: null,
  minimapCanvas: null,
  bigMapEl: null,
  bigMapCanvas: null,
  bigMapInfoEl: null,
  hallBriefEl: null,
  wardrobeModalEl: null,
  seedModalEl: null,
  toastEl: null,
  guardStyleEl: null,
  touchControlsEl: null,
  rotatePromptEl: null,
  isTouchDevice: false,

  // 全程遊戲計時器
  gameTimerSec: 0,
  gameTimerRunning: false,
  gameTimerFinished: false,
  lastTimerTick: 0,
  timeLimitSec: 600, // 限時 10 分鐘（600 秒）；不想限時請改為 0
  lives: 3,
  maxLives: 3,

  bigMapOpen: false,
  wardrobeOpen: false,
  seedPickerOpen: false,
  pendingFarmPlot: null,
  pendingHallDef: null,

  cutsceneDone: false,
  cutsceneTimer: null,
  cameraMode: "third", // "third" | "first"
  orbitYaw: 0,
  orbitPitch: 0.56,
  orbitDist: 48,
  firstYaw: 0,
  firstPitch: 0,
  isDraggingOrbit: false,
  orbitPointerId: null,
  lastPointerX: 0,
  lastPointerY: 0,
  screenShake: 0,

  mode: "island", // "island" | "boat"
  currentIslandIdx: 0,
  transitioning: false,

  playerY: 1.5,
  playerVy: 0,
  isGrounded: true,
  limbPhase: 0,

  styleIndex: 0,
  colorIndex: 0,
  hatIndex: 0,
  petType: "dog",

  // 日夜與天氣
  timeMode: "auto", // "auto" | "day" | "night"
  weatherMode: "clear", // "clear" | "rain" | "fog"
  weatherEnabled: true,
  dayClock: 0.25,
  isNightNow: false,

  bgmEnabled: true,
  sfxEnabled: true,
  masterVolume: 0.7,
  currentTrack: "outside",

  // 撞船、種田
  ramCooldown: 0,
  inventory: { crops: 0 },
  selectedSeed: "sunflower",
  seedDefs: {
    sunflower: { name: "向日葵種子", color: 0xfacc15, growSec: 5 },
    sakura: { name: "櫻花草種", color: 0xf472b6, growSec: 6 },
    berry: { name: "元氣莓果", color: 0xf43f5e, growSec: 7 },
    mint: { name: "薄荷球草", color: 0x34d399, growSec: 5 }
  },
  farmPlots: [],

  styles: [
    { name: "動森休閒衫", scaleY: 1.0, coat: false },
    { name: "桌球外套款", scaleY: 1.06, coat: true },
    { name: "海風吊帶款", scaleY: 0.98, coat: false }
  ],
  colors: [
    { name: "櫻花粉", shirt: 0xff9ebb, pants: 0x4a5d7c },
    { name: "橘色球衣", shirt: 0xf97316, pants: 0x3b5998 },
    { name: "天空藍", shirt: 0x56b4e9, pants: 0x3b4d6b },
    { name: "抹茶綠", shirt: 0x74c69d, pants: 0x4a5759 }
  ],
  hats: [
    { name: "無頭飾", color: 0xffffff, kind: "none" },
    { name: "運動遮陽帽", color: 0xf4b942, kind: "beret" },
    { name: "向日葵髮箍", color: 0xffd166, kind: "band" },
    { name: "冠軍小皇冠", color: 0xf59e0b, kind: "crown" }
  ],

  audioCtx: null,
  masterGain: null,
  waveGain: null,
  waveSource: null,
  bgmTimer: null,
  bgmStep: 0,
  stepCooldown: 0,

  textures: {},
  hemiLight: null,
  sunLight: null,
  fillLight: null,
  rainPoints: null,
  explosions: [],
  waterGeo: null,
  waterBaseY: null,
  waterMat: null,
  waterBumpTex: null,
  shoreFoams: [],
  clouds: [],
  seagulls: [],
  npcBoats: [],
  waterfallSheets: [],
  volcanoSparks: [],
  portalGlows: [],
  lavaGlow: null,
  lighthouseBeamGroup: null,
  lighthouseBulb: null,
  lighthouseGlowSprite: null,
  spinningGears: [],
  playerGroup: null,
  playerHeadGroup: null,
  playerBodyMesh: null,
  playerPantsMesh: null,
  playerArmL: null,
  playerArmR: null,
  playerLegL: null,
  playerLegR: null,
  playerHatGroup: null,
  playerTagSprite: null,
  petGroup: null,
  boatGroup: null,
  podiumBeacon: null,
  islands: [],
  islandColliders: [],
  wanderingEntities: [],
  nearbyPrompt: null,
  keys: {},
  rafId: null,
  lastTime: 0,
  lastScene: "",
  encyclopediaHooked: false,
  lastQuizPromptSig: "",
  lastQuizScoreSig: "",

  islandDefs: [
    {
      index: 0, hallIndex: -1, name: "主島・桌球公園", x: 0, z: 95, radius: 56,
      topColor: 0x69b86b, sideColor: 0x8f735b, isHome: true,
      controls: "WASD 移動、Space 跳躍、E 互動、M 地圖、V/C 視角",
      brief: "擴建後的桌球主島！有主建築「更衣小屋」（按 E 換裝）、12 塊農田（選種子/澆水/收割）、雪頂山、蘋果樹林、花叢、可愛動物、雙球桌與頒獎台。"
    },
    {
      index: 1, hallIndex: 0, name: "百科群島", x: -260, z: 75, radius: 28,
      topColor: 0x5aa9e6, sideColor: 0x5b7c99, biome: "library",
      controls: "← → / A D 移動、Space / ↑ 跳躍、碰觸教練答題",
      brief: "藍瓦書塔與巨型書本群島：平台跳躍並通過 5 位教練的規則問答，解鎖出口門即可獲得「百科印章」。"
    },
    {
      index: 2, hallIndex: 1, name: "補給礁島（瀑布）", x: -210, z: -230, radius: 29,
      topColor: 0x56b870, sideColor: 0x5e766b, hasWaterfall: true, biome: "supply",
      controls: "滑鼠移動或 ← → / A D 控制籃子接物",
      brief: "三層階梯疊瀑補給島：接住 10 份健康食物通關，避開垃圾食物與炸彈，獲得「補給印章」。"
    },
    {
      index: 3, hallIndex: 2, name: "裁判燈塔島（火山）", x: 25, z: -340, radius: 31,
      topColor: 0x8c6d53, sideColor: 0x4a3b34, hasVolcano: true, biome: "lighthouse",
      controls: "依畫面提示作答或進行判決操作",
      brief: "火山與夜間探照燈塔島：考驗臨場判讀與規則記憶，完成挑戰即可獲得「裁判印章」。"
    },
    {
      index: 4, hallIndex: 3, name: "修復工坊島", x: 265, z: -205, radius: 30,
      topColor: 0xf3a6c0, sideColor: 0x826d72, biome: "workshop",
      controls: "點擊或依步驟組裝／修復球拍裝備",
      brief: "櫻花齒輪工坊島：整理與修復桌球裝備，完成流程即可獲得「工坊印章」。"
    },
    {
      index: 5, hallIndex: 4, name: "實戰鬥技島", x: 285, z: 95, radius: 28,
      topColor: 0x48b5e0, sideColor: 0x4c627a, biome: "arena",
      controls: "依關卡提示移動與回擊得分",
      brief: "羅馬競技場島：從正面拱門進入競技場光門，迎戰最終考驗，拿下「鬥技印章」。"
    }
  ],

  init: function () {
    if (this.initialized || typeof THREE === "undefined") return;
    this.initialized = true;

    this.isTouchDevice =
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      /Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(navigator.userAgent || "") ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var isMobile = this.isTouchDevice;

    this.installLegacyGuards();
    this.createUI();
    this.buildProceduralTextures();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x88d2fc);
    this.scene.fog = new THREE.FogExp2(0xb8e6ff, 0.0011);

    this.camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 2400);
    this.camera.position.set(0, 32, 160);

    this.renderer = new THREE.WebGLRenderer({ antialias: !isMobile, powerPreference: "high-performance" });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.overlayEl.appendChild(this.renderer.domElement);

    this.hemiLight = new THREE.HemisphereLight(0xf3faff, 0x3b6e8c, 0.98);
    this.sunLight = new THREE.DirectionalLight(0xfff2d6, 1.42);
    this.sunLight.position.set(110, 165, 95);
    this.sunLight.castShadow = !isMobile;
    if (!isMobile) {
      this.sunLight.shadow.mapSize.set(2048, 2048);
    }
    var d = 420;
    this.sunLight.shadow.camera.left = -d; this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d; this.sunLight.shadow.camera.bottom = -d;

   this.fillLight = new THREE.DirectionalLight(0x7cc6fe, 0.36);
    this.fillLight.position.set(-120, 52, -100);
    this.scene.add(this.hemiLight, this.sunLight, this.fillLight);

    this.buildFlowingWater();
    this.buildRainSystem();
    this.buildClouds();
    this.buildSeagulls();
    this.buildNpcBoats();
    this.buildIslands();
    this.buildBoat();
    this.buildPlayer();
    this.buildPet();
    this.placePlayerOnIsland(0, 0, 20);
    this.bindEvents();
    this.hookEncyclopediaSfx();
    this.startIntroCutscene();

    this.lastTime = performance.now();
    this.lastTimerTick = this.lastTime;
    this.loop(this.lastTime);
  },

  formatGameTime: function (totalSec) {
    var s = Math.max(0, Math.floor(totalSec || 0));
    var hrs = Math.floor(s / 3600);
    var mins = Math.floor((s % 3600) / 60);
    var secs = s % 60;
    var pad = function (n) { return n < 10 ? "0" + n : String(n); };
    return hrs > 0 ? (pad(hrs) + ":" + pad(mins) + ":" + pad(secs)) : (pad(mins) + ":" + pad(secs));
  },

  updateTimerUI: function () {
    if (!this.timerEl) return;
    var timeText = document.getElementById("voxel-timer-text");
    if (!timeText) return;
    if (this.timeLimitSec > 0) {
      timeText.textContent = this.formatGameTime(this.gameTimerSec) + " / " + this.formatGameTime(this.timeLimitSec);
      this.timerEl.style.borderColor = (this.timeLimitSec - this.gameTimerSec <= 60) ? "#ef4444" : "#ffd166";
    } else {
      timeText.textContent = this.formatGameTime(this.gameTimerSec);
      this.timerEl.style.borderColor = "#ffd166";
    }
  },

  showToast: function (msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.style.opacity = "1";
    clearTimeout(this._toastTimer);
    var self = this;
    this._toastTimer = setTimeout(function () { if (self.toastEl) self.toastEl.style.opacity = "0"; }, 2800);
  },

  buildProceduralTextures: function () {
    var grassC = document.createElement("canvas"); grassC.width = 128; grassC.height = 128;
    var gctx = grassC.getContext("2d"); gctx.fillStyle = "#69b86b"; gctx.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 420; i += 1) { gctx.fillStyle = i % 2 === 0 ? "rgba(255,255,220,0.12)" : "rgba(28,82,46,0.14)"; gctx.fillRect((i * 37) % 128, (i * 53) % 128, 3, 6); }
    this.textures.grass = new THREE.CanvasTexture(grassC); this.textures.grass.wrapS = this.textures.grass.wrapT = THREE.RepeatWrapping; this.textures.grass.repeat.set(6, 6);

    var rockC = document.createElement("canvas"); rockC.width = 128; rockC.height = 128;
    var rctx = rockC.getContext("2d"); rctx.fillStyle = "#837569"; rctx.fillRect(0, 0, 128, 128);
    for (var r = 0; r < 180; r += 1) { rctx.fillStyle = r % 3 === 0 ? "rgba(255,245,235,0.12)" : "rgba(35,28,24,0.22)"; rctx.fillRect((r * 29) % 128, (r * 47) % 128, 14, 4); }
    this.textures.rock = new THREE.CanvasTexture(rockC); this.textures.rock.wrapS = this.textures.rock.wrapT = THREE.RepeatWrapping; this.textures.rock.repeat.set(3, 2);

    var tC = document.createElement("canvas"); tC.width = 512; tC.height = 256;
    var tctx = tC.getContext("2d"); tctx.fillStyle = "#1b5ea8"; tctx.fillRect(0, 0, 512, 256);
    tctx.strokeStyle = "#f8fafc"; tctx.lineWidth = 10; tctx.strokeRect(10, 10, 492, 236);
    tctx.beginPath(); tctx.moveTo(256, 10); tctx.lineTo(256, 246); tctx.stroke();
    tctx.lineWidth = 5; tctx.beginPath(); tctx.moveTo(10, 128); tctx.lineTo(502, 128); tctx.stroke();
    this.textures.table = new THREE.CanvasTexture(tC);
  },

  installLegacyGuards: function () {
    var style = document.createElement("style"); style.id = "voxel-legacy-guard-style";
    style.textContent = [
      "body.in-voxel-lobby .dressing-room-overlay, body.in-voxel-lobby #dressing-room, body.in-voxel-lobby #intro-screen { display: none !important; }",
      ".excel-dd { position: relative; min-width: 112px; font-family: sans-serif; font-size: 12px; color: #111; }",
      ".excel-dd-btn { width: 100%; height: 30px; padding: 0 26px 0 10px; background: #fff; border: 1px solid #8c8c8c; color: #111; text-align: left; cursor: pointer; position: relative; box-sizing: border-box; font-weight: 700; }",
      ".excel-dd-btn::after { content: '▼'; position: absolute; right: 0; top: 0; width: 22px; height: 100%; display: flex; align-items: center; justify-content: center; background: #e6e6e6; border-left: 1px solid #8c8c8c; font-size: 9px; }",
      ".excel-dd-menu { display: none; position: absolute; right: 0; top: 30px; min-width: 265px; background: #fff; border: 1px solid #666; box-shadow: 2px 3px 6px rgba(0,0,0,0.22); z-index: 95; }",
      ".excel-dd.open .excel-dd-menu { display: block; }",
      ".excel-dd-panel { padding: 10px 12px; background: #fff; cursor: default; }",
      ".excel-dd-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }",
      ".excel-dd-row:last-child { margin-bottom: 0; }",
      ".excel-dd-select { flex: 1; height: 26px; border: 1px solid #8c8c8c; background: #fff; color: #111; font-size: 12px; }"
    ].join("\n");
    document.head.appendChild(style); this.guardStyleEl = style;
  },

  mat: function (color, roughness, metalness, map) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: roughness !== undefined ? roughness : 0.72, metalness: metalness !== undefined ? metalness : 0.05, map: map || null });
  },

  ensureAudio: function () {
    if (!this.audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
      this.audioCtx = new Ctx(); this.masterGain = this.audioCtx.createGain(); this.masterGain.gain.value = this.masterVolume;
      this.masterGain.connect(this.audioCtx.destination); this.setupOceanNoise();
    }
    if (this.audioCtx && this.audioCtx.state === "suspended") this.audioCtx.resume().catch(function () {});
    if (this.masterGain) this.masterGain.gain.value = this.masterVolume;
  },

  setupOceanNoise: function () {
    if (!this.audioCtx || this.waveSource) return;
    var bufferSize = this.audioCtx.sampleRate * 2, buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate), data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i += 1) data[i] = (Math.random() * 2 - 1) * 0.45;
    var src = this.audioCtx.createBufferSource(); src.buffer = buffer; src.loop = true;
    var filter = this.audioCtx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 340;
    var waveGain = this.audioCtx.createGain(); waveGain.gain.value = 0;
    src.connect(filter); filter.connect(waveGain); waveGain.connect(this.masterGain); src.start();
    this.waveSource = src; this.waveGain = waveGain;
  },

  syncOceanSound: function (inOutside) {
    if (!this.waveGain || !this.audioCtx) return;
    var target = inOutside && this.sfxEnabled && this.cutsceneDone ? 0.14 : 0;
    this.waveGain.gain.setTargetAtTime(target, this.audioCtx.currentTime, 0.25);
  },

  playSfx: function (kind) {
    if (!this.sfxEnabled) return;
    this.ensureAudio();
    if (!this.audioCtx || !this.masterGain) return;
    var now = this.audioCtx.currentTime, osc = this.audioCtx.createOscillator(), gain = this.audioCtx.createGain();
    osc.connect(gain); gain.connect(this.masterGain);

    if (kind === "explosion") {
      var len = this.audioCtx.sampleRate * 0.55, buf = this.audioCtx.createBuffer(1, len, this.audioCtx.sampleRate), ch = buf.getChannelData(0);
      for (var i = 0; i < len; i += 1) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
      var noise = this.audioCtx.createBufferSource(); noise.buffer = buf;
      var lp = this.audioCtx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(520, now); lp.frequency.exponentialRampToValueAtTime(75, now + 0.5);
      var eg = this.audioCtx.createGain(); eg.gain.setValueAtTime(0.45, now); eg.gain.exponentialRampToValueAtTime(0.001, now + 0.54);
      noise.connect(lp); lp.connect(eg); eg.connect(this.masterGain); noise.start(now); return;
    }
    if (kind === "fail") {
      var selfSfx = this;
      [392.0, 329.63, 261.63, 196.0].forEach(function (freq, idx) {
        var o = selfSfx.audioCtx.createOscillator();
        var g = selfSfx.audioCtx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now + idx * 0.14);
        g.gain.setValueAtTime(0.0001, now + idx * 0.14);
        g.gain.linearRampToValueAtTime(0.16, now + idx * 0.14 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.24);
        o.connect(g); g.connect(selfSfx.masterGain);
        o.start(now + idx * 0.14); o.stop(now + idx * 0.14 + 0.26);
      });
      return;
    }
    if (kind === "correct") { osc.type = "triangle"; osc.frequency.setValueAtTime(587.33, now); osc.frequency.setValueAtTime(880, now + 0.09); gain.gain.setValueAtTime(0.18, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28); osc.start(now); osc.stop(now + 0.29); return; }
    if (kind === "wrong") { osc.type = "sawtooth"; osc.frequency.setValueAtTime(290, now); osc.frequency.exponentialRampToValueAtTime(145, now + 0.28); gain.gain.setValueAtTime(0.14, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3); osc.start(now); osc.stop(now + 0.31); return; }
    if (kind === "quizOpen") { osc.type = "sine"; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(760, now + 0.12); gain.gain.setValueAtTime(0.11, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14); osc.start(now); osc.stop(now + 0.15); return; }
    if (kind === "step") { osc.type = "triangle"; osc.frequency.setValueAtTime(190, now); osc.frequency.exponentialRampToValueAtTime(110, now + 0.05); gain.gain.setValueAtTime(0.06, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055); osc.start(now); osc.stop(now + 0.06); return; }
    if (kind === "jump") { osc.type = "sine"; osc.frequency.setValueAtTime(260, now); osc.frequency.exponentialRampToValueAtTime(620, now + 0.16); gain.gain.setValueAtTime(0.12, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18); osc.start(now); osc.stop(now + 0.19); return; }
    var map = { click: [640, 820, 0.08], dress: [540, 900, 0.14], boat: [310, 520, 0.24], land: [490, 350, 0.16], enterHall: [440, 920, 0.28], win: [587, 1046, 0.45], water: [720, 460, 0.16], harvest: [660, 1120, 0.2] };
    var cfg = map[kind] || map.click; osc.type = kind === "boat" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(cfg[0], now); osc.frequency.exponentialRampToValueAtTime(cfg[1], now + cfg[2]);
    gain.gain.setValueAtTime(0.14, now); gain.gain.exponentialRampToValueAtTime(0.001, now + cfg[2]); osc.start(now); osc.stop(now + cfg[2]);
  },

  hookEncyclopediaSfx: function () {
    if (this.encyclopediaHooked) return; this.encyclopediaHooked = true; var self = this;
    window.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (typeof GameState !== "undefined" && GameState.scene === "hall" && GameState.hallIndex === 0) {
        if (e.key === " " || e.code === "Space" || e.key === "ArrowUp" || e.key === "w" || e.key === "W") self.playSfx("jump");
        else if (["a", "d", "ArrowLeft", "ArrowRight"].indexOf(e.key) >= 0) self.playSfx("step");
      }
    });
  },

  pollEncyclopediaQuizSfx: function () {
    if (typeof GameState === "undefined" || GameState.scene !== "hall" || GameState.hallIndex !== 0 || typeof EncyclopediaHall === "undefined") return;
    var qSig = String(EncyclopediaHall.questionIndex || EncyclopediaHall.currentQuestion || "");
    var isOpen = Boolean(EncyclopediaHall.quizActive || EncyclopediaHall.showQuiz || EncyclopediaHall.activeQuestion);
    if (isOpen && qSig && qSig !== this.lastQuizPromptSig) { this.lastQuizPromptSig = qSig; this.playSfx("quizOpen"); }
    var scoreSig = String(EncyclopediaHall.score || EncyclopediaHall.correctCount || "") + ":" + String(EncyclopediaHall.wrongCount || "");
    if (this.lastQuizScoreSig && scoreSig !== this.lastQuizScoreSig) {
      var prev = this.lastQuizScoreSig.split(":"), next = scoreSig.split(":");
      if (Number(next[0]) > Number(prev[0])) this.playSfx("correct"); else if (Number(next[1]) > Number(prev[1])) this.playSfx("wrong");
    }
    this.lastQuizScoreSig = scoreSig;
  },

  startBgm: function (trackKey) {
    if (this.currentTrack === trackKey && this.bgmTimer) return;
    this.currentTrack = trackKey;
    if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }

    var tracks = {
      outside: {
        label: "3D 海島・悠閒海風",
        tempo: 340, wave: "sine", bassWave: "triangle", filterFreq: 1800,
        vol: 0.065, bassVol: 0.032, dur: 0.29,
        melody: [523.25, 0, 659.25, 587.33, 783.99, 0, 659.25, 0, 698.46, 0, 659.25, 587.33, 523.25, 0, 392.00, 0],
        bass:   [130.81, 0, 0, 0, 196.00, 0, 0, 0, 174.61, 0, 0, 0, 196.00, 0, 0, 0]
      },
      hall0: {
        label: "百科群島・學院解謎",
        tempo: 260, wave: "triangle", bassWave: "sine", filterFreq: 1600,
        vol: 0.055, bassVol: 0.035, dur: 0.17,
        melody: [392.00, 493.88, 587.33, 0, 659.25, 587.33, 493.88, 0, 523.25, 659.25, 783.99, 0, 739.99, 587.33, 493.88, 0],
        bass:   [196.00, 0, 146.83, 0, 196.00, 0, 146.83, 0, 130.81, 0, 196.00, 0, 146.83, 0, 196.00, 0]
      },
      hall1: {
        label: "補給礁島・活力接物",
        tempo: 210, wave: "square", bassWave: "triangle", filterFreq: 1150,
        vol: 0.028, bassVol: 0.038, dur: 0.14,
        melody: [523.25, 587.33, 698.46, 0, 698.46, 783.99, 880.00, 0, 932.33, 880.00, 783.99, 698.46, 783.99, 0, 698.46, 0],
        bass:   [174.61, 0, 261.63, 0, 174.61, 0, 261.63, 0, 233.08, 0, 174.61, 0, 196.00, 0, 261.63, 0]
      },
      hall2: {
        label: "裁判燈塔島・懸疑判決",
        tempo: 320, wave: "sine", bassWave: "sawtooth", filterFreq: 900,
        vol: 0.068, bassVol: 0.024, dur: 0.28,
        melody: [440.00, 0, 523.25, 0, 493.88, 0, 415.30, 0, 440.00, 523.25, 659.25, 0, 587.33, 523.25, 493.88, 0],
        bass:   [110.00, 0, 0, 110.00, 164.81, 0, 0, 0, 110.00, 0, 0, 110.00, 146.83, 0, 164.81, 0]
      },
      hall3: {
        label: "修復工坊島・齒輪八音盒",
        tempo: 240, wave: "triangle", bassWave: "square", filterFreq: 2000,
        vol: 0.052, bassVol: 0.018, dur: 0.11,
        melody: [587.33, 739.99, 880.00, 739.99, 659.25, 880.00, 739.99, 0, 587.33, 659.25, 739.99, 880.00, 1174.66, 0, 880.00, 0],
        bass:   [146.83, 0, 220.00, 0, 146.83, 0, 220.00, 0, 196.00, 0, 146.83, 0, 220.00, 0, 146.83, 0]
      },
      hall4: {
        label: "實戰鬥技島・熱血決賽",
        tempo: 165, wave: "sawtooth", bassWave: "square", filterFreq: 1350,
        vol: 0.026, bassVol: 0.026, dur: 0.12,
        melody: [329.63, 329.63, 493.88, 0, 440.00, 392.00, 369.99, 0, 329.63, 392.00, 493.88, 587.33, 659.25, 0, 587.33, 493.88],
        bass:   [164.81, 0, 164.81, 0, 196.00, 0, 146.83, 0, 164.81, 0, 164.81, 0, 130.81, 0, 146.83, 0]
      }
    };

    var cfg = tracks[trackKey] || tracks.outside;
    var self = this;
    this.bgmStep = 0;
    console.log("[VoxelSea BGM] 切換音軌:", trackKey, "-", cfg.label);

    var playTone = function (freq, wave, vol, dur, filterFreq, now) {
      if (!freq) return;
      var osc = self.audioCtx.createOscillator();
      var filter = self.audioCtx.createBiquadFilter();
      var g = self.audioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(filterFreq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(filter);
      filter.connect(g);
      g.connect(self.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    };

    this.bgmTimer = setInterval(function () {
      if (!self.cutsceneDone || !self.bgmEnabled || !self.audioCtx || !self.masterGain || self.audioCtx.state === "suspended") return;
      var idx = self.bgmStep % cfg.melody.length;
      self.bgmStep += 1;
      var now = self.audioCtx.currentTime;
      playTone(cfg.melody[idx], cfg.wave, cfg.vol, cfg.dur, cfg.filterFreq, now);
      playTone(cfg.bass[idx], cfg.bassWave, cfg.bassVol, cfg.dur * 1.45, Math.min(cfg.filterFreq, 650), now);
    }, cfg.tempo);
  },

  smoothTransition: function (midCallback) {
    if (!this.fadeEl || this.transitioning) { if (midCallback) midCallback(); return; }
    var self = this; this.transitioning = true; this.fadeEl.style.opacity = "1";
    setTimeout(function () { if (midCallback) midCallback(); setTimeout(function () { self.fadeEl.style.opacity = "0"; self.transitioning = false; }, 220); }, 260);
  },

  startIntroCutscene: function () {
    var self = this, frames = [
      { title: "11 : 0", sub: "在全國賽決賽場上，你被神祕桌球王一記扣殺徹底擊敗……" },
      { title: "不甘心！", sub: "球拍滾落在地，觀眾席一片安靜，但你的眼神沒有熄滅。" },
      { title: "我要成為桌球王", sub: "「總有一天，我要橫跨五座島嶼、集滿印章，站上最高頒獎台！」" }
    ];
    var idx = 0, titleEl = document.getElementById("cutscene-title"), subEl = document.getElementById("cutscene-sub");
    this.introCutsceneEl.style.display = "flex"; titleEl.textContent = frames[0].title; subEl.textContent = frames[0].sub;
    if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
    this.cutsceneTimer = setInterval(function () {
      idx += 1;
      if (idx < frames.length) {
        titleEl.textContent = frames[idx].title;
        subEl.textContent = frames[idx].sub;
        self.playSfx(idx === 2 ? "win" : "land");
      } else {
        self.finishIntroCutscene();
      }
    }, 2100);
  },

  finishIntroCutscene: function () {
    if (this.cutsceneTimer) { clearInterval(this.cutsceneTimer); this.cutsceneTimer = null; }
    this.cutsceneDone = true;
    this.introCutsceneEl.style.display = "none";
    if (typeof GameState !== "undefined") {
      GameState.scene = "lobby";
      GameState.doorTransition = false;
    }
    if (typeof this.maxLives === "number") this.lives = this.maxLives;
    this.failEndingOpen = false;
    this.gameTimerSec = 0;
    this.gameTimerFinished = false;
    this.gameTimerRunning = false; // 等畫面真的進到 3D 主島後再開始計時
    this.updateTimerUI();
    this.ensureAudio();
    this.playSfx("click");
    this.syncOceanSound(true);
  },

  createUI: function () {
    
    var overlay = document.createElement("div"); overlay.id = "voxel-sea-overlay"; overlay.style.cssText = "position:fixed;inset:0;z-index:20;display:none;pointer-events:auto;"; document.body.appendChild(overlay); this.overlayEl = overlay;
    var fade = document.createElement("div"); fade.style.cssText = "position:fixed;inset:0;z-index:99;background:#fffdf7;opacity:0;pointer-events:none;transition:opacity 0.28s ease;"; document.body.appendChild(fade); this.fadeEl = fade;

    var timerBadge = document.createElement("div");
    timerBadge.id = "voxel-game-timer";
    timerBadge.style.cssText = "position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:72;display:none;align-items:center;gap:6px;padding:6px 16px;border-radius:999px;background:rgba(15,23,42,0.88);border:2px solid #ffd166;color:#fffdf7;font-family:monospace,sans-serif;font-size:15px;font-weight:900;letter-spacing:0.8px;font-variant-numeric:tabular-nums;box-shadow:0 3px 10px rgba(0,0,0,0.22);pointer-events:none;";
    timerBadge.innerHTML = '<span style="color:#ffd166;font-size:14px;">⏱</span><span id="voxel-timer-text">00:00</span>';
    document.body.appendChild(timerBadge); this.timerEl = timerBadge;

    var toast = document.createElement("div"); toast.style.cssText = "position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:92;padding:9px 20px;border-radius:999px;background:rgba(15,23,42,0.92);border:2px solid #ffd166;color:#fffdf7;font-family:sans-serif;font-size:14px;font-weight:800;opacity:0;pointer-events:none;transition:opacity 0.25s ease;"; document.body.appendChild(toast); this.toastEl = toast;

    var cutscene = document.createElement("div"); cutscene.style.cssText = "position:fixed;inset:0;z-index:85;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at center,#2b3a55 0%,#101624 100%);color:#fffdf7;font-family:sans-serif;text-align:center;padding:24px;";
    cutscene.innerHTML = '<div id="cutscene-title" style="font-size:clamp(34px,6vw,64px);font-weight:900;color:#ffd166;margin-bottom:16px;"></div><div id="cutscene-sub" style="font-size:clamp(16px,2.5vw,22px);max-width:640px;line-height:1.7;color:#e2e8f0;margin-bottom:28px;"></div><button id="cutscene-skip-btn" style="padding:10px 26px;border-radius:999px;border:2px solid #ffd166;background:transparent;color:#ffd166;font-size:15px;font-weight:800;cursor:pointer;">跳過前導動畫</button>';
    document.body.appendChild(cutscene); this.introCutsceneEl = cutscene;

    var topBar = document.createElement("div"); topBar.style.cssText = "position:fixed;right:14px;top:12px;z-index:70;display:none;gap:6px;align-items:center;padding:5px 7px;background:rgba(255,253,247,0.96);border:1px solid #8c8c8c;box-shadow:0 3px 10px rgba(0,0,0,0.14);"; document.body.appendChild(topBar); this.topBarEl = topBar;

    var settingsWrap = document.createElement("div"); settingsWrap.className = "excel-dd"; settingsWrap.id = "dd-settings";
    settingsWrap.innerHTML = '<button type="button" class="excel-dd-btn">設定</button><div class="excel-dd-menu"><div class="excel-dd-panel">' +
      '<div class="excel-dd-row"><span>晝夜模式</span><select id="opt-time" class="excel-dd-select"><option value="auto">自動循環</option><option value="day">白晝</option><option value="night">夜晚</option></select></div>' +
      '<div class="excel-dd-row"><span>天氣系統</span><select id="opt-weather" class="excel-dd-select"><option value="clear">晴朗</option><option value="rain">下雨</option><option value="fog">起霧</option></select></div>' +
      '<label style="display:flex;align-items:center;gap:6px;margin-bottom:8px;cursor:pointer;"><input type="checkbox" id="opt-weather-on" checked> 啟用晝夜/天氣變化</label>' +
      '<label style="display:flex;align-items:center;gap:6px;margin-bottom:8px;cursor:pointer;"><input type="checkbox" id="opt-bgm" checked> 配樂開啟</label>' +
      '<label style="display:flex;align-items:center;gap:6px;margin-bottom:8px;cursor:pointer;"><input type="checkbox" id="opt-sfx" checked> 音效開啟（含海浪）</label>' +
      '<div style="margin-bottom:4px;">音量大小：<span id="opt-vol-text">70%</span></div><input type="range" id="opt-vol" min="0" max="100" value="70" style="width:100%;">' +
      '</div></div>';
    topBar.appendChild(settingsWrap);

    var wModal = document.createElement("div"); wModal.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:86;display:none;width:min(390px,90vw);padding:22px;border-radius:20px;border:3px solid #ec4899;background:#fffdf7;color:#1e293b;font-family:sans-serif;box-shadow:0 14px 36px rgba(0,0,0,0.35);";
    wModal.innerHTML = '<div style="font-size:21px;font-weight:900;color:#db2777;margin-bottom:12px;">主島更衣小屋</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">' +
        '<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;">衣服款式 <select id="w-style" class="excel-dd-select"></select></label>' +
        '<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;">衣服顏色 <select id="w-color" class="excel-dd-select"></select></label>' +
        '<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;">頭飾配件 <select id="w-hat" class="excel-dd-select"></select></label>' +
        '<label style="display:flex;justify-content:space-between;align-items:center;gap:8px;">隨行寵物 <select id="w-pet" class="excel-dd-select"><option value="dog">垂耳小狗</option><option value="cat">尖耳小貓</option><option value="bunny">長耳白兔</option><option value="turtle">海龜寶寶</option></select></label>' +
      '</div><div style="text-align:right;"><button id="w-close" style="padding:8px 22px;border-radius:999px;border:none;background:#db2777;color:#fff;font-weight:800;cursor:pointer;">完成換裝</button></div>';
    document.body.appendChild(wModal); this.wardrobeModalEl = wModal;

    var sModal = document.createElement("div"); sModal.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:86;display:none;width:min(360px,90vw);padding:20px;border-radius:18px;border:3px solid #22c55e;background:#fffdf7;color:#1e293b;font-family:sans-serif;box-shadow:0 12px 30px rgba(0,0,0,0.3);";
    sModal.innerHTML = '<div style="font-size:18px;font-weight:900;color:#15803d;margin-bottom:10px;">選擇要播種的種子／花種</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">' +
        '<button data-seed="sunflower" class="seed-pick-btn" style="padding:8px;border-radius:10px;border:1px solid #86efac;background:#fef9c3;font-weight:700;cursor:pointer;">向日葵種子</button>' +
        '<button data-seed="sakura" class="seed-pick-btn" style="padding:8px;border-radius:10px;border:1px solid #86efac;background:#fce7f3;font-weight:700;cursor:pointer;">櫻花草種</button>' +
        '<button data-seed="berry" class="seed-pick-btn" style="padding:8px;border-radius:10px;border:1px solid #86efac;background:#ffe4e6;font-weight:700;cursor:pointer;">元氣莓果</button>' +
        '<button data-seed="mint" class="seed-pick-btn" style="padding:8px;border-radius:10px;border:1px solid #86efac;background:#d1fae5;font-weight:700;cursor:pointer;">薄荷球草</button>' +
      '</div><div style="text-align:right;"><button id="seed-cancel" style="padding:6px 16px;border-radius:999px;border:1px solid #94a3b8;background:#f1f5f9;cursor:pointer;font-weight:700;">取消</button></div>';
    document.body.appendChild(sModal); this.seedModalEl = sModal;

    this.populateDressingOptions();

    var mmBox = document.createElement("div"); mmBox.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:45;display:none;flex-direction:column;gap:4px;padding:8px;border-radius:14px;border:2px solid #5c4738;background:rgba(16,38,62,0.88);color:#fffdf7;font-family:sans-serif;font-size:11px;";
    mmBox.innerHTML = '<div id="voxel-compass-text" style="font-weight:700;color:#ffd166;white-space:nowrap;">航向指引 (M放大)</div>';
    var mmCanvas = document.createElement("canvas"); mmCanvas.width = 166; mmCanvas.height = 166; mmCanvas.style.cssText = "border-radius:10px;background:#1c6ea4;display:block;cursor:pointer;";
    mmBox.appendChild(mmCanvas); document.body.appendChild(mmBox); this.minimapEl = mmBox; this.minimapCanvas = mmCanvas;

    var bigMap = document.createElement("div"); bigMap.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:82;display:none;width:min(680px,88vw);height:min(540px,82vh);flex-direction:column;gap:10px;padding:16px 18px;border-radius:20px;border:3px solid #ffd166;background:rgba(13,34,56,0.96);color:#fffdf7;font-family:sans-serif;";
    bigMap.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;"><div style="font-size:17px;font-weight:900;color:#ffd166;">群島總覽地圖（左鍵點擊島嶼查看說明）</div><button id="bigmap-close-btn" style="padding:5px 14px;border-radius:999px;border:none;background:#ffd166;color:#1e293b;font-weight:800;cursor:pointer;">關閉 (M)</button></div>' +
      '<canvas id="bigmap-canvas" width="520" height="310" style="width:100%;flex:1;min-height:190px;border-radius:14px;background:#18649b;cursor:pointer;"></canvas>' +
      '<div id="bigmap-info" style="padding:10px 14px;border-radius:12px;background:rgba(255,253,247,0.12);font-size:13px;line-height:1.55;">點擊任一座島嶼查看關卡說明。</div>';
    document.body.appendChild(bigMap); this.bigMapEl = bigMap; this.bigMapCanvas = document.getElementById("bigmap-canvas"); this.bigMapInfoEl = document.getElementById("bigmap-info");

    var brief = document.createElement("div"); brief.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:84;display:none;width:min(460px,90vw);padding:24px;border-radius:20px;border:3px solid #56b4e9;background:#fffdf7;color:#1e293b;font-family:sans-serif;";
    brief.innerHTML = '<div id="hall-brief-title" style="font-size:22px;font-weight:900;color:#0f4c81;margin-bottom:8px;"></div><div id="hall-brief-controls" style="font-size:13px;font-weight:700;color:#475569;margin-bottom:10px;"></div><div id="hall-brief-desc" style="font-size:15px;line-height:1.65;margin-bottom:20px;"></div><div style="display:flex;justify-content:flex-end;gap:10px;"><button id="hall-brief-cancel" style="padding:9px 18px;border-radius:999px;border:1px solid #94a3b8;background:#f1f5f9;font-weight:700;cursor:pointer;">留在島上</button><button id="hall-brief-enter" style="padding:9px 22px;border-radius:999px;border:none;background:#0f4c81;color:#fff;font-weight:800;cursor:pointer;">進入關卡</button></div>';
    document.body.appendChild(brief); this.hallBriefEl = brief;

    var interact = document.createElement("div"); interact.style.cssText = "position:fixed;left:50%;bottom:76px;transform:translateX(-50%);z-index:35;display:none;gap:10px;align-items:center;padding:9px 18px;border-radius:999px;border:2px solid #5c4738;background:#fffdf7;font-family:sans-serif;color:#3d312a;font-weight:700;";
    interact.innerHTML = '<span id="voxel-interact-text"></span><button id="voxel-interact-btn" style="padding:5px 14px;border-radius:999px;border:none;background:#4a7c59;color:#fff;font-weight:700;cursor:pointer;">互動 (E)</button>';
    document.body.appendChild(interact); this.interactEl = interact;

    var hud = document.createElement("div"); hud.style.cssText = "position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:30;display:none;gap:8px;align-items:center;padding:8px 14px;border-radius:999px;border:2px solid #cbbba0;background:rgba(255,253,247,0.95);font-family:sans-serif;color:#3d312a;font-size:12px;font-weight:700;";
    hud.innerHTML = '<span id="voxel-hud-status"></span><button id="voxel-map-btn" style="padding:4px 10px;border-radius:999px;border:1px solid #0f4c81;background:#dbeafe;color:#0f4c81;cursor:pointer;font-weight:700;">地圖 (M)</button><button id="voxel-board-btn" style="padding:4px 10px;border-radius:999px;border:1px solid #5c4738;background:#ffd166;cursor:pointer;font-weight:700;">上下船</button><button id="voxel-sail-home-btn" style="display:none;padding:4px 10px;border-radius:999px;border:1px solid #2b8a3e;background:#b2f2bb;cursor:pointer;font-weight:700;">回主島</button>';
    document.body.appendChild(hud); this.hudEl = hud;

    var ending = document.createElement("div"); ending.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:75;display:none;width:min(440px,90vw);padding:26px;border-radius:22px;border:3px solid #d97706;background:#fffdf7;font-family:sans-serif;color:#3d312a;text-align:center;";
    ending.innerHTML = '<div style="font-size:26px;font-weight:900;color:#d97706;margin-bottom:8px;">登上頒獎台・桌球王誕生！</div><div style="font-size:14px;line-height:1.65;margin-bottom:10px;">五座島嶼印章全數收集完成！</div><div id="voxel-ending-time" style="font-size:17px;font-weight:900;color:#0f4c81;margin-bottom:18px;"></div><button id="voxel-replay-btn" style="padding:10px 26px;border-radius:999px;border:none;background:#4a7c59;color:#fff;font-size:16px;font-weight:800;cursor:pointer;">再玩一次</button>';
    document.body.appendChild(ending); this.endingEl = ending;
    var failEnding = document.createElement("div");
    failEnding.style.cssText = "position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:96;display:none;width:min(440px,90vw);padding:24px;border-radius:22px;border:3px solid #dc2626;background:#fffdf7;font-family:sans-serif;color:#3d312a;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,0.42);";
    failEnding.innerHTML =
      '<div id="voxel-fail-title" style="font-size:24px;font-weight:900;color:#dc2626;margin-bottom:8px;">挑戰失敗</div>' +
      '<div id="voxel-fail-desc" style="font-size:14px;line-height:1.65;margin-bottom:10px;color:#475569;"></div>' +
      '<div id="voxel-fail-stats" style="font-size:14px;font-weight:800;color:#0f4c81;margin-bottom:18px;"></div>' +
      '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">' +
        '<button id="voxel-fail-retry-btn" style="padding:10px 20px;border-radius:999px;border:none;background:#0f4c81;color:#fff;font-size:14px;font-weight:800;cursor:pointer;">保留印章繼續</button>' +
        '<button id="voxel-fail-reset-btn" style="padding:10px 20px;border-radius:999px;border:1px solid #dc2626;background:#fee2e2;color:#b91c1c;font-size:14px;font-weight:800;cursor:pointer;">從頭再玩一次</button>' +
      '</div>';
    document.body.appendChild(failEnding);
    this.failEndingEl = failEnding;
    this.createTouchControls();
  },
createTouchControls: function () {
    if (!this.isTouchDevice) return;

    this.overlayEl.style.touchAction = "none";

    // 縮小觸控端 UI 並避開橫放手機左右拇指操作區
    if (this.timerEl) {
      this.timerEl.style.top = "8px";
      this.timerEl.style.padding = "4px 11px";
      this.timerEl.style.fontSize = "12px";
    }
    if (this.topBarEl) {
      this.topBarEl.style.top = "8px";
      this.topBarEl.style.right = "8px";
      this.topBarEl.style.padding = "3px 4px";
    }
    if (this.minimapEl) {
      this.minimapEl.style.bottom = "auto";
      this.minimapEl.style.top = "8px";
      this.minimapEl.style.left = "8px";
      this.minimapEl.style.padding = "5px";
      this.minimapEl.style.fontSize = "10px";
      var compass = document.getElementById("voxel-compass-text");
      if (compass) {
        compass.style.maxWidth = "96px";
        compass.style.overflow = "hidden";
        compass.style.textOverflow = "ellipsis";
      }
      var mmCv = this.minimapEl.querySelector("canvas");
      if (mmCv) {
        mmCv.style.width = "96px";
        mmCv.style.height = "96px";
      }
    }
    if (this.hudEl) {
      this.hudEl.style.bottom = "8px";
      this.hudEl.style.padding = "4px 9px";
      this.hudEl.style.fontSize = "10px";
      this.hudEl.style.gap = "5px";
      this.hudEl.style.whiteSpace = "nowrap";
    }
    if (this.interactEl) {
      this.interactEl.style.bottom = "50px";
      this.interactEl.style.padding = "6px 14px";
      this.interactEl.style.fontSize = "12px";
    }

    // 1. 直向提示遮罩（手機與平板須橫放才能玩）
    var rot = document.createElement("div");
    rot.style.cssText = "position:fixed;inset:0;z-index:120;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(15,23,42,0.96);color:#fffdf7;font-family:sans-serif;text-align:center;padding:24px;touch-action:none;";
    rot.innerHTML = '<div style="font-size:48px;margin-bottom:14px;">📱🔄</div>' +
      '<div style="font-size:22px;font-weight:900;color:#ffd166;margin-bottom:8px;">請將手機或平板橫放</div>' +
      '<div style="font-size:14px;color:#cbd5e1;">旋轉為橫向螢幕後即可開始遊玩！</div>';
    document.body.appendChild(rot);
    this.rotatePromptEl = rot;

    // 2. 橫向精簡尺寸虛擬方向鍵 + 互動／跳躍鈕
    var wrap = document.createElement("div");
    wrap.style.cssText = "position:fixed;inset:0;z-index:55;display:none;pointer-events:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;";

    var btnStyle = "width:46px;height:46px;border-radius:12px;border:2px solid rgba(255,253,247,0.85);background:rgba(15,23,42,0.58);color:#fff;font-size:18px;font-weight:900;display:flex;align-items:center;justify-content:center;pointer-events:auto;touch-action:none;-webkit-touch-callout:none;";
    wrap.innerHTML =
      '<div style="position:absolute;left:14px;bottom:14px;display:grid;grid-template-columns:46px 46px 46px;grid-template-rows:46px 46px 46px;gap:5px;">' +
        '<div></div><button data-key="w" class="v-touch-key" style="' + btnStyle + '">▲</button><div></div>' +
        '<button data-key="a" class="v-touch-key" style="' + btnStyle + '">◀</button><div></div><button data-key="d" class="v-touch-key" style="' + btnStyle + '">▶</button>' +
        '<div></div><button data-key="s" class="v-touch-key" style="' + btnStyle + '">▼</button><div></div>' +
      '</div>' +
      '<div style="position:absolute;right:14px;bottom:18px;display:flex;gap:10px;align-items:center;">' +
        '<button id="v-touch-interact" style="width:58px;height:58px;border-radius:50%;border:2px solid #ffd166;background:rgba(74,124,89,0.86);color:#fff;font-size:14px;font-weight:900;pointer-events:auto;touch-action:none;-webkit-touch-callout:none;">互動</button>' +
        '<button id="v-touch-jump" style="width:58px;height:58px;border-radius:50%;border:2px solid #fffdf7;background:rgba(37,99,235,0.84);color:#fff;font-size:14px;font-weight:900;pointer-events:auto;touch-action:none;-webkit-touch-callout:none;">跳躍</button>' +
      '</div>';
    document.body.appendChild(wrap);
    this.touchControlsEl = wrap;

    var self = this;
    wrap.querySelectorAll(".v-touch-key").forEach(function (btn) {
      var k = btn.getAttribute("data-key");
      var press = function (e) { e.preventDefault(); e.stopPropagation(); self.keys[k] = true; btn.style.background = "rgba(255,209,102,0.85)"; };
      var release = function (e) { e.preventDefault(); e.stopPropagation(); self.keys[k] = false; btn.style.background = "rgba(15,23,42,0.58)"; };
      btn.addEventListener("pointerdown", press);
      btn.addEventListener("pointerup", release);
      btn.addEventListener("pointercancel", release);
      btn.addEventListener("pointerleave", release);
      btn.addEventListener("touchstart", press, { passive: false });
      btn.addEventListener("touchend", release, { passive: false });
      btn.addEventListener("touchcancel", release, { passive: false });
    });

    var lastJumpAt = 0;
    var doJump = function (e) {
      e.preventDefault(); e.stopPropagation();
      var now = Date.now();
      if (now - lastJumpAt < 120) return;
      lastJumpAt = now;
      if (self.mode === "island" && self.isGrounded && self.cutsceneDone && !self.failEndingOpen && self.endingEl.style.display !== "block") {
        self.playerVy = 12.5; self.isGrounded = false; self.playSfx("jump");
      }
    };
    var jumpBtn = document.getElementById("v-touch-jump");
    jumpBtn.addEventListener("pointerdown", doJump);
    jumpBtn.addEventListener("touchstart", doJump, { passive: false });

    var lastActAt = 0;
    var doInteract = function (e) {
      e.preventDefault(); e.stopPropagation();
      var now = Date.now();
      if (now - lastActAt < 120) return;
      lastActAt = now;
      if (!self.failEndingOpen && self.endingEl.style.display !== "block") {
        self.triggerInteract();
      }
    };
    var actBtn = document.getElementById("v-touch-interact");
    actBtn.addEventListener("pointerdown", doInteract);
    actBtn.addEventListener("touchstart", doInteract, { passive: false });
  },

  syncTouchUI: function (showLobbyUi) {
    if (!this.isTouchDevice) return;
    var isPortrait = window.innerHeight > window.innerWidth;
    if (isPortrait) this.keys = {};
    if (this.rotatePromptEl) {
      this.rotatePromptEl.style.display = isPortrait ? "flex" : "none";
    }
    if (this.touchControlsEl) {
      var canShow = showLobbyUi && !isPortrait && !this.bigMapOpen && !this.wardrobeOpen && !this.seedPickerOpen && this.hallBriefEl.style.display !== "block" && this.endingEl.style.display !== "block" && !this.failEndingOpen;
      this.touchControlsEl.style.display = canShow ? "block" : "none";
    }
  },
  populateDressingOptions: function () {
    var pairs = [["w-style", this.styles], ["w-color", this.colors], ["w-hat", this.hats]];
    pairs.forEach(function (p) {
      var el = document.getElementById(p[0]); if (!el) return;
      p[1].forEach(function (item, i) { var o = document.createElement("option"); o.value = i; o.textContent = item.name; el.appendChild(o); });
    });
  },

  toggleWardrobeModal: function (open) {
    this.wardrobeOpen = open;
    this.wardrobeModalEl.style.display = open ? "block" : "none";
    if (open) {
      document.getElementById("w-style").value = String(this.styleIndex);
      document.getElementById("w-color").value = String(this.colorIndex);
      document.getElementById("w-hat").value = String(this.hatIndex);
      document.getElementById("w-pet").value = this.petType;
      this.playSfx("quizOpen");
    } else this.playSfx("dress");
  },

  openSeedPicker: function (plot) {
    this.pendingFarmPlot = plot;
    this.seedPickerOpen = true;
    this.seedModalEl.style.display = "block";
    this.playSfx("click");
  },

  closeSeedPicker: function () {
    this.pendingFarmPlot = null;
    this.seedPickerOpen = false;
    this.seedModalEl.style.display = "none";
  },

  toggleBigMap: function (forceState) {
    this.bigMapOpen = typeof forceState === "boolean" ? forceState : !this.bigMapOpen;
    this.bigMapEl.style.display = this.bigMapOpen ? "flex" : "none";
    if (this.bigMapOpen) { this.playSfx("click"); this.drawBigMap(); }
  },

  drawBigMap: function () {
    if (!this.bigMapCanvas) return;
    var ctx = this.bigMapCanvas.getContext("2d"), W = this.bigMapCanvas.width, H = this.bigMapCanvas.height, scale = 0.42, cx = W * 0.5, cy = H * 0.58;
    ctx.clearRect(0, 0, W, H);
    var px = this.mode === "boat" ? this.boatGroup.position.x : this.playerGroup.position.x, pz = this.mode === "boat" ? this.boatGroup.position.z : this.playerGroup.position.z;
    var stamps = typeof GameState !== "undefined" && Array.isArray(GameState.stamps) ? GameState.stamps : [];
    for (var i = 0; i < this.islandDefs.length; i += 1) {
      var d = this.islandDefs[i], mx = cx + d.x * scale, my = cy + d.z * scale, collected = d.hallIndex >= 0 && stamps[d.hallIndex];
      d._mapX = mx; d._mapY = my; d._mapR = Math.max(16, d.radius * scale * 0.55);
      ctx.fillStyle = d.isHome ? "#ffd166" : (collected ? "#69b86b" : "#fffdf7");
      ctx.beginPath(); ctx.arc(mx, my, d._mapR, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = "#0f172a"; ctx.stroke();
      ctx.fillStyle = "#0f172a"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillText(d.name, mx, my - d._mapR - 6);
    }
    ctx.fillStyle = "#ff4d6d"; ctx.beginPath(); ctx.arc(cx + px * scale, cy + pz * scale, 6, 0, Math.PI * 2); ctx.fill();
  },

  openHallBrief: function (def) {
    if (!def) return; this.pendingHallDef = def;
    document.getElementById("hall-brief-title").textContent = def.name + "・關卡說明";
    document.getElementById("hall-brief-controls").textContent = "操作方式：" + (def.controls || "依畫面提示操作");
    document.getElementById("hall-brief-desc").textContent = def.brief || "準備進入關卡挑戰！";
    this.hallBriefEl.style.display = "block"; this.playSfx("quizOpen");
  },

  closeHallBrief: function () { this.pendingHallDef = null; this.hallBriefEl.style.display = "none"; },

  enterPendingHall: function () {
    var def = this.pendingHallDef, self = this; this.closeHallBrief();
    if (!def || this.transitioning) return;
    this.playSfx("enterHall"); this.keys = {};
    this.smoothTransition(function () {
      GameState.hallIndex = def.hallIndex; GameState.hallIntroIndex = 0; GameState.scene = "hall";
      self.startBgm("hall" + def.hallIndex);
      if (typeof WorkshopHall !== "undefined" && def.hallIndex === 3) WorkshopHall.phase = "idle";
    });
  },

  addEyes: function (parent, x, y, z, spread) {
    var eyeMat = this.mat(0x1e293b, 0.25, 0.1), shineMat = this.mat(0xffffff, 0.1, 0.1);
    [-1, 1].forEach(function (dir) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat); eye.position.set(x, y, z + dir * spread);
      var shine = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), shineMat); shine.position.set(x + 0.08, y + 0.04, z + dir * spread + dir * 0.03);
      parent.add(eye, shine);
    });
  },

  createBoatHullMesh: function (length, beam, height, hullColor, deckColor) {
    var shape = new THREE.Shape(), hl = length * 0.5;
    shape.moveTo(-hl, height * 0.45); shape.quadraticCurveTo(-hl * 0.35, -height * 0.55, hl * 0.35, -height * 0.5);
    shape.quadraticCurveTo(hl * 0.85, -height * 0.15, hl, height * 0.55); shape.lineTo(hl * 0.72, height * 0.25);
    shape.quadraticCurveTo(0, -height * 0.08, -hl * 0.72, height * 0.22); shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, { depth: beam, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.22, bevelSegments: 2 });
    geo.translate(0, 0, -beam * 0.5); geo.rotateY(Math.PI / 2);
    var hull = new THREE.Mesh(geo, this.mat(hullColor, 0.8, 0.06)); hull.castShadow = true; hull.receiveShadow = true;
    var g = new THREE.Group(); g.add(hull);
    var deck = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.82, 0.26, length * 0.68), this.mat(deckColor, 0.82, 0.04)); deck.position.y = height * 0.12; g.add(deck);
    return g;
  },

  buildRainSystem: function () {
    var count = this.isTouchDevice ? 300 : 900, pos = new Float32Array(count * 3);
    for (var i = 0; i < count; i += 1) { pos[i * 3] = (Math.random() - 0.5) * 420; pos[i * 3 + 1] = Math.random() * 110; pos[i * 3 + 2] = (Math.random() - 0.5) * 420; }
    var geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdbeafe, size: 1.2, transparent: true, opacity: 0.72 }));
    pts.visible = false; this.scene.add(pts); this.rainPoints = pts;
  },

  updateDayAndWeather: function (dt, t) {
    if (!this.weatherEnabled) {
      this.scene.background.setHex(0x88d2fc); this.scene.fog.color.setHex(0xb8e6ff); this.scene.fog.density = 0.0011;
      if (this.rainPoints) this.rainPoints.visible = false;
      this.hemiLight.intensity = 0.98; this.sunLight.intensity = 1.42;
      if (this.fillLight) this.fillLight.intensity = 0.36;
      if (this.waterMat) {
        this.waterMat.roughness = 0.16;
        this.waterMat.metalness = 0.22;
        this.waterMat.color.setHex(0x1a86b8);
        if (this.waterMat.normalScale) this.waterMat.normalScale.set(0.55, 0.55);
      }
      this.isNightNow = false;
      if (this.lighthouseBeamGroup) this.lighthouseBeamGroup.visible = false;
      if (this.lighthouseGlowSprite) this.lighthouseGlowSprite.visible = false;
      if (this.lighthouseBulb) this.lighthouseBulb.visible = false;
      return;
    }
    if (this.timeMode === "auto") this.dayClock = (this.dayClock + dt * 0.012) % 1;
    var factor = this.timeMode === "day" ? 1 : (this.timeMode === "night" ? 0 : 0.5 + 0.5 * Math.sin(this.dayClock * Math.PI * 2));
    var sky = new THREE.Color().setHSL(0.56, 0.65, 0.09 + factor * 0.65);
    this.scene.background.copy(sky);

    // 夜晚壓低直射光與海面反光，避免海面泛白
    this.hemiLight.intensity = 0.20 + factor * 0.78;
    this.sunLight.intensity = factor < 0.25 ? 0.0 : (factor - 0.25) * 1.9;
    if (this.fillLight) this.fillLight.intensity = factor * 0.36;

    if (this.waterMat) {
      this.waterMat.roughness = 0.94 - factor * 0.78;
      this.waterMat.metalness = factor * 0.22;
      this.waterMat.color.setHex(0x061626).lerp(new THREE.Color(0x1a86b8), factor);
      if (this.waterMat.normalScale) {
        var ns = 0.08 + factor * 0.47;
        this.waterMat.normalScale.set(ns, ns);
      }
    }

    this.isNightNow = factor < 0.45;
    if (this.lighthouseBeamGroup) this.lighthouseBeamGroup.visible = this.isNightNow;
    if (this.lighthouseGlowSprite) this.lighthouseGlowSprite.visible = this.isNightNow;
    if (this.lighthouseBulb) this.lighthouseBulb.visible = this.isNightNow;

    if (this.weatherMode === "rain") {
      if (this.rainPoints) {
        this.rainPoints.visible = true;
        var p = this.rainPoints.geometry.attributes.position, px = this.playerGroup.position.x, pz = this.playerGroup.position.z;
        for (var i = 0; i < p.count; i += 1) {
          var y = p.getY(i) - 95 * dt;
          if (y < 0) { y = 100; p.setX(i, px + (Math.random() - 0.5) * 280); p.setZ(i, pz + (Math.random() - 0.5) * 280); }
          p.setY(i, y);
        }
        p.needsUpdate = true;
      }
      this.scene.fog.color.setHex(0x64748b); this.scene.fog.density = 0.0022;
    } else if (this.weatherMode === "fog") {
      if (this.rainPoints) this.rainPoints.visible = false;
      this.scene.fog.color.setHex(0xcbd5e1); this.scene.fog.density = 0.0046;
    } else {
      if (this.rainPoints) this.rainPoints.visible = false;
      this.scene.fog.color.copy(sky).lerp(new THREE.Color(0xffffff), factor * 0.35);
      this.scene.fog.density = 0.0011 + Math.sin(t * 0.2) * 0.0001;
    }
  },

  spawnExplosion: function (x, y, z) {
    this.playSfx("explosion"); this.screenShake = 1.45;
    for (var i = 0; i < 20; i += 1) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(0.95 + Math.random() * 1.25, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff7b00 : 0xffe066, transparent: true, opacity: 1 }));
      m.position.set(x, y + 1.5, z); this.scene.add(m);
      var a = Math.random() * Math.PI * 2, sp = 8 + Math.random() * 18;
      this.explosions.push({ mesh: m, vx: Math.cos(a) * sp, vy: 6 + Math.random() * 12, vz: Math.sin(a) * sp, life: 0.9 });
    }
  },

  updateExplosions: function (dt) {
    for (var i = this.explosions.length - 1; i >= 0; i -= 1) {
      var e = this.explosions[i]; e.life -= dt;
      e.mesh.position.x += e.vx * dt; e.mesh.position.y += e.vy * dt; e.mesh.position.z += e.vz * dt; e.vy -= 18 * dt;
      e.mesh.material.opacity = Math.max(0, e.life / 0.9);
      if (e.life <= 0) { this.scene.remove(e.mesh); this.explosions.splice(i, 1); }
    }
  },

  createWaterBumpTexture: function () {
    var size = 256;
    var c = document.createElement("canvas");
    c.width = size; c.height = size;
    var ctx = c.getContext("2d");
    var img = ctx.createImageData(size, size);
    var data = img.data;

    var waveH = function (u, v) {
      return (
        Math.sin(u * 3 + v * 2) * 0.35 +
        Math.cos(u * 5 - v * 4) * 0.25 +
        Math.sin(u * 8 + v * 6) * 0.16 +
        Math.cos(u * 11 - v * 9) * 0.10 +
        Math.sin(v * 7 + Math.cos(u * 3) * 0.8) * 0.14
      );
    };

    var eps = (Math.PI * 2) / size;
    var strength = 2.6;
    for (var y = 0; y < size; y += 1) {
      var v = (y / size) * Math.PI * 2;
      for (var x = 0; x < size; x += 1) {
        var u = (x / size) * Math.PI * 2;
        var dx = (waveH(u + eps, v) - waveH(u - eps, v)) * strength;
        var dy = (waveH(u, v + eps) - waveH(u, v - eps)) * strength;
        var len = Math.hypot(dx, dy, 1.0);
        var idx = (y * size + x) * 4;
        data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round(((1.0 / len) * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(28, 28);
    return tex;
  },

  createShoreFoamTexture: function () {
    var c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    var ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    var grad = ctx.createRadialGradient(128, 128, 82, 128, 128, 126);
    grad.addColorStop(0.0, "rgba(72, 219, 217, 0.0)");
    grad.addColorStop(0.45, "rgba(130, 235, 240, 0.28)");
    grad.addColorStop(0.72, "rgba(255, 255, 255, 0.62)");
    grad.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  },

 buildFlowingWater: function () {
    var segs = this.isTouchDevice ? 24 : 120;
    var geo = new THREE.PlaneGeometry(2400, 2400, segs, segs);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    this.waterBaseY = new Float32Array(pos.count);
    for (var i = 0; i < pos.count; i += 1) this.waterBaseY[i] = pos.getY(i);

    this.waterBumpTex = this.createWaterBumpTexture();
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x1a86b8,
      roughness: 0.16,
      metalness: 0.22,
      normalMap: this.waterBumpTex,
      normalScale: new THREE.Vector2(0.55, 0.55)
    });

    var mesh = new THREE.Mesh(geo, this.waterMat);
    mesh.position.y = -0.8;
    mesh.receiveShadow = !this.isTouchDevice;
    this.scene.add(mesh);
    this.waterGeo = geo;
  },

  updateFlowingWater: function (t) {
    if (this.waterBumpTex) {
      this.waterBumpTex.offset.x = (t * 0.018) % 1;
      this.waterBumpTex.offset.y = (t * 0.012) % 1;
    }
    // 手機與平板僅用波紋法線貼圖滾動，跳過每幀大量頂點重算以免卡頓
    if (this.isTouchDevice || !this.waterGeo || !this.waterBaseY) return;

    var pos = this.waterGeo.attributes.position;
    for (var i = 0; i < pos.count; i += 1) {
      var x = pos.getX(i), z = pos.getZ(i);
      var w1 = Math.sin(x * 0.032 + t * 1.8) * 0.36;
      var w2 = Math.cos(z * 0.036 - t * 1.4) * 0.28;
      pos.setY(i, this.waterBaseY[i] + w1 + w2);
    }
    pos.needsUpdate = true;
    this.waterGeo.computeVertexNormals();
  },

  buildClouds: function () {
    this.clouds = [];
    for (var i = 0; i < 20; i += 1) {
      var g = new THREE.Group(), m = this.mat(0xffffff, 0.92, 0);
      var b1 = new THREE.Mesh(new THREE.SphereGeometry(6.2, 14, 12), m);
      var b2 = new THREE.Mesh(new THREE.SphereGeometry(4.2, 14, 12), m); b2.position.set(4.8, -0.7, 0.4);
      var b3 = new THREE.Mesh(new THREE.SphereGeometry(4.0, 14, 12), m); b3.position.set(-4.6, -0.9, -0.3);
      g.add(b1, b2, b3); g.position.set((Math.random() - 0.5) * 760, 52 + Math.random() * 28, (Math.random() - 0.5) * 760);
      this.scene.add(g); this.clouds.push({ mesh: g, speed: 1.6 + Math.random() * 1.5 });
    }
  },

  buildSeagulls: function () {
    this.seagulls = [];
    for (var i = 0; i < 16; i += 1) {
      var g = new THREE.Group(), wingL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 0.68), this.mat(0xffffff, 0.6, 0)); wingL.position.x = -1.0; var wingR = wingL.clone(); wingR.position.x = 1.0;
      g.add(wingL, wingR); var angle = (i / 16) * Math.PI * 2, radius = 110 + (i % 4) * 58;
      g.position.set(Math.cos(angle) * radius, 31 + (i % 3) * 6, Math.sin(angle) * radius); this.scene.add(g);
      this.seagulls.push({ mesh: g, wingL: wingL, wingR: wingR, angle: angle, radius: radius, speed: 0.12 + (i % 3) * 0.03, phase: i });
    }
  },

  buildNpcBoats: function () {
    this.npcBoats = [];
    var starts = [{ x: -120, z: 185, vx: 14, vz: 0 }, { x: 145, z: 170, vx: 0, vz: -13 }, { x: -310, z: -85, vx: 0, vz: 12 }, { x: 340, z: -55, vx: 0, vz: 13 }, { x: -95, z: -415, vx: 15, vz: 0 }];
    for (var i = 0; i < starts.length; i += 1) {
      var g = new THREE.Group(), hull = this.createBoatHullMesh(10.2, 4.0, 2.5, 0x6e4224, 0xb88655); hull.position.y = 1.25;
      var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 10.6, 8), this.mat(0x52341d, 0.82, 0)); mast.position.set(0, 7.2, 1.2);
      var sail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 5.8, 5.2), this.mat(0xf4ebd9, 0.88, 0)); sail.position.set(0, 8.0, 1.2);
      g.add(hull, mast, sail); g.position.set(starts[i].x, 0, starts[i].z); this.scene.add(g);
      this.npcBoats.push({ mesh: g, vx: starts[i].vx, vz: starts[i].vz, radius: 6.2 });
    }
  },

  addCollider: function (worldX, worldZ, radius) { this.islandColliders.push({ x: worldX, z: worldZ, r: radius }); },

  createWaterfallTextures: function () {
    if (this.textures.wfFlow && this.textures.wfFoam) {
      return { flow: this.textures.wfFlow, foam: this.textures.wfFoam };
    }

    var fc = document.createElement("canvas");
    fc.width = 256; fc.height = 512;
    var fctx = fc.getContext("2d");
    var grad = fctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0.0, "rgba(110,196,214,0.45)");
    grad.addColorStop(0.16, "rgba(195,240,248,0.88)");
    grad.addColorStop(0.5, "rgba(252,255,255,0.98)");
    grad.addColorStop(0.84, "rgba(195,240,248,0.88)");
    grad.addColorStop(1.0, "rgba(110,196,214,0.45)");
    fctx.fillStyle = grad;
    fctx.fillRect(0, 0, 256, 512);

    for (var i = 0; i < 240; i += 1) {
      var x = (i * 29) % 256;
      var y = (i * 47) % 512;
      var w = 2 + (i % 6);
      var h = 50 + (i % 5) * 36;
      fctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.75)" : "rgba(56,145,168,0.28)";
      fctx.fillRect(x, y, w, h);
      if (y + h > 512) fctx.fillRect(x, y - 512, w, h);
    }
    var flow = new THREE.CanvasTexture(fc);
    flow.wrapS = flow.wrapT = THREE.RepeatWrapping;

    var mc = document.createElement("canvas");
    mc.width = 256; mc.height = 256;
    var mctx = mc.getContext("2d");
    mctx.clearRect(0, 0, 256, 256);
    for (var k = 0; k < 160; k += 1) {
      var a = (k / 160) * Math.PI * 2;
      var rad = 36 + (k % 7) * 12 + Math.sin(k * 3.1) * 14;
      mctx.fillStyle = k % 2 === 0 ? "rgba(255,255,255,0.78)" : "rgba(175,235,245,0.48)";
      mctx.beginPath();
      mctx.arc(128 + Math.cos(a) * rad, 128 + Math.sin(a) * rad, 5 + (k % 8) * 2.2, 0, Math.PI * 2);
      mctx.fill();
    }
    var foam = new THREE.CanvasTexture(mc);
    foam.wrapS = foam.wrapT = THREE.RepeatWrapping;

    this.textures.wfFlow = flow;
    this.textures.wfFoam = foam;
    return { flow: flow, foam: foam };
  },

  createWaterfallArcGeo: function (wTop, wBot, height, forwardArc, wavePhase) {
    var segU = 10, segV = 18;
    var pos = [], uvs = [], idx = [];
    for (var iv = 0; iv <= segV; iv += 1) {
      var v = iv / segV;
      var y = -v * height;
      var w = wTop + (wBot - wTop) * Math.pow(v, 0.85);
      var zBase = Math.sin(v * Math.PI * 0.55) * forwardArc + Math.pow(v, 2) * 0.45;
      for (var iu = 0; iu <= segU; iu += 1) {
        var u = iu / segU;
        var cx = (u - 0.5) * 2;
        var x = cx * (w * 0.5) + Math.sin(v * 6 + wavePhase) * 0.18 * v;
        var z = zBase + Math.cos(cx * Math.PI * 0.5) * 0.45;
        pos.push(x, y, z);
        uvs.push(u, 1 - v);
      }
    }
    for (var r = 0; r < segV; r += 1) {
      for (var c = 0; c < segU; c += 1) {
        var a = r * (segU + 1) + c, b = a + 1, c1 = a + segU + 1, d = c1 + 1;
        idx.push(a, c1, b, b, c1, d);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  },

  buildScenicWaterfall: function (group, def) {
    var tex = this.createWaterfallTextures();
    var wfRoot = new THREE.Group();
    var baseZ = -def.radius * 0.56;
    wfRoot.position.set(0, 1.5, baseZ);

    var rockDark = new THREE.MeshStandardMaterial({ color: 0x4b5258, roughness: 0.92, metalness: 0.03, flatShading: true, map: this.textures.rock });
    var rockMid = new THREE.MeshStandardMaterial({ color: 0x676b66, roughness: 0.9, metalness: 0.02, flatShading: true, map: this.textures.rock });
    var mossRockMat = new THREE.MeshStandardMaterial({ color: 0x62854b, roughness: 0.88, flatShading: true });
    var fernMat = this.mat(0x3a8f43, 0.85, 0);
    var poolMat = new THREE.MeshStandardMaterial({ color: 0x158594, roughness: 0.18, metalness: 0.14, transparent: true, opacity: 0.92 });

    var ledges = [
      { y: 12.6, z: -5.8, w: 6.4,  h: 4.8, d: 4.6, poolW: 5.2, poolD: 3.0 },
      { y: 7.8,  z: -3.2, w: 9.2,  h: 4.8, d: 4.8, poolW: 7.4, poolD: 3.2 },
      { y: 3.4,  z: -0.6, w: 11.8, h: 4.0, d: 4.4, poolW: 9.8, poolD: 3.0 }
    ];
    for (var l = 0; l < ledges.length; l += 1) {
      var lg = ledges[l];
      var slab = new THREE.Mesh(new THREE.BoxGeometry(lg.w, lg.h, lg.d), l % 2 === 0 ? rockDark : rockMid);
      slab.position.set(0, lg.y - lg.h * 0.5, lg.z);
      slab.castShadow = true; slab.receiveShadow = true;
      wfRoot.add(slab);

      var tierPool = new THREE.Mesh(new THREE.PlaneGeometry(lg.poolW, lg.poolD), poolMat);
      tierPool.rotation.x = -Math.PI / 2;
      tierPool.position.set(0, lg.y + 0.08, lg.z + 0.4);
      wfRoot.add(tierPool);
    }

    var tiers = [
      { y: 12.65, z: -3.9, wTop: 3.4, wBot: 4.6, h: 5.0, arc: 1.4, spd: 1.05, phase: 0.0 },
      { y: 7.85,  z: -1.1, wTop: 5.4, wBot: 7.0, h: 4.6, arc: 1.5, spd: 1.15, phase: 1.6 },
      { y: 3.45,  z: 1.3,  wTop: 7.6, wBot: 9.8, h: 3.7, arc: 1.7, spd: 1.25, phase: 3.1 }
    ];
    for (var t = 0; t < tiers.length; t += 1) {
      var tr = tiers[t];
      var flowClone = tex.flow.clone();
      flowClone.needsUpdate = true;
      flowClone.repeat.set(1.0 + t * 0.35, 1.4);
      var wMat = new THREE.MeshStandardMaterial({
        color: 0xffffff, map: flowClone, transparent: true, opacity: 0.92,
        roughness: 0.18, metalness: 0.06, side: THREE.DoubleSide, depthWrite: false
      });
      var wMesh = new THREE.Mesh(this.createWaterfallArcGeo(tr.wTop, tr.wBot, tr.h, tr.arc, tr.phase), wMat);
      wMesh.position.set(0, tr.y, tr.z);
      wfRoot.add(wMesh);
      this.waterfallSheets.push({ kind: "ribbon", mesh: wMesh, tex: flowClone, speed: tr.spd, baseOp: 0.92, phase: tr.phase });
    }

    var sideBoulders = [
      [-6.8, 12.2, -5.2, 4.4, 1.3], [6.8, 12.0, -5.0, 4.6, 1.3],
      [-8.6, 7.6,  -2.6, 4.8, 1.2], [8.6, 7.8,  -2.4, 4.8, 1.2],
      [-9.8, 3.6,   0.8, 4.2, 1.1], [9.8, 3.8,   1.0, 4.4, 1.1],
      [-7.4, 1.6,   4.2, 2.8, 0.8], [7.6, 1.8,   4.0, 3.0, 0.8]
    ];
    for (var b = 0; b < sideBoulders.length; b += 1) {
      var sb = sideBoulders[b];
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(sb[3], 0), b % 2 === 0 ? rockDark : rockMid);
      rock.scale.set(1.1, sb[4], 1.0);
      rock.position.set(sb[0], sb[1], sb[2]);
      rock.rotation.set(b * 0.4, b * 0.7, 0);
      rock.castShadow = true; rock.receiveShadow = true;
      wfRoot.add(rock);
    }

    var fernSpots = [
      [-4.6, 11.2, -3.4, 1.1], [4.6, 11.0, -3.2, 1.1],
      [-6.4, 7.2,  -0.6, 1.3], [6.6, 7.4,  -0.4, 1.3],
      [-7.8, 3.4,   2.4, 1.4], [8.0, 3.6,   2.6, 1.4],
      [0.0,  15.6, -6.2, 1.5]
    ];
    for (var fn = 0; fn < fernSpots.length; fn += 1) {
      var fs = fernSpots[fn];
      var fg = new THREE.Group();
      for (var lf = 0; lf < 6; lf += 1) {
        var la = (lf / 6) * Math.PI * 2;
        var frond = new THREE.Mesh(new THREE.ConeGeometry(0.42 * fs[3], 2.2 * fs[3], 5), fernMat);
        frond.position.set(Math.cos(la) * 0.8 * fs[3], 0.3, Math.sin(la) * 0.8 * fs[3]);
        frond.rotation.z = -Math.cos(la) * 1.05;
        frond.rotation.x = Math.sin(la) * 1.05;
        fg.add(frond);
      }
      fg.position.set(fs[0], fs[1], fs[2]);
      wfRoot.add(fg);
    }

    var plungePool = new THREE.Mesh(new THREE.CircleGeometry(8.8, 24), poolMat);
    plungePool.rotation.x = -Math.PI / 2;
    plungePool.scale.set(1.22, 0.72, 1);
    plungePool.position.set(0, 0.14, 4.6);
    wfRoot.add(plungePool);

    var poolBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), mossRockMat);
    poolBoulder.scale.set(1.25, 0.72, 0.95);
    poolBoulder.position.set(1.4, 0.62, 4.2);
    poolBoulder.castShadow = true;
    wfRoot.add(poolBoulder);

    var shoreStones = [[-5.2, 0.5, 6.2, 1.1], [5.8, 0.55, 5.8, 1.2], [-3.2, 0.4, 7.6, 0.85], [4.2, 0.42, 7.4, 0.9]];
    for (var ss = 0; ss < shoreStones.length; ss += 1) {
      var st = shoreStones[ss];
      var sMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(st[3], 0), rockMid);
      sMesh.scale.set(1.2, 0.65, 1.0);
      sMesh.position.set(st[0], st[1], st[2]);
      wfRoot.add(sMesh);
    }

    for (var fr = 0; fr < 2; fr += 1) {
      var fMesh = new THREE.Mesh(
        new THREE.CircleGeometry(5.6 + fr * 2.2, 20),
        new THREE.MeshBasicMaterial({ color: 0xffffff, map: tex.foam, transparent: true, opacity: 0.76 - fr * 0.24, side: THREE.DoubleSide, depthWrite: false })
      );
      fMesh.rotation.x = -Math.PI / 2;
      fMesh.position.set(0, 0.22 + fr * 0.04, 2.8);
      wfRoot.add(fMesh);
      this.waterfallSheets.push({ kind: "foam", mesh: fMesh, phase: fr * 2.1, rotSpeed: fr === 0 ? 0.35 : -0.22 });
    }

    var mistGeo = new THREE.DodecahedronGeometry(1.45, 1);
    for (var m = 0; m < 12; m += 1) {
      var mist = new THREE.Mesh(mistGeo, new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.3, depthWrite: false }));
      var mx = (Math.sin(m * 3.7) * 0.5) * 11;
      var mz = 2.4 + Math.cos(m * 2.3) * 1.8;
      mist.position.set(mx, 0.7 + (m % 4) * 0.9, mz);
      wfRoot.add(mist);
      this.waterfallSheets.push({ kind: "mist", mesh: mist, baseX: mx, baseZ: mz, phase: m * 0.6 });
    }

    group.add(wfRoot);
    this.addCollider(def.x, def.z + baseZ - 1.0, 10.5);
  },

  addBushCluster: function (group, def, lx, lz, withFlowers, scale) {
    var s = scale || 1, g = new THREE.Group();
    var leafDark = this.mat(0x2f7d32, 0.9, 0);
    var leafMid = this.mat(0x52a847, 0.88, 0);
    var leafLight = this.mat(0x7cc949, 0.86, 0);

    var puffs = [
      [0, 0.75, 0, 1.05, leafMid],
      [-0.8, 0.55, 0.25, 0.78, leafDark],
      [0.82, 0.58, -0.2, 0.82, leafLight],
      [0.15, 1.1, -0.15, 0.72, leafLight]
    ];
    for (var i = 0; i < puffs.length; i += 1) {
      var p = puffs[i];
      var m = new THREE.Mesh(new THREE.DodecahedronGeometry(p[3] * s, 0), p[4]);
      m.position.set(p[0] * s, p[1] * s, p[2] * s);
      m.scale.set(1.1, 0.85, 1.05);
      g.add(m);
    }

    if (withFlowers) {
      var flMat = this.mat(0xf472b6, 0.6, 0);
      var ctMat = this.mat(0xfef08a, 0.5, 0);
      [[-0.45, 0.95, 0.78], [0.42, 0.88, 0.75], [0.05, 1.35, 0.55]].forEach(function (fp) {
        var fl = new THREE.Mesh(new THREE.SphereGeometry(0.18 * s, 6, 6), flMat);
        fl.position.set(fp[0] * s, fp[1] * s, fp[2] * s);
        var ct = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s, 6, 6), ctMat);
        ct.position.set(fp[0] * s, fp[1] * s, (fp[2] + 0.14) * s);
        g.add(fl, ct);
      });
    }

    g.position.set(lx, 1.45, lz);
    group.add(g);
    if (s >= 1.1) this.addCollider(def.x + lx, def.z + lz, 1.2 * s);
  },

  addGiantBooks: function (group, def) {
    var bg = new THREE.Group();
    bg.position.set(0, 1.5, -14.5);

    var coverMat = this.mat(0x0b66b2, 0.72, 0.08);
    var pageMat = this.mat(0xf8fafc, 0.85, 0);
    var spine = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 7.6), coverMat);
    spine.position.y = 0.5;
    var leftCover = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 7.6), coverMat);
    leftCover.position.set(-3.4, 1.1, 0); leftCover.rotation.z = -0.18;
    var rightCover = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.45, 7.6), coverMat);
    rightCover.position.set(3.4, 1.1, 0); rightCover.rotation.z = 0.18;
    var leftPages = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.15, 7.0), pageMat);
    leftPages.position.set(-3.2, 1.7, 0); leftPages.rotation.z = -0.18;
    var rightPages = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.15, 7.0), pageMat);
    rightPages.position.set(3.2, 1.7, 0); rightPages.rotation.z = 0.18;
    bg.add(spine, leftCover, rightCover, leftPages, rightPages);

    var stackColors = [0x6b8e4e, 0x7e3f6e, 0x8c4a27, 0x1d4e89, 0xb85c28, 0x2a7f9e, 0xa8202c];
    var sy = 0.7;
    for (var i = 0; i < stackColors.length; i += 1) {
      var bw = 6.2 - i * 0.35, bd = 4.6 - i * 0.22, bh = 1.2;
      var book = new THREE.Group();
      var cov = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), this.mat(stackColors[i], 0.78, 0.05));
      var pg = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.3, bh - 0.24, bd - 0.3), pageMat);
      pg.position.x = 0.22;
      book.add(cov, pg);
      book.position.set(9.8, sy, 1.5);
      book.rotation.y = (i % 2 === 0 ? 1 : -1) * (0.14 + i * 0.05);
      bg.add(book);
      sy += bh;
    }

    group.add(bg);
    this.addCollider(def.x, def.z - 14.5, 6.8);
    this.addCollider(def.x + 9.8, def.z - 13.0, 3.8);
  },

  createDetailedGear: function (radius, thickness, teethCount, colorHex, innerColorHex) {
    var g = new THREE.Group();
    var matOuter = this.mat(colorHex, 0.34, 0.72);
    var matInner = this.mat(innerColorHex || 0xd4a017, 0.3, 0.78);

    var rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.84, radius * 0.16, 10, 24), matOuter);
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.32, radius * 0.32, thickness * 1.15, 16), matInner);
    hub.rotation.x = Math.PI / 2;
    g.add(rim, hub);

    for (var s = 0; s < 5; s += 1) {
      var sa = (s / 5) * Math.PI * 2;
      var spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.55, radius * 0.14, thickness * 0.65), matInner);
      spoke.rotation.z = sa;
      g.add(spoke);
    }

    for (var t = 0; t < teethCount; t += 1) {
      var ta = (t / teethCount) * Math.PI * 2;
      var tooth = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.22, radius * 0.26, thickness), matOuter);
      tooth.position.set(Math.cos(ta) * (radius * 1.02), Math.sin(ta) * (radius * 1.02), 0);
      tooth.rotation.z = ta + Math.PI / 2;
      g.add(tooth);
    }
    return g;
  },

  buildColosseum: function (group, def) {
    var arena = new THREE.Group();
    var centerZ = -4.5;
    arena.position.set(0, 1.5, centerZ);

    var stoneOuter = this.mat(0xd6cbb8, 0.88, 0.04, this.textures.rock);
    var stoneInner = this.mat(0xb8ab96, 0.9, 0.03);
    var archDark = this.mat(0x3a3530, 0.95, 0);

    var segs = 16, ringR = 14.2;
    for (var i = 0; i < segs; i += 1) {
      var a = (i / segs) * Math.PI * 2;
      var isFrontGate = Math.abs(Math.sin(a) - 1) < 0.12;
      var wx = Math.cos(a) * ringR;
      var wz = Math.sin(a) * ringR;

      if (isFrontGate) {
        var lintel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.8, 2.8), stoneOuter);
        lintel.position.set(wx, 8.6, wz);
        lintel.rotation.y = -a + Math.PI / 2;
        arena.add(lintel);
        continue;
      }

      var seg = new THREE.Group();
      var wall = new THREE.Mesh(new THREE.BoxGeometry(5.6, 10.2, 2.6), stoneOuter);
      wall.position.y = 5.1; wall.castShadow = true; wall.receiveShadow = true;
      var arch1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.8, 2.75), archDark);
      arch1.position.set(0, 2.6, 0);
      var arch2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.6, 2.75), archDark);
      arch2.position.set(0, 6.8, 0);
      var seat = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.6, 2.0), stoneInner);
      seat.position.set(0, 1.3, -1.8);

      seg.add(wall, arch1, arch2, seat);
      seg.position.set(wx, 0, wz);
      seg.rotation.y = -a + Math.PI / 2;
      arena.add(seg);

      this.addCollider(def.x + wx, def.z + centerZ + wz, 3.0);
    }

    group.add(arena);
  },

  createLighthouseBeamTexture: function () {
    var c = document.createElement("canvas");
    c.width = 64; c.height = 256;
    var ctx = c.getContext("2d");
    var grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "rgba(255, 252, 230, 0.92)");
    grad.addColorStop(0.22, "rgba(255, 240, 180, 0.52)");
    grad.addColorStop(0.65, "rgba(180, 230, 255, 0.16)");
    grad.addColorStop(1.0, "rgba(160, 220, 255, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
    return new THREE.CanvasTexture(c);
  },

  createGlowTexture: function () {
    var c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
    g.addColorStop(0.25, "rgba(255, 246, 200, 0.85)");
    g.addColorStop(0.6, "rgba(255, 224, 130, 0.28)");
    g.addColorStop(1.0, "rgba(255, 224, 130, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  },

  addBiomeLandmark: function (group, def) {
    if (def.biome === "library") {
      var tower = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.5, 16, 12), this.mat(0xe2e8f0, 0.7, 0.1)); tower.position.set(-14, 9.4, -14);
      var roof = new THREE.Mesh(new THREE.ConeGeometry(6.2, 6, 4), this.mat(0x2563eb, 0.6, 0.1)); roof.rotation.y = Math.PI / 4; roof.position.set(-14, 20.4, -14);
      group.add(tower, roof); this.addCollider(def.x - 14, def.z - 14, 5.2);
      this.addGiantBooks(group, def);
    } else if (def.biome === "lighthouse" || def.hasVolcano) {
      var cone = new THREE.Mesh(new THREE.CylinderGeometry(3.2, def.radius * 0.5, 22, 12), this.mat(0x3b2f2f, 0.94, 0.04, this.textures.rock)); cone.position.set(0, 11.5, -def.radius * 0.44);
      var crater = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.6, 12), new THREE.MeshBasicMaterial({ color: 0xff5a1f })); crater.position.set(0, 22.3, -def.radius * 0.44);
      var lh = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 16, 10), this.mat(0xffffff, 0.5, 0.1)); lh.position.set(13, 9.4, -11);
      var lhTop = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 2.2, 10), this.mat(0xef4444, 0.5, 0.1)); lhTop.position.set(13, 17.5, -11);
      var bulb = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      bulb.position.set(13, 18.8, -11);

      var glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.createGlowTexture(),
        color: 0xfff8dc,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      glowSprite.scale.set(11, 11, 1);
      glowSprite.position.set(13, 18.8, -11);
      glowSprite.visible = false;
      this.lighthouseGlowSprite = glowSprite;

      var beamGroup = new THREE.Group();
      beamGroup.position.set(13, 18.8, -11);
      var beamTex = this.createLighthouseBeamTexture();
      var makeBeam = function (radius, length, opacity) {
        var geo = new THREE.ConeGeometry(radius, length, 24, 1, true);
        geo.translate(0, -length * 0.5, 0);
        geo.rotateZ(Math.PI * 0.42);
        return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
          map: beamTex,
          transparent: true,
          opacity: opacity,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        }));
      };

      var outerBeam = makeBeam(15.5, 115, 0.55);
      var innerBeam = makeBeam(6.2, 95, 0.78);
      beamGroup.add(outerBeam, innerBeam);
      beamGroup.visible = false;
      this.lighthouseBeamGroup = beamGroup;
      this.lighthouseBulb = bulb;

      group.add(cone, crater, lh, lhTop, bulb, glowSprite, beamGroup);
      this.lavaGlow = crater;
      this.addCollider(def.x, def.z - def.radius * 0.44, def.radius * 0.42);
      this.addCollider(def.x + 13, def.z - 11, 3.0);
      for (var s = 0; s < 10; s += 1) { var spark = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), new THREE.MeshBasicMaterial({ color: s % 2 === 0 ? 0xff9f1c : 0xe2e8f0, transparent: true, opacity: 0.8 })); spark.position.set(0, 23, -def.radius * 0.44); group.add(spark); this.volcanoSparks.push({ mesh: spark, baseX: 0, baseZ: -def.radius * 0.44, phase: s * 0.75 }); }
    } else if (def.biome === "workshop") {
      var shed = new THREE.Mesh(new THREE.BoxGeometry(9, 6, 7), this.mat(0xfde68a, 0.8, 0)); shed.position.set(-14, 4.4, -12);
      group.add(shed); this.addCollider(def.x - 14, def.z - 12, 5.2);

      var gearSpecs = [
        { x: 12,  y: 6.8, z: -13,   r: 4.0, t: 1.0, teeth: 14, c1: 0xd97742, c2: 0xf4a261, spd: 0.015 },
        { x: 16.5,y: 10.6,z: -12.6, r: 3.1, t: 0.9, teeth: 12, c1: 0xd1d5db, c2: 0x9ca3af, spd: -0.02 },
        { x: 19.2,y: 6.0, z: -12.2, r: 2.6, t: 0.8, teeth: 10, c1: 0xb45309, c2: 0xf59e0b, spd: 0.024 },
        { x: 7.5, y: 4.6, z: -12.4, r: 2.3, t: 0.8, teeth: 10, c1: 0xe5e7eb, c2: 0xd97706, spd: -0.026 },
        { x: -16, y: 5.2, z: 6,     r: 2.8, t: 0.8, teeth: 12, c1: 0xd97742, c2: 0xfacc15, spd: 0.018 }
      ];
      for (var gs = 0; gs < gearSpecs.length; gs += 1) {
        var sp = gearSpecs[gs];
        var gear = this.createDetailedGear(sp.r, sp.t, sp.teeth, sp.c1, sp.c2);
        gear.position.set(sp.x, sp.y, sp.z);
        group.add(gear);
        this.spinningGears.push({ mesh: gear, speed: sp.spd });
      }
      this.addCollider(def.x + 13, def.z - 13, 6.0);
      this.addCollider(def.x - 16, def.z + 6, 3.2);
    } else if (def.biome === "arena") {
      this.buildColosseum(group, def);
    }

    if (def.hasWaterfall) {
      this.buildScenicWaterfall(group, def);
    }

    if (!def.isHome) {
      var decoR = def.biome === "arena" ? def.radius * 0.78 : def.radius * 0.68;
      var angles = [0.55, 1.15, 2.0, 2.6, 3.45, 4.2, 5.1, 5.8];
      for (var dIdx = 0; dIdx < angles.length; dIdx += 1) {
        var ang = angles[dIdx];
        if (Math.abs(Math.sin(ang) - 1) < 0.25) continue;
        var dx = Math.cos(ang) * decoR, dz = Math.sin(ang) * decoR;
        if (def.biome === "arena") {
          if (dIdx % 2 === 0) this.addCozyTree(group, def, dx, dz, false, 1.15, false, false);
          else this.addBushCluster(group, def, dx, dz, false, 1.05);
        } else {
          if (dIdx % 3 === 0) {
            this.addCozyTree(group, def, dx, dz, def.biome === "workshop", 1.15, def.biome === "supply", def.biome === "lighthouse");
          } else if (dIdx % 3 === 1) {
            this.addBushCluster(group, def, dx, dz, dIdx % 2 === 1, 1.05);
          } else {
            this.addFlowerPatch(group, dx, dz);
          }
        }
      }

      if (def.biome !== "arena") {
        var islandFlowers = [
          [-11, 12], [11, 12], [-15, 4], [15, 4],
          [-8, 18], [9, 17], [-17, -4], [17, -3]
        ];
        for (var fl = 0; fl < islandFlowers.length; fl += 1) {
          var fx = islandFlowers[fl][0], fz = islandFlowers[fl][1];
          if (Math.hypot(fx, fz) < def.radius * 0.82) {
            this.addFlowerPatch(group, fx, fz);
          }
        }
      }
    }
  },

  addPingPongTable: function (group, def, lx, lz) {
    var g = new THREE.Group(), top = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.32, 4.1), this.mat(0xffffff, 0.45, 0.08, this.textures.table)); top.position.y = 2.65;
    var net = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 4.3), this.mat(0x1e293b, 0.6, 0.2)); net.position.y = 3.1;
    var legMat = this.mat(0x1e293b, 0.5, 0.5);
    [[-2.8, -1.5], [-2.8, 1.5], [2.8, -1.5], [2.8, 1.5]].forEach(function (pos) { var leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.18), legMat); leg.position.set(pos[0], 1.35, pos[1]); g.add(leg); });
    g.add(top, net); g.position.set(lx, 0, lz); group.add(g); this.addCollider(def.x + lx, def.z + lz, 3.8);
  },

  addLowPolyMountain: function (group, def, lx, lz, radius, height) {
    var mGroup = new THREE.Group();
    var flatMat = function (col) {
      return new THREE.MeshStandardMaterial({ color: col, roughness: 0.88, metalness: 0.02, flatShading: true });
    };

    var base = new THREE.Mesh(new THREE.ConeGeometry(radius, height * 0.42, 7), flatMat(0x5c8a4d));
    base.position.y = height * 0.21; base.castShadow = true; base.receiveShadow = true;

    var mid = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.78, height * 0.52, 7), flatMat(0x6e5f5d));
    mid.position.y = height * 0.48; mid.rotation.y = 0.35; mid.castShadow = true; mid.receiveShadow = true;

    var snow = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.46, height * 0.46, 6), flatMat(0xdbeafe));
    snow.position.y = height * 0.78; snow.rotation.y = 0.2; snow.castShadow = true;

    var subPeak = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.55, height * 0.55, 6), flatMat(0x635759));
    subPeak.position.set(radius * 0.42, height * 0.27, radius * 0.18);
    var subSnow = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.28, height * 0.26, 6), flatMat(0xe2f0fb));
    subSnow.position.set(radius * 0.42, height * 0.48, radius * 0.18);

    mGroup.add(base, mid, snow, subPeak, subSnow);
    mGroup.position.set(lx, 1.4, lz);
    group.add(mGroup);

    this.addCollider(def.x + lx, def.z + lz, radius * 0.85);
    this.addCollider(def.x + lx + radius * 0.42, def.z + lz + radius * 0.18, radius * 0.48);
  },

  addFlowerPatch: function (group, lx, lz) {
    var patch = new THREE.Group();
    var petalColors = [0xfef08a, 0xf472b6, 0xffffff, 0x818cf8, 0xfb923c];
    var stemMat = this.mat(0x3f8f46, 0.85, 0);
    var centerMat = this.mat(0xf59e0b, 0.6, 0);

    var tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), this.mat(0x4ea854, 0.9, 0));
    tuft.scale.set(1.3, 0.35, 1.3); tuft.position.y = 0.18; patch.add(tuft);

    for (var i = 0; i < 4; i += 1) {
      var fg = new THREE.Group();
      var ang = (i / 4) * Math.PI * 2 + lx * 0.3;
      var distR = 0.45 + (i % 2) * 0.35;
      var stemH = 0.85 + (i % 3) * 0.35;

      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, stemH, 6), stemMat);
      stem.position.y = stemH * 0.5; fg.add(stem);

      var head = new THREE.Group(); head.position.y = stemH; head.rotation.x = 0.25;
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), centerMat));

      var pMat = this.mat(petalColors[(i + Math.abs(Math.round(lx))) % petalColors.length], 0.55, 0);
      for (var p = 0; p < 6; p += 1) {
        var pa = (p / 6) * Math.PI * 2;
        var petal = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), pMat);
        petal.scale.set(1.4, 0.45, 0.85);
        petal.position.set(Math.cos(pa) * 0.28, 0, Math.sin(pa) * 0.28);
        petal.rotation.y = -pa;
        head.add(petal);
      }
      fg.add(head);
      fg.position.set(Math.cos(ang) * distR, 0.15, Math.sin(ang) * distR);
      patch.add(fg);
    }

    patch.position.set(lx, 1.5, lz);
    group.add(patch);
  },

  addCozyTree: function (group, def, lx, lz, sakura, scale, hasApples, isPine) {
    var s = scale || 1, tree = new THREE.Group();
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * s, 0.72 * s, 3.6 * s, 8), this.mat(0x7c5338, 0.88, 0));
    trunk.position.y = 1.8 * s; trunk.castShadow = true; tree.add(trunk);

    if (isPine) {
      var pineMat = new THREE.MeshStandardMaterial({ color: 0x3b7a44, roughness: 0.85, flatShading: true });
      for (var lv = 0; lv < 3; lv += 1) {
        var cone = new THREE.Mesh(new THREE.ConeGeometry((2.4 - lv * 0.55) * s, 2.5 * s, 7), pineMat);
        cone.position.y = (3.4 + lv * 1.45) * s; cone.castShadow = true; tree.add(cone);
      }
    } else {
      var leafCol = sakura ? 0xffb7d5 : 0x459457;
      var c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.5 * s, 1), this.mat(leafCol, 0.78, 0));
      c1.position.y = 4.6 * s; c1.scale.set(1.18, 0.92, 1.18); c1.castShadow = true;
      var c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75 * s, 1), this.mat(sakura ? 0xffd1e6 : 0x57ad68, 0.78, 0));
      c2.position.set(0.95 * s, 5.5 * s, 0.5 * s);
      tree.add(c1, c2);

      if (hasApples) {
        var appleMat = this.mat(0xe11d48, 0.32, 0.08);
        var appleOffsets = [[1.8, 4.1, 1.3], [-1.7, 4.4, 1.2], [0.2, 3.9, 2.2], [-1.3, 4.9, -1.6], [1.6, 4.7, -1.3]];
        for (var a = 0; a < appleOffsets.length; a += 1) {
          var ao = appleOffsets[a];
          var apple = new THREE.Mesh(new THREE.SphereGeometry(0.36 * s, 10, 8), appleMat);
          apple.position.set(ao[0] * s, ao[1] * s, ao[2] * s);
          tree.add(apple);
        }
      }
    }

    tree.position.set(lx, 1.4, lz);
    group.add(tree);
    this.addCollider(def.x + lx, def.z + lz, 1.45 * s);
  },

  buildHomeInteractions: function (group, def, pts) {
    this.addPingPongTable(group, def, -5.5, 4.5);
    this.addPingPongTable(group, def, 5.5, 4.5);

    var hut = new THREE.Group();
    var walls = new THREE.Mesh(new THREE.BoxGeometry(11.5, 6.4, 8.8), this.mat(0xfce7f3, 0.8, 0)); walls.position.y = 3.2;
    var roof = new THREE.Mesh(new THREE.ConeGeometry(9.0, 4.8, 4), this.mat(0xec4899, 0.7, 0)); roof.rotation.y = Math.PI / 4; roof.position.y = 8.6;
    var door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 0.4), this.mat(0x8c583a, 0.75, 0)); door.position.set(0, 1.8, 4.4);
    hut.add(walls, roof, door); hut.position.set(-19, 1.5, -7); group.add(hut);
    this.addCollider(def.x - 19, def.z - 7, 6.4);
    pts.push({ type: "wardrobe", label: "進入「更衣小屋」更換造型", x: def.x - 19, z: def.z + 0.5, radius: 6.4 });

    var farmGroup = new THREE.Group(); farmGroup.position.set(-30, 1.55, 16); group.add(farmGroup);
    this.farmPlots = [];
    for (var i = 0; i < 12; i += 1) {
      var px = (i % 4) * 4.4, pz = Math.floor(i / 4) * 4.4;
      var soil = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.4, 3.5), this.mat(0x5c3a21, 0.95, 0)); soil.position.set(px, 0.2, pz);
      var plant = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.0, 6), this.mat(0x22c55e, 0.7, 0)); plant.position.set(px, 1.25, pz); plant.visible = false;
      farmGroup.add(soil, plant);
      var plot = { state: "empty", seed: null, progress: 0, soil: soil, plant: plant, wx: def.x - 30 + px, wz: def.z + 16 + pz };
      this.farmPlots.push(plot);
      pts.push({ type: "farm", label: "農田互動", plot: plot, x: plot.wx, z: plot.wz, radius: 3.1 });
    }

    var podium = new THREE.Mesh(new THREE.BoxGeometry(5.2, 5.2, 5.2), this.mat(0xffd166, 0.45, 0.25)); podium.position.set(18, 4.1, -12); group.add(podium);
    this.addCollider(def.x + 18, def.z - 12, 3.4);
    var beacon = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 24, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0, side: THREE.DoubleSide }));
    beacon.position.set(18, 14.5, -12); group.add(beacon); this.podiumBeacon = beacon;
    pts.push({ type: "podium", label: "登上頒獎台", x: def.x + 18, z: def.z - 6.5, radius: 6.8 });

    this.addLowPolyMountain(group, def, -4, -36, 13.5, 22);
    this.addLowPolyMountain(group, def, -26, -30, 9.5, 15);
    this.addLowPolyMountain(group, def, 28, -28, 10.5, 17);

    var homeTrees = [
      { x: -38, z: -12, s: 1.25, apple: true,  pine: false },
      { x: -42, z: 4,   s: 1.15, apple: false, pine: true  },
      { x: -36, z: 32,  s: 1.20, apple: true,  pine: false },
      { x: 36,  z: -14, s: 1.30, apple: true,  pine: false },
      { x: 40,  z: 2,   s: 1.15, apple: false, pine: true  },
      { x: 34,  z: 18,  s: 1.25, apple: true,  pine: false },
      { x: 26,  z: 32,  s: 1.10, apple: false, pine: false },
      { x: 14,  z: -28, s: 1.20, apple: false, pine: true  },
      { x: -16, z: -26, s: 1.15, apple: true,  pine: false },
      { x: 42,  z: -24, s: 1.05, apple: false, pine: true  }
    ];
    for (var t = 0; t < homeTrees.length; t += 1) {
      var ht = homeTrees[t];
      this.addCozyTree(group, def, ht.x, ht.z, false, ht.s, ht.apple, ht.pine);
    }

    var flowerCoords = [
      [-12, 14], [14, 14], [22, 6], [-10, -14], [10, -18],
      [26, 18], [-24, 6], [18, 28], [-14, 34], [8, 36]
    ];
    for (var f = 0; f < flowerCoords.length; f += 1) {
      this.addFlowerPatch(group, flowerCoords[f][0], flowerCoords[f][1]);
    }
    this.addBushCluster(group, def, -16, 4, true, 1.0);
    this.addBushCluster(group, def, 20, -2, false, 1.05);
    this.addBushCluster(group, def, 28, 12, true, 1.0);

    var homeAnimals = [
      { kind: "dog",    x: 16,  z: 14 },
      { kind: "cat",    x: -10, z: 22 },
      { kind: "bunny",  x: 24,  z: -2 },
      { kind: "turtle", x: 10,  z: 30 }
    ];
    for (var a = 0; a < homeAnimals.length; a += 1) {
      var ha = homeAnimals[a];
      var petMesh = this.createPetMesh(ha.kind);
      petMesh.position.set(ha.x, 1.5, ha.z);
      group.add(petMesh);
      this.wanderingEntities.push({ mesh: petMesh, def: def, vx: 1.8, vz: -1.4, speed: 2.5, radius: 1.1, turnTimer: 2.0 + a });
    }
  },

  createPetMesh: function (kind) {
    var g = new THREE.Group();
    if (kind === "dog") {
      var fur = this.mat(0xd97724, 0.65, 0.04);
      var darkFur = this.mat(0x6b3e1d, 0.72, 0.02);
      var cream = this.mat(0xfff1dc, 0.68, 0.02);
      var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.75, 10, 12), fur);
      body.rotation.z = Math.PI / 2; body.position.set(0, 0.72, 0);
      var backPatch = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), darkFur);
      backPatch.scale.set(1.1, 0.5, 0.9); backPatch.position.set(-0.15, 1.05, 0);
      var belly = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), cream);
      belly.scale.set(1.2, 0.6, 0.85); belly.position.set(0.05, 0.52, 0);
      [[-0.38, -0.28], [-0.38, 0.28], [0.38, -0.28], [0.38, 0.28]].forEach(function (lp) {
        var leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.35, 6, 8), cream);
        leg.position.set(lp[0], 0.28, lp[1]); g.add(leg);
      });
      var collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 16), this.mat(0xdc2626, 0.4, 0.1));
      collar.rotation.y = Math.PI / 2; collar.position.set(0.55, 1.02, 0);
      var tag = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), this.mat(0xfacc15, 0.3, 0.5));
      tag.position.set(0.95, 0.86, 0);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 14), fur); head.position.set(0.68, 1.48, 0);
      var snout = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), cream); snout.scale.set(1.05, 0.82, 0.95); snout.position.set(1.16, 1.32, 0);
      var nose = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), this.mat(0x1e293b, 0.2, 0.1)); nose.position.set(1.56, 1.4, 0);
      var earL = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.48, 8, 8), darkFur); earL.position.set(0.52, 1.38, -0.66); earL.rotation.x = 0.25;
      var earR = earL.clone(); earR.position.z = 0.66; earR.rotation.x = -0.25;
      var tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.46, 6, 8), darkFur); tail.position.set(-0.78, 1.08, 0); tail.rotation.z = 0.55;
      var tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), cream); tailTip.position.set(-0.92, 1.34, 0);
      g.add(body, backPatch, belly, collar, tag, head, snout, nose, earL, earR, tail, tailTip);
      this.addEyes(g, 1.24, 1.56, 0, 0.34);
    } else if (kind === "cat") {
      var catMat = this.mat(0xd99b72, 0.68, 0.02);
      var whiteMat = this.mat(0xffffff, 0.7, 0.02);
      var cBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.52, 0.68, 10, 12), catMat);
      cBody.rotation.z = Math.PI / 2; cBody.position.set(0, 0.62, 0);
      [[-0.36, -0.26], [-0.36, 0.26], [0.36, -0.26], [0.36, 0.26]].forEach(function (lp) {
        var paw = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 8), whiteMat);
        paw.rotation.x = Math.PI; paw.position.set(lp[0], 0.22, lp[1]); g.add(paw);
      });
      var cHead = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 14), catMat); cHead.scale.set(0.95, 0.92, 1.08); cHead.position.set(0.62, 1.28, 0);
      var muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), whiteMat); muzzle.position.set(1.16, 1.14, 0);
      var cEarL = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.52, 6), catMat); cEarL.position.set(0.56, 1.9, -0.42); cEarL.rotation.x = -0.22;
      var cEarR = cEarL.clone(); cEarR.position.z = 0.42; cEarR.rotation.x = 0.22;
      var cTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.65, 6, 8), catMat); cTail.position.set(-0.76, 1.08, 0); cTail.rotation.z = 0.65;
      g.add(cBody, cHead, muzzle, cEarL, cEarR, cTail);
      this.addEyes(g, 1.2, 1.34, 0, 0.26);
    } else if (kind === "bunny") {
      var wMat = this.mat(0xfff7fa, 0.68, 0.02);
      var pinkMat = this.mat(0xf472b6, 0.6, 0.02);
      var bBody = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), wMat); bBody.scale.set(1.18, 0.88, 0.95); bBody.position.set(0, 0.62, 0);
      var bTail = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), wMat); bTail.position.set(-0.74, 0.62, 0);
      var bHead = new THREE.Mesh(new THREE.SphereGeometry(0.64, 16, 14), wMat); bHead.position.set(0.62, 1.25, 0);
      var rL = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.72, 8, 8), wMat); rL.position.set(0.52, 2.08, -0.26); rL.rotation.x = -0.14;
      var rR = rL.clone(); rR.position.z = 0.26; rR.rotation.x = 0.14;
      var inL = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.54, 6, 6), pinkMat); inL.position.set(0.61, 2.08, -0.26); inL.rotation.x = -0.14;
      var inR = inL.clone(); inR.position.z = 0.26; inR.rotation.x = 0.14;
      var cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), pinkMat); cheekL.position.set(1.1, 1.14, -0.34);
      var cheekR = cheekL.clone(); cheekR.position.z = 0.34;
      g.add(bBody, bTail, bHead, rL, rR, inL, inR, cheekL, cheekR);
      this.addEyes(g, 1.18, 1.32, 0, 0.28);
    } else {
      var shellMat = new THREE.MeshStandardMaterial({ color: 0xa67449, roughness: 0.72, flatShading: true });
      var rimMat = this.mat(0x6b4423, 0.8, 0.02);
      var greenMat = this.mat(0x34c759, 0.55, 0.05);
      var shell = new THREE.Mesh(new THREE.SphereGeometry(0.88, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), shellMat);
      shell.scale.set(1.18, 0.72, 0.96); shell.position.y = 0.26;
      var rim = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.06, 0.16, 10), rimMat);
      rim.scale.set(1.05, 1, 0.88); rim.position.y = 0.26;
      var tHead = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), greenMat); tHead.scale.set(1.25, 0.9, 0.9); tHead.position.set(1.16, 0.38, 0);
      var finFL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 1.05), greenMat); finFL.position.set(0.45, 0.2, -0.96); finFL.rotation.y = 0.35;
      var finFR = finFL.clone(); finFR.position.z = 0.96; finFR.rotation.y = -0.35;
      var finBL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.55), greenMat); finBL.position.set(-0.72, 0.18, -0.68);
      var finBR = finBL.clone(); finBR.position.z = 0.68;
      g.add(shell, rim, tHead, finFL, finFR, finBL, finBR);
      this.addEyes(g, 1.44, 0.48, 0, 0.18);
    }
    return g;
  },

  createVillagerMesh: function (shirtColor) {
    var v = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.55, 8, 10), this.mat(shirtColor)); body.position.y = 1.05;
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 12), this.mat(0xf8d5b0)); head.position.y = 2.15;
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.64, 0.25, 12), this.mat(0xf4b942)); cap.position.y = 2.75;
    v.add(body, head, cap);
    this.addEyes(v, 0.58, 2.2, 0, 0.24);
    return v;
  },

  buildIslands: function () {
    this.islands = []; this.islandColliders = []; this.wanderingEntities = []; this.waterfallSheets = []; this.volcanoSparks = []; this.portalGlows = []; this.spinningGears = []; this.shoreFoams = [];
    var foamTex = this.createShoreFoamTexture();
    var kinds = ["dog", "cat", "bunny", "turtle"], villagerColors = [0x3b82f6, 0xef4444, 0x10b981, 0xf97316, 0x8b5cf6];
    for (var i = 0; i < this.islandDefs.length; i += 1) {
      var def = this.islandDefs[i], g = new THREE.Group(); g.position.set(def.x, 0, def.z);
      var base = new THREE.Mesh(new THREE.CylinderGeometry(def.radius * 1.05, def.radius * 1.24, 5.2, 24), this.mat(def.sideColor, 0.88, 0.02, this.textures.rock)); base.position.y = -1.6;
      var top = new THREE.Mesh(new THREE.CylinderGeometry(def.radius * 0.99, def.radius * 1.03, 1.15, 24), this.mat(def.topColor, 0.82, 0.02, this.textures.grass)); top.position.y = 1.08;
      g.add(base, top);

      for (var sf = 0; sf < 2; sf += 1) {
        var foamRing = new THREE.Mesh(
          new THREE.PlaneGeometry(def.radius * 2.75, def.radius * 2.75),
          new THREE.MeshBasicMaterial({
            map: foamTex,
            transparent: true,
            opacity: 0.65 - sf * 0.22,
            depthWrite: false
          })
        );
        foamRing.rotation.x = -Math.PI / 2;
        foamRing.position.y = -0.35 + sf * 0.04;
        g.add(foamRing);
        this.shoreFoams.push({ mesh: foamRing, phase: i * 1.3 + sf * Math.PI, baseScale: 1.0 + sf * 0.06 });
      }

      var pier = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.95, 11.2), this.mat(0xb87c4b, 0.85, 0)); pier.position.set(0, 0.58, def.radius * 1.02); g.add(pier);
      this.addBiomeLandmark(g, def);

      if (def.biome !== "arena") {
        this.addCozyTree(g, def, -def.radius * 0.58, -def.radius * 0.25, def.biome === "workshop" || def.isHome, 1.3, false, false);
        this.addCozyTree(g, def, def.radius * 0.58, -def.radius * 0.22, false, 1.22, false, false);

        var v1 = this.createVillagerMesh(villagerColors[i % villagerColors.length]);
        v1.position.set(-6.2, 1.4, 2.2); g.add(v1);
        this.wanderingEntities.push({ mesh: v1, def: def, vx: 2.2, vz: 1.4, speed: 2.6, radius: 1.0, turnTimer: 2.5 });

        var v2 = this.createVillagerMesh(villagerColors[(i + 2) % villagerColors.length]);
        v2.position.set(6.4, 1.4, -3.2); g.add(v2);
        this.wanderingEntities.push({ mesh: v2, def: def, vx: -1.8, vz: 2.0, speed: 2.4, radius: 1.0, turnTimer: 3.1 });

        if (!def.isHome) {
          var animal = this.createPetMesh(kinds[i % kinds.length]);
          animal.position.set(6.8, 1.5, 8.8); g.add(animal);
          this.wanderingEntities.push({ mesh: animal, def: def, vx: 1.6, vz: -1.8, speed: 2.5, radius: 1.0, turnTimer: 2.0 });
        }
      }

      var pts = [];
      if (def.isHome) {
        this.buildHomeInteractions(g, def, pts);
      } else {
        var portalGroup = new THREE.Group(); portalGroup.position.set(0, 1.5, -4.5);
        var arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.55, 12, 26, Math.PI), this.mat(0xf8fafc, 0.45, 0.1));
        var pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.6, 10), this.mat(0xe2e8f0, 0.5, 0.1)); pillarL.position.set(-3.4, -0.75, 0);
        var pillarR = pillarL.clone(); pillarR.position.x = 3.4;
        var lightBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 11, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })); lightBeam.position.set(0, 5.2, 0);
        var lightFloor = new THREE.Mesh(new THREE.CircleGeometry(2.75, 20), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); lightFloor.rotation.x = -Math.PI / 2; lightFloor.position.set(0, 0.08, 0);
        portalGroup.add(arch, pillarL, pillarR, lightBeam, lightFloor); g.add(portalGroup);
        this.portalGlows.push({ beam: lightBeam, floor: lightFloor, phase: i * 1.1 });
        pts.push({ type: "hall", label: "穿過光門查看「" + def.name + "」說明", def: def, x: def.x, z: def.z - 1.5, radius: 6.8 });
      }
      pts.push({ type: "boat", label: "搭船出海", x: def.x, z: def.z + def.radius * 0.98, radius: 7.2 });
      this.scene.add(g); this.islands.push({ def: def, group: g, interactPoints: pts });
    }
  },

  buildBoat: function () {
    var boat = new THREE.Group(), hull = this.createBoatHullMesh(8.2, 3.4, 2.1, 0x6b3e26, 0xd9b382); hull.position.y = 1.15; boat.add(hull);
    var home = this.islandDefs[0]; boat.position.set(home.x, 0, home.z + home.radius + 8.0);
    this.boatGroup = boat; this.scene.add(boat);
  },

  makeBannerTex: function (text) {
    var c = document.createElement("canvas"); c.width = 380; c.height = 76; var ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(61,49,42,0.92)"; ctx.fillRect(8, 10, 364, 56); ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4; ctx.strokeRect(8, 10, 364, 56);
    ctx.fillStyle = "#fffdf7"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, 190, 38);
    return new THREE.CanvasTexture(c);
  },

  buildPlayer: function () {
    var p = new THREE.Group(), skinMat = this.mat(0xf8d5b0);
    var pants = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.48, 8, 10), this.mat(0x4a5d7c)); pants.position.y = 0.68;
    var body = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 0.72, 8, 12), this.mat(0xff9ebb)); body.position.y = 1.44;
    var blade = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 14), this.mat(0xd9383a, 0.5, 0.1)); blade.rotation.x = Math.PI / 2; blade.position.set(-0.64, 1.72, 0);
    var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.65, 8), this.mat(0x8c583a)); handle.position.set(-0.64, 1.15, 0);
    var armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.46, 6, 8), skinMat); armL.position.set(0, 1.45, -0.76);
    var armR = armL.clone(); armR.position.z = 0.76;
    var legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.46, 6, 8), this.mat(0x334155)); legL.position.set(0, 0.45, -0.28);
    var legR = legL.clone(); legR.position.z = 0.28;

    var headGroup = new THREE.Group(); headGroup.position.y = 2.62;
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 16), skinMat);
    var hair = new THREE.Mesh(new THREE.SphereGeometry(0.83, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), this.mat(0x4a3728)); hair.position.y = 0.15;
    var hatGroup = new THREE.Group(); hatGroup.position.y = 0.66;
    headGroup.add(head, hair, hatGroup); this.addEyes(headGroup, 0.72, 0.05, 0, 0.27);

    var sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.makeBannerTex("我要成為桌球王"), transparent: true })); sprite.scale.set(9.0, 1.8, 1); sprite.position.set(0, 4.6, 0); sprite.visible = false;
    p.add(pants, body, blade, handle, armL, armR, legL, legR, headGroup, sprite);
    this.playerPantsMesh = pants; this.playerBodyMesh = body; this.playerArmL = armL; this.playerArmR = armR; this.playerLegL = legL; this.playerLegR = legR;
    this.playerHeadGroup = headGroup; this.playerHatGroup = hatGroup; this.playerTagSprite = sprite;
    this.playerGroup = p; this.scene.add(p); this.applyCustomization();
  },

  buildPet: function () { this.petGroup = this.createPetMesh(this.petType); this.petGroup.scale.setScalar(0.92); this.scene.add(this.petGroup); },

  applyCustomization: function () {
    var st = this.styles[this.styleIndex] || this.styles[0], col = this.colors[this.colorIndex] || this.colors[0], hat = this.hats[this.hatIndex] || this.hats[0];
    if (this.playerBodyMesh) { this.playerBodyMesh.material.color.setHex(col.shirt); this.playerBodyMesh.scale.set(st.coat ? 1.2 : 1, st.scaleY, st.coat ? 1.16 : 1); }
    if (this.playerPantsMesh) this.playerPantsMesh.material.color.setHex(col.pants);
    if (this.playerHatGroup) {
      while (this.playerHatGroup.children.length) this.playerHatGroup.remove(this.playerHatGroup.children[0]);
      if (hat.kind === "band") { var b = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.12, 8, 18), this.mat(hat.color)); b.rotation.x = Math.PI / 2; this.playerHatGroup.add(b); }
      else if (hat.kind === "beret") { var m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.78, 0.3, 16), this.mat(hat.color)); this.playerHatGroup.add(m); }
      else if (hat.kind === "crown") { var c = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.58, 6), this.mat(hat.color)); c.position.y = 0.2; this.playerHatGroup.add(c); }
    }
    if (this.petGroup) { var pos = this.petGroup.position.clone(); this.scene.remove(this.petGroup); this.petGroup = this.createPetMesh(this.petType); this.petGroup.scale.setScalar(0.92); this.petGroup.position.copy(pos); this.scene.add(this.petGroup); }
  },

  placePlayerOnIsland: function (idx, ox, oz) {
    var def = this.islandDefs[idx] || this.islandDefs[0];
    this.currentIslandIdx = def.index; this.mode = "island"; this.playerY = 1.5; this.playerVy = 0; this.isGrounded = true;
    if (this.playerTagSprite) this.playerTagSprite.visible = false;
    this.playerGroup.position.set(def.x + (ox || 0), this.playerY, def.z + (oz || 20));
    this.petGroup.position.set(def.x + (ox || 0) - 2.4, 1.5, def.z + (oz || 20) + 1.8);
    this.boatGroup.position.set(def.x, 0, def.z + def.radius + 8.0);
    if (this.cutsceneDone) this.startBgm("outside");
  },

  boardBoat: function () {
    var def = this.islandDefs[this.currentIslandIdx] || this.islandDefs[0];
    this.mode = "boat"; if (this.playerTagSprite) this.playerTagSprite.visible = true;
    this.boatGroup.position.set(def.x, 0, def.z + def.radius + 7.5); this.playSfx("boat"); this.startBgm("outside");
  },

  getFiveStampCount: function () {
    if (typeof GameState === "undefined" || !Array.isArray(GameState.stamps)) return 0;
    return GameState.stamps.slice(0, 5).filter(Boolean).length;
  },

  plantSeedOnPlot: function (plot, seedKey) {
    if (!plot || !this.seedDefs[seedKey]) return;
    this.selectedSeed = seedKey;
    plot.state = "growing"; plot.seed = seedKey; plot.progress = 0;
    plot.plant.visible = true; plot.plant.scale.set(0.4, 0.35, 0.4);
    plot.plant.material.color.setHex(this.seedDefs[seedKey].color);
    this.playSfx("click");
    this.showToast("播下「" + this.seedDefs[seedKey].name + "」，記得再按 E 澆水！");
  },

  interactFarmPlot: function (plot) {
    if (!plot) return;
    if (plot.state === "empty") {
      this.openSeedPicker(plot);
    } else if (plot.state === "growing") {
      plot.progress += 0.5; plot.soil.material.color.setHex(0x3b2314);
      this.playSfx("water"); this.showToast("已澆水！作物加速生長中");
    } else if (plot.state === "ready") {
      plot.state = "empty"; plot.seed = null; plot.progress = 0; plot.plant.visible = false; plot.soil.material.color.setHex(0x5c3a21);
      this.inventory.crops += 1; this.playSfx("harvest"); this.showToast("收割成功！農作存量：" + this.inventory.crops);
    }
  },

  triggerInteract: function () {
    if (!this.nearbyPrompt || this.transitioning) return;
    var p = this.nearbyPrompt;
    if (p.type === "wardrobe") this.toggleWardrobeModal(true);
    else if (p.type === "farm") this.interactFarmPlot(p.plot);
    else if (p.type === "boat") this.boardBoat();
    else if (p.type === "hall" && p.def) this.openHallBrief(p.def);
    else if (p.type === "podium" && this.getFiveStampCount() >= 5) {
   var wasFinished = this.gameTimerFinished;
   this.gameTimerRunning = false;
   this.gameTimerFinished = true;
   this.updateTimerUI();
   var endTimeEl = document.getElementById("voxel-ending-time");
   if (endTimeEl) endTimeEl.textContent = "總通關時間：" + this.formatGameTime(this.gameTimerSec);
   if (!wasFinished && typeof Multiplayer !== "undefined" && Multiplayer.submitScore) {
     Multiplayer.submitScore(this.gameTimerSec);
   }
   this.playSfx("win");
   this.endingEl.style.display = "block";
 }
  },

  triggerFailureEnding: function (reason) {
    if (this.failEndingOpen || (this.endingEl && this.endingEl.style.display === "block")) return;
    this.failEndingOpen = true;
    this.gameTimerRunning = false;
    this.gameTimerFinished = true;
    this.keys = {};
    this.isDraggingOrbit = false;
    this.orbitPointerId = null;
    this.nearbyPrompt = null;
    this.bigMapOpen = false;
    if (this.bigMapEl) this.bigMapEl.style.display = "none";
    this.wardrobeOpen = false;
    if (this.wardrobeModalEl) this.wardrobeModalEl.style.display = "none";
    this.closeSeedPicker();
    this.closeHallBrief();
    this.updateTimerUI();

    var titleEl = document.getElementById("voxel-fail-title");
    var descEl = document.getElementById("voxel-fail-desc");
    var statsEl = document.getElementById("voxel-fail-stats");
    if (reason === "timeout") {
      if (titleEl) titleEl.textContent = "時間到・挑戰失敗";
      if (descEl) descEl.textContent = "超過限時 " + this.formatGameTime(this.timeLimitSec) + "，本次桌球王征途暫時落幕！你可以保留印章重新計時再戰，或從頭開始。";
    } else {
      if (titleEl) titleEl.textContent = "船隻沉沒・挑戰失敗";
      if (descEl) descEl.textContent = "生命值歸零，你的小船在海域中被撞毀！你可以保留印章回到主島重整出發，或從頭開始。";
    }
    if (statsEl) {
      statsEl.textContent = "已收集印章 " + this.getFiveStampCount() + "/5 ｜ 耗時 " + this.formatGameTime(this.gameTimerSec) + " ｜ 農作 " + this.inventory.crops;
    }

    if (this.failEndingEl) this.failEndingEl.style.display = "block";
    if (this.touchControlsEl) this.touchControlsEl.style.display = "none";
    this.playSfx("fail");
  },

  retryAfterFailure: function () {
    var self = this;
    var timedOut = this.timeLimitSec > 0 && this.gameTimerSec >= this.timeLimitSec;
    this.failEndingOpen = false;
    if (this.failEndingEl) this.failEndingEl.style.display = "none";
    this.keys = {};
    this.lives = this.maxLives;
    this.ramCooldown = 2.0;
    if (timedOut) this.gameTimerSec = 0;
    this.gameTimerFinished = false;
    this.gameTimerRunning = true;
    this.lastTimerTick = performance.now();
    this.updateTimerUI();
    this.playSfx("click");
    this.smoothTransition(function () {
      if (typeof GameState !== "undefined") GameState.scene = "lobby";
      self.placePlayerOnIsland(0, 0, 20);
      self.showToast("已補滿生命並返回主島，印章進度已保留！");
    });
  },

  resetWholeGame: function () {
    var self = this;
    this.failEndingOpen = false;
    if (this.failEndingEl) this.failEndingEl.style.display = "none";
    if (this.endingEl) this.endingEl.style.display = "none";
    this.keys = {};
    this.lives = this.maxLives;
    this.ramCooldown = 0;
    this.inventory.crops = 0;
    for (var i = 0; i < this.farmPlots.length; i += 1) {
      var fp = this.farmPlots[i];
      fp.state = "empty"; fp.seed = null; fp.progress = 0;
      fp.plant.visible = false; fp.soil.material.color.setHex(0x5c3a21);
    }
    this.gameTimerSec = 0;
    this.gameTimerFinished = false;
    this.gameTimerRunning = true;
    this.lastTimerTick = performance.now();
    this.updateTimerUI();
    this.smoothTransition(function () {
      if (typeof GameState !== "undefined" && GameState.reset) GameState.reset();
      if (typeof GameState !== "undefined") GameState.scene = "lobby";
      self.placePlayerOnIsland(0, 0, 20);
    });
  },
  bindEvents: function () {
    var self = this;
    [this.topBarEl, this.hudEl, this.interactEl, this.endingEl, this.failEndingEl, this.minimapEl, this.bigMapEl, this.hallBriefEl, this.wardrobeModalEl, this.seedModalEl, this.introCutsceneEl].forEach(function (el) {
      if (!el) return; ["pointerdown", "mousedown", "click", "touchstart"].forEach(function (evt) { el.addEventListener(evt, function (e) { e.stopPropagation(); }); });
    });

    this.overlayEl.addEventListener("pointerdown", function (e) {
    if (!self.cutsceneDone || self.bigMapOpen || self.wardrobeOpen || self.seedPickerOpen || self.failEndingOpen || self.endingEl.style.display === "block" || self.hallBriefEl.style.display === "block") return;
    if (self.orbitPointerId !== null) return;
    self.orbitPointerId = e.pointerId;
    self.isDraggingOrbit = true; self.lastPointerX = e.clientX; self.lastPointerY = e.clientY;
  });
  window.addEventListener("pointermove", function (e) {
    if (!self.isDraggingOrbit || (self.orbitPointerId !== null && e.pointerId !== self.orbitPointerId)) return;
    var dx = e.clientX - self.lastPointerX, dy = e.clientY - self.lastPointerY; self.lastPointerX = e.clientX; self.lastPointerY = e.clientY;
    if (self.cameraMode === "first") { self.firstYaw -= dx * 0.0055; self.firstPitch = Math.max(-0.65, Math.min(0.65, self.firstPitch - dy * 0.0045)); }
    else { self.orbitYaw -= dx * 0.0075; self.orbitPitch = Math.max(0.16, Math.min(1.22, self.orbitPitch + dy * 0.006)); }
  });
  var endOrbit = function (e) {
    if (self.orbitPointerId !== null && e && e.pointerId !== undefined && e.pointerId !== self.orbitPointerId) return;
    self.isDraggingOrbit = false;
    self.orbitPointerId = null;
  };
  window.addEventListener("pointerup", endOrbit);
  window.addEventListener("pointercancel", endOrbit);
    this.overlayEl.addEventListener("wheel", function (e) { if (self.cameraMode === "first") return; e.preventDefault(); self.orbitDist = Math.max(18, Math.min(125, self.orbitDist + e.deltaY * 0.035)); }, { passive: false });

    this.minimapCanvas.addEventListener("click", function () { self.toggleBigMap(true); });
    document.getElementById("voxel-map-btn").onclick = function () { self.toggleBigMap(); };
    document.getElementById("bigmap-close-btn").onclick = function () { self.toggleBigMap(false); };
    this.bigMapCanvas.addEventListener("click", function (e) {
      var rect = self.bigMapCanvas.getBoundingClientRect(), x = (e.clientX - rect.left) * (self.bigMapCanvas.width / rect.width), y = (e.clientY - rect.top) * (self.bigMapCanvas.height / rect.height);
      for (var i = 0; i < self.islandDefs.length; i += 1) {
        var d = self.islandDefs[i];
        if (d._mapX !== undefined && Math.hypot(x - d._mapX, y - d._mapY) <= d._mapR + 10) {
          self.playSfx("click"); self.bigMapInfoEl.innerHTML = "<strong>" + d.name + "</strong>｜" + d.brief + (d.controls ? "<br><span style='color:#ffd166;'>操作：" + d.controls + "</span>" : ""); return;
        }
      }
    });

    document.getElementById("hall-brief-cancel").onclick = function () { self.closeHallBrief(); };
    document.getElementById("hall-brief-enter").onclick = function () { self.enterPendingHall(); };

    document.getElementById("w-style").onchange = function (e) { self.styleIndex = Number(e.target.value) || 0; self.applyCustomization(); };
    document.getElementById("w-color").onchange = function (e) { self.colorIndex = Number(e.target.value) || 0; self.applyCustomization(); };
    document.getElementById("w-hat").onchange = function (e) { self.hatIndex = Number(e.target.value) || 0; self.applyCustomization(); };
    document.getElementById("w-pet").onchange = function (e) { self.petType = e.target.value; self.applyCustomization(); };
    document.getElementById("w-close").onclick = function () { self.toggleWardrobeModal(false); };

    document.querySelectorAll(".seed-pick-btn").forEach(function (btn) {
      btn.onclick = function () {
        var plot = self.pendingFarmPlot;
        self.closeSeedPicker();
        self.plantSeedOnPlot(plot, btn.getAttribute("data-seed"));
      };
    });
    document.getElementById("seed-cancel").onclick = function () { self.closeSeedPicker(); };

    document.getElementById("cutscene-skip-btn").onclick = function () { self.finishIntroCutscene(); };
    document.addEventListener("click", function () { document.querySelectorAll(".excel-dd.open").forEach(function (el) { el.classList.remove("open"); }); });
    var sWrap = document.getElementById("dd-settings");
    sWrap.querySelector(".excel-dd-btn").onclick = function (e) { e.stopPropagation(); var wasOpen = sWrap.classList.contains("open"); document.querySelectorAll(".excel-dd.open").forEach(function (el) { el.classList.remove("open"); }); if (!wasOpen) sWrap.classList.add("open"); };
    sWrap.querySelector(".excel-dd-menu").onclick = function (e) { e.stopPropagation(); };

    document.getElementById("opt-time").onchange = function (e) { self.timeMode = e.target.value; self.playSfx("click"); };
    document.getElementById("opt-weather").onchange = function (e) { self.weatherMode = e.target.value; self.playSfx("click"); };
    document.getElementById("opt-weather-on").onchange = function (e) { self.weatherEnabled = e.target.checked; self.playSfx("click"); };
    document.getElementById("opt-bgm").onchange = function (e) { self.bgmEnabled = e.target.checked; self.ensureAudio(); self.playSfx("click"); };
    document.getElementById("opt-sfx").onchange = function (e) { self.sfxEnabled = e.target.checked; self.ensureAudio(); self.syncOceanSound(self.lastScene === "lobby"); if (self.sfxEnabled) self.playSfx("click"); };
    document.getElementById("opt-vol").oninput = function (e) { self.masterVolume = Number(e.target.value) / 100; document.getElementById("opt-vol-text").textContent = e.target.value + "%"; if (self.masterGain && self.audioCtx) self.masterGain.gain.setTargetAtTime(self.masterVolume, self.audioCtx.currentTime, 0.05); };

    var syncViewport = function () {
    if (self.renderer && self.camera) {
      self.camera.aspect = window.innerWidth / window.innerHeight;
      self.camera.updateProjectionMatrix();
      self.renderer.setSize(window.innerWidth, window.innerHeight);
    }
    if (self.isTouchDevice) {
      var inLobbyNow = (typeof GameState === "undefined" || (GameState.scene === "lobby" && !GameState.doorTransition)) && self.cutsceneDone;
      self.syncTouchUI(inLobbyNow);
    }
  };
  window.addEventListener("resize", syncViewport);
  window.addEventListener("orientationchange", function () {
    setTimeout(syncViewport, 250);
    setTimeout(syncViewport, 600);
  });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", syncViewport);
    window.addEventListener("keydown", function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (self.failEndingOpen || (self.endingEl && self.endingEl.style.display === "block")) return;
      if (typeof GameState !== "undefined" && GameState.scene !== "lobby") return;
      var k = e.key.toLowerCase(); self.keys[k] = true;
      if (k === "m") { e.preventDefault(); self.toggleBigMap(); return; }
      if (k === "v") { self.cameraMode = "first"; self.firstYaw = self.playerGroup ? self.playerGroup.rotation.y : 0; self.firstPitch = 0; self.playSfx("click"); }
      if (k === "c") { self.cameraMode = "third"; self.playSfx("click"); }
      if ((k === " " || e.code === "Space") && self.mode === "island" && self.isGrounded && self.cutsceneDone && !self.bigMapOpen && !self.wardrobeOpen && !self.seedPickerOpen) { e.preventDefault(); self.playerVy = 12.5; self.isGrounded = false; self.playSfx("jump"); }
      if (k === "e" && self.cutsceneDone && self.overlayEl.style.display !== "none" && !self.bigMapOpen && !self.seedPickerOpen) {
        e.preventDefault();
        if (self.wardrobeOpen) self.toggleWardrobeModal(false);
        else if (self.hallBriefEl.style.display === "block") self.enterPendingHall();
        else self.triggerInteract();
      }
    }, true);
    window.addEventListener("keyup", function (e) {
      var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      self.keys[e.key.toLowerCase()] = false;
    }, true);
    document.getElementById("voxel-interact-btn").onclick = function () { self.triggerInteract(); };
    document.getElementById("voxel-board-btn").onclick = function () { if (self.mode === "island") self.boardBoat(); else { self.playSfx("land"); self.placePlayerOnIsland(self.currentIslandIdx, 0, 20); } };
    document.getElementById("voxel-sail-home-btn").onclick = function () { self.mode = "boat"; if (self.playerTagSprite) self.playerTagSprite.visible = true; var home = self.islandDefs[0]; self.boatGroup.position.set(home.x, 0, home.z + home.radius + 8.0); self.playSfx("boat"); self.startBgm("outside"); };
    document.getElementById("voxel-replay-btn").onclick = function () { self.playSfx("click"); self.resetWholeGame(); };
    document.getElementById("voxel-fail-retry-btn").onclick = function () { self.retryAfterFailure(); };
  document.getElementById("voxel-fail-reset-btn").onclick = function () { self.playSfx("click"); self.resetWholeGame(); };
  },

  resolvePlayerCollisions: function (nx, nz, playerRadius) {
    var x = nx, z = nz;
    for (var pass = 0; pass < 3; pass += 1) {
      for (var i = 0; i < this.islandColliders.length; i += 1) {
        var col = this.islandColliders[i], dx = x - col.x, dz = z - col.z, dist = Math.hypot(dx, dz) || 0.001, minDist = col.r + playerRadius;
        if (dist < minDist) { var push = (minDist - dist) / dist; x += dx * push; z += dz * push; }
      }
    }
    return { x: x, z: z };
  },

  updateFarmGrowth: function (dt) {
    for (var i = 0; i < this.farmPlots.length; i += 1) {
      var p = this.farmPlots[i];
      if (p.state === "growing") {
        p.progress += dt / (this.seedDefs[p.seed] ? this.seedDefs[p.seed].growSec : 6);
        var s = 0.4 + Math.min(1, p.progress) * 0.9; p.plant.scale.set(s, s, s);
        if (p.progress >= 1) { p.state = "ready"; p.plant.material.color.setHex(0xfef08a); }
      }
    }
  },

  updateNpcBoats: function (dt, t) {
    for (var b = 0; b < this.npcBoats.length; b += 1) {
      var nb = this.npcBoats[b], nx = nb.mesh.position.x + nb.vx * dt, nz = nb.mesh.position.z + nb.vz * dt;
      for (var i = 0; i < this.islandDefs.length; i += 1) {
        var d = this.islandDefs[i], dx = nx - d.x, dz = nz - d.z, dist = Math.hypot(dx, dz) || 0.001, safeR = d.radius + nb.radius + 16;
        if (dist < safeR) { var tx = -dz / dist, tz = dx / dist, speed = Math.hypot(nb.vx, nb.vz); nb.vx = tx * speed; nb.vz = tz * speed; nx = d.x + (dx / dist) * safeR; nz = d.z + (dz / dist) * safeR; }
      }
      if (Math.hypot(nx, nz) > 560) { nb.vx *= -1; nb.vz *= -1; }
      nb.mesh.position.set(nx, Math.sin(t * 2 + b) * 0.25, nz); nb.mesh.rotation.y = Math.atan2(nb.vx, nb.vz);
    }
  },

  updateEnvironmentEffects: function (t) {
    for (var w = 0; w < this.waterfallSheets.length; w += 1) {
      var wf = this.waterfallSheets[w];
      if (wf.kind === "ribbon") {
        wf.tex.offset.y = (wf.tex.offset.y - 0.016 * wf.speed) % 1;
        wf.mesh.material.opacity = wf.baseOp + Math.sin(t * 5 + wf.phase) * 0.06;
      } else if (wf.kind === "foam") {
        wf.mesh.rotation.z += wf.rotSpeed * 0.016;
        wf.mesh.scale.setScalar(0.95 + Math.sin(t * 4 + wf.phase) * 0.08);
      } else if (wf.kind === "mist") {
        var cycle = (t * 0.35 + wf.phase) % 1;
        wf.mesh.position.set(wf.baseX + Math.sin(t * 1.5 + wf.phase) * 1.4, 0.7 + cycle * 5.8, wf.baseZ + cycle * 1.6);
        wf.mesh.scale.setScalar(0.7 + cycle * 1.35);
        wf.mesh.material.opacity = Math.sin(cycle * Math.PI) * 0.34;
      }
    }
    for (var sf = 0; sf < this.shoreFoams.length; sf += 1) {
      var foam = this.shoreFoams[sf];
      var wave = (Math.sin(t * 1.8 + foam.phase) + 1) * 0.5;
      foam.mesh.scale.setScalar(foam.baseScale + wave * 0.08);
      var foamMax = this.isNightNow ? 0.22 : 0.74;
      foam.mesh.material.opacity = (0.18 + wave * 0.82) * foamMax;
    }
    if (this.lighthouseBeamGroup && this.lighthouseBeamGroup.visible) {
      this.lighthouseBeamGroup.rotation.y = t * 0.75;
    }
    for (var gr = 0; gr < this.spinningGears.length; gr += 1) {
      this.spinningGears[gr].mesh.rotation.z += this.spinningGears[gr].speed;
    }
    if (this.lavaGlow) this.lavaGlow.material.color.setHex(Math.sin(t * 5) > 0 ? 0xff5a1f : 0xff9f1c);
    for (var s = 0; s < this.volcanoSparks.length; s += 1) { var sp = this.volcanoSparks[s], p = (t * 0.55 + sp.phase) % 1; sp.mesh.position.set(sp.baseX + Math.sin(t * 2 + sp.phase) * p * 3.5, 22.8 + p * 18, sp.baseZ + Math.cos(t * 2 + sp.phase) * p * 3.5); sp.mesh.scale.setScalar(0.5 + p * 1.4); sp.mesh.material.opacity = (1 - p) * 0.85; }
    for (var gIdx = 0; gIdx < this.portalGlows.length; gIdx += 1) { var pg = this.portalGlows[gIdx]; pg.beam.material.opacity = 0.24 + Math.sin(t * 3.4 + pg.phase) * 0.14; pg.floor.material.opacity = 0.4 + Math.sin(t * 3.4 + pg.phase) * 0.2; }
  },

  drawMinimap: function () {
    if (!this.minimapCanvas) return;
    var ctx = this.minimapCanvas.getContext("2d"), W = 166, H = 166, scale = 0.19, cx = W * 0.5, cy = H * 0.5;
    ctx.clearRect(0, 0, W, H);
    var px = this.mode === "boat" ? this.boatGroup.position.x : this.playerGroup.position.x, pz = this.mode === "boat" ? this.boatGroup.position.z : this.playerGroup.position.z;
    var stamps = typeof GameState !== "undefined" && Array.isArray(GameState.stamps) ? GameState.stamps : [], nearest = null, nearestDist = Infinity;
    for (var i = 0; i < this.islandDefs.length; i += 1) {
      var d = this.islandDefs[i], mx = cx + d.x * scale, my = cy + d.z * scale, collected = d.hallIndex >= 0 && stamps[d.hallIndex];
      ctx.fillStyle = d.isHome ? "#ffd166" : (collected ? "#69b86b" : "#fffdf7");
      ctx.beginPath(); ctx.arc(mx, my, Math.max(4, d.radius * scale * 0.72), 0, Math.PI * 2); ctx.fill();
      if (!d.isHome && !collected) { var dist = Math.hypot(d.x - px, d.z - pz); if (dist < nearestDist) { nearestDist = dist; nearest = d; } }
    }
    ctx.fillStyle = "#ff4d6d"; ctx.beginPath(); ctx.arc(cx + px * scale, cy + pz * scale, 4.2, 0, Math.PI * 2); ctx.fill();
    var compassEl = document.getElementById("voxel-compass-text");
    if (compassEl) compassEl.textContent = nearest ? "目標 " + nearest.name + " (" + Math.round(nearestDist) + "m) [M]" : "五印章齊全！回主島登頒獎台";
  },

  updateMovement: function (dt, t) {
    if (this.ramCooldown > 0) this.ramCooldown -= dt;
    this.updateDayAndWeather(dt, t);
    this.updateFarmGrowth(dt);
    this.updateExplosions(dt);

    for (var c = 0; c < this.clouds.length; c += 1) { this.clouds[c].mesh.position.x += this.clouds[c].speed * dt; if (this.clouds[c].mesh.position.x > 460) this.clouds[c].mesh.position.x = -460; }
    for (var s = 0; s < this.seagulls.length; s += 1) { var sg = this.seagulls[s]; sg.angle += sg.speed * dt; sg.mesh.position.set(Math.cos(sg.angle) * sg.radius, 31 + Math.sin(t * 1.4 + sg.phase) * 2.2, Math.sin(sg.angle) * sg.radius); sg.mesh.rotation.y = -sg.angle; var flap = Math.sin(t * 9 + sg.phase) * 0.55; sg.wingL.rotation.z = flap; sg.wingR.rotation.z = -flap; }
    this.updateNpcBoats(dt, t); this.updateEnvironmentEffects(t);

    for (var e = 0; e < this.wanderingEntities.length; e += 1) {
      var ent = this.wanderingEntities[e];
      ent.turnTimer -= dt;
      if (ent.turnTimer <= 0) {
        var newAng = Math.random() * Math.PI * 2;
        ent.vx = Math.cos(newAng) * ent.speed;
        ent.vz = Math.sin(newAng) * ent.speed;
        ent.turnTimer = 2.2 + Math.random() * 3.0;
      }
      var nxL = ent.mesh.position.x + ent.vx * dt;
      var nzL = ent.mesh.position.z + ent.vz * dt;
      var wx = ent.def.x + nxL, wz = ent.def.z + nzL;
      var hit = Math.hypot(nxL, nzL) > ent.def.radius * 0.84;
      if (!hit) {
        for (var ci = 0; ci < this.islandColliders.length; ci += 1) {
          var col = this.islandColliders[ci];
          if (Math.hypot(wx - col.x, wz - col.z) < col.r + ent.radius) { hit = true; break; }
        }
      }
      if (hit) {
        var bounceAng = Math.atan2(-ent.vz, -ent.vx) + (Math.random() - 0.5) * 1.4;
        ent.vx = Math.cos(bounceAng) * ent.speed;
        ent.vz = Math.sin(bounceAng) * ent.speed;
        ent.turnTimer = 1.6 + Math.random() * 2.0;
      } else {
        ent.mesh.position.x = nxL;
        ent.mesh.position.z = nzL;
        ent.mesh.rotation.y = Math.atan2(ent.vx, ent.vz);
      }
    }

    if (!this.cutsceneDone || this.failEndingOpen || this.endingEl.style.display === "block" || this.bigMapOpen || this.wardrobeOpen || this.seedPickerOpen || this.hallBriefEl.style.display === "block") { this.nearbyPrompt = null; return; }

    var inX = 0, inZ = 0;
    if (this.keys["w"] || this.keys["arrowup"]) inZ -= 1;
    if (this.keys["s"] || this.keys["arrowdown"]) inZ += 1;
    if (this.keys["a"] || this.keys["arrowleft"]) inX -= 1;
    if (this.keys["d"] || this.keys["arrowright"]) inX += 1;
    var len = Math.hypot(inX, inZ); if (len > 0) { inX /= len; inZ /= len; }

    var fwdX = -Math.sin(this.orbitYaw), fwdZ = -Math.cos(this.orbitYaw), rightX = Math.cos(this.orbitYaw), rightZ = -Math.sin(this.orbitYaw);
    if (this.cameraMode === "first") { fwdX = Math.sin(this.firstYaw); fwdZ = Math.cos(this.firstYaw); rightX = -Math.cos(this.firstYaw); rightZ = Math.sin(this.firstYaw); }
    var dx = rightX * inX - fwdX * inZ, dz = rightZ * inX - fwdZ * inZ;
    if (this.cameraMode === "first") { dx = rightX * inX + fwdX * (-inZ); dz = rightZ * inX + fwdZ * (-inZ); }

    if (this.playerHeadGroup) this.playerHeadGroup.visible = this.cameraMode === "third";

    if (this.mode === "island") {
      var def = this.islandDefs[this.currentIslandIdx] || this.islandDefs[0], speed = 20 * dt;
      var nx = Math.max(def.x - def.radius * 0.89, Math.min(def.x + def.radius * 0.89, this.playerGroup.position.x + dx * speed));
      var nz = Math.max(def.z - def.radius * 0.89, Math.min(def.z + def.radius * 0.89, this.playerGroup.position.z + dz * speed));
      var resolved = this.resolvePlayerCollisions(nx, nz, 1.2); nx = resolved.x; nz = resolved.z;

      this.playerVy -= 32 * dt; this.playerY += this.playerVy * dt;
      if (this.playerY <= 1.5) { this.playerY = 1.5; this.playerVy = 0; this.isGrounded = true; }
      this.playerGroup.position.set(nx, this.playerY, nz);

      if (len > 0) {
        this.playerGroup.rotation.y = Math.atan2(dx, dz); this.limbPhase += dt * 11;
        var sw = Math.sin(this.limbPhase) * 0.55;
        if (this.playerArmL) this.playerArmL.rotation.z = sw; if (this.playerArmR) this.playerArmR.rotation.z = -sw;
        if (this.playerLegL) this.playerLegL.rotation.z = -sw; if (this.playerLegR) this.playerLegR.rotation.z = sw;
        this.stepCooldown -= dt; if (this.stepCooldown <= 0 && this.isGrounded) { this.playSfx("step"); this.stepCooldown = 0.34; }
      } else {
        if (this.playerArmL) this.playerArmL.rotation.z = 0; if (this.playerArmR) this.playerArmR.rotation.z = 0;
        if (this.playerLegL) this.playerLegL.rotation.z = 0; if (this.playerLegR) this.playerLegR.rotation.z = 0;
      }

      this.petGroup.position.x += (nx - dx * 2.4 - 1.4 - this.petGroup.position.x) * Math.min(1, dt * 6.5);
      this.petGroup.position.z += (nz - dz * 2.4 + 1.4 - this.petGroup.position.z) * Math.min(1, dt * 6.5);
      this.petGroup.position.y = 1.5 + Math.abs(Math.sin(t * 7.5)) * 0.28; this.petGroup.lookAt(nx, 1.5, nz);

      var islObj = this.islands[this.currentIslandIdx]; this.nearbyPrompt = null;
      if (islObj) {
        for (var i = 0; i < islObj.interactPoints.length; i += 1) {
          var pt = islObj.interactPoints[i];
          if (pt.type === "podium" && this.getFiveStampCount() < 5) continue;
          if (Math.hypot(nx - pt.x, nz - pt.z) <= pt.radius) {
            this.nearbyPrompt = pt;
            if (pt.type === "farm" && pt.plot) {
              if (pt.plot.state === "empty") pt.label = "選擇種子播種";
              else if (pt.plot.state === "growing") pt.label = "澆水催熟";
              else pt.label = "收割作物";
            }
            break;
          }
        }
      }

      if (this.cameraMode === "first") {
        var eyeY = this.playerY + 2.65;
        this.camera.position.set(nx, eyeY, nz);
        this.camera.lookAt(nx + Math.sin(this.firstYaw) * Math.cos(this.firstPitch) * 14, eyeY + Math.sin(this.firstPitch) * 14, nz + Math.cos(this.firstYaw) * Math.cos(this.firstPitch) * 14);
      } else {
        var cx = nx + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist, cy = this.playerY + Math.sin(this.orbitPitch) * this.orbitDist, cz = nz + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * this.orbitDist;
        this.camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.14); this.camera.lookAt(nx, this.playerY + 1.4, nz);
      }
    } else {
      var bSpeed = 54 * dt;
      this.boatGroup.position.x += dx * bSpeed; this.boatGroup.position.z += dz * bSpeed;
      if (len > 0) this.boatGroup.rotation.y = Math.atan2(dx, dz);
      this.boatGroup.position.y = Math.sin(t * 2.2) * 0.32;
      this.playerGroup.position.set(this.boatGroup.position.x, 1.9, this.boatGroup.position.z);
      this.petGroup.position.set(this.boatGroup.position.x - 1.5, 1.9, this.boatGroup.position.z + 1.2);
      this.nearbyPrompt = null;

      if (this.ramCooldown <= 0) {
        for (var nbIdx = 0; nbIdx < this.npcBoats.length; nbIdx += 1) {
          var nb = this.npcBoats[nbIdx];
          if (Math.hypot(this.boatGroup.position.x - nb.mesh.position.x, this.boatGroup.position.z - nb.mesh.position.z) < nb.radius + 4.2) {
            this.ramCooldown = 2.2;
            this.lives = Math.max(0, this.lives - 1);
            this.spawnExplosion(this.boatGroup.position.x, this.boatGroup.position.y, this.boatGroup.position.z);
            if (this.lives <= 0) {
              this.triggerFailureEnding("ship");
            } else {
              this.showToast("船隻受損！剩餘生命 " + this.lives + "/" + this.maxLives + "，已返回主島");
              this.placePlayerOnIsland(0, 0, 20);
            }
            break;
          }
        }
      }

      if (this.mode === "boat") {
        for (var j = 0; j < this.islands.length; j += 1) {
          var d = this.islands[j].def;
          if (Math.hypot(this.boatGroup.position.x - d.x, this.boatGroup.position.z - d.z) <= d.radius + 6.5) { this.playSfx("land"); this.placePlayerOnIsland(j, 0, d.radius * 0.78); break; }
        }
      }

      if (this.cameraMode === "first") {
        var bx = this.boatGroup.position.x, by = 5.2, bz = this.boatGroup.position.z;
        this.camera.position.set(bx, by, bz);
        this.camera.lookAt(bx + Math.sin(this.firstYaw) * Math.cos(this.firstPitch) * 20, by + Math.sin(this.firstPitch) * 20, bz + Math.cos(this.firstYaw) * Math.cos(this.firstPitch) * 20);
      } else {
        var distB = this.orbitDist * 1.45;
        this.camera.position.lerp(new THREE.Vector3(this.boatGroup.position.x + Math.sin(this.orbitYaw) * Math.cos(this.orbitPitch) * distB, 3.0 + Math.sin(this.orbitPitch) * distB, this.boatGroup.position.z + Math.cos(this.orbitYaw) * Math.cos(this.orbitPitch) * distB), 0.12);
        this.camera.lookAt(this.boatGroup.position.x, 1.5, this.boatGroup.position.z);
      }
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 2.8);
      this.camera.position.x += (Math.random() - 0.5) * this.screenShake * 2.4;
      this.camera.position.y += (Math.random() - 0.5) * this.screenShake * 2.4;
    }
  },

  syncUI: function () {
    this.pollEncyclopediaQuizSfx();
    var sceneName = typeof GameState !== "undefined" ? GameState.scene : "lobby";
    var inLobby = sceneName === "lobby" && !(typeof GameState !== "undefined" && GameState.doorTransition);

    if (sceneName !== this.lastScene) {
      var wasHall = this.lastScene === "hall";
      this.lastScene = sceneName;
      if (wasHall && inLobby) {
        var self = this;
        this.smoothTransition(function () { self.placePlayerOnIsland(self.currentIslandIdx, 0, 20); });
      }
      this.syncOceanSound(inLobby);
    }

    if (this.cutsceneDone) {
      var hIdx = (typeof GameState !== "undefined" && GameState.hallIndex >= 0) ? GameState.hallIndex : 0;
      var desiredTrack = inLobby ? "outside" : ("hall" + hIdx);
      if (this.currentTrack !== desiredTrack || !this.bgmTimer) this.startBgm(desiredTrack);
    }

    if (this.overlayEl) this.overlayEl.style.display = inLobby ? "block" : "none";
    var p5Canvas = document.querySelector("canvas.p5Canvas");
    if (p5Canvas) p5Canvas.style.visibility = inLobby ? "hidden" : "visible";

    // 等前導動畫結束且真正進入 3D 主島後，才顯示並啟動全程計時器
    if (
      this.cutsceneDone &&
      inLobby &&
      !this.gameTimerRunning &&
      !this.gameTimerFinished &&
      !this.failEndingOpen &&
      (!this.endingEl || this.endingEl.style.display !== "block")
    ) {
      this.gameTimerSec = 0;
      this.gameTimerRunning = true;
      this.lastTimerTick = performance.now();
      this.updateTimerUI();
    }
    if (this.timerEl) {
      this.timerEl.style.display = (this.cutsceneDone && (this.gameTimerRunning || this.gameTimerFinished)) ? "flex" : "none";
    }

    var showLobbyUi = inLobby && this.cutsceneDone;
    if (this.topBarEl) this.topBarEl.style.display = showLobbyUi ? "flex" : "none";
    if (this.hudEl) this.hudEl.style.display = showLobbyUi ? "flex" : "none";
    if (this.minimapEl) this.minimapEl.style.display = showLobbyUi ? "flex" : "none";

    if (!inLobby) {
      if (this.endingEl) this.endingEl.style.display = "none";
      if (this.bigMapEl) this.bigMapEl.style.display = "none";
      if (this.wardrobeModalEl) this.wardrobeModalEl.style.display = "none";
      if (this.seedModalEl) this.seedModalEl.style.display = "none";
      if (this.hallBriefEl) this.hallBriefEl.style.display = "none";
      this.bigMapOpen = false;
      this.wardrobeOpen = false;
      this.seedPickerOpen = false;
      if (!this.failEndingOpen && this.failEndingEl) this.failEndingEl.style.display = "none";
    }

    var stamps = this.getFiveStampCount();
    var sailBtn = document.getElementById("voxel-sail-home-btn");
    if (sailBtn) sailBtn.style.display = (stamps >= 5 && this.currentIslandIdx !== 0) ? "inline-block" : "none";
    if (this.podiumBeacon) this.podiumBeacon.material.opacity = stamps >= 5 ? 0.45 : 0;

    var cur = this.islandDefs[this.currentIslandIdx] || this.islandDefs[0];
    var maxL = (typeof this.maxLives === "number") ? this.maxLives : 3;
    var curL = (typeof this.lives === "number") ? this.lives : maxL;
    var hearts = "";
    for (var hi = 0; hi < maxL; hi += 1) hearts += (hi < curL ? "❤️" : "🖤");
    var hudStatusEl = document.getElementById("voxel-hud-status");
    if (hudStatusEl) {
      hudStatusEl.textContent =
        (this.mode === "boat" ? "航行中" : cur.name) +
        "｜印章 " + stamps + "/5｜" + hearts + "｜農作 " + this.inventory.crops;
    }

    if (
      this.nearbyPrompt &&
      showLobbyUi &&
      !this.bigMapOpen &&
      !this.wardrobeOpen &&
      !this.seedPickerOpen &&
      !this.failEndingOpen &&
      (!this.endingEl || this.endingEl.style.display !== "block")
    ) {
      if (this.interactEl) this.interactEl.style.display = "flex";
      var interactTextEl = document.getElementById("voxel-interact-text");
      if (interactTextEl) interactTextEl.textContent = this.nearbyPrompt.label;
    } else if (this.interactEl) {
      this.interactEl.style.display = "none";
    }

    if (showLobbyUi) {
      this.drawMinimap();
      if (this.bigMapOpen) this.drawBigMap();
    }
    this.syncTouchUI(showLobbyUi);
  },

  loop: function (now) {
    var self = this; this.rafId = requestAnimationFrame(function (ts) { self.loop(ts); });
    if (!this.initialized) return;

    // 獨立更新全程遊戲計時器（進入關卡時也會持續計時）
    var timerDt = Math.min(Math.max(0, (now - this.lastTimerTick) / 1000), 0.25);
    this.lastTimerTick = now;
    if (this.gameTimerRunning && !this.gameTimerFinished) {
      this.gameTimerSec += timerDt;
      if (this.timeLimitSec > 0 && this.gameTimerSec >= this.timeLimitSec) {
        this.gameTimerSec = this.timeLimitSec;
        this.updateTimerUI();
        this.triggerFailureEnding("timeout");
      } else {
        this.updateTimerUI();
      }
    }

    this.syncUI();
    if (this.overlayEl.style.display === "none") { this.lastTime = now; return; }
    var dt = Math.min((now - this.lastTime) / 1000, 0.05); this.lastTime = now; var t = now * 0.001;
    this.updateFlowingWater(t); this.updateMovement(dt, t); this.renderer.render(this.scene, this.camera);
  }
};

window.addEventListener("DOMContentLoaded", function () { if (typeof THREE !== "undefined") VoxelSea.init(); });