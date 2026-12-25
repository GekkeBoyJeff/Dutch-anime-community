import type { CSSProperties } from 'react';

import Button from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import type { IconMarkTone } from '@/materials/basics/IconMark/IconMark';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import Card from '@/materials/components/Card/Card';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import Field from '@/materials/forms/Field/Field';
import DrawingView from '@/modules/pictionary/components/DrawingView/DrawingView';
import RoundStamp from '@/modules/pictionary/components/RoundStamp/RoundStamp';
import type { AnimeCatalog, CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHint } from '@/modules/pictionary/data/animeHints';
import type { EndedRound } from '@/modules/pictionary/data/todayRounds';
import { HINT_KINDS } from '@/modules/pictionary/lib/hintShape';
import type { PictionaryDrawing } from '@/modules/pictionary/lib/renderDrawing';
import { formatRoundTime, getRoundDay } from '@/modules/pictionary/lib/savedRound';
import AnimePicker from '@/modules/pictionary/pages/PictionaryPage/AnimePicker/AnimePicker';

// How many of today's rounds on this device were guessed and how many were played, this one included.
export type TodayRoundCount = {
	guessed: number;
	played: number;
};

export type RoundResultProps = {
	// How the round ended: its number ("Ronde 12"), the anime and its cover for a round drawn on paper, the hints drawn
	// (none leaves the hint out of the facts), how fast it was guessed and how long it was drawn ("Tijd op" when the time
	// ran out first).
	round: EndedRound;
	// The event in DAC's stamp, or null for none.
	eventName: string | null;
	// The hints of the anime, each a kind and its words.
	hints: AnimeHint[];
	// How many of today's rounds on this device were guessed and played, this one included: "26 van 34".
	todayCount: TodayRoundCount;
	// Whether the "Publieksscherm" shows the answer now; the text under the outcome then says so.
	isOnPublicScreen: boolean;
	// The drawing made on this screen; null when it was drawn on paper, and the cover shows instead.
	drawing: PictionaryDrawing | null;
	// Saves the drawing as a picture ("Tekening bewaren"), which only a round with a drawing offers.
	onSave: () => void;
	// Back to the stack ("Terug naar het overzicht").
	onOverview: () => void;
	// Opens the next card at once ("Volgende ronde").
	onNext: () => void;
	// Every anime, to name the one drawn in a round without a card; null while they load.
	catalog: AnimeCatalog | null;
	// Called with the anime the player names for a round without a card ("Welke anime was het?"). Defaults to none: no
	// field.
	onAnimeName?: (anime: CatalogAnime) => void;
};

// The widest the cover is drawn: as high as up to half the screen, and on a desktop at most as wide as a drawing.
const COVER_SIZE: MediaSize = {
	default: 320,
	tablet: 480,
	desktop: 460,
};

// One fact under the outcome: an icon in a coloured circle (green for a guess, orange for a round nobody guessed,
// yellow for the rest), its value and what it is.
type RoundFact = {
	icon: IconName;
	tone: IconMarkTone;
	value: string;
	label: string;
};

// What the drawer reads under "Geraden!" or "Niet geraden", and, while it does, that the "Publieksscherm" shows the
// answer.
const getOutcomeText = (guessedAfterSeconds: number | null, isOnPublicScreen: boolean): string => {
	const outcome = guessedAfterSeconds === null
		? 'Niemand had hem op tijd.'
		: `Het publiek had hem in ${formatRoundTime(guessedAfterSeconds)}.`;

	if (!isOnPublicScreen) {
		return outcome;
	}

	return `${outcome} Het publieksscherm laat nu het antwoord zien.`;
};

// The hint the player chose to draw, by its number and its kind; none when no hint was drawn.
const getHintFact = (hints: AnimeHint[], drawnHints: number[]): RoundFact | null => {
	const firstIndex = drawnHints[0];
	const firstHint = firstIndex === undefined ? undefined : hints[firstIndex];

	if (firstIndex === undefined || !firstHint) {
		return null;
	}

	return {
		icon: HINT_KINDS[firstHint.kind].icon,
		tone: 'yellow',
		value: `Hint ${firstIndex + 1}`,
		label: HINT_KINDS[firstHint.kind].label,
	};
};

type RoundResultPaperProps = {
	// How the round ended: its cover, or none for an empty frame, and its day in DAC's stamp.
	round: EndedRound;
	// The event in that stamp, or null for none.
	eventName: string | null;
	// The drawing made on this screen, or null for the cover.
	drawing: PictionaryDrawing | null;
};

