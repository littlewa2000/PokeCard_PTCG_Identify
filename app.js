// app.js

// ====== Tab 切換邏輯 ======
const tabButtons = document.querySelectorAll(".tab-button");
const tabPanels = document.querySelectorAll(".tab-panel");

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;

    tabButtons.forEach((b) => b.classList.remove("active"));
    tabPanels.forEach((p) => p.classList.remove("active"));

    btn.classList.add("active");
    document.getElementById(`tab-${target}`).classList.add("active");
  });
});

// ====== 相機相關 ======
const videoEl = document.getElementById("camera-preview");
const canvasEl = document.getElementById("capture-canvas");
const startCameraBtn = document.getElementById("btn-start-camera");
const captureBtn = document.getElementById("btn-capture");

let currentStream = null;
let lastRecognizedCard = null;
let lastCapturedImageUrl = null; // ★ 新增：記住剛剛拍的照片預覽

startCameraBtn.addEventListener("click", async () => {
  try {
    if (currentStream) {
      // 已經有了就不重啟
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "environment" // 後鏡頭
      },
      audio: false
    });
    currentStream = stream;
    videoEl.srcObject = stream;
    captureBtn.disabled = false;
  } catch (err) {
    console.error("無法開啟相機：", err);
    alert("無法開啟相機，請確認瀏覽器權限是否開啟。");
  }
});

captureBtn.addEventListener("click", async () => {
  if (!currentStream) {
    alert("請先開啟相機");
    return;
  }

  // 把 video 畫面截成一張圖
  const w = videoEl.videoWidth;
  const h = videoEl.videoHeight;
  if (!w || !h) {
    alert("相機尚未準備好，請稍後再試一次。");
    return;
  }

  canvasEl.width = w;
  canvasEl.height = h;
  const ctx = canvasEl.getContext("2d");
  ctx.drawImage(videoEl, 0, 0, w, h);

  // 做出一個 dataURL 給前端預覽用
  lastCapturedImageUrl = canvasEl.toDataURL("image/jpeg", 0.9);

  // 轉成 Blob 上傳（或給未來的辨識 API 用）
  canvasEl.toBlob(async (blob) => {
    if (!blob) {
      alert("擷取影像失敗，請再試一次。");
      return;
    }

    // 這裡呼叫「卡牌辨識 API」
    // 目前用假的辨識函式模擬：
    showLoadingResult();
    try {
      const card = await mockRecognizeCard(blob, lastCapturedImageUrl);
      lastRecognizedCard = card;
      renderResult(card);
      // 自動切換到結果 tab
      switchToTab("result");
    } catch (e) {
      console.error(e);
      alert("辨識失敗，請稍後再試。");
      renderEmptyResult("辨識失敗，請再拍一次。");
    }
  }, "image/jpeg", 0.9);
});

