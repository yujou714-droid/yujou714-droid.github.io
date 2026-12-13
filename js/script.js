// 找到遊戲畫面和玩家角色
const gameScreen = document.querySelector(".game-screen");
const player = document.querySelector(".player");
const coinLayer = document.querySelector(".coin-layer");
const planeLayer = document.querySelector(".plane-layer");

// =========================
// 【關卡設定】台北 101 / 哈里發塔
// =========================
// 想新增關卡：在 LEVELS 加一組（素材放進 img/），再把 id 加進封面的選關按鈕即可。
// 兩個關卡共用同一套遊戲規則，只有下面這些「會不一樣的東西」各自設定：
//   mask：塔身輪廓（透明 PNG，角色只能待在不透明的範圍裡，所以越窄的地方越難爬）
//   background：背景圖（和輪廓同一個尺寸比例，寬 1728 : 高 10000）
//   planeHeight / window2Height / windowHeight：飛機、舞獅窗戶、開窗戶（和 Alex）的觸發高度（px）
//   fruitStarRange / fruitDevilRange：星星、惡魔果實出現的高度範圍；magnetY：第一顆磁鐵的高度
//   blockTopImageY：塔頂往下多少「圖片 y」以上禁止攀爬（天線或尖塔）；coinTopImageY：金幣最高到哪
//   winRaisePx：（選用）禁止區域再往上推多少 px，登頂高度就跟著高多少
//   moveSpeed：左右移動的速度（每一幀走幾 px，要填整數）
//   widthRule：可走寬度的上限（和 101 一樣寬）與下限（越窄的地方至少讓角色能走多遠），見 burj 那組的說明
//   eventSizeRef：窗戶、Alex 的大小原本是「該高度的塔身寬 × 1.3」，不同的塔寬度不同，
//                 填 "taipei101" 就會改用 101 在同樣高度的塔身寬，讓事件物件和 101 一樣大
// 哈里發塔的事件高度目前完全沿用 101 的數字，實際玩過覺得不順再調。
const LEVELS = {
  taipei101: {
    name: "台北 101",
    mask: "./img/101_transparent.png",
    background: null, // null = 用 style.css 裡原本的背景
    planeHeight: 3000,
    window2Height: 1500,
    // 第二個窗戶（舞獅）：圖片、出現時的音效、備用判定框（GIF 1728×1117 裡的 [左, 右, 上, 下]）
    window2: {
      src: "./img/windowsWLWC.gif",
      sound: "lion_drum",
      box: [690, 984, 419, 656], // 窗框位置（遮罩還沒解碼好、或瀏覽器不支援時只判定這裡）
      rows: [419, 656], // 佔用的上下範圍（遮罩解碼好之後會自動改用實際範圍）
    },
    windowHeight: 6000,
    fruitStarRange: [4000, 5000],
    fruitDevilRange: [4000, 5000],
    magnetY: 500,
    blockTopImageY: 117,
    coinTopImageY: 175,
    realHeightM: 508, // 高度計數器用：台北 101 全高（含天線）約 508 公尺
    eventSizeRef: null, // 窗戶、Alex 的大小參考哪一關的塔身寬度；null = 用自己這一關的
    introBgm: "intro_101", // 開場動畫（由上往下滑）的背景音樂 audio/intro_101.mp3
    // 冷氣室外機（圖片 img/aircon.png；還沒有之前用程式畫的）：
    //   airconFixed：固定放在塔上的兩台，ranges 是各自的高度範圍（px），碰到就失敗
    //   fallingItems：從天上掉下來的三台，三種樣式（往左傾斜 15°、往右傾斜 15°、不傾斜）每局隨機順序，砸到就失敗
    airconFixed: {
      src: "./img/aircon.png",
      size: 190, // 大小（px，圖片的長邊）
      ranges: [
        [900, 1600], // 磁鐵上面、舞獅窗戶下面
        [5150, 5900], // 星星／惡魔果實上面、開窗戶下面
      ],
      reason: "撞到冷氣機！",
    },
    fallingItems: {
      count: 3,
      src: "./img/aircon.png",
      size: 190,
      placeholder: "aircon",
      tilts: [-15, 15, 0],
      hit: "box",
      reason: "被冷氣機砸到！",
      fallSound: "aircon_fall",
    },
    moveSpeed: 5, // 左右移動：每一幀走幾 px（整數）
  },
  burj: {
    name: "哈里發塔",
    mask: "./img/burj_transparent.png",
    background: "./img/burj_01.jpg",
    planeHeight: 3000,
    window2Height: 340, // 駱駝窗戶：和第二台跑車對調，放在下面（磁鐵上面），窗戶約 750～1120px
    // 第二個窗戶：哈里發塔換成駱駝探出頭（windowsCamel.gif，1728×1117、150 格、4.5 秒一輪）
    //   窗框在 x 666～952、y 548～786；第 25 格起駱駝從右邊探出來，最遠到 x 1028、y 494，之後一直停在外面
    window2: {
      src: "./img/windowsCamel.gif",
      sound: "camel",
      box: [666, 952, 548, 786], // 備用判定框：關著的窗框
      rows: [494, 787], // 佔用的上下範圍：含駱駝的頭（遮罩解碼好之後會自動改用實際範圍）
    },
    windowHeight: 6000,
    // 第一個窗戶：哈里發塔用 windowsA.gif（1728×1117；窗框在 x 683～923、y 766～1067，不會動）
    window1: {
      src: "./img/windowsA.gif",
      sound: "window_a", // 窗戶出現時的音效 audio/window_a.mp3（沒有就用 101 的開窗聲）
      box: [683, 923, 766, 1067], // 判定框 [左, 右, 上, 下]（GIF 畫布像素）
    },
    alex: false, // 哈里發塔沒有 Alex（換成下面的跑車）
    introSlide: "./img/burjBackgroundSlide.gif", // 開場由上往下滑的動畫（101 是 backgroundSlide.gif）
    introBgm: "intro_burj", // 開場動畫的背景音樂 audio/intro_burj.mp3
    // 跑車：每局兩台都會出現（位置每局固定，開局時自動找；畫面寬度不同時位置會跟著比例算）
    //   src、w / h（畫布大小）、frames（格數）：GIF 本身的資料
    //   scale：畫布 1px 在 1728 寬的畫面上是幾 px（兩台都 0.85，車子才一樣大，大約和角色一樣大）
    //   sound：發車時的音效（audio/ 裡的檔名，不含 .mp3）
    //   speed：開多快（1 = GIF 原速；0.6 = 慢一點）
    //   searchFrom / searchTo：車子畫布的底，從這個高度往上找第一個「整條路線都在塔身裡、不碰到其他事件」的位置
    //   pathX：車子左右最遠到哪（畫布像素）；boxes：每一格車子的範圍 [第幾格, 左, 右, 上, 下]（瀏覽器不支援逐格解碼時用來判定碰撞）
    //   abovePlayer：車子的路線不能經過開局時角色站的地方（剛開局就出現的那台要設）
    //   clipToNext：上面太靠近窗戶時，車子在窗戶下面一段就淡出；maxClip：最多切掉畫布的幾成
    //   只跑一次：角色快到那段高度才發車，開到「最後一格還看得到完整車身」就停在那裡（碰到一樣會失敗）
    supercars: [
      {
        src: "./img/supercar.gif",
        sound: "supercar",
        w: 1728,
        h: 2000,
        frames: 150,
        scale: 0.85,
        speed: 0.6,
        searchFrom: 3900,
        searchTo: 6000,
        pathX: [342, 863],
        boxes: [
          [10, 515, 631, 1983, 1999],
          [12, 445, 637, 1906, 1999],
          [14, 401, 608, 1817, 1999],
          [16, 368, 575, 1736, 1999],
          [18, 348, 555, 1687, 1999],
          [20, 342, 549, 1672, 1999],
          [22, 344, 552, 1668, 1999],
          [24, 354, 561, 1655, 1999],
          [26, 371, 579, 1629, 1999],
          [28, 399, 606, 1590, 1990],
          [30, 439, 647, 1532, 1933],
          [32, 493, 700, 1455, 1856],
          [34, 555, 762, 1366, 1767],
          [36, 611, 818, 1286, 1687],
          [38, 645, 853, 1237, 1637],
          [40, 656, 863, 1222, 1622],
          [42, 656, 863, 1218, 1619],
          [44, 656, 863, 1207, 1608],
          [46, 656, 863, 1188, 1588],
          [48, 656, 863, 1157, 1558],
          [50, 656, 863, 1115, 1515],
          [52, 656, 863, 1057, 1457],
          [54, 656, 863, 978, 1379],
          [56, 656, 863, 874, 1274],
          [58, 656, 863, 731, 1131],
          [60, 656, 863, 529, 929],
          [62, 656, 863, 223, 623],
          [64, 662, 857, 0, 122],
        ],
      },
      {
        // 第二台：在駱駝窗戶上面（畫布底約 1270px）；再上面是飛機，所以開到飛機那段下面就淡出
        src: "./img/supercar02.gif",
        sound: "supercar02",
        w: 1129,
        h: 2000,
        frames: 60,
        scale: 0.85,
        speed: 0.6,
        searchFrom: 1250,
        searchTo: 1700,
        clipToNext: true,
        maxClip: 0.4,
        pathX: [462, 972],
        boxes: [
          [6, 716, 842, 1977, 2000],
          [7, 640, 833, 1896, 2000],
          [8, 549, 758, 1734, 2000],
          [9, 474, 683, 1588, 1990],
          [10, 462, 670, 1564, 1966],
          [11, 463, 671, 1562, 1964],
          [12, 466, 675, 1558, 1960],
          [13, 473, 681, 1550, 1952],
          [14, 483, 692, 1536, 1938],
          [15, 500, 708, 1515, 1917],
          [16, 526, 734, 1482, 1884],
          [17, 569, 778, 1425, 1827],
          [18, 657, 865, 1313, 1715],
          [19, 735, 944, 1212, 1614],
          [20, 748, 957, 1195, 1597],
          [21, 748, 957, 1194, 1596],
          [22, 748, 957, 1189, 1591],
          [23, 748, 957, 1181, 1583],
          [24, 749, 957, 1169, 1571],
          [25, 749, 957, 1153, 1555],
          [26, 749, 958, 1131, 1533],
          [27, 749, 958, 1104, 1505],
          [28, 750, 959, 1069, 1471],
          [29, 750, 959, 1026, 1428],
          [30, 751, 960, 972, 1374],
          [31, 752, 961, 905, 1307],
          [32, 753, 962, 820, 1222],
          [33, 754, 963, 710, 1112],
          [34, 756, 965, 562, 964],
          [35, 759, 967, 353, 754],
          [36, 762, 971, 49, 450],
          [37, 772, 968, 0, 145],
        ],
      },
    ],
    // 跑車那段（約 4050～5750px）切成兩半：下半放星星、惡魔果實和一根金條（路旁），上半放一個箭頭
    fruitStarRange: [4150, 4650],
    fruitDevilRange: [4150, 4650],
    // 三個箭頭各放一段（px）：最下面、跑車那段上半（路旁）、第二扇窗戶上面
    arrowRanges: [
      [1270, 2350], // 第二台跑車那段（路旁）
      [4800, 5750],
      [6600, 7970],
    ],
    magnetY: 500,
    blockTopImageY: 225, // 尖塔底部（圖片 y≈221）以上不能爬，角色最高站到塔頂小方塊
    winRaisePx: 0, // 登頂高度再往上多少 px（0 = 原本的高度；想高一點再填數字）
    coinTopImageY: 283, // = blockTopImageY + 58（和 101 的 117 → 175 同樣的差距）
    realHeightM: 828, // 哈里發塔全高約 828 公尺
    // 金條（杜拜限定）：每局一根，吃到直接變「史上巨富」、噴 25 枚金幣（金幣數 +25，最多 100）
    //   ranges：放在哪段高度（px）；swing：在原地左右來回移動多少 px
    goldBar: {
      ranges: [
        [6430, 6700], // 第一個窗戶（windowsA）上面
      ],
      swing: 100,
    },
    // 從天上砸下來的金條：每局 count 根，一定會出現（爬到某個高度就掉，和鳥一樣不看時間）；被砸到就失敗，不會先警告
    fallingItems: {
      count: 4,
      src: "./img/goldBar.png",
      size: 150,
      placeholder: "gold",
      spin: true,
      hit: "circle",
      reason: "被金條砸到！",
      fallSound: "gold_fall",
    },
    moveSpeed: 6, // 左右移動：每一幀走幾 px（101 是 5；哈里發塔設 6，快 1.2 倍；覺得慢改 7，覺得快改 5）
    eventSizeRef: "taipei101", // 窗戶、Alex 的大小「和 101 一模一樣」：用 101 在同樣高度的塔身寬度來算
    // 可走寬度規則（只改「角色能走的範圍」，不改圖）：
    //   capRef / capBelowWorldY：（選用）離地 capBelowWorldY px 以下，可走寬度不超過參考塔同樣高度的寬度
    //                           哈里發塔目前不用：有建築的地方都要能爬。想讓底部和 101 一樣窄，
    //                           加回 capRef: "taipei101", capBelowWorldY: 5000
    //   minWalkPx：越往上塔越窄，但可走的左右距離至少有這麼多 px（以畫面寬 1728px 計，扣掉身體寬度後）
    //   slackPx：判定放寬：每一列左右各多給這麼多 px（以畫面寬 1728px 計），數字越大越不嚴格，手腳可以稍微超出塔身
    //   fillGaps：輪廓圖裡如果有某幾列是空的（例如尖塔太細、半透明），用上下兩列補起來，才不會爬到一半卡住
    widthRule: {
      minWalkPx: 500,
      slackPx: 40,
      fillGaps: true,
    },
    // 可以爬的範圍：照 burj_transparent.png 的外形切成一段一段的階梯，每段是 [上緣 y, 下緣 y, 左 x, 右 x]
    // 單位是「參考圖」的像素（walkRef：整座塔從尖塔頂到地面、最左到最右剛好 1313×8000）。
    // 程式會自動對到輪廓圖裡塔的位置，所以輪廓圖放大縮小、四周留白都不影響。
    // 想調整某一段就改這裡的數字；網址加 ?walk=1 可以看到切出來的範圍（綠色）
    walkRef: { w: 1313, h: 8000 },
    walkSteps: [
      [0, 676, 622, 664], // 尖塔（在禁止區域裡，平常爬不到）
      [676, 896, 497, 665], // 最頂端的小方塊
      [896, 1108, 497, 790], // 右邊多一塊
      [1108, 1224, 366, 790], // 左邊多一塊
      [1224, 1826, 366, 810],
      [1826, 2186, 366, 846],
      [2186, 2836, 240, 846], // 左邊第三層
      [2836, 3808, 240, 1014], // 右邊第三層
      [3808, 4438, 150, 1014],
      [4438, 5172, 150, 1135],
      [5172, 5850, 0, 1135], // 左邊最寬的一層
      [5850, 8000, 0, 1312], // 右邊最寬的一層（到地面）
    ],
  },
};
const LEVEL_ORDER = ["taipei101", "burj"]; // 封面選關按鈕的順序
const LEVEL_KEY = "ttde_level";
// 目前的關卡：網址加 ?level=burj 可以直接指定；否則用上次選的；都沒有就是台北 101
const currentLevelId = (function () {
  let id = null;
  try {
    id = new URLSearchParams(location.search).get("level");
    if (!LEVELS[id]) id = localStorage.getItem(LEVEL_KEY);
  } catch (e) {}
  return LEVELS[id] ? id : "taipei101";
})();
const LEVEL = LEVELS[currentLevelId];
// 第二個窗戶的設定（舊的關卡沒寫的話就用舞獅）
const WINDOW2 = LEVEL.window2 || {
  src: "./img/windowsWLWC.gif",
  sound: "lion_drum",
  box: [690, 984, 419, 656],
  rows: [419, 656],
};

// 事件物件（窗戶、Alex）大小的參考塔身：讀另一關的輪廓，量出它每個高度的塔身寬
let eventSizeRef = null; // { w, h, left[], right[] }
let eventSizeRefDone = !(LEVEL.eventSizeRef && LEVELS[LEVEL.eventSizeRef]); // 參考塔身讀完了（或不需要）
let onEventSizeRefDone = null; // 讀完時要接著做的事（輪廓圖比參考塔身早讀完時，先等它）
if (LEVEL.eventSizeRef && LEVELS[LEVEL.eventSizeRef]) {
  const refImg = new Image();
  refImg.onerror = function () {
    console.warn("讀不到參考塔身圖片", refImg.src);
    eventSizeRefDone = true;
    if (onEventSizeRefDone) onEventSizeRefDone();
  };
  refImg.onload = function () {
    try {
      const w = Math.round(refImg.naturalWidth / 10); // 和 buildingMask 同樣縮小 10 倍
      const h = Math.round(refImg.naturalHeight / 10);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      ctx.drawImage(refImg, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const left = [];
      const right = [];
      for (let y = 0; y < h; y++) {
        let l = w;
        let r = -1;
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] >= 200) {
            if (x < l) l = x;
            if (x > r) r = x;
          }
        }
        left[y] = l;
        right[y] = r;
      }
      eventSizeRef = { w: w, h: h, left: left, right: right };
    } catch (e) {
      console.warn("讀不到參考塔身，事件大小改用這一關自己的塔身寬", e);
    }
    eventSizeRefDone = true;
    if (onEventSizeRefDone) onEventSizeRefDone();
  };
  refImg.src = LEVELS[LEVEL.eventSizeRef].mask;
}

// =========================
// 【角色設定】he / she（操作方式完全一樣，只有圖片不同）
// =========================
// 圖片命名規則：img/<prefix>_default.png、<prefix>_left.png、<prefix>_right.png、<prefix>_jumpjump.gif
// she_jumpjump.gif 還沒做好之前，開場和登頂的跳跳動畫會先借用 he_jumpjump.gif；
// 之後把 she_jumpjump.gif 放進 img/ 就會自動換上，不用改程式。
const CHARACTERS = {
  // scale：角色圖片的大小比例（1 = 原本大小）。只縮小「看到的圖」，碰撞判定範圍不變。
  he: {
    name: "he",
    prefix: "he",
    scale: 1,
    // 登頂跳跳（he_jumpjump02.gif，1728×1117）：角色畫在畫布左邊、比較大，所以另外算位置
    //   cx / bottom / charH：角色在畫布裡的中心 x、腳底 y、站著時的高度（原始像素）
    //   showH / footLift：顯示多高、腳底離框底多少 px（和原本用 he_jumpjump.gif 登頂時一樣：約 228px、15px）
    win: {
      src: "./img/he_jumpjump02.gif",
      canvasW: 1728,
      cx: 407.5,
      bottom: 1007,
      charH: 679,
      showH: 228,
      footLift: 15,
      boings: [60, 660, 1260],
    },
  },
  she: {
    name: "she",
    prefix: "she",
    scale: 0.85, // 想再小一點改成 0.8、0.75；大一點改 0.9
    // ※ 三個動畫的大小都對齊 he（以 he 為準）：he 在 he_jumpjump.gif 第一格高 407、腳底在 y 1091；
    //   顯示時縮成 970/1728 倍 → 畫面上高約 228px、腳底離框底約 15px。lose.gif 第一格高 316 → 畫面上約 251px
    // 開場跳跳（she_jumpjump.gif）：她在畫布裡高 386、腳底在 y 1116 → 放大到和 he 一樣高、腳底一樣高
    introBgW: 1023, // 整張畫布顯示多寬（he 是 970）
    introFootLift: 14, // 腳底離框底多少 px（和 he 一樣）
    introBoings: [330, 930, 1530, 2580, 3180, 3780, 4830], // 起跳時間（彈簧聲對這個時間）
    // 登頂跳跳（she_jumpjump02.gif，1728×1117）：角色畫在畫布左邊、比較大，所以另外算位置
    //   cx / bottom / charH：角色在畫布裡的中心 x、腳底 y、站著時的高度（原始像素）
    //   showH：在畫面上顯示多高（px），和 he 登頂時一樣高；footLift：腳底離框底多少 px（和 he 一樣）
    win: {
      src: "./img/she_jumpjump02.gif",
      canvasW: 1728,
      cx: 412.5,
      bottom: 968,
      charH: 690,
      showH: 228,
      footLift: 15,
      boings: [60, 630, 1230],
    },
    // 失敗摔落（she_lose.gif，1124×2724）：角色從畫布最上面往下掉，約 1.5 秒掉出畫布
    //   cx / startCY：第一格角色在畫布裡的中心；showW：整張畫布顯示多寬（決定角色大小）
    //   她第一格高 378 → 顯示寬 745 時畫面上約 251px，和 he 的 lose.gif 一樣大
    lose: {
      src: "./img/she_lose.gif",
      canvasW: 1124,
      cx: 443.5,
      startCY: 389,
      showW: 745,
      playMs: 1700, // 1.47 秒後畫布就空了；GIF 1.8 秒一輪，在重播前拿掉
    },
  },
};
const CHARACTER_ORDER = ["he", "she"]; // 封面選角按鈕的順序
const CHARACTER_KEY = "ttde_character";
let currentCharacterId = (function () {
  let id = null;
  try {
    id = localStorage.getItem(CHARACTER_KEY);
  } catch (e) {}
  return CHARACTERS[id] ? id : "he";
})();
// 套用角色圖片大小：png 姿勢才縮放；跳跳 gif 交給 style.css 的大小設定
function applyCharScale(isPng) {
  const ch = CHARACTERS[currentCharacterId];
  const sc = ch.scale;
  if (isPng && sc !== 1) {
    player.style.backgroundSize = "auto " + sc * 100 + "%";
    player.style.backgroundPosition = "center bottom";
  } else if (!isPng && ch.introBgW && jumpjumpAvailable[ch.prefix] !== false) {
    // 跳跳 gif：這個角色有自己的大小（和 he 對齊）
    player.style.backgroundSize = ch.introBgW + "px auto";
    player.style.backgroundPosition =
      "center calc(100% - " + (ch.introFootLift || 0) + "px)";
  } else {
    player.style.backgroundSize = "";
    player.style.backgroundPosition = "";
  }
}
function charImg(pose) {
  // pose: default / left / right
  return (
    'url("./img/' +
    CHARACTERS[currentCharacterId].prefix +
    "_" +
    pose +
    '.png")'
  );
}
// 跳跳動畫（gif）：找不到該角色的檔案就用 he 的
const jumpjumpAvailable = {};
function charJumpSrc() {
  const prefix = CHARACTERS[currentCharacterId].prefix;
  return jumpjumpAvailable[prefix] === false
    ? "./img/he_jumpjump.gif"
    : "./img/" + prefix + "_jumpjump.gif";
}
CHARACTER_ORDER.forEach(function (id) {
  const prefix = CHARACTERS[id].prefix;
  const probe = new Image();
  probe.onload = function () {
    jumpjumpAvailable[prefix] = true;
  };
  probe.onerror = function () {
    jumpjumpAvailable[prefix] = false;
  };
  probe.src = "./img/" + prefix + "_jumpjump.gif";
  ["default", "left", "right"].forEach(function (pose) {
    new Image().src = "./img/" + prefix + "_" + pose + ".png"; // 預先載入
  });
});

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
  "camel", // 哈里發塔的駱駝窗戶出現時 audio/camel.mp3
  "gold_get", // 吃到金條（史上巨富） audio/gold_get.mp3
  "stamp", // 結算畫面蓋「合格」章的「碰！」 audio/stamp.mp3
  "supercar", // 哈里發塔第一台跑車（紅色，約 4050px）發車 audio/supercar.mp3
  "supercar02", // 哈里發塔第二台跑車（藍色，剛開局）發車 audio/supercar02.mp3
  "gold_fall", // 哈里發塔：金條從天上掉下來 audio/gold_fall.mp3
  "gold_hit", // 哈里發塔：被金條砸到（失敗時的「鏘！」） audio/gold_hit.mp3
  "aircon_fall", // 101：冷氣機從天上掉下來 audio/aircon_fall.mp3
  "aircon_hit", // 101：撞到／被冷氣機砸到（失敗時的「哐！」） audio/aircon_hit.mp3
  "window_a", // 哈里發塔：第一個窗戶（windowsA.gif）出現 audio/window_a.mp3
  "title_hover", // 封面標題：滑鼠移到「今天不搭電梯」任一個字 audio/title_hover.mp3（六個字會自動變不同音高）
  "title_click", // 封面標題：點一下字「啵！」爆開 audio/title_click.mp3（六個字會自動變不同音高）
  "cash", // 吃到金條時的收銀機「叮鈴」 audio/cash.mp3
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
  "lose_bgm", // 失敗畫面（強者的殞落）的背景音樂（循環） audio/lose_bgm.mp3
  "intro_101", // 101 開場動畫（由上往下滑 + 角色跳跳）的背景音樂 audio/intro_101.mp3
  "intro_burj", // 哈里發塔開場動畫的背景音樂 audio/intro_burj.mp3
  "result_coin", // 結算畫面：金幣數字每跳一格 audio/result_coin.mp3
  "result_done", // 排行榜：名次停在第 4～7 名 audio/result_done.mp3
  "result_time", // 獎狀：使用時間數字跳動的「答答答」 audio/result_time.mp3
  "result_rank", // 獎狀：「第 X 名」寫上去的「啪！」 audio/result_rank.mp3
  "alex", // Alex 出現（alex.gif 開始播放）時的音效 audio/alex.mp3
  "loose", // 失敗文字（loseCaption）出現時的音樂 audio/loose.mp3
  "cover_count", // 封面滑鼠移到大樓上，高度數字往上跳時的「答答答」 audio/cover_count.mp3
  "cover_count_done", // 數字跳完的「叮」 audio/cover_count_done.mp3
  "milestone", // 爬到里程碑（100 公尺、200 公尺…）跳出大字時 audio/milestone.mp3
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
  lion_drum: 1.08, // 原本 0.9，音檔比較小聲，放大 1.2 倍
  camel: 0.9,
  gold_get: 0.85,
  stamp: 0.9,
  supercar: 0.85,
  supercar02: 0.85,
  gold_fall: 0.8,
  gold_hit: 0.9,
  aircon_fall: 0.8,
  aircon_hit: 0.9,
  window_a: 0.8,
  title_hover: 0.6,
  title_click: 0.85,
  cash: 0.85,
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
  milestone: 0.85,
  cover_count: 0.5,
  cover_count_done: 0.7,
  alex: 0.8,
  star_get: 0.8,
  star_end: 0.6,
  magnet_get: 0.8,
  magnet_end: 0.6,
  devil_get: 0.8,
  devil_end: 0.6,
  confetti: 0.8, // 彩帶炸開音量（0～1）
  result_bgm: 0.3, // 結算背景音樂音量（0～1）
  lose_bgm: 0.3, // 失敗畫面背景音樂音量（0～1）
  intro_101: 0.4, // 101 開場音樂音量
  intro_burj: 0.4, // 哈里發塔開場音樂音量
  result_coin: 0.5, // 原本 0.7，連續響會爆音，調小
  result_done: 0.8,
  result_time: 0.6,
  result_rank: 0.9,
};

// 找不到某個音效檔時，改用哪個音效代替
const SOUND_FALLBACK = {
  cover_bgm: "background", // 沒有 cover_bgm.mp3 就用 background.mp3
  plane_whoosh: "whoosh",
  camel: "window_open", // 沒有 camel.mp3 就用開窗聲
  gold_get: "coin_ding", // 沒有 gold_get.mp3 就用 coin_ding
  stamp: "hit", // 沒有 stamp.mp3 就用 hit
  supercar: "plane_whoosh", // 沒有 supercar.mp3 就用飛機的咻聲
  supercar02: "supercar", // 沒有 supercar02.mp3 就用第一台的聲音
  gold_fall: "whoosh", // 沒有 gold_fall.mp3 就用咻聲
  gold_hit: "hit", // 沒有 gold_hit.mp3 就用一般撞到的聲音
  aircon_fall: "gold_fall", // 沒有 aircon_fall.mp3 就用金條掉下來的聲音（再沒有就用咻聲）
  aircon_hit: "hit", // 沒有 aircon_hit.mp3 就用一般撞到的聲音
  window_a: "window_open", // 沒有 window_a.mp3 就用 101 的開窗聲
  title_hover: "boing", // 沒有 title_hover.mp3 就用 boing
  title_click: "coin_pop", // 沒有 title_click.mp3 就用吃金幣的「啵」
  intro_burj: "intro_101", // 哈里發塔沒有自己的開場音樂，就用 101 的
  cash: "coin_ding", // 沒有 cash.mp3 就用 coin_ding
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
  result_time: "tick", // 沒有 result_time.mp3 就用 tick
  result_rank: "result_done", // 沒有 result_rank.mp3 就用 result_done（再沒有就用 coin_ding）
  cover_count: "tick", // 沒有 cover_count.mp3 就用 tick
  cover_count_done: "coin_ding", // 沒有 cover_count_done.mp3 就用 coin_ding
  milestone: "coin_ding", // 沒有 milestone.mp3 就用 coin_ding（音調會調高一點）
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
  // 找不到檔就照 SOUND_FALLBACK 一路往下找（例如 supercar02 → supercar → plane_whoosh）
  let usedName = name;
  for (let i = 0; i < 4 && usedName && !soundBuffers[usedName]; i++)
    usedName = SOUND_FALLBACK[usedName];
  const buffer = usedName && soundBuffers[usedName];
  if (!buffer) return;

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
  playLoopBgm("result_bgm");
}

