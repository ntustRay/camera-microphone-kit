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
