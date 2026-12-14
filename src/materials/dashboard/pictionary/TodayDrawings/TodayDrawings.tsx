// TodayDrawings is the rounds of Anime Pictionary played today on this device: each drawing (for a round drawn on paper,
// the anime's cover) with its anime and how its round ended, small on a card under "Vandaag getekend" and how many
// rounds there were, or large in a row of cards of their own.

import { classNames } from '@/lib/classNames';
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

// How the rounds are laid out: 'card', small on one card with its head, beside the stack; 'row', large, each on a card
// of its own in one row, on the "Publieksscherm" between rounds.
type TodayDrawingsLayout = 'card' | 'row';

export type TodayDrawingsProps = {
	// Today's rounds, the last one first.
	items: TodayDrawing[];
	// How they are laid out (see TodayDrawingsLayout). Defaults to 'card'.
	layout?: TodayDrawingsLayout;
};

// The widest a drawing is shown in each layout.
const DRAWING_SIZES: Record<TodayDrawingsLayout, number> = {
	card: 240,
	row: 480,
};

// The type step of how a round ended in each layout.
const OUTCOME_TEXT_SIZES: Record<TodayDrawingsLayout, string> = {
	card: 'is-caption',
	row: 'is-small',
};

type TodayDrawingOutcomeProps = {
	// The seconds it took to guess, or null when nobody guessed it.
	guessedAfterSeconds: number | null;
	// The layout it stands in.
	layout: TodayDrawingsLayout;
};

// "✓ 0:48" in green when the round was guessed, read out as "Geraden in 0:48"; otherwise "Niet geraden".
const TodayDrawingOutcome = ({
	guessedAfterSeconds,
	layout,
}: TodayDrawingOutcomeProps) => {
	if (guessedAfterSeconds === null) {
		return <span className={classNames('body', OUTCOME_TEXT_SIZES[layout], 'today-drawings-outcome')}>{formatRoundOutcome(null)}</span>;
	}

	return (
		<span className={classNames('body', OUTCOME_TEXT_SIZES[layout], 'today-drawings-outcome', 'is-guessed')}>
			<Icon name="check" />
			<VisuallyHidden value={formatRoundOutcome(guessedAfterSeconds)} />
			<span aria-hidden="true">{formatRoundTime(guessedAfterSeconds)}</span>
		</span>
	);
};

type TodayDrawingItemProps = {
	// The round.
	item: TodayDrawing;
	// The layout it stands in.
	layout: TodayDrawingsLayout;
};

// One round: its drawing on white paper, with its anime and how it ended under it. In the row it is a white card of its
// own.
const TodayDrawingItem = ({
	item,
	layout,
}: TodayDrawingItemProps) => (
	<li
		className="today-drawings-item"
		data-colorset={layout === 'row' ? 'white' : undefined}
	>
		<div className="today-drawings-paper">
			{item.media?.src ? (
				<Media
					src={item.media.src}
					alt={item.media.alt}
					ratio="4by3"
					size={DRAWING_SIZES[layout]}
					mode="fit"
				/>
			) : (
				<PhotoPlaceholder
					ratio="4by3"
					size={DRAWING_SIZES[layout]}
				/>
			)}
		</div>
		<p className="today-drawings-caption">
			<Title
				text={item.title}
				size={layout === 'row' ? 'part' : 'caption'}
				element="span"
			/>
			<TodayDrawingOutcome
				guessedAfterSeconds={item.guessedAfterSeconds}
				layout={layout}
			/>
		</p>
	</li>
);

const TodayDrawings = ({
	items,
	layout = 'card',
}: TodayDrawingsProps) => {
	if (layout === 'row') {
		return (
			<ul
				className="today-drawings is-row"
				aria-label="Vandaag getekend"
			>
				{items.map((item) => (
					<TodayDrawingItem
						key={item.number}
						item={item}
						layout={layout}
					/>
				))}
			</ul>
		);
	}

	return (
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
					<TodayDrawingItem
						key={item.number}
						item={item}
						layout={layout}
					/>
				))}
			</ul>
		</Card>
	);
};

export default TodayDrawings;
