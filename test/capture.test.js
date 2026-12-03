import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isMediaCaptureSupported,
  openCamera,
  openCameraAndMicrophone,
  openMediaStream,
  openMicrophone,
  stopMediaStream,
} from "camera-microphone-kit";

function setNavigator(t, navigator) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: navigator });
  t.after(() => {
    if (original) {
      Object.defineProperty(globalThis, "navigator", original);
    } else {
      delete globalThis.navigator;
    }
  });
}

function captureRequests(t) {
  const stream = {};
  const requests = [];
  const devices = {
    async getUserMedia(constraints) {
      assert.equal(this, devices);
      requests.push(constraints);
      return stream;
    },
  };
  setNavigator(t, { mediaDevices: devices });
  return { requests, stream };
}

test("camera-only and microphone-only capture request only the chosen device", async (t) => {
  const { requests, stream } = captureRequests(t);
  const video = { facingMode: { exact: "environment" } };
  const audio = { echoCancellation: true };
  assert.equal(isMediaCaptureSupported(), true);
  assert.equal(await openCamera(), stream);
  assert.equal(await openCamera(video), stream);
  assert.equal(await openMicrophone(), stream);
  assert.equal(await openMicrophone(audio), stream);
  assert.deepEqual(requests, [
    { video: true, audio: false },
    { video, audio: false },
    { video: false, audio: true },
    { video: false, audio },
  ]);
});

test("combined capture makes one request with independent audio and video defaults", async (t) => {
  const { requests, stream } = captureRequests(t);
  const video = { width: { ideal: 640 } };
  const audio = { deviceId: { exact: "mic" } };
  assert.equal(await openCameraAndMicrophone(), stream);
  await openCameraAndMicrophone({ video });
  await openCameraAndMicrophone({ audio });
  await openCameraAndMicrophone({ video, audio });
  assert.deepEqual(requests, [
    { video: true, audio: true },
    { video, audio: true },
    { video: true, audio },
    { video, audio },
  ]);
});

test("passes the original constraints to the browser without changing the object", async (t) => {
  const { requests, stream } = captureRequests(t);
  const constraints = Object.freeze({ audio: true, video: false });
  assert.equal(await openMediaStream(constraints), stream);
  assert.equal(requests[0], constraints);
});

test("preserves the browser's original permission error", async (t) => {
  const denied = new DOMException("Permission denied", "NotAllowedError");
  setNavigator(t, { mediaDevices: { getUserMedia: () => Promise.reject(denied) } });
  await assert.rejects(openCamera(), (error) => error === denied);
});

test("support detection works during SSR and capture returns a rejected promise", async (t) => {
  setNavigator(t, undefined);
  assert.equal(isMediaCaptureSupported(), false);
  await assert.rejects(openMicrophone(), { name: "NotSupportedError" });
});

test("recognizes a browser without getUserMedia", async (t) => {
  setNavigator(t, { mediaDevices: {} });
  assert.equal(isMediaCaptureSupported(), false);
  await assert.rejects(openCamera(), { name: "NotSupportedError" });
});

test("releases every track in the supplied stream and accepts an empty stream", () => {
  const stopped = [];
  const tracks = ["audio", "video"].map((kind) => ({ stop: () => stopped.push(kind) }));
  stopMediaStream({ getTracks: () => tracks });
  stopMediaStream({ getTracks: () => [] });
  assert.deepEqual(stopped, ["audio", "video"]);
});

test("supports a widget's own capture context for every mode", async (t) => {
  setNavigator(t, undefined);
  const stream = {};
  const requests = [];
  const devices = {
    async getUserMedia(constraints) {
      assert.equal(this, devices);
      requests.push(constraints);
      return stream;
    },
  };
  assert.equal(isMediaCaptureSupported(devices), true);
  assert.equal(await openCamera(true, devices), stream);
  assert.equal(await openMicrophone(true, devices), stream);
  assert.equal(await openCameraAndMicrophone({}, devices), stream);
  assert.equal(await openMediaStream({ audio: true }, devices), stream);
  assert.deepEqual(requests, [
    { video: true, audio: false },
    { audio: true, video: false },
    { video: true, audio: true },
    { audio: true },
  ]);
});

test("explicitly unavailable widget devices never fall back to the host window", async (t) => {
  const { requests } = captureRequests(t);
  assert.equal(isMediaCaptureSupported(null), false);
  await assert.rejects(openMicrophone(true, null), { name: "NotSupportedError" });
  assert.deepEqual(requests, []);
});
