'use client';

// AnimeHintsPage is where someone at the stand writes the hints of one anime of Anime Pictionary, at
// /dashboard/apps/pictionary/bibliotheek/anime/?id=<MAL id>: a full screen of its own (dashboardModules.ts) that the
// library opens. Beside the anime's cover, its place on AniList, its facts and how many hints it still needs before the
// stack deals it, it holds the hints as rows to fill in and order (HintFields), and under them how the drawer sees them
// in a round. "Opslaan" saves them and goes back to the library as it was, whose choices ride along in this page's
// address. Only whoever may change "Apps" writes hints.

import { useRouter, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';

import { useAnimeCatalogAndHints } from '@/data/pictionary/animeCatalog';
import type { AnimeCatalogAndHints, CatalogAnime } from '@/data/pictionary/animeCatalog';
import { useSaveAnimeHints } from '@/data/pictionary/animeHints';
import type { AnimeHint } from '@/data/pictionary/animeHints';
import { useWaitingPublicScreen } from '@/hooks/pictionary/useWaitingPublicScreen';
import { useDashboard } from '@/hooks/useDashboard';
import { hasEditAccess } from '@/lib/dashboardModules';
import { isDeckWorthy } from '@/lib/pictionary/animeDeck';
import { getGenreLabels } from '@/lib/pictionary/animeFilters';
import { buildLibraryUrl, PICTIONARY_URL } from '@/lib/pictionary/buildPictionaryUrls';
import { canDrawAnime } from '@/lib/pictionary/findAnimeHints';
import { isHintSavable, MAX_HINTS } from '@/lib/pictionary/hintShape';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Spinner from '@/materials/basics/Spinner/Spinner';
import Stack from '@/materials/basics/Stack/Stack';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
import HintCount from '@/materials/dashboard/pictionary/HintCount/HintCount';
import HintFields, { EMPTY_HINT_DRAFT, isHintDraftEmpty } from '@/materials/dashboard/pictionary/HintFields/HintFields';
import type { HintDraft } from '@/materials/dashboard/pictionary/HintFields/HintFields';
import HintRow from '@/materials/dashboard/pictionary/HintRow/HintRow';
import PictionaryBar from '@/materials/dashboard/pictionary/PictionaryBar/PictionaryBar';

// The anime whose hints the page writes.
type EditedAnime = {
	anime: CatalogAnime;
	// Its place among the best known on AniList, from 1: the catalog holds the anime by popularity.
	rank: number;
	// Its own hand-written hints as they are saved, none while it has none.
	hints: AnimeHint[];
};

// The way back in the bar: to the game, as in the library.
const BACK_TO_GAME: ButtonProps = {
	icon: 'arrow-left',
	ariaLabel: 'Terug naar het spel',
	url: PICTIONARY_URL,
};

// The widest the cover is drawn: beside the title on a phone and a tablet, over it on a computer.
const COVER_SIZE: MediaSize = {
	default: 88,
	tablet: 112,
	desktop: 340,
};

const RANK_FORMAT = new Intl.NumberFormat('nl-NL');

// The anime the address names (?id=), with its place and its own hints; null when the catalog holds no such anime or
// the library does not list it, because the stack would never deal it.
const findEditedAnime = ({ catalog, hintList }: AnimeCatalogAndHints, malId: number): EditedAnime | null => {
	const index = catalog.data.findIndex((anime) => anime.mal_id === malId);
	const anime = catalog.data[index];

	if (!anime || !isDeckWorthy(anime, new Date())) {
		return null;
	}

	return {
		anime,
		rank: index + 1,
		hints: hintList.hints[String(malId)] ?? [],
	};
};

// The rows the page opens with: the anime's own hints, then empty rows up to three.
const toHintDrafts = (hints: AnimeHint[]): HintDraft[] => {
	const emptyRows = Array.from({ length: Math.max(MAX_HINTS - hints.length, 0) }, () => EMPTY_HINT_DRAFT);

	return [...hints, ...emptyRows];
};

// The hint a row holds once it has a kind and something to draw, its words trimmed; null before that. The count and
// the preview show only such rows.
const toWrittenHint = (draft: HintDraft): AnimeHint | null => {
	const text = draft.text.trim();

	if (!draft.kind || text === '') {
		return null;
	}

	return {
		kind: draft.kind,
		text,
	};
};

// The hints a save holds: every row that is not empty, in its order. Null while a row lacks its kind or its words or
// breaks a rule of hintShape.ts (more than six words), and while every row is empty, as an anime keeps one hint at
// least.
const getSavableHints = (drafts: HintDraft[]): AnimeHint[] | null => {
	const hints: AnimeHint[] = [];

	for (const draft of drafts) {
		if (isHintDraftEmpty(draft)) {
			continue;
		}

		const hint = toWrittenHint(draft);

		if (!hint || !isHintSavable(hint)) {
			return null;
		}

		hints.push(hint);
	}

	return hints.length > 0 ? hints : null;
};

// What the page says under the count: how many hints the anime still needs before the stack deals it, that saving puts
// it in the stack, or that it is in the stack.
const getStackText = (writtenCount: number, savedCount: number): string => {
	const missingCount = MAX_HINTS - writtenCount;

	if (missingCount > 0) {
		return `Nog ${missingCount} ${missingCount === 1 ? 'hint' : 'hints'}, dan komt hij in de stapel.`;
	}

	return canDrawAnime(savedCount) ? 'Hij staat in de stapel.' : 'Sla op, dan komt hij in de stapel.';
};

// What the page says instead of the hints: without edit access to "Apps", when the anime did not load, or when the
// address names no anime of the library; null while it shows them or they still load.
const getEmptyState = (
	canEdit: boolean,
	hasFailed: boolean,
	isMissing: boolean,
	onRetry: () => void,
	libraryUrl: string,
): EmptyStateProps | null => {
	if (!canEdit) {
		return {
			title: 'Hints schrijven mag je hier niet',
			text: 'Alleen wie Apps mag aanpassen, schrijft de hints van een anime. De bibliotheek kun je wel bekijken.',
			icon: 'lock',
		};
	}

	if (hasFailed) {
		return {
			title: 'De animes laden niet',
			text: 'Controleer de wifi van de stand en probeer het opnieuw. Wat al geladen was, blijft bewaard.',
			icon: 'rotate',
			action: {
				value: 'Opnieuw',
				icon: 'rotate',
				onClick: onRetry,
			},
		};
	}

	if (isMissing) {
		return {
			title: 'Deze anime staat niet in de bibliotheek',
			text: 'Kies in de bibliotheek een anime om zijn hints te schrijven.',
			icon: 'search',
			action: {
				value: 'Naar de bibliotheek',
				url: libraryUrl,
			},
		};
	}

	return null;
};

type AnimeHintsAnimeProps = {
	// The anime whose hints are written.
	edited: EditedAnime;
	// How many of the rows hold a whole hint.
	writtenCount: number;
};

// The anime: its cover, its place on AniList, its title, facts and genres, and how many hints it has with what that
// means for the stack.
const AnimeHintsAnime = ({
	edited,
	writtenCount,
}: AnimeHintsAnimeProps) => (
	<div className="anime-hints-anime">
		{edited.anime.picture && (
			<Media
				src={edited.anime.picture}
				alt=""
				ratio="2by3"
				size={COVER_SIZE}
			/>
		)}
		<div className="anime-hints-facts">
			<p className="body is-caption anime-hints-rank">{`#${RANK_FORMAT.format(edited.rank)} op AniList`}</p>
			<Title
				text={getDisplayTitle(edited.anime)}
				size={3}
				element="h1"
			/>
			<p className="body is-small anime-hints-meta">{getAnimeFacts(edited.anime)}</p>
			<div className="anime-hints-genres">
				{getGenreLabels(edited.anime).map((genre) => (
					<Tag
						key={genre}
						value={genre}
						isPill
					/>
				))}
			</div>
		</div>
		<div className="anime-hints-stack">
			<HintCount value={writtenCount} />
			<p className="body is-small anime-hints-stack-text">{getStackText(writtenCount, edited.hints.length)}</p>
		</div>
	</div>
);

type AnimeHintsCardProps = {
	// The card's heading.
	title: string;
	// The grey words on the right of the heading.
	note: string;
	// What the card holds.
	children: ReactNode;
};

// A card of the page: its heading with a grey note on the right, and what it holds.
const AnimeHintsCard = ({
	title,
	note,
	children,
}: AnimeHintsCardProps) => (
	<Card ariaLabel={title}>
		<div className="anime-hints-card-head">
			<Title
				text={title}
				size="card"
				element="h2"
			/>
			<p className="body is-small anime-hints-card-note">{note}</p>
		</div>
		{children}
	</Card>
);

type AnimeHintsPreviewProps = {
	// The rows as they are filled in now.
	items: HintDraft[];
};

// The hints as the drawer sees them in a round: the first open, the others closed until they are tapped. A row without
// a kind or words stays closed.
const AnimeHintsPreview = ({ items }: AnimeHintsPreviewProps) => {
	// The places of the rows opened here: the first, and each row tapped since.
	const [openPlaces, setOpenPlaces] = useState([0]);

	return (
		<ol className="anime-hints-preview">
			{items.map((item, index) => (
				<li
					// Rows have no id of their own; the preview follows their places, as the fields do.
					key={index}
				>
					<HintRow
						hint={openPlaces.includes(index) ? toWrittenHint(item) : null}
						number={index + 1}
						onOpen={() => setOpenPlaces([...openPlaces, index])}
					/>
				</li>
			))}
		</ol>
	);
};

const AnimeHintsPage = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { modules } = useDashboard();
	const catalogAndHints = useAnimeCatalogAndHints();
	const loaded = catalogAndHints.data;
	const saveHints = useSaveAnimeHints();
	const screen = useWaitingPublicScreen();
	// The rows as they are typed, or none while they are as saved.
	const [draft, setDraft] = useState<HintDraft[]>();
	// Showing the page protects nothing; the database refuses a save from anyone without edit access to "Apps".
	const canEdit = hasEditAccess(modules, 'apps');
	const malId = Number(searchParams.get('id'));
	const libraryUrl = buildLibraryUrl(searchParams);
	const edited = useMemo(() => (loaded ? findEditedAnime(loaded, malId) : null), [loaded, malId]);
	const hasFailed = catalogAndHints.status === 'error' && !loaded;
	const emptyState = getEmptyState(canEdit, hasFailed, Boolean(loaded) && !edited, catalogAndHints.refetch, libraryUrl);
	const drafts = draft ?? toHintDrafts(edited?.hints ?? []);
	const savableHints = getSavableHints(drafts);
	const writtenCount = drafts.filter((item) => toWrittenHint(item) !== null).length;

	const handleSave = () => {
		if (!edited || !savableHints) {
			return;
		}

		saveHints.mutate({
			anime: edited.anime,
			hints: savableHints,
		}, { onSuccess: () => router.push(libraryUrl) });
	};

	return (
		<div className="pictionary-frame anime-hints">
			<div className="pictionary-frame-sheet">
				<PictionaryBar
					action={BACK_TO_GAME}
					screenStatus={screen.status}
					onScreenOpen={screen.onOpen}
				/>
				<main className="anime-hints-main">
					<div className="anime-hints-head">
						<Button
							variant="secondary"
							icon="arrow-left"
							ariaLabel="Terug naar de bibliotheek"
							url={libraryUrl}
						/>
						<p className="body anime-hints-place">Bibliotheek</p>
						{!emptyState && edited && (
							<div className="anime-hints-actions">
								<Button
									variant="outline"
									size="small"
									value="Annuleren"
									url={libraryUrl}
								/>
								<Button
									size="small"
									value="Opslaan"
									disabled={!draft || !savableHints}
									isPending={saveHints.isPending}
									onClick={handleSave}
								/>
							</div>
						)}
					</div>
					{emptyState && <EmptyState {...emptyState} />}
					{!emptyState && !edited && <Spinner ariaLabel="De hints laden" />}
					{!emptyState && edited && (
						<Columns>
							<Column
								span={{
									default: 12,
									desktop: 3,
								}}
							>
								<AnimeHintsAnime
									edited={edited}
									writtenCount={writtenCount}
								/>
							</Column>
							<Column
								span={{
									default: 12,
									desktop: 9,
								}}
							>
								<Stack>
									<AnimeHintsCard
										title="Hints"
										note="Sleep om de volgorde te veranderen"
									>
										<HintFields
											items={drafts}
											onItemsChange={setDraft}
										/>
									</AnimeHintsCard>
									<AnimeHintsCard
										title="Zo ziet de tekenaar het"
										note="In een ronde"
									>
										<AnimeHintsPreview items={drafts} />
									</AnimeHintsCard>
								</Stack>
							</Column>
						</Columns>
					)}
				</main>
			</div>
		</div>
	);
};

export default AnimeHintsPage;
