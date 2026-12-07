// 找到遊戲畫面和玩家角色
const gameScreen = document.querySelector(".game-screen");
const player = document.querySelector(".player");
const coinLayer = document.querySelector(".coin-layer");
const planeLayer = document.querySelector(".plane-layer");

let isIntroPlaying = false;
let playerScale = 1; // 角色目前的縮放（惡魔果實會縮小）；判定範圍也乘上這個數字

// =========================
// 音效管理（Web Audio）
// 音檔放在 ./audio/ 資料夾；檔案不存在就自動略過，不影響遊戲
// （檔案不存在時 Console 會出現 404 紅字，屬正常現象）
// =========================
const AUDIO_DIR = "./audio/";

// 全部音效清單。想新增音效：把檔案放進 audio 資料夾，再把檔名（不含 .mp3）加進來
const SOUND_NAMES = [
  "background", // 背景音樂 audio/background.mp3
  "cover_bgm", // 封面（cover.gif）的背景音樂 audio/cover_bgm.mp3；沒有這個檔就用 background.mp3
  "ui_hover",
  "ui_click",
  "whoosh",
  "start_jingle",
  "voice_climb_1",
  "voice_climb_2",
  "voice_climb_3",
  "coin_pop",
  "coin_ding",
  "plane_whoosh",
  "window_open",
  "lion_drum",
  "hit",
  "slide_whistle",
  "voice_fall",
  "lose_gong",
  "tick",
  "buzzer",
  "boing",
  "win_fanfare",
  "voice_win",
  "bird_warning",
  "bird_flyby",
  "arrow_up",
  "arrow_down",
  "star_get", // 吃到無敵果實 audio/star_get.mp3
  "magnet_get", // 吃到磁鐵果實 audio/magnet_get.mp3
  "magnet_end", // 磁鐵效果結束 audio/magnet_end.mp3
  "devil_get", // 吃到惡魔果實 audio/devil_get.mp3
  "devil_end", // 惡魔效果結束 audio/devil_end.mp3
  "star_end", // 無敵結束 audio/star_end.mp3
  "confetti", // 登頂時彩帶炸開的音效 audio/confetti.mp3
  "result_bgm", // 結算畫面的背景音樂（循環） audio/result_bgm.mp3
  "result_coin", // 結算畫面：金幣數字每跳一格 audio/result_coin.mp3
  "result_done", // 結算畫面：數字全部跳完 audio/result_done.mp3
  "alex", // Alex 出現（alex.gif 開始播放）時的音效 audio/alex.mp3
  "loose", // 失敗文字（loseCaption）出現時的音樂 audio/loose.mp3
];

// 音檔副檔名：沒寫的都是 .mp3；某個音效不是 mp3 時，在這裡寫，例如 { loose: ".mp4" }
const SOUND_EXT = {};

// 每個音效的音量（0～1），覺得太大聲或太小聲就改這裡
const SOUND_VOLUME = {
  background: 0.25, // 背景音樂音量（0～1）：想再小聲就調低，特效聲就更突出
  cover_bgm: 0.25, // 封面音樂音量（0～1）
  ui_hover: 0.4,
  ui_click: 0.6,
  whoosh: 0.7,
  start_jingle: 0.7,
  voice_climb_1: 0.8,
  voice_climb_2: 0.8,
  voice_climb_3: 0.8,
  coin_pop: 0.6,
  coin_ding: 0.55,
  plane_whoosh: 0.9,
  window_open: 0.8,
  lion_drum: 0.9,
  hit: 0.9,
  slide_whistle: 0.7,
  voice_fall: 0.9,
  lose_gong: 0.9,
  tick: 0.5,
  buzzer: 0.7,
  boing: 0.6,
  win_fanfare: 0.8,
  voice_win: 0.9,
  bird_warning: 0.6,
  bird_flyby: 0.7,
  arrow_up: 0.8,
  arrow_down: 0.7,
  loose: 0.8,
  alex: 0.8,
  star_get: 0.8,
  star_end: 0.6,
  magnet_get: 0.8,
  magnet_end: 0.6,
  devil_get: 0.8,
  devil_end: 0.6,
  confetti: 0.8, // 彩帶炸開音量（0～1）
  result_bgm: 0.3, // 結算背景音樂音量（0～1）
  result_coin: 0.7,
  result_done: 0.8,
};

// 找不到某個音效檔時，改用哪個音效代替
const SOUND_FALLBACK = {
  cover_bgm: "background", // 沒有 cover_bgm.mp3 就用 background.mp3
  plane_whoosh: "whoosh",
  win_fanfare: "start_jingle",
  bird_warning: "tick",
  bird_flyby: "whoosh",
  arrow_up: "whoosh",
  arrow_down: "slide_whistle",
  star_get: "coin_ding", // 沒有 star_get.mp3 就用 coin_ding
  star_end: "tick",
  magnet_get: "whoosh", // 沒有 magnet_get.mp3 就用 whoosh
  magnet_end: "tick",
  devil_get: "boing", // 沒有 devil_get.mp3 就用 boing
  devil_end: "tick",
  result_coin: "coin_ding", // 沒有 result_coin.mp3 就用 coin_ding
  result_done: "coin_ding",
};

// 登頂跳躍時，每次起跳的時間（毫秒，對應 he_jumpjump.gif 的動作）
const JUMP_BOING_TIMES_MS = [180, 780, 1320, 1950, 2550, 3180];

const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
const audioCtx = AudioCtxClass ? new AudioCtxClass() : null;
const soundBuffers = {};
let soundsLoading = null;
let audioMuted = false;
let masterGain = null;
let bgmSource = null;
let bgmGain = null;
let bgmWanted = false;

try {
  audioMuted = localStorage.getItem("audioMuted") === "1";
} catch (e) {}

if (audioCtx) {
  masterGain = audioCtx.createGain();
  masterGain.gain.value = audioMuted ? 0 : 1;
  masterGain.connect(audioCtx.destination);

  // 預先下載並解碼所有音效（缺檔就略過）
  soundsLoading = Promise.all(
    SOUND_NAMES.map(function (name) {
      return fetch(AUDIO_DIR + name + (SOUND_EXT[name] || ".mp3"))
        .then(function (res) {
          if (!res.ok) throw new Error("missing");
          return res.arrayBuffer();
        })
        .then(function (data) {
          return new Promise(function (resolve, reject) {
            audioCtx.decodeAudioData(data, resolve, reject);
          });
        })
        .then(function (buffer) {
          soundBuffers[name] = buffer;
        })
        .catch(function () {});
    }),
  );
}

// 瀏覽器規定要有使用者操作後才能出聲：在按下開始按鈕時呼叫
function unlockAudio() {
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

// 播放一次音效。options：volume（倍率）、rate（音調/速度）、delay（延遲秒數）
function playSound(name, options) {
  if (!audioCtx || audioCtx.state !== "running") return;
  options = options || {};
  const buffer = soundBuffers[name] || soundBuffers[SOUND_FALLBACK[name]];
  if (!buffer) return;
  const usedName = soundBuffers[name] ? name : SOUND_FALLBACK[name];

  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = options.rate || 1;

  const gain = audioCtx.createGain();
  gain.gain.value = (SOUND_VOLUME[usedName] || 0.7) * (options.volume || 1);
  source.connect(gain);
  gain.connect(masterGain);
  source.start(audioCtx.currentTime + (options.delay || 0));
}

// 背景音樂（循環播放，有淡入淡出）
function playBgm() {
  bgmWanted = true;
  if (!audioCtx || !soundsLoading) return;
  soundsLoading.then(function () {
    if (!bgmWanted || bgmSource || !soundBuffers.background) return;
    if (audioCtx.state !== "running") return;
    bgmSource = audioCtx.createBufferSource();
    bgmSource.buffer = soundBuffers.background;
    bgmSource.loop = true;
    bgmGain = audioCtx.createGain();
    bgmGain.gain.setValueAtTime(0, audioCtx.currentTime);
    bgmGain.gain.linearRampToValueAtTime(
      SOUND_VOLUME.background,
      audioCtx.currentTime + 0.8,
    );
    bgmSource.connect(bgmGain);
    bgmGain.connect(masterGain);
    bgmSource.start();
  });
}

// 結算畫面背景音樂（循環播放，淡入）；沒有 result_bgm.mp3 就不播
function playResultBgm() {
  if (!audioCtx || !soundsLoading) return;
  soundsLoading.then(function () {
    if (!soundBuffers.result_bgm || audioCtx.state !== "running") return;
    const source = audioCtx.createBufferSource();
    source.buffer = soundBuffers.result_bgm;
    source.loop = true;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(
      SOUND_VOLUME.result_bgm,
      audioCtx.currentTime + 1,
    );
    source.connect(gain);
    gain.connect(masterGain);
    source.start();
  });
}

function stopBgm(fadeSeconds) {
  bgmWanted = false;
  if (!bgmSource) return;
  const source = bgmSource;
  const gain = bgmGain;
  bgmSource = null;
  bgmGain = null;
  const fade = fadeSeconds === undefined ? 0.4 : fadeSeconds;
  const now = audioCtx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + fade);
  source.stop(now + fade + 0.05);
}

// 封面音樂（循環）。瀏覽器規定沒有操作過就不能出聲，
// 所以：能自動播就直接播；不行的話，玩家在封面上第一次點一下/按任意鍵就開始播
// （點「開始」按鈕本身不算，因為那一下就要進遊戲了）
let coverBgmSource = null;
let coverBgmGain = null;
let coverBgmWanted = false;
function playCoverBgm() {
  coverBgmWanted = true;
  if (!audioCtx || !soundsLoading) return;
  soundsLoading.then(function () {
    if (!coverBgmWanted || coverBgmSource) return;
    const name = soundBuffers.cover_bgm ? "cover_bgm" : "background";
    if (!soundBuffers[name] || audioCtx.state !== "running") return;
    coverBgmSource = audioCtx.createBufferSource();
    coverBgmSource.buffer = soundBuffers[name];
    coverBgmSource.loop = true;
    coverBgmGain = audioCtx.createGain();
    coverBgmGain.gain.setValueAtTime(0, audioCtx.currentTime);
    coverBgmGain.gain.linearRampToValueAtTime(
      SOUND_VOLUME.cover_bgm,
      audioCtx.currentTime + 0.8,
    );
    coverBgmSource.connect(coverBgmGain);
    coverBgmGain.connect(masterGain);
    coverBgmSource.start();
  });
}
function stopCoverBgm(fadeSeconds) {
  coverBgmWanted = false;
  if (!coverBgmSource) return;
  const source = coverBgmSource;
  const gain = coverBgmGain;
  coverBgmSource = null;
  coverBgmGain = null;
  const fade = fadeSeconds === undefined ? 0.5 : fadeSeconds;
  const now = audioCtx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + fade);
  source.stop(now + fade + 0.05);
}
function startCoverBgmWhenAllowed() {
  if (!audioCtx) return;
  const events = ["pointerdown", "keydown", "touchstart"];
  function onFirstInput(e) {
    if (!coverScreenStillShown()) return removeListeners();
    if (e.target && e.target.closest && e.target.closest("#start-button"))
      return;
    removeListeners();
    audioCtx.resume().then(playCoverBgm);
  }
  function removeListeners() {
    events.forEach(function (ev) {
      document.removeEventListener(ev, onFirstInput, true);
    });
  }
  events.forEach(function (ev) {
    document.addEventListener(ev, onFirstInput, true);
  });
  // 先試試看能不能直接播（瀏覽器允許時才會成功）
  audioCtx
    .resume()
    .then(function () {
      if (audioCtx.state === "running" && coverScreenStillShown()) {
        removeListeners();
        playCoverBgm();
      }
    })
    .catch(function () {});
}

// 吃金幣：只播 coin_pop.mp3，音調固定（不疊加 ding、不隨連續吃升高，避免刺耳）
function playCoinSound() {
  playSound("coin_pop");
}

// 爬樓時隨機播放一句角色的用力聲（0.25 秒內不重複播，避免連點太吵）
let lastClimbVoiceTime = 0;
function playClimbVoice() {
  const now = performance.now();
  if (now - lastClimbVoiceTime < 250) return;
  lastClimbVoiceTime = now;
  const available = ["voice_climb_1", "voice_climb_2", "voice_climb_3"].filter(
    function (n) {
      return soundBuffers[n];
    },
  );
  if (available.length === 0) return;
  const pick = available[Math.floor(Math.random() * available.length)];
  playSound(pick, { rate: 0.95 + Math.random() * 0.1 });
}

// 跳躍的彈簧聲（開場與登頂共用）
let jumpBoingTimers = [];
function playJumpBoings() {
  JUMP_BOING_TIMES_MS.forEach(function (ms, i) {
    jumpBoingTimers.push(
      setTimeout(function () {
        playSound("boing", { rate: 0.95 + (i % 3) * 0.06 });
      }, ms),
    );
  });
}
// 跳過開場時，取消還沒播的彈簧聲
function cancelJumpBoings() {
  jumpBoingTimers.forEach(clearTimeout);
  jumpBoingTimers = [];
}

// 右上角靜音按鈕
const muteButton = document.createElement("button");
muteButton.classList.add("mute-button");
muteButton.setAttribute("aria-label", "開關音效");
// 喇叭圖片：有聲音 speaker.png、靜音 speakerSilence.png（放在 img/）
const SPEAKER_ON_SRC = "./img/speaker.png";
const SPEAKER_OFF_SRC = "./img/speakerSilence.png";
[SPEAKER_ON_SRC, SPEAKER_OFF_SRC].forEach(function (src) {
  new Image().src = src; // 預先載入，切換時才不會閃一下
});
function refreshMuteButton() {
  muteButton.style.backgroundImage =
    'url("' + (audioMuted ? SPEAKER_OFF_SRC : SPEAKER_ON_SRC) + '")';
}
refreshMuteButton();
muteButton.addEventListener("click", function () {
  audioMuted = !audioMuted;
  if (masterGain) masterGain.gain.value = audioMuted ? 0 : 1;
  try {
    localStorage.setItem("audioMuted", audioMuted ? "1" : "0");
  } catch (e) {}
  refreshMuteButton();
  unlockAudio();
  muteButton.blur(); // 避免之後按空白鍵/Enter 又切換
});
document.body.appendChild(muteButton);

// 切到別的分頁時暫停聲音，回來再繼續
document.addEventListener("visibilitychange", function () {
  if (!audioCtx) return;
  if (document.hidden) {
    audioCtx.suspend();
  } else if (
    audioCtx.state === "suspended" &&
    (!coverScreenStillShown() || coverBgmSource)
  ) {
    audioCtx.resume();
  }
});
function coverScreenStillShown() {
  const cover = document.querySelector("#cover-screen");
  return cover && !cover.classList.contains("hidden");
}

// 飛機事件設定
const planeTriggerHeight = 3000;
let planeTriggered = false;
// 開窗戶事件設定
const windowTriggerHeight = 6000;
let windowTriggered = false;
// 記錄飛機在遊戲世界中的固定高度
let planeWorldBottom = null;
let planeImage = null;
let windowImage = null;

// =========================
// 【突發事件互不干擾規則】
// =========================
// 每個突發事件都會佔用遊戲世界裡的一段高度（lo ～ hi，單位 px）。
// 規則：兩個事件的高度範圍不可以重疊（中間至少留 EVENT_BAND_MARGIN），
//       除非這兩種事件寫在下面的 EVENT_OVERLAP_ALLOWED 裡。
//
// 新增突發事件時：
//   1. 固定在某個高度、整局都在那裡的事件（像窗戶）：
//        registerFixedEvent("id", "種類", function () { return [lo, hi]; });
//      一開始就先「預約」好高度，別的事件會自動避開，不用等它出現。
//   2. 臨時出現的事件（像飛機、鳥）：
//        出現前：if (!isEventBandFree("種類", lo, hi)) → 晚點再試（或換個高度）
//        出現時：claimEventBand("唯一id", "種類", lo, hi)
//        消失時：releaseEventBand("唯一id")
//   3. 兩種事件想「允許」重疊（例如鳥飛在窗戶前面）：
//        在 EVENT_OVERLAP_ALLOWED 加一組 ["種類A", "種類B"]
const EVENT_BAND_MARGIN = 150; // 預設：兩個事件的高度範圍之間至少留多少 px
const EVENT_OVERLAP_ALLOWED = [
  ["bird", "window"], // 鳥飛在窗戶前面（刻意設計）
  ["bird", "window2"],
  ["window", "alex"], // Alex 是第一個窗戶的延伸，允許和窗戶重疊
  ["bird", "bird"], // 鳥和鳥之間有自己的避讓規則（chooseBird）
];
const fixedEvents = []; // 固定事件：{ id, kind, getBand }
const claimedEventBands = {}; // 臨時事件目前佔用的範圍：id → { kind, lo, hi }

function eventsMayOverlap(kindA, kindB) {
  return EVENT_OVERLAP_ALLOWED.some(function (pair) {
    return (
      (pair[0] === kindA && pair[1] === kindB) ||
      (pair[0] === kindB && pair[1] === kindA)
    );
  });
}

function registerFixedEvent(id, kind, getBand) {
  fixedEvents.push({ id: id, kind: kind, getBand: getBand });
}

function claimEventBand(id, kind, lo, hi) {
  claimedEventBands[id] = { kind: kind, lo: lo, hi: hi };
}

function releaseEventBand(id) {
  delete claimedEventBands[id];
}

// 目前所有事件佔用的高度範圍（固定事件算不出範圍時，例如建築遮罩還沒載入，就先略過）
function getAllEventBands() {
  const list = [];
  fixedEvents.forEach(function (event) {
    let band = null;
    try {
      band = event.getBand();
    } catch (error) {
      band = null;
    }
    if (band && isFinite(band[0]) && isFinite(band[1])) {
      list.push({ id: event.id, kind: event.kind, lo: band[0], hi: band[1] });
    }
  });
  Object.keys(claimedEventBands).forEach(function (id) {
    const c = claimedEventBands[id];
    list.push({ id: id, kind: c.kind, lo: c.lo, hi: c.hi });
  });
  return list;
}

// 這種事件想佔用 lo ～ hi 的高度，會不會和「不允許重疊」的事件撞在一起？
//   ignoreId：忽略某個事件（通常是自己）
//   margin：和別的事件至少要隔多遠（不填就用 EVENT_BAND_MARGIN）
function isEventBandFree(kind, lo, hi, ignoreId, margin) {
  const gap = margin === undefined ? EVENT_BAND_MARGIN : margin;
  return getAllEventBands().every(function (other) {
    if (other.id === ignoreId) return true;
    if (eventsMayOverlap(kind, other.kind)) return true;
    return !(hi + gap > other.lo && lo - gap < other.hi);
  });
}

// 開發檢查：固定事件之間如果互相重疊，在 Console 提醒（只檢查一次）
let eventLayoutChecked = false;
function checkEventLayoutOnce() {
  if (eventLayoutChecked) return;
  const bands = getAllEventBands().filter(function (b) {
    return fixedEvents.some(function (f) {
      return f.id === b.id;
    });
  });
  if (bands.length < fixedEvents.length) return; // 還有事件算不出範圍（遮罩沒載入完），等下次再檢查
  eventLayoutChecked = true;
  for (let i = 0; i < bands.length; i++) {
    for (let j = i + 1; j < bands.length; j++) {
      const a = bands[i];
      const b = bands[j];
      if (eventsMayOverlap(a.kind, b.kind)) continue;
      if (a.hi + EVENT_BAND_MARGIN > b.lo && a.lo - EVENT_BAND_MARGIN < b.hi) {
        console.warn(
          "突發事件高度重疊：" +
            a.id +
            "（" +
            Math.round(a.lo) +
            "～" +
            Math.round(a.hi) +
            "）和 " +
            b.id +
            "（" +
            Math.round(b.lo) +
            "～" +
            Math.round(b.hi) +
            "）。請調整其中一個的觸發高度。",
        );
      }
    }
  }
  console.log(
    "突發事件高度檢查完成：",
    bands
      .map(function (b) {
        return b.id + " " + Math.round(b.lo) + "～" + Math.round(b.hi);
      })
      .join("、"),
  );
}

// 窗戶的 GIF 放在建築內部（寬度 = 建築寬 × 1.3，高度依 GIF 比例），
// 這裡算出「窗戶實際內容」佔用的世界高度：rowTop ～ rowBottom 是它在 1728×1117 GIF 裡的位置
function getFixedWindowBand(triggerHeight, rowTop, rowBottom) {
  const pixelY = Math.max(
    0,
    Math.min(
      maskHeight - 1,
      Math.floor(((worldHeight - triggerHeight) / worldHeight) * maskHeight),
    ),
  );
  const leftEdge = buildingLeft[pixelY];
  const rightEdge = buildingRight[pixelY];
  if (leftEdge === undefined || rightEdge <= leftEdge) return null;

  const buildingWidth =
    ((rightEdge - leftEdge) / maskWidth) * gameScreen.clientWidth;
  const imageHeight = (buildingWidth * 1.3 * 1117) / 1728;
  return [
    triggerHeight + imageHeight * (1 - rowBottom / 1117),
    triggerHeight + imageHeight * (1 - rowTop / 1117),
  ];
}

// 第二個窗戶（舞獅）：用所有影格中「有東西」的最高和最低列，獅頭探出去的部分也算
let window2BandRows = null;
function getWindow2Rows() {
  if (window2BandRows) return window2BandRows;
  if (!window2Ready || window2Masks.length === 0) return [419, 656]; // 遮罩還沒好：先用窗框範圍
  let minRow = WIN2_MASK_H;
  let maxRow = -1;
  window2Masks.forEach(function (mask) {
    for (let p = 0; p < mask.length; p++) {
      if (mask[p] > 20) {
        const row = (p / WIN2_MASK_W) | 0;
        if (row < minRow) minRow = row;
        if (row > maxRow) maxRow = row;
      }
    }
  });
  if (maxRow < 0) return [419, 656];
  window2BandRows = [
    (minRow / WIN2_MASK_H) * WIN2_H,
    ((maxRow + 1) / WIN2_MASK_H) * WIN2_H,
  ];
  return window2BandRows;
}

// 登記目前有的固定事件（窗戶）
registerFixedEvent("window", "window", function () {
  return getFixedWindowBand(windowTriggerHeight, 554, 781); // 窗戶實際位置 y 554～781
});
registerFixedEvent("alex", "alex", function () {
  // Alex 的畫布和窗戶一樣大，只是整個往上平移（位置見 getAlexBottom）
  const rows = getAlexRows();
  const band = getFixedWindowBand(windowTriggerHeight, rows[0], rows[1]);
  if (!band) return null;
  const shift = getAlexBottom() - windowTriggerHeight;
  return [band[0] + shift, band[1] + shift];
});
registerFixedEvent("window2", "window2", function () {
  const rows = getWindow2Rows();
  return getFixedWindowBand(window2TriggerHeight, rows[0], rows[1]);
});

// =========================
// 飛機：逐幀解碼 + 逐幀碰撞遮罩
// =========================
const PLANE_W = 1728; // GIF 原始尺寸
const PLANE_H = 1117;
const MASK_W = 432; // 碰撞遮罩縮小為 1/4，速度快、精度也夠
const MASK_H = Math.round((MASK_W * PLANE_H) / PLANE_W);

let planeFrames = []; // 每一格的 ImageBitmap（顯示用）
let planeMasks = []; // 每一格的 alpha 遮罩（碰撞用）
let planeDurations = []; // 每一格持續毫秒數
let planeTotalDuration = 0;
let planeFramesReady = false;
let planeStartTime = 0;
let planeCtx = null;
let currentPlaneFrame = -1;

// 頁面載入時先解碼，等玩家爬到 3000px 時就已經準備好
async function loadPlaneFrames() {
  if (!("ImageDecoder" in window)) {
    console.warn(
      "此瀏覽器不支援 ImageDecoder，飛機將退回一般 GIF（無像素碰撞）",
    );
    return;
  }

  try {
    const response = await fetch("./img/event01_Airplane.gif");
    const data = await response.arrayBuffer();

    const decoder = new ImageDecoder({ data: data, type: "image/gif" });
    await decoder.tracks.ready;
    await decoder.completed;

    const frameCount = decoder.tracks.selectedTrack.frameCount;

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = MASK_W;
    maskCanvas.height = MASK_H;
    const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });

    for (let i = 0; i < frameCount; i++) {
      const result = await decoder.decode({ frameIndex: i });
      const frame = result.image;

      const bitmap = await createImageBitmap(frame);

      // frame.duration 單位是微秒；沒有值就先用 100ms
      planeDurations.push(frame.duration ? frame.duration / 1000 : 100);

      // 建立這一格的 alpha 遮罩
      maskCtx.clearRect(0, 0, MASK_W, MASK_H);
      maskCtx.drawImage(bitmap, 0, 0, MASK_W, MASK_H);
      const rgba = maskCtx.getImageData(0, 0, MASK_W, MASK_H).data;
      const alpha = new Uint8Array(MASK_W * MASK_H);
      let x0 = MASK_W,
        y0 = MASK_H,
        x1 = -1,
        y1 = -1;
      for (let p = 0; p < alpha.length; p++) {
        const a = rgba[p * 4 + 3];
        alpha[p] = a;
        if (a > 0) {
          const px = p % MASK_W;
          const py = (p / MASK_W) | 0;
          if (px < x0) x0 = px;
          if (px > x1) x1 = px;
          if (py < y0) y0 = py;
          if (py > y1) y1 = py;
        }
      }
      planeMasks.push(alpha);

      // 只保留飛機所在的區塊（外加一點邊）；整格都是空的就不存圖
      if (x1 < 0) {
        planeFrames.push(null);
      } else {
        const toFull = PLANE_W / MASK_W;
        const pad = 8;
        const cx = Math.max(0, Math.floor(x0 * toFull) - pad);
        const cy = Math.max(0, Math.floor(y0 * toFull) - pad);
        const cw = Math.min(
          PLANE_W - cx,
          Math.ceil((x1 + 1) * toFull) + pad - cx,
        );
        const ch = Math.min(
          PLANE_H - cy,
          Math.ceil((y1 + 1) * toFull) + pad - cy,
        );
        planeFrames.push({
          bmp: await createImageBitmap(bitmap, cx, cy, cw, ch),
          x: cx,
          y: cy,
        });
      }
      bitmap.close();

      frame.close();
    }

    planeTotalDuration = planeDurations.reduce((a, b) => a + b, 0);
    planeFramesReady = true;
    console.log(
      "飛機幀解碼完成：",
      frameCount,
      "格，總長",
      planeTotalDuration,
      "ms",
    );
  } catch (error) {
    console.error(
      "飛機 GIF 解碼失敗（若用 file:// 開啟請改用本機伺服器）",
      error,
    );
  }
}

