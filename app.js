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
let lastCapturedImageUrl = null; // 記住剛剛拍的照片預覽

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

  // 轉成 Blob（未來可以丟給真正的辨識 API）
  canvasEl.toBlob(async (blob) => {
    if (!blob) {
      alert("擷取影像失敗，請再試一次。");
      return;
    }

    showLoadingResult();
    try {
      // 目前：不做自動辨識，只是建立一個「空的卡片資料」
      const card = await mockRecognizeCard(blob, lastCapturedImageUrl);
      lastRecognizedCard = card;
      renderResult(card);
      switchToTab("result");
    } catch (e) {
      console.error(e);
      alert("處理失敗，請稍後再試。");
      renderEmptyResult("處理失敗，請再拍一次。");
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

// ====== 模擬「建立一筆卡片資料」，目前不做自動辨識 ======
async function mockRecognizeCard(imageBlob, previewUrl) {
  // 模擬等待
  await new Promise((resolve) => setTimeout(resolve, 500));

  // 目前不做自動辨識，只是給一個空的卡片資訊，讓使用者手動填寫
  return {
    id: `local-${Date.now()}`,
    name: "",
    setName: "",
    number: "",
    rarity: "",
    imageUrl: previewUrl || "assets/sample-card.png",
    marketPrice: null,
    currency: "TWD",
    tcgApiUrl: ""
  };
}

// ====== 結果畫面渲染（改成可以編輯卡片資訊） ======
const resultContainer = document.getElementById("result-container");

function showLoadingResult() {
  resultContainer.classList.remove("empty");
  resultContainer.innerHTML = `
    <p>卡片處理中，請稍候...</p>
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
      <img class="card-image" src="${card.imageUrl || ""}" alt="${card.name || "card"}" />
      <div class="card-details">
        <h2>編輯卡片資訊</h2>
        <div class="card-meta" style="font-size:13px;color:#6b7280;">
          目前尚未串接自動辨識，請依照卡面手動輸入卡片資料。
        </div>
        <div class="card-meta">
          <label>卡片名稱：<br>
            <input id="input-card-name" type="text" placeholder="例如：皮卡丘 V" style="width:100%;padding:4px;margin-top:2px;">
          </label>
        </div>
        <div class="card-meta">
          <label>系列 / 擴充包：<br>
            <input id="input-card-set" type="text" placeholder="例如：SV1a 強化擴充包 朱&紫" style="width:100%;padding:4px;margin-top:2px;">
          </label>
        </div>
        <div class="card-meta">
          <label>卡號（編號）：<br>
            <input id="input-card-number" type="text" placeholder="例如：001/100" style="width:100%;padding:4px;margin-top:2px;">
          </label>
        </div>
        <div class="card-meta">
          <label>稀有度：<br>
            <input id="input-card-rarity" type="text" placeholder="例如：R、RR、SAR..." style="width:100%;padding:4px;margin-top:2px;">
          </label>
        </div>
        <div class="card-meta">
          <label>估計價格（可填 TWD）：<br>
            <input id="input-card-price" type="number" step="0.01" min="0" placeholder="例如：150" style="width:100%;padding:4px;margin-top:2px;">
          </label>
        </div>
      </div>
    </div>
    <div class="card-actions">
      <button class="btn-primary" id="btn-save-card">儲存到收藏</button>
    </div>
  `;

  const btnSave = document.getElementById("btn-save-card");
  const nameInput = document.getElementById("input-card-name");
  const setInput = document.getElementById("input-card-set");
  const numberInput = document.getElementById("input-card-number");
  const rarityInput = document.getElementById("input-card-rarity");
  const priceInput = document.getElementById("input-card-price");

  btnSave.addEventListener("click", () => {
    const name = nameInput.value.trim();
    if (!name) {
      alert("請至少填寫卡片名稱。");
      return;
    }

    const setName = setInput.value.trim();
    const number = numberInput.value.trim();
    const rarity = rarityInput.value.trim();
    const priceStr = priceInput.value.trim();
    const price = priceStr ? Number(priceStr) : null;

    const filledCard = {
      ...card,
      name,
      setName,
      number,
      rarity,
      marketPrice: isNaN(price) ? null : price,
      currency: "TWD"
    };

    addCardToCollection(filledCard);
    alert("已儲存到收藏！");
    renderCollection();
    switchToTab("collection");
  });
}

// ====== 價格格式 ======
function formatPrice(price, currency) {
  if (price == null) return "未知";
  let symbol = "";
  if (currency === "USD") symbol = "$";
  if (currency === "TWD") symbol = "NT$";
  return symbol + price.toFixed(2) + (currency && currency !== "TWD" && currency !== "USD" ? ` ${currency}` : "");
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
  list.push({
    ...card,
    addedAt: Date.now()
  });
  saveCollection(list);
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
        <img src="${card.imageUrl || ""}" alt="${card.name || "card"}" />
        <div class="collection-item-main">
          <div class="collection-item-title">${card.name || "(未命名卡片)"}</div>
          <div class="collection-item-meta">
            系列：${card.setName || "-"} · 編號：${card.number || "-"} · 稀有度：${card.rarity || "-"}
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
