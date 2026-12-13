'use client';

// MediaPage is "Inhoud › Media", at /dashboard/inhoud/media/: the photos the pages and posts of the site use, newest
// first. Upload adds photos (to an event, so a thank-you post finds the photos of its con); a photo opens in a drawer
// to say what is on it, change its event or remove it. A photo a page or a post still shows is not removed: a dialog
// lists where it is.

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { MAX_MEDIA_SIZE, MEDIA_FILE_TYPES, mediaWithEventsQuery, useRemoveMedia, useSaveMedia, useUploadMedia } from '@/data/content/media';
import { getMediaUrl } from '@/data/content/mediaPhotos';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { formatWhen } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Interactive from '@/materials/basics/Interactive/Interactive';
import ListItem from '@/materials/basics/ListItem/ListItem';
import type { ListItemProps } from '@/materials/basics/ListItem/ListItem';
import Media from '@/materials/basics/Media/Media';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import Modal from '@/materials/components/Modal/Modal';
import DashboardPage from '@/materials/dashboard/DashboardPage/DashboardPage';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import type { Tables } from '@/types/database.types';

// The choices of an event field: "Geen evenement" first, then every event by its name, newest first.
const buildEventItems = (events: Map<number, string>): SelectOption[] => [
	{
		value: '',
		label: 'Geen evenement',
	},
	...[...events].map(([id, name]) => ({
		value: String(id),
		label: name,
	})),
];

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
		<Columns className="media-tiles">
			{items.map((media) => (
				<Column
					key={media.id}
					span={{
						default: 6,
						tablet: 4,
						desktop: 3,
					}}
				>
					<Interactive onClick={() => onOpen(media)}>
						<Media
							src={getMediaUrl(media.path)}
							alt={media.alt ?? ''}
							ratio="4by3"
						/>
						<span className="body is-small media-tiles-name">{media.file_name}</span>
						<span className="body is-caption media-tiles-sub">
							{[media.event_id === null ? undefined : events.get(media.event_id), formatWhen(media.created_at, 'dayTime')].filter(Boolean).join(' · ')}
						</span>
					</Interactive>
				</Column>
			))}
		</Columns>
	);
};

type MediaUsesDialogProps = {
	// The pages and posts that still show the photo, each a link to its editor. Defaults to none: the dialog is closed.
	items?: ListItemProps[];
	// Called when it closes.
	onClose: () => void;
};

// The pages and posts that still show a photo, after "Verwijderen" was refused: the photo can go once it is taken out
// there, so each one links to its editor. It has no buttons of its own: a row leads on, the cross closes it.
const MediaUsesDialog = ({
	items,
	onClose,
}: MediaUsesDialogProps) => {
	const count = items?.length ?? 0;
	const countInWords = count === 1 ? '1 plek' : `${count} plekken`;

	return (
		<Modal
			open={items !== undefined}
			onClose={onClose}
			title="Nog in gebruik"
			text={items && `Deze foto staat nog op ${countInWords}. Haal hem daar eerst weg.`}
		>
			{items?.map((item) => (
				<ListItem
					key={item.url}
					title={item.title}
					sub={item.sub}
					icon={item.icon}
					url={item.url}
					trailingIcon="arrow-right"
				/>
			))}
		</Modal>
	);
};

type MediaDrawerProps = {
	// The photo that is open, with what is typed into it. Defaults to none: the drawer is closed.
	media?: Tables<'media'>;
	// The pages and posts that still show it, once "Verwijderen" was refused, in a dialog over the drawer. Defaults to
	// none.
	uses?: ListItemProps[];
	// The choices of the event field.
	eventItems: SelectOption[];
	// Whether the photo can be changed and removed.
	canEdit: boolean;
	// Whether the photo is being saved.
	isSaving: boolean;
	// Whether the photo is being removed.
	isRemoving: boolean;
	// Called with the photo as it is typed into.
	onChange: (media: Tables<'media'>) => void;
	// Called when it closes.
	onClose: () => void;
	// Called by "Opslaan".
	onSave: () => void;
	// Called by "Verwijderen".
	onRemove: () => void;
	// Called when the dialog with the pages and posts that still show it closes.
	onUsesClose: () => void;
};

// One photo in a drawer: the picture whole, what is on it and its event, and "Verwijderen". Without edit access it only
// shows them, and closes with "Sluiten".
const MediaDrawer = ({
	media,
	uses,
	eventItems,
	canEdit,
	isSaving,
	isRemoving,
	onChange,
	onClose,
	onSave,
	onRemove,
	onUsesClose,
}: MediaDrawerProps) => {
	return (
		<Modal
			isDrawer
			open={media !== undefined}
			onClose={onClose}
			title={media?.file_name ?? ''}
			confirmLabel={canEdit ? 'Opslaan' : 'Sluiten'}
			isConfirmPending={isSaving}
			onConfirm={canEdit ? onSave : onClose}
		>
			{media && (
				<>
					<Media
						src={getMediaUrl(media.path)}
						alt={media.alt ?? ''}
						ratio="4by3"
						mode="fit"
					/>
					<Field
						label="Wat staat erop"
						description="Voor wie de foto niet kan zien."
					>
						<TextInput
							maxLength={300}
							value={media.alt ?? ''}
							disabled={!canEdit}
							onChange={(change) => onChange({
								...media,
								alt: change.target.value,
							})}
						/>
					</Field>
					<Field label="Bij evenement">
						<Select
							items={eventItems}
							value={media.event_id === null ? '' : String(media.event_id)}
							disabled={!canEdit}
							onValueChange={(value) => onChange({
								...media,
								event_id: value ? Number(value) : null,
							})}
						/>
					</Field>
					{canEdit && (
						<Button
							variant="danger"
							value="Verwijderen"
							icon="trash"
							iconPosition="end"
							isPending={isRemoving}
							onClick={onRemove}
						/>
					)}
					<MediaUsesDialog
						items={uses}
						onClose={onUsesClose}
					/>
				</>
			)}
		</Modal>
	);
};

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
	const [opened, setOpened] = useState<Tables<'media'>>();
	// The pages and posts that still show it, once "Verwijderen" was refused.
	const [uses, setUses] = useState<ListItemProps[]>();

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

	// The drawer closes once the photo is removed; a photo a page or a post still shows stays open, with where it is.
	const handleRemove = () => {
		if (!opened) {
			return;
		}

		removeMedia.mutate(opened, {
			onSuccess: (uses) => {
				if (uses.length > 0) {
					setUses(uses);
					return;
				}

				setOpened(undefined);
			},
		});
	};

	const handleClose = () => {
		setOpened(undefined);
		setUses(undefined);
	};

	return (
		<div className="content-media">
			<DashboardPage
				query={library}
				failedText="Media is niet geladen."
			>
				{(loaded) => {
					const eventItems = buildEventItems(loaded.events);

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
								uses={uses}
								eventItems={eventItems}
								canEdit={canEdit}
								isSaving={saveMedia.isPending}
								isRemoving={removeMedia.isPending}
								onChange={setOpened}
								onClose={handleClose}
								onSave={handleSave}
								onRemove={handleRemove}
								onUsesClose={() => setUses(undefined)}
							/>
						</>
					);
				}}
			</DashboardPage>
		</div>
	);
};

export default MediaPage;
