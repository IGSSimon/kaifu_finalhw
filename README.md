# 琥珀筆記 Amber Notes｜威士忌品飲筆記

> 幫威士忌新手拍下這瓶、看懂這瓶、學會怎麼喝，並依口味推薦下一瓶的品飲筆記工具。

- **線上網址**：https://igssimon.github.io/kaifu_finalhw/
- **使用提醒**：在 LINE 等 App 內建的瀏覽器裡，「開啟相機」可能無法使用，建議改用 Chrome 或 Safari 開啟。從 LINE 分享時可以用 `https://igssimon.github.io/kaifu_finalhw/?openExternalBrowser=1`，點開會直接改用手機預設的瀏覽器。

<!-- 本專案沒有使用任何 API Key，部署在 GitHub Pages，不需要 Vercel -->

### 畫面預覽

| 桌機版 | 手機版 |
| :-: | :-: |
| ![桌機版首頁](./images/preview-desktop.png) | ![手機版酒庫](./images/preview-mobile.png) |

## 一、專案簡介與動機（WHAT & WHY）

- **目標使用者**：剛開始接觸威士忌、看不懂酒標術語的新手（20～35 歲上班族、學生）。
- **解決的問題**：
  1. 在酒專或朋友家看到一瓶酒，酒標是英文、資訊零散，要查好幾個網站。
  2. 看不懂「泥煤」「雪莉桶」「單一麥芽」，不知道會是什麼味道。
  3. 不知道各通路大概多少錢，也不知道該用什麼杯子、要不要加水加冰。
  4. 喝過幾瓶後忘了自己喜歡哪支、為什麼喜歡，下次又不知道買什麼。
- **帶來的幫助**：一個打開手機就能用的網頁，把「拍照記錄 → 從酒庫選出這瓶 → 看懂資訊與喝法 → 打分數寫心得 → 推薦下一瓶」串成一條流程。

## 二、核心功能（MVP）

- [x] **F1 酒庫瀏覽與搜尋篩選**：20 支威士忌卡片，可依關鍵字、類型、產區、風味、泥煤程度疊加篩選，並依評分、價格、泥煤排序。
- [x] **F2 酒款詳細資訊**：Modal＋5 個 Tabs，包含基本資訊、釀造與風味、各通路價格（標出最低價）、適飲建議（酒杯、溫度、加水比例、喝法）、評論。
- [x] **F3 拍照品飲紀錄**：手機可直接開後鏡頭拍照或從相簿上傳，照片用 canvas 壓縮成縮圖，再從酒庫搜尋選出「這是哪一瓶」，打分數寫心得；紀錄可新增、修改、刪除。
- [x] **F4 評論**：可看範例評論，並新增、修改、刪除自己的評論，平均分數即時更新。
- [x] **F5 收藏**：卡片與詳細頁都能一鍵收藏，「我的收藏」區塊集中列出。
- [x] **F6 偏好分析與推薦**：依收藏，以及評論與品飲紀錄的星等，算出口味輪廓（風味、產區、泥煤與酒體傾向），推薦你還沒收藏、評論或記錄過的酒並顯示契合度與理由；沒有資料時改推新手入門款。
- [x] **輔助功能**：威士忌入門指南（Offcanvas＋Accordion，依學習順序分 11 章，可搜尋）、年齡確認、飲酒警語、Toast 操作回饋、清除我的資料。
- [x] **防呆**：載入中（Spinner）、查無資料（含清除條件按鈕）、連線失敗（Alert＋重新載入按鈕）；使用者輸入一律以純文字顯示，避免 XSS。
- [x] 所有收藏、評論、紀錄都存在 localStorage，**按 F5 資料不會消失**。

> 💡 **關於「辨識」**：要讓網站自動認出酒標，得呼叫需要 API Key 的影像辨識服務。金鑰不能寫在前端或上傳 GitHub，正確做法是依《API 操作大全》03 做法 B，把金鑰放在 Vercel 環境變數，由後端代為呼叫。這需要另外寫後端並改用 Vercel 部署，考量作業範圍，本版先用「拍照＋從清單選酒」，AI 辨識列為未來擴充。

