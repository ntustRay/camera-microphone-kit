# Camera Microphone Kit 開發指南

- 使用 `npm ci` 與 `npm test`。實作位於原生 ESM 的 `index.js`，公開簽章同步更新 `index.d.ts`。
- 保持支援偵測可在 SSR 呼叫。每次擷取只使用呼叫端指定的 devices 或預設瀏覽器環境；明確的 null 代表 unavailable。
- 保留瀏覽器傳回的串流與錯誤；元件負責管理 stream 的生命週期。使用測試替身驗證 constraints 與停止 tracks。

[專案架構與程式流程](agents/architecture/README.md) · [看板入口與驗證指令](project.json) · [待辦](TODO.md)

修改跨模組流程後，使用已啟用 RepoTrail 的 CodeGraph 執行 `codegraph sync`，核對來源位置及 `.repotrail/workflow.json`。首次索引使用 `codegraph init --yes --local-only`。
