'use client';

// CardViewer is a member card on the full screen, on a surface in the colour of its rank with the gold lines behind it.
// It shows one card (your own, from "Groot bekijken") or goes through several (the team, from "Bekijk ledenkaart"):
// then the faces at the foot, the arrows and the arrow keys go to another card, which turns over its edge to the next
// one. What an item tells about the person (their role, what they do) stands beside the card, or under it on a phone
// held upright where the screen is tall enough. A card that may turn (`canTurn`) turns round in 3D with a drag, a tap
// or the switch under it: your own to the QR code for the scanner at the DAC stand, someone in the team to what they
// wrote about themselves.

// 'use client' makes this component also run in the browser: it opens as a dialog, listens to the arrow keys, shares
// through the browser and measures the room for the card.
import { Dialog } from '@base-ui/react/dialog';
import { useState } from 'react';
import type { AnimationEvent, KeyboardEvent } from 'react';

import { classNames } from '@/lib/classNames';
import { AMELIA_PHOTO } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Media from '@/materials/basics/Media/Media';
import { STAGE_COLORSETS } from '@/materials/components/CardStage/CardStage';
import MemberCard, { hasOwnName } from '@/materials/components/MemberCard/MemberCard';
import type { MemberCardProps, MemberCardSize } from '@/materials/components/MemberCard/MemberCard';

// One card the viewer shows, with what stands beside it. Only the card is needed.
export type CardViewerItem = {
	// The member card.
	card: MemberCardProps;
	// What the person does in the team: 'Oyabun', 'Redacteur'. It can differ from the rank on the card: a redacteur's
	// card can be a stand-staff card. Without it there is no role.
	role?: string;
	// The group the person stands in: 'De leiding'. Without it no group shows.
	groupTitle?: string;
	// What the person is responsible for: three short points under "Wat Yuki doet". Defaults to none, which leaves out
	// the list.
	responsibilities?: string[];
};

export type CardViewerProps = {
	// Whether the view is open. The parent keeps track of it.
	open: boolean;
	// The cards to go through, in order. With one card there are no faces, arrows or count.
	items: CardViewerItem[];
	// Which card shows, as its place in items. Defaults to 0, the first.
	value?: number;
	// Lets the card turn round to its back (a drag, a tap, or the switch under it): your own card to its QR code, someone
	// in the team to what they wrote about themselves. Defaults to false: the card only tilts towards the pointer.
	canTurn?: boolean;
	// Shows "Delen", which shares the card's front, for the member's own card. Defaults to false.
	canShare?: boolean;
	// Called with the new state when the view opens or closes (the close button, Escape).
	onOpenChange: (open: boolean) => void;
	// Called with the place in items of the card to show next: a face at the foot, an arrow or an arrow key. Only needed
	// with more than one card.
	onValueChange?: (value: number) => void;
};

// Which way the cards were gone through last, so the cards and the text move that way.
type CardViewerStep = 'next' | 'previous';

// The card that goes away while the view moves to the next one: it turns away, and its text and its number in the
// count fade with it.
type LeavingCard = {
	item: CardViewerItem;
	// Its place in items, for the number in the count.
	index: number;
	// The way the card turns away.
	step: CardViewerStep;
	// The count of arrivals when it came in, so its text and number keep their key (and are not made anew) while they go.
	arrivals: number;
};

// The card is size L on every screen; fitCardToStage makes it smaller only when the screen has no room for it.
const CARD_SIZE: MemberCardSize = 'l';

// The width of the photo file in a face at the foot, as wide as the face of the card that shows.
const FACE_SIZE = 56;

// Where a card comes in from, in degrees: on its edge, so it turns over that edge to its front. Going on, the card
// comes from the right and the old one turns away to the left; going back the other way round.
const TURN_IN: Record<CardViewerStep, number> = {
	next: -90,
	previous: 90,
};

