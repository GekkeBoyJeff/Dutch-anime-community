'use client';

// 'use client' makes this dialog also run in the browser: it loads the media library there and uploads from it.

import { useEffect, useState } from 'react';

import { classNames } from '@/lib/classNames';
import { MAX_MEDIA_SIZE, getMediaUrl, uploadMedia } from '@/lib/loadContent';
import type { MediaRow } from '@/lib/loadContent';
import { getSupabase } from '@/lib/supabase';
import Media from '@/materials/basics/Media/Media';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';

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

// The photo types the media bucket takes.
const ACCEPT = 'image/jpeg,image/png,image/webp,image/svg+xml';

const MediaPicker = ({
	open,
	onOpenChange,
	onPick,
	eventId,
}: MediaPickerProps) => {
	const [media, setMedia] = useState<MediaRow[]>();
	const [chosen, setChosen] = useState<MediaRow>();
	const [isUploading, setIsUploading] = useState(false);
	const [hasFailed, setHasFailed] = useState(false);

	useEffect(() => {
		if (!open) {
			return;
		}

		getSupabase()
			.from('media')
			.select('*')
			.order('created_at', { ascending: false })
			.then(({ data, error }) => {
				if (error) {
					setHasFailed(true);

					return;
				}

				setMedia(data);
			});
	}, [open]);

	const handleFiles = async (files: File[]) => {
		const file = files[0];

		if (!file) {
			return;
		}

		setIsUploading(true);
		setHasFailed(false);

		try {
			const uploaded = await uploadMedia(file, eventId);

			setMedia((current) => [uploaded, ...(current ?? [])]);
			setChosen(uploaded);
		} catch {
			setHasFailed(true);
		} finally {
			setIsUploading(false);
		}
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
			content={(
				<>
					<FileUpload
						accept={ACCEPT}
						maxSize={MAX_MEDIA_SIZE}
						isBusy={isUploading}
						label="Sleep een foto hierheen of klik om te kiezen"
						description="JPG, PNG, WebP of SVG, tot 10 MB"
						onFiles={handleFiles}
					/>
					{hasFailed && <InlineError text="Dat ging niet. Probeer het nog eens." />}
					<ul className="media-picker-grid">
						{(media ?? []).map((item) => (
							<li key={item.id}>
								<button
									type="button"
									className={classNames('media-picker-item', chosen?.id === item.id && 'is-chosen')}
									aria-pressed={chosen?.id === item.id}
									onClick={() => setChosen(item)}
								>
									<Media
										src={getMediaUrl(item.path)}
										alt={item.alt ?? ''}
										ratio="1by1"
									/>
									<span className="body is-caption media-picker-name">{item.file_name}</span>
								</button>
							</li>
						))}
					</ul>
				</>
			)}
		/>
	);
};

export default MediaPicker;
