// What: reads QR codes with the phone's back camera: shows the camera in a video element and, while it reads, hands
// every code it reads to a callback. A code held in view is handed on once, not on every frame. The camera films on
// while it does not read (the scanner shows "Vandaag", the search or a visitor's card), so its picture is there at once
// when it reads again, instead of starting the camera anew, which takes a phone a second or two; that costs some
// battery, which is fine for as long as the scanner is open.
// Why: the badge scanner of a con day reads a member's card this way; the reader and its timer belong with the camera,
// apart from the screen that shows the result.
// Use: const videoRef = useQrCamera(isCameraOn, isReading, handleCode, () => setIsRefused(true)); then
//      <Viewfinder videoRef={videoRef} />

import { useEffect, useEffectEvent, useRef } from 'react';

import { useBackCamera } from '@/hooks/useBackCamera';

// The Shape Detection API: reads QR codes from a video frame in the browser itself. Chrome and Edge on Android, and
// Chrome on a Mac, have it; Safari and Firefox do not. TypeScript does not know it yet, so this is its shape.
type BarcodeDetector = {
	// Finds the codes in one frame of the video.
	detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
};

type BarcodeDetectorClass = new (options: { formats: string[] }) => BarcodeDetector;

// Reads the QR code in one frame of the video, or undefined when there is none.
type QrReader = (video: HTMLVideoElement) => Promise<string | undefined>;

// How often a frame is read, in milliseconds: fast enough to feel instant, slow enough for an old phone.
const SCAN_INTERVAL = 300;

// How long the same code is not handed on again, in milliseconds, counted from the last time it was read: a card held up
// is read many times a second, and is handed on again only once it was out of view this long.
const SAME_CODE_PAUSE = 4000;

// The browser's own QR reader, or undefined in a browser without one (Safari on an iPhone, Firefox).
const getBarcodeDetector = () => (window as unknown as { BarcodeDetector?: BarcodeDetectorClass }).BarcodeDetector;

// jsQR, a small QR decoder in JavaScript, for a browser without BarcodeDetector. A dynamic import, so browsers that do
// not need it never download it; the bundler loads it once, however often this is called.
const loadJsQr = () => import('jsqr');

// The picture the scanner asks the camera for. Without a size a phone's browser films at 640 by 480, which looks blurry
// on a phone's screen; 1920 by 1080 is sharp there.
const QR_CAMERA_SIZE: MediaTrackConstraints = {
	width: { ideal: 1920 },
	height: { ideal: 1080 },
};
// How wide a frame jsQR reads. A card held up fills much of the picture, so a smaller copy still reads it, and jsQR, which
// runs in the page, stays fast on a full-size picture.
const READ_WIDTH = 960;

// Makes the reader for this browser. With BarcodeDetector the browser reads the frame itself. Without it the frame is
// drawn on a canvas, at most READ_WIDTH wide, and read by jsQR.
const makeQrReader = async (): Promise<QrReader> => {
	const Detector = getBarcodeDetector();

	if (Detector) {
		const detector = new Detector({ formats: ['qr_code'] });

		return async (video) => (await detector.detect(video))[0]?.rawValue;
	}

	const { default: jsQR } = await loadJsQr();
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d', { willReadFrequently: true });

	return async (video) => {
		if (!context || video.videoWidth === 0) {
			return undefined;
		}

		const scale = Math.min(1, READ_WIDTH / video.videoWidth);

		canvas.width = Math.round(video.videoWidth * scale);
		canvas.height = Math.round(video.videoHeight * scale);
		context.drawImage(video, 0, 0, canvas.width, canvas.height);

		const frame = context.getImageData(0, 0, canvas.width, canvas.height);

		return jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' })?.data;
	};
};

// While `isOn`, the back camera plays in the video (useBackCamera); while it also `isReading`, every SCAN_INTERVAL one
// frame goes to the QR reader, and a code found goes to `onCode`, trimmed, unless the same code was read less than
// SAME_CODE_PAUSE ago. The reading stops when `isReading` turns false, the camera when `isOn` does, the page is hidden
// or it closes. When the browser refuses the camera, or the reader does not load, `onNoCamera` is called. Returns the
// ref for the video.
export const useQrCamera = (isOn: boolean, isReading: boolean, onCode: (code: string) => void, onNoCamera: () => void) => {
	const videoRef = useBackCamera(isOn, QR_CAMERA_SIZE, onNoCamera);
	// A ref, not state: the timer reads it between frames without a new render, so a slow read never starts twice.
	const isBusy = useRef(false);
	// The last code read and when, so a card held in view counts as one read.
	const lastCode = useRef<{ code: string; at: number }>(undefined);
	// useEffectEvent lets the reader call the page's newest handlers without restarting when they change.
	const handleCode = useEffectEvent(onCode);
	const handleNoCamera = useEffectEvent(onNoCamera);

	// jsQR starts downloading as soon as the screen opens, while its data and the camera start, so the first frame is
	// read without waiting for it. A failed download is said once the reader is made, as onNoCamera.
	useEffect(() => {
		if (!getBarcodeDetector()) {
			loadJsQr().catch(() => undefined);
		}
	}, []);

	useEffect(() => {
		if (!isOn || !isReading) {
			return;
		}

		// Safari pauses a video it does not show (the camera behind "Vandaag"), while the camera's stream stays live: it
		// plays on at once.
		if (videoRef.current?.srcObject && videoRef.current.paused) {
			void videoRef.current.play();
		}

		let timer: number | undefined;
		let isStopped = false;

		makeQrReader()
			.then((readQrCode) => {
				if (isStopped) {
					return;
				}

				timer = window.setInterval(async () => {
					const video = videoRef.current;

					// Skip while a frame is still being read, or while the video has no frame yet (readyState 2 is
					// HAVE_CURRENT_DATA).
					if (!video || isBusy.current || video.readyState < 2) {
						return;
					}

					isBusy.current = true;

					try {
						const code = (await readQrCode(video))?.trim();

						if (code) {
							const now = Date.now();
							const isSameCode = lastCode.current?.code === code && now - lastCode.current.at < SAME_CODE_PAUSE;

							lastCode.current = {
								code,
								at: now,
							};

							if (!isSameCode) {
								handleCode(code);
							}
						}
					} finally {
						isBusy.current = false;
					}
				}, SCAN_INTERVAL);
			})
			.catch(() => {
				if (!isStopped) {
					handleNoCamera();
				}
			});

		return () => {
			isStopped = true;
			window.clearInterval(timer);
		};
	}, [isOn, isReading, videoRef]);

	return videoRef;
};
