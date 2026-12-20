# AMC 研題

手機優先、可離線安裝的 AMC 8 / AMC 10 / AMC 12 真題與解析 PWA，介面與學習內容以繁體中文（香港）呈現。

收錄 **50 份試卷、1,250 道題目、264 幅本地 SVG 圖形**，全部題目均附選擇題選項、答案、提示與完整解析，並以內置 KaTeX 排版數學公式。

- **AMC 8**（10 份）：2016–2020、2022–2026
- **AMC 10 A/B**（20 份）：2017–2026，每年 A、B 卷各一份
- **AMC 12 A/B**（20 份）：2017–2026，每年 A、B 卷各一份

> 關於 2021 年：MAA 在 2021 日曆年沒有舉辦 AMC 8，因此 AMC 8 以 2016 年補足十屆；AMC 10 / 12 的 2021 年 A、B 卷則齊全。
> 部分題目同時出現於 AMC 10 與 AMC 12 試卷（42 組相同題面），在題庫中按試卷各自保留為獨立紀錄。

## 在線使用

已發佈到 GitHub Pages（公開）：

<https://chunsiuwing.github.io/amc-yanti/>

原始碼：<https://github.com/chunsiuwing/amc-yanti>

---

## 快速開始

需要 Python 3（只為本機伺服器；應用本身是純靜態檔案）。Service Worker 需要 `localhost` / `127.0.0.1` 或 HTTPS 才能運作。

```powershell
cd amc-yanti
python -X utf8 -m http.server 8787 --bind 127.0.0.1
```

然後以 Chrome / Edge / Safari 開啟 <http://127.0.0.1:8787/index.html>。

> 不要直接以 `file://` 開啟 `index.html`：Service Worker、離線快取與安裝功能會被停用。

### 安裝到手機主畫面

| 平台 | 步驟 |
| --- | --- |
| Android（Chrome / Edge） | 開啟網址 → 瀏覽器選單「⋮」→「安裝應用程式」或「加到主畫面」 |
| iPhone / iPad（Safari） | 開啟網址 → 分享圖示 →「加入主畫面」→「新增」 |
| 電腦（Chrome / Edge） | 點網址列右側安裝圖示，或選單「安裝 AMC 研題」 |

首次連線後，Service Worker 會預先快取整個應用外殼、KaTeX 連同全部字體、數據包與 264 幅圖形（共 297 個預緩存項目），之後完全離線也能開啟深層連結如 `#/paper/amc8-2016`、作答、看解析。

---

## 功能

- **首頁**：問候與連續學習天數、今日目標進度、每日一題、三組級別入口（AMC 8 / 10 / 12）、近 7 日答題節奏、最新五份試卷。
- **題庫**：分「題目」與「試卷」兩個分頁。
  - 題目：關鍵字搜尋（題面、概念、年份、卷別等），按級別、課題、狀態篩選，分頁載入更多，逐題收藏。
  - 試卷：按級別篩選，按年份分組動態列出全部 50 份試卷，顯示最佳得分。
- **試卷詳情**：題目一覽、練習模式（即時批改、提示、逐題進度）與模考模式（限時計分）。
- **練習模式**：單題練習、整卷練習、錯題重做、收藏練習、每日一題、模考後逐題檢視。支援提示、即時批改、收藏、離開確認、完成摘要（正確率、用時、答對／答錯／未作答、待留意題目可點擊跳回、繼續作答／再練一次／返回）。
- **模擬考試**：開考前確認、倒數計時（AMC 8：40 分鐘／25 題／滿分 25；AMC 10/12：75 分鐘／25 題／每題 6 分、未答 1.5 分／滿分 150）、答題卡、標記題目、上一題／下一題、重新載入後恢復進度、時間到自動交卷、剩餘時間不足時離站提示。
- **成績與解析**：總分、用時、答對率、答對／答錯／未答統計、可展開的逐題解析（全部／只看錯題）、再考一次、查看試卷。
- **錯題本**：待攻克／已掌握分頁；重做答對即自動移至「已掌握」，也可手動標記；「全部重做」一次練習所有待攻克錯題。
- **我的收藏**：逐題取消收藏，或將全部收藏一次過集中練習。
- **我的學習**：暱稱、每日目標（5–30 題）、累計答題、整體正確率、學習時間、連續學習天數、模考紀錄（可點開重看成績）、安裝指引、資料來源說明、重設所有學習進度。
- **離線 PWA**：應用外殼、公式字體、數據、圖形全部本地快取；快取版本由內容雜湊自動產生。

