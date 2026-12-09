'use client';

// 'use client' makes this page also run in the browser: it loads and uploads the photos there, with the member's
// session.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatDates';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import { notify } from '@/materials/components/Notification/Notification';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import Select from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { MAX_MEDIA_SIZE, MEDIA_FILE_TYPES, getMediaUrl } from '../_data/loadMedia';
import type { MediaRow } from '../_data/loadMedia';
import { useUploadMedia } from '../_data/useUploadMedia';

import { mediaWithEventsQuery } from './_data/loadMediaWithEvents';
import { useRemoveMedia } from './_data/useRemoveMedia';
import { useSaveMedia } from './_data/useSaveMedia';

import './content-media.scss';

// "Inhoud › Media", at /dashboard/inhoud/media/: the photos the pages and posts of the site use, newest first. Upload
// adds photos (to an event, so a thank-you post finds the photos of its con); a photo opens in a drawer to say what is
// on it, change its event or remove it.

// The files are in a public bucket under a random name, because the site serves them as they are.
const MediaPage = () => {
	const { modules } = useDashboard();
	const canEdit = hasEditAccess(modules, 'content');
	const library = useQuery(mediaWithEventsQuery());
	const upload = useUploadMedia();
	const saveMedia = useSaveMedia();
	const removeMedia = useRemoveMedia();
	const [uploadEventId, setUploadEventId] = useState('');
	// The photo open in the drawer, with what is typed into it.
	const [opened, setOpened] = useState<MediaRow>();

	const handleFiles = (files: File[]) => upload.mutate({
		files,
		eventId: uploadEventId ? Number(uploadEventId) : undefined,
	}, {
		onSuccess: () => notify({ title: files.length === 1 ? 'De foto staat in Media.' : `${files.length} foto’s staan in Media.` }),
		onError: () => notify({
			title: 'Niet alles is geüpload. Probeer het nog eens.',
			type: 'error',
		}),
	});

	// The drawer closes once the photo is saved and the library has loaded again.
	const handleSave = () => {
		if (!opened) {
			return;
		}

		saveMedia.mutate(opened, {
			onSuccess: () => setOpened(undefined),
		});
	};

	const handleRemove = () => {
		if (!opened) {
			return;
		}

		removeMedia.mutate(opened, {
			onSuccess: () => setOpened(undefined),
		});
	};

	return (
		<div className="content-media">
			<DashboardPage
				query={library}
				failedText="Media is niet geladen."
			>
				{(loaded) => {
					const eventItems = [
						{
							value: '',
							label: 'Geen evenement',
						},
						...[...loaded.events].map(([id, name]) => ({
							value: String(id),
							label: name,
						})),
					];

					return (
						<>
							{canEdit && (
								<Card
									variant="outline"
									className="media-upload"
								>
									<Field label="Bij evenement · niet verplicht">
										<Select
											size="small"
											items={eventItems}
											value={uploadEventId}
											onValueChange={(value) => setUploadEventId(value ?? '')}
										/>
									</Field>
									<FileUpload
										accept={MEDIA_FILE_TYPES}
										multiple
										maxSize={MAX_MEDIA_SIZE}
										isBusy={upload.isPending}
										label="Sleep foto’s hierheen of klik om te kiezen"
										description="JPG, PNG, WebP of SVG, tot 10 MB per foto"
										onFiles={handleFiles}
									/>
								</Card>
							)}

							{loaded.media.length === 0 && (
								<EmptyState
									icon="image"
									text="Nog geen foto’s in Media."
								/>
							)}

							{loaded.media.length > 0 && (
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
											<Interactive onClick={() => setOpened(media)}>
												<Media
													src={getMediaUrl(media.path)}
													alt={media.alt ?? ''}
													ratio="4by3"
												/>
												<span className="body is-small media-tiles-name">{media.file_name}</span>
												<span className="body is-caption media-tiles-sub">
													{[media.event_id === null ? undefined : loaded.events.get(media.event_id), formatWhen(media.created_at, 'dayTime')].filter(Boolean).join(' · ')}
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
								isConfirmDisabled={saveMedia.isPending}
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
												value={opened.alt ?? ''}
												disabled={!canEdit}
												onChange={(change) => setOpened({
													...opened,
													alt: change.target.value,
												})}
											/>
										</Field>
										<Field label="Bij evenement">
											<Select
												size="small"
												items={eventItems}
												value={opened.event_id === null ? '' : String(opened.event_id)}
												disabled={!canEdit}
												onValueChange={(value) => setOpened({
													...opened,
													event_id: value ? Number(value) : null,
												})}
											/>
										</Field>
										{canEdit && (
											<Button
												variant="danger"
												size="small"
												value="Verwijderen"
												icon="trash"
												iconPosition="end"
												disabled={removeMedia.isPending}
												onClick={handleRemove}
											/>
										)}
									</>
								)}
							</Modal>
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default MediaPage;
