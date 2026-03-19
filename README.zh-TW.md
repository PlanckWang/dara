# DARA

語言版本：[English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA 是一個面向研究與開源實踐的資料集文件化應用，基於 Next.js 建構。它透過對話式訪談引導資料集建立者梳理資料集資訊，並依照 *Datasheets for Datasets* 的七個部分組織內容，最終生成可審閱、可匯出的評估報告。

![DARA 首頁](./screenshots/landing-current.png)

## 專案簡介

DARA 不把資料集文件撰寫視為靜態表單，而是將它設計成一個逐步展開的訪談流程，幫助使用者說明：

- 為什麼要建立這個資料集
- 資料集裡具體包含什麼
- 資料是如何蒐集與處理的
- 適合與不適合哪些使用情境
- 資料集如何分發、更新與維護

目前的實作主要包括：

- 結構化問題與自由文字結合的訪談介面
- 基於本地 SQLite 的工作階段持久化
- 對訪談紀錄進行第二輪評估並生成書面報告
- `PDF` 與 `.docx` 匯出
- 支援中途儲存與恢復的工作階段連結

## 方法論定位

DARA 明確借鑑了 Timnit Gebru 等人的 *Datasheets for Datasets*。它的目標不是「自動取代」資料集文件工作，而是以更輕量、可互動的方式支援文件撰寫中的反思過程。

因此，DARA 更適合作為一種文件輔助工具，而不是以下工作的替代品：

- 倫理審查
- 法律與合規審查
- 偏差、公平性與穩健性測試
- 跨學科諮詢
- 持續性的資料治理

這一點非常重要。即使 DARA 生成的文件或報告寫得完整，也不自動代表該資料集就是安全、公平或適合部署的。

## 專案能做什麼

### 1. 發起引導式訪談

每個工作階段都會從預設的起始問題開始，再由 AI 繼續推進訪談流程，混合使用：

- 結構化選擇題
- 自訂自由輸入
- 圍繞資料集生命週期逐步展開的追問

### 2. 在本地保存工作階段

預設情況下，DARA 使用 `better-sqlite3`，並將資料寫入 `./data/dara.db`。目前保存的核心資料表包括：

- `sessions`
- `messages`
- `reports`

### 3. 支援儲存與恢復

未完成的訪談可以生成恢復連結。預設配置下：

- 每個工作階段最多儲存 `2` 次
- 恢復連結預設有效期為 `6` 小時

這兩個值都可以透過環境變數調整。

### 4. 生成評估報告

當訪談結束後，DARA 會先整理出可讀轉錄，再呼叫第二套評估提示詞，對文件完整性、品質與潛在風險進行分析，並把結果串流呈現在報告頁面中。

### 5. 匯出報告

生成後的報告支援匯出為：

- `PDF`，透過 Playwright + Chromium 渲染
- `DOCX`，透過 `@turbodocx/html-to-docx` 生成

## 技術棧

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- OpenAI-compatible Chat Completions 介面支援
- Playwright 用於 PDF 匯出

## 快速開始

### 前置需求

- Node.js `20.x`
- Anthropic 或 OpenAI-compatible 介面的可用 API Key

### 本地執行

```bash
npm install
cp .env.example .env.local
npm run dev
```

然後在瀏覽器中開啟 [http://localhost:3000](http://localhost:3000)。

## 環境變數設定

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

可選項：

- `ANTHROPIC_BASE_URL`，用於相容閘道或代理服務

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

`OPENAI_COMPATIBLE_BASE_URL` 支援兩種形式：

- API 基礎位址，例如 `https://api.openai.com/v1`
- 完整的 `/chat/completions` 端點位址

### 應用與工作階段設定

幾個關鍵的非模型變數：

- `DATABASE_PATH=./data/dara.db`
- `SESSION_EXPIRY_HOURS=6`
- `MAX_SAVES_PER_SESSION=2`
- `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

## 可用腳本

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## 報告匯出相依性

如果安裝相依套件時略過了 Playwright 瀏覽器下載，需要額外安裝 Chromium：

```bash
npx playwright install chromium
```

## 專案結構

```text
app/         Next.js 頁面與 API 路由
components/  訪談與報告相關 UI 元件
lib/         資料庫、提示詞、轉錄、匯出與模型接入邏輯
prompts/     訪談與評估系統提示詞
data/        預設 SQLite 資料庫目錄
screenshots/ 文件截圖資源
```

## 關於輸出品質

DARA 能幫助團隊更系統地生成資料集文件，但所有產出都仍然需要人工複核。實際使用時需要注意：

- 訪談品質受所配置模型能力影響
- 評估報告的可靠性依賴於轉錄內容與提示詞設計
- 涉及敏感、受監管或高風險情境的資料集，仍然需要領域專家參與

尤其是涉及人的資料時，DARA 更適合作為負責任資料工作流程中的一層，而不是完整解決方案。

## 參考文獻

本專案在方法論上主要參考：

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. 可見 [arXiv](https://arxiv.org/abs/1803.09010) 與 [DOI](https://doi.org/10.48550/arXiv.1803.09010)。

建議使用如下 BibTeX：

```bibtex
@article{gebru2021datasheets,
  title = {Datasheets for Datasets},
  author = {
    Gebru, Timnit and Morgenstern, Jamie and Vecchione, Briana and
    Vaughan, Jennifer Wortman and Wallach, Hanna and Daume III, Hal and
    Crawford, Kate
  },
  year = {2021},
  journal = {arXiv preprint arXiv:1803.09010},
  doi = {10.48550/arXiv.1803.09010}
}
```

如果你準備將 DARA 用於論文、課程或研究展示，建議同時引用本倉庫與 *Datasheets for Datasets* 這篇基礎文獻。

## 授權條款

本專案採用 [MIT License](./LICENSE) 開源發布。
