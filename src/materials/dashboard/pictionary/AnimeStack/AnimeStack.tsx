// AnimeStack is the stack of anime to choose from: the card on top, which a finger or a mouse throws left for another or
// right to draw it, and the next two tilted behind it; under it ↶ for the one before, "Deze teken ik", and → for
// another. The arrow keys and a presentation clicker go back and forth, and Enter chooses.

import { useEffect, useEffectEvent, useState } from 'react';
import type { CSSProperties } from 'react';

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { useHotkey } from '@/hooks/useHotkey';
import { useSwipeGesture } from '@/hooks/useSwipeGesture';
import type { SwipeDirection } from '@/hooks/useSwipeGesture';
import { classNames } from '@/lib/classNames';
import { isKeyTaken } from '@/lib/isKeyTaken';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';
import Button from '@/materials/basics/Button/Button';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';
import AnimeCard from '@/materials/dashboard/pictionary/AnimeCard/AnimeCard';

export type AnimeStackProps = {
	// The card on top first, then the two behind it, then one that waits out of sight while its cover loads.
	items: CatalogAnime[];
	// Whether there is a card before the top one, for ↶; there is none on the first card of a visit.
	canGoBack: boolean;
	// Moves the stack one card on, once the top card is thrown left: a swipe, →, the right arrow key or a clicker.
	onNext: () => void;
	// Brings back the card before the top one: ↶, the left arrow key or a clicker.
	onPrevious: () => void;
	// Called with the anime the player draws: the top card thrown right, "Deze teken ik", or Enter.
	onChoose: (anime: CatalogAnime) => void;
};

// Where a card lies: on top, tilted behind it to the right or the left, waiting out of sight, or thrown off.
type AnimeStackPlace = 'top' | 'right' | 'left' | 'waiting' | 'thrown-left' | 'thrown-right';

const PLACES: AnimeStackPlace[] = ['top', 'right', 'left', 'waiting'];

// How long a thrown card takes to fly off, in milliseconds; the stack moves on after it.
const THROW_MS = 300;
// The stylesheet times the flight with the same number, so the card has flown off when the stack moves on.
const THROW_STYLE = { '--anime-stack-throw-duration': `${THROW_MS}ms` } as CSSProperties;
// How far a dragged card turns per pixel it moves, in degrees.
const DRAG_TURN = 1 / 18;

// The keys of the stack: the arrows and a presentation clicker's PageDown and PageUp go on and back, Enter chooses.
const STACK_KEYS = ['arrowright', 'pagedown', 'arrowleft', 'pageup', 'enter'];

// Where the card at this place in the stack lies. While the top card flies off, every card behind it already moves up.
const getCardPlace = (index: number, thrownDirection: SwipeDirection | null): AnimeStackPlace => {
	if (!thrownDirection) {
		return PLACES[index] ?? 'waiting';
	}

	if (index === 0) {
		return thrownDirection === 'right' ? 'thrown-right' : 'thrown-left';
	}

	return PLACES[index - 1] ?? 'waiting';
};

type AnimeStackActionsProps = {
	// Whether there is a card before the top one, for ↶.
	canGoBack: boolean;
	// Brings back the card before the top one.
	onBack: () => void;
	// Chooses the top card ("Deze teken ik").
	onChoose: () => void;
	// Throws the top card away for another.
	onNext: () => void;
};

// The buttons under the stack, and on a desktop the keys that do the same.
const AnimeStackActions = ({
	canGoBack,
	onBack,
	onChoose,
	onNext,
}: AnimeStackActionsProps) => (
	<>
		<div className="anime-stack-actions">
			<Button
				variant="outline"
				icon="undo"
				ariaLabel="Vorige anime"
				disabled={!canGoBack}
				onClick={onBack}
			/>
			<Button
				value="Deze teken ik"
				icon="edit"
				iconPosition="start"
				onClick={onChoose}
			/>
			<Button
				variant="outline"
				icon="arrow-right"
				ariaLabel="Andere anime"
				onClick={onNext}
			/>
		</div>
		<p className="body is-small anime-stack-keys">
			<Shortcut value="←" />
			<Shortcut value="→" />
			andere anime ·
			<Shortcut value="Enter" />
			kiezen · ook met een presentatieclicker
		</p>
	</>
);

