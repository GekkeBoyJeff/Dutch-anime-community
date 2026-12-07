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

import { HINT_ICONS } from './hintIcons';
import type { HintIconName } from './hintIcons';
import { getDisplayTitle } from './loadAnimeCatalog';
import type { AnimeCharacter, CatalogAnime } from './loadAnimeCatalog';
import type { AnimeHintEntry, AnimeHintPortrait } from './loadAnimeHints';

// The dialog in which someone at the stand writes the three hints of one anime: per hint the Dutch text the screen
// shows, the English words the game searches pictures with, and a line drawing or one of the anime's characters; and
// the anime's Fandom wiki. It saves only when all three hints are complete. The parent mounts it again for every anime,
// so it starts from that anime's hints.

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

type HintDrawingKind = 'icon' | 'portrait';

// One hint while it is being written.
type HintDraft = {
	text: string;
	search: string;
	kind: HintDrawingKind;
	icon: string | null;
	portrait: AnimeHintPortrait | null;
};

const HINT_COUNT = 3;

const DRAWING_KIND_ITEMS: SegmentedControlItem<HintDrawingKind>[] = [
	{
		value: 'icon',
		label: 'Tekening',
	},
	{
		value: 'portrait',
		label: 'Personage',
	},
];

const ICON_NAMES = Object.keys(HINT_ICONS) as HintIconName[];

// The same rule as the database: only the host of a wiki on fandom.com.
const WIKI_HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.fandom\.com$/;

// The widest a portrait is drawn in the list of characters.
const PORTRAIT_SIZE = 64;

const toDraft = (entry: AnimeHintEntry | undefined): HintDraft => ({
	text: entry?.text ?? '',
	search: entry?.search ?? '',
	kind: entry?.portrait ? 'portrait' : 'icon',
	icon: entry?.icon ?? null,
	portrait: entry?.portrait ?? null,
});

const isDraftComplete = (draft: HintDraft): boolean => {
	const hasDrawing = draft.kind === 'icon' ? draft.icon !== null : draft.portrait !== null;

	return draft.text.trim() !== '' && draft.search.trim() !== '' && hasDrawing;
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
		icon: draft.icon ?? undefined,
	};
};

// What was typed as the wiki, as the host the database takes: "https://OnePiece.fandom.com/wiki/Luffy" becomes
// "onepiece.fandom.com".
const toWikiHost = (text: string): string => {
	const address = text.trim().toLowerCase().replace(/^https?:\/\//, '');

	return address.split('/')[0] ?? '';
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
				<SegmentedControl<HintDrawingKind>
					items={DRAWING_KIND_ITEMS}
					value={draft.kind}
					ariaLabel="Tekening of personage"
					onValueChange={(kind) => updateDraft({ kind })}
				/>
			</Field>
			{draft.kind === 'icon' && (
				<div
					className="hint-editor-icons"
					role="group"
					aria-label="Tekeningen"
				>
					{ICON_NAMES.map((name) => {
						const HintIcon = HINT_ICONS[name];

						return (
							<Interactive
								key={name}
								ariaLabel={name}
								ariaPressed={draft.icon === name}
								onClick={() => updateDraft({ icon: name })}
							>
								<HintIcon
									className="hint-editor-icon"
									aria-hidden
								/>
							</Interactive>
						);
					})}
				</div>
			)}
			{draft.kind === 'portrait' && portraits.length === 0 && (
				<p className="body is-small hint-editor-empty">Van deze anime staan geen personages in de catalogus. Kies een tekening.</p>
			)}
			{draft.kind === 'portrait' && portraits.length > 0 && (
				<div
					className="hint-editor-portraits"
					role="group"
					aria-label="Personages"
				>
					{portraits.map((portrait) => (
						<Interactive
							key={portrait.file}
							ariaPressed={draft.portrait?.file === portrait.file}
							onClick={() => updateDraft({
								portrait: {
									name: portrait.name,
									file: portrait.file,
								},
							})}
						>
							<Media
								src={portrait.portraitUrl}
								alt=""
								ratio="1by1"
								size={PORTRAIT_SIZE}
							/>
							<span className="body is-small hint-editor-name">{portrait.name}</span>
						</Interactive>
					))}
				</div>
			)}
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
		</Modal>
	);
};

export default HintEditor;
