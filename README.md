# 薛威明 (eFa)｜個人履歷與工程作品集網站

線上網址：https://shueh-efa.github.io/resume/

## 技術架構
- **前端**：React 19 + TypeScript + Vite + Tailwind CSS v4
- **視覺風格**：手繪方格筆記與麥克筆風（自動跟隨系統深／淺色，支援手動一鍵切換）
- **雲端後端**：Cloudflare Workers + Cloudflare D1（三張表分離：`analytics_sessions`、`analytics_monthly_counters`、`contact_messages`）
- **部署**：前端透過 GitHub Actions 自動發佈至 GitHub Pages；後端透過 `wrangler deploy` 部署至 Cloudflare Workers

## 免推 Git 雲端秒切換與 `keep_vars = true` 防覆蓋說明
本專案將動態營運設定交由 **Cloudflare Workers 環境變數（Variables）** 管理，透過公開唯讀端點 `GET /api/site-config` 供前端即時讀取，並保留本地 `content/site-config.json` 作為斷線備援（Fallback）：

- **動態開關與外部平台連結（填網址即自動啟用、留空即隱藏）**：
  - `MAINTENANCE_MODE`：`"true"` 或 `"false"`
  - `LINK_104_URL`、`LINK_CAKERESUME_URL`、`LINK_LINKEDIN_URL`、`LINK_GITHUB_URL`、`LINK_YOUTUBE_URL`、`LINK_FACEBOOK_URL`
- **防洗版限流與熔斷參數（後台改數字秒生效）**：
  - `RATE_LIMIT_10M_MAX`（預設 `1`）、`RATE_LIMIT_24H_MAX`（預設 `3`）、`DAILY_MESSAGE_LIMIT`（預設 `30`）
- **防 `wrangler deploy` 覆蓋機制**：
  - `workers/wrangler.toml` **嚴禁寫死動態 `[vars]`**，並明確啟用 **`keep_vars = true`**，確保更新後端程式碼時不會覆蓋 Cloudflare 網頁後台已調整的設定。
  - 本機開發測試參數請複製 `workers/.dev.vars.example` 為 `workers/.dev.vars` 使用（`.dev.vars` 已納入 `.gitignore`，絕不提交至公開版控）。

## 常用開發與測試指令

### 前端
```bash
npm install
npm run dev
npm run test
npm run build
```

### Cloudflare Workers 與 D1
```bash
cd workers
npm install
npm run test
npm run d1:migrate:local    # 初始化本機 D1
npm run d1:migrate:remote   # 初始化遠端正式 D1
npm run deploy              # 部署 Workers（保留後台變數）
```

### AI / 本機直連 D1 查詢指令
```bash
cd workers
npm run d1:summary    # 近 6 個月有效訪客摘要
npm run d1:counters   # 每月秒關與熔斷計數
npm run d1:messages   # 最近 20 則私下留言預覽
```