function switchToTab(tabName) {
  tabButtons.forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  tabPanels.forEach((p) => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
}

// ====== 假卡牌辨識函式（之後你可以改成真的 API 呼叫） ======
async function mockRecognizeCard(imageBlob, previewUrl) {
  // 模擬等待 API 回應
  await new Promise((resolve) => setTimeout(resolve, 800));

  // 這裡回傳一張假卡（例如 Charizard ex）
  // 未來你可以改成：
  // const formData = new FormData();
  // formData.append("image", imageBlob);
  // const res = await fetch("https://your-recognition-api.example.com/recognize", { method: "POST", body: formData });
  // const data = await res.json();
  // return data.card;

  return {
    id: "demo-charizard-ex",
    name: "Charizard ex",
    setName: "Obsidian Flames",
    number: "125/197",
    rarity: "Ultra Rare",
    // ★ 這裡：如果有預覽圖，就用你剛剛拍的；沒有才用 sample 卡圖
    imageUrl: previewUrl || "assets/sample-card.png",
    marketPrice: 25.5, // demo 價格
    currency: "USD",
    tcgApiUrl: "https://example.com/card/charizard-ex"
  };
}

// ====== 結果畫面渲染 ======
const resultContainer = document.getElementById("result-container");

function showLoadingResult() {
  resultContainer.classList.remove("empty");
  resultContainer.innerHTML = `
    <p>卡牌辨識中，請稍候...</p>
  `;
}

function renderEmptyResult(message) {
  resultContainer.classList.add("empty");
  resultContainer.innerHTML = `<p>${message}</p>`;
}

function renderResult(card) {
  if (!card) {
    renderEmptyResult("目前沒有掃描結果。");
    return;
  }

  resultContainer.classList.remove("empty");
  resultContainer.innerHTML = `
    <div class="card-header">
      <img class="card-image" src="${card.imageUrl || ""}" alt="${card.name}" />
      <div class="card-details">
        <h2>${card.name}</h2>
        <div class="card-meta">系列：${card.setName || "未知"}</div>
        <div class="card-meta">編號：${card.number || "-"}</div>
        <div class="card-meta">稀有度：${card.rarity || "-"}</div>
        <div class="card-price">
          估計價格：${formatPrice(card.marketPrice, card.currency)}
        </div>
        <div class="card-meta" style="margin-top:6px;color:#9ca3af;">
          ※ 目前為 Demo：顯示的是你剛剛拍的照片＋假卡片資訊。
        </div>
      </div>
    </div>
    <div class="card-actions">
      <button class="btn-primary" id="btn-add-to-collection">加入收藏</button>
      ${
        card.tcgApiUrl
          ? `<button class="btn-secondary" id="btn-open-link">查看詳情</button>`
          : ""
      }
    </div>
  `;

  const addBtn = document.getElementById("btn-add-to-collection");
  addBtn.addEventListener("click", () => {
    addCardToCollection(card);
    alert("已加入收藏！");
    renderCollection();
    switchToTab("collection");
  });

  const linkBtn = document.getElementById("btn-open-link");
  if (linkBtn && card.tcgApiUrl) {
    linkBtn.addEventListener("click", () => {
      window.open(card.tcgApiUrl, "_blank");
    });
  }
}

function formatPrice(price, currency) {
  if (price == null) return "未知";
  const symbol = currency === "USD" ? "$" : "";
  return symbol + price.toFixed(2) + (currency && currency !== "USD" ? ` ${currency}` : "");
}

// ====== 收藏功能（localStorage） ======
const COLLECTION_KEY = "pokemon_card_collection_v1";

function loadCollection() {
  try {
    const raw = localStorage.getItem(COLLECTION_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error("讀取收藏失敗：", e);
    return [];
  }
}

function saveCollection(list) {
  try {
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(list));
  } catch (e) {
    console.error("儲存收藏失敗：", e);
  }
}

function addCardToCollection(card) {
  const list = loadCollection();
  // 看看是否已存在（用 id + number + setName 做簡單判斷）
  const exists = list.some(
    (c) =>
      c.id === card.id &&
      c.number === card.number &&
      c.setName === card.setName
  );
  if (!exists) {
    list.push({
      ...card,
      addedAt: Date.now()
    });
    saveCollection(list);
  }
}

// ====== 收藏畫面渲染 ======
const collectionCountEl = document.getElementById("collection-count");
const collectionTotalPriceEl = document.getElementById("collection-total-price");
const collectionListEl = document.getElementById("collection-list");

function renderCollection() {
  const list = loadCollection();
  if (!list.length) {
    collectionCountEl.textContent = "0";
    collectionTotalPriceEl.textContent = "0";
    collectionListEl.innerHTML = `<p>尚未加入任何收藏。</p>`;
    return;
  }

  collectionCountEl.textContent = String(list.length);

  let totalPrice = 0;
  list.forEach((c) => {
    if (typeof c.marketPrice === "number") {
      totalPrice += c.marketPrice;
    }
  });
  collectionTotalPriceEl.textContent = totalPrice.toFixed(2);

  collectionListEl.innerHTML = "";
  list
    .slice()
    .sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))
    .forEach((card) => {
      const div = document.createElement("div");
      div.className = "collection-item";
      div.innerHTML = `
        <img src="${card.imageUrl || ""}" alt="${card.name}" />
        <div class="collection-item-main">
          <div class="collection-item-title">${card.name}</div>
          <div class="collection-item-meta">
            系列：${card.setName || "-"} · 編號：${card.number || "-"}
          </div>
          <div class="collection-item-price">
            估計價格：${formatPrice(card.marketPrice, card.currency)}
          </div>
        </div>
      `;
      collectionListEl.appendChild(div);
    });
}

// 初始渲染收藏
renderCollection();

// ====== PWA：註冊 service worker ======
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js")
      .catch((err) => console.warn("Service worker 註冊失敗（先忽略）：", err));
  });
}
