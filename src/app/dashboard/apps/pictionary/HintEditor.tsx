'use client';

// 'use client' makes this dialog run in the browser: it keeps the hints being written in React state.

import { useState } from 'react';

import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Modal from '@/materials/components/Modal/Modal';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

import { HINT_COUNT } from './buildHints';
import { getDisplayTitle } from './loadAnimeCatalog';
import type { AnimeCharacter, CatalogAnime } from './loadAnimeCatalog';
import type { AnimeHintEntry, AnimeHintPortrait } from './loadAnimeHints';
import { useWikiPictures } from './useWikiPictures';

// The dialog in which someone at the stand writes the hints of one anime: the anime's Fandom wiki, and per hint the
// Dutch text the screen shows, the English words the wiki is searched with, and a picture the wiki finds for them or
// one of the anime's characters. It saves only when all three hints are complete. The parent mounts it again for every
// anime, so it starts from that anime's hints.

export type HintEditorProps = {
	open: boolean;
	anime: CatalogAnime;
	// The anime's own hints, or null when it has none yet.
	entries: AnimeHintEntry[] | null;
	// The wiki to start from: the anime's own, or the one it shares with a first season; null when there is none.
	wiki: string | null;
	// The anime's characters, to draw one of them as a hint.
	characters: AnimeCharacter[];
	// The characters file's image folder, to show a portrait stored before that is not among `characters`.
	imageBase: string;
	// Whether a save is under way; the button waits meanwhile.
	isSaving: boolean;
	// Saves the three hints and the wiki's host, or null without a wiki.
	onSave: (entries: AnimeHintEntry[], wikiHost: string | null) => void;
	onOpenChange: (open: boolean) => void;
};

// What the drawer sees with a hint: a picture from the wiki, or a character's portrait.
type HintPictureKind = 'picture' | 'portrait';

// One hint while it is being written.
type HintDraft = {
	text: string;
	search: string;
	kind: HintPictureKind;
	picture: string | null;
	portrait: AnimeHintPortrait | null;
};

const PICTURE_KIND_ITEMS: SegmentedControlItem<HintPictureKind>[] = [
	{
		value: 'picture',
		label: 'Plaatje',
	},
	{
		value: 'portrait',
		label: 'Personage',
	},
];

// The same rule as the database: only the host of a wiki on fandom.com.
const WIKI_HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.fandom\.com$/;

// The widest a portrait is drawn in the list of characters, and a picture in the list of pictures.
const PORTRAIT_SIZE = 64;
const PICTURE_SIZE = 160;

// A hint with both a picture and a portrait shows the picture in the game (buildHints.ts), so it opens on the picture.
const toDraft = (entry: AnimeHintEntry | undefined): HintDraft => ({
	text: entry?.text ?? '',
	search: entry?.search ?? '',
	kind: entry?.portrait && !entry.picture ? 'portrait' : 'picture',
	picture: entry?.picture ?? null,
	portrait: entry?.portrait ?? null,
});

const isDraftComplete = (draft: HintDraft): boolean => {
	const hasPicture = draft.kind === 'picture' ? draft.picture !== null : draft.portrait !== null;

	return draft.text.trim() !== '' && draft.search.trim() !== '' && hasPicture;
};

const toEntry = (draft: HintDraft): AnimeHintEntry => {
	const words = {
		text: draft.text.trim(),
		search: draft.search.trim(),
	};

	if (draft.kind === 'portrait' && draft.portrait) {
		return {
			...words,
			portrait: draft.portrait,
		};
	}

	return {
		...words,
		picture: draft.picture ?? undefined,
	};
};

