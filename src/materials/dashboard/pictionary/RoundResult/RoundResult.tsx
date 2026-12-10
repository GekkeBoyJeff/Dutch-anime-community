import type { CSSProperties } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { classNames } from '@/lib/classNames';
import type { PictionaryHint } from '@/lib/pictionary/buildHints';
import { getAnimeFacts, getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import type { PictionaryDrawing } from '@/lib/pictionary/renderDrawing';
import { formatRoundOutcome } from '@/lib/pictionary/savedRound';
import type { RoundAnswer } from '@/lib/pictionary/savedRound';
import Button from '@/materials/basics/Button/Button';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaSize } from '@/materials/basics/Media/Media';
import Tag from '@/materials/basics/Tag/Tag';
import Title from '@/materials/basics/Title/Title';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import DrawingView from '@/materials/dashboard/pictionary/DrawingView/DrawingView';

// The end of a round, for everyone to see: the drawing (when it was drawn on this screen, to keep as a picture) or the
// anime's cover, as large as the screen allows, with Amelia waving; whether it was guessed and how fast, which anime it
// was, the hints with the drawn ones marked, and DAC's stamp with the event and the day. Then the next player.

export type RoundResultProps = {
	// The anime that was drawn.
	anime: CatalogAnime;
	// The hints, each with a picture.
	hints: PictionaryHint[];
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
// The width of DAC's logo in the stamp; an SVG.
const STAMP_LOGO_SIZE = 32;
// The width of a hint's picture in the list of hints.
const HINT_PICTURE_SIZE = 28;

const RoundResult = ({
	anime,
	hints,
	drawnHints,
	answer,
	drawing,
	onSave,
	onNext,
}: RoundResultProps) => {
	// The frame takes the shape of the drawing (the cover's is the stylesheet's own), and the stylesheet makes it as
	// large as that shape fits in the room there is.
	const frameStyle = drawing ? { '--round-result-ratio': 1 / drawing.aspect } as CSSProperties : undefined;

	return (
		<div className="round-result">
			<Columns>
				<Column
					span={{
						default: 12,
						desktop: 6,
					}}
					className="round-result-cover"
				>
					<div
						className="round-result-frame"
						style={frameStyle}
					>
						{drawing && (
							<div className="round-result-drawing">
								<DrawingView drawing={drawing} />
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
					</div>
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
						tone={answer.guessedAfterSeconds === null ? undefined : 'good'}
						isPill
					/>
					<div className="round-result-anime">
						<Title
							text={getDisplayTitle(anime)}
							size={1}
						/>
						<p className="body round-result-facts">{getAnimeFacts(anime)}</p>
					</div>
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
								className="round-result-save-round is-hidden"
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
							{answer.eventName && <strong>{answer.eventName}</strong>}
							<span className="round-result-day">{answer.day}</span>
						</p>
					</div>
				</Column>
			</Columns>
		</div>
	);
};

export default RoundResult;
