// What: plays the phone's back camera in a video element while `isOn`, and stops it when that turns false or the screen
// closes; a browser without a camera, or that refuses it, calls `onUnavailable`.
// Why: the viewfinder for a receipt and the badge scanner of a con day both film with the back camera, so starting it,
// stopping it and what happens when it is refused are written once.
// Use: const videoRef = useBackCamera(true, { width: { ideal: 1920 } }, onUnavailable); then <video ref={videoRef} />

import { useEffect, useEffectEvent, useRef } from 'react';

export const useBackCamera = (isOn: boolean, constraints: MediaTrackConstraints, onUnavailable: () => void) => {
	const videoRef = useRef<HTMLVideoElement>(null);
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
		if (!isOn) {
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
	}, [isOn]);

	return videoRef;
};
