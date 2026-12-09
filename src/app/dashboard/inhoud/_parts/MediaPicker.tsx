'use client';

// 'use client' makes this dialog also run in the browser: it loads the media library there and uploads from it.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';

import { MAX_MEDIA_SIZE, MEDIA_FILE_TYPES, getMediaUrl, mediaQuery } from '../_data/loadMedia';
import type { MediaRow } from '../_data/loadMedia';
import { useUploadMedia } from '../_data/useUploadMedia';

// "Kies een foto": the media library in a dialog, newest first, with an upload on top. The photo fields of a block,
// a post and a page's settings open it; a new upload is chosen at once.

type MediaPickerProps = {
	// Whether the dialog is open.
	open: boolean;
	// Called when the dialog opens or closes.
	onOpenChange: (open: boolean) => void;
	// Called with the chosen photo by "Kiezen".
	onPick: (media: MediaRow) => void;
	// The event a new upload belongs to, such as the con of a thank-you post. Defaults to none.
	eventId?: number;
};

// It loads the library itself, once it opens, and shows nothing in the grid while it loads.
const MediaPicker = ({
	open,
	onOpenChange,
	onPick,
	eventId,
}: MediaPickerProps) => {
	const media = useQuery({
		...mediaQuery(),
		enabled: open,
	});
	const upload = useUploadMedia();
	const [chosen, setChosen] = useState<MediaRow>();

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
			onOpenChange={onOpenChange}
			title="Kies een foto"
			text="Uit Media, of upload een nieuwe."
			confirmLabel="Kiezen"
			isConfirmDisabled={!chosen}
			onConfirm={() => {
				if (chosen) {
					onPick(chosen);
					onOpenChange(false);
				}
			}}
			className="media-picker"
		>
			<FileUpload
				accept={MEDIA_FILE_TYPES}
				maxSize={MAX_MEDIA_SIZE}
				isBusy={upload.isPending}
				label="Sleep een foto hierheen of klik om te kiezen"
				description="JPG, PNG, WebP of SVG, tot 10 MB"
				onFiles={handleFiles}
			/>
			{media.data === undefined && media.isError && (
				<InlineError
					text="Dat ging niet. Probeer het nog eens."
					onRetry={() => media.refetch()}
				/>
			)}
			{upload.isError && <InlineError text="Dat ging niet. Probeer het nog eens." />}
			<ul className="media-picker-grid">
				{(media.data ?? []).map((item) => (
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
		</Modal>
	);
};

export default MediaPicker;