介面採 430px 手機框架（桌面置中顯示），底部四個分頁：首頁／題庫／錯題本／我的。路由使用 hash（`#/home`、`#/library?tab=papers&contest=amc10`、`#/paper/<id>`、`#/q/<qid>`、`#/practice`、`#/exam`、`#/result/<examId>`、`#/wrong`、`#/bookmarks`、`#/me`）。

學習進度存於 `localStorage`（`amc-yanti:v1`），進行中的練習存於 `sessionStorage`（`amc-yanti:practice:v1`），全部只留在使用者自己的裝置上，不會上傳。

---

## 專案結構

```
amc-yanti/
├── index.html                 應用外殼（載入本地 KaTeX、js/data.js、js/app.js）
├── manifest.webmanifest       PWA manifest（standalone、icons、start_url ./#/home）
├── sw.js                      由 scripts/make_sw.py 產生（內容雜湊版本 + 預緩存清單）
├── css/app.css                全部樣式（暖米色底、鈷藍主色、珊瑚與青綠點綴）
├── js/
│   ├── app.js                 全部應用邏輯（路由、首頁、題庫、練習、模考、錯題本、收藏、我的）
│   └── data.js                由 scripts/build_data.py 產生的數據包（約 2.8 MB，v2.0.0）
├── vendor/katex/              KaTeX 0.16.22（JS、CSS、20 個 woff2 字體）
├── assets/figures/            264 幅本地 SVG 圖形（題面圖與解析圖）
├── icons/                     PWA 圖示（192、512、maskable 512、apple-touch-icon、favicon）
├── data/source/               50 份原始題庫 JSON 快取（來自 LIVE by Po-Shen Loh）
└── scripts/
    ├── fetch_sources.py       下載並驗證 50 份試卷與 264 幅圖形
    ├── build_data.py          簡轉繁、概念對照、主題與難度整理，輸出 js/data.js
    ├── make_icons.py          以 Pillow 繪製 PWA 圖示
    ├── make_sw.py             依內容雜湊改寫 sw.js 的版本與預緩存清單
    ├── validate_data.py       驗證數據、PWA、快取清單與 JS 語法
    └── check_math.js          以內置 KaTeX 逐一渲染全部公式
```

---

## 資料流程與重新建置

資料管道為：**抓取原始題庫 → 轉換與整理 → 產生 Service Worker → 驗證**。

```powershell
# 1. 下載 50 份試卷 JSON 與 264 幅 SVG 圖形（已存在的檔案不會重下）
python -X utf8 scripts/fetch_sources.py
#    重新下載全部來源與圖形
python -X utf8 scripts/fetch_sources.py --refresh
#    只補回缺少的圖形
python -X utf8 scripts/fetch_sources.py --figures-only

# 2. 簡轉繁（OpenCC s2hk）、概念中譯、主題分類、難度，輸出 js/data.js
python -X utf8 scripts/build_data.py

# 3. 重新產生 sw.js（快取版本 = 所有預緩存檔案的內容雜湊）
python -X utf8 scripts/make_sw.py

# 4. 驗證
python -X utf8 scripts/validate_data.py
node scripts/check_math.js
node --check js/app.js
```

可選：`python -X utf8 scripts/make_icons.py` 重新繪製圖示（需要 Pillow）。

**重要**：每次修改 `index.html`、`css/`、`js/`、數據、圖形或字體後，都要重新執行 `python -X utf8 scripts/make_sw.py`，否則已安裝的用戶端不會收到新版本。

### 相依套件

