# MyUdemyHelper - Udemy 雙語字幕擴充功能

一個 Chrome 瀏覽器擴充功能，自動將 Udemy 課程影片的英文字幕翻譯成你偏好的語言，並與原文字幕同時顯示，提升非英語母語者的學習體驗。

## 功能特色

- **即時雙語字幕顯示**：在 Udemy 影片播放時，自動翻譯英文字幕並與原文並列顯示
- **多語言支援**：支援繁體中文（預設）、簡體中文、日文、韓文、西班牙文等多種語言
- **智慧快取機制**：相同字幕自動快取，減少重複翻譯，提升效能
- **兩種顯示模式**：
  - 覆蓋模式：翻譯字幕顯示在影片播放器上方
  - 下方模式：翻譯字幕顯示在影片下方的文字稿區域
- **隨時開關**：可透過擴充功能彈出視窗快速啟用或停用
- **設定同步**：使用 Chrome 同步儲存，跨裝置保留你的語言偏好

## 安裝方式

### 從原始碼安裝（開發者模式）

1. 下載或複製此專案到本機
2. 開啟 Chrome 瀏覽器，前往 `chrome://extensions/`
3. 開啟右上角的「開發人員模式」
4. 點選「載入未封裝項目」
5. 選擇專案資料夾
6. 安裝完成！擴充功能圖示會出現在工具列

## 使用說明

1. **前往 Udemy**：開啟任何 Udemy 課程影片
2. **播放影片**：當英文字幕出現時，翻譯字幕會自動顯示
3. **調整設定**：
   - 點選瀏覽器工具列的擴充功能圖示
   - 使用開關按鈕啟用/停用功能
   - 從下拉選單選擇你想要的目標語言
4. **享受學習**：翻譯字幕會即時更新，跟隨影片進度

## 支援語言

- 繁體中文（zh-TW）- 預設
- 簡體中文（zh-CN）
- 日文（ja）
- 韓文（ko）
- 西班牙文（es）

## 技術架構

### 使用技術

- **Chrome Extension API (Manifest v3)**
- **Google Translate API**：用於翻譯字幕
- **MutationObserver**：即時監測 DOM 變化
- **Chrome Storage API**：儲存使用者設定

### 專案結構

```
UdemyDualSubtitle/
├── manifest.json          # 擴充功能配置檔
├── content.js            # 核心邏輯：字幕偵測、翻譯、注入
├── popup.html            # 設定介面 HTML
├── popup.js              # 設定介面控制器
├── background.js         # Service Worker
├── styles.css            # 字幕與介面樣式
└── icon*.png             # 擴充功能圖示
```

### 核心功能說明

#### 字幕偵測
- 使用多組 CSS 選擇器適應 Udemy 不同的字幕容器格式
- 透過 MutationObserver 即時監測字幕變化

#### 翻譯流程
1. 偵測到英文字幕更新
2. 檢查快取是否有相同字幕的翻譯
3. 若無快取，呼叫 Google Translate API 進行翻譯
4. 將翻譯結果快取並顯示在介面上

#### 效能優化
- **防抖動機制**（50ms）：避免過於頻繁的 API 呼叫
- **翻譯快取**：儲存最多 1000 筆翻譯結果
- **智慧選擇器**：精準定位字幕容器，減少無效監測

## 開發說明

### 修改與擴充

#### 新增語言選項

在 `popup.html` 中新增選項：
```html
<option value="新語言代碼">語言名稱</option>
```

#### 調整字幕樣式

修改 `styles.css` 中的 `.dual-subtitle-chinese` 類別：
```css
.dual-subtitle-chinese {
    color: #ffeba7;           /* 字體顏色 */
    font-size: 1.2em;         /* 字體大小 */
    background: rgba(0, 0, 0, 0.7);  /* 背景顏色 */
}
```

### 除錯

1. 開啟 Chrome DevTools（F12）
2. 切換到「Console」標籤
3. 搜尋 `[MyUdemyHelper]` 查看擴充功能日誌

## 權限說明

此擴充功能需要以下權限：

- `activeTab`：存取目前瀏覽器分頁
- `storage`：儲存使用者偏好設定
- `scripting`：注入腳本與樣式
- `*://*.udemy.com/*`：存取 Udemy 網站頁面
- `*://translate.googleapis.com/*`：呼叫 Google 翻譯 API

## 瀏覽器相容性

- Chrome 88 以上版本（需支援 Manifest v3）
- 其他 Chromium 核心瀏覽器（Edge、Brave 等）

## 注意事項

- 需要網路連線以使用翻譯功能
- 翻譯品質取決於 Google Translate API
- 僅支援有英文字幕的 Udemy 課程

## 授權

此專案為個人學習專案。

## 貢獻

歡迎提交 Issue 或 Pull Request！

---

**享受更好的 Udemy 學習體驗！**