// Keeps the card inside the room it has, so the view never scrolls: it measures the stage and shrinks the card when the
// card is taller or wider than the stage, never larger than its own size. React calls this with the stage when it
// appears, and the function it returns when the stage goes.
const fitCardToStage = (stage: HTMLDivElement | null) => {
	if (!stage) {
		return undefined;
	}

	const fit = () => {
		const card = stage.querySelector<HTMLElement>('.card-viewer-card');

		if (!card) {
			return;
		}

		const scale = Math.min(1, stage.clientHeight / card.offsetHeight, stage.clientWidth / card.offsetWidth);
		stage.style.setProperty('--card-viewer-fit', String(scale));
	};
	const observer = new ResizeObserver(fit);

	observer.observe(stage);

	return () => observer.disconnect();
};

// Keeps the face of the card that shows in the middle of the row of faces when the row is wider than the screen (a
// large team on a phone). It scrolls only the row: scrollIntoView would also scroll every box around it that can
// scroll, and once the row is at its end, it moves the whole view sideways. React calls this when that face becomes the
// current one.
const scrollFaceIntoView = (face: HTMLButtonElement | null) => {
	const row = face?.parentElement;

	if (!face || !row) {
		return;
	}

	const faceBox = face.getBoundingClientRect();
	const rowBox = row.getBoundingClientRect();
	// How far the middle of the face is from the middle of the row.
	const distance = faceBox.left + faceBox.width / 2 - (rowBox.left + rowBox.width / 2);

	row.scrollBy({
		left: distance,
		behavior: 'smooth',
	});
};