## 三、資料來源與 API 說明

- **資料來源**：自建本地 JSON
  - `./data/whiskies.json`：20 支威士忌（蘇格蘭各產區、日本、台灣、美國波本），由我規劃欄位，AI 協作產生資料初稿；內容未逐筆對照官方資料，僅供作業示範。
  - `./data/guide.json`：威士忌入門指南，從「先認識威士忌」、原料與發芽、糖化與發酵、蒸餾、橡木桶、產區、酒標、品飲、喝法，到法規與進修，共 11 章、63 個名詞。每個名詞有一句話重點和補充說明，部分附「在本站試試」，帶讀者回到酒庫實際篩選比較。內容由 AI 協作整理，法規與數字是一般性說明，不是法律意見。
  - ⚠️ 各通路價格為**作業用示意參考價**（2026-12），範例評論為**示意資料**，網站上皆已標註。
- **使用到的資料欄位**：酒名（`name`、`nameEn`）、酒廠（`distillery`）、產地（`country`、`region`）、類型（`type`）、酒齡（`age`）、酒精度（`abv`）、熟成桶（`cask`）、成份（`ingredients`）、釀造方法（`process`）、評價與定位（`quality`）、泥煤程度（`peat`）、酒體（`body`）、風味標籤（`flavors`）、品飲筆記（`notes`）、適飲建議（`serving`）、通路價格（`prices`）、範例評論（`reviews`）、酒瓶照片（`image`）、照片授權（`credit`：作者、授權、原始連結）、新手友善（`beginner`，沒有偏好資料時推薦入門款用）、本月精選（`featured`，首頁輪播用）。
- **酒瓶照片**：20 張都取自 Wikimedia Commons，依各自的授權使用（CC BY、CC BY-SA，1 張公有領域），網站詳細頁的照片下方也有標示。格蘭花格 15 年的照片有裁切，去掉兩側入鏡的其他酒瓶。

  | # | 酒款 | 作者 | 授權 | 來源 |
  | :-: | :-- | :-- | :-- | :-- |
  | 1 | 格蘭菲迪 12 年 | Blueye | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Bottle_of_Glenfiddich_12yo.jpg) |
  | 2 | 百富 12 年雙桶 | Ras | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Balvenie_DoubleWood_Single_Malt.jpg) |
  | 3 | 格蘭利威 12 年 | ChickenFalls | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:The_Glenlivet_-_12_yr_Single_Malt.JPG) |
  | 4 | 拉弗格 10 年 | Blueye | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Laphroaig_10YO.JPG) |
  | 5 | 樂加維林 16 年 | Céréales Killer | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Lagavulin_Single_Islay_Malt_16.jpg) |
  | 6 | 雅柏 10 年 | DYVER | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Ardbeg_10_Jahre_Flasche.jpg) |
  | 7 | 泰斯卡 10 年 | P. Brundel | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Talisker_Single_Malt_Scotch_Whisky_10_years_old.jpg) |
  | 8 | 高原騎士 12 年 | Felix Stember | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Bottle_of_Highland_Park_Single_Malt_12y.JPG) |
  | 9 | 格蘭傑經典 10 年 | Nebydlogop | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Glenmorangie_10.jpg) |
  | 10 | 格蘭花格 15 年 | Yoshee | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Glenfarclas_15y_bottle.jpg) |
  | 11 | 歐本 14 年 | Björn Rath | Public domain | [Commons](https://commons.wikimedia.org/wiki/File:Oban_14yo.jpg) |
  | 12 | 歐肯特軒 12 年 | Nebydlogop | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Auchentoshan_12.jpg) |
  | 13 | 格蘭帝 15 年 | Keeezawa | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:GlenScotia15yo.jpg) |
  | 14 | 約翰走路黑牌 12 年 | Iceman7840 | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Johnnie_Walker_Black_Label.jpg) |
  | 15 | 山崎 12 年 | Look Sharp! | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:The_Yamazaki_Single_Malt_Whisky_Aged_12_years.JPG) |
  | 16 | 響 Japanese Harmony | Indrajit Das | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Hibiki_Harmony_Whisky_01.tif) |
  | 17 | Nikka From the Barrel | Dominic Lockyer | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Nikka_Whisky_From_the_Barrel,_Japan.jpg) |
  | 18 | 噶瑪蘭經典 | othree | CC BY 2.0 | [Commons](https://commons.wikimedia.org/wiki/File:Kavalan_single_malt_whiskey.jpg) |
  | 19 | 美格波本 | Céréales Killer | CC BY-SA 4.0 | [Commons](https://commons.wikimedia.org/wiki/File:Maker%27s_Mark.jpg) |
  | 20 | 水牛足跡波本 | Craiglduncan | CC BY-SA 3.0 | [Commons](https://commons.wikimedia.org/wiki/File:Buffalo_Trace.JPG) |

- **資料串接方式**：使用 Axios（`async / await`＋`try / catch`）讀取 JSON，在 `api.js` 用 `map()` 把 id、價格、評分轉成數字，缺少的欄位補上空陣列，再交給畫面；使用者資料存在 localStorage（`amber_favorites`、`amber_reviews`、`amber_tastings`）。

## 四、使用技術與工具

- **前端技術**：HTML5、CSS3、JavaScript（ES6+）、Bootstrap 5（Navbar、Card、Modal、Tabs、Offcanvas、Accordion、Toast、Alert、Spinner、Grid）、Bootstrap Icons、Axios
- **加分技術**：
  - **Swiper**：首頁「本月精選」輪播（`js/ui.js` 的 `renderFeatured()`）；系統開啟「減少動態」設定時，不會自動輪播，改成手動滑動。
  - **GSAP**：酒款卡片、品飲紀錄的進場淡入動畫（`js/ui.js` 的 `animateIn()`），只動 `opacity` 與 `transform`，開啟「減少動態」時不播放。
- **瀏覽器 API**：`<input capture="environment">` 開啟手機相機、`FileReader`＋`canvas` 壓縮照片、`localStorage`
- **開發與除錯工具**：VS Code（Live Server）、Chrome DevTools（F12）、Claude Code（AI 協作）
- **版本控制與部署**：Git、GitHub、GitHub Pages

## 五、專案目錄結構

```text
amber-notes/
├── index.html            # 主頁面（一頁式：首頁、酒庫、拍照品飲、收藏、推薦）
├── css/
│   └── style.css         # 自訂主題（顏色字型集中在 :root token）、RWD
├── js/
│   ├── api.js            # 資料層：Axios 讀 JSON、localStorage 讀寫（第 1 個載入）
│   ├── recommend.js      # 邏輯層：平均分數、偏好分析、推薦演算法（第 2 個）
│   ├── photo.js          # 工具：照片讀取與 canvas 壓縮（第 3 個）
│   ├── ui.js             # 畫面層：渲染卡片、Modal、狀態提示、Toast、動畫（第 4 個）
│   └── main.js           # 入口：全域狀態、開頁流程、事件綁定（最後載入）
├── data/
│   ├── whiskies.json     # 20 支威士忌資料
│   └── guide.json        # 威士忌入門指南（11 章）
├── images/               # favicon、README 預覽截圖、whiskies/ 酒瓶照片
├── docs/
│   ├── 專案規劃書.md      # 開發前寫好的需求與規格（給 AI 的專案說明書）
│   └── 02.API操作大全/    # 課程提供的除錯手冊
├── CLAUDE.md             # 給 AI 的專案規則
└── README.md             # 專案說明文件
```

## 六、本機啟動方式

1. 下載或 Clone 本專案：`git clone https://github.com/IGSSimon/kaifu_finalhw.git`
2. 使用 VS Code 開啟專案資料夾
3. 右鍵點選 `index.html` ➔ 選擇 **Open with Live Server** 即可瀏覽（不要直接雙擊，`file://` 會讀不到 JSON）
4. 想重設資料：點頁尾「清除我的資料」，或 F12 ➔ Application ➔ Local Storage 刪除 `amber_` 開頭的項目

## 七、回答以下問題

### 什麼是 CORS（跨來源資源共用）？遇到時該如何處理？

瀏覽器有同源政策，協定、主機、連接埠有一個不同就是跨來源，網頁的 JavaScript 預設讀不到跨來源的回應。CORS 是伺服器開放讀取的機制：提供 API 的後端在回應標頭加上 Access-Control-Allow-Origin 允許我的網站，瀏覽器才會交出資料，所以前端程式怎麼改都解決不了。遇到時可以換支援 CORS 的 API，或把不常變動的資料存成自己的 JSON 變成同源，或自己寫後端轉發。本專案的資料都放在同一個網站，不會遇到 CORS。

### 什麼是同步與非同步？在 Axios 串接資料時有什麼差別？

同步是一行做完才做下一行，遇到耗時工作整個畫面會卡住。非同步是先把耗時工作交出去，等結果回來再處理，期間畫面仍可操作。Axios 請求要花時間，所以回傳的是 Promise。我在 async 函式裡用 await 等資料回來再渲染，用 try catch 接住失敗，請求開始前先顯示載入中，成功就畫卡片，失敗就顯示錯誤提示和重試按鈕。

### 為什麼 API Key／Bearer Token 不能寫在前端程式碼或上傳到 GitHub？

前端的 HTML、CSS、JS 會被完整下載到使用者的瀏覽器，按 F12 就看得到，寫在裡面等於公開。上傳到 GitHub 後，就算之後刪掉，歷史紀錄仍查得到。別人拿到金鑰就能用我的名義呼叫服務、用光額度甚至產生費用。本專案的資料都是自建 JSON，本來就用不到金鑰；若未來要做 AI 酒標辨識，會把金鑰放在 Vercel 環境變數，由後端代為呼叫，前端和 GitHub 上都不會出現金鑰。

### 什麼是職責分離？為什麼要把 JS 拆成多個檔案？

職責分離是讓每個部分只負責一件事。我把 JS 拆成五個檔：api 負責讀取與存檔，recommend 只做推薦計算，photo 只處理照片，ui 只負責畫面，main 負責流程與事件。好處是出錯時知道去哪找，例如資料讀不到看 api，畫面錯看 ui；修改推薦公式也不會動到畫面。檔案用一般 script 依序載入，被呼叫的放前面，main 最後。

### 資料、資料處理與資訊之間有什麼關係？請以你的作品為例說明。

資料是原始的事實，資料處理是整理與計算，資訊是處理後對使用者有意義的結果。在我的作品中，資料是 JSON 裡每支酒的風味標籤與泥煤程度，以及使用者的收藏、評論和品飲紀錄。處理是收藏的酒權重加二，評論和紀錄的權重是星等減三，五星加二、一星減二，累加成各風味與產區的偏好分數，再算每支酒的契合度。得到的資訊是你偏好煙燻與泥煤，推薦你泰斯卡十年，讓使用者知道下一瓶買什麼。

### 在這次與 AI 協作的過程中，你把哪些事交給 AI？哪些決定與檢查是由你自己完成的？

<!-- ⚠️ 這題請依自己實際的協作經驗改寫，下面是草稿 -->

我自己決定題目、目標使用者與想要的功能，並在 AI 指出限制後做取捨：只做威士忌、用從清單選酒代替 AI 辨識、評論用範例資料。交給 AI 的是整理規劃書、產生二十支酒的資料初稿、依規格分步驟寫程式和說明報錯原因。我負責逐條對照驗收條件實測，用手機確認相機能開啟，檢查酒款資訊與價格標示，並確認程式碼中沒有任何金鑰。

---

**資料聲明**：酒款資料為課堂作業用途整理；價格為示意參考價、評論為示意資料。**禁止酒駕　飲酒過量，有害健康　未滿十八歲請勿飲酒**
