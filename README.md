# 寶可夢卡牌掃描器（PWA Demo）

這是一個可以在 iPhone 上使用的寶可夢卡牌掃描 Demo：

- 使用瀏覽器相機拍攝卡牌
- 呼叫「卡牌辨識 API」（目前為假資料模擬）
- 顯示卡牌資訊與估計價格
- 可以加入收藏，收藏記錄儲存在 `localStorage`
- 已加入 PWA 設定，可加到主畫面當成 App 使用

## 使用方式

1. 把整個專案上傳到 GitHub repository，例如：`pokemon-card-scanner`。
2. 在 GitHub 「Settings」 → 「Pages」：
   - Source 選擇 `Deploy from a branch`
   - Branch 選 `main`（或 `master`）/ 根目錄
3. 等 Pages 部署完成後，使用 iPhone Safari 開啟該網址。
4. 在 Safari 下方分享列中，選擇「加入主畫面」，即可當作 App 使用。

## 注意

- `app.js` 中目前使用 `mockRecognizeCard` 假函式模擬辨識結果。
- 未來若要串接真實的卡牌影像辨識 API，只要：
  - 在 `mockRecognizeCard` 中改成 `fetch` 到你的後端 API
  - 後端回傳的資料格式對應 `renderResult` 使用的欄位即可。