const CardViewer = ({
	open,
	items,
	value = 0,
	canTurn = false,
	canShare = false,
	onOpenChange,
	onValueChange,
}: CardViewerProps) => {
	const [step, setStep] = useState<CardViewerStep>('next');
	const [leaving, setLeaving] = useState<LeavingCard>();
	// Counts the cards that came in. The text and the number take it as their key, so they come in anew for every card,
	// also when the view goes back to the card that was just going away.
	const [arrivals, setArrivals] = useState(0);
	const [isCopied, setIsCopied] = useState(false);

	const item = items[value];

	if (!item) {
		return null;
	}

	// The cards run round: before the first comes the last, after the last the first.
	const previousIndex = (value - 1 + items.length) % items.length;
	const nextIndex = (value + 1) % items.length;
	const hasMoreThanOne = items.length > 1;
	// While a card goes away, the count and the text still show it; the next card comes in once it has turned away.
	const visibleItem = leaving ? leaving.item : item;
	const visibleIndex = leaving ? leaving.index : value;
	const visibleArrivals = leaving ? leaving.arrivals : arrivals;
	const { card: visibleCard, role, groupTitle, responsibilities = [] } = visibleItem;
	const firstName = visibleCard.name.split(' ')[0];
	// Without a role or points, nothing stands beside the card: its name goes in the corner.
	const hasText = Boolean(role) || responsibilities.length > 0;

	// Goes to the card at that place: the card turns over the way the cards were gone through.
	const handleGoTo = (index: number, newStep: CardViewerStep) => {
		if (index === value) {
			return;
		}

		setStep(newStep);
		setArrivals(arrivals + 1);

		// A second step while a card is still going away lets it finish, so nothing starts over halfway; the card of the
		// last step comes in after.
		if (!leaving) {
			setLeaving({
				item,
				index: value,
				step: newStep,
				arrivals,
			});
		}

		onValueChange?.(index);
	};

	// A face further on in the row turns the card on; one before it turns the card back.
	const handleFaceClick = (index: number) => () => {
		handleGoTo(index, index > value ? 'next' : 'previous');
	};

	// A card that may turn turns itself with the arrow keys while it has focus, and marks the key as handled: then the
	// view stays on that card.
	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (!hasMoreThanOne || event.defaultPrevented) {
			return;
		}

		if (event.key === 'ArrowLeft') {
			handleGoTo(previousIndex, 'previous');
		}

		if (event.key === 'ArrowRight') {
			handleGoTo(nextIndex, 'next');
		}
	};

	// "Delen" shares what is on the card's front: the name, the rank and the address of the site. Never the back: its QR
	// code is the member's own scan code, and with it anyone could have their card scanned at the stand. It opens the
	// phone's own share sheet (the Web Share API). A browser without one, as most desktop browsers, gets the address on
	// its clipboard, and the button says so.
	const handleShare = async () => {
		const url = `${window.location.origin}/`;

		if (navigator.share) {
			try {
				await navigator.share({
					title: 'Mijn DAC-kaart',
					text: `${item.card.name} · ${item.card.rankLabel} bij de Dutch Anime Community`,
					url,
				});
			} catch {
				// Closing the share sheet without choosing anything rejects; nothing to do then.
			}

			return;
		}

		await navigator.clipboard.writeText(url);
		setIsCopied(true);
	};

	// Only the end of the card's own turn counts, not an animation on the card inside it. The text and the number fade
	// as long as the card turns, so they are gone by then too.
	const handleLeavingEnd = (event: AnimationEvent<HTMLDivElement>) => {
		if (event.target === event.currentTarget) {
			setLeaving(undefined);
		}
	};

	// A card still going away when the view closes must not go away again when it opens.
	const handleOpenChange = (isOpen: boolean) => {
		setLeaving(undefined);
		setIsCopied(false);
		onOpenChange(isOpen);
	};

	// Base UI's Dialog keeps focus inside, locks the page scroll and closes on Escape.
	return (
		<Dialog.Root
			open={open}
			onOpenChange={handleOpenChange}
		>
			<Dialog.Portal>
				{/* The surface takes the colour of the next card's rank at once, so it flows into it while the card turns. */}
				<Dialog.Popup
					className={classNames('card-viewer', `is-${item.card.rank}`, `is-${step}`)}
					data-colorset={STAGE_COLORSETS[item.card.rank]}
					onKeyDown={handleKeyDown}
				>
					<div className="card-viewer-top">
						<div className="card-viewer-place">
							{!hasText && (
								<>
									<Dialog.Title className="title is-h4 card-viewer-title">{visibleCard.name}</Dialog.Title>
									{hasOwnName(visibleCard) && (
										<Dialog.Description className="body is-small card-viewer-subtitle">{visibleCard.handle}</Dialog.Description>
									)}
								</>
							)}
							{/* Only the number changes: it fades out with the card that goes and in with the next one,
							    while "van 8" stays. */}
							{hasMoreThanOne && (
								<p className="title is-h4 card-viewer-count">
									<span
										key={visibleArrivals}
										className={classNames('card-viewer-number', leaving && 'is-leaving')}
									>
										{visibleIndex + 1}
									</span>
									{' '}van {items.length}
								</p>
							)}
						</div>
						<div className="card-viewer-actions">
							{canShare && (
								<Button
									value={isCopied ? 'Link gekopieerd' : 'Delen'}
									variant="secondary"
									icon={isCopied ? 'check' : 'upload'}
									iconPosition="start"
									onClick={handleShare}
									className="card-viewer-button"
								/>
							)}
							<Dialog.Close
								render={(
									<Button
										variant="secondary"
										icon="close"
										ariaLabel="Sluiten"
										className="card-viewer-button"
									/>
								)}
							/>
						</div>
					</div>

					{/* The card and the text stand side by side when the screen is wider than tall, and under each other
					    when it is taller, so both always fit. That follows the shape of the screen, not its width, which is
					    why this is not a Columns row. */}
					<div className="card-viewer-main">
						{/* The card stands in the stage, so the stage takes its room from the card's own size (CARD_SIZE) and
						    never needs its measurements. The stage looks at the card from 100rem (1600 pixels), as far as the
						    card's own 3D view does (VIEW_DISTANCE), so the card that turns away bends like the one that turns
						    in. */}
						<div
							ref={fitCardToStage}
							className="card-viewer-stage"
						>
							{/* First the old card turns away to its edge; then the new one turns in from the other side of that
							    edge, so it looks like one card turning over to the next. Each has its own key, so its
							    animation plays anew. */}
							{leaving ? (
								<div
									key="leaving"
									className={classNames('card-viewer-card', 'is-leaving', `is-${leaving.step}`)}
									aria-hidden="true"
									onAnimationEnd={handleLeavingEnd}
								>
									<MemberCard
										{...leaving.item.card}
										size={CARD_SIZE}
										className="card-viewer-member-card"
									/>
								</div>
							) : (
								<div
									key={value}
									className="card-viewer-card"
								>
									<MemberCard
										{...item.card}
										size={CARD_SIZE}
										isInteractive
										canTurn={canTurn}
										hasSideSwitch={canTurn}
										dragHint={canTurn ? 'Tik op de kaart om hem om te draaien' : undefined}
										backHint={item.card.cardToken ? 'Scherm op vol licht, zodat de scanner hem leest' : undefined}
										turnIn={TURN_IN[step]}
										className="card-viewer-member-card"
									/>
								</div>
							)}
						</div>

						{/* The text of the card that goes stays, and fades with it (is-leaving: the same element, so its lines
						    do not come in again). Then the new key makes the text of the next card come in: each line a moment
						    after the one above it, from the side the card turns from. The rank class gives the dot before the
						    role the colour of the person whose text this is. */}
						{hasText && (
							<div
								key={visibleArrivals}
								className={classNames('card-viewer-text', `is-${visibleCard.rank}`, leaving && 'is-leaving')}
							>
								{role && (
									<p className="body card-viewer-role">
										{role}
										{groupTitle && <span className="card-viewer-group">· {groupTitle}</span>}
									</p>
								)}
								<Dialog.Title className="title is-h1 card-viewer-name">{visibleCard.name}</Dialog.Title>
								{hasOwnName(visibleCard) && (
									<Dialog.Description className="body is-large card-viewer-handle">{visibleCard.handle}</Dialog.Description>
								)}
								{responsibilities.length > 0 && (
									<div className="card-viewer-duties">
										<p className="body is-caption card-viewer-label">Wat {firstName} doet</p>
										<ul className="card-viewer-list">
											{responsibilities.map((responsibility) => (
												<li
													key={responsibility}
													className="body is-large card-viewer-item"
												>
													{responsibility}
												</li>
											))}
										</ul>
									</div>
								)}
							</div>
						)}
					</div>

					{hasMoreThanOne && (
						<div className="card-viewer-steps">
							<Button
								variant="secondary"
								icon="arrow-left"
								ariaLabel="Vorige"
								onClick={() => handleGoTo(previousIndex, 'previous')}
								className="card-viewer-button card-viewer-arrow"
							/>
							<div
								className="card-viewer-faces"
								role="group"
								aria-label="Alle kaarten"
							>
								{items.map((face, index) => (
									<Interactive
										key={`${face.card.handle}-${index}`}
										ref={index === value ? scrollFaceIntoView : undefined}
										ariaLabel={face.card.name}
										ariaCurrent={index === value ? 'step' : undefined}
										onClick={handleFaceClick(index)}
										className={classNames('card-viewer-face', `is-${face.card.rank}`, index === value && 'is-current')}
									>
										<span className="card-viewer-ring" />
										<Media
											variant="plain"
											src={face.card.photoUrl || AMELIA_PHOTO}
											alt=""
											size={FACE_SIZE}
											ratio="1by1"
											className="card-viewer-photo"
										/>
									</Interactive>
								))}
							</div>
							<Button
								variant="secondary"
								icon="arrow-right"
								ariaLabel="Volgende"
								onClick={() => handleGoTo(nextIndex, 'next')}
								className="card-viewer-button card-viewer-arrow"
							/>
						</div>
					)}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

export default CardViewer;