- **Python 3**：`requests`（抓取來源）、`opencc-python-reimplemented`（簡轉繁，`OpenCC('s2hk')`）、`Pillow`（只於重新繪製圖示時需要）
- **Node.js**：`node --check` 語法檢查與 `scripts/check_math.js` 公式渲染測試（使用專案內 `vendor/katex/katex.min.js`，無需 `npm install`）

### 資料格式

`js/data.js` 只做一件事：`window.AMC_DATA = {...}`。

```
{
  meta: { version, generatedAt, paperCount, questionCount, title, source, sourceUrl, note },
  contests: [...],
  topics: [...],
  papers: [{ id, contest, year, form, label, exam, questionIds, durationMin, ... }],
  questions: {
    "<paperId>-q<NN>": {
      id, paperId, contest, year, number, label, exam, topic, topicLabel,
      concepts[], difficulty(1–5), difficultyLabel, elo, estSeconds,
      answer("A"–"E"), choices{A..E}, question, hints[], solution,
      preview, plain, searchText
    }
  }
}
```

試卷 id 形如 `amc8-2016`、`amc10-2017A`、`amc12-2026B`；題目 id 為 `試卷id-qNN`（例如 `amc10-2026A-q10`）。`question`、`solution`、`choices`、`hints` 均為經整理的可信 HTML（只含少量標籤、`\\(...\\)` 行內數學與 `\\[...\\]` 展示數學、本地 `<img class="fig">` 圖形）。可由 `js/data.js` 直接窺看，或在瀏覽器主控台讀 `window.AMC_DATA`。

**經過驗證的數據統計（v2.0.0）**

- 50 份試卷：AMC 8 × 10、AMC 10 × 20、AMC 12 × 20；每份 25 題，共 1,250 題
- 答案分佈：A 176、B 269、C 291、D 322、E 192
- 主題：幾何 416、代數 352、數論 234、計數與機率 124、應用與數據 104、邏輯與雜題 20
- 難度 1–5：161 / 338 / 381 / 248 / 122
- 圖形：264 幅 SVG（全部本地化並存在於 `assets/figures/`）
- 公式：33,849 條（32,668 行內、1,181 展示），分佈於 11,250 個文字欄位，全部以 KaTeX 0.16.22 成功渲染

> 難度、預估時間與 Elo 值是依題號位置、主题與概念啟發式估算，並非官方數據；概念中譯、主题分類為人工對照表加規則整理。

---

## 測試

```powershell
python -X utf8 scripts/validate_data.py   # 數據完整性、答案與選項、提示、HTML 標籤、TeX 分隔符、圖形、manifest、icons、預緩存與雜湊、JS 語法
node scripts/check_math.js                # 以內置 KaTeX 渲染 js/data.js 內全部公式，任何解析錯誤即失敗
node --check js/app.js                    # 應用程式語法檢查
```

`validate_data.py` 會解析真正的 `js/data.js`，核對：50 份試卷、每份 25 題、年級與卷別覆蓋（AMC 8 十份、AMC 10/12 各二十份）、id 與卷別一致、答案為 A–E 且五個選項齊全、每題至少有提示與解析、所有概念均有中文名稱、只使用允許的 HTML 標籤、`\\(...\\)`／`\\[...\\]` 分隔符成對（並正確處理 LaTeX 換行 `\\\\` 與結尾控制空格）、264 幅圖形存在且為 SVG、manifest 與圖示齊全、`sw.js` 預緩存覆蓋所有檔案且快取雜湊與現況一致、`js/app.js` 與 `js/data.js` 通過 `node --check`。

手動／瀏覽器測試涵蓋（已於 Chrome 驗證）：

