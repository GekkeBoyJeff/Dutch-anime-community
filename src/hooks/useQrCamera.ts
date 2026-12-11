// What: reads QR codes with the phone's back camera: shows the camera in a video element and hands every code it reads
// to a callback, until it stops.
// Why: the badge scanner of a con day reads a member's card this way; the reader and its timer belong with the camera,
// apart from the screen that shows the result.
// Use: const videoRef = useQrCamera(isScanning, handleCode, () => setCamera({ status: 'no-camera' })); then
//      <video ref={videoRef} />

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

// Makes the reader for this browser. With BarcodeDetector the browser reads the frame itself. Without it (Safari on an
// iPhone, Firefox) the frame is drawn on a canvas and read by jsQR, a small QR decoder in JavaScript. jsQR is loaded
// only then (a dynamic import), so browsers that do not need it never download it.
const makeQrReader = async (): Promise<QrReader> => {
	const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorClass }).BarcodeDetector;

	if (Detector) {
		const detector = new Detector({ formats: ['qr_code'] });

		return async (video) => (await detector.detect(video))[0]?.rawValue;
	}

	const { default: jsQR } = await import('jsqr');
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d', { willReadFrequently: true });

	return async (video) => {
		if (!context || video.videoWidth === 0) {
			return undefined;
		}

		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;
		context.drawImage(video, 0, 0);

		const frame = context.getImageData(0, 0, canvas.width, canvas.height);

		return jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' })?.data;
	};
};

// While `isScanning`, the back camera plays in the video (useBackCamera) and every SCAN_INTERVAL one frame goes to the QR
// reader; a code found goes to `onCode`, trimmed. Both stop when `isScanning` turns false or the page closes. When the
// browser refuses the camera, or the reader does not load, `onNoCamera` is called. Returns the ref for the video.
export const useQrCamera = (isScanning: boolean, onCode: (code: string) => Promise<void>, onNoCamera: () => void) => {
	// Any size of the picture reads a QR code, so the scanner asks the camera for nothing more.
	const videoRef = useBackCamera(isScanning, {}, onNoCamera);
	// A ref, not state: the timer reads it between frames without a new render, so a slow read never starts twice.
	const isBusy = useRef(false);
	// useEffectEvent lets the reader call the page's newest handlers without restarting when they change.
	const handleCode = useEffectEvent(onCode);
	const handleNoCamera = useEffectEvent(onNoCamera);

	useEffect(() => {
		if (!isScanning) {
			return;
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
						const code = await readQrCode(video);

						if (code) {
							await handleCode(code.trim());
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
	}, [isScanning, videoRef]);

	return videoRef;
};