// 依時間算出現在是第幾格（GIF 會循環播放）
function getPlaneFrameIndex(now) {
  let t = (now - planeStartTime) % planeTotalDuration;
  for (let i = 0; i < planeDurations.length; i++) {
    if (t < planeDurations[i]) return i;
    t -= planeDurations[i];
  }
  return 0;
}

// 建立飛機事件
// 回傳 true ＝ 飛機出現了；false ＝ 這個高度會和別的事件重疊，先不出現（之後再試）
function showPlane() {
  if (planeFramesReady) {
    // 用 canvas 顯示，才能和碰撞使用同一格
    planeImage = document.createElement("canvas");
    planeImage.width = PLANE_W;
    planeImage.height = PLANE_H;
    planeCtx = planeImage.getContext("2d");
    planeStartTime = performance.now();
    currentPlaneFrame = -1;
  } else {
    // 備援：不支援 ImageDecoder 時，退回原本的 GIF（只有顯示，沒有像素碰撞）
    planeImage = document.createElement("img");
    planeImage.src = "./img/event01_Airplane.gif";
  }

  planeImage.classList.add("plane-event");

  // 飛機固定在觸發當下的遊戲世界高度
  planeImage.style.bottom = cameraY + gameScreen.clientHeight * 0.16 + "px";

  planeLayer.appendChild(planeImage);

  // 互不干擾：飛機的高度範圍如果和別的事件（鳥、將來的新事件…）重疊，就先收回去，等爬高一點再試
  const band = getPlaneWorldBand();
  if (band && !isEventBandFree("plane", band[0], band[1])) {
    planeImage.remove();
    planeImage = null;
    planeCtx = null;
    return false;
  }
  if (band) claimEventBand("plane", "plane", band[0], band[1]);
  playSound("plane_whoosh"); // 飛機音效（沒有專屬檔就用 whoosh）
  return true;
}

// 每個 frame 呼叫：把目前這一格畫上去
function updatePlaneFrame() {
  if (!planeFramesReady || !planeCtx) return;
  if (!planeImage || !planeImage.isConnected) return;

  const index = getPlaneFrameIndex(performance.now());
  if (index === currentPlaneFrame) return;

  planeCtx.clearRect(0, 0, PLANE_W, PLANE_H);
  const piece = planeFrames[index];
  if (piece) planeCtx.drawImage(piece.bmp, piece.x, piece.y);
  currentPlaneFrame = index;
}

// 角色與「目前這一格」的非透明像素是否重疊
function checkPlaneCollision(playerRect) {
  if (!planeFramesReady || currentPlaneFrame < 0) return false;

  const planeRect = planeImage.getBoundingClientRect();

  // 角色判定框內縮（左右各縮 20%、上下各縮 10%），避免透明邊緣造成誤判
  const shrinkX = playerRect.width * 0.2;
  const shrinkY = playerRect.height * 0.1;
  const left = playerRect.left + shrinkX;
  const right = playerRect.right - shrinkX;
  const top = playerRect.top + shrinkY;
  const bottom = playerRect.bottom - shrinkY;

  // 螢幕座標 → 遮罩座標
  const scaleX = MASK_W / planeRect.width;
  const scaleY = MASK_H / planeRect.height;

  const sx = Math.max(0, Math.floor((left - planeRect.left) * scaleX));
  const sy = Math.max(0, Math.floor((top - planeRect.top) * scaleY));
  const ex = Math.min(MASK_W, Math.ceil((right - planeRect.left) * scaleX));
  const ey = Math.min(MASK_H, Math.ceil((bottom - planeRect.top) * scaleY));

  if (ex <= sx || ey <= sy) return false;

  const mask = planeMasks[currentPlaneFrame];

  for (let y = sy; y < ey; y++) {
    const row = y * MASK_W;
    for (let x = sx; x < ex; x++) {
      if (mask[row + x] > 20) return true;
    }
  }
  return false;
}

// 飛機解碼完成後，再解碼第二個窗戶的碰撞遮罩（兩個一起解碼會互相搶資源）
// 載入順序依「最早用到的先載」：鳥（600px）→ 第二個窗戶（1500px）→ 飛機（3000px）
// （一個一個載入，同時解碼會互相搶資源）
// （先 Promise.resolve() 等整份程式讀完再開始，因為鳥的設定寫在這行後面）
Promise.resolve()
  .then(function () {
    return loadBirdFrames();
  })
  .then(function () {
    return loadPlaneFrames();
  })
  .then(function () {
    return loadWindow2Masks();
  })
  .then(function () {
    return loadAlexMasks();
  });

// =========================
// 鳥事件：鳥突然從畫面一側衝出來，撞到角色就失敗
// =========================
// 三個 GIF 都是 1728×1117 的畫布，鳥在畫布裡由一側飛到另一側（約 1.8 秒），前後是空白。
// 所以和飛機一樣用 canvas 逐格顯示，並用「當下這一格」的非透明像素判定碰撞。
// 為了省記憶體，每一格只保留鳥所在的小區塊。
//
// 規則：
//   1. 每一局三種鳥各會出現一次（外加隨機 0～2 隻）。出現的時機是「爬到某個高度」，
//      不是看時間，所以不管爬得快或慢，只要往上爬就一定會遇到；每局的高度都不一樣，
//      有機會兩隻幾乎同時出現
//   2. 出現前，畫面邊緣會先閃一個「！」提醒（BIRD_WARNING_MS 毫秒），往上爬就能躲開
//   3. 不會出現在飛機佔用的高度（飛機一出現就一直留在世界裡）
//   4. 飛機要出現的瞬間如果有鳥在場，飛機會等鳥飛完再出現
//   5. 和窗戶重疊時，鳥在窗戶前面
const BIRD_TYPES = [
  { id: "leftBird01", src: "./img/leftBird01.gif", fromLeft: true }, // 左 → 右
  { id: "leftBird02", src: "./img/leftBird02.gif", fromLeft: true }, // 左 → 右（比較大隻）
  { id: "rightBird01", src: "./img/rightBird01.gif", fromLeft: false }, // 右 → 左
];
const BIRD_W = 1728; // GIF 原始尺寸
const BIRD_H = 1117;
const BIRD_MASK_W = 432; // 碰撞遮罩縮小為 1/4
const BIRD_MASK_H = Math.round((BIRD_MASK_W * BIRD_H) / BIRD_W);

const BIRD_MIN_PLAYER_Y = 600; // 爬到這個高度以上才會有鳥（開頭先讓玩家熟悉操作）
const BIRD_TOP_GAP = 1500; // 最後一隻鳥最晚在「離登頂還差這麼多 px」之前出現（確保一定遇得到）
const BIRD_EXTRA_MAX = 2; // 三種鳥各一隻之外，最多再隨機多幾隻（0～這個數字）
const BIRD_PAIR_CHANCE = 0.12; // 一隻鳥和前一隻「幾乎同時出現」的機率（一次兩隻）
const BIRD_MAX_AT_ONCE = 2; // 同一時間場上最多幾隻鳥
const BIRD_WARNING_MS = 900; // 出現前的「！」提醒時間；設成 0 就不提醒
const BIRD_AIM_CHANCE = 0; // 瞄準角色目前高度的機率；0 ＝ 完全隨機高度，調高會比較難躲
const BIRD_PLANE_MARGIN = 150; // 鳥和飛機之間至少保留的高度距離（px）
const BIRD_BIRD_MARGIN = 60; // 同時兩隻鳥之間至少錯開的高度（px）
const BIRD_TOP_BOTTOM_MARGIN = 60; // 鳥一定出現在畫面內，離上下邊緣至少這麼多 px

let birdsReady = false;
const birdData = {}; // 每種鳥的解碼結果

async function loadBirdFrames() {
  if (!("ImageDecoder" in window)) {
    console.warn("此瀏覽器不支援 ImageDecoder，鳥事件不會出現");
    return;
  }
  try {
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = BIRD_MASK_W;
    maskCanvas.height = BIRD_MASK_H;
    const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
    const toFull = BIRD_W / BIRD_MASK_W;

    for (const type of BIRD_TYPES) {
      try {
        const response = await fetch(type.src);
        if (!response.ok)
          throw new Error(
            type.src +
              " 找不到（HTTP " +
              response.status +
              "），請檢查檔名和路徑",
          );
        const data = await response.arrayBuffer();
        const decoder = new ImageDecoder({ data: data, type: "image/gif" });
        await decoder.tracks.ready;
        await decoder.completed;
        const count = decoder.tracks.selectedTrack.frameCount;

        const frames = [];
        let total = 0;
        let minRow = BIRD_MASK_H;
        let maxRow = -1;

        for (let i = 0; i < count; i++) {
          const result = await decoder.decode({ frameIndex: i });
          const frame = result.image;
          const duration = frame.duration ? frame.duration / 1000 : 30;
          total += duration;
          const bitmap = await createImageBitmap(frame);
          frame.close();

          maskCtx.clearRect(0, 0, BIRD_MASK_W, BIRD_MASK_H);
          maskCtx.drawImage(bitmap, 0, 0, BIRD_MASK_W, BIRD_MASK_H);
          const rgba = maskCtx.getImageData(
            0,
            0,
            BIRD_MASK_W,
            BIRD_MASK_H,
          ).data;
          const alpha = new Uint8Array(BIRD_MASK_W * BIRD_MASK_H);
          let x0 = BIRD_MASK_W,
            y0 = BIRD_MASK_H,
            x1 = -1,
            y1 = -1;
          for (let p = 0; p < alpha.length; p++) {
            const a = rgba[p * 4 + 3];
            alpha[p] = a;
            if (a > 20) {
              const px = p % BIRD_MASK_W;
              const py = (p / BIRD_MASK_W) | 0;
              if (px < x0) x0 = px;
              if (px > x1) x1 = px;
              if (py < y0) y0 = py;
              if (py > y1) y1 = py;
            }
          }

          if (x1 < 0) {
            // 這一格沒有鳥（開頭、結尾的空白格）
            bitmap.close();
            frames.push({ duration: duration, empty: true });
            continue;
          }

          // 只保留鳥所在的區塊（外加一點邊）
          const pad = 8;
          const cx = Math.max(0, Math.floor(x0 * toFull) - pad);
          const cy = Math.max(0, Math.floor(y0 * toFull) - pad);
          const cw = Math.min(
            BIRD_W - cx,
            Math.ceil((x1 + 1) * toFull) + pad - cx,
          );
          const ch = Math.min(
            BIRD_H - cy,
            Math.ceil((y1 + 1) * toFull) + pad - cy,
          );
          const cropped = await createImageBitmap(bitmap, cx, cy, cw, ch);
          bitmap.close();

          frames.push({
            duration: duration,
            empty: false,
            mask: alpha,
            x: cx,
            y: cy,
            bmp: cropped,
          });
          if (y0 < minRow) minRow = y0;
          if (y1 > maxRow) maxRow = y1;
        }

        birdData[type.id] = {
          frames: frames,
          total: total,
          // 鳥在畫布裡佔用的垂直範圍（畫布像素）
          bandTop: (minRow / BIRD_MASK_H) * BIRD_H,
          bandBottom: ((maxRow + 1) / BIRD_MASK_H) * BIRD_H,
        };
      } catch (typeError) {
        console.error(
          "鳥「" + type.id + "」載入失敗，這種鳥不會出現：",
          typeError,
        );
      }
    }

    const loadedCount = Object.keys(birdData).length;
    birdsReady = loadedCount > 0;
    console.log(
      "鳥幀解碼完成：成功 " + loadedCount + " / " + BIRD_TYPES.length + " 種",
    );
  } catch (error) {
    console.error(
      "鳥 GIF 解碼失敗（若用 file:// 開啟請改用本機伺服器）",
      error,
    );
  }
}

// 飛機實際佔用的高度範圍（遊戲世界座標）；飛機還沒出現就回傳 null
let planeBandRows = null;
function getPlaneWorldBand() {
  if (!planeImage || !planeImage.isConnected) return null;
  const bottom = parseFloat(planeImage.style.bottom) || 0;
  const height =
    planeImage.offsetHeight || (PLANE_H * planeImage.offsetWidth) / PLANE_W;

  if (planeFramesReady && planeMasks.length > 0) {
    if (!planeBandRows) {
      let minRow = MASK_H;
      let maxRow = -1;
      planeMasks.forEach(function (mask) {
        for (let p = 0; p < mask.length; p++) {
          if (mask[p] > 20) {
            const row = (p / MASK_W) | 0;
            if (row < minRow) minRow = row;
            if (row > maxRow) maxRow = row;
          }
        }
      });
      planeBandRows = { min: minRow, max: maxRow };
    }
    return [
      bottom + (1 - (planeBandRows.max + 1) / MASK_H) * height,
      bottom + (1 - planeBandRows.min / MASK_H) * height,
    ];
  }
  // 沒有遮罩時，保守地把整張飛機畫布都當成佔用
  return [bottom, bottom + height];
}

function randomBetween(range) {
  return range[0] + Math.random() * (range[1] - range[0]);
}

// 目前場上的鳥（可以同時有 2 隻）
const activeBirds = [];
let birdSchedule = null; // 這一局預定要出現的鳥：[{ type, atY }]，atY 是角色爬到多高時出現

// 每次打開遊戲都重新排一份：
//   · 三種鳥各一隻（一定會出現）：把「第一次出現高度 ~ 登頂前」分成三段，每種鳥在不同的一段裡隨機挑高度，
//     這樣三隻會分散在整趟路程，不會擠在一起
//   · 再隨機多 0～BIRD_EXTRA_MAX 隻
//   · 有機會某隻鳥和前一隻幾乎同時出現（一次兩隻）
function makeBirdSchedule() {
  const topY = isFinite(winY) ? winY : worldHeight - player.offsetHeight;
  const minY = BIRD_MIN_PLAYER_Y;
  const maxY = Math.max(minY + 300, topY - BIRD_TOP_GAP);
  const segment = (maxY - minY) / BIRD_TYPES.length;

  const types = BIRD_TYPES.slice();
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = types[i];
    types[i] = types[j];
    types[j] = tmp;
  }

  const list = [];
  types.forEach(function (type, i) {
    list.push({ type: type, atY: minY + segment * (i + Math.random()) });
  });

  const extra = Math.floor(Math.random() * (BIRD_EXTRA_MAX + 1));
  for (let i = 0; i < extra; i++) {
    list.push({
      type: BIRD_TYPES[Math.floor(Math.random() * BIRD_TYPES.length)],
      atY: randomBetween([minY, maxY]),
    });
  }

  // 有機會讓某隻鳥緊跟在另一隻後面（只差一次點擊的高度），變成一次兩隻
  list.sort(function (a, b) {
    return a.atY - b.atY;
  });
  for (let i = 1; i < list.length; i++) {
    if (Math.random() < BIRD_PAIR_CHANCE) {
      list[i].atY = Math.min(maxY, list[i - 1].atY + Math.random() * 120);
    }
  }
  list.sort(function (a, b) {
    return a.atY - b.atY;
  });

  console.log(
    "這一局的鳥：",
    list
      .map(function (x) {
        return x.type.id + "@" + Math.round(x.atY) + "px";
      })
      .join("、"),
  );
  return list;
}

// 幫指定的鳥挑一個高度；找不到合適的高度就回傳 null（稍後再試）
function chooseBird(type, relaxed) {
  const screenW = gameScreen.clientWidth;
  const screenH = gameScreen.clientHeight;
  const scale = screenW / BIRD_W;
  const data = birdData[type.id];
  if (!data) return null;

  const bandHalf = ((data.bandBottom - data.bandTop) * scale) / 2;
  const bandMid = (data.bandTop + data.bandBottom) / 2;

  for (let tries = 0; tries < 16; tries++) {
    let center;
    if (Math.random() < BIRD_AIM_CHANCE) {
      center = playerY + player.offsetHeight * (0.25 + Math.random() * 0.5);
    } else {
      // 畫面內隨機高度
      const min = cameraY + BIRD_TOP_BOTTOM_MARGIN + bandHalf;
      const max = cameraY + screenH - BIRD_TOP_BOTTOM_MARGIN - bandHalf;
      if (max <= min) return null;
      center = min + Math.random() * (max - min);
    }
    const lo = center - bandHalf;
    const hi = center + bandHalf;
    if (lo < cameraY + BIRD_TOP_BOTTOM_MARGIN) continue;
    if (hi > cameraY + screenH - BIRD_TOP_BOTTOM_MARGIN) continue;
    if (hi > worldHeight) continue;
    // 不要和其他事件（飛機、將來的新事件…）佔用的高度重疊；窗戶例外，鳥可以飛在窗戶前面
    if (!isEventBandFree("bird", lo, hi, null, BIRD_PLANE_MARGIN)) continue;
    // 同時有兩隻鳥時，彼此的高度錯開一點，不要疊在一起
    let clash = false;
    if (!relaxed)
      activeBirds.forEach(function (other) {
        if (
          hi > other.lo - BIRD_BIRD_MARGIN &&
          lo < other.hi + BIRD_BIRD_MARGIN
        )
          clash = true;
      });
    if (clash) continue;

    return {
      type: type,
      data: data,
      scale: scale,
      center: center,
      lo: lo,
      hi: hi,
      // 畫布底部的世界高度：讓鳥的垂直中心剛好落在 center
      canvasBottom: center - (BIRD_H - bandMid) * scale,
      fromLeft: type.fromLeft,
      state: "warning",
    };
  }
  return null;
}

function removeBird(b) {
  if (b.eventId) releaseEventBand(b.eventId);
  if (b.warnEl) b.warnEl.remove();
  if (b.canvas) b.canvas.remove();
  const index = activeBirds.indexOf(b);
  if (index !== -1) activeBirds.splice(index, 1);
}

let birdSerial = 0;
function startBirdWarning(pick) {
  pick.releaseAt = performance.now() + BIRD_WARNING_MS;
  activeBirds.push(pick);
  // 鳥在場的時候，佔用這段高度（飛機等其他事件會避開）
  pick.eventId = "bird-" + ++birdSerial;
  claimEventBand(pick.eventId, "bird", pick.lo, pick.hi);
  if (BIRD_WARNING_MS > 0) {
    const warn = document.createElement("div");
    warn.className =
      "bird-warning " + (pick.fromLeft ? "from-left" : "from-right");
    warn.textContent = "!";
    warn.style.bottom = pick.center - 28 + "px";
    planeLayer.appendChild(warn);
    pick.warnEl = warn;
    playSound("bird_warning");
    setTimeout(function () {
      playSound("bird_warning");
    }, 220);
  }
}

function releaseBird(b) {
  if (b.warnEl) {
    b.warnEl.remove();
    b.warnEl = null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = BIRD_W;
  canvas.height = BIRD_H;
  canvas.className = "bird-event";
  canvas.style.bottom = b.canvasBottom + "px";
  planeLayer.appendChild(canvas);
  b.canvas = canvas;
  b.ctx = canvas.getContext("2d");
  b.startTime = performance.now();
  b.lastFrame = -2;
  b.state = "flying";
  playSound("bird_flyby");
}

function getBirdFrameIndex(data, elapsed) {
  let t = elapsed;
  for (let i = 0; i < data.frames.length; i++) {
    if (t < data.frames[i].duration) return i;
    t -= data.frames[i].duration;
  }
  return -1; // 播完了
}

// 每個 frame 呼叫：依預定時間讓鳥出現、推進場上每一隻鳥的動畫
function updateBirds() {
  const now = performance.now();

  // 1) 角色爬到預定高度的鳥，開始提醒
  if (birdsReady && timerRunning && !endingStarted && !isIntroPlaying) {
    if (!birdSchedule) birdSchedule = makeBirdSchedule();
    for (let i = 0; i < birdSchedule.length; i++) {
      const item = birdSchedule[i];
      if (playerY < item.atY) break; // 已依高度排序，後面的還沒爬到
      if (item.retryAt && now < item.retryAt) continue;

      if (!birdData[item.type.id]) {
        // 這種鳥的檔案沒載入成功，直接放棄
        birdSchedule.splice(i, 1);
        i--;
        continue;
      }
      if (activeBirds.length >= BIRD_MAX_AT_ONCE) {
        item.retryAt = now + 400;
        continue;
      }
      // 找不到合適高度（例如整個畫面都在飛機佔用的高度附近）就稍後再試，
      // 試了一陣子還不行就放寬「和另一隻鳥的距離」限制
      const pick = chooseBird(item.type, (item.tries || 0) >= 6);
      if (!pick) {
        item.tries = (item.tries || 0) + 1;
        item.retryAt = now + 300;
        continue;
      }
      startBirdWarning(pick);
      birdSchedule.splice(i, 1);
      i--;
    }
  }

  // 2) 推進場上的鳥
  for (let i = activeBirds.length - 1; i >= 0; i--) {
    const b = activeBirds[i];
    if (b.state === "warning") {
      if (endingStarted) {
        removeBird(b); // 遊戲已結束，還沒出場的鳥取消
      } else if (now >= b.releaseAt) {
        releaseBird(b);
      }
      continue;
    }

    const index = getBirdFrameIndex(b.data, now - b.startTime);
    if (index < 0) {
      removeBird(b);
      continue;
    }
    if (index !== b.lastFrame) {
      b.ctx.clearRect(0, 0, BIRD_W, BIRD_H);
      const frame = b.data.frames[index];
      if (!frame.empty) b.ctx.drawImage(frame.bmp, frame.x, frame.y);
      b.lastFrame = index;
    }
  }
}

// 角色與「目前這一格」的任何一隻鳥是否重疊
function checkBirdCollision(playerRect) {
  // 角色判定框內縮（左右各縮 20%、上下各縮 10%，和飛機一致）
  const left = playerRect.left + playerRect.width * 0.2;
  const right = playerRect.right - playerRect.width * 0.2;
  const top = playerRect.top + playerRect.height * 0.1;
  const bottom = playerRect.bottom - playerRect.height * 0.1;

  for (let n = 0; n < activeBirds.length; n++) {
    const b = activeBirds[n];
    if (b.state !== "flying") continue;
    const frame = b.data.frames[b.lastFrame];
    if (!frame || frame.empty) continue;

    const birdRect = b.canvas.getBoundingClientRect();
    const scaleX = BIRD_MASK_W / birdRect.width;
    const scaleY = BIRD_MASK_H / birdRect.height;
    const sx = Math.max(0, Math.floor((left - birdRect.left) * scaleX));
    const sy = Math.max(0, Math.floor((top - birdRect.top) * scaleY));
    const ex = Math.min(
      BIRD_MASK_W,
      Math.ceil((right - birdRect.left) * scaleX),
    );
    const ey = Math.min(
      BIRD_MASK_H,
      Math.ceil((bottom - birdRect.top) * scaleY),
    );
    if (ex <= sx || ey <= sy) continue;

    for (let y = sy; y < ey; y++) {
      const row = y * BIRD_MASK_W;
      for (let x = sx; x < ex; x++) {
        if (frame.mask[row + x] > 20) return true;
      }
    }
  }
  return false;
}

// =========================
// 第二個窗戶事件（windowsWLWC.gif：窗戶打開，舞獅探出來）
// =========================
// 這個 GIF 的內容會隨影格變化（獅頭會晃動），所以和飛機一樣用「逐格的非透明像素」判定。
// 差別：這裡只解碼出碰撞遮罩，畫面仍用一般 <img> 播放
// （300 格全部存成圖片會太吃記憶體）
const window2TriggerHeight = 1500; // 觸發高度：要在飛機（3000px）之前，可自行調整
let window2Triggered = false;
let windowImage2 = null;

const WIN2_W = 1728; // GIF 原始尺寸
const WIN2_H = 1117;
const WIN2_MASK_W = 432; // 碰撞遮罩縮小為 1/4
const WIN2_MASK_H = Math.round((WIN2_MASK_W * WIN2_H) / WIN2_W);

let window2Masks = []; // 每一格的 alpha 遮罩
let window2Durations = []; // 每一格持續毫秒數
let window2TotalDuration = 0;
let window2Ready = false;
let window2StartTime = 0;

async function loadWindow2Masks() {
  if (!("ImageDecoder" in window)) {
    console.warn("此瀏覽器不支援 ImageDecoder，第二個窗戶只判定窗框");
    return;
  }

  try {
    const response = await fetch("./img/windowsWLWC.gif");
    const data = await response.arrayBuffer();

    const decoder = new ImageDecoder({ data: data, type: "image/gif" });
    await decoder.tracks.ready;
    await decoder.completed;

    const frameCount = decoder.tracks.selectedTrack.frameCount;

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = WIN2_MASK_W;
    maskCanvas.height = WIN2_MASK_H;
    const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });

    const masks = [];
    const durations = [];

    for (let i = 0; i < frameCount; i++) {
      const result = await decoder.decode({ frameIndex: i });
      const frame = result.image;

      durations.push(frame.duration ? frame.duration / 1000 : 30);

      const bitmap = await createImageBitmap(frame);
      maskCtx.clearRect(0, 0, WIN2_MASK_W, WIN2_MASK_H);
      maskCtx.drawImage(bitmap, 0, 0, WIN2_MASK_W, WIN2_MASK_H);
      bitmap.close();

      const rgba = maskCtx.getImageData(0, 0, WIN2_MASK_W, WIN2_MASK_H).data;
      const alpha = new Uint8Array(WIN2_MASK_W * WIN2_MASK_H);
      for (let p = 0; p < alpha.length; p++) {
        alpha[p] = rgba[p * 4 + 3];
      }
      masks.push(alpha);

      frame.close();
    }

    window2Masks = masks;
    window2Durations = durations;
    window2TotalDuration = durations.reduce((a, b) => a + b, 0);
    window2Ready = true;
    console.log(
      "第二個窗戶遮罩解碼完成：",
      frameCount,
      "格，總長",
      window2TotalDuration,
      "ms",
    );
  } catch (error) {
    console.error(
      "第二個窗戶 GIF 解碼失敗（若用 file:// 開啟請改用本機伺服器）",
      error,
    );
  }
}