// 循環播放的背景音樂（淡入 1 秒）；沒有那個音檔就不播
//   result_bgm：登頂結算畫面　lose_bgm：失敗畫面（強者的殞落）
function playLoopBgm(name) {
  if (!audioCtx || !soundsLoading) return;
  soundsLoading.then(function () {
    if (!soundBuffers[name] || audioCtx.state !== "running") return;
    const source = audioCtx.createBufferSource();
    source.buffer = soundBuffers[name];
    source.loop = true;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(
      SOUND_VOLUME[name] || 0.3,
      audioCtx.currentTime + 1,
    );
    source.connect(gain);
    gain.connect(masterGain);
    source.start();
  });
}

// 開場（由上往下滑 + 角色跳跳，約 7 秒）的背景音樂：每一關用自己的（LEVELS 裡的 introBgm）
// 太短會循環，太長會在開場結束時淡出；沒有音檔就不播
let introBgmSource = null;
let introBgmGain = null;
function playIntroBgm() {
  const name = LEVEL.introBgm;
  if (!name || !audioCtx || !soundsLoading) return;
  soundsLoading.then(function () {
    if (!isIntroPlaying || introBgmSource) return; // 已經被跳過了就不用播
    let used = name;
    for (let i = 0; i < 3 && used && !soundBuffers[used]; i++)
      used = SOUND_FALLBACK[used];
    if (!used || !soundBuffers[used] || audioCtx.state !== "running") return;
    introBgmSource = audioCtx.createBufferSource();
    introBgmSource.buffer = soundBuffers[used];
    introBgmSource.loop = true;
    introBgmGain = audioCtx.createGain();
    introBgmGain.gain.setValueAtTime(0, audioCtx.currentTime);
    introBgmGain.gain.linearRampToValueAtTime(
      SOUND_VOLUME[used] || 0.4,
      audioCtx.currentTime + 0.3,
    );
    introBgmSource.connect(introBgmGain);
    introBgmGain.connect(masterGain);
    introBgmSource.start();
  });
}
function stopIntroBgm(fadeSeconds) {
  if (!introBgmSource) return;
  const source = introBgmSource;
  const gain = introBgmGain;
  introBgmSource = null;
  introBgmGain = null;
  const now = audioCtx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(0, now + fadeSeconds);
  source.stop(now + fadeSeconds + 0.05);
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
    if (gameStartRequested) return; // 已經按下開始（例如點了大樓），不要再播封面音樂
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
    // 點在封面的大樓上（或用鍵盤選大樓）：那一下就要進遊戲了，不要開封面音樂
    if (e.target && e.target.closest && e.target.closest(".cover-tower"))
      return;
    if (
      e.clientX !== undefined &&
      typeof coverTowerAt === "function" &&
      coverTowerAt(e.clientX, e.clientY)
    )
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
function playJumpBoings(times) {
  (times || JUMP_BOING_TIMES_MS).forEach(function (ms, i) {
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
const planeTriggerHeight = LEVEL.planeHeight;
let planeTriggered = false;
// 開窗戶事件設定
const windowTriggerHeight = LEVEL.windowHeight;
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
  // 跑車只開在一條窄窄的路上：同一段高度裡，路旁可以放箭頭、果實、金條（放的時候會避開那條路，見 scPathHits）
  ["supercar", "arrow"],
  ["supercar", "fruit"],
  ["supercar", "fruit2"],
  ["supercar", "fruit3"],
  ["supercar", "goldbar1"],
  ["supercar", "goldbar2"],
  ["supercar", "goldbar3"],
  // 冷氣機（101）：箭頭可以在同一段高度，放的時候左右會避開（見 hazardHits）
  ["aircon1", "arrow"],
  ["aircon2", "arrow"],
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

// 觸發高度 triggerHeight 的「事件用塔身寬度」（畫面 px）：
// 有設參考關卡（eventSizeRef）就用參考塔身在同樣高度的寬度，否則用這一關自己的塔身寬
function getEventBuildingWidth(triggerHeight) {
  const screenW = gameScreen.clientWidth;
  if (eventSizeRef) {
    const row = Math.max(
      0,
      Math.min(
        eventSizeRef.h - 1,
        Math.floor(
          ((worldHeight - triggerHeight) / worldHeight) * eventSizeRef.h,
        ),
      ),
    );
    if (eventSizeRef.right[row] > eventSizeRef.left[row]) {
      return (
        ((eventSizeRef.right[row] - eventSizeRef.left[row]) / eventSizeRef.w) *
        screenW
      );
    }
  }
  const row = Math.max(
    0,
    Math.min(
      maskHeight - 1,
      Math.floor(((worldHeight - triggerHeight) / worldHeight) * maskHeight),
    ),
  );
  return ((buildingRight[row] - buildingLeft[row]) / maskWidth) * screenW;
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

  const buildingWidth = getEventBuildingWidth(triggerHeight);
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
  if (!window2Ready || window2Masks.length === 0) return WINDOW2.rows; // 遮罩還沒好：先用設定的範圍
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
  if (maxRow < 0) return WINDOW2.rows;
  window2BandRows = [
    (minRow / WIN2_MASK_H) * WIN2_H,
    ((maxRow + 1) / WIN2_MASK_H) * WIN2_H,
  ];
  return window2BandRows;
}

// 登記目前有的固定事件（窗戶）
// 第一個窗戶的圖和判定框：每一關可以在 LEVELS 裡用 window1 換掉（預設 101 的 windowsJ.gif）
const WINDOW1 = Object.assign(
  {
    src: "./img/windowsJ.gif",
    box: [611, 871, 554, 781],
    sound: "window_open",
  }, // windowsJ：窗戶實際位置 x 611～871、y 554～781
  LEVEL.window1 || {},
);
registerFixedEvent("window", "window", function () {
  return getFixedWindowBand(
    windowTriggerHeight,
    WINDOW1.box[2],
    WINDOW1.box[3],
  );
});
const ALEX_ENABLED = LEVEL.alex !== false; // 哈里發塔沒有 Alex
if (ALEX_ENABLED)
  registerFixedEvent("alex", "alex", function () {
    // Alex 的畫布和窗戶一樣大，只是整個往上平移（位置見 getAlexBottom）
    const rows = getAlexRows();
    const band = getFixedWindowBand(windowTriggerHeight, rows[0], rows[1]);
    if (!band) return null;
    // 畫布底部在 getAlexBottom()，畫布縮小 ALEX_SCALE 倍，所以範圍也要跟著縮
    const bottom = getAlexBottom();
    return [
      bottom + (band[0] - windowTriggerHeight) * ALEX_SCALE,
      bottom + (band[1] - windowTriggerHeight) * ALEX_SCALE,
    ];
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
    return loadSupercarFrames(); // 哈里發塔的跑車：第二台剛開局就出現，最先解碼
  })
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
    if (ALEX_ENABLED) return loadAlexMasks();
  })
  .then(function () {
    return null; // 跑車改成一開始就解碼（第二台剛開局就會出現），見下面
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
// 第二個窗戶事件（101：windowsWLWC.gif 舞獅探出來；哈里發塔：windowsCamel.gif 駱駝探出來；圖片在 LEVELS 的 window2）
// =========================
// 這個 GIF 的內容會隨影格變化（獅頭會晃動），所以和飛機一樣用「逐格的非透明像素」判定。
// 差別：這裡只解碼出碰撞遮罩，畫面仍用一般 <img> 播放
// （300 格全部存成圖片會太吃記憶體）
const window2TriggerHeight = LEVEL.window2Height; // 觸發高度：要在飛機（3000px）之前，可自行調整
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
    const response = await fetch(WINDOW2.src);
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
  playSound(WINDOW2.sound); // 舞獅鼓聲／駱駝叫聲
  windowImage2 = document.createElement("img");

  windowImage2.src = WINDOW2.src;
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

  const buildingWidth = getEventBuildingWidth(window2TriggerHeight);
  const centerX = (buildingLeftX + buildingRightX) / 2;

  // GIF 放在建築內部
  windowImage2.style.width = buildingWidth * 1.3 + "px";
  windowImage2.style.left = centerX + "px";

  // 固定在遊戲世界的觸發高度
  windowImage2.style.bottom = window2TriggerHeight + "px";

  windowImage2.onerror = function () {
    console.error(WINDOW2.src + " 載入失敗，請檢查圖片路徑");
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
  // 窗框位置寫在 LEVELS 的 window2.box（舞獅：x 690～984、y 419～656；駱駝：x 666～952、y 548～786）
  if (!window2Ready) {
    const box = WINDOW2.box; // [左, 右, 上, 下]（GIF 1728×1117 的像素）
    const frameLeft = rect.left + (rect.width * box[0]) / WIN2_W;
    const frameRight = rect.left + (rect.width * box[1]) / WIN2_W;
    const frameTop = rect.top + (rect.height * box[2]) / WIN2_H;
    const frameBottom = rect.top + (rect.height * box[3]) / WIN2_H;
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
  playSound(WINDOW1.sound); // 開窗聲（101：window_open；哈里發塔：window_a）
  windowImage = document.createElement("img");

  windowImage.src = WINDOW1.src;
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

  const buildingWidth = getEventBuildingWidth(windowTriggerHeight);
  const centerX = (buildingLeftX + buildingRightX) / 2;

  // GIF 放在建築內部
  windowImage.style.width = buildingWidth * 1.3 + "px";
  windowImage.style.left = centerX + "px";

  // 固定在遊戲世界的 6000px 高度
  windowImage.style.bottom = windowTriggerHeight + "px";

  windowImage.onerror = function () {
    console.error(WINDOW1.src + " 載入失敗，請檢查圖片路徑");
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
// Alex 的大小比例（1 = 和窗戶同樣大的畫布，原本的大小）。縮小時以畫布底部中央為基準，
// 碰撞判定、佔用的高度範圍都會跟著縮小。覺得太大改 0.8，覺得太小改 1.2
const ALEX_SCALE = 0.8; // 原本 1，覺得太大縮成 0.8 倍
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
  const imageWidth = windowGeometry.width * ALEX_SCALE; // 比窗戶小（ALEX_SCALE 倍）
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

// =========================
// 跑車事件（哈里發塔）：每局兩台車（LEVELS.burj.supercars），車子沿著塔身往上衝，撞到就失敗
// =========================
// 每台車一張 GIF：車子從畫布最下面開進來，往上衝出畫布，之後空白到下一輪。
// 位置：開局時用 placeSupercar() 一台一台找固定的地方（同樣的螢幕寬度每局都一樣），條件是
//   · 每一格車子的範圍都在塔身裡 → 不會開出建築外
//   · 車子會經過的高度不碰到窗戶、飛機（以及其他固定事件、另一台車），中間至少隔 EVENT_BAND_MARGIN
//   · 第二台車（剛開局就出現）：車子的路線要在角色頭頂上面，不會一開局就撞到人
//   · 上面如果太靠近窗戶：設 clipToNext，車子衝到窗戶下面一段就淡出（不會開進窗戶那一段）
// 顯示與碰撞：把每一格解碼成小圖＋碰撞遮罩（縮小 1/4），用 canvas 逐格畫、逐格判定；
//   瀏覽器不支援 ImageDecoder 時，改用一般 <img> 播 GIF，碰撞用每台車的 boxes 方框
const SC_LIST = LEVEL.supercars || [];
const SC_REF_W = 1728; // scale 的基準：畫布每 1px 在 1728 寬的畫面上是 scale px（兩台車一樣大）
const SC_GIF_FRAME_MS = 30; // 備援用 <img> 直接播 GIF 時，瀏覽器照 GIF 原本的速度播（改不了）
const SC_FADE = 220; // clipToNext 時，淡出的長度（畫布像素）

// 每台車的狀態
const supercars = SC_LIST.map(function (cfg, i) {
  return {
    cfg: cfg,
    id: i === 0 ? "supercar" : "supercar" + (i + 1),
    frameMs: 30 / (cfg.speed || 1), // speed 越小開越慢（1 = 原速）
    place: null, // { left, bottom, w, h, s, clipY }：畫布在世界裡的位置（left 是畫面 x）；clipY = 畫布上面切掉多少（畫布像素）
    el: null,
    ctx: null,
    frames: [],
    ready: false,
    failed: false,
    fallback: false,
    start: 0,
    lastFrame: -1,
    lastLoop: -1,
    lastCheck: -1,
    // 只跑一次：角色快到那段高度才發車（triggered），開到「最後一格還看得到完整車身」就停住（freezeIdx）
    triggered: false,
    freezeIdx: -1,
  };
});

// 發車時機：車子開進來的那個高度，進到畫面下方 35% 以上（角色看得到車子往上衝）
const SC_TRIGGER_VIEW = 0.35;

// 找「最後一格完整車身」：車子沒有被畫布頂（或淡出的地方）切到、車身高度還是完整的最後一格
// tops[i] / bottoms[i]：第 i 格車子的上下（畫布像素），沒有車 = null
function supercarFindFreeze(car, tops, bottoms) {
  const limit =
    (car.place && car.place.clipY ? car.place.clipY + SC_FADE : 0) + 4;
  let maxH = 0;
  for (let i = 0; i < tops.length; i++) {
    if (tops[i] !== null) maxH = Math.max(maxH, bottoms[i] - tops[i]);
  }
  let last = -1;
  for (let i = 0; i < tops.length; i++) {
    if (tops[i] === null) continue;
    if (tops[i] >= limit && bottoms[i] - tops[i] >= maxH * 0.92) last = i;
  }
  return last;
}

// 還沒解碼好時（或瀏覽器不支援逐格解碼）：用 boxes 先算一個停車格
function supercarFreezeFromBoxes(car) {
  const n = car.cfg.frames;
  const tops = new Array(n).fill(null);
  const bottoms = new Array(n).fill(null);
  car.cfg.boxes.forEach(function (b) {
    tops[b[0]] = b[3];
    bottoms[b[0]] = b[4];
  });
  return supercarFindFreeze(car, tops, bottoms);
}
let supercarReady = false; // 第一台車解碼好了沒（測試用）

// 跑車路線左右範圍（畫面 x）
function supercarPathScreenX(car) {
  const p = car.place;
  return [p.left + car.cfg.pathX[0] * p.s, p.left + car.cfg.pathX[1] * p.s];
}

// 車子會經過的高度（世界 px）：畫布底 ～ 畫布頂（上面切掉的不算）
function supercarBand(car) {
  const p = car.place;
  return [p.bottom, p.bottom + (car.cfg.h - p.clipY) * p.s];
}

// 一個方框（畫面 x0～x1、世界高度 y0～y1）有沒有碰到任何一台跑車開的那條路（pad：再多留多少 px）
function scPathHits(x0, x1, y0, y1, pad) {
  pad = pad || 0;
  return supercars.some(function (car) {
    if (!car.place) return false;
    const px = supercarPathScreenX(car);
    const band = supercarBand(car);
    return (
      x1 > px[0] - pad &&
      x0 < px[1] + pad &&
      y1 > band[0] - pad &&
      y0 < band[1] + pad
    );
  });
}

// 某個世界高度 y 的塔身左右邊界（畫面 x）：用輪廓圖「真的有畫到」的地方（不是放寬過的可爬範圍），
// 所以車子不會開到塔身外面；那一列沒有塔就回傳 null
function towerEdgesAt(y) {
  const row = Math.floor(((worldHeight - y) / worldHeight) * maskHeight);
  if (row < 0 || row >= maskHeight) return null;
  const d = buildingPixels.data;
  let l = -1;
  let r = -1;
  for (let x = 0; x < maskWidth; x++) {
    if (d[(row * maskWidth + x) * 4 + 3] >= 200) {
      if (l < 0) l = x;
      r = x;
    }
  }
  if (l < 0) return null;
  const W = gameScreen.clientWidth;
  return [(l / maskWidth) * W, ((r + 1) / maskWidth) * W];
}

// 畫布左下角放在 (left, bottom) 時，每一格的車子是不是都在塔身裡（clipY 以上切掉的不算）
// avoid：（選用）一個方框，車子任何一格都不能碰到（開局時角色站的地方）
function supercarFits(car, left, bottom, s, clipY, avoid) {
  const cfg = car.cfg;
  for (let i = 0; i < cfg.boxes.length; i++) {
    const b = cfg.boxes[i];
    const top = Math.max(b[3], clipY);
    if (top >= b[4]) continue;
    const x0 = left + b[1] * s;
    const x1 = left + b[2] * s;
    const yLo = bottom + (cfg.h - b[4]) * s;
    const yHi = bottom + (cfg.h - top) * s;
    if (
      avoid &&
      x1 > avoid.x0 &&
      x0 < avoid.x1 &&
      yHi > avoid.y0 &&
      yLo < avoid.y1
    )
      return false;
    for (let y = yLo; y <= yHi; y += 15) {
      const e = towerEdgesAt(y);
      if (!e || x0 < e[0] || x1 > e[1]) return false;
    }
  }
  return true;
}

// 第 bottom ～ bottom+h 這段高度，往上碰到的第一個「不能重疊」的事件的下緣（找不到 = Infinity）
function supercarNextBlockAbove(car, bottom) {
  let next = Infinity;
  getAllEventBands().forEach(function (o) {
    if (o.id === car.id || eventsMayOverlap("supercar", o.kind)) return;
    if (o.lo > bottom) next = Math.min(next, o.lo);
  });
  const corridor = getPlaneCorridor();
  if (corridor[0] > bottom) next = Math.min(next, corridor[0]);
  return next;
}

function placeSupercar() {
  if (!buildingPixels) return;
  supercars.forEach(placeOneSupercar);
}

function placeOneSupercar(car) {
  const cfg = car.cfg;
  const W = gameScreen.clientWidth;
  const s = (W / SC_REF_W) * cfg.scale; // 畫布 1px → 畫面幾 px
  const w = cfg.w * s;
  const fullH = cfg.h * s;
  const corridor = getPlaneCorridor();
  const centerLeft = (W - w) / 2;
  const top = Math.min(
    cfg.searchTo + fullH,
    (isFinite(winY) ? winY : worldHeight) - 300,
  );
  // 開局角色站的地方（加一點空間）：車子不能開過這裡
  let avoid = null;
  if (cfg.abovePlayer) {
    const ph = player.offsetHeight || 300;
    const pw = player.offsetWidth || 200;
    avoid = {
      x0: playerX - pw,
      x1: playerX + pw,
      y0: -100,
      y1: playerY + ph + 80,
    };
  }
  for (let bottom = cfg.searchFrom; bottom <= cfg.searchTo; bottom += 25) {
    // 上面太靠近其他事件時，車子開到那裡之前就淡出（clipToNext）；不然整張畫布都要放得下
    let clipY = 0;
    if (cfg.clipToNext) {
      const limit = supercarNextBlockAbove(car, bottom) - EVENT_BAND_MARGIN;
      if (bottom + fullH > limit)
        clipY = Math.ceil((bottom + fullH - limit) / s);
      if (clipY > cfg.h * (cfg.maxClip || 0.25)) continue; // 切太多車子就看不到了：換個高度
    }
    const h = (cfg.h - clipY) * s;
    if (bottom + h > top) break;
    if (
      bottom + h + EVENT_BAND_MARGIN > corridor[0] &&
      bottom - EVENT_BAND_MARGIN < corridor[1]
    )
      continue;
    if (!isEventBandFree("supercar", bottom, bottom + h, car.id)) continue;
    // 左右挪一挪，找一個整條路線都在塔身裡的位置（越靠中間越好）
    for (let d = 0; d <= 500; d += 10) {
      const tries = d === 0 ? [0] : [d, -d];
      for (let t = 0; t < tries.length; t++) {
        const left = centerLeft + tries[t];
        if (supercarFits(car, left, bottom, s, clipY, avoid)) {
          car.place = {
            left: left,
            bottom: bottom,
            w: w,
            h: fullH,
            s: s,
            clipY: clipY,
          };
          registerFixedEvent(car.id, "supercar", function () {
            return supercarBand(car);
          });
          console.log(
            "跑車位置（" +
              cfg.src +
              "）：高度 " +
              Math.round(bottom) +
              "～" +
              Math.round(bottom + h) +
              "px，",
            "畫布左邊 x " +
              Math.round(left) +
              "（縮放 " +
              s.toFixed(3) +
              "）" +
              (clipY ? "，上面淡出 " + clipY + " 畫布 px" : ""),
          );
          if (car.freezeIdx < 0) car.freezeIdx = supercarFreezeFromBoxes(car);
          createSupercarElement(car);
          return;
        }
      }
    }
  }
  console.warn("找不到放跑車的位置（" + cfg.src + "），這一局沒有這台車");
}

function createSupercarElement(car) {
  const cfg = car.cfg;
  const p = car.place;
  car.fallback = !car.ready && (!("ImageDecoder" in window) || car.failed);
  if (!car.fallback) {
    // 用 canvas 一格一格畫，碰撞和畫面永遠是同一格。
    // 還沒解碼完之前 canvas 是空的：車子不出現，也不會撞人
    car.el = document.createElement("canvas");
    car.el.width = cfg.w;
    car.el.height = cfg.h;
    car.ctx = car.el.getContext("2d");
  } else {
    // 備援：瀏覽器不支援逐格解碼，直接播 GIF；圖載好的那一刻才開始計時，方框碰撞才對得上
    car.ctx = null;
    car.el = document.createElement("img");
    // （這個模式 GIF 會一直重播，沒辦法停在最後一格；發車前先藏起來）
    car.el.style.visibility = "hidden";
  }
  car.el.className = "supercar-event";
  car.el.style.left = p.left + "px";
  car.el.style.bottom = p.bottom + "px";
  car.el.style.width = p.w + "px";
  car.el.style.height = p.h + "px";
  if (p.clipY) {
    // 上面切掉的地方：透明；再往下 SC_FADE 慢慢淡進來（車子衝上去時像是淡出）
    const a = (p.clipY / cfg.h) * 100;
    const b = ((p.clipY + SC_FADE) / cfg.h) * 100;
    const mask =
      "linear-gradient(to bottom, transparent " + a + "%, #000 " + b + "%)";
    car.el.style.webkitMaskImage = mask;
    car.el.style.maskImage = mask;
  }
  planeLayer.appendChild(car.el);
  car.lastFrame = -1;
  car.lastCheck = -1;
  if (car.triggered) startSupercarRun(car); // 解碼失敗換成 <img> 時，已經發車的就照樣開
}

// 發車：從第 0 格開始跑（只跑一次）
function startSupercarRun(car) {
  car.triggered = true;
  car.start = performance.now();
  car.lastFrame = -1;
  car.lastCheck = -1;
  if (car.fallback && car.el) {
    car.el.src = car.cfg.src + "?run=" + Date.now(); // 重新載入，GIF 才會從第一格開始
    car.el.style.visibility = "";
  }
  if (timerRunning && !endingStarted) playSound(car.cfg.sound || "supercar");
}

// 解碼每一格：只留車子那一小塊圖，加上碰撞遮罩（縮小 1/4）
async function loadOneSupercar(car) {
  const cfg = car.cfg;
  if (!("ImageDecoder" in window)) return;
  try {
    const res = await fetch(cfg.src);
    if (!res.ok) throw new Error(cfg.src + " 找不到");
    const decoder = new ImageDecoder({
      data: await res.arrayBuffer(),
      type: "image/gif",
    });
    await decoder.tracks.ready;
    await decoder.completed;
    const count = decoder.tracks.selectedTrack.frameCount;
    const MW = Math.round(cfg.w / 4);
    const MH = Math.round(cfg.h / 4);
    const mc = document.createElement("canvas");
    mc.width = MW;
    mc.height = MH;
    const mctx = mc.getContext("2d", { willReadFrequently: true });
    const frames = [];
    for (let i = 0; i < count; i++) {
      const r = await decoder.decode({ frameIndex: i });
      const bmp = await createImageBitmap(r.image);
      r.image.close();
      mctx.clearRect(0, 0, MW, MH);
      mctx.drawImage(bmp, 0, 0, MW, MH);
      const data = mctx.getImageData(0, 0, MW, MH).data;
      let x0 = MW,
        y0 = MH,
        x1 = -1,
        y1 = -1;
      const mask = new Uint8Array(MW * MH);
      for (let q = 0; q < mask.length; q++) {
        const al = data[q * 4 + 3];
        mask[q] = al;
        if (al > 20) {
          const px = q % MW;
          const py = (q / MW) | 0;
          if (px < x0) x0 = px;
          if (px > x1) x1 = px;
          if (py < y0) y0 = py;
          if (py > y1) y1 = py;
        }
      }
      if (x1 < 0) {
        bmp.close();
        frames.push(null);
        continue;
      }
      const cx = Math.max(0, x0 * 4 - 8);
      const cy = Math.max(0, y0 * 4 - 8);
      const cw = Math.min(cfg.w - cx, (x1 + 1) * 4 + 8 - cx);
      const ch = Math.min(cfg.h - cy, (y1 + 1) * 4 + 8 - cy);
      frames.push({
        bmp: await createImageBitmap(bmp, cx, cy, cw, ch),
        x: cx,
        y: cy,
        mask: mask,
        top: y0 * 4, // 車子上下（畫布像素）：找停車格用
        bottom: (y1 + 1) * 4,
      });
      bmp.close();
    }
    car.frames = frames;
    car.mw = MW;
    car.mh = MH;
    car.freezeIdx = supercarFindFreeze(
      car,
      frames.map(function (f) {
        return f ? f.top : null;
      }),
      frames.map(function (f) {
        return f ? f.bottom : null;
      }),
    );
    car.ready = true;
    if (car === supercars[0]) supercarReady = true;
    console.log(
      "跑車解碼完成（" + cfg.src + "）：",
      count,
      "格，停在第",
      car.freezeIdx,
      "格",
    );
    car.lastFrame = -1;
    car.lastCheck = -1;
  } catch (e) {
    console.error(
      "跑車 GIF 解碼失敗（" + cfg.src + "；若用 file:// 開啟請改用本機伺服器）",
      e,
    );
    car.failed = true;
    if (car.el && car.el.tagName === "CANVAS") {
      const old = car.el;
      createSupercarElement(car);
      old.remove();
    }
  }
}

// 解碼順序：越早會碰到的車越先解碼（剛開局就出現的那台先）
async function loadSupercarFrames() {
  const order = supercars.slice().sort(function (a, b) {
    return (a.cfg.searchFrom || 0) - (b.cfg.searchFrom || 0);
  });
  for (let i = 0; i < order.length; i++) await loadOneSupercar(order[i]);
}

function supercarFrameMs(car) {
  return car.fallback ? SC_GIF_FRAME_MS : car.frameMs;
}
function supercarFrameCount(car) {
  return car.ready ? car.frames.length : car.cfg.frames;
}
// 現在是第幾格：還沒發車 = -1；開到停車格之後就一直停在那一格（只跑一次）
function supercarFrameIndex(car, now) {
  if (!car.triggered) return -1;
  const ms = supercarFrameMs(car);
  const idx = Math.floor((now - car.start) / ms);
  const stop = car.freezeIdx >= 0 ? car.freezeIdx : supercarFrameCount(car) - 1;
  return Math.min(idx, stop);
}

// 每個 frame：每台車畫目前這一格；車子剛開進來、而且角色在附近時，播引擎聲
function updateSupercar() {
  const now = performance.now();
  supercars.forEach(function (car) {
    if (!car.el || !car.el.isConnected) return;
    if (!car.ready && !car.fallback) return; // 還在解碼：先不出現
    // 還沒發車：等計時開始、而且角色快到那段高度（車子開進來的地方進到畫面裡）
    if (!car.triggered) {
      if (!timerRunning || endingStarted) return;
      if (
        playerY + gameScreen.clientHeight * SC_TRIGGER_VIEW <
        car.place.bottom
      )
        return;
      startSupercarRun(car);
    }
    const idx = supercarFrameIndex(car, now);
    if (!car.ctx || idx < 0 || idx === car.lastFrame) return;
    car.ctx.clearRect(0, 0, car.cfg.w, car.cfg.h);
    const f = car.frames[idx];
    if (f) car.ctx.drawImage(f.bmp, f.x, f.y);
    car.lastFrame = idx;
  });
}

// 角色有沒有碰到任何一台車：檢查「當下這一格」，以及上次檢查之後跳過的格子
// （畫面卡一下時車子會一次跳好幾格，只看當下那格可能剛好穿過角色）
function checkSupercarCollision(playerRect) {
  // 身體判定框：左右各內縮 12%、上下各 6%（角色圖四周有一點透明邊）
  const left = playerRect.left + playerRect.width * 0.12;
  const right = playerRect.right - playerRect.width * 0.12;
  const top = playerRect.top + playerRect.height * 0.06;
  const bottom = playerRect.bottom - playerRect.height * 0.06;
  const now = performance.now();
  return supercars.some(function (car) {
    if (!car.el || !car.el.isConnected) return false;
    if (!car.ready && !car.fallback) return false; // 還在解碼，車子還沒出現
    const rect = car.el.getBoundingClientRect();
    if (rect.width === 0) return false;
    const idx = supercarFrameIndex(car, now);
    if (idx < 0) return false; // 還沒發車
    let from = idx;
    if (car.lastCheck >= 0 && idx > car.lastCheck && idx - car.lastCheck <= 6) {
      from = car.lastCheck + 1; // 中間跳過的格子也補檢查（最多 6 格）
    }
    car.lastCheck = idx;
    for (let i = from; i <= idx; i++) {
      if (supercarFrameHits(car, i, rect, left, right, top, bottom))
        return true;
    }
    return false; // 停住之後 idx 一直是停車格：碰到照樣算失敗
  });
}

function supercarFrameHits(car, idx, rect, left, right, top, bottom) {
  const cfg = car.cfg;
  // 上面淡出的地方不算（淡到一半以上才算碰到）
  const clipScreenY =
    rect.top + ((car.place.clipY + SC_FADE / 2) / cfg.h) * rect.height;
  if (car.place.clipY) top = Math.max(top, clipScreenY);
  if (bottom <= top) return false;
  if (!car.ready) {
    // 備援：用量好的方框（找最接近的一格）
    let box = null;
    for (let i = 0; i < cfg.boxes.length; i++) {
      if (Math.abs(cfg.boxes[i][0] - idx) <= 1) box = cfg.boxes[i];
    }
    if (!box) return false;
    const k = rect.width / cfg.w;
    return (
      right > rect.left + box[1] * k &&
      left < rect.left + box[2] * k &&
      bottom > rect.top + box[3] * k &&
      top < rect.top + box[4] * k
    );
  }
  const f = car.frames[idx];
  if (!f) return false;
  const MW = car.mw;
  const MH = car.mh;
  const sx = Math.max(0, Math.floor(((left - rect.left) / rect.width) * MW));
  const sy = Math.max(0, Math.floor(((top - rect.top) / rect.height) * MH));
  const ex = Math.min(MW, Math.ceil(((right - rect.left) / rect.width) * MW));
  const ey = Math.min(MH, Math.ceil(((bottom - rect.top) / rect.height) * MH));
  if (ex <= sx || ey <= sy) return false;
  for (let y = sy; y < ey; y++) {
    const row = y * MW;
    for (let x = sx; x < ex; x++) {
      if (f.mask[row + x] > 20) return true;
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

// 角色開局的位置：畫面正中央；如果正中央站不住（塔的中心不在畫面中央），改站塔身中心
function placePlayerAtStart() {
  if (playerY !== 0) return; // 已經開始爬就不動
  let x = gameScreen.clientWidth / 2;
  if (buildingPixels && !isPlayerInsideBuilding(x, 0, BODY_RATIO)) {
    const cx = getBuildingCenterX(0);
    if (cx !== null) x = cx;
  }
  playerX = x;
  lastPlayerLeft = null; // 讓 movePlayer 把新位置寫上去
  player.style.left = playerX + "px";
  console.log(
    "角色開局位置 x =",
    Math.round(playerX),
    "（畫面寬",
    gameScreen.clientWidth,
    "，塔身中心",
    Math.round(getBuildingCenterX(0) || -1),
    "）",
  );
}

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

  // 需要參考塔身（可走寬度上限、事件大小）的關卡，等它讀完再繼續
  if (eventSizeRefDone) {
    finishMaskSetup();
  } else {
    onEventSizeRefDone = finishMaskSetup;
  }
};

// 套用這一關的「可走寬度規則」：只改 buildingLeft / buildingRight（角色、箭頭、事件用的範圍）
function applyWidthRule() {
  const rule = LEVEL.widthRule;
  if (!rule) return;
  const screenW = gameScreen.clientWidth;
  const axis = (maskWidth - 1) / 2; // 塔的中軸（畫面正中央）
  const ref = rule.capRef && eventSizeRef ? eventSizeRef : null;
  // 下限：可走距離 minWalkPx（以 1728 寬計，依畫面寬縮放）+ 身體寬度
  const minRowPx = rule.minWalkPx
    ? rule.minWalkPx * (screenW / 1728) + player.offsetWidth * BODY_RATIO
    : 0;
  const minRowMask = (minRowPx / screenW) * maskWidth;
  const slackMask = rule.slackPx
    ? ((rule.slackPx * (screenW / 1728)) / screenW) * maskWidth
    : 0;
  let capped = 0;
  let widened = 0;

  // 照階梯切：用 LEVELS 裡的 walkSteps 取代輪廓圖算出來的左右邊界（邊緣不會因為手繪的鋸齒而忽寬忽窄）
  let stepped = 0;
  if (LEVEL.walkSteps && LEVEL.walkRef) {
    // 先找出塔在輪廓圖裡的範圍（最上、最下、最左、最右）
    let top = -1;
    let bottom = -1;
    let minL = Infinity;
    let maxR = -1;
    for (let row = 0; row < maskHeight; row++) {
      if (buildingLeft[row] === undefined || buildingRight[row] < 0) continue;
      if (top < 0) top = row;
      bottom = row;
      minL = Math.min(minL, buildingLeft[row]);
      maxR = Math.max(maxR, buildingRight[row]);
    }
    if (top >= 0) {
      const sx = (maxR - minL + 1) / LEVEL.walkRef.w; // 參考圖 1px = 輪廓圖幾 px
      const sy = (bottom - top + 1) / LEVEL.walkRef.h;
      for (let row = top; row <= bottom; row++) {
        const refY = (row - top + 0.5) / sy;
        const step = LEVEL.walkSteps.find(function (s) {
          return refY >= s[0] && refY < s[1];
        });
        if (!step) continue;
        buildingLeft[row] = Math.floor(minL + step[2] * sx);
        buildingRight[row] = Math.ceil(minL + (step[3] + 1) * sx - 1);
        stepped++;
      }
    }
  }

  // 補洞：塔頂到地面之間，如果有某一列沒有任何不透明的像素（尖塔太細、半透明、輪廓圖有縫），
  // 角色爬到那裡會被判定「沒有建築」而卡住。用上下最近的兩列平均補起來
  let filled = 0;
  if (rule.fillGaps) {
    const hasRow = function (r) {
      return buildingLeft[r] !== undefined && buildingRight[r] >= 0;
    };
    let firstRow = 0;
    while (firstRow < maskHeight && !hasRow(firstRow)) firstRow++;
    for (let row = firstRow + 1; row < maskHeight; row++) {
      if (hasRow(row)) continue;
      let below = row + 1;
      while (below < maskHeight && !hasRow(below)) below++;
      const above = row - 1; // 上面那列一定有（剛補過或本來就有）
      const src = below < maskHeight ? below : above;
      buildingLeft[row] = Math.round(
        (buildingLeft[above] + buildingLeft[src]) / 2,
      );
      buildingRight[row] = Math.round(
        (buildingRight[above] + buildingRight[src]) / 2,
      );
      filled++;
    }
  }

  for (let row = 0; row < maskHeight; row++) {
    if (buildingLeft[row] === undefined || buildingRight[row] < 0) continue;
    const worldY = worldHeight - (row / maskHeight) * worldHeight;
    let L = buildingLeft[row];
    let R = buildingRight[row];

    // 上限：底部不要比參考塔身寬
    if (ref && rule.capBelowWorldY && worldY < rule.capBelowWorldY) {
      const refRow = Math.min(
        ref.h - 1,
        Math.max(0, Math.round((row / maskHeight) * ref.h)),
      );
      if (ref.right[refRow] > ref.left[refRow]) {
        const refW =
          ((ref.right[refRow] - ref.left[refRow]) / ref.w) * maskWidth;
        if (R - L > refW) {
          const c = (L + R) / 2;
          L = Math.ceil(c - refW / 2);
          R = Math.floor(c + refW / 2);
          capped++;
        }
      }
    }
    // 下限：只改塔頂禁止區域以下的列；太窄的列往左右兩邊撐到 minRowMask（以中軸對稱）
    const imageY = (row / maskHeight) * MAP_H;
    if (minRowMask && imageY > BLOCK_TOP_IMAGE_Y && R - L < minRowMask) {
      L = Math.min(L, Math.floor(axis - minRowMask / 2));
      R = Math.max(R, Math.ceil(axis + minRowMask / 2));
      widened++;
    }
    // 放寬：左右各多給 slackPx（判定不要卡得那麼死）
    if (slackMask) {
      L = Math.max(0, Math.floor(L - slackMask));
      R = Math.min(maskWidth - 1, Math.ceil(R + slackMask));
    }
    buildingLeft[row] = L;
    buildingRight[row] = R;
  }
  console.log(
    "可走寬度規則：照階梯切",
    stepped,
    "列、補洞",
    filled,
    "列、縮窄",
    capped,
    "列、撐寬",
    widened,
    "列",
  );
}

let maskSetupDone = false;
function finishMaskSetup() {
  if (maskSetupDone) return;
  maskSetupDone = true;
  applyWidthRule();
  console.log("圖片尺寸：", maskWidth, maskHeight);
  console.log("101 輪廓資料筆數：", buildingLeft.length);
  console.log("安全位置測試：");

  [0.1, 0.3, 0.5, 0.7, 0.9].forEach((ratio) => {
    console.log(
      ratio,
      isSafePosition(gameScreen.clientWidth / 2, worldHeight * ratio),
    );
  });
  // 一開始角色站在畫面正中央（輪廓圖讀完才知道哪裡站得住，所以在這裡擺）
  placePlayerAtStart();
  // 輪廓讀完後，算出「登頂」的高度
  winY = findTopClimbY();
  console.log("登頂高度 winY：", winY, "（世界高度", worldHeight, "）");
  // 跑車要最先放（佔一大段高度），果實、箭頭、金幣都會避開它
  placeSupercar();

  // 先把果實、箭頭的位置排好，再放金幣：
  // 果實要先放：箭頭的活動範圍很高（每個約 860px），先放箭頭會把 4000～5000px 擠滿，
  // 導致星星或惡魔果實找不到位置而整局沒有；果實先放，箭頭再避開它們就不會缺
  // 金幣最後放，才能避開它們（至少隔 COIN_EVENT_GAP），也才能把幾組金幣放在危險附近引誘玩家
  fruitsPlaced = placeFruits();
  arrowsPlaced = placeArrows();
  createCoins();
  placeSecondMagnet(); // 金幣放好之後，再在金幣最密集的地方旁邊放第二顆磁鐵

  console.log("目前生成的金幣總數：", coins.length);
  console.log("金幣圖層高度：", coinLayer.clientHeight);

  if (PERF_FLAGS.has("walk")) showWalkDebug();
}

// 【可爬範圍檢查】網址加 ?walk=1（哈里發塔：?level=burj&walk=1）
//   綠色：角色身體（BODY_RATIO 那一截）可以待的左右範圍，一段一段的 div
//   紅色：頂端禁止攀爬區域；黃線：登頂高度（角色腳底到這裡就成功）
function showWalkDebug() {
  const screenW = gameScreen.clientWidth;
  let start = 0;
  let count = 0;
  for (let row = 1; row <= maskHeight; row++) {
    const same =
      row < maskHeight &&
      buildingLeft[row] === buildingLeft[start] &&
      buildingRight[row] === buildingRight[start];
    if (same) continue;
    if (buildingLeft[start] !== undefined && buildingRight[start] >= 0) {
      const topY = worldHeight - (start / maskHeight) * worldHeight;
      const bottomY = worldHeight - (row / maskHeight) * worldHeight;
      const div = document.createElement("div");
      div.style.cssText =
        "position:absolute;pointer-events:none;z-index:3;" +
        "background:rgba(0,255,120,0.22);outline:1px solid rgba(0,140,70,0.9);" +
        "left:" +
        (buildingLeft[start] / maskWidth) * screenW +
        "px;width:" +
        ((buildingRight[start] - buildingLeft[start]) / maskWidth) * screenW +
        "px;bottom:" +
        bottomY +
        "px;height:" +
        (topY - bottomY) +
        "px;";
      planeLayer.appendChild(div);
      count++;
    }
    start = row;
  }
  document.querySelectorAll(".block-zone").forEach(function (d) {
    d.style.background = "rgba(255,0,0,0.3)";
  });
  const winLine = document.createElement("div");
  winLine.style.cssText =
    "position:absolute;left:0;width:100%;height:4px;background:#ffd400;" +
    "pointer-events:none;z-index:3;bottom:" +
    (winY - WIN_TOLERANCE) +
    "px;";
  winLine.innerHTML =
    '<span style="position:absolute;left:12px;bottom:6px;font:700 16px var(--font-cute);' +
    'color:#000;background:#ffd400;padding:2px 6px;">登頂線（角色腳底到這裡就成功）</span>';
  planeLayer.appendChild(winLine);
  console.log("可爬範圍檢查：畫了", count, "個區塊");
}

// 開始載入圖片
// 非預設關卡：換上這一關的背景圖
if (LEVEL.background) {
  gameScreen.style.backgroundImage = 'url("' + LEVEL.background + '")';
}
// 【找卡頓用的測試開關】網址後面加參數，一次關掉一樣東西，看左下角的 FPS 有沒有變高：
//   ?nomask=1  不用遮罩裁切金幣圖層     ?nobg=1  背景圖拿掉（只剩純色）
//   ?nocoins=1 隱藏金幣、果實圖層       ?noevents=1 隱藏窗戶、飛機、鳥等事件圖層
//   ?noarrows=1 隱藏箭頭圖層            可以用 & 一起加，例如 ?level=burj&fps=1&nomask=1
const PERF_FLAGS = (function () {
  try {
    return new URLSearchParams(location.search);
  } catch (e) {
    return new URLSearchParams("");
  }
})();
if (PERF_FLAGS.has("nobg")) {
  gameScreen.style.backgroundImage = "none";
  gameScreen.style.backgroundColor = "#8cced8";
}
if (PERF_FLAGS.has("nocoins")) coinLayer.style.display = "none";
if (PERF_FLAGS.has("noevents")) planeLayer.style.display = "none";
// 金幣圖層的遮罩（把金幣裁在塔身範圍內）：金幣本來就只放在塔身裡面（離邊緣至少 30px），
// 這層遮罩幾乎沒有作用，卻要讓瀏覽器對整個超高的圖層一直重畫（100 個會動的金幣在裡面），很吃效能。
// 所以預設關掉；想開回來把 COIN_LAYER_MASK 改成 true，或網址加 ?mask=1
const COIN_LAYER_MASK = false;
if (PERF_FLAGS.has("nomask") || (!COIN_LAYER_MASK && !PERF_FLAGS.has("mask"))) {
  coinLayer.style.maskImage = "none";
  coinLayer.style.webkitMaskImage = "none";
} else {
  coinLayer.style.maskImage = 'url("' + LEVEL.mask + '")';
  coinLayer.style.webkitMaskImage = 'url("' + LEVEL.mask + '")';
}
buildingMask.src = LEVEL.mask;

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
// 實際使用的禁止區域下緣（圖片 y）：LEVELS 的 blockTopImageY 再往上推 winRaisePx（世界 px 換成圖片 y）
const BLOCK_TOP_IMAGE_Y = Math.max(
  0,
  LEVEL.blockTopImageY - ((LEVEL.winRaisePx || 0) / worldHeight) * MAP_H,
);

const blockZones = [
  // 只保留最頂端的保險：天線平台（約 y 117）以上不能爬
  // 塔冠兩側等位置由「建築輪廓」自動限制，不需要手動切
  { x1: 0, x2: 308, top: 0, bottom: BLOCK_TOP_IMAGE_Y },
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
const COIN_TOP_IMAGE_Y = LEVEL.coinTopImageY; // 金幣最高到 101 圖片的這個 y（塔冠上緣，再上去角色爬不到）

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
  // 跑車開過的那一條路：不放金幣（路旁可以放）；也算危險，會在下面放金幣引誘
  supercars.forEach(function (car) {
    if (!car.place) return;
    const p = supercarPathScreenX(car);
    const band = supercarBand(car);
    zones.push({
      x1: p[0] - gap,
      x2: p[1] + gap,
      y1: band[0] - gap,
      y2: band[1] + gap,
      bait: true,
      cx: (p[0] + p[1]) / 2,
    });
  });
  fruits.forEach(function (f) {
    const sw = f.def.swing || 0; // 左右移動的金條：整段移動範圍都不放金幣
    zones.push({
      x1: f.baseX - f.size / 2 - sw - gap,
      x2: f.baseX + f.size / 2 + sw + gap,
      y1: f.y - gap,
      y2: f.y + f.size + gap,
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

      // 這一關有調整可走寬度時，金幣也不能放在角色走不到的地方
      if (pixelX < buildingLeft[pixelY] || pixelX > buildingRight[pixelY]) {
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
const COIN_FX_SPARKLES = 5; // 星星數量（原本 9 個；吃金幣時一次要建立很多動畫，少一點比較不卡）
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

// layer：（選用）特效要放在哪一層；沒給就放在遊戲的事件圖層（跟著鏡頭走）
function spawnCoinPop(coinX, coinY, layer) {
  const fxLayer = layer || planeLayer;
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
    fxLayer.appendChild(el);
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
  const LINES = 4; // 放射線數量（原本 8 條）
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

      collectedCoins = Math.min(totalCoins, collectedCoins + 1); // 最多 100 枚，到了就不再增加
      onCoinCombo(); // 2 秒內連吃 5 枚 → COMBO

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

  // 檢查跑車：只判定「當下這一格」中車子的部分
  if (checkSupercarCollision(playerRect)) {
    startEnding("被跑車撞到！");
    return;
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

  // 檢查從天上掉下來的東西（金條、冷氣機）
  if (checkFallingGoldCollision()) {
    startEnding(FALL_CFG.reason || "被砸到！");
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

    // 窗戶判定框：窗戶在 GIF（1728×1117）裡的位置固定不動，直接用 WINDOW1.box 的範圍
    const WINDOW_PX = {
      x1: WINDOW1.box[0],
      x2: WINDOW1.box[1],
      y1: WINDOW1.box[2],
      y2: WINDOW1.box[3],
    };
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
  // 這個角色有自己的摔落動畫（CHARACTERS 的 lose）就用它，否則用 he 的 lose.gif
  const cfg = CHARACTERS[currentCharacterId].lose || {
    src: "./img/lose.gif",
    canvasW: LOSE_CANVAS_W,
    cx: LOSE_CHAR_CENTER_X,
    startCY: LOSE_CHAR_START_CENTER_Y,
    showW: LOSE_BG_WIDTH,
    playMs: LOSE_GIF_PLAY_MS,
  };
  const scale = cfg.showW / cfg.canvasW;

  // 角色目前在畫面上的位置
  const rect = player.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;

  const loseImage = document.createElement("img");
  loseImage.src = cfg.src;
  loseImage.style.cssText =
    "position:fixed;max-width:none;height:auto;pointer-events:none;z-index:900;" +
    "width:" +
    cfg.showW +
    "px;" +
    "left:" +
    (centerX - cfg.cx * scale) +
    "px;" +
    "top:" +
    (centerY - cfg.startCY * scale) +
    "px;";
  document.body.appendChild(loseImage);

  // 原本的角色整個隱藏，由摔落動畫接手
  player.style.backgroundImage = "none";
  player.style.visibility = "hidden";

  setTimeout(function () {
    loseImage.remove();
  }, cfg.playMs);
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
      playLoopBgm("lose_bgm"); // 失敗音樂（loose）播完、文字消失時，背景音樂淡入（循環）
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
  const winCfg = CHARACTERS[currentCharacterId].win;
  playJumpBoings(
    winCfg ? winCfg.boings : CHARACTERS[currentCharacterId].introBoings,
  );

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
  applyCharScale(false);
  if (winCfg) {
    // 這個角色有專屬的登頂動畫：縮放到 showH 高，角色中心對準框的中間、腳底對準框的底部
    const k = winCfg.showH / winCfg.charH;
    const boxW = player.offsetWidth;
    const boxH = player.offsetHeight;
    player.style.backgroundSize = winCfg.canvasW * k + "px auto";
    player.style.backgroundPosition =
      boxW / 2 -
      winCfg.cx * k +
      "px " +
      (boxH - (winCfg.footLift || 0) - winCfg.bottom * k) +
      "px";
    player.style.backgroundImage = 'url("' + winCfg.src + '")';
  } else {
    player.style.backgroundImage = 'url("' + charJumpSrc() + '")';
  }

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
// 登頂成功：過場（彩帶 → 白光 → 結算畫面）與結算畫面
// =========================
// 流程：在頂端跳躍（結束前 0.9 秒先炸出彩帶）→ 畫面閃白光 → 白光最亮時換成結算畫面
//       → 左下草地上是自己選的角色在跳 → 獎狀從畫面上方掉下來，歪 15 度停在右邊
//       → 金幣數、使用時間、排名一個一個跳出來（日期一落地就寫上）→ 出現 replay 按鈕
// 所有位置都用背景圖（和封面同一張 cover.gif，1728×1117）的像素座標，會跟著視窗一起縮放
// 背景和封面一樣：cover.gif + 101、哈里發塔（只是照片，不能點、沒有 hover，見 addCoverTowersSnapshot）
const SUCCESS_BG_SRC = "./img/cover.gif"; // 結算畫面背景（和封面同一張）
const SUCCESS_CERT_SRC = "./img/certificate.png"; // 獎狀（3034×3781，上面已經印好標籤）
const SUCCESS_W = 1728;
const SUCCESS_H = 1117;
// 左下草地上的角色：位置、大小和封面上的人物一樣（中心 x 418、腳底 y 1059、高 737）
const SUCCESS_CHAR = { centerX: 418, bottomY: 1059, height: 737 };
// 每個角色用哪一張動畫，以及角色在那張 GIF 第一格裡的中心 x、腳底 y、身高（原始像素）
const SUCCESS_CHAR_GIFS = {
  he: {
    src: "./img/he_jumpjump.gif",
    canvasW: 1728,
    cx: 895.5,
    bottom: 1091,
    charH: 407,
  },
  she: {
    src: "./img/she_jumpjump02.gif",
    canvasW: 1728,
    cx: 412.5,
    bottom: 968,
    charH: 690,
  },
};
// 獎狀最後停的位置（中心）、大小、角度
const SUCCESS_CERT = {
  centerX: 1200,
  centerY: 540,
  height: 820, // 顯示高度（寬度照圖片比例）
  angle: 15, // 往右歪幾度
  dropMs: 1200, // 從上面掉下來花多久
};
// 獎狀上要寫字的位置（獎狀圖 3034×3781 的像素）：x = 文字左邊、y = 文字中心
const CERT_IMG_W = 3034;
const CERT_IMG_H = 3781;
const CERT_FIELDS = {
  coins: { x: 1720, y: 1510 }, // EARN GOLD COINS : 後面
  time: { x: 1135, y: 1804 }, // USE TIME : 後面
  rank: { x: 1090, y: 2102 }, // RANKING : 後面
  date: { cx: 2181, y: 3205 }, // DATE 那條線上面（置中）
  fontSize: 110, // 字的大小（獎狀圖的像素；標籤字大約 85）
};
// 「合格」印章（stamp.png，922×923）：蓋在獎狀上原本畫印章的位置（獎狀圖的像素）
const SUCCESS_STAMP_SRC = "./img/stamp.png";
const CERT_STAMP = { x: 417, y: 2392, w: 922, h: 923 };
const STAMP_DELAY_MS = 500; // 排名寫上去之後，多久蓋章
const STAMP_DOWN_MS = 260; // 印章壓下去的時間（越短越用力）

// 返回按鈕（背景圖座標）：排名跑完之後，出現在排行榜正下方
// 大小和失敗畫面（強者的殞落）的 replay 一樣：style.css 的 .replay-button img（400px）
const SUCCESS_REPLAY = { x: 1200, y: 930 };
const SUCCESS_REPLAY_W = 340; // 結算畫面的 replay 圖寬（px）：比失敗畫面的 400 小一點；要和 style.css 的 .success-replay img 一樣
const SUCCESS_CONFETTI_LEAD_MS = 900; // 跳躍結束前多久開始炸彩帶
const SUCCESS_FLASH_IN_MS = 350; // 白光淡入
const SUCCESS_FLASH_OUT_MS = 650; // 白光退去
const SUCCESS_COUNT_MS = 1100; // 數字跳動時間

// =========================
// 排名（存在這台電腦的瀏覽器裡，每一座塔各自一份）
// =========================
// 排名方式：時間越短越前面；時間一樣，金幣多的在前面。之後的排名視窗也讀同一份資料
const RANK_KEY_PREFIX = "ttde_rank_";
const RANK_KEEP = 6; // 只記前六名（沒進前六的人，結算時寫在第七名）
function loadRanking(levelId) {
  try {
    const list = JSON.parse(
      localStorage.getItem(RANK_KEY_PREFIX + levelId) || "[]",
    );
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}
function compareRank(a, b) {
  return a.timeMs - b.timeMs || b.coins - a.coins;
}
// 同一個名字已經在排行榜上（例如大家都選「我是奶龍」）：第二個人變「我是奶龍(1)」、第三個人「我是奶龍(2)」…
function uniqueRankName(list, name) {
  const base = name || "無名英雄";
  const esc = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp("^" + esc + "(?:\\((\\d+)\\))?$");
  let max = -1; // -1 = 還沒有人用這個名字
  list.forEach(function (e) {
    const m = re.exec(e.name || "");
    if (m) max = Math.max(max, m[1] ? Number(m[1]) : 0);
  });
  return max < 0 ? base : base + "(" + (max + 1) + ")";
}

// 記下這一局，回傳這一局是第幾名（從 1 開始；沒進前六回傳 0）
function saveRanking(levelId, entry) {
  const list = loadRanking(levelId);
  entry.name = uniqueRankName(list, entry.name);
  list.push(entry);
  list.sort(compareRank);
  let rank = list.indexOf(entry) + 1;
  if (rank > RANK_KEEP) rank = 0;
  try {
    localStorage.setItem(
      RANK_KEY_PREFIX + levelId,
      JSON.stringify(list.slice(0, RANK_KEEP)),
    );
  } catch (e) {}
  return rank;
}

// 結算畫面要用的圖：開場時先載好，登頂時才不用等
let successPreload = null;
function preloadSuccessVideo() {
  if (successPreload) return;
  successPreload = [SUCCESS_BG_SRC, SUCCESS_CERT_SRC, SUCCESS_STAMP_SRC].map(
    function (src) {
      const img = new Image();
      img.src = src;
      return img;
    },
  );
  const g = SUCCESS_CHAR_GIFS[currentCharacterId];
  if (g) new Image().src = g.src;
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

// =========================
// 【排行榜】看完獎狀後出現：上面三格是前三名（第一名在中間），下面是第 4～6 名，沒進前六的你在第 7 格
// =========================
// 動畫：先顯示「這一局之前」的排名（數字從 0 跳上去）→ 你的成績從最下面出現，
//       一格一格往上超車（被超過的人往下掉，第六名被擠出去）→ 停在你的名次
// 位置都用「排行榜面板」自己的座標（面板 LB_W × LB_H，背景圖座標的 px），會跟著畫面縮放
const LB_SHOW_AFTER_MS = 1400; // 排名蓋章後多久，獎狀開始往下掉出畫面
const CERT_LEAVE_MS = 650; // 獎狀掉出畫面花多久（掉完才出現排行榜）
const LB_PANEL = { centerX: 1200, centerY: 500 }; // 排行榜中心（背景圖座標）；和獎狀差不多的位置
// 排行榜上方的「LEADERBOARD」字（leaderboard.png，3414×426）：寬度、離排行榜頂端多高（面板座標）
const LB_TITLE = { src: "./img/leaderboard.png", w: 528, top: -72 }; // w：原本 440 × 1.2
const LB_TITLE_ASPECT = 426 / 3414; // leaderboard.png 的高 ÷ 寬
const LB_BLOCK_TOP = 20; // 排名區塊最上面（第一名頭像的頂端，面板座標）
// LEADERBOARD、排名、REPLAY 三塊上下平均分配：三塊之間、以及最上、最下的空隙都一樣大（見 layoutSuccessColumn）
let lbReplayAspect = 0.4; // replay 圖的高 ÷ 寬（圖載好後會換成真的比例）
(function () {
  const img = new Image();
  img.onload = function () {
    if (img.naturalWidth) lbReplayAspect = img.naturalHeight / img.naturalWidth;
  };
  img.src = "./img/reolay_hover.png";
})();
const LB_W = 760;
const LB_H = 704;
// 每一個名次的格子位置：[左, 上, 寬, 高]（面板座標）；第 7 格是「沒進前六的你」的位置
const LB_SLOTS = [
  null,
  [265, 60, 230, 300], // 第 1 名（中間，最高）
  [30, 95, 220, 265], // 第 2 名（左邊）
  [510, 105, 220, 255], // 第 3 名（右邊）
];
for (let s = 4; s <= RANK_KEEP + 1; s++)
  LB_SLOTS[s] = [30, 390 + (s - 4) * 78, 700, 70];
const LB_OUT_SLOT = RANK_KEEP + 1; // 第 7 格
const LB_STEP_MS = 170; // 在下面七條裡，每超過一個人花多久
const LB_PODIUM_STEP_MS = 520; // 擠進前三名時，每超過一個人花多久（慢一點比較有戲）
const LB_COUNT_MS = 800; // 數字跳動時間
// 頭像：依每一筆成績當時選的角色（he / she）；圖本身已經畫好框，CSS 不再另外加框
// 舊紀錄沒有存角色的話，顯示空白方塊
const LB_AVATARS = { he: "./img/heAvatar.png", she: "./img/sheAvatar.png" };
const LB_FRAME_CARD = "./img/frameRank.png"; // 前三名的框
const LB_FRAME_ROW = "./img/frameRank02.png"; // 第 4～10 名的框

function lbPct(v, total) {
  return (v / total) * 100 + "%";
}

// 數字從 0 跳到 to（decimals：小數幾位；suffix：後面的單位）
function lbCount(span, to, decimals, suffix, ms) {
  const start = performance.now();
  function step(t) {
    if (!span.isConnected) return;
    const p = Math.min(1, (t - start) / ms);
    const v = to * (1 - Math.pow(1 - p, 3));
    span.textContent = v.toFixed(decimals) + suffix;
    if (p < 1) requestAnimationFrame(step);
  }
  span.textContent = (0).toFixed(decimals) + suffix;
  requestAnimationFrame(step);
}

function makeLbEntry(entry, isYou) {
  const el = document.createElement("div");
  el.className = "lb-entry" + (isYou ? " you" : "");
  const bg = document.createElement("div");
  bg.className = "lb-bg";
  const rank = document.createElement("div");
  rank.className = "lb-rank";
  const avatar = document.createElement("div");
  avatar.className = "lb-avatar";
  const src = LB_AVATARS[entry.character];
  if (src) {
    avatar.style.backgroundImage = 'url("' + src + '")';
    avatar.classList.add("has-img");
  }
  const name = document.createElement("div");
  name.className = "lb-name";
  name.textContent = entry.name || "無名英雄"; // 你的那一格有 YOU 標籤，名字不另外加字
  const time = document.createElement("div");
  time.className = "lb-time";
  const timeNum = document.createElement("span");
  time.appendChild(timeNum);
  const coins = document.createElement("div");
  coins.className = "lb-coins";
  const coinNum = document.createElement("span");
  coins.appendChild(coinNum);
  [bg, rank, avatar, name, time, coins].forEach(function (c) {
    el.appendChild(c);
  });
  // 你的那一格：不另外加 YOU 標籤，改用紅色框（style.css 的 .lb-entry.you .lb-bg）
  return {
    entry: entry,
    el: el,
    rankEl: rank,
    slot: 0,
    count: function () {
      lbCount(timeNum, entry.timeMs / 1000, 3, " 秒", LB_COUNT_MS);
      lbCount(coinNum, entry.coins, 0, " 枚", LB_COUNT_MS);
    },
  };
}

// 把一格放到第 slot 名的位置（前三名變卡片樣式、後面變橫條樣式）
function placeLbEntry(item, slot, isYou, notRanked) {
  const r = LB_SLOTS[Math.min(slot, LB_OUT_SLOT)];
  const el = item.el;
  el.style.left = lbPct(r[0], LB_W);
  el.style.top = lbPct(r[1], LB_H);
  el.style.width = lbPct(r[2], LB_W);
  el.style.height = lbPct(r[3], LB_H);
  el.classList.toggle("card", slot <= 3);
  el.classList.toggle("row", slot > 3);
  el.classList.toggle("p1", slot === 1);
  el.classList.toggle("p2", slot === 2);
  el.classList.toggle("p3", slot === 3);
  // 被擠出前六名的人：淡出
  el.classList.toggle("out", slot > RANK_KEEP && !isYou);
  // 名次：你沒進前六就寫 7；還在第 7 格等著往上爬的時候先寫「—」
  item.rankEl.textContent =
    slot <= RANK_KEEP && !notRanked
      ? String(slot)
      : notRanked === "final"
        ? String(LB_OUT_SLOT)
        : "—";
  item.slot = slot;
}

// 把 LEADERBOARD 字、排名、REPLAY 按鈕上下平均排好（看得到的畫面範圍內；視窗比例不同時，上下被切掉的部分不算）
// replay 按鈕還沒出現時，先用它的大小把位置留好，出現時才不會擠到排名
function layoutSuccessColumn(stage) {
  const col = stage.lbColumn;
  if (!col) return;
  const r = stage.getBoundingClientRect();
  if (!r.width) return;
  const u = r.width / SUCCESS_W; // 1 個背景像素 = 幾個螢幕像素
  const visTop = Math.max(0, -r.top) / u;
  const visBot = Math.min(r.height, window.innerHeight - r.top) / u;
  const T = LB_TITLE.w * LB_TITLE_ASPECT;
  const B = col.blockBottom - LB_BLOCK_TOP;
  const replayImg = col.button && col.button.querySelector("img");
  const R =
    replayImg && replayImg.offsetHeight
      ? replayImg.offsetHeight / u
      : (SUCCESS_REPLAY_W * lbReplayAspect) / u; // 結算畫面 replay 圖的寬（螢幕 px）
  const gap = Math.max(8, (visBot - visTop - T - B - R) / 4);
  const titleTop = visTop + gap;
  const blockTop = titleTop + T + gap;
  const panelTop = blockTop - LB_BLOCK_TOP;
  col.panel.style.top = lbPct(panelTop, SUCCESS_H);
  col.title.style.top = lbPct(titleTop - panelTop, LB_H);
  if (col.button) {
    col.button.style.top = lbPct(blockTop + B + gap + R / 2, SUCCESS_H);
  }
}
window.addEventListener("resize", function () {
  document.querySelectorAll(".success-stage").forEach(layoutSuccessColumn);
});

function showLeaderboard(stage, oldList, myEntry, myRank, onDone) {
  const panel = document.createElement("div");
  panel.className = "lb-panel";
  panel.style.left = lbPct(LB_PANEL.centerX - LB_W / 2, SUCCESS_W);
  panel.style.top = lbPct(LB_PANEL.centerY - LB_H / 2, SUCCESS_H);
  panel.style.width = lbPct(LB_W, SUCCESS_W);
  panel.style.height = lbPct(LB_H, SUCCESS_H);
  // 「LEADERBOARD」標題圖：在前三名上方，留一點空間給第一名的頭像
  const titleImg = document.createElement("img");
  titleImg.className = "lb-title-img";
  titleImg.src = LB_TITLE.src;
  titleImg.alt = "LEADERBOARD";
  titleImg.style.width = lbPct(LB_TITLE.w, LB_W);
  titleImg.style.left = lbPct((LB_W - LB_TITLE.w) / 2, LB_W);
  titleImg.style.top = lbPct(LB_TITLE.top, LB_H);
  panel.appendChild(titleImg);
  const divider = document.createElement("div");
  divider.className = "lb-divider";
  divider.style.top = lbPct(374, LB_H);
  panel.appendChild(divider);
  stage.appendChild(panel);
  // 排名區塊最下面：看最後有幾個人（沒進前六 → 第 7 條；人少的時候只算到最後一條，只有前三名就算到卡片底）
  const lastIndex =
    !myRank || myRank > RANK_KEEP
      ? LB_OUT_SLOT
      : Math.min(RANK_KEEP, oldList.length + 1); // myRank 0 = 沒進前六
  let blockBottom = 0;
  for (let i = 1; i <= Math.max(3, lastIndex); i++) {
    blockBottom = Math.max(blockBottom, LB_SLOTS[i][1] + LB_SLOTS[i][3]);
  }
  stage.lbColumn = {
    panel: panel,
    title: titleImg,
    button: null,
    blockBottom: blockBottom,
  };
  layoutSuccessColumn(stage);

  // 1) 這一局之前的排名
  const items = oldList.map(function (e) {
    return makeLbEntry(e, false);
  });
  items.forEach(function (it, i) {
    placeLbEntry(it, i + 1, false);
    panel.appendChild(it.el);
  });
  // 你的成績：先放在最下面（第 7 格）
  const you = makeLbEntry(myEntry, true);
  placeLbEntry(you, LB_OUT_SLOT, true, true);
  panel.appendChild(you.el);

  // 面板彈出來，名次一個一個亮起來、數字往上跳
  panel.animate(
    [
      { transform: "scale(0.85)", opacity: 0 },
      { transform: "scale(1.03)", opacity: 1, offset: 0.7 },
      { transform: "scale(1)", opacity: 1 },
    ],
    { duration: 380, easing: "ease-out" },
  );
  playSound("whoosh");
  const all = items.concat([you]);
  all.forEach(function (it, i) {
    it.el.style.opacity = "0";
    setTimeout(
      function () {
        it.el.style.opacity = "";
        it.el.animate(
          [
            { transform: "translateY(12px) scale(0.95)", opacity: 0 },
            { transform: "translateY(0) scale(1)", opacity: 1 },
          ],
          { duration: 260, easing: "ease-out" },
        );
        it.count();
        playSound("tick", { rate: 1 + i * 0.04, volume: 0.6 });
      },
      250 + i * 90,
    );
  });
  const revealDone = 250 + all.length * 90 + LB_COUNT_MS;

  // 2) 超車：你從第 7 格一格一格往上爬到 myRank
  function finish() {
    you.el.classList.add("settled");
    if (myRank) {
      placeLbEntry(you, myRank, true);
      playSound(myRank <= 3 ? "win_fanfare" : "result_done");
      you.el.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.08)" },
          { transform: "scale(1)" },
        ],
        { duration: 420, easing: "ease-out" },
      );
    }
    setTimeout(onDone, 700);
  }
  if (!myRank) {
    // 沒進前六：停在第 7 格，名次寫 7
    setTimeout(function () {
      placeLbEntry(you, LB_OUT_SLOT, true, "final");
      finish();
    }, revealDone + 300);
    return;
  }
  // 你目前在第幾格；排行榜還沒滿十個人時，直接從最後一個人的下面開始（不用爬過空格）
  let pos = Math.min(LB_OUT_SLOT, items.length + 2);
  function climb() {
    if (pos <= myRank) {
      finish();
      return;
    }
    pos--;
    // 你在 pos，其他人照原本順序排，你前面的不動、後面的都往下一格
    let slot = 1;
    items.forEach(function (it) {
      if (slot === pos) slot++;
      placeLbEntry(it, slot, false);
      slot++;
    });
    placeLbEntry(you, pos, true);
    const podium = pos <= 3;
    playSound(podium ? "boing" : "tick", { rate: 1 + (11 - pos) * 0.05 });
    setTimeout(climb, podium ? LB_PODIUM_STEP_MS : LB_STEP_MS);
  }
  setTimeout(climb, revealDone + 400);
}

// 建立結算畫面；回傳一個 Promise，在背景圖可以顯示時完成
// 把封面上的三棟大樓「拍一張照」放到結算畫面：位置、大小和封面一模一樣，
// 但只是照片：不能點、沒有 hover 放大、不會跳塔名（封面的事件都不會複製過來）
function addCoverTowersSnapshot(stage) {
  const layer = document.createElement("div");
  layer.className = "success-towers";
  // 只放兩棟可以玩的塔（上鎖的上海中心和「待解鎖」不放）
  coverStage.querySelectorAll(".cover-tower").forEach(function (el) {
    const copy = el.cloneNode(true);
    copy.classList.remove("hover");
    copy.removeAttribute("role");
    copy.removeAttribute("tabindex");
    copy.removeAttribute("aria-label");
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll(".cover-tower-label").forEach(function (l) {
      l.remove(); // 塔名只有封面 hover 才出現，照片裡不要
    });
    // canvas 複製過來是空白的，要把畫面再畫一次
    const src = el.querySelectorAll("canvas");
    copy.querySelectorAll("canvas").forEach(function (c, i) {
      c.getContext("2d").drawImage(src[i], 0, 0);
    });
    layer.appendChild(copy);
  });
  // 結算畫面不要「今天不搭電梯」：只放那塊天空，把 cover.gif 原本的字和光暈蓋掉，六個字不放
  const title = coverStage.querySelector(".cover-title");
  if (title) {
    const t = title.cloneNode(true);
    t.querySelectorAll(".cover-title-char").forEach(function (e) {
      e.remove();
    });
    layer.appendChild(t);
  }
  stage.appendChild(layer);
}

// 【撒錢】結算的最後一幕（排行榜）：角色頭頂上方一直噴出一束金幣（coin.gif），
// 往外呈扇形散開、再被重力拉下來，最後淡出消失；每 MONEY_RAIN_EVERY_MS 噴一束，一直重複
const MONEY_RAIN_ENABLED = false; // 撒錢效果：目前不用；想再試試看就改成 true
const MONEY_RAIN_EVERY_MS = 1800; // 多久噴一束（毫秒）
const MONEY_RAIN_SPREAD_MS = 450; // 一束金幣在多久之內陸續噴出（越短越像「一束」）
const MONEY_RAIN_COUNT = 18; // 一束幾枚
const MONEY_RAIN_SIZE = 70; // 金幣大小（背景圖 px，和遊戲裡的金幣一樣）
const MONEY_RAIN_LIFE_MS = [1500, 2000]; // 每枚從噴出到消失多久（隨機）
const MONEY_RAIN_FAN_DEG = 70; // 扇形張開的角度：正上方往左、往右各幾度
const MONEY_RAIN_SPEED = [420, 650]; // 噴出去的速度（背景圖 px/秒）
const MONEY_RAIN_GRAVITY = 1300; // 重力（背景圖 px/秒²）
const MONEY_RAIN_ORIGIN_UP = 70; // 噴出點在角色頭頂再往上多少（背景圖 px）
function startMoneyRain(stage) {
  const layer = document.createElement("div");
  layer.className = "money-rain";
  // 在角色前面、排行榜後面
  const charEl = stage.querySelector(".success-char");
  stage.insertBefore(layer, charEl ? charEl.nextSibling : null);
  // 噴出點：角色頭頂正上方（角色位置見 SUCCESS_CHAR）
  const ox = SUCCESS_CHAR.centerX;
  const oy = SUCCESS_CHAR.bottomY - SUCCESS_CHAR.height - MONEY_RAIN_ORIGIN_UP;

  function shootOne() {
    if (!layer.isConnected) return;
    const coin = document.createElement("div");
    coin.className = "money-rain-coin";
    const size = MONEY_RAIN_SIZE * (0.8 + Math.random() * 0.35);
    coin.style.width = "calc(var(--u) * " + size.toFixed(1) + ")";
    coin.style.height = coin.style.width;
    coin.style.left = (ox / SUCCESS_W) * 100 + "%";
    coin.style.top = (oy / SUCCESS_H) * 100 + "%";
    layer.appendChild(coin);

    const u = stage.getBoundingClientRect().width / SUCCESS_W; // 背景圖 1px = 幾個螢幕 px
    const ang = ((Math.random() * 2 - 1) * MONEY_RAIN_FAN_DEG * Math.PI) / 180; // 0 = 正上方
    const v =
      MONEY_RAIN_SPEED[0] +
      Math.random() * (MONEY_RAIN_SPEED[1] - MONEY_RAIN_SPEED[0]);
    const vx = Math.sin(ang) * v;
    const vy = -Math.cos(ang) * v; // 往上是負的
    const life =
      MONEY_RAIN_LIFE_MS[0] +
      Math.random() * (MONEY_RAIN_LIFE_MS[1] - MONEY_RAIN_LIFE_MS[0]);
    const spin = (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 360);
    // 拋物線：取 10 個點做成關鍵影格；最後 40% 慢慢淡出
    const frames = [];
    const N = 10;
    for (let k = 0; k <= N; k++) {
      const p = k / N;
      const t = (p * life) / 1000;
      const x = vx * t;
      const y = vy * t + 0.5 * MONEY_RAIN_GRAVITY * t * t;
      frames.push({
        transform:
          "translate(-50%, -50%) translate(" +
          (x * u).toFixed(1) +
          "px, " +
          (y * u).toFixed(1) +
          "px) rotate(" +
          (spin * p).toFixed(0) +
          "deg) scale(" +
          (p < 0.12 ? 0.4 + p * 5 : 1).toFixed(2) +
          ")",
        opacity: p < 0.6 ? 1 : Math.max(0, 1 - (p - 0.6) / 0.4),
      });
    }
    coin.animate(frames, { duration: life, easing: "linear" }).onfinish =
      function () {
        coin.remove();
      };
  }

  function wave() {
    if (!layer.isConnected) return;
    for (let i = 0; i < MONEY_RAIN_COUNT; i++) {
      setTimeout(shootOne, Math.random() * MONEY_RAIN_SPREAD_MS);
    }
    setTimeout(wave, MONEY_RAIN_EVERY_MS);
  }
  wave();
}

function showSuccessScreen() {
  playResultBgm(); // 結算畫面出現，背景音樂開始
  const screen = document.createElement("div");
  screen.className = "success-screen";
  const stage = document.createElement("div");
  stage.className = "success-stage";
  screen.appendChild(stage);

  function pct(v, total) {
    return (v / total) * 100 + "%";
  }

  // 1) 背景
  const bg = document.createElement("img");
  bg.className = "success-media";
  bg.alt = "";
  const ready = new Promise(function (resolve) {
    bg.onload = resolve;
    bg.onerror = resolve;
    setTimeout(resolve, 1500); // 最多等 1.5 秒
  });
  bg.src = SUCCESS_BG_SRC;
  stage.appendChild(bg);
  addCoverTowersSnapshot(stage); // 封面的 101、哈里發塔（純照片）

  // 2) 左下草地上的角色（和封面人物一樣大、一樣位置）
  const g = SUCCESS_CHAR_GIFS[currentCharacterId] || SUCCESS_CHAR_GIFS.he;
  const k = SUCCESS_CHAR.height / g.charH; // GIF 原始像素 → 背景圖像素
  const charImg = document.createElement("img");
  charImg.className = "success-char";
  charImg.alt = "";
  charImg.src = g.src;
  charImg.style.width = pct(g.canvasW * k, SUCCESS_W);
  charImg.style.left = pct(SUCCESS_CHAR.centerX - g.cx * k, SUCCESS_W);
  charImg.style.top = pct(SUCCESS_CHAR.bottomY - g.bottom * k, SUCCESS_H);
  stage.appendChild(charImg);

  // 3) 獎狀
  const certH = SUCCESS_CERT.height;
  const certW = (certH * CERT_IMG_W) / CERT_IMG_H;
  const cert = document.createElement("div");
  cert.className = "success-cert";
  cert.style.left = pct(SUCCESS_CERT.centerX, SUCCESS_W);
  cert.style.top = pct(SUCCESS_CERT.centerY, SUCCESS_H);
  cert.style.width = pct(certW, SUCCESS_W);
  cert.style.height = pct(certH, SUCCESS_H);
  const certImg = document.createElement("img");
  certImg.src = SUCCESS_CERT_SRC;
  certImg.alt = "";
  cert.appendChild(certImg);
  // 字的大小：獎狀圖的像素 → 背景圖的像素（再乘上 --u 跟著視窗縮放）
  const fontPx = CERT_FIELDS.fontSize * (certW / CERT_IMG_W);
  function makeField(f, centered) {
    const el = document.createElement("div");
    el.className = "cert-value" + (centered ? " centered" : "");
    el.style.left = pct(centered ? f.cx : f.x, CERT_IMG_W);
    el.style.top = pct(f.y, CERT_IMG_H);
    el.style.fontSize = "calc(var(--u) * " + fontPx.toFixed(2) + ")";
    cert.appendChild(el);
    return el;
  }
  const coinsEl = makeField(CERT_FIELDS.coins);
  const timeEl = makeField(CERT_FIELDS.time);
  const rankEl = makeField(CERT_FIELDS.rank);
  const dateEl = makeField(CERT_FIELDS.date, true);
  // 「合格」印章：先藏起來，排名寫完才蓋下去
  const stampEl = document.createElement("img");
  stampEl.className = "cert-stamp";
  stampEl.src = SUCCESS_STAMP_SRC;
  stampEl.alt = "";
  stampEl.style.left = pct(CERT_STAMP.x, CERT_IMG_W);
  stampEl.style.top = pct(CERT_STAMP.y, CERT_IMG_H);
  stampEl.style.width = pct(CERT_STAMP.w, CERT_IMG_W);
  stampEl.style.height = pct(CERT_STAMP.h, CERT_IMG_H);
  cert.appendChild(stampEl);
  stage.appendChild(cert);

  // 這一局的成績 → 記進排名
  const coinsTotal = collectedCoins;
  const secondsTotal = elapsedMs / 1000;
  const now = new Date();
  const oldRanking = loadRanking(currentLevelId)
    .sort(compareRank)
    .slice(0, RANK_KEEP); // 這一局之前的排名
  const myEntry = {
    name: playerName || "",
    character: currentCharacterId,
    coins: coinsTotal,
    timeMs: Math.round(elapsedMs),
    date: now.toISOString(),
  };
  const rank = saveRanking(currentLevelId, myEntry);
  dateEl.textContent =
    now.getFullYear() +
    "/" +
    String(now.getMonth() + 1).padStart(2, "0") +
    "/" +
    String(now.getDate()).padStart(2, "0");

  // 讓畫面等比例鋪滿視窗（和背景圖的比例一樣），位置才會跟著背景走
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

  // 獎狀從畫面上面掉下來：一邊晃一邊落下，最後歪 SUCCESS_CERT.angle 度停住
  ready.then(function () {
    const fall = stage.getBoundingClientRect().height * 1.1; // 從畫面外開始
    const A = SUCCESS_CERT.angle;
    const base = "translate(-50%, -50%) ";
    playSound("whoosh", { rate: 0.8 });
    const drop = cert.animate(
      [
        {
          transform:
            base + "translateY(" + -fall + "px) rotate(" + (A - 22) + "deg)",
          offset: 0,
        },
        {
          transform:
            base +
            "translateY(" +
            -fall * 0.45 +
            "px) rotate(" +
            (A + 10) +
            "deg)",
          offset: 0.35,
        },
        {
          transform:
            base +
            "translateY(" +
            fall * 0.03 +
            "px) rotate(" +
            (A - 4) +
            "deg)",
          offset: 0.7,
        },
        {
          transform:
            base +
            "translateY(" +
            -fall * 0.01 +
            "px) rotate(" +
            (A + 2) +
            "deg)",
          offset: 0.85,
        },
        { transform: base + "translateY(0) rotate(" + A + "deg)", offset: 1 },
      ],
      { duration: SUCCESS_CERT.dropMs, easing: "ease-out", fill: "both" },
    );
    drop.onfinish = function () {
      cert.style.transform = base + "rotate(" + A + "deg)";
      playSound("boing", { rate: 0.7 }); // 落地
      dateEl.classList.add("show");
      startCount();
    };
  });

  // 蓋章（2D 手繪風，和吃金幣、里程碑大字同一套畫法）：
  //   1) 印章底下先出現一塊手畫的影子 → 2) 印章用「一格一格」的定格動畫壓下來（落地壓扁再彈回）
  //   3) 碰！後面啵出奶油色鋸齒爆炸框、四周彈出效果線、噴出有黑色描邊的不規則墨點、跳出「碰！」
  //   4) 整張獎狀抖一下
  const STAMP_CX = CERT_STAMP.x + CERT_STAMP.w / 2; // 印章中心（獎狀圖的像素）
  const STAMP_CY = CERT_STAMP.y + CERT_STAMP.h / 2;

  // 在獎狀上、以印章中心為中心放一個特效（size：佔獎狀寬的百分比）
  function certFx(size, cls, beforeStamp) {
    const el = document.createElement("div");
    el.className = "stamp-fx " + (cls || "");
    el.style.width = size + "%";
    el.style.left = pct(STAMP_CX, CERT_IMG_W);
    el.style.top = pct(STAMP_CY, CERT_IMG_H);
    if (beforeStamp) cert.insertBefore(el, stampEl);
    else cert.appendChild(el);
    return el;
  }
  // 手畫的不規則圓（墨點、影子用）
  function blobPoints(n, r, jitter) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const rr = r + wobble(jitter);
      pts.push(
        (20 + Math.cos(ang) * rr).toFixed(1) +
          "," +
          (20 + Math.sin(ang) * rr).toFixed(1),
      );
    }
    return pts.join(" ");
  }
  const C = "translate(-50%, -50%) ";
  const STEP = "steps(1, end)"; // 每一格直接跳到下一格（定格動畫的感覺）

  function stampDown(done) {
    const A = SUCCESS_CERT.angle;

    // 1) 影子：手畫的深色橢圓，越來越大
    const shadow = certFx(34, "stamp-shadow", true);
    const shSvg = makeSvg(40);
    shSvg.appendChild(
      svgShape("polygon", {
        points: blobPoints(18, 18, 0.8),
        fill: "#2b2b2b",
        opacity: "0.22",
      }),
    );
    shadow.appendChild(shSvg);
    shadow.animate(
      [
        { transform: C + "scale(0.55)", easing: STEP },
        { transform: C + "scale(0.75)", easing: STEP },
        { transform: C + "scale(0.92)", easing: STEP },
        { transform: C + "scale(1.02)" },
      ],
      { duration: STAMP_DOWN_MS, fill: "forwards" },
    );

    // 2) 印章：4 格定格動畫壓下來，最後一格壓扁
    stampEl.classList.add("show");
    const down = stampEl.animate(
      [
        {
          transform: "translate(-6%, -22%) scale(1.9) rotate(-12deg)",
          opacity: 0.85,
          easing: STEP,
        },
        {
          transform: "translate(-3%, -12%) scale(1.5) rotate(-7deg)",
          opacity: 1,
          easing: STEP,
        },
        {
          transform: "translate(0, -3%) scale(1.15) rotate(-2deg)",
          easing: STEP,
        },
        { transform: "translate(0, 2%) scale(1.12, 0.86) rotate(1deg)" }, // 落地壓扁
      ],
      { duration: STAMP_DOWN_MS, fill: "forwards" },
    );
    down.onfinish = function () {
      down.cancel();
      shadow.remove();
      // 落地後彈回來（也是一格一格）
      stampEl.animate(
        [
          { transform: "scale(1.12, 0.86) rotate(1deg)", easing: STEP },
          { transform: "scale(0.95, 1.06) rotate(-0.5deg)", easing: STEP },
          { transform: "scale(1.02, 0.98)", easing: STEP },
          { transform: "scale(1)" },
        ],
        { duration: 240 },
      );
      playSound("stamp");
      stampImpact();
      // 獎狀抖一下（一格一格）
      cert.animate(
        [
          { transform: C + "rotate(" + A + "deg)", easing: STEP },
          {
            transform: C + "translate(-5px, 6px) rotate(" + (A - 1) + "deg)",
            easing: STEP,
          },
          {
            transform: C + "translate(4px, -3px) rotate(" + (A + 0.6) + "deg)",
            easing: STEP,
          },
          {
            transform: C + "translate(-2px, 1px) rotate(" + (A - 0.3) + "deg)",
            easing: STEP,
          },
          { transform: C + "rotate(" + A + "deg)" },
        ],
        { duration: 280 },
      );
      done();
    };
  }

  function stampImpact() {
    // a) 奶油色鋸齒爆炸框（在印章後面），啵一下就消失
    const burst = certFx(58, "", true);
    const bSvg = makeSvg(40);
    bSvg.appendChild(
      outlined("polygon", {
        points: starPoints(14, 19.5, 13, 1.5),
        fill: "#fff3b0",
      }),
    );
    burst.appendChild(bSvg);
    burst.animate(
      [
        { transform: C + "scale(0.5) rotate(-8deg)", opacity: 1, easing: STEP },
        { transform: C + "scale(1.05) rotate(3deg)", opacity: 1, easing: STEP },
        { transform: C + "scale(1.18) rotate(7deg)", opacity: 1, easing: STEP },
        { transform: C + "scale(1.25) rotate(9deg)", opacity: 0 },
      ],
      { duration: 300, fill: "forwards" },
    ).onfinish = function () {
      burst.remove();
    };

    // b) 效果線：一條條從印章邊緣往外彈（金黃色＋黑色描邊，和吃金幣一樣）
    const LINES = 8;
    for (let i = 0; i < LINES; i++) {
      const deg = (i / LINES) * 360 + wobble(12);
      const line = certFx(3.2, "stamp-line");
      line.animate(
        [
          {
            transform:
              C + "rotate(" + deg + "deg) translateY(-520%) scaleY(0.5)",
            opacity: 1,
            easing: STEP,
          },
          {
            transform:
              C + "rotate(" + deg + "deg) translateY(-700%) scaleY(1.1)",
            opacity: 1,
            easing: STEP,
          },
          {
            transform:
              C + "rotate(" + deg + "deg) translateY(-860%) scaleY(0.7)",
            opacity: 1,
            easing: STEP,
          },
          {
            transform:
              C + "rotate(" + deg + "deg) translateY(-960%) scaleY(0.2)",
            opacity: 0,
          },
        ],
        { duration: 320, fill: "forwards" },
      ).onfinish = function () {
        line.remove();
      };
    }

    // c) 墨點：不規則、有黑色描邊的紅色小塊，往外噴再縮小
    for (let i = 0; i < 7; i++) {
      const ink = certFx(3 + Math.random() * 3.5, "");
      const iSvg = makeSvg(40);
      iSvg.appendChild(
        outlined("polygon", {
          points: blobPoints(9, 15, 3.5),
          fill: "#f77b78",
        }),
      );
      ink.appendChild(iSvg);
      const ang = (i / 7) * Math.PI * 2 + Math.random() * 0.6;
      const dist = 420 + Math.random() * 220; // 自己大小的百分比
      const dx = Math.cos(ang) * dist;
      const dy = Math.sin(ang) * dist;
      ink.animate(
        [
          { transform: C + "translate(0, 0) scale(0.4)", easing: STEP },
          {
            transform:
              C +
              "translate(" +
              dx * 0.55 +
              "%, " +
              dy * 0.55 +
              "%) scale(1.1) rotate(20deg)",
            easing: STEP,
          },
          {
            transform:
              C +
              "translate(" +
              dx * 0.85 +
              "%, " +
              dy * 0.85 +
              "%) scale(0.9) rotate(35deg)",
            easing: STEP,
          },
          {
            transform:
              C +
              "translate(" +
              dx +
              "%, " +
              dy +
              "%) scale(0.5) rotate(45deg)",
            opacity: 0,
          },
        ],
        { duration: 420, fill: "forwards" },
      ).onfinish = function () {
        ink.remove();
      };
    }

    // d) 擬聲字「碰！」：在印章右上方跳一下
    const bang = certFx(30, "stamp-bang");
    bang.textContent = "碰！";
    bang.style.left = pct(STAMP_CX + CERT_STAMP.w * 0.62, CERT_IMG_W);
    bang.style.top = pct(STAMP_CY - CERT_STAMP.h * 0.55, CERT_IMG_H);
    bang.style.fontSize =
      "calc(var(--u) * " + (240 * (certW / CERT_IMG_W)).toFixed(2) + ")";
    bang.animate(
      [
        {
          transform: C + "scale(0.4) rotate(-18deg)",
          opacity: 1,
          easing: STEP,
        },
        { transform: C + "scale(1.2) rotate(-8deg)", opacity: 1, easing: STEP },
        {
          transform: C + "scale(1) rotate(-10deg)",
          opacity: 1,
          offset: 0.25,
          easing: STEP,
        },
        {
          transform: C + "scale(1) rotate(-10deg)",
          opacity: 1,
          offset: 0.8,
          easing: STEP,
        },
        {
          transform: C + "scale(0.9) rotate(-12deg) translateY(-20%)",
          opacity: 0,
        },
      ],
      { duration: 900, fill: "forwards" },
    ).onfinish = function () {
      bang.remove();
    };
  }

  // 數字一個一個跳出來：金幣 → 時間 → 排名
  function countUp(el, from, to, format, ms, onTick) {
    return new Promise(function (resolve) {
      el.classList.add("show");
      const start = performance.now();
      let last = null;
      function step(t) {
        if (!screen.isConnected) return resolve();
        const p = Math.min(1, (t - start) / ms);
        const v = from + (to - from) * (1 - Math.pow(1 - p, 3));
        const text = format(v);
        if (text !== last) {
          el.textContent = text;
          if (onTick) onTick(v);
          last = text;
        }
        if (p < 1) requestAnimationFrame(step);
        else {
          el.textContent = format(to);
          resolve();
        }
      }
      requestAnimationFrame(step);
    });
  }
  function startCount() {
    let lastTick = 0;
    const RESULT_TICK_MS = 60; // 獎狀數字跳動音效最快多久響一次（毫秒）
    countUp(
      coinsEl,
      0,
      coinsTotal,
      function (v) {
        return Math.round(v) + " 枚";
      },
      SUCCESS_COUNT_MS,
      function (v) {
        // 金幣數字每跳一格「叮」一聲（太密會糊成一團：最快每 RESULT_TICK_MS 一聲），越跳越高音
        const t = performance.now();
        if (t - lastTick < RESULT_TICK_MS) return;
        lastTick = t;
        const p = coinsTotal ? v / coinsTotal : 1;
        playSound("result_coin", { rate: 1 + p * 0.6 });
      },
    )
      .then(function () {
        return countUp(
          timeEl,
          0,
          secondsTotal,
          function (v) {
            return v.toFixed(3) + " 秒";
          },
          SUCCESS_COUNT_MS,
          function () {
            const t = performance.now();
            if (t - lastTick > 90) {
              lastTick = t;
              playSound("result_time");
            }
          },
        );
      })
      .then(function () {
        // 排名：「啪」地蓋上去
        // 沒進前六：寫第七名
        rankEl.textContent = "第 " + (rank || RANK_KEEP + 1) + " 名";
        rankEl.classList.add("show", "stamp");
        playSound("result_rank"); // 名次「啪」地寫上去
        // 排名寫完 → 蓋「合格」章 → 看一下 → 獎狀往下掉出畫面 → 排行榜出來 → 最後才出現返回按鈕
        setTimeout(function () {
          if (!screen.isConnected) return;
          stampDown(function () {
            setTimeout(leaveCert, LB_SHOW_AFTER_MS);
          });
        }, STAMP_DELAY_MS);
        function leaveCert() {
          if (!screen.isConnected) return;
          const fallOut = stage.getBoundingClientRect().height * 1.2;
          const A = SUCCESS_CERT.angle;
          playSound("whoosh", { rate: 0.9 });
          cert.animate(
            [
              { transform: "translate(-50%, -50%) rotate(" + A + "deg)" },
              {
                transform:
                  "translate(-50%, -50%) translateY(" +
                  -fallOut * 0.04 +
                  "px) rotate(" +
                  (A - 3) +
                  "deg)",
                offset: 0.2,
              },
              {
                transform:
                  "translate(-50%, -50%) translateY(" +
                  fallOut +
                  "px) rotate(" +
                  (A + 18) +
                  "deg)",
              },
            ],
            { duration: CERT_LEAVE_MS, easing: "ease-in", fill: "forwards" },
          ).onfinish = function () {
            cert.remove();
            showBoard();
          };
        }
        function showBoard() {
          if (MONEY_RAIN_ENABLED) startMoneyRain(stage); // 最後一幕的撒錢（目前關掉）
          showLeaderboard(stage, oldRanking, myEntry, rank, function () {
            const button = showReplayButton(stage);
            button.classList.add("success-replay");
            button.style.left = pct(SUCCESS_REPLAY.x, SUCCESS_W);
            // 上下位置：和 LEADERBOARD、排名平均分配
            if (stage.lbColumn) {
              stage.lbColumn.button = button;
              layoutSuccessColumn(stage);
              const img = button.querySelector("img");
              if (img && !img.complete)
                img.addEventListener("load", function () {
                  layoutSuccessColumn(stage);
                });
            } else {
              button.style.top = pct(SUCCESS_REPLAY.y, SUCCESS_H);
            }
          });
        }
      });
  }

  return ready;
}

// 【遊戲結束】觸發角色跌落
// 失敗原因 → 撞到時的音效（沒寫的都用 hit）
const ENDING_HIT_SOUND = {
  "被金條砸到！": "gold_hit",
  "撞到冷氣機！": "aircon_hit",
  "被冷氣機砸到！": "aircon_hit",
};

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
    // 撞到的聲音：有些事件有自己的（被金條砸到 → gold_hit），其他都用 hit
    playSound(ENDING_HIT_SOUND[reason] || "hit");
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
const moveSpeed = LEVEL.moveSpeed || 5; // 每一關各自設定（LEVELS 裡的 moveSpeed）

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
    applyCharScale(false);
    player.style.backgroundImage = 'url("' + charJumpSrc() + '")';
    return;
  }
  applyCharScale(true);
  // 被箭頭彈射時，上升、下降都用待機圖
  if (isDashing) {
    player.style.backgroundImage = charImg("default");
    return;
  }
  if (movingLeft) {
    player.style.backgroundImage = charImg("left");
  } else if (movingRight) {
    player.style.backgroundImage = charImg("right");
  } else if (isClimbing) {
    // 左手上、右手上輪流出現，看起來才像一手一手往上爬
    player.style.backgroundImage = climbRightHand
      ? charImg("right")
      : charImg("left");
  } else {
    player.style.backgroundImage = charImg("default");
  }
}

// 設定角色初始位置在畫面中央
player.style.left = playerX + "px";
updatePlayerImage();

// 正在輸入框裡打字（例如封面的名字）：遊戲的按鍵處理都不要管，空白鍵、方向鍵才能正常打字
function isTypingTarget(target) {
  return (
    !!target &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable)
  );
}

// 釘住畫面：上下左右方向鍵、空白鍵、PageUp/PageDown、Home/End 不會讓網頁捲動
// （不管遊戲在什麼狀態都擋，包含封面、開場、失敗畫面；不會影響左右移動和點擊爬樓；在輸入框裡打字時不擋）
document.addEventListener(
  "keydown",
  function (event) {
    if (isTypingTarget(event.target)) return;
    const blocked = [
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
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

// 萬一畫面還是被捲動了（例如觸控板左右滑、點輸入框時瀏覽器自動捲過去），馬上捲回左上角
window.addEventListener(
  "scroll",
  function () {
    if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
  },
  { passive: true },
);

// 按下鍵盤
document.addEventListener("keydown", function (event) {
  if (isTypingTarget(event.target)) return;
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

// 【爬樓自動對位】角色在 (x, y) 站不住時，往塔身中心找最近一個站得住的 x
// 只要那個高度有建築，就能爬上去；最多往內滑 CLIMB_SLIDE_MAX_PX（找不到就回傳 null，代表真的爬不上去）
const CLIMB_SLIDE_MAX_PX = 260; // 哈里發塔每一層往內縮最多約 215px，留一點餘裕；0 = 不自動對位
let climbSlideTimer = null;
function findClimbX(x, y) {
  const fits = function (tx) {
    return (
      isPlayerInsideBuilding(tx, y, BODY_RATIO) && !isBlockedByZones(tx, y)
    );
  };
  if (fits(x)) return x;
  if (isBlockedByZones(x, y)) return null; // 頂端禁止區域：左右滑也沒用
  const centerX = getBuildingCenterX(y);
  // 先往塔身中心滑；中心算不出來就兩邊都試
  const dirs = centerX === null ? [1, -1] : [Math.sign(centerX - x) || 1];
  for (let d = 0; d < dirs.length; d++) {
    for (let off = 5; off <= CLIMB_SLIDE_MAX_PX; off += 5) {
      const tx = x + dirs[d] * off;
      if (fits(tx)) return tx;
    }
  }
  return null;
}

// 【突發事件觸發】角色爬到觸發高度就讓事件出現（每個只出現一次）
// 點擊爬樓、被箭頭彈射的每一小段都會呼叫，彈射時才不會直接飛過窗戶
function checkEventTriggers() {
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
  if (ALEX_ENABLED && !alexTriggered && playerY >= getAlexBottom()) {
    alexTriggered = true;
    showAlex();
  }
}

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
  const startX = playerX;
  let newY = playerY;
  let climbX = playerX;
  while (newY < targetY) {
    const nextY = Math.min(newY + 10, targetY);
    // 上升時依建築輪廓判斷；塔變窄、頭會超出邊緣時，自動往塔中心滑一點再爬（不會卡在邊邊）
    const okX = findClimbX(climbX, nextY);
    if (okX === null) break;
    climbX = okX;
    newY = nextY;
  }
  playerY = newY;
  if (climbX !== startX) {
    // 滑向中心時，左右也用和上升一樣的 0.22 秒滑過去，不要瞬間跳
    playerX = climbX;
    player.style.transition = "bottom 0.22s ease-out, left 0.22s ease-out";
    clearTimeout(climbSlideTimer);
    climbSlideTimer = setTimeout(function () {
      if (!isDashing) player.style.transition = "";
    }, 240);
  }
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
  // 突發事件（窗戶、飛機、Alex）：爬到觸發高度就出現
  checkEventTriggers();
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

// =========================
// 高度計數器：在計時器下方，顯示角色目前爬到幾公尺
// =========================
// 換算方式：角色目前高度 ÷ 登頂高度（winY）× 這座塔的真實高度（LEVELS 裡的 realHeightM）
// 所以爬到終點時剛好顯示整座塔的高度；不是很精準，只是讓玩家有「爬了多高」的感覺
const heightCounterElement = document.createElement("div");
heightCounterElement.classList.add("height-counter");
heightCounterElement.textContent = "高度：0 公尺";
heightCounterElement.style.display = "none"; // 跟計時器一起顯示
gameScreen.appendChild(heightCounterElement);
let lastShownHeightM = -1;
function updateHeightCounter() {
  if (!isFinite(winY) || winY <= 0) return;
  const ratio = Math.min(1, Math.max(0, playerY / winY));
  const meters = Math.round(ratio * LEVEL.realHeightM);
  checkMilestones(meters);
  if (meters === lastShownHeightM) return;
  lastShownHeightM = meters;
  heightCounterElement.textContent = "高度：" + meters + " 公尺";
}

// =========================
// 【跳字特效】漫畫爆炸框 + 大字（像格鬥遊戲的 FIRST BLOOD、10 COMBO）
// =========================
// 三種會跳字的時機：
//   1. 里程碑：爬到 100、200…公尺（畫面上方，位置、角度每次不一樣，越高框越華麗）
//   2. 起飛：被「往上」的箭頭彈上去
//   3. COMBO：2 秒內連吃 5 枚金幣（之後每多 5 枚再跳一次：×10、×15…）
// 想改文字、加新的高度就改這裡；超過這座塔高度的里程碑會自動略過（101 只有 508 公尺，就不會出現 600 以上的）
const MILESTONES = [
  { m: 100, text: "超會爬！" },
  { m: 200, text: "停不下來！" },
  { m: 300, text: "爬樓狂人！" },
  { m: 400, text: "電梯是什麼？" },
  { m: 500, text: "人體電梯！" },
  { m: 600, text: "鋼鐵小腿！" },
  { m: 700, text: "雲端漫步！" },
  { m: 800, text: "傳說級爬手！" },
];
const FLY_ENABLED = false; // 被箭頭彈上去的「起飛！」先關掉；想開回來改成 true
const FLY_TEXT = "起飛！"; // 被往上的箭頭彈上去
const COMBO_ENABLED = false; // 吃金幣的 COMBO 先關掉；想開回來改成 true
const COMBO_COUNT = 5; // 連吃幾枚算一次 COMBO
const COMBO_WINDOW_MS = 2000; // 要在幾毫秒內吃到
const POP_SHOW_MS = 1500; // 每個大字停留多久（毫秒，含進場、退場）

// 每一級的框長什麼樣子（等級 1 最樸素，5 最華麗；整體走簡單路線，只多一點層次和星星）
//   layers：從外到內的鋸齒框顏色；rays：後面旋轉的放射光芒（0 = 沒有）；
//   stars：噴出的星星數；scale：整體大小；glow：外圍發光（null = 沒有）
const POP_TIERS = [
  null,
  {
    layers: ["#ee7a2e", "#fff3b0"],
    rays: 0,
    stars: 5,
    scale: 0.85,
    glow: null,
  },
  {
    layers: ["#ee7a2e", "#fff3b0"],
    rays: 0,
    stars: 7,
    scale: 0.88,
    glow: null,
  },
  {
    layers: ["#ffe66d", "#ee7a2e", "#fff3b0"],
    rays: 0,
    stars: 8,
    scale: 0.9,
    glow: null,
  },
  {
    layers: ["#ffe66d", "#ee7a2e", "#fff3b0"],
    rays: 0,
    stars: 10,
    scale: 0.93,
    glow: null,
  },
  {
    layers: ["#ffb3c7", "#ffe66d", "#ee7a2e", "#fff3b0"],
    rays: 0,
    stars: 12,
    scale: 0.96,
    glow: null,
  },
];
// 「起飛」「COMBO」用不同的配色，一看就知道不是里程碑
const POP_THEMES = {
  milestone: { meterColor: "#ee7a2e", rayColor: "#ffe66d" },
  fly: {
    meterColor: "#2f8fd8",
    rayColor: "#bfe6ff",
    layers: ["#7ec8ff", "#fff3b0"],
  },
  combo: {
    meterColor: "#1f9e8a",
    rayColor: "#c8f5e6",
    layers: ["#3fb8a8", "#9be8cf", "#fff3b0"],
  },
};

let milestonesDone = {}; // 這一局已經出現過的里程碑
// 兩個位置各排各的隊：上方（里程碑）、角色旁邊（起飛、COMBO），一次越過好幾個就一個接一個出現
const popQueues = { top: [], side: [] };
const popShowing = { top: null, side: null };
let popLastSide = 1; // 上一個上方大字偏哪邊（下一個換另一邊）

function checkMilestones(meters) {
  if (!timerRunning || endingStarted || winStarted || isIntroPlaying) return;
  MILESTONES.forEach(function (ms) {
    if (milestonesDone[ms.m]) return;
    if (ms.m >= LEVEL.realHeightM) return; // 已經是塔頂，留給登頂畫面
    if (meters < ms.m) return;
    milestonesDone[ms.m] = true;
    queuePop({
      slot: "top",
      theme: "milestone",
      small: ms.m + " 公尺",
      text: ms.text,
      tier: Math.min(5, Math.max(1, Math.round(ms.m / 160))), // 100→1、200/300→2、400→3、500/600→4、700/800→5
    });
  });
}

// 被往上的箭頭彈上去
function popFly() {
  if (!FLY_ENABLED || endingStarted || winStarted) return;
  queuePop({
    slot: "side",
    theme: "fly",
    small: "箭頭彈射",
    text: FLY_TEXT,
    tier: 2,
  });
}

// 吃到金幣時呼叫：2 秒內連吃 COMBO_COUNT 枚就跳 COMBO
let comboChain = 0; // 目前連續吃了幾枚（兩枚之間超過 COMBO_WINDOW_MS 就重算）
let comboTimes = [];
function onCoinCombo() {
  if (!COMBO_ENABLED) return;
  const now = performance.now();
  if (
    comboTimes.length &&
    now - comboTimes[comboTimes.length - 1] > COMBO_WINDOW_MS
  ) {
    comboChain = 0;
    comboTimes = [];
  }
  comboChain++;
  comboTimes.push(now);
  if (comboTimes.length > COMBO_COUNT) comboTimes.shift();
  if (
    comboChain % COMBO_COUNT === 0 &&
    comboTimes.length === COMBO_COUNT &&
    now - comboTimes[0] <= COMBO_WINDOW_MS &&
    !endingStarted &&
    !winStarted
  ) {
    queuePop({
      slot: "side",
      theme: "combo",
      small: "連吃金幣",
      text: "COMBO ×" + comboChain,
      tier: Math.min(5, comboChain / COMBO_COUNT + 1), // ×5 是 2 級，連越多越華麗
    });
  }
}

function queuePop(opts) {
  if (popShowing[opts.slot]) {
    // 同一種字已經在排隊就不要重複（例如連續兩次起飛）
    const q = popQueues[opts.slot];
    if (q.length && q[q.length - 1].text === opts.text) return;
    q.push(opts);
  } else {
    showPop(opts);
  }
}

// 位置：上方的大字在畫面上方左右亂跳、斜斜的；角色旁邊的出現在角色身邊（哪邊空就放哪邊）
const POP_HUD_RIGHT = 240; // 左上角金幣、時間、高度框的右邊界（px），大字不要蓋到它們
function pickPopPlace(opts, scale) {
  const W = gameScreen.clientWidth;
  const H = gameScreen.clientHeight;
  const hw = ((opts.slot === "top" ? 460 : 380) / 2) * scale; // 框的一半寬（style.css 的寬度）
  const hh = ((opts.slot === "top" ? 240 : 200) / 2) * scale;
  // 不要超出畫面、也不要蓋到左上角的計數框
  function clampX(x) {
    return Math.max(POP_HUD_RIGHT + hw, Math.min(W - 20 - hw, x));
  }
  function clampY(y) {
    return Math.max(hh + 10, Math.min(H - hh - 10, y));
  }
  if (opts.slot === "top") {
    popLastSide = -popLastSide; // 左右輪流，再加一點亂數
    const side = popLastSide;
    const x = W * (0.5 + side * (0.08 + Math.random() * 0.12)); // 離中間 8%～20%
    const y = H * (0.19 + Math.random() * 0.08);
    const rot = side * (4 + Math.random() * 8); // 往那一邊歪 4～12 度
    return { x: clampX(x), y: clampY(y), rot: rot };
  }
  const rect = player.getBoundingClientRect();
  const screen = gameScreen.getBoundingClientRect();
  const px = rect.left + rect.width / 2 - screen.left;
  const py = rect.top + rect.height * 0.35 - screen.top;
  const side = px < W / 2 ? 1 : -1; // 角色偏左就放右邊
  return {
    x: clampX(px + side * (hw + 90)),
    y: clampY(py),
    rot: side * (6 + Math.random() * 6),
  };
}

// 一層手繪鋸齒框（每次形狀都歪得不太一樣）
function popBurstLayer(fill, spikes, outer, inner, jitter) {
  const svg = makeSvg(40);
  svg.setAttribute("preserveAspectRatio", "none"); // 跟著外框拉成橢圓，字比較長也放得下
  svg.classList.add("milestone-burst");
  svg.appendChild(
    outlined("polygon", {
      points: starPoints(spikes, outer, inner, jitter),
      fill: fill,
    }),
  );
  return svg;
}

// 後面旋轉的放射光芒（一條條三角形）
function popRays(count, color) {
  const svg = makeSvg(40);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.classList.add("milestone-rays");
  for (let i = 0; i < count; i++) {
    const a0 = (i / count) * Math.PI * 2;
    const a1 = a0 + (Math.PI / count) * 0.9;
    const pts = [
      "20,20",
      (20 + Math.cos(a0) * 34).toFixed(1) +
        "," +
        (20 + Math.sin(a0) * 34).toFixed(1),
      (20 + Math.cos(a1) * 34).toFixed(1) +
        "," +
        (20 + Math.sin(a1) * 34).toFixed(1),
    ].join(" ");
    svg.appendChild(
      svgShape("polygon", { points: pts, fill: color, opacity: "0.75" }),
    );
  }
  return svg;
}

function showPop(opts) {
  const tierDef = POP_TIERS[Math.round(opts.tier)] || POP_TIERS[1];
  const theme = POP_THEMES[opts.theme] || POP_THEMES.milestone;
  const layers = theme.layers || tierDef.layers;
  const place = pickPopPlace(opts, tierDef.scale);
  const base = "translate(-50%, -50%) rotate(" + place.rot.toFixed(1) + "deg) ";

  const box = document.createElement("div");
  box.className =
    "milestone-pop " + opts.slot + " tier" + Math.round(opts.tier);
  box.style.left = place.x + "px";
  box.style.top = place.y + "px";
  if (tierDef.glow) {
    box.style.filter =
      "drop-shadow(0 0 14px " +
      tierDef.glow +
      ") drop-shadow(0 0 30px " +
      tierDef.glow +
      ")";
  }

  // 1) 放射光芒（3 級以上才有）
  let rays = null;
  if (tierDef.rays) {
    rays = popRays(tierDef.rays, theme.rayColor);
    box.appendChild(rays);
  }
  // 2) 一層層的鋸齒框：外面那層最大、刺最多，越裡面越小
  const n = layers.length;
  const burstEls = [];
  layers.forEach(function (color, i) {
    const t = n === 1 ? 1 : i / (n - 1); // 0 = 最外層、1 = 最裡層
    const outer = 19.5 - t * 2.5;
    const inner = outer - (5.5 - t * 2);
    const spikes = Math.round(18 - t * 4);
    const layer = popBurstLayer(color, spikes, outer, inner, 1.4 - t * 0.3);
    layer.style.transform =
      "scale(" + (1 + (1 - t) * 0.06 * (n - 1)).toFixed(3) + ")";
    box.appendChild(layer);
    burstEls.push(layer);
  });

  // 3) 文字
  const meter = document.createElement("div");
  meter.className = "milestone-meter";
  meter.style.color = theme.meterColor;
  meter.textContent = opts.small;
  const text = document.createElement("div");
  text.className = "milestone-text";
  text.textContent = opts.text;
  box.appendChild(meter);
  box.appendChild(text);
  gameScreen.appendChild(box);

  // 4) 星星往外噴（和吃金幣同一種），等級越高越多
  for (let i = 0; i < tierDef.stars; i++) {
    const star = document.createElement("div");
    star.className = "milestone-star";
    const svg = makeSvg(40);
    svg.appendChild(
      outlined("polygon", {
        points: starPoints(i % 2 ? 4 : 5, 18, i % 2 ? 5.5 : 9, 1.2),
        fill: COIN_FX_COLORS[i % COIN_FX_COLORS.length],
      }),
    );
    star.appendChild(svg);
    box.appendChild(star);
    const angle = (i / tierDef.stars) * Math.PI * 2 + Math.random() * 0.4;
    const dist = (150 + Math.random() * 80) * tierDef.scale;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist * 0.6;
    star.animate(
      [
        {
          transform: "translate(-50%, -50%) translate(0, 0) scale(0.2)",
          opacity: 0,
        },
        {
          transform:
            "translate(-50%, -50%) translate(" +
            dx * 0.8 +
            "px, " +
            dy * 0.8 +
            "px) scale(1.15)",
          opacity: 1,
          offset: 0.35,
        },
        {
          transform:
            "translate(-50%, -50%) translate(" +
            dx +
            "px, " +
            dy +
            "px) scale(0)",
          opacity: 0,
        },
      ],
      {
        duration: 900 + tierDef.stars * 20,
        delay: 80,
        easing: "ease-out",
        fill: "backwards",
      },
    );
  }

  // 整個框：啵地彈出來（歪一下）→ 停一下 → 往上飄走
  const sc = tierDef.scale;
  const anim = box.animate(
    [
      {
        transform: base + "scale(" + 0.2 * sc + ") rotate(-14deg)",
        opacity: 0,
      },
      {
        transform: base + "scale(" + 1.18 * sc + ") rotate(4deg)",
        opacity: 1,
        offset: 0.12,
      },
      {
        transform: base + "scale(" + 0.95 * sc + ") rotate(-2deg)",
        opacity: 1,
        offset: 0.2,
      },
      {
        transform: base + "scale(" + sc + ") rotate(0deg)",
        opacity: 1,
        offset: 0.8,
      },
      {
        transform: base + "translateY(-40%) scale(" + 0.9 * sc + ")",
        opacity: 0,
      },
    ],
    { duration: POP_SHOW_MS, easing: "ease-out", fill: "forwards" },
  );
  // 最外層的框和光芒慢慢轉，看起來比較有活力
  burstEls[0].animate(
    [{ rotate: "0deg" }, { rotate: (place.rot > 0 ? 18 : -18) + "deg" }],
    { duration: POP_SHOW_MS, easing: "linear" },
  );
  if (rays) {
    rays.animate([{ rotate: "0deg" }, { rotate: "90deg" }], {
      duration: POP_SHOW_MS,
      easing: "linear",
    });
  }

  // 音效：等級越高音調越高
  playSound(
    "milestone",
    soundBuffers.milestone
      ? { rate: 0.95 + opts.tier * 0.05 }
      : { rate: 1.1 + opts.tier * 0.06 },
  );
  popShowing[opts.slot] = box;
  anim.onfinish = function () {
    box.remove();
    popShowing[opts.slot] = null;
    const q = popQueues[opts.slot];
    if (q.length && !endingStarted && !winStarted) showPop(q.shift());
  };
}

let timerStartTime = 0;
let timerRunning = false;
let timerBegan = false; // 玩家按下第一下滑鼠後，才真正開始倒數
let lastTickSecond = -1; // 最後一次播「滴」的秒數
let elapsedMs = 0; // 已經用掉的時間（停止後保留，結算畫面可以直接使用）
let remainingMs = TIME_LIMIT_MS; // 剩餘時間

// 切到別的分頁時暫停倒數：回來時把「開始時間」往後推，離開的那段時間不算
// （無敵星星、磁鐵、惡魔果實的剩餘時間也一起往後推）
let pageHiddenAt = 0;
document.addEventListener("visibilitychange", function () {
  if (document.hidden) {
    pageHiddenAt = performance.now();
    return;
  }
  if (!pageHiddenAt) return;
  const away = performance.now() - pageHiddenAt;
  pageHiddenAt = 0;
  if (timerRunning && timerBegan) timerStartTime += away;
  if (starActive) starUntil += away;
  if (magnetActive) {
    magnetUntil += away;
    magnetLastTime = performance.now();
  }
  if (devilActive) devilUntil += away;
  if (goldActive) {
    goldUntil += away;
    goldNextSpray = performance.now(); // 回來時不要一口氣噴出一大堆
  }
});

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
  heightCounterElement.style.display = "block";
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
if (PERF_FLAGS.has("noarrows")) arrowLayer.style.display = "none";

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
// 固定在塔上、碰到會失敗的東西（冷氣機）：一個方框（畫面 x0～x1、世界高度 y0～y1）有沒有碰到其中一台（pad：再多留多少 px）
// 箭頭可以和冷氣機在同一段高度，但左右要錯開，彈出去的路上也不能有冷氣機
const ARROW_HAZARD_REACH = 700; // 箭頭上下多遠之內，同一條直線上不能有冷氣機（被彈出去才不會直接撞上）
function hazardHits(x0, x1, y0, y1, pad) {
  pad = pad || 0;
  return fruits.some(function (f) {
    if (!f.def.hazard) return false;
    const half = f.size / 2;
    return (
      x1 > f.x - half - pad &&
      x0 < f.x + half + pad &&
      y1 > f.y - pad &&
      y0 < f.y + f.size + pad
    );
  });
}

function pickChargeX(cy) {
  const screenW = gameScreen.clientWidth;
  const half =
    player.offsetHeight * ARROW_HEIGHT_RATIO * ARROW_ASPECT * 0.5 + 30;
  for (let tries = 0; tries < 60; tries++) {
    const x = 100 + Math.random() * (screenW - 200);
    if (
      arrowInside(x, cy) &&
      arrowInside(x, cy - 150) &&
      arrowInside(x, cy + 150) &&
      !scPathHits(x - half, x + half, cy - 200, cy + 200, 30) && // 不放在跑車的路上
      !hazardHits(
        x - half,
        x + half,
        cy - ARROW_HAZARD_REACH,
        cy + ARROW_HAZARD_REACH,
        60,
      ) // 衝出去的路上沒有冷氣機
    ) {
      return x;
    }
  }
  if (
    scPathHits(0, screenW, cy - 200, cy + 200) ||
    hazardHits(0, screenW, cy - 200, cy + 200)
  )
    return null; // 那段找不到旁邊的位置：這一次放不了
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
      let ok =
        arrowInside(cx, cy) &&
        !scPathHits(cx - R - 90, cx + R + 90, cy - R - 90, cy + R + 90, 30) && // 整個圓不碰到跑車的路
        !hazardHits(
          cx - R - 90,
          cx + R + 90,
          cy - ARROW_HAZARD_REACH,
          cy + ARROW_HAZARD_REACH,
          60,
        ); // 也不碰到冷氣機
      for (let k = 0; ok && k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        ok = arrowInside(cx + R * Math.cos(a), cy + R * Math.sin(a));
      }
      if (ok) return { cx: cx, cy: cy, R: R };
    }
  }
  if (
    scPathHits(0, screenW, cy - 300, cy + 300) ||
    hazardHits(0, screenW, cy - 300, cy + 300)
  )
    return null; // 那段找不到旁邊的位置：這一次放不了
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
    let ranges = [
      [minY + segment * i + bandHalf, minY + segment * (i + 1) - bandHalf],
      [minY + bandHalf, maxY - bandHalf],
    ];
    // 關卡自己指定箭頭的高度段（哈里發塔：事件多，用固定的三段）：先試自己那段，再試其他段
    if (LEVEL.arrowRanges) {
      const own = LEVEL.arrowRanges[i % LEVEL.arrowRanges.length];
      ranges = [own].concat(LEVEL.arrowRanges).map(function (r) {
        return [
          r[0] + bandHalf,
          Math.min(r[1], winY - ARROW_TOP_GAP) - bandHalf,
        ];
      });
    }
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
      if (!c) return; // 只剩跑車的路可以放：這個箭頭這次不放（placeArrows 會整組重抽）
      arrow.circle = { cx: c.cx, cy: c.cy, R: c.R, phi0: Math.PI };
      arrow.home = { x: c.cx - c.R, y: c.cy }; // 從圓的最左邊開始繞
    } else {
      const hx = pickChargeX(cy);
      if (hx === null) return; // 同上
      arrow.home = { x: hx, y: cy };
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
  if (spec.direction > 0) popFly(); // 往上的箭頭 → 「起飛！」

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
    checkEventTriggers(); // 彈射途中經過觸發高度，事件也要出現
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
    minY: LEVEL.fruitStarRange[0],
    maxY: LEVEL.fruitStarRange[1],
  },
  {
    id: "fruit02",
    kind: "fruit2",
    src: "./img/fruit02.png",
    color: "#9b59b6",
    onTake: takeDevilFruit,
    minY: LEVEL.fruitDevilRange[0],
    maxY: LEVEL.fruitDevilRange[1],
  },
  {
    id: "fruit03",
    kind: "fruit3",
    src: "./img/fruit03.png",
    color: "#3f4a99",
    onTake: takeMagnetFruit,
    fixedY: LEVEL.magnetY,
    centerX: true,
  }, // 磁鐵：固定在 500px 高、畫面正中央
];
// 金條：只有 LEVELS 裡有寫 goldBar 的關卡才有（目前是哈里發塔）
const GOLD_BAR_SIZE = 150; // 金條原本的大小（px）；果實是 100。從天上掉下來的金條用這個大小
const GOLD_PICKUP_SIZE = GOLD_BAR_SIZE * 1.5; // 可以吃的那根金條：放大 1.5 倍
if (LEVEL.goldBar) {
  const gb = LEVEL.goldBar;
  // 有寫 ranges 就照每一根自己的範圍；只寫 range + count 就平均切成 count 段
  const ranges =
    gb.ranges ||
    Array.from({ length: gb.count || 1 }, function (_, i) {
      const seg = (gb.range[1] - gb.range[0]) / (gb.count || 1);
      return [gb.range[0] + seg * i, gb.range[0] + seg * (i + 1)];
    });
  for (let i = 0; i < ranges.length; i++) {
    FRUIT_DEFS.push({
      id: "goldbar" + (i + 1),
      kind: "goldbar" + (i + 1), // 各自一種，互相也會避開
      src: "./img/goldBar.png", // 放進 img/ 就會自動換上；還沒有之前用程式畫的金條
      color: "#ffd34d",
      onTake: takeGoldBar,
      minY: ranges[i][0],
      maxY: ranges[i][1],
      placeholder: drawGoldBarPlaceholder,
      size: GOLD_PICKUP_SIZE,
      swing: gb.swing || 0, // 原地左右來回移動的距離（px）
    });
  }
}

// 固定在塔上的冷氣機（LEVELS 裡有 airconFixed 的關卡：101）：用果實的擺放方法（避開其他事件、在塔身裡），
// 但不能吃，碰到就失敗（hazard）
if (LEVEL.airconFixed) {
  const ac = LEVEL.airconFixed;
  loadImageAspect(ac.src);
  ac.ranges.forEach(function (r, i) {
    FRUIT_DEFS.push({
      id: "aircon" + (i + 1),
      kind: "aircon" + (i + 1),
      src: ac.src,
      color: "#f1eee4",
      placeholder: drawAirconPlaceholder,
      size: ac.size || 150,
      minY: r[0],
      maxY: r[1],
      hazard: ac.reason || "撞到冷氣機！",
    });
  });
}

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
// 金條：吃到之後角色閃金光 GOLD_DURATION_MS 毫秒
//   · 頭上的名字變金色，後面加上「（史上巨富）」
//   · 身上一口氣噴出 GOLD_BONUS_COINS 枚金幣（和遊戲裡的金幣一樣大），金幣數直接 +GOLD_BONUS_COINS（最多到 totalCoins）
const GOLD_DURATION_MS = 3000;
const GOLD_BONUS_COINS = 25;
const GOLD_SPRAY_COIN_SIZE = 70; // 噴出來的金幣大小：和 style.css 的 .coin 一樣
// 吃到時的音效：audio/gold_get.mp3，0.12 秒後再接 audio/cash.mp3（收銀機「叮鈴」）
//   還沒有檔案時用 coin_ding 代替（音調調高一點，聽起來比較像「發財」）
const GOLD_TIERS = [{ suffix: "（史上巨富）" }];
let goldActive = false;
let goldUntil = 0;
let goldEaten = 0; // 這一局吃了幾根
let goldSuffix = ""; // 目前頭上名字後面的稱號
let goldSprayEvery = 250; // 每隔幾毫秒噴一枚
let goldNextSpray = 0;
let goldLastClink = 0;

// 還沒有 goldBar.png 之前，用程式畫一根手繪風的金條（黑色描邊、金黃色、一道反光）
function drawGoldBarPlaceholder() {
  const svg = makeSvg(40);
  // 上面那一面（比較亮）
  svg.appendChild(
    outlined("polygon", { points: "11,13 29,13 33,19 7,19", fill: "#fff3b0" }),
  );
  // 正面（梯形）
  svg.appendChild(
    outlined("polygon", { points: "7,19 33,19 37,30 3,30", fill: "#ffd34d" }),
  );
  // 反光
  svg.appendChild(
    svgShape("polyline", {
      points: "10,27 13,22",
      fill: "none",
      stroke: "#ffffff",
      "stroke-width": 1.8,
      "stroke-linecap": "round",
    }),
  );
  svg.appendChild(
    svgShape("polyline", {
      points: "14,27 15.5,24.5",
      fill: "none",
      stroke: "#ffffff",
      "stroke-width": 1.4,
      "stroke-linecap": "round",
    }),
  );
  return svg;
}

function takeGoldBar() {
  goldEaten++;
  const tier = GOLD_TIERS[Math.min(goldEaten, GOLD_TIERS.length) - 1];
  playSound("gold_get", soundBuffers.gold_get ? {} : { rate: 1.3 });
  playSound(
    "cash",
    soundBuffers.cash ? { delay: 0.12 } : { delay: 0.12, rate: 1.3 },
  ); // 收銀機「叮鈴」
  const now = performance.now();
  goldActive = true;
  goldUntil = now + GOLD_DURATION_MS;
  goldSuffix = tier.suffix;
  // 一口氣噴出 25 枚（稍微錯開一點點，看起來像「嘩～」一聲噴出來）
  for (let i = 0; i < GOLD_BONUS_COINS; i++) {
    setTimeout(sprayGoldCoin, Math.random() * 220);
  }
  // 金幣數瞬間 +25，但最多到 totalCoins（100）
  collectedCoins = Math.min(totalCoins, collectedCoins + GOLD_BONUS_COINS);
  document.querySelector("#coin-count").textContent = collectedCoins;
  player.classList.add("gold-power");
  playerNameTag.classList.add("rich");
  updatePlayerNameTag();
  // 角色身上再爆一次亮晶晶
  spawnCoinPop(playerX, playerY + (player.offsetHeight * playerScale) / 2 - 35);
}

function endGold() {
  goldActive = false;
  goldSuffix = "";
  player.classList.remove("gold-power");
  playerNameTag.classList.remove("rich");
  updatePlayerNameTag();
}

// 從角色身上噴出一枚金幣：先往上、往旁邊彈，再轉著掉出畫面（裝飾用，吃不到）
function sprayGoldCoin() {
  const screen = gameScreen.getBoundingClientRect();
  const rect = player.getBoundingClientRect();
  const x = rect.left + rect.width / 2 - screen.left;
  const y = rect.top + rect.height * 0.4 - screen.top;
  const size = GOLD_SPRAY_COIN_SIZE;
  const coin = document.createElement("div");
  coin.className = "gold-spray-coin";
  coin.style.left = x + "px";
  coin.style.top = y + "px";
  coin.style.width = size + "px";
  coin.style.height = size + "px";
  gameScreen.appendChild(coin);

  const dir = Math.random() < 0.5 ? -1 : 1;
  const dx = dir * (60 + Math.random() * 220); // 往左右彈多遠
  const up = 90 + Math.random() * 160; // 往上彈多高
  const fall = screen.height - y + 120; // 掉到畫面外
  const spin = dir * (360 + Math.random() * 540);
  const duration = 1100 + Math.random() * 500;
  coin.animate(
    [
      {
        transform:
          "translate(-50%, -50%) translate(0, 0) rotate(0deg) scale(0.5)",
        opacity: 1,
      },
      {
        transform:
          "translate(-50%, -50%) translate(" +
          dx * 0.45 +
          "px, " +
          -up +
          "px) rotate(" +
          spin * 0.3 +
          "deg) scale(1)",
        opacity: 1,
        offset: 0.3,
        easing: "ease-in",
      },
      {
        transform:
          "translate(-50%, -50%) translate(" +
          dx +
          "px, " +
          fall +
          "px) rotate(" +
          spin +
          "deg) scale(1)",
        opacity: 1,
      },
    ],
    { duration: duration, easing: "cubic-bezier(.2,.6,.4,1)" },
  ).onfinish = function () {
    coin.remove();
  };

  // 偶爾「叮」一聲金幣碰撞（太密會吵）
  const now = performance.now();
  if (now - goldLastClink > 180) {
    goldLastClink = now;
    playSound("coin_pop", { volume: 0.35, rate: 1.1 + Math.random() * 0.5 });
  }
}

// =========================
// 從天上砸下來的東西（LEVELS 裡的 fallingItems）：哈里發塔是金條，101 是冷氣室外機
// =========================
// 規則（和鳥一樣看「爬到的高度」，不看時間，所以每局一定遇得到）：
//   · 每局 count 個：把「FALL_MIN_Y ～ 登頂前 FALL_TOP_GAP」平均切成 count 段，每段隨機挑一個高度
//   · 角色爬到那個高度，就從畫面最上面掉下來（不先警告），落點在角色附近（左右隨機偏一點）
//   · 越掉越快，掉出畫面就消失；被砸到就失敗（吃到無敵星星時不會）
// fallingItems 的設定：
//   count：每局幾個　src：圖片　size：大小（px）　placeholder：還沒有圖片時用程式畫的（"gold" / "aircon"）
//   spin：true = 一邊掉一邊轉　tilts：[角度…] = 不轉，每個用其中一種傾斜（每局打散順序，每種都會出現）
//   hit："circle" = 圓形判定（斜的長條，例如金條）；"box" = 方框判定（照圖片的長寬比，例如冷氣機）
//   reason：被砸到時的失敗文字　fallSound：開始掉的音效
const FALL_CFG = LEVEL.fallingItems || null;
const FALL_SIZE = FALL_CFG ? FALL_CFG.size || 150 : 150;
const FALL_MIN_Y = 900; // 爬到這個高度以上才會開始掉
const FALL_TOP_GAP = 1500; // 最後一個最晚在「離登頂還差這麼多 px」之前掉
const FALL_V0 = 380; // 剛出現時往下的速度（px/秒）
const FALL_ACCEL = 520; // 往下的加速度（px/秒²）；越大掉越快。現在大約 1.2 秒砸到畫面中間的角色
const FALL_AIM = 260; // 落點：角色左右這麼多 px 之內隨機
const FALL_GAP_MS = 900; // 兩個之間至少隔多久（一次爬過好幾個高度時，不會同時掉）
const FALL_HIT_R = 0.3; // hit: "circle" 時，碰撞半徑 = 大小 × 這個數字
const FALL_HIT_BOX = 0.8; // hit: "box" 時，判定框 = 圖片實際畫出來的長寬 × 這個數字（四周透明留白不算）

// 程式畫的暫代圖（還沒有正式圖片時用）
const ITEM_PLACEHOLDERS = {
  gold: drawGoldBarPlaceholder,
  aircon: drawAirconPlaceholder,
};
// 各張圖的長寬比（寬 ÷ 高）：圖片載好後會換成真的比例
const imageAspect = { "./img/aircon.png": 1.27 }; // 冷氣機 aircon.png 是 1752×1384
function loadImageAspect(src, onOk) {
  const probe = new Image();
  probe.onload = function () {
    if (probe.naturalHeight)
      imageAspect[src] = probe.naturalWidth / probe.naturalHeight;
    if (onOk) onOk();
  };
  probe.src = src;
}
// 圖片畫在 size × size 的方框裡（contain）時，實際的寬、高
function drawnSize(src, size) {
  const a = imageAspect[src] || 1;
  return a >= 1 ? [size, size / a] : [size * a, size];
}

let fallSchedule = null; // [{ atY, tilt }]
const fallingItems = []; // { el, x, y, vy, angle, spin }
let fallNextAt = 0;
let fallLastTime = 0;
let fallImgOk = false;
if (FALL_CFG) {
  loadImageAspect(FALL_CFG.src, function () {
    fallImgOk = true;
  });
}

function makeFallSchedule() {
  const topY = isFinite(winY) ? winY : worldHeight - player.offsetHeight;
  const minY = FALL_MIN_Y;
  const maxY = Math.max(minY + 300, topY - FALL_TOP_GAP);
  const n = FALL_CFG.count || 3;
  const seg = (maxY - minY) / n;
  // 傾斜樣式：打散順序，每種輪流用（3 個、3 種 → 每種剛好一次）
  const tilts = (FALL_CFG.tilts || []).slice();
  for (let i = tilts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = tilts[i];
    tilts[i] = tilts[j];
    tilts[j] = t;
  }
  const list = [];
  for (let i = 0; i < n; i++) {
    list.push({
      atY: minY + seg * (i + 0.15 + Math.random() * 0.7),
      tilt: tilts.length ? tilts[i % tilts.length] : null,
    });
  }
  console.log(
    "這一局從天上掉下來的東西（" + FALL_CFG.src + "）：",
    list
      .map(function (x) {
        return (
          Math.round(x.atY) +
          "px" +
          (x.tilt === null ? "" : "（" + x.tilt + "°）")
        );
      })
      .join("、"),
  );
  return list;
}

function spawnFallingItem(item) {
  const W = gameScreen.clientWidth;
  const half = FALL_SIZE / 2;
  const x = Math.max(
    half + 20,
    Math.min(W - half - 20, playerX + (Math.random() * 2 - 1) * FALL_AIM),
  );
  const y = cameraY + gameScreen.clientHeight + 20; // 從畫面最上面外面開始掉（y 是物件的底）
  const el = document.createElement("div");
  el.className = "falling-item";
  el.style.width = FALL_SIZE + "px";
  el.style.height = FALL_SIZE + "px";
  el.style.left = x - half + "px";
  el.style.bottom = y + "px";
  if (fallImgOk) el.style.backgroundImage = 'url("' + FALL_CFG.src + '")';
  else if (ITEM_PLACEHOLDERS[FALL_CFG.placeholder])
    el.appendChild(ITEM_PLACEHOLDERS[FALL_CFG.placeholder]());
  planeLayer.appendChild(el);
  const spinning = FALL_CFG.spin && item.tilt === null;
  fallingItems.push({
    el: el,
    x: x,
    y: y,
    vy: FALL_V0,
    angle: spinning ? Math.random() * 360 : item.tilt || 0,
    spin: spinning
      ? (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 220)
      : 0, // 一邊掉一邊轉（度/秒）
  });
  if (FALL_CFG.fallSound) playSound(FALL_CFG.fallSound);
}

// 每個 frame：到了高度就掉下一個、推進掉落中的東西
function updateFallingGold() {
  if (!FALL_CFG) return;
  const now = performance.now();
  const dt = fallLastTime ? Math.min(0.05, (now - fallLastTime) / 1000) : 0;
  fallLastTime = now;

  if (
    timerRunning &&
    !endingStarted &&
    !winStarted &&
    !isIntroPlaying &&
    isFinite(winY)
  ) {
    if (!fallSchedule) fallSchedule = makeFallSchedule();
    if (
      fallSchedule.length &&
      playerY >= fallSchedule[0].atY &&
      now >= fallNextAt
    ) {
      fallNextAt = now + FALL_GAP_MS;
      spawnFallingItem(fallSchedule.shift());
    }
  }

  for (let i = fallingItems.length - 1; i >= 0; i--) {
    const g = fallingItems[i];
    if (!endingStarted) {
      g.vy += FALL_ACCEL * dt;
      g.y -= g.vy * dt;
      g.angle += g.spin * dt;
    }
    g.el.style.bottom = g.y + "px";
    g.el.style.transform = "rotate(" + g.angle + "deg)";
    // 掉出畫面下面：移除
    if (g.y + FALL_SIZE < cameraY - 100) {
      g.el.remove();
      fallingItems.splice(i, 1);
    }
  }
}

// 角色的身體框（世界座標）：左右各內縮 12%、上下各 6%，和跑車一樣
function playerBodyBox() {
  const halfW = (player.offsetWidth * playerScale) / 2;
  const h = player.offsetHeight * playerScale;
  return {
    x0: playerX - halfW * 0.76,
    x1: playerX + halfW * 0.76,
    y0: playerY + h * 0.06,
    y1: playerY + h * 0.94,
  };
}

// 一個以 (cx, cy) 為中心、寬 w 高 h 的方框，有沒有碰到角色的身體框
function boxHitsPlayer(cx, cy, w, h) {
  const b = playerBodyBox();
  return (
    cx + w / 2 > b.x0 &&
    cx - w / 2 < b.x1 &&
    cy + h / 2 > b.y0 &&
    cy - h / 2 < b.y1
  );
}

// 角色有沒有被掉下來的東西砸到
function checkFallingGoldCollision() {
  if (!fallingItems.length) return false;
  const b = playerBodyBox();
  return fallingItems.some(function (g) {
    const cx = g.x;
    const cy = g.y + FALL_SIZE / 2;
    if (FALL_CFG.hit === "box") {
      const d = drawnSize(FALL_CFG.src, FALL_SIZE);
      return boxHitsPlayer(cx, cy, d[0] * FALL_HIT_BOX, d[1] * FALL_HIT_BOX);
    }
    const r = FALL_SIZE * FALL_HIT_R;
    const nx = Math.max(b.x0, Math.min(b.x1, cx));
    const ny = Math.max(b.y0, Math.min(b.y1, cy));
    return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) < r * r;
  });
}

// 還沒有 aircon.png 之前，用程式畫一台手繪風的冷氣室外機（黑色描邊、米白機身、左邊圓形風扇、右邊散熱格）
function drawAirconPlaceholder() {
  const svg = makeSvg(40);
  svg.appendChild(
    outlined("rect", {
      x: 4,
      y: 9,
      width: 32,
      height: 22,
      rx: 2.5,
      fill: "#f1eee4",
    }),
  );
  svg.appendChild(
    outlined("circle", { cx: 15, cy: 20, r: 8, fill: "#cfd6d8" }),
  );
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI;
    svg.appendChild(
      svgShape("line", {
        x1: (15 - Math.cos(a) * 7).toFixed(1),
        y1: (20 - Math.sin(a) * 7).toFixed(1),
        x2: (15 + Math.cos(a) * 7).toFixed(1),
        y2: (20 + Math.sin(a) * 7).toFixed(1),
        stroke: "#2b2b2b",
        "stroke-width": 0.9,
      }),
    );
  }
  for (let k = 0; k < 4; k++) {
    svg.appendChild(
      svgShape("line", {
        x1: 26,
        y1: 13 + k * 4.5,
        x2: 33,
        y2: 13 + k * 4.5,
        stroke: "#2b2b2b",
        "stroke-width": 1,
      }),
    );
  }
  svg.appendChild(
    outlined("rect", { x: 8, y: 31, width: 4, height: 3, fill: "#9aa3a6" }),
  );
  svg.appendChild(
    outlined("rect", { x: 28, y: 31, width: 4, height: 3, fill: "#9aa3a6" }),
  );
  return svg;
}

function isDevilActive() {
  return devilActive && performance.now() < devilUntil;
}

const FRUIT_SWING_PERIOD_MS = 2400; // 金條左右來回一趟要多久（毫秒）；越小越快

// 找一個不和其他事件重疊的位置放一顆果實；放不下就略過這一顆
function placeFruitItem(def) {
  const screenW = gameScreen.clientWidth;
  const size = def.size || FRUIT_SIZE; // 金條比較大，其他都是 FRUIT_SIZE
  const lo = def.minY;
  // 整顆果實都要在範圍內；也不要超過登頂前 400px（螢幕比較窄、塔比較矮的時候）
  const hi = Math.min(def.maxY, isFinite(winY) ? winY - 400 : def.maxY) - size;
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
            candidate + size,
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
    const sw = def.swing || 0; // 會左右移動的：整段移動範圍都要在塔身裡、不碰跑車的路
    for (let tries = 0; tries < 120; tries++) {
      const candidate = 100 + sw + Math.random() * (screenW - 200 - sw * 2);
      if (
        isPlayerInsideBuilding(candidate, y, BODY_RATIO) &&
        isPlayerInsideBuilding(candidate - sw, y, BODY_RATIO) &&
        isPlayerInsideBuilding(candidate + sw, y, BODY_RATIO) &&
        !scPathHits(
          candidate - size / 2 - sw,
          candidate + size / 2 + sw,
          y,
          y + size,
          40,
        ) // 不放在跑車的路上
      ) {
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
    (x - size / 2) +
    "px;bottom:" +
    y +
    "px;" +
    "width:" +
    size +
    "px;height:" +
    size +
    "px;";
  const el = document.createElement("div");
  el.className = "fruit-item";
  if (def.placeholder) {
    // 有自己的暫代圖（例如程式畫的金條）
    el.style.cssText = place;
    el.appendChild(def.placeholder());
  } else {
    el.style.cssText =
      place +
      "box-sizing:border-box;background:" +
      def.color +
      ";border:2px solid " +
      COIN_FX_OUTLINE +
      ";border-radius:10px;"; // 先用方塊代替
  }
  coinLayer.appendChild(el);

  // 有圖片就換成圖片（沒有就維持暫代的樣子）
  const probe = new Image();
  probe.onload = function () {
    el.innerHTML = "";
    el.style.cssText =
      place + 'background:url("' + def.src + '") center/contain no-repeat;';
  };
  probe.src = def.src;

  fruits.push({
    def: def,
    x: x,
    baseX: x,
    y: y,
    el: el,
    taken: false,
    size: size,
  });
  claimEventBand(def.id, def.kind, y, y + size); // 佔用高度，別的事件會避開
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
  // 先在密集中心上下 SECOND_MAGNET_REACH 內找；找不到再放寬到整座塔（事件多的關卡，例如哈里發塔）
  for (let pass = 0; pass < 2 && !best; pass++) {
    const reach = pass === 0 ? SECOND_MAGNET_REACH : Infinity;
    for (
      let y = Math.max(SECOND_MAGNET_MIN_Y, cy - reach);
      y <= Math.min(topLimit - FRUIT_SIZE, cy + reach);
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

  for (let i = 0; i < fruits.length; i++) {
    const f = fruits[i];
    if (f.taken) continue;
    if (f.def.hazard) {
      // 不能吃的（冷氣機）：照圖片實際的長寬判定，碰到就失敗
      const d = drawnSize(f.def.src, f.size);
      if (
        boxHitsPlayer(
          f.x,
          f.y + f.size / 2,
          d[0] * FALL_HIT_BOX,
          d[1] * FALL_HIT_BOX,
        )
      ) {
        startEnding(f.def.hazard);
        if (endingStarted) return;
      }
      continue;
    }
    const half = f.size / 2;
    const touching =
      playerX + halfW > f.x - half &&
      playerX - halfW < f.x + half &&
      playerY + player.offsetHeight * playerScale > f.y &&
      playerY < f.y + f.size;
    if (touching) takeFruit(f);
  }
}

function takeFruit(f) {
  f.taken = true;
  releaseEventBand(f.def.id);
  if (f.def.swing) {
    // 會移動的金條：停在被吃到的地方再爆開
    f.el.style.left = f.x - f.size / 2 + "px";
    f.el.style.transform = "";
  }
  spawnCoinPop(f.x, f.y + f.size / 2 - 35); // 亮晶晶 + 「波！」特效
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

  // 金條的金光：時間到、或遊戲結束就收掉；還在的話持續噴金幣
  if (goldActive && (now >= goldUntil || endingStarted || winStarted))
    endGold();
  // 會左右來回移動的果實（金條）：每一幀更新位置（碰撞也跟著用新的位置）
  fruits.forEach(function (f) {
    if (f.taken || !f.def.swing) return;
    const off =
      Math.sin((now / FRUIT_SWING_PERIOD_MS) * Math.PI * 2) * f.def.swing;
    f.x = f.baseX + off;
    f.el.style.transform = "translateX(" + off + "px)";
  });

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
let lastMoveTime = 0; // 上一幀的時間（算左右移動要走多遠）
let moveCarry = 0; // 還沒走完的小數 px
// 持續更新角色位置
function movePlayer(now) {
  now = now || performance.now();
  // 這一幀經過幾秒（切分頁回來時最多算 0.05 秒，避免角色瞬間移動）
  const frameDt = lastMoveTime
    ? Math.min(0.05, (now - lastMoveTime) / 1000)
    : 1 / 60;
  lastMoveTime = now;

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
    // 只在離塔身中心不遠（200px 內）時才輕推，避免中心算歪時把角色拉去很遠的地方
    if (
      centerX !== null &&
      Math.abs(centerX - playerX) > 1 &&
      Math.abs(centerX - playerX) < 200
    ) {
      playerX +=
        Math.sign(centerX - playerX) *
        Math.min(moveSpeed * frameDt * 60, Math.abs(centerX - playerX));
    }
  }

  // 左右移動：步伐太大過不去時，改用更小的步伐靠近邊界（貼著邊走，不會整個不動）
  // 速度依「實際經過的時間」換算：moveSpeed 是以 60fps 為準的每幀 px，
  // 120Hz、144Hz 的螢幕每幀走得比較少，一秒鐘走的距離和 60Hz 一樣。
  // 不滿 1px 的部分存在 moveCarry，累積到 1px 再走（步伐維持整數）
  if (!isDashing && movingLeft !== movingRight) {
    const direction = movingRight ? 1 : -1;
    const perFrame = isDevilActive()
      ? moveSpeed * DEVIL_MOVE_FACTOR
      : moveSpeed; // 惡魔果實：移動變慢
    moveCarry += perFrame * frameDt * 60;
    const speed = Math.floor(moveCarry);
    moveCarry -= speed;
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
  } else {
    moveCarry = 0;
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
  // 從天上砸下來的金條（哈里發塔）
  updateFallingGold();
  // Alex 播到最後一個完整顯示的影格就定格
  updateAlex();
  // 跑車：推進動畫
  updateSupercar();
  // 檢查角色是否碰到飛機、窗戶或鳥
  checkEventCollision();
  // 更新計時顯示
  updateTimer();
  // 更新高度計數器
  updateHeightCounter();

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
  "./img/coin_ate.gif", // 吃金幣時換的圖：第一次吃才載入會頓一下，先載好
  "./img/he_jumpjump.gif",
  "./img/lose.gif",
  "./img/she_lose.gif", // she 的摔落
  "./img/she_jumpjump02.gif", // she 的登頂跳跳
  "./img/he_jumpjump02.gif", // he 的登頂跳跳
  "./img/loseCaption.gif",
  WINDOW1.src, // 第一個窗戶（101 是 windowsJ.gif，要和 Alex 同時開始播放，事先載入好才不會有一個慢半拍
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

// 選關：點封面上的大樓就會呼叫
//   · 點的是目前這一關 → 直接開始遊戲
//   · 點的是另一座塔 → 記起來、重新載入頁面（換上那一關的背景和塔身輪廓），載入後自動開始
// 舊的選關按鈕（START 上方）已經用大樓取代；想暫時叫回來，把 SHOW_LEVEL_SELECTOR 改成 true
const SHOW_LEVEL_SELECTOR = false;
const SHOW_START_BUTTON = false; // 點大樓就會開始，START 按鈕先藏起來；想叫回來改成 true
const AUTOSTART_KEY = "ttde_autostart";
function chooseLevel(id) {
  if (!LEVELS[id]) return;
  try {
    localStorage.setItem(LEVEL_KEY, id);
  } catch (e) {}
  if (id === currentLevelId) {
    startGame();
    return;
  }
  playSound("ui_click");
  try {
    sessionStorage.setItem(AUTOSTART_KEY, "1");
  } catch (e) {}
  setTimeout(function () {
    location.href = location.pathname; // 清掉網址上的 ?level=，改用剛剛記起來的關卡
  }, 150);
}

// =========================
// 【封面的兩座大樓】依真實高度並排；滑鼠移上去會稍微放大，點下去就選這一關並開始
// =========================
// 位置用 cover.gif 原稿的座標（1728×1117，左上角是 0,0），會跟著封面一起縮放：
//   groundY：兩座塔的塔底（地面線），原稿 101 的塔底在 y 781
//   topY：最高那座塔（哈里發塔）的塔尖要到哪裡；畫面最上面約 72px 在寬螢幕會被切掉，所以留在 72 以下
//   centerX：每座塔的中心線；101 沿用原稿位置 1117，哈里發塔放在它右邊
// 高度：最高的塔 = groundY − topY，其他塔照真實高度（LEVELS 裡的 realHeightM）等比例縮小
// 圖片：封面專用的 101Cover.png、burjCover.png（放在 img/），程式會自動裁掉四周透明的地方
const COVER_W = 1728;
const COVER_H = 1117;
const COVER_GROUND_Y = 781;
const COVER_TOP_Y = 81;
const COVER_TOWERS = [
  {
    level: "taipei101",
    src: "./img/101Cover.png",
    centerX: 1117,
    label: "臺北101",
  },
  {
    level: "burj",
    src: "./img/burjCover.png",
    centerX: 1300,
    label: "哈里發塔",
  },
];
const COVER_HOVER_SCALE = 1.06; // 滑鼠移上去放大幾倍（光暈等其他樣式在 style.css 的 .cover-tower.hover）
const COVER_HIT_PAD = 14; // 判定放寬：塔身左右各多給幾 px（原稿座標），細細的尖塔比較好點到

let coverHoverTower = null; // 目前滑鼠指著的塔
const coverTowerItems = []; // { def, el, top, left, w, h, spans }

// 舞台：和 cover.gif 同比例、和它一樣鋪滿視窗（object-fit: cover），塔放在裡面才會對齊背景
const coverStage = document.createElement("div");
coverStage.className = "cover-stage";
coverStage.style.setProperty("--hover-scale", COVER_HOVER_SCALE);
coverScreen.appendChild(coverStage);
function layoutCoverStage() {
  const scale = Math.max(
    window.innerWidth / COVER_W,
    window.innerHeight / COVER_H,
  );
  const w = COVER_W * scale;
  const h = COVER_H * scale;
  coverStage.style.width = w + "px";
  coverStage.style.height = h + "px";
  coverStage.style.left = (window.innerWidth - w) / 2 + "px";
  coverStage.style.top = (window.innerHeight - h) / 2 + "px";
  coverStage.style.setProperty("--u", scale + "px");
}
layoutCoverStage();
window.addEventListener("resize", layoutCoverStage);

// 讀一座塔的圖：裁掉四周透明的地方，並記下每一列塔身的左右範圍（滑鼠判定用）
function loadCoverTower(def) {
  return new Promise(function (resolve) {
    const img = new Image();
    img.onerror = function () {
      console.warn("封面讀不到這座塔的圖：", def.src);
      resolve(null);
    };
    img.onload = function () {
      const nw = img.naturalWidth;
      const nh = img.naturalHeight;
      let crop = { x: 0, y: 0, w: nw, h: nh };
      let spans = null;
      try {
        // 先用縮小的圖找出塔的範圍（快很多）
        const k = Math.min(1, 400 / nw);
        const aw = Math.max(1, Math.round(nw * k));
        const ah = Math.max(1, Math.round(nh * k));
        const a = document.createElement("canvas");
        a.width = aw;
        a.height = ah;
        const actx = a.getContext("2d", { willReadFrequently: true });
        actx.drawImage(img, 0, 0, aw, ah);
        const data = actx.getImageData(0, 0, aw, ah).data;
        let x0 = aw;
        let y0 = ah;
        let x1 = -1;
        let y1 = -1;
        const rowL = new Array(ah).fill(-1);
        const rowR = new Array(ah).fill(-1);
        for (let y = 0; y < ah; y++) {
          for (let x = 0; x < aw; x++) {
            if (data[(y * aw + x) * 4 + 3] > 40) {
              if (rowL[y] < 0) rowL[y] = x;
              rowR[y] = x;
            }
          }
          if (rowL[y] >= 0) {
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
            if (rowL[y] < x0) x0 = rowL[y];
            if (rowR[y] > x1) x1 = rowR[y];
          }
        }
        if (x1 >= 0) {
          crop = {
            x: Math.floor(x0 / k),
            y: Math.floor(y0 / k),
            w: Math.ceil((x1 - x0 + 1) / k),
            h: Math.ceil((y1 - y0 + 1) / k),
          };
          // 每一列的左右範圍，換成「0～1 的比例」（相對於裁好的圖）
          spans = [];
          for (let y = y0; y <= y1; y++) {
            spans.push(
              rowL[y] < 0
                ? null
                : [
                    (rowL[y] - x0) / (x1 - x0 + 1),
                    (rowR[y] + 1 - x0) / (x1 - x0 + 1),
                  ],
            );
          }
        }
      } catch (error) {
        // 用 file:// 開啟時讀不到像素：整張圖照原樣顯示，判定改用整個方框
        console.warn(
          "封面塔圖無法裁切（請用本機伺服器開啟），改用整張圖",
          error,
        );
      }
      // 畫到 canvas 上（解析度最多 1600px 高就夠清楚）
      const outH = Math.min(crop.h, 1600);
      const outW = Math.max(1, Math.round((crop.w * outH) / crop.h));
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      canvas
        .getContext("2d")
        .drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, outW, outH);
      resolve({ canvas: canvas, aspect: crop.w / crop.h, spans: spans });
    };
    img.src = def.src;
  });
}

function buildCoverTowers() {
  const tallestM = Math.max.apply(
    null,
    COVER_TOWERS.map(function (d) {
      return LEVELS[d.level].realHeightM;
    }),
  );
  const pxPerM = (COVER_GROUND_Y - COVER_TOP_Y) / tallestM;

  Promise.all(COVER_TOWERS.map(loadCoverTower)).then(function (results) {
    results.forEach(function (res, i) {
      if (!res) return;
      const def = COVER_TOWERS[i];
      const level = LEVELS[def.level];
      const h = level.realHeightM * pxPerM;
      const w = h * res.aspect;
      const top = COVER_GROUND_Y - h;
      const left = def.centerX - w / 2;

      const el = document.createElement("div");
      el.className = "cover-tower";
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute(
        "aria-label",
        "挑戰" + level.name + "（" + level.realHeightM + " 公尺）",
      );
      el.style.left = (def.centerX / COVER_W) * 100 + "%";
      el.style.bottom = ((COVER_H - COVER_GROUND_Y) / COVER_H) * 100 + "%";
      el.style.width = (w / COVER_W) * 100 + "%";
      el.style.height = (h / COVER_H) * 100 + "%";
      res.canvas.className = "cover-tower-img";
      el.appendChild(res.canvas);

      const label = document.createElement("div");
      label.className = "cover-tower-label";
      // 兩行：上面塔名、下面高度（高度數字滑鼠移上去時從 0 往上跳）
      const labelName = document.createElement("div");
      labelName.className = "cover-tower-label-name";
      labelName.textContent = def.label || level.name;
      const labelHeight = document.createElement("div");
      labelHeight.className = "cover-tower-label-height";
      const labelNum = document.createElement("span");
      labelNum.className = "cover-tower-label-num";
      labelNum.textContent = String(level.realHeightM);
      labelHeight.appendChild(labelNum);
      labelHeight.appendChild(document.createTextNode("公尺"));
      label.appendChild(labelName);
      label.appendChild(labelHeight);
      el.appendChild(label);

      // 鍵盤也能選：Tab 移到塔上、按 Enter 或空白鍵
      el.addEventListener("focus", function () {
        setCoverHover(item);
      });
      el.addEventListener("blur", function () {
        if (coverHoverTower === item) setCoverHover(null);
      });
      el.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          chooseLevel(def.level);
        }
      });

      coverStage.appendChild(el);
      const item = {
        def: def,
        el: el,
        top: top,
        left: left,
        w: w,
        h: h,
        spans: res.spans,
      };
      coverTowerItems.push(item);
      console.log(
        "封面大樓：" + level.name,
        "高 " + Math.round(h) + "px、寬 " + Math.round(w) + "px，",
        "x " +
          Math.round(left) +
          "～" +
          Math.round(left + w) +
          "、y " +
          Math.round(top) +
          "～" +
          COVER_GROUND_Y,
      );
    });
    // 兩座塔都讀不到時，把 START 按鈕叫回來，至少還能開始遊戲
    if (coverTowerItems.length === 0) startButton.style.display = "";
    alignCoverNameBox(); // 塔的寬度知道了：名字框對齊三棟塔的正中間
  });
}

// 名字框左右對齊「三棟塔（含中間空隙）整體寬度」的正中間；高度不變（COVER_NAME_CENTER_Y）
// 塔還沒讀好之前先用 COVER_NAME_CENTER_X
let coverNameBoxEl = null;
let lockedTowerExtent = null; // 上鎖那棟的左右範圍（原稿座標）
function alignCoverNameBox() {
  if (!coverNameBoxEl) return;
  let lo = Infinity;
  let hi = -Infinity;
  coverTowerItems.forEach(function (t) {
    lo = Math.min(lo, t.left);
    hi = Math.max(hi, t.left + t.w);
  });
  if (lockedTowerExtent) {
    lo = Math.min(lo, lockedTowerExtent[0]);
    hi = Math.max(hi, lockedTowerExtent[1]);
  }
  if (!isFinite(lo) || !isFinite(hi)) return;
  const cx = (lo + hi) / 2;
  coverNameBoxEl.style.left = coverPct(cx, COVER_W);
  console.log(
    "名字框置中：三棟塔 x " +
      Math.round(lo) +
      "～" +
      Math.round(hi) +
      "，中心 x " +
      Math.round(cx),
  );
}

// 滑鼠在舞台上的哪一座塔上（用塔身每一列的左右範圍判定，不是整個方框，旁邊的天空不算）
function coverTowerAt(clientX, clientY) {
  const rect = coverStage.getBoundingClientRect();
  if (rect.width === 0) return null;
  const x = ((clientX - rect.left) / rect.width) * COVER_W;
  const y = ((clientY - rect.top) / rect.height) * COVER_H;
  for (let i = 0; i < coverTowerItems.length; i++) {
    const t = coverTowerItems[i];
    if (y < t.top - COVER_HIT_PAD || y > t.top + t.h) continue;
    if (x < t.left - COVER_HIT_PAD || x > t.left + t.w + COVER_HIT_PAD)
      continue;
    if (!t.spans) return t;
    const row = Math.max(
      0,
      Math.min(
        t.spans.length - 1,
        Math.floor(((y - t.top) / t.h) * t.spans.length),
      ),
    );
    const span = t.spans[row];
    if (!span) continue;
    const l = t.left + span[0] * t.w - COVER_HIT_PAD;
    const r = t.left + span[1] * t.w + COVER_HIT_PAD;
    if (x >= l && x <= r) return t;
  }
  return null;
}

// 高度數字從 0 跳到真實高度（越接近終點越慢）
const COVER_COUNT_MS = 700; // 跳完要多久（毫秒）
const COVER_TICK_MS = 55; // 跳動音效最快多久響一次（毫秒）；數字越小越密
let coverCountFrame = 0;
function startHeightCount(item) {
  cancelAnimationFrame(coverCountFrame);
  const num = item.el.querySelector(".cover-tower-label-num");
  if (!num) return;
  const target = LEVELS[item.def.level].realHeightM;
  const start = performance.now();
  let lastTick = 0;
  let lastShown = 0;
  function step(now) {
    const p = Math.min(1, (now - start) / COVER_COUNT_MS);
    const eased = 1 - Math.pow(1 - p, 3);
    const value = Math.round(target * eased);
    num.textContent = String(value);
    // 音效：數字有在變就「答」一聲（太密會吵，最快每 COVER_TICK_MS 一聲），越跳越高音
    if (value !== lastShown && now - lastTick >= COVER_TICK_MS && p < 1) {
      lastTick = now;
      playSound("cover_count", { rate: 0.9 + eased * 0.7 });
    }
    lastShown = value;
    if (p < 1 && coverHoverTower === item) {
      coverCountFrame = requestAnimationFrame(step);
    } else {
      num.textContent = String(target); // 移開或跳完：停在真實高度
      if (p >= 1 && coverHoverTower === item) playSound("cover_count_done"); // 跳完「叮」
    }
  }
  num.textContent = "0";
  coverCountFrame = requestAnimationFrame(step);
}

function setCoverHover(item) {
  if (item === coverHoverTower) return;
  if (coverHoverTower) coverHoverTower.el.classList.remove("hover");
  coverHoverTower = item;
  if (item) {
    item.el.classList.add("hover");
    playSound("ui_hover");
    startHeightCount(item);
  }
  coverStage.style.cursor = item ? "pointer" : "";
}

coverStage.addEventListener("pointermove", function (event) {
  setCoverHover(coverTowerAt(event.clientX, event.clientY));
});
coverStage.addEventListener("pointerleave", function () {
  setCoverHover(null);
});
coverStage.addEventListener("click", function (event) {
  const item = coverTowerAt(event.clientX, event.clientY);
  if (!item) return;
  event.stopPropagation();
  chooseLevel(item.def.level);
});

buildCoverTowers();
if (!SHOW_START_BUTTON) startButton.style.display = "none";

// =========================
// 【還沒做好的塔】哈里發塔右邊放一座上鎖的剪影（上海中心大廈），下面寫「待解鎖」
// =========================
// 高度一樣照真實比例（和其他兩座同一個比例尺），站在同一條地面線上
// 之後做好了：把它加進 LEVELS 和 COVER_TOWERS，再把 SHOW_LOCKED_TOWER 改成 false
const SHOW_LOCKED_TOWER = true;
const LOCKED_TOWER = {
  name: "上海中心大廈",
  realHeightM: 632,
  centerX: 1470, // 中心 x（原稿座標）；哈里發塔在 1300
  label: "待解鎖",
};

// 上海中心的外形：一圈點 [x（公尺，0 = 中線）, 離地高度（公尺）]，從左下角開始繞
// 底部寬、往上慢慢收細（微微的弧線），頂端斜斜地往右上翹（像轉了一圈的塔冠）
const SHANGHAI_OUTLINE = [
  [-42, 0],
  [-41, 80],
  [-38.5, 180],
  [-35, 280],
  [-30.5, 380],
  [-26, 470],
  [-22, 540],
  [-19.5, 580],
  [-18, 590],
  [6, 628],
  [12, 632],
  [16, 626],
  [19, 600],
  [22, 540],
  [25.5, 470],
  [29.5, 380],
  [33.5, 280],
  [37, 180],
  [39.5, 80],
  [41, 0],
];
// 塔身上一條淡淡的螺旋線（上海中心是扭轉上升的造型）
const SHANGHAI_TWIST = "M30,632 C10,520 -30,420 -20,300 C-12,200 28,120 34,0";

function buildLockedTower() {
  if (!SHOW_LOCKED_TOWER) return;
  const tallestM = Math.max.apply(
    null,
    COVER_TOWERS.map(function (d) {
      return LEVELS[d.level].realHeightM;
    }),
  );
  const pxPerM = (COVER_GROUND_Y - COVER_TOP_Y) / tallestM;
  const h = LOCKED_TOWER.realHeightM * pxPerM;
  const topM = LOCKED_TOWER.realHeightM;
  const halfW = 42;

  // SVG 用公尺當單位：寬 = 塔底寬，高 = 塔高
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", -halfW + " 0 " + halfW * 2 + " " + topM);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.classList.add("cover-locked-svg");
  const pts = SHANGHAI_OUTLINE.map(function (p) {
    return p[0] + "," + (topM - p[1]);
  }).join(" ");
  svg.appendChild(svgShape("polygon", { points: pts, fill: "#14181c" }));
  // 螺旋線：只畫在塔身裡面（用塔的形狀裁切）
  const clipId = "shanghai-clip";
  const defs = svgShape("defs", {});
  const clip = svgShape("clipPath", { id: clipId });
  clip.appendChild(svgShape("polygon", { points: pts }));
  defs.appendChild(clip);
  svg.appendChild(defs);
  // 路徑的 y 是「離地高度」，要翻過來（翻轉放在裡面那層，裁切形狀才不會跟著翻）
  const twistGroup = svgShape("g", { "clip-path": "url(#" + clipId + ")" });
  twistGroup.appendChild(
    svgShape("path", {
      d: SHANGHAI_TWIST,
      transform: "translate(0," + topM + ") scale(1,-1)",
      fill: "none",
      stroke: "#3a454e",
      "stroke-width": 2.5,
    }),
  );
  svg.appendChild(twistGroup);

  const el = document.createElement("div");
  el.className = "cover-locked";
  el.setAttribute("role", "img");
  el.setAttribute(
    "aria-label",
    LOCKED_TOWER.name + "（" + LOCKED_TOWER.label + "）",
  );
  el.style.left = coverPct(LOCKED_TOWER.centerX, COVER_W);
  el.style.bottom = coverPct(COVER_H - COVER_GROUND_Y, COVER_H);
  el.style.height = coverPct(h, COVER_H);
  el.style.aspectRatio = String((halfW * 2) / topM);
  const lockedW = (h * halfW * 2) / topM; // 寬（原稿座標）
  lockedTowerExtent = [
    LOCKED_TOWER.centerX - lockedW / 2,
    LOCKED_TOWER.centerX + lockedW / 2,
  ];
  el.appendChild(svg);

  // 鎖頭：手繪風（黑色描邊、奶油色），放在塔腳比較寬的地方
  const lock = document.createElement("div");
  lock.className = "cover-locked-lock";
  const lockSvg = makeSvg(40);
  // 鎖環：先畫一條粗的黑線，再疊一條細的奶油色，看起來就有黑色描邊
  ["#2b2b2b", "#fff6dc"].forEach(function (color, i) {
    lockSvg.appendChild(
      svgShape("path", {
        d: "M13 18 V13 a7 7 0 0 1 14 0 V18",
        fill: "none",
        stroke: color,
        "stroke-width": i === 0 ? 6.5 : 3.5,
        "stroke-linecap": "round",
      }),
    );
  });
  lockSvg.appendChild(
    outlined("rect", {
      x: 8,
      y: 17,
      width: 24,
      height: 18,
      rx: 4,
      fill: "#ffe66d",
    }),
  );
  lockSvg.appendChild(
    outlined("circle", { cx: 20, cy: 24.5, r: 2.6, fill: "#2b2b2b" }),
  );
  lockSvg.appendChild(
    outlined("rect", {
      x: 19,
      y: 25,
      width: 2,
      height: 5,
      rx: 1,
      fill: "#2b2b2b",
    }),
  );
  lock.appendChild(lockSvg);
  el.appendChild(lock);

  const label = document.createElement("div");
  label.className = "cover-locked-label";
  label.textContent = LOCKED_TOWER.label;
  el.appendChild(label);

  // 點下去：搖一搖，表示還打不開
  el.addEventListener("click", function (event) {
    event.stopPropagation();
    playSound("tick", { rate: 0.7 });
    el.animate(
      [
        { transform: "translateX(-50%) rotate(0deg)" },
        { transform: "translateX(-50%) rotate(-2deg)" },
        { transform: "translateX(-50%) rotate(2deg)" },
        { transform: "translateX(-50%) rotate(-1.5deg)" },
        { transform: "translateX(-50%) rotate(1deg)" },
        { transform: "translateX(-50%) rotate(0deg)" },
      ],
      { duration: 420, easing: "ease-out" },
    );
    lock.animate(
      [
        { transform: "translate(-50%, -50%) scale(1)" },
        { transform: "translate(-50%, -50%) scale(1.25)" },
        { transform: "translate(-50%, -50%) scale(1)" },
      ],
      { duration: 300, easing: "ease-out" },
    );
  });

  coverStage.appendChild(el);
}
buildLockedTower();

// =========================
// 【封面標題「今天不搭電梯」】六個字各自一張圖，疊在 cover.gif 原本的字上面（位置、大小和原稿一模一樣）
// 滑鼠移上去：那個字放大、晃一下，並播一個音（六個字音高不同：Do Re Mi Sol La 高Do）
// =========================
// 位置用 cover.gif 原稿座標（1728×1117）：x、y 是左上角，w、h 是大小（從 cover.gif 比對出來的）
const COVER_TITLE = [
  { char: "今", src: "./img/coverTitle1.png", x: 46, y: 92, w: 127, h: 140 },
  { char: "天", src: "./img/coverTitle2.png", x: 161, y: 93, w: 122, h: 138 },
  { char: "不", src: "./img/coverTitle3.png", x: 275, y: 92, w: 127, h: 142 },
  { char: "搭", src: "./img/coverTitle4.png", x: 394, y: 91, w: 142, h: 141 },
  { char: "電", src: "./img/coverTitle5.png", x: 531, y: 94, w: 127, h: 139 },
  { char: "梯", src: "./img/coverTitle6.png", x: 653, y: 92, w: 126, h: 141 },
];
const COVER_TITLE_HOVER_SCALE = 1.25; // 滑鼠移上去放大幾倍（style.css 的 .cover-title-char.hover 也要一起改）
const COVER_TITLE_NOTES = [1, 1.122, 1.26, 1.498, 1.682, 2]; // 六個字的音高（播放速度倍率）

// cover.gif 原本的字和後面的藍色光暈：用一塊天空圖（從同一張 cover.gif 旁邊的天空剪下來的）蓋掉，邊緣淡淡融進背景
// 以後如果換成沒有字、沒有光暈的 cover.gif，把 COVER_TITLE_BG 改成 null 就好
const COVER_TITLE_BG = {
  src: "./img/coverTitleBg.png",
  x: 0,
  y: 35,
  w: 838,
  h: 265,
};

function buildCoverTitle() {
  const layer = document.createElement("div");
  layer.className = "cover-title";
  layer.style.setProperty("--title-hover-scale", COVER_TITLE_HOVER_SCALE);
  if (COVER_TITLE_BG) {
    const bg = document.createElement("img");
    bg.className = "cover-title-bg";
    bg.src = COVER_TITLE_BG.src;
    bg.alt = "";
    bg.style.left = coverPct(COVER_TITLE_BG.x, COVER_W);
    bg.style.top = coverPct(COVER_TITLE_BG.y, COVER_H);
    bg.style.width = coverPct(COVER_TITLE_BG.w, COVER_W);
    bg.style.height = coverPct(COVER_TITLE_BG.h, COVER_H);
    layer.appendChild(bg);
  }
  COVER_TITLE.forEach(function (c, i) {
    const el = document.createElement("img");
    el.className = "cover-title-char";
    el.src = c.src;
    el.alt = c.char;
    el.draggable = false;
    el.style.left = coverPct(c.x, COVER_W);
    el.style.top = coverPct(c.y, COVER_H);
    el.style.width = coverPct(c.w, COVER_W);
    el.style.height = coverPct(c.h, COVER_H);
    // 每個字晃的方向不一樣（左右交替），看起來比較活潑
    el.style.setProperty("--tilt", (i % 2 ? 6 : -6) + "deg");
    el.addEventListener("pointerenter", function () {
      el.classList.add("hover");
      playSound("title_hover", { rate: COVER_TITLE_NOTES[i] || 1 });
    });
    el.addEventListener("pointerleave", function () {
      el.classList.remove("hover");
    });
    // 點下去：字「啵」地彈一下 + 和吃金幣一樣的爆炸特效（放大版）
    el.addEventListener("click", function () {
      popCoverTitleChar(el, i);
    });
    layer.appendChild(el);
  });
  coverStage.appendChild(layer);
}
buildCoverTitle();

// 封面標題的字被點到：字一格一格地壓扁、彈大、再回來（手繪定格感），中心噴出爆炸框、光圈、效果線、星星
const COVER_TITLE_POP_FX_SCALE = 2.2; // 爆炸特效放大幾倍（吃金幣的特效是給 70px 金幣用的，字比較大）
let coverTitleFxLayer = null;
function popCoverTitleChar(el, i) {
  const S =
    getComputedStyle(el).getPropertyValue("--title-hover-scale").trim() ||
    COVER_TITLE_HOVER_SCALE;
  const tilt = el.style.getPropertyValue("--tilt") || "-6deg";
  const base = "scale(" + S + ") rotate(" + tilt + ")";
  const STEP = "steps(1, end)";
  el.animate(
    [
      { transform: base, easing: STEP },
      {
        transform: "scale(" + S * 1.15 + ", " + S * 0.8 + ") rotate(0deg)",
        easing: STEP,
      }, // 壓扁
      {
        transform: "scale(" + S * 0.9 + ", " + S * 1.25 + ") rotate(0deg)",
        easing: STEP,
      }, // 往上彈
      {
        transform: "scale(" + S * 1.12 + ") rotate(" + tilt + ")",
        easing: STEP,
      },
      { transform: base },
    ],
    { duration: 320 },
  );
  playSound("title_click", { rate: COVER_TITLE_NOTES[i] || 1 });

  // 爆炸特效：放在畫面最上層（不會被封面其他東西擋住），以字的中心為中心
  if (!coverTitleFxLayer || !coverTitleFxLayer.isConnected) {
    coverTitleFxLayer = document.createElement("div");
    coverTitleFxLayer.className = "cover-title-fx";
    document.body.appendChild(coverTitleFxLayer);
  }
  const r = el.getBoundingClientRect();
  const holder = document.createElement("div");
  holder.style.cssText =
    "position:absolute;width:0;height:0;" +
    "left:" +
    (r.left + r.width / 2) +
    "px;" +
    "top:" +
    (r.top + r.height / 2) +
    "px;" +
    "transform:scale(" +
    (COVER_TITLE_POP_FX_SCALE * (r.height / 175)).toFixed(3) +
    ");";
  coverTitleFxLayer.appendChild(holder);
  spawnCoinPop(0, -35, holder); // 金幣特效的中心在 (x, y + 35)，所以 y 給 -35
  setTimeout(function () {
    holder.remove();
  }, 1200);
}

// =========================
// 【封面人物】左下角草地上的角色；兩側箭頭換人（閃一下退場、新角色彈進來）；頭上有名字輸入框
// =========================
// 位置、大小和原稿人物一樣（cover.gif 原稿座標）：中心 x 418、腳底 y 1059、高 737
// 圖片：img/<prefix>Cover.png（heCover.png、sheCover.png），四周透明的地方會自動裁掉
const COVER_CHAR_CENTER_X = 418;
const COVER_CHAR_BOTTOM_Y = 1059;
const COVER_CHAR_HEIGHT = 737;
// 箭頭：在人物左右兩側、肩膀的高度
const COVER_ARROW_LEFT_X = 125; // 左箭頭中心 x
const COVER_ARROW_RIGHT_X = 712; // 右箭頭中心 x
const COVER_ARROW_Y = 620; // 箭頭中心 y
const COVER_ARROW_W = 72; // 箭頭寬（高度照圖片比例）
// 名字輸入框：放在原本 START 按鈕的位置（右下角），框是 frameName.png（6014×1819，約 3.3 : 1）
const COVER_NAME_CENTER_X = 1353;
const COVER_NAME_CENTER_Y = 960;
const COVER_NAME_W = 520; // 框的寬（原稿 px）
const COVER_NAME_H = Math.round(COVER_NAME_W / (6014 / 1819)); // 框的高：照圖片比例，邊才不會被拉扁
const COVER_NAME_MAX = 10; // 名字最多幾個字
// 預設名字（像明星大亂鬥那樣可以直接選，也可以自己打）；想加就往後加
const PRESET_NAMES = ["傲嬌的青蛙", "我是奶龍", "膨脹的虱目魚"];
const NAME_KEY = "ttde_player_name";
const CHAR_SWITCH_MS = 380; // 換人動畫時間（毫秒）

// 玩家的名字：只記在「這個分頁」裡（sessionStorage），關掉瀏覽器分頁就忘記，不會留在電腦上
// （重新開始、換大樓重新載入時還會在；自己打過的名字也不會被記成清單）
// 第一次玩先隨機給一個預設名字
let playerName = "";
try {
  playerName = sessionStorage.getItem(NAME_KEY) || "";
  // 舊版本存在電腦上的名字、自己打過的名字清單：清掉
  localStorage.removeItem(NAME_KEY);
  localStorage.removeItem("ttde_custom_names");
} catch (e) {}
if (!playerName) {
  playerName = PRESET_NAMES[Math.floor(Math.random() * PRESET_NAMES.length)];
}

const coverCharEls = {}; // 角色 id → 外框元素
let coverCharSwitching = null; // 正在播的換人動畫（連點時先讓它直接播完）

function coverPct(x, total) {
  return (x / total) * 100 + "%";
}

function buildCoverCharacters() {
  const box = document.createElement("div");
  box.className = "cover-char-box";
  box.style.left = coverPct(COVER_CHAR_CENTER_X, COVER_W);
  box.style.bottom = coverPct(COVER_H - COVER_CHAR_BOTTOM_Y, COVER_H);
  box.style.height = coverPct(COVER_CHAR_HEIGHT, COVER_H);
  coverStage.appendChild(box);

  CHARACTER_ORDER.forEach(function (id) {
    const el = document.createElement("div");
    el.className = "cover-char";
    el.style.visibility = id === currentCharacterId ? "visible" : "hidden";
    box.appendChild(el);
    coverCharEls[id] = el;
    loadCoverTower({
      src: "./img/" + CHARACTERS[id].prefix + "Cover.png",
    }).then(function (res) {
      if (!res) return;
      res.canvas.className = "cover-char-img";
      el.style.aspectRatio = String(res.aspect);
      el.appendChild(res.canvas);
    });
  });

  // 兩側箭頭
  [
    {
      dir: -1,
      x: COVER_ARROW_LEFT_X,
      src: "./img/leftaCover.png",
      label: "上一個角色",
    },
    {
      dir: 1,
      x: COVER_ARROW_RIGHT_X,
      src: "./img/rightaCover.png",
      label: "下一個角色",
    },
  ].forEach(function (a) {
    const btn = document.createElement("button");
    btn.className = "cover-arrow";
    btn.setAttribute("aria-label", a.label);
    btn.style.left = coverPct(a.x, COVER_W);
    btn.style.top = coverPct(COVER_ARROW_Y, COVER_H);
    btn.style.width = "calc(var(--u) * " + COVER_ARROW_W + ")";
    const img = document.createElement("img");
    img.src = a.src;
    img.alt = "";
    img.draggable = false;
    btn.appendChild(img);
    btn.addEventListener("pointerenter", function () {
      playSound("ui_hover");
    });
    btn.addEventListener("click", function (event) {
      event.stopPropagation();
      switchCoverCharacter(a.dir);
      btn.blur();
    });
    coverStage.appendChild(btn);
  });

  buildCoverNameBox();
}

// 名字輸入框 + 名字清單（點 ▼ 或點輸入框打開；選一個預設名字，或直接自己打）
function buildCoverNameBox() {
  const nameBox = document.createElement("div");
  nameBox.className = "cover-name";
  nameBox.style.left = coverPct(COVER_NAME_CENTER_X, COVER_W); // 塔讀好之後會改成三棟塔的正中間（alignCoverNameBox）
  nameBox.style.top = coverPct(COVER_NAME_CENTER_Y, COVER_H);
  coverNameBoxEl = nameBox;
  nameBox.style.width = "calc(var(--u) * " + COVER_NAME_W + ")";
  nameBox.style.height = "calc(var(--u) * " + COVER_NAME_H + ")";

  const tag = document.createElement("span");
  tag.className = "cover-name-tag";
  tag.textContent = "名字";
  nameBox.appendChild(tag);

  const input = document.createElement("input");
  input.className = "cover-name-input";
  input.type = "text";
  input.maxLength = COVER_NAME_MAX;
  input.placeholder = "選一個或自己打";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.setAttribute("aria-label", "玩家名字");
  input.value = playerName;
  nameBox.appendChild(input);

  const toggle = document.createElement("button");
  toggle.className = "cover-name-toggle";
  toggle.type = "button";
  // 箭頭用封面換人的 rightaCover.png，轉成朝下（打開清單時朝上，樣式在 style.css）
  const toggleImg = document.createElement("img");
  toggleImg.src = "./img/rightaCover.png";
  toggleImg.alt = "";
  toggleImg.draggable = false;
  toggle.appendChild(toggleImg);
  toggle.setAttribute("aria-label", "選擇預設名字");
  nameBox.appendChild(toggle);

  const list = document.createElement("div");
  list.className = "cover-name-list";
  list.setAttribute("role", "listbox");
  nameBox.appendChild(list);

  function saveName(value) {
    playerName = value.trim();
    try {
      sessionStorage.setItem(NAME_KEY, playerName); // 只記在這個分頁，不留在電腦上
    } catch (e) {}
    updatePlayerNameTag();
  }

  function renderList() {
    list.innerHTML = "";
    function addItem(name) {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "cover-name-item" + (name === playerName ? " on" : "");
      item.setAttribute("role", "option");
      item.textContent = name;
      item.addEventListener("pointerenter", function () {
        playSound("ui_hover");
      });
      item.addEventListener("click", function (event) {
        event.stopPropagation();
        input.value = name;
        saveName(name);
        playSound("ui_click");
        closeList();
      });
      list.appendChild(item);
    }
    PRESET_NAMES.forEach(function (n) {
      addItem(n);
    });
    const write = document.createElement("button");
    write.type = "button";
    write.className = "cover-name-item write";
    write.textContent = "✏️ 自己打一個名字";
    write.addEventListener("click", function (event) {
      event.stopPropagation();
      input.value = "";
      saveName("");
      closeList();
      suppressOpen = true; // 這次 focus 不要又把清單打開
      input.focus();
      suppressOpen = false;
    });
    list.appendChild(write);
  }

  let suppressOpen = false;
  function openList() {
    if (suppressOpen || nameBox.classList.contains("open")) return;
    renderList();
    nameBox.classList.add("open");
  }
  function closeList() {
    nameBox.classList.remove("open");
  }

  toggle.addEventListener("click", function (event) {
    event.stopPropagation();
    playSound("ui_click");
    if (nameBox.classList.contains("open")) closeList();
    else openList();
  });
  input.addEventListener("focus", openList);
  input.addEventListener("input", function () {
    saveName(input.value);
    closeList(); // 開始自己打字，就把清單收起來
  });
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === "Escape") {
      closeList();
      input.blur();
    }
  });
  input.addEventListener("blur", function () {
    // 打完沒填就用第一個預設名字，避免頭上空空的
    if (!input.value.trim()) {
      input.value = PRESET_NAMES[0];
      saveName(PRESET_NAMES[0]);
    }
  });
  nameBox.addEventListener("click", function (event) {
    event.stopPropagation(); // 點框裡面不要被當成點大樓
  });
  // 點框外面任何地方：收起清單
  document.addEventListener("pointerdown", function (event) {
    if (!nameBox.contains(event.target)) closeList();
  });

  coverStage.appendChild(nameBox);
  alignCoverNameBox(); // 塔已經讀好的話，馬上對齊三棟塔的正中間
}

// 換人：dir = 1（右箭頭）往右換下一個、-1（左箭頭）往左換上一個
// 效果：舊角色閃白、壓扁、往反方向一溜煙退場 → 中間「啵」一下 → 新角色從箭頭那邊彈進來
function switchCoverCharacter(dir) {
  if (coverCharSwitching)
    coverCharSwitching.forEach(function (anim) {
      anim.finish();
    });
  const order = CHARACTER_ORDER;
  const oldId = currentCharacterId;
  const newId =
    order[(order.indexOf(oldId) + dir + order.length) % order.length];
  if (newId === oldId) return;

  // 換成新角色（進遊戲就是這個角色）
  currentCharacterId = newId;
  try {
    localStorage.setItem(CHARACTER_KEY, newId);
  } catch (e) {}
  updatePlayerImage();
  renderCharacterButtons();
  updatePlayerNameTag();
  playSound("whoosh", { rate: 1.3 });
  playSound("boing", { delay: 0.12 });

  const oldEl = coverCharEls[oldId];
  const newEl = coverCharEls[newId];
  const base = "translateX(-50%)";
  const out = dir > 0 ? -1 : 1; // 舊角色往哪邊退場

  oldEl.style.visibility = "visible";
  newEl.style.visibility = "visible";
  const leave = oldEl.animate(
    [
      {
        transform: base + " translateX(0) scale(1, 1)",
        filter: "brightness(1)",
        opacity: 1,
      },
      {
        transform: base + " translateX(0) scale(1.08, 0.92)",
        filter: "brightness(2.6)",
        opacity: 1,
        offset: 0.25,
      },
      {
        transform: base + " translateX(" + out * 70 + "%) scale(0.2, 1.1)",
        filter: "brightness(3)",
        opacity: 0,
      },
    ],
    { duration: CHAR_SWITCH_MS * 0.6, easing: "ease-in", fill: "forwards" },
  );
  const enter = newEl.animate(
    [
      {
        transform: base + " translateX(" + -out * 70 + "%) scale(0.3, 1.1)",
        filter: "brightness(3)",
        opacity: 0,
      },
      {
        transform: base + " translateX(0) scale(1.1, 0.9)",
        filter: "brightness(1.6)",
        opacity: 1,
        offset: 0.6,
      },
      {
        transform: base + " translateX(0) scale(0.97, 1.03)",
        filter: "brightness(1)",
        offset: 0.82,
      },
      {
        transform: base + " translateX(0) scale(1, 1)",
        filter: "brightness(1)",
        opacity: 1,
      },
    ],
    {
      duration: CHAR_SWITCH_MS,
      delay: CHAR_SWITCH_MS * 0.3,
      easing: "ease-out",
      fill: "backwards",
    },
  );
  coverCharSwitching = [leave, enter];
  leave.onfinish = function () {
    oldEl.style.visibility = "hidden";
    leave.cancel(); // 清掉動畫留下的樣式，下次出場才是正常的樣子
  };
  enter.onfinish = function () {
    coverCharSwitching = null;
  };
  spawnCoverSwapBurst();
}

// 換人時，角色中間「啵」一下：奶油色的鋸齒爆炸框 + 幾顆星星（和吃金幣同一種手繪風）
function spawnCoverSwapBurst() {
  const cx = COVER_CHAR_CENTER_X;
  const cy = COVER_CHAR_BOTTOM_Y - COVER_CHAR_HEIGHT * 0.5;
  function makeFx(size) {
    const el = document.createElement("div");
    el.className = "cover-swap-fx";
    el.style.left = coverPct(cx, COVER_W);
    el.style.top = coverPct(cy, COVER_H);
    el.style.width = "calc(var(--u) * " + size + ")";
    el.style.height = "calc(var(--u) * " + size + ")";
    coverStage.appendChild(el);
    return el;
  }
  const C = "translate(-50%, -50%) ";
  const burst = makeFx(420);
  const svg = makeSvg(40);
  svg.appendChild(
    outlined("polygon", {
      points: starPoints(14, 19, 12, 1.4),
      fill: "#fff3b0",
    }),
  );
  burst.appendChild(svg);
  burst.animate(
    [
      { transform: C + "scale(0.2) rotate(-12deg)", opacity: 0.95 },
      { transform: C + "scale(1) rotate(4deg)", opacity: 0.9, offset: 0.45 },
      { transform: C + "scale(1.25) rotate(10deg)", opacity: 0 },
    ],
    { duration: CHAR_SWITCH_MS * 1.2, easing: "ease-out" },
  ).onfinish = function () {
    burst.remove();
  };
  for (let i = 0; i < 6; i++) {
    const star = makeFx(40 + Math.random() * 24);
    const s = makeSvg(40);
    s.appendChild(
      outlined("polygon", {
        points: starPoints(i % 2 ? 4 : 5, 18, i % 2 ? 5.5 : 9, 1.2),
        fill: COIN_FX_COLORS[i % COIN_FX_COLORS.length],
      }),
    );
    star.appendChild(s);
    const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 220 + Math.random() * 90;
    const u = coverStage.getBoundingClientRect().width / COVER_W; // 原稿 1px = 畫面幾 px
    const dx = Math.cos(angle) * dist * u;
    const dy = Math.sin(angle) * dist * u;
    star.animate(
      [
        { transform: C + "translate(0, 0) scale(0.3)", opacity: 0 },
        {
          transform:
            C + "translate(" + dx * 0.8 + "px, " + dy * 0.8 + "px) scale(1.1)",
          opacity: 1,
          offset: 0.4,
        },
        {
          transform: C + "translate(" + dx + "px, " + dy + "px) scale(0)",
          opacity: 0,
        },
      ],
      { duration: CHAR_SWITCH_MS * 1.6, easing: "ease-out" },
    ).onfinish = function () {
      star.remove();
    };
  }
}

buildCoverCharacters();

// =========================
// 【遊戲中的名字】一直跟在角色頭上（放在 .player 裡面，所以爬樓、彈射、縮小都會跟著走）
// =========================
// 距離是從「角色圖片裡真正的頭頂」（最上面一排有畫東西的地方）算起，不是從圖片的框
const NAME_TAG_GAP = 50; // 名字底部離頭頂多少 px
const PLAYER_BOX_W = player.offsetWidth || 220; // .player 的大小（style.css 的 220×400）
const PLAYER_BOX_H = player.offsetHeight || 400;
const playerNameTag = document.createElement("div");
playerNameTag.className = "player-name";
player.appendChild(playerNameTag);

// 每個角色待機圖的頭頂位置：{ aspect: 圖寬/圖高, topFrac: 頭頂在圖片高度的哪裡（0～1） }
const headTopInfo = {};
CHARACTER_ORDER.forEach(function (id) {
  const prefix = CHARACTERS[id].prefix;
  const img = new Image();
  img.onload = function () {
    let topFrac = 0;
    try {
      const w = Math.min(200, img.naturalWidth);
      const h = Math.max(
        1,
        Math.round((img.naturalHeight * w) / img.naturalWidth),
      );
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      search: for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 40) {
            topFrac = y / h;
            break search;
          }
        }
      }
    } catch (e) {
      // file:// 開啟時讀不到像素：當作頭頂在圖片最上面
    }
    headTopInfo[id] = {
      aspect: img.naturalWidth / img.naturalHeight,
      topFrac: topFrac,
    };
    if (id === currentCharacterId) updatePlayerNameTag();
  };
  img.src = "./img/" + prefix + "_default.png";
});

// 頭頂離 .player 框上緣多少 px（照角色圖在框裡實際顯示的大小和位置算）
function headTopInBox() {
  const info = headTopInfo[currentCharacterId];
  if (!info) return 0;
  const sc = CHARACTERS[currentCharacterId].scale || 1;
  let shownH;
  let offsetTop;
  if (sc !== 1) {
    // 縮小的角色（she）：圖片高 = 框高 × scale，貼著框底
    shownH = PLAYER_BOX_H * sc;
    offsetTop = PLAYER_BOX_H - shownH;
  } else if (info.aspect > PLAYER_BOX_W / PLAYER_BOX_H) {
    // 圖比較寬：寬度撐滿，上下置中（background-size: contain）
    shownH = PLAYER_BOX_W / info.aspect;
    offsetTop = (PLAYER_BOX_H - shownH) / 2;
  } else {
    // 圖比較瘦長：高度撐滿
    shownH = PLAYER_BOX_H;
    offsetTop = 0;
  }
  return offsetTop + info.topFrac * shownH;
}

function updatePlayerNameTag() {
  // 吃到金條的 3 秒內，名字後面加上稱號（例如「我是奶龍（土豪）」）
  const text = playerName + (goldActive ? goldSuffix : "");
  playerNameTag.textContent = text;
  playerNameTag.style.display = text ? "" : "none";
  playerNameTag.style.bottom =
    PLAYER_BOX_H - headTopInBox() + NAME_TAG_GAP + "px";
}
updatePlayerNameTag();
// 換人用的圖片先載好
[
  "./img/leftaCover.png",
  "./img/rightaCover.png",
  "./img/yellowFrame.png",
].forEach(function (src) {
  new Image().src = src;
});
// 封面選角按鈕（選關按鈕上方）：一次只能選一個，選了馬上生效並記起來，進遊戲就是這個角色
const SHOW_CHARACTER_SELECTOR = false; // 已改成封面人物兩側的箭頭；想叫回舊的按鈕改成 true
function chooseCharacter(id) {
  if (!CHARACTERS[id]) return;
  currentCharacterId = id;
  try {
    localStorage.setItem(CHARACTER_KEY, id);
  } catch (e) {}
  updatePlayerImage();
  renderCharacterButtons();
  playSound("ui_click");
}
const characterButtons = {};
function renderCharacterButtons() {
  CHARACTER_ORDER.forEach(function (id) {
    const on = id === currentCharacterId;
    const b = characterButtons[id];
    if (!b) return; // 舊的選角按鈕沒有顯示
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.style.background = on ? "#ee7a2e" : "#fff6dc";
    b.style.transform = on ? "translateY(2px)" : "none";
    b.style.boxShadow = on ? "0 2px 0 #2b2b2b" : "0 4px 0 #2b2b2b";
  });
}
if (SHOW_CHARACTER_SELECTOR && CHARACTER_ORDER.length > 1) {
  const charPicker = document.createElement("div");
  // 放在左下角的草地上（原稿人物站的位置），不會擋到右邊的兩座塔；放在封面舞台裡，跟著背景對齊
  charPicker.style.cssText =
    "position:absolute;left:24%;bottom:8%;transform:translateX(-50%);" +
    "display:flex;gap:12px;z-index:5;align-items:center;";
  const label = document.createElement("span");
  label.textContent = "選角色";
  label.style.cssText =
    "font:700 22px/1 var(--font-cute);color:#1f3b47;" +
    "text-shadow:0 0 6px #fff,0 0 6px #fff;margin-right:4px;";
  charPicker.appendChild(label);
  CHARACTER_ORDER.forEach(function (id) {
    const b = document.createElement("button");
    b.style.cssText =
      "font:700 24px/1 var(--font-cute);padding:10px 20px;cursor:pointer;" +
      "border:4px solid #2b2b2b;border-radius:18px;color:#1f3b47;" +
      "display:flex;align-items:center;gap:8px;";
    const icon = document.createElement("span");
    icon.style.cssText =
      "width:34px;height:60px;background:url('./img/" +
      CHARACTERS[id].prefix +
      "_default.png') center/contain no-repeat;";
    const text = document.createElement("span");
    text.textContent = CHARACTERS[id].name;
    b.appendChild(icon);
    b.appendChild(text);
    b.addEventListener("pointerenter", function () {
      playSound("ui_hover");
    });
    b.addEventListener("click", function (event) {
      event.stopPropagation();
      chooseCharacter(id);
    });
    characterButtons[id] = b;
    charPicker.appendChild(b);
  });
  coverStage.appendChild(charPicker);
  renderCharacterButtons();
}
if (SHOW_LEVEL_SELECTOR && LEVEL_ORDER.length > 1) {
  const picker = document.createElement("div");
  picker.style.cssText =
    "position:absolute;left:78.3%;bottom:calc(7% + 245px);transform:translateX(-50%);" +
    "display:flex;gap:12px;z-index:5;";
  LEVEL_ORDER.forEach(function (id) {
    const on = id === currentLevelId;
    const b = document.createElement("button");
    b.textContent = LEVELS[id].name;
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.style.cssText =
      "font:700 24px/1 var(--font-cute);padding:14px 26px;cursor:pointer;" +
      "border:4px solid #2b2b2b;border-radius:18px;color:#1f3b47;" +
      "background:" +
      (on ? "#ee7a2e" : "#fff6dc") +
      ";" +
      "box-shadow:0 4px 0 #2b2b2b;";
    b.addEventListener("pointerenter", function () {
      playSound("ui_hover");
    });
    b.addEventListener("click", function (event) {
      event.stopPropagation();
      chooseLevel(id);
    });
    picker.appendChild(b);
  });
  coverScreen.appendChild(picker);
}

// 開始遊戲：隱藏封面、播開場動畫（點封面上的大樓、或 START 按鈕都會呼叫）
// fromReload：從封面點了另一座塔、重新載入頁面後自動開始（這時瀏覽器還不允許出聲）
let gameStartRequested = false;
startButton.addEventListener("click", function () {
  startGame();
});
function startGame(opts) {
  opts = opts || {};
  if (gameStartRequested) return;
  gameStartRequested = true;
  // 使用者第一次操作：解鎖音效，播點擊聲與 101 滑入的咻聲
  // （resume 是非同步的，等解鎖完成再播，第一聲才不會被略過）
  if (opts.fromReload) {
    resumeAudioOnFirstInput(); // 重新載入後要等玩家點一下才能出聲
  } else {
    const unlocked = audioCtx ? audioCtx.resume() : Promise.resolve();
    unlocked.then(function () {
      playSound("ui_click");
      playSound("whoosh", { delay: 0.1 });
      playIntroBgm(); // 開場（由上往下滑 + 角色跳跳）的背景音樂
    });
  }

  // 封面音樂淡出，然後隱藏封面
  stopCoverBgm(0.5);
  coverScreen.classList.add("hidden");

  // 鎖定遊戲操作
  isIntroPlaying = true;

  // 建立開場 GIF（由上往下滑到塔底）：每一關自己的檔案（LEVELS 裡的 introSlide），
  // 找不到檔案就用 101 的 backgroundSlide.gif
  const backgroundSlide = document.createElement("img");
  backgroundSlide.onerror = function () {
    backgroundSlide.onerror = null;
    backgroundSlide.src = "./img/backgroundSlide.gif";
  };
  backgroundSlide.src = LEVEL.introSlide || "./img/backgroundSlide.gif";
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
    placePlayerAtStart(); // 開局再確認一次：角色站在畫面正中央
    updatePlayerImage();

    // 正式開始，開始計時
    startTimer();

    // 開場音樂淡出（被點擊跳過時也一樣），接著開始音效與遊戲背景音樂
    stopIntroBgm(0.4);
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
    // 點靜音按鈕不算跳過，讓它正常切換聲音
    if (event.target.closest && event.target.closest(".mute-button")) return;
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
    playJumpBoings(CHARACTERS[currentCharacterId].introBoings);

    // 角色跳跳 5 秒後結束
    finishTimer = setTimeout(function () {
      finishIntro(false);
    }, JUMP_MS);
  }, SLIDE_END_MS);

  // 稍等一下才開始接受「跳過」點擊，避免按開始按鈕的那一下就被當成跳過
  setTimeout(function () {
    if (!introFinished) document.addEventListener("click", skipIntro, true);
  }, 400);
}

// 重新載入後自動開始時，瀏覽器不讓網頁自己出聲：等玩家第一次點擊或按鍵再打開聲音
function resumeAudioOnFirstInput() {
  if (!audioCtx) return;
  const events = ["pointerdown", "keydown", "touchstart"];
  function onInput() {
    events.forEach(function (ev) {
      document.removeEventListener(ev, onInput, true);
    });
    audioCtx.resume().then(function () {
      if (bgmWanted) playBgm(); // 開場已經結束的話，補播背景音樂
    });
  }
  events.forEach(function (ev) {
    document.addEventListener(ev, onInput, true);
  });
}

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

// =========================
// 【幀數顯示】網址後面加 ?fps=1（例如 index.html?fps=1，哈里發塔就是 ?level=burj&fps=1）
// 左下角會顯示目前每秒幾幀，用來比較兩座塔順不順。左右移動是「每一幀走 5px」，幀數低就會變慢
// =========================
(function () {
  let show = false;
  try {
    show = new URLSearchParams(location.search).has("fps");
  } catch (e) {}
  if (!show) return;
  const box = document.createElement("div");
  box.style.cssText =
    "position:fixed;left:12px;bottom:12px;z-index:10002;padding:6px 10px;" +
    "background:rgba(0,0,0,0.7);color:#0f0;font:700 15px/1.5 monospace;border-radius:6px;pointer-events:none;white-space:pre;";
  box.textContent = "FPS …";
  document.body.appendChild(box);
  // 同時顯示這一關背景圖、輪廓圖的實際像素尺寸（圖片太大會讓畫面變卡；背景建議寬 1728 左右）
  const sizes = {};
  [
    ["背景", LEVEL.background || "./img/101_01.jpg"],
    ["輪廓", LEVEL.mask],
  ].forEach(function (pair) {
    const im = new Image();
    im.onload = function () {
      sizes[pair[0]] = im.naturalWidth + "×" + im.naturalHeight;
    };
    im.onerror = function () {
      sizes[pair[0]] = "讀不到";
    };
    im.src = pair[1];
  });
  let fpsText = "FPS …";
  let frames = 0;
  let last = performance.now();
  function loop(now) {
    frames++;
    if (now - last >= 500) {
      fpsText = "FPS " + Math.round((frames * 1000) / (now - last));
      frames = 0;
      last = now;
      box.textContent =
        fpsText +
        "\n背景 " +
        (sizes["背景"] || "…") +
        "\n輪廓 " +
        (sizes["輪廓"] || "…") +
        "\n畫面寬 " +
        gameScreen.clientWidth;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

// =========================
// 【自動開始】在封面點了另一座塔 → 頁面重新載入後，直接跳過封面開始遊戲
// （放在最後面：所有設定都準備好了才開始）
// =========================
(function () {
  let auto = false;
  try {
    auto = sessionStorage.getItem(AUTOSTART_KEY) === "1";
    sessionStorage.removeItem(AUTOSTART_KEY);
  } catch (e) {}
  if (!auto) return;
  coverScreen.classList.add("hidden");
  startGame({ fromReload: true });
})();
