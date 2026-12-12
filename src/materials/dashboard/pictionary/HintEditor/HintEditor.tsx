// HintEditor is the dialog in which someone at the stand writes the hints of one anime: the anime's Fandom wiki, if it
// has one, and per hint the Dutch text the screen shows, the English words the wiki is searched with, and a picture: one
// of the hint's pictures found on Danbooru, one the wiki finds, one found elsewhere (Google, AniList, MyAnimeList) and
// uploaded, or one of the anime's characters. It saves only when all three hints are complete. The parent mounts it
// again for every anime, so it starts from that anime's hints.

import { useState } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import type { AnimeHintEntry, AnimeHintPortrait } from '@/data/pictionary/animeHints';
import { wikiPicturesQuery } from '@/data/pictionary/wikiPictures';
import { useWikiPictures } from '@/hooks/pictionary/useWikiPictures';
import { HINT_COUNT } from '@/lib/pictionary/buildHints';
import { getImageSearchUrl } from '@/lib/pictionary/getImageSearchUrl';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import type { AnimeCharacter } from '@/lib/pictionary/readAnimeCatalog';
import Actions from '@/materials/basics/Actions/Actions';
import type { Action } from '@/materials/basics/Actions/Actions';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import Modal from '@/materials/components/Modal/Modal';
import SegmentedControl from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import type { SegmentedControlItem } from '@/materials/dashboard/SegmentedControl/SegmentedControl';
import Field from '@/materials/forms/Field/Field';
import FileUpload from '@/materials/forms/FileUpload/FileUpload';
import TextInput from '@/materials/forms/TextInput/TextInput';

export type HintEditorProps = {
	// Whether the dialog is open.
	open: boolean;
	// The anime whose hints are written.
	anime: CatalogAnime;
	// The anime's own hints, or null when it has none yet.
	entries: AnimeHintEntry[] | null;
	// The wiki to start from: the anime's own, or the one it shares with a first season; null when there is none.
	wiki: string | null;
	// The anime's characters, to draw one of them as a hint.
	characters: AnimeCharacter[];
	// The characters file's image folder, to show a portrait stored before that is not among `characters`.
	imageBase: string;
	// Whether a save is under way: "Opslaan" shows a spinner meanwhile.
	isPending: boolean;
	// Saves the three hints, the wiki's host (or null without a wiki), and the pictures picked on this device by the
	// preview address a hint holds until they are uploaded.
	onConfirm: (entries: AnimeHintEntry[], wikiHost: string | null, pickedPictures: Map<string, File>) => void;
	// Called when it closes.
	onClose: () => void;
};

// What the drawer sees with a hint: a picture (from Danbooru, from the wiki or uploaded), or a character's portrait.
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

// The largest picture someone can pick; it is made small before it uploads.
const MAX_PICTURE_BYTES = 5 * 1024 * 1024;

// Where to look for a picture outside the wiki: the anime on AniList (by its title) and on MyAnimeList (by its id).
const ANILIST_SEARCH_URL = 'https://anilist.co/search/anime?search=';
const MYANIMELIST_ANIME_URL = 'https://myanimelist.net/anime/';

// A hint with both a picture and a portrait shows the picture in the game (buildHints.ts), so it opens on the picture.
const toDraft = (entry: AnimeHintEntry | undefined): HintDraft => ({
	text: entry?.text ?? '',
	search: entry?.search ?? '',
	kind: entry?.portrait && !entry.picture ? 'portrait' : 'picture',
	picture: entry?.picture ?? null,
	portrait: entry?.portrait ?? null,
});

// The hint's pictures found on Danbooru belong to the words they were found with: they stay while the English words are
// the saved ones, and are not edited here.
const getStoredPictures = (draft: HintDraft, savedEntry: AnimeHintEntry | undefined): string[] | undefined => (
	draft.search.trim() === savedEntry?.search ? savedEntry.pictures : undefined
);

const isDraftComplete = (draft: HintDraft): boolean => {
	const hasPicture = draft.kind === 'picture' ? draft.picture !== null : draft.portrait !== null;

	return draft.text.trim() !== '' && draft.search.trim() !== '' && hasPicture;
};