// 依時間算出現在是第幾格（GIF 會循環播放）
function getWindow2FrameIndex(now) {
  let t = (now - window2StartTime) % window2TotalDuration;
  for (let i = 0; i < window2Durations.length; i++) {
    if (t < window2Durations[i]) return i;
    t -= window2Durations[i];
  }
  return 0;
}

// 建立第二個窗戶事件（位置算法和第一個窗戶相同，只是高度不同）
function showWindow2() {
  playSound("lion_drum"); // 舞獅鼓聲
  windowImage2 = document.createElement("img");

  windowImage2.src = "./img/windowsWLWC.gif";
  windowImage2.classList.add("window-event");

  // 取得觸發高度對應的建築輪廓
  const pixelY = Math.max(
    0,
    Math.min(
      maskHeight - 1,
      Math.floor(
        ((worldHeight - window2TriggerHeight) / worldHeight) * maskHeight,
      ),
    ),
  );

  const leftEdge = buildingLeft[pixelY];
  const rightEdge = buildingRight[pixelY];

  // 確認該高度有建築
  if (leftEdge === undefined || rightEdge <= leftEdge) {
    console.warn("第二個窗戶事件高度沒有建築輪廓", pixelY);
    return;
  }

  // 換算成畫面寬度
  const buildingLeftX = (leftEdge / maskWidth) * gameScreen.clientWidth;
  const buildingRightX = (rightEdge / maskWidth) * gameScreen.clientWidth;

  const buildingWidth = buildingRightX - buildingLeftX;
  const centerX = (buildingLeftX + buildingRightX) / 2;

  // GIF 放在建築內部
  windowImage2.style.width = buildingWidth * 1.3 + "px";
  windowImage2.style.left = centerX + "px";

  // 固定在遊戲世界的觸發高度
  windowImage2.style.bottom = window2TriggerHeight + "px";

  windowImage2.onerror = function () {
    console.error("windowsWLWC.gif 載入失敗，請檢查圖片路徑");
  };

  // GIF 載入完成、開始播放時，重新對齊碰撞遮罩的計時
  windowImage2.onload = function () {
    window2StartTime = performance.now();
  };

  window2StartTime = performance.now();
  planeLayer.appendChild(windowImage2);

  console.log("第二個窗戶事件已建立", {
    height: window2TriggerHeight,
    left: centerX,
    buildingWidth: buildingWidth,
  });
}

// 角色與第二個窗戶「目前這一格」的非透明像素是否重疊
function checkWindow2Collision(playerRect) {
  const rect = windowImage2.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  // 角色判定框：左右各縮 20%、上下各縮 10%（和飛機、第一個窗戶一致）
  const left = playerRect.left + playerRect.width * 0.2;
  const right = playerRect.right - playerRect.width * 0.2;
  const top = playerRect.top + playerRect.height * 0.1;
  const bottom = playerRect.bottom - playerRect.height * 0.1;

  // 備援：遮罩還沒解碼完成（或瀏覽器不支援）時，只判定窗框
  // 窗框在 GIF 1728×1117 中約在 x 690～984、y 419～656
  if (!window2Ready) {
    const frameLeft = rect.left + (rect.width * 690) / WIN2_W;
    const frameRight = rect.left + (rect.width * 984) / WIN2_W;
    const frameTop = rect.top + (rect.height * 419) / WIN2_H;
    const frameBottom = rect.top + (rect.height * 656) / WIN2_H;
    return (
      right > frameLeft &&
      left < frameRight &&
      bottom > frameTop &&
      top < frameBottom
    );
  }

  // 螢幕座標 → 遮罩座標
  const scaleX = WIN2_MASK_W / rect.width;
  const scaleY = WIN2_MASK_H / rect.height;

  const sx = Math.max(0, Math.floor((left - rect.left) * scaleX));
  const sy = Math.max(0, Math.floor((top - rect.top) * scaleY));
  const ex = Math.min(WIN2_MASK_W, Math.ceil((right - rect.left) * scaleX));
  const ey = Math.min(WIN2_MASK_H, Math.ceil((bottom - rect.top) * scaleY));

  if (ex <= sx || ey <= sy) return false;

  const mask = window2Masks[getWindow2FrameIndex(performance.now())];

  for (let y = sy; y < ey; y++) {
    const row = y * WIN2_MASK_W;
    for (let x = sx; x < ex; x++) {
      if (mask[row + x] > 20) return true;
    }
  }
  return false;
}

// 建立開窗戶事件

function showWindow() {
  playSound("window_open"); // 開窗聲
  windowImage = document.createElement("img");

  windowImage.src = "./img/windowsJ.gif";
  windowImage.classList.add("window-event");

  // 取得 6000px 高度對應的建築輪廓
  const pixelY = Math.max(
    0,
    Math.min(
      maskHeight - 1,
      Math.floor(
        ((worldHeight - windowTriggerHeight) / worldHeight) * maskHeight,
      ),
    ),
  );

  const leftEdge = buildingLeft[pixelY];
  const rightEdge = buildingRight[pixelY];

  // 確認該高度有建築
  if (leftEdge === undefined || rightEdge <= leftEdge) {
    console.warn("開窗事件高度沒有建築輪廓", pixelY);
    return;
  }

  // 換算成畫面寬度
  const buildingLeftX = (leftEdge / maskWidth) * gameScreen.clientWidth;

  const buildingRightX = (rightEdge / maskWidth) * gameScreen.clientWidth;

  const buildingWidth = buildingRightX - buildingLeftX;
  const centerX = (buildingLeftX + buildingRightX) / 2;

  // GIF 放在建築內部
  windowImage.style.width = buildingWidth * 1.3 + "px";
  windowImage.style.left = centerX + "px";

  // 固定在遊戲世界的 6000px 高度
  windowImage.style.bottom = windowTriggerHeight + "px";

  windowImage.onerror = function () {
    console.error("windowYH.gif 載入失敗，請檢查圖片路徑");
  };

  windowImage.onload = function () {
    console.log("開窗 GIF 載入成功！");
  };

  planeLayer.appendChild(windowImage);

  // 記下窗戶的大小和左右位置：Alex 用同樣大小的畫布，等角色爬到位置再出現
  windowGeometry = { width: buildingWidth * 1.3, centerX: centerX };

  console.log("開窗事件已建立", {
    height: windowTriggerHeight,
    left: centerX,
    buildingWidth: buildingWidth,
  });
}

// =========================
// Alex 事件（alex.gif）：和第一個窗戶（windowsJ.gif）一起出現的角色，碰到他就失敗
// =========================
// alex.gif 和 windowsJ.gif 是同一張 1728×1117 的畫布、同樣 9 秒一循環，
// 所以位置、大小都和窗戶完全一樣，疊在窗戶上面，兩個一起播放（畫面上他會從窗戶旁邊衝上去）。
// Alex 是會動的，所以和飛機、第二個窗戶一樣，用「逐格的非透明像素」判定。
//
// 出現時機：角色爬到「窗戶往上 ALEX_CLICKS_ABOVE_WINDOW 次點擊」的高度，Alex 才會出現並從第一格開始播放。
// 位置：畫布底部就在那個高度（和窗戶一樣，出現時畫布底部在角色腳邊）。
const ALEX_SRC = "./img/alex.gif";
const ALEX_CLICKS_ABOVE_WINDOW = 5; // 窗戶上面幾次點擊才出現（每次點擊 = climbSpeed = 100px）
const ALEX_OFFSET_Y = 0; // 想再微調位置：往上（正數）或往下（負數）多少 px
let alexTriggered = false;
let windowGeometry = null; // showWindow() 記下的 { width, centerX }，Alex 沿用同樣大小

// Alex 畫布底部的世界高度
function getAlexBottom() {
  return (
    windowTriggerHeight + ALEX_CLICKS_ABOVE_WINDOW * climbSpeed + ALEX_OFFSET_Y
  );
}
const ALEX_W = 1728; // GIF 原始尺寸
const ALEX_H = 1117;
const ALEX_MASK_W = 432; // 碰撞遮罩縮小為 1/4
const ALEX_MASK_H = Math.round((ALEX_MASK_W * ALEX_H) / ALEX_W);

let alexImage = null;
let alexMasks = []; // 每一格的 alpha 遮罩
let alexDurations = []; // 每一格持續毫秒數
let alexTotalDuration = 0;
let alexReady = false;
let alexStartTime = 0;
let alexBandRows = null;
// 播到「最後一格完整顯示」就停住，不讓他突然消失（程式會自動找出那一格，換 GIF 也不用改）
let alexFinalIndex = -1; // 最後一個完整顯示的影格編號
let alexFinalBitmap = null; // 那一格的圖
let alexFreezeAt = 0; // 播多久（毫秒）之後停在那一格
let alexFrozen = false;

// 這一格的 Alex 有沒有「完整在畫布裡」：有東西，而且最外面一圈沒有碰到
function alexMaskIsFullyVisible(mask) {
  let hasContent = false;
  for (let y = 0; y < ALEX_MASK_H; y++) {
    for (let x = 0; x < ALEX_MASK_W; x++) {
      if (mask[y * ALEX_MASK_W + x] <= 20) continue;
      hasContent = true;
      if (x === 0 || y === 0 || x === ALEX_MASK_W - 1 || y === ALEX_MASK_H - 1)
        return false;
    }
  }
  return hasContent;
}

// 頁面載入時先解碼出每一格的碰撞遮罩（畫面仍用一般 <img> 播放）
async function loadAlexMasks() {
  if (!("ImageDecoder" in window)) {
    console.warn("此瀏覽器不支援 ImageDecoder，Alex 不會有像素碰撞");
    return;
  }

  try {
    const response = await fetch(ALEX_SRC);
    if (!response.ok) throw new Error("找不到 " + ALEX_SRC);
    const data = await response.arrayBuffer();

    const decoder = new ImageDecoder({ data: data, type: "image/gif" });
    await decoder.tracks.ready;
    await decoder.completed;

    const frameCount = decoder.tracks.selectedTrack.frameCount;

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = ALEX_MASK_W;
    maskCanvas.height = ALEX_MASK_H;
    const maskCtx = maskCanvas.getContext("2d", { willReadFrequently: true });

    const masks = [];
    const durations = [];

    for (let i = 0; i < frameCount; i++) {
      const result = await decoder.decode({ frameIndex: i });
      const frame = result.image;

      durations.push(frame.duration ? frame.duration / 1000 : 30);

      const bitmap = await createImageBitmap(frame);
      maskCtx.clearRect(0, 0, ALEX_MASK_W, ALEX_MASK_H);
      maskCtx.drawImage(bitmap, 0, 0, ALEX_MASK_W, ALEX_MASK_H);
      bitmap.close();

      const rgba = maskCtx.getImageData(0, 0, ALEX_MASK_W, ALEX_MASK_H).data;
      const alpha = new Uint8Array(ALEX_MASK_W * ALEX_MASK_H);
      for (let p = 0; p < alpha.length; p++) {
        alpha[p] = rgba[p * 4 + 3];
      }
      masks.push(alpha);

      frame.close();
    }

    // 找出最後一個「完整顯示」的影格（之後的影格 Alex 會被畫布邊緣切掉、衝出畫面）
    let finalIndex = -1;
    for (let i = masks.length - 1; i >= 0; i--) {
      if (alexMaskIsFullyVisible(masks[i])) {
        finalIndex = i;
        break;
      }
    }
    if (finalIndex >= 0) {
      const finalResult = await decoder.decode({ frameIndex: finalIndex });
      alexFinalBitmap = await createImageBitmap(finalResult.image);
      finalResult.image.close();
      alexFreezeAt = durations
        .slice(0, finalIndex + 1)
        .reduce((a, b) => a + b, 0);
    }
    alexFinalIndex = finalIndex;

    alexMasks = masks;
    alexDurations = durations;
    alexTotalDuration = durations.reduce((a, b) => a + b, 0);
    alexReady = true;
    console.log(
      "Alex 遮罩解碼完成：",
      frameCount,
      "格，總長",
      alexTotalDuration,
      "ms；",
      "停在第",
      finalIndex,
      "格（播到",
      Math.round(alexFreezeAt),
      "ms 後定格）",
    );
  } catch (error) {
    console.error(
      "Alex GIF 解碼失敗（檔案要放在 img/alex.gif；若用 file:// 開啟請改用本機伺服器）",
      error,
    );
  }
}

// 依時間算出現在是第幾格（GIF 會循環播放）
function getAlexFrameIndex(now) {
  let t = (now - alexStartTime) % alexTotalDuration;
  for (let i = 0; i < alexDurations.length; i++) {
    if (t < alexDurations[i]) return i;
    t -= alexDurations[i];
  }
  return 0;
}

// Alex 在所有影格中佔用的最高和最低列（GIF 1728×1117 的 y）。遮罩還沒好就先當作整張畫布
function getAlexRows() {
  if (alexBandRows) return alexBandRows;
  if (!alexReady || alexMasks.length === 0) return [0, ALEX_H];
  let minRow = ALEX_MASK_H;
  let maxRow = -1;
  alexMasks.forEach(function (mask) {
    for (let p = 0; p < mask.length; p++) {
      if (mask[p] > 20) {
        const row = (p / ALEX_MASK_W) | 0;
        if (row < minRow) minRow = row;
        if (row > maxRow) maxRow = row;
      }
    }
  });
  if (maxRow < 0) return [0, ALEX_H];
  alexBandRows = [
    (minRow / ALEX_MASK_H) * ALEX_H,
    ((maxRow + 1) / ALEX_MASK_H) * ALEX_H,
  ];
  return alexBandRows;
}

// 建立 Alex：和窗戶同樣大小、同樣的左右位置，畫布底部在 getAlexBottom() 的高度
function showAlex() {
  if (!windowGeometry) return; // 窗戶沒有建立成功（該高度沒有建築輪廓）就不出現
  const imageWidth = windowGeometry.width;
  const centerX = windowGeometry.centerX;
  const bottom = getAlexBottom();
  alexImage = document.createElement("img");
  alexImage.src = ALEX_SRC;
  alexImage.classList.add("window-event", "alex-event"); // 沿用窗戶的定位樣式（置中、絕對定位）
  alexImage.style.width = imageWidth + "px";
  alexImage.style.left = centerX + "px";
  alexImage.style.bottom = bottom + "px";

  alexImage.onerror = function () {
    console.error("alex.gif 載入失敗，請檢查圖片路徑（img/alex.gif）");
  };
  // GIF 載入完成、開始播放時，重新對齊碰撞遮罩的計時
  alexImage.onload = function () {
    alexStartTime = performance.now();
  };

  alexStartTime = performance.now();
  playSound("alex"); // Alex 出現的音效（沒有檔案就不播）
  planeLayer.appendChild(alexImage); // 在窗戶之後加入，所以疊在窗戶上面
}

// 每個 frame 呼叫：Alex 播到最後一個完整顯示的影格，就換成那一格的靜態圖，停在那裡
// （GIF 本身會一直循環，沒辦法在某一格暫停，所以改用 canvas 畫那一格）
function updateAlex() {
  if (!alexImage || !alexImage.isConnected || alexFrozen) return;
  if (!alexReady || !alexFinalBitmap) return;
  if (performance.now() - alexStartTime < alexFreezeAt) return;

  const canvas = document.createElement("canvas");
  canvas.width = ALEX_W;
  canvas.height = ALEX_H;
  canvas.className = alexImage.className;
  canvas.style.cssText = alexImage.style.cssText; // 同樣的大小與位置
  canvas.getContext("2d").drawImage(alexFinalBitmap, 0, 0);
  alexImage.replaceWith(canvas);
  alexImage = canvas;
  alexFrozen = true;
}

// 角色與 Alex「目前這一格」的非透明像素是否重疊
function checkAlexCollision(playerRect) {
  if (!alexReady) return false; // 遮罩還沒解碼好（或瀏覽器不支援）就先不判定

  const rect = alexImage.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;

  // 角色判定框：左右各縮 20%、上下各縮 10%（和飛機、窗戶一致）
  const left = playerRect.left + playerRect.width * 0.2;
  const right = playerRect.right - playerRect.width * 0.2;
  const top = playerRect.top + playerRect.height * 0.1;
  const bottom = playerRect.bottom - playerRect.height * 0.1;

  // 螢幕座標 → 遮罩座標
  const scaleX = ALEX_MASK_W / rect.width;
  const scaleY = ALEX_MASK_H / rect.height;

  const sx = Math.max(0, Math.floor((left - rect.left) * scaleX));
  const sy = Math.max(0, Math.floor((top - rect.top) * scaleY));
  const ex = Math.min(ALEX_MASK_W, Math.ceil((right - rect.left) * scaleX));
  const ey = Math.min(ALEX_MASK_H, Math.ceil((bottom - rect.top) * scaleY));

  if (ex <= sx || ey <= sy) return false;

  // 定格之後，一直用定格那一格判定（他還站在那裡，碰到還是失敗）
  const mask =
    alexMasks[
      alexFrozen ? alexFinalIndex : getAlexFrameIndex(performance.now())
    ];

  for (let y = sy; y < ey; y++) {
    const row = y * ALEX_MASK_W;
    for (let x = sx; x < ex; x++) {
      if (mask[row + x] > 20) return true;
    }
  }
  return false;
}

// 載入 101 透明 PNG，作為金幣生成範圍
const buildingMask = new Image();

// 儲存建築透明度資料
let buildingPixels = null;
// 縮小後的遮罩圖片尺寸
let maskWidth = 0;
let maskHeight = 0;
// 【101 建築輪廓】每一列的左右邊界
const buildingLeft = [];
const buildingRight = [];

// 等待 PNG 載入完成
buildingMask.onload = function () {
  // 建立一張暫時的畫布
  const maskCanvas = document.createElement("canvas");

  // 使用 PNG 原始尺寸
  maskCanvas.width = buildingMask.naturalWidth;
  maskCanvas.height = buildingMask.naturalHeight;
  // 【遮罩縮小 10 倍】
  maskWidth = Math.round(buildingMask.naturalWidth / 10);
  maskHeight = Math.round(buildingMask.naturalHeight / 10);

  maskCanvas.width = maskWidth;
  maskCanvas.height = maskHeight;

  // 取得畫布的繪圖工具
  const maskContext = maskCanvas.getContext("2d");

  // 把 PNG 畫到暫時畫布上
  maskContext.drawImage(buildingMask, 0, 0, maskWidth, maskHeight);

  // 讀取所有像素資料
  buildingPixels = maskContext.getImageData(
    0,
    0,
    maskCanvas.width,
    maskCanvas.height,
  );
  // 【預先計算 101 每個高度的左右邊界】
  for (let y = 0; y < maskHeight; y++) {
    let left = maskWidth;
    let right = -1;

    for (let x = 0; x < maskWidth; x++) {
      const alphaIndex = (y * maskWidth + x) * 4 + 3;
      const alpha = buildingPixels.data[alphaIndex];

      if (alpha >= 200) {
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }

    buildingLeft[y] = left;
    buildingRight[y] = right;
  }

  console.log("101 遮罩讀取成功！");
  console.log("圖片尺寸：", maskCanvas.width, maskCanvas.height);
  console.log("101 輪廓資料筆數：", buildingLeft.length);
  console.log("安全位置測試：");

  [0.1, 0.3, 0.5, 0.7, 0.9].forEach((ratio) => {
    console.log(
      ratio,
      isSafePosition(gameScreen.clientWidth / 2, worldHeight * ratio),
    );
  });
  // 輪廓讀完後，算出「登頂」的高度
  winY = findTopClimbY();
  console.log("登頂高度 winY：", winY, "（世界高度", worldHeight, "）");

  // 先把箭頭、果實的位置排好，再放金幣：
  // 金幣才能避開它們（至少隔 COIN_EVENT_GAP），也才能把幾組金幣放在危險附近引誘玩家
  arrowsPlaced = placeArrows();
  fruitsPlaced = placeFruits();
  createCoins();
  placeSecondMagnet(); // 金幣放好之後，再在金幣最密集的地方旁邊放第二顆磁鐵

  console.log("目前生成的金幣總數：", coins.length);
  console.log("金幣圖層高度：", coinLayer.clientHeight);
};

// 開始載入圖片
buildingMask.src = "./img/101_transparent.png";

// 記錄角色目前的水平位置
let playerX = gameScreen.clientWidth / 2;
// 角色目前向上移動的距離
let playerY = 0;
let cameraY = 0;
// 是否已經觸發結尾動畫
let endingStarted = false;
// 登頂高度：角色爬到這個高度就算成功（輪廓讀完後由 findTopClimbY() 算出）
let winY = Infinity;

// 金幣資料
const coins = [];
// 金幣總數
const totalCoins = 100;
// 已收集的金幣數量
let collectedCoins = 0;

// 把這一局吃到的金幣存進「錢包」（存在瀏覽器，紀念品店會讀同一份）
// 每一局只存一次：登頂或失敗時呼叫
const WALLET_KEY = "ttde_coins";
let walletSaved = false;
function saveCoinsToWallet() {
  if (walletSaved) return;
  walletSaved = true;
  try {
    const old = Number(JSON.parse(localStorage.getItem(WALLET_KEY))) || 0;
    localStorage.setItem(WALLET_KEY, JSON.stringify(old + collectedCoins));
  } catch (e) {}
}

// 每次點擊上升的距離
const climbSpeed = 100;
const worldHeight = gameScreen.clientWidth * (10000 / 1728);
coinLayer.style.height = worldHeight + "px";
planeLayer.style.height = worldHeight + "px";

// =========================
// 禁止攀爬區域（用 div 切出頂端不能爬的地方）
// =========================
// 座標直接使用「101 圖片」的像素（圖寬 308、圖高依比例換算）
// x1, x2：左右位置；top, bottom：距離圖片頂端的 y（top 數字小、bottom 數字大）
const MAP_W = 308;
const MAP_H = (MAP_W * 10000) / 1728; // 約 1782

const blockZones = [
  // 只保留最頂端的保險：天線平台（約 y 117）以上不能爬
  // 塔冠兩側等位置由「建築輪廓」自動限制，不需要手動切
  { x1: 0, x2: 308, top: 0, bottom: 117 },
];

// 把圖片座標換成遊戲世界座標（x 為畫面像素，y 為離世界底部的高度）
function zoneToWorld(zone) {
  const screenWidth = gameScreen.clientWidth;
  return {
    left: (zone.x1 / MAP_W) * screenWidth,
    right: (zone.x2 / MAP_W) * screenWidth,
    bottom: (1 - zone.bottom / MAP_H) * worldHeight,
    top: (1 - zone.top / MAP_H) * worldHeight,
  };
}

function createBlockZones() {
  blockZones.forEach(function (zone) {
    const w = zoneToWorld(zone);
    const div = document.createElement("div");
    div.classList.add("block-zone");
    div.style.position = "absolute";
    div.style.left = (zone.x1 / MAP_W) * 100 + "%";
    div.style.width = ((zone.x2 - zone.x1) / MAP_W) * 100 + "%";
    div.style.bottom = w.bottom + "px";
    div.style.height = w.top - w.bottom + "px";
    div.style.pointerEvents = "none";
    div.style.zIndex = "4";
    planeLayer.appendChild(div);
  });
}
createBlockZones();

// 角色（用較小的判定框）放在 (x, y) 時，會不會碰到禁止區域
function isBlockedByZones(x, y) {
  const hitHalfWidth = player.offsetWidth * playerScale * 0.3; // 判定框寬度（可調）
  const hitHeight = player.offsetHeight * playerScale * 0.9; // 判定框高度（可調）

  const pLeft = x - hitHalfWidth;
  const pRight = x + hitHalfWidth;
  const pBottom = y;
  const pTop = y + hitHeight;

  for (const zone of blockZones) {
    const w = zoneToWorld(zone);
    if (
      pRight > w.left &&
      pLeft < w.right &&
      pTop > w.bottom &&
      pBottom < w.top
    ) {
      return true;
    }
  }
  return false;
}

// =========================
// 金幣排列：一組一組的圖形，組與組之間留空隙（像瑪利歐的金幣陣）
// =========================
// 每個圖形的 points 是 [dx, dy]：
//   dx：左右位置，單位是 COIN_STEP_X（右為正）
//   dy：上下位置，單位是 climbSpeed（每點擊一次上升的距離，往上為正）
// 想新增或修改圖形，只要在 coinPatterns 裡加一組 points 即可
const COIN_STEP_X = 85; // 金幣左右間距（px）
const COIN_FIRST_Y = 300; // 第一組金幣離地面的高度（px）
const COIN_TOP_IMAGE_Y = 175; // 金幣最高到 101 圖片的這個 y（塔冠上緣，再上去角色爬不到）

// 產生圓環的點
function ringPoints(count, radiusX, radiusY) {
  const pts = [];
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2;
    pts.push([Math.cos(angle) * radiusX, radiusY + Math.sin(angle) * radiusY]);
  }
  return pts;
}

