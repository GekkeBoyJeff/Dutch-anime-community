'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import type { CSSProperties } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Shortcut from '@/materials/basics/Shortcut/Shortcut';

import AnimeCard from './AnimeCard';
import { getDisplayTitle } from './loadAnimeCatalog';
import type { CatalogAnime } from './loadAnimeCatalog';
import { useSwipeGesture } from './useSwipeGesture';
import type { SwipeDirection } from './useSwipeGesture';

// The stack of anime to choose from: the card on top, which a finger or a mouse throws left for another or right to draw
// it, and the next two tilted behind it; under it ↶ for the one before, "Deze teken ik", and → for another. The arrow
// keys and a presentation clicker go back and forth, and Enter chooses.
//
// Every card keeps its own element, keyed by its anime, and only its place in the stack changes. So when the top card
// flies off, the card behind it turns into its place instead of appearing anew, and no cover loads twice.

export type AnimeStackProps = {
	// The card on top first, then the two behind it, then one that waits out of sight while its cover loads.
	items: CatalogAnime[];
	// Whether there is a card before the top one, for ↶; there is none on the first card of a visit.
	canGoBack: boolean;
	onNext: () => void;
	onPrevious: () => void;
	onChoose: (anime: CatalogAnime) => void;
};

// Where a card lies: on top, tilted behind it to the right or the left, waiting out of sight, or thrown off.
type CardPlace = 'top' | 'right' | 'left' | 'waiting' | 'thrown-left' | 'thrown-right';

const PLACES: CardPlace[] = ['top', 'right', 'left', 'waiting'];

// How long a thrown card takes to fly off, in milliseconds, as in the stylesheet; the stack moves on after it.
const THROW_MS = 300;
// How far a dragged card turns per pixel it moves, in degrees.
const DRAG_TURN = 1 / 18;

// Where a key press belongs to the control in focus instead of to the stack.
const OWN_KEYS_SELECTOR = 'input, textarea, select, [role="dialog"], [role="listbox"]';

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

	// An effect event reads the latest stack without adding the listener again on every render.
	const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
		const target = event.target as HTMLElement | null;

		if (event.altKey || event.ctrlKey || event.metaKey || target?.closest(OWN_KEYS_SELECTOR)) {
			return;
		}

		if (event.key === 'ArrowRight' || event.key === 'PageDown') {
			event.preventDefault();
			handleThrow('left');
		}

		if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
			event.preventDefault();
			handleBack();
		}

		// Enter on a focused button presses that button.
		if (event.key === 'Enter' && top && !target?.closest('button, a')) {
			event.preventDefault();
			onChoose(top);
		}
	});

	useEffect(() => {
		const listener = (event: KeyboardEvent) => handleKeyDown(event);

		window.addEventListener('keydown', listener);

		return () => window.removeEventListener('keydown', listener);
	}, []);

	if (!top) {
		return null;
	}

	const getPlace = (index: number): CardPlace => {
		if (!thrownDirection) {
			return PLACES[index] ?? 'waiting';
		}

		if (index === 0) {
			return thrownDirection === 'right' ? 'thrown-right' : 'thrown-left';
		}

		return PLACES[index - 1] ?? 'waiting';
	};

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
					{...handlers}
					// The browser's own dragging of a picture would take the press away from the swipe.
					onDragStart={(event) => event.preventDefault()}
				>
					{items.map((anime, index) => (
						<div
							key={anime.mal_id}
							className={classNames(
								'anime-stack-card',
								`is-${getPlace(index)}`,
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
			<div className="anime-stack-actions">
				<Button
					variant="outline"
					icon="undo"
					ariaLabel="Vorige anime"
					disabled={!canGoBack}
					onClick={handleBack}
				/>
				<Button
					value="Deze teken ik"
					icon="edit"
					iconPosition="start"
					onClick={() => onChoose(top)}
				/>
				<Button
					variant="outline"
					icon="arrow-right"
					ariaLabel="Andere anime"
					onClick={() => handleThrow('left')}
				/>
			</div>
			<p className="body is-small anime-stack-keys">
				<Shortcut value="←" />
				<Shortcut value="→" />
				andere anime ·
				<Shortcut value="Enter" />
				kiezen · ook met een presentatieclicker
			</p>
		</div>
	);
};

export default AnimeStack;
