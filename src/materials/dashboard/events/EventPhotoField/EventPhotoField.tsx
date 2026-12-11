// EventPhotoField is the photo part of the plan form ("Evenementen › Nieuw evenement" and "Aanpassen"): a drop area
// while there is no photo, and the photo with "Vervangen" and "Weghalen" once there is one. The page saves the photo;
// this part only picks it.

import { useRef } from 'react';

import type { PickedImage } from '@/data/uploadImage';
import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';

// The largest photo the bucket event-photos accepts: 5 MB.
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export type EventPhotoFieldProps = {
	// The photo in the form now. Defaults to none: then the drop area shows.
	photo?: PickedImage;
	// Called with the photo just picked, or with undefined by "Weghalen".
	onChange: (photo?: PickedImage) => void;
};

const EventPhotoField = ({
	photo,
	onChange,
}: EventPhotoFieldProps) => {
	const inputRef = useRef<HTMLInputElement>(null);

	const handleFiles = (files: File[]) => {
		const file = files[0];

		if (file) {
			onChange({
				file,
				previewUrl: URL.createObjectURL(file),
			});
		}
	};

	if (!photo) {
		return (
			<FileUpload
				accept="image/jpeg,image/png,image/webp"
				maxSize={MAX_PHOTO_BYTES}
				label="Sleep een foto hierheen"
				description="JPG, PNG of WebP, hooguit 5 MB. Bovenaan de eventpagina en in de agenda."
				buttonLabel="Kies een foto"
				onFiles={handleFiles}
			/>
		);
	}

	return (
		<div className="event-photo-field">
			<Media
				src={photo.previewUrl}
				alt=""
				ratio="4by3"
			/>
			<div className="event-photo-field-text">
				<p className="body is-small">{photo.file?.name ?? 'De huidige foto'}</p>
				<p className="body is-caption event-photo-field-hint">Bovenaan de eventpagina en in de agenda</p>
				<div className="event-photo-field-actions">
					<Button
						variant="outline"
						size="small"
						value="Vervangen"
						icon="upload"
						onClick={() => inputRef.current?.click()}
					/>
					<Button
						variant="secondary"
						size="small"
						value="Weghalen"
						onClick={() => onChange(undefined)}
					/>
				</div>
				<input
					ref={inputRef}
					type="file"
					accept="image/jpeg,image/png,image/webp"
					hidden
					onChange={(change) => handleFiles([...(change.target.files ?? [])].filter((file) => file.size <= MAX_PHOTO_BYTES))}
				/>
			</div>
		</div>
	);
};

export default EventPhotoField;
