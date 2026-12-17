/** Check whether this context exposes the browser's media capture API. */
export function isMediaCaptureSupported(devices = globalThis.navigator?.mediaDevices) {
  return typeof devices?.getUserMedia === "function";
}

/** Request a stream with the browser's own constraints and permission handling. */
export async function openMediaStream(constraints, devices = globalThis.navigator?.mediaDevices) {
  if (typeof devices?.getUserMedia !== "function") {
    throw new DOMException(
      "Media capture requires a supported browser and a secure context (HTTPS or localhost).",
      "NotSupportedError",
    );
  }
  return devices.getUserMedia(constraints);
}

export function openCamera(video = true, devices) {
  return openMediaStream({ video, audio: false }, devices);
}

export function openMicrophone(audio = true, devices) {
  return openMediaStream({ audio, video: false }, devices);
}

export function openCameraAndMicrophone({ video = true, audio = true } = {}, devices) {
  return openMediaStream({ video, audio }, devices);
}

/** Stop every track in the supplied stream, including muted tracks. */
export function stopMediaStream(stream) {
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

/** Own a single, muted preview. A new request supersedes the previous one. */
export function createMediaPreview(video, devices) {
  let current = null;

  function stop() {
    const session = current;
    if (!session) return;
    current = null;
    session.cancel();
    if (session.stream) {
      stopMediaStream(session.stream);
      if (video.srcObject === session.stream) video.srcObject = null;
    }
  }

  async function start(constraints = { video: true, audio: false }) {
    stop();
    const session = { stream: null, cancel: null };
    current = session;
    const cancelled = new Promise((_, reject) => {
      session.cancel = () => reject(new DOMException("Preview stopped.", "AbortError"));
    });

    async function attach() {
      const stream = await openMediaStream(constraints, devices);
      // Browser permission prompts can outlive their UI.
      if (current !== session) {
        stopMediaStream(stream);
        return;
      }
      session.stream = stream;
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      return stream;
    }

    try {
      return await Promise.race([attach(), cancelled]);
    } catch (error) {
      if (current === session) stop();
      throw error;
    }
  }

  return { start, stop };
}

const messages = new Map([
  ["NotAllowedError", ["Allow access in your browser or site settings.", "請在瀏覽器或網站設定中允許存取裝置。"]],
  ["NotFoundError", ["Connect the requested device and try again.", "請連接所選的裝置後再試一次。"]],
  ["NotReadableError", ["Close other apps using the device and retry.", "請先關閉正在使用裝置的其他應用程式。"]],
  ["NotSupportedError", ["Use a supported browser on HTTPS or localhost.", "請使用支援的瀏覽器，並透過 HTTPS 或 localhost 開啟。"]],
  ["OverconstrainedError", ["Try different device settings.", "請改用其他裝置設定。"]],
  ["AbortError", ["Capture stopped.", "已停止擷取。"]],
]);

/** Return safe display text without echoing device names or raw browser errors. */
export function getMediaErrorMessage(error, locale = "en") {
  const pair = messages.get(error?.name) ?? ["Unable to start capture. Try again.", "無法啟動擷取，請再試一次。"];
  return /^zh(?:-TW|-HK|-Hant(?:-[a-z]+)?)?$/i.test(locale) ? pair[1] : pair[0];
}
