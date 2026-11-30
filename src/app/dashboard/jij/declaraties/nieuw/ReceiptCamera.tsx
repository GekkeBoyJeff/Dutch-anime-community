'use client';

// 'use client' makes this component also run in the browser: it opens the phone's camera there.

import { useEffect, useRef } from 'react';
import type { ChangeEvent } from 'react';

import Button from '@/materials/basics/Button/Button';

import './ReceiptCamera.scss';

// The viewfinder for the photo of a receipt, over the whole screen like a phone's own camera: the back camera with a
// frame to hold the receipt in, a round button that takes the photo, and a button to pick a photo or pdf that is
// already on the phone.

type ReceiptCameraProps = {
	// Called with the photo just taken (a JPEG), or with the photo or pdf picked from the phone instead.
	onFile: (file: File) => void;
	// Called when the camera is closed without a photo; the page then shows the upload.
	onClose: () => void;
	// Called when the camera did not start (no camera, or no permission); the page then shows the upload.
	onUnavailable: () => void;
};

// How sharp the JPEG of a photo is, from 0 to 1: sharp enough to read a receipt, small enough to upload quickly.
const JPEG_QUALITY = 0.9;

// The photo is taken in the browser (getUserMedia and a canvas), so nothing leaves the phone until the claim is
// submitted.
const ReceiptCamera = ({
	onFile,
	onClose,
	onUnavailable,
}: ReceiptCameraProps) => {
	const videoRef = useRef<HTMLVideoElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	// The back camera into the video while the viewfinder is open, as large as the phone gives it. It stops when the
	// viewfinder closes. A browser without camera access (an old one, or a page not on https) has no mediaDevices.
	useEffect(() => {
		if (!navigator.mediaDevices?.getUserMedia) {
			onUnavailable();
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
					onUnavailable();
				}
			});

		return () => {
			isStopped = true;
			stream?.getTracks().forEach((track) => track.stop());
		};
	}, [onUnavailable]);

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

			const today = new Date().toLocaleDateString('sv-SE');
			onFile(new File([blob], `bon-${today}.jpg`, { type: 'image/jpeg' }));
		}, 'image/jpeg', JPEG_QUALITY);
	};

	const handlePicked = (change: ChangeEvent<HTMLInputElement>) => {
		const picked = change.target.files?.[0];

		if (picked) {
			onFile(picked);
		}
	};

	return (
		<div
			className="receipt-camera"
			data-colorset="dark"
			role="dialog"
			aria-modal="true"
			aria-label="Foto van je bon"
		>
			<div className="receipt-camera-top">
				<Button
					variant="outline-on-photo"
					size="nav"
					icon="close"
					ariaLabel="Sluiten"
					onClick={onClose}
				/>
				<p className="title is-h4">Foto van je bon</p>
				<span className="receipt-camera-top-space" />
			</div>

			<div className="receipt-camera-view">
				<video
					ref={videoRef}
					muted
					playsInline
					className="receipt-camera-video"
				/>
				{/* The four corners of the frame the receipt goes in; only lines, the camera shows through. */}
				<div
					className="receipt-camera-frame"
					aria-hidden="true"
				>
					<span className="receipt-camera-corner is-top-start" />
					<span className="receipt-camera-corner is-top-end" />
					<span className="receipt-camera-corner is-bottom-start" />
					<span className="receipt-camera-corner is-bottom-end" />
				</div>
			</div>

			<p className="body receipt-camera-hint">Leg de bon plat en houd hem in het kader</p>

			<div className="receipt-camera-controls">
				<Button
					variant="outline-on-photo"
					icon="image"
					ariaLabel="Kies een foto of pdf van je telefoon"
					onClick={() => fileInputRef.current?.click()}
					className="receipt-camera-gallery"
				/>
				<button
					type="button"
					className="receipt-camera-shutter"
					aria-label="Foto maken"
					onClick={handleTake}
				/>
				{/* The file picker behind the button beside the shutter: a real file input, so the phone offers its photos. */}
				<input
					ref={fileInputRef}
					type="file"
					accept="image/*,application/pdf"
					hidden
					onChange={handlePicked}
				/>
			</div>
		</div>
	);
};

export default ReceiptCamera;