// What to say instead of or above the pictures to choose from, or null when there is nothing to say.
const getPictureStatus = (hasWiki: boolean, hasSearch: boolean, found: string[] | null | undefined): string | null => {
	if (!hasWiki) {
		return 'Vul bovenaan de Fandom-wiki in: daar komen de plaatjes vandaan.';
	}

	if (!hasSearch) {
		return 'Vul de Engelse zoekwoorden in, dan zoekt de wiki plaatjes.';
	}

	if (found === undefined) {
		return 'Plaatjes zoeken op de wiki…';
	}

	if (found === null) {
		return 'De wiki gaf geen antwoord. Controleer de wifi en het adres van de wiki.';
	}

	if (found.length === 0) {
		return 'De wiki vond niets voor deze woorden. Probeer andere woorden, of kies een personage.';
	}

	return null;
};

// What was typed as the wiki, as the host the database takes: "https://OnePiece.fandom.com/wiki/Luffy" becomes
// "onepiece.fandom.com".
const toWikiHost = (text: string): string => {
	const address = text.trim().toLowerCase().replace(/^https?:\/\//, '');

	return address.split('/')[0] ?? '';
};

type PicturePickerProps = {
	// What to say above the pictures (searching, nothing found), or null.
	status: string | null;
	// The addresses of the pictures to choose from.
	items: string[];
	// The address of the chosen picture, or null.
	value: string | null;
	onValueChange: (url: string) => void;
};

// The pictures to choose a hint's picture from.
const PicturePicker = ({
	status,
	items,
	value,
	onValueChange,
}: PicturePickerProps) => (
	<>
		{status && <p className="body is-small hint-editor-status">{status}</p>}
		{items.length > 0 && (
			<div
				className="hint-editor-pictures"
				role="group"
				aria-label="Plaatjes"
			>
				{items.map((url, index) => (
					<Interactive
						key={url}
						ariaLabel={`Plaatje ${index + 1}`}
						ariaPressed={value === url}
						onClick={() => onValueChange(url)}
					>
						<Media
							src={url}
							alt=""
							size={PICTURE_SIZE}
							mode="fit"
						/>
					</Interactive>
				))}
			</div>
		)}
	</>
);

type PortraitPickerProps = {
	// The characters to choose from, each with its portrait.
	items: AnimeCharacter[];
	// The file of the chosen character's portrait, or null.
	value: string | null;
	onValueChange: (portrait: AnimeHintPortrait) => void;
};

// The anime's characters to choose a hint's portrait from.
const PortraitPicker = ({
	items,
	value,
	onValueChange,
}: PortraitPickerProps) => {
	if (items.length === 0) {
		return <p className="body is-small hint-editor-status">Van deze anime staan geen personages in de catalogus. Kies een plaatje.</p>;
	}

	return (
		<div
			className="hint-editor-portraits"
			role="group"
			aria-label="Personages"
		>
			{items.map((character) => (
				<Interactive
					key={character.file}
					ariaPressed={value === character.file}
					onClick={() => onValueChange({
						name: character.name,
						file: character.file,
					})}
				>
					<Media
						src={character.portraitUrl}
						alt=""
						ratio="1by1"
						size={PORTRAIT_SIZE}
					/>
					<span className="body is-small hint-editor-name">{character.name}</span>
				</Interactive>
			))}
		</div>
	);
};

const HintEditor = ({
	open,
	anime,
	entries,
	wiki,
	characters,
	imageBase,
	isSaving,
	onSave,
	onOpenChange,
}: HintEditorProps) => {
	const [drafts, setDrafts] = useState<HintDraft[]>(() => Array.from({ length: HINT_COUNT }, (_, index) => toDraft(entries?.[index])));
	const [chosenIndex, setChosenIndex] = useState(0);
	const [wikiText, setWikiText] = useState(wiki ?? '');
	const draft = drafts[chosenIndex] ?? toDraft(undefined);
	const wikiHost = toWikiHost(wikiText);
	const isWikiValid = wikiHost === '' || WIKI_HOST.test(wikiHost);
	const hasWiki = wikiHost !== '' && isWikiValid;
	const searchWords = draft.search.trim();
	const foundPictures = useWikiPictures(hasWiki ? wikiHost : null, draft.kind === 'picture' && searchWords !== '' ? searchWords : null);
	const pictureStatus = getPictureStatus(hasWiki, searchWords !== '', foundPictures);
	const foundUrls = foundPictures ?? [];
	// The picture saved before and the one chosen stay choices, first, also when the words changed or the wiki no longer
	// finds them. One the wiki finds keeps its place, so nothing moves when it is chosen.
	const keptPictures = [...new Set([entries?.[chosenIndex]?.picture, draft.picture])];
	const missingPictures = keptPictures.filter((url): url is string => typeof url === 'string' && !foundUrls.includes(url));
	const pictures = [...missingPictures, ...foundUrls];
	const canSave = drafts.every(isDraftComplete) && isWikiValid && !isSaving;
	const hintItems: SegmentedControlItem<string>[] = drafts.map((item, index) => ({
		value: String(index),
		label: isDraftComplete(item) ? `Hint ${index + 1} ✓` : `Hint ${index + 1}`,
	}));
	// A portrait stored before that is not among the anime's characters (taken from a film of the same series) stays a
	// choice, so saving never drops it.
	const storedPortraits = drafts.flatMap((item) => item.portrait ?? []);
	const extraPortraits = storedPortraits.filter((portrait) => !characters.some((character) => character.file === portrait.file));
	const portraits = [
		...characters,
		...extraPortraits.map((portrait) => ({
			...portrait,
			portraitUrl: `${imageBase}${portrait.file}`,
		})),
	];

	const updateDraft = (change: Partial<HintDraft>) => setDrafts(drafts.map((item, index) => (index === chosenIndex ? {
		...item,
		...change,
	} : item)));

	return (
		<Modal
			open={open}
			title={`Hints voor ${getDisplayTitle(anime)}`}
			text="Drie dingen die naar deze anime wijzen. De tekst staat op het scherm; met de Engelse woorden zoekt het spel plaatjes."
			size="wide"
			confirmLabel="Opslaan"
			isConfirmDisabled={!canSave}
			className="hint-editor"
			onConfirm={() => onSave(drafts.map(toEntry), wikiHost || null)}
			onOpenChange={onOpenChange}
		>
			<Field
				label="Fandom-wiki"
				description="Het adres van de wiki van deze anime, zoals onepiece.fandom.com. Daar haalt het spel de plaatjes vandaan."
				error={isWikiValid ? undefined : 'Dit is geen wiki op fandom.com.'}
				isInvalid={!isWikiValid}
			>
				<TextInput
					value={wikiText}
					placeholder="onepiece.fandom.com"
					onChange={(event) => setWikiText(event.target.value)}
				/>
			</Field>
			<SegmentedControl
				items={hintItems}
				value={String(chosenIndex)}
				ariaLabel="Welke hint"
				onValueChange={(value) => setChosenIndex(Number(value))}
			/>
			<Field
				label="Wat teken je?"
				description="In het Nederlands, zoals het op het scherm staat: “Een duivelsvrucht”."
			>
				<TextInput
					value={draft.text}
					onChange={(event) => updateDraft({ text: event.target.value })}
				/>
			</Field>
			<Field
				label="Zoekwoorden in het Engels"
				description="Hiermee zoekt het spel plaatjes op de wiki en bij Google: “A devil fruit”."
			>
				<TextInput
					value={draft.search}
					onChange={(event) => updateDraft({ search: event.target.value })}
				/>
			</Field>
			<Field label="Wat de tekenaar ziet">
				<SegmentedControl<HintPictureKind>
					items={PICTURE_KIND_ITEMS}
					value={draft.kind}
					ariaLabel="Plaatje of personage"
					onValueChange={(kind) => updateDraft({ kind })}
				/>
			</Field>
			{draft.kind === 'picture' && (
				<PicturePicker
					status={pictureStatus}
					items={pictures}
					value={draft.picture}
					onValueChange={(picture) => updateDraft({ picture })}
				/>
			)}
			{draft.kind === 'portrait' && (
				<PortraitPicker
					items={portraits}
					value={draft.portrait?.file ?? null}
					onValueChange={(portrait) => updateDraft({ portrait })}
				/>
			)}
		</Modal>
	);
};

export default HintEditor;
