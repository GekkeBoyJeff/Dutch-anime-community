import { useRef } from 'react';
import type { ChangeEvent } from 'react';

import { useBackCamera } from '@/hooks/useBackCamera';
import { getDutchDay } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import CameraScreen from '@/materials/dashboard/CameraScreen/CameraScreen';
import Viewfinder from '@/materials/dashboard/Viewfinder/Viewfinder';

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

// The picture the viewfinder asks the back camera for: as large as a phone gives it, so a receipt stays readable.
const RECEIPT_CAMERA_SIZE: MediaTrackConstraints = {
	width: { ideal: 1920 },
	height: { ideal: 1440 },
};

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
				variant="secondary"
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

/**
 * ReceiptCamera is the camera for the photo of a receipt, over the whole screen: the back camera with a frame to hold
 * the receipt in (Viewfinder), a round button that takes the photo, and a button to pick a photo or pdf that is already
 * on the phone.
 *
 * The photo is taken in the browser (getUserMedia and a canvas), so nothing leaves the phone until the claim is
 * submitted.
 */
const ReceiptCamera = ({
	onFile,
	onClose,
	onUnavailable,
}: ReceiptCameraProps) => {
	const videoRef = useBackCamera(true, RECEIPT_CAMERA_SIZE, onUnavailable);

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
		<CameraScreen
			title="Foto van je bon"
			onClose={onClose}
			className="receipt-camera"
		>
			<Viewfinder
				videoRef={videoRef}
				hint="Leg de bon plat en houd hem in het kader"
			/>
			<CameraControls
				onTake={handleTake}
				onFile={onFile}
			/>
		</CameraScreen>
	);
};

export default ReceiptCamera;
