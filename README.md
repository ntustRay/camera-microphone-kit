# camera-microphone-kit

Request a camera, a microphone, or both from the browser. Each call returns a native `MediaStream` for a preview, a `MediaRecorder`, or a WebRTC connection. The package ships as ESM with TypeScript declarations and has zero runtime dependencies.

```sh
npm install camera-microphone-kit
```

## Cancellable preview · 可取消的裝置預覽

Serve [the English / 繁體中文 example](examples/preview.html) from the repository root on localhost or HTTPS. It requests only the selected inputs, keeps playback muted and stops on page exit. No recording or upload is involved.

```js
import { createMediaPreview, getMediaErrorMessage } from "camera-microphone-kit";

const preview = createMediaPreview(document.querySelector("video"));
const output = document.querySelector("output");
document.querySelector("#start").onclick = async () => {
  try {
    await preview.start(); // Camera only. Pass { audio: true } for microphone only.
  } catch (error) {
    if (error.name !== "AbortError") output.textContent = getMediaErrorMessage(error, "zh-TW");
  }
};
document.querySelector("#stop").onclick = preview.stop;
window.addEventListener("pagehide", preview.stop);
```

Use one controller per dedicated video element. Pass optional devices as the second argument to `createMediaPreview`. Each `start(constraints?)` replaces the previous session. Call `stop()` when the component unmounts, even during permission prompts. It rejects a pending start with `AbortError` and releases late streams. The browser may keep its permission prompt open. Playback failure also releases tracks. Error messages support English (fallback) and Traditional Chinese.

請在使用者操作後才呼叫 `start()`。預設只開相機，若要同時使用麥克風，請傳入 `{ video: true, audio: true }`。離開畫面或元件卸載時呼叫 `stop()`。即使授權視窗仍開著，稍後取得的串流也會立即停止。畫面靜音只會關閉播放聲音，停止麥克風仍需呼叫 `stop()`。

## Camera preview

Call `openCamera` when the user starts the preview. Keep the returned stream so you can release the camera when the preview closes.

```js
import { openCamera, stopMediaStream } from "camera-microphone-kit";

const video = document.querySelector("video");
video.muted = true;
video.playsInline = true;
const stream = await openCamera({ facingMode: "user" });

try {
  video.srcObject = stream;
  await video.play();
} catch (error) {
  stopMediaStream(stream);
  video.srcObject = null;
  throw error;
}

// Call when the preview closes.
function closePreview() {
  stopMediaStream(stream);
  video.srcObject = null;
}
```

## Capture modes

| Function | Request |
| --- | --- |
| `openCamera(video?)` | One video track. Pass video constraints to select a camera or resolution. |
| `openMicrophone(audio?)` | One audio track. Pass audio constraints to select a microphone or enable echo cancellation. |
| `openCameraAndMicrophone({ video?, audio? }?)` | Both tracks in a single permission request. Each defaults to `true`. |
| `openMediaStream(constraints)` | Pass native `MediaStreamConstraints` through unchanged, including dynamic audio/video choices. |
| `isMediaCaptureSupported()` | Check whether the current context exposes `getUserMedia`. This can run during SSR. |
| `stopMediaStream(stream)` | Stop every track in that stream. Call this on cancellation, teardown, or after recording. |

```js
import { openCameraAndMicrophone, openMicrophone } from "camera-microphone-kit";

// Microphone recording
const mic = await openMicrophone({ echoCancellation: true });

// A video call with a front-facing camera
const call = await openCameraAndMicrophone({
  video: { facingMode: "user" },
  audio: { echoCancellation: true },
});
```

A widget hosted in an iframe can use the window that owns its UI. Pass its media devices as the final argument to any capture function, or as the only argument to `isMediaCaptureSupported`. Omit that argument to use the current global navigator. An explicit `null` marks capture as unavailable.

```js
const devices = container.ownerDocument.defaultView?.navigator.mediaDevices ?? null;
const stream = await openMicrophone({ echoCancellation: true }, devices);
```

Importing the package does not access hardware. Call its capture functions from a secure browser context (HTTPS or localhost). Support detection checks API availability only. Each request still needs a suitable device, browser permission, and any permission delegated by an embedding page. Browser errors such as `NotAllowedError` and `NotFoundError` reach the caller unchanged. When the capture API is unavailable, the returned promise rejects with `NotSupportedError`.

[MDN media capture and permission requirements](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) · [MDN track cleanup](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/stop)

## 開發導覽

[專案架構與程式流程](agents/architecture/README.md) · [Agent 開發規則](AGENTS.md) · [專案待辦](TODO.md)
