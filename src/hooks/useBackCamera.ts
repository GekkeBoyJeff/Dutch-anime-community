// What: plays the phone's back camera in a video element while `isOn` and the page is on screen, and stops it when
// either ends or the screen closes; a browser without a camera, or that refuses it, calls `onUnavailable`.
// Why: the viewfinder for a receipt and the badge scanner of a con day both film with the back camera, so starting it,
// stopping it and what happens when it is refused are written once.
// Use: const videoRef = useBackCamera(true, { width: { ideal: 1920 } }, onUnavailable); then <video ref={videoRef} />

import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from 'react';

// Whether the page is on screen. A page behind another app or tab, or on a locked phone, is hidden: the camera then
// stops, so its light goes out and no battery goes to a picture nobody sees, and it starts again when the page is back.
const subscribeToVisibility = (onChange: () => void) => {
	document.addEventListener('visibilitychange', onChange);

	return () => document.removeEventListener('visibilitychange', onChange);
};
const isPageVisible = () => document.visibilityState === 'visible';
// Without a browser (the static export) there is no page to film.
const isVisibleOnServer = () => false;

export const useBackCamera = (isOn: boolean, constraints: MediaTrackConstraints, onUnavailable: () => void) => {
	const videoRef = useRef<HTMLVideoElement>(null);
	// useSyncExternalStore is React's way to read a value that lives outside React: it renders again when the page is
	// hidden or shown.
	const isVisible = useSyncExternalStore(subscribeToVisibility, isPageVisible, isVisibleOnServer);
	const isFilming = isOn && isVisible;
	// The latest constraints and onUnavailable, without being a reason to start the camera again: a caller passes new ones
	// on every render.
	const requestCamera = useEffectEvent(() => navigator.mediaDevices.getUserMedia({
		video: {
			facingMode: 'environment',
			...constraints,
		},
		audio: false,
	}));
	const handleUnavailable = useEffectEvent(onUnavailable);

	useEffect(() => {
		if (!isFilming) {
			return;
		}

		// A browser without camera access (an old one, or a page not on https) has no mediaDevices.
		if (!navigator.mediaDevices?.getUserMedia) {
			handleUnavailable();
			return;
		}

		let stream: MediaStream | undefined;
		// Set when the camera should stop. A camera that answers after that is stopped at once, so it does not stay on.
		let isStopped = false;

		requestCamera()
			.then((cameraStream) => {
				stream = cameraStream;

				if (isStopped || !videoRef.current) {
					cameraStream.getTracks().forEach((track) => track.stop());
					return;
				}

				videoRef.current.srcObject = cameraStream;
				void videoRef.current.play();
			})
			.catch(() => {
				if (!isStopped) {
					handleUnavailable();
				}
			});

		return () => {
			isStopped = true;
			stream?.getTracks().forEach((track) => track.stop());
		};
	}, [isFilming]);

	return videoRef;
};