const AnimeStack = ({
	items,
	canGoBack,
	onNext,
	onPrevious,
	onChoose,
}: AnimeStackProps) => {
	const [thrownDirection, setThrownDirection] = useState<SwipeDirection | null>(null);
	const [isReturning, setIsReturning] = useState(false);
	const [top] = items;

	const handleThrow = (direction: SwipeDirection) => {
		if (thrownDirection) {
			return;
		}

		setIsReturning(false);
		setThrownDirection(direction);
	};

	const handleBack = () => {
		if (thrownDirection || !canGoBack) {
			return;
		}

		setIsReturning(true);
		onPrevious();
	};

	const { dx, isDragging, handlers } = useSwipeGesture({
		onSwipe: handleThrow,
		isEnabled: !thrownDirection,
	});

	// Once the thrown card has flown off: thrown right, the player draws it; thrown left, the stack moves on. An effect
	// event reads the latest top card and callbacks without restarting the timer.
	const handleThrowEnd = useEffectEvent((direction: SwipeDirection) => {
		if (direction === 'right' && top) {
			onChoose(top);
		} else {
			onNext();
		}
	});

	useEffect(() => {
		if (!thrownDirection) {
			return undefined;
		}

		const timer = window.setTimeout(() => {
			handleThrowEnd(thrownDirection);
			setThrownDirection(null);
		}, THROW_MS);

		return () => window.clearTimeout(timer);
	}, [thrownDirection]);

	// → and PageDown throw the top card away, ← and PageUp bring the last one back, and Enter picks the top card. Not when
	// the key belongs to something else (isKeyTaken.ts), and not Enter without a card.
	useHotkey(STACK_KEYS, (event) => {
		if (isKeyTaken(event)) {
			return false;
		}

		if (event.key === 'ArrowRight' || event.key === 'PageDown') {
			handleThrow('left');

			return true;
		}

		if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
			handleBack();

			return true;
		}

		if (!top) {
			return false;
		}

		onChoose(top);

		return true;
	});

	if (!top) {
		return null;
	}

	// The top card follows the finger while it is dragged.
	const dragStyle: CSSProperties = { transform: `translateX(${dx}px) rotate(${dx * DRAG_TURN}deg)` };

	return (
		<div className="anime-stack">
			<div className="anime-stack-space">
				<div
					className="anime-stack-cards"
					role="group"
					aria-roledescription="kaartenstapel"
					aria-label={`Anime om te tekenen: ${getDisplayTitle(top)}`}
					style={THROW_STYLE}
					{...handlers}
					// The browser's own dragging of a picture would take the press away from the swipe.
					onDragStart={(event) => event.preventDefault()}
				>
					{items.map((anime, index) => (
						<div
							// Keyed by its anime, a card keeps its element while only its place changes: the card
							// behind a thrown one turns into its place instead of appearing anew, and no cover loads
							// twice.
							key={anime.mal_id}
							className={classNames(
								'anime-stack-card',
								`is-${getCardPlace(index, thrownDirection)}`,
								index === 0 && isDragging && 'is-dragged',
								index === 0 && isReturning && 'is-returning',
							)}
							style={index === 0 && isDragging ? dragStyle : undefined}
							aria-hidden={index > 0}
							onAnimationEnd={() => setIsReturning(false)}
						>
							<AnimeCard anime={anime} />
						</div>
					))}
				</div>
			</div>
			<AnimeStackActions
				canGoBack={canGoBack}
				onBack={handleBack}
				onChoose={() => onChoose(top)}
				onNext={() => handleThrow('left')}
			/>
		</div>
	);
};

export default AnimeStack;