const coinPatterns = [
  {
    name: "直線",
    points: [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
    ],
  },
  {
    name: "拱形",
    points: [-3, -2, -1, 0, 1, 2, 3].map(function (dx) {
      return [dx, 1.6 * (1 - (dx * dx) / 9)];
    }),
  },
  {
    name: "菱形",
    points: [
      [0, 0],
      [-1, 1],
      [1, 1],
      [-2, 2],
      [2, 2],
      [-1, 3],
      [1, 3],
      [0, 4],
    ],
  },
  {
    name: "之字",
    points: [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
      return [i % 2 === 0 ? -1.2 : 1.2, i * 0.7];
    }),
  },
  {
    name: "雙列",
    points: [0, 1, 2, 3].flatMap(function (row) {
      return [
        [-0.7, row],
        [0.7, row],
      ];
    }),
  },
  {
    name: "波浪",
    points: [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
      return [-3.5 + i, 0.9 + Math.sin(i * 0.9) * 0.9];
    }),
  },
  {
    name: "三角",
    points: [
      [-1, 0],
      [0, 0],
      [1, 0],
      [-0.5, 1],
      [0.5, 1],
      [0, 2],
    ],
  },
  { name: "圓環", points: ringPoints(10, 1.6, 1.5) },
  {
    name: "斜線",
    points: [0, 1, 2, 3, 4, 5].map(function (i) {
      return [-2 + i * 0.8, i];
    }),
  },
  {
    name: "方塊",
    points: [0, 1, 2].flatMap(function (row) {
      return [
        [-1, row],
        [0, row],
        [1, row],
      ];
    }),
  },
];

// 每一組在建築裡的左右位置（佔建築寬度的比例，0 = 置中，負 = 偏左，正 = 偏右）
// 依序循環使用，讓相鄰的金幣陣左右交錯
const coinGroupOffsets = [0, -0.2, 0.2, -0.1, 0.25, -0.25, 0.1];

// 金幣和任何突發事件、果實之間，邊到邊至少隔多遠（px）
const COIN_EVENT_GAP = 100;
// 兩組金幣之間，高度上至少隔多遠（px）
const COIN_GROUP_GAP = 40;
// 引誘：每個危險的地方有這個機率，在它「正下面」放一組金幣，把玩家引過去（0 = 不引誘，1 = 每個危險都放）
const COIN_BAIT_CHANCE = 0.6;
// 補上去的金幣線（放不下整組金幣陣時），和別的金幣至少隔多遠（px，中心到中心）
const COIN_STROKE_GAP = 110;

// 金幣要避開的範圍（遊戲世界座標），已經外擴 COIN_EVENT_GAP：
//   · 窗戶、Alex、第二個窗戶、飛機走廊：整排高度都不放（這些事件橫跨整個建築）
//   · 果實、箭頭：只避開它們附近（畫圓箭頭是整個圓的範圍）
// bait = true 的是「危險」，會被拿來引誘玩家
function getCoinAvoidZones() {
  const gap = COIN_EVENT_GAP;
  const wide = 1e6;
  const zones = [];
  getAllEventBands().forEach(function (band) {
    if (
      band.kind === "window" ||
      band.kind === "alex" ||
      band.kind === "window2"
    ) {
      zones.push({
        x1: -wide,
        x2: wide,
        y1: band.lo - gap,
        y2: band.hi + gap,
        bait: true,
        cx: null,
      });
    }
  });
  const corridor = getPlaneCorridor();
  zones.push({
    x1: -wide,
    x2: wide,
    y1: corridor[0] - gap,
    y2: corridor[1] + gap,
    bait: true,
    cx: null,
  });
  fruits.forEach(function (f) {
    zones.push({
      x1: f.x - FRUIT_SIZE / 2 - gap,
      x2: f.x + FRUIT_SIZE / 2 + gap,
      y1: f.y - gap,
      y2: f.y + FRUIT_SIZE + gap,
      bait: false,
      cx: f.x,
    });
  });
  arrows.forEach(function (a) {
    if (a.mode === "circle") {
      const c = a.circle;
      const rx = c.R + a.w / 2 + gap;
      const ry = c.R + a.h / 2 + gap;
      zones.push({
        x1: c.cx - rx,
        x2: c.cx + rx,
        y1: c.cy - ry,
        y2: c.cy + ry,
        bait: true,
        cx: c.cx,
      });
    } else {
      const rx = a.w / 2 + gap + ARROW_BOB_PX;
      const ry = a.h / 2 + gap + ARROW_BOB_PX;
      zones.push({
        x1: a.home.x - rx,
        x2: a.home.x + rx,
        y1: a.home.y - ry,
        y2: a.home.y + ry,
        bait: true,
        cx: a.home.x,
      });
    }
  });
  return zones;
}

// 這個位置的金幣（70×70）有沒有碰到要避開的範圍
function coinSpotFree(x, y, zones) {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    if (x + 35 > z.x1 && x - 35 < z.x2 && y + 70 > z.y1 && y < z.y2)
      return false;
  }
  return true;
}

// 自動生成金幣
function createCoins() {
  const targetCount = totalCoins;
  const screenWidth = gameScreen.clientWidth;
  const rowHeight = climbSpeed;
  const zones = getCoinAvoidZones();

  // 1. 依序挑選圖形，直到湊滿 100 枚（最後一組若超過就截掉多的）
  const groups = [];
  let total = 0;
  let patternIndex = 0;

  while (total < targetCount) {
    const pattern = coinPatterns[patternIndex % coinPatterns.length];
    patternIndex++;

    let points = pattern.points;
    if (total + points.length > targetCount) {
      points = points.slice(0, targetCount - total);
    }

    groups.push({ name: pattern.name, points: points, index: groups.length });
    total += points.length;
  }

  // 2. 每一組「想放的高度」：從 COIN_FIRST_Y 平均分布到塔冠上緣
  const topLimit = (1 - COIN_TOP_IMAGE_Y / MAP_H) * worldHeight;

  let maxGroupHeight = 0;
  groups.forEach(function (group) {
    const maxDy = Math.max(...group.points.map((pt) => pt[1]));
    group.height = maxDy * rowHeight + 70;
    maxGroupHeight = Math.max(maxGroupHeight, group.height);
  });

  const spacing =
    groups.length > 1
      ? (topLimit - COIN_FIRST_Y - maxGroupHeight) / (groups.length - 1)
      : 0;
  groups.forEach(function (group) {
    group.desired = COIN_FIRST_Y + group.index * spacing;
    group.prefX = null; // 想放的左右位置（引誘用）；null = 照原本的左右交錯
  });

  // 3. 引誘：在幾個「危險」的正下面放一組金幣，玩家為了吃金幣會自己走進危險範圍
  //    （窗戶、Alex、飛機走廊：往上爬就會碰到；箭頭：進入偵測範圍就會被它盯上）
  let baitCount = 0;
  const taken = {};
  zones.forEach(function (zone) {
    if (!zone.bait || Math.random() > COIN_BAIT_CHANCE) return;
    let best = null;
    let bestDiff = Infinity;
    groups.forEach(function (group) {
      if (taken[group.index]) return;
      const diff = Math.abs(group.desired - (zone.y1 - group.height));
      if (diff < bestDiff) {
        bestDiff = diff;
        best = group;
      }
    });
    if (best && bestDiff < spacing * 1.2) {
      taken[best.index] = true;
      best.desired = zone.y1 - best.height; // 金幣陣的最上面剛好貼著危險範圍的下緣（已經隔了 COIN_EVENT_GAP）
      best.prefX = zone.cx;
      baitCount++;
    }
  });

  // 4. 逐組放置：從低到高；撞到要避開的範圍、或和已經放好的金幣陣太近，就上下挪一挪、左右換一換
  const placedRanges = []; // 已放好的金幣陣佔用的高度 [下, 上]
  const leftover = []; // 實在放不下的組（最後把金幣散放）

  // 試著把一組金幣放在 baseY；全部放得下就回傳每枚金幣的位置，否則回傳 null
  function layoutGroup(group, baseY, ratio) {
    if (baseY < COIN_FIRST_Y * 0.5 || baseY + group.height > topLimit + 70)
      return null;
    const pixelY = Math.max(
      0,
      Math.min(
        maskHeight - 1,
        Math.floor(
          ((worldHeight - (baseY + rowHeight * 2)) / worldHeight) * maskHeight,
        ),
      ),
    );
    const leftEdge = buildingLeft[pixelY];
    const rightEdge = buildingRight[pixelY];
    if (leftEdge === undefined || rightEdge <= leftEdge) return null;

    const buildingCenterX =
      ((leftEdge + rightEdge) / 2 / maskWidth) * screenWidth;
    const buildingWidth = ((rightEdge - leftEdge) / maskWidth) * screenWidth;
    const groupCenterX = buildingCenterX + ratio * buildingWidth;

    const result = [];
    for (let i = 0; i < group.points.length; i++) {
      const pt = group.points[i];
      const x = groupCenterX + pt[0] * COIN_STEP_X;
      const y = baseY + pt[1] * rowHeight;
      const direction = buildingCenterX >= x ? 1 : -1; // 不在安全範圍內就往建築中心找最近的位置
      let found = null;
      for (let offset = 0; offset <= 300; offset += 5) {
        const candidateX = x + direction * offset;
        if (
          isSafePosition(candidateX, y) &&
          !isOverlapping(candidateX, y) &&
          coinSpotFree(candidateX, y, zones)
        ) {
          found = candidateX;
          break;
        }
      }
      if (found === null) return null;
      result.push({ x: found, y: y });
    }
    return result;
  }

  groups
    .slice()
    .sort(function (a, b) {
      return a.desired - b.desired;
    })
    .forEach(function (group) {
      const baseOffset =
        coinGroupOffsets[group.index % coinGroupOffsets.length];
      // 要試的左右位置：引誘的先對準危險，其他用原本的左右交錯，再試幾個備用的
      const ratios = [];
      if (group.prefX !== null) {
        const pixelY = Math.max(
          0,
          Math.min(
            maskHeight - 1,
            Math.floor(
              ((worldHeight - (group.desired + rowHeight * 2)) / worldHeight) *
                maskHeight,
            ),
          ),
        );
        const l = buildingLeft[pixelY];
        const r = buildingRight[pixelY];
        if (l !== undefined && r > l) {
          const cx = ((l + r) / 2 / maskWidth) * screenWidth;
          const bw = ((r - l) / maskWidth) * screenWidth;
          ratios.push(Math.max(-0.4, Math.min(0.4, (group.prefX - cx) / bw)));
        }
      }
      [baseOffset, 0, -0.25, 0.25, -0.12, 0.12].forEach(function (v) {
        ratios.push(v);
      });

      let placed = null;
      for (let shift = 0; shift <= 1500 && !placed; shift += 25) {
        const tries = shift === 0 ? [0] : [shift, -shift];
        for (let t = 0; t < tries.length && !placed; t++) {
          const baseY = group.desired + tries[t];
          const clash = placedRanges.some(function (range) {
            return (
              baseY - COIN_GROUP_GAP < range[1] &&
              baseY + group.height + COIN_GROUP_GAP > range[0]
            );
          });
          if (clash) continue;
          for (let r = 0; r < ratios.length && !placed; r++) {
            const positions = layoutGroup(group, baseY, ratios[r]);
            if (positions) placed = { baseY: baseY, positions: positions };
          }
        }
      }

      if (placed) {
        placed.positions.forEach(function (pos) {
          addCoin(pos.x, pos.y);
        });
        placedRanges.push([placed.baseY, placed.baseY + group.height]);
      } else {
        leftover.push(group);
      }
    });

  // 5. 放不下整組的金幣：不散放，改成「一條一條」排好的線或曲線（直線、波浪、斜線、拱形），
  //    塞進還有空位的地方；每一條都和別的金幣至少隔 COIN_STROKE_GAP，看起來才整齊
  let remaining = 0;
  leftover.forEach(function (group) {
    remaining += group.points.length;
  });

  // 第 i 枚（共 n 枚）金幣相對於起點的位置；type 是線的形狀
  function strokeOffset(type, i, n) {
    const t = i - (n - 1) / 2; // 以中間為 0，左右（上下）對稱
    if (type === "line") return [0, i * rowHeight];
    if (type === "wave")
      return [Math.sin(i * 0.9) * COIN_STEP_X * 1.1, i * rowHeight * 0.75];
    if (type === "diag") return [t * COIN_STEP_X * 0.7, i * rowHeight];
    // arch：橫向的拱形
    return [
      t * COIN_STEP_X,
      rowHeight * 1.6 * (1 - (t * t) / (((n - 1) / 2) * ((n - 1) / 2) || 1)),
    ];
  }

  function farFromCoins(x, y, minDist) {
    for (let i = 0; i < coins.length; i++) {
      if (Math.hypot(coins[i].x - x, coins[i].y - y) < minDist) return false;
    }
    return true;
  }

  // 試著放一條 n 枚的線；成功就放下並回傳 true
  function placeStroke(n) {
    const types = ["line", "wave", "diag", "arch"];
    for (let tries = 0; tries < 250; tries++) {
      const type = types[Math.floor(Math.random() * types.length)];
      const y0 =
        COIN_FIRST_Y +
        Math.random() * (topLimit - COIN_FIRST_Y - n * rowHeight);
      const pixelY = Math.max(
        0,
        Math.min(
          maskHeight - 1,
          Math.floor(
            ((worldHeight - (y0 + rowHeight * 2)) / worldHeight) * maskHeight,
          ),
        ),
      );
      const l = buildingLeft[pixelY];
      const r = buildingRight[pixelY];
      if (l === undefined || r <= l) continue;
      const x0 = ((l + Math.random() * (r - l)) / maskWidth) * screenWidth;

      const spots = [];
      let ok = true;
      for (let i = 0; i < n && ok; i++) {
        const off = strokeOffset(type, i, n);
        const x = x0 + off[0];
        const y = y0 + off[1];
        ok =
          isSafePosition(x, y) &&
          !isOverlapping(x, y) &&
          coinSpotFree(x, y, zones) &&
          farFromCoins(x, y, COIN_STROKE_GAP);
        spots.push({ x: x, y: y });
      }
      if (ok) {
        spots.forEach(function (pos) {
          addCoin(pos.x, pos.y);
        });
        return true;
      }
    }
    return false;
  }

  let strokes = 0;
  let guard = 0;
  while (remaining > 0 && guard++ < 60) {
    let n = Math.min(remaining, 8);
    let done = false;
    while (n >= 1 && !done) {
      done = placeStroke(n);
      if (done) {
        remaining -= n;
        strokes++;
      } else {
        n--; // 這麼長放不下，就試短一點
      }
    }
    if (!done) break;
  }

  // 還是放不下的（很少見）：最後才一枚一枚放
  let scattered = 0;
  for (let n = 0; n < remaining; n++) {
    for (let tries = 0; tries < 400; tries++) {
      const y = COIN_FIRST_Y + Math.random() * (topLimit - COIN_FIRST_Y - 70);
      const pixelY = Math.max(
        0,
        Math.min(
          maskHeight - 1,
          Math.floor(((worldHeight - y) / worldHeight) * maskHeight),
        ),
      );
      const l = buildingLeft[pixelY];
      const r = buildingRight[pixelY];
      if (l === undefined || r <= l) continue;
      const x = ((l + Math.random() * (r - l)) / maskWidth) * screenWidth;
      if (
        isSafePosition(x, y) &&
        !isOverlapping(x, y) &&
        coinSpotFree(x, y, zones)
      ) {
        addCoin(x, y);
        scattered++;
        break;
      }
    }
  }

  console.log(
    "金幣陣數量：",
    groups.length,
    "（引誘 " +
      baitCount +
      " 組、補了 " +
      strokes +
      " 條線、零散 " +
      scattered +
      " 枚），金幣總數：",
    coins.length,
    "/",
    targetCount,
  );
}

// 檢查金幣是否完整位於 101 建築範圍內
function isSafePosition(x, y) {
  // 檢查金幣是否完整位於 101 建築範圍內
  if (!buildingPixels) return false;

  const imageWidth = maskWidth;
  const imageHeight = maskHeight;
  const screenWidth = gameScreen.clientWidth;

  // 金幣尺寸與建築內縮安全距離
  const coinHalfSize = 18;
  const margin = 30;

  // 檢查金幣本身，加上四周 30px 的安全範圍
  for (
    let offsetX = -coinHalfSize - margin;
    offsetX <= coinHalfSize + margin;
    offsetX += 6
  ) {
    for (let offsetY = -margin; offsetY <= 36 + margin; offsetY += 6) {
      const sampleX = x + offsetX;
      const sampleY = y + offsetY;

      const pixelX = Math.floor((sampleX / screenWidth) * imageWidth);

      const pixelY = Math.floor(
        ((worldHeight - sampleY) / worldHeight) * imageHeight,
      );

      if (
        pixelX < 0 ||
        pixelX >= imageWidth ||
        pixelY < 0 ||
        pixelY >= imageHeight
      ) {
        return false;
      }

      const alphaIndex = (pixelY * imageWidth + pixelX) * 4 + 3;
      const alpha = buildingPixels.data[alphaIndex];

      if (alpha < 200) {
        return false;
      }
    }
  }

  return true;
}

// 【角色建築碰撞】依照 101 每個高度的實際輪廓判定
// 角色與建築輪廓的判定寬度比例（上升、左右移動共用同一個值，避免互相矛盾而卡死）
const BODY_RATIO = 0.5;

// 塔頂放寬：塔頂區域（又細又窄的皇冠與天線）左右各多給角色 TOP_WIDEN_PX px 的空間，
// 這樣不用站在非常剛好的位置才爬得上去
const TOP_WIDEN_PX = 100; // 左右各放寬幾 px（0 ＝ 不放寬）
const TOP_WIDEN_ZONE = 1000; // 從塔頂往下算多少 px 屬於「塔頂區域」（想放寬更長一段就加大）

// 塔頂在遊戲世界裡的高度（建築最上面一排有像素的位置）；算過一次就記起來
let buildingTopWorldCache = { key: null, value: null };
function getBuildingTopWorldY() {
  if (buildingTopWorldCache.key === worldHeight)
    return buildingTopWorldCache.value;
  let top = worldHeight;
  for (let row = 0; row < maskHeight; row++) {
    if (buildingLeft[row] !== undefined && buildingRight[row] >= 0) {
      top = worldHeight - (row / maskHeight) * worldHeight;
      break;
    }
  }
  buildingTopWorldCache = { key: worldHeight, value: top };
  return top;
}

// 取得角色身體高度範圍內，建築「最窄處」的中心 x（找不到回傳 null）
function getBuildingCenterX(y) {
  const screenWidth = gameScreen.clientWidth;
  let maxLeft = -Infinity;
  let minRight = Infinity;

  for (let offsetY = 0; offsetY <= player.offsetHeight; offsetY += 5) {
    const pixelY = Math.max(
      0,
      Math.min(
        maskHeight - 1,
        Math.floor(((worldHeight - (y + offsetY)) / worldHeight) * maskHeight),
      ),
    );
    const l = buildingLeft[pixelY];
    const r = buildingRight[pixelY];
    if (l === undefined || r < 0) return null;
    maxLeft = Math.max(maxLeft, l);
    minRight = Math.min(minRight, r);
  }

  if (minRight <= maxLeft) return null;
  return ((maxLeft + minRight) / 2 / maskWidth) * screenWidth;
}

// widthRatio：判定寬度比例，1 = 整個角色寬度；上升時用較小的值，只看身體主體
// useTopWiden：塔頂區域是否放寬（算登頂高度 winY 時要關掉，才不會因為放寬而改變終點）
function isPlayerInsideBuilding(x, y, widthRatio = 1, useTopWiden = true) {
  if (!buildingPixels) return true;

  const topZoneStart = useTopWiden
    ? getBuildingTopWorldY() - TOP_WIDEN_ZONE
    : Infinity;

  const halfWidth = ((player.offsetWidth * playerScale) / 2) * widthRatio;
  const playerHeight = player.offsetHeight * playerScale;
  const screenWidth = gameScreen.clientWidth;

  // 每隔 5px 檢查角色身體的高度
  for (let offsetY = 0; offsetY <= playerHeight; offsetY += 5) {
    const sampleY = y + offsetY;

    // 對應到 101 遮罩圖片的高度
    const pixelY = Math.max(
      0,
      Math.min(
        maskHeight - 1,
        Math.floor(((worldHeight - sampleY) / worldHeight) * maskHeight),
      ),
    );

    // 取得該高度的建築左右邊界
    const leftEdge = buildingLeft[pixelY];
    const rightEdge = buildingRight[pixelY];

    // 該高度沒有建築
    if (leftEdge === undefined || rightEdge < 0) {
      return false;
    }

    // 將圖片像素座標換算成遊戲畫面座標
    // 塔頂區域：左右各多給 TOP_WIDEN_PX px
    const widen = sampleY >= topZoneStart ? TOP_WIDEN_PX : 0;
    const buildingLeftX = (leftEdge / maskWidth) * screenWidth - widen;
    const buildingRightX = (rightEdge / maskWidth) * screenWidth + widen;

    // 檢查角色左右兩側有沒有超出建築
    if (x - halfWidth < buildingLeftX || x + halfWidth > buildingRightX) {
      return false;
    }
  }

  return true;
}

// 檢查金幣是否與其他金幣重疊
function isOverlapping(x, y) {
  const minDistance = 42;

  for (const coin of coins) {
    const distanceX = Math.abs(x - coin.x);
    const distanceY = Math.abs(y - coin.y);

    if (distanceX < minDistance && distanceY < minDistance) {
      return true;
    }
  }

  return false;
}
// 建立單枚金幣
function addCoin(x, y) {
  const coinElement = document.createElement("div");
  coinElement.classList.add("coin");

  coinElement.style.left = x + "px";
  coinElement.style.bottom = y + "px";

  coinLayer.appendChild(coinElement);

  coins.push({
    x: x,
    y: y,
    collected: false,
    element: coinElement,
  });
}
// 【金幣收集特效】手繪插畫風：黑色描邊的星星往四周彈出，配上一圈「波！」的漫畫爆炸框
// 全部用程式畫出來（不需要圖片），特效放在 planeLayer：
// 和金幣用同一套世界座標、跟著鏡頭走，也不會被 101 的遮罩裁掉
const COIN_FX_SPARKLES = 9; // 星星數量
const COIN_FX_OUTLINE = "#2b2b2b"; // 描邊顏色（配合你的插畫黑色線條）
// 星星的顏色：金黃為主，點綴一點粉紅和薄荷綠（想要更單純就刪掉後面兩個）
const COIN_FX_COLORS = ["#ffe66d", "#ffe66d", "#fff3b0", "#ffb3c7", "#9be8cf"];

const SVG_NS = "http://www.w3.org/2000/svg";
const POP_EASING = "cubic-bezier(0.34, 1.56, 0.64, 1)"; // 帶一點 Q 彈的回彈

// 手繪感：每個點都歪一點點，所以每次畫出來的形狀都不完全一樣
function wobble(amount) {
  return (Math.random() - 0.5) * 2 * amount;
}

// 星形的頂點（座標範圍 0～40，中心在 20,20）
function starPoints(spikes, outer, inner, jitter) {
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = (i % 2 === 0 ? outer : inner) + wobble(jitter);
    const angle =
      (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2 + wobble(jitter * 0.03);
    pts.push(
      (20 + Math.cos(angle) * r).toFixed(1) +
        "," +
        (20 + Math.sin(angle) * r).toFixed(1),
    );
  }
  return pts.join(" ");
}

// 建立 SVG 圖形；圓潤的線頭和轉角，看起來比較可愛
function svgShape(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.keys(attrs).forEach(function (key) {
    el.setAttribute(key, attrs[key]);
  });
  return el;
}

function makeSvg(viewBoxSize) {
  const svg = svgShape("svg", {
    viewBox: "0 0 " + viewBoxSize + " " + viewBoxSize,
  });
  svg.style.cssText = "width:100%;height:100%;overflow:visible;display:block;";
  return svg;
}

// 描邊粗細：1pt ≈ 1.33px。用 non-scaling-stroke，線的粗細固定，
// 不會因為圖形放大縮小而變粗變細
const COIN_FX_OUTLINE_WIDTH = 1.33;
const OUTLINE_ATTRS = {
  stroke: COIN_FX_OUTLINE,
  "stroke-width": COIN_FX_OUTLINE_WIDTH,
  "stroke-linejoin": "round",
  "stroke-linecap": "round",
  "vector-effect": "non-scaling-stroke",
};

function outlined(tag, attrs) {
  return svgShape(tag, Object.assign({}, OUTLINE_ATTRS, attrs));
}

