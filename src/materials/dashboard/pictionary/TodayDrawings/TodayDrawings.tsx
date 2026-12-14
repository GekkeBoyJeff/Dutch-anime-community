// TodayDrawings is the card of the rounds of Anime Pictionary played today on this device: each drawing small (for a
// round drawn on paper, the anime's cover), with its anime and how its round ended, under "Vandaag getekend" and how
// many rounds there were.

import { formatRoundOutcome } from '@/lib/pictionary/formatRoundOutcome';
import { formatRoundTime } from '@/lib/pictionary/savedRound';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
import Title from '@/materials/basics/Title/Title';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import Card from '@/materials/components/Card/Card';
import PhotoPlaceholder from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';

// One round of today, as the card shows it.
export type TodayDrawing = {
	// Its number of the day, which tells the rounds apart.
	number: number;
	// The anime that was drawn.
	title: string;
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The drawing, or the anime's cover for a round drawn on paper. Defaults to none: an empty frame, for a round of an
	// anime without a cover.
	media?: MediaProps;
};

export type TodayDrawingsProps = {
	// Today's rounds, the last one first.
	items: TodayDrawing[];
};

// The widest a drawing is shown.
const DRAWING_SIZE = 240;

type TodayDrawingOutcomeProps = {
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
};

// "✓ 0:48" in green when the round was guessed, read out as "Geraden in 0:48"; otherwise "Niet geraden".
const TodayDrawingOutcome = ({ guessedAfterSeconds }: TodayDrawingOutcomeProps) => {
	if (guessedAfterSeconds === null) {
		return <span className="body is-caption today-drawings-outcome">{formatRoundOutcome(null)}</span>;
	}

	return (
		<span className="body is-caption today-drawings-outcome is-guessed">
			<Icon name="check" />
			<VisuallyHidden value={formatRoundOutcome(guessedAfterSeconds)} />
			<span aria-hidden="true">{formatRoundTime(guessedAfterSeconds)}</span>
		</span>
	);
};

const TodayDrawings = ({ items }: TodayDrawingsProps) => (
	<Card
		ariaLabel="Vandaag getekend"
		className="today-drawings"
	>
		<div className="today-drawings-head">
			<Title
				text="Vandaag getekend"
				size="card"
				element="h2"
			/>
			<p className="body is-small today-drawings-count">{items.length === 1 ? '1 ronde' : `${items.length} rondes`}</p>
		</div>
		<ul className="today-drawings-list">
			{items.map((item) => (
				<li
					key={item.number}
					className="today-drawings-item"
				>
					<div className="today-drawings-paper">
						{item.media?.src ? (
							<Media
								src={item.media.src}
								alt={item.media.alt}
								ratio="4by3"
								size={DRAWING_SIZE}
								mode="fit"
							/>
						) : (
							<PhotoPlaceholder
								ratio="4by3"
								size={DRAWING_SIZE}
							/>
						)}
					</div>
					<p className="today-drawings-caption">
						<Title
							text={item.title}
							size="caption"
							element="span"
						/>
						<TodayDrawingOutcome guessedAfterSeconds={item.guessedAfterSeconds} />
					</p>
				</li>
			))}
		</ul>
	</Card>
);

export default TodayDrawings;