- 首頁、每日一題（答題後更新狀態、摘要、再練一次）、級別入口顯示 10／20／20 份
- 題庫搜尋、各級別篩選（AMC 8 → 10 份、AMC 10 → 20 份、AMC 12 → 20 份）、年份分組、載入更多
- 舊卷 `2016 AMC 8`、`2017 AMC 10A`、`2017 AMC 12B`、`2017 AMC 8` 的題目、解析、圖形與公式
- 練習流程：答對／答錯／跳過、提示、完成摘要、繼續作答、點擊待留意題目跳回、再練一次、離開確認、返回
- 模考流程：開考確認、作答、下一題、標記、答題卡、交卷確認、成績頁、逐題解析展開
- 錯題本：全部重做、答對自動移至已掌握、待攻克數量更新
- 我的收藏：全部練習、逐項取消收藏、空狀態
- 我的學習：設定每日目標、修改暱稱、重設所有學習進度、模考紀錄
- 離線：停止本機伺服器後重新載入深層連結 `#/paper/amc8-2016`、開啟含圖題目 `#/q/amc8-2016-q22` 作答，題面圖與解析圖、KaTeX 公式與字體全部由快取載入

### Service Worker 更新注意事項

- `sw.js` 由 `scripts/make_sw.py` 產生，快取名稱形如 `amc-yanti-<內容雜湊前 12 位>`。
- 若只改動了資料或應用檔案而沒有重跑 `make_sw.py`，瀏覽器不會察覺更新。
- 重新產生 `sw.js` 後，第一次重新載入可能仍由舊快取提供頁面，新 Service Worker 在背景安裝並啟用；再重新載入一次便會使用新快取。若在測試時想強制乾淨狀態，可在 DevTools → Application 清除 site data，或以無痕視窗開啟。

---

## 資料來源、授權與注意事項

- **題目版權**：AMC 8、AMC 10、AMC 12 題目版權屬 **美國數學協會（Mathematical Association of America, MAA）**。本專案僅供個人學習與教學用途，不得作商業轉載或轉售。
- **實際抓取來源**：**LIVE by Po-Shen Loh** — <https://live.poshenloh.com/zh/past-contests>
  - 例：AMC 10 2026 → <https://live.poshenloh.com/zh/past-contests/amc10/2026>
  - 例：AMC 12 2017 B → <https://live.poshenloh.com/zh/past-contests/amc12/2017B>（頁面路徑以腳本定義為準）
  - 該站頁面的 `__NEXT_DATA__` JSON 已包含簡體中文題面、選項、提示與解析，本專案下載後以 OpenCC `s2hk` 轉為繁體，再經人工對照表整理概念名稱、主题與版面，圖形全部下載至本地。
- **為何不是 Art of Problem Solving（AoPS）**：`https://artofproblemsolving.com/wiki/index.php?title=2026_AMC_10A` 等 AoPS Wiki 頁面在抓取時遭 Cloudflare 攔截（直接請求回傳 `403`，瀏覽器出現「正在執行安全驗證 / Just a moment...」挑戰）。本專案**沒有**嘗試繞過、破解或自動化處理任何 CAPTCHA／bot 驗證；改以 LIVE by Po-Shen Loh 的公開真題頁面作為資料來源。2026 AMC 10A 的題目內容與 AoPS 對應頁面相同，只是題面／解析為簡體中文轉繁體後的版本。
- **翻譯與整理**：題面、提示與解析是機器轉換（OpenCC）加上人工對照整理，並非官方繁體中文版；個別用語可能有簡體殘留或香港用語差異，如發現可修正 `scripts/build_data.py` 的對照表後重建。原始簡體可於 `data/source/*.json` 查閱。
- **AoPS 社群解析**：本專案沒有抓取 AoPS 討論區的用戶解析；`data/source/` 與 `js/data.js` 的解析全部來自 LIVE by Po-Shen Loh 頁面所提供的官方風格解答。
- **不保證**：題目／答案／解析的完整性與正確性以原始來源為準；若來源有誤，本專案如實呈現。本應用與 MAA、AoPS、LIVE by Po-Shen Loh 均無隸屬或背書關係。

---

## 授權

- 專案程式碼（`index.html`、`css/`、`js/app.js`、`scripts/`、`icons/`、`manifest.webmanifest`）可自由用於個人學習與教學。
- **題目與解析內容**（`js/data.js`、`data/source/`、`assets/figures/`、`vendor/katex/` 的來源素材）版權屬 MAA 及原出處；`vendor/katex/` 為 KaTeX（MIT License）。
- 請勿將題目資料用於商業產品或公開再發佈；如需公開使用，請先向 MAA 取得授權。
