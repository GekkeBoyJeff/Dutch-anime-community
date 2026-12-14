// RoundResult is the end of a round, for everyone to see: the drawing (when it was drawn on this screen, to keep as a
// picture) or the anime's cover, as large as the screen allows, with Amelia waving; whether it was guessed and how fast,
// which anime it was (for a round without a card not named yet, a field to name it), the hints with the drawn ones
// marked, and DAC's stamp with the event and the day. Then the next player.

import type { CSSProperties } from 'react';

import type { AnimeCatalog, CatalogAnime } from '@/data/pictionary/animeCatalog';
import type { AnimeHint } from '@/data/pictionary/animeHints';
import { classNames } from '@/lib/classNames';
import { formatRoundOutcome, getRoundOutcomeTone } from '@/lib/pictionary/formatRoundOutcome';
import type { RoundAnswer } from '@/lib/pictionary/formatRoundOutcome';
import { HINT_KINDS } from '@/lib/pictionary/hintShape';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { OWN_IDEA_TITLE } from '@/lib/pictionary/savedRound';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import AnimePicker from '@/materials/dashboard/pictionary/AnimePicker/AnimePicker';
import DrawingView from '@/materials/dashboard/pictionary/DrawingView/DrawingView';
import RoundStamp from '@/materials/dashboard/pictionary/RoundStamp/RoundStamp';
import Field from '@/materials/forms/Field/Field';

export type RoundResultProps = {
	// The anime that was drawn; null for a round without a card whose anime the player has not named, which the result
	// then asks for.
	anime: CatalogAnime | null;
	// Every anime, to name the one drawn in a round without a card; null while they load.
	catalog: AnimeCatalog | null;
	// The hints, each a kind and its words; none in a round without a card.
	hints: AnimeHint[];
	// The places of the hints that were drawn.
	drawnHints: number[];
	// How the round ended: how fast it was guessed, and the event and the day in DAC's stamp.
	answer: RoundAnswer;
	// The drawing made on this screen, shown instead of the cover; null when the player drew on paper.
	drawing: PictionaryDrawing | null;
	// Saves the drawing as a picture ("Tekening bewaren").
	onSave: () => void;
	// Back to the stack for the next player.
	onNext: () => void;
	// Called with the anime the player names for a round without a card.
	onAnimeChange: (anime: CatalogAnime) => void;
};

// The widest the cover and Amelia are drawn.
const COVER_SIZE: MediaSize = {
	default: 360,
	tablet: 480,
	desktop: 560,
};
const AMELIA_SIZE: MediaSize = {
	default: 96,
	tablet: 160,
	desktop: 190,
};

type RoundResultFrameProps = {
	// The anime that was drawn, for its cover, or null when it is not named.
	anime: CatalogAnime | null;
	// The drawing made on this screen, shown instead of the cover; null when the player drew on paper.
	drawing: PictionaryDrawing | null;
};

// The drawing or the cover, as large as its shape fits in the room there is, with Amelia waving beside it.
const RoundResultFrame = ({
	anime,
	drawing,
}: RoundResultFrameProps) => {
	// The frame takes the shape of the drawing (the cover's is the stylesheet's own), and the stylesheet makes it as
	// large as that shape fits in the room there is.
	const frameStyle = drawing ? { '--round-result-ratio': 1 / drawing.aspect } as CSSProperties : undefined;

	return (
		<div
			className="round-result-frame"
			style={frameStyle}
		>
			{drawing && (
				<div className="round-result-drawing">
					<DrawingView drawing={drawing} />
				</div>
			)}
			{!drawing && anime?.picture && (
				<Media
					src={anime.picture}
					alt=""
					ratio="2by3"
					size={COVER_SIZE}
					className="round-result-picture"
				/>
			)}
			{!drawing && !anime?.picture && (
				<PhotoPlaceholder
					ratio="2by3"
					size={COVER_SIZE}
					className="round-result-picture"
				/>
			)}
			<Media
				variant="plain"
				src="/media/amelia-zwaait.webp"
				alt=""
				size={AMELIA_SIZE}
				ratio="1by1"
				className="round-result-amelia"
			/>
		</div>
	);
};

type RoundResultHintsProps = {
	// The hints, each a kind and its words.
	hints: AnimeHint[];
	// The places of the hints that were drawn.
	drawnHints: number[];
};

// The anime's hints in a row, the drawn ones green with a check.
const RoundResultHints = ({
	hints,
	drawnHints,
}: RoundResultHintsProps) => (
	<ul className="round-result-hints">
		{hints.map((hint, index) => {
			const isDrawn = drawnHints.includes(index);

			return (
				<li
					key={hint.text}
					className={classNames('round-result-hint', isDrawn && 'is-drawn')}
				>
					<span className="round-result-number">{isDrawn ? <Icon name="check" /> : index + 1}</span>
					<Icon name={HINT_KINDS[hint.kind].icon} />
					{hint.text}
				</li>
			);
		})}
	</ul>
);

const RoundResult = ({
	anime,
	catalog,
	hints,
	drawnHints,
	answer,
	drawing,
	onSave,
	onNext,
	onAnimeChange,
}: RoundResultProps) => (
	<div className="round-result">
		<Columns>
			<Column
				span={{
					default: 12,
					desktop: 6,
				}}
				className="round-result-cover"
			>
				<RoundResultFrame
					anime={anime}
					drawing={drawing}
				/>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 6,
				}}
				className="round-result-text"
			>
				<Tag
					value={formatRoundOutcome(answer.guessedAfterSeconds)}
					tone={getRoundOutcomeTone(answer.guessedAfterSeconds)}
					isPill
				/>
				{anime ? (
					<div className="round-result-anime">
						<Title
							text={getDisplayTitle(anime)}
							size={1}
						/>
						<p className="body round-result-facts">{getAnimeFacts(anime)}</p>
					</div>
				) : (
					<div className="round-result-anime">
						<Title
							value={OWN_IDEA_TITLE}
							size={1}
						/>
						<Field label="Welke anime was het?">
							<AnimePicker
								catalog={catalog}
								value={null}
								onValueChange={(namedAnime) => namedAnime && onAnimeChange(namedAnime)}
							/>
						</Field>
					</div>
				)}
				<RoundResultHints
					hints={hints}
					drawnHints={drawnHints}
				/>
				<div className="round-result-actions">
					<Button
						value="Volgende speler"
						icon="arrow-right"
						iconPosition="start"
						className="round-result-next"
						onClick={onNext}
					/>
					{drawing && (
						<Button
							variant="outline"
							value="Tekening bewaren"
							icon="download"
							iconPosition="start"
							className="round-result-save is-hidden"
							onClick={onSave}
						/>
					)}
					{drawing && (
						<Button
							variant="outline"
							icon="download"
							ariaLabel="Tekening bewaren"
							className="round-result-save-icon is-hidden"
							onClick={onSave}
						/>
					)}
				</div>
				<RoundStamp
					eventName={answer.eventName}
					day={answer.day}
					size="s"
				/>
			</Column>
		</Columns>
	</div>
);

export default RoundResult;