function spawnCoinPop(coinX, coinY) {
  // 金幣是 70×70，中心在 (x, y + 35)
  const cx = coinX;
  const cy = coinY + 35;

  // 建立一個以 (cx, cy) 為中心的特效元素
  function makeFx(width, height, extraCss) {
    const el = document.createElement("div");
    el.style.cssText =
      "position:absolute;pointer-events:none;z-index:7;" +
      "left:" +
      cx +
      "px;bottom:" +
      cy +
      "px;" +
      "width:" +
      width +
      "px;height:" +
      height +
      "px;" +
      "transform:translate(-50%, 50%);" +
      (extraCss || "");
    planeLayer.appendChild(el);
    return el;
  }

  // 播放動畫，結束後自動移除
  function play(el, keyframes, options) {
    const animation = el.animate(keyframes, options);
    animation.onfinish = function () {
      el.remove();
    };
  }

  const C = "translate(-50%, 50%) "; // 保持置中的基本位移

  // 1. 漫畫爆炸框：奶油色的鋸齒圓，「啵！」地彈大後消失
  const burst = makeFx(100, 100);
  const burstSvg = makeSvg(40);
  burstSvg.appendChild(
    outlined("polygon", {
      points: starPoints(12, 19, 12.5, 1.4),
      fill: "#fff3b0",
    }),
  );
  burst.appendChild(burstSvg);
  play(
    burst,
    [
      {
        transform: C + "scale(0.2) rotate(-10deg)",
        opacity: 1,
        easing: POP_EASING,
      },
      { transform: C + "scale(1.05) rotate(4deg)", opacity: 1, offset: 0.4 },
      { transform: C + "scale(1.3) rotate(8deg)", opacity: 0 },
    ],
    { duration: 380, easing: "ease-out" },
  );

  // 2. 「波！」的擴散圈圈：手繪歪歪的圓，往外擴散、越來越淡
  const ring = makeFx(70, 70);
  const ringSvg = makeSvg(70);
  const ringPts = [];
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const r = 30 + wobble(1.3);
    ringPts.push(
      (35 + Math.cos(angle) * r).toFixed(1) +
        "," +
        (35 + Math.sin(angle) * r).toFixed(1),
    );
  }
  ringSvg.appendChild(
    // 光環：金色線（2px）兩側各一條 1pt 的黑邊，所以黑線總寬 = 2 + 2 × 1.33
    outlined("polygon", {
      points: ringPts.join(" "),
      fill: "none",
      "stroke-width": 2 + 2 * COIN_FX_OUTLINE_WIDTH,
    }),
  );
  ringSvg.appendChild(
    outlined("polygon", {
      points: ringPts.join(" "),
      fill: "none",
      stroke: "#ffe66d",
      "stroke-width": 2,
    }),
  );
  ring.appendChild(ringSvg);
  play(
    ring,
    [
      { transform: C + "scale(0.5)", opacity: 1 },
      { transform: C + "scale(2.4)", opacity: 0 },
    ],
    { duration: 480, easing: "cubic-bezier(0.1, 0.6, 0.3, 1)" },
  );

  // 3. 放射線：像漫畫的效果線，從金幣邊緣往外彈出
  const LINES = 8;
  for (let i = 0; i < LINES; i++) {
    const deg = (i / LINES) * 360 + wobble(10);
    const line = makeFx(
      9,
      18,
      "box-sizing:border-box;border:" +
        COIN_FX_OUTLINE_WIDTH +
        "px solid " +
        COIN_FX_OUTLINE +
        ";background:#ffe66d;border-radius:5px;",
    );
    play(
      line,
      [
        {
          transform: C + "rotate(" + deg + "deg) translateY(-30px) scaleY(0.6)",
          opacity: 1,
        },
        {
          transform: C + "rotate(" + deg + "deg) translateY(-52px) scaleY(1.1)",
          opacity: 1,
          offset: 0.4,
        },
        {
          transform: C + "rotate(" + deg + "deg) translateY(-70px) scaleY(0.2)",
          opacity: 0,
        },
      ],
      { duration: 400 + Math.random() * 80, easing: "ease-out" },
    );
  }

  // 4. 星星：星星、小亮點、小圓點隨機組合，Q 彈地噴出，邊飛邊轉一點點再縮小消失
  for (let i = 0; i < COIN_FX_SPARKLES; i++) {
    const size = 18 + Math.random() * 16; // 18～34px
    const color =
      COIN_FX_COLORS[Math.floor(Math.random() * COIN_FX_COLORS.length)];
    const wrapper = makeFx(size, size);
    const svg = makeSvg(40);

    const kind = i % 3; // 0 = 五角星、1 = 四角亮點、2 = 小圓點
    if (kind === 0) {
      svg.appendChild(
        outlined("polygon", {
          points: starPoints(5, 17.5, 9, 1.3),
          fill: color,
        }),
      );
    } else if (kind === 1) {
      svg.appendChild(
        outlined("polygon", { points: starPoints(4, 18, 5.5, 1), fill: color }),
      );
    } else {
      svg.appendChild(
        outlined("circle", { cx: 20, cy: 20, r: 8 + wobble(1), fill: color }),
      );
    }
    wrapper.appendChild(svg);

    // 平均分散角度再加一點隨機，避免擠成一團
    const angle = (i / COIN_FX_SPARKLES) * Math.PI * 2 + Math.random() * 0.6;
    const distance = 60 + Math.random() * 55;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance - 14; // 稍微偏上，像往上飄散
    const spin = (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 60);
    const duration = 600 + Math.random() * 300;

    play(
      wrapper,
      [
        {
          transform: C + "translate(0px, 0px) scale(0.2) rotate(0deg)",
          opacity: 0,
          easing: POP_EASING,
        },
        {
          transform:
            C +
            "translate(" +
            dx * 0.75 +
            "px, " +
            dy * 0.75 +
            "px) scale(1.1) rotate(" +
            spin * 0.6 +
            "deg)",
          opacity: 1,
          offset: 0.3,
        },
        {
          transform:
            C +
            "translate(" +
            dx * 0.9 +
            "px, " +
            dy * 0.9 +
            "px) scale(0.95) rotate(" +
            spin * 0.85 +
            "deg)",
          opacity: 1,
          offset: 0.7,
          easing: "ease-in",
        },
        {
          transform:
            C +
            "translate(" +
            dx +
            "px, " +
            dy +
            "px) scale(0) rotate(" +
            spin +
            "deg)",
          opacity: 0,
        },
      ],
      { duration: duration },
    );
  }
}

// 【金幣收集】檢查角色是否碰到金幣
function checkCoinCollision() {
  if (isIntroPlaying) return;
  checkFruitCollision(); // 順便檢查有沒有吃到無敵果實（衝刺的每一小段也會檢查）
  const playerLeft = playerX - (player.offsetWidth * playerScale) / 2;
  const playerRight = playerX + (player.offsetWidth * playerScale) / 2;
  const playerBottom = playerY;
  const playerTop = playerY + player.offsetHeight * playerScale;

  for (const coin of coins) {
    if (coin.collected) continue;

    const coinLeft = coin.x - 35;
    const coinRight = coin.x + 35;
    const coinBottom = coin.y;
    const coinTop = coin.y + 70;

    const isTouching =
      playerRight > coinLeft &&
      playerLeft < coinRight &&
      playerTop > coinBottom &&
      playerBottom < coinTop;

    if (isTouching) {
      coin.collected = true;
      spawnCoinPop(coin.x, coin.y); // 亮晶晶 + 「波！」特效
      playCoinSound(); // 吃金幣音效（連續吃會越來越高音）
      coin.element.style.backgroundImage = 'url("./img/coin_ate.gif")';
      coin.element.style.backgroundSize = "contain";
      coin.element.style.backgroundPosition = "center";
      coin.element.style.backgroundRepeat = "no-repeat";
      coin.element.style.transform = "scale(1.2)";

      setTimeout(function () {
        coin.element.remove();
      }, 400);

      collectedCoins++;

      document.querySelector("#coin-count").textContent = collectedCoins;
    }
  }
}

// 【事件碰撞】檢查角色是否碰到飛機或窗戶
function checkEventCollision() {
  if (isIntroPlaying || endingStarted) return;

  const playerRect = player.getBoundingClientRect();

  // 檢查第二個窗戶（舞獅）：只判定「當下這一格」中非透明的部分
  if (windowImage2 && windowImage2.isConnected) {
    if (checkWindow2Collision(playerRect)) {
      startEnding("碰到窗戶！");
      return;
    }
  }

  // 檢查 Alex：只判定「當下這一格」中非透明的部分
  if (alexImage && alexImage.isConnected) {
    if (checkAlexCollision(playerRect)) {
      startEnding("被 Alex 撞到！");
      return;
    }
  }

  // 檢查鳥：只判定「當下這一格」中非透明的部分
  if (checkBirdCollision(playerRect)) {
    startEnding("被鳥撞到！");
    return;
  }

  // 檢查飛機：只判定「當下這一格」中非透明的部分
  if (planeImage && planeImage.isConnected) {
    updatePlaneFrame();
    if (checkPlaneCollision(playerRect)) {
      startEnding("碰到飛機！");
      return;
    }
  }

  // 檢查窗戶（判定框比 GIF 外框內縮，避免透明留白誤判）
  if (windowImage && windowImage.isConnected) {
    const fullRect = windowImage.getBoundingClientRect();

    // 窗戶判定框：GIF 1728×1117 中，窗戶實際位置固定在 x 611～871、y 554～781
    // （300 格影格分析結果，窗戶不會移動，所以直接用固定範圍）
    const WINDOW_PX = { x1: 611, x2: 871, y1: 554, y2: 781 };
    const windowRect = {
      left: fullRect.left + (fullRect.width * WINDOW_PX.x1) / 1728,
      right: fullRect.left + (fullRect.width * WINDOW_PX.x2) / 1728,
      top: fullRect.top + (fullRect.height * WINDOW_PX.y1) / 1117,
      bottom: fullRect.top + (fullRect.height * WINDOW_PX.y2) / 1117,
    };

    // 角色判定框：左右各縮 20%、上下各縮 10%（和飛機一致）
    const hitLeft = playerRect.left + playerRect.width * 0.2;
    const hitRight = playerRect.right - playerRect.width * 0.2;
    const hitTop = playerRect.top + playerRect.height * 0.1;
    const hitBottom = playerRect.bottom - playerRect.height * 0.1;

    if (
      hitRight > windowRect.left &&
      hitLeft < windowRect.right &&
      hitBottom > windowRect.top &&
      hitTop < windowRect.bottom
    ) {
      startEnding("碰到窗戶！");
      return;
    }
  }
}
// 【角色摔落動畫】
// lose.gif 是 1728×1117 的畫布，角色在畫布裡從最上面掉到最下面（約 1.5 秒），之後都是空白
// 所以不能塞進 .player 的小框，要用獨立的圖片，對齊角色目前的位置
const LOSE_BG_WIDTH = 1370; // 整張 GIF 畫布的顯示寬度，決定角色大小（越大角色越大）
const LOSE_CANVAS_W = 1728; // GIF 原始寬度
const LOSE_CHAR_CENTER_X = 633; // 角色在 GIF 畫布裡的水平中心
const LOSE_CHAR_START_CENTER_Y = 161; // 第一格角色在畫布裡的垂直中心
const LOSE_GIF_PLAY_MS = 1800; // 動畫播完後移除，避免 GIF 循環重播

function playLoseAnimation() {
  const scale = LOSE_BG_WIDTH / LOSE_CANVAS_W;

  // 角色目前在畫面上的位置
  const rect = player.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const loseImage = document.createElement("img");
  loseImage.src = "./img/lose.gif";
  loseImage.style.cssText =
    "position:fixed;max-width:none;height:auto;pointer-events:none;z-index:900;" +
    "width:" +
    LOSE_BG_WIDTH +
    "px;" +
    "left:" +
    (centerX - LOSE_CHAR_CENTER_X * scale) +
    "px;" +
    "top:" +
    (centerY - LOSE_CHAR_START_CENTER_Y * scale) +
    "px;";
  document.body.appendChild(loseImage);

  // 原本的角色整個隱藏，由摔落動畫接手
  player.style.backgroundImage = "none";
  player.style.visibility = "hidden";

  setTimeout(function () {
    loseImage.remove();
  }, LOSE_GIF_PLAY_MS);
}

// 【結尾畫面】「強者的殞落」文字 + replay 按鈕
// loseCaption.gif：目前總長 3.75 秒（125 幀 × 30ms），最後兩格幾乎是空的，
// 而且 GIF 設成無限循環：播到 3.75 秒會馬上跳回第一格（整行字又出現），
// 所以一定要在「跳回去之前」就移除，不然會閃一下（之前設 3800 就是這樣閃的）。
// 換 GIF 時，這個數字要改成「新 GIF 的總長 − 60」左右
const LOSE_CAPTION_REMOVE_MS = 3690; // 文字動畫播完、移除的時間（從文字開始播放算）
const REPLAY_EXTRA_DELAY_MS = 0; // 文字播完後，再等多久才出現 replay 按鈕（0 = 一播完就出現；想多停一下可以設 300～500）
const REPLAY_IMG_DEFAULT = "./img/reolay_hover.png"; // 平常的按鈕圖片
const REPLAY_IMG_ACTIVE = "./img/replay_active.png"; // 按下去時的按鈕圖片

function showLoseCaption(endingScreen) {
  const caption = document.createElement("img");
  caption.classList.add("lose-caption");

  // 等 GIF 的第一格解碼好再放進畫面，並從「真的開始播放」才計時移除，
  // 這樣計時和 GIF 動畫才對得上（GIF 很大，直接放進去的話，動畫會比計時晚開始）
  let started = false;
  function startCaption() {
    if (started) return;
    started = true;
    endingScreen.appendChild(caption);
    playSound("loose"); // 失敗文字開始播放的同時播音樂

    // 文字動畫播完就移除：要在 GIF 循環回第一格之前（避免整行字閃回來）
    // 移除的同時，replay 按鈕就出現
    setTimeout(function () {
      caption.remove();
      setTimeout(function () {
        showReplayButton(endingScreen);
      }, REPLAY_EXTRA_DELAY_MS);
    }, LOSE_CAPTION_REMOVE_MS);
  }
  caption.src = "./img/loseCaption.gif";
  if (caption.decode) {
    caption.decode().then(startCaption, startCaption);
  } else {
    startCaption();
  }
  setTimeout(startCaption, 800); // 保險：解碼太久也不要讓文字一直不出現
}

function showReplayButton(endingScreen) {
  const button = document.createElement("button");
  button.classList.add("replay-button");

  const buttonImage = document.createElement("img");
  buttonImage.src = REPLAY_IMG_DEFAULT;
  buttonImage.alt = "重新開始";
  button.appendChild(buttonImage);

  // 按下按鈕：換成 active 圖片（滑鼠懸浮的放大效果在 CSS 的 :hover）
  button.addEventListener("pointerdown", function () {
    buttonImage.src = REPLAY_IMG_ACTIVE;
  });

  // 放開、離開按鈕範圍：恢復原本圖片
  button.addEventListener("pointerup", function () {
    buttonImage.src = REPLAY_IMG_DEFAULT;
  });
  button.addEventListener("pointerleave", function () {
    buttonImage.src = REPLAY_IMG_DEFAULT;
  });

  button.addEventListener("pointerenter", function () {
    playSound("ui_hover");
  });

  // 點擊：重新開始遊戲（重新載入頁面，所有狀態都會回到最初）
  button.addEventListener("click", function () {
    playSound("ui_click");
    buttonImage.src = REPLAY_IMG_ACTIVE;
    setTimeout(function () {
      location.reload();
    }, 200);
  });

  endingScreen.appendChild(button);
  return button;
}

// =========================
// 登頂成功
// =========================
const WIN_JUMP_MS = 3300; // 在頂端跳躍的時間（he_jumpjump.gif 前 3.3 秒在跳，之後站著不動）
const WIN_JUMP_RAISE = 100; // 登頂跳躍時，角色往上抬高多少 px（越大跳得越高；0 ＝ 不抬高）
const WIN_TOLERANCE = 60; // 距離頂端還差多少 px 就算登頂（越大越早成功；每次點擊上升 100px）
let winStarted = false;

// 模擬角色站在建築中央一路往上爬，找出最高能到的高度
// （用和點擊上升相同的判斷，之後調整禁止區域或 BODY_RATIO，終點會自動跟著變）
function findTopClimbY() {
  let y = 0;
  const maxY = worldHeight - player.offsetHeight;
  while (y + 10 <= maxY) {
    const next = y + 10;
    const cx = getBuildingCenterX(next);
    if (cx === null) break;
    if (isBlockedByZones(cx, next)) break;
    if (!isPlayerInsideBuilding(cx, next, BODY_RATIO, false)) break;
    y = next;
  }
  return y;
}

// 角色成功登頂：鎖住遊戲，在頂端跳一下
function startWin() {
  if (winStarted || endingStarted) return;
  winStarted = true;
  stopTimer();
  saveCoinsToWallet();

  // 音效：停背景音樂、勝利音效、歡呼、跳躍彈簧聲
  stopBgm(0.3);
  playSound("win_fanfare");
  playSound("voice_win", { delay: 0.3 });
  playJumpBoings();

  // 沿用 endingStarted 鎖住遊戲：點擊、方向鍵、飛機與窗戶碰撞都會停止，
  // 也避免慶祝期間又被判輸
  endingStarted = true;
  movingLeft = false;
  movingRight = false;
  isClimbing = false;
  clearTimeout(climbingTimer1);
  clearTimeout(climbingTimer2);

  // 角色換成開場的跳跳造型，重新從第一格播放
  // （updatePlayerImage() 在 endingStarted 時會直接 return，所以這裡直接設定）
  player.classList.add("intro-playing");
  player.style.backgroundImage = "none";
  void player.offsetWidth;
  player.style.backgroundImage = 'url("./img/he_jumpjump.gif")';

  // 把角色往上抬高一點再跳（.player 有 bottom 的過渡動畫，所以會順順地升上去）
  player.style.bottom = playerY - cameraY + WIN_JUMP_RAISE + "px";

  console.log("登頂成功！");

  // 跳躍快結束時炸彩帶，跳完後白光過場，接成功結算畫面
  setTimeout(
    spawnWinConfetti,
    Math.max(0, WIN_JUMP_MS - SUCCESS_CONFETTI_LEAD_MS),
  );
  setTimeout(startSuccessTransition, WIN_JUMP_MS);
}

// =========================
// 登頂成功：過場（彩帶 → 白光 → 結算畫面）與結算數字
// =========================
// 流程：在頂端跳躍（結束前 0.9 秒先炸出彩帶）→ 畫面閃白光 → 白光最亮時換成結算畫面
//       → 白光退去 → 「EARN GOLD COINS」「USE TIME」出現時，數字從 0 跳到實際成績
//       → 數字跳完後出現 replay 按鈕
// 結算背景優先用 success.mp4（由 success.gif 轉成，體積小很多）；
// 找不到影片時自動改用 success.gif
const SUCCESS_VIDEO_SRC = "./img/success.mp4";
const SUCCESS_GIF_SRC = "./img/success.gif";
const SUCCESS_W = 1728; // 結算畫面的座標系（單位：GIF 像素）；下面所有位置都用這個座標
const SUCCESS_H = 1116;
const SUCCESS_LAYOUT = {
  fontSize: 40, // 數字大小，和畫面上的文字一樣大
  coinsX: 1300, // 金幣數字：左邊起點、垂直中心（在「EARN GOLD COINS :」右邊）
  coinsY: 486,
  timeX: 1088, // 秒數：左邊起點、垂直中心（在「USE TIME :」右邊）
  timeY: 616,
  replayX: 1206, // replay 按鈕中心（面板下方的空白處）
  replayY: 850,
  replayW: 320, // replay 按鈕寬度
};
const SUCCESS_COINS_AT = 1.25; // 影片第幾秒「EARN GOLD COINS」出現
const SUCCESS_TIME_AT = 1.65; // 影片第幾秒「USE TIME」出現
const SUCCESS_CONFETTI_LEAD_MS = 900; // 跳躍結束前多久開始炸彩帶
const SUCCESS_FLASH_IN_MS = 350; // 白光淡入
const SUCCESS_FLASH_OUT_MS = 650; // 白光退去
const SUCCESS_COUNT_MS = 1100; // 數字跳動時間

let successPreload = null; // 預先載入的影片（開場時開始下載，登頂時就不用等）
function preloadSuccessVideo() {
  if (successPreload) return;
  successPreload = document.createElement("video");
  successPreload.preload = "auto";
  successPreload.muted = true;
  successPreload.src = SUCCESS_VIDEO_SRC;
  successPreload.load();
}

// 彩帶：從角色身上往外炸開，再往下掉（全部用程式畫，描邊配合插畫風格）
function spawnWinConfetti() {
  playSound("confetti"); // 彩帶炸開的音效（沒有 confetti.mp3 就沒聲音）
  const rect = player.getBoundingClientRect();
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + rect.height * 0.35;

  const holder = document.createElement("div");
  holder.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:1400;overflow:hidden;";
  document.body.appendChild(holder);

  for (let i = 0; i < 44; i++) {
    const size = 8 + Math.random() * 8;
    const piece = document.createElement("div");
    const isDot = Math.random() < 0.4;
    const color =
      COIN_FX_COLORS[Math.floor(Math.random() * COIN_FX_COLORS.length)];
    piece.style.cssText =
      "position:absolute;box-sizing:border-box;left:" +
      (originX - size / 2) +
      "px;top:" +
      (originY - size / 2) +
      "px;" +
      "width:" +
      size +
      "px;height:" +
      (isDot ? size : size * 0.55) +
      "px;" +
      "background:" +
      color +
      ";border:" +
      COIN_FX_OUTLINE_WIDTH +
      "px solid " +
      COIN_FX_OUTLINE +
      ";" +
      "border-radius:" +
      (isDot ? "50%" : "2px") +
      ";";
    holder.appendChild(piece);

    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1; // 主要往上、往兩側
    const power = 180 + Math.random() * 320;
    const dx = Math.cos(angle) * power;
    const peak = Math.sin(angle) * power; // 負值＝往上
    const fall = 260 + Math.random() * 260;
    const spin = (Math.random() - 0.5) * 900;
    piece.animate(
      [
        { transform: "translate(0px, 0px) rotate(0deg)", opacity: 1 },
        {
          transform:
            "translate(" +
            dx * 0.7 +
            "px, " +
            peak +
            "px) rotate(" +
            spin * 0.5 +
            "deg)",
          opacity: 1,
          offset: 0.45,
        },
        {
          transform:
            "translate(" +
            dx +
            "px, " +
            (peak + fall) +
            "px) rotate(" +
            spin +
            "deg)",
          opacity: 0,
        },
      ],
      {
        duration: 1300 + Math.random() * 600,
        easing: "cubic-bezier(.2,.7,.4,1)",
        fill: "forwards",
      },
    );
  }
  setTimeout(function () {
    holder.remove();
  }, 2200);
}

// 白光過場：先閃白，白光最亮時換成結算畫面，再退去
function startSuccessTransition() {
  const flash = document.createElement("div");
  flash.style.cssText =
    "position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:1600;";
  document.body.appendChild(flash);

  const fadeIn = flash.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: SUCCESS_FLASH_IN_MS,
    easing: "ease-in",
    fill: "forwards",
  });
  fadeIn.onfinish = function () {
    const ready = showSuccessScreen();
    // 等影片能播了再退白光（最多等 1.5 秒），避免露出黑畫面
    ready.then(function () {
      const fadeOut = flash.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: SUCCESS_FLASH_OUT_MS,
        easing: "ease-out",
        fill: "forwards",
      });
      fadeOut.onfinish = function () {
        flash.remove();
      };
    });
  };
}

