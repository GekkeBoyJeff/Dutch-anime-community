import { useRef } from 'react';

import type { PickedImage } from '@/data/uploadImage';
import PhotoField from '@/materials/dashboard/PhotoField/PhotoField';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import { EVENT_PHOTO_TYPES, MAX_EVENT_PHOTO_BYTES } from '@/modules/events/data/eventPhotos';

export type EventPhotoFieldProps = {
	// The photo in the form now. Defaults to none: then the drop area shows.
	photo?: PickedImage;
	// Called with the photo just picked, or with undefined by "Weghalen".
	onChange: (photo?: PickedImage) => void;
};

/**
 * EventPhotoField is the photo part of the plan form ("Evenementen › Nieuw evenement" and "Aanpassen"): a drop area
 * while there is no photo, and the photo with "Vervangen" and "Weghalen" once there is one. The page saves the photo;
 * this part only picks it.
 */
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
				accept={EVENT_PHOTO_TYPES.join(',')}
				maxSize={MAX_EVENT_PHOTO_BYTES}
				label="Sleep een foto hierheen"
				description="JPG, PNG of WebP, hooguit 5 MB. Bovenaan de eventpagina en in de agenda."
				buttonLabel="Kies een foto"
				onFiles={handleFiles}
			/>
		);
	}

	return (
		<>
			<PhotoField
				media={{ src: photo.previewUrl }}
				name={photo.file?.name ?? 'De huidige foto'}
				text="Bovenaan de eventpagina en in de agenda"
				onReplace={() => inputRef.current?.click()}
				onRemove={() => onChange(undefined)}
			/>
			<input
				ref={inputRef}
				type="file"
				accept={EVENT_PHOTO_TYPES.join(',')}
				hidden
				onChange={(change) => handleFiles([...(change.target.files ?? [])].filter((file) => file.size <= MAX_EVENT_PHOTO_BYTES))}
			/>
		</>
	);
};

export default EventPhotoField;
