# 專案規則（Bootstrap 5 + Axios 純前端作業）

專案：琥珀筆記 Amber Notes（威士忌品飲筆記）。完整規格見 `docs/專案規劃書.md`，開發前先讀對應章節。

1. 只用 HTML / CSS / JavaScript + Bootstrap 5 (CDN) + Axios (CDN)；加分項 Swiper、GSAP 用 CDN。不要改用其他框架或安裝套件。
2. JS 依職責拆檔，用一般 `<script src>` 依 axios → bootstrap → swiper → gsap → api.js → recommend.js → photo.js → ui.js → main.js 的順序引入；不要用 `type="module"`、`import`、`export`。
   - `api.js`：Axios 讀 JSON、localStorage 讀寫（不碰 DOM）
   - `recommend.js`：平均分數、偏好分析、推薦演算法（純計算，不碰 DOM）
   - `photo.js`：照片讀取與 canvas 壓縮
   - `ui.js`：所有 render 函式、狀態提示、Toast、動畫
   - `main.js`：全域狀態、開頁流程、事件綁定（最後載入）
3. 每個 JS 檔最上層的變數名稱不可重複。
4. 按鈕事件用 `addEventListener`（動態產生的元素用事件委派），不要在 HTML 寫 `onclick` 屬性。
5. 讀資料用 `async / await` + `try / catch`（`await` 一律寫在 `async function` 裡），並做到三種狀態：載入中（Spinner）、查無資料（空陣列，用 `if` 判斷）、連線失敗（Alert＋重試按鈕）。
6. 酒款資料每次從 `./data/whiskies.json` 讀（唯讀）；使用者資料（`amber_favorites`、`amber_reviews`、`amber_tastings`）存 localStorage，存入前 `JSON.stringify`，讀出後 `JSON.parse`，寫入要處理空間不足的錯誤。
7. 自己的資料檔路徑一律寫 `./data/xxx.json`（不要用 `/` 開頭），檔名全小寫。
8. 嚴禁把任何機密寫進程式碼或提交到 Git：API Key、Token、`.env`、資料庫連線字串、JWT Secret、密碼、私鑰與憑證檔、服務帳號檔、Webhook 網址、個人資料。需要金鑰時先告訴我，不要自行處理。
9. 使用者輸入（評論、心得）一律用 `textContent` 顯示，不要用 `innerHTML` 直接插入。
10. 顏色與字型只能用 `css/style.css` 最上方 `:root` 宣告的 token；動畫只動 `transform` / `opacity`，並提供 `prefers-reduced-motion` 替代。
11. 新增風味標籤只能用規劃書 3.2 的 16 個固定詞彙，否則推薦演算法比對不到。
12. 遇到錯誤時，先讀 `docs/02.API操作大全/00_目錄與症狀速查表.md` 的「症狀速查表」，再讀它指向的單元，對照報錯原文判斷原因，再提出最小改動的修法。
