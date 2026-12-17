# Camera Microphone Kit 架構

| 入口 | 責任 |
| --- | --- |
| [index.js](../../index.js) | `openCamera`、`openMicrophone`、`openCameraAndMicrophone` 建構 constraints。`openMediaStream` 保留原生 Promise 與 MediaStream。 |
| [index.d.ts](../../index.d.ts) | 定義呼叫端可傳入的 media devices 及原生 constraints。 |
| [capture.test.js](../../test/capture.test.js) | 用替身記錄 constraints，測試 unavailable、錯誤傳遞、明確傳入 null，以及 stop 是否涵蓋所有 tracks。 |

## 從元件開啟攝影機

1. 呼叫端在使用者按下預覽後呼叫 `openCamera(video, devices)`，函式會補上 `audio: false` 並交給 `openMediaStream`。省略 devices 時使用當前 navigator。iframe 可傳入自身 window 的 devices。
2. `openMediaStream` 檢查 `getUserMedia`，不支援時回傳 rejected Promise。支援時把 constraints 交給該物件上的方法，裝置同意與拒絕由瀏覽器處理。
3. 呼叫端取得 stream 後接到 video 或 recorder。結束時先用 `stopMediaStream(stream)` 逐一停止 tracks，再由元件移除 `video.srcObject`。可執行範例在 [README](../../README.md)。

套件採原生 ESM，發佈範圍由 [package.json](../../package.json) 的 files 管理。`npm test` 使用替身即可執行；若變更預覽體驗，應另外用 HTTPS 或 localhost 的瀏覽器實際操作。

## 可取消的預覽

[雙語範例](../../examples/preview.html) 使用 `createMediaPreview` 管理一個專用 video。啟動新預覽時停止上一個請求，授權延遲時依 session 身分判斷是否仍可播放。取消與播放失敗均釋放 tracks，僅清除該 session 的 srcObject。[預覽測試](../../test/preview.test.js) 涵蓋這些競態及錯誤訊息。
