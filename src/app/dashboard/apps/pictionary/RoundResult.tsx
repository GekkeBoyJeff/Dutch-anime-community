import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

import type { PictionaryHint } from './buildHints';
import DrawingView from './DrawingView';
import { getAnimeFacts, getDisplayTitle } from './loadAnimeCatalog';
import type { CatalogAnime } from './loadAnimeCatalog';
import type { PictionaryDrawing } from './renderDrawing';
import { formatRoundTime } from './savedRound';

// The end of a round, for everyone to see: whether it was guessed and how fast, which anime it was with its cover (or
// the drawing, when it was drawn on this screen, to keep as a picture) and Amelia waving, the hints with the drawn ones
// marked, and DAC's stamp with the event and the day. Then the next player.

export type RoundResultProps = {
	anime: CatalogAnime;
	// The hints, each with a picture.
	hints: PictionaryHint[];
	// The places of the hints that were drawn.
	drawnHints: number[];
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The event in DAC's stamp, or null for none.
	eventName: string | null;
	// The day of the round, as it shows in the stamp: "Zaterdag 21 november 2026".
	day: string;
	// The drawing made on this screen, shown instead of the cover; null when the player drew on paper.
	drawing: PictionaryDrawing | null;
	// Saves the drawing as a picture ("Tekening bewaren").
	onSave: () => void;
	// Back to the stack for the next player.
	onNext: () => void;
};

// The widest the cover and Amelia are drawn.
const COVER_SIZE: MediaSize = {
	default: 128,
	tablet: 300,
	desktop: 413,
};
const AMELIA_SIZE: MediaSize = {
	default: 96,
	tablet: 160,
	desktop: 190,
};
// The width of DAC's logo in the stamp; an SVG.
const STAMP_LOGO_SIZE = 48;
// The width of a hint's picture in the list of hints.
const HINT_PICTURE_SIZE = 28;

const RoundResult = ({
	anime,
	hints,
	drawnHints,
	guessedAfterSeconds,
	eventName,
	day,
	drawing,
	onSave,
	onNext,
}: RoundResultProps) => (
	<div className="round-result">
		<Columns>
			<Column
				span={4}
				offset={{ desktop: 1 }}
				className="round-result-cover"
			>
				{drawing && (
					<div
						className="round-result-drawing"
						// The sheet takes the drawing's own shape.
						style={{ aspectRatio: `1 / ${drawing.aspect}` }}
					>
						<DrawingView
							drawing={drawing}
						/>
					</div>
				)}
				{!drawing && anime.picture && (
					<Media
						src={anime.picture}
						alt=""
						ratio="2by3"
						size={COVER_SIZE}
						className="round-result-picture"
					/>
				)}
				{!drawing && !anime.picture && (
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
			</Column>
			<Column
				span={{
					default: 8,
					desktop: 6,
				}}
				offset={{ desktop: 6 }}
				className="round-result-text"
			>
				{guessedAfterSeconds === null ? (
					<Tag
						value="Niet geraden"
						isPill
					/>
				) : (
					<Tag
						value={`Geraden in ${formatRoundTime(guessedAfterSeconds)}`}
						tone="good"
						isPill
					/>
				)}
				<p className="body is-small round-result-eyebrow">Het was</p>
				<Title
					text={getDisplayTitle(anime)}
					size={1}
				/>
				<p className="body round-result-facts">{getAnimeFacts(anime)}</p>
			</Column>
			<Column
				span={{
					default: 12,
					desktop: 6,
				}}
				offset={{ desktop: 6 }}
				className="round-result-end"
			>
				<ul className="round-result-hints">
					{hints.map((hint, index) => {
						const isDrawn = drawnHints.includes(index);

						return (
							<li
								key={hint.text}
								className={classNames('round-result-hint', isDrawn && 'is-drawn')}
							>
								<span className="round-result-number">{isDrawn ? <Icon name="check" /> : index + 1}</span>
								<Media
									src={hint.media.src}
									ratio="1by1"
									size={HINT_PICTURE_SIZE}
								/>
								{hint.text}
							</li>
						);
					})}
				</ul>
				<div className="round-result-actions">
					<Button
						value="Volgende speler"
						icon="arrow-right"
						iconPosition="start"
						onClick={onNext}
					/>
					{drawing && (
						<Button
							variant="outline"
							value="Tekening bewaren"
							icon="download"
							iconPosition="start"
							onClick={onSave}
						/>
					)}
				</div>
				<div className="round-result-stamp">
					<Media
						variant="plain"
						src="/media/dac-logo-cutout.svg"
						alt="DAC"
						size={STAMP_LOGO_SIZE}
						ratio="1by1"
						mode="fit"
					/>
					<p className="body is-small round-result-event">
						{eventName && <strong>{eventName}</strong>}
						<span className="round-result-day">{day}</span>
					</p>
				</div>
			</Column>
		</Columns>
	</div>
);

export default RoundResult;