// 建立結算畫面；回傳一個 Promise，在背景可以播放時完成
function showSuccessScreen() {
  playResultBgm(); // 結算畫面出現，背景音樂開始
  const screen = document.createElement("div");
  screen.className = "success-screen";
  const stage = document.createElement("div");
  stage.className = "success-stage";
  screen.appendChild(stage);

  // 背景：優先用影片，失敗改用 GIF
  let media = document.createElement("video");
  media.className = "success-media";
  media.src = SUCCESS_VIDEO_SRC;
  media.muted = true;
  media.loop = true;
  media.autoplay = true;
  media.playsInline = true;
  media.preload = "auto";
  let usingGif = false;
  let gifStart = 0;

  const ready = new Promise(function (resolve) {
    media.addEventListener("canplay", resolve, { once: true });
    media.addEventListener(
      "error",
      function () {
        usingGif = true;
        const img = document.createElement("img");
        img.className = "success-media";
        img.onload = resolve;
        img.src = SUCCESS_GIF_SRC;
        gifStart = performance.now();
        media.replaceWith(img);
        media = img;
      },
      { once: true },
    );
    setTimeout(resolve, 1500);
  });
  stage.appendChild(media);
  if (media.play) media.play().catch(function () {});

  // 數字（一開始是隱藏的，對應的文字出現後才顯示）
  function makeValue(x, y) {
    const el = document.createElement("div");
    el.className = "success-value";
    el.style.left = (x / SUCCESS_W) * 100 + "%";
    el.style.top = (y / SUCCESS_H) * 100 + "%";
    el.style.fontSize = "calc(var(--u) * " + SUCCESS_LAYOUT.fontSize + ")";
    el.textContent = "0";
    stage.appendChild(el);
    return el;
  }
  const coinsEl = makeValue(SUCCESS_LAYOUT.coinsX, SUCCESS_LAYOUT.coinsY);
  const timeEl = makeValue(SUCCESS_LAYOUT.timeX, SUCCESS_LAYOUT.timeY);
  const coinsTotal = collectedCoins;
  const secondsTotal = elapsedMs / 1000;
  timeEl.textContent = "0.000 s";

  // 讓畫面等比例鋪滿視窗（和 GIF 的比例一樣），數字位置才會跟著文字走
  function layoutStage() {
    const scale = Math.max(
      window.innerWidth / SUCCESS_W,
      window.innerHeight / SUCCESS_H,
    );
    const w = SUCCESS_W * scale;
    const h = SUCCESS_H * scale;
    stage.style.width = w + "px";
    stage.style.height = h + "px";
    stage.style.left = (window.innerWidth - w) / 2 + "px";
    stage.style.top = (window.innerHeight - h) / 2 + "px";
    stage.style.setProperty("--u", scale + "px");
  }
  layoutStage();
  window.addEventListener("resize", layoutStage);
  document.body.appendChild(screen);

  // 目前背景播到第幾秒（影片用 currentTime；GIF 備援用計時，並對 9 秒取餘數）
  function mediaTime() {
    if (usingGif) return ((performance.now() - gifStart) / 1000) % 9;
    return media.currentTime || 0;
  }

  const coinsState = { startedAt: 0, done: false, shown: 0 };
  const timeState = { startedAt: 0, done: false, lastTick: 0 };
  let replayAdded = false;

  function tick() {
    if (!screen.isConnected) return;
    const t = mediaTime();
    const now = performance.now();

    // 金幣：文字出現後數字跳到實際數量（每多一枚「叮」一聲，音調一格格升高）
    const coinsVisible = t >= SUCCESS_COINS_AT;
    coinsEl.classList.toggle("show", coinsVisible);
    if (coinsVisible && !coinsState.startedAt) coinsState.startedAt = now;
    if (coinsState.startedAt && !coinsState.done) {
      const p = Math.min(1, (now - coinsState.startedAt) / SUCCESS_COUNT_MS);
      const value = Math.round(coinsTotal * (1 - Math.pow(1 - p, 3)));
      if (value !== coinsState.shown) {
        coinsState.shown = value;
        coinsEl.textContent = String(value);
        playSound("result_coin", {
          rate: Math.pow(2, Math.min(value, 9) / 12),
          volume: 0.8,
        });
      }
      if (p >= 1) coinsState.done = true;
    }

    // 秒數：同樣跳動，最後固定顯示到毫秒
    const timeVisible = t >= SUCCESS_TIME_AT;
    timeEl.classList.toggle("show", timeVisible);
    if (timeVisible && !timeState.startedAt) timeState.startedAt = now;
    if (timeState.startedAt && !timeState.done) {
      const p = Math.min(1, (now - timeState.startedAt) / SUCCESS_COUNT_MS);
      const value = secondsTotal * (1 - Math.pow(1 - p, 3));
      timeEl.textContent = value.toFixed(3) + " s";
      if (now - timeState.lastTick > 90) {
        timeState.lastTick = now;
        playSound("tick", { volume: 0.7 });
      }
      if (p >= 1) {
        timeState.done = true;
        timeEl.textContent = secondsTotal.toFixed(3) + " s";
        playSound("result_done"); // 數字全部跳完
      }
    }

    // 兩個數字都跳完後，稍等一下再出現 replay 按鈕
    if (coinsState.done && timeState.done && !replayAdded) {
      replayAdded = true;
      setTimeout(function () {
        const button = showReplayButton(stage);
        button.classList.add("success-replay");
        button.style.left = (SUCCESS_LAYOUT.replayX / SUCCESS_W) * 100 + "%";
        button.style.top = (SUCCESS_LAYOUT.replayY / SUCCESS_H) * 100 + "%";
        button.querySelector("img").style.width =
          "calc(var(--u) * " + SUCCESS_LAYOUT.replayW + ")";
      }, 500);
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  return ready;
}

// 【遊戲結束】觸發角色跌落
function startEnding(reason) {
  if (endingStarted) return;
  if ((debugInvincible || isStarActive()) && reason !== "時間到！") return; // 測試按鈕無敵、吃到無敵星星：撞到東西不會失敗（時間到還是會失敗）

  // 標記遊戲已經結束
  endingStarted = true;
  saveCoinsToWallet();

  // 停止角色移動
  movingLeft = false;
  movingRight = false;
  isClimbing = false;

  // 清除上升動畫計時器
  clearTimeout(climbingTimer1);
  clearTimeout(climbingTimer2);

  // 播放跌落 GIF（從角色目前的位置往下掉）
  playLoseAnimation();
  stopTimer();

  // 音效：停背景音樂；撞到東西有「咚」，時間到則是蜂鳴（在 updateTimer 播）
  stopBgm(0.3);
  if (reason !== "時間到！") {
    playSound("hit");
  }
  playSound("slide_whistle", { delay: 0.12 });
  playSound("voice_fall", { delay: 0.1 });

  // 1.5 秒後顯示 Game Over 畫面（黑色遮罩），接著播「強者的殞落」文字與 replay 按鈕
  setTimeout(function () {
    const endingScreen = document.querySelector("#ending-screen");
    endingScreen.classList.add("active");
    showLoseCaption(endingScreen);
    playSound("lose_gong"); // 「強者的殞落」的鑼聲
  }, 1500);

  console.log("角色跌落，遊戲結束！");
}

// 角色移動速度
const moveSpeed = 5;

// 記錄目前有沒有按住方向鍵
let movingLeft = false;
let movingRight = false;
// 角色目前是否正在播放上升動畫
let isClimbing = false;
// 角色是否正在被箭頭彈射（衝刺期間不能點擊爬樓、不能左右移動）
let isDashing = false;
// 爬樓時左右手輪流：每點一次換一邊（he_left.png = 左手上、he_right.png = 右手上）
let climbRightHand = false;
let climbBounce = null; // 目前的彈性動畫（連點時要先取消上一個）

// 爬樓的彈性動作：往上拉長 → 落下壓扁 → 回彈，身體順著出手的那邊微微歪一下
// 想調整手感：scale 的數字越大越誇張；CLIMB_BOUNCE_MS 越小越俐落
const CLIMB_BOUNCE_MS = 300;
function playClimbBounce() {
  const tilt = climbRightHand ? 1 : -1; // 傾斜角度（度）
  const base = "translateX(-50%)";
  if (climbBounce) climbBounce.cancel();
  climbBounce = player.animate(
    [
      { transform: base + " scale(1, 1) rotate(0deg)", offset: 0 },
      {
        transform: base + " scale(0.98, 1.03) rotate(" + tilt + "deg)",
        offset: 0.3,
      },
      {
        transform: base + " scale(1.02, 0.98) rotate(" + -tilt * 0.4 + "deg)",
        offset: 0.62,
      },
      { transform: base + " scale(0.995, 1.005) rotate(0deg)", offset: 0.82 },
      { transform: base + " scale(1, 1) rotate(0deg)", offset: 1 },
    ],
    { duration: CLIMB_BOUNCE_MS, easing: "ease-out" },
  );
}

// 上升動畫計時器
let climbingTimer1 = null;
let climbingTimer2 = null;
// 根據角色目前的動作切換圖片
function updatePlayerImage() {
  // 遊戲結束後角色由摔落動畫接手，不能再把角色圖換回來
  if (endingStarted) return;
  if (isIntroPlaying) {
    player.style.backgroundImage = 'url("./img/he_jumpjump.gif")';
    return;
  }
  // 被箭頭彈射時，上升、下降都用待機圖
  if (isDashing) {
    player.style.backgroundImage = 'url("./img/he_default.png")';
    return;
  }
  if (movingLeft) {
    player.style.backgroundImage = 'url("./img/he_left.png")';
  } else if (movingRight) {
    player.style.backgroundImage = 'url("./img/he_right.png")';
  } else if (isClimbing) {
    // 左手上、右手上輪流出現，看起來才像一手一手往上爬
    player.style.backgroundImage = climbRightHand
      ? 'url("./img/he_right.png")'
      : 'url("./img/he_left.png")';
  } else {
    player.style.backgroundImage = 'url("./img/he_default.png")';
  }
}

// 設定角色初始位置在畫面中央
player.style.left = playerX + "px";
updatePlayerImage();

// 釘住畫面：上、下方向鍵、空白鍵、PageUp/PageDown、Home/End 不會讓網頁捲動
// （不管遊戲在什麼狀態都擋，包含開場、失敗畫面；不會影響左右移動和點擊爬樓）
document.addEventListener(
  "keydown",
  function (event) {
    const blocked = [
      "ArrowUp",
      "ArrowDown",
      " ",
      "Spacebar",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ];
    if (blocked.indexOf(event.key) !== -1) event.preventDefault();
  },
  { passive: false },
);

// 按下鍵盤
document.addEventListener("keydown", function (event) {
  if (isIntroPlaying || endingStarted) return;
  if (event.key === "ArrowLeft") {
    movingLeft = true;
    event.preventDefault();
  }

  if (event.key === "ArrowRight") {
    movingRight = true;
    event.preventDefault();
  }

  updatePlayerImage();
});

// 放開鍵盤
document.addEventListener("keyup", function (event) {
  if (event.key === "ArrowLeft") {
    movingLeft = false;
  }

  if (event.key === "ArrowRight") {
    movingRight = false;
  }

  updatePlayerImage();
});

gameScreen.addEventListener("click", function () {
  if (isIntroPlaying || endingStarted || isDashing) return;
  // 第一次點擊：這一刻才開始倒數
  if (timerRunning && !timerBegan) {
    timerBegan = true;
    timerStartTime = performance.now();
  }
  // 【角色上升動畫】
  climbRightHand = !climbRightHand; // 換另一隻手
  clearTimeout(climbingTimer1);
  clearTimeout(climbingTimer2);

  // 第一格：回到待機姿勢
  isClimbing = false;
  updatePlayerImage();

  // 第二格：切換成上升姿勢
  climbingTimer1 = setTimeout(function () {
    isClimbing = true;
    updatePlayerImage();
  }, 100);

  // 第三格：回到待機姿勢
  climbingTimer2 = setTimeout(function () {
    isClimbing = false;
    updatePlayerImage();
  }, 250);
  // 累積角色上升的距離
  // 每次最多上升 climbSpeed，但碰到禁止區域就停住
  const targetY = Math.min(
    playerY + (isDevilActive() ? DEVIL_CLIMB_PX : climbSpeed), // 惡魔果實：一次只上升 DEVIL_CLIMB_PX
    worldHeight - player.offsetHeight,
  );
  const startY = playerY;
  let newY = playerY;
  while (newY < targetY) {
    const nextY = Math.min(newY + 10, targetY);
    if (isBlockedByZones(playerX, nextY)) break;
    // 上升時也依建築輪廓判斷，塔冠變窄的地方會自動擋住
    if (!isPlayerInsideBuilding(playerX, nextY, BODY_RATIO)) break;
    newY = nextY;
  }
  playerY = newY;
  if (newY > startY) {
    playClimbVoice(); // 真的有往上爬才出聲
    playClimbBounce(); // 彈性動作
  }

  // 計算角色在畫面中央時的底部位置
  const centerBottom = (gameScreen.clientHeight - player.offsetHeight) / 2;

  // 計算鏡頭需要移動的距離
  cameraY = Math.min(
    Math.max(0, playerY - centerBottom),
    worldHeight - gameScreen.clientHeight,
  );
  // 角色尚未到達中央時，正常向上移動
  // 到達中央後，角色維持在中央
  // 第二個窗戶事件（舞獅）：在飛機之前，只觸發一次
  if (playerY >= window2TriggerHeight && !window2Triggered) {
    window2Triggered = true;
    showWindow2();
  }
  // 飛機：高度會和別的事件（鳥、窗戶…）重疊時，showPlane() 回傳 false，之後每次爬都會再試
  checkEventLayoutOnce();
  if (playerY >= planeTriggerHeight && !planeTriggered) {
    planeTriggered = showPlane();
  }
  // 開窗戶事件：只觸發一次
  if (playerY >= windowTriggerHeight && !windowTriggered) {
    windowTriggered = true;
    showWindow();
  }
  // Alex：爬到「窗戶往上 5 次點擊」的高度才出現，只出現一次
  if (!alexTriggered && playerY >= getAlexBottom()) {
    alexTriggered = true;
    showAlex();
  }
  player.style.bottom = playerY - cameraY + "px";

  // 背景向下移動，呈現鏡頭向上跟隨的效果
  gameScreen.style.backgroundPositionY = `calc(100% + ${cameraY}px)`;

  // 金幣圖層跟隨鏡頭移動
  coinLayer.style.bottom = -cameraY + "px";
  // 飛機圖層跟隨鏡頭移動
  planeLayer.style.bottom = -cameraY + "px";
  // 箭頭圖層跟隨鏡頭移動
  arrowLayer.style.bottom = -cameraY + "px";

  // 登頂判定：放在最後，角色位置和鏡頭都更新完才開始跳
  if (playerY >= winY - WIN_TOLERANCE) {
    startWin();
  }
});

// =========================
// 遊戲倒數計時（正式開始後才倒數，時間到不論角色在哪裡都直接失敗）
// =========================
const URGENT_TIME_MS = 10000; // 剩下幾毫秒時，計時框變紅並震動
const TIME_LIMIT_MS = 60000; // 遊戲時間上限：60 秒（想改時間只要改這個數字）

const gameTimerElement = document.createElement("div");
gameTimerElement.classList.add("game-timer");
gameTimerElement.textContent = formatCountdown(TIME_LIMIT_MS);
gameTimerElement.style.display = "none"; // 開場結束才顯示
gameScreen.appendChild(gameTimerElement);

let timerStartTime = 0;
let timerRunning = false;
let timerBegan = false; // 玩家按下第一下滑鼠後，才真正開始倒數
let lastTickSecond = -1; // 最後一次播「滴」的秒數
let elapsedMs = 0; // 已經用掉的時間（停止後保留，結算畫面可以直接使用）
let remainingMs = TIME_LIMIT_MS; // 剩餘時間

// 毫秒 → 「時間：89.532」（算到毫秒）
function formatCountdown(ms) {
  return "時間：" + (Math.max(0, ms) / 1000).toFixed(3);
}

function startTimer() {
  if (timerRunning) return;
  timerBegan = false; // 先顯示滿時間，等第一次點擊才開始倒數
  timerStartTime = performance.now();
  elapsedMs = 0;
  remainingMs = TIME_LIMIT_MS;
  timerRunning = true;
  gameTimerElement.classList.remove("urgent", "stopped");
  gameTimerElement.textContent = formatCountdown(remainingMs);
  gameTimerElement.style.display = "block";
}

function stopTimer() {
  if (!timerRunning) return;
  elapsedMs = timerBegan
    ? Math.min(performance.now() - timerStartTime, TIME_LIMIT_MS)
    : 0;
  remainingMs = TIME_LIMIT_MS - elapsedMs;
  timerRunning = false;
  gameTimerElement.classList.add("stopped"); // 計時結束後停止震動
  gameTimerElement.textContent = formatCountdown(remainingMs);
  console.log(
    "用掉的時間：",
    (elapsedMs / 1000).toFixed(3),
    "秒，剩餘：",
    (remainingMs / 1000).toFixed(3),
    "秒",
  );
}

// 每個 frame 更新畫面上的時間；歸零就失敗
function updateTimer() {
  if (!timerRunning) return;
  if (!timerBegan) return; // 還沒點第一下，時間不動

  const remaining = TIME_LIMIT_MS - (performance.now() - timerStartTime);

  if (remaining <= 0) {
    stopTimer();
    playSound("buzzer");
    startEnding("時間到！");
    return;
  }

  // 最後 10 秒：每過一秒「滴」一聲，越接近 0 音調越高
  const secondsLeft = Math.ceil(remaining / 1000);
  if (remaining <= 10000 && secondsLeft !== lastTickSecond) {
    lastTickSecond = secondsLeft;
    playSound("tick", { rate: 1 + (10 - secondsLeft) * 0.03 });
  }

  gameTimerElement.textContent = formatCountdown(remaining);

  // 最後 10 秒：框變紅色並微微震動（樣式在 CSS 的 .game-timer.urgent）
  gameTimerElement.classList.toggle("urgent", remaining <= URGENT_TIME_MS);
}

// =========================
// 【箭頭事件】三個會動的箭頭
// =========================
// 每一局共 3 個箭頭，高度和左右位置每次打開遊戲都是隨機的：
//   · 兩個「衝撞箭頭」（一個往上、一個往下的圖）：平常在原地輕輕漂浮；角色一進入它的偵測範圍，
//     它先蓄力一下（轉向對準角色、往後縮一點），然後突然朝角色的位置爆衝過去，
//     衝完慢慢飄回原位，休息一下又可以再衝
//   · 一個「畫圓箭頭」（每局隨機用往上或往下的圖）：角色進入偵測範圍時，沿著一個圓繞兩圈
//     （箭頭尖端跟著圓的方向轉），繞完回到原位
// 三個箭頭都只在 101 的輪廓裡面（角色能移動的範圍）活動，而且各自有一塊活動範圍，
// 範圍會登記進「突發事件互不干擾規則」，所以不會和窗戶、飛機、鳥重疊。
//
// 角色碰到任何一個箭頭：往上箭頭把角色往上彈、往下箭頭往下彈（衝刺時用 he_default.png），
// 衝刺途中撞到飛機、窗戶、鳥…任何東西，都算失敗（lose.gif）。
const ARROW_TYPES = {
  up: {
    src: "./img/arrow_up.png",
    direction: 1,
    distance: 1200,
    sound: "arrow_up",
  },
  down: {
    src: "./img/arrow_down.png",
    direction: -1,
    distance: 1000,
    sound: "arrow_down",
  },
};
// 三個箭頭的動作。kind 填 null = 每局隨機用往上或往下的圖
const ARROW_SPECS = [
  { kind: "up", mode: "charge" },
  { kind: "down", mode: "charge" },
  { kind: null, mode: "circle" },
];
const ARROW_ASPECT = 438 / 789; // 箭頭圖片的 寬 / 高（換圖時如果比例不同，改這裡）
const ARROW_HEIGHT_RATIO = 0.7; // 箭頭高度 = 角色高度 × 這個數字（想再大一點就加大）
const ARROW_HIT_SHRINK = 0.15; // 判定比箭頭圖片四周各縮多少（0.15 = 縮 15%）
const ARROW_DETECT_HALF = 260; // 偵測範圍：角色的高度在箭頭上下各這麼多 px 之內，箭頭就會發現角色
const ARROW_BOB_PX = 6; // 平常漂浮的幅度（px）
// 衝撞箭頭
const ARROW_WINDUP_MS = 450; // 蓄力時間（轉向對準角色、往後縮）
const ARROW_PULLBACK_PX = 26; // 蓄力時往後縮多少
const ARROW_OVERSHOOT = 140; // 衝過角色位置再多衝多遠
const ARROW_CHARGE_AVG_SPEED = 1500; // 爆衝的平均速度（px/秒）；越大越快
const ARROW_CHARGE_MIN_MS = 300;
const ARROW_CHARGE_MAX_MS = 800;
const ARROW_RECOVER_WAIT_MS = 400; // 衝完停多久才飄回去
const ARROW_RETURN_MS = 1100; // 飄回原位花多久
const ARROW_COOLDOWN_MS = 1500; // 回到原位後，多久之後才能再偵測
// 畫圓箭頭
const ARROW_CIRCLE_RADIUS = 170; // 圓的半徑（px）；放不下時會自動縮小
const ARROW_CIRCLE_LAPS = 2; // 繞幾圈
const ARROW_CIRCLE_LAP_MS = 1300; // 每圈花多久
const ARROW_CIRCLE_WINDUP_MS = 350; // 開始繞圈前的蓄力
// 其他
const ARROW_STEP_PX = 20; // 箭頭移動時每走這麼多 px 就檢查一次有沒有碰到角色
const ARROW_DASH_MS = 800; // 角色被彈射時，衝刺花多久（毫秒）：越小越快
const ARROW_DASH_STEP_PX = 20; // 角色衝刺時每移動這麼多 px 就檢查一次碰撞（越小越不會穿過東西）
const ARROW_MIN_Y = 1200; // 箭頭最低出現高度（讓往下衝有空間）
const ARROW_TOP_GAP = 400; // 箭頭的活動範圍離登頂高度至少留多遠
const ARROW_WALL_HIT_LOSES = false; // 角色衝刺時撞到建築邊緣：false = 停下來，true = 直接失敗

["up", "down"].forEach(function (kind) {
  new Image().src = ARROW_TYPES[kind].src; // 預先載入
});

// 箭頭圖層：放在角色後面（角色碰到箭頭時，角色會在箭頭前面）
const ARROW_LAYER_TRANSITION = "bottom 0.22s ease-out";
const arrowLayer = document.createElement("div");
arrowLayer.style.cssText =
  "position:absolute;left:0;bottom:0;width:100%;pointer-events:none;" +
  "transition:" +
  ARROW_LAYER_TRANSITION +
  ";height:" +
  worldHeight +
  "px;";
(player.parentNode || gameScreen).insertBefore(arrowLayer, player);

const arrows = [];
let arrowsPlaced = false;
let arrowSerial = 0;
let arrowPrevY = 0; // 上一個 frame 角色的高度（用來檢查「兩個 frame 之間」有沒有穿過箭頭）
let arrowLastTime = 0;
let dash = null; // 目前角色的衝刺：{ kind, startY, targetY, startTime }

// ---------- 小工具 ----------
function easeOutQuad(t) {
  return 1 - (1 - t) * (1 - t);
}
function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// 箭頭中心放在 (x, y) 時，是不是還在 101 的輪廓裡（和角色能待的範圍同一套判定）
function arrowInside(x, y) {
  return isPlayerInsideBuilding(x, y - player.offsetHeight / 2, BODY_RATIO);
}

// 替飛機（3000px 附近）先留一段空地，箭頭放置時不要佔用，不然飛機可能一直找不到位置
function getPlaneCorridor() {
  return [planeTriggerHeight - 500, planeTriggerHeight + 900];
}

// 衝撞箭頭的左右位置：中心高度附近（上、中、下）都在輪廓裡
function pickChargeX(cy) {
  const screenW = gameScreen.clientWidth;
  for (let tries = 0; tries < 60; tries++) {
    const x = 100 + Math.random() * (screenW - 200);
    if (
      arrowInside(x, cy) &&
      arrowInside(x, cy - 150) &&
      arrowInside(x, cy + 150)
    ) {
      return x;
    }
  }
  const centerX = getBuildingCenterX(cy - player.offsetHeight / 2);
  return centerX === null ? screenW / 2 : centerX;
}

// 畫圓箭頭：找一個整個圓都在輪廓裡的位置；圓太大放不下就縮小半徑
// 回傳圓心 (cx, cy) 和半徑 R；箭頭從圓的最左邊開始繞
function pickCircle(cy) {
  const screenW = gameScreen.clientWidth;
  for (let R = ARROW_CIRCLE_RADIUS; R >= 60; R -= 20) {
    for (let tries = 0; tries < 40; tries++) {
      const cx = R + 60 + Math.random() * (screenW - 2 * R - 120);
      let ok = arrowInside(cx, cy);
      for (let k = 0; ok && k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        ok = arrowInside(cx + R * Math.cos(a), cy + R * Math.sin(a));
      }
      if (ok) return { cx: cx, cy: cy, R: R };
    }
  }
  const centerX = getBuildingCenterX(cy - player.offsetHeight / 2);
  return { cx: centerX === null ? screenW / 2 : centerX, cy: cy, R: 60 };
}

// 這一局的箭頭：把「第一個箭頭高度 ~ 登頂前」切成 3 段，每個箭頭放在自己那一段裡的隨機高度
function placeArrowsOnce() {
  if (!buildingPixels || !isFinite(winY)) return false; // 101 輪廓還沒讀完，下個 frame 再試

  const h = player.offsetHeight * ARROW_HEIGHT_RATIO;
  const w = h * ARROW_ASPECT;

  // 先替飛機留一段空地（放完箭頭就釋放）
  const corridor = getPlaneCorridor();
  claimEventBand("plane-reserve", "plane", corridor[0], corridor[1]);

  // 三個動作的先後順序每局隨機
  const specs = ARROW_SPECS.slice();
  for (let i = specs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = specs[i];
    specs[i] = specs[j];
    specs[j] = tmp;
  }

  const minY = ARROW_MIN_Y;
  const maxY = Math.max(minY + 900, winY - ARROW_TOP_GAP);
  const segment = (maxY - minY) / specs.length;

  specs.forEach(function (spec, i) {
    const kind = spec.kind || (Math.random() < 0.5 ? "up" : "down");
    const isCircle = spec.mode === "circle";
    // 這個箭頭活動時，中心點最多離開原位多遠（上下方向）
    const reach = isCircle ? ARROW_CIRCLE_RADIUS : ARROW_DETECT_HALF;
    const bandHalf = reach + h / 2 + 30;

    let cy = null;
    const ranges = [
      [minY + segment * i + bandHalf, minY + segment * (i + 1) - bandHalf],
      [minY + bandHalf, maxY - bandHalf],
    ];
    for (let r = 0; r < ranges.length && cy === null; r++) {
      const lo = ranges[r][0];
      const hi = Math.max(lo, ranges[r][1]);
      for (let tries = 0; tries < 60; tries++) {
        const candidate = lo + Math.random() * (hi - lo);
        if (
          isEventBandFree("arrow", candidate - bandHalf, candidate + bandHalf)
        ) {
          cy = candidate;
          break;
        }
      }
    }
    if (cy === null) {
      console.warn(
        "找不到不會和其他事件重疊的位置，這個箭頭略過：",
        spec.mode,
        kind,
      );
      return;
    }

    const arrow = {
      id: "arrow-" + ++arrowSerial,
      kind: kind,
      mode: spec.mode,
      w: w,
      h: h,
      el: null,
      used: false,
      lock: false,
      home: null,
      x: 0,
      y: 0,
      angle: 0, // 目前轉的角度（CSS 順時針為正）
      scale: 1,
      state: "idle",
      stateAt: performance.now(),
      cooldownUntil: 0,
      bobPhase: Math.random() * Math.PI * 2,
      dir: { x: 0, y: 1 },
      circle: null,
    };

    if (isCircle) {
      const c = pickCircle(cy);
      arrow.circle = { cx: c.cx, cy: c.cy, R: c.R, phi0: Math.PI };
      arrow.home = { x: c.cx - c.R, y: c.cy }; // 從圓的最左邊開始繞
    } else {
      arrow.home = { x: pickChargeX(cy), y: cy };
    }
    arrow.x = arrow.home.x;
    arrow.y = arrow.home.y;

    const el = document.createElement("img");
    el.src = ARROW_TYPES[kind].src;
    el.className = "arrow-event";
    el.draggable = false;
    el.style.cssText =
      "position:absolute;left:0;bottom:0;max-width:none;pointer-events:none;user-select:none;will-change:transform;" +
      "transform-origin:50% 50%;height:" +
      h +
      "px;width:auto;";
    arrowLayer.appendChild(el);
    arrow.el = el;
    renderArrow(arrow);

    arrows.push(arrow);
    claimEventBand(arrow.id, "arrow", cy - bandHalf, cy + bandHalf); // 佔用活動範圍，飛機和鳥會避開
  });

  releaseEventBand("plane-reserve");

  console.log(
    "這一局的箭頭：",
    arrows
      .map(function (a) {
        return (
          (a.mode === "circle" ? "畫圓" : "衝撞") +
          (a.kind === "up" ? "（往上圖）" : "（往下圖）") +
          "@" +
          Math.round(a.home.y) +
          "px"
        );
      })
      .join("、"),
  );
  return true;
}

// 放不滿 3 個（位置被擠到放不下）就整組清掉重抽，最多 40 次
function placeArrows() {
  for (let attempt = 0; attempt < 40; attempt++) {
    const ok = placeArrowsOnce();
    if (!ok) return false;
    if (arrows.length === ARROW_SPECS.length) return true;
    arrows.forEach(function (a) {
      a.el.remove();
      releaseEventBand(a.id);
    });
    arrows.length = 0;
  }
  console.warn("箭頭重抽 40 次仍放不滿，改用目前能放的");
  placeArrowsOnce();
  return true;
}

// ---------- 箭頭的畫面 ----------
function arrowTransform(arrow, scaleMul) {
  return (
    "translate(" +
    arrow.x +
    "px," +
    -(arrow.y - arrow.h / 2) +
    "px) translateX(-50%) rotate(" +
    arrow.angle +
    "deg) scale(" +
    arrow.scale * (scaleMul || 1) +
    ")"
  );
}
function renderArrow(arrow) {
  arrow.el.style.transform = arrowTransform(arrow); // 位置也包含在 transform 裡
}

// 讓箭頭尖端慢慢轉向「dir」這個方向（世界座標，y 向上）。rate 越大轉得越快
function aimArrow(arrow, dir, dt, rate) {
  let target = (Math.atan2(dir.x, dir.y) * 180) / Math.PI; // 往上的圖：尖端朝上，順時針轉 target 度會指向 dir
  if (arrow.kind === "down") target += 180; // 往下的圖：尖端朝下
  turnArrowTo(arrow, target, dt, rate);
}
function turnArrowTo(arrow, target, dt, rate) {
  let diff = ((((target - arrow.angle) % 360) + 540) % 360) - 180; // 走最短的轉法
  arrow.angle += diff * Math.min(1, dt * rate);
}

// ---------- 碰撞 ----------
// 箭頭用 3 個圓沿著身體排開（箭頭會轉，所以不用方框）
// 角色（從 fromY 到 toY 這段路上）有沒有碰到這個箭頭
function arrowTouchesPlayer(arrow, fromY, toY) {
  const hitHalfWidth = player.offsetWidth * playerScale * 0.3;
  const pLeft = playerX - hitHalfWidth;
  const pRight = playerX + hitHalfWidth;
  const pBottom = Math.min(fromY, toY);
  const pTop = Math.max(fromY, toY) + player.offsetHeight * playerScale * 0.9;

  // 箭頭身體方向（世界座標，y 向上）：往上的圖尖端 (sinθ, cosθ)；往下的圖相反。身體是對稱的，用哪個方向都一樣
  const rad = (arrow.angle * Math.PI) / 180;
  const ax = Math.sin(rad);
  const ay = Math.cos(rad);
  const radius = arrow.w * 0.5 * (1 - ARROW_HIT_SHRINK);

  for (let k = -1; k <= 1; k++) {
    const cx = arrow.x + ax * arrow.h * 0.3 * k;
    const cy = arrow.y + ay * arrow.h * 0.3 * k;
    const nearX = Math.max(pLeft, Math.min(cx, pRight));
    const nearY = Math.max(pBottom, Math.min(cy, pTop));
    const dx = cx - nearX;
    const dy = cy - nearY;
    if (dx * dx + dy * dy < radius * radius) return true;
  }
  return false;
}

// 檢查箭頭有沒有碰到角色；碰到就觸發彈射。回傳 true = 角色被彈射了
function arrowCheckTouch(arrow) {
  const touching = arrowTouchesPlayer(arrow, arrowPrevY, playerY);
  if (arrow.lock) {
    if (!touching) arrow.lock = false;
    return false;
  }
  if (touching) {
    startDash(arrow);
    return isDashing;
  }
  return false;
}

// 鏡頭、角色、各圖層一起更新到 playerY（衝刺時使用，點擊爬樓有自己的一份）
function syncCameraToPlayer() {
  const centerBottom = (gameScreen.clientHeight - player.offsetHeight) / 2;
  cameraY = Math.min(
    Math.max(0, playerY - centerBottom),
    worldHeight - gameScreen.clientHeight,
  );
  player.style.bottom = playerY - cameraY + "px";
  gameScreen.style.backgroundPositionY = `calc(100% + ${cameraY}px)`;
  coinLayer.style.bottom = -cameraY + "px";
  planeLayer.style.bottom = -cameraY + "px";
  arrowLayer.style.bottom = -cameraY + "px";
}

// 衝刺時，角色、鏡頭、圖層的「滑順移動」要關掉，位置才會跟碰撞判定一致
function setDashTransitions(off) {
  const value = off ? "none" : "";
  player.style.transition = value;
  gameScreen.style.transition = value;
  coinLayer.style.transition = value;
  planeLayer.style.transition = value;
  arrowLayer.style.transition = off ? "none" : ARROW_LAYER_TRANSITION;
}

function startDash(arrow) {
  const spec = ARROW_TYPES[arrow.kind];

  let targetY = playerY + spec.direction * spec.distance;
  if (spec.direction > 0) {
    // 往上衝不能衝過終點（終點由爬樓或登頂跳躍處理）
    targetY = Math.min(
      targetY,
      winY - WIN_TOLERANCE - 40,
      worldHeight - player.offsetHeight,
    );
  } else {
    targetY = Math.max(0, targetY);
  }
  if (Math.abs(targetY - playerY) < 20) return; // 沒有空間可以衝，箭頭先留著

  // 箭頭被用掉：放大淡出，並釋放它佔用的高度
  arrow.used = true;
  releaseEventBand(arrow.id);
  const burst = arrow.el.animate(
    [
      { transform: arrowTransform(arrow, 1), opacity: 1 },
      { transform: arrowTransform(arrow, 1.5), opacity: 0 },
    ],
    { duration: 300, easing: "ease-out", fill: "forwards" },
  );
  burst.onfinish = function () {
    arrow.el.remove();
  };

  // 取消爬樓動作，進入衝刺
  clearTimeout(climbingTimer1);
  clearTimeout(climbingTimer2);
  isClimbing = false;
  isDashing = true;
  setDashTransitions(true);
  updatePlayerImage(); // 衝刺時用 he_default.png

  // 身體順著衝刺方向稍微拉長一下（幅度很小，不會晃）
  if (climbBounce) climbBounce.cancel();
  climbBounce = player.animate(
    [
      { transform: "translateX(-50%) scale(1, 1)", offset: 0 },
      { transform: "translateX(-50%) scale(0.93, 1.12)", offset: 0.2 },
      { transform: "translateX(-50%) scale(0.97, 1.06)", offset: 0.8 },
      { transform: "translateX(-50%) scale(1, 1)", offset: 1 },
    ],
    { duration: ARROW_DASH_MS, easing: "ease-out" },
  );

  playSound("boing");
  playSound(spec.sound);

  dash = {
    kind: arrow.kind,
    startY: playerY,
    targetY: targetY,
    startTime: performance.now(),
  };
}

function finishDash() {
  dash = null;
  isDashing = false;
  setDashTransitions(false);
  updatePlayerImage();
  // 降落時如果剛好站在另一個箭頭上，要先離開它再碰才會觸發（避免連續彈射）
  arrows.forEach(function (arrow) {
    if (!arrow.used) arrow.lock = arrowTouchesPlayer(arrow, playerY, playerY);
  });
  arrowPrevY = playerY;
}

// 每個 frame 推進衝刺：先快後慢，分成很多小段移動，每一小段都檢查有沒有撞到東西
function updateDash(now) {
  if (endingStarted || winStarted) {
    finishDash();
    return;
  }

  const t = Math.min(1, (now - dash.startTime) / ARROW_DASH_MS);
  const eased = 1 - Math.pow(1 - t, 3);
  const goalY = dash.startY + (dash.targetY - dash.startY) * eased;

  const baseY = playerY;
  const distance = goalY - baseY;
  const steps = Math.max(1, Math.ceil(Math.abs(distance) / ARROW_DASH_STEP_PX));

  for (let i = 1; i <= steps; i++) {
    const nextY = baseY + (distance * i) / steps;

    // 撞到建築邊緣或禁止區域：停下來（或直接失敗）
    if (
      !isPlayerInsideBuilding(playerX, nextY, BODY_RATIO) ||
      isBlockedByZones(playerX, nextY)
    ) {
      if (ARROW_WALL_HIT_LOSES) startEnding("撞到牆壁！");
      finishDash();
      return;
    }

    playerY = nextY;
    syncCameraToPlayer();
    checkCoinCollision();
    checkEventCollision(); // 撞到飛機、窗戶、鳥 → startEnding()
    if (endingStarted) {
      finishDash();
      return;
    }
  }

  if (t >= 1) finishDash();
}

// 讓一個箭頭開始爆衝：鎖定「這一刻」角色的位置，衝過去再多衝一點（但不離開自己的活動範圍）
function beginArrowCharge(arrow, now, targetX, targetY) {
  const dx = targetX - arrow.x;
  const dy = targetY - arrow.y;
  const d = Math.hypot(dx, dy) || 1;
  arrow.dir = { x: dx / d, y: dy / d };
  arrow.from = { x: arrow.x, y: arrow.y };

  let dist = d + ARROW_OVERSHOOT;
  // 上下不要衝出自己的活動範圍（才不會跑去撞到別的事件）
  if (arrow.dir.y > 0.01) {
    dist = Math.min(
      dist,
      (arrow.home.y + ARROW_DETECT_HALF - arrow.y) / arrow.dir.y,
    );
  } else if (arrow.dir.y < -0.01) {
    dist = Math.min(
      dist,
      (arrow.home.y - ARROW_DETECT_HALF - arrow.y) / arrow.dir.y,
    );
  }
  arrow.chargeDist = Math.max(60, dist);
  arrow.chargeMs = Math.max(
    ARROW_CHARGE_MIN_MS,
    Math.min(
      ARROW_CHARGE_MAX_MS,
      (arrow.chargeDist / ARROW_CHARGE_AVG_SPEED) * 1000,
    ),
  );
  arrow.state = "charge";
  arrow.stateAt = now;
  playSound("whoosh");
}

function endArrowCharge(arrow, now) {
  arrow.state = "recover";
  arrow.stateAt = now;
  arrow.recoverFrom = { x: arrow.x, y: arrow.y };
}

// 推進一個箭頭一個 frame。回傳 true = 這個 frame 角色被箭頭彈射了
function stepArrow(arrow, now, dt) {
  const px = playerX;
  const py = playerY + player.offsetHeight * 0.5;
  const age = now - arrow.stateAt;

  if (arrow.state === "idle") {
    // 平常：在原地輕輕上下漂浮，發現角色就開始蓄力
    const bob =
      Math.sin((now / 1400) * Math.PI * 2 + arrow.bobPhase) * ARROW_BOB_PX;
    arrow.x = arrow.home.x;
    arrow.y = arrow.home.y + bob;
    turnArrowTo(arrow, 0, dt, 6);
    arrow.scale += (1 - arrow.scale) * Math.min(1, dt * 8);
    if (
      now >= arrow.cooldownUntil &&
      Math.abs(py - arrow.home.y) <= ARROW_DETECT_HALF
    ) {
      arrow.state = "windup";
      arrow.stateAt = now;
      arrow.windupFrom = { x: arrow.x, y: arrow.y };
      playSound("bird_warning"); // 提示音（沒有專屬檔就用 tick）
    }
  } else if (arrow.state === "windup") {
    const total =
      arrow.mode === "charge" ? ARROW_WINDUP_MS : ARROW_CIRCLE_WINDUP_MS;
    const u = Math.min(1, age / total);
    arrow.scale = 1 + 0.12 * easeOutQuad(u); // 蓄力時微微變大
    if (arrow.mode === "charge") {
      // 轉向對準角色，並往後縮一點
      const dx = px - arrow.x;
      const dy = py - arrow.y;
      const d = Math.hypot(dx, dy) || 1;
      arrow.dir = { x: dx / d, y: dy / d };
      aimArrow(arrow, arrow.dir, dt, 14);
      const pull = ARROW_PULLBACK_PX * easeOutQuad(u);
      arrow.x = arrow.windupFrom.x - arrow.dir.x * pull;
      arrow.y = arrow.windupFrom.y - arrow.dir.y * pull;
    }
    if (u >= 1) {
      if (arrow.mode === "charge") {
        beginArrowCharge(arrow, now, px, py);
      } else {
        arrow.state = "circle";
        arrow.stateAt = now;
        playSound("whoosh");
      }
    }
  } else if (arrow.state === "charge") {
    // 爆衝：一開始最快，慢慢減速；每走一小段都檢查有沒有碰到角色、有沒有衝出輪廓
    const u = Math.min(1, age / arrow.chargeMs);
    const e = easeOutQuad(u);
    const tx = arrow.from.x + arrow.dir.x * arrow.chargeDist * e;
    const ty = arrow.from.y + arrow.dir.y * arrow.chargeDist * e;
    aimArrow(arrow, arrow.dir, dt, 30);

    const sx = arrow.x;
    const sy = arrow.y;
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(tx - sx, ty - sy) / ARROW_STEP_PX),
    );
    let blocked = false;
    for (let i = 1; i <= steps; i++) {
      const nx = sx + ((tx - sx) * i) / steps;
      const ny = sy + ((ty - sy) * i) / steps;
      if (!arrowInside(nx, ny)) {
        blocked = true; // 碰到建築邊緣就停下來
        break;
      }
      arrow.x = nx;
      arrow.y = ny;
      renderArrow(arrow);
      if (arrowCheckTouch(arrow)) return true;
    }
    if (blocked || u >= 1) endArrowCharge(arrow, now);
  } else if (arrow.state === "recover") {
    // 衝完：停一下，再慢慢飄回原位，轉回直立
    if (age >= ARROW_RECOVER_WAIT_MS) {
      const u = Math.min(1, (age - ARROW_RECOVER_WAIT_MS) / ARROW_RETURN_MS);
      const e = easeInOutQuad(u);
      arrow.x = arrow.recoverFrom.x + (arrow.home.x - arrow.recoverFrom.x) * e;
      arrow.y = arrow.recoverFrom.y + (arrow.home.y - arrow.recoverFrom.y) * e;
      turnArrowTo(arrow, 0, dt, 4);
      arrow.scale += (1 - arrow.scale) * Math.min(1, dt * 6);
      if (u >= 1) {
        arrow.state = "idle";
        arrow.stateAt = now;
        arrow.cooldownUntil = now + ARROW_COOLDOWN_MS;
      }
    }
  } else if (arrow.state === "circle") {
    // 畫圓：繞 ARROW_CIRCLE_LAPS 圈，箭頭尖端跟著圓的方向轉（逆時針）
    const c = arrow.circle;
    const total = ARROW_CIRCLE_LAPS * ARROW_CIRCLE_LAP_MS;
    const u = Math.min(1, age / total);
    const phi = c.phi0 + Math.PI * 2 * ARROW_CIRCLE_LAPS * easeInOutQuad(u);
    const tx = c.cx + c.R * Math.cos(phi);
    const ty = c.cy + c.R * Math.sin(phi);
    aimArrow(arrow, { x: -Math.sin(phi), y: Math.cos(phi) }, dt, 20);

    const sx = arrow.x;
    const sy = arrow.y;
    const steps = Math.max(
      1,
      Math.ceil(Math.hypot(tx - sx, ty - sy) / ARROW_STEP_PX),
    );
    for (let i = 1; i <= steps; i++) {
      arrow.x = sx + ((tx - sx) * i) / steps;
      arrow.y = sy + ((ty - sy) * i) / steps;
      renderArrow(arrow);
      if (arrowCheckTouch(arrow)) return true;
    }
    if (u >= 1) {
      arrow.state = "idle";
      arrow.stateAt = now;
      arrow.cooldownUntil = now + ARROW_COOLDOWN_MS;
    }
  }

  // 平常、蓄力、飄回去的時候，角色碰到箭頭也算
  if (arrow.state !== "charge" && arrow.state !== "circle") {
    renderArrow(arrow);
    if (arrowCheckTouch(arrow)) return true;
  }
  return false;
}

