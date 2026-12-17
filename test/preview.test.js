import assert from "node:assert/strict";
import { test } from "node:test";
import { createMediaPreview, getMediaErrorMessage } from "camera-microphone-kit";

function fakeStream() {
  const stopped = [];
  const tracks = ["video", "audio"].map(kind => ({ stop: () => stopped.push(kind) }));
  return { getTracks: () => tracks, stopped };
}

test("muted camera preview releases tracks once and reopens with fresh constraints", async () => {
  const requests = [];
  const video = { async play() { assert.equal(this.muted && this.playsInline, true); } };
  const preview = createMediaPreview(video, {
    async getUserMedia(c) { requests.push(c); return fakeStream(); },
  });
  const first = await preview.start();
  assert.equal(video.srcObject, first);
  preview.stop();
  preview.stop();
  assert.equal(video.srcObject, null);
  assert.deepEqual(first.stopped, ["video", "audio"]);
  const second = await preview.start({ audio: true });
  assert.notEqual(second, first);
  assert.deepEqual(requests, [{ video: true, audio: false }, { audio: true }]);
  video.srcObject = first;
  preview.stop();
  assert.equal(video.srcObject, first);
  assert.deepEqual(second.stopped, ["video", "audio"]);
});

test("stop rejects promptly and discards a stream granted after teardown", async () => {
  const request = Promise.withResolvers();
  const video = { srcObject: null };
  const preview = createMediaPreview(video, { getUserMedia: () => request.promise });
  const pending = preview.start();
  preview.stop();
  await assert.rejects(pending, { name: "AbortError" });
  const late = fakeStream();
  request.resolve(late);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(late.stopped, ["video", "audio"]);
  assert.equal(video.srcObject, null);
});

test("an older playback failure cannot detach a newer stream", async () => {
  const playback = Promise.withResolvers();
  const attached = Promise.withResolvers();
  const video = { play() { attached.resolve(); return playback.promise; } };
  const preview = createMediaPreview(video, { getUserMedia: fakeStream });
  const first = preview.start();
  await attached.promise;
  const old = video.srcObject;
  video.play = async () => {};
  const second = await preview.start();
  await assert.rejects(first, { name: "AbortError" });
  playback.reject(new Error("old playback"));
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(old.stopped, ["video", "audio"]);
  assert.equal(video.srcObject, second);
  preview.stop();
});

test("playback failure releases both tracks and preserves the error", async () => {
  const stream = fakeStream();
  const error = new DOMException("denied", "NotAllowedError");
  const video = { async play() { throw error; } };
  const preview = createMediaPreview(video, { getUserMedia: () => stream });
  await assert.rejects(preview.start(), e => e === error);
  assert.deepEqual(stream.stopped, ["video", "audio"]);
  assert.equal(video.srcObject, null);
});

test("unavailable devices stay unavailable and capture errors are preserved", async () => {
  await assert.rejects(createMediaPreview({}, null).start(), { name: "NotSupportedError" });
  const error = new DOMException("device", "NotFoundError");
  const preview = createMediaPreview({}, { async getUserMedia() { throw error; } });
  await assert.rejects(preview.start(), e => e === error);
});

test("localized errors have a safe fallback without raw device details", () => {
  const denied = new DOMException("private device identifier", "NotAllowedError");
  assert.match(getMediaErrorMessage(denied, "zh-Hant-TW"), /允許/);
  assert.match(getMediaErrorMessage(denied, "zh-TW"), /允許/);
  assert.match(getMediaErrorMessage(denied, "en-US"), /Allow/);
  assert.equal(getMediaErrorMessage({ name: "constructor" }), getMediaErrorMessage(null));
  assert.doesNotMatch(getMediaErrorMessage(denied), /private/);
});
