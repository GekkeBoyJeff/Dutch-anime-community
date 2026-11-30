'use client';

// 'use client' makes this part also run in the browser: it reads the picked file and makes its preview there.

import { useRef } from 'react';

import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';

// The photo part of the plan form ("Evenementen › Nieuw evenement" and "Aanpassen"): a drop area while there is no
// photo, and the photo with "Vervangen" and "Weghalen" once there is one. The page saves the photo; this part only
// picks it.

// The photo in the form: one already in Storage (its path), or a file just picked (with a preview made in the browser).
export type Photo = {
	path?: string;
	file?: File;
	previewUrl: string;
};

// The largest photo the bucket event-photos accepts: 5 MB.
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

type PhotoFieldProps = {
	// The photo in the form now. Defaults to none: then the drop area shows.
	photo?: Photo;
	// Called with the photo just picked, or with undefined by "Weghalen".
	onChange: (photo?: Photo) => void;
};

const PhotoField = ({
	photo,
	onChange,
}: PhotoFieldProps) => {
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
		<div className="event-form-photo">
			<Media
				src={photo.previewUrl}
				alt=""
				ratio="4by3"
				className="event-form-photo-image"
			/>
			<div className="event-form-photo-text">
				<p className="body is-small">{photo.file?.name ?? 'De huidige foto'}</p>
				<p className="body is-caption">Bovenaan de eventpagina en in de agenda</p>
				<div className="event-form-photo-actions">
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
				{/* The hidden file field behind "Vervangen". It skips a file over 5 MB, as the drop area does. */}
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

export default PhotoField;