// 每個 frame 呼叫：安排箭頭出現、推進每個箭頭的動作、推進角色的衝刺
function updateArrows() {
  const now = performance.now();

  if (dash) {
    updateDash(now);
    return;
  }
  if (!timerRunning || endingStarted || winStarted || isIntroPlaying) {
    arrowPrevY = playerY;
    return;
  }

  if (!arrowsPlaced) arrowsPlaced = placeArrows();

  const dt = arrowLastTime
    ? Math.min(0.05, (now - arrowLastTime) / 1000)
    : 0.016;
  arrowLastTime = now;

  for (let i = 0; i < arrows.length; i++) {
    const arrow = arrows[i];
    if (arrow.used) continue;
    if (stepArrow(arrow, now, dt)) break; // 角色被彈射了，這個 frame 到此為止
  }
  arrowPrevY = playerY;
}

// =========================
// 【突發事件：兩種果實】（素材還沒好之前先用 100×100 的方塊代替；把圖片放進 img/ 就會自動換上）
// =========================
// 每局各出現一顆，高度、左右位置每局隨機，遵守「突發事件互不干擾規則」
// （各自一個 kind，不會和窗戶、飛機、鳥、箭頭、另一顆果實重疊）。
//   · fruit01.png 無敵星星：吃到後 STAR_DURATION_MS 毫秒內無敵，碰到飛機、窗戶、鳥、Alex 都不會失敗
//     （箭頭照常彈射、時間到仍然失敗）。角色金黃色發光 + 星星繞圈，最後 STAR_WARN_MS 毫秒一閃一閃
//   · fruit03.png 磁鐵果實：吃到後 MAGNET_DURATION_MS 毫秒內，角色周圍 MAGNET_RADIUS px 內的金幣會被吸過來。
//     角色身邊有一圈圈往內縮的手繪光環和被吸進來的小亮點，最後也會一閃一閃
//   · fruit02.png 惡魔果實：吃到後 DEVIL_DURATION_MS 毫秒內，左右移動變慢、每次點擊只上升 DEVIL_CLIMB_PX、
//     人物縮小（判定範圍也跟著縮小）。角色紫色發光 + 紫色星星反向繞圈，最後也會一閃一閃
const FRUIT_SIZE = 100; // 果實大小（px）
// 每顆果實各自出現在哪個高度範圍（minY ~ maxY，單位 px，指果實底部離地的高度）
const FRUIT_DEFS = [
  {
    id: "fruit01",
    kind: "fruit",
    src: "./img/fruit01.png",
    color: "#ffd34d",
    onTake: takeStarFruit,
    minY: 4000,
    maxY: 5000,
  },
  {
    id: "fruit02",
    kind: "fruit2",
    src: "./img/fruit02.png",
    color: "#9b59b6",
    onTake: takeDevilFruit,
    minY: 4000,
    maxY: 5000,
  },
  {
    id: "fruit03",
    kind: "fruit3",
    src: "./img/fruit03.png",
    color: "#3f4a99",
    onTake: takeMagnetFruit,
    fixedY: 500,
    centerX: true,
  }, // 磁鐵：固定在 500px 高、畫面正中央
];

// 無敵星星
const STAR_DURATION_MS = 10000; // 無敵時間：10 秒
const STAR_WARN_MS = 3000; // 最後幾毫秒開始一閃一閃
const STAR_BLINK_MS = 150; // 一閃一閃的速度（越小越快）
const STAR_ORBIT_COUNT = 5; // 繞著角色轉的星星數量
const STAR_ORBIT_RADIUS = 150; // 星星繞圈的半徑（px）
// 磁鐵果實
const MAGNET_DURATION_MS = 15000; // 持續時間：15 秒
const MAGNET_RADIUS = 350; // 吸力範圍：離角色中心多少 px 以內的金幣會被吸過來
const MAGNET_SPEED_MIN = 500; // 金幣被吸的速度（px/秒）：剛進範圍時
const MAGNET_SPEED_MAX = 1700; // 越靠近角色越快，最快到這個速度
const MAGNET_STREAKS = 12; // 被吸進來的小亮點數量
const MAGNET_RINGS = 3; // 往內縮的光環數量
// 惡魔果實
const DEVIL_DURATION_MS = 10000; // 持續時間：10 秒
const DEVIL_CLIMB_PX = 50; // 每次點擊只上升這麼多 px（平常是 100）
const DEVIL_MOVE_FACTOR = 0.5; // 左右移動速度變成原本的幾倍（0.5 = 慢一半）
const DEVIL_SCALE = 0.7; // 人物縮小成幾倍

const fruits = []; // { def, x, y, el, taken }
let fruitsPlaced = false;
let starActive = false;
let starUntil = 0;
let starOrbitEl = null;
let magnetActive = false;
let magnetUntil = 0;
let magnetFxEl = null;
let magnetLastTime = 0;
let devilActive = false;
let devilUntil = 0;
let devilOrbitEl = null;

function isStarActive() {
  return starActive && performance.now() < starUntil;
}
function isMagnetActive() {
  return magnetActive && performance.now() < magnetUntil;
}
function isDevilActive() {
  return devilActive && performance.now() < devilUntil;
}

// 找一個不和其他事件重疊的位置放一顆果實；放不下就略過這一顆
function placeFruitItem(def) {
  const screenW = gameScreen.clientWidth;
  const lo = def.minY;
  const hi = def.maxY - FRUIT_SIZE; // 整顆果實都要在範圍內
  let y = def.fixedY === undefined ? null : def.fixedY; // 有 fixedY 就固定在那個高度
  if (y === null) {
    // 先要求離別的事件 60px，找不到再放寬到 20、0
    const margins = [60, 20, 0];
    for (let m = 0; m < margins.length && y === null; m++) {
      for (let tries = 0; tries < 200; tries++) {
        const candidate = lo + Math.random() * (hi - lo);
        if (
          isEventBandFree(
            def.kind,
            candidate,
            candidate + FRUIT_SIZE,
            null,
            margins[m],
          )
        ) {
          y = candidate;
          break;
        }
      }
    }
  }
  if (y === null) {
    console.warn("找不到不會和其他事件重疊的位置，這局沒有 " + def.id);
    return;
  }

  // 左右位置：有 centerX 就放畫面正中央；否則角色站在那個高度要站得住（在 101 輪廓裡）
  let x = null;
  if (def.fixedX !== undefined) {
    x = def.fixedX;
  } else if (def.centerX) {
    x = screenW / 2;
  } else {
    for (let tries = 0; tries < 60; tries++) {
      const candidate = 100 + Math.random() * (screenW - 200);
      if (isPlayerInsideBuilding(candidate, y, BODY_RATIO)) {
        x = candidate;
        break;
      }
    }
    if (x === null) {
      const centerX = getBuildingCenterX(y);
      x = centerX === null ? screenW / 2 : centerX;
    }
  }

  const place =
    "position:absolute;pointer-events:none;" +
    "left:" +
    (x - FRUIT_SIZE / 2) +
    "px;bottom:" +
    y +
    "px;" +
    "width:" +
    FRUIT_SIZE +
    "px;height:" +
    FRUIT_SIZE +
    "px;";
  const el = document.createElement("div");
  el.className = "fruit-item";
  el.style.cssText =
    place +
    "box-sizing:border-box;background:" +
    def.color +
    ";border:2px solid " +
    COIN_FX_OUTLINE +
    ";border-radius:10px;"; // 先用方塊代替
  coinLayer.appendChild(el);

  // 有圖片就換成圖片（沒有就維持方塊）
  const probe = new Image();
  probe.onload = function () {
    el.style.cssText =
      place + 'background:url("' + def.src + '") center/contain no-repeat;';
  };
  probe.src = def.src;

  fruits.push({ def: def, x: x, y: y, el: el, taken: false });
  claimEventBand(def.id, def.kind, y, y + FRUIT_SIZE); // 佔用高度，別的事件會避開
  console.log("這一局的 " + def.id + "：@" + Math.round(y) + "px");
}

// 【第二顆磁鐵】金幣都放好之後，找金幣最密集的一段，把磁鐵放在它附近
// （離每一枚金幣、每個事件至少 COIN_EVENT_GAP；在 SECOND_MAGNET_MIN_Y 以上，也不會太接近終點）
const FRUIT_TOP_GAP = 1500; // 離登頂至少留多遠（太接近終點的地方不放第二顆磁鐵）
const SECOND_MAGNET_MIN_Y = 1500; // 第二顆磁鐵最低出現高度
const SECOND_MAGNET_WINDOW = 700; // 用多高的一段來算「金幣最密集」
const SECOND_MAGNET_REACH = 1500; // 離密集中心上下最多找多遠（會選最靠近中心的空位）
function placeSecondMagnet() {
  if (!buildingPixels || !isFinite(winY) || coins.length === 0) return;
  const baseDef = FRUIT_DEFS.find(function (d) {
    return d.id === "fruit03";
  });
  if (!baseDef) return;
  const topLimit = winY - FRUIT_TOP_GAP;

  // 1. 找金幣最多的一段（高度 SECOND_MAGNET_WINDOW）
  const list = coins
    .filter(function (c) {
      return c.y >= SECOND_MAGNET_MIN_Y && c.y <= topLimit;
    })
    .sort(function (a, b) {
      return a.y - b.y;
    });
  if (list.length === 0) return;
  let bestStart = 0;
  let bestCount = 0;
  let j = 0;
  for (let i = 0; i < list.length; i++) {
    while (list[j].y < list[i].y - SECOND_MAGNET_WINDOW) j++;
    // 視窗 = [list[i].y - WINDOW, list[i].y]
    if (i - j + 1 > bestCount) {
      bestCount = i - j + 1;
      bestStart = j;
    }
  }
  let sumX = 0;
  let sumY = 0;
  let n = 0;
  for (let k = bestStart; k < bestStart + bestCount; k++) {
    sumX += list[k].x;
    sumY += list[k].y;
    n++;
  }
  const cx = sumX / n;
  const cy = sumY / n;

  // 2. 在中心附近找一個離金幣、事件都夠遠的位置，越近中心越好
  const zones = getCoinAvoidZones(); // 事件、箭頭、窗戶、飛機走廊、第一顆果實（已外擴 gap）
  const screenW = gameScreen.clientWidth;
  const gap = COIN_EVENT_GAP;
  let best = null;
  for (
    let y = Math.max(SECOND_MAGNET_MIN_Y, cy - SECOND_MAGNET_REACH);
    y <= Math.min(topLimit - FRUIT_SIZE, cy + SECOND_MAGNET_REACH);
    y += 20
  ) {
    for (let x = 100; x <= screenW - 100; x += 40) {
      let ok = true;
      for (let i = 0; i < zones.length && ok; i++) {
        const z = zones[i];
        if (
          x + FRUIT_SIZE / 2 > z.x1 &&
          x - FRUIT_SIZE / 2 < z.x2 &&
          y + FRUIT_SIZE > z.y1 &&
          y < z.y2
        )
          ok = false;
      }
      for (let i = 0; i < coins.length && ok; i++) {
        const c = coins[i];
        if (
          Math.abs(x - c.x) < FRUIT_SIZE / 2 + 35 + gap &&
          c.y + 70 + gap > y &&
          y + FRUIT_SIZE + gap > c.y
        )
          ok = false;
      }
      if (!ok) continue;
      if (!isPlayerInsideBuilding(x, y, BODY_RATIO)) continue;
      const dist = Math.hypot(x - cx, y + FRUIT_SIZE / 2 - cy);
      if (!best || dist < best.dist) best = { x: x, y: y, dist: dist };
    }
  }
  if (!best) {
    console.warn("找不到第二顆磁鐵的位置，這局只有一顆磁鐵");
    return;
  }
  placeFruitItem(
    Object.assign({}, baseDef, {
      id: "fruit03b",
      fixedY: best.y,
      fixedX: best.x,
    }),
  );
  console.log(
    "第二顆磁鐵：金幣密集中心 @" +
      Math.round(cy) +
      "px，磁鐵放在 @" +
      Math.round(best.y) +
      "px",
  );
}

