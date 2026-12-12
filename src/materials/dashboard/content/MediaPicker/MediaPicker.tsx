// MediaPicker is "Kies een foto": the media library in a dialog, newest first, with an upload on top. The photo fields of
// a block, a post and a page's settings open it; a new upload is chosen at once.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { MAX_MEDIA_SIZE, MEDIA_FILE_TYPES, mediaQuery, useUploadMedia } from '@/data/content/media';
import { getMediaUrl } from '@/data/content/mediaPhotos';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import type { Tables } from '@/types/database.types';

export type MediaPickerProps = {
	// Whether the dialog is open.
	open: boolean;
	// Called when it closes.
	onClose: () => void;
	// Called with the chosen photo by "Kiezen".
	onPick: (media: Tables<'media'>) => void;
	// The event a new upload belongs to, such as the con of a thank-you post. Defaults to none.
	eventId?: number;
};

// It loads the library itself, once it opens, and shows no grid while it loads.
const MediaPicker = ({
	open,
	onClose,
	onPick,
	eventId,
}: MediaPickerProps) => {
	const media = useQuery({
		...mediaQuery(),
		enabled: open,
	});
	const upload = useUploadMedia();
	const [chosen, setChosen] = useState<Tables<'media'>>();

	const handleFiles = (files: File[]) => {
		const file = files[0];

		if (!file) {
			return;
		}

		upload.mutate({
			files: [file],
			eventId,
		}, {
			onSuccess: ([uploaded]) => setChosen(uploaded),
		});
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Kies een foto"
			text="Uit Media, of upload een nieuwe."
			confirmLabel="Kiezen"
			isConfirmDisabled={!chosen}
			onConfirm={() => {
				if (chosen) {
					onPick(chosen);
					onClose();
				}
			}}
			className="media-picker"
		>
			<FileUpload
				accept={MEDIA_FILE_TYPES}
				maxSize={MAX_MEDIA_SIZE}
				isPending={upload.isPending}
				label="Sleep een foto hierheen of klik om te kiezen"
				description="JPG, PNG, WebP of SVG, tot 10 MB"
				onFiles={handleFiles}
			/>
			{upload.isError && <InlineError text="Dat ging niet. Probeer het nog eens." />}
			<QueryContent
				query={media}
				failedText="Dat ging niet. Probeer het nog eens."
			>
				{(items) => (
					<ul className="media-picker-grid">
						{items.map((item) => (
							<li
								key={item.id}
								className="media-picker-item"
							>
								<Interactive
									ariaPressed={chosen?.id === item.id}
									onClick={() => setChosen(item)}
								>
									<Media
										src={getMediaUrl(item.path)}
										alt={item.alt ?? ''}
										ratio="1by1"
									/>
									<span className="body is-caption media-picker-name">{item.file_name}</span>
								</Interactive>
							</li>
						))}
					</ul>
				)}
			</QueryContent>
		</Modal>
	);
};

export default MediaPicker;
