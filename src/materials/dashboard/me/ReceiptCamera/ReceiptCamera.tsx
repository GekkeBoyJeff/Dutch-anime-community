// ReceiptCamera is the viewfinder for the photo of a receipt, over the whole screen like a phone's own camera: the back
// camera with a frame to hold the receipt in, a round button that takes the photo, and a button to pick a photo or pdf
// that is already on the phone.

import { useEffect, useEffectEvent, useRef } from 'react';
import type { ChangeEvent, RefObject } from 'react';

import { getDutchDay } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';

export type ReceiptCameraProps = {
	// Called with the photo just taken (a JPEG), or with the photo or pdf picked from the phone instead.
	onFile: (file: File) => void;
	// Called when the camera is closed without a photo; the page then shows the upload.
	onClose: () => void;
	// Called when the camera did not start (no camera, or no permission); the page then shows the upload.
	onUnavailable: () => void;
};

// How sharp the JPEG of a photo is, from 0 to 1: sharp enough to read a receipt, small enough to upload quickly.
const JPEG_QUALITY = 0.9;

// The back camera into the video while the viewfinder is open, as large as the phone gives it. It stops when the
// viewfinder closes. A browser without camera access (an old one, or a page not on https) has no mediaDevices.
const useBackCamera = (videoRef: RefObject<HTMLVideoElement | null>, onUnavailable: () => void) => {
	// The latest onUnavailable, without being a reason to start the camera again: a caller passes a new function on
	// every render.
	const handleUnavailable = useEffectEvent(onUnavailable);

	useEffect(() => {
		if (!navigator.mediaDevices?.getUserMedia) {
			handleUnavailable();
			return;
		}

		let stream: MediaStream | undefined;
		// Set when the viewfinder closes. A camera that answers after that is stopped at once, so it does not stay on.
		let isStopped = false;

		navigator.mediaDevices
			.getUserMedia({
				video: {
					facingMode: 'environment',
					width: { ideal: 1920 },
					height: { ideal: 1440 },
				},
				audio: false,
			})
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
	}, [videoRef]);
};

type CameraBarProps = {
	// Closes the camera without a photo.
	onClose: () => void;
};

// The bar of the camera: the button that closes it, and its title in the middle.
const CameraBar = ({ onClose }: CameraBarProps) => (
	<div className="receipt-camera-bar">
		<Button
			variant="outline-on-photo"
			size="small"
			icon="close"
			ariaLabel="Sluiten"
			onClick={onClose}
		/>
		<Title
			value="Foto van je bon"
			size={4}
			element="p"
		/>
		<span className="receipt-camera-bar-space" />
	</div>
);

// The frame to hold the receipt in, drawn as its four corners over the video.
const ReceiptFrame = () => (
	<div
		className="receipt-camera-frame"
		aria-hidden="true"
	>
		<span className="receipt-camera-corner is-top-start" />
		<span className="receipt-camera-corner is-top-end" />
		<span className="receipt-camera-corner is-bottom-start" />
		<span className="receipt-camera-corner is-bottom-end" />
	</div>
);

type CameraControlsProps = {
	// Takes the photo the video shows now.
	onTake: () => void;
	// Called with the photo or pdf picked from the phone instead.
	onFile: (file: File) => void;
};

// The buttons under the viewfinder: pick a photo or pdf that is on the phone, and the round button that takes the photo.
const CameraControls = ({
	onTake,
	onFile,
}: CameraControlsProps) => {
	const fileInputRef = useRef<HTMLInputElement>(null);

	const handlePicked = (change: ChangeEvent<HTMLInputElement>) => {
		const picked = change.target.files?.[0];

		if (picked) {
			onFile(picked);
		}
	};

	return (
		<div className="receipt-camera-controls">
			<Button
				variant="outline-on-photo"
				icon="image"
				ariaLabel="Kies een foto of pdf van je telefoon"
				onClick={() => fileInputRef.current?.click()}
			/>
			<Interactive
				ariaLabel="Foto maken"
				onClick={onTake}
				className="receipt-camera-shutter"
			/>
			<input
				ref={fileInputRef}
				type="file"
				accept="image/*,application/pdf"
				hidden
				onChange={handlePicked}
			/>
		</div>
	);
};

// The photo is taken in the browser (getUserMedia and a canvas), so nothing leaves the phone until the claim is
// submitted.
const ReceiptCamera = ({
	onFile,
	onClose,
	onUnavailable,
}: ReceiptCameraProps) => {
	const videoRef = useRef<HTMLVideoElement>(null);

	useBackCamera(videoRef, onUnavailable);

	// Draws the frame the video shows now onto a canvas at full size and hands it on as a JPEG named after today.
	const handleTake = () => {
		const video = videoRef.current;

		if (!video || video.videoWidth === 0) {
			return;
		}

		const canvas = document.createElement('canvas');
		canvas.width = video.videoWidth;
		canvas.height = video.videoHeight;
		canvas.getContext('2d')?.drawImage(video, 0, 0);
		canvas.toBlob((blob) => {
			if (!blob) {
				return;
			}

			const today = getDutchDay(new Date());
			onFile(new File([blob], `bon-${today}.jpg`, { type: 'image/jpeg' }));
		}, 'image/jpeg', JPEG_QUALITY);
	};

	return (
		<div
			className="receipt-camera"
			data-colorset="dark"
			role="dialog"
			aria-modal="true"
			aria-label="Foto van je bon"
		>
			<CameraBar onClose={onClose} />

			<div className="receipt-camera-view">
				<video
					// A live camera stream, not a file: Media shows files.
					ref={videoRef}
					muted
					playsInline
					className="receipt-camera-video"
				/>
				<ReceiptFrame />
			</div>

			<p className="body receipt-camera-hint">Leg de bon plat en houd hem in het kader</p>

			<CameraControls
				onTake={handleTake}
				onFile={onFile}
			/>
		</div>
	);
};

export default ReceiptCamera;
