import { useState } from 'react';

import Button from '@/materials/basics/Button/Button';
import Media from '@/materials/basics/Media/Media';
import ListItem from '@/materials/components/ListItem/ListItem';
import type { KeyedListItem } from '@/materials/components/ListItem/ListItem';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import Select from '@/materials/forms/Select/Select';
import type { SelectOption } from '@/materials/forms/Select/Select';
import TextInput from '@/materials/forms/TextInput/TextInput';
import { useRemoveMedia, useSaveMedia } from '@/modules/content/data/media';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import type { Tables } from '@/types/database.types';

type MediaUsesDialogProps = {
	// The pages and posts that still show the photo, each a link to its editor. Defaults to none: the dialog is closed.
	items?: KeyedListItem[];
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
			<ul>
				{items?.map(({ key, ...item }) => (
					<ListItem
						key={key}
						{...item}
						trailingIcon="arrow-right"
					/>
				))}
			</ul>
		</Modal>
	);
};

export type MediaDrawerProps = {
	// The photo that is open. Defaults to none: the drawer is closed.
	media?: Tables<'media'>;
	// The choices of the event field.
	eventItems: SelectOption[];
	// Whether the photo can be changed and removed.
	canEdit: boolean;
	// Called when it closes, also once the photo is saved or removed.
	onClose: () => void;
};

/**
 * MediaDrawer is one photo in a drawer: the picture whole, what is on it and its event, and "Verwijderen". Without edit
 * access it only shows them, and closes with "Sluiten". It saves and removes the photo itself, and closes once that is
 * done and the library has loaded again. A photo a page or a post still shows is not removed: the drawer stays open,
 * with a dialog over it that lists where it is.
 */
const MediaDrawer = ({
	media,
	eventItems,
	canEdit,
	onClose,
}: MediaDrawerProps) => {
	const saveMedia = useSaveMedia();
	const removeMedia = useRemoveMedia();
	// What is typed into the photo, over the photo as it loaded: undefined until something changes.
	const [draft, setDraft] = useState<Tables<'media'>>();
	// The pages and posts that still show it, once "Verwijderen" was refused.
	const [uses, setUses] = useState<KeyedListItem[]>();
	const shown = draft ?? media;

	// Once the photo is saved or removed: lets go of what was typed, and closes.
	const handleDone = () => {
		setDraft(undefined);
		setUses(undefined);
		onClose();
	};

	// While its own save or removal runs the drawer stays open: closed and opened again it would hold the photo as it was
	// before that save, and saving that would undo it.
	const handleClose = () => {
		if (!saveMedia.isPending && !removeMedia.isPending) {
			handleDone();
		}
	};

	const handleSave = () => {
		if (!shown) {
			return;
		}

		saveMedia.mutate(shown, {
			onSuccess: handleDone,
		});
	};

	const handleRemove = () => {
		if (!shown) {
			return;
		}

		removeMedia.mutate(shown, {
			onSuccess: (found) => {
				if (found.length > 0) {
					setUses(found);
					return;
				}

				handleDone();
			},
		});
	};

	return (
		<Modal
			isDrawer
			open={media !== undefined}
			onClose={handleClose}
			title={shown?.file_name ?? ''}
			confirmLabel={canEdit ? 'Opslaan' : 'Sluiten'}
			isConfirmPending={saveMedia.isPending}
			onConfirm={canEdit ? handleSave : handleClose}
		>
			{shown && (
				<>
					<Media
						src={getMediaUrl(shown.path)}
						alt={shown.alt ?? ''}
						ratio="4by3"
						mode="fit"
					/>
					<Field
						label="Wat staat erop"
						description="Voor wie de foto niet kan zien."
					>
						<TextInput
							maxLength={300}
							value={shown.alt ?? ''}
							disabled={!canEdit}
							onValueChange={(value) => setDraft({
								...shown,
								alt: value,
							})}
						/>
					</Field>
					<Field label="Bij evenement">
						<Select
							items={eventItems}
							value={shown.event_id === null ? '' : String(shown.event_id)}
							disabled={!canEdit}
							onValueChange={(value) => setDraft({
								...shown,
								event_id: value ? Number(value) : null,
							})}
						/>
					</Field>
					{canEdit && (
						<Button
							variant="danger"
							value="Verwijderen"
							icon="trash"
							isPending={removeMedia.isPending}
							onClick={handleRemove}
						/>
					)}
					<MediaUsesDialog
						items={uses}
						onClose={() => setUses(undefined)}
					/>
				</>
			)}
		</Modal>
	);
};

export default MediaDrawer;
