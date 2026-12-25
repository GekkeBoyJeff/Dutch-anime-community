'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { formatWhen } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import MediaTile from '@/modules/content/components/MediaTile/MediaTile';
import { MAX_MEDIA_SIZE, MEDIA_FILE_TYPES, mediaWithEventsQuery, useUploadMedia } from '@/modules/content/data/media';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import { buildEventItems } from '@/modules/events/lib/buildEventItems';
import type { Tables } from '@/types/database.types';

import MediaDrawer from './MediaDrawer';

type MediaUploadCardProps = {
	// The choices of the event field.
	eventItems: SelectOption[];
	// The id of the event new photos belong to, or empty for none.
	eventId: string;
	// Whether photos are being uploaded.
	isPending: boolean;
	// Called with the event that is chosen, or empty for none.
	onEventChange: (eventId: string) => void;
	// Called with the photos that are dropped or chosen: they upload at once.
	onFiles: (files: File[]) => void;
};

// The upload on top: the event the photos belong to, and the field to drop or choose them.
const MediaUploadCard = ({
	eventItems,
	eventId,
	isPending,
	onEventChange,
	onFiles,
}: MediaUploadCardProps) => {
	return (
		<Card
			variant="outline"
			className="media-upload"
		>
			<Field label="Bij evenement · niet verplicht">
				<Select
					items={eventItems}
					value={eventId}
					onValueChange={(value) => onEventChange(value ?? '')}
				/>
			</Field>
			<FileUpload
				accept={MEDIA_FILE_TYPES}
				multiple
				maxSize={MAX_MEDIA_SIZE}
				isPending={isPending}
				label="Sleep foto’s hierheen of klik om te kiezen"
				description="JPG, PNG, WebP of SVG, tot 10 MB per foto"
				onFiles={onFiles}
			/>
		</Card>
	);
};

type MediaTilesProps = {
	// The photos of the library, newest first.
	items: Tables<'media'>[];
	// The name of every event, by its id.
	events: Map<number, string>;
	// Called with the photo that is clicked, to open it in the drawer.
	onOpen: (media: Tables<'media'>) => void;
};

// Every photo as a tile: the picture, its file name, and its event and when it was uploaded.
const MediaTiles = ({
	items,
	events,
	onOpen,
}: MediaTilesProps) => {
	return (
		<Columns>
			{items.map((media) => (
				<Column
					key={media.id}
					span={{
						default: 6,
						tablet: 4,
						desktop: 3,
					}}
				>
					<MediaTile
						media={{
							src: getMediaUrl(media.path),
							alt: media.alt ?? '',
						}}
						name={media.file_name}
						sub={[media.event_id === null ? undefined : events.get(media.event_id), formatWhen(media.created_at, 'dayTime')].filter(Boolean).join(' · ')}
						onClick={() => onOpen(media)}
					/>
				</Column>
			))}
		</Columns>
	);
};

/**
 * MediaPage is "Inhoud › Media", at /dashboard/inhoud/media/: the photos the pages and posts of the site use, newest
 * first. Upload adds photos (to an event, so a thank-you post finds the photos of its con); a photo opens in a drawer
 * to say what is on it, change its event or remove it.
 *
 * The files are in a public bucket under a random name, because the site serves them as they are.
 */
const MediaPage = () => {
	const { access } = useDashboard();
	const canEdit = access.content === 'edit';
	const library = useQuery(mediaWithEventsQuery());
	const upload = useUploadMedia();
	const [uploadEventId, setUploadEventId] = useState('');
	// The photo open in the drawer.
	const [opened, setOpened] = useState<Tables<'media'>>();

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

	return (
		<div className="content-media">
			<DashboardPage
				query={library}
				failedText="Media is niet geladen."
			>
				{(loaded) => {
					const eventItems = buildEventItems([...loaded.events].map(([id, label]) => ({
						id,
						label,
					})));

					return (
						<>
							{canEdit && (
								<MediaUploadCard
									eventItems={eventItems}
									eventId={uploadEventId}
									isPending={upload.isPending}
									onEventChange={setUploadEventId}
									onFiles={handleFiles}
								/>
							)}

							{loaded.media.length === 0 && (
								<EmptyState
									icon="image"
									text="Nog geen foto’s in Media."
								/>
							)}

							{loaded.media.length > 0 && (
								<MediaTiles
									items={loaded.media}
									events={loaded.events}
									onOpen={setOpened}
								/>
							)}

							<MediaDrawer
								media={opened}
								eventItems={eventItems}
								canEdit={canEdit}
								onClose={() => setOpened(undefined)}
							/>
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default MediaPage;