function placeFruits() {
  if (!buildingPixels || !isFinite(winY)) return false;
  // 先替飛機留一段空地（放完就釋放），不然果實可能擋住飛機出現
  const corridor = getPlaneCorridor();
  claimEventBand("plane-reserve", "plane", corridor[0], corridor[1]);
  FRUIT_DEFS.forEach(placeFruitItem);
  releaseEventBand("plane-reserve");
  return true;
}

// 角色有沒有碰到果實（和金幣用同樣的判定）
function checkFruitCollision() {
  if (fruits.length === 0 || isIntroPlaying || endingStarted) return;
  const halfW = (player.offsetWidth * playerScale) / 2;
  const half = FRUIT_SIZE / 2;
  for (let i = 0; i < fruits.length; i++) {
    const f = fruits[i];
    if (f.taken) continue;
    const touching =
      playerX + halfW > f.x - half &&
      playerX - halfW < f.x + half &&
      playerY + player.offsetHeight * playerScale > f.y &&
      playerY < f.y + FRUIT_SIZE;
    if (touching) takeFruit(f);
  }
}

function takeFruit(f) {
  f.taken = true;
  releaseEventBand(f.def.id);
  spawnCoinPop(f.x, f.y + FRUIT_SIZE / 2 - 35); // 亮晶晶 + 「波！」特效
  const el = f.el;
  const burst = el.animate(
    [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(1.6)", opacity: 0 },
    ],
    { duration: 300, easing: "ease-out", fill: "forwards" },
  );
  burst.onfinish = function () {
    el.remove();
  };
  f.def.onTake();
}

// 繞著角色轉的小星星：colors 是顏色清單，radius 半徑，reverse 是否反向轉
function makeOrbit(className, count, radius, colors, reverse) {
  const orbit = document.createElement("div");
  orbit.className = className;
  if (reverse) orbit.style.animationDirection = "reverse";
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * 360;
    const item = document.createElement("div");
    item.style.cssText =
      "position:absolute;left:-17px;top:-17px;width:34px;height:34px;" +
      "transform:rotate(" +
      angle +
      "deg) translate(" +
      radius +
      "px) rotate(" +
      -angle +
      "deg);";
    const svg = makeSvg(40);
    svg.appendChild(
      outlined("polygon", {
        points: starPoints(5, 17.5, 9, 1.3),
        fill: colors[i % colors.length],
      }),
    );
    item.appendChild(svg);
    orbit.appendChild(item);
  }
  player.appendChild(orbit);
  return orbit;
}

// ---------- 無敵星星 ----------
function takeStarFruit() {
  playSound("star_get");
  starActive = true;
  starUntil = performance.now() + STAR_DURATION_MS;
  player.classList.add("star-power");
  player.classList.remove("star-dim");
  if (!starOrbitEl) {
    starOrbitEl = makeOrbit(
      "star-orbit",
      STAR_ORBIT_COUNT,
      STAR_ORBIT_RADIUS,
      COIN_FX_COLORS.slice(0, 3),
      false,
    );
  }
  starOrbitEl.style.opacity = "1";
}

function endStar(expired) {
  starActive = false;
  player.classList.remove("star-power", "star-dim");
  if (starOrbitEl) {
    starOrbitEl.remove();
    starOrbitEl = null;
  }
  if (expired) playSound("star_end");
}

// ---------- 磁鐵果實 ----------
// 角色身邊的視覺（和吃金幣的特效同一種手繪風：黑色描邊 + 奶油、金黃、薄荷、粉紅）：
// 幾圈歪歪的光環從外面一圈圈往角色身上縮，加上描邊的小亮點沿著各個方向被吸進來
function makeMagnetFx() {
  const box = document.createElement("div");
  box.className = "magnet-fx";

  // 1) 光環：和吃金幣的「波」光環同一種畫法（金色線 + 兩側黑邊），不過是往內縮
  const ringColors = ["#ffe66d", "#9be8cf", "#ffb3c7"];
  for (let i = 0; i < MAGNET_RINGS; i++) {
    const ring = document.createElement("div");
    ring.className = "magnet-ring";
    ring.style.animationDelay = -(i / MAGNET_RINGS) * 1.8 + "s"; // 錯開，看起來連續不斷
    const svg = makeSvg(100);
    const pts = [];
    // 點多一點、歪的幅度小一點：圓圈比較圓滑，但還保有一點手繪的不規則
    let drift = 0;
    for (let k = 0; k < 90; k++) {
      const angle = (k / 90) * Math.PI * 2;
      drift = drift * 0.85 + wobble(0.35); // 相鄰的點歪得差不多，線條才會一段一段慢慢彎
      const r = 44 + drift;
      pts.push(
        (50 + Math.cos(angle) * r).toFixed(1) +
          "," +
          (50 + Math.sin(angle) * r).toFixed(1),
      );
    }
    svg.appendChild(
      outlined("polygon", {
        points: pts.join(" "),
        fill: "none",
        "stroke-width": 4.5 + 2 * COIN_FX_OUTLINE_WIDTH,
      }),
    );
    svg.appendChild(
      outlined("polygon", {
        points: pts.join(" "),
        fill: "none",
        stroke: ringColors[i % ringColors.length],
        "stroke-width": 4.5,
      }),
    );
    ring.appendChild(svg);
    box.appendChild(ring);
  }

  // 2) 小亮點：四角亮點和小圓點，從四面八方往角色身上飛
  for (let i = 0; i < MAGNET_STREAKS; i++) {
    const spark = document.createElement("div");
    spark.className = "magnet-spark";
    const angle = (i / MAGNET_STREAKS) * 360 + (Math.random() - 0.5) * 14;
    spark.style.setProperty("--a", angle + "deg");
    spark.style.animationDelay = -(i / MAGNET_STREAKS) * 1.4 + "s";
    const svg = makeSvg(40);
    const color = COIN_FX_COLORS[i % COIN_FX_COLORS.length];
    if (i % 3 === 2) {
      svg.appendChild(
        outlined("circle", { cx: 20, cy: 20, r: 8, fill: color }),
      );
    } else {
      svg.appendChild(
        outlined("polygon", { points: starPoints(4, 18, 5.5, 1), fill: color }),
      );
    }
    spark.appendChild(svg);
    box.appendChild(spark);
  }

  player.appendChild(box);
  return box;
}

function takeMagnetFruit() {
  playSound("magnet_get");
  magnetActive = true;
  magnetUntil = performance.now() + MAGNET_DURATION_MS;
  magnetLastTime = performance.now();
  if (!magnetFxEl) magnetFxEl = makeMagnetFx();
  magnetFxEl.style.opacity = "1";
}

function endMagnet(expired) {
  magnetActive = false;
  if (magnetFxEl) {
    magnetFxEl.remove();
    magnetFxEl = null;
  }
  if (expired) playSound("magnet_end");
}

// 每個 frame：範圍內還沒吃的金幣，朝角色中心飛過去（越近越快），碰到就由 checkCoinCollision 吃掉
function pullCoins(now) {
  const dt = Math.min(0.05, (now - magnetLastTime) / 1000);
  magnetLastTime = now;
  const cx = playerX;
  const cy = playerY + (player.offsetHeight * playerScale) / 2 - 35; // 金幣的 y 是底部，中心 = y + 35
  for (let i = 0; i < coins.length; i++) {
    const coin = coins[i];
    if (coin.collected) continue;
    const dx = cx - coin.x;
    const dy = cy - coin.y;
    const d = Math.hypot(dx, dy);
    if (d > MAGNET_RADIUS || d < 1) continue;
    const speed =
      MAGNET_SPEED_MIN +
      (1 - d / MAGNET_RADIUS) * (MAGNET_SPEED_MAX - MAGNET_SPEED_MIN);
    const move = Math.min(d, speed * dt);
    coin.x += (dx / d) * move;
    coin.y += (dy / d) * move;
    coin.element.style.left = coin.x + "px";
    coin.element.style.bottom = coin.y + "px";
  }
}

// ---------- 惡魔果實 ----------
function takeDevilFruit() {
  playSound("devil_get");
  devilActive = true;
  devilUntil = performance.now() + DEVIL_DURATION_MS;
  playerScale = DEVIL_SCALE;
  player.style.scale = String(DEVIL_SCALE); // 用獨立的 scale 屬性，不會和爬樓的彈性動畫打架；以腳底為中心縮小
  player.classList.add("devil-power");
  player.classList.remove("devil-dim");
  if (!devilOrbitEl) {
    devilOrbitEl = makeOrbit(
      "devil-orbit",
      4,
      120,
      ["#9b59b6", "#6c3483", "#c39bd3"],
      true,
    );
  }
  devilOrbitEl.style.opacity = "1";
}

function endDevil(expired) {
  devilActive = false;
  playerScale = 1;
  player.style.scale = "";
  player.classList.remove("devil-power", "devil-dim");
  if (devilOrbitEl) {
    devilOrbitEl.remove();
    devilOrbitEl = null;
  }
  if (expired) {
    playSound("devil_end");
    settlePlayerAfterShrink();
  }
}

// 縮小結束、角色變回原本大小時，如果剛好卡在太窄的地方，往下找一個站得住的位置，避免卡死
function settlePlayerAfterShrink() {
  if (!buildingPixels || isPlayerInsideBuilding(playerX, playerY, BODY_RATIO))
    return;
  for (let y = playerY; y >= Math.max(0, playerY - 600); y -= 10) {
    const cx = getBuildingCenterX(y);
    if (cx !== null && isPlayerInsideBuilding(cx, y, BODY_RATIO)) {
      playerX = cx;
      playerY = y;
      syncCameraToPlayer();
      arrowPrevY = playerY;
      return;
    }
  }
}

// 每個 frame 呼叫：安排果實出現、推進兩種效果的倒數、最後幾秒一閃一閃
function updateFruit() {
  const now = performance.now();

  if (
    !fruitsPlaced &&
    timerRunning &&
    arrowsPlaced &&
    !endingStarted &&
    !isIntroPlaying
  ) {
    fruitsPlaced = placeFruits(); // 等箭頭放好再放果實，才不會互相搶位置
  }

  if (starActive) {
    if (endingStarted || winStarted) endStar(false);
    else if (now >= starUntil) endStar(true);
    else if (starUntil - now <= STAR_WARN_MS) {
      const dim = Math.floor(now / STAR_BLINK_MS) % 2 === 1;
      player.classList.toggle("star-dim", dim);
      if (starOrbitEl) starOrbitEl.style.opacity = dim ? "0.15" : "1";
    }
  }

  if (magnetActive) {
    if (endingStarted || winStarted) endMagnet(false);
    else if (now >= magnetUntil) endMagnet(true);
    else {
      pullCoins(now);
      if (magnetUntil - now <= STAR_WARN_MS && magnetFxEl) {
        const dim = Math.floor(now / STAR_BLINK_MS) % 2 === 1;
        magnetFxEl.style.opacity = dim ? "0.12" : "1"; // 最後幾秒一閃一閃
      }
    }
  }

  if (devilActive) {
    if (endingStarted || winStarted) endDevil(false);
    else if (now >= devilUntil) endDevil(true);
    else if (devilUntil - now <= STAR_WARN_MS) {
      const dim = Math.floor(now / STAR_BLINK_MS) % 2 === 1;
      player.classList.toggle("devil-dim", dim);
      if (devilOrbitEl) devilOrbitEl.style.opacity = dim ? "0.15" : "1";
    }
  }
}

let lastPlayerLeft = null;
// 持續更新角色位置
function movePlayer() {
  // 防卡死：如果角色目前的位置已經不合法（例如爬上來之後貼著邊界），
  // 每個 frame 自動往建築中心推回來
  if (
    buildingPixels &&
    !isIntroPlaying &&
    !endingStarted &&
    !isDashing &&
    !isPlayerInsideBuilding(playerX, playerY, BODY_RATIO)
  ) {
    const centerX = getBuildingCenterX(playerY);
    if (centerX !== null && Math.abs(centerX - playerX) > 1) {
      playerX +=
        Math.sign(centerX - playerX) *
        Math.min(moveSpeed, Math.abs(centerX - playerX));
    }
  }

  // 左右移動：步伐太大過不去時，改用更小的步伐靠近邊界（貼著邊走，不會整個不動）
  if (!isDashing && movingLeft !== movingRight) {
    const direction = movingRight ? 1 : -1;
    const speed = isDevilActive() ? moveSpeed * DEVIL_MOVE_FACTOR : moveSpeed; // 惡魔果實：移動變慢
    for (let step = speed; step >= 1; step--) {
      const tryX = playerX + direction * step;
      if (
        isPlayerInsideBuilding(tryX, playerY, BODY_RATIO) &&
        !isBlockedByZones(tryX, playerY)
      ) {
        playerX = tryX;
        break;
      }
    }
  }

  // 暫時限制角色不要超出遊戲畫面
  const halfWidth = player.offsetWidth / 2;

  playerX = Math.max(
    halfWidth,
    Math.min(gameScreen.clientWidth - halfWidth, playerX),
  );

  // 更新角色位置（沒變就不寫，少一次重排版）
  if (playerX !== lastPlayerLeft) {
    lastPlayerLeft = playerX;
    player.style.left = playerX + "px";
  }
  // 箭頭：安排出現、偵測角色碰到箭頭、推進衝刺（衝刺中每一小段都會檢查碰撞）
  updateArrows();
  // 無敵星星果實：安排出現、無敵倒數與閃爍
  updateFruit();
  // 檢查角色是否碰到金幣
  checkCoinCollision();
  // 安排鳥的出現、推進鳥的動畫（要在碰撞檢查之前）
  updateBirds();
  // Alex 播到最後一個完整顯示的影格就定格
  updateAlex();
  // 檢查角色是否碰到飛機、窗戶或鳥
  checkEventCollision();
  // 更新計時顯示
  updateTimer();

  requestAnimationFrame(movePlayer);
}

// 開始執行移動更新
movePlayer();

// =========================
// 封面開始按鈕
// =========================

const coverScreen = document.querySelector("#cover-screen");
const startButton = document.querySelector("#start-button");
const startButtonImage = startButton.querySelector("img");

// 按下按鈕：切換 active 圖片
startButton.addEventListener("pointerdown", function () {
  startButtonImage.src = "./img/buttonstart_02.png";
});

// 放開按鈕：恢復 default 圖片
startButton.addEventListener("pointerup", function () {
  startButtonImage.src = "./img/buttonStart_01.png";
});

// 離開按鈕範圍：恢復 default 圖片
startButton.addEventListener("pointerleave", function () {
  startButtonImage.src = "./img/buttonStart_01.png";
});

// 滑鼠移上開始按鈕：輕輕的「滴」（第一次操作前瀏覽器還不允許出聲，屬正常）
startButton.addEventListener("pointerenter", function () {
  playSound("ui_hover");
});

// 預先載入開場用的 GIF，避免點擊後才開始下載造成延遲
[
  "./img/backgroundSlide.gif",
  "./img/he_jumpjump.gif",
  "./img/lose.gif",
  "./img/loseCaption.gif",
  "./img/windowsJ.gif", // 窗戶和 Alex 要同時開始播放，事先載入好才不會有一個慢半拍
  "./img/alex.gif",
  "./img/reolay_hover.png",
  "./img/replay_active.png",
  "./img/redFrame.png",
].forEach(function (src) {
  new Image().src = src;
});

// 玩法視窗：只需要一張 ./img/intro.png。
// 程式會把圖裡「紅色的地方」自動分出來當成另一層，只讓那一層閃爍（底圖的紅色處補成白色）
const INTRO_GUIDE_SRC = "./img/intro.png";
const INTRO_GUIDE_WIDTH = 1600; // 處理時的解析度（越大越清楚但越吃記憶體）
let introGuideLayers = null; // { base: canvas, red: canvas }
(function prepareIntroGuide() {
  const img = new Image();
  img.onload = function () {
    try {
      const w = INTRO_GUIDE_WIDTH;
      const h = Math.round((img.naturalHeight * w) / img.naturalWidth);
      const base = document.createElement("canvas");
      base.width = w;
      base.height = h;
      const bctx = base.getContext("2d");
      bctx.drawImage(img, 0, 0, w, h);
      const data = bctx.getImageData(0, 0, w, h);
      const red = document.createElement("canvas");
      red.width = w;
      red.height = h;
      const rctx = red.getContext("2d");
      const redData = rctx.createImageData(w, h);
      const d = data.data;
      const r = redData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 0 && d[i] - Math.max(d[i + 1], d[i + 2]) > 60) {
          r[i] = d[i];
          r[i + 1] = d[i + 1];
          r[i + 2] = d[i + 2];
          r[i + 3] = d[i + 3];
          d[i] = d[i + 1] = d[i + 2] = 255; // 底圖：紅色處補白
          d[i + 3] = 255;
        }
      }
      bctx.putImageData(data, 0, 0);
      rctx.putImageData(redData, 0, 0);
      introGuideLayers = { base: base, red: red };
    } catch (error) {
      console.warn("玩法圖分層失敗，改用整張圖顯示（不閃爍）：", error);
    }
  };
  img.src = INTRO_GUIDE_SRC;
})();

function createIntroGuide() {
  const box = document.createElement("div");
  box.className = "intro-guide";
  if (introGuideLayers) {
    introGuideLayers.red.className = "intro-guide-red";
    box.appendChild(introGuideLayers.base);
    box.appendChild(introGuideLayers.red);
  } else {
    const plain = document.createElement("img");
    plain.src = INTRO_GUIDE_SRC;
    box.appendChild(plain);
  }
  return box;
}

startCoverBgmWhenAllowed();

// 點擊後播放開場動畫
startButton.addEventListener("click", function () {
  // 使用者第一次操作：解鎖音效，播點擊聲與 101 滑入的咻聲
  // （resume 是非同步的，等解鎖完成再播，第一聲才不會被略過）
  const unlocked = audioCtx ? audioCtx.resume() : Promise.resolve();
  unlocked.then(function () {
    playSound("ui_click");
    playSound("whoosh", { delay: 0.1 });
  });

  // 封面音樂淡出，然後隱藏封面
  stopCoverBgm(0.5);
  coverScreen.classList.add("hidden");

  // 鎖定遊戲操作
  isIntroPlaying = true;

  // 建立 101 開場 GIF
  const backgroundSlide = document.createElement("img");
  backgroundSlide.src = "./img/backgroundSlide.gif";
  backgroundSlide.classList.add("background-slide");
  document.body.appendChild(backgroundSlide);

  // 角色跳跳動畫先準備播放，但保持隱藏
  player.classList.add("intro-playing", "intro-hidden");
  updatePlayerImage();

  let introGuide = null;
  let introFinished = false;
  let revealTimer = null;
  let finishTimer = null;

  // 背景動畫實際約 1.5 秒就滑到底，之後畫面是靜止的（GIF 全長 9 秒才循環）
  // 所以滑到底時角色就登場，不需要再等
  const SLIDE_END_MS = 1800; // 滑到底 + 一點緩衝，可自行微調
  const JUMP_MS = 5000; // 角色跳跳（玩法視窗顯示）的時間

  // 開場結束：開始計時、播開始音效、顯示「開始」字幕
  // （自然播完，或玩家點擊畫面跳過時都會呼叫；只會執行一次）
  function finishIntro(skipped) {
    if (introFinished) return;
    introFinished = true;
    clearTimeout(revealTimer);
    clearTimeout(finishTimer);
    document.removeEventListener("click", skipIntro, true);
    cancelJumpBoings();

    // 如果角色還沒登場就被跳過：背景動畫直接移除、角色直接顯示
    backgroundSlide.remove();
    player.classList.remove("intro-hidden");
    player.classList.remove("intro-playing");
    player.style.backgroundImage = "";

    // 切換成正常待機圖片
    isIntroPlaying = false;
    updatePlayerImage();

    // 正式開始，開始計時
    startTimer();

    // 開始音效與背景音樂
    playSound("start_jingle");
    playBgm();

    // 先把成功結算影片載好，登頂時才不用等
    preloadSuccessVideo();

    // 玩法視窗淡出（0.5 秒後移除）；跳過時直接移除
    if (introGuide) {
      const guide = introGuide;
      if (skipped) {
        guide.remove();
      } else {
        guide.classList.remove("show");
        setTimeout(function () {
          guide.remove();
        }, 600);
      }
    }

    // 顯示「開始」GIF
    const startCaption = document.createElement("img");
    startCaption.src = "./img/startCaption.gif";
    startCaption.classList.add("start-caption");
    document.body.appendChild(startCaption);

    // 3 秒後移除開始 GIF
    setTimeout(function () {
      startCaption.remove();
    }, 3000);

    console.log(
      skipped ? "跳過開場，正式開始遊戲！" : "開場結束，正式開始遊戲！",
    );
  }

  // 開場期間任意點一下畫面就跳過（第二次玩不用再看開場和玩法說明）
  // 用 capture 搶在其他點擊處理之前，並且這一下點擊不會被當成「爬樓」
  function skipIntro(event) {
    event.stopPropagation();
    finishIntro(true);
  }

  revealTimer = setTimeout(function () {
    // 顯示角色（角色層級比背景動畫高：先顯示角色，再移除背景動畫，畫面不會空一格）
    player.classList.remove("intro-hidden");

    // 重新播放跳跳 GIF，從第一格開始
    player.style.backgroundImage = "none";
    void player.offsetWidth;
    updatePlayerImage();

    // 背景動畫消失
    backgroundSlide.remove();

    // 玩法視窗：角色開始跳時淡入，紅色按鍵規律閃爍（閃爍動畫在 style.css）
    introGuide = createIntroGuide();
    document.body.appendChild(introGuide);
    void introGuide.offsetWidth;
    introGuide.classList.add("show");

    // 角色開始跳：彈簧聲
    playJumpBoings();

    // 角色跳跳 5 秒後結束
    finishTimer = setTimeout(function () {
      finishIntro(false);
    }, JUMP_MS);
  }, SLIDE_END_MS);

  // 稍等一下才開始接受「跳過」點擊，避免按開始按鈕的那一下就被當成跳過
  setTimeout(function () {
    if (!introFinished) document.addEventListener("click", skipIntro, true);
  }, 400);
});

// =========================
// 【測試用按鈕】左下角兩顆：衝到頂端、無敵。交作業或正式上線前，把 DEBUG_BUTTONS 改成 false 就會消失
// =========================
const DEBUG_BUTTONS = false;
const DEBUG_JUMP_BELOW_TOP = 300; // 「衝到頂端」會停在離登頂還差多少 px（再點 3 次左右就登頂）
let debugInvincible = false;

if (DEBUG_BUTTONS) {
  function makeDebugButton(text, onClick) {
    const b = document.createElement("button");
    b.textContent = text;
    b.style.cssText =
      "position:fixed;left:12px;z-index:10001;padding:8px 12px;font-size:14px;" +
      "background:#fff;border:2px solid #333;border-radius:8px;cursor:pointer;opacity:0.85;";
    b.addEventListener("click", function (event) {
      event.stopPropagation();
      onClick(b);
      b.blur();
    });
    document.body.appendChild(b);
    return b;
  }

  const jumpButton = makeDebugButton("測試：衝到頂端", function () {
    if (isIntroPlaying || endingStarted || isDashing || !isFinite(winY)) return;
    // 從「離登頂差 DEBUG_JUMP_BELOW_TOP」往下找第一個站得住的位置
    for (let y = winY - DEBUG_JUMP_BELOW_TOP; y > playerY; y -= 10) {
      const cx = getBuildingCenterX(y);
      if (cx === null) continue;
      if (isBlockedByZones(cx, y)) continue;
      if (!isPlayerInsideBuilding(cx, y, BODY_RATIO)) continue;
      playerX = cx;
      playerY = y;
      syncCameraToPlayer();
      arrowPrevY = playerY;
      break;
    }
  });
  jumpButton.style.bottom = "12px";

  const godButton = makeDebugButton("測試：無敵 關", function (b) {
    debugInvincible = !debugInvincible;
    b.textContent = "測試：無敵 " + (debugInvincible ? "開" : "關");
    b.style.background = debugInvincible ? "#ffe66d" : "#fff";
  });
  godButton.style.bottom = "56px";
}
