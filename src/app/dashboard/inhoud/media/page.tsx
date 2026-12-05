'use client';

// 'use client' makes this page also run in the browser: it loads and uploads the photos there, with the member's
// session.

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { getImagePaths } from '@/lib/imageWidths.mjs';
import { formatEdited, MAX_MEDIA_SIZE, getMediaUrl, uploadMedia } from '@/lib/loadContent';
import type { MediaRow } from '@/lib/loadContent';
import { getSupabase } from '@/lib/supabase';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

import './media.scss';

// "Inhoud › Media", at /dashboard/inhoud/media/: the photos the pages and posts of the site use, newest first. Upload
// adds photos (to an event, so a thank-you post finds the photos of its con); a photo opens in a drawer to say what is
// on it, change its event or remove it.

type LoadedMedia = {
	media: MediaRow[];
	events: Map<number, string>;
};

// The photo types the media bucket takes.
const ACCEPT = 'image/jpeg,image/png,image/webp,image/svg+xml';

// Loads every photo, newest first, and the names of the events a photo can belong to.
const loadMedia = async (): Promise<LoadedMedia> => {
	const supabase = getSupabase();
	const [mediaResult, eventsResult] = await Promise.all([
		supabase.from('media').select('*').order('created_at', { ascending: false }),
		supabase.from('events').select('id, name').order('starts_at', { ascending: false }),
	]);

	if (mediaResult.error) {
		throw mediaResult.error;
	}

	if (eventsResult.error) {
		throw eventsResult.error;
	}

	return {
		media: mediaResult.data,
		events: new Map(eventsResult.data.map((event) => [event.id, event.name])),
	};
};

// The files are in a public bucket under a random name, because the site serves them as they are.
const MediaPage = () => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const canEdit = hasEditAccess(modules, '/dashboard/inhoud/');
	const [loaded, setLoaded] = useState<LoadedMedia>();
	const [hasFailed, setHasFailed] = useState(false);
	const [isUploading, setIsUploading] = useState(false);
	const [uploadEventId, setUploadEventId] = useState('');
	const [opened, setOpened] = useState<MediaRow>();
	const [alt, setAlt] = useState('');
	const [eventId, setEventId] = useState('');

	const showMedia = useCallback(() => {
		loadMedia()
			.then(setLoaded)
			.catch(() => setHasFailed(true));
	}, []);

	useEffect(() => {
		showMedia();
	}, [showMedia]);

	const handleFiles = async (files: File[]) => {
		setIsUploading(true);

		try {
			for (const file of files) {
				await uploadMedia(file, uploadEventId ? Number(uploadEventId) : undefined);
			}

			notify({ title: files.length === 1 ? 'De foto staat in Media.' : `${files.length} foto’s staan in Media.` });
		} catch {
			notify({
				title: 'Niet alles is geüpload. Probeer het nog eens.',
				type: 'error',
			});
		} finally {
			setIsUploading(false);
			showMedia();
		}
	};

	const openMedia = (media: MediaRow) => {
		setOpened(media);
		setAlt(media.alt ?? '');
		setEventId(media.event_id === null ? '' : String(media.event_id));
	};

	const handleSave = async () => {
		if (!opened) {
			return;
		}

		const { error } = await getSupabase()
			.from('media')
			.update({
				alt: alt.trim() || null,
				event_id: eventId ? Number(eventId) : null,
			})
			.eq('id', opened.id);

		setOpened(undefined);

		if (error) {
			notify({
				title: 'Niet opgeslagen. Probeer het nog eens.',
				type: 'error',
			});

			return;
		}

		showMedia();
	};

	// Removes the row and, for an uploaded file, the file itself. A file of the site itself ("/media/…") stays.
	const handleRemove = async () => {
		if (!opened) {
			return;
		}

		const supabase = getSupabase();
		const { error } = await supabase.from('media').delete().eq('id', opened.id);

		if (!error && !opened.path.startsWith('/')) {
			// The photo goes with its widths.
			await supabase.storage.from('media').remove(getImagePaths(opened.path));
		}

		setOpened(undefined);
		notify(error
			? {
				title: 'Niet verwijderd. Probeer het nog eens.',
				type: 'error',
			}
			: { title: 'Verwijderd uit Media.' });
		showMedia();
	};

	const eventOptions = [
		{
			value: '',
			label: 'Geen evenement',
		},
		...[...(loaded?.events ?? new Map<number, string>())].map(([id, name]) => ({
			value: String(id),
			label: name,
		})),
	];

	return (
		<div className="inhoud-media">
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
			/>

			{hasFailed && (
				<InlineError
					text="Media is niet geladen."
					onRetry={() => {
						setHasFailed(false);
						showMedia();
					}}
				/>
			)}

			{canEdit && loaded && (
				<Card
					variant="outline"
					className="media-upload"
				>
					<Field label="Bij evenement · niet verplicht">
						<Select
							size="small"
							options={eventOptions}
							value={uploadEventId}
							onValueChange={(value) => setUploadEventId(value ?? '')}
						/>
					</Field>
					<FileUpload
						accept={ACCEPT}
						multiple
						maxSize={MAX_MEDIA_SIZE}
						isBusy={isUploading}
						label="Sleep foto’s hierheen of klik om te kiezen"
						description="JPG, PNG, WebP of SVG, tot 10 MB per foto"
						onFiles={handleFiles}
					/>
				</Card>
			)}

			{loaded && loaded.media.length === 0 && (
				<EmptyState
					icon="image"
					text="Nog geen foto’s in Media."
				/>
			)}

			{loaded && loaded.media.length > 0 && (
				<Columns className="media-tiles">
					{loaded.media.map((media) => (
						<Column
							key={media.id}
							span={{
								default: 6,
								tablet: 4,
								desktop: 3,
							}}
						>
							<Interactive onClick={() => openMedia(media)}>
								<Media
									src={getMediaUrl(media.path)}
									alt={media.alt ?? ''}
									ratio="4by3"
								/>
								<span className="body is-small media-tiles-name">{media.file_name}</span>
								<span className="body is-caption media-tiles-sub">
									{[media.event_id === null ? undefined : loaded.events.get(media.event_id), formatEdited(media.created_at)].filter(Boolean).join(' · ')}
								</span>
							</Interactive>
						</Column>
					))}
				</Columns>
			)}

			<Modal
				isDrawer
				open={opened !== undefined}
				onOpenChange={(open) => {
					if (!open) {
						setOpened(undefined);
					}
				}}
				title={opened?.file_name ?? ''}
				confirmLabel={canEdit ? 'Opslaan' : 'Sluiten'}
				onConfirm={canEdit ? handleSave : () => setOpened(undefined)}
			>
				{opened && (
					<>
						<Media
							src={getMediaUrl(opened.path)}
							alt={opened.alt ?? ''}
							ratio="4by3"
							mode="fit"
						/>
						<Field
							label="Wat staat erop"
							description="Voor wie de foto niet kan zien."
						>
							<TextInput
								size="small"
								maxLength={300}
								value={alt}
								disabled={!canEdit}
								onChange={(change) => setAlt(change.target.value)}
							/>
						</Field>
						<Field label="Bij evenement">
							<Select
								size="small"
								options={eventOptions}
								value={eventId}
								disabled={!canEdit}
								onValueChange={(value) => setEventId(value ?? '')}
							/>
						</Field>
						{canEdit && (
							<Button
								variant="danger"
								size="small"
								value="Verwijderen"
								icon="trash"
								iconPosition="end"
								onClick={handleRemove}
							/>
						)}
					</>
				)}
			</Modal>
		</div>
	);
};

export default MediaPage;
