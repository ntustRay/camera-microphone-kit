type CaptureDevices = Pick<MediaDevices, "getUserMedia"> | null;

export function isMediaCaptureSupported(devices?: CaptureDevices): boolean;
export function openMediaStream(constraints: MediaStreamConstraints, devices?: CaptureDevices): Promise<MediaStream>;
export function openCamera(video?: true | MediaTrackConstraints, devices?: CaptureDevices): Promise<MediaStream>;
export function openMicrophone(audio?: true | MediaTrackConstraints, devices?: CaptureDevices): Promise<MediaStream>;
export function openCameraAndMicrophone(options?: {
  video?: true | MediaTrackConstraints;
  audio?: true | MediaTrackConstraints;
}, devices?: CaptureDevices): Promise<MediaStream>;
export function stopMediaStream(stream: MediaStream): void;

/** Use a dedicated video element. Stop on teardown, even while permission is pending. */
export function createMediaPreview(video: HTMLVideoElement, devices?: CaptureDevices): {
  start(constraints?: MediaStreamConstraints): Promise<MediaStream>;
  stop(): void;
};
export function getMediaErrorMessage(error: unknown, locale?: string): string;