// A hint drawn from a portrait keeps its pictures found on Danbooru, so "Plaatje" offers them again later.
const toEntry = (draft: HintDraft, savedEntry: AnimeHintEntry | undefined): AnimeHintEntry => {
	const entry = {
		text: draft.text.trim(),
		search: draft.search.trim(),
		pictures: getStoredPictures(draft, savedEntry),
	};

	if (draft.kind === 'portrait' && draft.portrait) {
		return {
			...entry,
			portrait: draft.portrait,
		};
	}

	return {
		...entry,
		picture: draft.picture ?? undefined,
	};
};

// What to say instead of or above the pictures to choose from, or null when there is nothing to say.
const getPictureStatus = (hasWiki: boolean, hasSearch: boolean, found: string[] | null | undefined): string | null => {
	if (!hasWiki) {
		return 'Zonder wiki zoekt het spel geen plaatjes: zoek er hieronder een en upload hem, of kies een personage.';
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

// The pictures to choose from: the hint's pictures found on Danbooru, then the ones the wiki finds. The picture saved
// before and the one chosen stay choices, first, also when the words changed or the wiki no longer finds them. One from
// Danbooru or the wiki keeps its place, so nothing moves when it is chosen.
const getPictureChoices = (
	savedPicture: string | undefined,
	chosenPicture: string | null,
	storedUrls: string[],
	foundUrls: string[],
): string[] => {
	const listedPictures = [...storedUrls, ...foundUrls];
	const keptPictures = [...new Set([savedPicture, chosenPicture])];
	const missingPictures = keptPictures.filter((url): url is string => typeof url === 'string' && !listedPictures.includes(url));

	return [...missingPictures, ...listedPictures];
};

// The characters to choose a portrait from. A portrait stored before that is not among the anime's characters (taken
// from a film of the same series) stays a choice, so saving never drops it.
const getPortraitChoices = (characters: AnimeCharacter[], drafts: HintDraft[], imageBase: string): AnimeCharacter[] => {
	const storedPortraits = drafts.flatMap((item) => item.portrait ?? []);
	const extraPortraits = storedPortraits.filter((portrait) => !characters.some((character) => character.file === portrait.file));

	return [
		...characters,
		...extraPortraits.map((portrait) => ({
			...portrait,
			portraitUrl: `${imageBase}${portrait.file}`,
		})),
	];
};

// The three hints to switch between, a complete one with a check.
const buildHintItems = (drafts: HintDraft[]): SegmentedControlItem<string>[] => drafts.map((item, index) => ({
	value: String(index),
	label: isDraftComplete(item) ? `Hint ${index + 1} ✓` : `Hint ${index + 1}`,
}));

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
	// Called with the address of the picture someone picks.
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

type PictureFinderProps = {
	// The anime to look for: its title in the searches, its MAL id for MyAnimeList.
	anime: CatalogAnime;
	// The hint's English words, for the search on Google.
	search: string;
	// Called with the picture someone picked.
	onPick: (file: File) => void;
};

// Finding a picture outside the wiki: searches that open in a new tab, and the place to add what was found. The picture
// is made small and uploaded when the hints are saved.
const PictureFinder = ({
	anime,
	search,
	onPick,
}: PictureFinderProps) => {
	const actions: Action[] = [
		{
			value: 'Google Afbeeldingen',
			url: getImageSearchUrl(anime, search),
			target: '_blank',
			icon: 'arrow-up-right',
		},
		{
			value: 'AniList',
			url: `${ANILIST_SEARCH_URL}${encodeURIComponent(getDisplayTitle(anime))}`,
			target: '_blank',
			icon: 'arrow-up-right',
		},
		{
			value: 'MyAnimeList',
			url: `${MYANIMELIST_ANIME_URL}${anime.mal_id}`,
			target: '_blank',
			icon: 'arrow-up-right',
		},
	];

	return (
		<div className="hint-editor-finder">
			<p className="body is-small hint-editor-status">Niet het goede plaatje? Zoek er een en voeg hem hier toe.</p>
			<Actions
				actions={actions}
				defaultVariant="outline"
			/>
			<FileUpload
				label="Sleep een plaatje hierheen"
				buttonLabel="Kies een plaatje"
				accept="image/jpeg,image/png,image/webp"
				maxSize={MAX_PICTURE_BYTES}
				description="JPG, PNG of WebP, tot 5 MB. Bij opslaan wordt het verkleind en geüpload."
				onFiles={(files) => {
					if (files[0]) {
						onPick(files[0]);
					}
				}}
			/>
		</div>
	);
};

type PortraitPickerProps = {
	// The characters to choose from, each with its portrait.
	items: AnimeCharacter[];
	// The file of the chosen character's portrait, or null.
	value: string | null;
	// Called with the portrait of the character someone picks.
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
	isPending,
	onConfirm,
	onClose,
}: HintEditorProps) => {
	const [drafts, setDrafts] = useState<HintDraft[]>(() => Array.from({ length: HINT_COUNT }, (_, index) => toDraft(entries?.[index])));
	const [chosenIndex, setChosenIndex] = useState(0);
	const [wikiText, setWikiText] = useState(wiki ?? '');
	// The pictures picked on this device, by the preview address the hint holds until the save uploads them.
	const [pickedPictures, setPickedPictures] = useState<Map<string, File>>(() => new Map());
	const draft = drafts[chosenIndex] ?? toDraft(undefined);
	const savedEntry = entries?.[chosenIndex];
	const wikiHost = toWikiHost(wikiText);
	const isWikiValid = wikiHost === '' || WIKI_HOST.test(wikiHost);
	const hasWiki = wikiHost !== '' && isWikiValid;
	const searchWords = draft.search.trim();
	const pictureSearch = draft.kind === 'picture' && searchWords !== '' ? searchWords : null;
	const foundPictures = useWikiPictures(wikiPicturesQuery, hasWiki ? wikiHost : null, pictureSearch);
	const pictureStatus = getPictureStatus(hasWiki, searchWords !== '', foundPictures);
	const pictures = getPictureChoices(savedEntry?.picture, draft.picture, getStoredPictures(draft, savedEntry) ?? [], foundPictures ?? []);
	const canSave = drafts.every(isDraftComplete) && isWikiValid;
	const portraits = getPortraitChoices(characters, drafts, imageBase);

	const updateDraft = (change: Partial<HintDraft>) => setDrafts(drafts.map((item, index) => (index === chosenIndex ? {
		...item,
		...change,
	} : item)));

	// A picked picture shows at once from the device, under a preview address; the save uploads it.
	const handlePicturePick = (file: File) => {
		const previewUrl = URL.createObjectURL(file);

		setPickedPictures(new Map(pickedPictures).set(previewUrl, file));
		updateDraft({ picture: previewUrl });
	};

	return (
		<Modal
			open={open}
			title={`Hints voor ${getDisplayTitle(anime)}`}
			text="Drie dingen die naar deze anime wijzen. De tekst staat op het scherm; met de Engelse woorden zoekt het spel plaatjes."
			size="wide"
			confirmLabel="Opslaan"
			isConfirmDisabled={!canSave}
			isConfirmPending={isPending}
			className="hint-editor"
			onConfirm={() => onConfirm(drafts.map((item, index) => toEntry(item, entries?.[index])), wikiHost || null, pickedPictures)}
			onClose={onClose}
		>
			<Field
				label="Fandom-wiki"
				description="Niet verplicht. Het adres van de wiki van deze anime, zoals onepiece.fandom.com: daar zoekt het spel plaatjes voor de hints."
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
				items={buildHintItems(drafts)}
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
				<>
					<PicturePicker
						status={pictureStatus}
						items={pictures}
						value={draft.picture}
						onValueChange={(picture) => updateDraft({ picture })}
					/>
					<PictureFinder
						anime={anime}
						search={searchWords}
						onPick={handlePicturePick}
					/>
				</>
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