// The drawing on its white sheet, or the cover, as large as its shape fits in the room there is, with DAC's stamp in its
// corner. The sheet is drawn here, not as a Card: the drawing fills the sheet's height, and in a Card's flex boxes it
// would make the card as tall as the drawing's own height, past the sheet and behind the stamp.
const RoundResultPaper = ({
	round,
	eventName,
	drawing,
}: RoundResultPaperProps) => {
	// The room takes the shape of the drawing (the cover's is the stylesheet's own), and the stylesheet makes the paper as
	// large as that shape fits in it.
	const roomStyle = drawing ? { '--round-result-ratio': 1 / drawing.aspect } as CSSProperties : undefined;

	return (
		<div
			className="round-result-room"
			style={roomStyle}
		>
			<div className="round-result-paper">
				{drawing && (
					<div className="round-result-drawing">
						<DrawingView drawing={drawing} />
					</div>
				)}
				{!drawing && round.picture && (
					<Media
						src={round.picture}
						ratio="2by3"
						size={COVER_SIZE}
					/>
				)}
				{!drawing && !round.picture && (
					<PhotoPlaceholder
						ratio="2by3"
						size={COVER_SIZE}
					/>
				)}
				<RoundStamp
					eventName={eventName}
					day={getRoundDay(round)}
					size="s"
				/>
			</div>
		</div>
	);
};

type RoundResultFactsProps = {
	// The facts, in the order they are read.
	items: RoundFact[];
};

// The facts in a row, or on a phone as a list on a card.
const RoundResultFacts = ({ items }: RoundResultFactsProps) => (
	<Card>
		<ul className="round-result-facts">
			{items.map((fact) => (
				<li
					key={fact.label}
					className="round-result-fact"
				>
					<IconMark
						icon={fact.icon}
						size="s"
						tone={fact.tone}
					/>
					<span className="round-result-fact-text">
						<Title
							text={fact.value}
							size="card"
							element="span"
						/>
						<span className="body is-caption round-result-fact-label">{fact.label}</span>
					</span>
				</li>
			))}
		</ul>
	</Card>
);

/**
 * RoundResult is how a round of Anime Pictionary ended, on the drawer's screen: the drawing with DAC's stamp in it (for
 * a round drawn on paper, the anime's cover), the round's number and anime (for a round without a card not named yet,
 * with the field to name it), whether it was guessed, and its facts (the time, the hint drawn and today's guessed
 * rounds), with the way to the next round.
 */
const RoundResult = ({
	round,
	eventName,
	hints,
	todayCount,
	isOnPublicScreen,
	drawing,
	onSave,
	onOverview,
	onNext,
	catalog,
	onAnimeName,
}: RoundResultProps) => {
	const isGuessed = round.guessedAfterSeconds !== null;
	const hintFact = getHintFact(hints, round.drawnHints);
	const facts: RoundFact[] = [
		{
			icon: isGuessed ? 'check' : 'timer',
			tone: isGuessed ? 'green' : 'orange',
			value: formatRoundTime(round.drawnSeconds),
			label: round.isTimeUp ? 'Tijd op' : 'Tijd',
		},
		...(hintFact ? [hintFact] : []),
		{
			icon: 'stack',
			tone: 'yellow',
			value: `${todayCount.guessed} van ${todayCount.played}`,
			label: 'Vandaag geraden',
		},
	];

	return (
		<div className="round-result">
			<div className="round-result-answer">
				<RoundResultPaper
					round={round}
					eventName={eventName}
					drawing={drawing}
				/>
				<Title
					text={`Ronde ${round.number} · ${round.title}`}
					size="caption-caps"
					className="round-result-round"
				/>
				{onAnimeName && (
					<Field label="Welke anime was het?">
						<AnimePicker
							catalog={catalog}
							value={null}
							onValueChange={(anime) => anime && onAnimeName(anime)}
						/>
					</Field>
				)}
				<Title
					value={isGuessed ? 'Geraden!' : 'Niet geraden'}
					size={2}
					element="h1"
					className="round-result-outcome"
				/>
				<p className="body round-result-text is-hidden">{getOutcomeText(round.guessedAfterSeconds, isOnPublicScreen)}</p>
				<RoundResultFacts items={facts} />
			</div>
			<div className="round-result-actions">
				{drawing && (
					<Button
						variant="outline"
						value="Tekening bewaren"
						icon="download"
						iconPosition="start"
						className="round-result-save"
						onClick={onSave}
					/>
				)}
				<Button
					variant="outline"
					value="Terug naar het overzicht"
					className="round-result-overview is-hidden"
					onClick={onOverview}
				/>
				<Button
					value="Volgende ronde"
					icon="arrow-right"
					onClick={onNext}
				/>
			</div>
		</div>
	);
};

export default RoundResult;
